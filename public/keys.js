// Everything with the keyboard. One rule: arrows go to what is there on the screen, Enter opens it, Esc closes it, and letters always go to the message box.
//   (and in the row of the message box:  Manager  ↔  message box  ↔  Send now, Go!  ↔  Shop)
//   top buttons  ↕  cards  ↕  pals and houses  ↕  a pal's own buttons  ↕  Ask / New pal  ↕  message box  ↕  folder, Manager, Shop
const $ = (id) => document.getElementById(id);
const seen = (n) => !!n && n.getClientRects().length > 0 && !n.disabled;
const KEYS = 'button:not(:disabled), input, textarea, select, summary, a[href], [tabindex="0"]';
const all = (box, q = KEYS) => (box ? [...box.querySelectorAll(q)].filter(seen) : []);
const goTo = (n) => { if (!n) return false; n.focus({ preventScroll: !n.closest('.panel, .homes, .kid, .gmenu') }); return document.activeElement === n; };
const middle = (n) => { const r = n.getBoundingClientRect(); return r.left + r.width / 2; };
const isTyping = (a) => /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);

// The closest box in the direction of an arrow. What is in the same row (or column) goes first. from, list: { left, top, right, bottom }. Gives its place in the list, or -1.
export function nearest(from, list, key) {
  const flat = /Left|Right/.test(key), sign = /Left|Up/.test(key) ? -1 : 1;
  const turn = (r) => (flat ? { at: (r.left + r.right) / 2, lo: r.top, hi: r.bottom } : { at: (r.top + r.bottom) / 2, lo: r.left, hi: r.right });
  const a = turn(from); let best = -1, least = Infinity;
  list.forEach((r, i) => {
    const b = turn(r), ahead = sign * (b.at - a.at); if (ahead < 5) return;
    const gap = Math.max(b.lo - a.hi, a.lo - b.hi), cost = ahead + (gap > -4 ? 200 + 2 * gap : 0) + .3 * Math.abs((b.lo + b.hi - a.lo - a.hi) / 2);
    if (cost < least) { least = cost; best = i; }
  });
  return best;
}
const near = (from, list, key) => { const others = list.filter((n) => n !== from); return others[nearest(from.getBoundingClientRect(), others.map((n) => n.getBoundingClientRect()), key)]; };

// Is the cursor on the first line you see? A long line wraps, and only a copy of the text with the same shape can tell where
function onTopLine(box) {
  const at = box.selectionStart, v = box.value; if (at !== box.selectionEnd || v.slice(0, at).includes('\n')) return false;
  const css = getComputedStyle(box), copy = document.createElement('div'), mark = document.createElement('span'); mark.textContent = '\u2060';
  for (const k of ['font', 'letterSpacing', 'padding', 'border']) copy.style[k] = css[k];
  Object.assign(copy.style, { position: 'fixed', top: 0, left: 0, visibility: 'hidden', boxSizing: 'border-box', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', width: `${box.clientWidth + 2 * parseFloat(css.borderLeftWidth)}px` });
  copy.append(v.slice(0, at), mark, v.slice(at)); document.body.append(copy);
  const top = copy.getBoundingClientRect().top + parseFloat(css.borderTopWidth) + parseFloat(css.paddingTop), r = mark.getBoundingClientRect(), on = r.top < top + r.height / 2;
  copy.remove(); return on;
}

// pals(): every pal · stand(p): what you see of it (its house, or the pal) · menus: [{ el, close(), quiet }], the small windows (quiet: nothing in it to use, so the arrows go on as usual)
export function setupKeys({ pals, stand, selected, select, wheel, openWheel, openLog, chat, manager, menus, wide, isNew, guide, used }) {
  const prompt = $('prompt'), body = document.body, kb = () => body.classList.contains('kb');
  const palOf = (n) => pals().find((p) => p.wrap === n || p.house === n);
  const row = () => [...all($('homes'), '.house'), ...all($('yard'), '.pet-wrap, .kid').sort((a, b) => middle(a) - middle(b))];
  const inOrder = () => row().map(palOf).filter(Boolean);
  const topRow = () => all(document.querySelector('.hud')), corners = () => [$('manager'), $('shopfront')].filter(seen);
  const toPal = () => { const p = selected() || pals()[0]; return goTo(p ? stand(p) : prompt); };
  const cardOf = (p) => [...$('askdock').children].find((c) => c._beside === p) || $('askdock').firstElementChild;
  const ownOf = (p) => all(stand(p), '.vac, .pal-stop');
  const sends = () => [$('nowBtn'), $('go')].filter(seen);
  const who = () => all($('seg')).find((n) => n.classList.contains('on')), above = () => goTo(all($('queued'))[0]) || goTo(all($('tipCard'))[0]) || toPal();
  const menu = () => menus.find((m) => !m.quiet && seen(m.el)), openMenu = () => menu() || menus.find((m) => seen(m.el));
  const lists = (a) => a.nextElementSibling?.matches('[data-folders]') && seen(a.nextElementSibling);   // a folder box with a ▾ list: ↓ opens that
  const side = () => [$('logpanel'), $('shop'), $('managerPanel'), $('book')].filter(seen);
  const closeSide = (at) => {                                                  // the one you are in, else any
    const open = side(), p = open.find((x) => x.contains(at)) || open[0]; if (!p) return false;
    if (p === $('managerPanel')) manager.close(); else if (p === $('book')) guide.close(); else { const at = p === $('shop') && p.getAttribute('aria-label') === 'Shop' && [$('shopfront'), $('shopBtn')].find(seen); p.hidden = true; goTo(at) || toPal(); }   // (Dress up goes back to the pal)
    return true;
  };

  function numbers() {
    for (const n of document.querySelectorAll('[data-num]')) delete n.dataset.num;
    inOrder().slice(0, 9).forEach((p, i) => { for (const n of [p.wrap.querySelector('.label .name'), p.house?.querySelector('.house-name')]) if (n) n.dataset.num = i + 1; });
  }
  function useKeys() { if (!kb()) body.classList.add('kb'); numbers(); }
  document.addEventListener('pointerdown', () => { body.classList.remove('kb'); hint(); }, true);

  // If what you were on is gone (a card was answered, a pal moved into its house), carry on somewhere sensible: never nowhere
  let was = null;
  document.addEventListener('focusin', (e) => {
    const panel = e.target.closest('.panel, .gmenu'), p = palOf(e.target);
    was = panel ? { panel, i: all(panel).indexOf(e.target) } : null;
    if (kb() && p && p !== selected() && !wheel.isOpen() && !body.classList.contains('touring')) select(p);
    hint();
  });
  setInterval(() => {
    if (!kb() || $('gate').open || document.activeElement !== body || wheel.isOpen() || !document.hasFocus() || body.classList.contains('touring')) return;
    const list = was && seen(was.panel) ? all(was.panel) : [];
    if (list.length) goTo(list[Math.min(was.i, list.length - 1)] || list[0]); else toPal();
    numbers();
  }, 150);

  function arrow(e, a, key) {                                                  // true: the arrow was ours
    const up = key === 'ArrowUp', down = key === 'ArrowDown', flat = !up && !down, step = key === 'ArrowLeft' ? -1 : 1;
    const inText = a.tagName === 'INPUT' || a.tagName === 'TEXTAREA', m = menu();
    const leavesText = () => !flat && (a.tagName === 'INPUT' || (up ? a.selectionStart === 0 : a.selectionEnd === a.value.length));
    if (m) { if (inText && flat) return false; goTo(m.el.contains(a) ? near(a, all(m.el), key) : all(m.el)[0]); return true; }
    if (seen($('shop')) && (a === document.body || a.id === 'shopfront' || a.id === 'shopBtn')) return goTo($('items').querySelector('.item.on, .item'));   // you opened it with the mouse
    const panel = a.closest('.panel');
    if (panel) {
      if (down && lists(a)) return false;
      if ((inText && !leavesText()) || (a.tagName === 'SELECT' && !flat) || (a.id === 'entries' && !flat)) return false;   // (they use the arrow themselves)
      goTo(near(a, all(panel), key)); return true;
    }
    const card = a.closest('.askcard');
    if (card) {
      if (inText && flat) return false;
      const n = near(a, all(card), key) || (flat && near(a, all($('askdock')), key));
      if (n) goTo(n); else if (up) goTo(topRow()[0]); else if (down) goTo(card._beside ? stand(card._beside) : null) || toPal();
      return true;
    }
    if (a.closest('.tipcard')) { if (flat) goTo(near(a, all($('tipCard')), key)); else if (up) toPal(); else goTo(prompt); return true; }
    if (a.closest('.hud')) { if (flat) goTo(near(a, topRow(), key)); else if (down) goTo(all($('askdock'))[0]) || toPal(); return true; }
    if (a.id === 'manager' || a.id === 'shopfront') { if (flat) { if (step > 0 && a.id === 'manager') goTo(prompt); else if (step < 0 && a.id === 'shopfront') goTo(sends().at(-1)); } else if (up) goTo(isNew() ? $('cwd') : prompt); return true; }
    if (a === prompt) {
      if (!$('suggest').hidden) return false;                                  // the list of commands and tags has its own arrows
      const v = a.value, start = !a.selectionStart && !a.selectionEnd, end = a.selectionStart === v.length && a.selectionEnd === v.length;
      if (wide.on()) return false;
      if (up && onTopLine(a)) return goTo(who()) || above();
      if (down && end) return goTo(isNew() ? $('cwd') : corners()[0]) || true;
      if (flat && !e.repeat && (step > 0 ? end : start)) return goTo(step > 0 ? sends()[0] : corners().find((n) => n.id === 'manager'));   // (a key you hold down stops at the end of your text)
      return false;
    }
    if (a === $('cwd')) { if (up) return goTo(prompt); if (down && !lists(a)) return goTo(corners()[0]) || true; return false; }   // (↓ opens the folder list)
    if (a.closest('#seg')) {                                                   // who the message is for: ← and → pick somebody else
      if (flat) { const seg = all($('seg')), to = seg[seg.indexOf(a) + step]; if (to) { to.click(); goTo(to); } } else if (up) above(); else goTo(prompt);
      return true;
    }
    if (sends().includes(a) && flat) {                                         // the buttons that send
      const list = [prompt, ...sends(), corners().find((n) => n.id === 'shopfront')]; goTo(list[list.indexOf(a) + step]); return true;
    }
    if (a.closest('.dock')) { if (flat) goTo(near(a, all(document.querySelector('.dock')), key)); else if (up && !a.closest('.cwd')) toPal(); else goTo(prompt); return true; }
    const p = palOf(a), mine = palOf(a.closest('.house, .pet-wrap')), houses = all($('homes'), '.house');
    if (mine && !p && !a.classList.contains('kid')) {                          // on one of a pal's own buttons
      if (flat) goTo(near(a, all(stand(mine), '.role, .vac, .pal-stop'), key)); else if (up) goTo(stand(mine));
      else goTo(near(a, ownOf(mine), key)) || (mine.house && goTo(houses[houses.indexOf(mine.house) + 1])) || goTo(prompt);
      return true;
    }
    const list = row(), i = list.indexOf(a);
    if (i < 0) { toPal(); return true; }
    if (flat) { goTo(p?.house ? (step > 0 ? list.find((n) => !n.classList.contains('house')) : null) : list[i + step]); return true; }
    if (down && p && goTo(ownOf(p)[0])) return true;
    if (p?.house && goTo(houses[houses.indexOf(a) + (up ? -1 : 1)])) return true;
    if (up) { const c = p && cardOf(p); goTo(c ? all(c)[0] : topRow()[0]); } else goTo(prompt);
    return true;
  }

  document.addEventListener('keydown', (e) => {
    if ($('gate').open || e.defaultPrevented || e.isComposing || e.keyCode === 229 || wheel.isOpen() || body.classList.contains('touring')) return;
    const a = document.activeElement, typing = isTyping(a), p = palOf(a), mine = () => { useKeys(); e.preventDefault(); e.stopImmediatePropagation(); hint(); };
    if (e.key === 'Tab') {
      if (a === prompt && $('suggest').hidden && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) { wide.set(!wide.on()); return mine(); }   // (Shift+Tab still leaves the box)
      if (!e.shiftKey && p && side().length) { goTo(all(side()[0], '#entries, .item.on, .item')[0] || all(side()[0])[0]); return mine(); }
      useKeys(); return;
    }
    if (e.metaKey || e.ctrlKey) return;
    if (/^Arrow/.test(e.key)) {
      if (e.shiftKey || e.altKey) return;
      if (arrow(e, a, e.key)) mine();
      return;
    }
    if (e.key === 'Escape') {                                                  // Esc closes. It never moves you into the message box, where Esc can mean "No"
      if (a === prompt && !$('suggest').hidden) return;
      const m = openMenu();
      if (wide.on()) wide.set(false);
      else if (a.matches('.role-edit, .gm-row .gm-input')) return;             // (these cancel by themselves)
      else if (m) m.close();
      else if (closeSide(a)) { /* that was it */ }
      else if ((a === body || a === prompt || a.closest('.keytarget')) && $('askdock').querySelector('.askcard.perm')) return;   // it says No (app.js)
      else toPal();
      return mine();
    }
    if (menu() || typing || e.altKey) { if (a === $('cwd') && e.key === 'Enter') { goTo(prompt); mine(); } return; }
    if (e.key === 'Enter' || e.key === ' ') {
      if (sends().includes(a)) { mine(); if (!e.repeat) { a.click(); goTo(prompt); } return; }   // (sent: ready for the next message)
      if (e.repeat) { if (p) mine(); return; }
      if (p && e.key === 'Enter') { mine(); openWheel(p); }
      else if (p) { if ($('logpanel').hidden) { select(p); openLog(); } else $('logpanel').hidden = true; goTo(stand(p)); mine(); }   // a quick look, and Space again puts it away
      else if (a.classList.contains('kid')) { a.click(); mine(); }
      else if (a.id === 'entries') mine();                                     // (must not answer a card)
      return;
    }
    if (e.key === '?') { help(); return mine(); }
    if (/^[1-9]$/.test(e.key)) { const q = inOrder()[e.key - 1]; if (q) goTo(stand(q)); return mine(); }
    if (e.key.length === 1 && a.closest('#book')) guide.typing();             // (in the book your letters search)
    else if (e.key.length === 1 && !a.closest('#managerPanel, #shop')) { if (p) chat(p); else goTo(prompt); }   // the letter itself still lands in the box
  }, true);

  // ---------- the line in the message box that says what the keys do right now, and the full list (?) ----------
  const cap = (...keys) => keys.map((t) => Object.assign(document.createElement('kbd'), { textContent: t }));
  let said = '';
  function hint() {
    const a = document.activeElement, say = (...parts) => {
      const key = JSON.stringify(parts); if (key === said) return; said = key;
      $('tip').replaceChildren(...parts.flatMap(([keys, text], i) => [...(i ? [document.createElement('i')] : []), ...cap(...keys), text]));
    }, four = ['←', '↑', '→', '↓'];
    if (!pals().length) return say();
    if (wheel.isOpen()) return say([four, 'aim'], [['⏎'], 'do it'], [['a…'], 'just type'], [['esc'], 'close']);
    if (wide.on()) return say([['⏎'], 'send'], [['tab'], 'make it small']);
    if (!kb()) return say([['↑'], a === prompt ? 'Ask / New pal' : 'to the pals']);
    if (menu()) return say([['↑', '↓'], 'choose'], [['⏎'], 'do it'], [['esc'], 'close']);
    if (a.closest('.askcard')) return say([['←', '→'], 'choose'], [['⏎'], 'answer'], [['↓'], 'back to the pal']);
    if (a.closest('.panel')) return say([four, 'move'], [['⏎'], 'do it'], [['esc'], 'close']);
    if (palOf(a)) return say([['←', '→'], 'pals'], [['⏎'], 'wheel'], [['space'], 'Log'], [['a…'], 'just type'], [['?'], 'all keys']);
    if (a === prompt) return a.value ? say([['⏎'], 'send'], [['shift', '⏎'], 'new line'], [['↑'], 'Ask / New pal']) : say([['tab'], 'bigger'], [['↑'], 'Ask / New pal'], [['←'], 'Manager'], [['→'], 'send, Shop'], ...(isNew() ? [[['↓'], 'folder']] : []));
    if (sends().includes(a)) return say([['⏎'], 'do it'], [['←'], 'back'], [['→'], a === sends().at(-1) ? 'Shop' : 'next']);
    if (a.closest('#seg')) return say([['←', '→'], 'Ask / New pal'], [['↓'], 'write'], [['↑'], 'pals']);
    say([four, 'move'], [['⏎'], 'do it'], [['esc'], 'to the pals']);
  }
  for (const ev of ['keyup', 'input', 'pointerup']) document.addEventListener(ev, () => hint());
  setInterval(hint, 500);                                                      // (menus and panels also open and close by themselves)

  const card = $('keysCard'), LIST = [
    [[['←', '↑', '→', '↓'], 'Go to what is there'], [['⏎'], 'Open it or do it'], [['esc'], 'Close, back to the pal'], [['a…'], 'Just type: it goes to the pal you picked']],
    'On a pal', [[['⏎'], 'Its wheel'], [['space'], 'A quick look at its Log'], [['1', '–', '9'], 'Jump to that pal'], [['↑'], 'Its question, if it asks one'], [['↓'], 'Its Stop or Give vacation button, then the message box']],
    'In the wheel', [[['1', '–', '8'], 'Do that action right away'], [['0'], 'Pet it']],
    'In the message box', [[['↑'], 'On the first line: to Ask, 📣 group and ✨ New pal. ← → picks, ↓ goes back'], [['→'], 'At the end of your text: to Send now and Go!, then the Shop'], [['←'], 'At the start of your text: to the Manager'], [['↓'], 'Folder, Manager and Shop'], [['shift', '⏎'], 'A new line'], [['ctrl', '⏎'], 'Send now'], [['tab'], 'Bigger writing view, and small again'], [['⏎'], 'Empty box: Allow the first question'], [['esc'], 'Empty box: No to the first question']],
  ];
  function help(open = card.hidden) {
    const inside = card.contains(document.activeElement); card.hidden = !open;
    if (open) used('keys');
    if (!open) { if (inside) $('keysBtn').focus({ preventScroll: true }); return; }
    const line = ([keys, text]) => { const p = document.createElement('p'), k = document.createElement('span'), b = document.createElement('b'); k.append(...cap(...keys)); b.textContent = text; p.append(k, b); return p; };
    const done = Object.assign(document.createElement('button'), { type: 'button', className: 'chip', textContent: 'Got it', onclick: () => help(false) });
    card.replaceChildren(Object.assign(document.createElement('div'), { className: 'gm-head', textContent: '⌨️ Everything with the keyboard' }),
      ...LIST.flatMap((x) => (typeof x === 'string' ? [Object.assign(document.createElement('h4'), { textContent: x })] : x.map(line))), done);
    const r = $('keysBtn').getBoundingClientRect();
    card.style.top = `${r.bottom + 8}px`; card.style.left = `${Math.max(8, Math.min(r.right - card.offsetWidth, innerWidth - card.offsetWidth - 8))}px`;
    done.focus({ preventScroll: true });
  }
  menus.push({ el: card, close: () => help(false) });
  $('keysBtn').onclick = () => help();
  document.addEventListener('click', (e) => { const path = e.composedPath(); if (!card.hidden && !path.includes(card) && !path.includes($('keysBtn'))) help(false); });
  hint();
  return { hint };
}
