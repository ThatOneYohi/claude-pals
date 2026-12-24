// Pals writing to each other: the card, delivery, replies, the limit and Stop. Against a stand-in for Claude.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { answerRpc } from '../mail.mjs';
import { flight } from '../public/plane.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// "send <name> <text>": asks permission like Claude does, then calls the tool. A message with "ping" in it is always answered with one.
const FAKE = `#!${process.execPath}
const out = (o) => console.log(JSON.stringify({ session_id: 's1', ...o }));
const argv = process.argv;
if (!argv.includes('stream-json')) { console.log('A job'); process.exit(0); }
const conf = JSON.parse(argv[argv.indexOf('--mcp-config') + 1]).mcpServers.pals;
const end = (result) => { out({ type: 'assistant', message: { content: [{ type: 'text', text: result }] } }); out({ type: 'result', is_error: false, result, num_turns: 1 }); };
const call = async (args) => {
  const r = await fetch(conf.url, { method: 'POST', headers: { 'x-pal-key': process.env.PALS_MAIL_KEY }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'message_pal', arguments: args } }) });
  end((await r.json()).result.content[0].text);
};
let want, slow;
require('readline').createInterface({ input: process.stdin }).on('line', (l) => {
  const msg = JSON.parse(l);
  if (msg.type === 'control_request') { setTimeout(() => out({ type: 'result', is_error: true, result: '' }), slow ? 1500 : 0); return; }
  if (msg.type === 'control_response') { if (msg.response.response.behavior === 'allow') call(want); else end('refused'); return; }
  const text = msg.message.content;
  out({ type: 'system', subtype: 'init' });
  out({ type: 'user', isReplay: true, message: { content: text } });
  if (text.startsWith('wait')) { slow = text === 'wait slow'; return; }
  const from = /^\\[Message from (\\w+)/.exec(text), send = /^(send|sneak) (\\w+) (.*)/.exec(text);
  if (from ? text.endsWith('ping') : send) want = from ? { to: from[1], message: 'ping' } : { to: send[2], message: send[3] };
  else return end('ok');
  if (send?.[1] === 'sneak') return call(want);
  out({ type: 'control_request', request_id: 'r' + Math.random(), request: { subtype: 'can_use_tool', tool_name: 'mcp__pals__message_pal', input: want } });
});
`;

test('pals can message each other', async (t) => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), bin = path.join(home, 'claude.cjs');
  writeFileSync(bin, FAKE, { mode: 0o755 });
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  const server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PALS_NO_UPDATE_CHECK: '1', PORT: port, PET_TOKEN: 'x', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1' } });
  t.after(async () => { const gone = new Promise((r) => server.once('close', r)); server.kill(); await gone; rmSync(home, { recursive: true, force: true }); });
  await new Promise((r) => server.stdout.on('data', (d) => { if (String(d).includes('Open:')) r(); }));
  const post = async (url, body) => { const r = await fetch(`http://127.0.0.1:${port}${url}`, { method: 'POST', headers: { 'x-pet-token': 'x' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  const pals = async () => {
    const quit = new AbortController(), r = await fetch(`http://127.0.0.1:${port}/events?t=x`, { signal: quit.signal });
    let buf = ''; for await (const d of r.body) { buf += Buffer.from(d); if (buf.includes('\n\n')) break; }
    quit.abort(); return JSON.parse(buf.split('\n\n')[0].slice(6)).pets;
  };
  const until = async (what, ok) => { for (let i = 0; i < 400; i++) { const all = await pals(); if (ok(all)) return all; await new Promise((r) => setTimeout(r, 20)); } assert.fail(`never happened: ${what}`); };
  const idle = () => until('everyone is done', (all) => all.every((p) => !p.busy));
  const mail = (all, id) => all.find((p) => p.id === id).log.filter((e) => e.kind === 'mail');
  const said = (all, id) => all.find((p) => p.id === id).log.filter((e) => e.kind === 'pet').at(-1).text;

  const a = await post('/api/task', { prompt: 'hi' }), b = await post('/api/task', { prompt: 'hi' });
  await idle();
  const ask = async (text) => { await post('/api/task', { petId: a.petId, prompt: text }); return (await until('a card', (all) => all.find((p) => p.id === a.petId).asks.length)).find((p) => p.id === a.petId).asks[0]; };

  await post('/api/task', { petId: a.petId, prompt: `sneak ${b.name} hello` });
  assert.match(said(await idle(), a.petId), /has not allowed/, 'the server refuses what you did not approve');

  let card = await ask(`send ${b.name} hello`);
  assert.equal(card.title, `message ${b.name}`); assert.equal(card.body, 'hello');
  await post('/api/answer', { petId: a.petId, askId: card.id, decision: 'deny' });
  assert.equal(mail(await idle(), b.petId).length, 0, 'no means no');

  card = await ask(`send ${b.name} hello`);
  await post('/api/answer', { petId: a.petId, askId: card.id, decision: 'allow' });
  await until('delivery', (all) => mail(all, b.petId).length);
  let all = await idle();
  assert.deepEqual(mail(all, a.petId), [{ kind: 'mail', text: 'hello', to: b.name }]);
  assert.deepEqual(mail(all, b.petId), [{ kind: 'mail', text: 'hello', from: a.name }], 'shown as the pal\'s words, without our instructions');

  await post('/api/task', { petId: b.petId, prompt: 'wait' });                   // a busy pal gets it in its queue
  await post('/api/task', { petId: a.petId, prompt: `send ${b.name} later` });   // (no second card)
  await until('the message is read', (l) => mail(l, b.petId).length === 2 && !l.find((p) => p.id === b.petId).busy);

  await post('/api/task', { petId: a.petId, prompt: `send ${b.name} ping` });    // they would go on forever
  await until('the limit', (l) => l.some((p) => p.log.some((e) => e.text.startsWith('✋'))));
  all = await idle();
  assert.equal(mail(all, a.petId).length, 2 + 10, 'ten messages, then they pause');
  await post('/api/task', { petId: a.petId, prompt: `send ${b.name} hello` });
  await until('you spoke, so they may go on', (l) => mail(l, b.petId).length === 13);
  await idle();

  await post('/api/task', { petId: b.petId, prompt: 'wait' });
  await until('busy', (l) => l.find((p) => p.id === b.petId).busy);
  await post('/api/stop', { petId: b.petId }); await idle();
  await post('/api/task', { petId: a.petId, prompt: `send ${b.name} after the stop` });
  await until('a stopped pal still gets messages', (l) => mail(l, b.petId).at(-1).text === 'after the stop' && !l.find((p) => p.id === b.petId).busy);
  assert.equal(said(await idle(), b.petId), 'ok');

  await post('/api/task', { petId: b.petId, prompt: 'wait slow' });              // also when it arrives while the pal is still stopping
  await until('busy', (l) => l.find((p) => p.id === b.petId).busy);
  await post('/api/stop', { petId: b.petId });
  await post('/api/task', { petId: a.petId, prompt: `send ${b.name} during the stop` });
  await until('it stops first, then reads the message', (l) => {
    const log = l.find((p) => p.id === b.petId).log, at = log.findLastIndex((e) => e.text === 'during the stop'), stop = log.findLastIndex((e) => e.text === 'Stopped.');
    return at >= 0 && stop > at && log.slice(stop).some((e) => e.kind === 'pet' && e.text === 'ok');
  });
  await idle();

  const r = await fetch(`http://127.0.0.1:${port}/mcp`, { method: 'POST', headers: { 'x-pal-key': 'wrong' }, body: '{}' });
  assert.equal(r.status, 401);
});

test('the mail tools speak MCP', () => {
  const pals = { list: () => 'nobody', send: () => { throw Object.assign(new Error('no such pal'), { status: 404 }); } };
  assert.equal(answerRpc({ method: 'notifications/initialized' }, pals), null);
  assert.equal(answerRpc({ id: 0, method: 'initialize', params: { protocolVersion: '2025-03-26' } }, pals).result.protocolVersion, '2025-03-26');
  assert.deepEqual(answerRpc({ id: 1, method: 'tools/list' }, pals).result.tools.map((x) => x.name), ['list_pals', 'message_pal']);
  assert.deepEqual(answerRpc({ id: 2, method: 'tools/call', params: { name: 'message_pal' } }, pals).result, { content: [{ type: 'text', text: 'no such pal' }], isError: true });
  assert.equal(answerRpc({ id: 3, method: 'nope' }, pals).error.code, -32601);
});

test('a paper plane goes from one pal to the other, nose first', () => {
  for (const [from, to] of [[[100, 400], [900, 420]], [[720, 260], [570, 280]], [[900, 400], [100, 400]]]) {
    const path = flight(from, to), dir = Math.sign(to[0] - from[0]);
    assert.deepEqual([path[0].x, path[0].y, path.at(-1).x, path.at(-1).y], [...from, ...to]);
    assert.ok(Math.min(...path.map((p) => p.y)) < Math.min(from[1], to[1]) - 10, 'it goes up in between');
    for (const p of path) assert.equal(Math.sign(Math.cos(p.angle * Math.PI / 180)), dir, 'the nose points where it goes');
    assert.ok(path.every((p) => Math.abs(Math.sin(p.angle * Math.PI / 180)) < .85), 'it glides, it does not dive');
  }
});
