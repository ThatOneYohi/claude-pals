// Claude Pals on your phone: who may come in from outside, through Tailscale Serve. Off until you flip the 📱 Phone switch
// (tailscale.mjs then finds out the address and the login).
// The server itself stays on 127.0.0.1. Serve passes a request on with the address you typed as Host, with X-Forwarded-* headers,
// and with who you are in Tailscale-User-Login (it removes that header when a visitor sends it, and Funnel never sets it).
// Someone from outside needs all of it: the right address, your Tailscale login, and a phone you paired with a code from the laptop.
// The token of the laptop's own link never works from outside.

import { randomBytes, randomInt, createHash, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import path from 'node:path';

export const COOKIE = '__Host-pals';                                           // (__Host-: only over HTTPS and for this name. Cookies ignore the port, so another app you serve under the same name gets it too)
const DAY = 86_400_000, KEEP = 30 * DAY;                                       // a phone you don't use for this long has to be paired again
const CODE_MS = 5 * 60_000, TRIES = 5, MAX_PHONES = 8;
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';                             // (nothing that looks like something else)
const hash = (s) => createHash('sha256').update(s).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const fail = (status, message) => Object.assign(new Error(message), { status });
export const cleanCode = (c) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);

// Address and login -> { origin, host, user }, or { problem }, or null when it is off
export function readSettings(address, user) {
  address = String(address || '').trim(); user = String(user || '').trim().toLowerCase();
  if (!address) return null;
  let url; try { url = new URL(/^[a-z]+:\/\//i.test(address) ? address : `https://${address}`); } catch { return { problem: 'That is not an address.' }; }
  // Only Tailscale: behind another tunnel anyone could send the login header themselves.
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.ts.net')) return { problem: 'Only a Tailscale address works, like https://my-mac.tail1234.ts.net' };
  if (!user) return { problem: 'The Tailscale login is missing.' };
  return { origin: url.origin, host: url.host, user };
}

// Did a proxy pass this on? Serve always says so. It picks the site by the name in the TLS handshake and passes on whatever Host the visitor
// sent, so "Host: localhost" alone doesn't mean the laptop.
const viaProxy = (req) => Object.keys(req.headers).some((h) => h === 'forwarded' || h.startsWith('x-forwarded-') || h.startsWith('tailscale-'));

export function createRemote({ port, file, onChange = () => {} }) {
  let set = null;
  const home = [`localhost:${port}`, `127.0.0.1:${port}`];
  let phones = [], code = null;
  const told = new Set();                                                      // (say it once per login, so a visitor can't fill the log)
  try {
    phones = JSON.parse(readFileSync(file, 'utf8')).filter((p) => typeof p?.id === 'string' && /^[0-9a-f]{64}$/.test(p.key) && typeof p.user === 'string' && Number.isFinite(p.seen))
      .map((p) => ({ id: p.id, key: p.key, user: p.user, name: String(p.name).slice(0, 40), created: Number(p.created) || 0, seen: p.seen })).slice(0, MAX_PHONES);
  } catch {}
  const live = (p) => Date.now() - p.seen < KEEP, mine = (p) => live(p) && p.user === set?.user;
  // Another address or login, or off: from now on, and for the lines that are open too. A phone you added stays added, for when you switch it on again.
  function use(address, user) {
    const read = readSettings(address, user); if (read?.problem) throw fail(409, read.problem);
    set = read; code = null; told.clear(); onChange(phones.filter((p) => !mine(p)).map((p) => p.id));
  }
  const list = () => phones.filter(mine).map(({ id, name, created, seen }) => ({ id, name, created, seen }));
  function store() {
    phones = phones.filter(live);
    mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    writeFileSync(`${file}.tmp`, JSON.stringify(phones), { mode: 0o600 }); renameSync(`${file}.tmp`, file);
  }
  function strange(login) {
    login = String(login || 'nobody').replace(/[^\x21-\x7e]/g, '').slice(0, 100);
    if (told.has(login) || told.size >= 20) return;
    told.add(login); console.log(`   Refused a visitor from outside: the Tailscale login is "${login}", not yours`);
  }

  // Where a request comes from: 'laptop', 'phone', or '' = refuse it. This only says it may knock; what it may do still needs the token or a paired phone.
  function side(req) {
    const { host, origin } = req.headers;
    if (!viaProxy(req)) return home.includes(host) && (!origin || origin === `http://localhost:${port}` || origin === `http://127.0.0.1:${port}`) ? 'laptop' : '';
    if (!set || host !== set.host || req.headers['x-forwarded-proto'] !== 'https' || req.headers['tailscale-funnel-request']) return '';
    const login = String(req.headers['tailscale-user-login'] || '').toLowerCase();
    if (!same(login, set.user)) { strange(login); return ''; }
    if (origin ? origin !== set.origin : !['GET', 'HEAD'].includes(req.method)) return '';   // (a browser always sends Origin with a POST)
    return 'phone';
  }
  // Other machines in your tailnet count as the same site for a cookie, so SameSite is not enough: data only goes to our own page.
  const ownPage = (req) => ['same-origin', undefined].includes(req.headers['sec-fetch-site']);

  function phoneOf(req) {
    const key = new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{43})(?:;|$)`).exec(req.headers.cookie || '')?.[1];
    if (!key || !ownPage(req)) return null;
    const h = hash(key), p = phones.find((x) => same(x.key, h));
    if (!p || !mine(p)) return null;
    if (Date.now() - p.seen > DAY / 24) { p.seen = Date.now(); try { store(); } catch {} }
    return p;
  }

  // A code to pair one phone: shown on the laptop, good for a few minutes and for one phone.
  function newCode() {
    if (!set) throw fail(409, 'Switch on 📱 Phone first.');
    if (list().length >= MAX_PHONES) throw fail(409, `That is plenty of phones (${MAX_PHONES} at most). Remove one first.`);
    const text = Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
    code = { text, until: Date.now() + CODE_MS, tries: TRIES };
    return { code: `${text.slice(0, 4)}-${text.slice(4)}`, link: `${set.origin}/#pair=${text}`, seconds: CODE_MS / 1000 };   // (after the #: a browser never sends that part)
  }
  // -> { phone, cookie }
  function pair(req, given) {
    if (!ownPage(req)) throw fail(403, 'forbidden');
    if (code && (Date.now() > code.until || code.tries <= 0)) code = null;
    if (!code) throw fail(410, 'There is no code to use right now. Make a new one on your laptop.');
    if (typeof given !== 'string' || !same(cleanCode(given), code.text)) { code.tries--; throw fail(403, code.tries > 0 ? 'That is not the code. Take another look at your laptop.' : 'Too many wrong codes. Make a new one on your laptop.'); }
    code = null;
    const before = phoneOf(req); if (before) phones = phones.filter((p) => p !== before);   // (the same phone again)
    const key = randomBytes(32).toString('base64url'), now = Date.now();
    const phone = { id: randomBytes(4).toString('hex'), key: hash(key), user: set.user, name: nameOf(req.headers['user-agent']), created: now, seen: now };
    phones.push(phone); try { store(); } catch (e) { phones.pop(); throw e; } onChange(before ? [before.id] : []);
    return { phone, cookie: cookieFor(key) };
  }
  function forget(id) {
    phones = phones.filter((p) => p.id !== id);
    try { store(); } finally { onChange([id]); }                               // (out now, even if the file can't be written. Then it says so, and you can try again)
  }
  return { use, get on() { return !!set; }, get origin() { return set?.origin || ''; }, get user() { return set?.user || ''; }, side, phoneOf, ownPage, newCode, pair, forget, list };
}

const cookieFor = (key, age = KEEP / 1000) => `${COOKIE}=${key}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`;
export const NO_COOKIE = cookieFor('', 0);
// The cookie of a phone that is in use lasts as long as the phone does
export const renew = (req) => { const key = new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{43})(?:;|$)`).exec(req.headers.cookie || '')?.[1]; return key ? cookieFor(key) : ''; };

// "Android phone", "iPad"…: enough to know which one to remove
export function nameOf(agent) {
  const a = String(agent || '');
  const what = /iPhone/.test(a) ? 'iPhone' : /iPad/.test(a) ? 'iPad' : /Android/.test(a) ? (/Mobile/.test(a) ? 'Android phone' : 'Android tablet') : /Macintosh/.test(a) ? 'Mac or iPad' : /Windows/.test(a) ? 'Windows computer' : /CrOS/.test(a) ? 'Chromebook' : 'Device';
  const browser = /EdgA?\//.test(a) ? 'Edge' : /Firefox|FxiOS/.test(a) ? 'Firefox' : /Chrome|CriOS/.test(a) ? 'Chrome' : /Safari/.test(a) ? 'Safari' : '';
  return browser ? `${what}, ${browser}` : what;
}
