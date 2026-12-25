#!/bin/bash
# Claude Pals launcher: starts the server if it isn't running, then opens it in your browser.
#   launch.sh           start (if needed) + open the page
#   launch.sh stop      stop the server
#   launch.sh restart   restart the server if it's on (starts it if not), then open the page. If a pal is busy or waiting for
#                       you, a restart would kill its task, so it asks first (a dialog from the Desktop app; --force skips the question)
#   launch.sh status    say whether it's running
#   launch.sh url       print the link (with your token)
#
# Settings (optional): put lines like  PET_MODE=edits  or  PET_CWD=/path/to/folder  or  PORT=4747
# in ~/.claude-pals/config.  PET_MODE: auto (default: Claude's auto mode decides, like your terminal; it only asks when it blocks something)
#                                     ask (strict: reads freely, Allow/No buttons for anything else) · edits (file edits are automatic, other things still ask) · readonly (never asks)
#   PET_TIRED: how full a pal's memory is, in %, when it looks burnt out (default 70)
#   PET_LOCATION: latitude,longitude for the real sunrise and sunset, like 31.78,35.22 (default: the main city of your time zone)
#   PALS_NO_UPDATE_CHECK=1: never look for a new version on GitHub
#   PALS_REMOTE and PALS_REMOTE_USER: your Tailscale address and login, to use the page on your phone (docs/phone.md)
# Env: PALS_NO_OPEN=1 skips opening the browser.

set -u
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOME_DIR="${PALS_HOME:-$HOME/.claude-pals}"
mkdir -p "$HOME_DIR" && chmod 700 "$HOME_DIR"
LOG="$HOME_DIR/server.log"

# Read the config file by hand (only these names) instead of sourcing it.
if [ -f "$HOME_DIR/config" ]; then
  while IFS='=' read -r k v; do
    case "$k" in PET_MODE|PET_CWD|PET_TIRED|PET_LOCATION|PALS_NO_UPDATE_CHECK|PALS_REMOTE|PALS_REMOTE_USER|PORT) [ -z "${!k:-}" ] && export "$k=$v" ;; esac
  done < "$HOME_DIR/config"
fi
PORT="${PORT:-4747}"

say() { # visible message even when started from a double-click (no terminal)
  if [ -t 1 ]; then echo "$1"; else osascript -e "display dialog \"${1//\"/\\\"}\" buttons {\"OK\"} default button 1 with title \"Claude Pals\"" >/dev/null 2>&1; fi
}

# A Finder-launched app gets a bare PATH, so borrow the one from your login shell (finds node via nvm, claude via brew).
SHELL_PATH=$(/bin/zsh -lic 'printf "\n__PALS_PATH__%s\n" "$PATH"' 2>/dev/null | sed -n 's/^__PALS_PATH__//p' | tail -1)
[ -n "$SHELL_PATH" ] && export PATH="$SHELL_PATH:$PATH"

# One private token, created once, so the link stays the same between launches.
TOKEN_FILE="$HOME_DIR/token"
[ -s "$TOKEN_FILE" ] || (umask 077; openssl rand -hex 16 > "$TOKEN_FILE")
TOKEN="$(cat "$TOKEN_FILE")"
URL="http://localhost:$PORT/?t=$TOKEN"

# 200 = running with our token · 401 = a Claude Pals server with another token · 000 = nothing there
probe() { curl -s -m 1 -o /dev/null -w '%{http_code}' "http://localhost:$PORT/events?t=$TOKEN"; }

listener_pid() { lsof -nP -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null | head -1; }

stop_server() {
  local pid; pid="$(listener_pid)"
  [ -n "$pid" ] || return 1
  # only ever stop our own server, never some other program that happens to use the port
  ps -p "$pid" -o command= | grep -q "server.mjs" || { say "Port $PORT is used by something that isn't Claude Pals, so I left it alone."; return 2; }
  kill "$pid"
  for _ in $(seq 1 20); do kill -0 "$pid" 2>/dev/null || return 0; sleep 0.25; done
  kill -9 "$pid" 2>/dev/null; return 0
}

# Names of pals that are working or waiting on you right now (a restart would cut their task short). Empty = all idle.
busy_pals() {
  curl -s -m 3 -N "http://localhost:$PORT/events?t=$TOKEN" 2>/dev/null | head -n 1 | sed 's/^data: //' | node -e '
    let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => {
      try { console.log(JSON.parse(s).pets.filter((p) => p.busy || (p.asks && p.asks.length)).map((p) => p.name).join(", ")); } catch {}
    });' 2>/dev/null
}

if [ "${1:-}" = restart ]; then
  if [ "$(probe)" = 200 ]; then
    busy="$(busy_pals)"
    if [ -n "$busy" ] && [ "${2:-}" != "--force" ]; then
      if [ -t 1 ]; then echo "Not restarting: $busy busy or waiting for you. Run '$0 restart --force' to restart anyway."; exit 1; fi
      choice=$(osascript -e "button returned of (display dialog \"$busy is busy or waiting for you. Restarting now would cut that task short.\" buttons {\"Cancel\", \"Just open the page\", \"Restart anyway\"} default button \"Just open the page\" cancel button \"Cancel\" with title \"Claude Pals\")" 2>/dev/null) || exit 0
      if [ "$choice" = "Just open the page" ]; then open "$URL"; exit 0; fi
    fi
    stop_server || exit 1
  fi
  set -- start   # now fall through to the normal start
fi

case "${1:-start}" in
  url) echo "$URL"; exit 0 ;;
  status) [ "$(probe)" = 200 ] && echo "running: $URL" || echo "not running"; exit 0 ;;
  stop) stop_server && echo "stopped" || echo "wasn't running"; exit 0 ;;
esac

state="$(probe)"
if [ "$state" = 401 ]; then # an older instance with a different token is in the way
  stop_server || exit 1
  state=000
fi

if [ "$state" != 200 ]; then
  [ "$state" = 000 ] || { say "Something else is using port $PORT."; exit 1; }
  command -v node >/dev/null || { say "I can't find node. Install it (or open a terminal once so your PATH is set up) and try again."; exit 1; }
  command -v claude >/dev/null || { say "I can't find the claude command. Install Claude Code and try again."; exit 1; }
  cd "$DIR" || exit 1
  PET_TOKEN="$TOKEN" PORT="$PORT" nohup node server.mjs >> "$LOG" 2>&1 < /dev/null &
  disown
  for _ in $(seq 1 30); do [ "$(probe)" = 200 ] && break; sleep 0.3; done
  [ "$(probe)" = 200 ] || { say "The server didn't start. Last log lines: $(tail -n 4 "$LOG" | tr '\n' ' ')"; exit 1; }
fi

[ -n "${PALS_NO_OPEN:-}" ] || open "$URL"
echo "Claude Pals: $URL"
