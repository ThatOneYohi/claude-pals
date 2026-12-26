// Worlds: the page can look like more than one place. A world has its own pals, houses, shop, hand, scenery, messages and signs;
// the theme (a .css file with `--world`) picks the world and its colours, and `--scene` picks the scenery in it.
//
// To add one: a drawing file like world-robot.js, a line in WORLDS here, a .css file next to robot.css, its items in items.js, and a theme or two.
// A world's drawing file exports:
//   id, name, about, sky, ground, face      what the portal shows (face: which look stands there) · theme, scene: what it starts with
//   build(el)                               puts the scenery on the page · layout(scene): redraws what depends on where the pals stand (optional)
//   style, kind(n), skin(look, id, kind)    the pals: { back, feet, body, head, arm(x) }, drawn on the bones of pet.js · whole(n): or a drawing of its own
//   helper                                  what an agent wears on its head: an item, or a drawing (optional)
//   house(look, kind), shop, hand           same size and class names as the Yard's, so hover, lights and WFH keep working
//   place(w, h), sign(side), trip(…)        what stands around a group, the sign a pal leaves behind, how it leaves
//   send(from, to)                          how a message flies over (none: a paper plane) · gone, words: what the signs and buttons say
//   meetup                                  where pals go while Claude Code gets an update: signs, what they say when they are back, and an icon
import { petSVG, LOOKS, lookVars } from './pet.js';
import { SHOPS, itemOf, YARD_HATS } from './items.js';
import { group, parse, seed } from './drawing.js';
import { throwPlane } from './plane.js';
import yard from './world-yard.js';
import robot from './world-robot.js';
import trail from './world-trail.js';
import bin from './world-bin.js';

export const WORLDS = [yard, robot, trail, bin];
const page = globalThis.document, root = page?.documentElement || { dataset: {} }, byId = (id) => WORLDS.find((w) => w.id === id) || yard;
export const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') || { matches: false };   // (the tests load this file without a page)
let now = byId(root.dataset.world), scene = root.dataset.scene || now.scene;
export const world = () => now, sceneId = () => scene;
export const plain = (text) => (now.plain ? text.replace(/^[^\p{L}\p{N}*]+/u, '').replace(/\s*\p{Extended_Pictographic}\uFE0F?$/u, '') : text);   // no emoji in a world without them

// ---------- drawing a pal ----------
// The bones (arms, head, blink, laptop, clock, "!", Zzz) are always the ones in pet.js. A world only swaps the body on them.
// opts: gear (what it wears, by world), head (only its head), kid (an agent), world (another one than this page's)
let serial = 0;
// opts.round: a portrait for a round frame. The middle (always x 100), its height and how much fits around it: ears, antennas and hats stay in, and the body runs on to the edge.
const PORTRAIT = { yard: [80, 204], robot: [80, 204], bunny: [84, 232], trail: [92, 224], bin: [146, 208] };
export function paint(el, look, opts = {}) {
  el._paint = { look, opts };
  const w = opts.world || now, n = Math.max(0, LOOKS.indexOf(look)), id = `w${serial++}`, kind = w.kind?.(n);
  el.innerHTML = w.whole ? w.whole(n) : petSVG(look, id, { head: opts.head });
  if (w.whole && opts.head) el.querySelector('.pet-svg').setAttribute('viewBox', '24 76 152 156');
  if (opts.round) { const [y, d] = PORTRAIT[['yard', 'robot'].includes(w.id) && look.species === 'bunny' ? 'bunny' : w.id]; el.querySelector('.pet-svg').setAttribute('viewBox', `${100 - d / 2} ${y - d / 2} ${d} ${d}`); }
  for (const [k, v] of Object.entries({ ...lookVars(look), '--own': look.dress })) el.style.setProperty(k, v);
  for (const [k, v] of [['style', w.style], ['kind', kind]]) if (v) el.dataset[k] = v; else delete el.dataset[k];
  if (w.extra) el.querySelector('.look').append(...group('', w.extra.look).childNodes);
  if (w.skin) {
    const skin = w.skin(look, id, kind), all = el.querySelector('.all'), head = el.querySelector('.head');
    for (const e of [...all.querySelectorAll(':scope > :is(.tail, .shoe, .base-dress, .outfit), .hat'), ...[...head.children].filter((c) => !c.matches('.p-shades'))]) e.remove();
    all.prepend(group('cr', skin.back + skin.feet + skin.body)); head.prepend(group('cr', skin.head));
    for (const a of all.querySelectorAll('.arm')) { for (const e of [...a.children]) if (!e.matches('.prop')) e.remove(); a.prepend(group('cr', skin.arm(a.classList.contains('armL') ? 60 : 140))); }
    if (w.style === 'robot') all.setAttribute('shape-rendering', 'crispEdges');
  }
  if (w.flag) el.querySelector('.flagcloth')?.replaceChildren(...parse(w.flag));   // the flag it holds up when it has news
  dressUp(el, opts.gear);
}
// Hangs what it wears on the drawing (again). Everything a world sells is drawn after the body, so a few places to hang things are enough.
export function dressUp(el, gear = el._paint.opts.gear) {
  const { look, opts } = el._paint, w = opts.world || now, wears = { ...gear?.[w.id] }, all = el.querySelector('.all'), head = el.querySelector('.head'); opts.gear = gear;
  if (w === yard && el.dataset.hat) wears.hat = el.dataset.hat;                // (a hat of the Yard is one of all its hats)
  for (const e of all.querySelectorAll('.item')) e.remove();
  for (const v of ['--ledc', '--metal']) el.style.removeProperty(v);
  el.style.setProperty('--own', look.dress);
  const own = all.querySelector(':scope > .cr') || all.querySelector(':scope > .of-cape-clasp') || all.firstElementChild;
  const hang = { head: (g) => head.append(g), back: (g) => all.prepend(g), chest: (g) => own.after(g), neck: (g) => own.after(g), buddy: (g) => all.append(g), gadget: (g) => el.querySelector('.p-run')?.append(g) };
  for (const slot of SHOPS[w.id]?.slots || []) {
    const it = itemOf(w.id, slot.id, wears[slot.id]); if (!it) continue;
    if (slot.color) el.style.setProperty(slot.color, it[3]);
    else if (slot.prop) { if (!opts.head) for (const at of el.querySelectorAll(`.${slot.prop}`)) at.append(group('item', it[3])); }   // (the hand is drawn twice)
    else if (!opts.head || slot.at === 'head') hang[slot.at](group(`item at-${slot.at}`, it[3]));
  }
  if (opts.kid && w.helper) head.append(group('item at-head', Array.isArray(w.helper) ? itemOf(w.id, ...w.helper)[3] : w.helper));
  for (const k of ['chest', 'gadget', 'back']) el.toggleAttribute(`data-${k}`, !!wears[k]);
}
export const setGear = (el, gear) => { if (el?._paint) dressUp(el, gear); };
export { YARD_HATS };

export const mailbox = () => `<svg viewBox="0 0 50 62" class="mailbox-svg" aria-hidden="true">${now.mail}</svg>`;
export const houseArt = (look) => now.house(look, now.kind?.(Math.max(0, LOOKS.indexOf(look))));

// ---------- the page ----------
const box = page && Object.assign(page.createElement('div'), { className: 'scene', ariaHidden: 'true' });
function build() {
  box.className = `scene ${now.id}w`; box.replaceChildren(); now.build(box);
  document.getElementById('shopfront').innerHTML = now.shop;
  const hand = document.getElementById('manager'); hand.querySelector('svg')?.remove(); hand.insertAdjacentHTML('afterbegin', now.hand);
}
// The theme changed: go to its world. Everything that is drawn already gets its new look.
export function enter(id, sc) {
  const next = byId(id), moved = next !== now; now = next; scene = sc || now.scene;
  Object.assign(root.dataset, { world: now.id, scene });
  if (moved) { build(); for (const el of document.querySelectorAll('.pet')) if (el._paint && !el._paint.opts.world) paint(el, el._paint.look, el._paint.opts); }
  document.dispatchEvent(new CustomEvent('worldchange', { detail: { moved } }));
  layoutSoon();
}
export function setupWorlds() {
  Object.assign(root.dataset, { world: now.id, scene });
  document.getElementById('bow').after(box); build();
  const r = seed(7);                                                           // they come out with the stars
  document.getElementById('fireflies').append(...Array.from({ length: 14 }, () => { const i = document.createElement('i'); i.className = 'spore'; i.style.cssText = `left:${(r() * 100).toFixed(1)}%;bottom:${(210 + r() * 200).toFixed(0)}px;--s:${(3 + r() * 3).toFixed(1)}px;--c:#ffe98a;--t:${(6 + r() * 7).toFixed(1)}s;--d:-${(r() * 12).toFixed(1)}s;--x:${((r() - .5) * 90).toFixed(0)}px`; return i; }));
  const watch = new MutationObserver(layoutSoon), yardEl = document.getElementById('yard');
  watch.observe(yardEl, { subtree: true, childList: true, attributeFilter: ['data-action', 'class', 'style'] });
  yardEl.addEventListener('scroll', layoutSoon); addEventListener('resize', layoutSoon);
  addEventListener('pointermove', (e) => {                                     // the hills far away follow the mouse a little
    if (calm.matches || e.pointerType === 'touch') return;
    const k = e.clientX / innerWidth - .5; for (const l of box.querySelectorAll('.move')) l.style.translate = `${-k * l.dataset.d}px 0`;
  });
}
let raf = 0, later = 0;
const redraw = () => now.layout?.(scene);
export function layoutSoon() {                                                 // now, and again when things stopped moving
  if (!now.layout) return;
  cancelAnimationFrame(raf); raf = requestAnimationFrame(redraw); clearTimeout(later); later = setTimeout(redraw, 560);
}

// ---------- messages ----------
// from, to: { el: what it leaves from or lands on, pet: the drawing (missing when it sleeps in its house) }
export function sendMail(from, to) {
  if (!now.send) return throwPlane(from, to);
  if (document.hidden || calm.matches || !from.el.offsetWidth || !to.el.offsetWidth) return;
  now.send(from.pet || from.el, to.pet || to.el);
}
