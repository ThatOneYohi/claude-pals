// Robot Arcade: robots in an old video game. Everything is made of squares.
import { px, bits, two, mirror, mirrorAt, K, INKS, pic, seed, parse } from './drawing.js';

const ROBOT_EARS = {   // the same animal, as antennas
  cat: mirror(`<path d="M44 44V20H52V8H60V20H70V30H80V44Z" class="metal ol"/><path d="M54 40V26H60V32H68V40Z" class="dress"/>`),
  dog: mirror(`<path d="${px(16, 48, 26, 62, 6)}" class="dress ol"/><rect x="24" y="58" width="6" height="34" fill="#fff" opacity=".4"/><rect x="38" y="58" width="8" height="14" class="metal-d ol"/>`),
  bunny: mirror(`<rect x="60" y="-8" width="14" height="50" class="metal ol"/><rect x="65" y="4" width="4" height="30" class="dress"/><path d="${px(55, -26, 24, 22, 5)}" class="bulb ol"/>`),
  bear: mirror(`<path d="${px(28, 20, 38, 36, 9)}" class="metal ol"/><path d="${px(38, 29, 18, 18, 5)}" class="dress"/>`),
};
const robot = (look) => ({
  back: '',
  feet: [77, 123].map((cx) => `<rect x="${cx - 8}" y="200" width="16" height="14" class="metal-d ol"/><path d="${px(cx - 20, 210, 40, 18, 5)}" class="dress ol"/><rect x="${cx - 13}" y="214" width="16" height="4" fill="#fff" opacity=".55"/>`).join(''),
  body: `<rect x="88" y="132" width="24" height="16" class="metal-d ol"/><path d="${px(56, 143, 88, 62, 8)}" class="dress ol"/><path d="M66 147H132V151H66Z" fill="#fff" opacity=".45"/><path d="M62 192H138V199H134V202H66V199H62Z" fill="#0b1030" opacity=".25"/>
    <g class="chestbox"><path d="${px(76, 158, 48, 32, 5)}" class="screen ol" style="stroke-width:3"/>${bits(['.X.X.', 'XXXXX', '.XXX.', '..X..'], 100, 164, 5, 'chest')}</g>`,
  head: `${ROBOT_EARS[look.species]}
    <path d="${px(32, 38, 136, 102, 10)}" class="metal ol"/><path d="M44 43H156V49H44Z" fill="#fff" opacity=".6"/><path d="M42 126H158V134H42Z" fill="#0b1030" opacity=".18"/>
    <rect x="24" y="76" width="10" height="28" class="metal-d ol"/><rect x="166" y="76" width="10" height="28" class="metal-d ol"/>
    <path d="${px(44, 56, 112, 70, 8)}" class="screen ol"/><path d="M54 61H78V65H58V73H54Z" fill="#fff" opacity=".22"/>
    <g class="rf calm"><g class="look"><g class="blink">${two(['.X.', 'XXX', 'XXX', '.X.'], 77)}</g></g>${bits(['X...X', '.XXX.'], 100, 108, 5)}</g>
    <g class="rf busy">${two(['XXX', 'XXX'], 82)}<rect class="led scan" x="62" y="108" width="22" height="7"/></g>
    <g class="rf load">${two(['XXX', '.X.'], 76)}<g>${[78, 95, 112].map((x) => `<rect class="led sq" x="${x}" y="104" width="10" height="10"/>`).join('')}</g></g>
    <g class="rf call">${bits(['XX', 'XX', 'XX', 'XX', '..', 'XX'], 100, 68, 8)}${bits(['X', 'X', 'X'], 72, 80, 7)}${bits(['X', 'X', 'X'], 128, 80, 7)}</g>
    <g class="rf joy">${two(['..X..', '.X.X.', 'X...X'], 76, 6)}${bits(['XXXXX', 'XXXXX', '.XXX.'], 100, 104, 5)}</g>
    <g class="rf off">${two(['XXXX'], 90)}${bits(['XX'], 100, 110, 5)}</g>
    <g class="rf err">${two(['X.X', '.X.', 'X.X'], 76)}${bits(['.XXX.', 'X...X'], 100, 106, 5)}</g>`,
  arm: (cx) => `<rect x="${cx - 7}" y="150" width="14" height="34" class="metal-d ol"/><path d="M${cx - 6} 160h12M${cx - 6} 169h12" stroke="#0b1030" stroke-width="3"/><path d="M${cx - 13} 180h26v20h-8v-9h-10v9h-8z" class="metal ol"/><path d="${px(cx - 13, 138, 26, 26, 5)}" class="metal ol"/><rect x="${cx - 5}" y="146" width="10" height="10" class="dress"/>`,
});

const rHouse = (species) => `<svg viewBox="0 0 100 86" class="house-svg" shape-rendering="crispEdges">
  ${{ cat: mirrorAt(50, `<path d="M16 26V8H22V14H28V20H34V26Z" class="dress" stroke="${K}" stroke-width="3"/>`),
      dog: mirrorAt(50, `<path d="${px(1, 26, 12, 32, 3)}" class="dress" stroke="${K}" stroke-width="3"/>`),
      bunny: mirrorAt(50, `<rect x="28" y="-4" width="6" height="26" fill="#a9bddb" stroke="${K}" stroke-width="3"/><path d="${px(25, -14, 12, 12, 3)}" class="dress" stroke="${K}" stroke-width="3"/>`),
      bear: mirrorAt(50, `<path d="${px(12, 6, 22, 22, 6)}" class="dress" stroke="${K}" stroke-width="3"/><rect x="19" y="13" width="8" height="8" fill="#a9bddb"/>`) }[species]}
  <path d="${px(8, 20, 84, 62, 6)}" fill="#a9bddb" stroke="${K}" stroke-width="3"/><path d="M14 24H86V28H14Z" fill="#fff" opacity=".7"/><path d="M10 31H90V37H10Z" class="dress"/><path d="M14 74H86V80H14Z" fill="${K}" opacity=".2"/>
  <path d="M22 81V50H27V45H44V50H49V81Z" class="dress" stroke="${K}" stroke-width="3"/><path d="M35 47V80" stroke="${K}" stroke-width="2.5"/><path d="M26 52H31V56H26Z" fill="#fff" opacity=".6"/>
  <rect class="lamp" x="45" y="12" width="10" height="9" fill="#3b4880" stroke="${K}" stroke-width="2.5"/>
  <rect x="55" y="66" width="28" height="11" fill="${K}"/>${[0, 1, 2, 3].map((i) => `<rect class="cell" style="--i:${i}" x="${57.5 + i * 6}" y="68.5" width="4.5" height="6"/>`).join('')}</svg>`;
const word = (t, x, y, size, fill) => `<text x="${x}" y="${y}" text-anchor="middle" stroke="none" style="font:${size};fill:${fill}">${t}</text>`;
const R_SHOP = `<svg viewBox="0 0 200 224" aria-hidden="true" shape-rendering="crispEdges">
  <g class="sf-dim" stroke="${K}" stroke-width="4"><path d="${px(14, 66, 172, 148, 8)}" fill="#6f86c4"/><path d="M22 74H178V80H22Z" fill="#fff" opacity=".5" stroke="none"/><path d="M20 192H180V206H20Z" fill="#46568f" stroke="none"/><rect x="26" y="112" width="74" height="60" fill="#0a1330"/></g>
  <rect class="sf-lit" x="28" y="114" width="70" height="56" fill="#234a6b"/>
  <g><g class="sf-item">${bits(['.XXX.', '.XXX.', 'XXXXX'], 43, 128, 5, 'r1')}</g><g class="sf-item b">${bits(['X.X.X', 'XXXXX', 'XXXXX'], 81, 128, 5, 'r2')}</g><g class="sf-item c">${bits(['.X.X.', 'XXXXX', '.XXX.', '..X..'], 62, 147, 5, 'r3')}</g></g><rect x="26" y="112" width="74" height="60" fill="none" stroke="${K}" stroke-width="4"/>
  <g class="sf-dim" stroke="${K}" stroke-width="3"><rect x="26" y="178" width="34" height="9" fill="#0a1330"/><rect x="68" y="177" width="11" height="11" fill="#ff5d73"/><rect x="86" y="177" width="11" height="11" fill="#39ff6a"/></g>
  <rect x="114" y="126" width="54" height="84" fill="#161d46"/><rect class="sf-lit" x="114" y="126" width="54" height="84" fill="#ffd873"/>
  <clipPath id="rdoor"><rect x="114" y="126" width="54" height="84"/></clipPath><g clip-path="url(#rdoor)"><g class="sf-keeper" stroke="${K}" stroke-width="3"><rect x="126" y="190" width="30" height="24" fill="#ff5d73"/><path class="sf-paw" d="M154 196V180H162V200H154Z" fill="#a9bddb"/><path d="${px(121, 154, 40, 34, 4)}" fill="#d5e0f2"/><rect x="127" y="161" width="28" height="19" fill="#0a1330"/><path d="M133 166h5v6h-5zM144 166h5v6h-5z" fill="#39ff6a" stroke="none"/></g>
    <g class="sf-dim"><g class="sf-door" stroke="${K}" stroke-width="3"><rect x="114" y="126" width="54" height="84" class="sf-stripe"/><path d="M114 140H168M114 154H168M114 168H168M114 182H168M114 196H168"/><rect x="134" y="200" width="14" height="5" fill="#ffc53d"/></g></g></g>
  <rect x="114" y="126" width="54" height="84" fill="none" stroke="${K}" stroke-width="4"/><path class="sf-spill" d="M114 212H168L184 224H98Z" fill="#ffe28a"/>
  <g class="sf-dim" stroke="${K}" stroke-width="3">${Array.from({ length: 8 }, (_, i) => `<path class="${i % 2 ? 'sf-white' : 'sf-stripe'}" d="M${8 + i * 23} 86h23v18h-6v6h-11v-6h-6z"/>`).join('')}</g>
  ${[26, 56, 86, 116, 146, 176].map((x, i) => `<rect class="sf-bulb" style="--i:${i % 3}" x="${x - 4}" y="74" width="8" height="8"/>`).join('')}
  <g class="sf-sign" stroke="${K}" stroke-width="4"><path d="M60 50V68M140 50V68" stroke-width="8"/><path d="${px(30, 14, 140, 42, 6)}" fill="#0a1330"/><path d="${px(36, 20, 128, 30, 4)}" fill="none" stroke="#ffc53d" stroke-width="3"/>${word('SHOP', 102, 45, "20px 'Press Start 2P', monospace", '#ffc53d')}</g></svg>`;
const R_HAND = `<svg viewBox="0 0 200 178" aria-hidden="true" shape-rendering="crispEdges">
  <g class="mg-case" stroke="${K}" stroke-width="4"><path d="M8 22H64V28H70V74H8Z" fill="#5cc8ff"/><rect x="20" y="22" width="34" height="18" fill="#d5e0f2"/><rect x="42" y="25" width="7" height="12" fill="${K}" stroke="none"/><rect x="18" y="50" width="42" height="24" fill="#fff"/></g>
  <g class="mg-arm sf-dim" stroke="${K}" stroke-width="4"><g transform="translate(0 -8) rotate(-16 70 100)">
    <rect x="-50" y="82" width="96" height="42" fill="#5f76b5"/><path d="M-6 82V124M10 82V124M26 82V124"/><path d="${px(40, 74, 24, 58, 5)}" class="mg-suit"/><rect x="48" y="84" width="8" height="8" fill="#ffc53d" stroke="none"/>
    <path d="M64 80H78V56H98V76H186V98H126V130H78V124H64Z" fill="#d5e0f2"/><path d="M82 60H94V80H182V85H82Z" fill="#fff" stroke="none"/><path d="M96 98H128M96 110H126M96 121H122"/><path d="M170 80H184V94H170Z" fill="#39ff6a" stroke-width="3"/>
  </g></g>
  <g class="mg-sign" stroke="${K}" stroke-width="4"><path d="${px(12, 138, 158, 36, 6)}" fill="#0a1330"/>${word('MANAGER', 92, 163, "16px 'Press Start 2P', monospace", '#ffc53d')}</g></svg>`;

const sign = () => `<g shape-rendering="crispEdges"><rect x="90" y="156" width="20" height="66" fill="#a9bddb" stroke="${K}" stroke-width="4"/><path d="${px(58, 216, 84, 16, 4)}" fill="#5f76b5" stroke="${K}" stroke-width="4"/><rect class="caret" x="88" y="38" width="24" height="20" fill="#ffc53d" stroke="${K}" stroke-width="4"/>
    <path d="${px(6, 58, 188, 104, 8)}" fill="#a9bddb" stroke="${K}" stroke-width="4"/><path d="${px(16, 68, 168, 72, 4)}" fill="#07140f"/>${Array.from({ length: 11 }, (_, i) => `<rect x="${16 + i * 16}" y="146" width="8" height="8" fill="${K}"/><rect x="${24 + i * 16}" y="146" width="${i === 10 ? 0 : 8}" height="8" fill="#ffc53d"/>`).join('')}</g>
    ${pic(['....SS...', '....S.S..', 'W..RRRR..', '.WRRRRRR.', '..RRYYRR.', '..RRYYRR.', '..RRRRRR.'], 158, 196, 5)}`;
const place = (w, h) => { const s = 30, y = h - 66, c = (x, yy, a, b) => `<path d="M${x} ${yy + b * s}V${yy}H${x + a * s}"/>`; return `<rect x="4" y="22" width="${w - 8}" height="${y - 22}" fill="var(--g)" opacity=".13"/><g class="neon" fill="none" stroke="var(--g)" stroke-width="6">${c(4, 22, 1, 1)}${c(w - 4, 22, -1, 1)}${c(4, y, 1, -1)}${c(w - 4, y, -1, -1)}</g>
      ${Array.from({ length: Math.floor((w - 90) / 16) }, (_, i) => `<rect class="chase" style="--i:${i % 8}" x="${46 + i * 16}" y="${y - 3}" width="8" height="6" fill="var(--g)"/>`).join('')}`; };

function city(el) { const r = seed(11), W = 1600; let stars = '', far = '', near = '';
  for (let i = 0; i < 70; i++) { const s = r() < .2 ? 8 : 4; stars += `<rect x="${Math.round(r() * 400) * 4}" y="${Math.round(r() * 100) * 4}" width="${s}" height="${s}" fill="${r() < .3 ? '#ffd98a' : '#e6ecff'}"/>`; }
  const city = (h0, h1, c, win, step) => { let o = ''; for (let x = 0; x < W;) { const w = step + Math.round(r() * 5) * 16, h = h0 + Math.round(r() * (h1 - h0) / 16) * 16, y = 620 - h; o += `<path d="M${x} 640V${y}H${x + w}V640Z" fill="${c}"/>` + (r() < .5 ? `<path d="M${x + 16} ${y}V${y - 24}H${x + w - 32}V${y}Z" fill="${c}"/>` : '') + (r() < .35 ? `<path d="M${x + w / 2 - 4} ${y}v-56h8v56z" fill="${c}"/>` : ''); for (let a = x + 12; a < x + w - 12; a += 20) for (let b = y + 16; b < 600; b += 24) if (r() < .42) o += `<rect x="${a}" y="${b}" width="8" height="12" fill="${win[Math.floor(r() * win.length)]}"/>`; x += w; } return o; };
  far = city(150, 300, 'var(--c-far)', ['#6a62bd', '#8d7fd6'], 64); near = city(60, 170, 'var(--c-near)', ['#ffc53d', '#5cc8ff', '#ff7a8a'], 80);
  const moon = ['..XXXX..', '.XXXXXX.', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '..XXXX..'];
  el.innerHTML = `<svg class="layer sky8" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges"><g class="stars">${stars}</g></svg>
    <svg class="layer move" data-d="6" data-set="city" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges">${far}<rect y="620" width="1600" height="280" fill="var(--c-far)"/></svg>
    <svg class="layer move" data-d="16" data-set="city" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges">${near}<rect y="620" width="1600" height="280" fill="var(--c-near)"/></svg><div class="floor"></div>`;
}
// the other themes: space, a lava castle and a green screen
function others(el) { const r = seed(5), pxs = (g) => `<svg class="layer move" data-d="9" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges">${g}</svg>`, art = (rows, x, y, s, ink) => rows.map((l, j) => [...l].map((c, i) => ink[c] ? `<rect x="${x + i * s}" y="${y + j * s}" width="${s + .4}" height="${s + .4}" fill="${ink[c]}"/>` : '').join('')).join('');
  // a round pixel planet, shaded from the top left
  const planet = (cx, cy, n, s, tones) => { let o = ''; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (i * i + j * j <= n * n + n * .6) { const k = (i + j) / n + (Math.sin(j * 1.3) > .5 ? .35 : 0); o += `<rect x="${cx + i * s}" y="${cy + j * s}" width="${s + .4}" height="${s + .4}" fill="${tones[k < -.5 ? 0 : k < .45 ? 1 : 2]}"/>`; } return o; };
  const ring = (cx, cy, front) => { let o = ''; for (let a = 0; a < 360; a += 3) { const y = Math.sin(a / 57.3), up = y < 0; if (up === front) continue; o += `<rect x="${Math.round((cx + Math.cos(a / 57.3) * 190) / 8) * 8}" y="${Math.round((cy + y * 34 + Math.cos(a / 57.3) * -36) / 8) * 8}" width="16" height="8" fill="${a % 9 ? '#ffd98a' : '#fff3cf'}"/>`; } return o; };
  let craters = ''; for (let x = 0; x < 1600; x += 16) { const h = Math.round((Math.sin(x / 130) * 34 + Math.sin(x / 47) * 14 + 70) / 8) * 8; craters += `<rect x="${x}" y="${600 - h}" width="16.4" height="${h + 320}" fill="#5a608c"/><rect x="${x}" y="${600 - h}" width="16.4" height="8" fill="#8f96c4"/>`; }
  const dome = (x, w) => `<path d="M${x} 600V${600 - w * .4}H${x + w * .1}V${600 - w * .55}H${x + w * .25}V${600 - w * .66}H${x + w * .75}V${600 - w * .55}H${x + w * .9}V${600 - w * .4}H${x + w}V600Z" fill="#c9d5ee"/><path d="M${x + w * .18} ${600 - w * .1}V${600 - w * .44}H${x + w * .82}V${600 - w * .1}Z" fill="#3fb9d9"/><path d="M${x + w * .24} ${600 - w * .38}h${w * .16}v${w * .1}h-${w * .16}z" fill="#c4f6ff"/><rect x="${x - 8}" y="592" width="${w + 16}" height="16" fill="#8f9cc4"/>`;
  el.querySelector('.floor').insertAdjacentHTML('beforebegin', `<div class="only space">${pxs(ring(1150, 190, false) + planet(1150, 190, 11, 10, ['#ffb0d6', '#e0659f', '#8f3f8f']) + ring(1150, 190, true) + planet(330, 150, 4, 9, ['#c9fff0', '#62d5c4', '#2f8f9c']))}
      ${pxs(craters + dome(250, 210) + dome(1010, 150))}<svg class="rocket" viewBox="0 0 88 160" width="88" shape-rendering="crispEdges">${art(['....R....', '...RRR...', '...WWW...', '..WWWWW..', '..WBBWW..', '..WBBWW..', '..WWWWW..', '..WWWWW..', '.RWWWWWR.', 'RRWWWWWRR', 'RR.SSS.RR'], 8, 4, 8, INKS)}<g class="fire">${art(['.OYO.', '.OYO.', '..O..'], 24, 92, 8, INKS)}</g></svg></div>
    <div class="only lava">${pxs(`${(() => { let o = ''; for (const [x, w, h] of [[-20, 220, 250], [260, 130, 170], [470, 260, 300], [820, 120, 200], [1000, 300, 260], [1380, 250, 330]]) { o += `<path d="M${x} 640V${600 - h}H${x + w}V640Z" fill="#4a1c33"/>`; for (let i = 0; i < w; i += 32) o += `<rect x="${x + i}" y="${584 - h}" width="18" height="20" fill="#4a1c33"/>`; for (let i = 24; i < w - 24; i += 52) o += `<path d="M${x + i} ${668 - h}v-24h4v-6h10v6h4v24z" fill="${r() < .6 ? '#ff9d3d' : '#7a2c3c'}"/>`; } return o; })()}`)}
      ${pxs([[414, 46], [752, 58], [952, 40], [1322, 50]].map(([x, w], i) => `<rect x="${x}" y="${300 + i * 30}" width="${w}" height="340" fill="#ff5a2e"/><svg x="${x}" y="${300 + i * 30}" width="${w}" height="340" viewBox="${x} ${300 + i * 30} ${w} 340"><g class="flow">${Array.from({ length: 14 }, (_, k) => `<rect x="${x + 6 + (k * 13) % (w - 16)}" y="${240 + k * 32}" width="8" height="26" fill="${k % 2 ? '#ffc53d' : '#ff8a3d'}"/>`).join('')}</g></svg>`).join('') + '<rect y="596" width="1600" height="40" fill="#ff5a2e"/>')}${Array.from({ length: 22 }, (_, i) => `<i class="ember" style="left:${(r() * 100).toFixed(1)}%;--t:${(4 + r() * 5).toFixed(1)}s;--d:-${(r() * 9).toFixed(1)}s;--x:${((r() - .5) * 80).toFixed(0)}px;--s:${r() < .4 ? 8 : 4}px"></i>`).join('')}</div>
    <div class="only green">${pxs(`<g fill="none" stroke="#2bd45c" stroke-width="3">${[[1236, 210, 92], [1236, 210, 64], [1236, 210, 34]].map(([x, y, q]) => `<path d="${px(x - q, y - q, q * 2, q * 2, Math.round(q / 3))}"/>`).join('')}<path d="M0 604H1600"/>${Array.from({ length: 15 }, (_, i) => `<path d="M${i * 115} 604V${Math.round((600 - 60 - r() * 250) / 8) * 8}h${64 + (i % 3) * 16}V604" stroke-opacity="${.45 + (i % 3) * .2}"/>`).join('')}</g><g fill="#2bd45c">${Array.from({ length: 26 }, () => `<rect x="${Math.round(r() * 200) * 8}" y="${Math.round(r() * 48) * 8}" width="${8 + Math.round(r() * 3) * 8}" height="4" opacity="${(.25 + r() * .5).toFixed(2)}"/>`).join('')}</g><g fill="#39ff6a">${bits(['X....', '.X...', '..X..', '.X...', 'X....'], 380, 200, 8, 'gx')}<rect class="caret" x="440" y="200" width="24" height="40"/></g>`)}</div>`);
}

// A message is a letter that follows a neon wire
function send(from, to) {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), x1 = Math.round(a.left + a.width / 2), x2 = Math.round(b.left + b.width / 2), y1 = Math.round(a.top - 6), y2 = Math.round(b.top - 6), top = Math.max(96, Math.min(y1, y2) - 58), dir = Math.sign(x2 - x1) || 1, s = 22;
  const d = `M${x1} ${y1}V${top + s}H${x1 + s * dir}V${top}H${x2 - s * dir}V${top + s}H${x2}V${y2}`, id = `wire${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.setAttribute('class', 'wire');
  el.append(...parse(`<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${innerWidth}" height="${innerHeight}"><path class="cut" d="${d}" fill="none" stroke="#fff" stroke-width="40"/></mask><g mask="url(#${id})"><path class="line" d="${d}"/></g><g class="packet"><rect x="-13" y="-10" width="26" height="20" fill="#d9ffe3" stroke="${K}" stroke-width="4"/><path d="M-11 -8L0 2L11 -8" fill="none" stroke="${K}" stroke-width="4"/></g>`));
  document.body.append(el);
  const cut = el.querySelector('.cut'), len = cut.getTotalLength(), ms = Math.min(2000, 500 + len);
  cut.animate([{ strokeDasharray: `0 ${len + 9}` }, { strokeDasharray: `${len} ${len + 9}` }], { duration: ms, fill: 'forwards' });
  const steps = Array.from({ length: 41 }, (_, i) => { const p = cut.getPointAtLength(len * i / 40); return { transform: `translate(${p.x}px, ${p.y}px)` }; });
  el.querySelector('.packet').animate(steps, { duration: ms, fill: 'forwards' }).onfinish = () => { el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, delay: 900, fill: 'forwards' }).onfinish = () => el.remove(); };
}

const JET = `<svg class="jet" viewBox="0 0 90 60" shape-rendering="crispEdges">${pic(['YWY...YWY', 'YYY...YYY', 'OYO...OYO', '.O.....O.'], 45, 0, 10)}</svg>`;
// unread mail at a house: a little screen with a letter on it
const MAIL = `<g shape-rendering="crispEdges"><rect x="21" y="44" width="8" height="12" fill="#a9bddb" stroke="${K}" stroke-width="3"/><path d="M11 54H39V60H11Z" fill="#6f86c4" stroke="${K}" stroke-width="3"/>
  <path d="M39 16V4" stroke="${K}" stroke-width="3"/><rect class="mailamp" x="35" y="-2" width="8" height="8" fill="var(--accent-2)" stroke="${K}" stroke-width="3"/>
  <path d="${px(3, 14, 44, 32, 4)}" fill="var(--accent)" stroke="${K}" stroke-width="3"/><path d="M8 17H42V20H8Z" fill="#fff" opacity=".5"/><path d="${px(8, 22, 34, 19, 3)}" fill="#0a1330"/>
  <path d="M15 25H35V38H15Z" fill="#eef4ff"/><path d="M15 25h3v3h3v3h3v3h2v-3h3v-3h3v-3h3v3h-3v3h-3v3h-3v3h-2v-3h-3v-3h-3v-3h-3z" fill="var(--accent-dark)"/></g>`;
// the flag of a robot is made of squares too
const FLAG = `<path d="M22 50H-6V56H-40V90H-12V84H22Z" fill="var(--accent)" class="ol"/><path d="M-26 62H6V82H-26Z" fill="#eef4ff" stroke="${K}" stroke-width="3"/><path d="M-26 62h5v4h5v4h5v4h2v-4h5v-4h5v-4h5v5h-5v4h-5v4h-9v-4h-5v-4h-5z" fill="${K}"/>`;

export default {
  id: 'robot', name: 'Robot Arcade', about: 'Robots in an old video game', theme: 'city', scene: 'city', face: 2,
  sky: 'linear-gradient(#141a4a 0 30%, #3a2c7a 30% 52%, #8a3f8a 52% 66%, #f28a6a 66%)', ground: 'linear-gradient(#8fa6d8 0 6px, #39467f 6px)',
  build(el) { city(el); others(el); },
  style: 'robot', skin: robot, helper: ['top', 'propeller'],                   // an agent wears this item
  house: (look) => rHouse(look.species), mail: MAIL, flag: FLAG, shop: R_SHOP, hand: R_HAND, place, sign, send,
  words: { away: '🔧 In the workshop', give: '🔧 Send for a service', booked: '🔧 Service booked', back: 'Fresh oil, shiny bolts. I feel brand new!' },
  meetup: { icon: '⬆️', signs: ['Getting an upgrade', 'At the robot expo', 'Installing new chips', 'Loading the next level', 'In the upgrade bay'],
    back: ['LEVEL UP! New chips installed.', 'Upgrade complete. Beep boop!', 'My new firmware feels fast!', '+1 INTELLIGENCE'] },
  gone: {
    any: ['Gone for an oil change', 'Gone to get waxed', 'Charging batteries', 'Getting new bolts', 'In for a tune-up', 'Clearing my cache', 'Getting a firmware update'],
    city: ['Stuck in sky traffic'], space: ['Out on a moonwalk', 'Refuelling the rocket'], lava: ['Storming the castle', 'Cooling my circuits'], green: ['Rebooting, hold on', 'Following the cursor'],
  },
  trip: ({ box }) => ({ steps: [0, -4, 2, -8, -60, -240, -(box.bottom + 90)].map((y, i) => ({ transform: `translate(${i < 4 ? (i % 2 ? 3 : -3) : 0}px, ${y}px)`, offset: [0, .1, .2, .32, .5, .72, 1][i] })), ms: 1500, add: JET }),   // blasts off
};
