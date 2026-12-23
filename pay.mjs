// A pal's salary: the tokens it used. Claude reports totals for the whole session, also after it is resumed, so the latest
// report replaces the one before. Only when a session starts over does what it had so far move to "before".
const KEYS = ['input', 'output', 'read', 'write', 'usd'];
const zero = () => Object.fromEntries(KEYS.map((k) => [k, 0]));
const clean = (t) => Object.fromEntries(KEYS.map((k) => [k, Number(t?.[k]) > 0 ? Number(t[k]) : 0]));
const plus = (a, b) => Object.fromEntries(KEYS.map((k) => [k, a[k] + b[k]]));
export const cleanPay = (p) => ({ before: clean(p?.before), now: clean(p?.now) });

export function notePay(pay, modelUsage) {
  const models = Object.values(modelUsage || {});
  if (!models.length) return;
  const t = models.reduce((sum, m) => plus(sum, clean({ input: m.inputTokens, output: m.outputTokens, read: m.cacheReadInputTokens, write: m.cacheCreationInputTokens, usd: m.costUSD })), zero());
  if (t.output < pay.now.output) pay.before = plus(pay.before, pay.now);
  pay.now = t;
}
// A side question (/btw) runs in a copy that starts with the pal's own totals: only what it adds counts.
export function noteSide(pay, usage, costUSD, costBefore) {
  if (usage) pay.before = plus(pay.before, clean({ input: usage.input_tokens, output: usage.output_tokens, read: usage.cache_read_input_tokens, write: usage.cache_creation_input_tokens, usd: costUSD - costBefore }));
}
export function payOf(pay) { const t = plus(pay.before, pay.now); return { ...t, tokens: t.input + t.output + t.read + t.write }; }
