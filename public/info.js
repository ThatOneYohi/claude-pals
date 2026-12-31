// The information card of a pal: how burnt out it is (its memory) and its salary (the tokens it used).
export const count = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));
export const money = (usd) => (usd > 0 && usd < 0.01 ? 'less than $0.01' : `$${usd.toFixed(2)}`);
// "claude-haiku-5-5" -> "Haiku 5.5", "opus" -> "Opus"
export function modelName(id) {
  const [, name, version] = /^(?:claude-)?([a-z]+)((?:-\d{1,2}(?!\d))*)/.exec(id || '') || [];
  return name ? `${name[0].toUpperCase()}${name.slice(1)} ${version.slice(1).replaceAll('-', '.')}`.trim() : '';
}
export const PRICE = { haiku: '💸', sonnet: '💸💸', opus: '💸💸💸', fable: '💸💸💸💸' }, EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
export function mood(full, tired) { return tired && full >= 90 ? '🥵 Exhausted' : tired ? '😮‍💨 Burnt out' : full >= 40 ? '🙂 A bit busy' : '😄 Fresh'; }

const el = (tag, className, textContent) => Object.assign(document.createElement(tag), { className, ...(textContent === undefined ? {} : { textContent }) });
function row(name, value) { const r = el('div', 'ic-row'); r.append(el('span', '', name), el('b', '', value)); return r; }

// steps(p): its part of a workflow, as [[text, how it is], …] · brain(p, change): you picked another model or effort
export function setupInfo({ card, pal, steps, brain }) {
  let shown = '';
  const pick = (p, key, label, all, value) => {
    const f = el('label', 'mg-field', label), s = el('select', ''); s.id = `ic-${key}`;
    s.append(...all.map((v) => Object.assign(document.createElement('option'), { value: v, textContent: `${v ? v[0].toUpperCase() + v.slice(1) : 'Your default'} ${PRICE[v] || ''}`.trim(), selected: v === (value || ''), disabled: !v })));
    s.onchange = () => brain(p, { [key]: s.value }); f.append(s); return f;
  };
  const show = (open) => { card.hidden = !open; shown = ''; draw(); };
  function draw() {
    const p = pal();
    if (card.hidden) return;
    if (!p) { card.hidden = true; return; }
    const i = p.info || { pay: {} }, mine = steps(p), pay = i.pay, key = JSON.stringify([p.id, p.name, p.role, p.cwd, p.tired, i, mine]);
    if (key !== shown) {
      shown = key; const was = card.contains(document.activeElement) && document.activeElement.id;
      const full = i.ctx && i.window ? Math.min(100, Math.round((i.ctx / i.window) * 100)) : 0;
      const bar = el('div', 'ic-bar'), fill = el('i', p.tired ? 'hot' : full >= 40 ? 'warm' : ''); fill.style.width = `${full}%`; bar.append(fill);
      const parts = [el('h4', 'ic-name', `🪪 ${p.name}`)];
      if (p.role) parts.push(el('div', 'ic-role', p.role));
      parts.push(el('h5', '', 'Burn-out'));
      if (i.window) parts.push(bar, row(mood(full, p.tired), `${full}%`), el('small', '', `${count(i.ctx)} of ${count(i.window)} tokens of memory in use`));
      else parts.push(el('small', '', 'Not known yet. It shows up after the first task.'));
      parts.push(el('h5', '', 'Salary'));
      if (pay.tokens) parts.push(row(`💸 ${count(pay.tokens)} tokens`, `${pay.usd >= 0.01 ? '≈ ' : ''}${money(pay.usd)}`), row('Written by the pal', count(pay.output)), row('Read, new', count(pay.input + pay.write)), row('Read again (cheap)', count(pay.read)),
        el('small', '', 'What it would cost at API prices. With a Claude subscription you do not pay this per task.'));
      else parts.push(el('small', '', 'Nothing counted yet. It shows up after the next task.'));
      parts.push(el('h5', '', 'Contract'));
      if (i.fresh) {                                                           // (later it would have to read its whole conversation again)
        const two = el('div', 'mg-pair'); two.append(pick(p, 'model', 'Model', [...(i.model ? [] : ['']), ...Object.keys(PRICE)], i.model), pick(p, 'effort', 'Effort', [...(i.effort ? [] : ['']), ...EFFORTS], i.effort));
        parts.push(two, el('small', '', 'You can change this until its first task.'));
      } else parts.push(row('Model', [modelName(i.model) || 'your default', i.effort && `${i.effort} effort`].filter(Boolean).join(', ')));
      parts.push(row('Jobs done', String(i.jobs ?? 0)), row('Hired', i.created ? new Date(i.created).toLocaleDateString() : '?'));
      const dir = el('small', 'ic-dir', `📁 ${p.cwd}`); parts.push(dir);
      if (mine.length) parts.push(el('h5', '', 'Its steps'), ...mine.map(([text, state]) => row(text, state)));
      card.replaceChildren(...parts); if (was) card.querySelector(`#${was}`)?.focus({ preventScroll: true });
    }
  }
  document.addEventListener('click', (e) => { if (!card.hidden && !e.composedPath().includes(card) && !e.target.closest?.('.pet-wrap, .house')) show(false); });   // (click another pal to see its card)
  return { draw, show };                                                       // (Esc closes it too: keys.js)
}
