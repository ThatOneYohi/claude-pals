# 🐾 Claude Pals

A cute local web page that replaces the Claude Code terminal. Every "pal" in the yard is a real Claude Code session working in a folder on your computer. Zero dependencies, nothing leaves your machine except what Claude Code itself sends.

## You need
- [Node.js](https://nodejs.org) 18 or newer
- The [Claude Code CLI](https://docs.claude.com/en/docs/claude-code) (`claude`), installed and logged in. Check with `claude --version`, then run `claude` once in a terminal to log in.

## Start
```
cd claude-pals
node server.mjs
```
It prints a link with a private token, like `http://localhost:4747/?t=…`. Open it. (Bookmark it: the token is new each start, unless you set `PET_TOKEN`.)

On a Mac, `./launch.sh` starts it in the background and opens the page; `./launch.sh stop` stops it.

## Settings (environment variables, or lines in `~/.claude-pals/config` when you use `launch.sh`)
- `PET_MODE`: `auto` (default: Claude's auto mode decides what is safe, you only see what it blocks), `ask` (strict: everything except reading asks you with Allow / No buttons), `edits`, `readonly`. If your Claude account has no auto mode and pals fail to start, use `PET_MODE=ask`.
- `PET_CWD`: the default folder for new pals (default: your home folder)
- `PORT`: default 4747

Pals, chats and "always allow" rules are saved in `~/.claude-pals`.

## Good to know
- Desktop alerts and the Terminal button work on macOS only. Everything else works on any system with Node.
- Type `/explain` in the box and a guide pal tells you everything it can do.
