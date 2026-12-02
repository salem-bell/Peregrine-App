# The Shop – client shops

The Shop is this same app sold to other coffee shops (team software by Comorant Services, IP owned by Comorant Services).
Client shops never see Peregrine: they're published to **theshop.comorantcoffee.com** by Cloudflare Pages, which runs
`the-shop/build.sh` on every push to `main` and serves only the shared app files plus the pages in `the-shop/`.

| What | Where |
|---|---|
| Public site | https://theshop.comorantcoffee.com/ (Cloudflare **Pages** project `the-shop` (not a Worker: Workers need the domain on Cloudflare DNS); Bluehost DNS CNAME `theshop` → `the-shop.pages.dev`) |
| A shop's app | `the-shop/shops/<key>/` → https://theshop.comorantcoffee.com/<key>/ |
| A shop's server | its own Google Sheet in Drive › The SHOP, running the stub in `the-shop/stub/` |
| Server code | the shared "The Shop – Server" library (kept in step with `backend/` by the Server library workflow) |

## Client shops are pinned to a library version

Peregrine's sheets use the library in development mode (every push to `backend/` is live at once). Client sheets do
**not**: `the-shop/stub/appsscript.json` names a fixed library `version`. A client only gets new server code when its
stub's version number is raised (Apps Script › Libraries › TheShop › Version, or edit the manifest) and saved.
The library's version numbers are printed by the Server library workflow ("Created version N").

## Add a shop

1. **Sheet:** Drive › The SHOP › new Google Sheet "The Shop – <Name>". Owned by Comorant Services, not the client.
2. **Server:** Extensions › Apps Script › Project Settings › show `appsscript.json`. Paste `the-shop/stub/appsscript.json`
   and `the-shop/stub/Stub.gs` (as `Code.gs`). Save, run `checkLibrary`, approve.
3. Reload the sheet › **Team › 1. Set up**. Settings › *Location key* = the shop's key (lowercase letters only).
4. **Deploy › New deployment › Web app** (Execute as: Me, Who has access: Anyone). Copy the `/exec` URL into the
   sheet's Settings › *Server address*.
5. **Pages:** copy `the-shop/shops/demo/` to `the-shop/shops/<key>/`; in its files change `demo` → `<key>` and
   "Demo Shop" → the shop's name; put the `/exec` URL in its `config.js` (`window.SHOP_API`). Push.
6. **Team › Master admin: add someone** (yourself), then sign in at https://theshop.comorantcoffee.com/<key>/ and
   set up the shop from the app (Shop setup: name, branding, hours, wage rules, features).

Cloudflare live chat and fast loading are not connected for client shops yet: their Messages run on the sheet.
