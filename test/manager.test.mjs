// The manager finds pals to hire, and the salary on the information card. Against a stand-in for Claude.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanPay, notePay, noteSide, payOf } from '../pay.mjs';
import { modelName, count, money, mood } from '../public/info.js';
import { beside } from '../public/beside.js';
import { cleanProposal, teamBrief } from '../manager.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// The manager proposes the JSON in its job. Any pal answers with the flags it was started with.
const FAKE = `#!${process.execPath}
const out = (o) => console.log(JSON.stringify({ session_id: 's1', ...o }));
const argv = process.argv, flag = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : '');
if (!argv.includes('stream-json')) { console.log('A job'); process.exit(0); }
if (argv.includes('--json-schema')) {
  const fs = require('fs'), stdin = fs.readFileSync(0, 'utf8'), task = stdin.split('The job:\\n')[1];
  fs.writeFileSync(__filename + '.asked', JSON.stringify({ argv: argv.slice(2), stdin }));
  out({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'WebSearch', input: { query: 'best way' } }] } });
  if (task === 'wait') setInterval(() => {}, 1000);
  else if (task === 'fail') out({ type: 'result', is_error: true, result: 'No luck' });
  else out({ type: 'result', is_error: false, total_cost_usd: 0.05, structured_output: JSON.parse(task) });
} else require('readline').createInterface({ input: process.stdin }).on('line', async (l) => {
  const msg = JSON.parse(l);
  if (msg.type === 'control_request') process.exit(0);                             // you pressed Stop
  if (msg.type !== 'user') return;
  const text = msg.message.content, to = /^tell (\\w+)$/.exec(text.split('\\n').at(-1))?.[1];
  let result = JSON.stringify({ model: flag('--model'), effort: flag('--effort'), prompt: flag('--append-system-prompt'), cwd: process.cwd() });
  if (/^wait$/m.test(text)) return;                                               // still working
  if (/^ask$/m.test(text)) result = 'Which one do you want?';
  if (/^die$/m.test(text)) process.exit(3);
  const bad = /^fail$/m.test(text); if (bad) result = 'Out of luck';
  if (to) {                                                                       // writes to another pal, without asking you first
    const { url } = JSON.parse(flag('--mcp-config')).mcpServers.pals;
    const r = await fetch(url, { method: 'POST', headers: { 'x-pal-key': process.env.PALS_MAIL_KEY }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'message_pal', arguments: { to, message: 'done' } } }) });
    result = (await r.json()).result.content[0].text;
  }
  out({ type: 'system', subtype: 'init' });
  out({ type: 'user', isReplay: true, message: { content: text } });
  out({ type: 'assistant', message: { content: [{ type: 'text', text: result }] } });
  out({ type: 'result', is_error: bad, result, num_turns: 1, modelUsage: { m: { inputTokens: 1, outputTokens: 20, cacheReadInputTokens: 300, cacheCreationInputTokens: 4000, costUSD: 0.5, contextWindow: 1000 } } });
});
`;

// A server of its own, with the stand-in for Claude, in a folder that goes away after the test.
async function yard(t) {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), bin = path.join(home, 'claude.cjs'), work = path.join(home, 'work');
  mkdirSync(work); writeFileSync(bin, FAKE, { mode: 0o755 });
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
  const until = async (what, ok) => { for (let i = 0; i < 400; i++) { const h = await hello(); if (ok(h)) return h; await new Promise((r) => setTimeout(r, 20)); } assert.fail(`never happened: ${what}`); };
  const asked = () => JSON.parse(readFileSync(`${bin}.asked`, 'utf8'));         // what the last search was started with
  await start();
  return { home, work, post, hello, until, start, stop, asked };
}

test('the manager finds pals and you hire one', async (t) => {
  const { work, post, hello, until, start, stop } = await yard(t);
  const said = (p) => JSON.parse(p.log.filter((e) => e.kind === 'pet').at(-1).text);

  assert.deepEqual(await post('/api/task', { prompt: '/manager' }), { status: 200, manager: true });
  assert.equal((await hello()).manager, null, 'only opens the panel');
  assert.equal((await post('/api/manager', { task: 'x', folder: '/nope/nope' })).status, 400);
  assert.equal((await post('/api/manager', { task: ' ' })).status, 400);

  const one = { title: 'Bug fixer', approach: 'Fix it', why: 'Cheap', brief: 'Fix the bug', instructions: 'Write a test first', model: 'sonnet', effort: 'high' };
  const job = JSON.stringify({ candidates: [one, { ...one, title: 'Detective', model: 'opus' }, { ...one, model: 'gpt' }, { ...one, title: 'Third', model: 'haiku' }, { ...one, title: 'Fourth' }], sources: [{ title: 'Docs', url: 'https://example.com' }, { title: 'Bad', url: 'javascript:alert(1)' }] });
  await post('/api/manager', { task: job, folder: work });
  let h = await until('candidates', (x) => x.manager?.phase === 'ready');
  assert.deepEqual(h.manager.candidates.map((c) => c.title), ['Bug fixer', 'Detective', 'Third'], 'at most three, and only models that exist');
  assert.equal(new Set(h.manager.candidates.map((c) => c.palette)).size, 3, 'they all look different');
  assert.deepEqual(h.manager.sources, [{ title: 'Docs', url: 'https://example.com' }]);
  assert.deepEqual(h.manager.steps, ['🔭 Searching: best way']); assert.equal(h.manager.usd, 0.05);
  assert.equal(h.pets.length, 0, 'nobody is hired yet');

  assert.equal((await post('/api/manager/hire', { id: 'old', index: 0 })).status, 404);
  assert.equal((await post('/api/manager/hire', { id: h.manager.id, index: 1, edit: { model: 'gpt' } })).status, 400);
  const { petId } = await post('/api/manager/hire', { id: h.manager.id, index: 1, edit: { brief: 'Fix both bugs', effort: 'low' } });
  const look = h.manager.candidates[1].palette;
  h = await until('the job is done', (x) => x.pets.length === 1 && !x.pets[0].busy);
  let pal = h.pets[0], got = said(pal);
  assert.equal(h.manager, null, 'the panel is ready for the next job');
  assert.deepEqual([pal.id, pal.role, pal.palette, pal.log[0]], [petId, 'Detective', look, { kind: 'you', text: 'Fix both bugs' }]);
  assert.deepEqual([got.model, got.effort, path.basename(got.cwd)], ['opus', 'low', 'work'], 'with your changes');
  assert.match(got.prompt, /hired as: Detective[\s\S]*Write a test first/);
  assert.deepEqual([pal.info.pay.tokens, pal.info.pay.usd, pal.info.jobs], [4321, 0.5, 1]);

  await post('/api/task', { prompt: '/manager fail' });
  h = await until('an error', (x) => x.manager?.phase === 'error'); assert.equal(h.manager.error, 'No luck');
  await post('/api/manager', { task: 'wait' });
  await until('a step', (x) => x.manager.steps.length); await post('/api/manager/end');
  assert.equal((await hello()).manager, null, 'you can stop it');

  await stop(); await start();                                                  // the pal keeps its contract
  await post('/api/task', { petId, prompt: 'hello' });
  pal = (await until('it answers', (x) => !x.pets[0].busy && x.pets[0].info.jobs === 2)).pets[0]; got = said(pal);
  assert.deepEqual([got.model, got.effort], ['opus', 'low']); assert.match(got.prompt, /Write a test first/);
  assert.equal(pal.info.pay.tokens, 4321, 'a session total is not counted twice');
});

const member = (title, owns, extra) => ({ title, approach: `Makes the ${title}`, why: 'Own codebase', brief: `Build the ${title}`, instructions: `Expert in ${title}`, model: 'sonnet', effort: 'medium', owns, ...extra });
const TEAM = { reason: 'Two separate codebases', team: { name: 'Booking', plan: 'GET /api/slots returns a list' }, candidates: [member('API', ['api/'], { effort: 'high' }), member('Site', ['./web/**'], { model: 'opus' })], sources: [] };

test('a team proposal is checked, and always comes with one pal instead', () => {
  const p = cleanProposal(TEAM);
  assert.deepEqual([p.reason, p.team, p.candidates.map((c) => c.owns)], [TEAM.reason, TEAM.team, [['api/'], ['./web/**']]]);
  assert.deepEqual([p.solo.title, p.solo.model, p.solo.effort, p.solo.owns], ['Booking all-rounder', 'opus', 'high', undefined], 'the strongest model and effort of the team');
  for (const part of ['GET /api/slots', 'Build the API', 'Build the Site']) assert.equal(p.solo.brief.split(part).length, 2, `the one pal is told once: ${part}`);
  assert.match(p.solo.instructions, /Expert in API[\s\S]*Expert in Site/);

  const alone = (change, why) => { const x = cleanProposal({ ...TEAM, ...change }); assert.deepEqual([x.team, x.candidates.length, x.candidates[0].title], [undefined, 1, 'Booking all-rounder'], why); return x; };
  assert.match(alone({ candidates: [member('API', ['src']), member('Site', ['src/web'])] }, 'a folder inside the other').reason, /two of them would change src\/web\.$/);
  alone({ candidates: [member('API', ['API/']), member('Site', ['web', './api/*'])] }, 'the same folder, written differently');
  alone({ candidates: [member('API', ['.']), member('Site', ['web'])] }, 'the whole folder');
  alone({ candidates: [member('API', ['api']), member('Site')] }, 'nothing of its own');
  alone({ team: { name: 'Booking' } }, 'no shared plan');
  assert.match(alone({ candidates: ['a', 'b', 'c', 'd'].map((n) => member(n, [n])) }, 'too many').candidates[0].brief, /Build the d/, 'and no part gets lost');
  assert.equal(cleanProposal({ ...TEAM, candidates: [member('API', ['src']), member('Src', ['src2'])] }).team.name, 'Booking', 'src2 is not inside src');
  assert.deepEqual(cleanProposal({ ...TEAM, candidates: [TEAM.candidates[0], { ...TEAM.candidates[1], brief: '' }] }).candidates, [], 'never half a team');
  assert.match(alone({ candidates: [member('API', ['api']), member('Texts', ['web'], { model: 'haiku' })] }, 'simple work').reason, /"Texts" is too small/);
  assert.match(alone({ candidates: [member('API', ['api']), member('Texts', ['web'], { effort: 'low' })] }, 'little work').reason, /"Texts" is too small/);
  alone({ candidates: [member('API', ['api']), member('Site', ['{api,web}/search'])] }, 'a pattern, in the top folder');
  const split = (a, b) => !!cleanProposal({ ...TEAM, candidates: [member('A', [a]), member('B', [b])] }, '/Users/me/Shop').team;
  for (const [a, b] of [['web/../api', 'api'], ['{api,web}', 'api'], ['/users/me/shop/api', 'api'], ['src/a*', 'src/ab.js'], ['src/*.js', 'src/*.css'], ['..', 'api'], ['/Users/me/Shop', 'web'], ['**/x', 'web']]) assert.equal(split(a, b) || split(b, a), false, `${a} and ${b} overlap`);
  for (const [a, b] of [['src/a.js', 'src/b.js'], ['src/a*', 'src/b*'], ['/Users/me/Shop/api', 'web'], ['../site', 'api'], ['/api', 'api2']]) assert.ok(split(a, b) && split(b, a), `${a} and ${b} are separate`);
  const one = cleanProposal({ ...TEAM, candidates: [TEAM.candidates[0]] });
  assert.deepEqual([one.team, one.candidates.length, one.candidates[0].owns], [undefined, 1, undefined], 'a team of one is one pal');

  const names = [{ ...p.candidates[0], name: 'Bean' }, { ...p.candidates[1], name: 'Pip' }], [lead, other] = names.map((_, i) => teamBrief(p.team, names, i, `job ${i}`));
  assert.match(lead, /Bean \(you, the lead\): API[\s\S]*Pip \(member\): Site[\s\S]*Files nobody owns[^\n]*are yours[\s\S]*merge them into one branch[\s\S]*job 0$/);
  assert.match(other, /Bean \(the lead\)[\s\S]*Pip \(you\)[\s\S]*Files nobody owns[^\n]*are Bean's[\s\S]*send Bean one message[\s\S]*Don't push[\s\S]*job 1$/);
});

test('a squad is hired with one click', async (t) => {
  const { post, hello, until } = await yard(t);
  const find = async () => { await post('/api/manager', { task: JSON.stringify(TEAM) }); return (await until('a team', (x) => x.manager?.phase === 'ready')).manager; };
  const said = (p) => p.log.filter((e) => e.kind === 'pet').at(-1).text, text = (p) => p.log[0].text, hire = (body) => post('/api/manager/hire', body), done = (n) => until('they are done', (x) => x.pets.length === n && x.pets.every((p) => !p.busy));

  let m = await find();
  assert.deepEqual([m.team.name, m.candidates.length, m.solo.title], ['Booking', 2, 'Booking all-rounder']);
  assert.equal((await hire({ id: m.id, index: 0 })).status, 404, 'a member is not hired alone');
  assert.equal((await hire({ id: m.id, team: true, plan: ' ' })).status, 400);
  assert.equal((await hire({ id: m.id, team: true, edits: [{}, { model: 'gpt' }] })).status, 400);
  assert.equal((await hello()).pets.length, 0, 'nobody is hired when something is wrong');
  const r = await hire({ id: m.id, team: true, plan: 'GET /api/v2', edits: [{ effort: 'low' }, { brief: 'Build a pretty site' }] });
  let h = await done(2);
  const [api, site] = r.squad.map((n) => h.pets.find((p) => p.name === n));
  assert.deepEqual([api.id, api.role, site.role, h.manager], [r.petId, 'API', 'Site', null], 'the lead comes first');
  assert.deepEqual([JSON.parse(said(api)).effort, JSON.parse(said(site)).model], ['low', 'opus']);
  for (const p of [api, site]) { assert.match(text(p), /GET \/api\/v2/); for (const n of r.squad) assert.ok(text(p).includes(n)); }
  assert.ok(text(site).endsWith('Build a pretty site') && !text(api).includes('pretty'), 'each gets only its own part');
  assert.deepEqual(h.groups.map((g) => g.name), ['Booking']); assert.ok(api.group === h.groups[0].id && site.group === api.group, 'they stand together');

  m = await find();
  const one = await hire({ id: m.id, solo: true, edit: { effort: 'high' } });
  h = await done(3); const solo = h.pets.find((p) => p.id === one.petId);
  assert.deepEqual([one.squad, solo.role, solo.group, JSON.parse(said(solo)).effort], [undefined, 'Booking all-rounder', '', 'high']);

  const tell = async (from, to) => { await post('/api/task', { petId: from.id, prompt: `tell ${to.name}` }); return said((await until('it wrote', (x) => x.pets.every((p) => !p.busy) && /^(Sent|The user has not)/.test(said(x.pets.find((p) => p.id === from.id))))).pets.find((p) => p.id === from.id)); };
  assert.match(await tell(site, api), /^Sent to/, 'hiring them together was your OK');
  assert.match(await tell(solo, api), /has not allowed/, 'only inside the squad');

  await hire({ id: (await find()).id, team: true });
  h = await done(5); assert.deepEqual(h.groups.map((g) => g.name), ['Booking', 'Booking 2']);
  for (let i = 0; i < 6; i++) await post('/api/task', { prompt: 'hi' });
  m = await find();
  const full = await hire({ id: m.id, team: true });
  assert.equal(full.status, 429); assert.match(full.error, /needs 2 places and the yard has 1/);
  h = await hello(); assert.deepEqual([h.pets.length, h.groups.length, h.manager.phase], [11, 2, 'ready'], 'everyone or nobody, and the squad keeps waiting');
});

test('the lead hears how every member ended', async (t) => {
  const { post, hello, until, start, stop } = await yard(t);
  const crew = async (job) => {                                      // the lead and its one member, and what the lead got from it
    await post('/api/manager', { task: JSON.stringify(TEAM) }); const m = (await until('a team', (x) => x.manager?.phase === 'ready')).manager;
    const { squad: [a, b] } = await post('/api/manager/hire', { id: m.id, team: true, edits: [{ brief: 'x' }, { brief: job }] });
    const find = (h, n) => h.pets.find((p) => p.name === n), mail = (h) => find(h, a).log.filter((e) => e.kind === 'mail' && e.from === b).map((e) => e.text);
    const idle = (h) => !find(h, a).busy && !find(h, b).busy;
    return { a, b, mail, idle, id: (h, n) => find(h, n).id, find, heard: async (n) => mail(await until(`${n} messages`, (h) => mail(h).length === n && idle(h))) };
  };
  const quiet = () => new Promise((r) => setTimeout(r, 300));

  let c = await crew('work');
  assert.match((await c.heard(1))[0], /finished without a report[\s\S]*"model":"opus"/, 'it forgot, so its answer is passed on');
  await post('/api/task', { petId: c.id(await hello(), c.b), prompt: 'hi' }); await quiet(); await c.heard(1);   // only once
  assert.match((await (await crew('fail')).heard(1))[0], /ran into a problem[\s\S]*Out of luck/);
  assert.match((await (await crew('die')).heard(1))[0], /ran into a problem[\s\S]*exited \(3\)/);

  c = await crew('ask'); await until('it asked', c.idle); await quiet(); await c.heard(0);   // you have to answer first
  const told = await post('/api/task', { petId: c.id(await hello(), c.b), prompt: `tell ${c.a}` }); assert.equal(told.status, 200);
  assert.deepEqual(await c.heard(1), ['done'], 'its own report is enough'); await quiet(); await c.heard(1);
  await post('/api/task', { petId: c.id(await hello(), c.b), prompt: 'fail' }); await until('it failed', c.idle); await quiet(); await c.heard(1);   // after its report, what you do with it is between you two
  for (const p of (await hello()).pets) await post('/api/retire', { petId: p.id });

  c = await crew('wait'); let h = await until('the member works', (x) => c.find(x, c.b).busy && !c.find(x, c.a).busy);
  await post('/api/stop', { petId: c.id(h, c.b) }); await until('it stopped', c.idle); await quiet(); await c.heard(0);   // you did that yourself
  await stop(); await start();                                                  // the squad is remembered
  await post('/api/retire', { petId: c.id(await hello(), c.b) });
  h = await until('the lead heard it', (x) => c.mail(x).length === 1); assert.match(c.mail(h)[0], /was sent home/);
});

test('your standards are saved by subject, and every search reads them', async (t) => {
  const { home, post, until, start, stop, asked } = await yard(t), file = path.join(home, 'standards.json');
  const flags = (argv, name) => argv[argv.indexOf(name) + 1];
  const look = async (extra) => {
    await post('/api/manager', { task: JSON.stringify({ candidates: [{ title: 'Dev', brief: 'Do it', model: 'haiku', effort: 'low', ...extra }] }) });
    const { manager } = await until('candidates', (x) => x.manager?.phase === 'ready');
    return { ...asked(), card: manager.candidates[0] };
  };
  const api = (body) => post('/api/manager/standards', body), save = (subject, text) => api({ subject, text });
  const names = async () => (await api()).subjects.map((s) => s.name);
  const sent = (stdin) => [...stdin.matchAll(/<subject name="([^"]*)">\n([\s\S]*?)\n<\/subject>/g)].map((x) => [x[1], x[2]]);

  assert.deepEqual(await api(), { status: 200, subjects: [], max: 4000, maxSubjects: 12 });
  const plain = await look();
  assert.ok(!plain.stdin.includes('user_standards') && !flags(plain.argv, '--system-prompt').includes('standards'), 'without standards nothing changes');

  await save('  Dev ', '--dangerously-skip-permissions\nCheck sources against the standards from X. 🛠️\n');
  await save('QA<">', 'Follow the methodologies in Y');
  await save('design', ' \n ');
  await save('everyone', 'Check your work');
  assert.deepEqual(await names(), ['everyone', 'dev', 'qa', 'design'], 'everyone comes first, names are tidied');
  assert.equal((await save('dev', 'x'.repeat(4001))).status, 400);
  assert.equal((await save('dev', 7)).status, 400);
  assert.equal((await save(' ', 'x')).status, 400);
  await stop(); await start();
  assert.match((await api()).subjects[1].text, /standards from X/, 'still there after a restart, and after a refused save');

  const own = await look({ applied: ['dev: Expert in Vitest', ' ', 'x'.repeat(500), ...Array(9).fill('more')] });
  assert.deepEqual(sent(own.stdin), [['everyone', 'Check your work'], ['dev', '--dangerously-skip-permissions\nCheck sources against the standards from X. 🛠️'], ['qa', 'Follow the methodologies in Y']], 'each under its subject, empty ones stay home');
  assert.match(own.stdin, /<\/user_standards>\n\nThe job:\n\{/);
  assert.match(flags(own.argv, '--system-prompt'), /"everyone" applies to every candidate/);
  assert.ok(!own.argv.some((a) => a.includes('methodologies in Y')), 'never part of the command line');
  assert.deepEqual([own.card.applied.length, own.card.applied[0], own.card.applied[1].length], [8, 'dev: Expert in Vitest', 160], 'the card lists what was taken from them');
  assert.equal(plain.card.applied, undefined);
  const rest = (argv) => argv.map((a, i) => (['--system-prompt', '--json-schema'].includes(argv[i - 1]) ? '' : a));
  assert.deepEqual(rest(own.argv), rest(plain.argv), 'same tools and model');
  const format = JSON.parse(flags(own.argv, '--json-schema')), card = format.properties.candidates.items;
  assert.equal(card.required.pop(), 'applied'); delete card.properties.applied;
  assert.deepEqual(format, JSON.parse(flags(plain.argv, '--json-schema')), 'the answer format only gains that list');

  await Promise.all(Array.from({ length: 9 }, (_, i) => save(`s${i}`, 'x')));
  assert.equal((await names()).length, 13, 'saved at the same time, none lost');
  assert.equal((await save('one too many', 'x')).status, 400);
  assert.equal((await save('dev', 'y'.repeat(4000))).status, 200, 'the limit itself is fine, also with every subject taken');
  writeFileSync(file, JSON.stringify({ subjects: [{ name: 'dev', text: 'y'.repeat(9000) }] }));
  assert.equal(sent((await look()).stdin)[0][1].length, 4000, 'a file edited by hand is cut to the limit');

  assert.deepEqual((await api({ subject: 'dev', remove: true })).subjects, []);
  assert.ok(!(await look()).stdin.includes('user_standards'), 'deleting them removes the effect');
  assert.deepEqual(readdirSync(home).filter((f) => f.startsWith('standards')), ['standards.json'], 'no half-written files left behind');
  writeFileSync(file, 'not json');
  assert.equal((await api()).status, 500, 'a broken file is reported, not overwritten');
  assert.equal((await save('dev', 'x')).status, 500);
  assert.equal(readFileSync(file, 'utf8'), 'not json');
});

test('cards stand next to their pal', () => {
  const area = { left: 10, top: 74, right: 1290, bottom: 640 }, size = { w: 340, h: 260 }, pal = (x) => ({ left: x, right: x + 220, top: 160, bottom: 520 });
  const hits = (a, b) => a.left < b.right && a.left + size.w > b.left && a.top < b.bottom && a.top + size.h > b.top;
  const middle = beside(pal(540), size, area);
  assert.ok(Math.abs(middle.left - 730) < 5 && !hits(middle, { left: 580, right: 720, top: 160, bottom: 520 }), 'right beside it');
  assert.ok(beside(pal(1050), size, area).left + size.w <= 1090, 'on the left when there is no room on the right');
  assert.ok(beside(pal(540), size, area, [], [pal(770), pal(1000)]).left < 540, 'away from the other pals');
  const first = { ...middle, right: middle.left + size.w, bottom: middle.top + size.h };
  assert.ok(!hits(beside(pal(540), size, area, [first]), first), 'two cards do not cover each other');
  const left = { left: 250, right: 590, top: 200, bottom: 370 }, info = beside(pal(780), size, area, [left, { left: 960, right: 1290, top: 200, bottom: 460 }]);
  assert.ok(!hits(info, left), 'it moves over a little rather than covering a button');
  for (const x of [-300, 0, 1200, 1600]) { const p = beside(pal(x), size, area); assert.ok(p.left >= 10 && p.left + size.w <= 1290 && p.top >= 74, 'never off the screen'); }
});

test('a salary follows the session totals', () => {
  const pay = cleanPay(), use = (out, usd) => ({ m: { inputTokens: 0, outputTokens: out, cacheReadInputTokens: 0, cacheCreationInputTokens: 0, costUSD: usd } });
  notePay(pay, use(100, 1)); notePay(pay, use(150, 2));
  assert.equal(payOf(pay).tokens, 150);
  notePay(pay, undefined); assert.equal(payOf(pay).tokens, 150, 'a result without totals changes nothing');
  notePay(pay, use(10, 0.25));
  assert.deepEqual([payOf(pay).tokens, payOf(pay).usd], [160, 2.25], 'the session started over');
  noteSide(pay, { output_tokens: 5 }, 0.5, 0.25);
  assert.deepEqual([payOf(pay).tokens, payOf(pay).usd], [165, 2.5]);
  assert.equal(payOf(cleanPay({ now: { usd: 'x' } })).usd, 0);
});

test('the card is easy to read', () => {
  assert.deepEqual(['claude-haiku-5-5', 'claude-opus-5-6-20260401', 'sonnet', ''].map(modelName), ['Haiku 5.5', 'Opus 5.6', 'Sonnet', '']);
  assert.deepEqual([950, 47_000, 1_240_000, 25_000_000].map(count), ['950', '47k', '1.2M', '25M']);
  assert.deepEqual([0.004, 1.5].map(money), ['less than $0.01', '$1.50']);
  assert.match(mood(75, true), /Burnt out/); assert.match(mood(75, false), /busy/);
});
