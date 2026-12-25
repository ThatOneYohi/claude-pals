// The little shop in the bottom right corner. The world draws it (worlds.js); clicking it opens the shop panel, and shopfront.css opens the door and turns the lights on.
export function setupShopfront(toggle) {
  const b = document.getElementById('shopfront'), shop = document.getElementById('shop');
  b.onclick = toggle;
  // the door stays open for as long as the shop is, however it was opened or closed
  const sync = () => b.setAttribute('aria-expanded', String(!shop.hidden));
  new MutationObserver(sync).observe(shop, { attributes: true, attributeFilter: ['hidden'] }); sync();
}
