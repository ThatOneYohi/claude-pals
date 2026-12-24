// ---------- everything with the keyboard ----------
// One rule: arrows go to what is there on the screen. Enter opens, Esc closes, and letters always go to the message box.
//   top buttons  ↕  cards  ↕  pals and houses  ↕  a pal's own buttons  ↕  message box  ↕  folder, Manager, Shop
const seen = (n) => !!n && n.getClientRects().length > 0 && !n.disabled, stand = (p) => (p.home ? p.house : p.wrap), KEYS = 'button:not(:disabled), input, textarea, [tabindex="0"]';
const all = (box, q = KEYS) => (box ? [...box.querySelectorAll(q)].filter(seen) : []);
const goTo = (n) => { if (!n) return false; n.focus({ preventScroll: !n.closest('.panel, .homes, .kid') }); return document.activeElement === n; };
const rowOfPals = () => [...all($('homes'), '.house'), ...all($('yard'), '.pet-wrap, .kid').sort((a, b) => middle(a).x - middle(b).x)];
const palOf = (n) => pals.find((p) => p.wrap === n || p.house === n), inOrder = () => rowOfPals().map(palOf).filter(Boolean);
const topRow = () => all(document.querySelector('.tools')), corners = () => [$('manager'), $('shopfront')].filter(seen);
const toPal = () => goTo(selected ? stand(selected) : rowOfPals()[0]) || goTo($('prompt')), cardOf = (p) => document.querySelector(`.askcard[data-pal="${p?.id}"]`) || document.querySelector('.askcard');
function near(from, list, key) {                                               // the closest thing in the direction of the arrow
  const flat = /Left|Right/.test(key), sign = /Left|Up/.test(key) ? -1 : 1, a = middle(from); let best = null;
  for (const n of list) { if (n === from) continue; const b = middle(n), ahead = sign * (flat ? b.x - a.x : b.y - a.y), aside = Math.abs(flat ? b.y - a.y : b.x - a.x); if (ahead < 5) continue; const cost = ahead + 2.5 * aside; if (!best || cost < best.cost) best = { n, cost }; }
  return best?.n;
}
function intoPanel() { if (byKey) setTimeout(() => goTo($('logpanel').hidden ? $('shop').querySelector('.item') : $('logpanel').querySelector('.entries'))); }

// If what you were on is gone (a card was answered, a pal moved into its house), carry on somewhere sensible: never nowhere
let was = null; document.addEventListener('focusin', (e) => { const n = e.target, panel = n.closest('.panel'); was = panel ? { panel, i: all(panel).indexOf(n) } : null; const p = palOf(n); if (byKey && p && p !== selected && !wheel) select(p); hint(); });
function settle() { if (!byKey || wheel || popEl || document.activeElement !== document.body) return; if (was && !was.panel.hidden) return goTo(all(was.panel)[was.i] || all(was.panel)[0]); toPal(); }
function settleSoon() { numbers(); for (const ms of [0, 120, 800]) setTimeout(settle, ms); }
function numbers() { inOrder().forEach((p, i) => { for (const n of [p.nameEl, p.house.querySelector('.house-name')]) { n.textContent = p.name; if (i < 9) n.prepend(el('span', { className: 'num', textContent: i + 1 })); } }); }

const closePanel = () => { const open = [$('logpanel'), $('shop')].find((x) => !x.hidden); if (open) open.hidden = true; return !!open; };
function arrow(e, a, key) {                                                    // true: the arrow was ours
  const up = key === 'ArrowUp', down = key === 'ArrowDown', side = !up && !down, step = key === 'ArrowLeft' ? -1 : 1, typing = a.tagName === 'INPUT' || a.tagName === 'TEXTAREA';
  if (popEl) { if (typing && side) return false; const n = near(a, all(popEl), key); if (n) goTo(n); return true; }
  if (a.closest('.log')) { if (a.classList.contains('entries') && !side) return false; goTo(near(a, all($('logpanel')), key)); return true; }
  if (a.closest('.shop')) { goTo(near(a, all($('shop')), key)); return true; }
  const card = a.closest('.askcard');
  if (card) { if (typing && side) return false; const n = near(a, all(card), key) || (side && near(a, all($('askdock')), key)); if (n) return goTo(n); if (up) return goTo(topRow()[0]); if (down) { const p = pals.find((q) => q.id === card.dataset.pal); return goTo(p ? stand(p) : null); } return true; }
  if (a.closest('.tools')) { if (side) goTo(near(a, topRow(), key)); else if (down) goTo(all($('askdock'))[0]) || toPal(); return true; }
  if (a.id === 'manager' || a.id === 'shopfront') { if (side) goTo(corners().find((n) => n !== a)); else if (up) goTo(mode === 'new' ? $('cwd') : $('prompt')); return true; }
  if (a === $('prompt')) {
    const v = a.value, start = !a.selectionStart && !a.selectionEnd, end = a.selectionStart === v.length && a.selectionEnd === v.length;
    if (e.altKey && !side) { if (up !== a.classList.contains('big')) $('grip').click(); return true; }
    if (!$('slash').hidden && !side) { const list = all($('slash')); return goTo(up ? list.at(-1) : list[0]); }
    if (up && start) return goTo(all($('queued'))[0]) || toPal(); if (down && end) return goTo(mode === 'new' ? $('cwd') : corners()[0]) || true;
    if (side && !v) { (step < 0 ? $('modeContinue') : $('modeNew')).click(); goTo($('prompt')); return true; } return false;
  }
  if (a === $('cwd')) { if (up) return goTo($('prompt')); if (down) { $('cwdBtn').click(); return true; } return false; }
  if (a.closest('#slash')) { goTo(near(a, all($('slash')), key) || $('prompt')); return true; }
  if (a.closest('.dock')) { if (side) goTo(near(a, all(document.querySelector('.dock')), key)); else if (up) toPal(); else goTo($('prompt')); return true; }
  const own = a.closest('.pal-btns');
  if (own) { const p = pals.find((q) => q.btns === own || q.homeBtns === own); if (side) goTo(near(a, all(own), key)); else if (up) goTo(stand(p)); else if (p.home) goTo(near(a, all($('homes')), key)) || goTo($('prompt')); else goTo($('prompt')); return true; }
  const row = rowOfPals(), i = row.indexOf(a), p = palOf(a);
  if (i < 0) { toPal(); return true; }
  if (side) { const home = p?.home; goTo(home ? (step > 0 ? row.find((n) => !n.classList.contains('house')) : null) : row[i + step]); return true; }
  if (p?.home) { const n = near(a, all($('homes')), key); if (n && !(up && n.closest('.pal-btns') && goTo(n.closest('.slot').querySelector('.house')))) goTo(n); if (n) return true; }
  if (up) { const c = cardOf(p); goTo(c ? all(c)[0] : topRow()[0]); } else goTo(p && all(p.home ? p.homeBtns : p.btns)[0]) || goTo($('prompt'));
  return true;
}
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.isComposing || wheel || trip()) return; const a = document.activeElement, typing = /INPUT|TEXTAREA|SELECT/.test(a.tagName), mine = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (a.closest('.demo, .checks')) return;                                     // the mockup's own bar works as usual
  if (e.key === 'Tab' && popEl) { const list = all(popEl), i = list.indexOf(a); goTo(list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length]); return mine(); }
  if (e.key === 'Tab' && !e.shiftKey && palOf(a) && (!$('logpanel').hidden || !$('shop').hidden)) { intoPanel(); return mine(); }
  if (e.metaKey || e.ctrlKey) return;
  if (/^Arrow/.test(e.key) && !e.shiftKey) { if (arrow(e, a, e.key)) mine(); return; }
  if (popEl) return;
  if (e.key === 'Escape') {                                                    // Esc closes. It never moves you into the message box, where Esc can mean "No"
    if (a === $('prompt') && !$('slash').hidden) $('slash').hidden = true; else if (closePanel()) toPal(); else if (a.closest('.askcard') && !a.closest('.lockcard, .qcard-gap') && a.closest('.askcard').querySelector('.ask-no')) a.closest('.askcard').querySelector('.ask-no').click(); else if (a === $('prompt') && !a.value && document.querySelector('.askcard:not(.lockcard)')) return; else toPal(); return mine();
  }
  if (typing || e.altKey) { if (a === $('cwd') && e.key === 'Enter') { did('folder'); goTo($('prompt')); mine(); } return; }
  const p = palOf(a);
  if (e.key === ' ' && p) { if ($('logpanel').hidden) ACT.log(p); else $('logpanel').hidden = true; goTo(stand(p)); return mine(); }   // a quick look, and Space again puts it away
  if (e.key === '?') { helpKeys($('keysBtn')); return mine(); }
  if (/^[1-9]$/.test(e.key)) { const q = inOrder()[e.key - 1]; if (q) goTo(stand(q)); return mine(); }
  if (e.key.length === 1 && e.key !== ' ' && selected) chat(selected);         // the letter itself still lands in the box
}, true);
document.addEventListener('keyup', (e) => { if (e.key === ' ' && document.activeElement.classList.contains('house')) e.preventDefault(); }, true);
document.addEventListener('keydown', () => { setTimeout(settle); setTimeout(settle, 120); });
const trip = () => false;

// ---------- the line in the message box that says what the keys do right now, and the full list (?) ----------
const K = (...k) => k.map((t) => el('kbd', { textContent: t }));
function hint() {
  const a = document.activeElement, tip = $('tip'), say = (...parts) => tip.replaceChildren(...parts.flatMap(([keys, text], i) => [i ? el('i') : null, ...K(...keys), text].filter((x) => x !== null)));
  if (!byKey) return tip.replaceChildren('Click a pal, or just use the keys: ', ...K('↑'), ' to the pals');
  if (wheel) return say([['←', '↑', '→', '↓'], 'aim'], [['⏎'], 'do it'], [['a…'], 'just type'], [['esc'], 'close']);
  if (popEl) return say([['↑', '↓'], 'choose'], [['⏎'], 'do it'], [['esc'], 'close']);
  if (a.closest('.askcard')) return say([['←', '→'], 'choose'], [['⏎'], 'answer'], [['↓'], 'back to the pal']);
  if (a.closest('.panel')) return say([['↑', '↓'], a.closest('.log') ? 'read' : 'choose'], [['esc'], 'close']);
  if (palOf(a)) return say([['←', '→'], 'pals'], [['⏎'], 'wheel'], [['space'], 'Log'], [['a…'], 'just type'], [['?'], 'all keys']);
  if (a === $('prompt')) return a.value ? say([['⏎'], 'send'], [['esc'], 'to the pals']) : say([['↑'], 'pals'], [['←', '→'], 'Ask / New pal'], [['↓'], mode === 'new' ? 'folder' : 'Manager, Shop']);
  say([['←', '↑', '→', '↓'], 'move'], [['⏎'], 'do it'], [['esc'], 'to the pals']);
}
function helpKeys(from) {
  const row = (keys, text) => el('div', {}, el('span', {}, ...K(...keys)), el('b', { textContent: text }));
  pop(from, [el('div', { className: 'gm-head', textContent: '⌨️ Everything with the keyboard' }), row(['←', '↑', '→', '↓'], 'Go to what is there'), row(['⏎'], 'Open or do it'), row(['esc'], 'Close, back to the pal'), row(['a…'], 'Just type: talks to the picked pal'),
    el('h4', { textContent: 'On a pal' }), row(['⏎'], 'Its wheel'), row(['space'], 'A quick look at its Log'), row(['1', '–', '9'], 'Jump to that pal'), row(['↑'], 'Its question, if it asks one'), row(['↓'], 'Stop or Give vacation, then the message box'),
    el('h4', { textContent: 'In the wheel' }), row(['1', '–', '8'], 'Do that action right away'), row(['0'], 'Pet it'),
    el('h4', { textContent: 'In the message box' }), row(['←', '→'], 'Empty box: Ask or ✨ New pal'), row(['↓'], 'Folder, Manager and Shop'), row(['ctrl', '⏎'], 'Send now'), row(['alt', '↑'], 'Bigger box'), row(['⏎'], 'Empty box: Allow the first question'), row(['esc'], 'Empty box: No to the first question'),
    btn('chip', 'Got it', () => closePop(true))], { cls: 'keys', label: 'Keys' });
}
const keysBtn = btn('tool', '⌨️', (e) => helpKeys(e.currentTarget), { id: 'keysBtn', title: 'Everything with the keyboard (?)' }); keysBtn.setAttribute('aria-label', 'Keys'); document.querySelector('.tools').append(keysBtn);
for (const ev of ['pointerup', 'keyup', 'input']) document.addEventListener(ev, () => hint());
start(wheelConcept); numbers(); hint(); if (matchMedia('(hover: hover)').matches) $('prompt').focus({ preventScroll: true });
