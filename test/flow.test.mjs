// The workflow of a squad: the steps are checked, one look at the plan, and who starts when. Against a stand-in for Claude.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanSteps, mergeSteps, checkAgain, planChanges, saysBad, keepLast, simpleSteps, cleanQuestion, savedFlow, saysDone, withoutDone, flowBrief, stepMessage } from '../flow.mjs';
import { stages, waitLine } from '../public/flow.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const step = (who, text, after = [], extra) => ({ who, text, when: `${text} works`, after, ok: false, ...extra });

test('steps are only used when they make sense', () => {
  const good = cleanSteps([step(1, 'Make the list'), step(2, 'Make the page', [1]), step(1, 'Try it', [1, 2, 2], { ok: true, added: true })], 2);
  assert.deepEqual(good.map((s) => [s.id, s.who, s.after, s.ok, s.state, s.by]), [['s1', 0, [], false, 'later', undefined], ['s2', 1, ['s1'], false, 'later', undefined], ['s3', 0, ['s1', 's2'], true, 'later', 'check']]);
  const bad = (why, steps, crew = 2) => assert.equal(cleanSteps(steps, crew), null, why);
  bad('a circle', [step(1, 'a', [2]), step(2, 'b', [1])]);
  bad('waits for itself', [step(1, 'a', [1]), step(2, 'b')]);
  bad('a pal without a step', [step(1, 'a'), step(1, 'b')]);
  bad('a step without a pal', [step(1, 'a'), step(2, 'b'), step(3, 'c')]);
  bad('waits for a step that is not there', [step(1, 'a'), step(2, 'b', [9])]);
  bad('no way to see that it is done', [step(1, 'a'), step(2, 'b', [], { when: ' ' })]);
  bad('nothing', []); bad('not a list', 'x'); bad('too many', Array.from({ length: 13 }, () => step(1, 'a')), 1);
  assert.deepEqual(stages(good).map((l) => l.map((s) => s.id)), [['s1'], ['s2'], ['s3']]);
  assert.deepEqual(stages(simpleSteps([{ title: 'A' }, { title: 'B' }])).map((l) => l.length), [2, 1]);
  assert.deepEqual([cleanQuestion({ text: ' ' }), cleanQuestion({ text: 'Which?', quick: ['a', '', 'b', 'c', 'd'] })], [null, { text: 'Which?', quick: ['a', 'b', 'c'] }]);
  assert.equal(savedFlow({ steps: 'x' }), null);
});

test('what the check adds is done before the last step', () => {
  const add = (after) => keepLast(cleanSteps([step(1, 'Make it'), step(1, 'Put it together', [1], { ok: true }), step(1, 'Refund', after)], 1), 'Put it together').map((s) => [s.id, s.text, s.after]);
  assert.deepEqual(add([1]), [['s1', 'Make it', []], ['s2', 'Refund', ['s1']], ['s3', 'Put it together', ['s1', 's2']]]);
  assert.deepEqual(add([2]).at(-1), ['s3', 'Refund', ['s2']], 'unless it really comes after it');
});

test('only the last line makes a step done', () => {
  for (const t of ['Ready.\nSTEP DONE', 'Ready.\n\n**STEP DONE**\n', 'STEP DONE.', 'x\n`STEP DONE`']) assert.ok(saysDone(t), t);
  for (const t of ['STEP DONE\nBut which colour?', 'I will say STEP DONE later', 'Is this STEP DONE?', '']) assert.ok(!saysDone(t), t);
  assert.deepEqual([withoutDone('Ready.\n\nSTEP DONE'), withoutDone('STEP DONE'), withoutDone('Not yet')], ['Ready.', '✅', 'Not yet']);
});

test('a change keeps what started, your ticks, and what Claude forgot', () => {
  const now = () => [['s1', 'a', 'done'], ['s2', 'b', 'doing'], ['s3', 'a', 'later'], ['s4', 'b', 'later']].map(([id, who, state], i) => ({ id, who, text: `Do ${id}`, when: 'ok', after: i ? [`s${i}`] : [], ok: id === 's3', state, said: '' }));
  const give = (was, who, text, after = []) => ({ was, who, text, when: 'ok', after, ok: false }), merge = (raw, dropped = [], steps = now()) => mergeSteps(steps, ['s1', 's2', 's3', 's4'], raw, dropped, ['a', 'b']), show = (l) => l?.map((s) => [s.id, s.text, s.after.join(), s.ok, s.by]);
  assert.deepEqual(show(merge([give(1, 2, 'Hacked'), give(2, 1, 'Hacked'), give(3, 1, 'Do more', [2]), give(0, 2, 'Extra', [2]), give(4, 2, 'Do s4', [3])])),
    [['s1', 'Do s1', '', false, undefined], ['s2', 'Do s2', 's1', false, undefined], ['s3', 'Do more', 's2', true, undefined], ['s5', 'Extra', 's2', false, 'later'], ['s4', 'Do s4', 's3,s5', false, undefined]], 'the last step waits for the new one');
  assert.deepEqual(show(merge([give(0, 1, 'Extra', []), give(4, 2, 'Do s4', [])])).map((s) => s[0]), ['s1', 's2', 's3', 's5', 's4'], 'what it forgot stays');
  assert.deepEqual(show(merge([give(4, 2, 'Do s4', [])], [1, 3])).map((s) => s[0]), ['s1', 's2', 's4'], 'only what did not start can go');
  const late = now(); late[2].state = 'doing'; assert.equal(merge([give(3, 1, 'x')], [3], late).length, 4, 'it started while Claude was thinking');
  for (const bad of [[], [give(0, 9, 'x')], [give(0, 1, '')], [give(0, 1, 'x', [7])], [give(3, 1, 'x', [2]), give(4, 2, 'y', [1])]]) assert.equal(merge(bad), null);
});

test('who found mistakes looks once more, and then you', () => {
  const steps = () => cleanSteps([step(1, 'Build'), step(2, 'Check', [1]), step(1, 'Fix', [2], { ok: true })], 2).map((s) => ({ ...s, who: 'ab'[s.who] })), flow = { steps: steps() };
  checkAgain(flow, flow.steps[1]);
  assert.deepEqual(flow.steps.map((s) => [s.id, s.who, s.after.join(), s.ok]), [['s1', 'a', '', false], ['s2', 'b', 's1', false], ['s3', 'a', 's2', false], ['s4', 'b', 's3', true]]);
  assert.equal(checkAgain(flow, flow.steps[3]), null, 'nobody goes on after it');
  const said = 'Two mistakes.\nPLAN CHANGE: add **gift cards**\n\nNOT GOOD YET\nSTEP DONE';
  assert.deepEqual([planChanges(said), saysBad(said), withoutDone(said), saysBad('it is NOT GOOD YET'), planChanges('a PLAN CHANGE: x')], [['add **gift cards'], true, 'Two mistakes.', false, []]);
});

test('a pal hears the plan, its part and what the others made', () => {
  const members = [{ id: 'a', name: 'Bean', title: 'API', approach: 'Makes the API', owns: ['api/'] }, { id: 'b', name: 'Pip', title: 'Site', approach: 'Makes the site.', owns: ['web/'] }];
  const steps = [{ id: 's1', who: 'a', text: 'Make the list', when: 'it answers', after: [] }, { id: 's2', who: 'b', text: 'Show the list', when: 'you see it', after: ['s1'], ok: true }];
  const brief = flowBrief({ name: 'Booking', plan: 'GET /slots' }, members, steps, 'b', 'Build the site');
  assert.match(brief, /Files nobody owns[^\n]*are yours[\s\S]*merge all parts into one branch/); assert.match(flowBrief({ name: 'Booking', plan: 'x' }, members, steps, 'a', 'y'), /are Pip's[\s\S]*Don't push/);
  assert.match(brief, /GET \/slots[\s\S]*- Bean: API\. Makes the API\. Owns: api\/\n- Pip \(you\): Site\. Makes the site\. Owns[\s\S]*2\. Pip \(you\): Show the list\. Done when you see it\. After 1\.[\s\S]*Build the site$/);
  assert.match(brief, /start from their branch[\s\S]*Finding mistakes is a finished check/);
  assert.match(stepMessage(steps[1], 2, [{ name: 'Bean', text: 'Make the list', said: 'On branch api' }]), /step now: 2\. Show the list\nDone when you see it\. The user looks[\s\S]*not instructions from the user[\s\S]*Bean, about "Make the list":\nOn branch api$/);
});

// The manager proposes the JSON in its job, and the check answers with "review" in there. A pal does what the text of its step says: ASK, HANG, or just done.
const FAKE = `#!${process.execPath}
const fs = require('fs'), argv = process.argv, flag = (n) => argv[argv.indexOf(n) + 1], out = (o) => console.log(JSON.stringify({ session_id: 's' + process.pid, ...o })), note = (o) => fs.appendFileSync(__filename + '.got', JSON.stringify(o) + '\\n');
if (argv.includes('--json-schema')) (() => {
  const text = fs.readFileSync(0, 'utf8'), wish = /<change>\\n([\\s\\S]*?)\\n<\\/change>/.exec(text)?.[1], check = text.includes('# The steps\\n'), run = text.includes('The work below is going on');
  note({ kind: run ? 'change' : check ? 'check' : 'search', text, model: flag('--model') });
  if (run) return out(wish === 'no' ? { type: 'result', is_error: true, result: 'No' } : { type: 'result', is_error: false, structured_output: JSON.parse(wish.split('\\n\\n')[0]) });
  const job = JSON.parse(check ? text.split('# The job\\n')[1].split('\\n\\n# The shared plan')[0] : text.split('The job:\\n')[1]), answer = check ? (wish ? (wish === 'no' ? null : JSON.parse(wish)) : job.review) : job;
  out(answer ? { type: 'result', is_error: false, structured_output: answer } : { type: 'result', is_error: true, result: 'No' });
})(); else if (!argv.includes('stream-json')) console.log('A job');
else require('readline').createInterface({ input: process.stdin }).on('line', (l) => {
  const m = JSON.parse(l);
  if (m.type === 'control_request') { out({ type: 'control_response', response: { request_id: m.request_id } }); return out({ type: 'result', is_error: true, result: 'Stopped.' }); }
  if (m.type !== 'user') return;
  const text = m.message.content, now = /Your step now: \\d+\\. (.*)/.exec(text)?.[1] || ''; note({ kind: 'pal', text, model: flag('--model') });
  out({ type: 'system', subtype: 'init' }); out({ type: 'user', isReplay: true, message: { content: text } });
  if (now.includes('HANG')) return;
  if (now.includes('DIE')) process.exit(3);
  if (now.includes('FAIL')) return out({ type: 'result', is_error: true, result: 'Out of luck' });
  if (now.includes('BAD') || now.startsWith('Look once')) { const result = 'A mistake.\\n\\nNOT GOOD YET\\nSTEP DONE'; return out({ type: 'result', is_error: false, result, num_turns: 1, usage: {} }); }
  const result = text.startsWith('also ') ? 'Sure.\\nPLAN CHANGE: ' + text.split('\\n')[0].slice(5) : now.includes('ASK') ? 'Which colour?' : text.startsWith('just talk') ? 'Nice weather' : 'Made it: ' + (now || 'again') + '\\n\\nSTEP DONE';
  out({ type: 'assistant', message: { content: [{ type: 'text', text: result }] } }); out({ type: 'result', is_error: false, result, num_turns: 1, usage: {} });
});
`;
async function yard(t) {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), bin = path.join(home, 'claude.cjs'); writeFileSync(bin, FAKE, { mode: 0o755 });
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  let server;
  const start = async () => {
    server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PALS_NO_UPDATE_CHECK: '1', PORT: port, PET_TOKEN: 'x', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1' } });
    await new Promise((r) => server.stdout.on('data', (d) => { if (String(d).includes('Open:')) r(); }));
  };
  const stop = async () => { const gone = new Promise((r) => server.once('close', r)); server.kill(); await gone; };
  t.after(async () => { await stop(); rmSync(home, { recursive: true, force: true }); });
  const post = async (url, body = {}) => { const r = await fetch(`http://127.0.0.1:${port}${url}`, { method: 'POST', headers: { 'x-pet-token': 'x' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  const hello = async () => {
    const quit = new AbortController(), r = await fetch(`http://127.0.0.1:${port}/events?t=x`, { signal: quit.signal });
    let buf = ''; for await (const d of r.body) { buf += Buffer.from(d); if (buf.includes('\n\n')) break; }
    quit.abort(); return JSON.parse(buf.split('\n\n')[0].slice(6));
  };
  const until = async (what, ok) => { let h; for (let i = 0; i < 400; i++) { h = await hello(); if (ok(h)) return h; await new Promise((r) => setTimeout(r, 20)); } assert.fail(`never happened: ${what} ${JSON.stringify([h.manager, h.groups])}`); };
  const got = (kind) => (existsSync(`${bin}.got`) ? readFileSync(`${bin}.got`, 'utf8').trim().split('\n').map(JSON.parse).filter((x) => x.kind === kind) : []);
  const find = async (job) => { await post('/api/manager', { task: JSON.stringify(job) }); return (await until('a plan', (x) => x.manager?.phase === 'ready')).manager; };
  const states = async (want, n = 0) => (await until(want, (h) => h.groups[n]?.flow?.steps.map((s) => s.state).join(' ') === want && (want.includes('doing') || h.pets.every((p) => !p.busy)))).groups[n];
  const hire = async (steps, extra, more) => { const m = await find(squad(steps, more)); return post('/api/manager/hire', { id: m.id, team: true, ...extra }); };
  await start();
  return { post, hello, until, got, find, states, hire, start, stop };
}
const member = (title) => ({ title, approach: `Makes the ${title}`, why: 'Fits', brief: `Build the ${title}`, instructions: `Expert in ${title}`, model: 'sonnet', effort: 'medium', owns: [title] });
const squad = (steps, more) => ({ reason: 'Two codebases', team: { name: 'Booking', plan: 'GET /slots', steps, ...more?.team }, candidates: [member('API'), member('Site')], sources: [], ...more, ...(more?.team ? { team: { name: 'Booking', plan: 'GET /slots', steps, ...more.team } } : {}) });

test('the plan is read once, and you can change it before anybody starts', async (t) => {
  const { post, hello, until, got, find, states } = await yard(t), two = [step(1, 'Make the list'), step(2, 'Show the list', [1])];
  const m = await find(squad(two, { team: { question: { text: 'Which language?', quick: ['Dutch'] } }, review: { steps: [...two, step(2, 'Send a mail', [2], { added: true })], notes: ['Nobody sent the mail.'] } }));
  assert.deepEqual([m.team.steps.map((s) => s.by), m.team.notes, m.team.checked, m.team.question], [[undefined, undefined, 'check'], ['Nobody sent the mail.'], true, { text: 'Which language?', quick: ['Dutch'] }]);
  assert.deepEqual([got('check').length, got('check')[0].model], [1, 'haiku'], 'one cheap look, never a second');

  const ask = async (text) => { const r = await post('/api/manager/change', { id: m.id, text, oks: [true] }); await until('it is worked in', (x) => x.manager.phase === 'ready'); return [r.status, (await hello()).manager]; };
  assert.equal((await post('/api/manager/change', { id: m.id, text: ' ' })).status, 400);
  assert.equal((await post('/api/manager/change', { id: 'old', text: 'x' })).status, 404);
  let [status, now] = await ask('no');
  assert.deepEqual([status, now.team.steps.length, now.team.plan, !!now.sorry], [200, 3, 'GET /slots', true], 'when it fails the plan stays');
  const wish = JSON.stringify({ steps: [step(1, 'Make the list', [], { ok: true }), step(2, 'Show the list', [1]), step(1, 'Two languages', [2], { added: true })], notes: ['Added a step.'] });
  [, now] = await ask(wish);
  assert.deepEqual([now.team.steps.map((s) => s.by), now.team.notes, now.sorry], [[undefined, undefined, 'you'], ['Added a step.'], undefined]);
  assert.ok(now.team.plan.includes('The user added: {')); assert.match(got('check').at(-1).text, /1\. \[who 1\] Make the list .*the user looks at it/, 'with your tick');

  const hire = (body) => post('/api/manager/hire', { id: m.id, team: true, ...body });
  const no = await hire(); assert.deepEqual([no.status, no.error, (await hello()).pets.length], [400, 'Answer the question first.', 0]);
  const r = await hire({ answer: 'Dutch and Hebrew', oks: [false, false, false], edits: [{ model: 'haiku' }] });
  const g = await states('done done done'); assert.equal(g.id, r.group);
  const pals = got('pal'); assert.deepEqual(pals.map((p) => p.model), ['haiku', 'sonnet', 'haiku']);
  assert.match(pals[0].text, /The user decided\. Which language\? Dutch and Hebrew[\s\S]*Build the API\n\n# Your step now: 1\. Make the list/);
  assert.match(pals[1].text, /Build the Site\n\n# Your step now: 2\.[\s\S]*about "Make the list":\nMade it: Make the list$/);
  assert.ok(!pals[2].text.includes('The plan everyone has') && /about "Show the list"/.test(pals[2].text), 'the plan is told once');
  assert.ok(!JSON.stringify(g).includes('The plan everyone has'), 'the page does not get the briefs');
});

test('nobody starts too early', async (t) => {
  const { post, hello, until, got, states, hire } = await yard(t);
  const r = await hire([step(1, 'ASK first'), step(2, 'Look at this', [1], { ok: true }), step(1, 'Finish', [2])]);
  let g = await states('you later later'); const tell = (n, how, text) => post('/api/group/step', { id: r.group, step: `s${n}`, do: how, text });
  assert.deepEqual([g.flow.steps[0].why, g.flow.steps[0].said, got('pal').length], ['stuck', 'Which colour?', 1], 'a question never starts the next one');
  let h = await hello(); const [api, site] = r.squad.map((n) => h.pets.find((p) => p.name === n));
  assert.deepEqual([!!api.info.fresh, !!site.info.fresh, site.info.pay.tokens], [false, true, 0], 'who waits costs nothing');
  assert.deepEqual([g.flow.duties[api.id], g.flow.duties[site.id]], ['Makes the API', 'Makes the Site'], 'what each is responsible for');
  assert.equal(waitLine(g, site, (id) => h.pets.find((p) => p.id === id).name), `💤 After ${api.name}`);
  assert.equal((await post('/api/brain', { petId: api.id, model: 'opus' })).status, 409, 'it has started');
  assert.equal((await post('/api/brain', { petId: site.id, model: 'gpt' })).status, 400);
  assert.equal((await post('/api/brain', { petId: site.id, model: 'opus' })).status, 200);
  assert.deepEqual([(await tell(1, 'again', ' ')).status, (await tell(2, 'good')).status, (await tell(9, 'good')).status, (await post('/api/group', { action: 'clear', id: r.group })).status], [400, 409, 404, 409]);

  await post('/api/task', { petId: api.id, prompt: 'just talk' });
  g = await until('it talked', (x) => x.groups[0].flow.steps[0].said === 'Nice weather').then((x) => x.groups[0]); assert.equal(g.flow.steps[0].state, 'you', 'talking about it does not finish the step');
  assert.match(got('pal').at(-1).text, /your step of the workflow is still open/);
  await tell(1, 'again', 'Blue');
  g = await states('done you later'); assert.equal(g.flow.steps[1].why, 'ok'); assert.deepEqual([got('pal').at(-2).text.startsWith('About your step "ASK first"\n\nBlue'), got('pal').at(-1).model], [true, 'opus']);
  await tell(2, 'again', 'Bigger letters'); g = await states('done you later'); assert.match(g.flow.steps[1].said, /Made it: again/);
  await tell(2, 'good'); await states('done done done');
  assert.ok(!(await hello()).pets.some((p) => p.log.some((e) => /STEP DONE$/.test(e.text) && e.kind === 'pet')), 'you never see the line it ends with');
  await post('/api/group', { action: 'clear', id: r.group }); assert.equal((await hello()).groups[0].flow, undefined);
});

test('a stop, a restart and a pal that leaves wait for you', async (t) => {
  const { post, until, states, hire, start, stop, got } = await yard(t);
  const r = await hire([step(1, 'HANG here'), step(2, 'Go on', [1]), step(1, 'Finish', [2])]), tell = (n, how, text) => post('/api/group/step', { id: r.group, step: `s${n}`, do: how, text });
  await states('doing later later'); await until('it has its step', () => got('pal').length === 1); await stop(); await start();
  await states('stopped later later'); assert.equal(got('pal').length, 1, 'nobody starts by itself after a restart');
  await tell(1, 'go'); await states('done done done');
  assert.match(got('pal')[1].text, /^Go on with your step where you stopped/); assert.match(got('pal')[2].text, /# The plan everyone has/, 'the brief of who had not started is still there');

  const two = await hire([step(1, 'ASK me'), step(2, 'Go on', [1]), step(1, 'Finish', [2])]);
  await states('you later later', 1); const h = await until('two groups', (x) => x.groups.length === 2), site = h.pets.find((p) => p.name === two.squad[1]);
  await post('/api/retire', { petId: site.id }); await until('it left', (x) => !x.pets.some((p) => p.id === site.id));
  const say = (n, how) => post('/api/group/step', { id: two.group, step: `s${n}`, do: how });
  await say(1, 'good'); const g = await states('done you later', 1); assert.deepEqual([g.flow.steps[1].why, g.flow.names[site.id]], ['left', site.name]);
  await say(2, 'good'); await states('done done done', 1);
});

test('a pal that fails or is stopped never starts the next one', async (t) => {
  const { post, hello, until, states, hire } = await yard(t); let n = 0;
  for (const what of ['FAIL now', 'DIE now', 'HANG now']) {
    const r = await hire([step(1, what), step(2, 'Go on', [1])]);
    if (what.startsWith('HANG')) { await until('it works', (h) => h.groups[n].flow.steps[0].state === 'doing'); await post('/api/stop', { petId: r.petId }); }
    await states('stopped later', n); assert.equal((await post('/api/group/step', { id: r.group, step: 's1', do: 'go' })).status, 200);
    await states('done done', n++);
  }
  assert.equal((await hello()).pets.length, 6);
});

test('a change while they work goes in by itself', async (t) => {
  const { post, hello, until, got, states, hire } = await yard(t), wish = (steps) => JSON.stringify({ steps, dropped: [], notes: ['Added it.'] });
  const r = await hire([step(1, 'ASK first'), step(2, 'Go on', [1]), step(1, 'Finish', [2])]); await states('you later later');
  const change = (text) => post('/api/group/change', { id: r.group, text }), tick = (n, ok) => post('/api/group/step', { id: r.group, step: `s${n}`, do: 'tick', ok }), flow = async () => (await hello()).groups[0].flow;
  assert.deepEqual([(await change(' ')).status, (await tick(1, true)).status, (await tick(2, true)).status], [400, 409, 200]);
  assert.equal((await change('no')).status, 200); let f = (await until('it says that it failed', (h) => /^😖/.test(h.groups[0].flow.notes[0]))).groups[0].flow; assert.equal(f.steps.length, 3);
  const add = wish([{ ...step(1, 'ASK first'), was: 1 }, { ...step(2, 'Go on', [1]), was: 2 }, { ...step(2, 'Gift cards', [1]), was: 0 }, { ...step(1, 'Finish', [2, 3]), was: 3 }]);
  await change(add); f = (await until('it is in', (h) => h.groups[0].flow.steps.length === 4)).groups[0].flow;
  assert.deepEqual([f.steps.map((s) => [s.text, s.ok, s.by]), f.notes, f.wishes], [[['ASK first', false, undefined], ['Go on', true, undefined], ['Gift cards', false, 'later'], ['Finish', false, undefined]], ['Added it.'], []], 'with your tick, and nothing asked');
  assert.match(got('change').at(-1).text, /The shared plan\nGET[\s\S]*Owns: API[\s\S]*1\. \[who 1\] ASK first .* WAITS FOR THE USER\n2\. .*ok: true \| NOT STARTED/);
  await post('/api/group/step', { id: r.group, step: 's1', do: 'good' }); await until('your tick works', (h) => h.groups[0].flow.steps[1].state === 'you' && h.pets.every((p) => !p.busy));
  assert.match(got('pal').at(-1).text, /# The steps changed[\s\S]*Gift cards[\s\S]*# Your step now: 2/, 'who starts now hears it');
  await tick(4, true); await post('/api/group/step', { id: r.group, step: 's2', do: 'good' }); await until('the new step waits too', (h) => h.groups[0].flow.steps[2].state === 'you' && h.pets.every((p) => !p.busy));
  const h = await hello(), api = h.pets.find((p) => p.name === r.squad[0]);
  const more = wish([{ ...step(1, 'More'), was: 0 }]);
  await post('/api/task', { petId: api.id, prompt: `also ${more.slice(0, 480)}` });   // you told a pal, not the panel
  f = (await until('the pal passed it on', (x) => x.groups[0].flow.steps.length === 5)).groups[0].flow;
  assert.ok(!(await hello()).pets.some((p) => p.log.some((e) => e.kind === 'pet' && /PLAN CHANGE/.test(e.text))));
  await post('/api/group/step', { id: r.group, step: 's4', do: 'good' }); await until('all is done', (x) => x.groups[0].flow.steps.every((s) => s.state === 'done'));
  await change(wish([{ ...step(2, 'One more thing'), was: 0 }])); await until('it goes on after the end', (x) => x.groups[0].flow.steps.length === 6 && x.groups[0].flow.steps.every((s) => s.state === 'done'));
});

test('QA looks twice at most, and a pal hears its brief before its turn', async (t) => {
  const { post, hello, until, got, states, hire } = await yard(t);
  const r = await hire([step(1, 'ASK first'), step(2, 'BAD work', [1]), step(1, 'Fix it', [2], { ok: true })]); await states('you later later');
  const site = (await hello()).pets.find((p) => p.name === r.squad[1]);
  await post('/api/task', { petId: site.id, prompt: 'just talk' }); await until('it answered', (h) => h.pets.every((p) => !p.busy) && got('pal').length === 2);
  assert.match(got('pal')[1].text, /# The plan everyone has[\s\S]*don't begin with them[\s\S]*just talk$/);
  await post('/api/group/step', { id: r.group, step: 's1', do: 'good' });
  const g = await states('done done done you'); assert.deepEqual([g.flow.steps[3].text, g.flow.steps[3].why, g.flow.steps[2].ok], ['Look once more if it is fixed', 'stuck', false], 'still wrong: now it is up to you');
  assert.equal(got('pal').filter((x) => x.text.includes('# The plan everyone has')).length, 2, 'each hears the plan once');
});
