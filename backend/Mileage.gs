/**
 * The Shop – Mileage log for the company vehicle (server 5.76+). Part of Roastery & wholesale: the log lives on the
 * roastery's sheet (tab "Mileage log", columns in RO_TABS_) and the calls come through roastery_() with fn: 'roastery'.
 * The Richardson app shows the same log: it asks the roastery's server with the person's roastery sign-in.
 *
 * A trip is two odometer readings. One trip can be open at a time (one vehicle), readings never overlap, and miles
 * between one trip's end and the next one's start are shown as not logged. Managers and Leads only.
 */
const ML_FOR_ = ['Roastery', 'Shop', 'Personal'];
const ML_GAP_ = 'Not logged';
const mlNum_ = (v) => {
  const t = String(v == null ? '' : v).replace(/[,\s]/g, '');
  return /^\d{1,7}(\.\d+)?$/.test(t) ? Math.floor(Number(t)) : null;
};
const mlFmt_ = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
/** Every trip, lowest reading first: numbers as numbers, with the miles nobody logged just before it (gap). */
function mlTrips_(ss) {
  const xs = roRows_(ss, 'Mileage log')
    .map((x) => Object.assign(x, { from: mlNum_(x.from), to: mlNum_(x.to) }))
    .filter((x) => x.from != null)
    .sort((a, b) => a.from - b.from || (a.to == null) - (b.to == null) || a.to - b.to);
  let end = null;
  xs.forEach((x) => {
    x.miles = x.to == null ? 0 : Math.max(0, x.to - x.from);
    x.gap = end == null ? 0 : Math.max(0, x.from - end);
    end = Math.max(end || 0, x.to == null ? x.from : x.to);
  });
  return xs;
}
const mlLast_ = (xs) => xs.reduce((n, x) => Math.max(n, x.from, x.to || 0), 0);

function miles_(ss, me, call, a) {
  roLeads_(me);
  if (call === 'mlLoad') return mlLoad_(ss, me);
  if (call === 'mlRead') return mlRead_(ss, me, a);
  if (call === 'mlPhoto') {
    const f = roNeed_(ss, 'Mileage log', a.id, 'trip'),
      id = driveId_2(a.end ? f.o.p2 : f.o.p1);
    if (!id) throw new Error('There’s no photo for that reading');
    const b = mlFile_(ss, id).getBlob();
    return { ok: true, photo: 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()) };
  }
  const DO = { mlSave: () => mlSave_(ss, me, a), mlDel: () => mlDel_(ss, me, a) }[call];
  if (!DO) throw new Error('Unknown request');
  const lock = LOCK_();
  lock.waitLock(20000);
  try {
    DO();
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return mlLoad_(ss, me);
}

function mlLoad_(ss, me) {
  const today = roToday_(ss),
    xs = mlTrips_(ss),
    months = {},
    add = (m, k, n) => {
      if (!n) return;
      months[m] = months[m] || {};
      months[m][k] = (months[m][k] || 0) + n;
    };
  xs.forEach((x) => {
    add(x.day.slice(0, 7), ML_FOR_.indexOf(x.for) >= 0 ? x.for : 'Other', x.miles);
    add(x.day.slice(0, 7), ML_GAP_, x.gap);
  });
  return {
    ok: true,
    today,
    me: { name: me.name, role: me.role },
    odo: mlLast_(xs),
    months,
    trips: xs
      .filter((x) => x.to == null || x.day >= addDays_(today, -100))
      .map((x) => Object.assign({}, x, { p1: x.p1 ? 1 : 0, p2: x.p2 ? 1 : 0 })),
    drivers:
      me.role === 'Manager'
        ? rv_(ss, 'Users')
            .filter((r) => String(r[0]).trim() && truthy_(r[3]) && /^(Manager|Lead)$/.test(role_(r[1])))
            .map((r) => String(r[0]).trim())
        : [me.name],
  };
}

function mlSave_(ss, me, a) {
  const id = roId_(a.id),
    f = roFind_(ss, 'Mileage log', id),
    M = me.role === 'Manager',
    was = f ? mlNum_(f.o.to) : null,
    from = mlNum_(a.from),
    to = a.to === '' || a.to == null ? null : mlNum_(a.to),
    ending = f && was == null && to != null;
  if (from == null) throw new Error('Check the starting odometer reading');
  if (to == null && a.to) throw new Error('Check the ending odometer reading');
  if (to != null && to < from) throw new Error('The ending reading is lower than the start (' + mlFmt_(from) + ')');
  if (f && was != null && to == null) throw new Error('Add the ending reading');
  let o;
  if (f && !M && f.o.who !== me.name) {
    // either driver can end a trip the other one left open, and nothing else about it
    if (!ending || from !== mlNum_(f.o.from)) throw new Error('Ask a manager to change someone else’s trip');
    o = Object.assign({}, f.o);
  } else {
    if (ML_FOR_.indexOf(a.for) < 0) throw new Error('Pick who the trip was for');
    o = Object.assign(f ? Object.assign({}, f.o) : { id, who: me.name }, {
      from,
      for: a.for,
      note: roText_(a.note, 200),
    });
    if (M && a.who && a.who !== o.who) o.who = roName_(ss, a.who);
    if (a.day) o.day = roDay_(a.day);
    if (a.s) o.s = hhmm_(a.s);
    if (!o.day) o.day = roToday_(ss);
    if (o.day > roToday_(ss)) throw new Error('That date hasn’t happened yet');
  }
  if (a.e) o.e = hhmm_(a.e);
  if (a.p1) o.p1 = mlFile_(ss, a.p1).getUrl();
  if (a.p2) o.p2 = mlFile_(ss, a.p2).getUrl();
  mlTrips_(ss)
    .filter((x) => x.id !== id)
    .forEach((x) => {
      if (to == null) {
        if (x.to == null) throw new Error(first_(x.who) + ' has a trip open. End that one first');
        if (x.to > from) throw new Error('The last reading was higher. Check the number, or fix the trip that ended at ' + mlFmt_(x.to));
      } else if (Math.max(from, x.from) < Math.min(to, x.to == null ? Infinity : x.to))
        throw new Error('Those miles are already on ' + first_(x.who) + '’s trip from ' + mlFmt_(x.from) + (x.to == null ? '' : ' to ' + mlFmt_(x.to)));
    });
  Object.assign(o, { to: to == null ? '' : to, miles: to == null ? '' : to - from, at: new Date().toISOString(), by: me.name });
  roWrite_(ss, 'Mileage log', o, f && f.row);
}
function mlDel_(ss, me, a) {
  const f = roFind_(ss, 'Mileage log', a.id);
  if (!f) return;
  if (me.role !== 'Manager' && f.o.who !== me.name) throw new Error('Ask a manager to delete someone else’s trip');
  roDrop_(ss, 'Mileage log', (o) => o.id === f.o.id);
  roAudit_(ss, me, 'Deleted trip ' + f.o.day + ', ' + f.o.who + ', ' + f.o.from + ' to ' + (f.o.to || 'open'));
}

/* ---------- odometer photos: kept in the roastery's Drive, read with the same text recognition as receipts ---------- */
const mlFolder_ = (ss) => shopFolder_(ss, '', 'Odometer photos');
/** Only files from the Odometer photos folder, so nobody can open another Drive file through a trip. */
function mlFile_(ss, id) {
  const want = mlFolder_(ss);
  let f = null;
  try {
    f = DriveApp.getFileById(String(id));
    const it = f.getParents();
    let ok = false;
    while (it.hasNext()) if (it.next().getId() === want) ok = true;
    if (!ok) f = null;
  } catch (e) {
    f = null;
  }
  if (!f) throw new Error('That photo isn’t there any more. Take it again');
  return f;
}
function mlRead_(ss, me, a) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(a.photo || ''));
  if (!m) throw new Error('That photo couldn’t be opened. Try again');
  const name = 'Odometer ' + Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd HHmmss') + ' ' + me.name,
    file = DriveApp.getFolderById(mlFolder_(ss)).createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name + '.' + m[1].slice(6).replace('jpeg', 'jpg')));
  return { ok: true, photo: file.getId(), n: mlParse_(driveOcr_(file.getId()), mlLast_(mlTrips_(ss))) };
}
/**
 * The odometer among everything else on a dashboard (speed, range, trip meter, clock). With an earlier reading, only a
 * number up to 3,000 miles past it counts. Without one, the number on the ODO line, else the biggest. 0 = not sure.
 */
function mlParse_(text, last) {
  const all = [];
  String(text || '')
    .split(/\r?\n/)
    .forEach((l, i, ls) => {
      const odo = /\bodo/i.test(l) || (/\bodo(meter)?\W*$/i.test(ls[i - 1] || '') && !/trip/i.test(l)),
        t = /^\D*\d(\s\d){3,6}\D*$/.test(l) ? l.replace(/(\d)\s(?=\d)/g, '$1') : l; // 4 2 1 8 0
      (t.match(/\d[\d,]*(\.\d+)?/g) || []).forEach((x) => {
        if (!/^(\d{1,3}(,\d{3})+|\d{3,7})(\.\d)?$/.test(x)) return;
        all.push({ n: Math.floor(Number(x.replace(/,/g, ''))), odo });
      });
    });
  const ok = all.filter((x) => (last ? x.n >= last && x.n <= last + 3000 : x.n >= 1000 || x.odo)),
    o = ok.filter((x) => x.odo),
    ns = (o.length ? o : ok).map((x) => x.n);
  return !ns.length ? 0 : last ? Math.min.apply(null, ns) : Math.max.apply(null, ns);
}

/** The report behind Save to Google (roSaveDoc_): totals, then every trip, for a month or a year. */
function mlModel_(ss, a) {
  const tz = ss.getSpreadsheetTimeZone(),
    p = /^\d{4}(-\d{2})?$/.test(String(a.period || '')) ? String(a.period) : roToday_(ss).slice(0, 7),
    xs = mlTrips_(ss).filter((x) => x.day.slice(0, p.length) === p),
    sum = (k, v) => xs.filter((x) => x[k] === v).reduce((n, x) => n + x.miles, 0),
    uniq = (k) => xs.map((x) => x[k]).filter((v, i, l) => l.indexOf(v) === i).sort(),
    gap = xs.reduce((n, x) => n + x.gap, 0);
  return {
    title: 'Mileage, ' + (p.length === 4 ? p : Utilities.formatDate(atLocal_(p + '-01', '12:00', tz), tz, 'MMMM yyyy')),
    folder: 'Mileage reports',
    parts: [
      {
        h: 'Miles by use',
        cols: ['For', 'Miles'],
        t: ML_FOR_.map((k) => [k, sum('for', k)]).concat(gap ? [[ML_GAP_, gap]] : [], [['Total logged', xs.reduce((n, x) => n + x.miles, 0)]]),
      },
      { h: 'Miles by driver', cols: ['Driver', 'Miles'], t: uniq('who').map((k) => [k, sum('who', k)]) },
      {
        h: 'Trips',
        cols: ['Date', 'Driver', 'For', 'Details', 'Start', 'End', 'Miles'],
        t: xs.map((x) => [x.day, x.who, x.for, x.note, x.from, x.to == null ? 'Still open' : x.to, x.to == null ? '' : x.miles]),
      },
    ],
  };
}
