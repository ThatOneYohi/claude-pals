// Things only one kind of pal can wear. Every world has its own kinds; which one a pal is follows from its look (its palette number).
// An item is written like in items.js: [id, name, price, drawing]. items.js puts them on the shelves, with the kind behind them.
// The tools for cats, dogs, bunnies and bears are in face.js.
import { px, mirror, K, pic, E, soft, leaf, flower, dot, eyes2, ln, art1 } from './drawing.js';

const ANIMALS = ['cat', 'dog', 'bunny', 'bear'], CRITTERS = ['teapuff', 'sockodile', 'nimbert', 'conklin', 'glimjar', 'boomoth'], CHIPS = ['one', 'zero', 'one', 'square', 'zero', 'flat', 'one', 'zero'];   // (a chip's left eye)
const ORDER = { yard: ANIMALS, robot: ANIMALS, trail: CRITTERS, bin: CHIPS };
export const kindOf = (world, palette) => { const all = ORDER[world], n = (Number(palette) || 0) % 16; return all[n % all.length]; };
export const KIND_NAMES = {
  yard: { cat: '🐱 Only for cats', dog: '🐶 Only for dogs', bunny: '🐰 Only for bunnies', bear: '🐻 Only for bears' },
  robot: { cat: '🐱 Only for cat-bots', dog: '🐶 Only for dog-bots', bunny: '🐰 Only for bunny-bots', bear: '🐻 Only for bear-bots' },
  trail: { teapuff: '🫖 Only for Teapuffs', sockodile: '🧦 Only for Sockodiles', nimbert: '🌧️ Only for Nimberts', conklin: '🌰 Only for Conklins', glimjar: '✨ Only for Glimjars', boomoth: '🌙 Only for Boomoths' },
  bin: { one: 'Only for chips with a 1', zero: 'Only for chips with a 0', square: 'Only for square eyes', flat: 'Only for flat eyes' },
};

const at = (x, y, g, k = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})" stroke-width="${(4 / k).toFixed(1)}">${g}</g>`;
const none = 'stroke="none"', thin = 'stroke-width="2.6"';
const FISH = '<path d="M-14 0Q-3-11 8-1L16-8V8L8 1Q-3 11-14 0Z" fill="#ff9d5c"/><circle cx="-7" cy="-2" r="1.8" fill="#3a2a3c" stroke="none"/>';
const BONE = '<path d="M-10-4H10A5 5 0 1 1 16 0A5 5 0 1 1 10 4H-10A5 5 0 1 1-16 0A5 5 0 1 1-10-4Z" fill="#fff"/>';
const CARROT = '<path d="M9-3L18-9M10 0H21M9 3L18 9" stroke="#3f9a45" fill="none"/><path d="M-20 0L6-9Q14 0 6 9Z" fill="#ff8a2b"/><path d="M-6-4v4M2 7V2" fill="none" stroke-width="2"/>';
const collar = (c, h) => `<path d="M56 140Q100 164 144 140" fill="none" stroke-width="14"/><path d="M56 140Q100 164 144 140" fill="none" stroke="${c}" stroke-width="7"/>${h}`;
const screen = (c, g, inside = '#0a1330') => `<path d="${px(62, 146, 76, 48, 6)}" fill="${c}" stroke="${K}" stroke-width="4"/><rect x="71" y="153" width="58" height="34" fill="${inside}"/>${g}`;

export const KIND_ITEMS = {
  yard: {
    hat: {
      cat: ['yarnhat', 'Yarn ball', 30, soft(`<path d="M122 32Q150 34 152 54Q154 72 164 70" fill="none" stroke="${E}" stroke-width="8"/><path d="M122 32Q150 34 152 54Q154 72 164 70" fill="none" stroke="#ff8fb5"/>${dot(100, 18, 28, '#ff8fb5')}<path d="M76 6Q100 14 122 0M73 20Q100 32 127 16M82 38Q104 40 122 32M90-8Q80 16 92 44" fill="none" ${thin}/>`)],
      dog: ['bonehat', 'Bone headband', 30, soft(`<path d="M46 60Q100 22 154 60" fill="none" stroke-width="15"/><path d="M46 60Q100 22 154 60" fill="none" stroke="#e5486b" stroke-width="8"/>${at(100, 26, BONE, 2)}`)],
      bunny: ['carrothat', 'Carrot on top', 30, soft(`<path d="M62 48Q100 30 138 48" fill="none" stroke="#7ccf68" stroke-width="7"/>${at(98, 26, CARROT, 1.8)}`)],
      bear: ['beehat', 'Bee cap', 30, soft(`<path d="M52 54Q52 4 100 2Q148 4 148 54Q100 38 52 54Z" fill="#ffd04d"/><path d="M61 26Q100 12 139 26L145 38Q100 22 55 38Z" fill="#3a2a3c"/><path d="M84 4Q78-14 66-16M116 4Q122-14 134-16" fill="none"/>${dot(65, -17, 6, '#3a2a3c')}${dot(135, -17, 6, '#3a2a3c')}`)],
    },
    neck: {
      cat: ['fishbell', 'Fish collar', 25, soft(collar('#5c7cfa', at(100, 170, FISH, 1.25)))],
      dog: ['tag', 'Bone tag', 25, soft(collar('#e5486b', `<path d="M100 154v8" fill="none"/>${at(100, 170, BONE, 1.1)}`))],
      bunny: ['clovers', 'Clover chain', 25, soft([[60, 142], [79, 152], [100, 156], [121, 152], [140, 142]].map(([x, y]) => [0, 90, 180, 270].map((a) => dot(x + 5 * Math.cos(a / 57.3 + .78), y + 5 * Math.sin(a / 57.3 + .78), 5.5, '#6fcf5f', 'stroke-width="2"')).join('')).join(''))],
      bear: ['bib', 'Honey bib', 25, soft('<path d="M66 142Q100 158 134 142Q142 188 100 194Q58 188 66 142Z" fill="#fff"/><path d="M64 156Q66 170 76 164Q84 180 94 166Q104 186 112 168Q124 176 136 156Q134 144 134 142Q100 158 66 142Z" fill="#ffc93d"/>')],
    },
    back: {
      cat: ['rod', 'Fishing rod', 35, soft(`<path d="M150 200L196 36" stroke-width="10"/><path d="M150 200L196 36" stroke="#b07a48" stroke-width="4"/><path d="M196 36Q214 60 208 92" fill="none" ${thin}/>${at(207, 106, FISH, 1, -80)}`)],
      dog: ['bigstick', 'The biggest stick', 25, `${ln('M-6 166L206 142', '#a8683a', 11)}${ln('M24 162L10 140M182 144L196 122', '#a8683a', 6)}${soft(leaf(196, 122, -40, .5))}`],
      bunny: ['crop', 'Carrot basket', 35, soft(`${mirror(at(26, 104, CARROT, 1.3, -80) + at(44, 92, CARROT, 1.2, -100))}<path d="M10 122H190L178 206H22Z" fill="#d9a45b"/><path d="M14 146H186M18 172H182" fill="none" ${thin}/>`)],
      bear: ['barrel', 'Honey barrel', 35, soft('<path d="M22 104H178Q198 154 178 208H22Q2 154 22 104Z" fill="#b9793f"/><path d="M12 130H188M12 184H188" stroke="#ffc93d" stroke-width="8"/><path d="M20 104Q16 92 30 92H170Q184 92 180 104Q176 118 170 106Q164 128 156 106H44Q36 132 30 106Q24 116 20 104Z" fill="#ffc93d"/>')],
    },
    buddy: {
      cat: ['pip', 'Pip the mouse', 45, soft(`<path d="M202 220Q216 220 212 204" fill="none" stroke-width="3.4"/>${dot(170, 194, 9, '#ffb3cd')}${dot(192, 194, 9, '#ffb3cd')}<path d="M160 214Q160 196 181 196Q204 196 204 214Q204 226 182 226Q160 226 160 214Z" fill="#c9c3d8"/>${eyes2(178, 209, 7, 2.4)}${dot(178, 216, 3, '#ff7a9f', none)}`)],
      dog: ['boing', 'Boing the ball', 40, soft(`${dot(182, 208, 19, '#d8ef5a')}<path d="M168 196Q178 208 168 221M196 196Q186 208 196 221" fill="none" stroke="#fff"/>${eyes2(182, 205, 5, 2.4)}<path d="M178 213q4 4 8 0" fill="none" ${thin}/>`)],
      bunny: ['neep', 'Neep the turnip', 45, soft(`${leaf(182, 190, -120, .6)}${leaf(182, 190, -60, .6)}${leaf(182, 192, -90, .7)}<path d="M160 204Q160 188 182 188Q204 188 204 204Q204 218 182 228Q160 218 160 204Z" fill="#fff3f8"/><path d="M160 204Q160 188 182 188Q204 188 204 204Q182 196 160 204Z" fill="#d77fd0"/>${eyes2(182, 209, 7, 2.4)}<path d="M179 215q3 3 6 0" fill="none" ${thin}/>`)],
      bear: ['tuft', 'Tuft the teddy', 50, soft(`${dot(168, 186, 7, '#d9a46b')}${dot(196, 186, 7, '#d9a46b')}<path d="M164 226Q160 206 182 206Q204 206 200 226Z" fill="#d9a46b"/>${dot(182, 197, 16, '#d9a46b')}<ellipse cx="182" cy="202" rx="7" ry="5" fill="#fff3dc" ${thin}/>${eyes2(182, 194, 6, 2.2)}${dot(182, 200, 2.2, E, none)}<path d="M176 212l12 0" stroke="#e5486b" stroke-width="5"/>`)],
    },
  },
  robot: {
    top: {
      cat: ['fish8', 'Pixel fish', 30, pic(['..OOO...O', '.OOOOO.OO', 'OKOOOOOOO', '.OOOOO.OO', '..OOO...O'], 100, 38, 7)],
      dog: ['bone8', 'Pixel bone', 30, pic(['WW.....WW', 'WWWWWWWWW', '.WWWWWWW.', 'WWWWWWWWW', 'WW.....WW'], 100, 38, 7)],
      bunny: ['carrot8', 'Pixel carrot', 30, pic(['G.G.G', '.GGG.', 'OOOOO', 'OOYOO', '.OOO.', '.OYO.', '..O..'], 100, 40, 7)],
      bear: ['honey8', 'Honey pot', 30, pic(['YYYYYYY', 'YYYYYYY', 'OYOOYOO', 'OYOOOOO', 'OOOOOOO', '.OOOOO.'], 100, 40, 7)],
    },
    chest: {
      cat: ['paw8', 'Paw print', 25, pic(['.W..W.', 'W.WW.W', '.WWWW.', 'WWWWWW', '.WWWW.'], 100, 189, 6)],
      dog: ['ball8', 'Tennis ball', 25, pic(['.GGGG.', 'GWGGWG', 'GGWWGG', 'GGWWGG', 'GWGGWG', '.GGGG.'], 100, 191, 6)],
      bunny: ['clover8', 'Lucky clover', 25, pic(['GG.GG', 'GGGGG', '.GGG.', 'GGGGG', 'GG.GG', '..G..'], 100, 191, 6)],
      bear: ['hug', 'Hug button', 25, `<g class="i-core">${pic(['.RR.RR.', 'RWRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'], 100, 191, 6)}</g>`],
    },
    buddy: {
      cat: ['mouse8', 'Click the mouse', 45, pic(['PP..PP..', 'PP..PP..', '.WWWWW.P', 'WKWWKWWP', 'WWWPWWWP', '.WWWWWPP'], 180, 228, 6)],
      dog: ['hydrant', 'Drip the hydrant', 45, pic(['..RR..', '.RRRR.', 'SKRRKS', '.RRRR.', '.RWWR.', '.RRRR.', 'DDDDDD'], 184, 228, 6)],
      bunny: ['egg8', 'Yolk the egg', 45, pic(['..YY..', '.YKYK.', '.YYOY.', 'W.WW.W', 'WWWWWW', 'WWPWBW', '.WWWW.'], 184, 228, 6)],
      bear: ['bee8', 'Buzzbit', 45, `<g class="i-fly">${pic(['.WW.WW..', '..WWW...', 'YKYYKYY.', 'KKYYKYYK', 'YYYYKYY.'], 18, 54, 6)}</g>`],
    },
    gadget: {
      cat: ['catcam', 'Bird watcher', 30, screen('#ff8fc0', pic(['.BB..', 'BKBB.', 'OBBBB', '..BB.'], 104, 182, 5), '#234a6b')],
      dog: ['fetcher', 'Fetch machine', 30, screen('#5cc8ff', `<path d="M78 180V174H84V166H92V162H102" fill="none" stroke="#eef4ff" stroke-width="3" stroke-dasharray="4 4"/>${pic(['GG', 'GG'], 114, 170, 6)}`)],
      bunny: ['burrow', 'Burrow map', 30, screen('#4fd17a', '<path d="M76 158H92V170H112V160H124M92 170V182H106M112 170V182H124" fill="none" stroke="#e58a4e" stroke-width="6"/><rect x="103" y="179" width="7" height="7" fill="#ffc53d"/>', '#3b2412')],
      bear: ['den', 'Nap timer', 30, screen('#e58a4e', '<path d="M78 160H92V163L83 173H92V177H78V174L87 164H78Z" fill="#7ff0ff"/><path d="M100 168h4v4h-4zM100 176h4v4h-4zM110 160h12v20h-12zM114 164v12h4v-12z" fill="#ffc53d" fill-rule="evenodd"/>')],
    },
  },
  trail: {
    top: {
      teapuff: ['sugar', 'Sugar cubes', 30, soft('<rect x="72" y="8" width="27" height="25" rx="4" fill="#fff" transform="rotate(-6 86 20)"/><rect x="102" y="8" width="27" height="25" rx="4" fill="#fff" transform="rotate(7 116 20)"/><rect x="87" y="-17" width="27" height="25" rx="4" fill="#fff" transform="rotate(4 100 -4)"/><path d="M80 16h7M110 16h7M95-9h7" fill="none" stroke="#bfe0f5"/>')],
      sockodile: ['needles', 'Knitting needles', 30, `${ln('M56 48L136-20M144 48L64-20', '#d9a45b', 5)}${soft(`${dot(100, 18, 23, '#ff8f6b')}<path d="M80 8Q100 18 120 4M78 20Q100 32 122 16M90-2Q84 18 94 40" fill="none" ${thin}/>${dot(137, -21, 6, '#e5486b')}${dot(63, -21, 6, '#e5486b')}`)}`],
      nimbert: ['sunny', 'Sunny spell', 35, soft(`<path d="M100-34V-24M66-22L73-14M134-22L127-14M52 8H62M138 8H148" stroke="${E}" stroke-width="10"/><path d="M100-34V-24M66-22L73-14M134-22L127-14M52 8H62M138 8H148" stroke="#ffc93d" stroke-width="5"/><path d="M70 30A30 30 0 1 1 130 30Q100 20 70 30Z" fill="#ffe066"/>${eyes2(100, 6, 9, 3)}<path d="M94 13q6 5 12 0" fill="none" stroke-width="3"/>`)],
      conklin: ['patch', 'Mushroom patch', 30, soft(`<path d="M72 44V26M100 40V8M128 44V28" stroke-width="15"/><path d="M72 44V26M100 40V8M128 44V28" stroke="#fff6dc" stroke-width="8"/><path d="M52 28Q54 8 72 8Q90 8 92 28Z" fill="#ffb347"/><path d="M108 30Q110 12 128 12Q146 12 148 30Z" fill="#ffb347"/><path d="M74 12Q76-16 100-16Q124-16 126 12Q100 20 74 12Z" fill="#f0525f"/>${dot(90, -2, 4, '#fff', none)}${dot(108, 4, 4.5, '#fff', none)}`)],
      glimjar: ['lights', 'Fairy lights', 35, soft(`<path d="M42 40Q70 64 100 46Q130 64 158 40" fill="none"/>${[[54, 52, '#ff7a9f'], [76, 58, '#ffe066'], [100, 52, '#7ff0d8'], [124, 58, '#ffe066'], [146, 52, '#a983f0']].map(([x, y, c]) => `<g class="i-glow">${dot(x, y, 7, c, thin)}</g>`).join('')}`)],
      boomoth: ['mooncap', 'Moon crown', 35, soft(`<path d="M58 48Q100 24 142 48" fill="none" stroke="#c9d6ff" stroke-width="7"/><path d="M100-22A24 24 0 1 0 122 16A20 20 0 0 1 100-22Z" fill="#ffe9a8"/>${dot(66, 34, 5, '#fff', thin)}${dot(136, 34, 5, '#fff', thin)}`)],
    },
    buddy: {
      teapuff: ['sip', 'Sip the teacup', 45, soft(`<path d="M200 204Q216 202 212 214Q208 222 198 218" fill="none" stroke-width="5"/><path d="M160 196H204Q204 226 182 226Q160 226 160 196Z" fill="#fff6e8"/><ellipse cx="182" cy="196" rx="22" ry="6" fill="#b9683a"/>${eyes2(182, 209, 7, 2.4)}<path d="M179 215q3 3 6 0" fill="none" ${thin}/>`)],
      sockodile: ['solo', 'Solo the lost sock', 45, soft(`<path d="M170 180H194V204Q208 206 208 216Q208 226 196 226H180Q168 226 168 212Z" fill="#7fb4ff"/><path d="M167 178H197V188H167Z" fill="#fff"/><path d="M196 208Q194 216 198 226" fill="none" ${thin}/>${eyes2(182, 201, 5, 2.4)}<path d="M179 208q3 3 6 0" fill="none" ${thin}/>`)],
      nimbert: ['plip', 'Plip the raindrop', 45, soft(`<path d="M182 176Q206 204 200 216Q194 228 182 228Q170 228 164 216Q158 204 182 176Z" fill="#7cc8ff"/><path d="M172 208Q173 200 178 195" fill="none" stroke="#fff"/>${eyes2(183, 211, 6, 2.4)}<path d="M180 218q3 3 6 0" fill="none" ${thin}/>`)],
      conklin: ['nutty', 'Nutty the acorn', 45, soft(`<path d="M182 186V176" stroke-width="6"/><path d="M164 202Q164 226 182 229Q200 226 200 202Z" fill="#d99a5b"/><path d="M160 204Q160 184 182 184Q204 184 204 204Q182 212 160 204Z" fill="#8a5a3c"/>${eyes2(182, 214, 6, 2.4)}<path d="M179 220q3 3 6 0" fill="none" ${thin}/>`)],
      glimjar: ['glim', 'Glim the firefly', 45, `<g class="i-fly">${soft(`<circle class="i-glow" cx="22" cy="46" r="17" fill="#fff3a0" stroke="none"/><ellipse cx="10" cy="24" rx="7" ry="12" fill="#eafcff" transform="rotate(-30 10 24)"/><ellipse cx="34" cy="24" rx="7" ry="12" fill="#eafcff" transform="rotate(30 34 24)"/><path d="M10 34Q10 24 22 24Q34 24 34 34V38H10Z" fill="#5b4a6e"/><path d="M10 38H34Q34 58 22 58Q10 58 10 38Z" fill="#ffe066"/>`)}${dot(17, 32, 2.4, '#fff')}${dot(27, 32, 2.4, '#fff')}</g>`],
      boomoth: ['lumi', 'Lumi the lamp', 45, soft(`<circle class="i-glow" cx="182" cy="196" r="28" fill="#fff3a0" opacity=".6" stroke="none"/><path d="M182 206V226M170 227H194" stroke-width="6"/><path d="M170 180H194L204 206H160Z" fill="#ffd95e"/>${eyes2(182, 194, 6, 2.4)}<path d="M179 200q3 3 6 0" fill="none" ${thin}/>`)],
    },
    gadget: {
      teapuff: ['tray', 'Tea tray', 30, soft('<path d="M58 184H142L136 194H64Z" fill="#b07a48"/><path d="M68 162H92V170Q92 184 80 184Q68 184 68 170Z" fill="#fff6e8"/><path d="M92 166q8 0 7 6q-2 6-8 5" fill="none" stroke-width="3"/><path d="M106 184Q104 164 120 164Q136 164 134 184Z" fill="#ffb3cd"/><path d="M107 174q7 5 13 0q7 5 13 0" fill="none" stroke="#fff"/>')],
      sockodile: ['knitting', 'Knitting', 30, `${ln('M64 186L84 146M136 186L116 146', '#d9a45b', 4)}${soft('<path d="M74 158H126V190Q118 196 112 190Q106 196 100 190Q94 196 88 190Q82 196 74 190Z" fill="#7fb4ff"/><path d="M74 168H126M74 179H126" stroke="#fff" stroke-width="4.5"/>')}`],
      nimbert: ['barometer', 'Weather glass', 30, soft(`${dot(100, 170, 25, '#b07a48')}${dot(100, 170, 18, '#fff6dc', thin)}<path d="M88 176a12 12 0 0 1 8-17" fill="none" stroke="#5cb8ff"/><path d="M104 159a12 12 0 0 1 8 17" fill="none" stroke="#ffb347"/><path d="M100 171L108 161" stroke="#e5486b"/>`)],
      conklin: ['stash', 'Acorn stash', 30, soft(`${[78, 100, 122].map((x, i) => `<path d="M${x - 10} ${160 - i % 2 * 6}h20q0 16-10 20q-10-4-10-20Z" fill="#d99a5b"/><path d="M${x - 13} ${161 - i % 2 * 6}q2-13 13-13q11 0 13 13Z" fill="#8a5a3c"/>`).join('')}<path d="M60 172H140L132 196H68Z" fill="#e3b46c"/><path d="M64 184H136" ${thin}/>`)],
      glimjar: ['nightlight', 'Night lantern', 30, soft('<path d="M86 152a14 11 0 0 1 28 0" fill="none"/><circle class="i-glow" cx="100" cy="174" r="26" fill="#fff3a0" stroke="none" opacity=".7"/><rect x="80" y="158" width="40" height="32" rx="6" fill="#fdf0a8"/><path d="M76 152H124V160H76ZM76 188H124V196H76Z" fill="#5b8bd9"/><path d="M100 184Q90 176 100 164Q110 176 100 184Z" fill="#ff9148"/>')],
      boomoth: ['moonlamp', 'Moon lamp', 30, soft(`<circle class="i-glow" cx="100" cy="168" r="28" fill="#fff3a0" stroke="none" opacity=".7"/>${dot(100, 168, 21, '#ffe9a8')}${dot(92, 162, 4, '#e8c878', none)}${dot(108, 173, 5, '#e8c878', none)}${dot(104, 157, 2.6, '#e8c878', none)}<path d="M82 188H118L124 197H76Z" fill="#b07a48"/>`)],
    },
  },
  bin: {
    top: {
      one: ['bang', 'Exclamation', 25, art1('<path d="M94 46H106L103 74H97Z"/><circle cx="100" cy="86" r="5"/>')],
      zero: ['orbit', 'Orbit', 25, art1('<ellipse cx="100" cy="74" rx="46" ry="11" fill="none"/><g class="i-ox"><circle class="i-oy" cx="100" cy="74" r="6" fill="var(--ledc)"/></g>')],
      square: ['stack', 'Stack', 25, art1('<rect x="70" y="73" width="22" height="22" rx="2"/><rect x="108" y="73" width="22" height="22" rx="2"/><rect x="89" y="49" width="22" height="22" rx="2" fill="var(--ledc)"/>')],
      flat: ['cloudy', 'Little cloud', 25, art1('<path d="M72 90Q58 90 60 77Q62 68 72 68Q76 50 94 52Q106 46 116 60Q136 58 138 76Q138 90 124 90Z"/>')],
    },
    buddy: {
      one: ['uno', 'Another 1', 30, art1('<path d="M176 192L186 182V212M176 212H196" fill="none"/>')],
      zero: ['nil', 'Another 0', 30, art1('<rect x="175" y="182" width="21" height="30" rx="9"/><path d="M185 194V200" stroke="var(--ledc)"/>')],
      square: ['quad', 'Four squares', 30, art1('<rect x="172" y="186" width="11" height="11" rx="1.5"/><rect x="187" y="186" width="11" height="11" rx="1.5" fill="var(--ledc)"/><rect x="172" y="201" width="11" height="11" rx="1.5"/><rect x="187" y="201" width="11" height="11" rx="1.5"/>')],
      flat: ['dash', 'Three dashes', 30, art1('<path d="M174 190H198M174 201H192M174 212H198" fill="none"/>')],
    },
  },
};
