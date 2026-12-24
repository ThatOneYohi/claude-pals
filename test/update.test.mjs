// The "Update available" sign, against real git repositories in a temporary folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { addedLines, createUpdates, newsTour, tldr } from '../update.mjs';

const git = (dir, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
function setup(t) {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-update-')), main = path.join(home, 'main'), copy = path.join(home, 'copy');
  t.after(() => rmSync(home, { recursive: true, force: true }));
  mkdirSync(main); git(main, 'init', '-q'); git(main, 'symbolic-ref', 'HEAD', 'refs/heads/main');
  const push = (file, text) => { appendFileSync(path.join(main, file), text); git(main, 'add', '.'); git(main, 'commit', '-qm', 'x'); };
  push('CHANGELOG.md', '# Changelog\n\n- The first version.\n');
  git(home, 'clone', '-q', main, copy);
  return { home, main, copy, push };
}

test('only new changelog lines count, without links to other docs', () => {
  assert.deepEqual(addedLines('+++ b/CHANGELOG.md\n+### Added\n+- See [settings](docs/settings.md) and [us](https://example.com).\n-- Old\n'), ['See settings and [us](https://example.com).']);
});

test('the guide tells the short version', async () => {
  assert.equal(tldr('A **manager**: type `/manager` and a job. It looks for pals.'), 'A **manager**: type /manager and a job.');
  assert.equal(tldr('Works with Node 18.5 and [newer](https://example.com)'), 'Works with Node 18.5 and newer');
  assert.ok(tldr('word '.repeat(100)).length <= 181);
  const { DEMOS } = await import('../public/tour.js'), lines = Array.from({ length: 8 }, (_, i) => `Thing ${i}. More.`);
  const steps = newsTour({ step: 'pull', lines, more: 3 });
  assert.deepEqual([steps.length, steps[1].text], [9, 'Thing 0.']);
  assert.match(steps[7].text, /5 more/);
  for (const s of steps) assert.ok(s.text && (!s.demo || DEMOS[s.demo]));
  assert.equal(newsTour({ step: 'restart', lines: lines.slice(0, 1), more: 0 }).length, 3);
});

test('from no news, to pull, to restart, to up to date', async (t) => {
  const { copy, push } = setup(t), seen = [];
  const updates = createUpdates({ dir: copy, onChange: (n) => seen.push(n?.step) });
  assert.equal(await updates.check(), null);
  push('server.mjs', '// a refactor\n');
  assert.equal(await updates.check(), null, 'a change nobody notices is not news');
  push('CHANGELOG.md', '- **Hats** for everyone.\n');
  assert.deepEqual(await updates.check(), { step: 'pull', lines: ['**Hats** for everyone.'], more: 0 });
  await updates.check();
  git(copy, 'pull', '-q', 'origin', 'main');
  assert.equal((await updates.look()).step, 'restart', 'the server still runs the old version');
  assert.deepEqual(seen, ['pull', 'restart'], 'tells the page only when something changed');
  assert.equal(await createUpdates({ dir: copy }).check(), null, 'after the restart');
});

test('your own commits are not an update', async (t) => {
  const { copy } = setup(t);
  appendFileSync(path.join(copy, 'CHANGELOG.md'), '- My own feature.\n'); git(copy, 'commit', '-qam', 'mine');
  assert.equal(await createUpdates({ dir: copy }).check(), null);
});

test('quiet when it is turned off, offline or not a clone', async (t) => {
  const { home, main, copy, push } = setup(t);
  const online = createUpdates({ dir: copy }), off = createUpdates({ dir: copy, enabled: false });
  push('CHANGELOG.md', '- New.\n');
  assert.equal(await off.check(), null);
  assert.equal((await online.check()).step, 'pull');
  rmSync(main, { recursive: true, force: true });
  assert.equal((await online.check()).step, 'pull', 'news stays when a later check fails');
  const zip = path.join(home, 'zip'); mkdirSync(zip); writeFileSync(path.join(zip, 'CHANGELOG.md'), '- x\n');
  assert.equal(await createUpdates({ dir: zip }).check(), null);
});

test('updating only moves main forward, and leaves your own work alone', async (t) => {
  const { copy, push } = setup(t), read = () => readFileSync(path.join(copy, 'CHANGELOG.md'), 'utf8');
  const updates = createUpdates({ dir: copy });
  push('CHANGELOG.md', '- New.\n');
  writeFileSync(path.join(copy, 'CHANGELOG.md'), 'mine');
  await assert.rejects(updates.pull(), /changes of its own/); assert.equal(read(), 'mine');
  git(copy, 'checkout', '-q', '.'); git(copy, 'checkout', '-qb', 'other');
  await assert.rejects(updates.pull(), /"other"/);
  git(copy, 'checkout', '-q', 'main');
  assert.equal((await updates.pull()).step, 'restart'); assert.match(read(), /New\./);
});

test('Update now: not while a pal works, then into the new version with the same link and pals', async (t) => {
  const { home, main, copy, push } = setup(t), root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  for (const f of ['public', 'themes', ...execFileSync('git', ['ls-files', '*.mjs', 'package.json'], { cwd: root, encoding: 'utf8' }).split('\n').filter((x) => x && !x.includes('/'))]) cpSync(path.join(root, f), path.join(main, f), { recursive: true });
  push('CHANGELOG.md', '- The app.\n'); git(copy, 'pull', '-q', 'origin', 'main');
  const bin = path.join(home, 'claude.cjs'), done = path.join(home, 'done');    // works until the file "done" is there
  writeFileSync(bin, `#!${process.execPath}
const out = (o) => console.log(JSON.stringify({ session_id: 's1', ...o }));
if (!process.argv.includes('stream-json')) { console.log('A job'); process.exit(0); }
setInterval(() => { if (require('fs').existsSync(${JSON.stringify(done)})) { out({ type: 'result', is_error: false, result: 'ok' }); process.exit(0); } }, 30);
`, { mode: 0o755 });
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  const { PALS_NO_UPDATE_CHECK, ...env } = process.env;
  const server = spawn(process.execPath, ['server.mjs'], { cwd: copy, stdio: ['ignore', 'pipe', 'inherit'], env: { ...env, PORT: port, PET_TOKEN: 'x', PET_CWD: home, PALS_HOME: path.join(home, 'pals'), CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1' } });
  let printed = ''; server.stdout.on('data', (d) => { printed += d; });
  t.after(async () => { if (server.exitCode !== null) return; const gone = new Promise((r) => server.once('exit', r)); server.kill(); await gone; });
  const until = async (what, test) => { for (let i = 0; i < 400; i++) { const v = await test(); if (v) return v; await new Promise((r) => setTimeout(r, 25)); } assert.fail(`never: ${what}`); };
  const starts = () => printed.split('Open:').length - 1;
  await until('started', () => starts() === 1);
  const post = async (url, body = {}) => { const r = await fetch(`http://127.0.0.1:${port}${url}`, { method: 'POST', headers: { 'x-pet-token': 'x' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  const hello = async () => {
    const quit = new AbortController(), r = await fetch(`http://127.0.0.1:${port}/events?t=x`, { signal: quit.signal });
    let buf = ''; for await (const d of r.body) { buf += Buffer.from(d); if (buf.includes('\n\n')) break; }
    quit.abort(); return JSON.parse(buf.split('\n\n')[0].slice(6));
  };
  push('CHANGELOG.md', '- Newer.\n');
  const { petId } = await post('/api/task', { prompt: 'work' });
  const no = await post('/api/news/update');
  assert.equal(no.status, 409); assert.match(no.error, /Can't restart while .+ is working/);
  assert.doesNotMatch(readFileSync(path.join(copy, 'CHANGELOG.md'), 'utf8'), /Newer/);
  assert.equal((await hello()).blocked, no.error, 'the page knows the reason before you click');
  const { petId: two } = await post('/api/task', { prompt: 'hi' }), name = (id, h) => h.pets.find((p) => p.id === id).name;
  await post('/api/task', { petId: two, prompt: '/btw how is it going?' });
  await post('/api/manager', { task: 'a job' });
  const h = await hello();
  assert.ok(h.blocked.includes(`${name(two, h)} is answering a side question, and the manager is looking for pals`), h.blocked);
  assert.equal((await post('/api/news/update')).error, h.blocked);
  writeFileSync(done, '');
  await until('everyone is done', async () => !(await hello()).blocked);
  assert.equal((await post('/api/news/update')).status, 200);
  assert.equal((await post('/api/task', { prompt: 'too late' })).status, 409, 'no new work while it restarts');
  await until('restarted', () => starts() === 2);
  const now = await hello();
  assert.equal(now.news, null); assert.ok(now.pets.some((p) => p.id === petId), 'the pals are still there');
  const gone = new Promise((r) => server.once('exit', r)); server.kill(); await gone;   // stopping the first one stops the new one too
  await assert.rejects(hello());
});
