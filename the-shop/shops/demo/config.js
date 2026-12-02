// The Shop – Demo Shop. Same app files as every shop (one folder up); its own Google Sheet ("The Shop – Demo").
// The demo sheet's Apps Script web app (Deploy › Manage deployments › Web app URL, ends in /exec):
window.SHOP_API =
  'https://script.google.com/macros/s/AKfycbwPfv1cTQy5o06BDVBHLSU0q190su6_Evmb-llRum6jaeoamgpJKZhnzCagc7262l34/exec';
window.PT_NAME = 'Demo Shop'; // shown before the first load; the shop's Branding in Shop setup takes over after that
window.PT_NS = 'demo-'; // everything this phone keeps for this shop is named demo-…, apart from other shops on this address
window.PT_SW = 'demo/sw.js'; // its own service worker, so its installed app opens this shop
window.PT_SPACE = 'demo'; // its space on the Cloudflare chat and fast-loading services (not connected yet)
// No PT_HOME (no location switcher) and no PT_BRAND (The Shop's own look until the shop uploads its branding).
