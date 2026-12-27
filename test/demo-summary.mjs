// Try the to-do list in the summary, without Claude and without your own pals: node test/demo-summary.mjs
// It starts the app on its own port with a temporary data folder and a stand-in for Claude. Ctrl+C stops it and removes everything.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), port = process.argv[2] || 4802;   // (not PORT: in a pal's shell that is the port of your real app)
const home = mkdtempSync(path.join(os.tmpdir(), 'pals-demo-')), shop = path.join(home, 'web-shop'), news = path.join(home, 'newsletter');
mkdirSync(shop); mkdirSync(news);
const now = Date.now(), old = now - 26 * 3600_000;
const pal = (id, name, role, palette, ask, answer) => ({ id, name, role, palette, cwd: shop, created: now, lastActive: now, log: [{ kind: 'you', text: ask }, { kind: 'pet', text: answer }] });
const did = (palId, name, role, cwd, ask, answer, ok = true) => ({ at: now, palId, pal: name, role, cwd, ask, answer, ok });
const todo = (id, text, kind, from, more = {}) => ({ id, text, kind, palId: from?.id || '', pal: from?.name || '', cwd: from?.cwd || '', at: now, seen: now, ...more });
const biscuit = pal('p1', 'Biscuit', 'Login page', 3, 'Make logging in easier', 'The new login page is ready. Which colour should the button be?');
const pixel = pal('p2', 'Pixel', 'Prices', 9, 'Check all prices', 'All prices are checked and correct.');
const nori = { id: 'g1', name: 'Nori', cwd: shop }, olive = { id: 'g2', name: 'Olive', cwd: news };
writeFileSync(path.join(home, 'state.json'), JSON.stringify({
  version: 1, worlds: ['yard'], pets: [biscuit, pixel], save: { coins: 120, tasks: 9, xp: 40 },
  journal: [did('p1', 'Biscuit', 'Login page', shop, 'Make logging in easier', 'The new login page is ready. Which colour should the button be?'), did('p2', 'Pixel', 'Prices', shop, 'Check all prices', 'All prices are checked and correct.'),
    did('g1', 'Nori', 'Checkout', shop, 'Let customers pay with PayPal', 'Paying with PayPal works on a computer. Still left to do: the button is too small on phones.'), did('g2', 'Olive', 'Newsletter', news, 'Write the January newsletter', 'I wrote the first half. The part about the sale is still missing.', false)],
  todos: [
    todo('t1', 'Decide which colour the login button gets', 'need', biscuit, { note: 'Asked Dana, waiting for an answer.\nI like the blue one best.', kept: true }),
    todo('t2', 'Approve the new login page', 'need', biscuit, { done: now, kept: true }),
    todo('t3', 'Send the signed contract to the payment company', 'need', null),
    todo('t4', 'Make the PayPal button bigger on phones', 'open', nori, { note: 'Customers complained about this twice.', kept: true }),
    todo('t5', 'Finish the January newsletter, the sale is missing', 'open', olive),
    todo('t6', 'Pay the invoice for the photos', 'need', null, { done: old, at: old, seen: old, kept: true })],
}));
// The stand-in: writes the same summary again in other words, finds one pal for any job, and as a pal it only says hello
const bin = path.join(home, 'claude.cjs');
writeFileSync(bin, `#!${process.execPath}
const fs = require('fs'), argv = process.argv, out = (o) => console.log(JSON.stringify({ session_id: 's1', ...o })), end = (r) => out({ type: 'result', is_error: false, num_turns: 1, ...r });
if (argv.includes('--json-schema')) {
  const said = fs.readFileSync(0, 'utf8');
  if (!argv.includes('stream-json')) {
    const point = (id, text, pal) => ({ id: said.includes('[' + id + '] ') ? id : '', text, pal });
    const gone = (id) => said.includes('[' + id + '] TICKED OFF');
    setTimeout(() => end({ structured_output: { headline: 'Customers can log in more easily and pay with PayPal.', needsYou: [point('t1', 'Choose a colour for the button on the login page', 'Biscuit'), point('t3', 'Return the signed contract to the payment company', '')].filter((e) => !gone(e.id)),
      open: [point('t4', 'Enlarge the PayPal button for people on a phone', 'Nori'), point('t5', 'Write the part about the sale for the newsletter', 'Olive')].filter((e) => !gone(e.id)), done: [{ text: 'All prices are checked and correct', pal: 'Pixel' }, { text: 'Customers can pay with PayPal', pal: '' }], paused: [] } }), 1200);
  } else {
    out({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'WebSearch', input: { query: 'a demo, nothing is searched' } }] } });
    setTimeout(() => end({ total_cost_usd: 0, structured_output: { reason: 'One pal can do this by itself.', sources: [], candidates: [{ title: 'Loose ends finisher', approach: 'Reads what was done before and finishes the rest.', why: 'Small, clear tasks.', model: 'sonnet', effort: 'medium', brief: said.split('The job:\\n')[1] || said, instructions: 'You finish what others left open.' }] } }), 1500);
  }
} else if (!argv.includes('stream-json')) console.log('Demo pal');
else require('readline').createInterface({ input: process.stdin }).on('line', (l) => {
  const m = JSON.parse(l); if (m.type !== 'user') return;
  out({ type: 'system', subtype: 'init' }); out({ type: 'user', isReplay: true, message: { content: m.message.content } });
  end({ result: 'This is a demo, so I only pretend to work. 🐾', usage: {} });
});`, { mode: 0o755 });
const server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, PORT: port, PET_TOKEN: 'demo', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1', PALS_NO_UPDATE_CHECK: '1' } });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => server.kill());
server.on('exit', (code) => { rmSync(home, { recursive: true, force: true }); process.exit(code ?? 0); });
console.log(`\n📋 The summary demo (no Claude, nothing of yours is touched)\n\n   Open:  http://localhost:${port}/?t=demo\n   Then:  click the pointing hand → Summary\n   Stop:  Ctrl+C\n`);
