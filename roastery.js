/* The Shop – Roastery & wholesale screens (server: backend/Roastery.gs, feature switch "roastery").
   app.js loads this file only at a location where the switch is on, so café phones never download it. It uses app.js's own
   helpers (esc, post, render, sheet, nlTile…) and hands back window.RO, which app.js asks for its screens:
   tabs() the phone bar · view() Wholesale, Calendar, Projects and the ro-… pages · today() · sheet() pop-ups.
   Every change goes through go(): it shows at the tap, is sent in order, and the server's answer replaces the guess. */
'use strict';
window.RO = (() => {
  let D = stashGet('ro'),
    at = 0,
    busyN = 0,
    chain = Promise.resolve(),
    loadErr = '',
    loading = false,
    draft = null, // the clock-out log being filled in
    pass = false; // the log is done: let the clock-out through
  const S = { sub: 'pros', by: 'place', pb: 'place', q: '', cd: '', cm: 0, ck: 'all', span: 7, open: '' };
  const E = esc,
    M = () => mgr(),
    L = () => lead(),
    me = () => data.me.name,
    today = () => T(),
    nid = () => 'x' + (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).slice(-13).padStart(13, '0'),
    diff = (d) => Math.round((pd(d) - pd(today())) / 864e5),
    when = (d) => (d ? dayName(d) : 'No date'),
    hm = (n) => {
      n = Math.round(n);
      const h = Math.floor(n / 60);
      return ((h ? h + 'h ' : '') + (n % 60 || !h ? (n % 60) + 'm' : '')).trim();
    },
    people = () => (data.people || []).filter((p) => p.role !== 'Shop').map((p) => p.name),
    acc = (id) => (D.accounts || []).find((x) => x.id === id),
    accName = (id) => (acc(id) || {}).name || (D.names || {})[id] || '',
    proj = (id) => D.projects.find((x) => x.id === id),
    isLead = (a) => a.status === 'Lead' || a.status === 'Client',
    lastStage = () => D.stages.length - 1,
    stageOf = (a) => D.stages[a.stage] || D.stages[0],
    btn = (act, label, x, cls) =>
      `<button type="button" class="btn ${cls || ''}" data-ro="${act}" ${x || ''}>${label}</button>`,
    chip = (act, v, label, on, x) =>
      `<button type="button" class="ro-chip" data-ro="${act}" data-rv="${E(v)}" aria-pressed="${!!on}" ${x || ''}>${label}</button>`;

  /* ----- talking to the sheet ----- */
  function take(r) {
    D = r;
    at = Date.now();
    loadErr = '';
    stashPut('ro', D);
  }
  async function pull(force) {
    if (loading || busyN || (!force && D && Date.now() - at < 60000)) return;
    loading = true;
    try {
      const r = await post({ fn: 'roastery', token: TOKEN, call: 'load' });
      if (!busyN) take(r);
    } catch (e) {
      const m = String(e.message || e);
      if (/^signin/.test(m)) return signOut(m.replace(/^signin:\s*/, ''));
      loadErr = m === 'timeout' ? 'The server took too long.' : m;
      at = Date.now() - 45000; // try again in 15 seconds, not on every redraw
    } finally {
      loading = false;
    }
    render();
  }
  /** Show it now, save it in the background. local() changes D; the reply is the fresh copy of everything. */
  function go(call, args, local, done) {
    if (local) local();
    busyN++;
    saveMark();
    render();
    const p = chain.then(() => post({ fn: 'roastery', token: TOKEN, call, args }));
    chain = p.then(
      () => {},
      () => {}
    );
    return p.then(
      (r) => {
        busyN--;
        if (!busyN) take(r);
        saveMark();
        render();
        if (done) toast(done);
        return r;
      },
      (e) => {
        busyN--;
        saveMark();
        const m = String(e.message || e);
        if (/^signin/.test(m)) return signOut(m.replace(/^signin:\s*/, ''));
        toast(m === 'timeout' || /fetch|network|load/i.test(m) ? 'That may not have saved. Checking…' : m);
        at = 0;
        setTimeout(() => pull(true), 400);
        return null;
      }
    );
  }
  function saveMark() {
    const el = $('#saving');
    if (el && !pending) el.hidden = !busyN;
  }
  setInterval(() => {
    if (ro() && !document.hidden && TOKEN && !sheet) pull();
  }, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && ro() && TOKEN) pull();
  });

  /* ----- small pieces ----- */
  const late = (d) => d && diff(d) < 0,
    openTasks = (t) => !t.on,
    sortDue = (a, b) => (a.due || '9').localeCompare(b.due || '9'),
    nextOf = (a) => D.tasks.filter((t) => t.acc === a.id && openTasks(t)).sort(sortDue)[0],
    quiet = (a) => a.status === 'Lead' && a.last && -diff(a.last) >= 14;
  const box = (on) =>
    `<span class="ro-box ${on ? 'on' : ''}" aria-hidden="true">${on ? nlSvg('check', 18) : ''}</span>`;
  function taskRow(t, inside) {
    const where = inside ? '' : accName(t.acc) || (proj(t.proj) || {}).name || '',
      sub = [where && E(where), (inside || t.who !== me()) && E(first(t.who))].filter(Boolean).join(', '),
      due = t.on
        ? 'Done ' + when(t.on).toLowerCase()
        : t.due
          ? late(t.due)
            ? `<span class="ro-warn">Late, was ${when(t.due)}</span>`
            : when(t.due)
          : '';
    return `<div class="ro-task ${t.on ? 'did' : ''}"><button type="button" class="ro-row" data-ro="tick" data-rk="${E(t.id)}" aria-pressed="${!!t.on}">${box(t.on)}<span class="ro-t"><b>${E(t.t)}</b><small>${[sub, due].filter(Boolean).join(', ')}</small></span></button>${L() || t.by === me() ? `<button type="button" class="ro-edit" data-ro="editTask" data-rk="${E(t.id)}" aria-label="Edit ${E(t.t)}">Edit</button>` : ''}</div>`;
  }
  const evTitle = (e) =>
    e.shift ? e.position || 'Shift' : e.t + (e.kind === 'visit' && accName(e.acc) ? ': ' + accName(e.acc) : '');
  const evRow = (e) =>
    `<button type="button" class="ro-row" data-ro="openEv" data-rk="${E(e.id)}"><i class="ro-dot ${e.kind}"></i><span class="ro-t"><b>${E(evTitle(e))}</b><small>${t12(e.s)} to ${t12(e.e)}, ${E(first(e.who))}${e.draft ? ', <span class="ro-warn">not published</span>' : ''}${e.done ? ', done' : ''}</small></span><span aria-hidden="true">›</span></button>`;
  /** Shifts from the app's own schedule, plus visits and events, as one list. */
  function cal() {
    const sh = (data.shifts || [])
      .filter((s) => s.status !== 'removed' && (can('schedView') || s.name === me()))
      .map((s) => ({
        id: s.id,
        shift: s,
        kind: 'shift',
        position: s.position,
        who: s.name,
        day: s.date,
        s: s.start,
        e: s.end,
        draft: !live(s) || s.status === 'changed',
      }));
    return sh.concat(D.events).sort((a, b) => (a.day + a.s).localeCompare(b.day + b.s));
  }
  const leadRow = (a) => {
    const t = nextOf(a);
    return `<button type="button" class="ro-row" data-ro="acc" data-rk="${E(a.id)}"><span class="ro-t"><b>${E(a.name)}</b><small>${E([isLead(a) ? stageOf(a).name : a.status, a.size || a.type].filter(Boolean).join(', '))}</small>${isLead(a) ? (t ? `<small class="${late(t.due) ? 'ro-warn' : ''}">${E(t.t)}, ${when(t.due)}</small>` : a.status === 'Lead' ? '<small class="ro-warn">No next step</small>' : '') : a.why ? `<small>${E(a.why)}</small>` : ''}${quiet(a) ? `<small class="ro-warn">No contact in ${-diff(a.last)} days</small>` : ''}</span><span aria-hidden="true">›</span></button>`;
  };
  /** How likely: each Yes counts the same. Until someone answers, an estimate if there is one. */
  const LEVELS = ['', 'Unlikely', 'Long shot', 'Possible', 'Likely', 'Very likely'];
  const levelOf = (a) => {
    const qs = D.ranks || [],
      r = a.rank || {},
      done = qs.filter((q) => r[q]).length,
      yes = qs.filter((q) => r[q] === 'y').length;
    return done ? { n: Math.max(1, Math.round((5 * yes) / qs.length)), done } : a.est ? { n: a.est, est: 1, done } : { n: 0, done };
  };
  const byLevel = (a, b) => {
    const x = levelOf(a),
      y = levelOf(b);
    return y.n - x.n || (x.est || 0) - (y.est || 0) || a.name.localeCompare(b.name);
  };
  const badge = (a) => {
    const l = levelOf(a);
    return `<span class="ro-lv l${l.n} ${l.est ? 'est' : ''}" role="img" aria-label="${l.n ? `Level ${l.n} of 5${l.est ? ', estimate' : ''}` : 'Not ranked'}">${l.n || '?'}</span>`;
  };
  const ranking = (a) => {
    const l = levelOf(a),
      qs = D.ranks || [];
    return !qs.length
      ? ''
      : `<h2>How likely are they?</h2><div class="ro-rank">${badge(a)}<span class="ro-t"><b>${l.n ? 'Level ' + l.n + ', ' + LEVELS[l.n].toLowerCase() : 'Not ranked yet'}</b><small>${l.done ? `${l.done} of ${qs.length} answered` : l.est ? 'An estimate. Answer below to replace it.' : 'Answer what you know. Each Yes raises the level.'}</small></span></div>
      ${qs
        .map((q) => {
          const v = (a.rank || {})[q];
          return `<div class="ro-q"><span>${E(q)}</span><span>${chip('rank', q, 'Yes', v === 'y', `data-rk="${E(a.id)}" data-ry="y" aria-label="${E(q)}: yes"`)}${chip('rank', q, 'No', v === 'n', `data-rk="${E(a.id)}" data-ry="n" aria-label="${E(q)}: no"`)}</span></div>`;
        })
        .join('')}`;
  };
  const prosRow = (a) =>
    `<div class="ro-task"><button type="button" class="ro-row" data-ro="acc" data-rk="${E(a.id)}">${badge(a)}<span class="ro-t"><b>${E(a.name)}</b><small>${E([a.type, a.contact].filter(Boolean).join(', ') || 'Tap to add details')}</small></span></button>${btn('activate', 'Activate', `data-rk="${E(a.id)}"`, 'sm')}</div>`;
  const pct = (p) => {
    const t = D.tasks.filter((x) => x.proj === p.id);
    return t.length ? Math.round((t.filter((x) => x.on).length / t.length) * 100) : 0;
  };
  const projRow = (p) =>
    `<button type="button" class="ro-row" data-ro="proj" data-rk="${E(p.id)}"><span class="ro-t"><b>${E(p.name)}</b><small>${E(first(p.owner))}${p.done ? ', finished ' + when(p.done).toLowerCase() : p.due ? `, <span class="${late(p.due) ? 'ro-warn' : ''}">due ${when(p.due)}</span>` : ''}</small>${p.block && !p.done ? `<small class="ro-warn">Blocked: ${E(p.block)}</small>` : ''}<span class="ro-bar"><i style="width:${pct(p)}%"></i></span></span><b>${pct(p)}%</b></button>`;
  const panel = (title, right, under) =>
    `<div class="nl-panel"><div class="ro-head"><h1>${title}</h1>${right || ''}</div>${under || ''}</div>`;
  const wait = () =>
    `<h1>${{ whole: 'Wholesale', cal: 'Calendar', proj: 'Projects' }[tab] || 'Roastery'}</h1>${loadErr ? `<p>${E(loadErr)}</p><div class="btns" style="margin-top:12px">${btn('retry', 'Try again', '', 'go')}</div>` : '<p class="sub">Loading…</p>'}`;

  /* ----- wholesale ----- */
  function whole() {
    const m = /^acc:(.+)$/.exec(moreView);
    if (m && acc(m[1])) return account(acc(m[1]));
    const A = D.accounts,
      n = {
        pros: A.filter((a) => a.status === 'Prospect').length,
        leads: A.filter((a) => a.status === 'Lead').length,
        clients: A.filter((a) => a.status === 'Client').length,
        off: A.filter((a) => /Paused|Lost/.test(a.status)).length,
      };
    if (S.sub === 'off' && !n.off) S.sub = 'pros';
    return `${panel(
      'Wholesale',
      btn('newPros', 'Add a prospect', '', 'go'),
      `<div class="seg ro-seg">${[
        ['pros', 'Prospects'],
        ['leads', 'Leads'],
        ['clients', 'Clients'],
      ]
        .map(
          ([k, t]) =>
            `<button type="button" data-ro="sub" data-rv="${k}" aria-pressed="${S.sub === k}">${t} ${n[k]}</button>`
        )
        .join('')}</div>`
    )}
      <input class="ro-search" id="roq" type="search" placeholder="Search name, city, region, state" aria-label="Search by name, city, region or state" value="${E(S.q)}">
      <div class="ro-flow">${S.sub === 'pros' && (D.ranks || []).length ? chip('pb', 'place', 'By place', S.pb === 'place') + chip('pb', 'level', 'Most likely first', S.pb === 'level') : ''}${S.sub === 'leads' ? chip('by', 'place', 'By place', S.by === 'place') + chip('by', 'stage', 'By stage', S.by === 'stage') : ''}${n.off ? chip('sub', S.sub === 'off' ? 'pros' : 'off', `Paused or lost ${n.off}`, S.sub === 'off') : ''}</div>
      <div id="rolist">${list()}</div>`;
  }
  function list() {
    const q = S.q.trim().toLowerCase(),
      st = { pros: ['Prospect'], leads: ['Lead'], clients: ['Client'], off: ['Paused', 'Lost'] }[S.sub],
      xs = D.accounts
        .filter(
          (a) =>
            st.indexOf(a.status) >= 0 &&
            (!q || [a.name, a.city, a.region, a.state, a.type, a.contact].join(' ').toLowerCase().indexOf(q) >= 0)
        )
        .sort(S.sub === 'pros' ? byLevel : (a, b) => a.name.localeCompare(b.name)),
      row = S.sub === 'pros' ? prosRow : leadRow;
    if (!xs.length)
      return `<p class="ro-none">${q ? 'Nothing matches that search.' : { pros: 'No prospects yet. Add the first one above.', leads: 'No active leads. Activate a prospect to start.', clients: 'No clients yet. A lead becomes one at the last stage.', off: '' }[S.sub]}</p>`;
    if (S.sub === 'pros' && S.pb === 'level')
      return [5, 4, 3, 2, 1, 0]
        .map((n) => [n, xs.filter((a) => levelOf(a).n === n)])
        .filter((g) => g[1].length)
        .map(([n, g]) => `<div class="ro-geo"><h2>${n ? n + ', ' + LEVELS[n].toLowerCase() : 'Not ranked'}</h2><span>${g.length}</span></div>${g.map(row).join('')}`)
        .join('');
    if (S.sub === 'leads' && S.by === 'stage')
      return D.stages
        .slice(0, -1)
        .map((s, i) => [s.name, xs.filter((a) => a.stage === i)])
        .filter((g) => g[1].length)
        .map(([n, g]) => `<div class="ro-geo"><h2>${E(n)}</h2><span>${g.length}</span></div>${g.map(row).join('')}`)
        .join('');
    const by = (a, k) =>
      [...new Set(a.map((x) => x[k] || ''))]
        .sort((x, y) => !x - !y || x.localeCompare(y))
        .map((v) => [v, a.filter((x) => (x[k] || '') === v)]);
    return by(xs, 'state')
      .map(([s, a]) =>
        by(a, 'region')
          .map(
            ([r, b]) =>
              `<div class="ro-geo"><h2>${E([r, s].filter(Boolean).join(', ') || 'No place set')}</h2><span>${b.length}</span></div>${by(
                b,
                'city'
              )
                .map(([c, d]) => `${c ? `<h3 class="ro-city">${E(c)}</h3>` : ''}${d.map(row).join('')}`)
                .join('')}`
          )
          .join('')
      )
      .join('');
  }
  function account(a) {
    const st = stageOf(a),
      on = isLead(a),
      left = st.items.filter((i) => !a.chk[st.name + '|' + i]).length,
      ts = D.tasks.filter((t) => t.acc === a.id).sort((x, y) => !!x.on - !!y.on || sortDue(x, y)),
      ev = D.events
        .filter((e) => e.acc === a.id && !e.done && e.day >= today())
        .sort((x, y) => (x.day + x.s).localeCompare(y.day + y.s)),
      his = D.history.filter((h) => h.id === a.id),
      tel = String(a.phone || '').trim(),
      link = /^[^@\s]+@[^@\s]+$/.test(tel)
        ? 'mailto:' + tel
        : /^[\d+().\s-]{7,}$/.test(tel)
          ? 'tel:' + tel.replace(/[^\d+]/g, '')
          : '';
    return `${panel(E(a.name), '', `<p>${E([a.type, a.city, a.region, a.state].filter(Boolean).join(', '))}</p>${on ? `<div class="ro-steps" style="--n:${D.stages.length}">${D.stages.map((s, i) => `<div class="${i < a.stage ? 'y' : i === a.stage ? 'now' : ''}" ${i === a.stage ? 'aria-current="step"' : ''}>${E(s.name)}</div>`).join('')}</div>` : a.status === 'Prospect' ? '' : `<p><b>${E(a.status)}</b>${a.why ? ': ' + E(a.why) : ''}</p>`}`)}
      ${on ? '' : `<div class="btns">${btn('activate', a.status === 'Prospect' ? 'Activate' : 'Make active again', `data-rk="${E(a.id)}"`, 'go')}</div>`}
      ${
        on
          ? `<h2>${E(st.name)} checklist</h2>${st.items
              .map((i) => {
                const y = a.chk[st.name + '|' + i];
                return `<div class="ro-task ${y ? 'did' : ''}"><button type="button" class="ro-row" data-ro="chk" data-rk="${E(a.id)}" data-rv="${E(i)}" aria-pressed="${!!y}">${box(y)}<span class="ro-t"><b>${E(i)}</b></span></button></div>`;
              })
              .join('')}
      <div class="btns ro-gap">${a.stage < lastStage() ? btn('move', 'Move to ' + E(D.stages[a.stage + 1].name), `data-rk="${E(a.id)}" data-rv="${a.stage + 1}"`, 'go') : ''}${a.stage > 0 ? btn('move', 'Back a stage', `data-rk="${E(a.id)}" data-rv="${a.stage - 1}"`) : ''}</div>${left && a.stage < lastStage() ? `<p class="sub">${left} left on this checklist. You can still move it.</p>` : ''}
      <h2>Next steps</h2>${ts.map((t) => taskRow(t, true)).join('') || '<p class="ro-warn">Add one so this doesn’t stall.</p>'}<div class="btns ro-gap">${btn('newTask', 'Add a next step', `data-rk="${E(a.id)}"`)}${btn('book', 'Book a visit', `data-rk="${E(a.id)}"`)}</div>`
          : ''
      }
      ${/^(Prospect|Lead)$/.test(a.status) ? ranking(a) : ''}
      ${ev.length ? `<h2>Booked</h2>${ev.map((e) => `<h3 class="ro-city">${when(e.day)}</h3>${evRow(e)}`).join('')}` : ''}
      <h2>Details</h2><p>${E(a.contact) || '<span class="sub">No contact yet</span>'}</p>${tel ? `<p>${link ? `<a href="${E(link)}">${E(tel)}</a>` : E(tel)}</p>` : ''}<p class="sub">${E([a.size || 'Volume unknown', a.owner && 'owner: ' + a.owner, a.last && 'last contact ' + when(a.last)].filter(Boolean).join(', '))}</p>${a.note ? `<div class="hint ro-pre">${E(a.note)}</div>` : ''}
      <div class="btns ro-gap">${btn('editAcc', 'Edit', `data-rk="${E(a.id)}"`)}${btn('note', 'Log a call or visit', `data-rk="${E(a.id)}"`)}${btn('save', 'Save to Google', `data-rv="account" data-rk="${E(a.id)}"`)}${on ? btn('stop', 'Pause or close', `data-rk="${E(a.id)}"`) : ''}${M() ? btn('delAcc', 'Delete', `data-rk="${E(a.id)}"`) : ''}</div>
      <h2>History</h2>${
        his
          .slice(0, S.open === a.id ? 200 : 6)
          .map(
            (h) =>
              `<div class="ro-his"><b class="ro-pre">${E(h.text)}</b><small>${E(first(h.by))}, ${when(ymdOf(new Date(h.at)))}</small></div>`
          )
          .join('') || '<p class="sub">Nothing yet.</p>'
      }${his.length > 6 && S.open !== a.id ? `<div class="btns ro-gap">${btn('more', 'Show all ' + his.length, `data-rk="${E(a.id)}"`)}</div>` : ''}`;
  }

  /* ----- projects ----- */
  function projects() {
    const m = /^prj:(.+)$/.exec(moreView),
      p = m && proj(m[1]);
    if (!p) {
      const live_ = D.projects.filter((x) => !x.done).sort(sortDue),
        old = D.projects.filter((x) => x.done);
      return `${panel('Projects', L() ? btn('newProj', 'Add a project', '', 'go') : '')}${live_.map(projRow).join('') || '<p class="ro-none">No projects yet.</p>'}${old.length ? `<h2>Finished</h2>${old.map(projRow).join('')}` : ''}`;
    }
    const ts = D.tasks.filter((t) => t.proj === p.id).sort((x, y) => !!x.on - !!y.on || sortDue(x, y));
    return `${panel(E(p.name), '', `<p>${E(p.owner)}${p.due ? ', due ' + when(p.due) : ''}</p><span class="ro-bar"><i style="width:${pct(p)}%"></i></span><p><b>${ts.filter((t) => t.on).length} of ${ts.length} tasks done</b></p>`)}
      ${p.block && !p.done ? `<p class="ro-warn">Blocked: ${E(p.block)}</p>` : ''}${ts.map((t) => taskRow(t, true)).join('') || '<p class="ro-none">No tasks yet.</p>'}
      <div class="btns ro-gap">${btn('newTask', 'Add a task', `data-rv="${E(p.id)}"`, 'go')}${L() ? btn('editProj', 'Edit', `data-rk="${E(p.id)}"`) + btn('finish', p.done ? 'Reopen' : 'Mark finished', `data-rk="${E(p.id)}"`) + btn('save', 'Save to Google', `data-rv="project" data-rk="${E(p.id)}"`) : ''}${M() ? btn('delProj', 'Delete', `data-rk="${E(p.id)}"`) : ''}</div>`;
  }

  /* ----- calendar ----- */
  function calendar() {
    if (!S.cd) S.cd = today();
    const b = pd(today());
    b.setDate(1);
    b.setMonth(b.getMonth() + S.cm);
    const y = b.getFullYear(),
      m = b.getMonth(),
      len = new Date(y, m + 1, 0).getDate(),
      all = cal().filter((e) => S.ck === 'all' || e.kind === S.ck),
      key = (d) => y + '-' + pad(m + 1) + '-' + pad(d),
      days = [0, 1, 2, 3, 4, 5, 6].map((i) => plus(S.cd, i)),
      dot = (k) => `<i class="ro-dot ${k}"></i>`;
    return `${panel('Calendar', L() ? btn('add', 'Add', '', 'go') : '')}
      <div class="ro-cols"><div><div class="ro-mon">${btn('cm', '‹', 'data-rv="-1" aria-label="Previous month"', 'sm')}<h2>${b.toLocaleDateString([], { month: 'long', year: 'numeric' })}</h2>${btn('cm', '›', 'data-rv="1" aria-label="Next month"', 'sm')}</div>
      <div class="ro-cal">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((x) => `<span>${x[0]}<span class="vh">${x.slice(1)}</span></span>`).join('')}${'<i></i>'.repeat(b.getDay())}${Array.from(
        { length: len },
        (_, i) => {
          const k = key(i + 1),
            ks = [...new Set(all.filter((e) => e.day === k).map((e) => e.kind))];
          return `<button type="button" class="${k === today() ? 'now' : ''}" data-ro="cd" data-rv="${k}" aria-pressed="${S.cd === k}" aria-label="${E(shortDay(k) + (ks.length ? ', ' + ks.join(', ') : ''))}">${i + 1}<span class="ro-dots">${ks.map(dot).join('')}</span></button>`;
        }
      ).join('')}</div>
      <div class="ro-flow">${chip('ck', 'all', 'All', S.ck === 'all')}${chip('ck', 'shift', dot('shift') + 'Shifts', S.ck === 'shift')}${chip('ck', 'visit', dot('visit') + 'Visits', S.ck === 'visit')}${chip('ck', 'event', dot('event') + 'Events', S.ck === 'event')}</div>
      ${can('schedEdit') && data.unpublished ? `<div class="hint"><b>${data.unpublished} shift change${data.unpublished > 1 ? 's' : ''} not published.</b> The team can’t see ${data.unpublished > 1 ? 'them' : 'it'} yet.<div class="btns ro-gap"><button type="button" class="btn go" data-schedgo="build">Review and publish</button></div></div>` : ''}</div>
      <div>${days
        .map((k) => [k, all.filter((e) => e.day === k)])
        .filter((x) => x[1].length || x[0] === S.cd)
        .map(([k, xs]) => `<h2>${when(k)}</h2>${xs.map(evRow).join('') || '<p class="sub">Nothing booked.</p>'}`)
        .join('')}
      <h2>On your own calendar</h2><div class="btns">${btn('apple', 'Apple Calendar')}${btn('google', 'Google Calendar')}</div></div></div>`;
  }

  /* ----- overview, stock, expenses ----- */
  const bars = (xs, k) => {
    const o = {};
    xs.forEach((x) => (o[x[k]] = (o[x[k]] || 0) + x.min));
    const e = Object.entries(o).sort((a, b) => b[1] - a[1]),
      top = Math.max(1, ...e.map((x) => x[1]));
    return (
      e
        .map(
          ([n, v]) =>
            `<div class="ro-meter"><span>${E(n)}</span><b>${hm(v)}</b><span class="ro-bar"><i style="width:${(v / top) * 100}%"></i></span></div>`
        )
        .join('') || '<p class="sub">Nothing logged yet.</p>'
    );
  };
  function overview() {
    if (!M()) return '<h1>Overview</h1><p>This page is for managers.</p>';
    const xs = D.log.filter((x) => x.day > plus(today(), -S.span)),
      P = D.projects.filter((p) => !p.done).sort(sortDue),
      stuck = P.filter((p) => p.block).length,
      q = D.accounts.filter((a) => quiet(a) || (a.status === 'Lead' && !nextOf(a)));
    return `${panel('Overview', '', `<div class="seg ro-seg">${[7, 30].map((n) => `<button type="button" data-ro="span" data-rv="${n}" aria-pressed="${S.span === n}">Last ${n} days</button>`).join('')}</div>`)}
      <div class="ro-cols"><div><h2>Projects${stuck ? `, ${stuck} blocked` : ''}</h2>${P.map(projRow).join('') || '<p class="sub">No open projects.</p>'}
      <h2>Wholesale</h2><div class="ro-steps ro-count" style="--n:${D.stages.length}">${D.stages.map((s, i) => `<div class="y"><b>${D.accounts.filter((a) => isLead(a) && a.stage === i).length}</b>${E(s.name)}</div>`).join('')}</div>${q.length ? `<h2>Needs attention</h2>${q.slice(0, 8).map(leadRow).join('')}` : ''}</div>
      <div><h2>Where time went</h2><p class="sub">${hm(xs.reduce((n, x) => n + x.min, 0))} logged at clock-out</p>${bars(xs, 'cat')}<h2>Who it was for</h2>${bars(xs, 'for')}<h2>By person</h2>${bars(xs, 'who')}</div></div>
      <h2>Work log</h2>${
        xs
          .slice()
          .reverse()
          .slice(0, 15)
          .map(
            (x) =>
              `<div class="ro-his"><b>${E(x.what)}</b><small>${E(first(x.who))}, for ${E(x.for)}, ${when(x.day)}, ${hm(x.min)}</small></div>`
          )
          .join('') || '<p class="sub">Nothing logged yet.</p>'
      }
      <div class="btns ro-gap">${btn('save', 'Save report to Google', 'data-rv="report"')}${btn('save', 'Save time sheet to Google', 'data-rv="time"')}</div>`;
  }
  function stock() {
    const low = D.stock.filter((x) => x.n < x.par),
      num = (n, u) => n + (u && !/^each$/i.test(u) ? ' ' + E(u) : ''),
      row = (x) =>
        `<div class="ro-task"><button type="button" class="ro-row" ${L() ? `data-ro="editStock" data-rk="${E(x.id)}"` : 'disabled'}><span class="ro-t"><b>${E(x.name)}</b><small class="${x.n < x.par ? 'ro-warn' : ''}">${x.n < x.par ? 'Order ' + num(Math.round((x.par - x.n) * 100) / 100, x.unit) : 'Par ' + num(x.par, x.unit)}</small></span></button><span class="ro-count1">${btn('less', '−', `data-rk="${E(x.id)}" aria-label="One less ${E(x.name)}"`, 'sm')}<input type="number" inputmode="decimal" min="0" step="any" data-rocount="${E(x.id)}" value="${x.n}" aria-label="${E(x.name)} count${x.unit ? ' in ' + E(x.unit) : ''}">${btn('plus1', '+', `data-rk="${E(x.id)}" aria-label="One more ${E(x.name)}"`, 'sm')}</span></div>`;
    return `${panel('Stock', L() ? btn('newStock', 'Add an item', '', 'go') : '', D.stock.length ? `<p><b>${low.length ? low.length + ' below par' : 'Everything is at par'}</b></p>` : '')}${
      [...new Set(D.stock.map((x) => x.g))]
        .map(
          (g) =>
            `<h2>${E(g)}</h2>${D.stock
              .filter((x) => x.g === g)
              .map(row)
              .join('')}`
        )
        .join('') ||
      '<p class="ro-none">Nothing here yet. Add green coffee, bags, labels and boxes with a par for each.</p>'
    }${L() && D.stock.length ? `<div class="btns ro-gap">${btn('save', 'Save count to Google', 'data-rv="stock"')}</div>` : ''}`;
  }
  const expenses = () =>
    `${panel('Expenses', btn('newExp', 'Log an expense', '', 'go'))}${D.expenses.map((x) => `<div class="ro-task"><span class="ro-row"><span class="ro-t"><b>${E(x.vendor)}</b><small>${E([x.cat, x.note, first(x.by), when(x.day)].filter(Boolean).join(', '))}</small></span><b>${money(Number(x.amt), true)}</b></span>${M() || x.by === me() ? `<button type="button" class="ro-edit" data-ro="delExp" data-rk="${E(x.id)}">Delete</button>` : ''}</div>`).join('') || '<p class="ro-none">No expenses yet.</p>'}<p class="sub ro-gap">Saved in the roastery’s sheet. QuickBooks isn’t connected here.</p>`;

  /* ----- Today ----- */
  function todayView() {
    const day = E(pd(today()).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })),
      top = `<div class="nl-panel"><div class="nl-head"><h1>${day}</h1><button class="iconbtn" data-gsopen aria-label="Search everything">${nlSvg('more')}</button></div>${nlClock(myNextShift())}</div>`,
      un = (data.announcements || []).filter((a) => !a.read);
    if (!D) return top + '<p class="sub">Loading the roastery…</p>';
    const mine = D.tasks
        .filter((t) => t.who === me() && (t.on === today() || (!t.on && (!t.due || diff(t.due) <= 7))))
        .sort((a, b) => !!a.on - !!b.on || sortDue(a, b)),
      ev = cal().filter((e) => e.day === today() && (L() || e.kind === 'event' || e.who === me())),
      q = L() ? D.accounts.filter(quiet) : [];
    return `${top}<div class="ro-two">${on('lists') ? '<button type="button" class="btn" data-tab="lists">Checklists</button>' : ''}<button type="button" class="btn" data-more="ro-tools">Tools</button>${mlOn() ? '<button type="button" class="btn" data-more="miles">Mileage</button>' : ''}</div>
      <div class="ro-cols"><div>${un.length ? `<h2>Announcements</h2><div class="card">${un.slice(0, 3).map(annRow).join('')}</div>` : ''}${ev.length ? `<h2>On the calendar today</h2>${ev.map(evRow).join('')}` : ''}
      <h2>My work this week</h2>${mine.map((t) => taskRow(t)).join('') || '<p class="sub">Nothing due this week.</p>'}<div class="btns ro-gap">${btn('newTask', 'Add a task')}</div></div>
      <div>${q.length ? `<h2>Gone quiet</h2>${q.slice(0, 5).map(leadRow).join('')}` : ''}${
        M()
          ? `<h2>Projects</h2>${
              D.projects
                .filter((p) => !p.done)
                .sort(sortDue)
                .slice(0, 4)
                .map(projRow)
                .join('') || '<p class="sub">No projects yet.</p>'
            }`
          : ''
      }</div></div>`;
  }
  const toolTile = (k, ic, n, s) => nlTile(k, ic, n, 0, s);
  function toolsHub() {
    const low = D ? D.stock.filter((x) => x.n < x.par).length : 0,
      t = (v, n, s) => toolTile(`data-tool="${v}"`, 'tools', n, s);
    return `<h1>Tools</h1><h2>Roastery</h2><div class="nl-tiles">${on('lists') ? toolTile('data-tab="lists"', 'lists', 'Checklists', 'Roast day, shipping, cleaning') : ''}${toolTile('data-more="ro-stock"', 'inventory', 'Stock', low ? low + ' to reorder' : 'Green, bags, labels, boxes')}${L() ? toolTile('data-more="ro-exp"', 'expense', 'Expenses', 'Log what you bought') : ''}</div>
      ${on('tools') ? `<h2>Coffee</h2><div class="nl-tiles">${can('cup') ? t('cupping', 'Cupping guide', 'Timer, steps, score sheet') + t('cuplog', 'Cupping records', 'Saved score sheets') : ''}${t('wheel', 'Flavor wheel', 'Build tasting notes')}${t('strength', 'Coffee strength', 'TDS and extraction')}${t('ratio', 'Ratio and batch', 'Coffee, water, cold brew')}${t('units', 'Unit converter', 'g, oz, lb, kg, °F, °C')}</div>` : ''}`;
  }

  /* ----- pop-ups ----- */
  const shell = (title, body) =>
    `<div class="sheet" role="dialog" aria-label="${E(title)}"><div class="sheet-in"><div class="ro-head"><h1>${E(title)}</h1><button type="button" class="btn sm" data-closesheet>Close</button></div>${body}</div></div>`;
  const opt = (xs, v) =>
    xs.map((x) => `<option value="${E(x)}" ${x === v ? 'selected' : ''}>${E(x)}</option>`).join('');
  const inp = (n, label, v, x) =>
    `<label class="f">${label}<input name="${n}" value="${E(v == null ? '' : v)}" ${x || 'maxlength="120"'}></label>`;
  const sel = (n, label, xs, v) =>
    `<label class="f">${label}<select name="${n}">${opt(v && xs.indexOf(v) < 0 ? [v].concat(xs) : xs, v)}</select></label>`;
  const area = (n, label, v, ph) =>
    `<label class="f">${label}<textarea name="${n}" rows="3" maxlength="1000" placeholder="${E(ph || '')}">${E(v || '')}</textarea></label>`;
  const formS = (title, k, body, go_, extra) =>
    shell(
      title,
      `<form class="stack" data-form="ro-${k}" style="padding:12px 0 0">${body}<div class="btns"><button class="btn go">${go_}</button>${extra || ''}</div></form>`
    );
  const TYPES = ['Café', 'Restaurant', 'Hotel', 'Office', 'Grocery', 'Bakery', 'Church', 'Other'];
  const known = (k) =>
    `<datalist id="ro-${k}">${[...new Set(D.accounts.map((a) => a[k]).filter(Boolean))].map((x) => `<option value="${E(x)}">`).join('')}</datalist>`;
  const VISITS = ['First visit', 'Tasting', 'Drop off samples', 'Delivery', 'Training visit', 'Check-in'],
    EXP = ['Packaging', 'Shipping supplies', 'Equipment repair', 'Cleaning supplies', 'Samples', 'Other'],
    MINS = [15, 30, 60, 120, 240];
  function sheetView() {
    const s = sheet,
      x = s.x || {};
    switch (s.kind) {
      case 'ro-acc':
        return formS(
          x.id ? 'Edit ' + x.name : 'Add a prospect',
          'acc',
          inp('name', 'Business name', x.name, 'required maxlength="100"') +
            sel('type', 'Type', TYPES, x.type || 'Café') +
            inp('city', 'City', x.city, 'maxlength="60" list="ro-city"') +
            `<div class="two">${inp('region', 'Region', x.region, 'maxlength="60" list="ro-region" placeholder="e.g. DFW"')}${inp('state', 'State', x.state === undefined ? 'Texas' : x.state, 'maxlength="40" list="ro-state"')}</div>` +
            inp('contact', 'Contact', x.contact, 'maxlength="120" placeholder="Name and role"') +
            inp('phone', 'Phone or email', x.phone) +
            inp('size', 'Expected volume', x.size, 'maxlength="80" placeholder="e.g. 25 lb a week"') +
            (x.id && isLead(x) ? sel('owner', 'Owner', people(), x.owner) : '') +
            area('note', 'Notes', x.note) +
            known('city') +
            known('region') +
            known('state'),
          'Save'
        );
      case 'ro-act':
        return formS(
          'Activate ' + x.name,
          'act',
          inp('t', 'First next step', 'Call to introduce Peregrine', 'required maxlength="200"') +
            `<div class="two">${inp('due', 'By when', plus(today(), 2), 'type="date" required')}${sel('who', 'Who owns it', people(), x.owner || me())}</div>`,
          'Move to leads'
        );
      case 'ro-task':
        return formS(
          x.id ? 'Edit task' : s.acc ? 'Add a next step' : 'Add a task',
          'task',
          inp('t', 'What needs doing', x.t, 'required maxlength="200"') +
            `<div class="two">${inp('due', 'Due', x.id ? x.due : plus(today(), 3), 'type="date"')}${L() ? sel('who', 'Who', people(), x.who || me()) : ''}</div>` +
            (s.acc || x.acc
              ? ''
              : `<label class="f">Project<select name="proj"><option value="">None</option>${D.projects
                  .filter((p) => !p.done || p.id === x.proj)
                  .map(
                    (p) =>
                      `<option value="${E(p.id)}" ${p.id === (x.proj || s.proj) ? 'selected' : ''}>${E(p.name)}</option>`
                  )
                  .join('')}</select></label>`),
          x.id ? 'Save' : 'Add',
          x.id ? btn('delTask', 'Delete', `data-rk="${E(x.id)}"`) : ''
        );
      case 'ro-proj':
        return formS(
          x.id ? 'Edit project' : 'Add a project',
          'proj',
          inp('name', 'Project', x.name, 'required maxlength="120"') +
            `<div class="two">${sel('owner', 'Owner', people(), x.owner || me())}${inp('due', 'Due', x.id ? x.due : plus(today(), 21), 'type="date"')}</div>` +
            inp('block', 'Blocked by', x.block, 'maxlength="200" placeholder="Leave blank if nothing is"'),
          'Save'
        );
      case 'ro-note':
        return formS('Log a call or visit', 'note', area('text', 'What happened', ''), 'Save');
      case 'ro-stop':
        return formS(
          'Pause or close ' + x.name,
          'stop',
          `<label class="f">What’s changing<select name="status"><option value="Paused">Pause it for now</option><option value="Lost">Mark it lost</option><option value="Prospect">Send it back to prospects</option></select></label>` +
            inp('why', 'Why', '', 'maxlength="300" placeholder="e.g. Happy with their roaster until June"'),
          'Save'
        );
      case 'ro-add':
        return shell(
          'Add to calendar',
          `<div class="ro-stack">${can('schedEdit') ? btn('newShift', 'Roasting or packing shift') : ''}${btn('newEv', 'Prospect or client visit', 'data-rv="visit"')}${btn('newEv', 'Event', 'data-rv="event"')}</div>`
        );
      case 'ro-ev': {
        const v = x.kind === 'visit',
          A = D.accounts
            .filter((a) => a.status !== 'Lost' || a.id === x.acc)
            .sort((a, b) => a.name.localeCompare(b.name));
        if (v && !A.length)
          return shell(
            'Add a visit',
            `<p>Add the business as a prospect first.</p><div class="btns ro-gap">${btn('newPros', 'Add a prospect', '', 'go')}</div>`
          );
        if (!L())
          return shell(
            evTitle(x),
            `<p>${when(x.day)}, ${t12(x.s)} to ${t12(x.e)}, ${E(x.who)}</p>${x.place ? `<p>${E(x.place)}</p>` : ''}${x.note ? `<div class="hint ro-pre">${E(x.note)}</div>` : ''}${v && x.who === me() && !x.done ? `<div class="btns ro-gap">${btn('evDone', 'Mark visit done', `data-rk="${E(x.id)}"`, 'go')}</div>` : ''}`
          );
        return formS(
          (x.id ? 'Edit ' : 'Add ') + (v ? 'a visit' : 'an event').replace(/^an? /, x.id ? '' : (m) => m),
          'ev',
          (v
            ? `<label class="f">Who are you visiting<select name="acc">${A.map((a) => `<option value="${E(a.id)}" ${a.id === x.acc ? 'selected' : ''}>${E(a.name)}${a.city ? ', ' + E(a.city) : ''}</option>`).join('')}</select></label>` +
              sel('t', 'What for', VISITS, x.t || VISITS[0])
            : inp('t', 'Event', x.t, 'required maxlength="120"')) +
            sel('who', v ? 'Who’s going' : 'Who’s running it', people(), x.who || me()) +
            inp('day', 'Date', x.day || S.cd || today(), 'type="date" required') +
            `<div class="two">${inp('s', 'Starts', x.s || '10:00', 'type="time" required')}${inp('e', 'Ends', x.e || '11:00', 'type="time" required')}</div>` +
            inp('place', 'Where', x.place, 'maxlength="200"') +
            (x.id ? '' : repSel()) +
            area('note', 'Notes', x.note),
          x.id ? 'Save' : 'Add to calendar',
          x.id
            ? (v && !x.done ? btn('evDone', 'Mark visit done', `data-rk="${E(x.id)}"`) : '') +
                btn('evDel', 'Delete', `data-rk="${E(x.id)}"`)
            : ''
        );
      }
      case 'ro-done':
        return formS(
          'How did it go?',
          'done',
          area('note', 'Notes for ' + E(accName(x.acc) || 'this visit'), '', 'Optional'),
          'Mark done'
        );
      case 'ro-stk':
        return formS(
          x.id ? 'Edit ' + x.name : 'Add an item',
          'stk',
          inp('name', 'Item', x.name, 'required maxlength="80"') +
            `<label class="f">Group<input name="g" maxlength="40" list="ro-g" value="${E(x.g || 'Green coffee')}"></label><datalist id="ro-g">${opt([...new Set(['Green coffee', 'Bags and labels', 'Shipping'].concat(D.stock.map((y) => y.g)))])}</datalist>` +
            `<div class="two">${inp('n', 'Count', x.n || 0, 'type="number" step="any" min="0" inputmode="decimal"')}${inp('par', 'Par', x.par || 0, 'type="number" step="any" min="0" inputmode="decimal"')}</div>` +
            inp('unit', 'Unit', x.unit === undefined ? 'lb' : x.unit, 'maxlength="20"'),
          'Save',
          x.id ? btn('delStock', 'Delete', `data-rk="${E(x.id)}"`) : ''
        );
      case 'ro-exp':
        return formS(
          'Log an expense',
          'exp',
          inp('vendor', 'Vendor', '', 'required maxlength="100"') +
            `<div class="two">${inp('amt', 'Amount ($)', '', 'type="number" step="0.01" min="0.01" inputmode="decimal" required')}${inp('day', 'Date', today(), 'type="date" required')}</div>` +
            sel('cat', 'Category', EXP, EXP[0]) +
            inp('note', 'What for', '', 'maxlength="300"'),
          'Save'
        );
      case 'ro-save':
        return shell(
          'Save to Google',
          s.url
            ? `<p>Saved. It’s in the roastery’s Drive folder.</p><div class="btns ro-gap"><a class="btn go" href="${E(s.url)}" target="_blank" rel="noopener">Open it</a></div>`
            : s.busy
              ? '<p class="sub">Making the file. This can take up to a minute…</p>'
              : `<div class="ro-stack">${[
                  ['doc', 'Google Doc'],
                  ['sheet', 'Google Sheet'],
                  ['pdf', 'PDF'],
                ]
                  .map(([k, n]) => btn('saveAs', n, `data-rv="${k}"`))
                  .join('')}</div>`
        );
      case 'ro-cal': {
        const g = s.which === 'google',
          url = API && data.me.cal ? API + '?cal=' + encodeURIComponent(data.me.cal) : '';
        return shell(
          g ? 'Google Calendar' : 'Apple Calendar',
          g
            ? (s.sent
                ? `<p>Shared with ${E(s.sent)}. Open Google’s email and choose <b>Add this calendar</b>.</p>`
                : D.gcal && L()
                  ? `<p>Adds the shared roastery calendar, with everyone’s shifts, visits and events, to ${E(data.me.email || 'your Google account')}. It updates about every 15 minutes.</p><div class="btns ro-gap">${btn('join', s.busy ? 'Sharing…' : 'Share it with me', s.busy ? 'disabled' : '', 'go')}</div>`
                  : `<p>${D.gcal ? 'The shared calendar shows every visit, so it’s for managers and leads. You can add your own shifts instead.' : 'The shared Google calendar isn’t connected yet. You can add your own shifts and visits with this private link instead.'} Google checks links only every few hours or longer, so last-minute changes can show late.</p><div class="btns ro-gap"><button type="button" class="btn go" data-copycal="${E(url)}">Copy my link</button></div><p class="sub">On a computer: calendar.google.com, then Other calendars, +, From URL.</p>`) +
                '<p class="sub ro-gap">Changes go one way, from the app to your calendar.</p>'
            : `<p>Puts your shifts, your visits and every event in your iPhone or Mac calendar. Tap Subscribe once and it keeps itself up to date.</p><div class="btns ro-gap"><a class="btn go" href="${E(url.replace(/^https?:/, 'webcal:'))}">Open Apple Calendar</a></div><p class="sub ro-gap">This link is private to you. Changes go one way, from the app to your calendar.</p>`
        );
      }
      case 'ro-log':
        return logSheet();
    }
    return '';
  }
  const repSel = () =>
    '<label class="f">Repeat<select name="rep"><option value="1">Doesn’t repeat</option><option value="4">Every week for 4 weeks</option><option value="8">Every week for 8 weeks</option></select></label>';

  /* ----- the clock-out log ----- */
  function startLog() {
    const items = D.tasks
      .filter(
        (t) =>
          t.on === today() &&
          (t.doneBy || t.who) === me() &&
          !D.log.some((l) => l.day === today() && l.who === me() && l.what === t.t)
      )
      .map((t) => ({
        what: t.t,
        tag: 'Ticked off today',
        on: true,
        min: 30,
        cat: pickCat(t.acc ? 'Wholesale sales' : 'Projects'),
        for: t.acc ? pickFor('Wholesale') : D.fors[0],
      }));
    (data.checklists || [])
      .filter((c) => c.total && c.done === c.total && (c.items || []).some((i) => i.by === me()))
      .forEach((c) =>
        items.push({
          what: c.list + ' checklist',
          tag: 'Finished today',
          on: true,
          min: 60,
          cat: pickCat(/ship/i.test(c.list) ? 'Packing and shipping' : /clean/i.test(c.list) ? 'Cleaning' : 'Roasting'),
          for: D.fors[0],
        })
      );
    draft = {
      other: '',
      items: items.concat(
        D.cats.map((c) => ({
          what: c,
          cat: c,
          on: false,
          min: 60,
          for: /wholesale/i.test(c) ? pickFor('Wholesale') : D.fors[0],
        }))
      ),
    };
    sheet = { kind: 'ro-log' };
  }
  const pickCat = (c) => (D.cats.indexOf(c) >= 0 ? c : D.cats[0] || 'Other'),
    pickFor = (f) => (D.fors.indexOf(f) >= 0 ? f : D.fors[0]);
  function logSheet() {
    const o = data.open,
      len = o ? (Date.now() - new Date(o.in)) / 6e4 : 0,
      tot = draft.items.filter((x) => x.on).reduce((n, x) => n + x.min, 0);
    return shell(
      'What did you get done?',
      `<p class="sub">Tap what you worked on. Rough times are fine.</p>${draft.items
        .map(
          (x, i) =>
            `<div class="ro-pick"><button type="button" class="ro-row" data-ro="lgOn" data-rk="${i}" aria-pressed="${x.on}">${box(x.on)}<span class="ro-t"><b>${E(x.what)}</b>${x.tag ? `<small>${x.tag}</small>` : ''}</span></button>${x.on ? `<div class="ro-flow" role="group" aria-label="How long">${MINS.map((n) => chip('lgMin', n, hm(n), x.min === n, `data-rk="${i}"`)).join('')}</div><div class="ro-flow" role="group" aria-label="Who it was for">${D.fors.map((f) => chip('lgFor', f, E(f), x.for === f, `data-rk="${i}"`)).join('')}</div>` : ''}</div>`
        )
        .join('')}
      <label class="f">Something else<input id="roother" maxlength="200" value="${E(draft.other)}" placeholder="Type it, then tap Add"></label><div class="btns ro-gap">${btn('lgAdd', 'Add')}</div>
      <p class="ro-gap"><b>${hm(tot)} listed${o ? ' of a ' + hm(len) + ' shift' : ''}</b></p><div class="btns ro-gap">${btn('lgDone', 'Save and clock out', '', 'go')}<button type="button" class="btn" data-closesheet>Stay clocked in</button></div>`
    );
  }
  function addOther() {
    const v = draft.other.trim();
    if (v) draft.items.push({ what: v, cat: 'Other', on: true, min: 30, for: D.fors[0] });
    draft.other = '';
  }

  /* ----- taps ----- */
  const openPage = (t, v) => {
    tab = t;
    save('pt-tab', tab);
    moreView = v || '';
    sheet = null;
    window.scrollTo(0, 0);
    render();
  };
  const pop = (kind, o) => {
    sheet = Object.assign({ kind }, o);
    render();
  };
  const sure = (q) => confirm(q);
  const A = {
    retry: () => {
      loadErr = '';
      pull(true);
      render();
    },
    sub: (d) => ((S.sub = d.rv), render()),
    by: (d) => ((S.by = d.rv), render()),
    pb: (d) => ((S.pb = d.rv), render()),
    rank: (d) => {
      const a = acc(d.rk),
        r = (a.rank = a.rank || {}),
        v = r[d.rv] === d.ry ? '' : d.ry; // tap again to clear
      go('rank', { id: a.id, item: d.rv, v }, () => (v ? (r[d.rv] = v) : delete r[d.rv]));
    },
    span: (d) => ((S.span = Number(d.rv)), render()),
    more: (d) => ((S.open = d.rk), render()),
    acc: (d) => openPage('whole', 'acc:' + d.rk),
    proj: (d) => openPage('proj', 'prj:' + d.rk),
    newPros: () => pop('ro-acc'),
    editAcc: (d) => pop('ro-acc', { id: d.rk, x: acc(d.rk) }),
    activate: (d) => pop('ro-act', { id: d.rk, x: acc(d.rk) }),
    stop: (d) => pop('ro-stop', { id: d.rk, x: acc(d.rk) }),
    note: (d) => pop('ro-note', { id: d.rk }),
    chk: (d) => {
      const a = acc(d.rk),
        k = stageOf(a).name + '|' + d.rv,
        on_ = !a.chk[k];
      go('check', { id: a.id, stage: a.stage, item: d.rv, on: on_ ? '1' : '0' }, () =>
        on_ ? ((a.chk[k] = today()), (a.last = today())) : delete a.chk[k]
      );
    },
    move: (d) => {
      const a = acc(d.rk),
        n = Number(d.rv);
      go('setStage', { id: a.id, stage: n }, () =>
        Object.assign(a, { stage: n, status: n === lastStage() ? 'Client' : 'Lead', last: today() })
      );
      toast(n === lastStage() ? a.name + ' is a client' : 'Moved to ' + D.stages[n].name);
      window.scrollTo(0, 0);
    },
    delAcc: (d) => {
      const a = acc(d.rk);
      if (!sure('Delete ' + a.name + ' with its open tasks and visits? This can’t be undone.')) return;
      moreView = '';
      go('delAccount', { id: a.id }, () => (D.accounts = D.accounts.filter((x) => x !== a)), 'Deleted');
    },
    tick: (d) => {
      const t = D.tasks.find((x) => x.id === d.rk),
        on_ = !t.on;
      go('tick', { id: t.id, on: on_ ? '1' : '0' }, () =>
        Object.assign(t, { on: on_ ? today() : '', doneBy: on_ ? me() : '' })
      );
    },
    newTask: (d) => pop('ro-task', { acc: d.rk || '', proj: d.rv || '' }),
    editTask: (d) => pop('ro-task', { id: d.rk, x: D.tasks.find((x) => x.id === d.rk) }),
    delTask: (d) => {
      sheet = null;
      go('delTask', { id: d.rk }, () => (D.tasks = D.tasks.filter((x) => x.id !== d.rk)), 'Deleted');
    },
    newProj: () => pop('ro-proj'),
    editProj: (d) => pop('ro-proj', { id: d.rk, x: proj(d.rk) }),
    finish: (d) => {
      const p = proj(d.rk),
        on_ = !p.done;
      go(
        'finishProject',
        { id: p.id, on: on_ ? '1' : '0' },
        () => (p.done = on_ ? today() : ''),
        on_ ? 'Finished' : 'Reopened'
      );
    },
    delProj: (d) => {
      const p = proj(d.rk);
      if (!sure('Delete ' + p.name + ' and all its tasks? This can’t be undone.')) return;
      moreView = '';
      go('delProject', { id: p.id }, () => (D.projects = D.projects.filter((x) => x !== p)), 'Deleted');
    },
    cd: (d) => ((S.cd = d.rv), render()),
    cm: (d) => ((S.cm += Number(d.rv)), render()),
    ck: (d) => ((S.ck = d.rv), render()),
    add: () => pop('ro-add'),
    newShift: () => pop('shift', { date: S.cd || today(), start: '08:00', end: '14:00', position: 'Roasting' }),
    newEv: (d) => pop('ro-ev', { x: { kind: d.rv } }),
    book: (d) =>
      pop('ro-ev', {
        x: {
          kind: 'visit',
          acc: d.rk,
          who: acc(d.rk).owner || me(),
          place: [acc(d.rk).name, acc(d.rk).city].filter(Boolean).join(', '),
        },
      }),
    openEv: (d) => {
      const e = cal().find((x) => x.id === d.rk);
      if (!e) return;
      if (e.shift) return can('schedEdit') ? pop('shift', e.shift) : toast(e.shift.notes || 'No notes on this shift');
      pop('ro-ev', { id: e.id, x: e });
    },
    evDone: (d) => pop('ro-done', { id: d.rk, x: D.events.find((x) => x.id === d.rk) }),
    evDel: (d) => {
      sheet = null;
      go('delEvent', { id: d.rk }, () => (D.events = D.events.filter((x) => x.id !== d.rk)), 'Deleted');
    },
    apple: () => pop('ro-cal', { which: 'apple' }),
    google: () => pop('ro-cal', { which: 'google' }),
    join: async () => {
      const s = sheet;
      s.busy = true;
      render();
      try {
        s.sent = (await post({ fn: 'roastery', token: TOKEN, call: 'joinCal' })).email;
      } catch (e) {
        toast(String(e.message || e));
      }
      s.busy = false;
      render();
    },
    newStock: () => pop('ro-stk'),
    editStock: (d) => pop('ro-stk', { id: d.rk, x: D.stock.find((x) => x.id === d.rk) }),
    delStock: (d) => {
      sheet = null;
      go('delStock', { id: d.rk }, () => (D.stock = D.stock.filter((x) => x.id !== d.rk)), 'Deleted');
    },
    less: (d) => count(d.rk, -1),
    plus1: (d) => count(d.rk, 1),
    newExp: () => pop('ro-exp'),
    delExp: (d) => {
      if (sure('Delete this expense?'))
        go('delExpense', { id: d.rk }, () => (D.expenses = D.expenses.filter((x) => x.id !== d.rk)), 'Deleted');
    },
    save: (d) => pop('ro-save', { what: d.rv, id: d.rk || '', ids: d.rids ? d.rids.split(',') : [] }),
    saveAs: async (d) => {
      const s = sheet;
      s.busy = true;
      render();
      try {
        s.url = (
          await post({
            fn: 'roastery',
            token: TOKEN,
            call: 'saveDoc',
            args: { what: s.what, id: s.id, ids: s.ids, as: d.rv, days: S.span },
          })
        ).url;
      } catch (e) {
        toast(
          String(e.message || e) === 'timeout'
            ? 'Still working. Look in the Drive folder in a minute.'
            : String(e.message || e)
        );
      }
      s.busy = false;
      if (sheet === s) render();
    },
    lgOn: (d) => ((draft.items[d.rk].on = !draft.items[d.rk].on), render()),
    lgMin: (d) => ((draft.items[d.rk].min = Number(d.rv)), render()),
    lgFor: (d) => ((draft.items[d.rk].for = d.rv), render()),
    lgAdd: () => (addOther(), render()),
    lgDone: () => {
      addOther();
      const xs = draft.items.filter((x) => x.on);
      if (!xs.length) {
        render();
        return toast('Pick at least one thing you did');
      }
      const day = (data.open && data.open.date) || today(),
        items = xs.map((x) => ({ id: nid(), what: x.what, cat: x.cat, for: x.for, min: x.min }));
      sheet = null;
      draft = null;
      go(
        'shiftLog',
        { day, items },
        () => (D.log = D.log.concat(items.map((x) => Object.assign({ day, who: me() }, x))))
      );
      pass = true; // the normal clock-out takes it from here (breaks, location)
      tab = 'today';
      moreView = '';
      render();
      const b = $('[data-clock="out"]');
      if (b) b.click();
      pass = false;
    },
  };
  /* Counting: quick taps on + and − are sent once, after a short pause. */
  const waiting = {};
  function count(id, by, to) {
    const x = D.stock.find((y) => y.id === id);
    if (!x) return;
    x.n = Math.max(0, Math.round((to != null ? to : x.n + by) * 100) / 100);
    clearTimeout(waiting[id]);
    waiting[id] = setTimeout(() => go('count', { id, n: x.n }, () => (x.n = x.n)), 900);
    render();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-ro]');
    if (!b || !data || !D || b.disabled) return b && b.dataset.ro === 'retry' && D === null ? A.retry() : undefined;
    const f = A[b.dataset.ro];
    if (f) f(b.dataset);
  });
  // Clocking out asks what got done first. Runs after the app's own checks (unfinished checklists).
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest && e.target.closest('[data-clock="out"]');
      if (!b || !ro() || pass || !data.open || !D) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      startLog();
      render();
    },
    true
  );
  document.addEventListener('input', (e) => {
    if (e.target.id === 'roq') {
      S.q = e.target.value;
      $('#rolist').innerHTML = list();
      lastMainHtml = '';
    }
    if (e.target.id === 'roother' && draft) draft.other = e.target.value;
  });
  document.addEventListener('change', (e) => {
    const id = e.target.dataset && e.target.dataset.rocount;
    if (id) count(id, 0, Number(e.target.value) || 0);
  });
  document.addEventListener(
    'submit',
    (e) => {
      const m = /^ro-(\w+)$/.exec((e.target.dataset && e.target.dataset.form) || '');
      if (!m || !sheet || !D) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const v = {},
        s = sheet;
      new FormData(e.target).forEach((x, k) => (v[k] = String(x).trim()));
      const shut = () => (sheet = null);
      ({
        acc: () => {
          const id = s.id || nid();
          shut();
          if (!s.id) {
            S.sub = 'pros';
            S.q = '';
            if (tab === 'whole') moreView = '';
          }
          go('saveAccount', Object.assign({ id }, v), () =>
            s.id
              ? Object.assign(acc(id), v)
              : D.accounts.push(
                  Object.assign({ id, status: 'Prospect', stage: 0, chk: {}, last: '', owner: '', why: '' }, v)
                )
          );
          toast('Saved');
        },
        act: () => {
          const a = acc(s.id),
            task = nid();
          shut();
          S.sub = 'leads';
          S.q = '';
          tab = 'whole';
          moreView = 'acc:' + a.id;
          window.scrollTo(0, 0);
          go('activate', Object.assign({ id: a.id, task }, v), () => {
            Object.assign(a, {
              status: a.stage >= lastStage() ? 'Client' : 'Lead',
              owner: v.who,
              last: today(),
              why: '',
            });
            D.tasks.push({ id: task, t: v.t, who: v.who, due: v.due, acc: a.id, proj: '', on: '', by: me() });
          });
          toast(a.name + ' is active');
        },
        stop: () => {
          if (v.status !== 'Prospect' && !v.why) return toast('Add a reason, so it makes sense later');
          const a = acc(s.id);
          shut();
          moreView = '';
          go(
            'setStatus',
            Object.assign({ id: a.id }, v),
            () => Object.assign(a, { status: v.status, why: v.why }),
            'Saved'
          );
        },
        note: () => {
          if (!v.text) return toast('Say what happened');
          shut();
          go(
            'logContact',
            { id: s.id, text: v.text },
            () => {
              acc(s.id).last = today();
              D.history.unshift({ id: s.id, at: new Date().toISOString(), by: me(), text: v.text });
            },
            'Logged'
          );
        },
        task: () => {
          const id = s.id || nid(),
            p = Object.assign({ id, who: me() }, v, s.acc ? { acc: s.acc } : {});
          shut();
          go(
            'saveTask',
            p,
            () =>
              s.id
                ? Object.assign(
                    D.tasks.find((x) => x.id === id),
                    p
                  )
                : D.tasks.push(Object.assign({ acc: '', proj: '', on: '', by: me() }, p)),
            s.id ? 'Saved' : 'Added'
          );
        },
        proj: () => {
          const id = s.id || nid();
          shut();
          if (!s.id) moreView = 'prj:' + id;
          go(
            'saveProject',
            Object.assign({ id }, v),
            () => (s.id ? Object.assign(proj(id), v) : D.projects.push(Object.assign({ id, done: '' }, v))),
            'Saved'
          );
        },
        ev: () => {
          if (v.e <= v.s) return toast('The end has to be after the start');
          const kind = s.x.kind,
            n = s.x.id ? 1 : Number(v.rep) || 1,
            ids = s.x.id ? [s.x.id] : Array.from({ length: n }, nid),
            base = { kind, t: v.t, who: v.who, s: v.s, e: v.e, acc: v.acc || '', place: v.place, note: v.note },
            clash = ids.some((id, i) =>
              cal().some(
                (x) => x.id !== id && x.who === v.who && x.day === plus(v.day, i * 7) && x.s < v.e && v.s < x.e
              )
            );
          shut();
          S.cd = v.day;
          S.cm =
            (pd(v.day).getFullYear() - pd(today()).getFullYear()) * 12 + pd(v.day).getMonth() - pd(today()).getMonth();
          go('saveEvent', Object.assign({ ids, day: v.day }, base), () => {
            D.events = D.events
              .filter((x) => ids.indexOf(x.id) < 0)
              .concat(
                ids.map((id, i) => Object.assign({ id, done: s.x.done || '' }, base, { day: plus(v.day, i * 7) }))
              );
          });
          toast(clash ? first(v.who) + ' already has something then. Saved anyway.' : 'On the calendar');
        },
        done: () => {
          shut();
          go(
            'doneEvent',
            { id: s.id, note: v.note },
            () => {
              const x = D.events.find((y) => y.id === s.id);
              x.done = today();
            },
            'Visit done'
          );
        },
        stk: () => {
          const id = s.id || nid(),
            p = Object.assign({ id }, v, { n: Number(v.n) || 0, par: Number(v.par) || 0, g: v.g || 'Other' });
          shut();
          go(
            'saveStock',
            p,
            () =>
              s.id
                ? Object.assign(
                    D.stock.find((x) => x.id === id),
                    p
                  )
                : D.stock.push(p),
            'Saved'
          );
        },
        exp: () => {
          const p = Object.assign({ id: nid() }, v);
          shut();
          go('addExpense', p, () => D.expenses.unshift(Object.assign({ by: me() }, p)), 'Logged');
        },
      })[m[1]]();
      if (sheet !== s) render();
    },
    true
  );

  const css = document.createElement('style');
  css.textContent = `
.ro-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.ro-head h1{margin:0!important;min-width:0;flex:1;overflow-wrap:anywhere}.ro-head .btn{flex:none}
.nl-panel>p{margin:6px 0 0}.nl-panel .btn.go{background:var(--go-bg);color:var(--go-fg);border-color:var(--go-bg)}.nl-panel .ro-seg{margin:12px 0 0}.nl-panel+h2{margin-top:0}
.ro-row{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:12px;flex:1;min-width:0;width:100%;min-height:58px;padding:10px 0;border-top:1px solid var(--line)}span.ro-row,.ro-row:disabled{cursor:default}.ro-row:focus-visible,.ro-chip:focus-visible,.ro-edit:focus-visible,.ro-cal button:focus-visible{outline:3px solid var(--mark);outline-offset:2px}
.ro-t{flex:1;min-width:0;overflow-wrap:anywhere}.ro-t b,.ro-t small{display:block}.ro-t b{font-weight:600}.ro-t small,.ro-his small{font-size:.92rem;color:var(--muted)}.ro-t .ro-warn,.ro-warn{color:var(--warn);font-weight:600}
.ro-task{display:flex;align-items:center;gap:8px;border-top:1px solid var(--line)}.ro-task .ro-row{border-top:0}.ro-task.did b{font-weight:400;color:var(--muted);text-decoration:line-through}.ro-edit{all:unset;box-sizing:border-box;cursor:pointer;flex:none;min-height:44px;min-width:44px;display:grid;place-items:center;padding:0 6px;font-size:.92rem;font-weight:600;color:var(--accent)}
.ro-box{flex:none;width:28px;height:28px;box-sizing:border-box;border:2px solid var(--ink);border-radius:6px;display:grid;place-items:center}.ro-box.on{background:var(--ink);color:var(--paper)}
.ro-search{width:100%;box-sizing:border-box;min-height:48px;font-size:16px}.ro-flow{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
.ro-chip{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:6px 12px;border:2px solid color-mix(in srgb,var(--ink) 22%,transparent);border-radius:6px;font-weight:600;font-size:.92rem}.ro-chip[aria-pressed=true]{background:var(--go-bg);border-color:var(--go-bg);color:var(--go-fg)}
.ro-geo{display:flex;justify-content:space-between;align-items:baseline;gap:10px;background:var(--soft);margin:18px -20px 0;padding:8px 20px}.ro-geo h2{margin:0!important}.ro-city{font:600 1rem/1.3 var(--body);color:var(--accent);margin:14px 0 4px}
.ro-steps{display:grid;grid-template-columns:repeat(var(--n),minmax(min-content,1fr));gap:4px;margin-top:14px;font-size:.82rem;font-weight:500}.ro-steps div{border-top:6px solid color-mix(in srgb,var(--ink) 20%,transparent);padding-top:5px}.ro-steps .y{border-color:var(--ink)}.ro-steps .now{border-color:var(--mark)}.ro-count b{display:block;font:800 1.7rem/1.2 var(--head)}
.ro-bar{display:block;height:9px;border-radius:4px;background:color-mix(in srgb,var(--ink) 14%,transparent);overflow:hidden;margin-top:6px}.ro-bar i{display:block;height:100%;background:var(--ink)}.ro-meter{display:grid;grid-template-columns:1fr auto;margin:10px 0}.ro-meter .ro-bar{grid-column:1/-1}
.ro-his{border-top:1px solid var(--line);padding:10px 0}.ro-his b{font-weight:500;display:block}.ro-pre{white-space:pre-wrap;overflow-wrap:anywhere}.ro-gap{margin-top:14px!important}.ro-none{padding:14px 0;color:var(--muted)}.ro-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-bottom:8px}.ro-stack{display:grid;gap:10px;margin-top:14px}
.ro-lv{flex:none;width:34px;height:34px;box-sizing:border-box;border-radius:8px;display:grid;place-items:center;font-weight:700;font-size:1.05rem;border:2px solid var(--ink);color:var(--ink)}.ro-lv.l4,.ro-lv.l5{background:var(--ink);color:var(--card)}.ro-lv.est{border-style:dashed}.ro-lv.l0,.ro-lv.l1{border-color:var(--muted);color:var(--muted)}
.ro-rank{display:flex;align-items:center;gap:12px;padding:6px 0 10px}.ro-q{display:flex;align-items:center;justify-content:space-between;gap:12px;border-top:1px solid var(--line);padding:8px 0}.ro-q>span:last-child{display:flex;gap:6px;flex:none}
.ro-mon{display:flex;align-items:center;justify-content:space-between}.ro-mon h2{margin:0!important}.ro-mon .btn{min-width:48px}
.ro-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;text-align:center;margin-top:6px}.ro-cal>span{font-size:.85rem;font-weight:600;color:var(--muted)}.ro-cal button{all:unset;box-sizing:border-box;cursor:pointer;min-height:48px;border:2px solid transparent;border-radius:6px;display:grid;align-content:center;justify-items:center;gap:4px;font-weight:500}.ro-cal .now{border-color:var(--mark);font-weight:700}.ro-cal [aria-pressed=true]{background:var(--go-bg);color:var(--go-fg)}
.ro-dots{display:flex;gap:3px;height:7px}.ro-dot{flex:none;display:inline-block;width:11px;height:11px;border-radius:50%;background:var(--mark)}.ro-dots .ro-dot{width:7px;height:7px}.ro-dot.visit{background:var(--ok)}.ro-dot.event{background:var(--warn)}[aria-pressed=true] .ro-dot{box-shadow:0 0 0 1px var(--go-fg)}
.ro-count1{display:flex;align-items:center;gap:5px;flex:none}.ro-count1 .btn{min-width:44px;padding:8px 0}.ro-count1 input{width:70px;min-height:44px;box-sizing:border-box;text-align:center;font-size:16px}.ro-pick{border-top:1px solid var(--line);padding:2px 0 8px}.ro-pick .ro-row{border:0;min-height:50px}.ro-pick .ro-flow{margin:4px 0 6px 40px}
#top #rochat{position:relative;margin:-4px 0 -4px auto}#rochat .n{position:absolute;top:0;right:-2px;min-width:20px;height:20px;box-sizing:border-box;padding:0 5px;border-radius:10px;font:600 .82rem/20px var(--body);text-align:center;background:var(--ink);color:var(--paper)}
@media(max-width:379px){.ro-head h1{font-size:1.4rem!important}.ro-seg button{padding:6px 4px!important;font-size:.88rem!important}}
@media(min-width:1000px){.ro-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:36px;align-items:start}.ro-cols>div>h2:first-child{margin-top:8px}.ro-geo{margin-left:0;margin-right:0;border-radius:6px}}`;
  document.head.appendChild(css);

  /* ----- what app.js asks for ----- */
  return {
    tabs: () =>
      [
        ['today', 'Today'],
        L() && ['whole', 'Wholesale'],
        ['cal', 'Calendar'],
        ['proj', 'Projects'],
        !L() && on('chat') && ['chat', 'Chat'],
        M() ? ['mgr', 'Manage'] : ['more', 'Find'],
      ].filter(Boolean),
    /** Pages of ours, or '' for everything else. */
    view() {
      const R = /^ro-(over|stock|exp|tools)$/.exec(moreView),
        ours = tab === 'whole' || tab === 'cal' || tab === 'proj' || ((tab === 'more' || tab === 'mgr') && R);
      if (!ours) return '';
      pull();
      if (tab === 'whole' && !L()) tab = 'today';
      if (tab === 'today') return '';
      if (R && R[1] === 'tools' && (tab === 'more' || tab === 'mgr')) return toolsHub();
      if (!D) return wait();
      if (tab === 'whole') return whole();
      if (tab === 'cal') return calendar();
      if (tab === 'proj') return projects();
      return { over: overview, stock, exp: () => (L() ? expenses() : stock()) }[R[1]]();
    },
    today() {
      pull();
      return todayView();
    },
    sheet: () => (D ? sheetView() : ''),
    repeat: repSel,
    toolsHub,
    /** Tiles for the Manage screen and rows for Find: [page, name, icon]. */
    pages: () =>
      [
        M() && ['ro-over', 'Overview', 'numbers'],
        ['ro-stock', 'Stock', 'inventory'],
        L() && ['ro-exp', 'Expenses', 'expense'],
        L() && ['miles', 'Mileage', 'car'],
        ['ro-tools', 'Tools', 'tools'],
      ].filter(Boolean),
    saveCup: (ids) =>
      btn(
        'save',
        'Save to Google',
        `data-rv="cuppings" data-rids="${E(ids.join(','))}" ${ids.length ? '' : 'disabled'}`
      ),
    /** Chat has no button on a manager's or lead's bar here, so it sits in the top bar. */
    top() {
      let b = $('#rochat');
      const want = ro() && L() && on('chat') && !wide();
      if (!want) return b && b.remove();
      if (!b) {
        b = document.createElement('button');
        b.id = 'rochat';
        b.className = 'icon';
        b.dataset.tab = 'chat';
        $('#refresh').before(b);
      }
      const n = (data.channels || []).reduce((x, c) => x + (Number(c.unread) || 0), 0);
      b.setAttribute('aria-label', n ? 'Chat, ' + n + ' unread' : 'Chat');
      b.innerHTML = nlSvg('chat', 24) + (n ? `<span class="n">${n}</span>` : '');
    },
    refresh: () => pull(true),
  };
})();
render();
