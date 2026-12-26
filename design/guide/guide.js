// The guide: a short tour, tips, and a book (or a search window). The words are in content.js, the pretend app is mock.js.
// Three options share this file: ?o=book (A), ?o=tips (B), ?o=both (C)
const G = window.GUIDE, KIND = new URLSearchParams(location.search).get('o') || 'both';
const HAS = { book: KIND !== 'tips', tips: KIND !== 'book' };
const pageOf = (id) => G.pages.find((p) => p.id === id), chapterOf = (p) => G.chapters.find((c) => c.id === p.in);
const here = (p) => p.on !== 'computer' || !touch.matches, stampable = (p) => p.stamp !== false && here(p);
const stamps = new Set(), told = new Set(), fresh = new Set(), done = new Set();   // tried · tips you had · new pages · full chapters
let tipsOn = true;

// ---------- the button ----------
const opener = btn('hudbtn', HAS.book ? '📖' : '🐾', (e) => { e.stopPropagation(); App.hud(false); toggle(); }, { id: 'bookBtn', title: HAS.book ? 'Guide book' : 'Ask the guide', ariaLabel: HAS.book ? 'Guide book' : 'Ask the guide' });
opener.dataset.name = 'Guide'; $('keysBtn').before(opener);
const bump = () => { const at = first('#bookBtn') || $('logo'); if (!calm.matches) at.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], { duration: 420, easing: 'ease-out' }); App.float(at, ['🐾']); };

// ---------- stamps: you get one by using something, wherever you do it ----------
App.used = (id) => {
  tour?.used(id); if (tip?.page === id) closeTip();
  const p = pageOf(id); if (!p || !stampable(p) || stamps.has(id)) return;
  stamps.add(id); const c = chapterOf(p);
  if (HAS.book) {
    if (book.hidden) bump(); draw(id);
    if (!done.has(c.id) && G.pages.every((q) => q.in !== c.id || !stampable(q) || stamps.has(q.id))) { done.add(c.id); setTimeout(() => { App.addCoins(10); App.toast(`${c.icon} ${c.name}: all stamps! 🪙 10`); App.float(book.hidden ? opener : book, ['⭐', '🪙', '⭐']); draw(); }, 700); }
  }
};
const stampOf = (p, big) => {                                                  // a postmark, or the empty place for it
  if (!stampable(p)) return null;
  const on = stamps.has(p.id), n = el('span', { className: `stamp${big ? ' big' : ''}${on ? ' on' : ''}` }, on || !big ? el('span', { textContent: on ? p.icon : '' }) : el('small', { textContent: 'Try it, get a stamp' }));
  n.setAttribute('role', 'img'); n.setAttribute('aria-label', on ? 'Tried it' : 'Not tried yet'); n.style.setProperty('--turn', `${(p.id.length * 37) % 26 - 13}deg`); return n;
};

// ---------- finding a page ----------
const flat = (s) => s.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim();
function search(q) {
  const words = flat(q).split(' ').filter(Boolean); if (!words.length) return [];
  const score = (p) => words.reduce((sum, w) => {
    const hit = (s, n) => { const t = ` ${flat(s)}`; return t.includes(` ${w}`) ? n : w.length > 2 && t.includes(w) ? n / 4 : 0; };
    const s = hit(p.name, 8) + hit(p.find || '', 5) + hit(p.say, 3) + hit(p.more.join(' '), 1); return s ? sum + s : -99;
  }, 0);
  return G.pages.map((p) => [score(p), p]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, p]) => p);
}

// ---------- the book (A and C) ----------
let chapter = G.chapters[0].id, page = null, query = '', back = null;
const book = el('section', { className: 'panel book', id: 'book', hidden: true, ariaLabel: 'Guide book' });
const find = el('input', { type: 'search', placeholder: 'Search: stop, phone, coins…', ariaLabel: 'Search the guide', autocomplete: 'off', enterKeyHint: 'search' });
const tabs = el('nav', { className: 'booktabs', ariaLabel: 'Chapters' }), sheet = el('div', { className: 'sheet' }), count = el('span', { className: 'bookcount' });
book.append(tabs, el('div', { className: 'loghead' }, el('h3', { textContent: '📖 Guide book' }), count, btn('x', '✕', () => closeBook(), { ariaLabel: 'Close the guide book' })), el('div', { className: 'bookfind' }, find), sheet);
find.oninput = () => { query = find.value; page = null; draw(); };
const showBtn = (p) => (!here(p) ? el('p', { className: 'elsewhere', textContent: '💻 This one is on your computer.' }) : p.at || p.demo ? btn('go showme', '▶ Show me', () => showMe(p)) : '');
const row = (p, note) => {
  const b = btn('bookrow', '', () => { go(p.id); }); b.dataset.id = p.id; b.style.setProperty('--c', chapterOf(p).color);
  b.append(el('span', { className: 'e', textContent: p.icon }), el('span', { className: 't' }, el('b', { textContent: p.name }), note && el('small', { textContent: note }), fresh.has(p.id) && el('em', { textContent: 'New' })), stampOf(p) || ''); return b;
};
function go(id) { page = id; if (id) { chapter = pageOf(id).in; fresh.delete(id); told.add(id); } turn(); draw(); (sheet.querySelector('.title') || sheet.querySelector('button'))?.focus({ preventScroll: true }); sheet.scrollTop = 0; }
const turn = () => { if (!calm.matches) sheet.animate([{ transform: 'perspective(1200px) rotateY(-16deg)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' }); };
function draw(stamped) {
  if (!HAS.book) return;
  const total = G.pages.filter(stampable).length; count.textContent = `🐾 ${stamps.size} of ${total}`; count.title = 'Stamps: features you tried';
  const was = document.activeElement, at = was?.dataset?.id;
  tabs.replaceChildren(...G.chapters.map((c) => {
    const b = btn(`tab${c.id === chapter && !query ? ' on' : ''}`, '', () => { chapter = c.id; page = null; query = find.value = ''; turn(); draw(); tabs.querySelector('.on').focus({ preventScroll: true }); sheet.scrollTop = 0; }); b.dataset.id = c.id; b.style.setProperty('--c', c.color);
    b.setAttribute('aria-current', String(c.id === chapter && !query)); b.append(el('span', { textContent: c.icon }), el('b', { textContent: c.name })); if (done.has(c.id)) b.append(el('i', { textContent: '⭐', title: 'All stamps' })); if (G.pages.some((p) => p.in === c.id && fresh.has(p.id))) b.append(el('em', { title: 'Has a new page' })); return b;
  }));
  const p = page && pageOf(page), c = G.chapters.find((x) => x.id === chapter); sheet.style.setProperty('--c', c.color);
  if (query.trim() && !p) {
    const hits = search(query);
    sheet.replaceChildren(...(hits.length ? hits.slice(0, 8).map((x) => row(x, x.say.replaceAll('**', ''))) : [el('div', { className: 'none' }, el('b', { textContent: 'Nothing found' }), el('p', { textContent: 'Try one word, like "stop", "log" or "phone". Or pick a chapter.' }))]));
  } else if (p) {
    const list = G.pages.filter((x) => x.in === p.in), i = list.indexOf(p), s = stampOf(p, true); if (stamped === p.id) s?.classList.add('fresh');
    sheet.replaceChildren(btn('chip bookback', query.trim() ? '← Results' : `← ${c.name}`, () => { page = null; turn(); draw(); (sheet.querySelector(`[data-id="${p.id}"]`) || find).focus(); }),
      el('div', { className: 'pagetop' }, el('h4', { className: 'title', tabIndex: -1, textContent: `${p.icon} ${p.name}` }), s), el('p', { className: 'say' }, ...rich(p.say)),
      showBtn(p), p.more.length ? el('ul', {}, ...p.more.map((m) => el('li', {}, ...rich(m)))) : '',
      el('div', { className: 'pagefoot' }, i > 0 ? btn('chip', `← ${list[i - 1].name}`, () => go(list[i - 1].id)) : el('span'), i < list.length - 1 ? btn('chip', `${list[i + 1].name} →`, () => go(list[i + 1].id)) : el('span')));
  } else sheet.replaceChildren(el('div', { className: 'chapterhead' }, el('h4', { textContent: `${c.icon} ${c.name}` }), el('p', { textContent: c.say })), ...G.pages.filter((x) => x.in === chapter).map((x) => row(x)));
  if (stamped) sheet.querySelector(`[data-id="${stamped}"] .stamp`)?.classList.add('fresh');
  if (at && !was.isConnected) book.querySelector(`[data-id="${at}"]`)?.focus({ preventScroll: true });
}
function openBook(id) {
  tour?.end(true); closeTip(); App.closeWheel(); App.closeSide(); App.hud(false); App.wide(false); book.hidden = false; opener.setAttribute('aria-expanded', 'true');
  if (id) { query = find.value = ''; go(id); } else { draw(); if (touch.matches) (sheet.querySelector('.title') || tabs.querySelector('.on') || sheet).focus?.({ preventScroll: true }); else { find.focus({ preventScroll: true }); find.select(); } }
}
function closeBook(focus = true) { if (book.hidden) return; book.hidden = true; opener.setAttribute('aria-expanded', 'false'); if (focus) (first('#bookBtn') || $('prompt')).focus({ preventScroll: true }); }

// ---------- ask the guide (B): the same pages, but only a search box, and the answer in a bubble ----------
const ask = el('section', { className: 'panel askguide', id: 'askGuide', hidden: true, ariaLabel: 'Ask the guide' });
function drawAsk(p) {
  if (p) told.add(p.id); const field = el('input', { type: 'search', placeholder: 'What do you want to do?', ariaLabel: 'What do you want to do?', autocomplete: 'off' }), out = el('div', { className: 'asklist' });
  const list = (hits, title) => out.replaceChildren(el('small', { textContent: title }), ...hits.map((x) => { const b = btn('bookrow', '', () => drawAsk(x)); b.style.setProperty('--c', chapterOf(x).color); b.append(el('span', { className: 'e', textContent: x.icon }), el('span', { className: 't' }, el('b', { textContent: x.name }))); return b; }));
  const start = () => list(['task', 'ok', 'log', 'queue', 'vacation'].map(pageOf), 'People often ask'), tipPages = G.pages.filter((x) => x.tip && here(x)), got = tipPages.filter((x) => told.has(x.id) || stamps.has(x.id));
  field.oninput = () => { const hits = search(field.value).slice(0, 6); if (!field.value.trim()) start(); else list(hits, hits.length ? 'I think you mean' : 'I don\'t know that one. Try one word, like "stop" or "phone".'); };
  if (p) out.replaceChildren(btn('chip bookback', '← Ask something else', () => { drawAsk(); }), el('h4', { className: 'title', tabIndex: -1, textContent: `${p.icon} ${p.name}` }), el('p', { className: 'say' }, ...rich(p.say)), showBtn(p), p.more.length ? el('ul', {}, ...p.more.map((m) => el('li', {}, ...rich(m)))) : ''); else start();
  ask.replaceChildren(el('div', { className: 'loghead' }, el('h3', { textContent: '🐾 Ask the guide' }), btn('x', '✕', () => closeAsk(), { ariaLabel: 'Close' })), el('div', { className: 'askrow' }, face(), field), out,
    el('div', { className: 'stickers' }, el('small', { textContent: `Tips found: ${got.length} of ${tipPages.length}` }), el('div', {}, ...tipPages.map((x) => { const on = got.includes(x), s = el('span', { className: `sticker${on ? ' on' : ''}`, textContent: on ? x.icon : '?' }); s.setAttribute('role', 'img'); s.setAttribute('aria-label', on ? x.name : 'Not found yet'); return s; }))));
  if (p) out.querySelector('.title').focus({ preventScroll: true }); else if (!touch.matches) field.focus({ preventScroll: true });
}
function openAsk(id) { tour?.end(true); closeTip(); App.closeWheel(); App.closeSide(); App.hud(false); App.wide(false); ask.hidden = false; drawAsk(id && pageOf(id)); }
function closeAsk(focus = true) { if (ask.hidden) return; ask.hidden = true; if (focus) (first('#bookBtn') || $('prompt')).focus({ preventScroll: true }); }

const open = (id) => (HAS.book ? openBook(id) : openAsk(id));
const toggle = () => { if (!book.hidden) closeBook(); else if (!ask.hidden) closeAsk(); else open(); };
App.explain = (word) => { const hit = word && search(word)[0]; if (word && !hit) App.toast(`No page about "${word}"`); open(hit?.id); };   // "/explain phone" goes straight to a page

// ---------- a copy of the guide pal, for the tour and the tips ----------
const guidePet = () => copyPet(App.pal('Guide'));
const face = () => { const f = el('span', { className: 'guideface' }, guidePet()); f.setAttribute('aria-hidden', 'true'); return f; };

// ---------- tips: one at a time, once, and only when nothing else asks for your attention ----------
let tip = null;
const quiet = () => tipsOn && HAS.tips && !tour && !tip && book.hidden && ask.hidden && $('wheel').hidden && $('logpanel').hidden && !$('askdock').children.length;
App.moment = (when, where, pal) => {
  const p = G.pages.find((x) => x.tip?.when === when); if (!p || !here(p) || told.has(p.id) || stamps.has(p.id) || !quiet()) return;   // (you already know it, or it would be in the way: maybe next time)
  told.add(p.id); showTip({ page: p.id, where, text: p.tip.text.replaceAll('{pal}', pal?.name || 'This pal'), buttons: [['📖 More', () => open(p.id)], ['Got it', () => closeTip()]] });
};
function showTip({ page, where, text, buttons, wait }) {
  closeTip(); const node = el('div', { className: 'tipcard' }, face(), el('div', {}, el('p', {}, ...rich(text)), el('div', { className: 'tipbtns' }, ...buttons.map(([t, run], i) => btn(`chip${i ? '' : ' main'}`, t, run)))));
  node.setAttribute('role', 'status'); document.body.append(node); tip = { page, node, where, wait }; placeTip(); tip.timer = setInterval(placeTip, 250);
}
function closeTip() { if (!tip) return false; clearInterval(tip.timer); const inside = tip.node.contains(document.activeElement); tip.node.remove(); tip = null; if (inside) $('prompt').focus({ preventScroll: true }); return true; }
function placeTip() { const at = tip.where?.(); beside(tip.node, seen(at) ? at.getBoundingClientRect() : null, tip.node); }
// Next to the thing, where it covers the least of it
function beside(box, r, flip) {
  const w = box.offsetWidth, h = box.offsetHeight, gap = 18, edge = 12, top = 52, cx = (x) => Math.max(edge, Math.min(x, innerWidth - w - edge)), cy = (y) => Math.max(top, Math.min(y, innerHeight - h - edge));
  let at = { x: cx((innerWidth - w) / 2), y: cy((innerHeight - h) * .4) };
  if (r) { const mx = r.left + r.width / 2 - w / 2, my = r.top + r.height / 2 - h / 2, over = (p) => Math.max(0, Math.min(p.x + w, r.right) - Math.max(p.x, r.left)) * Math.max(0, Math.min(p.y + h, r.bottom) - Math.max(p.y, r.top));
    at = [[mx, r.top - h - gap], [r.right + gap, my], [r.left - w - gap, my], [mx, r.bottom + gap]].map(([x, y]) => ({ x: cx(x), y: cy(y) })).reduce((a, b) => (over(b) < over(a) ? b : a)); }
  box.style.left = `${at.x}px`; box.style.top = `${at.y}px`; flip.classList.toggle('flip', !!r && r.left + r.width / 2 > at.x + w / 2 + 1);
}

// ---------- the tour, and "Show me": the guide next to the real thing ----------
const DEMOS = {
  type: { open: (t) => t.ghost(t.step.type[0]), close: (t) => t.ghost(null) },
  practice: { open: (t) => { t.ghost(t.step.type[0]); t.catch = (e) => { if (!t.did && (e.type === 'submit' || (e.type === 'keydown' && e.key === 'Enter' && e.target === $('prompt')))) { e.preventDefault(); e.stopImmediatePropagation(); t.used('practice'); } }; for (const k of ['submit', 'keydown']) addEventListener(k, t.catch, true); }, close: (t) => { t.ghost(null); for (const k of ['submit', 'keydown']) removeEventListener(k, t.catch, true); } },
  new: { open: () => App.setNew(true), close: () => App.setNew(false) },
  card: { open: (t) => {
    const answer = (ok) => { for (const b of t.dock.querySelectorAll('button')) b.disabled = true; t.pet.dataset.action = ok ? 'cheer' : 'idle'; App.float(t.guide, [ok ? '⭐' : '👍']); t.used('practice'); };
    t.dock = el('div', { className: 'askdock tour-dock' }, el('div', { className: 'askcard' }, el('div', { className: 'ask-title' }, '🙋 Your pal would like to ', el('b', { textContent: 'run a command' })), el('pre', { className: 'ask-body', textContent: 'npm install confetti' }), el('div', { className: 'ask-btns' }, btn('ask-yes', '✅ Allow', () => answer(true)), btn('ask-no', '🙅 No', () => answer(false))), el('div', { className: 'ask-more', textContent: 'Practice card: nothing really runs' })));
    t.layer.append(t.dock); }, close: (t) => t.dock?.remove() },
  clickme: { open: (t) => { t.guide.classList.add('clickme'); t.guide.tabIndex = 0; t.guide.setAttribute('role', 'button'); t.guide.ariaLabel = 'Click me'; t.guide.onclick = t.guide.onkeydown = (e) => { if (e.key && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopPropagation(); if (t.did) return; App.openWheel(App.pal('Guide'), false, false); t.at = '#wheel'; App.used('wheel'); t.guide.classList.remove('clickme'); }; }, close: (t) => { App.closeWheel(); t.guide.classList.remove('clickme'); t.guide.onclick = t.guide.onkeydown = null; t.guide.removeAttribute('tabindex'); t.guide.removeAttribute('role'); } },
  wheel: { open: () => App.openWheel(App.selected, false, false), close: () => App.closeWheel() },
  more: { open: () => App.openWheel(App.selected, true, false), close: () => App.closeWheel() },
  log: { open: () => App.openLog(App.pal('Biscuit'), true), close: () => { $('logpanel').hidden = true; } },
  wide: { open: () => App.wide(true), close: () => App.wide(false) },
  settings: { open: () => App.settings(true), close: () => App.settings(false) },
  hud: { open: (t) => { const at = document.querySelector(t.step.at); if ($('hud').contains(at) || !first(t.step.at)) App.hud(true); }, close: () => App.hud(false) },
  house: { open: (t) => { if (!first('.house')) { t.sent = App.pal('Pepper'); App.goHome(t.sent); } }, close: (t) => { if (t.sent) { const had = stamps.has('house'); stamps.add('house'); App.wake(t.sent); if (!had) stamps.delete('house'); t.sent = null; } } },
  tired: { open: (t) => { t.pal = App.selected; t.was = t.pal.tired; t.pal.tired = true; App.act(t.pal, t.pal.action); }, close: (t) => { t.pal.tired = t.was; App.act(t.pal, t.pal.action); } },
  busy: { open: (t) => { t.pal = App.selected; if (!t.pal.busy) { t.fake = true; t.pal.busy = true; App.act(t.pal, 'edit'); } }, close: (t) => { if (t.fake && t.pal.busy) { t.pal.busy = false; App.act(t.pal, 'idle'); } t.fake = false; } },
  acts: { open: async (t) => { const run = t.i; for (const [a, text] of [['run', '💻 Running a command'], ['read', '📖 Reading files'], ['search', '🔍 Searching'], ['edit', '🔨 Editing files'], ['web', '🔭 Looking online']]) { if (tour !== t || t.i !== run || !t.guide.isConnected) return; t.pet.dataset.action = a; t.badge.textContent = text; t.badge.classList.add('show'); await sleep(1800); } }, close: (t) => { t.badge.classList.remove('show'); t.pet.dataset.action = 'idle'; } },
};
let tour = null;
class Tour {
  constructor(steps, { single = null, end } = {}) {
    Object.assign(this, { steps, single, onEnd: end, i: -1 }); closeTip(); App.closeWheel(); App.closeSide(); App.wide(false);
    this.home = App.pal('Guide').wrap; this.home.style.visibility = 'hidden';
    this.layer = el('div', { className: 'tour' }); this.spot = el('div', { className: 'tour-spot' }); this.actor = el('div', { className: 'tour-actor' }); this.guide = el('div', { className: 'tour-guide' }); this.pet = guidePet(); this.badge = el('div', { className: 'tour-act' }); this.guide.append(this.badge, this.pet);
    this.text = el('div', { className: 'tour-text' }); this.text.setAttribute('aria-live', 'polite'); this.dots = el('div', { className: 'tour-dots' }, ...steps.map(() => el('i')));
    this.back = btn('chip', single ? (HAS.book ? '← Back to the book' : '← Back') : '←', () => (single ? this.end(false, true) : this.go(this.i - 1)), { ariaLabel: single ? 'Back' : 'Previous' }); this.nextBtn = btn('chip tour-next', 'Next →', () => (this.i < steps.length - 1 ? this.go(this.i + 1) : this.end()));
    this.bubble = el('div', { className: 'tour-bubble show' }, btn('tour-x', '✕', () => this.end(), { ariaLabel: 'Stop' }), this.text, el('div', { className: 'tour-row' }, this.back, single ? el('span', { className: 'grow' }) : this.dots, this.nextBtn)); this.bubble.setAttribute('role', 'region'); this.bubble.ariaLabel = 'The guide';
    this.actor.append(this.guide, this.bubble); this.layer.append(this.spot, this.actor); document.body.append(this.layer); document.body.classList.add('touring');
    this.onKey = (e) => { if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; const typing = e.target.matches?.('input, textarea') && e.target.value; const run = { ArrowRight: () => (this.single ? 0 : this.nextBtn.click()), ArrowLeft: () => this.go(this.i - 1), Escape: () => this.end() }[e.key]; if (run && !(typing && e.key !== 'Escape')) { e.preventDefault(); e.stopImmediatePropagation(); run(); } };
    addEventListener('keydown', this.onKey, true); this.timer = setInterval(() => this.fit(), 200);
  }
  go(i) {
    if (i < 0 || i >= this.steps.length) return; const from = this.i < 0 ? this.home.querySelector('.pet').getBoundingClientRect() : this.guide.getBoundingClientRect();
    this.close(); this.i = i; this.step = this.steps[i]; this.at = this.step.at; this.did = false; this.pet.dataset.action = 'idle'; (DEMOS[this.step.demo] || {}).open?.(this); this.words((!HAS.book && this.step.ask) || this.step.text);
    const last = i === this.steps.length - 1; this.back.hidden = !this.single && i === 0; this.nextBtn.textContent = this.single ? 'Got it' : last ? 'Done 🎉' : this.step.do ? 'Skip →' : 'Next →'; [...this.dots.children].forEach((d, k) => d.classList.toggle('on', k <= i));
    this.fit(); this.fly(from); (this.step.do === 'wheel' ? this.guide : this.nextBtn).focus({ preventScroll: true });
    const at = first(this.at); at?.closest('.yard') && at.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  words(text) { this.text.replaceChildren(...rich(text)); }
  used(id) { if (this.did || this.step?.do !== id) return; this.did = true; if (this.step.demo === 'practice') { this.ghost(''); App.float($('go'), ['✨', '📨', '✨']); } if (this.step.then) this.words(this.step.then); this.pet.dataset.action = 'cheer'; setTimeout(() => { if (tour === this && this.did) this.pet.dataset.action = 'idle'; }, 1600); this.nextBtn.textContent = 'Next →'; this.fit(); this.nextBtn.focus({ preventScroll: true }); }
  close() { if (this.step) (DEMOS[this.step.demo] || {}).close?.(this); }
  ghost(text) { if (text === null) { this.ghostEl?.remove(); this.ghostEl = null; return; } this.ghostEl ??= this.layer.insertBefore(el('div', { className: 'tour-ghost' }), this.actor); this.ghostEl.textContent = text; }
  fit() {
    const at = this.at === '.tour-guide' ? null : first(this.at), r = at?.getBoundingClientRect(), pad = 8; this.spot.classList.toggle('none', !r);
    Object.assign(this.spot.style, r ? { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + 2 * pad}px`, height: `${r.height + 2 * pad}px` } : { left: '50%', top: '50%', width: 0, height: 0 });
    beside(this.actor, r, this.actor); if (this.ghostEl) { const p = $('prompt').getBoundingClientRect(); this.ghostEl.style.cssText = `left:${p.left}px;top:${p.top}px;width:${p.width}px;height:${p.height}px`; }
  }
  fly(old) { if (calm.matches || !old.width) return; const now = this.guide.getBoundingClientRect(), dx = old.left + old.width / 2 - now.left - now.width / 2, dy = old.bottom - now.bottom; if (Math.hypot(dx, dy) < 4) return; const f = []; for (let k = 0; k <= 16; k++) { const t = k / 16; f.push({ transform: `translate(${dx * (1 - t)}px, ${dy * (1 - t) - Math.sin(t * Math.PI) * 70}px)` }); } this.guide.animate(f, { duration: 480 }); }
  end(silent, backTo) { if (tour !== this) return; this.close(); tour = null; clearInterval(this.timer); removeEventListener('keydown', this.onKey, true); this.layer.remove(); this.home.style.visibility = ''; document.body.classList.remove('touring'); if (backTo) return open(this.single); if (!silent) { $('prompt').focus({ preventScroll: true }); this.onEnd?.(); } }
}
const play = (steps, more) => { tour?.end(true); closeBook(false); closeAsk(false); tour = new Tour(steps, more); tour.go(0); };
const showMe = (p) => play([{ at: p.at, demo: p.demo, type: p.type, text: p.say }], { single: p.id });
const firstTour = () => play(G.tour);
// "Let the guide tell me": the same player, with the lines newsTour() in update.mjs makes today
App.tellNews = () => play([{ text: "Psst! There is a **new version** of Claude Pals! 🎁 Here's the short story." }, { text: 'The manager tells you about your day: **/summarize** says in a few plain sentences what needs you.' }, { text: "Say bye warns you when a pal isn't done yet." }, { at: '#newsBtn', demo: 'hud', text: 'Want it? Click this sign and press **Update now**. I do the rest!' }], { end: () => { fresh.add('day'); fresh.add('bye'); draw(); } });

// ---------- the first visit: an offer, not a tour that starts by itself ----------
function hello() {
  const where = () => App.pal('Guide').el;
  if (HAS.tips) showTip({ where, text: "Hi, I'm your **guide**! Shall I show you around? It takes less than a minute.", buttons: [['🐾 Show me', firstTour], ['Not now', () => closeTip()]] });
  else showTip({ where, text: "Hi, I'm your **guide**! Everything you can do here is in my **book**. Every page can show you how.", buttons: [['📖 Open the book', () => openBook()], ['Not now', () => closeTip()]] });
}

// ---------- keyboard, by the app's own rules: arrows go to what you see, Enter opens it, Esc closes it (as in public/keys.js) ----------
function nearest(a, list, key) {
  const side = /Left|Right/.test(key), sign = /Left|Up/.test(key) ? -1 : 1, box = (n) => { const r = n.getBoundingClientRect(); return side ? { at: (r.left + r.right) / 2, lo: r.top, hi: r.bottom } : { at: (r.top + r.bottom) / 2, lo: r.left, hi: r.right }; }, f = box(a);
  let best = null, least = 1e9; for (const n of list) { if (n === a) continue; const b = box(n), ahead = sign * (b.at - f.at); if (ahead < 5) continue; const gap = Math.max(b.lo - f.hi, f.lo - b.hi), cost = ahead + (gap > -4 ? 200 + 2 * gap : 0) + .3 * Math.abs((b.lo + b.hi - f.lo - f.hi) / 2); if (cost < least) { least = cost; best = n; } } return best;
}
const buttons = (box) => [...box.querySelectorAll('button:not(:disabled), input')].filter(seen);
document.addEventListener('keydown', (e) => {
  if (tour || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
  const a = document.activeElement, prompt = $('prompt'), panel = [book, ask].find((x) => !x.hidden), inPanel = panel?.contains(a), mine = (n) => { if (n) n.focus({ preventScroll: !inPanel }); document.body.classList.add('kb'); e.preventDefault(); };
  if (e.key === 'Escape') {
    if (document.body.classList.contains('writing')) App.wide(false); else if (App.closeWheel(true) || App.closeSide()) { /* that was it */ } else if (panel) { if (a.type === 'search' && a.value) { a.value = ''; a.dispatchEvent(new Event('input')); } else { closeBook(); closeAsk(); } } else if (!closeTip()) App.stand(App.selected).focus();
    return mine();
  }
  if (e.key === 'Tab' && a === prompt && !e.shiftKey) { $('wideBtn').click(); return mine(); }
  if (e.key === 'Enter' && inPanel && a.type === 'search') { panel.querySelector('.bookrow')?.click(); return mine(); }
  if (!$('wheel').hidden && /^Arrow/.test(e.key)) return mine(nearest(a, [...$('wheel').querySelectorAll('.slot')], e.key));
  if (/^Arrow/.test(e.key)) {
    if (inPanel) { if (a.type === 'search' && !/Up|Down/.test(e.key)) return; return mine(nearest(a, buttons(panel), e.key)); }
    const pals = App.pals.map(App.stand).filter(seen).sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left), i = pals.indexOf(a), up = e.key === 'ArrowUp', down = e.key === 'ArrowDown', card = $('askdock').querySelector('button');
    if (a === prompt) { if (up && !a.selectionStart) return mine(tip?.node.querySelector('button') || card || App.stand(App.selected)); if (down && a.selectionEnd === a.value.length) return mine(first('#manager')); return; }
    if (tip?.node.contains(a)) return mine(up ? App.stand(App.selected) : down ? prompt : nearest(a, buttons(tip.node), e.key));
    if (i >= 0) return mine(up ? card || first('.hud button') : down ? prompt : pals[i + (e.key === 'ArrowLeft' ? -1 : 1)]);
    const area = a.closest?.('.askcard, .hud, .gmenu'); if (area) return mine(nearest(a, buttons(area), e.key) || (down ? App.stand(App.selected) : null));
    if (a === document.body || a.closest?.('.dock, #manager, #shopfront')) return mine(up || a === document.body ? prompt : nearest(a, [...buttons(document.querySelector('.dock')), $('manager'), $('shopfront')].filter(seen), e.key));
    return;
  }
  if (e.key === 'Enter' || e.key === ' ') { const p = App.pals.find((x) => App.stand(x) === a); if (p) { App.tap(p); mine(); } return; }
  if (e.key.length === 1 && !/^(INPUT|TEXTAREA)$/.test(a.tagName)) (inPanel ? panel.querySelector('input') : prompt)?.focus();   // just type: in the book it searches, elsewhere it is a message
}, true);
document.addEventListener('pointerdown', () => document.body.classList.remove('kb'), true);
new ResizeObserver(() => { if (tip) placeTip(); }).observe(document.body);

// ---------- 💡 Tips in the settings ----------
if (HAS.tips) {
  const s = btn('switch', '', (e) => { e.stopPropagation(); tipsOn = !tipsOn; s.setAttribute('aria-checked', String(tipsOn)); if (!tipsOn) closeTip(); }, { id: 'tipsBtn' }); s.setAttribute('role', 'switch'); s.setAttribute('aria-checked', 'true');
  s.append(el('span', { className: 'e', textContent: '💡' }), el('span', {}, el('b', { textContent: 'Tips' }), el('small', { textContent: 'The guide comes by when something is new to you' })), el('i')); $('weatherBtn').after(s);
}
document.body.append(book, ask); draw();

// ---------- the dark bar: belongs to the demo, not to the app ----------
const NAMES = { book: 'A · Guide book', tips: 'B · Short tour + tips', both: 'C · Tour, tips and book' };
const reset = (after) => { location.hash = after ? 'later' : ''; location.reload(); };
const scenes = el('div', { className: 'scenes', hidden: true }, ...[
  ['🔨 A pal starts working', () => App.send('Fix the login bug')], ['🚩 A pal has news', () => { const p = App.pal('Mochi'); App.wake(p); App.finish(p, 'The menu is ready. Do you want it on the left?'); }], ['😴 A pal goes home for a nap', () => App.goHome(App.pal('Pepper'))], ['🥵 A memory fills up', () => App.tire(App.pal('Biscuit'))],
  ['✍️ You type a long message', () => { App.select(App.pal('Biscuit')); const b = $('prompt'); b.value = 'Please look at the login page. The error message is hard to read on a phone, the button is too small, and the password field should say what is wrong.'; b.focus(); b.dispatchEvent(new Event('input')); }], ['🏷️ You name another pal', () => { App.select(App.pal('Biscuit')); const b = $('prompt'); b.value = 'Use the colours Mochi picked '; b.focus(); b.dispatchEvent(new Event('input')); }], ['🪙 You can buy a first hat', () => { App.coins = 5; App.addCoins(5); clearTimeout(0); App.moment('afford', () => first('#shopfront, #shopBtn')); }],
  ['🎁 There is an update', () => { App.news(); App.toast(first('#newsBtn') ? '🎁 Look next to the logo' : '🎁 Tap the logo'); }], ['🗓️ You come back a week later', () => reset(true)], ['↺ Start over: first visit', () => reset(false)],
].map(([t, run]) => btn('', t, () => { scenes.hidden = true; tour?.end(true); closeBook(false); closeAsk(false); App.closeWheel(); App.closeSide(); run(); })));
const make = btn('', '🎬 Make it happen ▾', () => { scenes.hidden = !scenes.hidden; make.setAttribute('aria-expanded', String(!scenes.hidden)); });
document.body.append(el('div', { className: 'demobar' }, el('a', { href: 'index.html', textContent: '← All options', ariaLabel: 'All options' }), ...Object.keys(NAMES).map((k) => { const a = el('a', { href: `demo.html?o=${k}`, textContent: NAMES[k], className: k === KIND ? 'on' : '' }); a.dataset.short = NAMES[k][0]; a.setAttribute('aria-label', NAMES[k]); return a; }), make, scenes));
document.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.demobar')) scenes.hidden = true; }, true);
document.title = `Guide demo: ${NAMES[KIND]}`;

if (location.hash === '#later') { for (const id of ['task', 'queue', 'stop', 'wheel', 'ok', 'log', 'house', 'coins', 'wide']) { stamps.add(id); told.add(id); } fresh.add('day'); draw(); $('prompt').focus({ preventScroll: true }); }
else if (location.hash.startsWith('#page=')) open(location.hash.slice(6)); else setTimeout(hello, 500);
