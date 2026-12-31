// Every word of the guide, in one list: the first tour, the book (📖) and the tips. book.js and tour.js show them, npm test checks them.
//
// A feature is ONE entry in PAGES:
//   id     also its stamp: the code calls used('stop') when you press Stop, and the page gets its stamp
//   in     its chapter (see CHAPTERS) · icon · name: what you want to do, in your words
//   say    the answer, at most 25 words. Shown on the page, in search and next to the thing itself with "Show me"
//   more   the details, at most 5 lines. The whole page stays under 100 words
//   find   other words people may search for
//   at     what "Show me" lights up · demo: what happens there (DEMOS in tour.js) · type: example text for the "type" demo
//   tip    only for what you would miss: { when: a moment the code reports with moment('flag', …), at: where, text: at most 25 words }
//          stamped: true shows it to who has the stamp too, because it is about something else on that page
//   stamp  false: nothing to try, so no stamp
//   on     'computer': not there on a phone, so no stamp, tip or "Show me" on one
// When a feature gets a page, a tip or a stop is in AGENTS.md. Never raise a limit to make a test pass.

export const LIMITS = { stops: 5, stopWords: 25, tips: 8, tipWords: 25, sayWords: 25, pageWords: 100, more: 5, chapterPages: 10 };

// The first visit. A closed list: a new stop has to replace an old one.
export const TOUR = [
  { at: '#form', demo: 'practice', type: ['Fix the login bug'], do: 'practice', text: "Hi, I'm your **guide**! Every pal here is a real Claude Code session. Give me a task: press **Go!** (Just practice.)", then: "That's how all work starts. You can write to a pal again any time: it remembers." },
  { at: '.tour-dock .askcard', demo: 'card', do: 'practice', text: 'Before something risky, a pal **asks you first**. Go on, press a button. Nothing really runs.', then: 'You are the boss. Nothing blocked runs without your yes.' },
  { at: '.tour-guide', demo: 'clickme', do: 'wheel', text: 'Now **click me**! Everything you can do with a pal is in the wheel around it.', then: 'This is my **wheel**: chat, read the Log, ask, stop, and fun things too.' },
  { at: '#bookBtn', text: 'The rest is in the **guide book**. I come by with a tip when it helps. Have fun!' },
];

// What the guide says when it first comes by: to somebody new, and to who was here before there was a book
export const HELLO = {
  fresh: "Hi, I'm your **guide**! Shall I show you around? It takes less than a minute.",
  back: 'New: a **guide book**! What you already use has a stamp. The rest is there when you want it.',
};

export const CHAPTERS = [
  { id: 'work', icon: '✍️', name: 'Give work', say: 'Tell a pal what to do, and change your mind.', color: '#ff6fa8' },
  { id: 'care', icon: '👀', name: 'Follow along', say: 'See what they do, answer them, let them rest.', color: '#2ea6ea' },
  { id: 'team', icon: '🤝', name: 'Team up', say: 'More pals on one job.', color: '#8d6cf2' },
  { id: 'fun', icon: '🎈', name: 'Have fun', say: 'Coins, clothes and other worlds.', color: '#f2a01f' },
  { id: 'setup', icon: '⚙️', name: 'Set up', say: 'Alerts, your phone, updates and keys.', color: '#37aa6d' },
];

export const PAGES = [
  // ---------- Give work ----------
  { id: 'task', in: 'work', icon: '✍️', name: 'Give a pal a task', find: 'start ask go message send conversation continue', at: '#form', demo: 'type', type: ['Fix the login bug', 'Tidy up my downloads folder'],
    say: 'Pick a pal, type the task and press **Go!** It remembers the conversation, so a next message continues where you were.',
    more: ['Every pal keeps its own unsent text. Click another pal and yours is still there when you come back.', '**Shift+Enter** starts a new line. On a phone, Enter does that.'] },
  { id: 'newpal', in: 'work', icon: '✨', name: 'Bring in a new pal', find: 'add create folder directory project look session', at: '#seg', demo: 'new',
    say: 'Choose **✨ New pal**, type its first task and press **Go!** It starts fresh, in the folder you pick.',
    more: ['With the keyboard: **↑** on the first line, then **→**. Your text comes along.', '**▾** next to the folder lists the ones you used before.', 'Its look is a surprise, and some are rare.', 'There is room for 12 pals. Swipe or scroll the yard sideways to see them all.'] },
  { id: 'queue', in: 'work', icon: '⚡', name: 'Add something while it works', find: 'queue interrupt busy send now wait change mind', at: '#form', demo: 'type', type: ['Also add a test for it', 'Wait, use the blue one'],
    say: 'Just keep typing. Your message waits for the current step. **⚡ Send now** interrupts the pal and sends it right away.',
    more: ['**Ctrl+Enter** does the same as Send now.'] },
  { id: 'stop', in: 'work', icon: '✋', name: 'Stop a pal', find: 'cancel end abort halt kill', at: '.pal-stop', demo: 'busy',
    say: 'Press the red **✋ Stop** under a working pal. The task ends and the conversation stays.',
    more: ['It is also in the wheel.', 'Another pal can still write to it, and that wakes it up again.'] },
  { id: 'btw', in: 'work', icon: '💭', name: 'Ask something on the side', find: 'btw side question interrupt progress', at: '#wheel', demo: 'wheel',
    say: '**💭 Side question** in the wheel, or **/btw**, gets a quick answer without disturbing the work.',
    more: ['A little head pops up next to the pal with the answer. Click it to find it in the Log.'] },
  { id: 'picture', in: 'work', icon: '🖼️', name: 'Show a picture', find: 'screenshot image photo paste drop camera', at: '#form', demo: 'type', type: ['Why does this look wrong?'],
    say: 'Paste a screenshot in the message box, or drop a picture on the page. On a phone, tap **📷**.', more: [] },
  { id: 'wide', in: 'work', on: 'computer', icon: '⤢', name: 'Write something long', find: 'big writing view expand bigger input tab full screen', at: '#wideBtn', demo: 'wide',
    say: 'Press **Tab** or **⤢** in the message box for a big writing view. **Esc** makes it small again, and your text stays.', more: [],
    tip: { when: 'long', at: '#form', text: 'That is getting long! Press **Tab** or **⤢** for more room to write.' } },
  { id: 'commands', in: 'work', icon: '💬', name: 'Use commands and skills', find: 'slash skill mcp allowed explain summarize manager compact terminal', at: '#form', demo: 'type', type: ['/btw how is it going?', '/summarize', '/allowed'],
    say: 'Type **/** to see them all: your skills, your own commands and the ones built in to Claude Pals.',
    more: ['**/btw** asks on the side, **/compact** gives a pal a vacation.', '**/manager** finds someone for a job, **/summarize** tells about today, **/update** about a group.', '**/allowed** shows what pals may always do, and takes it back.', '**/mcp** lists the MCP servers. To log in to one, use **⌨️ Terminal** in the wheel (Mac).', '**/explain** opens this book.'] },

  // ---------- Follow along ----------
  { id: 'wheel', in: 'care', icon: '🎡', name: 'Open the wheel', find: 'menu actions click pal pet rename job flick', at: '#wheel', demo: 'wheel',
    say: 'Click a pal, or its house. Everything you can do with it opens around it. The middle pets it.',
    more: ['Every action keeps its place. With a mouse: press on the pal, move towards the action and let go.', 'Something grey can\'t be used now. Click it to hear why.', '**🎈 Fun & more** has treats, dressing up, its job title, Terminal and Say bye.', 'With the Log open or news to read, the first click shows the Log. Click again for the wheel.'] },
  { id: 'ok', in: 'care', icon: '🙋', name: 'When a pal needs your OK', find: 'permission approve allow deny always card question risky safe', at: '.tour-dock .askcard', demo: 'card',
    say: 'A card pops up with **Allow** and **No**. Questions are answered on the card too.',
    more: ['Safe things just run. You only see what Claude\'s auto mode blocks.', '**Always allow** remembers your yes for that kind of thing. **/allowed** takes it back.', 'Want to be asked more often? See **Settings file**.'],
    tip: { when: 'third-ok', stamped: true, text: 'The same question again? **Always allow** remembers your yes. Type **/allowed** to take it back.' } },
  { id: 'log', in: 'care', icon: '📜', name: 'Read what it said', find: 'log conversation answer unread flag number news mailbox history', at: '#logpanel', demo: 'log',
    say: 'The **📜 Log** is the whole conversation. A pal that holds up a **flag** has news: click it to read.',
    more: ['The number is how many messages you haven\'t read. A **New** line shows where they start.', 'While the Log is open, click another pal to read that one.'],
    tip: { when: 'flag', text: 'See the **flag**? That pal has something to tell you. Click it to read the Log.' } },
  { id: 'acting', in: 'care', icon: '🔨', name: 'See what it is doing', find: 'status laptop book hammer helper subagent agents working', demo: 'acts', stamp: false,
    say: 'A pal acts out its work, and the line under its name says it in words.',
    more: ['💻 runs a command · 📖 reads · 🔍 searches', '🔨 edits files · 🔭 looks online · 🙋 needs you', 'The small pals around it are its **helpers**. Click one to see what it does.'] },
  { id: 'day', in: 'care', icon: '📋', name: 'Get today in short', find: 'summary summarize report day done what happened todo to-do list checklist tick note leftover hand over', at: '#manager, #managerBtn',
    say: 'Type **/summarize**. The manager tells you in plain words what is done, and what is open becomes your own list to tick off.',
    more: ['Also under the pointing hand, as **📋 Summary**. Click a name to read that pal\'s Log: your note is in the message box, ready to send.', 'Ticks and **📝 Notes** stay when you ask again, and are on your phone too.', '**👉 Hand over** is for a task no pal is on. The manager finds one, and you choose.', 'Asking uses the cheapest model, and only when something changed. Ticks and notes are free.'] },
  { id: 'house', in: 'care', icon: '🏠', name: 'Naps and little houses', find: 'sleep wake nap home wfh call window light', at: '.house', demo: 'house',
    say: 'A pal with nothing to do takes a nap in its little house. Send it a message and it is back, with everything it knew.',
    more: ['Click the house for its wheel, to read the Log or to **☀️ Wake up**.', '**😴 Sleep** in the wheel sends a pal home now.', 'Lights on and **WFH**? Another pal wrote to it and it works from home. **📣 Call** brings it out.'],
    tip: { when: 'homed', text: '**{pal}** went home for a nap. Nothing is lost: click the house, or just send a message.' } },
  { id: 'vacation', in: 'care', icon: '🏖️', name: 'Burn-out and vacations', find: 'memory full context compact tired burnt tokens exhausted', at: '.vac', demo: 'tired',
    say: 'A pal with a nearly full memory looks burnt out. **🏖️ Give vacation** sums up the conversation, and it comes back fresh.',
    more: ['It remembers the summary, not every detail.', 'To keep something for sure, type **/compact** and say what, like **/compact keep the test results**.', 'Still working? Then it leaves after the task.'],
    tip: { when: 'tired', text: "**{pal}**'s memory is almost full. A **vacation** makes room. It remembers a summary, not every detail." } },
  { id: 'card', in: 'care', icon: '🪪', name: 'See what a pal costs', find: 'card salary tokens price money model usage memory', at: '#wheel', demo: 'wheel',
    say: '**🪪 Card** in the wheel shows how full its memory is, its model, and what its work would cost at API prices.',
    more: ['With a Claude subscription you don\'t pay that per task.', 'Leave it open and click another pal to compare.'] },
  { id: 'bye', in: 'care', icon: '👋', name: 'Say bye to a pal', find: 'delete remove retire quit close', at: '#wheel', demo: 'more',
    say: '**👋 Say bye**, under **🎈 Fun & more** in the wheel, removes a pal and its conversation **for good**.',
    more: ['It asks first, and warns you when the pal isn\'t done yet. That check can miss something, so look at the Log when in doubt.', 'Only need room? A nap does that too.'] },

  // ---------- Team up ----------
  { id: 'manager', in: 'team', icon: '👉', name: 'Let the manager find someone', find: 'hire manager candidate prompt model effort hand', at: '#manager, #managerBtn',
    say: 'Click the **pointing hand**, pick **🤝 Hire** and describe the job. The manager proposes one to three pals. You choose.',
    more: ['Each one says what it would do and which model it uses. More 💸 is a more expensive model.', 'You can read and change its prompt before you hire.', 'Close the panel while it looks. A number on the hand tells you when it is done.', 'The search uses a little of your Claude plan. The panel shows how much.'] },
  { id: 'squad', in: 'team', icon: '🛡️', name: 'Hire a squad', find: 'team shared plan parallel several workflow approve designer architect dev qa role', at: '#manager, #managerBtn',
    say: 'For a job with big separate parts, the manager proposes a **squad**: two to four pals, with a plan of who does what and when.',
    more: ['Click a pal in the plan to pick its model, effort and prompt.', 'Tick **Wait for my OK** at a step you want to see first.', '**💬 Change something** works your own words into the plan.', 'It uses several times the tokens of one pal. **🧍 One pal instead** switches for free.', 'The manager adds an architect, designer or QA when needed. You can also ask.'] },
  { id: 'flow', in: 'team', icon: '➡️', name: 'Follow the workflow', find: 'steps order waits next stopped approve ok done', at: '.gtag, .hg-name, #manager, #managerBtn',
    say: 'Click the **name of a squad** to see its steps. A pal starts by itself when the steps before its own are done.',
    more: ['A dot on the name: a step needs you. When a pal asks something, the next one does not start.', '**💬 Change something** works your words into the steps by itself. Telling a pal works too.', 'Tick **Wait for my OK** at any step that is not done.', 'When QA finds something, it looks again after the fix.', 'Until its first task, you can change the model on the **🪪 Card** of a pal.'] },
  { id: 'standards', in: 'team', icon: '📏', name: 'Set your standards', find: 'rules behave quality subject preferences', at: '#manager, #managerBtn',
    say: 'Under the hand, **📏 Standards** is where you write how you expect pals to work. The manager uses them for everyone it hires.',
    more: ['Write them for everyone, or per subject, like *dev* or *qa*.', 'Each candidate\'s card shows what it took from them.'] },
  { id: 'talk', in: 'team', icon: '✈️', name: 'Let pals ask each other', find: 'message mail paper plane help together', at: '#form', demo: 'type', type: ['Ask @Biscuit what the API returns'],
    say: 'Just say it: "ask Biscuit what the API returns". A **paper plane** flies over, and the answer comes back.',
    more: ['You approve the first message between two pals.', 'After 10 messages they pause until you say something.', 'It uses your Claude plan, like any task. A pal can\'t approve anything for another pal.'] },
  { id: 'tag', in: 'team', icon: '🏷️', name: 'Tag a pal with @', find: 'mention at name group', at: '#form', demo: 'type', type: ['Use the colours @Mochi picked'],
    say: 'Type **@** and pick a name. The pal you write to then knows who you mean, and what that one is working on.',
    more: ['Groups can be tagged too.', 'A tag alone sends nothing to the other pal. Say what you want, like "tell @Mochi it is ready".'],
    tip: { when: 'name', at: '#form', text: 'Do you mean the pal? Type **@{pal}** and this one knows who that is and what it does.' } },
  { id: 'group', in: 'team', icon: '🗂️', name: 'Make a group', find: 'groups together write everyone colour', at: '#wheel', demo: 'wheel',
    say: '**🗂️ Group** in the wheel puts pals that belong together side by side. Then **📣** at the bottom writes to all of them.',
    more: ['Everyone who gets the message uses tokens to read it.', '**🗂️ Groups** under the hand lists them all.'] },
  { id: 'crew', in: 'team', icon: '🚩', name: 'See how a group is doing', find: 'group report update status next flow pass on finished work waiting leader', at: '.gtag, .hg-name, #manager, #managerBtn',
    say: 'Click the **name of a group**. You see what waits for you, what comes next and who does what.',
    more: ['Opening it wakes nobody. **🔄 Update**, or **/update**, asks only the pals that are working.', 'Answer a question right there, also in your own words.', '**🤝 Pass it on** gives finished work to a pal that waits for it. The switch below lets the group do that itself, after an update.', 'A dot on the name: somebody finished a task since the report.'] },

  // ---------- Have fun ----------
  { id: 'coins', in: 'fun', icon: '🪙', name: 'Earn coins', find: 'xp level happiness heart treat pet', at: '.stats',
    say: 'Finished tasks earn **XP** and **🪙 coins**. A **🍰 Treat** or some petting keeps the ❤️ up.',
    more: ['A treat costs 5 coins. It is in the wheel, under **🎈 Fun & more**.'] },
  { id: 'shop', in: 'fun', icon: '🎩', name: 'Dress up your pals', find: 'shop buy hat outfit clothes laptop face hair', at: '#shopfront, #shopBtn',
    say: 'Walk into the **🎩 Shop**, the little building in the corner. Your pal tries on what you point at, before you buy.',
    more: ['It dresses the pal you selected last.', 'Some things are only for cats, dogs, bunnies or bears.', '**🎩 Dress up** in the wheel shows only what you already have.'],
    tip: { when: 'afford', at: '#shopfront, #shopBtn', text: 'You have enough coins for a first hat! The **Shop** is open. Trying on is free.' } },
  { id: 'worlds', in: 'fun', icon: '🌀', name: 'Travel to another world', find: 'portal robot arcade critter trail binary yard logo calm', at: '#logo',
    say: 'Click our **name** at the top left. It is a portal to four worlds. Your pals and their work come along.',
    more: ['On a phone: tap it, then **🌀 Worlds**.', 'The first is free. The others cost 100, 200 and 400 coins, and you can look around for 30 seconds first.', '**⬜ Binary** is the calm one: only faces.', 'Every world has its own shop and clothes.'] },
  { id: 'themes', in: 'fun', icon: '🎨', name: 'Change the look', find: 'theme sky night day colours css sun weather', at: '#shopfront, #shopBtn',
    say: 'The Shop sells **🎨 Themes** for 60 coins. Click one to try it for 30 seconds.',
    more: ['The sky follows your clock, with the real sunrise and sunset.', 'Themes you make yourself are free: put a .css file in ~/.claude-pals/themes.', 'Tired of the rain? Switch off **🌦️ Weather** in ⚙️ Settings.'] },

  // ---------- Set up ----------
  { id: 'alerts', in: 'setup', on: 'computer', icon: '🔔', name: 'Get a ping', find: 'alerts notification sound desktop', at: '#settingsMenu', demo: 'settings',
    say: 'Switch on **🔔 Alerts** in **⚙️ Settings**. You get a notification when a pal needs you or is done, also when you are in another app.', more: ['Only on your computer, not on your phone.'] },
  { id: 'limit', in: 'setup', icon: '😴', name: 'Keep some usage for yourself', find: 'usage limit percent weekly 5 hour five reset pause rest quota plan stop', at: '#settingsMenu', demo: 'settings',
    say: 'Switch on **😴 Usage limit** in **⚙️ Settings**. Above your percentage pals rest, and they carry on by themselves after the reset.',
    more: ['The 5-hour and the weekly limit of your plan each have a number. Both start at 90%.', 'Messages you send meanwhile wait for them. **/summarize** says what each one stopped on.', 'In a hurry? **Keep working anyway** lifts it until the reset.', 'Usage is checked every minute, so it can end a little above your number.', 'Claude you use elsewhere counts too.'] },
  { id: 'phone', in: 'setup', icon: '📱', name: 'Use your phone', find: 'mobile tablet tailscale qr code remote pair', at: '#settingsMenu', demo: 'settings',
    say: 'Switch on **📱 Phone** in **⚙️ Settings** and point your camera at the square. Same pals, from the couch.',
    more: ['It goes through **Tailscale**, a private network of your own devices. The window helps you set it up.', 'Only phones you added get in. **📱 Your phones** removes one.', 'Your computer has to be awake.', 'You don\'t get pings on the phone.'] },
  { id: 'updates', in: 'setup', icon: '🎁', name: 'Get the newest version', find: 'update new version restart claude code git', at: '#settingsMenu', demo: 'settings',
    say: 'A **🎁** next to our name means a new Claude Pals. A dot on **⚙️** means a new Claude Code. One click updates either.',
    more: ['Nothing updates until you ask. Pals and chats are kept.', 'Claude Pals waits until nobody is working. It has to come from *git clone*.', 'Did it leave your copy alone? **Do it yourself** in the card shows the commands.'] },
  { id: 'keys', in: 'setup', on: 'computer', icon: '⌨️', name: 'Use only the keyboard', find: 'keyboard shortcut arrows enter esc tab', at: '#keysBtn',
    say: 'Arrows go to what you see, **Enter** opens it, **Esc** closes it, and letters land in the message box.',
    more: ['Press **?** on a pal, or **⌨️** at the top, for every key.', '**1** to **9** jump to a pal. In the wheel they press an action.'] },
  { id: 'guide', in: 'setup', icon: '📖', name: 'Stamps, tips and the tour', find: 'help guide explain tutorial book switch off annoying reward', at: '#settingsMenu', demo: 'settings', stamp: false,
    say: 'What you use gets a stamp in this book. All stamps of a chapter earn you **🪙 10**.',
    more: ['A tip comes by once, when something is new to you. **💡 Tips** in ⚙️ Settings switches them off.', '**🐾 Take the tour**, below every chapter, shows you around again.', 'In the box, **/explain** and a word opens a page, like **/explain phone**.'] },
  { id: 'config', in: 'setup', icon: '🔧', name: 'Settings file', find: 'config PET_MODE PET_CWD PET_TIRED PORT environment variable strict readonly', stamp: false,
    say: 'How often pals ask, the default folder and the port are in **~/.claude-pals/config**.',
    more: ['**PET_MODE=ask** asks for everything but reading. **readonly** never asks and changes nothing new.', 'Restart Claude Pals after a change.', 'All settings are in **docs/settings.md**.'] },
  { id: 'private', in: 'setup', icon: '🔒', name: 'What stays on your computer', find: 'privacy data local server saved chats', stamp: false,
    say: 'Claude Pals runs on your own computer. Pals, chats and your rules are saved in **~/.claude-pals**.',
    more: ['The page only talks to that, or to your phone through your own Tailscale network. Its letters come from Google Fonts.', 'It looks on GitHub for a new version. **PALS_NO_UPDATE_CHECK=1** switches that off.'] },
];
