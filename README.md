# Peregrine Team app

> **Developers:** start with [DEVELOPERS.md](DEVELOPERS.md) – how the pieces fit, where each feature lives, and how to ship changes safely.

A phone app for the Peregrine Coffee Roasters team: checklists, schedule, announcements, time-off and swap requests, and team management for managers. It installs to the home screen and opens full screen like a normal app.

- **App (what staff open):** https://salem-bell.github.io/Peregrine-App/
- **Data:** a Google Sheet ("Peregrine Team"). Nothing about the team is stored in this repository.
- **Server:** `backend/Code.gs`, a Google Apps Script bound to that Sheet. The app talks to it over HTTPS.

## Locations
- **Richardson** – https://salem-bell.github.io/Peregrine-App/ (sheet "Peregrine Team").
- **Westcliffe** – https://salem-bell.github.io/Peregrine-App/westcliffe/ (sheet "Peregrine Westcliffe Team"). Same app files; `westcliffe/` holds only its own config.js (its sheet's web app address), manifest and service worker. Phones keep each location's sign-in and data apart (names start with `wc-`), so someone can be on both. Settings › *Location key* (`peregrine` / `westcliffe`) keeps them apart on the Cloudflare chat and fast-loading services.
- **Roastery** (Dallas, roasting and wholesale) – https://salem-bell.github.io/Peregrine-App/roastery/. Its own sheet and team, storage names start with `ro-`. Its server address is in the `roastery` entry of `locations.js`. See *Roastery & wholesale* in DEVELOPERS.md.
- Managers can switch locations inside one app: tap the location name at the top (`locations.js` lists them). Each location keeps its own sign-in on the phone.
- Every app update reaches both. A new Code.gs goes into **both** sheets.

## Roles

| | Staff | Lead | Manager |
|---|---|---|---|
| Checklists: tick tasks | ✓ | ✓ | ✓ |
| Checklists: untick someone else's, see the last 7 days | | ✓ | ✓ |
| Announcements: read, "Got it" | ✓ | ✓ | ✓ |
| Announcements: post, see who hasn't read | | ✓ | ✓ |
| Schedule: see it, request time off / swap / cover | ✓ | ✓ | ✓ |
| Schedule: add and remove shifts, approve requests | | | ✓ |
| Team: add people, change roles, new codes, turn people off | | | ✓ |

**Lead permissions (server 5.34+).** What each Lead can do is switched on and off per person by a manager: Manager ›
Team & sign-in codes › the Lead › **Permissions**. Stored in Users › *Lead permissions* (blank = defaults). On by
default: see the full schedule, approve swaps & covers, announcements, prep, training checklists, cuppings, channels,
labor now. Off by default: edit tests & training (each change needs a manager's approval), edit & publish the schedule, time sheets, fix punches, payroll, team & codes, reports, COGS.
A Lead never decides time off or their own request, never fixes their own or a manager's punches, and never sees or
changes a manager's code, wage or role. Leads with any Manager-tab permission get the Manager tab with just those pages.
`perms_()` / `can_()` in Code.gs are the only source of truth; the app's `can()` only hides what can't be used.

## Sign-in

Everyone uses the same app address. Each person signs in with their **first name + their own 4-digit code**. A phone asks again every 60 days (Settings › *Ask for the code again every*).

- 5 wrong codes lock that name for 15 minutes; 25 wrong codes in an hour pause sign-in for everyone for an hour.
- A new code, or turning someone off, signs them out on every phone right away.
- The last manager can't be turned off or demoted.

## Setup (once)

1. **Sheet:** open the "Peregrine Team" Google Sheet › Extensions › Apps Script. Replace `Code.gs` with `backend/Code.gs`. Save.
2. Reload the Sheet › menu **Team › 1. Set up** › approve.
3. **Deploy › New deployment › Web app** – Execute as: *Me*, Who has access: *Anyone* › Deploy. Copy the Web app URL (ends in `/exec`).
4. Put that URL in `config.js` here (`window.PEREGRINE_API = '…/exec';`) and in the Sheet's Settings › *Server address*.
5. **GitHub Pages:** repo Settings › Pages › Source: *Deploy from a branch* › Branch: `main`, folder `/ (root)` › Save.
6. **Team › 2. Show sign-in codes** in the Sheet – send the app address to the team and each person their own code.

**Updating the server later:** paste the new `Code.gs`, then Deploy › Manage deployments › pencil › Version: *New version* › Deploy (the URL stays the same).
**Fast loading (optional):** `data-service/` is a Cloudflare Worker (`team-data`) that keeps a ready-made copy of each person's data so the app loads in well under a second. The Sheet pushes to it every minute when something changed (Team › *Fast loading: turn on / check* starts that). Saves still go to the Sheet. If the Worker is down or behind, the app loads from the Sheet as before. Deploy with `cd data-service && npx wrangler deploy`, then `npx wrangler secret put DATA_SECRET_PEREGRINE` (same value as Settings › *Data service secret*).
**Claude connector (optional):** `mcp-service/` is a Cloudflare Worker (`peregrine-mcp`) that lets Claude read and send Messages as a manager from anywhere (phone, voice mode). It signs in with the same first name + code as the app (checked by each location's sheet; managers only) and talks to the `team-chat` Worker's conversations directly, so messages arrive live and notify people like any other. Deploy `team-chat` first (it has the private `/api` route the connector uses), then `cd mcp-service && npm install && npx wrangler deploy`. In Claude: add a custom connector with `https://peregrine-mcp.peregrine-team.workers.dev/mcp`. Sign-ins last 30 days. Turning someone off in the sheet cuts their connector off at once. Test locally with `test/local.test.mjs` (instructions at its top).
**Updating the app:** change files here and bump `VERSION` in `sw.js` so phones pick it up.

## Putting it on a phone

- **iPhone (Safari):** open the app address › Share ⬆︎ › *Add to Home Screen*. Open it from the home screen, then sign in.
- **Android (Chrome):** open the address › *Install app* (or ⋮ › *Add to Home screen*).
