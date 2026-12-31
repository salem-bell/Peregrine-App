/**
 * Barista titles (5.74+): Trainee, Junior Barista (Level I), Barista (II), then the ones awarded here: Senior Barista (III),
 * Mentor Barista (IV), Coffee Specialist (V), and Coffee Master (a Lead who is a Coffee Specialist). was = the title before 5.74.
 * A manager awards them; the app works out what it can (time, test scores, monthly evaluations, write-ups) and the manager
 * confirms the rest. Awards live on the Level awards tab. Leads get the raises too, up to lvMax_(). Anyone
 * already above the scale gets the title only. Nobody's wage is ever lowered here.
 * Script property LEVELS: { on, base }. on = the team can see the path; base = starting hourly wage.
 */
const LV_ = [
  { code: 'SU', name: 'Senior Barista', was: 'Superior', sub: 'Level III', raise: 0.25, months: 3, evals: [3, 3], manual: [['taste', 'Identified 3 of 4 of our coffees blind']] },
  { code: 'GE', name: 'Mentor Barista', was: 'Genius', sub: 'Level IV', raise: 0.5, months: 6, evals: [5, 6], clean: 6, manual: [['coach', 'Coached a newer barista to Level II']] },
  { code: 'SP', name: 'Coffee Specialist', was: 'Specialist', sub: 'Level V', raise: 0.75, months: 0, evals: null, manual: [['art', 'Passed the latte art test at 90%'], ['teach', 'Passed the tasting and teaching test at 90%']] },
];
/** A level title as it is now, whichever title it was saved under. */
const lvTitle_ = (n) => (LV_.find((L) => L.was === n) || { name: n }).name;
const LV_L2_RAISE_ = 0.5,
  LV_LEAD_RAISE_ = 1.5,
  LV_CK_ = 90, // Coffee Knowledge score for Senior Barista, percent
  LV_CLEAN_DAYS_ = 90; // days without a write-up, unless the level sets its own months (clean)
const lvCleanText_ = (L) => 'No write-ups in the last ' + (L.clean ? L.clean + ' months' : LV_CLEAN_DAYS_ + ' days');
function lvCfg_() {
  let c = {};
  try {
    c = JSON.parse(PROPS_().getProperty('LEVELS') || '{}');
  } catch (e) {}
  // the starting wage and the Lead maximum come from Levels › Setup, or from rows on the Settings tab until they're saved there
  const row = (n) => Number(String(setting_(SpreadsheetApp.getActive(), n)).replace(/[$,\s]/g, '')) || 0;
  return { on: !!c.on, base: Number(c.base) || row('Starting wage ($/hr)'), max: Number(c.max) || row('Lead maximum ($/hr)') };
}
/** name → index of the highest level awarded (0 Senior Barista, 1 Mentor Barista, 2 Coffee Specialist). */
function lvAwards_(ss, live) {
  const out = {};
  if (!ss.getSheetByName('Level awards')) return out;
  (live ? vals_(ss.getSheetByName('Level awards')) : rv_(ss, 'Level awards')).forEach((r) => {
    const n = String(r[1]).trim(),
      i = LV_.findIndex((x) => x.name === lvTitle_(String(r[2]).trim()));
    if (n && i >= 0 && !(out[n] >= i)) out[n] = i;
  });
  return out;
}
/** Puts awards into the name badges: Staff show the level; a Lead keeps Lead and shows the level beside it; Lead + Coffee Specialist = Coffee Master. */
function lvBadge_(lv, role, a) {
  if (a === undefined) return lv;
  const L = LV_[a];
  if (role === 'Staff') return { code: L.code, label: L.name + ' (' + L.sub + ')' };
  if (role === 'Lead') return a === 2 ? { code: 'MA', label: 'Coffee Master (Lead and Level V)' } : { code: 'LD', label: 'Lead', also: L.name };
  return lv;
}
function lvTestName_(ss, re) {
  const r = rv_(ss, 'Tests').find((x) => String(x[0]).trim() && re.test(String(x[1])));
  return r ? String(r[0]).trim() : '';
}
const lvAddMonths_ = (d, n) => {
  const x = new Date(d.getTime());
  x.setMonth(x.getMonth() + n);
  return x;
};
/** Everyone's place on the path. only: just this name. */
function lvState_(ss, only) {
  const levels = trLevels_(ss),
    aw = lvAwards_(ss),
    ck = lvTestName_(ss, /[?&]level=coffee\b/),
    t5 = lvTestName_(ss, /[?&]level=4\b/),
    since = {};
  let T = null;
  try {
    T = testTeam_(ss);
  } catch (e) {}
  trRows_(ss, 'Proficiency').forEach((r) => {
    const n = String(r[0]).trim();
    if (n && r[2] instanceof Date && !since[n]) since[n] = r[2];
  });
  const steps = prSteps_(ss),
    R = evResults_(ss),
    hr = trRows_(ss, 'HR log').filter((r) => /^corrective action/i.test(String(r[2])) && r[1] instanceof Date);
  return evPeople_(ss)
    .filter((p) => p.role !== 'Manager' && (!only || p.name === only))
    .map((p) => {
      const lv = levels[p.name] || { code: 'T', label: 'Trainee' },
        have = aw[p.name] === undefined ? -1 : aw[p.name],
        next = LV_[have + 1] || null,
        l2 = since[p.name] || null,
        out = { name: p.name, role: p.role, level: lv, have, next: next ? { i: have + 1, name: next.name, sub: next.sub, raise: next.raise } : null, checks: [], manual: [] };
      const add = (label, ok, now, test) => out.checks.push({ label, ok: !!ok, now: now || '', test: !!test });
      if (p.role === 'Staff' && have < 0 && /^(T|L1|L2P)$/.test(lv.code)) {
        // Level I and II come from the tests and the on-shift sign-off, not from an award (i below 0)
        const me = T && T.people.find((x) => x.name === p.name),
          res = (t) => (me && t && me.r[t]) || {},
          say = (t) => (res(t).best ? 'best ' + res(t).best + '%' : '');
        if (lv.code === 'T') {
          out.next = { i: -2, name: 'Junior Barista', sub: 'Level I', raise: 0 };
          add('Pass the Level I test', false, 'Within the first 4 shifts');
        } else {
          const t2 = lvTestName_(ss, /[?&]level=2\b/);
          out.next = { i: -1, name: 'Barista', sub: 'Level II', raise: LV_L2_RAISE_ };
          add('Level I', true);
          add('Pass the Level II test', res(t2).s === 'pass', say(t2), true);
          add('Pass the Coffee Knowledge test', res(ck).s === 'pass', say(ck), true);
          add('A Lead or manager signs off proficiency on shift', false, lv.code === 'L2P' ? 'Ready for sign-off' : 'After both tests');
        }
        return Object.assign(out, { basic: true, ack: lv.code === 'L2P', status: lv.code === 'L2P' ? 'confirm' : 'later', when: '', block: [], recent: [], size: 0 });
      }
      if (!next) return out;
      if (p.role === 'Staff') add('Level II', !/^(T|L1|L2P)$/.test(lv.code), l2 ? 'since ' + trDay_(ss, l2) : '');
      if (next.months) {
        const at = l2 && lvAddMonths_(l2, next.months);
        add('At least ' + next.months + ' months since Level II', at && at <= new Date(), l2 ? (at <= new Date() ? '' : 'on ' + Utilities.formatDate(at, ss.getSpreadsheetTimeZone(), 'MMM d, yyyy')) : 'No Level II date on file');
      }
      const tp = T && T.people.find((x) => x.name === p.name),
        pct = (t) => (tp && t && tp.r[t] && tp.r[t].s === 'pass' ? tp.r[t].best || 0 : 0);
      if (next.code === 'SU') add(LV_CK_ + '% or higher on Coffee Knowledge', pct(ck) >= LV_CK_, pct(ck) ? 'best ' + pct(ck) + '%' : '', true);
      if (next.evals) {
        const last = R.filter((r) => r.who === p.name).sort((a, b) => (a.month < b.month ? 1 : -1)).slice(0, next.evals[1]),
          n = last.filter((r) => r.std).length,
          cr = last.filter((r) => r.std && !r.n).length;
        add(next.evals[0] === next.evals[1] ? 'Last ' + next.evals[1] + ' monthly evaluations at standard' : next.evals[0] + ' of the last ' + next.evals[1] + ' monthly evaluations at standard', n >= next.evals[0], n + ' so far' + (cr ? ' (' + cr + ' credited)' : ''));
      }
      if (next.code === 'SP') add('Passed the coffee knowledge test at 90%', !!(tp && t5 && tp.r[t5] && tp.r[t5].s === 'pass'), '', true);
      const clean = next.clean ? lvAddMonths_(new Date(), -next.clean) : new Date(Date.now() - LV_CLEAN_DAYS_ * 864e5);
      add(lvCleanText_(next), !hr.some((r) => String(r[3]).trim() === p.name && r[1] > clean));
      out.manual = next.manual.map((m) => ({ id: m[0], label: m[1] }));
      const wu = hr.filter((r) => String(r[3]).trim() === p.name && r[1] > clean).map((r) => r[1]).sort((a, b) => a - b).pop() || null;
      return prAdd_(ss, out, next, { l2, results: R.filter((r) => r.who === p.name), lastWriteUp: wu, steps, levels });
    });
}
/** The most a Lead can be raised to: the maximum on file, or every level plus the Lead raise. 0 when there's no starting wage either. */
function lvMax_() {
  const c = lvCfg_(),
    b = c.base;
  if (c.max) return c.max;
  return b ? Math.round((b + LV_L2_RAISE_ + LV_.reduce((a, L) => a + L.raise, 0) + LV_LEAD_RAISE_) * 100) / 100 : 0;
}
/** The ladder as everyone reads it. With a starting wage on file, each level also says what its raise adds up to. */
function lvLadder_(base) {
  const money = (n) => '+$' + n.toFixed(2) + '/hr';
  let sum = base || 0;
  const l2 = sum + LV_L2_RAISE_,
    top = l2 + LV_.reduce((a, L) => a + L.raise, 0),
    lead = LV_LEAD_RAISE_;
  return lvRungs_(money).map((x) => {
    if (!base) return x;
    if (x.name === 'Lead') x.pay = x.raise + ' ($' + (l2 + lead).toFixed(2) + ' total from Level II, up to $' + (top + lead).toFixed(2) + ' from Coffee Specialist)';
    else if (x.sub === 'Level I') x.pay = 'Starting wage: $' + base.toFixed(2) + '/hr';
    else if (/^\+/.test(x.raise)) {
      sum += Number(x.raise.replace(/[^\d.]/g, ''));
      x.pay = x.raise + ' ($' + sum.toFixed(2) + ' total)';
    }
    return x;
  });
}
function lvRungs_(money) {
  return [
    { name: 'Junior Barista', sub: 'Level I', raise: '', needs: ['Pass the Level I test, within your first 4 shifts'] },
    { name: 'Barista', sub: 'Level II', raise: money(LV_L2_RAISE_), needs: ['Pass the Level II and Coffee Knowledge tests', 'A Lead or manager signs off your proficiency on shift'] },
  ].concat(
    LV_.map((L, i) => ({
      name: L.name,
      sub: L.sub,
      raise: money(L.raise),
      needs: [i ? LV_[i - 1].name : '', L.months ? 'At least ' + L.months + ' months since Level II' : '', L.code === 'SU' ? LV_CK_ + '% or higher on Coffee Knowledge' : '', L.evals ? (L.evals[0] === L.evals[1] ? 'Your last ' + L.evals[1] + ' monthly evaluations at standard' : L.evals[0] + ' of your last ' + L.evals[1] + ' monthly evaluations at standard') : '', L.code === 'SP' ? 'Pass the coffee knowledge test at 90%' : '']
        .concat(L.manual.map((m) => m[1].replace(/^Identified/, 'Identify').replace(/^Coached/, 'Coach').replace(/^Passed/, 'Pass')), lvCleanText_(L))
        .filter(Boolean),
    })),
    [
      { name: 'Coffee Master', sub: 'Lead and Level V', raise: 'Title only', needs: ['Be a Lead and a Coffee Specialist'] },
      { name: 'Lead', sub: 'A role, by invitation', raise: money(LV_LEAD_RAISE_), needs: ['Invited by the manager', 'Pass the Lead assessment and an observed shift', 'Levels and raises you already have carry over. Levels you earn as a Lead add their raise too, up to ' + (lvMax_() ? '$' + lvMax_().toFixed(2) + '/hr' : 'the top of the scale')] },
    ]
  );
}
function lvPath_(ss, me) {
  const cfg = lvCfg_(),
    mgr = me.role === 'Manager';
  if (!cfg.on && !mgr) return { ok: true, on: false };
  const out = { ok: true, on: cfg.on, ladder: lvLadder_(cfg.base), standard: '“At standard” means a monthly evaluation of 4.00 or higher, with no item averaging under 3, from at least two evaluators. Leads are evaluated by managers, so one is enough.' };
  if (!mgr) {
    const p = lvState_(ss, me.name)[0] || null;
    // their own place only: no answer keys, dates we can't promise, or setup notes
    out.me = p && { name: p.name, role: p.role, level: p.level, have: p.have, next: p.next, checks: p.checks, manual: p.manual.map((m) => ({ id: m.id, label: m.label, done: !!m.done, date: m.planned ? m.date : '', trainee: m.trainee || '' })) };
    return out;
  }
  const users = rv_(ss, 'Users');
  out.base = cfg.base;
  out.max = lvMax_();
  out.l2 = LV_L2_RAISE_;
  out.raises = LV_.map((x) => x.raise);
  out.today = prDay_(ss, new Date());
  out.started = !!evCfg_().start;
  out.team = lvState_(ss).map((p) => {
    const u = users.find((r) => String(r[0]).trim() === p.name);
    return Object.assign(p, { wage: u ? Number(u[10]) || 0 : 0 });
  });
  out.todo = out.started ? prTodo_(out.team) : [];
  return out;
}
function lvAward_(ss, me, a) {
  const who = trPerson_(ss, a.who);
  if (!who || who.role === 'Manager') throw new Error('Pick a barista or Lead');
  const p = lvState_(ss, who.name)[0];
  if (!p || !p.next || p.next.i < 0 || p.next.i !== Number(a.level)) throw new Error('Their level changed. Reload and try again.');
  const L = LV_[p.next.i],
    ticked = (a.manual || []).map(String).concat(p.manual.filter((m) => m.done).map((m) => m.id)),
    missing = p.checks.filter((c) => !c.ok).map((c) => c.label).concat(p.manual.filter((m) => ticked.indexOf(m.id) < 0).map((m) => m.label)),
    note = clean_(a.note, 500);
  if (missing.length && !note) throw new Error('Not everything is met. Say why in the note, or wait: ' + missing.join('; '));
  let raise = a.raise === '1' || a.raise === true;
  const max = who.role === 'Lead' ? lvMax_() : 0; // a Lead's raises stop at the top of the scale
  const title = clean_(a.title, 150),
    body = clean_(a.message, 3000),
    news = a.announce === '1' || a.announce === true;
  if (news && !title) throw new Error('Give the announcement a title');
  const lock = LOCK_();
  lock.waitLock(15000);
  let wage = '';
  try {
    const have = lvAwards_(ss, true)[who.name];
    if ((have === undefined ? -1 : have) !== p.next.i - 1) throw new Error('Someone just awarded this. Reload and check.');
    const sh = ss.getSheetByName('Users'),
      rows = vals_(sh),
      i = rows.findIndex((r) => String(r[6]) === who.id),
      was = i >= 0 ? Number(rows[i][10]) || 0 : 0;
    if (raise) {
      if (!was) throw new Error('No wage on file for ' + who.name + '. Set it in Team first.');
      wage = Math.round((was + L.raise) * 100) / 100;
      if (max && wage > max) wage = max;
      if (wage <= was) raise = false; // already at the top: title only
    }
    trTab_(ss, 'Level awards').appendRow(['v' + newId_(8), who.name, L.name, me.name, new Date(), raise ? 'Yes' : 'Title only', note]);
    if (raise) sh.getRange(i + 2, 11).setValue(wage);
    if (L.code === 'GE') lvOpenTest_(ss, who.name); // Mentor Barista opens the Specialist test
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  dirty_(['Level awards', 'Users', 'Tests']);
  trLog_(ss, L.name + ' (' + L.sub + ')' + (raise ? ' with raise' : ' · title only'), who.name, me.name, missing.length ? 'Awarded early' : 'Awarded', '');
  (ss.getSheetByName('Audit') || (buildTab_(ss, 'Audit'), ss.getSheetByName('Audit'))).appendRow([new Date(), me.name, 'Awarded ' + L.name + ' to ' + who.name + (raise ? ' with the raise' : '')]);
  const full = p.next.i === 2 && who.role === 'Lead' ? 'Coffee Master' : L.name;
  try {
    push_(ss, [{ uid: who.id, kind: 'news', title: '🎉 You made ' + full + '!', body: 'Congratulations from ' + me.name.split(' ')[0] + '.' + (raise ? ' Your raise is in, starting this pay period.' : ''), url: '?go=more:path', tag: 'level' }]);
  } catch (e) {}
  if (news) {
    const sh = trTab_(ss, 'Announcements');
    put_(sh, [nextId_(sh, 'a'), new Date(), me.name, title, body, false, true, false]);
    SpreadsheetApp.flush();
    dirty_('Announcements');
    try {
      push_(ss, evPeople_(ss).filter((x) => x.id !== me.id && x.id !== who.id).map((x) => ({ uid: x.id, kind: 'news', title: '📣 ' + title, body: clean_(body, 160), url: '?go=more:news', tag: 'news' })));
    } catch (e) {}
  }
  return lvPath_(ss, me);
}
/** Adds someone to "Also allowed" on the Specialist (level=4) test, which the test portal follows too. */
function lvOpenTest_(ss, name) {
  const sh = ss.getSheetByName('Tests'),
    v = vals_(sh),
    i = v.findIndex((r) => /[?&]level=4\b/.test(String(r[1])));
  if (i < 0 || inNames_(v[i][6], name)) return;
  sh.getRange(i + 2, 7).setValue(names_(v[i][6]).concat(name).join(', '));
}
function lvSetup_(ss, me, a) {
  const c = lvCfg_();
  if (a.on !== undefined) c.on = a.on === '1' || a.on === true;
  if (a.base !== undefined) {
    const n = Number(String(a.base).replace(/[$,\s]/g, ''));
    if (!(n >= 0 && n < 200)) throw new Error('Put the starting wage, like 10.00');
    c.base = n;
  }
  if (a.max !== undefined) {
    const n = Number(String(a.max).replace(/[$,\s]/g, ''));
    if (!(n >= 0 && n < 200)) throw new Error('Put the Lead maximum, like 14.00');
    if (n && n < c.base) throw new Error('The Lead maximum is below the starting wage');
    c.max = n;
  }
  PROPS_().setProperty('LEVELS', JSON.stringify(c));
  dirty_('Level awards');
  return lvPath_(ss, me);
}
