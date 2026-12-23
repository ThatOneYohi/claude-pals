// The little shop in the bottom right corner. Clicking it opens the shop panel; shopfront.css opens the door and turns the lights on.
const INK = '#23202e';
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

export function setupShopfront(toggle) {
  const b = document.getElementById('shopfront'), shop = document.getElementById('shop');
  b.innerHTML = SHOP;
  b.onclick = toggle;
  // the door stays open for as long as the shop is, however it was opened or closed
  const sync = () => b.setAttribute('aria-expanded', String(!shop.hidden));
  new MutationObserver(sync).observe(shop, { attributes: true, attributeFilter: ['hidden'] }); sync();
}
