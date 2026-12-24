// A: click a pal and everything you can do with it blooms around it. Every action has a fixed direction, so your hand learns it.
let wheel = null;                                                              // { p, el, slots, more }
// Page 1 is for work, most used first, clockwise from the top. Page 2 is for fun and rare things, with Say bye last.
// Stop and Sleep never move: when one can't be used now it turns grey and says why.
function mainSlots(p) {
  const works = p.busy && p.action !== 'vacation', no = (text) => (s) => { toast(text); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); };
  const stop = works ? ['✋', 'Stop', () => ACT.stop(p), 'stop'] : ['✋', 'Stop', no(`${p.name} isn't working, nothing to stop.`), 'stop', true, true];
  const sleep = p.home ? (p.busy ? ['📣', 'Call', () => ACT.call(p), 'call'] : ['☀️', 'Wake up', () => ACT.wake(p), 'wake']) : free(p) ? ['😴', 'Sleep', () => ACT.nap(p), 'nap'] : ['😴', 'Sleep', no(`${p.name} is busy. Stop it first, or let it finish.`), 'nap', true, true];
  return [['💬', 'Chat', () => chat(p), 'chat'], ['📜', 'Log', () => { ACT.log(p); intoPanel(); }, 'log'], ['💭', 'Side question', () => ACT.btw(p), 'btw'], stop, ['🪪', 'Card', (s) => ACT.card(p, s), 'card'], ['🗂️', 'Group', (s) => ACT.group(p, s), 'group'], sleep, ['🎈', 'Fun & more', () => openWheel(p, true), 'more', true]];
}
const moreSlots = (p) => [['🍰', 'Treat 🪙5', (s) => ACT.treat(p, s), 'treat', true], ['🎩', 'Dress up', () => { ACT.dress(p); intoPanel(); }, 'dress'], ['🏷️', 'Rename job', (s) => ACT.role(p, s), 'role'], ['⌨️', 'Terminal', () => ACT.terminal(p), 'terminal'], ['👋', 'Say bye', (s) => ACT.bye(p, s), 'bye'], ['↩️', 'Back', () => openWheel(p), 'back', true]];
// Chat: the cursor goes to the message box, set to this pal, and the box lights up so your eyes follow
function chat(p) { ACT.talk(p); animate($('prompt'), [{ boxShadow: '0 0 0 0 #ff5fa2aa' }, { boxShadow: '0 0 0 14px #ff5fa200' }], { duration: 600, easing: 'ease-out' }); }
const angle = (i, n, fan) => (fan ? fan[i] : more(n) ? [0, 60, 120, 180, 240, 315][i] : i * 45) * Math.PI / 180, more = (n) => n === 6;   // Back is where More was
function closeWheel(back) { if (!wheel) return; const { p, from } = wheel; wheel.el.remove(); wheel = null; if (from) { from.setAttribute('aria-expanded', hiring); if (back) from.focus({ preventScroll: true }); } else if (back) (p.home ? p.house : p.wrap).focus({ preventScroll: true }); placeCards(); }
function spot(p) {                                                             // where the wheel goes: around the pal, but always fully on screen
  const r = place(p).getBoundingClientRect(), R = innerWidth <= 560 ? 172 : 180, c = { x: r.left + r.width / 2, y: r.top + r.height * (p.home ? .4 : .56) };
  const under = innerWidth <= 900 && $('askdock').children.length ? Math.min($('askdock').getBoundingClientRect().bottom + 4, innerHeight - 2 * R - 10) : 48;   // a small window: stay clear of a card that needs an answer
  const x = Math.max(R, Math.min(c.x, innerWidth - R)), y = Math.max(under + R, Math.min(c.y, innerHeight - R - 8)); return { x, y, away: p.home || Math.hypot(x - c.x, y - c.y) > 40 };
}
function openWheel(p, second = false, { keyboard = false } = {}) {
  closeWheel(); closePop(); const { x, y, away } = spot(p);
  const list = second ? moreSlots(p) : mainSlots(p), box = el('div', { className: 'wheel' }); box.setAttribute('role', 'menu'); box.setAttribute('aria-label', `Actions for ${p.name}`); box.style.left = `${x}px`; box.style.top = `${y}px`;
  const slots = list.map(([icon, label, run, act, stay, off], i) => {
    const s = btn(`slot act-${act}${off ? ' off' : ''}`, [icon, el('small', { textContent: label }), el('span', { className: 'key', textContent: act === 'back' ? 8 : i + 1 }), act === 'log' && p.unread ? el('span', { className: 'newdot', textContent: p.unread }) : null].filter(Boolean), () => choose(i), { data: { act } });
    s.setAttribute('role', 'menuitem'); s.setAttribute('aria-label', label); if (off) s.setAttribute('aria-disabled', 'true'); s.style.setProperty('--i', i); s.style.setProperty('--x', `calc(var(--r) * ${Math.sin(angle(i, list.length)).toFixed(4)})`); s.style.setProperty('--y', `calc(var(--r) * ${(-Math.cos(angle(i, list.length))).toFixed(4)})`); s._run = run; s._stay = stay; return s;
  });
  const hub = btn(`hub ${away ? 'face' : ''}`, away ? headOf(p, 78) : '', () => { ACT.pet(p); streak++; tip.hidden = false; tip.textContent = `${'💗'.repeat(Math.min(5, streak))} 💡 idea`; }, { title: `Pet ${p.name}` }); hub.setAttribute('aria-label', `Pet ${p.name}`);
  let streak = 0; const tip = el('div', { className: 'streak idea', hidden: true });
  box.append(el('div', { className: 'ring' }), hub, tip, ...slots); document.body.append(box); wheel = { p, el: box, slots }; slots[0].focus({ preventScroll: true }); placeCards();
}
function choose(i) {
  const s = wheel?.slots[i]; if (!s) return; const p = wheel.p; if (wheel.from) { closeWheel(true); return s._run(s); } if (s._stay) return s._run(s);
  if (['card', 'group', 'role', 'bye'].includes(s.dataset.act)) { s._run(s); const spot = popFrom; if (spot) { popFrom = p.home ? p.house : p.wrap; } return closeWheel(); }   // its little window takes over
  closeWheel(true); s._run(s);
}
document.addEventListener('pointerdown', (e) => { if (wheel && !e.target.closest('.wheel, .gmenu')) { const again = e.target.closest('.pet-wrap, .house, #manager, #managerBtn2'); wheel.shut = again; closeWheel(); shutBy = again; } else shutBy = null; }, true);
let shutBy = null;
document.addEventListener('keydown', (e) => {
  if (!wheel || popEl) return; const n = wheel.slots.length, i = wheel.slots.indexOf(document.activeElement);
  const to = i >= 0 && /^Arrow/.test(e.key) ? steer(i, e.key) : -1;
  if (e.key.length === 1 && /\p{L}|\//u.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) { const p = wheel.p || selected; closeWheel(); if (p) chat(p); return; }   // just start typing: the letter lands in the message box
  if (to >= 0) wheel.slots[to].focus(); else if (/^Arrow/.test(e.key)) wheel.slots[Math.max(i, 0)].focus(); else if (e.key === '0') wheel.el.querySelector('.hub')?.click(); else if (/^[1-8]$/.test(e.key)) choose(more(n) && e.key === '8' ? n - 1 : more(n) && e.key >= n ? -1 : e.key - 1); else if (e.key === 'Escape') { if (more(n)) openWheel(wheel.p, false, { keyboard: true }); else closeWheel(true); } else if (e.key === 'Tab') closeWheel(true); else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
// Arrows steer like a flick: one step around the ring in that direction, or straight across when both ways are as good
function steer(i, key) {
  const n = wheel.slots.length, { fan } = wheel, d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[key], at = (k) => [Math.sin(angle(k, n, fan)), -Math.cos(angle(k, n, fan))], dot = (a, b) => a[0] * b[0] + a[1] * b[1], me = at(i);
  const next = (fan ? [i + 1, i - 1].filter((k) => k >= 0 && k < n) : [(i + 1) % n, (i + n - 1) % n]).map((k) => [k, dot(d, at(k)) - dot(d, me)]).filter((x) => x[1] > .05);
  if (next.length === 2) return wheel.slots.map((_, k) => k).sort((a, b) => dot(d, at(b)) - dot(d, at(a)))[0];
  return next.length ? next[0][0] : -1;
}
// The Manager has a wheel too: a fan around the hand, the same keys and the same look. In a small window it opens under its button.
function handWheel(from) {
  if (shutBy === from) { shutBy = null; return; } if (hiring) return closeHire(); closeWheel(); closePop();
  const r = from.getBoundingClientRect(), corner = from.id === 'manager', R = corner ? 142 : 112, fan = corner ? [2, 46, 90] : [225, 180, 135];
  const x = corner ? r.left + 62 : Math.max(120, Math.min(r.left + r.width / 2, innerWidth - 125)), y = corner ? r.top + r.height * .55 : r.top + r.height / 2;
  const list = [phase === 'busy' ? ['🔭', 'Looking…', () => openHire('hire'), 'hire'] : phase === 'ready' ? ['🛡️', 'See who I found', () => openHire('hire'), 'hire'] : ['🤝', 'Hire', () => openHire('hire'), 'hire'], ['📏', 'Standards', () => openHire('std'), 'std'], ['🗂️', 'Groups', () => groupMenu(null, from), 'groups']];
  const box = el('div', { className: `wheel hand ${corner ? '' : 'under'}` }); box.setAttribute('role', 'menu'); box.setAttribute('aria-label', 'Manager'); Object.assign(box.style, { left: `${x}px`, top: `${y}px` }); box.style.setProperty('--r', `${R}px`);
  const slots = list.map(([icon, label, run, act], i) => { const s = btn(`slot act-${act}`, [icon, el('small', { textContent: label }), el('span', { className: 'key', textContent: i + 1 }), act === 'hire' && phase === 'ready' ? el('span', { className: 'newdot', textContent: '!' }) : null].filter(Boolean), () => choose(i), { data: { act } }), a = angle(i, 3, fan); s.setAttribute('role', 'menuitem'); s.setAttribute('aria-label', label); s.style.setProperty('--i', i); s.style.setProperty('--x', `${(R * Math.sin(a)).toFixed(1)}px`); s.style.setProperty('--y', `${(-R * Math.cos(a)).toFixed(1)}px`); s._run = run; return s; });
  box.append(el('div', { className: 'ring' }), ...slots); document.body.append(box); from.setAttribute('aria-expanded', 'true'); wheel = { p: null, from, fan, el: box, slots }; slots[0].focus({ preventScroll: true });
}
// Flick: press on a pal, move towards an action and let go. Mouse only: on a touch screen the same move scrolls the yard.
let press = null;
document.addEventListener('pointerdown', (e) => { const n = e.target.closest('.pet-wrap, .house'); press = n && e.button === 0 && e.pointerType === 'mouse' && !e.target.closest('.pill, .kid, .bubble') ? { p: pals.find((q) => q.wrap === n || q.house === n), x: e.clientX, y: e.clientY } : null; });
document.addEventListener('pointermove', (e) => {
  if (!press) return; const dx = e.clientX - press.x, dy = e.clientY - press.y, far = Math.hypot(dx, dy); if (!press.open && far < 12) return;
  if (!press.open) { press.open = true; select(press.p, { show: false }); openWheel(press.p); }
  const i = far > 45 ? Math.round(((Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360) / 45) % 8 : -1; press.i = i; wheel?.slots.forEach((s, k) => s.classList.toggle('aim', k === i));
});
document.addEventListener('pointerup', () => { if (!press?.open) { press = null; return; } const { i, p } = press; p.dragged = true; setTimeout(() => { p.dragged = false; }, 50); press = null; if (i >= 0) choose(i); });
document.addEventListener('dragstart', (e) => e.preventDefault());
$('yard').addEventListener('scroll', () => { if (!wheel || wheel.from || wheel.p.home || press?.open) return; const { x, y, away } = spot(wheel.p), hub = wheel.el.querySelector('.hub'); wheel.el.style.left = `${x}px`; wheel.el.style.top = `${y}px`; if (away !== hub.classList.contains('face')) { hub.classList.toggle('face', away); hub.replaceChildren(away ? headOf(wheel.p, 78) : ''); } });

const pills = (p) => [p.busy && p.action !== 'vacation' && btn('pill stop', '✋ Stop', () => ACT.stop(p), { data: { act: 'stop' }, ariaLabel: `Stop ${p.name}` }), p.tired && !p.home && btn('pill gold', p.booked ? '🧳 Vacation booked' : '🏖️ Give vacation', () => ACT.vacation(p), { disabled: p.booked, data: { act: 'vacation' } })].filter(Boolean);
$('docktools').append(el('span', { className: 'tipline', id: 'tip' }));
const wheelConcept = {
  keys: true, changed: () => settleSoon(), buttons: pills, homeButtons: pills, busyKeys: () => !!wheel, lift: (p) => (wheel?.p === p ? 60 : 0),
  tap(p, e) { if (e.target.closest?.('.newdot, .mailbox')) return ACT.log(p); if (shutBy && (shutBy === p.wrap || shutBy === p.house)) { shutBy = null; return; } $('logpanel').hidden || drawLog(p); select(p); if (!e.detail) openWheel(p); else setTimeout(() => openWheel(p), p.home || calm.matches ? 0 : 60); },
  where: { answer: 'Card above the pal, always visible', question: 'Card above the pal (Clover asks after the first OK)', skill: 'Card above the pal (top bar: state "Locked skill")', stop: 'Red button under every busy pal, and wheel ↘', talk: 'Wheel ↑ Chat, or just start typing while the wheel is open', queue: 'Message box, while the pal is busy', now: 'Message box, while the pal is busy', log: 'Wheel ↗, or click the blue number or speech bubble', crew: 'Message box: 📣 and the group name', btw: 'Wheel → (fills in /btw)', pet: 'Middle of the wheel', treat: 'Wheel ↖ Fun & more, then ↑ (stays open for seconds)', dress: 'Wheel ↖ Fun & more: only what you bought', nap: 'Wheel ← Sleep (idle pal)', wake: 'Wheel ← (sleeping pal)', call: 'Wheel ← (pal working from home)', vacation: 'Gold button under a burnt out pal', card: 'Wheel ↓', group: 'Wheel ↙', terminal: 'Wheel ↖ Fun & more', role: 'Wheel ↖ Fun & more', bye: 'Wheel ↖ Fun & more, last one, then confirm', helper: 'Click the helper, or its name in the Log',
    new: 'Message box: ✨ New pal', folder: 'Under the message box, with ✨ New pal', hire: 'Pointing hand: its wheel ↑ (small window: button at the top)', standards: 'Pointing hand: its wheel ↗', shop: 'Shop building, bottom right (small window: top right)', alerts: 'Bell, top right', theme: 'Palette, top right', news: 'Gift, top right', groups: 'Pointing hand: its wheel →, or a pal: wheel ↙ Group', commands: 'Type / in the message box', size: 'Round button in the message box' },
};
