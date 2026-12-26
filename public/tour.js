// The guide itself, walking over the page: the first tour, "Show me" from the book, and what is new. It lights up the real thing and stands next to it.
// It is not one of your pals: it takes no place in the yard, and nothing here changes your pals or sends anything. Every demo is put back afterwards.
// The words are in guide.js (and newsTour in update.mjs). The book and the tips are in book.js.
import { paint, calm } from './worlds.js';
import { LOOKS } from './pet.js';

const $ = (id) => document.getElementById(id);
export const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k != null && k !== false)); return n; };
export const btn = (className, textContent, onclick, more = {}) => el('button', { type: 'button', className, textContent, onclick, ...more });
export const rich = (text) => text.split('**').flatMap((t, i) => (i % 2 ? [el('b', { textContent: t })] : t.split('*').map((u, k) => (k % 2 ? el('i', { textContent: u }) : u))));   // **bold** and *italic*
export const seen = (n) => !!n && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden';
export const first = (sel) => (sel ? [...document.querySelectorAll(sel)].find(seen) : null) || null;
const inMenu = (sel) => !!sel && [...document.querySelectorAll(sel)].some((n) => $('hud').contains(n) && n !== $('logo'));   // (on a phone the header is behind the logo)
export const spotOf = (sel) => first(sel) || (inMenu(sel) ? $('logo') : null);

// ---------- what the guide looks like ----------
export function guidePet(opts = {}) {
  const look = LOOKS[0], n = el('div', { className: 'pet' });
  Object.assign(n.dataset, { action: 'idle', mood: 'ok', species: look.species, hat: 'glasses', outfit: 'dress' });
  for (const k of ['eyes', 'nose', 'mouth', 'skin', 'hair', 'laptop', 'book', 'glass', 'hammer', 'flash']) n.dataset[k] = 'default';
  paint(n, look, opts); return n;
}
// Little things that fly up from something
export function sparkle(at, emojis) {
  if (calm.matches || !seen(at)) return;
  const r = at.getBoundingClientRect(), box = el('div', { className: 'sparkle' }); box.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top}px`;
  emojis.forEach((e, i) => { const s = el('span', { className: 'float', textContent: e }); s.style.setProperty('--dx', `${(i - emojis.length / 2) * 34}px`); s.style.animationDelay = `${i * .08}s`; box.append(s); });
  document.body.append(box); setTimeout(() => box.remove(), 1900);
}
// Next to r (a rectangle on the screen), where it covers the least of it. The box is turned around when that is on its right.
export function beside(box, r) {
  const w = box.offsetWidth, h = box.offsetHeight, gap = 18, edge = 12, cx = (x) => Math.max(edge, Math.min(x, innerWidth - w - edge)), cy = (y) => Math.max(edge, Math.min(y, innerHeight - h - edge));
  let at = { x: cx((innerWidth - w) / 2), y: cy((innerHeight - h) * .4) };
  if (r) {
    const mx = r.left + r.width / 2 - w / 2, my = r.top + r.height / 2 - h / 2;
    const over = (p) => Math.max(0, Math.min(p.x + w, r.right) - Math.max(p.x, r.left)) * Math.max(0, Math.min(p.y + h, r.bottom) - Math.max(p.y, r.top));
    const above = [mx, r.top - h - gap], below = [mx, r.bottom + gap], sides = [[r.right + gap, my], [r.left - w - gap, my]];
    at = (r.bottom < 90 ? [below, ...sides, above] : [above, ...sides, below]).map(   // (the first that covers least; under the header, not over it)
      ([x, y]) => ({ x: cx(x), y: cy(y) })).reduce((a, b) => (over(b) < over(a) ? b : a));
  }
  box.style.left = `${at.x}px`; box.style.top = `${at.y}px`; box.classList.toggle('flip', !!r && r.left + r.width / 2 > at.x + w / 2 + 1);
}

// ---------- what happens at a stop. open: when the guide gets there · close: put everything back ----------
const later = async (t, list, ms, run) => { const at = t.i; for (const x of list) { if (tour !== t || t.i !== at) return false; run(x); await new Promise((r) => setTimeout(r, ms)); } return tour === t && t.i === at; };
const prop = (t, cls, text, act) => { t.at = null; t.prop = btn(`tour-prop ${cls}`, text, () => { t.act('cheer'); t.prop.disabled = true; }); t.guide.append(t.prop); t.act(act); };   // the guide shows it on itself, because no pal of yours has one now
const PRACTICE = ['submit', 'keydown', 'click'];
export const DEMOS = {
  wave: { open: (t) => t.act('ask') },
  party: { open: (t) => { t.act('cheer'); sparkle(t.guide, ['🎉', '⭐', '💖']); } },
  type: { open: (t) => { t.page.setMode('continue'); t.ghost(t.step.type[0]); if (!calm.matches) later(t, [...t.step.type.slice(1), t.step.type[0]], 2600, (line) => t.ghost(line)); }, close: (t) => t.ghost(null) },
  practice: {                                                                  // Go!, but nothing is sent
    open: (t) => {
      t.page.setMode('new'); t.ghost(t.step.type[0]);
      t.stopIt = (e) => {
        const go = e.type === 'submit' || (e.type === 'click' && e.target.closest?.('#go, #nowBtn')) || (e.type === 'keydown' && e.key === 'Enter' && e.target === $('prompt'));
        if (!t.did && go) { e.preventDefault(); e.stopImmediatePropagation(); t.done(); t.ghost(null); sparkle($('go'), ['✨', '📨', '✨']); }
      };
      for (const k of PRACTICE) addEventListener(k, t.stopIt, true);
    },
    close: (t) => { t.ghost(null); for (const k of PRACTICE) removeEventListener(k, t.stopIt, true); },
  },
  new: { open: (t) => t.page.setMode('new') },
  card: {
    open: (t) => {
      const answer = (ok) => { for (const b of t.dock.querySelectorAll('button')) b.disabled = true; sparkle(t.guide, [ok ? '⭐' : '👍']); t.done(); };
      t.dock = el('div', { className: 'askdock tour-dock' }, el('div', { className: 'askcard' }, el('div', { className: 'ask-title' }, '🙋 Your pal would like to ', el('b', { textContent: 'run a command' })), el('pre', { className: 'ask-body', textContent: 'npm install confetti' }),
        el('div', { className: 'ask-btns' }, btn('ask-yes', '✅ Allow', () => answer(true)), btn('ask-no', '🙅 No', () => answer(false))), el('div', { className: 'ask-more', textContent: 'Practice card: nothing really runs' })));
      t.layer.append(t.dock);
    },
    close: (t) => t.dock.remove(),
  },
  clickme: {
    open: (t) => {
      const g = t.guide; g.classList.add('clickme'); g.tabIndex = 0; g.setAttribute('role', 'button'); g.setAttribute('aria-label', 'Click me');
      g.onclick = g.onkeydown = (e) => { if (t.did || (e.key && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); t.page.wheel(false, guidePet); t.at = '#wheel'; g.classList.remove('clickme'); t.done('wheel'); };
    },
    close: (t) => { t.page.closeWheel(); const g = t.guide; g.classList.remove('clickme'); g.onclick = g.onkeydown = null; for (const k of ['tabindex', 'role', 'aria-label']) g.removeAttribute(k); },
  },
  wheel: { open: (t) => t.page.wheel(false, guidePet), close: (t) => t.page.closeWheel() },
  more: { open: (t) => t.page.wheel(true, guidePet), close: (t) => t.page.closeWheel() },
  log: { open: (t) => t.page.openLog(), close: () => { $('logpanel').hidden = true; } },
  wide: { open: (t) => t.page.wide(true), close: (t) => t.page.wide(false) },
  settings: { open: () => { if ($('settingsMenu').hidden) $('settingsBtn').click(); }, close: () => { if (!$('settingsMenu').hidden) $('settingsBtn').click(); } },
  house: { open: (t) => { if (!first(t.at)) t.act('sleep'); } },
  busy: { open: (t) => { if (!first(t.at)) prop(t, 'pal-stop', '✋ Stop', 'edit'); } },
  tired: { open: (t) => { if (!first(t.at)) { prop(t, 'vac', '🏖️ Give vacation', 'idle'); t.pet.toggleAttribute('data-tired', true); } }, close: (t) => t.pet.removeAttribute('data-tired') },
  acts: { open: (t) => { later(t, [['run', '💻 Running a command'], ['read', '📖 Reading files'], ['search', '🔍 Searching'], ['edit', '🔨 Editing files'], ['web', '🔭 Looking online']], 1800, ([a, text]) => t.act(a, text)).then((here) => { if (here) t.act('idle'); }); } },
};

let tour = null;
export const touring = () => !!tour;
export const stopTour = () => tour?.end(true);
// steps: [{ text, at, demo, do, then, type }] · page: what a demo may use of the page (app.js) · back(): this is one stop from the book, and where it goes back to · tried(id): you did it · over(): at the end
export function play(steps, opts) { tour?.end(true); tour = new Tour(steps, opts); tour.go(0); }

class Tour {
  constructor(steps, { page, back = null, tried = () => {}, over = () => {} }) {
    Object.assign(this, { steps, page, home: back, tried, over, i: -1, mode: page.mode() });
    page.clear();
    this.layer = el('div', { className: 'tour' }); this.spot = el('div', { className: 'tour-spot' }); this.actor = el('div', { className: 'tour-actor' });
    this.guide = el('div', { className: 'tour-guide' }); this.pet = guidePet(); this.badge = el('div', { className: 'tour-act' }); this.guide.append(this.badge, this.pet);
    this.text = el('div', { className: 'tour-text' }); this.text.setAttribute('aria-live', 'polite');
    this.dots = el('div', { className: 'tour-dots' }, ...(back ? [] : steps.map(() => el('i')))); this.dots.setAttribute('aria-hidden', 'true');
    this.backBtn = btn('chip', back ? '← Back to the book' : '←', () => (back ? this.end(true, true) : this.go(this.i - 1))); if (!back) this.backBtn.setAttribute('aria-label', 'Previous');
    this.nextBtn = btn('chip tour-next', 'Next →', () => this.next());
    const stop = btn('tour-x', '✕', () => this.end()); stop.setAttribute('aria-label', 'Stop');
    this.bubble = el('div', { className: 'tour-bubble' }, stop, this.text, el('div', { className: 'tour-row' }, this.backBtn, this.dots, this.nextBtn)); this.bubble.setAttribute('role', 'region'); this.bubble.setAttribute('aria-label', 'The guide');
    this.actor.append(this.guide, this.bubble); this.layer.append(this.spot, this.actor);
    this.layer.addEventListener('click', (e) => e.stopPropagation());          // (a click elsewhere closes menus, and a demo may have one open)
    document.body.append(this.layer); document.body.classList.add('touring');
    this.onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return;
      if (e.target.closest?.('input, textarea') && e.target.value && e.key !== 'Escape') return;   // you are writing something
      const run = { ArrowRight: () => { if (!back) this.next(); }, ArrowLeft: () => { if (!back) this.go(this.i - 1); }, Escape: () => this.end() }[e.key];
      if (run) { e.preventDefault(); e.stopImmediatePropagation(); run(); }    // (Esc must not also say no to a real question)
    };
    addEventListener('keydown', this.onKey, true);
    this.timer = setInterval(() => this.fit(), 200);                           // follow the page: windows get resized, panels grow
  }
  next() { if (this.i < this.steps.length - 1) this.go(this.i + 1); else this.end(); }
  go(i) {
    if (i < 0 || i >= this.steps.length) return;
    const from = (this.i < 0 ? first('#bookBtn') || $('logo') : this.guide).getBoundingClientRect(), last = i === this.steps.length - 1;   // it comes out of its book
    this.close(); this.i = i; this.step = this.steps[i]; this.at = this.step.at; this.did = false; this.act('idle');
    $('hud').classList.toggle('open', !!this.at && this.at !== '#logo' && inMenu(this.at) && (!first(this.at) || $('hud').contains(first(this.at))));
    DEMOS[this.step.demo]?.open?.(this);
    this.text.replaceChildren(...rich(this.step.text));
    this.backBtn.hidden = !this.home && i === 0; this.nextBtn.textContent = this.home ? 'Got it' : last ? 'Done 🎉' : this.step.do ? 'Skip →' : 'Next →';
    [...this.dots.children].forEach((d, k) => d.classList.toggle('on', k <= i));
    const at = first(this.at); if (at?.closest('.yard, .homes')) at.scrollIntoView({ inline: 'center', block: 'nearest' });
    this.fit(); this.fly(from); (this.step.demo === 'clickme' ? this.guide : this.nextBtn).focus({ preventScroll: true });
  }
  // You did what this stop asked for
  done(id) {
    if (this.did) return; this.did = true; if (id) this.tried(id);
    if (this.step.then) this.text.replaceChildren(...rich(this.step.then));
    this.act('cheer'); const at = this.i; setTimeout(() => { if (tour === this && this.i === at) this.act('idle'); }, 1600);
    this.nextBtn.textContent = 'Next →'; this.fit(); this.nextBtn.focus({ preventScroll: true });
  }
  close() { if (!this.step) return; DEMOS[this.step.demo]?.close?.(this); this.prop?.remove(); this.prop = null; }
  act(action, label = '') { this.pet.dataset.action = action; this.badge.textContent = label; this.badge.classList.toggle('show', !!label); }
  // Example text drawn over the message box. The box itself is never touched, so your own draft is safe.
  ghost(text) {
    if (text === null) { this.ghostEl?.remove(); this.ghostEl = null; return; }
    this.ghostEl ??= this.layer.insertBefore(el('div', { className: 'tour-ghost' }), this.actor); this.ghostEl.textContent = text; this.fit();
  }
  fit() {                                                                      // the light on the thing, and the guide next to it
    const at = this.at === '.tour-guide' ? null : first(this.at), r = at?.getBoundingClientRect(), pad = 8;
    this.spot.classList.toggle('none', !r); this.spot.classList.toggle('round', this.at === '#wheel');
    Object.assign(this.spot.style, r ? { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + 2 * pad}px`, height: `${r.height + 2 * pad}px` } : { left: '50%', top: '50%', width: 0, height: 0 });
    beside(this.actor, r);
    if (this.ghostEl) { const p = $('prompt').getBoundingClientRect(); this.ghostEl.style.cssText = `left:${p.left}px;top:${p.top}px;width:${p.width}px;height:${p.height}px`; }
  }
  fly(old) {                                                                   // one hop from where it was
    if (calm.matches || !old.width) return;
    const now = this.guide.getBoundingClientRect(), dx = old.left + old.width / 2 - now.left - now.width / 2, dy = old.bottom - now.bottom; if (Math.hypot(dx, dy) < 4) return;
    this.guide.animate(Array.from({ length: 17 }, (_, k) => { const t = k / 16; return { transform: `translate(${dx * (1 - t)}px, ${dy * (1 - t) - Math.sin(t * Math.PI) * 70}px)` }; }), { duration: 480 });
  }
  end(silent = false, goBack = false) {
    if (tour !== this) return;
    this.close(); tour = null; clearInterval(this.timer); removeEventListener('keydown', this.onKey, true);
    this.layer.remove(); document.body.classList.remove('touring'); $('hud').classList.remove('open'); this.page.setMode(this.mode);
    if (goBack) return this.home();
    if (!silent) this.page.focus();
    this.over();
  }
}
