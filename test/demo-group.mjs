// Try how a group reports and passes on work, without Claude and without your own pals: node test/demo-group.mjs
// It starts the real app on its own port with a temporary data folder and a stand-in for Claude. Ctrl+C stops it and removes everything.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), port = process.argv[2] || 4803;   // (not PORT: in a pal's shell that is the port of your real app)
const home = mkdtempSync(path.join(os.tmpdir(), 'pals-demo-')), shop = path.join(home, 'booking'); mkdirSync(shop);
const now = Date.now(), pal = (id, name, role, palette, ask, answer) => ({ id, name, role, palette, group: 'g1', cwd: shop, created: now, lastActive: now, log: [{ kind: 'you', text: ask }, ...(answer ? [{ kind: 'pet', text: answer }] : [])] });
writeFileSync(path.join(home, 'state.json'), JSON.stringify({ version: 1, worlds: ['yard'], save: { coins: 120, tasks: 9, xp: 40 }, groups: [{ id: 'g1', name: 'Booking product', color: '#5aa7ff' }],
  pets: [pal('p1', 'Pip', 'Booking form', 8, 'Make a form where customers book a time'), pal('p2', 'Mo', 'Calendar', 3, 'Make the calendar with the free times', 'The calendar is finished. It shows the free times and blocks double bookings.'),
    pal('p3', 'Zed', 'Confirmation e-mails', 2, 'Write the e-mail customers get after booking', 'The text of the e-mail is ready. I stopped there, because I need the calendar from Mo to put the booked time in.')] }));
const bin = path.join(home, 'claude.cjs');
writeFileSync(bin, `#!${process.execPath}
const argv = process.argv, out = (o) => console.log(JSON.stringify({ session_id: 's' + process.pid, ...o })), text = (t) => out({ type: 'assistant', message: { content: [{ type: 'text', text: t }] } });
const read = () => require('fs').readFileSync(0, 'utf8');
if (argv.includes('--json-schema')) {
  const part = (n) => read.all.split('\\n## ').find((x) => x.startsWith(n)) || ''; read.all = read();
  const pip = part('Pip'), zed = part('Zed'), pipDone = /form is ready/.test(pip), zedDone = /e-mails are ready/.test(zed), zedWorks = /STATE: WORKING/.test(zed), asks = /cancel a booking/.test(pip) && !/About /.test(pip) && !pipDone;
  setTimeout(() => out({ type: 'result', is_error: false, structured_output: {
    headline: pipDone && zedDone ? 'Customers can book and get an e-mail. It only waits for your OK.' : asks ? 'The calendar works. The form waits for an answer from you.' : 'The calendar works, and the rest is on its way.',
    needs: asks ? [{ pal: 'Pip', text: 'May customers cancel a booking themselves?', quick: ['Yes', 'No'] }] : pipDone && zedDone ? [{ pal: 'Pip', text: 'Try the booking page, and say if it is good.', quick: ['It is good'] }] : [],
    flow: [{ text: 'Mo made the calendar', state: 'done' }, { text: zedDone ? 'Zed made the e-mails' : 'Zed puts the booked time in the e-mails', state: zedDone ? 'done' : zedWorks ? 'doing' : 'waiting' }, { text: pipDone ? 'Pip made the form' : 'Pip finishes the form', state: pipDone ? 'done' : asks ? 'you' : 'doing' }, { text: 'You try it and say if it is good', state: pipDone && zedDone ? 'you' : 'later' }],
    pals: [{ pal: 'Pip', doing: pipDone ? 'Finished the booking form.' : 'Building the booking form.', next: asks ? 'Needs your answer, then tries a whole booking.' : pipDone ? 'Waits for your OK.' : 'Try a whole booking.' }, { pal: 'Mo', doing: 'Finished the calendar. It blocks double bookings.', next: 'Free for new work.' }, { pal: 'Zed', doing: zedDone ? 'Finished the e-mails.' : 'Writing the e-mails customers get.', next: zedDone ? 'Free for new work.' : zedWorks ? 'Send a test e-mail.' : 'Go on with what Mo made.' }],
    pass: zedDone || zedWorks ? [] : [{ from: 'Mo', to: 'Zed', what: 'the calendar' }] } }), 1500);
} else if (!argv.includes('stream-json')) console.log('Demo pal');
else {
  let n = 0, end = null; const steps = ['form.html', 'booking.js', 'style.css'];
  const finish = (t, ms) => { clearTimeout(end); end = setTimeout(() => { end = null; read.form = false; text(t); out({ type: 'result', is_error: false, num_turns: 1, usage: {}, result: t }); }, ms); };
  const work = () => { const id = 't' + n; out({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name: 'Edit', input: { file_path: '/demo/' + steps[n++ % 3] } }] } }); setTimeout(() => out({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content: 'ok' }] } }), 2500); };
  require('readline').createInterface({ input: process.stdin }).on('line', (l) => {
    const m = JSON.parse(l); if (m.type === 'control_request') { out({ type: 'control_response', response: { request_id: m.request_id } }); out({ type: 'result', is_error: true, result: 'Stopped.' }); return; }
    if (m.type !== 'user') return; const said = JSON.stringify(m.message.content);
    out({ type: 'system', subtype: 'init' }); 
    setTimeout(() => {
      out({ type: 'user', isReplay: true, message: { content: m.message.content } });
      if (/how your group is doing/.test(said)) { if (read.form) text('I am building the booking form. I need to know if customers may cancel a booking themselves. After that I try a whole booking.'); else if (end) text('I am putting the booked time in the e-mails. After that I send a test e-mail.'); else finish('What I said last is still true.', 300); }
      else if (/pass on finished work/.test(said)) { text('Got it, now I can go on!'); work(); finish('The e-mails are ready, with the booked time in them.', 12000); }
      else if (/START-FORM/.test(said)) { read.form = true; text('I am building the form. May customers cancel a booking themselves?'); work(); setInterval(work, 6000).unref(); }
      else if (/May customers cancel/.test(said)) { text('Thanks, I will build it like that.'); finish('The booking form is ready, and I tried a whole booking.', 9000); }
      else finish('This is a demo, so I only pretend to work. 🐾', 1500);
    }, 700);
  }).on('close', () => process.exit(0));
}`, { mode: 0o755 });
const server = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, PORT: port, PET_TOKEN: 'demo', PET_CWD: home, PALS_HOME: home, CLAUDE_BIN: bin, PALS_NOTIFY_DRYRUN: '1', PALS_NO_UPDATE_CHECK: '1' } });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => server.kill());
server.on('exit', (code) => { rmSync(home, { recursive: true, force: true }); process.exit(code ?? 0); });
const url = `http://localhost:${port}`;                                          // Pip is at work when you arrive
for (let i = 0; i < 100; i++) { try { await fetch(`${url}/api/task`, { method: 'POST', headers: { 'x-pet-token': 'demo' }, body: JSON.stringify({ petId: 'p1', prompt: 'START-FORM: make the booking form' }) }); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
console.log(`\n🗂️ The group demo (the real app, no Claude, nothing of yours is touched)\n\n   Open:  ${url}/?t=demo\n   Then:  click the sign "Booking product" above the pals\n   Stop:  Ctrl+C\n`);
