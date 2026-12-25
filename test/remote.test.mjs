// Phone access: who gets in from outside, and who doesn't. The headers are the ones Tailscale Serve sends (ipn/ipnlocal/serve.go).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, statSync } from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRemote, readSettings, nameOf, COOKIE } from '../remote.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'my-mac.tail1234.ts.net', ORIGIN = `https://${HOST}`, ME = 'you@example.com';
const via = (more = {}) => ({ host: HOST, origin: ORIGIN, 'x-forwarded-host': HOST, 'x-forwarded-proto': 'https', 'x-forwarded-for': '100.64.0.2', 'tailscale-user-login': ME, 'user-agent': 'Mozilla/5.0 (Linux; Android 16) Chrome/140 Mobile Safari/537.36', ...more });

async function yard(t, env = {}) {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), bin = path.join(home, 'claude.cjs');
  // This Claude answers with what it finds in its environment
  writeFileSync(bin, `#!${process.execPath}\nconst out = (o) => console.log(JSON.stringify({ session_id: 's1', ...o }));\nif (!process.argv.includes('stream-json')) { console.log('A job'); process.exit(0); }\nrequire('readline').createInterface({ input: process.stdin }).on('line', (l) => { out({ type: 'user', isReplay: true, message: JSON.parse(l).message }); const text = 'token:' + (process.env.PET_TOKEN || 'none'); out({ type: 'assistant', message: { content: [{ type: 'text', text }] } }); out({ type: 'result', is_error: false, result: text }); }).on('close', () => process.exit(0));\n`, { mode: 0o755 });
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  let server, said = '';
  const start = async (more = {}) => {
    server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PALS_NO_UPDATE_CHECK: '1', PORT: port, PET_TOKEN: 'secret', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1', PALS_REMOTE: '', PALS_REMOTE_USER: '', ...env, ...more } });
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
  await start();
  return { home, port, ask, laptop, phone, hello, pair, start, stop, said: () => said };
}
const ON = { PALS_REMOTE: ORIGIN, PALS_REMOTE_USER: ME };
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
  for (const url of ['/api/terminal', '/api/news/update', '/api/alerts/test', '/api/phone/code', '/api/phone/forget']) assert.equal((await phone(url, {}, { cookie })).status, 403, url);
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
    const r = createRemote({ address: ORIGIN, user: ME, port: 1, file, onChange: (ids) => gone.push(...ids) });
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
  const off = createRemote({ address: ORIGIN, user: '', port: 1, file: '/nowhere' }); assert.equal(off.on, false); assert.ok(off.problem);
  assert.equal(nameOf('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit CriOS/140 Mobile Safari/604'), 'iPhone, Chrome'); assert.equal(nameOf(''), 'Device');
});
