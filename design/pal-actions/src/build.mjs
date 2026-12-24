// Builds the self-contained mockups: node design/pal-actions/src/build.mjs
// A finished design: it was built from the app as it was before there were worlds, and no longer builds from today's files. The built pages still work.
// It copies the real pal art and styles out of public/ and themes/, so the mockups look like the app. No dependencies.
import { readFileSync as read, writeFileSync } from 'node:fs';
import path from 'node:path';
const here = import.meta.dirname, root = path.join(here, '../../..'), pub = (f) => read(path.join(root, 'public', f), 'utf8'), src = (f) => read(path.join(here, f), 'utf8');

const mod = (name) => {                                                        // an ES module -> an object, so everything fits in one <script>
  const names = [];
  const code = pub(`${name}.js`).replace(/^import (\{.*?\}) from '\.\/(\w+)\.js';$/gm, (_, what, from) => `const ${what} = M_${from};`)
    .replace(/^export (const|function) (\w+)/gm, (_, kind, n) => { names.push(n); return `${kind} ${n}`; });
  return `const M_${name} = (() => {\n${code}\nreturn { ${names.join(', ')} };\n})();`;
};
const cut = (file, re) => { const m = re.exec(pub(file)); if (!m) throw new Error(`Not found in ${file}: ${re}`); return m[0]; };
const art = [cut('app.js', /^const HOUSES = \{[\s\S]*?^\};/m), cut('app.js', /^const MAILBOX = .*$/m), "const INK = '#23202e';", cut('manager.js', /^const HAND = `[\s\S]*?`;/m)].join('\n');
const stock = `const STOCK = (() => {\n${cut('app.js', /^const HATS = \[[\s\S]*?^\];/m)}\n${cut('app.js', /^const OUTFITS = \[[\s\S]*?^\];/m)}\nreturn { HATS, OUTFITS };\n})();\n`;   // what the real shop sells
const css = [...['style.css', 'sky.css', 'shopfront.css', 'manager.css', 'news.css'].map(pub), read(path.join(root, 'themes/meadow.css'), 'utf8'), src('base.css')].join('\n');
const js = [...['face', 'pet', 'fence', 'helpers', 'shopfront'].map(mod), art, src('base.js')].join('\n');

for (const [file, title, code] of [['a-wheel', 'A · Action wheel', 'wheel'], ['b-card', 'B · Character card', 'card'], ['c-world', 'C · Carry and give', 'world']]) {
  const html = src('page.html').replace('{{title}}', () => title).replace('{{css}}', () => css + src(`${code}.css`) + (code === 'wheel' ? src('hire.css') + src('shop.css') + src('keys.css') : '')).replace('{{js}}', () => (js + '\n' + src(`${code}.js`) + (code === 'wheel' ? stock + src('hire.js') + src('shop.js') + src('keys.js') : '')).replaceAll('</script', '<\\/script'));
  writeFileSync(path.join(here, '..', `${file}.html`), html);
  console.log(`${file}.html`, Math.round(html.length / 1024), 'KB');
}
