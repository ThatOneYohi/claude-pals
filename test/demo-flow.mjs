// Try the idea of a workflow: the manager plans who does what and when, you approve it, and the pals start in turn: node test/demo-flow.mjs
// A page with fake pals. No server, no Claude and nothing of yours: it makes one file from demo-flow.html with the app's own drawings and styles, and opens it.
// To only make the file: node test/demo-flow.mjs <file>
import { readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LOOKS, lookVars, petSVG } from '../public/pet.js';
import yard from '../public/world-yard.js';

const here = path.dirname(fileURLToPath(import.meta.url)), read = (...f) => readFileSync(path.join(here, ...f), 'utf8');
const css = ['style', 'manager', 'menus', 'worlds', 'yard', 'wheel'].map((f) => read('..', 'public', `${f}.css`)).join('\n') + read('..', 'themes', 'meadow.css');
let scene = ''; yard.build({ set innerHTML(html) { scene = html; }, insertAdjacentHTML() {} });   // (the meadow only, not the night and the beach)
const PALS = [['pip', 8], ['mo', 3], ['zed', 2]];
const looks = Object.fromEntries(PALS.map(([id, n]) => [id, { svg: petSVG(LOOKS[n], id, { faces: false }), vars: lookVars(LOOKS[n]), species: LOOKS[n].species, outfit: LOOKS[n].boy ? 'tee' : 'dress' }]));
const places = { wide: yard.place(720, 390, 0), small: yard.place(372, 290, 0) };
const js = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const wheel = read('..', 'public', 'wheel.js').replace(/^export /gm, '').replace(/^const el = /m, 'const wheelEl = ').replace(/\bel\(/g, 'wheelEl(');   // the app's own action wheel, in a page without modules
const parts = { '/*WHEEL*/': wheel, '/*CSS*/': css, '<!--SCENE-->': scene, '/*LOOKS*/': `const LOOKS = ${js(looks)}, PLACES = ${js(places)};` };
const page = Object.entries(parts).reduce((html, [mark, text]) => html.replace(mark, () => text), read('demo-flow.html'));

const out = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'claude-pals-demo-flow.html'));
writeFileSync(out, page);
console.log(`\n➡️ The workflow demo (fake pals, no Claude)\n\n   ${pathToFileURL(out)}\n`);
if (!process.argv[2] && process.platform === 'darwin') spawn('open', [out], { stdio: 'ignore' });
