// The "Update available" sign next to the logo, and its card: what is new and how to get it. The server finds the news (update.mjs).
import { renderMarkdown } from './md.js';

const el = (tag, className = '', textContent = '') => Object.assign(document.createElement(tag), { className, textContent });

export function setupNews({ button, card, look, tell, update, toast }) {
  let news = null, updating = false, error = '', busy = [], slow;
  // The button that does it all. While pals work it is greyed out, and pointing at it says why.
  // (aria-disabled, not disabled: a disabled button can't be reached with the keyboard, so the reason would stay hidden)
  const go = el('button', 'go nw-go'), tip = el('div', 'nw-tip'), wrap = el('div', 'nw-gowrap'), oops = el('div', 'nw-error');
  go.type = 'button'; tip.id = 'newsTip'; tip.setAttribute('role', 'tooltip'); oops.setAttribute('role', 'alert'); wrap.append(tip, go);
  function drawGo() {
    const names = busy.length > 3 ? `${busy.length} pals` : new Intl.ListFormat('en').format(busy), off = updating || busy.length > 0;
    go.textContent = updating ? '⏳ Updating…' : news?.step === 'restart' ? '🔄 Restart now' : '⬆️ Update now';
    go.setAttribute('aria-disabled', String(off));
    tip.textContent = busy.length && !updating ? `Can't restart while ${names} ${busy.length === 1 ? 'is' : 'are'} working: it would cut the work short. Try again when the work is done.` : '';
    tip.hidden = !tip.textContent;
    if (tip.hidden) go.removeAttribute('aria-describedby'); else go.setAttribute('aria-describedby', 'newsTip');
    oops.textContent = error; oops.hidden = !error;
  }
  function stopped(why = '') { clearTimeout(slow); updating = false; error = why; drawGo(); }
  go.onclick = async () => {
    if (go.getAttribute('aria-disabled') === 'true') return;
    updating = true; error = ''; drawGo();
    slow = setTimeout(() => stopped('This takes longer than it should. Look at the steps below to do it yourself.'), 90_000);
    try { await update(); } catch (e) { stopped(e.message); }                   // (when it works, the new server says hello)
  };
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
    if (!pull) parts.push(el('div', '', 'The new version is on your computer. Restart Claude Pals to use it.'));
    parts.push(wrap, oops, el('small', '', 'Claude Pals restarts and this page comes back by itself. Your pals and their chats are kept.'));
    const shown = parts.length, byHand = el('details'); byHand.open = !!card.querySelector('details')?.open;
    if (pull || news.launcher) parts.push(el('div', '', 'In a terminal, in this folder:'), el('small', '', `📁 ${news.folder}`));
    if (pull) parts.push(command('git pull origin main'), el('div', '', 'Then restart Claude Pals:'));
    if (news.launcher) parts.push(command('./launch.sh restart'));
    else parts.push(el('div', '', 'Press Ctrl+C in its terminal window, and start it again the way you always do.'));
    byHand.append(el('summary', '', 'Do it yourself'), ...parts.splice(shown));
    card.replaceChildren(...parts, byHand);
    drawGo();
  }
  button.onclick = (e) => { e.stopPropagation(); show(card.hidden); if (!card.hidden) look().catch(() => {}); };   // (you may have pulled since the last check)
  document.addEventListener('click', (e) => { if (!card.hidden && !e.composedPath().includes(card)) show(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) show(false); });
  return {
    // hello: the server (maybe a new one) just told us everything
    update(next, { hello = false, error: why } = {}) {
      const done = hello && updating && !next;
      news = next || null; draw();
      if (hello || why) stopped(why);
      if (done) toast('🎉 Claude Pals is up to date!');
    },
    working(names) { if (names.join() !== busy.join()) { busy = names; drawGo(); } },
  };
}
