// The Yard: the first world, drawn from the theme's own colours, so every theme repaints it. What a world has to export is in worlds.js.
import { seed } from './drawing.js';

const INK = '#23202e', K2 = '#2a2233';
const HOUSES = {
  // each kind of pal sleeps in its own kind of home. The big window is .house-window (style.css); a .lamp is a small one that lights up with it.
  cat: `<svg viewBox="0 0 100 86" class="house-svg"><rect x="12" y="38" width="76" height="42" rx="4" fill="#ffe3c2" stroke="#23202e" stroke-width="3"/><path d="M4 42 L50 8 L96 42 Z" fill="#ff9ec4" stroke="#23202e" stroke-width="3" stroke-linejoin="round"/><path d="M30 80 V58 a9 9 0 0 1 18 0 V80 Z" fill="#a27be0" stroke="#23202e" stroke-width="3"/><circle cx="43.5" cy="68" r="1.8" fill="#ffd84d" stroke="#23202e" stroke-width="1"/><circle class="lamp" cx="50" cy="27" r="5" fill="#3b3350" stroke="#23202e" stroke-width="2.5"/><circle cx="82" cy="74" r="6" fill="#7ec8ff" stroke="#23202e" stroke-width="2"/><path d="M77 72 q5 4 10 0" fill="none" stroke="#23202e" stroke-width="1.5"/></svg>`,
  dog: `<svg viewBox="0 0 100 86" class="house-svg"><rect x="12" y="38" width="76" height="42" rx="3" fill="#d9a066" stroke="#23202e" stroke-width="3"/><path d="M22 52h56M22 66h56" stroke="#b9803f" stroke-width="2"/><path d="M4 42 L50 10 L96 42 Z" fill="#e8584f" stroke="#23202e" stroke-width="3" stroke-linejoin="round"/><path d="M30 80 V58 a9 9 0 0 1 18 0 V80 Z" fill="#4d8fd6" stroke="#23202e" stroke-width="3"/><circle cx="43.5" cy="68" r="1.8" fill="#ffd84d" stroke="#23202e" stroke-width="1"/><g transform="translate(50 27) rotate(-18)"><rect x="-9" y="-2.5" width="18" height="5" rx="2.5" fill="#fff" stroke="#23202e" stroke-width="2"/><circle cx="-9" cy="-3" r="3.2" fill="#fff" stroke="#23202e" stroke-width="2"/><circle cx="-9" cy="3" r="3.2" fill="#fff" stroke="#23202e" stroke-width="2"/><circle cx="9" cy="-3" r="3.2" fill="#fff" stroke="#23202e" stroke-width="2"/><circle cx="9" cy="3" r="3.2" fill="#fff" stroke="#23202e" stroke-width="2"/></g></svg>`,
  bunny: `<svg viewBox="0 0 100 86" class="house-svg"><path d="M2 82 Q6 22 50 20 Q94 22 98 82 Z" fill="#7fd45a" stroke="#23202e" stroke-width="3"/><path d="M14 70 Q20 44 40 36" fill="none" stroke="#a5e783" stroke-width="4" stroke-linecap="round"/><path d="M30 82 V58 a9 9 0 0 1 18 0 V82 Z" fill="#b9793f" stroke="#23202e" stroke-width="3"/><circle cx="43.5" cy="68" r="1.8" fill="#ffd84d" stroke="#23202e" stroke-width="1"/><circle class="lamp" cx="50" cy="34" r="5" fill="#3b3350" stroke="#23202e" stroke-width="2.5"/><path d="M78 46 q4-12 8-14 q-1 8 3 14" fill="#ff9f43" stroke="#23202e" stroke-width="2" stroke-linejoin="round"/><path d="M80 44 l-3-8 M84 44 l1-9" stroke="#3fae3f" stroke-width="2.5" stroke-linecap="round"/><circle cx="22" cy="60" r="4" fill="#fff" stroke="#23202e" stroke-width="1.5"/><circle cx="22" cy="60" r="1.5" fill="#ffd04d"/></svg>`,
  bear: `<svg viewBox="0 0 100 86" class="house-svg"><rect x="70" y="10" width="12" height="22" fill="#9a9aa8" stroke="#23202e" stroke-width="3"/><rect x="10" y="34" width="80" height="46" rx="3" fill="#b9793f" stroke="#23202e" stroke-width="3"/><path d="M10 46h80M10 58h80M10 70h80" stroke="#8a5628" stroke-width="2.5"/><path d="M2 38 L50 8 L98 38 Z" fill="#6b4a33" stroke="#23202e" stroke-width="3" stroke-linejoin="round"/><path d="M30 80 V58 a9 9 0 0 1 18 0 V80 Z" fill="#5fa463" stroke="#23202e" stroke-width="3"/><circle cx="43.5" cy="68" r="1.8" fill="#ffd84d" stroke="#23202e" stroke-width="1"/><circle class="lamp" cx="50" cy="25" r="5" fill="#3b3350" stroke="#23202e" stroke-width="2.5"/><path d="M78 80 v-10 q0-3 3-3 h6 q3 0 3 3 v10 Z" fill="#ffc107" stroke="#23202e" stroke-width="2"/><path d="M78 69 q9 4 15 0" fill="none" stroke="#23202e" stroke-width="1.5"/></svg>`,
};

// The shop: shopfront.css opens the door and turns the lights on
const flaps = Array.from({ length: 7 }, (_, i) => {
  const x = 15 + i * 24.3;
  return `<path class="${i % 2 ? 'sf-white' : 'sf-stripe'}" d="M${x} 84 h24.3 v21 a12.15 11 0 0 1 -24.3 0 Z"/>`;
}).join('');
const bulbs = [[28, 126], [52, 131], [76, 133], [100, 134], [124, 133], [148, 131], [172, 126]].map(([x, y], i) => `<circle class="sf-bulb" style="--i:${i % 3}" cx="${x}" cy="${y}" r="3.6"/>`).join('');

const SHOP = `<svg viewBox="0 0 200 224" aria-hidden="true">
  <ellipse cx="100" cy="214" rx="96" ry="8" fill="rgba(30,80,20,.22)"/>
  <g class="sf-dim" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <rect x="146" y="26" width="17" height="34" fill="#e39a7b"/><rect x="142" y="21" width="25" height="9" rx="3" fill="#fff4e2"/>
    <path d="M36 44 H164 L188 86 H12 Z" fill="#b98be8"/>
    <path d="M42 57 H158 M34 71 H166" stroke="#9a6bcd" stroke-width="2.5"/>
    <rect x="20" y="84" width="160" height="128" rx="5" fill="#ffe9c9"/>
    <path d="M21.5 188 H178.5 V207 a3.5 3.5 0 0 1 -3.5 3.5 H25 a3.5 3.5 0 0 1 -3.5 -3.5 Z" fill="#f0b98d" stroke="none"/>
    <path d="M20 188 H180" stroke-width="2.5"/>
  </g>

  <g class="sf-dim"><rect x="32" y="138" width="68" height="46" rx="6" fill="#8fc3dc"/></g>
  <rect class="sf-lit" x="32" y="138" width="68" height="46" rx="6" fill="#ffe28a"/>
  <g transform="translate(-2.5 0)" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round">
    <g class="sf-item"><path d="M39 176 h22 M43 176 v-17 h14 v17 Z" fill="#4a4060"/><path d="M43.5 171 h13" stroke="#ff82b8" stroke-width="4"/></g>
    <g class="sf-item b"><path d="M66 176 l8 -23 l8 23 Z" fill="#5cc4ff"/><circle cx="74" cy="152" r="3.4" fill="#ffd04d"/></g>
    <g class="sf-item c"><path d="M83 176 v-12 l4.5 5 l3.5 -8 l3.5 8 l2.5 -3 v10 Z" fill="#ffd04d"/></g>
  </g>
  <path d="M38 157 l13 -14 M46 160 l17 -17" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>
  <rect x="32" y="138" width="68" height="46" rx="6" fill="none" stroke="${INK}" stroke-width="3"/>
  <g class="sf-dim" stroke="${INK}" stroke-width="2.5"><rect x="28" y="181" width="76" height="9" rx="3" fill="#fff4e2"/></g>

  <path d="M116 210 V152 a23 20 0 0 1 46 0 V210 Z" fill="#4a3550"/>
  <path class="sf-lit" d="M116 210 V152 a23 20 0 0 1 46 0 V210 Z" fill="#ffd873"/>
  <clipPath id="sfDoorway"><path d="M116 210 V152 a23 20 0 0 1 46 0 V210 Z"/></clipPath>
  <g clip-path="url(#sfDoorway)"><g class="sf-keeper" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M129 212 v-14 q0 -9 13 -9 q13 0 13 9 v14 Z" fill="#ff82b8"/>
    <path class="sf-paw" d="M154 196 q8 -4 6 -13" fill="none" stroke-width="7"/><path class="sf-paw" d="M154 196 q8 -4 6 -13" fill="none" stroke="#fff1dc" stroke-width="3.5"/>
    <path d="M129 170 l1 -13 l9 7 h6 l9 -7 l1 13 q3 5 0 11 q-4 9 -13 9 q-9 0 -13 -9 q-3 -6 0 -11 Z" fill="#fff1dc"/>
    <path d="M134.5 176 q2 -3.5 4 0 M145.5 176 q2 -3.5 4 0 M139 181.5 q1.5 2 3 0 q1.5 2 3 0" fill="none" stroke-width="2"/>
    <circle cx="133" cy="181" r="2.4" fill="#ffb3c9" stroke="none"/><circle cx="151" cy="181" r="2.4" fill="#ffb3c9" stroke="none"/>
  </g></g>
  <path d="M116 210 V152 a23 20 0 0 1 46 0 V210 Z" fill="none" stroke="${INK}" stroke-width="3"/>
  <g class="sf-dim"><g class="sf-door" stroke="${INK}" stroke-width="3" stroke-linejoin="round">
    <path class="sf-stripe" d="M116 210 V152 a23 20 0 0 1 46 0 V210 Z"/>
    <path d="M126 172 V155 a13 11.5 0 0 1 26 0 V172 Z" fill="#bfe6f5" stroke-width="2.4"/>
    <circle cx="154" cy="187" r="3.2" fill="#ffd04d" stroke-width="2"/>
    <g stroke-width="2"><rect x="126" y="177" width="22" height="12" rx="3" fill="#fff"/><path d="M137 186 c-7 -4 -3.5 -8 0 -5 c3.5 -3 7 1 0 5 Z" fill="#ff5f8f" stroke="none"/></g>
  </g></g>

  <path class="sf-spill" d="M116 211 H162 L182 224 H92 Z" fill="#ffe28a"/>
  <g class="sf-dim" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round">
    <rect x="110" y="208" width="58" height="8" rx="3" fill="#d8c4b4"/>
    <path d="M170 212 l2.5 -15 h14 l2.5 15 Z" fill="#e88a5f"/><circle cx="173" cy="189" r="7.5" fill="#63b957"/><circle cx="185" cy="189" r="7.5" fill="#63b957"/><circle cx="179" cy="182" r="8" fill="#7fd06b"/>
  </g>
  <g fill="#fff" stroke="${INK}" stroke-width="1.5"><circle cx="175" cy="186" r="2.5"/><circle cx="184" cy="181" r="2.5"/></g>

  <path d="M18 120 Q100 146 182 120" fill="none" stroke="${INK}" stroke-width="1.8"/>${bulbs}
  <g class="sf-dim" stroke="${INK}" stroke-width="3" stroke-linejoin="round">${flaps}<rect x="11" y="79" width="178" height="8" rx="4" fill="#fff4e2"/></g>

  <g class="sf-sign" stroke="${INK}" stroke-width="3"><rect x="44" y="28" width="96" height="40" rx="14" fill="#fff8ea"/>
    <text x="92" y="56" text-anchor="middle" stroke="none">Shop</text>
    <g stroke-width="2.2" stroke-linejoin="round"><path d="M81 28 v-15 h22 v15 Z" fill="#4a4060"/><path d="M74 28 h36" stroke-width="4" stroke-linecap="round"/><path d="M82.5 23 h19" stroke="#ff82b8" stroke-width="4"/></g></g>
  <g class="sf-sparkles" fill="#ffd04d" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round">
    ${[[22, 38, 0], [176, 48, 1], [160, 12, 2], [38, 14, 1]].map(([x, y, i]) => `<path style="--i:${i}" d="M${x} ${y - 8} l2.5 5.5 l5.5 2.5 l-5.5 2.5 l-2.5 5.5 l-2.5 -5.5 l-5.5 -2.5 l5.5 -2.5 Z"/>`).join('')}
  </g>
</svg>`;

// The manager's hand
const HAND = `<svg viewBox="0 0 200 178" aria-hidden="true">
  <g class="mg-case" stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M26 27 v-9 q0 -5 5 -5 h16 q5 0 5 5 v9" fill="none"/><rect x="6" y="26" width="66" height="46" rx="7" fill="#a8683a"/><path d="M6 45 H72" fill="none" stroke-width="3"/><rect x="33" y="40" width="12" height="11" rx="2.5" fill="#ffd04d" stroke-width="3"/></g>
  <g class="mg-arm sf-dim" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(-24 70 100)">
    <path d="M-50 66 H46 V126 H-50 Z" class="mg-suit"/><circle cx="36" cy="80" r="3" fill="#ffd04d" stroke-width="2"/><circle cx="36" cy="93" r="3" fill="#ffd04d" stroke-width="2"/>
    <rect x="44" y="62" width="17" height="68" rx="5" fill="#fff"/>
    <g class="mg-finger"><rect class="mg-skin" x="96" y="66" width="84" height="23" rx="11.5"/><path d="M166 71 q9 1 9 6.5 q-5 1 -9 0 Z" fill="#fff" stroke-width="2"/></g>
    <path class="mg-skin" d="M60 70 q14 -8 34 -6 q20 2 22 14 V112 q0 14 -16 14 H76 q-16 0 -16 -12 Z"/>
    <rect class="mg-skin" x="88" y="86" width="38" height="16" rx="8"/><rect class="mg-skin" x="86" y="100" width="36" height="15" rx="7.5"/><rect class="mg-skin" x="84" y="113" width="30" height="13" rx="6.5"/>
    <path class="mg-skin mg-thumb" d="M66 72 q4 -22 20 -24 q12 0 10 10 q-3 8 -12 11 q8 6 6 14"/>
  </g></g>
  <g class="mg-sign" stroke="${INK}" stroke-width="3"><rect x="22" y="140" width="132" height="35" rx="13" fill="#fff8ea"/><text x="88" y="165" text-anchor="middle" stroke="none">Manager</text></g>
</svg>`;

const nail = (x, y) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${K2}" opacity=".55"/>`;
const sign = () => `<ellipse cx="100" cy="230" rx="58" ry="8" fill="#000" opacity=".14"/><path d="M91 150V229H109V150Z" fill="#c08a55" stroke="${K2}" stroke-width="4" stroke-linejoin="round"/><rect x="8" y="62" width="184" height="96" rx="16" fill="#e9b872" stroke="${K2}" stroke-width="4"/><path d="M22 82H58M140 142H178M24 140H46" stroke="#c99550" stroke-width="4" stroke-linecap="round"/>${nail(20, 74)}${nail(180, 74)}
    <path d="M134 201v-6q0-5 5-5h12q5 0 5 5v6" fill="none" stroke="${K2}" stroke-width="4"/><rect x="118" y="200" width="54" height="31" rx="7" fill="#ff7a6b" stroke="${K2}" stroke-width="4"/><path d="M130 201v29M160 201v29" stroke="${K2}" stroke-opacity=".35" stroke-width="4"/><circle cx="145" cy="215" r="5.5" fill="#ffd94d" stroke="${K2}" stroke-width="2"/>
    <path d="M62 230Q60 212 64 202" fill="none" stroke="#4f9a4a" stroke-width="5" stroke-linecap="round"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${64 + 8 * Math.sin(a / 57.3)}" cy="${196 - 8 * Math.cos(a / 57.3)}" r="6" fill="#fff" stroke="${K2}" stroke-width="2"/>`).join('')}<circle cx="64" cy="196" r="5" fill="#ffd04d"/>`;
const place = (w, h) => { const n = Math.max(4, Math.round(w / 42)), at = (i) => { const t = i / n; return [10 + (w - 20) * t, 14 + Math.sin(t * Math.PI) * 26]; }, line = Array.from({ length: n + 1 }, (_, i) => at(i).join(' ')).join('L');
    return `<ellipse cx="${w / 2}" cy="${h - 76}" rx="${w / 2 - 4}" ry="25" fill="var(--g)" opacity=".34"/><ellipse cx="${w / 2}" cy="${h - 76}" rx="${w / 2 - 16}" ry="17" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="10 9" opacity=".75"/>
      <g stroke="#4a3347" stroke-width="3" stroke-linejoin="round">${[10, w - 10].map((x) => `<rect x="${x - 5}" y="8" width="10" height="${h - 80}" rx="4" fill="#c08a55"/><circle cx="${x}" cy="7" r="7" fill="var(--g)"/>`).join('')}<path d="M${line}" fill="none"/>${Array.from({ length: n }, (_, i) => { const [a, b] = at(i + .18), [c, d] = at(i + .82); return `<path class="flagl" style="--i:${i}" d="M${a} ${b}L${c} ${d}L${(a + c) / 2} ${(b + d) / 2 + 24}Z" fill="${i % 2 ? '#fff' : 'var(--g)'}"/>`; }).join('')}</g>`; };

/* The Yard, redrawn. Every colour comes from the theme, so Night, Beach and Autumn repaint it by themselves. */
function yard(el) { const r = seed(29), S = (n) => n.toFixed(0), mix = (a, k, b) => `color-mix(in srgb, ${a} ${k}%, ${b})`, F = (c) => `style="fill:${c}"`;
  const LEAF = 'var(--y-leaf)', LEAF2 = 'var(--y-leaf2)', LEAF3 = 'var(--y-leaf3)', WOOD = 'var(--y-wood)';
  const tree = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="4" cy="2" rx="46" ry="8" ${F('var(--y-shade)')}/><path d="M-11 2Q-6-40-9-78H11Q8-40 14 2Z" ${F(WOOD)}/><path d="M2-60L26-86M-2-50L-24-76" style="stroke:var(--y-wood)" stroke-width="7" stroke-linecap="round"/><g ${F(LEAF)}><circle cx="-34" cy="-96" r="32"/><circle cx="34" cy="-98" r="34"/><circle cx="0" cy="-132" r="40"/><circle cx="0" cy="-92" r="32"/></g><g ${F(LEAF2)}><circle cx="-38" cy="-104" r="21"/><circle cx="26" cy="-110" r="22"/><circle cx="-8" cy="-144" r="26"/></g><g ${F(LEAF3)}><circle cx="-44" cy="-110" r="8"/><circle cx="18" cy="-120" r="8"/><circle cx="-16" cy="-154" r="10"/></g></g>`;
  const round = (x, y, q) => `<path d="M${x} ${y}V${y - q * 1.2}" style="stroke:var(--y-wood)" stroke-width="${q * .22}"/><circle cx="${x}" cy="${y - q * 1.6}" r="${q}" ${F('var(--y-far)')}/><circle cx="${x - q * .28}" cy="${y - q * 1.85}" r="${q * .5}" ${F('var(--y-far2)')}/>`;
  const petal = (x, y, k, c) => `<g transform="translate(${S(x)} ${S(y)}) scale(${k})"><path d="M0 0V16" style="stroke:var(--y-leaf)" stroke-width="3" stroke-linecap="round"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(5 * Math.sin(a / 57.3)).toFixed(1)}" cy="${(-5 * Math.cos(a / 57.3)).toFixed(1)}" r="4" ${F(c)}/>`).join('')}<circle r="3" ${F('var(--y-core)')}/></g>`;
  const tuft = (x, y, k = 1) => `<path d="M${x} ${y}q-2-9-8-13M${x + 3} ${y}q0-11 1-16M${x + 6} ${y}q3-8 9-11" style="stroke:var(--y-tuft)" stroke-width="${3 * k}" stroke-linecap="round" fill="none"/>`;
  const FL = ['#fff', 'var(--accent-light)', 'var(--y-core)', 'color-mix(in srgb, var(--accent-2) 60%, #fff)'];
  const bush = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><g ${F(LEAF)}><circle cx="-40" cy="-18" r="28"/><circle cx="0" cy="-32" r="36"/><circle cx="42" cy="-18" r="29"/><rect x="-66" y="-18" width="136" height="24" rx="12"/></g><g ${F(LEAF2)}><circle cx="-44" cy="-26" r="16"/><circle cx="-6" cy="-44" r="21"/><circle cx="38" cy="-27" r="16"/></g>${[[-46, -14], [-20, -38], [6, -18], [26, -40], [48, -14]].map(([a, b], i) => petal(a, b, .95, FL[i % 4]).replace(/<path[^>]*>/, '')).join('')}</g>`;
  const cloud = (cls, k) => `<svg class="ycloud ${cls}" viewBox="0 0 220 100" width="${220 * k}" height="${100 * k}"><g ${F('var(--y-cloud2)')}><circle cx="52" cy="66" r="30"/><circle cx="102" cy="48" r="42"/><circle cx="156" cy="62" r="33"/><rect x="24" y="62" width="168" height="34" rx="17"/></g><g ${F('var(--cloud)')}><circle cx="50" cy="60" r="28"/><circle cx="100" cy="43" r="39"/><circle cx="152" cy="57" r="30"/><rect x="24" y="56" width="164" height="28" rx="14"/></g></svg>`;
  const pickets = Array.from({ length: 45 }, (_, i) => { const x = i * 36 + 6, y = 206 + 14 * Math.sin(x / 260); return `<path d="M${x} ${S(y + 48)}V${S(y + 4)}L${x + 9} ${S(y - 7)}L${x + 18} ${S(y + 4)}V${S(y + 48)}Z" class="pk"/><path d="M${x + 13} ${S(y + 48)}V${S(y)}L${x + 18} ${S(y + 4)}V${S(y + 48)}Z" class="pk2"/>`; }).join('');
  const rail = (dy) => 'M' + Array.from({ length: 41 }, (_, i) => `${i * 40} ${S(206 + dy + 14 * Math.sin(i * 40 / 260))}`).join('L');
  let lawn = ''; for (let i = 0; i < 34; i++) lawn += tuft(Math.round(r() * 1580), Math.round(262 + r() * 330), .8 + r() * .4);
  for (let i = 0; i < 40; i++) { const x = r() * 1600, y = 268 + r() * 320; lawn += petal(x, y, .55 + (y - 260) / 700, FL[i % 4]); }
  const L = (d, inner) => `<svg class="ylayer move" data-d="${d}" viewBox="0 0 1600 620" preserveAspectRatio="xMidYMax slice">${inner}</svg>`;
  el.innerHTML = `<div class="set sky"><div class="yglow"></div>${cloud('a', 1.05)}${cloud('b', .7)}${cloud('c', .85)}</div><div class="set day">
    ${L(4, `<path d="M0 620V190L110 96L190 160L300 40L420 170L520 110L640 200L800 120L930 190L1080 60L1210 176L1330 104L1440 178L1600 90V620Z" ${F('var(--y-mount)')}/><path d="M300 40L345 88L318 84L300 98L282 82L262 82ZM1080 60L1122 100L1098 98L1080 112L1062 96L1040 98ZM110 96L140 122L120 120L108 130L86 118Z" ${F('var(--y-snow)')}/>`)}
    ${L(9, `<path d="M0 620V190Q140 110 320 170T700 160T1060 170T1380 130T1600 170V620Z" ${F('var(--y-hill3)')}/>${[[60, 168, 13], [96, 158, 17], [420, 178, 15], [452, 182, 11], [760, 160, 16], [796, 162, 12], [1250, 152, 15], [1286, 148, 19], [1540, 160, 14]].map((a) => round(...a)).join('')}
      <g transform="translate(960 168)"><path d="M-17 6L-11-52H11L17 6Z" ${F('var(--y-wall)')}/><path d="M-15-50Q0-74 15-50Z" ${F('var(--accent)')}/><path d="M-5 6V-9a5 5 0 0 1 10 0V6Z" ${F(WOOD)}/><g transform="translate(0 -50)"><g class="mill">${[0, 90, 180, 270].map((a) => `<path d="M-2 0V-42H9V-10L2 0Z" transform="rotate(${a})" ${F('var(--y-sail)')}/>`).join('')}<circle r="4" ${F(WOOD)}/></g></g></g>
      <g transform="translate(560 172)"><path class="ysmoke" d="M15-42q-7-9 0-17t0-16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><rect x="-24" y="-24" width="48" height="30" ${F('var(--y-wall)')}/><rect x="11" y="-46" width="8" height="16" ${F(WOOD)}/><path d="M-32-22L0-48L32-22Z" ${F('var(--accent-2)')}/><rect x="-15" y="-15" width="11" height="11" ${F('var(--y-core)')}/><rect x="4" y="-15" width="11" height="21" ${F(WOOD)}/></g>`)}
    ${L(14, `<path d="M0 620V232Q220 160 460 218T900 214T1300 206T1600 232V620Z" ${F('var(--y-hill2)')}/>${tree(330, 246, .8)}${tree(1190, 240, .9)}${tree(690, 236, .55)}`)}
    <svg class="ylayer" viewBox="0 0 1600 620" preserveAspectRatio="xMidYMax slice"><path d="${rail(12)}" class="rl"/><path d="${rail(32)}" class="rl"/>${pickets}
      <path d="M0 620V${S(250)}${Array.from({ length: 41 }, (_, i) => `L${i * 40} ${S(248 + 14 * Math.sin(i * 40 / 260))}`).join('')}V620Z" ${F('var(--hill-back)')}/>
      <path d="M0 300Q400 262 800 296T1600 280V330Q1200 316 800 344T0 350ZM0 420Q400 384 800 410T1600 398V470Q1200 442 800 474T0 484Z" ${F('var(--y-band)')}/>
      ${bush(560, 262, .62)}${bush(1010, 276, .7)}${bush(30, 268, .8)}${tree(1500, 292, 1.35)}
      <path d="M0 620V520Q300 452 700 500T1600 470V620Z" ${F('var(--hill-front)')}/><path d="M0 520Q300 452 700 500T1600 470V481Q1100 520 700 511T0 532Z" ${F('var(--hill-edge)')}/>
      ${lawn}
      <g transform="translate(250 545)"><ellipse rx="70" ry="25" ${F('var(--y-band2)')}/><ellipse cy="-2" rx="62" ry="20" ${F('var(--y-pond)')}/><path d="M-36-7q14-6 30-5M10 6q14 2 28-3" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="34" cy="-8" rx="11" ry="4.5" ${F(LEAF)}/><g class="yduck"><path d="M-22 0Q-20 9-6 9Q12 9 13-5Q5 0-3-3Q0-19-12-20Q-23-19-22-7Z" fill="#fff" stroke="#4a3347" stroke-width="2.6" stroke-linejoin="round"/><path d="M-22-11l-9 3l9 3Z" fill="#ff9d3d" stroke="#4a3347" stroke-width="2"/><circle cx="-15" cy="-12" r="1.8" fill="#4a3347"/></g></g>
    </svg></div>
    <span class="flower f1" style="left:12.5%;bottom:17vh"></span><span class="flower f2" style="left:20%;bottom:3vh"></span><span class="flower f3" style="left:79%;bottom:9vh"></span><span class="flower f4" style="left:85%;bottom:19vh"></span>
    ${[0, 1].map((i) => `<svg class="yfly n${i}" viewBox="0 0 40 34" width="${30 - i * 6}"><g><path class="w" d="M20 18Q6-4 2 8Q0 20 20 20Q4 22 9 31Q17 32 20 20Z"/><path class="w r" d="M20 18Q34-4 38 8Q40 20 20 20Q36 22 31 31Q23 32 20 20Z"/><path d="M20 12V28" stroke="#4a3347" stroke-width="3" stroke-linecap="round"/></g></svg>`).join('')}`;
}
/* Night in the Yard: a glowing mushroom forest. Glows are plain gradients (no blur), so it stays light to draw. */
function forest(el) { const r = seed(77), GLOW = { c: '#3df5e6', m: '#ff4fd8', v: '#a56bff', l: '#b9ff57', o: '#ffa84a' }, DEEP = { c: '#0d6f8f', m: '#8c1c8f', v: '#4a24a8', l: '#2c8052', o: '#a83a5c' };
  const defs = Object.entries(GLOW).map(([k, c]) => `<radialGradient id="mg-${k}"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset=".45" stop-color="${c}" stop-opacity=".18"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><linearGradient id="ms-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset=".5" stop-color="${DEEP[k]}"/><stop offset="1" stop-color="#1b1650"/></linearGradient>`).join('');
  const CAPS = {   // each cap is drawn a few times, smaller and smaller, for the psychedelic rings
    dome: ['M-72-108Q-70-192 0-196Q70-192 72-108Q0-90-72-108Z', 72, -106, 13],
    bell: ['M-46-92Q-40-150-16-186Q0-214 16-186Q40-150 46-92Q0-78-46-92Z', 46, -90, 10],
    flat: ['M-88-118Q-70-166 0-168Q70-166 88-118Q0-98-88-118Z', 88, -116, 13],
  };
  const shroom = (x, y, k, shape, a, b, tilt = 0) => { const [d, rx, cy, ry] = CAPS[shape], ring = [a, b, a, b, a], beat = (r() * -3).toFixed(2);
    return `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${k})"><circle class="mhalo" style="animation-delay:${beat}s" cx="0" cy="-130" r="150" fill="url(#mg-${a})"/><path d="M-15 4Q-4-50-10-108H10Q6-50 16 4Q0 10-15 4Z" fill="url(#ms-${a})"/><path d="M-3-4Q3-50-1-100" fill="none" stroke="${GLOW[a]}" stroke-opacity=".65" stroke-width="2.4" stroke-linecap="round"/>
      <g class="mcap" style="animation-delay:${beat}s"><ellipse cx="0" cy="${cy}" rx="${rx}" ry="${ry}" fill="${GLOW[a]}"/>${[-.8, -.55, -.3, 0, .3, .55, .8].map((t) => `<path d="M${(t * rx * .25).toFixed(1)} ${cy - 2}L${(t * rx).toFixed(1)} ${(cy + ry * Math.sqrt(1 - t * t)).toFixed(1)}" stroke="${DEEP[a]}" stroke-width="2.4"/>`).join('')}
        ${ring.map((c, i) => `<path d="${d}" transform="translate(0 ${cy - 8}) scale(${1 - i * .19}) translate(0 ${-cy + 8})" fill="${i % 2 ? GLOW[c] : DEEP[c]}" ${i % 2 ? 'fill-opacity=".8"' : ''}/>`).join('')}
        <path d="${d}" fill="none" stroke="${GLOW[a]}" stroke-width="3"/>${[[-.55, -28, 6], [.5, -34, 7.5], [-.12, -20, 5], [.75, -16, 4]].map(([t, h, q]) => `<ellipse cx="${(t * rx).toFixed(1)}" cy="${cy + h}" rx="${q}" ry="${q * .8}" fill="#fff" fill-opacity=".92"/>`).join('')}</g></g>`; };
  const curl = (x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 0Q-10-50 8-84Q24-112 44-98Q58-84 44-72Q30-66 28-80Q30-88 37-85" fill="none" stroke="${GLOW[c]}" stroke-width="5" stroke-linecap="round"/>`;
  const root = (x, y, n, dir) => { let d = `M${x} ${y}`, out = ''; for (let i = 0; i < n; i++) { const nx = x + dir * (24 + r() * 40), ny = y + (r() - .35) * 34; d += `Q${(x + nx) / 2} ${(y + ny) / 2 + (r() - .5) * 26} ${nx.toFixed(0)} ${ny.toFixed(0)}`; if (r() < .6) out += `M${nx.toFixed(0)} ${ny.toFixed(0)}q${(dir * 18).toFixed(0)} ${(12 + r() * 20).toFixed(0)} ${(dir * 34).toFixed(0)} ${(18 + r() * 24).toFixed(0)}`; x = nx; y = ny; } return d + out; };
  const L = (d, inner) => `<svg class="ylayer move" data-d="${d}" viewBox="0 0 1600 620" preserveAspectRatio="xMidYMax slice">${inner}</svg>`;
  const mini = (x, y, k) => ['c', 'm', 'v', 'l', 'o'].map((c, i, a) => [c, a[(i + 2) % 5]])[Math.floor(r() * 5)].reduce((p, q) => shroom(x, y, k, ['dome', 'bell', 'flat'][Math.floor(r() * 3)], p, q, (r() - .5) * 18));
  let stars = '', small = ''; for (let i = 0; i < 90; i++) stars += `<circle cx="${(r() * 1600).toFixed(0)}" cy="${(r() * 560).toFixed(0)}" r="${(.8 + r() * 1.8).toFixed(1)}" fill="${['#fff', '#bff8ff', '#ffc4f3'][i % 3]}"/>`;
  for (const [x, y] of [[190, 330], [214, 338], [560, 306], [588, 312], [1000, 318], [1026, 312], [1270, 352], [1298, 344], [700, 408], [724, 414], [1040, 440], [360, 440], [386, 446], [1180, 470], [470, 474], [860, 460], [60, 470], [84, 478]]) small += mini(x, y, .16 + r() * .16);
  el.insertAdjacentHTML('beforeend', `<div class="set magic"><svg class="mstars" viewBox="0 0 1600 620" preserveAspectRatio="xMidYMid slice">${stars}</svg>
    <div class="aurora"></div><div class="aurora b"></div>
    <svg class="mmoon" viewBox="-160 -160 320 320"><defs>${defs}</defs><circle r="155" fill="url(#mg-v)"/>${[104, 86, 70].map((q, i) => `<circle class="mring" style="--i:${i}" r="${q}" fill="none" stroke="${[GLOW.v, GLOW.m, GLOW.c][i]}" stroke-width="${3 + i}" stroke-dasharray="${[14, 22, 34][i]} ${[10, 12, 9][i]}" stroke-linecap="round"/>`).join('')}<circle r="54" fill="#fdf3ff"/><circle cx="-16" cy="-12" r="11" fill="#e3cdf7"/><circle cx="18" cy="14" r="15" fill="#e3cdf7"/><circle cx="14" cy="-26" r="6" fill="#e3cdf7"/><circle cx="-20" cy="24" r="7" fill="#e3cdf7"/></svg>
    ${L(5, `<g opacity=".42">${shroom(150, 260, 1.5, 'bell', 'v', 'c')}${shroom(480, 250, 1.75, 'flat', 'v', 'm')}${shroom(760, 250, 1.35, 'bell', 'c', 'v')}${shroom(1010, 250, 1.8, 'dome', 'v', 'c')}${shroom(1290, 250, 1.4, 'flat', 'm', 'v')}${shroom(1560, 260, 1.7, 'bell', 'c', 'v')}</g><path d="M0 620V236Q200 176 420 222T860 214T1260 212T1600 232V620Z" fill="#2a1f6e"/>`)}
    ${L(13, `${shroom(262, 272, 1.55, 'dome', 'm', 'o', -4)}${shroom(645, 262, 1.62, 'bell', 'c', 'v', 3)}${shroom(850, 262, 1.2, 'flat', 'l', 'c', -3)}${shroom(1105, 268, 1.7, 'flat', 'm', 'v', 2)}${shroom(1450, 276, 1.95, 'dome', 'c', 'm', 4)}${curl(390, 262, 1.1, 'l')}${curl(985, 262, .9, 'c')}${curl(1290, 268, 1.2, 'o')}`)}
    <svg class="ylayer" viewBox="0 0 1600 620" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="mground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f5a73"/><stop offset=".3" stop-color="#1d3a68"/><stop offset="1" stop-color="#1a1547"/></linearGradient></defs>
      <path d="M0 620V262Q220 236 460 256T900 250T1300 254T1600 264V620Z" fill="url(#mground)"/><path d="M0 262Q220 236 460 256T900 250T1300 254T1600 264" fill="none" stroke="#3df5e6" stroke-opacity=".7" stroke-width="4"/>
      ${[[262, 276, 6, 1, 'm'], [240, 276, 4, -1, 'm'], [645, 268, 6, 1, 'c'], [630, 268, 5, -1, 'c'], [1105, 272, 6, 1, 'v'], [1090, 272, 6, -1, 'v'], [1440, 282, 7, -1, 'c'], [850, 268, 5, 1, 'l']].map(([x, y, n, d, c], i) => `<path class="myc" style="--i:${i}" d="${root(x, y + 6, n, d)}" fill="none" stroke="${GLOW[c]}" stroke-width="2.6" stroke-linecap="round"/>`).join('')}
      ${small}
      <g transform="translate(250 545)"><ellipse rx="96" ry="40" fill="url(#mg-c)"/><ellipse rx="66" ry="22" fill="#0e6f8f" stroke="#3df5e6" stroke-width="3"/>${[0, 1].map((i) => `<ellipse class="mrip" style="--i:${i}" rx="58" ry="18" fill="none" stroke="#8ffcf2" stroke-width="2"/>`).join('')}</g>
    </svg>${Array.from({ length: 26 }, (_, i) => `<i class="spore" style="left:${(r() * 100).toFixed(1)}%;bottom:${(90 + r() * 330).toFixed(0)}px;--s:${(3 + r() * 5).toFixed(1)}px;--c:${Object.values(GLOW)[i % 5]};--t:${(7 + r() * 9).toFixed(1)}s;--d:-${(r() * 14).toFixed(1)}s;--x:${((r() - .5) * 90).toFixed(0)}px"></i>`).join('')}</div>`);
}
/* Beach in the Yard: water up to the horizon, palms and a boat. */
function beach(el) { const palm = (x, y, k, f = 1) => `<g transform="translate(${x} ${y}) scale(${k * f} ${k})"><path d="M-8 4Q-2-70 22-128L34-124Q14-66 12 4Z" fill="#b98552"/><path d="M-5-20l15 2M0-50l14 3M8-80l14 5M17-106l12 5" stroke="#94643a" stroke-width="4"/>${[[-62, -30, '#3f9f6a'], [70, -34, '#3f9f6a'], [-74, 14, '#5cbf7d'], [82, 10, '#5cbf7d'], [-30, -52, '#5cbf7d'], [40, -56, '#7dd694']].map(([a, b, c]) => `<path d="M28-126Q${28 + a * .5} ${-126 + b - 24} ${28 + a} ${-126 + b + 18}Q${28 + a * .45} ${-126 + b + 4} 28-126Z" fill="${c}"/>`).join('')}<circle cx="22" cy="-118" r="8" fill="#8a5a3c"/><circle cx="36" cy="-114" r="8" fill="#a06b46"/></g>`;
  el.insertAdjacentHTML('beforeend', `<div class="set shore"><svg class="ylayer" viewBox="0 0 1600 620" preserveAspectRatio="xMidYMax slice">
    <rect x="-20" y="118" width="1640" height="180" fill="var(--sea)"/><rect x="-20" y="118" width="1640" height="34" fill="#fff" opacity=".22"/><path d="M1010 120Q1050 78 1110 88Q1160 62 1220 120Z" fill="#8fcfa0"/>
    ${[160, 188, 218].map((y, i) => `<path class="ywave" style="--i:${i}" d="M-80 ${y}${'q20-9 40 0t40 0'.repeat(22)}" fill="none" stroke="#fff" stroke-opacity="${.35 + i * .13}" stroke-width="${3 + i}"/>`).join('')}
    <g class="yduck"><g transform="translate(590 150) scale(1.2)"><path d="M4-6V-74L48-14Z" fill="#fff"/><path d="M-2-6V-62L-34-14Z" fill="var(--accent)"/><path d="M-42-4H54L40 16H-28Z" fill="#b9683a"/></g></g>
    <path d="M0 620V262Q200 236 460 262T900 256T1300 252T1600 268V620Z" fill="#fff" opacity=".85" transform="translate(0 -9)"/><path d="M0 620V262Q200 236 460 262T900 256T1300 252T1600 268V620Z" fill="var(--hill-back)"/>
    <path d="M0 330Q400 292 800 326T1600 310V360Q1200 346 800 374T0 380ZM0 620V520Q300 452 700 500T1600 470V620Z" fill="var(--hill-front)" opacity=".55"/>
    ${palm(300, 284, 1.45)}${palm(1476, 300, 1.7, -1)}${palm(1010, 276, .95)}
    <g transform="translate(660 300)"><path d="M0 0L14-120" stroke="#fff" stroke-width="7"/><path d="M-56-88Q-34-146 18-140Q72-130 78-72Q50-90 32-76Q14-94-8-82Q-30-100-56-88Z" fill="var(--accent)"/><path d="M18-140Q-6-120-8-82Q14-94 32-76Q36-116 18-140Z" fill="#fff"/></g></svg></div>`);
}

const ICE = `<svg class="case" viewBox="112 184 66 52"><path d="M134 201v-6q0-5 5-5h12q5 0 5 5v6" fill="none" stroke="${K2}" stroke-width="4"/><rect x="118" y="200" width="54" height="31" rx="7" fill="#ff7a6b" stroke="${K2}" stroke-width="4"/><circle cx="145" cy="215" r="5.5" fill="#ffd94d"/></svg>`;
// unread mail at a house: a mailbox on a pole, in the colours of the theme
const MAIL = `<path d="M25 40 V60" stroke="#4a3347" stroke-width="8" stroke-linecap="round"/><path d="M25 40 V60" stroke="#b9793f" stroke-width="4" stroke-linecap="round"/><g transform="rotate(-9 15 14)"><rect x="3" y="7" width="26" height="22" rx="2" fill="#fff" stroke="#4a3347" stroke-width="2.5"/><path d="M4 9 L16 19 L28 9" fill="none" stroke="#4a3347" stroke-width="2"/></g><path d="M4 42 V27 a9 9 0 0 1 9-9 H37 a9 9 0 0 1 9 9 V42 Z" fill="var(--accent)" stroke="#4a3347" stroke-width="3" stroke-linejoin="round"/><path d="M4 42 V27 a9 9 0 0 1 18 0 V42 Z" fill="var(--accent-dark)" stroke="#4a3347" stroke-width="3" stroke-linejoin="round"/><path d="M36 32 V6" stroke="#4a3347" stroke-width="3" stroke-linecap="round"/><path d="M36 5 H48 V14 H36 Z" fill="var(--accent-2)" stroke="#4a3347" stroke-width="2.5" stroke-linejoin="round"/>`;

export default {
  id: 'yard', name: 'The Yard', about: 'Cats, dogs, bunnies and bears', theme: 'meadow', scene: 'meadow', face: 1,
  sky: 'linear-gradient(#7fd0ff, #e9f8ff 70%)', ground: '#a6e977',
  build(el) { yard(el); forest(el); beach(el); },
  extra: { look: '<g class="shut"><path d="M56 96Q70 108 84 96M116 96Q130 108 144 96" fill="none" stroke="#4a3347" stroke-width="4.6" stroke-linecap="round"/></g>' },   // closed eyes that look asleep, not squashed
  house: (look) => HOUSES[look.species] || HOUSES.cat, mail: MAIL, shop: SHOP, hand: HAND, place, sign,
  words: { away: '🏖️ On vacation', give: '🏖️ Give vacation', booked: '🧳 Vacation booked', back: "I'm back, and I feel brand new! 🌴" },
  meetup: { icon: '🎓', signs: ['Off to a meetup', 'Getting a promotion', 'At a workshop', 'Back to school', 'Learning new tricks'],
    back: ['I got promoted! 🎓', 'What a meetup! I learned so much.', 'New tricks, same me! 🐾', 'They gave me a diploma! 📜'] },
  gone: {
    any: ['Off on vacation', 'Gone fishing', 'Out for a walk', 'Getting ice cream', 'Chasing butterflies', 'Having a picnic'],
    meadow: ['Flying a kite'], night: ['Dancing with mushrooms', 'Counting stars'], beach: ['Gone surfing', 'Building a sandcastle'], autumn: ['Jumping in leaves', 'Picking apples'],
  },
  trip: ({ dir, far, hops }) => ({ steps: hops(dir, far, 62, 12, 0), ms: 500 + far * 2.3, add: ICE }),   // waddles off with a suitcase
};
