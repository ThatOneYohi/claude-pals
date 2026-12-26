// The /explain tour: the guide pal leaves its spot, hops around the real page, lights up each part and shows how it works.
// The words and the order are TOUR in guide.mjs. Nothing here changes your pals or sends anything: every demo is put back afterwards.
import { paint, setGear, world } from './worlds.js';
import { SHOPS } from './items.js';

const $ = (id) => document.getElementById(id);
const el = (tag, className = '', props = {}) => Object.assign(document.createElement(tag), { className, ...props });
const STOPPED = Symbol('stopped');   // thrown inside a step when you move on, so whatever it was doing ends there
let tour = null;

// What happens at a stop. open: before the guide gets there · run: while it talks · close: put everything back.
export const DEMOS = {
  wave: { run: async (t) => { t.act('ask'); await t.wait(2600); t.act('idle'); } },
  type: { open: (t) => t.ghost(''), run: (t) => t.typeAll(t.step.type), close: (t) => t.ghost(null) },
  newPal: { open: (t) => t.page.setMode('new'), close: (t) => t.page.setMode('continue') },
  acts: {
    run: async (t) => { for (const [action, label] of t.step.acts) { t.act(action, label); await t.wait(1900); } t.act('idle'); },
  },
  card: {
    open: (t) => {
      const card = el('div', 'askcard'), title = el('div', 'ask-title'), btns = el('div', 'ask-btns');
      title.append('🙋 Your pal would like to ', el('b', '', { textContent: 'run a command' }));
      const answer = (ok) => { for (const b of btns.children) b.disabled = true; t.act(ok ? 'cheer' : 'idle', ok ? '✅ Thank you!' : '🙅 Okay, I won\'t!'); t.float(ok ? '⭐' : '👍', 4); };
      btns.append(el('button', 'ask-yes', { type: 'button', textContent: '✅ Allow', onclick: () => answer(true) }), el('button', 'ask-no', { type: 'button', textContent: '🙅 No', onclick: () => answer(false) }));
      card.append(title, el('pre', 'ask-body', { textContent: 'npm install confetti' }), btns, el('div', 'ask-more', { textContent: 'Practice card: nothing really runs' }));
      t.parts.dock = el('div', 'askdock tour-dock'); t.parts.dock.append(card); t.layer.append(t.parts.dock);
    },
    run: (t) => t.wait(7000),
    close: (t) => t.parts.dock?.remove(),
  },
  log: { open: (t) => t.page.openLog(), run: (t) => { t.act('read'); }, close: () => { $('logpanel').hidden = true; } },
  nap: { run: async (t) => { t.act('sleep'); await t.wait(6500); t.act('idle'); t.hop(); } },
  coins: { run: async (t) => { t.act('cheer'); for (const e of ['⭐', '🪙', '❤️']) { t.float(e, 4); await t.wait(1100); } t.act('idle'); } },
  shop: {
    open: () => { if ($('shop').hidden) $('shopBtn').click(); },
    run: async (t) => {                                                        // it tries on five things from this world's shop
      const w = world().id, try5 = w === 'yard' ? ['party', 'crown', 'wizard', 'shades', 'flowers'] : SHOPS[w].slots[0].items.slice(0, 5).map(([id]) => id);
      for (const id of try5) { if (w === 'yard') t.pet.dataset.hat = id; else setGear(t.pet, { [w]: { [SHOPS[w].slots[0].id]: id } }); t.hop(); t.float('✨', 2); await t.wait(1400); }
    },
    close: (t) => { $('shop').hidden = true; t.pet.dataset.hat = t.before.hat; setGear(t.pet, t.pal.gear); },
  },
  wheel: { open: (t) => t.page.openWheel(false), close: (t) => t.page.closeWheel() },
  more: { open: (t) => t.page.openWheel(true), close: (t) => t.page.closeWheel() },
  write: { open: (t) => t.page.wide(true), close: (t) => t.page.wide(false) },
  theme: { open: () => { if ($('shop').hidden) $('shopBtn').click(); $('shopsecs').lastElementChild.click(); }, close: () => { $('shopsecs').firstElementChild.click(); $('shop').hidden = true; } },
  settings: { open: () => { if ($('settingsMenu').hidden) $('settingsBtn').click(); }, close: () => { if (!$('settingsMenu').hidden) $('settingsBtn').click(); } },
  party: { run: async (t) => { t.act('cheer'); for (const e of ['🎉', '🎈', '⭐', '💖']) { t.float(e, 5); await t.wait(700); } } },
};

export function startTour(pal, steps, page) { tour?.end(true); tour = new Tour(pal, steps, page); tour.go(0); }

class Tour {
  constructor(pal, steps, page) {
    Object.assign(this, { pal, steps, page, parts: {}, run: 0, i: -1, paused: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches });
    this.before = { mode: page.getMode(), log: $('logpanel').hidden, shop: $('shop').hidden, hat: pal.el.dataset.hat };
    $('logpanel').hidden = $('shop').hidden = true;
    page.setMode('continue');                                                               // (the small dock, so there is room for the panels)
    $('hud').classList.add('open');                                                         // (on a phone the header is behind the logo: go() opens it when a step is about something in there)
    this.steps = steps = steps.filter((s) => !s.ifShown || document.querySelector(s.at)?.offsetWidth);

    const start = pal.el.getBoundingClientRect();
    this.layer = el('div', 'tour'); this.spot = el('div', 'tour-spot'); this.actor = el('div', 'tour-actor');
    this.guide = el('div', 'tour-guide'); this.pet = pal.el.cloneNode(false); this.badge = el('div', 'tour-act');
    this.pet.removeAttribute('style'); this.pet.removeAttribute('data-flag'); paint(this.pet, pal.look, { gear: pal.gear });
    this.guide.append(this.badge, this.pet);

    this.bubble = el('div', 'tour-bubble', { role: 'region', ariaLabel: 'Tour' });
    this.text = el('div', 'tour-text', { ariaHidden: 'true' }); this.spoken = el('div', 'tour-spoken', { ariaLive: 'polite' });
    this.dots = el('div', 'tour-dots', { ariaHidden: 'true' });
    this.dots.append(...steps.map(() => el('i')));
    const btn = (label, title, onclick, cls = 'chip') => el('button', cls, { type: 'button', textContent: label, title, ariaLabel: title, onclick });
    this.backBtn = btn('←', 'Back', () => this.go(this.i - 1));
    this.pauseBtn = btn('⏸', 'Pause', () => this.pause(!this.paused)); this.pauseBtn.hidden = this.calm;
    this.nextBtn = btn('Next →', 'Next', () => this.next(), 'chip tour-next');
    const row = el('div', 'tour-row'); row.append(this.backBtn, this.pauseBtn, this.dots, this.nextBtn);
    this.bubble.append(btn('✕', 'Stop the tour (Esc)', () => this.end(), 'tour-x'), this.text, this.spoken, row);
    this.actor.append(this.guide, this.bubble); this.layer.append(this.spot, this.actor);
    this.layer.addEventListener('click', (e) => e.stopPropagation());                       // (a click elsewhere closes menus, and a demo may have one open)
    document.body.append(this.layer); document.body.classList.add('touring');
    pal.wrap.style.visibility = 'hidden';                                                   // the guide is out: its spot in the yard is empty for now
    this.from = start.width ? start : null;

    this.onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return;
      const field = e.target.closest?.('input, textarea, [contenteditable]');
      if (field && (field !== $('prompt') || (field.value && e.key !== 'Escape'))) return;   // you are writing something
      const go = { ArrowRight: () => this.next(), ArrowLeft: () => this.go(this.i - 1), Escape: () => this.end() }[e.key];
      if (go) { e.preventDefault(); e.stopPropagation(); go(); }                            // (Esc must not also say no to a real approval)
    };
    document.addEventListener('keydown', this.onKey, true);
    this.timer = setInterval(() => this.fit(), 200);                                        // follow the page: windows get resized, panels grow
    this.nextBtn.focus({ preventScroll: true });
  }

  next() { if (this.i >= this.steps.length - 1) this.end(); else this.go(this.i + 1); }
  pause(on) { this.paused = on; this.layer.classList.toggle('paused', on); this.pauseBtn.textContent = on ? '▶' : '⏸'; this.pauseBtn.title = this.pauseBtn.ariaLabel = on ? 'Play' : 'Pause'; }

  async go(i) {
    if (i < 0 || i >= this.steps.length) return;
    this.closeDemo();
    const run = ++this.run;
    this.i = i; this.step = this.steps[i]; this.demo = DEMOS[this.step.demo] || {};
    // Everything a step does goes through t. Once you have moved on, its next wait stops it.
    const t = this.t = Object.create(this, { wait: { value: (ms) => this.wait(ms, run) } });
    this.act('idle');
    this.bubble.classList.remove('show');
    try {
      const old = this.from || this.guide.getBoundingClientRect(); this.from = null;
      $('hud').classList.toggle('open', !!this.step.at && this.step.at !== '#logo' && $('hud').contains(document.querySelector(this.step.at)));
      this.demo.open?.(t);
      const letters = this.write(this.step.text);
      this.backBtn.disabled = i === 0;
      const last = i === this.steps.length - 1;
      this.nextBtn.textContent = last ? 'Done 🎉' : 'Next →'; this.nextBtn.title = this.nextBtn.ariaLabel = last ? 'Done' : 'Next';
      [...this.dots.children].forEach((d, k) => d.classList.toggle('on', k <= i));
      this.fit();
      await this.fly(old);
      if (run !== this.run) return;
      this.bubble.classList.add('show');
      this.spoken.textContent = this.step.text.replaceAll('**', '');
      const show = Promise.resolve(this.demo.run?.(t));
      show.catch(() => {});                                                                 // (it is awaited below; this only keeps an early stop quiet)
      for (const s of letters) { s.classList.add('on'); if (!this.calm) await t.wait(/[.!?:]/.test(s.textContent) ? 170 : 24); }
      await show;
      if (last || this.calm) return;                                                        // without motion you turn the pages yourself
      await t.wait(2200 + this.step.text.length * 18);
      this.go(i + 1);
    } catch (e) { if (e !== STOPPED) console.error(e); }
  }
  closeDemo() { const d = this.demo; this.demo = null; d?.close?.(this.t); }

  // A pause that holds while the tour is paused or the tab is hidden.
  async wait(ms, run) {
    for (let left = ms, at = performance.now(); left > 0;) {
      await new Promise((r) => setTimeout(r, Math.min(left, 60)));
      if (run !== this.run) throw STOPPED;
      const now = performance.now(); if (!this.paused && !document.hidden) left -= now - at; at = now;
    }
  }

  // The whole text is laid out at once (invisible), so the bubble has its final size before the first letter shows.
  write(text) {
    const letters = [];
    this.spoken.textContent = '';
    this.text.replaceChildren(...text.split('**').map((part, k) => {
      const box = el(k % 2 ? 'b' : 'span');
      for (const w of part.split(/(\s+)/)) {
        const word = el('span', w.trim() ? 'tour-word' : '');
        const graphemes = globalThis.Intl?.Segmenter ? [...new Intl.Segmenter('en').segment(w)].map((g) => g.segment) : [...w];
        for (const c of graphemes) { const s = el('span', 'tour-letter', { textContent: c }); letters.push(s); word.append(s); }
        box.append(word);
      }
      return box;
    }));
    return letters;
  }

  target() {
    const r = this.step?.at && document.querySelector(this.step.at)?.getBoundingClientRect();
    return r && r.width ? r : null;
  }
  // Put the light on the target, and the guide next to it where there is room.
  fit() {
    if (this.leaving) return;
    const r = this.target(), pad = 8, gap = 22, edge = 12, w = this.actor.offsetWidth, h = this.actor.offsetHeight;
    const box = r ? { left: r.left - pad, top: r.top - pad, width: r.width + pad * 2, height: r.height + pad * 2 } : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    for (const [k, v] of Object.entries(box)) this.spot.style[k] = `${v}px`;
    this.spot.classList.toggle('none', !r);
    const clampX = (x) => Math.max(edge, Math.min(x, innerWidth - w - edge)), clampY = (y) => Math.max(edge, Math.min(y, innerHeight - h - edge));
    let at = { x: clampX((innerWidth - w) / 2), y: clampY((innerHeight - h) * 0.4) };
    if (r) {
      const cx = r.left + r.width / 2 - w / 2, cy = r.top + r.height / 2 - h / 2;
      const spots = [[cx, r.top - h - gap], [cx, r.bottom + gap], [r.left - w - gap, cy], [r.right + gap, cy]].map(([x, y]) => ({ x: clampX(x), y: clampY(y) }));
      const covers = (p) => Math.max(0, Math.min(p.x + w, r.right) - Math.max(p.x, r.left)) * Math.max(0, Math.min(p.y + h, r.bottom) - Math.max(p.y, r.top));
      at = spots.reduce((a, b) => (covers(b) < covers(a) ? b : a));
    }
    this.actor.style.left = `${at.x}px`; this.actor.style.top = `${at.y}px`;
    this.actor.classList.toggle('flip', !!r && r.left + r.width / 2 > at.x + w / 2 + 1);   // the guide stands on the side of what it shows
    if (this.parts.ghost) { const p = $('prompt').getBoundingClientRect(); Object.assign(this.parts.ghost.style, { left: `${p.left}px`, top: `${p.top}px`, width: `${p.width}px`, height: `${p.height}px` }); }
  }
  // Hop from where the guide was to where it is now.
  async fly(old) {
    if (this.calm) return;
    const now = this.guide.getBoundingClientRect();
    const dx = old.left + old.width / 2 - (now.left + now.width / 2), dy = old.bottom - now.bottom, size = old.width / now.width || 1;
    const far = Math.hypot(dx, dy); if (far < 4) return;
    const hops = Math.max(1, Math.min(3, Math.round(far / 330))), frames = [];
    for (let k = 0; k <= hops * 8; k++) {
      const f = k / (hops * 8), up = Math.abs(Math.sin(f * hops * Math.PI)) * 70;
      frames.push({ transform: `translate(${dx * (1 - f)}px, ${dy * (1 - f) - up}px) scale(${size + (1 - size) * f})` });
    }
    await this.guide.animate(frames, { duration: 380 * hops + 160 }).finished.catch(() => {});
  }

  act(action, label = '') { this.pet.dataset.action = action; this.badge.textContent = label; this.badge.classList.toggle('show', !!label); }
  hop() { if (!this.calm) this.pet.animate([{ transform: 'none' }, { transform: 'translateY(-22px)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); }
  float(emoji, n) {
    if (this.calm) return;
    for (let k = 0; k < n; k++) {
      const s = el('span', 'float', { textContent: emoji });
      s.style.setProperty('--dx', `${(Math.random() - 0.5) * 150}px`); s.style.animationDelay = `${k * 0.1}s`;
      s.addEventListener('animationend', () => s.remove()); this.guide.append(s);
    }
  }
  // Example text drawn over the input. The input itself is never touched, so your own draft is safe and nothing can be sent.
  ghost(text) {
    if (text === null) { this.parts.ghost?.remove(); this.parts.ghost = null; return; }
    if (!this.parts.ghost) { this.parts.ghost = el('div', 'tour-ghost', { ariaHidden: 'true' }); this.layer.insertBefore(this.parts.ghost, this.actor); }
    this.parts.ghost.textContent = text;
  }
  async typeAll(list) {
    const t = this;
    if (t.calm) return t.ghost(list[0]);
    for (const [k, line] of list.entries()) {
      for (let n = 1; n <= line.length; n++) { t.ghost(line.slice(0, n)); await t.wait(55); }
      await t.wait(1500);
      if (k < list.length - 1) for (let n = line.length; n >= 0; n--) { t.ghost(line.slice(0, n)); await t.wait(14); }
    }
  }

  async end(now = false) {
    if (this.leaving) { if (now) this.remove(); return; }
    this.closeDemo(); this.run++; this.leaving = true;
    clearInterval(this.timer); document.removeEventListener('keydown', this.onKey, true);
    $('logpanel').hidden = this.before.log; $('shop').hidden = this.before.shop;
    if (!this.before.log) this.page.openLog();
    this.page.setMode(this.before.mode);
    this.layer.classList.add('leaving'); this.bubble.classList.remove('show'); this.act('idle');
    const home = this.pal.el.getBoundingClientRect(), here = this.guide.getBoundingClientRect();
    if (!now && !this.calm && home.width) {                                                 // hop back into the yard
      const x = home.left + home.width / 2 - (here.left + here.width / 2), y = home.bottom - here.bottom;
      await this.guide.animate([{ transform: 'none' }, { transform: `translate(${x / 2}px, ${Math.min(0, y) - 90}px)` }, { transform: `translate(${x}px, ${y}px) scale(${home.width / here.width})` }], { duration: 650, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
    }
    this.remove();
  }
  remove() {
    this.layer.remove(); this.pal.wrap.style.visibility = '';
    if (tour === this) { tour = null; document.body.classList.remove('touring'); $('prompt').focus({ preventScroll: true }); }
  }
}
