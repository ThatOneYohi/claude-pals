// The 🎨 Theme button. A theme is one .css file. The server says which ones there are and which one is on,
// and tells us again when a file is added, replaced or edited.

const $ = (id) => document.getElementById(id);
let look = { theme: '', themes: [], version: '', folder: '' }, choose = () => {}, onError = () => {};
let current = $('theme').getAttribute('href');

export function setupThemes(opts) { choose = opts.choose; onError = opts.onError; }

export function applyTheme(ev) {
  look = { theme: ev.theme, themes: ev.themes, version: ev.version, folder: ev.folder };
  renderMenu();
  const href = `themes/${encodeURIComponent(ev.theme)}.css?v=${ev.version}`;
  if (href === current) return;
  current = href;
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href });
  // The old one stays until the new one is ready, so nothing flashes.
  link.onload = () => { if (current !== href) { link.remove(); return; } $('theme')?.remove(); link.id = 'theme'; document.dispatchEvent(new Event('themechange')); };
  link.onerror = () => { link.remove(); if (current === href) { current = ''; onError('Could not load that theme.'); } };
  document.head.append(link);
}

const el = (tag, props) => Object.assign(document.createElement(tag), props);
function renderMenu() {
  const m = $('themeMenu'); if (m.hidden) return;
  m.textContent = '';
  m.append(el('div', { className: 'gm-head', textContent: 'Theme' }));
  for (const t of look.themes) {
    const on = t.id === look.theme, row = el('div', { className: `gm-row ${on ? 'on' : ''}` }), dots = el('span', { className: 'th-dots' });
    for (const c of t.colors) { const i = el('i', {}); if (c) i.style.background = c; dots.append(i); }
    const pick = el('button', { type: 'button', className: 'gm-pick', textContent: `${on ? '✓ ' : ''}${t.name}` });
    pick.onclick = () => choose(t.id);
    row.append(dots, pick);
    if (t.own) row.append(el('span', { className: 'gm-n', textContent: 'yours' }));
    m.append(row);
  }
  m.append(el('div', { className: 'th-help', textContent: `To add or change one, put a theme .css file in ${look.folder}. It shows up here by itself.` }));
}
function toggle(open = $('themeMenu').hidden) {
  const m = $('themeMenu');
  m.hidden = !open; if (!open) return;
  renderMenu();
  const r = $('themeBtn').getBoundingClientRect();
  m.style.left = `${Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8))}px`;
  m.style.bottom = `${innerHeight - r.top + 8}px`;
}
$('themeBtn').onclick = () => toggle();
document.addEventListener('click', (e) => { const path = e.composedPath(); if (!$('themeMenu').hidden && !path.includes($('themeMenu')) && !path.includes($('themeBtn'))) toggle(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('themeMenu').hidden) toggle(false); });
