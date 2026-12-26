# 🐾 Claude Pals

A cute local web page that replaces the Claude Code terminal. Every "pal" in the yard is a real Claude Code session working in a folder on your computer. Zero dependencies, and nothing leaves your machine except what Claude Code itself sends (your own phone can join [if you switch that on](docs/phone.md), the page also loads its font from Google Fonts, and the server [looks for updates](docs/settings.md)).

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
It prints a link with a private token, like `http://localhost:4747/?t=…`. Open it once in each browser: it remembers the token and takes it out of the address bar. The token is new each start, unless you set `PET_TOKEN`.

On a Mac, `./launch.sh` starts it in the background and opens the page; `./launch.sh stop` stops it. It keeps the same link every time, so you can bookmark it.

When there is a new version, a **🎁 Update available** sign on the page shows what changed and updates with one click.

## Learn more
- **Everything the app can do:** click 📖 at the top for the guide book, or type `/explain` and a word.
- [Your pals on your phone](docs/phone.md): private, through Tailscale.
- [Settings](docs/settings.md): how pals ask for permission, the default folder, the port.
- [Themes](docs/themes.md): switch the look, or make your own.
- [How it works](docs/how-it-works.md): for people who want to change the code.
- [What changed](CHANGELOG.md)

## Good to know
- Desktop alerts and the Terminal button work on macOS only. Everything else works on any system with Node.
- Pals, chats and "always allow" rules are saved in `~/.claude-pals`.

## Contributing
Ideas, bug reports and fixes are welcome. Open an issue, or fork the repo and send a pull request. The working rules, for people and AI assistants, are in [AGENTS.md](AGENTS.md). Contributions are shared under the same license as the project.

## License
Copyright (c) 2026 ThatOneYohi. Free to use, change and share for noncommercial purposes under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). Commercial use needs separate permission from the copyright holder.
