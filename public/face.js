// The face shop: eyes, noses, mouths, skin and hair. Shared by the page (what to draw and sell) and the server (what a pal may wear).
// 'skin' is the fur: a colour, and for some also a coat pattern drawn on the face.
// Ids without a species are for every pal. Ids that start with a species (cat_slit) are only for that kind of pal.
// Hair styles can also be for girls only (girl: true) or boys only (boy: true); the rest of the hair styles are for everybody.
// 'default' is the pal's own face and is always free. Bought items are remembered as "kind:id" in the save.

export const SPECIES = ['cat', 'dog', 'bunny', 'bear'];
export const SPECIES_ICON = { cat: '🐱', dog: '🐶', bunny: '🐰', bear: '🐻' };
// LOOKS repeat cat, dog, bunny, bear, so a pal's palette number tells its kind.
export const speciesOf = (palette) => SPECIES[(((Number(palette) || 0) % 4) + 4) % 4];

const g = (id, name, e, price, fur) => ({ id, name, e, price, ...(fur ? { fur } : {}) });
const s = (species, id, name, e, price, fur) => ({ id: `${species}_${id}`, species, name, e, price, ...(fur ? { fur } : {}) });
// a plain fur colour: shown as a swatch in the shop (fur is the colour it paints the whole pal)
// hair styles for one gender only
const hg = (gender, id, name, e, price) => ({ id, name, e, price, [gender]: true });
const c = (id, name, price, fur) => ({ id, name, e: '🎨', price, fur, sw: true });

export const FACE = {
  eyes: [
    g('default', 'Big eyes', '👀', 0),
    g('bead', 'Bead eyes', '⚫', 10), g('happy', 'Happy ^ ^', '😊', 15), g('dreamy', 'Dreamy', '😌', 15), g('wink', 'Wink', '😉', 20),
    g('sparkle', 'Star eyes', '🤩', 30), g('hearts', 'Heart eyes', '😍', 35),
    s('cat', 'slit', 'Cat slits', '🐱', 25), s('cat', 'liner', 'Wing liner', '✨', 25),
    s('dog', 'puppy', 'Puppy eyes', '🥺', 25), s('dog', 'brows', 'Spot brows', '🐶', 20),
    s('bunny', 'clover', 'Clover eyes', '🍀', 30), s('bunny', 'carrot', 'Carrot eyes', '🥕', 30),
    s('bear', 'button', 'Teddy buttons', '🧸', 25), s('bear', 'honey', 'Honey eyes', '🍯', 25),
  ],
  nose: [
    g('default', 'Own nose', '👃', 0),
    g('button', 'Button nose', '🔘', 10), g('heart', 'Heart nose', '💗', 20), g('clown', 'Clown nose', '🤡', 20), g('star', 'Star nose', '⭐', 30), g('pig', 'Piggy snout', '🐽', 25),
    s('cat', 'triangle', 'Pink triangle', '🔺', 15), s('cat', 'pads', 'Whisker pads', '🐾', 25),
    s('dog', 'snout', 'Big wet snout', '🐕', 20), s('dog', 'spots', 'Spotted nose', '🟤', 20),
    s('bunny', 'carrot', 'Carrot nose', '🥕', 25), s('bunny', 'sniff', 'Sniffer', '💨', 20),
    s('bear', 'patch', 'Muzzle patch', '🐻', 20), s('bear', 'berry', 'Blueberry', '🫐', 25),
  ],
  mouth: [
    g('default', 'Own mouth', '😺', 0),
    g('smile', 'Big smile', '🙂', 10), g('oh', 'Little “o”', '😮', 10), g('smirk', 'Smirk', '😏', 15), g('tongue', 'Tongue out', '😛', 20), g('gap', 'Gap tooth', '😁', 20),
    g('grin', 'Toothy grin', '😬', 25), g('fangs', 'Vampire fangs', '🧛', 35), g('mustache', 'Mustache', '🥸', 40),
    s('cat', 'fish', 'Fish bone', '🐟', 35), s('cat', 'lick', 'Lick lick', '😋', 25),
    s('dog', 'pant', 'Panting', '😝', 25), s('dog', 'bone', 'Bone', '🦴', 35),
    s('bunny', 'carrot', 'Carrot snack', '🥕', 30), s('bunny', 'teeth', 'Buck teeth', '🦷', 20),
    s('bear', 'honey', 'Honey drip', '🍯', 30), s('bear', 'roar', 'Roar!', '🗯️', 25),
  ],
  skin: [
    g('default', 'Own fur', '🐾', 0),
    c('snow', 'Snow white', 20, '#fbfbfb'), c('peach', 'Peach', 20, '#ffd0b0'), c('sunny', 'Sunny', 20, '#ffe48a'), c('rose', 'Rose', 20, '#ffc4dc'),
    c('mint', 'Mint', 20, '#b9f0d8'), c('sky', 'Sky', 20, '#bfe2ff'), c('lavender', 'Lavender', 20, '#dcc6ff'), c('cocoa', 'Cocoa', 25, '#a8693d'),
    c('midnight', 'Midnight', 30, '#4b4f6e'), c('golden', 'Golden', 40, '#f2c24b'),
    g('freckles', 'Freckles', '🌰', 20), g('galaxy', 'Galaxy', '🌌', 45, '#3b2f6b'),
    s('cat', 'tabby', 'Ginger tabby', '🐯', 35, '#e9a45c'), s('cat', 'tuxedo', 'Tuxedo', '🤵', 35, '#3a3a4a'), s('cat', 'calico', 'Calico', '🐈', 40, '#fff6ea'),
    s('dog', 'dalmatian', 'Dalmatian', '🐕', 35, '#fbfbfb'), s('dog', 'patch', 'Pirate patch', '🏴‍☠️', 30, '#f1e2c6'),
    s('bunny', 'dutch', 'Dutch bunny', '🐇', 35, '#6d5a4e'), s('bunny', 'spotted', 'Spotted bun', '🤎', 35, '#ffffff'),
    s('bear', 'spectacled', 'Spectacled', '🕶️', 35, '#2d2630'), s('bear', 'teddy', 'Teddy patch', '🧸', 35, '#c98c52'),
  ],
  // the pal's own hair is 'default' (girls: long, pigtails or ear bows; boys: short and messy)
  hair: [
    g('default', 'Own hair', '💇', 0),
    g('buzz', 'Buzz cut', '💈', 10), g('slickback', 'Slick back', '🕴️', 20), g('curly', 'Curly top', '🍥', 25), g('spiky', 'Spiky', '⚡', 25), g('bun', 'Top bun', '🍡', 25),
    g('mohawk', 'Mohawk', '🦔', 30), g('afro', 'Big afro', '🌟', 35), g('rainbow', 'Rainbow hair', '🌈', 50),
    hg('girl', 'long', 'Long hair', '👩', 15), hg('girl', 'pigtails', 'Pigtails', '🎀', 15), hg('girl', 'bob', 'Bob cut', '💁', 20), hg('girl', 'ponytail', 'Ponytail', '🐴', 20),
    hg('girl', 'spacebuns', 'Space buns', '🪐', 30), hg('girl', 'braids', 'Braids', '🪢', 30),
    hg('boy', 'sidepart', 'Side part', '👔', 15), hg('boy', 'bowl', 'Bowl cut', '🥣', 15), hg('boy', 'surfer', 'Surfer waves', '🏄', 25), hg('boy', 'quiff', 'Quiff', '🎸', 30),
    hg('boy', 'undercut', 'Undercut', '✂️', 30),
  ],
  // tools: what the pal holds while it works (laptop = running commands, book = reading, glass = searching, hammer = editing, flash = looking online)
  laptop: [
    g('default', 'Silver laptop', '💻', 0),
    g('dark', 'Space gray', '🖤', 15), g('pink', 'Bubblegum', '🩷', 15), g('wood', 'Wood grain', '🪵', 25), g('sticker', 'Sticker bomb', '🏷️', 30),
    g('kitty', 'Kitty laptop', '🐱', 30), g('rainbow', 'Rainbow stripes', '🌈', 35), g('galaxy', 'Galaxy', '🌌', 40), g('gold', 'Gold edition', '🥇', 50),
    s('cat', 'fish', 'Fish laptop', '🐟', 30), s('dog', 'bone', 'Bone laptop', '🦴', 30), s('bunny', 'carrot', 'Carrot laptop', '🥕', 30), s('bear', 'honey', 'Honey laptop', '🍯', 30),
  ],
  book: [
    g('default', 'Blue book', '📘', 0),
    g('diary', 'Pink diary', '📔', 15), g('comic', 'Comic book', '💥', 20), g('cookbook', 'Cookbook', '🍳', 20), g('dino', 'Dino facts', '🦖', 25),
    g('tome', 'Ancient tome', '📜', 30), g('spell', 'Spellbook', '🔮', 35),
    s('cat', 'fish', 'Fishing for cats', '🐟', 25), s('dog', 'walks', 'Best walks', '🐾', 25), s('bunny', 'garden', 'Garden guide', '🥕', 25), s('bear', 'honey', 'Honey recipes', '🍯', 25),
  ],
  hammer: [
    g('default', 'Hammer', '🔨', 0),
    g('mallet', 'Wooden mallet', '🪵', 15), g('pink', 'Pink hammer', '🩷', 15), g('toy', 'Squeaky toy hammer', '🧸', 20), g('wrench', 'Wrench', '🔧', 25),
    g('thunder', 'Thunder hammer', '⚡', 35), g('gold', 'Golden hammer', '🥇', 40),
    s('cat', 'fish', 'Fish hammer', '🐟', 30), s('dog', 'bone', 'Bone hammer', '🦴', 30), s('bunny', 'carrot', 'Carrot hammer', '🥕', 30), s('bear', 'dipper', 'Honey dipper', '🍯', 30),
  ],
  flash: [
    g('default', 'Blue flashlight', '🔦', 0),
    g('red', 'Firefighter red', '🧯', 15), g('pink', 'Bubblegum', '🩷', 15), g('tactical', 'Tactical black', '🖤', 25),
    g('neon', 'Neon glow', '💙', 30), g('rainbow', 'Rainbow stripes', '🌈', 35), g('gold', 'Golden torch', '🥇', 40),
    s('cat', 'eye', 'Cat-eye light', '🐱', 30), s('dog', 'paw', 'Paw light', '🐾', 30), s('bunny', 'carrot', 'Carrot light', '🥕', 30), s('bear', 'honey', 'Honey light', '🍯', 30),
  ],
  glass: [
    g('default', 'Classic magnifier', '🔍', 0),
    g('candy', 'Candy lens', '🍭', 20), g('gold', 'Golden lens', '🟡', 25), g('detective', 'Detective', '🕵️', 30), g('heart', 'Heart lens', '💖', 30),
    g('star', 'Star lens', '⭐', 35), g('neon', 'Neon lens', '💙', 35),
    s('cat', 'ears', 'Cat-ear lens', '🐱', 30), s('dog', 'paw', 'Paw lens', '🐾', 30), s('bunny', 'ears', 'Bunny-ear lens', '🐰', 30), s('bear', 'ears', 'Bear-ear lens', '🐻', 30),
  ],
};
export const KINDS = Object.keys(FACE);
// Does this pal (of this species, boy or girl) get to wear it?
export const faceOk = (kind, id, species, boy = false) => !!FACE[kind]?.some((i) => i.id === id && (!i.species || i.species === species) && !(i.boy && !boy) && !(i.girl && boy));
// Is the item for everybody, or only for this species or gender? (the shop lists them in separate sections)
export const faceFits = (i, species, boy) => (!i.species || i.species === species) && !(i.boy && !boy) && !(i.girl && boy);
// Is this a real item at all (for the list of things you own)?
export const faceKnown = (key) => { const [k, ...r] = String(key).split(':'); const id = r.join(':'); return !!FACE[k]?.some((i) => i.id === id); };
