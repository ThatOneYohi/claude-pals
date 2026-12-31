// Try the workflow of a squad, without Claude and without your own pals: node test/demo-flow.mjs (or, for another world: node test/demo-flow.mjs 4804 robot)
// It starts the real app on its own port with a temporary data folder and a stand-in for Claude. Ctrl+C stops it and removes everything.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), port = process.argv[2] || 4804;   // (not PORT: in a pal's shell that is the port of your real app)
const home = mkdtempSync(path.join(os.tmpdir(), 'pals-demo-')), shop = path.join(home, 'booking'); mkdirSync(shop);
writeFileSync(path.join(home, 'state.json'), JSON.stringify({ version: 1, worlds: [process.argv[3] || 'yard'], save: { coins: 0, tasks: 9, xp: 40 }, groups: [], pets: [] }));
const step = (who, text, when, after, ok = false, added) => ({ who, text, when, after, ok, ...(added ? { added } : {}) });
const pal = (title, approach, why, model, effort, owns, brief) => ({ title, approach, why, model, effort, owns, brief, instructions: `You are good at this kind of work: ${title.toLowerCase()}. Keep it simple, and try it yourself before you say it works.` });
const plan = {
  reason: 'The page, the calendar and the e-mails are big parts of their own, each with its own files.',
  team: { name: 'Booking page', plan: 'Goal: customers book a time themselves.\n\nThe calendar answers GET /slots with the free times, and POST /bookings books one. The page and the e-mails only use those two.',
    steps: [step(1, 'Draw the booking page', 'you can click through it', [], true), step(2, 'Make the calendar', 'two people can\'t book the same time', [1]), step(3, 'Write the e-mail customers get', 'a test e-mail arrives', [1]), step(4, 'Try it like a customer', 'every way to book was tried', [2, 3]), step(1, 'Put it all together', 'a whole booking works, up to the e-mail', [4], true)],
    question: { text: 'How late may customers cancel?', quick: ['One day before', 'One hour before'] } },
  candidates: [pal('Frontend developer', 'Everything customers see: draws and builds the page, and puts it all together at the end', 'Sees the whole through the eyes of a customer', 'opus', 'high', ['web/'], 'Make the page where customers pick a time and book it.'),
    pal('Backend developer', 'The calendar behind the page: free times, booking and cancelling', 'One place that decides if a time is free', 'sonnet', 'medium', ['server/calendar/'], 'Make the calendar with the free times. A time can be booked once.'),
    pal('E-mail specialist', 'The e-mail customers get after a booking: its words, and that it arrives', 'Has its own files and its own test', 'sonnet', 'medium', ['server/mail/'], 'Send the customer an e-mail after booking, with the time in it.'),
    pal('QA', 'The quality: tries everything like a customer, and lists what is wrong', 'Did not write the code, so it sees more', 'sonnet', 'medium', ['test/booking/'], 'Try to book, change your mind and break it. Repair nothing, list what is wrong.')], sources: [] };
const checked = [...plan.team.steps.slice(0, 3), step(2, 'Let customers cancel', 'a cancelled time is free again', [2], false, true), step(4, 'Try it like a customer', 'every way to book was tried', [3, 4]), step(1, 'Put it all together', 'a whole booking works, up to the e-mail', [5], true)];
const bin = path.join(home, 'claude.cjs');
writeFileSync(bin, `#!${process.execPath}
const PLAN = ${JSON.stringify(plan)}, CHECKED = ${JSON.stringify(checked)};
const argv = process.argv, out = (o) => console.log(JSON.stringify({ session_id: 's' + process.pid, ...o })), text = (t) => out({ type: 'assistant', message: { content: [{ type: 'text', text: t }] } });
const tool = (name, input) => out({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 't' + Math.random(), name, input }] } });
if (argv.includes('--json-schema')) {
  const all = require('fs').readFileSync(0, 'utf8'), give = (o, ms) => setTimeout(() => out({ type: 'result', is_error: false, total_cost_usd: 0.04, structured_output: o }), ms);
  const wish = /<change>\\n([\\s\\S]*?)\\n<\\/change>/.exec(all)?.[1];
  if (wish && all.includes('The work below is going on')) {                     // while they work: one more step, before the last one if that did not start
    const steps = [...all.matchAll(/^\\d+\\. \\[who ([^\\]]*)\\] (.*) \\| done when (.*?) \\| after: (.*?) \\| ok: (\\w+) \\| (.*)$/gm)].map((m, i) => ({ was: i + 1, who: +m[1] || 1, text: m[2], when: m[3], after: m[4] === 'nothing' ? [] : m[4].split(',').map(Number), ok: m[5] === 'true', free: m[6] === 'NOT STARTED' })), last = steps.at(-1).free ? steps.pop() : null, n = steps.length + 1;
    give({ steps: [...steps, { was: 0, who: 2, text: wish.slice(0, 80), when: 'it is what you asked for', after: [1], ok: false }, ...(last ? [{ ...last, after: [...last.after, n] }] : [])].map(({ free, ...s }) => s), dropped: [], notes: ['Added a step for what you asked: ' + wish.slice(0, 60)] }, 3000);
  } else if (wish) {                                                                   // one more step, just before the last one
    const steps = [...all.matchAll(/^\\d+\\. \\[who (\\d)\\] (.*) \\| done when (.*?) \\| after: ([^|\\n]*)(.*)$/gm)].map((m) => ({ who: +m[1], text: m[2], when: m[3], after: m[4].trim() === 'nothing' ? [] : m[4].split(',').map(Number), ok: !!m[5] })), last = steps.pop(), n = steps.length + 1;
    give({ steps: [...steps, { who: 1, text: wish.slice(0, 80), when: 'it is what you asked for', after: [1], ok: false, added: true }, { ...last, after: [...last.after, n] }], notes: ['Added a step for what you asked.'] }, 2500);
  } else if (all.includes('# The steps')) give({ steps: CHECKED, notes: ['Nobody made cancelling, so I added a step for it.'] }, 2500);
  else if (all.includes('The job:')) { setTimeout(() => tool('WebSearch', { query: 'booking page best practice' }), 700); give(PLAN, 2500); }
  else give({ headline: 'The booking page is on its way.', needs: [], flow: [], pals: [], pass: [] }, 1500);
} else if (!argv.includes('stream-json')) console.log('Demo pal');
else {
  let busy = null;
  const work = (files, answer) => { let n = 0; clearInterval(busy); busy = setInterval(() => { if (n < files.length) return tool('Edit', { file_path: '/demo/' + files[n++] }); clearInterval(busy); text(answer); out({ type: 'result', is_error: false, num_turns: 1, usage: {}, modelUsage: { m: { inputTokens: 900, outputTokens: 1200, cacheReadInputTokens: 0, cacheCreationInputTokens: 0, costUSD: .04, contextWindow: 200000 } }, result: answer }); }, 1800); };
  require('readline').createInterface({ input: process.stdin }).on('line', (l) => {
    const m = JSON.parse(l); if (m.type === 'control_request') { clearInterval(busy); out({ type: 'control_response', response: { request_id: m.request_id } }); return out({ type: 'result', is_error: true, result: 'Stopped.' }); }
    if (m.type !== 'user') return; const said = JSON.stringify(m.message.content), now = /Your step now: \\d+\\. (.*?)\\\\nDone/.exec(said)?.[1] || '', done = '\\n\\nSTEP DONE';
    out({ type: 'system', subtype: 'init' }); out({ type: 'user', isReplay: true, message: { content: m.message.content } });
    if (/^Draw/.test(now)) work(['web/page.html', 'web/style.css'], 'The drawing is ready: pick a day, pick a time, fill in your name. You find it in web/page.html.' + done);
    else if (/^Make the cal/.test(now)) work(['server/calendar/slots.js', 'server/calendar/book.js'], 'The calendar works. I booked the same time twice, and the second one was refused.' + done);
    else if (/^Write/.test(now)) work(['server/mail/text.md'], 'Which name should be under the e-mail? I can\\'t find the name of the shop anywhere.');
    else if (/^Let/.test(now)) work(['server/calendar/cancel.js'], 'Customers can cancel, and the time is free again.' + done);
    else if (/^Try/.test(now)) work(['test/booking/list.md'], 'I tried 12 ways to book. One is wrong: with an empty name you can still book.\\n\\nNOT GOOD YET\\nSTEP DONE');
    else if (/^Look once/.test(now)) work(['test/booking/list.md'], 'The empty name is refused now. All 12 ways work, so try it yourself: open web/page.html.' + done);
    else if (/^Put/.test(now)) work(['web/page.html', 'web/book.js', 'web/try.md'], 'I fixed the empty name that QA found. Then I booked a time from start to end, and the e-mail came in. Try it yourself: open web/page.html.' + done);
    else if (/About your step|where you stopped|Your step now/.test(said)) work(['notes.md', 'web/page.html'], 'Done, I worked that in and tried it.' + done);
    else if (/also/i.test(said) && !/Your step now/.test(said)) work(['notes.md'], 'Good idea. That is more than my own step, so I put it in the workflow.\\nPLAN CHANGE: ' + String(m.message.content).split('\\n').find((l) => /also/i.test(l)).slice(0, 100));
    else work(['notes.md'], 'This is a demo, so I only pretend to work. 🐾');
  }).on('close', () => process.exit(0));
}`, { mode: 0o755 });
const server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, PORT: port, PET_TOKEN: 'demo', PET_CWD: shop, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1', PALS_NO_UPDATE_CHECK: '1' } });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => server.kill());
server.on('exit', (code) => { rmSync(home, { recursive: true, force: true }); process.exit(code ?? 0); });
const url = `http://localhost:${port}`;                                          // the plan is ready when you arrive
for (let i = 0; i < 100; i++) { try { await fetch(`${url}/api/manager`, { method: 'POST', headers: { 'x-pet-token': 'demo' }, body: JSON.stringify({ task: 'Make a page where customers can book a time with us, change their mind, and get an e-mail.' }) }); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
console.log(`\n➡️ The workflow demo (the real app, no Claude, nothing of yours is touched)\n\n   Open:  ${url}/?t=demo\n   Then:  click the pointing hand, and "See who I found"\n   Stop:  Ctrl+C\n`);
