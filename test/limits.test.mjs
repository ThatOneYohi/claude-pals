// The usage limit: pals stop above it, keep what they were doing, and go on after the reset. Against a stand-in for Claude.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readUsage, reached, cleanLimit, createLimits } from '../limits.mjs';
import { plainReport } from '../report.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('reading the usage, and when a limit is reached', () => {
  const u = readUsage({ rate_limits_available: true, rate_limits: { five_hour: { utilization: 80, resets_at: '2030-01-01T00:00:00Z' }, seven_day: null } });
  assert.deepEqual(u, { five: { used: 80, resets: Date.parse('2030-01-01T00:00:00Z') } });
  assert.equal(readUsage({ rate_limits_available: false }), false); assert.equal(readUsage({}), null); assert.equal(readUsage(undefined), null);
  assert.deepEqual(reached({ five: 80, week: 0 }, u, {}, 1).which, ['five']);
  assert.equal(reached({ five: 81, week: 50 }, u, {}, 1), null); assert.equal(reached({ five: 0, week: 0 }, u, {}, 1), null);
  assert.equal(reached({ five: 80, week: 0 }, u, { five: 5 }, 1), null, 'keep working anyway'); assert.ok(reached({ five: 80, week: 0 }, u, { five: 5 }, 6), 'until the reset');
  assert.deepEqual([0, 1, 100, 101, NaN, '5'].map(cleanLimit), [0, 1, 100, 0, 0, 0]);
});

test('without an answer the limit does not hold pals for ever, and says so', async () => {
  let answer = { five: { used: 90, resets: Date.now() - 1 } }; const seen = [];
  const l = createLimits({ ask: async () => answer, working: () => true, onPause: () => seen.push('pause'), onResume: () => seen.push('resume') });
  await l.set({ on: true, five: 80 }); assert.ok(l.paused);
  answer = null; await l.look(); await l.look(); assert.ok(l.paused); assert.equal(l.info().broken, false);
  await l.look(); assert.equal(l.paused, null); assert.equal(l.info().broken, true); assert.deepEqual(seen, ['pause', 'resume']);
});

test('the simple summary says what paused pals stopped on, and does not ask you for anything', () => {
  const r = plainReport({ turns: [], live: [{ pal: 'Mochi', role: 'Login fix', open: true, paused: true, started: true, step: 'Editing login.js' }, { pal: 'Boba', role: 'Tests', open: true, paused: true, started: false }] });
  assert.deepEqual(r.paused, [{ text: 'Login fix (stopped while Editing login.js)', pal: 'Mochi' }, { text: 'Tests (not started yet)', pal: 'Boba' }]);
  assert.deepEqual([r.needsYou, r.open], [[], []]);
});

const FAKE = (home) => `#!${process.execPath}
const fs = require('fs'), out = (o) => console.log(JSON.stringify({ session_id: 's1', ...o })), home = ${JSON.stringify(home)};
if (process.argv.includes('--json-schema')) { console.log(JSON.stringify({ type: 'result', structured_output: { headline: 'A calm day.', needsYou: [], done: [], open: [], paused: [] } })); process.exit(0); }
if (!process.argv.includes('stream-json')) { console.log('A job'); process.exit(0); }
let slow = null;
require('readline').createInterface({ input: process.stdin }).on('line', (l) => {
  const m = JSON.parse(l);
  if (m.request?.subtype === 'get_usage') return out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id, response: { rate_limits_available: true, rate_limits: { five_hour: { utilization: Number(fs.readFileSync(home + '/used', 'utf8')), resets_at: new Date(Date.now() + 3600e3).toISOString() } } } } });
  if (m.request?.subtype === 'interrupt') { out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id } }); if (slow) { slow = null; out({ type: 'result', is_error: true, result: '' }); } return; }
  if (m.type !== 'user') return;
  const text = m.message.content;
  fs.appendFileSync(home + '/read', JSON.stringify(text) + '\\n');
  if (slow) return;
  out({ type: 'system', subtype: 'init' }); out({ type: 'user', isReplay: true, message: { content: text } });
  if (text === 'slow') { slow = true; out({ type: 'assistant', message: { model: 'm', content: [{ type: 'text', text: 'Half way there.' }, { type: 'tool_use', id: 't1', name: 'Edit', input: { file_path: '/x/login.js' } }] } }); return; }
  out({ type: 'result', is_error: false, result: 'ok' });
}).on('close', () => process.exit(0));
`;

test('above the limit pals stop, messages wait, and it all goes on afterwards, also after a restart', async (t) => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-limits-')), bin = path.join(home, 'claude.cjs');
  const used = (n) => writeFileSync(path.join(home, 'used'), String(n)), read = () => readFileSync(path.join(home, 'read'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  writeFileSync(bin, FAKE(home), { mode: 0o755 }); used(10);
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  let server;
  const start = async () => {
    server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PALS_NO_UPDATE_CHECK: '1', PALS_USAGE_MS: '60', PORT: port, PET_TOKEN: 'x', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1' } });
    await new Promise((r) => server.stdout.on('data', (d) => { if (String(d).includes('Open:')) r(); }));
  };
  const stop = async () => { const gone = new Promise((r) => server.once('close', r)); server.kill(); await gone; };
  await start(); t.after(async () => { await stop(); rmSync(home, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${port}`, post = async (url, body) => { const r = await fetch(base + url, { method: 'POST', headers: { 'x-pet-token': 'x' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  const hello = async () => { const quit = new AbortController(), r = await fetch(`${base}/events?t=x`, { signal: quit.signal }); let buf = ''; for await (const d of r.body) { buf += Buffer.from(d); if (buf.includes('\n\n')) break; } quit.abort(); return JSON.parse(buf.split('\n\n')[0].slice(6)); };
  const until = async (what, ok) => { for (let i = 0; i < 300; i++) { const h = await hello(); if (ok(h)) return h; await new Promise((r) => setTimeout(r, 25)); } assert.fail(`never happened: ${what}`); };

  assert.equal((await post('/api/limits', { five: 200 })).status, 400);
  const off = (await hello()).limits; assert.deepEqual([off.on, off.five, off.week], [false, 90, 90]);
  const set = await post('/api/limits', { on: true, five: 80 }); assert.deepEqual([set.five, set.usage.five.used, set.paused], [80, 10, null]);
  const { petId } = await post('/api/task', { prompt: 'slow' });
  await until('working', (h) => h.pets[0].busy && h.pets[0].last?.action === 'edit');
  await post('/api/task', { petId, prompt: 'unread' });                         // queued, and never read before the pause
  used(85);
  await until('paused', (h) => h.limits.paused && !h.pets[0].busy && h.pets[0].resting === 2);
  assert.equal((await post('/api/task', { petId, prompt: 'later' })).resting, true);
  assert.equal((await post('/api/task', { petId, prompt: '/btw hm?' })).status, 409);

  assert.equal((await post('/api/task', { prompt: '/summarize' })).manager, 'report');
  const { report } = await until('summary', (h) => h.report?.phase === 'ready');
  assert.equal(report.paused.length, 1, 'also when Claude leaves it out'); assert.match(report.paused[0].text, /Editing .*login\.js/); assert.ok(report.until);

  await stop(); await start();                                                  // nothing is lost
  await until('still resting', (h) => h.limits.paused && h.pets[0].resting === 3);
  const before = read().length; used(3); await post('/api/limits', {});
  await until('done', (h) => !h.limits.paused && !h.pets[0].busy && !h.pets[0].resting && h.pets[0].info.jobs === 1);
  const said = read().slice(before); assert.equal(said.length, 1); assert.match(said[0], /Carry on where you stopped[\s\S]*unread\n\nlater$/);

  used(90); await post('/api/limits', {});
  await post('/api/task', { petId, prompt: 'urgent' }); await until('waits', (h) => h.pets[0].resting === 1);
  await post('/api/limits', { anyway: true });
  await until('went on anyway', (h) => h.pets[0].info.jobs === 2 && !h.limits.paused);

  await post('/api/limits', { five: 50 });                                      // a new number counts again
  await post('/api/task', { petId, prompt: 'third' }); await until('waits', (h) => h.pets[0].resting === 1);
  assert.equal((await post('/api/limits', { on: false })).paused, null); await until('off: it goes on at once', (h) => h.pets[0].info.jobs === 3 && !h.pets[0].busy);
  const again = await post('/api/limits', { on: true }); assert.deepEqual([again.five, !!again.paused], [50, true], 'it kept your number');
  await post('/api/task', { petId, prompt: 'never' }); await until('waits', (h) => h.pets[0].resting === 1);
  await post('/api/stop', { petId }); await until('let go', (h) => h.pets[0].resting === 0);
  used(1); await post('/api/limits', {}); await new Promise((r) => setTimeout(r, 300));
  assert.ok(!read().includes('never'), 'Stop means it does not go on later');
});
