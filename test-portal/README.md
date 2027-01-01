# Test portal

The certification tests, study guides and resources (the Apps Script bound to the test results sheet).
Its address is Settings › *Test portal* in each app sheet.

The questions and study guides themselves are edited in the app (Training › Edit) or on the *Test questions*, *Study guides*
and *Study checks* tabs. The copies in `src/` only fill those tabs the first time; changing them here later does nothing.

Edit the code in `src/` and push to `main`. The **Test portal** GitHub Action then pushes them to the
Apps Script project and moves the existing web app deployment to a new version, so the `/exec` address
never changes. Don't edit the code in the Apps Script editor any more: the next push overwrites it.

- `project.json` – the project's Script ID and the web app's deployment ID.
- To copy the live Apps Script code back into `src/` (for example after an edit in the editor), change
  the date in `PULL`, push, and merge the `test-portal-snapshot` branch it makes.
- Needs the same `CLASPRC_JSON` secret as the Server library Action.
