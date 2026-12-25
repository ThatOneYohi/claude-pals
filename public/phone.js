// Claude Pals on your phone: pairing it with a code from the laptop, the 📱 window in the settings, the sign when the laptop can't be reached,
// and room for the on-screen keyboard. How it looks on a small screen is in phone.css. Who may come in is up to the server (remote.mjs).
import { qrSvg } from './qr.js';
import { closeSettings } from './settings.js';

const $ = (id) => document.getElementById(id);
export const AWAY = !['localhost', '127.0.0.1'].includes(location.hostname);   // this page was opened from outside the laptop
export const touch = matchMedia('(hover: none) and (pointer: coarse)');        // a finger, and no mouse
export const buzz = (ms = 12) => { try { if (touch.matches) navigator.vibrate?.(ms); } catch {} };

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const btn = (className, textContent, onclick) => el('button', { type: 'button', className, textContent, onclick });

// ---------- room for the keyboard ----------
// Chrome makes the page smaller when the keyboard opens (interactive-widget in index.html). Safari puts it over the page, so there we measure it.
// The yard shrinks its pals when the screen is too low for them (landscape, or typing).
const PAL = 430, root = document.documentElement;
function fit() {
  const v = window.visualViewport, kb = v && v.scale < 1.05 ? Math.max(0, innerHeight - v.height - v.offsetTop) : 0;
  root.style.setProperty('--kb', `${kb > 60 ? Math.round(kb) : 0}px`);
  const css = getComputedStyle(root), drawer = innerWidth <= 640 && !$('shop').hidden ? $('shop').offsetHeight - 40 : 0;   // (on a phone the Shop is a drawer, and the pals stand on it)
  const room = innerHeight - parseFloat(css.getPropertyValue('--head')) - (drawer || parseFloat(css.getPropertyValue('--low')) + (kb > 60 ? kb : 0));
  root.style.setProperty('--small', Math.max(.4, Math.min(1, room / PAL)).toFixed(3));
}
export function setupScreen(after) {
  const go = () => { fit(); after(); const at = document.activeElement; if (touch.matches && at?.matches?.('.askcard input, .managerpanel :is(input, textarea)')) at.scrollIntoView({ block: 'nearest' }); };   // (the keyboard just took half the screen)
  addEventListener('resize', go); window.visualViewport?.addEventListener('resize', go); window.visualViewport?.addEventListener('scroll', go);
  new MutationObserver(go).observe($('shop'), { attributes: true, attributeFilter: ['hidden'] }); go();
}

// ---------- pairing ----------
// The code sits behind the # of the link, so no server ever gets to see it, and it goes out of the address bar right away.
function takeCode() {
  const code = /^#pair=([\w-]{4,20})$/.exec(location.hash)?.[1] || '';
  if (location.hash.startsWith('#pair=')) history.replaceState(null, '', location.pathname);
  return code;
}
export function setupPairing({ api, onPaired, onRefused }) {
  const box = $('pairing'), input = $('pairCode'), oops = $('pairOops'), go = $('pairGo');
  const say = (text) => { oops.textContent = text; oops.hidden = !text; };
  async function pair(code) {
    if (go.disabled) return;
    go.disabled = true; go.textContent = '🐾 Knocking…'; say('');
    try { await api('/api/pair', { code }); if (box.open) box.close(); input.value = ''; buzz([20, 60, 20]); onPaired(); }
    catch (e) { buzz([60, 40, 60]); if (box.open) { say(e.message); input.select(); } else onRefused(e.message); }
    go.disabled = false; go.textContent = 'Let me in';
  }
  function ask(why = '') { if (!box.open) box.showModal(); say(why); }
  box.addEventListener('cancel', (e) => e.preventDefault());                   // (there is nothing behind it yet)
  $('pairForm').onsubmit = (e) => { e.preventDefault(); if (input.value.trim()) pair(input.value); else input.focus(); };
  const fromLink = () => { const code = takeCode(); if (code && AWAY) pair(code); return !!code && AWAY; };
  addEventListener('hashchange', fromLink);
  return { ask, fromLink };
}

// ---------- 📱 in the settings ----------
const ago = (t) => { const m = Math.round((Date.now() - t) / 60_000); return m < 90 ? 'used in the last hour' : m < 2880 ? `used ${Math.round(m / 60)} hours ago` : `used ${Math.round(m / 1440)} days ago`; };
export function setupPhoneCard({ api, toast, onAdded }) {
  const card = $('phoneCard'), row = $('phoneBtn');
  let info = { remote: { on: false }, phones: [] }, code = null, tick;
  const close = () => { card.hidden = true; code = null; clearInterval(tick); };
  function open() {
    closeSettings(); card.hidden = false; draw();
    const r = $('settingsBtn').getBoundingClientRect();
    card.style.left = `${Math.max(8, Math.min(r.right - card.offsetWidth, innerWidth - card.offsetWidth - 8))}px`; card.style.top = `${r.bottom + 8}px`;
    card.querySelector('button')?.focus({ preventScroll: true });
  }
  async function newCode() {
    try { code = await api('/api/phone/code', {}); } catch (e) { return toast(e.message); }
    code.until = Date.now() + code.seconds * 1000; clearInterval(tick);
    tick = setInterval(() => { if (!code) return clearInterval(tick); const s = Math.round((code.until - Date.now()) / 1000); if (s <= 0) { code = null; clearInterval(tick); draw(); } else count(s); }, 1000);
    draw();
  }
  const count = (s) => { const c = card.querySelector('.ph-left'); if (c) c.textContent = `Works once, for ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} more`; };
  function draw() {
    if (card.hidden) return;
    const { remote, phones } = info, parts = [el('div', { className: 'gm-head', textContent: '📱 Pals on your phone' })];
    if (!remote.on) {
      parts.push(el('p', { textContent: remote.problem ? 'Almost there. Something in your settings is not right:' : 'Use this page on your phone, privately, through Tailscale. It is off until you set it up:' }));
      if (remote.problem) parts.push(el('p', { className: 'nw-error', textContent: remote.problem }));
      parts.push(el('ol', {}, ...[
        ['Install ', el('a', { href: 'https://tailscale.com/download', target: '_blank', rel: 'noopener noreferrer', textContent: 'Tailscale' }), ' on this computer and on your phone, with the same account.'],
        ['In a terminal, run ', el('code', { textContent: `tailscale serve --bg ${location.port || 80}` }), ' and copy the address it shows.'],
        ['Add two lines to ', el('code', { textContent: '~/.claude-pals/config' }), ': ', el('code', { textContent: 'PALS_REMOTE=' }), ' with that address, and ', el('code', { textContent: 'PALS_REMOTE_USER=' }), ' with your Tailscale login.'],
        ['Restart Claude Pals and open this window again.'],
      ].map((kids) => { const li = el('li'); li.append(...kids); return li; })));
    } else if (code) {
      const art = el('div', { className: 'ph-qr' }); art.innerHTML = qrSvg(code.link);   // (made here, from the server's own address)
      parts.push(el('p', { textContent: 'Point the camera of your phone at this. Tailscale has to be on there.' }), art,
        el('p', { className: 'ph-code' }, 'or open ', el('b', { textContent: remote.address.replace('https://', '') }), ' and type ', el('b', { className: 'ph-big', textContent: code.code })), el('small', { className: 'ph-left', textContent: 'Works once, for 5 minutes' }));
    } else parts.push(btn('go', phones.length ? '📱 Add another phone' : '📱 Add my phone', newCode));
    if (remote.on && phones.length) parts.push(el('h5', { textContent: 'These can use your pals' }), ...phones.map((p) => {
      const out = btn('gm-ico', 'Remove', async () => {
        if (out.textContent !== 'Sure?') { out.textContent = 'Sure?'; out.classList.add('danger'); return; }
        try { await api('/api/phone/forget', { id: p.id }); toast(`${p.name} can't come in any more`); } catch (e) { toast(e.message); }
      });
      const line = el('div', { className: 'gm-row' }, el('span', { className: 'ph-name' }, el('b', { textContent: p.name }), el('small', { textContent: ago(p.seen) })), out); return line;
    }));
    card.replaceChildren(...parts);
  }
  row.onclick = async (e) => {
    e.stopPropagation(); if (!AWAY) return open();
    if (!confirm('Disconnect this phone? You need a new code from your laptop to come back.')) return;
    try { await api('/api/phone/leave', {}); location.reload(); } catch (err) { toast(err.message); }
  };
  document.addEventListener('click', (e) => { if (!card.hidden && !e.composedPath().includes(card)) close(); });
  addEventListener('resize', () => { if (!touch.matches) close(); });
  if (AWAY) { row.querySelector('b').textContent = 'This phone'; row.querySelector('small').textContent = 'Paired with your laptop. Tap to disconnect it'; }
  return {
    close,
    update({ remote, phones }, fresh = false) {
      if (!remote) return;
      const added = fresh && phones.find((p) => !info.phones.some((x) => x.id === p.id));
      info = { remote, phones };
      if (added) { code = null; clearInterval(tick); onAdded(added); }
      draw();
    },
  };
}

// ---------- the laptop is asleep, or there is no connection ----------
export function setupOffline(retry) {
  const sign = $('offline'); let timer;
  $('offlineBtn').onclick = () => { $('offlineBtn').textContent = 'Trying…'; setTimeout(() => { $('offlineBtn').textContent = 'Try now'; }, 1500); retry(); };
  sign.querySelector('span').textContent = AWAY ? "😴 I can't reach your laptop. Is it asleep, or is Tailscale off?" : '🔌 Lost the connection to Claude Pals.';
  return (off) => {                                                            // (a short hiccup is nobody's business)
    if (!off) { clearTimeout(timer); timer = null; sign.hidden = true; document.body.classList.remove('is-offline'); } else timer ??= setTimeout(() => { sign.hidden = false; document.body.classList.add('is-offline'); }, 2500);
  };
}
