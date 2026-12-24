// The "Update available" sign next to the logo, and its card: what is new and how to get it. The server finds the news (update.mjs).
import { renderMarkdown } from './md.js';

const el = (tag, className = '', textContent = '') => Object.assign(document.createElement(tag), { className, textContent });

export function setupNews({ button, card, look, tell, toast }) {
  let news = null;
  const show = (open) => { card.hidden = !open; button.setAttribute('aria-expanded', String(open)); };
  function command(text) {
    const row = el('div', 'nw-cmd'), copy = el('button', 'chip', '📋 Copy'); copy.type = 'button';
    copy.onclick = () => navigator.clipboard.writeText(text).then(() => toast('📋 Copied'), () => toast('Select the text and copy it yourself'));
    row.append(el('code', '', text), copy); return row;
  }
  function draw() {
    button.hidden = !news;
    if (!news) { show(false); return; }
    const pull = news.step === 'pull';
    button.querySelector('span').textContent = pull ? 'Update available' : 'Restart to update';
    const list = el('ul');
    for (const l of news.lines) { const li = el('li'); li.append(renderMarkdown(l)); list.append(li); }
    const guide = el('button', 'chip nw-guide', '🐾 Let the guide tell me'); guide.type = 'button';
    guide.onclick = () => { show(false); tell().catch((e) => toast(e.message)); };
    const parts = [el('h4', '', "🎁 What's new"), guide, list];
    if (news.more) parts.push(el('small', '', `…and ${news.more} more, see CHANGELOG.md`));
    parts.push(el('h5', '', pull ? 'How to update' : 'Almost there'));
    if (!pull) parts.push(el('div', '', 'The new version is on your computer. Restart Claude Pals to use it.'));
    if (pull || news.launcher) parts.push(el('div', '', 'In a terminal, in this folder:'), el('small', '', `📁 ${news.folder}`));
    if (pull) parts.push(command('git pull origin main'), el('div', '', 'Then restart Claude Pals:'));
    if (news.launcher) parts.push(command('./launch.sh restart'));
    else parts.push(el('div', '', 'Press Ctrl+C in its terminal window, and start it again the way you always do.'));
    parts.push(el('small', '', 'Wait until your pals are done: a restart stops what they are doing. Their chats are kept.'));
    card.replaceChildren(...parts);
  }
  button.onclick = (e) => { e.stopPropagation(); show(card.hidden); if (!card.hidden) look().catch(() => {}); };   // (you may have pulled since the last check)
  document.addEventListener('click', (e) => { if (!card.hidden && !e.composedPath().includes(card)) show(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) show(false); });
  return (next) => { news = next || null; draw(); };
}
