// The Apps Script web app this app talks to (Deploy › Manage deployments › Web app URL, ends in /exec).
window.PEREGRINE_API =
  'https://script.google.com/macros/s/AKfycbz5Dy_OZRdEPfPWR72e268ZviaBpBJLKvAVTaQGXc41fC7Y_wlgQOhRrIcqyDWYHEaw/exec';
window.PT_HOME = 'richardson';
window.PT_TZ = 'America/Chicago'; // the sheet's time zone, until the server sends it (Code.gs 5.54+)
// Peregrine's look (the product's own defaults are The Shop's). A shop's Branding in Shop setup still wins.
window.PT_BRAND = { name: 'Peregrine', company: 'Peregrine Coffee Roasters', product: 'Peregrine Team', logo: 'brand/falcon.png', mark: 'brand/bird-gold.png', color: '', accent: '', font: '', poweredBy: false };
