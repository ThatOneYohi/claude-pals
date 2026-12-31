// The workflow of a squad: who does what, and who waits for whom. In the manager's plan before you hire, and in the panel of the group while it runs.
// flow.mjs on the server has the rules. This only draws the steps.
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const keyed = (n, key) => { n.dataset.k = key; return n; };

// What can happen at the same time goes in the same stage: [[step, …], …]
export function stages(steps) {
  const at = new Map(), level = (s) => { if (!at.has(s.id)) at.set(s.id, s.after.length ? 1 + Math.max(...s.after.map((id) => level(steps.find((x) => x.id === id)))) : 0); return at.get(s.id); }, out = [];
  for (const s of steps) (out[level(s)] ??= []).push(s);
  return out;
}
const isReady = (steps, s) => s.after.every((id) => steps.find((x) => x.id === id)?.state === 'done');
export function mark(steps, s, name) {
  if (s.state !== 'later') return { doing: '⏳ Working', you: '🙋 You', stopped: '✋ Stopped', done: '✅ Done' }[s.state];
  const wait = [...new Set(s.after.map((id) => steps.find((x) => x.id === id)).filter((x) => x && x.state !== 'done' && x.who !== s.who).map((x) => name(x.who)))];
  return wait.length ? `💤 After ${wait.join(' and ')}` : isReady(steps, s) ? '💤 Next' : '💤 Later';
}
const TAG = { check: '🔎 Added by the check', you: '💬 From you', later: '✍️ Added later' };

// name(who), face(who): how a pal looks · open(who): you click its face · tick(step, on): "Wait for my OK after this", on what is not done · live: it runs, so say how each step is
export function stepBox(steps, s, { name, face, open, tick, live }) {
  const look = keyed(el('button', { type: 'button', className: 'fl-face', title: `About ${name(s.who)}`, ariaLabel: `About ${name(s.who)}`, onclick: () => open(s.who) }, face(s.who)), `face ${s.id}`);
  const ok = tick && ['later', 'doing'].includes(s.state) && keyed(el('input', { type: 'checkbox', checked: s.ok, onchange: () => tick(s, ok.checked) }), `ok ${s.id}`);
  return el('div', { className: `fl-step ${s.state}` }, look, el('div', {}, el('b', { textContent: s.text }), el('small', { textContent: `${name(s.who)} · done when ${s.when}` }), s.by && el('span', { className: 'fl-tag', textContent: TAG[s.by] })),
    live && el('span', { className: 'fl-mark', textContent: mark(steps, s, name) }), ok && el('label', { className: 'fl-ok' }, ok, 'Wait for my OK after this'));
}
export function flowList(steps, how) {
  const all = stages(steps);
  return el('div', { className: 'fl' }, ...all.map((list, i) => {
    const title = all.length === 1 ? 'All at the same time' : i === 0 ? 'First' : i === all.length - 1 ? 'Last' : 'Then', together = new Set(list.map((s) => s.who)).size > 1 && all.length > 1;
    const h = el('h5', { textContent: together ? `${title}, at the same time` : title }); h.dataset.n = i + 1;
    return el('section', { className: `fl-stage ${list.every((s) => s.state === 'done') ? 'done' : list.some((s) => !['later', 'done'].includes(s.state)) ? 'on' : ''}` }, h, ...list.map((s) => stepBox(steps, s, how)));
  }));
}
// What the page says under a pal that has nothing to do right now because of the workflow ('' when there is nothing to say)
export function waitLine(g, p, name) {
  const steps = g?.flow?.steps, mine = steps?.filter((s) => s.who === p.id && s.state !== 'done') || [], s = mine.find((x) => x.state !== 'later') || mine[0];
  return !s || p.busy ? '' : s.state === 'you' ? '🙋 Needs you' : s.state === 'stopped' ? '✋ Stopped' : mark(steps, s, name);
}
