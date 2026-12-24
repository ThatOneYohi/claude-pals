// Messages to a pal that is busy, or only waiting for background work. Against a stand-in for Claude.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// "serve" leaves something running in the background, "wait" works until it is interrupted, "fail" is cut off.
// Like the real one, it reads a message at once when it has nothing to do, but only echoes it a moment later.
const FAKE = `#!${process.execPath}
const out = (o) => console.log(JSON.stringify({ session_id: 's1', ...o }));
if (!process.argv.includes('stream-json')) { console.log('A job'); process.exit(0); }
const inbox = []; let turn = null;
const cut = () => { out({ type: 'result', is_error: true }); turn = null; next(); };
const end = (text) => { out({ type: 'assistant', message: { content: [{ type: 'text', text }] } }); out({ type: 'result', is_error: false, result: text }); turn = null; next(); };
function next() {
  if (turn || !inbox.length) return;
  const text = inbox.shift(), echo = () => { if (!turn.echoed) { turn.echoed = true; out({ type: 'user', isReplay: true, message: { content: text } }); } };
  turn = { echo };
  turn.timer = setTimeout(() => {
    echo();
    if (text === 'serve') out({ type: 'system', subtype: 'background_tasks_changed', tasks: [{}] });
    if (text === 'wait') return out({ type: 'assistant', message: { content: [{ type: 'text', text: 'working' }] } });
    if (text === 'fail') return cut();
    end('answer to ' + text);
  }, 400);
}
require('readline').createInterface({ input: process.stdin }).on('line', (l) => {
  const msg = JSON.parse(l);
  if (msg.type === 'control_request') {
    out({ type: 'control_response', response: { subtype: 'success', request_id: msg.request_id } });
    if (turn) { clearTimeout(turn.timer); turn.echo(); cut(); }
    return;
  }
  inbox.push(msg.message.content); next();
}).on('close', () => process.exit(0));
`;

test('Send now interrupts a step, never the message itself', async (t) => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), bin = path.join(home, 'claude.cjs');
  writeFileSync(bin, FAKE, { mode: 0o755 });
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  const server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PALS_NO_UPDATE_CHECK: '1', PORT: port, PET_TOKEN: 'x', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1' } });
  t.after(async () => { const gone = new Promise((r) => server.once('close', r)); server.kill(); await gone; rmSync(home, { recursive: true, force: true }); });
  await new Promise((r) => server.stdout.on('data', (d) => { if (String(d).includes('Open:')) r(); }));
  const post = async (url, body) => { const r = await fetch(`http://127.0.0.1:${port}${url}`, { method: 'POST', headers: { 'x-pet-token': 'x' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  const pal = async (id) => {
    const quit = new AbortController(), r = await fetch(`http://127.0.0.1:${port}/events?t=x`, { signal: quit.signal });
    let buf = ''; for await (const d of r.body) { buf += Buffer.from(d); if (buf.includes('\n\n')) break; }
    quit.abort(); return JSON.parse(buf.split('\n\n')[0].slice(6)).pets.find((p) => p.id === id);
  };
  const until = async (id, text) => { for (let i = 0; i < 200; i++) { const p = await pal(id); if (p.log.some((e) => e.text.includes(text))) return p; await new Promise((r) => setTimeout(r, 20)); } assert.fail(`never in the log: ${text}`); };

  // Only background work left
  const { petId } = await post('/api/task', { prompt: 'serve' });
  assert.ok((await until(petId, 'Waiting for a helper')).busy);
  const first = await post('/api/task', { petId, prompt: 'one' });
  assert.equal(first.direct, true);
  let p = await pal(petId);
  assert.deepEqual(p.queued, [], 'it is not waiting for anything');
  assert.equal(p.log.find((e) => e.text === 'one').qid, undefined, 'so there is no Send now button');
  await until(petId, 'answer to one');
  await post('/api/task', { petId, prompt: 'two', now: true });
  p = await until(petId, 'answer to two');
  assert.ok(!p.log.some((e) => e.text.startsWith('⚡')), 'nothing was interrupted');

  await post('/api/task', { petId, prompt: 'fail' });
  assert.equal((await until(petId, 'I was cut off')).log.at(-1).kind, 'err', 'a message that is cut off says so');

  // Really busy: Send now still cuts the step short, also with work in the background
  await post('/api/task', { petId, prompt: 'wait' });
  await until(petId, 'working');
  await post('/api/task', { petId, prompt: 'three' });
  p = await pal(petId);
  assert.equal(p.queued.length, 1);
  assert.equal((await post('/api/now', { petId, id: p.queued[0].id })).status, 200);
  await post('/api/now', { petId, id: p.queued[0].id });                        // (a second click must not cancel it)
  p = await until(petId, 'answer to three');
  assert.equal(p.log.filter((e) => e.text.includes('I was cut off')).length, 1, 'cutting a step short on purpose is not a failure');
  assert.deepEqual(p.queued, []);
});
