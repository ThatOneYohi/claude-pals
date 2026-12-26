// Where a card goes: next to its pal, on the side with more room, without covering that pal, another card or (if possible) other pals.
const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
const rect = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h });

// pal, area, cards, pals: { left, top, right, bottom }. size: { w, h }. Returns { left, top }.
export function beside(pal, { w, h }, area, cards = [], pals = []) {
  const fitX = (x) => Math.max(area.left, Math.min(x, area.right - w)), fitY = (y) => Math.max(area.top, Math.min(y, area.bottom - h));
  const body = { left: pal.left + 30, right: pal.right - 30, top: pal.top, bottom: pal.bottom }, level = pal.top + 40;   // (the drawing is narrower than its box)
  const ys = [level, ...cards.flatMap((c) => [c.bottom + 10, c.top - h - 10])];
  let best = null;
  const xs = [body.right, body.left - w], near = (x) => Math.min(...xs.map((k) => Math.abs(k - x)));
  for (const x of [...xs, ...cards.flatMap((c) => [c.right + 10, c.left - w - 10])]) for (const y of ys) {
    const r = rect(fitX(x), fitY(y), w, h);
    const cost = cards.reduce((n, c) => n + overlap(r, c), 0) * 50 + overlap(r, body) * 8 + pals.reduce((n, p) => n + overlap(r, p), 0) + Math.abs(r.top - level) * 60 + near(r.left) * 20;
    if (!best || cost < best.cost - 1) best = { cost, left: r.left, top: r.top };
  }
  return { left: Math.round(best.left), top: Math.round(best.top) };
}

const $ = (id) => document.getElementById(id), box = (el) => el.getBoundingClientRect(), open = (el) => el && !el.hidden;
export function freeArea() {                                                   // what the header, the houses, the dock and open panels leave over
  const side = [$('logpanel'), $('shop'), $('book')].filter(open).map((e) => box(e).left), homes = $('homes'), boss = $('managerPanel');
  const area = { left: homes.children.length ? box(homes).right + 6 : 10, top: 74, right: Math.min(innerWidth - 10, ...side.map((x) => x - 10)), bottom: box(document.querySelector('.dock')).top - 8 };
  if (open(boss) && area.right - box(boss).right > 360) area.left = Math.max(area.left, box(boss).right + 10);
  return area;
}

// Keeps cards next to their pals while things move. cards(): [{ el, pal }] in order of importance, pals(): all pal elements in the yard.
export function setupBeside({ cards, pals }) {
  const place = () => {
    const list = cards(); if (!list.length) return;
    const small = innerWidth <= 900, area = freeArea(), yard = pals().map((el) => ({ el, r: box(el) })), taken = [];
    for (const { el, pal } of list) {
      if (small) { el.style.left = el.style.top = ''; continue; }               // (a small window: one stack in the middle, see style.css)
      const size = { w: el.offsetWidth, h: el.offsetHeight }, r = box(pal), round = pal.id === 'wheel' ? 30 : 0,   // (an open wheel fills its whole box)
        at = beside({ left: r.left - round, right: r.right + round, top: r.top, bottom: r.bottom }, size, area, taken, yard.filter((y) => y.el !== pal).map((y) => y.r));
      el.style.left = `${at.left}px`; el.style.top = `${at.top}px`;
      taken.push(rect(at.left, at.top, size.w, size.h));
    }
  };
  setInterval(place, 250); addEventListener('resize', place);
  return place;
}
