// Peregrine – Roastery (Dallas): roasting and wholesale. Same app as the shops (the files one folder up), its own Google
// Sheet and its own team. Its server address lives in one place, ../locations.js (the 'roastery' entry).
window.PT_NAME = 'Peregrine Roastery'; // shown before the first load
window.PT_NS = 'ro-'; // everything this phone keeps for the roastery is named ro-…, apart from the shops'
window.PT_SW = 'roastery/sw.js'; // its own service worker, so its installed app opens the roastery
window.PT_SPACE = 'roastery'; // its space on the Cloudflare chat and fast-loading services
window.PT_HOME = 'roastery';
window.PT_TZ = 'America/Chicago';
// Peregrine's look (the product's own defaults are The Shop's). A shop's Branding in Shop setup still wins.
window.PT_BRAND = {
  name: 'Peregrine',
  company: 'Peregrine Coffee Roasters',
  product: 'Peregrine Team',
  logo: 'brand/falcon.png',
  mark: 'brand/bird-gold.png',
  color: '',
  accent: '',
  font: '',
  poweredBy: false,
};
