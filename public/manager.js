// The manager: a pointing hand in the bottom left corner. Give it a job, it looks into it, and up to three pals apply: you hire one. Or a squad does, for a job with big separate parts: you hire them all at once.
// It also tells you about the day (/summarize): short, in plain words, and what needs you first.
// You can also write down your standards, by subject (dev, qa…), which it works into the pals they are about.
import { LOOKS } from './pet.js';
import { paint } from './worlds.js';
import { money, PRICE, EFFORTS } from './info.js';
import { small } from './settings.js';
import { reportView, onList, loose } from './report.js';
import { party } from './portal.js';
import { groupView, liveLine } from './group.js';
import { flowList } from './flow.js';

const EXAMPLES = {
  everyone: `For every pal, whatever its job. For example:
Name the tools the job needs: not just "you're a senior developer", but "a senior developer expert in …".
Check your work before saying it is done.`,
  dev: `For example:
You're a senior developer expert in … (name the tools this job needs).
Check sources against the standards from …`,
  qa: `For example:
Follow the methodologies in …`,
};
const STD_KEY = 'claudePals.standards';
const subjectName = (n) => n.replace(/[<>"]/g, '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 24).trim();

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const btn = (className, textContent, onclick, more = {}) => el('button', { type: 'button', className, textContent, onclick, ...more });
const select = (label, values, value) => el('label', { className: 'mg-field' }, label, el('select', {}, ...values.map((v) => el('option', { value: v, textContent: cap(v), selected: v === value }))));

function face(c, i) {
  const look = LOOKS[c.palette % LOOKS.length], pet = el('div', { className: 'pet' });
  Object.assign(pet.dataset, { action: i ? 'idle' : 'cheer', mood: 'ok', hat: 'none', outfit: look.boy ? 'tee' : 'dress', species: look.species });
  paint(pet, look);
  return pet;
}

const head1 = (c) => { const look = LOOKS[c.palette % LOOKS.length], pet = el('div', { className: 'pet' }), n = el('div', { className: 'gr-face', ariaHidden: 'true' }, pet); Object.assign(pet.dataset, { action: 'idle', mood: 'ok', hat: 'none', outfit: look.boy ? 'tee' : 'dress', species: look.species }); paint(pet, look, { head: true, round: true }); return n; };   // only its face

export function setupManager({ api, toast, used, folder, folders, hired, fan, groups, crew, pal, cheer }) {
  const hand = document.getElementById('manager'), panel = document.getElementById('managerPanel');
  let search = null, report = null, unseen = false, draft = { task: '', folder: null }, todos = [], view = 'hire', opener = hand;
  // standards: what the server has for each subject (null until loaded), and what you typed but haven't saved.
  // Those drafts are kept in the browser, so a reconnect or reload can't lose them.
  const std = { saved: null, drafts: new Map(), subject: 'everyone', max: 0, most: 0, error: '', saving: false, sure: '', sync() {} };
  try { std.drafts = new Map(JSON.parse(localStorage.getItem(STD_KEY) || '[]')); } catch {}
  const keep = (name, text) => {
    if (text === null) std.drafts.delete(name); else std.drafts.set(name, text);
    try { if (std.drafts.size) localStorage.setItem(STD_KEY, JSON.stringify([...std.drafts])); else localStorage.removeItem(STD_KEY); } catch {}
  };
  const subjects = () => [...new Set(['everyone', ...(std.saved?.keys() ?? []), ...std.drafts.keys()])];
  const badge = el('span', { className: 'mg-badge', hidden: true }); hand.append(badge);   // (the world draws the hand)
  // Your list in the summary (report.js draws it): notes you are writing and what you picked to hand over, on this page only
  const my = { drafts: new Map(), picked: new Set(), fresh: new Set(), from: undefined, old: false };
  // How a group is doing (group.js draws it): which group, and the answers you are writing
  const team = { id: null, drafts: new Map() };
  // The plan of a squad: what you changed in it, and what you are looking at. Kept here, so drawing it again loses nothing
  let plan = { id: null }, opening = null;
  const fresh = () => ({ id: search.id, edits: {}, oks: {}, answer: '', own: null, wish: null, text: null, see: '', top: 0 });
  const attempt = async (b, work) => { b.disabled = true; try { await work(); } catch (e) { toast(e.message); b.disabled = false; } };
  const mark = (inMenu = false) => hand.setAttribute('aria-expanded', String(inMenu || !panel.hidden));
  const show = (open, what = 'hire') => {
    view = what; panel.hidden = !open; mark();
    if (!open) return;
    if (view === 'report') { unseen = report?.phase === 'busy'; used('day'); }
    if (view === 'group') used('crew');
    draw(); [...panel.querySelectorAll('textarea, button')].filter((n) => n.offsetParent).sort((a, b) => (b.tagName === 'TEXTAREA') - (a.tagName === 'TEXTAREA'))[0]?.focus();
    if (view === 'standards') load();
  };

  function received(r) {                                                       // what the server has now
    Object.assign(std, { saved: new Map(r.subjects.map((s) => [s.name, s.text])), max: r.max, most: r.maxSubjects, error: '' });
    for (const [name, text] of std.drafts) if (std.saved.get(name) === text) keep(name, null);
    if (!subjects().includes(std.subject)) std.subject = 'everyone';
  }
  async function load() {
    try { received(await api('/api/manager/standards', {})); }
    catch (e) { std.error = `Could not load your standards: ${e.message}. Close this and open it again to retry.`; }
    std.sync();
  }
  async function change(body, done) {                                          // saves or removes one subject
    std.saving = true; std.sync();
    try {
      const r = await api('/api/manager/standards', body);
      done(); received(r);
    } catch (e) { toast(e.message); }
    std.saving = false; std.sync();
  }
  function save() {
    const name = std.subject, sent = std.drafts.get(name);
    if (sent === undefined || std.saving || !std.max || sent.length > std.max) return;
    change({ subject: name, text: sent }, () => {
      if (std.drafts.get(name) === sent) keep(name, null);                     // (you may have typed on while it saved)
      if (sent.trim()) used('standards');
      toast(sent.trim() ? '📏 Saved. New searches follow your standards.' : `🧹 Saved. Nothing is added for ${name}.`);
    });
  }
  function standardsView() {
    const tabs = el('div', { className: 'mg-subjects' }), about = el('small');
    const name = el('input', { type: 'text', maxLength: 24, placeholder: 'New subject, like dev or qa', ariaLabel: 'New subject' });
    const box = el('textarea', { className: 'mg-standards', rows: 9 });
    const error = el('p', { className: 'mg-error' }), count = el('small'), state = el('small', { role: 'status' });
    const open = (subject) => { Object.assign(std, { subject, sure: '' }); std.sync(); box.focus(); };
    const add = () => {
      const n = subjectName(name.value);
      if (!n) return name.focus();
      if (!subjects().includes(n)) {
        if (std.most && subjects().length > std.most) return toast(`That is plenty of subjects (${std.most} at most).`);
        keep(n, '');
      }
      name.value = ''; open(n);
    };
    const keepIt = btn('go', '💾 Save', () => { box.focus(); save(); });
    const undo = btn('chip', '↩︎ Undo changes', () => { keep(std.subject, null); open(std.subject); });
    const drop = btn('chip', '', () => {                                       // two clicks, so a subject is never lost by accident
      const n = std.subject, gone = () => { keep(n, null); std.sure = ''; std.subject = 'everyone'; };
      if (std.sure !== n) { std.sure = n; return std.sync(); }
      box.focus();
      if (std.saved?.has(n)) change({ subject: n, remove: true }, gone); else { gone(); std.sync(); }
    });
    std.sync = () => {
      const n = std.subject, changed = std.drafts.has(n), loaded = std.saved !== null, text = std.drafts.get(n) ?? std.saved?.get(n) ?? '';
      tabs.replaceChildren(...subjects().map((s) => btn(s === n ? 'chip on' : 'chip', `${s === 'everyone' ? '👥 ' : ''}${s}${std.drafts.has(s) ? ' •' : ''}`, () => open(s), { ariaPressed: String(s === n) })));
      about.textContent = n === 'everyone' ? 'Every pal gets these.' : `Only for pals hired to do ${n} work.`;
      if (box.value !== text) box.value = text;
      box.placeholder = EXAMPLES[n] ?? `What do you expect from a ${n} pal?`; box.ariaLabel = `Standards for ${n}`;
      box.readOnly = !changed && !loaded;                                       // (not before we know what is saved)
      if (std.max) box.maxLength = std.max;
      error.hidden = !std.error; error.textContent = std.error;
      count.textContent = std.max ? `${box.value.length.toLocaleString('en')} / ${std.max.toLocaleString('en')} characters` : '';
      state.textContent = changed ? '✏️ Not saved yet' : !loaded ? '⏳ Loading…' : text ? '✅ Saved. New searches follow this.' : 'Empty: nothing is added.';
      keepIt.disabled = !changed || std.saving || !std.max || box.value.length > std.max;
      undo.hidden = !changed || (n !== 'everyone' && !std.saved?.has(n));
      drop.hidden = n === 'everyone'; drop.disabled = std.saving || !loaded;
      drop.textContent = std.sure === n ? `Sure? Delete ${n}` : '🗑️ Delete subject'; drop.classList.toggle('danger', std.sure === n);
    };
    box.oninput = () => { std.sure = ''; keep(std.subject, box.value === std.saved?.get(std.subject) ? null : box.value); std.sync(); };
    box.onkeydown = (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } };
    name.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); add(); } };
    std.sync();
    return [el('p', { textContent: 'How should the pals I bring you behave? Pick a subject. I read these before every search and work them into the pals they are about.' }), error,
      tabs, el('div', { className: 'mg-add' }, name, btn('chip', '➕ Add', add)), about, box,
      el('div', { className: 'mg-foot' }, state, count), el('div', { className: 'mg-foot' }, keepIt, undo, drop)];
  }

  const send = (body) => api('/api/manager/todo', body);                       // (what changed comes back to every page as an event)
  const act = {
    pal: (name, t) => { const note = t && (my.drafts.get(t.id)?.text ?? t.note).trim(); show(false); pal(name, note); },
    again: () => askReport(),
    tick: (t, box) => send({ id: t.id, done: box.checked }).catch((e) => { toast(e.message); redraw(); }),
    edit: (t) => { my.drafts.set(t.id, { text: t.note, was: t.note }); redraw(`text ${t.id}`); },
    cancel: (t) => { my.drafts.delete(t.id); redraw(`note ${t.id}`); },
    save: async (t) => {
      const d = my.drafts.get(t.id), text = d?.text;
      if (!d || d.saving) return;
      d.saving = true;
      try { await send({ id: t.id, note: text, was: d.was }); if (d.text === text) my.drafts.delete(t.id); else d.was = text.trim(); }
      catch (e) { toast(e.message); if (e.status === 409) Object.assign(d, { was: todos.find((x) => x.id === t.id)?.note ?? d.was, theirs: true }); }   // (you have seen theirs now: the next Save is yours)
      d.saving = false; redraw(`note ${t.id}`);
    },
    pick: (t) => { if (!my.picked.delete(t.id)) my.picked.add(t.id); redraw(); },
    hand: async (ids) => {                                                      // only fills in the job: you read it, and start the search yourself
      if (search?.phase === 'busy' || search?.phase === 'ready') { toast(search.phase === 'busy' ? 'I am still looking for somebody else. Then these.' : 'First pick somebody for this job, or change it. Then hand over your tasks.'); return show(true); }
      try { const r = await api('/api/manager/handover', { ids }); draft = { task: r.task, folder: r.folder || null, items: r.items }; for (const id of ids) my.picked.delete(id); show(true); }
      catch (e) { toast(e.message); }
    },
  };
  // Draws the list again, and leaves you where you were: the same button or text, the same place
  function redraw(to) {
    if (panel.hidden || !(['report', 'group'].includes(view) || (view === 'hire' && search?.phase === 'ready' && search.team))) return;
    const a = panel.contains(document.activeElement) ? document.activeElement : null, key = to || a?.dataset.k, at = a?.selectionStart, end = a?.selectionEnd, top = panel.scrollTop;
    draw(); panel.scrollTop = top;
    if (!a && !to) return;
    const n = [...panel.querySelectorAll('[data-k]')].find((x) => x.dataset.k === key) || panel.querySelector('button');
    n.focus({ preventScroll: !to }); if (!to && n.tagName === 'TEXTAREA') n.setSelectionRange(at, end);
  }

  const ask = (how) => api('/api/group/update', { id: team.id, ...how }).catch((e) => toast(e.message));
  const groupAct = {
    pal: (p) => { show(false); crew.open(p); }, all: () => { const g = crew.group(team.id); show(false); crew.write(g); }, touch: crew.touch,
    update: () => ask(), everyone: () => ask({ everyone: true }),
    write: (e) => { team.drafts.set(e.id, ''); redraw(`text ${e.id}`); }, cancel: (e) => { team.drafts.delete(e.id); redraw(`own ${e.id}`); },
    answer: (e, text, b) => (text.trim() ? attempt(b, async () => { await api('/api/group/answer', { id: team.id, need: e.id, text }); team.drafts.delete(e.id); redraw(); }) : redraw(`text ${e.id}`)),
    pass: (e, b) => attempt(b, async () => { await api('/api/group/pass', { id: team.id, pass: e.id }); if (!crew.group(team.id)?.auto) toast('🤝 Passed on. Below you can let the group do this by itself.'); }),
    card: (p) => { show(false); crew.card(p); },
    step: (s, how, text, b, id) => (how === 'again' && !text.trim() ? redraw(`text ${id}`) : attempt(b, async () => { await api('/api/group/step', { id: team.id, step: s.id, do: how, text }); used('flow'); team.drafts.delete(id); redraw(); })),
    tick: (s, on) => api('/api/group/step', { id: team.id, step: s.id, do: 'tick', ok: on }).catch((e) => { toast(e.message); redraw(); }),
    change: (text, b) => (!text.trim() ? redraw('text change') : attempt(b, async () => { await api('/api/group/change', { id: team.id, text }); used('flow'); team.drafts.delete('change'); redraw(); panel.scrollTop = 0; })),   // (how it goes is said at the top)
    clear: (b) => attempt(b, () => api('/api/group', { action: 'clear', id: team.id })),
    auto: (on) => api('/api/group', { action: 'auto', id: team.id, on }).catch((e) => { toast(e.message); redraw(); }),
  };

  function askView() {
    const task = el('textarea', { className: 'mg-task', rows: 4, maxLength: 20000, placeholder: 'What needs to be done? The more you tell, the better the pal.', value: draft.task });
    const dir = el('input', { id: 'mgFolder', type: 'text', value: draft.folder ?? folder(), placeholder: '~/some/project (empty = your default folder)' });
    const go = btn('go', '👉 Find me someone', () => attempt(go, () => api('/api/manager', { task: task.value, folder: dir.value, items: draft.items }).then(() => used('manager'))));
    task.oninput = () => { draft.task = task.value; }; dir.oninput = () => { draft.folder = dir.value; };
    task.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.isComposing) { e.preventDefault(); go.click(); } };
    return [el('p', { textContent: 'Tell me the job. I look into it and bring you the right pals to choose from.' }), search?.error && el('p', { className: 'mg-error', textContent: `😖 ${search.error}` }),
      draft.items && el('div', { className: 'mg-foot' }, el('small', { textContent: `📋 From your summary: who you hire takes over ${draft.items.length === 1 ? 'this task' : `these ${draft.items.length} tasks`} there.` }), btn('chip', '✕ Another job', () => { draft = { task: '', folder: null }; draw(); })), task, el('div', { className: 'mg-field' }, el('label', { htmlFor: 'mgFolder', textContent: '📁 Folder' }), el('div', { className: 'mg-dir' }, dir, folders(dir))), go];
  }
  const again = () => ({ task: search.task, folder: search.folder, items: search.items });   // the job of this search, to change it
  function busyView() {
    return [el('p', { className: 'mg-job', textContent: search.task }), el('ul', { className: 'mg-steps' }, ...(search.steps.length ? search.steps : ['🤔 Thinking about the job']).map((t) => el('li', { textContent: t }))),
      btn('chip danger', '✋ Stop', () => { draft = again(); api('/api/manager/end', {}).catch((e) => toast(e.message)); })];
  }
  // What the manager says it took from your standards. Nothing when you have none.
  const applied = (lines) => lines && el('div', { className: 'mg-applied', title: "The manager's own summary. The full prompt is under “See or change the prompt”." },
    el('b', { textContent: '📏 From your standards' }),
    lines.length ? el('ul', {}, ...lines.map((t) => el('li', { textContent: t }))) : el('p', { textContent: 'Nothing in them fits this job.' }));
  // A card with one pal. role: its place in a squad (the squad has one button for everybody), otherwise the card has its own Hire button.
  function candidate(c0, i, { role, solo } = {}) {
    const key = solo ? 'solo' : i, c = search.team ? { ...c0, ...plan.edits[key] } : c0;
    const brief = el('textarea', { rows: 9, value: c.brief, maxLength: 45000 }), how = el('textarea', { rows: 5, value: c.instructions, maxLength: 20000 });
    const model = select('Model', Object.keys(PRICE), c.model), effort = select('Effort', EFFORTS, c.effort), tags = el('div', { className: 'mg-tags' });
    const val = (f) => f.querySelector('select').value;
    const retag = () => tags.replaceChildren(el('span', { textContent: `🧠 ${cap(val(model))}` }), el('span', { textContent: `${cap(val(effort))} effort` }), el('span', { textContent: PRICE[val(model)], title: 'How expensive the model is, from 💸 (cheapest) to 💸💸💸💸' }));
    model.onchange = effort.onchange = retag; retag();
    const edit = () => ({ brief: brief.value, instructions: how.value, model: val(model), effort: val(effort) });
    const pair = el('div', { className: 'mg-pair' }, model, effort);
    const hire = !role && btn('ask-yes', '🤝 Hire', () => attempt(hire, () => sign({ ...(solo ? { solo: true, answer: plan.answer } : { index: i }), edit: edit() })));
    const card = el('article', { className: 'mg-card' }, !role && !solo && i === 0 && search.candidates.length > 1 && el('span', { className: 'mg-best', textContent: '⭐ My pick' }), face(c, i), el('h4', { textContent: c.title }), tags,
      el('p', { textContent: c.approach }), c.why && el('p', { className: 'mg-why', textContent: `💡 ${c.why}` }), role && c.model !== c0.model && el('p', { className: 'mg-why', textContent: `✏️ You picked ${cap(c.model)}. I proposed ${cap(c0.model)}.` }), role && pair, role && el('p', { className: 'mg-owns', title: 'Only this pal changes these', textContent: `📂 ${c.owns.join(', ')}` }), applied(c.applied),
      el('details', {}, el('summary', { textContent: 'See or change the prompt' }), el('label', { className: 'mg-field' }, 'The job', brief), el('label', { className: 'mg-field' }, 'How it works', how), !role && pair), hire);
    if (search.team) { card.oninput = () => { plan.edits[key] = edit(); }; if (role) { model.dataset.k = 'model'; model.querySelector('select').dataset.k = 'pick model'; pair.addEventListener('change', () => { plan.edits[key] = edit(); redraw(); }); } }   // (the plan is drawn again when you go back)
    return card;
  }
  async function sign(what) {
    const r = await api('/api/manager/hire', { id: search.id, ...what });
    draft = { task: '', folder: null }; show(false); hired(r);
    if (r.squad) { used('squad'); toast(`🎉 Squad assembled: ${r.squad.join(', ')}!`); opening = r.group; look(); }
  }
  const because = (icon) => search.reason && el('p', { className: 'mg-reason', textContent: `${icon} ${search.reason}` });
  // A squad: the plan with its steps, who does them, and one question at most. Nobody starts before you approve it. A click on a pal shows its card.
  function planView() {
    const { team, candidates: crew, solo } = search, now = (i) => ({ ...crew[i], ...plan.edits[i] }), keyed = (n, key) => { n.dataset.k = key; return n; };
    const part = (cls, title, ...kids) => el('section', { className: `mg-part ${cls}` }, el('h4', { textContent: title }), ...kids);
    const go = (see) => { if (plan.see === '') plan.top = panel.scrollTop; plan.see = see; redraw('back'); panel.scrollTop = see === '' ? plan.top : 0; };
    const back = (text) => el('div', { className: 'mg-foot' }, keyed(btn('chip', text, () => go('')), 'back'));
    const flow = (steps) => flowList(steps, { name: (i) => crew[i].title, face: (i) => head1(crew[i]), open: go, tick: (s, on) => { plan.oks[s.id] = on; } }), steps = team.steps.map((s) => ({ ...s, ok: plan.oks[s.id] ?? s.ok }));
    if (plan.see === 'one') return [el('div', { className: 'mg-cards' }, candidate(solo, 0, { solo: true })), back('🛡️ Back to the squad')];
    if (plan.see !== '') return [candidate(crew[plan.see], plan.see, { role: true }), part('', '➡️ Its own steps', flow(steps.filter((s) => s.who === plan.see).map((s, i, all) => ({ ...s, after: i ? [all[i - 1].id] : [] })))), back('← Back to the plan')];

    // your own words, for the question or for a change: value is what you typed so far, null when it is closed
    const words = (key, label, placeholder, send, sent) => {
      const text = keyed(el('textarea', { rows: 2, maxLength: 2000, value: plan[key], placeholder, ariaLabel: placeholder, oninput: () => { plan[key] = text.value; } }), key), b = keyed(btn('chip on', label, () => { if (text.value.trim()) send(text.value.trim(), b); else text.focus(); }), `send ${key}`);
      text.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !crew.touch()) { e.preventDefault(); b.click(); } };
      return el('div', { className: 'gr-need' }, text, el('div', {}, b, sent !== false && keyed(btn('chip', 'Cancel', () => { plan[key] = null; redraw(`open ${key}`); }), `cancel ${key}`)));
    };
    const answer = (text) => { plan.answer = text; plan.own = null; redraw('hire'); }, q = team.question;
    const ask = q && (plan.answer ? part('', '🙋 You decided', el('p', { textContent: `${q.text} ${plan.answer}` }), el('div', { className: 'mg-foot' }, keyed(btn('chip', '✏️ Change', () => { plan.own = plan.answer; plan.answer = ''; redraw('own'); }), 'reopen')))
      : part('needs', '🙋 One question first', el('div', { className: 'gr-need' }, el('p', { textContent: q.text }), plan.own === null && q.quick.length > 0 && el('div', {}, ...q.quick.map((a) => keyed(btn('chip', a, () => answer(a)), `quick ${a}`)), keyed(btn('chip', '💬 Something else', () => { plan.own = ''; redraw('own'); }), 'open own'))),
        (plan.own !== null || !q.quick.length) && (plan.own ??= '', words('own', 'That is my answer', 'Answer in your own words', answer, q.quick.length > 0))));
    const wish = (text, b) => attempt(b, async () => { await api('/api/manager/change', { id: search.id, text, oks: steps.map((s) => s.ok) }); plan.wish = null; plan.oks = {}; if (plan.text !== null) plan.text += `\n\nThe user added: ${text}`; });
    const row = (i) => { const c = now(i), b = keyed(btn('', '', () => go(i)), `pal ${i}`); b.append(head1(c), el('div', {}, el('b', { textContent: c.title }), el('small', { textContent: c.approach })), el('span', { className: 'fl-more', textContent: 'View ›' })); return b; };
    const shared = el('textarea', { rows: 7, value: plan.text ?? team.plan, maxLength: 8000, ariaLabel: 'The shared plan', oninput: () => { plan.text = shared.value; } }), first = [...new Set(steps.filter((s) => !s.after.length).map((s) => crew[s.who].title))];
    const hire = keyed(btn('go', '✅ Approve and start', () => attempt(hire, () => sign({ team: true, plan: plan.text ?? team.plan, answer: plan.answer, oks: steps.map((s) => s.ok), edits: crew.map((_, i) => plan.edits[i] || {}) })), { disabled: !!q && !plan.answer }), 'hire');
    const notes = team.notes || [];
    return [el('p', { className: 'mg-headline', textContent: `${crew.length} pals, ${steps.length} steps. Nobody starts before you approve.` }), because('💡'), search.sorry && el('p', { className: 'mg-error', textContent: `😖 ${search.sorry}` }), ask,
      part('', '🐾 Who does it', el('div', { className: 'fl-crew' }, ...crew.map((_, i) => row(i)))),
      part('', '➡️ The workflow', flow(steps)),
      part('', '🔎 Checked', el('ul', { className: 'fl-checks' }, ...['✅ Every step has a pal', '✅ Nobody waits in a circle', '✅ No two pals change the same files', ...(notes.length ? notes.map((n) => `🔧 ${n}`) : [team.checked ? '✅ Somebody else read it, and nothing was missing' : '➖ Nobody could read it a second time'])].map((t) => el('li', { textContent: t })))),
      el('details', { className: 'mg-plan', open: plan.text !== null }, el('summary', { textContent: '🗺️ See or change the shared plan' }), shared),
      plan.wish !== null ? el('div', { className: 'mg-foot gr-foot' }, part('fl-wish', '💬 What should change?', words('wish', 'Work it in', 'For example: make it work in two languages', wish))) : el('div', { className: 'mg-foot gr-foot' }, hire, keyed(btn('chip', '💬 Change something', () => { plan.wish = ''; redraw('wish'); }), 'open wish'),
        el('small', { textContent: q && !plan.answer ? 'Answer the question above first.' : `${first.length === crew.length ? 'They all start now.' : `Starts now: ${first.join(', ')}. The others cost nothing until it is their turn.`} A squad uses several times the tokens of one pal.` }))];
  }
  // You just hired a squad: its workflow opens as soon as the page knows the group
  function look() { if (!opening || !crew.group(opening)) return; team.id = opening; opening = null; show(true, 'group'); }
  function readyView() {
    const change = btn('chip', '↩︎ Change the job', () => { draft = again(); api('/api/manager/end', {}).catch((e) => toast(e.message)); });
    const links = search.sources.map((s) => el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', textContent: s.title }));
    return [el('p', { className: 'mg-job', textContent: search.task }), ...(search.team ? planView() : [because('🧍'), el('div', { className: 'mg-cards' }, ...search.candidates.map((c, i) => candidate(c, i)))]),
      links.length > 0 && el('p', { className: 'mg-links' }, '📚 ', ...links.flatMap((a, i) => (i ? [' · ', a] : [a]))),
      el('div', { className: 'mg-foot' }, change, search.team && plan.see === '' && btn('chip', '🧍 One pal instead', () => { plan.see = 'one'; redraw('back'); panel.scrollTop = 0; }), el('small', { textContent: `📁 ${search.folder} · this search: ${money(search.usd)} at API prices` }))];
  }
  // Every look asks the server: it writes a new one only when something happened since.
  const askReport = () => api('/api/manager/report', {}).catch((e) => { toast(e.message); if (!report && view === 'report') show(false); });
  const head = (title) => el('div', { className: 'mg-head' }, el('h3', { textContent: title }), btn('chip', '✕', () => show(false), { ariaLabel: 'Close' }));
  function draw() {
    if (view === 'standards') { panel.dataset.phase = view; return panel.replaceChildren(head('📏 Your standards'), ...standardsView()); }
    if (view === 'group') {
      const g = crew.group(team.id); if (!g) return show(false);
      panel.dataset.phase = 'report'; return panel.replaceChildren(head(`🗂️ ${g.name}`), ...groupView(g, crew.of(g), team, groupAct, crew.face));
    }
    if (view === 'report') { panel.dataset.phase = view; return panel.replaceChildren(head('📋 Today in short'), ...reportView(report, todos, my, act)); }
    const phase = search?.phase === 'error' ? 'ask' : search?.phase || 'ask', squad = phase === 'ready' && !!search.team;
    if (squad && plan.id !== search.id) plan = fresh();
    panel.dataset.phase = squad ? 'plan' : phase; panel.style.setProperty('--n', search?.candidates?.length || 1);
    panel.replaceChildren(head({ ask: '👉 I need someone who can…', busy: '🔎 Looking for the right pal…', ready: !squad ? '👉 Who do we hire?' : plan.see === 'one' ? '👉 One pal does it all' : plan.see !== '' ? `👉 ${search.candidates[plan.see].title}` : `🛡️ ${search.team.name}` }[phase]), ...({ ask: askView, busy: busyView, ready: readyView }[phase])().filter(Boolean));
  }
  panel.addEventListener('keydown', (e) => {                                   // keys typed here must never answer a permission card
    if (e.key === 'Escape') { show(false); opener.focus({ preventScroll: true }); }
    if (e.key === 'Enter' || e.key === 'Escape') e.stopPropagation();
  });
  // Clicking the hand (or the Manager button) fans out what it can do. With the panel open, it closes it.
  function choose(e) {
    opener = e.currentTarget;
    if (!panel.hidden) return show(false);
    const from = opener, hire = () => ({ busy: ['🔭', 'Looking…'], ready: [search?.team ? '🛡️' : '👀', 'See who I found'] }[search?.phase] || ['🤝', 'Hire']);
    mark(fan(from, () => [
      { icon: hire()[0], label: hire()[1], act: 'hire', badge: search?.phase === 'ready' ? search.candidates.length : search?.phase === 'error' ? '!' : '', run: () => show(true) },
      { icon: '📋', label: 'Summary', act: 'report', badge: unseen && report?.phase === 'ready' ? '!' : '', run: () => { show(true, 'report'); askReport(); } },
      { icon: '📏', label: 'Standards', act: 'standards', badge: std.drafts.size ? '✎' : '', run: () => show(true, 'standards') },
      { icon: '🗂️', label: 'Groups', act: 'groups', run: () => groups(from) },
    ], () => mark()));
  }
  hand.onclick = choose;
  document.getElementById('managerBtn').onclick = choose;
  return {
    open: (what) => show(true, what),
    group(id, asked = false) {                                                  // asked: /update did, so a report is on its way already
      const again = !panel.hidden && view === 'group' && team.id === id; if (again && !asked) return show(false);
      team.id = id; show(true, 'group'); if (!asked) ask({ first: true });
    },
    groups() {                                                                  // after every event: draws again when something about this group changed
      look(); if (panel.hidden || view !== 'group') return;
      const g = crew.group(team.id), now = JSON.stringify([g, g && crew.of(g).map((p) => [liveLine(p), p.role, p.info?.model, p.info?.effort])]);
      if (now === team.drawn) return;
      team.drawn = now; redraw();
    },
    close: () => { show(false); opener.focus({ preventScroll: true }); },
    unsaved: () => std.drafts.size > 0 || [...my.drafts.values()].some((d) => d.text !== d.was) || [...team.drafts.values()].some((t) => t.trim()) || !!(search?.team && (plan.wish || plan.own)),
    tell(r, items = []) {                                                      // the report of today, and your list
      const was = report?.phase, watching = !panel.hidden && view === 'report';
      if (JSON.stringify([r ?? null, items]) === JSON.stringify([report, todos])) return;
      const before = onList(todos), after = onList(items), share = (l) => (l.length ? l.filter((t) => t.done).length / l.length : 0);
      my.fresh = new Set(after.filter((t) => t.done && before.some((b) => b.id === t.id && !b.done)).map((t) => t.id)); my.from = share(before);
      report = r ?? null; todos = items;
      for (const id of my.picked) if (!todos.some((t) => t.id === id && loose(t))) my.picked.delete(id);
      unseen = !watching && was === 'busy' && report?.phase === 'ready';
      if (unseen) toast(`📋 Your summary is ready. ${small.matches ? 'Tap the logo, then Manager!' : 'Click the hand!'}`);
      if (watching) { redraw(); if (my.fresh.size && share(after) === 1) { party(); cheer(); } }   // that was the last one
      my.fresh.clear(); my.from = undefined;
    },
    update(s) {
      const old = JSON.stringify(search), was = search?.phase;
      if (JSON.stringify(s ?? null) === old) return;                           // (a reconnect: keep what you are typing)
      search = s ?? null;
      if (search?.phase === 'error') draft = again();
      hand.dataset.state = search?.phase || '';
      badge.hidden = search?.phase !== 'ready'; badge.textContent = search?.candidates?.length || '';
      if (search?.phase === 'ready' && was === 'busy' && (panel.hidden || view !== 'hire')) toast(`👉 The manager ${search.team ? 'made a plan for a squad' : 'found someone'}. ${small.matches ? 'Tap the logo!' : 'Click the hand!'}`);
      if (!panel.hidden && view === 'hire') draw();                            // (the standards editor is left alone while you type)
    },
  };
}
