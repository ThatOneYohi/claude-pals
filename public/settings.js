// The ⚙️ button in the top right corner: a small window with a switch per setting (📱 Phone also opens its own window: phone.js). A new one is a row in index.html and a line here.
const $ = (id) => document.getElementById(id);
// Phones, upright or on their side: there the header is only the logo, and everything in it is behind that (phone.css, and setupMenu in phone.js)
export const small = matchMedia('(max-width: 640px), (max-height: 520px)');
export const anchor = (el) => (small.matches && $('hud').contains(el) ? $('logo') : el);   // where a small window belongs

export const showSwitch = (id, on) => $(id).setAttribute('aria-checked', String(!!on));
export const isOn = (id) => $(id).getAttribute('aria-checked') === 'true';

function toggle(open = $('settingsMenu').hidden) {
  const m = $('settingsMenu'), b = $('settingsBtn');
  m.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (!open) return;
  const r = anchor(b).getBoundingClientRect();
  m.style.left = `${Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8))}px`; m.style.top = `${r.bottom + 8}px`;
}
export const closeSettings = () => toggle(false);

// ✳️ Claude Code: the version your pals use, and a button when there is a newer one (a dot on ⚙️ says so too)
export function setupClaude({ api, toast }) {
  const line = $('claudeLine'), say = $('claudeSay'), go = $('claudeGo'), gear = $('settingsBtn'), title = gear.title;
  let info = null, oops = '';
  function draw() {
    line.hidden = !info?.version; go.hidden = !info?.newest && !info?.updating; gear.classList.toggle('dot', !!info?.newest);
    gear.title = info?.newest ? `${title} · Claude Code ${info.newest} is out` : title; gear.setAttribute('aria-label', gear.title);
    if (line.hidden) return;
    say.textContent = oops || (info.updating ? 'Getting the new version. Who is working just works on' : info.newest ? `Your pals use ${info.version}. Version ${info.newest} is out` : `Your pals use ${info.version}`);
    go.textContent = info.updating ? '⏳ Updating…' : `⬆️ Update to ${info.newest}`; go.disabled = info.updating;
  }
  go.onclick = async (e) => {
    e.stopPropagation(); oops = ''; info = { ...info, updating: true }; draw();
    try { const { version } = await api('/api/claude/update', {}); toast(`✨ Claude Code ${version} is here! Pals use it from their next message`); } catch (err) { oops = err.message; info = { ...info, updating: false }; draw(); }
  };
  gear.addEventListener('click', () => { if (info && !$('settingsMenu').hidden) api('/api/claude', {}).then((i) => { info = i; draw(); }).catch(() => {}); });   // (it may have updated itself)
  return (next) => { info = next || null; if (!info?.newest) oops = ''; draw(); };
}
// 😴 Usage limit: above this % of your Claude plan pals rest until the reset. The bar at the top says so, with a way out.
export const whenText = (t) => { if (!t) return 'the reset'; const d = new Date(t); return `${d.toDateString() === new Date().toDateString() ? '' : `${d.toLocaleDateString([], { weekday: 'long' })} `}${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`; };
export function setupLimits({ api, toast, used }) {
  const fields = { five: ['limitFive', '5-hour'], week: ['limitWeek', 'weekly'] };
  let info = null;
  function draw() {
    $('limitBox').hidden = !info || !info.plan;                                // (with an API key there are no such limits)
    const p = info?.paused, bar = $('restBar'); bar.hidden = !p;
    if (p) bar.querySelector('span').textContent = `😴 Your ${p.which.map((k) => fields[k][1]).join(' and ')} limit is reached. Pals rest until ${whenText(p.until)}`;
    if (!info) return;
    showSwitch('limitBtn', info.on); $('limitRows').hidden = !info.on;
    $('limitSay').textContent = info.broken ? "⚠️ Claude Code doesn't say how much you used, so this limit doesn't work right now" : 'Pals stop above this much of your Claude plan, and carry on after the reset';
    for (const [k, [id]] of Object.entries(fields)) {
      const u = info.usage?.[k], input = $(`${id}In`);
      $(id).textContent = u ? `${Math.round(u.used)}% used${u.resets ? ` · resets ${whenText(u.resets)}` : ''}` : '';
      if (document.activeElement !== input) input.value = info[k] || '';
    }
  }
  const ask = async (body) => { try { info = await api('/api/limits', body); return true; } catch (e) { toast(e.message); return false; } finally { draw(); } };
  for (const [k, [id]] of Object.entries(fields)) $(`${id}In`).onchange = async (e) => {
    const { value, validity } = e.target;
    if (!validity.valid) { toast('A limit is a whole number from 1 to 100. Leave it empty for no limit.'); e.target.value = info?.[k] || ''; return; }
    ask({ [k]: Number(value) || 0 });
  };
  $('limitBtn').onclick = async () => { const on = !isOn('limitBtn'); if (await ask({ on }) && on) used('limit'); };
  $('restGo').onclick = () => ask({ anyway: true });
  $('settingsBtn').addEventListener('click', () => { if (!$('settingsMenu').hidden) ask({}); });
  return (next) => { info = next || null; draw(); };
}
export function setupSettings({ weather }) {
  $('settingsBtn').onclick = () => toggle();
  $('weatherBtn').onclick = () => weather(!isOn('weatherBtn'));
  document.addEventListener('click', (e) => { const path = e.composedPath(); if (!$('settingsMenu').hidden && !path.includes($('settingsMenu')) && !path.includes($('settingsBtn'))) toggle(false); });
  addEventListener('resize', closeSettings);
}
