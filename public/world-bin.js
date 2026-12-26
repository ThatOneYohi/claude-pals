// Binary: just faces, on chips that talk to each other. Two inks (--ln on --pg) and one colour for every pal (--ledc).
import { LN, art1, parse } from './drawing.js';

// Eyes are made of a 1 (a bar) or a 0 (a ring), so everybody has their own pair.
const EYE = { 1: (x) => `<rect x="${x - 4}" y="130" width="8" height="30" rx="1.5" fill="var(--on)"/>`, 0: (x) => `<rect x="${x - 9.5}" y="131.5" width="19" height="27" rx="7" fill="none" stroke="var(--on)" stroke-width="4"/>`, s: (x) => `<rect x="${x - 7}" y="138" width="14" height="14" rx="1.5" fill="var(--on)"/>`, i: (x) => `<rect x="${x - 10}" y="141" width="20" height="8" rx="1.5" fill="var(--on)"/>` };
const PAIRS = ['11', '00', '10', 'ss', '01', 'ii', '1s', '0i'];
const pins = [66, 88.7, 111.3, 134].map((v) => `M${v} 98V84M${v} 210V224M44 ${v + 54}H30M156 ${v + 54}H170`).join('');
const chipSVG = (n) => { const [a, b] = PAIRS[n % PAIRS.length]; return `<svg class="pet-svg" viewBox="0 -30 200 270"><g class="all"><g class="cr"><path class="pins" d="${pins}" stroke="var(--ln)" stroke-width="4" fill="none"/><rect class="die" x="42" y="96" width="116" height="116" rx="9"/><circle class="one" cx="56" cy="110" r="4.5"/></g><g class="head">
  <g class="eyes">${EYE[a](78)}${EYE[b](122)}</g><path class="lids" d="M68 147H88M112 147H132"/><path class="glad" d="M67 152L78 139L89 152M111 152L122 139L133 152"/><path class="m m0" d="M${93 - n % 3 * 3} 178H${107 + n % 3 * 3}"/><path class="m m1" d="M88 174Q100 188 112 174"/><rect class="m m2" x="94" y="171" width="12" height="13" rx="4"/><g class="m m3">${[88, 100, 112].map((x, i) => `<circle style="--i:${i}" cx="${x}" cy="178" r="3"/>`).join('')}</g>
  <g class="byte">${Array.from({ length: 8 }, (_, i) => `<rect style="--i:${i}" x="${61 + i * 10}" y="194" width="7" height="7" rx="1"/>`).join('')}</g></g></g></svg>`; };
const bHouse = `<svg viewBox="0 0 100 86" class="house-svg"><path d="M34 14V6M50 14V6M66 14V6M34 74V82M50 74V82M66 74V82M20 28H12M20 44H12M20 60H12M80 28H88M80 44H88M80 60H88" stroke="var(--line)" stroke-width="3"/><rect x="20" y="14" width="60" height="60" rx="6" fill="var(--pg)" stroke="var(--line)" stroke-width="2.5"/><path class="off" d="M34 42H44M56 42H66" stroke="var(--text-dim)" stroke-width="3.5" stroke-linecap="round"/><path class="lit" d="M39 34V50M61 34V50M44 60H56" stroke="var(--ln)" stroke-width="4" stroke-linecap="round"/><circle class="lit" cx="28" cy="22" r="3" fill="var(--dress)"/></svg>`;
const B_SHOP = `<svg viewBox="0 0 200 224" aria-hidden="true"><g ${LN}><path d="M30 104V212H170V104"/><path d="M22 72H178V92Q178 106 165 106T152 92Q152 106 139 106T126 92Q126 106 113 106T100 92Q100 106 87 106T74 92Q74 106 61 106T48 92Q48 106 35 106T22 92Z"/><path d="M48 72V92M74 72V92M100 72V92M126 72V92M152 72V92"/><rect x="46" y="126" width="58" height="46" rx="4"/><path d="M122 212V126H154V212"/><path d="M58 158V142M70 158V142M92 150a6 8 0 1 0-12 0a6 8 0 1 0 12 0"/></g><circle cx="146" cy="172" r="4" fill="var(--accent)"/><text x="100" y="54" text-anchor="middle" font-size="24" font-weight="600" fill="var(--ln)">shop</text></svg>`;
const B_HAND = `<svg viewBox="0 0 200 178" aria-hidden="true"><g class="mg-arm"><path d="M76 34L76 112L95 96L108 124L122 118L109 90L134 88Z" ${LN} transform="translate(-6 0)"/></g><text x="96" y="160" text-anchor="middle" font-size="22" font-weight="600" fill="var(--ln)">manager</text></svg>`;

const sign = () => `<rect x="42" y="96" width="116" height="116" rx="9" fill="none" stroke="var(--line)" stroke-width="2.500" stroke-dasharray="7 7"/>${[66, 88.7, 111.3, 134].map((v) => `<g fill="var(--line)"><circle cx="${v}" cy="84" r="3"/><circle cx="${v}" cy="224" r="3"/><circle cx="30" cy="${v + 54}" r="3"/><circle cx="170" cy="${v + 54}" r="3"/></g>`).join('')}`;
const place = (w, h, low = 0) => `<rect x="2" y="16" width="${w - 4}" height="${h - 20 + low}" rx="12" fill="none" stroke="var(--g)" stroke-width="2"/>`;

// ---------- the traces: one line from every chip to a shared bus. A working chip's line is moving; its agents hang on their own chip ----------
let busY = 0;
const edge = () => (innerWidth <= 640 ? 36 : 176);                             // where the bus starts: next to the houses, or at the side of a phone
const there = (id) => document.getElementById(id).offsetWidth > 0;             // (the manager and the shop: in a small window they are buttons in the header)
const lean = (x) => (x > edge() + 28 ? -14 : 14);                                      // every line turns towards the manager
const BYTE = [0, 1, 1, 0, 1, 0, 0, 1], bits = BYTE.map((v) => `<rect class="packet b${v}" x="-5" y="-5" width="10" height="10" rx="1.500"/>`).join('');
const chipBox = (e) => {   // (a pal in its house: just above the roof)
  if (e.matches('.house, button')) { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, top: r.top + 4 }; }
  const r = e.getBoundingClientRect(), k = r.width / 200; return { x: r.left + r.width / 2, y: r.top + 184 * k, h: 72 * k, top: r.top + 112 * k, k }; };
// where a chip stands when it is not hopping or popping up (the yard shrinks on a low screen: --small)
function restBox(e) {
  const yard = document.getElementById('yard'), at = yard.getBoundingClientRect(), z = at.width / yard.offsetWidth; let x = -yard.scrollLeft, y = 0; for (let n = e; n && n !== yard; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
  const k = e.offsetWidth / 200 * z; return { x: at.left + x * z + 100 * k, y: at.top + y * z + 184 * k, h: 72 * k, top: at.top + y * z + 112 * k, k };
}
// the bus from the tip of the manager's arrow (or from behind the message box) to its first corner
function toManager() {
  const x = edge(), y = innerHeight - 156, up = [[x - 14, busY + 14], [x, busY]];
  return there('manager') ? [[53, y + 50], [53, y + 14], [67, y], [x - 28, y], [x - 14, y - 14], ...up] : [[x - 14, innerHeight - 40], ...up];
}
const lines = new Map();                                                       // pal -> its connection: it grows out of the bus when the pal comes, and back into it when the pal goes
const put = (el, d) => { if (el.getAttribute('d') !== d) el.setAttribute('d', d); };   // (only what changed, so that nothing starts over)
const emptyY = () => { const yard = document.getElementById('yard'), r = yard.getBoundingClientRect(); return r.bottom - 376 * r.width / yard.offsetWidth; };   // (its height when nobody is there)
function layout() {
  const el = document.querySelector('.bus'), on = [...document.querySelectorAll('#yard > .pet-wrap:not(.homed, .leaving)')].map((wrap) => ({ pet: wrap.querySelector(':scope > .pet'), kids: [...wrap.querySelectorAll('.kid:not(.leaving) .pet')] })).filter((p) => { p.box = restBox(p.pet); const { x, k } = p.box; return innerWidth <= 640 ? x > 50 && x < innerWidth - 50 : x + 100 * k > 190 && x - 100 * k < innerWidth - 40; });   // (not the ones you have to scroll to)
  if (!el.firstChild) { lines.clear(); el.append(...parse('<path class="main"/><g><circle cx="53" r="3.500"/><circle r="3.500"/></g>')); }
  busY = Math.round(Math.max(innerWidth <= 640 || innerHeight <= 520 ? 12 : 96, Math.min(emptyY(), ...on.map((p) => p.box.top - 44))));   // (always at the same height: the helpers stand below it, see helpers)
  const right = innerWidth - 22, low = innerHeight - 190, shop = innerWidth - 91, shopHere = there('shopfront');
  put(el.firstChild, `M${toManager().join('L')}L${right - 14} ${busY}l14 14V${shopHere ? `${low}l-14 14H${shop + 14}l-14 14V${innerHeight - 134}` : innerHeight - 40}`);
  const ends = el.children[1].children; ends[0].style.display = there('manager') ? '' : 'none'; ends[1].style.display = shopHere ? '' : 'none'; ends[0].setAttribute('cy', innerHeight - 106); ends[1].setAttribute('cx', shop); ends[1].setAttribute('cy', innerHeight - 134);
  for (const [pet, g] of lines) if (!on.some((p) => p.pet === pet)) { lines.delete(pet); if (pet.offsetWidth && !pet.closest('.leaving')) g.remove(); else { g.classList.add('off'); setTimeout(() => g.remove(), 450); } }   // (only scrolled away: nothing to see)
  for (const { pet, kids, box } of on) {
    let g = lines.get(pet); if (!g) { [g] = parse('<g class="conn"><path class="tr" pathLength="1"/><path class="live"/><circle r="3.500"/><g class="kidlines"></g></g>'); lines.set(pet, g); el.append(g); }
    const [tr, live, dot, more] = g.children, { x, top } = box, d = `M${x} ${top}V${busY + 14}l${lean(x)} -14`, state = pet.dataset.action, rests = ['idle', 'sleep', 'vacation', 'fresh', 'cheer'].includes(state);
    put(tr, d); put(live, d); dot.setAttribute('cx', x + lean(x)); dot.setAttribute('cy', busY); live.setAttribute('class', `live ${rests ? 'still' : state}`);
    const art = kids.map((k) => { const b = chipBox(k), s = Math.sign(b.x - x), y = Math.max(box.y - 44, Math.min(box.y + 44, b.y)), x0 = x + s * box.h, x1 = b.x - s * b.h, turn = Math.abs(b.y - y) < 6 ? `M${x0} ${b.y}H${x1}` : `M${x0} ${y}H${x0 + s * 12}V${b.y}H${x1}`; return `<path d="${turn}"/>${k.dataset.action === 'cheer' ? '' : `<path class="live" d="${turn}"/>`}`; }).join('');
    if (more.dataset.art !== art) { more.dataset.art = art; more.replaceChildren(...parse(art)); }
  }
}

// The way from anything to the bus, along the lines you see
function wayIn(e) {
  if (e.id === 'manager') return toManager();
  if (e.matches('.house')) {   // (on a phone the houses are a street at the bottom: up from the roof, and along it to the side)
    const b = e.getBoundingClientRect(), y = Math.round(b.top + b.height * .4), x = edge(), start = innerWidth <= 640 ? [[b.left + b.width / 2, b.top + 4], [b.left + b.width / 2, b.top - 4], [x - 14, b.top - 4]] : [[b.right - 26, y], [x - 14, y]];
    return [...start, [x - 14, busY + 14], [x, busY]];
  }
  const { x, top } = e.closest('#yard') ? restBox(e) : chipBox(e); return [[x, top], [x, busY + 14], [x + lean(x), busY]];
}
function route(from, to) {
  const a = wayIn(from), b = wayIn(to), up = (w) => w.findIndex(([x]) => x === edge() - 14);
  if (up(a) >= 0 && up(b) >= 0) { a.length = up(a) + 1; b.length = up(b) + 1; }   // (both on the left: no need to go all the way up)
  return `M${[...a, ...b.reverse()].join('L')}`;
}

// A message is one byte that runs along them
function send(from, to) {
  layout();
  const d = route(from, to), el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('class', 'wire byteway'); el.append(...parse(`<path class="way" d="${d}"/>${bits}`)); document.body.append(el);
  const way = el.querySelector('.way'), len = way.getTotalLength(), ms = 500 + len * .9, steps = Array.from({ length: 61 }, (_, i) => { const p = way.getPointAtLength(len * i / 60); return { transform: `translate(${p.x}px, ${p.y}px)` }; });
  el.querySelectorAll('.packet').forEach((k, i) => k.animate([...steps.slice(0, 60), { ...steps[60], opacity: 0 }], { duration: ms, delay: i * 70, fill: 'both' }));
  setTimeout(() => el.remove(), ms + 700);
}

// Compacting: the chip is squeezed into one byte, which runs along its own line and the bus to the manager
function trip({ ghost }) {
  layout();
  const pet = ghost.firstChild, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), [goal, end] = toManager()[0];
  svg.setAttribute('class', 'wire byteway'); svg.style.zIndex = -1;             // (behind the chip: the bits come out of it)
  svg.append(...parse(`<path class="way" d="M${[...wayIn(ghost), ...toManager().reverse()].join('L')}"/><circle class="got" cx="${goal}" cy="${end}" r="26"/>${bits}`)); ghost.prepend(svg);
  const way = svg.querySelector('.way'), len = way.getTotalLength(), ms = Math.min(2600, 1300 + len * .7), ease = (t) => (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2);
  const ride = (i) => { const from = .2 + i * .02, to = .78 + i * .02, at = (t) => { const p = way.getPointAtLength(len * ease(t)); return `translate(${p.x}px, ${p.y}px)`; };
    return [{ transform: at(0), opacity: 0 }, ...Array.from({ length: 61 }, (_, k) => ({ transform: at(k / 60), opacity: 1, offset: from + (to - from) * k / 60 })), { transform: at(1), opacity: 0, offset: to + .02 }, { transform: at(1), opacity: 0 }]; };
  pet.style.transformOrigin = '50% 41.5%';                                     // (the top pins, where its line starts)
  return { ms, parts: [
    [pet, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: .07 }, { transform: 'scale(.9, .5)', offset: .16 }, { transform: 'scale(.3, .4)', offset: .26 }, { transform: 'scale(0)', offset: .38 }, { transform: 'scale(0)' }]],
    [way, [{ opacity: 0 }, { opacity: .5, offset: .2 }, { opacity: .5, offset: .88 }, { opacity: 0 }]],
    [svg.querySelector('.got'), [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(.2)', opacity: 0, offset: .78 }, { transform: 'scale(.5)', opacity: 1, offset: .82 }, { transform: 'scale(1)', opacity: 0 }]],
    ...[...svg.querySelectorAll('.packet')].map((k, i) => [k, ride(i)]),
  ] };
}

// unread mail at a house: an envelope, plugged in like everything else here
const MAIL = `<path d="M15 44V58M25 44V58M35 44V58" stroke="var(--ln)" stroke-width="2.500"/><rect x="4" y="14" width="42" height="30" rx="4" fill="var(--pg)" stroke="var(--ln)" stroke-width="2.500"/><path d="M5 17L25 32L45 17" fill="none" stroke="var(--ln)" stroke-width="2.500" stroke-linejoin="round"/><circle cx="46" cy="14" r="5" fill="var(--accent)" stroke="var(--pg)" stroke-width="2"/>`;

export default {
  id: 'bin', name: 'Binary', about: 'Just faces, for a calm screen', theme: 'paper', scene: 'paper', face: 0,
  sky: '#f7f7f4', ground: 'linear-gradient(#cfd0cb 0 3px, #f7f7f4 3px)',
  build(el) { el.innerHTML = '<svg class="bus" aria-hidden="true"></svg>'; },
  style: 'chip', whole: chipSVG,                                               // no arms, no props: a drawing of its own
  house: () => bHouse, mail: MAIL, shop: B_SHOP, hand: B_HAND, place, sign, layout, send, helpers: { top: 110, perSide: 2 }, plain: true,   // plain: no emoji
  words: { away: 'Compacting', give: 'Compact', booked: 'Compact booked', back: "I'm back, with plenty of free memory." },
  meetup: { icon: '+1', signs: ['Recompiling', 'At a tech talk', 'Merging upgrades', 'Getting more bits', 'Shipping version n+1'],
    back: ['Rebuilt. 0 errors, 0 warnings.', 'Now with more bits.', 'n = n + 1', 'Promoted to 64 bit.'] },
  gone: { any: ['Defragmenting', 'Zipping files', 'Flushing the cache', 'Swapping to disk', 'Counting to 1', 'Rounding down', 'Taking out the trash', 'Garbage collecting'] },
  trip,
};
