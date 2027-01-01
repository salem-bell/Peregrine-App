/**
 * Leads are evaluated too (5.72+), on their own list (EV_LEAD_ITEMS_), by managers only; other Leads never see that they were.
 * Monthly evaluations (5.62+). Leads and managers score each barista 1–5 on a set list of items; a manager reviews the
 * averages and shares the result. The barista gets one overall score, where to improve and a note – never an item score,
 * a single evaluator's score, or a name. That rule is kept here, on the server: evMine_ is all a barista is ever sent.
 *  - Opens on the 25th, due the 5th of the next month, stays open (late) until the next one opens.
 *  - Only baristas and Leads who clocked in at least once that month are on the list.
 *  - Nothing starts until a manager taps Start (Script property EVALS: { start, noEval, noScore }).
 *  - Sharing one also files it: a PDF in the person's HR folder and a row on HR log (5.79+). The PDF holds only what the person was
 *    shown. People other than managers can open that Drive folder, so item scores and evaluators stay in the app.
 * Tabs: Evaluation items, Evaluations, Evaluation results.
 */
const EV_OPEN_ = 25,
  EV_DUE_ = 5,
  EV_STANDARD_ = 4; // the badge standard: 4.00 overall, no item averaging under 3, at least two evaluators
const EV_ITEMS_ = [
  // id, category, item, 5, 3, 1
  ['drinks', 'Performance', 'Drink quality and consistency', 'Every drink is on spec and looks great. Catches and remakes their own misses before anyone asks.', 'Drinks are on spec most of the time, with an occasional remake or uneven milk.', 'Drinks often miss spec, or misses go out to guests.'],
  ['hosp', 'Performance', 'Hospitality', 'Greets every guest, remembers regulars, and fixes problems warmly without being asked.', 'Friendly and polite. Follows the steps of service with an occasional gap.', 'Guests are ignored, rushed or met with a poor attitude.'],
  ['coffee', 'Knowledge', 'Coffee knowledge', 'Explains our coffees, processing and brewing clearly, and helps guests choose.', 'Knows the current coffees and the basics. Sometimes needs to look things up.', "Can't describe the current coffees or answer basic questions."],
  ['proc', 'Knowledge', 'Procedures and policies', 'Knows the right procedure, follows it without prompting, and helps others get it right.', 'Follows procedures, with an occasional question or reminder.', 'Regularly skips steps or needs the same procedure explained again.'],
  ['feedback', 'Growth', 'Taking feedback', 'Asks for feedback, applies it right away, and it sticks.', 'Takes feedback well and usually improves, sometimes after a second reminder.', 'Argues with or ignores feedback. The same issues repeat.'],
  ['init', 'Growth', 'Initiative and learning', 'Finds work and learning on their own, and brings ideas that make the shop better.', 'Does what is asked and looks for work some of the time.', 'Waits to be told, or stands idle when there is work to do.'],
  ['clean', 'Cleanliness', 'Clean bar and station', 'Station is clean and reset all shift, even during and right after a rush.', 'Station is clean most of the time and reset after a rush, with a nudge at times.', 'Station is left messy, or others clean up after them.'],
  ['side', 'Cleanliness', 'Side work and food safety', 'Side work and checklists are finished properly. Labels, dates and handwashing are always right.', 'Side work gets done, with an occasional missed task or label.', 'Side work is skipped or rushed, or food safety steps are missed.'],
  ['speed', 'Efficiency', 'Speed in a rush', 'Stays fast, calm and accurate at peak, and keeps the line moving.', 'Keeps up in most rushes. Slows down or needs help at the busiest times.', 'Falls behind in normal volume, or rushes and makes mistakes.'],
  ['order', 'Efficiency', 'Priorities and use of time', 'Sees what matters next, sets up ahead of the rush, and wastes very little time or product.', 'Handles tasks in a sensible order with some direction.', 'Works on the wrong things, or needs constant direction.'],
  ['time', 'Reliability', 'Attendance and punctuality', 'On time and ready for every shift. Gives plenty of notice when something comes up.', 'On time for nearly every shift. Rarely late, and lets us know.', 'Late more than once, a no-show, or last-minute call-outs without good reason.'],
  ['team', 'Reliability', 'Teamwork and communication', 'Teammates count on them. Communicates clearly, leaves a real handoff and lifts the shift.', 'Works well with others and passes on what matters most of the time.', 'Creates friction, or leaves teammates without information they need.'],
];
/** What Leads are scored on, by managers only. Lead item ids start with a capital L, which is how a saved evaluation says which list it used. */
const EV_LEAD_ITEMS_ = [
  ['L_shift', 'Leadership', 'Running the shift', 'The shift runs smoothly from open to handoff. Everyone knows their role, breaks are covered, and problems are handled before they grow.', 'The shift runs fine most days. Sometimes slow to redirect people or get ahead of a rush.', 'The shift drifts. People are unsure what to do, or the Lead works around problems.'],
  ['L_example', 'Leadership', 'Example and fairness', 'Models every standard and holds everyone to the same one, friends included.', 'Follows the standards and is mostly even-handed, with an occasional blind spot.', 'Breaks the rules they enforce, or plays favorites with coaching, breaks or stations.'],
  ['L_train', 'Developing people', 'Training new baristas', 'Trainees get a clear plan every shift, the checklist and notes are current, and they reach Level II ready.', 'Trains well and follows the guide. Notes or follow-up are sometimes late.', 'Trainees are left to figure it out, or are signed off before they are ready.'],
  ['L_coach', 'Developing people', 'Coaching and evaluations', 'Coaches in the moment, privately and specifically, and people improve. Evaluations are honest, thoughtful and on time.', 'Gives useful feedback when asked or when it matters. Evaluations are done, but brief.', 'Avoids hard conversations, corrects people in front of guests, or skips evaluations.'],
  ['L_quality', 'Quality and guests', 'Quality control', 'Tastes and checks all shift. Dial-ins are logged, and drinks that miss spec never reach a guest.', 'Checks quality regularly, with an occasional miss in a rush.', 'Lets off-spec drinks go out, or only checks at open.'],
  ['L_guest', 'Quality and guests', 'Hospitality and guest recovery', 'Sets the tone for hospitality. Turns a bad moment into a good one, within Policy 2.', 'Friendly and steady with guests. Handles most problems well.', 'Avoids upset guests, or gives away too much or too little.'],
  ['L_ops', 'Operations', 'Checklists and handoffs', 'Every list is finished or explained, and the next shift walks into a ready shop with a clear handoff.', 'Lists and handoffs get done, with an occasional gap.', 'Lists are skipped, or the next shift finds surprises.'],
  ['L_cash', 'Operations', 'Cash and policies', 'Counts are right, discrepancies are reported the same day, and decisions match the Policy Booklet.', 'Follows policy with an occasional question or late report.', 'Discrepancies go unreported, or policies are ignored.'],
  ['L_safety', 'Operations', 'Clean shop and food safety', 'The shop stays clean all shift, and food safety problems are fixed on the spot.', 'Clean and safe most of the time, with a nudge at times.', 'Messes or food safety problems are walked past.'],
  ['L_area', 'Ownership', 'Area of specialty', 'Their area runs without reminders, its documents are current, and they bring improvements.', 'Keeps their area going, with some reminders.', 'Their area slips, or the manager has to run it.'],
  ['L_comm', 'Ownership', 'Judgment and communication', 'The manager hears it from them first. Knows what to handle, what to pass up, and what to keep private.', 'Usually flags the right things in time.', 'The manager finds out late or from someone else, or private matters get shared.'],
  ['L_rely', 'Ownership', 'Reliability and follow-through', 'On time and ready every shift. Does what they said they would, by when they said.', 'Dependable, with a rare late arrival or slipped task.', 'Late, hard to reach, or leaves things unfinished.'],
];
const evLeadId_ = (id) => /^L/.test(id);
const EV_GRADES_ = [
  [4.5, 'Outstanding'],
  [4, 'Strong'],
  [3, 'On track'],
  [2, 'Needs improvement'],
  [0, 'Needs a plan now'],
];
const evGrade_ = (n) => EV_GRADES_.find((g) => n >= g[0])[1];
const evR2_ = (n) => Math.round(n * 100) / 100;
const evMean_ = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const evRows_ = (ss, n, live) => (ss.getSheetByName(n) ? (live ? vals_(ss.getSheetByName(n)) : rv_(ss, n)) : []);
const evAddM_ = (m, n) => {
  const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
const evM_ = (v) => (v instanceof Date ? Utilities.formatDate(v, SpreadsheetApp.getActive().getSpreadsheetTimeZone(), 'yyyy-MM') : String(v || '').trim().slice(0, 7));

function evCfg_() {
  let c = {};
  try {
    c = JSON.parse(PROPS_().getProperty('EVALS') || '{}');
  } catch (e) {}
  return { start: c.start || '', noEval: c.noEval || [], noScore: c.noScore || [] };
}
/** The month being scored right now, or null when evaluations haven't started. */
function evNow_(ss, cfg) {
  if (!cfg.start) return null;
  const t = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd'),
    day = Number(t.slice(8, 10)),
    month = day >= EV_OPEN_ ? t.slice(0, 7) : evAddM_(t.slice(0, 7), -1);
  if (month < cfg.start) return null;
  const due = evAddM_(month, 1) + '-0' + EV_DUE_;
  return { month, due, late: t > due };
}
/** Items in order, baristas' then Leads' (lead: true). all: hidden ones too (old months still need their names). */
function evItems_(ss, all) {
  const v = evRows_(ss, 'Evaluation items').filter((r) => String(r[0]).trim() && String(r[2]).trim());
  const def = (x, i) => ({ id: x[0], cat: x[1], name: x[2], five: x[3], three: x[4], one: x[5], order: (i + 1) * 10, on: true });
  const list = v.length
    ? v.map((r) => ({ id: String(r[0]).trim(), cat: String(r[1]).trim(), name: String(r[2]).trim(), five: String(r[3] || ''), three: String(r[4] || ''), one: String(r[5] || ''), order: Number(r[6]) || 0, on: trOn_(r[7]) }))
    : EV_ITEMS_.map(def);
  if (!list.some((x) => evLeadId_(x.id))) EV_LEAD_ITEMS_.forEach((x, i) => list.push(def(x, i))); // a list saved before Leads had one
  list.forEach((x) => (x.lead = evLeadId_(x.id)));
  return list.filter((x) => all || x.on).sort((a, b) => a.lead - b.lead || a.order - b.order);
}
function evPeople_(ss) {
  return rv_(ss, 'Users')
    .filter((r) => String(r[0]).trim() && truthy_(r[3]) && !isShop_(r))
    .map((r) => ({ name: String(r[0]).trim(), role: role_(r[1]), id: String(r[6]) }));
}
const evCanScore_ = (cfg, p) => (p.role === 'Lead' || p.role === 'Manager') && cfg.noEval.indexOf(p.name) < 0;
/** Who gets scored for a month: on the team now, and clocked in at least once that month. Managers score baristas and Leads; Leads score baristas. */
function evList_(ss, cfg, month, by) {
  const tz = ss.getSpreadsheetTimeZone(),
    worked = {};
  evRows_(ss, 'Time clock').forEach((r) => {
    const d = r[2] instanceof Date ? Utilities.formatDate(r[2], tz, 'yyyy-MM') : String(r[2] || '').slice(0, 7);
    if (d === month) worked[String(r[1]).trim()] = true;
  });
  return evPeople_(ss)
    .filter((p) => (p.role === 'Staff' || (p.role === 'Lead' && by === 'Manager')) && worked[p.name] && cfg.noScore.indexOf(p.name) < 0)
    .sort((a, b) => (a.role === 'Lead') - (b.role === 'Lead') || a.name.localeCompare(b.name))
    .map((p) => ({ name: p.name, lead: p.role === 'Lead' }));
}
/** Who is expected to score someone. */
const evScorers_ = (P, cfg, lead) => P.filter((p) => evCanScore_(cfg, p) && (!lead || p.role === 'Manager')).map((p) => p.name);
function evAll_(ss, live) {
  return evRows_(ss, 'Evaluations', live)
    .map((r, i) => {
      let s = {};
      try {
        s = JSON.parse(r[4] || '{}');
      } catch (e) {}
      return { row: i + 2, id: String(r[0]), month: evM_(r[1]), who: String(r[2]).trim(), by: String(r[3]).trim(), s, avg: Number(r[5]) || 0, well: String(r[6] || ''), improve: String(r[7] || ''), at: r[8], none: !Object.keys(s).length };
    })
    .filter((x) => x.id && x.month && x.who);
}
function evResults_(ss, live) {
  return evRows_(ss, 'Evaluation results', live)
    .map((r, i) => ({ row: i + 2, month: evM_(r[0]), who: String(r[1]).trim(), score: Number(r[2]) || 0, n: Number(r[3]) || 0, focus: String(r[4] || '').split(',').map((x) => x.trim()).filter(Boolean), note: String(r[5] || ''), by: String(r[6] || ''), at: r[7], std: truthy_(r[8]), seen: !!r[9] }))
    .filter((x) => x.month && x.who);
}
/** One barista's month: overall score (each evaluator counts the same), each item's average, and whether it meets the badge standard. */
function evSum_(list) {
  const E = list.filter((e) => !e.none),
    items = {};
  E.forEach((e) => Object.keys(e.s).forEach((k) => (items[k] = items[k] || []).push(Number(e.s[k]))));
  Object.keys(items).forEach((k) => (items[k] = evR2_(evMean_(items[k]))));
  const lead = Object.keys(items).some(evLeadId_), // Leads are scored by managers only, so one is enough
    score = evR2_(evMean_(E.map((e) => evMean_(Object.keys(e.s).map((k) => Number(e.s[k]))))));
  return { n: E.length, score, items, lead, std: E.length >= (lead ? 1 : 2) && score >= EV_STANDARD_ && Object.keys(items).every((k) => items[k] >= 3) };
}
/** Everything a barista is ever sent about their own evaluations. No item scores, no evaluators, nothing unshared. */
function evMine_(ss, me) {
  const items = evItems_(ss, true);
  return evResults_(ss)
    .filter((r) => r.who === me.name && r.n) // n 0 = a month a manager credited before evaluations began: it counts for levels, but there's no score to show
    .sort((a, b) => (a.month < b.month ? 1 : -1))
    .slice(0, 12)
    .map((r) => ({
      month: r.month,
      score: r.score,
      grade: evGrade_(r.score),
      focus: r.focus.map((k) => items.find((x) => x.id === k)).filter(Boolean).map((x) => ({ name: x.name, five: x.five })),
      note: r.note,
      seen: r.seen,
    }));
}
/** Names still waiting on this person. */
function evTodo_(ss, cfg, now, p, all) {
  const name = p.name,
    mine = {};
  all.forEach((e) => {
    if (e.month === now.month && e.by === name) mine[e.who] = true;
  });
  const shared = {};
  evResults_(ss).forEach((r) => {
    if (r.month === now.month) shared[r.who] = true;
  });
  return evList_(ss, cfg, now.month, p.role).map((b) => b.name).filter((b) => !mine[b] && !shared[b]);
}
function evHome_(ss, me) {
  const cfg = evCfg_(),
    now = evNow_(ss, cfg),
    mgr = me.role === 'Manager',
    lead = trLead_(me),
    pub = (x) => ({ id: x.id, cat: x.cat, name: x.name, five: x.five, three: x.three, one: x.one }),
    I = cfg.start || mgr ? evItems_(ss) : [],
    out = { ok: true, start: cfg.start, now, grades: EV_GRADES_, items: I.filter((x) => !x.lead).map(pub), openDay: EV_OPEN_, dueDay: EV_DUE_ };
  if (!mgr) out.mine = evMine_(ss, me);
  if (!lead) return out;
  out.leadItems = I.filter((x) => x.lead).map(pub);
  const all = evAll_(ss);
  out.scorer = evCanScore_(cfg, me);
  if (now && out.scorer) {
    const R = evResults_(ss);
    out.list = evList_(ss, cfg, now.month, me.role).map((p) => {
      const b = p.name,
        e = all.filter((x) => x.month === now.month && x.who === b && x.by === me.name).pop();
      return { name: b, lead: p.lead, done: !!e, none: !!e && e.none, locked: R.some((r) => r.month === now.month && r.who === b), s: e ? e.s : {}, avg: e ? evR2_(e.avg) : 0, well: e ? e.well : '', improve: e ? e.improve : '' }; // only this person's own scores
    });
  }
  if (!mgr) return out;
  // managers only from here
  const P = evPeople_(ss);
  out.setup = { evaluators: P.filter((p) => trLead_(p)).map((p) => ({ name: p.name, on: cfg.noEval.indexOf(p.name) < 0 })), baristas: P.filter((p) => p.role === 'Staff').map((p) => ({ name: p.name, on: cfg.noScore.indexOf(p.name) < 0 })), leads: P.filter((p) => p.role === 'Lead').map((p) => ({ name: p.name, on: cfg.noScore.indexOf(p.name) < 0 })) };
  const R = evResults_(ss),
    months = [...new Set(all.map((e) => e.month).concat(now ? [now.month] : []))].sort().reverse().slice(0, 12),
    names = {};
  evItems_(ss, true).forEach((x) => (names[x.id] = x.name));
  out.names = names;
  out.months = months.map((m) => {
    const cur = now && m === now.month ? evList_(ss, cfg, m, 'Manager') : [],
      who = [...new Set(all.filter((e) => e.month === m).map((e) => e.who).concat(cur.map((p) => p.name)))].sort();
    return {
      month: m,
      people: who.map((b) => {
        const L = all.filter((e) => e.month === m && e.who === b),
          r = R.find((x) => x.month === m && x.who === b),
          c = cur.find((x) => x.name === b),
          S = evSum_(L);
        if (c && !S.n) S.lead = c.lead;
        return Object.assign({ name: b }, S, {
          evals: L.filter((e) => !e.none).map((e) => ({ by: e.by, avg: evR2_(e.avg), s: e.s, well: e.well, improve: e.improve })),
          waiting: r || !c ? [] : evScorers_(P, cfg, c.lead).filter((n) => !L.some((e) => e.by === n)),
          shared: r ? { score: r.score, focus: r.focus, note: r.note, by: r.by, at: r.at instanceof Date ? trDay_(ss, r.at) : '', seen: r.seen } : null,
        });
      }),
    };
  });
  return out;
}
/** For the app's own data load: what's waiting on this person. */
function evBadge_(ss, me) {
  if (!feat_('evals')) return null;
  const cfg = evCfg_();
  if (!cfg.start) return null;
  const now = evNow_(ss, cfg),
    out = { on: true, todo: 0, due: now ? now.due : '', late: !!(now && now.late), month: now ? now.month : '', review: 0, fresh: '' };
  if (me.role !== 'Manager') {
    const r = evResults_(ss).filter((x) => x.who === me.name && x.n && !x.seen).pop();
    if (r) out.fresh = r.month;
  }
  if (now && trLead_(me)) {
    const all = evAll_(ss);
    if (evCanScore_(cfg, me)) out.todo = evTodo_(ss, cfg, now, me, all).length;
    if (me.role === 'Manager') {
      const R = evResults_(ss),
        P = evPeople_(ss);
      // ready to share: everyone has scored them, or the due date has passed and at least one person has
      out.review = evList_(ss, cfg, now.month, 'Manager').filter((p) => {
        const b = p.name;
        if (R.some((r) => r.month === now.month && r.who === b)) return false;
        const L = all.filter((e) => e.month === now.month && e.who === b);
        return L.some((e) => !e.none) && (now.late || evScorers_(P, cfg, p.lead).every((n) => L.some((e) => e.by === n)));
      }).length;
    }
  }
  return out;
}

function evals_(token, call, a) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token);
  a = a || {};
  if (me.role === 'Shop') throw new Error('Open this on your own phone');
  needFeature_('evals');
  const mgrOnly = () => {
    if (me.role !== 'Manager') throw new Error('Only managers can do that');
  };
  switch (String(call)) {
    case 'home':
      break;
    case 'save':
      evSave_(ss, me, a);
      break;
    case 'seen':
      evSeen_(ss, me, a);
      break;
    case 'share':
      mgrOnly();
      evShare_(ss, me, a);
      break;
    case 'setup':
      mgrOnly();
      evSetup_(ss, me, a);
      break;
    case 'item':
      mgrOnly();
      evItem_(ss, me, a);
      break;
    default:
      throw new Error('Unknown request');
  }
  return evHome_(ss, me);
}
function evLocked_(fn) {
  const lock = LOCK_();
  lock.waitLock(15000);
  try {
    const r = fn();
    SpreadsheetApp.flush();
    return r;
  } finally {
    lock.releaseLock();
  }
}
function evSave_(ss, me, a) {
  const cfg = evCfg_(),
    now = evNow_(ss, cfg);
  if (!trLead_(me) || !evCanScore_(cfg, me)) throw new Error("You're not set up to do evaluations");
  if (!now) throw new Error("Evaluations aren't open right now");
  if (String(a.month) !== now.month) throw new Error('That month is closed. Go back and open the new one.');
  const who = String(a.who || '').trim();
  const on = evList_(ss, cfg, now.month, me.role).find((x) => x.name === who);
  if (!on) throw new Error(who + " isn't on this month's list");
  const s = {},
    none = a.none === '1' || a.none === true,
    items = evItems_(ss).filter((x) => x.lead === on.lead);
  if (!none) {
    items.forEach((x) => {
      const n = Number((a.s || {})[x.id]);
      if (!(n >= 1 && n <= 5 && n === Math.round(n))) throw new Error('Score every item from 1 to 5. Missing: ' + x.name);
      s[x.id] = n;
    });
    if (!clean_(a.improve, 1000)) throw new Error('Write one thing they can improve');
  }
  evLocked_(() => {
    if (evResults_(ss, true).some((r) => r.month === now.month && r.who === who)) throw new Error("A manager already shared this one, so it can't be changed");
    const sh = trTab_(ss, 'Evaluations'),
      old = evAll_(ss, true).find((e) => e.month === now.month && e.who === who && e.by === me.name),
      avg = evMean_(Object.keys(s).map((k) => s[k])),
      row = [old ? old.id : 'e' + newId_(8), "'" + now.month, who, me.name, JSON.stringify(s), none ? '' : avg, none ? '' : clean_(a.well, 1000), none ? "Didn't work with them enough" : clean_(a.improve, 1000), new Date()];
    if (old) sh.getRange(old.row, 1, 1, row.length).setValues([row]);
    else sh.appendRow(row);
  });
  dirty_('Evaluations');
}
/** A manager shares one barista's month. The score is worked out here from the saved evaluations, never taken from the app. */
function evShare_(ss, me, a) {
  const month = String(a.month || ''),
    who = String(a.who || '').trim(),
    ids = evItems_(ss, true).map((x) => x.id),
    focus = (a.focus || []).map(String).filter((k) => ids.indexOf(k) >= 0).slice(0, 4);
  if (!focus.length) throw new Error('Pick at least one place to improve');
  evLocked_(() => {
    if (evResults_(ss, true).some((r) => r.month === month && r.who === who)) throw new Error('Already shared');
    const S = evSum_(evAll_(ss, true).filter((e) => e.month === month && e.who === who));
    if (!S.n) throw new Error('Nobody has scored them yet');
    trTab_(ss, 'Evaluation results').appendRow(["'" + month, who, S.score, S.n, focus.join(', '), clean_(a.note, 1500), me.name, new Date(), S.std, '']);
  });
  dirty_('Evaluation results');
  evFile_(ss, month, who); // if Drive is having a bad minute, evFileMissing_ gets it later
  const p = evPeople_(ss).find((x) => x.name === who);
  if (p)
    try {
      push_(ss, [{ uid: p.id, kind: 'news', title: 'Your monthly evaluation is ready', body: 'See your score and what to work on next.', url: '?go=more:evals', tag: 'eval' }]);
    } catch (e) {}
}
function evSeen_(ss, me, a) {
  const r = evResults_(ss, true).find((x) => x.month === String(a.month) && x.who === me.name);
  if (!r || r.seen) return;
  ss.getSheetByName('Evaluation results').getRange(r.row, 10).setValue(new Date());
  dirty_('Evaluation results');
  const sh = ss.getSheetByName('HR log'),
    i = sh ? vals_(sh).findIndex((x) => String(x[0]) === evFileId_(r.month, r.who)) : -1;
  if (i >= 0) {
    sh.getRange(i + 2, 6).setValue('Seen by employee');
    dirty_('HR log');
  }
}
/* ----- the HR file ----- */
const evFileId_ = (month, who) => 'ev-' + month + '-' + who;
/** Puts one shared evaluation in the person's HR folder, once. Trouble with Drive never undoes the sharing. */
function evFile_(ss, month, who) {
  const id = evFileId_(month, who),
    c = CACHE_();
  try {
    if (!feat_('hr') || c.get('EVF:' + id)) return false;
    c.put('EVF:' + id, '1', 300); // someone is on it: the timer and a manager's tap never make two
    const r = evResults_(ss, true).find((x) => x.month === month && x.who === who);
    if (!r || !r.n || vals_(trTab_(ss, 'HR log')).some((x) => String(x[0]) === id)) return false; // n 0: a credited month, not an evaluation
    const items = evItems_(ss, true),
      when = Utilities.formatDate(new Date(month + '-15T18:00:00Z'), ss.getSpreadsheetTimeZone(), 'MMMM yyyy'),
      f = trPdf_(ss, trHrFolder_(ss, who), month + ' Monthly Evaluation', 'Monthly Evaluation', who + ' · ' + when, [
        ['Employee', who],
        ['Month', when],
        ['Overall score', r.score.toFixed(2) + ' out of 5'],
        ['Rating', evGrade_(r.score)],
        ['Evaluations averaged', r.n],
        ['Where to improve', r.focus.map((k) => items.find((x) => x.id === k)).filter(Boolean).map((x) => x.name + (x.five ? '\nGoal: ' + x.five : '')).join('\n\n')],
        ['Note to the employee', r.note],
        ['Shared by', r.by],
        ['Shared', r.at instanceof Date ? Utilities.formatDate(r.at, ss.getSpreadsheetTimeZone(), 'MMMM d, yyyy') : ''],
      ]);
    trLog_(ss, 'Monthly evaluation · ' + when, who, r.by, r.seen ? 'Seen by employee' : 'Shared', f.getUrl(), id);
    return true;
  } catch (e) {
    console.warn('evaluation to HR file: ' + e);
    return false;
  }
}
/** Every 15 minutes: anything shared that isn't in an HR file yet (shared before 5.79, or Drive was down). */
function evFileMissing_(ss) {
  if (!feat_('hr') || !ss.getSheetByName('Evaluation results')) return;
  const have = {};
  evRows_(ss, 'HR log').forEach((r) => (have[String(r[0])] = true));
  evResults_(ss)
    .filter((r) => r.n && !have[evFileId_(r.month, r.who)])
    .slice(0, 5)
    .forEach((r) => evFile_(ss, r.month, r.who));
}
function evSetup_(ss, me, a) {
  const c = evCfg_(),
    P = evPeople_(ss).map((p) => p.name),
    names = (l) => (l || []).map(String).filter((n) => P.indexOf(n) >= 0);
  if (a.start !== undefined) {
    if (a.start && !/^\d{4}-\d{2}$/.test(a.start)) throw new Error('Pick the first month');
    c.start = String(a.start || '');
  }
  if (a.noEval) c.noEval = names(a.noEval);
  if (a.noScore) c.noScore = names(a.noScore);
  PROPS_().setProperty('EVALS', JSON.stringify(c));
  dirty_('Evaluations'); // everyone's counts change
}
/** Edit the list of items. The tab is filled from the starting list the first time something is changed. */
function evItem_(ss, me, a) {
  evLocked_(() => {
    const sh = trTab_(ss, 'Evaluation items');
    if (!vals_(sh).some((r) => String(r[0]).trim())) sh.getRange(2, 1, EV_ITEMS_.length, 8).setValues(EV_ITEMS_.map((x, i) => x.concat([(i + 1) * 10, true])));
    if (!vals_(sh).some((r) => evLeadId_(String(r[0]).trim()))) sh.getRange(sh.getLastRow() + 1, 1, EV_LEAD_ITEMS_.length, 8).setValues(EV_LEAD_ITEMS_.map((x, i) => x.concat([(i + 1) * 10, true])));
    const v = vals_(sh),
      i = v.findIndex((r) => String(r[0]).trim() === String(a.id || ''));
    if (a.mode === 'hide') {
      if (i < 0) throw new Error('That item is gone. Reload and try again.');
      if (v.filter((r) => String(r[0]).trim() && evLeadId_(String(r[0]).trim()) === evLeadId_(String(a.id)) && trOn_(r[7])).length <= 1) throw new Error('Keep at least one item');
      sh.getRange(i + 2, 8).setValue(false);
      return;
    }
    const t = [clean_(a.cat, 40), clean_(a.name, 80), clean_(a.five, 300), clean_(a.three, 300), clean_(a.one, 300)];
    if (!t[0] || !t[1]) throw new Error('Give it a category and a name');
    if (i >= 0) sh.getRange(i + 2, 2, 1, 5).setValues([t]);
    else sh.appendRow([(a.lead ? 'L_' : 'i') + newId_(6)].concat(t, [Math.max.apply(null, v.map((r) => Number(r[6]) || 0)) + 10, true]));
  });
  dirty_('Evaluation items');
}
/** Every 15 minutes: a notification to whoever still has evaluations to do, once when they open and once two days before they're due. */
function evTick_(ss) {
  if (!feat_('evals')) return;
  const cfg = evCfg_(),
    now = evNow_(ss, cfg);
  if (!now || now.late) return;
  const tz = ss.getSpreadsheetTimeZone(),
    today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    hour = Number(Utilities.formatDate(new Date(), tz, 'HH'));
  if (hour < 10 || hour > 19) return;
  const kind = today >= addDays_(now.due, -2) ? 'due' : 'open',
    key = now.month + ':' + kind;
  if (PROPS_().getProperty('EVALS_SENT') === key) return;
  PROPS_().setProperty('EVALS_SENT', key);
  const all = evAll_(ss);
  push_(
    ss,
    evPeople_(ss)
      .filter((p) => evCanScore_(cfg, p))
      .map((p) => ({ p, n: evTodo_(ss, cfg, now, p, all).length }))
      .filter((x) => x.n)
      .map((x) => ({ uid: x.p.id, kind: 'news', title: kind === 'due' ? 'Evaluations are due in 2 days' : 'Monthly evaluations are open', body: x.n + (x.p.role === 'Manager' ? (x.n > 1 ? ' people' : ' person') : ' barista' + (x.n > 1 ? 's' : '')) + ' to score by ' + trDay_(ss, new Date(now.due + 'T18:00:00Z')) + '.', url: '?go=more:evals', tag: 'evals' }))
  );
}
