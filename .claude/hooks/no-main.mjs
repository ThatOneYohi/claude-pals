// Claude Code hook: stops the AI from editing files, committing or pushing on this repo's main branch.
// Exit code 2 blocks the tool call and shows the message to the AI. Your own terminal is not affected.
// It is a guard rail, not a lock: a shell command that writes a file (like sed -i) is not caught, but committing it is.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const git = (dir, ...args) => {
  try { return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; }
};
const repoOf = (dir) => { const d = git(dir, 'rev-parse', '--git-common-dir'); return d && realpathSync(path.resolve(dir, d)); };
const here = repoOf(path.dirname(fileURLToPath(import.meta.url)));
const inRepo = (dir) => !!here && repoOf(dir) === here;                     // (other repos are none of our business)
const onMain = (dir) => inRepo(dir) && git(dir, 'symbolic-ref', '--short', 'HEAD') === 'main';

function block(what) {
  console.error(`Blocked: ${what} on main is not allowed in this repo. Create a worktree and branch for this task (EnterWorktree) and do it there. See AGENTS.md.`);
  process.exit(2);
}

const { tool_name: tool, tool_input: input = {}, cwd = process.cwd() } = JSON.parse(readFileSync(0, 'utf8'));

if (tool === 'Bash') {
  let dir = cwd;
  for (const piece of String(input.command || '').split(/&&|\|\||[;|\n]/)) {
    const words = (piece.match(/"[^"]*"|'[^']*'|[^\s"']+/g) || []).map((w) => w.replace(/^["']|["']$/g, '').replace(/^[({]+/, '')).filter(Boolean);
    const at = (p) => path.resolve(dir, p.replace(/^~(?=\/|$)/, os.homedir()));
    if (words[0] === 'cd' && words[1]) { if (existsSync(at(words[1]))) dir = at(words[1]); continue; }
    let i = words.findIndex((w) => w === 'git' || w.endsWith('/git'));
    if (i < 0) continue;
    let where = dir;
    for (i++; words[i]?.startsWith('-'); i++) {                             // options before the sub-command
      if (words[i] === '-C') where = path.resolve(where, words[++i] || '.');
      else if (words[i] === '-c') i++;
    }
    const sub = words[i], rest = words.slice(i + 1);
    if (['commit', 'cherry-pick', 'revert', 'am'].includes(sub) && onMain(where)) block(`git ${sub}`);
    if (sub === 'merge' && !rest.includes('--ff-only') && !rest.includes('--abort') && onMain(where)) block('git merge');
    if (sub === 'push' && inRepo(where)) {
      const refs = rest.filter((w) => !w.startsWith('-')).slice(1);
      if (refs.some((r) => /(^|:|\/)main$/.test(r)) || ((!refs.length || refs.includes('HEAD')) && onMain(where))) block('git push');
    }
  }
} else {
  const file = input.file_path || input.notebook_path;
  if (file) {
    let dir = path.dirname(path.resolve(cwd, file));
    while (!existsSync(dir)) dir = path.dirname(dir);                       // the folder may not exist yet
    if (onMain(dir)) block('changing files');
  }
}
