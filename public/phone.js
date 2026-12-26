// Claude Pals on your phone: pairing it with a code from the laptop, the 📱 window in the settings, the sign when the laptop can't be reached,
// and room for the on-screen keyboard. How it looks on a small screen is in phone.css. Who may come in is up to the server (remote.mjs).
import { qrSvg } from './qr.js';
import { anchor, closeSettings, showSwitch, small } from './settings.js';

const $ = (id) => document.getElementById(id);
export const AWAY = !['localhost', '127.0.0.1'].includes(location.hostname);   // this page was opened from outside the laptop
export const touch = matchMedia('(hover: none) and (pointer: coarse)');        // a finger, and no mouse
export const buzz = (ms = 12) => { try { if (touch.matches) navigator.vibrate?.(ms); } catch {} };

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const btn = (className, textContent, onclick) => el('button', { type: 'button', className, textContent, onclick });

// ---------- room for the keyboard ----------
// Chrome makes the page smaller when the keyboard opens (interactive-widget in index.html). Safari puts it over the page, so there we measure it.
// The yard shrinks its pals when the screen is too low for them (a phone on its side). While you type they keep their size and stand on the message box.
const PAL = 440, BODY = 215, root = document.documentElement;                  // how high a pal is, with its name, job and bubble, and without
let still = null, typing = false;                                              // still: the screen without a keyboard
function fit() {
  const v = window.visualViewport, over = v && v.scale < 1.05 ? Math.max(0, innerHeight - v.height - v.offsetTop) : 0, kb = over > 60 ? Math.round(over) : 0, at = document.activeElement;
  root.style.setProperty('--kb', `${kb}px`);
  typing = !!still && touch.matches && innerWidth === still.w && (kb > 0 || still.h - innerHeight > 120) && (typing || !!at?.matches('input, textarea, select'));
  root.classList.toggle('typing', typing);
  let size;
  if (typing) size = Math.min(still.size, Math.max(still.size * .8, (document.querySelector('.dock').getBoundingClientRect().top - 8) / BODY));
  else {
    const css = getComputedStyle(root), drawer = innerWidth <= 640 && !$('shop').hidden ? $('shop').offsetHeight - 40 : 0;   // (on a phone the Shop is a drawer, and the pals stand on it)
    size = (innerHeight - parseFloat(css.getPropertyValue('--roof')) - (drawer || (parseFloat(css.getPropertyValue('--low')) || 142) + kb)) / PAL;
    still = { w: innerWidth, h: innerHeight, size: Math.max(.4, Math.min(1, size)) };
  }
  root.style.setProperty('--small', Math.max(.4, Math.min(1, size)).toFixed(3));
}
export function setupScreen(after) {
  const go = () => { fit(); after(); const at = document.activeElement; if (touch.matches && at?.matches?.('.askcard input, .gmenu input, .managerpanel :is(input, textarea)')) at.scrollIntoView({ block: 'nearest' }); };   // (the keyboard just took half the screen)
  addEventListener('resize', go); window.visualViewport?.addEventListener('resize', go); window.visualViewport?.addEventListener('scroll', go);
  new MutationObserver(go).observe($('shop'), { attributes: true, attributeFilter: ['hidden'] });
  let street = ''; new MutationObserver(() => { const now = `${$('homes').childElementCount > 0} ${!!$('homes').querySelector('.hgroup')}`; if (now !== street) { street = now; go(); } }).observe($('homes'), { childList: true }); go();   // (on a phone the first house, and the first group of them, lift the yard a little)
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
// The switch does the work: the server sets up Tailscale (tailscale.mjs) and says which step it is at. What only you can do shows up here, and
// it goes on by itself once that is done. Nobody hears about Tailscale before the switch is on: Claude Pals works fine without it.
const ago = (t) => { const m = Math.round((Date.now() - t) / 60_000); return m < 90 ? 'used in the last hour' : m < 2880 ? `used ${Math.round(m / 60)} hours ago` : `used ${Math.round(m / 1440)} days ago`; };
const GET = 'https://tailscale.com/download', go = (text, href) => el('a', { className: 'go', href, target: '_blank', rel: 'noopener noreferrer', textContent: text });
const STEPS = {
  busy: () => ['✨', 'Setting it up…', 'This only takes a moment.'],
  install: () => ['📦', 'You need to install Tailscale', 'It is an app that links your own devices privately, so nobody else can reach your pals. Install it and log in. Claude Pals itself works fine without it.', go('Get Tailscale', GET)],
  open: () => ['👀', 'Open Tailscale', 'It is installed, but it is not running yet. Start it, and log in if it asks.'],
  login: (r) => ['🔑', 'Log in to Tailscale', 'Use the account you will also use on your phone.', r.url && go('Log in', r.url)],
  start: () => ['🔌', 'Switch on Tailscale', 'It is off. Click its icon in the menu bar and connect.'],
  approve: () => ['✋', 'Let this computer in', 'Your Tailscale network wants you to approve this computer first.', go('Open Tailscale', 'https://login.tailscale.com/admin/machines')],
  https: (r) => ['🔒', 'One click at Tailscale', 'Switch on HTTPS there, so the connection to your phone is safe. This puts the name of your computer in a public list of certificates.', go('Open the page', r.url)],
};
export function setupPhoneCard({ api, toast, onAdded }) {
  const card = $('phoneCard'), row = $('phoneBtn'), more = $('phoneMore');
  let info = { remote: { on: false }, phones: [] }, code = null, tick, has = false, asking = false;
  const flip = (on) => api('/api/phone/switch', { on }).catch((e) => toast(e.message));
  const close = () => { card.hidden = true; code = null; clearInterval(tick); };
  function open() {
    closeSettings(); card.hidden = false; draw(); place();
    card.querySelector('button, a')?.focus({ preventScroll: true });
  }
  function place() {
    const r = anchor($('settingsBtn')).getBoundingClientRect();
    card.style.left = `${Math.max(8, Math.min(r.right - card.offsetWidth, innerWidth - card.offsetWidth - 8))}px`; card.style.top = `${r.bottom + 8}px`;
  }
  async function newCode() {
    if (asking) return; asking = true;
    try { code = await api('/api/phone/code', {}); } catch (e) { return toast(e.message); } finally { asking = false; }
    code.until = Date.now() + code.seconds * 1000; clearInterval(tick);
    tick = setInterval(() => { if (!code) return clearInterval(tick); const s = Math.round((code.until - Date.now()) / 1000); if (s <= 0) { code = null; clearInterval(tick); draw(true); } else count(s); }, 1000);
    draw();
  }
  const count = (s) => { const c = card.querySelector('.ph-left'); if (c) c.textContent = `Works once, for ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} more`; };
  const square = (text) => { const art = el('div', { className: 'ph-qr' }); art.innerHTML = qrSvg(text); return art; };   // (made here, from our own text or the server's own address)
  function draw(expired = false) {
    if (card.hidden) return;
    const { remote, phones } = info, parts = [el('div', { className: 'gm-head', textContent: '📱 Pals on your phone' })];
    if (remote.step === 'error') parts.push(el('p', { textContent: 'That did not work:' }), el('p', { className: 'nw-error', textContent: remote.message }), btn('go', 'Try again', () => flip(true)));
    else if (remote.step !== 'ready') {
      const [icon, title, text, action] = (STEPS[remote.step] || STEPS.busy)(remote);
      parts.push(el('div', { className: 'ph-step' }, el('span', { className: 'ph-icon', textContent: icon }), el('b', { textContent: title }), el('p', { textContent: text }), action || null, el('small', { textContent: remote.step === 'busy' ? '' : 'I go on by myself when that is done.' })));
    } else if (remote.message === 'no phone' && !has && !phones.length) parts.push(el('div', { className: 'ph-step' }, el('b', { textContent: 'Now your phone' }), el('p', { textContent: 'It needs Tailscale too. Point its camera at this, install the app and log in with the same account.' }), square(GET), btn('chip', 'My phone has it', () => { has = true; draw(); }), el('small', { textContent: 'I go on by myself when I see your phone.' })));
    else if (code) parts.push(el('p', { textContent: 'Point the camera of your phone at this. Tailscale has to be on there.' }), square(code.link),
      el('p', { className: 'ph-code' }, 'or open ', el('b', { textContent: remote.address.replace('https://', '') }), ' and type ', el('b', { className: 'ph-big', textContent: code.code })), el('small', { className: 'ph-left', textContent: 'Works once, for 5 minutes' }));
    else if (!phones.length && !expired) { parts.push(el('p', { textContent: 'Making a code…' })); newCode(); }
    else parts.push(btn('go', phones.length ? '📱 Add another phone' : '📱 Show a new code', newCode));
    if (phones.length) parts.push(el('h5', { textContent: 'These can use your pals' }), ...phones.map((p) => {
      const out = btn('gm-ico', 'Remove', async () => {
        if (out.textContent !== 'Sure?') { out.textContent = 'Sure?'; out.classList.add('danger'); return; }
        try { await api('/api/phone/forget', { id: p.id }); toast(`${p.name} can't come in any more`); } catch (e) { toast(e.message); }
      });
      return el('div', { className: 'gm-row' }, el('span', { className: 'ph-name' }, el('b', { textContent: p.name }), el('small', { textContent: ago(p.seen) })), out);
    }));
    card.replaceChildren(...parts); place();
  }
  more.onclick = (e) => { e.stopPropagation(); flip(true); open(); };          // (has another look at Tailscale too)
  row.onclick = async (e) => {
    e.stopPropagation();
    if (!AWAY) {
      const on = !info.remote.on; info.remote = { on, step: on ? 'busy' : '' }; has = false; code = null; paint();
      if (on) open(); else toast('📱 Off. Phones can\'t come in any more');
      return flip(on);
    }
    if (!confirm('Disconnect this phone? You need a new code from your laptop to come back.')) return;
    try { await api('/api/phone/leave', {}); location.reload(); } catch (err) { toast(err.message); }
  };
  const paint = () => { showSwitch('phoneBtn', info.remote.on); more.hidden = !info.remote.on; };
  document.addEventListener('click', (e) => { if (!card.hidden && !e.composedPath().includes(card)) close(); });
  addEventListener('resize', () => { if (!touch.matches) close(); });
  if (AWAY) { row.querySelector('b').textContent = 'This phone'; row.querySelector('small').textContent = 'Paired with your laptop. Tap to disconnect it'; row.querySelector('i').remove(); row.removeAttribute('role'); row.removeAttribute('aria-checked'); }
  return {
    close,
    update({ remote, phones }, fresh = false) {
      if (!remote) return;
      const added = fresh && phones.find((p) => !info.phones.some((x) => x.id === p.id)), same = JSON.stringify([remote, phones]) === JSON.stringify([info.remote, info.phones]);
      info = { remote, phones }; paint();
      if (added) { code = null; clearInterval(tick); onAdded(added); }
      if (!remote.on) close(); else if (!same) draw();
    },
  };
}

// ---------- the menu behind the logo ----------
// Your level, coins and the buttons, in one place, so the yard is free. The logo shows it when something is waiting in there.
const menuOpen = (on) => { $('hud').classList.toggle('open', on); $('logo').setAttribute('aria-expanded', String(on)); };
export function phoneMenu() { if (!small.matches) return false; menuOpen(!$('hud').classList.contains('open')); return true; }
export function setupMenu() {
  const logo = $('logo'), note = $('hudNote'), hand = $('manager'), boss = $('managerBtn'), news = $('newsBtn'), gear = $('settingsBtn'), label = logo.getAttribute('aria-label');
  const look = () => {
    const state = hand.dataset.state || '', waits = state === 'ready' ? hand.querySelector('.mg-badge')?.textContent || '1' : state === 'error' ? '!' : '';
    const [icon, says] = waits ? ['👉', state === 'ready' ? 'the manager found someone' : 'the manager needs you'] : !news.hidden ? ['🎁', 'there is a new version'] : gear.classList.contains('dot') ? ['✳️', 'there is a new Claude Code'] : state === 'busy' ? ['🔎', 'the manager is looking'] : ['', ''];
    if (waits) boss.dataset.badge = waits; else delete boss.dataset.badge;
    if (note.textContent !== icon) { note.textContent = icon; note.hidden = !icon; if (waits) buzz(20); }
    note.classList.toggle('busy', state === 'busy');
    logo.setAttribute('aria-label', small.matches ? `Claude Pals: your level, coins, manager, shop, worlds and settings${says ? `. ${says}` : ''}` : label);
  };
  const watch = new MutationObserver(look); watch.observe(hand, { attributes: true, attributeFilter: ['data-state'] }); watch.observe(news, { attributes: true, attributeFilter: ['hidden'] }); watch.observe(gear, { attributes: true, attributeFilter: ['class'] });
  small.addEventListener('change', () => { menuOpen(false); look(); }); look();
  document.addEventListener('click', (e) => { const path = e.composedPath(); if (!path.includes(logo) && (!path.includes($('hud')) || path.some((n) => n.tagName === 'BUTTON')) && !path.some((n) => n.classList?.contains('tour'))) menuOpen(false); });   // (a tap on one of its buttons did its job)
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && small.matches && $('hud').classList.contains('open')) { e.stopPropagation(); menuOpen(false); logo.focus(); } }, true);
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
