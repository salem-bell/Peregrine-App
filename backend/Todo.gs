/**
 * The Shop – To-dos and projects (server 5.78+), for the shops. The roastery has its own projects (Roastery.gs).
 *
 * To-dos: one line of work with who, when and how urgent. On its own, or part of a project. Can repeat.
 * Projects: an owner, people, a due date, to-dos and a log of updates.
 *
 * Who sees what (checked here, never only in the app):
 *   - a to-do someone writes for themselves, outside a project, is theirs alone. Managers don't see it either.
 *   - a to-do given to someone is seen by both of them and by managers.
 *   - a project, with everything in it, is seen by managers, its owner, the people on it and anyone with a to-do in it.
 * Managers, and Leads with the "projects" permission, start projects and give to-dos to other people.
 *
 * The app makes the IDs, so a save sent twice after bad Wi-Fi lands once.
 */
const TD_COLS_ = ['id', 't', 'who', 'due', 'pri', 'proj', 'note', 'rep', 'by', 'added', 'done', 'at', 'next'];
const PJ_COLS_ = ['id', 'name', 'owner', 'people', 'due', 'goal', 'wait', 'by', 'added', 'done'];
const TD_PRI_ = ['Urgent', 'High', 'Soon'];
const TD_REP_ = ['Every day', 'Every week', 'Every 2 weeks', 'Every month'];
const TD_KEEP_ = 14; // days a finished to-do stays in the app. The sheet keeps them all

const tdGive_ = (me) => me.role === 'Manager' || can_(me, 'projects');
function tdObj_(cols, r, tz) {
  const o = {};
  cols.forEach((k, i) => (o[k] = k === 'due' || (k === 'done' && cols === PJ_COLS_) ? ymd_(r[i], tz) : k === 'added' || k === 'at' ? toIso_(r[i]) : String(r[i] == null ? '' : r[i]).trim()));
  if (o.people !== undefined) o.people = splitList_(o.people);
  return o;
}
const tdAll_ = (rows, cols, tz) => rows.filter((r) => String(r[0]).trim() && String(r[1]).trim()).map((r) => tdObj_(cols, r, tz));
/** The projects this person is part of. */
function pjSees_(me, p, tasks) {
  return me.role === 'Manager' || p.owner === me.name || p.by === me.name || p.people.indexOf(me.name) >= 0 || tasks.some((t) => t.proj === p.id && t.who === me.name);
}
/** projs: the projects this person sees, as { id: true }. */
function tdSees_(me, t, projs) {
  if (t.who === me.name || t.by === me.name) return true;
  if (t.proj && projs[t.proj]) return true;
  return me.role === 'Manager' && t.who !== t.by && !t.proj;
}
/** What the app gets: open to-dos, recently finished ones, and projects with their updates. */
function todoFor_(ss, me) {
  const tz = ss.getSpreadsheetTimeZone(),
    get = (n, c) => (ss.getSheetByName(n) ? tdAll_(rv_(ss, n), c, tz) : []),
    all = get('To-dos', TD_COLS_),
    since = new Date(Date.now() - TD_KEEP_ * 864e5).toISOString(),
    old = Utilities.formatDate(new Date(Date.now() - 90 * 864e5), tz, 'yyyy-MM-dd'),
    projs = get('Shop projects', PJ_COLS_).filter((p) => (!p.done || p.done >= old) && pjSees_(me, p, all)),
    mine = {};
  projs.forEach((p) => (mine[p.id] = true));
  const notes = {};
  if (projs.length && ss.getSheetByName('Project updates'))
    rv_(ss, 'Project updates', 600).forEach((r) => {
      const id = String(r[0]).trim();
      if (mine[id] && r[3]) (notes[id] = notes[id] || []).push({ at: toIso_(r[1]), by: String(r[2] || ''), text: String(r[3]) });
    });
  projs.forEach((p) => (p.log = (notes[p.id] || []).slice(-30).reverse()));
  return {
    tasks: all.filter((t) => tdSees_(me, t, mine) && (!t.done || t.at >= since || mine[t.proj])),
    projects: projs,
  };
}

/** The next time a repeating to-do is due: the first one after today. rep for months is "Every month (31)", so the 31st survives February. */
function tdNext_(due, rep, today) {
  const m = /^Every month(?: \((\d+)\))?/.exec(rep),
    step = { 'Every day': 1, 'Every week': 7, 'Every 2 weeks': 14 }[rep];
  if (!m && !step) return '';
  let d = due || today,
    n = 0;
  do {
    if (m) {
      const [y, mo] = d.split('-').map(Number),
        ny = mo === 12 ? y + 1 : y,
        nm = mo === 12 ? 1 : mo + 1,
        last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
      d = ny + '-' + pad_(nm) + '-' + pad_(Math.min(last, Number(m[1]) || Number(due.slice(8))));
    } else d = addDays_(d, step);
  } while (d <= today && ++n < 2000);
  return d;
}

/** Every to-do and project change (called from act_, which holds the lock). tab() makes a missing tab and marks it changed. */
function todoAct_(ss, me, A, p, tab, today, audit) {
  const tz = ss.getSpreadsheetTimeZone(),
    give = tdGive_(me),
    M = me.role === 'Manager',
    names = vals_(ss.getSheetByName('Users'))
      .filter((r) => String(r[0]).trim() && truthy_(r[3]) && !isShop_(r))
      .map((r) => String(r[0]).trim()),
    id = String(p.id || ''),
    day = (v) => {
      if (!v) return '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) throw new Error('Check the date');
      return String(v);
    },
    person = (v, was) => {
      const n = String(v || '').trim();
      if (names.indexOf(n) < 0 && n !== was) throw new Error('Pick someone on the team');
      return n;
    },
    sheet = (n, cols) => {
      const sh = tab(n),
        rows = vals_(sh);
      return { sh, rows, objs: rows.map((r) => tdObj_(cols, r, tz)), at: (x) => rows.findIndex((r) => String(r[0]).trim() === x) };
    },
    put = (S, cols, o, i) => {
      // plain text, so a to-do called "3/4" doesn't turn into a date
      const row = cols.map((k) => (k === 'people' ? o.people.join(', ') : o[k] === undefined ? '' : o[k])),
        at = i >= 0 ? i + 2 : S.sh.getLastRow() + 1;
      if (at > S.sh.getMaxRows()) S.sh.insertRowsAfter(S.sh.getMaxRows(), 50);
      const r = S.sh.getRange(at, 1, 1, cols.length);
      r.setNumberFormats([cols.map((k) => (k === 'added' || k === 'at' ? 'M/d/yyyy h:mm am/pm' : '@'))]);
      r.setValues([row.map((v, n) => ((cols[n] === 'added' || cols[n] === 'at') && v ? new Date(v) : v))]);
    },
    text = (v, max) => String(v == null ? '' : v).trim().slice(0, max),
    nice = (d) => Utilities.formatDate(atLocal_(d, '12:00', tz), tz, 'EEE, MMM d'),
    tell = (name, title, body, url) => {
      if (!name || name === me.name) return;
      const u = vals_(ss.getSheetByName('Users')).find((r) => String(r[0]).trim() === name && truthy_(r[3]));
      if (u && u[6])
        AFTER_.push(() => {
          try {
            push_(ss, [{ uid: String(u[6]), kind: 'todo', title, body, url, tag: 'todo-' + id }]);
          } catch (e) {}
        });
    };
  if (!/^[a-z0-9]{6,20}$/.test(id)) throw new Error('That didn’t come through. Try again');
  const T = sheet('To-dos', TD_COLS_),
    P = sheet('Shop projects', PJ_COLS_),
    sees = (x) => pjSees_(me, x, T.objs),
    projOf = (x) => {
      const o = P.objs.find((y) => y.id === x);
      if (!o || !sees(o)) throw new Error('That project isn’t there any more');
      return o;
    },
    runs = (o) => M || (give && (o.owner === me.name || o.by === me.name)); // who can change a project itself

  if (/^td/.test(A)) {
    const i = T.at(id),
      was = i >= 0 ? T.objs[i] : null,
      wasProj = was && was.proj ? P.objs.find((y) => y.id === was.proj) : null;
    if (was && !tdSees_(me, was, wasProj && sees(wasProj) ? { [wasProj.id]: true } : {})) throw new Error('That to-do isn’t there any more');
    const edits = was && (was.by === me.name || (M && (was.who !== was.by || was.proj)) || (wasProj && runs(wasProj)));

    if (A === 'tdTick') {
      if (!was) throw new Error('That to-do was deleted');
      const on = p.done === '1';
      if (on === !!was.done) return { id }; // someone else got there first, or this is a second send
      if (was.who !== me.name && !edits) throw new Error('That one is ' + first_(was.who) + '’s');
      const o = Object.assign({}, was, { done: on ? me.name : '', at: on ? new Date().toISOString() : '', next: '' });
      if (on && was.rep) {
        const nx = String(p.next || '');
        if (/^[a-z0-9]{6,20}$/.test(nx) && T.at(nx) < 0) {
          put(T, TD_COLS_, Object.assign({}, was, { id: nx, due: tdNext_(was.due, was.rep, today), added: new Date().toISOString(), done: '', at: '', next: '' }), -1);
          o.next = nx;
        }
      }
      put(T, TD_COLS_, o, i);
      if (!on && was.next) {
        // undone: take back the next one it made, unless that's been done too
        const k = T.at(was.next);
        if (k >= 0 && !T.objs[k].done) T.sh.deleteRow(k + 2);
      }
      if (on && was.by !== me.name) tell(was.by, first_(me.name) + ' finished a to-do', was.t, was.proj ? '?go=more:projects:' + was.proj : '?go=more:teamtodo');
      return { id };
    }
    if (A === 'tdDel') {
      if (!was) return;
      if (!edits) throw new Error('Only ' + first_(was.by) + ' or a manager can delete that');
      T.sh.deleteRow(i + 2);
      if (was.who !== was.by || was.proj) audit('Deleted to-do: ' + was.t + ' (' + was.who + ')');
      return;
    }
    if (A === 'tdSave') {
      if (was && !edits) throw new Error('Only ' + first_(was.by) + ' or a manager can change that');
      const t = text(p.t, 200),
        who = person(p.who || me.name, was && was.who),
        proj = String(p.proj || '');
      if (!t) throw new Error('What needs doing?');
      if (who !== me.name && !give && !(was && was.who === who)) throw new Error('Ask a manager to give that to ' + first_(who));
      if (proj && !(was && was.proj === proj)) projOf(proj);
      let due = day(p.due),
        rep = TD_REP_.indexOf(String(p.rep || '')) >= 0 ? String(p.rep) : '';
      if (rep && !due) due = today;
      if (rep === 'Every month') {
        // an edit that leaves the date alone keeps the day of the month it started on
        const kept = was && was.due === due && /\((\d+)\)/.exec(was.rep);
        rep += ' (' + (kept ? kept[1] : Number(due.slice(8))) + ')';
      }
      const o = Object.assign(was ? Object.assign({}, was) : { id, by: me.name, added: new Date().toISOString(), done: '', at: '', next: '' }, {
        t,
        who,
        due,
        pri: TD_PRI_.indexOf(String(p.pri || '')) >= 0 ? String(p.pri) : '',
        proj,
        note: text(p.note, 1000),
        rep,
      });
      put(T, TD_COLS_, o, i);
      if (!was || was.who !== who) tell(who, 'To-do from ' + first_(me.name), t + (due ? ', due ' + (due === today ? 'today' : nice(due)) : ''), '?go=more:todo');
      return { id };
    }
  }

  const i = P.at(id),
    was = i >= 0 ? P.objs[i] : null;
  if (was && !sees(was)) throw new Error('That project isn’t there any more');
  if (A === 'pjSave') {
    if (!give) throw new Error('Ask a manager to start a project');
    if (was && !runs(was)) throw new Error('Only the owner or a manager can change that project');
    const name = text(p.name, 120),
      owner = person(p.owner || me.name, was && was.owner);
    if (!name) throw new Error('Give the project a name');
    const people = splitList_(p.people).filter((n, k, l) => (names.indexOf(n) >= 0 || (was && was.people.indexOf(n) >= 0)) && n !== owner && l.indexOf(n) === k);
    put(P, PJ_COLS_, Object.assign(was ? Object.assign({}, was) : { id, by: me.name, added: new Date().toISOString(), done: '' }, { name, owner, people, due: day(p.due), goal: text(p.goal, 1000), wait: text(p.wait, 200) }), i);
    people.concat(owner).forEach((n) => {
      if (!was || (was.owner !== n && was.people.indexOf(n) < 0)) tell(n, first_(me.name) + (n === owner ? ' gave you a project' : ' added you to a project'), name, '?go=more:projects:' + id);
    });
    return { id };
  }
  if (!was) {
    if (A === 'pjDel') return;
    throw new Error('That project was deleted');
  }
  if (A === 'pjNote') {
    const s = text(p.text, 1000);
    if (!s) throw new Error('Type the update first');
    const N = tab('Project updates');
    if (N.getLastRow() >= N.getMaxRows()) N.insertRowsAfter(N.getMaxRows(), 50);
    const r = N.getRange(N.getLastRow() + 1, 1, 1, 4);
    r.setNumberFormats([['@', 'M/d/yyyy h:mm am/pm', '@', '@']]);
    r.setValues([[id, new Date(), me.name, s]]);
    return { id };
  }
  if (!runs(was)) throw new Error('Only the owner or a manager can do that');
  if (A === 'pjDone') {
    put(P, PJ_COLS_, Object.assign({}, was, { done: p.done === '1' ? today : '', wait: p.done === '1' ? '' : was.wait }), i);
    return { id };
  }
  if (A === 'pjDel') {
    for (let k = T.objs.length - 1; k >= 0; k--) if (T.objs[k].proj === id) T.sh.deleteRow(k + 2);
    P.sh.deleteRow(i + 2);
    audit('Deleted project: ' + was.name + ' and its to-dos');
    return;
  }
  throw new Error('Unknown request');
}

/** Once a morning, from the 15-minute trigger: one notification per person with something due today. */
function todoTick_(ss) {
  if (!feat_('todo') || roHome_() || !ss.getSheetByName('To-dos')) return;
  const tz = ss.getSpreadsheetTimeZone(),
    now = new Date(),
    hour = Number(Utilities.formatDate(now, tz, 'HH')),
    today = Utilities.formatDate(now, tz, 'yyyy-MM-dd'),
    props = PROPS_();
  if (hour < 8 || hour > 12 || props.getProperty('TODO_DAY') === today) return;
  props.setProperty('TODO_DAY', today);
  const ps = ss.getSheetByName('Shop projects'),
    over = ps ? tdAll_(vals_(ps), PJ_COLS_, tz).filter((x) => x.done).map((x) => x.id) : []; // finished projects don't remind anyone
  const open = tdAll_(vals_(ss.getSheetByName('To-dos')), TD_COLS_, tz).filter((t) => !t.done && t.due && t.due <= today && over.indexOf(t.proj) < 0),
    out = [];
  vals_(ss.getSheetByName('Users')).forEach((u) => {
    const n = String(u[0]).trim(),
      mine = open.filter((t) => t.who === n),
      due = mine.filter((t) => t.due === today),
      late = mine.length - due.length;
    if (!n || !u[6] || !truthy_(u[3]) || !due.length) return; // late ones alone don't nag: they're on Today in the app
    out.push({
      uid: String(u[6]),
      kind: 'todo',
      title: due.length === 1 ? 'Due today: ' + due[0].t : due.length + ' to-dos due today',
      body: (due.length > 1 ? due.slice(0, 3).map((t) => t.t).join(', ') : '') + (late ? (due.length > 1 ? '. ' : '') + late + ' overdue' : ''),
      url: '?go=more:todo',
      tag: 'todo-day',
    });
  });
  if (out.length) push_(ss, out);
}
