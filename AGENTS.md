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
7. **Clean up** once the branch is merged, without asking: remove its worktree, then the branch, locally and on GitHub. First check that nothing in it is uncommitted or missing from `origin/main`; if something is, keep it and say so. Leave worktrees from other tasks alone.

## Documentation: one home per fact
Docs are part of the change: update them in the same commit as the code. Write each fact in one place and link to it from anywhere else.

| You changed | Update |
|---|---|
| Something users see or do | `public/guide.js` (the guide, see below) + `CHANGELOG.md` |
| An environment variable | `docs/settings.md` + `CHANGELOG.md` |
| Theme settings or behaviour | `docs/themes.md` + `CHANGELOG.md` |
| Install, start or stop steps | `README.md` + `CHANGELOG.md` |
| How the parts fit together, or a big design choice | `docs/how-it-works.md` |
| Refactor, tests or typos only | nothing |

- `README.md` is a short front page. Details go in `docs/`.
- Add a page to `docs/` only when a topic is too long for the guide, and link it in `docs/README.md`.
- Edit or delete outdated text instead of adding to it. Plain words, short sentences.
- Check every fact against the code. Never document something that isn't built yet, and don't invent reasons.
- `CHANGELOG.md`: add a line under "Unreleased" saying what changes for the user. Make the first sentence a short TL;DR: the update sign and the guide show only that one.
- `npm test` checks links, settings, slash commands and page length. At the end, say which docs you updated, or why none were needed.

### The guide: one entry per feature
`public/guide.js` holds all its words: `TOUR` (the first visit), `PAGES` (the book) and, on a few pages, a `tip`.

- **Every feature gets a page, not a spotlight.** Extend the page where a user would look for it, or add one. Name it after what the user wants to do. A feature without this is not finished.
- **No page** for standard conventions, for a button whose label says it all, or for looks only. Say so in the pull request.
- **A tip** only when all three are true: people would miss it or be surprised by it, the app knows the moment they need it, and nothing on the screen says it already. It shows once, never to someone who used the feature, and never takes the focus.
- **A tour stop** only when a new user can't give a first task, answer a pal or find help without it. The list is closed: a new stop replaces one, and the user has to agree.
- **Stamps:** call `used('page-id')` where the feature does its work. Set `stamp: false` when there is nothing to try.
- **Changing or removing a feature** changes or removes its page, tip and stop in the same commit. When a page or chapter is full, shorten, split or merge.
- **Limits:** tour 5 stops of 25 words · 8 tips of 25 words · 10 pages per chapter · a page has an answer of 25 words, 5 lines of detail and 100 words in all. `npm test` checks them. Never raise a limit to make a test pass: ask the user.
- Details for developers, settings and theme files belong in `docs/`. The page only links to them.
