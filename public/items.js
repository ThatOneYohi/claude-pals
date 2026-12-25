// What the shops sell. The Yard also has the hats, clothes, faces and tools of app.js and face.js; everything here is drawn on top of a pal.
// An item is one line: [id, name, price, drawing], and a fifth part when it is only for one kind of pal (those are drawn in kinds.js). A slot is a kind of item, and a pal wears one of each: `at` says where it hangs
// (see hang in worlds.js). A slot with `color` sells a colour for that CSS variable instead of a drawing.
// The server loads this file too, to know what a pal may wear.
import { px, bits, mirror, K, INKS, pic, E, ln, soft, leaf, flower, dot, eyes2, art1 } from './drawing.js';
import { KIND_ITEMS, kindOf } from './kinds.js';

export const SHOPS = {
  robot: { title: 'Robot Arcade parts', slots: [
    { id: 'top', name: 'Toppers', at: 'head', items: [
      ['propeller', 'Propeller cap', 20, pic(['RRRR.BBBB', '....Y....', '..RRYBB..', '.RRRYBBB.'], 100, 44, 7).replace(/^/, '<g class="i-prop">') + '</g>'],
      ['siren', 'Siren', 25, `<g class="i-siren">${pic(['.WRRR.', '.WRRR.', '.RRRR.', 'SSSSSS'], 100, 44, 8)}</g>`],
      ['dish', 'Satellite dish', 25, pic(['W......', 'WW...R.', '.WW.S..', '.WWS...', '..WWWW.', '...SW..', '..SSS..'], 100, 44, 7)],
      ['stick', 'Joystick', 30, pic(['..RR..', '..RR..', '..SS..', '..SS..', 'DDDDDD', 'DYDDGD'], 100, 44, 8)],
      ['pot', 'Desk cactus', 30, pic(['..P...', 'G.GG..', 'GGGG.G', '..GGGG', '.OOOO.', '..OO..'], 100, 44, 8)],
      ['hiscore', 'High-score crown', 60, pic(['Y..Y..Y', 'YY.Y.YY', 'YYYYYYY', 'YRYBYRY', 'YYYYYYY'], 100, 46, 8)] ] },
    { id: 'chest', name: 'Chest', at: 'chest', items: [
      ['tape', 'Mixtape', 15, pic(['WWWWWWWW', 'WKKWWKKW', 'WKKWWKKW', 'WWWWWWWW', 'WRRRRRRW'], 100, 187, 5)],
      ['star', 'Star badge', 15, pic(['...Y...', '..YYY..', 'YYYYYYY', '.YYYYY.', '.YY.YY.'], 100, 187, 5)],
      ['bars', 'Equalizer', 25, `<path d="${px(74, 156, 52, 36, 5)}" fill="#0a1330" stroke="${K}" stroke-width="3"/>${[0, 1, 2, 3, 4].map((i) => `<rect class="i-bar" style="--i:${i}" x="${80 + i * 8.5}" y="163" width="6" height="23" fill="${['#39ff6a', '#b7f34d', '#ffc53d', '#ff8f4d', '#ff5d73'][i]}"/>`).join('')}`],
      ['core', 'Power core', 45, `<g class="i-core">${pic(['.CCCC.', 'CCWWCC', 'CWWWWC', 'CWWWWC', 'CCWWCC', '.CCCC.'], 100, 190, 6)}</g>`] ] },
    { id: 'back', name: 'Back', at: 'back', items: [
      ['key', 'Wind-up key', 20, `<g class="i-key">${pic(['.YYY.', 'YY.YY', 'YY.YY', '.YYY.'], 176, 156, 8)}${pic(['Y'], 160, 176, 8)}</g><rect x="138" y="158" width="34" height="9" fill="#ffc53d" stroke="${K}" stroke-width="3.5"/>`],
      ['jet', 'Jetpack', 45, mirror(`<g class="i-flame">${pic(['OYYO', '.YY.', '.O..'], 34, 224, 7)}</g><path d="${px(20, 128, 30, 70, 7)}" fill="#ff5d73" stroke="${K}" stroke-width="4"/><path d="M27 138h6v44h-6z" fill="#fff" opacity=".6"/><rect x="25" y="196" width="20" height="9" fill="#46568f" stroke="${K}" stroke-width="3.5"/>`)],
      ['wings', 'Pixel wings', 60, mirror(pic(['WW......', 'WWWW....', 'BWWWWW..', 'BBWWWWWW', '.BBWWWWW', '...BBWWW', '.....BBW'], 24, 194, 8))] ] },
    { id: 'gadget', name: 'Gadgets', at: 'gadget', items: [
      ['deck', 'Arcade deck', 25, `<path d="${px(62, 156, 76, 38, 6)}" fill="#5b3fc4" stroke="${K}" stroke-width="4"/>${pic(['RR', 'SS', 'SS'], 82, 178, 7)}${pic(['Y.G', '...', 'B.R'], 117, 184, 6)}`],
      ['boombox', 'Boombox', 30, `<path d="M76 156V144H124V156" fill="none" stroke="${K}" stroke-width="9"/><path d="M76 156V144H124V156" fill="none" stroke="#a9bddb" stroke-width="3"/><path d="${px(60, 154, 80, 40, 5)}" fill="#ff5d73" stroke="${K}" stroke-width="4"/>${[78, 122].map((x) => `<path d="${px(x - 11, 164, 22, 22, 5)}" fill="#0a1330"/><rect x="${x - 4}" y="171" width="8" height="8" fill="#ffc53d"/>`).join('')}<rect x="93" y="166" width="14" height="8" fill="#eef4ff"/>`],
      ['green', 'Green terminal', 35, `<path d="${px(64, 146, 72, 48, 6)}" fill="#a9bddb" stroke="${K}" stroke-width="4"/><rect x="72" y="153" width="56" height="30" fill="#04240f"/><path d="M77 160h18M77 167h30M77 174h12" stroke="#39ff6a" stroke-width="4"/><rect x="118" y="186" width="10" height="4" fill="#39ff6a"/>`] ] },
    { id: 'led', name: 'Screens', color: '--ledc', items: [['lime', 'Lime', 15, '#9dff7a'], ['ice', 'Ice', 15, '#8fe8ff'], ['pink', 'Candy', 15, '#ff9bd0'], ['violet', 'Violet', 15, '#c9a6ff'], ['white', 'Paper white', 20, '#f3f7ff']] },
    { id: 'paint', name: 'Metal', color: '--metal', items: [['mint', 'Mint', 20, '#a5e8cf'], ['rose', 'Rose', 20, '#ffb3d1'], ['copper', 'Copper', 30, '#dd9468'], ['midnight', 'Midnight', 30, '#56639c'], ['gold', 'Gold', 50, '#f4c64f']] },
  ] },
  trail: { title: 'Critter Trail finds', slots: [
    { id: 'top', name: 'Hats', at: 'head', items: [
      ['acorn', 'Acorn cap', 15, soft('<path d="M56 46Q56 12 100 10Q144 12 144 46Q100 60 56 46Z" fill="#a8683a"/><path d="M68 26Q100 40 134 24M60 38Q100 54 142 36M82 14Q78 34 82 52M118 14Q122 34 118 52" fill="none" stroke-width="2.4" opacity=".55"/><path d="M100 11Q99 0 107-6" fill="none" stroke-width="8"/>')],
      ['leafhat', 'Leaf hat', 15, soft('<path d="M44 50Q58 2 116 6Q152 10 166 38Q134 40 118 52Q80 44 44 50Z" fill="#7ccf68"/><path d="M48 48Q92 20 150 30M84 34L80 20M108 27L106 12M70 40L62 32" fill="none" stroke-width="2.8"/><path d="M44 50Q36 54 34 62" fill="none" stroke-width="6"/>')],
      ['twigs', 'Twig antlers', 25, mirror(ln('M76 44Q70 20 48 0M62 18L38 18M54 8L58 -14', '#b07a48', 7) + soft(leaf(38, 18, 200, .5) + leaf(58, -14, 280, .5)))],
      ['nest', 'Bird nest', 30, soft('<ellipse cx="82" cy="24" rx="12" ry="15" fill="#bfe6ff"/><ellipse cx="118" cy="24" rx="12" ry="15" fill="#ffe2b8"/><ellipse cx="100" cy="20" rx="12" ry="15" fill="#d9f5c8"/><path d="M52 28Q100 42 148 28Q146 56 100 58Q54 56 52 28Z" fill="#c08a52"/><path d="M60 38l24 10M80 38l26 14M104 40l26 8M124 36l14 8M70 50l20-10M112 52l22-14" fill="none" stroke-width="2.6"/>')],
      ['lamp', 'Trail lantern', 35, soft('<path d="M44 58Q100 34 156 58" fill="none" stroke="#3a2a3c" stroke-width="13"/><path d="M44 58Q100 34 156 58" fill="none" stroke="#d9543f" stroke-width="6"/><circle class="i-glow" cx="100" cy="26" r="30" fill="#ffe66d" stroke="none" opacity=".45"/><path d="M84 12H116V42H84Z" fill="#fff0a0"/><path d="M80 12L100-4L120 12ZM80 42H120V48H80Z" fill="#8a5a3c"/>')],
      ['bloom', 'Flower crown', 45, soft('<path d="M48 58Q100 26 152 58" fill="none" stroke="#5fbf5a" stroke-width="7"/>' + flower(52, 54, '#ff9db0') + flower(76, 43, '#fff', 1.1) + flower(100, 38, '#c9a3e8', 1.3) + flower(124, 43, '#fff', 1.1) + flower(148, 54, '#ff9db0'))] ] },
    { id: 'neck', name: 'Neck', at: 'neck', items: [
      ['scarf', 'Red scarf', 15, soft('<path d="M112 152L132 194L112 200L98 156Z" fill="#c93f3a"/><path d="M52 144Q100 168 148 144L150 158Q100 184 50 158Z" fill="#f0604f"/><path d="M116 186l12-4" stroke-width="3"/>')],
      ['bell', 'Little bell', 20, soft('<path d="M52 146Q100 168 148 146" fill="none" stroke="#3a2a3c" stroke-width="11"/><path d="M52 146Q100 168 148 146" fill="none" stroke="#12939a" stroke-width="5"/><circle cx="100" cy="170" r="13" fill="#ffd95e"/><path d="M88 170H112M100 174v7" stroke-width="3"/>')],
      ['beads', 'Berry beads', 25, soft([[56, 148], [70, 156], [85, 161], [100, 163], [115, 161], [130, 156], [144, 148]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="8.5" fill="${['#e5486b', '#5b6fd6', '#ffb347'][i % 3]}" stroke-width="3"/>`).join(''))],
      ['poncho', 'Leaf poncho', 40, soft('<path d="M56 142Q100 160 144 142L166 190L148 184L134 200L118 188L100 204L82 188L66 200L52 184L34 190Z" fill="#7ccf68"/><path d="M100 154V194M76 152L64 188M124 152L136 188" fill="none" stroke="#3f8f49" stroke-width="3"/>' + flower(100, 158, '#fff', .9))] ] },
    { id: 'back', name: 'Back', at: 'back', items: [
      ['pack', 'Trail backpack', 30, soft('<path d="M14 122Q14 100 40 100H160Q186 100 186 122V186Q186 200 172 200H28Q14 200 14 186Z" fill="#b9793f"/><rect x="6" y="84" width="188" height="26" rx="13" fill="#6fa8dc"/><path d="M34 84V110M166 84V110" stroke-width="7"/><path d="M14 150H34M166 150H186" stroke-width="5"/>')],
      ['drag', 'Dragonfly wings', 45, `<g class="i-wing">${mirror('<g stroke="#4f8f96" stroke-width="3.6"><path d="M80 138C40 74 0 64-14 82C-22 102 22 142 78 148Z" fill="#c9f4ff" fill-opacity=".85"/><path d="M80 152C38 146-4 160-8 182C2 200 52 190 82 164Z" fill="#dff9ff" fill-opacity=".85"/><path d="M70 136Q30 104 2 90M70 156Q34 160 8 178" fill="none" stroke-width="2.4"/></g>')}</g>`],
      ['leafw', 'Leaf wings', 45, `<g class="i-wing">${mirror(soft(leaf(74, 150, 214, 2.2) + leaf(74, 164, 172, 1.8, '#a5e08a')))}</g>`] ] },
    { id: 'buddy', name: 'Buddies', at: 'buddy', items: [
      ['snail', 'Shelly the snail', 40, soft('<path d="M150 226Q146 214 158 214H196Q206 214 206 202V196" fill="none" stroke-width="15"/><path d="M152 224H190Q206 224 206 200" fill="none" stroke="#f7dcb4" stroke-width="8"/><circle cx="172" cy="202" r="18" fill="#ff9db0"/><path d="M172 202q0-6 6-6q8 1 7 9q-2 9-12 9q-13-1-12-14" fill="none" stroke-width="3"/><path d="M204 192l-3-10M209 193l4-9" stroke-width="3.4"/><circle cx="207" cy="201" r="1.6" fill="#3a2a3c"/>')],
      ['lady', 'Dot the ladybird', 40, `<g class="i-fly">${soft('<ellipse cx="22" cy="34" rx="20" ry="16" fill="#f0604f"/><path d="M22 18V50" stroke-width="3"/><circle cx="13" cy="30" r="3.4" fill="#3a2a3c" stroke="none"/><circle cx="31" cy="30" r="3.4" fill="#3a2a3c" stroke="none"/><circle cx="14" cy="41" r="2.8" fill="#3a2a3c" stroke="none"/><circle cx="30" cy="41" r="2.8" fill="#3a2a3c" stroke="none"/><path d="M12 20Q22 6 32 20Z" fill="#3a2a3c"/><path d="M16 12l-4-7M28 12l4-7" stroke-width="3"/>')}</g>`],
      ['sprig', 'Sprig the seedling', 50, soft(leaf(182, 184, -150, .65) + leaf(182, 184, -30, .65) + '<path d="M182 194V184" stroke-width="5"/><circle cx="182" cy="209" r="17" fill="#e9cf9a"/><path d="M176 206v4M188 206v4" stroke-width="4"/><path d="M179 215q3 3 6 0" fill="none" stroke-width="2.6"/>')] ] },
    { id: 'gadget', name: 'Gadgets', at: 'gadget', items: [
      ['bark', 'Bark laptop', 25, soft('<rect x="64" y="148" width="72" height="44" rx="8" fill="#b07a48"/><path d="M70 158Q90 153 130 160M70 180Q96 174 130 181M72 169h14" fill="none" stroke-width="2.4" opacity=".5"/>' + leaf(86, 171, -20, .8))],
      ['map', 'Trail map', 25, soft('<path d="M62 152L87 146L112 152L138 146V188L112 194L87 188L62 194Z" fill="#f7e3b0"/><path d="M87 146V188M112 152V194" stroke-width="2.4" opacity=".5"/><path d="M70 182Q82 160 96 172T122 164" fill="none" stroke="#f0604f" stroke-width="4" stroke-dasharray="5 7"/><path d="M121 158l9 9M130 158l-9 9" stroke="#f0604f" stroke-width="4"/>')],
      ['slab', 'Rune stone', 35, soft('<path d="M66 156L78 146H122L136 158L132 192H70Z" fill="#a9b7c4"/><path d="M82 158l8 10-8 10M100 156v24M114 158h10l-10 20h10" fill="none" stroke="#12c7b6" stroke-width="4.5"/>')] ] },
    { id: 'paint', name: 'Colours', color: '--own', items: [['berry', 'Berry', 20, '#e5486b'], ['moss', 'Moss', 20, '#6fb857'], ['sky', 'Sky', 20, '#62bdf2'], ['plum', 'Plum', 25, '#8d63c9'], ['sunset', 'Sunset', 30, '#ff9148'], ['night', 'Night', 40, '#56629e']] },
  ] },
};
/* ---------- more things to buy ---------- */
const add = (world, slot, items) => SHOPS[world].slots.find((s) => s.id === slot).items.push(...items);
add('robot', 'top', [
  ['bulb', 'Bright idea', 25, `<g class="i-core">${pic(['.YYY.', 'YYWYY', 'YYYWY', '.YYY.', '.SSS.', '..S..'], 100, 46, 8)}</g>`],
  ['mohawk', 'Cable mohawk', 30, pic(['...G...', '.G.GG.G', '.GGGGGG', 'GGGGGGG', 'CCCCCCC'], 100, 45, 8)],
  ['party8', 'Party cone', 15, pic(['...Y...', '..PPP..', '..BBB..', '.PPPPP.', 'BBBBBBB'], 100, 44, 8)],
  ['wiz8', 'Pixel wizard', 40, pic(['....BB.', '...BBB.', '..BYBB.', '..BBBB.', '.BBBYBB', 'DDDDDDDDD'.slice(0, 7)], 100, 46, 9)],
  ['duck8', 'Rubber duck', 45, pic(['.YYY...', '.YKYOO.', '.YYY...', 'YYYYYYY', 'YYYYYYY', '.YYYYY.'], 100, 44, 8)] ]);
add('robot', 'chest', [
  ['smile', 'Smiley', 15, pic(['.YYYY.', 'YKYYKY', 'YYYYYY', 'YKYYKY', 'YYKKYY', '.YYYY.'], 100, 191, 6)],
  ['bow8', 'Pixel bow tie', 20, pic(['RR...RR', 'RRRYRRR', 'RRRYRRR', 'RR...RR'], 100, 174, 7)],
  ['slot', 'Coin slot', 30, `<path d="${px(80, 154, 40, 40, 5)}" fill="#ff5d73" stroke="${K}" stroke-width="4"/><rect x="96" y="160" width="8" height="18" fill="${K}"/><g class="i-coin"><rect x="97.5" y="150" width="5" height="16" fill="#ffc53d"/></g><rect x="87" y="183" width="26" height="6" fill="#ffc53d"/>`] ]);
add('robot', 'back', [
  ['cape8', 'Pixel cape', 35, `<path d="M58 140H142V154H154V176H166V212H150V204H134V212H118V204H100H82V212H66V204H50V212H34V176H46V154H58Z" fill="#7b4bd1" stroke="${K}" stroke-width="4"/><path d="M42 180h10v24H42zM148 180h10v24h-10z" fill="#a983f0"/>`],
  ['cell', 'Giant battery', 40, `<rect x="152" y="112" width="20" height="10" fill="#a9bddb" stroke="${K}" stroke-width="4"/><path d="${px(142, 120, 42, 78, 6)}" fill="#46568f" stroke="${K}" stroke-width="4"/>${[0, 1, 2, 3].map((i) => `<rect class="cell" style="--i:${3 - i}" x="153" y="${130 + i * 16}" width="22" height="11"/>`).join('')}`],
  ['solar', 'Solar panels', 50, mirror(`<rect x="36" y="160" width="26" height="8" fill="#a9bddb" stroke="${K}" stroke-width="3.5"/><path d="${px(-14, 134, 54, 60, 5)}" fill="#2f6fd0" stroke="${K}" stroke-width="4"/><path d="M4 137V191M22 137V191M-11 154H37M-11 174H37" stroke="#8fe8ff" stroke-width="3"/>`)] ]);
SHOPS.robot.slots.splice(3, 0, { id: 'buddy', name: 'Buddies', at: 'buddy', items: [
  ['pup', 'Bit the pup', 40, `<g>${pic(['D....D..', 'SSSSSS..', 'SCSSCS.S', 'SSKKSSSS', '.SSSSSS.', '.S.S.S.S'], 180, 228, 6)}</g>`],
  ['drone', 'Buzz the drone', 40, `<g class="i-fly">${pic(['WWW..WWW', '.S....S.', '.SSSSSS.', '.SCSSCS.', '..SSSS..', '...RR...'], 16, 58, 6)}</g>`],
  ['ufo', 'Tiny saucer', 50, `<g class="i-fly">${pic(['...CCC...', '..CWCCC..', '.PPPPPPP.', 'PYPPYPPYP', '..PPPPP..'], 16, 52, 6)}</g>`],
  ['mini', 'Mini me', 60, pic(['..R..R..', '.WWWWWW.', '.WKKKKW.', '.WGKKGW.', '.WWWWWW.', 'S.BBBB.S', '..B..B..'], 182, 228, 6)] ] });
add('robot', 'gadget', [
  ['pad', 'Game pad', 25, `<path d="M62 160H138V166H144V192H130V186H70V192H56V166H62Z" fill="#eef4ff" stroke="${K}" stroke-width="4"/><path d="M72 166h7v7h7v7h-7v7h-7v-7h-7v-7h7z" fill="${K}" transform="translate(3 -3)"/><rect x="112" y="171" width="9" height="9" fill="#ff5d73"/><rect x="125" y="166" width="9" height="9" fill="#5cc8ff"/><rect x="95" y="174" width="12" height="4" fill="#46568f"/>`],
  ['keys', 'Synth', 35, `<path d="${px(54, 158, 92, 34, 5)}" fill="#ff8fc0" stroke="${K}" stroke-width="4"/><rect x="61" y="172" width="78" height="16" fill="#fff"/>${[70, 80, 95, 105, 115, 129].map((x) => `<rect x="${x}" y="172" width="5" height="10" fill="${K}"/>`).join('')}<path d="M64 164h8M78 164h8M92 164h8" stroke="#ffc53d" stroke-width="5"/>`] ]);
add('robot', 'led', [['aqua', 'Aqua', 15, '#5ff0d0'], ['coral', 'Coral', 15, '#ff9d86']]); add('robot', 'paint', [['lilac', 'Lilac', 20, '#cdb4ff'], ['cherry', 'Cherry', 30, '#e8596e'], ['snow', 'Snow', 25, '#f6f9ff']]);

const strap = (c, h) => `<path d="M52 146Q100 168 148 146" fill="none" stroke-width="13"/><path d="M52 146Q100 168 148 146" fill="none" stroke="${c}" stroke-width="7"/>${h}`;
add('trail', 'top', [
  ['berryh', 'Strawberry cap', 20, soft('<path d="M54 46Q54 16 100 8Q146 16 146 46Q100 62 54 46Z" fill="#f0525f"/><path d="M72 34l2 5M92 26l1 5M112 30l1 5M130 38l-1 5M84 45l1 4M106 44l1 4" stroke="#ffe9a8" stroke-width="4"/><path d="M100 14L74 22Q80 8 90 6Q88-4 100-8Q112-4 110 6Q120 8 126 22Z" fill="#6fbf5a"/>')],
  ['straw', 'Straw hat', 20, soft('<ellipse cx="100" cy="46" rx="76" ry="14" fill="#f3cf77"/><path d="M62 44Q60 8 100 8Q140 8 138 44Q100 56 62 44Z" fill="#f3cf77"/><path d="M62 34Q100 48 138 34L138 44Q100 56 62 44Z" fill="#12939a"/><path d="M76 16Q100 24 124 16M68 26Q100 36 132 26" fill="none" stroke-width="2.4" opacity=".4"/>') + soft(leaf(128, 38, -60, .8))],
  ['shellh', 'Spiral shell', 30, soft('<path d="M62 48Q56 4 100 2Q144 4 142 40Q142 54 128 54H70Q62 54 62 48Z" fill="#ffb38a"/><path d="M100 30q0-10 11-10q15 2 13 17q-4 14-22 14q-25-3-23-24q4-20 25-20" fill="none" stroke-width="5"/>')],
  ['hive', 'Honey hive', 40, soft('<path d="M58 50Q58 38 66 36Q62 24 74 20Q72 8 86 6Q100-6 114 6Q128 8 126 20Q138 24 134 36Q142 38 142 50Q100 62 58 50Z" fill="#ffc94d"/><path d="M66 36Q100 46 134 36M74 20Q100 30 126 20" fill="none" stroke-width="3"/><path d="M92 56V44a8 8 0 0 1 16 0v12Z" fill="#7a4a2b"/>')],
  ['tulip', 'Tulip bonnet', 30, soft('<path d="M54 52Q48 18 66 4Q78 12 84 20Q88 2 100-8Q112 2 116 20Q122 12 134 4Q152 18 146 52Q100 64 54 52Z" fill="#ff8fb5"/><path d="M84 20Q82 40 88 56M116 20Q118 40 112 56" fill="none" stroke-width="3" opacity=".6"/>')] ]);
add('trail', 'neck', [
  ['tie', 'Moss bow tie', 15, soft('<path d="M100 160L70 144Q62 160 70 178Z" fill="#6fb857"/><path d="M100 160L130 144Q138 160 130 178Z" fill="#6fb857"/>' + dot(100, 160, 8, '#a5e08a'))],
  ['medal', 'Trail medal', 35, soft(strap('#f0604f', `<path d="M90 158L84 176H116L110 158Z" fill="#fff"/>${dot(100, 182, 15, '#ffd95e')}<path d="M100 173l3 6 6 1-5 4 1 7-5-3-5 3 1-7-5-4 6-1z" fill="#fff" stroke-width="2"/>`))],
  ['bandana', 'Dotted bandana', 20, soft('<path d="M50 144Q100 162 150 144Q142 160 122 168L100 196L78 168Q58 160 50 144Z" fill="#5b8bd9"/><path d="M80 160h.1M100 164h.1M120 160h.1M91 175h.1M109 175h.1" stroke="#fff" stroke-width="6"/>')] ]);
add('trail', 'back', [
  ['brolly', 'Leaf umbrella', 35, soft('<path d="M164 196V84" stroke-width="10"/><path d="M164 196V84" stroke="#b07a48" stroke-width="4"/><path d="M108 92Q112 48 164 44Q216 48 220 92Q206 82 192 92Q178 82 164 92Q150 82 136 92Q122 82 108 92Z" fill="#7ccf68"/><path d="M164 46V90M164 46Q138 60 136 90M164 46Q190 60 192 90" fill="none" stroke="#3f8f49" stroke-width="2.6"/>')],
  ['kite', 'Diamond kite', 40, `<g class="i-fly">${soft('<path d="M8 96Q30 130 60 150" fill="none" stroke-width="2.6"/><path d="M4 10L34 46L6 94L-22 48Z" fill="#ff8f6b"/><path d="M4 10V94M-22 48L34 46" stroke-width="2.6"/><path d="M4 10L34 46H4Z" fill="#ffd95e" stroke-width="2.6"/>')}</g>`],
  ['fairy', 'Petal wings', 50, `<g class="i-wing">${mirror(soft('<path d="M78 146Q26 60-10 90Q-20 128 78 156Z" fill="#ffb3cd"/><path d="M78 156Q10 140-4 178Q10 206 80 170Z" fill="#ffd3e2"/><path d="M66 140Q34 104 10 100M66 162Q32 162 14 178" fill="none" stroke="#e5709a" stroke-width="3"/>'))}</g>`] ]);
add('trail', 'buddy', [
  ['bee', 'Hum the bee', 40, `<g class="i-fly">${soft('<ellipse cx="14" cy="18" rx="8" ry="12" fill="#dff6ff" transform="rotate(-25 14 18)"/><ellipse cx="30" cy="18" rx="8" ry="12" fill="#dff6ff" transform="rotate(25 30 18)"/><ellipse cx="22" cy="36" rx="20" ry="14" fill="#ffd04d"/><path d="M20 23V49M30 25V47" stroke-width="6"/>' + dot(9, 34, 2.2, E, 'stroke="none"'))}</g>`],
  ['duck', 'Puddle the duckling', 45, soft('<path d="M156 206Q160 226 180 226Q204 226 204 206Q196 212 188 206Q192 186 176 184Q160 186 162 202Z" fill="#ffe066"/><path d="M164 196L150 200L163 205Z" fill="#ff9148"/><path d="M180 212q8 4 14-2" fill="none" stroke-width="3"/>' + dot(171, 195, 2.4, E, 'stroke="none"'))],
  ['frog', 'Plop the frog', 45, soft(`${dot(170, 194, 8, '#8fd66f')}${dot(194, 194, 8, '#8fd66f')}<path d="M156 226Q152 198 182 197Q212 198 208 226Z" fill="#8fd66f"/><path d="M172 211q10 7 20 0" fill="none" stroke-width="3"/>${dot(170, 194, 2.6, E, 'stroke="none"')}${dot(194, 194, 2.6, E, 'stroke="none"')}`)] ]);
add('trail', 'gadget', [
  ['pie', 'Berry pie', 25, soft('<path d="M62 168H138L128 194H72Z" fill="#a9b7c4"/><path d="M58 168Q60 146 100 146Q140 146 142 168Q134 174 126 168Q117 175 108 168Q100 175 92 168Q83 175 74 168Q66 174 58 168Z" fill="#e9b05e"/><path d="M80 154l8 7M98 151l5 9M116 154l-3 7" stroke="#a83a55" stroke-width="4.5"/>')],
  ['lute', 'Little drum', 30, soft('<path d="M64 156V186Q100 200 136 186V156Z" fill="#f0604f"/><path d="M64 160L80 190L100 164L120 190L136 160" fill="none" stroke="#ffe9a8" stroke-width="3.4"/><ellipse cx="100" cy="156" rx="36" ry="9" fill="#fff6dc"/>')] ]);
add('trail', 'paint', [['mint', 'Mint', 20, '#66d3b0'], ['peach', 'Peach', 20, '#ffb08a'], ['lemon', 'Lemon', 25, '#f7cf46'], ['bubble', 'Bubblegum', 30, '#ff8fc8']]);

// The Yard gets new things too: extra hats, and three new kinds
SHOPS.yard = { title: 'The Yard shop', slots: [
  { id: 'hat', name: 'Hats', at: 'head', items: [
    ['chef', 'Chef hat', 25, soft('<path d="M68 46V30Q46 26 52 8Q60-8 78-2Q86-18 104-16Q122-16 126-2Q146-6 150 10Q152 26 132 30V46Q100 56 68 46Z" fill="#fff"/><path d="M68 34Q100 44 132 34M86 6V24M112 4V22" fill="none" stroke-width="2.6" opacity=".5"/>')],
    ['cowboy', 'Cowboy hat', 30, soft('<path d="M24 34Q34 56 100 54Q166 56 176 34Q150 46 136 42Q136 6 118 4Q108 4 100 12Q92 4 82 4Q64 6 64 42Q50 46 24 34Z" fill="#b9793f"/><path d="M64 34Q100 48 136 34V43Q100 55 64 43Z" fill="#e5486b"/><path d="M100 36l2.6 5.4 6 .6-4.4 4" fill="#ffd95e" stroke-width="2"/>')],
    ['froggy', 'Frog hood', 35, soft(`${dot(72, 22, 16, '#8fd66f')}${dot(128, 22, 16, '#8fd66f')}<path d="M44 62Q48 22 100 20Q152 22 156 62Q128 44 100 44Q72 44 44 62Z" fill="#8fd66f"/>${dot(72, 20, 8, '#fff', 'stroke-width="2.6"')}${dot(128, 20, 8, '#fff', 'stroke-width="2.6"')}${dot(73, 21, 3.4, E, 'stroke="none"')}${dot(127, 21, 3.4, E, 'stroke="none"')}<path d="M90 33q10 6 20 0" fill="none" stroke-width="3"/>`)],
    ['cake', 'Birthday cake', 45, soft('<path d="M60 22H140V48Q100 58 60 48Z" fill="#ffe2b8"/><path d="M58 24Q58 8 100 8Q142 8 142 24V32Q134 40 126 32Q118 42 110 32Q100 42 90 32Q82 42 74 32Q66 40 58 32Z" fill="#ff9ec4"/><path d="M80 9V-8M100 7V-10M120 9V-8" stroke="#5cbcf5" stroke-width="7"/><path d="M80-14v-3M100-16v-3M120-14v-3" stroke="#ffb21e" stroke-width="7"/>')],
    ['pirate', 'Pirate hat', 45, soft('<path d="M36 48Q44 14 70 18Q84-6 100-6Q116-6 130 18Q156 14 164 48Q132 34 100 36Q68 34 36 48Z" fill="#3a3350"/><path d="M40 47Q68 34 100 36Q132 34 160 47" fill="none" stroke="#ffd04d" stroke-width="4"/><path d="M90 24a10 10 0 1 1 20 0l-3 6H93Z" fill="#fff" stroke-width="2.4"/><path d="M96 21h.1M104 21h.1" stroke-width="5"/>')] ] },
  { id: 'neck', name: 'Neck', at: 'neck', isNew: true, items: [
    ['wool', 'Striped scarf', 15, soft('<path d="M110 152L128 196L108 200L96 156Z" fill="#5cbcf5"/><path d="M106 172l14-4M110 186l14-4" stroke="#fff" stroke-width="5"/><path d="M58 138Q100 162 142 138L146 154Q100 178 54 154Z" fill="#5cbcf5"/><path d="M74 148l-3 13M92 154l-1 14M110 154l1 14M127 148l3 13" stroke="#fff" stroke-width="5"/>')],
    ['bowtie', 'Bow tie', 15, soft('<path d="M100 154L74 140Q66 154 74 170Z" fill="#ff5f8f"/><path d="M100 154L126 140Q134 154 126 170Z" fill="#ff5f8f"/>' + dot(100, 154, 7, '#ff9dbb'))],
    ['pearls', 'Pearl necklace', 30, soft([[66, 146], [76, 153], [88, 158], [100, 160], [112, 158], [124, 153], [134, 146]].map(([x, y]) => dot(x, y, 6.6, '#fffaf0', 'stroke-width="2.6"')).join(''))],
    ['gold', 'Gold medal', 50, soft('<path d="M76 142L94 172H106L124 142" fill="none" stroke-width="12"/><path d="M76 142L94 172H106L124 142" fill="none" stroke="#5c7cfa" stroke-width="6"/>' + dot(100, 180, 15, '#ffd04d') + '<path d="M97 175l4-3v16" fill="none" stroke-width="3.6"/>')] ] },
  { id: 'back', name: 'Back', at: 'back', isNew: true, items: [
    ['bag', 'School bag', 25, soft('<path d="M36 128Q36 116 52 116H148Q164 116 164 128V196Q164 208 150 208H50Q36 208 36 196Z" fill="#ff7a6b"/><path d="M36 150H52M148 150H164M84 116q0-14 16-14t16 14" fill="none"/>')],
    ['angel', 'Angel wings', 45, `<g class="i-wing">${mirror(soft('<path d="M72 146Q50 92 4 92Q-12 98-2 112Q-14 118 0 130Q-6 140 10 146Q8 158 24 160Q30 176 74 166Z" fill="#fff"/><path d="M-2 112Q24 108 40 122M0 130Q24 126 42 138M10 146Q28 144 46 152" fill="none" stroke-width="2.6" opacity=".55"/>'))}</g>`],
    ['flutter', 'Butterfly wings', 45, `<g class="i-wing">${mirror(soft('<path d="M76 148Q34 74-4 88Q-18 134 76 160Z" fill="#a983f0"/><path d="M76 160Q14 152 6 188Q26 214 80 172Z" fill="#ff9ec4"/>' + dot(20, 112, 9, '#ffe066', 'stroke-width="2.6"') + dot(32, 186, 6, '#fff', 'stroke-width="2.6"')))}</g>`],
    ['balloons', 'Balloons', 40, `<g class="i-fly">${soft('<path d="M150 170Q170 120 168 66M150 170Q196 130 198 90M150 170Q150 110 140 40" fill="none" stroke-width="2.6"/><ellipse cx="140" cy="16" rx="19" ry="24" fill="#5cbcf5"/><ellipse cx="172" cy="40" rx="19" ry="24" fill="#ff7a9f"/><ellipse cx="202" cy="66" rx="19" ry="24" fill="#ffd04d"/><path d="M132 6q3-6 8-6M164 30q3-6 8-6M194 56q3-6 8-6" fill="none" stroke="#fff" stroke-width="4"/>')}</g>`] ] },
  { id: 'buddy', name: 'Buddies', at: 'buddy', isNew: true, items: [
    ['chick', 'Peep the chick', 40, soft(`<path d="M178 192q-3-9 4-13" fill="none"/>${dot(182, 209, 18, '#ffe066')}<path d="M178 211h9l-4.5 6Z" fill="#ff9148" stroke-width="2.6"/><path d="M165 211q-7 2-6 9M199 211q7 2 6 9" fill="none"/>${eyes2(182, 205, 7, 2.4)}`)],
    ['kitty', 'Bean the kitten', 50, soft(`<path d="M202 222q14-6 8-22" fill="none" stroke-width="10"/><path d="M202 222q14-6 8-22" fill="none" stroke="#b9b4c6" stroke-width="4"/><path d="M157 212Q155 194 162 182L173 190H191L202 182Q209 194 207 212Q205 228 182 228Q159 228 157 212Z" fill="#c9c3d8"/><path d="M170 218q12 9 24 0" fill="none" stroke="#fff" stroke-width="5" opacity=".0"/>${eyes2(182, 205, 8, 2.6)}<path d="M178 212q2 3 4 0q2 3 4 0" fill="none" stroke-width="2.6"/>`)],
    ['bowl', 'Goldie in a bowl', 45, soft('<path d="M164 190H200Q214 204 206 220Q202 228 192 228H172Q162 228 158 220Q150 204 164 190Z" fill="#dff6ff"/><path d="M156 204Q182 210 208 204Q210 214 206 220Q202 228 192 228H172Q162 228 158 220Q154 212 156 204Z" fill="#8fd3f5" stroke="none"/><g class="i-swim"><path d="M190 216l9-6v12Z" fill="#ff9148" stroke-width="2.4"/><ellipse cx="182" cy="216" rx="10" ry="6.5" fill="#ff9148" stroke-width="2.4"/></g><path d="M164 190H200" stroke-width="5"/>')],
    ['flit', 'Flit the butterfly', 40, `<g class="i-fly">${soft('<path d="M22 34Q8 10-4 20Q-8 34 22 38Q-2 40 4 54Q16 58 22 38Z" fill="#7fb4ff"/><path d="M22 34Q36 10 48 20Q52 34 22 38Q46 40 40 54Q28 58 22 38Z" fill="#7fb4ff"/><path d="M22 26V52" stroke-width="6"/><path d="M22 26q-4-8-9-9M22 26q4-8 9-9" fill="none" stroke-width="2.4"/>')}</g>`] ] },
] };
SHOPS.bin = { title: 'Binary parts', slots: [
  { id: 'top', name: 'Tops', at: 'head', items: [
    ['aerial', 'Antenna', 15, art1('<path d="M100 95V58" fill="none"/><circle cx="100" cy="52" r="6" fill="var(--ledc)"/>')],
    ['sink', 'Heat sink', 20, art1('<path d="M58 95V66H66V84H76V66H84V84H96V66H104V84H116V66H124V84H134V66H142V95Z"/>')],
    ['fan', 'Fan', 25, art1('<rect x="72" y="42" width="56" height="53" rx="5"/><circle cx="100" cy="68" r="21"/><g class="i-fan"><path d="M100 68Q92 52 101 49Q110 54 100 68ZM100 68Q118 66 118 75Q109 82 100 68ZM100 68Q92 84 84 77Q84 68 100 68Z" fill="var(--ln)" stroke="none"/></g>')],
    ['crown', 'Crown', 40, art1('<path d="M72 95L68 62L86 78L100 54L114 78L132 62L128 95Z"/>')], ['cap', 'Cap', 20, art1('<path d="M66 95Q66 62 100 62Q134 62 134 95ZM134 95H156"/>')],
    ['bulb', 'Idea', 25, art1('<path d="M90 88Q78 78 78 64Q78 44 100 44Q122 44 122 64Q122 78 110 88V95H90Z"/><path d="M94 70L100 64L106 70" fill="none"/>')],
    ['plug', 'Plug', 20, art1('<path d="M82 95V74H118V95ZM91 74V58M109 74V58"/>')], ['flag', 'Flag', 20, art1('<path d="M88 95V44" fill="none"/><path d="M88 46H122L114 57L122 68H88Z" fill="var(--ledc)"/>')] ] },
  { id: 'mark', name: 'Marks', at: 'head', items: [['heart', 'Heart', 'M142 118l-8-8q-2-6 4-7l4 3l4-3q6 1 4 7Z'], ['star', 'Star', 'M142 101l2.6 6l6.4.6l-5 4.4l1.6 6.4l-5.6-3.4l-5.6 3.4l1.6-6.4l-5-4.4l6.4-.6Z'], ['bolt', 'Bolt', 'M144 101l-9 11h6l-2 9l10-12h-6Z'], ['plus', 'Plus', 'M139 102h6v6h6v6h-6v6h-6v-6h-6v-6h6Z'], ['moon', 'Moon', 'M145 101a9.5 9.5 0 1 0 6 14a8 8 0 0 1-6-14Z'], ['drop', 'Drop', 'M142 100q9 11 6 15q-6 6-12 0q-3-4 6-15Z'], ['tri', 'Play', 'M136 102l14 8.500l-14 8.500Z'], ['hash', 'Square', 'M134 102h16v16h-16Z']].map(([id, name, d], i) => [id, name, 10 + i * 5, `<path d="${d}" fill="var(--ledc)"/>`]) },
  { id: 'frame', name: 'Frames', at: 'neck', items: [['double', 'Double line', 25, `<rect x="48" y="102" width="104" height="104" rx="5" fill="none" stroke="var(--on)" stroke-width="2"/>`], ['corners', 'Corners', 25, `<path d="M50 122V104H68M132 104H150V122M150 186V204H132M68 204H50V186" fill="none" stroke="var(--on)" stroke-width="3"/>`], ['screen', 'Screen', 30, '<rect x="52" y="120" width="96" height="70" rx="6" fill="none" stroke="var(--on)" stroke-width="2"/>'], ['shade', 'Two-tone', 30, '<path d="M43.500 166H156.500V204Q156.500 210.500 150 210.500H50Q43.500 210.500 43.500 204Z" fill="var(--ledc)" opacity=".28"/>']] },
  { id: 'buddy', name: 'Buddies', at: 'buddy', items: [['cursor', 'Cursor', 20, '<rect class="i-caret" x="178" y="184" width="9" height="28" fill="var(--ln)"/>'], ['bit', 'A little bit', 30, art1('<rect x="172" y="186" width="26" height="26" rx="4"/><path d="M181 195V202M189 195V202"/>')], ['cat', 'One-line cat', 45, art1('<path d="M172 212V186L179 192H190L197 186V212Z"/><path d="M181 199V202M188 199V202M197 208Q206 206 204 196"/>')], ['cell', 'Battery', 25, art1('<rect x="176" y="182" width="20" height="30" rx="3"/><path d="M182 178H190"/><rect x="180" y="196" width="12" height="12" fill="var(--ledc)" stroke="none"/>')] ] },
  { id: 'led', name: 'Colour', color: '--ledc', items: [['blue', 'Blue', 10, '#3b6cff'], ['red', 'Red', 10, '#f0483e'], ['green', 'Green', 10, '#1fae6a'], ['amber', 'Amber', 15, '#f0a020'], ['pink', 'Pink', 15, '#ef5da8'], ['violet', 'Violet', 15, '#8a5cf0'], ['cyan', 'Cyan', 20, '#19b3cf'], ['mono', 'No colour', 25, 'var(--ln)']] },
] };

/* ---------- tools of a world ---------- */
// They take the place of the tool a pal has everywhere (face.js) while it is in that world. prop: the class of that tool in pet.js.
// The last three are held in a raised hand, so they are drawn standing on 0,0 and turned over.
const held = (g) => `<g transform="translate(141 186) rotate(180)">${g}</g>`, stick = `<rect x="-3.5" y="-24" width="7" height="24" fill="#a9bddb" stroke="${K}" stroke-width="3.5"/>`;
const heldPic = (rows, bottom, s, under = '') => held(under + pic(rows, 0, bottom, s)), twig = (c = '#b07a48', y = -18) => ln(`M0 0V${y}`, c, 5);
const tools = (world, all) => SHOPS[world].slots.push(...Object.entries({ book: 'p-read', glass: 'p-search', hammer: 'p-edit', flash: 'p-web' }).map(([id, prop]) => ({ id, prop, name: `World ${id}`, at: 'tool', items: all[id] })));
tools('robot', {
  book: [
    ['manual', 'Game manual', 20, `<path d="${px(62, 150, 76, 44, 5)}" fill="#ff5d73" stroke="${K}" stroke-width="4"/><rect x="98" y="152" width="4" height="40" fill="${K}"/>${pic(['Y.Y', 'YYY', '.Y.'], 119, 182, 6)}<path d="M71 163h18M71 172h12M71 181h18" stroke="#fff" stroke-width="4"/>`],
    ['datapad', 'Data pad', 25, `<path d="${px(66, 146, 68, 48, 6)}" fill="#46568f" stroke="${K}" stroke-width="4"/><rect x="74" y="153" width="52" height="32" fill="#0a1330"/><path d="M79 161h30M79 169h40M79 177h22" stroke="#7ff0ff" stroke-width="4"/>`],
    ['floppy', 'Floppy disk', 30, `<path d="${px(75, 145, 50, 50, 5)}" fill="#5b3fc4" stroke="${K}" stroke-width="4"/><rect x="87" y="147" width="26" height="15" fill="#a9bddb"/><rect x="103" y="149" width="6" height="10" fill="${K}"/><rect x="83" y="171" width="34" height="20" fill="#eef4ff"/><path d="M88 178h24M88 185h16" stroke="#ff5d73" stroke-width="3"/>`] ],
  glass: [
    ['pixlens', 'Pixel lens', 20, heldPic(['.YYY.', 'YCWCY', 'YWCCY', 'YCCCY', '.YYY.'], -18, 6.5, stick)],
    ['magnet', 'Bug magnet', 25, heldPic(['SS.SS', 'RR.RR', 'RR.RR', 'RRRRR', '.RRR.'], -16, 6.5, stick)],
    ['radar', 'Radar', 30, heldPic(['.GGG.', 'GKKWG', 'GKWKG', 'GKKKG', '.GGG.'], -18, 6.5, stick)] ],
  hammer: [
    ['smash', 'Pixel hammer', 20, heldPic(['SSSSSS', 'WSSSSD', 'SSSSSD'], -22, 7, stick)],
    ['spanner', 'Pixel spanner', 25, heldPic(['S...S', 'S...S', 'SSSSS', '.SSS.'], -18, 6.5, stick)],
    ['sword', 'Pixel sword', 40, heldPic(['..W..', '..W..', '..W..', '..W..', '..W..', 'YYYYY', '..O..'], 0, 7)] ],
  flash: [
    ['laser', 'Laser pointer', 20, heldPic(['RR', 'SS', 'DD', 'DD', 'DD'], 0, 8)],
    ['beacon', 'Beacon', 30, held(`${stick}<g class="i-siren">${pic(['.YYY.', 'YYWYY', 'YYWYY', '.OOO.'], 0, -20, 7)}</g>`)],
    ['signal', 'Signal booster', 35, heldPic(['C...C', '.C.C.', '..W..', '..S..', '..S..', '.DDD.'], 0, 7.5)] ],
});
tools('trail', {
  book: [
    ['journal', 'Leaf journal', 20, soft('<path d="M62 152Q82 146 100 154Q118 146 138 152V190Q118 184 100 192Q82 184 62 190Z" fill="#7ccf68"/><path d="M100 154V192" fill="none"/><path d="M71 163l18 2M71 172l14 2" stroke="#fff" fill="none" opacity=".8"/>' + leaf(110, 176, -25, .5, '#d5f2a8'))],
    ['birch', 'Birch scroll', 25, soft('<path d="M70 150H130V192H70Z" fill="#f7e3b0"/><path d="M82 162H118M82 171H108M82 180H114" fill="none" stroke-width="3" opacity=".5"/><rect x="60" y="146" width="13" height="50" rx="6" fill="#b07a48"/><rect x="127" y="146" width="13" height="50" rx="6" fill="#b07a48"/>')],
    ['stars', 'Star chart', 35, soft('<path d="M62 150L100 156L138 150V188L100 194L62 188Z" fill="#46539c"/><path d="M100 156V194" fill="none" stroke-width="2.6"/><path d="M72 164L84 172L80 182M112 180L118 166L129 172" fill="none" stroke="#c9d6ff" stroke-width="2.4"/>' + [[72, 164], [84, 172], [80, 182], [112, 180], [118, 166], [129, 172]].map(([x, y]) => dot(x, y, 2.8, '#ffe66d', 'stroke="none"')).join(''))] ],
  glass: [
    ['dew', 'Dewdrop lens', 20, held(twig('#6fb857') + soft(`${leaf(2, -12, -25, .42)}${dot(0, -33, 15, '#d3f5ff')}<path d="M-7-37q2-5 8-5" fill="none" stroke="#fff"/>`))],
    ['amber', 'Amber lens', 30, held(twig() + soft('<path d="M-15-34Q-12-50 2-50Q16-48 16-33Q12-17-2-17Q-15-20-15-34Z" fill="#ffbe4d"/><ellipse cx="1" cy="-33" rx="4" ry="5.5" fill="#7a4a2b" stroke="none"/><path d="M-5-37l3 2M-5-30l3-1M7-37l-3 2M7-30l-3-1" stroke-width="2"/><path d="M-9-39q3-6 8-6" fill="none" stroke="#fff" stroke-width="3"/>'))],
    ['shell', 'Shell lens', 30, held(twig('#f7dcb4') + soft('<path d="M0-14Q-24-28-16-42Q-10-54 0-50Q10-54 16-42Q24-28 0-14Z" fill="#ffb3cd"/><path d="M0-16V-48M-2-17L-12-42M2-17L12-42" fill="none" stroke-width="2.4" opacity=".55"/>'))] ],
  hammer: [
    ['stone', 'Stone hammer', 20, held(twig('#b07a48', -34) + soft('<path d="M-20-30Q-22-46-8-47H12Q23-44 20-30Q14-23 0-24Q-16-23-20-30Z" fill="#a9b7c4"/><path d="M-5-24L5-46M5-24L-5-46" fill="none" stroke="#f3cf77"/>'))],
    ['cone', 'Pine cone mallet', 25, held(twig('#b07a48', -30) + soft('<ellipse cx="0" cy="-35" rx="22" ry="13" fill="#a8683a"/><path d="M-14-44Q-8-35-14-26M-5-47Q2-35-5-23M5-47Q12-35 5-23" fill="none" stroke-width="2.6"/>'))],
    ['toadstool', 'Toadstool mallet', 35, held(twig('#fff6dc', -28) + soft(`<path d="M-24-26Q-22-52 0-52Q22-52 24-26Q0-18-24-26Z" fill="#f0525f"/>${dot(-10, -35, 4, '#fff', 'stroke="none"')}${dot(4, -43, 4.5, '#fff', 'stroke="none"')}${dot(13, -32, 3.4, '#fff', 'stroke="none"')}`))] ],
  flash: [
    ['torch', 'Little torch', 20, held(twig('#b07a48', -22) + soft('<g class="i-glow"><path d="M-10-24Q-16-38-3-54Q0-46 5-46Q14-34 9-24Q0-18-10-24Z" fill="#ff9148"/><path d="M-4-24Q-6-33 1-40Q7-31 4-24Z" fill="#ffe66d" stroke="none"/></g>'))],
    ['glowcap', 'Glow mushroom', 25, held(soft('<path d="M-5 0Q-3-14-5-26H5Q3-14 5 0Z" fill="#fff6dc"/><path d="M-19-24Q-16-46 0-46Q16-46 19-24Q0-18-19-24Z" fill="#7ff0d8"/>' + dot(-7, -32, 3, '#fff', 'stroke="none"') + dot(6, -36, 3.4, '#fff', 'stroke="none"')))],
    ['jar', 'Firefly jar', 35, held(soft(`<path d="M-13-6V-34Q-13-40-8-41H8Q13-40 13-34V-6Q13 0 7 0H-7Q-13 0-13-6Z" fill="#dff6ff"/><rect x="-10" y="-49" width="20" height="8" rx="3" fill="#b07a48"/><g class="i-glow">${dot(-4, -26, 5, '#ffe66d', 'stroke="none"')}${dot(5, -14, 4, '#ffe66d', 'stroke="none"')}</g>`))] ],
});

// what only one kind of pal can wear
for (const [w, shelves] of Object.entries(KIND_ITEMS)) for (const [slot, all] of Object.entries(shelves)) for (const [kind, item] of Object.entries(all)) SHOPS[w].slots.find((s) => s.id === slot).items.push([...item, kind]);

const slotOf = (world, slot) => (Object.hasOwn(SHOPS, world) ? SHOPS[world] : null)?.slots.find((s) => s.id === slot);
export const itemOf = (world, slot, id) => slotOf(world, slot)?.items.find((i) => i[0] === id) || null;
// Does it fit this pal? (its palette number tells its kind; things without a kind fit everybody)
export const itemFits = (world, slot, id, palette) => { const kind = itemOf(world, slot, id)?.[4]; return !kind || kind === kindOf(world, palette); };
export const itemKnown = (key) => { const [w, s, id, more] = String(key).split(':'); return more === undefined && !!itemOf(w, s, id); };   // "world:slot:id", how bought things are remembered
// What a pal wears: { robot: { top: 'siren' }, … }. Anything that is not (or no longer) sold is left out.
export function cleanGear(gear) {
  const out = {};
  for (const [w, shop] of Object.entries(SHOPS)) for (const s of shop.slots) { const id = gear?.[w]?.[s.id]; if (typeof id === 'string' && itemOf(w, s.id, id)) (out[w] ||= {})[s.id] = id; }
  return out;
}
export const YARD_HATS = SHOPS.yard.slots.find((s) => s.id === 'hat').items;    // worn as a normal hat, instead of one of the others

// What a theme costs. The first theme of a world comes with the world, and your own theme files are free.
export const THEME_PRICE = 60;
// What the next world costs when you have this many: the first one is free, then every one costs twice as much as the one before
export const worldPrice = (have) => (have ? 100 * 2 ** (have - 1) : 0);
