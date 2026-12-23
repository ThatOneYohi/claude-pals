// The fence stands on the back hill and follows its curve. Its colour is --fence; a theme where it doesn't belong makes it transparent.
export function fencePaths(w, h, hill) {                                       // the window, and the size of the hill (half an ellipse in the middle)
  const ground = (x) => h - hill.height * Math.sqrt(1 - ((x - w / 2) / (hill.width / 2)) ** 2);
  const n = Math.ceil(w / 2 / 38) + 1, at = (i, up) => { const x = w / 2 + (i - .5) * 38; return [x, ground(Math.max(0, Math.min(w, x))) - up]; };
  const f = (v) => v.toFixed(1), posts = [], rail = (up) => Array.from({ length: 2 * n + 2 }, (_, k) => at(k - n, up).map(f).join(' ')).join(' L');
  for (let i = -n; i <= n + 1; i++) { const [x, y] = at(i, 0); posts.push(`M${f(x - 7)} ${f(y + 14)} V${f(y - 34)} L${f(x)} ${f(y - 42)} L${f(x + 7)} ${f(y - 34)} V${f(y + 14)} Z`); }
  return { posts: posts.join(''), rails: `M${rail(11)} M${rail(26)}` };
}

export function setupFence() {
  const svg = document.getElementById('fence'), hill = document.querySelector('.hill.back');
  const draw = () => {
    const p = fencePaths(innerWidth, innerHeight, hill.getBoundingClientRect());
    svg.querySelector('.posts').setAttribute('d', p.posts); svg.querySelector('.rails').setAttribute('d', p.rails);
  };
  draw(); window.addEventListener('resize', draw);
}
