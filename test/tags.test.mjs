// Tagging pals and groups with @: finding the tags, the list while you type, and what Claude is told. Against a stand-in for Claude.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitTags, openTag, matchTags, tagNote } from '../public/tags.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tags = (text, names = ['Biscuit', 'Bean', 'Front', 'Front end', 'C++ (old)']) => splitTags(text, names).filter((p) => p.name).map((p) => p.name);

test('tags are found by name', () => {
  assert.deepEqual(tags('ask @biscuit, then (@Front end) and @front.'), ['Biscuit', 'Front end', 'Front']);
  assert.deepEqual(tags("@Bean's work and @C++ (old)"), ['Bean', 'C++ (old)']);
  assert.deepEqual(tags('me@bean.com @Beans @bean/readme.md @bean.js src/@bean Biscuit @nobody'), []);
  assert.deepEqual(splitTags('a @Bean b', ['Bean']).map((p) => p.text), ['a ', '@Bean', ' b']);
  assert.deepEqual(splitTags('hi @Bean', []), [{ text: 'hi @Bean' }]);
});

test('the list opens at an @ and fits what you type', () => {
  assert.deepEqual(openTag('ask @Bi'), { at: 4, q: 'bi' });
  assert.deepEqual(openTag('@'), { at: 0, q: '' });
  assert.equal(openTag('me@bi'), null); assert.equal(openTag('@bi\nnext'), null); assert.equal(openTag('ask'), null);
  const list = ['Front end', 'Bean', 'Biscuit', 'Front'].map((name) => ({ name })), names = (q) => matchTags(list, q).map((t) => t.name);
  assert.equal(names('').length, 4);
  assert.deepEqual(names('b'), ['Bean', 'Biscuit']); assert.deepEqual(names('front'), ['Front', 'Front end']);
  assert.deepEqual(names('end'), ['Front end']); assert.deepEqual(names('biscuit '), []);
});

test('Claude is told who the tags are', () => {
  const a = { name: 'Bean', role: 'API', cwd: '/api', group: 'g' }, b = { name: 'Boba', role: '', cwd: '/web', group: 'g' }, groups = [{ id: 'g', name: 'Team' }, { id: 'h', name: 'Empty' }];
  assert.equal(tagNote('no tags', a, [a, b], groups, true), '');
  const note = tagNote('@Team @boba @Boba @Bean @Empty', a, [a, b], groups, true);
  assert.match(note, /@Team is a group of pals: Bean \(you\), Boba \(no job yet; folder \/web\)/);
  assert.equal(note.match(/@Boba is a pal/g).length, 1);
  assert.match(note, /@Bean is you/); assert.match(note, /nobody is in it/); assert.match(note, /message_pal/);
  assert.doesNotMatch(tagNote('@Boba', a, [a, b], groups, false), /message_pal/);
});

const FAKE = `#!${process.execPath}
const out = (o) => console.log(JSON.stringify({ session_id: 's1', ...o }));
if (!process.argv.includes('stream-json')) { console.log('A job'); process.exit(0); }
require('readline').createInterface({ input: process.stdin }).on('line', (l) => {
  const msg = JSON.parse(l); if (msg.type !== 'user') return;
  const result = 'got: ' + msg.message.content;
  out({ type: 'user', isReplay: true, message: msg.message });
  if (msg.message.content === 'wait') return;                                     // busy until the next message
  out({ type: 'assistant', message: { content: [{ type: 'text', text: result }] } }); out({ type: 'result', is_error: false, result, num_turns: 1 });
});
`;

test('the note goes to Claude, the Log keeps what you typed', async (t) => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), bin = path.join(home, 'claude.cjs');
  writeFileSync(bin, FAKE, { mode: 0o755 });
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  const server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PALS_NO_UPDATE_CHECK: '1', PORT: port, PET_TOKEN: 'x', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1' } });
  t.after(async () => { const gone = new Promise((r) => server.once('close', r)); server.kill(); await gone; rmSync(home, { recursive: true, force: true }); });
  await new Promise((r) => server.stdout.on('data', (d) => { if (String(d).includes('Open:')) r(); }));
  const post = async (url, body) => (await fetch(`http://127.0.0.1:${port}${url}`, { method: 'POST', headers: { 'x-pet-token': 'x' }, body: JSON.stringify(body) })).json();
  const log = async (id) => {
    const quit = new AbortController(), r = await fetch(`http://127.0.0.1:${port}/events?t=x`, { signal: quit.signal });
    let buf = ''; for await (const d of r.body) { buf += Buffer.from(d); if (buf.includes('\n\n')) break; }
    quit.abort(); return JSON.parse(buf.split('\n\n')[0].slice(6)).pets.find((p) => p.id === id).log;
  };
  const answer = async (id, text) => { for (let i = 0; i < 300; i++) { const e = (await log(id)).find((x) => x.kind === 'pet' && x.text.includes(text)); if (e) return e.text; await new Promise((r) => setTimeout(r, 20)); } assert.fail(`no answer to ${text}`); };

  const a = await post('/api/task', { prompt: 'hi' }), g = await post('/api/group', { action: 'create', name: 'Front end' });
  await post('/api/pet-group', { petId: a.petId, groupId: g.id });
  const b = await post('/api/task', { prompt: `first @${a.name}` });              // a new pal
  assert.match(await answer(b.petId, 'got: first'), new RegExp(`@${a.name} is a pal`));
  await post('/api/task', { petId: b.petId, prompt: 'second @front end' });       // one that is there already
  assert.match(await answer(b.petId, 'got: second'), new RegExp(`@Front end is a group of pals: ${a.name}`));
  await post('/api/task', { petId: b.petId, prompt: `/btw third @${a.name}` });   // a side question can't use tools
  const side = await answer(b.petId, 'third');
  assert.match(side, /is a pal/); assert.doesNotMatch(side, /message_pal/);
  assert.deepEqual((await log(b.petId)).filter((e) => e.kind === 'you').map((e) => e.text), [`first @${a.name}`, 'second @front end', `/btw third @${a.name}`]);

  // one message to everyone in the group
  const all = (body) => post('/api/group/message', { id: g.id, ...body }), c = await post('/api/task', { prompt: 'outsider' });
  await post('/api/pet-group', { petId: b.petId, groupId: g.id });
  await post('/api/task', { petId: b.petId, prompt: 'wait' });
  assert.deepEqual((await all({ prompt: 'new plan' })).sent, [a.petId, b.petId]);
  for (const [me, other] of [[a, b], [b, a]]) {                                  // one was free, the other busy
    const got = await answer(me.petId, 'got: new plan');
    assert.ok(got.includes(`everyone in the group "Front end"`) && got.includes(`${me.name} (you)`) && got.includes(other.name) && got.includes("don't pass it on"));
    assert.deepEqual((await log(me.petId)).filter((e) => e.group).map((e) => [e.kind, e.text, e.group]), [['you', 'new plan', 'Front end']], 'the Log says who it went to');
  }
  assert.ok(!(await log(c.petId)).some((e) => e.text.includes('new plan')), 'nobody else gets it');
  assert.match((await all({ prompt: '/compact' })).error, /one pal at a time/);
  assert.match((await all({ prompt: ' ' })).error, /Say something/);
  assert.match((await post('/api/group/message', { id: 'gone', prompt: 'hi' })).error, /nobody/);
  assert.deepEqual((await log(a.petId)).filter((e) => e.group).length, 1, 'a refused message reaches nobody');
});
