// The pretend yard: pals, their states and every action, without a server. The concepts only decide where actions live.
const { petSVG, LOOKS, lookVars } = M_pet, { helperSpots, placeHelpers } = M_helpers;
const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)');
const el = (tag, props = {}, ...kids) => { const { data, ...rest } = props, n = Object.assign(document.createElement(tag), rest); Object.assign(n.dataset, data); n.append(...kids.filter((k) => k != null && k !== false)); return n; };
const btn = (className, text, onclick, props = {}) => el('button', { type: 'button', className, onclick, ...props }, ...[text].flat());
const animate = (n, frames, opts) => (calm.matches ? { finished: Promise.resolve() } : n.animate(frames, opts));
const middle = (n) => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

// ---------- the checklist: every action of today's app ----------
const ACTIONS = [
  ['For one pal', [['answer', 'Allow / No / Always'], ['question', 'Answer a question'], ['skill', 'Run a locked skill'], ['stop', 'Stop'], ['talk', 'Talk (Go!)'], ['queue', 'Queue a message'], ['now', 'Send now'], ['crew', 'Message the whole group'], ['log', 'Log'], ['btw', 'Side question'], ['pet', 'Pet it'],
    ['treat', 'Treat'], ['dress', 'Dress up'], ['nap', 'Sleep'], ['wake', 'Wake up'], ['call', 'Call to the yard'], ['vacation', 'Vacation'], ['card', 'Card'], ['group', 'Join a group'], ['terminal', 'Terminal'], ['role', 'Rename its job'], ['bye', 'Say bye'], ['helper', 'See a helper']]],
  ['For the whole yard', [['new', 'New pal'], ['folder', 'Pick a folder'], ['hire', 'Manager: hire'], ['standards', 'Manager: standards'], ['shop', 'Shop'], ['alerts', 'Alerts'], ['theme', 'Theme'], ['news', "What's new"], ['groups', 'Make or edit groups'], ['commands', '/ commands'], ['size', 'Bigger writing view']]],
];
const total = ACTIONS.flatMap((a) => a[1]).length, tried = new Set();
let byKey = false; const keyed = new Set();                                    // was the last thing you did on the keyboard? And what did you do that way?
for (const [ev, on] of [['keydown', true], ['pointerdown', false]]) addEventListener(ev, (e) => { if (/^(Shift|Alt|Control|Meta)$/.test(e.key)) return; byKey = on; document.body.classList.toggle('kb', on); }, true);
let C = {};                                                                    // the concept: { where, tap, buttons, homeButtons, changed, escape }
const counted = () => { $('demoCount').textContent = C.keys ? `${tried.size}/${total} · ⌨️ ${keyed.size}/${total}` : `${tried.size}/${total}`; };
function did(id) { tried.add(id); if (byKey) keyed.add(id); counted(); if (!$('checks').hidden) drawChecks(); }
function drawChecks() {
  $('checks').replaceChildren(...ACTIONS.flatMap(([title, list]) => [el('h4', { textContent: title }), ...list.map(([id, name]) => el('div', { className: tried.has(id) ? 'done' : '' }, el('i', { textContent: C.keys && keyed.has(id) ? '⌨️' : tried.has(id) ? '✅' : '⬜' }), el('b', { textContent: name }), el('span', { textContent: C.where[id] })))]));
}

// ---------- small effects ----------
let toastTimer;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3000); }
const place = (p) => (p.home ? p.house : p.el);
function floatUp(p, emoji, n = 1) {
  if (calm.matches) return;
  for (let i = 0; i < n; i++) { const s = el('span', { className: 'float', textContent: emoji }); s.style.setProperty('--dx', `${(Math.random() - .5) * 90}px`); s.style.animationDelay = `${i * .12}s`; (p.home ? p.slot : p.wrap).append(s); s.addEventListener('animationend', () => s.remove()); }
}
function hop(p) { animate(place(p), [{ transform: 'none' }, { transform: 'translateY(-18px)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); }
function say(p, text, ms = 4000) { if (p.home) return; p.bubble.textContent = text; p.bubble.classList.add('show'); clearTimeout(p.sayTimer); p.sayTimer = setTimeout(() => p.bubble.classList.remove('show'), ms); }
async function fly(thing, from, to, { ms = 520, arc = 90, scale = 1 } = {}) {   // throw something from one place to another
  if (calm.matches) return;
  const n = typeof thing === 'string' ? el('div', { className: 'flying', textContent: thing }) : thing; n.classList.add('flying'); document.body.append(n);
  const w = n.offsetWidth / 2, h = n.offsetHeight / 2, at = (x, y, s) => `translate(${x - w}px, ${y - h}px) scale(${s})`;
  const steps = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return { transform: at(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - arc * 4 * t * (1 - t), 1 + (scale - 1) * t) }; });
  await n.animate(steps, { duration: ms, easing: 'ease-in-out' }).finished; n.remove();
}
function headOf(p, size, action) {                                              // a little portrait
  const d = el('div', { className: 'pet', innerHTML: petSVG(p.look, `f${uid++}`, { head: true }), data: { action: action || (p.home && !p.busy ? 'sleep' : 'idle'), mood: 'ok', ...p.gear, hat: p.hat, species: p.look.species } });
  for (const [k, v] of Object.entries(lookVars(p.look))) d.style.setProperty(k, v); d.style.width = `${size}px`; return d;
}
function bodyOf(p) { const n = p.el.cloneNode(true); n.style.width = '150px'; return n; }

// ---------- pals ----------
let uid = 0, coins = 42, joy = 70, xp = 35, selected = null, mode = 'continue', alerts = true, theme = 'Meadow';
const pals = [], groups = [{ id: 'fe', name: 'Front end', color: '#5aa7ff' }];
const TEXT = { idle: '', read: '📖 Reading', search: '🔍 Searching', edit: '🔨 Editing', run: '💻 Running', think: '💭 Thinking', cheer: '🎉 All done!', oops: '✋ Stopped', ask: '🙋 Needs you', sleep: '💤 Napping', vacation: '🏖️ On vacation', fresh: '✨ All refreshed!' };
const PERM = () => ({ kind: 'permission', title: 'run a command', body: 'npm install --save-dev vitest', always: true });
const QUESTION = () => ({ kind: 'question', title: 'has a question for you', text: 'Which button style should I use?', options: ['Rounded', 'Square'] });

function makePal(name, look, o = {}) {
  const p = { id: `p${uid++}`, name, look: LOOKS[look], role: '', action: 'idle', busy: false, home: false, tired: false, booked: false, memory: 34, asks: [], lock: null, queued: [], unread: 0, group: '', hat: 'none', hearts: 3, helpers: [], log: [], cwd: '~/projects/web', ...o };
  p.wrap = el('div', { className: 'pet-wrap', tabIndex: 0 }); p.wrap.setAttribute('role', 'button');
  p.wrap.innerHTML = `<div class="bubble"></div><div class="pet" data-mood="ok" data-outfit="${p.look.boy ? 'tee' : 'dress'}" data-species="${p.look.species}">${petSVG(p.look, `m${uid++}`)}</div><div class="label"><span class="name"></span><span class="newdot" hidden></span><br><span class="status"></span><br><span class="role"></span></div><div class="pal-btns"></div><div class="kids"></div>`;
  for (const [k, c] of [['el', '.pet'], ['bubble', '.bubble'], ['nameEl', '.name'], ['dot', '.newdot'], ['status', '.status'], ['roleEl', '.role'], ['btns', '.pal-btns'], ['kids', '.kids']]) p[k] = p.wrap.querySelector(c);
  for (const [k, v] of Object.entries(lookVars(p.look))) p.el.style.setProperty(k, v);
  p.house = el('button', { type: 'button', className: 'house', data: { species: p.look.species } });
  p.house.innerHTML = `${HOUSES[p.look.species]}<div class="house-window"></div><span class="house-z"></span><span class="mailbox" hidden>${MAILBOX}<span class="newdot"></span></span><span class="house-name"></span>`;
  p.homeBtns = el('div', { className: 'pal-btns' }); p.slot = el('div', { className: 'slot' }, p.house, p.homeBtns);
  const tap = (e) => { if (!p.dragged) C.tap(p, e); p.dragged = false; };
  p.wrap.onclick = (e) => { if (!e.target.closest('button')) tap(e); };
  p.wrap.onkeydown = (e) => { if (e.target === p.wrap && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); C.tap(p, e); } };
  p.house.onclick = tap; p.bubble.onclick = (e) => { e.stopPropagation(); openLog(p); };
  frameWatch.observe(p.wrap); pals.push(p); if (p.busy) work(p, true);
  // it pops in, but its box keeps its real size, so the group frame can be measured at any moment
  for (const n of [p.el, p.wrap.querySelector('.label')]) animate(n, [{ transform: 'translateY(60px) scale(.1)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.3,1.6,.5,1)' });
  return p;
}
const free = (p) => !p.busy && !p.asks.length;                                  // only a free pal can nap
const wfh = (p) => p.home && p.busy;
function put(box, nodes) {                                                     // redraw buttons without losing the keyboard focus
  const act = box.contains(document.activeElement) ? document.activeElement.dataset.act : null, key = nodes.map((n) => n.outerHTML).join('');
  if (box._key === key && !nodes.some((n) => n._live)) return; box._key = key; box.replaceChildren(...nodes);
  if (act) box.querySelector(`[data-act="${act}"]:not(:disabled)`)?.focus();
}
function draw(p) {
  const act = p.asks.length ? 'ask' : p.action;
  Object.assign(p.el.dataset, { action: act, hat: p.hat }); p.el.toggleAttribute('data-tired', p.tired); p.el.toggleAttribute('data-flag', p.unread > 0 && !p.busy && !p.home);
  if (!p.nameEl.textContent.endsWith(p.name)) p.nameEl.textContent = p.name; p.roleEl.textContent = p.role ? `🏷️ ${p.role}` : ''; p.roleEl.style.display = p.role ? '' : 'none';
  const text = act === 'idle' && p.tired ? '🥵 Burnt out' : TEXT[act] || ''; p.status.textContent = text; p.status.style.display = text ? '' : 'none';
  for (const d of [p.dot, p.house.querySelector('.newdot')]) { d.hidden = !p.unread; d.textContent = p.unread; } p.house.querySelector('.mailbox').hidden = !p.unread;
  p.wrap.setAttribute('aria-label', `${p.name}${text ? `, ${text.replace(/^\S+ /, '')}` : ''}${p.unread ? `, ${p.unread} unread` : ''}`); p.house.setAttribute('aria-label', `${p.name}'s house, ${wfh(p) ? 'working from home' : 'napping'}`);
  p.house.classList.toggle('wfh', wfh(p)); p.house.querySelector('.house-z').textContent = wfh(p) ? 'WFH' : p.tired ? '🥵' : '💤'; { const n = p.house.querySelector('.house-name'); if (!n.textContent.endsWith(p.name)) n.textContent = p.name; }
  p.wrap.classList.toggle('selected', p === selected); p.house.classList.toggle('selected', p === selected);
  put(p.btns, p.home ? [] : C.buttons(p)); put(p.homeBtns, p.home ? C.homeButtons(p) : []);
  if (p.kids.children.length !== p.helpers.length) {
    p.kids.replaceChildren(...p.helpers.map((h, i) => { const look = LOOKS[(i * 5 + 3) % 16], k = el('button', { type: 'button', className: 'kid clickable', onclick: (e) => { e.stopPropagation(); did('helper'); openLog(p, h); } });
      k.innerHTML = `<div class="pet" data-action="${i ? 'read' : 'search'}" data-outfit="${look.boy ? 'tee' : 'dress'}" data-species="${look.species}">${petSVG(look, `k${uid++}`)}</div><div class="label"><span class="name">${h}</span></div>`;
      for (const [a, v] of Object.entries(lookVars(look))) k.firstChild.style.setProperty(a, v); k.setAttribute('aria-label', `Helper ${h}: see what it does`); return k; }));
    const room = placeHelpers(p.wrap, p.kids); if (room) p.wrap.style.setProperty('--room', `${room + 12}px`);   // (the pals here are 20px narrower than in the app)
  }
}
const frames = new Map();
function layoutFrames() {
  for (const g of groups) {
    const list = pals.filter((p) => !p.home && p.group === g.id); let f = frames.get(g.id);
    if (!list.length) { f?.remove(); frames.delete(g.id); continue; }
    if (!f) { f = el('div', { className: 'yframe' }, el('span', { className: 'gtag' })); frames.set(g.id, f); } if (!f.isConnected) $('yard').prepend(f);
    const Y = $('yard'), o = Y.getBoundingClientRect(), box = (p) => { const r = p.wrap.getBoundingClientRect(), z = r.width / p.wrap.offsetWidth, room = z * (parseFloat(p.wrap.style.getPropertyValue('--room')) || 0); return { l: r.left - room, r: r.right + room, t: r.top + 40 * z, b: r.bottom }; };
    const all = pals.filter((p) => !p.home).map(box), mine = list.map(box), l = Math.min(...mine.map((b) => b.l)), r = Math.max(...mine.map((b) => b.r)), t = Math.min(...all.map((b) => b.t)), b = Math.max(...all.map((x) => x.b));
    Object.assign(f.style, { left: `${l - o.left + Y.scrollLeft - 4}px`, width: `${r - l + 8}px`, top: `${t - o.top}px`, height: `${b - t + 4}px` }); f.style.setProperty('--g', g.color); f.firstChild.textContent = g.name;
  }
  for (const [id, f] of frames) if (!groups.some((g) => g.id === id)) { f.remove(); frames.delete(id); }
}
const frameWatch = new ResizeObserver(() => layoutFrames());                    // a pal got taller or shorter, or the window changed
function change() {
  const small = innerWidth <= 640; if (small !== ($('homes').parentNode === $('yard'))) { if (small) $('yard').prepend($('homes')); else $('yard').before($('homes')); }   // no room at the side: the houses stand in the row
  const at = (p) => groups.findIndex((g) => g.id === p.group), order = [...pals].sort((a, b) => at(a) - at(b));
  for (const p of order) { const box = p.home ? $('homes') : $('yard'), node = p.home ? p.slot : p.wrap, other = p.home ? p.wrap : p.slot; other.remove(); if (node.parentNode !== box) box.append(node); }
  const want = order.filter((p) => !p.home).map((p) => p.wrap), have = [...$('yard').querySelectorAll('.pet-wrap')];
  if (want.some((w, i) => w !== have[i])) $('yard').append(...want);
  pals.forEach(draw);
  $('yard').style.left = $('homes').children.length && innerWidth > 640 ? '150px' : '';
  layoutFrames();
  drawDock(); drawCards(); if (!$('shop').hidden) drawShop();
  $('coins').textContent = coins; $('joybar').style.width = `${joy}%`; $('xpbar').style.width = `${xp}%`;
  drawDemo(); C.changed?.();
}
function select(p, { show = true } = {}) {
  selected = p; mode = p ? 'continue' : 'new'; change(); if (!$('logpanel').hidden && p) drawLog(p);
  if (p && show && !p.home) p.wrap.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', inline: 'nearest', block: 'nearest' });
}
function work(p, forever = false) {
  clearInterval(p.timer); clearTimeout(p.endTimer); p.busy = true; const steps = ['think', 'read', 'run', 'edit']; let i = 2; p.action = forever ? 'run' : 'think';
  p.timer = setInterval(() => { if (p.asks.length) return; p.action = steps[i++ % 4]; draw(p); }, 3500);
  if (!forever) p.endTimer = setTimeout(() => finish(p), 14000);
}
function finish(p) {
  clearInterval(p.timer); clearTimeout(p.endTimer); p.busy = false; p.queued = []; p.helpers = []; p.unread = selected === p && !$('logpanel').hidden ? 0 : p.unread + 1; p.log.push(['pet', 'All done! I checked it twice.']);
  coins += 6; xp = Math.min(95, xp + 8); p.action = p.home ? 'sleep' : 'cheer'; floatUp(p, '🪙', 3); change(); if (selected === p && !$('logpanel').hidden) drawLog(p);
  if (p.booked) { p.booked = false; setTimeout(() => ACT.vacation(p), 900); return; }
  p.endTimer = setTimeout(() => { if (p.action === 'cheer') { p.action = 'idle'; change(); } }, 2600);
}

// ---------- what each action does ----------
const ACT = {
  pet(p) { did('pet'); if (p.action === 'sleep' || p.home) return; joy = Math.min(100, joy + 2); floatUp(p, '❤️', 3); hop(p); change(); },
  stop(p) { did('stop'); clearInterval(p.timer); clearTimeout(p.endTimer); p.busy = false; p.asks = []; p.lock = null; p.queued = []; p.helpers = []; p.action = p.home ? 'sleep' : 'oops'; p.log.push(['tool', 'You stopped it.']); change(); say(p, 'Okay, stopping!', 2500); toast(`${p.name} stopped. The conversation stays.`); p.endTimer = setTimeout(() => { if (p.action === 'oops') { p.action = 'idle'; change(); } }, 1800); },
  log(p) { did('log'); openLog(p); },
  btw(p) { did('btw'); select(p); const t = $('prompt'); if (!t.value.startsWith('/btw')) t.value = `/btw ${t.value}`; t.focus(); t.setSelectionRange(t.value.length, t.value.length); toast(`Ask ${p.name} something on the side. Its work goes on.`); },
  talk(p) { select(p); $('prompt').focus(); },
  answer(p) { select(p); const b = document.querySelector(`.askcard[data-pal="${p.id}"] button`); b?.focus(); if (b) animate(b.closest('.askcard'), [{ scale: 1 }, { scale: 1.05 }, { scale: 1 }], { duration: 300 }); },
  async treat(p, from) {
    did('treat'); if (coins < 5) { toast('Treats cost 🪙5. Finished tasks earn coins.'); from?.classList.remove('shake'); void from?.offsetWidth; from?.classList.add('shake'); return; }
    coins -= 5; joy = Math.min(100, joy + 15); $('coins').textContent = coins; if (from) await fly('🍰', from.x === undefined ? middle(from) : from, middle(place(p)));
    floatUp(p, '❤️', 4); hop(p); say(p, 'Yummy!! 🍰'); change();
  },
  dress(p) { did('dress'); select(p); openShop('dress'); },
  async nap(p) {
    if (!free(p)) return toast(`${p.name} is busy. Stop it first, or let it finish.`);
    did('nap'); p.bubble.classList.remove('show'); const from = p.from || middle(p.el), ghost = bodyOf(p); p.from = null; clearTimeout(p.endTimer); p.action = 'sleep'; p.home = true; change(); p.house.style.visibility = 'hidden'; p.house.scrollIntoView({ block: 'nearest' });
    await fly(ghost, from, middle(p.house), { ms: 650, arc: 60, scale: .25 }); p.house.style.visibility = ''; animate(p.house, [{ scale: .8 }, { scale: 1.08 }, { scale: 1 }], { duration: 300 }); toast(`${p.name} went to bed 😴`);
  },
  async out(p) { const from = middle(p.house); p.home = false; p.action = p.busy ? 'run' : 'idle'; select(p); p.el.style.visibility = 'hidden'; const ghost = bodyOf(p); ghost.style.visibility = ''; await fly(ghost, from, middle(p.el), { ms: 600, arc: 70 }); p.el.style.visibility = ''; hop(p); },
  async wake(p) { did('wake'); await ACT.out(p); say(p, '*yawn* Oh! Hi!'); $('prompt').focus(); },
  async call(p) { did('call'); await ACT.out(p); say(p, 'Coming! I brought my laptop.'); },
  vacation(p) {
    did('vacation'); if (p.busy) { p.booked = true; change(); return toast(`Vacation booked. ${p.name} leaves after this task.`); }
    clearTimeout(p.endTimer); p.home = false; p.busy = true; p.action = 'vacation'; change(); p.el.querySelectorAll('.p-vacation .sign').forEach((t, i) => { t.textContent = ['At the beach,', 'be right back!'][i]; });
    p.endTimer = setTimeout(() => { p.busy = false; p.tired = false; p.memory = 12; p.action = 'fresh'; change(); floatUp(p, '✨', 4); say(p, 'So much room in my head!'); p.endTimer = setTimeout(() => { p.action = 'idle'; change(); }, 2500); }, 4500);
  },
  terminal(p) { did('terminal'); toast(`⌨️ Would open Terminal in ${p.cwd} for ${p.name}.`); },
  card(p, anchor) {
    did('card'); const row = (a, b) => el('div', { className: 'ic-row' }, el('span', { textContent: a }), el('b', { textContent: b })), bar = el('div', { className: 'ic-bar' }, el('i', { className: p.tired ? 'hot' : p.memory > 40 ? 'warm' : '' })); bar.firstChild.style.width = `${p.memory}%`;
    pop(anchor, [el('h4', { textContent: `🪪 ${p.name}` }), el('div', { className: 'ic-role', textContent: p.role }), el('h5', { textContent: 'Burn-out' }), bar, row(p.tired ? '😮‍💨 Burnt out' : p.memory > 40 ? '🙂 A bit busy' : '😄 Fresh', `${p.memory}%`), el('h5', { textContent: 'Salary' }), row('💸 412k tokens', '≈ $1.86'), el('h5', { textContent: 'Contract' }), row('Model', 'Opus'), row('Jobs done', '7'), el('small', { textContent: `📁 ${p.cwd}` })], { cls: 'infocard', label: `Information card of ${p.name}` });
  },
  role(p, anchor) {
    const input = el('input', { value: p.role, maxLength: 40, placeholder: 'What is this pal responsible for?' }); input.setAttribute('aria-label', 'Job title');
    const save = () => { did('role'); p.role = input.value.trim(); closePop(); change(); toast(`🏷️ ${p.name} got a new name tag`); };
    input.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } };
    pop(anchor, [el('div', { className: 'gm-head', textContent: `${p.name}'s job` }), input, el('div', { className: 'ask-btns' }, btn('ask-yes', 'Save', save))], { label: 'Rename its job', focus: input }); input.select();
  },
  bye(p, anchor) {
    pop(anchor, [el('b', { textContent: `Say bye to ${p.name}?` }), el('small', { textContent: free(p) && !p.home ? 'This ends its session and removes it for good. Just a break? Send it for a nap.' : 'This ends its session and removes it for good.' }),
      el('div', { className: 'ask-btns' }, btn('stay', `${p.name} stays`, () => closePop(true)), btn('gone', '👋 Bye for good', () => { did('bye'); closePop(); remove(p); }))], { cls: 'confirm', label: `Say bye to ${p.name}?` });
  },
  group(p, anchor) { groupMenu(p, anchor); },
};
function remove(p) {
  clearInterval(p.timer); clearTimeout(p.endTimer); floatUp(p, '👋'); (p.home ? p.slot : p.wrap).classList.add('leaving'); toast(`Said bye to ${p.name} 👋`); if (!$('logpanel').hidden) $('logpanel').hidden = true;
  setTimeout(() => { pals.splice(pals.indexOf(p), 1); p.wrap.remove(); p.slot.remove(); select(selected === p ? pals[0] || null : selected); }, calm.matches ? 0 : 450);
}

// ---------- small windows next to what you clicked ----------
let popEl = null, popFrom = null;
function closePop(back) { if (!popEl) return; popEl.remove(); popEl = null; const f = popFrom; popFrom = null; f?.setAttribute?.('aria-expanded', 'false'); if (back) f?.focus?.({ preventScroll: true }); }
function pop(anchor, nodes, { cls = '', label = '', focus } = {}) {
  const again = popFrom === anchor && popEl?.getAttribute('aria-label') === label; closePop(); if (again) return;
  popFrom = anchor; anchor.setAttribute?.('aria-expanded', 'true'); const m = popEl = el('div', { className: `gmenu pop ${cls}` }, ...nodes.filter(Boolean)); m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', label); document.body.append(m);
  const r = anchor.getBoundingClientRect(), up = r.top - m.offsetHeight - 10, x = Math.max(8, Math.min(r.left + r.width / 2 - m.offsetWidth / 2, innerWidth - m.offsetWidth - 8));
  Object.assign(m.style, { left: `${x}px`, top: `${up > 48 ? up : Math.min(r.bottom + 10, innerHeight - m.offsetHeight - 8)}px` });
  (focus || m.querySelector('button, input'))?.focus({ preventScroll: true }); m.tabIndex = -1; if (!m.contains(document.activeElement)) m.focus({ preventScroll: true });
}
const item = (icon, label, note, onclick, act = '') => btn('pm-item', [el('i', { textContent: icon }), el('span', {}, el('b', { textContent: label }), note && el('small', { textContent: note }))], onclick, { data: { act } });
let popGuard = 0;                                                              // the click that opened it does not close it
document.addEventListener('pointerdown', (e) => { popGuard = popEl; if (popEl && !popEl.contains(e.target) && !popFrom?.contains?.(e.target)) closePop(); }, true);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (popEl) { closePop(true); e.preventDefault(); e.stopImmediatePropagation(); } return; }
  if (popEl && !C.keys && /^Arrow(Up|Down)$/.test(e.key) && document.activeElement.tagName !== 'INPUT') { const list = [...popEl.querySelectorAll('button:not(:disabled)')], i = list.indexOf(document.activeElement); if (list.length) { e.preventDefault(); list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus(); } }
}, true);

const COLORS = ['#ff7eb0', '#5aa7ff', '#3fc88a', '#ffb347', '#a98bff'];
function groupMenu(p, anchor) {
  const redraw = () => { change(); const a = popFrom; closePop(); groupMenu(p, a); };
  const row = (g) => { const on = p ? p.group === (g?.id || '') : false, r = el('div', { className: `gm-row ${on ? 'on' : ''}` }); if (g) { r.style.setProperty('--g', g.color); r.append(btn('gm-dot', '', () => { did('groups'); g.color = COLORS[(COLORS.indexOf(g.color) + 1) % COLORS.length]; redraw(); }, { title: 'Change the colour', ariaLabel: `Colour of ${g.name}` })); }
    r.append(btn('gm-pick', `${on ? '✓ ' : ''}${g ? g.name : 'No group'}`, () => { if (!p) { const q = pals.find((x) => x.group === g.id); closePop(); if (!q) return toast(`Nobody is in ${g.name} yet`); select(q); return $('modeGroup').click(); } did('group'); p.group = g?.id || ''; closePop(); change(); hop(p); toast(g ? `${p.name} joined ${g.name}` : `${p.name} is on its own`); }));
    if (g) { const del = btn('gm-ico', '🗑', () => { if (del.textContent !== 'Sure?') { del.textContent = 'Sure?'; del.classList.add('danger'); return; } did('groups'); groups.splice(groups.indexOf(g), 1); pals.forEach((q) => { if (q.group === g.id) q.group = ''; }); redraw(); }, { title: 'Delete the group (its pals stay)', ariaLabel: `Delete ${g.name}` });
      r.append(btn('gm-ico', '✏️', () => { const i = el('input', { className: 'gm-input', value: g.name }); r.replaceChildren(i); i.focus(); i.onkeydown = (e) => { if (e.key === 'Enter') { did('groups'); g.name = i.value.trim() || g.name; redraw(); } }; }, { title: 'Rename', ariaLabel: `Rename ${g.name}` }), del); } return r; };
  const add = el('input', { className: 'gm-input', placeholder: '➕ New group…', maxLength: 24 }), make = () => { if (!add.value.trim()) return add.focus(); did('groups'); if (p) did('group'); const g = { id: `g${uid++}`, name: add.value.trim(), color: COLORS[groups.length % COLORS.length] }; groups.push(g); if (!p) return redraw(); p.group = g.id; closePop(); change(); hop(p); };
  add.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); make(); } };
  pop(anchor, [el('div', { className: 'gm-head', textContent: p ? `Group for ${p.name}` : '🗂️ Groups: pick one to write to all of it' }), p && row(null), ...groups.map(row), el('div', { className: 'gm-row gm-new' }, add, btn('gm-ico', 'Add', make))], { cls: 'wide', label: 'Groups' });
}

// ---------- cards that need an answer: above the pal, always visible ----------
function drawCards() {
  const list = pals.flatMap((p) => [...p.asks.slice(0, 1).map((a) => [p, a]), ...(p.lock ? [[p, p.lock]] : [])]), key = list.map(([p, a]) => p.id + a.kind).join();
  if ($('askdock')._key !== key) {
    $('askdock')._key = key;
    $('askdock').replaceChildren(...list.map(([p, a]) => {
      const box = el('div', { className: `askcard ${a.kind === 'skill' ? 'lockcard' : ''}`, data: { pal: p.id } }), done = (id) => { did(id); p.asks.shift(); if (!p.asks.length && p.busy) work(p); change(); };
      const title = el('div', { className: 'ask-title' }, a.kind === 'skill' ? `🔒 ${p.name} can't start /deploy on its own` : a.kind === 'question' ? `🙋 ${p.name} ${a.title}` : `🙋 ${p.name} would like to `, a.kind === 'permission' && el('b', { textContent: a.title }));
      if (a.kind === 'permission') box.append(title, el('pre', { className: 'ask-body', textContent: a.body }), el('div', { className: 'ask-btns' }, btn('ask-yes', '✅ Allow', () => { floatUp(p, '👍', 2); done('answer'); }), btn('ask-no', '🙅 No', () => done('answer')), btn('ask-always', 'Always allow npm install', () => done('answer'))));
      else if (a.kind === 'question') box.append(title, el('div', { className: 'q-text', textContent: a.text }), ...a.options.map((o) => btn('q-opt', el('b', { textContent: o }), () => done('question'))), el('input', { className: 'q-other', placeholder: 'Or type something else…', onkeydown: (e) => { if (e.key === 'Enter') done('question'); } }), el('div', { className: 'ask-btns' }, btn('ask-no', 'Skip', () => done('question'))));
      else box.append(title, el('div', { className: 'ask-more', textContent: 'Some skills are reserved for you to start.' }), el('div', { className: 'ask-btns' }, btn('ask-yes', '▶ Run /deploy', () => { did('skill'); p.lock = null; work(p); change(); }), btn('ask-no', 'Dismiss', () => { did('skill'); p.lock = null; change(); })));
      return box;
    }));
  }
  placeCards();
}
function placeCards() {
  for (const c of $('askdock').children) {
    if (innerWidth <= 900) { c.style.left = c.style.top = ''; continue; }
    const p = pals.find((q) => q.id === c.dataset.pal); if (!p) continue;
    const r = place(p).getBoundingClientRect(), side = [$('logpanel'), $('shop')].find((x) => !x.hidden && x.offsetWidth), right = side ? side.getBoundingClientRect().left - 10 : innerWidth - 10;   // a question is never under an open window
    const x = p.home ? r.right + 8 : r.left + r.width / 2 - c.offsetWidth / 2, y = p.home ? r.top : r.top + 14 - c.offsetHeight - (C.lift?.(p) || 0);
    c.style.left = `${Math.max(10, Math.min(x, right - c.offsetWidth))}px`; c.style.top = `${Math.max(104, y)}px`;
  }
}
setInterval(placeCards, 200);
document.addEventListener('keydown', (e) => {                                  // as in the app: Enter allows and Esc says no, unless you are doing something else
  if (e.defaultPrevented || !['Enter', 'Escape'].includes(e.key) || C.busyKeys?.()) return;
  const a = document.activeElement, first = document.querySelector('.askcard:not(.lockcard) .ask-yes'); if (!first || (a !== document.body && a !== $('prompt')) || $('prompt').value) return;
  e.preventDefault(); (e.key === 'Enter' ? first : first.nextSibling).click();
});

// ---------- log, shop, manager, theme: only sketched, they stay as they are ----------
function openLog(p, helper) { p.unread = 0; select(p); $('shop').hidden = true; $('logpanel').hidden = false; drawLog(p, helper); }
function drawLog(p, helper) {
  p.unread = 0; draw(p); const L = $('logpanel');
  L.replaceChildren(el('div', { className: 'phead' }, el('h3', { textContent: helper ? `🐣 ${helper}` : `📜 ${p.name}` }), btn('chip', '⤢ Wider', () => L.classList.toggle('wide')), btn('x', '✕', () => { L.hidden = true; p.wrap.focus({ preventScroll: true }); }, { ariaLabel: 'Close the log' })),
    helper ? btn('chip', `← Back to ${p.name}'s log`, () => drawLog(p)) : el('div', { className: 'lognow' }, el('div', { className: 'now-line', textContent: TEXT[p.asks.length ? 'ask' : p.action] || '🙂 Ready for a task' }), el('div', { className: 'now-kids' }, ...p.helpers.map((h) => btn('chip', `🐣 ${h}`, () => { did('helper'); drawLog(p, h); })))),
    el('div', { className: 'entries', tabIndex: 0 }, ...(helper ? [['tool', 'Task: look for every use of the old button']] : [['you', 'Can you tidy up the header?'], ['pet', 'Sure! I looked at the header and moved the logo. Want me to do the menu too?'], ...p.log]).map(([k, t]) => el('div', { className: `entry ${k}`, textContent: t }))));
}
const HATS = [['none', '🚫', 'No hat', 0], ['bow', '🎀', 'Bow', 10], ['party', '🥳', 'Party', 12], ['beanie', '🧶', 'Beanie', 14], ['crown', '👑', 'Crown', 60], ['flowers', '🌸', 'Flowers', 18]];
function openShop(view = 'shop') { if (C.shop) return C.shop(view); $('logpanel').hidden = true; $('shop').hidden = false; drawShop(); }
function drawShop() {
  if (C.shop) return C.shop();
  $('shop').replaceChildren(el('div', { className: 'phead' }, el('h3', { textContent: selected ? `🛍️ Dress up ${selected.name}` : '🛍️ Shop' }), btn('x', '✕', () => { $('shop').hidden = true; }, { ariaLabel: 'Close the shop' })),
    el('div', { className: 'items' }, ...HATS.map(([id, e, name, price]) => btn(`item ${selected?.hat === id ? 'on' : ''}`, [el('span', { className: 'e', textContent: e }), name, price ? el('span', { className: 'pr', textContent: `🪙${price}` }) : null].filter(Boolean), () => { if (!selected) return; if (coins < price) return toast(`Need 🪙${price - coins} more coins`); coins -= price; selected.hat = id; change(); hop(selected); }))), el('small', { textContent: 'The shop itself stays as it is today.' }));
}
const ANCHOR = (e) => e.currentTarget;
function managerMenu(e) { pop(ANCHOR(e), [el('div', { className: 'gm-head', textContent: '👉 Manager' }), item('🤝', 'Hire', 'Find the right pal for a job', () => { did('hire'); closePop(true); toast('🤝 Opens the Hire panel, as today'); }), item('📏', 'Standards', 'How you expect pals to work', () => { did('standards'); closePop(true); toast('📏 Opens your Standards, as today'); })], { label: 'Manager' }); }
$('manager').innerHTML = HAND; $('manager').onclick = $('managerBtn2').onclick = managerMenu;
M_shopfront.setupShopfront(() => { did('shop'); if ($('shop').hidden) openShop(); else $('shop').hidden = true; }); $('shopBtn2').onclick = () => $('shopfront').click();
$('newsBtn2').onclick = (e) => { did('news'); e.currentTarget.classList.add('seen'); pop(ANCHOR(e), [el('div', { className: 'gm-head', textContent: '🎁 Update available' }), item('⬆️', 'Update now', 'Restarts by itself', () => { closePop(true); toast('Would update now'); }), item('🐾', 'Let the guide tell me', '', () => { closePop(true); toast('The guide would walk you through it'); })], { label: "What's new" }); };
const drawAlerts = () => { const b = $('notifyBtn2'); b.textContent = alerts ? '🔔' : '🔕'; b.classList.toggle('off', !alerts); b.title = alerts ? 'Alerts are on' : 'Alerts are off'; b.setAttribute('aria-label', 'Alerts'); b.setAttribute('aria-pressed', alerts); };
$('notifyBtn2').onclick = () => { did('alerts'); alerts = !alerts; drawAlerts(); toast(alerts ? '🔔 Alerts on' : '🔕 Alerts off'); }; drawAlerts();
$('themeBtn2').onclick = (e) => pop(ANCHOR(e), [el('div', { className: 'gm-head', textContent: 'Theme' }), ...['Meadow', 'Autumn', 'Beach', 'Night'].map((t) => btn('gm-pick', `${t === theme ? '✓ ' : ''}${t}`, () => { did('theme'); theme = t; closePop(true); toast(`🎨 ${t} (the mockup stays in Meadow)`); }))], { label: 'Theme' });

// ---------- the message box ----------
const crew = (p) => (p?.group ? pals.filter((q) => q.group === p.group) : []);
function drawDock() {
  const team = crew(selected), g = groups.find((x) => x.id === selected?.group); if (mode === 'group' && team.length < 2) mode = 'continue';
  const p = mode === 'continue' ? selected : null, busy = !!p?.busy;
  $('modeContinue').disabled = !selected; $('selName').textContent = selected?.name || '…'; $('modeContinue').classList.toggle('on', !!p); $('modeNew').classList.toggle('on', mode === 'new' || !selected); $('cwdRow').classList.toggle('show', mode === 'new' || !selected);
  $('modeGroup').hidden = team.length < 2; $('modeGroup').textContent = `📣 ${g?.name || ''}`; $('modeGroup').classList.toggle('on', mode === 'group');
  $('prompt').placeholder = p ? (busy ? (innerWidth <= 640 ? 'Add something…' : `Add something for ${p.name} while it works…`) : `Tell ${p.name} what to do next…`) : mode === 'group' ? `Tell everyone in ${g.name}…` : 'Give a new pal a task…';
  $('go').textContent = mode === 'group' ? `Tell all ${team.length}` : busy ? 'Queue' : 'Go!'; $('nowBtn').hidden = !busy;
  $('queued').hidden = !p?.queued.length; $('queued').replaceChildren(...(p?.queued || []).map((q) => el('div', { className: 'qitem' }, el('span', { className: 'qtext', textContent: `📨 queued: ${q}` }), btn('qnow', '⚡ Send now', () => { did('now'); p.queued = p.queued.filter((x) => x !== q); say(p, 'Reading it now!'); change(); }))));
}
$('modeContinue').onclick = () => { mode = 'continue'; drawDock(); C.changed?.(); }; $('modeGroup').onclick = () => { mode = 'group'; drawDock(); C.changed?.(); $('prompt').focus(); }; $('modeNew').onclick = () => { did('new'); mode = 'new'; drawDock(); C.changed?.(); $('prompt').focus(); };
const NAMES = ['Waffle', 'Nutmeg', 'Olive', 'Sprout', 'Maple', 'Pickle', 'Truffle', 'Poppy'];
function send(now) {
  const text = $('prompt').value.trim(); if (!text) return $('prompt').focus(); $('prompt').value = ''; $('slash').hidden = true; let p = selected;
  if (/^\/(allowed|mcp|summarize|explain|manager)/.test(text)) { did('commands'); return toast(`${text.split(' ')[0]} runs as today`); }
  if (mode === 'group') { did('crew'); const team = crew(p); for (const q of team) { q.log.push(['you', text]); if (q !== p) fly('✈️', middle($('go')), middle(place(q)), { ms: 700 }); if (q.busy) q.queued.push(text); else { q.home = false; work(q); } } toast(`📣 Told everyone in ${groups.find((g) => g.id === p.group).name}`); return change(); }
  if (mode === 'new' || !p) { if (pals.length >= 12) return toast('The yard is full: 12 pals'); p = makePal(NAMES[uid % NAMES.length], uid % 16, { role: 'New here' }); p.log.push(['you', text]); work(p); return select(p); }
  if (text.startsWith('/btw')) { did('btw'); p.log.push(['you', text]); toast(`💬 ${p.name} answers on the side`); return setTimeout(() => say(p, 'btw: about halfway, going well!', 6000), 900); }
  p.log.push(['you', text]);
  if (p.busy && !now) { did('queue'); p.queued.push(text); return change(); }
  if (p.busy) { did('now'); say(p, 'Oh! On it right away.'); return change(); }
  did('talk'); p.home = false; work(p); say(p, 'On it!'); select(p);
}
$('form').onsubmit = (e) => { e.preventDefault(); send(false); }; $('nowBtn').onclick = () => send(true);
$('prompt').onkeydown = (e) => { if (e.key === 'Enter' && e.altKey) { e.preventDefault(); document.execCommand('insertText', false, '\n'); return; } if (e.key === 'Enter' && !e.altKey && !$('prompt').value.trim() && !document.querySelector('.askcard')) e.preventDefault(); if (e.key === 'Enter' && !e.altKey && $('prompt').value.trim()) { e.preventDefault(); e.stopPropagation(); send(e.ctrlKey); } if (e.key === 'Escape' && $('prompt').value) { e.preventDefault(); $('slash').hidden = true; $('prompt').blur(); } };
$('prompt').oninput = () => { const v = $('prompt').value, list = [['/btw', 'Side question, without interrupting'], ['/summarize', 'What was done today'], ['/allowed', 'What you always allow'], ['/mcp', 'MCP servers'], ['/compact', 'A vacation'], ['/manager', 'Find someone for a job'], ['/explain', 'Call the guide']].filter(([c]) => c.startsWith(v)); $('slash').hidden = !v.startsWith('/') || !list.length;
  $('slash').replaceChildren(...list.map(([c, t]) => btn('', [el('b', { textContent: c }), ` ${t}`], () => { did('commands'); $('prompt').value = `${c} `; $('slash').hidden = true; $('prompt').focus(); }))); };
// The wide writing view: one button in the box opens it, the same button, Esc, a click outside or sending closes it. The text stays.
const WIDE = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const isWide = () => document.body.classList.contains('writing');
function setWide(on) {
  document.body.classList.toggle('writing', on); $('writedim').hidden = !on; const b = $('wideBtn'), name = on ? 'Make it small again (Esc)' : 'Write in a bigger view (Alt+↑)';
  b.innerHTML = WIDE(on ? 'M20 4 14 10M14 5v5h5M4 20l6-6M10 19v-5H5' : 'M14 10 20 4M15 4h5v5M10 14l-6 6M9 20H4v-5'); b.title = name; b.setAttribute('aria-label', name); b.setAttribute('aria-expanded', on); $('prompt').focus({ preventScroll: true });
}
setWide(false); $('prompt').blur(); $('wideBtn').onclick = () => { did('size'); setWide(!isWide()); }; $('writedim').onclick = () => setWide(false);
for (const [id, ev] of [['form', 'submit'], ['nowBtn', 'click']]) $(id).addEventListener(ev, () => setTimeout(() => { if (isWide() && !$('prompt').value) setWide(false); }));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isWide() && !popEl && $('slash').hidden) { e.preventDefault(); e.stopImmediatePropagation(); setWide(false); } }, true);
$('cwdBtn').onclick = (e) => pop(ANCHOR(e), [el('div', { className: 'gm-head', textContent: 'Folders you used before' }), ...['~/projects/web', '~/projects/api', '~/Downloads'].map((f) => btn('gm-pick', f, () => { did('folder'); $('cwd').value = f; closePop(true); }))], { label: 'Folders' });
new ResizeObserver(() => isWide() || document.documentElement.style.setProperty('--dock-top', `${document.querySelector('.dock').offsetHeight + 24}px`)).observe(document.querySelector('.dock'));

// ---------- the mockup's own bar ----------
const STATES = [['', 'State…'], ['idle', 'Idle'], ['work', 'Working'], ['helpers', 'Working + helpers'], ['ask', 'Needs your OK'], ['question', 'Has a question'], ['skill', 'Locked skill'], ['tired', 'Burnt out'], ['mail', 'Has news'], ['nap', 'Napping'], ['wfh', 'Works from home']];
$('demoState').replaceChildren(...STATES.map(([value, textContent]) => el('option', { value, textContent })));
$('demoState').onchange = (e) => {
  const p = selected, s = e.target.value; e.target.value = ''; if (!p || !s) return; clearInterval(p.timer); clearTimeout(p.endTimer);
  Object.assign(p, { asks: [], lock: null, helpers: [], queued: [], busy: false, home: false, tired: false, booked: false, action: 'idle', memory: Math.min(p.memory, 55) });
  if (['work', 'helpers', 'ask', 'question', 'wfh'].includes(s)) work(p, true); if (s === 'helpers') p.helpers = ['Scout', 'Pip']; if (s === 'ask') p.asks = [PERM()]; if (s === 'question') p.asks = [QUESTION()]; if (s === 'skill') p.lock = { kind: 'skill' };
  if (s === 'tired') { p.tired = true; p.memory = 82; } if (s === 'mail') p.unread = 2; if (s === 'nap' || s === 'wfh') { p.home = true; if (s === 'nap') p.action = 'sleep'; } select(p);
};
function drawDemo() { $('demoState').options[0].textContent = selected ? `${selected.name}: state…` : 'State…'; }
$('demoIdeas').onchange = (e) => document.body.classList.toggle('noideas', !e.target.checked);
$('demoList').onclick = () => { const c = $('checks'); c.hidden = !c.hidden; $('demoList').setAttribute('aria-expanded', !c.hidden); drawChecks(); };
for (const a of document.querySelectorAll('.demo .tab')) if (document.title.startsWith(a.querySelector('b').textContent + ' ')) { a.classList.add('on'); a.setAttribute('aria-current', 'page'); }

function start(concept) {
  C = concept; counted(); M_fence.setupFence();
  makePal('Biscuit', 9, { role: 'Tidies the docs', hat: 'none' }); makePal('Bramble', 3, { role: 'Release helper', tired: true, memory: 82 });
  makePal('Mochi', 0, { role: 'Front-end dev', group: 'fe', busy: true, helpers: ['Scout', 'Pip'], memory: 46 }); makePal('Clover', 10, { role: 'Test writer', group: 'fe', busy: true, asks: [PERM(), QUESTION()] });
  makePal('Juniper', 4, { role: 'Database expert', home: true, action: 'sleep', unread: 2 }); makePal('Hazel', 1, { role: 'API builder', home: true, busy: true });
  select(pals[0], { show: innerWidth <= 640 }); addEventListener('resize', () => change()); document.fonts?.ready.then(change);
  Object.assign(window, { mock: { pals, tried, keyed, ACTIONS, select } });              // (for the automatic check)
}
