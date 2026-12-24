// Burn-out and vacations, against a stand-in for Claude that sends the same messages as the real one.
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
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (!process.argv.includes('stream-json')) { console.log('A job'); process.exit(0); }
const usage = (n) => ({ modelUsage: { m: { contextWindow: 1000 } }, num_turns: n });
let chain = Promise.resolve();
require('readline').createInterface({ input: process.stdin }).on('line', (l) => { chain = chain.then(() => turn(JSON.parse(l))); });
async function turn(msg) {
  if (msg.type !== 'user') return;
  const text = msg.message.content;
  out({ type: 'system', subtype: 'init' });
  if (text === '/compact fail') { out({ type: 'result', is_error: false, result: 'Error: No messages to compact', ...usage(0) }); return; }
  if (text.startsWith('/compact')) {
    out({ type: 'system', subtype: 'status', status: 'compacting' }); await wait(150);
    out({ type: 'system', subtype: 'compact_boundary', compact_metadata: { pre_tokens: 900, post_tokens: 50 } });
    out({ type: 'user', isReplay: true, message: { content: '<local-command-stdout>Compacted </local-command-stdout>' } });
    out({ type: 'result', is_error: false, result: '', ...usage(0) }); return;
  }
  out({ type: 'user', isReplay: true, message: { content: text } });
  if (text === 'slow') await wait(200);
  out({ type: 'assistant', message: { model: 'm', content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 10, cache_read_input_tokens: text === 'small' ? 100 : 850 } } });
  out({ type: 'result', is_error: false, result: 'ok', ...usage(1) });
}
`;

test('burn-out and vacations', async (t) => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), bin = path.join(home, 'claude.cjs');
  writeFileSync(bin, FAKE, { mode: 0o755 });
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  const server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PALS_NO_UPDATE_CHECK: '1', PORT: port, PET_TOKEN: 'x', PET_TIRED: '', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1' } });
  const stop = new AbortController();
  t.after(async () => { stop.abort(); const gone = new Promise((r) => server.once('close', r)); server.kill(); await gone; rmSync(home, { recursive: true, force: true }); });
  await new Promise((r) => server.stdout.on('data', (d) => { if (String(d).includes('Open:')) r(); }));

  const events = [];
  const stream = await fetch(`http://127.0.0.1:${port}/events?t=x`, { signal: stop.signal });
  (async () => { let buf = ''; for await (const d of stream.body) { buf += Buffer.from(d); const parts = buf.split('\n\n'); buf = parts.pop(); for (const p of parts) events.push(JSON.parse(p.slice(6))); } })().catch(() => {});
  const until = async (what, ok) => { for (let i = 0; i < 250; i++) { const e = events.find(ok); if (e) return e; await new Promise((r) => setTimeout(r, 20)); } assert.fail(`never happened: ${what}`); };
  const send = async (body) => { const r = await fetch(`http://127.0.0.1:${port}/api/task`, { method: 'POST', headers: { 'x-pet-token': 'x' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  const idle = () => new Promise((r) => setTimeout(r, 250));                      // the process needs a moment to close after its result
  const fresh = () => { events.length = 0; };

  assert.equal((await send({ prompt: '/compact' })).status, 400, 'a vacation needs a pal');
  const { petId } = await send({ prompt: 'small' });
  await until('first task done', (e) => e.type === 'done'); await idle();
  assert.ok(!events.some((e) => e.type === 'memory' && e.tired), 'a short conversation is not tiring');

  fresh(); await send({ petId, prompt: 'big' });
  assert.equal((await until('burn-out', (e) => e.type === 'memory' && e.tired)).full, 86);
  await until('done', (e) => e.type === 'done'); await idle();

  fresh(); assert.equal((await send({ petId, prompt: '/compact fail' })).vacation, true);
  const bad = await until('failed trip', (e) => e.type === 'done');
  assert.deepEqual([bad.ok, bad.trip, bad.text], [false, true, 'No messages to compact']); await idle();
  assert.ok(!events.some((e) => e.type === 'memory' && !e.tired), 'still tired after a vacation that failed');

  fresh(); assert.equal((await send({ petId, prompt: '/compact' })).vacation, true);
  await until('leaves', (e) => e.type === 'vacation');
  assert.equal((await send({ petId, prompt: '/compact' })).status, 409, 'one vacation at a time');
  const back = await until('back', (e) => e.type === 'done');
  assert.deepEqual([back.ok, back.trip, back.reward], [true, true, undefined]);
  assert.ok(events.some((e) => e.type === 'back' && e.ok) && events.some((e) => e.type === 'memory' && !e.tired)); await idle();

  fresh(); await send({ petId, prompt: 'slow' });                                 // still working: finish first, then go
  assert.equal((await send({ petId, prompt: '/compact' })).booked, true);
  await until('booked', (e) => e.type === 'memory' && e.booked);
  assert.ok((await until('task done', (e) => e.type === 'done')).reward);
  await until('trip after the task', (e) => e.type === 'done' && e.trip && e.ok); await idle();

  fresh(); await send({ petId, prompt: '/compact' });                             // a message sent meanwhile is answered afterwards, as a normal task
  await send({ petId, prompt: 'small' });
  const task = await until('message answered', (e) => e.type === 'done');
  assert.deepEqual([task.ok, task.trip, task.text], [true, undefined, 'ok']);
});
