// What the guide pal says when you type /explain. Written by hand (no Claude call, so it costs nothing and is always the same).
// Every new feature gets a TL;DR in both parts (the rule is in AGENTS.md).

// 1. The tour: the guide hops around the page and shows each part (public/tour.js plays it).
//    at: what to light up (a selector, or nothing) · demo: what happens there (see DEMOS in public/tour.js)
//    ifShown: skip this stop when its button is hidden (the manager is a big hand, or a button in a small window)
//    type: example messages that are typed in the box, never sent · acts: the poses for the "acts" demo
export const TOUR = [
  { text: "Hi! I'm your **guide**! 🐾 Every pal in this yard is a real Claude Code session, working in a folder on your computer. Come, I'll show you around!", demo: 'wave' },
  { at: '#form', text: 'It all starts here. Type a task, press **Go!** and a pal gets to work. You can paste or drop a **screenshot** here too (on a phone, tap **📷**).', demo: 'type', type: ['Fix the login bug', 'Tidy up my downloads folder'] },
  { at: '.dock', text: '**✨ New pal** brings in a fresh pal: pick its folder (**▾** lists the ones you used before), and its look is a surprise. **Ask** keeps talking to the pal you selected, and it remembers the conversation.', demo: 'newPal' },
  { text: 'You can see what a pal is doing by what it holds. **Watch me!**', demo: 'acts', acts: [['run', '💻 Running a command'], ['read', '📖 Reading files'], ['search', '🔍 Searching the code'], ['edit', '🔨 Editing files'], ['web', '🔭 Looking online']] },
  { at: '.tour-dock .askcard', text: 'When a pal needs your OK, a card like this pops up. This one is just for practice: **go on, press a button!**', demo: 'card' },
  { at: '#form', text: 'Pal still busy? Keep typing: your message waits for the current step. **⚡ Send now** interrupts it, and the red **✋ Stop** under a working pal ends the task.', demo: 'type', type: ['Also add a test for it', 'Wait, use the blue one'] },
  { at: '#wideBtn', ifShown: true, text: 'A lot to say? This little button, or the **Tab** key, opens a **big writing view**. **Esc** or a click outside makes it small again, and your text stays.', demo: 'write' },
  { at: '#wheel', text: 'Click a pal and its **wheel** opens: **💬 Chat**, **📜 Log**, a side question, **✋ Stop**, and more. Every action keeps its own place. Even faster: **press, move towards it and let go**. Click the pal in the middle to pet it!', demo: 'wheel' },
  { at: '#logpanel', text: 'The **📜 Log** is the whole conversation. A pal with **news** holds up a **flag** until you read it: **click the pal** to read it, and click again for its wheel. While the Log is open, a click on another pal shows the Log of that pal. My full guide is in here too.', demo: 'log' },
  { at: '#form', text: 'Type **/** for commands. **/btw** asks a quick side question without disturbing the work, and with **/summarize** the manager tells you in plain words what got done today and what needs you.', demo: 'type', type: ['/btw how is it going?', '/summarize', '/allowed'] },
  { at: '#wheel', text: "**🗂️ Group** keeps pals that belong together side by side, and **📣** at the bottom writes to all of them. **🪪 Card** shows how full a pal's memory is and what its work would cost. A pal that looks **burnt out** needs a vacation: one click on the button under it.", demo: 'wheel' },
  { at: '#wheel', text: "**🎈 Fun & more** turns the wheel: give a **🍰 Treat**, **Dress up** in what you already bought, rename its job, open a Terminal, or say bye. **👋 Say bye** removes a pal **for good**, so it always asks first, and warns you when the pal **isn't done yet**.", demo: 'more' },
  { text: "Pals with nothing to do take a nap and move into a **little house** on the left, or above the message box on a phone. A **mailbox** means there is unread mail. Click the house for the pal's wheel, to read its Log or wake it up. Zzz… oh! I'm awake!", demo: 'nap' },
  { text: "Pals can **help each other**: tell one to ask another, and a **paper plane** flies over. Type **@** to **tag** a pal or a whole group, so it knows who you mean. Is the other one at home? Then its house **lights up** and it **works from home** (**WFH**). Click the house and pick **📣 Call** to get it to the yard." },
  { at: '#manager', ifShown: true, text: '**👉 The manager** finds the right pal for a job. Describe the job, and it proposes one to three pals. You choose who to hire. A job with big separate parts can get a whole squad, hired with one click. Click the hand: **🤝 Hire**, **📋 Summary** for your day in short, **📏 Standards** for how you expect your pals to work, and all your **🗂️ Groups**.' },
  { at: '#managerBtn', ifShown: true, text: '**👉 The manager** finds the right pal for a job. Describe the job, and it proposes one to three pals. You choose who to hire. A job with big separate parts can get a whole squad, hired with one click. Tap **👉 Manager** behind our name: **🤝 Hire**, **📋 Summary** for your day in short, **📏 Standards** for how you expect your pals to work, and all your **🗂️ Groups**.' },
  { at: '.stats', text: 'Finished tasks earn **XP** and **🪙 coins**. The ❤️ bar is happiness: treats and petting cheer everyone up.', demo: 'coins' },
  { at: '#shop', text: 'Spend your coins in the **🎩 Shop**, the little building in the corner: hats, outfits, faces, even new laptops. Your pal stands in there too: point at something and see it on before you buy. How do I look?', demo: 'shop' },
  { at: '#logo', text: 'Psst, our name is a **portal** 🌀! Click it (on a phone: tap it, then **🌀 Worlds**) to travel to another **world**: the Yard, a **Robot Arcade**, the **Critter Trail** or the calm **Binary**. Your first world is free. The others cost 🪙 coins, each one more than the last, and you can **have a look** before you buy. The **menus** dress up too: the Log, Hire and the others look like the world you are in.' },
  { at: '#shop', text: 'The Shop has **🎨 Themes** too. They give your world another look, and the sky follows the time of day. Every world starts with one theme. Click another one to **have a look** before you buy it. Your own themes are free.', demo: 'theme' },
  { at: '#keysBtn', ifShown: true, text: 'Like the **keyboard**? You can do everything without the mouse: **arrows** go to what you see, **Enter** opens it, **Esc** closes it, and typing always lands in the message box. This button shows all the keys.' },
  { at: '#settingsMenu', text: 'Behind **⚙️ Settings** you turn on **alerts**, for a ping when a pal needs you or is done, even when you are looking at something else. You can switch the **weather** off there too. A **dot** on that button means there is a new **Claude Code**: press **⬆️ Update**, and all your pals use it from their next message. And when there is a new version of Claude Pals, a **🎁 Update available** sign shows up next to the logo: click it, and I can tell you the short story of what is new. **Update now** does the rest.', demo: 'settings' },
  { at: '#settingsMenu', text: 'Off to the couch? Your pals fit in your **pocket** 📱! Switch on **📱 Phone** behind **⚙️ Settings** and I set up a private way in, for the phones you add yourself. Not for you? Leave it off.', demo: 'settings' },
  { text: "That's everything! 🎉 Type **/explain** whenever you want to see me again. Have fun!", demo: 'party' },
];

// 2. The full guide, for reading in the guide's Log.

export const GUIDE = `# 🐾 Welcome to Claude Pals!

Hi! I'm the guide. Every pal in the yard is a real Claude Code session that works in a folder on your computer. You see what it is doing, answer its questions and keep an eye on all of them at once. Here is everything you can do.

## 🐶 Pals and tasks
- Type a task at the bottom and press **Go!**. With **✨ New pal** selected, a new pal hops over to do it. With **Ask (the pal's name)** selected, you keep talking to the same pal and it remembers the conversation.
- In **New pal** mode you can pick the **folder** the pal works in (**▾** lists the folders you used before, **×** takes one off the list), and its **look** is always a surprise (cat, dog, bunny or bear, girls and boys).
- Click a pal to select it and open its **wheel**, with everything you can do with it (see below). While the Log is open, or when the pal has unread messages, the first click shows its Log and the second one (or a double click) opens the wheel. **📜 Log** is the whole conversation, with answers shown as Markdown.
- When a pal has something new to tell you, a **number** next to its name shows how many messages you haven't read. Once it is done working it also holds up a **flag**, even during a nap, until you open its Log. Click the number to go there right away. A **New** line marks where the unread messages start.
- Up to 12 pals fit in the yard. If there are more than fit on screen, scroll the yard sideways (or use the mouse wheel).
- Every pal keeps its own **unsent message**: click another pal and the box shows what you were writing to that one. Come back and your text is still there. **✨ New pal** has its own too.
- The message box grows while you type. Want more room? The round **⤢** button in it (or **Tab**) opens a **big writing view**. Tab again, Esc, a click outside or sending the message makes it small again. **Option+Enter** (Alt+Enter) starts a new line.
- Paste or drop a screenshot into the box to send a picture along with your message. On a phone or tablet, tap **📷**.

## 🎡 The wheel
Click a pal, or its house, and its wheel opens around it. Clockwise from the top:
- **💬 Chat** puts you in the message box, writing to this pal. You can also just start typing.
- **📜 Log** opens the conversation. A number shows unread messages.
- **💭 Side question** starts a \`/btw\` question for you.
- **✋ Stop** ends what it is doing. There is also a red **✋ Stop** under every working pal, so you don't need the wheel for it.
- **🪪 Card**, **🗂️ Group** and **😴 Sleep** (or **☀️ Wake up**, or **📣 Call** when it works from home) are explained below.
- **🎈 Fun & more** turns to the second page: **🍰 Treat**, **🎩 Dress up**, **🏷️ Rename job**, **⌨️ Terminal**, **👋 Say bye** and the way back.

The middle of the wheel **pets** the pal. Every action keeps its own place, so your hand learns it: **press on the pal, move towards the action and let go** (with a mouse). What you can't use now is grey, and tells you why when you click it.

## ⌨️ Everything with the keyboard
You never need the mouse. Press **?** on a pal, or the **⌨️** button at the top, to see all the keys.
- **Arrows** go to what is there on the screen: up from the message box are the pals, above them the cards and the buttons at the top, and below the message box the Manager and the Shop. **Enter** opens what you are on, **Esc** closes it.
- **On a pal:** Enter opens its wheel, Space gives a quick look at its Log, and **1** to **9** jump to another pal. ↓ goes to its Stop or vacation button.
- **In the wheel:** the arrows aim, or press the number of an action to do it right away. **0** pets the pal.
- **In the Shop** (go to the building and press Enter): the arrows move between the items, Enter buys or puts one on, and Esc leaves.
- **Letters always go to the message box**, to the pal you are on.
- **In an empty message box:** ← and → switch between Ask, 📣 and New pal.

## 👀 What a pal is doing
A pal acts out its work, and the status line under its name says what it is up to:
- 💻 **Running** a command: it holds a laptop
- 📖 **Reading** files: it holds a book
- 🔍 **Searching** the code: it holds a magnifying glass
- 🔨 **Editing** files: it holds a hammer
- 🔭 **Looking online**: it holds a flashlight
- 💭 thinking, ⏳ waiting for something, 🙋 needs your OK, 🎉 all done, 😵 ran into a problem, 💤 napping

The small pals around a working pal are its **helpers** (sub-agents). Click one to see what it is doing.
The tag under the name is the pal's **role**: it gets a short title from its first job. Click the tag to rename it, or pick **🏷️ Rename job** in the wheel.

## 🙋 When a pal needs you
- Before it does something risky, a card with **Allow** / **No** pops up. **Always allow** remembers the choice for safe commands, so it stops asking.
- By default pals use Claude's **auto mode**, the same as your terminal: safe things just run and only what Claude blocks comes to you. Set \`PET_MODE=ask\` in \`~/.claude-pals/config\` if you want the strict version (\`edits\` and \`readonly\` also exist).
- When a pal asks you a question, answer it right on the card.
- Desktop alerts (in **⚙️ Settings** at the top right, macOS) tell you when a pal needs you or is done.

## ⌨️ While a pal works
- You can keep typing: the message is **queued** and sent after the current step.
- **⚡ Send now** (or Ctrl+Enter) interrupts the pal and sends it right away.
- **✋ Stop**, under the pal or in its wheel, stops the task. Its conversation stays.
- **⌨️ Terminal** (in the wheel, under **🎈 Fun & more**, macOS) opens a normal Claude in Terminal in that pal's folder (for logging in to MCP servers, for example).

## 👉 The manager
- Not sure who should do a job? Click the **pointing hand** in the bottom left corner (in a small window: the **👉** button at the top) and pick **🤝 Hire**, or type \`/manager\` and the job. The **▾** next to the folder lists the ones you used before.
- It looks at the job and the folder, checks online how experts do this kind of work, and proposes **one to three pals**. Each one says what it would do, why, and which **model** and effort it uses. More 💸 means a more expensive model.
- Open **See or change the prompt** to read exactly what the pal will be told. You can edit it, and change the model and effort.
- Press **🤝 Hire** on the one you like. It hops into the yard and starts right away. Nobody is hired without you.
- **🛡️ Squads**: one pal is the normal answer, and it can use its own helpers. Only when a job has two or three big parts that can be built at the same time, each with its own files, the manager proposes a **squad**. A line above the cards says why it is one pal or a squad.
- **🤝 Hire the squad** hires everyone at once, into a group of their own. They all get the same shared plan (open **🗺️ See or change the shared plan** to edit it) and only their own part of the job. In a git project each one is told to work on its own copy and branch. The **🚩 Lead** puts the parts together at the end and reports to you.
- Hiring a squad is also your OK that its members message each other. After 10 messages between two of them they pause until you say something, like all pals.
- A squad uses several times the tokens of one pal. **🧍 One pal instead** gives the whole job to one pal. Switching is free, and you can go back. If you want a squad, say so in the job: you get one if the job can be split.
- You can close the panel while it looks: a number on the hand tells you when it is done. Click the hand and **See who I found** to get back to it.
- **📏 Standards**, also around the hand, is where you write how you expect your pals to behave, sorted by **subject**. **👥 everyone** is for all pals. Add your own, like \`dev\` ("check sources against the standards from X") or \`qa\` ("follow the methodologies in Y"). The manager reads them before every new search and gives each candidate the ones that match its work, with the real tool names. Each card then lists **📏 From your standards**: what the manager says it took, and what it left out. Press **💾 Save** (or ⌘/Ctrl+Enter) for each subject. You get up to 12 subjects of your own, 4,000 characters each.
- The search itself uses a small amount of your Claude plan. The panel shows how much, at API prices.

### 📋 Today in short
- Click the hand and pick **📋 Summary**, or type \`/summarize\`. The manager tells you about the day in a few plain sentences, without technical words: **🙋 Needs you** first, then **✅ Done** and **⏳ Still going**. Pals you already said bye to count too.
- A name behind a line is the pal it is about. Click it to read its Log.
- Ask as often as you like: it writes a new one (with Haiku, the cheapest model) only when something happened since the last one. Can't it reach Claude? Then you get a simple list.

## 🪪 Information card
- Pick **🪪 Card** in a pal's wheel: a card next to it shows its **burn-out** (how full its memory is) and its **salary**: all the tokens it used, and what that would cost at API prices. With a Claude subscription you do not pay that per task.
- It also shows the model, how many jobs it did and since when it is here. Leave the card open and click another pal to compare.
- Side questions (\`/btw\`) and helpers count too. Job titles and \`/summarize\` do not.

## ✈️ Pals helping each other
- Pals can message each other. Just ask: "ask Biscuit what the API returns, then build the page for it". They can work in different folders.
- **Tag with @:** type \`@\` in the message box and start a name. Pick a pal or a group from the small list above it (↑↓, then Tab or Enter): pals are at the bottom, closest to your text, and groups have their own colour. In the box, the tag lights up once the name is right. The pal you write to then knows who you mean: the job and folder of each tagged pal, and who is in a tagged group.
- A tag alone sends nothing to the tagged pals. Say what you want, like "tell @Biscuit the API is ready" or "ask everyone in @Front end what is left".
- You see a **paper plane** fly across the yard, and both Logs show the message with **✈️ From** or **✈️ To**.
- The first message between two pals asks for your OK. After that those two can talk until the server restarts. **Always let pals message each other** stops the question for all pals (\`/allowed\` takes it back).
- A message can start work for the pal that gets it, and that uses your Claude plan like any other task.
- Two pals can send **10 messages**, then they pause until you say something to one of them. **✋ Stop** only ends what a pal is doing now: another pal can still write to it, and that wakes it up.
- A pal can't approve anything for another pal: the cards still come to you. In \`readonly\` mode pals can't send messages.

## 💬 Slash commands
Type \`/\` to see the list: your skills, commands and Claude's built-in ones.
- \`/btw question\` asks the selected pal a quick **side question** without interrupting its work. A little head pops up with the answer; click the head or its bubble to jump to it in the Log, also while the answer is still coming.
- \`/mcp\` lists the MCP servers a pal can use.
- \`/allowed\` shows everything you told pals to always allow. \`/allowed remove 3\` takes one back, \`/allowed clear\` forgets them all.
- \`/manager job\` asks the manager to find someone for a job.
- \`/explain\` calls me. \`/summarize\` asks the manager for **📋 Today in short**.

## 🏖️ Burn-out and vacations
- A long conversation fills up a pal's memory. When it is nearly full (70%, see \`PET_TIRED\` below) the pal looks **burnt out** and shows a **🏖️ Give vacation** button.
- Click it and the pal leaves with a sign. Meanwhile Claude sums up the conversation (\`/compact\`), and the pal comes back refreshed, with room for more. It remembers the summary, not every detail.
- Is the pal still working? Then the vacation is booked and starts after the task.
- You can also type \`/compact\` yourself, at any time. Add what matters most, like \`/compact keep the test results\`.
- If the memory gets completely full during a task, Claude does this by itself.

## 🏠 Sleeping, houses and saying bye
- A pal that is idle for a while takes a **nap**. After 2 minutes asleep it moves into its **little house** on the left (on a phone: in the row above the message box, swipe to see more), so the yard has room for pals that are working.
- **😴 Sleep** in its wheel sends a pal to its house right now.
- Click a napping pal or its house for its wheel: read the **📜 Log** (it keeps napping) or **☀️ Wake up** to continue the work. Sending it a message wakes it up too.
- **Working from home:** when another pal writes to a pal that is in its house, the **windows light up** with a **WFH** sign, and you see the pal's **shadow** while it works from there. After that it naps again. Click the house and choose **📣 Call** to bring it out, also in the middle of its work.
- A **mailbox** at the house means there are messages you haven't read. Every world has its own: a mailbox on a pole, a little screen, a mushroom or a plugged-in envelope, in the colours of your theme. Click it to read them.
- **👋 Say bye** (the last one in the wheel, under **🎈 Fun & more**) ends the session and removes the pal for good. It asks first, and warns you when the pal **isn't done yet**: it is working, waits for your answer, didn't finish its last task, or its last message mentions work left to do. The check is instant and free. It can miss something, so have a look at the Log when you are not sure.
- Pals and their chats are saved, so they are still here after a restart.

## 🗂️ Groups
- **🗂️ Group** in a pal's wheel puts it in a group (make one, rename it, change its colour, delete it).
- **🗂️ Groups** around the manager's hand lists all of them. Click a name there to write to everyone in it.
- Grouped pals stand together in a frame that fits the world, with the group's name on it. When they sleep, their houses sit together in a rectangle with the name.
- **📣 Write to everyone:** select a pal in a group (or a squad) and pick **📣** with the group's name, next to **Ask**. Your message goes to each of them: who is free starts on it, who is working reads it after the current step. Every one of them uses tokens to read it. Commands like \`/compact\` still go to one pal at a time.

## 🎩 Shop, coins and treats
- Finished tasks earn **XP** (levels) and **🪙 coins**. The ❤️ bar is happiness: a **🍰 Treat** (5 coins, in the wheel under **🎈 Fun & more**) and petting cheer up your pals.
- Click the **🎩 Shop** building in the bottom right corner to go in, and again to close it. In a small window there is a **🎩** button at the top instead.
- **🎩 Dress up** in a pal's wheel shows only what you already have.
- **Every world has its own shop** with its own things to wear, and a pal has one outfit per world. What you bought waits there until you come back.
- In the Yard it has three sections: **Body** (eyes, nose, mouth, fur, hair), **Wear** (hats, outfits, scarves, things for the back, buddies) and **Tools** (laptops, books, magnifying glasses, hammers, flashlights). The Robot Arcade and the Critter Trail sell their own things plus **Tools**, and each tool there has a few that are only in that world, under a heading of their own. A pal holds one of a kind at a time: the one for every world, or one from this world. Binary sells only its own. Every shop also has **🎨 Themes** for that world.
- **Some things are only for one kind of pal**, under a heading like "Only for cats". Every world has its own kinds: cats, dogs, bunnies and bears in the Yard, their bots in the Robot Arcade, the six critters on the Critter Trail (Teapuffs, Sockodiles and so on), and in Binary the shape of the eyes. The Shop shows what fits the pal you selected. In the Yard some hair styles are only for girls or boys. Items are for the pal you selected last. While the Shop is open, a click on another pal only selects it; click it again for its wheel. It stands at the top of the Shop (on a phone, right above it, and there you just tap what you want): point at an item (or go to it with the arrows) to see it on, and click to buy it or put it on.

## 🌀 Worlds
- Click the **Claude Pals** logo: a portal opens to the four worlds. (On a phone, tap the logo and then **🌀 Worlds**.) **🐶 The Yard** has cats, dogs, bunnies and bears. **🤖 Robot Arcade** is an old video game. **🌱 Critter Trail** is a path with little creatures. **⬜ Binary** shows only faces, for a calm screen: one line joins them all to the manager, and messages travel along it.
- Your **first world is free**. When you are new you pick it yourself, and you can look at each one first.
- The other worlds cost 🪙 coins: the first 100, the next 200, the last 400. **Have a look** shows a world for 30 seconds before you decide. What you bought stays yours.
- Your pals, their work, your coins and your groups are the same in every world. Only the look changes: the pals, their houses, the manager's hand, the shop, the menus and how messages fly over.
- Every menu fits its world: **bunting** in the Yard, an **arcade cabinet** for the robots, a **wooden frame** on the Critter Trail, and a thin line with a **blinking cursor** in Binary. The buttons stay in the same place and do the same thing. The colours come from your theme. If your computer is set to reduce motion, the menus open without moving.
- A pal that is on vacation leaves the screen, with a sign in its place that says where it went. In every world it goes somewhere else.
- With the keyboard: go up to the logo and press Enter, then use the arrows or Tab. Esc closes the portal.

## 🎨 Themes
- Themes live in the **🎩 Shop** under **🎨 Themes**. Click one that is yours to put it on.
- A world comes with its first theme. The others cost 🪙 60 each. Click one to look at it for 30 seconds, and get it if you like it. Theme files you make yourself are free.
- The **sky follows your computer's clock**: sunrise, day, sunset and night, with a sun and a moon. Sunrise and sunset change with the seasons, for the main city of your time zone (or your \`PET_LOCATION\`, see below). In the Night theme it is always night.
- A theme is one \`.css\` file. Put your own in \`~/.claude-pals/themes\` and it shows up in the Shop by itself. Replace or edit the file and the page changes right away.
- To start one, copy the first theme of a world from the \`themes\` folder of the app: \`meadow.css\`, \`city.css\`, \`islands.css\` or \`paper.css\`. It lists every setting.

## ⚙️ Settings
- The **⚙️** button in the top right corner (on a phone: behind the logo) has three switches: **🔔 Alerts** (a ping when a pal needs you or is done) and **🌦️ Weather** (made-up wind, rain and snow that come and go). The third one, **📱 Phone**, is explained below.
- **✳️ Claude Code** shows which version your pals use. When there is a newer one, the ⚙️ gets a **dot** and an **⬆️ Update** button shows up here. New pals start with the new version, and the pals you have use it from their next message, with everything they remember. Meanwhile, pals with nothing to do go out for a **promotion**, a **meetup**, or whatever fits your world, and come back with a badge. A pal that is working finishes its task with the old one. (Did you install Claude Code with npm or Homebrew? Then the button only works when nobody is working.)

## 📱 On your phone
- Open this page on your phone or tablet and carry on with the same pals: give them work, answer their cards, hire, shop and travel. It is off until you want it, and everything else works without it.
- Switch on **📱 Phone** in **⚙️ Settings**. It goes through **Tailscale**, a private network of your own devices, and sets that up by itself. When it needs you, like to install Tailscale or log in, the window says so and goes on when you are done.
- Then point the phone's camera at the square, or type the code. A code works once, for 5 minutes.
- Only phones you added get in, and only with your own Tailscale login. **📱 Your phones** below the switch adds another one, or removes one at once. Switching off **📱 Phone** closes the door for all of them. A phone you don't use for 30 days has to be added again.
- **By touch:** tap a pal for its wheel, swipe the yard sideways, and tap **Go!** to send (Enter starts a new line). The small **Claude Pals logo** opens your level, happiness and coins, and the buttons for the manager, the Shop, the worlds and the settings. A sign on it means something is waiting in there: **👉** the manager is done, **🎁** a new version, **✳️** a new Claude Code.
- Is your computer asleep? Then your pals are too, and the phone says so. It connects again by itself, and what you were writing is still there.
- Alerts, updates and Terminal stay on your computer. The phone itself doesn't get a ping when a pal needs you.

## 🎁 Updates
- When there is something new, a **🎁 Update available** sign shows up next to the logo. Click it to see what changed. Press **⬆️ Update now** and Claude Pals gets the new version and restarts by itself. The page comes back on its own, and your pals and their chats are kept. Press **🐾 Let the guide tell me** and I walk you through the changes, one short line at a time. The longer version is then in my Log. Nothing updates until you ask.
- While a pal is working or answering a \`/btw\` question, or the manager is looking for pals or writing your summary, you can't update: a restart would cut the work short. Point at the grey button to see what it is waiting for.
- Did you change the app's own files, or are you on another branch than \`main\`? Then it may leave your copy alone and say so. **Do it yourself** in the same card shows the commands.
- Updated, but still running the old version? Then the sign says **Restart to update**.
- Claude Pals checks GitHub when it starts and every 6 hours after that. It only works if you got the app with \`git clone\`. Set \`PALS_NO_UPDATE_CHECK=1\` to turn it off, also for Claude Code.

## 💡 Good to know
- The page fits every screen from **320 × 340** up. In an even smaller window a message says so; make the window bigger or zoom out, and everything is back where it was.
- Everything runs on your own computer. The page only talks to the server on \`127.0.0.1\`, or through your own Tailscale network if you use a phone (and loads its font from Google Fonts). The server checks GitHub for a new version.
- Settings go in \`~/.claude-pals/config\`: \`PET_MODE\`, \`PET_CWD\` (default folder), \`PET_TIRED\` (when pals burn out, in %), \`PET_LOCATION\` (like \`31.78,35.22\`, for sunrise and sunset), \`PALS_NO_UPDATE_CHECK\` and \`PORT\`, one per line like \`PET_MODE=ask\`. They are read when you start with \`launch.sh\`; with \`node server.mjs\`, set them as environment variables.
- Your pals' conversations and the "always allow" rules are saved in \`~/.claude-pals\`.

Have fun! 🎈 When you say \`/explain\` again I'll be right here.`;
