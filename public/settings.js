// The ⚙️ button in the top right corner: a small window with a switch per setting (📱 Phone also opens its own window: phone.js). A new one is a row in index.html and a line here.
const $ = (id) => document.getElementById(id);

export const showSwitch = (id, on) => $(id).setAttribute('aria-checked', String(!!on));
export const isOn = (id) => $(id).getAttribute('aria-checked') === 'true';

function toggle(open = $('settingsMenu').hidden) {
  const m = $('settingsMenu'), b = $('settingsBtn');
  m.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (!open) return;
  const r = b.getBoundingClientRect();
  m.style.left = `${Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8))}px`; m.style.top = `${r.bottom + 8}px`;
}
export const closeSettings = () => toggle(false);
export function setupSettings({ weather }) {
  $('settingsBtn').onclick = () => toggle();
  $('weatherBtn').onclick = () => weather(!isOn('weatherBtn'));
  document.addEventListener('click', (e) => { const path = e.composedPath(); if (!$('settingsMenu').hidden && !path.includes($('settingsMenu')) && !path.includes($('settingsBtn'))) toggle(false); });
  addEventListener('resize', closeSettings);
}
