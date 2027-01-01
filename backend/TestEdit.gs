/**
 * The Shop – editing the tests and the training program from the app (Training › Edit). Server 5.77.
 *
 *  - Tests and study guides live in the test results sheet (Settings › Test results sheet), on the Test questions,
 *    Study guides and Study checks tabs the test portal reads. Every shop that points at that sheet shares them.
 *  - The skill checklist is this shop's own Training items tab.
 *  - Managers change them straight away. A Lead a manager has given "Edit tests & training" (testEdit) can only send a
 *    change; nothing moves until a manager approves it.
 *  - Every change, sent or made, is a row on this shop's Training changes tab: who, what, before, after, who decided.
 *  - A Lead only opens a test they have already passed, because the editor shows the right answers.
 * One request: post({ fn: 'hr', token, call: 'edit', args: { op, … } }) → teApi_.
 */
const TE_LOG_ = 'Training changes';
const TE_LEVELS_ = ['1', '2', 'coffee', '3', '4'];
/** Where each kind of row lives. level/group/title/order/on/md are column positions (0 = first, -1 = none). */
const TE_KINDS_ = {
  q: { tab: 'Test questions', word: 'question', book: true, n: 11, level: 0, group: 2, title: 3, order: 9, on: 10, md: -1 },
  g: { tab: 'Study guides', word: 'guide section', book: true, n: 7, level: 0, group: 1, title: 3, order: 5, on: 6, md: 4 },
  c: { tab: 'Study checks', word: 'guide check', book: true, n: 9, level: 0, group: 1, title: 2, order: -1, on: 8, md: -1 },
  s: { tab: 'Training items', word: 'skill', book: false, n: 4, level: -1, group: 0, title: 1, order: 3, on: -1, md: -1 },
};
const teMgr_ = (me) => me.role === 'Manager' || isMaster_(me);
const teKey_ = (v) => String(v == null ? '' : v).trim().toLowerCase();

function teApi_(ss, me, a) {
  if (me.role === 'Shop') throw new Error('Open this on your own phone');
  if (!teMgr_(me)) needCan_(me, 'testEdit', 'Edit tests & training');
  const mgrOnly = () => {
    if (!teMgr_(me)) throw new Error('Only managers can do that');
  };
  switch (String(a.op)) {
    case 'load':
      return teLoad_(ss, me, a);
    case 'save': // a manager saves; a Lead sends it for approval
      return teMgr_(me) ? teSave_(ss, me, a) : teSuggest_(ss, me, a);
    case 'remove': // skills only: a question, section or check is hidden instead
      if (a.kind !== 's') throw new Error('Hide it instead');
      a.remove = true;
      return teMgr_(me) ? teSave_(ss, me, a) : teSuggest_(ss, me, a);
    case 'withdraw':
      return teWithdraw_(ss, me, a);
    case 'decide':
      mgrOnly();
      return teDecide_(ss, me, a);
    case 'move':
      mgrOnly();
      return teMove_(ss, me, a);
    case 'rename':
      mgrOnly();
      return teRename_(ss, me, a);
  }
  throw new Error('Unknown request');
}

/* ---------------- reading ---------------- */
function teKind_(k) {
  const K = TE_KINDS_[String(k)];
  if (!K) throw new Error("That can't be edited here");
  needFeature_(K.book ? 'tests' : 'training');
  return K;
}
function teSheet_(ss, K) {
  if (!K.book) return trTab_(ss, K.tab);
  const sh = trGradeBook_(ss).getSheetByName(K.tab);
  if (!sh) throw new Error('The ' + K.tab + ' tab is missing from the test results sheet. Close Edit and open it again.');
  return sh;
}
/** Every filled row: { r: sheet row, v: [text…] }. */
function teRows_(sh, K) {
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh
    .getRange(2, 1, last - 1, K.n)
    .getValues()
    .map((x, i) => ({ r: i + 2, v: x.map(setupStr_) }))
    .filter((x) => x.v[K.title].trim());
}
const teSort_ = (K, rows) => (K.order < 0 ? rows : rows.slice().sort((x, y) => (Number(x.v[K.order]) || 0) - (Number(y.v[K.order]) || 0) || x.r - y.r));
/** Which tests this person may open in the editor. A Lead needs to have passed it (or a later one in the same line). */
function teOpen_(ss, me) {
  const out = {};
  if (teMgr_(me)) {
    TE_LEVELS_.forEach((l) => (out[l] = true));
    return out;
  }
  const nm = (x) => teKey_(x).replace(/\s+/g, ' '),
    mine = nm(me.name),
    pass = {};
  rv_(ss, 'Tests').forEach((r) => {
    const l = (String(r[1]).match(/[?&]level=([\w-]+)/) || [])[1];
    if (!l || TE_LEVELS_.indexOf(l) < 0) return;
    pass[l] = (resultsRows_(ss, String(r[2] || '').trim() || String(r[0]).trim()) || []).some((x) => nm(x[1]) === mine && /^pass$/i.test(String(x[4]).trim()));
  });
  out['4'] = !!pass['4'];
  out['3'] = out['4'] || !!pass['3'];
  out['2'] = out['3'] || !!pass['2'];
  out['1'] = out['2'] || !!pass['1'];
  out.coffee = out['4'] || !!pass.coffee;
  return out;
}
function teTitles_(ss) {
  const t = { 1: 'Level I', 2: 'Level II', coffee: 'Coffee Knowledge', 3: 'Lead assessment', 4: 'Specialist' };
  rv_(ss, 'Tests').forEach((r) => {
    const l = (String(r[1]).match(/[?&]level=([\w-]+)/) || [])[1];
    if (l in t && String(r[0]).trim()) t[l] = String(r[0]).trim();
  });
  return t;
}
/** One view: 'tests' or 'guides' (one level at a time) or 'skills', with the changes waiting. */
function teLoad_(ss, me, a) {
  const view = /^(tests|guides|skills)$/.test(String(a.view)) ? String(a.view) : feat_('tests') ? 'tests' : 'skills',
    mgr = teMgr_(me),
    open = feat_('tests') ? teOpen_(ss, me) : {},
    titles = teTitles_(ss);
  const out = { ok: true, mgr, view, level: '', levels: TE_LEVELS_.map((k) => ({ k, name: titles[k], open: !!open[k] })), rows: {}, changes: teChanges_(ss, me, mgr), esp: {} };
  if (view === 'skills') {
    const K = teKind_('s');
    out.rows.s = teSort_(K, teRows_(teSheet_(ss, K), K));
    return out;
  }
  teKind_('q'); // the tests feature is on
  const book = trGradeBook_(ss);
  if (!['q', 'g', 'c'].every((k) => book.getSheetByName(TE_KINDS_[k].tab))) {
    // first time: the test portal copies its built-in tests and guides onto the tabs, then the app asks again
    if (String(a.made) === '1' || !tePortal_(ss, me, 'fill')) throw new Error("The tests couldn't be opened for editing. Check Settings › Test portal and Training service secret, then try again.");
    return Object.assign(out, { made: true });
  }
  let level = TE_LEVELS_.indexOf(String(a.level)) >= 0 ? String(a.level) : '';
  if (view === 'tests' && !open[level]) level = TE_LEVELS_.find((l) => open[l]) || '';
  if (view === 'guides' && !level) level = '1';
  out.level = level;
  (view === 'tests' ? ['q'] : ['g', 'c']).forEach((k) => {
    const K = TE_KINDS_[k];
    out.rows[k] = level ? teSort_(K, teRows_(book.getSheetByName(K.tab), K).filter((x) => teKey_(x.v[0]) === level)) : [];
  });
  if (view === 'guides') {
    const e = trEspresso_(ss),
      t = String(e.time || '').split('–');
    if (e.dose) out.esp = { 'esp:dose': e.dose, 'esp:time': e.time, 'esp:lo': t[0] || '', 'esp:hi': t[1] || '', 'esp:yield': e.yield, 'esp:fastEx': t[0] ? String(Math.max(1, t[0] - 3)) : '', 'esp:slowEx': t[1] ? String(+t[1] + 5) : '' };
  }
  return out;
}
/** Asks the test portal to fill its tabs ('fill') or show an edit right away ('fresh'). True when it did. */
function tePortal_(ss, me, what) {
  try {
    const url = trainingUrl_(ss, me);
    if (!url) return false;
    const r = UrlFetchApp.fetch(url + '&do=' + what, { muteHttpExceptions: true, followRedirects: true });
    return !!JSON.parse(r.getContentText()).ok;
  } catch (e) {
    console.warn('test portal ' + what + ': ' + e);
    return false;
  }
}

/* ---------------- the Training changes tab ---------------- */
// ID, Sent, From, What, Where, Title, Kind, Row, Was, Proposed, Note, Status, Decided by, Decided at, Reply
function teChanges_(ss, me, mgr) {
  const sh = ss.getSheetByName(TE_LOG_);
  if (!sh || sh.getLastRow() < 2) return [];
  const last = sh.getLastRow(),
    tz = ss.getSpreadsheetTimeZone(),
    st = sh.getRange(2, 1, last - 1, 15).getValues();
  return st
    .filter((r) => String(r[0]).trim() && (mgr ? String(r[11]) === 'Waiting' : String(r[2]) === me.name && String(r[11]) !== 'Saved'))
    .slice(mgr ? 0 : -15)
    .map((r) => ({
      id: String(r[0]),
      sent: r[1] instanceof Date ? r[1].toISOString() : String(r[1]),
      from: String(r[2]),
      what: String(r[3]),
      where: String(r[4]),
      title: String(r[5]),
      kind: String(r[6]),
      r: Number(r[7]) || 0,
      was: setupJson_(r[8]),
      v: setupJson_(r[9]),
      note: String(r[10] || ''),
      status: String(r[11]),
      by: String(r[12] || ''),
      at: r[13] instanceof Date ? Utilities.formatDate(r[13], tz, 'MMM d') : '',
      reply: String(r[14] || ''),
    }))
    .reverse();
}
/** How many changes wait on a manager (the Training badge and Today). Kept until the tab changes. */
function teWaiting_(ss) {
  const c = CACHE_(),
    k = 'TEW:' + gen_(TE_LOG_),
    hit = c.get(k);
  if (hit !== null && hit !== undefined) return Number(hit);
  const sh = ss.getSheetByName(TE_LOG_),
    last = sh ? sh.getLastRow() : 0,
    n = last < 2 ? 0 : sh.getRange(2, 12, last - 1, 1).getValues().filter((x) => String(x[0]) === 'Waiting').length;
  c.put(k, String(n), 600);
  return n;
}
function teLog_(ss, me, e) {
  const sh = ss.getSheetByName(TE_LOG_) || (buildTab_(ss, TE_LOG_), ss.getSheetByName(TE_LOG_)),
    row = sh.getLastRow() + 1,
    id = Utilities.getUuid().slice(0, 8),
    done = e.status !== 'Waiting';
  sh.getRange(row, 3, 1, 10).setNumberFormat('@');
  sh.getRange(row, 1, 1, 15).setValues([[id, new Date(), me.name, e.what, e.where, String(e.title).slice(0, 300), e.kind, e.r || '', e.was ? JSON.stringify(e.was) : '', e.v ? JSON.stringify(e.v) : '', e.note || '', e.status, done ? me.name : '', done ? new Date() : '', '']]);
  dirty_(TE_LOG_);
  return id;
}

/* ---------------- checking and writing ---------------- */
/** The row as it will be written, or an error in plain words. cur: the row it replaces (null for a new one). */
function teCheck_(k, v, cur, me, ss) {
  const K = TE_KINDS_[k],
    o = [];
  for (let i = 0; i < K.n; i++) o.push(String((v || [])[i] == null ? '' : v[i]).replace(/\r/g, '').trim());
  o.forEach((x, i) => {
    if (x.charAt(0) === '=') throw new Error("Text can't start with an = sign");
    if (i !== K.md && x.length > 1500) throw new Error("That's too long. Keep each box under 1,500 characters");
  });
  if (K.md >= 0 && o[K.md].length > 15000) throw new Error('This section is too long. Split it into two sections');
  if (K.level >= 0) {
    o[0] = cur ? cur[0] : teKey_(o[0]);
    if (TE_LEVELS_.indexOf(teKey_(o[0])) < 0) throw new Error('Pick a test first');
  }
  if (!o[K.group]) throw new Error(k === 'g' || k === 'c' ? 'Pick a chapter' : 'Give it a section');
  if (!o[K.title]) throw new Error(k === 'q' || k === 'c' ? 'Write the question' : k === 'g' ? 'Give the section a title' : 'Name the skill');
  if (K.on >= 0) o[K.on] = o[K.on] === 'FALSE' ? 'FALSE' : 'TRUE';
  if (k === 'g' && !o[4]) throw new Error('Write something in the section first');
  if (k === 'q' || k === 'c') {
    const at = k === 'q' ? 4 : 3;
    if (k === 'q' && teKey_(o[0]) === '3') [4, 5, 6, 7].forEach((i) => (o[i] = '')); // the Lead test is written answers
    else {
      const wrong = [1, 2, 3].map((i) => o[at + i]).filter(Boolean),
        all = [o[at]].concat(wrong).map((x) => x.toLowerCase().replace(/\s+/g, ' '));
      if (!o[at]) throw new Error('Write the right answer');
      if (!wrong.length) throw new Error('Write at least one wrong answer');
      if (new Set(all).size !== all.length) throw new Error('Two of the answers are the same');
      [1, 2, 3].forEach((i) => (o[at + i] = wrong[i - 1] || ''));
    }
  }
  if (k === 'q') {
    o[1] = cur ? cur[1] : teKey_(o[0]) + '-x' + Utilities.getUuid().slice(0, 6); // never one of the built-in IDs, which carry the recipe links
    const link = cur ? cur[8] : '';
    o[8] = /^yes/i.test(link) && /^off/i.test(o[8]) ? link.replace(/^yes/i, 'Off') : /^off/i.test(link) && /^yes/i.test(o[8]) ? link.replace(/^off/i, 'Yes') : link;
  }
  if (K.order >= 0) o[K.order] = cur ? cur[K.order] : '';
  return o;
}
/** Two versions of a row match when everything but its place in the order does. */
const teSame_ = (K, a, b) => !!a && !!b && a.every((x, i) => i === K.order || String(x).trim() === String(b[i] == null ? '' : b[i]).trim());
/** The row someone was looking at: at its old place, or wherever it has moved to since. */
function teFind_(K, rows, r, was) {
  const hit = rows.find((x) => x.r === r && teSame_(K, x.v, was)) || rows.find((x) => teSame_(K, x.v, was));
  if (!hit) throw new Error('This was changed after you opened it. Close it, open it again and redo your change.');
  return hit;
}
function teCells_(K, v) {
  return v.map((x, i) => (i === K.on ? x !== 'FALSE' : i === K.order ? (x === '' ? '' : Number(x) || 0) : x));
}
/** Writes one change. Call inside the lock. Returns { was, v, r }. */
function teWrite_(ss, me, k, a) {
  const K = TE_KINDS_[k],
    sh = teSheet_(ss, K),
    rows = teRows_(sh, K),
    cur = Number(a.r) ? teFind_(K, rows, Number(a.r), a.was) : null;
  if (a.remove) {
    if (!cur) throw new Error("That's already gone");
    if (rows.length < 2) throw new Error('Keep at least one skill on the checklist');
    sh.deleteRow(cur.r);
    if (!K.book) dirty_(K.tab);
    return { was: cur.v, v: null, r: cur.r };
  }
  const v = teCheck_(k, a.v, cur && cur.v, me, ss),
    lv = K.level >= 0 ? teKey_(v[0]) : '',
    peers = teSort_(K, rows.filter((x) => K.level < 0 || teKey_(x.v[0]) === lv));
  if (k === 's' && peers.some((x) => (!cur || x.r !== cur.r) && teKey_(x.v[1]) === teKey_(v[1]))) throw new Error('There is already a skill called ' + v[1]);
  if (k === 'c' && !teRows_(teSheet_(ss, TE_KINDS_.g), TE_KINDS_.g).some((x) => teKey_(x.v[0]) === lv && x.v[1].trim() === v[1])) throw new Error('There is no chapter called ' + v[1]);
  if (cur && K.on >= 0 && k !== 'c' && v[K.on] === 'FALSE' && !peers.some((x) => x.r !== cur.r && x.v[K.on] !== 'FALSE')) throw new Error("That's the only one left, so it can't be hidden");
  let row = cur ? cur.r : sh.getLastRow() + 1;
  if (K.order >= 0 && (!cur || cur.v[K.group].trim() !== v[K.group])) {
    // new, or moved to another section: goes last in its section
    const P = peers.filter((x) => !cur || x.r !== cur.r),
      n = (x) => Number(x.v[K.order]) || 0;
    let i = P.length - 1;
    while (i >= 0 && P[i].v[K.group].trim() !== v[K.group]) i--;
    if (i < 0) i = P.length - 1;
    const lo = i >= 0 ? n(P[i]) : 0;
    v[K.order] = String(i >= 0 && P[i + 1] && n(P[i + 1]) > lo ? (lo + n(P[i + 1])) / 2 : lo + 1);
  }
  const rg = sh.getRange(row, 1, 1, K.n);
  for (let i = 0; i < K.n; i++) if (i !== K.on && i !== K.order) sh.getRange(row, i + 1).setNumberFormat('@'); // or "18%" becomes 0.18
  rg.setValues([teCells_(K, v)]);
  rg.setWrap(true).setVerticalAlignment('top');
  if (k === 's' && cur && cur.v[1].trim() !== v[1]) {
    // trainees' check-offs are kept under the skill's name, so they follow a rename
    const lg = trTab_(ss, 'Training log'),
      n = lg.getLastRow() - 1;
    if (n > 0) {
      const c2 = lg.getRange(2, 2, n, 1),
        x = c2.getValues();
      let hit = false;
      x.forEach((y) => {
        if (String(y[0]).trim() === cur.v[1].trim()) {
          y[0] = v[1];
          hit = true;
        }
      });
      if (hit) c2.setValues(x);
      dirty_('Training log');
    }
  }
  if (!K.book) dirty_(K.tab);
  return { was: cur ? cur.v : null, v, r: row };
}
function teWhat_(k, was, v) {
  const K = TE_KINDS_[k],
    hid = (x) => K.on >= 0 && x && x[K.on] === 'FALSE';
  return (!v ? 'Remove ' : !was ? 'Add ' : hid(v) && !hid(was) ? 'Hide ' : hid(was) && !hid(v) ? 'Show ' : 'Change ') + K.word;
}
function teWhere_(ss, k, v) {
  const K = TE_KINDS_[k];
  return (K.level >= 0 ? teTitles_(ss)[teKey_(v[0])] || '' : 'Skill checklist') + ' › ' + v[K.group];
}
function teLocked_(fn) {
  const lock = LOCK_();
  lock.waitLock(20000);
  try {
    return fn();
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}
/** After a change: the portal shows it, and the person gets the screen they were on. */
function teAfter_(ss, me, K, a, note) {
  if (K && K.book) tePortal_(ss, me, 'fresh');
  return Object.assign(teLoad_(ss, me, { view: a.view, level: a.level }), { note: note || '' });
}
function teSave_(ss, me, a) {
  const k = String(a.kind),
    K = teKind_(k);
  const w = teLocked_(() => {
    const w = teWrite_(ss, me, k, a),
      ref = w.v || w.was;
    teLog_(ss, me, { what: teWhat_(k, w.was, w.v), where: teWhere_(ss, k, ref), title: ref[K.title], kind: k, r: w.r, was: w.was, v: w.v, status: 'Saved' });
    return w;
  });
  return teAfter_(ss, me, K, a, w.v ? 'Saved' : 'Removed');
}

/* ---------------- Leads send, managers decide ---------------- */
function teSuggest_(ss, me, a) {
  const k = String(a.kind),
    K = teKind_(k),
    sh = teSheet_(ss, K),
    cur = Number(a.r) ? teFind_(K, teRows_(sh, K), Number(a.r), a.was) : null,
    v = a.remove ? null : teCheck_(k, a.v, cur && cur.v, me, ss),
    ref = v || (cur && cur.v);
  if (!ref) throw new Error("That's already gone");
  if (k === 'q' && !teOpen_(ss, me)[teKey_(ref[0])]) throw new Error('Pass this test yourself before you edit it');
  if (cur && v && teSame_(K, cur.v, v)) throw new Error('Nothing changed');
  if (k === 's' && v && teRows_(sh, K).some((x) => (!cur || x.r !== cur.r) && teKey_(x.v[1]) === teKey_(v[1]))) throw new Error('There is already a skill called ' + v[1]);
  const what = teWhat_(k, cur && cur.v, v),
    where = teWhere_(ss, k, ref);
  teLocked_(() => teLog_(ss, me, { what, where, title: ref[K.title], kind: k, r: cur ? cur.r : '', was: cur && cur.v, v, note: clean_(String(a.note || ''), 300), status: 'Waiting' }));
  try {
    push_(
      ss,
      vals_(ss.getSheetByName('Users'))
        .filter((u) => role_(u[1]) === 'Manager' && truthy_(u[3]) && String(u[6]))
        .map((u) => ({ uid: String(u[6]), kind: 'schedule', title: first_(me.name) + ' sent a training change to approve', body: what + ' · ' + where, url: '?go=tests:edit', tag: 'techg' }))
    );
  } catch (e) {}
  return Object.assign(teLoad_(ss, me, { view: a.view, level: a.level }), { note: 'Sent to a manager to approve' });
}
function teLogRow_(ss, id) {
  const sh = ss.getSheetByName(TE_LOG_),
    v = sh ? vals_(sh) : [],
    i = v.findIndex((r) => String(r[0]) === String(id));
  if (i < 0 || String(v[i][11]) !== 'Waiting') throw new Error('That change was already handled');
  return { sh, at: i + 2, v: v[i] };
}
function teWithdraw_(ss, me, a) {
  teLocked_(() => {
    const L = teLogRow_(ss, a.id);
    if (String(L.v[2]) !== me.name) throw new Error("That isn't your change");
    L.sh.getRange(L.at, 12, 1, 3).setValues([['Withdrawn', me.name, new Date()]]);
    dirty_(TE_LOG_);
  });
  return Object.assign(teLoad_(ss, me, { view: a.view, level: a.level }), { note: 'Withdrawn' });
}
/** ok: '1' approve, '0' don't. v: the manager's own wording, when they edited it first. */
function teDecide_(ss, me, a) {
  const ok = String(a.ok) === '1',
    reply = clean_(String(a.reply || ''), 300);
  let K = null;
  const s = teLocked_(() => {
    const L = teLogRow_(ss, a.id),
      k = String(L.v[6]);
    K = teKind_(k);
    if (ok) {
      const was = setupJson_(L.v[8]),
        prop = setupJson_(L.v[9]);
      let w;
      try {
        w = teWrite_(ss, me, k, prop || a.v ? { r: was ? Number(L.v[7]) || 1 : 0, was, v: a.v || prop } : { r: Number(L.v[7]) || 1, was, remove: true });
      } catch (e) {
        throw new Error(/changed after you opened/.test(String(e.message)) ? "This was changed after it was sent, so it can't be approved as it is. Make the change yourself, or don't approve it." : e.message);
      }
      if (w.v) L.sh.getRange(L.at, 10).setValue(JSON.stringify(w.v)); // what went in, if the manager reworded it
    }
    L.sh.getRange(L.at, 12, 1, 4).setValues([[ok ? 'Approved' : 'Not approved', me.name, new Date(), reply]]);
    dirty_(TE_LOG_);
    return L.v;
  });
  try {
    const u = vals_(ss.getSheetByName('Users')).find((x) => String(x[0]).trim() === String(s[2]).trim());
    if (u && String(u[6])) push_(ss, [{ uid: String(u[6]), kind: 'schedule', title: 'Training change ' + (ok ? 'approved' : 'not approved'), body: s[3] + ' · ' + s[4] + (reply ? ' — ' + reply.slice(0, 120) : ''), url: '?go=tests:edit', tag: 'techg-' + s[0] }]);
  } catch (e) {}
  return teAfter_(ss, me, ok ? K : null, a, ok ? 'Approved. It’s live now' : 'Not approved');
}

/* ---------------- managers: order and names ---------------- */
/** Moves a row one place up or down inside its section. */
function teMove_(ss, me, a) {
  const k = String(a.kind),
    K = teKind_(k);
  if (K.order < 0) throw new Error("These can't be put in order");
  teLocked_(() => {
    const sh = teSheet_(ss, K),
      all = teRows_(sh, K),
      me1 = teFind_(K, all, Number(a.r), a.was),
      L = teSort_(K, all.filter((x) => K.level < 0 || teKey_(x.v[0]) === teKey_(me1.v[0]))),
      i = L.indexOf(me1),
      step = String(a.dir) === 'up' ? -1 : 1;
    let j = i + step;
    while (L[j] && L[j].v[K.group].trim() !== me1.v[K.group].trim()) j += step;
    if (!L[j]) return;
    L[i] = L[j];
    L[j] = me1;
    const last = sh.getLastRow(),
      rg = sh.getRange(2, K.order + 1, last - 1, 1),
      col = rg.getValues();
    L.forEach((x, n) => (col[x.r - 2][0] = n + 1));
    rg.setValues(col);
    if (!K.book) dirty_(K.tab);
    teLog_(ss, me, { what: 'Move ' + K.word + ' ' + (step < 0 ? 'up' : 'down'), where: teWhere_(ss, k, me1.v), title: me1.v[K.title], kind: k, r: me1.r, status: 'Saved' });
  });
  return teAfter_(ss, me, K, a, '');
}
/** Renames a chapter (its guide sections and its checks), a test section or a checklist section. */
function teRename_(ss, me, a) {
  const k = String(a.kind) === 'c' ? 'g' : String(a.kind),
    K = teKind_(k),
    from = String(a.from || '').trim(),
    to = String(a.to || '').trim().slice(0, 200);
  if (!to || to.charAt(0) === '=') throw new Error('Type the new name');
  if (to === from) return teLoad_(ss, me, a);
  teLocked_(() => {
    const mine = (X, x) => X.level < 0 || teKey_(x.v[0]) === teKey_(a.level);
    if (teRows_(teSheet_(ss, K), K).some((x) => mine(K, x) && x.v[K.group].trim() === to)) throw new Error('There is already one called ' + to);
    let n = 0;
    (k === 'g' ? ['g', 'c'] : [k]).forEach((kk) => {
      const X = TE_KINDS_[kk],
        sh = teSheet_(ss, X);
      teRows_(sh, X)
        .filter((x) => mine(X, x) && x.v[X.group].trim() === from)
        .forEach((x) => {
          sh.getRange(x.r, X.group + 1).setNumberFormat('@').setValue(to);
          n++;
        });
      if (!X.book) dirty_(X.tab);
    });
    if (!n) throw new Error("That's gone. Close Edit and open it again");
    teLog_(ss, me, { what: 'Rename ' + (k === 'g' ? 'chapter' : 'section'), where: K.level >= 0 ? teTitles_(ss)[teKey_(a.level)] : 'Skill checklist', title: from + ' → ' + to, kind: k, status: 'Saved' });
  });
  return teAfter_(ss, me, K, a, 'Renamed');
}
