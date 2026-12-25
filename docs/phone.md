# Your pals on your phone

Open Claude Pals on your phone or tablet and carry on with the pals that run on your computer. It is off until you set it up.

[Tailscale](https://tailscale.com) makes a private network of your own devices. `tailscale serve` puts the page on that network over HTTPS. Claude Pals itself keeps listening on `127.0.0.1` only. Tailscale has a [free plan for personal use](https://tailscale.com/pricing).

**Never use `tailscale funnel`, port forwarding or another public tunnel for this.** Someone who gets in can run commands on your computer.

## Set it up once
1. Install Tailscale [on your computer and on your phone](https://tailscale.com/download). Log in with the same account on both, and switch it on.
2. In a terminal on your computer, run this (with your own port if you changed it):
   ```
   tailscale serve --bg 4747
   ```
   The first time it gives you a link to switch on HTTPS for your network. Then it shows your address, like `https://my-mac.tail1234.ts.net`.
   - `command not found` on a Mac? Use `/Applications/Tailscale.app/Contents/MacOS/Tailscale serve --bg 4747`.
   - HTTPS puts the name of your computer and your network in a [public list of certificates](https://tailscale.com/docs/how-to/set-up-https-certificates). Rename the computer in Tailscale first if its name says something private.
3. Add two lines to `~/.claude-pals/config`: that address, and the login you use for Tailscale. End the last line with Enter.
   ```
   PALS_REMOTE=https://my-mac.tail1234.ts.net
   PALS_REMOTE_USER=you@example.com
   ```
   Your login is in the Tailscale menu. If you log in with GitHub it looks like `name@github`.
4. Restart: `./launch.sh restart`. (Without `launch.sh`, set the two as environment variables, see [settings](settings.md).)
5. On your computer, open **⚙️ Settings**, then **📱 Phone**, and press **📱 Add my phone**. Point the phone's camera at the square, or open the address on the phone and type the code. A code works once, for 5 minutes.

To get an icon on your home screen, pick **Add to Home screen** in the browser's menu. On an iPhone, do that first and then type a code in the new app: it doesn't share the pairing with Safari.

## When your computer sleeps
Then your pals sleep too, and the phone says it can't reach your laptop. When the computer wakes up, the page connects again by itself, and what you were writing is still there.

To keep a Mac awake: plug it in and leave the lid open, then switch on **System Settings → Battery → Options → Prevent automatic sleeping on power adapter when the display is off**. The screen may go dark. For one evening, `caffeinate -s` in a terminal does the same until you press Ctrl+C.

## If it doesn't work
| You see | Try |
|---|---|
| The phone can't open the address | Is Tailscale on, on both? Does `tailscale serve status` show the address? |
| `forbidden` | The address or login in the config is not the right one. `~/.claude-pals/server.log` names the login that was refused. Restart after a change |
| Something in your settings is not right | **⚙️ Settings → 📱 Phone** says what |
| It asks for a code again | The phone was removed, or not used for 30 days. Make a new code |

## Lost your phone, or want to stop?
- **One phone:** **⚙️ Settings → 📱 Phone → Remove** on your computer. It is out at once. For a lost phone, also remove it in the [Tailscale admin page](https://login.tailscale.com/admin/machines).
- **Everything:** run `tailscale serve --https=443 off`, take the two lines out of the config, and restart.

## Who can get in
From outside, a request needs all three: your exact address, your own Tailscale login, and a phone you paired. A paired phone can do what you can do at the computer: give pals work, approve commands and pick folders. So keep a lock on it. Don't serve other apps on the same address: they would share it with your pals.

A phone can't add or remove phones, install an update, open a Terminal on your computer, or reach the tools pals use to message each other. The private link of your computer doesn't work from outside. How this is checked is in [How it works](how-it-works.md#how-a-phone-gets-in).
