// Phone access: who gets in from outside, and who doesn't. The headers are the ones Tailscale Serve sends (ipn/ipnlocal/serve.go).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, statSync } from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRemote, readSettings, nameOf, COOKIE } from '../remote.mjs';
import { createSetup } from '../tailscale.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'my-mac.tail1234.ts.net', ORIGIN = `https://${HOST}`, ME = 'you@example.com';
const via = (more = {}) => ({ host: HOST, origin: ORIGIN, 'x-forwarded-host': HOST, 'x-forwarded-proto': 'https', 'x-forwarded-for': '100.64.0.2', 'tailscale-user-login': ME, 'user-agent': 'Mozilla/5.0 (Linux; Android 16) Chrome/140 Mobile Safari/537.36', ...more });

async function yard(t, on = null, env = {}) {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), bin = path.join(home, 'claude.cjs');
  // This Claude answers with what it finds in its environment
  writeFileSync(bin, `#!${process.execPath}\nconst out = (o) => console.log(JSON.stringify({ session_id: 's1', ...o }));\nif (!process.argv.includes('stream-json')) { console.log('A job'); process.exit(0); }\nrequire('readline').createInterface({ input: process.stdin }).on('line', (l) => { out({ type: 'user', isReplay: true, message: JSON.parse(l).message }); const text = 'token:' + (process.env.PET_TOKEN || 'none'); out({ type: 'assistant', message: { content: [{ type: 'text', text }] } }); out({ type: 'result', is_error: false, result: text }); }).on('close', () => process.exit(0));\n`, { mode: 0o755 });
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  let server, said = '';
  const start = async (more = {}) => {
    server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PALS_NO_UPDATE_CHECK: '1', PORT: port, PET_TOKEN: 'secret', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1', PALS_TAILSCALE: path.join(home, 'tailscale'), ...env, ...more } });
    await new Promise((r) => server.stdout.on('data', (d) => { said += d; if (said.includes('Open:')) r(); }));
  };
  const stop = async () => { const gone = new Promise((r) => server.once('close', r)); server.kill(); await gone; said = ''; };
  t.after(async () => { await stop(); rmSync(home, { recursive: true, force: true }); });
  // (not fetch: that one doesn't let you choose the Host)
  const ask = (method, url, headers, body) => new Promise((ok, no) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: url, headers }, (res) => {
      let text = ''; const done = () => { let json = {}; try { json = JSON.parse(text); } catch {} ok({ status: res.statusCode, headers: res.headers, text, json, res }); };
      res.on('data', (d) => { text += d; if (/event-stream/.test(res.headers['content-type']) && text.includes('\n\n')) done(); }); res.on('end', done);
    });
    req.on('error', no); req.end(body === undefined ? undefined : JSON.stringify(body));
  });
  const laptop = (url, body = {}, more = {}) => ask('POST', url, { host: `localhost:${port}`, 'x-pet-token': 'secret', ...more }, body);
  const phone = (url, body = {}, more = {}) => ask('POST', url, via(more), body);
  const hello = async (headers) => { const r = await ask('GET', '/events', headers); r.res.destroy(); return r.status === 200 ? { ...JSON.parse(r.text.split('\n\n')[0].slice(6)), cookie: r.headers['set-cookie'] } : r.status; };
  const pair = async () => { const { json } = await laptop('/api/phone/code'); const r = await phone('/api/pair', { code: json.code }); assert.equal(r.status, 200, r.text); return r.headers['set-cookie'][0]; };
  if (on) writeFileSync(path.join(home, 'phone.json'), JSON.stringify(on));      // the 📱 switch is on
  await start();
  return { home, port, ask, laptop, phone, hello, pair, start, stop, said: () => said };
}
const ON = { on: true, address: ORIGIN, user: ME };
const value = (cookie) => cookie.split(';')[0];

test('phone access is off until you turn it on', async (t) => {
  const { ask, phone, laptop } = await yard(t);
  assert.equal((await ask('GET', '/', via())).status, 403);
  assert.equal((await phone('/api/pair', { code: 'x' })).status, 403);
  assert.equal((await laptop('/api/phone/code')).status, 409, 'and there are no codes');
  assert.equal((await laptop('/api/presence')).status, 200, 'the laptop works like always');
});

test('a wrong host, origin, login or token is refused', async (t) => {
  const { ask, laptop, phone, hello, pair, port } = await yard(t, ON), local = `localhost:${port}`;
  const cookie = value(await pair());
  assert.equal((await phone('/api/presence', {}, { cookie })).status, 200, 'the right one gets in');

  for (const [why, bad] of Object.entries({
    'another host': { host: 'evil.example' }, 'the host of another machine': { host: 'other.tail1234.ts.net' },
    'another origin': { origin: 'https://evil.example' }, 'a machine in the same tailnet': { origin: 'https://other.tail1234.ts.net' }, 'plain http': { origin: `http://${HOST}` }, 'another port': { origin: `${ORIGIN}:8443` }, 'origin null': { origin: 'null' },
    'another login': { 'tailscale-user-login': 'someone@example.com' }, 'Funnel': { 'tailscale-user-login': '', 'tailscale-funnel-request': '?1' },
    'not over HTTPS': { 'x-forwarded-proto': 'http' },
    // Serve passes on the Host the visitor sent, so someone in the tailnet can write this:
    'posing as the laptop': { host: local, origin: `http://${local}`, 'x-pet-token': 'secret' },
  })) {
    assert.equal((await phone('/api/presence', {}, { cookie, ...bad })).status, 403, why);
    assert.equal(await hello({ ...via({ cookie, ...bad }) }), 403, `${why}, for the events`);
    assert.equal((await ask('GET', '/', via({ cookie, ...bad }))).status, 403, `${why}, for the page`);
  }
  const noOrigin = via({ cookie }); delete noOrigin.origin;
  assert.equal((await ask('POST', '/api/presence', noOrigin, {})).status, 403, 'a POST without an origin');
  assert.equal(await hello({ ...noOrigin, 'sec-fetch-site': 'same-site' }), 401, 'another page in the tailnet reads the events');
  const bare = { host: HOST, cookie };
  assert.equal((await ask('GET', '/', bare)).status, 403, 'the right host, but not through Tailscale');

  // Not paired
  for (const c of [undefined, `${COOKIE}=`, `${COOKIE}=${'a'.repeat(43)}`, cookie.slice(0, -1)]) {
    assert.equal((await phone('/api/presence', {}, c === undefined ? {} : { cookie: c })).status, 401);
    assert.equal(await hello(via(c === undefined ? {} : { cookie: c })), 401);
  }
  // The laptop's token is worth nothing outside, and a phone's cookie nothing on the laptop
  assert.equal((await phone('/api/presence', {}, { 'x-pet-token': 'secret' })).status, 401);
  assert.equal((await phone('/api/presence?t=secret')).status, 401);
  assert.equal((await laptop('/api/presence', {}, { 'x-pet-token': 'wrong' })).status, 401);
  assert.equal((await ask('POST', '/api/presence', { host: local, cookie }, {})).status, 401);
  assert.equal((await laptop('/api/presence', {}, { host: 'evil.example' })).status, 403);
  assert.equal((await laptop('/api/presence', {}, { origin: 'https://evil.example' })).status, 403);
});

test('a phone is paired with a code that works once', async (t) => {
  const { home, port, ask, laptop, phone, hello, pair, start, stop, said } = await yard(t, ON);
  assert.equal((await phone('/api/pair', { code: 'ABCD2345' })).status, 410, 'nobody asked for a code');
  assert.equal((await phone('/api/phone/code')).status, 401, 'a phone can not make one');
  const { json } = await laptop('/api/phone/code');
  assert.match(json.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/); assert.equal(json.link, `${ORIGIN}/#pair=${json.code.replace('-', '')}`);
  assert.equal((await phone('/api/pair', { code: 'WRONG' })).status, 403);
  const ok = await phone('/api/pair', { code: json.code.toLowerCase() }), cookie = ok.headers['set-cookie'][0];
  for (const flag of ['__Host-', 'Secure', 'HttpOnly', 'SameSite=Strict', 'Path=/']) assert.ok(cookie.includes(flag), flag);
  assert.equal((await phone('/api/pair', { code: json.code })).status, 410, 'used up');

  const h = await hello(via({ cookie: value(cookie) }));
  assert.equal(h.phone, 'Android phone, Chrome'); assert.equal(h.phones, undefined, 'a phone does not see the other phones');
  assert.match(h.cookie[0], /Max-Age=2592000/, 'and stays paired while it is used');

  // On disk: only a fingerprint of the key, in a file of your own
  const file = path.join(home, 'phones.json'), saved = readFileSync(file, 'utf8');
  assert.ok(!saved.includes(value(cookie).split('=')[1])); if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600);
  assert.ok(!said().includes(json.code) && !said().includes(value(cookie)), 'nothing secret in the log');
  await stop(); await start();
  assert.equal((await phone('/api/presence', {}, { cookie: value(cookie) })).status, 200, 'still paired after a restart');

  // Five wrong guesses and the code is gone
  const second = (await laptop('/api/phone/code')).json.code;
  for (let i = 0; i < 5; i++) assert.equal((await phone('/api/pair', { code: `NOPE${i}` })).status, 403);
  assert.equal((await phone('/api/pair', { code: second })).status, 410);

  // Remove it on the laptop: it is out at once, also from a stream that is open
  const line = await ask('GET', '/events', via({ cookie: value(cookie) })), ended = new Promise((r) => line.res.on('end', r));
  await laptop('/api/phone/forget', { id: JSON.parse(readFileSync(file, 'utf8'))[0].id }); await ended;
  assert.equal((await phone('/api/presence', {}, { cookie: value(cookie) })).status, 401);
  const again = value(await pair());
  // Removed halfway through a message: it doesn't count any more
  const late = value(await pair()), id = JSON.parse(readFileSync(file, 'utf8')).at(-1).id, slow = new Promise((r) => {
    const req = http.request({ host: '127.0.0.1', port, method: 'POST', path: '/api/task', headers: { ...via({ cookie: late }), 'transfer-encoding': 'chunked' } }, (res) => { res.resume(); r(res.statusCode); });
    req.write('{"prompt":'); setTimeout(async () => { await laptop('/api/phone/forget', { id }); req.end('"hi"}'); }, 100);
  });
  assert.equal(await slow, 401);
  await laptop('/api/phone/code'); assert.equal((await phone('/api/pair', { code: { toString: 1 } })).status, 403, 'a code that is no text');
  assert.match((await phone('/api/phone/leave', {}, { cookie: again })).headers['set-cookie'][0], /Max-Age=0/);
  assert.equal((await phone('/api/presence', {}, { cookie: again })).status, 401, 'or the phone leaves by itself');
});

test('what belongs to the laptop stays there', async (t) => {
  const { ask, laptop, phone, pair, hello, port } = await yard(t, ON), cookie = value(await pair());
  for (const url of ['/api/terminal', '/api/news/update', '/api/alerts/test', '/api/phone/switch', '/api/phone/code', '/api/phone/forget']) assert.equal((await phone(url, {}, { cookie })).status, 403, url);
  assert.equal((await phone('/mcp', { jsonrpc: '2.0', id: 1, method: 'ping' }, { cookie, 'x-pal-key': 'x' })).status, 404);
  assert.equal((await ask('POST', '/mcp', { host: `localhost:${port}` }, {})).status, 401, '(it is there on the laptop)');
  for (const url of ['/../server.mjs', '/%2e%2e/server.mjs', '/..%2fserver.mjs', '/%2e%2e%2f%2e%2e%2fetc/passwd', '/themes/..%2f..%2fserver.mjs']) assert.equal([403, 404].includes((await ask('GET', url, via({ cookie }))).status), true, url);
  assert.equal((await ask('GET', '/%', via({ cookie }))).status, 400);

  // A pal can't find the token in its environment, and what it earns counts without a page
  await laptop('/api/save', { save: { coins: 5 } });
  const { json } = await phone('/api/task', { prompt: 'hi' }, { cookie });
  let h; for (let i = 0; i < 200; i++) { h = await hello(via({ cookie })); if (h.pets.find((p) => p.id === json.petId)?.log.some((e) => /XP/.test(e.text))) break; await new Promise((r) => setTimeout(r, 20)); }
  assert.ok(JSON.stringify(h.pets).includes('token:none'), JSON.stringify(h.pets[0]?.log));
  assert.ok(!JSON.stringify(h).includes('secret')); assert.equal(h.save.coins, 8); assert.equal(h.save.tasks, 1);
});

test('a phone is out even when the file can not be written', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), gone = [], file = path.join(dir, 'phones.json');
  try {
    const r = createRemote({ port: 1, file, onChange: (ids) => gone.push(...ids) }); r.use(ORIGIN, ME);
    const { phone } = r.pair({ headers: via() }, r.newCode().code); assert.equal(r.list().length, 1);
    rmSync(dir, { recursive: true }); writeFileSync(dir, '');                   // (a file where the folder was)
    assert.throws(() => r.forget(phone.id)); assert.deepEqual([gone, r.list()], [[phone.id], []]);
    assert.throws(() => r.forget(phone.id), 'and it keeps saying so');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the settings are checked before anything opens', () => {
  assert.equal(readSettings('', ''), null);
  assert.deepEqual(readSettings('my-mac.tail1234.ts.net', ' You@Example.com '), { origin: ORIGIN, host: HOST, user: ME });
  assert.equal(readSettings(`${ORIGIN}:8443/`, ME).host, `${HOST}:8443`);
  for (const [a, u] of [['http://my-mac.tail1234.ts.net', ME], ['https://pals.example.com', ME], ['https://evilts.net', ME], [ORIGIN, ''], ['::', ME]]) { const r = readSettings(a, u); assert.ok(r.problem && !r.origin, a); }
  const off = createRemote({ port: 1, file: '/nowhere' }); assert.throws(() => off.use(ORIGIN, '')); assert.equal(off.on, false);
  assert.equal(nameOf('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit CriOS/140 Mobile Safari/604'), 'iPhone, Chrome'); assert.equal(nameOf(''), 'Device');
});

// A Tailscale that does what a file tells it to, and keeps what it serves
const TAILSCALE = (dir) => `#!${process.execPath}
const fs = require('fs'), f = (n) => ${JSON.stringify(dir)} + '/ts-' + n + '.json', read = (n, d) => { try { return JSON.parse(fs.readFileSync(f(n))); } catch { return d; } }, a = process.argv.slice(2);
fs.appendFileSync(f('calls'), a.join(' ') + '\\n');
if (a[0] === 'status') console.log(JSON.stringify(read('status', {})));
else if (a[1] === 'status') console.log(JSON.stringify(read('serve', {})));
else { const port = /https=(\\d+)/.exec(a.join(' '))[1], s = read('serve', {}), name = 'my-mac.tail1234.ts.net:' + port;
  if (a.at(-1) === 'off') { delete s.TCP[port]; delete s.Web[name]; fs.writeFileSync(f('serve'), JSON.stringify(s)); }
  else { const go = () => { (s.TCP ??= {})[port] = { HTTPS: true }; (s.Web ??= {})[name] = { Handlers: { '/': { Proxy: 'http://127.0.0.1:' + a.at(-1) } } }; fs.writeFileSync(f('serve'), JSON.stringify(s)); process.exit(0); };
    if (read('https', true)) go(); else { console.log('\\nServe is not enabled on your tailnet.\\nTo enable, visit:\\n\\n         https://login.tailscale.com/f/serve?node=abc\\n'); setInterval(() => read('https', true) && go(), 30); } } }
`;
test('the switch sets up Tailscale by itself, and asks for what only you can do', { skip: process.platform === 'win32' }, async (t) => {
  const { home, laptop, phone, hello, pair, start, stop, port } = await yard(t), put = (n, v) => writeFileSync(path.join(home, `ts-${n}.json`), JSON.stringify(v));
  const now = async () => (await hello({ host: `localhost:${port}`, 'x-pet-token': 'secret' })).remote;
  const until = async (step) => { let r; for (let i = 0; i < 150; i++) { r = await now(); if (r.step === step) return r; await laptop('/api/phone/switch', { on: true }); await new Promise((ok) => setTimeout(ok, 30)); } assert.fail(`waited for ${step}, got ${JSON.stringify(r)}`); };
  assert.deepEqual(await now(), { on: false, step: '', url: '', message: '', address: '' }, 'nothing is said about Tailscale before that');

  await laptop('/api/phone/switch', { on: true }); await until('install');
  writeFileSync(path.join(home, 'tailscale'), TAILSCALE(home), { mode: 0o755 });
  put('status', { BackendState: 'NeedsLogin', AuthURL: 'https://evil.example/login' }); assert.equal((await until('login')).url, '', 'only links to Tailscale');
  put('status', { BackendState: 'Stopped' }); await until('start');
  // Port 443 belongs to another app, and 8443 is open to the internet: neither is touched
  const others = { TCP: { 443: { HTTPS: true } }, Web: { [`${HOST}:443`]: { Handlers: { '/': { Proxy: 'http://127.0.0.1:3000' } } } }, AllowFunnel: { [`${HOST}:8443`]: true } };
  put('serve', others); put('https', false);
  const running = { BackendState: 'Running', Self: { DNSName: `${HOST}.`, UserID: 7 }, User: { 7: { LoginName: 'You@Example.com' } }, Peer: {} }; put('status', running);
  assert.equal((await until('https')).url, 'https://login.tailscale.com/f/serve?node=abc');
  assert.equal((await phone('/api/pair', { code: 'x' })).status, 403, 'still closed');
  put('https', true);
  const ready = await until('ready'); assert.equal(ready.address, `${ORIGIN}:10000`); assert.equal(ready.message, 'no phone');
  put('status', { ...running, Peer: { a: { UserID: 7, OS: 'iOS' }, b: { UserID: 8, OS: 'android' } } }); await laptop('/api/phone/switch', { on: true });
  for (let i = 0; i < 100 && (await now()).message; i++) await new Promise((ok) => setTimeout(ok, 30)); assert.equal((await now()).message, '');

  const there = { host: `${HOST}:10000`, origin: `${ORIGIN}:10000` };
  const { json } = await laptop('/api/phone/code'), cookie = value((await phone('/api/pair', { code: json.code }, there)).headers['set-cookie'][0]);
  assert.equal((await phone('/api/presence', {}, { ...there, cookie })).status, 200);
  await stop(); await start(); assert.equal((await phone('/api/presence', {}, { ...there, cookie })).status, 200, 'still on after a restart');

  const line = await new Promise((ok) => http.get({ host: '127.0.0.1', port, path: '/events', headers: via({ ...there, cookie }) }, ok)), ended = new Promise((r) => line.on('close', r)); line.resume();
  await laptop('/api/phone/switch', { on: false }); await ended;
  assert.equal((await phone('/api/presence', {}, { ...there, cookie })).status, 403, 'off is off');
  assert.deepEqual(JSON.parse(readFileSync(path.join(home, 'ts-serve.json'), 'utf8')), others, 'and Tailscale is as it was');
  assert.ok(!/funnel/i.test(readFileSync(path.join(home, 'ts-calls.json'), 'utf8')));
  await laptop('/api/phone/switch', { on: true }); await until('ready'); assert.equal((await phone('/api/presence', {}, { ...there, cookie })).status, 200, 'on again: your phone still knows the way');
});

test('off is off, also when Tailscale or the disk does not work along', { skip: process.platform === 'win32' }, async (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), bin = path.join(dir, 'tailscale'), file = path.join(dir, 'phone.json'), was = process.env.PALS_TAILSCALE, all = [];
  const put = (n, v) => writeFileSync(path.join(dir, `ts-${n}.json`), JSON.stringify(v)), served = () => JSON.parse(readFileSync(path.join(dir, 'ts-serve.json'), 'utf8')).Web || {};
  const wait = async (ok, what) => { for (let i = 0; i < 300; i++) { if (ok()) return; await new Promise((r) => setTimeout(r, 20)); } assert.fail(what); };
  const make = () => { const remote = createRemote({ port: 9, file: path.join(dir, 'phones.json') }), s = createSetup({ port: 9, file, remote, guardEvery: 100 }); all.push(s); return { s, remote }; };
  const works = () => writeFileSync(bin, TAILSCALE(dir), { mode: 0o755 }), broken = () => writeFileSync(bin, '#!/bin/sh\nexit 1\n', { mode: 0o755 });
  const { fetch } = globalThis; globalThis.fetch = async () => { throw new Error('not in a test'); };
  t.after(() => { all.forEach((s) => s.stop()); globalThis.fetch = fetch; if (was === undefined) delete process.env.PALS_TAILSCALE; else process.env.PALS_TAILSCALE = was; rmSync(dir, { recursive: true, force: true }); });
  process.env.PALS_TAILSCALE = bin; works(); put('serve', {});
  put('status', { BackendState: 'Running', Self: { DNSName: `${HOST}.`, UserID: 7 }, User: { 7: { LoginName: ME } }, Peer: { a: { UserID: 7, OS: 'iOS' } } });
  const { s, remote } = make(), ready = () => wait(() => s.info().step === 'ready', 'ready');

  // Off and on again right away: on wins, and the line is really there
  await s.on(); await ready(); await Promise.all([s.off(), s.on()]); await ready(); await new Promise((r) => setTimeout(r, 200)); assert.equal(Object.keys(served()).length, 1); assert.equal(remote.on, true);

  // Somebody opens it to the internet: it says so by itself, and off still cleans up
  put('serve', { ...JSON.parse(readFileSync(path.join(dir, 'ts-serve.json'), 'utf8')), AllowFunnel: { [`${HOST}:443`]: true } });
  await wait(() => /Funnel/.test(s.info().message), 'noticed'); await s.off(); assert.deepEqual(served(), {}); put('serve', {});

  // Tailscale doesn't answer: nobody gets in, it says so, and the line goes as soon as it can, also after a restart
  await s.on(); await ready(); broken(); await assert.rejects(s.off(), /did not answer/); assert.equal(remote.on, false); await assert.rejects(s.off(), /did not answer/);
  s.stop(); works(); assert.equal(Object.keys(served()).length, 1);
  const later = make(); assert.equal(later.s.info().on, false); later.s.check(); await wait(() => !Object.keys(served()).length, 'removed later');

  // Off while Tailscale just did it, but we didn't hear that yet
  put('https', false); await later.s.on(); await wait(() => later.s.info().step === 'https', 'https');
  put('serve', { TCP: { 443: { HTTPS: true } }, Web: { [`${HOST}:443`]: { Handlers: { '/': { Proxy: 'http://127.0.0.1:9' } } } } });
  await later.s.off(); assert.deepEqual(served(), {});

  // It can't be written down: it keeps saying so, and Tailscale is cleaned up all the same
  put('https', true); await later.s.on(); await wait(() => later.s.info().step === 'ready', 'ready again');
  rmSync(`${file}.tmp`, { force: true }); mkdirSync(`${file}.tmp`);
  await assert.rejects(later.s.off(), /could not save/); assert.equal(later.remote.on, false); assert.deepEqual(served(), {}); await assert.rejects(later.s.off(), /could not save/);
});

test('no new work while the files of Claude Code are being replaced', { skip: process.platform === 'win32' }, async (t) => {
  const { home, laptop } = await yard(t), bin = path.join(home, 'claude.cjs'), done = path.join(home, 'done'), code = readFileSync(bin, 'utf8');
  writeFileSync(bin, code.replace('\n', `\nif (process.argv[2] === 'update') { while (!require('fs').existsSync(${JSON.stringify(done)})) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); process.exit(0); }\n`));
  const going = laptop('/api/claude/update'); await new Promise((r) => setTimeout(r, 100));
  assert.equal((await laptop('/api/task', { prompt: 'hi' })).status, 409); assert.equal((await laptop('/api/claude/update')).status, 409, 'nor a second update');
  writeFileSync(done, ''); assert.equal((await going).status, 200); assert.equal((await laptop('/api/task', { prompt: 'hi' })).status, 200);
});
