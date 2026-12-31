// The pals, drawn as inline SVG. Colors come from CSS variables (--fur --dress --hair --eye --eye2) so every
// look is just a different set of variables. Props, hats and mouths are toggled from CSS via data-action / data-hat.
// Looks 0-7 are girls (long hair, pigtails or ear bows via `hairdo`, plus lashes); looks 8-15 are boys (`boy: true`: short messy hair, no lashes).
// LOOKS must keep that order: the server treats palette 8-15 as boys (default outfit). Clothes (data-outfit) and hats (data-hat) are toggled from CSS.
// Each pal needs a unique `u` because its gradients live inside its own <svg>.

import { FACE } from './face.js';
import { eggOf } from './eggs.js';

export const LOOKS = [
  { hairdo: 'long', species: 'cat',   fur: '#fff1dc', dress: '#ff82b8', hair: '#f3c98b', eye: '#2fae62', eye2: '#a6f2bb' },
  { hairdo: 'bows', species: 'dog',   fur: '#f6d9a8', dress: '#5cbcf5', hair: '#c98a45', eye: '#7a4a22', eye2: '#f0bf8a' },
  { hairdo: 'pigtails', species: 'bunny', fur: '#ffffff', dress: '#b48cf5', hair: '#ffcf72', eye: '#e0508c', eye2: '#ffc0d6' },
  { hairdo: 'pigtails', species: 'bear',  fur: '#d9a46b', dress: '#6fd3a0', hair: '#7a4524', eye: '#4a3020', eye2: '#d7a374' },
  { hairdo: 'long', species: 'cat',   fur: '#dfe6f1', dress: '#ff6b6b', hair: '#9fb0c9', eye: '#2a7fd8', eye2: '#a8d6ff' },
  { hairdo: 'bows', species: 'dog',   fur: '#ffffff', dress: '#ffd04d', hair: '#7b5b45', eye: '#3b2a20', eye2: '#b08a68' },
  { hairdo: 'long', species: 'bunny', fur: '#f1dcff', dress: '#6fd3a0', hair: '#d7a8f0', eye: '#7a4fd0', eye2: '#d0c0ff' },
  { hairdo: 'pigtails', species: 'bear',  fur: '#fbfbfb', dress: '#ff82b8', hair: '#2f2a38', eye: '#2a2430', eye2: '#7a7088', panda: true },
  // boys
  { boy: true, species: 'cat',   fur: '#ffd9a8', dress: '#4aa3f0', hair: '#d9822b', eye: '#2a8f6a', eye2: '#a6f0cf' },
  { boy: true, species: 'dog',   fur: '#e9c590', dress: '#43b86f', hair: '#8a5a2b', eye: '#5a3a1e', eye2: '#e3b27a' },
  { boy: true, species: 'bunny', fur: '#f4f1ec', dress: '#ff9d4d', hair: '#8c7a6b', eye: '#2f7fd0', eye2: '#a8d4ff' },
  { boy: true, species: 'bear',  fur: '#b97c4a', dress: '#e8534f', hair: '#3b2418', eye: '#2c1d14', eye2: '#c99468' },
  { boy: true, species: 'cat',   fur: '#6f7686', dress: '#ffd04d', hair: '#2f3340', eye: '#e8a21a', eye2: '#ffe08a' },
  { boy: true, species: 'dog',   fur: '#ffffff', dress: '#7a6af0', hair: '#2f2a38', eye: '#3a2a20', eye2: '#b08a68' },
  { boy: true, species: 'bunny', fur: '#cfe7ff', dress: '#35b6a8', hair: '#5b8fd0', eye: '#3a5fd0', eye2: '#b8c8ff' },
  { boy: true, species: 'bear',  fur: '#fbfbfb', dress: '#4aa3f0', hair: '#2f2a38', eye: '#2a2430', eye2: '#7a7088', panda: true },
];
// The look a pal saved as a number, and back. The easter eggs (eggs.js) have looks of their own, with the number of an ordinary look of their kind.
export const lookOf = (palette) => eggOf(palette) || LOOKS[palette % LOOKS.length];
export const lookNumber = (look) => (look?.palette ? look.palette % LOOKS.length : Math.max(0, LOOKS.indexOf(look)));
export const isBoyLook = (l) => !!l.boy;
export const lookVars = (l) => ({ '--fur': l.fur, '--dress': l.dress, '--hair': l.hair, '--eye': l.eye, '--eye2': l.eye2 });

// what a kind of pal likes, to put on its tools
const LIKES = {
  fish: '<path d="M-12 0 Q-3 -9 7 -1 L14 -6 V6 L7 1 Q-3 9 -12 0Z" fill="#ff9d5c"/><circle cx="-6" cy="-1.5" r="1.4" fill="#2a2233" stroke="none"/>',
  bone: '<path d="M-9 -3 H9 A4 4 0 1 1 14 0 A4 4 0 1 1 9 3 H-9 A4 4 0 1 1 -14 0 A4 4 0 1 1 -9 -3Z" fill="#fff"/>',
  carrot: '<path d="M6 -2 L13 -6 M7 0 H15 M6 2 L13 6" stroke="#3f9a45" stroke-width="3" fill="none"/><path d="M-13 0 L4 -6.5 Q9 0 4 6.5 Z" fill="#ff8a2b"/>',
  honey: '<path d="M-9 -5 H9 Q13 11 5 12 H-5 Q-13 11 -9 -5Z" fill="#c9792e"/><path d="M-11 -9 H11 V-3 Q7 3 4 -2 Q1 6 -3 -2 Q-7 3 -11 -3Z" fill="#ffc93d"/>',
  paw: '<g fill="#fff"><ellipse cy="3" rx="6" ry="5"/><circle cx="-8" cy="-3" r="2.8"/><circle cx="-3" cy="-7" r="2.8"/><circle cx="3" cy="-7" r="2.8"/><circle cx="8" cy="-3" r="2.8"/></g>',
};
const motif = (what, x, y, k = 1, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" stroke="#2a2233" stroke-width="${(2.2 / k).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round">${LIKES[what]}</g>`;
const LINES = '<path d="M74 164 h14 M74 170 h10 M74 176 h12" stroke="#fff" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>';

export function petSVG(look = LOOKS[0], u = 'x', { head = false, faces = true } = {}) {
  const sp = look.species;
  const id = (n) => `${n}-${u}`;
  const sh = `url(#${id('sh')})`;       // soft light-to-shadow overlay, works over any base color
  const pinkG = `url(#${id('pink')})`;
  // right-hand twin of a left-hand drawing (ears)
  const pair = (inner) => `<g class="earL">${inner}</g><g class="earR"><g transform="translate(200 0) scale(-1 1)">${inner}</g></g>`;
  const shaded = (d, cls) => `<path d="${d}" class="${cls} ol"/><path d="${d}" fill="${sh}"/>`;

  const flip = (inner) => `<g>${inner}</g><g transform="translate(200 0) scale(-1 1)">${inner}</g>`;
  const BACK = {
    long: flip(`${shaded('M42 72 C24 104 22 148 34 180 C40 190 60 186 64 168 C68 140 66 104 66 80 Z', 'hair')}<path d="M38 112 C36 140 38 160 42 174" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>`),
    // pigtails hang straight down in a narrow strand, tied with a bow near the head, so they read as hair and never as a second pair of ears
    pigtails: flip(`${shaded('M47 76 C35 84 30 104 31 130 C32 152 35 170 43 184 C50 172 55 152 57 130 C59 106 58 90 55 80 Z', 'hair')}<path d="M40 112 C38 136 39 156 43 172 M49 108 C48 130 48 150 46 166" stroke="#000" stroke-opacity=".16" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M38 100 C37 118 37 134 38 150" stroke="#fff" stroke-opacity=".4" stroke-width="3" fill="none" stroke-linecap="round"/><g transform="translate(46 80) rotate(-12)"><path d="M0 0 L-11 -7 L-11 7 Z M0 0 L11 -7 L11 7 Z" fill="#ff5fa2" class="ol"/><circle r="4.5" fill="#ff8fc0" class="ol"/></g>`),
  };
  const backHair = look.boy ? '' : BACK[look.hairdo] || (look.hairdo === 'bows' ? '' : BACK.long);
  const earBows = !look.boy && look.hairdo === 'bows'
    ? flip('<g transform="translate(54 50) rotate(-18)"><path d="M0 0 L-22 -12 L-22 12 Z M0 0 L22 -12 L22 12 Z" fill="#ff5fa2" class="ol"/><circle r="6.5" fill="#ff8fc0" class="ol"/></g>') : '';

  const earPath = {
    cat: 'M38 74 C28 46 28 22 40 8 C60 14 78 28 88 48 Z',
    dog: 'M52 46 C24 44 10 74 16 108 C22 124 44 118 54 96 C60 80 62 62 60 48 Z',
  };
  const ears = {
    cat: pair(`${shaded(earPath.cat, 'fur')}<path d="M47 62 C41 44 41 30 46 21 C58 27 68 36 75 48 Z" fill="${pinkG}"/>`),
    dog: pair(shaded(earPath.dog, 'hair')),
    bunny: pair(`<g transform="rotate(-9 70 52)">${shaded('M56 58 C38 26 42 -20 62 -26 C80 -24 88 24 80 60 Z', 'fur')}<path d="M63 48 C53 26 55 -6 63 -14 C72 -8 77 24 73 50 Z" fill="${pinkG}"/></g>`),
    bear: pair(`<circle cx="52" cy="46" r="21" class="${look.panda ? 'hair' : 'fur'} ol"/><circle cx="52" cy="46" r="21" fill="${sh}"/>${look.panda ? '<circle cx="53" cy="48" r="11" fill="#5a5068"/>' : '<circle cx="53" cy="48" r="11" class="hair" opacity=".7"/>'}`),
  }[sp];

  const tail = {
    cat: `<g class="tail">${shaded('M146 198 C192 200 204 160 180 132 C178 152 166 164 144 172 Z', 'fur')}<ellipse cx="181" cy="139" rx="9" ry="12" transform="rotate(-28 181 139)" class="hair ol"/></g>`,
    dog: `<g class="tail">${shaded('M146 194 C172 192 186 172 177 146 C169 162 158 170 144 174 Z', 'fur')}</g>`,
    bunny: `<g class="tail"><circle cx="155" cy="197" r="15" class="ol" style="fill:#fff"/><circle cx="150" cy="191" r="6" fill="#f1e7f7"/><circle cx="160" cy="203" r="5" fill="#f1e7f7"/></g>`,
    bear: `<g class="tail"><circle cx="153" cy="201" r="12" class="fur ol"/><circle cx="153" cy="201" r="12" fill="${sh}"/></g>`,
  }[sp];

  const eye = (cx, outer, o = {}) => `<g>
    <ellipse cx="${cx}" cy="96" rx="16.5" ry="19.5" fill="#fff" class="ol"/>
    <ellipse cx="${cx + 1}" cy="99" rx="12" ry="15" fill="url(#${id(o.iris || 'iris')})" stroke="rgba(0,0,0,.3)" stroke-width="1.4"/>
    ${o.pupil || `<ellipse cx="${cx + 1}" cy="100" rx="6.4" ry="8.6" fill="#16212b"/>`}
    <path d="M${cx - 9} 108 Q${cx + 1} 116 ${cx + 11} 108" stroke="#fff" stroke-opacity=".42" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="${cx - 5}" cy="91" r="5.3" fill="#fff"/><circle cx="${cx + 6}" cy="106" r="2.5" fill="#fff"/>
    <path d="M${cx - 16} 92 Q${cx} 62 ${cx + 16} 92" stroke="#2a2233" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${look.boy ? '' : `<path d="M${cx + outer * 14} 83 l${outer * 8} -4 M${cx + outer * 16.5} 89 l${outer * 8} -1 M${cx + outer * 11} 79 l${outer * 6} -7" stroke="#2a2233" stroke-width="3" stroke-linecap="round"/>`}
    ${o.extra || ''}
  </g>`;

  const omega = 'M100 115 L100 121 M100 121 Q93 129 86 122 M100 121 Q107 129 114 122';
  const nose = {
    cat: `<path d="M94 108 Q100 105 106 108 Q104 116 100 117 Q96 116 94 108Z" fill="#ff7a9f" class="ol" style="stroke-width:2.2"/><ellipse cx="98" cy="108.6" rx="2.4" ry="1.3" fill="#fff" opacity=".7"/>`,
    bunny: `<path d="M94.5 108 Q100 105 105.5 108 Q103 115 100 115.5 Q97 115 94.5 108Z" fill="#ff8aa8" class="ol" style="stroke-width:2.2"/>`,
    dog: `<ellipse cx="100" cy="109" rx="10" ry="6.8" fill="#2b2430" class="ol" style="stroke-width:2"/><ellipse cx="96.5" cy="106.6" rx="3.6" ry="1.9" fill="#fff" opacity=".6"/>`,
  }[sp === 'bear' ? 'dog' : sp];
  const teeth = sp === 'bunny' ? '<rect x="95.5" y="120" width="9" height="9" rx="2.5" fill="#fff" stroke="#2a2233" stroke-width="2.2"/><path d="M100 120 v9" stroke="#2a2233" stroke-width="1.6"/>' : '';

  // ---- the face shop: every eye / nose / mouth a pal can buy. Each is a group hidden by CSS unless the pal wears it (data-eyes / data-nose / data-mouth).
  const INK = '#2a2233';
  // dark line work; on a panda's black eye patches it turns white instead, or it would vanish
  const ink = (d, w = 4, extra = '') => `<path d="${d}" fill="none" stroke="${look.panda ? '#fff' : INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const star = (cx, cy, R, r, n = 5) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? r : R; return `${(cx + k * Math.cos(a)).toFixed(1)} ${(cy + k * Math.sin(a)).toFixed(1)}`; }).join(' L') + ' Z';
  const both = (fn) => fn(70, -1) + fn(130, 1);
  const base = (cx) => `<ellipse cx="${cx}" cy="96" rx="16.5" ry="19.5" fill="#fff" class="ol"/>`;
  const lid = (cx) => `<path d="M${cx - 16} 92 Q${cx} 62 ${cx + 16} 92" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  const shine = (cx) => `<circle cx="${cx - 5}" cy="91" r="4.6" fill="#fff"/><circle cx="${cx + 6}" cy="105" r="2.2" fill="#fff"/>`;
  const pinkNose = (d) => `<path d="${d}" fill="#ff8aa8" class="ol" style="stroke-width:2.2"/>`;
  const V = {
    eyes: {
      default: both((cx, o) => eye(cx, o)),
      bead: both((cx) => `<circle cx="${cx}" cy="97" r="11.5" fill="#1d1824"${look.panda ? ' stroke="#fff" stroke-width="2.4"' : ''}/><circle cx="${cx - 4}" cy="92.5" r="3.8" fill="#fff"/><circle cx="${cx + 4.5}" cy="102" r="1.9" fill="#fff" opacity=".8"/>`),
      happy: both((cx) => ink(`M${cx - 13} 101 Q${cx} 78 ${cx + 13} 101`, 5)),
      dreamy: both((cx, o) => ink(`M${cx - 13} 93 Q${cx} 109 ${cx + 13} 93`, 4.5) + ink(`M${cx + o * 12} 98 l${o * 6} 3 M${cx + o * 8} 102 l${o * 5} 5`, 3)),
      wink: eye(70, -1) + ink('M117 100 Q130 78 143 100', 5) + `<path d="${star(151, 78, 7.5, 3.2, 4)}" fill="#ffd04d" class="ol" style="stroke-width:1.8"/>`,
      sparkle: both((cx) => `${base(cx)}<path d="${star(cx + 1, 98, 13.5, 5.8)}" fill="#ffcf3d" stroke="#c98a00" stroke-width="1.6" stroke-linejoin="round"/><circle cx="${cx - 3}" cy="93" r="2.3" fill="#fff"/>${lid(cx)}`),
      hearts: both((cx) => `${base(cx)}<path transform="translate(${cx + 1} 98) scale(1.3)" d="M0 8 C-15 -3 -9 -15 0 -7 C9 -15 15 -3 0 8Z" fill="#ff4f8b" stroke="#b01f55" stroke-width="1.3"/><circle cx="${cx - 4}" cy="94" r="2.6" fill="#fff"/>${lid(cx)}`),
      cat_slit: both((cx, o) => eye(cx, o, { pupil: `<ellipse cx="${cx + 1}" cy="99" rx="2.8" ry="13" fill="#16212b"/>` })),
      cat_liner: both((cx, o) => eye(cx, o, { extra: `<path d="M${cx + o * 14} 88 Q${cx + o * 26} 84 ${cx + o * 33} 73 Q${cx + o * 30} 91 ${cx + o * 15} 99 Z" fill="${INK}"/>` })),
      dog_puppy: both((cx, o) => eye(cx, o, { pupil: `<ellipse cx="${cx + 1}" cy="100" rx="8.8" ry="11" fill="#16212b"/>`, extra: `<circle cx="${cx + 7}" cy="94" r="2.6" fill="#fff"/>${ink(`M${cx + o * 15} 76 L${cx - o * 11} 65`, 3.6)}` })),
      dog_brows: both((cx, o) => `${eye(cx, o)}<ellipse cx="${cx + o * 2}" cy="69" rx="8.5" ry="5" transform="rotate(${o * -10} ${cx} 69)" class="hair ol" style="stroke-width:2"/>`),
      bunny_clover: both((cx) => `${base(cx)}<g transform="translate(${cx + 1} 98)" stroke="#1f7a3a" stroke-width="1.2" fill="#3dbb61"><circle cx="-4.4" cy="0" r="5"/><circle cx="4.4" cy="0" r="5"/><circle cx="0" cy="-4.4" r="5"/><circle cx="0" cy="4.4" r="5"/><path d="M0 5 Q-1 10 -5 12" fill="none" stroke-width="2.2" stroke-linecap="round"/></g><circle cx="${cx - 5}" cy="91" r="2.6" fill="#fff"/>${lid(cx)}`),
      bunny_carrot: both((cx) => `${base(cx)}<path d="M${cx - 6.5} 90 L${cx + 8.5} 90 L${cx + 1} 112 Z" fill="#ff8a2b" stroke="#b5510a" stroke-width="1.4" stroke-linejoin="round"/><path d="M${cx - 3} 98 h5 M${cx - 1} 104 h4" stroke="#b5510a" stroke-width="1.2" stroke-linecap="round"/><path d="M${cx + 1} 90 Q${cx - 4} 82 ${cx - 6} 84 M${cx + 1} 90 Q${cx + 1} 81 ${cx + 2} 79 M${cx + 1} 90 Q${cx + 6} 82 ${cx + 8} 84" stroke="#3dbb61" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="${cx - 7}" cy="96" r="2" fill="#fff"/>${lid(cx)}`),
      bear_button: both((cx) => `<circle cx="${cx}" cy="97" r="12.8" fill="#4a3426" class="ol" style="stroke-width:2.6"${look.panda ? ' stroke="#fff"' : ''}/><circle cx="${cx}" cy="97" r="9.6" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.6"/><g fill="#1d1410"><circle cx="${cx - 4}" cy="93" r="1.5"/><circle cx="${cx + 4}" cy="93" r="1.5"/><circle cx="${cx - 4}" cy="101" r="1.5"/><circle cx="${cx + 4}" cy="101" r="1.5"/></g><path d="M${cx - 4} 93 L${cx + 4} 101 M${cx + 4} 93 L${cx - 4} 101" stroke="#f4e3c1" stroke-width="2.2" stroke-linecap="round"/>`),
      bear_honey: both((cx, o) => eye(cx, o, { iris: 'amber', extra: `<path transform="translate(${cx + 6} 104)" d="M0 -3.4 Q3.2 1 0 3.4 Q-3.2 1 0 -3.4Z" fill="#fff" opacity=".9"/>` })),
    },
    nose: {
      default: nose,
      button: `<circle cx="100" cy="109" r="6.5" fill="#2b2430" class="ol" style="stroke-width:2"/><circle cx="98" cy="107" r="1.9" fill="#fff" opacity=".75"/>`,
      heart: `<path d="M100 118 C87 109 92 100 100 105.5 C108 100 113 109 100 118Z" fill="#ff4f8b" class="ol" style="stroke-width:2.2"/><ellipse cx="95.5" cy="106" rx="2.4" ry="1.4" fill="#fff" opacity=".75" transform="rotate(-25 95.5 106)"/>`,
      clown: `<circle cx="100" cy="110" r="8.5" fill="#ff3b3b" class="ol" style="stroke-width:2.2"/><ellipse cx="97" cy="106.5" rx="3" ry="2" fill="#fff" opacity=".75" transform="rotate(-30 97 106.5)"/>`,
      star: `<path d="${star(100, 109.5, 10.5, 4.6)}" fill="#ffd04d" class="ol" style="stroke-width:2.2;stroke-linejoin:round"/>`,
      pig: `<ellipse cx="100" cy="110" rx="11" ry="8" fill="#ff9fb8" class="ol" style="stroke-width:2.2"/><ellipse cx="95.5" cy="110" rx="2" ry="3.2" fill="#b83a64"/><ellipse cx="104.5" cy="110" rx="2" ry="3.2" fill="#b83a64"/>`,
      cat_triangle: `<path d="M90 104 L110 104 L100 118 Z" fill="#ff6f9c" class="ol" style="stroke-width:2.4;stroke-linejoin:round"/><ellipse cx="96" cy="106.4" rx="3" ry="1.3" fill="#fff" opacity=".7"/>`,
      cat_pads: `<g fill="#fff" fill-opacity=".9" class="ol" style="stroke-width:1.8"><ellipse cx="88" cy="115" rx="10" ry="6.5"/><ellipse cx="112" cy="115" rx="10" ry="6.5"/></g><g fill="#2a2233" opacity=".45"><circle cx="83" cy="113.5" r="1.3"/><circle cx="88" cy="116.5" r="1.3"/><circle cx="93" cy="113.5" r="1.3"/><circle cx="107" cy="113.5" r="1.3"/><circle cx="112" cy="116.5" r="1.3"/><circle cx="117" cy="113.5" r="1.3"/></g>${nose}`,
      dog_snout: `<ellipse cx="100" cy="109" rx="14" ry="9.4" fill="#2b2430" class="ol" style="stroke-width:2"/><ellipse cx="95" cy="105.6" rx="4.6" ry="2.2" fill="#fff" opacity=".6"/><path d="M92 110 q3.5 3.4 6 0 M102 110 q3.5 3.4 6 0" stroke="#6b5a78" stroke-width="2" fill="none" stroke-linecap="round"/>`,
      dog_spots: `<ellipse cx="100" cy="109" rx="10.5" ry="7.2" fill="#ffa3b5" class="ol" style="stroke-width:2"/><g fill="#7a4a4a" opacity=".75"><circle cx="95.5" cy="107" r="1.4"/><circle cx="104" cy="106.5" r="1.4"/><circle cx="100" cy="111.5" r="1.4"/><circle cx="106.5" cy="110.5" r="1.1"/><circle cx="94" cy="111" r="1.1"/></g><ellipse cx="96.5" cy="105.8" rx="3" ry="1.5" fill="#fff" opacity=".7"/>`,
      bunny_carrot: `<path d="M92 103.5 Q100 100.5 108 103.5 L101.4 121 Q100 122.5 98.6 121 Z" fill="#ff8a2b" class="ol" style="stroke-width:2.2;stroke-linejoin:round"/><path d="M96 108 h4 M100 113 h4 M98 117 h3" stroke="#b5510a" stroke-width="1.6" stroke-linecap="round"/><path d="M96 102.5 Q93 96 96 94 M100 102 Q100 94 100 92 M104 102.5 Q107 96 104 94" stroke="#3dbb61" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      bunny_sniff: `${pinkNose('M94.5 108 Q100 105 105.5 108 Q103 115 100 115.5 Q97 115 94.5 108Z')}<g stroke="${INK}" stroke-opacity=".5" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M86 106 q-4 3.5 0 7 M81 103.5 q-7 6 0 12"/><path d="M114 106 q4 3.5 0 7 M119 103.5 q7 6 0 12"/></g>`,
      bear_patch: `<ellipse cx="100" cy="112" rx="23" ry="15.5" fill="#f3dcb8" class="ol" style="stroke-width:2"/><ellipse cx="100" cy="107.5" rx="9" ry="6.4" fill="#2b2430" class="ol" style="stroke-width:2"/><ellipse cx="97" cy="105.4" rx="3.2" ry="1.7" fill="#fff" opacity=".6"/>`,
      bear_berry: `<circle cx="100" cy="109.5" r="8.8" fill="#5b6fd6" class="ol" style="stroke-width:2.2"/><path d="${star(100, 109.5, 3.8, 1.7)}" fill="#3a47a8"/><ellipse cx="96.5" cy="105.8" rx="2.6" ry="1.5" fill="#fff" opacity=".75" transform="rotate(-30 96.5 105.8)"/>`,
    },
    mouth: {
      default: `${teeth}<path d="${omega}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
      smile: `<path d="M100 115 V120 M83 120 Q100 138 117 120" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`,
      oh: `<path d="M100 115 V118" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><ellipse cx="100" cy="127" rx="6" ry="7.6" fill="#7a2f4b" stroke="${INK}" stroke-width="3"/><ellipse cx="100" cy="131" rx="3.4" ry="2.4" fill="#ff93ab"/>`,
      smirk: `<path d="M100 115 V120 M89 124 Q102 128 113 118" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M114 114.5 l2.4 4" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,
      tongue: `<path d="M94 125 Q94 141 100 141 Q106 141 106 125 Z" fill="#ff7f9f" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M100 128 V136" stroke="#d9486f" stroke-width="2" stroke-linecap="round"/><path d="M100 115 V120 M86 120 Q100 134 114 120" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`,
      gap: `<path d="M100 115 V119 M87 120 Q100 142 113 120 Z" fill="#d9486f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><g fill="#fff" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"><rect x="92" y="121" width="6.6" height="9" rx="1.8"/><rect x="101.4" y="121" width="6.6" height="9" rx="1.8"/></g>`,
      grin: `<path d="M100 115 V119 M81 119 Q100 125 119 119 Q116 140 100 140 Q84 140 81 119Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M83 129 Q100 133 117 129 M100 123 V139 M91 123 V138 M109 123 V138" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
      fangs: `<path d="M100 115 V120 M86 121 Q100 133 114 121" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M90 123.4 L95 124.8 L92.4 134 Z M110 123.4 L105 124.8 L107.6 134 Z" fill="#fff" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
      mustache: `<path d="M100 117 Q92 110 84 113.5 Q79 116.5 82 121.5 Q86 117 92 118 Q98 120 100 118 Q102 120 108 118 Q114 117 118 121.5 Q121 116.5 116 113.5 Q108 110 100 117Z" fill="#3a2b2b" class="ol" style="stroke-width:2;stroke-linejoin:round"/><path d="M92 127 Q100 133 108 127" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`,
      cat_fish: `<path d="${omega}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><g fill="#fff" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M102 128 H131"/><path d="M131 128 L142 120 V136 Z"/><path d="M108 128 l-3 -7 M108 128 l-3 7 M116 128 l-3 -6 M116 128 l-3 6 M124 128 l-3 -5 M124 128 l-3 5" fill="none"/><ellipse cx="102" cy="128" rx="5" ry="4.4"/></g>`,
      cat_lick: `<path d="${omega}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M108 124 Q120 124 118 132 Q114 137 109.5 131 Z" fill="#ff7f9f" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M112 127 q2 3 3.4 5" stroke="#d9486f" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
      dog_pant: `<path d="M100 115 V119 M86 120 Q100 127 114 120 Q108 141 100 141 Q92 141 86 120 Z" fill="#c93a63" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M93 127 Q92 148 100 148 Q108 148 107 127 Q100 133 93 127 Z" fill="#ff8aa8" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M100 131 V142" stroke="#d9486f" stroke-width="2" stroke-linecap="round"/>`,
      dog_bone: `<path d="${omega}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><g fill="#fffdf3" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><rect x="74" y="123.5" width="52" height="8" rx="4"/><circle cx="73" cy="122.6" r="5.4"/><circle cx="73" cy="132.4" r="5.4"/><circle cx="127" cy="122.6" r="5.4"/><circle cx="127" cy="132.4" r="5.4"/></g><rect x="75" y="124.8" width="50" height="6" rx="3" fill="#fffdf3"/>`,
      bunny_carrot: `<path d="${omega}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M96 128 L131 121 Q136.5 128 131 135 Z" fill="#ff8a2b" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M110 127 l-2 5 M119 125 l-2 7" stroke="#b5510a" stroke-width="1.8" stroke-linecap="round"/><path d="M132 124 Q142 117 147 119 M133 128 Q145 127 149 130 M132 132 Q141 138 145 140" stroke="#3dbb61" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      bunny_teeth: `<path d="M100 115 V119" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M84 121 Q92 127 100 122 Q108 127 116 121" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/><g fill="#fff" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"><rect x="92.6" y="120.5" width="7.2" height="15" rx="2.6"/><rect x="100.2" y="120.5" width="7.2" height="15" rx="2.6"/></g>`,
      bear_honey: `<path d="M100 115 V120 M86 121 Q100 133 114 121" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M90 124 Q100 132 110 124 L110 131 Q110 136 106 136 L106 143 Q106 149 101 149 Q96 149 96 143 L96 136 Q90 136 90 131 Z" fill="#ffb81f" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M93 128 q0 3 2.5 3.5" stroke="#fff" stroke-opacity=".8" stroke-width="2" fill="none" stroke-linecap="round"/>`,
      bear_roar: `<path d="M100 114 V117 M83 118 Q100 111 117 118 Q115 143 100 143 Q85 143 83 118Z" fill="#8e2347" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M89 119.5 L92.6 128 L96 120.5 M111 119.5 L107.4 128 L104 120.5" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M91 137 Q100 128 109 137 Q100 143.5 91 137Z" fill="#ff8aa8"/>`,
    },
    // ---- tools the pal holds (shop tabs Laptop, Books, Lens). Each entry is the drawing of the whole tool.
    // laptop, seen from behind: the lid covers the screen, which faces the pal
    laptop: (() => {
      const lid = (fill, decor, extra = '') => `${extra}<rect x="68" y="150" width="64" height="40" rx="6" fill="${fill}" class="ol"/><rect x="68" y="150" width="64" height="40" rx="6" fill="${sh}"/>${decor}<path d="M72 187 L128 187" stroke="#2a2233" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>`;
      const spark = (fill) => `<path d="M100 160 L103 168 L111 170 L103 172 L100 180 L97 172 L89 170 L97 168 Z" fill="${fill}" stroke="#2a2233" stroke-width="2" stroke-linejoin="round"/>`;
      const heart = (cx, cy, k, fill) => `<path transform="translate(${cx} ${cy}) scale(${k})" d="M0 8 C-15 -3 -9 -15 0 -7 C9 -15 15 -3 0 8Z" fill="${fill}" stroke="#2a2233" stroke-width="${(2 / k).toFixed(2)}" stroke-linejoin="round"/>`;
      return {
        default: lid('#c8d0db', spark('#ff9d5c')),
        dark: lid('#3b3f4d', spark('#fff') + '<path d="M74 156 L100 154" stroke="#fff" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>'),
        pink: lid('#ff9ec4', heart(100, 170, 1.3, '#fff')),
        wood: lid('#c98c52', '<g stroke="#a8693d" stroke-width="2" fill="none" stroke-linecap="round"><path d="M72 158 Q90 154 128 159 M72 168 Q96 164 128 170 M72 178 Q92 175 128 180"/><path d="M110 156 q4 3 0 6 q-4 3 0 6"/></g>' + spark('#6b4429')),
        sticker: lid('#c8d0db', `<path d="${star(80, 164, 9, 4)}" fill="#ffd04d" stroke="#2a2233" stroke-width="1.8" stroke-linejoin="round"/><circle cx="116" cy="162" r="8" fill="#6bd16b" stroke="#2a2233" stroke-width="1.8"/><circle cx="113.5" cy="160" r="1.2" fill="#2a2233"/><circle cx="118.5" cy="160" r="1.2" fill="#2a2233"/><path d="M112 164.5 q4 3.5 8 0" stroke="#2a2233" stroke-width="1.5" fill="none" stroke-linecap="round"/><rect x="92" y="170" width="20" height="11" rx="3" transform="rotate(-8 102 175)" fill="#5cbcf5" stroke="#2a2233" stroke-width="1.8"/>${heart(78, 180, .75, '#ff5a8a')}<circle cx="122" cy="180" r="5" fill="#ff9d5c" stroke="#2a2233" stroke-width="1.8"/>`),
        kitty: lid('#fff3e2', `<ellipse cx="100" cy="171" rx="22" ry="15" fill="#fff" stroke="#2a2233" stroke-width="2" opacity=".9"/><circle cx="92" cy="169" r="2.2" fill="#2a2233"/><circle cx="108" cy="169" r="2.2" fill="#2a2233"/><path d="M97 174 L103 174 L100 177.5 Z" fill="#ff6f9c"/><path d="M80 172 L90 173 M80 177 L90 175 M120 172 L110 173 M120 177 L110 175" stroke="#2a2233" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/>`, '<path d="M72 152 L76 138 L88 150 Z M128 152 L124 138 L112 150 Z" fill="#fff3e2" class="ol" style="stroke-width:3"/><path d="M76 148 L77.5 142 L83 148 Z M124 148 L122.5 142 L117 148 Z" fill="#ff9ec4"/>'),
        rainbow: lid('#fff', ['#ff5a6e', '#ff9d5c', '#ffd04d', '#6bd16b', '#5cbcf5', '#a77bff'].map((c, i) => `<rect x="73" y="${156 + i * 5.2}" width="54" height="5.2" fill="${c}"/>`).join('')),
        galaxy: lid('#2b2150', `<ellipse cx="112" cy="162" rx="16" ry="8" fill="#8a5fe0" opacity=".5"/><ellipse cx="84" cy="178" rx="14" ry="7" fill="#ff6fb5" opacity=".35"/><g fill="#fff"><circle cx="80" cy="160" r="1.3"/><circle cx="96" cy="176" r="1.1"/><circle cx="120" cy="178" r="1.4"/><circle cx="106" cy="157" r="1"/><circle cx="125" cy="168" r="1.1"/><circle cx="76" cy="172" r="1"/></g><path d="M98 158 a10 10 0 1 0 8 14 a8 8 0 1 1 -8 -14 Z" fill="#ffe9a8"/>`),
        gold: lid('#f2c24b', spark('#fff6c8') + '<path d="M72 158 Q80 154 90 153" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/>'),
        cat_fish: lid('#8fd3f5', motif('fish', 100, 169, 1.5)), dog_bone: lid('#d9a46b', motif('bone', 100, 169, 1.3)),
        bunny_carrot: lid('#c9efb0', motif('carrot', 99, 169, 1.5)), bear_honey: lid('#ffe7a3', motif('honey', 100, 168, 1.2)),
      };
    })(),
    // a book held open in front of the pal: we see the outside of the covers (the pages face the pal)
    book: (() => {
      const bk = (cover, decor, trim = '#2a2233') => `<path d="M69 147 L100 154 L131 147 L132 150 L100 157 L68 150 Z" fill="#fff6dc" class="ol" style="stroke-width:2.4"/><path d="M68 186 L100 193 L132 186 L131 189 L100 196 L69 189 Z" fill="#fff6dc" class="ol" style="stroke-width:2.4"/><path class="flip" d="M101 154 L127 147 L130 150 L101 157 Z" fill="#fff" stroke="#2a2233" stroke-width="2"/><path d="M68 150 L100 157 L132 150 L132 186 L100 193 L68 186 Z" fill="${cover}" class="ol"/><path d="M68 150 L100 157 L132 150 L132 186 L100 193 L68 186 Z" fill="${sh}"/>${decor}<path d="M100 157 L100 193" stroke="${trim}" stroke-width="2.5"/>`;
      return {
        default: bk('#4f8cff', '<rect x="107" y="164" width="19" height="13" rx="2.5" fill="#fff" opacity=".92"/><path d="M110 169 h13 M110 173 h9" stroke="#4f8cff" stroke-width="2" stroke-linecap="round"/>'),
        diary: bk('#ff8ec1', `<path transform="translate(116 172) scale(1.1)" d="M0 8 C-15 -3 -9 -15 0 -7 C9 -15 15 -3 0 8Z" fill="#fff"/><rect x="127" y="167" width="6" height="11" rx="2" fill="#f2c24b" class="ol" style="stroke-width:2"/><circle cx="130" cy="172.5" r="1.4" fill="#2a2233"/>`),
        comic: bk('#ffd84d', `<path d="${star(114, 172, 15, 8, 9)}" fill="#ff4f4f" stroke="#2a2233" stroke-width="2" stroke-linejoin="round"/><text x="114" y="175.5" font-size="9" font-weight="900" text-anchor="middle" fill="#fff" stroke="#2a2233" stroke-width=".6" font-family="sans-serif">POW</text><path d="M74 162 h14 M74 168 h10" stroke="#2a2233" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/>`),
        cookbook: bk('#ff9d5c', `<g fill="#fff6e8" stroke="#2a2233" stroke-width="1.8"><circle cx="109" cy="166" r="5"/><circle cx="117" cy="164" r="5.5"/><circle cx="124" cy="167" r="4.5"/><rect x="107" y="167" width="19" height="9" rx="1.5"/></g><path d="M112 171 v5 M118 171 v5 M123 171 v5" stroke="#2a2233" stroke-opacity=".35" stroke-width="1.4"/><path d="M74 170 h16 M74 176 h12" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/>`),
        dino: bk('#4cc36b', `<g fill="#1f7a3a"><path d="M113 176 q-6 -2 -6 -8 q4 -2 8 2 q2 -6 8 -6 q4 4 0 9 q4 1 4 5 q-6 3 -14 -2Z" opacity=".9"/></g><g fill="#fff" opacity=".85"><path d="M108 164 l2 -4 l2 4Z M115 161 l2 -4 l2 4Z M122 164 l2 -4 l2 4Z"/></g><path d="M74 164 h14 M74 170 h10" stroke="#fff" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>`),
        tome: bk('#7a4a2b', `<g fill="#f2c24b" stroke="#2a2233" stroke-width="1.6" stroke-linejoin="round"><path d="M70 152 l9 2 l-2 7 l-7 -2Z M130 152 l-9 2 l2 7 l7 -2Z M70 184 l9 -2 l-2 -7 l-7 2Z M130 184 l-9 -2 l2 -7 l7 2Z"/></g><circle cx="115" cy="171" r="6" fill="#3fd18a" stroke="#2a2233" stroke-width="2"/><circle cx="113" cy="169" r="1.6" fill="#fff" opacity=".8"/><path d="M85 165 h10 M85 171 h8 M85 177 h10" stroke="#f2c24b" stroke-width="2" stroke-linecap="round"/>`, '#3b2412'),
        spell: bk('#7b4bd1', `<path d="${star(116, 171, 10, 4.4)}" fill="#ffd04d" stroke="#2a2233" stroke-width="1.8" stroke-linejoin="round"/><path d="M82 163 a6 6 0 1 0 5 9 a5 5 0 1 1 -5 -9Z" fill="#ffe9a8" stroke="#2a2233" stroke-width="1.6"/><g fill="#ffd04d"><circle cx="76" cy="180" r="1.4"/><circle cx="90" cy="182" r="1.2"/><circle cx="126" cy="160" r="1.3"/></g><path d="M70 152 l8 2 M130 152 l-8 2" stroke="#ffd04d" stroke-width="2.5" stroke-linecap="round"/>`),
        cat_fish: bk('#3fb0c9', motif('fish', 116, 171) + LINES), dog_walks: bk('#e8705a', motif('paw', 116, 171, 1.1) + LINES),
        bunny_garden: bk('#6fc25c', motif('carrot', 116, 171) + LINES), bear_honey: bk('#a8693d', motif('honey', 116, 170, .85) + LINES),
      };
    })(),
    // the hammer, swung while the pal edits files
    hammer: (() => {
      const handle = (fill, extra = '') => `<rect x="137" y="180" width="7" height="34" rx="3" fill="${fill}" class="ol"/>${extra}`;
      const head = (fill, x = 126, w = 30, extra = '') => `<rect x="${x}" y="206" width="${w}" height="14" rx="4" fill="${fill}" class="ol"/><rect x="${x}" y="206" width="${w}" height="14" rx="4" fill="${sh}"/>${extra}`;
      return {
        default: handle('#a8743c') + head('#9aa5b1'),
        mallet: handle('#a8743c') + `<rect x="121" y="202" width="40" height="22" rx="6" fill="#c98c52" class="ol"/><rect x="121" y="202" width="40" height="22" rx="6" fill="${sh}"/><path d="M125 208 h32 M125 213 h32 M125 218 h32" stroke="#a8693d" stroke-width="1.8" stroke-linecap="round"/><rect x="120" y="209" width="4" height="8" fill="#6b4429"/><rect x="158" y="209" width="4" height="8" fill="#6b4429"/>`,
        pink: handle('#ff82b8') + head('#ff4f9a', 126, 30, '<path d="M131 210 h8" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/>') + `<path transform="translate(141 195) scale(.55)" d="M0 8 C-15 -3 -9 -15 0 -7 C9 -15 15 -3 0 8Z" fill="#fff"/>`,
        toy: handle('#ff5a6e', '<path d="M138 186 l5 -3 M138 194 l5 -3 M138 202 l5 -3" stroke="#fff" stroke-width="2.2"/>') + `<rect x="124" y="204" width="34" height="18" rx="9" fill="#ffd04d" class="ol"/><rect x="124" y="204" width="34" height="18" rx="9" fill="${sh}"/><circle cx="131" cy="213" r="2.4" fill="#2a2233" opacity=".55"/><circle cx="151" cy="213" r="2.4" fill="#2a2233" opacity=".55"/><path d="M128 208 q6 -2 12 -1" stroke="#fff" stroke-opacity=".7" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
        wrench: handle('#8d99a8', '<path d="M139 186 v22" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>') + `<circle cx="141" cy="216" r="12.5" fill="#b8c2cf" class="ol"/><circle cx="141" cy="216" r="12.5" fill="${sh}"/><path d="M136.5 230 V220 a4.5 4.5 0 0 1 9 0 V230Z" fill="#3b3350"/><circle cx="141" cy="208" r="2.6" fill="#8d99a8" stroke="#2a2233" stroke-width="1.6"/>`,
        thunder: handle('#4a4f6a', '<path d="M137 190 h7 M137 198 h7 M137 206 h7" stroke="#19e3ff" stroke-width="2"/>') + head('#7d86a8', 124, 34, `<path d="M143 207 L136 214 H141 L138 220 L147 211 H142 Z" fill="#ffe14d" stroke="#2a2233" stroke-width="1.4" stroke-linejoin="round"/>`),
        gold: handle('#d99a1e', '<rect x="136" y="196" width="9" height="4" rx="1.5" fill="#fff6c8" class="ol" style="stroke-width:1.8"/>') + head('#f2c24b', 124, 34, '<path d="M129 210 h10" stroke="#fff" stroke-opacity=".75" stroke-width="2.6" stroke-linecap="round"/>'),
        cat_fish: handle('#a8743c') + motif('fish', 141, 214, 1.9), dog_bone: handle('#a8743c') + motif('bone', 141, 213, 1.6),
        bunny_carrot: handle('#6fc25c') + motif('carrot', 139, 213, 1.8), bear_dipper: `<rect x="138" y="180" width="6" height="26" rx="3" fill="#c98c52" class="ol"/><g fill="#e9b04e" class="ol" style="stroke-width:2.6"><rect x="132" y="203" width="18" height="6" rx="3"/><rect x="129" y="209" width="24" height="6" rx="3"/><rect x="129" y="215" width="24" height="6" rx="3"/><rect x="132" y="221" width="18" height="6" rx="3"/></g><path d="M147 224 q1 5 -2 9" stroke="#ffc93d" stroke-width="5" fill="none" stroke-linecap="round"/>`,
      };
    })(),
    // the flashlight, held up while the pal looks things up online
    flash: (() => {
      const body = (fill, extra = '') => `<rect x="135" y="186" width="12" height="42" rx="4" fill="${fill}" class="ol"/>${extra}`;
      const lamp = (fill, extra = '') => `<rect x="132" y="222" width="18" height="12" rx="3" fill="${fill}" class="ol"/>${extra}`;
      const cap = (fill) => `<rect x="136" y="178" width="10" height="10" rx="3" fill="${fill}" class="ol"/>`;
      const shine = '<path d="M138 192 v26" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>';
      return {
        default: body('#5cbcf5') + lamp('#ffd04d') + cap('#2f3b52'),
        red: body('#ff5a5a', '<path d="M135 200 h12 M135 206 h12" stroke="#fff" stroke-width="3"/>' + shine) + lamp('#ffd04d') + cap('#2f3b52'),
        pink: body('#ff82b8', shine + '<path transform="translate(141 207) scale(.55)" d="M0 8 C-15 -3 -9 -15 0 -7 C9 -15 15 -3 0 8Z" fill="#fff"/>') + lamp('#fff3b0') + cap('#ff4f9a'),
        tactical: body('#3b3f4a', '<path d="M137 194 h8 M137 200 h8 M137 206 h8 M137 212 h8" stroke="#6b7180" stroke-width="2" stroke-linecap="round"/>') + lamp('#9aa5b1') + cap('#1f2430'),
        neon: body('#0f2b3d', '<path d="M141 191 v32" stroke="#19e3ff" stroke-width="2.6" stroke-linecap="round"/>') + lamp('#19e3ff') + cap('#0f2b3d'),
        rainbow: body('#ff5a5a', '<rect x="136.5" y="195" width="9" height="7" fill="#ffd04d"/><rect x="136.5" y="202" width="9" height="7" fill="#5ad17a"/><rect x="136.5" y="209" width="9" height="7" fill="#5cbcf5"/><rect x="136.5" y="216" width="9" height="8" fill="#a878ff"/>') + lamp('#fff') + cap('#2f3b52'),
        gold: body('#f2c24b', shine) + lamp('#fff3b0') + cap('#d99a1e'),
        cat_eye: body('#4b4f6e', shine) + cap('#2a2233') + '<path d="M131 230 L130 242 L139 236 Z M151 230 L152 242 L143 236 Z" fill="#4b4f6e" class="ol" style="stroke-width:2.6"/><ellipse cx="141" cy="229" rx="12" ry="8" fill="#ffe14d" class="ol"/><ellipse cx="141" cy="229" rx="2" ry="6" fill="#2a2233"/>',
        dog_paw: body('#c98a45', motif('paw', 141, 206, .62)) + lamp('#fff3b0') + cap('#7a4a22'),
        bunny_carrot: `<path d="M136 184 l-5 -8 M141 184 v-10 M146 184 l5 -8" stroke="#4caf50" stroke-width="4" stroke-linecap="round"/><path d="M134 186 Q141 182 148 186 L148 224 H134 Z" fill="#ff8a2b" class="ol"/><path d="M136 196 h6 M141 206 h6 M136 215 h5" stroke="#b5510a" stroke-width="2" stroke-linecap="round"/>` + lamp('#fff3b0'),
        bear_honey: body('#ffc93d', '<path d="M136.5 200 l4.5 -3 l4.5 3 v5 l-4.5 3 l-4.5 -3Z M136.5 213 l4.5 -3 l4.5 3 v5 l-4.5 3 l-4.5 -3Z" fill="#fff0b8" stroke="#c98a00" stroke-width="1.4"/>') + lamp('#fff3b0') + cap('#a8693d'),
      };
    })(),
    // the magnifying glass, held out in front of the pal
    glass: (() => {
      const handle = (fill, extra = '') => `<rect x="138" y="190" width="6" height="22" rx="3" fill="${fill}" class="ol"/>${extra}`;
      const lens = (fill, rim, w = 3.6, r = 15) => `<circle cx="141" cy="224" r="${r}" fill="${fill}" class="ol" style="stroke:${rim};stroke-width:${w}"/>`;
      const shine = '<path d="M133 220 q4 -7 11 -6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>';
      return {
        default: `${handle('#a8743c')}<circle cx="141" cy="224" r="15" fill="#cdf1ff" fill-opacity=".75" class="ol"/>${shine}`,
        gold: `${handle('#f2c24b', '<rect x="137" y="205" width="8" height="4" rx="1" fill="#fff6c8" class="ol" style="stroke-width:1.8"/>')}${lens('#e6f8ff', '#c98a00', 5)}${shine}`,
        detective: `${handle('#5a3a22', '<rect x="136.5" y="199" width="9" height="5" rx="1.5" fill="#d9a441" class="ol" style="stroke-width:2"/>')}${lens('#e3f4fb', '#b8862f', 5.5, 17)}<path d="M131 220 q5 -9 13 -7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
        candy: `<rect x="138" y="190" width="6" height="22" rx="3" fill="#fff" class="ol"/><path d="M138.5 196 l5 -3 M138.5 202 l5 -3 M138.5 208 l5 -3" stroke="#ff4f8b" stroke-width="2.2"/>${lens('#ffb3d6', '#ff5fa2', 4)}<path d="M141 224 m-3 0 a3 3 0 1 1 6 0 a6 6 0 1 1 -12 0 a9 9 0 1 1 18 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/>`,
        heart: `${handle('#c44a63')}<path transform="translate(141 226) scale(2.1)" d="M0 8 C-15 -3 -9 -15 0 -7 C9 -15 15 -3 0 8Z" fill="#ffd0e0" fill-opacity=".85" class="ol" style="stroke:#ff4f8b;stroke-width:2.2"/><path d="M132 219 q3 -5 8 -4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
        star: `${handle('#b07a2a')}<path d="${star(141, 225, 21, 10)}" fill="#fff3b0" fill-opacity=".9" class="ol" style="stroke:#e6a800;stroke-width:3.2"/><path d="M135 222 q3 -5 7 -4" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
        neon: `${handle('#2f3b52', '<rect x="138" y="196" width="6" height="3" fill="#19e3ff"/><rect x="138" y="203" width="6" height="3" fill="#19e3ff"/>')}<circle cx="141" cy="224" r="17" fill="none" stroke="#19e3ff" stroke-opacity=".3" stroke-width="7"/>${lens('#0f2b3d', '#19e3ff', 3.6)}<path d="M132 221 q4 -7 11 -6" stroke="#8ff3ff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".9"/>`,
        cat_ears: `<path d="M126 228 L125 247 L139 239 Z M156 228 L157 247 L143 239 Z" fill="#f3c98b" class="ol" style="stroke-width:3"/>${handle('#e8a15a')}${lens('#e6f8ff', '#e8a15a', 5)}${shine}`,
        dog_paw: `${handle('#a8743c')}${lens('#e6f8ff', '#a8743c', 5, 17)}${motif('paw', 141, 224, 1, 180)}`,
        bunny_ears: `<g fill="#fff" class="ol" style="stroke-width:3"><ellipse cx="133" cy="246" rx="5" ry="12" transform="rotate(12 133 246)"/><ellipse cx="149" cy="246" rx="5" ry="12" transform="rotate(-12 149 246)"/></g>${handle('#ff9ec4')}${lens('#e6f8ff', '#ff9ec4', 5)}${shine}`,
        bear_ears: `<g fill="#b97c4a" class="ol" style="stroke-width:3"><circle cx="129" cy="237" r="7"/><circle cx="153" cy="237" r="7"/></g>${handle('#7a4524')}${lens('#e6f8ff', '#b97c4a', 5)}${shine}`,
      };
    })(),
    // coat patterns: painted on the head (clipped to it), under the eyes. The fur colour itself comes from CSS (--fur).
    skin: (() => {
      const clip = (inner) => `<g clip-path="url(#${id('hc')})">${inner}</g>`;
      const mirror = (inner) => `<g>${inner}</g><g transform="translate(200 0) scale(-1 1)">${inner}</g>`;
      const dots = (pts, fill, op = 1) => `<g fill="${fill}" opacity="${op}">${pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
      const stripes = mirror(`<g stroke="#b8672a" stroke-width="5" stroke-linecap="round" fill="none"><path d="M33 104 Q48 104 60 111 M33 118 Q48 115 62 122 M38 90 Q50 93 57 99"/></g>`);
      return {
        default: look.tabby ? clip(stripes) : '',
        freckles: clip(dots([[52, 112, 1.9], [58, 118, 1.9], [47, 120, 1.9], [62, 109, 1.7], [66, 118, 1.6], [148, 112, 1.9], [142, 118, 1.9], [153, 120, 1.9], [138, 109, 1.7], [134, 118, 1.6], [96, 104, 1.4], [104, 104, 1.4]], '#b5703d', 0.75)),
        galaxy: clip(`<ellipse cx="136" cy="68" rx="32" ry="17" fill="#8a5fe0" opacity=".4"/><ellipse cx="64" cy="126" rx="30" ry="15" fill="#ff6fb5" opacity=".28"/>${dots([[50, 72, 2], [150, 62, 2.4], [58, 128, 1.8], [142, 128, 2.2], [100, 46, 2], [84, 134, 1.6], [120, 138, 1.8], [38, 100, 1.8], [162, 100, 2], [112, 54, 1.4], [76, 60, 1.4], [150, 90, 1.4]], '#fff')}<path d="${star(66, 50, 5, 1.8, 4)}" fill="#ffe9a8"/><path d="${star(142, 118, 5.5, 2, 4)}" fill="#ffe9a8"/>`),
        cat_tabby: clip(stripes + `<g stroke="#b8672a" stroke-width="5" stroke-linecap="round" fill="none"><path d="M100 34 V60 M85 36 L90 58 M115 36 L110 58"/></g>`),
        cat_tuxedo: clip(`<path d="M95 58 L105 58 L110 104 Q100 112 90 104Z" fill="#fff"/><ellipse cx="100" cy="122" rx="28" ry="19" fill="#fff"/>`),
        cat_calico: clip(`<path d="M30 58 Q64 28 104 42 Q92 70 72 78 Q40 88 30 58Z" fill="#e48a3a"/><path d="M118 42 Q164 38 172 82 Q150 104 128 86 Q116 64 118 42Z" fill="#3a3a44"/><ellipse cx="152" cy="124" rx="15" ry="10" fill="#e48a3a"/>`),
        dog_dalmatian: clip(dots([[52, 64, 7], [148, 72, 9], [72, 40, 6], [122, 44, 5], [40, 98, 6], [160, 104, 7], [76, 132, 6], [132, 134, 8], [100, 54, 4], [56, 122, 4.5], [168, 66, 5], [30, 76, 5]], '#26222c')),
        dog_patch: clip(`<ellipse cx="131" cy="96" rx="28" ry="32" transform="rotate(14 131 96)" fill="#6b4429"/>`),
        bunny_dutch: clip(`<path d="M92 36 Q100 28 108 36 L110 98 Q100 118 90 98Z" fill="#fff"/><ellipse cx="100" cy="122" rx="29" ry="20" fill="#fff"/>`),
        bunny_spotted: clip(`<path d="M108 30 Q166 30 172 84 Q144 72 122 62Z" fill="#9b6b48"/><ellipse cx="50" cy="118" rx="14" ry="11" fill="#9b6b48"/><ellipse cx="70" cy="46" rx="10" ry="7" fill="#c9a07a"/>`),
        bear_spectacled: clip(`<ellipse cx="70" cy="96" rx="26" ry="29" fill="#f0e1c0"/><ellipse cx="130" cy="96" rx="26" ry="29" fill="#f0e1c0"/><path d="M86 92 Q100 84 114 92" stroke="#f0e1c0" stroke-width="12" fill="none" stroke-linecap="round"/><ellipse cx="100" cy="122" rx="28" ry="20" fill="#f0e1c0"/>`),
        bear_teddy: clip(`<g transform="rotate(12 142 112)"><rect x="126" y="98" width="30" height="26" rx="5" fill="#a8693d"/><rect x="129.5" y="101.5" width="23" height="19" rx="3" fill="none" stroke="#f4e3c1" stroke-width="2" stroke-dasharray="3.5 3"/></g><path d="M100 32 V66" stroke="#f4e3c1" stroke-width="2.6" stroke-dasharray="4 4" stroke-linecap="round"/><path d="M95 44 l10 4 M95 52 l10 4 M95 60 l10 4" stroke="#f4e3c1" stroke-width="2" stroke-linecap="round" opacity=".8"/>`),
      };
    })(),
  };
  // only the items this kind of pal can wear are drawn (a bunny never needs the cat's slit pupils)
  const wear = (kind, p) => !faces ? (V[kind].default ? `<g class="fv ${p}-default">${V[kind].default}</g>` : '')
    : FACE[kind].filter((i) => (!i.species || i.species === sp) && V[kind][i.id]).map((i) => `<g class="fv ${p}-${i.id}">${V[kind][i.id]}</g>`).join('');

  const hasMuzzle = sp !== 'cat';
  const cheeks = sp === 'cat' || sp === 'bunny'
    ? `<path d="M36 100 C26 100 18 108 21 120 C30 118 40 114 46 108 Z" class="fur ol"/><path d="M164 100 C174 100 182 108 179 120 C170 118 160 114 154 108 Z" class="fur ol"/>` : '';
  const freckles = sp === 'dog' || sp === 'bear'
    ? '<g fill="#2a2233" opacity=".3"><circle cx="82" cy="117" r="1.7"/><circle cx="87" cy="122" r="1.7"/><circle cx="118" cy="117" r="1.7"/><circle cx="113" cy="122" r="1.7"/></g>' : '';
  const whiskers = sp === 'cat' || sp === 'bunny'
    ? '<g stroke="#2a2233" stroke-width="2.2" stroke-linecap="round" opacity=".5"><path d="M30 106 L50 110 M30 117 L50 116 M170 106 L150 110 M170 117 L150 116"/></g>' : '';
  const boyCap = shaded('M47 76 C45 48 72 31 102 31 C130 31 154 48 153 76 C148 64 141 57 130 56 C124 63 112 64 100 58 C88 64 74 62 66 58 C56 60 50 67 47 76 Z', 'hair');
  const boyTuft = shaded('M80 36 C76 22 84 12 92 6 C94 16 100 18 106 12 C108 22 104 30 108 38 C96 40 88 40 80 36 Z', 'hair');
  const boyShine = '<path d="M62 50 C74 40 88 37 102 38" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>';
  const fringe = look.boy ? (look.panda ? boyTuft : boyCap + boyTuft + boyShine) : look.panda ? '' : `${shaded('M48 72 C52 48 76 33 100 33 C124 33 148 48 152 72 C142 57 128 57 120 66 C113 52 101 50 94 63 C84 54 66 57 48 72 Z', 'hair')}<path d="M64 52 C76 42 90 40 104 40" stroke="#fff" stroke-opacity=".55" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;

  // ---- hair styles (the shop's Hair tab). Each has a `back` part (behind the head) and a `front` part (over the forehead); the pal's own hair is the default.
  const hairCol = (extra = '') => `class="hair ol" ${extra}`;
  const stroke = (d, op = 0.5, w = 3, col = '#fff') => `<path d="${d}" stroke="${col}" stroke-opacity="${op}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  // a puffy shape made of overlapping circles: outline round the outside only, then the soft shading on top
  const blob = (cs, cls = 'hair') => `<g class="ol">${cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`).join('')}</g>${cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`).join('')}${cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${sh}"/>`).join('')}`;
  const girlFringe = look.panda ? '' : `${shaded('M48 72 C52 48 76 33 100 33 C124 33 148 48 152 72 C142 57 128 57 120 66 C113 52 101 50 94 63 C84 54 66 57 48 72 Z', 'hair')}${stroke('M64 52 C76 42 90 40 104 40', 0.55, 3.2)}`;
  const cap = (bottom) => `M46 78 C42 46 70 29 100 29 C130 29 158 46 154 78 ${bottom} Z`;
  const rb = `url(#${id('rb')})`;
  const rbShaded = (d) => `<path d="${d}" fill="${rb}" class="ol"/><path d="${d}" fill="${sh}"/>`;
  const HAIR = {
    buzz: { front: `<path d="M50 76 C47 50 72 36 100 36 C128 36 153 50 150 76 C142 62 126 54 100 54 C74 54 58 62 50 76 Z" class="hair" opacity=".9"/><path d="M50 76 C47 50 72 36 100 36 C128 36 153 50 150 76 C142 62 126 54 100 54 C74 54 58 62 50 76 Z" fill="${sh}"/>${stroke('M64 52 C76 43 90 41 104 41', 0.35, 3)}` },
    slickback: { front: `${shaded('M48 74 C46 48 72 32 100 32 C130 32 154 48 152 74 C144 62 132 52 100 48 C68 52 56 62 48 74 Z', 'hair')}${stroke('M62 56 C80 42 104 42 130 50 M58 64 C78 50 106 48 140 60 M70 48 C88 38 110 38 126 44', 0.38, 2.4)}` },
    curly: { back: blob([[36, 92, 13], [30, 112, 12], [164, 92, 13], [170, 112, 12]]), front: blob([[52, 68, 13], [58, 52, 13.5], [72, 42, 14], [90, 38, 14], [108, 38, 14], [126, 42, 14], [141, 52, 13.5], [148, 68, 13]]) },
    spiky: { front: `${shaded('M47 78 C43 54 52 42 70 36 L58 12 L82 28 L90 2 L102 26 L116 0 L120 28 L144 10 L134 36 C150 44 156 60 153 78 C148 66 142 58 134 58 L124 66 L112 56 L100 64 L88 56 L76 66 L66 58 C56 62 50 68 47 78 Z', 'hair')}${stroke('M72 40 C84 34 96 33 106 34', 0.5, 3)}` },
    bun: { front: `${blob([[100, 14, 17]])}<path d="M89 28 Q100 34 111 28" stroke="#ff5fa2" stroke-width="6" fill="none" stroke-linecap="round"/>${shaded('M48 76 C48 48 72 33 100 33 C128 33 152 48 152 76 C142 58 122 50 100 50 C78 50 58 58 48 76 Z', 'hair')}${stroke('M62 52 C76 42 90 40 102 40', 0.5, 3)}` },
    mohawk: { front: `<path d="M50 70 C48 54 56 44 68 38 L70 62 C62 64 56 68 50 70Z M150 70 C152 54 144 44 132 38 L130 62 C138 64 144 68 150 70Z" class="hair" opacity=".35"/>${shaded('M70 58 C66 40 72 30 80 26 L70 -4 L90 16 L100 -14 L110 16 L130 -4 L120 26 C128 30 134 40 130 58 C118 66 82 66 70 58 Z', 'hair')}${stroke('M96 30 C98 20 100 8 101 -2', 0.5, 2.6)}` },
    afro: { back: blob([[100, 56, 62], [46, 66, 34], [154, 66, 34], [66, 26, 32], [134, 26, 32], [100, 8, 34], [36, 100, 22], [164, 100, 22]]), front: `<path d="M50 74 C52 54 74 44 100 44 C126 44 148 54 150 74 C140 62 124 56 100 56 C76 56 60 62 50 74Z" class="hair" opacity=".9"/>${stroke('M66 52 C78 46 92 44 104 44', 0.4, 3)}` },
    rainbow: { back: flip(rbShaded('M42 72 C26 100 26 128 34 148 C42 156 58 152 64 140 C66 116 66 96 66 80 Z')), front: `${rbShaded('M48 72 C52 48 76 33 100 33 C124 33 148 48 152 72 C142 57 128 57 120 66 C113 52 101 50 94 63 C84 54 66 57 48 72 Z')}${stroke('M64 52 C76 42 90 40 104 40', 0.6, 3.2)}` },
    long: { back: BACK.long, front: girlFringe },
    pigtails: { back: BACK.pigtails, front: girlFringe },
    bob: { back: flip(`${shaded('M42 72 C26 90 24 120 32 140 C44 150 62 144 68 130 L66 78 Z', 'hair')}${stroke('M38 100 C36 114 37 126 40 134', 0.35, 3)}`), front: `${shaded(cap('L150 68 Q100 60 50 68'), 'hair')}${stroke('M64 46 C78 38 92 36 106 36', 0.5, 3.2)}` },
    ponytail: { back: `${shaded('M128 40 C162 22 198 46 194 98 C192 128 182 148 170 160 C172 134 170 112 160 92 C154 76 144 62 122 50 Z', 'hair')}${stroke('M182 70 C186 92 184 112 178 132', 0.4, 3)}`, front: `${girlFringe}<circle cx="146" cy="46" r="8" fill="#ff5fa2" class="ol" style="stroke-width:2.4"/>` },
    spacebuns: { front: `${blob([[64, 28, 17], [136, 28, 17]])}<path d="M52 36 Q64 44 76 36 M124 36 Q136 44 148 36" stroke="#ff5fa2" stroke-width="5" fill="none" stroke-linecap="round"/>${shaded('M48 76 C48 48 72 33 100 33 C128 33 152 48 152 76 C142 58 122 50 100 50 C78 50 58 58 48 76 Z', 'hair')}${stroke('M62 54 C76 44 90 41 100 41', 0.5, 3)}` },
    braids: { back: flip(`<g class="ol">${[[168, 98], [172, 112], [168, 126], [172, 140], [168, 154]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="9" class="hair"/>`).join('')}</g>${[[168, 98], [172, 112], [168, 126], [172, 140], [168, 154]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="9" class="hair"/><ellipse cx="${x}" cy="${y}" rx="11" ry="9" fill="${sh}"/>`).join('')}<path d="M162 163 Q168 176 176 168 Q178 160 172 160Z" class="hair ol" style="stroke-width:2.4"/><rect x="160" y="156" width="16" height="6" rx="3" fill="#ff5fa2" class="ol" style="stroke-width:2"/>`), front: girlFringe },
    sidepart: { front: `${shaded('M46 80 C42 48 68 30 100 30 C132 30 158 46 154 80 C150 68 144 58 134 54 C112 62 86 58 66 68 C58 70 52 74 46 80 Z', 'hair')}${stroke('M84 33 C74 42 68 52 64 64 M92 38 C86 48 80 56 78 62', 0.35, 2.4, '#000')}${stroke('M100 36 C118 36 134 42 142 52', 0.45, 3)}` },
    bowl: { front: `${shaded('M44 84 C40 46 70 28 100 28 C130 28 160 46 156 84 L150 62 Q100 54 50 62 Z', 'hair')}${stroke('M62 44 C76 36 90 34 106 34', 0.5, 3.2)}` },
    surfer: { back: flip(`${shaded('M40 70 C26 96 26 126 34 150 C42 158 58 152 62 142 C64 116 62 94 62 76 Z', 'hair')}${stroke('M36 104 C34 120 36 134 40 144', 0.35, 3)}`), front: `${shaded('M46 82 C42 46 70 28 102 28 C132 28 158 46 154 82 C148 72 140 64 126 62 C108 68 84 72 62 62 C54 66 50 72 46 82 Z', 'hair')}${stroke('M70 42 C84 34 100 32 116 34', 0.5, 3.2)}${stroke('M116 44 C126 48 134 54 140 62', 0.3, 2.4, '#000')}` },
    quiff: { front: `${shaded('M64 44 C58 14 94 -8 128 4 C152 12 152 36 138 46 C122 36 98 32 80 42 Z', 'hair')}${shaded('M46 78 C44 52 62 40 82 40 C104 34 124 38 138 48 C150 54 154 64 153 78 C148 64 140 58 130 56 C124 62 112 64 100 58 C88 64 74 62 66 58 C56 60 50 66 46 78 Z', 'hair')}${stroke('M76 24 C90 12 108 8 124 12', 0.55, 3.2)}` },
    undercut: { front: `<path d="M48 82 C46 62 54 52 64 48 L64 66 C58 68 52 74 48 82Z M152 82 C154 62 146 52 136 48 L136 66 C142 68 148 74 152 82Z" class="hair" opacity=".4"/>${shaded('M60 62 C54 36 78 16 104 14 C130 14 148 32 140 62 C128 52 112 46 100 46 C86 46 70 52 60 62 Z', 'hair')}${stroke('M74 32 C88 22 106 20 122 24', 0.55, 3.2)}` },
  };

  // The pal's own hair, then every style in the shop that fits (boys never see the girls' hair, and the other way round).
  const ownHair = { back: backHair, front: fringe + earBows };
  // The shop's hair styles are drawn for one head size. Each kind of pal gets them stretched to fit its own head (around the middle
  // of the head): `x`/`y` are the stretch, `dy` moves them up (-) or down (+). A style listed under `styles` has its own numbers.
  const HAIR_FIT = {
    cat:   { x: 1.16, y: 1.1,  dy: -1, styles: { spacebuns: { x: 1.3, y: 1.1 }, afro: { x: 1, y: 1 }, mohawk: { x: 1, y: 1.08 } } },
    dog:   { x: 1.14, y: 1.08, dy: -1, styles: { afro: { x: 1, y: 1 }, mohawk: { x: 1, y: 1.06 } } },
    bunny: { x: 1.14, y: 1.1,  dy: -1, styles: { spacebuns: { x: 1.3, y: 1.1 }, afro: { x: 1, y: 1 }, mohawk: { x: 1, y: 1.08 } } },
    bear:  { x: 1.12, y: 1.08, dy: -1, styles: { afro: { x: 1, y: 1 }, mohawk: { x: 1, y: 1.06 } } },
  };
  const fitHair = (hid) => {
    const f = HAIR_FIT[sp]; if (!f || hid === 'default') return '';
    const { x, y, dy } = { ...f, ...f.styles[hid] };
    return ` transform="translate(100 ${88 + dy}) scale(${x} ${y}) translate(-100 -88)"`;
  };
  const hairParts = (part) => {
    const mk = (hid, html) => html ? `<g class="fv h${part[0]}-${hid}"${fitHair(hid)}>${html}</g>` : '';
    if (!faces) return mk('default', ownHair[part]);
    return mk('default', ownHair[part]) + FACE.hair.filter((i) => i.id !== 'default' && !(i.boy && !look.boy) && !(i.girl && look.boy) && HAIR[i.id]?.[part]).map((i) => mk(i.id, HAIR[i.id][part])).join('');
  };

  const arm = (side) => {
    const cx = side === 'L' ? 60 : 140;
    return `<g class="arm arm${side}">
      <rect x="${cx - 11}" y="146" width="22" height="46" rx="11" class="fur ol"/><rect x="${cx - 11}" y="146" width="22" height="46" rx="11" fill="${sh}"/>
      <circle cx="${cx}" cy="191" r="12.5" class="fur ol"/><circle cx="${cx}" cy="191" r="12.5" fill="${sh}"/>
      <path d="M${cx - 4} 196 v4 M${cx + 3} 197 v4" stroke="#2a2233" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>
      <circle cx="${cx}" cy="150" r="14.5" class="dress ol"/><circle cx="${cx}" cy="150" r="14.5" fill="${sh}"/>
      ${side === 'R' ? `
      <g class="prop p-edit">${wear('hammer', 'hm')}</g>
      <g class="prop p-search">${wear('glass', 'mg')}</g>
      <g class="prop p-web">${wear('flash', 'fl')}
      </g>` : ''}
    </g>`;
  };

  const dressD = 'M62 140 Q100 126 138 140 L157 208 Q100 230 43 208 Z';
  const shoe = (cx, side) => `<g class="shoe shoe${side}"><rect x="${cx - 11}" y="203" width="22" height="14" rx="7" class="fur ol"/>
    <ellipse cx="${cx}" cy="219" rx="23" ry="10.5" class="dress ol"/><ellipse cx="${cx}" cy="219" rx="23" ry="10.5" fill="${sh}"/>
    <path d="M${cx - 15} 215 Q${cx} 209 ${cx + 15} 215" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;

  return `
<svg class="pet-svg" viewBox="${head ? '14 -34 172 180' : '0 -30 200 270'}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="${id('sh')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a1a3a" stop-opacity=".27"/></linearGradient>
    <radialGradient id="${id('iris')}" cx=".5" cy=".36" r=".72"><stop offset="0" style="stop-color:var(--eye2)"/><stop offset=".75" style="stop-color:var(--eye)"/><stop offset="1" style="stop-color:var(--eye)"/></radialGradient>
    <radialGradient id="${id('sheen')}"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <clipPath id="${id('hc')}"><ellipse cx="100" cy="88" rx="67" ry="56"/></clipPath>
    <radialGradient id="${id('amber')}" cx=".5" cy=".36" r=".72"><stop offset="0" stop-color="#ffe08a"/><stop offset=".75" stop-color="#e8a21a"/><stop offset="1" stop-color="#e8a21a"/></radialGradient>
    <linearGradient id="${id('rb')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff5f6d"/><stop offset=".2" stop-color="#ffa94d"/><stop offset=".4" stop-color="#ffe45c"/><stop offset=".6" stop-color="#5fd68a"/><stop offset=".8" stop-color="#5cb8ff"/><stop offset="1" stop-color="#b58cff"/></linearGradient>
    <linearGradient id="${id('pink')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc9da"/><stop offset="1" stop-color="#ff8fb0"/></linearGradient>
  </defs>
  <ellipse class="shadow" cx="100" cy="229" rx="58" ry="8"/>
  <g class="all">
    ${tail}
    ${shoe(77, 'L')}${shoe(123, 'R')}
    <g class="outfit of-cape"><path d="M58 140 L18 216 Q100 240 182 216 L142 140 Z" fill="#ff5a6e" class="ol"/><path d="M58 140 L18 216 Q100 240 182 216 L142 140 Z" fill="${sh}"/></g>

    <!-- outfit -->
    <g class="base-dress">
    <path d="${dressD}" class="dress ol"/><path d="${dressD}" fill="${sh}"/>
    <path d="M47 206 Q100 227 153 206" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="5" stroke-linecap="round" stroke-dasharray="0.1 10"/>
    <path d="M72 138 Q100 166 128 138 Q100 127 72 138Z" fill="#fff" class="ol"/>
    <path d="M100 178 c-9-9-18 1-9 9 l9 9 9-9 c9-8 0-18-9-9z" fill="#fff" opacity=".92"/>
    </g>
    <!-- tee and shorts (the boys' everyday outfit; hides the dress) -->
    <g class="outfit of-tee">
      <path d="M62 142 Q100 128 138 142 L141 190 Q100 198 59 190 Z" class="dress ol"/><path d="M62 142 Q100 128 138 142 L141 190 Q100 198 59 190 Z" fill="${sh}"/>
      <path d="M62 168 Q100 178 138 168 L139 177 Q100 187 61 177 Z" fill="#fff" fill-opacity=".85"/>
      <path d="M78 136 Q100 154 122 136 Q100 128 78 136 Z" fill="#fff" class="ol" style="stroke-width:2.4"/>
      <path d="M59 188 Q100 198 141 188 L146 212 Q124 218 106 212 L100 200 L94 212 Q76 218 54 212 Z" fill="#5b84c9" class="ol"/><path d="M59 188 Q100 198 141 188 L146 212 Q124 218 106 212 L100 200 L94 212 Q76 218 54 212 Z" fill="${sh}"/>
      <path d="M60 192 Q100 202 140 192" stroke="#3d5fa0" stroke-width="3.2" fill="none"/><rect x="95" y="194" width="10" height="7" rx="2" fill="#ffd04d" class="ol" style="stroke-width:1.8"/>
    </g>

    <!-- clothes: drawn over the plain dress, one shown at a time -->
    <g class="outfit of-sailor">
      <path d="M64 139 Q100 124 136 139 L118 170 L100 154 L82 170 Z" fill="#2f4a8a" class="ol"/><path d="M64 139 Q100 124 136 139 L118 170 L100 154 L82 170 Z" fill="${sh}"/>
      <path d="M69 146 L84 168 M131 146 L116 168" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <path d="M100 160 L88 170 L90 182 L100 170 L110 182 L112 170 Z" fill="#ff5a6e" class="ol"/><circle cx="100" cy="164" r="5" fill="#ff5a6e" class="ol"/>
      <path d="M50 200 Q100 218 150 200" stroke="#2f4a8a" stroke-width="5" fill="none" stroke-linecap="round"/>
    </g>
    <g class="outfit of-overalls">
      <path d="M82 142 L118 142 L118 158 L143 158 L157 208 Q100 230 43 208 L57 158 L82 158 Z" fill="#5b84c9" class="ol"/><path d="M82 142 L118 142 L118 158 L143 158 L157 208 Q100 230 43 208 L57 158 L82 158 Z" fill="${sh}"/>
      <path d="M84 146 L74 131 M116 146 L126 131" stroke="#5b84c9" stroke-width="9" stroke-linecap="round"/>
      <circle cx="85" cy="147" r="3.6" fill="#ffd04d" class="ol" style="stroke-width:1.6"/><circle cx="115" cy="147" r="3.6" fill="#ffd04d" class="ol" style="stroke-width:1.6"/>
      <rect x="89" y="160" width="22" height="14" rx="3" fill="#4a6fb3" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" stroke-dasharray="3 3"/>
      <path d="M52 192 Q100 206 148 192" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-dasharray="3 4" fill="none"/>
    </g>
    <g class="outfit of-hoodie">
      <path d="M62 140 Q100 126 138 140 L157 208 Q100 230 43 208 Z" class="dress ol"/><path d="M62 140 Q100 126 138 140 L157 208 Q100 230 43 208 Z" fill="${sh}"/>
      <path d="M62 140 Q100 114 138 140 Q130 164 100 168 Q70 164 62 140 Z" class="dress ol"/><path d="M62 140 Q100 114 138 140 Q130 164 100 168 Q70 164 62 140 Z" fill="${sh}"/>
      <path d="M77 140 Q100 130 123 140 Q100 158 77 140 Z" fill="#5a43b8" opacity=".85"/>
      <path d="M92 162 v16 M108 162 v16" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="92" cy="180" r="2.6" fill="#fff"/><circle cx="108" cy="180" r="2.6" fill="#fff"/>
      <path d="M72 192 Q100 184 128 192 L134 210 Q100 218 66 210 Z" fill="#fff" fill-opacity=".14" stroke="#2a2233" stroke-width="2.4" stroke-linejoin="round"/>
    </g>
    <g class="outfit of-tutu">
      <ellipse cx="100" cy="202" rx="68" ry="14" fill="#ff9fcf" class="ol"/><ellipse cx="100" cy="206" rx="60" ry="11" fill="#ffc2e2" class="ol"/>
      <ellipse cx="100" cy="209" rx="50" ry="8" fill="#ffe0f0" stroke="#2a2233" stroke-width="2.4"/>
      <path d="M64 192 Q100 202 136 192" stroke="#ff5fa2" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M100 193 L88 185 L88 199 Z M100 193 L112 185 L112 199 Z" fill="#ff5fa2" class="ol" style="stroke-width:2"/>
    </g>
    <g class="outfit of-raincoat">
      <path d="M62 140 Q100 126 138 140 L157 208 Q100 230 43 208 Z" class="dress ol"/><path d="M62 140 Q100 126 138 140 L157 208 Q100 230 43 208 Z" fill="${sh}"/>
      <path d="M66 140 Q100 118 134 140 Q128 160 100 162 Q72 160 66 140 Z" class="dress ol"/><path d="M66 140 Q100 118 134 140 Q128 160 100 162 Q72 160 66 140 Z" fill="${sh}"/>
      <path d="M100 162 V220" stroke="#2a2233" stroke-opacity=".55" stroke-width="2.6"/>
      <circle cx="100" cy="174" r="4" fill="#2a2233" opacity=".75"/><circle cx="100" cy="190" r="4" fill="#2a2233" opacity=".75"/><circle cx="100" cy="206" r="4" fill="#2a2233" opacity=".75"/>
      <path d="M62 188 Q76 184 90 190 L88 204 Q74 200 60 204 Z M138 188 Q124 184 110 190 L112 204 Q126 200 140 204 Z" fill="#fff" fill-opacity=".18" stroke="#2a2233" stroke-width="2.2" stroke-linejoin="round"/>
    </g>
    <g class="outfit of-apron">
      <path d="M82 146 L118 146 L128 170 L152 206 Q100 224 48 206 L72 170 Z" fill="#fff" class="ol"/><path d="M82 146 L118 146 L128 170 L152 206 Q100 224 48 206 L72 170 Z" fill="${sh}"/>
      <path d="M84 148 L78 132 M116 148 L122 132" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M84 148 L78 132 M116 148 L122 132" stroke="#2a2233" stroke-opacity=".4" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="86" y="178" width="28" height="18" rx="5" fill="#ffe6f0" class="ol" style="stroke-width:2.2"/>
      <circle cx="100" cy="187" r="5" fill="#ff5a6e"/><path d="M100 182 q2 -4 5 -4" stroke="#4caf50" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M72 170 Q100 178 128 170" stroke="#ff82b8" stroke-width="3.5" fill="none"/>
    </g>
    <g class="outfit of-cape-clasp"><circle cx="68" cy="140" r="5.5" fill="#ffd04d" class="ol" style="stroke-width:2"/><circle cx="132" cy="140" r="5.5" fill="#ffd04d" class="ol" style="stroke-width:2"/><path d="M70 141 Q100 154 130 141" stroke="#ffd04d" stroke-width="3.2" fill="none"/></g>

    <g class="arms arms-b">${arm('L')}${arm('R')}</g>
    <!-- props held in front of the body -->
    <g class="prop p-read">${wear('book', 'bk')}</g>
    <!-- laptop, seen from behind: the screen faces the pal, so we get the back of the lid -->
    <g class="prop p-run">${wear('laptop', 'lp')}
      <path d="M68 190 L132 190 L132 193 Q132 196 129 196 L71 196 Q68 196 68 193 Z" fill="#9aa6b6" class="ol"/>
    </g>

    <!-- head -->
    <g class="head">
      ${hairParts('back')}
      ${ears}
      ${cheeks}
      <ellipse cx="100" cy="88" rx="67" ry="56" class="fur ol"/>
      <ellipse cx="100" cy="88" rx="67" ry="56" fill="${sh}"/>
      <ellipse cx="74" cy="54" rx="27" ry="11" transform="rotate(-24 74 54)" fill="url(#${id('sheen')})"/>
      ${hasMuzzle ? '<ellipse cx="100" cy="117" rx="29" ry="21" fill="#fff" opacity=".62"/>' : ''}
      ${look.panda ? '<ellipse cx="69" cy="99" rx="23" ry="27" transform="rotate(-18 69 99)" class="hair"/><ellipse cx="131" cy="99" rx="23" ry="27" transform="rotate(18 131 99)" class="hair"/>' : ''}

      ${wear('skin', 's')}
      <g class="look"><g class="blink">${wear('eyes', 'e')}</g></g>
      <g class="p-lids"><path d="M51.5 97 A18.5 21.5 0 0 1 88.5 97 Z" class="${look.panda ? 'hair' : 'fur'} ol"/><path d="M58 120 Q70 127 82 120" fill="none" stroke="#6b5a8e" stroke-opacity=".7" stroke-width="3.4" stroke-linecap="round"/><path d="M111.5 97 A18.5 21.5 0 0 1 148.5 97 Z" class="${look.panda ? 'hair' : 'fur'} ol"/><path d="M118 120 Q130 127 142 120" fill="none" stroke="#6b5a8e" stroke-opacity=".7" stroke-width="3.4" stroke-linecap="round"/></g>

      <ellipse cx="47" cy="115" rx="11" ry="6.5" fill="#ff8fb0" opacity=".55"/><ellipse cx="153" cy="115" rx="11" ry="6.5" fill="#ff8fb0" opacity=".55"/>
      ${whiskers}${freckles}
      <g class="mouth">${wear('mouth', 'm')}</g>
      <g class="mouth-open"><path d="M88 119 Q100 146 112 119 Z" fill="#d9486f" stroke="#2a2233" stroke-width="3" stroke-linejoin="round"/><ellipse cx="100" cy="128" rx="7" ry="4.5" fill="#ff93ab"/></g>
      <path class="mouth-sad" d="M100 115 L100 121 M91 131 Q100 120 109 131" fill="none" stroke="#2a2233" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      ${wear('nose', 'n')}
      ${hairParts('front')}

      <!-- hats -->
      <g class="hat hat-bow"><path d="M122 34 L148 20 L148 50 Z M122 34 L98 22 L98 48 Z" fill="#ff5fa2" class="ol"/><circle cx="122" cy="34" r="8" fill="#ff8fc0" class="ol"/></g>
      <g class="hat hat-party"><path d="M72 44 L100 -16 L128 44 Z" fill="#7a5cff" class="ol"/><path d="M82 24 L118 24 M77 36 L123 36" stroke="#ffd04d" stroke-width="5"/><circle cx="100" cy="-16" r="8" fill="#ff5fa2" class="ol"/></g>
      <g class="hat hat-top"><rect x="66" y="36" width="68" height="9" rx="4" fill="#2a2233" class="ol"/><rect x="76" y="-6" width="48" height="44" rx="5" fill="#2a2233" class="ol"/><rect x="76" y="22" width="48" height="10" fill="#ff5fa2"/></g>
      <g class="hat hat-crown"><path d="M68 44 L72 8 L86 28 L100 2 L114 28 L128 8 L132 44 Z" fill="#ffd04d" class="ol"/><circle cx="100" cy="30" r="5" fill="#ff5fa2"/><circle cx="78" cy="34" r="3.5" fill="#5cbcf5"/><circle cx="122" cy="34" r="3.5" fill="#5cbcf5"/></g>
      <g class="hat hat-wizard"><ellipse cx="100" cy="44" rx="54" ry="11" fill="#5b4bd6" class="ol"/><path d="M68 42 C78 14 94 -8 120 -30 C114 -6 124 22 134 42 Z" fill="#5b4bd6" class="ol"/><path d="M68 42 C78 14 94 -8 120 -30 C114 -6 124 22 134 42 Z" fill="${sh}"/><path d="M69 36 Q100 46 133 36" stroke="#ffd04d" stroke-width="6" fill="none"/><g fill="#ffd04d"><circle cx="96" cy="14" r="3.2"/><circle cx="112" cy="26" r="2.6"/><circle cx="106" cy="-4" r="2.2"/></g></g>
      <g class="hat hat-flowers"><path d="M44 66 Q50 36 100 32 Q150 36 156 66" fill="none" stroke="#5fbf5f" stroke-width="7" stroke-linecap="round"/><g class="ol" style="stroke-width:2.2"><circle cx="50" cy="58" r="8" fill="#ff8fc0"/><circle cx="64" cy="42" r="8" fill="#fff"/><circle cx="83" cy="34" r="8" fill="#ffd04d"/><circle cx="102" cy="31" r="8" fill="#ff8fc0"/><circle cx="121" cy="34" r="8" fill="#b79af0"/><circle cx="138" cy="42" r="8" fill="#fff"/><circle cx="151" cy="58" r="8" fill="#ffd04d"/></g><g fill="#ff9a1f"><circle cx="50" cy="58" r="2.8"/><circle cx="64" cy="42" r="2.8"/><circle cx="83" cy="34" r="2.8"/><circle cx="102" cy="31" r="2.8"/><circle cx="121" cy="34" r="2.8"/><circle cx="138" cy="42" r="2.8"/><circle cx="151" cy="58" r="2.8"/></g></g>
      <g class="hat hat-tiara"><path d="M62 58 Q100 28 138 58" fill="none" stroke="#dfe3f5" stroke-width="7" stroke-linecap="round"/><path d="M62 58 Q100 28 138 58" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/><path d="M100 10 L110 26 L100 42 L90 26 Z" fill="#ff8fc0" class="ol"/><circle cx="78" cy="40" r="5" fill="#7fd8ff" class="ol" style="stroke-width:2"/><circle cx="122" cy="40" r="5" fill="#7fd8ff" class="ol" style="stroke-width:2"/></g>
      <g class="hat hat-beret"><ellipse cx="104" cy="42" rx="54" ry="21" transform="rotate(-9 104 42)" fill="#e0507a" class="ol"/><ellipse cx="104" cy="42" rx="54" ry="21" transform="rotate(-9 104 42)" fill="${sh}"/><path d="M118 22 q4 -10 10 -8" stroke="#2a2233" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M62 52 Q100 60 140 46" stroke="#b83a60" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/></g>
      <g class="hat hat-sunhat"><ellipse cx="100" cy="48" rx="80" ry="14" fill="#f3d27a" class="ol"/><path d="M68 46 Q68 12 100 12 Q132 12 132 46 Q100 56 68 46 Z" fill="#f3d27a" class="ol"/><path d="M68 46 Q68 12 100 12 Q132 12 132 46 Q100 56 68 46 Z" fill="${sh}"/><path d="M69 38 Q100 50 131 38" stroke="#ff7aa8" stroke-width="7" fill="none"/><circle cx="122" cy="40" r="7" fill="#fff" class="ol" style="stroke-width:2"/><circle cx="122" cy="40" r="2.8" fill="#ffd04d"/><path d="M84 28 L116 26 M80 20 L120 18" stroke="#c9a54a" stroke-width="2" opacity=".7"/></g>
      <g class="hat hat-witch"><ellipse cx="100" cy="46" rx="60" ry="11" fill="#3a2b5c" class="ol"/><path d="M72 44 C82 20 96 6 100 -12 C104 -26 120 -28 126 -18 C114 -16 112 -2 122 18 C128 28 130 36 130 44 Z" fill="#3a2b5c" class="ol"/><path d="M72 44 C82 20 96 6 100 -12 C104 -26 120 -28 126 -18 C114 -16 112 -2 122 18 C128 28 130 36 130 44 Z" fill="${sh}"/><path d="M71 38 Q100 48 130 38" stroke="#ff9a1f" stroke-width="7" fill="none"/><rect x="92" y="34" width="14" height="12" rx="2" fill="none" stroke="#ffd04d" stroke-width="3"/></g>
      <g class="hat hat-santa"><path d="M66 48 C66 22 90 8 112 12 C132 16 144 34 152 56 C142 50 136 48 132 48 Q100 38 66 48 Z" fill="#e53d4f" class="ol"/><path d="M66 48 C66 22 90 8 112 12 C132 16 144 34 152 56 C142 50 136 48 132 48 Q100 38 66 48 Z" fill="${sh}"/><path d="M64 48 Q100 34 136 48 Q138 58 132 58 Q100 46 68 58 Q62 56 64 48 Z" fill="#fff" class="ol"/><circle cx="153" cy="58" r="9" fill="#fff" class="ol"/></g>
      <g class="hat hat-headphones"><path d="M54 96 Q54 28 100 28 Q146 28 146 96" fill="none" stroke="#2a2233" stroke-width="8" stroke-linecap="round"/><path d="M54 96 Q54 28 100 28 Q146 28 146 96" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2.4" stroke-linecap="round" transform="translate(0 -2)"/><ellipse cx="50" cy="100" rx="12" ry="21" fill="#ff5fa2" class="ol"/><ellipse cx="150" cy="100" rx="12" ry="21" fill="#ff5fa2" class="ol"/><ellipse cx="47" cy="100" rx="5" ry="13" fill="#fff" opacity=".35"/><ellipse cx="147" cy="100" rx="5" ry="13" fill="#fff" opacity=".35"/></g>
      <g class="hat hat-shades"><g fill="#ff5fa2" fill-opacity=".6" stroke="#2a2233" stroke-width="4" stroke-linejoin="round"><path d="M70 116 C46 98 46 76 62 78 C66 78 70 82 70 85 C70 82 74 78 78 78 C94 76 94 98 70 116 Z"/><path d="M130 116 C106 98 106 76 122 78 C126 78 130 82 130 85 C130 82 134 78 138 78 C154 76 154 98 130 116 Z"/></g><path d="M92 90 Q100 86 108 90" stroke="#2a2233" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M54 86 L38 82 M146 86 L162 82" stroke="#2a2233" stroke-width="4" stroke-linecap="round"/><path d="M58 88 q4 -5 10 -5" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/></g>
      <g class="hat hat-beanie"><path d="M64 52 Q62 12 100 12 Q138 12 136 52 Z" fill="#5cbcf5" class="ol"/><path d="M64 52 Q62 12 100 12 Q138 12 136 52 Z" fill="${sh}"/><path d="M78 20 L80 48 M92 14 L93 48 M108 14 L107 48 M122 20 L120 48" stroke="#2a2233" stroke-opacity=".18" stroke-width="3"/><rect x="60" y="42" width="80" height="16" rx="7" fill="#3f9fe0" class="ol"/><circle cx="100" cy="10" r="10" fill="#fff" class="ol"/></g>
      <g class="hat hat-halo"><ellipse cx="100" cy="20" rx="34" ry="9" fill="none" stroke="#ffd04d" stroke-width="7"/><ellipse cx="100" cy="20" rx="34" ry="9" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" transform="translate(0 -1.5)"/></g>
      <g class="hat hat-sprout"><path d="M100 34 Q100 18 98 8" stroke="#3f9a45" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M98 12 C76 14 66 -2 72 -12 C88 -12 98 -2 98 12 Z" fill="#6fd36f" class="ol"/><path d="M99 14 C120 14 132 0 126 -10 C110 -10 99 0 99 14 Z" fill="#8be08b" class="ol"/></g>
      <g class="hat hat-glasses"><circle cx="70" cy="96" r="22" fill="#cdeeff" fill-opacity=".22" stroke="#2a2233" stroke-width="4"/><circle cx="130" cy="96" r="22" fill="#cdeeff" fill-opacity=".22" stroke="#2a2233" stroke-width="4"/><path d="M92 94 Q100 87 108 94" stroke="#2a2233" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M48 92 L36 88 M152 92 L164 88" stroke="#2a2233" stroke-width="4" stroke-linecap="round"/><path d="M58 86 q6 -6 14 -6" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/></g>
      <g class="p-shades"><path d="M46 84 H154" stroke="#2a2233" stroke-width="5" stroke-linecap="round"/><path d="M48 84 H93 Q93 114 71 114 Q49 114 48 84Z M107 84 H152 Q151 114 129 114 Q107 114 107 84Z" fill="#2f2a45" class="ol"/><path d="M58 91 l9 0 M117 91 l9 0" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/></g>
    </g>
    <!-- "I have news for you": held up until you open the Log -->
    <g class="prop p-flag"><path d="M22 184 V52" stroke="#2a2233" stroke-width="9" stroke-linecap="round"/><path d="M22 184 V52" stroke="#d9a066" stroke-width="4" stroke-linecap="round"/>
      <g class="flagcloth"><path d="M22 54 Q2 44 -14 53 T-40 52 L-40 90 Q-26 82 -12 90 T22 92 Z" fill="var(--accent)" class="ol"/><rect x="-23" y="61" width="28" height="19" rx="3" fill="#fff" stroke="#2a2233" stroke-width="2.4"/><path d="M-22 63 L-9 73 L4 63" fill="none" stroke="#2a2233" stroke-width="2.4" stroke-linejoin="round"/></g>
    </g>
    <!-- arms are drawn over the head so a raised or waving arm is never hidden behind the face -->
    <g class="arms arms-f">${arm('L')}${arm('R')}</g>

    <!-- floating extras -->
    <g class="prop p-think">
      <circle cx="150" cy="22" r="4" fill="#fff" class="ol" style="stroke-width:2"/><circle cx="162" cy="8" r="6" fill="#fff" class="ol" style="stroke-width:2"/>
      <ellipse cx="180" cy="-12" rx="22" ry="15" fill="#fff" class="ol"/>
      <g class="dots" fill="#2a2233"><circle cx="170" cy="-12" r="3"/><circle cx="180" cy="-12" r="3"/><circle cx="190" cy="-12" r="3"/></g>
    </g>
    <g class="prop p-burnout">
      <g fill="#b9b4c6" stroke="#2a2233" stroke-width="2.4"><path class="puff" d="M70 14 q-10 -2 -7 -11 q3 -8 11 -5 q7 -7 13 1 q8 3 3 11 q-6 7 -20 4Z"/><path class="puff b" d="M102 6 q-9 -2 -6 -10 q3 -7 10 -4 q7 -6 12 1 q7 3 2 10 q-6 6 -18 3Z"/><path class="puff c" d="M126 18 q-8 -2 -5 -9 q3 -6 9 -4 q6 -5 11 1 q6 3 2 9 q-6 6 -17 3Z"/></g>
      <path class="sweat" d="M162 58 q-9 13 0 18 q9 -5 0 -18Z" fill="#7fd0ff" stroke="#2a2233" stroke-width="2.4" stroke-linejoin="round"/>
    </g>
    <g class="prop p-vacation">
      <g class="sun"><path d="M176 -20 V28 M152 4 H200 M159 -13 L193 21 M193 -13 L159 21" stroke="#ffb21e" stroke-width="4" stroke-linecap="round"/></g><circle cx="176" cy="4" r="13" fill="#ffd94d" class="ol"/>
      <path d="M166 192 v-7 q0 -4 4 -4 h12 q4 0 4 4 v7" fill="none" stroke="#2a2233" stroke-width="4"/><rect x="152" y="191" width="48" height="37" rx="6" fill="#ff7a6b" class="ol"/><path d="M163 192 v35 M189 192 v35" stroke="#2a2233" stroke-opacity=".35" stroke-width="4"/><circle cx="176" cy="209" r="6" fill="#ffd94d" stroke="#2a2233" stroke-width="2"/>
      <rect x="27" y="148" width="146" height="50" rx="8" fill="#e9b872" class="ol"/>
      <text class="sign" x="100" y="169">Off to vacation,</text><text class="sign" x="100" y="188">be back soon!</text>
    </g>
    <g class="prop p-fresh"><g stroke="#2a2233" stroke-width="2"><circle cx="66" cy="150" r="7" fill="#ff8fc0"/><circle cx="76" cy="160" r="7" fill="#ffd04d"/><circle cx="88" cy="167" r="7" fill="#fff"/><circle cx="100" cy="169" r="7" fill="#ff8fc0"/><circle cx="112" cy="167" r="7" fill="#7fd8ff"/><circle cx="124" cy="160" r="7" fill="#ffd04d"/><circle cx="134" cy="150" r="7" fill="#ff8fc0"/></g><path class="twinkle " d="M24 27 Q24 40 37 40 Q24 40 24 53 Q24 40 11 40 Q24 40 24 27Z" fill="#ffe45c" stroke="#2a2233" stroke-width="2" stroke-linejoin="round"/><path class="twinkle b" d="M178 9 Q178 24 193 24 Q178 24 178 39 Q178 24 163 24 Q178 24 178 9Z" fill="#ffe45c" stroke="#2a2233" stroke-width="2" stroke-linejoin="round"/><path class="twinkle c" d="M186 110 Q186 120 196 120 Q186 120 186 130 Q186 120 176 120 Q186 120 186 110Z" fill="#ffe45c" stroke="#2a2233" stroke-width="2" stroke-linejoin="round"/><path class="twinkle b" d="M14 118 Q14 128 24 128 Q14 128 14 138 Q14 128 4 128 Q14 128 14 118Z" fill="#ffe45c" stroke="#2a2233" stroke-width="2" stroke-linejoin="round"/></g>
    <g class="prop p-wait">
      <circle cx="166" cy="6" r="17" fill="#fff" class="ol"/>
      <g stroke="#2a2233" stroke-width="2.2" stroke-linecap="round"><path d="M166 -6 v3 M166 15 v-3 M154 6 h3 M178 6 h-3"/></g>
      <path class="cl-min" d="M166 6 V-5" stroke="#2a2233" stroke-width="2.6" stroke-linecap="round"/>
      <path class="cl-hr" d="M166 6 l5 3" stroke="#ff5fa2" stroke-width="3" stroke-linecap="round"/>
      <circle cx="166" cy="6" r="2.4" fill="#2a2233"/>
    </g>
    <g class="prop p-ask"><g class="alert"><circle cx="168" cy="4" r="17" fill="#ffd04d" class="ol"/><text x="168" y="13" text-anchor="middle" font-size="26" font-weight="700" fill="#2a2233">!</text></g></g>
    <g class="prop p-dizzy"><g class="spin" font-size="22" text-anchor="middle" fill="#ffb21e"><text x="62" y="18">★</text><text x="100" y="2">★</text><text x="138" y="18">★</text></g></g>
    <g class="prop p-zzz" font-weight="700" fill="#5b8bd9"><text class="z1" x="150" y="20" font-size="22">z</text><text class="z2" x="166" y="2" font-size="28">Z</text></g>
  </g>
</svg>`;
}

// Show only the face pieces the pal wears. The rules are made from the shop list, so adding an item there is enough.
if (typeof document !== 'undefined' && !document.getElementById('face-css')) {
  const rules = [['eyes', ['e']], ['nose', ['n']], ['mouth', ['m']], ['skin', ['s']], ['hair', ['hb', 'hf']], ['laptop', ['lp']], ['book', ['bk']], ['glass', ['mg']], ['hammer', ['hm']], ['flash', ['fl']]].flatMap(([k, ps]) => ps.flatMap((p) => [`.pet:not([data-${k}]) .${p}-default`, ...FACE[k].map((i) => `.pet[data-${k}="${i.id}"] .${p}-${i.id}`)]));
  const st = document.createElement('style'); st.id = 'face-css'; st.textContent = `.fv { display: none; } ${rules.join(', ')} { display: block; }\n` + FACE.skin.filter((i) => i.fur).map((i) => `.pet[data-skin="${i.id}"] { --fur: ${i.fur} !important; }`).join('\n');
  document.head.append(st);
}
