// B: the dock is the character card of the pal you picked. Slots never move: what is not possible right now is grey.
const hero = el('div', { className: 'hero' }), face = btn('face', '', () => ACT.pet(selected)), who = el('div', { className: 'who' }), hot = el('div', { className: 'hot' }); hot.setAttribute('role', 'toolbar'); hot.setAttribute('aria-label', 'Actions');
hero.append(face, who, hot); $('above').append(hero);
const party = el('div', { className: 'party' }); party.setAttribute('role', 'group'); party.setAttribute('aria-label', 'All pals'); $('hudmid').append(party);
const stopGo = btn('', ['✋', el('span', { textContent: ' Stop' })], () => ACT.stop(selected), { id: 'stopGo', title: 'Stop this task. The conversation stays.', ariaLabel: 'Stop' }); $('form').insertBefore(stopGo, $('nowBtn'));

function slots(p) {
  const body = p.home ? (p.busy ? ['📣', 'Call', 'Goes on working in the yard', () => ACT.call(p)] : ['☀️', 'Wake up', '', () => ACT.wake(p)]) : p.tired ? ['🏖️', p.booked ? 'Booked' : 'Vacation', 'Makes room in its memory (/compact)', () => ACT.vacation(p), p.booked, 'gold'] : ['😴', 'Nap', p.busy ? 'Busy: stop it first, or let it finish' : 'Its session stays', () => ACT.nap(p), !free(p)];
  return [body, ['📜', 'Log', '', () => ACT.log(p)], ['💬', 'Ask aside', 'A side question, without interrupting (/btw)', () => ACT.btw(p)], ['🍰', 'Treat', 'Costs 5 coins, cheers it up', (b) => ACT.treat(p, b)], ['🎩', 'Dress up', '', () => ACT.dress(p)], ['🪪', 'Card', 'Memory and cost', (b) => ACT.card(p, b)], ['⋯', 'More', '', (b) => moreMenu(p, b)]];
}
function moreMenu(p, b) {
  const go = (f) => () => { const a = popFrom; closePop(); f(a); };
  pop(b, [item('🗂️', 'Group', p.group ? groups.find((g) => g.id === p.group)?.name : 'Not in a group', go((a) => ACT.group(p, a))), item('⌨️', 'Terminal', 'A normal Claude in its folder', go(() => ACT.terminal(p))), item('🏷️', 'Rename its job', p.role, go((a) => ACT.role(p, a))),
    p.tired && !p.home && item('😴', 'Nap', free(p) ? 'Without a vacation' : 'Busy right now', go(() => ACT.nap(p))), el('hr'), item('👋', 'Say bye…', 'Ends the session for good', go((a) => ACT.bye(p, a)))].filter(Boolean), { label: `More for ${p.name}` });
}
let faceKey = '', shownPal = null;
const press = (b, f) => { animate(b, [{ scale: 1 }, { scale: .88 }, { scale: 1.06 }, { scale: 1 }], { duration: 240 }); f(b); };
function drawHero() {
  const p = mode === 'continue' ? selected : null; hero.style.display = p ? '' : 'none'; stopGo.hidden = !p?.busy || p.action === 'vacation';
  const state = (q) => (q.asks.length || q.lock ? ['🙋', 'needs you', 'ask'] : q.busy ? [q.action === 'vacation' ? '🏖️' : '🔨', 'working'] : q.tired ? ['🥵', 'burnt out'] : q.home ? ['💤', 'napping'] : null);
  put(party, pals.map((q) => { const s = state(q), b = btn(`${q === selected ? 'on' : ''} ${q.home ? 'home' : ''}`, [headOf(q, 40, 'idle'), s && el('span', { className: `st ${s[2] || ''}`, textContent: s[0] }), q.unread ? el('span', { className: 'newdot', textContent: q.unread }) : null].filter(Boolean), () => { select(q); if (!$('logpanel').hidden) drawLog(q); hop(q); }, { title: q.name, data: { act: q.id } }); b.setAttribute('aria-label', `${q.name}${s ? `, ${s[1]}` : ''}`); if (q === selected) b.setAttribute('aria-current', 'true'); b._live = true; return b; }));
  if (!p) return;
  if (faceKey !== p.id + p.hat + p.home) { faceKey = p.id + p.hat + p.home; face.replaceChildren(headOf(p, 74, 'idle')); face.title = `Pet ${p.name}`; face.setAttribute('aria-label', `Pet ${p.name}`); }
  const energy = 100 - p.memory, bar = el('div', { className: `energy ${p.tired ? 'low' : ''}` }, el('i')); bar.firstChild.style.width = `${energy}%`;
  const status = p.asks.length ? '🙋 Needs you' : p.home ? (p.busy ? '🏡 Working from home' : '💤 Napping') : p.tired && !p.busy ? '🥵 Burnt out' : TEXT[p.action] || '🙂 Ready';
  put(who, [el('div', {}, el('span', { className: 'nm', textContent: p.name }), el('span', { className: 'st', textContent: status })), el('div', {}, btn('job', `🏷️ ${p.role || 'Give it a job title'} ✎`, (e) => ACT.role(p, e.currentTarget), { title: 'Rename its job', data: { act: 'role' } })), el('div', { title: 'What is left of its memory' }, el('small', { textContent: 'Energy' }), bar, el('small', { textContent: `${energy}%` }), el('span', { className: 'idea idea-tag', textContent: `${'❤️'.repeat(p.hearts)} 💡`, title: 'Idea: friendship that grows when you play with this pal' }))]);
  put(hot, slots(p).map(([icon, label, note, run, off, cls], i) => { const b = btn(cls || '', [el('span', { className: 'ic', textContent: icon }), el('small', { textContent: label }), el('span', { className: 'key', textContent: i + 1 }), i === 1 && p.unread ? el('span', { className: 'newdot', textContent: p.unread }) : null, i === 3 && el('span', { className: 'price', textContent: '🪙5' })].filter(Boolean), (e) => press(e.currentTarget, run), { disabled: !!off, title: note || label, data: { act: i } }); b.setAttribute('aria-label', label); return b; }));
  if (shownPal !== p) { shownPal = p; animate(hero, [{ transform: 'translateX(14px)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'ease-out' }); }
}
document.addEventListener('keydown', (e) => {
  const a = document.activeElement; if (popEl || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
  if (/^[1-7]$/.test(e.key) && mode === 'continue') { const b = hot.children[e.key - 1]; if (b && !b.disabled) { e.preventDefault(); b.focus(); b.click(); } }
  const row = a.closest('.party, .hot'), step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (row && step) { const list = [...row.querySelectorAll('button:not(:disabled)')], n = list[(list.indexOf(a) + step + list.length) % list.length]; e.preventDefault(); n.focus(); if (row === party) n.click(); }
});
start({
  buttons: () => [], homeButtons: () => [], changed: drawHero,
  tap(p) { select(p); ACT.pet(p); if (innerWidth > 900 && $('shop').hidden) openLog(p); },
  where: { answer: 'Card above the pal, and 🙋 on its portrait at the top', question: 'Card above the pal (Clover asks after the first OK)', skill: 'Card above the pal (top bar: state "Locked skill")', stop: 'Red button next to Send, for the picked pal', talk: 'Message box', queue: 'Message box, while the pal is busy', now: 'Message box, while the pal is busy', log: 'Slot 2, or click the pal', crew: 'Message box: 📣 and the group name', btw: 'Slot 3 (fills in /btw)', pet: 'Click the pal or its portrait', treat: 'Slot 4', dress: 'Slot 5', nap: 'Slot 1 (idle pal)', wake: 'Slot 1 (napping pal)', call: 'Slot 1 (pal working from home)', vacation: 'Slot 1, gold (burnt out pal)', card: 'Slot 6', group: 'Slot 7: More', terminal: 'Slot 7: More', role: 'Job title on the card ✎, or More', bye: 'Slot 7: More, then confirm', helper: 'Click the helper, or its name in the Log',
    new: 'Message box: ✨ New pal', folder: 'Under the message box, with ✨ New pal', hire: 'Pointing hand, bottom left (small window: top right)', standards: 'Pointing hand, bottom left', shop: 'Shop building, bottom right (small window: top right)', alerts: 'Bell, top right', theme: 'Palette, top right', news: 'Gift, top right', groups: 'More → Group', commands: 'Type / in the message box', size: 'Round button in the message box' },
});
