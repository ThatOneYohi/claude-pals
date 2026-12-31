import { LOOKS, lookOf, lookNumber } from './pet.js';
import { FACE, KINDS as FACE_KINDS, SPECIES_ICON, faceOk, faceFits } from './face.js';
import { renderMarkdown, plainMarkdown } from './md.js';
import { setupThemes, applyTheme, tryTheme, settle, themesHere, chooseTheme, themeFolder } from './theme.js';
import { setupSettings, setupClaude, setupLimits, whenText, showSwitch, closeSettings, anchor, small } from './settings.js';
import { setupBook, used, moment } from './book.js';
import { placeHelpers } from './helpers.js';
import { watchSize } from './toosmall.js';
import { setupInfo } from './info.js';
import { mark, waitLine } from './flow.js';
import { setupBeside } from './beside.js';
import { setupManager } from './manager.js';
import { setupSky, setPlace } from './sky.js';
import { setupWorlds, world, plain, paint, setGear, houseArt, mailbox, sendMail, layoutSoon } from './worlds.js';
import { SHOPS, YARD_HATS } from './items.js';
import { kindOf, KIND_NAMES } from './kinds.js';
import { setupWeather, placeWeather } from './weather.js';
import { setupPortal, lookAtTheme } from './portal.js';
import { leave, comeBack, forget } from './away.js';
import { setupShopfront } from './shopfront.js';
import { setupNews } from './news.js';
import { setupWheel, RING } from './wheel.js';
import { setupKeys } from './keys.js';
import { splitTags, openTag, matchTags } from './tags.js';
import { AWAY, touch, buzz, setupScreen, setupMenu, setupPairing, setupPhoneCard, setupOffline } from './phone.js';

const $ = (id) => document.getElementById(id);
// The key to the server. On the laptop it comes in the link and is kept in this browser, so it doesn't stay in the address bar.
// From outside it is a cookie that this script can't read, and the token is no use there (see remote.mjs).
let TOKEN = AWAY ? '' : new URLSearchParams(location.search).get('t') || '';
try { if (TOKEN) localStorage.setItem('pals-token', TOKEN); else if (!AWAY) TOKEN = localStorage.getItem('pals-token') || ''; } catch {}
if (new URLSearchParams(location.search).has('t')) history.replaceState(null, '', location.pathname + location.hash);
let known = AWAY || !!TOKEN;                                                   // as far as we know, the server lets us in
let live = false;                                                              // we hear from it right now, so what we show is up to date
document.documentElement.toggleAttribute('data-away', AWAY);
const PAGE = Math.random().toString(36).slice(2);

// If the server restarts with newer page files, this tab would keep running old code and quietly ignore
// anything new it doesn't understand. So: notice, and refresh (everything important is kept by the server).
const BUILD = document.querySelector('meta[name="build"]')?.content;
let outdatedShown = false;
function outdated() {
  if (outdatedShown) return;
  outdatedShown = true;
  if (!$('prompt').value.trim() && !attached.length && ![...drafts.values()].some((d) => d.images.length) && !manager.unsaved()) { toast('✨ Updated! Refreshing…'); setTimeout(() => location.reload(), 1200); return; }
  $('update').hidden = false;                                                  // you're mid-sentence: let you finish
  $('updateBtn').onclick = () => location.reload();
}

// ---------- game save (the server keeps the master copy; localStorage is a fallback) ----------
const SAVE_KEY = 'claudePals.v1', SEL_KEY = 'claudePals.sel', HOME_KEY = 'claudePals.home';
const defaults = { xp: 0, coins: 0, tasks: 0, joy: 70, hat: 'none', owned: ['none'], wardrobe: ['dress'], face: [], gear: [], guide: null };
let save = { ...defaults };
try { save = { ...defaults, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch {}
let saveTimer;
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { if (live) api('/api/save', { save, page: PAGE }).catch(() => {}); }, 600);   // (never from a page that slept: it would undo what you earned since)
}

const levelOf = (xp) => 1 + Math.floor(Math.sqrt(xp / 25));
const xpAt = (lv) => (lv - 1) ** 2 * 25;

function renderStats() {
  const lv = levelOf(save.xp);
  $('lvl').textContent = lv;
  $('coins').textContent = save.coins;
  $('xpbar').style.width = `${Math.round(((save.xp - xpAt(lv)) / (xpAt(lv + 1) - xpAt(lv))) * 100)}%`;
  $('joybar').style.width = `${Math.max(0, Math.min(100, save.joy))}%`;
  for (const p of pets.values()) p.el.dataset.mood = save.joy < 30 ? 'sad' : 'ok';
}
function addXp(xp, coins) {
  const before = levelOf(save.xp);
  save.xp += xp; save.coins += coins;
  if (save.coins >= 10 && !hasClothes()) moment('afford');                     // (the cheapest hat)
  if (levelOf(save.xp) > before) toast(`🎉 Level up! You are level ${levelOf(save.xp)}`);
}
const hasClothes = () => save.owned.length > 1 || save.wardrobe.length > 1 || save.face.length > 0 || save.gear.length > 0;
function addJoy(n) { save.joy = Math.max(0, Math.min(100, save.joy + n)); }

// ---------- tiny helpers ----------
let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

async function api(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json', ...(TOKEN ? { 'x-pet-token': TOKEN } : {}) }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || (r.status >= 500 ? "I can't reach Claude Pals right now." : `Request failed (${r.status})`)), { status: r.status });
  return data;
}

// ---------- pets ----------
const pets = new Map();   // id -> pet (also holds sub-agent kids, keyed by tool_use id)
let selected = null, lastPal = null;   // lastPal: the pal you selected last (a helper can be selected too)
let groups = [];   // [{id, name, color}]: pals in the same group stand (and sleep) together; a pal's group id is p.group
const ACTION_TEXT = {
  idle: '', read: '📖 Reading', search: '🔍 Searching', edit: '🔨 Editing', run: '💻 Running', web: '🔭 Looking online',
  think: '💭 Thinking', cheer: '🎉 All done!', oops: '😵 Oops!', sleep: '💤 Napping', ask: '🙋 Needs your OK', wait: '⏳ Waiting on', vacation: '🏖️ On vacation', fresh: '✨ All refreshed!',
};
let serverMode = 'ask';

// ---------- permission cards: the pal raises a hand and asks, you press Allow or No ----------
function renderAsk(p) {
  const old = p.askBox; p.askBox = null;                                       // a redrawn card takes the old one's place, so the order on screen stays put
  const place = (box) => { box._beside = p; if (old?.isConnected) old.replaceWith(box); else $('askdock').append(box); p.askBox = box; };
  p.wrap.classList.toggle('asking', p.asks.length > 0); renderHouse(p);
  if (!p.asks.length) { old?.remove(); markKeyTarget(); return; }
  const a = p.asks[0];
  const box = document.createElement('div'); box.className = 'askcard';
  box.addEventListener('click', (e) => e.stopPropagation());
  if (a.kind === 'question') {
    renderQuestionCard(p, a, box);
    if (p.asks.length > 1) box.append(Object.assign(document.createElement('div'), { className: 'ask-more', textContent: `+${p.asks.length - 1} more waiting` }));
    place(box); markKeyTarget();
    return;
  }
  const title = document.createElement('div'); title.className = 'ask-title';
  title.append(`🙋 ${p.name} would like to `, Object.assign(document.createElement('b'), { textContent: a.title }));
  box.append(title);
  if (a.body) box.append(Object.assign(document.createElement('pre'), { className: 'ask-body', textContent: a.body }));
  const btns = document.createElement('div'); btns.className = 'ask-btns';
  const mk = (cls, text, decision) => Object.assign(document.createElement('button'), { type: 'button', className: cls, textContent: text, onclick: () => answerAsk(p, a, decision, btns) });
  const yes = mk('ask-yes', '✅ Allow', 'allow'), no = mk('ask-no', '🙅 No', 'deny');
  for (const [b, k] of [[yes, '⏎'], [no, 'esc']]) b.append(' ', Object.assign(document.createElement('kbd'), { textContent: k }));   // shown on the card the keys will answer
  btns.append(yes, no);
  box.classList.add('perm'); box._pal = p; box._ask = a; box._btns = btns; a._shown ||= Date.now();
  if (a.canAlways) btns.append(mk('ask-always', a.alwaysLabel || 'Always allow edits in this folder', 'always'));
  box.append(btns);
  if (p.asks.length > 1) box.append(Object.assign(document.createElement('div'), { className: 'ask-more', textContent: `+${p.asks.length - 1} more waiting` }));
  place(box);
  markKeyTarget();
}

// Enter allows and Esc says no, for the permission card at the top of the stack (the front one: the first to ask).
// Enter keeps sending your message when you have typed one, but asks for a second press first, so it is never mistaken for an approval.
function keyTarget() { return $('askdock').querySelector('.askcard.perm'); }
function markKeyTarget() { const t = keyTarget(); for (const c of $('askdock').querySelectorAll('.askcard.perm')) c.classList.toggle('keytarget', c === t); }
let armedSend = false, lastKeyAnswer = 0;                                              // armedSend: the first Enter already warned, the next one sends
$('prompt').addEventListener('input', () => { armedSend = false; });
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.isComposing || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key !== 'Enter' && e.key !== 'Escape' || touch.matches) return;          // (on a phone you tap the buttons: the Enter of its keyboard never approves anything)
  const t = keyTarget(); if (!t) { armedSend = false; return; }
  const text = $('prompt').value.trim() || (attached.length ? '(picture)' : ''), el = document.activeElement;
  if (t._btns.querySelector('button:disabled')) { if (!text) e.preventDefault(); return; }   // that card is still being answered: wait for it, do not jump to the next one
  if (e.key === 'Enter') {
    if (text) {                                                                          // you are writing a message
      if (el !== $('prompt')) return;
      if (!armedSend) { armedSend = true; e.preventDefault(); toast(`⚠️ Not sent yet: ${t._pal.name} is waiting for your OK. Press Enter again to send your message (Esc says no to the approval).`); return; }
      armedSend = false; toast(`📨 Sent. ${t._pal.name}'s approval is still waiting: Enter allows it, Esc says no.`);
      return;                                                                            // the second Enter goes through and sends
    }
    if (el && (el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'SELECT' || el.isContentEditable || (el.tagName === 'INPUT' && el.value))) return;   // Enter already means something there
    if (Date.now() - t._ask._shown < 500 || Date.now() - lastKeyAnswer < 500) return;   // a habit-Enter, or a double tap, must not approve anything
    lastKeyAnswer = Date.now();
  }
  e.preventDefault();
  answerAsk(t._pal, t._ask, e.key === 'Enter' ? 'allow' : 'deny', t._btns);
});
// A multiple-choice question from the pal (the terminal's AskUserQuestion): click your options, or type your own.
function renderQuestionCard(p, a, box) {
  box.classList.add('qcard');
  a._sel = a._sel || a.questions.map(() => ({ picked: [], other: '' }));   // kept on the ask so a re-render doesn't lose your picks
  box.append(Object.assign(document.createElement('div'), { className: 'ask-title', textContent: `🙋 ${p.name} has ${a.questions.length > 1 ? 'some questions' : 'a question'} for you` }));
  const optBtns = [];
  const send = Object.assign(document.createElement('button'), { type: 'button', className: 'ask-yes', textContent: '✅ Send answers' });
  const skip = Object.assign(document.createElement('button'), { type: 'button', className: 'ask-no', textContent: 'Skip' });
  const answered = (i) => a._sel[i].picked.length > 0 || a._sel[i].other.trim() !== '';
  const refresh = () => {
    a.questions.forEach((q, i) => optBtns[i].forEach(({ btn, label }) => btn.classList.toggle('on', a._sel[i].picked.includes(label))));
    send.disabled = !a.questions.every((_, i) => answered(i));
  };
  a.questions.forEach((q, i) => {
    const blk = document.createElement('div'); blk.className = 'q-block';
    if (q.header) blk.append(Object.assign(document.createElement('span'), { className: 'q-head', textContent: q.header }));
    blk.append(Object.assign(document.createElement('div'), { className: 'q-text', textContent: q.question }));
    if (q.multi) blk.append(Object.assign(document.createElement('div'), { className: 'q-note', textContent: 'Pick any that apply' }));
    optBtns[i] = [];
    const other = Object.assign(document.createElement('input'), { type: 'text', className: 'q-other', placeholder: 'Or type something else…', value: a._sel[i].other, maxLength: 500 });
    for (const o of q.options) {
      const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'q-opt' });
      btn.append(Object.assign(document.createElement('b'), { textContent: o.label }));
      if (o.description && o.description !== o.label) btn.append(Object.assign(document.createElement('span'), { textContent: o.description }));
      btn.onclick = () => {
        const s = a._sel[i], at = s.picked.indexOf(o.label);
        if (q.multi) { if (at >= 0) s.picked.splice(at, 1); else s.picked.push(o.label); }
        else { s.picked = at >= 0 ? [] : [o.label]; s.other = ''; other.value = ''; }
        refresh();
      };
      optBtns[i].push({ btn, label: o.label }); blk.append(btn);
    }
    other.oninput = () => { a._sel[i].other = other.value; if (!q.multi && other.value.trim()) a._sel[i].picked = []; refresh(); };
    blk.append(other); box.append(blk);
  });
  const btns = document.createElement('div'); btns.className = 'ask-btns'; btns.append(send, skip); box.append(btns);
  send.onclick = () => answerAsk(p, a, 'answer', btns, a.questions.map((q, i) => {
    const s = a._sel[i], vals = [...s.picked]; if (s.other.trim()) vals.push(s.other.trim());
    return q.multi ? vals : vals[0];
  }));
  skip.onclick = () => answerAsk(p, a, 'deny', btns);
  refresh();
}
const yeses = new Map();                                                       // how often you said Allow to the same kind of thing
async function answerAsk(p, a, decision, btns, answers) {
  btns.querySelectorAll('button').forEach((b) => { b.disabled = true; });
  try {
    await api('/api/answer', { petId: p.id, askId: a.id, decision, answers });    // the server's 'asked' event clears the card
    used('ok'); if (decision === 'always') yeses.set('', 1);                    // (you know that button)
    if (decision === 'allow' && a.canAlways && !yeses.has('')) { const kind = a.alwaysLabel || a.title, n = (yeses.get(kind) || 0) + 1; yeses.set(kind, n); if (n > 2) moment('third-ok', { where: () => stand(p) }); }
    buzz(); floatUp(p, decision === 'deny' ? '🙅' : decision === 'answer' ? '💡' : '💚', decision === 'deny' ? 1 : 3); if (decision !== 'deny' && !p.homed) hop(p);
  }
  catch (e) {
    if (/not waiting/.test(e.message)) dropAsk(p, a.id);                      // someone answered already (another tab?)
    else { toast(e.message); btns.querySelectorAll('button').forEach((b) => { b.disabled = false; }); }
  }
}
function dropAsk(p, id) {
  closeNote(id);
  p.asks = p.asks.filter((x) => x.id !== id);
  renderAsk(p);
  if (!p.asks.length && p.action === 'ask') {                                  // back to what it was doing
    const back = p.preAsk || { action: p.busy ? 'think' : 'idle', text: '' };
    p.action = back.action; p.el.dataset.action = back.action;
    p.status.textContent = back.text; p.status.style.display = back.text ? '' : 'none';
  }
  renderDock();
}
function renderAttention() {                                                   // shows in the browser tab, even when you're elsewhere
  const n = [...pets.values()].filter((q) => !q.kid && q.asks.length).length;
  document.title = n ? `(${n}) 🙋 Claude Pals` : 'Claude Pals';
}

// ---------- locked skills: a pal tried to start a skill that only YOU may start; one click sends it as your own command ----------
function renderLocks(p) {
  for (const el of document.querySelectorAll(`.lockcard[data-pet="${p.id}"]`)) el.remove();
  for (const l of p.locks) {
    const box = document.createElement('div'); box.className = 'askcard lockcard'; box.dataset.pet = p.id; box.dataset.lock = l.id; box._beside = p;
    box.append(Object.assign(document.createElement('div'), { className: 'ask-title', textContent: `🔒 ${p.name} can't start /${l.skill} on its own` }));
    box.append(Object.assign(document.createElement('div'), { className: 'ask-more', textContent: 'Some skills are reserved for you to start. Press run and I will send it as your own message.' }));
    if (l.args) box.append(Object.assign(document.createElement('pre'), { className: 'ask-body', textContent: `/${l.skill} ${l.args}` }));
    const btns = document.createElement('div'); btns.className = 'ask-btns';
    const run = Object.assign(document.createElement('button'), { type: 'button', className: 'ask-yes' });
    run.textContent = p.busy ? `⏳ Waiting for ${p.name} to finish…` : `▶ Run /${l.skill}`; run.disabled = !!p.busy;
    run.onclick = async () => {
      run.disabled = true;
      try {
        const r = await api('/api/task', { petId: p.id, lockId: l.id });
        if (!r.queued && !r.resting) { p.busy = true; setAction(p, 'think', ''); p.status.textContent = '💭 Waking up…'; select(p); say(p, 'On it!', 3000); }
        renderDock();
      } catch (e) { toast(e.message); run.disabled = false; if (/not there/.test(e.message)) dropLock(p, l.id); }
    };
    const no = Object.assign(document.createElement('button'), { type: 'button', className: 'ask-no', textContent: 'Dismiss' });
    no.onclick = () => { api('/api/lock/dismiss', { petId: p.id, id: l.id }).catch(() => {}); dropLock(p, l.id); };
    btns.append(run, no); box.append(btns);
    $('askdock').append(box);
  }
}
function dropLock(p, id) { p.locks = p.locks.filter((x) => x.id !== id); renderLocks(p); }

function makePet(id, name, { kid = false, parent = null, cwd = '', palette = 0, pick = true, hat = 'none', outfit = 'dress', gear = {} } = {}) {
  if (pets.has(id)) return pets.get(id);
  const look = kid ? LOOKS[palette % LOOKS.length] : lookOf(palette);           // (a helper is never an easter egg)
  const wrap = document.createElement('div');
  wrap.className = kid ? 'kid' : 'pet-wrap';
  wrap.innerHTML = `
    ${kid ? '' : '<div class="bubble"></div>'}
    <div class="pet" data-action="idle" data-mood="ok" data-hat="${kid ? 'none' : HAT_IDS.includes(hat) ? hat : 'none'}" data-outfit="${kid || !OUTFIT_IDS.includes(outfit) ? (look.boy ? 'tee' : 'dress') : outfit}" data-species="${look.species}"></div>
    <div class="label"><span class="name"></span>${kid ? '' : '<span class="newdot" hidden></span>'}<br><span class="status"></span>${kid ? '' : '<br><button type="button" class="role" hidden></button><button type="button" class="pal-stop" hidden>✋ Stop</button><button type="button" class="vac" hidden><b></b><small></small></button>'}</div>
    ${kid ? '' : '<div class="kids"></div>'}`;
  const el = wrap.querySelector('.pet');
  paint(el, look, { gear, kid });
  wrap.querySelector('.name').textContent = name;

  const p = { id, name, role: '', gear, roleEl: wrap.querySelector('.role'), kid, parent, cwd, wrap, el, look, bubble: wrap.querySelector('.bubble'), status: wrap.querySelector('.status'),
    nameBox: wrap.querySelector(':scope > .label'), kidsBox: wrap.querySelector('.kids'), vacEl: wrap.querySelector('.vac'), stopEl: wrap.querySelector('.pal-stop'), tired: false, group: '', busy: false, errors: 0, log: [], action: 'idle', lastActive: Date.now(), asks: [], locks: [], preAsk: null, askBox: null, queued: [] };
  pets.set(id, p);
  (kid ? parent.kidsBox : $('yard')).appendChild(wrap);
  p.roleEl?.addEventListener('click', (e) => { e.stopPropagation(); editRole(p); });
  p.vacEl?.addEventListener('click', (e) => { e.stopPropagation(); giveVacation(p); });
  p.bubble?.addEventListener('click', (e) => { e.stopPropagation(); select(p); openLog(); });
  p.stopEl?.addEventListener('click', (e) => { e.stopPropagation(); stopPal(p); });
  Object.assign(wrap, { tabIndex: 0, ariaLabel: name }); wrap.setAttribute('role', kid ? 'button' : 'group'); p.status.id = `status-${id}`; wrap.setAttribute('aria-describedby', p.status.id);
  if (!kid) {
    wrap.addEventListener('click', (e) => tapPal(p, e));
    if (pick) select(p);
    scheduleSleep(p);
  }
  if (kid) { wrap.classList.add('clickable'); wrap.title = 'Click to see what this helper is doing'; wrap.addEventListener('click', (e) => { e.stopPropagation(); openHelper(p); }); }
  setAction(p, 'idle');
  if (!kid) {
    p.room = 0;                                                                // (space its helpers take on each side)
    p.placeKids = () => { p.room = placeHelpers(wrap, p.kidsBox, world().helpers); layoutFramesSoon(); };
    new MutationObserver(p.placeKids).observe(p.kidsBox, { childList: true, subtree: true, attributeFilter: ['class'] });
    frameWatch.observe(wrap); arrangeGroups();
  }
  renderStats(); renderEmpty();
  return p;
}

// A pal's role: a short title it gets from its first job (made by the server). Click it to rename it.
function showRole(p, role) {
  if (!p.roleEl) return;
  p.role = role || '';
  p.roleEl.hidden = !p.role;
  p.roleEl.textContent = p.role ? `🏷️ ${p.role}` : '';
  p.roleEl.title = p.role ? `${p.name}'s job: ${p.role}. Click to rename.` : '';
  houseRole(p);
}
function editRole(p) {
  const input = Object.assign(document.createElement('input'), { className: 'role-edit', value: p.role, maxLength: 40, placeholder: 'What is this pal responsible for?' });
  let done = false;
  const finish = (save) => {
    if (done) return; done = true;
    const v = input.value.trim();
    input.replaceWith(p.roleEl);
    if (save && v !== p.role) { showRole(p, v); api('/api/role', { petId: p.id, role: v }).catch(() => {}); }
  };
  input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') finish(true); else if (e.key === 'Escape') finish(false); });
  input.addEventListener('click', (e) => e.stopPropagation());
  input.addEventListener('blur', () => finish(true));
  p.roleEl.replaceWith(input); input.focus(); input.select();
}

// ---------- burn-out and vacations ----------
// When a pal's memory (Claude's context) is nearly full it looks burnt out and shows this button. The vacation is /compact:
// the pal leaves the page and a sign keeps its spot (away.js). What the trip is called depends on the world.
function showMemory(p, m) {
  p.memory = m;
  p.tired = !!m.tired;
  p.el.toggleAttribute('data-tired', p.tired);
  p.vacEl.hidden = !p.tired; p.vacEl.disabled = !!m.booked;
  vacationButton(p); renderHouse(p);
  if (p.tired && !firstHello) moment('tired', { where: () => stand(p), pal: p });
  if (p.action === 'idle') setAction(p, 'idle');                               // the status line says so too
}
function vacationButton(p) {
  const m = p.memory;
  p.vacEl.querySelector('b').textContent = m.booked ? world().words.booked : world().words.give;
  p.vacEl.querySelector('small').textContent = m.booked ? 'leaves after this task' : `compact · memory ${m.full}% full`;
  p.vacEl.title = m.booked ? '' : `${p.name}'s memory is ${m.full}% full. This sums up the conversation (/compact) to make room.`;
}
async function giveVacation(p) {
  p.vacEl.disabled = true;
  try { await api('/api/task', { petId: p.id, prompt: '/compact' }); used('vacation'); }   // the server's events do the rest
  catch (e) { toast(e.message); p.vacEl.disabled = false; }
}
function leaveForVacation(p) {
  p.busy = true; p.vacEl.hidden = true; p.bubble.classList.remove('show');
  setAction(p, 'vacation');
  if (!p.homed) leave(p);                                                      // (from its house nobody sees it go)
}
// Claude Code gets an update: pals with nothing to do go to a meetup, or whatever their world has for that, and come back promoted.
// Who is working just works on, and who is needed comes back at once (setAction).
let party = null;
function meetup({ updating, version }) {
  const all = () => [...pets.values()].filter((p) => !p.kid);
  if (updating && !party) {
    const cheer = () => { for (const p of all()) if (p.homed) floatUp(p, world().meetup.icon); };   // (from the houses you only see that something is going on)
    party = { version, since: Date.now(), timer: setInterval(cheer, 2500) }; cheer();
    for (const p of all()) if (!p.busy && !p.homed && ['idle', 'sleep', 'done'].includes(p.action)) {
      clearTimeout(p.sleepTimer); clearTimeout(p.homeTimer); p.bubble.classList.remove('show'); p.meetup = true; leave(p, 'meetup');
    }
  } else if (!updating && party) {
    const { version: old, since, timer } = party; party = null; clearInterval(timer);
    setTimeout(() => {                                                         // (stay away long enough to read the signs)
      const { icon, back } = world().meetup, fresh = version !== old;
      all().forEach((p, i) => {
        const was = p.meetup; p.meetup = false;
        Promise.resolve(was && comeBack(p)).then(() => {
          if (was && !p.busy) setAction(p, 'idle');
          if (fresh) promote(p, icon); if (was && fresh && !p.busy) say(p, back[i % back.length], 9000);
        });
      });
    }, Math.max(0, 4500 - (Date.now() - since)));
  }
}
function promote(p, icon) {                                                    // a little badge, for a minute
  clearTimeout(p.promoTimer); p.el.dataset.promo = icon; floatUp(p, icon, 3); if (!p.homed && !p.busy) hop(p, 26);
  p.promoTimer = setTimeout(() => { delete p.el.dataset.promo; }, 60_000);
}
function glow(p) {                                                             // the holiday glow (sparkles and a flower garland) lasts a little while
  clearTimeout(p.glowTimer);
  p.el.toggleAttribute('data-fresh', true); floatUp(p, '✨', 4);
  p.glowTimer = setTimeout(() => p.el.removeAttribute('data-fresh'), 60_000);
}

function removePet(p) {
  if (menuFor === p) closePalMenu();
  if (groupFor === p) toggleGroupMenu(false);
  for (const h of [...btwHeads.values()]) if (h.pal === p) { clearInterval(h.timer); clearTimeout(h.leave); btwHeads.delete(h.key); }
  clearTimeout(p.sleepTimer); clearTimeout(p.bubbleTimer); clearTimeout(p.oopsTimer); clearTimeout(p.homeTimer); clearTimeout(p.glowTimer); clearTimeout(p.promoTimer);
  p.house?.remove(); p.house = null; keepHome(p, false); layoutHomes(); forget(p);
  for (const k of [...pets.values()].filter((q) => q.parent === p)) pets.delete(k.id);
  p.wrap.classList.add('leaving');
  setTimeout(() => p.wrap.remove(), 500);
  pets.delete(p.id);
  arrangeGroups();
  if (draftKey !== p.id) clearDraft(p.id);
  if (selected === p) {
    const next = [...pets.values()].find((q) => !q.kid) || null;
    if (next && unreadOf(next).length) $('logpanel').hidden = true;             // (you didn't ask for its mail: leave it unread)
    if (next) select(next); else { selected = null; renderDock(); renderLog(); }
    clearDraft(p.id);                                                          // (now that the box shows someone else's)
  } else renderDock();                                                         // (its group may be smaller now)
  renderEmpty(); wheel.refresh();
}

const nameIn = (p) => (id) => pets.get(id)?.name || groupOf(p)?.flow?.names[id] || '…';
const newsOf = (g) => !!g.news || !!g.flow?.steps.some((s) => s.state === 'you' || s.state === 'stopped');   // the dot on the name of a group
function showStatus(p) {
  const text = p.resting && ['idle', 'sleep'].includes(p.action) ? restText() : p.action === 'vacation' ? world().words.away : (['idle', 'cheer'].includes(p.action) && waitLine(groupOf(p), p, nameIn(p))) || ACTION_TEXT[p.action] || (p.action === 'idle' && p.tired ? '🥵 Burnt out' : '');
  p.status.textContent = text ? plain(p.detail ? `${text} ${clip(p.detail, 28)}` : text) : '';
  p.status.style.display = text ? '' : 'none';
}
function setAction(p, action, detail = '') {
  if (action === 'idle' && p.wfh && !p.busy) action = 'sleep';                  // done working from home: back to its nap
  clearTimeout(p.oopsTimer);
  if (p.action !== action || p.detail !== detail) p.stepAt = Date.now();
  if (p.action === 'vacation' && action !== 'vacation') comeBack(p);
  if (p.meetup && !['idle', 'sleep', 'vacation'].includes(action)) { p.meetup = false; comeBack(p); }   // (you need it: it hurries back)
  p.action = action; p.detail = detail;
  p.el.dataset.action = action;
  showStatus(p);
  if (!p.kid) scheduleSleep(p);
  if (!p.kid) { watchHome(p); renderHouse(p); renderUnread(p); }
  if (wheel.owner() === p) wheel.refresh();                                    // (Sleep becomes Wake up, and so on)
  renderNow();
}
// A pal that has been asleep for 2 minutes moves into its little house on the left, so the yard is free for pals that are working.
// "Wake up" in its wheel (or sending the pal anything) wakes it and puts it back in front. When another pal writes to it, it
// works from home instead (p.wfh): the lights go on and it stays in, until "Call" in the same place.
const HOME_AFTER = 120_000;
function watchHome(p) {
  clearTimeout(p.homeTimer);
  if (p.action === 'sleep') {
    p.wfh = false; p.sleepSince ??= Date.now();
    if (!p.homed) p.homeTimer = setTimeout(() => goHome(p), Math.max(0, p.sleepSince + HOME_AFTER - Date.now()));
  } else { p.sleepSince = null; if (p.homed && !p.wfh) leaveHome(p); }
}
// who is at home, so a reload doesn't put them back in the yard
const atHome = new Set((() => { try { return JSON.parse(localStorage.getItem(HOME_KEY)) || []; } catch { return []; } })());
function keepHome(p, on) {
  if (on) atHome.add(p.id); else atHome.delete(p.id);
  try { localStorage.setItem(HOME_KEY, JSON.stringify([...atHome])); } catch {}
}
function goHome(p) {
  if (p.homed || p.action !== 'sleep' || p.busy || p.asks.length || !pets.has(p.id)) return;
  moveIn(p);
}
function moveIn(p) {
  p.homed = true; keepHome(p, true);
  p.wrap.classList.add('homed');
  if (p === selected) renderDock();
  const h = Object.assign(document.createElement('div'), { className: 'house', tabIndex: 0, ariaLabel: p.name }); h.dataset.species = p.look.species; h.setAttribute('role', 'group');
  h.innerHTML = `${houseArt(p.look)}<div class="house-window"><div class="house-pet pet" data-action="sleep" data-species="${p.look.species}"></div></div><span class="house-z"></span><span class="mailbox" hidden>${mailbox()}<span class="newdot"></span></span><span class="house-name"></span><span class="house-role" hidden></span><button type="button" class="pal-stop" hidden>✋ Stop</button>`;
  h.querySelector('.house-name').textContent = p.name;
  const head = h.querySelector('.house-pet');
  for (const k of ['hat', 'outfit', ...FACE_KINDS]) if (p.el.dataset[k]) head.dataset[k] = p.el.dataset[k];
  paint(head, p.look, { gear: p.gear, head: true }); h.style.setProperty('--dress', p.look.dress);
  h.addEventListener('click', (e) => { used('house'); tapPal(p, e); });
  h.querySelector('.pal-stop').onclick = (e) => { e.stopPropagation(); stopPal(p); };
  p.house = h; renderHouse(p); renderUnread(p); renderStop(p);
  $('homes').appendChild(h);
  layoutHomes();
  if (!firstHello) moment('homed', { where: () => stand(p), pal: p });
}
// the house shows the pal's role under its name, so you remember what each sleeper is responsible for
function houseRole(p, h = p.house) {
  if (!h) return;
  const r = h.querySelector('.house-role');
  r.hidden = !p.role; r.textContent = p.role ? `🏷️ ${p.role}` : '';
  h.title = `${p.name} is ${p.wfh ? 'working from home' : 'napping'}${p.role ? ` — ${p.role}` : ''}. Click for its wheel: read its Log, ${p.wfh ? 'call it to the yard' : 'wake it up'} and more.`;
}
// lights on and a WFH sign while the pal works from home, dark and 💤 while it naps
function renderHouse(p) {
  const h = p.house; if (!h) return;
  const off = p.action === 'vacation', wfh = !!p.wfh && !off;                  // (while it sums up its memory nobody is home)
  h.classList.toggle('wfh', wfh);
  h.querySelector('.house-pet').dataset.action = wfh ? 'idle' : 'sleep';
  h.querySelector('.house-z').textContent = off ? '🧳' : wfh ? plain(p.asks.length ? '🙋 WFH' : 'WFH') : p.tired ? '🥵' : '💤';
  houseRole(p);
}
function callToYard(p) {
  used('house');
  if (p.homed) leaveHome(p);
  select(p); hop(p);
}
// Sleep, in the wheel: nap right now, in the house, without waiting for the 2 minutes
function sendToSleep(p) {
  if (!p || p.kid || p.busy || p.asks.length || p.homed) return;
  p.sleepSince = Date.now() - HOME_AFTER; used('house');
  setAction(p, 'sleep');
  toast(`${p.name} went to bed 😴`);
}
function leaveHome(p) {
  p.homed = p.wfh = false; keepHome(p, false);
  p.house?.remove(); p.house = null;
  p.wrap.classList.remove('homed');
  if (p === selected) renderDock();
  layoutHomes();
  showPal(p);
  if (p.action === 'vacation') leave(p);
}
// leave room on the left of the yard for the houses
function layoutHomes() {
  arrangeGroups();
  // one scrollable column: it never gets wider, so the yard only moves over once
  $('yard').classList.toggle('has-homes', $('homes').children.length > 0); layoutSoon();
  for (const q of pets.values()) q.house?.classList.toggle('selected', q === selected);
}
// ---------- groups ----------
// Pals in a group stand together in the yard (in a place in the group's colour that the world draws, with its name above it) and sleep
// together in the house panel (in a dashed rectangle with the group name on top). Pals with no group come first.
const groupOf = (p) => groups.find((g) => g.id === p.group) || null;
function arrangeGroups() { arrangeYard(); arrangeHomes(); }
function arrangeYard() {
  const yard = $('yard');
  const idx = (p) => { const i = groups.findIndex((g) => g.id === p.group); return i; };       // -1 = no group
  const list = [...pets.values()].filter((p) => !p.kid && p.wrap.parentNode === yard);
  const want = list.map((p, n) => ({ p, n })).sort((a, b) => idx(a.p) - idx(b.p) || a.n - b.n).map((x) => x.p);
  let ref = [...yard.children].find((c) => c.classList.contains('pet-wrap')) || null;            // move only what is out of place (the group frames stay first)
  for (const p of want) { if (p.wrap === ref) ref = ref.nextElementSibling; else yard.insertBefore(p.wrap, ref); }
  const shown = want.filter((p) => !p.homed);                                                   // (a sleeping pal in its house leaves a gap, not a hole in the frame)
  shown.forEach((p, i) => {
    const g = groupOf(p), w = p.wrap;
    w.classList.toggle('gfirst', !!g && shown[i - 1]?.group !== g.id);                           // (a little more room between groups)
    w.classList.toggle('glast', !!g && shown[i + 1]?.group !== g.id);
  });
  layoutFrames();
}
// One place per group (bunting, neon, vines…), sized to all of its pals together and standing on the ground, so they stay level even when
// one pal is working (it has a status line and helpers, so it is taller) and its neighbour is resting. The name is one button on the top edge.
// how high a place is, when its bottom is this far down the window: lower on a phone and in a low window, so the name stays below the bar at the top
const placeH = (bottom) => (small.matches ? 332 : Math.round(Math.max(332, Math.min(432, bottom - 84))));
const yframes = new Map();   // group id -> place
function layoutFrames() {
  headsAgain();
  const yard = $('yard'), runs = new Map();
  for (const p of pets.values()) if (!p.kid && !p.homed && p.wrap.parentNode === yard && groupOf(p)) { if (!runs.has(p.group)) runs.set(p.group, []); runs.get(p.group).push(p); }
  for (const [id, f] of yframes) if (!runs.has(id)) { f.remove(); yframes.delete(id); }
  // measure every group first, then give all the places the same top and bottom, so they are level across the whole row
  const boxes = [...runs].map(([id, members]) => ({
    id, members, g: groupOf(members[0]),
    left: Math.min(...members.map((p) => p.wrap.offsetLeft - p.room)) - 7,
    right: Math.max(...members.map((p) => p.wrap.offsetLeft + p.wrap.offsetWidth + p.room)) + 7,
    feet: Math.max(...members.map((p) => p.wrap.offsetTop + p.el.offsetTop + p.el.offsetHeight)),
    bottom: Math.max(...members.map((p) => p.wrap.offsetTop + p.nameBox.offsetTop + p.nameBox.scrollHeight)) + 6,
  }));
  if (!boxes.length) return;
  const bottom = Math.max(...boxes.map((b) => b.feet)) + 58, high = placeH(yard.getBoundingClientRect().top + bottom), low = Math.max(0, Math.max(...boxes.map((b) => b.bottom)) - bottom);   // low: how far the names and roles go below it
  for (const b of boxes) {
    let f = yframes.get(b.id);
    if (!f) { 
      f = Object.assign(document.createElement('div'), { className: 'place', innerHTML: '<div class="art"></div><button type="button" class="gtag" tabindex="-1"></button>' }); yframes.set(b.id, f);
      f.querySelector('.gtag').onclick = (e) => { e.stopPropagation(); openGroup(b.id); };
    }
    if (f.parentNode !== yard) yard.prepend(f);
    const w = Math.round(b.right - b.left), key = `${world().id} ${w} ${low} ${high}`;
    Object.assign(f.style, { left: `${b.left}px`, top: `${bottom - high}px`, width: `${w}px`, height: `${high}px` });
    f.style.setProperty('--g', b.g.color);
    if (f.dataset.key !== key) { f.dataset.key = key; f.firstChild.innerHTML = `<svg width="${w}" height="${high}" aria-hidden="true">${world().place(w, high, low)}</svg>`; }
    const tag = f.lastChild; if (tag.textContent !== b.g.name) tag.textContent = b.g.name;
    tag.title = `How is ${b.g.name} doing?`; tag.classList.toggle('news', newsOf(b.g));
  }
}
let frameRaf = 0;
const layoutFramesSoon = () => { cancelAnimationFrame(frameRaf); frameRaf = requestAnimationFrame(() => { layoutFrames(); wheel.refresh(); }); };
const frameWatch = new ResizeObserver(layoutFramesSoon);   // a pal got taller or shorter (status, helpers), or the window changed
frameWatch.observe($('yard'));
const hgEls = new Map();   // group id -> its rectangle in the house panel
function arrangeHomes() {
  const box = $('homes');
  const homed = [...pets.values()].filter((p) => p.house && p.homed && !p.kid);
  const loose = homed.filter((p) => !groupOf(p));
  const top = [...loose.map((p) => p.house)];
  const live = new Set();
  for (const g of groups) {
    const members = homed.filter((p) => p.group === g.id);
    if (!members.length) continue;
    live.add(g.id);
    let el = hgEls.get(g.id);
    if (!el) { el = document.createElement('div'); el.className = 'hgroup'; el.innerHTML = '<button type="button" class="hg-name"></button>'; el.firstChild.onclick = () => openGroup(g.id); hgEls.set(g.id, el); }
    el.style.setProperty('--g', g.color);
    const nm = el.querySelector('.hg-name'); nm.textContent = g.name; nm.title = `How is ${g.name} doing?`; nm.classList.toggle('news', newsOf(g));
    let ref = nm.nextElementSibling;
    for (const p of members) { if (p.house === ref) ref = ref.nextElementSibling; else el.insertBefore(p.house, ref); }
    top.push(el);
  }
  for (const [id, el] of hgEls) if (!live.has(id)) { el.remove(); hgEls.delete(id); }
  let ref = box.firstElementChild;
  for (const el of top) { if (el === ref) ref = ref.nextElementSibling; else box.insertBefore(el, ref); }
}
// Group in a pal's wheel: pick its group. Groups in the manager's wheel: the same list for the whole yard (groupFor is null), where a name opens how it is doing.
// In both you can make, rename, recolour and delete groups.
const GROUP_COLORS = ['#ff7eb0', '#5aa7ff', '#3fc88a', '#ffb347', '#a98bff', '#ff8a5c', '#2fc4c4', '#b7c93a'];
let groupFor = null, groupFrom = null, groupEdit = null, groupDel = null;   // the group being renamed / waiting for a second click to delete
function renderGroupMenu() {
  const m = $('groupMenu'); if (m.hidden) return;
  const p = groupFor, old = m.querySelector('.gm-new input'), typed = old?.value || '', typing = old && document.activeElement === old;   // (somebody else's change must not eat what you are typing)
  m.textContent = '';
  const head = Object.assign(document.createElement('div'), { className: 'gm-head', textContent: p ? `Group for ${p.name}` : '🗂️ Groups: click a name to see how it is doing' });
  m.append(head);
  const row = (cls) => { const r = document.createElement('div'); r.className = `gm-row ${cls || ''}`; return r; };
  if (p) {
    const none = row(p.group ? '' : 'on'); const nb = Object.assign(document.createElement('button'), { type: 'button', className: 'gm-pick', textContent: `${p.group ? '' : '✓ '}No group` });
    nb.onclick = () => setGroup(p, ''); none.append(nb); m.append(none);
  }
  for (const g of groups) {
    const mine = p?.group === g.id, r = row(mine ? 'on' : ''); r.style.setProperty('--g', g.color);
    const dot = Object.assign(document.createElement('button'), { type: 'button', className: 'gm-dot', title: 'Change the colour' });
    dot.onclick = () => api('/api/group', { action: 'color', id: g.id, color: GROUP_COLORS[(GROUP_COLORS.indexOf(g.color) + 1) % GROUP_COLORS.length] }).catch((e) => toast(e.message));
    r.append(dot);
    if (groupEdit === g.id) {
      const input = Object.assign(document.createElement('input'), { className: 'gm-input', value: g.name, maxLength: 24 });
      let done = false;
      const finish = (save) => { if (done) return; done = true; groupEdit = null; const v = input.value.trim(); if (save && v && v !== g.name) api('/api/group', { action: 'rename', id: g.id, name: v }).catch((e) => toast(e.message)); renderGroupMenu(); };
      input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') finish(true); else if (e.key === 'Escape') finish(false); });
      input.addEventListener('blur', () => finish(true));
      r.append(input); m.append(r); setTimeout(() => { input.focus(); input.select(); });
      continue;
    }
    const pick = Object.assign(document.createElement('button'), { type: 'button', className: 'gm-pick', textContent: `${mine ? '✓ ' : ''}${g.name}` });
    pick.title = p ? `Put ${p.name} in ${g.name}` : `How is ${g.name} doing?`;
    pick.onclick = () => (p ? setGroup(p, g.id) : (toggleGroupMenu(false), openGroup(g.id)));
    const n = [...pets.values()].filter((q) => !q.kid && q.group === g.id).length;
    const cnt = Object.assign(document.createElement('span'), { className: 'gm-n', textContent: String(n) });
    const ed = Object.assign(document.createElement('button'), { type: 'button', className: 'gm-ico', textContent: '✏️', title: 'Rename' });
    ed.onclick = () => { groupEdit = g.id; groupDel = null; renderGroupMenu(); };
    const del = Object.assign(document.createElement('button'), { type: 'button', className: 'gm-ico', textContent: groupDel === g.id ? 'Sure?' : '🗑', title: 'Delete the group (its pals stay, just without a group)' });
    if (groupDel === g.id) del.classList.add('danger');
    del.onclick = () => {
      if (groupDel !== g.id) { groupDel = g.id; renderGroupMenu(); return; }
      groupDel = null; api('/api/group', { action: 'delete', id: g.id }).catch((e) => toast(e.message));
    };
    r.append(pick, cnt, ed, del); m.append(r);
  }
  const add = row('gm-new');
  const inp = Object.assign(document.createElement('input'), { className: 'gm-input', placeholder: groups.length >= 12 ? 'Too many groups' : '➕ New group…', maxLength: 24, disabled: groups.length >= 12 });
  const go = Object.assign(document.createElement('button'), { type: 'button', className: 'gm-ico', textContent: 'Add', disabled: groups.length >= 12 });
  const make = async () => {
    const name = inp.value.trim(); if (!name) { inp.focus(); return; }
    go.disabled = true;
    try { const g = await api('/api/group', { action: 'create', name }); m.querySelector('.gm-new input').value = ''; if (p) await setGroup(p, g.id); } catch (e) { toast(e.message); go.disabled = false; }
  };
  inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') make(); else if (e.key === 'Escape') toggleGroupMenu(false); });
  go.onclick = make; inp.value = typed;
  add.append(inp, go); m.append(add); if (typing) { inp.focus({ preventScroll: true }); popBeside(m, groupFrom); inp.scrollIntoView({ block: 'nearest' }); }
}
async function setGroup(p, id) {
  if (id) used('group');
  p.group = id; arrangeGroups(); renderGroupMenu(); renderDock();            // (shown right away; the server tells the other tabs)
  try { await api('/api/pet-group', { petId: p.id, groupId: id }); } catch (e) { toast(e.message); }
  const g = groupOf(p); if (g) showPal(p);
}
function openGroup(id) {                                                         // its name was clicked: how is it doing?
  const g = groups.find((x) => x.id === id); if (!g) return;
  if (![...pets.values()].some((q) => !q.kid && q.group === id)) return toast(`Nobody is in ${g.name} yet. Put a pal in it with 🗂️ Group in its wheel.`);
  manager.group(id);
}
function writeToGroup(g) {
  const p = [...pets.values()].find((q) => !q.kid && q.group === g.id);
  if (!p) return toast(`Nobody is in ${g.name} yet. Put a pal in it with 🗂️ Group in its wheel.`);
  toggleGroupMenu(false); select(p); setMode('group'); $('prompt').focus();
}
function toggleGroupMenu(open, { pal = null, from = null } = {}) {
  const m = $('groupMenu');
  m.hidden = !open; groupEdit = groupDel = null;
  if (!open) return;
  groupFor = pal; groupFrom = from;
  renderGroupMenu(); popBeside(m, from);
  (m.querySelector('.gm-pick') || m.querySelector('input')).focus({ preventScroll: true });
}
// A small window next to what it is about: on the right, else on the left, else under it
function popBeside(m, from) {
  const r = anchor(from).getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight, low = innerHeight - (parseFloat(document.documentElement.style.getPropertyValue('--kb')) || 0), right = r.right + 8, left = r.left - w - 8;
  const side = right + w + 8 <= innerWidth ? right : left >= 8 ? left : null;
  m.style.left = `${side ?? Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8))}px`;
  m.style.top = `${Math.max(8, Math.min(side === null ? r.bottom + 8 : r.top + r.height / 2 - h / 2, low - h - 8))}px`;
}
// The window got another size, or the keyboard of a phone opened: what is open moves along
function popAgain() {
  if (!$('groupMenu').hidden) popBeside($('groupMenu'), groupFrom);
  if (!$('palMenu').hidden) popBeside($('palMenu'), menuFrom);
  if (!$('cwdMenu').hidden) { if (folderAt.input.offsetWidth) placeFolders(); else toggleFolders(false); }
}
document.addEventListener('click', (e) => { if (!$('groupMenu').hidden && !e.composedPath().includes($('groupMenu'))) toggleGroupMenu(false); });   // (the path, because a click re-draws the menu and the button is gone by now)

const wheel = setupWheel({ toast });
const news = setupNews({ button: $('newsBtn'), card: $('newsCard'), look: () => api('/api/news', {}), tell: async () => guide.tell((await api('/api/news/tour', {})).tour), update: () => { used('updates'); return api('/api/news/update', {}); }, toast });
const infoCard = setupInfo({ card: $('infoCard'), pal: () => (selected && !selected.kid ? selected : null), brain: (p, change) => api('/api/brain', { petId: p.id, ...change }).catch((e) => toast(e.message)),
  steps: (p) => { const all = groupOf(p)?.flow?.steps; return all?.filter((x) => x.who === p.id).map((x) => [x.text, mark(all, x, nameIn(p))]) || []; } });
setupWorlds(); watchSize(); setupSky(); setupWeather();
const pref = (what) => api('/api/prefs', what).catch((e) => toast(e.message));
setupThemes({ choose: (theme) => { used('themes'); return pref({ theme }); }, onError: (m) => toast(m) });
setupSettings({ weather: (on) => pref({ weather: on }) });
const claudeLine = setupClaude({ api: (path, body) => { if (path === '/api/claude/update') used('updates'); return api(path, body); }, toast });
let limits = null;
const drawLimits = setupLimits({ api, toast, used: (id) => { if (id === 'limit') used('limit'); } });
const showLimits = (next) => { limits = next; drawLimits(next); for (const p of pets.values()) if (p.resting) showStatus(p); };
const restText = () => `😴 Resting until ${whenText(limits?.paused?.until)}`;
const showLook = (look) => { applyTheme(look); showSwitch('weatherBtn', look.weather !== false); };
const buy = async (what, id) => { clearTimeout(saveTimer); if (firstHello) return; await api('/api/save', { save, page: PAGE }); await api(what, { id }); };   // (the server takes the coins, so it has to know how many you have)
const portal = setupPortal({
  travel: (id) => { used('worlds'); return api('/api/prefs', { world: id }); }, look: tryTheme, onError: (m) => toast(m), coins: () => save.coins,
  get: (id) => buy('/api/world', id),
});
document.addEventListener('themechange', () => { if (!$('shop').hidden && shopTab === 'themes') renderShop(); });
// Somewhere else: the pals are drawn again by worlds.js, here is what else belongs to a world
document.addEventListener('worldchange', () => {
  for (const p of pets.values()) p.placeKids?.();
  for (const p of pets.values()) {
    if (p.status.textContent) showStatus(p);
    if (p.kid) continue;
    if (p.house) { const art = document.createElement('div'); art.innerHTML = houseArt(p.look); p.house.querySelector('.house-svg').replaceWith(art.firstElementChild); art.innerHTML = mailbox(); p.house.querySelector('.mailbox-svg').replaceWith(art.firstElementChild); }
    if (p.memory) vacationButton(p); renderHouse(p);
  }
  layoutFrames(); wheel.refresh(); if (!$('shop').hidden) renderShop();
});

// The homes themselves are drawn by the world (houseArt in worlds.js).
function scheduleSleep(p) {
  clearTimeout(p.sleepTimer);
  if (p.action === 'idle') p.sleepTimer = setTimeout(() => { if (!p.busy && p.action === 'idle') setAction(p, 'sleep'); }, 90_000);
}
function say(p, text, ms = 14_000) {
  if (!p.bubble) return;
  const plain = plainMarkdown(text);
  p.bubble.textContent = clip(plain, 220) + (plain.length > 220 ? ' 📜' : '');   // 📜 = there is more: click to read it all
  p.bubble.classList.add('show');
  clearTimeout(p.bubbleTimer);
  p.bubbleTimer = setTimeout(() => p.bubble.classList.remove('show'), ms);
}
function floatUp(p, emoji, n = 1) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.className = 'float'; s.textContent = emoji;
    s.style.setProperty('--dx', `${(Math.random() - 0.5) * 90}px`);
    s.style.animationDelay = `${i * 0.12}s`;
    (wheel.owner() === p ? wheel.box : p.house || p.wrap).appendChild(s);      // (over its wheel, when that is open)
    s.addEventListener('animationend', () => s.remove());
  }
}
function hop(p, px = 18) {
  p.el.animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${px}px)` }, { transform: 'translateY(0)' }], { duration: 380, easing: 'ease-out' }).onfinish = layoutSoon;   // (a line drawn to it in mid-air comes back down)
}
function wakeUp(p) {
  if (p.action === 'sleep') { setAction(p, 'idle'); say(p, '*yawn* Oh! Hi!', 4000); }
  hop(p);
}
function petPal(p) {                                                           // (a sleeping pal sleeps on)
  used('coins'); floatUp(p, '❤️', 3); addJoy(2); renderStats(); persist(); hop(p);
}

function select(p) {
  if (p !== selected) { logFocus = null; if (selected) selected.newMark = null; if (mode === 'group') mode = 'continue'; }   // (clicking a pal means that pal)
  selected = p; if (p && !p.kid) lastPal = p;
  try { if (p && !p.kid) localStorage.setItem(SEL_KEY, p.id); } catch {}
  for (const q of pets.values()) { q.wrap.classList.toggle('selected', q === p); q.house?.classList.toggle('selected', q === p); }
  renderDock(); renderLog(); renderNow();
  if (!$('shop').hidden) renderShop();
  showPal(p);
}
// with lots of pals the yard scrolls sideways: bring this one into view
function showPal(p) {
  if (!p || p.kid || p.homed) return;
  requestAnimationFrame(() => { try { p.wrap.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' }); } catch {} });
}
// a mouse wheel (up and down) scrolls the row of pals sideways
$('yard').addEventListener('wheel', (e) => {
  const y = $('yard');
  if (y.scrollWidth <= y.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  y.scrollLeft += e.deltaY; e.preventDefault();
}, { passive: false });

// ---------- dock ----------
let mode = 'continue';
function setMode(m) { mode = m; renderDock(); }
// The group you can write to all at once: the selected pal's, when it isn't alone in it -> { g, members } or null
function crewOf(p) {
  const g = p && !p.kid && groupOf(p), members = g ? [...pets.values()].filter((q) => !q.kid && q.group === g.id) : [];
  return members.length > 1 ? { g, members } : null;
}
function renderDock() {
  const hasSel = !!selected && !selected.kid;
  if (!hasSel) mode = 'new';
  const crew = crewOf(selected);
  if (mode === 'group' && !crew) mode = 'continue';
  $('modeGroup').hidden = !crew; $('modeGroup').classList.toggle('on', mode === 'group');
  if (crew) { $('modeGroup').textContent = `📣 ${crew.g.name}`; $('modeGroup').title = `Write to everyone in ${crew.g.name}: ${crew.members.map((q) => q.name).join(', ')}`; $('modeGroup').style.setProperty('--g', crew.g.color); }
  syncDraft();
  $('modeContinue').disabled = !hasSel;
  $('selName').textContent = hasSel ? selected.name : '…';
  $('modeContinue').classList.toggle('on', mode === 'continue');
  $('modeNew').classList.toggle('on', mode === 'new');
  $('cwdRow').classList.toggle('show', mode === 'new');
  $('modeContinue').title = hasSel ? `Folder: ${selected.cwd}` : '';   // (it used to be squeezed in next to the chips)
  infoCard.draw();
  for (const p of pets.values()) renderStop(p);
  const busyTarget = mode === 'continue' && hasSel && selected.busy;   // a busy pal can still be talked to
  $('go').disabled = false;
  $('go').textContent = mode === 'group' ? `Tell all ${crew.members.length}` : busyTarget ? 'Queue' : 'Go!';
  $('nowBtn').hidden = !busyTarget; $('hint').hidden = !busyTarget;
  $('prompt').placeholder = mode === 'group' ? `Tell everyone in ${crew.g.name}…` : mode === 'new' ? 'Give a new pal a task…' : hasSel ? (busyTarget ? `Add something for ${selected.name} while it works…` : `Tell ${selected.name} what to do next…`) : 'What should we do today?';
  renderQueued();
  renderAttention();
  fitBox(); wheel.refresh();
}
function renderStop(p) {                                                       // in sight for as long as it works, for every pal (a vacation is not work)
  const off = !(p.busy || p.resting) || p.action === 'vacation';
  for (const b of [p.stopEl, p.house?.querySelector('.pal-stop')]) if (b) { b.hidden = off; b.setAttribute('aria-label', `Stop ${p.name}`); }
}
function renderQueued() {
  const p = selected && !selected.kid ? selected : null, box = $('queued');
  const items = p ? p.queued : [];
  box.hidden = !items.length;
  box.replaceChildren(...items.map((q) => {
    const row = Object.assign(document.createElement('div'), { className: `qitem${q.now ? ' now' : ''}` });
    row.append(Object.assign(document.createElement('span'), { className: 'qtext', textContent: `${q.now ? '⚡ sending now' : '📨 queued'}: ${q.text}` }));
    if (!q.now) row.append(nowButton(p, q));
    return row;
  }));
}
// "Send now" for a message that is already queued: interrupt the current step so the pal reads it immediately.
function nowButton(p, q) {
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'qnow', textContent: '⚡ Send now', title: 'Interrupt the current step and read this right away' });
  b.onclick = async () => {
    b.disabled = true;
    try { await api('/api/now', { petId: p.id, id: q.id }); }
    catch (e) { toast(e.message); b.disabled = false; }
  };
  return b;
}
function renderEmpty() { $('empty').style.display = [...pets.values()].some((p) => !p.kid) ? 'none' : ''; }

// You picked who the message is for. What you typed comes along, unless there is an unsent message for them already.
function sendTo(m) {
  const box = $('prompt'), from = draftKey, at = box.selectionStart, had = !!box.value || attached.length > 0; setMode(m);
  if (!had || draftKey === from || box.value || attached.length) return;
  const d = drafts.get(from); drafts.delete(from);
  box.value = d.text; box.setSelectionRange(at, at); attached.push(...d.images); renderAttached(); storeDrafts(); fitBox();
}
$('modeContinue').onclick = () => sendTo('continue');
$('modeNew').onclick = () => sendTo('new');
$('modeGroup').onclick = () => { sendTo('group'); $('prompt').focus(); };
// ---------- pictures: paste (or drop) a screenshot; it shows as a thumbnail, the box gets "[Image #1]" to refer to it ----------
const attached = [];                       // { n, type, data (base64), url (for the thumbnail) }
let imgN = 0;
const MAX_IMAGES = 6, IMG_OK = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
function renderAttached() {
  const box = $('attach');
  box.hidden = !attached.length;
  box.replaceChildren(...attached.map((im) => {
    const d = document.createElement('div'); d.className = 'thumb' + (im.data ? '' : ' loading');
    const img = Object.assign(document.createElement('img'), { src: im.url, alt: `Image #${im.n}` });
    const tag = Object.assign(document.createElement('span'), { className: 'tag', textContent: `#${im.n}` });
    const x = Object.assign(document.createElement('button'), { type: 'button', className: 'x', title: 'Remove this picture', textContent: '×' });
    x.onclick = () => { attached.splice(attached.indexOf(im), 1); URL.revokeObjectURL(im.url); renderAttached(); };
    d.append(img, tag, x); return d;
  }));
}

// ---------- drafts: every pal keeps its own unsent message (text and pictures), and "New pal" has one too ----------
// The box shows the draft of whoever you are talking to (draftKey); the others wait in `drafts`. The text also survives a refresh.
const DRAFTS_KEY = 'claudePals.drafts', drafts = new Map();                    // pal id, or 'new' -> { text, images }
let draftKey = null;
try { for (const [k, text] of Object.entries(JSON.parse(sessionStorage.getItem(DRAFTS_KEY) || '{}'))) if (typeof text === 'string') drafts.set(k, { text, images: [] }); } catch {}
function storeDrafts() {
  const all = Object.fromEntries([...drafts].map(([k, d]) => [k, d.text])); if (draftKey) all[draftKey] = $('prompt').value;
  try { sessionStorage.setItem(DRAFTS_KEY, JSON.stringify(Object.fromEntries(Object.entries(all).filter(([, text]) => text)))); } catch {}
}
function syncDraft() {                                                         // called whenever the pal or the mode may have changed
  const key = mode === 'group' ? `group:${selected.group}` : mode === 'continue' && selected && !selected.kid ? selected.id : 'new';
  if (key === draftKey) return;
  const box = $('prompt');
  if (draftKey && (box.value || attached.length)) drafts.set(draftKey, { text: box.value, images: [...attached] });
  const d = drafts.get(key); drafts.delete(key); draftKey = key;
  box.value = d?.text || ''; box.setSelectionRange(box.value.length, box.value.length);
  attached.splice(0, attached.length, ...(d?.images || [])); renderAttached();
  hideSuggest(); armedSend = false; storeDrafts();
}
function clearDraft(key) {                                                     // sent, or its pal is gone
  const images = key === draftKey ? attached.splice(0) : drafts.get(key)?.images || [];
  for (const im of images) URL.revokeObjectURL(im.url);
  drafts.delete(key);
  if (key === draftKey) { $('prompt').value = ''; hideSuggest(); renderAttached(); wide.set(false); fitBox(); }
  storeDrafts();
}
$('prompt').addEventListener('input', storeDrafts);

const toB64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(blob); });
// Big screenshots are shrunk first (Claude never looks at more than about 1600 pixels anyway) so messages stay small.
async function prepareImage(file) {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return null;
  const big = Math.max(bmp.width, bmp.height) > 1800 || file.size > 4_000_000;
  if (!big || file.type === 'image/gif') return { type: file.type, data: await toB64(file) };
  const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  let type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  let blob = await new Promise((r) => cv.toBlob(r, type, 0.9));
  if (blob && blob.size > 4_500_000) { type = 'image/jpeg'; blob = await new Promise((r) => cv.toBlob(r, type, 0.8)); }
  return blob ? { type, data: await toB64(blob) } : null;
}
async function addImage(file) {
  if (!IMG_OK.includes(file.type)) return toast('Pictures can be PNG, JPEG, GIF or WebP.');
  if (attached.length >= MAX_IMAGES) return toast(`Up to ${MAX_IMAGES} pictures per message.`);
  const im = { n: ++imgN, type: file.type, data: '', url: URL.createObjectURL(file) };
  attached.push(im); renderAttached();
  try {
    const p = await prepareImage(file);
    if (!p) throw new Error('unreadable');
    Object.assign(im, p); used('picture');
  } catch {
    for (const list of [attached, ...[...drafts.values()].map((d) => d.images)]) if (list.includes(im)) list.splice(list.indexOf(im), 1);
    URL.revokeObjectURL(im.url); renderAttached(); return toast('I could not read that picture.');
  }
  if (!attached.includes(im)) {                                                 // you went to another pal meanwhile: the picture stays with the first one
    const d = [...drafts.values()].find((x) => x.images.includes(im));
    if (d) { d.text += `[Image #${im.n}] `; storeDrafts(); }
    return;
  }
  renderAttached();
  const el = $('prompt'), at = el.selectionStart ?? el.value.length, end = el.selectionEnd ?? at;   // the box says where it goes, like the terminal does
  el.setRangeText(`[Image #${im.n}] `, at, end, 'end'); el.dispatchEvent(new Event('input', { bubbles: true }));
}
document.addEventListener('paste', (e) => {
  const t = e.target;
  if (t && t !== $('prompt') && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;   // other boxes keep their own paste
  const files = [...(e.clipboardData?.items || [])].filter((i) => i.kind === 'file' && i.type.startsWith('image/')).map((i) => i.getAsFile()).filter(Boolean);
  if (!files.length) return;                                                                   // plain text pastes as usual
  e.preventDefault(); $('prompt').focus(); files.forEach(addImage);
});
$('photoBtn').onclick = () => $('photo').click();                              // (a phone has nothing to paste or drop)
$('photo').onchange = () => { [...$('photo').files].forEach(addImage); $('photo').value = ''; };
document.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); });
document.addEventListener('drop', (e) => {
  const files = [...(e.dataTransfer?.files || [])].filter((f) => f.type.startsWith('image/'));
  if (!files.length) return;
  e.preventDefault(); $('prompt').focus(); files.forEach(addImage);
});

// Send what's in the box. If the pal is already working: normally it's queued (Claude reads it after the step it's
// on, like typing while it works in the terminal); `now` interrupts the current step first.
async function send(now = false) {
  const text = $('prompt').value.trim();
  if (!text && !attached.length) return;
  if (attached.some((im) => !im.data)) return toast('Still getting the picture ready…');
  const crew = /^\/update\s*$/i.test(text);                                      // (about a group, so not a message to everyone in it)
  const target = (mode === 'continue' || (crew && mode === 'group')) && selected && !selected.kid ? selected : null, from = draftKey;
  if (mode === 'group' && !crew) return sendToGroup(text, from);
  $('go').disabled = true; $('nowBtn').disabled = true;
  try {
    const r = await api('/api/task', { prompt: text, images: attached.length ? attached.map(({ n, type, data }) => ({ n, type, data })) : undefined, petId: target?.id, now: target?.busy && now ? true : undefined, cwd: target ? undefined : $('cwd').value.trim() || undefined });
    clearDraft(from);                                                          // (you may be typing to another pal by now)
    buzz(); if (touch.matches) $('prompt').blur();                             // (the keyboard makes room, so you see it start)
    if (/^\//.test(text)) used('commands');
    if (r.explain !== undefined) { $('nowBtn').disabled = false; renderDock(); return guide.open(r.explain); }   // /explain, or "/explain phone"
    if (r.group) { manager.group(r.group, true); $('nowBtn').disabled = false; renderDock(); return; }   // /update
    if (r.manager) { if (r.manager === true && /\s\S/.test(text)) used('manager'); manager.open(r.manager === 'report' ? 'report' : 'hire'); $('nowBtn').disabled = false; renderDock(); return; }   // /manager and /summarize
    const p = pets.get(r.petId) || makePet(r.petId, r.name);
    if (splitTags(text, tagList().map((t) => t.name)).some((t) => t.name)) used('tag');
    if (r.btw) used('btw');   // (a head pops up beside the pal: btwStart)
    else if (r.mcp) { select(p); openLog(); }   // /mcp is just a list: the answer lands in the Log
    else if (r.resting) { used('task'); if (!target) used('newpal'); select(p); setMode('continue'); }   // (it waits for the reset: the 'resting' event does the rest)
    else if (r.vacation) { select(p); used('vacation'); }                                            // (the 'vacation' event does the rest)
    else if (r.booked) toast(`🧳 ${p.name} goes on vacation after this task`);
    else if (r.queued) { used('queue'); say(p, r.direct ? 'On it!' : r.now ? '⚡ Okay, switching!' : '📨 Noted! I\'ll look right after this step.', 3500); }
    else {
      used('task'); if (!target) used('newpal');
      p.busy = true; setAction(p, 'think', ''); p.status.textContent = '💭 Waking up…';
      select(p); setMode('continue');
      sendMail({ el: $('go') }, { el: p.el, pet: p.el }); say(p, 'On it!', 3000);   // your task flies over
    }
  } catch (err) { toast(err.message); }
  $('nowBtn').disabled = false;
  renderDock();
}
// To everyone in the selected pal's group. Who is working reads it after its step, the others start on it right away.
async function sendToGroup(text, from) {
  $('go').disabled = true;
  try {
    const r = await api('/api/group/message', { id: selected.group, prompt: text, images: attached.length ? attached.map(({ n, type, data }) => ({ n, type, data })) : undefined });
    clearDraft(from); buzz(); if (touch.matches) $('prompt').blur();
    r.sent.map((id) => pets.get(id)).filter(Boolean).forEach((p, i) => setTimeout(() => {
      sendMail({ el: $('modeGroup').hidden ? $('go') : $('modeGroup') }, p.homed && p.house ? { el: p.house } : { el: p.el, pet: p.el });
      say(p, '📣 Got it!', 3000);
    }, i * 250));
  } catch (err) { toast(err.message); }
  renderDock();
}
$('form').addEventListener('submit', (e) => { e.preventDefault(); send(false); });
$('nowBtn').onclick = () => send(true);
// The message box has more lines, so Enter has to send by itself. This listens on the window because the approval cards
// (on the document) come first: they may keep an Enter for themselves.
window.addEventListener('keydown', (e) => {
  if (e.target !== $('prompt') || e.key !== 'Enter' || e.defaultPrevented || e.isComposing || e.keyCode === 229) return;   // (229: Safari, still composing)
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || touch.matches) return;   // (on a phone Enter starts a new line, and Go! sends)
  e.preventDefault(); if (!e.repeat) $('form').requestSubmit();
});

// ---------- the size of the message box: it grows with the text, and the round button in it opens a wide view to write at ease ----------
const growsItself = CSS.supports('field-sizing', 'content');
function fitBox() {
  const box = $('prompt'); paintTags();
  if (growsItself) return;
  box.style.height = 'auto'; box.style.height = `${box.scrollHeight + 6}px`;   // (6: its border)
}
$('prompt').addEventListener('input', fitBox);
// A text box can't colour a part of its text, so the @tags get their colour from a copy of the text right behind it. Same names as in the Log.
function paintTags() {
  const box = $('prompt'), marks = $('marks'), all = box.value.includes('@') ? tagList() : [];
  marks.replaceChildren(...(all.length ? splitTags(box.value, all.map((t) => t.name)) : []).map((t) => {
    if (!t.name) return t.text;
    const m = Object.assign(document.createElement('mark'), { textContent: t.text }), color = all.find((x) => x.name.toLowerCase() === t.name.toLowerCase())?.color;
    if (color) m.style.setProperty('--g', color);
    return m;
  }), '\n');
  lineUpTags();
}
function lineUpTags() {                                                        // the copy breaks its lines and scrolls where the box does
  const box = $('prompt'), marks = $('marks'), css = getComputedStyle(box);
  for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'padding', 'borderWidth']) marks.style[k] = css[k];
  marks.style.width = `${box.clientWidth + 2 * parseFloat(css.borderLeftWidth)}px`; marks.scrollTop = box.scrollTop;   // (a scrollbar takes room too)
}
$('prompt').addEventListener('scroll', () => { $('marks').scrollTop = $('prompt').scrollTop; });
new ResizeObserver(lineUpTags).observe($('prompt')); document.addEventListener('themechange', lineUpTags);   // (every world has its own letters)
const wide = {
  on: () => document.body.classList.contains('writing'),
  set(open) {                                                                  // (your text and the place you were at stay as they are)
    if (open === wide.on()) return;
    document.body.classList.toggle('writing', open); $('writedim').hidden = !open;
    const b = $('wideBtn'), label = open ? 'Smaller' : 'Bigger writing view';
    if (open) used('wide');
    b.setAttribute('aria-pressed', String(open)); b.setAttribute('aria-label', label); b.title = `${label} (Tab)`;
    fitBox();
  },
};
$('wideBtn').onclick = () => { wide.set(!wide.on()); $('prompt').focus(); };
$('writedim').onclick = () => { wide.set(false); $('prompt').focus(); };

// ---------- folders you used before: the ▾ next to a folder box, for a new pal and for the manager (the server remembers them) ----------
let folders = [], folderAt = null;                                            // folderAt: whose list is open, { input, button, done }
function setFolders(list) {
  folders = list || [];
  for (const b of document.querySelectorAll('[data-folders]')) b.hidden = !folders.length;
  if (!$('cwdMenu').hidden) { if (folders.length && folderAt.input.isConnected) renderFolders(); else toggleFolders(false); }
}
function renderFolders() {
  const el = (tag, props) => Object.assign(document.createElement(tag), props), m = $('cwdMenu'), { input } = folderAt, now = input.value.trim();
  const row = (value, label) => {
    const r = el('div', { className: `gm-row ${value === now ? 'on' : ''}` }), pick = el('button', { type: 'button', className: 'gm-pick', textContent: `${value === now ? '✓ ' : ''}${label}`, title: label });
    pick.setAttribute('role', 'menuitem');
    pick.onclick = () => { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); toggleFolders(false); folderAt.done(); };
    r.append(pick); return r;
  };
  m.replaceChildren(el('div', { className: 'gm-head', textContent: 'Folders you used before' }), row('', $('cwd').placeholder), ...folders.map((f) => {
    const r = row(f, f), x = el('button', { type: 'button', className: 'gm-ico', textContent: '×', title: 'Take it off this list (the folder itself stays)' });
    x.setAttribute('aria-label', `Take ${f} off this list`);
    x.onclick = () => api('/api/folders/forget', { folder: f }).catch((e) => toast(e.message));
    r.append(x); return r;
  }));
}
function toggleFolders(open, at = folderAt) {
  const m = $('cwdMenu');
  m.hidden = !open; if (!open) return;
  folderAt = at; renderFolders(); placeFolders();
}
function placeFolders() {
  const m = $('cwdMenu'), at = folderAt, r = at.input.getBoundingClientRect(), up = r.top > innerHeight - r.bottom;   // where there is more room
  Object.assign(m.style, { left: `${r.left}px`, width: `${at.button.getBoundingClientRect().right - r.left}px`, bottom: up ? `${innerHeight - r.top + 8}px` : '', top: up ? '' : `${r.bottom + 8}px`, maxHeight: `${Math.min(innerHeight * .6, (up ? r.top : innerHeight - r.bottom) - 16)}px` });
}
function folderList(input, button, done) {
  button.dataset.folders = '';
  const at = { input, button, done }, first = () => $('cwdMenu').querySelector('.gm-pick').focus();
  button.hidden = !folders.length;
  button.onclick = (e) => { toggleFolders($('cwdMenu').hidden || folderAt !== at, at); if (!e.detail && !$('cwdMenu').hidden) first(); };   // (detail 0: opened with the keyboard)
  input.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' && folders.length) { e.preventDefault(); toggleFolders(true, at); first(); } });
  return button;
}
folderList($('cwd'), $('cwdBtn'), () => $('prompt').focus());
document.addEventListener('click', (e) => { const path = e.composedPath(); if (!$('cwdMenu').hidden && !path.includes($('cwdMenu')) && !path.includes(folderAt.button)) toggleFolders(false); });

// ---------- browser notifications: a nudge when a pal needs you and you're looking elsewhere ----------
const NOTE_KEY = 'claudePals.notify';
let notifyOn = false; try { notifyOn = localStorage.getItem(NOTE_KEY) === '1'; } catch {}
const liveNotes = new Map();   // ask id -> its open notification, so answering closes it
let serverDesktop = false;     // the server can ping the desktop itself (macOS): then the browser's own pop-ups are not used
let alertsPref = true;
const canNotify = () => 'Notification' in window;
const notifyReady = () => notifyOn && canNotify() && window.Notification.permission === 'granted';
const awayNow = () => document.hidden || !document.hasFocus();
function notify(title, body, { tag, sticky = false, pal = null, key = null } = {}) {
  if (serverDesktop || !notifyReady() || !awayNow()) return;   // (with desktop pings on, the server does this)                                   // you're already looking at it
  try {
    const n = new window.Notification(title, { body, tag, requireInteraction: sticky, icon: '/icon.png' });
    n.onclick = () => { window.focus(); if (pal && pets.has(pal.id)) select(pal); n.close(); };
    if (key) liveNotes.set(key, n);
  } catch {}
}
function closeNote(key) { liveNotes.get(key)?.close(); liveNotes.delete(key); }
function renderNotifyBtn() {
  const on = serverDesktop ? alertsPref : notifyReady(), b = $('notifyBtn');
  showSwitch('notifyBtn', on); b.querySelector('.e').textContent = on ? '🔔' : '🔕';
  b.title = serverDesktop ? (on ? 'Desktop pings are on: you get a notification when a pal needs you and you are in another app. Click to turn off.' : 'Click to get a desktop notification when a pal needs you') : (on ? 'Click to turn off browser notifications' : 'Get a browser notification when a pal needs you');
}
$('notifyBtn').onclick = async () => {
  used('alerts');
  if (serverDesktop) {                                                        // the server does the pinging
    alertsPref = !alertsPref; renderNotifyBtn();
    try { await api('/api/prefs', { alerts: alertsPref }); if (alertsPref) { await api('/api/alerts/test', {}); toast('🔔 Alerts on. You should get a test ping now. Nothing? System Settings → Notifications → Claude Pals → Allow.'); } else toast('🔕 Alerts off'); }
    catch (e) { toast(e.message); }
    return;
  }
  if (!canNotify()) return toast('This browser does not support notifications.');
  const set = (v) => { notifyOn = v; try { localStorage.setItem(NOTE_KEY, v ? '1' : '0'); } catch {} renderNotifyBtn(); };
  if (notifyReady()) { set(false); return toast('🔕 Alerts off'); }
  let perm = window.Notification.permission;
  if (perm === 'default') perm = await window.Notification.requestPermission(); // Chrome only asks on a click like this one
  if (perm !== 'granted') return toast('Chrome is blocking notifications for this site. Click the 🔒 by the address, then set Notifications to Allow.');
  set(true); toast('🔔 Alerts on');
  try { const n = new window.Notification('🔔 Alerts are on', { body: "I'll ping you when a pal needs your OK or is waiting for you.", icon: '/icon.png' }); setTimeout(() => n.close(), 5000); } catch {}
};

// ---------- autocomplete: "/" for skills & commands, "@" to tag a pal or a group ----------
const KIND_TAG = { skill: '⚡ skill', command: '⌘ command', builtin: '🔧 built-in' };
const cmdCache = new Map();   // target -> { at, list }
let sg = { items: [], i: 0, open: false, seq: 0, tag: null };   // tag: the @tag being typed (see openTag), null for a command

async function loadCommands() {
  if (mode === 'group') return [];                                             // (commands go to one pal at a time)
  const target = mode === 'continue' && selected && !selected.kid ? { petId: selected.id } : { cwd: $('cwd').value.trim() || undefined };
  const key = JSON.stringify(target);
  const hit = cmdCache.get(key);
  if (hit && Date.now() - hit.at < 30_000) return hit.list;
  const list = (await api('/api/commands', target)).commands;
  cmdCache.set(key, { at: Date.now(), list });
  return list;
}
function matchScore(c, q) {
  if (!q) return 0;
  const n = c.name.toLowerCase(), short = n.split(':').pop();
  if (n.startsWith(q)) return 0;
  if (short.startsWith(q)) return 1;
  if (n.includes(q)) return 2;
  if (c.desc.toLowerCase().includes(q)) return 3;
  return 9;
}
// everyone you can tag (a pal doesn't need a tag for itself)
function tagList(but = null) {
  const pals = [...pets.values()].filter((p) => !p.kid && !p.special);
  return [...pals.filter((p) => p !== but).map((p) => ({ kind: 'pal', name: p.name, desc: p.role || 'No job yet' })),
    ...groups.map((g) => ({ kind: 'group', name: g.name, color: g.color, desc: pals.filter((p) => p.group === g.id).map((p) => p.name).join(', ') || 'Nobody is in it yet' }))];
}
function hideSuggest() { sg.open = false; sg.seq++; $('suggest').hidden = true; }
// The @ list: small, right above the @ you are typing. It reads from the bottom up, so the first one is closest to your text (style.css turns it around).
function renderTags() {
  const box = $('suggest'), input = $('prompt');
  box.className = 'suggest tags';
  box.replaceChildren(...sg.items.map((t, i) => {
    const row = Object.assign(document.createElement('div'), { className: `sg ${t.kind}${i === sg.i ? ' on' : ''}`, title: t.desc });
    row.setAttribute('role', 'option'); row.dataset.i = i; if (t.color) row.style.setProperty('--g', t.color);
    row.append(Object.assign(document.createElement('span'), { className: 'sg-name', textContent: t.name }), Object.assign(document.createElement('span'), { className: 'sg-desc', textContent: t.desc }));
    return row;
  }));
  box.hidden = false; sg.open = true;
  const at = charSpot(input, sg.tag.at), field = input.getBoundingClientRect(), dock = box.offsetParent, d = dock.getBoundingClientRect();
  const left = Math.max(8, Math.min(at.x - 14, innerWidth - box.offsetWidth - 8)), line = Math.max(field.top, Math.min(at.y, field.bottom - 30));
  box.style.left = `${left - d.left - dock.clientLeft}px`; box.style.bottom = `${d.bottom - dock.clientLeft - line + 4}px`;
  box.querySelector('.sg.on')?.scrollIntoView({ block: 'nearest' });
}
// Where a character of a text box is on the screen (its top left corner): the browser doesn't tell, so measure a copy of the box
function charSpot(input, i) {
  const css = getComputedStyle(input), copy = document.createElement('div'), mark = document.createElement('span'), r = input.getBoundingClientRect();
  for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'padding']) copy.style[k] = css[k];
  Object.assign(copy.style, { position: 'fixed', left: 0, top: 0, visibility: 'hidden', boxSizing: 'border-box', width: `${input.clientWidth}px`, whiteSpace: 'pre-wrap', overflowWrap: 'break-word' });
  mark.textContent = input.value.slice(i) || '@'; copy.append(input.value.slice(0, i), mark); document.body.append(copy);
  const m = mark.getClientRects()[0]; copy.remove();
  return { x: r.left + input.clientLeft + m.left, y: r.top + input.clientTop + m.top - input.scrollTop };
}
function renderSuggest(q) {
  if (sg.tag) return renderTags();
  const box = $('suggest'); box.className = 'suggest'; box.style.left = box.style.bottom = '';
  box.replaceChildren(...sg.items.map((c, idx) => {
    const row = document.createElement('div');
    row.className = 'sg' + (idx === sg.i ? ' on' : ''); row.setAttribute('role', 'option'); row.dataset.i = idx;
    const top = document.createElement('div'); top.className = 'sg-top';
    const name = document.createElement('span'); name.className = 'sg-name';
    const at = q ? c.name.toLowerCase().indexOf(q) : -1;   // bold the part you typed
    if (at >= 0) name.append('/' + c.name.slice(0, at), Object.assign(document.createElement('b'), { textContent: c.name.slice(at, at + q.length) }), c.name.slice(at + q.length));
    else name.textContent = '/' + c.name;
    const tag = document.createElement('span'); tag.className = `sg-tag ${c.kind}`;
    tag.textContent = c.kind === 'builtin' || c.source === 'project' || c.source === 'yours' || c.source === c.name.split(':')[0] ? `${KIND_TAG[c.kind] || c.kind}${c.source === 'project' ? ' · project' : ''}` : `${KIND_TAG[c.kind] || c.kind} · ${c.source}`;
    top.append(name, tag); row.append(top);
    if (c.desc) { const d = document.createElement('div'); d.className = 'sg-desc'; d.textContent = c.desc; row.append(d); }
    return row;
  }));
  const hint = document.createElement('div'); hint.className = 'sg-hint'; hint.textContent = '↑↓ choose · Tab or Enter to complete · Esc to close';
  box.append(hint);
  box.hidden = false; sg.open = true;
  box.querySelector('.sg.on')?.scrollIntoView({ block: 'nearest' });
}
async function updateSuggest() {
  const box = $('prompt'), v = box.value, m = /^\/(\S*)$/.exec(v);   // only while you are still typing the command word
  if (!m) {
    const tag = box.selectionStart === box.selectionEnd ? openTag(v.slice(0, box.selectionStart)) : null;
    const all = tag ? tagList(mode === 'continue' ? selected : null) : [], items = ['pal', 'group'].flatMap((kind) => matchTags(all.filter((t) => t.kind === kind), tag?.q));   // pals first
    if (!items.length) return hideSuggest();
    Object.assign(sg, { seq: sg.seq + 1, items, i: 0, tag });
    return renderSuggest(tag.q);
  }
  const q = m[1].toLowerCase(), seq = ++sg.seq;
  let list; try { list = await loadCommands(); } catch { return hideSuggest(); }
  if (seq !== sg.seq) return;                               // you kept typing; a newer lookup owns the popup
  sg.items = list.map((c) => [matchScore(c, q), c]).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0]).map(([, c]) => c).slice(0, 60);
  sg.i = 0; sg.tag = null;
  if (!sg.items.length) return hideSuggest();
  renderSuggest(q);
}
function chooseSuggest(idx) {
  const c = sg.items[idx]; if (!c) return;
  const input = $('prompt');
  if (sg.tag) {
    const { at, q } = sg.tag, end = at + 1 + q.length, gap = /^\s/.test(input.value.slice(end)) ? '' : ' ';
    input.focus(); input.setSelectionRange(at, end);
    if (!document.execCommand('insertText', false, `@${c.name}${gap}`)) { input.setRangeText(`@${c.name}${gap}`, at, end, 'end'); input.dispatchEvent(new Event('input', { bubbles: true })); }   // (execCommand keeps undo working)
    return hideSuggest();
  }
  input.value = `/${c.name} `; input.focus(); input.setSelectionRange(input.value.length, input.value.length);
  hideSuggest();
}
$('prompt').addEventListener('input', updateSuggest);
$('prompt').addEventListener('input', () => {                                 // two things you may not know are there
  const text = $('prompt').value; if (text.length > 160 && !wide.on()) moment('long');
  const at = text.length < 3 || mode === 'group' ? null : [...pets.values()].find((p) => !p.kid && !p.special && p !== selected && new RegExp(`(^|\\s)${p.name.replace(/[^\p{L}\d]/gu, '\\$&')}(?=[\\s,.!?])`, 'u').test(text));
  if (at) moment('name', { pal: at });
});
$('prompt').addEventListener('blur', () => setTimeout(hideSuggest, 120));
$('suggest').addEventListener('mousedown', (e) => { e.preventDefault(); const r = e.target.closest('.sg'); if (r) chooseSuggest(Number(r.dataset.i)); });
$('suggest').addEventListener('mousemove', (e) => { const r = e.target.closest('.sg'); if (r && Number(r.dataset.i) !== sg.i) { sg.i = Number(r.dataset.i); $('suggest').querySelector('.sg.on')?.classList.remove('on'); r.classList.add('on'); } });

$('prompt').addEventListener('keydown', (e) => {
  if (sg.open && !e.isComposing) {
    const move = (d) => { e.preventDefault(); sg.i = (sg.i + d + sg.items.length) % sg.items.length; renderSuggest(sg.tag ? sg.tag.q : /^\/(\S*)$/.exec($('prompt').value)?.[1].toLowerCase() || ''); };
    if (e.key === 'ArrowDown') return move(sg.tag ? -1 : 1);                      // (the @ list goes from the bottom up)
    if (e.key === 'ArrowUp') return move(sg.tag ? 1 : -1);
    if (e.key === 'Escape') { e.preventDefault(); return hideSuggest(); }
    if (e.key === 'Tab') { e.preventDefault(); return chooseSuggest(sg.i); }
    // Enter completes the highlighted one; if you already typed it in full, Enter sends the message
    const typed = sg.tag ? tagList().some((t) => t.name.toLowerCase() === sg.tag.q.trim()) : $('prompt').value.trim() === `/${sg.items[sg.i]?.name}`;
    if (e.key === 'Enter' && !e.shiftKey && !typed) { e.preventDefault(); return chooseSuggest(sg.i); }
  }
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(true); return; }   // send right now (interrupts a busy pal)
  if (e.key === 'Enter' && e.altKey && !e.isComposing) {                         // a new line, like Shift+Enter, which the box does by itself
    e.preventDefault(); const b = $('prompt');
    if (!document.execCommand('insertText', false, '\n')) { b.setRangeText('\n', b.selectionStart, b.selectionEnd, 'end'); b.dispatchEvent(new Event('input', { bubbles: true })); }   // (execCommand keeps undo working)
    return;
  }
});
$('modeContinue').addEventListener('click', updateSuggest);
$('modeNew').addEventListener('click', updateSuggest);
$('modeGroup').addEventListener('click', updateSuggest);

// cards that need an answer, and the information card, stay next to their pal (beside.js)
const placeCards = setupBeside({
  cards: () => [...[...$('askdock').children].filter((c) => c._beside).map((c) => ({ el: c, pal: wheel.owner() === c._beside ? wheel.box : stand(c._beside) })), ...(!$('infoCard').hidden && selected && !selected.kid ? [{ el: $('infoCard'), pal: wheel.owner() === selected ? wheel.box : stand(selected) }] : [])],
  pals: () => [...[...pets.values()].filter((p) => !p.kid && !p.homed).map((p) => p.el), ...document.querySelectorAll('.btw > .pet, .btwbubble.show')],   // (and the heads of side questions)
});
function crewFace(p) { const n = Object.assign(document.createElement('div'), { className: 'gr-face', ariaHidden: 'true' }), pet = Object.assign(document.createElement('div'), { className: 'pet' }); Object.assign(pet.dataset, { ...p.el.dataset, action: 'idle' }); n.append(pet); paint(pet, p.look, { gear: p.gear, head: true, round: true }); return n; }   // only its face, in a circle
const manager = setupManager({ api, toast, used, folder: () => (mode !== 'new' && selected && !selected.kid ? selected.cwd : $('cwd').value.trim()),
  hired: (r) => { const p = pets.get(r.petId); if (p) { select(p); setMode('continue'); } },
  folders: (input) => folderList(input, Object.assign(document.createElement('button'), { type: 'button', className: 'chip folders', textContent: '▾', title: 'Pick a folder you used before', ariaLabel: 'Folders you used before' }), () => input.focus()),
  groups: (from) => toggleGroupMenu(true, { from }),
  crew: { group: (id) => groups.find((g) => g.id === id), of: (g) => [...pets.values()].filter((p) => !p.kid && p.group === g.id), open: (p) => { select(p); setMode('continue'); openLog(); }, write: writeToGroup, touch: () => touch.matches,
    card: (p) => setTimeout(() => WHEEL.card(p)),                               // (after this click, that would close it again)
    face: crewFace },
  cheer: () => { for (const p of pets.values()) if (!p.kid) floatUp(p, '🎉'); },   // you ticked the last item of your list
  pal: (name, note) => {                                                       // from the report to who it is about. Your note on the item comes along into the message box, below what you typed there already
    const p = [...pets.values()].find((q) => !q.kid && q.name === name), box = $('prompt');
    if (!p) return toast(`${name} is not here any more`);
    select(p); setMode('continue'); openLog();
    if (!note) return;
    if (!box.value.includes(note)) { box.value = [box.value.trimEnd(), note].filter(Boolean).join('\n\n'); box.dispatchEvent(new Event('input', { bubbles: true })); }
    if (!small.matches) box.focus({ preventScroll: true });                    // (on a phone the keyboard would cover the Log)
  },
  // its wheel is a fan: around the hand in the corner, or under its button in a small window
  fan: (from, items, closed) => {
    const hand = from.id === 'manager';
    return wheel.open({ owner: 'manager', label: 'Manager', fan: true, angles: hand ? [0, 32, 64, 96] : [240, 200, 160, 120], radius: hand ? 168 : 112, items, from: () => from, closed, letter: () => $('prompt').focus(),
      at: () => { const r = anchor(from).getBoundingClientRect(); return hand ? { x: r.left + 62, y: r.top + r.height * .55 } : { x: Math.max(135, Math.min(r.left + r.width / 2, innerWidth - 135)), y: r.top + r.height / 2 }; } });
  } });
new MutationObserver(() => { document.body.classList.toggle('has-asks', $('askdock').children.length > 0); placeCards(); }).observe($('askdock'), { childList: true });
// the side panels stop above the dock however tall it gets (the pals stay put: .yard has a fixed bottom in style.css)
const dockWatch = new ResizeObserver(() => dockTop());
function dockTop() {
  if (wide.on()) return;                                                       // (the wide view goes over everything)
  document.documentElement.style.setProperty('--dock-top', `${Math.round(innerHeight - document.querySelector('.dock').getBoundingClientRect().top) + 12}px`);
}
dockWatch.observe(document.querySelector('.dock'));
setupMenu(); setupScreen(() => { dockTop(); layoutFramesSoon(); placeCards(); popAgain(); });

async function sayBye(p) {
  try { await api('/api/retire', { petId: p.id }); used('bye'); toast(`Said bye to ${p.name} 👋`); } catch (e) { toast(e.message); if (!/no such pet/i.test(e.message)) return; }
  // Don't wait for the live stream to say so: if it has gone stale the pal would stay on screen until a reload.
  if (pets.get(p.id) === p) removePet(p);
}

// ---------- the wheel: everything you can do with a pal, around it (wheel.js) ----------
// The first page is for work, the most used first, clockwise from the top. The second is for fun and rare things, with Say bye last.
// Nothing ever moves: what can't be used now is grey and says why.
const stand = (p) => p.house || p.wrap;                                        // what you see of a pal: itself, or its house
const stopPal = (p) => api('/api/stop', { petId: p.id }).then(() => used('stop')).catch((e) => toast(e.message));
const intoPanel = (find) => { if (document.body.classList.contains('kb')) find()?.focus({ preventScroll: true }); };   // with the keyboard you go along into what opened
function chatWith(p) {
  select(p); setMode('continue'); $('prompt').focus();
  $('prompt').animate([{ boxShadow: '0 0 0 0 var(--accent)' }, { boxShadow: '0 0 0 14px transparent' }], { duration: 600, easing: 'ease-out' });   // (your eyes follow)
}
const WHEEL = {
  log(p) { select(p); $('logpanel').hidden = true; openLog(); intoPanel(() => $('entries')); },
  btw(p) {
    const box = $('prompt'); chatWith(p);
    if (!/^\/btw\b/.test(box.value)) box.value = `/btw ${box.value}`;
    box.setSelectionRange(box.value.length, box.value.length); box.dispatchEvent(new Event('input', { bubbles: true }));
  },
  card(p) { used('card'); select(p); infoCard.show(true); placeCards(); },
  wake(p) { select(p); wakeUp(p); chatWith(p); },
  terminal(p) { select(p); api('/api/terminal', { petId: p.id }).then(() => toast('⌨️ Opened Terminal. Pick a server in /mcp to log in.')).catch((e) => toast(e.message)); },
  dress(p) { select(p); openShop(true); },
};
function workItems(p) {
  const name = p.name, rest = p.homed ? (p.wfh ? { icon: '📣', label: 'Call', act: 'call', run: () => callToYard(p) } : null) : null;
  return [
    { icon: '💬', label: 'Chat', act: 'chat', run: () => chatWith(p) },
    { icon: '📜', label: 'Log', act: 'log', badge: unreadOf(p).length || '', run: () => WHEEL.log(p) },
    { icon: '💭', label: 'Side question', act: 'btw', run: () => WHEEL.btw(p) },
    { icon: '✋', label: 'Stop', act: 'stop', off: p.busy || p.resting ? '' : `${name} isn't working, so there is nothing to stop.`, run: () => stopPal(p) },
    { icon: '🪪', label: 'Card', act: 'card', run: () => WHEEL.card(p) },
    { icon: '🗂️', label: 'Group', act: 'group', run: () => { select(p); toggleGroupMenu(true, { pal: p, from: stand(p) }); } },
    rest || (p.action === 'sleep' && !p.busy ? { icon: '☀️', label: 'Wake up', act: 'wake', run: () => WHEEL.wake(p) }
      : { icon: '😴', label: 'Sleep', act: 'sleep', off: p.busy || p.asks.length ? `${name} is busy. Stop it first, or let it finish.` : '', run: () => sendToSleep(p) }),
    { icon: '🎈', label: 'Fun & more', act: 'more', stay: true, run: () => openWheel(p, true) },
  ];
}
function moreItems(p) {
  return [
    { icon: '🍰', label: 'Treat 🪙5', act: 'treat', stay: true, off: save.coins < 5 ? `Treats cost 🪙5 and you have 🪙${save.coins}. Finished tasks earn coins.` : '', run: () => giveTreat(p) },
    { icon: '🎩', label: 'Dress up', act: 'dress', run: () => WHEEL.dress(p) },
    { icon: '🏷️', label: 'Rename job', act: 'role', run: () => askRole(p) },
    { icon: '⌨️', label: 'Terminal', act: 'terminal', off: AWAY ? 'Terminal opens on your laptop, so you can only do that there.' : serverDesktop ? '' : 'The Terminal button works on macOS only.', run: () => WHEEL.terminal(p) },
    { icon: '👋', label: 'Say bye', act: 'bye', run: () => askBye(p) },
    { icon: '↩️', label: 'Back', act: 'back', key: 8, stay: true, run: () => openWheel(p) },
  ];
}
// Around the pal, but always fully on the screen: near an edge (or at its house) the pal's face shows in the middle.
function wheelAt(p, radius) {
  const r = stand(p).getBoundingClientRect(), R = radius + 40, pet = p.el.getBoundingClientRect(), c = { x: r.left + r.width / 2, y: p.homed ? r.top + r.height * .4 : pet.top + pet.height / 2 };
  const cards = $('askdock'), top = innerWidth <= 900 && cards.children.length ? Math.min(cards.getBoundingClientRect().bottom + 4, innerHeight - 2 * R - 10) : 8;   // (a small window: stay clear of a card that needs an answer)
  const x = Math.max(R, Math.min(c.x, innerWidth - R)), y = Math.max(top + R, Math.min(c.y, innerHeight - R - 10));
  return { x, y, away: p.homed || Math.hypot(x - c.x, y - c.y) > 40 };
}
const MORE_RING = [0, 60, 120, 180, 240, 315], wheelRadius = () => Math.max(96, Math.min(innerWidth <= 560 ? 134 : 142, (Math.min(innerWidth, innerHeight) - 96) / 2));   // (a phone on its side is low)
function openWheel(p, more = false, { focus = true } = {}) {
  const radius = wheelRadius(); used('wheel');
  return wheel.open({ owner: p, label: `What to do with ${p.name}`, angles: more ? MORE_RING : RING, radius, items: () => (more ? moreItems(p) : workItems(p)),
    at: () => wheelAt(p, radius), from: () => stand(p), gone: () => pets.get(p.id) !== p, back: more ? () => openWheel(p) : null, letter: () => chatWith(p),
    hub: { label: `Pet ${p.name}`, run: () => petPal(p), face: () => headOf(p) } }, { focus });
}
function tapPal(p, e) {
  const was = p === selected, news = unreadOf(p).length > 0; select(p);
  if (e.target.closest('.newdot, .mailbox')) return openLog();
  if (!$('shop').hidden) { if (!was) return; }                                 // the shop is open: the first click only picks who to dress
  else if ($('logpanel').hidden ? news : !was || logFocus) { openLog(); justOpened = { p, at: Date.now(), x: e.clientX, y: e.clientY }; return; }   // the Log is open, or there is something to read: the first click shows its Log
  openWheel(p);
}
// The Log may open right over the pal. The second half of a double click then lands on the Log, but it was meant for the pal.
let justOpened = null;
$('logpanel').addEventListener('click', (e) => {
  const j = justOpened; justOpened = null;
  if (j && Date.now() - j.at < 500 && Math.hypot(e.clientX - j.x, e.clientY - j.y) < 12) { e.preventDefault(); e.stopPropagation(); openWheel(j.p); }
}, true);
wheel.flick((n) => { const at = !n.closest('button, input, .kid, .bubble, .btws, .newdot, .mailbox') && n.closest('.pet-wrap, .house'); return at ? [...pets.values()].find((p) => !p.kid && stand(p) === at) : null; },
  (p) => { select(p); openWheel(p); });

// ---------- a small window beside a pal: say bye, or rename its job ----------
let menuFor = null, menuFrom = null;
function closePalMenu() { menuFor = null; $('palMenu').hidden = true; }
function openPalMenu(p, title, parts, first) {
  select(p); menuFor = p; menuFrom = stand(p);
  const m = $('palMenu');
  m.replaceChildren(Object.assign(document.createElement('div'), { className: 'gm-head', textContent: title }), ...parts);
  m.setAttribute('aria-label', title); m.hidden = false; popBeside(m, menuFrom); first.focus({ preventScroll: true });
}
function menuItem(icon, label, note, onclick) {
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'pm-item', onclick });
  const t = document.createElement('span'); t.append(Object.assign(document.createElement('b'), { textContent: label }), Object.assign(document.createElement('small'), { textContent: note }));
  b.append(Object.assign(document.createElement('i'), { textContent: icon }), t); return b;
}
async function askBye(p) {                                                           // a pal (and its chat log) is never lost by accident: staying comes first
  let left = []; try { left = (await api('/api/leftovers', { petId: p.id })).left; } catch {}   // (free: the server just looks at what it knows)
  if (pets.get(p.id) !== p) return;
  const stay = menuItem('💛', `${p.name} stays`, left.length ? 'Let it finish first' : 'Nothing changes', () => { closePalMenu(); stand(p).focus({ preventScroll: true }); });
  const bye = menuItem('👋', 'Bye for good', 'Ends its session, it can not come back', () => { closePalMenu(); sayBye(p); }); bye.classList.add('danger');
  const open = left.length && Object.assign(document.createElement('ul'), { className: 'pm-left' }); if (open) open.append(...left.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  openPalMenu(p, left.length ? `Wait, ${p.name} isn't done yet!` : `Say bye to ${p.name}?`, [open, stay, bye].filter(Boolean), stay);
}
function askRole(p) {
  const input = Object.assign(document.createElement('input'), { className: 'gm-input', value: p.role, maxLength: 40, placeholder: 'What is this pal responsible for?', ariaLabel: 'Job' });
  const save = () => { const v = input.value.trim(); closePalMenu(); stand(p).focus({ preventScroll: true }); if (v !== p.role) { showRole(p, v); api('/api/role', { petId: p.id, role: v }).catch((e) => toast(e.message)); } };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); save(); } });   // (this Enter must not answer a card)
  const row = document.createElement('div'); row.className = 'gm-row'; row.append(input, Object.assign(document.createElement('button'), { type: 'button', className: 'gm-ico', textContent: 'Save', onclick: save }));
  openPalMenu(p, `🏷️ ${p.name}'s job`, [row], input); input.select();
}
document.addEventListener('click', (e) => { if (menuFor && !e.composedPath().includes($('palMenu'))) closePalMenu(); });

// ---------- the guide: the 📖 book, its stamps and the tips (book.js, tour.js; the words are in guide.js) ----------
// used('stop') where a feature does its work gives its page a stamp, moment('flag', …) says that something happened that a page has a tip about.
const GUIDE = { name: 'the guide', log: [], asks: [], busy: false, homed: false, action: 'idle' };   // enough of a pal to show a wheel with
const guide = setupBook({
  get: () => save.guide, set: (g) => { save.guide = g; }, keep: persist, toast, earn: (n) => { save.coins += n; renderStats(); },
  clear: () => { wheel.close(); wide.set(false); closeSettings(); $('logpanel').hidden = $('shop').hidden = true; if (!$('managerPanel').hidden) manager.close(); infoCard.show(false); $('hud').classList.remove('open'); },
  focus: () => { if (touch.matches) document.activeElement?.blur(); else $('prompt').focus({ preventScroll: true }); },   // (no keyboard on a phone)
  mode: () => mode, setMode, openLog, wide: (on) => wide.set(on), closeWheel: () => wheel.close(),
  wheel(more, face) {                                                          // the guide has a wheel like any pal, only to look at
    const radius = wheelRadius(), low = innerHeight <= 520 && innerWidth > 640;  // (a phone on its side: the guide stands next to it, else below it)
    wheel.open({ owner: GUIDE, label: 'What you can do with a pal', angles: more ? MORE_RING : RING, radius, items: () => (more ? moreItems(GUIDE) : workItems(GUIDE)).map((i) => ({ ...i, stay: true, run() {} })),
      at: () => ({ x: low ? radius + 60 : innerWidth / 2, y: Math.max(radius + 44, innerHeight * .42 - (small.matches ? 56 : 0)), away: true }), from: () => null, hub: { label: 'The guide', run() {}, face: () => face({ round: true }) } }, { focus: false });
  },
});
// What somebody who was here before there was a book surely did already
function triedBefore(ev) {
  const logs = ev.pets.flatMap((p) => p.log), had = (kind, test = () => true) => logs.some((e) => e.kind === kind && test(e.text || ''));
  return Object.entries({
    task: save.tasks > 0 || had('you'), newpal: ev.pets.length > 0 || save.tasks > 0, log: save.tasks > 4, wheel: save.tasks > 4, coins: save.tasks > 0, btw: had('you', (t) => /^\/btw\b/.test(t)), commands: had('you', (t) => /^\/[a-z]/.test(t)), picture: had('you', (t) => /\[Image #\d/.test(t)),
    talk: had('mail'), group: (ev.groups || []).length > 0, shop: hasClothes(), worlds: (ev.worlds || []).length > 1, phone: AWAY || (ev.phones || []).length > 0, day: !!ev.report, alerts: notifyOn,
  }).filter(([, did]) => did).map(([id]) => id);
}

setupKeys({
  pals: () => [...pets.values()].filter((p) => !p.kid), stand, selected: () => (selected && !selected.kid ? selected : null), select, wheel, openWheel, openLog, chat: chatWith, manager, wide, guide, used, isNew: () => mode === 'new',
  menus: [
    { el: $('tipCard'), close: () => guide.closeTip(), quiet: true },
    { el: $('groupMenu'), close: () => { toggleGroupMenu(false); groupFrom?.focus({ preventScroll: true }); } },
    { el: $('palMenu'), close: () => { closePalMenu(); menuFrom.focus({ preventScroll: true }); } },
    { el: $('cwdMenu'), close: () => { toggleFolders(false); folderAt.input.focus(); } },
    { el: $('phoneCard'), close: () => { phoneCard.close(); $('settingsBtn').focus(); } },
    { el: $('settingsMenu'), close: () => { closeSettings(); $('settingsBtn').focus(); } },
    { el: $('newsCard'), close: () => { $('newsBtn').click(); $('newsBtn').focus(); } },
    { el: $('infoCard'), close: () => infoCard.show(false), quiet: true },
    { el: $('tryBar'), close: () => portal.goBack(), quiet: true },
  ],
});

// ---------- shop ----------
// Put a pal's eyes, nose and mouth on its drawing (anything its kind can't wear falls back to its own).
function applyFace(p, src) { for (const k of FACE_KINDS) p.el.dataset[k] = faceOk(k, src?.[k], p.look.species, !!p.look.boy) ? src[k] : 'default'; }
const HATS = [
  { id: 'none', name: 'No hat', e: '🚫', price: 0 }, { id: 'bow', name: 'Bow', e: '🎀', price: 10 },
  { id: 'party', name: 'Party hat', e: '🎉', price: 20 }, { id: 'top', name: 'Top hat', e: '🎩', price: 30 }, { id: 'crown', name: 'Crown', e: '👑', price: 50 },
  { id: 'glasses', name: 'Glasses', e: '👓', price: 25 }, { id: 'flowers', name: 'Flowers', e: '🌸', price: 40 }, { id: 'wizard', name: 'Wizard hat', e: '🧙', price: 60 },
  { id: 'beanie', name: 'Beanie', e: '🧶', price: 15 }, { id: 'sprout', name: 'Sprout', e: '🌱', price: 15 }, { id: 'headphones', name: 'Headphones', e: '🎧', price: 30 },
  { id: 'beret', name: 'Beret', e: '🎨', price: 30 }, { id: 'shades', name: 'Heart shades', e: '😎', price: 35 }, { id: 'sunhat', name: 'Sun hat', e: '👒', price: 35 },
  { id: 'santa', name: 'Santa hat', e: '🎅', price: 40 }, { id: 'witch', name: 'Witch hat', e: '🎃', price: 45 }, { id: 'tiara', name: 'Tiara', e: '💎', price: 55 },
  { id: 'halo', name: 'Halo', e: '😇', price: 70 },
  ...YARD_HATS.map(([id, name, price, draw, kind]) => ({ id, name, price, draw, kind })),
];
const HAT_IDS = HATS.map((h) => h.id);
const OUTFITS = [
  { id: 'dress', name: 'Party dress', e: '👗', price: 0 }, { id: 'tee', name: 'Tee & shorts', e: '👕', price: 0 }, { id: 'overalls', name: 'Overalls', e: '👖', price: 25 }, { id: 'sailor', name: 'Sailor suit', e: '⚓', price: 30 },
  { id: 'apron', name: 'Baking apron', e: '🍓', price: 30 }, { id: 'hoodie', name: 'Cozy hoodie', e: '🧥', price: 35 }, { id: 'raincoat', name: 'Raincoat', e: '☔', price: 40 },
  { id: 'tutu', name: 'Ballet tutu', e: '🩰', price: 45 }, { id: 'cape', name: 'Hero cape', e: '🦸', price: 60 },
];
const OUTFIT_IDS = OUTFITS.map((o) => o.id);
let shopTab = 'hats', shopOwned = false;   // shopOwned: Dress up, only what you have
// Every world has its own shop. The Yard's has three sections; the section's own tabs are listed down the left side.
// The things in items.js are tabs too: "gear:<slot>"
const gearTabs = (w) => SHOPS[w].slots.filter((s) => w !== 'yard' || s.id !== 'hat').map((s) => [`gear:${s.id}`, s.name]);
const TOOLS = { id: 'tools', label: '🧰 Tools', tabs: [['laptop', '💻 Laptop'], ['book', '📚 Books'], ['glass', '🔍 Lens'], ['hammer', '🔨 Hammer'], ['flash', '🔦 Flashlight']] };
const TOOL_SLOTS = { laptop: 'gadget', book: 'book', glass: 'glass', hammer: 'hammer', flash: 'flash' };   // a world has tools of its own, to hold instead: sold on the same tab, under a heading
const toolSlot = (w, tab) => (TOOL_SLOTS[tab] && SHOPS[w].slots.find((s) => s.id === TOOL_SLOTS[tab])) || null;
const YARD_SECTIONS = [
  { id: 'body', label: '🧸 Body', tabs: [['eyes', '👀 Eyes'], ['nose', '👃 Nose'], ['mouth', '👄 Mouth'], ['skin', '🎨 Skin'], ['hair', '💇 Hair']] },
  { id: 'wear', label: '👗 Wear', tabs: [['hats', '🎩 Hats'], ['clothes', '👗 Clothes'], ...gearTabs('yard').map(([t, name]) => [t, `${{ 'gear:neck': '🧣', 'gear:back': '🎒', 'gear:buddy': '🐥' }[t] || '✨'} ${name}`])] },
  TOOLS,
];
const THEMES = { id: 'themes', label: '🎨 Themes', tabs: [['themes', '🎨 Themes']] };   // in every world: the other looks of that world
const sectionsHere = new Map([['yard', YARD_SECTIONS]]);
function shopSections() {
  const w = world(); if (!sectionsHere.has(w.id)) sectionsHere.set(w.id, [{ id: w.id, label: w.name, tabs: gearTabs(w.id).filter(([t]) => !Object.values(TOOL_SLOTS).includes(t.slice(5))) }, ...(w.whole ? [] : [{ ...TOOLS }])]);   // (a world with drawings of its own shows no tools)
  return shopOwned ? sectionsHere.get(w.id) : [...sectionsHere.get(w.id), THEMES];   // (Dress up is about the pal)
}
const sectionOf = (tab) => shopSections().find((sec) => sec.tabs.some(([t]) => t === tab)) || shopSections()[0];
function renderShopNav() {
  const cur = sectionOf(shopTab);
  $('shopsecs').hidden = shopSections().length < 2;
  $('shopsecs').replaceChildren(...shopSections().map((sec) => Object.assign(document.createElement('button'), {
    type: 'button', className: sec.id === cur.id ? 'on' : '', textContent: plain(sec.label),
    onclick: () => { shopTab = sec.remembered || sec.tabs[0][0]; renderShop(); },
  })));
  cur.remembered = shopTab;
  $('shoptabs').hidden = cur.tabs.length < 2;
  $('shoptabs').replaceChildren(...cur.tabs.map(([t, label]) => Object.assign(document.createElement('button'), {
    type: 'button', className: t === shopTab ? 'on' : '', textContent: label, onclick: () => { shopTab = t; renderShop(); },
  })));
}
const TOOL_KINDS = ['laptop', 'book', 'glass', 'hammer', 'flash'];   // what a pal holds while it works
// What it wears changed: hang everything on it again, also on the one in the window of its house
function redress(p) {
  setGear(p.el, p.gear);
  const head = p.house?.querySelector('.house-pet'); if (head) { for (const k of ['hat', 'outfit', ...FACE_KINDS]) if (p.el.dataset[k]) head.dataset[k] = p.el.dataset[k]; setGear(head, p.gear); }
}
// The pal the shop is about: the one that is selected, or was last
const shopPal = () => (lastPal && pets.get(lastPal.id) === lastPal ? lastPal : null);
// A copy of that pal stands in the shop and tries on what you point at. Nothing is bought or changed until you click.
const TOOL_ACTIONS = { laptop: 'run', book: 'read', glass: 'search', hammer: 'edit', flash: 'web' };   // it holds a tool the way it does at work
function tryOn(pal, item = null, { key, slot, price, on } = {}) {
  const el = $('fitting').querySelector('.pet'), look = pal?.look || LOOKS[0], w = world().id;
  if (el._paint?.look !== look) paint(el, look, {});
  Object.assign(el.dataset, { species: look.species, hat: pal?.el.dataset.hat || 'none', outfit: pal?.el.dataset.outfit || (look.boy ? 'tee' : 'dress'), action: TOOL_ACTIONS[shopTab] || 'idle' });
  applyFace({ el, look }, pal?.el.dataset);
  if (item && !slot) el.dataset[key] = item.id;
  const at = slot?.id || (item && TOOL_SLOTS[key]) || null;                       // (a tool for every world takes the place of the one from here)
  setGear(el, at ? { ...pal?.gear, [w]: { ...pal?.gear?.[w], [at]: slot ? item.id : null } } : pal?.gear || {});
  $('fitting').querySelector('b').textContent = item ? item.name : pal?.name || 'Example pal';
  $('fitting').querySelector('span').textContent = item ? on ? 'Wearing it now' : (price ? `🪙${price} · click to buy` : 'Yours · click to wear') : 'Point at something to see it on';
}
// What an item looks like, taken from the drawing of the pal in the shop: a hat or a tool by itself, the rest on a piece of that pal.
const UPSIDE = ['glass', 'hammer', 'flash'], turned = (html) => `<g transform="rotate(180)">${html}</g>`;   // (held in a raised hand, so drawn upside down)
const TOOL_ART = { laptop: 'lp', book: 'bk', glass: 'mg', hammer: 'hm', flash: 'fl' }, FACE_ART = { eyes: ['e'], nose: ['n'], mouth: ['m'], skin: ['s'], hair: ['hb', 'hf'] };
const CROP = { eyes: '34 62 132 72', nose: '64 86 72 50', mouth: '60 94 80 56', skin: '22 12 156 134', hair: '6 -18 188 166', outfit: '34 126 132 104' };
function pictures() {
  const from = $('fitting').querySelector('.pet'); let model = null;
  const alone = (nodes, turn) => { const svg = document.createElement('span'); const html = nodes.map((n) => { const c = n.cloneNode(true); c.removeAttribute('class'); return c.outerHTML; }).join(''); svg.innerHTML = `<svg aria-hidden="true">${turn ? turned(html) : html}</svg>`; return svg.firstChild; };
  return (h, key) => {
    if (key === 'hat') { const n = from.querySelector(`.hat-${h.id}`); return n && alone([n]); }
    if (TOOL_ART[key]) { const n = from.querySelector(`.${TOOL_ART[key]}-${h.id}`); return n && alone(key === 'laptop' ? [n, n.parentNode.querySelector(':scope > path')] : [n], UPSIDE.includes(key)); }
    if (!CROP[key]) return null;
    if (!model) {                                                              // once: the pal without what is not in the picture
      model = from.cloneNode(true); model.dataset.action = 'idle';
      for (const n of model.querySelectorAll(key === 'outfit' ? '.head, .hat, .prop, .item, .tail, .arms-b' : '.hat, .prop, .item, .arms, .outfit, .base-dress, .shoe, .tail')) n.remove();
      if (key !== 'outfit') for (const n of model.querySelectorAll('.fv')) { const kind = Object.keys(FACE_ART).find((k) => FACE_ART[k].some((p) => n.classList[1].startsWith(`${p}-`))); if (kind !== key && !n.classList[1].endsWith(`-${from.dataset[kind]}`)) n.remove(); }
      model.querySelector('svg').setAttribute('viewBox', CROP[key]);
    }
    const c = model.cloneNode(true); c.dataset[key] = h.id;
    for (const n of c.querySelectorAll('.fv')) if (FACE_ART[key]?.some((p) => n.classList[1].startsWith(`${p}-`)) && !FACE_ART[key].some((p) => n.classList[1] === `${p}-${h.id}`)) n.remove();
    return c;
  };
}
// The themes of this world: yours go on right away, the others you can look at first (portal.js has the clock and the button to buy)
function renderThemeShop() {
  const at = document.activeElement?.closest?.('#items .item')?.dataset.theme;
  $('shop').setAttribute('aria-label', 'Shop'); $('shop').classList.remove('gear'); $('fitting').hidden = true;
  $('shop').querySelector('h3').textContent = plain(`🛍️ Shop · themes for ${world().name}`); renderShopNav();
  $('items').replaceChildren(...themesHere().map((t) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: `item theme-item${t.on ? ' on' : ''}` }), art = Object.assign(document.createElement('span'), { className: 'th-art' }), name = Object.assign(document.createElement('span'), { className: 't', textContent: t.on && !t.price ? `${t.name} ✓` : t.name });
    b.dataset.theme = t.id; ['--a', '--b', '--c'].forEach((v, i) => { if (t.colors[i]) art.style.setProperty(v, t.colors[i]); });
    name.append(Object.assign(document.createElement('span'), { className: 'pr', textContent: t.price ? `👀 🪙${t.price}` : 'yours' }));
    b.append(art, name);
    b.onclick = () => {
      if (portal.trying()) return toast('You are only having a look. Get this world to shop here');
      if (t.price) { if (!t.on) lookAtTheme(t, () => buy('/api/theme', t.id)); } else { portal.goBack(); chooseTheme(t.id); }
    };
    return b;
  }), Object.assign(document.createElement('div'), { className: 'th-help', textContent: `Your own themes are free: put a theme .css file in ${themeFolder()} and it shows up here.` }));
  if (at) $('items').querySelector(`[data-theme="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
}
// Every pal has its own look: what you pick here goes on the pal that is selected (or was last). Bought items stay yours for every pal.
function renderShop() {
  const pal = shopPal();
  if (!sectionOf(shopTab).tabs.some(([t]) => t === shopTab)) shopTab = sectionOf(shopTab).tabs[0][0];   // (you came from another world)
  if (shopTab === 'themes') return renderThemeShop();
  const w = world().id, tabSlot = shopTab.startsWith('gear:') ? SHOPS[w].slots.find((s) => s.id === shopTab.slice(5)) : null;
  const face = FACE_KINDS.includes(shopTab), clothes = shopTab === 'clothes';
  const key = face ? shopTab : clothes ? 'outfit' : 'hat';
  const local = toolSlot(w, shopTab), slotOf = (h) => (h.local ? local : tabSlot);
  const bagOf = (h) => (slotOf(h) ? (save.gear ||= []) : bag), bag = face ? (save.face ||= []) : clothes ? (save.wardrobe ||= ['dress']) : save.owned;
  const sp = pal?.look.species;
  // face items: the ones for every pal, then the ones for this pal's kind (a cat's slit pupils are no use to a bunny)
  const things = (slot) => slot.items.map(([id, name, price, draw, kind]) => ({ id, name, price, kind, ...(slot.color ? { sw: true, fur: draw } : { draw }) }));
  const kind = pal && kindOf(w, lookNumber(pal.look));                      // and in every world some things are only for its kind there
  const list = (tabSlot ? [{ id: null, name: 'Nothing', e: '🚫', price: 0 }, ...things(tabSlot)] : face ? [...FACE[shopTab].filter((i) => faceFits(i, sp, !!pal?.look.boy) && (w === 'yard' || !i.species || pal?.el.dataset[shopTab] === i.id)), ...(local ? things(local).map((h) => ({ ...h, local: true })) : [])] : clothes ? OUTFITS : HATS).filter((h) => !h.kind || h.kind === kind);
  const keyOf = (h) => (slotOf(h) ? `${w}:${slotOf(h).id}:${h.id}` : face ? `${shopTab}:${h.id}` : h.id);
  const has = (h) => h.price === 0 || bagOf(h).includes(keyOf(h));
  const held = local && pal?.gear?.[w]?.[local.id];                            // it holds a tool of this world, so not its own
  const wears = (h) => !!pal && (h.local ? held === h.id : held ? false : h.id === (tabSlot ? pal.gear?.[w]?.[tabSlot.id] ?? null : pal.el.dataset[key] || (face ? 'default' : null)));
  const tool = TOOL_KINDS.includes(shopTab);
  $('shop').setAttribute('aria-label', shopOwned ? 'Dress up' : 'Shop');
  $('shop').classList.toggle('gear', !!tabSlot);
  $('shop').querySelector('h3').textContent = shopOwned && pal ? `🎩 Dress up ${pal.name}` : pal ? `🛍️ Shop · ${face ? 'give' : 'dress'} ${pal.name}${face ? (tool ? ' a new tool' : ' a new look') : ''}` : '🛍️ Shop · pick a pal first';
  $('shop').querySelector('h3').textContent = plain($('shop').querySelector('h3').textContent);
  renderShopNav();
  const nodes = [];
  const head = (text) => { const d = document.createElement('div'); d.className = 'itemhead'; d.textContent = text; nodes.push(d); };
  let section = null;
  const both = local && list.some((h) => h.local && (!shopOwned || has(h)));   // things for every world and for this one
  const kinds = list.some((h) => h.kind && (!shopOwned || has(h)));
  tryOn(pal); const picture = pictures();
  for (const h of shopOwned ? list.filter(has) : list) {
    if (face && (!tool || w === 'yard')) {
      const s2 = h.species ? 'own' : h.girl ? 'girl' : h.boy ? 'boy' : 'all';
      if (s2 !== section) { section = s2; head({ all: 'For every pal', girl: '👧 Just for girls', boy: '👦 Just for boys', own: `${SPECIES_ICON[sp]} Only for ${sp === 'bunny' ? 'bunnies' : sp + 's'}` }[s2]); }
    }
    if (both || kinds) {
      const s2 = h.kind || (h.local ? 'here' : 'all');
      if (s2 !== section) { section = s2; head(h.kind ? plain(KIND_NAMES[w][h.kind]) : h.local ? `Only in the ${world().name}` : both ? 'For every world' : 'For every pal'); }
    }
    const b = document.createElement('button'), on = wears(h), slot = slotOf(h);
    b.type = 'button'; b.className = 'item' + (on ? ' on' : '');
    const owned = has(h);
    b.innerHTML = `<span class="e"></span><span class="t"></span>`;
    const eEl = b.querySelector('.e');
    const pic = h.id === 'none' || slot ? null : picture(h, key);
    if (pic) eEl.append(pic); else if (h.sw) { const sw = document.createElement('span'); sw.className = 'sw'; sw.style.background = h.fur; eEl.append(sw); } else if (h.draw) { eEl.innerHTML = '<svg aria-hidden="true"></svg>'; eEl.firstChild.innerHTML = slot && UPSIDE.includes(slot.id) ? turned(h.draw) : h.draw; } else eEl.textContent = h.e;   // plain fur colours show as a swatch
    const t = b.querySelector('.t'); t.textContent = on ? `${h.name} ✓` : h.name;
    if (!owned) { const pr = document.createElement('span'); pr.className = 'pr'; pr.textContent = `🪙${h.price}`; t.append(pr); }
    b.onpointerenter = b.onfocus = () => tryOn(pal, h, { key, slot, price: owned ? 0 : h.price, on }); b.onpointerleave = b.onblur = () => tryOn(pal);
    b.onclick = () => {
      if (!pal) return toast('Tap a pal first, then pick what it wears');
      if (portal.trying()) return toast('You are only having a look. Get this world to shop here');
      if (!owned) {
        if (save.coins < h.price) return toast(`Need 🪙${h.price - save.coins} more coins`);
        save.coins -= h.price; bagOf(h).push(keyOf(h)); toast(`You bought the ${h.name}!`);
      }
      const putOn = (at, id) => { pal.gear = { ...pal.gear, [w]: { ...pal.gear?.[w], [at]: id } }; redress(pal); api('/api/gear', { petId: pal.id, world: w, slot: at, id }).catch((e) => toast(e.message)); };
      used('shop');
      if (slot) { putOn(slot.id, h.id); persist(); renderStats(); renderShop(); return; }
      if (held) putOn(local.id, null);                                         // it puts down the one from here
      pal.el.dataset[key] = h.id; redress(pal);
      api(face ? '/api/face' : clothes ? '/api/outfit' : '/api/hat', face ? { petId: pal.id, kind: shopTab, id: h.id } : { petId: pal.id, [key]: h.id }).catch((e) => toast(e.message));
      persist(); renderStats(); renderShop();
    };
    nodes.push(b);
  }
  if (shopOwned) {                                                             // these are yours already; the rest is in the Shop
    const more = list.filter((h) => !has(h)).length, d = document.createElement('div'); d.className = 'itemhead';
    if (more) { d.append(Object.assign(document.createElement('button'), { type: 'button', className: 'chip', textContent: `🛍️ ${more} more in the Shop`, onclick: () => openShop(false) })); nodes.push(d); }
  }
  $('items').replaceChildren(...nodes); $('fitting').hidden = false;
  for (const s of $('items').querySelectorAll('.e > svg')) { const r = s.getBBox(); s.setAttribute('viewBox', `${r.x - 5} ${r.y - 5} ${r.width + 10} ${r.height + 10}`); }   // zoom in on the thing itself
}
function openShop(owned) { shopOwned = owned; $('shop').hidden = false; $('logpanel').hidden = true; renderShop(); intoPanel(() => $('items').querySelector('.item.on, .item')); }
const toggleShop = () => { if (!$('shop').hidden && !shopOwned) $('shop').hidden = true; else openShop(false); };
$('shopBtn').onclick = toggleShop; setupShopfront(toggleShop);
function giveTreat(p) {
  used('coins'); save.coins -= 5; addJoy(15); floatUp(p, '🍰', 1); floatUp(p, '❤️', 3); say(p, 'Yummy!! 🍰', 4000);
  persist(); renderStats(); wheel.refresh();
}

// ---------- log (the server keeps it, so it survives reloads) ----------
for (const [b, panel] of [['logClose', 'logpanel'], ['shopClose', 'shop']]) $(b).onclick = () => { $(panel).hidden = true; if (selected) stand(selected).focus({ preventScroll: true }); };

// ---------- unread messages ----------
// The server marks what a pal says as unread and keeps that, so it survives restarts and is the same in every tab. It is read once
// you really see it: the pal's own Log is open, scrolled to the end, and you are looking at this page. Until then the pal holds up
// a flag (in its house: a mailbox) and the Log shows a "New" line above the first message you haven't seen.
const unreadOf = (p) => p.log.filter((e) => e.unread);
const atLogEnd = () => { const b = $('entries'); return b.scrollHeight - b.scrollTop - b.clientHeight < 90; };
const watching = (p) => p === selected && !$('logpanel').hidden && !logFocus && !awayNow();
function showCount(el, n) { el.hidden = !n; el.textContent = n > 99 ? '99+' : n || ''; el.title = n ? `${n} unread message${n === 1 ? '' : 's'}` : ''; }
function renderUnread(p) {
  const n = unreadOf(p).length;
  showCount(p.wrap.querySelector('.label > .newdot'), n);
  p.el.toggleAttribute('data-flag', n > 0 && !p.busy);                          // (a working pal has its hands full)
  if (n && !p.busy && !firstHello) moment('flag', { where: () => stand(p) });
  if (p.house) { const m = p.house.querySelector('.mailbox'); m.hidden = !n; showCount(m.querySelector('.newdot'), n); }
  if (wheel.owner() === p) wheel.refresh();
  if (p === selected) renderNewBtn();
}
function renderNewBtn() {                                                      // you scrolled up and something new came in below
  const n = selected && !selected.kid && !logFocus ? unreadOf(selected).length : 0, b = $('logNew');
  b.hidden = !n || atLogEnd(); b.textContent = `↓ ${n} new message${n === 1 ? '' : 's'}`;
}
function markSeen() {
  const p = selected; if (!p || p.kid || !watching(p) || !atLogEnd()) return;
  const news = unreadOf(p); if (!news.length) return;
  for (const e of news) e.unread = false;
  renderUnread(p); api('/api/read', { petId: p.id }).catch(() => {});
}
$('entries').addEventListener('scroll', () => { markSeen(); renderNewBtn(); });
$('logNew').onclick = () => { logView.hold = false; $('entries').scrollTop = $('entries').scrollHeight; };
window.addEventListener('focus', markSeen);
document.addEventListener('visibilitychange', markSeen);
const newLine = Object.assign(document.createElement('div'), { className: 'newline', textContent: 'New' });
function placeNewLine(p) {
  const first = p && !logFocus ? p.log.find((e) => e.unread) : null;
  if (first) p.newMark = first;                                                // it stays there after reading, until you open the Log again
  const node = p && !logFocus && p.newMark ? logView.nodes[logView.entries.indexOf(p.newMark)] : null;
  if (!node) newLine.remove(); else if (newLine.nextSibling !== node) node.before(newLine);
}
// A pal's long messages start collapsed ("Read more"); what you've opened stays open.
const expanded = new WeakSet();
const LONG_MESSAGE = 700;
function entryNode(p, en) {
  const d = document.createElement('div');
  d.className = `entry ${en.kind}`;
  if (en.kind === 'mail') {                                                      // between two pals: say who, so it never looks like it came from you
    d.classList.add(en.from ? 'in' : 'out');
    d.append(Object.assign(document.createElement('b'), { textContent: en.from ? `✈️ From ${en.from}` : `✈️ To ${en.to}` }), en.text);
    return d;
  }
  if (en.kind === 'you') {                                                       // your @tags get a colour
    const all = tagList();
    if (en.group) d.append(Object.assign(document.createElement('b'), { className: 'toall', textContent: `📣 To everyone in ${en.group}` }));
    d.append(...splitTags(en.text, all.map((t) => t.name)).map((t) => {
      if (!t.name) return t.text;
      const el = Object.assign(document.createElement('span'), { className: 'tagged', textContent: t.text }), color = all.find((x) => x.name.toLowerCase() === t.name.toLowerCase())?.color;
      if (color) { el.classList.add('group'); el.style.setProperty('--g', color); }
      return el;
    }));
    return d;
  }
  if (en.kind !== 'pet') { d.textContent = en.text; return d; }
  d.classList.add('md');                                                         // a pal's message: show the Markdown formatting
  let frag = mdCache.get(en); if (!frag) { frag = renderMarkdown(en.text); mdCache.set(en, frag); }
  const body = Object.assign(document.createElement('div'), { className: 'md-body' });
  body.append(frag.cloneNode(true)); d.append(body);
  for (const pre of body.querySelectorAll('pre')) {                              // every code block gets its own copy button
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'code-copy', textContent: '📋 Copy', title: 'Copy what is inside this block' });
    b.onclick = async (e) => {
      e.stopPropagation();
      try { await navigator.clipboard.writeText(pre.querySelector('code')?.textContent ?? pre.textContent); b.textContent = '✓ Copied'; } catch { b.textContent = 'Press ⌘C'; }
      setTimeout(() => { b.textContent = '📋 Copy'; }, 1600);
    };
    pre.append(b);
  }
  const actions = Object.assign(document.createElement('div'), { className: 'entry-actions' });
  if (en.text.length > LONG_MESSAGE) {
    d.classList.toggle('collapsed', !expanded.has(en));
    const more = Object.assign(document.createElement('button'), { type: 'button', className: 'entry-btn', textContent: expanded.has(en) ? 'Show less ▴' : 'Read more ▾' });
    more.onclick = () => {
      if (expanded.has(en)) expanded.delete(en); else expanded.add(en);
      d.classList.toggle('collapsed', !expanded.has(en));
      more.textContent = expanded.has(en) ? 'Show less ▴' : 'Read more ▾';
    };
    actions.append(more);
  }
  const copy = Object.assign(document.createElement('button'), { type: 'button', className: 'entry-btn', textContent: '📋 Copy', title: 'Copy this message (as written, with its Markdown)' });
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(en.text); copy.textContent = '✓ Copied'; } catch { copy.textContent = 'Select the text and press ⌘C'; }
    setTimeout(() => { copy.textContent = '📋 Copy'; }, 1600);
  };
  actions.append(copy); d.append(actions);
  return d;
}

// Only new messages are drawn when the log grows, so text you have selected doesn't vanish while a pal works.
let logView = { id: null, entries: [], nodes: [] };
// ---------- "what is it doing right now" and the log of one helper ----------
let logFocus = null;        // {id, label, task}: show only this helper's part of the log
function openLog() {
  used('log');
  const p = selected && !selected.kid ? selected : null, closed = $('logpanel').hidden;
  if (p && closed) p.newMark = null;
  if (closed || (p && unreadOf(p).length)) logView.id = null;                  // go to the latest message, even if you had scrolled up
  $('logpanel').hidden = false; $('shop').hidden = true; logFocus = null; renderLog(); renderNow();
}
function openHelper(k) {
  if (!k.parent) return;
  select(k.parent);
  logFocus = { id: k.id, label: k.name, task: k.task || '' };
  $('logpanel').hidden = false; $('shop').hidden = true;
  renderLog(); renderNow();
}
function nowText(a) {
  if (!a) return '✅ Finished';
  if (a.kid && a.done) return '✅ Finished';
  if (a.asks?.length) return '🙋 Waiting for your OK';
  if (a.resting) return restText();
  if (!a.busy) return a.action === 'sleep' ? '💤 Napping' : '😌 Not working on anything right now';
  const t = ACTION_TEXT[a.action], secs = Math.round((Date.now() - (a.stepAt || Date.now())) / 1000);
  return `${t ? `${t} ${a.detail || ''}`.trim() : '💭 Thinking'}${secs >= 5 ? ` · ${secs}s` : ''}`;
}
let nowKey = '';
function renderNow() {
  if ($('logpanel').hidden) return;
  const p = selected && !selected.kid ? selected : null, box = $('lognow');
  box.hidden = !p;
  if (!p) return;
  const f = logFocus, subject = f ? pets.get(f.id) : p;
  const kids = f ? [] : activeKids(p);
  const key = `${p.id}|${f?.id ?? ''}|${kids.map((k) => k.id).join(',')}`;
  if (key !== nowKey) {                                                         // the buttons only change when who is working changes
    nowKey = key;
    const back = $('nowBack'); back.hidden = !f; back.textContent = `← Back to ${p.name}'s log`;
    const task = $('nowTask'); task.hidden = !f || !f.task; task.textContent = f?.task ? `Task: ${f.task.replace(/^\s*task:\s*/i, '')}` : '';
    $('nowKids').replaceChildren(...kids.map((k) => Object.assign(document.createElement('button'), { type: 'button', className: 'chip kidchip', textContent: `🐣 ${k.name}`, title: 'See only what this helper does', onclick: () => openHelper(k) })));
  }
  $('nowLine').textContent = (f ? '' : p.wfh ? '🏡 WFH: ' : 'Now: ') + nowText(subject);
}
setInterval(renderNow, 1000);
$('nowBack').onclick = () => { logFocus = null; renderLog(); renderNow(); };
function renderLog() {
  if ($('logpanel').hidden) return;
  const p = selected && !selected.kid ? selected : null, f = p ? logFocus : null;
  $('logtitle').textContent = f ? `🐣 ${f.label}` : p ? `📜 ${p.name}'s log` : '📜 Log';
  const box = $('entries'), list = p ? (f ? p.log.filter((e) => e.actor === f.id) : p.log) : [], viewId = p ? p.id + (f ? ':' + f.id : '') : null;
  const stick = !p || viewId !== logView.id || !logView.hold && box.scrollHeight - box.scrollTop - box.clientHeight < 90;   // don't yank you down while you're reading up
  const same = !!p && logView.id === viewId && logView.entries.length <= list.length && logView.entries.every((e, k) => e === list[k]);
  if (!same) {
    logView = { id: viewId, entries: [...list], nodes: list.map((en) => entryNode(p, en)) };
    box.replaceChildren(...logView.nodes);
  } else {
    for (let k = logView.entries.length; k < list.length; k++) { const n = entryNode(p, list[k]); logView.entries.push(list[k]); logView.nodes.push(n); box.append(n); }
  }
  logView.entries.forEach((en, k) => {                                           // "send now" buttons come and go as messages get read
    if (!en.qid) return;
    const node = logView.nodes[k], waiting = p.queued.find((q) => q.id === en.qid && !q.now), btn = node.querySelector(':scope > .qnow');
    node.classList.toggle('waiting', !!waiting);
    if (waiting && !btn) node.append(nowButton(p, waiting)); else if (!waiting && btn) btn.remove();
  });
  placeNewLine(p);
  if (stick) box.scrollTop = box.scrollHeight;
  markSeen(); renderNewBtn();
}
const mdCache = new WeakMap();                                                    // rendered messages, so a busy log doesn't re-parse everything
let logWide = false; try { logWide = localStorage.getItem('claudePals.logWide') === '1'; } catch {}
function applyLogWide() { $('logpanel').classList.toggle('wide', logWide); $('logWide').textContent = logWide ? '⤡ Narrower' : '⤢ Wider'; }
$('logWide').onclick = () => { logWide = !logWide; try { localStorage.setItem('claudePals.logWide', logWide ? '1' : '0'); } catch {} applyLogWide(); };
applyLogWide();

// ---------- events from the server ----------
const owner = (ev) => pets.get(ev.petId);
const actorOf = (ev) => pets.get(ev.actor) || owner(ev);
let firstHello = true;

// ---------- /btw heads ----------
// A quick side question: a second little head pops up beside the pal and answers in its own bubble.
function headOf(p, action = 'idle') {                                          // its portrait for a round frame, with its own hat and face
  const pet = Object.assign(document.createElement('div'), { className: 'pet' });
  Object.assign(pet.dataset, { action, mood: 'ok', species: p.look.species, hat: p.el.dataset.hat || 'none', outfit: p.el.dataset.outfit });
  for (const k of FACE_KINDS) if (p.el.dataset[k]) pet.dataset[k] = p.el.dataset[k];
  paint(pet, p.look, { gear: p.gear, round: true });
  return pet;
}
const btwHeads = new Map();   // `${petId}:${id}` -> { el, pet, bubble, timer, leave }
// They stand on its left. The first pal of a full row has nothing there (the yard ends), so then on its right.
function placeHeads(box) {
  const wrap = box.closest('.pet-wrap'), room = parseFloat(wrap?.style.getPropertyValue('--room')) || 0;
  if (!wrap) return;
  box.classList.toggle('right', wrap.offsetLeft - room < 126);
  // on a low screen they stand lower, so the bubble above the first one stays in sight
  const yard = $('yard'), at = yard.getBoundingClientRect(), z = at.width / yard.offsetWidth || 1, bubble = box.querySelector('.btwbubble');
  const head = innerWidth <= 640 || innerHeight <= 520 ? 0 : document.querySelector('.hud').getBoundingClientRect().bottom;   // (on a phone the header is only a small logo)
  const high = wrap.offsetTop + 30 - (bubble ? bubble.offsetHeight + 10 : 0), top = Math.max(0, (head - at.top) / z) + 8;
  box.style.setProperty('--down', `${Math.max(0, Math.round(top - high))}px`);
}
const headsAgain = () => { for (const box of document.querySelectorAll('.btws')) placeHeads(box); };
new ResizeObserver(headsAgain).observe($('yard')); $('yard').addEventListener('transitionend', (e) => { if (e.target === $('yard')) headsAgain(); });   // (on a phone the yard moves up for the Shop)
function btwHead(p, id, q) {
  const key = `${p.id}:${id}`;
  if (btwHeads.has(key)) return btwHeads.get(key);
  let box = p.wrap.querySelector('.btws');
  if (!box) { box = document.createElement('div'); box.className = 'btws'; p.wrap.append(box); }
  const el = document.createElement('div');
  el.className = 'btw';
  el.innerHTML = `<div class="btwbubble"><span></span></div><span class="btwtag">btw</span>`;
  const pet = headOf(p, 'think'); el.querySelector('.btwtag').before(pet);
  const bubble = el.querySelector('.btwbubble'), words = bubble.firstChild;
  words.textContent = '💭 …'; bubble.classList.add('show');
  el.title = `${q ? `Side question: ${q}\n` : ''}Click to see it in the Log`;
  const h = { el, pet, bubble, words, key, q, timer: 0, leave: 0, pal: p };
  let dots = 0; h.timer = setInterval(() => { words.textContent = '💭 ' + '.'.repeat(1 + (dots++ % 3)); }, 450);
  // the bubble or the head: the log opens at this question, and once it is answered the head is done
  el.addEventListener('click', (e) => { e.stopPropagation(); showBtwInLog(p, h); if (h.text) btwLeave(h); });
  box.append(el); btwHeads.set(key, h); placeHeads(box);
  return h;
}
// Open the pal's log at the side question's answer, or at the question while the answer is still coming.
function showBtwInLog(p, h) {
  select(p); logFocus = null;
  $('logpanel').hidden = false; $('shop').hidden = true;
  const answer = h.text && p.log.findLast((e) => (e.kind === 'pet' || e.kind === 'err') && (e.text === h.text || e.text === `💭 (btw) ${h.text}`));
  const en = answer || p.log.findLast((e) => e.kind === 'you' && (h.q ? e.text === `/btw ${h.q}` : e.text.startsWith('/btw ')));
  if (en) { expanded.add(en); logView.id = null; }            // a long answer opens in full, and the list is rebuilt for that
  renderLog(); renderNow();
  h.follow = !h.text;                                         // the answer is shown when it comes
  const node = en && logView.nodes[logView.entries.indexOf(en)];
  if (!node) return;
  logView.hold = true;                                        // a working pal keeps writing: stay here, don't follow it down
  node.scrollIntoView({ block: node.offsetHeight > $('entries').clientHeight * .8 ? 'start' : 'center' });
  node.classList.remove('hit'); void node.offsetWidth; node.classList.add('hit');
}
for (const e of ['wheel', 'touchmove', 'pointerdown', 'keydown']) $('entries').addEventListener(e, () => { logView.hold = false; }, { passive: true });   // (you scroll yourself again)
function btwLeave(h) {
  clearInterval(h.timer); clearTimeout(h.leave);
  btwHeads.delete(h.key);
  h.el.classList.add('leaving'); setTimeout(() => h.el.remove(), 400);
}

// ---------- waiting ----------
// A step that takes a while (a long command, a web call, a helper that is still working) shouldn't look like the pal
// is busy typing or doing nothing at all. After a few seconds it waits visibly: crossed arms, tapping foot, a clock.
const WAIT_MS = 8000;
const activeKids = (p) => [...pets.values()].filter((q) => q.parent === p && !q.done);
function trackTool(a, id, detail) {
  untrackTool(a, id);
  a.pending = a.pending || new Map();
  const arm = (ms) => setTimeout(() => {
    if (!a.pending?.has(id)) return;
    if (!a.busy) return;
    if (a.asks.length) { a.pending.get(id).timer = arm(4000); return; }   // waiting on YOU is a different pose
    if (a.pending.size && [...a.pending.keys()].at(-1) === id) setAction(a, 'wait', detail || '');
  }, ms);
  a.pending.set(id, { timer: arm(WAIT_MS) });
}
function untrackTool(a, id) { const t = a.pending?.get(id); if (t) { clearTimeout(t.timer); a.pending.delete(id); } }
// Called whenever a step or a helper finishes: waiting on helpers when nothing else is going on, otherwise back to thinking.
function settleWait(a) {
  if (a.kid || !a.busy || a.asks.length) return;
  const kids = activeKids(a);
  if (kids.length && !a.pending?.size) setAction(a, 'wait', kids.length > 1 ? `${kids.length} helpers` : kids[0].name);
  else if (a.action === 'wait' && !a.pending?.size) setAction(a, 'think');
}

function restoreKid(p, k) {
  const kid = pets.get(k.id) || makePet(k.id, k.label, { kid: true, parent: p, palette: pets.size + 1 });
  kid.task = k.task || ''; kid.busy = true; setAction(kid, k.last?.action || 'think', k.last?.detail || '');
}

const handlers = {
  // Sent on every (re)connect: rebuild the yard from what the server remembers.
  hello(ev) {
    groups = ev.groups || [];
    if (ev.look) showLook(ev.look);
    showLimits(ev.limits); setPlace(ev.place); placeWeather(ev.place); news.update(ev.news, { hello: true }); news.blocked(ev.blocked);
    phoneCard.update(ev); claudeLine(ev.claude); if (ev.claude) meetup(ev.claude);
    serverMode = ev.mode; serverDesktop = !!ev.desktop || AWAY; alertsPref = ev.alerts !== false; renderNotifyBtn();
    if (ev.build && BUILD && ev.build !== BUILD) outdated();
    $('cwd').placeholder = `${ev.cwd.replace(/^\/Users\/[^/]+/, '~')} (default)`; setFolders(ev.folders);
    if (ev.mode === 'readonly') $('prompt').title = 'Read-only mode: pals can look around but not change anything.';
    if (ev.save) { save = { ...defaults, ...ev.save }; try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} }
    else persist(); // the server has no save yet: upload what this browser has

    manager.update(ev.manager); manager.tell(ev.report, ev.todos);
    const ids = new Set(ev.pets.map((p) => p.id));
    for (const p of [...pets.values()]) if (!p.kid && !ids.has(p.id)) removePet(p);
    const now = Date.now();
    for (const sp of ev.pets) {
      const isNew = !pets.has(sp.id);
      const p = makePet(sp.id, sp.name, { cwd: sp.cwd, palette: sp.palette, pick: false, hat: sp.hat, outfit: sp.outfit, gear: sp.gear });
      p.el.dataset.hat = HAT_IDS.includes(sp.hat) ? sp.hat : 'none';
      p.el.dataset.outfit = OUTFIT_IDS.includes(sp.outfit) ? sp.outfit : 'dress';
      p.gear = sp.gear || {}; applyFace(p, sp); redress(p); showRole(p, sp.role); showMemory(p, sp); p.special = sp.special; p.group = sp.group || '';
      p.resting = sp.resting || 0; p.info = sp.info; p.cwd = sp.cwd; p.log = sp.log; p.busy = sp.busy; p.lastActive = sp.lastActive;
      const home = isNew ? atHome.has(sp.id) : p.homed;
      if (sp.busy) {
        if (home) { p.wfh = true; if (!p.homed) moveIn(p); }                      // (it got to work while we weren't connected, or before a reload)
        setAction(p, sp.last?.action || 'think', sp.last?.detail || '');
        const live = new Set(sp.kids.map((k) => k.id));
        for (const k of [...pets.values()].filter((q) => q.parent === p && !live.has(q.id))) { k.wrap.remove(); pets.delete(k.id); }
        for (const k of sp.kids) restoreKid(p, k);
      } else if (isNew && home) { p.sleepSince = now - HOME_AFTER; setAction(p, 'sleep');
      } else if (isNew) {
        if (now - sp.lastActive > 10 * 60_000) p.sleepSince = sp.lastActive + 10 * 60_000;   // (it fell asleep back then)
        setAction(p, now - sp.lastActive > 10 * 60_000 ? 'sleep' : 'idle');
      } else if (['think', 'read', 'search', 'edit', 'run', 'web', 'vacation'].includes(p.action)) setAction(p, 'idle');
      p.queued = sp.queued || []; showStatus(p);
      if (sp.busy) {
        for (const t of p.pending?.keys() || []) untrackTool(p, t);
        const own = (sp.pending || []).filter((t) => t.actor === sp.id);
        const slow = own.find((t) => Date.now() - t.at > WAIT_MS);
        for (const t of own) if (t !== slow) trackTool(p, t.id, t.detail);
        if (slow) setAction(p, 'wait', slow.detail || '');
        else settleWait(p);
        if (sp.away) leaveForVacation(p);
      }
      p.asks = sp.asks || []; renderAsk(p);
      renderUnread(p);
      p.locks = sp.locks || []; renderLocks(p);                                   // questions still waiting for you
      if (p.asks.length) { p.preAsk = p.preAsk || { action: 'think', text: '💭 Thinking' }; setAction(p, 'ask'); }
      else if (p.action === 'ask') setAction(p, p.busy ? 'think' : 'idle');
    }
    for (const k of [...drafts.keys()]) if (k !== 'new' && !pets.has(k) && !groups.some((g) => k === `group:${g.id}`)) clearDraft(k);
    arrangeGroups();
    if (firstHello) {
      firstHello = false;
      let saved = null; try { saved = localStorage.getItem(SEL_KEY); } catch {}
      const pick = pets.get(saved) || [...pets.values()].filter((q) => !q.kid).sort((a, b) => b.lastActive - a.lastActive)[0];
      if (pick) { select(pick); setMode('continue'); if (!pick.busy) say(pick, 'Welcome back! 💕', 5000); }
    } else if (selected) select(pets.get(selected.id) || null);
    renderStats(); renderEmpty(); portal.update(ev); if (!ev.worlds?.length) portal.starter();
    guide.start({ isNew: !ev.pets.length && !save.tasks, tried: () => triedBefore(ev) }); if (AWAY) used('phone');
  },
  skillLocked(ev) { const p = owner(ev); if (!p || p.locks.some((l) => l.id === ev.id)) return; p.locks.push({ id: ev.id, skill: ev.skill, args: ev.args }); renderLocks(p); },
  lockGone(ev) { const p = owner(ev); if (p) dropLock(p, ev.id); },
  created(ev) { makePet(ev.petId, ev.name, { cwd: ev.cwd, palette: ev.palette, outfit: ev.outfit }).special = ev.special; },
  btwStart(ev) { const p = owner(ev); if (p) btwHead(p, ev.id, ev.q); },
  btwDone(ev) {
    const p = owner(ev); if (!p) return;
    const h = btwHead(p, ev.id, '');
    clearInterval(h.timer);
    const plain = plainMarkdown(ev.text);
    h.text = ev.text;
    h.words.textContent = clip(plain, 150) + (plain.length > 150 ? ' 📜' : '');   // 📜 = click for the whole answer in the Log
    placeHeads(h.el.parentNode);
    h.bubble.classList.toggle('err', !ev.ok);
    h.bubble.classList.add('show');
    h.pet.dataset.action = ev.ok ? 'idle' : 'oops';
    h.el.querySelector('.btwtag').textContent = ev.ok ? 'btw' : 'btw ✗';
    clearTimeout(h.leave);
    h.leave = setTimeout(() => btwLeave(h), Math.min(70_000, 20_000 + plain.length * 70));
    if (h.follow && logView.hold && p === selected && !$('logpanel').hidden) { showBtwInLog(p, h); btwLeave(h); }
  },
  outfit(ev) { const p = pets.get(ev.petId); if (p && OUTFIT_IDS.includes(ev.outfit)) { p.el.dataset.outfit = ev.outfit; redress(p); if (!$('shop').hidden) renderShop(); } },
  role(ev) { const p = pets.get(ev.petId); if (p && ev.role !== p.role) showRole(p, ev.role); },
  face(ev) { const p = pets.get(ev.petId); if (p) { applyFace(p, ev); redress(p); if (!$('shop').hidden) renderShop(); } },
  hat(ev) { const p = pets.get(ev.petId); if (p && HAT_IDS.includes(ev.hat)) { p.el.dataset.hat = ev.hat; redress(p); if (!$('shop').hidden) renderShop(); } },
  gear(ev) { const p = pets.get(ev.petId); if (p) { p.gear = ev.gear; redress(p); if (!$('shop').hidden) renderShop(); } },
  worlds(ev) {
    if (ev.coins !== null) { save.coins = ev.coins; try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} renderStats(); if (!$('shop').hidden) renderShop(); }
    if (portal.update(ev) === ev.got) settle();
    if (ev.worlds?.length > 1) used('worlds');
    portal.welcome(ev.got);
  },
  themeGot(ev) {
    save.coins = ev.coins; try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} renderStats();
    used('themes'); settle(); portal.gotTheme(themesHere().find((t) => t.id === ev.id)?.name || 'The theme');
  },
  theme(ev) { showLook(ev); if (!$('shop').hidden && shopTab === 'themes') renderShop(); },
  blocked(ev) { if (!AWAY) news.blocked(ev.why); },                             // (from outside you can't update at all: see hello)
  limits(ev) { showLimits(ev.limits); },
  resting(ev) {                                                                // it waits for the reset of your usage limit, with n things to do (0: not any more)
    const p = owner(ev); if (!p) return;
    p.resting = ev.n;
    if (ev.n && p.busy) { p.busy = false; setAction(p, 'idle'); say(p, `😴 I start on this after ${whenText(limits?.paused?.until)}`, 6000); }
    showStatus(p);
  },
  phones(ev) { phoneCard.update(ev, true); },
  claude(ev) { claudeLine(ev.claude); meetup(ev.claude); },
  save(ev) {                                                                   // your other page earned or spent something
    if (ev.page === PAGE) return;
    clearTimeout(saveTimer); save = { ...defaults, ...ev.save }; try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
    renderStats(); wheel.refresh(); if (!$('shop').hidden) renderShop(); guide.refresh();
  },
  news(ev) { news.update(ev.news, { error: ev.error }); },
  folders(ev) { setFolders(ev.folders); },
  groups(ev) {
    groups = ev.groups || [];
    for (const [id, g] of Object.entries(ev.pets || {})) { const p = pets.get(id); if (p) p.group = g; }
    arrangeGroups(); layoutFramesSoon(); renderGroupMenu(); renderDock();
    for (const p of pets.values()) if (!p.kid && !p.busy && ['idle', 'cheer'].includes(p.action)) showStatus(p);   // (whom it waits for)
  },
  group(ev) { const p = pets.get(ev.petId); if (p) { p.group = ev.group || ''; arrangeGroups(); renderGroupMenu(); renderDock(); } },
  info(ev) { const p = owner(ev); if (p) p.info = ev.info; },                   // (the dock is redrawn after every event, and the card with it)
  memory(ev) { const p = owner(ev); if (p) showMemory(p, ev); },
  vacation(ev) { const p = owner(ev); if (p) leaveForVacation(p); },
  back(ev) { const p = owner(ev); if (!p) return; p.vacEl.hidden = !p.tired; if (ev.ok) glow(p); if (p.action === 'vacation') setAction(p, 'think'); },
  retired(ev) { const p = owner(ev); if (p) removePet(p); },
  log(ev) {
    const p = owner(ev); if (!p) return;
    if (ev.entry.unread && watching(p) && atLogEnd()) { ev.entry.unread = false; api('/api/read', { petId: p.id }).catch(() => {}); }   // you are reading along
    if (ev.entry.kind === 'you' && !unreadOf(p).length) p.newMark = null;      // you answered: nothing is new any more
    p.log.push(ev.entry); if (p.log.length > 200) p.log.shift();
    if (p === selected) renderLog();
    renderUnread(p);
  },
  read(ev) { const p = owner(ev); if (!p) return; for (const e of p.log) e.unread = false; renderUnread(p); },   // (seen, maybe in another tab)
  init() {},
  ask(ev) {
    const p = owner(ev); if (!p) return;
    if (!p.asks.length) p.preAsk = { action: p.action, text: p.status.textContent };
    p.asks.push(ev.ask); setAction(p, 'ask'); renderAsk(p);
    if (ev.ask.kind === 'question') notify(`🙋 ${p.name} has a question for you`, clip(ev.ask.questions[0]?.question || 'Take a look!', 140), { tag: `ask-${ev.ask.id}`, sticky: true, pal: p, key: ev.ask.id });
    else notify(`🙋 ${p.name} needs your OK`, `Wants to ${ev.ask.title}`, { tag: `ask-${ev.ask.id}`, sticky: true, pal: p, key: ev.ask.id });
  },
  queued(ev) { const p = owner(ev); if (p) { p.queued.push(ev.item); renderQueued(); renderLog(); } },
  queuedNow(ev) { const p = owner(ev); const q = p?.queued.find((x) => x.id === ev.id); if (q) { q.now = true; renderQueued(); renderLog(); } },
  delivered(ev) { const p = owner(ev); if (p) { p.queued = p.queued.filter((q) => q.id !== ev.id); renderQueued(); renderLog(); } },
  asked(ev) { const p = owner(ev); if (p) dropAsk(p, ev.askId); },
  act(ev) {
    const a = actorOf(ev); if (!a) return;
    if (ev.id) trackTool(a, ev.id, ev.detail);
    if (a.asks.length) { a.preAsk = { action: ev.action, text: `${ACTION_TEXT[ev.action] || ''} ${clip(ev.detail || '', 28)}`.trim() }; return; } // keep the hand up
    setAction(a, ev.action, ev.detail);
  },
  manager(ev) { manager.update(ev.search); },
  report(ev) { manager.tell(ev.report, ev.todos); },
  hired(ev) { const p = owner(ev); if (p) setTimeout(() => sendMail({ el: $('manager') }, { el: p.el, pet: p.el }), 350 + (ev.nth || 0) * 300); },
  start(ev) {                                                                  // it got to work without you: another pal wrote, or a message was waiting
    const p = owner(ev); if (!p) return;
    p.busy = true; p.wfh = !!p.homed; setAction(p, 'think', '');
  },
  mail(ev) { const a = owner(ev), b = pets.get(ev.to); const end = (p) => (p.homed && p.house ? { el: p.house } : { el: p.el, pet: p.el }); if (a && b) { sendMail(end(a), end(b)); used('talk'); } },
  say(ev) {
    const a = actorOf(ev); if (!a) return;
    if (!a.kid) say(a, ev.text);
  },
  spawn(ev) {
    const p = owner(ev); if (!p) return;
    const k = makePet(ev.child, ev.label, { kid: true, parent: p, palette: pets.size + 1 });
    k.task = ev.task || ''; k.busy = true; setAction(k, 'think', ''); floatUp(p, '🐣', 1);
    settleWait(p);
  },
  toolDone(ev) { const a = actorOf(ev); if (a) { untrackTool(a, ev.id); settleWait(a); } },
  childDone(ev) {
    const k = pets.get(ev.child); if (!k) return;
    k.done = true; setAction(k, 'cheer'); if (k.parent) settleWait(k.parent);
    setTimeout(() => { k.wrap.classList.add('leaving'); setTimeout(() => { k.wrap.remove(); pets.delete(k.id); }, 500); }, 1400);
  },
  oops(ev) {
    const a = actorOf(ev); if (!a) return;
    const back = a.action, backText = a.status.textContent;
    setAction(a, 'oops'); addJoy(-2); renderStats();
    a.oopsTimer = setTimeout(() => { if (a.action === 'oops') { a.action = back; a.el.dataset.action = back; a.status.textContent = backText; } }, 1300);
  },
  done(ev) {
    const p = owner(ev); if (!p) return;
    p.busy = false; p.lastActive = Date.now(); p.asks = []; renderAsk(p); p.queued = [];
    if (p.locks.length) renderLocks(p);                                       // the Run buttons wake up now
    for (const t of [...(p.pending?.keys() || [])]) untrackTool(p, t);
    if (!ev.trip && !ev.quiet && !(ev.status && ev.ok) && (ev.ok || !ev.stopped)) {                                                // waiting on you now (a result, a question, or a problem)
      const t = (ev.text || '').replace(/\s+/g, ' ').trim();
      const asking = ev.ok && /\?["')\]]*$/.test(t);
      notify(ev.ok ? (asking ? `❓ ${p.name} has a question` : `✅ ${p.name} is done`) : `⚠️ ${p.name} ran into a problem`,
        clip(asking ? t.slice(-160) : t, 140) || 'Take a look!', { tag: `done-${p.id}`, pal: p });
    }
    for (const k of [...pets.values()].filter((q) => q.parent === p)) { k.wrap.remove(); pets.delete(k.id); }
    if (ev.trip) {                                                             // back from a vacation: that is not a task, so no coins
      notify(ev.ok ? `🌴 ${p.name} is back from vacation` : `⚠️ ${p.name} could not go on vacation`, ev.text || 'All refreshed and ready for more!', { tag: `done-${p.id}`, pal: p });
      if (ev.ok) { addJoy(10); persist(); }
      setAction(p, ev.ok ? 'fresh' : 'oops');
      say(p, ev.ok ? world().words.back : `Oh no, my vacation did not work out: ${ev.text}`, 12_000);
    } else if (ev.ok && ev.status) { setAction(p, 'idle'); say(p, ev.text || '🗂️', 8000);   // it only told its group how it is going
    } else if (ev.ok) {
      addXp(ev.reward.xp, ev.reward.coins); addJoy(10); save.tasks++; persist();
      setAction(p, 'cheer'); floatUp(p, '⭐', 3); floatUp(p, '🪙', 2);
      let text = ev.text || 'All done!';
      if (ev.denials?.length && serverMode === 'readonly') text += `\n\n(I'm in read-only mode, so I couldn't use: ${ev.denials.join(', ')}. Remove PET_MODE=readonly from ~/.claude-pals/config to let me ask you.)`;
      say(p, text, 20_000);
    } else if (ev.resting) {
      setAction(p, 'idle'); say(p, `😴 Time for a rest! I carry on after ${whenText(limits?.paused?.until)}`, 8000);
    } else if (ev.stopped) {
      setAction(p, 'idle'); say(p, 'Okay, stopping!', 4000);
    } else {
      addJoy(-8); persist(); setAction(p, 'oops');
      say(p, `Oh no… ${ev.text || 'Something went wrong.'}`, 20_000);
    }
    renderStats(); renderDock();
    setTimeout(() => { if (!p.busy && ['cheer', 'oops', 'fresh'].includes(p.action)) setAction(p, 'idle'); }, ev.trip ? 7000 : 3600);
  },
};

const phoneCard = setupPhoneCard({ api, toast, onAdded: (p) => { used('phone'); toast(`🎉 ${p.name} is in!`); if (selected && !selected.kid) floatUp(selected, '📱', 3); } });
let es = null, lastMsg = 0, sawHb = false, retry = null;                       // sawHb: an older server only sends silent heartbeats, so then there is nothing to watch
const offline = setupOffline(() => open());
let refused = '';                                                              // why the code in the link didn't work: only matters when this phone isn't in already
const pairing = setupPairing({ api, onPaired: () => { known = true; toast('🎉 You are in! Say hi to your pals'); open(); }, onRefused: (why) => { refused = why; known = true; open(); } });
function open() {
  es?.close(); clearTimeout(retry); retry = null; lastMsg = Date.now(); live = false;
  if (!known) return;
  const mine = es = new EventSource(AWAY ? '/events' : `/events?t=${encodeURIComponent(TOKEN)}`);
  mine.onmessage = (m) => { lastMsg = Date.now(); live = true; offline(false); try { const ev = JSON.parse(m.data); if (ev.type === 'hb') sawHb = true; handlers[ev.type]?.(ev); renderDock(); manager.groups(); } catch (e) { console.error(e); } };
  // (2: it won't try again by itself. And a stream that was fine a moment ago may have ended because this phone was removed: ask at once)
  mine.onerror = () => { const was = live; live = false; if (mine === es) { offline(true); if (was || mine.readyState === 2) whyClosed(); } };
}
// The server said no, or Tailscale says there is no server: find out which, and either ask for a code or keep trying.
async function whyClosed() {
  const status = await api('/api/presence', { focused: false }).then(() => 200, (e) => e.status);
  if (status === 401) {
    known = false; offline(false);
    if (AWAY) pairing.ask(refused); else toast('Open the link printed in your terminal (it has the token).');
  } else retry ??= setTimeout(open, status === 200 ? 500 : 4000);
}
function connect() {
  if (AWAY && pairing.fromLink()) known = false;                               // (paired in a moment, then it opens by itself)
  else if (!known) toast('Open the link printed in your terminal (it has the token).');
  open();
  // The server sends a heartbeat every 15s. A stream can die without an error (laptop or phone sleep, network switch), and then
  // nothing the server does (pals sent home, messages) reaches the page. Silence for 45s → reconnect; the new hello re-syncs everything.
  // Coming back to the page is a good moment to be less patient.
  const revive = (patience = 45_000) => { if (retry || (sawHb && Date.now() - lastMsg > patience)) open(); };
  setInterval(() => { if (!retry) revive(); }, 10_000);
  const back = () => { if (!document.hidden) revive(17_000); };
  document.addEventListener('visibilitychange', back); window.addEventListener('focus', back);
  window.addEventListener('pageshow', (e) => { if (e.persisted) open(); });
  window.addEventListener('online', open);
}

// slow happiness decay + random idle hops: tiny tamagotchi life
setInterval(() => { addJoy(-1); renderStats(); persist(); }, 120_000);
setInterval(() => {
  const idle = [...pets.values()].filter((p) => !p.kid && p.action === 'idle');
  if (idle.length) hop(idle[Math.floor(Math.random() * idle.length)], 14);
}, 7000);

// Tell the server whether you're looking at this page, so desktop pings only fire when you're not.
function reportPresence() { if (known && live) api('/api/presence', { focused: !document.hidden && document.hasFocus() }).catch(() => {}); }
for (const ev of ['focus', 'blur']) window.addEventListener(ev, reportPresence);
document.addEventListener('visibilitychange', reportPresence);
setInterval(reportPresence, 10_000);

renderStats(); renderDock(); renderEmpty(); renderNotifyBtn(); connect(); reportPresence();
