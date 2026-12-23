# Rules for AI assistants

## How we work: one task, one branch, one worktree
Follow this for every task that changes files, without being asked. Questions and read-only work don't need it.

**Never edit files, commit or push on `main`.** There are no exceptions for small fixes or docs. In Claude Code a hook (`.claude/hooks/no-main.mjs`) blocks it; don't work around the block, create a worktree.

1. **Start.** If you are already in the worktree for this task, stay there. Otherwise create one, named after the task (like `feature-sounds` or `fix-login`), before changing any file.
   - Claude Code: use the EnterWorktree tool.
   - Other tools: `git fetch origin`, then `git worktree add .claude/worktrees/<name> -b <name> origin/main`.
2. **Work.** Change files only inside that worktree. Keep to the one task: follow-ups stay here, an unrelated task gets its own worktree.
3. **Check.** Run `npm test`. To try the app, don't touch the copy the user may have running: use another port and data folder, like `PORT=4801 PALS_HOME="$(mktemp -d)" node server.mjs`, and stop it afterwards.
4. **Commit** to the task's branch in small, clear commits.
5. **Review.** Say what changed, how you checked it, and the branch and folder. Then ask to push the branch and open a pull request into `main`.
6. **Merge** only when the user says so, through the pull request on GitHub. If `main` has moved on, bring it into the branch and run the tests again first.
7. **Clean up** after the merge: ask, then remove the worktree and its branch. Never remove one that has uncommitted or unmerged work, or one you didn't create.
