// Is a pal done? From what the server already knows, so it is instant and costs nothing: no call to Claude.
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const LEFT = /^\s*[-*] \[ \]|\b(next steps?|still (?:to do|open|left|missing)|left to do|not (?:done|finished|implemented) yet|remaining (?:work|steps?|tasks?)|to-?do:)/i, NONE = /\b(no|none|nothing|without|zero|all)\b/i;
const mentionsMore = (text) => text.split('\n').some((l) => LEFT.test(l) && !NONE.test(l));

// Everything that is still open: [{ record, say }]. record is for the manager's report, say is a short line for you.
// sure: a fact, and not something we read between the lines of its last message.
export function openSignals(p) {
  const out = [], add = (record, say, sure = true) => out.push({ record, say, sure });
  if (p.waiting?.length) { add('paused by the usage limit, goes on by itself after the reset', 'It rests until your usage limit resets, and has work left'); return out; }
  if (p.asks.size) add('waiting for the user (an approval or a question)', 'It is waiting for your answer');
  else if (p.busy) add('still working', 'It is still working');
  if (p.queued?.length) add(`${plural(p.queued.length, 'queued message')} not handled yet`, `It has ${plural(p.queued.length, 'message')} to read`);
  const last = p.log.findLast((e) => e.kind === 'pet' || e.kind === 'err');
  if (p.busy || !last) return out;                                              // (its last message is not its last word yet)
  if (last.kind === 'err') add('its last task failed or was stopped', "It didn't finish its last task");
  else if (/\?["')\]*_]*\s*$/.test(last.text.trim())) add('its last message ended with a question for the user', 'It asked you something');
  else if (mentionsMore(last.text)) add('its last message mentions work that is left', 'It mentioned work left to do', false);
  return out;
}
// For Say bye: short lines, and what is open for this pal on your to-do list. What only the last report says counts until the pal did something since.
export function leftovers(p, report, todos = []) {
  if (p.special) return [];
  const said = openSignals(p).map((s) => s.say);
  const fresh = report?.phase === 'ready' && !report.plain && p.lastActive <= report.at;
  said.push(...todos.filter((t) => !t.done && t.palId === p.id && (t.kept || fresh)).map((t) => t.text));
  return said.slice(0, 3);
}
