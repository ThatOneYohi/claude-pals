# Settings

Settings are environment variables. There are two ways to set them:

- **With `launch.sh`:** put `PET_MODE`, `PET_CWD`, `PET_TIRED`, `PET_LOCATION`, `PALS_NO_UPDATE_CHECK`, `PALS_REMOTE`, `PALS_REMOTE_USER` or `PORT` in `~/.claude-pals/config`, one per line, like `PET_MODE=ask`. Use full paths (`~` is not understood there) and end the last line with Enter, or it is skipped. An environment variable wins over the file.
- **With `node server.mjs`:** set them in front of the command, like `PET_MODE=ask node server.mjs`. The config file is not read.

Restart the server after a change.

| Name | Default | In the config file? | What it does |
|---|---|---|---|
| `PET_MODE` | `auto` | yes | How pals ask for permission, see below |
| `PET_CWD` | your home folder | yes | The default folder for new pals |
| `PET_TIRED` | `70` | yes | How full a pal's memory is, in percent, when it looks burnt out and asks for a vacation |
| `PET_LOCATION` | the main city of your time zone | yes | Where you are, as `latitude,longitude`, like `31.78,35.22`. Only used on your computer, to work out sunrise and sunset. Without it, computers that have no time zone list (like Windows) use the same times all year |
| `PORT` | `4747` | yes | The port of the page |
| `PET_TOKEN` | a new one each start | no | The private token in the link. `launch.sh` makes one and keeps it in `~/.claude-pals/token` |
| `PALS_HOME` | `~/.claude-pals` | no | Where pals, chats, rules, your themes, the manager's standards, paired phones and the config file are kept |
| `CLAUDE_BIN` | `claude` | no | The Claude Code command to run |
| `PALS_NO_UPDATE_CHECK` | not set | yes | Set it to `1` and Claude Pals doesn't check GitHub for a new version. Otherwise it runs `git fetch` in its own folder at the start and every 6 hours |
| `PALS_REMOTE` | not set | yes | The address `tailscale serve` shows, like `https://my-mac.tail1234.ts.net`, to use the page [on your phone](phone.md). Only an `https` address that ends in `.ts.net` works |
| `PALS_REMOTE_USER` | not set | yes | Your Tailscale login, like `you@example.com`. Needed with `PALS_REMOTE`: nobody else gets in |
| `PALS_NO_OPEN` | not set | no | Set it to `1` and `launch.sh` doesn't open the browser |

## `PET_MODE`
- `auto`: Claude's auto mode decides what is safe, and you only see what it blocks. If your Claude account has no auto mode and pals fail to start, use `ask`.
- `ask`: strict. Reading and searching just happen, everything else asks you with Allow / No buttons.
- `edits`: file edits are automatic, everything else still asks.
- `readonly`: never asks. What isn't already allowed is refused.

Any other value counts as `auto`.

## Only for testing
| Name | What it does |
|---|---|
| `PALS_NOTIFY_DRYRUN` | Prints desktop alerts in the server's output instead of showing them |
| `PALS_REMIND_MS` | Milliseconds before one "still waiting for you" reminder, instead of reminders at 3, 10 and 20 minutes |
