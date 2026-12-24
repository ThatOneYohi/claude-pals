// The folders you used before: remembered, in order, and still there after a restart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('folders you used before', async (t) => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), bin = path.join(home, 'claude.cjs');
  const [a, b, old] = ['a', 'b', 'old'].map((n) => { const d = path.join(home, n); mkdirSync(d); return d; });
  writeFileSync(bin, `#!${process.execPath}\n`, { mode: 0o755 });
  writeFileSync(path.join(home, 'state.json'), JSON.stringify({ pets: [{ id: 'p1', name: 'Mochi', cwd: old }, { id: 'p2', name: 'Boba', cwd: home }] }));
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  let server;
  const start = async () => {
    server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PALS_NO_UPDATE_CHECK: '1', PORT: port, PET_TOKEN: 'x', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1' } });
    await new Promise((r) => server.stdout.on('data', (d) => { if (String(d).includes('Open:')) r(); }));
  };
  const stop = async () => { const gone = new Promise((r) => server.once('close', r)); server.kill(); await gone; };
  t.after(async () => { await stop(); rmSync(home, { recursive: true, force: true }); });
  const post = async (url, body) => (await fetch(`http://127.0.0.1:${port}${url}`, { method: 'POST', headers: { 'x-pet-token': 'x' }, body: JSON.stringify(body) })).status;
  const folders = async () => {                                                  // as a page that opens now would get them
    const quit = new AbortController(), r = await fetch(`http://127.0.0.1:${port}/events?t=x`, { signal: quit.signal });
    let buf = ''; for await (const d of r.body) { buf += Buffer.from(d); if (buf.includes('\n\n')) break; }
    quit.abort(); return JSON.parse(buf.split('\n\n')[0].slice(6)).folders;
  };

  await start();
  assert.deepEqual(await folders(), [old], 'starts with the folders pals already work in, without the default one');
  for (const cwd of [a, b, `${a}/`, undefined]) assert.equal(await post('/api/task', { prompt: 'hi', cwd }), 200);
  assert.equal(await post('/api/task', { prompt: 'hi', cwd: path.join(home, 'nope') }), 400);
  assert.deepEqual(await folders(), [a, b, old], 'newest first, no doubles, no folders that do not exist');
  assert.equal(await post('/api/folders/forget', { folder: b }), 200);
  assert.deepEqual(await folders(), [a, old]);
  await stop(); await start();
  assert.deepEqual(await folders(), [a, old], 'the same after a restart');
});
