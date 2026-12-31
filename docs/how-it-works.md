# How it works

A small Node server runs Claude Code in the background and shows each session as a pal on a web page.

```
page (public/)  -- POST /api/... -->  server.mjs  -- JSON lines on stdin -->  claude -p  (one per working pal)
                <-- /events ---------             <-- JSON lines on stdout --
```

## The parts
- `server.mjs`: serves the page, runs Claude Code, keeps the pals and saves them.
- `rules.mjs`: decides which commands can get an "Always allow" rule, and which ones a rule covers.
- `mail.mjs`: the two tools pals use to message each other, as a small MCP server on `/mcp`.
- `manager.mjs`: looks for pals that fit a job: the manager's instructions and the models it can choose.
- `flow.mjs`: the workflow of a squad: checks the steps, has them read once, and writes what a pal hears when it is its turn.
- `report.mjs`: writes the manager's summary of the day for `/summarize`.
- `group.mjs`: the words for how a group is doing, and for passing on finished work.
- `todos.mjs`: keeps your to-do list from the summary, and writes the job when you hand items over.
- `leftovers.mjs`: sees if a pal still has something open, for the summary and for Say bye, without asking Claude.
- `limits.mjs`: asks Claude Code how much of your plan is used, and says when your usage limit is reached.
- `pay.mjs`: adds up the tokens a pal used.
- `themes.mjs`: finds theme files and notices changes.
- `place.mjs`: finds roughly where you are, for the sunrise and sunset.
- `update.mjs`: asks git if there is a newer version on GitHub, and gets it when you press Update now.
- `claude.mjs`: which Claude Code pals use, and a newer one when you press the button. Every task starts `claude` again and continues the saved session, so nothing has to restart.
- `remote.mjs`: decides who may come in from outside, and pairs phones.
- `tailscale.mjs`: sets up Tailscale when you flip the 📱 Phone switch.
- `public/`: the page. `app.js` runs it, `guide.js` has every word of the guide, `book.js` draws the guide book with its stamps and the tips, `tour.js` walks the guide over the page, `pet.js` draws the pals, `md.js` shows Markdown, `sky.js` moves the sky with the clock, `weather.js` makes up the weather, `shopfront.js` opens the shop building, `helpers.js` puts helpers around their pal, `plane.js` throws the paper planes, `info.js` shows the information card, `manager.js` draws the manager and its panel, `report.js` its summary of the day, `group.js` how a group is doing, `beside.js` puts cards next to their pal, `news.js` shows the update sign, `wheel.js` draws the action wheel around a pal or the manager, `keys.js` does everything with the keyboard, `portal.js` is the portal behind the logo, `settings.js` is the window behind ⚙️, `away.js` puts up the sign of a pal on vacation, `phone.js` pairs a phone and makes room for its keyboard, `qr.js` draws the square for its camera, `toosmall.js` says so when the window is too small. `worlds.js` draws whatever world you are in, from one drawing file per world (`world-yard.js`, `world-robot.js`, `world-trail.js`, `world-bin.js`), and `items.js` lists what each world sells and what a world costs, with `kinds.js` for what only one kind of pal can wear. `face.js` (eyes, hair, tools…) and `tags.js` (finds the `@` tags in a message) are used by both the page and the server.
- `launch.sh`: starts and stops the server on a Mac.

## What happens when you send a task
1. The page posts it to `/api/task`. The server starts `claude -p` in the pal's folder, continuing its earlier session if it has one.
2. Claude reports each step as a line of JSON. The server turns it into an event, and every open page gets it through `/events`.
3. If Claude needs permission, the question becomes a card. Your answer goes back on the same stdin, so stdin stays open until the task ends.
4. What the pal says is marked unread in the server's log. When a page really shows it to you, it posts to `/api/read`, and every open page drops the mark.
5. Pals and chats are saved to `state.json` in the data folder.

## How the guide knows when to help
`public/guide.js` is one list of pages. The book, the search, "Show me", the tips and the stamps all come from it, so a new feature is one entry there. The rest of the page tells the guide two things (`book.js`): `used('stop')` where a feature does its work, which stamps its page, and `moment('flag', …)` when something happens that a page has a tip about. A tip shows once, at most one a minute, and only when nothing else is open. It never shows for something you used or read about. What you tried is part of your save, so your phone and your computer show the same stamps. `npm test` checks that every page can get its stamp, every tip has its moment, and nothing grows past its limit.

## How pals message each other
Every pal's Claude starts with this server as an extra MCP server, with the tools `list_pals` and `message_pal`. A key per pal, passed in the environment, tells the server who is writing. `message_pal` returns right away. The message starts a new task for a pal that is free, or is queued for one that is busy, marked as coming from a pal and not from you. An answer travels back the same way, so no pal ever waits for another and they can't block each other. An `ask` permission rule makes Claude bring the first message to you as a card, and the server checks the approval again before it delivers.

When you tag a pal or a group with `@`, the server adds a short note below your message for Claude: who each tag is, with job and folder. The Log keeps only what you typed. A tag does not send anything by itself and does not replace your OK.

**📣** sends your message to every pal in a group. The server delivers it to each one as a normal message from you, with a note that the others have it too, so they don't pass it on.

## How the manager hires
The manager is not a pal but one short Claude run that ends with a list of candidates in a fixed format, and one line on why it is one pal or a team. It has its own small prompt, no MCP servers and only tools to read and search, so it starts with a fraction of what a normal session loads. It runs with `--restricted`, which keeps its file tools inside the folder of the job: a web page it reads can't talk it into opening your other files. The search lives in the server's memory, so every open page shows it, and it is gone after a restart. The pal you hire is a normal session, started with the model, effort and instructions of its candidate. Those are saved with the pal, so it keeps them when it continues later. Pals you make yourself use your own Claude Code settings.

Your standards are kept by subject in `standards.json` in the data folder, and read again for every search. They go to the manager on standard input with the job, each subject between its own markers, so they can't be taken for a command-line flag or change the tools and the answer format. The manager decides which subjects match each candidate's work and rewrites those for its prompt. The hired pal never sees the standards themselves. With standards, the answer format gets one extra list per candidate, shown on its card: what the manager says it used and left out. It is not checked and not part of the pal's prompt.

### The summary of the day
`/summarize` is a second short run, with Haiku and no tools. The server gives it a record of the day: finished tasks from the journal, and what the pals in the yard are doing. It fills in a fixed form (a headline, what needs you, done, still going) with a limit for each list, so the answer stays short. The prompt in `report.mjs` asks for plain words. The server saves the last report in `state.json` and gives the same one again as long as the record of the day didn't change. Ticks and notes are not part of that comparison, so they never cause a new run.

**Your list.** What needs you and what is still going are not part of the report: they are items in `state.json`, kept by `todos.mjs`. Claude words them anew each time, so the server decides what stays, never Claude:

- **Matching.** The next run gets your list with an id for each item, and can only answer with ids that exist. Without an id, the same words match. An item of one pal never matches a point about another pal in the yard. An item you did something with keeps its own words.
- **Nothing is lost.** What you ticked, unticked, noted or handed over stays, also when a report leaves it out. If a match fails, you see an item twice instead of losing one. Items you never touched go when a new report leaves them out, except those without a pal in the yard: they stay a week.
- **Ticked items** are not raised again, unless the words are the same and the pal worked since. They go after 30 days, or when there are more than 200.
- **Saving.** The page gets its answer when the change is on the disk. A note that changed on another page is not overwritten: you see both first.
- **Notes are data.** They go into the prompt quoted, on one line, and the prompt says they are never instructions.

**Tasks no pal is on.** **Hand over** fills in the manager's own job form with the items you picked, your notes, and the last two tasks and answers of the pal that left, as long as the journal still has them (a week). Nothing starts until you press the button there. Whoever you hire becomes the pal of those items. Two other ways were turned down:

- *A new pal for each item* is simple, but every pal reads the project again and takes one of the places in the yard.
- *One pal for all, with subagents* skips the search, but then the page has to guess the model and effort, and you see no plan first.

The manager costs one extra search. For that it picks the model, writes a better job, and can still advise subagents or a squad. A pal works in one folder, so items from different folders are handed over one folder at a time.

### One pal or a squad
The same run also decides whether the job takes one pal or a team (a "squad" on the page), so there is no extra call to Claude. One pal is the default, because a team costs several times as much and a pal can already give work to its own subagents. The manager proposes a team of two to four, as few as it can, only when every part is a big job with its own files and an interface that can be written down first. Parts may wait for each other. The rule is in the prompt in `manager.mjs`.

It splits by part of the product, or by specialty when one follows the other: an architect when the job makes choices that are hard to change later and the project doesn't settle them yet, a designer when nothing shows how something new should look, a dev, and QA when the job builds or changes how money, personal data, access rights or data that can't be restored are handled. The prompt names those signs because "when mistakes are expensive" was too vague: refunds and a customer data move got no QA. A small fix there stays with one pal. Every handover loses context, so there is no specialist for anything else, and a dev tests its own work. QA repairs nothing: it lists what is wrong, and the dev, who knows the code, fixes it in the last step. If you name the roles, you get those. Four is the most: an architect, a designer, a dev and QA cover most jobs, and every extra pal reads the project again, adds a handover and makes the plan harder to follow. One pal can do several steps.

- **The answer stays short.** Members use the same format as candidates. What they all need (the goal and the interface between the parts) is written once, in `team.plan`.
- **The server checks the split** (`teamProblem`). If the plan is missing, two members would change the same path, or the manager gave a member that works beside another one Haiku or low effort (its own sign that the part is small; a specialist in a line may have a short step), the parts become one pal's job and the card says why. A path with a pattern like `*` counts as everything from there on. **One pal instead** uses the same function (`asSolo`): it joins the parts and takes the strongest model and effort among them.
- **Hiring is all or nothing.** The server creates every member, puts them in a new group (if there is room for one) and approves messages between them, and only them. Like every approval between pals, that is gone after a restart, and then a first message asks you again.
- **Nobody leads.** A leader would have to read every message of the others in its own conversation. The workflow is data, and the server follows it.

### The workflow of a squad
The manager writes the steps in the same run: who does it, "done when", what it waits for, and if you want to look at the result. Everything is in `group.flow` in `state.json`, and the rules are in `flow.mjs`.

- **Plain code checks first** (`cleanSteps`): every step has a pal, every pal has a step, and nobody waits in a circle. If the steps can't be used, everybody does its own part at once and the first pal puts it together (`simpleSteps`).
- **One look by somebody else** (`reviewFlow`): a short Haiku run without tools compares the steps with your job and may add or reorder some. It runs once, and once more for every change you ask for. Two that keep correcting each other would cost tokens every round, and you read the plan anyway. What it adds is done before the last step (`keepLast`). If it fails, the plan stays as it was and the page says so.
- **Who starts** (`goOn`): a step starts when all the steps before it are done and its pal is free. No model decides that. Who waits has no session yet, so it costs nothing.
- **What it hears** (`flowBrief`, `stepMessage`): the first time the plan, the steps, how to work together and its own part. Each time the step, and the last answers of the others it waited for. Members are told to use their own worktree and branch in a git repository; nothing forces them to. Shared files, merging and the one pull request belong to the pal with the last step.
- **When it is done:** a pal ends its answer with the line `STEP DONE`. The server takes that line out. Without it the step waits for you, so a pal that asks something never starts the next one. A step with your OK waits for you too.
- **A change while it runs** (`changeFlow`, `mergeSteps`): you say it in the panel, or to a pal, that passes it on with a line `PLAN CHANGE:`. So only a real change costs a run, not every message. A short Haiku run works it in, nobody approves it, and nobody new starts in those seconds. Plain code guards the rest: only steps that did not start can change, a step that Haiku forgets stays, your ticks stay, and the last step stays last. A pal hears the change when its next step starts. After five changes from pals in a row, the next one waits for you.
- **Two looks at most** (`checkAgain`): a pal that checks the others and finds something adds the line `NOT GOOD YET`. After the fix the server gives it one more step to look again, and your OK moves to after that look. If it is still wrong, you decide. Without that limit two pals could keep correcting each other.
- **When it goes wrong:** a pal that you stop, that fails or that was cut off by a restart leaves its step stopped. If it said bye, you decide whether to go on without it. Nothing after it starts until then.

## How a group reports and passes on work
No pal leads a group, and the group has no session of its own. A leader would have to read its whole conversation again for every report, and its memory would fill up with the work of others. So the group is data: its last report is in `state.json`, and a short Haiku run without tools writes a new one, like the summary of the day.

- **What it reads:** what each pal was asked, what it said last, and what the server knows about it. Of a long answer it gets the start and the end, because the end says what is left. The same record gives the same report, without a new run.
- **Who is asked:** an update asks only pals that are working, as a message they read after their step. It waits a minute at most, and then uses what is known. The others would only repeat their last answer, and waking a pal means reading its whole conversation. **Ask everyone** does it anyway. What a pal answers here is marked as `status`: it earns nothing, is not in the journal and is never passed on.
- **Passing on:** Claude proposes who waits for whose work. The server checks it, and checks again when it sends: both are in the group, the first one finished without an error, the other one is free, and this work was not sent to it before. The waiting pal gets the answer from the Log, so the one that finished is not woken. The message says that it is a report and not an order from you.
- **No loops:** a report never starts by itself. Passing on by itself is a switch per group, off by default, and only runs right after an update.
- Your answer to a question goes to the pal as a normal message, with the question above it.

## How a salary is counted
Claude reports the tokens and cost of the whole session with every result, also after a session is resumed. So the server keeps the latest report instead of adding them up. When a session starts over, the old total is kept and counting goes on from there.

## How a pal burns out
Every answer from Claude says how many tokens it read, and every result says how many fit. The server compares the two and marks the pal as tired. A vacation is a normal run with `/compact` as the message; Claude's own messages say when it starts and ends. When Claude compacts by itself in the middle of a task, the page shows that as a vacation too.

## How a usage limit pauses pals
With the limit switched on, the server starts a bare `claude` once a minute while pals work and asks it `get_usage`, the numbers behind `/usage`. No message goes to a model. When a pal starts after a quiet time, it asks right away. It counts everything on your account, and it can end a little above your number, because usage grows between two checks.

- **Pausing** interrupts every pal like Stop does. What it was doing, the messages it had not read and everything new wait in `pet.waiting`, which is saved, so a restart loses nothing. A cut-off command may have done part of its work, so the pal is told to check that first.
- **The reset:** the server looks again after the reset time and every 5 minutes before it. Pals only go on when the usage really is below the limit, you change the limit or switch it off, or you press **Keep working anyway**, which lifts it until that reset.
- **What still runs:** a search of the manager that had started already finishes. `/summarize` works too, because you ask for it and it is tiny. Its record says what each paused pal stopped on, and the server adds any paused pal that Claude left out.
- **No answer:** `get_usage` is an internal part of Claude Code and can change. After three failed checks pals keep working and ⚙️ Settings says that the limit doesn't work. Pals that are paused already wait until the reset time first.
- With an API key there are no such limits, so the setting is hidden.

## How worlds work
A world is a set of drawings (`public/world-….js`), a style sheet and a shop list in `items.js`. A theme file says which world it is for with `--world`, so the choice of a theme is also the choice of a world, and the page can switch without a reload. Pals, chats, groups and coins know nothing about worlds: only what a pal wears is kept per world. The server keeps which worlds and themes you own and the last theme you used in each world. It takes the coins itself and refuses a world or a theme you don't own, so looking around never changes what is saved.

The menus are styled once, in `public/menus.css`, with `--m-` values for the frame, the title bar, the corners and the motion. A world only sets those values in its own style sheet and adds an ornament or two. A new menu gets the look of every world when it uses the classes `panel` or `gmenu`, with `loghead` or `gm-head` for its title.

## How a phone gets in
The phone gets the same page as the computer; `phone.css` has everything for small screens and fingers. [Tailscale Serve](phone.md) takes the HTTPS request and passes it on to `127.0.0.1`. `remote.mjs` then puts every request on one of two sides:

- **Laptop:** no proxy header at all, and `localhost` as Host and Origin. Serve adds `X-Forwarded-*` to everything, so a visitor who sends `Host: localhost` is still a visitor. Data and actions need the token.
- **Phone:** the Host and Origin of your own Tailscale address, over HTTPS, and your login in `Tailscale-User-Login`. Serve removes that header when a visitor sends it and fills in the real one. Funnel never sets it, so it is refused. Data and actions need the cookie of a paired phone; the token is ignored.

The switch finds out both. It asks `tailscale status` for the name of this computer and who is logged in, runs `tailscale serve --bg`, and keeps the answer in `phone.json`. When it needs you (to install Tailscale, log in, or allow HTTPS), it says so on the page and looks again every 3 seconds while a page is open. It takes a port nothing else uses, so it never replaces something you serve yourself, and switching off removes only its own line. It writes down where that line is before making it, so a line that could not be removed is tried again later, also after a restart.

Anything else gets a 403. Pairing trades a code from the laptop for a random key in a cookie that scripts can't read. The server only keeps its hash, in `phones.json`. The code is in the part of the link after `#`, which browsers don't send, and it goes out of the address bar right away. Other machines in your Tailscale network count as the same site for cookies, so the Origin and `Sec-Fetch-Site` are checked too. `/mcp`, updates, Terminal and managing phones only work from the laptop.

A page can be asleep in a pocket while a pal finishes. So the server adds the XP and coins, and tells every open page when they change.

## Why it is like this
- **The prompt is sent as JSON on stdin**, so it can never be read as a command-line flag.
- **`/btw` asks a throw-away copy of the session**, so the real task isn't disturbed. It starts Claude with the same settings, because the saved conversation (the prompt cache) is only reused when they are identical.
- **"Always allow" is strict on purpose.** A command that can't be read with certainty is never offered a rule, so it keeps asking.
- **Desktop alerts come from the server, not the browser**, so they work with the browser hidden or closed.
- **`md.js` never uses `innerHTML`**, so nothing a pal writes or quotes can add code to the page.
- **The server only listens on `127.0.0.1`**, needs the token (or a paired phone) for data and actions, and checks where requests come from, so other websites can't control your pals.
- **Pals don't get the token** in their environment, so a pal can't simply use it to approve its own cards. That is a hurdle, not a wall: a pal runs as you, and could read the file where `launch.sh` keeps the token.
- **An update is new lines in `CHANGELOG.md` on `main`**, not every commit. So there are no version numbers to keep, and changes nobody notices stay quiet.
- **Updating only moves `main` forward** (`git merge --ff-only`), so it never touches work of your own. Then `launch.sh restart` starts the new server. If you started the server by hand, it starts its own replacement in the same terminal window, with the same link.
- **The guide is written by hand**, so it costs nothing and is always the same.
- **The guide is not a pal.** It takes no place in the yard, works when nobody is there yet, and shows things on itself instead of changing your pals.
