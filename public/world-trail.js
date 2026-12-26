// Critter Trail: our own little creatures on a side-scroller path.
import { mirror, B, soft, seed, parse } from './drawing.js';
import { flight } from './plane.js';

const bead = (y = 94, dx = 24, r = 9.5) => [100 - dx, 100 + dx].map((x) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.32}" class="c-eye"/><circle cx="${x - 3}" cy="${y - 5}" r="${r * .38}" fill="#fff"/><circle cx="${x + 3}" cy="${y + 5}" r="${r * .2}" fill="#fff"/>`).join('');
const cheeks = (y = 114, dx = 41) => [100 - dx, 100 + dx].map((x) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="5.5" fill="#ff6f8f" opacity=".5"/>`).join('');
const face = ({ y = 94, dx = 24, r, my = 112, blush = true, grin = '' } = {}) => `${blush ? cheeks(y + 19, dx + 16) : ''}<g class="look"><g class="blink">${bead(y, dx, r)}</g></g>
  <g class="mouth">${grin || `<path d="M91 ${my}Q100 ${my + 10} 109 ${my}" class="c-line"/>`}</g><g class="mouth-open"><path d="M87 ${my - 2}Q100 ${my + 28} 113 ${my - 2}Z" fill="#c93a5e" class="ol"/><ellipse cx="100" cy="${my + 9}" rx="6.5" ry="4" fill="#ff9db0"/></g><path class="mouth-sad" d="M91 ${my + 8}Q100 ${my - 2} 109 ${my + 8}" fill="none" stroke="#2a1b38" stroke-width="4" stroke-linecap="round"/>`;
const paws = (cls = 'c-limb') => [77, 123].map((cx) => `<ellipse cx="${cx}" cy="217" rx="19" ry="11" class="${cls} ol"/>`).join('');
const stub = (cx) => `<path d="M${cx - 11} 154Q${cx} 138 ${cx + 11} 154L${cx + 10} 184Q${cx} 200 ${cx - 10} 184Z" class="c-limb ol"/><path d="M${cx - 4} 156V174" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>`;

const CRITTERS = {
  // a teapot that puffs when it is busy
  teapuff: () => ({
    name: 'Teapuff', arm: stub, feet: paws('c-lo'),
    back: `<path d="M50 176C18 168 22 126 2 112L16 98C44 112 42 134 62 138Z" class="c-body ol"/><path d="M1 113L17 97" class="c-line" style="stroke-width:8"/><path d="M158 92C204 84 204 170 152 172" fill="none" stroke="var(--edge)" stroke-width="21" stroke-linecap="round"/><path d="M158 92C204 84 204 170 152 172" fill="none" stroke="var(--lo)" stroke-width="12.5" stroke-linecap="round"/>
      <g class="steam"><circle cx="8" cy="84" r="9" fill="#fff"/><circle cx="18" cy="76" r="7" fill="#fff"/></g><g class="steam b"><circle cx="4" cy="82" r="7" fill="#fff"/><circle cx="13" cy="72" r="9" fill="#fff"/></g>`,
    body: `<path d="M100 52C152 52 172 92 170 136C168 190 140 214 100 214C60 214 32 190 30 136C28 92 48 52 100 52Z" class="c-body ol"/><path d="M34 158Q48 172 62 158T90 158T118 158T146 158T166 156C160 194 136 211 100 211C64 211 42 194 34 158Z" class="c-lo" opacity=".75"/><path d="M46 104Q52 74 78 64" stroke="#fff" stroke-opacity=".75" stroke-width="9" fill="none" stroke-linecap="round"/>`,
    head: `<path d="M56 62Q62 36 100 36Q138 36 144 62Q100 76 56 62Z" class="c-hi ol"/><circle cx="100" cy="29" r="11" class="c-lo ol"/>${face({ y: 98, dx: 27, my: 116 })}` }),
  // half sock puppet, half crocodile
  sockodile: () => ({
    name: 'Sockodile', arm: stub, feet: '',
    back: mirror(`<path d="M50 84L28 92L48 106L26 118L50 130L30 144L54 156Z" class="c-lo ol"/>`),
    body: `<path d="M46 200V96C46 34 154 34 154 96V200Z" class="c-body ol"/><path d="M48 150H152M48 168H152" stroke="var(--hi)" stroke-width="8" opacity=".85"/><path d="M38 192Q38 186 46 186H154Q162 186 162 192V216Q162 224 154 224H46Q38 224 38 216Z" class="c-hi ol"/><path d="M58 192V218M76 192V218M94 192V218M112 192V218M130 192V218M146 192V218" class="c-line" style="stroke-width:3" opacity=".45"/>`,
    head: `<path d="M64 54Q66 38 82 44Q90 26 104 40Q118 28 124 46Q138 42 138 58" class="c-lo ol"/>${mirror(`<circle cx="73" cy="78" r="21" class="c-hi ol"/>`)}
      <g class="look"><g class="blink">${bead(80, 27, 9)}</g></g><path d="M40 114C40 94 68 92 100 98C132 92 160 94 160 114C160 142 132 148 100 148C68 148 40 142 40 114Z" class="c-hi ol"/><path d="M86 108h.1M114 108h.1" class="c-line" style="stroke-width:8"/>
      <g class="mouth"><path d="M52 122Q100 140 148 122" class="c-line"/><path d="M64 127l5 10 7-7zM124 130l7 7 5-10z" fill="#fff" class="ol" style="stroke-width:3"/></g><g class="mouth-open"><path d="M56 118Q100 128 144 118Q134 146 100 146Q66 146 56 118Z" fill="#c93a5e" class="ol"/><path d="M64 121l6 9 7-7zM123 123l7 7 6-9z" fill="#fff"/></g><path class="mouth-sad" d="M62 134Q100 114 138 134" fill="none" stroke="#2a1b38" stroke-width="4" stroke-linecap="round"/>` }),
  // a small raincloud in rubber boots: rain while it works, a rainbow when it is done
  nimbert: () => {
    const puffs = [[52, 122, 34], [148, 122, 34], [66, 78, 36], [134, 78, 36], [100, 64, 38], [100, 124, 50]];
    return { name: 'Nimbert', arm: stub,
      back: `<g class="bow" fill="none" stroke-width="9">${['#ff6b6b', '#ffb84d', '#ffe66d', '#6fd98a', '#5cb8ff'].map((c, i) => `<path d="M${-12 + i * 9} 150A${112 - i * 9} ${112 - i * 9} 0 0 1 ${212 - i * 9} 150" stroke="${c}"/>`).join('')}</g>`,
      feet: `<g class="rain" fill="none" stroke="#3f9fe8" stroke-width="5" stroke-linecap="round"><path d="M44 172v10"/><path d="M62 184v10"/><path d="M100 180v10"/><path d="M140 186v10"/><path d="M158 172v10"/></g>` + [77, 123].map((cx, i) => `<rect x="${cx - 7}" y="166" width="14" height="30" class="c-limb ol"/><path d="M${cx - 13} 188H${cx + 13}V206Q${cx + (i ? 28 : 13)} 206 ${cx + (i ? 28 : 14)} 224H${cx - (i ? 14 : 28)}Q${cx - (i ? 13 : 28)} 206 ${cx - 13} 206Z" class="dress ol"/><path d="M${cx - 8} 194h16" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/>`).join(''),
      body: puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" class="ol" style="stroke-width:9"/>`).join('') + puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" class="c-body"/>`).join('') + `<path d="M34 142Q58 160 80 154Q100 172 122 154Q146 160 168 140" stroke="var(--lo)" stroke-width="9" fill="none" stroke-linecap="round" opacity=".5"/><path d="M48 68Q54 56 66 54M82 42Q92 34 104 36" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>`,
      head: face({ y: 96, dx: 27, my: 114 }) };
  },
  // a hedgehog that rolled up in a pinecone and stayed
  conklin: (u) => {
    const egg = 'M100 24C150 44 172 104 168 152C164 196 134 214 100 214C66 214 36 196 32 152C28 104 50 44 100 24Z', scales = [];
    for (let r = 0; r < 9; r++) for (let i = -1; i < 7; i++) { const x = i * 32 + (r % 2 ? 16 : 0), y = 198 - r * 21; scales.push(`<path d="M${x} ${y}V${y + 8}Q${x + 2} ${y + 25} ${x + 16} ${y + 31}Q${x + 30} ${y + 25} ${x + 32} ${y + 8}V${y}Z" class="${(r + i) % 3 ? 'c-body' : 'c-hi'}" stroke="var(--edge)" stroke-width="3.4"/>`); }
    return { name: 'Conklin', arm: stub, feet: paws(), back: '',
      body: `<clipPath id="egg${u}"><path d="${egg}"/></clipPath><path d="${egg}" class="c-lo ol"/><g clip-path="url(#egg${u})">${scales.join('')}</g><path d="${egg}" fill="none" class="ol"/>`,
      head: `<path d="M100 26Q98 10 106 2" class="c-line" style="stroke-width:8"/><path d="M106 10C118 -8 138 -8 148 2C138 18 120 20 106 10Z" fill="#6fbf5a" class="ol"/>${mirror(`<circle cx="60" cy="68" r="13" class="c-limb ol"/><circle cx="61" cy="70" r="6" fill="#ff9d8a"/>`)}
        <path d="M100 70C134 58 154 78 150 104C146 134 122 142 100 142C78 142 54 134 50 104C46 78 66 58 100 70Z" class="c-limb ol"/>${face({ y: 96, dx: 23, my: 121, blush: true })}<ellipse cx="100" cy="110" rx="9" ry="6.5" class="c-eye"/><circle cx="97" cy="108" r="2.2" fill="#fff"/>` };
  },
  // a jar that kept the summer evening
  glimjar: () => ({
    name: 'Glimjar', arm: stub, feet: paws(),
    back: `<circle class="glow" cx="100" cy="128" r="98" fill="#fff3a0" opacity=".5" style="filter:blur(16px)"/>`,
    body: `<path d="M58 62H142Q168 76 168 104V184Q168 214 138 214H62Q32 214 32 184V104Q32 76 58 62Z" fill="#eafcff" fill-opacity=".9" class="ol"/><path d="M36 154Q58 142 80 154T124 154T164 154V184Q164 210 138 210H62Q36 210 36 184Z" class="dress" opacity=".85"/><path d="M36 154Q58 142 80 154T124 154T164 154" fill="none" stroke="#fff" stroke-width="4"/>
      <circle class="fly" cx="52" cy="124" r="6"/><circle class="fly b" cx="146" cy="82" r="6"/><circle class="fly c" cx="146" cy="136" r="5"/><path d="M46 102V136" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`,
    head: `<path d="M46 66L54 34Q100 24 146 34L154 66Q145 74 136 66Q127 74 118 66Q109 74 100 66Q91 74 82 66Q73 74 64 66Q55 74 46 66Z" class="dress ol"/><path d="M52 50Q100 62 148 50" fill="none" stroke="#fff" stroke-width="6"/><path d="M72 40h.1M100 38h.1M128 40h.1" stroke="#fff" stroke-width="7" stroke-linecap="round"/>${face({ y: 98, dx: 25, my: 116 })}` }),
  // a very soft moth
  boomoth: () => ({
    name: 'Boomoth', arm: stub, feet: paws(),
    back: [['L', ''], ['R', 'translate(200 0) scale(-1 1)']].map(([s, t]) => `<g class="wing${s}"><g transform="${t}"><path d="M80 158C34 158 14 184 24 206C44 222 78 200 88 176Z" class="dress ol"/><path d="M86 160C40 172 -6 146 -8 94C-8 66 22 62 46 82C66 98 82 124 86 160Z" class="dress ol"/><circle cx="24" cy="106" r="16" fill="#fff" class="ol"/><circle cx="24" cy="106" r="7" class="c-edge"/><path d="M40 194h.1" stroke="#fff" stroke-width="13" stroke-linecap="round"/></g></g>`).join(''),
    body: `<path d="M100 126C136 126 146 156 142 180C138 206 120 216 100 216C80 216 62 206 58 180C54 156 64 126 100 126Z" class="c-body ol"/><path d="M70 182Q100 196 130 182M74 198Q100 210 126 198" stroke="var(--dress)" stroke-width="7" fill="none" stroke-linecap="round" opacity=".7"/>`,
    head: `${mirror(`<path d="M80 50Q66 22 40 8" class="c-line" style="stroke-width:5"/><path d="M42 8l-10 8M50 13l-9 11M59 20l-10 11M67 29l-11 9" class="c-line"/>`)}
      <path d="M48 128Q50 148 64 142Q70 158 84 148Q100 164 116 148Q130 158 136 142Q150 148 152 128Z" fill="#fff" class="ol"/><path d="M100 42L110 34L114 44C144 48 158 70 156 94C156 124 132 138 100 138C68 138 44 124 44 94C42 70 56 48 86 44L90 34Z" class="c-body ol"/>${face({ y: 94, dx: 27, r: 12.5, my: 116 })}` }),
};
const KINDS_C = Object.keys(CRITTERS);

const door = (c) => `<path d="M28 81V59a10 10 0 0 1 20 0V81Z" fill="${c}" stroke="${B}" stroke-width="3"/><circle cx="43.5" cy="70" r="2" fill="#ffd95e" stroke="${B}" stroke-width="1"/>`;
const C_HOUSE = {   // each critter sleeps in something that suits it
  teapuff: `<path d="M88 40C108 38 106 72 82 68" fill="none" stroke="${B}" stroke-width="12"/><path d="M88 40C108 38 106 72 82 68" fill="none" stroke="#fff3e0" stroke-width="6"/><path d="M8 28H92Q92 82 68 82H32Q8 82 8 28Z" fill="#fff3e0" stroke="${B}" stroke-width="3"/><ellipse cx="50" cy="28" rx="42" ry="9" fill="#b9683a" stroke="${B}" stroke-width="3"/><path d="M12 45Q50 57 88 45" class="dress" fill="none" style="fill:none;stroke:var(--dress)" stroke-width="5" opacity=".0"/><path d="M16 40h.1M24 46h.1M88 38h.1" stroke="var(--dress)" stroke-width="6" stroke-linecap="round"/><path d="M34 18q-6-7 0-13M50 16q-6-7 0-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>${door('var(--dress)')}`,
  sockodile: `<path d="M22 6H84V44Q84 50 90 56Q98 64 96 82H10Q8 62 20 54Q24 50 22 40Z" class="dress" stroke="${B}" stroke-width="3" stroke-linejoin="round"/><path d="M18 3H88V18H18Z" fill="#fff3e0" stroke="${B}" stroke-width="3" stroke-linejoin="round"/><path d="M30 4v13M42 4v13M54 4v13M66 4v13M77 4v13" stroke="${B}" stroke-width="2" opacity=".35"/><path d="M8 76H98V84H8Z" fill="#fff3e0" stroke="${B}" stroke-width="3"/><path d="M28 28h20M28 38h20" stroke="#fff" stroke-width="4" stroke-linecap="round"/>${door('#fff3e0')}`,
  nimbert: `<path d="M50 34V10" stroke="${B}" stroke-width="5"/><rect x="16" y="34" width="68" height="48" rx="7" fill="#eaf6ff" stroke="${B}" stroke-width="3"/><path d="M1 40C4 8 34 6 50 6C66 6 96 8 99 40Q91 32 83 40Q74 31 66 40Q58 31 50 40Q42 31 34 40Q26 31 17 40Q9 32 1 40Z" class="dress" stroke="${B}" stroke-width="3" stroke-linejoin="round"/><path d="M50 7Q36 18 34 38M50 7Q64 18 66 38" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.5"/><circle cx="50" cy="5" r="4" fill="#ffd95e" stroke="${B}" stroke-width="2.5"/>${door('var(--dress)')}`,
  conklin: `<path d="M16 34H84L88 72L98 82H2L12 72Z" fill="#b98554" stroke="${B}" stroke-width="3" stroke-linejoin="round"/><path d="M20 50q3 12-2 24M88 66q-4-6-3-14" stroke="#8c5f38" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M2 38Q8 8 50 5Q92 8 98 38Q50 48 2 38Z" class="dress" stroke="${B}" stroke-width="3"/><path d="M10 28Q30 34 50 28T92 28M22 17Q36 22 50 17T80 17" fill="none" stroke="${B}" stroke-width="2.4" opacity=".45"/><path d="M50 6Q50-4 58-8" stroke="${B}" stroke-width="5" fill="none" stroke-linecap="round"/>${door('#f7dcb4')}`,
  glimjar: `<path d="M36 10a14 12 0 0 1 28 0" fill="none" stroke="${B}" stroke-width="4"/><path d="M12 32L26 10H74L88 32Z" class="dress" stroke="${B}" stroke-width="3" stroke-linejoin="round"/><rect x="16" y="32" width="68" height="44" rx="4" fill="#fdf0a8" stroke="${B}" stroke-width="3"/><path d="M22 36V72" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M8 74H92V83H8Z" class="dress" stroke="${B}" stroke-width="3" stroke-linejoin="round"/>${door('var(--dress)')}`,
  boomoth: `<path d="M50 2C84 2 94 34 90 56Q86 82 50 82Q14 82 10 56C6 34 16 2 50 2Z" fill="#fff3dc" stroke="${B}" stroke-width="3"/><path d="M16 26Q50 12 84 26M11 40Q50 26 90 38M86 66Q70 70 56 70M12 54Q20 50 28 49" fill="none" stroke="var(--dress)" stroke-width="5" stroke-linecap="round"/><path d="M50 2Q46-8 52-14" stroke="${B}" stroke-width="4" fill="none" stroke-linecap="round"/>${door('var(--dress)')}`,
};
const word = (t, x, y, size, fill) => `<text x="${x}" y="${y}" text-anchor="middle" stroke="none" style="font:${size};fill:${fill}">${t}</text>`;
const C_SHOP = `<svg viewBox="0 0 200 224" aria-hidden="true"><ellipse cx="100" cy="214" rx="96" ry="8" fill="rgba(30,60,20,.25)"/>
  <g class="sf-dim" stroke="${B}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M100 82C164 78 194 114 190 158C188 194 172 212 146 212H54C28 212 12 194 10 158C6 114 36 78 100 82Z" fill="#ffb347"/><path d="M58 90Q26 130 44 210M100 84V130M142 90Q174 130 156 210" fill="none" stroke="#e08a2a" stroke-width="5"/>
    <path d="M100 86Q92 58 108 42" fill="none" stroke-width="15"/><path d="M100 86Q92 58 108 42" fill="none" stroke="#7a9a3c" stroke-width="8.5"/></g>
  <circle cx="66" cy="160" r="30" fill="#7fb9cf"/><circle class="sf-lit" cx="66" cy="160" r="30" fill="#ffe99a"/>
  <g stroke="${B}" stroke-width="2.2" stroke-linejoin="round"><g class="sf-item"><path d="M42 178h16M45 178v-14q5-6 10 0v14Z" fill="#12939a"/></g><g class="sf-item b"><path d="M60 178l7-24 8 24Z" fill="#ff8fa0"/><circle cx="67" cy="152" r="3.5" fill="#fff"/></g><g class="sf-item c"><path d="M78 178q-3-12 6-16q8 5 5 16Z" fill="#8a5a3c"/><path d="M76 165q8-9 16 0Z" fill="#5fbf5a"/></g></g>
  <circle cx="66" cy="160" r="30" fill="none" stroke="${B}" stroke-width="4"/><path d="M34 182H98V190H34Z" fill="#b98554" stroke="${B}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M116 210V152a23 20 0 0 1 46 0V210Z" fill="#4c3528"/><path class="sf-lit" d="M116 210V152a23 20 0 0 1 46 0V210Z" fill="#ffd873"/>
  <clipPath id="cdoor"><path d="M116 210V152a23 20 0 0 1 46 0V210Z"/></clipPath><g clip-path="url(#cdoor)"><g class="sf-keeper" stroke="${B}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path class="sf-paw" d="M152 196q9-4 7-14" fill="none" stroke-width="7"/><path d="M122 214V178Q122 156 141 156Q160 156 160 178V214Z" fill="#a5e08a"/><path d="M141 156q-2-9 5-12" fill="none"/><path d="M134 175v5M148 175v5" stroke-width="5"/><path d="M137 185q4 5 8 0" fill="none"/><circle cx="129" cy="186" r="3" fill="#ff8fa0" stroke="none"/><circle cx="153" cy="186" r="3" fill="#ff8fa0" stroke="none"/></g></g>
  <path d="M116 210V152a23 20 0 0 1 46 0V210Z" fill="none" stroke="${B}" stroke-width="3.4"/>
  <g class="sf-dim"><g class="sf-door" stroke="${B}" stroke-width="3" stroke-linejoin="round"><path d="M116 210V152a23 20 0 0 1 46 0V210Z" fill="#b98554"/><path d="M131 135V210M147 135V210" stroke="#8c5f38" stroke-width="2.5"/><circle cx="154" cy="182" r="3.4" fill="#ffd95e"/></g></g><path class="sf-spill" d="M116 211H162L182 224H92Z" fill="#ffe28a"/>
  <g class="sf-dim" stroke="${B}" stroke-width="3.4" stroke-linejoin="round"><path d="M6 116Q14 66 100 66Q186 66 194 116Q182 126 170 114Q158 128 146 114Q134 128 122 114Q111 128 100 114Q89 128 78 114Q66 128 54 114Q42 128 30 114Q18 126 6 116Z" fill="#5fbf5a"/><path d="M100 68V112M100 82Q70 84 46 108M100 82Q130 84 154 108" fill="none" stroke="#3f8f49" stroke-width="3"/></g>
  <path d="M18 124Q100 148 182 124" fill="none" stroke="${B}" stroke-width="1.8"/>${[[28, 127], [64, 135], [100, 137], [136, 135], [172, 127]].map(([x, y], i) => `<circle class="sf-bulb" style="--i:${i % 3}" cx="${x}" cy="${y}" r="4.6"/>`).join('')}
  <g class="sf-sign" stroke="${B}" stroke-width="3.4" stroke-linejoin="round"><path d="M40 24L148 18L154 60L46 66Z" fill="#d9a066"/><path d="M52 34L70 33M126 52L144 51" stroke="#a87450" stroke-width="3" stroke-linecap="round"/>${word('Shop', 97, 52, '700 28px var(--font)', '#4c3528')}<path d="M136 20C140 2 160-2 170 6C164 22 150 26 136 20Z" fill="#9be36f"/></g></svg>`;
const C_HAND = `<svg viewBox="0 0 200 178" aria-hidden="true">
  <g class="mg-case" stroke="${B}" stroke-width="4" stroke-linejoin="round"><path d="M12 38Q12 74 38 78Q64 74 64 38Z" fill="#c98a4f"/><path d="M4 40Q6 16 38 14Q70 16 72 40Q38 50 4 40Z" fill="#8a5a3c"/><path d="M38 14V4" stroke-linecap="round"/><path d="M20 24l10 8M34 20l12 12M52 22l8 8" stroke-width="2.4" opacity=".5"/></g>
  <g class="mg-arm sf-dim" stroke="${B}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(-24 70 100)">
    <path d="M-50 70H48V124H-50Z" fill="#8a5fb0"/><path d="M-20 72V122M4 72V122M28 72V122" stroke="#fff" stroke-opacity=".35" stroke-width="6"/>
    <path d="M100 68H168Q184 68 184 80Q184 92 168 92H100Z" fill="#c9a3e8"/><path d="M170 72Q188 72 194 80Q186 88 172 87Z" fill="#fffbe8"/>
    <path d="M58 72Q74 60 98 64Q118 66 120 82V112Q120 128 102 128H78Q58 128 58 112Z" fill="#c9a3e8"/><path d="M64 74Q66 48 84 46Q98 48 92 60Q90 68 82 70Q90 76 88 84" fill="#c9a3e8"/>
    <rect x="86" y="88" width="42" height="15" rx="7.5" fill="#c9a3e8"/><rect x="84" y="102" width="40" height="14" rx="7" fill="#c9a3e8"/><rect x="82" y="115" width="34" height="13" rx="6.5" fill="#c9a3e8"/>
    <path d="M38 62Q50 54 62 66Q70 78 60 86Q72 94 64 106Q70 118 58 126Q46 138 38 128Z" fill="#7ccf68"/><path d="M44 72q8 2 12 8M44 98h14M44 120q8-2 10-6" stroke="#3f8f49" stroke-width="2.6" fill="none"/>
  </g></g>
  <g class="mg-sign" stroke="${B}" stroke-width="3.4" stroke-linejoin="round"><path d="M16 142L158 137L162 171L20 176Z" fill="#d9a066"/>${word('Manager', 89, 165, '700 25px var(--font)', '#4c3528')}</g></svg>`;

const sign = (dir) => `<ellipse cx="100" cy="230" rx="54" ry="8" fill="#000" opacity=".16"/><path d="M90 60Q88 150 86 229H112Q108 140 110 60Z" fill="#94643a" stroke="${B}" stroke-width="4" stroke-linejoin="round"/><path d="M99 176Q97 200 98 222" stroke="${B}" stroke-width="3" opacity=".4" fill="none"/>
    <g ${dir < 0 ? 'transform="translate(200 0) scale(-1 1)"' : ''}><path d="M8 72Q6 64 14 64L166 60L196 108L168 156L16 158Q6 158 9 148L16 128L6 112L14 94Z" fill="#dca66c" stroke="${B}" stroke-width="4" stroke-linejoin="round"/><path d="M22 76L60 75M136 144L160 143M24 146L44 146" stroke="#b9824f" stroke-width="4" stroke-linecap="round"/></g>
    <path d="M100 60Q84 40 100 26Q122 34 104 60Z" fill="#5cbf79" stroke="${B}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M141 230Q144 214 140 208H160Q156 216 159 230Z" fill="#fff3d9" stroke="${B}" stroke-width="3.5"/><path d="M126 210Q128 186 150 186Q172 186 174 210Q150 218 126 210Z" fill="#ff7a6b" stroke="${B}" stroke-width="3.5"/><circle cx="141" cy="200" r="4" fill="#fff"/><circle cx="158" cy="197" r="5" fill="#fff"/><path d="M52 230Q50 218 42 212M54 230Q56 214 64 210" fill="none" stroke="var(--t-grass)" stroke-width="5" stroke-linecap="round"/>`;
const place = (w, h) => { const n = Math.max(3, Math.round(w / 70)), y = h - 78; return `<path d="M14 ${y}Q${w / 2} ${y - 16} ${w - 14} ${y}Q${w / 2} ${y + 26} 14 ${y}Z" fill="var(--g)" opacity=".3"/><g stroke="${B}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${[14, w - 14].map((x, i) => `<path d="M${x - 6} ${y + 6}Q${x + (i ? 4 : -4)} ${y / 2} ${x - 5} 10H${x + 6}Q${x + (i ? 11 : 5)} ${y / 2} ${x + 7} ${y + 6}Z" fill="#94643a"/>`).join('')}
      <path d="M14 14Q${w / 2} 70 ${w - 14} 14" fill="none" stroke-width="8"/><path d="M14 14Q${w / 2} 70 ${w - 14} 14" fill="none" stroke="#5cbf79" stroke-width="3"/>
      ${Array.from({ length: n }, (_, i) => { const t = (i + .5) / n, x = 14 + (w - 28) * t, yy = 14 + 112 * t * (1 - t); return `<g class="lamp8" style="--i:${i}"><path d="M${x} ${yy}v12"/><path d="M${x - 10} ${yy + 12}h20l4 9l-5 14h-18l-5-14Z" fill="var(--g)"/><path d="M${x - 5} ${yy + 20}v8M${x + 5} ${yy + 20}v8" stroke="#fff" stroke-width="3"/></g>`; }).join('')}
      ${[14, w - 14].map((x) => `<path d="M${x} 16Q${x - 24} 8 ${x - 20} -8Q${x - 2} -10 ${x} 8Q${x + 2} -14 ${x + 20} -8Q${x + 24} 8 ${x} 16Z" fill="#7ccf68"/>`).join('')}</g>`; };
const SHELL = soft('<path d="M52 50Q50 6 100 4Q150 6 148 50L133 38L118 53L100 38L82 53L67 38Z" fill="#fff6dc"/><circle cx="80" cy="22" r="6" fill="#8fd3f5" stroke="none"/><circle cx="116" cy="26" r="8" fill="#ffb3cf" stroke="none"/><circle cx="101" cy="12" r="4" fill="#a4e6b0" stroke="none"/>');

const SOILS = {};   // each theme's ground: soil, stones, pebbles, shade, grass, its light edge, blades
function islands(el) { const isle = (x, y, k, cls) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="isle ${cls}"><path d="M-104 4Q-70 40 -44 74Q-20 116 4 124Q24 96 46 66Q84 36 104 4Z" fill="var(--t-rock)"/><path d="M-60 30Q-30 70 0 112Q-6 60 10 20Z" fill="var(--t-rock2)"/><path d="M-112 0Q-112 -16 -92 -16H92Q112 -16 112 0Q108 16 94 8Q84 26 68 10Q52 28 36 10Q20 24 4 10Q-12 30 -30 10Q-46 24 -60 10Q-78 26 -90 10Q-108 16 -112 0Z" fill="var(--t-grass)"/><rect x="24" y="-62" width="10" height="48" fill="#8f6240"/><circle cx="29" cy="-76" r="32" fill="var(--t-leaf)"/><circle cx="19" cy="-86" r="11" fill="var(--t-leaf2)"/><ellipse cx="-44" cy="-22" rx="22" ry="12" fill="var(--t-leaf)"/></g></g>`;
  const tree = (x, h, r, c, d) => `<path d="M${x - 9} 640L${x - 6} ${640 - h}H${x + 6}L${x + 9} 640Z" fill="#8f6a52"/><circle cx="${x}" cy="${640 - h - r * .5}" r="${r}" fill="${c}"/><circle cx="${x - r * .8}" cy="${640 - h}" r="${r * .7}" fill="${c}"/><circle cx="${x + r * .8}" cy="${640 - h}" r="${r * .7}" fill="${c}"/><circle cx="${x - r * .3}" cy="${640 - h - r * .8}" r="${r * .32}" fill="${d}"/>`;
  el.innerHTML = `<div class="cloud c1"></div><div class="cloud c2"></div>
    <svg class="layer move" data-d="5" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice"><path d="M0 640V470H70L100 400H210L240 456H330L352 520H520L560 430H600L620 380H740L768 440H830L860 540H1010L1050 450H1100L1120 392H1270L1290 470H1400L1430 430H1600V900H0Z" fill="var(--t-far)"/><path d="M100 400H210L216 414H96ZM620 380H740L746 394H614ZM1120 392H1270L1275 406H1115Z" fill="var(--t-far2)"/></svg>
    <svg class="layer move" data-d="12" data-set="isles" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">${isle(330, 290, .9, '')}${isle(1290, 236, 1.1, 'b')}${isle(860, 200, .55, '')}</svg>
    <svg class="layer move" data-d="22" data-set="trees" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice"><path d="M0 560Q160 480 340 556T720 540T1100 560T1600 520V900H0Z" fill="var(--t-hill)"/>${tree(90, 150, 58, 'var(--t-leaf)', 'var(--t-leaf2)')}${tree(520, 110, 44, 'var(--t-leafb)', 'var(--t-leaf2)')}${tree(1010, 130, 50, 'var(--t-leaf)', 'var(--t-leaf2)')}${tree(1480, 170, 62, 'var(--t-leafb)', 'var(--t-leaf2)')}</svg><div class="floor"></div>`;
  const uri = (w, h, s) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${s}</svg>`)}")`;
  const root = document.documentElement.style, frills = (y) => `M0 24H240V${y}Q225 ${y + 24} 210 ${y + 2}Q196 ${y + 20} 180 ${y + 2}Q164 ${y + 28} 146 ${y + 2}Q132 ${y + 18} 118 ${y + 2}Q100 ${y + 26} 84 ${y + 2}Q70 ${y + 18} 54 ${y + 2}Q38 ${y + 26} 22 ${y + 2}Q10 ${y + 16} 0 ${y}Z`;
  // soil, stones, pebbles, shade, grass, light edge, blades
  for (const [name, a, b, c, d, e, f, g] of [['morning', '#c08a5e', '#a87450', '#d9a877', '#8a5a3c', '#5fbf5a', '#9be36f', '#5fbf5a'], ['blossom', '#a9748a', '#935f78', '#d3a3b4', '#7d4a66', '#e98fb4', '#ffc4da', '#e98fb4'], ['snow', '#8ea3c6', '#788db3', '#b9c9e2', '#6a80aa', '#e6f2ff', '#ffffff', '#c3d9f2'], ['cave', '#26355f', '#1c284c', '#4fe3e6', '#141d3c', '#2f8f9c', '#5fe0d8', '#4fe3e6']]) {
    root.setProperty(`--ground-${name}`, uri(240, 324, `<rect y="30" width="240" height="294" fill="${a}"/><g fill="${b}"><rect x="24" y="96" width="46" height="26" rx="11"/><rect x="146" y="132" width="60" height="28" rx="12"/><rect x="66" y="190" width="54" height="28" rx="12"/><rect x="176" y="236" width="40" height="24" rx="10"/></g><g fill="${c}"><circle cx="112" cy="104" r="6"/><circle cx="36" cy="162" r="5"/><circle cx="210" cy="92" r="5"/></g><path d="${frills(52)}" fill="${d}"/><path d="${frills(44)}" fill="${e}"/><path d="M0 22H240V34H0Z" fill="${f}"/><g stroke="${g}" stroke-width="5" stroke-linecap="round" fill="none"><path d="M40 24Q38 12 32 6M42 24Q44 12 50 8M170 24Q168 14 162 10M172 24Q174 12 178 6"/></g>`));
    SOILS[name] = { a, b, c, d, e, f, g };
  }
}
// the other themes: snow and a crystal cave. Petals and flakes are the same pieces, falling
function others(el) { const r = seed(91), LY = (d, g) => `<svg class="layer move" data-d="${d}" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">${g}</svg>`;
  const pine = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-8" y="-30" width="16" height="34" fill="#7a5a50"/>${[[62, -24, 62], [50, -66, 58], [36, -106, 52]].map(([w, b, h]) => `<path d="M0 ${b - h}L${w} ${b}Q0 ${b + 14} ${-w} ${b}Z" fill="#3f8f8a"/><path d="M0 ${b - h}L${w * .56} ${b - h * .44}Q${w * .34} ${b - h * .3} ${w * .2} ${b - h * .44}Q0 ${b - h * .22} ${-w * .2} ${b - h * .44}Q${-w * .34} ${b - h * .3} ${-w * .56} ${b - h * .44}Z" fill="#fff"/>`).join('')}</g>`;
  const crystal = (x, y, k, a, b, t = 0) => `<g transform="translate(${x} ${y}) rotate(${t}) scale(${k})"><circle cx="0" cy="-70" r="120" fill="${a}" opacity=".12"/><path d="M-26 0L-34-96L-8-150L22-100L28 0Z" fill="${a}"/><path d="M-26 0L-34-96L-8-150L-6-90L-2 0Z" fill="${b}"/><path d="M-8-150L-6-90L22-100Z" fill="#fff" opacity=".65"/><path d="M26 0L30-56L50-80L66-52L56 0Z" fill="${b}"/><path d="M-26 0L-52-40L-70-30L-54 0Z" fill="${a}"/><path d="M50-80L48-46L66-52Z" fill="#fff" opacity=".5"/></g>`;
  let roof = 'M-10-900V60'; for (let x = 0; x < 1640; x += 56) roof += `L${x + 10} ${(70 + r() * 60).toFixed(0)}L${x + 28} ${(130 + r() * 170).toFixed(0)}L${x + 44} ${(70 + r() * 50).toFixed(0)}`; roof += 'L1700 60V-900Z';
  el.querySelector('.floor').insertAdjacentHTML('beforebegin', `<div class="only snow">${LY(20, '<path d="M0 566Q200 500 460 560T900 540T1300 560T1600 530V900H0Z" fill="#eaf5ff"/>' + pine(120, 610, 1.25) + pine(410, 596, .85) + pine(560, 610, 1.1) + pine(880, 596, .8) + pine(1090, 610, 1.2) + pine(1340, 600, .9) + pine(1510, 612, 1.35))}</div>
    <div class="only cave">${LY(6, '<path d="M0 900V420Q120 330 240 440T520 470T800 400T1100 480T1380 410T1600 460V900Z" fill="#1f3a66"/>' + crystal(300, 470, 1.1, '#2f7fa8', '#245f8c', -8) + crystal(820, 440, 1.3, '#6b4fb0', '#523a92', 6) + crystal(1330, 460, 1.1, '#2f7fa8', '#245f8c', 4))}${LY(12, `<path d="${roof}" fill="#142347"/>`)}${LY(20, crystal(110, 610, 1.35, '#4fe3e6', '#23a5c9', -7) + crystal(500, 610, 1.2, '#c68bff', '#8d55dc', 5) + crystal(985, 610, 1.45, '#ff8fd0', '#cf55a6', -4) + crystal(1330, 610, 1, '#8dffb8', '#3fc489', 6) + crystal(1530, 612, 1.5, '#4fe3e6', '#23a5c9', 8))}${Array.from({ length: 24 }, (_, i) => `<i class="spore" style="left:${(r() * 100).toFixed(1)}%;bottom:${(200 + r() * 260).toFixed(0)}px;--s:${(2 + r() * 4).toFixed(1)}px;--c:${['#4fe3e6', '#c68bff', '#ff8fd0', '#8dffb8'][i % 4]};--t:${(7 + r() * 9).toFixed(1)}s;--d:-${(r() * 14).toFixed(1)}s;--x:${((r() - .5) * 70).toFixed(0)}px"></i>`).join('')}</div>`);
  // petals in spring, flakes in winter: the same pieces, falling
  el.insertAdjacentHTML('beforeend', `<div class="falling">${Array.from({ length: 34 }, () => `<i style="left:${(r() * 106).toFixed(1)}%;--t:${(8 + r() * 9).toFixed(1)}s;--d:-${(r() * 17).toFixed(1)}s;--x:${(-60 - r() * 160).toFixed(0)}px;--s:${(6 + r() * 7).toFixed(1)}px"></i>`).join('')}</div>`);
}

// On the Trail every third pal stands on a little hill. It is part of the ground (it lives in .floor), so soil, grass and night always match. (z: on a low screen the pals are smaller)
function layout(scene) {
  const floor = document.querySelector('.trailw .floor'), yard = document.getElementById('yard'), c = SOILS[scene] || SOILS.morning;
  const on = [...yard.querySelectorAll(':scope > .pet-wrap:not(.homed, .leaving)')]; on.forEach((w, i) => w.classList.toggle('onhill', i % 3 === 1)); floor.replaceChildren();
  const box = yard.getBoundingClientRect(), z = box.width / yard.offsetWidth || 1, y0 = box.top, x0 = box.left - yard.scrollLeft * z, top = floor.getBoundingClientRect().top;
  on.forEach((wrap, i) => { if (i % 3 !== 1) return; const pet = wrap.querySelector(':scope > .pet');
    const w = Math.round(wrap.offsetWidth * z) + 84, x = Math.round(x0 + wrap.offsetLeft * z - 42), up = Math.round(top + 22 - (y0 + (wrap.offsetTop + pet.offsetTop + pet.offsetHeight - 16) * z)), g = up + 10, t = 10;   // t: the top of the hill, g: the ground line
    const side = (k) => `M0 ${g + k}C26 ${g + k} 30 ${t + k} 62 ${t + k}H${w - 62}C${w - 30} ${t + k} ${w - 26} ${g + k} ${w} ${g + k}`, n = Math.round((w - 60) / 34), s = (w - 60) / n, frill = (k, q) => { let o = `L${w} ${g + k}Q${w - 8} ${g + k + 20} ${w - 22} ${g + k + 8}Q${w - 26} ${g + k - 10} ${w - 30} ${t + k + 10}`; for (let j = n; j > 0; j--) o += `Q${30 + s * (j - .5)} ${t + k + (j % 2 ? 26 : 18) + q} ${30 + s * (j - 1)} ${t + k + 4}`; return `${o}Q26 ${g + k - 10} 22 ${g + k + 8}Q8 ${g + k + 20} 0 ${g + k}Z`; };
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), low = g + 74; el.setAttribute('class', 'mound'); el.setAttribute('width', w); el.setAttribute('height', low); el.style.cssText = `left:${x}px;top:${22 - g}px`;
    el.append(...parse(`<path d="M20 ${low}V${g + 14}C32 ${g - 6} 34 ${t + 8} 62 ${t + 8}H${w - 62}C${w - 34} ${t + 8} ${w - 32} ${g - 6} ${w - 20} ${g + 14}V${low}Z" fill="${c.a}"/>
      <g fill="${c.b}"><rect x="56" y="${t + 56}" width="42" height="24" rx="10"/><rect x="${w - 112}" y="${t + 74}" width="50" height="26" rx="11"/><rect x="${w * .42}" y="${g + 42}" width="44" height="24" rx="10"/></g><g fill="${c.c}"><circle cx="${w * .62}" cy="${t + 52}" r="5"/><circle cx="${w * .3}" cy="${g + 34}" r="5"/></g>
      <path d="${side(8)}${frill(24, 4)}" fill="${c.d}"/><path d="${side(0)}${frill(18, 0)}" fill="${c.e}"/><path d="${side(6)}" fill="none" stroke="${c.f}" stroke-width="12"/>
      <g stroke="${c.g}" stroke-width="5" stroke-linecap="round" fill="none"><path d="M72 ${t + 4}Q70 ${t - 4} 65 ${t - 9}M74 ${t + 4}Q76 ${t - 4} 81 ${t - 8}M${w - 70} ${t + 4}Q${w - 72} ${t - 4} ${w - 77} ${t - 9}"/></g>`)); floor.append(el); });
}
// A message is a dandelion that floats over, and falls apart
function send(from, to) {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), el = Object.assign(document.createElement('div'), { className: 'puffmail' });
  const spokes = Array.from({ length: 14 }, (_, i) => { const t = i / 14 * Math.PI * 2, x = Math.cos(t) * 21, y = Math.sin(t) * 21; return `<path d="M32 32L${32 + x} ${32 + y}"/><circle cx="${32 + x}" cy="${32 + y}" r="3.6" fill="#fff"/>`; }).join('');
  el.innerHTML = `<svg width="78" height="104" viewBox="0 0 64 86"><g stroke="#4f8f96" stroke-width="1.8">${spokes}</g><circle cx="32" cy="32" r="5" fill="#ffd95e" stroke="#1f3f45" stroke-width="2.5"/><path d="M32 37V58" stroke="#1f3f45" stroke-width="3"/><rect x="18" y="57" width="28" height="20" rx="3" fill="#fffbe8" stroke="#1f3f45" stroke-width="3"/><path d="M19 59L32 69L45 59" fill="none" stroke="#1f3f45" stroke-width="3"/><circle cx="32" cy="69" r="3.5" fill="#f2603c"/></svg>`;
  document.body.append(el);
  const path = flight([a.left + a.width / 2, a.top + 20], [b.left + b.width / 2, b.top + 20]), ms = 2100;
  const frames = path.map(({ x, y }, i) => ({ transform: `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${Math.sin(i / 2.2) * 13}deg)` }));
  el.animate(frames, { duration: ms, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => {
    for (let i = 0; i < 8; i++) { const s = Object.assign(document.createElement('div'), { className: 'puffmail', innerHTML: '<svg width="16" height="16"><circle cx="8" cy="8" r="5" fill="#fff" stroke="#4f8f96" stroke-width="2"/></svg>' }), t = i / 8 * 6.28, x = b.left + b.width / 2, y = b.top + 10; document.body.append(s); s.animate([{ transform: `translate(${x}px, ${y}px)`, opacity: 1 }, { transform: `translate(${x + Math.cos(t) * 62}px, ${y + Math.sin(t) * 46 - 16}px)`, opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = () => s.remove(); }
    el.remove();
  };
}

// unread mail at a house: a mushroom with a letter in its door
const MAIL = `<g stroke="${B}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M14 34Q18 46 12 58Q25 62 38 58Q32 46 36 34Z" fill="#fff3dc"/>
  <path d="M2 34C2 14 12 6 25 6S48 14 48 34Q25 42 2 34Z" fill="var(--accent)"/><g fill="#fff" stroke="none"><circle cx="15" cy="20" r="4.500"/><circle cx="30" cy="13" r="3.500"/><circle cx="38" cy="26" r="4.500"/></g>
  <g transform="rotate(-7 25 47)"><rect x="15" y="40" width="21" height="14" rx="2" fill="#fff" stroke-width="2.500"/><path d="M16 42L25.500 49L35 42" fill="none" stroke-width="2"/></g>
  <path d="M5 60Q4 53 1 51M8 60Q9 54 12 53M42 60Q42 54 39 53M45 60Q46 54 49 52" fill="none" stroke="var(--t-grass)"/></g>`;
// a critter waves a leaf
const FLAG = `<path d="M22 72C10 42 -20 40 -46 66C-26 98 6 100 22 72Z" fill="var(--accent)" class="ol"/><path d="M20 72Q-8 66 -40 67" fill="none" stroke="${B}" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/><g transform="rotate(-4 -10 70)"><rect x="-24" y="60" width="28" height="19" rx="3" fill="#fff" stroke="${B}" stroke-width="2.500"/><path d="M-23 62L-10 72L3 62" fill="none" stroke="${B}" stroke-width="2.500" stroke-linejoin="round"/></g>`;

export default {
  id: 'trail', name: 'Critter Trail', about: 'Little creatures on a side-scroller path', theme: 'islands', scene: 'morning', face: 0,
  sky: 'linear-gradient(#6fc9e6, #fdf3c4 75%)', ground: 'linear-gradient(#9be36f 0 7px, #5fbf5a 7px 18px, #c08a5e 18px)',
  build(el) { islands(el); others(el); },
  style: 'critter', kind: (n) => KINDS_C[n % KINDS_C.length], skin: (look, u, kind) => CRITTERS[kind](u), helper: SHELL,
  mail: MAIL, flag: FLAG,
  house: (look, kind) => `<svg viewBox="0 0 100 86" class="house-svg">${C_HOUSE[kind]}<circle class="lamp" cx="67.5" cy="${['conklin', 'glimjar'].includes(kind) ? 22 : 31}" r="4" fill="#5a6a72" stroke="${B}" stroke-width="2"/></svg>`,
  shop: C_SHOP, hand: C_HAND, place, sign, layout, send,
  words: { away: '⚔️ On a quest', give: '🏕️ Send on a quest', booked: '🎒 Quest booked', back: "I'm back, one level up! 🌟" },
  meetup: { icon: '🌟', signs: ['Evolving…', 'At the guild meetup', 'Getting knighted', 'Learning a new spell', 'Training for level 99'],
    back: ['I evolved! 🌟', 'The guild made me a captain! 🛡️', 'I learned a new spell! ✨', 'Level up! Let us go!'] },
  gone: {
    any: ['Gone hunting', 'Gone grinding', 'Off on a side quest', 'Fighting a boss', 'Restocking potions', 'Selling my loot', 'Looking for a party'],
    morning: ['Climbing the islands'], blossom: ['Collecting petals'], snow: ['Building a snowman', 'Gone sledding'], cave: ['Mining crystals', 'Exploring a dungeon'],
  },
  trip: ({ dir, far, hops }) => ({ steps: hops(dir, far, 150, 74, 7), ms: 500 + far * 1.9 }),   // hops away
};
