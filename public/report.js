// What the manager tells about the day, in its panel (manager.js opens it, report.mjs writes the words). What needs you comes first.
// What waits for you and what is still going is your own list: you tick items, write notes on them and hand over what no pal is on (todos.mjs keeps it).
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const btn = (className, textContent, onclick, more = {}) => el('button', { type: 'button', className, textContent, onclick, ...more });
const keyed = (n, key) => { n.dataset.k = key; return n; };                     // so the focus finds its way back after a redraw
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const MAX_NOTE = 2000;

const midnight = () => new Date().setHours(0, 0, 0, 0);
export const onList = (todos) => todos.filter((t) => !t.done || t.done >= midnight());   // (what you ticked before today is folded away)
export const loose = (t) => !t.done && !t.pal;                                  // open, and no pal of now is on it
// What you picked to hand over, one group per folder: a pal works in one folder
export function toHand(todos, picked) {
  const groups = new Map();
  for (const t of todos) if (loose(t) && picked.has(t.id)) groups.set(t.folder || '', [...(groups.get(t.folder || '') || []), t.id]);
  return [...groups].map(([folder, ids]) => ({ folder, ids }));
}

// my: what you are doing in the list right now: { drafts: Map(id -> { text, was }), picked: Set, fresh: Set of what was just ticked, from: the progress before, old: is the fold open }
function item(t, my, act) {
  const d = my.drafts.get(t.id), box = keyed(el('input', { type: 'checkbox', checked: !!t.done, onchange: () => act.tick(t, box) }), `tick ${t.id}`);
  const li = el('li', { className: `todo${t.done ? ' ticked' : ''}${my.fresh.has(t.id) ? ' fresh' : ''}` }, el('label', {}, box, el('i', { className: 'tickbox' }), el('span', { textContent: t.text })));
  const more = el('div', { className: 'todo-more' }, t.pal ? keyed(btn('chip', t.pal, () => act.pal(t.pal, t), { title: t.note ? `Read the Log of ${t.pal}, with your note in the message box` : `Read the Log of ${t.pal}` }), `pal ${t.id}`) : t.was && el('small', { textContent: `👋 ${t.was} left` }),
    !d && !t.note && keyed(btn('chip', '📝 Note', () => act.edit(t), { ariaLabel: `Add a note to: ${t.text}` }), `note ${t.id}`),
    loose(t) && keyed(btn(`chip${my.picked.has(t.id) ? ' on' : ''}`, my.picked.has(t.id) ? '✓ Hand over' : '👉 Hand over', () => act.pick(t), { ariaPressed: String(my.picked.has(t.id)), title: 'No pal is on this one. Pick it to find a pal for it', ariaLabel: `Hand over: ${t.text}` }), `pick ${t.id}`));
  if (d) {
    const text = keyed(el('textarea', { rows: 3, maxLength: MAX_NOTE, value: d.text, placeholder: 'How is it going? What did you find out?', ariaLabel: `Note on: ${t.text}`, oninput: () => { d.text = text.value; },
      onkeydown: (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); act.save(t); } } }), `text ${t.id}`);
    li.append(el('div', { className: 'todo-edit' }, !d.saving && (d.theirs || d.was !== t.note) && el('small', { className: 'todo-theirs', textContent: t.note ? `Changed on another page: ${t.note}` : 'This note was cleared on another page.' }), text,
      el('div', {}, keyed(btn('chip on', '💾 Save', () => act.save(t)), `save ${t.id}`), keyed(btn('chip', 'Cancel', () => act.cancel(t)), `cancel ${t.id}`))));
  } else if (t.note) li.append(keyed(btn('todo-note', t.note, () => act.edit(t), { title: 'Change this note' }), `note ${t.id}`));
  if (more.childNodes.length) li.append(more);
  return li;
}

// again(): ask for a newer one · pal(name): show the pal a line is about · act: what you can do with an item
export function reportView(r, todos, my, act) {
  const now = onList(todos), old = todos.filter((t) => !now.includes(t)), done = now.filter((t) => t.done).length, busy = !r || r.phase === 'busy';
  const part = (cls, title, items) => items?.length > 0 && el('section', { className: `mg-part ${cls}` }, el('h4', { textContent: title }),
    el('ul', {}, ...items.map((e) => el('li', {}, el('span', { textContent: e.text }), e.pal && btn('chip', e.pal, () => act.pal(e.pal), { title: `Read the Log of ${e.pal}` })))));
  const list = (cls, title, items) => items.length > 0 && el('section', { className: `mg-part ${cls}` }, el('h4', { textContent: title }), el('ul', {}, ...items.map((t) => item(t, my, act))));
  const bar = now.length > 0 && el('div', { className: `todo-bar${done === now.length ? ' all' : ''}` }, el('i', {}, el('b')), el('span', { textContent: done === now.length ? `🎉 All ${now.length} done!` : `${done} of ${now.length} done` }));
  if (bar) { bar.style.setProperty('--from', my.from ?? done / now.length); bar.style.setProperty('--to', done / now.length); }
  const hands = toHand(todos, my.picked), fold = old.length > 0 && el('details', { className: 'todo-old', open: my.old, ontoggle: () => { my.old = fold.open; } }, keyed(el('summary', { textContent: `Ticked earlier (${old.length})` }), 'old'), el('ul', {}, ...old.map((t) => item(t, my, act))), el('small', { textContent: 'These go away 30 days after you ticked them.' }));
  const needs = now.filter((t) => t.kind === 'need'), time = r?.at && new Date(r.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return [busy && el('ul', { className: 'mg-steps', role: 'status' }, el('li', { textContent: '📝 Asking everyone how it went…' })),
    r?.phase === 'empty' && el('p', { textContent: todos.length ? 'No news today. This is still on your list.' : 'Nothing to tell yet: no pal has done any work. Give one a task and ask me again! 🐾' }),
    r?.headline && el('p', { className: 'mg-headline', textContent: r.headline }), bar,
    list('needs', '🙋 Needs you', needs) || (r?.phase === 'ready' && el('p', { className: 'mg-calm', textContent: '😌 Nothing needs you right now.' })),
    list('going', '⏳ Still going', now.filter((t) => t.kind !== 'need')), part('done', '✅ Done', r?.done), part('resting', `😴 Paused by your usage limit${r?.until ? `, goes on ${r.until}` : ''}`, r?.paused), fold,
    r?.plain && el('small', { textContent: 'A simple list this time: I could not reach Claude to write it out.' }),
    r?.phase === 'ready' && el('div', { className: 'mg-foot' }, el('small', { textContent: `${time} · ${plural(r.tasks, 'finished task')} · ${plural(r.pals, 'pal')}` }), keyed(btn('chip', '🔄 Ask again', act.again), 'again')),
    hands.length > 0 && el('div', { className: 'todo-hand', role: 'status' }, el('div', {}, ...hands.map((h) => keyed(btn(hands.length > 1 ? 'chip on' : 'go', `👉 ${hands.length > 1 ? `${plural(h.ids.length, 'task')} in ${h.folder.split('/').pop() || 'any folder'}` : `Find a pal for ${plural(h.ids.length, 'task')}`}`, () => act.hand(h.ids), { title: h.folder }), `hand ${h.folder}`))),
      el('small', { textContent: `${hands.length > 1 ? 'A pal works in one folder: find one for each. ' : ''}You see the job first. Nothing starts yet.` }))].filter(Boolean);
}
