/**
 * The Shop – Shop setup (More › Shop setup in the app). Lives next to Code.gs and Training.gs in every
 * location's Apps Script project.
 *
 * A manager (or Master Admin) sets the whole shop up from the app, and it is written into this sheet:
 *  - Shop profile, wages and rules: the Settings tab. The profile fills {{tokens}} in the Manual, its quiz and the
 *    Resource pages ({{address}}, {{minimum wage}}, {{food handler}}…), so the same wording works in every state.
 *  - Content: Manual, Manual checks, Resource pages, Checklists, Training items, Links and Tests, row by row.
 *  - Drive: one folder for this shop next to this sheet, with HR records, Training records, Payroll and Documents
 *    inside. Anything the app files goes there unless a manager picked another folder in Settings.
 *  - Setup progress: what is still missing before the shop is ready.
 * Managers edit shop settings and content; only a Master Admin edits server addresses and secrets.
 */

/** Settings this file adds (Team › Set up and the first save both create the rows). */
const SETUP_SETTINGS_ = [
  ['Espresso 1 name', 'Timberline', 'The first espresso on the Dial-in helper. Blank hides it.'],
  ['Espresso 1 controlled by', 'Weight', 'Weight: the grinder weighs the dose and baristas aim for the weight out and time. Time: the shot time is set on the machine and never changed.'],
  ['Espresso 1 dose (g)', '18', 'What the grinder should dose. If the dose is off, the grinder needs calibrating. Blank if not checked.'],
  ['Espresso 1 weight out (g)', '38-42', 'Target weight in the cup, as a range. Blank if not used.'],
  ['Espresso 1 time (sec)', '26-30', 'Target shot time, as a range.'],
  ['Espresso 1 notes', '', 'Anything else baristas should know, shown under the targets.'],
  ['Espresso 2 name', 'Barrel Aged', 'The second espresso on the Dial-in helper. Blank hides it.'],
  ['Espresso 2 controlled by', 'Time', 'Weight or Time (see Espresso 1).'],
  ['Espresso 2 dose (g)', '', 'What the grinder should dose. Blank if not checked.'],
  ['Espresso 2 weight out (g)', '', 'Target weight in the cup, as a range. Blank if not used.'],
  ['Espresso 2 time (sec)', '20-30', 'Target shot time, as a range.'],
  ['Espresso 2 notes', 'It runs inconsistent, so the time range is wide.', 'Anything else baristas should know, shown under the targets.'],
  ['Lead override margin', '2 sec, 2 g', 'How far under the time or weight range a shot can be and still be kept, if it tastes good and a lead or manager approves it. e.g. 2 sec, 2 g. Blank turns overrides off.'],
  ['Address', '', 'Street, city, state and ZIP. Shows wherever the Manual says {{address}}.'],
  ['Phone', '', "The shop's phone number. {{phone}} in the Manual."],
  ['Hours', '', 'Opening hours, e.g. Mon–Fri 6am–6pm · Sat 7am–6pm · Sun 7am–3pm. {{hours}} in the Manual.'],
  ['Instagram', '', 'e.g. @yourshop. {{instagram}} in the Manual.'],
  ['Website', '', '{{website}} in the Manual.'],
  ['Guest Wi-Fi network', '', '{{wifi}} in the Manual.'],
  ['Guest Wi-Fi password', '', '{{wifi password}} in the Manual.'],
  ['State', '', 'The state the shop is in, e.g. Colorado. {{state}} in the Manual. Setup progress flags other states named in the Manual.'],
  ['Minimum wage ($/hr)', '', 'The minimum hourly wage where this shop is (state or city, whichever is higher). {{minimum wage}} in the Manual.'],
  ['Tipped minimum wage ($/hr)', '', 'The lowest cash wage allowed when a tip credit is used. Blank if tip credits are not used. {{tipped wage}} in the Manual.'],
  ['Food handler requirement', '', 'What each team member needs, e.g. "an accredited Texas food handler certificate". Blank = none required. {{food handler}} in the Manual.'],
  ['Food handler law', '', 'What the law says, e.g. "State law allows 60 days from hire." {{food handler law}} in the Manual.'],
  ['Follow state law', 'On', 'On: minimum wage, tipped wage, overtime and break rules follow State (and City or county) and change by themselves on the dates the law changes. Off: set them yourself.'],
  ['City or county', '', 'Only where a city or county has its own minimum wage, e.g. Denver. Blank = state rules.'],
  ['Overtime after (hours a day)', '', 'Hours worked in one day past which overtime is paid (Colorado: 12). Blank = no daily overtime.'],
  ['Meal break after (hours)', '', 'Shifts longer than this get an unpaid, duty-free meal break; staff clock out for it (Colorado: 5). Blank = no meal break rule.'],
  ['Meal break length (minutes)', '30', 'How long the meal break is.'],
  ['Paid rest break (minutes per 4 hours)', '', 'Paid rest minutes owed for each 4 hours worked or major fraction (Colorado: 10). Blank = none. A missed one is paid as extra time on payroll.'],
  ['Pay period length (days)', '', 'For Pay period = Custom: how many days each pay period lasts, counted from Pay period starts on.'],
  ['Pay period split day', '15', 'For Twice a month: the last day of the first half (15 = 1st–15th and 16th–end of the month).'],
  ['State rules last applied', '', 'Filled in by the app when it applies the state rules.'],
  ['App name', '', 'Short name on the top bar, the sign-in screen and the home-screen icon, e.g. "Main Street". Blank = Shop name.'],
  ['Company name', '', 'The full business name on recipe cards and printouts, e.g. "Main Street Coffee Co." Blank = Shop name.'],
  ['Brand color', '', "Main color: the top bar and main buttons. Pick one dark enough for white text. Blank = the app's own colors."],
  ['Accent color', '', 'Second color: links, highlights and selected tabs. Blank = the Brand color.'],
  ['Heading font', '', "Font for headings (free Google Fonts, so any client can use them). Blank = the app's own."],
  ['Brand logo', '', 'The logo on sign-in and loading screens (uploaded in Shop setup › Branding; the file is in Drive folder › Branding).'],
  ['Brand icon', '', 'The square icon for the home screen and the small mark on the top bar (uploaded in Shop setup › Branding).'],
  ['Drive folder', '', "This shop's folder in Drive. HR records, Training records, Payroll and Documents are made inside it the first time something is filed (Shop setup can make it for you)."],
];

/** {{token}} → the setting it shows. Money settings get a $; blank settings show a dash. */
const SETUP_TOKENS_ = {
  shop: 'Shop name',
  address: 'Address',
  phone: 'Phone',
  hours: 'Hours',
  instagram: 'Instagram',
  website: 'Website',
  wifi: 'Guest Wi-Fi network',
  'wifi password': 'Guest Wi-Fi password',
  state: 'State',
  'minimum wage': 'Minimum wage ($/hr)',
  'tipped wage': 'Tipped minimum wage ($/hr)',
  'food handler': 'Food handler requirement',
  'food handler law': 'Food handler law',
  'food handler days': 'Food handler due (days after added)',
  'food handler max': 'Food handler reimbursement (max $)',
  drawer: 'Drawer starting cash',
  owner: 'Owner contact',
  overtime: 'Overtime after (hours a week)',
};
const SETUP_MONEY_ = ['minimum wage', 'tipped wage', 'food handler max', 'drawer'];

/** Fills {{tokens}} with this shop's settings. Unknown tokens ({{deposit}}, {{list …}}) are left for the Manual renderer. */
function setupFill_(text) {
  const s = String(text == null ? '' : text);
  if (s.indexOf('{{') < 0) return s;
  const ss = SpreadsheetApp.getActive();
  return s.replace(/\{\{\s*([a-z][a-z \-]*?)\s*\}\}/gi, (all, k) => {
    const key = k.toLowerCase().replace(/\s+/g, ' ');
    if (!SETUP_TOKENS_[key]) return all;
    let v = String(setting_(ss, SETUP_TOKENS_[key]) || '').trim();
    if (key === 'owner') v = v.split(',')[0].trim();
    if (v && SETUP_MONEY_.indexOf(key) >= 0 && !isNaN(Number(v.replace(/[$,]/g, ''))))
      v = '$' + Number(v.replace(/[$,]/g, '')).toFixed(2).replace(/\.00$/, '');
    return v || '—';
  });
}

/* ---------------- what the setup screen edits ---------------- */
// kinds: text, long, money, number, onoff, select:<a|b|c>, date, time, link, folder, list, master, secret
const BRAND_FONTS_ = ['Oswald', 'Bebas Neue', 'Archivo Narrow', 'Barlow Condensed', 'Josefin Sans', 'Montserrat', 'DM Serif Display', 'Playfair Display', 'Fraunces', 'Space Grotesk'];
const SETUP_GROUPS_ = [
  {
    name: 'Branding',
    desc: 'Your name, logo, icon, colors and heading font. Images are kept in Drive folder › Branding.',
    brand: true,
    fields: [
      ['App name', 'text'],
      ['Company name', 'text'],
      ['Brand color', 'color'],
      ['Accent color', 'color'],
      ['Heading font', 'select:|' + BRAND_FONTS_.join('|')],
    ],
  },
  {
    name: 'Shop profile',
    desc: 'Shown in the Manual wherever it says {{address}}, {{hours}} and so on.',
    fields: [
      ['Shop name', 'text'],
      ['Address', 'text'],
      ['Phone', 'text'],
      ['Hours', 'text'],
      ['State', 'text'],
      ['City or county', 'text'],
      ['Instagram', 'text'],
      ['Website', 'text'],
      ['Guest Wi-Fi network', 'text'],
      ['Guest Wi-Fi password', 'text'],
      ['Owner contact', 'text'],
    ],
  },
  {
    name: 'Wages & pay',
    desc: 'With Follow state law On, the wage, overtime and break lines are set from State and City or county and grey out. Pay period: Monthly starts on the day of the month in Pay period starts on; Custom repeats every Pay period length (days) from that date.',
    fields: [
      ['Follow state law', 'onoff'],
      ['Minimum wage ($/hr)', 'money'],
      ['Tipped minimum wage ($/hr)', 'money'],
      ['Overtime after (hours a week)', 'number'],
      ['Overtime after (hours a day)', 'number'],
      ['Overtime rate', 'number'],
      ['Meal break after (hours)', 'number'],
      ['Meal break length (minutes)', 'number'],
      ['Paid rest break (minutes per 4 hours)', 'number'],
      ['Pay period', 'select:Weekly|Every 2 weeks|Twice a month|Monthly|Custom'],
      ['Pay period starts on', 'date'],
      ['Pay period split day', 'number'],
      ['Pay period length (days)', 'number'],
      ['Labor cost extra (%)', 'number'],
      ['Drawer starting cash', 'money'],
    ],
  },
  {
    name: 'Food handler & training',
    desc: '',
    fields: [
      ['Food handler requirement', 'text'],
      ['Food handler law', 'text'],
      ['Food handler due (days after added)', 'number'],
      ['Food handler reimbursement (max $)', 'money'],
      ['Manual version', 'text'],
      ['Lock tests until the manual is signed', 'onoff'],
    ],
  },
  {
    name: 'Schedule & time clock',
    desc: '',
    fields: [
      ['Positions', 'list'],
      ['Shift presets', 'list'],
      ['Schedule days shown', 'number'],
      ['Late after (minutes)', 'number'],
      ['Flag shifts over by (minutes)', 'text'],
      ['Auto clock-out at', 'text'],
      ['Require shift handoff to clock out', 'onoff'],
      ['Shift types', 'list'],
      ['Clock-in types for staff', 'list'],
      ['Clock-in types for leads', 'list'],
      ['Clock-in types for managers', 'list'],
      ['Clock-in types for payroll', 'list'],
      ['Shop location (lat, lng)', 'text'],
      ['Clock-in distance (meters)', 'number'],
    ],
  },
  {
    name: 'Checklists & prep',
    desc: '',
    fields: [
      ['Checklist lists', 'list'],
      ['Closer follow-up task', 'text'],
      ['Prep options (not recipes)', 'list'],
    ],
  },
  {
    name: 'Espresso dial-in',
    desc: "The espressos on the Dial-in helper and their targets. Baristas only change the grind; ranges like 26-30.",
    fields: [1, 2].flatMap((n) => [
      ['Espresso ' + n + ' name', 'text'],
      ['Espresso ' + n + ' controlled by', 'select:Weight|Time'],
      ['Espresso ' + n + ' dose (g)', 'text'],
      ['Espresso ' + n + ' weight out (g)', 'text'],
      ['Espresso ' + n + ' time (sec)', 'text'],
      ['Espresso ' + n + ' notes', 'text'],
    ]).concat([['Lead override margin', 'text']]),
  },
  {
    name: 'Reminders',
    desc: '',
    fields: [
      ['Shift reminders by', 'select:Push|Push or email|Push and email'],
      ['Shift reminder emails', 'onoff'],
      ['Night-before reminder at', 'time'],
      ['Hours-before reminder', 'number'],
      ['Default reminders', 'select:Night before|Before shift|Both|Off'],
      ['Email schedule changes', 'onoff'],
    ],
  },
  {
    name: 'Drive, sheets & docs',
    desc: 'Paste a link to a Google Sheet, Doc or Drive folder.',
    fields: [
      ['Drive folder', 'folder'],
      ['HR folder', 'folder'],
      ['Training records folder', 'folder'],
      ['Payroll folder', 'folder'],
      ['Payroll template', 'link'],
      ['Inventory sheet', 'link'],
      ['Inventory tabs', 'list'],
      ['Menu COGS sheet', 'link'],
      ['Prep COGS sheet', 'link'],
      ['Drink Build Menu doc', 'link'],
      ['Test portal', 'link'],
      ['Test results sheet', 'link'],
      ['Sales report search', 'text'],
    ],
  },
  {
    name: 'Server & services',
    desc: 'Master Admin only. Changing these can sign everyone out or stop Messages – check twice.',
    master: true,
    fields: [
      ['Server address', 'link'],
      ['App address', 'link'],
      ['Location key', 'text'],
      ['Data service address', 'link'],
      ['Data service secret', 'secret'],
      ['Chat service address', 'link'],
      ['Chat service secret', 'secret'],
      ['Push service address', 'link'],
      ['Push service secret', 'secret'],
      ['Push public key', 'text'],
      ['Training service secret', 'secret'],
      ['Ask for the code again every', 'number'],
      ['Managers sign in again every', 'number'],
      ['Delete chat photos after (days)', 'number'],
    ],
  },
];

/** Content tabs edited row by row. cols: [header, kind]; kind as above plus 'md' (Manual formatting) and 'key'. */
const SETUP_TABS_ = [
  {
    tab: 'Manual',
    name: 'Employee Manual',
    desc: 'Chapters and sections everyone reads and signs. Use {{address}}, {{minimum wage}}… for anything that differs by location.',
    group: 0,
    title: 2,
    md: true,
    cols: [['Chapter', 'key'], ['Chapter intro (first row of a chapter)', 'text'], ['Section', 'text'], ['Text', 'md'], ['Order', 'number'], ['Active', 'onoff']],
  },
  {
    tab: 'Manual checks',
    name: 'Manual quiz',
    desc: 'One question per row, matched to a chapter by name. The right answer goes first; the app shuffles them.',
    group: 0,
    title: 1,
    cols: [['Chapter', 'key'], ['Question', 'text'], ['Right answer', 'text'], ['Wrong answer 1', 'text'], ['Wrong answer 2', 'text'], ['Wrong answer 3', 'text'], ['Why (shown after a right answer)', 'text'], ['Active', 'onoff']],
  },
  {
    tab: 'Resource pages',
    name: 'Guides & policies',
    desc: 'Resource pages such as the Drawer Closing Guide and the Policy Booklet, one row per section.',
    group: 0,
    title: 4,
    md: true,
    cols: [['Page', 'key'], ['Who sees it', 'select:Everyone|Leads and managers'], ['Icon', 'text'], ['Summary', 'text'], ['Section', 'text'], ['Text', 'md'], ['Order', 'number'], ['Active', 'onoff']],
  },
  {
    tab: 'Checklists',
    name: 'Shift checklists',
    desc: 'Opening, Mid, Closing and Side work tasks. Days: blank = every day, or e.g. Mon, Thu.',
    group: 0,
    title: 1,
    cols: [['List', 'key'], ['Task', 'text'], ['Order', 'number'], ['Active', 'onoff'], ['Notes', 'long'], ['Days (blank = every day)', 'text'], ['Section', 'text']],
  },
  {
    tab: 'Training items',
    name: 'Skill checklist',
    desc: 'What trainers check off for each new hire.',
    group: 0,
    title: 1,
    cols: [['Section', 'key'], ['Skill', 'text'], ['Standard', 'long'], ['Order', 'number']],
  },
  {
    tab: 'Links',
    name: 'Documents',
    desc: 'Links to Google Docs, Drive files and websites, shown under Resources.',
    group: 5,
    title: 0,
    cols: [['Name', 'key'], ['Link', 'text'], ['Who sees it', 'select:Everyone|Leads and managers|Managers'], ['Order', 'number'], ['Opens in (blank = the app, or Drive)', 'text'], ['Group (shop iPad tab)', 'text']],
  },
  {
    tab: 'Tests',
    name: 'Tests',
    desc: 'Certification tests from the test portal.',
    group: -1,
    title: 0,
    cols: [['Test', 'key'], ['Link', 'text'], ['Results tab', 'text'], ['Must have passed first', 'text'], ['Who sees it', 'select:Everyone|Leads and managers|Managers'], ['Order', 'number'], ['Also allowed', 'text'], ['Not allowed', 'text']],
  },
];

const US_STATES_ = ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'];

/* ---------------- entry point: post({ fn: 'setup', token, call, args }) ---------------- */
function setupApi_(token, call, a) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token);
  a = a || {};
  const master = isMaster_(me);
  // Leads may read the checklists and suggest changes; a manager approves them
  if (me.role === 'Lead' && !master) {
    if (String(call) === 'clData') return setupClData_(ss, me);
    if (String(call) === 'suggest') return setupSuggest_(ss, me, a);
    if (String(call) === 'unsuggest') return setupUnsuggest_(ss, me, a);
  }
  if (me.role !== 'Manager' && !master) throw new Error('Only managers can set up the shop');
  switch (String(call)) {
    case 'clData':
      return setupClData_(ss, me);
    case 'suggest':
      return setupSuggest_(ss, me, a);
    case 'unsuggest':
      return setupUnsuggest_(ss, me, a);
    case 'decide':
      return setupDecide_(ss, me, a);
    case 'clLists':
      return setupClLists_(ss, me, a);
    case 'reorder':
      return setupReorder_(ss, me, a);
    case 'group':
      return setupGroup_(ss, me, a);
    case 'load':
      return setupLoad_(ss, me, master);
    case 'saveSettings':
      return setupSaveSettings_(ss, me, master, a.values || {});
    case 'rows':
      return setupRows_(ss, String(a.tab || ''));
    case 'saveRow':
      return setupSaveRow_(ss, me, a);
    case 'deleteRow':
      return setupDeleteRow_(ss, me, a);
    case 'folders':
      return setupFolders_(ss, me);
    case 'brandUpload':
      return Object.assign(brandUpload_(ss, me, a), setupLoad_(ss, me, master));
    case 'brandClear':
      setupWriteSetting_(ss, a.kind === 'icon' ? 'Brand icon' : 'Brand logo', '');
      CACHE_().remove('BRAND_IMG');
      setupAudit_(ss, me, 'Shop setup: removed the ' + (a.kind === 'icon' ? 'icon' : 'logo'));
      return setupLoad_(ss, me, master);
    case 'law':
      return Object.assign({ law: setupApplyLaw_(ss, me) }, setupLoad_(ss, me, master));
    case 'docs':
      if (!setupIsNew_() && !(master && String(a.force) === '1'))
        throw new Error("This shop's documents are its originals. Only a Master Admin can copy them, and only on purpose");
      return Object.assign(setupDocs_(ss, me), setupLoad_(ss, me, master));
  }
  throw new Error('Unknown request');
}

function setupLoad_(ss, me, master) {
  setupEnsureSettings_(ss);
  const rows = vals_(ss.getSheetByName('Settings')),
    find = (l) => rows.find((r) => String(r[0]).trim() === l) || [l, '', ''],
    L = lawFor_(ss),
    lawOn = !!L.rules,
    lawName = L.place;
  const groups = roGroups_(SETUP_GROUPS_).filter((g) => !g.master || master).map((g) => ({
    name: g.name,
    desc: g.desc,
    brand: !!g.brand,
    fields: g.fields.map(([label, kind]) => {
      const r = find(label),
        secret = kind === 'secret';
      let v = r[1] instanceof Date ? Utilities.formatDate(r[1], ss.getSpreadsheetTimeZone(), label === 'Manual version' ? 'yyyy-MM' : 'yyyy-MM-dd') : String(r[1] == null ? '' : r[1]);
      if (secret) v = setting_(ss, label) ? '(set)' : '';
      const law = lawOn && LAW_LABELS_.indexOf(label) >= 0;
      return { label, kind, value: v, help: (law ? 'Set by ' + lawName + ' law. ' : '') + roHelp_(String(r[2] || '')), locked: law };
    }),
  }));
  return {
    ok: true,
    master,
    groups,
    tabs: roLists_(SETUP_TABS_).map((t) => ({ tab: t.tab, name: t.name, desc: t.desc, count: setupCount_(ss, t) })),
    progress: setupProgress_(ss),
    folder: setupFolderUrl_(ss),
    newLoc: setupIsNew_(),
    brand: brandState_(ss),
    tokens: Object.keys(SETUP_TOKENS_),
  };
}
function setupCount_(ss, t) {
  const sh = ss.getSheetByName(t.tab);
  if (!sh) return 0;
  return vals_(sh).filter((r) => String(r[0]).trim() && (t.cols.findIndex((c) => c[1] === 'onoff') < 0 || trOn_(r[t.cols.findIndex((c) => c[1] === 'onoff')]))).length;
}
/** Settings rows this file needs, added at the bottom of the Settings tab the first time. */
function setupEnsureSettings_(ss) {
  const sh = ss.getSheetByName('Settings');
  const have = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues().flat().map((x) => String(x).trim());
  const add = SETUP_SETTINGS_.filter((s) => have.indexOf(s[0]) < 0);
  if (add.length) {
    sh.getRange(sh.getLastRow() + 1, 1, add.length, 3).setValues(add);
    sh.getRange(sh.getLastRow() - add.length + 1, 2, add.length, 1).setBackground('#fff8e1');
    dirty_('Settings');
  }
}
function setupFieldKind_(label, master) {
  for (const g of SETUP_GROUPS_.concat(roHome_() ? RO_GROUP_ : [])) {
    if (g.master && !master) continue;
    const f = g.fields.find((x) => x[0] === label);
    if (f) return f[1];
  }
  return null;
}
function setupSaveSettings_(ss, me, master, values) {
  setupEnsureSettings_(ss);
  const sh = ss.getSheetByName('Settings'),
    labels = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().flat().map((x) => String(x).trim()),
    changed = [];
  Object.keys(values).forEach((label) => {
    const kind = setupFieldKind_(label, master);
    if (!kind) throw new Error(label + ' can only be changed by a Master Admin');
    if (LAW_LABELS_.indexOf(label) >= 0 && lawFor_(ss).rules && !('Follow state law' in values && /^off$/i.test(values['Follow state law'])))
      throw new Error(label + ' is set by state law. Turn Follow state law Off to set it yourself');
    let v = String(values[label] == null ? '' : values[label]).trim();
    if (kind === 'secret') {
      if (!v || v === '(set)') return; // left as it was
      PROPS_().setProperty(label, v.slice(0, 500));
      const i = labels.indexOf(label);
      if (i >= 0) sh.getRange(i + 1, 2).setValue(SECRET_NOTE_);
      changed.push(label);
      return;
    }
    if (kind === 'money' || kind === 'number') {
      const n = v.replace(/[$,%\s]/g, '');
      if (n !== '' && isNaN(Number(n))) throw new Error(label + ' needs a number');
      v = n;
    }
    if (kind === 'onoff' && v && !/^(on|off)$/i.test(v)) throw new Error(label + ' is On or Off');
    if (kind === 'date' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error(label + ' needs a date');
    if (kind === 'time' && v && !/^\d{1,2}:\d{2}$/.test(v)) throw new Error(label + ' needs a time like 19:00');
    if (kind === 'color' && v && !/^#[0-9a-f]{6}$/i.test(v)) throw new Error(label + ' needs a color like #2f5d50');
    v = clean_(v, kind === 'list' || kind === 'text' ? 2000 : 500);
    let i = labels.indexOf(label);
    if (i < 0) {
      sh.appendRow([label, '', '']);
      labels.push(label);
      i = labels.length - 1;
    }
    const cell = sh.getRange(i + 1, 2);
    const old = cell.getValue() instanceof Date ? null : String(cell.getValue());
    if (old === v) return;
    cell.setNumberFormat('@').setValue(v);
    changed.push(label);
  });
  let law = null;
  if (changed.length) {
    dirty_('Settings');
    MEMO_ = {};
    CACHE_().remove('BRAND_IMG');
    setupAudit_(ss, me, 'Shop setup: changed ' + changed.join(', '));
    if (changed.some((l) => ['State', 'City or county', 'Follow state law'].indexOf(l) >= 0)) law = setupApplyLaw_(ss, me);
  }
  return Object.assign(setupLoad_(ss, me, master), { changed, law });
}

/* ---------------- content tabs ---------------- */
function setupTab_(name) {
  const t = SETUP_TABS_.find((x) => x.tab === name);
  if (!t) throw new Error("That part can't be edited here");
  return t;
}
const setupStr_ = (x) => (x instanceof Date ? x.toISOString() : x === true ? 'TRUE' : x === false ? 'FALSE' : String(x == null ? '' : x));
function setupRows_(ss, name) {
  const t = setupTab_(name);
  if (!ss.getSheetByName(t.tab)) buildTab_(ss, t.tab);
  const sh = ss.getSheetByName(t.tab),
    n = t.cols.length,
    last = sh.getLastRow(),
    v = last > 1 ? sh.getRange(2, 1, last - 1, n).getValues() : [];
  const rows = [];
  v.forEach((r, i) => {
    if (!r.some((x) => String(x).trim() && x !== false)) return; // blank or only "FALSE"
    rows.push({ r: i + 2, v: r.map(setupStr_) });
  });
  const tokenVals = {};
  if (t.md) Object.keys(SETUP_TOKENS_).forEach((k) => (tokenVals[k] = setupFill_('{{' + k + '}}')));
  return { ok: true, tab: t.tab, name: t.name, desc: t.desc, cols: t.cols, group: t.group, title: t.title, md: !!t.md, rows, tokens: Object.keys(SETUP_TOKENS_), tokenVals };
}
function setupCell_(kind, x) {
  if (kind === 'onoff') return x === true || /^(true|on|yes|1)$/i.test(String(x));
  if (kind === 'number') return String(x).trim() === '' ? '' : Number(x) || 0;
  return clean_(x, kind === 'md' || kind === 'long' ? 40000 : 2000);
}
function setupSaveRow_(ss, me, a) {
  const t = setupTab_(String(a.tab || '')),
    sh = ss.getSheetByName(t.tab) || (buildTab_(ss, t.tab), ss.getSheetByName(t.tab)),
    n = t.cols.length,
    vals = (a.v || []).slice(0, n);
  if (!String(vals[0] || '').trim()) throw new Error(t.cols[0][0] + ' is needed');
  const out = t.cols.map((c, i) => setupCell_(c[1], vals[i] == null ? '' : vals[i]));
  let row = Number(a.r) || 0;
  if (row >= 2) {
    const cur = sh.getRange(row, 1, 1, n).getValues()[0].map(setupStr_);
    if (a.was && cur.join('\u0001') !== (a.was || []).map(String).join('\u0001'))
      throw new Error('Someone changed this row while you were editing. Reload and try again.');
  } else {
    // the first empty row (the tabs keep spare rows marked FALSE), else a new row at the bottom
    const last = sh.getLastRow(),
      v = last > 1 ? sh.getRange(2, 1, last - 1, n).getValues() : [];
    const i = v.findIndex((r) => !r.some((x) => String(x).trim() && x !== false));
    row = i >= 0 ? i + 2 : last + 1;
    if (t.cols.some((c) => c[0] === 'Order') && out[t.cols.findIndex((c) => c[0] === 'Order')] === '') {
      const oi = t.cols.findIndex((c) => c[0] === 'Order');
      out[oi] = v.reduce((m, r) => Math.max(m, Number(r[oi]) || 0), 0) + 1;
    }
  }
  sh.getRange(row, 1, 1, n).setValues([out]);
  sh.getRange(row, 1, 1, n).setWrap(true).setVerticalAlignment('top');
  dirty_(t.tab);
  MEMO_ = {};
  let note = '';
  if (t.tab === 'Manual' && String(a.resign) === '1') note = setupBumpManual_(ss);
  setupAudit_(ss, me, 'Shop setup: ' + t.name + ' · ' + String(out[t.title] || out[0]).slice(0, 80));
  return Object.assign(setupRows_(ss, t.tab), { saved: row, note });
}
function setupDeleteRow_(ss, me, a) {
  const t = setupTab_(String(a.tab || '')),
    sh = ss.getSheetByName(t.tab),
    n = t.cols.length,
    row = Number(a.r) || 0;
  if (!sh || row < 2 || row > sh.getLastRow()) throw new Error('That row is gone');
  const cur = sh.getRange(row, 1, 1, n).getValues()[0].map(setupStr_);
  if (cur.join('\u0001') !== (a.was || []).map(String).join('\u0001'))
    throw new Error('Someone changed this row while you were editing. Reload and try again.');
  sh.deleteRow(row);
  dirty_(t.tab);
  MEMO_ = {};
  setupAudit_(ss, me, 'Shop setup: deleted from ' + t.name + ' · ' + String(cur[t.title] || cur[0]).slice(0, 80));
  return setupRows_(ss, t.tab);
}
/** Everyone signs the Manual again: Manual version becomes today's date. */
function setupBumpManual_(ss) {
  const v = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd'),
    sh = ss.getSheetByName('Settings'),
    labels = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().flat().map((x) => String(x).trim()),
    i = labels.indexOf('Manual version');
  if (i < 0) sh.appendRow(['Manual version', "'" + v, '']);
  else sh.getRange(i + 1, 2).setNumberFormat('@').setValue(v);
  dirty_('Settings');
  return 'Everyone will be asked to sign the Manual again (version ' + v + ').';
}
function setupAudit_(ss, me, what) {
  try {
    (ss.getSheetByName('Audit') || (buildTab_(ss, 'Audit'), ss.getSheetByName('Audit'))).appendRow([new Date(), me.name, what]);
  } catch (e) {}
}

/* ---------------- Drive: one folder per shop, next to this sheet ---------------- */
const SETUP_SUBFOLDERS_ = [
  ['HR folder', 'HR records'],
  ['Training records folder', 'Training records'],
  ['Payroll folder', 'Payroll'],
  ['', 'Documents'],
];
function setupFolderUrl_(ss) {
  const id = driveId_2(setting_(ss, 'Drive folder'));
  if (!id) return '';
  try {
    const f = DriveApp.getFolderById(id);
    return f.isTrashed() ? '' : f.getUrl();
  } catch (e) {
    return '';
  }
}
/** This shop's Drive folder, made next to this sheet the first time (named after Settings › Shop name). */
function shopRoot_(ss, make) {
  const id = driveId_2(setting_(ss, 'Drive folder'));
  if (id) {
    try {
      const f = DriveApp.getFolderById(id);
      if (!f.isTrashed()) return f;
    } catch (e) {}
  }
  if (!make) return null;
  const name = (setting_(ss, 'Shop name') || ss.getName()) + ' – Team app files';
  const parents = DriveApp.getFileById(ss.getId()).getParents(),
    parent = parents.hasNext() ? parents.next() : DriveApp.getRootFolder(),
    same = parent.getFoldersByName(name),
    f = same.hasNext() ? same.next() : parent.createFolder(name);
  f.setDescription('Files the team app makes for ' + (setting_(ss, 'Shop name') || 'this shop') + '. Linked from Settings › Drive folder.');
  setupWriteSetting_(ss, 'Drive folder', f.getUrl());
  return f;
}
/**
 * The folder for one kind of record: the folder in its own setting if a manager picked one, else a subfolder of the
 * shop's Drive folder (made, and written into that setting, the first time). Returns a folder id.
 */
function shopFolder_(ss, label, sub) {
  const own = driveId_2(setting_(ss, label));
  if (own) return own;
  const root = shopRoot_(ss, true),
    it = root.getFoldersByName(sub),
    f = it.hasNext() ? it.next() : root.createFolder(sub);
  if (label) setupWriteSetting_(ss, label, f.getUrl());
  return f.getId();
}
function setupWriteSetting_(ss, label, value) {
  setupEnsureSettings_(ss);
  const sh = ss.getSheetByName('Settings'),
    labels = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().flat().map((x) => String(x).trim()),
    i = labels.indexOf(label);
  if (i < 0) sh.appendRow([label, value, '']);
  else sh.getRange(i + 1, 2).setValue(value);
  dirty_('Settings');
  MEMO_ = {};
}
function setupFolders_(ss, me) {
  const root = shopRoot_(ss, true);
  const made = SETUP_SUBFOLDERS_.filter((x) => !roHome_() || !x[0] || (x[1] === 'Payroll' && feat_('payroll'))).map(([label, sub]) => {
    const had = label && driveId_2(setting_(ss, label));
    if (had) return sub + ': kept the folder already in Settings';
    shopFolder_(ss, label, sub);
    return sub + ': ready';
  });
  setupAudit_(ss, me, 'Shop setup: Drive folders');
  return Object.assign(setupLoad_(ss, me, isMaster_(me)), { made, folder: root.getUrl() });
}

/* ---------------- setup progress: what's still missing ---------------- */
function setupProgress_(ss) {
  const s = (l) => String(setting_(ss, l) || '').trim(),
    tz = ss.getSpreadsheetTimeZone(),
    out = [],
    add = (ok, label, hint, go) => out.push({ ok: !!ok, label, hint: ok ? '' : hint, go: go || '' });
  const prof = ['Address', 'Phone', 'Hours', 'State'].filter((l) => !s(l));
  add(!prof.length, 'Shop profile', 'Missing: ' + prof.join(', '), 'Shop profile');
  add(s('Minimum wage ($/hr)'), 'Minimum wage', 'Add the minimum wage for this location', 'Wages & pay');
  {
    const L = lawFor_(ss);
    if (!/^off$/i.test(s('Follow state law') || 'On'))
      add(L.rules && !L.warn.length, 'State law rules', !s('State') ? 'Add the State in Shop profile' : !L.rules ? s('State') + " rules aren't built into the app yet – set wages and breaks by hand, or turn Follow state law Off" : L.warn.join(' '), L.rules ? 'Wages & pay' : 'Shop profile');
  }
  if (feat_('foodhandler')) add(s('Food handler requirement'), 'Food handler rule', 'Say what certificate is needed, or turn the Food handler tracker off (Master admin)', 'Food handler & training');
  const users = vals_(ss.getSheetByName('Users')).filter((r) => String(r[0]).trim() && truthy_(r[3]) && !isShop_(r));
  add(users.filter((r) => role_(r[1]) !== 'Manager').length >= 2, 'Team', 'Add your staff and leads (More › Team)', 'team');
  if (feat_('schedule')) {
    const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
      soon = Utilities.formatDate(new Date(Date.now() + 14 * 864e5), tz, 'yyyy-MM-dd');
    const n = vals_(ss.getSheetByName('Shifts')).filter((r) => {
      const d = ymd_(r[0], tz);
      return d && d >= today && d <= soon;
    }).length;
    add(n, 'Schedule', 'No shifts in the next two weeks', 'schedule');
  }
  add(driveId_2(s('Drive folder')), 'Drive folder', 'Make the shop folder so forms, records and payroll file in one place', 'folders');
  if (feat_('chat')) add(s('Chat service address') && setting_(ss, 'Chat service secret'), 'Live messages', 'Messages are running from the sheet (slower). A Master Admin adds the chat service address and secret', 'Server & services');
  if (feat_('recipes')) {
    const n = vals_(ss.getSheetByName('Recipes')).filter((r) => String(r[0]).trim() && trOn_(r[10])).length;
    add(n >= 5, 'Recipes', n + ' recipe' + (n === 1 ? '' : 's') + ' so far – add the rest in Recipes', 'recipes');
  }
  if (feat_('resources') && setupIsNew_()) {
    const other = setupForeignLinks_(ss).length;
    add(!other, 'Documents', other + ' document link' + (other === 1 ? '' : 's') + " still open another location's files – make this shop's own copies", 'docs');
  }
  if (feat_('inventory')) add(s('Inventory sheet'), 'Inventory sheet', 'Link the inventory and reorder sheet', 'Drive, sheets & docs');
  if (feat_('payroll')) add(s('Payroll template'), 'Payroll template', 'Link the payroll workbook to copy each pay period', 'Drive, sheets & docs');
  if (roHome_()) {
    out.forEach((x) => x.go === 'Shop profile' && ((x.go = 'Roastery profile'), (x.label = x.label === 'Shop profile' ? 'Roastery profile' : x.label), (x.hint = x.hint.replace('Shop profile', 'Roastery profile'))));
    return out;
  }
  // the Manual and guides: tokens with nothing behind them, and other states named in the text
  const text = setupContentText_(ss),
    blank = Object.keys(SETUP_TOKENS_).filter((k) => new RegExp('\\{\\{\\s*' + k.replace(/ /g, '\\s+') + '\\s*\\}\\}', 'i').test(text) && !s(SETUP_TOKENS_[k]));
  add(!blank.length, 'Manual blanks', 'Used in the Manual but not filled in: ' + blank.map((k) => SETUP_TOKENS_[k]).join(', '), 'Shop profile');
  const here = s('State').toLowerCase(),
    others = US_STATES_.filter((st) => st.toLowerCase() !== here && new RegExp('(^|[^A-Za-z])' + (st === 'Virginia' ? '(?<!West )' : '') + st + '(?![A-Za-z])').test(text));
  add(!others.length, 'Other states in the Manual', 'Mentions ' + others.join(', ') + ' – change it to {{state}} or this shop\'s rule', 'content');
  return out;
}
function setupContentText_(ss) {
  return ['Manual', 'Manual checks', 'Resource pages', 'Training items']
    .map((n) => {
      const sh = ss.getSheetByName(n);
      return sh ? vals_(sh).map((r) => r.join(' ')).join('\n') : '';
    })
    .join('\n');
}

/* ---------------- this shop's own documents ---------------- */
/** A location made from a copy of another location's sheet (Team › Set up marks it). The first location's documents are its originals and are never copied. */
const setupIsNew_ = () => PROPS_().getProperty('NEW_LOCATION') === '1';
/** Links to files this shop shares on purpose (the test portal's results sheet), never copied. */
function setupSharedIds_(ss) {
  return ['Test results sheet', 'Test portal'].map((l) => driveId_2(setting_(ss, l))).filter(Boolean);
}
function setupOwnIds_() {
  try {
    return JSON.parse(PROPS_().getProperty('OWN_DOCS') || '[]');
  } catch (e) {
    return [];
  }
}
/** Links rows that point at a Drive file this shop hasn't made its own copy of yet. */
function setupForeignLinks_(ss) {
  const own = setupOwnIds_(),
    shared = setupSharedIds_(ss),
    sh = ss.getSheetByName('Links');
  if (!sh) return [];
  return vals_(sh)
    .map((r, i) => ({ row: i + 2, name: String(r[0]).trim(), id: /google\.com/.test(String(r[1])) ? driveId_2(r[1]) : '' }))
    .filter((x) => x.name && x.id && own.indexOf(x.id) < 0 && shared.indexOf(x.id) < 0);
}
/** True when a file already sits somewhere inside this shop's Drive folder. */
function setupInsideShop_(file, rootId) {
  let it = file.getParents(),
    depth = 0;
  while (it.hasNext() && depth < 4) {
    const f = it.next();
    if (f.getId() === rootId) return true;
    it = f.getParents();
    depth++;
  }
  return false;
}
/**
 * Gives this shop its own copy of every document on the Links tab (into Drive folder › Documents, named
 * "<name> – <Shop name>") and points the link at the copy. Files already inside this shop's folder are kept.
 * Originals are only read, never changed. Runs from Shop setup, and by itself when a sheet copy is set up as a
 * new location (Team › Set up).
 */
function setupDocs_(ss, me) {
  const root = shopRoot_(ss, true),
    docsId = shopFolder_(ss, '', 'Documents'),
    docs = DriveApp.getFolderById(docsId),
    shop = setting_(ss, 'Shop name') || ss.getName(),
    sh = ss.getSheetByName('Links'),
    own = setupOwnIds_(),
    done = [],
    kept = [],
    failed = [];
  SETUP_SUBFOLDERS_.forEach(([label, sub]) => label && shopFolder_(ss, label, sub));
  setupForeignLinks_(ss).forEach((x) => {
    try {
      const f = DriveApp.getFileById(x.id);
      if (setupInsideShop_(f, root.getId())) {
        own.push(x.id);
        kept.push(x.name);
        return;
      }
      const base = f.getName().replace(/\.pdf$/i, '').replace(/\s+–\s+[^–]+$/, ''),
        ext = /\.pdf$/i.test(f.getName()) ? '.pdf' : '',
        copy = f.makeCopy(base + ' – ' + shop + ext, docs);
      sh.getRange(x.row, 2).setValue(copy.getUrl());
      own.push(copy.getId());
      done.push(x.name);
    } catch (e) {
      failed.push(x.name + ' (' + String((e && e.message) || e).slice(0, 80) + ')');
    }
  });
  PROPS_().setProperty('OWN_DOCS', JSON.stringify([...new Set(own)].slice(-300)));
  // the Drink Build Menu doc: a new one for this shop, filled from its own Recipes tab once there are recipes
  let menu = '';
  if (!driveId_2(setting_(ss, 'Drink Build Menu doc'))) {
    const n = vals_(ss.getSheetByName('Recipes')).filter((r) => String(r[0]).trim() && /drink/i.test(String(r[1])) && trOn_(r[10])).length;
    if (n >= 5) {
      const d = DocumentApp.create('Drink Build Menu – ' + shop);
      DriveApp.getFileById(d.getId()).moveTo(docs);
      setupWriteSetting_(ss, 'Drink Build Menu doc', d.getUrl());
      try {
        trMenuDoc_(ss);
      } catch (e) {}
      menu = 'Drink Build Menu made from your ' + n + ' drink recipes.';
    } else menu = 'Drink Build Menu: add at least 5 drink recipes first, then run this again.';
  }
  dirty_('Links');
  MEMO_ = {};
  if (me) setupAudit_(ss, me, 'Shop setup: own documents – copied ' + done.length + (failed.length ? ', failed ' + failed.length : ''));
  return { ok: true, copied: done, kept, failed, menu, folder: root.getUrl() };
}
/** Team › Set up on a copied sheet: name the new location, then make its Drive folder and its own documents. */
function setupNewLocation_(ss) {
  const ui = SpreadsheetApp.getUi(),
    cur = setting_(ss, 'Shop name');
  const r = ui.prompt('New location', 'This sheet is a copy. What is the new shop called? (now: ' + cur + ')', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const name = r.getResponseText().trim();
  if (name) setupWriteSetting_(ss, 'Shop name', name);
  // folder settings copied from the other location must not be reused: clear them, then make this shop's own
  ['Drive folder', 'HR folder', 'Training records folder', 'Payroll folder', 'Drink Build Menu doc'].forEach((l) => setupWriteSetting_(ss, l, ''));
  PROPS_().deleteProperty('OWN_DOCS');
  PROPS_().setProperty('NEW_LOCATION', '1');
  PROPS_().deleteProperty('PHOTO_FOLDER');
  const out = setupDocs_(ss, null);
  ui.alert(
    'New location ready in Drive',
    'Made "' + (setting_(ss, 'Shop name') || name) + ' – Team app files" next to this sheet with its own copies of ' + out.copied.length + ' documents.' + (out.failed.length ? '\n\nCould not copy: ' + out.failed.join(', ') : '') + '\n\nNext: open the app as a manager › More › Shop setup.',
    ui.ButtonSet.OK
  );
}

/* ---------------- state and local labor law ---------------- */
/**
 * Wage, overtime and break rules by state (and city or county), with the dates they take effect. With Settings ›
 * Follow state law On, these settings are kept to the rules and change by themselves on each effective date (checked
 * once a day). Update this table each December when states publish next year's rates; Setup progress warns when a
 * shop's state has no rate for the current year. Not legal advice – check the posters each year.
 */
const LAW_LABELS_ = [
  'Minimum wage ($/hr)',
  'Tipped minimum wage ($/hr)',
  'Overtime after (hours a week)',
  'Overtime after (hours a day)',
  'Overtime rate',
  'Meal break after (hours)',
  'Meal break length (minutes)',
  'Paid rest break (minutes per 4 hours)',
];
const LAWS_ = {
  // min: [[effective date, $/hr]…]; tipCash: fixed cash wage, or tipCredit: amount below the minimum
  federal: { name: 'federal', min: [['2009-07-24', 7.25]], tipCash: 2.13, otWeek: 40, otDay: '', otRate: 1.5, meal: '', mealMin: '', rest: '' },
  texas: { name: 'Texas', min: [['2009-07-24', 7.25]], tipCash: 2.13, otWeek: 40, otDay: '', otRate: 1.5, meal: '', mealMin: '', rest: '', through: 9999, source: 'Texas follows the federal minimum wage; no state meal or rest break law' },
  colorado: {
    name: 'Colorado',
    min: [
      ['2026-01-01', 15.16],
      ['2027-01-01', 15.71],
    ],
    tipCredit: 3.02,
    otWeek: 40,
    otDay: 12,
    otRate: 1.5,
    meal: 5,
    mealMin: 30,
    rest: 10,
    through: 2027,
    source: 'COMPS Order #40 (2026); 2027 minimum from CDLE',
    local: {
      denver: { name: 'Denver', min: [['2026-01-01', 19.84]], through: 2026 },
      boulder: { name: 'Boulder', min: [['2026-01-01', 18.17]], through: 2026 },
      'boulder county': { name: 'Boulder County', min: [['2026-01-01', 17.43]], through: 2026 },
    },
  },
};
/** The rules for this shop on a date: { rules, place, values: {setting: value}, warn: [] }. rules is null when off or unknown. */
function lawFor_(ss, day) {
  const st = String(setting_(ss, 'State') || '').trim().toLowerCase(),
    city = String(setting_(ss, 'City or county') || '').trim().toLowerCase().replace(/\s+/g, ' '),
    on = !/^off$/i.test(String(setting_(ss, 'Follow state law') || 'On').trim()),
    today = day || Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd'),
    out = { rules: null, place: '', values: {}, warn: [] };
  const R = on && st ? LAWS_[st] : null;
  if (!R) return out;
  const loc = (R.local || {})[city] || null,
    pick = (list) => (list.filter((x) => x[0] <= today).pop() || [])[1],
    year = Number(today.slice(0, 4));
  let min = pick(R.min);
  out.place = R.name;
  if (loc) {
    const lm = pick(loc.min);
    if (lm && lm > min) min = lm; // the higher of state and local wins
    out.place = loc.name + ', ' + R.name;
    if ((loc.through || 0) < year) out.warn.push(loc.name + "'s " + year + ' minimum wage isn\'t in the app yet – check the city\'s rate and tell Claude to add it.');
  } else if (city) out.warn.push(String(setting_(ss, 'City or county')).trim() + " doesn't have its own minimum wage in the app, so the state rate is used. If it has one, add it to the app.");
  if ((R.through || 0) < year) out.warn.push(R.name + "'s " + year + ' rates aren\'t in the app yet – check the new state poster and tell Claude to add them.');
  const tipped = R.tipCash != null ? R.tipCash : min - (R.tipCredit || 0);
  const v = out.values;
  v['Minimum wage ($/hr)'] = min.toFixed(2);
  v['Tipped minimum wage ($/hr)'] = tipped.toFixed(2);
  v['Overtime after (hours a week)'] = String(R.otWeek);
  v['Overtime after (hours a day)'] = String(R.otDay);
  v['Overtime rate'] = String(R.otRate);
  v['Meal break after (hours)'] = String(R.meal);
  v['Meal break length (minutes)'] = String(R.mealMin || 30);
  v['Paid rest break (minutes per 4 hours)'] = String(R.rest);
  out.rules = R;
  out.source = R.source || '';
  return out;
}
/** Writes the rules into Settings (only lines that differ). Returns what changed. */
function setupApplyLaw_(ss, me) {
  const L = lawFor_(ss);
  if (!L.rules) return { place: '', changed: [], warn: L.warn };
  const changed = [];
  Object.keys(L.values).forEach((label) => {
    const want = L.values[label],
      cur = String(setting_(ss, label) || '').replace(/[$,\s]/g, '');
    if (Number(cur) === Number(want) && (cur === '') === (want === '')) return;
    setupWriteSetting_(ss, label, want);
    changed.push(label + ' → ' + (want === '' ? 'none' : want));
  });
  setupWriteSetting_(ss, 'State rules last applied', Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd') + ' · ' + L.place + (L.source ? ' · ' + L.source : ''));
  if (changed.length) setupAudit_(ss, me || { name: 'State law' }, 'State law (' + L.place + '): ' + changed.join(', '));
  return { place: L.place, changed, warn: L.warn };
}
/** Once a day from the 15-minute trigger: a new minimum wage (or other rule) takes effect on its date by itself. */
function setupLawTick_(ss) {
  const tz = ss.getSpreadsheetTimeZone(),
    day = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    pr = PROPS_();
  if (pr.getProperty('LAW_DAY') === day) return;
  pr.setProperty('LAW_DAY', day);
  const r = setupApplyLaw_(ss, null);
  if (r.changed.length) {
    try {
      const us = vals_(ss.getSheetByName('Users')).filter((u) => truthy_(u[3]) && u[6] && role_(u[1]) === 'Manager');
      push_(ss, us.map((u) => ({ uid: String(u[6]), kind: 'news', title: r.place + ' rules changed today', body: r.changed.join(', ').slice(0, 180), url: '?go=more', tag: 'law' })));
    } catch (e) {}
  }
}

/* ---------------- branding: name, colors, font, logo and icon from Settings ---------------- */
/** What every phone gets in its state (small): names, colors, font and a version that changes when anything does. */
function brandState_(ss) {
  const g = (l) => String(setting_(ss, l) || '').trim(),
    shop = g('Shop name');
  const b = {
    name: g('App name') || shop.replace(/\s+(coffee|roasters?|roastery|co\.?|cafe|café)\b.*$/i, '') || shop,
    company: g('Company name') || shop,
    color: /^#[0-9a-f]{6}$/i.test(g('Brand color')) ? g('Brand color') : '',
    accent: /^#[0-9a-f]{6}$/i.test(g('Accent color')) ? g('Accent color') : '',
    font: BRAND_FONTS_.indexOf(g('Heading font')) >= 0 ? g('Heading font') : '',
    logo: !!driveId_2(g('Brand logo')),
    icon: !!driveId_2(g('Brand icon')),
  };
  b.ver = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(b) + g('Brand logo') + g('Brand icon'))).slice(0, 10);
  return b;
}
/** The logo and icon as data URLs (fetched once per brand version by each phone; cached on the server too). */
function brandImages_(ss) {
  const cache = CACHE_(),
    hit = cache.get('BRAND_IMG');
  if (hit) return JSON.parse(hit);
  const one = (label) => {
    const id = driveId_2(setting_(ss, label));
    if (!id) return '';
    try {
      const b = DriveApp.getFileById(id).getBlob();
      if (b.getBytes().length > 400000) return '';
      return 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes());
    } catch (e) {
      return '';
    }
  };
  const out = { ok: true, logo: one('Brand logo'), icon: one('Brand icon'), ver: brandState_(ss).ver };
  const json = JSON.stringify(out);
  if (json.length < 95000) cache.put('BRAND_IMG', json, 21600);
  return out;
}
/** Upload from Shop setup › Branding: the app has already resized it to a small PNG. Saved in Drive folder › Branding. */
function brandUpload_(ss, me, a) {
  const kind = a.kind === 'icon' ? 'icon' : 'logo',
    m = String(a.data || '').match(/^data:(image\/(png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error('That image could not be read. Try a PNG or JPG.');
  const bytes = Utilities.base64Decode(m[3]);
  if (bytes.length > 350000) throw new Error('That image is too large. Try a smaller one.');
  const dir = DriveApp.getFolderById(shopFolder_(ss, '', 'Branding')),
    label = kind === 'icon' ? 'Brand icon' : 'Brand logo',
    old = driveId_2(setting_(ss, label));
  const f = dir.createFile(Utilities.newBlob(bytes, m[1], (kind === 'icon' ? 'App icon' : 'Logo') + '.' + (m[2] === 'jpeg' ? 'jpg' : m[2])));
  setupWriteSetting_(ss, label, f.getUrl());
  if (old && old !== f.getId())
    try {
      DriveApp.getFileById(old).setTrashed(true);
    } catch (e) {}
  CACHE_().remove('BRAND_IMG');
  setupAudit_(ss, me, 'Shop setup: new ' + (kind === 'icon' ? 'app icon' : 'logo'));
  return { uploaded: kind };
}


/* ======================================================================================
   ORDER, GROUPS AND CHECKLIST EDITING (server 5.23)
   - reorder: the app sends every row of a tab in the order it should be; Order becomes 10, 20, 30…
   - group: rename a chapter, page or checklist (every row that has it) and set what belongs to the whole group
     (a chapter's intro, a page's Who sees it / Icon / Summary). Renaming a checklist also renames it in
     Settings › Checklist lists and in the Checklist log, so its history stays with it.
   - Checklists: managers edit straight away; leads send suggestions that a manager approves or denies.
   ====================================================================================== */
function setupReorder_(ss, me, a) {
  const t = setupTab_(String(a.tab || '')),
    sh = ss.getSheetByName(t.tab),
    oi = t.cols.findIndex((c) => c[0] === 'Order');
  if (!sh || oi < 0) throw new Error("That can't be put in order here");
  const want = (a.rows || []).map(Number),
    have = setupRows_(ss, t.tab).rows.map((r) => r.r);
  if (want.length !== have.length || want.some((r) => have.indexOf(r) < 0) || new Set(want).size !== want.length)
    throw new Error('Someone changed this while you were editing. Reload and try again.');
  const last = sh.getLastRow(),
    col = sh.getRange(2, oi + 1, last - 1, 1).getValues();
  want.forEach((r, i) => (col[r - 2][0] = (i + 1) * 10));
  sh.getRange(2, oi + 1, last - 1, 1).setValues(col);
  dirty_(t.tab);
  MEMO_ = {};
  setupAudit_(ss, me, 'Shop setup: reordered ' + t.name);
  return t.tab === 'Checklists' ? setupClData_(ss, me) : setupRows_(ss, t.tab);
}
function setupGroup_(ss, me, a) {
  const t = setupTab_(String(a.tab || '')),
    gi = t.group,
    sh = ss.getSheetByName(t.tab);
  if (!sh || gi < 0) throw new Error("That can't be renamed here");
  const from = String(a.from || '').trim(),
    to = clean_(String(a.to == null ? from : a.to).trim(), 200),
    n = t.cols.length,
    last = sh.getLastRow(),
    v = last > 1 ? sh.getRange(2, 1, last - 1, n).getValues() : [];
  if (!to) throw new Error('Give it a name');
  if (t.tab === 'Checklists' && /,/.test(to)) throw new Error("A checklist name can't have a comma in it");
  const idx = v.map((r, i) => (String(r[gi]).trim() === from ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) throw new Error("That's gone – reload and try again");
  if (to !== from && v.some((r) => String(r[gi]).trim() === to)) throw new Error('There is already one called ' + to);
  const set = a.set || {};
  idx.forEach((i) => {
    v[i][gi] = to;
    Object.keys(set).forEach((k) => {
      const ci = t.cols.findIndex((c) => c[0] === k);
      if (ci >= 0 && ci !== gi && t.cols[ci][1] !== 'md') v[i][ci] = setupCell_(t.cols[ci][1], set[k]);
    });
  });
  if (t.tab === 'Manual' && a.intro != null) {
    const oi = t.cols.findIndex((c) => c[0] === 'Order'),
      first = idx.slice().sort((x, y) => (Number(v[x][oi]) || 0) - (Number(v[y][oi]) || 0))[0];
    idx.forEach((i) => (v[i][1] = i === first ? clean_(String(a.intro || '').trim(), 2000) : ''));
  }
  idx.forEach((i) => sh.getRange(i + 2, 1, 1, n).setValues([v[i]]));
  dirty_(t.tab);
  if (to !== from) {
    // things that point at the old name
    const moveCol = (tabName, c) => {
      const s2 = ss.getSheetByName(tabName);
      if (!s2 || s2.getLastRow() < 2) return;
      const r = s2.getRange(2, c, s2.getLastRow() - 1, 1),
        x = r.getValues();
      let hit = false;
      x.forEach((y) => {
        if (String(y[0]).trim() === from) {
          y[0] = to;
          hit = true;
        }
      });
      if (hit) {
        r.setValues(x);
        dirty_(tabName);
      }
    };
    if (t.tab === 'Manual') moveCol('Manual checks', 1);
    if (t.tab === 'Checklists') {
      moveCol('Checklist log', 2);
      moveCol('Checklist suggestions', 5);
      const L = splitList_(setting_(ss, 'Checklist lists'));
      if (L.indexOf(from) >= 0) setupWriteSetting_(ss, 'Checklist lists', L.map((x) => (x === from ? to : x)).join(', '));
    }
  }
  MEMO_ = {};
  setupAudit_(ss, me, 'Shop setup: ' + t.name + ' · ' + (to !== from ? 'renamed ' + from + ' to ' + to : 'changed ' + to));
  let note = '';
  if (t.tab === 'Manual' && String(a.resign) === '1') note = setupBumpManual_(ss);
  return Object.assign(t.tab === 'Checklists' ? setupClData_(ss, me) : setupRows_(ss, t.tab), { note });
}

/* ---------------- checklists ---------------- */
const CL_SUGGEST_ = 'Checklist suggestions';
function setupClData_(ss, me) {
  const mgr = me.role === 'Manager' || isMaster_(me),
    rows = setupRows_(ss, 'Checklists'),
    sh = ss.getSheetByName(CL_SUGGEST_),
    tz = ss.getSpreadsheetTimeZone(),
    sug = vals_(sh)
      .filter((r) => String(r[0]).trim())
      .map((r) => ({
        id: String(r[0]),
        sent: r[1] instanceof Date ? r[1].toISOString() : String(r[1]),
        from: String(r[2]),
        what: String(r[3]),
        list: String(r[4]),
        task: String(r[5]),
        r: Number(r[6]) || 0,
        was: setupJson_(r[7]),
        v: setupJson_(r[8]) || [],
        note: String(r[9] || ''),
        status: String(r[10] || ''),
        by: String(r[11] || ''),
        at: r[12] instanceof Date ? Utilities.formatDate(r[12], tz, 'MMM d') : String(r[12] || ''),
      }))
      .filter((x) => (mgr ? x.status === 'Waiting' : x.from === me.name))
      .slice(-60)
      .reverse();
  return Object.assign(rows, { lists: splitList_(setting_(ss, 'Checklist lists')), suggestions: sug, mgr });
}
function setupJson_(x) {
  try {
    return JSON.parse(String(x || 'null'));
  } catch (e) {
    return null;
  }
}
/** The Checklists row as the app sent it: [List, Task, Order, Active, Notes, Days, Section]. */
function setupClRow_(v) {
  const out = (v || []).slice(0, 7).map((x) => String(x == null ? '' : x).trim());
  while (out.length < 7) out.push('');
  if (!out[0]) throw new Error('Pick a checklist');
  if (!out[1]) throw new Error('Write the task');
  if (/,/.test(out[0])) throw new Error("A checklist name can't have a comma in it");
  if (out[5] && !dayset_(out[5])) throw new Error('Days look like Mon, Thu (or leave it blank for every day)');
  return out;
}
function setupSuggest_(ss, me, a) {
  const v = setupClRow_(a.v),
    r = Number(a.r) || 0,
    kind = r ? (v[3] === 'FALSE' && a.was && a.was[3] !== 'FALSE' ? 'Hide task' : 'Change task') : 'Add task';
  if (r && !a.was) throw new Error('Reload and try again');
  const sh = ss.getSheetByName(CL_SUGGEST_) || (buildTab_(ss, CL_SUGGEST_), ss.getSheetByName(CL_SUGGEST_));
  const id = Utilities.getUuid().slice(0, 8);
  sh.appendRow([id, new Date(), me.name, kind, v[0], v[1], r || '', JSON.stringify(a.was || null), JSON.stringify(v), clean_(String(a.note || ''), 300), 'Waiting', '', '']);
  dirty_(CL_SUGGEST_);
  setupAudit_(ss, me, 'Checklists: suggested ' + kind.toLowerCase() + ' · ' + v[0] + ' · ' + v[1].slice(0, 60));
  try {
    SpreadsheetApp.flush();
    push_(
      ss,
      vals_(ss.getSheetByName('Users'))
        .filter((u) => role_(u[1]) === 'Manager' && truthy_(u[3]) && String(u[6]))
        .map((u) => ({ uid: String(u[6]), kind: 'schedule', title: first_(me.name) + ' suggested a checklist change', body: kind + ' · ' + v[0] + ': ' + v[1], url: '?go=lists:edit', tag: 'clsug' }))
    );
  } catch (e) {}
  return setupClData_(ss, me);
}
function setupUnsuggest_(ss, me, a) {
  const sh = ss.getSheetByName(CL_SUGGEST_),
    v = vals_(sh),
    i = v.findIndex((r) => String(r[0]) === String(a.id));
  if (i < 0 || String(v[i][10]) !== 'Waiting') throw new Error('That suggestion was already handled');
  if (String(v[i][2]) !== me.name && me.role !== 'Manager') throw new Error("That isn't your suggestion");
  sh.getRange(i + 2, 11, 1, 3).setValues([['Withdrawn', me.name, new Date()]]);
  dirty_(CL_SUGGEST_);
  return setupClData_(ss, me);
}
function setupDecide_(ss, me, a) {
  const sh = ss.getSheetByName(CL_SUGGEST_),
    v = vals_(sh),
    i = v.findIndex((r) => String(r[0]) === String(a.id));
  if (i < 0 || String(v[i][10]) !== 'Waiting') throw new Error('That suggestion was already handled');
  const s = v[i],
    ok = String(a.ok) === '1';
  if (ok) {
    // a manager may tweak the suggestion before approving it
    const row = setupClRow_(a.v || setupJson_(s[8])),
      r = Number(s[6]) || 0;
    try {
      setupSaveRow_(ss, me, { tab: 'Checklists', r: r || 'new', was: r ? setupJson_(s[7]) : null, v: row });
    } catch (e) {
      throw new Error(/changed this row/.test(String(e.message)) ? 'That task was changed after this was suggested. Deny it, or edit the task yourself.' : e.message);
    }
    const L = splitList_(setting_(ss, 'Checklist lists'));
    if (L.length && L.indexOf(row[0]) < 0) setupWriteSetting_(ss, 'Checklist lists', L.concat([row[0]]).join(', '));
  }
  sh.getRange(i + 2, 11, 1, 3).setValues([[ok ? 'Approved' : 'Denied', me.name, new Date()]]);
  dirty_(CL_SUGGEST_);
  setupAudit_(ss, me, 'Checklists: ' + (ok ? 'approved ' : 'denied ') + s[2] + "'s suggestion · " + s[4] + ' · ' + String(s[5]).slice(0, 60));
  try {
    const u = vals_(ss.getSheetByName('Users')).find((x) => String(x[0]).trim() === String(s[2]).trim());
    if (u && String(u[6]))
      push_(ss, [{ uid: String(u[6]), kind: 'schedule', title: 'Checklist suggestion ' + (ok ? 'approved' : 'not approved'), body: s[3] + ' · ' + s[4] + ': ' + s[5] + (a.reply ? ' — ' + String(a.reply).slice(0, 120) : ''), url: '?go=lists', tag: 'clsug-' + s[0] }]);
  } catch (e) {}
  return setupClData_(ss, me);
}
/** Settings › Checklist lists: the order of the checklists, a new (empty) one, or one taken off (its tasks are turned Off, not deleted). */
function setupClLists_(ss, me, a) {
  const L = (a.lists || []).map((x) => clean_(String(x).trim(), 80)).filter(Boolean);
  if (L.some((x) => /,/.test(x))) throw new Error("A checklist name can't have a comma in it");
  if (new Set(L.map((x) => x.toLowerCase())).size !== L.length) throw new Error('Two checklists have the same name');
  const was = splitList_(setting_(ss, 'Checklist lists')),
    gone = String(a.remove || '').trim();
  if (gone) {
    const sh = ss.getSheetByName('Checklists'),
      last = sh.getLastRow();
    if (last > 1) {
      const r = sh.getRange(2, 1, last - 1, 4),
        x = r.getValues();
      x.forEach((y) => {
        if (String(y[0]).trim() === gone) y[3] = false;
      });
      r.setValues(x);
      dirty_('Checklists');
    }
  }
  setupWriteSetting_(ss, 'Checklist lists', L.join(', '));
  setupAudit_(ss, me, 'Checklists: lists ' + (gone ? 'removed ' + gone : was.join(', ') + ' → ' + L.join(', ')));
  return setupClData_(ss, me);
}
