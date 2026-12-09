/**
 * The Shop – more SkyTab (Lighthouse) reports, beyond the daily sales and tip totals (Dec 2026).
 *
 * The inbox relay drops every Lighthouse CSV on the Sales import tab. Before the daily-sales import reads one, posImport_
 * looks at its column names; if it is one of these reports it goes to its own tab instead, and never touches the Sales tab
 * (an hourly report would otherwise look like a day with $0 net sales):
 *   Hourly Sales             → Sales by hour   (one row per date and hour)
 *   Sales Summary by Item    → Item sales      (one row per item, for the dates the report covers)
 *   Sales Summary by Revenue Class → Sales by class
 *   Discount Summary         → POS discounts
 *   Tax Detail               → Tax detail
 * SkyTab's cost columns (Total Cost, % of Total cost) are left out on purpose: SkyTab's item costs are wrong. Costs come from
 * the Menu COGS sheet (Shop setup › Menu COGS sheet) instead, matched to SkyTab items by name.
 * Columns are found by name, so extra or reordered columns still import. A report sent again for the same dates replaces
 * the earlier rows instead of adding to them. The dates come from the range printed at the top of the report
 * ("11/01/2026 3:00 AM - 12/01/2026 3:59 AM" is Nov 1–30: an end before 6 AM belongs to the day before); a report that
 * prints no dates is taken to cover the day before the email came.
 *
 * Reports.gs adds them up for any dates (Manager › Financial and Reports): when daily and monthly copies of the same report
 * overlap, the month is used and the daily copies inside it are skipped, so nothing is counted twice.
 */
const POS_TAB_ = {
  hourly: 'Sales by hour',
  items: 'Item sales',
  revclass: 'Sales by class',
  discounts: 'POS discounts',
  tax: 'Tax detail',
};
const POS_NAME_ = {
  hourly: 'Hourly Sales',
  items: 'Sales Summary by Item',
  revclass: 'Sales Summary by Revenue Class',
  discounts: 'Discount Summary',
  tax: 'Tax Detail',
};
function posRows_(text) {
  let rows;
  try {
    rows = Utilities.parseCsv(String(text));
  } catch (e) {
    rows = String(text)
      .split(/\r?\n/)
      .map((l) => l.split(','));
  }
  return rows.map((r) => r.map((c) => String(c == null ? '' : c).trim())).filter((r) => r.some(Boolean));
}
/** Which report this is, from a header row (names only, no amounts). */
function posKind_(row) {
  if (!row || row.some((c) => salesNum_(c) !== null && !/%/.test(c))) return '';
  const h = row.map(salesLabel_),
    has = (re) => h.some((c) => re.test(c));
  if (has(/^tax( name)?$/) && has(/^(taxed sales|taxable sales)$/)) return 'tax';
  if (has(/^(hour|time|hour of day)$/) && has(/^(net|gross) sales$/)) return 'hourly';
  if (has(/^(item|item name|menu item)$/) && has(/^(qty|quantity|count|sold)$/)) return 'items';
  if (has(/^revenue class$/) && has(/^net sales$/) && !has(/^(item|item name|menu item)$/)) return 'revclass';
  if (has(/^(discount|discount name)$/) && has(/^(qty|quantity|count|uses)$/) && !has(/^net sales$/)) return 'discounts';
  return '';
}
function posFind_(rows) {
  for (let i = 0; i < Math.min(rows.length, 25); i++) {
    const k = posKind_(rows[i]);
    if (k) return { kind: k, hi: i };
  }
  return null;
}
/** [from, to] the report covers. */
function posRange_(rows, fallback, tz) {
  const re = /(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}\/\d{2,4})(?:[ T]+(\d{1,2}):\d\d(?::\d\d)?\s*([AP]M)?)?/gi;
  for (const r of rows.slice(0, 12)) {
    const line = r.join(' ');
    if (posKind_(r)) break; // past the title lines
    const hits = [];
    let m;
    while ((m = re.exec(line))) hits.push(m);
    re.lastIndex = 0;
    if (!hits.length) continue;
    const from = salesDate_(hits[0][1], tz);
    let to = salesDate_(hits[hits.length - 1][1], tz);
    if (!from || !to) continue;
    const last = hits[hits.length - 1];
    if (hits.length > 1 && to > from && last[2] != null) {
      let h = Number(last[2]) % 12;
      if (/pm/i.test(last[3] || '')) h += 12;
      if (!last[3]) h = Number(last[2]);
      if (h < 6) to = addDays_(to, -1); // "… - 12/01 3:59 AM" ends the night of 11/30
    }
    return from <= to ? [from, to] : [to, from];
  }
  return [fallback, fallback];
}
const posTotalRow_ = (r) => r.slice(0, 2).some((c) => /^(grand\s*)?(sub)?totals?:?$|\btotals?:?$/i.test(String(c).trim()));
function posCol_(head, re) {
  return head.findIndex((c) => re.test(salesLabel_(c)));
}
/** "7:00:00 AM" / "7 AM" / "07:00" / "13" → 0–23, or -1. */
function posHour_(v) {
  if (v instanceof Date) return v.getHours();
  const m = String(v || '')
    .trim()
    .match(/^(\d{1,2})(?::\d\d)?(?::\d\d)?\s*([AP]M)?/i);
  if (!m) return -1;
  let h = Number(m[1]);
  if (m[2]) h = (h % 12) + (/pm/i.test(m[2]) ? 12 : 0);
  return h >= 0 && h < 24 ? h : -1;
}
/** Reads one report. Returns null when it isn't one of these, else { kind, from, to, rows (for its tab), what }. */
function posParse_(text, fallback, tz) {
  const rows = posRows_(text),
    f = posFind_(rows);
  if (!f) return null;
  const head = rows[f.hi],
    body = rows.slice(f.hi + 1),
    [from, to] = posRange_(rows, fallback, tz),
    n = (r, i) => (i < 0 ? '' : salesNum_(r[i]) === null ? '' : Math.round(salesNum_(r[i]) * 100) / 100),
    s = (r, i) => (i < 0 ? '' : String(r[i] || '').trim()),
    c = (re) => posCol_(head, re);
  const out = [];
  if (f.kind === 'hourly') {
    const iD = c(/^(business\s*)?date$/),
      iH = c(/^(hour|time|hour of day)$/),
      iG = c(/^gross sales$/),
      iN = c(/^net sales$/);
    let cur = from === to ? from : '';
    body.forEach((r) => {
      if (posTotalRow_(r)) return;
      const d = iD >= 0 ? salesDate_(r[iD], tz) : '';
      if (d) cur = d;
      const h = posHour_(r[iH]);
      if (h < 0 || !cur || (n(r, iG) === '' && n(r, iN) === '')) return;
      out.push([cur, h, n(r, iG), n(r, iN)]);
    });
    const net = out.reduce((a, r) => a + (Number(r[3]) || 0), 0),
      days = [...new Set(out.map((r) => r[0]))];
    return { kind: f.kind, from, to, rows: out, days, what: out.length + ' hours over ' + days.length + ' day' + (days.length === 1 ? '' : 's') + ' (net $' + net.toFixed(2) + ')' };
  }
  if (f.kind === 'items') {
    const iI = c(/^(item|item name|menu item)$/),
      iR = c(/^revenue class$/),
      iDp = c(/^(department|category)$/),
      iQ = c(/^(qty|quantity|count|sold)$/),
      iG = c(/^gross sales$/),
      iX = c(/^discounts?$/),
      iN = c(/^net sales$/);
    body.forEach((r) => {
      if (posTotalRow_(r) || !s(r, iI)) return;
      out.push([from, to, s(r, iI), s(r, iR), s(r, iDp), n(r, iQ), n(r, iG), n(r, iX), n(r, iN)]);
    });
    const net = out.reduce((a, r) => a + (Number(r[8]) || 0), 0);
    return { kind: f.kind, from, to, rows: out, what: out.length + ' items (net $' + net.toFixed(2) + ')' };
  }
  if (f.kind === 'revclass') {
    const iR = c(/^revenue class$/),
      iG = c(/^gross sales$/),
      iX = c(/^discounts?$/),
      iN = c(/^net sales$/);
    body.forEach((r) => {
      if (posTotalRow_(r) || !s(r, iR)) return;
      out.push([from, to, s(r, iR), n(r, iG), n(r, iX), n(r, iN)]);
    });
    const net = out.reduce((a, r) => a + (Number(r[5]) || 0), 0);
    return { kind: f.kind, from, to, rows: out, what: out.length + ' revenue classes (net $' + net.toFixed(2) + ')' };
  }
  if (f.kind === 'discounts') {
    const iD = c(/^(discount|discount name)$/),
      iT = c(/^type$/),
      iV = c(/^(value|amount|rate)$/),
      iQ = c(/^(qty|quantity|count|uses)$/),
      iTot = c(/^(total|total discount|discount total|amount off)$/);
    body.forEach((r) => {
      if (posTotalRow_(r) || !s(r, iD)) return;
      out.push([from, to, s(r, iD), s(r, iT), s(r, iV), n(r, iQ), n(r, iTot)]);
    });
    const t = out.reduce((a, r) => a + (Number(r[6]) || 0), 0);
    return { kind: f.kind, from, to, rows: out, what: out.length + ' discounts ($' + t.toFixed(2) + ')' };
  }
  // tax
  const iT = c(/^tax( name)?$/),
    iV = c(/^(value|rate)$/),
    iS = c(/^(taxed sales|taxable sales)$/),
    iC = c(/^(collected taxes|collected|tax collected)$/),
    iU = c(/^(untaxed sales|non-?taxable sales)$/),
    iE = c(/^(exempt taxes|exempt)$/);
  body.forEach((r) => {
    if (posTotalRow_(r) || !s(r, iT)) return;
    out.push([from, to, s(r, iT), s(r, iV), n(r, iS), n(r, iC), n(r, iU), n(r, iE)]);
  });
  return { kind: f.kind, from, to, rows: out, what: out.map((r) => r[2] + ' taxed $' + Number(r[4] || 0).toFixed(2) + ', untaxed $' + Number(r[6] || 0).toFixed(2)).join('; ') || 'no tax rows' };
}
/** Writes a parsed report to its tab, replacing rows for the same dates. Returns the import-log line. */
function posWrite_(ss, P, label) {
  const name = POS_TAB_[P.kind];
  buildTab_(ss, name);
  const sh = ss.getSheetByName(name),
    tz = ss.getSpreadsheetTimeZone(),
    now = new Date();
  if (!P.rows.length) return POS_NAME_[P.kind] + ': nothing to import';
  // which existing rows this report replaces: the same date range (hourly: the same dates)
  const old = vals_(sh),
    hit = [];
  if (P.kind === 'hourly') {
    const dd = {};
    P.days.forEach((d) => (dd[d] = 1));
    old.forEach((r, i) => dd[ymd_(r[0], tz)] && hit.push(i));
  } else old.forEach((r, i) => ymd_(r[0], tz) === P.from && ymd_(r[1], tz) === P.to && hit.push(i));
  // delete from the bottom, in runs (a re-sent report's rows sit together)
  for (let k = hit.length - 1; k >= 0; ) {
    let j = k;
    while (j > 0 && hit[j - 1] === hit[j] - 1) j--;
    sh.deleteRows(hit[j] + 2, k - j + 1);
    k = j - 1;
  }
  const rows = P.rows.map((r) => r.concat([label, now])),
    start = sh.getLastRow() + 1,
    dateCols = P.kind === 'hourly' ? 1 : 2;
  sh.getRange(start, 1, rows.length, dateCols).setNumberFormat('@');
  sh.getRange(start, 1, rows.length, rows[0].length).setValues(rows);
  dirty_(name);
  return (
    POS_NAME_[P.kind] +
    ' for ' +
    (P.from === P.to ? P.from : P.from + ' to ' + P.to) +
    ' → ' +
    name +
    ': ' +
    P.what +
    (hit.length ? ' (replaced the earlier copy)' : '')
  );
}
/** Called by importSales_ for every report before the daily-sales import: '' = not one of these, carry on. */
function posImport_(ss, text, fallback, tz, label) {
  const P = posParse_(text, fallback, tz);
  return P ? posWrite_(ss, P, label) : '';
}
/** The daily "Sales Report" Lighthouse sends is a Sales Summary by Item for one day; its Totals line is that day's net,
    gross and discounts. So a one-day item report also fills the day's Sales row (as it did before item reports got their
    own tab). Week or month item reports don't – they'd put a whole period's sales on one day. Returns {} when it isn't one. */
function posDaySales_(text, fallback, tz) {
  const rows = posRows_(text),
    f = posFind_(rows);
  if (!f || f.kind !== 'items') return {};
  const [from, to] = posRange_(rows, fallback, tz);
  if (from !== to) return {};
  try {
    const days = parseSalesCsv_(String(text), from, tz),
      keys = Object.keys(days);
    return keys.length === 1 && keys[0] === from ? days : {};
  } catch (e) {
    return {};
  }
}

/* ---------- adding them up for any dates (Reports.gs) ---------- */
/** The rows of a From/To tab that fall inside from–to, using each day once: the longest reports (a month, a week) go
    first, and shorter ones (daily) fill in only days no longer report covers – so nothing is counted twice. */
function posPick_(ss, tz, tab, from, to) {
  const sh = ss.getSheetByName(tab);
  if (!sh) return { rows: [], periods: [] };
  const all = vals_(sh).map((r) => [ymd_(r[0], tz), ymd_(r[1], tz)].concat(r.slice(2)));
  const per = {};
  all.forEach((r) => {
    if (!r[0] || !r[1] || r[0] < from || r[1] > to) return;
    (per[r[0] + '|' + r[1]] = per[r[0] + '|' + r[1]] || []).push(r);
  });
  const len = (k) => (Date.parse(k.split('|')[1]) - Date.parse(k.split('|')[0])) / 864e5;
  const keys = Object.keys(per).sort((a, b) => len(b) - len(a) || (a < b ? -1 : 1)),
    got = {},
    use = [];
  keys.forEach((k) => {
    const [a, b] = k.split('|');
    for (let d = a; d <= b; d = addDays_(d, 1)) if (got[d]) return;
    for (let d = a; d <= b; d = addDays_(d, 1)) got[d] = 1;
    use.push(k);
  });
  return { rows: [].concat(...use.map((k) => per[k])), periods: use.sort().map((k) => k.split('|')) };
}
const posCover_ = (periods) =>
  periods.length
    ? 'From SkyTab reports covering ' + periods.reduce((a, p) => a + (Date.parse(p[1]) - Date.parse(p[0])) / 864e5 + 1, 0) + ' days (' +
      periods
        .slice(0, 4)
        .map((p) => (p[0] === p[1] ? p[0] : p[0] + ' to ' + p[1]))
        .join(', ') +
      (periods.length > 4 ? ', …' : '') +
      ')'
    : 'No SkyTab report for these dates yet. Lighthouse report emails to the shop inbox land here.';
function repPosHours_(ss, tz, from, to) {
  const sh = ss.getSheetByName(POS_TAB_.hourly),
    H = {},
    days = {};
  if (sh)
    vals_(sh).forEach((r) => {
      const d = ymd_(r[0], tz),
        h = Number(r[1]);
      if (!d || d < from || d > to || !(h >= 0 && h < 24)) return;
      const x = (H[h] = H[h] || { g: 0, n: 0, open: {} });
      x.g += Number(r[2]) || 0;
      x.n += Number(r[3]) || 0;
      if (Number(r[3]) > 0) x.open[d] = 1;
      days[d] = 1;
    });
  const nd = Object.keys(days).length,
    hh = (h) => (h % 12 || 12) + (h < 12 ? ' AM' : ' PM');
  const rows = Object.keys(H)
    .map(Number)
    .sort((a, b) => a - b)
    .filter((h) => H[h].n || H[h].g)
    .map((h) => [hh(h), h, r2r_(H[h].g), r2r_(H[h].n), r2r_(nd ? H[h].n / nd : 0), Object.keys(H[h].open).length]);
  return {
    sub: nd ? 'Net sales by hour of the day over ' + nd + ' day' + (nd > 1 ? 's' : '') + ' of SkyTab hourly reports' : posCover_([]),
    cols: ['Hour', 'Hour (0–23)', 'Gross sales', 'Net sales', 'Average net per day', 'Days with sales'],
    rows,
    num: [2, 3, 4, 5],
    days: nd,
  };
}
/** Card fees aren't menu items: SkyTab rings the Dual Pricing card surcharge as an item (department "Surcharges",
    revenue class "Non-Sales Revenue"), and the "Credit Card Fee Adjustment" discount trims it from 3% to 2% (Shift4's
    lowest surcharge is 3%). Neither has a cost, so they stay out of item sales, COGS and guest discounts. */
const posFeeItem_ = (name, dep) => /surcharge/i.test(String(dep || '')) || /^dual pricing$/i.test(String(name || '').trim());
const posFeeDisc_ = (name) => /fee adjust/i.test(String(name || ''));
function repPosItems_(ss, tz, from, to) {
  const P = posPick_(ss, tz, POS_TAB_.items, from, to),
    I = {},
    fee = { n: 0, q: 0 };
  P.rows.forEach((r) => {
    const k = String(r[2]);
    if (posFeeItem_(k, r[4])) {
      fee.n += Number(r[8]) || 0;
      fee.q += Number(r[5]) || 0;
      return;
    }
    const x = (I[k] = I[k] || { cls: r[3], dep: r[4], q: 0, g: 0, d: 0, n: 0 });
    x.q += Number(r[5]) || 0;
    x.g += Number(r[6]) || 0;
    x.d += Number(r[7]) || 0;
    x.n += Number(r[8]) || 0;
  });
  const tot = Object.keys(I).reduce((a, k) => a + I[k].n, 0),
    C = posCogs_(ss),
    cost = (k) => C.find(k);
  let mNet = 0,
    mCost = 0,
    miss = 0;
  const rows = Object.keys(I)
    .sort((a, b) => I[b].n - I[a].n)
    .map((k) => {
      const each = cost(k),
        all = each == null ? '' : r2r_(each * I[k].q);
      if (each == null) miss += I[k].n > 0 ? 1 : 0;
      else (mNet += I[k].n), (mCost += each * I[k].q);
      return [k, I[k].cls, I[k].dep, r2r_(I[k].q), r2r_(I[k].g), r2r_(I[k].d), r2r_(I[k].n), tot ? r2r_((I[k].n / tot) * 100) : 0, each == null ? '' : r2r_(each), all, all !== '' && I[k].n > 0 ? r2r_((all / I[k].n) * 100) : ''];
    });
  const notes = [C.err ? 'No costs: ' + C.err : 'Costs are from the Menu COGS sheet (cost per item × qty sold), matched by item name – where SkyTab has one item for hot and iced, the hot recipe’s cost is used. SkyTab’s own costs are not used.'];
  if (!C.err && miss) notes.push(miss + ' item' + (miss > 1 ? 's' : '') + ' sold aren’t on the Menu COGS sheet under the same name, so they have no cost.');
  if (fee.n) notes.push('Dual Pricing (the card surcharge passed on to guests, $' + fee.n.toFixed(2) + ' on ' + Math.round(fee.q) + ' card payments) is left out: it isn’t a menu item and has no cost.');
  const totals = posSum_(rows, ['Total', '', ''], [3, 4, 5, 6], 100);
  if (totals) totals.push('', r2r_(mCost), mNet ? r2r_((mCost / mNet) * 100) : '');
  return {
    sub: posCover_(P.periods),
    cols: ['Item', 'Revenue class', 'Department', 'Qty', 'Gross sales', 'Discounts', 'Net sales', '% of net', 'Cost each (COGS sheet)', 'Cost of items sold', 'Cost % of net'],
    rows,
    num: [3, 4, 5, 6, 7, 8, 9, 10],
    totals,
    notes,
    cogs: { cost: r2r_(mCost), net: r2r_(mNet), missing: miss, err: C.err || '' },
    fee: { surcharge: r2r_(fee.n), uses: Math.round(fee.q) },
    periods: P.periods,
  };
}
function repPosClass_(ss, tz, from, to) {
  const P = posPick_(ss, tz, POS_TAB_.revclass, from, to),
    C = {};
  P.rows.forEach((r) => {
    const x = (C[r[2]] = C[r[2]] || { g: 0, d: 0, n: 0 });
    x.g += Number(r[3]) || 0;
    x.d += Number(r[4]) || 0;
    x.n += Number(r[5]) || 0;
  });
  const tot = Object.keys(C).reduce((a, k) => a + C[k].n, 0);
  const rows = Object.keys(C)
    .sort((a, b) => C[b].n - C[a].n)
    .map((k) => [k, r2r_(C[k].g), r2r_(C[k].d), r2r_(C[k].n), tot ? r2r_((C[k].n / tot) * 100) : 0]);
  return { sub: posCover_(P.periods), cols: ['Revenue class', 'Gross sales', 'Discounts', 'Net sales', '% of net'], rows, num: [1, 2, 3, 4], totals: posSum_(rows, ['Total'], [1, 2, 3], 100), periods: P.periods };
}
function repPosDisc_(ss, tz, from, to) {
  const P = posPick_(ss, tz, POS_TAB_.discounts, from, to),
    D = {};
  P.rows.forEach((r) => {
    const x = (D[r[2]] = D[r[2]] || { t: r[3], v: r[4], q: 0, a: 0 });
    x.q += Number(r[5]) || 0;
    x.a += Number(r[6]) || 0;
  });
  const rows = Object.keys(D)
    .sort((a, b) => D[b].a - D[a].a)
    .map((k) => [k, D[k].t, D[k].v, r2r_(D[k].q), r2r_(D[k].a)]);
  const fk = Object.keys(D).filter(posFeeDisc_),
    feeAdj = fk.reduce((a, k) => a + D[k].a, 0),
    notes = fk.length ? [fk.join(', ') + ' ($' + feeAdj.toFixed(2) + ') isn’t a guest discount: it lowers the Dual Pricing card surcharge from 3% (the lowest Shift4 allows) to 2%.'] : [];
  return { sub: posCover_(P.periods), cols: ['Discount', 'Type', 'Value', 'Uses', 'Total'], rows, num: [3, 4], totals: posSum_(rows, ['Total', '', ''], [3, 4]), notes, feeAdj: r2r_(feeAdj), periods: P.periods };
}
function repPosTax_(ss, tz, from, to) {
  const P = posPick_(ss, tz, POS_TAB_.tax, from, to);
  const rows = P.rows
    .slice()
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map((r) => [r[0], r[1], r[2], r[3], r[4] === '' ? '' : r2r_(r[4]), r[5] === '' ? '' : r2r_(r[5]), r[6] === '' ? '' : r2r_(r[6]), r[7] === '' ? '' : r2r_(r[7])]);
  return { sub: posCover_(P.periods), cols: ['From', 'To', 'Tax', 'Rate', 'Taxed sales', 'Collected', 'Untaxed sales', 'Exempt'], rows, num: [4, 5, 6, 7], totals: posSum_(rows, ['Total', '', '', ''], [4, 5, 6, 7]), periods: P.periods };
}
/** A totals row: the lead cells, then the sum of each listed column (and a % column at the end, if given). */
function posSum_(rows, lead, cols, pct) {
  if (!rows.length) return null;
  const t = lead.concat(cols.map((i) => r2r_(rows.reduce((a, r) => a + (Number(r[i]) || 0), 0))));
  return pct == null ? t : t.concat(pct);
}
/** Menu COGS sheet costs, matched to SkyTab item names. The COGS sheet names carry the size and temperature
    ("Latte (12oz)", "Blood Orange Vanilla Latte (Hot, 12oz)") and SkyTab's don't ("Latte", "Blood Orange Vanilla"), so a
    SkyTab item matches, in order: the exact name; the name without the bracket part (the hot / first-listed size wins);
    the one COGS drink whose name starts with it. Returns { find(name) → cost per item or null } or { err }. */
const posKey_ = (name) =>
  String(name || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '');
const posBase_ = (name) => posKey_(String(name || '').replace(/\(.*?\)/g, ''));
/** Looser still: also drops a leading Hot / Iced / Original / Traditional / Classic / House and a trailing "Coffee", so
    SkyTab's "Chai", "Drip", "Lemonade" find the sheet's "Hot Chai", "Drip Coffee", "Original Lemonade". */
const posLoose_ = (name) =>
  posKey_(
    String(name || '')
      .replace(/\(.*?\)/g, ' ')
      .replace(/^\s*((hot|iced|original|traditional|classic|house)\s+)+/i, '')
      .replace(/\s+coffee\s*$/i, '')
  );
function posCogs_(ss) {
  let O;
  try {
    O = cogsOverview_(ss);
  } catch (e) {
    return { err: String(e.message || e), find: () => null };
  }
  const full = {},
    base = {},
    loose = {};
  O.categories.forEach((c) =>
    c.items.forEach((it) => {
      if (it.cost == null) return;
      const k = posKey_(it.name),
        b = posBase_(it.name),
        hot = /\bhot\b/i.test(it.name);
      if (!(k in full)) full[k] = it.cost;
      if (!(b in base) || (hot && !base[b].hot)) base[b] = { cost: it.cost, hot };
      const l = posLoose_(it.name);
      if (l && (!(l in loose) || (hot && !loose[l].hot))) loose[l] = { cost: it.cost, hot };
    })
  );
  const bases = Object.keys(base);
  const find = (name) => {
    const k = posKey_(name),
      b = posBase_(name);
    if (!k) return null;
    if (k in full) return full[k];
    if (b in base) return base[b].cost;
    const l = posLoose_(name);
    if (l && l in loose) return loose[l].cost;
    const starts = bases.filter((x) => x.indexOf(b) === 0);
    return starts.length === 1 ? base[starts[0]].cost : null;
  };
  return { find };
}
