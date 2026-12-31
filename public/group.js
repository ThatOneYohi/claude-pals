// How a group is doing, in the manager's panel (manager.js opens it when you click the group's name; group.mjs and the server write the words).
// Clicking never costs more than the first report: after that it shows the last one, until you ask for an update.
import { flowList, waitLine } from './flow.js';
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const btn = (className, textContent, onclick, more = {}) => el('button', { type: 'button', className, textContent, onclick, ...more });
const keyed = (n, key) => { n.dataset.k = key; return n; };                     // so the focus finds its way back after a redraw
const MARK = { done: ['✅', 'Done'], doing: ['⏳', 'Being done'], waiting: ['✋', 'Waits for another pal'], you: ['🙋', 'Waits for you'], later: ['○', 'Later'] };

// What a pal is doing right now, from what the page knows: always true, also when the report is old
export const liveLine = (p, wait) => (wait && !p.asks.length && !p.resting && !p.busy ? wait.replace(/^(\S+) (.)/, (_, icon, c) => `${icon} ${p.name}: ${c.toLowerCase()}`).replace(': after ', ': waits for ') : p.asks.length ? `🙋 ${p.name} needs your OK` : p.resting ? `😴 ${p.name} is paused` : p.busy ? `🟢 ${p.name} works` : `💤 ${p.name} is free`);

// g: the group as the server tells it · crew: its pals · my: { drafts: Map(need id -> your own words) } · act: what you can do · face(p): its head
export function groupView(g, crew, my, act, face) {
  const r = g.report, named = (id) => crew.find((p) => p.id === id), busy = !!g.steps, nameOf = (id) => named(id)?.name || g.flow?.names[id] || 'A pal that left';
  const part = (cls, title, ...kids) => el('section', { className: `mg-part ${cls}` }, el('h4', { textContent: title }), ...kids);
  const live = el('div', { className: 'gr-live' }, ...crew.map((p) => keyed(btn('chip', liveLine(p, waitLine(g, p, nameOf)), () => act.pal(p), { title: `Read the Log of ${p.name}` }), `pal ${p.id}`)));
  const head = [live, busy && el('ul', { className: 'mg-steps', role: 'status' }, ...(g.steps.length ? g.steps : ['🗂️ One moment']).map((t) => el('li', { textContent: t })))];
  if (!r && !g.flow) return [...head, !busy && el('div', { className: 'mg-foot' }, keyed(btn('go', '🔄 Write a report', act.update), 'update'))].filter(Boolean);

  const need = (e) => {
    const p = named(e.palId), draft = my.drafts.get(e.id), box = el('div', { className: 'gr-need' }, el('p', { textContent: e.text }), e.said && el('div', { className: 'fl-said', tabIndex: 0, textContent: e.said }));
    const say = e.say || ((text, b) => act.answer(e, text, b));                // (a step of the workflow does something else with it)
    if (e.answer) box.append(el('small', { textContent: `✅ You said: ${e.answer}` }));
    else if (e.left) box.append(el('div', {}, keyed(btn('chip', '⏭️ Go on without it', (ev) => act.step(e.step, 'good', '', ev.currentTarget)), `skip ${e.id}`)));
    else if (!p) box.append(el('small', { textContent: 'This pal is not in the group any more.' }));
    else if (draft === undefined && e.quick.length) { const own = keyed(btn('chip', e.first || '💬 Something else', () => act.write(e)), `own ${e.id}`); box.append(el('div', {}, e.first && own, ...e.quick.map((q) => keyed(btn('chip', q, (ev) => (e.quickly ? e.quickly(ev.currentTarget) : say(q, ev.currentTarget)), { title: e.quickly ? '' : `Send this to ${p.name}` }), `quick ${e.id} ${q}`)), !e.first && own)); }
    else {
      const text = keyed(el('textarea', { rows: 2, maxLength: 15000, value: draft ?? '', placeholder: `Answer ${p.name}, or ask something back…`, ariaLabel: `Your answer to ${p.name}: ${e.text}`, oninput: () => { my.drafts.set(e.id, text.value); } }), `text ${e.id}`);
      const send = keyed(btn('chip on', `Send to ${p.name}`, () => say(text.value, send)), `send ${e.id}`);
      text.onkeydown = (ev) => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && !act.touch()) { ev.preventDefault(); send.click(); } };
      box.append(text, el('div', {}, send, e.quick.length > 0 && keyed(btn('chip', 'Cancel', () => act.cancel(e)), `cancel ${e.id}`)));
    }
    return box;
  };
  if (g.flow) {
    const { steps } = g.flow, left = steps.filter((s) => s.state !== 'done').length;
    const asks = steps.filter((s) => s.state === 'you' || s.state === 'stopped').map((s) => {
      const name = nameOf(s.who), e = { id: `step ${s.id}`, palId: s.who, step: s, said: s.said?.replace(/[*`]{1,3}/g, ''), say: (text, b) => act.step(s, 'again', text, b, `step ${s.id}`) };
      if (s.why === 'left' && s.state === 'you') return { ...e, left: true, quick: [], text: `${name} is not in this group any more. Its step was: ${s.text}` };
      if (s.state === 'stopped') return { ...e, text: `${name} stopped before this was done: ${s.text}`, quick: ['▶️ Go on'], quickly: (b) => act.step(s, 'go', '', b) };
      return { ...e, text: s.why === 'ok' ? (s.check ? `${name} looked at the fixes, and they are good. Do you like the result?` : `Look at what ${name} made: ${s.text}. Is it good?`) : `${name} needs something for: ${s.text}`, quick: [s.why === 'ok' ? '👍 It is good' : '✅ It is done, go on'], ...(s.why === 'ok' ? {} : { first: '💬 Answer' }), quickly: (b) => act.step(s, 'good', '', b) };
    });
    const text = my.drafts.has('change') && keyed(el('textarea', { rows: 2, maxLength: 2000, value: my.drafts.get('change'), placeholder: 'For example: make it work in two languages', ariaLabel: 'What should change', oninput: () => { my.drafts.set('change', text.value); } }), 'text change');
    const send = text && keyed(btn('chip on', 'Work it in', () => act.change(text.value, send)), 'send change'), change = text && el('div', { className: 'gr-need' }, text, el('div', {}, send, keyed(btn('chip', 'Cancel', () => act.cancel({ id: 'change' })), 'cancel change')), el('small', { textContent: 'It goes into the steps by itself. What is done stays done.' }));
    if (text) text.onkeydown = (ev) => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && !act.touch()) { ev.preventDefault(); send.click(); } };
    return [...head, el('p', { className: 'mg-headline', textContent: left ? `${steps.length - left} of ${steps.length} steps done.` : '🎉 All steps are done.' }),
      g.flow.wishes.length ? el('ul', { className: 'mg-steps', role: 'status' }, el('li', { textContent: `✍️ Working in: ${g.flow.wishes.at(-1)}` })) : g.flow.notes.length > 0 && el('ul', { className: 'fl-checks fl-notes' }, ...g.flow.notes.map((t) => el('li', { textContent: t.startsWith('😖') ? t : `🔧 ${t}` }))),
      asks.length || r?.needs.some((e) => !e.answer) ? part('needs', '🙋 You next', ...asks.map(need), ...(r?.needs || []).filter((e) => !e.answer).map(need)) : el('p', { className: 'mg-calm', textContent: left ? '😌 Nothing needs you right now. Who is next starts by itself.' : '😌 Nothing needs you.' }),
      part('', '➡️ The workflow', flowList(steps, { name: nameOf, face: (id) => (named(id) ? face(named(id)) : el('div', { className: 'gr-face' })), open: (id) => named(id) && act.card(named(id)), live: true, tick: act.tick })),
      part('', '🐾 Who does it', el('div', { className: 'fl-crew' }, ...crew.map((p) => keyed(btn('', '', () => act.card(p)), `card ${p.id}`)).map((b, i) => { const p = crew[i]; b.append(face(p), el('div', {}, el('b', { textContent: p.role ? `${p.role} · ${p.name}` : p.name }), el('small', { textContent: g.flow.duties[p.id] || '' })), el('span', { className: 'fl-more', textContent: 'View ›' })); return b; }))),
      r && part('', '💬 What they said last', el('p', { textContent: r.headline }), ...r.pals.map((e) => { const p = named(e.palId); return p && el('div', { className: 'gr-who' }, face(p), el('div', {}, el('b', { textContent: p.name }), el('p', { textContent: e.doing }))); })),
      change ? el('div', { className: 'mg-foot gr-foot' }, part('fl-wish', '💬 What should change?', change)) : el('div', { className: 'mg-foot gr-foot' }, !left && keyed(btn('go', '🗂️ Put the workflow away', (ev) => act.clear(ev.currentTarget)), 'clear'), keyed(btn('chip', '💬 Change something', () => act.write({ id: 'change' })), 'own change'),
        keyed(btn('chip', '📣 Write to all', act.all), 'all'), left > 0 && keyed(btn('chip', '🔄 Update', act.update, { disabled: busy, title: 'Asks the pals that are working how it is going, and writes a short report' }), 'update'))].filter(Boolean);
  }
  const pass = (e) => {
    const from = named(e.from), to = named(e.to); if (!from || !to) return false;
    return el('li', { className: 'gr-pass' }, el('b', { textContent: '🤝' }), el('span', { textContent: e.done ? `${to.name} got this from ${from.name}: ${e.what}` : `${to.name} can go on. ${from.name} finished: ${e.what}` }),
      !e.done && keyed(btn('chip', 'Pass it on', (ev) => act.pass(e, ev.currentTarget), { title: `Gives ${to.name} what ${from.name} said about it` }), `pass ${e.id}`));
  };
  const auto = keyed(el('input', { type: 'checkbox', checked: !!g.auto, onchange: () => act.auto(auto.checked) }), 'auto');
  const waits = r.needs.length ? part('needs', '🙋 You next', ...r.needs.map(need)) : el('p', { className: 'mg-calm', textContent: '😌 Nothing needs you right now.' });
  const time = new Date(r.at).toLocaleString([], { ...(new Date(r.at).toDateString() === new Date().toDateString() ? {} : { weekday: 'short' }), hour: '2-digit', minute: '2-digit' });
  return [...head, el('p', { className: 'mg-headline', textContent: r.headline }), waits,
    (r.flow.length > 0 || r.pass.length > 0) && part('', '➡️ Flow of work', el('ul', { className: 'gr-flow' }, ...r.flow.map((e) => el('li', {}, el('b', { textContent: MARK[e.state][0], title: MARK[e.state][1], ariaLabel: MARK[e.state][1], role: 'img' }), el('span', { textContent: e.text }))), ...r.pass.map(pass))),
    part('', '🐾 Who does what', ...r.pals.map((e) => { const p = named(e.palId); return p && el('div', { className: 'gr-who' }, face(p), el('div', {}, el('b', { textContent: p.name }), el('p', { textContent: e.doing }), e.next && el('p', {}, el('em', { textContent: 'Next: ' }), e.next))); })),
    el('label', { className: 'gr-auto' }, auto, el('span', {}, el('b', { textContent: '🤝 Pass on finished work by itself' }), el('small', { textContent: 'After an update, a pal that waits for a finished one gets the result, without asking you.' }))),
    r.plain && el('small', { textContent: 'A simple list this time: I could not reach Claude to write it out.' }),
    el('div', { className: 'mg-foot gr-foot' }, keyed(btn('go', '🔄 Update', act.update, { disabled: busy, title: 'Asks the pals that are working, and writes a new report' }), 'update'),
      keyed(btn('chip', '📣 Write to all', act.all), 'all'), keyed(btn('chip', 'Ask everyone', act.everyone, { disabled: busy, title: 'Also wakes the pals that are finished. That uses more tokens' }), 'everyone'),
      el('small', { textContent: `Report from ${time} · ${g.news ? `${g.news} ${g.news === 1 ? 'task' : 'tasks'} finished since` : 'nothing finished since'}` }))].filter(Boolean);
}
