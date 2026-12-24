// The 🎨 Theme button. A theme is one .css file. The server says which ones there are and which one is on,
// and tells us again when a file is added, replaced or edited.

import { enter, world, WORLDS } from './worlds.js';
import { through } from './portal.js';
import { weatherOn } from './weather.js';

const $ = (id) => document.getElementById(id);
let look = { theme: '', themes: [], version: '', folder: '', weather: true }, choose = () => {}, onError = () => {}, weather = () => {}, portal = () => {}, shop = () => {};
let current = $('theme').getAttribute('href'), trying = null;                   // trying: the theme you are having a look at

export function setupThemes(opts) { ({ choose, onError, weather, portal, shop } = opts); }

// Have a look at a theme (or a world, by its first theme) without choosing it (null: back to your own). settle: it is yours now, so stay.
export function tryTheme(id) { trying = id; show(id || look.theme); }
// This world's themes, for the shop. price: 0 when it is yours
export const themesHere = () => look.themes.filter((t) => (t.world || 'yard') === world().id).map((t) => ({ ...t, on: t.id === (trying || look.theme) }));
export { choose as chooseTheme };
export function settle() { trying = null; }

export function applyTheme(ev) {
  const same = ev.theme === look.theme;
  look = { theme: ev.theme, themes: ev.themes, version: ev.version, folder: ev.folder, weather: ev.weather !== false };
  weatherOn(look.weather); renderMenu();
  if (trying && same) return;
  trying = null; show(ev.theme);
}
function show(id) {
  const href = `themes/${encodeURIComponent(id)}.css?v=${look.version}`;
  if (href === current) return;
  current = href;
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href, media: 'not all' });
  // The old one stays until the new one is ready, so nothing flashes.
  link.onload = () => {
    if (current !== href) { link.remove(); return; }
    link.onload = null;
    through(() => {
      if (current !== href) { link.remove(); return; }
      const t = look.themes.find((x) => x.id === id);
      $('theme')?.remove(); link.id = 'theme'; link.media = 'all';
      enter(t?.world, t?.scene); document.dispatchEvent(new Event('themechange')); renderMenu();
    });
  };
  link.onerror = () => { link.remove(); if (current === href) { current = ''; onError('Could not load that theme.'); } };
  document.head.append(link);
}

const el = (tag, props) => Object.assign(document.createElement(tag), props);
function renderMenu() {
  const m = $('themeMenu'); if (m.hidden) return;
  m.textContent = '';
  m.append(el('div', { className: 'gm-head', textContent: WORLDS.length > 1 ? `Theme · ${world().name}` : 'Theme' }));
  const here = themesHere(), sold = here.filter((t) => t.price).length;          // the themes of the other worlds are behind the portal
  for (const t of here) {
    if (t.price) continue;
    const on = t.id === look.theme, row = el('div', { className: `gm-row ${on ? 'on' : ''}` }), dots = el('span', { className: 'th-dots' });
    for (const c of t.colors) { const i = el('i', {}); if (c) i.style.background = c; dots.append(i); }
    const pick = el('button', { type: 'button', className: 'gm-pick', textContent: `${on ? '✓ ' : ''}${t.name}` });
    pick.onclick = () => choose(t.id);
    row.append(dots, pick);
    if (t.own) row.append(el('span', { className: 'gm-n', textContent: 'yours' }));
    m.append(row);
  }
  if (sold) {
    const row = el('div', { className: 'gm-row' }), go = el('button', { type: 'button', className: 'gm-pick', textContent: `🛍️ ${sold} more in the Shop` });
    go.onclick = () => { toggle(false); shop(); }; row.append(go); m.append(row);
  }
  const more = el('div', { className: 'gm-row gm-new' }), sky = el('button', { type: 'button', className: 'gm-pick', textContent: `🌦️ Weather: ${look.weather ? 'on' : 'off'}`, title: 'Rain, wind and snow that come and go. It is made up, not your real weather' });
  sky.setAttribute('aria-pressed', String(look.weather)); sky.onclick = () => weather(!look.weather);
  const away = el('button', { type: 'button', className: 'gm-pick', textContent: '🌀 Worlds' }); away.onclick = () => { toggle(false); portal(); };
  more.append(away, sky); m.append(more);
  m.append(el('div', { className: 'th-help', textContent: `To add or change one, put a theme .css file in ${look.folder}. It shows up here by itself.` }));
}
function toggle(open = $('themeMenu').hidden) {
  const m = $('themeMenu');
  m.hidden = !open; if (!open) return;
  renderMenu();
  const r = $('themeBtn').getBoundingClientRect();
  m.style.left = `${Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8))}px`;
  m.style.top = `${r.bottom + 8}px`;
}
$('themeBtn').onclick = () => toggle();
document.addEventListener('click', (e) => { const path = e.composedPath(); if (!$('themeMenu').hidden && !path.includes($('themeMenu')) && !path.includes($('themeBtn'))) toggle(false); });
