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
const edge = () => (innerWidth <= 640 ? 36 : 176);   // where the bus starts: next to the houses, or at the side of a phone
const chipBox = (e) => {   // (a pal in its house: just above the roof)
  if (e.matches('.house, button')) { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, top: r.top + 4 }; }
  const r = e.getBoundingClientRect(), k = r.width / 200; return { x: r.left + r.width / 2, y: r.top + 184 * k, h: 72 * k, top: r.top + 112 * k, k }; };
function layout() {
  const el = document.querySelector('.bus'), on = [...document.querySelectorAll('#yard > .pet-wrap:not(.homed, .leaving)')].map((wrap) => ({ pet: wrap.querySelector(':scope > .pet'), kids: [...wrap.querySelectorAll('.kid:not(.leaving) .pet')] })).filter(({ pet }) => { const r = pet.getBoundingClientRect(); const x = (r.left + r.right) / 2; return innerWidth <= 640 ? x > 50 && x < innerWidth - 50 : r.right > 190 && r.left < innerWidth - 40; });   // (not the ones you have to scroll to)
  if (!on.length) { el.replaceChildren(); return; }
  const box = on.map((p) => chipBox(p.pet)); busY = Math.round(Math.max(96, Math.min(...box.map((b) => b.top - 58), ...on.flatMap((p) => p.kids.map((k) => chipBox(k).top - 26)))));
  // it ends at the manager and the shop; where those are buttons in the header, it runs into the message box
  const left = edge(), right = innerWidth - 22, low = innerHeight - 190, there = (id) => document.getElementById(id).offsetWidth > 0, box0 = innerHeight - 40;
  let g = `<path d="M${left} ${busY}H${right - 14}l14 14V${there('shopfront') ? `${low}l-14 14H${innerWidth - 77}l-14 14V${low + 34}` : box0}M${left} ${busY}l-14 14V${there('manager') ? `${innerHeight - 170}l-14 14H96` : box0}"/>`;
  on.forEach((p, i) => { const { x, top } = box[i], d = `M${x} ${top}V${busY + 14}l${x > innerWidth / 2 ? -14 : 14} -14`; g += `<path d="${d}"/>${!['idle', 'sleep', 'vacation', 'fresh', 'cheer'].includes(p.pet.dataset.action) ? `<path class="live ${p.pet.dataset.action}" d="${d}"/>` : ''}<circle cx="${x + (x > innerWidth / 2 ? -14 : 14)}" cy="${busY}" r="3.500"/>`;
    for (const k of p.kids) { const b = chipBox(k), s = Math.sign(b.x - x), y = Math.max(box[i].y - 44, Math.min(box[i].y + 44, b.y)), x0 = x + s * box[i].h, x1 = b.x - s * b.h; const turn = Math.abs(b.y - y) < 6 ? `M${x0} ${b.y}H${x1}` : `M${x0} ${y}H${x0 + s * 12}V${b.y}H${x1}`; g += `<path d="${turn}"/>${k.dataset.action === 'cheer' ? '' : `<path class="live" d="${turn}"/>`}`; } });
  el.replaceChildren(...parse(g));
}

// A message is one byte that runs along the traces
function send(from, to) {
  layout();
  const a = chipBox(from), b = chipBox(to), dir = Math.sign(b.x - a.x) || 1, d = `M${a.x} ${a.top}V${busY + 14}l${14 * dir} -14H${b.x - 14 * dir}l${14 * dir} 14V${b.top}`, el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), byte = [0, 1, 1, 0, 1, 0, 0, 1];
  el.setAttribute('class', 'wire byteway'); el.append(...parse(`<path class="way" d="${d}"/>${byte.map((v) => `<rect class="packet b${v}" x="-5" y="-5" width="10" height="10" rx="1.500"/>`).join('')}`)); document.body.append(el);
  const way = el.querySelector('.way'), len = way.getTotalLength(), ms = 500 + len * .9, steps = Array.from({ length: 61 }, (_, i) => { const p = way.getPointAtLength(len * i / 60); return { transform: `translate(${p.x}px, ${p.y}px)` }; });
  el.querySelectorAll('.packet').forEach((k, i) => k.animate([...steps.slice(0, 60), { ...steps[60], opacity: 0 }], { duration: ms, delay: i * 70, fill: 'both' }));
  setTimeout(() => el.remove(), ms + 700);
}

export default {
  id: 'bin', name: 'Binary', about: 'Just faces, for a calm screen', theme: 'paper', scene: 'paper', face: 0,
  sky: '#f7f7f4', ground: 'linear-gradient(#cfd0cb 0 3px, #f7f7f4 3px)',
  build(el) { el.innerHTML = '<svg class="bus" aria-hidden="true"></svg>'; },
  style: 'chip', whole: chipSVG,                                               // no arms, no props: a drawing of its own
  house: () => bHouse, shop: B_SHOP, hand: B_HAND, place, sign, layout, send, plain: true,   // plain: no emoji
  words: { away: 'Compacting', give: 'Compact', booked: 'Compact booked', back: "I'm back, with plenty of free memory." },
  meetup: { icon: '+1', signs: ['Recompiling', 'At a tech talk', 'Merging upgrades', 'Getting more bits', 'Shipping version n+1'],
    back: ['Rebuilt. 0 errors, 0 warnings.', 'Now with more bits.', 'n = n + 1', 'Promoted to 64 bit.'] },
  gone: { any: ['Defragmenting', 'Zipping files', 'Flushing the cache', 'Swapping to disk', 'Counting to 1', 'Rounding down', 'Taking out the trash', 'Garbage collecting'] },
  trip: ({ dir, far, ghost }) => {                                        // shrinks to one bit and leaves along its trace
    const up = busY - chipBox(ghost).y, at = (x, y, k) => `translate(${x}px, ${y}px) scale(${k})`; ghost.style.transformOrigin = '50% 68%';
    return { steps: [{ transform: at(0, 0, 1) }, { transform: at(0, -8, 1), offset: .12 }, { transform: at(0, 0, .07), offset: .34 }, { transform: at(0, up, .07), offset: .55 }, { transform: at(dir * far, up, .07) }], ms: 1700 };
  },
};
