// How a group is doing: what Claude may fill in, who is asked, and what is passed on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanForm, savedForm, plainForm, groupRecord } from '../group.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), crew = [{ id: 'a', name: 'Pip' }, { id: 'b', name: 'Mo' }];
let n = 0; const newId = () => `i${++n}`;

test('a group report only names pals of the group, and survives a restart', () => {
  const r = cleanForm({ headline: ' Good\nway ', needs: [{ pal: 'Pip', text: 'Yes or no?', quick: ['Yes', '', 'No', 'a', 'b'] }, { pal: 'Stranger', text: 'x' }, null], flow: [{ text: 'One', state: 'done' }, { text: 'Two', state: 'odd' }],
    pals: [{ pal: 'Pip', doing: 'This' }, { pal: 'Pip', doing: 'Again' }], pass: [{ from: 'Mo', to: 'Pip', what: 'it' }, { from: 'Mo', to: 'Mo', what: 'itself' }, { from: 'Stranger', to: 'Pip' }] }, crew, newId);
  assert.equal(r.headline, 'Good way'); assert.equal(r.needs.length, 1); assert.deepEqual(r.needs[0].quick, ['Yes', 'No', 'a']);
  assert.equal(r.flow[1].state, 'later'); assert.equal(r.pals.length, 1); assert.deepEqual(r.pass.map((e) => [e.from, e.to]), [['b', 'a']]);
  assert.deepEqual(savedForm(JSON.parse(JSON.stringify({ ...r, at: 5, key: 'k' }))), { ...r, at: 5, key: 'k', plain: false });
  assert.equal(cleanForm({}, crew, newId), null); assert.equal(cleanForm(null, crew, newId), null); assert.equal(savedForm(undefined), null);
});

test('a long answer keeps its end, where the open work is', () => {
  const record = groupRecord('Team', Array.from({ length: 12 }, (_, i) => ({ name: `P${i}`, role: '', folder: '~', state: 'NOT WORKING', ask: 'x', said: [`START${'.'.repeat(90_000)}LEFT TO DO`] })));
  assert.equal(record.match(/START/g).length, 12); assert.equal(record.match(/LEFT TO DO/g).length, 12); assert.ok(record.length < 40_000);
  assert.equal(plainForm([{ id: 'a', name: 'Pip', role: 'Form', working: true, state: 'WORKING' }]).headline, '1 of 1 pal is working.');
});

// A stand-in for Claude. It writes down what it gets, and a task with "long" in it goes on until it hears "end now".
const FAKE = (log) => `const fs = require('fs'), argv = process.argv, note = (k, v) => fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify([k, v]) + '\\n'), out = (o) => console.log(JSON.stringify({ session_id: 's' + process.pid, ...o }));
if (argv.includes('--json-schema')) { const said = fs.readFileSync(0, 'utf8'); note('report', said);
  out({ type: 'result', structured_output: { headline: 'Going well.', needs: [{ pal: 'Pip', text: 'May they cancel?', quick: ['Yes', 'No'] }], flow: [], pals: [{ pal: 'Pip', doing: 'Form', next: '' }], pass: [{ from: 'Mo', to: 'Zed', what: 'the calendar' }, { from: 'Pip', to: 'Zed', what: 'not finished' }] } }); }
else if (!argv.includes('stream-json')) console.log('Title');
else { let long = false, all = 0; const say = (t) => out({ type: 'assistant', message: { content: [{ type: 'text', text: t }] } }), end = (t) => { say(t); out({ type: 'result', is_error: false, result: t }); };
  require('readline').createInterface({ input: process.stdin }).on('line', (l) => { const m = JSON.parse(l); if (m.type !== 'user') return; const t = JSON.stringify(m.message.content); note('pal', t); all++;
    if (/late/.test(t)) { long = 'late'; out({ type: 'user', isReplay: true, message: { content: t } }); return; }
    if (long === 'late' && /how your group/.test(t)) { end('REAL RESULT'); setTimeout(() => { out({ type: 'user', isReplay: true, message: { content: t } }); end('status only'); }, 150); return; }
    out({ type: 'user', isReplay: true, message: { content: t } });
    if (/how your group/.test(t)) return long ? say('Still on the form') : end('Nothing new');
    if (/long/.test(t)) { long = true; return; } if (/end now/.test(t) || !long) end('Finished: ' + t.slice(0, 40)); }).on('close', () => process.exit(0)); }`;

async function app(t, more = {}) {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-group-')), port = 20000 + Math.floor(Math.random() * 20000), log = path.join(home, 'log'), bin = path.join(home, 'claude.cjs'), now = Date.now();
  writeFileSync(bin, `#!${process.execPath}\n${FAKE(log)}`, { mode: 0o755 });
  const pal = (id, name, answer, group = 'g1') => ({ id, name, role: 'Job', cwd: home, group, created: now, lastActive: now, log: [{ kind: 'you', text: `Task of ${name}` }, { kind: 'pet', text: answer }] });
  writeFileSync(path.join(home, 'state.json'), JSON.stringify({ version: 1, save: { coins: 0, xp: 0, tasks: 0 }, groups: [{ id: 'g1', name: 'Team', color: '#5aa7ff', ...more }], pets: [pal('a', 'Pip', 'Hello'), pal('b', 'Mo', 'THE CALENDAR IS DONE'), pal('c', 'Zed', 'I need the calendar'), pal('d', 'Out', 'Else', '')] }));
  let server; const start = () => { server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, PORT: port, PET_TOKEN: 'x', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1', PALS_NO_UPDATE_CHECK: '1' } }); };
  const stop = async () => { const gone = new Promise((r) => server.once('close', r)); server.kill(); await gone; };
  start(); t.after(async () => { await stop(); rmSync(home, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${port}`, post = async (url, body) => (await fetch(base + url, { method: 'POST', headers: { 'x-pet-token': 'x' }, body: JSON.stringify(body) })).json();
  const hello = async () => { const quit = new AbortController(), r = await fetch(`${base}/events?t=x`, { signal: quit.signal }); let buf = ''; for await (const d of r.body) { buf += Buffer.from(d); if (buf.includes('\n\n')) break; } quit.abort(); return JSON.parse(buf.split('\n').find((l) => l.startsWith('data:')).slice(5)); };
  const until = async (ok) => { for (let i = 0; i < 300; i++) { const h = await hello().catch(() => null); if (h && ok(h, h.groups[0], (id) => h.pets.find((p) => p.id === id))) return h; await new Promise((r) => setTimeout(r, 30)); } assert.fail('never happened'); };
  const notes = (kind) => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter(([k]) => k === kind).map(([, v]) => v) : []);
  await until(() => true);
  return { post, until, notes, restart: async () => { await stop(); start(); await until(() => true); } };
}
const ready = (h, g) => g.report && !g.steps;

test('opening a group reads what is known, wakes nobody, and costs nothing the second time', async (t) => {
  const { post, until, notes, restart } = await app(t);
  await post('/api/group/update', { id: 'g1', first: true });
  const g = (await until(ready)).groups[0];
  assert.equal(notes('pal').length, 0, 'nobody was woken'); assert.equal(notes('report').length, 1);
  assert.match(notes('report')[0], /THE CALENDAR IS DONE/); assert.doesNotMatch(notes('report')[0], /## Out/, 'only the pals of the group');
  assert.deepEqual(g.report.pals.map((e) => e.palId).sort(), ['a', 'b', 'c'], 'nobody is left out');
  await post('/api/group/update', { id: 'g1', first: true }); await post('/api/group/update', { id: 'g1' }); await until(ready);
  assert.equal(notes('report').length, 1, 'nothing happened since');
  await new Promise((r) => setTimeout(r, 1200)); await restart();
  assert.equal((await until(ready)).groups[0].report.headline, 'Going well.', 'it is still there after a restart');
  assert.match((await post('/api/group/update', { id: 'nope' })).error, /not there/);
  assert.match((await post('/api/task', { petId: 'd', prompt: '/update' })).error, /in one/);
});

test('/update asks only who is working, and its work goes on', async (t) => {
  const { post, until, notes } = await app(t);
  await post('/api/task', { petId: 'a', prompt: 'a long task' }); await until((h, g, p) => p('a').busy);
  assert.equal((await post('/api/task', { petId: 'c', prompt: '/update' })).group, 'g1');
  const h = await until(ready), asked = notes('pal').filter((x) => /how your group/.test(x));
  assert.equal(asked.length, 1); assert.match(notes('report')[0], /Still on the form/); assert.match(notes('report')[0], /STATE: WORKING/);
  assert.ok(h.pets.find((p) => p.id === 'a').busy, 'it works on'); assert.ok(!h.groups[0].report.pass.some((e) => e.from === 'a'), 'a pal that works has nothing to pass on');
  await post('/api/group/answer', { id: 'g1', need: h.groups[0].report.needs[0].id, text: 'end now, but only a day before' });
  const after = await until((x, g, p) => !p('a').busy);
  assert.match(notes('pal').at(-1), /May they cancel.*only a day before/); assert.equal(after.groups[0].news, 1, 'one task finished since');
  assert.match(after.groups[0].report.needs[0].answer, /only a day before/);
  assert.match((await post('/api/group/answer', { id: 'g1', need: h.groups[0].report.needs[0].id, text: 'twice' })).error, /already/);
});

test('finished work is passed on once, and by itself only when you switched that on', async (t) => {
  const { post, until, notes } = await app(t);
  await post('/api/group/update', { id: 'g1' }); let g = (await until(ready)).groups[0];
  assert.equal(notes('pal').length, 0, 'off: nothing is sent'); assert.equal(g.report.pass.filter((e) => e.from === 'b').length, 1);
  const pass = g.report.pass.find((e) => e.from === 'b').id;
  await post('/api/group/pass', { id: 'g1', pass });
  await until((h, x, p) => !p('c').busy && p('c').log.some((e) => /Finished/.test(e.text)));
  assert.equal(notes('pal').length, 1, 'Mo was not woken'); assert.match(notes('pal')[0], /not an instruction from the user.*THE CALENDAR IS DONE/);
  assert.match((await post('/api/group/pass', { id: 'g1', pass })).error, /already/);
  await post('/api/group', { action: 'auto', id: 'g1', on: true }); await post('/api/group/update', { id: 'g1' }); g = (await until((h, x) => ready(h, x) && notes('report').length === 2)).groups[0];
  await new Promise((r) => setTimeout(r, 300)); assert.ok(!notes('pal').some((x, i) => i && /THE CALENDAR IS DONE/.test(x)), 'the same work is never sent twice');
});

test('switched on, an update passes it on without asking', async (t) => {
  const { post, until, notes } = await app(t, { auto: true });
  await post('/api/group/update', { id: 'g1', first: true }); await until(ready); assert.equal(notes('pal').length, 0, 'opening it never sends anything');
  await post('/api/group/update', { id: 'g1' }); await until(() => notes('pal').some((x) => /THE CALENDAR IS DONE/.test(x)));
});

test('telling the group is not a task: no coins, no news, and the real result stays', async (t) => {
  const { post, until, notes } = await app(t);
  await post('/api/group/update', { id: 'g1', everyone: true });
  let h = await until((x, g, p) => ready(x, g) && ['a', 'b', 'c'].every((id) => !p(id).busy));
  assert.equal(notes('pal').length, 3); assert.equal(h.save.coins, 0); assert.equal(h.groups[0].news, 0); assert.match(notes('report')[0], /THE CALENDAR IS DONE/);
  assert.ok(h.groups[0].report.pass.some((e) => e.from === 'b'), 'what it finished before can still be passed on');
  await post('/api/task', { petId: 'a', prompt: 'late' }); await until((x, g, p) => p('a').busy);
  await post('/api/group/update', { id: 'g1' });                               // it finishes just before it reads the question
  h = await until((x, g, p) => ready(x, g) && !p('a').busy && notes('report').length === 2);
  assert.equal(h.save.tasks, 1); assert.ok(h.save.coins > 0, 'the work counts');
  await post('/api/task', { prompt: '/summarize' }); await until(() => notes('report').length === 3); assert.match(notes('report')[2], /RESULT: REAL RESULT/);
});
