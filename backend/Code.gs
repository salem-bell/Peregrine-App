/**
 * The Shop (team app by Comorant Services) – server (Google Apps Script, bound to the shop's Google Sheet).
 *
 * The phone app talks to this script. All data lives in the Sheet.
 *
 * Install:
 *  1. In the Sheet: Extensions › Apps Script. Replace Code.gs with this file. Save.
 *  2. Reload the Sheet, then menu Team › 1. Set up (approve the permissions).
 *  3. Deploy › New deployment › Web app. Execute as: Me. Who has access: Anyone. Deploy.
 *  4. Copy the Web app URL (ends in /exec) into Settings › Server address.
 *  Later updates: paste the new Code.gs, then Deploy › Manage deployments › pencil › New version.
 */

const VERSION = '5.80';
const ROLES = ['Manager', 'Lead', 'Staff', 'Shop']; // Shop: the shared counter iPad – lists, messages, resources, schedule, clock-in screen
// Everything the Shop iPad may change. Anything else is refused on the server, whatever the app sends.
const SHOP_ACTIONS_ = ['check', 'read', 'addPrep', 'donePrep', 'delPrep', 'kioskClock', 'pinChat', 'dialIn', 'closerFollowup'];
const isShop_ = (r) => role_(r[1]) === 'Shop'; // a Users row
const REMIND_ = ['Night before', 'Before shift', 'Both', 'Morning of', 'Morning and before', 'Off'];

const TABS = {
  Users: [
    'Name',
    'Role',
    'Code',
    'Active',
    'Phone',
    'Email',
    'User ID (do not edit)',
    'Sign-in version (do not edit)',
    'Added',
    'Reminders (blank = default)',
    'Hourly wage (managers only)',
    'On schedule (blank = yes)',
    'Schedule order',
    'Notifications (blank = all on)',
    'Last active',
    'Extra clock-in types (comma list)',
    'Payroll: min pay per tipped hour incl. tips (managers only)',
    'Payroll: never gets tips',
    'Payroll: salary per year (managers only; blank = hourly)',
    'Lead permissions (blank = default; set in the app)',
  ],
  Checklists: ['List', 'Task', 'Order', 'Active', 'Notes', 'Days (blank = every day)', 'Section'],
  'Checklist log': ['Date', 'List', 'Task', 'Done by', 'Done at'],
  'Checklist suggestions': ['ID', 'Sent', 'From', 'What', 'List', 'Task', 'Row', 'Was (do not edit)', 'Proposed (do not edit)', 'Note', 'Status', 'Decided by', 'Decided at'],
  'Training changes': ['ID', 'Sent', 'From', 'What', 'Where', 'Title', 'Kind (do not edit)', 'Row (do not edit)', 'Was (do not edit)', 'Now (do not edit)', 'Note', 'Status', 'Decided by', 'Decided at', 'Reply'],
  Announcements: ['ID', 'Posted', 'From', 'Title', 'Message', 'Pinned', 'Active', 'Must acknowledge'],
  Reads: ['Announcement ID', 'Name', 'Read at'],
  Shifts: [
    'Date',
    'Start',
    'End',
    'Name',
    'Position',
    'Notes',
    'ID (do not edit)',
    'Published as (do not edit)',
    'Remove when published',
  ],
  Availability: ['ID', 'Name', 'Day or date', 'From', 'To', 'Note', 'Updated'],
  'Time clock': [
    'ID',
    'Name',
    'Date',
    'In',
    'Out',
    'Shift ID',
    'Clock-in place',
    'Clock-out place',
    'Note',
    'Edited by',
    'Shift type (blank = Regular Shift)',
    'Clocked in as',
    'Missed rest breaks',
    'Meal break',
  ],
  Channels: ['ID', 'Name', 'Kind', 'Members (user IDs; blank = everyone)', 'Who sees it', 'Created by', 'Created'],
  Messages: [
    'ID',
    'Channel ID',
    'From ID',
    'From',
    'Sent',
    'Text',
    'Photo (Drive file)',
    'Reply to (message ID)',
    'Read marks (user IDs)',
  ],
  'Chat reads': ['User ID', 'Channel ID', 'Read at'],
  Tests: [
    'Test',
    'Link (full address, or ?level=… to add to Settings › Test portal)',
    'Results tab',
    'Must have passed first',
    'Who sees it',
    'Order',
    'Also allowed (names – they skip the "passed first" step)',
    'Not allowed (names)',
  ],
  Requests: [
    'ID',
    'Created',
    'From',
    'Type',
    'Date',
    'Details',
    'Status',
    'Decided by',
    'Decided at',
    'Note',
    'Last day (time off)',
    'Shift (ID, cover requests)',
    'Taken by',
    'Their shift (ID, swaps)',
  ],
  Links: ['Name', 'Link', 'Who sees it', 'Order', 'Opens in (blank = the app, or Drive)', 'Group (shop iPad tab)'],
  'Training items': ['Section', 'Skill', 'Standard', 'Order'],
  Trainees: [
    'ID',
    'Trainee',
    'Primary trainer',
    'Start date',
    'Status',
    'Level I test score (of 15)',
    'Anything to keep an eye on',
    'Filed (link)',
    'Filed at',
    'Filed by',
  ],
  'Training log': ['Trainee ID', 'Skill', 'Checked off by', 'Checked off at', 'Note'],
  Audit: ['When', 'Who', 'What'],
  'Reminder log': ['Key', 'Name', 'Kind', 'Sent'],
  'Held notifications': ['User ID', 'Kind', 'Title', 'Held at'], // Do Not Disturb: sent as one summary when it ends
  Push: ['User ID', 'Name', 'Endpoint', 'Keys (do not edit)', 'Device', 'Added', 'Last sent'],
  Prep: [
    'ID',
    'Item',
    'Details',
    'For date',
    'For',
    'For people',
    'Added by',
    'Added at',
    'Done by',
    'Done at',
    'Recipe',
  ],
  Sales: [
    'Date',
    'Net sales',
    'Gross sales',
    'Discounts',
    'Refunds & voids',
    'Tax',
    'Tips',
    'Checks',
    'Guests',
    'From report',
    'Imported',
    'Email ID',
  ],
  'Sales import': ['Received', 'Subject', 'File', 'Result', 'Report (first 45,000 characters)', 'Email ID'],
  // Other SkyTab reports (Pos.gs), each kept on its own tab; From/To are the dates the report covers.
  'Sales by hour': ['Date', 'Hour (0–23)', 'Gross sales', 'Net sales', 'From report', 'Imported'],
  'Item sales': ['From', 'To', 'Item', 'Revenue class', 'Department', 'Qty', 'Gross sales', 'Discounts', 'Net sales', 'From report', 'Imported'],
  'Sales by class': ['From', 'To', 'Revenue class', 'Gross sales', 'Discounts', 'Net sales', 'From report', 'Imported'],
  'POS discounts': ['From', 'To', 'Discount', 'Type', 'Value', 'Uses', 'Total', 'From report', 'Imported'],
  'Tax detail': ['From', 'To', 'Tax', 'Rate', 'Taxed sales', 'Collected', 'Untaxed sales', 'Exempt', 'From report', 'Imported'],
  // Training tab (Training.gs): the Employee Manual, HR records, food handler certificates, reimbursements, recipe alerts.
  Manual: ['Chapter', 'Chapter intro (first row of a chapter)', 'Section', 'Text (formatting: see Start Here)', 'Order', 'Active'],
  'Manual checks': ['Chapter', 'Question', 'Right answer', 'Wrong answer 1', 'Wrong answer 2', 'Wrong answer 3', 'Why (shown after a right answer)', 'Active'],
  'Resource pages': ['Page', 'Who sees it', 'Icon', 'Summary', 'Section', 'Text (formatting: see Start Here)', 'Order', 'Active'],
  'Manual progress': ['Name', 'Done (step ids)', 'Completed', 'Updated'],
  // Shift handoff: left when someone clocks out, read by the next people on (Today › Shift handoff).
  'Dial-in': ['ID', 'When', 'By', 'Coffee', 'Grind', 'Dose (g)', 'Yield (g)', 'Time (s)', 'Taste / notes'],
  // Tools › Cupping guide: saved score sheets (one row per coffee; Leads and Managers only). Details holds the cup marks; the other columns are for reading.
  Cuppings: ['ID', 'When', 'Cupper', 'Session', 'Coffee', 'Fragrance / aroma', 'Flavor', 'Aftertaste', 'Acidity', 'Body', 'Balance', 'Overall', 'Uniformity', 'Clean cup', 'Sweetness', 'Defects', 'Total', 'Notes', 'Details (do not edit)'],
  // To-dos and projects (Todo.gs). To-dos people write for themselves are in here too, so this sheet isn't for sharing with the team.
  'To-dos': ['ID (do not edit)', 'To-do', 'Who', 'Due', 'Priority', 'Project ID', 'Notes', 'Repeats', 'Added by', 'Added', 'Done by', 'Done at', 'Next one (do not edit)', 'Agenda item ID (do not edit)', 'Answer'],
  'Shop projects': ['ID (do not edit)', 'Project', 'Owner', 'People', 'Due', 'What done looks like', 'Waiting on', 'Added by', 'Added', 'Finished', 'Meeting on', 'Meeting starts', 'Meeting place', 'In the meeting', 'Filed to Drive'],
  'Project updates': ['Project ID', 'When', 'Who', 'Update', 'To-do ID'],
  'Project agenda': ['ID (do not edit)', 'Project ID', 'Order', 'Minutes', 'Item', 'Talk about', 'What we decided', 'Added by', 'Added'],
  'Drawer counts': ['ID', 'When', 'Counted by', 'Counted ($)', 'Deposit ($)', 'POS expected ($)', 'Over / short ($)', 'Note', 'Bills (do not edit)'],
  Handoffs: ['ID', 'Date', 'Name', 'Punch ID', 'Ran out or running low', 'Prepped', 'Equipment or issues', 'Note', 'Read by', 'Left at', 'For (next shift)'],
  'Manual acks': ['Name', 'Manual version', 'Signed as', 'Acknowledged'],
  // Resource pages people sign (Sign.gs). Managers set these up from the page in the app.
  'Page signing': ['Page', 'Who signs', 'Manager signs too', 'Version', 'Status (Draft, On or Off)', 'Leave out (names, separated by commas)', 'Area to assign (blank = none)'],
  'Page signatures': ['ID', 'Page', 'Version', 'Name', 'Signed as', 'Signed', 'Manager', 'Manager signed', 'PDF', 'Wording ID', 'Assigned area'],
  // Monthly evaluations (Evals.gs). Managers only: never share these tabs with the team.
  'Evaluation items': ['ID', 'Category', 'Item', 'What a 5 looks like', 'What a 3 looks like', 'What a 1 looks like', 'Order', 'Active'],
  Evaluations: ['ID', 'Month', 'Barista', 'Scored by', 'Scores (do not edit)', 'Average', 'Doing well', 'Where to improve', 'Saved'],
  'Evaluation results': ['Month', 'Barista', 'Score', 'Evaluations', 'Places to improve (item IDs)', 'Note to the barista', 'Shared by', 'Shared', 'Badge standard met', 'Seen'],
  'Page versions': ['Page', 'Version', 'Wording ID', 'Wording when signed (do not edit)', 'Saved'],
  Proficiency: ['Name', 'Acknowledged by', 'Date', 'Note'],
  'Level steps': ['ID', 'Name', 'Level', 'Step', 'Date', 'Setup (do not edit)', 'Result', 'Done', 'By', 'Updated'], // tasting, coaching and practicals (Promo.gs). Managers only
  'Level awards': ['ID', 'Name', 'Level', 'Awarded by', 'Awarded', 'Raise', 'Note'], // Senior Barista, Mentor Barista, Coffee Specialist (Levels.gs)
  'HR log': ['ID', 'Filed', 'Type', 'About', 'Filed by', 'Status', 'PDF'],
  'Food handler': ['Name', 'Uploaded', 'Certificate expires', 'Course cost', 'Reimbursed', 'Pay period starts', 'Certificate', 'Receipt'],
  Reimbursements: ['ID', 'Name', 'Type', 'Amount', 'Pay period starts', 'Added', 'Status', 'Payroll workbook'],
  // More › Payroll: the day's pooled tips, split among tipped shifts by hours worked.
  'Tip pool': ['Date', 'Tips', 'Entered by', 'Entered at', 'Note'],
  // Payroll › Mark as paid: the pay period's numbers as they were when payroll was run. Reports use these from then on.
  'Payroll runs': ['Pay period start', 'Pay period end', 'Marked paid by', 'Marked paid at', 'Hourly pay', 'Salaries', 'Tips', 'Total pay', 'Snapshot (do not edit)'],
  'Recipe changes': ['ID', 'Date', 'Recipe', 'Type', 'Change', 'Before', 'After'],
  'Recipe change reads': ['Name', 'Read change IDs', 'Updated'],
  'Recipe snapshot': ['Recipe', 'What it said (do not edit)'],
  // The in-app recipe book. One row per recipe; ingredients and steps one per line in the cell (Alt/Option+Enter).
  Recipes: [
    'Recipe',
    'Type (Drink or Prep)',
    'Category',
    'Size or yield',
    'Serve in / store in',
    'Keeps for (prep)',
    'Ingredients (one per line; a line ending in : is a heading)',
    'Steps (one per line; start a line with ! for a warning)',
    'Good to know',
    'Order',
    'Active',
    'Who sees it',
    'COGS name (blank = same as Recipe; several with |)',
  ],
};

const SETTINGS = [
  ['Shop name', 'Your Shop', 'Shown at the top of the app.'],
  [
    'Checklist lists',
    'Opening, Mid, Closing, Side work',
    'Names of the shift checklists, in order, separated by commas. Tasks go on the Checklists tab.',
  ],
  ['Positions', 'Bar, Register, Lead', 'Positions for the schedule, separated by commas.'],
  [
    'Closer follow-up task',
    "Flag anything the closers didn't finish",
    'The Opening checklist task that asks openers what the last closers left undone. What they write goes to a message group with those closers, leads and managers. The shop iPad asks for it if it is not done an hour after the opening shift starts.',
  ],
  ['Ask for the code again every', '60', 'Days before a phone asks for the name and code again (0 = never).'],
  [
    'Managers sign in again every',
    '7',
    "Days before a manager's phone asks for the name and code again (shorter, because a manager's sign-in sees everything). 0 = same as everyone.",
  ],
  [
    'Schedule days shown',
    '60',
    'How many days ahead staff can see their published shifts (up to 60). Managers and leads always see 8 weeks.',
  ],
  ['Server address', '', 'Paste the Web app URL from Deploy › Manage deployments (ends in /exec). The menu uses it.'],
  [
    'App address',
    '',
    'Where staff open the app and add it to their home screen.',
  ],
  [
    'Shift presets',
    'Open 06:30-12:30, Mid 10:00-15:00, Close 12:00-18:05',
    'One-tap shift times on the schedule editor: Name HH:MM-HH:MM, separated by commas.',
  ],
  ['Late after (minutes)', '5', 'Clock-ins this many minutes after the shift start count as late.'],
  [
    'Flag shifts over by (minutes)',
    '30',
    "Punches that run this many minutes past the scheduled shift get flagged in Time sheets, and managers get a notification while it's happening. Off to turn off.",
  ],
  [
    'Auto clock-out at',
    '11:59 PM',
    'Anyone still clocked in is clocked out at this time each night (and flagged so a manager can check it). Off to turn off.',
  ],
  [
    'Shop location (lat, lng)',
    '',
    'Optional. e.g. 32.9483, -96.7299. Clock-ins farther away than the distance below are flagged (not blocked).',
  ],
  ['Clock-in distance (meters)', '200', 'How close to the shop counts as "at the shop".'],
  [
    'Test portal',
    '',
    'The certification test web app address (ends in /exec). Test links that start with ? are added to it.',
  ],
  [
    'Shift reminder emails',
    'On',
    'On or Off. Emails each person before their shifts (they pick when in the app, under More › Reminders). Needs an email on the Users tab.',
  ],
  [
    'Shift reminders by',
    'Push',
    "Push (phone notifications only), Push or email (email only for people who haven't turned notifications on), or Push and email.",
  ],
  ['Night-before reminder at', '19:00', 'When the night-before email goes out (24-hour time).'],
  ['Hours-before reminder', '2', 'How many hours before a shift the second reminder goes out.'],
  [
    'Default reminders',
    'Night before',
    "For people who haven't chosen: Night before, Before shift, Both, Morning of, Morning and before, or Off. Each person can also pick their own times in the app (More › Reminders).",
  ],
  [
    'Email schedule changes',
    'On',
    'On or Off. When the schedule is published, everyone whose shifts were added, changed or removed gets an email with their week.',
  ],
  [
    'Overtime after (hours a week)',
    '40',
    'Wage estimates pay hours past this, Monday to Sunday, at the overtime rate.',
  ],
  ['Overtime rate', '1.5', 'Multiplier for overtime hours.'],
  ['Labor cost extra (%)', '0', 'Optional. Added on top of wages in estimates, e.g. 10 for employer payroll taxes.'],
  [
    'Pay period',
    'Every 2 weeks',
    'Weekly, Every 2 weeks, Twice a month (split on Pay period split day), Monthly (from the day of the month in Pay period starts on) or Custom (Pay period length (days), counted from Pay period starts on). Each person sees their hours and estimated pay for the current pay period under More › My time.',
  ],
  [
    'Shift types',
    'Regular Shift, Training, Meeting, Admin',
    "Kinds of shift for payroll, separated by commas – the first is the usual one. They must match the Shift Type list in the payroll template (Setup tab). Managers set a punch's type when fixing it in the app.",
  ],
  [
    'Prep options (not recipes)',
    'Fold towels, Hang towels, Wash towels',
    'Quick choices when adding prep that are not recipes, separated by commas. Prep recipes from the Recipes tab are offered too.',
  ],
  [
    'Clock-in types for staff',
    'Barista, Training, Meeting',
    'What staff pick from when they clock in, separated by commas. The first is the usual one.',
  ],
  ['Clock-in types for leads', 'Lead, Admin, Training, Meeting', 'What leads pick from when they clock in.'],
  [
    'Clock-in types for managers',
    'Manager, Admin, Training, Meeting',
    'What managers pick from when they clock in. A manager can give anyone extra types in the app (Team › Edit).',
  ],
  [
    'Clock-in types for payroll',
    'Barista = Regular Shift, Lead = Regular Shift, Manager = Admin',
    'Which payroll shift type (from Shift types) each clock-in type counts as. A type not listed here goes to payroll as itself if it is one of the Shift types, otherwise as the first Shift type.',
  ],
  [
    'Payroll template',
    '',
    'Optional. Link to the payroll workbook to copy for each pay period (its Timesheet and Daily Tip Pool are emptied in each copy). Blank = no payroll workbooks.',
  ],
  ['Payroll folder', '', "The Drive folder each pay period's payroll workbook goes into (paste the folder's link)."],
  [
    'Tipped shift types',
    'Regular Shift',
    "Shift types (from Shift types) that share the day's tip pool, separated by commas. Managers change this in the app (More › Payroll › People).",
  ],
  [
    'Pay period starts on',
    '',
    'For Weekly or Every 2 weeks: the first day of any one pay period, e.g. 2026-11-02. Blank = periods start on Mondays.',
  ],
  [
    'Inventory sheet',
    '',
    'The inventory & reorder sheet. Leads and managers count it in the app (Lists › Inventory).',
  ],
  [
    'Inventory tabs',
    'Coffee, In-house, Costco, Paper goods, Other',
    'The tabs in that sheet that hold items (same columns: Item, Category, Vendor, Unit, On hand, Par, Case size, Counted on…). Column M "Active" = No hides an item from counts and reorder without deleting it.',
  ],
  [
    'Menu COGS sheet',
    '',
    "Optional. The Menu COGS Calculator. Managers see each drink recipe's price, cost and COGS % from its Menu Summary tab.",
  ],
  [
    'Prep COGS sheet',
    '',
    "Optional. The Prep COGS Calculator. Managers see each prep recipe's batch cost and cost per fl oz from its Summary tab.",
  ],
  [
    'Push service address',
    '',
    'Your Cloudflare Worker address (https://…workers.dev). Blank = no push notifications.',
  ],
  ['Push service secret', '', "Must match SECRET in the Worker. Don't share it."],
  [
    'Chat service address',
    '',
    'Live Messages (Cloudflare team-chat Worker), e.g. https://team-chat….workers.dev. Blank = Messages run on this sheet (slower; messages saved in the Messages tab).',
  ],
  [
    'Location key',
    'peregrine',
    'Keeps each location apart on the Cloudflare chat and fast-loading services: peregrine for Richardson, westcliffe for Westcliffe. Change only when setting up a new location.',
  ],
  [
    'Data service address',
    '',
    'Fast loading (Cloudflare team-data Worker), e.g. https://team-data….workers.dev. Blank = the app loads straight from this sheet (slower).',
  ],
  ['Data service secret', '', "Must match DATA_SECRET_PEREGRINE in the team-data Worker. Don't share it."],
  ['Chat service secret', '', "Must match SECRET_PEREGRINE in the team-chat Worker. Don't share it."],
  ['Drawer starting cash', '200', 'The cash left in the drawer each night (Drawer count works out the deposit from it).'],
  [
    'Require shift handoff to clock out',
    'On',
    'On or Off. While On, clocking out in the app asks for a short handoff (what ran out, what is prepped, any equipment issue) that the next shift sees on Today. The shop iPad clock-out is not blocked.',
  ],
  [
    'Manual version',
    '2026-11',
    'Change this (e.g. 2026-12) when the Employee Manual changes in a way everyone must re-read. Everyone is asked to sign again.',
  ],
  [
    'Lock tests until the manual is signed',
    'On',
    'On or Off. While On, nobody but a manager can start a test until they have read and signed the current Employee Manual.',
  ],
  ['HR folder', '', 'The Drive folder for HR records (paste its link). Forms are saved as PDFs in a subfolder named for each person.'],
  [
    'Drink Build Menu doc',
    '',
    'Optional. A Google Doc kept matched to the Recipes tab: it is rewritten whenever a drink recipe changes. Leave blank to turn off.',
  ],
  ['Food handler reimbursement (max $)', '15', 'Most we pay back for the food handler course. It goes on the pay period\'s payroll workbook.'],
  ['Food handler due (days after added)', '14', 'The certificate is due this many days after the person was added on the Users tab.'],
  [
    'Owner contact',
    '',
    'Shown when a concern involves the Manager: those go straight to the owner, never through the app.',
  ],
  [
    'Training service secret',
    '',
    "Lets the Training tab open the training portal signed in. Paste the secret the portal shows (run setupTraining in the portal's Apps Script). Don't share it.",
  ],
  ['Push public key', '', 'Must match VAPID_PUBLIC in the Worker.'],
  [
    'Delete chat photos after (days)',
    '60',
    'Photos sent in Messages are deleted from Drive after this many days. The message stays, marked "Photo expired".',
  ],
  [
    'Sales report search',
    '',
    "The Gmail search that finds this shop's daily SkyTab sales report (Lighthouse › Reports › email this report: Daily, Last Day, CSV, sent to the Google account that owns this sheet), e.g. has:attachment newer_than:3d (lighthouse OR skytab). Checked every hour; each email is imported once. Blank = off – keep it blank in a shop whose report isn't in this Gmail.",
  ],
  [
    'Training records folder',
    '',
    'The Drive folder where finished trainee checklists are filed as Google Docs (Training in the app).',
  ],
  [
    'Test results sheet',
    '',
    'The sheet the tests write results to. The app shows each person their own results.',
  ],
  [
    'Lead scoring rubric',
    '',
    'Optional. The Google Doc with the written-test rubric (tables of #, question, a strong answer covers, red flags). Shown next to each answer when a manager grades a Lead test in the app.',
  ],
];

/* ============================================================
   Menu + setup
   ============================================================ */
function onOpen() {
  try {
    moveSecrets_(SpreadsheetApp.getActive());
  } catch (e) {}
  let ui;
  try {
    ui = SpreadsheetApp.getUi(); // only exists when the sheet is open in a browser (not when run from the editor)
  } catch (e) {
    console.log('onOpen adds the Team menu when the sheet is opened. Nothing to do when it is run from the editor.');
    return;
  }
  ui
    .createMenu('Team')
    .addItem('1. Set up', 'setup')
    .addItem('2. Show sign-in codes', 'showCodes')
    .addSeparator()
    .addItem('Sign the selected person out everywhere', 'signOutSelected')
    .addItem('Fast loading: turn on / check', 'setupFastLoading')
    .addItem('Master admin: add someone', 'addMasterAdmin')
    .addSeparator()
    .addItem("Payroll: update this pay period's timesheet", 'payrollUpdateNow')
    .addItem("Payroll: make the last pay period's workbook now", 'payrollMakeLast')
    .addItem("Payroll: make this pay period's workbook now (so far)", 'payrollMakeCurrent')
    .addSeparator()
    .addItem('Sales: check for the SkyTab email now', 'importSalesNow')
    .addToUi();
}

function setup() {
  // Google lets people untick permissions on the consent screen; this asks again for any that are missing
  // (Drive for chat photos, external requests for push), instead of failing later inside the app.
  try {
    ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  } catch (e) {
    if (/authoriz|permission/i.test(String(e))) throw e;
  }
  const ss = SpreadsheetApp.getActive();
  const props = PROPS_();
  const isCopy = props.getProperty('SHEET_ID') !== ss.getId();
  writeStartHere_(ss);
  const hadShifts = !!ss.getSheetByName('Shifts');
  if (hadShifts) ensureShiftIds_(ss); // publish what's already there before new columns appear
  buildSettings_(ss);
  Object.keys(TABS).forEach((t) => buildTab_(ss, t));
  if (isCopy) props.setProperties({ SHEET_ID: ss.getId(), SECRET: newId_(40) });
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', newId_(40));
  fixUsers_(ss, isCopy);
  if (isCopy && typeof setupNewLocation_ === 'function') {
    try {
      buildSettings_(ss);
      setupNewLocation_(ss); // a copied sheet is a new location: its own name, Drive folder and documents
    } catch (e) {
      console.warn('new location: ' + e);
    }
  }
  if (!hadShifts) props.setProperty('DRAFTS_V', '1');
  dirty_('*');
  ['Start Here', 'Settings', 'Users'].forEach((n, i) => move_(ss, n, i + 1));
  ['Checklist log', 'Reads', 'Audit', 'Messages', 'Chat reads', 'Reminder log', 'Push', 'Recipe snapshot', 'Recipe change reads', 'Manual progress'].forEach((n) => {
    const s = ss.getSheetByName(n);
    if (s) {
      move_(ss, n, ss.getSheets().length);
      s.setTabColor('#bbbbbb');
    }
  });
  const blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
  if (!APP_().getProjectTriggers().some((t) => t.getHandlerFunction() === 'sendShiftReminders'))
    APP_().newTrigger('sendShiftReminders').timeBased().everyMinutes(15).create();
  salesTrigger_();
  try {
    trSeedContent_(ss); // Manual, Manual checks and Resource pages tabs, filled once from TrainingContent.gs
    trMenuDoc_(ss); // the Drink Build Menu doc, matched to Recipes
  } catch (e) {
    console.warn('training content: ' + e);
  }
  ss.setActiveSheet(ss.getSheetByName('Start Here'));
  SpreadsheetApp.getUi().alert(
    'Set up done',
    'Next: add your team on the Users tab, then follow Step 3 on the Start Here tab.',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

function buildSettings_(ss) {
  let sh = ss.getSheetByName('Settings');
  if (!sh) {
    sh = ss.insertSheet('Settings');
    sh.getRange(1, 1, 1, 3).setValues([['Setting', 'Your choice', 'What it means']]);
  }
  const have = sh.getLastRow() ? sh.getRange(1, 1, sh.getLastRow(), 1).getValues().flat().map(String) : [];
  SETTINGS.concat(typeof SETUP_SETTINGS_ !== 'undefined' ? SETUP_SETTINGS_ : []).forEach(([l, d, h]) => {
    if (have.indexOf(l) < 0) sh.appendRow([l, d, h]);
  });
  head_(sh, 3);
  sh.setColumnWidth(1, 220);
  sh.setColumnWidth(2, 360);
  sh.setColumnWidth(3, 520);
  sh.getRange(2, 2, sh.getLastRow() - 1, 1).setBackground('#fff8e1');
}

function buildTab_(ss, name) {
  const header = TABS[name];
  let sh = ss.getSheetByName(name);
  if (sh) {
    const n = sh.getLastColumn();
    if (n < header.length) {
      sh.getRange(1, n + 1, 1, header.length - n).setValues([header.slice(n)]);
      head_(sh, header.length);
    }
    return;
  }
  sh = ss.insertSheet(name);
  sh.getRange(1, 1, 1, header.length).setValues([header]);
  head_(sh, header.length);
  const text = (c) => sh.getRange(2, c, 999, 1).setNumberFormat('@');
  const list = (c, items) =>
    sh
      .getRange(2, c, 999, 1)
      .setDataValidation(
        SpreadsheetApp.newDataValidation().requireValueInList(items, true).setAllowInvalid(false).build()
      );
  const box = (c) =>
    sh.getRange(2, c, 999, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  if (name === 'Users') {
    list(2, ROLES);
    text(3);
    box(4);
    sh.getRange(2, 7, 999, 2).setFontColor('#888888');
    list(10, REMIND_);
    sh.getRange(2, 11, 999, 1).setNumberFormat('$#,##0.00');
    box(12);
  }
  if (name === 'Shifts') {
    text(1);
    text(2);
    text(3);
  }
  if (name === 'Requests') {
    text(5);
    text(11);
    list(4, ['Time off', 'Swap', 'Cover']);
    list(7, ['Pending', 'Approved', 'Denied', 'Cancelled']);
  }
  if (name === 'Checklists') box(4);
  if (name === 'Announcements') {
    box(6);
    box(7);
    sh.getRange(2, 5, 999, 1).setWrap(true);
  }
  if (name === 'Links') list(3, ['Everyone', 'Leads and managers', 'Managers']);
  if (name === 'Tests') list(5, ['Everyone', 'Leads and managers', 'Managers', 'Only people picked']);
  if (name === 'Availability') {
    text(3);
    text(4);
    text(5);
  }
  if (name === 'Time clock') {
    text(3);
  }
  if (name === 'Prep') {
    text(4);
  }
  if (name === 'Trainees') {
    text(4);
    text(6);
  }
  if (name === 'Links') list(5, ['', 'Drive']);
  if (name === 'Recipes') {
    list(2, ['Drink', 'Prep']);
    box(11);
    list(12, ['Everyone', 'Leads and managers', 'Managers']);
    sh.getRange(2, 7, 999, 3).setWrap(true).setVerticalAlignment('top');
    sh.setColumnWidth(7, 280);
    sh.setColumnWidth(8, 380);
  }
  if (name === 'Channels') {
    list(3, ['channel', 'group', 'dm']);
    list(5, ['Everyone', 'Leads and managers', 'Managers']);
  }
  const ex = examples_(name);
  if (ex.length)
    sh.getRange(2, 1, ex.length, header.length).setValues(
      ex.map((r) => header.map((_, i) => (r[i] === undefined ? '' : r[i])))
    );
  sh.autoResizeColumns(1, header.length);
}

/** The Level I skill checklist from the Lead Training Guide. Edit the Training items tab to change it. */
const TRAIN_ITEMS_ = [
  [
    'Shifts 1–4 (untipped)',
    'Coffee Fundamentals session',
    'Attended; can explain seed, species, processing, brew methods',
  ],
  ['Shifts 1–4 (untipped)', 'Steps of Service + 10/5ft', 'Greets and guides a guest the house way'],
  ['Shifts 1–4 (untipped)', 'Dress code, tip pool, shift drinks', 'Knows the rules'],
  ['Shifts 1–4 (untipped)', 'Food handler certificate', 'Copy given to the Manager by end of week 2'],
  ['Shifts 1–4 (untipped)', 'Drip coffee', 'Grind 9.5, 135g portions'],
  ['Shifts 1–4 (untipped)', 'Hot tea', 'Black: kettle, 4 min · Green: Curtis, 3 min · asks about sweetener'],
  ['Shifts 1–4 (untipped)', 'House espresso knowledge', '17.5g, 20–24 sec, 1.5oz'],
  ['Shifts 1–4 (untipped)', 'Single-origin espresso', '18g, puck screen, 20–24 sec, 1.5oz'],
  ['Shifts 1–4 (untipped)', 'Taste diagnosis', 'Fixes sour (finer) and bitter (coarser) shots'],
  ['Shifts 1–4 (untipped)', 'Americano hot / iced', 'Iced: cup full of ice first'],
  ['Shifts 1–4 (untipped)', 'Milk texture and temp', 'Latte 145–155F, cappuccino 130–140F, cortado ~130F'],
  ['Shifts 1–4 (untipped)', 'Core drinks', 'Latte, cappuccino, cortado, macchiato, café au lait'],
  ['Shifts 1–4 (untipped)', 'Kid-temp drinks', 'Steamers and hot chocolate at 120–130F'],
  ['Shifts 1–4 (untipped)', 'Pour over knowledge', 'Filling canisters, and understanding the brew recipe'],
  ['Shifts 1–4 (untipped)', 'Flavored and signature lattes', 'Clear 32g, dark 40g, same hot or iced'],
  ['Shifts 1–4 (untipped)', 'Seasonals', 'Current seasonal menu'],
  ['Shifts 1–4 (untipped)', 'Tea lattes', 'Matcha (40g), chai, London Fog, hot and iced'],
  ['Shifts 1–4 (untipped)', 'POS orders and modifiers', 'Accurate item, size, milk, syrup'],
  [
    'Shifts 5–8 (tipped)',
    'Register on a real shift',
    'Accurate orders, cash handled correctly, tip split at shift change',
  ],
  ['Shifts 5–8 (tipped)', 'Iced menu', 'Lemonades, cream sodas, craft drinks'],
  ['Shifts 5–8 (tipped)', 'Multiple tickets', 'Keeps 2–3 tickets moving in a sensible order'],
  ['Shifts 5–8 (tipped)', 'Opening', 'Checklist done in a timely manner'],
  ['Shifts 5–8 (tipped)', 'Closing', 'Checklist done in a timely manner'],
  ['Shifts 5–8 (tipped)', 'Drawer count (with Lead)', 'Counts, rounds, $200 base, knows the $5 rule'],
  ['Shifts 5–8 (tipped)', 'Rush on bar', 'Holds bar through a rush'],
];
function examples_(name) {
  const tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone(),
    d = (n) => Utilities.formatDate(new Date(Date.now() + n * 864e5), tz, 'yyyy-MM-dd');
  switch (name) {
    case 'Users':
      return [['Salem', 'Manager', '', true, '', '', '', 1, new Date()]];
    case 'Checklists':
      return [
        ['Opening', 'Turn on espresso machine and grinders', 1, true],
        ['Opening', 'Dial in espresso – log the recipe', 2, true],
        ['Opening', 'Stock milk, cups, lids', 3, true],
        ['Opening', 'Count the drawer', 4, true],
        ['Mid', 'Wipe down bar and condiment station', 1, true],
        ['Mid', 'Restock pastries and cups', 2, true],
        ['Closing', 'Backflush and clean group heads', 1, true],
        ['Closing', 'Clean grinders and empty hoppers', 2, true],
        ['Closing', 'Close the drawer', 3, true],
        ['Closing', 'Take out trash and recycling', 4, true],
      ];
    case 'Announcements':
      return [
        [
          'a01',
          new Date(),
          'Salem',
          'Welcome to the team app',
          'Check your checklists, the schedule and announcements here. Tap "Got it" so I know you saw this.',
          true,
          true,
        ],
      ];
    case 'Shifts':
      return [
        [d(0), '06:30', '12:30', 'Salem', 'Lead'],
        [d(1), '12:00', '18:00', 'Salem', 'Bar'],
      ];
    case 'Channels':
      return [
        ['general', 'General', 'channel', '', 'Everyone', 'Setup', new Date()],
        ['training', 'Training', 'channel', '', 'Everyone', 'Setup', new Date()],
        ['inventory', 'Inventory', 'channel', '', 'Everyone', 'Setup', new Date()],
        ['schedule', 'Schedule & swaps', 'channel', '', 'Everyone', 'Setup', new Date()],
        ['leads', 'Leads & managers', 'channel', '', 'Leads and managers', 'Setup', new Date()],
      ];
    case 'Training items':
      return TRAIN_ITEMS_.map((r, i) => [r[0], r[1], r[2], i + 1]);
    case 'Tests':
      return [
        ['Barista Level I', '?level=1', 'Barista Level I', '', 'Everyone', 1],
        ['Barista Level II', '?level=2', 'Barista Level II', 'Barista Level I', 'Everyone', 2],
        ['Coffee Knowledge', '', 'Coffee Knowledge', 'Barista Level I', 'Everyone', 3],
        ['Lead assessment', '?level=3', 'Lead (Level III)', 'Barista Level II', 'Everyone', 4],
        [
          'Specialist: coffee knowledge',
          '?level=4',
          'Level IV Coffee Knowledge',
          'Lead assessment',
          'Leads and managers',
          5,
        ],
      ];
    case 'Recipes':
      return [
        [
          'Vanilla Latte',
          'Drink',
          'Flavored Lattes',
          '12oz hot · 16oz iced',
          'Latte mug / iced cup',
          '',
          'Espresso shot\n32g vanilla syrup\n10oz milk',
          'Pump the syrup into the cup\nPull the shot over the syrup\nSteam the milk to 145–155F (iced: cold milk over ice)',
          'Syrup grams are the same hot or iced.',
          1,
          true,
          'Everyone',
          'Vanilla Latte (12oz)',
        ],
        [
          'Simple Syrup',
          'Prep',
          'Syrups',
          '½ gal',
          '36oz bottles',
          '2 weeks, fridge',
          '1,300g white sugar\n550g warm water\n500g cold water',
          "Add the sugar to the blender, then the warm water\nBlend on low\nAdd the cold water and keep blending\n!Stir as needed so the blade doesn't burn out",
          '',
          2,
          true,
          'Everyone',
          '',
        ],
      ];
    case 'Links':
      return [
        ['Employee manual', 'https://drive.google.com', 'Everyone', 1],
        ['Drink build menu', 'https://drive.google.com', 'Everyone', 2],
        ['Payroll & admin', 'https://drive.google.com', 'Managers', 3],
      ];
  }
  return [];
}

/** Every person gets an ID, a sign-in version and a unique 4-digit code. */
function fixUsers_(ss, regenerate) {
  const sh = ss.getSheetByName('Users'),
    rows = vals_(sh);
  const used = {};
  rows.forEach((r) => {
    if (!regenerate && /^\d{4}$/.test(String(r[2]))) used[String(r[2])] = 1;
  });
  rows.forEach((r, i) => {
    if (!String(r[0]).trim()) return;
    const row = i + 2;
    if (!r[1]) sh.getRange(row, 2).setValue('Staff');
    if (r[3] === '' || r[3] === null) sh.getRange(row, 4).setValue(true);
    if (!r[6] || regenerate) sh.getRange(row, 7).setValue(newId_(16));
    if (!r[7]) sh.getRange(row, 8).setValue(1);
    if (!r[8]) sh.getRange(row, 9).setValue(new Date());
    if (regenerate || !/^\d{4}$/.test(String(r[2]))) {
      const c = newCode_(used);
      used[c] = 1;
      sh.getRange(row, 3).setNumberFormat('@').setValue(c);
    }
  });
}

function newCode_(used) {
  let c;
  do {
    c = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  } while (used[c] || /^(\d)\1{3}$/.test(c) || '0123456789'.indexOf(c) >= 0 || '9876543210'.indexOf(c) >= 0);
  return c;
}
function newId_(n) {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, n);
}

function showCodes() {
  const ss = SpreadsheetApp.getActive();
  fixUsers_(ss, false);
  const app = setting_(ss, 'App address') || '(set Settings › App address)';
  const list = vals_(ss.getSheetByName('Users'))
    .filter((r) => r[0] && truthy_(r[3]))
    .map((r) => '<li><b>' + esc_(r[0]) + '</b> (' + esc_(r[1]) + ') · code <b>' + esc_(r[2]) + '</b></li>')
    .join('');
  SpreadsheetApp.getUi().showModalDialog(
    HtmlService.createHtmlOutput(
      '<div style="font:14px/1.5 sans-serif"><p><b>Everyone opens:</b> <a href="' +
        esc_(app) +
        '" target="_blank">' +
        esc_(app) +
        '</a> and adds it to their home screen.</p><p>Each person signs in with their first name and <b>their own code</b>. Tell each person only theirs.</p><ul>' +
        list +
        '</ul><p style="color:#a33">A code got out? Managers can give someone a new code in the app (Team › person › New code), which signs them out everywhere.</p></div>'
    )
      .setWidth(560)
      .setHeight(420),
    'Sign-in codes'
  );
}

function signOutSelected() {
  const ss = SpreadsheetApp.getActive(),
    sh = ss.getActiveSheet(),
    ui = SpreadsheetApp.getUi();
  if (sh.getName() !== 'Users' || sh.getActiveRange().getRow() < 2) {
    ui.alert('Select a person on the Users tab first.');
    return;
  }
  const r = sh.getActiveRange().getRow();
  sh.getRange(r, 8).setValue((Number(sh.getRange(r, 8).getValue()) || 1) + 1);
  ui.alert(sh.getRange(r, 1).getValue() + ' is signed out on every phone.');
}

function writeStartHere_(ss) {
  let sh = ss.getSheetByName('Start Here');
  if (!sh) sh = ss.insertSheet('Start Here', 0);
  sh.clear();
  const L = [
    ['Team app – start here'],
    [''],
    ['Step 1 – the team'],
    ['   Users tab: one row per person – first name and role (Manager, Lead or Staff). Codes are made for you.'],
    ['   Managers can also add people, change roles, give new codes and turn people off from the app itself.'],
    [''],
    ['Step 2 – what shows in the app'],
    ['   Checklists: the tasks for each shift checklist. Shifts: the schedule. Announcements, Links: optional.'],
    [''],
    ['Step 3 – turn on the server (once)'],
    [
      '   Extensions › Apps Script › Deploy › New deployment › Web app. Execute as: Me. Who has access: Anyone. Deploy.',
    ],
    [
      "   Copy the Web app URL into Settings › Server address, and send it to whoever set up the app (it goes into the app's config.js).",
    ],
    [''],
    ['Step 4 – tell the team'],
    [
      '   Team › 2. Show sign-in codes. Everyone opens the app address on their phone, signs in with first name + code, and adds it to the home screen.',
    ],
    [''],
    ['Grey tabs (Checklist log, Reads, Audit) are written by the app. Leave them alone.'],
    [''],
    ['Editing the Employee Manual and resource pages'],
    ['   Manual, Manual checks and Resource pages tabs: one row per section or question. Changes show in the app within a few minutes.'],
    ['   In the Text column:  ## Heading   ·   - bullet   ·   1. numbered step   ·   [ ] tap-to-check item   ·   **bold**   ·   *italic*'],
    ['   Note: … / Tip: … / Warning: …  makes a box   ·   | a | b |  is a table row (first row = header)   ·   ?? Question | Answer  is tap-to-reveal'],
    ['   {{deposit}} shows the drawer calculator   ·   {{list Drawer close}} shows a button that opens that checklist in Lists   ·   a blank line starts a new paragraph'],
    ['   When the manual changes in a way everyone must re-read, change Settings › Manual version and everyone is asked to sign again.'],
  ];
  sh.getRange(1, 1, L.length, 1).setValues(L);
  sh.getRange(1, 1).setFontSize(16).setFontWeight('bold');
  [3, 7, 10, 14, 19].forEach((r) => sh.getRange(r, 1).setFontWeight('bold'));
  sh.setColumnWidth(1, 900);
}

/* ============================================================
   Web API (the phone app posts JSON here)
   ============================================================ */
function doGet(e) {
  if (e && e.parameter && e.parameter.cal) return calendar_(String(e.parameter.cal));
  if (e && e.parameter && e.parameter.w) return widget_(String(e.parameter.w)); // the manager's iPhone widget (5.53)
  if (e && e.parameter && e.parameter.state && (e.parameter.realmId || e.parameter.error)) return booksCallback_(e); // QuickBooks sign-in coming back (Books.gs)
  return json_({ ok: true, app: 'The Shop', version: VERSION });
}

function doPost(e) {
  let body = {};
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (_) {
    return json_({ error: 'Bad request' });
  }
  MEMO_ = {};
  REQ_ = { t0: Date.now(), fn: String(body.fn || ''), call: body.call ? String(body.call) : undefined };
  roAuto_();
  try {
    if (body.fn === 'info') return json_(info_());
    if (body.fn === 'signIn') return json_(signIn_(body.name, body.code));
    if (body.fn === 'joinInfo') return json_(joinInfo_(body.invite));
    if (body.fn === 'join') return json_(join_(body.invite, body.phone, body.email));
    if (body.fn === 'api') return json_(api_(body.token, body.p || {}));
    if (body.fn === 'ticks') {
      const ss = SpreadsheetApp.getActive();
      who_(ss, body.token);
      return json_({ ok: true, ticks: ticks_(ss) });
    }
    const fnFeature = { chatTicket: 'chat', chat: 'chat', chatSearch: 'chat', photo: 'chat', inventory: 'inventory', recipeCosts: 'recipes', tests: 'tests' }[body.fn];
    if (fnFeature && !feat_(fnFeature)) return json_({ error: 'That part of the app is turned off for this shop' });
    if (body.fn === 'chatTicket') return json_(chatTicket_(body.token));
    if (body.fn === 'hr') {
      if (typeof hr_ !== 'function') throw new Error('The Training files are missing on the server: add Training.gs and TrainingContent.gs in Apps Script');
      return json_(hr_(body.token, body.call, body.args || {}));
    }
    if (body.fn === 'brand') return json_(typeof brandImages_ === 'function' ? brandImages_(SpreadsheetApp.getActive()) : { ok: true }); // logo and icon (public, like the sign-in screen)
    if (body.fn === 'setup') {
      if (typeof setupApi_ !== 'function') throw new Error('Shop setup is missing on the server: add Setup.gs in Apps Script');
      return json_(setupApi_(body.token, body.call, body.args || {}));
    }
    if (body.fn === 'chatPush') return json_(chatPush_(body.args && body.args[0], body.args && body.args[1]));
    if (body.fn === 'chat') return json_(chat_(body.token, body.channel, body.text, body.photo, body));
    if (body.fn === 'chatSearch') return json_(chatSearch_(body.token, body.q));
    if (body.fn === 'photo') return json_(photo_(body.token, body.id));
    if (body.fn === 'file') return json_(file_(body.token, body.id));
    if (body.fn === 'inventory') return json_(inventory_(body.token, body.counts, body));
    if (body.fn === 'recipeCosts') return json_(recipeCosts_(body.token));
    if (body.fn === 'reports') return json_(reports_(body.token, body.call, body.args || {})); // Manager › Reports (Reports.gs)
    if (body.fn === 'evals') return json_(evals_(body.token, body.call, body.args || {})); // Monthly evaluations (Evals.gs)
    if (body.fn === 'cogs') return json_(cogs_(body.token, body.call, body.args || {})); // Manager › COGS (Cogs.gs)
    if (body.fn === 'books') return json_(books_(body.token, body.call, body.args || {})); // Manager › Financial › QuickBooks (Books.gs)
    if (body.fn === 'roastery') return json_(roastery_(body.token, body.call, body.args || {})); // Roastery & wholesale (Roastery.gs)
    if (body.fn === 'payroll') {
      if (!feat_('payroll')) return json_({ error: 'That part of the app is turned off for this shop' });
      return json_(payroll_(body.token, body.call, body.args || {}));
    }
    if (body.fn === 'cupPdf') {
      if (!feat_('tools')) return json_({ error: 'That part of the app is turned off for this shop' });
      return json_(cupPdf_(body.token, body.ids, body.logo));
    }
    if (body.fn === 'tests') {
      const ss = SpreadsheetApp.getActive(),
        me = who_(ss, body.token);
      return json_({
        ok: true,
        tests: tests_(ss, me),
        portal: trainingUrl_(ss, me),
        results: me.role === 'Manager' ? setting_(ss, 'Test results sheet') : '',
        team: me.role === 'Manager' ? testTeam_(ss) : null,
      });
    }
    return json_({ error: 'Unknown request' });
  } catch (err) {
    return json_({ error: String((err && err.message) || err).replace(/^Error:\s*/, '') });
  }
}
/* Timing: one line per request in Apps Script › Executions (click a run to see it), so slow requests show what they were:
   which call or actions, how long it waited for the lock, how long building the data took and which sections it rebuilt. */
let REQ_ = null;
function json_(o) {
  if (REQ_)
    try {
      REQ_.ms = Date.now() - REQ_.t0;
      delete REQ_.t0;
      if (o && o.error) REQ_.error = String(o.error).slice(0, 80);
      console.log('[timing] ' + JSON.stringify(REQ_));
      REQ_ = null;
    } catch (e) {}
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function info_() {
  const ss = SpreadsheetApp.getActive();
  return { ok: true, name: setting_(ss, 'Shop name') || 'Team', version: VERSION };
}

/** First name + 4-digit code → a signed sign-in token. 5 wrong tries locks that name 15 min; 25 in an hour pauses everyone for an hour. */
function signIn_(name, code) {
  const ss = SpreadsheetApp.getActive();
  if (PROPS_().getProperty('SHEET_ID') !== ss.getId())
    throw new Error("The app isn't set up yet. Ask your manager.");
  const n = String(name || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .slice(0, 60),
    c = String(code || '').trim();
  if (!n || !/^\d{4}$/.test(c)) throw new Error('Type your first name and your 4-digit code.');
  const cache = CACHE_(),
    k1 = 'pin_' + Utilities.base64EncodeWebSafe(n).slice(0, 80);
  if (Number(cache.get('pin_all') || 0) >= 25) throw new Error('Too many wrong codes. Sign-in is paused for an hour.');
  if (Number(cache.get(k1) || 0) >= 5) throw new Error('Too many wrong codes for that name. Try again in 15 minutes.');
  if (vals_(ss.getSheetByName('Users')).some((r) => String(r[0]).trim() && (!r[6] || !/^\d{4}$/.test(String(r[2]))))) {
    fixUsers_(ss, false);
    dirty_('Users');
  } // people typed straight into the sheet
  const users = vals_(ss.getSheetByName('Users')).filter((r) => String(r[0]).trim() && truthy_(r[3]) && r[6]);
  let match = users.filter((r) => String(r[0]).trim().toLowerCase().replace(/\s+/g, ' ') === n);
  if (!match.length) match = users.filter((r) => String(r[0]).trim().toLowerCase().split(/\s+/)[0] === n);
  const hit = match.find((r) => String(r[2]).trim() === c);
  if (!hit) {
    cache.put(k1, String(Number(cache.get(k1) || 0) + 1), 900);
    cache.put('pin_all', String(Number(cache.get('pin_all') || 0) + 1), 3600);
    throw new Error(
      match.length > 1
        ? 'More than one person has that first name – type your full name.'
        : "That name and code don't match."
    );
  }
  cache.remove(k1);
  const issued = String(Date.now());
  return { token: 'T.' + hit[6] + '.' + issued + '.' + sig_(hit, issued), name: String(hit[0]), role: role_(hit[1]) };
}

function sig_(r, issued) {
  return Utilities.computeHmacSha256Signature(
    [r[6], String(r[2]).trim(), Number(r[7]) || 1, issued].join('|'),
    PROPS_().getProperty('SECRET') || 'x'
  )
    .map((b) => ('0' + ((b + 256) % 256).toString(16)).slice(-2))
    .join('')
    .slice(0, 32);
}
function role_(v) {
  return ROLES.indexOf(String(v)) >= 0 ? String(v) : 'Staff';
}

/* ----- Lead permissions: what each Lead may do, switched on and off per person by a manager (Manager › Team › a Lead ›
   Permissions). Stored in Users › Lead permissions as the keys that are on ("none" = all off; blank = the defaults below,
   which match what Leads could do before 5.34 – except editing the schedule, now off unless a manager turns it on).
   Managers can do everything; Staff and the shop iPad none of it. Every check is made here on the server. ----- */
const LEAD_PERMS_ = [
  // key, on by default
  ['schedView', true], // the full schedule: everyone's shifts, drafts and changes, availability, 8 weeks ahead
  ['schedEdit', false], // add, change, copy, clear and publish shifts (needs schedView)
  ['swaps', true], // approve or deny swaps and covers (never time off); managers are notified
  ['news', true], // post and remove announcements, see who has read them
  ['prep', true], // remove anyone's prep requests
  ['train', true], // Level I training checklists and the Progress dashboard
  ['cup', true], // cupping records
  ['projects', false], // start projects and give to-dos to other people (everyone keeps their own to-dos)
  ['channels', true], // create and edit chat channels
  ['labor', true], // labor now: who is on the clock and today's running total (no wages)
  ['timeView', false], // time sheets: everyone's punches and hours (no wages)
  ['punches', false], // fix punches (needs timeView)
  ['pay', false], // payroll (shows wages)
  ['team', false], // Team & sign-in codes for Staff and Leads (shows wages; never managers' codes)
  ['reports', false], // Manager › Reports
  ['cogs', false], // Manager › COGS
  ['testEdit', false], // send changes to tests, study guides and the skill checklist (a manager approves each one)
  ['miles', false], // the company vehicle's mileage log (kept by the roastery; the person also needs a sign-in there)
];
const LEAD_PERM_KEYS_ = LEAD_PERMS_.map((x) => x[0]);
/** A Lead's switches from their Users cell. */
function leadPerms_(cell) {
  const s = String(cell == null ? '' : cell).trim(),
    list = /^none$/i.test(s) ? [] : s.split(/[\s,]+/),
    on = {};
  LEAD_PERMS_.forEach(([k, d]) => (on[k] = s ? list.indexOf(k) >= 0 : d));
  if (!on.schedView) on.schedEdit = false;
  if (!on.timeView) on.punches = false;
  return on;
}
/** Everything this person may do: { schedView: true, … }. */
function perms_(me) {
  const out = {};
  if (!me || (me.role !== 'Manager' && me.role !== 'Lead')) {
    LEAD_PERM_KEYS_.forEach((k) => (out[k] = false));
    return out;
  }
  if (me.role === 'Manager') {
    LEAD_PERM_KEYS_.forEach((k) => (out[k] = true));
    return out;
  }
  const key = 'perm:' + me.id;
  if (MEMO_[key]) return MEMO_[key];
  const r = rv_(SpreadsheetApp.getActive(), 'Users').find((x) => String(x[6]) === String(me.id));
  return (MEMO_[key] = leadPerms_(r ? r[19] : ''));
}
const can_ = (me, k) => !!perms_(me)[k];
/** A Lead fixing punches never changes their own or a manager's – those stay with a manager. */
function punchGuard_(ss, me, name, id) {
  const names = [String(name || '').trim()];
  if (id) {
    const sh = ss.getSheetByName('Time clock'),
      r = sh && findRow_(sh, id);
    if (r) names.push(String(sh.getRange(r, 2).getValue()).trim());
  }
  const us = vals_(ss.getSheetByName('Users'));
  names.forEach((n) => {
    if (n === me.name) throw new Error('Ask a manager to fix your own punches');
    const u = us.find((x) => String(x[0]).trim() === n);
    if (u && role_(u[1]) === 'Manager') throw new Error("Only a manager can change a manager's punches");
  });
}
const needCan_ = (me, k, what) => {
  if (!can_(me, k)) throw new Error(me.role === 'Lead' ? 'A manager needs to turn on “' + what + '” for you first' : 'Only managers and leads can do that');
};

/** Token → the signed-in person, or an error the app turns into the sign-in screen. */
/** How long a sign-in lasts: Settings › Ask for the code again every, or the shorter manager limit (default 7 days) for managers. */
function signInDays_(ss, role) {
  if (role === 'Shop') return 0; // the counter iPad stays signed in (a new code in Team signs it out)
  const all = Number(setting_(ss, 'Ask for the code again every') || 60),
    raw = setting_(ss, 'Managers sign in again every'),
    mgr = raw === '' ? 7 : Number(raw) || 0;
  if (role !== 'Manager' || !mgr) return all;
  return all > 0 ? Math.min(all, mgr) : mgr;
}
function who_(ss, token) {
  const [t, id, issued, sig] = String(token || '').split('.');
  if (t !== 'T' || !id || PROPS_().getProperty('SHEET_ID') !== ss.getId())
    throw new Error('signin: please sign in');
  const rows = rv_(ss, 'Users'),
    i = rows.findIndex((r) => String(r[6]) === id),
    r = rows[i];
  if (!r || !truthy_(r[3]) || sig_(r, issued) !== sig) throw new Error('signin: please sign in');
  const days = signInDays_(ss, role_(r[1]));
  if (days > 0 && Date.now() - Number(issued) > days * 864e5)
    throw new Error('signin: it has been ' + days + (days === 1 ? ' day' : ' days') + ' – please sign in again');
  touch_(ss, id, i + 2);
  return { name: String(r[0]), role: role_(r[1]), id, row: i + 2 };
}

/* ----- "last active": kept in the script cache (cheap, every request) and written to Users › Last active at most every 10 minutes ----- */
function touch_(ss, id, row) {
  try {
    const c = CACHE_(),
      now = Date.now();
    if (now - Number(c.get('seen_' + id) || 0) < 30000) return;
    c.put('seen_' + id, String(now), 21600);
    if (now - Number(c.get('seenp_' + id) || 0) < 600000) return;
    c.put('seenp_' + id, String(now), 21600);
    const sh = ss.getSheetByName('Users');
    if (sh.getLastColumn() < TABS.Users.length) buildTab_(ss, 'Users');
    sh.getRange(row, 15).setValue(new Date(now));
  } catch (e) {}
}
/** id → last-active time (ms) for everyone who hasn't hidden it. You always see your own. */
function activeMap_(ss, users, me) {
  const live = users.filter((r) => truthy_(r[3]) && r[6]),
    out = {};
  let c = {};
  try {
    c = CACHE_().getAll(live.map((r) => 'seen_' + r[6]));
  } catch (e) {}
  live.forEach((r) => {
    const id = String(r[6]);
    if (id !== me.id && !pushPrefs_(r).active) return;
    const ms = Math.max(Number(c['seen_' + id] || 0), toMs_(r[14]));
    if (ms) out[id] = ms;
  });
  return out;
}

const QUICK_ACTIONS_ = ['read', 'readHandoff', 'donePrep', 'pinChat'],
  QUICK_TICKS_ = ['check', 'closerFollowup']; // also quick for apps that ask for "ticks" with the reply (5.75)
/** Work an action leaves for after the save lock is released (e.g. posting to the chat service), so nobody else's save waits on it. */
let AFTER_ = [];
/**
 * Today's checklist ticks and finished prep, and nothing else (5.75): small and quick, so the iPad and phones can ask
 * every few seconds and show each other's ticks without a full load. at = when it was read, so a device can tell which
 * of two copies is newer.
 */
function ticks_(ss) {
  const tz = ss.getSpreadsheetTimeZone(),
    now = new Date(),
    day = Utilities.formatDate(now, tz, 'yyyy-MM-dd'),
    c = CACHE_(),
    key = 'TK' + VERSION + ':' + day + ':' + gen_('Checklist log') + ':' + gen_('Prep') + ':' + gen_('*');
  let got = null;
  try {
    got = JSON.parse(c.get(key) || 'null');
  } catch (e) {}
  if (!got) {
    got = {
      list: feat_('lists')
        ? tail_(ss.getSheetByName('Checklist log'), 800)
            .filter((r) => ymd_(r[0], tz) === day)
            .map((r) => [String(r[1]), String(r[2]), String(r[3] || ''), toIso_(r[4])])
        : [],
      prep: feat_('prep')
        ? tail_(ss.getSheetByName('Prep'), 200)
            .filter((r) => r[0] && r[9])
            .map((r) => [String(r[0]), String(r[8] || ''), toIso_(r[9])])
        : [],
    };
    try {
      c.put(key, JSON.stringify(got), 120);
    } catch (e) {}
  }
  return { day, at: now.toISOString(), list: got.list, prep: got.prep };
}
function api_(token, p) {
  const t0 = Date.now(),
    ss = SpreadsheetApp.getActive(),
    me = who_(ss, token);
  fixIds_(ss);
  // Several edits can arrive in one request (the app batches quick changes): one lock, one rebuild of the data.
  const batch = Array.isArray(p.actions),
    list = batch ? p.actions.slice(0, 50) : p.action ? [p] : [];
  if (REQ_) REQ_.who = me.role;
  if (list.length) {
    if (REQ_) REQ_.acts = list.map((a) => String(a.action)).join(',');
    const lock = LOCK_(),
      tw = Date.now();
    lock.waitLock(20000);
    if (REQ_) REQ_.lockWait = Date.now() - tw;
    const touched = [],
      ids = {},
      results = [];
    AFTER_ = [];
    try {
      list.forEach((a0) => {
        const a = Object.assign({}, a0);
        if (a.id && ids[a.id]) a.id = ids[a.id]; // an edit to a shift added earlier in this batch
        try {
          const r = act_(ss, me, a, touched);
          if (a.cid && r && r.id) ids[a.cid] = r.id;
          results.push(r === undefined ? null : r);
        } catch (e) {
          if (!batch) throw e;
          results.push({ error: String((e && e.message) || e).replace(/^Error:\s*/, '') });
        }
      });
      SpreadsheetApp.flush();
    } finally {
      dirty_(touched);
      lock.releaseLock();
    }
    if (REQ_) REQ_.write = Date.now() - t0;
    AFTER_.splice(0).forEach((f) => f());
    // Taps the app has already shown (read an announcement or handoff, tick prep, pin a chat) don't wait for the whole
    // data rebuild: the reply just confirms them, and the fresh data comes from the fast-loading copy within a minute.
    // With p.ticks (5.75 apps) checklist ticks and the closing follow-up are quick too: the reply carries today's ticks.
    if (list.every((a) => QUICK_ACTIONS_.indexOf(String(a.action)) >= 0 || (p.ticks && QUICK_TICKS_.indexOf(String(a.action)) >= 0)) && !results.some((r) => r && r.error)) {
      if (REQ_) REQ_.quick = true;
      return { ok: true, version: VERSION, partial: true, updated: new Date().toISOString(), edge: dataLive_(ss) ? setting_(ss, 'Data service address').replace(/\/+$/, '') : '', results, ticks: p.ticks ? ticks_(ss) : undefined, ms: Date.now() - t0 };
    }
    const ts = Date.now(),
      out = state_(ss, who_(ss, token), batch && p.slim, p.have);
    if (REQ_) REQ_.state = Date.now() - ts;
    if (batch) out.results = results;
    else if (results[0] !== null) out.result = results[0];
    out.ms = Date.now() - t0;
    return out;
  } else {
    const lock = LOCK_();
    if (lock.tryLock(1500)) lock.releaseLock();
  } // don't make readers wait long for someone else's save
  if (p.hoHist) {
    const out = { ok: true, hoHist: handoffsRange_(ss, me, p.hoHist) };
    out.ms = Date.now() - t0;
    return out;
  } // the Handoffs screen: a day or week of handoffs (managers), or the last few days for your shifts
  if (p.hist) {
    const out = hist_(ss, me, p.hist);
    out.ms = Date.now() - t0;
    return out;
  } // older weeks, fetched only when someone pages back
  const ts = Date.now(),
    out = state_(ss, me, false, p.have);
  if (REQ_) REQ_.state = Date.now() - ts;
  out.ms = Date.now() - t0;
  return out;
}

/* ============================================================
   Reading
   ============================================================ */
/** slim = schedule edits: skip checklists, announcements, time clock, prep, chat and links (the app keeps what it had). */
/* The app's data comes in sections. Each section's version is made from the tabs it reads (their change counters),
   the date, the person and a 15-minute clock – so when the phone already holds a section's current version
   (it sends them as "have"), that section is neither built nor sent: the reply lists it under "same".
   A schedule edit (slim) skips the sections it can't have changed. */
const SECTIONS_ = {
  lists: ['Checklists', 'Checklist log', 'Settings', 'Shifts', 'Checklist suggestions'],
  news: ['Announcements', 'Reads', 'Users'],
  sched: ['Shifts', 'Availability', 'Settings', 'Users'],
  clock: ['Time clock', 'Users', 'Shifts', 'Settings', 'Handoffs'],
  prep: ['Prep', 'Shifts', 'Users', 'Settings', 'Recipes'],
  chat: ['Channels', 'Messages', 'Chat reads', 'Users', 'Settings'],
  reqs: ['Requests'],
  links: ['Links'],
  recipes: ['Recipes'],
  team: ['Users', 'Settings', 'Page signing', 'Page signatures', 'Evaluations', 'Evaluation results', 'Level awards', 'Level steps', 'Training changes'],
  train: ['Training items', 'Trainees', 'Training log'],
  dial: ['Dial-in', 'Settings'],
  drawer: ['Drawer counts', 'Settings'],
  cup: ['Cuppings'],
  tips: ['Tip pool', 'Time clock', 'Shifts', 'Users', 'Settings'],
  todo: ['To-dos', 'Shop projects', 'Project updates', 'Project agenda'],
};
/** The feature switch behind each section of the app's data (sections not listed are core). */
const SECTION_FEATURE_ = { lists: 'lists', news: 'news', sched: 'schedule', clock: 'timeclock', prep: 'prep', chat: 'chat', reqs: 'requests', links: 'resources', recipes: 'recipes', train: 'training', dial: 'dialin', drawer: 'drawer', cup: 'tools', tips: 'payroll', todo: 'todo' };
const SLIM_SKIP_ = ['lists', 'news', 'clock', 'prep', 'chat', 'links', 'recipes', 'tips', 'todo'];
function secVersion_(name, me, today) {
  const P = perms_(me);
  return [VERSION, name, me.id, me.role, LEAD_PERM_KEYS_.map((k) => (P[k] ? 1 : 0)).join(''), today, Math.floor(Date.now() / 9e5), gen_('*')]
    .concat(SECTIONS_[name].map(gen_))
    .join('|');
}
/** The days a normal load covers: this pay period and the whole of last week (overtime needs the full week). Older days load on demand. */
function window_(ss, today) {
  const mon = addDays_(today, -((['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(weekday_(today)) + 7) % 7)),
    lastWeek = addDays_(mon, -7),
    pp = payPeriod_(ss, today)[0];
  return pp < lastWeek ? pp : lastWeek;
}
function state_(ss, me, slim, have) {
  const tz = ss.getSpreadsheetTimeZone(),
    today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const isMgr = me.role === 'Manager',
    isLead = me.role === 'Lead' || isMgr,
    isShop = me.role === 'Shop',
    P = perms_(me); // what this Lead has been given (managers: everything)
  have = have && typeof have === 'object' ? have : {};
  const same = [],
    vers = {};
  const want = (name) => {
    if (SECTION_FEATURE_[name] && !feat_(SECTION_FEATURE_[name])) return false; // turned off for this shop: never built or sent
    if (slim && SLIM_SKIP_.indexOf(name) >= 0) {
      same.push(name);
      return false;
    }
    const v = secVersion_(name, me, today);
    vers[name] = v;
    if (have[name] === v) {
      same.push(name);
      return false;
    }
    if (REQ_) (REQ_.built = REQ_.built || []).push(name);
    return true;
  };
  if (isMgr && rv_(ss, 'Users').some((r) => String(r[0]).trim() && (!r[6] || !/^\d{4}$/.test(String(r[2]))))) {
    fixUsers_(ss, false);
    dirty_('Users');
  }
  const users = rv_(ss, 'Users').filter((r) => String(r[0]).trim());
  const active = users.filter((r) => truthy_(r[3]) && !isShop_(r)).map((r) => String(r[0])); // the shop iPad isn't a person
  const out = {
    ok: true,
    version: VERSION,
    today,
    tz, // the sheet's time zone: the app shows punch times in it wherever the phone is
    space: space_(ss),
    updated: new Date().toISOString(),
    edge: dataLive_(ss) ? setting_(ss, 'Data service address').replace(/\/+$/, '') : '',
    name: setting_(ss, 'Shop name') || 'Team',
    brand: typeof brandState_ === 'function' ? brandState_(ss) : null, // name, colors, font and logo version (Shop setup › Branding)
    me: {
      name: me.name,
      role: me.role,
      id: me.id,
      perms: me.role === 'Lead' || isMgr ? P : undefined, // Lead permissions (5.34+)
      email: String(users.find((r) => String(r[6]) === me.id)[5] || ''),
      reminders: remindMode_(
        ss,
        users.find((r) => String(r[6]) === me.id)
      ),
      remind: ((P) => ({ night: P.night, morning: P.morning, before: P.before }))(
        pushPrefs_(users.find((r) => String(r[6]) === me.id))
      ),
      pins: pushPrefs_(users.find((r) => String(r[6]) === me.id)).pins,
      cal: calKey_(users.find((r) => String(r[6]) === me.id)),
      widget: isMgr ? widgetKey_(users.find((r) => String(r[6]) === me.id)) : undefined, // 5.53: the iPhone widget's private address
    },
    reminders: {
      on: !/^off$/i.test(setting_(ss, 'Shift reminder emails')),
      by: remindBy_(ss),
      night: setting_(ss, 'Night-before reminder at') || '19:00',
      hours: Number(setting_(ss, 'Hours-before reminder')) || 2,
    },
    team: active,
    people: users
      .filter((r) => truthy_(r[3]) && r[6] && !isShop_(r))
      .map((r) => ({
        id: String(r[6]),
        name: String(r[0]),
        role: role_(r[1]),
        onSchedule: onSched_(r),
        order: Number(r[12]) || 0,
      })),
  };
  out.active = activeMap_(ss, users, me);
  out.push = {
    key: setting_(ss, 'Push public key'),
    ready: !!(setting_(ss, 'Push service address') && setting_(ss, 'Push public key')),
    prefs: pushPrefs_(users.find((r) => String(r[6]) === me.id)),
    devices: rv_(ss, 'Push')
      .filter((r) => String(r[0]) === me.id)
      .map((r) => String(r[2])),
  };

  out.features = features_();
  out.master = isMaster_(me);
  out.featureList = out.master ? FEATURES_.filter((f) => !roHome_() || (f[0] !== 'roastery' && RO_GONE_.indexOf(f[0]) < 0)).map((f) => (roHome_() && RO_SWITCH_[f[0]] ? [f[0]].concat(RO_SWITCH_[f[0]][0], RO_SWITCH_[f[0]][1], f[3], RO_SWITCH_[f[0]][2]) : f)).map((f) => ({ key: f[0], name: f[1], desc: f[2], group: f[4] })) : undefined;
  out.v = vers;
  out.same = same;
  out.from = window_(ss, today); // the oldest day this load covers (the app asks for anything older)
  // Checklists (today, plus the last 7 days for leads and managers)
  if (want('lists')) {
    const lists = splitList_(setting_(ss, 'Checklist lists'));
    const tasks = rv_(ss, 'Checklists')
      .filter((r) => r[0] && r[1] && truthy_(r[3]))
      .map((r) => ({
        list: String(r[0]).trim(),
        task: String(r[1]).trim(),
        order: Number(r[2]) || 0,
        notes: String(r[4] || ''),
        days: dayset_(r[5]),
        section: String(r[6] || '').trim(),
      }));
    const log = rv_(ss, 'Checklist log', 2500).map((r) => ({
      date: ymd_(r[0], tz),
      list: String(r[1]),
      task: String(r[2]),
      by: String(r[3] || ''),
      at: toIso_(r[4]),
    }));
    const listNames = lists.length
      ? lists
          .filter((l) => tasks.some((t) => t.list === l))
          .concat([...new Set(tasks.map((t) => t.list))].filter((l) => lists.indexOf(l) < 0))
      : [...new Set(tasks.map((t) => t.list))];
    const dayLists = (date) =>
      listNames
        .map((l) => {
          const dow = weekday_(date);
          const ts = tasks
            .filter((t) => t.list === l && (!t.days || t.days.indexOf(dow) >= 0))
            .sort((a, b) => a.order - b.order);
          const items = ts.map((t) => {
            const d = log.find((x) => x.date === date && x.list === l && x.task === t.task);
            return { task: t.task, notes: t.notes, section: t.section, by: d ? d.by : '', at: d ? d.at : '' };
          });
          return { list: l, items, done: items.filter((x) => x.by).length, total: items.length };
        })
        .filter((x) => x.total);
    out.checklists = dayLists(today);
    // Checklist edits leads suggested, waiting on a manager (Setup.gs)
    if (isMgr) out.clSuggest = rv_(ss, 'Checklist suggestions').filter((r) => String(r[0]).trim() && String(r[10]).trim() === 'Waiting').length;
    // Openers: what did the last closers leave undone? (the task, last night's closers and their unticked tasks, and when the iPad starts asking)
    try {
      const fuTask = String(setting_(ss, 'Closer follow-up task') || CLOSER_TASK_).trim(),
        fuList = out.checklists.find((c) => c.items.some((i) => i.task === fuTask));
      if (fuList) {
        const classify = shiftClassifier_(ss, tz),
          pc = prevClose_(ss, tz, today, classify, tasks, log),
          L = shiftListNames_(ss);
        const openStarts = rv_(ss, 'Shifts')
          .filter((r) => !truthy_(r[8]))
          .map((r) => pubObj_(r, tz))
          .filter((x) => x && x.date === today && classify(x).indexOf(L.open || fuList.list) >= 0)
          .map((x) => x.start)
          .sort();
        out.closerFU = {
          list: fuList.list,
          task: fuTask,
          date: pc ? pc.date : '',
          closers: pc ? pc.closers : [],
          left: pc ? pc.left : [],
          due: openStarts.length ? new Date(atLocal_(today, openStarts[0], tz).getTime() + 36e5).toISOString() : '',
        };
      } else out.closerFU = null;
    } catch (e) {
      console.log('Closer follow-up: ' + e.message);
      out.closerFU = null;
    }
    const firstLog = log.reduce((m, x) => (x.date && (!m || x.date < m) ? x.date : m), ''); // don't count days before anyone used the app
    if (isLead)
      out.history = [1, 2, 3, 4, 5, 6, 7]
        .map((n) => addDays_(today, -n))
        .filter((d) => firstLog && d >= firstLog)
        .map((d) => {
          return {
            date: d,
            lists: dayLists(d).map((x) => ({
              list: x.list,
              done: x.done,
              total: x.total,
              missed: x.items.filter((i) => !i.by).map((i) => i.task),
            })),
          };
        });
  }
  // Announcements
  if (want('news')) {
    const reads = rv_(ss, 'Reads');
    out.announcements = rv_(ss, 'Announcements')
      .filter((r) => r[0] && r[3] && truthy_(r[6]))
      .map((r) => {
        const id = String(r[0]),
          readers = reads.filter((x) => String(x[0]) === id).map((x) => String(x[1]));
        const a = {
          id,
          posted: toIso_(r[1]),
          from: String(r[2] || ''),
          title: String(r[3]),
          message: String(r[4] || ''),
          pinned: truthy_(r[5]),
          mustAck: truthy_(r[7]) && Date.now() - toMs_(r[1]) < 30 * 864e5,
          read: isShop || readers.indexOf(me.name) >= 0 || String(r[2] || '') === me.name, // the iPad never acknowledges for anyone
        }; // the poster has read their own; must-read lapses after 30 days
        if (P.news) {
          a.readers = readers.filter((n) => active.indexOf(n) >= 0);
          a.notRead = active.filter((n) => readers.indexOf(n) < 0 && n !== a.from);
        }
        return a;
      })
      .sort((a, b) => b.pinned - a.pinned || String(b.posted).localeCompare(String(a.posted)))
      .slice(0, 40);
  }

  // Schedule
  const days = Math.min(Math.max(Number(setting_(ss, 'Schedule days shown')) || 60, 1), 60);
  const first = out.from,
    last = addDays_(today, P.schedView ? 56 : days - 1);
  if (want('sched')) {
    out.shifts = shiftsFor_(ss, me, first, last, tz);
    if (P.schedView) out.unpublished = out.shifts.filter((s) => s.status !== 'published' && s.date >= today).length;
    out.positions = splitList_(setting_(ss, 'Positions'));
    out.presets = presets_(ss, tz);
    out.availability = !feat_('availability') ? [] : rv_(ss, 'Availability')
      .filter((r) => r[0] && r[1] && (P.schedView || String(r[1]).trim() === me.name))
      .map((r) => ({
        id: String(r[0]),
        name: String(r[1]).trim(),
        day: /^\d{4}-/.test(ymd_(r[2], tz))
          ? ymd_(r[2], tz)
          : String(r[2] || '')
              .trim()
              .slice(0, 3),
        from: hhmm_(r[3], tz),
        to: hhmm_(r[4], tz),
        note: String(r[5] || ''),
      }))
      .filter((a) => !/^\d{4}-/.test(a.day) || a.day >= addDays_(today, -1));
  }

  // Time clock
  if (want('clock')) {
    out.lateAfter = Number(setting_(ss, 'Late after (minutes)')) || 5;
    out.overAfter = overAfter_(ss);
    out.shiftTypes = shiftTypes_(ss);
    out.clockTypes = clockTypesFor_(
      ss,
      users.find((r) => String(r[6]) === me.id)
    ); // what I pick from when I clock in
    out.clockSets = clockTypeSets_(ss); // the lists per role (for managers' Team screen)
    if (me.role === 'Manager' || me.role === 'Lead')
      // what each person may be scheduled as – the schedule flags a shift type that isn't theirs
      out.typesByName = users
        .filter((r) => truthy_(r[3]) && r[0] && !isShop_(r))
        .reduce((o, r) => ((o[String(r[0])] = clockTypesFor_(ss, r)), o), {});
    if (isShop) {
      out.clockTypesBy = {};
      users
        .filter((r) => truthy_(r[3]) && r[6] && !isShop_(r))
        .forEach((r) => (out.clockTypesBy[String(r[6])] = clockTypesFor_(ss, r)));
    }
    out.geo = /\d/.test(setting_(ss, 'Shop location (lat, lng)'));
    out.punches = punchesFor_(rv_(ss, 'Time clock', 2500), me, first, '9999', tz); // only the newest rows of the Time clock are read
    out.law = breakRules_(ss); // meal and rest break rules for this location (Shop setup › Wages & pay)
    out.handoffRequired = feat_('handoff') && !isShop && !/^off$/i.test(setting_(ss, 'Require shift handoff to clock out') || 'On');
    try {
      out.handoffs = feat_('handoff') ? handoffsFor_(ss, me) : [];
    } catch (e) {
      out.handoffs = [];
    }
    out.open =
      out.punches.find((x) => x.name === me.name && x.in && !x.out && Date.now() - new Date(x.in) < 16 * 36e5) || null; // older ones are missed clock-outs for a manager to fix
    // Shop iPad: who is on the clock right now (names and clock-in times only – no hours, no pay)
    if (isShop)
      out.onClock = rv_(ss, 'Time clock', 400)
        .filter((r) => r[1] && openPunch_(r) && Date.now() - toMs_(r[3]) < 16 * 36e5)
        .map((r) => ({ name: String(r[1]).trim(), in: toIso_(r[3]) }));

    // Labor now (leads + managers): who is on the clock and what today's labor has cost so far.
    // Managers get each person's cost; leads get names, times and the running total only (no one's wage).
    if (P.labor) out.floor = floor_(ss, users, today, tz, isMgr);
  }

  // Prep requests for upcoming shifts
  if (want('prep')) {
    out.prep = prepList_(ss, me, tz);
    out.prepOptions = splitList_(setting_(ss, 'Prep options (not recipes)') || 'Fold towels, Hang towels, Wash towels');
    // for the "how much do we have now?" question after a prep item is done: inventory names and units only
    out.invNames = out.prep.some((x) => !x.doneAt) ? invNames_(ss) : [];
    const map = prepInvMap_();
    out.prep.forEach((x) => {
      x.inv = out.invNames.length ? prepInvMatch_(x.item, out.invNames, map) : '';
    });
  }

  // Chat: live service (the app connects to it itself) or, without one, the channel list from this sheet
  if (want('chat')) {
    if (chatLive_(ss)) {
      out.chat = { url: setting_(ss, 'Chat service address').replace(/\/+$/, '') };
      out.channels = [];
    } else out.channels = channels_(ss, me, users);
  }

  // Requests
  if (want('reqs')) {
    const reqs = rv_(ss, 'Requests')
      .filter((r) => r[0])
      .map((r) => ({
        id: String(r[0]),
        created: toIso_(r[1]),
        from: String(r[2] || ''),
        type: String(r[3] || ''),
        date: ymd_(r[4], tz) || String(r[4] || ''),
        details: String(r[5] || ''),
        status: String(r[6] || 'Pending'),
        by: String(r[7] || ''),
        at: toIso_(r[8]),
        note: String(r[9] || ''),
        until: ymd_(r[10], tz) || '',
        shift: String(r[11] || ''),
        takenBy: String(r[12] || ''),
        withShift: String(r[13] || ''),
      }))
      .map((q) => {
        if (!/^\d{4}-/.test(q.until) || q.until <= q.date) q.until = '';
        return q;
      });
    out.requests = reqs
      .filter(
        (q) =>
          isMgr ||
          q.from === me.name ||
          (q.type === 'Cover' && q.status === 'Pending' && !isShop && q.date >= today) || // open shifts anyone can pick up
          (q.type === 'Cover' && q.takenBy === me.name) ||
          (q.type === 'Swap' && q.takenBy === me.name) || // the coworker named in a swap
          (isLead && q.type === 'Time off' && (q.status === 'Approved' || q.status === 'Pending')) ||
          (P.swaps && (q.type === 'Swap' || q.type === 'Cover')) // Leads who approve swaps and covers see them all
      )
      .filter((q) => q.status === 'Pending' || !q.date || (q.until || q.date) >= addDays_(today, -14))
      .sort((a, b) => String(b.created).localeCompare(String(a.created)));
  }

  // Links
  if (want('links')) {
    const can = (w) => (/^manager/i.test(w) ? isMgr : /lead/i.test(w) ? isLead : true);
    out.links = rv_(ss, 'Links')
      .map((r, i) => ({ r, i }))
      .filter(({ r }) => r[0] && /^https?:\/\//.test(String(r[1])) && can(String(r[2] || 'Everyone')))
      .map(({ r, i }) => ({
        id: 'L' + (i + 2),
        name: String(r[0]),
        url: String(r[1]),
        tier: /^manager/i.test(String(r[2]))
          ? 'Managers'
          : /lead/i.test(String(r[2]))
            ? 'Leads and managers'
            : 'Everyone',
        file: !!driveId_(r[1]) && !/^drive$/i.test(String(r[4] || '').trim()),
        group: String(r[5] || '').trim(), // the shop iPad shows each group as its own tab
        order: Number(r[3]) || 0,
      }))
      .sort((a, b) => a.order - b.order);
  }

  // Recipe book (everyone, by "Who sees it"); managers also get each row number and the tab's link to edit it
  if (want('recipes')) {
    out.recipes = recipes_(ss, isMgr, isLead);
    out.recipeSheet =
      isMgr && ss.getSheetByName('Recipes') ? ss.getUrl() + '#gid=' + ss.getSheetByName('Recipes').getSheetId() : '';
  }

  if (want('dial')) {
    out.dialin = dialFor_(ss);
    out.espresso = espressoProfiles_(ss);
    out.espOverride = rv_(ss, 'Settings').some((r) => String(r[0]).trim() === 'Lead override margin') ? setting_(ss, 'Lead override margin') : '2 sec, 2 g';
  }
  if (want('cup')) out.cuppings = P.cup ? cuppingsFor_(ss) : []; // cupping records: Leads and Managers only
  if (!isShop && want('todo')) out.todo = todoFor_(ss, me); // to-dos and projects, only what this person may see (Todo.gs)
  if (want('drawer')) {
    out.drawer = drawerFor_(ss, me);
    out.drawerBase = Number(setting_(ss, 'Drawer starting cash') || 200) || 200;
  }

  // Training checklists – leads and managers only
  if (P.train && want('train')) out.training = training_(ss, tz);
  else if (!P.train && !isShop && want('train')) {
    // staff see their own Level I checklist (read-only in the app), nobody else's
    const T = MEMO_.train || (MEMO_.train = training_(ss, tz)), // built once per load or per fast-loading push
      mine = T.active.find((t) => t.name === me.name) || null;
    out.myTraining = { items: mine ? T.items : [], me: mine };
  }

  // Estimated tips for the time sheets: your own share per day (managers: everyone's)
  if (!isShop && want('tips'))
    try {
      out.tips = tipShares_(ss, me, first, addDays_(today, 1), 'tail');
    } catch (e) {
      out.tips = null;
    }

  // Team (managers), pay settings
  if (want('team')) {
    if (isMgr || P.team)
      out.users = users.map((r) => {
        // a Lead with Team sees Staff and Leads in full; managers only by name and role (no code, invite link or wage)
        const hide = !isMgr && role_(r[1]) === 'Manager';
        return {
          invite: r[6] && !hide ? inviteKey_(r) : '',
          joined: !!String(r[4] || '').replace(/\D/g, ''),
          id: String(r[6] || ''),
          name: String(r[0]),
          role: role_(r[1]),
          code: hide ? '' : String(r[2] || ''),
          active: truthy_(r[3]),
          phone: String(r[4] || ''),
          email: String(r[5] || ''),
          reminders: remindMode_(ss, r),
          wage: hide ? 0 : Number(r[10]) || 0,
          onSchedule: onSched_(r),
          order: Number(r[12]) || 0,
          extra: splitList_(r[15]),
          locked: hide || undefined, // the app shows no edit buttons for these
          perms: isMgr && role_(r[1]) === 'Lead' ? leadPerms_(r[19]) : undefined, // the switches on a Lead's card (managers only)
        };
      });
    // Pay period + each person's own wage, so everyone can see their hours and estimated pay (never anyone else's wage)
    out.period = payRule_(ss);
    {
      const mine = users.find((r) => String(r[0]).trim() === me.name);
      out.myPay = {
        wage: mine ? Number(mine[10]) || 0 : 0,
        ot: Number(setting_(ss, 'Overtime after (hours a week)')) || 40,
        otDay: Number(setting_(ss, 'Overtime after (hours a day)')) || 0,
        otRate: Number(setting_(ss, 'Overtime rate')) || 1.5,
      };
    }
    out.levels = feat_('levels') ? levels_(ss) : {}; // the name badges (Trainee, Junior Barista, Barista, Lead…)
    try {
      out.trBadge = typeof trBadge_ === 'function' ? trBadge_(ss, me) : null; // Training tab: manual to sign, recipe changes to read, documents to sign
    } catch (e) {
      out.trBadge = null;
    }
    if (isMgr && feat_('sales')) out.sales = salesFor_(ss, users, today, tz); // yesterday's sales vs labor (SkyTab daily email), managers only
    if (isMgr || P.timeView || P.pay)
      out.pay = {
        ot: Number(setting_(ss, 'Overtime after (hours a week)')) || 40,
        otDay: Number(setting_(ss, 'Overtime after (hours a day)')) || 0,
        otRate: Number(setting_(ss, 'Overtime rate')) || 1.5,
        extra: Number(setting_(ss, 'Labor cost extra (%)')) || 0,
      };
  }
  return out;
}
/** Shift handoffs from the last 24 hours (everyone's; managers see the read list). */
/** Who a handoff is for: whoever is still on after the person leaves, plus the next group to start (today or tomorrow). */
function handoffRecipients_(ss, author, when, tz) {
  const d0 = Utilities.formatDate(when, tz, 'yyyy-MM-dd'),
    hm = Utilities.formatDate(when, tz, 'HH:mm'),
    d1 = addDays_(d0, 1);
  const pub = vals_(ss.getSheetByName('Shifts'))
    .filter((r) => !truthy_(r[8]))
    .map((r) => pubObj_(r, tz))
    .filter((x) => x && x.name && x.name !== author && (x.date === d0 || x.date === d1));
  const key = (x) => x.date + ' ' + x.start;
  const on = pub.filter((x) => x.date === d0 && x.start <= hm && x.end > hm);
  const later = pub.filter((x) => key(x) > d0 + ' ' + hm).sort((a, b) => key(a).localeCompare(key(b)));
  const nextGroup = later.length ? later.filter((x) => x.date === later[0].date && x.start <= addMin_(later[0].start, 60)) : [];
  return [...new Set(on.concat(nextGroup).map((x) => x.name))];
}
/** One handoff row as the app shows it. Managers also get who it was for and who has read it. */
function handoffObj_(r, me, isMgr, tz) {
  const readers = String(r[8] || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  const low = String(r[4] || ''),
    prepped = String(r[5] || ''),
    issues = String(r[6] || '');
  let note = String(r[7] || '');
  if (note === 'Nothing to hand off' && (low || prepped || issues)) note = ''; // older rows: the box was ticked after filling things in
  return {
    id: String(r[0]),
    name: String(r[2]).trim(),
    at: toIso_(r[9]),
    date: r[9] instanceof Date ? Utilities.formatDate(r[9], tz, 'yyyy-MM-dd') : String(r[1] || ''),
    low,
    prepped,
    issues,
    note,
    read: readers.indexOf(me.name) >= 0 || String(r[2]).trim() === me.name,
    mine: String(r[2]).trim() === me.name,
    readers: isMgr ? readers : undefined,
    for: isMgr ? String(r[10] || '') : undefined,
  };
}
/** Is this handoff row one this person may see? Managers: all. Everyone else: the ones left for their shift, and their own. */
function handoffSees_(r, me, isMgr) {
  if (isMgr) return true;
  if (String(r[2]).trim() === me.name) return true;
  return (
    String(r[10] || '')
      .split(',')
      .map((x) => x.trim())
      .indexOf(me.name) >= 0
  );
}
/** Shift handoffs from the last 24 hours (Today): managers see them all; everyone else only the ones left for their shift. */
function handoffsFor_(ss, me) {
  if (!ss.getSheetByName('Handoffs')) return [];
  const cut = Date.now() - 24 * 36e5,
    isMgr = me.role === 'Manager',
    tz = ss.getSpreadsheetTimeZone();
  return rv_(ss, 'Handoffs', 200)
    .filter((r) => r[0] && r[9] instanceof Date && r[9].getTime() > cut)
    .filter((r) => isMgr || (String(r[2]).trim() !== me.name && handoffSees_(r, me, false)))
    .map((r) => handoffObj_(r, me, isMgr, tz))
    .reverse();
}
/** The Handoffs screen. Managers: any day or week (up to 62 days at a time, a year back).
    Leads and staff: the last 3 days (today and the 2 before), only the ones for their shifts plus their own. */
function handoffsRange_(ss, me, h) {
  needFeature_('handoff');
  if (me.role === 'Shop') throw new Error("The shop iPad can't do that – use your own phone");
  const tz = ss.getSpreadsheetTimeZone(),
    today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    isMgr = me.role === 'Manager';
  let from = String((h && h.from) || ''),
    to = String((h && h.to) || '');
  if (isMgr) {
    if (!/^\d{4}-\d\d-\d\d$/.test(from) || !/^\d{4}-\d\d-\d\d$/.test(to) || to < from || daysBetween_(from, to) > 62)
      throw new Error('Pick a shorter stretch of dates');
    const oldest = addDays_(today, -400);
    if (from < oldest) from = oldest;
  } else {
    from = addDays_(today, -2);
    to = today;
  }
  const sh = ss.getSheetByName('Handoffs');
  const list = sh
    ? vals_(sh)
        .filter((r) => r[0] && r[9] instanceof Date)
        .filter((r) => {
          const d = Utilities.formatDate(r[9], tz, 'yyyy-MM-dd');
          return d >= from && d <= to;
        })
        .filter((r) => handoffSees_(r, me, isMgr))
        .map((r) => handoffObj_(r, me, isMgr, tz))
        .reverse()
    : [];
  return { from, to, list };
}
/** Shifts between two days, as this person may see them. */
function shiftsFor_(ss, me, first, last, tz) {
  const isLead = can_(me, 'schedView'); // the full working copy: managers, and Leads with "See the full schedule"
  ensureShiftIds_(ss);
  const srows = rv_(ss, 'Shifts');
  // Staff only ever see the published version. Managers and leads see the working copy, marked draft / changed / removed.
  let list = (
    isLead
      ? srows.map((r) => {
          const c = shiftObj_(r, tz),
            pb = pubObj_(r, tz);
          c.status = truthy_(r[8]) && pb ? 'removed' : !pb ? 'draft' : samePub_(c, pb) ? 'published' : 'changed';
          if (c.status === 'changed') c.was = pb;
          return c;
        })
      : srows.map((r) => pubObj_(r, tz)).filter(Boolean)
  )
    .filter((s) => s.date && s.name && s.date >= first && s.date <= last)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  try {
    const classify = shiftClassifier_(ss, tz);
    list.forEach((s) => (s.lists = classify(s))); // the checklist(s) this shift is held to at clock-out
  } catch (e) {
    console.log('Shift checklists: ' + e.message);
  }
  if (!isLead && me.role !== 'Shop') {
    // baristas see their own shifts and the people working with them – not the whole schedule (the shop iPad shows everyone's)
    const mine = list.filter((s) => s.name === me.name);
    list = list.filter(
      (s) => s.name === me.name || mine.some((m) => m.date === s.date && s.start < m.end && s.end > m.start)
    );
  }
  return list;
}
/** Punches between two days: everyone's for managers (and Leads with "See time sheets"), only their own for anyone else. */
function punchesFor_(rows, me, first, last, tz) {
  const isMgr = can_(me, 'timeView');
  return rows
    .filter((r) => r[0] && r[1] && (isMgr || String(r[1]).trim() === me.name))
    .map((r) => ({
      id: String(r[0]),
      name: String(r[1]).trim(),
      date: ymd_(r[2], tz),
      in: toIso_(r[3]),
      out: toIso_(r[4]),
      shift: String(r[5] || ''),
      inPlace: String(r[6] || ''),
      outPlace: String(r[7] || ''),
      note: String(r[8] || ''),
      edited: String(r[9] || ''),
      type: String(r[10] || ''),
      as: String(r[11] || ''), // what they clocked in as (Barista, Lead, Training…)
      missed: Number(r[12]) || 0, // paid rest breaks they said they missed (each paid as extra time)
      meal: String(r[13] || ''), // Taken / On-duty (paid) / Missed, asked at clock-out
    }))
    .filter((x) => x.date >= first && x.date <= last)
    .sort((a, b) => String(a.in).localeCompare(String(b.in)));
}
/** Older weeks on demand (time sheets and the schedule paging back): shifts and punches for from..to only. */
function hist_(ss, me, h) {
  const tz = ss.getSpreadsheetTimeZone(),
    from = String((h && h.from) || ''),
    to = String((h && h.to) || '');
  if (!/^\d{4}-\d\d-\d\d$/.test(from) || !/^\d{4}-\d\d-\d\d$/.test(to) || to < from || daysBetween_(from, to) > 120)
    throw new Error('Pick a shorter stretch of dates');
  const isLead = can_(me, 'schedView');
  const oldest = addDays_(Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), me.role === 'Manager' || can_(me, 'timeView') ? -400 : -120); // how far back each role may look
  const f = from < oldest ? oldest : from;
  return {
    ok: true,
    hist: {
      from: f,
      to,
      shifts: shiftsFor_(ss, me, f, to, tz),
      punches: punchesFor_(rv_(ss, 'Time clock'), me, f, to, tz),
      tips: feat_('payroll') && me.role !== 'Shop' ? tipShares_(ss, me, f, to, true) : null,
    },
    staffSched: !isLead,
  };
}

/* ============================================================
   Writing
   ============================================================ */
function act_(ss, me, p, touched) {
  touched = touched || [];
  const A = String(p.action),
    isMgr = me.role === 'Manager',
    isLead = isMgr || me.role === 'Lead';
  const tz = ss.getSpreadsheetTimeZone(),
    today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const tab = (n) =>
    (touched.push(n), ss.getSheetByName(n)) ||
    (TABS[n] ? (buildTab_(ss, n), ss.getSheetByName(n)) : null) ||
    (() => {
      throw new Error('The ' + n + ' tab is missing – ask a manager to run Team › 1. Set up.');
    })(); // new tabs appear on first use
  const audit = (what) => tab('Audit').appendRow([new Date(), me.name, what]);
  const needMgr = () => {
    if (!isMgr) throw new Error('Only managers can do that');
  };
  const needLead = () => {
    if (!isLead) throw new Error('Only managers and leads can do that');
  };
  const need = (k, what) => needCan_(me, k, what); // a Lead permission (managers always pass)
  const isShop = me.role === 'Shop';
  if (isShop && SHOP_ACTIONS_.indexOf(A) < 0) throw new Error("The shop iPad can't do that – use your own phone");
  needFeature_(ACTION_FEATURE_[A]);
  if (A === 'clockOut' && !feat_('handoff')) p.kiosk = true; // no handoff needed when the feature is off
  // On the shop iPad, ticks, prep and dial-ins are recorded under the person who picked their name
  const asWho = () => {
    if (!isShop) return me.name;
    const n = String(p.as || '').trim(),
      ok = vals_(ss.getSheetByName('Users')).some((r) => String(r[0]).trim() === n && truthy_(r[3]) && !isShop_(r));
    if (!ok) throw new Error('Pick who did it');
    return n;
  };

  if (/^(td(Save|Tick|Del|Note|Answer)|pj(Save|Note|Done|Del|Meet|File)|ag(Save|Note|Del|Sort))$/.test(A)) return todoAct_(ss, me, A, p, tab, today, audit);
  switch (A) {
    case 'check': {
      // tick or untick a checklist task (today only)
      const list = String(p.list),
        task = String(p.task);
      const exists = vals_(tab('Checklists')).some(
        (r) =>
          String(r[0]).trim() === list &&
          String(r[1]).trim() === task &&
          truthy_(r[3]) &&
          (!dayset_(r[5]) || dayset_(r[5]).indexOf(weekday_(today)) >= 0)
      );
      if (!exists) throw new Error('That task changed – pull down to refresh');
      const sh = tab('Checklist log'),
        v = tail_(sh, 800), // today's ticks are at the end; the log grows forever
        top = sh.getLastRow() - v.length + 1;
      const i = v.findIndex((r) => ymd_(r[0], tz) === today && String(r[1]) === list && String(r[2]) === task);
      if (p.done === '1') {
        if (i < 0) sh.appendRow([today, list, task, asWho(), new Date()]);
      } else if (i >= 0) {
        if (String(v[i][3]) !== me.name && !isLead && !isShop) throw new Error(v[i][3] + ' checked that one');
        sh.deleteRow(top + i);
      }
      return;
    }
    case 'closerFollowup':
      return closerFollowup_(ss, me, p, tab, asWho(), tz, today);
    case 'setFeatures':
      return setFeatures_(ss, me, p);
    case 'dialIn':
      return dialIn_(ss, me, p, tab, asWho());
    case 'dialAsk': {
      // 5.52: a manager or lead asks everyone on the clock right now to dial in. Returns who that is, so the app can
      // send it as a direct message in Messages; push = 1 sends it here as a notification instead (no live Messages).
      needLead();
      const text = clean_(p.text, 500);
      if (!text) throw new Error('Write the message first');
      const users = vals_(ss.getSheetByName('Users')),
        names = {};
      rv_(ss, 'Time clock', 400)
        .filter((r) => r[1] && openPunch_(r))
        .forEach((r) => (names[String(r[1]).trim().toLowerCase()] = 1));
      const to = users
        .filter((r) => truthy_(r[3]) && r[6] && !isShop_(r) && String(r[6]) !== me.id && names[String(r[0]).trim().toLowerCase()])
        .map((r) => ({ id: String(r[6]), name: String(r[0]).trim() }));
      if (!to.length) throw new Error("Nobody else is on the clock right now");
      if (p.push === '1')
        try {
          push_(ss, to.map((u) => ({ uid: u.id, kind: 'msg', direct: true, title: '◎ ' + me.name.split(' ')[0] + ': time to dial in', body: text.slice(0, 200), url: '?go=more:dialin', tag: 'dialask' })));
        } catch (e) {}
      audit('Asked ' + to.map((u) => u.name.split(' ')[0]).join(', ') + ' to dial in');
      return { to };
    }
    case 'drawerCount':
      return drawerCount_(ss, me, p, tab);
    case 'saveCupping':
      need('cup', 'Cupping records');
      needFeature_('cupping');
      return saveCupping_(ss, me, p, tab, isLead);
    case 'delCupping': {
      const sh = tab('Cuppings'),
        r = findRow_(sh, p.id);
      if (!r) return;
      need('cup', 'Cupping records');
      needFeature_('cupping');
      sh.deleteRow(r);
      return;
    }
    case 'readHandoff': {
      const sh = tab('Handoffs'),
        r = findRow_(sh, p.id);
      if (!r) return;
      const cur = String(sh.getRange(r, 9).getValue() || '')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      if (cur.indexOf(me.name) < 0) sh.getRange(r, 9).setValue(cur.concat([me.name]).join(', '));
      return;
    }
    case 'read': {
      if (isShop) return; // the iPad never acknowledges for anyone
      const id = String(p.id),
        sh = tab('Reads');
      if (!vals_(sh).some((r) => String(r[0]) === id && String(r[1]) === me.name))
        sh.appendRow([id, me.name, new Date()]);
      return;
    }
    case 'announce': {
      need('news', 'Post announcements');
      const title = clean_(p.title, 150);
      if (!title) throw new Error('Add a title');
      const sh = tab('Announcements');
      put_(sh, [
        nextId_(sh, 'a'),
        new Date(),
        me.name,
        title,
        clean_(p.message, 3000),
        p.pinned === '1',
        true,
        p.mustAck === '1',
      ]);
      SpreadsheetApp.flush();
      try {
        push_(
          ss,
          vals_(ss.getSheetByName('Users'))
            .filter((r) => truthy_(r[3]) && r[6] && String(r[6]) !== me.id)
            .map((r) => ({
              uid: String(r[6]),
              kind: 'news',
              title: '📣 ' + title,
              body: clean_(p.message, 160) || 'New announcement from ' + me.name.split(' ')[0],
              url: '?go=more:news',
              tag: 'news',
            }))
        );
      } catch (e) {}
      return;
    }
    case 'unannounce': {
      need('news', 'Post announcements');
      const sh = tab('Announcements'),
        r = findRow_(sh, p.id);
      if (r) sh.getRange(r, 7).setValue(false);
      return;
    }
    case 'request': {
      const type = ['Time off', 'Swap', 'Cover'].indexOf(String(p.type)) >= 0 ? String(p.type) : 'Time off';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.date || ''))) throw new Error('Pick a date');
      if (p.date < today) throw new Error('That date has passed');
      let until = type === 'Time off' && /^\d{4}-\d{2}-\d{2}$/.test(String(p.until || '')) ? String(p.until) : '';
      if (until && until < p.date) throw new Error('The last day is before the first day');
      if (until && until > addDays_(p.date, 89)) throw new Error('Time off can be up to 90 days at a time');
      if (until === p.date) until = '';
      const sh = tab('Requests');
      if (sh.getLastColumn() < TABS.Requests.length) buildTab_(ss, 'Requests');
      let shiftId = '',
        withName = '',
        withShift = '';
      if (type === 'Swap' && p.withShift) {
        // a swap names both shifts (5.39+): mine and a coworker's, both on the published schedule
        const pub = vals_(ss.getSheetByName('Shifts')).map((r) => pubObj_(r, tz)).filter(Boolean),
          a = pub.find((o) => o.id === String(p.shift || '')),
          b = pub.find((o) => o.id === String(p.withShift));
        if (!a || a.name !== me.name) throw new Error('Pick one of your own shifts to swap');
        if (!b || b.name === me.name) throw new Error("Pick the coworker's shift you're swapping for");
        if (a.date < today || b.date < today) throw new Error('That shift has already passed');
        const on = vals_(ss.getSheetByName('Users')).some((u) => String(u[0]).trim() === b.name && truthy_(u[3]));
        if (!on) throw new Error(b.name + " isn't on the team anymore");
        p.date = a.date;
        shiftId = a.id;
        withName = b.name;
        withShift = b.id;
      }
      if (type === 'Cover' && p.shift) {
        const x = vals_(ss.getSheetByName('Shifts'))
          .map((r) => pubObj_(r, tz))
          .find((o) => o && o.id === String(p.shift));
        if (!x || x.name !== me.name) throw new Error('Pick one of your own shifts');
        if (x.date !== p.date) p.date = x.date;
        shiftId = x.id;
      }
      const row = sh.getLastRow() + 1;
      const auto = type === 'Time off' && isMgr; // managers' own time off doesn't wait for anyone
      sh.getRange(row, 1, 1, 11).setValues([
        [
          nextId_(sh, 'r'),
          new Date(),
          me.name,
          type,
          p.date,
          clean_(p.details, 1000),
          auto ? 'Approved' : 'Pending',
          auto ? me.name : '',
          auto ? new Date() : '',
          auto ? 'Approved automatically (manager)' : '',
          until,
        ],
      ]);
      sh.getRange(row, 11).setNumberFormat('@').setValue(until);
      if (withShift) {
        sh.getRange(row, 12, 1, 3).setValues([[shiftId, withName, withShift]]);
        try {
          // the coworker hears about it right away
          push_(
            ss,
            vals_(ss.getSheetByName('Users'))
              .filter((u) => truthy_(u[3]) && u[6] && String(u[0]).trim() === withName)
              .map((u) => ({ uid: String(u[6]), kind: 'schedule', title: first_(me.name) + ' asked to swap shifts with you', body: 'Your ' + longDay_(p.date) + ' shift · a manager approves it', url: '?go=more:requests', tag: 'swap-' + row }))
          );
        } catch (e) {}
      } else if (shiftId) {
        sh.getRange(row, 12).setValue(shiftId);
        try {
          push_(
            ss,
            vals_(ss.getSheetByName('Users'))
              .filter((u) => truthy_(u[3]) && u[6] && String(u[6]) !== me.id && !isShop_(u))
              .map((u) => ({ uid: String(u[6]), kind: 'schedule', title: 'Open shift: ' + longDay_(p.date), body: first_(me.name) + ' needs this shift covered. Tap to pick it up.', url: '?go=more:requests', tag: 'cover-' + p.date }))
          );
        } catch (e) {}
      }
      if (auto) audit('Approved own time off for ' + p.date + (until ? ' to ' + until : '') + ' (manager, automatic)');
      return { approved: auto };
    }
    case 'cancelRequest': {
      // the person (or a manager) takes back a request – pending or approved
      const sh = tab('Requests'),
        r = findRow_(sh, p.id);
      if (!r) return;
      const row = sh.getRange(r, 1, 1, Math.max(11, sh.getLastColumn())).getValues()[0],
        from = String(row[2]).trim(),
        st = String(row[6] || 'Pending');
      if (from !== me.name && !isMgr) throw new Error("That isn't your request");
      if (st !== 'Pending' && st !== 'Approved') return;
      const last = ymd_(row[10], tz) || ymd_(row[4], tz);
      if (st === 'Approved' && last < today && !isMgr)
        throw new Error('That time off has already happened – ask a manager to change it');
      sh.getRange(r, 7, 1, 4).setValues([
        [
          'Cancelled',
          me.name,
          new Date(),
          from === me.name ? 'Cancelled by ' + first_(me.name) : 'Removed by ' + me.name,
        ],
      ]);
      if (st === 'Approved' || from !== me.name)
        audit(
          'Cancelled ' +
            row[3] +
            ' for ' +
            from +
            ' on ' +
            ymd_(row[4], tz) +
            (ymd_(row[10], tz) ? ' to ' + ymd_(row[10], tz) : '') +
            (st === 'Approved' ? ' (was approved)' : '')
        );
      return;
    }
    case 'editRequest': {
      // change the dates or details of a request
      const sh = tab('Requests'),
        r = findRow_(sh, p.id);
      if (!r) throw new Error('That request was removed');
      if (sh.getLastColumn() < TABS.Requests.length) buildTab_(ss, 'Requests');
      const row = sh.getRange(r, 1, 1, 11).getValues()[0],
        from = String(row[2]).trim(),
        type = String(row[3]),
        st = String(row[6] || 'Pending');
      if (from !== me.name && !isMgr) throw new Error("That isn't your request");
      if (st !== 'Pending' && st !== 'Approved') throw new Error('Only pending or approved requests can be changed');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.date || ''))) throw new Error('Pick a date');
      if (p.date < today && !isMgr) throw new Error('That date has passed');
      let until = type === 'Time off' && /^\d{4}-\d{2}-\d{2}$/.test(String(p.until || '')) ? String(p.until) : '';
      if (until && until < p.date) throw new Error('The last day is before the first day');
      if (until && until > addDays_(p.date, 89)) throw new Error('Time off can be up to 90 days at a time');
      if (until === p.date) until = '';
      const was = ymd_(row[4], tz) + (ymd_(row[10], tz) ? ' to ' + ymd_(row[10], tz) : '');
      sh.getRange(r, 5).setNumberFormat('@').setValue(String(p.date));
      sh.getRange(r, 6).setValue(clean_(p.details, 1000));
      sh.getRange(r, 11).setNumberFormat('@').setValue(until);
      // Someone changing their own approved time off asks again – unless they're a manager (their own is approved automatically).
      let again = false;
      if (st === 'Approved' && from === me.name && !isMgr) {
        sh.getRange(r, 7, 1, 4).setValues([['Pending', '', '', 'Changed after approval (was ' + was + ')']]);
        again = true;
      }
      if (st === 'Approved' || from !== me.name)
        audit(
          'Changed ' +
            type +
            ' for ' +
            from +
            ' from ' +
            was +
            ' to ' +
            p.date +
            (until ? ' to ' + until : '') +
            (again ? ' – needs approval again' : '')
        );
      return { pending: again };
    }
    case 'takeShift': {
      // someone offers to pick up an open shift (a cover request); a manager approves it
      const sh = tab('Requests'),
        r = findRow_(sh, p.id);
      if (!r) throw new Error('That shift was taken down');
      if (sh.getLastColumn() < TABS.Requests.length) buildTab_(ss, 'Requests');
      const q = sh.getRange(r, 1, 1, 13).getValues()[0];
      if (String(q[3]) !== 'Cover' || String(q[6]) !== 'Pending') throw new Error("That shift isn't open anymore");
      if (String(q[2]).trim() === me.name) throw new Error("That's your own shift");
      const cur = String(q[12] || '').trim();
      if (p.undo === '1') {
        if (cur === me.name) sh.getRange(r, 13).setValue('');
        return;
      }
      if (cur && cur !== me.name) throw new Error(cur + ' already offered to take it');
      sh.getRange(r, 13).setValue(me.name);
      try {
        push_(
          ss,
          vals_(ss.getSheetByName('Users'))
            .filter((u) => truthy_(u[3]) && u[6] && (role_(u[1]) === 'Manager' || (role_(u[1]) === 'Lead' && leadPerms_(u[19]).swaps && String(u[0]).trim() !== me.name) || String(u[0]).trim() === String(q[2]).trim()))
            .map((u) => ({ uid: String(u[6]), kind: 'schedule', title: first_(me.name) + ' can take ' + first_(String(q[2])) + "'s shift", body: longDay_(ymd_(q[4], tz)) + ' · waiting for approval', url: '?go=more:requests', tag: 'cover-' + r }))
        );
      } catch (e) {}
      return;
    }
    case 'decide': {
      const sh = tab('Requests'),
        r = findRow_(sh, p.id);
      if (!r) throw new Error('That request was removed');
      const st = p.approve === '1' ? 'Approved' : 'Denied',
        qType = String(sh.getRange(r, 4).getValue()),
        qFrom = String(sh.getRange(r, 3).getValue()).trim();
      // Leads with "Approve swaps & covers" decide swaps and covers – never time off, and never their own
      if (!isMgr) {
        if (qType !== 'Swap' && qType !== 'Cover') throw new Error('Only managers can decide time off');
        need('swaps', 'Approve swaps & covers');
        if (qFrom === me.name) throw new Error('Ask a manager to decide your own request');
      }
      // An approved swap that names both shifts (5.39+): the two shifts trade names and are published right away.
      // Checked first, so a swap that can't go through is never marked approved.
      let swap = null;
      if (st === 'Approved' && qType === 'Swap' && feat_('swapPublish') && sh.getLastColumn() >= 14) {
        const q = sh.getRange(r, 1, 1, 14).getValues()[0],
          aId = String(q[11] || ''),
          partner = String(q[12] || '').trim(),
          bId = String(q[13] || '');
        if (aId && partner && bId) {
          const ssh = tab('Shifts'),
            v = vals_(ssh),
            i = v.findIndex((x) => String(x[6]) === aId),
            j = v.findIndex((x) => String(x[6]) === bId),
            pa = i >= 0 ? pubObj_(v[i], tz) : null,
            pb = j >= 0 ? pubObj_(v[j], tz) : null;
          if (!pa || !pb) throw new Error('One of those shifts was taken off the schedule – deny this swap and ask for a new one');
          if (pa.name !== qFrom || pb.name !== partner)
            throw new Error('Those shifts changed since the swap was asked for – deny it and ask for a new one');
          swap = { ssh, v, i, j, pa, pb, partner };
        }
      }
      sh.getRange(r, 7, 1, 4).setValues([[st, me.name, new Date(), clean_(p.note, 300)]]);
      if (swap) {
        const { ssh, v, i, j, pa, pb, partner } = swap;
        // only the names change and go live: any other unpublished edits on those rows stay unpublished
        [[i, pa, partner], [j, pb, qFrom]].forEach(([k, pub, to]) => {
          const was = pub.name;
          pub.name = to;
          if (String(v[k][3] || '').trim() === was) ssh.getRange(k + 2, 4).setValue(to);
          ssh.getRange(k + 2, 8).setValue(pubJson_(pub));
        });
        audit('Swapped ' + qFrom + "'s " + pa.date + ' shift with ' + partner + "'s " + pb.date + ' shift (swap approved, published)');
        try {
          const us = vals_(ss.getSheetByName('Users')),
            line = (x, who) => longDay_(x.date) + ' ' + t12_(x.start) + '–' + t12_(x.end) + ' is now ' + first_(who) + "'s";
          push_(
            ss,
            [qFrom, partner]
              .map((n) => us.find((u) => String(u[0]).trim() === n && truthy_(u[3])))
              .filter((u) => u && u[6])
              .map((u) => ({ uid: String(u[6]), kind: 'schedule', title: 'Shift swap approved', body: line(pa, partner) + ' · ' + line(pb, qFrom), url: '?go=schedule', tag: 'swap-ok-' + r }))
          );
        } catch (e) {}
      }
      // an approved cover with someone who took it: the shift moves to them and is published right away
      if (st === 'Approved' && sh.getLastColumn() >= 13) {
        const q = sh.getRange(r, 1, 1, 13).getValues()[0],
          taker = String(q[12] || '').trim(),
          sid = String(q[11] || '');
        if (String(q[3]) === 'Cover' && taker && sid) {
          const ssh = tab('Shifts'),
            v = vals_(ssh),
            i = v.findIndex((x) => String(x[6]) === sid);
          if (i >= 0) {
            const c = shiftObj_(v[i], tz);
            c.name = taker;
            ssh.getRange(i + 2, 4).setValue(taker);
            ssh.getRange(i + 2, 8, 1, 2).setValues([[pubJson_(c), false]]);
            audit('Gave ' + q[2] + "'s shift on " + c.date + ' to ' + taker + ' (cover approved)');
            try {
              const us = vals_(ss.getSheetByName('Users'));
              push_(
                ss,
                [taker, String(q[2]).trim()]
                  .map((n) => us.find((u) => String(u[0]).trim() === n && truthy_(u[3])))
                  .filter(Boolean)
                  .map((u) => ({ uid: String(u[6]), kind: 'schedule', title: 'Shift cover approved', body: longDay_(c.date) + ' ' + t12_(c.start) + '–' + t12_(c.end) + ' is now ' + first_(taker) + "'s", url: '?go=schedule', tag: 'cover-ok-' + r }))
              );
            } catch (e) {}
          }
        }
      }
      const last = sh.getLastColumn() >= 11 ? ymd_(sh.getRange(r, 11).getValue(), tz) : '';
      audit(
        st +
          ' ' +
          sh.getRange(r, 4).getValue() +
          ' request from ' +
          sh.getRange(r, 3).getValue() +
          ' for ' +
          ymd_(sh.getRange(r, 5).getValue(), tz) +
          (last && /^\d{4}-/.test(last) ? ' to ' + last : '')
      );
      if (!isMgr)
        try {
          // a Lead decided it: every manager hears about it
          push_(
            ss,
            vals_(ss.getSheetByName('Users'))
              .filter((u) => truthy_(u[3]) && u[6] && role_(u[1]) === 'Manager')
              .map((u) => ({
                uid: String(u[6]),
                kind: 'schedule',
                title: first_(me.name) + ' ' + st.toLowerCase() + ' a ' + qType.toLowerCase(),
                body: first_(qFrom) + "'s " + qType.toLowerCase() + ' for ' + longDay_(ymd_(sh.getRange(r, 5).getValue(), tz)),
                url: '?go=more:requests',
                tag: 'lead-decide-' + r,
              }))
          );
        } catch (e) {}
      return;
    }
    // ----- team management (managers, and Leads with "Team & sign-in codes" for Staff and Leads) -----
    case 'addUser': {
      need('team', 'Team & sign-in codes');
      if (!isMgr && role_(p.role) === 'Manager') throw new Error('Only a manager can add a manager');
      const name = clean_(p.name, 60);
      if (!name) throw new Error('Add a name');
      const sh = tab('Users'),
        rows = vals_(sh);
      if (rows.some((r) => String(r[0]).trim().toLowerCase() === name.toLowerCase()))
        throw new Error('Someone called ' + name + ' is already on the team – add a last name or initial');
      // With a phone number the code is its last 4 digits. Without one, a random code nobody is told – the person sets
      // their phone (and so their code) themselves from their invite link.
      const used = {};
      rows.forEach((r) => {
        used[String(r[2])] = 1;
      });
      const code = String(p.phone || '').trim() ? phoneCode_(p.phone) : newCode_(used);
      const row = put_(sh, [
        name,
        role_(p.role),
        code,
        true,
        clean_(p.phone, 40),
        clean_(p.email, 120),
        newId_(16),
        1,
        new Date(),
        '',
        wage_(p.wage),
        true,
        rows.reduce((m, x) => Math.max(m, Number(x[12]) || 0), 0) + 1,
      ]);
      sh.getRange(row, 3).setNumberFormat('@').setValue(code);
      audit('Added ' + name + ' as ' + role_(p.role));
      return { id: String(sh.getRange(row, 7).getValue()) };
    }
    case 'scheduleOrder': {
      // the order people appear on the schedule (drag to arrange)
      need('team', 'Team & sign-in codes');
      const ids = String(p.ids || '')
          .split(',')
          .filter(Boolean),
        sh = tab('Users'),
        rows = vals_(sh);
      if (!ids.length) return;
      if (sh.getLastColumn() < 13) buildTab_(ss, 'Users');
      const pos = {};
      ids.forEach((id, k) => {
        pos[id] = k + 1;
      });
      let next = ids.length;
      const col = rows.map((r) => [pos[String(r[6])] || (String(r[0]).trim() ? ++next : '')]);
      if (col.length) sh.getRange(2, 13, col.length, 1).setValues(col);
      return;
    }
    case 'editUser':
    case 'newCode':
    case 'setActive':
    case 'setWage':
    case 'setOnSchedule': {
      need('team', 'Team & sign-in codes');
      const sh = tab('Users'),
        rows = vals_(sh),
        i = rows.findIndex((r) => String(r[6]) === String(p.id));
      if (i < 0) throw new Error('That person was removed');
      const row = i + 2,
        r = rows[i],
        name = String(r[0]);
      if (!isMgr) {
        // a Lead with Team: Staff and Leads only, never a manager (or making someone one), and never their own row's role
        if (role_(r[1]) === 'Manager') throw new Error("Only a manager can change a manager's details");
        if (A === 'editUser' && role_(p.role) === 'Manager') throw new Error('Only a manager can make someone a manager');
        if (A === 'editUser' && String(r[6]) === me.id && role_(p.role) !== role_(r[1])) throw new Error('Ask a manager to change your own role');
        if (String(r[6]) === me.id && A === 'setWage') throw new Error('Ask a manager to change your own wage');
        if (String(r[6]) === me.id) delete p.wage; // editing your own details never changes your wage
      }
      const managersLeft = rows.filter((x, j) => j !== i && truthy_(x[3]) && role_(x[1]) === 'Manager').length;
      if (A === 'newCode') {
        const used = {};
        rows.forEach((x) => {
          used[String(x[2])] = 1;
        });
        sh.getRange(row, 3).setNumberFormat('@').setValue(newCode_(used));
        sh.getRange(row, 8).setValue((Number(r[7]) || 1) + 1);
        audit('New code for ' + name + ' (signed out everywhere)');
        return;
      }
      if (A === 'setOnSchedule') {
        if (sh.getLastColumn() < 13) buildTab_(ss, 'Users');
        sh.getRange(row, 12).setValue(p.on === '1');
        audit((p.on === '1' ? 'Showed ' : 'Hid ') + name + ' on the schedule');
        return;
      }
      if (A === 'setWage') {
        sh.getRange(row, 11).setValue(wage_(p.wage));
        audit('Set ' + name + "'s wage");
        return;
      }
      if (A === 'setActive') {
        const on = p.active === '1';
        if (!on && role_(r[1]) === 'Manager' && !managersLeft) throw new Error("You can't turn off the last manager");
        sh.getRange(row, 4).setValue(on);
        if (!on) sh.getRange(row, 8).setValue((Number(r[7]) || 1) + 1);
        audit((on ? 'Turned on ' : 'Turned off ') + name);
        return;
      }
      const role = role_(p.role);
      if (role_(r[1]) === 'Manager' && role !== 'Manager' && !managersLeft)
        throw new Error('The team needs at least one manager');
      const newName = clean_(p.name, 60) || name;
      if (
        newName.toLowerCase() !== name.toLowerCase() &&
        rows.some((x, j) => j !== i && String(x[0]).trim().toLowerCase() === newName.toLowerCase())
      )
        throw new Error('Someone called ' + newName + ' is already on the team');
      sh.getRange(row, 1, 1, 2).setValues([[newName, role]]);
      sh.getRange(row, 5, 1, 2).setValues([[clean_(p.phone, 40), clean_(p.email, 120)]]);
      if (p.wage !== undefined) sh.getRange(row, 11).setValue(wage_(p.wage));
      if (p.extra !== undefined) {
        if (sh.getLastColumn() < 16) buildTab_(ss, 'Users');
        sh.getRange(row, 16).setValue(
          clean_(
            splitList_(String(p.extra).slice(0, 300))
              .map((x) => x.slice(0, 40))
              .join(', '),
            300
          )
        );
      }
      if (newName !== name) {
        // keep the schedule pointing at the same person
        [
          ['Shifts', 4],
          ['Availability', 2],
          ['Time clock', 2],
          ['Requests', 3],
          ['Proficiency', 1],
          ['Level awards', 2],
          ['Level steps', 2],
          ['Evaluations', 3],
          ['Evaluations', 4],
          ['Evaluation results', 2],
          ['Page signatures', 4],
        ].forEach(([t, c]) => {
          const sh2 = ss.getSheetByName(t);
          if (!sh2) return;
          touched.push(t);
          vals_(sh2).forEach((x, j) => {
            if (String(x[c - 1]).trim() === name) sh2.getRange(j + 2, c).setValue(newName);
          });
        });
      }
      audit('Updated ' + name + (newName !== name ? ' → ' + newName : '') + ' (' + role + ')');
      return;
    }
    case 'setPerms': {
      // a manager switches one Lead's permissions on or off (Team › the Lead's card)
      needMgr();
      const sh = tab('Users'),
        rows = vals_(sh),
        i = rows.findIndex((r) => String(r[6]) === String(p.id));
      if (i < 0) throw new Error('That person was removed');
      if (role_(rows[i][1]) !== 'Lead') throw new Error('Permissions are for Leads – managers can already do everything');
      const want = {};
      String(p.on || '')
        .split(',')
        .forEach((k) => (want[k.trim()] = true));
      const keys = LEAD_PERM_KEYS_.filter((k) => want[k]);
      if (want.schedEdit && !want.schedView) keys.push('schedView');
      if (want.punches && !want.timeView) keys.push('timeView');
      if (sh.getLastColumn() < TABS.Users.length) buildTab_(ss, 'Users');
      sh.getRange(i + 2, 20).setValue(keys.length ? LEAD_PERM_KEYS_.filter((k) => keys.indexOf(k) >= 0).join(', ') : 'none');
      audit('Lead permissions for ' + rows[i][0] + ': ' + (keys.length ? keys.join(', ') : 'none'));
      return;
    }
    // ----- schedule (managers) -----
    case 'addShift':
    case 'saveShift': {
      need('schedEdit', 'Edit & publish the schedule');
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(String(p.date || '')) ||
        !/^\d{2}:\d{2}$/.test(String(p.start || '')) ||
        !/^\d{2}:\d{2}$/.test(String(p.end || ''))
      )
        throw new Error('A shift needs a date, a start and an end');
      const name = String(p.name || '');
      if (!vals_(ss.getSheetByName('Users')).some((r) => String(r[0]) === name && truthy_(r[3])))
        throw new Error('Pick someone on the team');
      const posErr = posNotFor_(ss, vals_(ss.getSheetByName('Users')).find((r) => String(r[0]) === name && truthy_(r[3])), p.position);
      if (posErr) throw new Error(posErr);
      const sh = tab('Shifts'),
        row = [p.date, p.start, p.end, name, clean_(p.position, 40), clean_(p.notes, 200)];
      const after = { date: p.date, start: p.start, end: p.end, name, position: row[4], notes: row[5] };
      if (p.id && !/^tmp/.test(String(p.id))) {
        const v = vals_(sh),
          i = v.findIndex((r) => String(r[6]) === String(p.id));
        if (i < 0) throw new Error('That shift was removed');
        sh.getRange(i + 2, 1, 1, 6).setValues([row]);
        if (truthy_(v[i][8])) sh.getRange(i + 2, 9).setValue(false);
        return; // the team sees it once it's published
      }
      const nid = newId_(10);
      sh.getRange(sh.getLastRow() + 1, 1, 1, 9).setValues([row.concat([nid, '', false])]);
      return { id: nid };
    }
    case 'deleteShift': {
      need('schedEdit', 'Edit & publish the schedule');
      const sh = tab('Shifts'),
        v = vals_(sh);
      const i = p.id
        ? v.findIndex((r) => String(r[6]) === String(p.id))
        : v.findIndex(
            (r) => ymd_(r[0], tz) === p.date && hhmm_(r[1], tz) === p.start && String(r[3]).trim() === p.name
          );
      if (i < 0) return;
      if (pubObj_(v[i], tz)) sh.getRange(i + 2, 9).setValue(true);
      else sh.deleteRow(i + 2); // a published shift stays up for the team until the next publish
      return;
    }
    case 'addPrep': {
      // ask the next shift to make something
      const item = clean_(p.item, 120);
      if (!item) throw new Error('What needs prepping?');
      const tgt = prepTarget_(ss, p.when, tz),
        sh = tab('Prep'),
        id = nextId_(sh, 'x');
      // linked to a prep recipe when the item is one (by its name), so the list can open it
      const rec = ss.getSheetByName('Recipes')
        ? rv_(ss, 'Recipes').find(
            (r) =>
              /^prep/i.test(String(r[1])) &&
              String(r[0]).trim().toLowerCase() ===
                String(p.recipe || item)
                  .trim()
                  .toLowerCase()
          )
        : null;
      if (sh.getLastColumn() < 11) buildTab_(ss, 'Prep');
      sh.appendRow([
        id,
        item,
        clean_(p.details, 300),
        tgt.date,
        tgt.label,
        tgt.names.join(', '),
        me.name,
        new Date(),
        '',
        '',
        rec ? String(rec[0]).trim() : '',
      ]);
      // The people on that shift get a pop-up in the app on the day (and a notification if they have them on) – no email.
      if (p.notify !== '0') {
        const users = vals_(ss.getSheetByName('Users')).filter((r) => truthy_(r[3]));
        try {
          push_(
            ss,
            tgt.names
              .filter((n) => n !== me.name)
              .map((n) => {
                const u = users.find((r) => String(r[0]).trim() === n);
                return u && u[6]
                  ? {
                      uid: String(u[6]),
                      kind: 'prep',
                      title: '🧾 Prep for your shift',
                      body: item + (tgt.label ? ' · ' + tgt.label : ''),
                      url: '?go=lists:prep',
                      tag: 'prep',
                    }
                  : null;
              })
              .filter(Boolean)
          );
        } catch (e) {}
      }
      return { id, label: tgt.label, names: tgt.names };
    }
    case 'donePrep': {
      const sh = tab('Prep'),
        row = findRow_(sh, p.id);
      if (!row) throw new Error('That prep item was removed');
      sh.getRange(row, 9, 1, 2).setValues([p.done === '1' ? [asWho(), new Date()] : ['', '']]);
      // "How much do we have now?": the answer goes straight into the inventory sheet, and the link is remembered for next time
      if (p.done === '1' && (p.inv || p.noinv === '1')) {
        const text = String(sh.getRange(row, 2).getValue()),
          map = prepInvMap_();
        if (p.noinv === '1') map[normInv_(text)] = { k: 'none' };
        else {
          const n = String(p.count == null ? '' : p.count).trim(),
            [t, r0] = String(p.inv).split('|'),
            r = Number(r0);
          if (n === '' || !(Number(n) >= 0 && Number(n) < 100000)) throw new Error('Type how many we have');
          if (splitList_(setting_(ss, 'Inventory tabs')).indexOf(t) < 0)
            throw new Error('That inventory item moved – pull down to refresh');
          const ish = invBook_(ss).getSheetByName(t);
          if (
            !ish ||
            !(r >= 2) ||
            r > ish.getLastRow() ||
            String(ish.getRange(r, 1).getValue()).trim() !== String(p.invItem || '').trim()
          )
            throw new Error('That inventory item moved – pull down to refresh');
          ish.getRange(r, 5).setValue(Number(n));
          ish.getRange(r, 8).setValue(atLocal_(today, '00:00', tz));
          CACHE_().put('G:INV', String(Date.now()), 21600);
          map[normInv_(text)] = { k: p.inv, item: String(p.invItem).trim() };
          audit(asWho() + ' counted ' + String(p.invItem).trim() + ': ' + Number(n) + ' (after prep)');
        }
        PROPS_().setProperty('PREP_INV', JSON.stringify(map).slice(0, 8500));
      }
      return;
    }
    // Recipe book: managers add, change, hide and delete recipes in the app (the same Recipes tab they can edit by hand)
    case 'saveRecipe': {
      needMgr();
      const sh = tab('Recipes'),
        name = clean_(p.name, 120),
        txt = (v, n) =>
          clean_(
            String(v == null ? '' : v)
              .replace(/\r/g, '')
              .split('\n')
              .map((l) => l.trim())
              .filter(Boolean)
              .join('\n'),
            n
          ); // one line per row of the cell; clean_ guards the start of the cell against formulas
      if (!name) throw new Error('Give the recipe a name');
      const vals = [
        name,
        /^prep/i.test(String(p.type)) ? 'Prep' : 'Drink',
        clean_(p.cat, 60),
        clean_(p.size, 80),
        clean_(p.serve, 80),
        clean_(p.keeps, 60),
        txt(p.ing, 5000),
        txt(p.steps, 8000),
        clean_(p.notes, 2000),
      ];
      const tier = /^manager/i.test(String(p.tier))
          ? 'Managers'
          : /lead/i.test(String(p.tier))
            ? 'Leads and managers'
            : 'Everyone',
        cogs = clean_(p.cogs, 400);
      const m = /^R(\d+)$/.exec(String(p.id || ''));
      if (m) {
        const row = Number(m[1]);
        // rows can move when someone sorts or deletes in the sheet: only save over the recipe that was opened
        if (
          row < 2 ||
          row > sh.getLastRow() ||
          String(sh.getRange(row, 1).getValue()).trim() !== String(p.orig || '').trim()
        )
          throw new Error('That recipe moved in the sheet – pull down to refresh, then edit it again');
        sh.getRange(row, 1, 1, 9).setValues([vals]);
        sh.getRange(row, 12, 1, 2).setValues([[tier, cogs]]);
        if (p.order !== undefined && p.order !== '' && isFinite(Number(p.order)))
          sh.getRange(row, 10).setValue(Number(p.order));
        audit('Edited recipe: ' + name);
        return { id: 'R' + row };
      }
      const v = vals_(sh),
        order = v.reduce((a, r) => Math.max(a, Number(r[9]) || 0), 0) + 1;
      sh.appendRow(vals.concat([order, true, tier, cogs]));
      audit('Added recipe: ' + name);
      return { id: 'R' + sh.getLastRow() };
    }
    case 'showRecipe':
    case 'delRecipe': {
      needMgr();
      const sh = tab('Recipes'),
        row = Number((/^R(\d+)$/.exec(String(p.id || '')) || [])[1]);
      if (
        !(row >= 2) ||
        row > sh.getLastRow() ||
        String(sh.getRange(row, 1).getValue()).trim() !== String(p.orig || '').trim()
      )
        throw new Error('That recipe moved in the sheet – pull down to refresh');
      if (A === 'delRecipe') {
        sh.deleteRow(row);
        audit('Deleted recipe: ' + p.orig);
      } else {
        sh.getRange(row, 11).setValue(p.on === '1');
        audit((p.on === '1' ? 'Showed' : 'Hid') + ' recipe: ' + p.orig);
      }
      return;
    }
    case 'delPrep': {
      const sh = tab('Prep'),
        row = findRow_(sh, p.id);
      if (!row) return;
      if (!can_(me, 'prep') && String(sh.getRange(row, 7).getValue()) !== me.name)
        throw new Error('Only the person who added it, or a lead, can remove it');
      sh.deleteRow(row);
      return;
    }
    case 'restoreShift': {
      need('schedEdit', 'Edit & publish the schedule');
      const sh = tab('Shifts'),
        v = vals_(sh),
        i = v.findIndex((r) => String(r[6]) === String(p.id));
      if (i >= 0) sh.getRange(i + 2, 9).setValue(false);
      return;
    }
    case 'publish': {
      // put the working schedule for a date range in front of the team
      need('schedEdit', 'Edit & publish the schedule');
      const from = String(p.from || ''),
        to = /^\d{4}-\d{2}-\d{2}$/.test(String(p.to || '')) ? String(p.to) : addDays_(from, 6);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || to < from) throw new Error('Pick the week to publish');
      const sh = tab('Shifts'),
        v = vals_(sh),
        inR = (d) => d && d >= from && d <= to;
      const affected = {},
        mark = (n, what) => {
          if (n) (affected[n] = affected[n] || []).push(what);
        };
      let published = 0,
        removed = 0,
        hadBefore = false;
      for (let i = v.length - 1; i >= 0; i--) {
        const c = shiftObj_(v[i], tz),
          pb = pubObj_(v[i], tz);
        if (!inR(c.date) && !(pb && inR(pb.date))) continue;
        if (pb) hadBefore = true;
        if (truthy_(v[i][8]) && pb) {
          mark(pb.name, { kind: 'Removed', s: pb });
          sh.deleteRow(i + 2);
          removed++;
          continue;
        }
        if (!c.name || !c.date) continue;
        if (pb && samePub_(c, pb)) continue;
        if (!pb) mark(c.name, { kind: 'New', s: c });
        else {
          if (pb.name !== c.name) {
            mark(pb.name, { kind: 'Removed', s: pb });
            mark(c.name, { kind: 'New', s: c });
          } else mark(c.name, { kind: 'Changed', s: c, was: pb });
        }
        sh.getRange(i + 2, 8, 1, 2).setValues([[pubJson_(c), false]]);
        published++;
      }
      SpreadsheetApp.flush();
      const range = from === to ? longDay_(from) : longDay_(from) + ' – ' + longDay_(to);
      let emailed = 0,
        noEmail = [];
      if (p.notify === '1' && (published || removed)) {
        // only when the manager ticks Notify the team
        // Email: each affected person gets their whole (published) week, with what changed.
        if (!/^off$/i.test(setting_(ss, 'Email schedule changes'))) {
          const now = vals_(sh)
            .map((r) => pubObj_(r, tz))
            .filter((x) => x && inR(x.date));
          const users = vals_(ss.getSheetByName('Users')).filter((r) => truthy_(r[3]));
          Object.keys(affected).forEach((n) => {
            const u = users.find((r) => String(r[0]).trim() === n);
            if (!u) return;
            if (!/@/.test(String(u[5]))) {
              noEmail.push(n);
              return;
            }
            if (remindMode_(ss, u) === 'Off') return;
            const desc = (x) =>
              longDay_(x.date) +
              ':  ' +
              t12_(x.start) +
              '–' +
              t12_(x.end) +
              (x.position ? '  (' + x.position + ')' : '') +
              (x.notes ? ' – ' + x.notes : '');
            const mine = now
              .filter((x) => x.name === n)
              .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
              .map(desc);
            const changes = affected[n].map((c) =>
              c.kind === 'Changed'
                ? 'Changed: ' +
                  desc(c.s) +
                  '  (was ' +
                  t12_(c.was.start) +
                  '–' +
                  t12_(c.was.end) +
                  (c.was.date !== c.s.date ? ' on ' + longDay_(c.was.date) : '') +
                  ')'
                : c.kind + ': ' + desc(c.s)
            );
            const lines = (mine.length ? ['Your shifts:'].concat(mine) : ['You have no shifts in this period.']).concat(
              hadBefore ? ['', 'What changed:'].concat(changes) : []
            );
            if (
              mail_(
                ss,
                String(u[5]).trim(),
                (hadBefore ? 'Schedule updated: ' : 'Schedule posted: ') + range,
                'Hi ' + n.split(' ')[0] + ',',
                'The schedule for ' + range + (hadBefore ? ' was updated.' : ' is posted.'),
                lines
              )
            )
              emailed++;
          });
        }
        // Push: everyone affected
        try {
          const us = vals_(ss.getSheetByName('Users'));
          push_(
            ss,
            Object.keys(affected)
              .map((n) => {
                const u = us.find((r) => String(r[0]).trim() === n && truthy_(r[3]));
                return u && u[6]
                  ? {
                      uid: String(u[6]),
                      kind: 'schedule',
                      title: hadBefore ? '📅 Schedule updated' : '📅 Schedule posted',
                      body:
                        range + (hadBefore ? ' – your shifts changed. Tap to see them.' : ' – tap to see your shifts.'),
                      url: '?go=schedule',
                      tag: 'schedule',
                    }
                  : null;
              })
              .filter(Boolean)
          );
        } catch (e) {}
        // In the app: a note in the schedule channel, so everyone gets an unread badge.
        const ch =
          vals_(tab('Channels')).find((r) => String(r[0]) === 'schedule') ||
          vals_(tab('Channels')).find((r) => /schedule/i.test(String(r[1])) && String(r[2] || 'channel') === 'channel');
        const note =
          '📅 The schedule for ' +
          range +
          (hadBefore ? ' was updated' : ' is posted') +
          '. Check the Schedule tab.' +
          (hadBefore
            ? ' (' +
              Object.keys(affected).length +
              (Object.keys(affected).length === 1 ? ' person' : ' people') +
              ' affected)'
            : '');
        if (chatLive_(ss)) {
          try {
            chatSystem_(ss, {
              ch: ch ? String(ch[0]) : 'schedule',
              match: 'schedule',
              text: note,
              uid: me.id,
              name: me.name,
            });
          } catch (e) {}
        } else if (ch)
          tab('Messages').appendRow([
            newId_(12),
            String(ch[0]),
            me.id,
            me.name,
            new Date(),
            '📅 The schedule for ' +
              range +
              (hadBefore ? ' was updated' : ' is posted') +
              '. Check the Schedule tab.' +
              (hadBefore
                ? ' (' +
                  Object.keys(affected).length +
                  (Object.keys(affected).length === 1 ? ' person' : ' people') +
                  ' affected)'
                : ''),
          ]);
      }
      audit('Published the schedule for ' + range + ' (' + published + ' shifts, ' + removed + ' removed)');
      return { published, removed, emailed, noEmail };
    }
    case 'sendWeek': {
      // email everyone working that week their shifts
      needMgr();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.from || ''))) throw new Error('Pick a week');
      const to = addDays_(p.from, 6),
        shifts = vals_(tab('Shifts'))
          .map((r) => pubObj_(r, tz))
          .filter((x) => x && x.name && x.date >= p.from && x.date <= to);
      const people = vals_(ss.getSheetByName('Users')).filter((r) => truthy_(r[3]));
      let sent = 0,
        noEmail = [];
      people.forEach((u) => {
        const mine = shifts
          .filter((x) => x.name === String(u[0]))
          .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
        if (!mine.length) return;
        const email = String(u[5] || '').trim();
        if (!/@/.test(email)) {
          noEmail.push(String(u[0]));
          return;
        }
        const lines = mine.map(
          (x) =>
            longDay_(x.date) +
            ':  ' +
            t12_(x.start) +
            '–' +
            t12_(x.end) +
            (x.position ? '  (' + x.position + ')' : '') +
            (x.notes ? ' – ' + x.notes : '')
        );
        if (
          mail_(
            ss,
            email,
            'Your schedule for the week of ' + longDay_(p.from),
            'Hi ' + String(u[0]).split(' ')[0] + ',',
            'Here are your shifts for the week of ' + longDay_(p.from) + ':',
            lines
          )
        )
          sent++;
      });
      audit('Emailed the schedule for the week of ' + p.from + ' to ' + sent + ' people');
      return { sent, noEmail };
    }
    case 'myReminders': {
      // each person sets their own email and reminder choice
      const sh = tab('Users'),
        email = clean_(p.email, 120),
        mode = REMIND_.indexOf(String(p.mode)) >= 0 ? String(p.mode) : '';
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("That email doesn't look right");
      sh.getRange(me.row, 6).setValue(email);
      sh.getRange(me.row, 10).setValue(mode);
      const P = pushPrefs_(vals_(sh)[me.row - 2]),
        hm = (v) => (/^\d\d:\d\d$/.test(String(v || '')) ? String(v) : '');
      if (p.night !== undefined) P.night = hm(p.night);
      if (p.morning !== undefined) P.morning = hm(p.morning);
      if (p.before !== undefined) P.before = Math.max(0, Math.min(720, Math.round(Number(p.before) || 0)));
      sh.getRange(me.row, 14).setValue(prefsCell_(P));
      return;
    }
    case 'testReminder': {
      const u = vals_(ss.getSheetByName('Users'))[me.row - 2],
        email = String(u[5] || '').trim();
      if (!/@/.test(email)) throw new Error('Add your email first');
      if (
        !mail_(
          ss,
          email,
          'Test from the ' + (setting_(ss, 'Shop name') || 'team') + ' app',
          'Hi ' + me.name.split(' ')[0] + ',',
          'Shift reminders will come to this address.',
          []
        )
      )
        throw new Error('The daily email limit is used up – try tomorrow');
      return { sent: 1 };
    }
    case 'copyWeek': {
      // copy one week's shifts onto another week (skips exact duplicates)
      need('schedEdit', 'Edit & publish the schedule');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.from || '')) || !/^\d{4}-\d{2}-\d{2}$/.test(String(p.to || '')))
        throw new Error('Pick the weeks');
      const sh = tab('Shifts'),
        v = vals_(sh)
          .filter((r) => !truthy_(r[8]))
          .map((r) => ({
            date: ymd_(r[0], tz),
            start: hhmm_(r[1], tz),
            end: hhmm_(r[2], tz),
            name: String(r[3]).trim(),
            pos: String(r[4] || ''),
            notes: String(r[5] || ''),
          }));
      const shift = (d, n) => addDays_(d, n),
        off = Math.round((Date.parse(p.to) - Date.parse(p.from)) / 864e5);
      const src = v.filter((x) => x.date >= p.from && x.date <= shift(p.from, 6));
      const have = {};
      v.forEach((x) => {
        have[x.date + '|' + x.start + '|' + x.name] = 1;
      });
      const active = vals_(ss.getSheetByName('Users'))
        .filter((r) => truthy_(r[3]))
        .map((r) => String(r[0]));
      const rows = src
        .filter((x) => active.indexOf(x.name) >= 0)
        .map((x) => [shift(x.date, off), x.start, x.end, x.name, x.pos, x.notes, newId_(10), '', false])
        .filter((r) => !have[r[0] + '|' + r[1] + '|' + r[3]]);
      if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, 9).setValues(rows); // copies start as drafts
      audit('Copied ' + rows.length + ' shifts from the week of ' + p.from + ' to ' + p.to);
      return;
    }
    case 'clearWeek': {
      need('schedEdit', 'Edit & publish the schedule');
      const sh = tab('Shifts'),
        v = vals_(sh);
      for (let i = v.length - 1; i >= 0; i--) {
        const d = ymd_(v[i][0], tz);
        if (d >= p.from && d <= addDays_(p.from, 6)) {
          if (pubObj_(v[i], tz)) sh.getRange(i + 2, 9).setValue(true);
          else sh.deleteRow(i + 2);
        }
      }
      audit('Cleared the schedule for the week of ' + p.from);
      return;
    }
    // ----- availability -----
    case 'addAvail': {
      const name = isMgr && p.name ? String(p.name) : me.name;
      const day = String(p.day || '');
      if (!/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.test(day) && !/^\d{4}-\d{2}-\d{2}$/.test(day))
        throw new Error('Pick a day of the week or a date');
      const from = /^\d{2}:\d{2}$/.test(p.from || '') ? p.from : '',
        to = /^\d{2}:\d{2}$/.test(p.to || '') ? p.to : '';
      if ((from && !to) || (!from && to) || (from && to <= from))
        throw new Error('Give a start and an end time, or leave both blank for all day');
      tab('Availability').appendRow([
        nextId_(tab('Availability'), 'u'),
        name,
        day,
        from,
        to,
        clean_(p.note, 200),
        new Date(),
      ]);
      return;
    }
    case 'editAvail': {
      const sh = tab('Availability'),
        r = findRow_(sh, p.id);
      if (!r) throw new Error('That was removed');
      if (String(sh.getRange(r, 2).getValue()).trim() !== me.name && !isMgr) throw new Error("That isn't yours");
      const day = String(p.day || '');
      if (!/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.test(day) && !/^\d{4}-\d{2}-\d{2}$/.test(day))
        throw new Error('Pick a day of the week or a date');
      const from = /^\d{2}:\d{2}$/.test(p.from || '') ? p.from : '',
        to = /^\d{2}:\d{2}$/.test(p.to || '') ? p.to : '';
      if ((from && !to) || (!from && to) || (from && to <= from))
        throw new Error('Give a start and an end time, or leave both blank for all day');
      sh.getRange(r, 3).setNumberFormat('@');
      sh.getRange(r, 4, 1, 2).setNumberFormat('@');
      sh.getRange(r, 3, 1, 5).setValues([[day, from, to, clean_(p.note, 200), new Date()]]);
      return;
    }
    case 'delAvail': {
      const sh = tab('Availability'),
        r = findRow_(sh, p.id);
      if (!r) return;
      if (String(sh.getRange(r, 2).getValue()).trim() !== me.name && !isMgr) throw new Error("That isn't yours");
      sh.deleteRow(r);
      return;
    }
    // ----- time clock -----
    case 'clockIn': {
      try {
        clockTick_(ss);
      } catch (e) {} // closes a forgotten punch from last night before starting a new one
      const sh = tab('Time clock'),
        v = vals_(sh);
      if (v.some((r) => String(r[1]).trim() === me.name && openPunch_(r))) throw new Error("You're already clocked in");
      const now = new Date(),
        shiftId = matchShift_(ss, me.name, now, tz);
      // what they're clocking in for: must be one of their own choices (an older app sends none)
      let as = String(p.type || '').trim();
      if (as) {
        const u = vals_(ss.getSheetByName('Users')).find((r) => String(r[0]).trim() === me.name),
          ok = clockTypesFor_(ss, u).find((x) => x.toLowerCase() === as.toLowerCase());
        if (!ok) throw new Error('Pick what you are clocking in for');
        as = ok;
      }
      if (sh.getLastColumn() < 12) buildTab_(ss, 'Time clock');
      put_(sh, [
        nextId_(sh, 'p'),
        me.name,
        today,
        now,
        '',
        shiftId,
        place_(ss, p.lat, p.lng),
        '',
        '',
        '',
        as ? clockPayType_(ss, as) : '',
        as,
      ]);
      return;
    }
    case 'kioskClock': {
      // Shop iPad: someone taps their name and types their own code to clock in or out
      if (!isShop) throw new Error('Only the shop iPad does that');
      const cache = CACHE_(),
        k = 'kiosk_' + String(p.who).slice(0, 40);
      if (Number(cache.get(k) || 0) >= 5)
        throw new Error('Too many wrong codes – try again in 15 minutes, or use your phone');
      if (Number(cache.get('kiosk_all') || 0) >= 30)
        throw new Error('Too many wrong codes – the clock-in screen is paused for an hour');
      const u = vals_(ss.getSheetByName('Users')).find(
        (r) => String(r[6]) === String(p.who) && truthy_(r[3]) && !isShop_(r)
      );
      if (!u) throw new Error('Pick your name');
      if (!/^\d{4}$/.test(String(p.code || '')) || String(u[2]).trim() !== String(p.code)) {
        cache.put(k, String(Number(cache.get(k) || 0) + 1), 900);
        cache.put('kiosk_all', String(Number(cache.get('kiosk_all') || 0) + 1), 3600);
        throw new Error("That code doesn't match");
      }
      cache.remove(k);
      const person = { name: String(u[0]).trim(), role: role_(u[1]), id: String(u[6]) },
        isIn = vals_(tab('Time clock')).some((r) => String(r[1]).trim() === person.name && openPunch_(r)),
        did = p.want === 'in' || p.want === 'out' ? p.want : isIn ? 'out' : 'in';
      if (did === 'in' && isIn) throw new Error(first_(person.name) + ' is already clocked in');
      if (did === 'out' && !isIn) throw new Error(first_(person.name) + " isn't clocked in");
      act_(
        ss,
        person,
        { action: did === 'in' ? 'clockIn' : 'clockOut', lat: p.lat, lng: p.lng, type: p.type, kiosk: true },
        touched
      );
      audit(
        person.name +
          ' clocked ' +
          did +
          (did === 'in' && p.type ? ' as ' + clean_(p.type, 40) : '') +
          ' on the shop iPad'
      );
      return { name: person.name, did, at: new Date().toISOString() };
    }
    case 'clockOut': {
      const sh = tab('Time clock'),
        v = vals_(sh),
        i = v.findIndex((r) => String(r[1]).trim() === me.name && openPunch_(r));
      if (i < 0) throw new Error("You aren't clocked in");
      const meal = String(p.meal || '') === '1', // clocking out for an unpaid meal break: no handoff, back in after
        ho = p.handoff && typeof p.handoff === 'object' && !meal ? p.handoff : null,
        need = !p.kiosk && !meal && !/^off$/i.test(setting_(ss, 'Require shift handoff to clock out') || 'On') && !noHandoff_(ss, v[i]);
      if (need && !ho) throw new Error('Leave a shift handoff before you clock out');
      if (ho) {
        const f = (k, n) => clean_(ho[k], n || 500);
        if (need && !f('low') && !f('prepped') && !f('issues') && !f('note') && !ho.nothing)
          throw new Error('Fill in at least one part of the handoff, or tick "Nothing to hand off"');
        const hsh = tab('Handoffs');
        if (hsh.getLastColumn() < TABS.Handoffs.length) buildTab_(ss, 'Handoffs');
        const forN = handoffRecipients_(ss, me.name, new Date(), tz);
        const nothing = !!ho.nothing && !f('low') && !f('prepped') && !f('issues') && !f('note', 1000); // ticked "Nothing" but filled something in: what they wrote wins
        hsh.appendRow(['h' + newId_(8), today, me.name, String(v[i][0]), f('low'), f('prepped'), f('issues'), nothing ? 'Nothing to hand off' : f('note', 1000), '', new Date(), forN.join(', ')]);
        if (!nothing)
          try {
            const us = vals_(ss.getSheetByName('Users'));
            push_(
              ss,
              forN
                .map((n) => us.find((u) => String(u[0]).trim() === n && truthy_(u[3]) && u[6]))
                .filter(Boolean)
                .map((u) => ({ uid: String(u[6]), kind: 'news', title: 'Shift handoff from ' + first_(me.name), body: [f('low') && 'Low: ' + f('low'), f('issues') && 'Issues: ' + f('issues')].filter(Boolean).join(' · ') || 'Tap to read it before you start.', url: '?go=today', tag: 'handoff' }))
            );
          } catch (e) {}
      }
      sh.getRange(i + 2, 5).setValue(new Date());
      sh.getRange(i + 2, 8).setValue(place_(ss, p.lat, p.lng));
      if (meal || (p.breaks && typeof p.breaks === 'object')) {
        if (sh.getLastColumn() < TABS['Time clock'].length) buildTab_(ss, 'Time clock');
        const note = String(v[i][8] || ''),
          add = [];
        if (meal) {
          sh.getRange(i + 2, 14).setValue('Clocked out for meal');
          add.push('Meal break (clocked out)');
        } else {
          const B = p.breaks,
            missed = Math.max(0, Math.min(6, Math.round(Number(B.missed) || 0))),
            m = clean_(B.meal, 40);
          if (missed) {
            sh.getRange(i + 2, 13).setValue(missed);
            add.push('Missed ' + missed + ' rest break' + (missed > 1 ? 's' : '') + ' (paid as extra time)');
          }
          if (m) {
            sh.getRange(i + 2, 14).setValue(m);
            if (!/taken|clocked/i.test(m)) add.push('Meal: ' + m);
          }
        }
        if (add.length) sh.getRange(i + 2, 9).setValue((note ? note + ' · ' : '') + add.join(' · '));
      }
      return;
    }
    case 'savePunch': {
      // managers (and Leads with "Fix punches") fix or add a punch
      need('punches', 'Fix punches');
      const name = String(p.name || ''),
        date = String(p.date || '');
      if (!isMgr) punchGuard_(ss, me, name, p.id);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(p.in || ''))
        throw new Error('A punch needs a date and a clock-in time');
      if (!vals_(ss.getSheetByName('Users')).some((r) => String(r[0]) === name))
        throw new Error('Pick someone on the team');
      const tIn = atLocal_(date, p.in, tz),
        tOut = /^\d{2}:\d{2}$/.test(p.out || '') ? atLocal_(p.out < p.in ? addDays_(date, 1) : date, p.out, tz) : '';
      const sh = tab('Time clock');
      if (p.id) {
        const r = findRow_(sh, p.id);
        if (!r) throw new Error('That punch was removed');
        sh.getRange(r, 2, 1, 4).setValues([[name, date, tIn, tOut]]);
        sh.getRange(r, 9, 1, 2).setValues([[clean_(p.note, 200), me.name]]);
        if (p.type !== undefined) {
          if (sh.getLastColumn() < 11) buildTab_(ss, 'Time clock');
          sh.getRange(r, 11).setValue(punchType_(ss, p.type));
        }
        audit('Edited ' + name + "'s punch on " + date + ' (' + p.in + '–' + (p.out || '…') + ')');
        return;
      }
      if (sh.getLastColumn() < 11) buildTab_(ss, 'Time clock');
      put_(sh, [
        nextId_(sh, 'p'),
        name,
        date,
        tIn,
        tOut,
        matchShift_(ss, name, tIn, tz),
        'added by manager',
        tOut ? 'added by manager' : '',
        clean_(p.note, 200),
        me.name,
        punchType_(ss, p.type),
      ]);
      audit('Added a punch for ' + name + ' on ' + date);
      return;
    }
    case 'deletePunch': {
      need('punches', 'Fix punches');
      const sh = tab('Time clock'),
        r = findRow_(sh, p.id);
      if (r && !isMgr) punchGuard_(ss, me, String(sh.getRange(r, 2).getValue()).trim(), '');
      if (r) {
        audit('Deleted punch ' + p.id + ' for ' + sh.getRange(r, 2).getValue());
        sh.deleteRow(r);
      }
      return;
    }
    // ----- chat -----
    case 'newChannel': {
      const kind = p.kind === 'group' ? 'group' : 'channel';
      if (kind === 'channel' && !can_(me, 'channels'))
        throw new Error(isLead ? 'A manager needs to turn on “Create & edit channels” for you – start a group instead' : 'Only leads and managers can make channels – start a group instead');
      const name = clean_(p.name, 40);
      if (!name) throw new Error('Give it a name');
      const ids = vals_(ss.getSheetByName('Users'))
        .filter((r) => truthy_(r[3]))
        .map((r) => String(r[6]));
      let members = String(p.members || '')
        .split(',')
        .filter((x) => ids.indexOf(x) >= 0);
      if (kind === 'group') {
        if (members.indexOf(me.id) < 0) members.push(me.id);
        if (members.length < 2) throw new Error('Pick at least one other person');
      } else members = [];
      tab('Channels').appendRow([
        'c' + newId_(8),
        name,
        kind,
        members.join(','),
        kind === 'channel' && /lead|manager/i.test(p.who || '') ? String(p.who) : 'Everyone',
        me.name,
        new Date(),
      ]);
      return;
    }
    case 'editChannel': {
      // rename a channel or group (and change who's in it)
      const sh = tab('Channels'),
        r = findRow_(sh, p.id);
      if (!r) throw new Error('That conversation was removed');
      const row = sh.getRange(r, 1, 1, 5).getValues()[0],
        kind = String(row[2] || 'channel'),
        old = String(row[1]);
      if (kind === 'channel') {
        need('channels', 'Create & edit channels');
      } else if (
        String(row[3] || '')
          .split(',')
          .indexOf(me.id) < 0
      )
        throw new Error('Only people in this group can edit it');
      const name = clean_(p.name, 40);
      if (!name) throw new Error('Give it a name');
      let members = null; // check everything before writing anything
      if (kind === 'group' && p.members !== undefined) {
        const ids = vals_(ss.getSheetByName('Users'))
          .filter((x) => truthy_(x[3]))
          .map((x) => String(x[6]));
        members = String(p.members || '')
          .split(',')
          .filter((x, i, a) => ids.indexOf(x) >= 0 && a.indexOf(x) === i);
        if (members.length < 2) throw new Error('A group needs at least two people');
      }
      sh.getRange(r, 2).setValue(name);
      if (members) sh.getRange(r, 4).setValue(members.join(','));
      if (kind === 'channel' && p.who !== undefined)
        sh.getRange(r, 5).setValue(/lead|manager/i.test(p.who || '') ? String(p.who) : 'Everyone');
      if (name !== old) audit('Renamed ' + kind + ' "' + old + '" to "' + name + '"');
      return;
    }
    case 'delChannel': {
      // a manager deletes a channel, or a group they're in, with everything in it
      needMgr();
      const sh = tab('Channels'),
        r = findRow_(sh, p.id);
      if (!r) return; // already gone
      const row = sh.getRange(r, 1, 1, 5).getValues()[0],
        id = String(row[0]),
        kind = String(row[2] || 'channel');
      if (kind === 'group' && String(row[3] || '').split(',').indexOf(me.id) < 0) throw new Error('Only people in this group can delete it');
      if (kind === 'channel' && vals_(sh).filter((x) => x[0] && x[1] && String(x[2] || 'channel') === 'channel').length < 2)
        throw new Error('This is the only channel left. Make another one first');
      const wipe = (n, col, photos) => {
        const t = tab(n),
          v = vals_(t);
        for (let i = v.length - 1; i >= 0; i--) {
          if (String(v[i][col]) !== id) continue;
          let a = i;
          while (a > 0 && String(v[a - 1][col]) === id) a--; // a run of rows goes in one step
          if (photos)
            for (let k = a; k <= i; k++) {
              const ph = String(v[k][6] || '');
              if (ph && ph !== 'expired')
                try {
                  DriveApp.getFileById(ph).setTrashed(true);
                } catch (e) {}
            }
          if (i - a + 2 >= t.getMaxRows()) t.insertRowsAfter(t.getMaxRows(), 1); // Sheets won't delete every row under the headings
          t.deleteRows(a + 2, i - a + 1);
          i = a;
        }
      };
      sh.deleteRow(r); // first, so nothing new can be sent to it
      wipe('Messages', 1, true);
      wipe('Chat reads', 1);
      audit('Deleted ' + kind + ' "' + String(row[1]) + '" and its messages');
      return;
    }
    case 'pushSub': {
      // this phone wants push notifications
      let sub;
      try {
        sub = JSON.parse(String(p.sub || ''));
      } catch (e) {}
      if (!sub || !/^https:\/\//.test(String(sub.endpoint || '')) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth)
        throw new Error("This phone didn't give a usable notification address");
      const sh = tab('Push'),
        v = vals_(sh),
        i = v.findIndex((r) => String(r[2]) === sub.endpoint);
      const row = [
        me.id,
        me.name,
        sub.endpoint,
        JSON.stringify(sub.keys),
        clean_(p.device, 60),
        new Date(),
        i >= 0 ? v[i][6] : '',
      ];
      if (i >= 0) sh.getRange(i + 2, 1, 1, 7).setValues([row]);
      else sh.appendRow(row);
      return;
    }
    case 'pushUnsub': {
      const sh = tab('Push'),
        v = vals_(sh);
      for (let i = v.length - 1; i >= 0; i--)
        if (String(v[i][2]) === String(p.endpoint || '') && String(v[i][0]) === me.id) sh.deleteRow(i + 2);
      return;
    }
    case 'trainStart': {
      // a new trainee checklist
      need('train', 'Training checklists');
      const name = clean_(p.name, 80);
      if (!name) throw new Error('Who is the trainee?');
      const sh = tab('Trainees');
      if (vals_(sh).some((r) => String(r[1]).trim().toLowerCase() === name.toLowerCase() && !r[7]))
        throw new Error(name + ' already has a checklist going');
      const id = nextId_(sh, 't'),
        started = /^\d{4}-\d{2}-\d{2}$/.test(String(p.started || '')) ? String(p.started) : today,
        row = sh.getLastRow() + 1;
      sh.getRange(row, 4).setNumberFormat('@');
      sh.getRange(row, 1, 1, 10).setValues([
        [id, name, clean_(p.trainer, 80) || me.name, started, 'In training', '', '', '', '', ''],
      ]);
      audit('Started a training checklist for ' + name);
      return { id };
    }
    case 'trainCheck': {
      // check off (or un-check) one skill
      need('train', 'Training checklists');
      const id = String(p.id || ''),
        skill = String(p.skill || '').trim();
      if (!skill) throw new Error('Which skill?');
      const t = vals_(tab('Trainees')).find((r) => String(r[0]) === id);
      if (!t) throw new Error('That checklist is gone');
      if (t[7]) throw new Error('That checklist is already filed');
      const sh = tab('Training log'),
        v = vals_(sh),
        i = v.findIndex((r) => String(r[0]) === id && String(r[1]).trim() === skill);
      if (p.done === false || p.done === '0' || p.done === 0) {
        if (i >= 0) sh.deleteRow(i + 2);
        return;
      }
      if (i >= 0) {
        if (p.note !== undefined) sh.getRange(i + 2, 5).setValue(clean_(p.note, 300));
        return;
      }
      sh.appendRow([id, skill, me.name, new Date(), clean_(p.note, 300)]);
      return;
    }
    case 'trainEdit': {
      // trainer, start date, test score, notes
      need('train', 'Training checklists');
      const sh = tab('Trainees'),
        v = vals_(sh),
        i = v.findIndex((r) => String(r[0]) === String(p.id || ''));
      if (i < 0) throw new Error('That checklist is gone');
      if (v[i][7]) throw new Error('That checklist is already filed');
      if (p.trainer !== undefined) sh.getRange(i + 2, 3).setValue(clean_(p.trainer, 80));
      if (p.started !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(String(p.started)))
        sh.getRange(i + 2, 4)
          .setNumberFormat('@')
          .setValue(String(p.started));
      if (p.score !== undefined) {
        const n = String(p.score).trim();
        if (n !== '' && !(Number(n) >= 0 && Number(n) <= 15)) throw new Error('The test score is out of 15');
        sh.getRange(i + 2, 6)
          .setNumberFormat('@')
          .setValue(n);
      }
      if (p.watch !== undefined) sh.getRange(i + 2, 7).setValue(clean_(p.watch, 1000));
      return;
    }
    case 'trainFile': {
      // a manager files the finished checklist in Drive
      if (!isMgr) throw new Error('Only managers can file a checklist');
      const id = String(p.id || ''),
        url = trainDoc_(ss, id, me, tz);
      const sh = tab('Trainees'),
        v = vals_(sh),
        i = v.findIndex((r) => String(r[0]) === id);
      sh.getRange(i + 2, 5).setValue('Filed');
      sh.getRange(i + 2, 8, 1, 3).setValues([[url, new Date(), me.name]]);
      tab('Training log'); // so the app reloads training
      audit('Filed the training checklist for ' + v[i][1]);
      return { url };
    }
    case 'trainDelete': {
      if (!isMgr) throw new Error('Only managers can delete a checklist');
      const id = String(p.id || ''),
        sh = tab('Trainees'),
        v = vals_(sh),
        i = v.findIndex((r) => String(r[0]) === id);
      if (i < 0) return;
      const lg = tab('Training log'),
        lv = vals_(lg);
      for (let k = lv.length - 1; k >= 0; k--) if (String(lv[k][0]) === id) lg.deleteRow(k + 2);
      sh.deleteRow(i + 2);
      audit('Deleted the training checklist for ' + v[i][1]);
      return;
    }
    case 'testAccess': {
      // a manager sets who gets a test
      if (!isMgr) throw new Error('Only managers can change test access');
      const sh = ss.getSheetByName('Tests');
      if (!sh) throw new Error('No Tests tab');
      if (sh.getLastColumn() < TABS.Tests.length) sh.getRange(1, 1, 1, TABS.Tests.length).setValues([TABS.Tests]);
      const v = vals_(sh),
        i = v.findIndex((r) => String(r[0]).trim() === String(p.test || '').trim());
      if (i < 0) throw new Error("That test isn't in the Tests tab");
      const team = vals_(ss.getSheetByName('Users'))
        .filter((r) => String(r[0]).trim())
        .map((r) => String(r[0]).trim());
      const pick = (a) => (Array.isArray(a) ? a : []).map(String).filter((n) => team.indexOf(n) >= 0);
      const who =
        ['Everyone', 'Leads and managers', 'Managers', 'Only people picked'].indexOf(String(p.who)) >= 0
          ? String(p.who)
          : String(v[i][4] || 'Everyone');
      const tests = v.map((r) => String(r[0]).trim()),
        need =
          p.need === '' || (tests.indexOf(String(p.need)) >= 0 && String(p.need) !== tests[i])
            ? String(p.need || '')
            : String(v[i][3] || '');
      const allow = pick(p.allow),
        block = pick(p.block).filter((n) => allow.indexOf(n) < 0);
      sh.getRange(i + 2, 4, 1, 2).setValues([[need, who]]);
      sh.getRange(i + 2, 7, 1, 2).setValues([[allow.join(', '), block.join(', ')]]);
      audit(
        'Test access for ' +
          tests[i] +
          ': ' +
          who +
          (need ? ', after ' + need : '') +
          (allow.length ? ', also ' + allow.join(', ') : '') +
          (block.length ? ', not ' + block.join(', ') : '')
      );
      return;
    }
    case 'pushPrefs': {
      // msg=all|direct|off; schedule, prep, remind, news = 1 or 0
      const sh = tab('Users'),
        v = vals_(sh),
        i = v.findIndex((r) => String(r[6]) === me.id);
      if (i < 0) return;
      const P = Object.assign(pushPrefs_(v[i]), {});
      if (/^(all|direct|off)$/.test(String(p.msg || ''))) P.msg = String(p.msg);
      ['schedule', 'prep', 'remind', 'news', 'active', 'todo'].forEach((k) => {
        if (p[k] === '1' || p[k] === '0') P[k] = p[k] === '1';
      });
      if (p.dnd !== undefined) {
        // Do Not Disturb: "21:00-07:00", or blank for off
        const d = String(p.dnd || '');
        if (d && !/^\d\d:\d\d-\d\d:\d\d$/.test(d)) throw new Error('Pick a start and end time');
        if (d && d.slice(0, 5) === d.slice(6)) throw new Error('The start and end need to be different times');
        P.dndFrom = d ? d.slice(0, 5) : '';
        P.dndTo = d ? d.slice(6) : '';
      }
      sh.getRange(i + 2, 14).setValue(prefsCell_(P));
      if (p.dnd !== undefined && !P.dndFrom) releaseHeld_(ss, me.id); // switched off: send what was held now
      return;
    }
    case 'pinChat': {
      // pin a conversation to the top of your Messages list (up to 10)
      const sh = tab('Users'),
        v = vals_(sh),
        i = v.findIndex((r) => String(r[6]) === me.id);
      if (i < 0) return;
      const id = String(p.id || '');
      if (!/^[\w-]{1,80}$/.test(id)) throw new Error('Which chat?');
      const P = pushPrefs_(v[i]);
      P.pins = P.pins.filter((x) => x !== id);
      if (p.on === '1') {
        if (P.pins.length >= 10) throw new Error('You can pin up to 10 chats');
        P.pins.unshift(id);
      }
      sh.getRange(i + 2, 14).setValue(prefsCell_(P));
      return { pins: P.pins };
    }
    case 'pushTest': {
      SpreadsheetApp.flush();
      return push_(ss, [
        {
          uid: me.id,
          kind: 'test',
          title: 'Notifications are on',
          body: 'This is how team app messages will show up.',
          url: '?go=more:push',
          tag: 'test',
        },
      ]);
    }
    case 'deleteMessage': {
      const sh = tab('Messages'),
        r = findRow_(sh, p.id);
      if (!r) return;
      if (!isMgr) throw new Error('Only managers can delete messages'); // the chat is the shop's record
      const ph = String(sh.getRange(r, 7).getValue() || '');
      if (ph && ph !== 'expired') {
        try {
          DriveApp.getFileById(ph).setTrashed(true);
        } catch (e) {}
      }
      sh.deleteRow(r);
      return;
    }
  }
  throw new Error('Unknown action');
}

/* ============================================================
   Schedule, time clock, chat, tests, files
   ============================================================ */
function ensureShiftIds_(ss) {
  const sh = ss.getSheetByName('Shifts');
  if (!sh) return;
  const props = PROPS_();
  if (props.getProperty('DRAFTS_V') !== '1') {
    // upgrading from before drafts: everything already on the schedule counts as published
    if (String(sh.getRange(1, 8).getValue()) !== TABS.Shifts[7]) {
      sh.getRange(1, 8, 1, 2).setValues([TABS.Shifts.slice(7)]);
      head_(sh, 9);
    }
    const tz = ss.getSpreadsheetTimeZone(),
      v0 = vals_(sh);
    v0.forEach((r, i) => {
      if (r[0] && r[3] && !r[7]) sh.getRange(i + 2, 8, 1, 2).setValues([[pubJson_(shiftObj_(r, tz)), false]]);
    });
    props.setProperty('DRAFTS_V', '1');
    dirty_('Shifts');
  }
  const v = rv_(ss, 'Shifts');
  if (v.some((r) => r[0] && r[3] && !r[6])) {
    // rows typed straight into the sheet need an ID
    vals_(sh).forEach((r, i) => {
      if (r[0] && r[3] && !r[6]) sh.getRange(i + 2, 7).setValue(newId_(10));
    });
    dirty_('Shifts');
  }
}
function atLocal_(ymd, hm, tz) {
  return Utilities.parseDate(ymd + ' ' + hm, tz, 'yyyy-MM-dd HH:mm');
}
/** The shift this clock-in belongs to: same person, same day, starting within 3 hours (or already running). */
function matchShift_(ss, name, when, tz) {
  const d = Utilities.formatDate(when, tz, 'yyyy-MM-dd'),
    t = when.getTime();
  let best = '',
    gap = Infinity;
  vals_(ss.getSheetByName('Shifts')).forEach((r) => {
    const x = pubObj_(r, tz);
    if (!x || x.name !== name || x.date !== d || !x.id) return;
    const s = atLocal_(d, x.start || '00:00', tz).getTime(),
      e = atLocal_(d, x.end || '23:59', tz).getTime();
    const g = t >= s && t <= e ? 0 : Math.abs(t - s);
    if (g < gap && g <= 3 * 36e5) {
      gap = g;
      best = x.id;
    }
  });
  return best;
}
/** "at the shop" / "away (1.2 km)" / "no location" – a flag for managers, never a block. */
function place_(ss, lat, lng) {
  const m = setting_(ss, 'Shop location (lat, lng)').match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (!m) return lat !== undefined && lat !== '' ? 'location shared' : '';
  if (lat === undefined || lat === '' || isNaN(Number(lat))) return 'no location';
  const R = 6371000,
    rad = (x) => (x * Math.PI) / 180,
    a1 = rad(Number(m[1])),
    a2 = rad(Number(lat)),
    dl = rad(Number(lng) - Number(m[2])),
    da = a2 - a1;
  const dist =
    2 * R * Math.asin(Math.sqrt(Math.sin(da / 2) ** 2 + Math.cos(a1) * Math.cos(a2) * Math.sin(dl / 2) ** 2));
  const max = Number(setting_(ss, 'Clock-in distance (meters)')) || 200;
  return dist <= max
    ? 'at the shop'
    : 'away (' + (dist < 1000 ? Math.round(dist) + ' m' : (dist / 1000).toFixed(1) + ' km') + ')';
}

const tierOk_ = (me, w) =>
  /^manager/i.test(w) ? me.role === 'Manager' : /lead/i.test(w) ? me.role === 'Lead' || me.role === 'Manager' : true;
/** Channels this person can see, with unread counts and the last message. DMs are 'dm-<id>-<id>'. */
function channels_(ss, me, users) {
  const byId = {};
  users.forEach((r) => {
    byId[String(r[6])] = String(r[0]);
  });
  const reads = {};
  rv_(ss, 'Chat reads').forEach((r) => {
    if (String(r[0]) === me.id) reads[String(r[1])] = toMs_(r[2]);
  });
  const msgs = rv_(ss, 'Messages', 3000);
  const list = rv_(ss, 'Channels')
    .filter((r) => r[0] && r[1])
    .map((r) => ({
      id: String(r[0]),
      name: String(r[1]),
      kind: String(r[2] || 'channel'),
      members: String(r[3] || '')
        .split(',')
        .filter(Boolean),
      who: String(r[4] || 'Everyone'),
    }))
    .filter((c) => (c.kind === 'channel' ? tierOk_(me, c.who) : me.role !== 'Shop' && c.members.indexOf(me.id) >= 0));
  // DMs exist as soon as there is a message (never on the shop iPad)
  const dms = {};
  msgs.forEach((m) => {
    const c = String(m[1]);
    if (me.role !== 'Shop' && /^dm-/.test(c) && c.split('-').indexOf(me.id) > 0) dms[c] = 1;
  });
  Object.keys(dms).forEach((c) => {
    if (!list.some((x) => x.id === c)) {
      const other =
        c
          .split('-')
          .slice(1)
          .find((x) => x !== me.id) || me.id;
      list.push({ id: c, name: byId[other] || 'Former teammate', kind: 'dm', members: c.split('-').slice(1), who: '' });
    }
  });
  return list
    .map((c) => {
      const ms = msgs.filter((m) => String(m[1]) === c.id),
        last = ms[ms.length - 1];
      const seen = reads[c.id] || 0;
      return {
        id: c.id,
        name: c.kind === 'group' && !c.name ? c.members.map((x) => byId[x]).join(', ') : c.name,
        kind: c.kind,
        who: c.who,
        members: c.kind === 'channel' ? [] : c.members.map((x) => byId[x]).filter(Boolean),
        memberIds: c.kind === 'group' ? c.members.filter((x) => byId[x]) : [],
        unread: ms.filter((m) => toMs_(m[4]) > seen && String(m[2]) !== me.id).length,
        last: last
          ? {
              from: String(last[3]),
              text: String(last[5]).slice(0, 80) || (last[6] ? '📷 Photo' : ''),
              at: toIso_(last[4]),
            }
          : null,
      };
    })
    .sort(
      (a, b) =>
        (a.kind === 'channel' ? 0 : 1) - (b.kind === 'channel' ? 0 : 1) ||
        String((b.last || {}).at || '').localeCompare(String((a.last || {}).at || ''))
    );
}
/** Opens a channel (and marks it read), optionally sending a message first. Light: doesn't rebuild the whole app state. */
function chat_(token, channel, text, photo, opt) {
  opt = opt || {};
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token),
    users = rv_(ss, 'Users').filter((r) => String(r[0]).trim());
  channel = String(channel || '');
  let ok = channels_(ss, me, users).some((c) => c.id === channel);
  if (!ok && /^dm-/.test(channel)) {
    // a brand-new DM: both people must be active teammates
    const ids = channel.split('-').slice(1),
      act = users.filter((r) => truthy_(r[3])).map((r) => String(r[6]));
    const shopIds = users.filter(isShop_).map((r) => String(r[6]));
    ok =
      ids.length === 2 &&
      ids.indexOf(me.id) >= 0 &&
      ids.every((x) => act.indexOf(x) >= 0 && shopIds.indexOf(x) < 0) &&
      channel === 'dm-' + ids.slice().sort().join('-');
  }
  if (!ok) throw new Error("You can't see that conversation");
  const sending = (text !== undefined && String(text).trim()) || photo;
  const replyTo =
    sending &&
    opt.replyTo &&
    rv_(ss, 'Messages', 3000).some((m) => String(m[0]) === String(opt.replyTo) && String(m[1]) === channel)
      ? String(opt.replyTo)
      : '';
  const pid = photo ? savePhoto_(photo, channel) : ''; // Drive upload happens before the lock, so it never holds anyone else up
  const lock = LOCK_();
  lock.waitLock(15000);
  try {
    if (sending) {
      if (pid || replyTo) buildTab_(ss, 'Messages'); // adds the newer columns to older sheets
      const sh = ss.getSheetByName('Messages'),
        row = [newId_(12), channel, me.id, me.name, new Date(), clean_(text || '', 2000)];
      if (pid || replyTo) row.push(pid);
      if (replyTo) row.push(replyTo);
      sh.appendRow(row);
    }
    if (opt.ack) {
      // the one reaction: "read" – toggles
      buildTab_(ss, 'Messages');
      const sh = ss.getSheetByName('Messages'),
        v = tail_(sh, 3000),
        i = v.findIndex((m) => String(m[0]) === String(opt.ack) && String(m[1]) === channel);
      if (i >= 0 && String(v[i][2]) !== me.id) {
        const row = sh.getLastRow() - v.length + 1 + i,
          cur = String(v[i][8] || '')
            .split(',')
            .filter(Boolean),
          at = cur.indexOf(me.id);
        if (at >= 0) cur.splice(at, 1);
        else cur.push(me.id);
        sh.getRange(row, 9).setValue(cur.join(','));
      }
    }
    const rs = ss.getSheetByName('Chat reads'),
      rv = vals_(rs),
      i = rv.findIndex((r) => String(r[0]) === me.id && String(r[1]) === channel);
    if (i >= 0) rs.getRange(i + 2, 3).setValue(new Date());
    else rs.appendRow([me.id, channel, new Date()]);
    dirty_(['Chat reads', 'Messages']);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  if (sending) {
    try {
      pushChat_(ss, me, users, channel, String(text || '').trim(), !!pid);
    } catch (e) {}
  }
  const byId = {};
  users.forEach((r) => {
    byId[String(r[6])] = String(r[0]);
  });
  const all = rv_(ss, 'Messages', 3000).filter((m) => String(m[1]) === channel);
  let from = Math.max(0, all.length - 150);
  if (opt.find) {
    const f = all.findIndex((m) => String(m[0]) === String(opt.find));
    if (f >= 0 && f < from) from = Math.max(0, f - 20, all.length - 400);
  }
  const snip = (m) => ({
    id: String(m[0]),
    from: String(m[3]),
    text: String(m[5]).slice(0, 90),
    photo: m[6] && m[6] !== 'expired' ? 1 : 0,
  });
  const msgs = all.slice(from).map((m) => {
    const ph = String(m[6] || ''),
      rt = String(m[7] || ''),
      acks = String(m[8] || '')
        .split(',')
        .filter((x) => byId[x]);
    const orig = rt ? all.find((x) => String(x[0]) === rt) : null;
    return {
      id: String(m[0]),
      fromId: String(m[2]),
      from: String(m[3]),
      at: toIso_(m[4]),
      text: String(m[5]),
      photo: ph && ph !== 'expired' ? 1 : 0,
      expired: ph === 'expired' ? 1 : 0,
      reply: rt ? (orig ? snip(orig) : { id: rt, from: '', text: 'Older message', photo: 0 }) : null,
      acks: acks.map((x) => byId[x]),
      ackMine: acks.indexOf(me.id) >= 0 ? 1 : 0,
    };
  });
  const active = {};
  users
    .filter((r) => truthy_(r[3]))
    .forEach((r) => {
      active[String(r[6])] = 1;
    });
  const seen = rv_(ss, 'Chat reads')
    .filter((r) => String(r[1]) === channel && String(r[0]) !== me.id && active[String(r[0])])
    .map((r) => ({ name: byId[String(r[0])], at: toIso_(r[2]) }));
  return {
    ok: true,
    channel,
    me: me.id,
    messages: msgs,
    seen,
    more: from > 0 ? 1 : 0,
    channels: channels_(ss, me, users),
    active: activeMap_(ss, users, me),
  };
}
/** Search the recent messages (last 3,000) in every conversation this person can see. */
function chatSearch_(token, q) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token),
    users = rv_(ss, 'Users').filter((r) => String(r[0]).trim());
  q = String(q || '')
    .trim()
    .toLowerCase();
  if (q.length < 2) return { ok: true, results: [] };
  const ch = {};
  channels_(ss, me, users).forEach((c) => {
    ch[c.id] = c;
  });
  const res = rv_(ss, 'Messages', 3000)
    .filter(
      (m) =>
        ch[String(m[1])] && (String(m[5]).toLowerCase().indexOf(q) >= 0 || String(m[3]).toLowerCase().indexOf(q) === 0)
    )
    .slice(-60)
    .reverse()
    .map((m) => {
      const c = ch[String(m[1])];
      return {
        id: String(m[0]),
        channel: c.id,
        name: c.name,
        kind: c.kind,
        from: String(m[3]),
        at: toIso_(m[4]),
        text: String(m[5]).slice(0, 160) || (m[6] ? '📷 Photo' : ''),
      };
    });
  return { ok: true, results: res };
}

/* ----- chat photos: one per message, kept in a private Drive folder, deleted after the set number of days ----- */
function photoFolder_() {
  const pr = PROPS_(),
    id = pr.getProperty('PHOTO_FOLDER');
  if (id) {
    try {
      const f = DriveApp.getFolderById(id);
      if (!f.isTrashed()) return f;
    } catch (e) {}
  }
  const shopDir = typeof shopRoot_ === 'function' ? shopRoot_(SpreadsheetApp.getActive(), false) : null; // the shop's own folder, when it has one
  const f = shopDir ? shopDir.createFolder('Chat photos') : DriveApp.createFolder('Team app photos');
  f.setDescription(
    'Photos sent in the team app. Deleted automatically (Settings › Delete chat photos after).'
  );
  pr.setProperty('PHOTO_FOLDER', f.getId());
  return f;
}
function savePhoto_(dataUrl, channel) {
  const m = String(dataUrl).match(/^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error("That photo couldn't be read – try another");
  const bytes = Utilities.base64Decode(m[3]);
  if (bytes.length > 5 * 1024 * 1024) throw new Error('That photo is too big');
  const name =
    'chat ' +
    channel +
    ' ' +
    Utilities.formatDate(new Date(), SpreadsheetApp.getActive().getSpreadsheetTimeZone(), 'yyyy-MM-dd HHmmss') +
    '.' +
    (m[2] === 'jpeg' ? 'jpg' : m[2]);
  return photoFolder_()
    .createFile(Utilities.newBlob(bytes, m[1], name))
    .getId();
}
/** A message's photo, only for people who can see that conversation. */
function photo_(token, id) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token),
    users = rv_(ss, 'Users').filter((r) => String(r[0]).trim());
  const m = rv_(ss, 'Messages', 3000).find((x) => String(x[0]) === String(id));
  if (!m) throw new Error('That message is gone');
  if (!channels_(ss, me, users).some((c) => c.id === String(m[1]))) throw new Error("You can't see that conversation");
  const ph = String(m[6] || '');
  if (!ph || ph === 'expired') throw new Error('That photo has expired');
  const b = DriveApp.getFileById(ph).getBlob();
  return { ok: true, id: String(id), mime: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
}
/** Once a day (from the reminder check): delete photos older than the setting and mark their messages. */
function cleanPhotos_(ss) {
  const tz = ss.getSpreadsheetTimeZone(),
    today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    pr = PROPS_();
  if (pr.getProperty('PHOTO_CLEANED') === today) return;
  pr.setProperty('PHOTO_CLEANED', today);
  const days = Number(setting_(ss, 'Delete chat photos after (days)')) || 60,
    cut = Date.now() - days * 864e5;
  const sh = ss.getSheetByName('Messages');
  if (!sh || sh.getLastColumn() < 7) return;
  const v = vals_(sh);
  let n = 0;
  v.forEach((r, i) => {
    const ph = String(r[6] || '');
    if (ph && ph !== 'expired' && toMs_(r[4]) && toMs_(r[4]) < cut) {
      try {
        DriveApp.getFileById(ph).setTrashed(true);
      } catch (e) {}
      sh.getRange(i + 2, 7).setValue('expired');
      n++;
    }
  });
  try {
    const it = photoFolder_().getFiles();
    while (it.hasNext()) {
      const f = it.next();
      if (f.getDateCreated().getTime() < cut) f.setTrashed(true);
    }
  } catch (e) {} // strays from unsent messages
  if (n) dirty_('Messages');
}

/** Trainee checklists in progress (with what's checked off), and the last few filed ones. */
function training_(ss, tz, fresh) {
  ['Training items', 'Trainees', 'Training log'].forEach((n) => {
    if (!ss.getSheetByName(n)) buildTab_(ss, n);
  });
  const rv = (n) => (fresh ? vals_(ss.getSheetByName(n)) : rv_(ss, n)); // fresh: read the sheet itself (filing right after a change)
  const items = rv('Training items')
    .filter((r) => String(r[1]).trim())
    .map((r, i) => ({
      section: String(r[0] || '').trim() || 'Skills',
      skill: String(r[1]).trim(),
      standard: String(r[2] || ''),
      order: Number(r[3]) || i + 1,
    }))
    .sort((a, b) => a.order - b.order);
  const all = rv('Trainees')
    .filter((r) => r[0] && String(r[1]).trim())
    .map((r) => ({
      id: String(r[0]),
      name: String(r[1]).trim(),
      trainer: String(r[2] || ''),
      started: ymd_(r[3], tz),
      status: String(r[4] || 'In training'),
      score: String(r[5] === '' || r[5] == null ? '' : r[5]),
      watch: String(r[6] || ''),
      filed: String(r[7] || ''),
      filedAt: toIso_(r[8]),
      filedBy: String(r[9] || ''),
      done: {},
    }));
  rv('Training log').forEach((r) => {
    const t = all.find((x) => x.id === String(r[0]));
    if (t && !t.filed && String(r[1]).trim())
      t.done[String(r[1]).trim()] = { by: String(r[2] || ''), at: toIso_(r[3]), note: String(r[4] || '') };
  });
  const L1 = level1Results_(ss);
  all.forEach((t) => {
    if (!t.filed) {
      const r = level1For_(L1, t.name);
      if (r) t.test = r;
    }
  });
  return {
    items,
    active: all.filter((t) => !t.filed),
    filed: all
      .filter((t) => t.filed)
      .slice(-12)
      .reverse(),
    folder: !!setting_(ss, 'Training records folder'),
  };
}
/** Level I test results by person, from the test results sheet (the Tests row with ?level=1, or named "Level I"). Cached 2 minutes. */
function level1Results_(ss) {
  const c = CACHE_(),
    hit = c.get('L1RES');
  if (hit) {
    try {
      return JSON.parse(hit);
    } catch (_) {}
  }
  const out = {},
    norm = (n) =>
      String(n || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
  try {
    const id = driveId_(setting_(ss, 'Test results sheet')),
      rows = vals_(ss.getSheetByName('Tests')).filter((r) => String(r[0]).trim());
    const t =
      rows.find((r) => /[?&]level=1\b/.test(String(r[1]))) || rows.find((r) => /level\s*(i|1)\b/i.test(String(r[0])));
    const all = id && t ? resultsRows_(ss, String(t[2] || '').trim() || String(t[0]).trim()) : null;
    if (all)
      all.forEach((x) => {
        if (String(x[0]) === 'Submitted' || !String(x[1]).trim()) return; // header rows (including later ones after a question update)
        const k = norm(x[1]),
          res = String(x[4] || '').trim(),
          pass = /^pass$/i.test(res),
          wait = !res || /scor/i.test(String(x[2])) || /needs scoring/i.test(res);
        const cur = out[k],
          at = toIso_(x[0]) || '',
          score = String(x[2] == null ? '' : x[2]),
          outOf = String(x[3] == null ? '' : x[3]),
          tries = (cur ? cur.tries : 0) + 1;
        if (cur && cur.s === 'pass') {
          cur.tries = tries;
          return;
        } // a pass sticks; later tries just count
        out[k] = pass
          ? { s: 'pass', at, score, outOf, tries }
          : { s: wait ? 'wait' : 'fail', at, score: wait ? '' : score, outOf: wait ? '' : outOf, tries };
      });
  } catch (e) {
    console.log('Level I results: ' + e.message);
  }
  try {
    c.put('L1RES', JSON.stringify(out), 120);
  } catch (_) {}
  return out;
}
/** A trainee's result: same full name, or the same first name when only one person in the results has it. */
function level1For_(L1, name) {
  const k = String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  if (!k) return null;
  if (L1[k]) return L1[k];
  const f = k.split(' ')[0],
    hits = Object.keys(L1).filter((n) => n.split(' ')[0] === f && (n.indexOf(' ') < 0 || k.indexOf(' ') < 0));
  return hits.length === 1 ? L1[hits[0]] : null;
}
/** A finished checklist as a Google Doc in Settings › Training records folder. */
function trainDoc_(ss, id, me, tz) {
  const url = setting_(ss, 'Training records folder'),
    fid =
      (String(url).match(/folders\/([\w-]{20,})/) || [])[1] ||
      driveId_(url) ||
      (typeof shopFolder_ === 'function' ? shopFolder_(ss, 'Training records folder', 'Training records') : '');
  if (!fid) throw new Error('Add a Drive folder in Settings › Training records folder first');
  const T = training_(ss, tz, true),
    t = T.active.find((x) => x.id === id);
  if (!t) throw new Error('That checklist is already filed or gone');
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    when = (iso) => (iso ? Utilities.formatDate(new Date(iso), tz, 'M/d/yyyy') : '');
  const doc = DocumentApp.create(t.name + ' – Level I Training Checklist – ' + today),
    b = doc.getBody(),
    H = DocumentApp.ParagraphHeading;
  // setText() on a paragraph returns nothing, so set the heading on the paragraph itself (chaining it crashed filing)
  const top = b.getParagraphs()[0];
  top.setText('Level I skill checklist');
  top.setHeading(H.HEADING1);
  b.appendParagraph(
    'Trainee: ' +
      t.name +
      '   ·   Primary trainer: ' +
      (t.trainer || '—') +
      '   ·   Start date: ' +
      (t.started ? longDay_(t.started) : '—')
  );
  const sections = [...new Set(T.items.map((x) => x.section))],
    known = new Set(T.items.map((x) => x.skill)),
    extra = Object.keys(t.done).filter((k) => !known.has(k));
  const table = (title, list) => {
    b.appendParagraph(title).setHeading(H.HEADING2);
    const rows = [['Skill', 'Standard', 'Checked off by', 'Date', 'Notes']].concat(
      list.map((it) => {
        const d = t.done[it.skill];
        return [it.skill, it.standard, d && d.by, d && when(d.at), d && d.note].map((v) => String(v == null || v === false ? '' : v)); // table cells must be text
      })
    );
    const tb = b.appendTable(rows);
    tb.getRow(0).editAsText().setBold(true);
  };
  sections.forEach((sec) =>
    table(
      sec,
      T.items.filter((x) => x.section === sec)
    )
  );
  if (extra.length)
    table(
      'Other',
      extra.map((k) => ({ skill: k, standard: '' }))
    );
  const doneN = T.items.filter((x) => t.done[x.skill]).length;
  b.appendParagraph('Level I sign-off').setHeading(H.HEADING2);
  b.appendParagraph('Skills checked off: ' + doneN + ' of ' + T.items.length);
  const tr = t.test,
    auto = tr && tr.s !== 'wait' && tr.score !== '';
  b.appendParagraph(
    'Level I test score: ' +
      (t.score !== '' ? t.score + ' / 15' : auto ? tr.score + ' / ' + (tr.outOf || 15) : '____ / 15') +
      ' (12 to pass)' +
      (auto && t.score === ''
        ? ' – ' +
          (tr.s === 'pass' ? 'passed' : 'not passed yet') +
          (tr.at ? ' on ' + when(tr.at) : '') +
          (tr.tries > 1 ? ', ' + tr.tries + ' tries' : '') +
          ', from the online test'
        : '')
  );
  b.appendParagraph(
    "Trainer: I've worked with this barista and I'm comfortable with them on regular shifts, overlapped at open, close and drawer until Level II."
  );
  b.appendParagraph('Anything to keep an eye on: ' + (t.watch || '—'));
  ['Trainee', 'Trainer', 'Manager'].forEach((w) =>
    b.appendParagraph(w + ' signature: ______________________   Date: ____________')
  );
  b.appendParagraph('Filed from the team app by ' + me.name + ' on ' + longDay_(today) + '.')
    .editAsText()
    .setItalic(true);
  doc.saveAndClose();
  DriveApp.getFileById(doc.getId()).moveTo(DriveApp.getFolderById(fid));
  return doc.getUrl();
}
/** Each test with this person's latest result (from the results sheet) and whether it's unlocked. */
/* The test results live in another spreadsheet (Settings › Test results sheet). Opening it and reading every results tab
   took several seconds on each Training open, Progress load and fast-loading push. Its tabs are now kept in the script
   cache for up to 5 minutes (sooner when a manager grades in the app); results that arrive from the test portal show
   within 5 minutes. */
function resultsBook_(ss, peek) {
  if (peek && driveId_(setting_(ss, 'Test results sheet'))) return true; // only "is one set up?" – no need to open it
  if ('resBook' in MEMO_) return MEMO_.resBook;
  let b = null;
  try {
    const id = driveId_(setting_(ss, 'Test results sheet'));
    if (id) b = SpreadsheetApp.openById(id);
  } catch (_) {}
  return (MEMO_.resBook = b);
}
function resultsRows_(ss, tab) {
  const k = 'RES:' + tab;
  if (k in MEMO_) return MEMO_[k];
  const c = CACHE_(),
    key = 'V' + VERSION + ':' + k + ':' + gen_('Test results') + ':' + Math.floor(Date.now() / 3e5);
  const hit = cacheGet_(c, key);
  if (hit)
    try {
      const v = JSON.parse(hit);
      return (MEMO_[k] = v ? unpack_(v) : null);
    } catch (e) {}
  const book = resultsBook_(ss),
    sh = book && book.getSheetByName(tab),
    v = sh ? vals_(sh) : null;
  MEMO_[k] = v;
  try {
    cachePut_(c, key, JSON.stringify(v ? pack_(v) : null), 600);
  } catch (e) {}
  return v;
}
function tests_(ss, me) {
  const portal = setting_(ss, 'Test portal').replace(/[?#].*$/, '');
  const mine = (n) =>
    String(n || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  const meN = mine(me.name),
    first = meN.split(' ')[0];
  const results = {};
  const isMgr = me.role === 'Manager';
  const rows = vals_(ss.getSheetByName('Tests'))
    .filter((r) => r[0] && testSees_(me, r))
    .sort((a, b) => (Number(a[5]) || 0) - (Number(b[5]) || 0));
  rows.forEach((r) => {
    const tabName = String(r[2] || ''),
      all = tabName ? resultsRows_(ss, tabName) : null;
    if (!all) return;
    const v = all.filter((x) => {
      const n = mine(x[1]);
      return n === meN || (meN.indexOf(' ') < 0 && n.split(' ')[0] === first);
    });
    const passed = v.some((x) => /pass/i.test(String(x[4])) && !/not/i.test(String(x[4])));
    const last = v[v.length - 1];
    results[String(r[0])] = {
      taken: v.length,
      passed,
      last: last
        ? {
            when: toIso_(last[0]) || String(last[0]),
            score: String(last[2] || ''),
            outOf: String(last[3] || ''),
            result: String(last[4] || ''),
          }
        : null,
    };
  });
  return rows.map((r) => {
    const name = String(r[0]),
      link = String(r[1] || '').trim(),
      need = String(r[3] || '').trim(),
      res = results[name] || { taken: 0, passed: false, last: null };
    const url = /^https?:\/\//.test(link)
      ? link
      : link && portal
        ? portal + (link.charAt(0) === '?' ? link : '?' + link)
        : '';
    const t = {
      name,
      url,
      need,
      unlocked: !need || !!(results[need] && results[need].passed) || isMgr || inNames_(r[6], me.name),
      passed: res.passed,
      taken: res.taken,
      last: res.last,
    };
    if (isMgr) Object.assign(t, { who: String(r[4] || 'Everyone'), allow: names_(r[6]), block: names_(r[7]) }); // managers can change who gets each test
    return t;
  });
}
/** For managers: every active person and where they stand on each test (from the results sheet). */
function testTeam_(ss) {
  if (!resultsBook_(ss, true)) return null;
  const norm = (n) =>
    String(n || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  const people = vals_(ss.getSheetByName('Users'))
    .filter((r) => String(r[0]).trim() && truthy_(r[3]) && !isShop_(r))
    .map((r) => ({ name: String(r[0]).trim(), role: role_(r[1]) }));
  const firsts = {};
  people.forEach((u) => {
    const f = norm(u.name).split(' ')[0];
    firsts[f] = (firsts[f] || 0) + 1;
  });
  // A result counts for someone if the full name matches, or a one-word name matches only their first name.
  const whose = (n) => {
    const k = norm(n);
    if (!k) return null;
    const full = people.find((u) => norm(u.name) === k);
    if (full) return full.name;
    if (k.indexOf(' ') < 0 && firsts[k] === 1) {
      const u = people.find((x) => norm(x.name).split(' ')[0] === k);
      return u ? u.name : null;
    }
    return null;
  };
  const tests = vals_(ss.getSheetByName('Tests'))
    .filter((r) => String(r[0]).trim())
    .sort((a, b) => (Number(a[5]) || 0) - (Number(b[5]) || 0))
    .map((r) => ({ name: String(r[0]).trim(), tab: String(r[2] || '').trim() || String(r[0]).trim() }));
  const grid = {},
    unmatched = {};
  tests.forEach((t) => {
    const all = resultsRows_(ss, t.tab);
    if (!all) return;
    all.forEach((x) => {
      if (String(x[0]) === 'Submitted' || !String(x[1]).trim()) return; // header rows (including later ones after a question update)
      const who = whose(x[1]);
      if (!who) {
        unmatched[String(x[1]).trim()] = 1;
        return;
      }
      const res = String(x[4] || '').trim(),
        pass = /^pass$/i.test(res),
        wait = !res || /scor/i.test(String(x[2])) || /needs scoring/i.test(res);
      const g = (grid[who] = grid[who] || {}),
        cur = g[t.name],
        at = toIso_(x[0]) || '';
      let score = String(x[2] == null ? '' : x[2]),
        out = String(x[3] == null ? '' : x[3]);
      if (/^\d+\s*\/\s*\d+$/.test(out.trim()) && !/^\d/.test(score.trim())) [score, out] = out.split('/').map((v) => v.trim()); // written tests: Status "Graded", count "21/25"
      if (pass) {
        const pct = Number(out) > 0 && score.trim() !== '' && Number(score) >= 0 ? Math.floor((Number(score) / Number(out)) * 100) : 0; // best passing score, percent
        if (!cur || cur.s !== 'pass')
          g[t.name] = { s: 'pass', at, score, outOf: out, tries: (cur ? cur.tries : 0) + 1, best: pct };
        else {
          cur.tries++;
          cur.best = Math.max(cur.best || 0, pct);
        }
        return;
      }
      if (cur && cur.s === 'pass') {
        cur.tries++;
        return;
      }
      g[t.name] = {
        s: wait ? 'wait' : 'fail',
        at,
        score: wait ? '' : score,
        outOf: wait ? '' : out,
        tries: (cur ? cur.tries : 0) + 1,
      };
    });
  });
  return {
    tests: tests.map((t) => t.name),
    people: people.map((u) => ({ name: u.name, role: u.role, r: grid[u.name] || {} })),
    unmatched: Object.keys(unmatched).slice(0, 20),
  };
}
/** The training portal's address with a signed 12-hour pass, so the Training tab opens it already signed in. '' when not set up. */
function trainingUrl_(ss, me) {
  if (me.role === 'Shop') return '';
  const portal = setting_(ss, 'Test portal').replace(/[?#].*$/, ''),
    secret = setting_(ss, 'Training service secret');
  if (!portal || !secret) return '';
  const body = b64u_(
    Utilities.newBlob(
      JSON.stringify({ n: me.name, r: me.role, l: space_(ss), e: Math.floor(Date.now() / 1000) + 12 * 3600 })
    ).getBytes()
  );
  return portal + '?embed=1&t=' + encodeURIComponent(body + '.' + chatSign_(secret, body));
}
/** Everyone's level for the name badges (Training.gs works it out from the test results and the Proficiency tab). */
function levels_(ss) {
  try {
    return typeof trLevels_ === 'function' ? trLevels_(ss) : {};
  } catch (e) {
    return {};
  }
}
const names_ = (v) =>
  String(v || '')
    .split(/\s*[,;\n]\s*/)
    .map((x) => x.trim())
    .filter(Boolean);
const inNames_ = (v, n) =>
  names_(v).some(
    (x) =>
      x.toLowerCase() ===
      String(n || '')
        .trim()
        .toLowerCase()
  );
/** Who sees a test: managers always; "Not allowed" hides it; "Also allowed" shows it; otherwise the "Who sees it" tier. */
function testSees_(me, r) {
  if (me.role === 'Manager') return true;
  if (inNames_(r[7], me.name)) return false;
  if (inNames_(r[6], me.name)) return true;
  const w = String(r[4] || 'Everyone');
  return /only/i.test(w) ? false : tierOk_(me, w);
}

function driveId_(url) {
  const m = String(url || '').match(/\/d\/([\w-]{20,})/) || String(url || '').match(/[?&]id=([\w-]{20,})/);
  return m ? m[1] : '';
}
/** A resource as a PDF (Google Docs/Sheets/Slides are converted), only for people whose tier can see it. */
function file_(token, id) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token);
  const row = Number(String(id || '').replace(/^L/, ''));
  if (!(row >= 2)) throw new Error('Unknown file');
  const r = ss.getSheetByName('Links').getRange(row, 1, 1, 4).getValues()[0];
  if (!r[0] || !tierOk_(me, String(r[2] || 'Everyone'))) throw new Error("You don't have access to that");
  const fid = driveId_(r[1]);
  if (!fid) throw new Error("That link isn't a Drive file");
  const f = DriveApp.getFileById(fid),
    mime = f.getMimeType();
  const blob = /^application\/vnd\.google-apps\./.test(mime) ? f.getAs('application/pdf') : f.getBlob();
  const bytes = blob.getBytes();
  if (bytes.length > 20 * 1024 * 1024) throw new Error('That file is too big to open in the app');
  return {
    ok: true,
    name: String(r[0]),
    mime: blob.getContentType(),
    updated: f.getLastUpdated().toISOString(),
    data: Utilities.base64Encode(bytes),
  };
}

/* ============================================================
   Helpers
   ============================================================ */
/** Writes a row into the first row whose first cell is empty (checkbox columns make appendRow jump to the bottom). */
/* ============================================================
   Shift reminders, schedule-change emails and the calendar feed
   ============================================================ */
/** '$16.50' or '16.5' → 16.5. Blank → ''. Rejects nonsense. */
function wage_(v) {
  const t = String(v == null ? '' : v).replace(/[$,\s]/g, '');
  if (!t) return '';
  const n = Number(t);
  if (!(n >= 0 && n < 1000)) throw new Error('Wage should be dollars an hour, like 16.50');
  return Math.round(n * 100) / 100;
}
/* ----- inventory: the shop's Inventory & Reorder sheet, counted in the app by leads and managers ----- */
function invBook_(ss) {
  const id = driveId_(setting_(ss, 'Inventory sheet'));
  if (!id) throw new Error('Add the inventory sheet link in Settings › Inventory sheet');
  return SpreadsheetApp.openById(id);
}
const INV_ACTIVE_COL = 13; // column M: "Active" – No = deactivated (kept in the sheet, hidden from counts and reorder)
const invOff_ = (v) => /^(no|n|false|off|0|inactive)$/i.test(String(v == null ? '' : v).trim());
/** Make sure a tab has its Active column (adds column M the first time an item is added or deactivated). */
function invActiveCol_(sh) {
  if (sh.getMaxColumns() < INV_ACTIVE_COL) sh.insertColumnsAfter(sh.getMaxColumns(), INV_ACTIVE_COL - sh.getMaxColumns());
  const h = sh.getRange(1, INV_ACTIVE_COL);
  if (String(h.getValue()).trim() !== 'Active') h.setValue('Active');
}
/** How many columns to read from a tab: through Active when it's there. */
const invWidth_ = (sh) => Math.min(INV_ACTIVE_COL, Math.max(12, sh.getLastColumn()));
/** Managers: add an item to the end of a tab, or deactivate / reactivate one. */
function invManage_(ss, me, book, tabs, body) {
  const num = (v, label, pos) => {
    const t = String(v == null ? '' : v).replace(/[$,]/g, '').trim();
    if (t === '') return '';
    const n = Number(t);
    if (!(pos ? n > 0 : n >= 0) || n >= 100000) throw new Error(label + ' should be a number');
    return n;
  };
  const lock = LOCK_();
  lock.waitLock(15000);
  try {
    let msg;
    if (body.add) {
      const a = body.add,
        name = String(a.item || '').trim().slice(0, 120),
        t = String(a.tab || '');
      if (!name) throw new Error('Give the item a name');
      const sh = book.getSheetByName(t);
      if (!sh || tabs.indexOf(t) < 0) throw new Error('Pick which tab it goes on');
      const last = sh.getLastRow(),
        rows = last >= 2 ? sh.getRange(2, 1, last - 1, invWidth_(sh)).getValues() : [];
      const dupe = rows.findIndex((r) => String(r[0]).trim().toLowerCase() === name.toLowerCase());
      if (dupe >= 0)
        throw new Error(
          name + ' is already on ' + t + (invOff_(rows[dupe][INV_ACTIVE_COL - 1]) && rows[dupe].length >= INV_ACTIVE_COL ? ' (deactivated) – reactivate it instead' : '')
        );
      const par = num(a.par, 'Par'),
        cs = num(a.caseSize, 'Case size', true),
        cost = num(a.cost, 'Unit cost');
      invActiveCol_(sh);
      // the first empty row after the last item (the Status / Order qty / cost columns are formulas in row 1 and fill in on their own)
      let row = 2;
      rows.forEach((r, i) => {
        if (String(r[0]).trim()) row = i + 3;
      });
      if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 1);
      if (row > 2) sh.getRange(row - 1, 1, 1, INV_ACTIVE_COL).copyTo(sh.getRange(row, 1, 1, INV_ACTIVE_COL), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
      const clip = (v) => String(v || '').trim().slice(0, 80);
      sh.getRange(row, 1, 1, 4).setValues([[name, clip(a.cat), clip(a.vendor), clip(a.unit)]]);
      sh.getRange(row, 6, 1, 2).setValues([[par, cs === '' ? 1 : cs]]);
      sh.getRange(row, 11).setValue(cost);
      sh.getRange(row, INV_ACTIVE_COL).setValue('');
      msg = 'Added inventory item ' + name + ' (' + t + ')';
    } else if (body.active) {
      const a = body.active,
        sh = book.getSheetByName(String(a.tab || '')),
        row = Number(a.row);
      if (!sh || tabs.indexOf(sh.getName()) < 0 || !(row >= 2) || row > sh.getLastRow()) throw new Error('That item moved – pull down to refresh');
      if (String(sh.getRange(row, 1).getValue()).trim() !== String(a.item || '').trim()) throw new Error('That item moved – pull down to refresh');
      invActiveCol_(sh);
      sh.getRange(row, INV_ACTIVE_COL).setValue(a.on ? '' : 'No');
      msg = (a.on ? 'Reactivated' : 'Deactivated') + ' inventory item ' + a.item + ' (' + sh.getName() + ')';
    }
    SpreadsheetApp.flush();
    CACHE_().put('G:INV', String(Date.now()), 21600);
    try {
      ss.getSheetByName('Audit') && ss.getSheetByName('Audit').appendRow([new Date(), me.name, msg]);
    } catch (_) {}
    return { ok: true, msg };
  } finally {
    lock.releaseLock();
  }
}
function inventory_(token, counts, body) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token),
    isMgr = me.role === 'Manager';
  if (me.role !== 'Lead' && me.role !== 'Shop' && !isMgr) throw new Error('Only managers and leads can see inventory');
  const tz = ss.getSpreadsheetTimeZone(),
    book = invBook_(ss),
    tabs = splitList_(setting_(ss, 'Inventory tabs'));
  if (body && (body.add || body.active)) {
    if (!isMgr) throw new Error('Only managers can add or deactivate inventory items');
    return invManage_(ss, me, book, tabs, body);
  }
  const cache = CACHE_(),
    ck = 'INV:' + (isMgr ? 'm' : 'l') + ':' + (cache.get('G:INV') || '0');
  if (counts && counts.length) {
    // save counts: [{tab, row, item, onHand, par?, caseSize?}]
    const lock = LOCK_();
    lock.waitLock(15000);
    try {
      const today = atLocal_(Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), '00:00', tz);
      counts.slice(0, 200).forEach((c) => {
        const sh = book.getSheetByName(String(c.tab));
        if (!sh || tabs.indexOf(sh.getName()) < 0) return;
        const row = Number(c.row);
        if (!(row >= 2) || row > sh.getLastRow()) return;
        if (String(sh.getRange(row, 1).getValue()).trim() !== String(c.item).trim()) return; // the sheet changed under us; skip, the reload fixes it
        // a par / case / cost edit from a 5.32+ phone leaves onHand out, so it doesn't touch the count or its date
        if (c.onHand !== undefined) {
          const n = String(c.onHand == null ? '' : c.onHand).trim();
          if (n !== '' && !(Number(n) >= 0 && Number(n) < 100000)) return;
          sh.getRange(row, 5).setValue(n === '' ? '' : Number(n));
          sh.getRange(row, 8).setValue(n === '' ? '' : today);
        }
        if (isMgr && c.cost !== undefined) {
          const v = String(c.cost).replace(/[$,\s]/g, '');
          const k = sh.getRange(row, 11);
          if ((v === '' || (Number(v) >= 0 && Number(v) < 100000)) && !k.getFormula()) k.setValue(v === '' ? '' : Number(v));
        }
        if (isMgr && c.par !== undefined) {
          const v = String(c.par).trim();
          if (v === '' || Number(v) >= 0) sh.getRange(row, 6).setValue(v === '' ? '' : Number(v));
        }
        if (isMgr && c.caseSize !== undefined) {
          const v = String(c.caseSize).trim();
          if (v === '' || Number(v) > 0) sh.getRange(row, 7).setValue(v === '' ? '' : Number(v));
        }
      });
      SpreadsheetApp.flush();
      cache.put('G:INV', String(Date.now()), 21600);
    } finally {
      lock.releaseLock();
    }
    return { ok: true, saved: counts.length };
  }
  const hit = cache.get(ck);
  if (hit) {
    try {
      return JSON.parse(hit);
    } catch (e) {}
  }
  const items = [];
  tabs.forEach((t) => {
    const sh = book.getSheetByName(t);
    if (!sh || sh.getLastRow() < 2) return;
    const w = invWidth_(sh);
    sh.getRange(2, 1, sh.getLastRow() - 1, w)
      .getValues()
      .forEach((r, i) => {
        if (!String(r[0]).trim()) return;
        const off = w >= INV_ACTIVE_COL && invOff_(r[INV_ACTIVE_COL - 1]);
        if (off && !isMgr) return; // leads and the shop iPad never see deactivated items
        items.push({
          active: !off,
          tab: t,
          row: i + 2,
          item: String(r[0]).trim(),
          cat: String(r[1] || ''),
          vendor: String(r[2] || ''),
          unit: String(r[3] || ''),
          onHand: r[4] === '' ? '' : Number(r[4]),
          par: r[5] === '' ? '' : Number(r[5]),
          caseSize: r[6] === '' ? '' : Number(r[6]),
          counted: r[7] instanceof Date ? Utilities.formatDate(r[7], tz, 'yyyy-MM-dd') : String(r[7] || ''),
          cost: Number(r[10]) || 0,
        });
      });
  });
  // Leads and the shop iPad just count: no sheet link, costs or vendors (managers get everything)
  if (!isMgr)
    items.forEach((x) => {
      delete x.cost;
      delete x.vendor;
    });
  const out = { ok: true, tabs, items, url: isMgr ? setting_(ss, 'Inventory sheet') : '', canEditPar: isMgr, canManage: isMgr };
  try {
    const t = JSON.stringify(out);
    if (t.length < 95000) cache.put(ck, t, 60);
  } catch (e) {}
  return out;
}

/* ----- recipes: the in-app recipe book (Recipes tab) and, for managers, costs from the COGS calculators ----- */
const lines_ = (v) =>
  String(v || '')
    .split(/\r?\n/)
    .map((x) => x.replace(/^\s*(?:[-•*·]|\d+[.)])\s+/, '').trim()) // bullets or numbers typed by hand are dropped; the app numbers steps itself
    .filter(Boolean);
function recipes_(ss, isMgr, isLead) {
  if (!ss.getSheetByName('Recipes')) return [];
  const can = (w) => (/^manager/i.test(w) ? isMgr : /lead/i.test(w) ? isLead : true);
  return rv_(ss, 'Recipes')
    .map((r, i) => ({ r, row: i + 2 }))
    .filter(
      ({ r }) => String(r[0]).trim() && (isMgr || r[10] === '' || truthy_(r[10])) && can(String(r[11] || 'Everyone'))
    )
    .map(({ r, row }) => {
      const o = {
        id: 'R' + row,
        name: String(r[0]).trim(),
        type: /^prep/i.test(String(r[1]).trim()) ? 'Prep' : 'Drink',
        cat: String(r[2] || '').trim(),
        size: String(r[3] || '').trim(),
        serve: String(r[4] || '').trim(),
        keeps: String(r[5] || '').trim(),
        ing: lines_(r[6]),
        steps: lines_(r[7]),
        notes: String(r[8] || '').trim(),
        order: Number(r[9]) || 0,
      };
      if (isMgr) {
        o.row = row;
        o.cogs = String(r[12] || '').trim();
        o.tier = /^manager/i.test(String(r[11]))
          ? 'Managers'
          : /lead/i.test(String(r[11]))
            ? 'Leads and managers'
            : 'Everyone';
        o.hidden = !(r[10] === '' || truthy_(r[10])); // hidden from the team; managers still see it, marked
      }
      return o;
    })
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}
/** Managers only: the Menu Summary and prep Summary rows of the COGS calculators, matched to recipes in the app. Cached 10 minutes. */
function recipeCosts_(token) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token);
  if (me.role !== 'Manager') throw new Error('Only managers see recipe costs');
  const cache = CACHE_(),
    ck = 'RCOST:' + gen_('Settings'),
    hit = cache.get(ck);
  if (hit)
    try {
      return JSON.parse(hit);
    } catch (e) {}
  const num = (v) => (typeof v === 'number' ? v : Number(String(v).replace(/[$,%\s]/g, '')));
  const table = (label, tab, cols) => {
    const id = driveId_(setting_(ss, label));
    if (!id) return { rows: [], err: '' };
    try {
      const sh = SpreadsheetApp.openById(id).getSheetByName(tab);
      if (!sh) return { rows: [], err: 'No "' + tab + '" tab in the ' + label };
      const v = sh.getRange(1, 1, sh.getLastRow(), cols).getValues(),
        h = v.findIndex((r) => /^(category|recipe)$/i.test(String(r[0]).trim())); // the header row (the title rows above it are skipped)
      return { rows: v.slice(h + 1).filter((r) => String(r[0]).trim() && String(r[1]).trim()), err: '' };
    } catch (e) {
      return { rows: [], err: "Can't open the " + label + ': ' + e.message };
    }
  };
  const m = table('Menu COGS sheet', 'Menu Summary', 6),
    p = table('Prep COGS sheet', 'Summary', 4);
  const ok = (x) => isFinite(x) && x !== '';
  const out = {
    ok: true,
    menu: m.rows.map((r) => ({
      cat: String(r[0]).trim(),
      item: String(r[1]).trim(),
      price: ok(num(r[2])) ? num(r[2]) : null,
      cost: ok(num(r[3])) ? num(r[3]) : null,
      pct: ok(num(r[4])) ? (typeof r[4] === 'number' ? r[4] * 100 : num(r[4])) : null,
      status: /^#/.test(String(r[5])) ? '' : String(r[5] || '').trim(),
    })),
    prep: p.rows
      .filter((r) => !/^(category|recipe)$/i.test(String(r[0]).trim()))
      .map((r) => ({
        item: String(r[0]).trim(),
        batch: ok(num(r[1])) ? num(r[1]) : null,
        yieldOz: ok(num(r[2])) ? num(r[2]) : null,
        perOz: ok(num(r[3])) ? num(r[3]) : null,
      })),
    errs: [m.err, p.err].filter(Boolean),
  };
  // the Prep Summary's first column header is "Recipe", so its header row is found the same way; the Menu Summary's is "Category"
  out.prep = out.prep.filter((x) => x.item && x.batch !== null);
  try {
    const t = JSON.stringify(out);
    if (t.length < 95000) cache.put(ck, t, 600);
  } catch (e) {}
  return out;
}

/** The version of a shift the team sees (set when it's published), or null for a draft. */
function pubObj_(r, tz) {
  const t = String(r[7] || '');
  if (!t) return null;
  try {
    const o = JSON.parse(t);
    return {
      id: String(r[6] || ''),
      date: o.d,
      start: o.s,
      end: o.e,
      name: o.n,
      position: o.p || '',
      notes: o.o || '',
    };
  } catch (e) {
    return null;
  }
}
function pubJson_(c) {
  return JSON.stringify({ d: c.date, s: c.start, e: c.end, n: c.name, p: c.position || '', o: c.notes || '' });
}
function samePub_(a, b) {
  return (
    a.date === b.date &&
    a.start === b.start &&
    a.end === b.end &&
    a.name === b.name &&
    (a.position || '') === (b.position || '') &&
    (a.notes || '') === (b.notes || '')
  );
}
/* ----- which shift checklist a shift is held to ----- */
const hmMin_ = (t) => {
  const m = String(t || '').match(/(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
};
const CLOSER_TASK_ = "Flag anything the closers didn't finish";
/** Opening / Mid / Closing list names from Settings › Checklist lists (matched by their first letters). */
function shiftListNames_(ss) {
  const lists = splitList_(setting_(ss, 'Checklist lists')),
    by = (stem) => lists.find((l) => l.trim().toLowerCase().slice(0, 3) === stem) || '';
  return { open: by('ope'), mid: by('mid'), close: by('clo'), by };
}
/**
 * A function: shift → the checklists that shift is held to.
 * 1. The shift preset it matches (Open 05:30–12:30 → Opening, Mid → Mid, Close / Close Help → Closing), allowing 90 minutes of drift.
 * 2. Otherwise its place in that day: earliest start → Opening, latest finish → Closing (both for an open-to-close shift), else Mid.
 * Admin, meeting and training shifts aren't held to a checklist.
 */
function shiftClassifier_(ss, tz) {
  const L = shiftListNames_(ss),
    skip = (x) => /admin|meeting|training/i.test(String(x.position || ''));
  const presets = presets_(ss, tz)
    .map((p) => ({ list: L.by(p.name.trim().toLowerCase().slice(0, 3)), s: hmMin_(p.start), e: hmMin_(p.end) }))
    .filter((p) => p.list);
  const days = {};
  rv_(ss, 'Shifts').forEach((r) => {
    const x = pubObj_(r, tz);
    if (!x || !x.name || !x.date || truthy_(r[8]) || skip(x)) return;
    const d = days[x.date] || (days[x.date] = { min: 1e9, max: -1 });
    d.min = Math.min(d.min, hmMin_(x.start));
    d.max = Math.max(d.max, hmMin_(x.end));
  });
  return (x) => {
    if (!x || skip(x)) return [];
    const s = hmMin_(x.start),
      e = hmMin_(x.end);
    let best = null,
      gap = Infinity,
      tie = false;
    presets.forEach((p) => {
      const g = Math.abs(p.s - s) + Math.abs(p.e - e);
      if (g < gap) {
        gap = g;
        best = p;
        tie = false;
      } else if (g === gap && best && p.list !== best.list) tie = true;
    });
    // Whoever starts first that day opens and whoever leaves last closes, whatever the shift's times look like
    // (a 6:30–2:00 Sunday open sits closer to the Mid preset, but it's still the open).
    const d = days[x.date],
      out = [];
    if (d && L.open && s <= d.min + 30) out.push(L.open);
    if (d && L.close && e >= d.max - 30) out.push(L.close);
    if (out.length) return out;
    if (best && !tie && gap <= 90) return [best.list];
    return L.mid ? [L.mid] : [];
  };
}
/** The last night with a closing shift before today: who closed (scheduled, plus anyone who ticked Closing tasks) and what was left unticked. */
function prevClose_(ss, tz, today, classify, tasks, log) {
  const L = shiftListNames_(ss);
  if (!L.close) return null;
  const shifts = rv_(ss, 'Shifts')
    .filter((r) => !truthy_(r[8]))
    .map((r) => pubObj_(r, tz))
    .filter((x) => x && x.name && x.date < today && x.date >= addDays_(today, -7) && classify(x).indexOf(L.close) >= 0);
  const date = shifts.reduce((m, x) => (x.date > m ? x.date : m), '');
  if (!date) return null;
  const did = log.filter((x) => x.date === date && x.list === L.close);
  const closers = [...new Set(shifts.filter((x) => x.date === date).map((x) => x.name).concat(did.map((x) => x.by)))].filter(
    (n) => n && n !== 'Shop'
  );
  const dow = weekday_(date),
    left = tasks
      .filter((t) => t.list === L.close && (!t.days || t.days.indexOf(dow) >= 0))
      .sort((a, b) => a.order - b.order)
      .map((t) => t.task)
      .filter((t) => !did.some((x) => x.task === t));
  return { date, closers, left, list: L.close };
}
/**
 * An opener answers "anything the closers didn't finish?": ticks the task off and, unless there was nothing,
 * posts it to a message group with last night's closers, the leads, the managers and the opener (made once, reused for the same people).
 */
function closerFollowup_(ss, me, p, tab, who, tz, today) {
  const task = String(setting_(ss, 'Closer follow-up task') || CLOSER_TASK_).trim(),
    row = vals_(tab('Checklists')).find(
      (r) => String(r[1]).trim() === task && truthy_(r[3]) && (!dayset_(r[5]) || dayset_(r[5]).indexOf(weekday_(today)) >= 0)
    );
  if (!row) throw new Error('That task changed – pull down to refresh');
  const list = String(row[0]).trim(),
    text = clean_(p.text, 1500),
    nothing = !!p.nothing && !text;
  if (!nothing && !text) throw new Error("Say what wasn't finished, or tap Nothing to flag");
  // the app sends the same note again when it got no answer: cid makes sure it's posted once
  const cid = clean_(p.cid, 40).replace(/[^\w-]/g, ''),
    once = cid ? 'cfu_' + cid : '';
  const lsh = tab('Checklist log'),
    lv = tail_(lsh, 800);
  if (!lv.some((r) => ymd_(r[0], tz) === today && String(r[1]) === list && String(r[2]) === task))
    lsh.appendRow([today, list, task, who, new Date()]);
  if (nothing) return { ok: true, sent: [] };
  if (once) {
    if (CACHE_().get(once)) return { ok: true, again: true };
    CACHE_().put(once, '1', 21600);
  }
  // posted once the save lock is released: other people's saves don't wait for the chat service
  AFTER_.push(() => {
    try {
      closerSend_(ss, me, who, text, tz, today);
    } catch (e) {
      if (once) CACHE_().remove(once); // not posted: let the app's next try send it
      throw e;
    }
  });
  return { ok: true };
}
function closerSend_(ss, me, who, text, tz, today) {
  const tasks = rv_(ss, 'Checklists')
      .filter((r) => r[0] && r[1] && truthy_(r[3]))
      .map((r) => ({ list: String(r[0]).trim(), task: String(r[1]).trim(), order: Number(r[2]) || 0, days: dayset_(r[5]) })),
    log = rv_(ss, 'Checklist log', 2500).map((r) => ({ date: ymd_(r[0], tz), list: String(r[1]), task: String(r[2]), by: String(r[3] || '') })),
    pc = prevClose_(ss, tz, today, shiftClassifier_(ss, tz), tasks, log) || { closers: [], left: [], date: '' };
  const users = vals_(ss.getSheetByName('Users')).filter((u) => String(u[0]).trim() && truthy_(u[3]) && u[6] && !isShop_(u)),
    byName = (n) => users.find((u) => String(u[0]).trim() === n),
    picked = users.filter((u) => /^(Lead|Manager)$/.test(role_(u[1])) || pc.closers.indexOf(String(u[0]).trim()) >= 0 || String(u[0]).trim() === who);
  const ids = [...new Set(picked.map((u) => String(u[6])))],
    whoU = byName(who),
    closersTxt = pc.closers.map(first_).join(', ');
  const msg =
    '☀️ Closing follow-up from ' + first_(who) + (pc.date ? ' (' + longDay_(pc.date) + ' close' + (closersTxt ? ': ' + closersTxt : '') + ')' : '') + '\n' + text +
    (pc.left.length ? '\n\nLeft unticked on the ' + (pc.list || 'Closing') + ' checklist: ' + pc.left.join(', ') : '');
  let how = 'push';
  if (chatLive_(ss)) {
    const name = ('Close follow-up' + (closersTxt ? ' · ' + closersTxt : '')).slice(0, 40);
    try {
      const r = chatSystem_(ss, {
        group: { name, members: ids, by: who },
        uid: whoU ? String(whoU[6]) : me.id,
        name: who,
        text: msg,
      });
      if (r && r.ok) how = 'chat';
    } catch (e) {
      console.warn('Closing follow-up: ' + e.message + ' – sent as notifications instead');
    }
  }
  if (how === 'push')
    try {
      // no live chat (or an older chat service): a notification to each of them instead
      push_(
        ss,
        picked
          .filter((u) => String(u[0]).trim() !== who)
          .map((u) => ({ uid: String(u[6]), kind: 'news', title: 'Closing follow-up from ' + first_(who), body: text.slice(0, 180), url: '?go=today', tag: 'closerfu' }))
      );
    } catch (e) {}
  try {
    ss.getSheetByName('Audit').appendRow([new Date(), who, 'Closing follow-up (' + how + ') to ' + picked.map((u) => String(u[0]).trim()).join(', ')]);
    dirty_('Audit');
  } catch (e) {}
}
/** The espressos on the Dial-in helper (Settings › Espresso 1/2 …; Manager › Setup › Espresso dial-in). Built-in until those rows exist. */
function espressoProfiles_(ss) {
  const rows = rv_(ss, 'Settings'),
    has = rows.some((r) => /^Espresso 1 name$/.test(String(r[0]).trim()));
  const D = {
    1: { name: 'Timberline', by: 'Weight', dose: '18', out: '38-42', time: '26-30', notes: '' },
    2: { name: 'Barrel Aged', by: 'Time', dose: '', out: '', time: '20-30', notes: 'It runs inconsistent, so the time range is wide.' },
  };
  const K = { name: 'name', by: 'controlled by', dose: 'dose (g)', out: 'weight out (g)', time: 'time (sec)', notes: 'notes' };
  return [1, 2]
    .map((n) => {
      const o = {};
      Object.keys(K).forEach((k) => (o[k] = has ? setting_(ss, 'Espresso ' + n + ' ' + K[k]) : D[n][k]));
      o.by = /^t/i.test(o.by) ? 'Time' : 'Weight';
      return o;
    })
    .filter((o) => o.name);
}
function presets_(ss, tz) {
  return splitList_(setting_(ss, 'Shift presets'))
    .map((x) => {
      const m = x.match(/^(.*?)\s*(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})$/);
      return m ? { name: m[1].trim(), start: hhmm_(m[2], tz), end: hhmm_(m[3], tz) } : null;
    })
    .filter(Boolean);
}

/* ----- prep for the next shift ----- */
/** Who a prep request goes to: 'next' = the next people to start a (published) shift; 'YYYY-MM-DD|Open' = whoever works that preset that day. */
function prepTarget_(ss, when, tz) {
  const now = new Date(),
    today = Utilities.formatDate(now, tz, 'yyyy-MM-dd'),
    hm = Utilities.formatDate(now, tz, 'HH:mm');
  const pub = vals_(ss.getSheetByName('Shifts'))
    .filter((r) => !truthy_(r[8]))
    .map((r) => pubObj_(r, tz))
    .filter((x) => x && x.name && x.date >= today && x.date <= addDays_(today, 14));
  const sorted = pub.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const m = String(when || 'next').match(/^(\d{4}-\d{2}-\d{2})\|(.+)$/);
  if (m) {
    const pr = presets_(ss, tz).find((x) => x.name === m[2]),
      date = m[1];
    const hit = sorted.filter(
      (x) => x.date === date && (!pr || (x.start >= addMin_(pr.start, -60) && x.start <= addMin_(pr.start, 60)))
    );
    return { date, label: shortDay_(date) + (pr ? ' ' + pr.name : ''), names: [...new Set(hit.map((x) => x.name))] };
  }
  const next = sorted.find((x) => x.date > today || x.start > hm);
  if (!next) return { date: today, label: 'Next shift', names: [] };
  const grp = sorted.filter((x) => x.date === next.date && x.start >= next.start && x.start <= addMin_(next.start, 60));
  return {
    date: next.date,
    label: shortDay_(next.date) + ' ' + t12_(next.start) + ' shift',
    names: [...new Set(grp.map((x) => x.name))],
  };
}
function addMin_(hm, n) {
  const [h, m] = hm.split(':').map(Number),
    t = Math.max(0, Math.min(1439, h * 60 + m + n));
  return pad_(Math.floor(t / 60)) + ':' + pad_(t % 60);
}
function shortDay_(ymd) {
  const [y, m, d] = ymd.split('-').map(Number),
    x = new Date(Date.UTC(y, m - 1, d));
  return (
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x.getUTCDay()] +
    ' ' +
    ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] +
    ' ' +
    d
  );
}
/** Inventory item names and units (no costs) for the prep count question. Cached 10 minutes; [] when there's no inventory sheet. */
function invNames_(ss) {
  const c = CACHE_(),
    k = 'INVN:' + (c.get('G:INV') || '0'),
    hit = c.get(k);
  if (hit) {
    try {
      return JSON.parse(hit);
    } catch (_) {}
  }
  let out = [];
  try {
    if (driveId_(setting_(ss, 'Inventory sheet'))) {
      const book = invBook_(ss);
      splitList_(setting_(ss, 'Inventory tabs')).forEach((t) => {
        const sh = book.getSheetByName(t);
        if (!sh || sh.getLastRow() < 2) return;
        const w = invWidth_(sh);
        sh.getRange(2, 1, sh.getLastRow() - 1, w)
          .getValues()
          .forEach((r, i) => {
            if (String(r[0]).trim() && !(w >= INV_ACTIVE_COL && invOff_(r[INV_ACTIVE_COL - 1])))
              out.push({
                k: t + '|' + (i + 2),
                tab: t,
                item: String(r[0]).trim(),
                unit: String(r[3] || ''),
                onHand: r[4] === '' ? '' : Number(r[4]),
              });
          });
      });
    }
  } catch (e) {
    console.log('Inventory names: ' + e.message);
    out = [];
  }
  try {
    c.put(k, JSON.stringify(out), 600);
  } catch (_) {}
  return out;
}
const normInv_ = (t) =>
  String(t || '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
/** Which inventory item a prep item is about: one someone picked before for the same words, the same name, or the only close match. */
function prepInvMatch_(text, names, map) {
  const n = normInv_(text);
  if (!n) return '';
  const m = map[n];
  if (m && m.k === 'none') return 'none';
  if (m && names.some((x) => x.k === m.k && x.item === m.item)) return m.k;
  const exact = names.find((x) => normInv_(x.item) === n);
  if (exact) return exact.k;
  const hits = names.filter((x) => {
    const w = normInv_(x.item);
    return w.length > 2 && (n.indexOf(w) >= 0 || w.indexOf(n) >= 0);
  });
  return hits.length === 1 ? hits[0].k : '';
}
function prepInvMap_() {
  try {
    return JSON.parse(PROPS_().getProperty('PREP_INV') || '{}');
  } catch (_) {
    return {};
  }
}
function prepList_(ss, me, tz) {
  const cutoff = Date.now() - 36 * 36e5;
  return rv_(ss, 'Prep')
    .filter((r) => r[0] && r[1] && (!r[9] || toMs_(r[9]) > cutoff))
    .map((r) => {
      const names = String(r[5] || '')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      return {
        id: String(r[0]),
        item: String(r[1]),
        details: String(r[2] || ''),
        date: ymd_(r[3], tz),
        label: String(r[4] || ''),
        for: names,
        by: String(r[6] || ''),
        at: toIso_(r[7]),
        doneBy: String(r[8] || ''),
        doneAt: toIso_(r[9]),
        recipe: String(r[10] || ''), // the prep recipe it was picked from, if any
        mine: names.indexOf(me.name) >= 0,
      };
    })
    .sort(
      (a, b) =>
        !!a.doneAt - !!b.doneAt ||
        String(a.date).localeCompare(String(b.date)) ||
        String(b.at).localeCompare(String(a.at))
    );
}

/** On the scheduling lineup unless a manager hid them (blank = yes). */
function onSched_(r) {
  if (isShop_(r)) return false;
  const v = r[11];
  return v === '' || v === null || v === undefined ? true : truthy_(v);
}
function shiftObj_(r, tz) {
  return {
    id: String(r[6] || ''),
    date: ymd_(r[0], tz),
    start: hhmm_(r[1], tz),
    end: hhmm_(r[2], tz),
    name: String(r[3] || '').trim(),
    position: String(r[4] || ''),
    notes: String(r[5] || ''),
  };
}
function remindMode_(ss, r) {
  const v = r && String(r[9] || '').trim();
  return REMIND_.indexOf(v) >= 0
    ? v
    : REMIND_.indexOf(setting_(ss, 'Default reminders')) >= 0
      ? setting_(ss, 'Default reminders')
      : 'Night before';
}
function t12_(hm) {
  let [h, m] = String(hm).split(':').map(Number);
  const ap = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return h + (m ? ':' + pad_(m) : '') + ap;
}
function longDay_(ymd) {
  const [y, m, d] = ymd.split('-').map(Number),
    x = new Date(Date.UTC(y, m - 1, d));
  return (
    ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][x.getUTCDay()] +
    ', ' +
    ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] +
    ' ' +
    d
  );
}
function appUrl_(ss) {
  return setting_(ss, 'App address') || '';
}

/** Sends one plain email from the shop. Returns false (never throws) when mail can't go out. */
function mail_(ss, to, subject, hello, intro, lines) {
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return false;
    const shop = setting_(ss, 'Shop name') || 'Team',
      app = appUrl_(ss);
    const text = [hello, '', intro]
      .concat(lines.length ? [''].concat(lines) : [])
      .concat(['', app ? 'Open the app: ' + app : '', 'Change your reminders in the app: More › Reminders.'])
      .join('\n');
    const html =
      '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#231F20">' +
      '<p>' +
      esc_(hello) +
      '</p><p>' +
      esc_(intro) +
      '</p>' +
      (lines.length
        ? '<p style="border-left:4px solid #D29229;padding-left:12px">' + lines.map(esc_).join('<br>') + '</p>'
        : '') +
      (app ? '<p><a href="' + esc_(app) + '" style="color:#1E5662">Open the app</a></p>' : '') +
      '<p style="color:#6B6661;font-size:13px">Change your reminders in the app: More › Reminders.</p></div>';
    MailApp.sendEmail({ to, subject, body: text, htmlBody: html, name: shop });
    return true;
  } catch (e) {
    return false;
  }
}

/** Runs every 15 minutes (set up by Team › 1. Set up). Night-before and hours-before emails, each sent once per shift and time. */
function sendShiftReminders() {
  roAuto_();
  const ss = SpreadsheetApp.getActive();
  try {
    cleanPhotos_(ss);
  } catch (e) {}
  try {
    if (typeof setupLawTick_ === 'function') setupLawTick_(ss); // wage and break rules that change on a known date (once a day)
  } catch (e) {}
  try {
    clockTick_(ss);
  } catch (e) {
    console.warn('clock: ' + e);
  }
  try {
    if (feat_('payroll')) payrollTick_(ss, false);
  } catch (e) {
    console.warn('payroll: ' + e);
  }
  try {
    evFileMissing_(ss); // shared evaluations that aren't in an HR file yet
    hrFolders_(ss); // a folder for everyone on the team
  } catch (e) {
    console.warn('HR files: ' + e);
  }
  try {
    evTick_(ss); // monthly evaluations: open and due reminders
  } catch (e) {
    console.warn('evaluations: ' + e);
  }
  try {
    todoTick_(ss); // to-dos due today
  } catch (e) {
    console.warn('to-dos: ' + e);
  }
  try {
    prTick_(ss); // promotions coming up
  } catch (e) {
    console.warn('promotions: ' + e);
  }
  try {
    if (feat_('recipes')) trRecipeWatch_(ss);
  } catch (e) {
    console.warn('recipe changes: ' + e);
  }
  try {
    if (feat_('roastery')) roCalSync_(ss); // the shared Google calendar
  } catch (e) {
    console.warn('roastery calendar: ' + e);
  }
  try {
    releaseHeld_(ss);
  } catch (e) {
    console.warn('do not disturb: ' + e);
  }
  if (/^off$/i.test(setting_(ss, 'Shift reminder emails'))) return;
  const tz = ss.getSpreadsheetTimeZone(),
    now = new Date(),
    today = Utilities.formatDate(now, tz, 'yyyy-MM-dd'),
    hm = Utilities.formatDate(now, tz, 'HH:mm');
  const by = remindBy_(ss);
  const users = vals_(ss.getSheetByName('Users')).filter((r) => String(r[0]).trim() && truthy_(r[3]));
  const log = ss.getSheetByName('Reminder log') || (buildTab_(ss, 'Reminder log'), ss.getSheetByName('Reminder log'));
  const sent = {};
  vals_(log).forEach((r) => {
    sent[String(r[0])] = 1;
  });
  const shifts = vals_(ss.getSheetByName('Shifts'))
    .map((r) => pubObj_(r, tz))
    .filter((x) => x && x.name && (x.date === today || x.date === addDays_(today, 1)));
  const rows = [],
    pushes = [],
    pushers = {};
  try {
    vals_(ss.getSheetByName('Push')).forEach((r) => {
      pushers[String(r[0])] = 1;
    });
  } catch (e) {}
  shifts.forEach((x) => {
    const u = users.find((r) => String(r[0]).trim() === x.name);
    if (!u) return;
    const hasMail = /@/.test(String(u[5])),
      hasPush = !!(pushers[String(u[6])] && pushPrefs_(u).remind);
    const viaPush = hasPush && by !== 'email',
      viaMail = hasMail && (by === 'email' || by === 'both' || (by === 'pushmail' && !hasPush));
    if (!viaPush && !viaMail) return;
    const mode = remindMode_(ss, u);
    if (mode === 'Off') return;
    const startAt = atLocal_(x.date, x.start, tz).getTime(),
      left = (startAt - now.getTime()) / 6e4,
      RT = remindTimes_(ss, u, tz);
    const want = [];
    if ((mode === 'Night before' || mode === 'Both') && x.date === addDays_(today, 1) && hm >= RT.night)
      want.push('night');
    if ((mode === 'Morning of' || mode === 'Morning and before') && x.date === today && hm >= RT.morning && left > 0)
      want.push('morning');
    if ((mode === 'Before shift' || mode === 'Both' || mode === 'Morning and before') && left > 0 && left <= RT.before)
      want.push('soon');
    want.forEach((kind) => {
      const key = [x.id || x.date, kind, x.date, x.start].join('|');
      if (sent[key]) return;
      const crew = shifts
        .filter((o) => o !== x && o.date === x.date && o.start < x.end && o.end > x.start)
        .map((o) => o.name.split(' ')[0]);
      const when = kind === 'night' ? 'tomorrow' : 'today';
      if (kind === 'morning' && want.indexOf('soon') >= 0) return; // the shift is close enough that the before-shift one covers it
      const prep = vals_(ss.getSheetByName('Prep'))
        .filter(
          (r) =>
            r[1] &&
            !r[9] &&
            ymd_(r[3], tz) === x.date &&
            String(r[5] || '')
              .split(',')
              .map((n) => n.trim())
              .indexOf(x.name) >= 0
        )
        .map((r) => '• ' + r[1] + (r[2] ? ' – ' + r[2] : ''));
      const lines = [
        longDay_(x.date) + ':  ' + t12_(x.start) + '–' + t12_(x.end) + (x.position ? '  (' + x.position + ')' : ''),
      ]
        .concat(x.notes ? ['Note: ' + x.notes] : [])
        .concat(crew.length ? ['Working with: ' + crew.join(', ')] : [])
        .concat(prep.length ? ['', 'Prep asked for your shift:'].concat(prep) : []);
      if (viaPush)
        pushes.push({
          uid: String(u[6]),
          kind: 'remind',
          title: '☕ You work ' + when + ' at ' + t12_(x.start),
          body:
            t12_(x.start) +
            '–' +
            t12_(x.end) +
            (x.position ? ' · ' + x.position : '') +
            (crew.length ? ' · with ' + crew.join(', ') : '') +
            (prep.length ? ' · ' + prep.length + ' prep item' + (prep.length === 1 ? '' : 's') : ''),
          url: '?go=today',
          tag: 'remind',
        });
      if (!viaMail) {
        rows.push([key, x.name, kind, new Date()]);
        sent[key] = 1;
        return;
      }
      if (
        mail_(
          ss,
          String(u[5]).trim(),
          'Reminder: you work ' + when + ' at ' + t12_(x.start),
          'Hi ' + x.name.split(' ')[0] + ',',
          'A reminder that you work ' + when + '.',
          lines
        ) ||
        viaPush
      ) {
        rows.push([key, x.name, kind, new Date()]);
        sent[key] = 1;
      }
    });
  });
  if (rows.length) log.getRange(log.getLastRow() + 1, 1, rows.length, 4).setValues(rows);
  if (pushes.length)
    try {
      push_(ss, pushes);
    } catch (e) {}
  const v = vals_(log);
  if (v.length > 2000) log.deleteRows(2, v.length - 1500); // keep the log small
}

/** How shift reminders go out (Settings › Shift reminders by): push (default), pushmail (email only without notifications), both, or email. */
function remindBy_(ss) {
  const v = setting_(ss, 'Shift reminders by');
  return /^e?mail/i.test(v)
    ? 'email'
    : /push/i.test(v) && /mail/i.test(v)
      ? /\bor\b|if/i.test(v)
        ? 'pushmail'
        : 'both'
      : 'push';
}
/* ----- push notifications: the Sheet decides who gets what; the Cloudflare Worker does the sending ----- */
function pushPrefs_(r) {
  const P = {
    msg: 'all',
    schedule: true,
    prep: true,
    remind: true,
    news: true,
    active: true,
    todo: true,
    night: '',
    before: 0,
    morning: '',
    pins: [],
    dndFrom: '',
    dndTo: '',
  };
  String((r && r[13]) || '')
    .split(';')
    .forEach((kv) => {
      const [k, v] = kv.split('=');
      if (k === 'msg' && /^(all|direct|off)$/.test(v)) P.msg = v;
      else if ((k === 'night' || k === 'morning') && /^\d\d:\d\d$/.test(v))
        P[k] = v; // this person's own reminder times
      else if (k === 'dnd' && /^\d\d:\d\d-\d\d:\d\d$/.test(v)) {
        P.dndFrom = v.slice(0, 5); // Do Not Disturb: quiet from → to (can cross midnight)
        P.dndTo = v.slice(6);
      } else if (k === 'before' && Number(v) > 0)
        P.before = Math.min(720, Number(v)); // minutes before a shift
      else if (k === 'pins' && v)
        P.pins = String(v)
          .split(',')
          .filter((x) => /^[\w-]{1,80}$/.test(x))
          .slice(0, 10); // chats pinned to the top
      else if (k in P && typeof P[k] === 'boolean') P[k] = v === '1';
    });
  return P;
}
/** The Notifications column, written back with everything in it (so saving one part never drops another). */
function prefsCell_(P) {
  return (
    'msg=' +
    P.msg +
    ';' +
    ['schedule', 'prep', 'remind', 'news', 'active', 'todo'].map((k) => k + '=' + (P[k] ? 1 : 0)).join(';') +
    (P.night ? ';night=' + P.night : '') +
    (P.morning ? ';morning=' + P.morning : '') +
    (P.before ? ';before=' + P.before : '') +
    (P.dndFrom && P.dndTo ? ';dnd=' + P.dndFrom + '-' + P.dndTo : '') +
    (P.pins && P.pins.length ? ';pins=' + P.pins.join(',') : '')
  );
}
/** When this person is reminded: their own choices, else the shop's (Settings). */
function remindTimes_(ss, u, tz) {
  const P = pushPrefs_(u),
    shopNight = /^\d{1,2}:\d{2}$/.test(setting_(ss, 'Night-before reminder at'))
      ? hhmm_(setting_(ss, 'Night-before reminder at'), tz)
      : '19:00';
  return {
    night: P.night || shopNight,
    morning: P.morning || '07:00',
    before: P.before || (Number(setting_(ss, 'Hours-before reminder')) || 2) * 60,
  };
}
/** items: [{uid, kind, title, body, url, tag}] – kind is checked against each person's settings. Returns { sent, failed }. */
function push_(ss, items) {
  const addr = setting_(ss, 'Push service address'),
    secret = setting_(ss, 'Push service secret');
  if (!addr || !secret || !items || !items.length) return { sent: 0, failed: 0, off: !addr };
  const sh = ss.getSheetByName('Push');
  if (!sh) return { sent: 0, failed: 0 };
  const subs = vals_(sh),
    users = vals_(ss.getSheetByName('Users')),
    out = [],
    rows = [],
    held = [],
    tz = ss.getSpreadsheetTimeZone(),
    at = new Date();
  let shifts = null; // read only if someone is in their quiet hours
  items.forEach((it) => {
    const u = users.find((r) => String(r[6]) === it.uid);
    if (!u || !truthy_(u[3])) return;
    const P = pushPrefs_(u);
    if (
      it.kind === 'msg'
        ? P.msg === 'off' || (P.msg === 'direct' && !it.direct)
        : it.kind !== 'test' && P[it.kind] === false
    )
      return;
    if (it.kind !== 'test' && it.kind !== 'held' && P.dndFrom && inQuiet_(P, tz, at)) {
      if (shifts === null) shifts = dndShifts_(ss, tz);
      if (!nearShift_(String(u[0]).trim(), shifts, tz, at)) {
        held.push([it.uid, it.kind, String(it.title || '').slice(0, 120), at]);
        return;
      }
    }
    subs.forEach((s, i) => {
      if (String(s[0]) !== it.uid) return;
      let keys;
      try {
        keys = JSON.parse(String(s[3]));
      } catch (e) {
        return;
      }
      out.push({
        sub: { endpoint: String(s[2]), keys },
        data: {
          title: String(it.title).slice(0, 120),
          body: String(it.body || '').slice(0, 240),
          url: it.url || '',
          tag: it.tag || '',
        },
        urgency: it.kind === 'msg' || it.kind === 'remind' ? 'high' : 'normal',
      });
      rows.push(i);
    });
  });
  if (held.length) {
    const hs = ss.getSheetByName('Held notifications') || (buildTab_(ss, 'Held notifications'), ss.getSheetByName('Held notifications'));
    held.forEach((r) => hs.appendRow(r));
  }
  if (!out.length) return { sent: 0, failed: 0, none: true, held: held.length };
  const res = UrlFetchApp.fetch(addr, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ secret, pushes: out }),
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200)
    throw new Error(
      'Push service answered ' + res.getResponseCode() + ' – check Settings › Push service address and secret'
    );
  const r = JSON.parse(res.getContentText()).results || [];
  const dead = [],
    now = new Date();
  let sent = 0;
  r.forEach((x) => {
    const row = rows[x.i];
    if (x.status >= 200 && x.status < 300) {
      sent++;
      sh.getRange(row + 2, 7).setValue(now);
    } else if (x.status === 404 || x.status === 410) dead.push(row);
  });
  dead.sort((a, b) => b - a).forEach((row) => sh.deleteRow(row + 2)); // phones that turned notifications off or reinstalled
  if (dead.length || sent) dirty_('Push');
  return { sent, failed: r.length - sent - dead.length, expired: dead.length };
}
/* ---------- Do Not Disturb ----------
   Each person picks quiet hours. Notifications that land then are held in the "Held notifications" tab and sent as one
   summary when quiet hours end. Locked for everyone (no setting turns it off): Do Not Disturb never applies from 1 hour
   before a published shift until that shift ends, so nobody misses a message about the shift they're about to work. */
function inQuiet_(P, tz, now) {
  if (!P.dndFrom || !P.dndTo || P.dndFrom === P.dndTo) return false;
  const hm = Utilities.formatDate(now, tz, 'HH:mm');
  return P.dndFrom < P.dndTo ? hm >= P.dndFrom && hm < P.dndTo : hm >= P.dndFrom || hm < P.dndTo;
}
/** Published shifts from yesterday to tomorrow (yesterday for overnight shifts still running). */
function dndShifts_(ss, tz) {
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    days = [addDays_(today, -1), today, addDays_(today, 1)];
  return vals_(ss.getSheetByName('Shifts'))
    .map((r) => pubObj_(r, tz))
    .filter((x) => x && x.name && days.indexOf(x.date) >= 0);
}
/** From 1 hour before one of this person's shifts until it ends. */
function nearShift_(name, shifts, tz, now) {
  const t = now.getTime();
  return shifts.some((x) => {
    if (x.name !== name || !x.start || !x.end) return false;
    const s = atLocal_(x.date, x.start, tz).getTime();
    let e = atLocal_(x.date, x.end, tz).getTime();
    if (e <= s) e += 864e5; // overnight
    return t >= s - 3600e3 && t < e;
  });
}
/** Is Do Not Disturb holding this person's notifications right now? */
function dndOn_(ss, u, tz, now, shifts) {
  const P = pushPrefs_(u);
  if (!P.dndFrom || !inQuiet_(P, tz, now)) return false;
  return !nearShift_(String(u[0]).trim(), shifts || dndShifts_(ss, tz), tz, now);
}
/** Every 15 minutes (and when someone turns it off): one summary for each person whose quiet hours are over. */
function releaseHeld_(ss, onlyId) {
  const sh = ss.getSheetByName('Held notifications');
  if (!sh || sh.getLastRow() < 2) return;
  const rows = vals_(sh),
    users = vals_(ss.getSheetByName('Users')),
    tz = ss.getSpreadsheetTimeZone(),
    now = new Date(),
    shifts = dndShifts_(ss, tz),
    by = {};
  rows.forEach((r, i) => {
    const id = String(r[0]);
    if (onlyId && id !== onlyId) return;
    (by[id] = by[id] || []).push(i);
  });
  const done = [],
    items = [],
    WORD = {
      msg: ['message', 'messages'],
      news: ['announcement', 'announcements'],
      schedule: ['schedule update', 'schedule updates'],
      remind: ['shift reminder', 'shift reminders'],
      prep: ['prep request', 'prep requests'],
    };
  Object.keys(by).forEach((id) => {
    const u = users.find((r) => String(r[6]) === id);
    if (u && truthy_(u[3]) && dndOn_(ss, u, tz, now, shifts)) return; // still quiet
    by[id].forEach((i) => done.push(i));
    if (!u || !truthy_(u[3])) return; // switched off since: just drop them
    const n = {};
    by[id].forEach((i) => {
      const k = WORD[String(rows[i][1])] ? String(rows[i][1]) : 'other';
      n[k] = (n[k] || 0) + 1;
    });
    const parts = Object.keys(n).map((k) =>
      k === 'other' ? n[k] + (n[k] === 1 ? ' other notification' : ' other notifications') : n[k] + ' ' + WORD[k][n[k] === 1 ? 0 : 1]
    );
    items.push({
      uid: id,
      kind: 'held',
      title: 'While Do Not Disturb was on',
      body: parts.join(' · '),
      url: '',
      tag: 'dnd-summary',
    });
  });
  done.sort((a, b) => b - a).forEach((i) => sh.deleteRow(i + 2)); // bottom up; new rows only ever land below
  if (items.length)
    try {
      push_(ss, items);
    } catch (e) {
      console.warn('dnd summary: ' + e);
    }
}
/** A chat message → everyone else who can see that conversation. */
function pushChat_(ss, me, users, channel, text, photo) {
  const c = channels_(ss, me, users).find((x) => x.id === channel);
  if (!c) return;
  const active = users.filter((r) => truthy_(r[3]) && r[6] && String(r[6]) !== me.id);
  let ids;
  if (/^dm-/.test(channel))
    ids = channel
      .split('-')
      .slice(1)
      .filter((x) => x !== me.id);
  else if (c.kind === 'channel')
    ids = active.filter((r) => tierOk_({ role: role_(r[1]) }, c.who)).map((r) => String(r[6]));
  else {
    const row = rv_(ss, 'Channels').find((r) => String(r[0]) === channel);
    ids = String((row && row[3]) || '')
      .split(',')
      .filter((x) => x && x !== me.id);
  }
  const direct = c.kind !== 'channel',
    who = me.name.split(' ')[0];
  const byId = {};
  users.forEach((r) => {
    byId[String(r[6])] = String(r[0]);
  });
  const named = (uid) => mentions_(text, byId[uid], users); // @Name: a mention counts as direct, so it gets through "direct messages only"
  push_(
    ss,
    ids.map((uid) => {
      const m = !direct && named(uid);
      return {
        uid,
        kind: 'msg',
        direct: direct || m,
        title: m
          ? who + (TEAM_TAG_.test(text) ? ' tagged @team in # ' : ' mentioned you in # ') + c.name
          : direct
            ? c.kind === 'group'
              ? who + ' · ' + c.name
              : me.name
            : '# ' + c.name + ' · ' + who,
        body: text ? text.slice(0, 200) : '📷 Photo',
        url: '?go=chat:' + channel,
        tag: 'chat-' + channel,
      };
    })
  );
}
/** True if the text @mentions this person by full name, or by first name when nobody else active shares it. */
const TEAM_TAG_ = /(^|[^\w@])@team(?![\w])/i; // @team tags everyone in the chat
function mentions_(text, name, users) {
  if (!text || !name || text.indexOf('@') < 0) return false;
  if (TEAM_TAG_.test(String(text))) return true;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    t = String(text),
    firstN = name.split(' ')[0];
  if (new RegExp('@' + esc(name) + '(?![\\w])', 'i').test(t)) return true;
  const dup =
    users.filter((r) => truthy_(r[3]) && String(r[0]).split(' ')[0].toLowerCase() === firstN.toLowerCase()).length > 1;
  return !dup && new RegExp('@' + esc(firstN) + '(?![\\w])', 'i').test(t);
}

/** A private calendar address per person. A new sign-in code changes it, so an old address stops working. */
function calKey_(r) {
  if (!r || !r[6]) return '';
  const sig = Utilities.computeHmacSha256Signature(
    ['cal', r[6], String(r[2]).trim(), Number(r[7]) || 1].join('|'),
    PROPS_().getProperty('SECRET') || 'x'
  )
    .map((b) => ('0' + ((b + 256) % 256).toString(16)).slice(-2))
    .join('')
    .slice(0, 24);
  return r[6] + '.' + sig;
}
/* ----- the manager's iPhone Home Screen widget (Scriptable): who's on the clock, labor today, what's waiting.
   A private key per manager, like the calendar feed's: a new sign-in code or being turned off or demoted stops it. ----- */
function widgetKey_(r) {
  if (!r || !r[6]) return '';
  const sig = Utilities.computeHmacSha256Signature(['widget', r[6], String(r[2]).trim(), Number(r[7]) || 1].join('|'), PROPS_().getProperty('SECRET') || 'x')
    .map((b) => ('0' + ((b + 256) % 256).toString(16)).slice(-2))
    .join('')
    .slice(0, 24);
  return r[6] + '.' + sig;
}
function widget_(key) {
  const ss = SpreadsheetApp.getActive(),
    tz = ss.getSpreadsheetTimeZone(),
    users = vals_(ss.getSheetByName('Users')),
    u = users.find((r) => String(r[6]) === key.split('.')[0] && truthy_(r[3]));
  if (!u || role_(u[1]) !== 'Manager' || widgetKey_(u) !== key) return json_({ error: 'This widget address no longer works. Copy a new one from the app (More › Settings › iPhone widget).' });
  const me = String(u[0]).trim(),
    today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    F = floor_(ss, users, today, tz, true),
    hours = F.on.concat(F.done).reduce((h, x) => h + ((x.out ? toMs_(x.out) : Date.now()) - toMs_(x.in)) / 36e5, 0);
  const reqs = rv_(ss, 'Requests').filter((r) => r[0] && String(r[6] || 'Pending') === 'Pending' && String(r[2] || '').trim() !== me);
  const reads = rv_(ss, 'Reads');
  const news = rv_(ss, 'Announcements').filter((r) => r[0] && r[3] && truthy_(r[6]) && String(r[2] || '') !== me && !reads.some((x) => String(x[0]) === String(r[0]) && String(x[1]).trim() === me));
  let late = 0;
  try {
    const now = new Date(),
      cur = Number(Utilities.formatDate(now, tz, 'H')) * 60 + Number(Utilities.formatDate(now, tz, 'm')),
      inNow = {};
    F.on.concat(F.done).forEach((x) => (inNow[x.name] = 1));
    rv_(ss, 'Shifts').forEach((r) => {
      if (!r[0] || ymd_(r[0], tz) !== today || !String(r[7] || '').trim()) return; // published shifts only
      const st = String(hhmm_(r[1], tz) || '').split(':').map(Number);
      if (st.length === 2 && cur > st[0] * 60 + st[1] + (Number(setting_(ss, 'Late after (minutes)')) || 5) && !inNow[String(r[3]).trim()]) late++;
    });
  } catch (e) {}
  return json_({
    ok: true,
    shop: setting_(ss, 'Shop name') || 'Team',
    at: new Date().toISOString(),
    on: F.on.map((x) => ({ name: x.name, in: x.in, role: x.role })),
    labor: { cost: F.cost, rate: F.rate, hours: Math.round(hours * 10) / 10, people: F.on.length + F.done.length },
    waiting: { requests: reqs.length, announcements: news.length, late },
  });
}
function calendar_(key) {
  const ss = SpreadsheetApp.getActive(),
    tz = ss.getSpreadsheetTimeZone(),
    id = key.split('.')[0];
  const u = vals_(ss.getSheetByName('Users')).find((r) => String(r[6]) === id && truthy_(r[3]));
  if (!u || calKey_(u) !== key)
    return ContentService.createTextOutput('Not found').setMimeType(ContentService.MimeType.TEXT);
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    shop = setting_(ss, 'Shop name') || 'Work';
  const stamp = (d) => Utilities.formatDate(d, 'UTC', "yyyyMMdd'T'HHmmss'Z'"),
    icsEsc = (t) =>
      String(t)
        .replace(/([,;\\])/g, '\\$1')
        .replace(/\n/g, '\\n');
  const L = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//The Shop//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:' + icsEsc(shop + ' shifts'),
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
  ];
  vals_(ss.getSheetByName('Shifts'))
    .map((r) => pubObj_(r, tz))
    .filter(
      (x) => x && x.name === String(u[0]).trim() && x.date >= addDays_(today, -14) && x.date <= addDays_(today, 60)
    )
    .forEach((x) => {
      const a = atLocal_(x.date, x.start, tz),
        b = atLocal_(x.end < x.start ? addDays_(x.date, 1) : x.date, x.end, tz);
      L.push(
        'BEGIN:VEVENT',
        'UID:' + (x.id || x.date + x.start) + '@peregrine-team',
        'DTSTAMP:' + stamp(new Date()),
        'DTSTART:' + stamp(a),
        'DTEND:' + stamp(b),
        'SUMMARY:' + icsEsc(shop + (x.position ? ' – ' + x.position : ' shift')),
        'LOCATION:' + icsEsc(shop),
        x.notes ? 'DESCRIPTION:' + icsEsc(x.notes) : null,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:' + icsEsc('Shift at ' + t12_(x.start)),
        'TRIGGER:-PT1H',
        'END:VALARM',
        'END:VEVENT'
      );
    });
  if (feat_('roastery')) roIcs_(ss, u, tz, stamp, icsEsc, addDays_(today, -14), addDays_(today, 60)).forEach((l) => L.push(l));
  L.push('END:VCALENDAR');
  return ContentService.createTextOutput(L.filter(Boolean).join('\r\n')).setMimeType(ContentService.MimeType.ICAL);
}

/** Clocked in, not out, within the last 16 hours. An older open punch is a forgotten clock-out and doesn't block a new clock-in. */
/** Today's time clock for leads and managers: open punches (on the clock now), finished punches, and wage cost so far.
 *  cost = dollars accrued as of `at`; rate = dollars per hour being added right now (so the app can tick it forward). */
function floor_(ss, users, today, tz, isMgr) {
  const wage = {},
    roleOf = {};
  users.forEach((r) => {
    const n = String(r[0]).trim();
    wage[n] = Number(r[10]) || 0;
    roleOf[n] = role_(r[1]);
  });
  const extra = 1 + (Number(setting_(ss, 'Labor cost extra (%)')) || 0) / 100,
    now = Date.now();
  const out = {
    at: new Date(now).toISOString(),
    on: [],
    done: [],
    cost: 0,
    rate: 0,
    missing: [],
    extra: Math.round((extra - 1) * 100),
  };
  rv_(ss, 'Time clock').forEach((r) => {
    if (!r[0] || !r[1] || !r[3]) return;
    const n = String(r[1]).trim(),
      open = openPunch_(r);
    if (!open && ymd_(r[2], tz) !== today) return;
    const inMs = toMs_(r[3]),
      outMs = open ? now : toMs_(r[4]);
    if (!outMs) return; // stale missed clock-out: left for the time sheet
    const h = Math.max(0, outMs - inMs) / 36e5,
      w = wage[n] || 0,
      c = h * w * extra;
    if (!w && out.missing.indexOf(n) < 0) out.missing.push(n);
    out.cost += c;
    if (open) out.rate += w * extra;
    const x = { name: n, role: roleOf[n] || '', in: toIso_(r[3]), shift: String(r[5] || '') };
    if (!open) x.out = toIso_(r[4]);
    if (isMgr) {
      x.cost = Math.round(c * 100) / 100;
      x.wage = w;
    }
    (open ? out.on : out.done).push(x);
  });
  out.cost = Math.round(out.cost * 100) / 100;
  out.rate = Math.round(out.rate * 100) / 100;
  out.on.sort((a, b) => a.in.localeCompare(b.in));
  out.done.sort((a, b) => a.in.localeCompare(b.in));
  if (!isMgr) out.missing = out.missing.length; // leads: how many, not who
  return out;
}
/** No handoff needed for meetings, Training, Admin or Manager shifts, or under an hour on the clock (matches the app). */
function noHandoff_(ss, r) {
  if (Date.now() - toMs_(r[3]) < 36e5) return true;
  const sid = String(r[5] || '').trim();
  let pos = '';
  if (sid) {
    const sh = ss.getSheetByName('Shifts');
    const row = sh ? vals_(sh).find((x) => String(x[6]).trim() === sid) : null;
    pos = row ? String(row[4] || '') : '';
  }
  return /meeting|training|admin|manager/i.test([r[10], r[11], pos].join(' '));
}
function openPunch_(r) {
  return !!(r[3] && !r[4] && Date.now() - toMs_(r[3]) < 16 * 36e5 && Date.now() < autoOutAt_(r[3]));
}
/** When a punch that started at `inAt` gets clocked out automatically (Settings › Auto clock-out at; default 11:59 PM that night). Infinity = off. */
function autoOutAt_(inAt) {
  const ss = SpreadsheetApp.getActive(),
    v = setting_(ss, 'Auto clock-out at') || '11:59 PM';
  if (/^off$/i.test(v)) return Infinity;
  const tz = ss.getSpreadsheetTimeZone(),
    hm = /^\d{1,2}:\d{2}/.test(v) ? hhmm_(v, tz) : '23:59',
    d = Utilities.formatDate(new Date(toMs_(inAt)), tz, 'yyyy-MM-dd');
  let t = atLocal_(d, hm, tz).getTime();
  if (t <= toMs_(inAt)) t = atLocal_(addDays_(d, 1), hm, tz).getTime(); // clocked in after the cut-off: that's tomorrow's
  return t;
}
function overAfter_(ss) {
  const v = setting_(ss, 'Flag shifts over by (minutes)');
  return /^off$/i.test(v) ? 0 : Number(v) || 30;
}
/** Every 15 minutes: close punches left open past the nightly cut-off, and tell managers about anyone running long on their shift. */
function clockTick_(ss) {
  const sh = ss.getSheetByName('Time clock');
  if (!sh) return;
  const tz = ss.getSpreadsheetTimeZone(),
    now = Date.now(),
    v = vals_(sh),
    pushes = [],
    changed = [];
  const users = vals_(ss.getSheetByName('Users')).filter((r) => String(r[0]).trim() && truthy_(r[3]));
  const uid = (n) => {
    const u = users.find((r) => String(r[0]).trim() === n);
    return u ? String(u[6]) : '';
  };
  const mgrs = users.filter((r) => role_(r[1]) === 'Manager').map((r) => String(r[6]));
  const log = ss.getSheetByName('Reminder log') || (buildTab_(ss, 'Reminder log'), ss.getSheetByName('Reminder log'));
  const sent = {};
  vals_(log)
    .slice(-1500)
    .forEach((r) => {
      sent[String(r[0])] = 1;
    });
  const logRows = [];
  const over = overAfter_(ss),
    shifts = over
      ? vals_(ss.getSheetByName('Shifts'))
          .map((r) => pubObj_(r, tz))
          .filter((x) => x && x.id)
      : [];
  v.forEach((r, i) => {
    if (!r[0] || !r[1] || !r[3] || r[4]) return;
    const inMs = toMs_(r[3]),
      name = String(r[1]).trim();
    if (!inMs || now - inMs > 7 * 864e5) return; // very old open rows: leave them for a manager
    const cut = autoOutAt_(r[3]);
    if (now >= cut) {
      const at = new Date(cut),
        note = String(r[8] || ''),
        msg = 'Auto clocked out at ' + Utilities.formatDate(at, tz, 'h:mm a');
      sh.getRange(i + 2, 5).setValue(at);
      sh.getRange(i + 2, 8).setValue('auto clock-out');
      sh.getRange(i + 2, 9).setValue(note ? note + ' · ' + msg : msg);
      changed.push(name);
      const id = uid(name);
      if (id)
        pushes.push({
          uid: id,
          kind: 'clock',
          title: 'You were clocked out automatically',
          body:
            'You were still clocked in at ' +
            Utilities.formatDate(at, tz, 'h:mm a') +
            '. If you left earlier, tell a manager so they can fix your time.',
          url: '?go=more:time',
          tag: 'autoout-' + r[0],
        });
      return;
    }
    if (!over) return;
    const x = shifts.find((s) => s.id === String(r[5] || ''));
    if (!x) return; // unscheduled punches already show as "Not scheduled"
    const end = atLocal_(x.date, x.end || '23:59', tz).getTime(),
      start = atLocal_(x.date, x.start || '00:00', tz).getTime();
    const by = Math.max(now - end, now - inMs - (end - start)) / 6e4,
      key = 'over:' + r[0];
    if (by <= over || sent[key]) return;
    mgrs
      .filter((m) => m !== uid(name))
      .forEach((m) =>
        pushes.push({
          uid: m,
          kind: 'clock',
          title: '⏱ ' + name.split(' ')[0] + ' is ' + Math.round(by) + ' min over their shift',
          body: name + ' was scheduled ' + t12_(x.start) + '–' + t12_(x.end) + ' and is still clocked in.',
          url: '?go=more:time',
          tag: key,
        })
      );
    logRows.push([key, name, 'over', new Date()]);
    sent[key] = 1;
  });
  if (logRows.length) log.getRange(log.getLastRow() + 1, 1, logRows.length, 4).setValues(logRows);
  if (changed.length) {
    dirty_(['Time clock']);
    try {
      (ss.getSheetByName('Audit') || (buildTab_(ss, 'Audit'), ss.getSheetByName('Audit'))).appendRow([
        new Date(),
        'Auto clock-out',
        'Clocked out ' + changed.join(', '),
      ]);
    } catch (e) {}
  }
  if (pushes.length)
    try {
      push_(ss, pushes);
    } catch (e) {}
}
function put_(sh, row) {
  const n = Math.max(sh.getLastRow(), 1),
    col = sh.getRange(1, 1, n, 1).getValues();
  let r = col.findIndex((x, i) => i > 0 && String(x[0]).trim() === '') + 1;
  if (r < 2) r = n + 1;
  sh.getRange(r, 1, 1, row.length).setValues([row]);
  return r;
}
const DAYS_ = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function weekday_(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return DAYS_[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}
/** "Mon, Thu" / "Monday" / "weekdays" / "weekends" → ['Mon','Thu']; blank → null (every day). */
function dayset_(v) {
  const s = String(v || '')
    .trim()
    .toLowerCase();
  if (!s || /^(every ?day|daily|all)$/.test(s)) return null;
  const out = [];
  s.split(/[,\/&]+|\band\b/)
    .map((x) => x.trim())
    .forEach((x) => {
      if (/^weekdays?$/.test(x)) out.push('Mon', 'Tue', 'Wed', 'Thu', 'Fri');
      else if (/^weekends?$/.test(x)) out.push('Sat', 'Sun');
      else {
        const i = DAYS_.findIndex((d) => x.startsWith(d.toLowerCase()));
        if (i >= 0) out.push(DAYS_[i]);
      }
    });
  return out.length ? out : null;
}
function vals_(sh) {
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();
}
/** Only the last n rows (logs that grow forever: messages, checklist log). */
function tail_(sh, n) {
  if (!sh || sh.getLastRow() < 2) return [];
  const last = sh.getLastRow(),
    from = Math.max(2, last - n + 1);
  return sh.getRange(from, 1, last - from + 1, sh.getLastColumn()).getValues();
}

/* ----- speed: reads are memoized per request and cached for 10 minutes between requests.
   Every write through the app marks its tab dirty, and onEdit does the same for edits made by hand in the sheet,
   so nothing stale is shown. ----- */
let MEMO_ = {};
const CACHE_TTL_ = 600; // 10 min. Edits through the app and by hand in the sheet clear it right away; this only bounds other kinds of edits.
function gen_(n) {
  return CACHE_().get('G:' + n) || '0';
}
function dirty_(names) {
  const c = CACHE_();
  if ([].concat(names).filter(Boolean).length)
    try {
      c.put('DATA_DIRTY', String(Date.now()), 21600);
    } catch (e) {} // fast loading: send fresh data within a minute
  []
    .concat(names)
    .filter(Boolean)
    .forEach((n) => {
      Object.keys(MEMO_).forEach((k) => {
        if (n === '*' || k === n || k.indexOf(n + '#') === 0 || (n === 'Users' && k.indexOf('perm:') === 0)) delete MEMO_[k];
      });
      c.put('G:' + n, String(Date.now()) + Math.random().toString(36).slice(2, 6), 21600);
    });
}
function pack_(v) {
  return v.map((r) => r.map((x) => (x instanceof Date ? { $d: x.getTime() } : x)));
}
function unpack_(v) {
  return v.map((r) => r.map((x) => (x && typeof x === 'object' && '$d' in x ? new Date(x.$d) : x)));
}
/** Cached read of a whole tab (by name). Use for reading only – writes need vals_ on the live sheet. */
function rv_(ss, n, tailRows) {
  const k = n + (tailRows ? '#' + tailRows : '');
  if (MEMO_[k]) return MEMO_[k];
  const c = CACHE_(),
    key = 'V' + VERSION + ':' + k + ':' + gen_(n) + ':' + gen_('*');
  const hit = cacheGet_(c, key);
  if (hit) {
    try {
      return (MEMO_[k] = unpack_(JSON.parse(hit)));
    } catch (e) {}
  }
  const sh = ss.getSheetByName(n),
    v = tailRows ? tail_(sh, tailRows) : vals_(sh);
  MEMO_[k] = v;
  try {
    cachePut_(c, key, JSON.stringify(pack_(v)), CACHE_TTL_);
  } catch (e) {}
  return v;
}
/* One cache entry holds at most 100 KB, so big tabs (Shifts, Time clock, Checklist log…) are split across several entries.
   Before this, any tab over ~95 KB was never cached and was read from the sheet on every single load – the slow part. */
const CHUNK_ = 90000,
  MAX_CHUNKS_ = 20;
function cachePut_(c, key, text, ttl) {
  const n = Math.ceil(text.length / CHUNK_);
  if (!n || n > MAX_CHUNKS_) return;
  if (n === 1) {
    c.put(key, text, ttl);
    return;
  }
  const parts = {};
  for (let i = 0; i < n; i++) parts[key + '|' + i] = text.slice(i * CHUNK_, (i + 1) * CHUNK_);
  c.putAll(parts, ttl);
  c.put(key, '#parts:' + n, ttl); // the head goes in last, so a half-written set is never read
}
function cacheGet_(c, key) {
  const head = c.get(key);
  if (!head || head.indexOf('#parts:') !== 0) return head;
  const n = Number(head.slice(7)),
    keys = [];
  for (let i = 0; i < n; i++) keys.push(key + '|' + i);
  const got = c.getAll(keys);
  if (keys.some((k) => typeof got[k] !== 'string')) return null;
  return keys.map((k) => got[k]).join('');
}
/** Simple trigger: edits made by hand in the sheet clear that tab's cache right away. */
function onEdit(e) {
  try {
    dirty_(e.range.getSheet().getName());
  } catch (err) {}
}
function setting_(ss, label) {
  const r = rv_(ss, 'Settings').find((x) => String(x[0]).trim() === label),
    v = r ? String(r[1]).trim() : '';
  return SECRET_SETTINGS_.indexOf(label) >= 0 ? secret_(ss, label, v) : v;
}
function hideSecretCell_(ss, label) {
  const sh = ss.getSheetByName('Settings'),
    a = sh.getRange(1, 1, sh.getLastRow(), 1).getValues(),
    i = a.findIndex((r) => String(r[0]).trim() === label);
  if (i >= 0) {
    sh.getRange(i + 1, 2).setValue(SECRET_NOTE_);
    dirty_('Settings');
  }
}
function head_(sh, n) {
  sh.getRange(1, 1, 1, n).setFontWeight('bold').setBackground('#eeeeee');
  sh.setFrozenRows(1);
}
function move_(ss, name, pos) {
  const s = ss.getSheetByName(name);
  if (s) {
    ss.setActiveSheet(s);
    ss.moveActiveSheet(Math.min(pos, ss.getSheets().length));
  }
}
function splitList_(s) {
  return String(s || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}
function truthy_(v) {
  return v === true || /^(true|yes|y|x|1)$/i.test(String(v).trim());
}
function pad_(n) {
  return ('0' + n).slice(-2);
}
function addDays_(s, n) {
  const [y, m, d] = s.split('-').map(Number),
    x = new Date(Date.UTC(y, m - 1, d + n));
  return x.getUTCFullYear() + '-' + pad_(x.getUTCMonth() + 1) + '-' + pad_(x.getUTCDate());
}
function ymd_(v, tz) {
  if (v instanceof Date) return isNaN(v) ? '' : Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  const s = String(v || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? m[3] + '-' + pad_(m[1]) + '-' + pad_(m[2]) : '';
}
function hhmm_(v, tz) {
  if (v instanceof Date) return isNaN(v) ? '' : Utilities.formatDate(v, tz, 'HH:mm');
  const m = String(v || '')
    .trim()
    .toLowerCase()
    .match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm|a|p)?$/);
  if (!m) return '';
  let h = Number(m[1]);
  const mi = Number(m[2] || 0);
  if (m[3]) {
    if (h === 12) h = 0;
    if (m[3][0] === 'p') h += 12;
  }
  return h < 24 && mi < 60 ? pad_(h) + ':' + pad_(mi) : '';
}
function toMs_(v) {
  if (v instanceof Date) return v.getTime();
  const n = Number(v);
  return n > 1e11 ? n : v ? Date.parse(v) || 0 : 0;
}
function toIso_(v) {
  if (v instanceof Date && !isNaN(v)) return v.toISOString();
  const n = Number(v);
  return n > 1e11 ? new Date(n).toISOString() : '';
}
const first_ = (n) =>
  String(n || '')
    .trim()
    .split(/\s+/)[0];
function clean_(v, max) {
  let t = String(v == null ? '' : v)
    .slice(0, max)
    .trim();
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}
function esc_(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
}
function nextId_(sh, prefix) {
  let n = 0;
  vals_(sh).forEach((r) => {
    const m = String(r[0]).match(new RegExp('^' + prefix + '(\\d+)$'));
    if (m) n = Math.max(n, Number(m[1]));
  });
  // Never hand out an ID again after its row is deleted: a phone still showing the old row could otherwise
  // delete or change the new one that took its ID (this deleted people's new availability).
  const props = PROPS_(),
    key = 'LASTID_' + sh.getName() + '_' + prefix;
  n = Math.max(n, Number(props.getProperty(key)) || 0) + 1;
  props.setProperty(key, String(n));
  // Not pad_(): that keeps only the last two digits (made for times), so ID 100 came out as p00 and IDs repeated.
  return prefix + (n < 10 ? '0' + n : String(n));
}
/** Tabs whose rows get IDs from nextId_, and their prefix. */
const ID_TABS_ = [['Time clock', 'p'], ['Availability', 'u'], ['Requests', 'r'], ['Announcements', 'a'], ['Prep', 'x'], ['Trainees', 't']];
/**
 * One-time repair (5.40): before the nextId_ fix, the 100th row of a tab got the same ID as the 1st (p00, p01, …).
 * Editing or deleting one of those then changed the OLDER row with that ID. Keeps the first row with each ID and gives
 * every later repeat a new, unused ID. Runs once per sheet.
 */
function fixIds_(ss) {
  const props = PROPS_();
  if (props.getProperty('IDS_UNIQUE')) return;
  const lock = LOCK_();
  lock.waitLock(20000);
  try {
    if (props.getProperty('IDS_UNIQUE')) return;
    const fixed = [];
    ID_TABS_.forEach(([name, prefix]) => {
      const sh = ss.getSheetByName(name);
      if (!sh || sh.getLastRow() < 2) return;
      const col = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues(),
        seen = {};
      col.forEach((r) => (seen[String(r[0]).trim()] = (seen[String(r[0]).trim()] || 0) + 1));
      const used = {};
      let n = 0;
      col.forEach((r, i) => {
        const id = String(r[0]).trim();
        if (!id || !new RegExp('^' + prefix + '\\d+$').test(id)) return;
        if (!used[id]) return (used[id] = 1);
        let nu = nextId_(sh, prefix);
        while (seen[nu]) nu = nextId_(sh, prefix);
        seen[nu] = 1;
        sh.getRange(i + 2, 1).setValue(nu);
        fixed.push(name + ' ' + id + '→' + nu);
        n++;
      });
      if (n) dirty_([name]);
    });
    if (fixed.length) {
      if (!ss.getSheetByName('Audit')) buildTab_(ss, 'Audit');
      ss.getSheetByName('Audit').appendRow([new Date(), 'App update', 'Gave repeated IDs new ones: ' + fixed.join(', ').slice(0, 45000)]);
    }
    props.setProperty('IDS_UNIQUE', '1');
  } finally {
    lock.releaseLock();
  }
}
function findRow_(sh, id) {
  const v = vals_(sh);
  for (let i = 0; i < v.length; i++) if (String(v[i][0]) === String(id)) return i + 2;
  return 0;
}

/* ============================================================
   Live Messages (v3.3): the team-chat Cloudflare Worker holds conversations; this sheet vouches for who's who.
   - chatTicket_: a signed 24-hour chat pass for the signed-in person (+ keeps the service's list of people current)
   - chatPush_:   the service asks for notifications; this sheet knows everyone's settings and phones
   - chatSystem_: a note from the sheet into a channel (e.g. the schedule is posted)
   ============================================================ */
function chatLive_(ss) {
  return !!(setting_(ss, 'Chat service address') && setting_(ss, 'Chat service secret'));
}
const b64u_ = (bytes) => Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, '');
// UTF-8 on both sides: Google's default text encoding differs from Cloudflare's for anything beyond plain letters (dashes, accents, emoji).
function chatSign_(secret, text) {
  return b64u_(Utilities.computeHmacSha256Signature(String(text), String(secret), Utilities.Charset.UTF_8));
}
function chatTier_(role) {
  return role === 'Manager' ? 2 : role === 'Lead' ? 1 : 0;
}
function selfUrl_() {
  try {
    return APP_().getService()
      .getUrl()
      .replace(/\/a\/macros\/[^/]+\//, '/macros/');
  } catch (e) {
    return '';
  }
}
function chatRoster_(ss) {
  const users = rv_(ss, 'Users').filter((r) => String(r[0]).trim() && r[6]);
  const seed = rv_(ss, 'Channels')
    .filter((r) => r[0] && r[1])
    .map((r) => ({
      id: String(r[0]),
      name: String(r[1]),
      kind: String(r[2] || 'channel'),
      members: String(r[3] || ''),
      who: String(r[4] || 'Everyone'),
      by: String(r[5] || ''),
    }));
  return {
    space: space_(ss),
    relay: selfUrl_(),
    photoDays: Number(setting_(ss, 'Delete chat photos after (days)')) || 60,
    rules: {
      makeChannel: 1,
      editChannel: 1,
      deleteAny: 2,
      deleteOwn: false,
      whoLabels: { 0: 'Everyone', 1: 'Leads and managers', 2: 'Managers' },
      channelHint: 'Only leads and managers can make channels – start a group instead',
    },
    people: users.map((r) => ({
      id: String(r[6]),
      name: String(r[0]).trim(),
      tier: chatTier_(role_(r[1])),
      ro: false,
      kiosk: isShop_(r),
      active: truthy_(r[3]),
    })),
    channels: seed,
  };
}
function chatPost_(ss, path, obj) {
  const url = setting_(ss, 'Chat service address').replace(/\/+$/, '') + '/s/' + space_(ss) + '/' + path,
    body = JSON.stringify(obj);
  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json; charset=utf-8',
    payload: Utilities.newBlob(body).getBytes(),
    headers: { 'x-sig': chatSign_(setting_(ss, 'Chat service secret'), body) },
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200)
    throw new Error(
      'The chat service answered ' + res.getResponseCode() + ' – check Settings › Chat service address and secret'
    );
  return JSON.parse(res.getContentText());
}
/** Sends the list of people to the service when it has changed (or every 6 hours). */
function chatSyncRoster_(ss, force) {
  const r = chatRoster_(ss),
    h = Utilities.base64Encode(
      Utilities.computeDigest(
        Utilities.DigestAlgorithm.MD5,
        JSON.stringify(r.people) + JSON.stringify(r.rules) + r.relay
      )
    ),
    c = CACHE_();
  if (!force && c.get('chatRoster') === h) return;
  chatPost_(ss, 'roster', r);
  c.put('chatRoster', h, 21600);
}
function chatTicket_(token) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token);
  if (!chatLive_(ss)) throw new Error("Live chat isn't set up (Settings › Chat service address)");
  chatSyncRoster_(ss);
  const exp = Math.floor(Date.now() / 1000) + 86400,
    body = b64u_(
      Utilities.newBlob(
        JSON.stringify({
          s: space_(ss),
          u: me.id,
          n: me.name,
          t: chatTier_(me.role),
          ro: false,
          k: me.role === 'Shop',
          e: exp,
        })
      ).getBytes()
    );
  return {
    ok: true,
    url: setting_(ss, 'Chat service address').replace(/\/+$/, ''),
    space: space_(ss),
    ticket: body + '.' + chatSign_(setting_(ss, 'Chat service secret'), body),
    exp,
  };
}
function chatSystem_(ss, note) {
  chatSyncRoster_(ss);
  return chatPost_(ss, 'system', note);
}
/** Called by the chat service after a message: notify the people it lists (respecting their settings and @mentions). */
function chatPush_(payload, sig) {
  const ss = SpreadsheetApp.getActive(),
    secret = setting_(ss, 'Chat service secret');
  if (!secret || !payload || chatSign_(secret, String(payload)) !== String(sig || '')) throw new Error('bad signature');
  const p = JSON.parse(payload);
  if (Math.abs(Date.now() - Number(p.at || 0)) > 300000) throw new Error('too old');
  const users = rv_(ss, 'Users').filter((r) => String(r[0]).trim()),
    byId = {};
  users.forEach((r) => {
    byId[String(r[6])] = String(r[0]);
  });
  const direct = p.kind !== 'channel',
    who = String((p.from && p.from.name) || '').split(' ')[0],
    text = String(p.text || '');
  push_(
    ss,
    (p.to || [])
      .filter((uid) => byId[uid])
      .map((uid) => {
        const m = !direct && mentions_(text, byId[uid], users);
        return {
          uid,
          kind: 'msg',
          direct: direct || m,
          title: m
            ? who + (TEAM_TAG_.test(text) ? ' tagged @team in # ' : ' mentioned you in # ') + p.name
            : direct
              ? p.kind === 'group'
                ? who + ' · ' + p.name
                : String(p.from.name)
              : '# ' + p.name + ' · ' + who,
          body: text ? text.slice(0, 200) : '📷 Photo',
          url: '?go=chat:' + p.ch,
          tag: 'chat-' + p.ch,
        };
      })
  );
  return { ok: true };
}

/* ============================================================
   Fast loading (Cloudflare team-data Worker)
   Every minute, if anything changed (a save in the app, an edit in the sheet), this builds each person's app data –
   the same thing the app would get from this sheet – and sends it to the Worker. The app loads from there in a
   fraction of a second; saves still come here. At least every 14 minutes it re-sends so the Worker knows the data is current.
   If the Worker is down or behind, the app quietly loads from here instead.
   ============================================================ */
/** This location's name on the Cloudflare services (Settings › Location key). */
function space_(ss) {
  return (setting_(ss, 'Location key') || 'peregrine').toLowerCase().replace(/[^a-z]/g, '') || 'peregrine';
}
function dataLive_(ss) {
  return !!(setting_(ss, 'Data service address') && setting_(ss, 'Data service secret'));
}
function pushDataTick() {
  try {
    pushData_(false);
  } catch (e) {
    console.warn('fast loading: ' + e);
  }
}
function pushData_(force) {
  const ss = SpreadsheetApp.getActive();
  MEMO_ = {};
  if (!dataLive_(ss)) return { off: true };
  const c = CACHE_(),
    props = PROPS_(),
    tz = ss.getSpreadsheetTimeZone(),
    today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const last = Number(props.getProperty('DATA_PUSHED') || 0),
    dirtyAt = Number(c.get('DATA_DIRTY') || 0),
    now = Date.now();
  if (!force && dirtyAt < last && now - last < 14 * 60000 && props.getProperty('DATA_DAY') === today)
    return { idle: true };
  // No script lock here: building everyone's copy takes a while, and holding the lock made saves wait (and time out).
  // A short cache flag keeps two pushes from running at once. Reads don't need the lock; a copy built from data that
  // changed mid-build is older than the save, so the app ignores it, and the save marks the data for the next push.
  if (!force && c.get('DATA_PUSHING')) return { busy: true };
  c.put('DATA_PUSHING', String(Date.now()), 300);
  try {
    const started = Date.now(),
      full = force || now - Number(props.getProperty('DATA_FULL') || 0) > 3600000;
    const users = rv_(ss, 'Users').filter(
      (r) => String(r[0]).trim() && truthy_(r[3]) && r[6] && /^\d{4}$/.test(String(r[2]).trim())
    );
    const old = full ? {} : JSON.parse(c.get('DATA_H') || '{}'),
      hashes = {},
      states = {};
    users.forEach((r) => {
      const me = { name: String(r[0]), role: role_(r[1]), id: String(r[6]), row: 0 };
      try {
        const txt = JSON.stringify(state_(ss, me)),
          h = Utilities.base64Encode(
            Utilities.computeDigest(
              Utilities.DigestAlgorithm.MD5,
              txt.replace(/"updated":"[^"]*",?/, ''),
              Utilities.Charset.UTF_8
            )
          );
        hashes[me.id] = h;
        if (old[me.id] !== h) states[me.id] = txt;
      } catch (e) {
        console.warn("fast loading: couldn't build data for " + me.name + ': ' + e);
      }
    });
    // what sig_() signs before the issue time, so the Worker can check sign-ins the same way who_() does
    const body = JSON.stringify({
      at: started,
      tz,
      today,
      tokenKey: props.getProperty('SECRET') || 'x',
      roster: users.map((r) => ({
        id: String(r[6]),
        match: 'T.' + r[6],
        pre: [r[6], String(r[2]).trim(), Number(r[7]) || 1, ''].join('|'),
        days: signInDays_(ss, role_(r[1])),
      })),
      states,
    });
    const res = UrlFetchApp.fetch(
      setting_(ss, 'Data service address').replace(/\/+$/, '') + '/s/' + space_(ss) + '/push',
      {
        method: 'post',
        contentType: 'application/json; charset=utf-8',
        payload: Utilities.newBlob(body).getBytes(),
        headers: { 'x-sig': chatSign_(setting_(ss, 'Data service secret'), body) },
        muteHttpExceptions: true,
      }
    );
    if (res.getResponseCode() !== 200)
      throw new Error(
        'The data service answered ' +
          res.getResponseCode() +
          ': ' +
          res.getContentText().slice(0, 200) +
          ' – check Settings › Data service address and secret'
      );
    const out = JSON.parse(res.getContentText());
    // people who opened the app through the fast path still count as "last active"
    Object.keys(out.seen || {}).forEach((id) => {
      const k = 'seen_' + id,
        ms = Number(out.seen[id]) || 0;
      if (ms > Number(c.get(k) || 0)) c.put(k, String(ms), 21600);
    });
    // anyone the Worker has no copy for (it was reset, or a build failed) gets sent next minute
    const missing = Object.keys(hashes).filter((id) => (out.have || []).indexOf(id) < 0);
    missing.forEach((id) => {
      delete hashes[id];
    });
    try {
      c.put('DATA_H', JSON.stringify(hashes), 21600);
      if (missing.length) c.put('DATA_DIRTY', String(Date.now()), 21600);
    } catch (e) {}
    const p = { DATA_PUSHED: String(started), DATA_DAY: today };
    if (full) p.DATA_FULL = String(started);
    props.setProperties(p);
    return {
      ok: true,
      people: users.length,
      sent: Object.keys(states).length,
      kb: Math.round(body.length / 1024),
      ms: Date.now() - started,
    };
  } finally {
    c.remove('DATA_PUSHING');
  }
}
/** Menu: Team › Fast loading. Makes a secret if there isn't one, starts the every-minute sender, and sends everything once. */
function setupFastLoading() {
  const ss = SpreadsheetApp.getActive(),
    ui = SpreadsheetApp.getUi();
  buildSettings_(ss);
  const sh = ss.getSheetByName('Settings'),
    rows = sh.getRange(1, 1, sh.getLastRow(), 2).getValues();
  const row = (l) => rows.findIndex((r) => String(r[0]).trim() === l) + 1;
  if (!setting_(ss, 'Data service secret')) {
    PROPS_().setProperty('Data service secret', newId_(40));
    hideSecretCell_(ss, 'Data service secret');
  }
  if (!APP_().getProjectTriggers().some((t) => t.getHandlerFunction() === 'pushDataTick'))
    APP_().newTrigger('pushDataTick').timeBased().everyMinutes(1).create();
  MEMO_ = {};
  if (!dataLive_(ss)) {
    ui.alert(
      'Almost there',
      'Paste the team-data Worker address into Settings › Data service address. Then copy the Data service secret from Apps Script › Project Settings › Script properties into the Worker (DATA_SECRET_' +
        space_(ss).toUpperCase() +
        '). Then run this again.',
      ui.ButtonSet.OK
    );
    return;
  }
  try {
    const r = pushData_(true);
    ui.alert(
      'Fast loading is on',
      'Sent ' +
        r.people +
        " people's data (" +
        r.kb +
        ' KB) in ' +
        (r.ms / 1000).toFixed(1) +
        's. From now on the app loads from Cloudflare, and changes reach it within about a minute.',
      ui.ButtonSet.OK
    );
  } catch (e) {
    ui.alert("Fast loading isn't working yet", String(e.message || e), ui.ButtonSet.OK);
  }
}

/* ============================================================
   Invite links: a manager adds someone (a name is enough) and sends them their link. The person opens it, types their
   phone number and email, and that creates their account: their code is the last 4 digits of their phone, and they're
   signed in. Each link works once – using it changes the person's sign-in version, which also retires the link
   (the Team screen then shows a fresh one, which lets them set it up again if they need to).
   ============================================================ */
function phoneCode_(phone) {
  const d = String(phone || '')
    .replace(/\D/g, '')
    .replace(/^1(?=\d{10}$)/, '');
  if (d.length < 10) throw new Error('Type the whole phone number, area code first');
  return d.slice(-4);
}
function inviteKey_(r) {
  const sig = Utilities.computeHmacSha256Signature(
    ['invite', r[6], Number(r[7]) || 1].join('|'),
    PROPS_().getProperty('SECRET') || 'x'
  )
    .map((b) => ('0' + ((b + 256) % 256).toString(16)).slice(-2))
    .join('')
    .slice(0, 24);
  return String(r[6]) + '.' + sig;
}
function inviteRow_(ss, invite) {
  const id = String(invite || '').split('.')[0],
    rows = vals_(ss.getSheetByName('Users')),
    i = rows.findIndex((r) => String(r[6]) === id && id);
  if (i < 0 || !truthy_(rows[i][3]) || inviteKey_(rows[i]) !== String(invite))
    throw new Error(
      'This invite link has already been used or replaced. Already set up? Sign in with your first name and the last 4 digits of your phone. Otherwise ask a manager for a new link.'
    );
  return { r: rows[i], row: i + 2 };
}
function joinInfo_(invite) {
  const ss = SpreadsheetApp.getActive(),
    { r } = inviteRow_(ss, invite);
  return {
    ok: true,
    name: String(r[0]).trim(),
    first: String(r[0]).trim().split(' ')[0],
    shop: setting_(ss, 'Shop name') || 'Team',
  };
}
function join_(invite, phone, email) {
  const ss = SpreadsheetApp.getActive(),
    cache = CACHE_();
  if (Number(cache.get('join_all') || 0) >= 30) throw new Error('Too many tries. Wait an hour and try again.');
  cache.put('join_all', String(Number(cache.get('join_all') || 0) + 1), 3600);
  const code = phoneCode_(phone),
    mail = clean_(email, 120);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) throw new Error('Type your email address');
  const lock = LOCK_();
  lock.waitLock(15000);
  try {
    const { r, row } = inviteRow_(ss, invite),
      sh = ss.getSheetByName('Users'),
      ver = (Number(r[7]) || 1) + 1;
    sh.getRange(row, 3).setNumberFormat('@').setValue(code);
    sh.getRange(row, 5, 1, 2).setValues([[clean_(phone, 40), mail]]);
    sh.getRange(row, 8).setValue(ver);
    SpreadsheetApp.flush();
    dirty_('Users');
    ss.getSheetByName('Audit') &&
      ss.getSheetByName('Audit').appendRow([new Date(), String(r[0]), 'Set up their account from an invite link']);
    const issued = String(Date.now()),
      r2 = r.slice();
    r2[2] = code;
    r2[7] = ver;
    return {
      ok: true,
      token: 'T.' + r[6] + '.' + issued + '.' + sig_(r2, issued),
      name: String(r[0]),
      role: role_(r[1]),
      code,
    };
  } finally {
    lock.releaseLock();
  }
}

/* ============================================================
   Payroll
   - The "Payroll timesheet" tab in this sheet always shows the current pay period's punches, one row per punch:
     date, employee (as the payroll workbook spells them), shift type and time worked – refreshed every 30 minutes.
   - When a pay period ends, a copy of the payroll template (Settings › Payroll template) is made in the Payroll folder,
     with Setup's start date set, the Timesheet filled from the punches and the Daily Tip Pool left blank for tips.
   Uses the pay period settings (Pay period, Pay period starts on).
   ============================================================ */
/* ----- clock-in types: what someone is clocking in for (Barista, Lead, Training…) ----- */
const CT_DEFAULTS_ = {
  Staff: 'Barista, Training, Meeting',
  Lead: 'Lead, Admin, Training, Meeting',
  Manager: 'Manager, Admin, Training, Meeting',
};
function clockTypeSets_(ss) {
  const one = (label, role) => {
    const t = splitList_(setting_(ss, label));
    return t.length ? t : splitList_(CT_DEFAULTS_[role]);
  };
  return {
    Staff: one('Clock-in types for staff', 'Staff'),
    Lead: one('Clock-in types for leads', 'Lead'),
    Manager: one('Clock-in types for managers', 'Manager'),
  };
}
/** Everything one person may clock in as: their role's list, then the extras a manager gave them. */
function clockTypesFor_(ss, u) {
  if (!u || isShop_(u)) return [];
  const base = clockTypeSets_(ss)[role_(u[1])] || clockTypeSets_(ss).Staff,
    out = base.slice();
  splitList_(u[15]).forEach((x) => {
    if (!out.some((y) => y.toLowerCase() === x.toLowerCase())) out.push(x);
  });
  return out;
}
/** Can this person be scheduled as this shift type? A type that belongs to a role's clock-in list (Barista, Lead,
   Manager…) is only for people who can clock in as it; a position no role owns (Register, Bar…) is open to everyone.
   Returns the reason it can't, or ''. */
function posNotFor_(ss, u, pos) {
  const k = String(pos || '').trim().toLowerCase();
  if (!k || !u) return '';
  if (clockTypesFor_(ss, u).some((t) => t.toLowerCase() === k)) return '';
  const sets = clockTypeSets_(ss),
    owner = ['Manager', 'Lead', 'Staff'].find((r) => sets[r].some((t) => t.toLowerCase() === k));
  if (!owner) return '';
  return String(u[0]) + ' is ' + (role_(u[1]) === 'Staff' ? 'staff' : 'a ' + role_(u[1])) + ', so they can’t be scheduled as ' + String(pos).trim() + '. To allow it, add it to their clock-in types in Team › Edit.';
}
/** The payroll shift type a clock-in type counts as (blank = the usual payroll type). */
function clockPayType_(ss, label) {
  const k = String(label || '')
    .trim()
    .toLowerCase();
  if (!k) return '';
  const m = String(setting_(ss, 'Clock-in types for payroll') || CT_DEFAULTS_PAY_)
    .split(',')
    .map((x) => x.split('=').map((y) => y.trim()))
    .find((x) => x.length === 2 && x[0].toLowerCase() === k);
  return punchType_(ss, m ? m[1] : label);
}
const CT_DEFAULTS_PAY_ = 'Barista = Regular Shift, Lead = Regular Shift, Manager = Admin';
function shiftTypes_(ss) {
  const t = splitList_(setting_(ss, 'Shift types'));
  return t.length ? t : ['Regular Shift', 'Training', 'Meeting', 'Admin'];
}
function punchType_(ss, v) {
  const t = shiftTypes_(ss),
    k = String(v || '').trim();
  return !k || k === t[0] ? '' : t.find((x) => x.toLowerCase() === k.toLowerCase()) || '';
}
/** Meal and rest break rules (Settings, kept to state law by Setup.gs): hours before a meal, its minutes, paid rest minutes per 4 hours. */
function breakRules_(ss) {
  if (MEMO_.breaks) return MEMO_.breaks;
  const n = (l) => Number(String(setting_(ss, l) || '').replace(/[^\d.]/g, '')) || 0;
  return (MEMO_.breaks = { meal: n('Meal break after (hours)'), mealMin: n('Meal break length (minutes)') || 30, rest: n('Paid rest break (minutes per 4 hours)') });
}
/** This shop's pay period rule: { kind: week | biweek | days | semi | month, start, len, split }. */
function payRule_(ss) {
  const v = String(setting_(ss, 'Pay period') || ''),
    tz = ss.getSpreadsheetTimeZone(),
    start = ymd_((rv_(ss, 'Settings').find((x) => String(x[0]).trim() === 'Pay period starts on') || [])[1], tz) || '';
  const kind = /custom|days/i.test(v)
    ? 'days'
    : /month/i.test(v) && !/twice|semi/i.test(v)
      ? 'month'
      : /twice|semi/i.test(v)
        ? 'semi'
        : /week/i.test(v) && !/2|two|bi/i.test(v)
          ? 'week'
          : 'biweek';
  return {
    kind,
    start: /^\d{4}-\d\d-\d\d$/.test(start) ? start : '',
    len: Math.min(62, Math.max(1, Math.round(Number(setting_(ss, 'Pay period length (days)')) || 14))),
    split: Math.min(27, Math.max(1, Math.round(Number(setting_(ss, 'Pay period split day')) || 15))),
  };
}
/** [first day, last day] of the pay period ymd falls in. The app has the same rules in periodOf(). */
function payPeriod_(ss, ymd) {
  return ppRange_(payRule_(ss), ymd);
}
function ppRange_(P, ymd) {
  const [y, m, d] = ymd.split('-').map(Number),
    last = (yy, mm) => new Date(yy, mm, 0).getDate(),
    iso = (yy, mm, dd) => {
      const t = new Date(Date.UTC(yy, mm - 1, dd));
      return t.getUTCFullYear() + '-' + pad_(t.getUTCMonth() + 1) + '-' + pad_(t.getUTCDate());
    };
  if (P.kind === 'semi') {
    const ym = ymd.slice(0, 8);
    return d <= P.split ? [ym + '01', ym + pad_(P.split)] : [ym + pad_(P.split + 1), ym + pad_(last(y, m))];
  }
  if (P.kind === 'month') {
    // starts on the same day of the month as "Pay period starts on" (the 1st when blank); short months use their last day
    const want = P.start ? Number(P.start.slice(8, 10)) : 1,
      dayIn = (yy, mm) => Math.min(want, last(yy, mm));
    let sy = y,
      sm = m;
    if (d < dayIn(y, m)) {
      sm = m - 1;
      if (sm < 1) {
        sm = 12;
        sy = y - 1;
      }
    }
    const from = iso(sy, sm, dayIn(sy, sm)),
      ny = sm === 12 ? sy + 1 : sy,
      nm = sm === 12 ? 1 : sm + 1;
    return [from, addDays_(iso(ny, nm, dayIn(ny, nm)), -1)];
  }
  const len = P.kind === 'week' ? 7 : P.kind === 'days' ? P.len : 14,
    anchor = P.start || '2026-01-05',
    off = ((daysBetween_(anchor, ymd) % len) + len) % len,
    from = addDays_(ymd, -off);
  return [from, addDays_(from, len - 1)];
}
function daysBetween_(a, b) {
  const p = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((p(b) - p(a)) / 864e5);
}
function driveId_2(v) {
  const m = String(v || '').match(/[-\w]{25,}/);
  return m ? m[0] : '';
}
/** Payroll names (Setup › Employee Name in the template), cached for 6 hours. */
function payrollNames_(ss) {
  const id = driveId_2(setting_(ss, 'Payroll template'));
  if (!id) return [];
  const c = CACHE_(),
    k = 'PAYNAMES:' + id,
    hit = c.get(k);
  if (hit) return JSON.parse(hit);
  const names = SpreadsheetApp.openById(id)
    .getSheetByName('Setup')
    .getRange('B9:B29')
    .getValues()
    .map((r) => String(r[0]).trim())
    .filter(Boolean);
  c.put(k, JSON.stringify(names), 21600);
  return names;
}
/** App name → payroll name: same name (any case), else the only payroll name with the same last name. */
function payName_(name, names) {
  const n = String(name).trim(),
    lc = n.toLowerCase(),
    last = lc.split(/\s+/).pop();
  const exact = names.find((x) => x.toLowerCase() === lc);
  if (exact) return exact;
  const sameLast = names.filter((x) => x.toLowerCase().split(/\s+/).pop() === last);
  if (sameLast.length === 1) return sameLast[0];
  return n;
}
function payrollRows_(ss, from, to, raw, cached) {
  const read = (n, tail) => (cached ? rv_(ss, n, tail) : vals_(ss.getSheetByName(n))); // cached: normal app loads; payroll itself always reads the sheet
  const tz = ss.getSpreadsheetTimeZone(),
    names = (() => {
      if (raw) return []; // the app's own names (More › Payroll)
      try {
        return payrollNames_(ss);
      } catch (e) {
        return [];
      }
    })(),
    types = shiftTypes_(ss);
  const shifts = {};
  read('Shifts').forEach((r) => {
    const o = pubObj_(r, tz);
    if (o && o.id) shifts[o.id] = o;
  });
  const rows = [],
    open = [],
    openAt = [],
    unknown = {};
  read('Time clock', cached === 'tail' ? 2500 : 0).forEach((r) => {
    if (!r[0] || !r[1]) return;
    const date = ymd_(r[2], tz);
    if (!date || date < from || date > to) return;
    const tIn = r[3] instanceof Date ? r[3] : r[3] ? new Date(r[3]) : null,
      tOut = r[4] instanceof Date ? r[4] : r[4] ? new Date(r[4]) : null;
    if (!tIn || !tOut || isNaN(tIn) || isNaN(tOut)) {
      open.push(String(r[1]).trim() + ' ' + date);
      openAt.push({ name: String(r[1]).trim(), date, id: String(r[0]) });
      return;
    }
    const missed = Math.max(0, Number(r[12]) || 0),
      restMin = breakRules_(ss).rest || 10,
      mins = Math.max(0, Math.round((tOut - tIn) / 6e4)) + missed * restMin, // a missed paid rest break is paid as extra time
      sh = shifts[String(r[5] || '')];
    const type =
      String(r[10] || '').trim() ||
      (sh && types.find((t) => t.toLowerCase() === String(sh.position || '').toLowerCase())) ||
      types[0];
    const pname = payName_(String(r[1]).trim(), names);
    if (names.length && names.indexOf(pname) < 0) unknown[pname] = 1;
    rows.push({
      date,
      name: pname,
      type,
      hm: Math.floor(mins / 60) + ':' + pad_(mins % 60),
      hours: Math.round(mins / 6) / 10,
      mins,
      id: String(r[0]),
      tIn,
      tOut,
      note: String(r[8] || '') + (missed ? (r[8] ? ' · ' : '') + 'Includes ' + missed * restMin + ' min for missed rest breaks' : ''),
    });
  });
  rows.sort((a, b) => (a.date + a.name + a.tIn.getTime()).localeCompare(b.date + b.name + b.tIn.getTime()));
  return { rows, open, openAt, unknown: Object.keys(unknown) };
}
/** The "Payroll timesheet" tab: this pay period, rebuilt from the Time clock. */
function payrollTab_(ss) {
  const tz = ss.getSpreadsheetTimeZone(),
    today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    [from, to] = payPeriod_(ss, today),
    P = payrollRows_(ss, from, to);
  let sh = ss.getSheetByName('Payroll timesheet');
  if (!sh) {
    sh = ss.insertSheet('Payroll timesheet');
    sh.setTabColor('#1E5662');
  }
  sh.clearContents();
  const notes = []
    .concat(P.open.length ? ['Not counted yet (no clock-out): ' + P.open.join(', ')] : [])
    .concat(P.unknown.length ? ["Not in the payroll template's Setup list: " + P.unknown.join(', ')] : []);
  sh.getRange(1, 1, 2, 1).setValues([
    ['Payroll timesheet · pay period ' + longDay_(from) + ' – ' + longDay_(to)],
    [
      "Filled in from the app's time clock · updated " +
        Utilities.formatDate(new Date(), tz, 'EEE M/d h:mm a') +
        (notes.length ? ' · ' + notes.join(' · ') : ''),
    ],
  ]);
  sh.getRange(1, 1).setFontWeight('bold').setFontSize(13);
  sh.getRange(3, 1, 1, 8).setValues([
    ['Date', 'Employee', 'Shift Type', 'Time Worked (H:MM)', 'Hours', 'In', 'Out', 'Note'],
  ]);
  head_(sh, 8);
  sh.setFrozenRows(3);
  if (P.rows.length) {
    const d = (s) => Utilities.parseDate(s, tz, 'yyyy-MM-dd');
    sh.getRange(4, 4, P.rows.length, 1).setNumberFormat('@');
    sh.getRange(4, 1, P.rows.length, 8).setValues(
      P.rows.map((x) => [d(x.date), x.name, x.type, x.hm, x.hours, x.tIn, x.tOut, x.note])
    );
    sh.getRange(4, 1, P.rows.length, 1).setNumberFormat('ddd mm/dd/yyyy');
    sh.getRange(4, 6, P.rows.length, 2).setNumberFormat('h:mm am/pm');
    sh.getRange(4, 5, P.rows.length, 1).setNumberFormat('0.00');
    sh.getRange(4 + P.rows.length + 1, 4, 1, 2).setValues([['Total', P.rows.reduce((a, x) => a + x.hours, 0)]]);
  }
  return { from, to, rows: P.rows.length };
}
/** A copy of the payroll template for from..to, filled in. Remembers the file so it is made only once per pay period. */
function payrollMake_(ss, from, to, again) {
  const props = PROPS_(),
    key = 'PAYROLL_' + from,
    had = props.getProperty(key);
  const tplId = driveId_2(setting_(ss, 'Payroll template')),
    folderId =
      driveId_2(setting_(ss, 'Payroll folder')) ||
      (tplId && typeof shopFolder_ === 'function' ? shopFolder_(ss, 'Payroll folder', 'Payroll') : '');
  if (!tplId || !folderId) throw new Error('Fill in Settings › Payroll template and Payroll folder first.');
  const tz = ss.getSpreadsheetTimeZone(),
    P = payrollRows_(ss, from, to),
    md = (s) => s.slice(5, 7) + '/' + s.slice(8, 10);
  let file;
  if (had && again) {
    try {
      file = DriveApp.getFileById(had);
      if (file.isTrashed()) file = null;
    } catch (e) {
      file = null;
    }
  }
  if (!file)
    file = DriveApp.getFileById(tplId).makeCopy(
      'Team_Timesheet_Tip Outs_' +
        md(from) +
        '-' +
        md(to) +
        '/' +
        to.slice(2, 4) +
        (setting_(ss, 'Location key') && setting_(ss, 'Location key') !== 'peregrine'
          ? ' (' + setting_(ss, 'Location key') + ')'
          : ''),
      DriveApp.getFolderById(folderId)
    );
  const x = SpreadsheetApp.openById(file.getId()),
    ts = x.getSheetByName('Timesheet'),
    setup = x.getSheetByName('Setup'),
    last = 312;
  setup.getRange('C4').setValue(Utilities.parseDate(from, tz, 'yyyy-MM-dd'));
  ts.getRange(4, 1, last - 3, 4).clearContent();
  if (!(had && again)) x.getSheetByName('Daily Tip Pool').getRange('C6:C19').clearContent(); // a new workbook starts with no tips; a rebuild keeps what was typed
  {
    // tips entered in the app (More › Payroll › Tips) go in; days without an app entry keep what the workbook has
    const tp = payTips_(ss, from, to),
      days = Math.min(14, daysBetween_(from, to) + 1),
      cell = x.getSheetByName('Daily Tip Pool').getRange(6, 3, days, 1),
      cur = cell.getValues();
    if (Object.keys(tp).length) cell.setValues(cur.map((c, k) => [addDays_(from, k) in tp ? tp[addDays_(from, k)] : c[0]]));
  }
  const rows = P.rows.slice(0, last - 3);
  // The Employee and Shift Type dropdowns reject anything not on Setup's lists, which made the whole workbook fail
  // for one new hire. Let them through as flagged cells instead: the warning in A2 says who to add (with their rate).
  [2, 3].forEach((c) => {
    try {
      const rg = ts.getRange(4, c, last - 3, 1),
        rule = rg.getDataValidation();
      if (rule && !rule.getAllowInvalid()) rg.setDataValidation(rule.copy().setAllowInvalid(true).build());
    } catch (e) {}
  });
  if (rows.length) {
    ts.getRange(4, 4, rows.length, 1).setNumberFormat('@');
    ts.getRange(4, 1, rows.length, 4).setValues(
      rows.map((r) => [Utilities.parseDate(r.date, tz, 'yyyy-MM-dd'), r.name, r.type, r.hm])
    );
  }
  // every row computes its hours and pay per hour (blank rows stay blank), and every Summary row adds up tips the same way
  ts.getRange(4, 5, last - 3, 1).setFormulaR1C1(
    '=IFERROR(IF(RC[-1]="","",VALUE(LEFT(RC[-1],FIND(":",RC[-1])-1))+VALUE(MID(RC[-1],FIND(":",RC[-1])+1,LEN(RC[-1])))/60),"")'
  );
  ts.getRange(4, 13, last - 3, 1).setFormulaR1C1('=IFERROR(IF(RC5="","",RC12/RC5),"")');
  const sm = x.getSheetByName('Summary');
  sm.getRange('F5:F18').setFormulaR1C1(sm.getRange('F5').getFormulaR1C1());
  const warn = []
    .concat(P.open.length ? ['No clock-out (not counted): ' + P.open.join(', ')] : [])
    .concat(P.unknown.length ? ['Add to the employee list above (with their rate): ' + P.unknown.join(', ')] : [])
    .concat(
      P.rows.length > rows.length
        ? ['More punches than Timesheet rows – ' + (P.rows.length - rows.length) + ' left out']
        : []
    );
  try {
    trPayroll_(ss, x, from); // food handler and other reimbursements for this pay period
  } catch (e) {
    warn.push("Reimbursements couldn't be added: " + e.message);
  }
  ts.getRange('A2').setValue(warn.length ? '⚠ ' + warn.join(' · ') : '');
  props.setProperty(key, file.getId());
  return { url: x.getUrl(), rows: rows.length, warn };
}
/** Every 15 minutes (from the reminders trigger): refresh the tab at most every 30 minutes, and make the workbook for a pay period that just ended. */
function payrollTick_(ss, force) {
  const props = PROPS_(),
    now = Date.now();
  if (force || now - Number(props.getProperty('PAYROLL_TAB_AT') || 0) > 30 * 60000) {
    payrollTab_(ss);
    props.setProperty('PAYROLL_TAB_AT', String(now));
  }
  if (!driveId_2(setting_(ss, 'Payroll template')) || !driveId_2(setting_(ss, 'Payroll folder'))) return;
  const tz = ss.getSpreadsheetTimeZone(),
    today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    cur = payPeriod_(ss, today),
    prev = payPeriod_(ss, addDays_(cur[0], -1));
  const since = props.getProperty('PAYROLL_SINCE') || (props.setProperty('PAYROLL_SINCE', cur[0]), cur[0]); // never back-fill periods from before this was turned on
  if (
    prev[0] >= since &&
    !props.getProperty('PAYROLL_' + prev[0]) &&
    Utilities.formatDate(new Date(), tz, 'HH') >= '06'
  )
    payrollMake_(ss, prev[0], prev[1], false);
}
function payrollUpdateNow() {
  const ss = SpreadsheetApp.getActive(),
    r = payrollTab_(ss);
  SpreadsheetApp.getUi().alert(
    'Payroll timesheet updated',
    r.rows + ' punches for ' + longDay_(r.from) + ' – ' + longDay_(r.to) + '.',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}
function payrollMakeLast() {
  payrollMakeUi_(-1);
}
function payrollMakeCurrent() {
  payrollMakeUi_(0);
}
function payrollMakeUi_(which) {
  const ss = SpreadsheetApp.getActive(),
    ui = SpreadsheetApp.getUi(),
    tz = ss.getSpreadsheetTimeZone(),
    today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  let [from, to] = payPeriod_(ss, today);
  if (which < 0) [from, to] = payPeriod_(ss, addDays_(from, -1));
  try {
    const r = payrollMake_(ss, from, to, true);
    ui.alert(
      'Payroll workbook ready',
      longDay_(from) +
        ' – ' +
        longDay_(to) +
        ': ' +
        r.rows +
        ' punches.' +
        (r.warn.length ? '\n\n' + r.warn.join('\n') : '') +
        '\n\n' +
        r.url,
      ui.ButtonSet.OK
    );
  } catch (e) {
    ui.alert("Couldn't make the payroll workbook", String(e.message || e), ui.ButtonSet.OK);
  }
}

/* ============================================================
   Payroll in the app (More › Payroll, managers only)
   Does everything the payroll workbook does, straight from the time clock:
   - each punch: hours × the person's wage (Users › Hourly wage) = regular pay
   - the day's tip pool (Tip pool tab, typed in the app) is split among that day's tipped shifts by hours worked.
     A shift is tipped when its type is one of Settings › Tipped shift types and the person isn't marked "never gets tips".
   - top-up: someone with a "min pay per tipped hour incl. tips" gets topped up to it on their tipped hours
   - overtime (the workbook had none): hours past Settings › Overtime after (a day, then a week, Mon–Sun) get the extra
     half (Overtime rate − 1) of their wage on top
   - reimbursements for the pay period, and a check that every tip dollar entered was paid out
   - salaried people (Users › Payroll: salary per year): the year's salary split evenly over the year's pay periods
     instead of hours × wage, no overtime (treated as exempt), no top-up. Their hours still show; tips follow the same rules.
   ============================================================ */
function payTipTypes_(ss) {
  const t = splitList_(setting_(ss, 'Tipped shift types'));
  return (t.length ? t : [shiftTypes_(ss)[0]]).map((x) => x.toLowerCase());
}
function payMonday_(ymd) {
  const [y, m, d] = ymd.split('-').map(Number),
    dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return addDays_(ymd, -((dow + 6) % 7));
}
/** The numbers a pay period's run keeps: pay per person, and wages per day (top-ups spread over each person's tipped
    shifts by hours; salaries spread evenly over every day of the period). Tips are kept but never counted as labor. */
function payRunSnap_(D) {
  const r2 = (x) => Math.round(x * 100) / 100,
    byName = {},
    days = {};
  D.people.forEach((p) => (byName[p.name] = p));
  for (let d = D.from; d <= D.to; d = addDays_(d, 1)) days[d] = { h: 0, hourly: 0, sal: 0, tips: 0 };
  D.rows.forEach((x) => {
    const p = byName[x.name],
      y = days[x.date];
    if (!y) return;
    y.h += x.h;
    y.hourly += x.reg + x.otPay + (p && p.topUp && x.tipped && p.tippedH ? (x.h / p.tippedH) * p.topUp : 0);
    y.tips += x.tip;
  });
  const n = Object.keys(days).length || 1,
    sal = D.people.reduce((a, p) => a + (p.salary || 0), 0);
  Object.keys(days).forEach((d) => {
    const y = days[d];
    y.sal = sal / n;
    ['h', 'hourly', 'sal', 'tips'].forEach((k) => (y[k] = Math.round(y[k] * 1000) / 1000));
  });
  return {
    from: D.from,
    to: D.to,
    days,
    people: D.people.map((p) => ({ name: p.name, hours: p.hours, tippedH: p.tippedH, otH: p.otH, rate: p.rate, salary: p.salary, reg: p.reg, otPay: p.otPay, tips: p.tips, topUp: p.topUp, pay: p.pay, reimb: p.reimb, payout: p.payout })),
    totals: { hourly: r2(D.totals.reg + D.totals.otPay + D.totals.topUp), salary: r2(sal), tips: r2(D.totals.tips), pay: r2(D.totals.pay), payout: r2(D.totals.payout), hours: D.totals.hours },
  };
}
/** The saved run for the pay period starting on `from`, or null. */
function payRunGet_(ss, from) {
  const sh = ss.getSheetByName('Payroll runs');
  if (!sh) return null;
  const tz = ss.getSpreadsheetTimeZone(),
    r = vals_(sh).find((x) => ymd_(x[0], tz) === from);
  if (!r) return null;
  try {
    const s = JSON.parse(String(r[8] || '{}'));
    s.by = String(r[2] || '');
    s.at = toIso_(r[3]);
    return s.totals ? s : null;
  } catch (e) {
    return null;
  }
}
/** { 'yyyy-MM-dd': tips } from the Tip pool tab for from..to. */
function payTips_(ss, from, to) {
  const sh = ss.getSheetByName('Tip pool'),
    tz = ss.getSpreadsheetTimeZone(),
    out = {};
  if (!sh) return out;
  vals_(sh).forEach((r) => {
    const d = ymd_(r[0], tz),
      v = String(r[1]).trim();
    if (d && d >= from && d <= to && v !== '') out[d] = Math.round((Number(v.replace(/[$,\s]/g, '')) || 0) * 100) / 100;
  });
  return out;
}
/** Estimated tips per person per day, split the way payroll splits them (by hours over the day's tipped shifts).
    { name: { 'yyyy-MM-dd': amount, or null when that day's tips aren't in yet } }. Managers get everyone; anyone else only themselves. */
function tipShares_(ss, me, from, to, cached) {
  const k = 'Time clock#tips|' + from + '|' + to; // the fast-loading copy builds everyone's data in one run: worked out once
  const all =
    MEMO_[k] ||
    (MEMO_[k] = (() => {
      const people = payPeople_(ss),
        types = payTipTypes_(ss),
        pool = payTips_(ss, from, to),
        hours = {},
        out = {};
      const rows = payrollRows_(ss, from, to, true, cached).rows.filter((r) => {
        const u = people[r.name.toLowerCase()];
        return !(u && u.never) && types.indexOf(String(r.type).toLowerCase()) >= 0;
      });
      rows.forEach((r) => (hours[r.date] = (hours[r.date] || 0) + r.mins));
      rows.forEach((r) => {
        const u = people[r.name.toLowerCase()],
          n = u ? u.name : r.name,
          o = (out[n] = out[n] || {});
        if (!(r.date in pool)) o[r.date] = null;
        else o[r.date] = (o[r.date] || 0) + (hours[r.date] > 0 ? (r.mins / hours[r.date]) * pool[r.date] : 0);
      });
      Object.keys(out).forEach((n) =>
        Object.keys(out[n]).forEach((d) => out[n][d] != null && (out[n][d] = Math.round(out[n][d] * 10000) / 10000))
      );
      return out;
    })());
  if (me.role === 'Manager') return all;
  const mine = {};
  if (all[me.name]) mine[me.name] = all[me.name];
  return mine;
}
/** Active people (not the shop iPad) with what payroll needs. Keyed by lower-case name. */
function payPeople_(ss) {
  const out = {};
  rv_(ss, 'Users').forEach((r) => {
    const n = String(r[0]).trim();
    if (!n || isShop_(r)) return;
    out[n.toLowerCase()] = {
      name: n,
      role: role_(r[1]),
      active: truthy_(r[3]),
      wage: Number(r[10]) || 0,
      minPay: Number(r[16]) || 0,
      never: truthy_(r[17]),
      salary: Number(String(r[18] == null ? '' : r[18]).replace(/[$,\s]/g, '')) || 0,
    };
  });
  return out;
}
/** Once: bring "min pay incl. tips" and "never tipped" over from the payroll template's Setup tab. */
function payImport_(ss) {
  const props = PROPS_();
  if (props.getProperty('PAY_IMPORTED')) return;
  props.setProperty('PAY_IMPORTED', String(Date.now()));
  const sh = ss.getSheetByName('Users'),
    rows = vals_(sh);
  if (rows.some((r) => String(r[16] || '').trim() !== '' || String(r[17] || '').trim() !== '')) return; // already set in the app
  const id = driveId_2(setting_(ss, 'Payroll template'));
  if (!id) return;
  let tpl;
  try {
    tpl = SpreadsheetApp.openById(id).getSheetByName('Setup').getRange('B9:E28').getValues();
  } catch (e) {
    return;
  }
  if (sh.getLastColumn() < TABS.Users.length) buildTab_(ss, 'Users');
  const appNames = rows.map((r) => String(r[0]).trim()).filter(Boolean);
  let n = 0;
  tpl.forEach((t) => {
    const tn = String(t[0]).trim(),
      min = Number(t[2]) || 0,
      never = /^yes$/i.test(String(t[3]).trim());
    if (!tn || (!min && !never)) return;
    const an = payName_(tn, appNames),
      i = rows.findIndex((r) => String(r[0]).trim() === an);
    if (i < 0) return;
    sh.getRange(i + 2, 17, 1, 2).setValues([[min || '', never]]);
    n++;
  });
  if (n) dirty_('Users');
}
/** The whole pay period, worked out. */
function payReport_(ss, date) {
  const tz = ss.getSpreadsheetTimeZone(),
    today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    [from, to] = payPeriod_(ss, /^\d{4}-\d\d-\d\d$/.test(date) ? date : today),
    wkFrom = payMonday_(from),
    wkTo = addDays_(payMonday_(to), 6); // whole Mon–Sun weeks, so overtime lands where it belongs
  try {
    payImport_(ss);
  } catch (e) {}
  const people = payPeople_(ss),
    tipTypes = payTipTypes_(ss),
    num = (k, d) => Number(setting_(ss, k)) || d,
    OT = { week: num('Overtime after (hours a week)', 40), day: Number(setting_(ss, 'Overtime after (hours a day)')) || 0, rate: num('Overtime rate', 1.5) },
    P = payrollRows_(ss, wkFrom, wkTo, true),
    r2 = (x) => Math.round(x * 100) / 100;
  // each punch
  const all = P.rows.map((r) => {
    const u = people[r.name.toLowerCase()] || null,
      h = r.mins / 60;
    return {
      id: r.id,
      date: r.date,
      name: u ? u.name : r.name,
      type: r.type,
      h,
      hm: r.hm,
      at: r.tIn.getTime(),
      in: r.tIn.toISOString(),
      out: r.tOut.toISOString(),
      note: r.note,
      rate: u && !u.salary ? u.wage : 0,
      salaried: !!(u && u.salary),
      tipped: !(u && u.never) && tipTypes.indexOf(String(r.type).toLowerCase()) >= 0,
      ot: 0,
    };
  });
  // overtime: daily first (where the state has it), then weekly on the hours that weren't already overtime
  const byWeek = {};
  all.forEach((x) => {
    const k = x.name + '|' + payMonday_(x.date);
    (byWeek[k] = byWeek[k] || []).push(x);
  });
  Object.keys(byWeek).forEach((k) => {
    let reg = 0;
    const day = {};
    byWeek[k]
      .sort((a, b) => a.at - b.at)
      .forEach((x) => {
        const dAcc = day[x.date] || 0,
          dOver = OT.day ? Math.max(0, Math.min(x.h, dAcc + x.h - OT.day)) : 0,
          rest = x.h - dOver,
          inReg = Math.max(0, Math.min(rest, OT.week - reg));
        day[x.date] = dAcc + x.h;
        reg += inReg;
        x.ot = x.salaried ? 0 : x.h - inReg; // salaried: exempt, no overtime
      });
  });
  const rows = all.filter((x) => x.date >= from && x.date <= to).sort((a, b) => a.at - b.at);
  // tips
  const tips = payTips_(ss, from, to),
    pos = {};
  const sales = ss.getSheetByName('Sales');
  if (sales)
    vals_(sales).forEach((r) => {
      const d = ymd_(r[0], tz);
      if (d && d >= from && d <= to && String(r[6]).trim() !== '') pos[d] = Number(r[6]) || 0;
    });
  const tippedH = {},
    workedH = {};
  rows.forEach((x) => {
    workedH[x.date] = (workedH[x.date] || 0) + x.h;
    if (x.tipped) tippedH[x.date] = (tippedH[x.date] || 0) + x.h;
  });
  rows.forEach((x) => {
    x.reg = x.h * x.rate;
    x.otPay = x.ot * x.rate * Math.max(0, OT.rate - 1);
    x.tip = x.tipped && tippedH[x.date] > 0 ? (x.h / tippedH[x.date]) * (tips[x.date] || 0) : 0;
    x.total = x.reg + x.otPay + x.tip;
  });
  const days = [];
  for (let d = from; d <= to; d = addDays_(d, 1))
    days.push({
      date: d,
      tips: d in tips ? tips[d] : null,
      pos: d in pos ? pos[d] : null,
      tippedH: Math.round((tippedH[d] || 0) * 100) / 100,
      workedH: Math.round((workedH[d] || 0) * 100) / 100,
    });
  // reimbursements for this pay period
  const reimb = [];
  const rs = ss.getSheetByName('Reimbursements');
  if (rs)
    vals_(rs).forEach((r) => {
      if (ymd_(r[4], tz) === from && String(r[6]) !== 'Voided' && String(r[1]).trim())
        reimb.push({ name: String(r[1]).trim(), type: String(r[2]), amount: Number(r[3]) || 0, status: String(r[6] || '') });
    });
  // per person
  const per = {};
  const get = (n) => {
    const u = people[n.toLowerCase()];
    return (per[n] = per[n] || {
      name: n,
      rate: u ? u.wage : 0,
      minPay: u ? u.minPay : 0,
      never: !!(u && u.never),
      salaryYear: u ? u.salary : 0,
      salary: 0,
      hours: 0,
      tippedH: 0,
      reg: 0,
      tippedReg: 0,
      otH: 0,
      otPay: 0,
      tips: 0,
      topUp: 0,
      reimb: 0,
      shifts: 0,
    });
  };
  rows.forEach((x) => {
    const p = get(x.name);
    p.shifts++;
    p.hours += x.h;
    p.reg += x.reg;
    p.otH += x.ot;
    p.otPay += x.otPay;
    p.tips += x.tip;
    if (x.tipped) {
      p.tippedH += x.h;
      p.tippedReg += x.reg;
    }
  });
  // salaried people are paid every pay period, worked or not: the year's salary over the year's pay periods
  const rule = payRule_(ss),
    perYear = { week: 52, biweek: 26, semi: 24, month: 12 }[rule.kind] || 365 / (rule.len || 14);
  Object.keys(people).forEach((k) => {
    const u = people[k];
    if (u.active && u.salary > 0) get(u.name).salary = u.salary / perYear;
  });
  reimb.forEach((r) => (get(people[r.name.toLowerCase()] ? people[r.name.toLowerCase()].name : r.name).reimb += r.amount));
  const list = Object.keys(per)
    .map((n) => {
      const p = per[n];
      p.topUp = !p.salaryYear && p.minPay > 0 && p.tippedH > 0 ? Math.max(0, p.minPay * p.tippedH - (p.tippedReg + p.tips)) : 0;
      p.pay = p.salary + p.reg + p.otPay + p.tips + p.topUp;
      p.payout = p.pay + p.reimb;
      p.perHour = p.hours ? p.pay / p.hours : 0;
      ['hours', 'tippedH', 'otH'].forEach((k) => (p[k] = Math.round(p[k] * 1000) / 1000));
      ['salary', 'reg', 'tippedReg', 'otPay', 'tips', 'topUp', 'reimb', 'pay', 'payout', 'perHour'].forEach((k) => (p[k] = r2(p[k])));
      return p;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const sum = (k) => r2(list.reduce((a, p) => a + p[k], 0));
  const tipsIn = r2(Object.keys(tips).reduce((a, d) => a + tips[d], 0)),
    tipsOut = sum('tips');
  const wb = PROPS_().getProperty('PAYROLL_' + from);
  let wbUrl = '';
  if (wb)
    try {
      const f = DriveApp.getFileById(wb);
      if (!f.isTrashed()) wbUrl = f.getUrl();
    } catch (e) {}
  return {
    ok: true,
    from,
    to,
    today,
    ot: OT,
    tipTypes: tipTypes,
    shiftTypes: shiftTypes_(ss),
    people: list,
    rows: rows.map((x) => ({
      id: x.id,
      date: x.date,
      name: x.name,
      type: x.type,
      h: Math.round(x.h * 1000) / 1000,
      hm: x.hm,
      in: x.in,
      out: x.out,
      note: x.note,
      rate: x.rate,
      salaried: x.salaried,
      tipped: x.tipped,
      ot: Math.round(x.ot * 1000) / 1000,
      reg: r2(x.reg),
      otPay: r2(x.otPay),
      tip: r2(x.tip),
      total: r2(x.total),
    })),
    days,
    reimb,
    totals: {
      hours: Math.round(list.reduce((a, p) => a + p.hours, 0) * 100) / 100,
      tippedH: Math.round(list.reduce((a, p) => a + p.tippedH, 0) * 100) / 100,
      salary: sum('salary'),
      reg: sum('reg'),
      otH: Math.round(list.reduce((a, p) => a + p.otH, 0) * 100) / 100,
      otPay: sum('otPay'),
      tips: tipsOut,
      topUp: sum('topUp'),
      reimb: sum('reimb'),
      pay: sum('pay'),
      payout: sum('payout'),
    },
    check: { tipsIn, tipsOut, diff: r2(tipsIn - tipsOut), unsplit: days.filter((d) => d.tips > 0 && !d.tippedH).map((d) => d.date) },
    open: P.openAt.filter((o) => o.date >= from && o.date <= to),
    noRate: list.filter((p) => !p.rate && !p.salaryYear && p.hours > 0).map((p) => p.name),
    perYear: Math.round(perYear * 100) / 100,
    roster: Object.keys(people)
      .map((k) => people[k])
      .filter((u) => u.active)
      .sort((a, b) => a.name.localeCompare(b.name)),
    workbook: wbUrl,
    paid: (() => {
      const r = payRunGet_(ss, from);
      return r ? { by: r.by, at: r.at, pay: r.totals.pay, hourly: r.totals.hourly, salary: r.totals.salary } : null;
    })(),
    canWorkbook: !!driveId_2(setting_(ss, 'Payroll template')),
  };
}
/** More › Payroll: get the report, save tips, save someone's tip settings, change tipped shift types, make the workbook. */
function payroll_(token, call, args) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token);
  needCan_(me, 'pay', 'Payroll');
  // Leads with Payroll see the report and make the workbook; entering tips, pay settings and marking paid stay with managers
  if (me.role !== 'Manager' && call !== 'get' && call !== 'workbook') throw new Error('Only managers can change payroll');
  if (call === 'get') return payReport_(ss, String(args.date || ''));
  const tz = ss.getSpreadsheetTimeZone(),
    lock = LOCK_();
  lock.waitLock(25000);
  const audit = (what) => {
    if (!ss.getSheetByName('Audit')) buildTab_(ss, 'Audit');
    ss.getSheetByName('Audit').appendRow([new Date(), me.name, what]);
  };
  try {
    if (call === 'tips') {
      // args.tips: { 'yyyy-MM-dd': '123.45' | '' }
      if (!ss.getSheetByName('Tip pool')) buildTab_(ss, 'Tip pool');
      const sh = ss.getSheetByName('Tip pool'),
        rows = vals_(sh),
        T = args.tips || {},
        changed = [];
      Object.keys(T).forEach((d) => {
        if (!/^\d{4}-\d\d-\d\d$/.test(d)) return;
        const t = String(T[d] == null ? '' : T[d]).replace(/[$,\s]/g, '');
        let v = '';
        if (t !== '') {
          v = Number(t);
          if (!(v >= 0 && v < 100000)) throw new Error('Tips for ' + longDay_(d) + " don't look right: " + T[d]);
          v = Math.round(v * 100) / 100;
        }
        const i = rows.findIndex((r) => ymd_(r[0], tz) === d),
          was = i >= 0 ? String(rows[i][1]).trim() : '';
        if (String(was) === String(v) || (was !== '' && v !== '' && Number(was) === v)) return;
        if (i >= 0) sh.getRange(i + 2, 2, 1, 3).setValues([[v, me.name, new Date()]]);
        else if (v !== '') {
          sh.appendRow([Utilities.parseDate(d, tz, 'yyyy-MM-dd'), v, me.name, new Date(), '']);
          rows.push([d, v]);
        }
        changed.push(d.slice(5) + ' ' + (v === '' ? 'cleared' : '$' + v.toFixed(2)));
      });
      if (changed.length) {
        sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).setNumberFormat('ddd mm/dd/yyyy');
        sh.getRange(2, 2, Math.max(1, sh.getLastRow() - 1), 1).setNumberFormat('$#,##0.00');
        audit('Payroll tips: ' + changed.join(', '));
        dirty_('Tip pool');
      }
      return payReport_(ss, String(args.date || ''));
    }
    if (call === 'person') {
      const sh = ss.getSheetByName('Users'),
        rows = vals_(sh),
        i = rows.findIndex((r) => String(r[0]).trim() === String(args.name || '').trim());
      if (i < 0) throw new Error('That person was removed');
      if (sh.getLastColumn() < TABS.Users.length) buildTab_(ss, 'Users');
      const min = wage_(args.minPay),
        never = String(args.never) === '1',
        st = String(args.salary == null ? (rows[i][18] == null ? '' : rows[i][18]) : args.salary).replace(/[$,\s]/g, ''), // not sent = keep
        sal = st === '' ? '' : Math.round(Number(st) * 100) / 100;
      if (sal !== '' && !(sal >= 0 && sal < 10000000)) throw new Error('Salary should be dollars a year, like 52000');
      sh.getRange(i + 2, 17, 1, 3).setValues([[min, never, sal || '']]);
      sh.getRange(i + 2, 17).setNumberFormat('$#,##0.00');
      sh.getRange(i + 2, 19).setNumberFormat('$#,##0');
      audit('Payroll settings for ' + rows[i][0] + ': ' + (sal ? 'salaried' : 'hourly') + ', min pay incl. tips ' + (min ? '$' + min : 'none') + (never ? ', never gets tips' : ''));
      dirty_('Users');
      return payReport_(ss, String(args.date || ''));
    }
    if (call === 'tipTypes') {
      const all = shiftTypes_(ss),
        want = [].concat(args.types || []).map(String);
      const keep = all.filter((t) => want.indexOf(t) >= 0);
      const sh = ss.getSheetByName('Settings'),
        a = sh.getRange(1, 1, sh.getLastRow(), 1).getValues(),
        i = a.findIndex((r) => String(r[0]).trim() === 'Tipped shift types'),
        v = keep.join(', ') || 'none';
      if (i >= 0) sh.getRange(i + 1, 2).setValue(v);
      else sh.appendRow(['Tipped shift types', v, SETTINGS.find((x) => x[0] === 'Tipped shift types')[2]]);
      audit('Tipped shift types: ' + v);
      dirty_('Settings');
      return payReport_(ss, String(args.date || ''));
    }
    if (call === 'markPaid' || call === 'reopen') {
      const [from, to] = payPeriod_(ss, /^\d{4}-\d\d-\d\d$/.test(String(args.date)) ? String(args.date) : Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'));
      if (!ss.getSheetByName('Payroll runs')) buildTab_(ss, 'Payroll runs');
      const sh = ss.getSheetByName('Payroll runs'),
        i = vals_(sh).findIndex((r) => ymd_(r[0], tz) === from);
      if (call === 'reopen') {
        if (i >= 0) sh.deleteRow(i + 2);
        audit('Payroll reopened: ' + from + ' – ' + to);
      } else {
        const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
        if (today < to) throw new Error('This pay period runs until ' + longDay_(to) + ' – mark it paid on or after that day');
        const D = payReport_(ss, from),
          snap = payRunSnap_(D),
          row = [from, to, me.name, new Date(), snap.totals.hourly, snap.totals.salary, snap.totals.tips, snap.totals.pay, JSON.stringify(snap)];
        if (i >= 0) sh.getRange(i + 2, 1, 1, row.length).setValues([row]);
        else sh.appendRow(row);
        sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 2).setNumberFormat('@');
        audit('Payroll marked paid: ' + from + ' – ' + to + ' (total pay $' + snap.totals.pay.toFixed(2) + ')');
      }
      dirty_('Payroll runs');
      return payReport_(ss, from);
    }
    if (call === 'workbook') {
      const [from, to] = payPeriod_(ss, /^\d{4}-\d\d-\d\d$/.test(String(args.date)) ? String(args.date) : Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'));
      const r = payrollMake_(ss, from, to, true);
      audit('Payroll workbook for ' + from + ' – ' + to);
      return { ok: true, url: r.url, warn: r.warn };
    }
    throw new Error('Unknown payroll request');
  } finally {
    lock.releaseLock();
  }
}

/* ============================================================
   Secrets stay out of the sheet. The service secrets (push, chat, fast loading) live in this script's
   Script Properties (Apps Script › Project Settings › Script properties), where only the script's owner can see them.
   Anything typed into one of those Settings cells is moved there the next time the script runs (opening the sheet is
   enough), and the cell then just says where it went. To change a secret, type the new one into its Settings cell.
   ============================================================ */
const SECRET_SETTINGS_ = ['Push service secret', 'Chat service secret', 'Data service secret', 'Training service secret'];
const SECRET_NOTE_ = 'Hidden – in Apps Script › Project Settings › Script properties';
function secret_(ss, label, cell) {
  const props = PROPS_();
  if (cell && cell.indexOf('Hidden') !== 0) {
    // a new value typed into the sheet: move it
    props.setProperty(label, cell);
    try {
      hideSecretCell_(ss, label);
    } catch (e) {}
    return cell;
  }
  return props.getProperty(label) || '';
}
/** Opening the sheet (or any run) tidies every secret out of the Settings tab. */
function moveSecrets_(ss) {
  SECRET_SETTINGS_.forEach((l) => {
    try {
      setting_(ss, l);
    } catch (e) {}
  });
}

/* ============================================================
   Sales from SkyTab (Shift4) – the daily Lighthouse report email.
   SkyTab has no self-serve API, so Lighthouse emails a daily CSV to the Google account that owns this sheet; every hour
   this finds new ones (Settings › Sales report search), keeps a copy on the Sales import tab, and writes one row per
   business day on the Sales tab. The app shows managers sales next to labor (labor %). Columns are found by name, so
   a report with extra or reordered columns still imports; anything it can't read is kept on Sales import to fix.
   ============================================================ */
const SALES_KEYS_ = [
  // Sales tab column → words that name it in a report (first match wins)
  ['net', /^(net\s*sales|net\s*revenue|sales\s*net|total\s*net\s*sales|net\s*total)$/],
  ['gross', /^(gross\s*sales|gross\s*revenue|total\s*gross\s*sales|gross\s*total|item\s*sales|gross)$/],
  ['disc', /^(discounts?|total\s*discounts?|comps?\s*(&|and)?\s*discounts?|discounts?\s*(&|and)?\s*comps?)$/],
  ['refund', /^(refunds?|voids?|refunds?\s*(&|and|\/)?\s*voids?|voids?\s*(&|and|\/)?\s*refunds?|returns?)$/],
  ['tax', /^(tax|taxes|sales\s*tax|total\s*tax(es)?)$/],
  ['tips', /^(tips?|gratuit(y|ies)|tips?\s*(&|and|\/)?\s*gratuit(y|ies)|credit\s*(card\s*)?tips?|total\s*tips?|gross\s*tips?|(total\s*)?adjusted\s*tips?|tip\s*total|total\s*gratuit(y|ies))$/],
  [
    'checks',
    /^(checks?|tickets?|orders?|transactions?|check\s*count|ticket\s*count|order\s*count|#\s*of\s*(checks|tickets|orders)|number\s*of\s*(checks|tickets|orders|transactions))$/,
  ],
  ['guests', /^(guests?|covers?|guest\s*count|cover\s*count|customers?)$/],
];
const SALES_COLS_ = ['net', 'gross', 'disc', 'refund', 'tax', 'tips', 'checks', 'guests'];
function salesLabel_(v) {
  return String(v || '')
    .toLowerCase()
    .replace(/[:*]+/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
function salesKey_(v) {
  const l = salesLabel_(v);
  const k = SALES_KEYS_.find((x) => x[1].test(l));
  return k ? k[0] : '';
}
function salesNum_(v) {
  if (typeof v === 'number') return v;
  let t = String(v || '').trim();
  if (!t) return null;
  const neg = /^\(.*\)$/.test(t) || /^-/.test(t.replace(/[$\s]/g, ''));
  t = t.replace(/[^0-9.]/g, '');
  if (!t || isNaN(Number(t))) return null;
  return (neg ? -1 : 1) * Number(t);
}
function salesDate_(v, tz) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  const t = String(v || '').trim();
  let m;
  if ((m = t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + pad_(m[2]) + '-' + pad_(m[3]);
  if ((m = t.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/)))
    return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + pad_(m[1]) + '-' + pad_(m[2]);
  const ms = Date.parse(t);
  return ms ? Utilities.formatDate(new Date(ms), tz, 'yyyy-MM-dd') : '';
}
/** Reads one CSV report into { 'YYYY-MM-DD': {net, gross, …} }. Handles both shapes Lighthouse uses:
    a table (a header row naming the columns, one row per day or one totals row) and a summary (label in one cell,
    the amount beside it). `fallbackDay` is used when the report doesn't say which day it covers. */
function parseSalesCsv_(text, fallbackDay, tz) {
  let rows;
  try {
    rows = Utilities.parseCsv(text);
  } catch (e) {
    rows = String(text)
      .split(/\r?\n/)
      .map((l) => l.split(','));
  }
  rows = rows.map((r) => r.map((c) => String(c == null ? '' : c).trim())).filter((r) => r.some(Boolean));
  const days = {};
  // Which day the report covers, if it says so ("Business Date: 11/13/2026", "Date Range: 11/13/2026 - 11/13/2026", a lone date near the top)
  let reportDay = '';
  for (const r of rows.slice(0, 12)) {
    const line = r.join(' '),
      dates = (line.match(/\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}\/\d{2,4}/g) || [])
        .map((d) => salesDate_(d, tz))
        .filter(Boolean);
    if (dates.length && (dates.every((d) => d === dates[0]) || /date|day|period|range|from/i.test(line))) {
      reportDay = dates[dates.length - 1] === dates[0] ? dates[0] : '';
      if (reportDay) break;
    }
  }
  // 1) Table: the first row that names a net/gross sales column
  const hi = rows.findIndex(
    (r) => r.some((c) => /^(net|gross|tips)$/.test(salesKey_(c))) && !r.some((c) => salesNum_(c) !== null)
  ); // a header row has names, no amounts
  if (hi >= 0) {
    const head = rows[hi],
      col = {};
    // several columns can mean tips (SkyTab's Tip Report has Total Gratuity, Adjusted, Gross and Net Tips): take the real
    // tips over gratuity – Gross first (the whole pool), then Net, Adjusted, the rest; gratuity only when nothing else
    const tipRank = (c) => {
      const l = salesLabel_(c);
      return /gross/.test(l) ? 1 : /net/.test(l) ? 2 : /adjusted/.test(l) ? 3 : /gratuit/.test(l) ? 9 : 5;
    };
    head.forEach((c, i) => {
      const k = salesKey_(c);
      if (!k) return;
      if (!(k in col)) col[k] = i;
      else if (k === 'tips' && tipRank(c) < tipRank(head[col[k]])) col[k] = i;
    });
    const dateCol = head.findIndex((c) => /^(business\s*)?(date|day)$/i.test(salesLabel_(c)));
    const body = rows.slice(hi + 1).filter((r) => r.some((c) => salesNum_(c) !== null));
    const total = body.find((r) => /^(grand\s*)?totals?$/i.test(salesLabel_(r[0])));
    const perDay = dateCol >= 0 ? body.filter((r) => salesDate_(r[dateCol], tz)) : [];
    // Item-level report (a row per item, "Name Total" subtotal rows, no grand total): add up the item rows
    const sub = (r) => r.some((c) => /\btotals?$/i.test(salesLabel_(c)));
    const items =
      !perDay.length && !total && head.some((c) => /item|ticket|product|menu/i.test(c))
        ? body.filter((r) => !sub(r))
        : [];
    if (items.length) {
      const d = reportDay || fallbackDay,
        x = days[d] || (days[d] = {});
      Object.keys(col)
        .filter((k) => k !== 'checks' && k !== 'guests')
        .forEach((k) => {
          x[k] = items.reduce((a, r) => a + (salesNum_(r[col[k]]) || 0), 0);
        });
      const t = head.findIndex((c) => /ticket|check|order/i.test(c));
      if (t >= 0) x.checks = new Set(items.map((r) => r[t]).filter(Boolean)).size;
    }
    const use = items.length ? [] : perDay.length ? perDay : [total || body[body.length - 1]].filter(Boolean);
    use.forEach((r) => {
      const d = perDay.length ? salesDate_(r[dateCol], tz) : reportDay || fallbackDay,
        x = days[d] || (days[d] = {});
      Object.keys(col).forEach((k) => {
        const n = salesNum_(r[col[k]]);
        if (n !== null) x[k] = (x[k] || 0) + n;
      });
    });
  }
  // 2) Summary: "Net Sales, $1,234.56" pairs anywhere in the report (fills in whatever the table didn't have)
  const d = reportDay || fallbackDay,
    x = days[d] || {};
  rows.forEach((r) => {
    for (let i = 0; i < r.length - 1; i++) {
      const k = salesKey_(r[i]);
      if (!k || k in x) continue;
      const n = r
        .slice(i + 1)
        .map(salesNum_)
        .find((v) => v !== null);
      if (n !== null && n !== undefined) {
        x[k] = n;
        break;
      }
    }
  });
  if (Object.keys(x).length) days[d] = x;
  Object.keys(days).forEach((k) => {
    if (days[k].net == null && days[k].gross == null && days[k].tips == null) delete days[k];
  }); // a day needs a sales or tips figure (the tips report has no sales)
  return days;
}
/** "(net $1,234.56, tips $210.00)" for the import log. */
function salesWhat_(x) {
  const p = [];
  if (x.net != null) p.push('net $' + x.net.toFixed(2));
  else if (x.gross != null) p.push('gross $' + x.gross.toFixed(2));
  if (x.tips != null) p.push('tips $' + x.tips.toFixed(2));
  return ' (' + p.join(', ') + ')';
}
/** One importSales trigger, hourly. Lighthouse emails come once a day (4:15am), and every-10-minute runs across
 *  all the shops' scripts were using up the Google account's Apps Script quota and stalling the app (Dec 10, 2026). */
function salesTrigger_() {
  const t = APP_().getProjectTriggers().filter((x) => x.getHandlerFunction() === 'importSales');
  if (t.length === 1 && PROPS_().getProperty('SALES_EVERY') === '60') return;
  t.forEach((x) => APP_().deleteTrigger(x));
  APP_().newTrigger('importSales').timeBased().everyHours(1).create();
  PROPS_().setProperty('SALES_EVERY', '60');
}
function importSales() {
  if (!feat_('sales')) return;
  try {
    return importSales_(SpreadsheetApp.getActive());
  } catch (e) {
    console.warn('sales import: ' + e);
  }
}
function importSalesNow() {
  const ss = SpreadsheetApp.getActive(),
    ui = SpreadsheetApp.getUi();
  buildSettings_(ss);
  buildTab_(ss, 'Sales');
  buildTab_(ss, 'Sales import');
  salesTrigger_();
  const r = importSales_(ss);
  ui.alert(
    'Sales',
    r.found
      ? 'Found ' + r.found + ' new report' + (r.found > 1 ? 's' : '') + '. ' + r.lines.join(' ')
      : 'No new SkyTab reports yet. The inbox relay drops them on the Sales import tab within an hour of the email arriving' +
          (setting_(ss, 'Sales report search') ? '; this sheet also checks its own Gmail for: ' + r.query : '') +
          '.',
    ui.ButtonSet.OK
  );
}
function importSales_(ss) {
  const query = setting_(ss, 'Sales report search');
  const tz = ss.getSpreadsheetTimeZone();
  buildTab_(ss, 'Sales');
  buildTab_(ss, 'Sales import');
  const log = ss.getSheetByName('Sales import'),
    sales = ss.getSheetByName('Sales');
  const seen = {};
  vals_(log).forEach((r) => {
    seen[String(r[5])] = 1;
  });
  const out = { found: 0, lines: [], query: query || '(off – reports come from the inbox relay)' },
    logRows = [],
    got = {};
  // Reports the inbox relay dropped in (Sales import rows with a report but no Result yet)
  const pend = vals_(log)
    .map((r, i) => ({ r, i }))
    .filter((x) => !String(x.r[3]).trim() && String(x.r[4]).trim());
  pend.sort((a, b) => (toMs_(a.r[0]) || 0) - (toMs_(b.r[0]) || 0) || a.i - b.i); // oldest first, so the latest report for a day wins
  pend.forEach(({ r, i }) => {
    const when = r[0] instanceof Date ? r[0] : new Date(toMs_(r[0]) || Date.now()),
      fallback = addDays_(Utilities.formatDate(when, tz, 'yyyy-MM-dd'), -1);
    let days = {},
      err = '';
    const from = String(r[1] || 'Shop inbox') + ' · ' + String(r[2] || '');
    // Hourly, item, revenue class, discount and tax reports go to their own tabs (Pos.gs), never the daily Sales row
    let pos = '';
    try {
      pos = typeof posImport_ === 'function' ? posImport_(ss, String(r[4]), fallback, tz, from) : '';
    } catch (e) {
      pos = "Couldn't read it: " + String(e.message || e);
    }
    if (pos) {
      const day = typeof posDaySales_ === 'function' ? posDaySales_(String(r[4]), fallback, tz) : {};
      Object.keys(day).forEach((d) => {
        got[d] = Object.assign({}, got[d], day[d], { from, id: String(r[5] || '') });
      });
      const also = Object.keys(day).length ? '; daily sales ' + Object.keys(day).map((d) => d + salesWhat_(day[d])).join(', ') : '';
      log.getRange(i + 2, 4).setValue(pos + also);
      out.found++;
      out.lines.push(String(r[2] || 'Report') + ': ' + pos + also + '.');
      return;
    }
    try {
      days = parseSalesCsv_(String(r[4]), fallback, tz);
    } catch (e) {
      err = String(e.message || e);
    }
    const keys = Object.keys(days).sort();
    keys.forEach((d) => {
      got[d] = Object.assign({}, got[d], days[d], { from, id: String(r[5] || '') });
    }); // each report fills in the columns it has (sales report + tips report); a newer one wins column by column
    const res = err
      ? "Couldn't read it: " + err
      : keys.length
        ? 'Imported ' +
          keys
            .map(
              (d) =>
                d +
salesWhat_(days[d])
            )
            .join(', ')
        : 'No sales or tips found – kept the report here so the import can be adjusted';
    log.getRange(i + 2, 4).setValue(res);
    out.found++;
    out.lines.push(String(r[2] || 'Report') + ': ' + res + '.');
  });
  if (query)
    GmailApp.search(query, 0, 20).forEach((th) =>
      th.getMessages().forEach((m) => {
        const id = m.getId();
        if (seen[id]) return;
        const files = m
          .getAttachments()
          .filter((a) => /\.csv$/i.test(a.getName()) || /csv|comma-separated/i.test(a.getContentType()));
        const subject = m.getSubject(),
          when = m.getDate(),
          fallback = addDays_(Utilities.formatDate(when, tz, 'yyyy-MM-dd'), -1); // "Reporting day: Last day" = the day before it was sent
        if (!files.length) {
          logRows.push([
            when,
            subject,
            '',
            "No CSV attached – set the report's export type to CSV in Lighthouse",
            '',
            id,
          ]);
          seen[id] = 1;
          return;
        }
        out.found++;
        files.forEach((f) => {
          const text = f.getDataAsString();
          let pos = '';
          try {
            pos = typeof posImport_ === 'function' ? posImport_(ss, text, fallback, tz, subject + ' · ' + f.getName()) : '';
          } catch (e) {
            pos = "Couldn't read it: " + String(e.message || e);
          }
          if (pos) {
            const day = typeof posDaySales_ === 'function' ? posDaySales_(text, fallback, tz) : {};
            Object.keys(day).forEach((d) => {
              got[d] =
                !got[d] || !got[d].at || got[d].at <= when.getTime()
                  ? Object.assign({}, got[d], day[d], { from: subject + ' · ' + f.getName(), id, at: when.getTime() })
                  : Object.assign({}, day[d], got[d]);
            });
            const also = Object.keys(day).length ? '; daily sales ' + Object.keys(day).map((d) => d + salesWhat_(day[d])).join(', ') : '';
            out.lines.push(f.getName() + ': ' + pos + also + '.');
            logRows.push([when, subject, f.getName(), pos + also, text.slice(0, 45000), id]);
            return;
          }
          let days = {},
            err = '';
          try {
            days = parseSalesCsv_(text, fallback, tz);
          } catch (e) {
            err = String(e.message || e);
          }
          const keys = Object.keys(days).sort();
          keys.forEach((d) => {
            got[d] =
              !got[d] || !got[d].at || got[d].at <= when.getTime()
                ? Object.assign({}, got[d], days[d], { from: subject + ' · ' + f.getName(), id, at: when.getTime() })
                : Object.assign({}, days[d], got[d]);
          });
          const res = err
            ? "Couldn't read it: " + err
            : keys.length
              ? 'Imported ' +
                keys
                  .map(
                    (d) =>
                      d +
salesWhat_(days[d])
                  )
                  .join(', ')
              : 'No sales or tips found – kept the report here so the import can be adjusted';
          out.lines.push(f.getName() + ': ' + res + '.');
          logRows.push([when, subject, f.getName(), res, text.slice(0, 45000), id]);
        });
        seen[id] = 1;
      })
    );
  if (logRows.length) log.getRange(log.getLastRow() + 1, 1, logRows.length, logRows[0].length).setValues(logRows);
  const dates = Object.keys(got);
  if (dates.length) {
    const v = vals_(sales),
      at = {},
      had = {};
    v.forEach((r, i) => {
      const d = salesDate_(r[0], tz);
      if (d) (at[d] = i + 2), (had[d] = r);
    });
    dates.sort().forEach((d) => {
      const x = got[d],
        old = had[d] || [],
        row = [d].concat(
          SALES_COLS_.map((k, i) =>
            x[k] == null ? (old[i + 1] == null ? '' : old[i + 1]) : Math.round(x[k] * 100) / 100
          ), // a tips-only report keeps the day's sales, and the sales report keeps its tips
          old[9] && String(old[9]) !== x.from && String(old[9]).indexOf(x.from) < 0 ? String(old[9]) + ' + ' + x.from : x.from,
          new Date(),
          x.id
        );
      if (at[d]) sales.getRange(at[d], 1, 1, row.length).setValues([row]);
      else {
        sales.appendRow(row);
        at[d] = sales.getLastRow();
      }
    });
    sales.getRange(2, 1, Math.max(1, sales.getLastRow() - 1), 1).setNumberFormat('@');
    dirty_(['Sales']);
    if (feat_('tipImport')) tipPoolFromPos_(ss, got, tz);
  }
  return out;
}
/** SkyTab's tip total goes straight into payroll's Tip pool for days nobody has typed. Rows it fills say "SkyTab" in
    Entered by and are kept up to date if a later report changes the number; a day a manager typed or cleared is never touched. */
function tipPoolFromPos_(ss, got, tz) {
  const days = Object.keys(got).filter((d) => got[d].tips != null && got[d].tips >= 0 && got[d].tips < 100000);
  if (!days.length) return;
  if (!ss.getSheetByName('Tip pool')) buildTab_(ss, 'Tip pool');
  const sh = ss.getSheetByName('Tip pool'),
    rows = vals_(sh),
    changed = [];
  days.sort().forEach((d) => {
    const v = Math.round(got[d].tips * 100) / 100,
      i = rows.findIndex((r) => ymd_(r[0], tz) === d);
    if (i < 0) {
      sh.appendRow([Utilities.parseDate(d, tz, 'yyyy-MM-dd'), v, 'SkyTab', new Date(), 'Card tips from the SkyTab report']);
      rows.push([d, v, 'SkyTab']);
      changed.push(d.slice(5) + ' $' + v.toFixed(2));
    } else if (String(rows[i][2]).trim() === 'SkyTab' && Number(rows[i][1]) !== v) {
      sh.getRange(i + 2, 2, 1, 3).setValues([[v, 'SkyTab', new Date()]]);
      changed.push(d.slice(5) + ' $' + v.toFixed(2) + ' (updated)');
    }
  });
  if (!changed.length) return;
  sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).setNumberFormat('ddd mm/dd/yyyy');
  sh.getRange(2, 2, Math.max(1, sh.getLastRow() - 1), 1).setNumberFormat('$#,##0.00');
  try {
    const au = ss.getSheetByName('Audit');
    if (au) au.appendRow([new Date(), 'SkyTab', 'Payroll tips from SkyTab: ' + changed.join(', ')]);
  } catch (e) {}
  dirty_('Tip pool');
}
/** Sales for the last 35 days with labor cost for the same days (hours × wage + Labor cost extra), for managers. */
function salesFor_(ss, users, today, tz) {
  const rows = rv_(ss, 'Sales'),
    from = addDays_(today, -35),
    days = {};
  rows.forEach((r) => {
    const d = salesDate_(r[0], tz);
    if (!d || d < from || d >= today) return;
    const x = { date: d };
    SALES_COLS_.forEach((k, i) => {
      const n = salesNum_(r[i + 1]);
      if (n !== null) x[k] = n;
    });
    days[d] = x;
  });
  const list = Object.keys(days)
    .sort()
    .map((d) => days[d]);
  if (!list.length)
    return { days: [], search: !!setting_(ss, 'Sales report search') || rv_(ss, 'Sales import').length > 0 };
  const wage = {};
  users.forEach((r) => {
    wage[String(r[0]).trim()] = Number(r[10]) || 0;
  });
  const extra = 1 + (Number(setting_(ss, 'Labor cost extra (%)')) || 0) / 100,
    labor = {},
    hours = {};
  rv_(ss, 'Time clock').forEach((r) => {
    if (!r[1] || !r[3] || !r[4]) return;
    const d = ymd_(r[2] || r[3], tz);
    if (!days[d]) return;
    const h = Math.max(0, toMs_(r[4]) - toMs_(r[3])) / 36e5;
    if (h > 16) return;
    hours[d] = (hours[d] || 0) + h;
    labor[d] = (labor[d] || 0) + h * (wage[String(r[1]).trim()] || 0) * extra;
  });
  list.forEach((x) => {
    x.labor = Math.round((labor[x.date] || 0) * 100) / 100;
    x.hours = Math.round((hours[x.date] || 0) * 10) / 10;
  });
  return { days: list, search: true };
}
/**
 * The Shop – feature switches (sold as pieces).
 * A Master Admin turns each part of the app on or off for this shop in the app (More › Master admin).
 * The switches live in this script's Script Properties (FEATURES), not on a sheet tab, so they aren't edited by hand.
 * Master Admins: Script Property MASTER_ADMINS (app names, comma-separated). Add yourself with Team › Master admin.
 * Always on (the core): sign-in, Today, Team & codes, Settings, notifications, search.
 */
const FEATURES_ = [
  // key, name, what it is, on by default, group
  ['schedule', 'Schedule', 'Shifts, publishing, presets and the calendar feed', true, 'Scheduling'],
  ['availability', 'Availability', "When people can't work", true, 'Scheduling'],
  ['requests', 'Requests', 'Time off, swaps, covers and open shifts', true, 'Scheduling'],
  ['swapPublish', 'Swaps update the schedule', 'An approved swap trades the two shifts and publishes right away', true, 'Scheduling'],
  ['timeclock', 'Time clock', 'Clock in and out, time sheets, labor', true, 'Time & pay'],
  ['payroll', 'Payroll', 'Manager › Payroll (hours, tips, tip split, pay) and pay period workbooks', true, 'Time & pay'],
  ['sales', 'Sales vs labor', 'Daily POS sales import and labor %', true, 'Time & pay'],
  ['tipImport', 'SkyTab tips to payroll', "The POS's daily tip total fills payroll's tip pool (days a manager typed are never changed)", true, 'Time & pay'],
  ['reports', 'Reports', 'Manager › Reports: every report for any dates, as CSV or PDF', true, 'Manager tab'],
  ['financial', 'Financial', 'Manager › Financial: sales, labor and POS numbers on charts', true, 'Manager tab'],
  ['cogs', 'COGS', 'Manager › COGS: menu costs, ingredients and prep recipes', true, 'Manager tab'],
  ['finTiles', 'Summary boxes', 'Sales, per open day, labor % and with salaries', true, 'Financial tab'],
  ['finSales', 'Sales over time', 'Net sales by day, week or month', true, 'Financial tab'],
  ['finLabor', 'Sales vs. labor', 'Sales and labor bars, labor % with and without salaries', true, 'Financial tab'],
  ['finDow', 'Sales by day of the week', 'Average net sales on open days', true, 'Financial tab'],
  ['finHours', 'Busiest hours', 'Average sales in each hour (POS Hourly Sales)', true, 'Financial tab'],
  ['finMix', 'Sales mix', 'Sales by revenue class', true, 'Financial tab'],
  ['finItems', 'Top items', 'Top 10 items with cost %', true, 'Financial tab'],
  ['finDisc', 'Discounts', 'Discount uses and cost, POS tax check', true, 'Financial tab'],
  ['finTax', 'Sales tax', 'Monthly returns from the Sales history tab', true, 'Financial tab'],
  ['finBooks', 'QuickBooks', 'Profit and loss from QuickBooks, and expenses logged here sent to it', true, 'Financial tab'],
  ['lists', 'Checklists', 'Opening, mid, closing and side work lists', true, 'Shift'],
  ['prep', 'Prep requests', 'Ask the next shift to prep something', true, 'Shift'],
  ['handoff', 'Shift handoff', 'Required note at clock-out for the next shift', true, 'Shift'],
  ['dialin', 'Dial-in log', "Today's espresso settings and history", true, 'Shift'],
  ['drawer', 'Drawer count', 'Count the drawer in the app; flags differences over $5', false, 'Shift'],
  ['inventory', 'Inventory', 'Counts and reorder', true, 'Shift'],
  ['tools', 'Tools', 'Coffee strength, ratios, dial-in helper, flavor wheel, cupping guide, drawer calculator, unit converter', true, 'Shift'],
  ['cupping', 'Cupping records', 'Save cupping score sheets and download them as PDFs (Leads and Managers)', true, 'Shift'],
  ['chat', 'Messages', 'Channels, groups and direct messages', true, 'Team'],
  ['news', 'Announcements', 'Posts with must-acknowledge', true, 'Team'],
  ['todo', 'To-dos and projects', 'Personal to-dos, projects with owners and due dates, and to-dos given to the team', true, 'Team'],
  ['recipes', 'Recipes', 'The recipe book and bar mode', true, 'Menu'],
  ['recipeAlerts', 'Recipe change alerts', 'Tell everyone when a recipe changes', true, 'Menu'],
  ['resources', 'Documents', 'Links and files from the Links tab', true, 'Training'],
  ['training', 'Skill checklist', 'Level I trainee checklists', true, 'Training'],
  ['tests', 'Study guides & tests', 'Certification portal inside the app', true, 'Training'],
  ['manual', 'Employee Manual', 'Read and sign in the app', true, 'Training'],
  ['library', 'Resource pages', 'Searchable guides and policies', true, 'Training'],
  ['levels', 'Level badges', 'Trainee, Junior Barista, Barista, Lead next to names', true, 'Training'],
  ['progress', 'Team progress', 'Lead and Manager training dashboard', true, 'Training'],
  ['evals', 'Monthly evaluations', 'Leads and managers score each barista; baristas see their overall score and what to work on', true, 'HR'],
  ['hr', 'HR forms', 'Write-ups, Lead reports, concerns, signing', true, 'HR'],
  ['foodhandler', 'Food handler tracker', 'Certificate upload and reimbursement', true, 'HR'],
  ['roastery', 'Roastery & wholesale', 'Prospects, wholesale accounts, projects, a shared calendar and a shift log at clock-out. For a roastery’s own location, not a café', false, 'Roastery'],
];
/** This shop's switches: { key: true/false }. */
function features_() {
  if (MEMO_.features) return MEMO_.features;
  let saved = {};
  try {
    saved = JSON.parse(PROPS_().getProperty('FEATURES') || '{}');
  } catch (e) {}
  const out = {};
  FEATURES_.forEach((f) => (out[f[0]] = f[0] in saved ? !!saved[f[0]] : f[3]));
  // the roastery's own location: its part is always on and the café parts always off (only read there, never at a shop)
  MEMO_.roHome = !!out.roastery && PROPS_().getProperty('ROASTERY_SET') === '1';
  if (MEMO_.roHome) RO_GONE_.forEach((k) => (out[k] = false));
  return (MEMO_.features = out);
}
const feat_ = (k) => features_()[k] !== false;
/** True only at the roastery's own location. */
const roHome_ = () => (features_(), !!MEMO_.roHome);
function masters_() {
  return String(PROPS_().getProperty('MASTER_ADMINS') || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}
const isMaster_ = (me) => me && masters_().indexOf(me.name) >= 0;

/** Which switch each app action belongs to (actions not listed are core). */
const ACTION_FEATURE_ = {
  addShift: 'schedule', saveShift: 'schedule', deleteShift: 'schedule', restoreShift: 'schedule', publish: 'schedule', sendWeek: 'schedule', copyWeek: 'schedule', clearWeek: 'schedule',
  addAvail: 'availability', editAvail: 'availability', delAvail: 'availability',
  request: 'requests', cancelRequest: 'requests', editRequest: 'requests', decide: 'requests', takeShift: 'requests',
  clockIn: 'timeclock', clockOut: 'timeclock', kioskClock: 'timeclock', savePunch: 'timeclock', deletePunch: 'timeclock',
  check: 'lists', closerFollowup: 'lists', addPrep: 'prep', donePrep: 'prep', delPrep: 'prep', readHandoff: 'handoff',
  announce: 'news', unannounce: 'news', read: 'news',
  newChannel: 'chat', editChannel: 'chat', delChannel: 'chat', deleteMessage: 'chat', pinChat: 'chat',
  saveRecipe: 'recipes', showRecipe: 'recipes', delRecipe: 'recipes',
  trainStart: 'training', trainCheck: 'training', trainEdit: 'training', trainFile: 'training', trainDelete: 'training',
  dialIn: 'dialin', dialAsk: 'dialin', drawerCount: 'drawer', saveCupping: 'tools', delCupping: 'tools',
  tdSave: 'todo', tdTick: 'todo', tdDel: 'todo', pjSave: 'todo', pjNote: 'todo', pjDone: 'todo', pjDel: 'todo',
};
function needFeature_(k) {
  if (k && !feat_(k)) throw new Error('That part of the app is turned off for this shop');
}

/** Master Admin: turn features on or off. */
function setFeatures_(ss, me, p) {
  if (!isMaster_(me)) throw new Error('Only a Master Admin can turn features on or off');
  const cur = features_(),
    next = Object.assign({}, cur);
  Object.keys(p.features || {}).forEach((k) => {
    if (FEATURES_.some((f) => f[0] === k)) next[k] = !!p.features[k];
  });
  if (roHome_()) next.roastery = true;
  if (next.roastery && !cur.roastery) Object.assign(next, roPreset_(ss)); // a roastery's own location starts with the café parts off
  PROPS_().setProperty('FEATURES', JSON.stringify(next));
  MEMO_.features = next;
  const changed = Object.keys(next).filter((k) => next[k] !== cur[k]);
  if (changed.length) {
    dirty_('*'); // everyone's data is rebuilt with the new set
    try {
      (ss.getSheetByName('Audit') || (buildTab_(ss, 'Audit'), ss.getSheetByName('Audit'))).appendRow([new Date(), me.name, 'Features: ' + changed.map((k) => k + (next[k] ? ' on' : ' off')).join(', ')]);
    } catch (e) {}
  }
  return { features: next };
}
/** Menu: Team › Master admin: add someone (by their name on the Users tab). */
function addMasterAdmin() {
  const ui = SpreadsheetApp.getUi(),
    r = ui.prompt('Master admin', 'Type the name exactly as it is on the Users tab:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const n = String(r.getResponseText() || '').trim(),
    ok = vals_(SpreadsheetApp.getActive().getSheetByName('Users')).some((u) => String(u[0]).trim() === n);
  if (!ok) return ui.alert('Nobody called "' + n + '" on the Users tab.');
  const list = masters_();
  if (list.indexOf(n) < 0) list.push(n);
  PROPS_().setProperty('MASTER_ADMINS', list.join(', '));
  dirty_('*');
  ui.alert(n + ' is a Master Admin. In the app: More › Master admin.');
}

/* ---------------- Dial-in log ---------------- */
function dialFor_(ss) {
  if (!ss.getSheetByName('Dial-in')) return [];
  const tz = ss.getSpreadsheetTimeZone();
  return rv_(ss, 'Dial-in', 200)
    .filter((r) => r[0] && r[1])
    .slice(-40)
    .reverse()
    .map((r) => ({
      id: String(r[0]),
      at: toIso_(r[1]),
      date: ymd_(r[1], tz),
      by: String(r[2] || ''),
      coffee: String(r[3] || ''),
      grind: String(r[4] || ''),
      dose: String(r[5] || ''),
      yield: String(r[6] || ''),
      time: String(r[7] || ''),
      note: String(r[8] || ''),
    }));
}
/** by: who dialed in (on the shop iPad, the person picked in "Who's dialing in?"; otherwise the signed-in person). */
function dialIn_(ss, me, p, tab, by) {
  const n = (v, lo, hi) => {
    const t = String(v == null ? '' : v).trim();
    if (t === '') return '';
    const x = Number(t);
    if (!(x >= lo && x <= hi)) throw new Error('Check the numbers: dose, yield and time');
    return x;
  };
  const grind = clean_(p.grind, 20);
  if (!grind) throw new Error('Add the grind setting');
  tab('Dial-in').appendRow(['d' + newId_(8), new Date(), by || me.name, clean_(p.coffee, 80) || 'House', grind, n(p.dose, 5, 30), n(p.yield, 10, 80), n(p.time, 5, 60), clean_(p.note, 300)]);
}

/* ---------------- Cupping records (Tools › Cupping guide) ---------------- */
const CUP_ATTR_ = [['frag', 'Fragrance / aroma'], ['flav', 'Flavor'], ['after', 'Aftertaste'], ['acid', 'Acidity'], ['body', 'Body'], ['bal', 'Balance'], ['over', 'Overall']];
const CUP_CUPS_ = [['uni', 'Uniformity'], ['clean', 'Clean cup'], ['sweet', 'Sweetness']];
/** One saved score sheet, scored here (not trusted from the phone). */
function cupRec_(r, tz) {
  let d = {};
  try {
    d = JSON.parse(String(r[18] || '{}'));
  } catch (e) {}
  return { id: String(r[0]), at: toIso_(r[1]), date: ymd_(r[1], tz), by: String(r[2] || ''), session: String(r[3] || ''), coffee: String(r[4] || ''), s: d.s || {}, cups: d.cups || {}, taint: Number(d.taint) || 0, fault: Number(d.fault) || 0, total: Number(r[16]) || 0, notes: String(r[17] || '') };
}
function cuppingsFor_(ss) {
  if (!ss.getSheetByName('Cuppings')) return [];
  const tz = ss.getSpreadsheetTimeZone();
  return rv_(ss, 'Cuppings', 200)
    .filter((r) => r[0] && r[1])
    .slice(-150)
    .reverse()
    .map((r) => cupRec_(r, tz));
}
function cupGrade_(t) {
  return t >= 90 ? 'Outstanding' : t >= 85 ? 'Excellent' : t >= 80 ? 'Very good (specialty)' : 'Below specialty';
}
function saveCupping_(ss, me, p, tab, isLead) {
  const coffee = clean_(p.coffee, 80);
  if (!coffee) throw new Error('Name the coffee first');
  const s = {};
  let att = 0;
  CUP_ATTR_.forEach(([k, n]) => {
    const v = p.s && p.s[k] != null && p.s[k] !== '' ? Number(p.s[k]) : 7.5;
    if (!(v >= 6 && v <= 10) || Math.round(v * 4) !== v * 4) throw new Error('Check the ' + n + ' score (6 to 10, in quarters)');
    s[k] = v;
    att += v;
  });
  const cups = {};
  let cupPts = 0;
  CUP_CUPS_.forEach(([k]) => {
    const a = (p.cups && p.cups[k]) || [1, 1, 1, 1, 1];
    cups[k] = [0, 1, 2, 3, 4].map((i) => (a[i] ? 1 : 0));
    cupPts += cups[k].reduce((x, y) => x + y, 0) * 2;
  });
  const whole = (v, n) => {
    const x = Number(v || 0);
    if (!(x >= 0 && x <= 5) || Math.floor(x) !== x) throw new Error(n + ' is 0 to 5 cups');
    return x;
  };
  const taint = whole(p.taint, 'Cups with a taint'),
    fault = whole(p.fault, 'Cups with a fault'),
    def = 2 * taint + 4 * fault,
    total = Math.round((att + cupPts - def) * 100) / 100;
  const row = ['', '', '', clean_(p.session, 80), coffee].concat(
    CUP_ATTR_.map(([k]) => s[k]),
    CUP_CUPS_.map(([k]) => cups[k].reduce((x, y) => x + y, 0) * 2),
    [def, total, clean_(p.notes, 1500), JSON.stringify({ s, cups, taint, fault })]
  );
  const sh = tab('Cuppings');
  if (p.id) {
    const r = findRow_(sh, p.id);
    if (!r) throw new Error('That cupping was deleted');
    const cur = sh.getRange(r, 1, 1, 3).getValues()[0];
    row[0] = cur[0];
    row[1] = cur[1];
    row[2] = cur[2];
    sh.getRange(r, 1, 1, row.length).setValues([row]);
    return { id: String(cur[0]), total };
  }
  const id = 'k' + newId_(8);
  row[0] = id;
  row[1] = new Date();
  row[2] = me.name;
  sh.appendRow(row);
  return { id, total };
}
/** A branded PDF of one or more saved cuppings: filed in the shop's Drive folder › Cupping records, and sent back to download. */
function cupPdf_(token, ids, logo) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token),
    tz = ss.getSpreadsheetTimeZone();
  needCan_(me, 'cup', 'Cupping records');
  ids = (Array.isArray(ids) ? ids : []).map(String).slice(0, 40);
  if (!ids.length) throw new Error('Pick at least one cupping');
  const sh = ss.getSheetByName('Cuppings');
  if (!sh) throw new Error('No cuppings saved yet');
  const recs = vals_(sh)
    .filter((r) => ids.indexOf(String(r[0])) >= 0)
    .map((r) => cupRec_(r, tz))
    .sort((a, b) => (a.session + a.at < b.session + b.at ? -1 : 1));
  if (!recs.length) throw new Error('Those cuppings were deleted');
  const shop = setting_(ss, 'Shop name') || 'Team',
    color = /^#[0-9a-f]{6}$/i.test(String(setting_(ss, 'Brand color') || '')) ? setting_(ss, 'Brand color') : '#1e5662',
    img = /^data:image\/(png|jpe?g|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(String(logo || '')) && String(logo).length < 400000 ? String(logo) : '',
    e = (x) => esc_(String(x == null ? '' : x)).replace(/\n/g, '<br>'),
    q = (n) => Number(n).toFixed(2),
    day = (r) => Utilities.formatDate(new Date(r.at || Date.now()), tz, 'MMM d, yyyy'),
    sessions = [...new Set(recs.map((r) => r.session || ''))],
    title = sessions.length === 1 && sessions[0] ? sessions[0] : recs.length === 1 ? recs[0].coffee : 'Cupping records';
  const sample = (r) => {
    const cupCell = (k) => (r.cups[k] || [1, 1, 1, 1, 1]).map((c) => (c ? '●' : '○')).join(' ');
    return (
      '<div class="rec"><table class="hd"><tr><td><div class="cof">' + e(r.coffee) + '</div><div class="meta">' + e(r.by) + ' · ' + day(r) + (r.session ? ' · ' + e(r.session) : '') + '</div></td>' +
      '<td class="tot"><div class="big">' + q(r.total) + '</div><div class="gr">' + e(cupGrade_(r.total)) + '</div></td></tr></table>' +
      '<table class="sc"><tr>' + CUP_ATTR_.map(([, n]) => '<th>' + e(n) + '</th>').join('') + '</tr><tr>' + CUP_ATTR_.map(([k]) => '<td>' + q(r.s[k] == null ? 7.5 : r.s[k]) + '</td>').join('') + '</tr></table>' +
      '<table class="sc"><tr>' + CUP_CUPS_.map(([, n]) => '<th>' + e(n) + '</th>').join('') + '<th>Defects</th></tr><tr>' +
      CUP_CUPS_.map(([k]) => '<td>' + cupCell(k) + '<br><b>' + (r.cups[k] || [1, 1, 1, 1, 1]).reduce((x, y) => x + (y ? 2 : 0), 0) + '</b></td>').join('') +
      '<td>' + (r.taint ? r.taint + ' taint' : '') + (r.taint && r.fault ? ', ' : '') + (r.fault ? r.fault + ' fault' : '') + (r.taint || r.fault ? '<br><b>−' + (2 * r.taint + 4 * r.fault) + '</b>' : 'None') + '</td></tr></table>' +
      (r.notes ? '<div class="notes"><b>Notes</b><br>' + e(r.notes) + '</div>' : '') + '</div>'
    );
  };
  const summary =
    recs.length > 1
      ? '<table class="sum"><tr><th>Coffee</th><th>Cupper</th><th>Date</th><th>Total</th></tr>' + recs.map((r) => '<tr><td>' + e(r.coffee) + '</td><td>' + e(r.by) + '</td><td>' + day(r) + '</td><td><b>' + q(r.total) + '</b></td></tr>').join('') + '</table>'
      : '';
  const html =
    '<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;font-size:10pt;color:#231f20;margin:26px}' +
    '.top{border-bottom:3px solid ' + color + ';padding-bottom:10px;margin-bottom:16px}.top td{vertical-align:middle;border:0;padding:0}.logo{height:54px}' +
    '.shop{font-size:9pt;letter-spacing:3px;color:' + color + ';font-weight:bold}h1{font-size:19pt;margin:2px 0 0;color:#231f20}.sub{color:#6b6661;font-size:9pt;margin-top:3px}' +
    'table{width:100%;border-collapse:collapse}.rec{border:1px solid #d9d3c8;border-radius:6px;padding:12px;margin:0 0 14px;page-break-inside:avoid}' +
    '.hd td{border:0;padding:0;vertical-align:top}.cof{font-size:14pt;font-weight:bold}.meta{color:#6b6661;font-size:9pt;margin-top:2px}.tot{text-align:right;width:150px}' +
    '.big{font-size:22pt;font-weight:bold;color:' + color + '}.gr{font-size:8.5pt;color:#6b6661}' +
    '.sc{margin-top:10px}.sc th{background:#f3f0ea;font-size:7.5pt;font-weight:bold;padding:5px 3px;border:1px solid #d9d3c8;text-align:center}.sc td{border:1px solid #d9d3c8;padding:6px 3px;text-align:center;font-size:10pt}' +
    '.notes{margin-top:10px;background:#f7f5f0;padding:8px 10px;font-size:9.5pt}.sum{margin-bottom:16px}.sum th{background:' + color + ';color:#fff;font-size:8.5pt;padding:6px;text-align:left}.sum td{border-bottom:1px solid #d9d3c8;padding:6px;font-size:9.5pt}' +
    '.foot{margin-top:18px;font-size:7.5pt;color:#8a847c}</style></head><body>' +
    '<table class="top"><tr>' + (img ? '<td style="width:78px;padding-right:14px"><img class="logo" src="' + img + '"></td>' : '') + '<td><div class="shop">' + e(shop.toUpperCase()) + '</div><h1>' + e(title) + '</h1><div class="sub">Cupping record · ' + recs.length + ' coffee' + (recs.length > 1 ? 's' : '') + ' · ' + e(Utilities.formatDate(new Date(), tz, 'MMM d, yyyy')) + '</div></td></tr></table>' +
    summary + recs.map(sample).join('') +
    '<div class="foot">Classic SCA cupping form: seven attributes scored 6–10, plus 2 points per cup for uniformity, clean cup and sweetness, minus defects (taint 2, fault 4 per cup). 80+ is specialty. Made with the team app by ' + e(me.name) + '.</div></body></html>';
  const name = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd') + ' Cupping – ' + String(title).replace(/[\\/:*?"<>|]/g, '').slice(0, 60);
  const blob = Utilities.newBlob(html, 'text/html', name + '.html').getAs(MimeType.PDF).setName(name + '.pdf');
  let url = '';
  try {
    url = DriveApp.getFolderById(shopFolder_(ss, '', 'Cupping records')).createFile(blob).getUrl();
  } catch (err) {} // no Drive folder yet: still hand the PDF back
  return { ok: true, name: name + '.pdf', url, data: Utilities.base64Encode(blob.getBytes()) };
}

/* ---------------- Drawer count (off until a Master Admin turns it on) ---------------- */
const DENOMS_ = [100, 50, 20, 10, 5, 1];
function drawerFor_(ss, me) {
  if (!ss.getSheetByName('Drawer counts')) return [];
  const lead = me.role === 'Lead' || me.role === 'Manager';
  return rv_(ss, 'Drawer counts', 200)
    .filter((r) => r[0] && (lead || String(r[2]).trim() === me.name))
    .slice(-30)
    .reverse()
    .map((r) => ({ id: String(r[0]), at: toIso_(r[1]), by: String(r[2] || ''), counted: Number(r[3]) || 0, deposit: Number(r[4]) || 0, expected: r[5] === '' ? null : Number(r[5]), diff: r[6] === '' ? null : Number(r[6]), note: String(r[7] || '') }));
}
function drawerCount_(ss, me, p, tab) {
  const tz = ss.getSpreadsheetTimeZone(),
    base = Number(setting_(ss, 'Drawer starting cash') || 200) || 200;
  const bills = p.bills || {};
  let total = 0;
  DENOMS_.forEach((d) => {
    const c = Number(bills[d] || 0);
    if (!(c >= 0 && c < 1000) || Math.floor(c) !== c) throw new Error('Bill counts are whole numbers');
    total += c * d;
  });
  const coins = Math.round((Number(p.coins || 0) || 0) * 100) / 100;
  if (coins < 0 || coins > 500) throw new Error('Check the coin total');
  total = Math.round((total + coins) * 100) / 100;
  const deposit = Math.max(0, Math.round(total) - base);
  const exp = String(p.expected == null ? '' : p.expected).trim() === '' ? '' : Math.round(Number(p.expected) * 100) / 100;
  if (exp !== '' && !(exp >= 0 && exp < 100000)) throw new Error('Check the expected cash from the POS');
  const diff = exp === '' ? '' : Math.round((total - exp) * 100) / 100;
  const id = 'c' + newId_(8);
  tab('Drawer counts').appendRow([id, new Date(), me.name, total, deposit, exp, diff, clean_(p.note, 300), JSON.stringify(Object.assign({ coins }, bills))]);
  if (diff !== '' && Math.abs(diff) > 5) {
    try {
      const mg = vals_(ss.getSheetByName('Users')).filter((u) => truthy_(u[3]) && u[6] && role_(u[1]) === 'Manager');
      push_(ss, mg.map((u) => ({ uid: String(u[6]), kind: 'news', title: 'Drawer ' + (diff < 0 ? 'short' : 'over') + ' $' + Math.abs(diff).toFixed(2), body: first_(me.name) + ' counted $' + total.toFixed(2) + ' (POS expected $' + Number(exp).toFixed(2) + '). Policy 1: tell the manager the same day.', url: '?go=more:drawer', tag: 'drawer-' + id })));
    } catch (e) {}
  }
  return { id, total, deposit, diff };
}
