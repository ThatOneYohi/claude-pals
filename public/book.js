// The guide book (📖): its pages, the stamps for what you tried, and the tips that come by when something is new to you.
// The words are in guide.js, the guide that walks over the page is in tour.js. What you tried is part of your save, so it is the same on every page you open.
import { TOUR, CHAPTERS, PAGES, HELLO } from './guide.js';
import { play, stopTour, touring, guidePet, sparkle, beside, spotOf, first, seen, rich, el, btn } from './tour.js';
import { showSwitch } from './settings.js';
import { touch } from './phone.js';
import { calm, plain } from './worlds.js';

const $ = (id) => document.getElementById(id);
const pageOf = (id) => PAGES.find((p) => p.id === id), chapterOf = (p) => CHAPTERS.find((c) => c.id === p.in);
const here = (p) => p.on !== 'computer' || !touch.matches, stampable = (p) => p.stamp !== false && here(p);
const TIP_GAP = 60_000, REWARD = 10;                                           // at most one tip a minute
let app = null, mine = null;                                                   // mine: your part of the save, { stamps, told, full, pages, tips, hi }

// ---------- stamps ----------
// You used a feature, wherever you did it: its page gets a stamp, and its tip is not needed any more
export function used(id) {
  if (!mine || touring()) return;                                              // (the guide is only showing it)
  if (tip?.page === id) closeTip();
  stamp(id);
}
function stamp(id) {
  const p = pageOf(id); if (!p || !stampable(p) || mine.stamps.includes(id)) return;
  mine.stamps.push(id); const c = chapterOf(p);
  if ($('book').hidden) bump(); draw(id);
  if (!mine.full.includes(c.id) && PAGES.every((q) => q.in !== c.id || !stampable(q) || mine.stamps.includes(q.id))) {
    mine.full.push(c.id); app.earn(REWARD);
    setTimeout(() => { app.toast(plain(`${c.icon} ${c.name}: all stamps! 🪙 ${REWARD}`)); sparkle(first('#book, #bookBtn') || $('logo'), ['⭐', '🪙', '⭐']); draw(); }, 700);
  }
  app.keep();
}
const bump = () => { const at = first('#bookBtn') || $('logo'); if (!calm.matches) at.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], { duration: 420, easing: 'ease-out' }); sparkle(at, ['🐾']); };
const stampOf = (p, big) => {                                                  // its postmark, or the empty place for it
  if (!stampable(p)) return null;
  const on = mine.stamps.includes(p.id), n = el('span', { className: `stamp${big ? ' big' : ''}${on ? ' on' : ''}` }, on || !big ? el('span', { textContent: on ? p.icon : '' }) : el('small', { textContent: 'Try it, get a stamp' }));
  n.setAttribute('role', 'img'); n.setAttribute('aria-label', on ? 'Tried it' : 'Not tried yet'); n.style.setProperty('--turn', `${(p.id.length * 37) % 26 - 13}deg`); return n;
};

// ---------- finding a page ----------
const flat = (s) => s.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim();
export function search(q) {                                                    // the best first. Every word has to be somewhere on the page
  const words = flat(q).split(' ').filter(Boolean); if (!words.length) return [];
  const score = (p) => words.reduce((sum, w) => {
    const hit = (s, n) => { const t = ` ${flat(s)}`; return t.includes(` ${w}`) ? n : w.length > 2 && t.includes(w) ? n / 4 : 0; };
    const s = hit(p.name, 8) + hit(p.find || '', 5) + hit(p.say, 3) + hit(p.more.join(' '), 1); return s ? sum + s : -99;
  }, 0);
  return PAGES.map((p) => [score(p), p]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, p]) => p);
}

// ---------- the book ----------
let chapter = CHAPTERS[0].id, page = null, query = '';
let find, tabs, sheet, count;
const isNew = (p) => !mine.pages.includes(p.id);                               // it came with an update, and you haven't read it yet
const row = (p, note) => {
  const b = btn('bookrow', '', () => go(p.id)); b.dataset.id = p.id; b.style.setProperty('--c', chapterOf(p).color);
  b.append(el('span', { className: 'e', textContent: p.icon }), el('span', { className: 't' }, el('b', { textContent: p.name }), isNew(p) && el('em', { textContent: 'New' }), note && el('small', { textContent: note })), stampOf(p) || ''); return b;
};
const turn = () => { if (!calm.matches) sheet.animate([{ transform: 'perspective(1200px) rotateY(-16deg)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' }); };
function go(id) {
  const p = pageOf(id); page = id; chapter = p.in;
  if (isNew(p)) mine.pages.push(id);
  if (p.tip && !mine.told.includes(id)) mine.told.push(id);                    // (you read it, so no tip about it)
  app.keep(); turn(); draw(); sheet.scrollTop = 0; sheet.querySelector('.title').focus({ preventScroll: true });
}
const showBtn = (p) => (!here(p) ? el('p', { className: 'elsewhere', textContent: '💻 This one is on your computer.' })
  : p.at || p.demo ? btn('go showme', '▶ Show me', (e) => { e.stopPropagation(); walk([{ at: p.at, demo: p.demo, type: p.type, text: p.say }], { back: () => open(p.id) }); }) : '');
const tourBtn = () => btn('chip', '🐾 Take the tour', (e) => { e.stopPropagation(); walk(TOUR); });
function draw(stamped) {                                                       // stamped: this one is new, so it lands with a thump
  if (!mine) return;
  const all = PAGES.filter(stampable); count.textContent = `🐾 ${all.filter((p) => mine.stamps.includes(p.id)).length} of ${all.length}`; count.title = 'Stamps: features you tried';
  if ($('book').hidden) return;
  const was = document.activeElement, at = was?.closest?.('#book') && was.dataset.id;
  tabs.replaceChildren(...CHAPTERS.map((c) => {
    const on = c.id === chapter && !query, b = btn(`tab${on ? ' on' : ''}`, '', () => { chapter = c.id; page = null; query = find.value = ''; turn(); draw(); sheet.scrollTop = 0; tabs.querySelector('.on').focus({ preventScroll: true }); });
    b.dataset.id = c.id; b.style.setProperty('--c', c.color); b.setAttribute('aria-current', String(on)); b.append(el('span', { textContent: c.icon }), el('b', { textContent: c.name }));
    if (mine.full.includes(c.id)) b.append(el('i', { textContent: '⭐', title: 'All stamps' }));
    if (PAGES.some((p) => p.in === c.id && isNew(p))) b.append(el('em', { title: 'Has a new page' })); return b;
  }));
  const p = page && pageOf(page), c = CHAPTERS.find((x) => x.id === chapter); sheet.style.setProperty('--c', c.color);
  if (p) {
    const list = PAGES.filter((x) => x.in === p.in), i = list.indexOf(p), before = list[i - 1], after = list[i + 1];
    sheet.replaceChildren(btn('chip bookback', query.trim() ? '← Results' : `← ${c.name}`, () => { page = null; turn(); draw(); (sheet.querySelector(`[data-id="${p.id}"]`) || find).focus(); }),
      el('div', { className: 'pagetop' }, el('h4', { className: 'title', tabIndex: -1, textContent: `${p.icon} ${p.name}` }), stampOf(p, true)), el('p', { className: 'say' }, ...rich(p.say)),
      showBtn(p), p.more.length ? el('ul', {}, ...p.more.map((m) => el('li', {}, ...rich(m)))) : '',
      el('div', { className: 'pagefoot' }, before ? btn('chip', `← ${before.name}`, () => go(before.id)) : el('span'), after ? btn('chip', `${after.name} →`, () => go(after.id)) : el('span')));
    if (stamped === p.id) sheet.querySelector('.stamp')?.classList.add('fresh');
  } else if (query.trim()) {
    const hits = search(query);
    sheet.replaceChildren(...(hits.length ? hits.slice(0, 8).map((x) => row(x, x.say.replaceAll('*', ''))) : [el('div', { className: 'none' }, el('b', { textContent: 'Nothing found' }), el('p', { textContent: 'Try one word, like "stop", "log" or "phone". Or pick a chapter.' }))]));
  } else sheet.replaceChildren(el('div', { className: 'chapterhead' }, el('h4', { textContent: `${c.icon} ${c.name}` }), el('p', { textContent: c.say })), ...PAGES.filter((x) => x.in === chapter).map((x) => row(x)), el('div', { className: 'chapterfoot' }, tourBtn()));
  if (stamped) sheet.querySelector(`[data-id="${stamped}"] .stamp`)?.classList.add('fresh');
  if (at && !was.isConnected) $('book').querySelector(`[data-id="${at}"]`)?.focus({ preventScroll: true });
}
function open(id) {                                                            // on a page, or where you left it
  if (!mine) return;
  stopTour(); closeTip(); app.clear(); $('book').hidden = false; $('bookBtn').setAttribute('aria-expanded', 'true');
  if (id) { query = find.value = ''; return go(id); }
  draw(); if (touch.matches) (sheet.querySelector('.title') || tabs.querySelector('.on') || find).focus({ preventScroll: true }); else { find.focus({ preventScroll: true }); find.select(); }   // (a phone: no keyboard over the page)
}
function close(focus = true) {
  if ($('book').hidden) return; $('book').hidden = true; $('bookBtn').setAttribute('aria-expanded', 'false');
  if (focus) (first('#bookBtn') || $('logo')).focus({ preventScroll: true });
}

// ---------- the guide on its way ----------
const walk = (steps, more = {}) => { closeTip(); close(false); play(steps, { page: app, tried: stamp, ...more }); };

// ---------- tips: one at a time, once, and only when nothing else asks for your attention ----------
let tip = null, lastTip = -TIP_GAP;
const quiet = () => !tip && !touring() && !document.hidden && !['writing', 'is-offline'].some((c) => document.body.classList.contains(c)) && !$('askdock').children.length
  && !document.querySelector('.panel:not([hidden]), .gmenu:not([hidden]), .wheel:not([hidden]), .trybar:not([hidden]), dialog[open], .hud.open');
const inView = (n) => { if (!seen(n)) return false; const r = n.getBoundingClientRect(), x = r.left + r.width / 2; return x > 0 && x < innerWidth; };   // (not a pal you scrolled past)
// Something happened that a page has a tip about. where(): what it is about. pal: who it is about, for {pal} in the text
export function moment(when, { where, pal } = {}) {
  const p = PAGES.find((x) => x.tip?.when === when); if (!mine?.tips || !p || !here(p)) return;
  const wanted = () => mine.tips && mine.hi && !mine.told.includes(p.id) && (p.tip.stamped || !mine.stamps.includes(p.id)) && performance.now() - lastTip > TIP_GAP;   // (not if you know it already)
  if (wanted()) setTimeout(() => {                                             // (first see it happen)
    const at = where || (() => spotOf(p.tip.at)); if (!wanted() || !quiet() || !inView(at())) return;   // (it would be in the way: maybe next time)
    mine.told.push(p.id); app.keep(); lastTip = performance.now();
    showTip({ page: p.id, where: at, text: p.tip.text.replaceAll('{pal}', pal?.name || 'This pal'), buttons: [['📖 More', () => open(p.id)], ['Got it', () => closeTip()]] });
  }, 900);
}
function showTip({ page: about, where, text, buttons, done }) {
  const node = $('tipCard'), face = el('span', { className: 'guideface' }, guidePet({ round: true })); face.setAttribute('aria-hidden', 'true');
  node.hidden = false; node.replaceChildren(face, el('div', {}, el('p', {}, ...rich(text)), el('div', { className: 'tipbtns' }, ...buttons.map(([label, run], i) => btn(`chip${i ? '' : ' main'}`, label, (e) => { e.stopPropagation(); run(); })))));
  tip = { page: about, where, done, timer: setInterval(placeTip, 250) }; placeTip();
}
function placeTip() {
  const who = tip.where(), at = who?.querySelector(':scope > .pet') || who, node = $('tipCard'), wait = $('askdock').children.length > 0 || $('gate').open || document.body.classList.contains('writing');   // (a pal that needs you goes first)
  node.classList.toggle('waits', wait); beside(node, seen(at) ? at.getBoundingClientRect() : null);
}
function closeTip() {
  if (!tip) return; const node = $('tipCard'), inside = node.contains(document.activeElement);
  const { done } = tip; clearInterval(tip.timer); tip = null; node.hidden = true; node.replaceChildren(); if (inside) app.focus(); done?.();
}

// The first visit: an offer, not a tour that starts by itself. Who was here before there was a book hears about that instead.
function hello(isNew) {
  const wait = setInterval(() => {
    if (mine.hi) return clearInterval(wait);
    if (!quiet()) return; clearInterval(wait);
    showTip({ page: isNew ? 'task' : '', where: () => first('#bookBtn') || $('logo'), text: isNew ? HELLO.fresh : HELLO.back, buttons: [isNew ? ['🐾 Show me', () => walk(TOUR)] : ['📖 Open the book', () => open()], ['Not now', () => closeTip()]], done: () => { mine.hi = true; app.keep(); } });
  }, 700);
}

// get(), keep(): your part of the save · earn(coins) · clear(): put away what is open on the page · focus(): back to the message box · toast · and what the demos in tour.js use
export function setupBook(given) {
  app = given;
  find = el('input', { type: 'search', placeholder: 'Search: stop, phone, coins…', autocomplete: 'off', enterKeyHint: 'search' }); find.setAttribute('aria-label', 'Search the guide');
  tabs = el('nav', { className: 'booktabs' }); tabs.setAttribute('aria-label', 'Chapters'); sheet = el('div', { className: 'sheet' }); count = el('span', { className: 'bookcount' });
  const x = btn('x', '✕', () => close()); x.setAttribute('aria-label', 'Close the guide book');
  $('book').append(tabs, el('div', { className: 'loghead' }, el('h3', { textContent: '📖 Guide book' }), count, x), el('div', { className: 'bookfind' }, find), sheet);
  find.oninput = () => { query = find.value; page = null; draw(); };
  find.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); sheet.querySelector('.bookrow')?.click(); } };
  $('bookBtn').onclick = () => ($('book').hidden ? open() : close());
  $('tipsBtn').onclick = () => { mine.tips = !mine.tips; showSwitch('tipsBtn', mine.tips); if (!mine.tips) closeTip(); app.keep(); };
  const others = new MutationObserver(() => { if (!$('book').hidden && ['logpanel', 'shop', 'managerPanel'].some((id) => !$(id).hidden)) close(false); });   // one side panel at a time
  for (const id of ['logpanel', 'shop', 'managerPanel']) others.observe($(id), { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('resize', () => { if (tip) placeTip(); });
  const refresh = () => { mine = app.get(); if (mine) { showSwitch('tipsBtn', mine.tips); draw(); } };
  return {
    // The save is here. tried(): what somebody who was here before did already, so the book doesn't start empty
    start({ tried, isNew: fresh }) {
      if (!app.get()) { app.set({ stamps: fresh ? [] : tried().filter((id) => pageOf(id) && pageOf(id).stamp !== false), told: [], full: [], pages: PAGES.map((p) => p.id), tips: true, hi: false }); app.keep(); }
      refresh(); if (!mine.hi) hello(fresh);
    },
    refresh,                                                                   // your other page changed something
    open: (word) => { const hit = word && search(word)[0]; if (word && !hit) app.toast(`No page about "${word}"`); open(hit?.id); },   // "/explain phone" goes straight to a page
    // Esc: first empty the search, then close
    close: () => { if (document.activeElement === find && find.value) { find.value = ''; find.oninput(); } else close(); },
    tell: (steps) => walk(steps),
    typing: () => { find.focus({ preventScroll: true }); },
    closeTip, tip: () => (tip && !$('tipCard').classList.contains('waits') ? $('tipCard') : null),
  };
}
