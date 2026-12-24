// C: no menus. Bring a pal somewhere (its house, the beach, the gate), or give it something from the toy box.
const O = 'stroke="#23202e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"', svg = (x) => `<svg viewBox="0 0 100 86" aria-hidden="true">${x}</svg>`;
const ART = {
  yard: svg(`<g ${O}><path d="M4 80 Q50 40 96 80 Z" fill="#86d65a"/><path d="M50 58 V34" stroke-width="7"/><circle cx="50" cy="25" r="19" fill="#63b957"/><circle cx="80" cy="16" r="10" fill="#ffd94f"/></g><path d="M22 74 v-6 M76 74 v-7" stroke="#ff7eb0" stroke-width="6" stroke-linecap="round"/>`),
  beach: svg(`<g ${O}><path d="M2 80 Q30 58 98 70 V80 Z" fill="#ffe2a0"/><path d="M52 72 L44 22" fill="none"/><path d="M8 34 Q18 4 46 8 Q74 10 82 26 Q70 22 60 28 Q48 20 36 31 Q22 24 8 34 Z" fill="#ff7a6b"/><path d="M36 31 Q34 14 46 8 Q56 14 60 28" fill="#fff"/><circle cx="84" cy="66" r="8" fill="#5cc4ff"/></g>`),
  shop: svg(`<g ${O}><rect x="14" y="36" width="72" height="44" rx="3" fill="#ffe9c9"/><path d="M10 20 H90 L96 40 H4 Z" fill="#ff5fa2"/><path d="M28 20 L25 40 H42 L43 20 Z M58 20 L59 40 H76 L73 20 Z" fill="#fff"/><path d="M50 52 q0 -5 4 -5 M50 52 L30 64 H70 Z" fill="none"/><path d="M36 64 h28 v12 h-28 Z" fill="#b98be8"/></g>`),
  computer: svg(`<g ${O}><rect x="12" y="12" width="76" height="50" rx="7" fill="#4a4060"/><rect x="20" y="19" width="60" height="36" rx="3" fill="#22303c"/><path d="M42 62 h16 l4 14 H38 Z" fill="#d8c4b4"/><path d="M28 78 h44"/></g><path d="M28 29 l8 7 l-8 7 M42 45 h14" fill="none" stroke="#7dffb0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`),
  group: svg(`<g ${O}><path d="M18 46 H82 L98 80 H2 Z" fill="#5aa7ff"/><path d="M34 46 L26 80 M66 46 L74 80 M10 62 H90" stroke="#fff" stroke-width="4"/><path d="M18 46 H82 L98 80 H2 Z" fill="none"/><path d="M34 40 q16 -30 32 0" fill="none" stroke-width="4"/><rect x="28" y="38" width="44" height="24" rx="5" fill="#e0a45c"/><path d="M28 48 H72"/></g>`),
  gate: svg(`<g ${O}><path d="M8 80 V22 M92 80 V22" stroke-width="10"/><path d="M8 24 Q50 -2 92 24" fill="none" stroke-width="8"/><path d="M8 24 Q50 -2 92 24" fill="none" stroke="#fff4e2" stroke-width="3"/><path d="M14 36 L42 28 V74 L14 80 Z" fill="#fff"/><path d="M23 33 V78 M33 30 V76"/><path d="M52 80 q8 -20 34 -30" fill="none" stroke="#d8a07e" stroke-width="6" stroke-dasharray="1 9"/></g>`),
};
function spotsFor(p) {
  const stuck = !free(p) && !p.home;
  return [p.home ? ['yard', 'The yard', p.busy ? 'Goes on working there' : 'Wake up', () => (p.busy ? ACT.call(p) : ACT.wake(p))] : ['house', 'Little house', stuck ? 'Busy: stop it first' : 'Take a nap', () => ACT.nap(p), stuck],
    ['beach', 'Beach', p.booked ? 'Already booked' : p.busy ? 'Vacation after this task' : `Vacation · memory ${p.memory}%`, () => ACT.vacation(p), p.booked], ['shop', 'Dress shop', 'Hats and outfits', () => ACT.dress(p)], ['computer', 'Computer', 'Open in Terminal', () => ACT.terminal(p)],
    ['group', 'Picnic', groups.find((g) => g.id === p.group)?.name || 'Join a group', () => ACT.group(p, p.home ? p.house : p.wrap)], ['gate', 'Garden gate', 'Say bye', () => ACT.bye(p, p.home ? p.house : p.wrap)]];
}
let trip = null;                                                               // { p, map, veil, ghost }: the pal you are carrying
const inside = (n, x, y) => { const r = n.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
function lift(p, at) {
  drop(); disarm(); closePop(); select(p, { show: !at }); const spots = spotsFor(p), node = p.home ? p.house : p.wrap;
  const box = el('div', { className: 'spots' }, ...spots.map(([id, name, note, run, off], i) => { const b = btn(`spot to-${id}`, '', () => go(b, trip.ghost && middle(trip.ghost))); b.innerHTML = `${id === 'house' ? HOUSES[p.look.species] : ART[id]}<b>${name}</b><small></small>`; b.lastChild.textContent = note; b.disabled = !!off; b.dataset.act = id; b._run = run; b.style.setProperty('--i', i); return b; }));
  const map = el('div', { className: 'map' }, el('h2', { textContent: `Where should ${p.name} go?` }), box, btn('pill cancel', at ? 'Let go anywhere else to put it back' : 'Put it back (Esc)', () => drop(true))); map.setAttribute('role', 'dialog'); map.setAttribute('aria-label', `Where should ${p.name} go?`);
  const veil = el('div', { className: 'veil', onclick: () => drop(true) }); document.body.append(veil, map); trip = { p, map, veil, node };
  if (at) { trip.ghost = el('div', { className: 'held' }, bodyOf(p)); document.body.append(trip.ghost); node.classList.add('lifted'); move(at.x, at.y); } else { node.classList.add('up'); box.querySelector('button:not(:disabled)').focus({ preventScroll: true }); }
}
function move(x, y) {
  trip.ghost.style.transform = `translate(${x - 65}px, ${y - 34}px)`; trip.over = [...trip.map.querySelectorAll('.spot:not(:disabled)')].find((s) => inside(s, x, y)) || null;
  trip.frame = trip.over || trip.p.home ? null : [...frames].find(([id, f]) => id !== trip.p.group && inside(f, x, y)) || null;
  for (const s of trip.map.querySelectorAll('.spot')) s.classList.toggle('aim', s === trip.over); for (const [, f] of frames) f.classList.toggle('aim', f === trip.frame?.[1]);
}
function drop(back) { if (!trip) return; const t = trip; trip = null; t.map.remove(); t.veil.remove(); t.node.classList.remove('lifted', 'up'); for (const [, f] of frames) f.classList.remove('aim'); if (t.ghost) { const from = middle(t.ghost); t.ghost.remove(); if (back) fly(bodyOf(t.p), from, middle(place(t.p)), { ms: 260, arc: 10 }); } if (back) t.node.focus({ preventScroll: true }); }
async function go(spot, from) {
  const p = trip.p, act = spot.dataset.act, to = middle(spot), run = spot._run, start = from || middle(place(p)); drop();
  if (['beach', 'shop', 'computer'].includes(act)) await fly(bodyOf(p), start, to, { ms: from ? 160 : 420, arc: 40, scale: .3 }); else if (act === 'house') p.from = from;
  run();
}
// press and drag a pal. On a touch screen: drag it up (sideways scrolls the yard)
let grab = null;
document.addEventListener('pointerdown', (e) => { const n = e.target.closest('.pet-wrap, .house'); grab = n && e.button === 0 && !trip && !toy && !e.target.closest('.pill, .kid, .bubble') ? { p: pals.find((q) => q.wrap === n || q.house === n), x: e.clientX, y: e.clientY } : null; });
document.addEventListener('pointermove', (e) => {
  if (toyDrag) return moveToy(e); if (!grab) return;
  if (!grab.on && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 10) { grab.on = true; document.body.classList.add('dragging'); lift(grab.p, { x: e.clientX, y: e.clientY }); } if (grab.on && trip) move(e.clientX, e.clientY);
});
document.addEventListener('pointerup', (e) => {
  document.body.classList.remove('dragging');
  if (toyDrag) return dropToy(e); if (!grab?.on || !trip) { grab = null; return; } const p = grab.p; grab = null; p.dragged = true; setTimeout(() => { p.dragged = false; }, 50);
  if (trip.over) go(trip.over, { x: e.clientX, y: e.clientY }); else if (trip.frame) { did('group'); p.group = trip.frame[0]; drop(); change(); hop(p); toast(`${p.name} joined ${groups.find((g) => g.id === p.group).name}`); } else drop(true);
});
document.addEventListener('pointercancel', () => { if (grab?.on) drop(true); grab = null; toyDrag?.ghost?.remove(); toyDrag = null; });
document.addEventListener('dragstart', (e) => e.preventDefault());

// ---------- the toy box: drag a thing onto a pal, or click it and then click the pal ----------
const TOYS = [['treat', '🍰', 'Treat 🪙5', (p, from) => ACT.treat(p, from)], ['note', '💌', 'Side note', (p) => ACT.btw(p)], ['look', '🔍', 'Look closer', (p) => ACT.card(p, p.home ? p.house : p.wrap)], ['tag', '🏷️', 'Name tag', (p) => ACT.role(p, p.home ? p.house : p.wrap)]];
let toy = null, toyDrag = null;
const box = el('div', { className: 'toys' }); box.setAttribute('role', 'toolbar'); box.setAttribute('aria-label', 'Toy box: give something to a pal'); $('docktools').append(box);
const toyBtns = TOYS.map((t) => { const b = btn('toy', [el('i', { textContent: t[1] }), el('span', { textContent: ` ${t[2]}` })], () => { if (b._skip) { b._skip = false; return; } if (toy === t) return disarm(); arm(t, b); }, { title: `${t[2]}: drag it onto a pal, or click it and then the pal` }); b.setAttribute('aria-label', t[2]); b.addEventListener('pointerdown', (e) => { toyDrag = { t, b, x: e.clientX, y: e.clientY }; }); box.append(b); return b; });
function arm(t, b) { disarm(); toy = t; b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); document.body.classList.add('giving'); toast(`${t[1]} Now click the pal that gets it (Esc: never mind)`); if (selected) (selected.home ? selected.house : selected.wrap).focus({ preventScroll: true }); }
function disarm() { toy = null; document.body.classList.remove('giving'); for (const b of toyBtns) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); } }
const palAt = (x, y) => pals.find((p) => inside(p.home ? p.house : p.wrap, x, y) && !(p.home ? null : y < p.el.getBoundingClientRect().top));
function moveToy(e) {
  const d = toyDrag; if (!d.ghost && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return; if (!d.ghost) { disarm(); document.body.classList.add('dragging'); d.ghost = el('div', { className: 'flying', textContent: d.t[1] }); document.body.append(d.ghost); }
  d.ghost.style.transform = `translate(${e.clientX - 20}px, ${e.clientY - 26}px) scale(1.25)`; d.over = palAt(e.clientX, e.clientY); for (const p of pals) (p.home ? p.house : p.wrap).classList.toggle('aim', p === d.over);
}
function dropToy() { const d = toyDrag; toyDrag = null; if (!d.ghost) return; d.ghost.remove(); d.b._skip = true; setTimeout(() => { d.b._skip = false; }, 50); for (const p of pals) (p.home ? p.house : p.wrap).classList.remove('aim'); if (d.over) { select(d.over); d.t[3](d.over); } }
document.addEventListener('keydown', (e) => {
  if (popEl) return; if (e.key === 'Escape' && (trip || toy)) { trip ? drop(true) : disarm(); e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (!trip) return; const list = [...trip.map.querySelectorAll('button:not(:disabled)')], i = list.indexOf(document.activeElement), step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key] || (e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : 0);
  if (step) { e.preventDefault(); e.stopImmediatePropagation(); list[(i + step + list.length) % list.length].focus(); }
}, true);

const CRAVE = ['🍓', '🍪', '🥕', '🍯', '🐟', '🧀'];
const pills = (p) => [p.busy && p.action !== 'vacation' && btn('pill stop', '✋ Stop', () => ACT.stop(p), { data: { act: 'stop' }, ariaLabel: `Stop ${p.name}` }), p.tired && !p.home && btn('pill gold', p.booked ? '🧳 Vacation booked' : '🏖️ Give vacation', () => ACT.vacation(p), { disabled: p.booked, data: { act: 'vacation' } }),
  p === selected && btn('pill', '📜 Log', () => ACT.log(p), { data: { act: 'log' } }), p === selected && btn('pill', p.home ? '🖐 Take out' : '🖐 Carry', () => lift(p), { title: 'Bring it somewhere. Or just drag the pal.', data: { act: 'carry' } }), p === selected && free(p) && !p.home && !p.tired && el('span', { className: 'crave idea', title: 'Idea: a favourite treat that is worth extra', textContent: `💭 ${CRAVE[pals.indexOf(p) % 6]} 💡` })].filter(Boolean);
start({
  buttons: pills, homeButtons: pills, busyKeys: () => !!trip || !!toy,
  tap(p) { if (toy) { const t = toy, b = toyBtns[TOYS.indexOf(t)]; disarm(); select(p); return t[3](p, middle(b)); } select(p); ACT.pet(p); },
  where: { answer: 'Card above the pal, always visible', question: 'Card above the pal (Clover asks after the first OK)', skill: 'Card above the pal (top bar: state "Locked skill")', stop: 'Red button under every busy pal', talk: 'Message box', queue: 'Message box, while the pal is busy', now: 'Message box, while the pal is busy', log: 'Button under the picked pal, or click its speech bubble', crew: 'Message box: 📣 and the group name', btw: 'Give it a 💌 Side note', pet: 'Click the pal', treat: 'Give it a 🍰 Treat', dress: 'Carry it to the Dress shop', nap: 'Carry it to its Little house', wake: 'Drag it out of its house, to the Yard', call: 'Drag it out of its house, to the Yard', vacation: 'Gold button when burnt out, or carry it to the Beach', card: 'Give it the 🔍 Look closer', group: 'Carry it to the Picnic, or onto a group in the yard', terminal: 'Carry it to the Computer', role: 'Give it a 🏷️ Name tag', bye: 'Carry it to the Garden gate, then confirm', helper: 'Click the helper, or its name in the Log',
    new: 'Message box: ✨ New pal', folder: 'Under the message box, with ✨ New pal', hire: 'Pointing hand, bottom left (small window: top right)', standards: 'Pointing hand, bottom left', shop: 'Shop building, bottom right (small window: top right)', alerts: 'Bell, top right', theme: 'Palette, top right', news: 'Gift, top right', groups: 'Picnic', commands: 'Type / in the message box', size: 'Round button in the message box' },
});
