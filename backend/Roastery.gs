/**
 * The Shop – Roastery & wholesale (server 5.56+). Off for every shop until a Master Admin turns it on
 * (Master admin › Roastery & wholesale). The app calls it with fn: 'roastery'.
 *
 * Prospects and wholesale accounts (stages with a checklist each), projects and tasks, visits and events on a calendar,
 * a "what did you get done" log at clock-out, stock counts and expenses. Each list is a plain tab in this shop's sheet,
 * made the first time it's needed. Shifts, time clock, chat, checklists, tools and cupping are the app's own.
 *
 * Who can do what (checked here): Managers everything. Leads: accounts, projects, calendar, stock, their own expenses.
 * Staff: projects and tasks, events and their own visits, stock counts, their own shift log.
 *
 * Expenses stay in this sheet. QuickBooks is separate (Books.gs) and stays off here until it's connected.
 */
const RO_TABS_ = {
  Accounts: [
    ['id', 'ID (do not edit)'],
    ['status', 'Status'],
    ['stage', 'Stage number (0 = first)'],
    ['name', 'Business'],
    ['type', 'Type'],
    ['city', 'City'],
    ['region', 'Region'],
    ['state', 'State'],
    ['contact', 'Contact'],
    ['phone', 'Phone or email'],
    ['size', 'Expected volume'],
    ['owner', 'Owner'],
    ['note', 'Notes'],
    ['chk', 'Checklist (do not edit)'],
    ['last', 'Last contact'],
    ['added', 'Added'],
    ['by', 'Added by'],
    ['why', 'Paused or lost because'],
    ['rank', 'Ranking answers (do not edit)'],
    ['est', 'Starting level, 1 to 5 (used until someone answers the questions)'],
  ],
  'Account log': [
    ['id', 'Account ID'],
    ['at', 'When'],
    ['by', 'Who'],
    ['text', 'What happened'],
  ],
  Projects: [
    ['id', 'ID (do not edit)'],
    ['name', 'Project'],
    ['owner', 'Owner'],
    ['due', 'Due'],
    ['block', 'Blocked by'],
    ['done', 'Finished on'],
    ['added', 'Added'],
    ['by', 'Added by'],
  ],
  Tasks: [
    ['id', 'ID (do not edit)'],
    ['t', 'Task'],
    ['who', 'Who'],
    ['due', 'Due'],
    ['acc', 'Account ID'],
    ['proj', 'Project ID'],
    ['on', 'Done on'],
    ['doneBy', 'Done by'],
    ['added', 'Added'],
    ['by', 'Added by'],
  ],
  'Visits and events': [
    ['id', 'ID (do not edit)'],
    ['kind', 'Kind'],
    ['t', 'What'],
    ['who', 'Who'],
    ['day', 'Date'],
    ['s', 'Starts'],
    ['e', 'Ends'],
    ['acc', 'Account ID'],
    ['place', 'Where'],
    ['note', 'Notes'],
    ['done', 'Done on'],
    ['by', 'Added by'],
  ],
  'Shift log': [
    ['id', 'ID (do not edit)'],
    ['day', 'Date'],
    ['who', 'Name'],
    ['what', 'What got done'],
    ['cat', 'Kind of work'],
    ['for', 'Who it was for'],
    ['min', 'Minutes'],
    ['at', 'Logged'],
  ],
  Stock: [
    ['id', 'ID (do not edit)'],
    ['g', 'Group'],
    ['name', 'Item'],
    ['unit', 'Unit'],
    ['n', 'Count'],
    ['par', 'Par'],
    ['at', 'Counted'],
    ['by', 'Counted by'],
  ],
  Expenses: [
    ['id', 'ID (do not edit)'],
    ['day', 'Date'],
    ['vendor', 'Vendor'],
    ['amt', 'Amount'],
    ['cat', 'Category'],
    ['note', 'What for'],
    ['by', 'Logged by'],
    ['at', 'Logged'],
  ],
  'Mileage log': [
    ['id', 'ID (do not edit)'],
    ['day', 'Date'],
    ['who', 'Driver'],
    ['for', 'For'],
    ['note', 'Details'],
    ['from', 'Starting odometer'],
    ['to', 'Ending odometer (blank = still driving)'],
    ['miles', 'Miles'],
    ['s', 'Left'],
    ['e', 'Back'],
    ['p1', 'Starting photo'],
    ['p2', 'Ending photo'],
    ['by', 'Last changed by'],
    ['at', 'Changed'],
  ],
  'Calendar sync': [
    ['id', 'Item'],
    ['gid', 'Google event ID'],
    ['hash', 'Last sent'],
  ],
};
const RO_STAGES_ =
  'Contacted: Spoke with the person who decides; Know what they buy now and how much; Samples or a tasting booked | Samples: Samples roasted and sent; Tasting done; Feedback written down | Quote: Price list sent; Minimums and delivery agreed; Follow-up booked | Trial order: First order invoiced; Order delivered; Checked in a week later | Client: Regular order day set; Added to the weekly roast plan; 90-day check-in booked';
const RO_CATS_ = 'Roasting, Packing and shipping, Cupping and quality, Wholesale sales, Projects, Admin, Cleaning';
const RO_FOR_ = 'Roastery, Wholesale, Richardson, Westcliffe';
/** How likely a prospect is to become a client: each Yes counts the same, and five Yeses is level 5. */
const RO_RANKS_ =
  'Serves coffee at least once a week; Would go through 5 lb or more a week; We know the person who decides; Open to changing from what they use now; Our price and delivery work for them';
const RO_SETTINGS_ = [
  [
    'Wholesale stages',
    RO_STAGES_,
    'The wholesale pipeline: Stage: checklist item; checklist item | Next stage: … The last stage is your active clients. Rename or reword freely; keep them in order.',
  ],
  ['Shift log kinds of work', RO_CATS_, 'What people tap at clock-out, separated by commas.'],
  ['Shift log who it was for', RO_FOR_, 'Who the work was for, separated by commas. The first is the usual one.'],
  ['Prospect ranking questions', RO_RANKS_, 'Yes or no questions that rank a prospect from 1 to 5, separated by semicolons. More Yeses, higher level. Changing a question clears its answers.'],
];
const roSet_ = (ss, i) => setting_(ss, RO_SETTINGS_[i][0]) || RO_SETTINGS_[i][1];
const roRanks_ = (ss) =>
  String(roSet_(ss, 3))
    .split(';')
    .map((x) => x.trim())
    .filter((x, i, l) => x && l.indexOf(x) === i)
    .slice(0, 10);
function roStages_(ss) {
  const out = String(roSet_(ss, 0))
    .split('|')
    .map((x) => {
      const at = x.indexOf(':');
      return {
        name: (at < 0 ? x : x.slice(0, at)).trim(),
        items:
          at < 0
            ? []
            : x
                .slice(at + 1)
                .split(';')
                .map((y) => y.trim())
                .filter(Boolean),
      };
    })
    .filter((x) => x.name);
  return out.length >= 2 ? out : roParseDefault_();
}
const roParseDefault_ = () =>
  RO_STAGES_.split('|').map((x) => ({
    name: x.slice(0, x.indexOf(':')).trim(),
    items: x
      .slice(x.indexOf(':') + 1)
      .split(';')
      .map((y) => y.trim()),
  }));

/* ---------- rows: every cell is plain text, so dates and times never turn into something else ---------- */
function roTab_(ss, n) {
  let sh = ss.getSheetByName(n);
  const head = RO_TABS_[n].map((x) => x[1]);
  if (!sh) {
    sh = ss.insertSheet(n);
    sh.getRange(1, 1, sh.getMaxRows(), head.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, head.length).setValues([head]);
    head_(sh, head.length);
  } else if (sh.getLastColumn() < head.length) {
    sh.getRange(1, 1, 1, head.length).setValues([head]);
    head_(sh, head.length);
  }
  return sh;
}
/** Someone may have fixed a cell by hand and Sheets made it a real date or number: read it back as text either way. */
function roCell_(k, v, tz) {
  if (v instanceof Date) return k === 's' || k === 'e' ? hhmm_(v, tz) : k === 'at' ? v.toISOString() : ymd_(v, tz);
  const t = v == null ? '' : String(v);
  if ((k === 's' || k === 'e') && t) return hhmm_(t, tz);
  if (/^(due|day|last|on)$/.test(k) && t) return ymd_(t, tz);
  return t;
}
function roObj_(n, r, tz) {
  const o = {};
  RO_TABS_[n].forEach(([k], i) => (o[k] = roCell_(k, r[i], tz)));
  return o;
}
function roRows_(ss, n, tail) {
  if (!ss.getSheetByName(n)) return [];
  const tz = ss.getSpreadsheetTimeZone();
  return rv_(ss, n, tail)
    .filter((r) => String(r[0]).trim())
    .map((r) => roObj_(n, r, tz));
}
/** The live row with this ID: { row, o } or null. */
function roFind_(ss, n, id) {
  const sh = roTab_(ss, n),
    r = findRow_(sh, id);
  return r
    ? { row: r, o: roObj_(n, sh.getRange(r, 1, 1, RO_TABS_[n].length).getValues()[0], ss.getSpreadsheetTimeZone()) }
    : null;
}
function roNeed_(ss, n, id, what) {
  const f = roFind_(ss, n, id);
  if (!f) throw new Error('That ' + what + ' was removed');
  return f;
}
function roWrite_(ss, n, o, row) {
  const sh = roTab_(ss, n),
    at = row || sh.getLastRow() + 1;
  if (at > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
  sh.getRange(at, 1, 1, RO_TABS_[n].length)
    .setNumberFormat('@')
    .setValues([RO_TABS_[n].map(([k]) => (o[k] == null ? '' : String(o[k])))]);
  dirty_(n);
}
function roDrop_(ss, n, test) {
  const sh = ss.getSheetByName(n);
  if (!sh) return;
  const v = vals_(sh),
    tz = ss.getSpreadsheetTimeZone();
  for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0]).trim() && test(roObj_(n, v[i], tz))) sh.deleteRow(i + 2);
  dirty_(n);
}

/* ---------- checking what the app sent ---------- */
/** The app makes the ID, so a save that is sent twice (weak Wi-Fi) changes the same row instead of adding a second one. */
function roId_(v) {
  if (!/^[a-z][a-z0-9]{7,19}$/.test(String(v || ''))) throw new Error('Bad request');
  return String(v);
}
function roDay_(v, what, blank) {
  const s = String(v || '');
  if (!s && blank) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error('Pick a date' + (what ? ' for ' + what : ''));
  return s;
}
function roName_(ss, v) {
  const n = String(v || '').trim(),
    u = rv_(ss, 'Users').find((r) => String(r[0]).trim() === n && truthy_(r[3]) && !isShop_(r));
  if (!u) throw new Error('Pick someone on the team');
  return n;
}
function roText_(v, max, what) {
  const t = String(v == null ? '' : v)
    .slice(0, max)
    .trim();
  if (!t && what) throw new Error('Add ' + what);
  return t;
}
const roLead_ = (me) => me.role === 'Manager' || me.role === 'Lead';
function roLeads_(me) {
  if (!roLead_(me)) throw new Error('Only managers and leads can do that');
}
const roToday_ = (ss) => Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd');
function roLog_(ss, id, me, text) {
  roWrite_(ss, 'Account log', { id, at: new Date().toISOString(), by: me.name, text });
}
/** Something happened with this account: it's no longer "gone quiet". */
function roTouch_(ss, me, id, text) {
  const f = id && roFind_(ss, 'Accounts', id);
  if (!f) return;
  roWrite_(ss, 'Accounts', Object.assign(f.o, { last: roToday_(ss) }), f.row);
  roLog_(ss, id, me, text);
}
function roAudit_(ss, me, what) {
  try {
    (ss.getSheetByName('Audit') || (buildTab_(ss, 'Audit'), ss.getSheetByName('Audit'))).appendRow([
      new Date(),
      me.name,
      what,
    ]);
  } catch (e) {}
}

/* ---------- requests ---------- */
function roastery_(token, call, a) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token);
  needFeature_('roastery');
  if (me.role === 'Shop') throw new Error('Open this on your own phone or computer');
  a = a || {};
  const M = me.role === 'Manager',
    mgrs = () => {
      if (!M) throw new Error('Only a manager can do that');
    },
    today = roToday_(ss);
  if (/^ml/.test(call)) return miles_(ss, me, call, a); // the company vehicle (Mileage.gs)
  if (call === 'load') return roLoad_(ss, me);
  if (call === 'saveDoc') return roSaveDoc_(ss, me, a);
  if (call === 'joinCal') return roJoinCal_(ss, me);
  const DO = {
    saveAccount: () => {
      roLeads_(me);
      const id = roId_(a.id),
        f = roFind_(ss, 'Accounts', id),
        o = f ? f.o : { id, status: 'Prospect', stage: '0', chk: '{}', added: today, by: me.name };
      Object.assign(o, {
        name: roText_(a.name, 100, 'the business name'),
        type: roText_(a.type, 40),
        city: roText_(a.city, 60),
        region: roText_(a.region, 60),
        state: roText_(a.state, 40),
        contact: roText_(a.contact, 120),
        phone: roText_(a.phone, 120),
        size: roText_(a.size, 80),
        note: roText_(a.note, 2000),
      });
      if (a.owner) o.owner = roName_(ss, a.owner);
      roWrite_(ss, 'Accounts', o, f && f.row);
      if (!f) roLog_(ss, id, me, 'Added to prospects');
    },
    activate: () => {
      roLeads_(me);
      const f = roNeed_(ss, 'Accounts', a.id, 'business'),
        who = roName_(ss, a.who),
        due = roDay_(a.due, 'the next step'),
        t = roText_(a.t, 200, 'a first next step');
      if (f.o.status === 'Lead' || f.o.status === 'Client') return;
      const st = roStages_(ss),
        client = Number(f.o.stage) >= st.length - 1;
      roWrite_(
        ss,
        'Accounts',
        Object.assign(f.o, { status: client ? 'Client' : 'Lead', owner: who, last: today, why: '' }),
        f.row
      );
      roLog_(ss, f.o.id, me, 'Activated');
      roWrite_(ss, 'Tasks', { id: roId_(a.task), t, who, due, acc: f.o.id, added: today, by: me.name });
    },
    setStage: () => {
      roLeads_(me);
      const st = roStages_(ss),
        n = Math.round(Number(a.stage)),
        f = roNeed_(ss, 'Accounts', a.id, 'business');
      if (!(n >= 0 && n < st.length)) throw new Error('Pick a stage');
      if (Number(f.o.stage) === n && f.o.status !== 'Prospect') return;
      roWrite_(
        ss,
        'Accounts',
        Object.assign(f.o, { stage: n, status: n === st.length - 1 ? 'Client' : 'Lead', last: today, why: '' }),
        f.row
      );
      roLog_(ss, f.o.id, me, 'Moved to ' + st[n].name);
    },
    setStatus: () => {
      roLeads_(me);
      const f = roNeed_(ss, 'Accounts', a.id, 'business'),
        s = String(a.status);
      if (['Prospect', 'Paused', 'Lost'].indexOf(s) < 0) throw new Error('Bad request');
      const why = roText_(a.why, 300, s === 'Prospect' ? '' : 'a reason');
      roWrite_(ss, 'Accounts', Object.assign(f.o, { status: s, why }), f.row);
      roLog_(ss, f.o.id, me, s === 'Prospect' ? 'Moved back to prospects' : s + ': ' + why);
    },
    check: () => {
      roLeads_(me);
      const f = roNeed_(ss, 'Accounts', a.id, 'business'),
        st = roStages_(ss)[Number(a.stage)],
        item = st && st.items.indexOf(String(a.item)) >= 0 ? String(a.item) : '';
      if (!item) throw new Error('That checklist changed. Try again');
      const c = setupJson_(f.o.chk) || {},
        on = String(a.on) === '1',
        k = st.name + '|' + item;
      if (on) c[k] = today;
      else delete c[k];
      roWrite_(ss, 'Accounts', Object.assign(f.o, { chk: JSON.stringify(c), last: on ? today : f.o.last }), f.row);
      if (on) roLog_(ss, f.o.id, me, item);
    },
    rank: () => {
      roLeads_(me);
      const f = roNeed_(ss, 'Accounts', a.id, 'business'),
        qs = roRanks_(ss),
        q = String(a.item || '');
      if (qs.indexOf(q) < 0) throw new Error('That question changed. Try again');
      const c = setupJson_(f.o.rank) || {},
        o = {};
      qs.forEach((x) => c[x] && (o[x] = c[x])); // answers to questions that were removed go
      if (a.v === 'y' || a.v === 'n') o[q] = a.v;
      else delete o[q];
      roWrite_(ss, 'Accounts', Object.assign(f.o, { rank: Object.keys(o).length ? JSON.stringify(o) : '' }), f.row);
    },
    logContact: () => {
      roLeads_(me);
      roNeed_(ss, 'Accounts', a.id, 'business');
      roTouch_(ss, me, a.id, roText_(a.text, 1000, 'what happened'));
    },
    delAccount: () => {
      mgrs();
      const f = roNeed_(ss, 'Accounts', a.id, 'business');
      roDrop_(ss, 'Accounts', (o) => o.id === f.o.id);
      roDrop_(ss, 'Tasks', (o) => o.acc === f.o.id && !o.on);
      roDrop_(ss, 'Visits and events', (o) => o.acc === f.o.id && !o.done && o.day >= today);
      roAudit_(ss, me, 'Deleted wholesale account ' + f.o.name);
    },
    saveProject: () => {
      roLeads_(me);
      const id = roId_(a.id),
        f = roFind_(ss, 'Projects', id),
        o = Object.assign(f ? f.o : { id, added: today, by: me.name }, {
          name: roText_(a.name, 120, 'a name'),
          owner: roName_(ss, a.owner),
          due: roDay_(a.due, '', true),
          block: roText_(a.block, 200),
        });
      roWrite_(ss, 'Projects', o, f && f.row);
    },
    finishProject: () => {
      roLeads_(me);
      const f = roNeed_(ss, 'Projects', a.id, 'project');
      roWrite_(ss, 'Projects', Object.assign(f.o, { done: String(a.on) === '1' ? today : '' }), f.row);
    },
    delProject: () => {
      mgrs();
      const f = roNeed_(ss, 'Projects', a.id, 'project');
      roDrop_(ss, 'Projects', (o) => o.id === f.o.id);
      roDrop_(ss, 'Tasks', (o) => o.proj === f.o.id);
      roAudit_(ss, me, 'Deleted project ' + f.o.name);
    },
    saveTask: () => {
      const id = roId_(a.id),
        f = roFind_(ss, 'Tasks', id);
      if (a.acc) roLeads_(me);
      if (f && !roLead_(me) && f.o.by !== me.name) throw new Error('Ask a manager or lead to change that task');
      const who = roLead_(me) ? roName_(ss, a.who) : me.name,
        o = Object.assign(f ? f.o : { id, added: today, by: me.name, acc: '', proj: '' }, {
          t: roText_(a.t, 200, 'what needs doing'),
          who,
          due: roDay_(a.due, '', true),
        });
      if (a.acc) o.acc = roNeed_(ss, 'Accounts', a.acc, 'business').o.id;
      if (a.proj !== undefined) o.proj = a.proj ? roNeed_(ss, 'Projects', a.proj, 'project').o.id : '';
      roWrite_(ss, 'Tasks', o, f && f.row);
      if (who !== me.name && !(f && f.o.who === who))
        try {
          const u = rv_(ss, 'Users').find((r) => String(r[0]).trim() === who);
          push_(ss, [{ uid: String(u[6]), kind: 'news', title: 'New task from ' + first_(me.name), body: o.t }]);
        } catch (e) {}
    },
    tick: () => {
      const f = roNeed_(ss, 'Tasks', a.id, 'task'),
        on = String(a.on) === '1';
      if (f.o.acc && !roLead_(me) && f.o.who !== me.name) throw new Error('That task isn’t yours');
      if (!!f.o.on === on) return;
      roWrite_(ss, 'Tasks', Object.assign(f.o, { on: on ? today : '', doneBy: on ? me.name : '' }), f.row);
      if (on && f.o.acc) roTouch_(ss, me, f.o.acc, f.o.t);
    },
    delTask: () => {
      const f = roFind_(ss, 'Tasks', a.id);
      if (!f) return;
      if (!roLead_(me) && f.o.by !== me.name) throw new Error('Ask a manager or lead to delete that task');
      roDrop_(ss, 'Tasks', (o) => o.id === f.o.id);
    },
    saveEvent: () => {
      roLeads_(me);
      const kind = a.kind === 'visit' ? 'visit' : 'event',
        ids = (Array.isArray(a.ids) ? a.ids : [a.id]).slice(0, 12).map(roId_),
        day = roDay_(a.day),
        s = String(a.s || ''),
        e = String(a.e || '');
      if (!/^\d{2}:\d{2}$/.test(s) || !/^\d{2}:\d{2}$/.test(e) || e <= s)
        throw new Error('The end has to be after the start');
      const base = {
        kind,
        t: roText_(a.t, 120, 'what it is'),
        who: roName_(ss, a.who),
        s,
        e,
        acc: kind === 'visit' ? roNeed_(ss, 'Accounts', a.acc, 'business').o.id : '',
        place: roText_(a.place, 200),
        note: roText_(a.note, 1000),
      };
      ids.forEach((id, i) => {
        const f = roFind_(ss, 'Visits and events', id);
        roWrite_(
          ss,
          'Visits and events',
          Object.assign(f ? f.o : { id, by: me.name }, base, { day: addDays_(day, i * 7) }),
          f && f.row
        );
      });
    },
    doneEvent: () => {
      const f = roNeed_(ss, 'Visits and events', a.id, 'visit');
      if (!roLead_(me) && f.o.who !== me.name) throw new Error('That visit isn’t yours');
      const note = roText_(a.note, 1000),
        was = f.o.done;
      roWrite_(
        ss,
        'Visits and events',
        Object.assign(f.o, { done: today, note: [f.o.note, note].filter(Boolean).join('\n') }),
        f.row
      );
      if (!was && f.o.acc) roTouch_(ss, me, f.o.acc, f.o.t + ' done' + (note ? ': ' + note : ''));
    },
    delEvent: () => {
      roLeads_(me);
      roDrop_(ss, 'Visits and events', (o) => o.id === String(a.id));
    },
    shiftLog: () => {
      const cats = splitList_(roSet_(ss, 1)),
        fors = splitList_(roSet_(ss, 2)),
        list = (Array.isArray(a.items) ? a.items : []).slice(0, 40);
      if (!list.length) throw new Error('Pick at least one thing you did');
      list.forEach((x) => {
        const id = roId_(x.id);
        if (roFind_(ss, 'Shift log', id)) return;
        const min = Math.round(Number(x.min));
        if (!(min > 0 && min <= 960)) throw new Error('Check the times');
        roWrite_(ss, 'Shift log', {
          id,
          day: roDay_(a.day || today),
          who: me.name,
          what: roText_(x.what, 200, 'what you did'),
          cat: cats.indexOf(x.cat) >= 0 ? x.cat : 'Other',
          for: fors.indexOf(x.for) >= 0 ? x.for : fors[0],
          min,
          at: new Date().toISOString(),
        });
      });
    },
    saveStock: () => {
      roLeads_(me);
      const id = roId_(a.id),
        f = roFind_(ss, 'Stock', id);
      roWrite_(
        ss,
        'Stock',
        Object.assign(f ? f.o : { id }, {
          g: roText_(a.g, 40) || 'Other',
          name: roText_(a.name, 80, 'the item'),
          unit: roText_(a.unit, 20),
          n: Math.max(0, Number(a.n) || 0),
          par: Math.max(0, Number(a.par) || 0),
          at: new Date().toISOString(),
          by: me.name,
        }),
        f && f.row
      );
    },
    count: () => {
      const f = roNeed_(ss, 'Stock', a.id, 'item');
      roWrite_(
        ss,
        'Stock',
        Object.assign(f.o, { n: Math.max(0, Number(a.n) || 0), at: new Date().toISOString(), by: me.name }),
        f.row
      );
    },
    delStock: () => {
      roLeads_(me);
      roDrop_(ss, 'Stock', (o) => o.id === String(a.id));
    },
    addExpense: () => {
      roLeads_(me);
      const id = roId_(a.id),
        amt = Math.round(Number(a.amt) * 100) / 100;
      if (!(amt > 0 && amt < 100000)) throw new Error('Check the amount');
      if (roFind_(ss, 'Expenses', id)) return;
      roWrite_(ss, 'Expenses', {
        id,
        day: roDay_(a.day),
        vendor: roText_(a.vendor, 100, 'the vendor'),
        amt: amt.toFixed(2),
        cat: roText_(a.cat, 60),
        note: roText_(a.note, 300),
        by: me.name,
        at: new Date().toISOString(),
      });
    },
    delExpense: () => {
      roLeads_(me);
      const f = roFind_(ss, 'Expenses', a.id);
      if (!f) return;
      if (!M && f.o.by !== me.name) throw new Error('You can only delete expenses you logged');
      roDrop_(ss, 'Expenses', (o) => o.id === f.o.id);
      roAudit_(ss, me, 'Deleted expense ' + f.o.vendor + ' $' + f.o.amt);
    },
  }[call];
  if (!DO) throw new Error('Unknown request');
  const lock = LOCK_();
  lock.waitLock(20000);
  try {
    DO();
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return roLoad_(ss, me);
}

/** Everything this person's roastery screens show. */
function roLoad_(ss, me) {
  const L = roLead_(me),
    M = me.role === 'Manager',
    today = roToday_(ss),
    tasks = roRows_(ss, 'Tasks').filter(
      (t) => (!t.on || t.on >= addDays_(today, -120)) && (L || !t.acc || t.who === me.name)
    ),
    out = {
      ok: true,
      today,
      stages: roStages_(ss),
      ranks: roRanks_(ss),
      cats: splitList_(roSet_(ss, 1)),
      fors: splitList_(roSet_(ss, 2)),
      projects: roRows_(ss, 'Projects'),
      tasks,
      events: roRows_(ss, 'Visits and events').filter(
        (e) => e.day >= addDays_(today, -90) && (L || e.kind === 'event' || e.who === me.name)
      ),
      log: roRows_(ss, 'Shift log', 2000)
        .filter((x) => x.day >= addDays_(today, -62) && (M || x.who === me.name))
        .map((x) => Object.assign(x, { min: Number(x.min) || 0 })),
      stock: roRows_(ss, 'Stock').map((x) => Object.assign(x, { n: Number(x.n) || 0, par: Number(x.par) || 0 })),
      expenses: L
        ? roRows_(ss, 'Expenses', 200)
            .filter((x) => M || x.by === me.name)
            .reverse()
        : [],
      accounts: [],
      history: [],
      gcal: !!roCal_(),
    };
  const accs = roRows_(ss, 'Accounts');
  if (L) {
    out.accounts = accs.map((x) => Object.assign(x, { stage: Number(x.stage) || 0, chk: setupJson_(x.chk) || {}, rank: setupJson_(x.rank) || {}, est: Number(x.est) || 0 }));
    out.history = roRows_(ss, 'Account log', 600).reverse();
  } else {
    // staff see the name of a business only where they have a visit or task there
    const need = {};
    tasks.concat(out.events).forEach((x) => x.acc && (need[x.acc] = 1));
    out.names = accs.filter((x) => need[x.id]).reduce((o, x) => ((o[x.id] = x.name), o), {});
  }
  return out;
}

/* ---------- turning it on: a roastery's own location gets a sensible start in one tap ---------- */
const RO_OFF_ = [
  'handoff',
  'dialin',
  'drawer',
  'prep',
  'inventory',
  'recipes',
  'recipeAlerts',
  'sales',
  'tipImport',
  'cogs',
  'financial',
  'finBooks',
  'payroll',
  'training',
  'tests',
  'manual',
  'library',
  'levels',
  'progress',
  'hr',
  'foodhandler',
  'resources',
  'todo', // it has its own projects
];
/** Café parts that don't exist at the roastery: always off there, and not listed in Master admin. Payroll, QuickBooks and Documents
    start off too, but stay in the list for when they're wanted. */
const RO_LATER_ = ['payroll', 'finBooks', 'resources'];
const RO_GONE_ = RO_OFF_.filter((k) => RO_LATER_.indexOf(k) < 0).concat(['evals', 'finTiles', 'finSales', 'finLabor', 'finDow', 'finHours', 'finMix', 'finItems', 'finDisc', 'finTax']);
/** The roastery starts as a roastery: the first time its server is used, the preset runs by itself. Only the roastery's own script
    passes the Calendar service (HOST_.cal), so at the shops this stops at the first line. */
function roAuto_() {
  if (!HOST_ || !HOST_.cal || PROPS_().getProperty('ROASTERY_SET')) return;
  const lock = LOCK_();
  try {
    const ss = SpreadsheetApp.getActive();
    if (!/^roastery$/i.test(setting_(ss, 'Location key')) || !lock.tryLock(8000)) return;
    if (!PROPS_().getProperty('ROASTERY_SET')) {
      const next = Object.assign({}, features_(), roPreset_(ss), { roastery: true });
      PROPS_().setProperty('FEATURES', JSON.stringify(next));
      setupAudit_(ss, { name: 'The app' }, 'Set up as a roastery: café parts removed');
    }
    MEMO_ = {};
    lock.releaseLock();
  } catch (e) {
    console.warn('Roastery start: ' + e); // the app still opens; it tries again next time
  }
}
/** How the switches that stay are worded there: name, what it is, group. */
const RO_SWITCH_ = {
  payroll: ['Payroll', 'Hours and pay for each pay period', 'Time & pay'],
  finBooks: ['QuickBooks', 'For later: not connected yet', 'Manager tab'],
  reports: ['Reports', 'Time cards, labor, requests and checklists for any dates, as CSV or PDF', 'Manager tab'],
  lists: ['Checklists', 'Roast day, shipping day and weekly lists', 'Shift'],
  tools: ['Coffee tools', 'Coffee strength, ratios, flavor wheel, cupping guide, unit converter', 'Shift'],
  resources: ['Documents', 'Links and files from the Links tab', 'Team'],
};
/** A setting's help line without the sentences about the Manual and recipes. */
const roHelp_ = (h) =>
  !roHome_()
    ? h
    : h
        .replace(/\{\{[^}]*\}\} in the Manual\.?/g, '')
        .replace(/[^.]*(\{\{|\bManual\b)[^.]*\.?/g, '')
        .replace('on recipe cards and printouts', 'on printouts')
        .replace('minimum wage, tipped wage, overtime', 'minimum wage, overtime')
        .replace('HR records, Training records, Payroll and Documents are made', 'Record folders are made')
        .replace(/Shop setup/g, 'Roastery setup')
        .replace(/\b(the|this) shop\b/gi, '$1 roastery')
        .trim();
/** Shop setup and Reports without the café lines. */
const RO_NO_GROUPS_ = ['Food handler & training', 'Espresso dial-in'];
const RO_NO_FIELDS_ = ['Tipped minimum wage ($/hr)', 'Drawer starting cash', 'Guest Wi-Fi network', 'Guest Wi-Fi password', 'Require shift handoff to clock out', 'Closer follow-up task', 'Prep options (not recipes)', 'HR folder', 'Training records folder', 'Inventory sheet', 'Inventory tabs', 'Menu COGS sheet', 'Prep COGS sheet', 'Drink Build Menu doc', 'Test portal', 'Test results sheet', 'Sales report search', 'Training service secret'];
const RO_PAY_FIELDS_ = ['Shift types', 'Clock-in types for payroll', 'Payroll folder', 'Payroll template'];
const RO_WORDS_ = {
  'Shop profile': ['Roastery profile', 'Address, hours and contact details.'],
  'Checklists & prep': ['Checklists', ''],
};
const RO_GROUP_ = {
  name: 'Wholesale',
  desc: 'The pipeline stages, and the questions that rank a prospect from 1 to 5.',
  fields: [
    ['Prospect ranking questions', 'list'],
    ['Wholesale stages', 'list'],
    ['Shift log kinds of work', 'list'],
    ['Shift log who it was for', 'list'],
  ],
};
function roGroups_(gs) {
  if (!roHome_()) return gs;
  const pay = feat_('payroll');
  return gs
    .concat(RO_GROUP_)
    .filter((g) => RO_NO_GROUPS_.indexOf(g.name) < 0)
    .map((g) =>
      Object.assign({}, g, {
        name: (RO_WORDS_[g.name] || [g.name])[0],
        desc: RO_WORDS_[g.name] ? RO_WORDS_[g.name][1] : g.desc,
        fields: g.fields.filter((f) => RO_NO_FIELDS_.indexOf(f[0]) < 0 && (pay || RO_PAY_FIELDS_.indexOf(f[0]) < 0)),
      })
    );
}
function roLists_(ts) {
  if (!roHome_()) return ts;
  return ts
    .filter((t) => t.tab === 'Checklists' || (t.tab === 'Links' && feat_('resources')))
    .map((t) => (t.tab === 'Checklists' ? Object.assign({}, t, { name: 'Checklists', desc: 'Roast day, shipping and weekly tasks. Days: blank = every day, or e.g. Mon, Thu.' }) : t));
}
const RO_REPORTS_ = ['timecards', 'labor', 'schedvact', 'requests', 'checklists', 'audit', 'raw'];
const roReports_ = (rs) => (roHome_() ? rs.filter((r) => RO_REPORTS_.indexOf(r[0]) >= 0 || (r[0] === 'payroll' && feat_('payroll'))) : rs);
const RO_KEEP_TABS_ = ['Settings', 'Users', 'Checklists', 'Checklist suggestions', 'Checklist log', 'Announcements', 'Reads', 'Shifts', 'Availability', 'Time clock', 'Channels', 'Messages', 'Requests', 'Cuppings', 'Audit'];
const roRawTabs_ = (ns) => (roHome_() ? ns.filter((n) => RO_KEEP_TABS_.indexOf(n) >= 0 || RO_TABS_[n]) : ns);

/** Runs when a Master Admin turns the switch on, or by itself at the roastery (roAuto_). Only a sheet whose Location key is "roastery", and only the first time. */
function roPreset_(ss) {
  RO_SETTINGS_.forEach(([l, d, h]) => {
    if (!rv_(ss, 'Settings').some((r) => String(r[0]).trim() === l)) {
      ss.getSheetByName('Settings').appendRow([l, d, h]);
      dirty_('Settings');
    }
  });
  Object.keys(RO_TABS_).forEach((n) => roTab_(ss, n));
  if (!/^roastery$/i.test(setting_(ss, 'Location key')) || PROPS_().getProperty('ROASTERY_SET')) return {};
  // only settings still at the café's starting value (or empty): anything a manager has already chosen stays as it is
  const put = (l, v, was) => {
    const now = String(setting_(ss, l) || '').trim();
    if (!now || now === was) setupWriteSetting_(ss, l, v);
  };
  put('Require shift handoff to clock out', 'Off', 'On');
  put('Clock-in types for staff', 'Roasting, Packing and shipping, Training, Meeting', 'Barista, Training, Meeting');
  put('Clock-in types for leads', 'Roasting, Packing and shipping, Wholesale, Admin, Training, Meeting', 'Lead, Admin, Training, Meeting');
  put('Clock-in types for managers', 'Roasting, Packing and shipping, Wholesale, Admin, Training, Meeting', 'Manager, Admin, Training, Meeting');
  put('Positions', 'Roasting, Packing and shipping, Cupping, Wholesale, Admin, Training, Meeting', 'Bar, Register, Lead');
  put('Checklist lists', 'Roast day, Shipping day, Weekly clean and count', 'Opening, Mid, Closing, Side work');
  put('Shift presets', 'Roast 08:00-14:00, Pack 10:00-15:00', 'Open 06:30-12:30, Mid 10:00-15:00, Close 12:00-18:05');
  put('Pay period', 'Twice a month', 'Every 2 weeks'); // Texas: anyone who earns overtime is paid at least twice a month
  put('Tipped shift types', 'None', 'Regular Shift');
  const cl = ss.getSheetByName('Checklists');
  if (cl) {
    // the café examples go; lists someone has already written stay (the tab has checkboxes to the bottom, so its "last row" isn't the last task)
    const all = vals_(cl).filter((r) => String(r[0]).trim()),
      own = all.filter((r) => !/^(Opening|Mid|Closing|Side work)$/i.test(String(r[0]).trim())).map((r) => Array.from({ length: 7 }, (_, i) => (r[i] == null ? '' : r[i])));
    const L = {
      'Roast day': [
        'Check green for today’s batches',
        'Warm up the roaster',
        'Empty the chaff collector',
        'Log each batch in the roasting software',
        'Weigh and label roasted coffee',
        'Cool down and shut off the gas',
      ],
      'Shipping day': [
        'Pull today’s orders',
        'Bag and seal',
        'Label with the roast date',
        'Weigh and print shipping labels',
        'Mark orders shipped',
      ],
      'Weekly clean and count': [
        'Clean the cooling tray and screens',
        'Wipe down the bagging area',
        'Sweep and empty bins',
        'Count green, bags and boxes',
      ],
    };
    const rows = own.slice();
    if (!own.length) Object.keys(L).forEach((l) => L[l].forEach((t, i) => rows.push([l, t, i + 1, true, '', '', ''])));
    while (rows.length < all.length) rows.push(['', '', '', false, '', '', '']); // empties what's left of the examples
    cl.getRange(2, 1, rows.length, 7).setValues(rows);
  }
  // example channels and links for a café (only while nobody has written in them)
  const drop = (tab, bad) => {
    const t = ss.getSheetByName(tab);
    if (t) for (let i = t.getLastRow(); i > 1; i--) if (bad(t.getRange(i, 1, 1, 6).getValues()[0])) t.deleteRow(i);
  };
  const used = vals_(ss.getSheetByName('Messages')).map((r) => r.join('|')).join('\n');
  drop('Channels', (r) => /^(training|inventory)$/.test(r[0]) && r[5] === 'Setup' && used.indexOf(r[0]) < 0);
  drop('Links', (r) => /^https:\/\/drive\.google\.com\/?$/.test(r[1]));
  // the two example shifts that Set up adds (only while nobody has clocked in yet)
  const sh = ss.getSheetByName('Shifts');
  if (sh && sh.getLastRow() > 1 && sh.getLastRow() <= 3 && !vals_(ss.getSheetByName('Time clock')).some((r) => r[0]))
    for (let i = sh.getLastRow(); i > 1; i--)
      if (/^(Lead|Bar)$/.test(String(sh.getRange(i, 5).getValue()))) sh.deleteRow(i);
  PROPS_().setProperty('ROASTERY_SET', '1');
  dirty_('*');
  return RO_OFF_.reduce((o, k) => ((o[k] = false), o), {});
}

/* ---------- calendars ----------
   Apple: the person's private feed (calendar_ in Code.gs) also carries events and their own visits.
   Google: one shared "… calendar" the sheet keeps up to date, because Google re-reads feeds only every few hours or days.
   It needs Google's Calendar service, which only the roastery's own script turns on (backend/stub-roastery). */
const roCal_ = () => (typeof CAL_ === 'function' ? CAL_() : null);
function roIcs_(ss, u, tz, stamp, icsEsc, from, to) {
  const me = String(u[0]).trim(),
    accs = {},
    L = [];
  roRows_(ss, 'Accounts').forEach((a) => (accs[a.id] = a.name));
  roRows_(ss, 'Visits and events')
    .filter((e) => (e.kind === 'event' || e.who === me) && e.day >= from && e.day <= to && e.s && e.e)
    .forEach((e) => {
      const body = [e.kind === 'event' ? 'With ' + e.who : '', e.note].filter(Boolean).join('\n');
      L.push(
        'BEGIN:VEVENT',
        'UID:' + e.id + '@peregrine-team',
        'DTSTAMP:' + stamp(new Date()),
        'DTSTART:' + stamp(atLocal_(e.day, e.s, tz)),
        'DTEND:' + stamp(atLocal_(e.day, e.e, tz)),
        'SUMMARY:' + icsEsc(e.t + (accs[e.acc] ? ': ' + accs[e.acc] : '')),
        e.place ? 'LOCATION:' + icsEsc(e.place) : null,
        body ? 'DESCRIPTION:' + icsEsc(body) : null,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:' + icsEsc(e.t),
        'TRIGGER:-PT1H',
        'END:VALARM',
        'END:VEVENT'
      );
    });
  return L;
}
function roCalId_(ss, C) {
  const P = PROPS_(),
    had = P.getProperty('RO_GCAL');
  if (had) return had;
  const c = C.Calendars.insert({
    summary: setting_(ss, 'Shop name') || 'Roastery',
    timeZone: ss.getSpreadsheetTimeZone(),
    description: 'Kept up to date by the team app. Change things in the app, not here.',
  });
  P.setProperty('RO_GCAL', c.id);
  return c.id;
}
/** Shares the Google calendar with the signed-in person's email (they get Google's usual invitation). */
function roJoinCal_(ss, me) {
  const C = roCal_();
  if (!C) throw new Error('Google Calendar isn’t connected for this location yet');
  const u = rv_(ss, 'Users').find((r) => String(r[6]) === me.id),
    email = String((u && u[5]) || '').trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    throw new Error('Add your email first (Settings › Shift reminders), then try again');
  if (me.role !== 'Manager' && me.role !== 'Lead')
    throw new Error(
      'The shared calendar shows every visit, so it’s for managers and leads. Use the Apple button for your own shifts'
    );
  const lock = LOCK_();
  lock.waitLock(20000);
  let id;
  try {
    id = roCalId_(ss, C);
  } finally {
    lock.releaseLock();
  }
  try {
    C.Acl.insert({ role: 'reader', scope: { type: 'user', value: email } }, id);
  } catch (e) {
    throw new Error(
      'Google wouldn’t share it with ' +
        email +
        '. The sheet’s owner can share “' +
        (setting_(ss, 'Shop name') || 'Roastery') +
        '” from Google Calendar instead'
    );
  }
  try {
    roCalSync_(ss);
  } catch (e) {
    console.warn('calendar: ' + e);
  }
  return { ok: true, email };
}
/** Every 15 minutes: make the Google calendar match the published shifts, visits and events from last week to 60 days out. */
function roCalSync_(ss) {
  const C = roCal_();
  if (!C || !PROPS_().getProperty('RO_GCAL')) return 0;
  const tz = ss.getSpreadsheetTimeZone(),
    today = roToday_(ss),
    from = addDays_(today, -7),
    to = addDays_(today, 60),
    lock = LOCK_();
  if (!lock.tryLock(5000)) return 0; // someone is saving: next time
  try {
    const cal = PROPS_().getProperty('RO_GCAL'),
      accs = {},
      want = {},
      add = (id, title, day, s, e, place, note) => {
        const a = atLocal_(day, s, tz),
          b = atLocal_(e <= s ? addDays_(day, 1) : day, e, tz),
          ev = {
            summary: title,
            location: place || '',
            description: note || '',
            start: { dateTime: a.toISOString() },
            end: { dateTime: b.toISOString() },
          };
        want[id] = {
          ev,
          hash: Utilities.base64Encode(
            Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(ev), Utilities.Charset.UTF_8)
          ),
        };
      };
    roRows_(ss, 'Accounts').forEach((x) => (accs[x.id] = x.name));
    vals_(ss.getSheetByName('Shifts'))
      .map((r) => pubObj_(r, tz))
      .filter((x) => x && x.id && x.date >= from && x.date <= to)
      .forEach((x) =>
        add('s:' + x.id, (x.position || 'Shift') + ', ' + first_(x.name), x.date, x.start, x.end, '', x.notes)
      );
    roRows_(ss, 'Visits and events')
      .filter((x) => x.day >= from && x.day <= to && x.s && x.e)
      .forEach((x) =>
        add(
          'e:' + x.id,
          x.t + (accs[x.acc] ? ': ' + accs[x.acc] : ''),
          x.day,
          x.s,
          x.e,
          x.place,
          ['With ' + x.who, x.note].filter(Boolean).join('\n')
        )
      );
    const sh = roTab_(ss, 'Calendar sync'),
      have = vals_(sh).filter((r) => String(r[0]).trim()),
      keep = [];
    let n = 0;
    const MAX = 60, // stay well inside Google's limits and the 6-minute run
      gone = (e) => /not found|deleted|410|404/i.test(String(e));
    have.forEach((r) => {
      const id = String(r[0]),
        gid = String(r[1]),
        w = want[id];
      if (w && w.hash === String(r[2])) {
        keep.push([id, gid, w.hash]);
        delete want[id];
        return;
      }
      if (n >= MAX) {
        keep.push([id, gid, String(r[2])]);
        delete want[id];
        return;
      }
      n++;
      try {
        if (w) {
          C.Events.patch(w.ev, cal, gid);
          keep.push([id, gid, w.hash]);
          delete want[id];
        } else C.Events.remove(cal, gid);
      } catch (e) {
        if (!gone(e)) {
          keep.push([id, gid, String(r[2])]); // try again next time
          delete want[id];
        }
      }
    });
    Object.keys(want).forEach((id) => {
      if (n >= MAX) return;
      n++;
      try {
        keep.push([id, C.Events.insert(want[id].ev, cal).id, want[id].hash]);
      } catch (e) {
        console.warn('calendar add: ' + e);
      }
    });
    if (n) {
      if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 3).clearContent();
      if (keep.length) {
        if (keep.length + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), keep.length);
        sh.getRange(2, 1, keep.length, 3).setNumberFormat('@').setValues(keep);
      }
    }
    return n;
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Save to Google: one record as a Doc, Sheet or PDF in the shop's Drive folder ---------- */
function roSaveDoc_(ss, me, a) {
  roLeads_(me);
  const as = ['doc', 'sheet', 'pdf'].indexOf(a.as) >= 0 ? a.as : 'doc',
    m = roModel_(ss, me, String(a.what || ''), a),
    tz = ss.getSpreadsheetTimeZone(),
    name = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd') + ' ' + m.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 80),
    dir = DriveApp.getFolderById(shopFolder_(ss, '', m.folder)),
    meta =
      (setting_(ss, 'Shop name') || 'Roastery') +
      ', saved ' +
      Utilities.formatDate(new Date(), tz, 'MMM d, yyyy') +
      ' by ' +
      me.name;
  let url = '';
  if (as === 'pdf') {
    const e = (x) => esc_(x == null ? '' : x).replace(/\n/g, '<br>'),
      html =
        '<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;font-size:10pt;color:#131c27;margin:28px}h1{font-size:20pt;margin:0}h2{font-size:13pt;margin:20px 0 6px}p{margin:4px 0}.m{color:#5a4a33;font-size:9pt;border-bottom:3px solid #d29229;padding-bottom:10px}table{width:100%;border-collapse:collapse}th{background:#fae4b2;text-align:left;font-size:9pt;padding:6px}td{border-bottom:1px solid #e3d9c3;padding:6px;font-size:9.5pt;vertical-align:top}</style></head><body><h1>' +
        e(m.title) +
        '</h1><p class="m">' +
        e(meta) +
        '</p>' +
        m.parts
          .map(
            (p) =>
              (p.h ? '<h2>' + e(p.h) + '</h2>' : '') +
              (p.p ? '<p>' + e(p.p) + '</p>' : '') +
              (p.t && p.t.length
                ? '<table><tr>' +
                  p.cols.map((c) => '<th>' + e(c) + '</th>').join('') +
                  '</tr>' +
                  p.t.map((r) => '<tr>' + r.map((c) => '<td>' + e(c) + '</td>').join('') + '</tr>').join('') +
                  '</table>'
                : p.t
                  ? '<p>None yet.</p>'
                  : '')
          )
          .join('') +
        '</body></html>';
    url = dir
      .createFile(
        Utilities.newBlob(html, 'text/html', name + '.html')
          .getAs(MimeType.PDF)
          .setName(name + '.pdf')
      )
      .getUrl();
  } else if (as === 'sheet') {
    const x = SpreadsheetApp.create(name),
      sh = x.getSheets()[0],
      rows = [[m.title], [meta]];
    m.parts.forEach((p) => {
      rows.push([]);
      if (p.h) rows.push([p.h]);
      if (p.p) p.p.split('\n').forEach((l) => rows.push([l]));
      if (p.t) rows.push(p.cols, ...p.t);
    });
    const w = Math.max(...rows.map((r) => r.length), 1);
    sh.getRange(1, 1, rows.length, w).setValues(
      rows.map((r) =>
        Array.from({ length: w }, (_, i) => (r[i] == null ? '' : typeof r[i] === 'number' ? r[i] : clean_(r[i], 5000)))
      )
    );
    sh.getRange(1, 1).setFontSize(16).setFontWeight('bold');
    sh.autoResizeColumns(1, w);
    DriveApp.getFileById(x.getId()).moveTo(dir);
    url = x.getUrl();
  } else {
    const d = DocumentApp.create(name),
      b = d.getBody(),
      H = DocumentApp.ParagraphHeading;
    b.appendParagraph(m.title).setHeading(H.TITLE);
    b.appendParagraph(meta);
    m.parts.forEach((p) => {
      if (p.h) b.appendParagraph(p.h).setHeading(H.HEADING2);
      if (p.p) b.appendParagraph(p.p);
      if (p.t && p.t.length) b.appendTable([p.cols].concat(p.t).map((r) => r.map((c) => String(c == null ? '' : c))));
      else if (p.t) b.appendParagraph('None yet.');
    });
    d.saveAndClose();
    DriveApp.getFileById(d.getId()).moveTo(dir);
    url = d.getUrl();
  }
  return { ok: true, url, name };
}
function roModel_(ss, me, what, a) {
  const tz = ss.getSpreadsheetTimeZone(),
    st = roStages_(ss),
    day = (d) =>
      /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? Utilities.formatDate(atLocal_(d, '12:00', tz), tz, 'EEE, MMM d, yyyy') : '',
    hm = (n) => Math.floor(n / 60) + 'h ' + pad_(Math.round(n) % 60) + 'm',
    today = roToday_(ss),
    days = Number(a.days) === 7 ? 7 : 30,
    tasks = () => roRows_(ss, 'Tasks'),
    managers = () => {
      if (me.role !== 'Manager') throw new Error('Only a manager can do that');
    };
  if (what === 'account') {
    const x = roNeed_(ss, 'Accounts', a.id, 'business').o,
      s = st[Number(x.stage) || 0] || st[0],
      c = setupJson_(x.chk) || {};
    return {
      title: x.name,
      folder: 'Wholesale accounts',
      parts: [
        {
          p: [
            [x.type, x.city, x.region, x.state].filter(Boolean).join(', '),
            'Status: ' + (x.status === 'Lead' ? s.name : x.status) + (x.why ? ' (' + x.why + ')' : ''),
            x.owner && 'Owner: ' + x.owner,
            x.contact && 'Contact: ' + x.contact,
            x.phone && 'Phone or email: ' + x.phone,
            x.size && 'Expected volume: ' + x.size,
            x.last && 'Last contact: ' + day(x.last),
          ]
            .filter(Boolean)
            .join('\n'),
        },
        x.note ? { h: 'Notes', p: x.note } : null,
        {
          h: 'Checklist',
          cols: ['Stage', 'Item', 'Done'],
          t: st.reduce((o, q) => o.concat(q.items.map((i) => [q.name, i, day(c[q.name + '|' + i])])), []),
        },
        {
          h: 'Next steps',
          cols: ['Task', 'Who', 'Due', 'Done'],
          t: tasks()
            .filter((t) => t.acc === x.id)
            .map((t) => [t.t, t.who, day(t.due), day(t.on)]),
        },
        {
          h: 'History',
          cols: ['When', 'Who', 'What'],
          t: roRows_(ss, 'Account log')
            .filter((l) => l.id === x.id)
            .reverse()
            .map((l) => [day(String(l.at).slice(0, 10)), l.by, l.text]),
        },
      ].filter(Boolean),
    };
  }
  if (what === 'project') {
    const x = roNeed_(ss, 'Projects', a.id, 'project').o,
      t = tasks().filter((y) => y.proj === x.id);
    return {
      title: x.name,
      folder: 'Projects',
      parts: [
        {
          p: [
            'Owner: ' + x.owner,
            x.due && 'Due: ' + day(x.due),
            t.filter((y) => y.on).length + ' of ' + t.length + ' tasks done',
            x.block && 'Blocked by: ' + x.block,
            x.done && 'Finished ' + day(x.done),
          ]
            .filter(Boolean)
            .join('\n'),
        },
        { h: 'Tasks', cols: ['Task', 'Who', 'Due', 'Done'], t: t.map((y) => [y.t, y.who, day(y.due), day(y.on)]) },
      ],
    };
  }
  if (what === 'mileage') return mlModel_(ss, a);
  if (what === 'stock')
    return {
      title: 'Stock count',
      folder: 'Stock counts',
      parts: [
        {
          cols: ['Group', 'Item', 'Count', 'Par', 'Unit', 'To order'],
          t: roRows_(ss, 'Stock').map((x) => [
            x.g,
            x.name,
            Number(x.n) || 0,
            Number(x.par) || 0,
            x.unit,
            Math.max(0, (Number(x.par) || 0) - (Number(x.n) || 0)),
          ]),
        },
      ],
    };
  if (what === 'time') {
    managers();
    const from = addDays_(today, 1 - days),
      sum = {},
      rows = vals_(ss.getSheetByName('Time clock'))
        .filter((r) => r[0] && r[3] && ymd_(r[2], tz) >= from)
        .map((r) => {
          const h = r[4] ? Math.round(((toMs_(r[4]) - toMs_(r[3])) / 36e5) * 100) / 100 : 0,
            t = (v) => (v ? Utilities.formatDate(new Date(toMs_(v)), tz, 'h:mm a') : '');
          sum[r[1]] = (sum[r[1]] || 0) + h;
          return [day(ymd_(r[2], tz)), String(r[1]), t(r[3]), t(r[4]) || 'Still in', h, String(r[11] || r[10] || '')];
        });
    return {
      title: 'Time sheet, last ' + days + ' days',
      folder: 'Time sheets',
      parts: [
        {
          h: 'Hours by person',
          cols: ['Name', 'Hours'],
          t: Object.keys(sum)
            .sort()
            .map((k) => [k, Math.round(sum[k] * 100) / 100]),
        },
        { h: 'Punches', cols: ['Date', 'Name', 'In', 'Out', 'Hours', 'As'], t: rows },
      ],
    };
  }
  if (what === 'cuppings') {
    needCan_(me, 'cup', 'Cupping records');
    const ids = (Array.isArray(a.ids) ? a.ids : []).map(String),
      R = cuppingsFor_(ss).filter((r) => ids.indexOf(r.id) >= 0);
    if (!R.length) throw new Error('Pick at least one cupping');
    const q = (n) => Number(n == null ? 7.5 : n).toFixed(2);
    return {
      title: R.length === 1 ? 'Cupping, ' + R[0].coffee : 'Cuppings',
      folder: 'Cupping records',
      parts: [
        {
          cols: ['Date', 'Coffee', 'Cupper', 'Session'].concat(
            CUP_ATTR_.map((x) => x[1]),
            CUP_CUPS_.map((x) => x[1]),
            ['Total', 'Notes']
          ),
          t: R.map((r) =>
            [day(r.date), r.coffee, r.by, r.session].concat(
              CUP_ATTR_.map(([k]) => q(r.s[k])),
              CUP_CUPS_.map(([k]) => (r.cups[k] || [1, 1, 1, 1, 1]).reduce((x, y) => x + (y ? 2 : 0), 0)),
              [q(r.total), r.notes]
            )
          ),
        },
      ],
    };
  }
  if (what === 'report') {
    managers();
    const L = roRows_(ss, 'Shift log', 2000).filter((x) => x.day > addDays_(today, -days)),
      by = (k) => {
        const o = {};
        L.forEach((x) => (o[x[k]] = (o[x[k]] || 0) + (Number(x.min) || 0)));
        return Object.keys(o)
          .sort((x, y) => o[y] - o[x])
          .map((x) => [x, hm(o[x])]);
      },
      A = roRows_(ss, 'Accounts'),
      T = tasks();
    return {
      title: 'Progress report, last ' + days + ' days',
      folder: 'Progress reports',
      parts: [
        {
          h: 'Projects',
          cols: ['Project', 'Owner', 'Due', 'Tasks done', 'Blocked by'],
          t: roRows_(ss, 'Projects')
            .filter((p) => !p.done)
            .map((p) => {
              const t = T.filter((y) => y.proj === p.id);
              return [p.name, p.owner, day(p.due), t.filter((y) => y.on).length + ' of ' + t.length, p.block];
            }),
        },
        {
          h: 'Wholesale pipeline',
          cols: ['Stage', 'Accounts', 'Who'],
          t: st.map((s, i) => {
            const x = A.filter((y) => (y.status === 'Lead' || y.status === 'Client') && (Number(y.stage) || 0) === i);
            return [s.name, x.length, x.map((y) => y.name).join(', ')];
          }),
        },
        { h: 'Where time went', cols: ['Kind of work', 'Time'], t: by('cat') },
        { h: 'Who it was for', cols: ['For', 'Time'], t: by('for') },
        { h: 'By person', cols: ['Name', 'Time'], t: by('who') },
        {
          h: 'Work log',
          cols: ['Date', 'Name', 'What', 'For', 'Time'],
          t: L.slice()
            .reverse()
            .map((x) => [day(x.day), x.who, x.what, x.for, hm(Number(x.min) || 0)]),
        },
      ],
    };
  }
  throw new Error('Unknown record');
}
