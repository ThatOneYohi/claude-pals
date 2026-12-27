// The manager's summary of the day, and whether a pal is done before you say bye.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, existsSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanReport, plainReport, writeReport } from '../report.mjs';
import { leftovers } from '../leftovers.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const pal = (over = {}) => ({ id: 'a', name: 'Biscuit', asks: new Map(), queued: [], busy: false, lastActive: 1, log: [{ kind: 'pet', text: 'All done.' }], ...over });

test('a report keeps its shape and stays short', () => {
  const r = cleanReport({ headline: ' Good\nday ', needsYou: [{ text: 'Decide', pal: 'Biscuit' }, { text: '' }, null], done: Array(9).fill({ text: 'x' }), open: 'nonsense' });
  assert.deepEqual(r.needsYou, [{ text: 'Decide', pal: 'Biscuit' }]);
  assert.equal(r.headline, 'Good day'); assert.equal(r.done.length, 5); assert.deepEqual(r.open, []);
  assert.equal(cleanReport({}), null); assert.equal(cleanReport(undefined), null);
});

test('without Claude there is a simple list that hides nothing', () => {
  const turn = (n, ok = true) => ({ palId: `p${n}`, pal: `Pal${n}`, role: `Job ${n}`, ok });
  const r = plainReport({ turns: [1, 2, 3, 4, 5, 6, 7].map((n) => turn(n)).concat(turn(8, false)), live: [{ pal: 'Pal9', role: 'Job 9', open: true, working: true }, { pal: 'Pal1', role: 'Job 1', open: true, working: false }] });
  assert.equal(r.headline, '7 tasks finished today, and 2 things need you.');
  assert.deepEqual(r.needsYou.map((e) => e.pal), ['Pal1', 'Pal8']);
  assert.equal(r.done.length, 5); assert.equal(r.done.at(-1).text, 'And 2 more');
  assert.deepEqual(r.open.map((e) => e.pal), ['Pal9']);
});

test('before a goodbye you hear what is left', () => {
  const says = (text) => leftovers(pal({ log: [{ kind: 'pet', text }] }), null);
  assert.deepEqual(says('All done.'), []);
  assert.deepEqual(says('Fixed. No next steps, nothing left to do.'), []);
  assert.deepEqual(says('Shall I go on?'), ['It asked you something']);
  assert.deepEqual(says('Built it.\n\n**Next steps**\n- add tests'), ['It mentioned work left to do']);
  assert.deepEqual(says('- [x] one\n- [ ] two'), ['It mentioned work left to do']);
  assert.deepEqual(leftovers(pal({ busy: true, queued: [1] }), null), ['It is still working', 'It has 1 message to read']);
  assert.deepEqual(leftovers(pal({ busy: true, asks: new Map([[1, 1]]) }), null), ['It is waiting for your answer']);
  assert.deepEqual(leftovers(pal({ log: [{ kind: 'err', text: 'Stopped' }] }), null), ["It didn't finish its last task"]);
  assert.deepEqual(leftovers(pal({ log: [] }), null), []);
  const report = { phase: 'ready', at: 5 }, todos = [{ text: 'Pick a color', palId: 'a' }, { text: 'Other', palId: 'b' }, { text: 'Ticked', palId: 'a', done: 4 }];
  assert.deepEqual(leftovers(pal(), report, todos), ['Pick a color']);
  assert.deepEqual(leftovers(pal({ lastActive: 9 }), report, todos), [], 'it worked since the report');
  assert.deepEqual(leftovers(pal({ lastActive: 9 }), report, [{ ...todos[0], kept: true }]), ['Pick a color'], 'it is on your list until you tick it');
  assert.deepEqual(leftovers(pal({ special: 'guide', busy: true }), report, todos), []);
});

const fake = (home, body) => { const bin = path.join(home, 'claude.cjs'); writeFileSync(bin, `#!${process.execPath}\n${body}`, { mode: 0o755 }); return bin; };

test('a report that fails is null, not a crash', async (t) => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-report-')); t.after(() => rmSync(home, { recursive: true, force: true }));
  const run = (bin) => new Promise((done) => writeReport({ bin, env: process.env, record: 'x' }, done));
  assert.equal(await run(path.join(home, 'nobody')), null);
  assert.equal(await run(fake(home, 'console.log("Not logged in"); process.exit(1)')), null);
  assert.equal(await run(fake(home, 'console.log(JSON.stringify({ type: "result", is_error: true }))')), null);
});

test('/summarize is the manager, and writes again only when something happened', async (t) => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-report-')), port = 20000 + Math.floor(Math.random() * 20000), runs = path.join(home, 'runs');
  const now = Date.now(), entry = (kind, text) => ({ kind, text, at: now });
  writeFileSync(path.join(home, 'state.json'), JSON.stringify({ version: 1, pets: [{ id: 'a', name: 'Biscuit', role: 'Login fix', cwd: home, created: now, lastActive: now, log: [entry('you', 'Fix it'), entry('pet', 'Which color?')] }], journal: [{ at: now, palId: 'a', pal: 'Biscuit', cwd: home, ask: 'Fix it', answer: 'Which color?', ok: true }] }));
  const bin = fake(home, `const fs = require('fs'); if (!process.argv.includes('--json-schema')) process.exit(0);
    fs.appendFileSync(${JSON.stringify(runs)}, fs.readFileSync(0, 'utf8') + '\\n=====');
    console.log(JSON.stringify({ type: 'result', structured_output: { headline: 'Login works.', needsYou: [{ text: 'Pick a color', pal: 'Biscuit' }], done: [{ text: 'Old thing', pal: 'Gone' }], open: [] } }));`);
  const server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: 'ignore', env: { ...process.env, PORT: port, PET_TOKEN: 'x', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1', PALS_NO_UPDATE_CHECK: '1' } });
  t.after(async () => { const gone = new Promise((r) => server.once('close', r)); server.kill(); await gone; rmSync(home, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${port}`, post = async (url, body) => (await fetch(base + url, { method: 'POST', headers: { 'x-pet-token': 'x' }, body: JSON.stringify(body) })).json();
  const hello = async () => { const quit = new AbortController(), r = await fetch(`${base}/events?t=x`, { signal: quit.signal }); let buf = ''; for await (const d of r.body) { buf += Buffer.from(d); if (buf.includes('\n\n')) break; } quit.abort(); return JSON.parse(buf.split('\n\n')[0].slice(6)); };
  const until = async (ok) => { for (let i = 0; i < 300; i++) { const h = await hello().catch(() => null); if (h && ok(h)) return h; await new Promise((r) => setTimeout(r, 25)); } assert.fail('never happened'); };
  await until(() => true);
  assert.deepEqual(await post('/api/leftovers', { petId: 'a' }), { left: ['It asked you something'] });
  assert.equal((await post('/api/task', { prompt: '/summarize' })).manager, 'report');
  const h = await until((x) => x.report?.phase === 'ready');
  assert.equal(h.pets.length, 1, 'no extra pal for the summary');
  assert.equal(h.report.headline, 'Login works.'); assert.equal(h.report.record, undefined, 'the raw record stays on the server');
  assert.equal(h.todos[0].pal, 'Biscuit'); assert.equal(h.report.done[0].pal, '', 'a pal that left is not a button');
  await post('/api/manager/report', {}); await new Promise((r) => setTimeout(r, 300));
  assert.ok(existsSync(runs)); assert.equal(readFileSync(runs, 'utf8').split('=====').length - 1, 1, 'nothing new, so no second run');
  assert.deepEqual((await post('/api/leftovers', { petId: 'a' })).left, ['It asked you something', 'Pick a color']);
});
