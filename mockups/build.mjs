// Puts the app's real pals and styles into the mockup, so worlds.html opens on its own: node mockups/build.mjs
import { readFileSync as read, writeFileSync } from 'node:fs';
const at = (f) => new URL(f, import.meta.url), text = (f) => read(at(f), 'utf8');
const js = ['face.js', 'pet.js', 'plane.js', 'helpers.js', 'sky.js'].map((f) => text(`../public/${f}`).replace(/^import .*$/gm, '').replace(/^export /gm, '')).join('\n');
// the app's own houses, shop and hand
const cut = (f, re) => text(`../public/${f}`).match(re)[0];
const town = `${cut('app.js', /^const HOUSES = \{[\s\S]*?^\};/m)}\n${cut('shopfront.js', /^const INK[\s\S]*?^<\/svg>`;/m)}\n${cut('manager.js', /^const HAND = `[\s\S]*?^<\/svg>.*`;/m)}`;
writeFileSync(at('worlds.html'), text('worlds.src.html').replace('/*APP_CSS*/', () => text('../themes/meadow.css') + ['night', 'beach', 'autumn'].map((n) => text(`../themes/${n}.css`).replace(':root', `body[data-world="yard"][data-theme="${n}"]`)).join('\n') + ['style', 'shopfront', 'manager'].map((f) => text(`../public/${f}.css`)).join('\n')).replace('/*APP_JS*/', () => `${js}\n${town}`));
