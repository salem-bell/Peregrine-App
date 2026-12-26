// Peregrine – Westcliffe. Same app as Richardson (the files one folder up), its own Google Sheet and its own team.
// The Westcliffe sheet's Apps Script web app (Deploy › Manage deployments › Web app URL, ends in /exec):
window.PEREGRINE_API =
  'https://script.google.com/macros/s/AKfycbzquvYZLp2-oRIXMbMFxbCbuSLqeEixgEzf7jAKgA0SyJvFX34nSKwBtPtkQ7hk7K3vPQ/exec';
window.PT_NAME = 'Peregrine Westcliffe'; // shown before the first load
window.PT_NS = 'wc-'; // everything this phone keeps for Westcliffe is named wc-…, apart from Richardson's
window.PT_SW = 'westcliffe/sw.js'; // its own service worker, so its installed app opens Westcliffe
window.PT_SPACE = 'westcliffe'; // its space on the Cloudflare chat and fast-loading services
window.PT_HOME = 'westcliffe';
window.PT_TZ = 'America/Chicago'; // the Westcliffe sheet's time zone (File › Settings), until the server sends it (Code.gs 5.54+)
window.PT_SHIFT_TZ = 'America/Denver'; // the shop's own clock: late, no-show and over-shift use it, because the sheet above is on Central
// Peregrine's look (the product's own defaults are The Shop's). A shop's Branding in Shop setup still wins.
window.PT_BRAND = { name: 'Peregrine', company: 'Peregrine Coffee Roasters', product: 'Peregrine Team', logo: 'brand/falcon.png', mark: 'brand/bird-gold.png', color: '', accent: '', font: '', poweredBy: false };
