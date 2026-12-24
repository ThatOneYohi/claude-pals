// Unread messages: what counts as news, reading it, and that it survives a restart. Against a stand-in for Claude.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FAKE = `#!${process.execPath}
const out = (o) => console.log(JSON.stringify({ session_id: 's1', ...o }));
if (!process.argv.includes('stream-json')) { console.log('A job'); process.exit(0); }
require('readline').createInterface({ input: process.stdin }).on('line', (l) => {
  const msg = JSON.parse(l);
  if (msg.type === 'control_request') { out({ type: 'result', is_error: true, result: '' }); return; }
  if (msg.type !== 'user') return;
  out({ type: 'system', subtype: 'init' });
  out({ type: 'user', isReplay: true, message: { content: msg.message.content } });
  if (msg.message.content === 'wait') return;
  out({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'k1', name: 'Task', input: { description: 'helper' } }] } });
  out({ type: 'assistant', parent_tool_use_id: 'k1', message: { content: [{ type: 'text', text: 'helper talk' }] } });
  out({ type: 'assistant', message: { content: [{ type: 'text', text: 'All fixed' }] } });
  out({ type: 'result', is_error: false, result: 'All fixed', num_turns: 1 });
});
`;

test('unread messages', async (t) => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), bin = path.join(home, 'claude.cjs');
  writeFileSync(bin, FAKE, { mode: 0o755 });
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  let server;
  const start = async () => {
    server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PALS_NO_UPDATE_CHECK: '1', PORT: port, PET_TOKEN: 'x', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1' } });
    await new Promise((r) => server.stdout.on('data', (d) => { if (String(d).includes('Open:')) r(); }));
  };
  const stop = async () => { const gone = new Promise((r) => server.once('close', r)); server.kill(); await gone; };
  t.after(async () => { await stop(); rmSync(home, { recursive: true, force: true }); });
  const post = async (url, body) => { const r = await fetch(`http://127.0.0.1:${port}${url}`, { method: 'POST', headers: { 'x-pet-token': 'x' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  const pal = async () => {                                                      // the pal as a page that opens now would get it
    const quit = new AbortController(), r = await fetch(`http://127.0.0.1:${port}/events?t=x`, { signal: quit.signal });
    let buf = ''; for await (const d of r.body) { buf += Buffer.from(d); if (buf.includes('\n\n')) break; }
    quit.abort(); return JSON.parse(buf.split('\n\n')[0].slice(6)).pets[0];
  };
  const idle = async () => { for (let i = 0; i < 250; i++) { const p = await pal(); if (!p.busy) return p; await new Promise((r) => setTimeout(r, 20)); } assert.fail('never finished'); };
  const news = (p) => p.log.filter((e) => e.unread).map((e) => e.text);

  await start();
  const { petId } = await post('/api/task', { prompt: 'fix it' });
  assert.deepEqual(news(await idle()), ['All fixed'], "only the pal's own words, not its steps, its helpers or yours");
  await stop(); await start();
  assert.deepEqual(news(await pal()), ['All fixed'], 'still unread after a restart');
  assert.equal((await post('/api/read', { petId })).status, 200);
  assert.deepEqual(news(await pal()), []);
  assert.equal((await post('/api/read', { petId: 'nobody' })).status, 404);

  await post('/api/task', { petId, prompt: 'wait' });
  await new Promise((r) => setTimeout(r, 300));
  await post('/api/stop', { petId });
  const p = await idle();
  assert.equal(p.log.at(-1).text, 'Stopped.');
  assert.deepEqual(news(p), [], 'stopping a pal yourself is not news');
});
