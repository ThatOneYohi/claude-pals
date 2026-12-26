// Is there a newer Claude Pals? Asks git, in the app's own folder. Your files only change when you ask for the update (pull).
// Only new lines in CHANGELOG.md count, so refactors and typo fixes on main stay quiet. If anything goes wrong
// (offline, no git, a ZIP copy instead of a clone) there is simply no news.

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const MAIN = 'refs/remotes/origin/main', MAX_LINES = 20;
const plainLinks = (s) => s.replace(/\[([^\]]+)\]\((?!https?:)[^)]*\)/g, '$1');   // (links to other docs lead nowhere on the page)

// The changelog lines a diff adds, without their "- "
export const addedLines = (diff) => diff.split(/\r?\n/).filter((l) => l.startsWith('+- ')).map((l) => plainLinks(l.slice(3).trim())).filter(Boolean);

// The short version of a changelog line: its first sentence, with only the **bold** left (that is all the guide's bubble can show).
export function tldr(line) {
  const text = line.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replaceAll('`', '');
  const first = /^.*?[.!?](?=\s+[^a-z\s])/.exec(text)?.[0] ?? text;
  return first.length <= 180 ? first : `${first.slice(0, 180).replace(/\s+\S*$/, '').replaceAll('**', '')}…`;
}

// What the guide says about the news: the same kind of steps as TOUR in public/guide.js, one short change per stop.
const MAX_STOPS = 6;
export function newsTour({ step, lines, more }) {
  const rest = lines.length - Math.min(lines.length, MAX_STOPS) + more;
  return [
    { text: step === 'pull' ? "Psst! There is a **new version** of Claude Pals! 🎁 Here's the short story." : 'The **new version** is on your computer! 🎁 This is what you get after a restart.', demo: 'wave' },
    ...lines.slice(0, MAX_STOPS).map((l) => ({ text: tldr(l) })),
    ...(rest ? [{ text: `…and **${rest} more**! They are all in the list behind the **🎁** sign.` }] : []),
    { at: '#newsBtn', text: step === 'pull' ? 'Want it? Click this sign and press **Update now**. I do the rest!' : 'Ready? Click this sign and press **Restart now**.', demo: 'party' },
  ];
}

export function createUpdates({ dir, enabled = true, onChange = () => {} }) {
  const on = enabled && existsSync(path.join(dir, '.git'));
  // Never ask for a password: a check in the background has nobody to answer it.
  const env = { GIT_SSH_COMMAND: 'ssh -oBatchMode=yes', ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' };
  const git = (...args) => new Promise((ok, no) => {
    execFile('git', args, { cwd: dir, env, timeout: 60_000, maxBuffer: 8e6, windowsHide: true }, (e, out) => (e ? no(e) : ok(out.trim())));
  });
  const started = on ? git('rev-parse', 'HEAD').catch(() => '') : Promise.resolve('');   // the version this server runs, also after a pull
  const newSince = async (commit) => addedLines(await git('diff', '--no-color', '--no-ext-diff', '-U0', `${commit}...${MAIN}`, '--', 'CHANGELOG.md'));
  let news = null;   // null, or { step: 'pull' | 'restart', lines, more }

  // Compares with what was fetched last. No network.
  async function look() {
    const from = await started;
    if (!from) return news;
    let next = null;
    try {
      const lines = await newSince(from);
      if (lines.length) next = { step: (await newSince('HEAD')).length ? 'pull' : 'restart', lines: lines.slice(0, MAX_LINES), more: Math.max(0, lines.length - MAX_LINES) };
    } catch { return news; }
    if (JSON.stringify(next) !== JSON.stringify(news)) { news = next; onChange(news); }
    return news;
  }
  // (--no-write-fetch-head: a "git pull" you run at the same moment must not read our FETCH_HEAD)
  async function check() {
    if (!(await started)) return news;
    await git('fetch', '--quiet', '--no-tags', '--no-write-fetch-head', 'origin', `+refs/heads/main:${MAIN}`).catch(() => {});
    return look();
  }
  // Gets the new version, but only by moving "main" forward: work of your own is never merged, stashed or overwritten.
  async function pull() {
    await check();
    if (news?.step !== 'pull') return news;                                    // (already here, it only needs a restart)
    const branch = await git('symbolic-ref', '--short', 'HEAD').catch(() => '');
    if (branch !== 'main') throw new Error(`This copy is on ${branch ? `the branch "${branch}"` : 'no branch'}, not on main, so I left it alone.`);
    await git('merge', '--ff-only', '--no-autostash', '--quiet', MAIN).catch(() => { throw new Error('This copy has changes of its own that the update would touch, so I left it alone.'); });
    return look();
  }
  return { check, look, pull, get news() { return news; } };
}
