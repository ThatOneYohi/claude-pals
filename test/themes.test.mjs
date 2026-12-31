import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORLDS } from '../themes.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), builtin = path.join(root, 'themes');
const settings = (css) => Object.fromEntries([...css.matchAll(/^\s*--([a-z0-9-]+):\s*([^;]+);/gm)].map((m) => [m[1], m[2]]));
const base = settings(await readFile(path.join(builtin, 'meadow.css'), 'utf8'));

test('the default theme sets every colour the page uses', async () => {
  const css = await readFile(path.join(root, 'public/style.css'), 'utf8') + await readFile(path.join(root, 'public/sky.css'), 'utf8');
  const own = new Set(['fur', 'dress', 'hair', 'ground', 'dx', 'g', 'room', 'down', 'kid', 'time-top', 'time-mid', 'time-low', 'time-mix', 'time-dim', 'gloom', 'starry', 'a', 'b', 'c', 'news', 'on-news']);   // set by the page from the accent, per theme in the shop, per pal, per group, per heart or by the clock
  for (const [, name] of css.matchAll(/var\(--([a-z0-9-]+)/g)) assert.ok(own.has(name) || name in base, `--${name} is missing from meadow.css`);
});

test('built-in themes use known settings and are readable', async () => {
  const lum = (hex) => { const [r, g, b] = hex.match(/[0-9a-f]{2}/gi).map((x) => { const c = parseInt(x, 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const f of await readdir(builtin)) {
    const css = await readFile(path.join(builtin, f), 'utf8'), s = settings(css), first = settings(await readFile(path.join(builtin, `${WORLDS[s.world].theme}.css`), 'utf8'));
    assert.match(css, /^\/\* Theme: .+ \*\//, f);
    for (const k of Object.keys(s)) assert.ok(k in base || k in first, `${f}: unknown setting --${k}`);
    const all = { ...base, ...first, ...s };
    for (const bg of ['panel', 'panel-soft', 'chip', 'chip-hover', 'selected', 'msg', 'msg-you', 'note', 'bad', 'good']) assert.ok(contrast(all.text, all[bg]) >= 4.5, `${f}: text on ${bg} is ${contrast(all.text, all[bg]).toFixed(1)}`);
    const [num, dot] = ['robot', 'bin'].includes(s.world) ? [all['on-accent'], all.accent] : ['#ffffff', all['accent-dark']];   // (--on-news on --news)
    assert.ok(contrast(num, dot) >= 3.9, `${f}: the number of unread messages is ${contrast(num, dot).toFixed(1)}`);
    for (const [fg, bg] of [['text-dim', 'panel'], ['link', 'chip'], ['link', 'msg'], ['code-text', 'code']]) assert.ok(contrast(all[fg], all[bg]) >= 4.5, `${f}: ${fg} on ${bg} is ${contrast(all[fg], all[bg]).toFixed(1)}`);
  }
});

test('themes can be added, replaced, chosen and removed while the server runs', { timeout: 40_000 }, async (t) => {
  const home = await mkdtemp(path.join(os.tmpdir(), 'pals-test-')), mine = path.join(home, 'themes');
  const port = 20_000 + Math.floor(Math.random() * 20_000), url = `http://localhost:${port}`;
  await mkdir(mine);
  const server = spawn(process.execPath, ['server.mjs'], { cwd: root, env: { ...process.env, PALS_NO_UPDATE_CHECK: '1', PALS_HOME: home, PORT: String(port), PET_TOKEN: 'test', CLAUDE_BIN: '/no/claude/in/tests' } });
  t.after(async () => { server.kill(); await new Promise((r) => (server.exitCode !== null ? r() : server.once('exit', r))); await rm(home, { recursive: true, force: true }); });
  await new Promise((ok, no) => { server.stdout.on('data', (d) => String(d).includes('Open:') && ok()); server.once('exit', () => no(new Error('server stopped'))); });

  const events = [], stop = new AbortController(); t.after(() => stop.abort());
  const stream = await fetch(`${url}/events?t=test`, { signal: stop.signal });
  (async () => { let buf = ''; for await (const c of stream.body) { buf += Buffer.from(c); const parts = buf.split('\n\n'); buf = parts.pop(); for (const p of parts) events.push(JSON.parse(p.slice(6))); } })().catch(() => {});
  const until = async (fn) => { for (let i = 0; i < 100; i++) { const e = events.findLast((x) => x.type === 'theme' && fn(x)); if (e) return e; await new Promise((r) => setTimeout(r, 80)); } throw new Error('the page was not told'); };
  const choose = (theme, token = 'test') => fetch(`${url}/api/prefs`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-pet-token': token }, body: JSON.stringify({ theme }) });
  const css = async (f) => (await fetch(`${url}/themes/${f}`)).text();

  await writeFile(path.join(mine, 'my theme.css'), '/* Theme: Mine */ :root { --accent: #123456; }');
  const added = await until((e) => e.themes.some((x) => x.id === 'my theme'));
  assert.deepEqual(added.themes.find((x) => x.id === 'my theme'), { id: 'my theme', name: 'Mine', own: true, world: 'yard', scene: 'meadow', colors: ['', '', '#123456'], price: 0 });

  assert.equal((await choose('my theme')).status, 200);
  const on = await until((e) => e.theme === 'my theme');
  assert.match(await (await fetch(url)).text(), /href="themes\/my%20theme\.css\?v=/);

  await writeFile(path.join(mine, 'my theme.css'), '/* Theme: Mine */ :root { --accent: #abcdef; --text: #000; }');
  await until((e) => e.theme === 'my theme' && e.version !== on.version);
  assert.match(await css('my%20theme.css'), /abcdef/);

  await writeFile(path.join(mine, 'night.css'), '/* Theme: My night */ :root {}');     // same name as a built-in one: yours is used
  await until((e) => e.themes.some((x) => x.id === 'night' && x.own));
  assert.match(await css('night.css'), /My night/);

  // a theme of yours for another world only has to list what it changes, and the portal goes back to the theme you had there
  const post = (p, body) => fetch(`${url}${p}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-pet-token': 'test' }, body: JSON.stringify(body) });
  await post('/api/world', { id: 'yard' }); await post('/api/save', { save: { coins: 360 } }); for (const id of ['robot', 'trail']) assert.equal((await post('/api/world', { id })).status, 200);
  await choose('my theme');
  const go = (what) => fetch(`${url}/api/prefs`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-pet-token': 'test' }, body: JSON.stringify(what) });
  await writeFile(path.join(mine, 'my robots.css'), '/* Theme: Robots */ :root { --world: robot; --accent: #00ff00; }');
  await until((e) => e.themes.some((x) => x.id === 'my robots' && x.world === 'robot' && x.scene === 'city'));
  assert.match(await css('my%20robots.css'), /--b1:[\s\S]*#00ff00/);
  await writeFile(path.join(mine, 'old sea.css'), '/* Theme: Sea */ :root { --sea: #3fb8cc; }');
  await until((e) => e.themes.some((x) => x.id === 'old sea' && x.world === 'yard' && x.scene === 'beach'));
  assert.equal((await go({ world: 'robot' })).status, 200); await until((e) => e.theme === 'city');
  assert.match(await (await fetch(url)).text(), /<html lang="en" data-world="robot" data-scene="city">/, 'a reload starts in that world');
  assert.equal((await go({ theme: 'lava' })).status, 403, 'it is in the shop'); assert.equal((await post('/api/theme', { id: 'lava' })).status, 200); await until((e) => e.theme === 'lava'); await go({ world: 'trail' }); await until((e) => e.theme === 'islands');
  await go({ world: 'robot' }); await until((e) => e.theme === 'lava' && e.version);
  assert.equal((await go({ world: 'moon' })).status, 404);
  await go({ weather: false }); await until((e) => e.weather === false);
  await go({ theme: 'my theme' }); await until((e) => e.theme === 'my theme');

  await rm(path.join(mine, 'my theme.css'));
  await until((e) => e.theme === 'meadow');                                             // the chosen one is gone: back to the default

  assert.equal((await choose('nope')).status, 404);
  assert.equal((await choose('beach', 'wrong')).status, 401);
  for (const bad of ['..%2fstate.json', '..%2f..%2fserver.mjs', 'state.json', '%2e%2e%2fpackage.json']) assert.ok([403, 404].includes((await fetch(`${url}/themes/${bad}`)).status), bad);
});
