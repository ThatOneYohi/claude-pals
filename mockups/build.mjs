// Puts the app's real pals and styles into the mockup, so worlds.html opens on its own: node mockups/build.mjs
import { readFileSync as read, writeFileSync } from 'node:fs';
const at = (f) => new URL(f, import.meta.url), text = (f) => read(at(f), 'utf8');
const js = ['face.js', 'pet.js', 'plane.js'].map((f) => text(`../public/${f}`).replace(/^import .*$/gm, '').replace(/^export /gm, '')).join('\n');
writeFileSync(at('worlds.html'), text('worlds.src.html').replace('/*APP_CSS*/', () => text('../themes/meadow.css') + text('../public/style.css')).replace('/*APP_JS*/', () => js));
