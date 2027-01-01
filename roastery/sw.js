// The roastery's service worker: the shared one (../sw.js) with its own cache names and file list.
self.PT_NS = 'ro-';
self.PT_ROOT = '../';
self.PT_SHELL = [
  './',
  'index.html',
  'config.js',
  'manifest.webmanifest',
  '../app.css',
  '../app.js',
  '../roastery.js',
  '../mileage.js',
  '../locations.js',
  '../icons/icon-192.png',
  '../icons/icon-512.png',
  '../icons/apple-touch-icon.png',
  '../brand/bird-gold.png',
  '../brand/falcon.png',
  '../brand/shop-mark.svg',
  '../brand/shop-logo.svg',
  '../brand/branch.png',
  '../fonts/web-fonts.css',
  '../fonts/oswald-latin-400-normal.woff2',
  '../fonts/oswald-latin-500-normal.woff2',
  '../fonts/work-sans-latin-400-normal.woff2',
  '../fonts/work-sans-latin-500-normal.woff2',
  '../fonts/work-sans-latin-600-normal.woff2',
  '../fonts/exo-2-latin-700-normal.woff2',
  '../fonts/exo-2-latin-800-normal.woff2',
];
importScripts('../sw.js');
