// The manager hires a pal, and the salary on the information card. Against a stand-in for Claude.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanPay, notePay, noteSide, payOf } from '../pay.mjs';
import { modelName, count, money, mood } from '../public/info.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// The manager hires with the JSON in its job ("sneak {...}" skips the card). Any other pal answers with the flags it was started with.
const FAKE = `#!${process.execPath}
const out = (o) => console.log(JSON.stringify({ session_id: 's1', ...o }));
const argv = process.argv, flag = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : '');
if (!argv.includes('stream-json')) { console.log('A job'); process.exit(0); }
const conf = JSON.parse(flag('--mcp-config')).mcpServers.pals;
const rpc = async (method, params) => (await (await fetch(conf.url, { method: 'POST', headers: { 'x-pal-key': process.env.PALS_MAIL_KEY }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json()).result;
const end = (result) => { out({ type: 'assistant', message: { content: [{ type: 'text', text: result }] } }); out({ type: 'result', is_error: false, result, num_turns: 1, modelUsage: { m: { inputTokens: 1, outputTokens: 20, cacheReadInputTokens: 300, cacheCreationInputTokens: 4000, costUSD: 0.5, contextWindow: 1000 } } }); };
const hire = async (a) => end((await rpc('tools/call', { name: 'hire_pal', arguments: a })).content[0].text);
let want;
require('readline').createInterface({ input: process.stdin }).on('line', async (l) => {
  const msg = JSON.parse(l);
  if (msg.type === 'control_response') { if (msg.response.response.behavior === 'allow') hire(want); else end('refused'); return; }
  if (msg.type !== 'user') return;
  const text = msg.message.content;
  out({ type: 'system', subtype: 'init' });
  out({ type: 'user', isReplay: true, message: { content: text } });
  const job = /^(sneak )?({.*})/.exec(text);
  if (!job) return end(JSON.stringify({ model: flag('--model'), effort: flag('--effort'), prompt: flag('--append-system-prompt'), cwd: process.cwd(), tools: (await rpc('tools/list')).tools.map((t) => t.name) }));
  want = JSON.parse(job[2]);
  if (job[1]) return hire(want);
  out({ type: 'control_request', request_id: 'r' + Math.random(), request: { subtype: 'can_use_tool', tool_name: 'mcp__pals__hire_pal', input: want } });
});
`;

test('the manager hires a pal', async (t) => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'pals-test-')), bin = path.join(home, 'claude.cjs'), work = path.join(home, 'work');
  mkdirSync(work); writeFileSync(bin, FAKE, { mode: 0o755 });
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  let server;
  const start = async () => {
    server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PORT: port, PET_TOKEN: 'x', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1' } });
    await new Promise((r) => server.stdout.on('data', (d) => { if (String(d).includes('Open:')) r(); }));
  };
  const stop = async () => { const gone = new Promise((r) => server.once('close', r)); server.kill(); await gone; };
  t.after(async () => { await stop(); rmSync(home, { recursive: true, force: true }); });
  const post = async (url, body) => { const r = await fetch(`http://127.0.0.1:${port}${url}`, { method: 'POST', headers: { 'x-pet-token': 'x' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  const pals = async () => {
    const quit = new AbortController(), r = await fetch(`http://127.0.0.1:${port}/events?t=x`, { signal: quit.signal });
    let buf = ''; for await (const d of r.body) { buf += Buffer.from(d); if (buf.includes('\n\n')) break; }
    quit.abort(); return JSON.parse(buf.split('\n\n')[0].slice(6)).pets;
  };
  const until = async (what, ok) => { for (let i = 0; i < 400; i++) { const all = await pals(); if (ok(all)) return all; await new Promise((r) => setTimeout(r, 20)); } assert.fail(`never happened: ${what}`); };
  const idle = () => until('everyone is done', (all) => all.every((p) => !p.busy));
  const said = (p) => p.log.filter((e) => e.kind === 'pet').at(-1).text;

  await start();
  const boss = await post('/api/task', { prompt: '/manager' });
  assert.equal(boss.manager, true);
  assert.equal((await post('/api/task', { prompt: '/manager' })).petId, boss.petId, 'there is one manager');
  const job = { title: 'Bug fixer', brief: 'Fix the bug', instructions: 'Write a test first', model: 'sonnet', effort: 'high', folder: work, why: 'Well scoped' };

  await post('/api/task', { prompt: `/manager sneak ${JSON.stringify(job)}` });
  let all = await idle();
  assert.equal(all.length, 1); assert.match(said(all[0]), /not approved/, 'nobody is hired without your OK');

  const hire = async (a, decision) => {
    await post('/api/task', { prompt: `/manager ${JSON.stringify(a)}` });
    const card = (await until('a card', (l) => l.some((p) => p.asks.length))).find((p) => p.asks.length).asks[0];
    await post('/api/answer', { petId: boss.petId, askId: card.id, decision });
    return card;
  };
  const card = await hire(job, 'allow');
  assert.equal(card.title, 'hire a pal: Bug fixer');
  for (const x of ['sonnet, high effort', 'Well scoped', work, 'Fix the bug', 'Write a test first']) assert.ok(card.body.includes(x), `the card shows "${x}"`);
  await until('the hire', (l) => l.length === 2);
  all = await idle();
  let pal = all.find((p) => p.id !== boss.petId), got = JSON.parse(said(pal));
  assert.equal(pal.role, 'Bug fixer');
  assert.deepEqual([got.model, got.effort, path.basename(got.cwd)], ['sonnet', 'high', 'work']);
  assert.match(got.prompt, /hired by the Manager as: Bug fixer[\s\S]*Write a test first/);
  assert.deepEqual(got.tools, ['list_pals', 'message_pal'], 'only the manager can hire');
  assert.deepEqual(pal.log[0], { kind: 'mail', text: 'Fix the bug', from: 'Manager' });
  assert.equal(pal.info.pay.tokens, 4321); assert.equal(pal.info.pay.usd, 0.5); assert.equal(pal.info.jobs, 1);

  await hire({ ...job, model: 'gpt' }, 'allow'); all = await idle();
  assert.equal(all.length, 2); assert.match(said(all.find((p) => p.id === boss.petId)), /Pick a model/);
  await hire({ ...job, folder: '/nope/nope' }, 'allow'); all = await idle();
  assert.equal(all.length, 2, 'a folder that is not there');

  await stop(); await start();                                                  // it keeps its contract
  await post('/api/task', { petId: pal.id, prompt: 'hello' });
  pal = (await idle()).find((p) => p.id === pal.id); got = JSON.parse(said(pal));
  assert.deepEqual([got.model, got.effort], ['sonnet', 'high']); assert.match(got.prompt, /Write a test first/);
  assert.equal(pal.info.pay.tokens, 4321, 'a session total is not counted twice');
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
