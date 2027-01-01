/* Mileage log for the company vehicle (server: backend/Mileage.gs). One log, kept on the roastery's sheet.
   The roastery app and the Richardson app both open it (app.js loads this file the first time the page is opened).
   At Richardson it talks straight to the roastery's server with this person's own roastery sign-in, kept under the same
   name the roastery app uses (ro-pt-token), so signing in to either one covers both on this device. */
'use strict';
window.MILES = (() => {
  let D = null,
    who = '', // whose answer D is: the sign-in it came with
    at = 0,
    err = '',
    loading = false,
    busy = false; // signing in
  const S = { range: 'this', all: false },
    E = esc,
    USES = ['Roastery', 'Shop', 'Personal'],
    IDEAS = ['Wholesale', 'Delivery', 'Errands', 'Meeting'],
    num = (n) => Number(n).toLocaleString('en-US'),
    mi = (n) => num(n) + (n === 1 ? ' mile' : ' miles'),
    val = (v) => {
      const t = String(v == null ? '' : v).replace(/[,\s]/g, '');
      return /^\d{1,7}(\.\d+)?$/.test(t) ? Math.floor(Number(t)) : null;
    },
    nid = () => 'm' + (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).slice(-13).padStart(13, '0'),
    clock = () => pad(Math.floor(shopMins() / 60)) + ':' + pad(shopMins() % 60);

  /* ----- talking to the roastery's server ----- */
  const away = () => !ro();
  function token() {
    if (!away()) return TOKEN;
    try {
      return localStorage.getItem(mlLoc.ns + 'pt-token') || '';
    } catch (_) {
      return '';
    }
  }
  function keep(t, name) {
    try {
      if (t) localStorage.setItem(mlLoc.ns + 'pt-token', t);
      else localStorage.removeItem(mlLoc.ns + 'pt-token');
      if (name) localStorage.setItem(mlLoc.ns + 'pt-last', name);
    } catch (_) {}
  }
  async function send(body) {
    const ctl = new AbortController(),
      t = setTimeout(() => ctl.abort(), 90000);
    try {
      const r = await fetch(away() ? mlLoc.api : API, { method: 'POST', body: JSON.stringify(body), signal: ctl.signal, redirect: 'follow' }),
        out = await r.json();
      if (out && out.error) throw new Error(out.error);
      return out;
    } catch (e) {
      const m = String(e.message || e);
      if (e.name === 'AbortError') throw new Error('The server took too long. Try again.');
      if (/fetch|network|load failed|JSON/i.test(m)) throw new Error('Couldn’t reach the server. Check your connection and try again.');
      if (/^Unknown request/.test(m)) throw new Error('The roastery’s server is still updating. Try again in a few minutes.');
      throw new Error(m);
    } finally {
      clearTimeout(t);
    }
  }
  async function ask(call, args) {
    const tok = token();
    try {
      return await send({ fn: 'roastery', token: tok, call, args: args || {} });
    } catch (e) {
      if (!/^signin/.test(e.message)) throw e;
      if (away()) {
        if (token() === tok) keep('');
        D = null;
        if (sheet && /^ml-/.test(sheet.kind)) sheet = null;
        render();
      } else signOut(e.message.replace(/^signin:\s*/, ''));
      throw new Error('Sign in again to carry on');
    }
  }
  function take(r) {
    D = r;
    who = token();
    at = Date.now();
    err = '';
    stashPut('miles', { who: who.slice(0, 40), d: r });
  }
  async function pull(force) {
    if (loading || !token() || (!force && at && who === token() && Date.now() - at < 30000)) return;
    loading = true;
    const t = token();
    try {
      const r = await ask('mlLoad');
      if (t === token()) take(r);
      nag(true);
    } catch (e) {
      err = e.message;
      at = Date.now() - 15000; // another try in 15 seconds, not on every redraw
      who = t;
    }
    loading = false;
    render();
  }
  setInterval(() => {
    if (here() && !document.hidden && !sheet) pull();
  }, 30000);
  const here = () => !!data && moreView === 'miles' && (tab === 'mgr' || tab === 'more') && mlOn();

  /** The last copy kept on this device straight away, then the server's. */
  function fresh() {
    if (who !== token()) {
      const s = stashGet('miles');
      D = s && s.who === token().slice(0, 40) ? s.d : null;
      at = 0;
      err = '';
    }
    pull();
  }

  /* ----- an open trip asks to be ended every time its driver opens the app, here or at Richardson ----- */
  let due = !window.PT_ASKED, // just opened, and not asked yet
    picking = false; // the camera or photo library is open: coming back from it isn't "opening the app"
  function nag(sure) {
    const o = D && mlOn() && open();
    if (sure && sheet && sheet.nag && !(o && o.id === sheet.t.id) && !sheet.reading && !sheet.photo && !sheet.typed && !sheet.saving) sheet = null; // ended on another phone
    if (!due || document.hidden) return;
    if (sheet || viewer || runner) return void (sure && (due = false)); // busy with something else
    if (o && o.who === D.me.name) {
      due = false;
      endTrip(true);
    } else if (sure) due = false;
  }
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.matches && e.target.matches('input[type=file]')) picking = true;
    },
    true
  );
  ['change', 'cancel'].forEach((n) => document.addEventListener(n, () => setTimeout(() => (picking = false), 1000), true)); // a computer's file window never hides the app
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !data || !mlOn() || !token()) return;
    if (picking) return void (picking = false);
    due = true;
    fresh();
    nag();
    pull(true);
  });

  /* ----- at the roastery: a card at the top of Today, and a car in the top bar of every screen ----- */
  function card() {
    fresh();
    const o = D && open(),
      my = o && o.who === D.me.name;
    return `<section class="ml-card ${o ? 'out' : ''}" aria-label="Company vehicle">${nlSvg('car', 30)}<div class="ml-t"><b>${o ? (my ? 'You’re on a trip' : E(first(o.who)) + ' has the vehicle') : 'Company vehicle'}</b><small>${o ? `${what(o)}${o.s ? ', left at ' + t12(o.s) : ''}` : D ? (D.odo ? num(D.odo) + ' miles at the last reading' : 'No trips yet') : err ? E(err) : 'Loading…'}</small></div>
      <div class="btns">${D ? (o ? b('end', 'End the trip', '', 'go') : b('start', 'Start a trip', '', 'go')) : ''}<button type="button" class="btn" data-more="miles">Mileage log</button></div></section>`;
  }
  function top() {
    let x = $('#romiles');
    if (!ro() || !mlOn() || wide()) return x && x.remove();
    if (!x) {
      x = document.createElement('button');
      x.id = 'romiles';
      x.className = 'icon';
      x.dataset.ml = 'quick';
      ($('#rochat') || $('#refresh')).before(x);
    }
    const o = D && open();
    x.classList.toggle('out', !!o);
    x.setAttribute('aria-label', o ? 'Trip in progress. End it' : 'Start a trip');
    x.innerHTML = nlSvg('car', 24);
  }

  /* ----- the page ----- */
  const b = (act, label, x, cls) => `<button type="button" class="btn ${cls || ''}" data-ml="${act}" ${x || ''}>${label}</button>`,
    open = () => D.trips.find((x) => x.to == null),
    what = (x) => E([x.for, x.note].filter(Boolean).join(': ')),
    month = (n) => {
      const d = pd(D.today);
      d.setDate(1);
      d.setMonth(d.getMonth() + n);
      return ymdOf(d).slice(0, 7);
    },
    period = () => (S.range === 'year' ? D.today.slice(0, 4) : month(S.range === 'last' ? -1 : 0)),
    mine = (x) => D.me.role === 'Manager' || x.who === D.me.name;
  function view() {
    const top = (right, under) => `<div class="nl-panel"><div class="ml-head"><h1>Mileage</h1>${right || ''}</div>${under || ''}</div>`;
    if (!token()) return top('', '<p>The company vehicle’s log. It’s kept at the roastery.</p>') + signIn();
    fresh();
    if (!D) return top() + (err ? `<p>${E(err)}</p><div class="btns ml-gap">${b('retry', 'Try again', '', 'go')}${away() ? b('out', 'Use a different sign-in') : ''}</div>` : '<p class="sub">Loading…</p>');
    const o = open(),
      p = period(),
      sums = {};
    Object.keys(D.months).forEach((m) => m.indexOf(p) === 0 && Object.keys(D.months[m]).forEach((k) => (sums[k] = (sums[k] || 0) + D.months[m][k])));
    const keys = USES.concat(Object.keys(sums).filter((k) => USES.indexOf(k) < 0)),
      most = Math.max(1, ...Object.values(sums)),
      total = Object.keys(sums).reduce((n, k) => n + (k === 'Not logged' ? 0 : sums[k]), 0),
      xs = D.trips.filter((x) => x.day.indexOf(p) === 0).reverse(),
      shown = S.all ? xs : xs.slice(0, 20);
    return `${top(
      '',
      o
        ? `<p class="ml-odo"><b>${E(first(o.who))} is on a trip</b></p><p>${what(o)}. Left ${o.day === D.today ? '' : shortDay(o.day) + ' '}${o.s ? 'at ' + t12(o.s) + ' ' : ''}with ${num(o.from)} on the odometer.</p><div class="btns ml-gap">${b('end', 'End the trip', '', 'go')}${mine(o) ? b('edit', 'Edit', `data-id="${E(o.id)}"`) : ''}</div>`
        : `<p class="ml-odo">${D.odo ? `<b>${num(D.odo)}</b> miles at the last reading` : 'Start the first trip with a photo of the odometer.'}</p><div class="btns ml-gap">${b('start', 'Start a trip', '', 'go')}</div>`
    )}
      ${err ? `<p class="ml-warn">${E(err)}</p>` : ''}
      <div class="seg ml-seg" style="margin:14px 0">${[['this', 'This month'], ['last', 'Last month'], ['year', 'This year']].map(([k, n]) => `<button type="button" data-ml="range" data-v="${k}" aria-pressed="${S.range === k}">${n}</button>`).join('')}</div>
      <div class="ml-cols"><div><h2>${mi(total)} logged</h2>${keys.map((k) => `<div class="ml-meter"><span>${E(k)}</span><b>${num(sums[k] || 0)}</b><span class="ml-bar ${k === 'Not logged' ? 'gap' : ''}"><i style="width:${((sums[k] || 0) / most) * 100}%"></i></span></div>`).join('')}
      <div class="btns ml-gap">${b('save', 'Save to Google')}</div></div>
      <div><div class="ml-head"><h2>Trips</h2>${b('past', 'Add a past trip', '', 'sm')}</div>${shown.map(row).join('') || '<p class="sub">No trips here yet.</p>'}
      ${xs.length > shown.length ? `<div class="btns ml-gap">${b('all', `Show all ${xs.length}`)}</div>` : ''}${S.range === 'year' ? '<p class="sub ml-gap">The list goes back 100 days. The totals and the saved report cover the whole year.</p>' : ''}</div></div>`;
  }
  const row = (x) =>
    `<button type="button" class="ml-row" data-ml="edit" data-id="${E(x.id)}"><span class="ml-t"><b>${what(x)}</b><small>${shortDay(x.day)}, ${E(first(x.who))}, ${num(x.from)} ${x.to == null ? 'and still out' : 'to ' + num(x.to)}</small></span><b>${x.to == null ? 'Open' : num(x.miles) + ' mi'}</b></button>${x.gap ? `<div class="ml-row ml-gapr"><span class="ml-t"><b class="ml-warn">${mi(x.gap)} not logged</b><small>${num(x.from - x.gap)} to ${num(x.from)}</small></span>${b('fill', 'Log it', `data-id="${E(x.id)}"`, 'sm')}</div>` : ''}`;
  const signIn = () => {
    let last = '';
    try {
      last = localStorage.getItem(mlLoc.ns + 'pt-last') || '';
    } catch (_) {}
    return `<form class="ml-form" data-form="ml-sign" style="max-width:420px"><p><b>Sign in to the roastery once</b></p><p class="sub" style="margin-top:-8px">Use your roastery name and code. This ${deviceKind()} keeps it until the roastery asks for the code again.</p>
      <label class="f">First name<input name="name" autocomplete="username" autocapitalize="words" spellcheck="false" maxlength="60" value="${E(last || first(data.me.name))}"></label>
      <label class="f">4-digit code<input name="code" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"></label>
      <button class="btn go" ${busy ? 'disabled' : ''}>${busy ? 'Signing in…' : 'Sign in'}</button></form>`;
  };

  /* ----- pop-ups. sheet.html is drawn only when something here changes, so a background refresh never takes the keyboard away ----- */
  const shell = (title, body, shut) =>
    `<div class="sheet" role="dialog" aria-label="${E(title)}"><div class="sheet-in"><div class="ml-head"><h1>${E(title)}</h1><button type="button" class="btn sm" data-closesheet>${shut || 'Close'}</button></div>${body}</div></div>`;
  function draw(s) {
    s.html = s.kind === 'ml-save' ? saveHtml(s) : tripHtml(s);
    if (sheet === s) render();
  }
  function pop(s) {
    sheet = s;
    draw(s);
  }
  const TITLE = { start: 'Start a trip', end: 'End the trip', past: 'Add a past trip', edit: 'Edit trip' };
  const sum = (s) => {
    const f = val(s.t.from),
      t = val(s.t.to);
    return s.mode === 'start' || f == null || t == null ? '' : t < f ? 'The ending reading is lower than the start.' : mi(t - f);
  };
  function tripHtml(s) {
    const t = s.t,
      field = s.mode === 'start' ? 'from' : 'to',
      odo = (k, label) => `<label class="f">${label}<input data-mlf="${k}" inputmode="numeric" autocomplete="off" maxlength="9" value="${E(t[k] == null ? '' : t[k])}" placeholder="e.g. ${num((k === 'to' ? val(t.from) : D.odo) || 42180)}"></label>`,
      // someone else's trip: a lead can end it, and change nothing else
      limited = s.mode === 'end' && !mine(t),
      look = s.mode === 'edit' && !mine(t),
      pics = [t.p1 && b('pic', 'Starting photo', `data-id="${E(t.id)}"`), t.p2 && b('pic', 'Ending photo', `data-id="${E(t.id)}" data-end="1"`)].filter(Boolean).join('');
    if (look)
      return shell('Trip', `<p><b>${what(t)}</b></p><p>${shortDay(t.day)}, ${E(t.who)}</p><p>${num(t.from)} ${t.to == null ? 'and still out' : `to ${num(t.to)}, ${mi(t.miles)}`}</p>${pics ? `<div class="btns ml-gap">${pics}</div>` : ''}`);
    return shell(
      s.nag ? 'Is your trip over?' : TITLE[s.mode],
      `<div class="ml-form">${
        s.mode === 'edit'
          ? ''
          : `<label class="btn ${s.photo || s.reading ? '' : 'go'} ml-cam">${s.reading ? 'Reading the photo…' : s.photo ? 'Retake the photo' : 'Take a photo of the odometer'}<input type="file" accept="image/*" capture="environment" data-mlphoto ${s.reading ? 'disabled' : ''}></label>${s.shot ? `<img class="ml-shot" src="${s.shot}" alt="Your odometer photo">` : ''}${s.say ? `<p role="status" class="${s.bad ? 'ml-warn' : ''}">${E(s.say)}</p>` : ''}`
      }${s.mode === 'past' || (s.mode === 'edit' && mine(t)) ? odo('from', 'Starting odometer') : s.mode === 'end' ? `<p class="sub">Started at ${num(t.from)}${t.s ? ', ' + (t.day === D.today ? '' : shortDay(t.day) + ' ') + t12(t.s) : ''}</p>` : ''}${s.mode === 'edit' && t.to0 == null ? '' : odo(field, s.mode === 'start' ? 'Odometer' : 'Ending odometer')}${
        s.mode === 'start' && D.odo ? `<div class="ml-chips">${chip('same', '', `Same as last time, ${num(D.odo)}`, val(t.from) === D.odo)}</div>` : ''
      }<p id="mlsum" aria-live="polite"><b>${sum(s)}</b></p>
      ${
        limited
          ? `<p>${what(t)}, ${E(first(t.who))}</p>`
          : `<div class="f" role="group" aria-label="Who was it for"><span>For</span><div class="ml-chips">${USES.map((u) => chip('for', u, u, t.for === u)).join('')}</div></div>
      <label class="f">Details<input data-mlf="note" maxlength="200" value="${E(t.note || '')}" placeholder="Where to, and why"></label><div class="ml-chips">${IDEAS.map((i) => chip('idea', i, i, String(t.note || '').indexOf(i) === 0)).join('')}</div>`
      }${s.mode === 'past' || s.mode === 'edit' ? `<div class="two"><label class="f">Date<input type="date" data-mlf="day" max="${D.today}" value="${E(t.day)}"></label>${D.drivers.length > 1 ? `<label class="f">Driver<select data-mlf="who">${[...new Set([t.who].concat(D.drivers))].map((n) => `<option ${n === t.who ? 'selected' : ''}>${E(n)}</option>`).join('')}</select></label>` : ''}</div>` : ''}
      ${s.err ? `<p class="ml-warn" role="alert">${E(s.err)}</p>` : ''}<div class="btns">${b('go', s.saving ? 'Saving…' : { start: 'Start', end: 'End trip', past: 'Add trip', edit: 'Save' }[s.mode], s.saving ? 'disabled' : '', 'go')}${s.mode === 'edit' ? pics + b('del', 'Delete', s.saving ? 'disabled' : '') : ''}</div></div>`,
      s.nag && 'Still driving'
    );
  }
  const chip = (act, v, label, on_) => `<button type="button" class="ml-chip" data-ml="${act}" data-v="${E(v)}" aria-pressed="${!!on_}">${E(label)}</button>`;
  const endTrip = (nag_) => trip('end', Object.assign({}, open(), { to: '' }), nag_);
  const trip = (mode, t, nag_) => pop({ kind: 'ml-trip', mode, nag: !!nag_, t: Object.assign({ id: nid(), for: '', note: '', from: '', to: '', day: D.today, who: D.me.name }, t), typed: false });
  const saveHtml = (s) =>
    shell(
      'Save to Google',
      s.url
        ? `<p>Saved. It’s in the roastery’s Drive folder, under Mileage reports.</p><div class="btns ml-gap"><a class="btn go" href="${E(s.url)}" target="_blank" rel="noopener">Open it</a></div>`
        : s.saving
          ? '<p class="sub">Making the file. This can take up to a minute…</p>'
          : `<p>Totals and every trip for ${s.period.length === 4 ? s.period : pd(s.period + '-01').toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}.</p>${s.err ? `<p class="ml-warn">${E(s.err)}</p>` : ''}<div class="btns ml-gap">${b('saveAs', 'Google Sheet', 'data-v="sheet"', 'go')}${b('saveAs', 'PDF', 'data-v="pdf"')}</div>`
    );

  async function photo(s, file) {
    const k = s.mode === 'start' ? 'from' : 'to';
    Object.assign(s, { reading: true, say: 'You can fill in the rest while it reads.', bad: false, typed: false, odd: false, err: '', photo: '', shot: '' });
    draw(s);
    try {
      const pic = await shrinkPhoto(file);
      s.shot = pic;
      draw(s);
      const r = await ask('mlRead', { photo: pic });
      s.photo = r.photo;
      if (r.n && !s.typed) {
        s.t[k] = String(r.n);
        s.say = `It reads ${num(r.n)}. Check that against the photo.`;
      } else if (!r.n) s.say = s.typed ? 'Photo saved.' : 'The photo is saved, but the number wasn’t clear. Type it in.';
      else s.say = val(s.t[k]) === r.n ? 'Photo saved. It matches what you typed.' : `Photo saved. It looks like ${num(r.n)}, so check what you typed.`;
      s.odd = !!r.n && val(s.t[k]) !== r.n;
      s.bad = s.odd || (!r.n && !s.typed);
    } catch (e) {
      s.say = 'The photo didn’t save: ' + e.message + ' You can type the number instead.';
      s.bad = true;
    }
    s.reading = false;
    draw(s);
  }
  async function saveTrip(s) {
    const t = s.t,
      f = val(t.from),
      e = val(t.to),
      stop = (m) => ((s.err = m), draw(s));
    if (s.saving) return;
    if (s.reading && (s.mode === 'start' ? f : e) == null) return stop('Still reading the photo. Give it a few seconds, or type the number');
    if (s.mode === 'start' ? f == null : f == null || (e == null && !(s.mode === 'edit' && t.to0 == null))) return stop('Add the odometer reading');
    if (s.mode !== 'start' && e != null && e < f) return stop('The ending reading is lower than the start');
    if (!t.for) return stop('Pick who the trip was for');
    if (e != null && s.mode !== 'start' && e - f > 1000 && !confirm(`That’s ${mi(e - f)} in one trip. Is that right?`)) return;
    s.saving = true;
    s.err = '';
    draw(s);
    if (s.reading) {
      await s.up; // the photo is still on its way: save them together
      if (s.odd) return (s.saving = false), draw(s); // it reads something else: look first
    }
    const a = { id: t.id, from: f, to: s.mode === 'start' || e == null ? '' : e, for: t.for, note: String(t.note || '').trim() };
    if (s.mode === 'start') Object.assign(a, { day: T(), s: clock(), p1: s.photo || '' });
    if (s.mode === 'end') Object.assign(a, { e: clock(), p2: s.photo || '' });
    if (s.mode === 'past') Object.assign(a, { day: t.day, who: t.who, p2: s.photo || '' });
    if (s.mode === 'edit') Object.assign(a, { day: t.day, who: t.who });
    try {
      take(await ask('mlSave', a));
      if (sheet === s) sheet = null;
      toast(s.mode === 'start' ? 'Trip started. Take another photo when you’re back.' : s.mode === 'end' || s.mode === 'past' ? `${mi(e - f)} logged` : 'Saved');
    } catch (x) {
      s.saving = false;
      s.err = x.message;
      if (sheet !== s) return toast('Not saved: ' + x.message);
      return draw(s);
    }
    render();
  }
  const A = {
    retry: () => ((err = ''), (at = 0), pull(true), render()),
    out: () => (keep(''), (D = null), render()),
    range: (d) => ((S.range = d.v), (S.all = false), render()),
    all: () => ((S.all = true), render()),
    start: () => trip('start'),
    end: () => endTrip(),
    /** The car in the top bar: straight to what's next, or the log while it's loading or someone else has the vehicle. */
    quick: () => {
      const o = D && open();
      if (D && !o) return trip('start');
      if (o && o.who === D.me.name) return endTrip();
      tab = mgrOwns('miles') ? 'mgr' : 'more';
      moreView = 'miles';
      window.scrollTo(0, 0);
      render();
    },
    past: () => trip('past', { from: D.odo && !open() ? D.odo : '' }),
    fill: (d) => {
      const x = D.trips.find((y) => y.id === d.id);
      trip('past', { from: x.from - x.gap, to: x.from, day: x.day });
    },
    edit: (d) => {
      const x = D.trips.find((y) => y.id === d.id);
      trip('edit', Object.assign({}, x, { to0: x.to }));
    },
    same: () => ((sheet.t.from = String(D.odo)), (sheet.typed = true), draw(sheet)),
    for: (d) => ((sheet.t.for = d.v), (sheet.err = ''), draw(sheet)),
    idea: (d) => {
      const t = sheet.t,
        rest = String(t.note || '').replace(new RegExp('^(' + IDEAS.join('|') + ')(, )?'), ''); // one at a time; what was typed stays
      t.note = String(t.note || '').indexOf(d.v) === 0 ? rest : d.v + (rest ? ', ' + rest : '');
      draw(sheet);
    },
    go: () => saveTrip(sheet),
    del: async () => {
      const s = sheet;
      if (!confirm('Delete this trip? Its miles will show as not logged.')) return;
      s.saving = true;
      draw(s);
      try {
        take(await ask('mlDel', { id: s.t.id }));
        if (sheet === s) sheet = null;
        toast('Deleted');
        render();
      } catch (e) {
        s.saving = false;
        s.err = e.message;
        draw(s);
      }
    },
    pic: async (d) => {
      toast('Opening the photo…');
      try {
        zoomPic((await ask('mlPhoto', { id: d.id, end: d.end || '' })).photo);
      } catch (e) {
        toast(e.message);
      }
    },
    save: () => pop({ kind: 'ml-save', period: period() }),
    saveAs: async (d) => {
      const s = sheet;
      s.saving = true;
      s.err = '';
      draw(s);
      try {
        s.url = (await ask('saveDoc', { what: 'mileage', as: d.v, period: s.period })).url;
      } catch (e) {
        s.err = e.message;
      }
      s.saving = false;
      draw(s);
    },
  };
  document.addEventListener('click', (e) => {
    const x = e.target.closest && e.target.closest('[data-ml]');
    if (!x || !data || x.disabled) return;
    if (A[x.dataset.ml] && (D || /^(retry|out|quick)$/.test(x.dataset.ml))) A[x.dataset.ml](x.dataset);
  });
  const typed = (e) => {
    const k = e.target.dataset && e.target.dataset.mlf;
    if (!k || !sheet || sheet.kind !== 'ml-trip') return;
    sheet.t[k] = e.target.value;
    if (k === (sheet.mode === 'start' ? 'from' : 'to')) sheet.typed = !!e.target.value.trim();
    const m = $('#mlsum b');
    if (m) m.textContent = sum(sheet);
  };
  document.addEventListener('input', typed);
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.dataset || t.dataset.mlphoto === undefined) return typed(e);
    const f = t.files && t.files[0];
    if (f && sheet && sheet.kind === 'ml-trip') sheet.up = photo(sheet, f);
  });
  document.addEventListener(
    'submit',
    async (e) => {
      if (!e.target.dataset || e.target.dataset.form !== 'ml-sign') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const name = e.target.elements.name.value.trim(),
        code = e.target.elements.code.value.trim();
      if (busy) return;
      if (!name || !/^\d{4}$/.test(code)) return toast('Type your first name and your 4-digit code');
      busy = true;
      render();
      try {
        const r = await send({ fn: 'signIn', name, code });
        if (!/^(Manager|Lead)$/.test(r.role)) throw new Error('The mileage log is for the roastery’s managers and leads');
        keep(r.token, name);
        at = 0;
      } catch (x) {
        toast(x.message);
      }
      busy = false;
      render();
    },
    true
  );

  const css = document.createElement('style');
  css.textContent = `
.ml-form{display:grid;gap:14px;padding-top:14px}.ml-form>*{margin:0!important;min-width:0}.ml-form>p:empty,.ml-form>p:has(>b:empty){display:none}.ml-form>label.f+.ml-chips{margin-top:-6px!important}
.ml-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.ml-head h1{margin:0!important;flex:1;min-width:0}.ml-head .btn{flex:none}
.nl-panel>p{margin:6px 0 0}.nl-panel .btn.go{background:var(--go-bg);color:var(--go-fg);border-color:var(--go-bg)}.ml-odo b{font:800 1.7rem/1.2 var(--head)}.ml-gap{margin-top:14px!important}
.ml-warn{color:var(--warn)!important;font-weight:600}
.ml-row{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;min-height:58px;padding:10px 0;border-top:1px solid var(--line)}button.ml-row{cursor:pointer}.ml-row:focus-visible,.ml-chip:focus-visible,.ml-cam:focus-within{outline:3px solid var(--mark);outline-offset:2px}.ml-row>b{flex:none}
.ml-t{flex:1;min-width:0;overflow-wrap:anywhere}.ml-t b,.ml-t small{display:block}.ml-t b{font-weight:600}.ml-t small{font-size:.92rem;color:var(--muted)}
.ml-meter{display:grid;grid-template-columns:1fr auto;margin:10px 0}.ml-bar{grid-column:1/-1;display:block;height:9px;border-radius:4px;background:color-mix(in srgb,var(--ink) 14%,transparent);overflow:hidden;margin-top:6px}.ml-bar i{display:block;height:100%;background:var(--ink)}.ml-bar.gap i{background:var(--warn)}
.ml-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.ml-chip{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;min-height:44px;padding:6px 12px;border:2px solid color-mix(in srgb,var(--ink) 22%,transparent);border-radius:6px;font-weight:600;font-size:.92rem;color:var(--ink)}.ml-chip[aria-pressed=true]{background:var(--go-bg);border-color:var(--go-bg);color:var(--go-fg)}
.ml-cam{position:relative;display:flex;align-items:center;justify-content:center;min-height:52px;cursor:pointer}.ml-cam input{position:absolute;width:1px;height:1px;opacity:0}.ml-shot{display:block;width:100%;max-height:180px;object-fit:cover;border-radius:6px}
.ml-card{display:flex;flex-wrap:wrap;align-items:center;gap:12px;border:2px solid var(--ink);border-radius:6px;padding:14px;margin:0 0 12px}.ml-card.out{background:var(--panel);border-color:var(--mark)}.ml-card>svg{flex:none}.ml-card .ml-t b{font-size:1.1rem}.ml-card .btns{flex:1 1 100%;margin:0;display:flex;gap:10px}.ml-card .btns .btn{flex:1;min-height:52px}
#top #romiles{margin:-4px 0 -4px auto}#top #romiles+#rochat{margin-left:0}#top #romiles.out{background:var(--ink);color:var(--paper);border-radius:6px}
@media(max-width:379px){.ml-seg button{padding:6px 4px!important;font-size:.88rem!important}#top:has(#romiles) .brand img{display:none}}
@media(min-width:1000px){.ml-card .btns{flex:0 1 340px}}
@media(min-width:1000px){.ml-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:36px;align-items:start}}`;
  document.head.appendChild(css);

  fresh();
  nag(); // opened with a trip already running on this device: no need to wait for the server
  return { view, card, top, asked: () => !due, sheet: () => (sheet && sheet.html) || '' };
})();
render();
