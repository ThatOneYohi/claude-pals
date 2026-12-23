# 🐾 Claude Pals

A cute local web page that replaces the Claude Code terminal. Every "pal" in the yard is a real Claude Code session working in a folder on your computer. Zero dependencies, nothing leaves your machine except what Claude Code itself sends.

## Let your AI set it up
Paste this into Claude Code, or any AI assistant that can run commands on your computer:

````text
Set up Claude Pals on this computer for me: https://github.com/ThatOneYohi/claude-pals
Do the steps yourself, and tell me in plain words when you need me to do something.

1. If the current folder is not already claude-pals, clone the repo into my home folder (or use the copy I already have). If it is private and you can't reach it, help me log in to GitHub, or ask me for a copy. Never ask me to paste a password or token in the chat.
2. Read README.md. Check that Node.js 18 or newer (`node --version`) and Claude Code (`claude --version`) are installed. If one is missing, ask me before installing it, and use the official installer.
3. Ask me to run `claude` once in a terminal and log in, if I haven't already.
4. There are no packages to install, so don't run npm install.
5. Ask if I want a "Start Claude Pals" file on my desktop. If I say yes, create it with the full path to the claude-pals folder, and don't overwrite a file that is already there:
   - Mac: `Start Claude Pals.command`, made executable with chmod +x, containing:
     #!/bin/bash
     exec "/full/path/to/claude-pals/launch.sh"
   - Windows: `Start Claude Pals.bat`, containing:
     @echo off
     cd /d "C:\full\path\to\claude-pals"
     node server.mjs
     pause
   - Linux: `start-claude-pals.sh`, made executable, which goes to the folder and runs `node server.mjs`.
6. Start it: `./launch.sh` on a Mac, `node server.mjs` in its own terminal window on Windows or Linux. Check that the printed link loads, then give me that link.
7. Finish by telling me how to start it, how to stop it (`./launch.sh stop` on a Mac, Ctrl+C in its window elsewhere), and that the link is private, so I shouldn't share it.

Don't change the app's code or my other Claude Code settings.
````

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

## Themes
Click **🎨 Theme** to switch between Meadow, Night, Beach and Autumn. A theme is one `.css` file, so making your own takes no code:

1. Copy [`themes/meadow.css`](themes/meadow.css) (it lists every setting) to `~/.claude-pals/themes/my-theme.css`.
2. Change the name in its first line, `/* Theme: My theme */`, and any colours you like. You can delete the lines you don't change.
3. Pick it in the 🎨 menu.

Save or replace the file and the open page changes by itself, with no restart. Your themes stay when you update the app. A file with the same name as a built-in theme (like `night.css`) is used instead of it.

For a picture in the sky, put it in the same folder and set `--backdrop: url('/themes/my-picture.jpg');`.

Only use theme files from people you trust: a theme can change or hide anything on the page, including the Allow / No buttons.

## Good to know
- Desktop alerts and the Terminal button work on macOS only. Everything else works on any system with Node.
- Type `/explain` in the box and a guide pal tells you everything it can do.

## Contributing
Ideas, bug reports and fixes are welcome. Open an issue, or fork the repo and send a pull request. Contributions are shared under the same license as the project.

## License
Copyright (c) 2026 ThatOneYohi. Free to use, change and share for noncommercial purposes under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). Commercial use needs separate permission from the copyright holder.
