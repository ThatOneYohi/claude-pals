// The manager: a pointing hand in the bottom left corner. Give it a job, it looks into it, and up to three pals apply: you hire one. Or a squad does, for a job with big separate parts: you hire them all at once.
// You can also write down your standards, by subject (dev, qa…), which it works into the pals they are about.
import { petSVG, LOOKS, lookVars } from './pet.js';
import { money } from './info.js';

const INK = '#23202e';
const HAND = `<svg viewBox="0 0 200 178" aria-hidden="true">
  <g class="mg-case" stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M26 27 v-9 q0 -5 5 -5 h16 q5 0 5 5 v9" fill="none"/><rect x="6" y="26" width="66" height="46" rx="7" fill="#a8683a"/><path d="M6 45 H72" fill="none" stroke-width="3"/><rect x="33" y="40" width="12" height="11" rx="2.5" fill="#ffd04d" stroke-width="3"/></g>
  <g class="mg-arm sf-dim" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(-24 70 100)">
    <path d="M-50 66 H46 V126 H-50 Z" class="mg-suit"/><circle cx="36" cy="80" r="3" fill="#ffd04d" stroke-width="2"/><circle cx="36" cy="93" r="3" fill="#ffd04d" stroke-width="2"/>
    <rect x="44" y="62" width="17" height="68" rx="5" fill="#fff"/>
    <g class="mg-finger"><rect class="mg-skin" x="96" y="66" width="84" height="23" rx="11.5"/><path d="M166 71 q9 1 9 6.5 q-5 1 -9 0 Z" fill="#fff" stroke-width="2"/></g>
    <path class="mg-skin" d="M60 70 q14 -8 34 -6 q20 2 22 14 V112 q0 14 -16 14 H76 q-16 0 -16 -12 Z"/>
    <rect class="mg-skin" x="88" y="86" width="38" height="16" rx="8"/><rect class="mg-skin" x="86" y="100" width="36" height="15" rx="7.5"/><rect class="mg-skin" x="84" y="113" width="30" height="13" rx="6.5"/>
    <path class="mg-skin mg-thumb" d="M66 72 q4 -22 20 -24 q12 0 10 10 q-3 8 -12 11 q8 6 6 14"/>
  </g></g>
  <g class="mg-sign" stroke="${INK}" stroke-width="3"><rect x="22" y="140" width="132" height="35" rx="13" fill="#fff8ea"/><text x="88" y="165" text-anchor="middle" stroke="none">Manager</text></g>
</svg><span class="mg-badge" hidden></span>`;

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

const PRICE = { haiku: '💸', sonnet: '💸💸', opus: '💸💸💸', fable: '💸💸💸💸' };
const SQUAD_TITLE = '👉 This one needs a squad!';
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const btn = (className, textContent, onclick, more = {}) => el('button', { type: 'button', className, textContent, onclick, ...more });
const select = (label, values, value) => el('label', { className: 'mg-field' }, label, el('select', {}, ...values.map((v) => el('option', { value: v, textContent: cap(v), selected: v === value }))));

function face(c, i) {
  const look = LOOKS[c.palette % LOOKS.length], pet = el('div', { className: 'pet', innerHTML: petSVG(look, `mg${i}`) });
  Object.assign(pet.dataset, { action: i ? 'idle' : 'cheer', mood: 'ok', hat: 'none', outfit: look.boy ? 'tee' : 'dress', species: look.species });
  for (const [k, v] of Object.entries(lookVars(look))) pet.style.setProperty(k, v);
  return pet;
}

export function setupManager({ api, toast, folder, folders, hired, fan, groups }) {
  const hand = document.getElementById('manager'), panel = document.getElementById('managerPanel');
  let search = null, draft = { task: '', folder: null }, view = 'hire', opener = hand;
  // standards: what the server has for each subject (null until loaded), and what you typed but haven't saved.
  // Those drafts are kept in the browser, so a reconnect or reload can't lose them.
  const std = { saved: null, drafts: new Map(), subject: 'everyone', max: 0, most: 0, error: '', saving: false, sure: '', sync() {} };
  try { std.drafts = new Map(JSON.parse(localStorage.getItem(STD_KEY) || '[]')); } catch {}
  const keep = (name, text) => {
    if (text === null) std.drafts.delete(name); else std.drafts.set(name, text);
    try { if (std.drafts.size) localStorage.setItem(STD_KEY, JSON.stringify([...std.drafts])); else localStorage.removeItem(STD_KEY); } catch {}
  };
  const subjects = () => [...new Set(['everyone', ...(std.saved?.keys() ?? []), ...std.drafts.keys()])];
  hand.innerHTML = HAND;
  const badge = hand.querySelector('.mg-badge');
  const attempt = async (b, work) => { b.disabled = true; try { await work(); } catch (e) { toast(e.message); b.disabled = false; } };
  const mark = (inMenu = false) => hand.setAttribute('aria-expanded', String(inMenu || !panel.hidden));
  const show = (open, what = 'hire') => {
    view = what; panel.hidden = !open; mark();
    if (!open) return;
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

  function askView() {
    const task = el('textarea', { className: 'mg-task', rows: 4, maxLength: 20000, placeholder: 'What needs to be done? The more you tell, the better the pal.', value: draft.task });
    const dir = el('input', { id: 'mgFolder', type: 'text', value: draft.folder ?? folder(), placeholder: '~/some/project (empty = your default folder)' });
    const go = btn('go', '👉 Find me someone', () => attempt(go, () => api('/api/manager', { task: task.value, folder: dir.value })));
    task.oninput = () => { draft.task = task.value; }; dir.oninput = () => { draft.folder = dir.value; };
    task.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.isComposing) { e.preventDefault(); go.click(); } };
    return [el('p', { textContent: 'Tell me the job. I look into it and bring you the right pals to choose from.' }), search?.error && el('p', { className: 'mg-error', textContent: `😖 ${search.error}` }), task, el('div', { className: 'mg-field' }, el('label', { htmlFor: 'mgFolder', textContent: '📁 Folder' }), el('div', { className: 'mg-dir' }, dir, folders(dir))), go];
  }
  function busyView() {
    return [el('p', { className: 'mg-job', textContent: search.task }), el('ul', { className: 'mg-steps' }, ...(search.steps.length ? search.steps : ['🤔 Thinking about the job']).map((t) => el('li', { textContent: t }))),
      btn('chip danger', '✋ Stop', () => { draft = { task: search.task, folder: search.folder }; api('/api/manager/end', {}).catch((e) => toast(e.message)); })];
  }
  // What the manager says it took from your standards. Nothing when you have none.
  const applied = (lines) => lines && el('div', { className: 'mg-applied', title: "The manager's own summary. The full prompt is under “See or change the prompt”." },
    el('b', { textContent: '📏 From your standards' }),
    lines.length ? el('ul', {}, ...lines.map((t) => el('li', { textContent: t }))) : el('p', { textContent: 'Nothing in them fits this job.' }));
  // A card with one pal. role: its place in a squad (the squad has one button for everybody), otherwise the card has its own Hire button.
  function candidate(c, i, { role, solo } = {}) {
    const brief = el('textarea', { rows: 9, value: c.brief, maxLength: 45000 }), how = el('textarea', { rows: 5, value: c.instructions, maxLength: 20000 });
    const model = select('Model', Object.keys(PRICE), c.model), effort = select('Effort', ['low', 'medium', 'high', 'xhigh', 'max'], c.effort), tags = el('div', { className: 'mg-tags' });
    const val = (f) => f.querySelector('select').value;
    const retag = () => tags.replaceChildren(el('span', { textContent: `🧠 ${cap(val(model))}` }), el('span', { textContent: `${cap(val(effort))} effort` }), el('span', { textContent: PRICE[val(model)], title: 'How expensive the model is, from 💸 (cheapest) to 💸💸💸💸' }));
    model.onchange = effort.onchange = retag; retag();
    const edit = () => ({ brief: brief.value, instructions: how.value, model: val(model), effort: val(effort) });
    const hire = !role && btn('ask-yes', '🤝 Hire', () => attempt(hire, () => sign({ ...(solo ? { solo: true } : { index: i }), edit: edit() })));
    const card = el('article', { className: 'mg-card' }, role ? el('span', { className: 'mg-best', textContent: role }) : !solo && i === 0 && search.candidates.length > 1 && el('span', { className: 'mg-best', textContent: '⭐ My pick' }), face(c, i), el('h4', { textContent: c.title }), tags,
      el('p', { textContent: c.approach }), c.why && el('p', { className: 'mg-why', textContent: `💡 ${c.why}` }), role && el('p', { className: 'mg-owns', title: 'Only this pal changes these', textContent: `📂 ${c.owns.join(', ')}` }), applied(c.applied),
      el('details', {}, el('summary', { textContent: 'See or change the prompt' }), el('label', { className: 'mg-field' }, 'The job', brief), el('label', { className: 'mg-field' }, 'How it works', how), el('div', { className: 'mg-pair' }, model, effort)), hire);
    return Object.assign(card, { edit });
  }
  async function sign(what) {
    const r = await api('/api/manager/hire', { id: search.id, ...what });
    draft = { task: '', folder: null }; show(false); hired(r);
    if (r.squad) toast(`🎉 Squad assembled: ${r.squad.join(', ')}!`);
  }
  const because = (icon) => search.reason && el('p', { className: 'mg-reason', textContent: `${icon} ${search.reason}` });
  // A squad: everyone in a slot, hired with one click. Or one pal for the whole job. Both stay on the page, so switching keeps your changes.
  function squadView() {
    const { team, candidates: crew, solo } = search;
    const cards = crew.map((c, i) => candidate(c, i, { role: i ? '🧩 Member' : '🚩 Lead' })), plan = el('textarea', { rows: 7, value: team.plan, maxLength: 8000 });
    const swap = (one) => {
      squad.hidden = one; alone.hidden = !one; panel.style.setProperty('--n', one ? 1 : crew.length); panel.scrollTop = 0;
      panel.querySelector('.mg-head h3').textContent = one ? '👉 One pal does it all' : SQUAD_TITLE; (one ? alone : squad).querySelector('.mg-swap').focus({ preventScroll: true });
    };
    const hire = btn('ask-yes', `🤝 Hire the squad (${crew.length})`, () => attempt(hire, () => sign({ team: true, plan: plan.value, edits: cards.map((c) => c.edit()) })));
    const squad = el('section', { className: 'mg-squad', ariaLabel: `Squad: ${team.name}` },
      el('div', { className: 'mg-banner' }, el('span', { textContent: '🛡️' }), el('h4', { textContent: team.name }), el('small', { textContent: `Squad of ${crew.length}` })), because('💡'),
      el('div', { className: 'mg-cards' }, ...cards.map((c) => el('div', { className: 'mg-slot' }, c))),
      el('details', { className: 'mg-plan' }, el('summary', { textContent: '🗺️ See or change the shared plan' }), plan),
      el('div', { className: 'mg-foot' }, hire, btn('chip mg-swap', '🧍 One pal instead', () => swap(true)),
        el('small', { textContent: 'They start together and can message each other without asking you first. A squad uses several times the tokens of one pal.' })));
    const alone = el('section', { className: 'mg-squad', hidden: true, ariaLabel: 'One pal instead' }, el('div', { className: 'mg-cards' }, candidate(solo, crew.length, { solo: true })),
      el('div', { className: 'mg-foot' }, btn('chip mg-swap', '🛡️ Back to the squad', () => swap(false))));
    return [squad, alone];
  }
  function readyView() {
    const again = btn('chip', '↩︎ Change the job', () => { draft = { task: search.task, folder: search.folder }; api('/api/manager/end', {}).catch((e) => toast(e.message)); });
    const links = search.sources.map((s) => el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', textContent: s.title }));
    return [el('p', { className: 'mg-job', textContent: search.task }), ...(search.team ? squadView() : [because('🧍'), el('div', { className: 'mg-cards' }, ...search.candidates.map((c, i) => candidate(c, i)))]),
      links.length > 0 && el('p', { className: 'mg-links' }, '📚 ', ...links.flatMap((a, i) => (i ? [' · ', a] : [a]))),
      el('div', { className: 'mg-foot' }, again, el('small', { textContent: `📁 ${search.folder} · this search: ${money(search.usd)} at API prices` }))];
  }
  const head = (title) => el('div', { className: 'mg-head' }, el('h3', { textContent: title }), btn('chip', '✕', () => show(false), { ariaLabel: 'Close' }));
  function draw() {
    if (view === 'standards') { panel.dataset.phase = view; return panel.replaceChildren(head('📏 Your standards'), ...standardsView()); }
    const phase = search?.phase === 'error' ? 'ask' : search?.phase || 'ask';
    panel.dataset.phase = phase; panel.style.setProperty('--n', search?.candidates?.length || 1);
    panel.replaceChildren(head({ ask: '👉 I need someone who can…', busy: '🔎 Looking for the right pal…', ready: search?.team ? SQUAD_TITLE : '👉 Who do we hire?' }[phase]), ...({ ask: askView, busy: busyView, ready: readyView }[phase])().filter(Boolean));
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
      { icon: '📏', label: 'Standards', act: 'standards', badge: std.drafts.size ? '✎' : '', run: () => show(true, 'standards') },
      { icon: '🗂️', label: 'Groups', act: 'groups', run: () => groups(from) },
    ], () => mark()));
  }
  hand.onclick = choose;
  document.getElementById('managerBtn').onclick = choose;
  return {
    open: () => show(true),
    close: () => { show(false); opener.focus({ preventScroll: true }); },
    unsaved: () => std.drafts.size > 0,
    update(s) {
      const old = JSON.stringify(search), was = search?.phase;
      if (JSON.stringify(s ?? null) === old) return;                           // (a reconnect: keep what you are typing)
      search = s ?? null;
      if (search?.phase === 'error') draft = { task: search.task, folder: search.folder };
      hand.dataset.state = search?.phase || '';
      badge.hidden = search?.phase !== 'ready'; badge.textContent = search?.candidates?.length || '';
      if (search?.phase === 'ready' && was === 'busy' && (panel.hidden || view !== 'hire')) toast(search.team ? '👉 The manager put a squad together. Click the hand!' : '👉 The manager found someone. Click the hand!');
      if (!panel.hidden && view === 'hire') draw();                            // (the standards editor is left alone while you type)
    },
  };
}
