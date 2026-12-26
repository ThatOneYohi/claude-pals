# Your pals on your phone

Open Claude Pals on your phone or tablet and carry on with the pals that run on your computer. This is optional: it is off until you switch it on, and everything else works without it.

It uses [Tailscale](https://tailscale.com), a free app (for [personal use](https://tailscale.com/pricing)) that makes a private network of your own devices. Claude Pals itself keeps listening on `127.0.0.1` only.

## Switch it on
On your computer, open **⚙️ Settings** and switch on **📱 Phone**. A window does the setup and shows what it needs from you, one step at a time. It goes on by itself when a step is done:

1. **Tailscale on your computer.** If it isn't there yet: install it, log in and switch it on.
2. **HTTPS.** The first time, one click on a page of Tailscale. This puts the name of your computer and your network in a [public list of certificates](https://tailscale.com/docs/how-to/set-up-https-certificates). Rename the computer in Tailscale first if its name says something private.
3. **Tailscale on your phone.** Install it and log in with the same account.
4. **Your phone.** Point its camera at the square, or type the code. A code works once, for 5 minutes.

To add or remove a phone later, press **📱 Your phones** below the switch.

To get an icon on your home screen, pick **Add to Home screen** in the browser's menu. On an iPhone, do that first and then type a code in the new app: it doesn't share the pairing with Safari.

## When your computer sleeps
Then your pals sleep too, and the phone says it can't reach your laptop. When the computer wakes up, the page connects again by itself, and what you were writing is still there.

To keep a Mac awake: plug it in and leave the lid open, then switch on **System Settings → Battery → Options → Prevent automatic sleeping on power adapter when the display is off**. The screen may go dark. For one evening, `caffeinate -s` in a terminal does the same until you press Ctrl+C.

## If it doesn't work
| You see | Try |
|---|---|
| The phone can't open the address | Is Tailscale on, on both? The very first visit can take half a minute |
| `forbidden` | The phone uses another Tailscale account. `~/.claude-pals/server.log` names the login that was refused |
| It asks for a code again | The phone was removed, or not used for 30 days. Make a new code |
| `access denied` on Linux | Run `sudo tailscale set --operator=$USER` once, then **Try again** |

## Lost your phone, or want to stop?
- **One phone:** press **📱 Your phones**, then **Remove**. It is out at once. For a lost phone, also remove it in the [Tailscale admin page](https://login.tailscale.com/admin/machines).
- **Everything:** switch off **📱 Phone**. Every phone is out at once, and Tailscale stops passing on the page. If Tailscale doesn't answer, Claude Pals says so and tries again every minute. Phones you added can come back when you switch it on again.

## Who can get in
From outside, a request needs all three: your exact address, your own Tailscale login (the one your computer is logged in with), and a phone you added. Such a phone can do what you can do at the computer: give pals work, approve commands and pick folders. So keep a lock on it. Removing a phone keeps it out from then on, but doesn't undo what it already did.

Only serve other apps on the same Tailscale address if you trust them. The switch picks a port they don't use, but browsers send the pairing of your phone to every port of an address.

A phone can't use the switch, add or remove phones, install an update, open a Terminal on your computer, or reach the tools pals use to message each other. The private link of your computer doesn't work from outside. This prevents accidents, but pals run as you: someone who can give them work could get around it. How this is checked is in [How it works](how-it-works.md#how-a-phone-gets-in).

**Never use `tailscale funnel`, port forwarding or another public tunnel for this page.** Someone who gets in can run commands on your computer. The switch never does, and it warns you when Funnel is on for this page.
