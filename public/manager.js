// The manager: a pointing hand in the bottom left corner. Give it a job, it looks into it, and up to three pals apply. You hire one.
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

const PRICE = { haiku: '💸', sonnet: '💸💸', opus: '💸💸💸', fable: '💸💸💸💸' };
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

export function setupManager({ api, toast, folder, hired }) {
  const hand = document.getElementById('manager'), panel = document.getElementById('managerPanel');
  let search = null, draft = { task: '', folder: null };
  hand.innerHTML = HAND;
  const badge = hand.querySelector('.mg-badge');
  const attempt = async (b, work) => { b.disabled = true; try { await work(); } catch (e) { toast(e.message); b.disabled = false; } };
  const show = (open) => { panel.hidden = !open; hand.setAttribute('aria-expanded', String(open)); if (open) { draw(); panel.querySelector('textarea')?.focus(); } };

  function askView() {
    const task = el('textarea', { className: 'mg-task', rows: 4, maxLength: 20000, placeholder: 'What needs to be done? The more you tell, the better the pal.', value: draft.task });
    const dir = el('input', { type: 'text', value: draft.folder ?? folder(), placeholder: '~/some/project (empty = your default folder)' });
    const go = btn('go', '👉 Find me someone', () => attempt(go, () => api('/api/manager', { task: task.value, folder: dir.value })));
    task.oninput = () => { draft.task = task.value; }; dir.oninput = () => { draft.folder = dir.value; };
    task.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.isComposing) { e.preventDefault(); go.click(); } };
    return [el('p', { textContent: 'Tell me the job. I look into it and bring you the right pals to choose from.' }), search?.error && el('p', { className: 'mg-error', textContent: `😖 ${search.error}` }), task, el('label', { className: 'mg-field' }, '📁 Folder', dir), go];
  }
  function busyView() {
    return [el('p', { className: 'mg-job', textContent: search.task }), el('ul', { className: 'mg-steps' }, ...(search.steps.length ? search.steps : ['🤔 Thinking about the job']).map((t) => el('li', { textContent: t }))),
      btn('chip danger', '✋ Stop', () => { draft = { task: search.task, folder: search.folder }; api('/api/manager/end', {}).catch((e) => toast(e.message)); })];
  }
  function candidate(c, i) {
    const brief = el('textarea', { rows: 9, value: c.brief, maxLength: 12000 }), how = el('textarea', { rows: 5, value: c.instructions, maxLength: 6000 });
    const model = select('Model', Object.keys(PRICE), c.model), effort = select('Effort', ['low', 'medium', 'high', 'xhigh', 'max'], c.effort), tags = el('div', { className: 'mg-tags' });
    const val = (f) => f.querySelector('select').value;
    const retag = () => tags.replaceChildren(el('span', { textContent: `🧠 ${cap(val(model))}` }), el('span', { textContent: `${cap(val(effort))} effort` }), el('span', { textContent: PRICE[val(model)], title: 'How expensive the model is, from 💸 (cheapest) to 💸💸💸💸' }));
    model.onchange = effort.onchange = retag; retag();
    const hire = btn('ask-yes', '🤝 Hire', () => attempt(hire, async () => {
      const r = await api('/api/manager/hire', { id: search.id, index: i, edit: { brief: brief.value, instructions: how.value, model: val(model), effort: val(effort) } });
      draft = { task: '', folder: null }; show(false); hired(r);
    }));
    return el('article', { className: 'mg-card' }, i === 0 && search.candidates.length > 1 && el('span', { className: 'mg-best', textContent: '⭐ My pick' }), face(c, i), el('h4', { textContent: c.title }), tags,
      el('p', { textContent: c.approach }), c.why && el('p', { className: 'mg-why', textContent: `💡 ${c.why}` }),
      el('details', {}, el('summary', { textContent: 'See or change the prompt' }), el('label', { className: 'mg-field' }, 'The job', brief), el('label', { className: 'mg-field' }, 'How it works', how), el('div', { className: 'mg-pair' }, model, effort)), hire);
  }
  function readyView() {
    const again = btn('chip', '↩︎ Change the job', () => { draft = { task: search.task, folder: search.folder }; api('/api/manager/end', {}).catch((e) => toast(e.message)); });
    const links = search.sources.map((s) => el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', textContent: s.title }));
    return [el('p', { className: 'mg-job', textContent: search.task }), el('div', { className: 'mg-cards' }, ...search.candidates.map(candidate)),
      links.length > 0 && el('p', { className: 'mg-links' }, '📚 ', ...links.flatMap((a, i) => (i ? [' · ', a] : [a]))),
      el('div', { className: 'mg-foot' }, again, el('small', { textContent: `📁 ${search.folder} · this search: ${money(search.usd)} at API prices` }))];
  }
  function draw() {
    const phase = search?.phase === 'error' ? 'ask' : search?.phase || 'ask';
    panel.dataset.phase = phase; panel.style.setProperty('--n', search?.candidates?.length || 1);
    panel.replaceChildren(el('div', { className: 'mg-head' }, el('h3', { textContent: { ask: '👉 I need someone who can…', busy: '🔎 Looking for the right pal…', ready: '👉 Who do we hire?' }[phase] }), btn('chip', '✕', () => show(false), { ariaLabel: 'Close' })), ...({ ask: askView, busy: busyView, ready: readyView }[phase])().filter(Boolean));
  }
  panel.addEventListener('keydown', (e) => {                                   // keys typed here must never answer a permission card
    if (e.key === 'Escape') show(false);
    if (e.key === 'Enter' || e.key === 'Escape') e.stopPropagation();
  });
  hand.onclick = () => show(panel.hidden);
  document.getElementById('managerBtn').onclick = hand.onclick;
  return {
    open: () => show(true),
    update(s) {
      const old = JSON.stringify(search), was = search?.phase;
      if (JSON.stringify(s ?? null) === old) return;                           // (a reconnect: keep what you are typing)
      search = s ?? null;
      if (search?.phase === 'error') draft = { task: search.task, folder: search.folder };
      hand.dataset.state = search?.phase || '';
      badge.hidden = search?.phase !== 'ready'; badge.textContent = search?.candidates?.length || '';
      if (search?.phase === 'ready' && was === 'busy' && panel.hidden) toast('👉 The manager found someone. Click the hand!');
      if (!panel.hidden) draw();
    },
  };
}
