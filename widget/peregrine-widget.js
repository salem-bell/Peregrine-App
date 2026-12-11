// Peregrine Team – iPhone Home Screen widget (Scriptable). Shows who's on the clock, today's labor and what's waiting on you.
// Small, medium and large sizes all work. Tap it to open the app. Refreshes about every 15 minutes (iOS decides exactly).
const DATA = '__DATA_URL__';
const APP = '__APP_URL__';
const C = { bg: new Color('#1f5662'), card: new Color('#ffffff', 0.08), ink: Color.white(), dim: new Color('#ffffff', 0.68), gold: new Color('#e3a63b'), warn: new Color('#ffb199') };

async function load() {
  const fm = FileManager.local(), cache = fm.joinPath(fm.cacheDirectory(), 'peregrine-widget.json');
  try {
    const r = new Request(DATA);
    r.timeoutInterval = 20;
    const d = await r.loadJSON();
    if (d && d.ok) fm.writeString(cache, JSON.stringify(d));
    return d;
  } catch (e) {
    if (fm.fileExists(cache)) return Object.assign(JSON.parse(fm.readString(cache)), { stale: true });
    return { error: "Couldn't reach the app" };
  }
}
const money = (n) => '$' + Math.round(Number(n) || 0).toLocaleString();
const time = (iso) => { const f = new DateFormatter(); f.useNoDateStyle(); f.useShortTimeStyle(); return f.string(new Date(iso)); };
const first = (n) => String(n || '').split(' ')[0];
function txt(stack, s, size, color, bold) {
  const t = stack.addText(String(s));
  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  t.textColor = color || C.ink;
  t.lineLimit = 1;
  return t;
}
function stat(stack, n, label, warn) {
  const s = stack.addStack();
  s.layoutVertically();
  txt(s, n, 20, warn ? C.warn : C.ink, true);
  txt(s, label, 10, C.dim);
  return s;
}

const d = await load();
const size = config.widgetFamily || 'medium';
const w = new ListWidget();
w.backgroundColor = C.bg;
w.url = APP;
w.setPadding(14, 14, 14, 14);
w.refreshAfterDate = new Date(Date.now() + 15 * 60000);

if (!d || d.error) {
  txt(w, 'PEREGRINE', 11, C.gold, true);
  w.addSpacer(6);
  const e = w.addText((d && d.error) || 'No data');
  e.font = Font.systemFont(12);
  e.textColor = C.ink;
} else {
  const head = w.addStack();
  head.centerAlignContent();
  txt(head, String(d.shop || 'Peregrine').toUpperCase(), 11, C.gold, true);
  head.addSpacer();
  txt(head, (d.stale ? 'offline · ' : '') + time(d.at), 9, C.dim);
  w.addSpacer(8);
  const W = d.waiting || {}, L = d.labor || {}, on = d.on || [];
  if (size === 'small') {
    stat(w, on.length, 'on the clock');
    w.addSpacer(4);
    stat(w, money(L.cost), 'labor today');
    w.addSpacer(4);
    const wait = (W.requests || 0) + (W.announcements || 0) + (W.late || 0);
    txt(w, wait ? wait + ' waiting on you' : 'Nothing waiting', 10, wait ? C.warn : C.dim, !!wait);
  } else {
    const row = w.addStack();
    row.topAlignContent();
    const left = row.addStack();
    left.layoutVertically();
    txt(left, 'ON THE CLOCK · ' + on.length, 10, C.dim, true);
    left.addSpacer(4);
    const max = size === 'large' ? 10 : 4;
    on.slice(0, max).forEach((p) => {
      const r = left.addStack();
      txt(r, first(p.name), 13, C.ink, true);
      r.addSpacer(4);
      txt(r, 'since ' + time(p.in), 11, C.dim);
    });
    if (on.length > max) txt(left, '+' + (on.length - max) + ' more', 11, C.dim);
    if (!on.length) txt(left, 'Nobody right now', 12, C.dim);
    row.addSpacer();
    const right = row.addStack();
    right.layoutVertically();
    txt(right, 'LABOR TODAY', 10, C.dim, true);
    right.addSpacer(4);
    txt(right, money(L.cost), 20, C.ink, true);
    txt(right, (L.hours || 0) + ' h · ' + money(L.rate) + '/h now', 10, C.dim);
    right.addSpacer(8);
    txt(right, 'WAITING ON YOU', 10, C.dim, true);
    right.addSpacer(2);
    const items = [[W.requests, 'request', 'requests'], [W.announcements, 'announcement', 'announcements'], [W.late, 'not in yet', 'not in yet']].filter((x) => x[0]);
    if (!items.length) txt(right, 'All clear', 12, C.dim);
    items.forEach(([n, one, many]) => txt(right, n + ' ' + (n === 1 ? one : many), 12, C.warn, true));
  }
}
if (config.runsInWidget) Script.setWidget(w);
else await w.presentMedium();
Script.complete();
