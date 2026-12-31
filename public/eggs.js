// The easter eggs: rare pals that always have the same name and the same look. Shared by the page (how they look) and the server (when one turns up).
// `palette` is what a pal saves as its look. It is past the end of LOOKS in pet.js, but counts like one of them everywhere else (palette % 16):
// that says its kind (a cat: a multiple of 4) and whether it is a boy (8 and up). So it can wear and buy what every cat can.
export const EGGS = [
  { palette: 72, name: 'Cat', boy: true, species: 'cat', tabby: true, fur: '#f5a855', dress: '#43b8a0', hair: '#dd7c2c', eye: '#3f9a4d', eye2: '#c9f0a0' },
  { palette: 64, name: 'Chuchi', hairdo: 'long', species: 'cat', fur: '#ffffff', dress: '#8cc4f7', hair: '#eef2fa', eye: '#1f86e8', eye2: '#a9e0ff' },
];
export const EGG_CHANCE = 1 / 20;
export const eggOf = (palette) => EGGS.find((e) => e.palette === palette);

// Is the next new pal an easter egg? Never one that is in the yard already. random: gives a number from 0 up to 1
export function rollEgg(pals, random = Math.random) {
  if (random() >= EGG_CHANCE) return null;
  const free = EGGS.filter((e) => !pals.some((p) => p.palette === e.palette));
  return free[Math.floor(random() * free.length)] || null;
}
