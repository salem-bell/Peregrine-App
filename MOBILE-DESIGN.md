# Design rules: the new look (Dec 2026)

Read this before changing any screen. Every Peregrine device uses the new look (`lookAll()` in app.js, since Dec 26, 2026).
Other shops' apps still turn it on per device: Settings › New look (Master admins), or `?look=new` (`?look=old` goes back).

## Where it lives
- `app.js`: everything sits behind `NL()`. Search for "The new look". Phone bar `nlBar`, Find `nlFind`, Today `nlToday`, lists `nlLists`.
- `app.css`: the `:root[data-look='new']` section at the end of the file.
- Computer: `nlSide` (menu in groups, with Find), `nlQuick` on Today for managers, `nlDeskHead` and the `NL()` branch of the dashboard in `viewToday`. The person's own Edit layout still applies.
- Shop iPad: Bar Board. `BB()`, `bbHome`, `bbBar`, `bbMore`, `bbWeek`; styles are `[data-board]` and `.bb-*`. On for every Peregrine shop iPad. Dark unless Look is set to Light. `NX()` means either one.

A change to the phone's Today or Find must be checked at 1366px too: the computer's Today is its own branch in `viewToday`.

## Direction
Shift Line: a cream panel with the title on top, white below, navy ink, one gold marker for "now".

| Role | Peregrine light | Peregrine dark |
|---|---|---|
| `--panel` | #FAE4B2 | #1E2A38 |
| `--paper` | #FFFFFF | #131C27 |
| `--ink` | #131C27 | #FAE4B2 |
| `--muted` | #5A4A33 | #D9C9A3 |
| `--mark` (now, active tab; never text on cream) | #D29229 | #D29229 |
| `--go-bg` / `--go-fg` | #131C27 / #FFFFFF | #D29229 / #131C27 |

A shop with its own brand color gets all of these worked out from that color in `applyBrand()`. Never type a color into a screen.

## Rules
1. Five phone buttons, never more. Staff and Leads: Today, Schedule, Lists, Chat, Find. Managers: Manage in place of Lists. A new page goes in Find or Manage.
2. One main action per screen gets the solid button. Everything else is outlined.
3. Tap targets are at least 44px. A checklist row ticks from anywhere on the row.
4. No text under 13px. Text contrast is at least 4.5 to 1, light and dark.
5. Sentence case. No all caps, no wide letter spacing.
6. Corners 6px. No shadows, gradients or glass effects.
7. Icons come from `NL_IC` (2px line). No emoji or symbol characters as icons.
8. Headings use Track. Until `fonts/Track.woff2` is added, Exo 2 stands in. Body text is Work Sans.

## Shortcuts and Find
- Everyone but Managers has one tile on Today, `flightCard`, in both looks: Today's Flightpath (Today's essentials in other shops). It opens `viewFlight`. Staff can log dial-ins and see today's; the full log is for Leads and Managers.
- Managers have two buttons on Today, `nlQuick`: On the bar (recipes, checklists, inventory, dial-in log) and Team (tools, announcements, training; Managers also get requests, time sheets, financial, team and sign-in codes). Lists are in `nlHubs`.
- Anything in those menus, and every schedule page, must also be in Find (`nlFind`). `data-schedgo` opens one part of the Schedule tab.
- To-dos: what's due is on Today (`todoCard`); To-do and Projects are tiles in Manage and rows in Find, and sit under Lists in the computer's menu. A chat message or a handoff can be made into a to-do where it's read.
- Trainee and Level I (`underL2`): `trainRow` is the second line of the Flightpath tile in both looks, and training is first in Find.

## Manager pages on a phone
- Manage is tiles from `mgrGroups()`, one screen, no scrolling. A new manager page goes in that list; its group is also the row of links under each page's title (`mgrSibs`).
- One part of a page at a time: `pgSeg(page, items)` draws the buttons, `pgAt` says which is showing. Long reference blocks use `pgFold`.
- All of it sits behind `phm()`. A computer shows every part.
- The computer's side menu never opens anything on hover.

## Bar Board
- One solid gold button: Clock in / out. The cream strip is for unread messages only.
- Tiles are at least 150px tall, checklist rows 84px, nothing under 13px.
- Every screen is on the rail (side when wide, bottom when upright). Less-used ones are tiles under More.

## Still in the old layout (new colors and type only)
Schedule grid, payroll, financial, reports, training and setup.
