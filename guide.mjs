// What the guide pal says when you type /explain. Written by hand (no Claude call, so it costs nothing and is always the same).
// Every new feature gets a TL;DR in both parts (the rule is in AGENTS.md).

// 1. The tour: the guide hops around the page and shows each part (public/tour.js plays it).
//    at: what to light up (a selector, or nothing) · demo: what happens there (see DEMOS in public/tour.js)
//    ifShown: skip this stop when its button is hidden (Terminal is macOS only)
//    type: example messages that are typed in the box, never sent · acts: the poses for the "acts" demo
export const TOUR = [
  { text: "Hi! I'm your **guide**! 🐾 Every pal in this yard is a real Claude Code session, working in a folder on your computer. Come, I'll show you around!", demo: 'wave' },
  { at: '#form', text: 'It all starts here. Type a task, press **Go!** and a pal gets to work. You can paste or drop a **screenshot** here too.', demo: 'type', type: ['Fix the login bug', 'Tidy up my downloads folder'] },
  { at: '.dock', text: '**✨ New pal** brings in a fresh pal: pick its folder (**▾** lists the ones you used before), and its look is a surprise. **Ask** keeps talking to the pal you selected, and it remembers the conversation.', demo: 'newPal' },
  { text: 'You can see what a pal is doing by what it holds. **Watch me!**', demo: 'acts', acts: [['run', '💻 Running a command'], ['read', '📖 Reading files'], ['search', '🔍 Searching the code'], ['edit', '🔨 Editing files'], ['web', '🔭 Looking online']] },
  { at: '.tour-dock .askcard', text: 'When a pal needs your OK, a card like this pops up. This one is just for practice: **go on, press a button!**', demo: 'card' },
  { at: '#form', text: 'Pal still busy? Keep typing: your message waits for the current step. **⚡ Send now** interrupts it, and **✋ Stop** ends the task.', demo: 'type', type: ['Also add a test for it', 'Wait, use the blue one'] },
  { at: '#logpanel', text: 'Click a pal to open its **📜 Log**: the whole conversation. A pal with **news** holds up a **blue flag** until you read it. My full guide is in here too.', demo: 'log' },
  { at: '#form', text: 'Type **/** for commands. **/btw** asks a quick side question without disturbing the work, and **/summarize** tells you what got done today.', demo: 'type', type: ['/btw how is it going?', '/summarize', '/allowed'] },
  { at: '#termBtn', ifShown: true, text: "**⌨️ Terminal** opens a normal Claude in your Terminal, in this pal's folder. Handy for things that need a real terminal, like logging in to MCP servers." },
  { at: '#groupBtn', text: '**🗂️ Group** keeps pals that belong together side by side, inside a frame with a name and a colour. Click one of them and pick **📣** at the bottom to write to the whole group at once.' },
  { at: '#infoBtn', text: "**🪪 Card** shows how full a pal's memory is and what its work would cost. A pal that looks **burnt out** needs a vacation: one click, and it comes back refreshed." },
  { at: '#sleepBtn', text: "Pals with nothing to do take a nap and move into a **little house** on the left. A **mailbox** means there is unread mail. Click the house to read the log or wake the pal up. Zzz… oh! I'm awake!", demo: 'nap' },
  { text: "Pals can **help each other**: tell one to ask another, and a **paper plane** flies over. Type **@** to **tag** a pal or a whole group, so it knows who you mean. Is the other one at home? Then its house **lights up** and it **works from home** (**WFH**). Click the house to call it to the yard." },
  { at: '#manager', ifShown: true, text: '**👉 The manager** finds the right pal for a job. Describe the job, and it proposes one to three pals. You choose who to hire. A job with big separate parts can get a whole squad, hired with one click. Under **📏 Standards** you write how you expect your pals to work.' },
  { at: '#homeBtn', text: "**👋 Say bye** ends a pal's session and removes it **for good**. It asks you to click twice, so you never lose a pal by accident. For a short break, use Sleep.", demo: 'wave' },
  { at: '.stats', text: 'Finished tasks earn **XP** and **🪙 coins**. The ❤️ bar is happiness: a **🍰 Treat** cheers everyone up.', demo: 'coins' },
  { at: '#shop', text: 'Spend your coins in the **🎩 Shop**, the little building in the corner: hats, outfits, faces, even new laptops. How do I look?', demo: 'shop' },
  { at: '#themeMenu', text: '**🎨 Theme** changes the whole page, and the sky follows the time of day. You can add your own theme as well.', demo: 'theme' },
  { at: '#notifyBtn', text: 'Turn on **alerts** and you get a ping when a pal needs you or is done, even when you are looking at something else. And when there is a new version of Claude Pals, a **🎁 Update available** sign shows up next to the logo: click it, and I can tell you the short story of what is new. **Update now** does the rest.' },
  { text: "That's everything! 🎉 Type **/explain** whenever you want to see me again. Have fun!", demo: 'party' },
];

// 2. The full guide, for reading in the guide's Log.

export const GUIDE = `# 🐾 Welcome to Claude Pals!

Hi! I'm the guide. Every pal in the yard is a real Claude Code session that works in a folder on your computer. You see what it is doing, answer its questions and keep an eye on all of them at once. Here is everything you can do.

## 🐶 Pals and tasks
- Type a task at the bottom and press **Go!**. With **✨ New pal** selected, a new pal hops over to do it. With **Ask (the pal's name)** selected, you keep talking to the same pal and it remembers the conversation.
- In **New pal** mode you can pick the **folder** the pal works in (**▾** lists the folders you used before, **×** takes one off the list), and its **look** is always a surprise (cat, dog, bunny or bear, girls and boys).
- Click a pal to select it and open its **📜 Log**: the whole conversation, with answers shown as Markdown.
- When a pal has something new to tell you, a **blue number** shows how many messages you haven't read. Once it is done working it also holds up a **flag**, even during a nap, until you open its Log. A **New** line marks where the unread messages start.
- Up to 12 pals fit in the yard. If there are more than fit on screen, scroll the yard sideways (or use the mouse wheel).
- Every pal keeps its own **unsent message**: click another pal and the box shows what you were writing to that one. Come back and your text is still there. **✨ New pal** has its own too.
- The message box grows while you type. Want more room? **Drag the top edge** of the menu upwards, or click it to switch between big and small. **Option+Enter** (Alt+Enter) starts a new line.
- Paste or drop a screenshot into the box to send a picture along with your message.

## 👀 What a pal is doing
A pal acts out its work, and the status line under its name says what it is up to:
- 💻 **Running** a command: it holds a laptop
- 📖 **Reading** files: it holds a book
- 🔍 **Searching** the code: it holds a magnifying glass
- 🔨 **Editing** files: it holds a hammer
- 🔭 **Looking online**: it holds a flashlight
- 💭 thinking, ⏳ waiting for something, 🙋 needs your OK, 🎉 all done, 😵 ran into a problem, 💤 napping

The small pals around a working pal are its **helpers** (sub-agents). Click one to see what it is doing.
The tag under the name is the pal's **role**: it gets a short title from its first job. Click the tag to rename it.

## 🙋 When a pal needs you
- Before it does something risky, a card with **Allow** / **No** pops up. **Always allow** remembers the choice for safe commands, so it stops asking.
- By default pals use Claude's **auto mode**, the same as your terminal: safe things just run and only what Claude blocks comes to you. Set \`PET_MODE=ask\` in \`~/.claude-pals/config\` if you want the strict version (\`edits\` and \`readonly\` also exist).
- When a pal asks you a question, answer it right on the card.
- Desktop alerts (🔔 **Alerts** button, macOS) tell you when a pal needs you or is done.

## ⌨️ While a pal works
- You can keep typing: the message is **queued** and sent after the current step.
- **⚡ Send now** (or Ctrl+Enter) interrupts the pal and sends it right away.
- **✋ Stop** stops the task. Its conversation stays.
- **⌨️ Terminal** opens a normal Claude in Terminal in that pal's folder (for logging in to MCP servers, for example).

## 👉 The manager
- Not sure who should do a job? Click the **pointing hand** in the bottom left corner (in a small window: the **👉 Manager** button) and pick **🤝 Hire**, or type \`/manager\` and the job.
- It looks at the job and the folder, checks online how experts do this kind of work, and proposes **one to three pals**. Each one says what it would do, why, and which **model** and effort it uses. More 💸 means a more expensive model.
- Open **See or change the prompt** to read exactly what the pal will be told. You can edit it, and change the model and effort.
- Press **🤝 Hire** on the one you like. It hops into the yard and starts right away. Nobody is hired without you.
- **🛡️ Squads**: one pal is the normal answer, and it can use its own helpers. Only when a job has two or three big parts that can be built at the same time, each with its own files, the manager proposes a **squad**. A line above the cards says why it is one pal or a squad.
- **🤝 Hire the squad** hires everyone at once, into a group of their own. They all get the same shared plan (open **🗺️ See or change the shared plan** to edit it) and only their own part of the job. In a git project each one is told to work on its own copy and branch. The **🚩 Lead** puts the parts together at the end and reports to you.
- Hiring a squad is also your OK that its members message each other. After 10 messages between two of them they pause until you say something, like all pals.
- A squad uses several times the tokens of one pal. **🧍 One pal instead** gives the whole job to one pal. Switching is free, and you can go back. If you want a squad, say so in the job: you get one if the job can be split.
- You can close the panel while it looks: a number on the hand tells you when it is done. Click the hand and **🤝 Hire** to get back to it.
- **📏 Standards**, in the same menu, is where you write how you expect your pals to behave, sorted by **subject**. **👥 everyone** is for all pals. Add your own, like \`dev\` ("check sources against the standards from X") or \`qa\` ("follow the methodologies in Y"). The manager reads them before every new search and gives each candidate the ones that match its work, with the real tool names. Each card then lists **📏 From your standards**: what the manager says it took, and what it left out. Press **💾 Save** (or ⌘/Ctrl+Enter) for each subject. You get up to 12 subjects of your own, 4,000 characters each.
- The search itself uses a small amount of your Claude plan. The panel shows how much, at API prices.

## 🪪 Information card
- Select a pal and click **🪪 Card**: a card next to it shows its **burn-out** (how full its memory is) and its **salary**: all the tokens it used, and what that would cost at API prices. With a Claude subscription you do not pay that per task.
- It also shows the model, how many jobs it did and since when it is here. Leave the card open and click another pal to compare.
- Side questions (\`/btw\`) and helpers count too. Job titles and \`/summarize\` do not.

## ✈️ Pals helping each other
- Pals can message each other. Just ask: "ask Biscuit what the API returns, then build the page for it". They can work in different folders.
- **Tag with @:** type \`@\` in the message box and start a name. Pick a pal or a group from the small list above it (↑↓, then Tab or Enter): pals are at the bottom, closest to your text, and groups have their own colour. The pal you write to then knows who you mean: the job and folder of each tagged pal, and who is in a tagged group.
- A tag alone sends nothing to the tagged pals. Say what you want, like "tell @Biscuit the API is ready" or "ask everyone in @Front end what is left".
- You see a **paper plane** fly across the yard, and both Logs show the message with **✈️ From** or **✈️ To**.
- The first message between two pals asks for your OK. After that those two can talk until the server restarts. **Always let pals message each other** stops the question for all pals (\`/allowed\` takes it back).
- A message can start work for the pal that gets it, and that uses your Claude plan like any other task.
- Two pals can send **10 messages**, then they pause until you say something to one of them. **✋ Stop** only ends what a pal is doing now: another pal can still write to it, and that wakes it up.
- A pal can't approve anything for another pal: the cards still come to you. In \`readonly\` mode pals can't send messages.

## 💬 Slash commands
Type \`/\` to see the list: your skills, commands and Claude's built-in ones.
- \`/btw question\` asks the selected pal a quick **side question** without interrupting its work. A little head pops up with the answer; click the bubble to jump to it in the Log.
- \`/mcp\` lists the MCP servers a pal can use.
- \`/allowed\` shows everything you told pals to always allow. \`/allowed remove 3\` takes one back, \`/allowed clear\` forgets them all.
- \`/manager job\` asks the manager to find someone for a job.
- \`/explain\` calls me. \`/summarize\` collects what was done today.

## 🏖️ Burn-out and vacations
- A long conversation fills up a pal's memory. When it is nearly full (70%, see \`PET_TIRED\` below) the pal looks **burnt out** and shows a **🏖️ Give vacation** button.
- Click it and the pal leaves with a sign. Meanwhile Claude sums up the conversation (\`/compact\`), and the pal comes back refreshed, with room for more. It remembers the summary, not every detail.
- Is the pal still working? Then the vacation is booked and starts after the task.
- You can also type \`/compact\` yourself, at any time. Add what matters most, like \`/compact keep the test results\`.
- If the memory gets completely full during a task, Claude does this by itself.

## 🏠 Sleeping, houses and saying bye
- A pal that is idle for a while takes a **nap**. After 2 minutes asleep it moves into its **little house** on the left, so the yard has room for pals that are working.
- **😴 Sleep** sends a pal to its house right now.
- **Click a napping pal or its house** for a small menu: **View logs** (it keeps napping; a blue number means unread messages), **Wake up** to continue the work, or **Say bye** (click twice). Sending it a message wakes it up too.
- **Working from home:** when another pal writes to a pal that is in its house, the **windows light up** with a **WFH** sign, and you see the pal's **shadow** while it works from there. After that it naps again. Click the house and choose **📣 Call to the yard** to bring it out, also in the middle of its work.
- A **mailbox** at the house means there are messages you haven't read.
- **👋 Say bye** (click twice) ends the session and removes the pal for good.
- Pals and their chats are saved, so they are still here after a restart.

## 🗂️ Groups
- **🗂️ Group** puts the selected pal in a group (make one, rename it, change its colour, delete it).
- Grouped pals stand together inside a dashed frame with the group's name on top. When they sleep, their houses sit together in a dashed rectangle with the name.
- **📣 Write to everyone:** click a pal in a group (or a squad) and pick **📣** with the group's name, next to **Ask**. Your message goes to each of them: who is free starts on it, who is working reads it after the current step. Every one of them uses tokens to read it. Commands like \`/compact\` still go to one pal at a time.

## 🎩 Shop, coins and treats
- Finished tasks earn **XP** (levels) and **🪙 coins**. The ❤️ bar is happiness: a **🍰 Treat** (5 coins) cheers up your pals.
- Click the **🎩 Shop** building in the bottom right corner to go in, and again to close it. In a small window there is a Shop button in the bottom menu instead.
- It has three sections: **Body** (eyes, nose, mouth, fur, hair), **Wear** (hats and outfits) and **Tools** (laptops, books, magnifying glasses, hammers, flashlights).
- Some items are only for one kind of pal (cats, dogs, bunnies, bears) and some hair styles are only for girls or boys. Items are for the pal you have selected.

## 🎨 Themes
- The **🎨 Theme** button changes how the whole page looks.
- The **sky follows your computer's clock**: sunrise, day, sunset and night, with a sun and a moon. Sunrise and sunset change with the seasons, for the main city of your time zone (or your \`PET_LOCATION\`, see below). In the Night theme it is always night.
- A theme is one \`.css\` file. Put your own in \`~/.claude-pals/themes\` and it shows up in the menu by itself. Replace or edit the file and the page changes right away.
- To start one, copy \`themes/meadow.css\` from the app's folder: it lists every setting.

## 🎁 Updates
- When there is something new, a **🎁 Update available** sign shows up next to the logo. Click it to see what changed. Press **⬆️ Update now** and Claude Pals gets the new version and restarts by itself. The page comes back on its own, and your pals and their chats are kept. Press **🐾 Let the guide tell me** and I walk you through the changes, one short line at a time. The longer version is then in my Log. Nothing updates until you ask.
- While a pal is working or answering a \`/btw\` question, or the manager is looking for pals, you can't update: a restart would cut the work short. Point at the grey button to see what it is waiting for.
- Did you change the app's own files, or are you on another branch than \`main\`? Then it may leave your copy alone and say so. **Do it yourself** in the same card shows the commands.
- Updated, but still running the old version? Then the sign says **Restart to update**.
- Claude Pals checks GitHub when it starts and every 6 hours after that. It only works if you got the app with \`git clone\`. Set \`PALS_NO_UPDATE_CHECK=1\` to turn it off.

## 💡 Good to know
- Everything runs on your own computer. The page only talks to the server on \`127.0.0.1\` (and loads its font from Google Fonts). The server checks GitHub for a new version.
- Settings go in \`~/.claude-pals/config\`: \`PET_MODE\`, \`PET_CWD\` (default folder), \`PET_TIRED\` (when pals burn out, in %), \`PET_LOCATION\` (like \`31.78,35.22\`, for sunrise and sunset), \`PALS_NO_UPDATE_CHECK\` and \`PORT\`, one per line like \`PET_MODE=ask\`. They are read when you start with \`launch.sh\`; with \`node server.mjs\`, set them as environment variables.
- Your pals' conversations and the "always allow" rules are saved in \`~/.claude-pals\`.

Have fun! 🎈 When you say \`/explain\` again I'll be right here.`;
