// Themes. A theme is one .css file, and you pick one in the shop. The server says which ones there are and which one is on,
// and tells us again when a file is added, replaced or edited.

import { enter, world } from './worlds.js';
import { through } from './portal.js';
import { weatherOn } from './weather.js';

const $ = (id) => document.getElementById(id);
let look = { theme: '', themes: [], version: '', folder: '', weather: true }, choose = () => {}, onError = () => {};
let current = $('theme').getAttribute('href'), trying = null;                   // trying: the theme you are having a look at

export function setupThemes(opts) { ({ choose, onError } = opts); }

// Have a look at a theme (or a world, by its first theme) without choosing it (null: back to your own). settle: it is yours now, so stay.
export function tryTheme(id) { trying = id; show(id || look.theme); }
// This world's themes, for the shop. price: 0 when it is yours
export const themesHere = () => look.themes.filter((t) => (t.world || 'yard') === world().id).map((t) => ({ ...t, on: t.id === (trying || look.theme) }));
export { choose as chooseTheme };
export const themeFolder = () => look.folder;
export function settle() { trying = null; }

export function applyTheme(ev) {
  const same = ev.theme === look.theme;
  look = { theme: ev.theme, themes: ev.themes, version: ev.version, folder: ev.folder, weather: ev.weather !== false };
  weatherOn(look.weather);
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
      enter(t?.world, t?.scene); document.dispatchEvent(new Event('themechange'));
    });
  };
  link.onerror = () => { link.remove(); if (current === href) { current = ''; onError('Could not load that theme.'); } };
  document.head.append(link);
}
