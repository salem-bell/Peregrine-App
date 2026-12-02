#!/bin/sh
# Builds The Shop's public site (theshop.comorantcoffee.com) into dist/. Cloudflare Pages runs this on every push to main:
#   Build command: sh the-shop/build.sh     Build output directory: dist
# Only the shared app files and The Shop's own pages go out. Nothing Peregrine-specific is published here:
# no Peregrine config.js, locations, falcon artwork, fonts or the westcliffe/ folder.
set -e
cd "$(dirname "$0")/.."
rm -rf dist && mkdir -p dist/brand dist/icons
cp app.js app.css sw.js dist/
# Peregrine's location list (its server addresses) stays off this site; client shops have no location switcher.
echo 'window.PT_LOCATIONS = [];' > dist/locations.js
cp -R vendor dist/
cp brand/shop-logo.svg brand/shop-mark.svg brand/branch.png dist/brand/
cp the-shop/icons/*.png dist/icons/
cp the-shop/index.html dist/
for d in the-shop/shops/*/; do cp -R "$d" "dist/$(basename "$d")"; done
# Phones must always ask for the newest service worker and config, or app updates get stuck.
cat > dist/_headers <<'H'
/sw.js
  Cache-Control: no-cache
/*/sw.js
  Cache-Control: no-cache
/*/config.js
  Cache-Control: no-cache
/app.js
  Cache-Control: no-cache
/app.css
  Cache-Control: no-cache
H
echo "Built: $(ls dist | tr '\n' ' ')"
