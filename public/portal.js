// The first world is free: until you have picked one, the window asks for your starter world. The others cost coins, more for each one you get.
// A world or a theme that isn't yours can be looked at for a moment (theme.js shows it, the server isn't told).
// The portal: the logo opens a window with every world, and picking one takes the page there.
// The server remembers the choice (/api/prefs { world }) and answers with that world's theme; theme.js then swaps the page inside through().
import { WORLDS, world, paint, calm } from './worlds.js';
import { LOOKS } from './pet.js';
import { phoneMenu } from './phone.js';

const $ = (id) => document.getElementById(id), root = document.documentElement;
const LOOK_MS = 30_000;                                                        // how long you may look at a world you don't have
let trip = null, buttons = [], mine = null, price = 0, visit = null;          // mine: your worlds (null: the server hasn't said) · visit: { kind: 'world' | 'theme', id, until, timer }
const isMine = (w) => !mine || mine.includes(w.id);
let opts = {};                                                 // trip: the hole you picked, until the page has changed

function pal(el, w) {
  const look = LOOKS[w.face || 0];
  Object.assign(el.dataset, { action: 'idle', mood: 'ok', hat: 'none', outfit: look.boy ? 'tee' : 'dress', species: look.species });
  paint(el, look, { world: w });
}
// The swirl: a few log-spiral arms in the theme's portal colours
function spiral() {
  const css = getComputedStyle(root), color = (n) => css.getPropertyValue(n).trim();
  const arm = (from, wide) => {
    const at = (t, off) => { const r = 5 * Math.exp(t * .62), a = from + t + off; return `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`; };
    const steps = Array.from({ length: 50 }, (_, i) => i / 49 * 5.1);
    return `M${steps.map((t) => at(t, 0)).join('L')}L${steps.reverse().map((t) => at(t, wide)).join('L')}Z`;
  };
  const arms = Array.from({ length: 6 }, (_, i) => `<path d="${arm(i * Math.PI / 3, i % 2 ? .22 : .5)}" fill="${color(i % 2 ? '--p3' : '--p2')}"/>`).join('');
  root.style.setProperty('--spiral', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="${color('--p1')}"/>${arms}</svg>`)}")`);
}
const button = (className, textContent, onclick) => Object.assign(document.createElement('button'), { type: 'button', className, textContent, onclick });
// What each world says under its name, and the words of the window: they depend on what you have
function tags() {
  const first = mine?.length === 0, coins = opts.coins?.() ?? 0;
  $('gateTitle').textContent = first ? 'Pick your first world' : 'Where to?';
  $('gateSay').hidden = !first && isAll(); $('gateSay').textContent = first ? 'It is free! Have a look at each one first. You can get the others later with coins.' : `You have 🪙${coins}. Finished tasks earn more, and every new world costs more than the last.`;
  $('gateClose').textContent = first ? 'Decide later' : 'Stay here';
  WORLDS.forEach((w, i) => {
    const b = buttons[i], have = isMine(w) && !first, tag = b.querySelector('.cost'); b.classList.toggle('locked', !have && !first);
    tag.hidden = have; tag.textContent = first ? '👀 Have a look' : `🔒 🪙${price}`; tag.classList.toggle('can', first || coins >= price);
    b.querySelector('.here').hidden = !have;
  });
}
const isAll = () => WORLDS.every(isMine);
function stay() { if (!visit) return; clearInterval(visit.timer); visit = null; $('tryBar').hidden = true; }
function goBack() { if (!visit) return; stay(); opts.look(null); }
function lookAt(w, hole) {
  trip = hole;
  clearTimeout(slow); slow = setTimeout(() => { trip = null; }, 6000);
  if (w === world()) through(() => {}); else opts.look(w.theme);
  showBar({ kind: 'world', id: w.id, name: w.name, price, first: !mine.length && w.about, get: () => opts.get(w.id) });
}
// Have a look at a theme from the shop
export function lookAtTheme(t, get) { opts.look(t.id); showBar({ kind: 'theme', id: t.id, name: t.name, price: t.price, get }); }
function showBar({ kind, id, name: what, price, first, get: buy }) {        // first: the text for a first world, which is free and has no clock
  if (visit) clearInterval(visit.timer);
  const bar = $('tryBar'), left = document.createElement('small'), coins = opts.coins();
  visit = { kind, id, until: Date.now() + LOOK_MS };
  const get = button('go', first ? '⭐ Start here' : coins >= price ? `Get it for 🪙${price}` : `🪙${price - coins} to go`, async () => { get.disabled = true; try { await buy(); } catch (e) { get.disabled = false; opts.onError(e.message); } });
  get.disabled = !first && coins < price;
  const name = document.createElement('b'); name.textContent = first ? what : `A look at ${what}`;
  bar.replaceChildren(name, left, get, button('chip', first ? 'See the others' : 'Go back', () => { goBack(); if (first) openPortal(); })); bar.hidden = false;
  if (first) { left.textContent = first; return; }                           // (take your time with the first one)
  const tick = () => { const s = Math.ceil((visit.until - Date.now()) / 1000); if (s <= 0) return goBack(); left.textContent = `${s} s`; bar.style.setProperty('--left', s * 1000 / LOOK_MS); };
  visit.timer = setInterval(tick, 500); tick();
}
export function party() {
  if (calm.matches) return;
  for (let i = 0; i < 36; i++) {
    const s = document.createElement('i'), x = (Math.random() - .5) * innerWidth * .9, y = -120 - Math.random() * 260; s.className = 'confetti'; s.style.background = ['--p1', '--p2', '--p3', '--accent', '--accent-2'].map((v) => `var(${v})`)[i % 5]; document.body.append(s);
    s.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${x * .8}px, ${y}px) rotate(300deg)`, offset: .35, easing: 'ease-in' }, { transform: `translate(${x}px, ${innerHeight * .7}px) rotate(900deg)`, opacity: 0 }], { duration: 1800 + Math.random() * 900, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => s.remove();
  }
}

function here() {                                                              // "You are here", and who looks out of the logo: somebody from the next world
  WORLDS.forEach((w, i) => { const on = w === world(); buttons[i].querySelector('.here').style.visibility = on ? '' : 'hidden'; if (on) buttons[i].setAttribute('aria-current', 'true'); else buttons[i].removeAttribute('aria-current'); });
  const next = WORLDS[(WORLDS.indexOf(world()) + 1) % WORLDS.length], who = Object.assign(document.createElement('div'), { className: 'pet' });
  $('peek').replaceChildren(who); pal(who, next); who.querySelector('.shadow')?.remove();
}

// Change the page (go) as a circle that opens from the portal you picked, or right away when there was none
export function through(go) {
  const hole = trip; trip = null; clearTimeout(slow);
  const done = () => { if (hole) $('gate').close(); go(); };
  if (!hole || calm.matches || document.hidden || !document.startViewTransition) return done();
  const r = hole.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(done).ready.then(() => root.animate(
    { clipPath: [`circle(${r.width / 2}px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
    { duration: 750, easing: 'cubic-bezier(.6,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
}
let slow = 0, asked = false;
export function openPortal() {
  if ($('gate').open) return;
  if (visit) goBack();
  tags();
  $('gate').showModal(); root.classList.add('portal-open'); buttons[mine?.length === 0 ? 0 : WORLDS.indexOf(world())].focus();
}

export function setupPortal(given) {                                        // travel(id), get(id): ask the server, and reject when that did not work · look(world | null): show it without asking · coins()
  const { travel, onError } = opts = given;
  const gate = $('gate');
  buttons = WORLDS.map((w) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'world' }), el = Object.assign(document.createElement('span'), { className: 'pet' });
    b.innerHTML = '<span class="hole"><span class="win"><i></i></span></span><b></b><small></small><span class="here">You are here</span><span class="cost" hidden></span>';
    b.querySelector('b').textContent = w.name; b.querySelector('small').textContent = w.about; b.querySelector('.hole').append(el); pal(el, w);
    b.style.setProperty('--winsky', w.sky); b.style.setProperty('--winground', w.ground);
    b.onmouseenter = b.onfocus = () => { el.dataset.action = 'cheer'; }; b.onmouseleave = b.onblur = () => { el.dataset.action = 'idle'; };
    b.onclick = () => {
      if (trip) return;
      if (!isMine(w)) return lookAt(w, b.querySelector('.hole'));
      if (w === world()) return gate.close();
      trip = b.querySelector('.hole');
      const failed = (e) => { if (!trip) return; trip = null; clearTimeout(slow); gate.close(); onError(e?.message || 'The portal did not open. Try again.'); };
      slow = setTimeout(failed, 6000); travel(w.id).catch(failed);
    };
    return b;
  });
  $('worlds').replaceChildren(...buttons);
  $('worldsBtn').onclick = openPortal; $('logo').onclick = () => phoneMenu() || openPortal();   // (on a phone the logo opens the menu, and that has a button for this)
  $('gateClose').onclick = () => gate.close();
  gate.onclose = () => { root.classList.remove('portal-open'); (visit ? $('tryBar').querySelector('button:not(:disabled)') : $('logo')).focus({ focusVisible: false, preventScroll: true }); };   // (Escape closes a dialog by itself)
  gate.onclick = (e) => { if (e.target === gate || e.target === $('worlds')) gate.close(); };
  gate.onkeydown = (e) => {
    e.stopPropagation();                                                       // the page's own keys wait
    const i = buttons.indexOf(document.activeElement), step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step && i >= 0) { e.preventDefault(); buttons[(i + step + buttons.length) % buttons.length].focus(); }
    else if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); (e.key === 'ArrowDown' ? $('gateClose') : buttons[WORLDS.indexOf(world())]).focus(); }
  };
  spiral(); here();
  document.addEventListener('themechange', spiral); document.addEventListener('worldchange', here);
  return {
    trying: () => visit?.kind === 'world',
    update(ev) { const at = visit?.kind === 'world' ? visit.id : null; mine = ev.worlds || null; price = ev.price || 0; tags(); if (at && mine?.includes(at)) stay(); return at; },
    starter: () => { if (!asked && !visit) openPortal(); asked = true; },
    goBack,
    gotTheme(name) { stay(); onError(`${name} is yours!`); party(); },
    welcome(id) { const w = WORLDS.find((x) => x.id === id); if (!w) return; if (gate.open) gate.close(); onError(mine.length === 1 ? `Welcome to ${w.name}!` : `${w.name} is yours!`); party(); },
  };
}
