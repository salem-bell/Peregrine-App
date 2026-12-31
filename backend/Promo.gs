/**
 * The promotion tracker (5.67+), on top of Levels.gs. For each barista it works out the earliest date they could reach the
 * next level, plans the parts a manager does by hand (blind tasting, coaching, Specialist practicals), and tells managers
 * when something is coming up, needs setting up, is due, or is ready to award.
 *  - Level steps tab: one row per plan or result (the newest row for a person, level and step counts; older ones are history).
 *  - Answer keys only ever go to managers. Nothing here changes a level or a wage: awarding stays in lvAward_.
 *  - Notifications go to managers ticked under Evaluations › Setup › Who scores, and only once evaluations have started.
 */
const PR_SOON_ = 45, // days ahead that counts as "coming up"
  PR_STEPS_ = {
    // lead: how many days before the earliest date to start planning
    taste: { short: 'blind tasting', lead: 21, how: ['Brew the four coffees the same way, same ratio, in matching cups', 'Number the cups using the answer key below, out of sight', 'Give them the list of six names, and have them match a name to each cup', 'Pass is 3 of 4 right'] },
    coach: { short: 'coaching', lead: 120, how: ['Pick a Trainee or Junior Barista for them to coach', 'Tell both of them, and schedule them together', 'This finishes when that barista reaches Level II'] },
    art: { short: 'latte art test', lead: 60, how: ['Set aside about 45 minutes outside a rush', 'Six pours, each scored out of 24', 'Pass is 90%'] },
    teach: { short: 'tasting and teaching test', lead: 60, how: ['Triangulation, blind ID, cupping, dial-in and a teach-back', 'Score each station, then average them', 'Pass is 90%'] },
  };
const prDay_ = (ss, d) => Utilities.formatDate(d, ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd');
const prYmd_ = (ss, v) => (v instanceof Date ? prDay_(ss, v) : String(v || '').trim().slice(0, 10));
const prNice_ = (ymd) => 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[Number(ymd.slice(5, 7)) - 1] + ' ' + Number(ymd.slice(8, 10));

/** name|level|step → its newest row. */
function prSteps_(ss, live) {
  const out = {},
    sh = ss.getSheetByName('Level steps');
  if (!sh) return out;
  (live ? vals_(sh) : rv_(ss, 'Level steps')).forEach((r, i) => {
    const n = String(r[1]).trim();
    if (!n) return;
    let d = {};
    try {
      d = JSON.parse(r[5] || '{}');
    } catch (e) {}
    out[[n, lvTitle_(String(r[2]).trim()), String(r[3]).trim()].join('|')] = { row: i + 2, date: prYmd_(ss, r[4]), d, result: String(r[6] || ''), done: truthy_(r[7]), failed: String(r[7]) === 'Not passed' };
  });
  return out;
}
/** The first month's end that gives enough evaluations at standard, if every one from here on is at standard. '' = now, null = not started. */
function prEvalAt_(ss, results, need, size) {
  const cfg = evCfg_();
  if (results.slice().sort((a, b) => (a.month < b.month ? -1 : 1)).slice(-size).filter((r) => r.std).length >= need) return '';
  if (!cfg.start) return null;
  const R = results.slice().sort((a, b) => (a.month < b.month ? -1 : 1)),
    now = evNow_(ss, cfg),
    today = prDay_(ss, new Date()).slice(0, 7),
    open = now ? now.month : cfg.start > today ? cfg.start : today,
    after = R.length ? evAddM_(R[R.length - 1].month, 1) : '',
    from = after > open ? after : open,
    list = R.map((r) => r.std);
  for (let k = 0; k <= size; k++) {
    const w = list.concat(Array(k).fill(true)).slice(-size);
    if (w.filter(Boolean).length >= need) return k ? evAddM_(evAddM_(from, k - 1), 1) + '-0' + EV_DUE_ : '';
  }
  return null;
}
/** Adds the tracker's part to one person from lvState_: earliest date, what has no date, and the hand-done steps. */
function prAdd_(ss, p, L, x) {
  const today = prDay_(ss, new Date()),
    dates = [],
    block = [];
  if (L.months) x.l2 ? dates.push(prDay_(ss, lvAddMonths_(x.l2, L.months))) : block.push('No Level II date on file');
  if (L.evals) {
    const at = prEvalAt_(ss, x.results, L.evals[0], L.evals[1]);
    at === null ? block.push('Monthly evaluations haven’t started') : at && dates.push(at);
  }
  if (x.lastWriteUp) dates.push(prDay_(ss, L.clean ? lvAddMonths_(x.lastWriteUp, L.clean) : new Date(x.lastWriteUp.getTime() + (LV_CLEAN_DAYS_ + 1) * 864e5)));
  p.checks.filter((c) => !c.ok && c.test).forEach((c) => block.push(c.label));
  const when = dates.filter((d) => d > today).sort().pop() || '';
  p.when = when; // '' = nothing left that only needs time
  p.block = block;
  p.track = p.role === 'Lead' && !!x.l2 && x.results.length > 0; // Leads join the tracker once they've been evaluated
  p.recent = x.results.slice().sort((a, b) => (a.month < b.month ? -1 : 1)).slice(-(L.evals ? L.evals[1] : 6)).map((r) => ({ month: r.month, score: r.score, std: r.std, credit: !r.n }));
  p.size = L.evals ? L.evals[1] : 0;
  p.manual.forEach((m) => {
    const s = x.steps[[p.name, L.name, m.id].join('|')],
      S = PR_STEPS_[m.id];
    m.short = S.short;
    m.how = S.how;
    m.done = !!(s && s.done);
    m.date = s ? s.date : '';
    m.result = s ? s.result : '';
    m.failed = !!(s && s.failed);
    if (m.id === 'coach' && s && s.d.trainee) {
      const lv = x.levels[s.d.trainee];
      m.trainee = s.d.trainee;
      m.traineeLevel = lv ? lv.label : 'Not on the team';
      if (lv && !/^(T|L1|L2P)$/.test(lv.code)) m.done = true; // the barista they coached made it
    }
    if (s && s.d.cups) m.key = { cups: s.d.cups, names: s.d.names };
    const base = when ? prAddDays_(when, -7) : prAddDays_(today, 7);
    m.suggest = base > today ? base : prAddDays_(today, 1);
    m.planned = m.id === 'coach' ? !!m.trainee : !!m.date && !m.failed;
    m.setup = !m.done && !m.planned && (!when || prAddDays_(when, -S.lead) <= today); // time to plan it
    m.overdue = !m.done && m.id !== 'coach' && m.planned && m.date < today; // the day has passed with no result
  });
  const auto = p.checks.every((c) => c.ok);
  p.status = auto && p.manual.every((m) => m.done) ? 'ready' : auto ? 'confirm' : (!when || when <= prAddDays_(today, PR_SOON_)) && !block.some((b) => /^(No Level II|Monthly)/.test(b)) ? 'soon' : 'later';
  return p;
}
const prAddDays_ = (ymd, n) => new Date(Date.parse(ymd + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
/** Who the tracker follows: Level II and up with a level still to earn, and Leads who've been evaluated. */
const prTracked_ = (p) => !!p.next && (p.role === 'Staff' ? !/^(T|L1|L2P)$/.test(p.level.code) : !!p.track);

/** Plan a step, record a result, or start it over. */
function prStep_(ss, me, a) {
  const p = lvState_(ss, String(a.who || '').trim())[0];
  if (!p || !p.next || p.next.i !== Number(a.level)) throw new Error('Their level changed. Reload and try again.');
  const m = p.manual.find((x) => x.id === a.step);
  if (!m) throw new Error("That isn't part of this level");
  const old = prSteps_(ss, true)[[p.name, p.next.name, m.id].join('|')],
    d = old && !old.failed ? Object.assign({}, old.d) : {};
  let date = old && !old.failed ? old.date : '',
    result = '',
    done = '';
  if (a.mode === 'plan') {
    if (m.id === 'coach') {
      const t = trPerson_(ss, a.trainee);
      if (!t || t.role !== 'Staff' || t.name === p.name) throw new Error('Pick who they will coach');
      d.trainee = t.name;
    } else {
      date = String(a.date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < prDay_(ss, new Date())) throw new Error('Pick a date from today on');
      if (m.id === 'taste' && (!d.cups || a.shuffle)) Object.assign(d, prTasting_(ss));
    }
  } else if (a.mode === 'result') {
    const n = Number(a.score);
    if (m.id === 'coach') {
      done = true;
      result = 'Confirmed by ' + me.name;
    } else if (m.id === 'taste') {
      if (!(n >= 0 && n <= 4 && n === Math.round(n)) || String(a.score).trim() === '') throw new Error('Put how many they got right, 0 to 4');
      done = n >= 3;
      result = n + ' of 4';
    } else {
      if (!(n >= 0 && n <= 100) || String(a.score).trim() === '') throw new Error('Put the score as a percent');
      done = n >= 90;
      result = n + '%';
    }
    if (m.id !== 'coach' && !date) date = prDay_(ss, new Date());
  } else throw new Error('Unknown request');
  const lock = LOCK_();
  lock.waitLock(15000);
  try {
    const sh = trTab_(ss, 'Level steps'),
      row = [p.name, p.next.name, m.id, date ? "'" + date : '', JSON.stringify(d), result, done === '' ? '' : done ? true : 'Not passed', me.name, new Date()];
    if (old && !old.done && !old.failed) sh.getRange(old.row, 2, 1, row.length).setValues([row]); // still the same attempt
    else sh.appendRow(['p' + newId_(8)].concat(row));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  dirty_('Level steps');
  return lvPath_(ss, me);
}
/** Four cups in a random order from the active lineup, and six names to choose from: with only four names, three right would force the fourth. */
function prTasting_(ss) {
  const all = (resultsRows_(ss, 'Coffee Lineup') || []).filter((r) => truthy_(r[0]) && String(r[2]).trim()).map((r) => ({ name: String(r[2]).trim(), notes: String(r[8] || '').trim() }));
  if (all.length < 4) return {}; // no lineup to read: the manager picks the coffees
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return { cups: all.slice(0, 4), names: all.slice(0, 6).map((c) => c.name).sort() };
}

/** What each manager should do next, most urgent first. */
function prTodo_(team) {
  const out = [];
  team.filter(prTracked_).forEach((p) => {
    const f = p.name.split(' ')[0];
    if (p.status === 'ready') out.push({ who: p.name, kind: 'ready', text: f + ' is ready for ' + p.next.name, sub: 'Everything is met. Review and award it' });
    p.manual.forEach((m) => {
      if (m.overdue) out.push({ who: p.name, kind: 'result', id: m.id, text: 'How did ' + f + '’s ' + m.short + ' go?', sub: 'Planned for ' + prNice_(m.date) + '. Add the result' });
      else if (m.setup) out.push({ who: p.name, kind: 'setup', id: m.id, text: (m.failed ? 'Plan another ' : 'Set up ') + (m.id === 'coach' ? 'someone for ' + f + ' to coach' : (m.failed ? '' : 'the ') + m.short + ' for ' + f), sub: p.next.name + (p.when ? ' · could be as early as ' + prNice_(p.when) : ' · everything else can be done now') });
    });
  });
  const rank = { ready: 0, result: 1, setup: 2 };
  return out.sort((a, b) => rank[a.kind] - rank[b.kind]);
}
/** For the app's own load, managers only. Kept for a few minutes so loads stay fast. */
function prBadge_(ss) {
  if (!evCfg_().start) return [];
  const k = 'PRTODO:' + VERSION + ':' + prDay_(ss, new Date()) + ':' + ['Level steps', 'Level awards', 'Evaluation results', 'Evaluations', 'Proficiency', 'Users', 'HR log'].map(gen_).join(':'),
    hit = CACHE_().get(k);
  if (hit)
    try {
      return JSON.parse(hit);
    } catch (e) {}
  const out = prTodo_(lvState_(ss)).slice(0, 12);
  try {
    CACHE_().put(k, JSON.stringify(out), 900);
  } catch (e) {}
  return out;
}
/** Once a day after 10 AM: one notification per thing, repeated only for what's still waiting on a manager. */
function prTick_(ss) {
  if (!feat_('levels') || !feat_('evals') || !evCfg_().start) return;
  const tz = ss.getSpreadsheetTimeZone(),
    hour = Number(Utilities.formatDate(new Date(), tz, 'HH')),
    today = prDay_(ss, new Date()),
    props = PROPS_();
  if (hour < 10 || hour > 19 || props.getProperty('PROMO_DAY') === today) return;
  props.setProperty('PROMO_DAY', today);
  let sent = {};
  try {
    sent = JSON.parse(props.getProperty('PROMO_SENT') || '{}');
  } catch (e) {}
  const keep = {},
    notes = [],
    team = lvState_(ss).filter(prTracked_);
  const once = (key, every, title, body) => {
    const last = sent[key];
    keep[key] = last || today;
    if (last && (!every || prAddDays_(last, every) > today)) return;
    keep[key] = today;
    notes.push({ title, body });
  };
  team.forEach((p) => {
    const f = p.name.split(' ')[0],
      id = p.name + '|' + p.next.name,
      waiting = p.manual.filter((m) => m.setup),
      missing = p.checks.filter((c) => !c.ok && c.test).map((c) => c.label);
    if (p.status === 'ready') once(id + '|ready', 7, f + ' is ready for ' + p.next.name, 'Everything is met. Review and award it in Levels.');
    else if (p.status !== 'later') {
      const fresh = !sent[id + '|soon'];
      once(id + '|soon', 0, f + (p.status === 'confirm' ? ' only needs your part for ' + p.next.name : ' could make ' + p.next.name + (p.when ? ' around ' + prNice_(p.when) : ' soon')), [waiting.length ? 'To set up: ' + waiting.map((m) => m.short).join(', ') + '.' : '', missing.length ? 'Still needs: ' + missing.join(', ') + '.' : ''].filter(Boolean).join(' ') || 'On track. Nothing to set up yet.');
      if (fresh) waiting.forEach((m) => (keep[id + '|setup|' + m.id] = today)); // already named in that one
    }
    waiting.forEach((m) => keep[id + '|setup|' + m.id] === today || once(id + '|setup|' + m.id, 14, 'Set up ' + f + '’s ' + m.short, p.next.name + (p.when ? ' could be as early as ' + prNice_(p.when) + '.' : ' is waiting on this.')));
    p.manual.filter((m) => !m.done && m.date && !m.failed && m.id !== 'coach').forEach((m) => {
      const k = id + '|' + m.id + '|' + m.date;
      if (m.date === prAddDays_(today, 1)) once(k + '|1', 0, 'Tomorrow: ' + f + '’s ' + m.short, 'The setup steps are in Levels.');
      if (m.date === today) once(k + '|0', 0, 'Today: ' + f + '’s ' + m.short, 'Add the result in Levels when you’re done.');
      if (m.overdue) once(k + '|late', 7, 'How did ' + f + '’s ' + m.short + ' go?', 'Add the result in Levels, or pick a new date.');
    });
  });
  props.setProperty('PROMO_SENT', JSON.stringify(keep)); // anything finished drops off
  if (!notes.length) return;
  const off = evCfg_().noEval,
    to = evPeople_(ss).filter((p) => p.role === 'Manager' && off.indexOf(p.name) < 0);
  const send = notes.length > 3 ? [{ title: notes.length + ' promotion updates', body: notes.map((n) => n.title).join(' · ').slice(0, 220) }] : notes;
  to.forEach((p) => push_(ss, send.map((n, i) => ({ uid: p.id, kind: 'news', title: n.title, body: n.body, url: '?go=more:path', tag: 'promo' + i }))));
}
