// The pretend yard: just enough of the app to try the guide in. Nothing here talks to Claude. The guide itself is guide.js.
// It tells the guide two things: App.used('stop') when you use a feature, and App.moment('flag', where) when something happens.
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const { style, data, ...rest } = props, n = Object.assign(document.createElement(tag), rest); if (style) n.style.cssText = style; if (data) Object.assign(n.dataset, data); n.append(...kids.filter((k) => k != null && k !== false)); return n; };
const btn = (className, textContent, onclick, more = {}) => el('button', { type: 'button', className, textContent, onclick, ...more });
const rich = (text) => text.split('**').flatMap((t, i) => (i % 2 ? [el('b', { textContent: t })] : t.split('*').map((u, k) => (k % 2 ? el('i', { textContent: u }) : u))));
const seen = (n) => !!n && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden';
const first = (sel) => (sel ? [...document.querySelectorAll(sel)].find(seen) : null) || null;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(hover: none) and (pointer: coarse)');
let copies = 0;                                                                // a second drawing of a pal needs its own gradient ids
function copyPet(p) { const n = p.el.cloneNode(true), u = `c${++copies}`; n.innerHTML = n.innerHTML.replace(/(id="|url\(#|url\(&quot;#|href="#)([\w-]+)/g, `$1$2-${u}`); n.dataset.action = 'idle'; n.removeAttribute('data-flag'); return n; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

document.documentElement.style.cssText = SCENE.style;
document.body.insertAdjacentHTML('afterbegin', SCENE.body);
$('cwdRow').style.display = 'none'; $('cwd').value = '~/projects/site';

const ACT = { read: '📖 Reading', search: '🔍 Searching', edit: '🔨 Editing', run: '💻 Running', web: '🔭 Looking online', think: '💭 Thinking', cheer: '🎉 All done!', sleep: '💤 Napping', ask: '🙋 Needs your OK', vacation: '🏖️ On vacation' };
const LOGS = { Guide: [], Biscuit: [['you', 'The login page throws an error when the password is empty'], ['pet', 'Fixed. The form now says "Please type your password", and I added a test for it.']],
  Mochi: [['you', 'Make the buttons on the home page blue'], ['pet', 'Done! All four buttons use the new blue now.']], Pepper: [['you', 'Write tests for the shop'], ['pet', '12 tests, all green.']] };

const App = {
  used() {}, moment() {}, explain() {}, tellNews() {},                         // guide.js fills these in
  coins: 8, selected: null, okays: 0,
  pals: [...document.querySelectorAll('#yard .pet-wrap')].map((wrap, i) => {
    const name = wrap.querySelector('.name').textContent, box = el('div'); box.innerHTML = SCENE.homes[i - 1] || '';
    return { name, wrap, el: wrap.querySelector('.pet'), status: wrap.querySelector('.status'), stop: wrap.querySelector('.pal-stop'), vac: wrap.querySelector('.vac'), dot: wrap.querySelector('.newdot'), house: box.firstElementChild, log: LOGS[name], news: 0, busy: false, run: 0 };
  }),
  pal(name) { return this.pals.find((p) => p.name === name); },
  stand: (p) => (p.homed ? p.house : p.wrap),
  toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('show'); clearTimeout(this.toastTimer); this.toastTimer = setTimeout(() => t.classList.remove('show'), 3200); },
  float(at, emojis) {
    if (calm.matches || !seen(at)) return;
    const r = at.getBoundingClientRect(), box = el('div', { className: 'demofloat', style: `left:${r.left + r.width / 2}px;top:${r.top}px` });
    [...emojis].forEach((e, i) => { const s = el('span', { className: 'float', textContent: e }); s.style.setProperty('--dx', `${(i - emojis.length / 2) * 34}px`); s.style.animationDelay = `${i * .08}s`; box.append(s); });
    document.body.append(box); setTimeout(() => box.remove(), 1900);
  },
  say(p, text, ms = 3200) { const b = p.wrap.querySelector('.bubble'); b.textContent = text; b.classList.add('show'); clearTimeout(p.sayTimer); p.sayTimer = setTimeout(() => b.classList.remove('show'), ms); },
  act(p, action, detail = '') {
    p.action = action; p.el.dataset.action = action;
    const text = ACT[action] ? ACT[action] + (detail && ` ${detail}`) : p.tired ? '🥵 Burnt out' : '';
    p.status.textContent = text; p.status.style.display = text ? '' : 'none';
    p.stop.hidden = !p.busy; p.vac.hidden = !p.tired; p.el.toggleAttribute('data-tired', !!p.tired);
    p.dot.hidden = !p.news; p.dot.textContent = p.news || ''; p.el.toggleAttribute('data-flag', p.news > 0 && !p.busy);
    this.dock();
  },
  dock() {
    const p = this.selected, busy = !!p?.busy && !this.isNew;
    $('selName').textContent = p?.name || '…'; $('modeContinue').classList.toggle('on', !this.isNew); $('modeNew').classList.toggle('on', !!this.isNew); $('cwdRow').style.display = this.isNew ? '' : 'none';
    $('go').textContent = busy ? 'Queue' : 'Go!'; $('nowBtn').hidden = $('hint').hidden = !busy;
    $('prompt').placeholder = this.isNew ? 'Give a new pal a task…' : busy ? `Add something for ${p.name} while it works…` : `Tell ${p?.name} what to do next…`;
  },
  select(p) { this.selected = p; this.isNew = false; for (const q of this.pals) { q.wrap.classList.toggle('selected', q === p); q.house?.classList.toggle('selected', q === p); } this.dock(); },
  setNew(on) { this.isNew = on; this.dock(); },

  // ---------- working ----------
  async work(p, text) {
    const run = ++p.run, at = () => p.run === run, step = async (a, d, ms) => { if (at()) { this.act(p, a, d); await sleep(ms); } };
    if (p.homed) this.wake(p);
    p.busy = true; p.news = 0; p.log.push(['you', text]); this.say(p, 'On it!'); this.select(p);
    await step('think', '', 1500); await step('read', 'login.js', 2200);
    if (!at()) return;
    this.act(p, 'ask'); if (!await this.askCard(p) || !at()) return;
    await step('run', 'npm test', 2600); await step('edit', 'login.js', 2600);
    if (at()) this.finish(p, 'All done! The tests are green.');
  },
  finish(p, text) {
    p.run++; p.busy = false; p.log.push(['pet', text]); p.news++; this.act(p, 'cheer'); this.say(p, 'All done! 🎉');
    this.addCoins(10); this.float(p.el, ['⭐', '🪙', '⭐']);
    setTimeout(() => { if (p.action === 'cheer') this.act(p, 'idle'); this.moment('flag', () => this.stand(p), p); }, 1800);
  },
  stop(p) { p.run++; p.busy = false; p.card?.remove(); p.card = null; p.wrap.classList.remove('asking'); this.act(p, 'idle'); this.say(p, 'Okay, I stopped.'); this.used('stop'); },
  askCard(p) {
    return new Promise((done) => {
      const answer = (ok, always) => { p.card = null; card.remove(); p.wrap.classList.remove('asking'); $('prompt').focus({ preventScroll: true }); this.used('ok'); if (!ok) { p.busy = false; p.run++; this.act(p, 'idle'); this.say(p, "Okay, I won't."); } else if (!always && ++this.okays === 3) this.moment('third-ok', () => $('form'), p); done(ok); };
      const card = p.card = el('div', { className: 'askcard perm' }, el('div', { className: 'ask-title' }, `🙋 ${p.name} would like to `, el('b', { textContent: 'run a command' })), el('pre', { className: 'ask-body', textContent: 'npm test' }),
        el('div', { className: 'ask-btns' }, btn('ask-yes', '✅ Allow', () => answer(true)), btn('ask-no', '🙅 No', () => answer(false)), btn('ask-always', 'Always allow npm test', () => answer(true, true))));
      p.wrap.classList.add('asking'); $('askdock').append(card); this.placeCard(p);
    });
  },
  placeCard(p) {
    if (!p.card || innerWidth <= 900) return;
    const r = p.wrap.getBoundingClientRect(), w = p.card.offsetWidth || 340, x = r.right + w < innerWidth ? r.right - 6 : Math.max(12, r.left - w + 6);
    p.card.style.left = `${x}px`; p.card.style.top = `${Math.max(100, r.top + 70)}px`;
  },
  addCoins(n) { const had = this.coins; this.coins += n; $('coins').textContent = this.coins; if (had < 10 && this.coins >= 10) setTimeout(() => this.moment('afford', () => first('#shopfront, #shopBtn')), 9000); },

  // ---------- houses ----------
  goHome(p) { if (p.homed || !p.house) return; p.homed = true; p.busy = false; p.action = 'sleep'; p.wrap.classList.add('homed'); $('homes').append(p.house); $('yard').classList.add('has-homes'); this.fit(); this.select(p); setTimeout(() => this.moment('homed', () => p.house, p), 600); },
  wake(p) { if (!p.homed) return; p.homed = false; p.house.remove(); p.wrap.classList.remove('homed'); $('yard').classList.toggle('has-homes', !!$('homes').children.length); this.fit(); this.act(p, 'idle'); this.say(p, '*yawn* Oh! Hi!'); this.select(p); this.used('house'); },
  tire(p) { this.wake(p); if (p.busy) this.stop(p); p.tired = true; p.vac.querySelector('small').textContent = 'compact · memory 74% full'; this.act(p, 'idle'); this.select(p); p.wrap.scrollIntoView?.({ inline: 'center', block: 'nearest' }); setTimeout(() => this.moment('tired', () => p.vac, p), 500); },
  async vacation(p) { this.used('vacation'); p.tired = false; this.act(p, 'vacation'); this.say(p, 'Bye! Back in a moment 🌴'); await sleep(4000); this.act(p, 'idle'); this.say(p, "I'm back, and I feel brand new! 🌴"); },

  // ---------- the wheel (as in public/wheel.js) ----------
  openWheel(p, more = false, focus = true) {
    this.closeWheel(); this.select(p); const w = $('wheel'), radius = Math.max(96, Math.min(innerWidth <= 560 ? 134 : 142, (Math.min(innerWidth, innerHeight) - 96) / 2)), R = radius + 40;
    const gone = (id, what) => () => { this.used(id); this.toast(`${what} is not part of this demo`); };
    const items = more ? [['🍰', 'Treat 🪙5', () => { if (this.coins < 5) return this.toast('Treats cost 🪙5. Finished tasks earn coins.'); this.addCoins(-5); this.float(this.stand(p), ['❤️', '🍰', '❤️']); this.used('coins'); }], ['🎩', 'Dress up', gone('shop', 'Dressing up')], ['🏷️', 'Rename job', gone('', 'Renaming')], ['⌨️', 'Terminal', gone('', 'The Terminal')], ['👋', 'Say bye', gone('bye', 'Saying bye'), 'bye'], ['↩️', 'Back', () => this.openWheel(p)]]
      : [['💬', 'Chat', () => $('prompt').focus()], ['📜', 'Log', () => this.openLog(p)], ['💭', 'Side question', () => { $('prompt').value = '/btw '; $('prompt').focus(); }], ['✋', 'Stop', () => (p.busy ? this.stop(p) : this.toast(`${p.name} isn't working, so there is nothing to stop.`)), p.busy ? 'stop' : 'stop off'],
        ['🪪', 'Card', () => this.openCard(p)], ['🗂️', 'Group', gone('group', 'Making a group')], p.homed ? ['☀️', 'Wake up', () => this.wake(p)] : ['😴', 'Sleep', () => (p.house ? this.goHome(p) : this.toast('In this demo I stay awake, to show you around!'))], ['🎈', 'Fun & more', () => this.openWheel(p, true)]];
    w.className = 'wheel'; w.hidden = false; w.style.setProperty('--r', `${radius}px`); w.setAttribute('aria-label', `What to do with ${p.name}`);
    const r = this.stand(p).getBoundingClientRect(), pet = p.homed ? r : p.el.getBoundingClientRect(), x = Math.max(R, Math.min(pet.left + pet.width / 2, innerWidth - R)), y = Math.max(R + 8, Math.min(pet.top + pet.height / 2, innerHeight - R - 10));
    w.style.left = `${x}px`; w.style.top = `${y}px`;
    w.replaceChildren(el('div', { className: 'ring' }), btn('hub', '', () => { this.float(this.stand(p), ['❤️', '💖', '❤️']); this.used('coins'); }, { ariaLabel: `Pet ${p.name}` }), ...items.map(([icon, label, run, cls = ''], i) => {
      const a = i * 2 * Math.PI / items.length, s = btn(`slot act-${cls}`, icon, (e) => { e.stopPropagation(); if (!/More|more|Back/.test(label)) this.closeWheel(true); run(); }, { ariaLabel: label });
      s.setAttribute('role', 'menuitem'); s.style.setProperty('--i', i); s.style.setProperty('--x', Math.sin(a).toFixed(4)); s.style.setProperty('--y', (-Math.cos(a)).toFixed(4)); s.append(el('small', { textContent: label })); return s;
    }));
    if (p.wrap.style.visibility === 'hidden' || p.homed || Math.hypot(x - pet.left - pet.width / 2, y - pet.top - pet.height / 2) > 40) { const h = w.querySelector('.hub'); h.classList.add('face'); h.append(copyPet(p)); }   // (the pal itself is not in the middle: show its face)
    this.wheelOf = p; if (focus) w.querySelector('.slot').focus({ preventScroll: true });
  },
  closeWheel(focus) { if ($('wheel').hidden) return false; $('wheel').hidden = true; if (focus) this.stand(this.wheelOf)?.focus({ preventScroll: true }); this.wheelOf = null; return true; },
  tap(p) { if (p.news || (!$('logpanel').hidden && this.selected !== p)) { this.select(p); return this.openLog(p); } this.used('wheel'); this.openWheel(p); },

  // ---------- panels ----------
  openLog(p = this.selected, quiet) {
    this.closeSide(); this.select(p); $('logpanel').hidden = false; $('logtitle').textContent = `📜 ${p.name}'s log`; $('nowLine').textContent = p.busy ? 'Now: working' : 'Now: 😌 Not working on anything right now';
    $('entries').replaceChildren(...(p.log.length ? p.log : [['pet', 'Nothing here yet. Give me something to do!']]).map(([who, text]) => el('div', { className: `entry ${who}`, textContent: text })));
    if (quiet) return; p.news = 0; if (!p.homed) this.act(p, p.action || 'idle'); this.used('log'); $('entries').focus({ preventScroll: true });
  },
  openCard(p) {
    const c = $('infoCard'), row = (a, b) => el('div', { className: 'ic-row' }, el('span', { textContent: a }), el('b', { textContent: b })), full = p.tired ? 74 : 26, i = el('i', { style: `width:${full}%`, className: p.tired ? 'hot' : '' });
    c.replaceChildren(el('h4', { className: 'ic-name', textContent: `🪪 ${p.name}` }), el('h5', { textContent: 'Burn-out' }), el('div', { className: 'ic-bar' }, i), row(p.tired ? '😮‍💨 Burnt out' : '😄 Fresh', `${full}%`), el('h5', { textContent: 'Salary' }), row('💸 84k tokens', '≈ $0.31'), el('small', { textContent: 'What it would cost at API prices. With a Claude subscription you do not pay this per task.' }));
    const r = this.stand(p).getBoundingClientRect(); c.style.left = `${Math.min(r.right, innerWidth - 300)}px`; c.style.top = `${Math.max(100, r.top)}px`; c.hidden = false; this.used('card');
  },
  wide(on) { document.body.classList.toggle('writing', on); $('writedim').hidden = !on; $('wideBtn').setAttribute('aria-pressed', String(on)); this.dockTop(); },
  settings(on = $('settingsMenu').hidden) {
    const m = $('settingsMenu'); m.hidden = !on; if (!on) return;
    const r = (first('#settingsBtn') || $('logo')).getBoundingClientRect(); m.style.left = `${Math.max(8, Math.min(r.right - m.offsetWidth, innerWidth - m.offsetWidth - 8))}px`; m.style.top = `${r.bottom + 8}px`;
  },
  hud(on) { $('hud').classList.toggle('open', on); },
  closeSide() { let any = false; for (const id of ['logpanel', 'settingsMenu', 'infoCard', 'newsCard']) if (!$(id).hidden) { $(id).hidden = true; any = true; } return any; },
  news(on = true) {
    $('newsBtn').hidden = !on; $('hudNote').hidden = !on; $('hudNote').textContent = '🎁'; $('newsBtn').querySelector('span').textContent = 'Update available';
    $('newsBtn').onclick = (e) => {
      e.stopPropagation(); const c = $('newsCard'); c.hidden = !c.hidden; this.hud(false);
      c.replaceChildren(el('h4', { textContent: "🎁 What's new" }), btn('chip nw-guide', '🐾 Let the guide tell me', () => { c.hidden = true; this.tellNews(); }), el('ul', {}, ...['The manager tells you about your day: **/summarize** says in a few plain sentences what needs you.', 'Say bye warns you when a pal isn\'t done yet.'].map((t) => el('li', {}, ...rich(t)))), btn('go nw-go', '⬆️ Update now', () => this.toast('Updating is not part of this demo')));
    };
  },

  send(text, now) {
    const p = this.selected, m = /^\/(\w+)\s*(.*)/.exec(text), others = this.pals.filter((q) => q !== p && text.includes(`@${q.name}`));
    if (others.length) this.used('tag');
    if (m) { this.used('commands'); if (m[1] === 'explain') return this.explain(m[2].trim()); if (m[1] === 'btw') { this.used('btw'); return this.say(p, '💭 Almost done, two files to go!', 5000); } if (/^summar/.test(m[1])) this.used('day'); return this.toast(`/${m[1]} is not part of this demo`); }
    if (this.isNew) { this.used('newpal'); this.used('task'); this.toast('In this demo Biscuit does it: a new pal would hop in here'); return this.work(this.pal('Biscuit'), text); }
    if (p.busy) { p.log.push(['you', text]); this.say(p, now ? '⚡ Okay, switching!' : "📨 Noted! I'll look right after this step."); return this.used('queue'); }
    this.used('task'); this.work(p, text);
  },
  fit() { document.documentElement.style.setProperty('--small', Math.max(.4, Math.min(1, (innerHeight - (innerWidth <= 640 || innerHeight <= 520 ? 8 : innerWidth <= 900 ? 108 : 74) - 44 - ($('homes').children.length && innerWidth <= 640 ? 156 : 142)) / 440)).toFixed(3)); this.dockTop(); },
  dockTop() { document.documentElement.style.setProperty('--dock-top', `${Math.round(innerHeight - document.querySelector('.dock').getBoundingClientRect().top + 12)}px`); },
};

// ---------- wiring ----------
for (const p of App.pals) {
  p.wrap.querySelector('.bubble').textContent = '';
  p.stop.onclick = (e) => { e.stopPropagation(); App.stop(p); }; p.vac.onclick = (e) => { e.stopPropagation(); App.vacation(p); };
  for (const n of [p.wrap, p.house]) n?.addEventListener('click', (e) => { if (e.target.closest('.pal-stop, .vac')) return; App.tap(p); });
}
$('form').onsubmit = (e) => { e.preventDefault(); const t = $('prompt').value.trim(); if (!t) return; $('prompt').value = ''; App.wide(false); App.send(t, e.submitter === $('nowBtn')); };
$('nowBtn').onclick = () => { const t = $('prompt').value.trim(); if (t) { $('prompt').value = ''; App.send(t, true); } };
$('prompt').addEventListener('input', () => {
  const v = $('prompt').value, q = App.pals.find((x) => x !== App.selected && x.name !== 'Guide' && new RegExp(`(^|[^@\\w])${x.name}\\b`).test(v));
  App.dockTop(); if (v.length > 120 && !document.body.classList.contains('writing')) App.moment('long', () => first('#wideBtn') || $('form')); else if (q) App.moment('name', () => $('form'), q);
});
$('prompt').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !touch.matches) { e.preventDefault(); if (e.ctrlKey) $('nowBtn').click(); else $('form').requestSubmit(); } });
$('wideBtn').onclick = () => { App.wide(!document.body.classList.contains('writing')); App.used('wide'); $('prompt').focus(); }; $('writedim').onclick = () => App.wide(false);
$('modeNew').onclick = () => { App.setNew(true); $('prompt').focus(); }; $('modeContinue').onclick = () => App.setNew(false);
$('logClose').onclick = () => { $('logpanel').hidden = true; }; $('logWide').onclick = () => $('logpanel').classList.toggle('wide');
$('settingsBtn').onclick = (e) => { e.stopPropagation(); App.hud(false); App.settings(); };
$('logo').onclick = (e) => { e.stopPropagation(); if (innerWidth <= 640 || innerHeight <= 520) App.hud(!$('hud').classList.contains('open')); else { App.used('worlds'); App.toast('🌀 The other worlds are not part of this demo'); } };
for (const [ids, id, what] of [[['manager', 'managerBtn'], 'manager', '👉 The manager'], [['shopfront', 'shopBtn'], 'shop', '🎩 The Shop'], [['keysBtn'], 'keys', '⌨️ The list of keys'], [['worldsBtn'], 'worlds', '🌀 Travelling']]) for (const n of ids) $(n).onclick = () => { App.used(id); App.toast(`${what} is not part of this demo`); };
for (const [id, use] of [['notifyBtn', 'alerts'], ['weatherBtn', ''], ['phoneBtn', 'phone']]) $(id).onclick = (e) => { e.stopPropagation(); const b = $(id); b.setAttribute('aria-checked', String(b.getAttribute('aria-checked') !== 'true')); if (use) App.used(use); };
document.addEventListener('pointerdown', (e) => {
  const t = e.target, out = (id, sel) => !$(id).hidden && !t.closest?.(`#${id}, ${sel}, .tour, .demobar`);
  if (App.wheelOf && !t.closest?.('.wheel, .tour')) { const p = App.wheelOf; App.closeWheel(); if (App.stand(p).contains(t)) { addEventListener('click', (c) => { c.stopImmediatePropagation(); }, { capture: true, once: true }); } }
  if (out('settingsMenu', '#settingsBtn')) App.settings(false); if (out('infoCard', '.pet-wrap')) $('infoCard').hidden = true; if (out('newsCard', '#newsBtn')) $('newsCard').hidden = true;
  if (!t.closest?.('.hud, .tour, .demobar')) App.hud(false);
}, true);
addEventListener('resize', () => App.fit()); $('coins').textContent = App.coins; App.select(App.pal('Biscuit')); App.fit(); new ResizeObserver(() => App.dockTop()).observe(document.querySelector('.dock'));
for (const p of App.pals) App.act(p, 'idle');
