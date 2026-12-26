// A pal that sums up its memory (/compact) is not on the page: it leaves in the way of its world, and a sign keeps its spot.
// While Claude Code gets an update, pals with nothing to do go out for that in the same way (kind: 'meetup').
import { world, sceneId, calm, paint } from './worlds.js';
import { parse } from './drawing.js';

const out = new Map();                                                         // pal -> { line, ghost, kind }
export const isAway = (p) => out.has(p);
const side = (p) => { const r = p.el.getBoundingClientRect(); return r.left + r.width / 2 < innerWidth / 2 + 20 ? -1 : 1; };   // the nearest edge
// Jumps along the ground: how far, how long and how high one jump is, and how much it leans
function hops(dir, far, long, high, lean) {
  const n = Math.max(3, Math.round(far / long));
  return Array.from({ length: n * 4 + 1 }, (_, i) => { const t = i / (n * 4), a = Math.sin(t * n * Math.PI), k = Math.abs(a); return { transform: `translate(${dir * far * t}px, ${-k * high}px) rotate(${lean ? dir * k * lean : a * 5}deg)` }; });
}
export const lineFor = (used = [], kind = '') => { const { gone, meetup } = world(), all = kind ? meetup.signs : [...(gone[sceneId()] || []), ...gone.any], free = all.filter((l) => !used.includes(l)), pool = free.length ? free : all; return pool[Math.floor(Math.random() * pool.length)]; };

function putSign(p) {
  p.wrap.querySelector('.gone')?.remove();
  const me = out.get(p); me.line = lineFor([...out.values()].map((o) => o.line), me.kind);
  const g = Object.assign(document.createElement('div'), { className: 'gone', innerHTML: '<svg viewBox="0 -30 200 270" aria-hidden="true"></svg><p><b></b><small>back soon!</small></p>', title: me.kind ? `${p.name} is back as soon as the new Claude Code is here.` : `${p.name} is summing up its conversation (/compact) to make room.` });
  g.querySelector('svg').append(...parse(world().sign(side(p)))); g.querySelector('b').textContent = me.line; p.el.after(g);
}
async function film(p, back) {                                                 // coming back is the same film, backwards
  const me = out.get(p); me.ghost?.remove(); me.ghost = null;
  if (calm.matches || document.hidden || !p.el.offsetWidth) return true;
  const box = p.el.getBoundingClientRect(), dir = side(p), far = dir < 0 ? box.right + 40 : innerWidth - box.left + 40;
  const ghost = Object.assign(document.createElement('div'), { className: 'ghost' }), pet = p.el.cloneNode(false);
  ghost.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px`; pet.dataset.action = 'idle'; ghost.append(pet); document.body.append(ghost); paint(pet, p.look, p.el._paint.opts); me.ghost = ghost;
  const { steps, ms, add, parts = [[ghost, steps]] } = world().trip({ box, dir, far, ghost, hops }); if (add) ghost.insertAdjacentHTML('beforeend', add);   // (parts: what moves inside the ghost, when it is more than the ghost itself)
  await Promise.all(parts.map(([el, frames]) => el.animate(frames, { duration: Math.min(ms, 2600), direction: back ? 'reverse' : 'normal', fill: 'both' }).finished)).catch(() => {});
  ghost.remove(); if (me.ghost !== ghost) return false;
  me.ghost = null; return true;
}
export function leave(p, kind = '') {
  const gone = !!p.wrap.querySelector('.gone'); if (gone && out.get(p)?.kind === kind) return;
  out.get(p)?.ghost?.remove(); out.set(p, { line: '', ghost: null, kind }); putSign(p); if (!gone) film(p, false); p.wrap.classList.add('out');
}
export async function comeBack(p) {
  if (!out.has(p)) return;
  const me = out.get(p); p.wrap.querySelector('.gone')?.remove();
  if (await film(p, true) && out.get(p) === me) { out.delete(p); p.wrap.classList.remove('out'); }
}
export function forget(p) { out.get(p)?.ghost?.remove(); out.delete(p); }
document.addEventListener('worldchange', () => { for (const [p, me] of out) { me.ghost?.remove(); me.ghost = null; if (p.wrap.querySelector('.gone')) putSign(p); else { out.delete(p); p.wrap.classList.remove('out'); } } });
