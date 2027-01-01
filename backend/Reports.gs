/**
 * The Shop – Manager › Reports: every report the app can build, for a date range, as a table the app previews and
 * downloads as CSV (in the app) or PDF (made here). Managers only. Nothing here writes to the sheet.
 *
 * Each report returns { title, sub, cols, rows, num } – num lists the columns that hold numbers (right-aligned, totalled
 * where it makes sense). "Raw data" exports any tab as it is, minus sign-in codes and "(do not edit)" columns.
 */
const REPORTS_ = [
  // key, name, what it is, group
  ['saleslabor', 'Sales vs. labor', 'Net sales, labor $ and labor % each day – hourly only and with manager salaries', 'Sales'],
  ['sales', 'Daily sales', 'Net and gross sales, discounts, tips from the SkyTab import', 'Sales'],
  ['poshours', 'Sales by hour', 'Net sales for each hour of the day, and the average per day (SkyTab Hourly Sales)', 'SkyTab'],
  ['positems', 'Item sales', 'What sold: quantity and net sales per item (SkyTab Sales Summary by Item)', 'SkyTab'],
  ['posclass', 'Sales by revenue class', 'Coffee, food, retail and the rest, with their share of sales (SkyTab)', 'SkyTab'],
  ['posdisc', 'Discounts given', 'Each discount: how often it was used and what it cost (SkyTab Discount Summary)', 'SkyTab'],
  ['postax', 'Sales tax', 'Taxed and untaxed sales and tax collected (SkyTab Tax Detail)', 'SkyTab'],
  ['payroll', 'Payroll summary', 'Hours, pay, tips and payout per person, per pay period', 'Pay'],
  ['tips', 'Tip split', "Each tipped shift's share of the day's tip pool", 'Pay'],
  ['tippool', 'Tip pool by day', 'Tips collected each day, tipped hours and tips per hour', 'Pay'],
  ['timecards', 'Timecards', 'Every punch: in, out, hours, shift type, notes', 'Time'],
  ['labor', 'Labor by day', 'Hours worked each day, by person', 'Time'],
  ['schedvact', 'Scheduled vs. actual', 'Published shifts next to clock-ins: late, early, no-show, unscheduled', 'Time'],
  ['requests', 'Requests', 'Time off, swaps, covers and open shifts with their outcome', 'Time'],
  ['checklists', 'Checklist completion', 'Tasks done per list per day, and by whom', 'Shift'],
  ['prep', 'Prep requests', 'What was asked for, by whom, and when it was done', 'Shift'],
  ['handoffs', 'Shift handoffs', 'Every handoff note left at clock-out', 'Shift'],
  ['dialin', 'Dial-in log', 'Espresso settings logged through the day', 'Shift'],
  ['drawer', 'Drawer counts', 'Counted, deposit, expected and over/short', 'Shift'],
  ['training', 'Training sign-offs', 'Skills checked off for trainees', 'Training'],
  ['audit', 'Audit log', 'Every change made through the app', 'Admin'],
  ['raw', 'Raw data (any tab)', 'A whole tab exactly as stored, for anything not listed above', 'Admin'],
];
const REPORT_HIDE_TABS_ = ['Push', 'Held notifications', 'Reminder log', 'Chat reads', 'Start Here', 'To-dos'];
const REPORT_MAX_ROWS_ = 20000,
  REPORT_PDF_ROWS_ = 2500;

function reports_(token, call, args) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token);
  needCan_(me, 'reports', 'Reports');
  // Master admin switches: Financial runs reports too, so with Reports off only Financial's runs go through
  if (!feat_('reports') && (!feat_('financial') || call !== 'run')) needFeature_('reports');
  args = args || {};
  const admin = me.role === 'Manager'; // the Admin reports (audit log, raw tabs) stay with managers
  const tz = ss.getSpreadsheetTimeZone(),
    today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  if (call === 'list') {
    const [pf, pt] = payPeriod_(ss, today),
      [lf, lt] = payPeriod_(ss, addDays_(pf, -1));
    return {
      ok: true,
      today,
      period: { from: pf, to: pt },
      lastPeriod: { from: lf, to: lt },
      reports: roReports_(REPORTS_).filter((x) => admin || x[3] !== 'Admin').map(([key, name, desc, group]) => ({ key, name, desc, group })),
      tabs: !admin ? [] : roRawTabs_(ss.getSheets().map((s) => s.getName())).filter((n) => REPORT_HIDE_TABS_.indexOf(n) < 0),
    };
  }
  if (!admin && REPORTS_.some((x) => x[0] === String(args.key) && x[3] === 'Admin')) throw new Error('Only managers can run that report');
  const R = reportRun_(ss, tz, args);
  if (call === 'run') return Object.assign({ ok: true }, R);
  if (call === 'pdf') return reportPdf_(ss, tz, R, args.logo);
  throw new Error('Unknown report request');
}

/** Builds one report. args: { key, from, to, tab } */
function reportRun_(ss, tz, args) {
  const key = String(args.key || ''),
    def = REPORTS_.find((r) => r[0] === key);
  if (!def) throw new Error('Pick a report');
  const ok = (s) => /^\d{4}-\d\d-\d\d$/.test(String(s || ''));
  let from = String(args.from || ''),
    to = String(args.to || '');
  if (key !== 'raw') {
    if (!ok(from) || !ok(to)) throw new Error('Pick the dates for the report');
    if (from > to) [from, to] = [to, from];
    if (addDays_(from, 400) < to) throw new Error('Pick 400 days or fewer');
  }
  const fn = {
    saleslabor: repSalesLabor_,
    payroll: repPayroll_,
    tips: repTips_,
    tippool: repTipPool_,
    timecards: repTimecards_,
    labor: repLabor_,
    schedvact: repSchedVsActual_,
    requests: (s, z, f, t) =>
      repTab_(s, z, 'Requests', f, t, { date: [4, 1], cols: [1, 2, 3, 4, 10, 5, 6, 7, 8, 9, 12], names: { 10: 'Last day' } }),
    sales: (s, z, f, t) => repTab_(s, z, 'Sales', f, t, { date: [0], cols: [0, 1, 2, 3, 4, 5, 6, 7, 8], num: [1, 2, 3, 4, 5, 6, 7, 8], total: true }),
    checklists: repChecklists_,
    prep: (s, z, f, t) => repTab_(s, z, 'Prep', f, t, { date: [3, 7], cols: [3, 1, 2, 4, 5, 6, 7, 8, 9, 10] }),
    handoffs: (s, z, f, t) => repTab_(s, z, 'Handoffs', f, t, { date: [1], cols: [1, 2, 10, 4, 5, 6, 7, 8, 9] }),
    dialin: (s, z, f, t) => repTab_(s, z, 'Dial-in', f, t, { date: [1], cols: [1, 2, 3, 4, 5, 6, 7, 8], num: [5, 6, 7] }),
    drawer: (s, z, f, t) => repTab_(s, z, 'Drawer counts', f, t, { date: [1], cols: [1, 2, 3, 4, 5, 6, 7], num: [3, 4, 5, 6], total: true }),
    training: repTraining_,
    audit: (s, z, f, t) => repTab_(s, z, 'Audit', f, t, { date: [0], cols: [0, 1, 2] }),
    raw: (s, z) => repRaw_(s, z, String(args.tab || '')),
    poshours: repPosHours_,
    positems: repPosItems_,
    posclass: repPosClass_,
    posdisc: repPosDisc_,
    postax: repPosTax_,
  }[key];
  const R = fn(ss, tz, from, to);
  if (R.rows.length > REPORT_MAX_ROWS_) {
    R.rows = R.rows.slice(0, REPORT_MAX_ROWS_);
    R.notes = (R.notes || []).concat('Cut off at ' + REPORT_MAX_ROWS_ + ' rows – pick fewer days.');
  }
  return Object.assign({ key, title: def[1], from: key === 'raw' ? '' : from, to: key === 'raw' ? '' : to, num: [], notes: [] }, R);
}

/* ---------- helpers ---------- */
const r2r_ = (x) => Math.round((Number(x) || 0) * 100) / 100;
const hm2_ = (mins) => Math.floor(mins / 60) + ':' + pad_(Math.round(mins % 60));
/** A sheet value as report text: dates as yyyy-MM-dd (with the time when it has one), everything else as it is. */
function repCell_(v, tz) {
  if (v instanceof Date) {
    if (isNaN(v)) return '';
    if (v.getFullYear() < 1901) return Utilities.formatDate(v, tz, 'HH:mm'); // a time typed on its own
    const t = Utilities.formatDate(v, tz, 'HH:mm');
    return Utilities.formatDate(v, tz, 'yyyy-MM-dd') + (t === '00:00' ? '' : ' ' + t);
  }
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'number') return v;
  const s = String(v == null ? '' : v);
  if (/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(s)) {
    const d = new Date(s);
    if (!isNaN(d)) return repCell_(d, tz);
  }
  return s;
}
const repTime_ = (d, tz) => (d instanceof Date && !isNaN(d) ? Utilities.formatDate(d, tz, 'h:mm a') : '');
/** Pay periods that touch from..to, each as [from, to]. */
function repPeriods_(ss, from, to) {
  const out = [];
  let d = from;
  for (let i = 0; i < 40 && d <= to; i++) {
    const p = payPeriod_(ss, d);
    out.push(p);
    d = addDays_(p[1], 1);
  }
  return out;
}
/** A tab, filtered to rows whose date (first of o.date that has one) falls in from..to. */
function repTab_(ss, tz, tabName, from, to, o) {
  const sh = ss.getSheetByName(tabName);
  if (!sh) return { sub: 'Nothing yet – the ' + tabName + ' tab is empty', cols: [], rows: [] };
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String),
    cols = (o.cols || head.map((_, i) => i)).filter((i) => i < head.length),
    names = o.names || {};
  const rows = [];
  vals_(sh).forEach((r) => {
    let d = '';
    for (const i of o.date) {
      d = ymd_(r[i], tz) || (r[i] ? ymd_(new Date(r[i]), tz) : '');
      if (d) break;
    }
    if (!d || d < from || d > to) return;
    rows.push({ d, r: cols.map((i) => repCell_(r[i], tz)) });
  });
  rows.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  const num = (o.num || []).map((i) => cols.indexOf(i)).filter((i) => i >= 0);
  const out = { cols: cols.map((i) => names[i] || head[i].replace(/\s*\((do not edit|managers only)[^)]*\)/gi, '')), rows: rows.map((x) => x.r), num };
  if (o.total && rows.length) {
    const t = out.cols.map((_, i) => (i === 0 ? 'Total' : num.indexOf(i) >= 0 && out.rows.some((r) => r[i] !== '' && r[i] != null) ? r2r_(out.rows.reduce((a, r) => a + (Number(r[i]) || 0), 0)) : ''));
    out.totals = t;
  }
  return out;
}

/* ---------- pay ---------- */
function repPayroll_(ss, tz, from, to) {
  const rows = [],
    notes = [],
    T = { hours: 0, tippedH: 0, otH: 0, salary: 0, reg: 0, otPay: 0, tips: 0, topUp: 0, pay: 0, reimb: 0, payout: 0 };
  repPeriods_(ss, from, to).forEach(([pf, pt]) => {
    const run = payRunGet_(ss, pf),
      D = run ? { from: run.from, to: run.to, people: run.people } : payReport_(ss, pf);
    if (!run && D.open && D.open.length) notes.push(pf + ' – ' + pt + ': ' + D.open.length + ' punch(es) with no clock-out are not counted');
    notes.push(pf + ' – ' + pt + ': ' + (run ? 'marked paid by ' + run.by + ' – final numbers' : 'not marked paid yet – estimate from the time clock'));
    D.people
      .filter((p) => p.hours > 0 || p.salary > 0 || p.reimb > 0)
      .forEach((p) => {
        rows.push([D.from + ' – ' + D.to, p.name, p.hours, p.tippedH, p.otH, p.rate || '', p.salary, p.reg, p.otPay, p.tips, p.topUp, p.pay, p.reimb, p.payout]);
        Object.keys(T).forEach((k) => (T[k] += Number(p[k]) || 0));
      });
  });
  return {
    sub: 'Whole pay periods that touch these dates',
    cols: ['Pay period', 'Name', 'Hours', 'Tipped hours', 'Overtime hours', 'Hourly rate', 'Salary', 'Regular pay', 'Overtime extra', 'Tips', 'Min-pay top-up', 'Total pay', 'Reimbursements', 'Payout'],
    rows,
    num: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
    totals: rows.length ? ['Total', '', r2r_(T.hours), r2r_(T.tippedH), r2r_(T.otH), '', r2r_(T.salary), r2r_(T.reg), r2r_(T.otPay), r2r_(T.tips), r2r_(T.topUp), r2r_(T.pay), r2r_(T.reimb), r2r_(T.payout)] : null,
    notes,
  };
}
function repTips_(ss, tz, from, to) {
  const rows = [];
  let tot = 0,
    h = 0;
  repPeriods_(ss, from, to).forEach(([pf]) => {
    const D = payReport_(ss, pf);
    D.rows
      .filter((x) => x.date >= from && x.date <= to && x.tipped)
      .forEach((x) => {
        rows.push([x.date, x.name, x.type, x.h, x.tip, x.h ? r2r_(x.tip / x.h) : '']);
        tot += x.tip;
        h += x.h;
      });
  });
  rows.sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? -1 : 1));
  return { cols: ['Date', 'Name', 'Shift type', 'Hours', 'Tip share', 'Tips per hour'], rows, num: [3, 4, 5], totals: rows.length ? ['Total', '', '', r2r_(h), r2r_(tot), h ? r2r_(tot / h) : ''] : null };
}
function repTipPool_(ss, tz, from, to) {
  const rows = [];
  let tot = 0,
    h = 0;
  repPeriods_(ss, from, to).forEach(([pf]) => {
    const D = payReport_(ss, pf);
    D.days
      .filter((d) => d.date >= from && d.date <= to)
      .forEach((d) => {
        rows.push([d.date, d.tips == null ? '' : d.tips, d.pos == null ? '' : d.pos, d.tippedH, d.tips && d.tippedH ? r2r_(d.tips / d.tippedH) : '', d.workedH]);
        tot += d.tips || 0;
        h += d.tippedH || 0;
      });
  });
  return {
    cols: ['Date', 'Tip pool', 'SkyTab tips', 'Tipped hours', 'Tips per tipped hour', 'All hours worked'],
    rows,
    num: [1, 2, 3, 4, 5],
    totals: rows.length ? ['Total', r2r_(tot), '', r2r_(h), h ? r2r_(tot / h) : '', r2r_(rows.reduce((a, r) => a + (Number(r[5]) || 0), 0))] : null,
  };
}

/** Labor per day for from..to: { 'yyyy-MM-dd': { h, hourly, sal, paid } } – a paid pay period's saved run, otherwise
    worked out now from the time clock (an estimate until payroll is marked paid). */
function repLaborDays_(ss, from, to) {
  const out = {},
    periods = [];
  repPeriods_(ss, from, to).forEach(([pf, pt]) => {
    let run = payRunGet_(ss, pf),
      paid = !!run;
    if (!run) run = payRunSnap_(payReport_(ss, pf));
    periods.push({ from: pf, to: pt, paid, by: paid ? run.by : '' });
    Object.keys(run.days).forEach((d) => {
      if (d >= from && d <= to) out[d] = Object.assign({ paid }, run.days[d]);
    });
  });
  return { days: out, periods };
}
function repSalesLabor_(ss, tz, from, to) {
  const extraPct = Number(setting_(ss, 'Labor cost extra (%)')) || 0,
    x = 1 + extraPct / 100,
    L = repLaborDays_(ss, from, to),
    sales = {};
  vals_(ss.getSheetByName('Sales')).forEach((r) => {
    const d = ymd_(r[0], tz);
    if (d && d >= from && d <= to && r[1] !== '' && r[1] != null) sales[d] = Number(r[1]) || 0;
  });
  const pct = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 + '%' : '');
  const T = { net: 0, h: 0, hourly: 0, sal: 0 };
  const rows = [];
  for (let d = from; d <= to; d = addDays_(d, 1)) {
    const l = L.days[d],
      net = sales[d];
    if (!l && net == null) continue;
    const h = l ? l.h : 0,
      hourly = l ? l.hourly * x : 0,
      sal = l ? l.sal * x : 0;
    T.net += net || 0;
    T.h += h;
    T.hourly += hourly;
    T.sal += sal;
    rows.push([d, net == null ? '' : r2r_(net), r2r_(h), r2r_(hourly), pct(hourly, net), r2r_(sal), r2r_(hourly + sal), pct(hourly + sal, net), h && net ? r2r_(net / h) : '', !l ? '' : l.paid ? 'Paid' : 'Estimate']);
  }
  const notes = L.periods.map((p) => p.from + ' – ' + p.to + ': ' + (p.paid ? 'marked paid by ' + p.by + ' – final payroll numbers' : 'not marked paid yet – estimate from the time clock'));
  notes.push('Labor = hourly wages + overtime + min-pay top-ups' + (extraPct ? ', plus ' + extraPct + '% employer cost (Settings › Labor cost extra)' : ' (no employer tax added – set Labor cost extra (%) in Shop setup to include it)') + '. Tips are not labor. Salaries are spread evenly over every day of the pay period.');
  if (from <= addDays_(Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), -1) && !Object.keys(sales).length) notes.push('No SkyTab sales in this range yet.');
  return {
    sub: 'Hourly labor, then with manager salaries',
    cols: ['Date', 'Net sales', 'Hours worked', 'Hourly labor', 'Hourly labor %', 'Salaries', 'Labor incl. salaries', 'Labor % incl. salaries', 'Sales per labor hour', 'Numbers'],
    rows,
    num: [1, 2, 3, 5, 6, 8],
    totals: rows.length ? ['Total', r2r_(T.net), r2r_(T.h), r2r_(T.hourly), pct(T.hourly, T.net), r2r_(T.sal), r2r_(T.hourly + T.sal), pct(T.hourly + T.sal, T.net), T.h && T.net ? r2r_(T.net / T.h) : '', ''] : null,
    notes,
  };
}

/* ---------- time ---------- */
function repTimecards_(ss, tz, from, to) {
  const P = payrollRows_(ss, from, to, true);
  const rows = P.rows.map((r) => [r.date, r.name, r.type, repTime_(r.tIn, tz), repTime_(r.tOut, tz), r.hm, r2r_(r.mins / 60), r.note]);
  P.openAt.forEach((o) => rows.push([o.date, o.name, '', '', 'No clock-out', '', '', 'Not counted until fixed in Time sheets']));
  rows.sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? -1 : 1));
  return {
    cols: ['Date', 'Name', 'Shift type', 'In', 'Out', 'Time (H:MM)', 'Hours', 'Note'],
    rows,
    num: [6],
    totals: rows.length ? ['Total', '', '', '', '', '', r2r_(P.rows.reduce((a, r) => a + r.mins, 0) / 60), ''] : null,
  };
}
function repLabor_(ss, tz, from, to) {
  const P = payrollRows_(ss, from, to, true),
    by = {},
    names = {};
  P.rows.forEach((r) => {
    (by[r.date] = by[r.date] || {})[r.name] = (by[r.date][r.name] || 0) + r.mins / 60;
    names[r.name] = 1;
  });
  const N = Object.keys(names).sort(),
    rows = Object.keys(by)
      .sort()
      .map((d) => [d].concat(N.map((n) => (by[d][n] ? r2r_(by[d][n]) : '')), [r2r_(N.reduce((a, n) => a + (by[d][n] || 0), 0))]));
  const tot = ['Total'].concat(N.map((n) => r2r_(Object.keys(by).reduce((a, d) => a + (by[d][n] || 0), 0))), [r2r_(P.rows.reduce((a, r) => a + r.mins, 0) / 60)]);
  return { sub: 'Hours from finished punches', cols: ['Date'].concat(N, ['Total hours']), rows, num: N.map((_, i) => i + 1).concat([N.length + 1]), totals: rows.length ? tot : null };
}
function repSchedVsActual_(ss, tz, from, to) {
  const late = Number(setting_(ss, 'Late after (minutes)')) || 5,
    sched = {};
  vals_(ss.getSheetByName('Shifts')).forEach((r) => {
    const o = pubObj_(r, tz);
    if (!o || !o.date || o.date < from || o.date > to || !o.name) return;
    const k = o.date + '|' + o.name;
    (sched[k] = sched[k] || []).push(o);
  });
  const act = {};
  payrollRows_(ss, from, to, true).rows.forEach((r) => {
    const k = r.date + '|' + r.name;
    (act[k] = act[k] || []).push(r);
  });
  const toMin = (s) => {
    const m = String(s || '').match(/(\d+):(\d\d)/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  const span = (s, e) => {
    const a = toMin(s),
      b = toMin(e);
    return a == null || b == null ? 0 : ((b - a + 1440) % 1440) / 60;
  };
  const keys = [...new Set(Object.keys(sched).concat(Object.keys(act)))].sort();
  const rows = keys.map((k) => {
    const [date, name] = k.split('|'),
      S = (sched[k] || []).sort((a, b) => (a.start < b.start ? -1 : 1)),
      A = (act[k] || []).sort((a, b) => a.tIn - b.tIn),
      sh = S.reduce((a, o) => a + span(o.start, o.end), 0),
      ah = A.reduce((a, r) => a + r.mins / 60, 0);
    let status = '';
    let lateBy = '';
    if (S.length && !A.length) status = date < Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd') ? 'No-show' : 'Not yet';
    else if (!S.length) status = 'Not scheduled';
    else {
      const d = toMin(Utilities.formatDate(A[0].tIn, tz, 'HH:mm')) - toMin(S[0].start);
      lateBy = d > 0 ? d : '';
      status = d > late ? 'Late' : 'On time';
    }
    return [
      date,
      name,
      S.map((o) => o.start + '–' + o.end).join(', '),
      r2r_(sh),
      A.map((r) => repTime_(r.tIn, tz) + '–' + repTime_(r.tOut, tz)).join(', '),
      r2r_(ah),
      r2r_(ah - sh),
      lateBy,
      status,
    ];
  });
  return {
    sub: 'Published shifts only; late after ' + late + ' minutes',
    cols: ['Date', 'Name', 'Scheduled', 'Scheduled hours', 'Actual', 'Actual hours', 'Difference (h)', 'Minutes late', 'Status'],
    rows,
    num: [3, 5, 6, 7],
    totals: rows.length ? ['Total', '', '', r2r_(rows.reduce((a, r) => a + r[3], 0)), '', r2r_(rows.reduce((a, r) => a + r[5], 0)), r2r_(rows.reduce((a, r) => a + r[6], 0)), '', rows.filter((r) => r[8] === 'Late').length + ' late, ' + rows.filter((r) => r[8] === 'No-show').length + ' no-show'] : null,
  };
}

/* ---------- shift ---------- */
function repChecklists_(ss, tz, from, to) {
  const sh = ss.getSheetByName('Checklist log');
  if (!sh) return { cols: [], rows: [], sub: 'No checklist log yet' };
  const by = {};
  vals_(sh).forEach((r) => {
    const d = ymd_(r[0], tz);
    if (!d || d < from || d > to) return;
    const k = d + '|' + r[1],
      x = (by[k] = by[k] || { n: 0, who: {}, last: null });
    x.n++;
    const w = String(r[3] || '').trim();
    if (w) x.who[w] = (x.who[w] || 0) + 1;
    const at = r[4] instanceof Date ? r[4] : null;
    if (at && (!x.last || at > x.last)) x.last = at;
  });
  const active = {};
  vals_(ss.getSheetByName('Checklists')).forEach((r) => {
    if (String(r[0]).trim() && truthy_(r[3] === '' ? true : r[3])) active[String(r[0]).trim()] = (active[String(r[0]).trim()] || 0) + 1;
  });
  const rows = Object.keys(by)
    .sort()
    .map((k) => {
      const [d, list] = k.split('|'),
        x = by[k];
      return [d, list, x.n, active[list] || '', active[list] ? Math.min(100, Math.round((x.n / active[list]) * 100)) + '%' : '', repTime_(x.last, tz), Object.keys(x.who).map((w) => w + ' (' + x.who[w] + ')').join(', ')];
    });
  return { sub: 'Tasks on the list today, counting tasks for every day', cols: ['Date', 'List', 'Tasks done', 'Tasks on the list', 'Done', 'Last task at', 'Done by'], rows, num: [2, 3] };
}
function repTraining_(ss, tz, from, to) {
  const trainees = {};
  vals_(ss.getSheetByName('Trainees')).forEach((r) => (trainees[String(r[0])] = String(r[1] || '')));
  const R = repTab_(ss, tz, 'Training log', from, to, { date: [3], cols: [3, 0, 1, 2, 4] });
  R.cols[1] = 'Trainee';
  R.rows.forEach((r) => (r[1] = trainees[String(r[1])] || r[1]));
  return R;
}

/* ---------- raw ---------- */
function repRaw_(ss, tz, tabName) {
  if (!tabName || REPORT_HIDE_TABS_.indexOf(tabName) >= 0) throw new Error('Pick a tab');
  const sh = ss.getSheetByName(tabName);
  if (!sh) throw new Error('There is no tab called ' + tabName);
  if (sh.getLastRow() < 1) return { title: tabName, sub: 'Empty tab', cols: [], rows: [] };
  const all = sh.getRange(1, 1, sh.getLastRow(), Math.max(1, sh.getLastColumn())).getValues(),
    head = all[0].map(String);
  let keep = head.map((_, i) => i).filter((i) => !/do not edit/i.test(head[i]));
  if (tabName === 'Users') keep = keep.filter((i) => !/^code$/i.test(head[i].trim()));
  let rows = all.slice(1).map((r) => keep.map((i) => repCell_(r[i], tz)));
  if (tabName === 'Settings') rows = rows.filter((r) => !/secret/i.test(String(r[0])));
  rows = rows.filter((r) => r.some((c) => c !== '' && c != null));
  return { title: 'Raw data: ' + tabName, sub: 'The whole tab' + (tabName === 'Users' ? ' (sign-in codes left out)' : ''), cols: keep.map((i) => head[i] || 'Column ' + (i + 1)), rows };
}

/* ---------- PDF ---------- */
function reportPdf_(ss, tz, R, logo) {
  if (R.rows.length > REPORT_PDF_ROWS_) throw new Error('That report has ' + R.rows.length + ' rows – too many for a PDF. Pick fewer days or download the CSV.');
  const shop = setting_(ss, 'Shop name') || 'Team',
    color = /^#[0-9a-f]{6}$/i.test(String(setting_(ss, 'Brand color') || '')) ? setting_(ss, 'Brand color') : '#1e5662',
    img = /^data:image\/(png|jpe?g|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(String(logo || '')) && String(logo).length < 400000 ? String(logo) : '',
    e = (x) => esc_(String(x == null ? '' : x)),
    num = R.num || [],
    fmt = (v, i) => (num.indexOf(i) >= 0 && typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : v),
    wide = R.cols.length > 8,
    range = R.from ? (R.from === R.to ? R.from : R.from + ' to ' + R.to) : '',
    made = Utilities.formatDate(new Date(), tz, 'MMM d, yyyy h:mm a');
  const td = (r, tag) => r.map((v, i) => '<' + tag + (num.indexOf(i) >= 0 ? ' class="n"' : '') + '>' + e(fmt(v, i)) + '</' + tag + '>').join('');
  const html =
    '<html><head><meta charset="utf-8"><style>@page{size:' + (wide ? 'letter landscape' : 'letter') + ';margin:14mm}' +
    'body{font-family:Arial,sans-serif;font-size:' + (wide ? '7.5' : '9') + 'pt;color:#231f20;margin:0}' +
    '.top{border-bottom:3px solid ' + color + ';padding-bottom:8px;margin-bottom:12px}.top td{border:0;padding:0;vertical-align:middle}.logo{height:44px}' +
    '.shop{font-size:8pt;letter-spacing:3px;color:' + color + ';font-weight:bold}h1{font-size:16pt;margin:2px 0 0}.sub{color:#6b6661;font-size:8.5pt;margin-top:2px}' +
    'table.t{width:100%;border-collapse:collapse}.t th{background:' + color + ';color:#fff;text-align:left;padding:4px 5px;font-size:inherit}.t td{border-bottom:1px solid #e3ddd2;padding:3px 5px;vertical-align:top}' +
    '.t tr:nth-child(even) td{background:#f8f6f2}.t .n{text-align:right;white-space:nowrap}.t tr.tot td{font-weight:bold;border-top:2px solid #231f20;background:#fff}' +
    '.note{color:#6b6661;font-size:8pt;margin-top:8px}.foot{color:#9a948c;font-size:7.5pt;margin-top:14px}</style></head><body>' +
    '<table class="top" style="width:100%"><tr><td><div class="shop">' + e(shop.toUpperCase()) + '</div><h1>' + e(R.title) + '</h1><div class="sub">' + e([range, R.sub].filter(Boolean).join(' · ')) + '</div></td>' +
    (img ? '<td style="text-align:right"><img class="logo" src="' + img + '"></td>' : '') + '</tr></table>' +
    (R.rows.length
      ? '<table class="t"><thead><tr>' + td(R.cols, 'th') + '</tr></thead><tbody>' + R.rows.map((r) => '<tr>' + td(r, 'td') + '</tr>').join('') + (R.totals ? '<tr class="tot">' + td(R.totals, 'td') + '</tr>' : '') + '</tbody></table>'
      : '<p>Nothing in this range.</p>') +
    (R.notes || []).map((n) => '<div class="note">' + e(n) + '</div>').join('') +
    '<div class="foot">Made ' + e(made) + ' · ' + e(shop) + '</div></body></html>';
  const name = (R.title + (range ? ' ' + range : '')).replace(/[^\w\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const blob = Utilities.newBlob(html, 'text/html', name + '.html').getAs('application/pdf').setName(name + '.pdf');
  let url = '';
  try {
    url = DriveApp.getFolderById(shopFolder_(ss, '', 'Reports')).createFile(blob).getUrl();
  } catch (err) {} // no Drive folder yet: still hand the PDF back
  return { ok: true, name: name + '.pdf', url, data: Utilities.base64Encode(blob.getBytes()) };
}
