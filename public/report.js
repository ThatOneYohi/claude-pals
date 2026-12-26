// What the manager tells about the day, in its panel (manager.js opens it, report.mjs writes the words). What needs you comes first.
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// again(): ask for a newer one · pal(name): show the pal a line is about
export function reportView(r, { again, pal }) {
  if (!r || r.phase === 'busy') return [el('ul', { className: 'mg-steps', role: 'status' }, el('li', { textContent: '📝 Asking everyone how it went…' }))];
  if (r.phase === 'empty') return [el('p', { textContent: 'Nothing to tell yet: no pal has done any work. Give one a task and ask me again! 🐾' })];
  const part = (cls, title, items) => items.length > 0 && el('section', { className: `mg-part ${cls}` }, el('h4', { textContent: title }),
    el('ul', {}, ...items.map((e) => el('li', {}, el('span', { textContent: e.text }), e.pal && el('button', { type: 'button', className: 'chip', textContent: e.pal, title: `Read the Log of ${e.pal}`, onclick: () => pal(e.pal) })))));
  const time = new Date(r.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return [el('p', { className: 'mg-headline', textContent: r.headline }),
    part('needs', '🙋 Needs you', r.needsYou) || el('p', { className: 'mg-calm', textContent: '😌 Nothing needs you right now.' }),
    part('done', '✅ Done', r.done), part('going', '⏳ Still going', r.open), part('resting', `😴 Paused by your usage limit${r.until ? `, goes on ${r.until}` : ''}`, r.paused || []),
    r.plain && el('small', { textContent: 'A simple list this time: I could not reach Claude to write it out.' }),
    el('div', { className: 'mg-foot' }, el('small', { textContent: `${time} · ${plural(r.tasks, 'finished task')} · ${plural(r.pals, 'pal')}` }), el('button', { type: 'button', className: 'chip', textContent: '🔄 Ask again', onclick: again }))].filter(Boolean);
}
