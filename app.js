/* The Shop – team app by Comorant Services. Talks to the Apps Script server in config.js; all data lives in the shop's Google Sheet. */
'use strict';
const API = window.SHOP_API || window.PEREGRINE_API || '';
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s == null ? '' : s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
// Each location (Richardson, Westcliffe) is its own copy of the app on the same web address, so everything this phone keeps
// is named per location (config.js sets PT_NS, e.g. "wc-"): someone who works at both stays signed in to both, separately.
const NS = window.PT_NS || '';
const load = (k) => {
  try {
    return localStorage.getItem(NS + k);
  } catch (_) {
    return null;
  }
};
const save = (k, v) => {
  try {
    v === null ? localStorage.removeItem(NS + k) : localStorage.setItem(NS + k, v);
  } catch (_) {}
};
/* Screens that always ask the Sheet (Training, Payroll, Reports) keep their last answer on the phone, per person, so the
   screen shows straight away and updates when the Sheet answers – instead of a blank "Loading…" that can time out. */
const stashKey = (k) => 'pt-c:' + (data && data.me ? data.me.id : '') + ':' + k;
function stashGet(k) {
  try {
    return JSON.parse(load(stashKey(k)) || 'null');
  } catch (_) {
    return null;
  }
}
function stashPut(k, v) {
  try {
    save(stashKey(k), JSON.stringify(v));
  } catch (_) {}
}
function stashClear() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.indexOf(NS + 'pt-c:') === 0)
      .forEach((k) => localStorage.removeItem(k));
  } catch (_) {}
}
/* ----- Branding. The product is The Shop (team software by Comorant Services). A deployment's config.js can set
   window.PT_BRAND (Peregrine's keeps its falcon and colors); a shop's own branding from Shop setup › Branding comes
   with its data and wins. Logo and icon are fetched once per brand version and kept on the phone. ----- */
const PRODUCT = { name: 'The Shop', by: 'Comorant Services' };
const BRAND_BASE = Object.assign(
  { name: 'The Shop', company: '', product: PRODUCT.name, logo: 'brand/shop-logo.svg', mark: 'brand/shop-mark.svg', color: '#2f4a44', accent: '#3d7a68', font: '', poweredBy: true },
  window.PT_BRAND || {}
);
const loadJ = (k) => {
  try {
    return JSON.parse(load(k) || 'null');
  } catch (_) {
    return null;
  }
};
function brand() {
  const b = (typeof data !== 'undefined' && data && data.brand) || loadJ('pt-brandinfo') || {},
    img = loadJ('pt-brandimg') || {};
  return {
    name: b.name || BRAND_BASE.name,
    company: b.company || BRAND_BASE.company || b.name || BRAND_BASE.name,
    product: BRAND_BASE.product,
    logo: (b.logo && img.logo) || BRAND_BASE.logo,
    mark: (b.icon && img.icon) || BRAND_BASE.mark,
    icon: (b.icon && img.icon) || '',
    color: b.color || BRAND_BASE.color,
    accent: b.accent || b.color || BRAND_BASE.accent,
    font: b.font || BRAND_BASE.font,
    poweredBy: BRAND_BASE.poweredBy,
  };
}
const hexMix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
let brandKey = '',
  brandSeen = '';
/** Puts the brand on the page: colors, heading font, logo and icon, names. Cheap when nothing changed. */
function applyBrand() {
  const B = brand(),
    key = JSON.stringify([B.name, B.color, B.accent, B.font, B.logo.length, B.mark.length, B.logo.slice(-40), B.mark.slice(-40)]);
  if (key === brandKey) return;
  brandKey = key;
  let css = '';
  if (/^#[0-9a-f]{6}$/i.test(B.color)) {
    // the new look takes its panel and marker from the shop's own color too
    const nlP = hexMix(B.color, '#ffffff', 0.86), nlD = hexMix(B.color, '#111616', 0.55), nlM = /^#[0-9a-f]{6}$/i.test(B.accent) ? B.accent : B.color;
    const nlDark = `--panel:${nlD};--mark:${hexMix(nlM, '#ffffff', 0.35)};--accent:${hexMix(nlM, '#ffffff', 0.45)};--accent-soft:${nlD};--go-bg:${hexMix(nlM, '#ffffff', 0.35)};--go-fg:#111616;--paper:${hexMix(B.color, '#0f1414', 0.8)};--card:${hexMix(B.color, '#0f1414', 0.8)};--soft:${nlD};--bub-in:${nlD};--ink:#f2f1ec;--edge:#f2f1ec;--on-bar:#f2f1ec;--muted:#c3cac6;--line:${hexMix(B.color, '#8a9490', 0.35)};`,
      nlInk = hexMix(B.color, '#111616', 0.75);
    css += `:root[data-look='new']{--panel:${nlP};--mark:${nlM};--accent:${hexMix(nlM, '#111616', 0.2)};--accent-soft:${nlP};--go-bg:${B.color};--go-fg:#ffffff;--ink:${nlInk};--edge:${nlInk};--on-bar:${nlInk};--muted:${hexMix(nlInk, '#ffffff', 0.28)};--line:${hexMix(B.color, '#ffffff', 0.78)};--soft:${hexMix(B.color, '#ffffff', 0.93)};--bub-in:${nlP};--head:'Work Sans',-apple-system,sans-serif;}@media (prefers-color-scheme: dark){:root[data-look='new']:not([data-theme='light']){${nlDark}}}:root[data-look='new'][data-theme='dark']{${nlDark}}`;
    const A = /^#[0-9a-f]{6}$/i.test(B.accent) ? B.accent : B.color,
      light = hexMix(A, '#ffffff', 0.35),
      darkVars = `--accent:${light};--go-bg:${light};--go-fg:#111111;--accent-soft:${hexMix(A, '#141616', 0.75)};--teal:${light};`;
    css += `:root{--bar:${B.color};--go-bg:${B.color};--go-fg:#ffffff;--accent:${A};--accent-soft:${hexMix(A, '#ffffff', 0.88)};--teal:${A};}`;
    css += `@media (prefers-color-scheme: dark){:root:not([data-theme='light']){--bar:${hexMix(B.color, '#000000', 0.45)};${darkVars}}}`;
    css += `:root[data-theme='dark']{--bar:${hexMix(B.color, '#000000', 0.45)};${darkVars}}`;
  }
  if (B.font) {
    css += `:root, :root[data-look='new']{--head:'${B.font}', 'Oswald', 'Arial Narrow', sans-serif;}`;
    if (!document.querySelector('link[data-brandfont="' + B.font + '"]')) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.dataset.brandfont = B.font;
      l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(B.font).replace(/%20/g, '+') + ':wght@400;600&display=swap';
      document.head.appendChild(l);
    }
  }
  let st = document.getElementById('brandcss');
  if (!st) {
    st = document.createElement('style');
    st.id = 'brandcss';
    document.head.appendChild(st);
  }
  st.textContent = css;
  document.querySelectorAll('img[data-brand="logo"]').forEach((i) => (i.src = B.logo));
  document.querySelectorAll('img[data-brand="mark"]').forEach((i) => (i.src = B.mark));
  document.querySelectorAll('.sp-name').forEach((n) => (n.textContent = B.name));
  document.title = B.name;
  const meta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (meta) meta.content = B.name;
  if (B.icon) {
    document.querySelectorAll('link[rel="apple-touch-icon"], link[rel="icon"]').forEach((l) => (l.href = B.icon));
  }
}
/** When the shop's brand changed, get its logo and icon once and keep them on this phone. */
async function brandSync() {
  const b = data && data.brand;
  if (!b) return;
  save('pt-brandinfo', JSON.stringify(b));
  if ((b.logo || b.icon) && load('pt-brandver') !== b.ver) {
    try {
      const r = await post({ fn: 'brand' });
      if (r && r.ok) {
        save('pt-brandimg', JSON.stringify({ logo: r.logo || '', icon: r.icon || '' }));
        save('pt-brandver', b.ver);
      }
    } catch (_) {}
  }
  applyBrand();
}
const WIDE = window.matchMedia('(min-width: 1000px)');
const wide = () => WIDE.matches;
const standalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let TOKEN = load('pt-token') || '',
  data = null,
  offline = false,
  tab = load('pt-tab') || 'today';
let inviteFor = '',
  listTab = '',
  schedMine = load('pt-mine') === '1',
  moreView = '',
  busy = {},
  installEvt = null,
  showCode = {},
  editUser = null,
  justAdded = null;
let week = '',
  sheet = null,
  chat = { open: '', msgs: [], timer: null, sending: false, compose: '' },
  tsWeek = '',
  tsPerson = '',
  viewer = null,
  tsMode = load('pt-tsmode') || 'week',
  tsDate = '';
try {
  const c = load('pt-cache');
  if (c && TOKEN) data = JSON.parse(c);
} catch (_) {}

/* ---------- server ---------- */
/* ===== Live chat connection (shared by Bellah Family HQ and The Shop) =====
 * One WebSocket to the chat service. Asks get an answer (promise); everything else the service sends
 * (new messages, read marks, "seen", deletes, list changes, who's online) goes to on(msg).
 * Reconnects on its own with a growing wait, fetches a fresh chat pass when the old one runs out,
 * and pauses while the app is hidden for a while so phones don't keep a connection open in a pocket.
 */
function LiveChat(o) {
  // o: { url, space, ticket: () => Promise<{ticket, exp}>, on(msg), onUp(), onDown() }
  let ws = null,
    pass = null,
    tries = 0,
    wait = 0,
    ping = 0,
    idle = 0,
    up = false,
    stopped = false,
    n = 0;
  const pend = {},
    queue = [];
  const base = () => String(o.url).replace(/\/+$/, '');
  async function getPass() {
    if (pass && pass.exp * 1000 - Date.now() > 5 * 60000) return pass.ticket;
    pass = await o.ticket();
    // kept where the notification handler can reach it, so a notification arriving counts as "Delivered"
    try {
      const c = await caches.open(NS + 'chat-pass');
      await c.put(
        '/chat-pass',
        new Response(JSON.stringify({ url: base(), space: o.space, ticket: pass.ticket, exp: pass.exp }))
      );
    } catch (_) {}
    return pass.ticket;
  }
  async function connect() {
    if (stopped || ws || document.hidden) return;
    clearTimeout(wait);
    let t;
    try {
      t = await getPass();
    } catch (e) {
      if (/unauthorized|^signin/.test(String(e && e.message))) {
        stop();
        return;
      }
      return later();
    }
    if (stopped || ws) return;
    let opened = false;
    const s = (ws = new WebSocket(base().replace(/^http/, 'ws') + '/s/' + o.space + '/ws?t=' + encodeURIComponent(t)));
    s.onopen = () => {
      opened = true;
    };
    s.onmessage = (e) => {
      let d;
      try {
        d = JSON.parse(e.data);
      } catch (_) {
        return;
      }
      if (d.t === 'hello') {
        up = true;
        tries = 0;
        clearInterval(ping);
        ping = setInterval(() => raw({ t: 'ping' }), 25000);
        queue.splice(0).forEach((x) => s.send(x));
      }
      if (d.t === 'err' && d.code === 'expired') {
        pass = null;
      }
      if (d.rid && pend[d.rid]) {
        const p = pend[d.rid];
        delete pend[d.rid];
        clearTimeout(p.to);
        if (d.t === 'err') p.no(new Error(d.msg || 'Something went wrong'));
        else p.yes(d);
        return;
      }
      if (d.t === 'pong') return;
      try {
        o.on(d);
      } catch (err) {
        console.error(err);
      }
      if (d.t === 'hello' && o.onUp)
        try {
          o.onUp();
        } catch (err) {
          console.error(err);
        }
    };
    s.onclose = (ev) => {
      if (ws === s) ws = null;
      const was = up;
      up = false;
      clearInterval(ping);
      if (!opened || ev.code === 4001) pass = null; // refused at the door: usually an old pass
      Object.keys(pend).forEach((k) => {
        const p = pend[k];
        delete pend[k];
        clearTimeout(p.to);
        p.no(new Error('The connection dropped – try again'));
      });
      if (was && o.onDown)
        try {
          o.onDown();
        } catch (_) {}
      if (!stopped) later();
    };
    s.onerror = () => {};
  }
  function later() {
    clearTimeout(wait);
    const ms = Math.min(30000, 800 * Math.pow(2, tries++)) * (0.7 + Math.random() * 0.6);
    wait = setTimeout(connect, ms);
  }
  function raw(x) {
    const s = JSON.stringify(x);
    if (ws && up) {
      try {
        ws.send(s);
      } catch (_) {}
    } else {
      queue.push(s);
      if (queue.length > 50) queue.shift();
      connect();
    }
  }
  /** Fire and forget (read marks, acks, leaving a conversation). */
  function send(x) {
    raw(x);
  }
  /** A question with an answer: open, send, search, new/edit channel, delete. */
  function ask(x, ms) {
    const rid = 'r' + ++n + Math.random().toString(36).slice(2, 6);
    return new Promise((yes, no) => {
      pend[rid] = {
        yes,
        no,
        to: setTimeout(() => {
          if (pend[rid]) {
            delete pend[rid];
            no(new Error('No answer from the chat – check your connection'));
          }
        }, ms || 15000),
      };
      raw(Object.assign({ rid }, x));
    });
  }
  /** Photos: uploaded first, then sent as part of the message. */
  async function upload(src) {
    const blob = src instanceof Blob ? src : await (await fetch(src)).blob(),
      t = await getPass();
    const r = await fetch(base() + '/s/' + o.space + '/photo?t=' + encodeURIComponent(t), {
      method: 'POST',
      body: blob,
      headers: { 'content-type': blob.type || 'image/jpeg' },
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.key) {
      if (r.status === 401) pass = null;
      throw new Error(j.error || "The photo didn't upload");
    }
    return j.key;
  }
  async function photo(id) {
    const t = await getPass(),
      r = await fetch(base() + '/s/' + o.space + '/photo/' + encodeURIComponent(id) + '?t=' + encodeURIComponent(t));
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) pass = null;
      throw new Error(j.error || "Couldn't load the photo");
    }
    const b = await r.blob();
    return await new Promise((yes, no) => {
      const f = new FileReader();
      f.onload = () => yes(f.result);
      f.onerror = () => no(new Error("Couldn't read the photo"));
      f.readAsDataURL(b);
    });
  }
  /** PDFs: a 6-hour link to just that file, so it opens in the phone's own viewer. */
  async function link(id) {
    const t = await getPass(),
      r = await fetch(
        base() + '/s/' + o.space + '/photo/' + encodeURIComponent(id) + '?link=1&t=' + encodeURIComponent(t)
      );
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.url) {
      if (r.status === 401) pass = null;
      throw new Error(j.error || "Couldn't open the file");
    }
    return j;
  }
  function stop() {
    try {
      caches.delete(NS + 'chat-pass');
    } catch (_) {}
    stopped = true;
    clearTimeout(wait);
    clearTimeout(idle);
    clearInterval(ping);
    if (ws)
      try {
        ws.close(1000);
      } catch (_) {}
    ws = null;
    up = false;
  }
  document.addEventListener('visibilitychange', () => {
    if (stopped) return;
    clearTimeout(idle);
    if (document.hidden)
      idle = setTimeout(() => {
        if (document.hidden && ws)
          try {
            ws.close(1000);
          } catch (_) {}
      }, 60000);
    else {
      tries = 0;
      connect();
    }
  });
  window.addEventListener('online', () => {
    if (!stopped) {
      tries = 0;
      connect();
    }
  });
  connect();
  return {
    send,
    ask,
    upload,
    photo,
    link,
    stop,
    get up() {
      return up;
    },
  };
}

/* Requests out right now. A phone that sleeps mid-request (locked screen, app switched away) can leave a fetch hanging
   with no answer ever coming – the app then sat on "Saving…" or old data until you closed it. When the app comes back,
   anything that has been waiting more than a few seconds is cancelled and loads are tried again straight away. */
const INFLIGHT = new Set();
async function post(body, o) {
  if (!API) throw new Error("This app isn't connected to its server yet (config.js).");
  const isRead = body.fn === 'api' && !(body.p && (body.p.action || body.p.actions));
  const ctl = new AbortController(),
    rec = { ctl, at: Date.now(), read: isRead },
    alsoOut = INFLIGHT.size, // how many other requests this phone already had waiting on the Sheet
    label = body.fn === 'api' ? '' : body.fn + (body.call ? ' › ' + body.call : ''),
    t = setTimeout(() => ctl.abort(), isRead ? 35000 : body.fn === 'api' ? 50000 : 90000); // a busy Sheet can take 20–40 s (Training, Payroll and Reports longer); giving up early only meant asking again
  INFLIGHT.add(rec);
  try {
    const res = await fetch(API, {
      method: 'POST',
      body: JSON.stringify(body),
      signal: ctl.signal,
      redirect: 'follow',
    }); // text/plain: no CORS preflight
    const out = await res.json();
    if (out && out.error) throw new Error(out.error);
    if (label) loadLog({ src: 'Sheet', ms: Date.now() - rec.at, why: label + (alsoOut ? ' · ' + alsoOut + ' other request' + (alsoOut > 1 ? 's' : '') + ' waiting' : '') });
    return out;
  } catch (e) {
    const m = e.name === 'AbortError' ? 'timeout' : String(e.message || e);
    if (label) loadLog({ src: 'Sheet', ms: Date.now() - rec.at, why: label + (alsoOut ? ' · ' + alsoOut + ' other waiting' : ''), err: m === 'timeout' ? 'timed out' : m.slice(0, 60) });
    // a load that got cut off, or was cancelled after the phone slept: one quick retry (never for saves, which might already
    // have gone through). A load that simply took too long is not asked again: the Sheet is still working on the first one,
    // and a second request only queues behind it and slows everyone down.
    if (isRead && !(o && o.retried) && !/^signin/.test(m) && (/fetch|network|load/i.test(m) || (m === 'timeout' && rec.woke)))
      return post(body, { retried: true });
    throw new Error(m);
  } finally {
    clearTimeout(t);
    INFLIGHT.delete(rec);
  }
}
/* Fast loading: the Sheet keeps a ready-made copy of everyone's data on Cloudflare (data.edge), refreshed within a minute
   of any change. Loads come from there; saves always go to the Sheet. After you save something, a copy older than
   your save is ignored, so your own change never seems to vanish. Anything odd – no copy, too old, can't reach it –
   and the app asks the Sheet as before. */
let EDGE = load('pt-edge') || '',
  lastWriteAt = Number(load('pt-lastwrite') || 0);
function wrote(got) {
  const t = Date.parse(got && got.updated) || Date.now();
  if (t > lastWriteAt) {
    lastWriteAt = t;
    save('pt-lastwrite', String(t));
  }
}
async function edgeLoad() {
  if (!EDGE || !TOKEN) return null;
  const ctl = new AbortController(),
    rec = { ctl, at: Date.now(), read: true },
    t0 = Date.now(),
    t = setTimeout(() => ctl.abort(), 6000);
  INFLIGHT.add(rec);
  try {
    const r = await fetch(EDGE + '/s/' + ((data && data.space) || window.PT_SPACE || 'peregrine') + '/state', {
      method: 'POST',
      body: JSON.stringify({ token: TOKEN }),
      signal: ctl.signal,
    });
    if (!r.ok) {
      let why = 'HTTP ' + r.status;
      try {
        why = (await r.json()).error || why;
      } catch (_) {}
      edgeWhy = 'Cloudflare said: ' + why;
      return null;
    }
    const at = Number(r.headers.get('x-pushed-at') || 0),
      out = await r.json();
    if (!out || !out.ok) {
      edgeWhy = 'Cloudflare sent nothing usable';
      return null;
    }
    if (at < lastWriteAt) {
      edgeOlder = true;
      edgeWhy = 'Cloudflare copy (' + Math.round((Date.now() - at) / 1000) + 's old) is older than your last save';
      return null;
    }
    loadLog({ src: 'Cloudflare', ms: Date.now() - t0, age: Math.round((Date.now() - at) / 1000) });
    console.info(
      '[app] loaded from Cloudflare in ' +
        (Date.now() - t0) +
        'ms (data from ' +
        Math.round((Date.now() - at) / 1000) +
        's ago)'
    );
    return out;
  } catch (e) {
    edgeWhy = e && e.name === 'AbortError' ? 'Cloudflare took over 6s' : 'Couldn’t reach Cloudflare';
    return null;
  } finally {
    clearTimeout(t);
    INFLIGHT.delete(rec);
  }
}
/* Connection check (More › Settings): the last few loads – from Cloudflare (fast) or the Sheet (slow), how long they took,
   and why Cloudflare wasn't used. So "it's slow" can be answered from the phone itself. */
let edgeWhy = '',
  edgeOlder = false;
let LOADS = (() => {
  try {
    return JSON.parse(load('pt-loads') || '[]');
  } catch (_) {
    return [];
  }
})();
function loadLog(x) {
  x.at = Date.now();
  LOADS = [x].concat(LOADS).slice(0, 25);
  save('pt-loads', JSON.stringify(LOADS));
}
function loadsCard() {
  const rows = LOADS.map((x) => {
    const when = new Date(x.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      s = (x.ms / 1000).toFixed(1) + 's';
    const sub = x.src === 'Cloudflare' ? 'data ' + x.age + 's old' : [x.server != null ? 'server ' + (x.server / 1000).toFixed(1) + 's' : '', x.why || '', x.err || ''].filter(Boolean).join(' · ');
    return `<div class="row"><div class="txt"><b>${esc(x.src)}</b> <span class="sub">${when}</span><div class="sub">${esc(sub)}</div></div><span class="pill ${x.err ? 'warn' : x.ms > 8000 ? 'warn' : 'ok'}">${s}</span></div>`;
  }).join('');
  return `<h2>Connection check</h2><div class="card">${rows || '<div class="empty">No loads recorded yet.</div>'}
    <div class="row"><div class="txt sub">${EDGE ? 'Fast loading is on.' : 'Fast loading is off on this phone (no Cloudflare address yet).'} Loads should come from Cloudflare in under a second; Sheet loads take 3–40s.</div><button class="btn sm" data-copyloads>Copy</button></div></div>`;
}
function unstick() {
  const now = Date.now();
  INFLIGHT.forEach((r) => {
    if (r.read && now - r.at > 4000) {
      r.woke = true; // cancelled because the phone slept, not because the server was slow: worth one retry
      r.ctl.abort();
    }
  });
}
// Answers can arrive out of order: show only the newest, and never let a background refresh overwrite a change that is still saving.
let seqStarted = 0,
  seqShown = 0,
  pending = 0,
  lastAct = 0;
// Batched saves (server 2.6+): edits queue up while one request is out, then go together in one request.
// New shifts carry their temporary id (cid) so later edits to them work before the server has answered.
let queue = [],
  flying = false,
  flushT = null;
const idMap = {},
  SLIM = /^(saveShift|addShift|deleteShift|restoreShift|copyWeek|clearWeek|scheduleOrder|setOnSchedule|setWage)$/;
const canBatch = () => !!(data && Number(data.version) >= 2.6);
function act(action, params) {
  if (!canBatch()) {
    const pr = refresh(Object.assign({ action }, params || {}));
    saving();
    pr.finally(saving);
    return pr;
  }
  return new Promise((res) => {
    queue.push({ p: Object.assign({ action }, params || {}), res });
    pending++;
    saving();
    if (!flying) {
      clearTimeout(flushT);
      flushT = setTimeout(flush, 120);
    }
  });
}
/* ---------- only what changed, and older weeks on demand ----------
   The server splits its reply into sections and versions each one. The app sends the versions it already holds ("have");
   sections that haven't changed come back listed under "same" and are kept from the copy on this phone.
   A normal load covers this pay period and last week (data.from onward); older weeks are fetched when someone pages back. */
const SECTION_FIELDS = {
  lists: ['checklists', 'history', 'closerFU'],
  news: ['announcements'],
  sched: ['shifts', 'unpublished', 'positions', 'presets', 'availability'],
  clock: ['lateAfter', 'overAfter', 'shiftTypes', 'geo', 'punches', 'open', 'floor', 'handoffs', 'handoffRequired', 'clockTypes', 'clockSets', 'typesByName', 'onClock'],
  prep: ['prep'],
  chat: ['chat', 'channels'],
  reqs: ['requests'],
  links: ['links'],
  recipes: ['recipes', 'recipeSheet'],
  team: ['users', 'pay', 'period', 'myPay', 'levels', 'trBadge', 'sales'],
  train: ['training', 'myTraining'],
  dial: ['dialin', 'espresso', 'espOverride'],
  drawer: ['drawer', 'drawerBase'],
  cup: ['cuppings'],
  tips: ['tips'],
};
const haveNow = () => (data && data.v && data.me ? data.v : undefined);
let HIST = { key: '', from: '', shifts: [], punches: [], tips: {} },
  histBusy = '';
/* ---------- ticks shared between the iPad and phones (server 5.75) ----------
   Checklist ticks and finished prep come back with every quick save, and the app asks for just those every few seconds
   while a list is showing. The newest copy is laid over whatever a full load brings, because a Cloudflare copy can be a
   minute or more behind and would make someone else's tick disappear again. */
/** The opener's note to the closers, until the server has it. */
let CFOUT = (() => {
  try {
    return JSON.parse(load('pt-cfout') || 'null');
  } catch (_) {
    return null;
  }
})();
let TICKS = null,
  ticksBusy = false,
  ticksAt = 0;
const ticksOn = () => !!(data && Number(data.version) >= 5.75 && (on('lists') || on('prep')));
function gotTicks(t) {
  if (!t || !t.at || (TICKS && TICKS.at >= t.at)) return false;
  TICKS = t;
  return true;
}
/** Lay the newest ticks over the app's data. Returns true when something on the lists changed. */
function applyTicks(d) {
  if (!d) return false;
  let ch = false;
  if (TICKS && TICKS.day === (d.today || T())) {
    const by = {};
    TICKS.list.forEach((x) => (by[x[0] + '|' + x[1]] = x));
    (d.checklists || []).forEach((c) => {
        (c.items || []).forEach((i) => {
          const x = by[c.list + '|' + i.task],
            who = x ? x[2] : '',
            at = x ? x[3] : '';
          if ((i.by || '') !== who || (x && i.at !== at)) {
            i.by = who;
            i.at = at;
            ch = true;
          }
        });
        c.done = (c.items || []).filter((i) => i.by).length;
      });
    const pd = {};
    TICKS.prep.forEach((x) => (pd[x[0]] = x));
    (d.prep || []).forEach((p) => {
      if (/^tmp/.test(p.id)) return;
      const x = pd[p.id],
        at = x ? x[2] : '';
      if (!!p.doneAt !== !!at || (at && p.doneBy !== x[1])) {
        p.doneAt = at;
        p.doneBy = x ? x[1] : '';
        ch = true;
      }
    });
  }
  // a closing note still on its way counts as answered
  if (CFOUT)
    (d.checklists || []).forEach((c) => {
      const i = c.list === CFOUT.list && (c.items || []).find((x) => x.task === CFOUT.task);
      if (i && !i.by) {
        i.by = CFOUT.who;
        i.at = new Date(CFOUT.at).toISOString();
        c.done = c.items.filter((x) => x.by).length;
        ch = true;
      }
    });
  return ch;
}
async function pullTicks() {
  if (!TOKEN || !ticksOn() || ticksBusy || pending || document.hidden) return;
  ticksBusy = true;
  ticksAt = Date.now();
  const tok = TOKEN,
    ctl = new AbortController(),
    to = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await (await fetch(API, { method: 'POST', body: JSON.stringify({ fn: 'ticks', token: TOKEN }), signal: ctl.signal, redirect: 'follow' })).json();
    // a tick made here while this was on its way is newer than the answer: leave it for the next one
    if (r && r.ticks && tok === TOKEN && !pending && data && gotTicks(r.ticks) && applyTicks(data)) {
      save('pt-cache', JSON.stringify(data));
      if (!typing() && !sheet && !viewer) render();
    }
  } catch (_) {
    // offline or a busy Sheet: the next one catches up
  } finally {
    clearTimeout(to);
    ticksBusy = false;
  }
}
const listsShowing = () => tab === 'lists' || tab === 'sidework' || tab === 'prep' || CK.open;
setInterval(() => {
  if (!TOKEN || !data || document.hidden || asleep || chat.open) return;
  const every = listsShowing() ? 10000 : tab === 'today' ? 45000 : 0;
  if (every && Date.now() - ticksAt >= every) pullTicks();
}, 2000);
/* Ticks that haven't reached the Sheet yet are kept on the device and sent again: a busy Sheet or bad wifi used to drop them. */
const RETRY_ACTS = /^(check|donePrep)$/,
  RETRY_MAX = 12;
let unsentT = 0,
  lostAct = false; // something other than a tick failed alongside: check with the Sheet once the ticks are through
function keepUnsent(batch) {
  const xs = (batch || []).concat(queue).filter((b) => b.p.action === 'check');
  save('pt-unsent', xs.length && data && data.me ? JSON.stringify({ me: data.me.id, day: T(), at: Date.now(), ps: xs.map((b) => b.p) }) : null);
}
/** After reopening the app: send ticks that were still waiting (same person, same day, last two hours). */
function sendUnsent() {
  const raw = load('pt-unsent');
  if (!raw || !data || !data.me || pending) return;
  save('pt-unsent', null);
  try {
    const u = JSON.parse(raw);
    if (u.me !== data.me.id || u.day !== T() || Date.now() - u.at > 2 * 36e5) return;
    u.ps.forEach((p) => {
      busy['c|' + p.list + '|' + p.task] = p.done === '1';
      act('check', { list: p.list, task: p.task, done: p.done, ...(p.as ? { as: p.as } : {}) });
    });
  } catch (_) {}
}
function mergeGot(keep, got) {
  const o = mergeGot0(keep, got);
  if (o && o.ticks) {
    gotTicks(o.ticks);
    delete o.ticks;
  }
  // only over data read before the ticks were
  if (got.partial || !got.updated || (TICKS && TICKS.at > got.updated) || CFOUT) applyTicks(o);
  return o;
}
function mergeGot0(keep, got) {
  if (got.partial && keep) {
    const o = Object.assign({}, keep, got);
    delete o.results;
    delete o.partial;
    return o;
  } // an older server's "slim" reply
  delete got.results;
  delete got.partial;
  const sameUser = keep && keep.me && got.me && keep.me.id === got.me.id && keep.me.role === got.me.role;
  let out = got;
  if (sameUser && got.same && got.same.length) {
    out = Object.assign({}, got);
    got.same.forEach((n) =>
      (SECTION_FIELDS[n] || []).forEach((f) => {
        if (f in keep) out[f] = keep[f];
      })
    );
    out.v = Object.assign({}, keep.v || {}, got.v || {});
  }
  if (!sameUser) HIST = { key: '', from: '', shifts: [], punches: [], tips: {} };
  return withHist(out);
}
/** Older weeks fetched earlier are added back in front of each fresh load. */
function withHist(d) {
  if (!d || !HIST.from || HIST.key !== (d.me && d.me.id + d.me.role)) return d;
  const cut = d.from || T(),
    add = (cur, old) => {
      const ids = {};
      (cur || []).forEach((x) => {
        ids[x.id] = 1;
      });
      return old.filter((x) => x.date < cut && !ids[x.id]).concat(cur || []);
    };
  return Object.assign(d, { shifts: add(d.shifts, HIST.shifts), punches: add(d.punches, HIST.punches) }, d.tips ? { tips: addTips(HIST.tips, d.tips) } : {});
}
/** Tip shares ({ name: { day: amount } }) from two loads; the newer one wins. */
function addTips(old, cur) {
  const o = {};
  [old || {}, cur || {}].forEach((t) => Object.keys(t).forEach((n) => (o[n] = Object.assign(o[n] || {}, t[n]))));
  return o;
}
const loadedFrom = () =>
  HIST.from && HIST.key === data.me.id + data.me.role && HIST.from < (data.from || T())
    ? HIST.from
    : data.from || plus(T(), -70);
/** Make sure the days from `day` on are loaded (a week extra, so overtime adds up). Returns true when they already are. */
function needFrom(day) {
  if (!data || !data.from || day >= loadedFrom()) return true;
  const want = plus(monday(day), -7),
    to = plus(loadedFrom(), -1),
    from = want < plus(to, -119) ? plus(to, -119) : want,
    k = from + to;
  if (histBusy === k) return false;
  histBusy = k;
  post({ fn: 'api', token: TOKEN, p: { hist: { from, to } } })
    .then((r) => {
      const h = r && r.hist;
      histBusy = '';
      if (!h || !data) return;
      const key = data.me.id + data.me.role,
        same = HIST.key === key;
      const ids = (a) => new Set(a.map((x) => x.id));
      HIST = {
        key,
        from: h.from,
        shifts: h.shifts.concat(same ? HIST.shifts.filter((x) => !ids(h.shifts).has(x.id)) : []),
        punches: h.punches.concat(same ? HIST.punches.filter((x) => !ids(h.punches).has(x.id)) : []),
        tips: addTips(h.tips, same ? HIST.tips : {}),
      };
      if (h.from > want) HIST.limit = h.from; // as far back as this role may look
      data = withHist(data);
      render();
    })
    .catch((e) => {
      histBusy = '';
      toast(String(e.message || e) === 'timeout' ? 'Earlier weeks took too long – try again' : String(e.message || e));
    });
  return false;
}

async function flush() {
  if (flying || !queue.length || !TOKEN) return;
  const batch = queue.splice(0),
    actions = batch.map((b) => {
      const a = Object.assign({}, b.p);
      if (a.id && idMap[a.id]) a.id = idMap[a.id];
      return a;
    });
  flying = true;
  keepUnsent(batch);
  let got = null,
    err = null;
  const tS = Date.now(),
    what = actions.map((a) => a.action).join(', ').slice(0, 60);
  try {
    got = await post({
      fn: 'api',
      token: TOKEN,
      p: { actions, slim: actions.every((a) => SLIM.test(a.action)), have: haveNow(), ticks: 1 },
    });
    loadLog({ src: 'Save', ms: Date.now() - tS, server: typeof got.ms === 'number' ? got.ms : null, why: what });
  } catch (e) {
    err = e;
    loadLog({ src: 'Save', ms: Date.now() - tS, why: what, err: String(e.message || e) === 'timeout' ? 'timed out' : String(e.message || e).slice(0, 60) });
  }
  flying = false;
  pending -= batch.length;
  if (err) {
    const m = String(err.message || err),
      again = /^signin/.test(m) ? [] : batch.filter((b) => RETRY_ACTS.test(b.p.action) && (b.tries = (b.tries || 0) + 1) <= RETRY_MAX);
    batch.forEach((b) => again.indexOf(b) < 0 && b.res(null));
    if (again.length) {
      // ticks are safe to send twice, so keep them showing and try again (3 s, 6 s, 12 s… up to 30 s)
      queue = again.concat(queue);
      pending += again.length;
      saving();
      keepUnsent();
      const n = again[0].tries;
      if (n === 1) toast('Not saved yet – trying again');
      clearTimeout(unsentT);
      unsentT = setTimeout(flush, Math.min(30000, 3000 * Math.pow(2, n - 1)));
      if (again.length < batch.length) lostAct = true;
      if (again.length < batch.length && !(m === 'timeout' || /fetch|network|load/i.test(m))) toast(m);
      return;
    }
    keepUnsent();
    if (/^signin/.test(m)) {
      queue = [];
      pending = 0;
      saving();
      signOut(m.replace(/^signin:\s*/, ''));
      return;
    }
    if (m === 'timeout' || /fetch|network|load/i.test(m)) {
      toast('Still saving – checking in a moment…');
      if (queue.length) flush();
      else {
        saving();
        setTimeout(() => {
          if (!pending)
            refresh(undefined, { fresh: true }).then((r) => {
              if (r) toast('Checked – showing what was saved');
            });
        }, 6000);
      }
      return;
    }
    toast(m);
    if (queue.length) flush();
    else {
      saving();
      setTimeout(() => refresh(), 300);
    }
    return;
  }
  wrote(got);
  keepUnsent();
  const res = got.results || [];
  actions.forEach((a, i) => {
    if (a.cid && res[i] && res[i].id) idMap[a.cid] = res[i].id;
  });
  const bad = res.find((x) => x && x.error);
  if (bad) toast(bad.error);
  if (typeof got.ms === 'number')
    console.info(
      '[app] saved ' +
        batch.length +
        ' change' +
        (batch.length === 1 ? '' : 's') +
        ' – server ' +
        (got.ms / 1000).toFixed(1) +
        's'
    );
  if (!queue.length) {
    // nothing newer waiting: show the server's copy (a newer edit would otherwise be wiped from the screen)
    seqShown = ++seqStarted;
    busy = {};
    offline = false;
    const keep = data;
    data = mergeGot(keep, Object.assign({}, got));
    liveSync();
    save('pt-cache', JSON.stringify(data));
    render();
  }
  batch.forEach((b, i) => b.res(res[i] && res[i].error ? null : Object.assign({}, data, { result: res[i] })));
  saving();
  if (queue.length) flush();
  else if (lostAct) {
    lostAct = false;
    refresh(undefined, { fresh: true });
  }
}
/* One plain load at a time: opening the app, coming back to it, the 90-second timer and "back online" can all ask
   within a second of each other, and each one used to become its own request to the Sheet (three at once, each slower
   than one). A plain load asked for while another is out shares its answer. */
let readFlight = null;
function refresh(p, o) {
  if (p || (o && (o.fresh || o.edgeOnly))) return refreshNow(p, o);
  if (readFlight) return readFlight;
  readFlight = refreshNow(p, o).finally(() => (readFlight = null));
  return readFlight;
}
async function refreshNow(p, o) {
  if (!TOKEN) {
    data = null;
    render();
    return;
  }
  const isAct = !!(p && p.action),
    seq = ++seqStarted;
  if (isAct) {
    pending++;
    lastAct = seq;
  }
  let got = null,
    err = null;
  edgeWhy = '';
  edgeOlder = false;
  const tL = Date.now();
  let viaSheet = false,
    skipped = false;
  try {
    got = (!isAct && !(o && o.fresh) && (await edgeLoad())) || null;
    // Right after your own save, the Cloudflare copy is a minute behind it. A background load then keeps what's on screen
    // (your change is already showing) instead of asking the slow Sheet; the next load after the copy catches up uses it.
    skipped = !got && !isAct && !p && !(o && o.fresh) && edgeOlder && Date.now() - lastWriteAt < 180000;
    if (!got && !skipped && !(o && o.edgeOnly)) {
      viaSheet = true;
      if (!edgeWhy) edgeWhy = isAct ? 'a save' : o && o.fresh ? 'checking with the Sheet' : !EDGE ? 'fast loading not set up on this phone' : '';
      const t1 = Date.now();
      got = await post({ fn: 'api', token: TOKEN, p: Object.assign({ have: haveNow() }, p || {}) });
      loadLog({ src: 'Sheet', ms: Date.now() - t1, server: got && typeof got.ms === 'number' ? got.ms : null, why: edgeWhy });
    }
  } catch (e) {
    err = e;
    if (viaSheet) loadLog({ src: 'Sheet', ms: Date.now() - tL, why: edgeWhy, err: String(e.message || e) === 'timeout' ? 'timed out' : String(e.message || e).slice(0, 60) });
  }
  if (!got && !err && ((o && o.edgeOnly) || skipped)) return null;
  if (got && got.edge !== undefined && got.edge !== EDGE) {
    EDGE = got.edge;
    save('pt-edge', EDGE);
  }
  if (isAct && got) wrote(got);
  if (isAct) pending--;
  if (!err && (seq < seqShown || (!isAct && pending) || (isAct && seq !== lastAct))) return got;
  seqShown = seq;
  busy = {};
  if (err) {
    const m = String(err.message || err);
    if (/^signin/.test(m)) {
      signOut(m.replace(/^signin:\s*/, ''));
      return;
    }
    if (isAct) toast(m === 'timeout' ? 'That took too long – check it saved' : m);
    else {
      offline = true;
      if (m !== 'timeout' && !/fetch|network|load/i.test(m)) toast(m);
    }
    if (isAct && !pending) setTimeout(() => refresh(), 300);
    render();
    return null;
  }
  data = mergeGot(data, got);
  offline = false;
  liveSync();
  save('pt-cache', JSON.stringify(data));
  render();
  sendUnsent();
  cfSend();
  pushCheck();
  if (pendingGo) {
    const g = pendingGo;
    pendingGo = '';
    goTo(g);
  }
  return got;
}
/* Refresh by hand (the ↻ button or pulling down): show the Cloudflare copy straight away – it's at most a minute old – then
   check with the Sheet itself in the background. The button spins until the Sheet has answered. */
let refreshing = null;
function manualRefresh() {
  if (chat.open) {
    openChat(chat.open);
    return Promise.resolve();
  }
  if (refreshing) return refreshing;
  const btn = $('#refresh');
  if (btn) btn.classList.add('spin');
  if (roX()) roX().refresh();
  refreshing = (async () => {
    try {
      await refresh(undefined, { edgeOnly: true });
    } catch (_) {}
    const r = await refresh(undefined, { fresh: true });
    if (r) toast('Up to date');
  })().finally(() => {
    refreshing = null;
    const b2 = $('#refresh');
    if (b2) b2.classList.remove('spin');
    ptrDone();
  });
  return refreshing;
}
/* Pull down from the top of the page to refresh (phones). */
const PTR = { y0: 0, dy: 0, on: false, el: null };
function ptrEl() {
  if (!PTR.el) {
    PTR.el = document.createElement('div');
    PTR.el.id = 'ptr';
    PTR.el.innerHTML = '<span>↻</span>';
    document.body.appendChild(PTR.el);
  }
  return PTR.el;
}
function ptrDone() {
  const el = PTR.el;
  if (!el) return;
  el.classList.remove('go');
  el.style.transform = '';
  el.style.opacity = '';
}
document.addEventListener(
  'touchstart',
  (e) => {
    PTR.on = false;
    if (e.touches.length !== 1 || !TOKEN || !data || refreshing) return;
    if (window.scrollY > 0 || sheet || viewer || chat.open || tab === 'chat' || $('#overlay').innerHTML.trim()) return;
    const t = e.target;
    if (
      t.closest &&
      (t.closest('input,textarea,select,[contenteditable],.msgs') ||
        (t.closest('.gridwrap') && t.closest('.gridwrap').scrollTop > 0))
    )
      return;
    PTR.on = true;
    PTR.y0 = e.touches[0].clientY;
    PTR.dy = 0;
  },
  { passive: true }
);
document.addEventListener(
  'touchmove',
  (e) => {
    if (!PTR.on) return;
    PTR.dy = e.touches[0].clientY - PTR.y0;
    if (window.scrollY > 0) {
      PTR.on = false;
      ptrDone();
      return;
    }
    if (PTR.dy <= 0) {
      ptrDone();
      return;
    }
    const pull = Math.min(110, PTR.dy * 0.5),
      el = ptrEl();
    el.style.transition = 'none';
    el.style.opacity = String(Math.min(1, pull / 60));
    el.style.transform = `translate(-50%, ${pull}px) rotate(${pull * 4}deg)`;
    el.classList.toggle('ready', pull >= 60);
  },
  { passive: true }
);
document.addEventListener(
  'touchend',
  () => {
    if (!PTR.on) return;
    PTR.on = false;
    const el = PTR.el;
    if (!el) return;
    el.style.transition = '';
    if (Math.min(110, PTR.dy * 0.5) >= 60) {
      el.classList.add('go');
      el.style.transform = 'translate(-50%, 60px)';
      if (navigator.vibrate)
        try {
          navigator.vibrate(10);
        } catch (_) {}
      manualRefresh();
    } else ptrDone();
  },
  { passive: true }
);
function saving() {
  const el = $('#saving');
  if (el) el.hidden = !pending;
}
function signOut(msg) {
  lastWriteAt = 0;
  save('pt-lastwrite', null);
  stopChat();
  liveEnd();
  TOKEN = '';
  data = null;
  save('pt-token', null);
  save('pt-cache', null);
  save('pt-unsent', null);
  save('pt-cfout', null);
  TICKS = null;
  CFOUT = null;
  stashClear();
  save('pt-drafts', null);
  render();
  if (msg) toast(msg.charAt(0).toUpperCase() + msg.slice(1));
}

/* ---------- formatting ---------- */
const pad = (n) => String(n).padStart(2, '0');
const ymdOf = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pd = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const plus = (s, n) => {
  const d = pd(s);
  d.setDate(d.getDate() + n);
  return ymdOf(d);
};
const T = () => (data ? data.today : ymdOf(new Date()));
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monday = (s) => plus(s, -((pd(s).getDay() + 6) % 7));
const dayName = (s) =>
  s === T()
    ? 'Today'
    : s === plus(T(), 1)
      ? 'Tomorrow'
      : s === plus(T(), -1)
        ? 'Yesterday'
        : pd(s).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
const shortDay = (s) => pd(s).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
const t12s = (hm) => t12(hm).replace(/([ap])m$/, '$1'); // 5:30a – compact, for the week grid
const t12 = (hm) => {
  if (!hm) return '';
  let [h, m] = hm.split(':').map(Number);
  const ap = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return h + (m ? ':' + pad(m) : '') + ap;
};
const mins = (hm) => {
  const [h, m] = (hm || '0:0').split(':').map(Number);
  return h * 60 + m;
};
const hrs = (m) => (Math.round(m / 6) / 10).toFixed(1).replace(/\.0$/, '') + 'h';
const ago = (iso) => {
  if (!iso) return '';
  const m = Math.round((Date.now() - new Date(iso)) / 6e4);
  return m < 1
    ? 'just now'
    : m < 60
      ? m + ' min ago'
      : m < 1440
        ? Math.round(m / 60) + ' h ago'
        : new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
};
/* Clock times always show in the shop's own time zone (the sheet's, sent as data.tz; config.js has a fallback), never the
   phone's. The server reads typed times in that same zone, so a punch edited while travelling keeps its real time. */
const shopTz = () => {
  const z = (data && data.tz) || window.PT_TZ || '';
  if (z && shopTz.ok !== z) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: z });
      shopTz.ok = z;
    } catch (e) {
      return undefined;
    }
  }
  return z || undefined;
};
const timeOf = (iso) =>
  iso
    ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', timeZone: shopTz() }).replace(/\s/g, '').toLowerCase()
    : '';
const hmOf = (iso) => {
  const parts = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: shopTz() }).formatToParts(new Date(iso)),
    g = (k) => (parts.find((x) => x.type === k) || {}).value || '00';
  return g('hour') + ':' + g('minute');
};
/* Shift times are typed as the shop's wall clock, so late, not in, no-show and over-shift are worked out in the shop's time
   zone, never the phone's. PT_SHIFT_TZ (config.js) is only for a shop whose sheet is set to a different zone than the shop. */
const shiftTz = () => window.PT_SHIFT_TZ || shopTz();
const shopClock = (t) => {
  const z = shiftTz() || '';
  if (!shopClock.f || shopClock.z !== z) {
    shopClock.f = new Intl.DateTimeFormat('en-GB', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: z || undefined });
    shopClock.z = z;
  }
  const o = {};
  shopClock.f.formatToParts(new Date(t)).forEach((x) => (o[x.type] = Number(x.value)));
  return o;
};
/** Minutes since midnight on the shop's clock, now or at a given moment. */
const shopMins = (t) => {
  const o = shopClock(t === undefined ? Date.now() : t);
  return o.hour * 60 + o.minute;
};
/** The real moment (ms) a shift time happens at the shop: shopAt('2026-12-26', '06:00'). */
const shopAt = (ymd, hm) => {
  const [y, m, d] = ymd.split('-').map(Number),
    want = Date.UTC(y, m - 1, d) + mins(hm) * 6e4;
  let t = want;
  for (let i = 0; i < 2; i++) {
    const o = shopClock(t); // twice, so days when the clocks change come out right
    t += want - Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute);
  }
  return t;
};
const mgr = () => data && data.me.role === 'Manager',
  leadOnly = () => !!data && data.me.role === 'Lead', // a Lead (not a manager): gets the Lead tab
  staffOnly = () => !!data && data.me.role === 'Staff',
  lead = () => data && (data.me.role === 'Lead' || mgr()),
  shop = () => !!data && data.me.role === 'Shop'; // the shared counter iPad
/* Lead permissions (server 5.34+): a manager switches each one on or off per Lead on the Lead's Team card. Managers can do
   everything. Before 5.34 the server sends none, and Leads keep what they always had (LEAD_LEGACY). The server checks
   every one of these; the app only hides what someone can't use. */
const LEAD_PERMS = [
  ['schedView', 'See the full schedule', "Everyone's shifts, drafts and availability, 8 weeks ahead", 'Schedule & requests'],
  ['schedEdit', 'Edit & publish the schedule', 'Add, change, copy, clear and publish shifts', 'Schedule & requests'],
  ['swaps', 'Approve swaps & covers', 'Never time off or their own. Managers get a notification each time', 'Schedule & requests'],
  ['news', 'Post announcements', 'And see who has read them', 'Lead tools'],
  ['prep', "Remove anyone's prep requests", '', 'Lead tools'],
  ['train', 'Training checklists', 'Check off skills and see team progress', 'Lead tools'],
  ['cup', 'Cupping records', '', 'Lead tools'],
  ['channels', 'Create & edit channels', '', 'Lead tools'],
  ['labor', 'Labor now', "Who's on the clock and today's labor total (no wages)", 'Lead tools'],
  ['timeView', 'See time sheets', "Everyone's punches and hours (no wages)", 'Time sheets'],
  ['punches', 'Fix punches', "Not their own or a manager's", 'Time sheets'],
  ['pay', 'Payroll', 'See the report and make the workbook (shows wages). Tips and pay settings stay with managers', 'Pay, team & reports'],
  ['team', 'Team & sign-in codes', 'Add and edit Staff and Leads, codes and wages. Never managers', 'Pay, team & reports'],
  ['reports', 'Reports', 'Every report except the audit log and raw tabs', 'Pay, team & reports'],
  ['cogs', 'COGS', 'Menu and prep costs', 'Pay, team & reports'],
  ['miles', 'Mileage log', 'Trips in the company vehicle. They also sign in once with their roastery code', 'Lead tools'],
];
/** The switches this location has a use for: the roastery leaves out the café's. */
const leadPermList = () => {
  if (!ro()) return LEAD_PERMS.filter((x) => x[0] !== 'miles' || (mlShop() && Number(data.version) >= 5.76));
  const f = { prep: 'prep', train: 'training', cup: 'cupping', pay: 'payroll', cogs: 'cogs' };
  return LEAD_PERMS.filter((x) => x[0] !== 'miles' && (!f[x[0]] || on(f[x[0]]))); // the roastery's leads always have the mileage log
};
const LEAD_LEGACY = { schedView: 1, schedEdit: 1, news: 1, prep: 1, train: 1, cup: 1, channels: 1, labor: 1 };
const can = (k) =>
  !!data && !!data.me && (mgr() || (data.me.role === 'Lead' && (data.me.perms ? !!data.me.perms[k] : !!LEAD_LEGACY[k])));
const first = (n) => String(n || '').split(' ')[0];
function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.style.display = 'block';
  clearTimeout(toast.h);
  toast.h = setTimeout(() => (t.style.display = 'none'), 3200);
}
const rowBtn = (attrs, inner) => {
  let cls = '';
  attrs = attrs.replace(/\s*class="([^"]*)"/, (_, c) => {
    cls = ' ' + c;
    return '';
  });
  return `<button class="row rb${cls}" ${attrs}>${inner}</button>`;
};

/* ---------- schedule logic ---------- */
const shiftsOn = (d) => (data.shifts || []).filter((s) => s.date === d);
/** Shifts as the team sees them (managers and leads also get drafts and pending changes, marked by status). */
const live = (s) => !s.status || s.status === 'published' || s.status === 'changed';
const notGone = (s) => s.status !== 'removed';
const STATUS = { draft: ['mute', 'Draft'], changed: ['warn', 'Not published'], removed: ['warn', 'Removing'] };
const statusPill = (s) =>
  STATUS[s.status] ? `<span class="pill ${STATUS[s.status][0]}">${STATUS[s.status][1]}</span>` : '';
const weekPending = (wk) =>
  (data.shifts || []).filter((s) => s.date >= wk && s.date <= plus(wk, 6) && s.status && s.status !== 'published');
const offOn = (q, d) => q.type === 'Time off' && q.date && q.date <= d && d <= (q.until || q.date); // time off can run several days
const approvedOff = (name, d) =>
  (data.requests || []).some((q) => q.from === name && offOn(q, d) && q.status === 'Approved');
const pendingOff = (name, d) =>
  (data.requests || []).some((q) => q.from === name && offOn(q, d) && q.status === 'Pending');
const offDays = (q) => (q.until ? Math.round((pd(q.until) - pd(q.date)) / 864e5) + 1 : 1);
const reqWhen = (q) =>
  !q.date ? '' : q.until ? dayName(q.date) + ' – ' + dayName(q.until) + ' (' + offDays(q) + ' days)' : dayName(q.date);
function unavail(name, d, start, end) {
  // the availability rule that clashes with this time, if any
  return (data.availability || []).find(
    (a) =>
      a.name === name &&
      (a.day === d || a.day === DOW[pd(d).getDay()]) &&
      (!a.from || !start || (mins(start) < mins(a.to) && mins(end || '23:59') > mins(a.from)))
  );
}
function conflicts(s) {
  const out = [];
  if (approvedOff(s.name, s.date)) out.push(['warn', 'Time off']);
  else if (pendingOff(s.name, s.date)) out.push(['mute', 'Asked for off']);
  const u = unavail(s.name, s.date, s.start, s.end);
  if (u) out.push(['warn', u.from ? 'Unavailable ' + t12(u.from) + '–' + t12(u.to) : 'Unavailable']);
  if (
    s.status !== 'removed' &&
    (data.shifts || []).some(
      (x) =>
        x !== s &&
        x.id !== s.id &&
        notGone(x) &&
        x.name === s.name &&
        x.date === s.date &&
        mins(x.start) < mins(s.end) &&
        mins(x.end) > mins(s.start)
    )
  )
    out.push(['warn', 'Double-booked']);
  return out;
}

/* ---------- scheduling lineup: who shows on the schedule, in what order ---------- */
const ROLE_ORDER = { Manager: 0, Lead: 1, Staff: 2 };
function lineup() {
  // active people, manager-chosen order first, then by role and name
  const src = mgr() ? (data.users || []).filter((u) => u.active) : data.people || [];
  return src
    .slice()
    .sort(
      (a, b) =>
        (a.order || 9999) - (b.order || 9999) ||
        (ROLE_ORDER[a.role] ?? 3) - (ROLE_ORDER[b.role] ?? 3) ||
        a.name.localeCompare(b.name)
    );
}
const shown = (p) => p.onSchedule !== false;

/* ---------- wage estimates (managers only; wages never reach staff phones) ---------- */
const wageOf = (n) => {
  const u = (data.users || []).find((x) => x.name === n);
  return u ? Number(u.wage) || 0 : data.myPay && n === data.me.name ? Number(data.myPay.wage) || 0 : 0;
};
const money = (x, cents) => '$' + (cents ? (Math.round(x * 100) / 100).toFixed(2) : Math.round(x).toLocaleString());
/** items: [{key, name, date, sort, h}] within one Mon–Sun week. Overtime past the daily threshold (where the state has one, e.g. 12 h in Colorado), then past the weekly threshold on the remaining hours, in time order, at the overtime rate. */
function labor(items, o) {
  const P = data.pay || data.myPay || { ot: 40, otRate: 1.5, extra: 0 },
    k = o && o.noExtra ? 1 : 1 + (Number(P.extra) || 0) / 100;
  const out = { byKey: {}, otByKey: {}, byPerson: {}, byDay: {}, hoursByPerson: {}, ot: {}, total: 0, missing: [] },
    groups = {};
  items.forEach((i) => (groups[i.name] = groups[i.name] || []).push(i));
  Object.keys(groups).forEach((n) => {
    const w = wageOf(n);
    if (!w) out.missing.push(n);
    let acc = 0,
      regAcc = 0;
    const day = {};
    groups[n]
      .sort((a, b) => a.sort.localeCompare(b.sort))
      .forEach((i) => {
        const dAcc = day[i.date] || 0,
          dOver = P.otDay ? Math.max(0, Math.min(i.h, dAcc + i.h - P.otDay)) : 0, // daily overtime first
          rest = i.h - dOver,
          reg = Math.max(0, Math.min(rest, P.ot - regAcc)), // weekly overtime only on hours that weren't already overtime
          over = i.h - reg;
        day[i.date] = dAcc + i.h;
        regAcc += reg;
        acc += i.h;
        const c = (reg * w + over * w * P.otRate) * k;
        out.byKey[i.key] = c;
        out.byPerson[n] = (out.byPerson[n] || 0) + c;
        out.byDay[i.date] = (out.byDay[i.date] || 0) + c;
        out.total += c;
        out.hoursByPerson[n] = acc;
        if (over > 0) {
          out.ot[n] = (out.ot[n] || 0) + over;
          out.otByKey[i.key] = over;
        }
      });
  });
  return out;
}
const shiftItems = (list) =>
  list.map((s) => ({
    key: s.id,
    name: s.name,
    date: s.date,
    sort: s.date + s.start,
    h: Math.max(0, mins(s.end) - mins(s.start)) / 60,
  }));
const punchItems = (list) =>
  list
    .filter((p) => p.in && p.out)
    .map((p) => ({
      key: p.id,
      name: p.name,
      date: p.date,
      sort: p.in,
      h: Math.max(0, new Date(p.out) - new Date(p.in)) / 36e5 + ((Number(p.missed) || 0) * ((data.law && data.law.rest) || 10)) / 60, // a missed paid rest break is paid as extra time
    }));
const weekShifts = (wk) => (data.shifts || []).filter((s) => notGone(s) && s.date >= wk && s.date <= plus(wk, 6));
/** Punches with any open one counted up to right now (older than 16h = a missed clock-out, left out). */
const punchesNow = (name) =>
  (data.punches || [])
    .filter((p) => p.in && (!name || p.name === name))
    .map((p) =>
      p.out
        ? p
        : Date.now() - new Date(p.in) < 16 * 36e5
          ? Object.assign({}, p, { out: new Date().toISOString(), running: true })
          : null
    )
    .filter(Boolean);
/** Hours and cost for the days from..to. Each Mon–Sun week is worked out whole (so overtime lands on the right days), then only the days in range are added up. */
function costIn(items, from, to, o) {
  const out = { total: 0, hours: 0, byPerson: {}, byDay: {}, hoursByPerson: {}, hoursByDay: {}, ot: {}, missing: [] };
  [...new Set(items.filter((i) => i.date >= from && i.date <= to).map((i) => monday(i.date)))].forEach((wk) => {
    const inWk = items.filter((i) => i.date >= wk && i.date <= plus(wk, 6)),
      L = labor(inWk, o);
    inWk
      .filter((i) => i.date >= from && i.date <= to)
      .forEach((i) => {
        const c = L.byKey[i.key] || 0,
          n = i.name;
        out.total += c;
        out.hours += i.h;
        out.byPerson[n] = (out.byPerson[n] || 0) + c;
        out.byDay[i.date] = (out.byDay[i.date] || 0) + c;
        out.hoursByPerson[n] = (out.hoursByPerson[n] || 0) + i.h;
        out.hoursByDay[i.date] = (out.hoursByDay[i.date] || 0) + i.h;
        if (L.otByKey[i.key]) out.ot[n] = (out.ot[n] || 0) + L.otByKey[i.key];
      });
    L.missing.forEach((n) => {
      if (out.missing.indexOf(n) < 0) out.missing.push(n);
    });
  });
  return out;
}
/** Someone's estimated tips for from..to (the server splits each day's tips like payroll does), or null when they had no tipped shifts
 * there or the server doesn't send tips. wait = days with a tipped shift whose tips aren't in yet. */
function tipsIn(name, from, to) {
  const t = data.tips && data.tips[name],
    days = t ? Object.keys(t).filter((d) => d >= from && d <= to) : [];
  if (!days.length) return null;
  return { total: days.reduce((a, d) => a + (t[d] || 0), 0), wait: days.filter((d) => t[d] == null).length };
}
/** Wages + tips = total, under the hours on My time and a person's card. */
const tipRow = (pay, tp) =>
  `<div class="row lc-top lc-pay">
        <div class="lc-stat"><b>${money(pay, true)}</b><span class="sub">est. wages</span></div>
        <div class="lc-stat"><b>${tp.total || !tp.wait ? money(tp.total, true) : '–'}</b><span class="sub">est. tips</span></div>
        <div class="lc-stat"><b>${money(Math.round(pay * 100) / 100 + Math.round(tp.total * 100) / 100, true)}</b><span class="sub">est. total</span></div></div>`;
const tipNote = (tp) =>
  tp
    ? `<div class="row"><div class="txt sub">Tips may not be up to date or fully accurate.${tp.wait ? ` Tips for ${tp.wait} day${tp.wait > 1 ? 's' : ''} aren't in yet.` : ''}</div></div>`
    : '';
/** The pay period a date falls in (same rules as payPeriod_ on the server): Weekly, Every 2 weeks or Custom (every N days from
 * "Pay period starts on"), Twice a month (split on the split day) or Monthly (from the day of the month in "Pay period starts on"). */
function periodOf(d) {
  const P = data.period || { kind: 'biweek', start: '' },
    [y, m, dd] = d.split('-').map(Number),
    last = (yy, mm) => new Date(yy, mm, 0).getDate(),
    iso = (yy, mm, x) => {
      const t = new Date(Date.UTC(yy, mm - 1, x));
      return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate());
    };
  if (P.kind === 'semi') {
    const ym = d.slice(0, 8),
      sp = Number(P.split) || 15;
    return dd <= sp ? [ym + '01', ym + pad(sp)] : [ym + pad(sp + 1), ym + pad(last(y, m))];
  }
  if (P.kind === 'month') {
    const want = P.start ? Number(P.start.slice(8, 10)) : 1,
      dayIn = (yy, mm) => Math.min(want, last(yy, mm));
    let sy = y,
      sm = m;
    if (dd < dayIn(y, m)) {
      sm = m - 1;
      if (sm < 1) {
        sm = 12;
        sy = y - 1;
      }
    }
    const ny = sm === 12 ? sy + 1 : sy,
      nm = sm === 12 ? 1 : sm + 1;
    return [iso(sy, sm, dayIn(sy, sm)), plus(iso(ny, nm, dayIn(ny, nm)), -1)];
  }
  const len = P.kind === 'week' ? 7 : P.kind === 'days' ? Number(P.len) || 14 : 14,
    anchor = P.start || '2026-01-05',
    off = ((Math.round((pd(d) - pd(anchor)) / 864e5) % len) + len) % len,
    from = plus(d, -off);
  return [from, plus(from, len - 1)];
}
const rangeOf = (mode, d) =>
  mode === 'day' ? [d, d] : mode === 'period' ? periodOf(d) : [monday(d), plus(monday(d), 6)];
/** Live estimate for the shift being edited, counting the rest of that person's week (so overtime shows up). */
function shiftEstimate(f) {
  const g = (n) => (f.elements.namedItem(n) || {}).value || '',
    name = g('name'),
    date = g('date'),
    start = g('start'),
    end = g('end');
  if (!mgr() || !name || !date || !start || !end || end <= start) return '';
  const w = wageOf(name);
  if (!w) return `<span class="sub">No wage set for ${esc(first(name))} – add it in Team to see an estimate.</span>`;
  const wk = monday(date),
    others = weekShifts(wk).filter((s) => s.id !== (sheet && sheet.id));
  const L = labor(shiftItems(others.concat([{ id: '_this', name, date, start, end }])));
  const h = (mins(end) - mins(start)) / 60,
    c = L.byKey._this || 0,
    regCost = h * w * (1 + (Number((data.pay || {}).extra) || 0) / 100);
  return `<b>Est. ${money(c, true)}</b> <span class="sub">· ${hrs(h * 60)} × ${money(w, true)}/h${c > regCost + 0.005 ? ' · includes overtime' : ''} · ${esc(first(name))}'s week: ${hrs(L.hoursByPerson[name] * 60)}${L.ot[name] ? ' (' + hrs(L.ot[name] * 60) + ' overtime)' : ''}, ${money(L.byPerson[name] || 0)}</span>`;
}

/* ---------- time sheet logic ---------- */
function weekReport(wk, name) {
  return rangeReport(wk, plus(wk, 6), name);
}
function rangeReport(from, to, name) {
  const days = [],
    now = new Date();
  for (let d = from; d <= to; d = plus(d, 1)) days.push(d);
  const people = name
    ? [name]
    : [
        ...new Set(
          (data.shifts || [])
            .filter((s) => days.includes(s.date))
            .map((s) => s.name)
            .concat((data.punches || []).filter((p) => days.includes(p.date)).map((p) => p.name))
        ),
      ].sort();
  const late = data.lateAfter || 5;
  return people.map((n) => {
    const sh = (data.shifts || []).filter((s) => live(s) && s.name === n && days.includes(s.date)),
      pu = (data.punches || []).filter((p) => p.name === n && days.includes(p.date));
    let sched = 0,
      worked = 0,
      lates = 0,
      noShow = 0,
      missingOut = 0,
      overs = 0,
      autos = 0,
      running = false;
    const lines = [];
    sh.forEach((s) => {
      sched += mins(s.end) - mins(s.start);
      const p = pu.find((x) => x.shift === s.id) || pu.find((x) => !x.shift && x.date === s.date);
      const started = shopAt(s.date, s.end) < now.getTime();
      // whole minutes, so it matches the time shown: 8:05:40 is 5 minutes late, not 6
      const lateBy =
        p && p.in ? Math.floor((new Date(p.in) - shopAt(s.date, s.start)) / 6e4) : 0;
      if (p && lateBy > late) lates++;
      if (!p && started && !approvedOff(n, s.date)) noShow++;
      const overBy = overOf(s, p, now);
      if (OVER() && overBy > OVER()) overs++;
      lines.push({
        date: s.date,
        shift: s,
        punch: p,
        lateBy,
        overBy,
        noShow: !p && started && !approvedOff(n, s.date),
      });
    });
    pu.forEach((p) => {
      if (p.in && p.out) worked += (new Date(p.out) - new Date(p.in)) / 6e4;
      else if (p.in && !p.out && now - new Date(p.in) <= 16 * 36e5) {
        worked += (now - new Date(p.in)) / 6e4;
        running = true;
      } else if (p.in && !p.out && now - new Date(p.in) > 16 * 36e5) missingOut++;
      if (autoOut(p)) autos++;
      if (!lines.some((l) => l.punch === p)) lines.push({ date: p.date, shift: null, punch: p, unscheduled: true });
    });
    lines.sort((a, b) =>
      (a.date + (a.shift ? a.shift.start : hmOf(a.punch.in))).localeCompare(
        b.date + (b.shift ? b.shift.start : hmOf(b.punch.in))
      )
    );
    return {
      name: n,
      sched,
      worked,
      running,
      lates,
      noShow,
      missingOut,
      overs,
      autos,
      unscheduled: lines.filter((l) => l.unscheduled).length,
      lines,
    };
  });
}
/** Minutes a punch ran past its scheduled shift: the later of "stayed past the end" and "worked longer than scheduled". Live while still clocked in. */
const OVER = () => (data && data.overAfter !== undefined ? Number(data.overAfter) || 0 : 30);
const autoOut = (p) => !!(p && p.outPlace === 'auto clock-out');
function overOf(s, p, now) {
  if (!s || !p || !p.in) return 0;
  const inT = new Date(p.in).getTime(),
    outT = p.out ? new Date(p.out).getTime() : now - inT <= 16 * 36e5 ? now.getTime() : 0;
  if (!outT) return 0;
  const st = shopAt(s.date, s.start),
    en = shopAt(s.date, s.end);
  return Math.max(0, Math.round(Math.max(outT - en, outT - inT - (en - st)) / 6e4));
}
const overTxt = (m) => (m < 60 ? m + ' min' : hrs(m));

/* ---------- locations: managers switch between shops with the shop name at the top (locations.js) ---------- */
const LOCS = window.PT_LOCATIONS || [],
  HOME = window.PT_HOME || 'richardson',
  HERE = window.PT_LOC || HOME;
const locName = (k) => (LOCS.find((l) => l.key === k) || {}).name || k;
const canSwitch = () => LOCS.length > 1 && (HERE !== HOME || (data && mgr()));
function switchTo(k) {
  try {
    k === HOME ? localStorage.removeItem('pt-loc@' + HOME) : localStorage.setItem('pt-loc@' + HOME, k);
  } catch (_) {}
  location.replace(location.pathname + location.search);
}
function locSheet() {
  return `<div class="sheet" role="dialog"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">Location</h1><button class="btn sm" data-closesheet>Close</button></div>
    <div class="card" style="margin-top:12px">${LOCS.map((l) => {
      let signed = false;
      try {
        signed = !!localStorage.getItem(l.ns + 'pt-token');
      } catch (_) {}
      return rowBtn(
        `data-loc="${esc(l.key)}"`,
        `<div class="txt"><b>${esc(l.name)}</b><div class="sub">${l.key === HERE ? "You're here" : signed ? 'Signed in' : 'Sign in once, then switch any time'}</div></div>${l.key === HERE ? '<span class="pill ok">✓</span>' : '<span>›</span>'}`
      );
    }).join('')}</div>
    <p class="sub">Each location is its own team, schedule and time clock. You stay signed in to each one on this ${deviceKind()}.</p></div></div>`;
}

/* ---------- invite links: a manager adds someone and sends them their link. The person opens it, types their phone and
   email, and that creates their account – their code is the last 4 digits of their phone, and they're signed in.
   The link is the app address + #join=<id.signature>; it holds no code, and it works once. ---------- */
const appHome = () => window.PT_APPURL || location.origin + location.pathname.replace(/index\.html$/, '');
const inviteLink = (u) => appHome() + '#join=' + u.invite;
const inviteText = (u) =>
  `Hi ${first(u.name)}! Here's the ${brand().name} team app – schedule, time clock, messages and checklists.\n\nOpen this link on your phone to set up your account: ${inviteLink(u)}\n\nYou'll add your phone number and email, and your sign-in code will be the last 4 digits of your phone.`;
let invite = null,
  joined = null; // invite: { key, first, name, shop, err } while setting up; joined: { first, code } right after
{
  const m = location.hash.match(/^#join=([\w]+\.[0-9a-f]{24})$/);
  if (m) invite = { key: m[1] };
}
function loadInvite() {
  post({ fn: 'joinInfo', invite: invite.key })
    .then((r) => {
      if (invite) {
        Object.assign(invite, { first: r.first, name: r.name, shop: r.shop });
        render();
      }
    })
    .catch((e) => {
      if (invite) {
        invite.err =
          String(e.message || e) === 'timeout'
            ? 'The server took too long – reload to try again.'
            : String(e.message || e);
        render();
      }
    });
}

/* ---------- screens ---------- */
function viewSignIn() {
  if (invite && !invite.err) return viewWelcome();
  const hint = !standalone()
    ? isIOS()
      ? `<div class="hint"><b>Put it on your home screen:</b> tap <b>Share</b> <span aria-hidden="true">⬆︎</span> at the bottom of Safari, then <b>Add to Home Screen</b>. Open it from there and sign in.</div>`
      : installEvt
        ? `<div class="hint"><b>Install the app</b> for one-tap access. <button class="btn sm go" data-install>Install</button></div>`
        : `<div class="hint"><b>Put it on your home screen:</b> in Chrome, tap <b>⋮</b> then <b>Add to Home screen</b> (or <b>Install app</b>).</div>`
    : '';
  return `<div class="signin"><img class="logo" src="${esc(brand().logo)}" alt=""><p class="big">${esc((data && data.name) || load('pt-shop') || window.PT_NAME || brand().name)}</p><p class="sub" style="text-align:center;margin:0 0 18px">Team sign-in</p>
    ${HERE !== HOME ? `<div class="hint">Signing in to <b>${esc(locName(HERE))}</b>. Your ${esc(locName(HOME))} sign-in stays as it is. <button class="btn sm" data-loc="${esc(HOME)}" style="margin-top:8px">‹ Back to ${esc(locName(HOME))}</button></div>` : ''}${invite && invite.err ? `<div class="hint">${esc(invite.err)}</div>` : ''}${HERE !== HOME ? '' : hint}<div class="card"><form class="stack" data-form="signin">
      <label class="f">First name<input name="name" autocomplete="username" autocapitalize="words" spellcheck="false" maxlength="60" value="${esc(load('pt-last') || '')}"></label>
      <label class="f">4-digit code<input name="code" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="current-password" class="code" style="text-align:center"></label>
      <button class="btn go">Sign in</button></form></div>
    <p class="sub" style="text-align:center">Don't know your code? Ask a manager.</p><i class="sprig" aria-hidden="true"></i></div>`;
}

/** What someone sees when they open their invite link: add phone + email, and the account is made. */
function viewWelcome() {
  const i = invite,
    shop = esc(i.shop || (data && data.name) || load('pt-shop') || window.PT_NAME || brand().name);
  if (!i.first)
    return `<div class="signin"><img class="logo" src="${esc(brand().logo)}" alt=""><p class="big">Welcome</p><div class="empty">Opening your invite…</div></div>`;
  return `<div class="signin"><img class="logo" src="${esc(brand().logo)}" alt=""><p class="big">Welcome, ${esc(i.first)}</p><p class="sub" style="text-align:center;margin:0 0 18px">Set up your ${shop} team account</p>
    <div class="card"><form class="stack" data-form="join">
      <label class="f">Your name<input value="${esc(i.name)}" disabled></label>
      <label class="f">Mobile phone<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="(214) 555-0123" required></label>
      <label class="f">Email<input name="email" type="email" autocomplete="email" maxlength="120" placeholder="you@example.com" required></label>
      <p class="sub" style="margin:0">Your sign-in code will be the <b>last 4 digits of your phone number</b>. Your email is for shift reminders.</p>
      <button class="btn go">Create my account</button></form></div>
    <p class="sub" style="text-align:center">Wrong name? Ask a manager for a new link.</p><i class="sprig" aria-hidden="true"></i></div>`;
}
/** Right after setting up: how to put the app on the home screen (on iPhone the home-screen app needs signing in once more). */
function viewJoined() {
  const j = joined,
    ios = isIOS() && !standalone();
  return `<div class="signin"><img class="logo" src="${esc(brand().logo)}" alt=""><p class="big">You're all set, ${esc(j.first)}</p>
    <div class="card"><div class="row" style="display:block"><b>Your sign-in</b><div class="sub" style="margin-top:4px">First name <b>${esc(j.first)}</b> · code <span class="code">${esc(j.code)}</span> (the last 4 digits of your phone)</div></div>
      ${
        standalone()
          ? ''
          : ios
            ? `<div class="row" style="display:block"><b>Put the app on your home screen</b><div class="sub" style="margin-top:4px">Tap <b>Share</b> <span aria-hidden="true">⬆︎</span> at the bottom of Safari, then <b>Add to Home Screen</b>, then <b>Add</b>. Open ${esc(brand().name)} from your home screen and sign in with the name and code above.</div></div>`
            : `<div class="row" style="display:block"><b>Install the app</b><div class="sub" style="margin-top:4px">${installEvt ? '<button class="btn sm go" data-install>Install</button>' : 'In Chrome, tap <b>⋮</b> then <b>Add to Home screen</b> (or <b>Install app</b>).'}</div></div>`
      }</div>
    <button class="btn go" data-joindone style="width:100%">${ios ? 'Keep using it in Safari' : 'Open the app'}</button><i class="sprig" aria-hidden="true"></i></div>`;
}

/** Must-read announcements cover the app until each one is acknowledged. */
function mustRead() {
  return (data.announcements || []).filter((a) => a.mustAck && !a.read);
}
function viewMustRead(a, left) {
  return `<div class="gate"><div class="gate-in"><img class="mark" src="${esc(brand().mark)}" alt=""><p class="sub" style="margin:0 0 6px">${left > 1 ? `1 of ${left} · ` : ''}Please read before you continue</p>
    <h1 style="margin-bottom:8px">${esc(a.title)}</h1><div class="msg" style="font-size:1.05rem">${linkify(esc(a.message))}</div>
    <p class="sub">From ${esc(a.from)} · ${ago(a.posted)}</p><button class="btn go" data-ack="${esc(a.id)}" style="width:100%;margin-top:14px">I've read this</button></div></div>`;
}

function myNextShift() {
  return (data.shifts || []).find(
    (s) =>
      live(s) &&
      s.name === data.me.name &&
      (s.date > T() || (s.date === T() && mins(s.end) > shopMins()))
  );
}

/* ----- clock-in types: what someone is clocking in for (Barista, Lead, Training…) ----- */
/** Big buttons, one per type; attrs(t) gives each button's data attributes. */
const ctPicker = (types, attrs) =>
  `<div class="ctgrid">${types
    .map(
      (t, i) =>
        `<button class="ctbtn ${i === 0 ? 'first' : ''}" ${attrs(t)}><b>${esc(t)}</b>${i === 0 ? '<small>Usual shift</small>' : ''}</button>`
    )
    .join('')}</div>`;
function clockTypeSheet() {
  return `<div class="sheet" role="dialog" aria-label="What are you clocking in for?"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">Clocking in for…</h1><button class="btn sm" data-closesheet>Cancel</button></div>
    <p class="sub">Pick the kind of shift you're working.</p>
    ${ctPicker(data.clockTypes || [], (t) => `data-clock="in" data-ctype="${esc(t)}"`)}</div></div>`;
}
/* ----- breaks (state law: Shop setup › Wages & pay) ----- */
const mealCan = () => !shop() && Number(data && data.version) >= 5.15 && !!(data.law && data.law.meal);
/** My punch today that ended in a meal break, when I haven't clocked back in yet. */
function mealNow() {
  if (data.open || !mealCan()) return null;
  const mine = (data.punches || []).filter((p) => p.name === data.me.name && p.date === T());
  const lastP = mine[mine.length - 1];
  return lastP && lastP.out && /clocked out for meal/i.test(lastP.meal || '') && Date.now() - new Date(lastP.out) < 3 * 36e5 ? lastP : null;
}
/** What breaks today's hours earn: { hours, rest, mealDue, mealTaken }. Rest: one per 4 hours or major fraction (over 2 h = 1, over 6 h = 2…). */
function breaksOwed() {
  const L = data.law || {},
    mine = punchesNow(data.me.name).filter((p) => p.date === T()),
    hours = mine.reduce((a, p) => a + Math.max(0, new Date(p.out) - new Date(p.in)) / 36e5, 0);
  const rest = L.rest ? (hours > 2 ? Math.floor((hours - 2) / 4) + 1 : 0) : 0;
  return { hours, rest, mealDue: !!L.meal && hours > L.meal, mealTaken: mine.some((p) => /clocked out for meal/i.test(p.meal || '')) };
}
const BR = { asked: false, missed: 0, meal: '' };
/** The break questions at clock-out (inside the handoff, or on their own). */
function breaksForm() {
  const o = breaksOwed();
  if (!o.rest && !(o.mealDue && !o.mealTaken)) return '';
  return `<div class="card"><div class="row"><div class="txt"><b>Your breaks today</b><div class="sub">${o.hours.toFixed(1)} hours worked${o.rest ? ` · ${o.rest} paid ${(data.law.rest || 10)}-minute rest break${o.rest > 1 ? 's' : ''} owed` : ''}${o.mealDue ? ` · a ${(data.law.mealMin || 30)}-minute meal break ${o.mealTaken ? 'taken' : 'owed'}` : ''}</div></div></div>
    <form class="stack" onsubmit="return false">
    ${o.rest ? `<label class="f">Rest breaks you missed<select data-brmissed>${Array.from({ length: o.rest + 1 }, (_, i) => `<option value="${i}" ${Number(BR.missed) === i ? 'selected' : ''}>${i === 0 ? 'None – I got them all' : i}</option>`).join('')}</select></label>` : ''}
    ${o.mealDue && !o.mealTaken ? `<label class="f">Your meal break<select data-brmeal><option value="">Pick one</option>${['On-duty meal (paid)', 'Missed'].map((x) => `<option ${BR.meal === x ? 'selected' : ''}>${x}</option>`).join('')}</select><span class="sub" style="font-size:.76rem">You didn't clock out for a meal. If you ate while working, it's an on-duty meal and it's paid.</span></label>` : ''}
    <p class="sub" style="margin:0">A missed rest break is paid as extra time. Your manager sees this.</p></form></div>`;
}
const breaksAsk = () => Number(data && data.version) >= 5.15 && !shop() && !!breaksForm();
const breaksPayload = () => (breaksAsk() ? { breaks: { missed: String(BR.missed || 0), meal: BR.meal || '' } } : {});
function breaksSheet() {
  return `<div class="sheet" role="dialog" aria-label="Your breaks"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">Before you clock out</h1><button class="btn sm" data-closesheet>Cancel</button></div>
    ${breaksForm()}<button class="btn warn" data-brgo style="width:100%">Clock out</button></div></div>`;
}
document.addEventListener('change', (e) => {
  if (e.target.matches && e.target.matches('[data-brmissed]')) BR.missed = Number(e.target.value) || 0;
  if (e.target.matches && e.target.matches('[data-brmeal]')) BR.meal = e.target.value;
});
document.addEventListener(
  'click',
  async (e) => {
    const b = e.target.closest && e.target.closest('[data-meal], [data-brgo], [data-clock="out"]');
    if (!b || !data) return;
    const d = b.dataset;
    if (d.meal !== undefined) {
      e.preventDefault();
      if (!confirm('Start your meal break? You\'ll be clocked out (unpaid). Tap End meal break when you\'re back.')) return;
      if (clockTapTooSoon()) return;
      localClockOut(true);
      render();
      toast('Meal break started · ' + timeOf(new Date().toISOString()));
      withPos((pos) => act('clockOut', Object.assign({ meal: '1' }, pos)));
      return;
    }
    if (d.brgo !== undefined) {
      e.preventDefault();
      if (breaksOwed().mealDue && !breaksOwed().mealTaken && !BR.meal) return toast('Say what happened with your meal break');
      BR.asked = true;
      sheet = null;
      render();
      const cb = $('[data-clock="out"]');
      if (cb) cb.click();
      return;
    }
    // the generic clock-out (no handoff screen): ask about breaks first
    if (d.clock === 'out' && !BR.asked && breaksAsk() && !(data.handoffRequired && on('handoff') && !skipHandoff())) {
      e.stopImmediatePropagation();
      e.preventDefault();
      sheet = { kind: 'breaks' };
      return render();
    }
  },
  true
);
function clockCard() {
  const o = data.open,
    next = myNextShift();
  if (o) {
    const s = (data.shifts || []).find((x) => x.id === o.shift);
    const w = wageOf(data.me.name),
      h = (Date.now() - new Date(o.in)) / 36e5;
    return `<div class="card clock on"><div class="row"><div class="txt"><b>Clocked in${o.as ? ' as ' + esc(o.as) : ''} · ${timeOf(o.in)}</b><div class="sub">${s ? 'Shift ' + t12(s.start) + '–' + t12(s.end) : 'Not on the schedule'}${o.inPlace && o.inPlace !== 'at the shop' ? ' · ' + esc(o.inPlace) : ''}</div></div><button class="btn warn" data-clock="out">Clock out</button></div>${mealCan() ? `<div class="row"><div class="txt sub">Taking your ${(data.law && data.law.mealMin) || 30}-minute meal break? Clock out for it so it's unpaid and on record.</div><button class="btn sm" data-meal>Meal break</button></div>` : ''}
      <div class="row clockrun"><div class="txt"><span class="runclock" data-clocksince="${esc(o.in)}">${elapsed(o.in)}</span><div class="sub">on the clock${w ? ` · about <span data-paysince="${esc(o.in)}" data-pw="${w}">${money(h * w, true)}</span> so far` : ''}</div></div><button class="btn sm" data-more="time">My time ›</button></div></div>`;
  }
  const soon = next && next.date === T(),
    onMeal = mealNow();
  if (onMeal)
    return `<div class="card clock"><div class="row"><div class="txt"><b>On your meal break · since ${timeOf(onMeal.out)}</b><div class="sub"><span class="runclock" data-clocksince="${esc(onMeal.out)}">${elapsed(onMeal.out)}</span> · unpaid, take the full ${(data.law && data.law.mealMin) || 30} minutes</div></div><button class="btn go" data-clock="in" data-ctype="${esc(onMeal.as || (data.clockTypes || [])[0] || '')}">End meal break</button></div></div>`;
  return `<div class="card clock"><div class="row"><div class="txt"><b>${soon ? 'Your shift today · ' + t12(next.start) + '–' + t12(next.end) : 'Not clocked in'}</b><div class="sub">${soon ? esc(next.position || '') : next ? 'Next: ' + dayName(next.date) + ' ' + t12(next.start) : 'No shifts coming up'}</div></div><button class="btn go" data-clock="in">Clock in</button></div></div>`;
}

/* ---------- Labor now (leads + managers): who is on the clock and today's running wage cost ---------- */
function laborCard() {
  const F = data.floor;
  if (!F || !can('labor')) return '';
  const M = mgr(),
    k = 1 + (Number(F.extra) || 0) / 100,
    now = new Date(),
    cur = shopMins();
  const todays = shiftsOn(T()).filter(live),
    shiftFor = (x) =>
      todays.find((s) => s.id === x.shift) ||
      todays.find((s) => s.name === x.name && mins(s.start) <= cur + 60 && mins(s.end) >= shopMins(x.in));
  const punched = new Set(F.on.concat(F.done).map((x) => x.name));
  const notIn = todays.filter(
    (s) => !punched.has(s.name) && cur > mins(s.start) + (data.lateAfter || 5) && cur < mins(s.end)
  );
  const onRow = (x) => {
    const s = shiftFor(x),
      over = s && cur > mins(s.end) + 10;
    return `<div class="row"><div class="txt"><b>${esc(x.name)}</b>${levelPill(x.name)}<div class="sub">In ${timeOf(x.in)} · <span data-hsince="${esc(x.in)}">${hrs((now - new Date(x.in)) / 6e4)}</span>${s ? ' · until ' + t12(s.end) : ' · no shift today'}</div></div>${over ? '<span class="pill warn">Past end</span>' : ''}${M ? `<span class="money">${x.wage ? `<span data-psince="${esc(x.in)}" data-pw="${x.wage * k}">${money(((now - new Date(x.in)) / 36e5) * x.wage * k, true)}</span>` : '<span class="sub">no wage</span>'}</span>` : ''}</div>`;
  };
  const doneLine = F.done.length
    ? `<div class="row"><div class="txt"><b>Clocked out today</b><div class="sub">${F.done.map((x) => `${esc(first(x.name))} ${hrs((new Date(x.out) - new Date(x.in)) / 6e4)}${M && x.wage ? ' · ' + money(x.cost, true) : ''}`).join(' &nbsp;·&nbsp; ')}</div></div></div>`
    : '';
  const miss = M ? (F.missing || []).length : F.missing || 0;
  return `<h2>Labor now</h2><div class="card laborcard">
    <div class="row lc-top"><div class="lc-stat"><b>${F.on.length}</b><span class="sub">on the clock</span></div>
      <div class="lc-stat"><b data-labor>${money(F.cost + (F.rate * Math.max(0, now - new Date(F.at))) / 36e5, true)}</b><span class="sub">labor today</span></div>
      <div class="lc-stat"><b>${money(F.rate, true)}</b><span class="sub">per hour now</span></div></div>
    ${F.on.map(onRow).join('') || '<div class="empty">Nobody is clocked in.</div>'}
    ${notIn.length ? `<div class="row"><div class="txt"><b>Scheduled, not clocked in</b><div class="sub">${notIn.map((s) => `${esc(first(s.name))} (${t12(s.start)})`).join(', ')}</div></div><span class="pill warn">${notIn.length}</span></div>` : ''}
    ${doneLine}
    ${rowBtn(`data-tsday="${T()}"`, '<div class="txt"><b>Labor by day</b><div class="sub">Yesterday, tomorrow, any week</div></div><span>›</span>')}</div>
  <p class="sub">Estimate: hours × wage${k > 1 ? ' + ' + Math.round((k - 1) * 100) + '% extra' : ''}, no overtime. Payroll decides.${miss ? ` ${M ? 'No wage set for ' + F.missing.map(first).map(esc).join(', ') + '.' : miss + (miss > 1 ? ' people have' : ' person has') + ' no wage set, so the total is low.'}` : ''}</p>`;
}
/** Sales vs labor (managers): yesterday's SkyTab numbers from the daily Lighthouse email, with labor cost for the same day. */
function salesCard() {
  const S = data.sales;
  if (!S || !mgr()) return '';
  const days = S.days || [];
  if (!days.length)
    return S.search
      ? `<h2>Sales</h2><div class="card"><div class="empty">No SkyTab sales yet. Once the daily report email from Lighthouse arrives (it's checked every hour), yesterday's sales and labor % show here.</div></div>`
      : '';
  const pct = (x) => (x.net > 0 && x.labor ? Math.round((x.labor / x.net) * 1000) / 10 + '%' : '–');
  const last = days[days.length - 1],
    wk = days.filter((x) => x.date > plus(last.date, -7)),
    prev = days.find((x) => x.date === plus(last.date, -7));
  const sum = (l, k) => l.reduce((n, x) => n + (Number(x[k]) || 0), 0),
    wn = sum(wk, 'net'),
    wl = sum(wk, 'labor');
  const avg = last.checks ? last.net / last.checks : 0;
  const vs = prev && prev.net ? Math.round(((last.net - prev.net) / prev.net) * 100) : null;
  return `<h2>Sales</h2><div class="card laborcard">
    <div class="row lc-top"><div class="lc-stat"><b>${money(last.net || last.gross || 0)}</b><span class="sub">${esc(dayName(last.date))} net</span></div>
      <div class="lc-stat"><b>${pct(last)}</b><span class="sub">labor (${money(last.labor || 0)})</span></div>
      <div class="lc-stat"><b>${last.checks ? money(avg, true) : '–'}</b><span class="sub">${last.checks ? last.checks + ' checks' : 'avg check'}</span></div></div>
    ${vs !== null ? `<div class="row"><div class="txt"><b>vs. last ${pd(last.date).toLocaleDateString([], { weekday: 'long' })}</b><div class="sub">${money(prev.net)} net · ${pct(prev)} labor</div></div><span class="pill${vs < 0 ? ' warn' : ''}">${vs > 0 ? '+' : ''}${vs}%</span></div>` : ''}
    <div class="row"><div class="txt"><b>Last ${wk.length} day${wk.length > 1 ? 's' : ''}</b><div class="sub">${money(wn)} net · ${money(wl)} labor · ${wn > 0 ? Math.round((wl / wn) * 1000) / 10 + '%' : '–'} labor${sum(wk, 'tips') ? ' · ' + money(sum(wk, 'tips')) + ' tips' : ''}</div></div></div>
    <div class="row"><div class="txt"><div class="sub">${days
      .slice(-7)
      .reverse()
      .map((x) => `${esc(shortDay(x.date))}: ${money(x.net || 0)} · ${pct(x)}`)
      .join('<br>')}</div></div></div></div>
  <p class="sub">From the SkyTab daily report (comes in each morning). Labor = clocked hours × wage${data.pay && data.pay.extra ? ' + ' + data.pay.extra + '%' : ''}.</p>`;
}
/** What the people clocked in right now have earned so far this shift (managers: needs each person's wage). */
const laborNow = (F) =>
  F.on.reduce((n, x) => n + (Math.max(0, Date.now() - new Date(x.in)) / 36e5) * (Number(x.wage) || 0), 0) * (1 + (Number(F.extra) || 0) / 100);
function tickLabor() {
  // keep the running numbers moving between refreshes, without redrawing the page
  const F = data && data.floor;
  if (!F || tab !== 'today') return;
  const now = Date.now(),
    tot = money(F.cost + (F.rate * Math.max(0, now - new Date(F.at))) / 36e5, true);
  document.querySelectorAll('[data-labor]').forEach((el) => (el.textContent = tot)); // a computer shows it twice: the top panel and Labor now
  const nowEl = document.querySelector('[data-labornow]');
  if (nowEl) nowEl.textContent = money(laborNow(F), true);
  document.querySelectorAll('[data-hsince]').forEach((e) => {
    e.textContent = hrs((now - new Date(e.dataset.hsince)) / 6e4);
  });
  document.querySelectorAll('[data-psince]').forEach((e) => {
    e.textContent = money(((now - new Date(e.dataset.psince)) / 36e5) * Number(e.dataset.pw), true);
  });
}
setInterval(tickLabor, 15000);
const elapsed = (iso) => {
  const t = Math.max(0, Math.floor((Date.now() - new Date(iso)) / 1000));
  return Math.floor(t / 3600) + ':' + pad(Math.floor(t / 60) % 60) + ':' + pad(t % 60);
};
setInterval(() => {
  // the live clock-in timer, every second, without redrawing the page
  document.querySelectorAll('[data-clocksince]').forEach((e) => {
    e.textContent = elapsed(e.dataset.clocksince);
  });
  document.querySelectorAll('[data-paysince]').forEach((e) => {
    e.textContent = money(((Date.now() - new Date(e.dataset.paysince)) / 36e5) * Number(e.dataset.pw), true);
  });
}, 1000);
setInterval(() => {
  // shop iPad: keep the clock on the clock-in screen current
  if (shop() && tab === 'today' && !sheet && !document.hidden) render();
}, 20000);
setInterval(() => {
  // time sheets: keep hours and pay moving while someone is on the clock
  if (!data || tab !== 'more' || moreView !== 'time' || sheet || viewer || document.hidden) return;
  if ((data.punches || []).some((p) => p.in && !p.out && Date.now() - new Date(p.in) < 16 * 36e5)) render();
}, 30000);

function viewToday() {
  if (shop()) return BB() ? bbHome() : viewShopHome();
  if (CK.open) return viewClockOutCheck();
  if (HO.open) {
    HO.open = false; // draw Today underneath, the handoff pops up over it
    const under = viewToday();
    HO.open = true;
    return under + viewHandoff();
  }
  if (SRCH.open) return viewSearch();
  if (roX()) return roX().today();
  const d = data,
    today = shiftsOn(T()).filter(live),
    next = myNextShift();
  const unread = (d.announcements || []).filter((a) => !a.read);
  const pendingReq = mgr() ? (d.requests || []).filter((q) => q.status === 'Pending' && q.from !== d.me.name) : [];
  const mine = (d.requests || []).filter((q) => q.from === d.me.name && q.status !== 'Cancelled').slice(0, 3);
  const chatN = (d.channels || []).reduce((n, c) => n + c.unread, 0);
  const hour = new Date().getHours(),
    hi = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const att = mgr()
    ? weekReport(monday(T())).reduce(
        (a, r) => ({
          late: a.late + r.lates,
          no: a.no + r.noShow,
          miss: a.miss + r.missingOut,
          over: a.over + r.overs,
          auto: a.auto + r.autos,
        }),
        { late: 0, no: 0, miss: 0, over: 0, auto: 0 }
      )
    : null;
  const remindHint =
    d.reminders &&
    d.reminders.on &&
    d.reminders.by &&
    d.reminders.by !== 'push' &&
    !d.me.email &&
    d.me.reminders !== 'Off' &&
    load('pt-nohint') !== '1'
      ? `<div class="hint"><b>Get a reminder before your shifts.</b> Add your email and pick when. <div class="btns" style="margin-top:8px"><button class="btn sm go" data-more="reminders">Set up reminders</button><button class="btn sm" data-nohint>Not now</button></div></div>`
      : '';
  const pubHint =
    can('schedEdit') && d.unpublished
      ? `<div class="hint"><b>${d.unpublished} schedule change${d.unpublished > 1 ? 's' : ''} not published yet.</b> The team can't see ${d.unpublished > 1 ? 'them' : 'it'} until you publish. <div class="btns" style="margin-top:8px"><button class="btn sm go" data-tab="schedule">Review & publish</button></div></div>`
      : '';
  const pm = prepMine();
  const prepCard = pm.length ? `<h2>Prep for your shift</h2><div class="card">${pm.map(prepRow).join('')}</div>` : '';
  const pushHint =
    d.push &&
    d.push.ready &&
    !pushOn_() &&
    load('pt-nopush') !== '1' &&
    (pushNeedsHome() || (pushOK() && Notification.permission !== 'denied'))
      ? `<div class="hint"><b>Get notifications on this ${deviceKind()}.</b> ${pushNeedsHome() ? 'On iPhone, add the app to your Home Screen first, then turn them on.' : 'New messages, schedule changes and prep for your shift.'}
      <div class="btns" style="margin-top:8px">${pushNeedsHome() ? '<button class="btn sm go" data-more="push">Show me how</button>' : '<button class="btn sm go" data-pushon>Turn on</button>'}<button class="btn sm" data-nopush>Not now</button></div></div>`
      : '';
  const annCard = unread.length && mgr() ? `<div class="card">${unread.slice(0, 3).map(annRow).join('')}</div>` : '',
    chatCard = chatN && mgr() ? `<div class="card">${rowBtn('data-tab="chat"', `<div class="txt"><b>${chatN} unread message${chatN > 1 ? 's' : ''}</b></div><span>›</span>`)}</div>` : '',
    workCard = `<h2>Working today</h2><div class="card">${today.length ? today.map((s) => `<div class="row ${s.name === d.me.name ? 'mine' : ''}"><div class="txt"><b>${esc(s.name)}</b>${levelPill(s.name)}<div class="sub">${t12(s.start)}–${t12(s.end)}${s.position ? ' · ' + esc(s.position) : ''}</div></div>${mgr() ? clockState(s) : ''}</div>`).join('') : '<div class="empty">Nobody scheduled today.</div>'}</div>`,
    listsCard = !on('lists') || !mgr() ? '' : `<h2>Lists</h2><div class="card">${(d.checklists || []).map((c) => rowBtn(`data-golist="${esc(c.list)}"`, `<div class="txt"><b>${esc(c.list)}</b><div class="progress"><i style="width:${c.total ? Math.round((c.done / c.total) * 100) : 0}%"></i></div></div><span class="pill ${c.done === c.total && c.total ? 'ok' : 'mute'}">${c.done}/${c.total}</span>`)).join('') || '<div class="empty">No lists today. A manager sets them up on the Checklists tab in the sheet.</div>'}</div>`,
    attOn = !!(att && (att.late || att.no || att.miss || att.over || att.auto)),
    waitCard =
      pendingReq.length || attOn
        ? `<h2>Waiting on you</h2><div class="card">
      ${pendingReq.length ? rowBtn('data-more="requests"', `<div class="txt"><b>${pendingReq.length} request${pendingReq.length > 1 ? 's' : ''}</b> to approve</div><span>›</span>`) : ''}
      ${attOn ? rowBtn('data-more="time"', `<div class="txt"><b>This week's time sheet</b><div class="sub">${[att.late ? att.late + ' late' : '', att.no ? att.no + ' no-show' : '', att.over ? att.over + ' over shift' : '', att.auto ? att.auto + ' auto clock-out' : '', att.miss ? att.miss + ' missing clock-out' : ''].filter(Boolean).join(' · ')}</div></div><span>›</span>`) : ''}</div>`
        : '',
    mineCard = mine.length && mgr() ? `<h2>Your requests</h2><div class="card">${mine.map(reqRow).join('')}</div>` : '',
    search = `<button class="gsbar" data-gsopen aria-label="Search everything"><span aria-hidden="true">⌕</span>Search recipes, checklists, people…</button>`,
    expense = qbUse() ? '<button type="button" class="btn qbquick" data-more="books">＋ Log an expense</button>' : '',
    hints = `${pubHint}${stage() === 'new' ? '' : pushHint}${remindHint}`,
    clock = on('timeclock') ? clockCard() : '',
    labor = on('timeclock') ? laborCard() : '',
    sales = on('sales') ? salesCard() : '',
    prep = on('prep') ? prepCard : '';
  if (wide()) {
    // Desktop: a dashboard – numbers across the top, then three columns (you · the shop · what's waiting) instead of one long scroll
    const inNow = mgr() ? today.filter((s) => { const p = (d.punches || []).find((x) => x.shift === s.id || (x.name === s.name && x.date === s.date && !x.shift)); return p && !p.out; }).length : 0,
      listsT = (d.checklists || []).reduce((a, c) => [a[0] + c.done, a[1] + c.total], [0, 0]);
    const tile = (id, attr, n, label, sub, warn) => {
      const inner = `<span class="dn">${n}</span><span class="dl">${label}</span>${sub ? `<span class="ds">${sub}</span>` : ''}`;
      // in edit mode a tile isn't a link, so it can carry its own ✕
      return [id, DASH.edit ? `<div class="dstat ${warn ? 'warn' : ''}" data-dk="t:${id}" data-dlabel="${esc(label)}">${inner}<button type="button" class="dx" data-dhide="t:${id}" title="Remove this tile" aria-label="Remove ${esc(label)}">✕</button></div>` : `<button class="dstat ${warn ? 'warn' : ''}" data-dk="t:${id}" ${attr}>${inner}</button>`, label];
    };
    const tiles = [
      tile('work', 'data-tab="schedule"', today.length, 'Working today', mgr() && today.length ? inNow + ' on the clock' : ''),
      mgr() || !next ? null : tile('next', 'data-tab="schedule"', next.date === T() ? 'Today' : esc(shortDay(next.date)), 'Your next shift', t12(next.start) + '–' + t12(next.end)),
      on('lists') && mgr() && listsT[1] ? tile('lists', 'data-tab="lists"', Math.round((listsT[0] / listsT[1]) * 100) + '%', 'Checklists done', listsT[0] + ' of ' + listsT[1] + ' tasks') : null,
      mgr() ? tile('req', 'data-more="requests"', pendingReq.length, 'Requests to approve', '', pendingReq.length > 0) : null,
      tile('chat', 'data-tab="chat"', chatN, 'Unread messages', '', false),
      tile('news', 'data-more="news"', unread.length, 'New announcements', '', false),
    ].filter(Boolean);
    // Every section is its own slot in one free grid: drag it anywhere, and widen it to ⅓, ⅔ or the full width.
    // The default order interleaves "you · the shop · what's waiting" so it starts out like three columns.
    const NAMES = { line: 'Your shift', clock: 'Time clock', labor: 'Labor', wait: 'Waiting on you', handoff: 'Handoff', sales: 'Sales', ann: 'Announcements', first: 'First week', foryou: 'For you', work: 'Working today', chat: 'Messages', prep: 'Prep', dial: 'Dial-in', lists: 'Lists', mine: 'Your requests' };
    const S = NL() ? {
      line: nlLine(), wait: mgr() || (lead() && data.unpublished && can('schedEdit')) ? nlNeeds(pendingReq, waitCard) : '', work: mgr() ? nlFloor(today) : workCard,
      foryou: forYouCard(), first: firstWeekCard(), handoff: handoffCard(), lists: listsCard, labor: labor, prep: prep, sales: sales, dial: dialCard(),
      chat: chatCard ? '<h2>Messages</h2>' + chatCard : '', ann: annCard ? '<h2>Announcements</h2>' + annCard : '', mine: mineCard,
    } : {
      clock: clock, labor: labor, wait: waitCard, handoff: handoffCard(), sales: sales,
      ann: annCard ? '<h2>Announcements</h2>' + annCard : '', first: firstWeekCard(), foryou: forYouCard(), work: workCard,
      chat: chatCard ? '<h2>Messages</h2>' + chatCard : '', prep: prep, dial: dialCard(), lists: listsCard, mine: mineCard,
    };
    const L = dashLayout();
    // other screens added as tiles (edit mode › ＋ Add a tile): a big shortcut that opens that screen
    (L.extra || []).forEach((x) => {
      const attr = x.k.indexOf('tab:') === 0 ? `data-tab="${esc(x.k.slice(4))}"` : `data-more="${esc(x.k.slice(5))}"`;
      const pv = DASH.edit ? '' : pvBox(x.k); // a live, read-only preview of the screen; click it to open the screen
      S['x-' + x.k] = `<h2>${esc(x.n)}</h2>${pv ? `<div class="dpv">${pv}<button type="button" class="dpvhit" ${attr} title="Open ${esc(x.n)}" aria-label="Open ${esc(x.n)}"></button></div>` : `<button class="dgo" ${attr}><span class="dgoic" aria-hidden="true">${esc(x.ic || '›')}</span><span>Open ${esc(x.n)}</span></button>`}`;
      NAMES['x-' + x.k] = x.n;
    });
    const hid = L.hidden || []; // default tiles and sections removed in edit mode
    const tOrder = (L.tiles || []).filter((id) => tiles.some((t) => t[0] === id)).concat(tiles.map((t) => t[0]).filter((id) => (L.tiles || []).indexOf(id) < 0)),
      ids = Object.keys(S),
      kept = (L.order || []).filter((id) => ids.indexOf(id) >= 0),
      fresh = ids.filter((id) => kept.indexOf(id) < 0),
      // a layout saved before "Your shift" existed gets it on top, like the phone, not at the very bottom
      order = fresh.filter((id) => id === 'line').concat(kept, fresh.filter((id) => id !== 'line')),
      W = L.w || {};
    const sec = (id) => {
      const z = dashSize(L, id),
        m = /^\s*<h2[^>]*>([\s\S]*?)<\/h2>/.exec(S[id]),
        title = m ? m[1] : esc(NAMES[id] || id),
        body = m ? S[id].slice(m[0].length) : S[id],
        sizes = DASH_SIZES.map(([k, n, ic]) => `<button type="button" class="dsz ${z === k ? 'on' : ''}" data-dsize="${k}" data-dfor="${id}" title="${n}" aria-pressed="${z === k}">${ic}<span>${n}</span></button>`).join('');
      return `<section class="dsec z-${z}" data-dk="c:${id}"><div class="dsh"><h2>${title}</h2><button type="button" class="dfold" data-dfold="${id}" aria-expanded="${z !== 'h'}" title="${z === 'h' ? 'Open' : 'Collapse to the heading'}">${z === 'h' ? '▸' : '▾'}</button></div>${DASH.edit ? `<div class="dszs">${sizes}${id.indexOf('x-') === 0 ? `<button type="button" class="dsz" data-dxdel="${esc(id.slice(2))}" title="Remove this tile">✕<span>Remove</span></button>` : `<button type="button" class="dsz" data-dhide="c:${id}" title="Remove this section (bring it back from ＋ Add a tile)">✕<span>Remove</span></button>`}</div>` : ''}<div class="dbody">${body}</div></section>`;
    };
    const editBtn = `<button type="button" class="btn ${DASH.edit ? 'go' : ''} dedit" data-dashedit>${DASH.edit ? 'Done' : 'Edit layout'}</button>`,
      nlHead = NL() && !DASH.edit ? nlDeskHead(next, search + editBtn) : '',
      topHints = NL() ? hints.replace(/<div class="hint"><b>\d+ schedule change[\s\S]*?<\/div><\/div>/, '') : hints;
    return `${nlHead || `<div class="dhead"><div><h1>${hi}, ${esc(first(d.me.name))}</h1><div class="sub">${esc(pd(T()).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }))}</div></div><div class="dtools">${DASH.edit ? '' : search + expense}${editBtn}</div></div>`}
    ${DASH.edit ? '<div class="hint">Drag tiles and sections to move them. Size buttons on each section: ◻ square · ▭ wide · ▬ full width · ▯ tall · – just the heading · ✕ remove. Bring removed ones back, or add other screens, at the bottom.' + (load('pt-dash') ? ' <button class="linkbtn" data-dashreset>Reset the layout</button>' : '') + '</div>' : topHints + (NL() || underL2() ? flightCard() : '') + (NL() ? nlQuick() : '')}<div class="dstats ${DASH.edit ? 'editing' : ''}" data-dbox="tiles">${tOrder.filter((id) => hid.indexOf('t:' + id) < 0).map((id) => tiles.find((t) => t[0] === id)[1]).join('')}</div>
    <div class="dgrid ${DASH.edit ? 'editing' : ''}">${order.filter((id) => S[id].replace(/\s/g, '') && hid.indexOf('c:' + id) < 0).map(sec).join('')}</div>
    ${DASH.edit ? dashAddPicker(L, hid.map((h) => ({ h, n: h[0] === 't' ? ((tiles.find((t) => 't:' + t[0] === h) || [])[2] || '') + ' (number)' : NAMES[h.slice(2)] || '' })).filter((x) => x.n && x.n !== ' (number)')) : ''}`;
  }
  if (NL()) return nlToday({ hints, prep, sales, labor, annCard, workCard, listsCard, waitCard, mineCard, pendingReq, today, next });
  return `<h1>${hi}, ${esc(first(d.me.name))}</h1>
    ${search}
    ${expense}
    ${hints}${clock}${flightCard()}${handoffCard()}${firstWeekCard()}${forYouCard()}${labor}${sales}${prep}${flightOn() ? '' : dialCard()}
    ${annCard}
    ${chatCard}
    ${workCard}
    ${listsCard}
    ${waitCard}
    ${mineCard}`;
}
function clockState(s) {
  // managers: is this person clocked in for today's shift?
  const p =
    (data.punches || []).find((x) => x.shift === s.id) ||
    (data.punches || []).find((x) => x.name === s.name && x.date === s.date && !x.shift);
  const now = new Date(),
    start = mins(s.start),
    cur = shopMins();
  if (p && p.out) {
    const ob = overOf(s, p, now);
    return autoOut(p)
      ? '<span class="pill warn">Auto clocked out</span>'
      : `<span class="pill ${OVER() && ob > OVER() ? 'warn' : 'ok'}">Done ${timeOf(p.out)}${OVER() && ob > OVER() ? ' · over ' + overTxt(ob) : ''}</span>`;
  }
  if (p) {
    const lateBy = Math.floor((new Date(p.in) - shopAt(s.date, s.start)) / 6e4),
      ob = overOf(s, p, now);
    if (OVER() && ob > OVER()) return `<span class="pill warn">Over ${overTxt(ob)}</span>`;
    return `<span class="pill ${lateBy > (data.lateAfter || 5) ? 'warn' : 'ok'}">In ${timeOf(p.in)}</span>`;
  }
  return cur > start + (data.lateAfter || 5) ? '<span class="pill warn">Not in</span>' : '';
}

/* ----- checklists ----- */
const PREP = '__prep',
  INV = '__inv';
/* ----- inventory (leads and managers): counts go straight into the Inventory & Reorder sheet ----- */
let inv = null,
  invTab = load('pt-invtab') || '',
  invQ = '',
  invQueue = {},
  invTimer = null,
  invBusy = false;
const invOn = (x) => x.active !== false;
const invStatus = (x) =>
  !invOn(x)
    ? 'Inactive'
    : x.onHand === '' || x.onHand == null
    ? 'Not counted'
    : x.onHand <= 0
      ? 'Out'
      : x.par === '' || x.par == null
        ? 'OK'
        : x.onHand < x.par
          ? 'Below par'
          : 'OK';
const invOrder = (x) => {
  if (!invOn(x)) return 0;
  if (x.onHand === '' || x.onHand == null || x.par === '' || x.par == null || !(x.onHand < x.par)) return 0;
  const c = Number(x.caseSize) || 1;
  return Math.ceil((x.par - x.onHand) / c) * c;
};
async function loadInv(force) {
  if (invBusy) return;
  invBusy = true;
  try {
    const r = await post({ fn: 'inventory', token: TOKEN });
    inv = r;
    inv.at = Date.now();
    if (!invTab || (invTab !== 'Reorder' && r.tabs.indexOf(invTab) < 0)) invTab = r.tabs[0];
  } catch (e) {
    toast(String(e.message || e));
  }
  invBusy = false;
  if (tab === 'inventory') render();
}
function queueCount(x, field, val) {
  x[field] = val === '' ? '' : Number(val);
  if (field === 'onHand') x.counted = val === '' ? '' : T();
  const k = x.tab + '|' + x.row;
  // 5.32+ servers: a par / case / cost edit leaves the count (and its date) alone
  invQueue[k] = Object.assign(
    invQueue[k] || { tab: x.tab, row: x.row, item: x.item },
    field === 'onHand' || !invCostCan() ? { onHand: x.onHand } : {},
    field === 'par' ? { par: val } : {},
    field === 'caseSize' ? { caseSize: val } : {},
    field === 'cost' ? { cost: val } : {}
  );
  clearTimeout(invTimer);
  invTimer = setTimeout(flushCounts, 1200);
}
const invCostCan = () => !!(inv && inv.canEditPar) && Number(data.version) >= 5.32;
async function flushCounts() {
  const counts = Object.values(invQueue);
  if (!counts.length) return;
  invQueue = {};
  try {
    await post({ fn: 'inventory', token: TOKEN, counts });
  } catch (e) {
    counts.forEach((c) => {
      invQueue[c.tab + '|' + c.row] = c;
    });
    toast('Counts not saved yet – ' + String(e.message || e));
    clearTimeout(invTimer);
    invTimer = setTimeout(flushCounts, 5000);
  }
}
let invFull = false,
  invTodo = false;
/** Inventory: a simple count screen for everyone; managers can switch to reorder and pars. */
function viewInventory() {
  if (!inv) {
    loadInv();
    return `<h1>Inventory</h1><div class="card"><div class="empty">Loading inventory…</div></div>`;
  }
  if (Date.now() - (inv.at || 0) > 120000 && !Object.keys(invQueue).length) loadInv(); // fresh numbers in the background
  if (!(mgr() && invFull)) return viewInvCount();
  return viewInvFull();
}
function viewInvCount() {
  if (invTab === 'Reorder' || inv.tabs.indexOf(invTab) < 0) invTab = inv.tabs[0];
  const q = invQ.trim().toLowerCase(),
    done = (x) => x.counted === T() && x.onHand !== '' && x.onHand != null;
  const live = inv.items.filter(invOn),
    area = live.filter((x) => x.tab === invTab),
    areaDone = area.filter(done).length;
  let list = q ? live.filter((x) => (x.item + ' ' + x.cat).toLowerCase().includes(q)) : area;
  if (invTodo && !q) list = list.filter((x) => !done(x));
  let lastCat = '';
  const rows = list
    .map((x) => {
      const k = esc(x.tab) + '|' + x.row,
        head = !q && x.cat !== lastCat ? `<div class="ic-sec">${esc(x.cat || 'Other')}</div>` : '';
      lastCat = x.cat;
      return `${head}<div class="icount ${done(x) ? 'done' : ''}"><div class="ic-name"><b>${esc(x.item)}</b><small>${esc(x.unit || '')}${q ? (x.unit ? ' · ' : '') + esc(x.tab) : ''}${done(x) ? ' · ✓ counted today' : ''}</small></div>
        <div class="ic-step"><button data-invstep="-1" data-invk="${k}" aria-label="One less">−</button><input class="cnt" data-invf="onHand" data-invk="${k}" inputmode="decimal" value="${x.onHand === '' || x.onHand == null ? '' : x.onHand}" placeholder="–" aria-label="${esc(x.item)} on hand"><button data-invstep="1" data-invk="${k}" aria-label="One more">+</button></div></div>`;
    })
    .join('');
  return `<div class="ic-head"><h1>Inventory</h1>${mgr() ? '<button class="btn sm" data-invfull>Reorder & pars ›</button>' : ''}</div>
    <p class="sub" style="margin-top:0">Count what's on the shelf. Each number saves as you go.</p>
    ${
      q
        ? ''
        : `<div class="seg">${inv.tabs
            .map((t) => {
              const a = live.filter((x) => x.tab === t);
              return `<button data-invtab="${esc(t)}" aria-pressed="${t === invTab}">${esc(t)} ${a.filter(done).length}/${a.length}</button>`;
            })
            .join('')}</div>`
    }
    ${q ? '' : `<div class="ic-prog"><div class="progress"><i style="width:${area.length ? Math.round((areaDone / area.length) * 100) : 0}%"></i></div><span>${areaDone} of ${area.length} counted today</span><button class="btn sm" data-invtodo aria-pressed="${invTodo}">${invTodo ? 'Show all' : 'Only not counted'}</button></div>`}
    <input class="search" data-invsearch placeholder="Find an item" value="${esc(invQ)}" aria-label="Find an item">
    <div class="card ic-list">${rows || `<div class="empty">${invTodo ? 'Everything here is counted ✓' : 'No items.'}</div>`}</div>`;
}
function viewInvFull() {
  const all = inv.items,
    items = all.filter(invOn),
    need = items.filter((x) => ['Out', 'Below par'].includes(invStatus(x))),
    out = items.filter((x) => invStatus(x) === 'Out'),
    notC = items.filter((x) => invStatus(x) === 'Not counted');
  const cost = need.reduce((n, x) => n + invOrder(x) * (x.cost || 0), 0);
  const tabs = inv.tabs.concat(['Reorder']);
  const q = invQ.trim().toLowerCase();
  const pill = (x) => {
    const st = invStatus(x);
    return `<span class="pill ${st === 'OK' ? 'ok' : st === 'Not counted' || st === 'Inactive' ? 'mute' : 'warn'}">${st === 'Inactive' ? 'Deactivated' : st}</span>`;
  };
  let body;
  if (invTab === 'Reorder') {
    const byV = {};
    need.forEach((x) => (byV[x.vendor || 'Other'] = byV[x.vendor || 'Other'] || []).push(x));
    body =
      Object.keys(byV)
        .sort()
        .map(
          (v) =>
            `<h2>${esc(v)}</h2><div class="card">${byV[v].map((x) => `<div class="row"><div class="txt"><b>${esc(x.item)}</b><div class="sub">${x.onHand === '' ? '–' : x.onHand} on hand · par ${x.par}${x.unit ? ' · ' + esc(x.unit) : ''}</div></div>${pill(x)}<div class="money"><b>${invOrder(x)}</b><div class="sub">${x.cost ? money(invOrder(x) * x.cost, true) : ''}</div></div></div>`).join('')}</div>`
        )
        .join('') || '<div class="card"><div class="empty">Nothing needs ordering.</div></div>';
  } else {
    const list = items.filter((x) =>
      q ? (x.item + ' ' + x.cat + ' ' + x.vendor).toLowerCase().includes(q) : x.tab === invTab
    );
    const offList = all.filter(
      (x) => !invOn(x) && (q ? (x.item + ' ' + x.cat + ' ' + x.vendor).toLowerCase().includes(q) : x.tab === invTab)
    );
    const k = (x) => esc(x.tab) + '|' + x.row;
    let lastCat = '';
    body = `<div class="card">${
      list
        .map((x) => {
          const head = !q && x.cat !== lastCat ? `<div class="sec">${esc(x.cat || 'Other')}</div>` : '';
          lastCat = x.cat;
          return (
            head +
            `<div class="row inv"><div class="txt"><b>${esc(x.item)}</b>${pill(x)}<div class="sub">${esc(x.unit || '')}${x.par !== '' ? ' · par ' + x.par : ''}${x.caseSize > 1 ? ' · case of ' + x.caseSize : ''}${x.counted ? ' · counted ' + (x.counted === T() ? 'today' : esc(x.counted)) : ''}${q ? ' · ' + esc(x.tab) : ''}</div>
        ${inv.canEditPar ? `<div class="invmeta"><label>Par <input data-invf="par" data-invk="${esc(x.tab)}|${x.row}" inputmode="decimal" value="${x.par}"></label><label>Case <input data-invf="caseSize" data-invk="${esc(x.tab)}|${x.row}" inputmode="decimal" value="${x.caseSize}"></label>${invCostCan() ? `<label>Cost $<input class="invcost" data-invf="cost" data-invk="${esc(x.tab)}|${x.row}" inputmode="decimal" value="${x.cost || ''}" placeholder="–" aria-label="${esc(x.item)} unit cost"></label>` : ''}</div>` : ''}${inv.canManage ? `<div class="invact"><button type="button" class="lnk" data-invoff="${k(x)}" aria-label="Deactivate ${esc(x.item)}">Deactivate</button></div>` : ''}</div>
        <div class="stepper"><button class="mini" data-invstep="-1" data-invk="${esc(x.tab)}|${x.row}" aria-label="One less">–</button><input class="cnt" data-invf="onHand" data-invk="${esc(x.tab)}|${x.row}" inputmode="decimal" value="${x.onHand}" placeholder="–" aria-label="${esc(x.item)} on hand"><button class="mini" data-invstep="1" data-invk="${esc(x.tab)}|${x.row}" aria-label="One more">+</button></div></div>`
          );
        })
        .join('') || '<div class="empty">No items.</div>'
    }</div>${
      offList.length
        ? `<details class="invoff"${q ? ' open' : ''}><summary>Deactivated (${offList.length}) – kept in the sheet, hidden from counts and the reorder list</summary><div class="card">${offList
            .map(
              (x) =>
                `<div class="row"><div class="txt"><b>${esc(x.item)}</b><div class="sub">${esc(x.unit || '')}${x.cat ? (x.unit ? ' · ' : '') + esc(x.cat) : ''}${q ? ' · ' + esc(x.tab) : ''}</div></div><button type="button" class="btn sm" data-invon="${k(x)}">Reactivate</button></div>`
            )
            .join('')}</div></details>`
        : ''
    }`;
  }
  return `<div class="ic-head"><h1>Inventory</h1><div class="ic-btns">${inv.canManage ? '<button class="btn sm go" data-invadd>＋ Add</button>' : ''}<button class="btn sm" data-invfull>‹ Count</button></div></div>
    <div class="card"><div class="row"><div class="txt"><b>${need.length} to order</b><div class="sub">${out.length} out · ${notC.length} not counted · about ${money(cost)} at known costs</div></div><a class="btn sm" href="${esc(inv.url)}" target="_blank" rel="noopener">Open sheet ↗</a></div></div>
    <input class="search" data-invsearch placeholder="Search all items" value="${esc(invQ)}" aria-label="Search inventory">
    ${q ? '' : `<div class="seg">${tabs.map((t) => `<button data-invtab="${esc(t)}" aria-pressed="${t === invTab}">${esc(t)}${t === 'Reorder' && need.length ? ' ' + need.length : ''}</button>`).join('')}</div>`}
    ${body}
    <p class="sub">Counts save to the Inventory & Reorder sheet as you type, with today's date. Blank = not counted.${inv.canEditPar ? (invCostCan() ? ' Managers can change par, case size and unit cost here – coffee costs flow on to COGS.' : ' Par and case size are editable by managers.') : ''}</p>`;
}
/** Managers: add an inventory item (goes to the end of the chosen tab in the Inventory & Reorder sheet). */
function invAddSheet() {
  const s = sheet,
    uniq = (f) => [...new Set(inv.items.map(f).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const dl = (id, list) => `<datalist id="${id}">${list.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>`;
  return `<div class="sheet" role="dialog" aria-label="Add inventory item"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">Add inventory item</h1><button class="btn sm" data-closesheet>Close</button></div>
    <form class="stack" data-form="invadd" style="padding:0">
      <label class="f">Item<input name="item" maxlength="120" required value="${esc(s.item || '')}" placeholder="e.g. Oat milk"></label>
      <label class="f">Tab<select name="tab">${inv.tabs.map((t) => `<option ${t === s.tab ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <div class="two"><label class="f">Category<input name="cat" list="inv-cats" maxlength="80" value="${esc(s.cat || '')}"></label><label class="f">Vendor<input name="vendor" list="inv-vendors" maxlength="80" value="${esc(s.vendor || '')}"></label></div>
      <label class="f">Unit<input name="unit" list="inv-units" maxlength="80" value="${esc(s.unit || '')}" placeholder="e.g. 64 oz carton"></label>
      <div class="three"><label class="f">Par<input name="par" inputmode="decimal" value="${esc(s.par || '')}"></label><label class="f">Case size<input name="caseSize" inputmode="decimal" value="${esc(s.caseSize || '')}" placeholder="1"></label><label class="f">Unit cost ($)<input name="cost" inputmode="decimal" value="${esc(s.cost || '')}"></label></div>
      ${dl('inv-cats', uniq((x) => x.cat))}${dl('inv-vendors', uniq((x) => x.vendor))}${dl('inv-units', uniq((x) => x.unit))}
      ${s.err ? `<p class="kerr" role="alert">${esc(s.err)}</p>` : ''}
      <div class="btns"><button class="btn go">Add</button><button class="btn" name="again" value="1">＋ Add &amp; add another</button></div>
      <p class="sub" style="margin:0">It goes at the bottom of that tab in the Inventory &amp; Reorder sheet. Count it like any other item.</p></form></div></div>`;
}
async function invSetActive(key, on) {
  const x = inv && inv.items.find((i) => i.tab + '|' + i.row === key);
  if (!x) return;
  x.active = on;
  render();
  try {
    await post({ fn: 'inventory', token: TOKEN, active: { tab: x.tab, row: x.row, item: x.item, on } });
    toast((on ? 'Reactivated – ' : 'Deactivated – ') + x.item);
  } catch (e) {
    x.active = !on;
    render();
    toast(String(e.message || e));
  }
}
const prepOpen = () => (data.prep || []).filter((x) => !x.doneAt);
const prepMine = () => prepOpen().filter((x) => x.mine);
/* Prep pop-up: on the day of their shift, the people it was sent to see it pop up when they open the app – once per item. */
const prepSeen = () => {
  try {
    return JSON.parse(load('pt-prepseen') || '[]');
  } catch (_) {
    return [];
  }
};
const prepPopItems = () =>
  prepMine().filter((x) => x.date && x.date <= T() && prepSeen().indexOf(x.id) < 0 && !/^tmp/.test(x.id));
function prepSeenAll() {
  const ids = prepSeen().concat(prepMine().map((x) => x.id));
  save('pt-prepseen', JSON.stringify([...new Set(ids)].slice(-200)));
}
function prepPopSheet() {
  const items = prepMine().filter((x) => x.date && x.date <= T());
  return `<div class="sheet" role="dialog" aria-label="Prep for your shift"><div class="sheet-in"><h1 style="margin:0 0 4px">🧾 Prep for your shift</h1>
    <p class="sub" style="margin:0 0 10px">${items.length ? 'Asked for your shift today:' : 'All done – thank you!'}</p>
    ${
      items.length
        ? `<div class="card">${items
            .map(
              (
                x
              ) => `<div class="row"><button class="chk" data-prepdone="${esc(x.id)}" data-on="0" aria-label="Done: ${esc(x.item)}"></button>
      <div class="txt"><b>${esc(x.item)}</b>${x.details ? `<div class="sub">${esc(x.details)}</div>` : ''}<div class="sub">From ${esc(first(x.by))} · ${esc(x.label || 'your shift')}</div></div></div>`
            )
            .join('')}</div>`
        : ''
    }
    <div class="btns" style="margin-top:12px"><button class="btn go" data-prepok>Got it</button><button class="btn" data-prepok data-golist="${PREP}">Open the prep list</button></div></div></div>`;
}
function listSeg(cl) {
  const n = prepOpen().length;
  return `<div class="seg">${cl.map((x) => `<button data-list="${esc(x.list)}" aria-pressed="${x.list === listTab}">${esc(x.list)} ${x.done}/${x.total}</button>`).join('')}${
    tab === 'sidework' || shop() || (ro() && !on('prep')) ? '' : `<button data-list="${PREP}" aria-pressed="${listTab === PREP}">Prep${n ? ' ' + n : ''}</button>`
  }</div>`;
}
/* Shop iPad: the Checklists tab has Opening, Mid, Closing and Side work; the "Closing & Side Work" tab has the cleaning
   protocols (Machine cleaning), the Drawer close and Side work. Side work is the same list on both tabs (one set of ticks). */
const CLOSE_ONLY_RE = /machine|drawer|clean|sop/i, // only on the Closing & Side Work tab
  SHARED_RE = /side/i, // on both tabs
  SIDE_TAB = 'Closing & Side Work';
const onListsTab = (name) => !CLOSE_ONLY_RE.test(name),
  onSideTab = (name) => CLOSE_ONLY_RE.test(name) || SHARED_RE.test(name);
/** The lists a shop-iPad tab shows. On the Closing tab, Side work comes last (cleaning, drawer, then side work). */
const tabLists = (side) => {
  const xs = (data.checklists || []).filter((c) => (side ? onSideTab(c.list) : onListsTab(c.list)));
  return side ? xs.filter((c) => !SHARED_RE.test(c.list)).concat(xs.filter((c) => SHARED_RE.test(c.list))) : xs;
};
const sideLists = () => (shop() ? tabLists(true) : []);
function prepRow(x) {
  const on = !!x.doneAt,
    canDel = x.by === data.me.name || can('prep');
  return `<div class="row ${on ? 'done' : ''}"><button class="chk ${on ? 'on' : ''}" data-prepdone="${esc(x.id)}" data-on="${on ? 1 : 0}" aria-label="${on ? 'Undo' : 'Done'}: ${esc(x.item)}">${on ? '✓' : ''}</button>
    <div class="txt">${((r) => (r ? `<button class="prep-rec" data-recipe="${esc(r.id)}"><b>${esc(x.item)}</b> <span class="pill">Recipe ›</span></button>` : `<b>${esc(x.item)}</b>`))(recipeFor(x.item, x.recipe))}${x.mine && !on ? ' <span class="pill warn">Your shift</span>' : ''}${x.details ? `<div class="sub">${esc(x.details)}</div>` : ''}
      <div class="sub">For ${esc(x.label || 'next shift')}${x.for.length ? ' · ' + x.for.map((n) => esc(first(n))).join(', ') : ''} · from ${esc(first(x.by))} ${ago(x.at)}</div>
      ${on ? `<div class="sub">Done by ${esc(first(x.doneBy))} · ${timeOf(x.doneAt)}</div>` : ''}</div>
    ${canDel ? `<button class="btn sm" data-prepdel="${esc(x.id)}" aria-label="Remove">✕</button>` : ''}</div>`;
}
/** Quick picks when adding prep: prep recipes (linked) and the other options from Settings (not linked). */
function prepChoices() {
  const recs = RECIPES().filter((r) => r.type === 'Prep' && !r.hidden),
    other = data.prepOptions || [];
  if (!recs.length && !other.length) return '';
  const chip = (t, rec) =>
    `<button type="button" class="pchip ${rec ? 'rec' : ''}" data-prepfill="${esc(t)}">${esc(t)}</button>`;
  return `<datalist id="prep-choices">${recs
    .map((r) => r.name)
    .concat(other)
    .map((t) => `<option value="${esc(t)}">`)
    .join('')}</datalist>
    ${recs.length ? `<div class="pchips"><span class="sub">Recipes</span>${recs.map((r) => chip(r.name, true)).join('')}</div>` : ''}
    ${other.length ? `<div class="pchips"><span class="sub">Other</span>${other.map((t) => chip(t, false)).join('')}</div>` : ''}`;
}
function viewPrep(cl, addOnly) {
  const items = data.prep || [],
    open = items.filter((x) => !x.doneAt),
    done = items.filter((x) => x.doneAt);
  const opts = ['<option value="next">Next shift (whoever comes in next)</option>'].concat(
    [0, 1, 2].flatMap((k) => {
      const d = plus(T(), k);
      return (data.presets || []).map(
        (p) =>
          `<option value="${d}|${esc(p.name)}">${k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : shortDay(d)} · ${esc(p.name)} (${t12(p.start)})</option>`
      );
    })
  );
  const form = `<div class="card"><form class="stack" data-form="prep">
      <label class="f">What needs prepping<input name="item" maxlength="120" placeholder="Pick below or type something new" autocomplete="off" list="prep-choices"></label>
      ${prepChoices()}
      <label class="f">Details (optional)<input name="details" maxlength="300" placeholder="e.g. 2 gallons, we're out of concentrate"></label>
      <label class="f">For<select name="when">${opts.join('')}</select></label>
      <label class="opt"><input type="checkbox" name="notify" checked> Also send them a notification</label>
      <button class="btn go">Send to the shift</button></form></div>`;
  if (addOnly)
    return `<div class="btns" style="margin-bottom:8px"><button class="btn sm" data-tab="${shop() ? 'prep' : 'today'}">‹ ${shop() ? 'Prep' : 'Home'}</button></div><h1>Add prep</h1>${form}
    <h2>Already on the list</h2><div class="card">${open.map(prepRow).join('') || '<div class="empty">Nothing to prep.</div>'}</div>`;
  return `<h1>${shop() ? 'Prep' : 'Checklists'}</h1>${shop() ? '' : listSeg(cl)}
    ${shop() ? '' : form}${shop() ? `<div class="shopgo"><button class="btn go" data-tab="addprep">${nlGl('plus', '＋')} Add prep</button>${shopPrepRec() ? `<button class="btn" data-tab="${esc(shopPrepRec())}">${nlGl('bar', '❦')} Prep recipes</button>` : ''}${on('inventory') ? `<button class="btn" data-tab="inventory">${nlGl('inventory', '▤')} Count inventory</button>` : ''}</div>` : ''}
    <h2>To prep</h2><div class="card">${open.map(prepRow).join('') || '<div class="empty">Nothing to prep.</div>'}</div>
    ${done.length ? `<h2>Done recently</h2><div class="card">${done.map(prepRow).join('')}</div>` : ''}
    <p class="sub">The people on that shift get a pop-up when they open the app on that day, and see it on their Today screen until it's done. No email is sent.</p>`;
}
function viewLists() {
  const side = tab === 'sidework',
    cl = shop() ? tabLists(side) : data.checklists || [],
    title = side ? esc(SIDE_TAB) : 'Checklists';
  if (CLE.on && !shop()) return viewClEdit();
  if (listTab === PREP && !side) return shop() ? viewShopPrep() : viewPrep(cl);
  if (listTab === INV) listTab = ''; // inventory has its own tab now
  if (!cl.length)
    return (
      '<div class="clhead"><h1>' + title + '</h1>' + cleBtn() + '</div>' +
      listSeg(cl) +
      '<div class="card"><div class="empty">Nothing on the checklists today.</div></div>'
    );
  if (!cl.some((c) => c.list === listTab)) listTab = (cl.find((c) => c.done < c.total) || cl[0]).list;
  const c = cl.find((x) => x.list === listTab);
  const hist =
    lead() && data.history && data.history.length
      ? `<h2>Last 7 days</h2><div class="card">${data.history
          .map((h) => {
            const miss = h.lists.reduce((n, l) => n + (l.total - l.done), 0);
            return `<div class="row"><div class="txt"><b>${dayName(h.date)}</b><div class="sub">${h.lists.map((l) => esc(l.list) + ' ' + l.done + '/' + l.total).join(' · ')}</div>${
              miss
                ? `<details class="more"><summary>${miss} missed</summary><div class="sub">${h.lists
                    .filter((l) => l.missed.length)
                    .map((l) => '<b>' + esc(l.list) + ':</b> ' + l.missed.map(esc).join(', '))
                    .join('<br>')}</div></details>`
                : ''
            }</div><span class="pill ${miss ? 'warn' : 'ok'}">${miss ? 'Missed ' + miss : 'All done'}</span></div>`;
          })
          .join('')}</div>`
      : '';
  const rows = (items) =>
    items
      .map((i, n) => {
        const k = 'c|' + c.list + '|' + i.task,
          on = busy[k] !== undefined ? busy[k] : !!i.by;
        const head =
          i.section && (n === 0 || items[n - 1].section !== i.section)
            ? `<div class="sec">${esc(i.section)}</div>`
            : '';
        return (
          head +
          `<div class="row ${on ? 'done' : ''}">${
            !on && isCloserTask(c.list, i.task)
              ? `<button class="chk" data-closerfu aria-label="Flag for the closers: ${esc(i.task)}"></button>`
              : !on && isDialTask(i.task)
              ? `<button class="chk" data-dialtask="${esc(c.list)}" aria-label="Log the dial-in: ${esc(i.task)}"></button>`
              : `<button class="chk ${on ? 'on' : ''}" data-check="${esc(i.task)}" data-on="${on ? 1 : 0}" aria-label="${on ? 'Undo' : 'Done'}: ${esc(i.task)}">${on ? '✓' : ''}</button>`
          }
        <div class="txt">${
          !on && isCloserTask(c.list, i.task)
            ? `<button class="linkbtn" data-closerfu style="text-align:left"><b>${esc(i.task)}</b> <span class="pill warn">Flag or skip ›</span></button>`
            : !on && isDialTask(i.task)
            ? `<button class="linkbtn" data-dialtask="${esc(c.list)}" style="text-align:left"><b>${esc(i.task)}</b> <span class="pill">Log it ›</span></button>`
            : ((r) => (r ? `<button class="prep-rec" data-recipe="${esc(r.id)}" data-recfrom="${esc(c.list)}" data-rectask="${esc(i.task)}"><b>${esc(i.task)}</b> <span class="pill">Recipe ›</span></button>` : `<b>${esc(i.task)}</b>`))(recipeForTask(i.task))
        }${i.notes ? `<div class="sub">${esc(i.notes)}</div>` : ''}${i.by ? `<div class="sub">${esc(i.by)} · ${timeOf(i.at)}</div>` : ''}</div></div>`
        );
      })
      .join('');
  if (NX()) return nlLists(c, cl, title, rows, hist);
  return `<div class="clhead"><h1>${title}</h1>${cleBtn()}</div>${listSeg(cl)}
    <div class="card">${rows(c.items)}</div>${hist}`;
}

/* ----- schedule ----- */
let schedView = load('pt-sview') || 'build';
/** What the team actually sees of a shift (leads and managers get drafts too). */
function pubView(s) {
  if (s.status === 'draft') return null;
  if (s.status === 'changed' && s.was) return Object.assign({}, s, s.was, { status: '' });
  return s;
}
let myCal = load('pt-mycal') === '1',
  calMonth = '',
  calDay = '';
function viewMyShifts() {
  const seg = `<div class="seg" style="max-width:320px;margin:0 0 12px"><button data-mycal="0" aria-pressed="${!myCal}">List</button><button data-mycal="1" aria-pressed="${myCal}">Calendar</button></div>`;
  return seg + (myCal ? viewMyCalendar() : viewMyList());
}
/* A month calendar of your own shifts: each day shows your shift times (and approved time off); tap a day for who you're working with. */
function viewMyCalendar() {
  const vis = (data.shifts || []).map(pubView).filter(Boolean),
    mineAll = vis.filter((s) => s.name === data.me.name),
    today = T();
  if (!calMonth) calMonth = today.slice(0, 7) + '-01';
  const m0 = calMonth,
    y = +m0.slice(0, 4),
    mo = +m0.slice(5, 7),
    days = new Date(y, mo, 0).getDate(),
    lead0 = (new Date(y, mo - 1, 1).getDay() + 6) % 7;
  const lo = today.slice(0, 7) + '-01';
  const minM = plus(lo, -40).slice(0, 7) + '-01',
    maxM = plus(lo, 70).slice(0, 7) + '-01';
  const short = (t) => {
    const [h, m] = t.split(':').map(Number),
      ap = h < 12 ? 'a' : 'p',
      hh = h % 12 || 12;
    return hh + (m ? ':' + pad(m) : '') + ap;
  };
  let cells = '';
  for (let i = 0; i < lead0; i++) cells += '<div class="cal-d pad"></div>';
  for (let d = 1; d <= days; d++) {
    const ds = m0.slice(0, 8) + pad(d),
      sh = mineAll.filter((s) => s.date === ds).sort((a, b) => mins(a.start) - mins(b.start)),
      off = approvedOff(data.me.name, ds);
    cells += `<button class="cal-d ${ds === today ? 'today' : ''} ${ds < today ? 'past' : ''} ${sh.length ? 'has' : ''} ${ds === calDay ? 'sel' : ''}" data-calday="${ds}" aria-label="${esc(dayName(ds) + ', ' + shortDay(ds) + (sh.length ? ': ' + sh.map((s) => t12(s.start) + ' to ' + t12(s.end)).join(', ') : off ? ': time off' : ': no shift'))}">
      <span class="cal-n">${d}</span>${sh.map((s) => `<span class="cal-s">${short(s.start)}<span class="cal-e">–${short(s.end)}</span></span>`).join('')}${off && !sh.length ? '<span class="cal-off">Off</span>' : ''}</button>`;
  }
  const monthHrs = mineAll
    .filter((s) => s.date.slice(0, 7) === m0.slice(0, 7))
    .reduce((n, s) => n + mins(s.end) - mins(s.start), 0);
  const sel = calDay && calDay.slice(0, 7) === m0.slice(0, 7) ? calDay : '';
  const selShifts = sel ? mineAll.filter((s) => s.date === sel) : [];
  const crew = (s) =>
    vis.filter(
      (o) =>
        o !== s && o.name !== s.name && o.date === s.date && mins(o.start) < mins(s.end) && mins(o.end) > mins(s.start)
    );
  const detail = sel
    ? `<div class="card"><div class="row" style="display:block"><b style="font:400 1.05rem/1.2 var(--head);letter-spacing:.06em;text-transform:uppercase">${dayName(sel)}</b> <span class="sub">${shortDay(sel)}</span>
      ${
        selShifts.length
          ? selShifts
              .map((s) => {
                const c = crew(s);
                return `<div class="big2" style="margin-top:6px">${t12(s.start)} – ${t12(s.end)} <span class="sub">${hrs(mins(s.end) - mins(s.start))}${s.position ? ' · ' + esc(s.position) : ''}</span></div>${s.notes ? `<div class="sub">${esc(s.notes)}</div>` : ''}
        <div class="crew">${c.length ? '<span class="sub">Working with</span> ' + c.map((o) => `<span class="pill mute">${esc(first(o.name))} ${t12(o.start)}–${t12(o.end)}</span>`).join(' ') : '<span class="sub">No one else on yet</span>'}</div>`;
              })
              .join('')
          : `<div class="sub" style="margin-top:6px">${approvedOff(data.me.name, sel) ? 'Time off.' : 'No shift.'}</div>`
      }</div></div>`
    : '<p class="sub" style="margin:4px">Tap a day to see who you\'re working with.</p>';
  return `<div class="mywrap"><div class="weeknav"><button class="btn sm" data-calstep="-1" ${m0 <= minM ? 'disabled' : ''} aria-label="Earlier month">‹</button><div><b>${new Date(y, mo - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b><div class="sub">${monthHrs ? hrs(monthHrs) + ' scheduled' : 'Nothing scheduled yet'}</div></div><button class="btn sm" data-calstep="1" ${m0 >= maxM ? 'disabled' : ''} aria-label="Later month">›</button></div>
    <div class="cal"><div class="cal-h">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => `<span>${x}</span>`).join('')}</div><div class="cal-g">${cells}</div></div>
    ${detail}
    <p class="sub" style="margin:8px 4px">Shows your published shifts and approved time off.</p>
    <div class="btns" style="margin-top:14px"><button class="btn" data-more="reminders">Reminders & calendar</button></div></div>`;
}
function viewMyList() {
  const vis = (data.shifts || []).map(pubView).filter(Boolean);
  const mine = vis.filter(
    (s) =>
      s.name === data.me.name &&
      (s.date > T() || (s.date === T() && mins(s.end) > shopMins()))
  );
  const past = vis.filter((s) => s.name === data.me.name && s.date < T() && s.date >= plus(T(), -7));
  const crew = (s) =>
    vis.filter(
      (o) =>
        o !== s && o.name !== s.name && o.date === s.date && mins(o.start) < mins(s.end) && mins(o.end) > mins(s.start)
    );
  const card = (s) => {
    const c = crew(s);
    return `<div class="card shiftcard ${s.date === T() ? 'today' : ''}"><div class="row" style="display:block">
      <div style="display:flex;align-items:baseline;gap:8px"><b style="flex:1;font:400 1.05rem/1.2 var(--head);letter-spacing:.06em;text-transform:uppercase">${dayName(s.date)}</b><span class="sub">${shortDay(s.date)}</span></div>
      <div class="big2">${t12(s.start)} – ${t12(s.end)} <span class="sub">${hrs(mins(s.end) - mins(s.start))}${s.position ? ' · ' + esc(s.position) : ''}</span></div>
      ${s.notes ? `<div class="sub">${esc(s.notes)}</div>` : ''}
      <div class="crew">${c.length ? '<span class="sub">Working with</span> ' + c.map((o) => `<span class="pill mute">${esc(first(o.name))} ${t12(o.start)}–${t12(o.end)}</span>`).join(' ') : '<span class="sub">No one else on yet</span>'}</div>
      ${on('requests') && s.date >= T() && !reqFor(s.id) ? `<div class="btns" style="margin-top:8px"><button class="btn sm" data-more="requests" data-reqpre="${esc(s.id)}">Swap or cover</button></div>` : reqFor(s.id) ? `<div class="sub" style="margin-top:6px">${esc(reqFor(s.id).type)} requested · ${esc(reqFor(s.id).status.toLowerCase())}</div>` : ''}</div></div>`;
  };
  const wk = mine.filter((s) => s.date <= plus(monday(T()), 6)).reduce((n, s) => n + mins(s.end) - mins(s.start), 0);
  return `<div class="mywrap">${mine.length ? `<p class="sub" style="margin:0 4px 10px">${mine.length} upcoming shift${mine.length > 1 ? 's' : ''}${wk ? ' · ' + hrs(wk) + ' left this week' : ''}</p>${mine.map(card).join('')}` : '<div class="card"><div class="empty">No upcoming shifts on the published schedule.</div></div>'}
    ${past.length ? `<details class="more" style="margin:12px 4px"><summary>Last 7 days</summary>${past.map(card).join('')}</details>` : ''}
    <div class="btns" style="margin-top:14px"><button class="btn" data-more="reminders">Reminders & calendar</button></div></div>`;
}
/** Your pending swap or cover for this shift, if there is one. */
const reqFor = (id) => (data.requests || []).find((q) => q.shift === id && q.from === data.me.name && q.status === 'Pending' && (q.type === 'Swap' || q.type === 'Cover'));
let reqPre = ''; // a shift picked with "Swap or cover": the Requests form opens with it filled in
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest && e.target.closest('[data-more], [data-tab]');
    if (b) reqPre = b.dataset.reqpre || ''; // any other way into a screen starts the form fresh
    if (b && b.dataset.more) PG[b.dataset.more] = reqPre && b.dataset.more === 'requests' ? 'new' : ''; // a page opens on its first part
    if (b && (b.dataset.tab === 'schedule' || b.dataset.more === 'sched')) (schedDow = null), (PG.sched = '');
    if (b && b.dataset.more === 'reports') REP.back = b.dataset.repback || ''; // opened from Financial: Back goes there
  },
  true
);
function weekBounds() {
  return [monday(plus(T(), -21)), monday(plus(T(), can('schedView') ? 49 : 7))];
}
/** Schedule's quick links: requests (time off, swaps, covers), your hours and when you can't work – one tap from your shifts. */
function schedLinks() {
  const pendN = (data.requests || []).filter((q) => canDecide(q) || (q.status === 'Pending' && q.type === 'Swap' && q.takenBy === data.me.name)).length;
  const b = (k, n, badge) => `<button class="btn sm" data-more="${k}">${n}${badge ? ` <span class="pill warn" style="margin-left:4px">${badge}</span>` : ''}</button>`;
  return `<div class="btns qlinks" style="margin:0 0 12px">${on('requests') ? b('requests', 'Requests', pendN) : ''}${on('timeclock') ? b('time', mgrCan('time') ? 'Time sheets' : 'My time') : ''}${on('availability') && !deskAvail() ? b('avail', 'Availability') : ''}</div>`;
}
/** Desktop: Availability lives inside the Schedule tab (a third button next to Build schedule / My shifts). */
const deskAvail = () => wide() && on('availability') && on('schedule') && !shop();
function viewSchedule() {
  if (shop()) return viewShopSchedule();
  const DA = deskAvail(),
    av = DA && schedView === 'avail';
  const seg0 =
    can('schedView') || DA
      ? `<div class="seg" style="max-width:${DA ? 560 : 420}px;margin-left:0">${can('schedView') ? `<button data-sview="build" aria-pressed="${schedView !== 'mine' && !av}">${can('schedEdit') ? 'Build schedule' : 'Full schedule'}</button>` : ''}<button data-sview="mine" aria-pressed="${schedView === 'mine' || (!can('schedView') && !av)}">My shifts</button>${DA ? `<button data-sview="avail" aria-pressed="${av}">Availability</button>` : ''}</div>`
      : '';
  const seg = seg0 + schedLinks();
  if (av) return `<h1>Schedule</h1>${seg}${viewAvail(true)}`;
  if (!can('schedView') || schedView === 'mine') {
    document.body.classList.remove('wide');
    return `<h1>${can('schedView') ? 'Schedule' : 'My shifts'}</h1>${seg}${viewMyShifts()}`;
  }
  return viewScheduleBuild(phm() ? mgrSibs('sched') + seg0 : seg);
}
function viewScheduleBuild(seg) {
  const SP = [['day', 'One day'], ['week', 'Whole week']].concat(mgr() ? [['hours', 'Hours']] : []); // the phone's parts
  const [lo, hi] = weekBounds();
  if (!week || week < lo || week > hi) week = monday(T());
  needFrom(week); // paging back past what's loaded fetches that week (shifts appear when it arrives)
  if (wide()) return viewScheduleGrid(seg);
  const days = Array.from({ length: 7 }, (_, i) => plus(week, i));
  const label =
    week === monday(T())
      ? 'This week'
      : week === plus(monday(T()), 7)
        ? 'Next week'
        : week === plus(monday(T()), -7)
          ? 'Last week'
          : 'Week of ' + shortDay(week);
  const nav = `<div class="weeknav"><button class="btn sm" data-week="-7" ${week <= lo ? 'disabled' : ''} aria-label="Previous week">‹</button><div><b>${label}</b><div class="sub">${shortDay(days[0])} – ${shortDay(days[6])}</div></div><button class="btn sm" data-week="7" ${week >= hi ? 'disabled' : ''} aria-label="Next week">›</button></div>`;
  const mineOnly = schedMine && !mgr();
  const PH = phm();
  const dayCard = (d) => {
    const list = shiftsOn(d).filter((s) => !mineOnly || s.name === data.me.name);
    const offs = can('schedView')
      ? (data.requests || []).filter((q) => offOn(q, d) && q.status === 'Approved').map((q) => first(q.from))
      : [];
    return `<h2 ${d === T() ? (PH && pgAt('sched', SP) === 'day' ? 'class="today-h"' : 'id="todayh" class="today-h"') : ''}>${dayName(d)}${d !== T() && d !== plus(T(), 1) ? '' : ' · ' + shortDay(d)}</h2><div class="card">
      ${
        list
          .map((s) => {
            const cf = can('schedView') ? conflicts(s) : [];
            const inner = `<div class="txt ${s.status === 'removed' ? 'gone' : ''}"><b>${esc(s.name)}</b>${levelPill(s.name)} ${statusPill(s)}<div class="sub">${t12(s.start)}–${t12(s.end)} · ${hrs(mins(s.end) - mins(s.start))}${s.position ? ' · ' + esc(s.position) : ''}${s.notes ? ' · ' + esc(s.notes) : ''}</div>${cf.length || posFlag(s) ? `<div style="margin-top:4px">${cf.map(([c, t]) => `<span class="pill ${c}">${esc(t)}</span>`).join(' ')}${posFlag(s) ? ` <span class="pill warn">⚠ ${esc(posFlag(s))}</span>` : ''}</div>` : ''}</div>${mgr() ? '<span class="sub">Edit</span>' : ''}`;
            return can('schedEdit')
              ? rowBtn(`data-editshift="${esc(s.id)}" class="${s.name === data.me.name ? 'mine' : ''}"`, inner)
              : `<div class="row ${s.name === data.me.name ? 'mine' : ''}">${inner}</div>`;
          })
          .join('') || '<div class="empty" style="padding:14px">No shifts.</div>'
      }
      ${offs.length ? `<div class="row"><div class="txt sub">Off: ${offs.map(esc).join(', ')}</div></div>` : ''}
      ${can('schedEdit') ? rowBtn(`data-addshift="${d}"`, '<div class="txt accent"><b>+ Add shift</b></div>') : ''}</div>`;
  };
  const totals = mgr()
    ? (() => {
        const t = {};
        days.forEach((d) =>
          shiftsOn(d)
            .filter(notGone)
            .forEach((s) => {
              t[s.name] = (t[s.name] || 0) + mins(s.end) - mins(s.start);
            })
        );
        const L = labor(shiftItems(weekShifts(week)));
        const names = Object.keys(t).sort();
        return names.length
          ? `<h2>Hours & estimated wages</h2><div class="card">${names.map((n) => `<div class="row"><div class="txt">${esc(n)}${L.ot[n] ? ` <span class="pill warn">OT ${hrs(L.ot[n] * 60)}</span>` : ''}</div><b>${hrs(t[n])}</b><span class="money">${wageOf(n) ? money(L.byPerson[n] || 0) : '<span class="sub">no wage</span>'}</span></div>`).join('')}
      <div class="row"><div class="txt"><b>Total</b></div><b>${hrs(Object.values(t).reduce((a, b) => a + b, 0))}</b><span class="money"><b>${money(L.total)}</b></span></div></div>`
          : '';
      })()
    : '';
  const pend = weekPending(week).length;
  const pubBtn = can('schedEdit')
    ? pend
      ? `<button class="btn sm go" data-publish>Publish week (${pend})</button>`
      : '<span class="pill ok">Published</span>'
    : can('schedView')
      ? pend
        ? `<span class="pill warn">${pend} not published yet</span>`
        : '<span class="pill ok">Published</span>'
      : '';
  const tools = can('schedView')
    ? `<div class="btns" style="margin:10px 0 4px">${pubBtn}${can('schedEdit') ? '<button class="btn sm" data-copyweek>Copy last week here</button><button class="btn sm" data-clearweek>Clear this week</button>' : ''}</div>`
    : '';
  if (PH) {
    const at = pgAt('sched', SP),
      dow = schedDow == null ? (T() >= days[0] && T() <= days[6] ? days.indexOf(T()) : 0) : schedDow,
      strip = `<div class="daystrip">${days
        .map((d, i) => {
          const n = shiftsOn(d).filter(notGone).length;
          return `<button type="button" data-schedday="${i}" aria-pressed="${i === dow}" class="${d === T() ? 'now' : ''}" aria-label="${esc(shortDay(d))}, ${n} shift${n === 1 ? '' : 's'}"><span>${pd(d).toLocaleDateString(undefined, { weekday: 'short' })}</span><b>${pd(d).getDate()}</b><small>${n || '–'}</small></button>`;
        })
        .join('')}</div>`,
      md = (d) => pd(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      edit = can('schedEdit');
    return `<h1>Schedule</h1>${seg || ''}${pgSeg('sched', SP)}${nav.replace(`${shortDay(days[0])} – ${shortDay(days[6])}</div>`, `${md(days[0])} – ${md(days[6])}${pend ? '' : ' · Published'}</div>`)}
    ${mgr() ? '' : `<div class="seg"><button data-mine="0" aria-pressed="${!schedMine}">Everyone</button><button data-mine="1" aria-pressed="${schedMine}">My shifts</button></div>`}
    ${at === 'day' ? strip : ''}
    ${pend ? `<div class="pubrow"><span class="sub">${pend} change${pend > 1 ? 's' : ''} the team can't see yet</span>${edit ? '<button class="btn sm go" data-publish>Publish week</button>' : ''}</div>` : ''}
    ${at === 'day' ? dayCard(days[dow]) : at === 'week' ? days.map(dayCard).join('') : totals || '<div class="card"><div class="empty">No shifts this week yet.</div></div>'}
    ${at === 'hours' ? '' : `<div class="btns" style="margin:14px 0 4px">${edit ? '<button class="btn sm" data-copyweek>Copy last week</button><button class="btn sm" data-clearweek>Clear week</button>' : ''}${on('availability') ? '<button class="btn sm" data-more="avail">Availability</button>' : ''}</div>`}`;
  }
  return `<h1>Schedule</h1>${seg || ''}${nav}${can('schedEdit') && pend ? '<p class="sub" style="margin:0 4px 6px">Drafts and changes stay hidden from the team until you publish.</p>' : ''}${mgr() ? '' : `<div class="seg"><button data-mine="0" aria-pressed="${!schedMine}">Everyone</button><button data-mine="1" aria-pressed="${schedMine}">My shifts</button></div>`}
    ${tools}${days.map(dayCard).join('')}${totals}`;
}

/** Desktop: the whole week as a grid, people down the side. Click a cell to add, click a shift to edit, drag to move (hold Alt/Option to copy). */
function viewScheduleGrid(seg) {
  const [lo, hi] = weekBounds(),
    days = Array.from({ length: 7 }, (_, i) => plus(week, i)),
    M = mgr(),
    E = can('schedEdit');
  const label =
    week === monday(T())
      ? 'This week'
      : week === plus(monday(T()), 7)
        ? 'Next week'
        : week === plus(monday(T()), -7)
          ? 'Last week'
          : 'Week of ' + shortDay(week);
  const inWeek = (data.shifts || []).filter((s) => days.includes(s.date)),
    inWeekLive = inWeek.filter(notGone);
  const everyone = lineup(),
    hasShift = (n) => inWeek.some((s) => s.name === n && notGone(s));
  // Hidden people drop off the grid – unless they still have a shift this week, so nothing goes missing.
  const roster = everyone
    .filter((p) => shown(p) || hasShift(p.name))
    .map((p) => ({ id: p.id, name: p.name, role: p.role, wage: p.wage, hidden: !shown(p) }));
  const hiddenOut = everyone.filter((p) => !shown(p) && !hasShift(p.name));
  inWeek.forEach((s) => {
    if (!roster.some((p) => p.name === s.name)) roster.push({ name: s.name, role: 'Former' });
  });
  const dayMins = (d) => inWeekLive.filter((s) => s.date === d).reduce((n, s) => n + mins(s.end) - mins(s.start), 0);
  const L = M ? labor(shiftItems(inWeekLive)) : null;
  const cell = (p, d) => {
    const list = inWeek.filter((s) => s.name === p.name && s.date === d);
    const off = approvedOff(p.name, d),
      ask = pendingOff(p.name, d),
      un = unavail(p.name, d);
    const note = off
      ? '<div class="cnote warn">Time off</div>'
      : ask
        ? '<div class="cnote">Asked off</div>'
        : un
          ? `<div class="cnote">${un.from ? "Can't " + t12(un.from) + '–' + t12(un.to) : 'Unavailable'}</div>`
          : '';
    const chips = list
      .map((s) => {
        const cf = E ? conflicts(s) : [];
        const tip = cf
          .map((c) => c[1])
          .concat(
            s.status === 'changed' && s.was
              ? [
                  'Team still sees ' +
                    (s.was.name !== s.name ? s.was.name + ' ' : '') +
                    t12(s.was.start) +
                    '–' +
                    t12(s.was.end) +
                    (s.was.date !== s.date ? ' on ' + shortDay(s.was.date) : ''),
                ]
              : []
          )
          .join(' · ');
        const pf = posFlag(s);
        return `<button class="chip ${cf.some((c) => c[0] === 'warn') || pf ? 'bad' : ''} ${s.name === data.me.name ? 'me' : ''} st-${s.status || 'published'}" ${E ? `data-editshift="${esc(s.id)}" ${s.status === 'removed' ? '' : `draggable="true" data-drag="${esc(s.id)}"`}` : 'tabindex="-1"'} title="${esc(pf ? '⚠ ' + pf + (tip ? ' · ' + tip : '') : tip)}">
        ${STATUS[s.status] ? `<i class="tag">${STATUS[s.status][1]}</i>` : ''}<b>${t12s(s.start)}–${t12s(s.end)}</b>${s.position ? `<span>${pf ? '⚠ ' : ''}${esc(s.position)}</span>` : ''}${s.notes ? `<span class="n2">${esc(s.notes)}</span>` : ''}</button>`;
      })
      .join('');
    return `<td class="${d === T() ? 'today' : ''} ${off ? 'off' : un && !un.from ? 'un' : ''}" ${E ? `data-cell="${esc(p.name)}|${d}"` : ''}>${note}${chips}${E ? `<button class="addc" data-addshift="${d}" data-who="${esc(p.name)}" aria-label="Add a shift for ${esc(p.name)} on ${shortDay(d)}">+</button>` : ''}</td>`;
  };
  const rows = roster
    .map((p) => {
      const m = inWeek.filter((s) => s.name === p.name).reduce((n, s) => n + mins(s.end) - mins(s.start), 0);
      const m2 = inWeekLive.filter((s) => s.name === p.name).reduce((n, s) => n + mins(s.end) - mins(s.start), 0);
      const wageIn =
        M && p.id
          ? `<label class="wagef"><span>$</span><input class="wage" inputmode="decimal" data-wage="${esc(p.id)}" value="${p.wage ? Number(p.wage).toFixed(2) : ''}" placeholder="wage" aria-label="${esc(p.name)} hourly wage"><span>/h</span></label>`
          : '';
      const handle =
        M && p.id
          ? `<span class="handle" data-rowdrag title="Drag to reorder" aria-label="Drag to reorder ${esc(p.name)}">⠿</span>`
          : '';
      const hideBtn =
        M && p.id
          ? `<button class="mini" data-onsched="${esc(p.id)}" data-to="${p.hidden ? 1 : 0}" title="${p.hidden ? 'Show on the schedule' : 'Hide from the schedule'}">${p.hidden ? 'Show' : 'Hide'}</button>`
          : '';
      return `<tr class="${p.name === data.me.name ? 'mine-row' : ''} ${p.hidden ? 'hid' : ''}" ${p.id ? `data-rid="${esc(p.id)}"` : ''}><th scope="row"><div class="who">${handle}<div><b>${esc(p.name)}</b>${levelPill(p.name)}<span class="sub">${esc(p.role || '')}${p.hidden ? ' · hidden' : ''}</span></div>${wageIn}${hideBtn}</div></th>${days.map((d) => cell(p, d)).join('')}<td class="tot">${m2 ? hrs(m2) : ''}${M && m2 ? `<div class="money">${p.wage ? money(L.byPerson[p.name] || 0) : '<span class="sub">no wage</span>'}</div>${L.ot[p.name] ? `<span class="pill warn">OT ${hrs(L.ot[p.name] * 60)}</span>` : ''}` : ''}</td></tr>`;
    })
    .join('');
  const total = inWeekLive.reduce((n, s) => n + mins(s.end) - mins(s.start), 0);
  return `${seg || ''}<div class="gridhead"><h1 style="margin:0">Schedule</h1>
      <div class="weeknav" style="margin:0"><button class="btn sm" data-week="-7" ${week <= lo ? 'disabled' : ''} aria-label="Previous week">‹</button><div style="min-width:170px"><b>${label}</b><div class="sub">${shortDay(days[0])} – ${shortDay(days[6])}</div></div><button class="btn sm" data-week="7" ${week >= hi ? 'disabled' : ''} aria-label="Next week">›</button>${week !== monday(T()) ? '<button class="btn sm" data-thisweek>Today</button>' : ''}</div>
      ${M ? `<div class="labor"><span class="sub">Est. wages</span><b>${money(L.total)}</b><span class="sub">${hrs(total)}${data.pay && data.pay.extra ? ' · incl. ' + data.pay.extra + '% extra' : ''}</span></div>` : ''}
      <div class="btns">${E ? '<button class="btn sm" data-copyweek>Copy last week</button><button class="btn sm" data-clearweek>Clear week</button>' : ''}${E ? (weekPending(week).length ? `<button class="btn sm go" data-publish>Publish week (${weekPending(week).length})</button>` : '<span class="pill ok">Published</span>') : weekPending(week).length ? `<span class="pill warn">${weekPending(week).length} not published yet</span>` : '<span class="pill ok">Published</span>'}<button class="btn sm" data-print>Print</button></div></div>
    <div class="gridwrap"><table class="grid"><thead><tr><th class="corner">${E ? '<span class="sub">Click a box to add. Drag to move, Alt-drag to copy.</span>' : ''}</th>${days.map((d) => `<th class="${d === T() ? 'today' : ''}"><b>${DOW[pd(d).getDay()]}</b> ${pd(d).getDate()}<span class="sub">${hrs(dayMins(d))}</span></th>`).join('')}<th class="tot">Hours</th></tr></thead>
      <tbody data-reorder>${rows || `<tr><td colspan="9" class="empty">No one on the team yet.</td></tr>`}</tbody>
      <tfoot><tr><th scope="row">Total${M ? '<span class="sub">Estimated wages</span>' : ''}</th>${days.map((d) => `<td class="tot">${inWeekLive.filter((s) => s.date === d).length} shift${inWeekLive.filter((s) => s.date === d).length === 1 ? '' : 's'}${M ? `<div class="money">${money(L.byDay[d] || 0)}</div>` : ''}</td>`).join('')}<td class="tot"><b>${hrs(total)}</b>${M ? `<div class="money"><b>${money(L.total)}</b></div>` : ''}</td></tr></tfoot></table></div>
    ${M && hiddenOut.length ? `<p class="sub">Hidden from the schedule: ${hiddenOut.map((p) => `${esc(p.name)} <button class="mini" data-onsched="${esc(p.id)}" data-to="1">Show</button>`).join(' · ')}</p>` : ''}
    ${M && L.missing.length ? `<p class="sub warn-t">No wage set for ${L.missing.map((n) => esc(first(n))).join(', ')} – type it next to their name to include them.</p>` : ''}
    <p class="sub">Red outline = a problem (time off, unavailable or double-booked) – hover to see it. ${M && data.reminders && data.reminders.on ? 'People with an email get reminders before their shifts, and an email when a shift in the next 7 days changes.' : ''}</p>`;
}
function publishSheet() {
  const list = weekPending(week),
    c = (k) => list.filter((s) => s.status === k).length,
    people = [...new Set(list.map((s) => s.name).concat(list.filter((s) => s.was).map((s) => s.was.name)))];
  return `<div class="sheet" role="dialog" aria-label="Publish"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">Publish the week</h1><button class="btn sm" data-closesheet>Close</button></div>
    <p class="sub">${shortDay(week)} – ${shortDay(plus(week, 6))}</p>
    <div class="card">${[
      ['draft', 'new shifts'],
      ['changed', 'changed shifts'],
      ['removed', 'shifts to remove'],
    ]
      .filter(([k]) => c(k))
      .map(([k, n]) => `<div class="row"><div class="txt">${n}</div><b>${c(k)}</b></div>`)
      .join('')}
      <div class="row"><div class="txt sub">Affects ${people.map((n) => esc(first(n))).join(', ')}</div></div></div>
    <form class="stack" data-form="publish" style="padding:0"><label class="opt"><input type="checkbox" name="notify"> Notify the team – email and notify the people affected, and post in Schedule & swaps</label><p class="sub" style="margin:0">Leave it off to publish quietly – the team still sees the new schedule in the app.</p>
      <button class="btn go">Publish</button></form></div></div>`;
}
function shiftSheet() {
  const s = sheet,
    d = s.date,
    lu = lineup(),
    team = lu.filter(shown).map((u) => u.name),
    hiddenTeam = lu.filter((u) => !shown(u)).map((u) => u.name);
  const status = (n) => {
    if (approvedOff(n, d)) return ' – time off';
    const u = unavail(n, d);
    if (u) return u.from ? ' – unavailable ' + t12(u.from) + '–' + t12(u.to) : ' – unavailable';
    if (pendingOff(n, d)) return ' – asked for off';
    const b = shiftsOn(d).filter((x) => notGone(x) && x.name === n && x.id !== s.id);
    return b.length ? ' – already ' + b.map((x) => t12(x.start) + '–' + t12(x.end)).join(', ') : '';
  };
  return `<div class="sheet" role="dialog" aria-label="Shift"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">${s.id ? 'Edit shift' : 'New shift'}</h1><button class="btn sm" data-closesheet>Close</button></div>
    <p class="sub">${/^(Today|Tomorrow|Yesterday)$/.test(dayName(d)) ? dayName(d) + ' · ' + shortDay(d) : dayName(d)}</p>
    <form class="stack" data-form="shift" style="padding:0">
      <label class="f">Who<select name="name" required>${s.name ? '' : '<option value="">Pick someone…</option>'}${team.map((n) => `<option value="${esc(n)}" ${n === s.name ? 'selected' : ''}>${esc(n)}${esc(status(n))}</option>`).join('')}${hiddenTeam.length ? `<optgroup label="Hidden from the schedule">${hiddenTeam.map((n) => `<option value="${esc(n)}" ${n === s.name ? 'selected' : ''}>${esc(n)}${esc(status(n))}</option>`).join('')}</optgroup>` : ''}</select></label>
      ${(data.presets || []).length ? `<div class="btns">${data.presets.map((p) => `<button type="button" class="btn sm" data-preset="${p.start}|${p.end}">${esc(p.name)} ${t12(p.start)}–${t12(p.end)}</button>`).join('')}</div>` : ''}
      <div class="two"><label class="f">Start<input name="start" type="time" value="${esc(s.start || '07:00')}"></label><label class="f">End<input name="end" type="time" value="${esc(s.end || '13:00')}"></label></div>
      <label class="f">${data.typesByName ? 'Shift type' : 'Position'}<select name="position">${posOptions(s.name || '', s.position || '')}</select></label>
      <div class="hint poswarn" ${posWhy(s.name, s.position) ? '' : 'hidden'}>${posWhy(s.name, s.position) ? '⚠ ' + esc(posWhy(s.name, s.position)) + '. Pick another type, or add it to their clock-in types in Team › Edit.' : ''}</div>
      <label class="f">Notes<input name="notes" maxlength="200" value="${esc(s.notes || '')}"></label>
      <label class="f">Date<input name="date" type="date" value="${esc(d)}"></label>${roX() && !s.id ? roX().repeat() : ''}
      <div class="est" id="est" aria-live="polite"></div>
      <p class="sub" style="margin:0">${!s.id || s.status === 'draft' ? 'Draft – the team sees it after you publish the week.' : s.status === 'changed' && s.was ? 'Not published – the team still sees ' + esc(s.was.name) + ' ' + t12(s.was.start) + '–' + t12(s.was.end) + ' on ' + shortDay(s.was.date) + '.' : s.status === 'removed' ? 'This shift will be removed when you publish. The team still sees it until then.' : 'Published. Changes stay hidden from the team until you publish again.'}</p>
      <div class="btns">${s.status === 'removed' ? `<button type="button" class="btn go" data-restore="${esc(s.id)}">Keep this shift</button>` : `<button class="btn go">${s.id ? 'Save' : 'Add shift'}</button>${s.id ? `<button type="button" class="btn" data-delshift="${esc(s.id)}">Delete</button>` : '<button class="btn" name="again" value="1">＋ Add &amp; add another</button>'}`}</div></form></div></div>`;
}

/* ----- shift types by role (server 5.49+): a type on a role's clock-in list (Barista, Lead, Manager…) is only for people
   who can clock in as it – their role's list plus any extras in Team › Edit. Positions no role owns (Register…) are open
   to everyone. The server refuses a wrong one; the schedule flags any already there. ----- */
const roleTypes = () => [].concat(...Object.values((data && data.clockSets) || {}));
/** Why this person can't be scheduled as this type, or ''. */
function posWhy(name, pos) {
  const T2 = data && data.typesByName;
  if (!T2 || !pos || !name || !T2[name]) return '';
  const k = String(pos).trim().toLowerCase();
  if (T2[name].some((t) => t.toLowerCase() === k)) return '';
  if (!roleTypes().some((t) => t.toLowerCase() === k)) return '';
  const u = (data.users || data.people || []).find((x) => x.name === name),
    r = u && u.role ? u.role : '';
  return `${first(name)}${r ? ' is ' + (r === 'Staff' ? 'staff' : 'a ' + r) : ''} – can't be ${pos}`;
}
const posFlag = (s) => (s && notGone(s) ? posWhy(s.name, s.position) : '');
/** The shift editor's Position list for this person: every type, with the ones that aren't theirs greyed out. */
function posOptions(name, sel) {
  const all = [];
  (data.positions || []).concat(data.typesByName ? roleTypes() : []).forEach((p) => {
    if (p && !all.some((x) => x.toLowerCase() === p.toLowerCase())) all.push(p);
  });
  if (sel && !all.some((x) => x === sel)) all.push(sel);
  return `<option value=""></option>${all.map((p) => {
    const why = posWhy(name, p);
    return `<option value="${esc(p)}" ${p === sel ? 'selected' : ''} ${why && p !== sel ? 'disabled' : ''}>${esc(p)}${why ? ' – not for ' + esc(first(name)) : ''}</option>`;
  }).join('')}`;
}
/* Picking someone else in the shift editor re-checks the Position list. */
document.addEventListener('change', (e) => {
  const t = e.target;
  if (!t || !t.matches || !t.matches('form[data-form="shift"] select[name="name"], form[data-form="shift"] select[name="position"]')) return;
  const f = t.form,
    ps = f.elements.namedItem('position'),
    n = f.elements.namedItem('name').value;
  if (t.name === 'name') {
    const keep = posWhy(n, ps.value) ? '' : ps.value;
    ps.innerHTML = posOptions(n, keep);
    ps.value = keep;
  }
  const w = f.querySelector('.poswarn');
  if (w) {
    const why = posWhy(n, ps.value);
    w.hidden = !why;
    w.textContent = why ? '⚠ ' + why + '. Pick another type, or add it to their clock-in types in Team › Edit.' : '';
  }
});

/* ----- availability ----- */
/** Desktop Schedule › Availability: everyone's regular "can't work" times by weekday, plus upcoming one-off dates. */
function availGlance(all) {
  const today = T(),
    D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const names = [...new Set(all.map((a) => a.name))].sort((a, b) => (a === data.me.name ? -1 : b === data.me.name ? 1 : a.localeCompare(b)));
  if (!names.length) return '';
  const txt = (a) => (a.from ? t12s(a.from) + '–' + t12s(a.to) : 'All day') + (a.note ? ' · ' + esc(a.note) : '');
  const rows = names
    .map((n) => {
      const mine = all.filter((a) => a.name === n),
        dates = mine.filter((a) => /^\d{4}-/.test(a.day) && a.day >= today).sort((a, b) => (a.day < b.day ? -1 : 1));
      return `<tr class="${n === data.me.name ? 'mine-row' : ''}"><th scope="row"><b>${esc(n)}</b></th>${D.map((d) => {
        const L = mine.filter((a) => a.day === d);
        return `<td class="${L.some((a) => !a.from) ? 'un' : ''}">${L.map((a) => `<div class="cnote">${txt(a)}</div>`).join('')}</td>`;
      }).join('')}<td>${dates.map((a) => `<div class="cnote">${shortDay(a.day)}: ${txt(a)}</div>`).join('') || '<span class="sub">–</span>'}</td></tr>`;
    })
    .join('');
  return `<h2>Team at a glance</h2><p class="sub">Regular times each person can't work, plus upcoming one-off dates.</p>
    <div class="gridwrap"><table class="grid availg"><thead><tr><th class="corner"></th>${D.map((d) => `<th><b>${d}</b></th>`).join('')}<th class="dates">Dates</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function viewAvail(inSched) {
  const all = data.availability || [],
    mineL = all.filter((a) => a.name === data.me.name);
  const row = (a) =>
    `<div class="row"><div class="txt"><b>${/^\d{4}-/.test(a.day) ? dayName(a.day) : 'Every ' + { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }[a.day]}</b><div class="sub">${a.from ? t12(a.from) + '–' + t12(a.to) : 'All day'}${a.note ? ' · ' + esc(a.note) : ''}</div></div>${a.name === data.me.name || mgr() ? (String(a.id).startsWith('tmp') ? '<span class="sub">Saving…</span>' : `<button class="btn sm" data-editavail="${esc(a.id)}">Edit</button><button class="btn sm" data-delavail="${esc(a.id)}">Delete</button>`) : ''}</div>`;
  const others = mgr() ? [...new Set(all.filter((a) => a.name !== data.me.name).map((a) => a.name))].sort() : [];
  return `${inSched ? '<h2 style="margin-top:4px">Availability</h2>' : back() + '<h1>Availability</h1>'}<p class="sub">Times you <b>can't</b> work. Managers see these when building the schedule. For one-off days off, send a time-off request instead.</p>
    <div class="card">${mineL.map(row).join('') || '<div class="empty">You haven\'t added any.</div>'}</div>
    <div class="btns" style="margin:4px 0 14px"><button class="btn go" data-addavail>Add a time you can't work</button></div><!--
    <h2>Add a time you can't work</h2><div class="card"><form class="stack" data-form="avail">
      <label class="f">When<select name="day">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => `<option value="${x}">Every ${{ Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }[x]}</option>`).join('')}<option value="date">One date…</option></select></label>
      <label class="f" data-onlydate hidden>Date<input name="date" type="date" min="${T()}"></label>
      <div class="two"><label class="f">From (blank = all day)<input name="from" type="time"></label><label class="f">To<input name="to" type="time"></label></div>
      <label class="f">Note (optional)<input name="note" maxlength="200" placeholder="e.g. Class"></label><button class="btn go">Add</button></form></div>-->
    ${inSched && can('schedView') ? availGlance(all) : ''}${
      others.length
        ? `<h2>The team</h2>${others
            .map(
              (n) =>
                `<div class="card"><div class="sec">${esc(n)}</div>${all
                  .filter((a) => a.name === n)
                  .map(row)
                  .join('')}</div>`
            )
            .join('')}`
        : ''
    }`;
}

/* ----- time sheet: day, week or pay period; a person's hours and pay, or (managers) everyone's labor ----- */
/** May I fix this person's punches? Managers: anyone. Leads with "Fix punches": not their own and not a manager's (the server checks too). */
function punchFixable(who) {
  if (mgr()) return true;
  if (!can('punches') || who === data.me.name) return false;
  const u = (data.users || []).find((x) => x.name === who),
    L = data.levels && data.levels[who];
  return !(u ? u.role === 'Manager' : L && L.code === 'MG');
}
function viewTime() {
  if (!tsDate) tsDate = T();
  // TV: everyone's time sheets (managers, and Leads with "See time sheets" – hours only, no wages or costs)
  const TV = mgrCan('time'),
    M = mgr();
  const [from, to] = rangeOf(tsMode, tsDate),
    lo = HIST.limit || plus(T(), TV ? -399 : -119),
    hi = plus(T(), TV ? 55 : 13),
    today = T();
  const ready = needFrom(from),
    wait = ready ? '' : '<div class="hint">Loading earlier weeks…</div>';
  const span = from === to ? '' : shortDay(from) + ' – ' + shortDay(to);
  const title =
    tsMode === 'day'
      ? dayName(from)
      : tsMode === 'week'
        ? from === monday(today)
          ? 'This week'
          : from === monday(plus(today, -7))
            ? 'Last week'
            : from === monday(plus(today, 7))
              ? 'Next week'
              : 'Week of ' + shortDay(from)
        : today >= from && today <= to
          ? 'This pay period'
          : to < today
            ? 'Past pay period'
            : 'Next pay period';
  const nav = `<div class="seg">${[
    ['day', 'Day'],
    ['week', 'Week'],
    ['period', 'Pay period'],
  ]
    .map(([k, n]) => `<button data-tsmode="${k}" aria-pressed="${tsMode === k}">${n}</button>`)
    .join('')}</div>
    <div class="weeknav"><button class="btn sm" data-tsstep="-1" ${from <= lo ? 'disabled' : ''} aria-label="Earlier">‹</button><div><b>${title}</b><div class="sub">${tsMode === 'day' ? (dayName(from) === shortDay(from) ? '' : shortDay(from)) : span}${(tsMode === 'day' ? from : to) !== today && !(today >= from && today <= to) ? ` · <button class="linkbtn" data-tsjump>Back to today</button>` : ''}</div></div><button class="btn sm" data-tsstep="1" ${to >= hi ? 'disabled' : ''} aria-label="Later">›</button></div>`;
  const line = (l, canEdit) => {
    const p = l.punch,
      s = l.shift,
      run = p && !p.out && Date.now() - new Date(p.in) <= 16 * 36e5;
    const flags = [
      l.noShow ? ['warn', 'No-show'] : null,
      l.lateBy > (data.lateAfter || 5) ? ['warn', 'Late ' + l.lateBy + ' min'] : null,
      OVER() && l.overBy > OVER() ? ['warn', 'Over by ' + overTxt(l.overBy)] : null,
      autoOut(p) ? ['warn', 'Auto clocked out'] : null,
      l.unscheduled ? ['mute', 'Not scheduled'] : null,
      run ? ['ok', 'On the clock'] : null,
      p && !p.out && !run ? ['warn', 'No clock-out'] : null,
      p && p.inPlace && /^away/.test(p.inPlace) ? ['mute', 'Clocked in ' + p.inPlace] : null,
      p && p.edited ? ['mute', 'Edited by ' + first(p.edited)] : null,
      p && (p.as || p.type) ? ['mute', p.as || p.type] : null,
    ].filter(Boolean);
    const inner = `<div class="txt"><b>${shortDay(l.date)}</b><div class="sub">${s ? 'Scheduled ' + t12(s.start) + '–' + t12(s.end) : ''}${s && p ? ' · ' : ''}${p ? 'Worked ' + timeOf(p.in) + '–' + (p.out ? timeOf(p.out) : run ? 'now' : '…') + (p.out || run ? ' (' + hrs(((p.out ? new Date(p.out) : new Date()) - new Date(p.in)) / 6e4) + ')' : '') : ''}${p && p.note ? ' · ' + esc(p.note) : ''}</div>${flags.length ? `<div style="margin-top:4px">${flags.map(([c, t]) => `<span class="pill ${c}">${esc(t)}</span>`).join(' ')}</div>` : ''}</div>`;
    return canEdit
      ? rowBtn(
          `data-editpunch="${p ? esc(p.id) : ''}" data-pdate="${l.date}" data-pname="${esc(tsPerson)}" data-pstart="${s ? s.start : ''}" data-pend="${s ? s.end : ''}"`,
          inner + '<span class="sub">Fix</span>'
        )
      : `<div class="row">${inner}</div>`;
  };
  const shiftsIn = (name) => (data.shifts || []).filter((s) => notGone(s) && (!name || s.name === name));

  if (!TV || tsPerson) {
    // one person: hours and estimated pay (what they take home before taxes, no employer extras)
    const who = TV ? tsPerson : data.me.name,
      r = rangeReport(from, to, who)[0] || { sched: 0, worked: 0, lines: [] },
      w = M || who === data.me.name ? wageOf(who) : 0, // a Lead looking at someone else's time sees hours, never pay
      fix = punchFixable(who);
    const PW = costIn(punchItems(punchesNow(who)), from, to, { noExtra: true }),
      PS = costIn(shiftItems(shiftsIn(who)), from, to, { noExtra: true });
    const future = from > today,
      tp = w && !future ? tipsIn(who, from, to) : null,
      ot = PW.ot[who];
    return `${back(TV ? 'time' : '')}<h1>${TV ? esc(who) : 'My time'}</h1>${nav}${wait}
      <div class="card laborcard"><div class="row lc-top">
        <div class="lc-stat"><b>${future ? '–' : hrs(r.worked)}</b><span class="sub">worked</span></div>
        ${w && !tp ? `<div class="lc-stat"><b>${future ? '–' : money(PW.total, true)}</b><span class="sub">est. pay</span></div>` : ''}
        <div class="lc-stat"><b>${hrs(r.sched)}</b><span class="sub">scheduled${w ? ' · ' + money(PS.total) : ''}</span></div></div>
        ${tp ? tipRow(PW.total, tp) : ''}
        ${r.running ? '<div class="row"><div class="txt sub">On the clock now – this keeps counting until you clock out.</div><span class="pill ok">Live</span></div>' : ''}
        <div class="row"><div class="txt sub">${w ? `At ${money(w, true)}/h${ot ? ' · includes ' + hrs(ot * 60) + ' overtime at ' + ((data.pay || data.myPay || {}).otRate || 1.5) + '×' : ''}. Before taxes – an estimate, may have errors.` : M ? `No wage set for ${esc(first(who))} – add it in Team to see pay.` : who !== data.me.name ? 'Hours only – pay stays with managers.' : "Your wage isn't in the app yet, so pay can't be estimated. Ask a manager to add it."}</div></div>${tipNote(tp)}</div>
      <div class="card">${r.lines.map((l) => line(l, fix && l.date <= today)).join('') || `<div class="empty">Nothing ${tsMode === 'day' ? 'this day' : 'in this ' + (tsMode === 'week' ? 'week' : 'pay period')}.</div>`}</div>
      ${fix ? `<button class="btn" data-editpunch="" data-pdate="${from <= today && to >= today ? today : from}" data-pname="${esc(who)}">+ Add a missed punch</button>` : '<p class="sub">Something wrong? Tell a manager – they can fix punches.</p>'}`;
  }

  // Managers: everyone's labor for the day / week / pay period – worked so far (live today) vs. scheduled
  const rep = rangeReport(from, to),
    LW = costIn(punchItems(punchesNow()), from, to),
    LS = costIn(shiftItems(shiftsIn()), from, to);
  const tot = { s: LS.hours * 60, w: rep.reduce((a, r) => a + r.worked, 0) },
    future = from > today,
    k = 1 + (Number((data.pay || {}).extra) || 0) / 100;
  const TP0 = phm(), // a phone's rows say it shorter, so each stays on one line
    days = [];
  for (let d = from; d <= to; d = plus(d, 1)) days.push(d);
  const byDay =
    tsMode === 'day'
      ? ''
      : `<h2>By day</h2><div class="card">${days
          .map((d) => {
            const past = d <= today,
              wh = (LW.hoursByDay[d] || 0) * 60,
              sh = (LS.hoursByDay[d] || 0) * 60;
            return rowBtn(
              `data-tsday="${d}" class="${d === today ? 'mine' : ''}"`,
              `<div class="txt"><b>${d === today ? 'Today' : shortDay(d)}</b><div class="sub">${past ? hrs(wh) + (TP0 ? ' of ' : ' worked of ') + hrs(sh) + (TP0 ? '' : ' scheduled') : hrs(sh) + ' scheduled'}</div></div>${M ? `<span class="money">${past ? money(LW.byDay[d] || 0) : '<span class="sub">' + money(LS.byDay[d] || 0) + ' sched.</span>'}</span>` : ''}<span>›</span>`
            );
          })
          .join('')}</div>`;
  const ppl = rep.filter((r) => LS.hoursByPerson[r.name] || r.worked || r.lines.length);
  const TP = phm() && byDay ? [['days', 'By day'], ['people', 'By person']] : null,
    tAt = TP && pgAt('time', TP);
  return `${back()}<h1>Time sheets</h1>${nav}${wait}
    <div class="card laborcard"><div class="row lc-top">
      <div class="lc-stat"><b>${future ? '–' : hrs(tot.w)}</b><span class="sub">worked</span></div>
      ${M ? `<div class="lc-stat"><b>${future ? '–' : money(LW.total)}</b><span class="sub">labor cost</span></div>` : ''}
      <div class="lc-stat"><b>${hrs(tot.s)}</b><span class="sub">scheduled${M ? ' · ' + money(LS.total) : ''}</span></div></div>
      ${rep.some((r) => r.running) && from <= today && to >= today ? `<div class="row"><div class="txt sub">${rep.filter((r) => r.running).length} on the clock now – worked hours and cost keep counting.</div><span class="pill ok">Live</span></div>` : ''}
      ${!future && M ? `<div class="row"><div class="txt sub">${to < today && LS.total ? money(Math.abs(LW.total - LS.total)) + (LW.total >= LS.total ? ' over' : ' under') + ' the schedule. ' : ''}Hours × wage${k > 1 ? ' + ' + Math.round((k - 1) * 100) + '%' : ''}, overtime included. Estimate.${LW.missing.length || LS.missing.length ? ' No wage set for ' + [...new Set(LW.missing.concat(LS.missing))].map(first).map(esc).join(', ') + '.' : ''}</div></div>` : ''}</div>
    ${TP ? pgSeg('time', TP) : ''}${tAt === 'people' ? '' : TP ? byDay.replace('<h2>By day</h2>', '') : byDay}
    ${tAt === 'days' ? '' : `${TP ? '' : '<h2>People</h2>'}<div class="card">${
      ppl
        .map((r) =>
          rowBtn(
            `data-tsperson="${esc(r.name)}"`,
            `<div class="txt"><b>${esc(r.name)}${r.running ? ' <span class="pill ok">On</span>' : ''}</b><div class="sub">${future ? hrs((LS.hoursByPerson[r.name] || 0) * 60) + ' scheduled' : hrs(r.worked) + ' worked of ' + hrs((LS.hoursByPerson[r.name] || 0) * 60) + ' scheduled'}${M && wageOf(r.name) ? ` · ${future ? money(LS.byPerson[r.name] || 0) + ' sched.' : money(LW.byPerson[r.name] || 0) + ' of ' + money(LS.byPerson[r.name] || 0)}${LW.ot[r.name] ? ' · ' + hrs(LW.ot[r.name] * 60) + ' OT' : ''}` : M ? ' · no wage set' : ''}</div>
      ${
        r.lates || r.noShow || r.missingOut || r.unscheduled || r.overs || r.autos
          ? `<div style="margin-top:4px">${[
              r.lates ? ['warn', r.lates + ' late'] : null,
              r.noShow ? ['warn', r.noShow + ' no-show'] : null,
              r.overs ? ['warn', r.overs + ' over shift'] : null,
              r.autos ? ['warn', r.autos + ' auto clock-out'] : null,
              r.missingOut ? ['warn', r.missingOut + ' no clock-out'] : null,
              r.unscheduled ? ['mute', r.unscheduled + ' unscheduled'] : null,
            ]
              .filter(Boolean)
              .map(([c, t]) => `<span class="pill ${c}">${t}</span>`)
              .join(' ')}</div>`
          : ''
      }</div><span>›</span>`
          )
        )
        .join('') || '<div class="empty">No shifts or punches.</div>'
    }</div>`}
    <p class="sub">Late means clocking in more than ${data.lateAfter || 5} minutes after the shift start.${OVER() ? ' Over shift means working more than ' + OVER() + ' minutes past the scheduled shift.' : ''} Anyone still clocked in at night is clocked out automatically and flagged. Approved time off never counts as a no-show.</p>`;
}
function punchSheet() {
  const s = sheet,
    p = s.id ? (data.punches || []).find((x) => x.id === s.id) : null;
  return `<div class="sheet" role="dialog"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">${p ? 'Fix punch' : 'Add punch'}</h1><button class="btn sm" data-closesheet>Close</button></div>
    <form class="stack" data-form="punch" style="padding:0">
      <label class="f">Who<select name="name">${(mgr() && data.users ? data.users.map((u) => u.name) : [s.name]).map((n) => `<option ${n === s.name ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label class="f">Date<input name="date" type="date" value="${esc(p ? p.date : s.date)}"></label>
      <div class="two"><label class="f">In<input name="in" type="time" value="${esc(p && p.in ? hmOf(p.in) : s.start || '')}"></label><label class="f">Out<input name="out" type="time" value="${esc(p && p.out ? hmOf(p.out) : s.end || '')}"></label></div>
      ${p && p.as ? `<p class="sub" style="margin:0">Clocked in as <b>${esc(p.as)}</b>.</p>` : ''}
      ${(data.shiftTypes || []).length ? `<label class="f">Shift type (for payroll)<select name="type">${data.shiftTypes.map((t, i) => `<option value="${esc(t)}" ${(p && p.type ? p.type === t : i === 0) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>` : ''}
      <label class="f">Note<input name="note" maxlength="200" value="${esc(p ? p.note : '')}" placeholder="e.g. Forgot to clock out"></label>
      <div class="btns"><button class="btn go">Save</button>${p ? `<button type="button" class="btn" data-delpunch="${esc(p.id)}">Delete</button>` : '<button class="btn" name="again" value="1">＋ Save &amp; add another</button>'}</div></form></div></div>`;
}

/* ----- chat ----- */
const AV = ['#1E5662', '#2B7A8A', '#9A6514', '#5E6666'];
const initials = (n) => {
  const w = String(n || '?')
    .trim()
    .split(/\s+/);
  return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
};
const avColor = (k) => {
  let h = 0;
  for (const ch of String(k)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AV[h % AV.length];
};
/* "Last active": the server knows when each person last used the app (to within a minute or so). Under 5 minutes counts as active now. */
const otherId = (c) =>
  c && c.kind === 'dm'
    ? String(c.id)
        .split('-')
        .slice(1)
        .find((x) => x !== data.meId)
    : c && !c.kind
      ? c.id
      : '';
const activeMs = (id) =>
  liveOnline.has(id) && data.active && id in data.active ? Date.now() : Number((data.active || {})[id] || 0);
const isActive = (id) => !!id && id !== data.meId && Date.now() - activeMs(id) < 5 * 60000;
function activeLabel(id) {
  const ms = activeMs(id);
  if (!ms || id === data.meId) return '';
  const m = Math.floor((Date.now() - ms) / 60000);
  if (m < 5) return 'Active now';
  if (m < 60) return `Active ${m} min ago`;
  if (m < 24 * 60 && ymdOf(new Date(ms)) === T()) return `Active ${Math.floor(m / 60)} h ago`;
  if (ymdOf(new Date(ms)) === plus(T(), -1)) return 'Active yesterday';
  if (m < 7 * 1440) return 'Active ' + new Date(ms).toLocaleDateString([], { weekday: 'long' });
  return m < 60 * 1440 ? 'Active ' + new Date(ms).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '';
}
function avatar(c, size) {
  const st = `style="--av:${avColor(c.id || c.name)}${size ? ';--sz:' + size + 'px' : ''}"`;
  if (isActive(otherId(c))) return avatar0(c, size).replace('class="av', 'class="av on');
  return avatar0(c, size, st);
}
function avatar0(c, size, st) {
  st = st || `style="--av:${avColor(c.id || c.name)}${size ? ';--sz:' + size + 'px' : ''}"`;
  if (c.kind === 'channel') return `<span class="av ch" ${st} aria-hidden="true">#</span>`;
  if (c.kind === 'group')
    return `<span class="av grp" ${st} aria-hidden="true"><svg viewBox="0 0 24 24" width="55%" height="55%" fill="currentColor"><circle cx="9" cy="8" r="3.2"/><circle cx="16.5" cy="9" r="2.6"/><path d="M2.5 19c.4-3.6 3.1-5.6 6.5-5.6s6.1 2 6.5 5.6z"/><path d="M15.2 13.6c2.9-.3 5.6 1.3 6.3 5.4h-4.4c-.2-2.2-.9-4-1.9-5.4z"/></svg></span>`;
  return `<span class="av" ${st} aria-hidden="true">${esc(initials(c.name))}</span>`;
}
const shortWhen = (iso) => {
  if (!iso) return '';
  const d = new Date(iso),
    day = ymdOf(d),
    diff = (Date.now() - d) / 864e5;
  return day === T()
    ? timeOf(iso)
    : day === plus(T(), -1)
      ? 'Yesterday'
      : diff < 6
        ? d.toLocaleDateString([], { weekday: 'short' })
        : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
};
const v3 = () => Number(data && data.version) >= 3;
const SVG_READ =
  '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 12.5l4.5 4.5L15 8"/><path d="M11 16l1 1 9.5-9.5"/></svg>';
// Status marks bring their own style (an old cached page may not have it)
(function () {
  if (document.getElementById('mstat-css')) return;
  const st = document.createElement('style');
  st.id = 'mstat-css';
  st.textContent =
    '.mstat{align-self:flex-end;display:flex;align-items:center;gap:3px;font-size:.68rem;line-height:1;color:var(--muted);margin:-1px 6px 8px;opacity:.85;font-style:italic;letter-spacing:.01em}.mstat svg{flex:none}.mstat.st-seen{color:var(--accent);opacity:1}.mstat.st-sending{opacity:.6}.mstat .lnk{font-size:inherit;font-style:normal}';
  document.head.appendChild(st);
})();
const STAT_IC = {
  // small status marks under your newest message
  sending:
    '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.8V8l2.2 1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  sent: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  delivered:
    '<svg viewBox="0 0 20 16" width="17" height="14" aria-hidden="true"><path d="M1.8 8.5l3 3 6-7M8.3 10.6l.9.9 6-7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
STAT_IC.seen = STAT_IC.delivered;
const SVG_REPLY =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
const escRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** How to @mention someone: first name, or full name when two people share it. */
function mentionLabel(p) {
  const f = first(p.name).toLowerCase();
  return (data.people || []).filter((x) => first(x.name).toLowerCase() === f).length > 1 ? p.name : first(p.name);
}
function audience(c) {
  const ppl = (data.people || []).filter((p) => p.id !== data.meId);
  if (!c || c.kind === 'dm') return [];
  if (c.kind === 'group') return ppl.filter((p) => (c.memberIds || []).indexOf(p.id) >= 0);
  return ppl.filter((p) =>
    c.who === 'Managers' ? p.role === 'Manager' : /lead/i.test(c.who) ? p.role !== 'Staff' : true
  );
}
let mentRe = null,
  mentKey = '';
// Web addresses in messages and announcements become tappable links (only http/https or www.; text is escaped first)
const URL_RE = /((?:https?:\/\/|www\.)[^\s<]+)/i;
function linkParts(h) {
  const out = [];
  h.split(new RegExp(URL_RE.source, 'gi')).forEach((x, i) => {
    if (!(i % 2)) {
      if (x) out.push({ t: x });
      return;
    }
    const tail = (x.match(/(?:[.,!?;:)\]}]|&#39;|&quot;)+$/) || [''])[0],
      u = tail ? x.slice(0, -tail.length) : x;
    if (!/\w\.\w|\/\/\w/.test(u)) {
      out.push({ t: x });
      return;
    }
    out.push({ u });
    if (tail) out.push({ t: tail });
  });
  return out;
}
const linkTag = (u) =>
  `<a class="mlink" href="${/^www\./i.test(u) ? 'https://' + u : u}" target="_blank" rel="noopener noreferrer">${u}</a>`;
const linkify = (h) =>
  linkParts(h)
    .map((p) => (p.u ? linkTag(p.u) : p.t))
    .join('');
function fmtMsg(text) {
  const h = esc(text);
  if (!URL_RE.test(h)) return fmtMent(h);
  return linkParts(h)
    .map((p) => (p.u ? linkTag(p.u) : fmtMent(p.t)))
    .join('');
}
function fmtMent(h) {
  if (h.indexOf('@') < 0) return h;
  const key = (data.people || []).map((p) => p.id + p.name).join('|');
  if (key !== mentKey) {
    mentKey = key;
    const labels = [];
    (data.people || []).forEach((p) => {
      labels.push({ l: p.name, id: p.id });
      if (mentionLabel(p) === p.name) return;
      labels.push({ l: first(p.name), id: p.id });
    });
    labels.sort((a, b) => b.l.length - a.l.length);
    mentRe = labels.length
      ? { re: new RegExp('@(' + labels.map((x) => escRe(esc(x.l))).join('|') + ')(?![\\w])', 'gi'), labels }
      : null;
  }
  h = h.replace(/(^|[^\w@])@team(?![\w])/gi, (m, pre) => pre + '<span class="ment me">@team</span>'); // @team tags everyone in the chat
  if (!mentRe) return h;
  return h.replace(mentRe.re, (m, n) => {
    const hit = mentRe.labels.find((x) => esc(x.l).toLowerCase() === n.toLowerCase());
    return `<span class="ment ${hit && hit.id === data.meId ? 'me' : ''}">${m}</span>`;
  });
}
const SVG_EDIT =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
function viewChat() {
  if (chat.open) return viewConversation();
  // Pinned conversations sit in a compact strip at the top (in the order they were pinned).
  // Everything else: unread first, then newest message first.
  const pins = myPins(),
    all = data.channels || [];
  const pinned = pins.map((id) => all.find((c) => c.id === id)).filter(Boolean);
  const ch = all
    .filter((c) => pins.indexOf(c.id) < 0)
    .sort(
      (a, b) =>
        (Number(b.unread) > 0) - (Number(a.unread) > 0) ||
        String((b.last || {}).at || '').localeCompare(String((a.last || {}).at || '')) ||
        (a.kind === 'channel' ? -1 : 1)
    );
  const chip = (c) =>
    `<button class="pinc ${c.unread ? 'unread' : ''}" data-openchat="${esc(c.id)}" aria-label="${esc(c.name)}${c.unread ? ', ' + c.unread + ' unread' : ''}">${avatar(c, 52)}${c.unread ? `<span class="cn">${c.unread > 99 ? '99+' : c.unread}</span>` : ''}<span class="pname">${esc(c.kind === 'dm' ? first(c.name) : c.name)}</span></button>`;
  const row = (c) => {
    const l = c.last,
      mine = l && first(l.from) === first(data.me.name) && l.from === data.me.name;
    let pre = !l
      ? c.kind === 'group'
        ? esc(c.members.join(', '))
        : 'No messages yet'
      : (mine ? 'You: ' : c.kind === 'dm' ? '' : esc(first(l.from)) + ': ') + esc(l.text);
    const dr = drafts()[c.id];
    if (dr) pre = `<span class="cdraft">Draft:</span> ${esc(dr)}`;
    return `<button class="crow ${c.unread ? 'unread' : ''}" data-openchat="${esc(c.id)}">${avatar(c)}<span class="cbody"><span class="ctop"><b>${esc(c.name)}</b><span class="cwhen">${l ? shortWhen(l.at) : ''}</span></span><span class="cbot"><span class="cpre">${pre}</span>${c.unread ? `<span class="cn">${c.unread > 99 ? '99+' : c.unread}</span>` : ''}</span></span></button>`;
  };
  const q = chat.q || '',
    searching = v3() && q.trim().length >= 2;
  const hl = (t) => {
    const h = esc(t),
      i = h.toLowerCase().indexOf(esc(q.trim()).toLowerCase());
    return i < 0
      ? h
      : h.slice(0, i) + '<mark>' + h.slice(i, i + esc(q.trim()).length) + '</mark>' + h.slice(i + esc(q.trim()).length);
  };
  const res = (r) =>
    `<button class="crow" data-openfind="${esc(r.channel)}|${esc(r.id)}">${avatar({ id: r.channel, name: r.name, kind: r.kind })}<span class="cbody"><span class="ctop"><b>${esc(r.kind === 'dm' ? r.name : r.name)}</b><span class="cwhen">${shortWhen(r.at)}</span></span><span class="cpre wrap"><span class="sub">${esc(first(r.from))}:</span> ${hl(r.text)}</span></span></button>`;
  const body = searching
    ? chat.results
      ? chat.results.map(res).join('') || '<div class="empty">No messages match.</div>'
      : '<div class="empty">Searching…</div>'
    : (pinned.length ? `<div class="pins" aria-label="Pinned conversations">${pinned.map(chip).join('')}</div>` : '') +
      (ch.map(row).join('') ||
        (pinned.length ? '' : '<div class="empty">No conversations yet. Tap the pencil to start one.</div>'));
  const unreadN = all.reduce((n, c) => n + (Number(c.unread) || 0), 0);
  return `<div class="chathead"><h1>Messages</h1>${unreadN && LIVE ? '<button class="btn sm" data-readall style="margin-left:auto;margin-right:8px">Mark all read</button>' : ''}${shop() ? '' : `<button class="iconbtn" data-newdm aria-label="New message">${SVG_EDIT}</button>`}</div>
    ${v3() ? `<div class="csearch"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" data-csearch placeholder="Search messages" value="${esc(q)}" aria-label="Search messages" autocomplete="off">${q ? '<button class="cx" data-clearsearch aria-label="Clear search">×</button>' : ''}</div>` : ''}
    <div class="clist">${body}</div>`;
}
const myPins = () => (data && data.me && Array.isArray(data.me.pins) ? data.me.pins : []);
function convName() {
  const c = (data.channels || []).find((x) => x.id === chat.open);
  if (c) return c.name;
  const other = chat.open
      .split('-')
      .slice(1)
      .find((x) => x !== data.meId),
    p = (data.people || []).find((x) => x.id === other);
  return p ? p.name : chat.dmName || 'Message';
}
function convSub(c) {
  if (!c) return '';
  if (c.kind === 'channel') return c.who === 'Everyone' ? '' : c.who;
  if (c.kind === 'group') {
    const on = (c.memberIds || [])
      .filter(isActive)
      .map((id) => first(((data.people || []).find((p) => p.id === id) || {}).name));
    return c.members.map(first).join(', ') + (on.length ? ' · ' + on.join(', ') + ' active now' : '');
  }
  return activeLabel(otherId(c));
}
function viewConversation() {
  const msgs = chat.msgs || [],
    c = curChat() || { id: chat.open, name: convName(), kind: 'dm' },
    multi = c.kind !== 'dm';
  const gap = (a, b) => Math.abs(new Date(b.at) - new Date(a.at)) / 6e4;
  const body = msgs
    .map((m, i) => {
      const prev = msgs[i - 1],
        next = msgs[i + 1],
        mine = m.id === 'tmp' || m.fromId === (chat.me || data.meId);
      const sep = !prev || ymdOf(new Date(m.at)) !== ymdOf(new Date(prev.at)) || gap(prev, m) > 60;
      const firstR = sep || prev.fromId !== m.fromId || gap(prev, m) > 5;
      const nextSep = next && (ymdOf(new Date(next.at)) !== ymdOf(new Date(m.at)) || gap(m, next) > 60);
      const lastR = !next || nextSep || next.fromId !== m.fromId || gap(m, next) > 5;
      const pic = m.file
        ? fileTag(m)
        : m.photo
          ? picTag(m)
          : m.expired
            ? '<div class="msg exp"><i>Photo expired</i></div>'
            : '';
      const real = m.id !== 'tmp',
        acks = m.acks || [];
      const meta =
        chat.meta === m.id && !chat.sel
          ? `<div class="meta ${mine ? 'me' : ''}">${timeOf(m.at)}${v3() && real ? ` · <button class="lnk" data-reply="${esc(m.id)}">Reply</button>` : ''}${m.text ? ` · <button class="lnk" data-copymsg="${esc(m.id)}">Copy</button>` : ''}${chat.canEdit && mine && real && liveFeat('edit') && (m.text || m.photo) ? ` · <button class="lnk" data-editmsg="${esc(m.id)}">Edit</button>` : ''}${v3() && real && !mine ? ` · <button class="lnk" data-mack="${esc(m.id)}">${m.ackMine ? 'Remove 👍' : '👍'}</button>` : ''}${mgr() && real ? ` · <button class="lnk" data-delmsg="${esc(m.id)}">Delete</button> · <button class="lnk" data-selmsg="${esc(m.id)}">Select</button>` : ''}</div>`
          : '';
      const quote = m.reply
        ? `<button type="button" class="quote" data-jump="${esc(m.reply.id)}"><b>${esc(m.reply.from ? (m.reply.from === data.me.name ? 'You' : first(m.reply.from)) : '')}</b><span>${m.reply.photo && !m.reply.text ? '📷 Photo' : esc(m.reply.text)}</span></button>`
        : '';
      const ackPill = acks.length
        ? `<div class="ackrow ${mine ? 'me' : ''}"><button class="ackp ${m.ackMine ? 'mine' : ''}" data-acks="${esc(m.id)}" aria-label="👍 from ${esc(acks.join(', '))}"><i class="thumb">👍</i>${acks.length > 1 ? `<span>${acks.length}</span>` : ''}</button></div>`
        : '';
      // Under your newest message: Sending… → Sent → Delivered → Seen
      const isLastMine = mine && i === msgs.length - 1 && v3();
      const after = (x) => x.at && new Date(x.at) >= new Date(m.at);
      const seenAll = isLastMine && real ? (chat.seen || []).filter(after) : [],
        seenBy = seenAll.map((x) => first(x.name));
      const kind = !isLastMine
        ? ''
        : !real
          ? 'sending'
          : seenBy.length
            ? 'seen'
            : (chat.dlv || []).some(after)
              ? 'delivered'
              : 'sent';
      const label =
        kind === 'seen'
          ? !multi
            ? 'Seen ' + timeOf(seenAll[0].at)
            : 'Seen by ' +
              esc(seenBy.slice(0, 3).join(', ')) +
              (seenBy.length > 3 ? ` <button class="lnk" data-cseen>+${seenBy.length - 3}</button>` : '')
          : { sending: 'Sending', sent: 'Sent', delivered: 'Delivered' }[kind];
      const seen = kind ? `<div class="mstat st-${kind}">${STAT_IC[kind]}<span>${label}</span></div>` : '';
      return (
        (sep ? `<div class="daysep"><b>${dayName(ymdOf(new Date(m.at)))}</b> ${timeOf(m.at)}</div>` : '') +
        (multi && !mine && firstR ? `<div class="from">${esc(first(m.from))}</div>` : '') +
        `<div class="mrow ${mine ? 'me' : ''} ${lastR ? 'last' : ''} ${chat.sel && chat.sel.indexOf(m.id) >= 0 ? 'sel' : ''}" ${chat.sel && real ? `data-selrow="${esc(m.id)}"` : ''}>${chat.sel ? `<span class="mchk" aria-hidden="true">${chat.sel.indexOf(m.id) >= 0 ? '✓' : ''}</span>` : ''}` +
        `<div class="bub ${mine ? 'me' : ''} ${firstR || m.reply ? 'first' : ''} ${lastR || acks.length ? 'last' : ''} ${m.photo && !m.reply ? 'photo' : ''} ${!real ? 'tmp' : ''} ${chat.flash === m.id ? 'flash' : ''}" data-bub="${esc(m.id)}" data-mine="${mine ? 1 : 0}">${quote}${pic}${m.text ? `<div class="msg">${fmtMsg(m.text)}${m.edited ? '<span class="edt">edited</span>' : ''}</div>` : ''}</div><span class="swipeic" aria-hidden="true">${SVG_REPLY}</span></div>` +
        ackPill +
        meta +
        seen
      );
    })
    .join('');
  return `<div class="convo ${chat.sel ? 'selecting' : ''}"><div class="chatbar"><button class="iconbtn back" data-closechat aria-label="Back"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <div class="who">${avatar(c, 32)}<div class="wtxt"><b>${esc(convName())}</b>${convSub(c) ? `<span>${esc(convSub(c))}</span>` : ''}</div></div>
      ${chat.open ? `<button class="iconbtn pinbtn ${myPins().indexOf(chat.open) >= 0 ? 'on' : ''}" data-pinchat="${esc(chat.open)}" aria-pressed="${myPins().indexOf(chat.open) >= 0}" aria-label="${myPins().indexOf(chat.open) >= 0 ? 'Unpin chat' : 'Pin chat to the top'}" title="${myPins().indexOf(chat.open) >= 0 ? 'Unpin' : 'Pin to the top'}">📌</button>` : ''}
      ${canEditChat() ? '<button class="lnk edit" data-editchat>Edit</button>' : '<span class="edit"></span>'}</div>
    <div class="msgs" id="msgs">${body || (chat.schedList || []).length ? body : `<div class="hello">${avatar(c, 64)}<b>${esc(convName())}</b><span>No messages yet. Say hello.</span></div>`}${schedBlock()}</div>
    <div class="mentbox" id="ment" hidden></div>
    ${chat.reply ? `<div class="replybar"><span class="ri">${SVG_REPLY}</span><div><b>Replying to ${esc(chat.reply.from === data.me.name ? 'yourself' : first(chat.reply.from))}</b><span>${esc(chat.reply.text || '📷 Photo')}</span></div><button type="button" class="cx" data-unreply aria-label="Cancel reply">×</button></div>` : ''}
    ${chat.editing ? `<div class="replybar editbar"><span class="ri">${SVG_PEN}</span><div><b>${chat.editing.sched ? 'Editing scheduled message' : 'Editing message'}</b><span>Change the text, then tap ✓ to save</span></div><button type="button" class="cx" data-uneditmsg aria-label="Stop editing">×</button></div>` : ''}
    ${chat.when && !chat.editing ? `<div class="replybar whenbar"><span class="ri">${SVG_CLOCK}</span><div><b>Sends ${esc(whenLabel(chat.when))}</b><span><button type="button" class="lnk" data-sendlater>Change time</button></span></div><button type="button" class="cx" data-unwhen aria-label="Send now instead">×</button></div>` : ''}
    ${chat.file ? `<div class="pv pvf">${SVG_DOC}<span><b>${esc(chat.file.name)}</b><small>PDF · ${fileSize(chat.file.blob.size)}</small></span><button type="button" class="pvx" data-unphoto aria-label="Remove PDF">×</button></div>` : ''}
    ${chat.photo ? `<div class="pv"><img src="${chat.photo}" alt="Photo to send"><button type="button" class="pvx" data-unphoto aria-label="Remove photo">×</button></div>` : ''}
    ${chat.sel ? `<div class="selbar"><button type="button" class="lnk" data-selcancel>Cancel</button><span class="sr">${chat.sel.length} selected</span><button type="button" class="btn warn" data-seldel ${chat.sel.length ? '' : 'disabled'}>${chat.sel.length ? 'Delete ' + chat.sel.length : 'Tap messages'}</button></div>` : `<form class="composer" data-form="send">${Number(data.version) >= 2.7 ? `<label class="picbtn" title="${LIVE ? 'Add a photo or PDF' : 'Add a photo'}" aria-label="${LIVE ? 'Add a photo or PDF' : 'Add a photo'}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.9-8.9a3.7 3.7 0 0 1 5.2 5.2l-8.9 8.9a1.8 1.8 0 0 1-2.6-2.6l8.2-8.2"/></svg><input type="file" accept="${LIVE ? 'image/*,application/pdf,.pdf' : 'image/*'}" data-photo hidden onchange="pickPhoto(this)"></label>` : ''}${liveFeat('sched') && !chat.editing ? `<button type="button" class="picbtn clockbtn ${chat.when ? 'on' : ''}" data-sendlater title="Send later" aria-label="Send later">${SVG_CLOCK}</button>` : ''}<textarea name="text" rows="1" maxlength="2000" placeholder="${chat.editing ? 'Message' : chat.when ? 'Message to send later' : chat.photo || chat.file ? 'Add a caption' : 'Message'}" aria-label="Message">${esc(chat.compose)}</textarea><button class="send ${chat.when && !chat.editing ? 'later' : ''}" aria-label="${chat.editing ? 'Save' : chat.when ? 'Schedule' : 'Send'}" ${chat.sending ? 'disabled' : ''}>${chat.editing ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : chat.when ? SVG_CLOCK : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M5.5 11.5L12 5l6.5 6.5"/></svg>'}</button></form>`}</div>`;
}
function curChat() {
  return (data.channels || []).find((x) => x.id === chat.open);
}
const SVG_CLOCK =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
const SVG_PEN =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>';
/** Live chat features the chat service says it has (an older service just doesn't offer them). */
const liveFeat = (f) => !!LIVE && (chat.feat || []).indexOf(f) >= 0;
/** "Today 3:30pm", "Tomorrow 7:00am", "Fri, Dec 4 7:00am" */
function whenLabel(ms) {
  const d = new Date(ms),
    k = ymdOf(d),
    day =
      k === ymdOf(new Date())
        ? 'Today'
        : k === ymdOf(new Date(Date.now() + 864e5))
          ? 'Tomorrow'
          : d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  return day + ' ' + timeOf(d.toISOString());
}
/** Your messages waiting to go out in this conversation (only you see them). */
function schedBlock() {
  const L = chat.schedList || [];
  if (!L.length || !LIVE) return '';
  return `<div class="schedwrap"><div class="daysep"><b>Scheduled</b> only you can see these</div>${L.map(
    (x) =>
      `<div class="mrow me last"><div class="bub me first last sched"><div class="msg">${fmtMsg(x.text)}</div></div></div><div class="meta me schedmeta">${SVG_CLOCK}<span>Sends ${esc(whenLabel(new Date(x.at).getTime()))}</span> · <button class="lnk" data-schedit="${esc(x.id)}">Edit</button> · <button class="lnk" data-schedtime="${esc(x.id)}">Time</button> · <button class="lnk" data-schednow="${esc(x.id)}">Send now</button> · <button class="lnk" data-schedcancel="${esc(x.id)}">Cancel</button></div>`
  ).join('')}</div>`;
}
/** Puts text in the message box (editing), even if the box had the keyboard. */
function setComposer(text) {
  chat.compose = text;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  render();
  const t = $('.composer textarea');
  if (t) {
    t.value = text;
    t.focus();
    try {
      t.setSelectionRange(text.length, text.length);
    } catch (_) {}
  }
}
/** Pick when a message goes out: a few quick choices or any time in the next month. */
function sendLaterSheet() {
  const now = new Date(),
    at = (days, h, m) => {
      const d = new Date(now);
      d.setDate(d.getDate() + days);
      d.setHours(h, m || 0, 0, 0);
      return d.getTime();
    },
    inHour = Math.ceil((Date.now() + 3600e3) / 3e5) * 3e5,
    picks = [
      ['In 1 hour', inHour],
      now.getHours() < 19 ? ['Tonight', at(0, 20)] : null,
      ['Tomorrow morning', at(1, 7)],
      ['Tomorrow afternoon', at(1, 14)],
    ].filter(Boolean),
    local = (ms) => {
      const d = new Date(ms);
      return ymdOf(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    },
    cur = sheet.id ? (chat.schedList || []).find((x) => x.id === sheet.id) : null,
    start = cur ? new Date(cur.at).getTime() : chat.when || at(1, 7);
  return `<div class="sheet" role="dialog"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">${cur ? 'Change the time' : 'Send later'}</h1><button class="btn sm" data-closesheet>Close</button></div>
    <div class="card">${picks.map(([l, t]) => `<button type="button" class="row later" data-whenpick="${t}"><b>${l}</b><span class="sub">${esc(whenLabel(t))}</span></button>`).join('')}</div>
    <form class="stack" data-form="sendlater" style="padding:0"><label class="f">Pick a day and time<input type="datetime-local" name="at" value="${local(start)}" min="${local(Date.now() + 6e4)}" max="${local(Date.now() + 30 * 864e5)}" required></label>
    <button class="btn go">${cur ? 'Save time' : 'Set time'}</button></form>
    <p class="sub">It goes out at that time even if your phone is off. Text only – photos and PDFs send right away.</p></div></div>`;
}
/** A time from the Send later sheet: for the message being typed, or a new time for one already waiting. */
function setWhen(ms) {
  const id = sheet && sheet.id;
  sheet = null;
  if (!(ms > Date.now() + 30e3)) {
    toast('Pick a time at least a minute from now');
    render();
    return;
  }
  if (id) {
    render();
    LIVE.ask({ t: 'schedit', id, at: ms }).then(
      (r) => {
        chat.schedList = r.list || [];
        toast('Sends ' + whenLabel(ms));
        render();
      },
      (e) => toast(e.message)
    );
    return;
  }
  chat.when = ms;
  const t = $('.composer textarea');
  setComposer(t ? t.value : chat.compose || '');
}
function canEditChat() {
  const c = curChat();
  return !!c && Number(data.version) >= 2.9 && (c.kind === 'group' || (c.kind === 'channel' && can('channels')));
}
/** Managers can delete a channel or a group they're in. The live chat service has to know how; an older one just doesn't offer it. */
function canDelChat() {
  return canEditChat() && mgr() && (LIVE ? liveFeat('delch') : Number(data.version) >= 5.59);
}
function delChat() {
  const c = curChat();
  if (!c || !canDelChat()) return;
  const what = c.kind === 'group' ? 'group' : 'channel',
    sched = c.kind === 'channel' && (c.id === 'schedule' || /schedule/i.test(c.name)) ? '\n\nThis is where a note is posted when the schedule goes out. Without it, that note stops.' : '';
  if (!confirm(`Delete “${c.name}” and every message in it, for everyone?${sched}\n\nThis can’t be undone.`)) return;
  const was = data.channels;
  sheet = null;
  stopChat();
  setDraft(c.id, '');
  data.channels = (data.channels || []).filter((x) => x.id !== c.id);
  if (liveList) liveList = data.channels;
  render();
  if (LIVE)
    LIVE.ask({ t: 'delch', id: c.id }).then(
      () => toast(`Deleted “${c.name}”`),
      (e) => {
        toast(e.message);
        LIVE.send({ t: 'list' });
      }
    );
  else
    act('delChannel', { id: c.id }).then((r) => {
      if (r) return toast(`Deleted “${c.name}”`);
      data.channels = was; // the server said why
      render();
    });
}
function editChatSheet() {
  const c = curChat();
  if (!c) return '';
  const people = (data.people || []).filter((p) => p.id !== data.meId),
    ids = c.memberIds || [];
  return `<div class="sheet" role="dialog"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">${c.kind === 'group' ? 'Edit group' : 'Edit channel'}</h1><button class="btn sm" data-closesheet>Close</button></div>
    <form class="stack" data-form="editchat" style="padding:0"><label class="f">Name<input name="name" maxlength="40" value="${esc(c.name)}"></label>
      ${
        c.kind === 'group'
          ? `<h2 style="margin:4px 0 0">People</h2><div class="card">${people.map((p) => `<label class="row" style="gap:10px"><input type="checkbox" name="m" value="${esc(p.id)}" ${ids.indexOf(p.id) >= 0 ? 'checked' : ''} style="width:auto;min-height:0"> ${esc(p.name)}</label>`).join('')}</div>`
          : `<label class="f">Who sees it<select name="who">${['Everyone', 'Leads and managers', 'Managers'].map((o) => `<option ${o === c.who ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`
      }
      <button class="btn go">Save</button>${canDelChat() ? `<button type="button" class="btn" data-delchat style="color:var(--warn)">Delete ${c.kind === 'group' ? 'group' : 'channel'}</button>` : ''}</form></div></div>`;
}
// Unsent messages are kept per conversation on this phone until sent or cleared
function drafts() {
  try {
    return JSON.parse(load('pt-drafts') || '{}') || {};
  } catch (_) {
    return {};
  }
}
function setDraft(id, t) {
  if (!id || id === 'tmp') return;
  const d = drafts();
  t = String(t || '');
  if (t.trim()) d[id] = t.slice(0, 2000);
  else delete d[id];
  save('pt-drafts', Object.keys(d).length ? JSON.stringify(d) : null);
}
async function openChat(id, name, text, photo, opt) {
  if (text === undefined && id !== chat.open) {
    chat.compose = drafts()[id] || '';
    chat.photo = '';
    chat.file = null;
    chat.reply = null;
    chat.editing = null;
    chat.when = null;
    chat.schedList = [];
  }
  chat.open = id;
  chat.dmName = name || chat.dmName;
  if (text === undefined && chat.loaded !== id) {
    chat.msgs = [];
    chat.seen = [];
    chat.dlv = [];
  }
  render();
  scrollChat();
  if (LIVE) return liveOpen(id, text, photo, opt);
  try {
    const r = await post(
      Object.assign({ fn: 'chat', token: TOKEN, channel: id, text }, photo ? { photo } : {}, opt || {})
    );
    if (photo) {
      const mine = r.messages.filter((m) => m.fromId === r.me && m.photo).pop();
      if (mine && !picCache[mine.id]) {
        picCache[mine.id] = photo;
        idbPut(mine.id, photo);
      }
    }
    if (chat.open !== id) return;
    chat.msgs = r.messages;
    chat.seen = r.seen || [];
    chat.me = r.me;
    chat.loaded = id;
    data.channels = r.channels;
    if (r.active) data.active = r.active;
    save('pt-cache', JSON.stringify(data));
    const near = isNearBottom();
    render();
    if (opt && opt.find) jumpTo(opt.find);
    else if (near || text !== undefined) scrollChat();
  } catch (e) {
    const m = String(e.message || e);
    if (/^signin/.test(m)) return signOut(m.replace(/^signin:\s*/, ''));
    if (/can't see that conversation/.test(m) && chat.open === id) {
      // deleted while you had it open: back to the list
      stopChat();
      data.channels = (data.channels || []).filter((x) => x.id !== id);
      toast('That conversation was removed');
      return render();
    }
    if (text !== undefined) {
      chat.compose = text;
      setDraft(id, text);
      if (photo) chat.photo = photo;
      if (opt && opt.replyTo && opt.reply) chat.reply = opt.reply;
      chat.msgs = (chat.msgs || []).filter((x) => x.id !== 'tmp');
      toast('Not sent: ' + m);
      render();
    }
  }
  clearTimeout(chat.timer);
  chat.timer = setTimeout(() => {
    if (chat.open === id && tab === 'chat' && !document.hidden) openChat(id);
  }, 7000);
}
/** Deletes several messages at once (managers): removed on screen straight away, then on the server; anything that fails comes back. */
async function delMsgs(ids) {
  const ch = chat.open;
  chat.msgs = (chat.msgs || []).filter((m) => ids.indexOf(m.id) < 0);
  chat.sel = null;
  render();
  const res = await Promise.allSettled(
    ids.map((id) => (LIVE ? LIVE.ask({ t: 'del', id }) : act('deleteMessage', { id })))
  );
  const bad = res.filter((r) => r.status === 'rejected');
  if (bad.length)
    toast(
      `${bad.length} of ${ids.length} couldn't be deleted: ${String((bad[0].reason || {}).message || bad[0].reason)}`
    );
  else toast(ids.length === 1 ? 'Message deleted' : `${ids.length} messages deleted`);
  if ((bad.length || !LIVE) && chat.open === ch) openChat(ch);
}
function stopChat() {
  chat.sel = null;
  if (chat.editing) chat.compose = chat.editing.prev || '';
  chat.editing = null;
  chat.when = null;
  const ta = $('.composer textarea');
  if (chat.open && ta) setDraft(chat.open, ta.value);
  chat.compose = '';
  if (LIVE && chat.open) LIVE.send({ t: 'close' });
  clearTimeout(chat.timer);
  chat.open = '';
  chat.reply = null;
  chat.meta = '';
  chat.flash = '';
}
function jumpTo(id) {
  const el = document.querySelector(`[data-bub="${CSS.escape(id)}"]`);
  if (!el) {
    if (chat.open) openChat(chat.open, null, undefined, undefined, { find: id });
    return;
  }
  chat.flash = id;
  el.classList.add('flash');
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  setTimeout(() => {
    if (chat.flash === id) chat.flash = '';
    el.classList.remove('flash');
  }, 1600);
}
function toggleAck(id) {
  const m = (chat.msgs || []).find((x) => x.id === id);
  if (!m || m.fromId === chat.me) return;
  m.ackMine = m.ackMine ? 0 : 1;
  m.acks = (m.acks || []).filter((n) => n !== data.me.name).concat(m.ackMine ? [data.me.name] : []);
  chat.meta = '';
  render();
  if (navigator.vibrate)
    try {
      navigator.vibrate(12);
    } catch (_) {}
  if (LIVE) {
    LIVE.send({ t: 'ack', id });
    return;
  }
  openChat(chat.open, null, undefined, undefined, { ack: id });
}
async function copyText(t) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(t);
      return true;
    }
  } catch (_) {}
  try {
    const a = document.createElement('textarea');
    a.value = t;
    a.setAttribute('readonly', '');
    a.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(a);
    a.select();
    a.setSelectionRange(0, t.length);
    const ok = document.execCommand('copy');
    a.remove();
    return ok;
  } catch (_) {
    return false;
  }
}
function startReply(id) {
  const m = (chat.msgs || []).find((x) => x.id === id);
  if (!m) return;
  chat.reply = { id: m.id, from: m.from, text: m.text ? m.text.slice(0, 90) : m.file ? '📄 ' + m.file : '' };
  chat.meta = '';
  render();
  const t = $('.composer textarea');
  if (t) t.focus();
}
let searchT = 0,
  searchN = 0;
function keepSearch(fn) {
  const a = document.activeElement,
    keep = a && a.dataset && a.dataset.csearch !== undefined,
    pos = keep ? a.selectionStart : 0;
  fn();
  if (keep) {
    const el = $('[data-csearch]');
    if (el) {
      el.focus();
      try {
        el.setSelectionRange(pos, pos);
      } catch (_) {}
    }
  }
}
/** Redraw only the results under the chat search box. The box itself is left alone, so typing never stutters. */
function paintChatSearch() {
  const list = $('.clist'),
    inp = $('[data-csearch]');
  if (!list || !inp || tab !== 'chat' || chat.open) return keepSearch(render);
  const html = viewMain(),
    tpl = document.createElement('template');
  tpl.innerHTML = html;
  const nl = tpl.content.querySelector('.clist'),
    nx = tpl.content.querySelector('.csearch .cx'),
    ox = $('.csearch .cx');
  if (!nl) return keepSearch(render);
  list.replaceWith(nl);
  if (ox && !nx) ox.remove();
  if (nx && !ox) inp.after(nx);
  lastMainHtml = html; // what's on screen now matches this, so a background refresh won't rebuild the box
  try {
    tagNames();
  } catch (_) {}
}
/** Chat's search. (The Find tab's is runFind: two functions with one name means the later one silently wins.) */
function runChatSearch() {
  const q = (chat.q || '').trim(),
    lo = q.toLowerCase(),
    n = ++searchN; // anything still on its way is now out of date
  clearTimeout(searchT);
  // keep showing the matches already here that still fit, until the new answer lands
  const keep = q.length < 2 ? [] : (chat.results || []).filter((m) => (m.text + ' ' + m.from).toLowerCase().indexOf(lo) >= 0);
  chat.results = keep.length ? keep : null;
  if (q.length < 2) return;
  searchT = setTimeout(
    () =>
      (LIVE ? LIVE.ask({ t: 'search', q }) : post({ fn: 'chatSearch', token: TOKEN, q }))
        .then((r) => {
          if (n !== searchN || tab !== 'chat' || chat.open) return;
          chat.results = r.results;
          paintChatSearch();
        })
        .catch((e) => {
          if (n !== searchN) return;
          chat.results = chat.results || [];
          paintChatSearch();
          toast(e.message);
        }),
    LIVE ? 150 : 350
  );
}

/* ----- live chat: when the sheet's Settings has a Chat service address, messages go straight to the chat service ----- */
let LIVE = null,
  liveList = null,
  liveMe = '',
  liveOnline = new Set(),
  paintT = 0,
  paintAfter = [];
function liveSync() {
  const url = data && data.chat && data.chat.url;
  if (!url) {
    liveEnd();
    return;
  }
  if (liveList) data.channels = liveList; // the sheet no longer sends the list; the service does
  if (LIVE) return;
  LIVE = LiveChat({
    url,
    space: data.space || 'peregrine',
    ticket: () => post({ fn: 'chatTicket', token: TOKEN }),
    on: liveOn,
    onUp: () => {
      if (chat.open && tab === 'chat' && !document.hidden) openChat(chat.open);
    },
  });
}
function liveEnd() {
  if (LIVE) {
    LIVE.stop();
    LIVE = null;
  }
  liveList = null;
  liveOnline = new Set();
}
function paint(after) {
  if (after) paintAfter.push(after);
  clearTimeout(paintT);
  paintT = setTimeout(() => {
    if (!data) return;
    const near = isNearBottom();
    render();
    paintAfter.splice(0).forEach((f) => f(near));
  }, 40);
}
const byLast = (a, b) =>
  String((b.last || {}).at || '').localeCompare(String((a.last || {}).at || '')) || (a.kind === 'channel' ? -1 : 1);
const liveMsg = (m) => Object.assign(m, { ackMine: (m.ackIds || []).indexOf(liveMe) >= 0 ? 1 : 0 });
function setLiveList(list) {
  liveList = (list || []).slice().sort(byLast);
  if (data) {
    data.channels = liveList;
    save('pt-cache', JSON.stringify(data));
  }
}
function lastOf(m) {
  return { from: m.from, text: (m.text || '').slice(0, 80) || (m.photo ? '📷 Photo' : ''), at: m.at };
}
function liveOn(d) {
  if (!data) return;
  if (d.t === 'hello') {
    liveMe = chat.me = d.me;
    chat.feat = d.feat || [];
    chat.canEdit = !!d.canEdit;
    setLiveList(d.channels);
    liveOnline = new Set(d.online || []);
    paint();
    return;
  }
  if (d.t === 'channels') {
    const had = chat.open && !/^dm-/.test(chat.open) && (liveList || []).some((x) => x.id === chat.open);
    setLiveList(d.channels);
    if (had && !curChat()) {
      // someone deleted it (or took you out of it) while you had it open
      if (sheet && sheet.kind === 'editchat') sheet = null;
      stopChat();
      toast('That conversation was removed');
    }
    paint();
    return;
  }
  if (d.t === 'online') {
    liveOnline = new Set(d.online || []);
    paint();
    return;
  }
  const here = !!d.ch && d.ch === chat.open && chat.loaded === d.ch && tab === 'chat' && !document.hidden;
  if (d.t === 'msg') {
    const m = liveMsg(d.m),
      c = (liveList || []).find((x) => x.id === d.ch);
    if (!c)
      LIVE.send({ t: 'list' }); // a brand-new private message or group
    else {
      c.last = lastOf(m);
      if (!here && m.fromId !== liveMe) c.unread = (c.unread || 0) + 1;
      liveList.sort(byLast);
    }
    if (here) {
      if (!chat.msgs.some((x) => x.id === m.id)) chat.msgs = chat.msgs.concat(m);
      LIVE.send({ t: 'read', ch: d.ch });
      paint((near) => {
        if (near) scrollChat();
      });
      return;
    }
    paint();
    return;
  }
  if (d.t === 'sched') {
    // your scheduled messages changed (sent, or changed on another phone)
    if (d.ch === chat.open) {
      chat.schedList = d.list || [];
      paint();
    }
    return;
  }
  if (!here) return;
  if (d.t === 'edited') {
    const i = chat.msgs.findIndex((x) => x.id === d.m.id);
    if (i >= 0) {
      chat.msgs[i] = liveMsg(d.m);
      paint();
    }
    return;
  }
  if (d.t === 'acks') {
    const m = chat.msgs.find((x) => x.id === d.id);
    if (m) {
      m.acks = d.acks;
      m.ackIds = d.ackIds;
      liveMsg(m);
      paint();
    }
    return;
  }
  if (d.t === 'seen') {
    chat.seen = (chat.seen || []).filter((x) => x.id !== d.id).concat({ id: d.id, name: d.name, at: d.at });
    paint();
    return;
  }
  if (d.t === 'dlv') {
    chat.dlv = (chat.dlv || []).filter((x) => x.id !== d.id).concat({ id: d.id, name: d.name, at: d.at });
    paint();
    return;
  }
  if (d.t === 'deleted') {
    chat.msgs = chat.msgs.filter((x) => x.id !== d.id);
    paint();
    return;
  }
}
async function liveOpen(id, text, photo, opt) {
  opt = opt || {};
  try {
    if (text !== undefined) {
      const key = photo ? await LIVE.upload(photo) : opt.file ? await LIVE.upload(opt.file.blob) : '';
      const r = await LIVE.ask(
          Object.assign(
            { t: 'send', ch: id, text: text || '', photo: key, reply: opt.replyTo || '', tmp: 'tmp' },
            opt.file ? { file: opt.file.name } : {}
          ),
          opt.file ? 60000 : undefined
        ),
        m = liveMsg(r.m);
      if (photo) {
        picCache[m.id] = photo;
        idbPut(m.id, photo);
      }
      const c = (liveList || []).find((x) => x.id === id);
      if (c) {
        c.last = lastOf(m);
        liveList.sort(byLast);
      } else LIVE.send({ t: 'list' });
      if (chat.open !== id) return;
      const i = chat.msgs.findIndex((x) => x.id === 'tmp');
      if (i >= 0) chat.msgs.splice(i, 1);
      if (!chat.msgs.some((x) => x.id === m.id)) chat.msgs.push(m);
      render();
      scrollChat();
      return;
    }
    const r = await LIVE.ask({ t: 'open', ch: id, find: opt.find || '' });
    if (chat.open !== id) return;
    chat.msgs = r.messages.map(liveMsg);
    chat.seen = r.seen || [];
    chat.dlv = r.dlv || [];
    chat.schedList = r.scheduled || [];
    chat.me = liveMe || chat.me;
    chat.loaded = id;
    const c = (liveList || []).find((x) => x.id === id);
    if (c) c.unread = 0;
    const near = isNearBottom();
    render();
    if (opt.find) jumpTo(opt.find);
    else if (near) scrollChat();
  } catch (e) {
    const m = String((e && e.message) || e).replace(/^(Error|Exception):\s*/, '');
    if (text !== undefined) {
      chat.compose = text || '';
      setDraft(id, text);
      if (photo) chat.photo = photo;
      if (opt.file) chat.file = opt.file;
      if (opt.reply) chat.reply = opt.reply;
      const i = (chat.msgs || []).findIndex((x) => x.id === 'tmp');
      if (i >= 0) chat.msgs.splice(i, 1);
      toast('Not sent: ' + m);
      render();
    } else if (chat.loaded !== id) toast(m);
  }
}
function liveMake(p, done) {
  LIVE.ask(Object.assign({ t: 'newch' }, p)).then(
    (r) => {
      toast(done);
      if (r.id) openChat(r.id);
    },
    (e) => toast(e.message)
  );
}

/* ---------- chat photos: shrunk on the phone before sending, cached on each phone after the first load ---------- */
const picCache = {},
  picLoading = {};
let picQueue = [],
  picActive = 0;
const idb = (() => {
  let p = null;
  return () =>
    p ||
    (p = new Promise((res, rej) => {
      const q = indexedDB.open('pt-photos', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('p');
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
    }));
})();
async function idbGet(k) {
  try {
    const db = await idb();
    return await new Promise((res) => {
      const q = db.transaction('p').objectStore('p').get(k);
      q.onsuccess = () => res(q.result || null);
      q.onerror = () => res(null);
    });
  } catch (_) {
    return null;
  }
}
async function idbPut(k, v) {
  try {
    const db = await idb();
    db.transaction('p', 'readwrite').objectStore('p').put(v, k);
  } catch (_) {}
}
/* ---------- chat PDFs: sent through the live chat, opened with a short-lived link in the phone's own viewer ---------- */
const fileLinks = {};
const fileSize = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
const SVG_DOC =
  '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>';
function fileTag(m) {
  const name = esc(m.file),
    real = m.id !== 'tmp';
  if (m.expired) return `<div class="fcard exp">${SVG_DOC}<span><b>${name}</b><small>File expired</small></span></div>`;
  const l = fileLinks[m.id],
    fresh = l && l.exp * 1000 - Date.now() > 10 * 60000;
  if (real && LIVE && !fresh) loadLink(m.id);
  const sub = !real ? (m.size ? fileSize(m.size) + ' · ' : '') + 'Sending…' : 'PDF · Tap to open';
  return `<a class="fcard" ${fresh ? `href="${esc(l.url)}" target="_blank" rel="noopener"` : 'href="#" role="button"'} data-file="${esc(m.id)}">${SVG_DOC}<span><b>${name}</b><small>${sub}</small></span></a>`;
}
function loadLink(id) {
  if (fileLinks[id] && fileLinks[id].busy) return Promise.resolve(fileLinks[id].busy);
  const p = LIVE.link(id)
    .then((j) => {
      fileLinks[id] = j;
      document.querySelectorAll(`[data-file="${CSS.escape(id)}"]`).forEach((a) => {
        a.href = j.url;
        a.target = '_blank';
        a.rel = 'noopener';
        a.removeAttribute('role');
      });
      return j;
    })
    .catch((e) => {
      delete fileLinks[id];
      throw e;
    });
  fileLinks[id] = Object.assign(fileLinks[id] || {}, { busy: p });
  return p;
}
function openFile(e, a) {
  const id = a.dataset.file,
    l = fileLinks[id];
  if (l && l.url && l.exp * 1000 - Date.now() > 60000) return; // a normal link: the phone opens it
  e.preventDefault();
  if (!LIVE || id === 'tmp') return;
  const w = window.open('', '_blank'); // opened during the tap so it isn't blocked, then pointed at the file
  loadLink(id)
    .then((j) => {
      if (w) w.location.href = j.url;
      else toast('Ready – tap the file again to open it');
    })
    .catch((err) => {
      if (w) w.close();
      toast(/expired|gone/i.test(String(err.message)) ? 'That file has expired' : err.message);
    });
}
function picTag(m) {
  const src = m.local || picCache[m.id];
  if (!src && m.id !== 'tmp') loadPic(m.id);
  return `<button type="button" class="pic ${src ? '' : 'loading'}" data-pic="${esc(m.id)}" aria-label="Open photo">${src ? `<img src="${src}" alt="Photo from ${esc(m.from)}">` : '<span>Loading photo…</span>'}</button>`;
}
function showPic(id, src) {
  document.querySelectorAll(`[data-pic="${CSS.escape(id)}"]`).forEach((b) => {
    const near = isNearBottom();
    b.classList.remove('loading');
    b.innerHTML = `<img src="${src}" alt="Photo">`;
    const img = b.querySelector('img');
    if (near && img) img.onload = scrollChat;
  });
}
function loadPic(id) {
  if (picLoading[id] || picCache[id]) return;
  picLoading[id] = 1;
  idbGet(id).then((hit) => {
    if (hit) {
      picCache[id] = hit;
      showPic(id, hit);
      return;
    }
    picQueue.push(id);
    pumpPics();
  });
}
function pumpPics() {
  while (picActive < 2 && picQueue.length) {
    const id = picQueue.shift();
    picActive++;
    (LIVE
      ? LIVE.photo(id)
      : post({ fn: 'photo', token: TOKEN, id }).then((r) => 'data:' + r.mime + ';base64,' + r.data)
    )
      .then((src) => {
        picCache[id] = src;
        idbPut(id, src);
        showPic(id, src);
      })
      .catch((e) => {
        delete picLoading[id];
        document.querySelectorAll(`[data-pic="${CSS.escape(id)}"] span`).forEach((x) => {
          x.textContent = /expired|gone/i.test(String(e.message)) ? 'Photo expired' : "Couldn't load – tap to retry";
        });
      })
      .finally(() => {
        picActive--;
        pumpPics();
      });
  }
}
/** Shrink a picked photo to fit 1600px and re-encode as JPEG (about 200–500 KB). */
function shrinkPhoto(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file),
      img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)),
        c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k);
      c.height = Math.round(img.naturalHeight * k);
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rej(new Error("That photo couldn't be opened – try a JPEG or PNG"));
    };
    img.src = url;
  });
}
function zoomPic(src) {
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Photo');
  box.innerHTML = `<img src="${src}" alt="Photo"><button type="button" class="btn sm">Close</button>`;
  box.addEventListener('click', () => box.remove());
  document.addEventListener('keydown', function k(e) {
    if (e.key === 'Escape') {
      box.remove();
      document.removeEventListener('keydown', k);
    }
  });
  document.body.appendChild(box);
}
// The handler sits on the input itself: the chat redraws every few seconds, and a redraw while the photo picker is open
// swaps out the input, so a page-level listener would never hear about the photo that was picked.
async function pickPhoto(inp) {
  if (!inp || !inp.files || !inp.files[0]) return;
  const file = inp.files[0];
  inp.value = '';
  const t = $('.composer textarea');
  if (t) chat.compose = t.value;
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '')) {
    if (!LIVE) {
      toast('PDFs need the live chat – try again in a moment');
      return;
    }
    if (file.size > 10 * 1048576) {
      toast('That PDF is too big – 10 MB at most');
      return;
    }
    chat.file = {
      name: file.name || 'Document.pdf',
      blob: file.type === 'application/pdf' ? file : new Blob([file], { type: 'application/pdf' }),
    };
    chat.photo = '';
    render();
    const t2 = $('.composer textarea');
    if (t2) t2.focus();
    scrollChat();
    return;
  }
  try {
    chat.file = null;
    chat.photo = await shrinkPhoto(file);
    render();
    const t2 = $('.composer textarea');
    if (t2) t2.focus();
    scrollChat();
  } catch (err) {
    toast(err.message);
  }
}
window.pickPhoto = pickPhoto;
const isNearBottom = () => {
  const m = $('#msgs');
  return !m || m.scrollHeight - m.scrollTop - m.clientHeight < 80;
};
const scrollChat = () => {
  const m = $('#msgs');
  if (m) m.scrollTop = m.scrollHeight;
};
function pickSheet(kind) {
  const people = (data.people || []).filter((p) => p.id !== data.meId);
  return `<div class="sheet" role="dialog"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">${kind === 'dm' ? 'New message' : kind === 'group' ? 'New group' : 'New channel'}</h1><button class="btn sm" data-closesheet>Close</button></div>
    ${
      kind === 'dm'
        ? `<div class="card"><button class="row rb" data-newgroup><span class="av grp sm" style="--av:#2B7A8A" aria-hidden="true">+</span><div class="txt"><b>New group</b></div><span>›</span></button>${can('channels') ? '<button class="row rb" data-newchannel><span class="av ch sm" style="--av:#1E5662" aria-hidden="true">#</span><div class="txt"><b>New channel</b></div><span>›</span></button>' : ''}</div><h2>People</h2><div class="card">${people.map((p) => rowBtn(`data-dm="${esc(p.id)}" data-dmname="${esc(p.name)}"`, `${avatar({ id: p.id, name: p.name }, 36)}<div class="txt"><b>${esc(p.name)}</b>${levelPill(p.name)}${activeLabel(p.id) ? `<div class="sub">${activeLabel(p.id)}</div>` : ''}</div><span>›</span>`)).join('')}</div>`
        : `<form class="stack" data-form="${kind}" style="padding:0"><label class="f">Name<input name="name" maxlength="40" placeholder="${kind === 'group' ? 'e.g. Weekend crew' : 'e.g. Catering'}"></label>
        ${
          kind === 'group'
            ? `<div class="card">${people.map((p) => `<label class="row" style="gap:10px"><input type="checkbox" name="m" value="${esc(p.id)}" style="width:auto;min-height:0"> ${esc(p.name)}</label>`).join('')}</div>`
            : `<label class="f">Who sees it<select name="who"><option>Everyone</option><option>Leads and managers</option><option>Managers</option></select></label>`
        }
        <button class="btn go">Create</button></form>`
    }</div></div>`;
}

/* ----- reminders ----- */
/* ---------- push notifications ---------- */
const pushOK = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushNeedsHome = () => isIOS() && !standalone();
/** Every Peregrine device gets the new look (Dec 26, 2026), whatever was picked before: phones, iPads and computers, with Bar
    Board on the shop iPad. Other shops' apps (no PT_HOME) aren't touched. To undo, make this return false. */
const lookAll = () => !!window.PT_HOME;
const deviceKind = () =>
  /iphone/i.test(navigator.userAgent)
    ? 'iPhone'
    : /ipad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      ? 'iPad'
      : /android/i.test(navigator.userAgent)
        ? 'phone'
        : 'computer';
const deviceName = () => {
  const ua = navigator.userAgent;
  return (
    (/iphone/i.test(ua)
      ? 'iPhone'
      : /ipad/i.test(ua)
        ? 'iPad'
        : /android/i.test(ua)
          ? 'Android'
          : /mac/i.test(ua)
            ? 'Mac'
            : /windows/i.test(ua)
              ? 'Windows'
              : 'Device') +
    ' · ' +
    (/edg\//i.test(ua)
      ? 'Edge'
      : /chrome|crios/i.test(ua)
        ? 'Chrome'
        : /firefox|fxios/i.test(ua)
          ? 'Firefox'
          : /safari/i.test(ua)
            ? 'Safari'
            : 'Browser') +
    (standalone() ? ' app' : '')
  );
};
const b64u8 = (b) => {
  b = String(b).replace(/-/g, '+').replace(/_/g, '/');
  while (b.length % 4) b += '=';
  return Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
};
let pushSub = null,
  pushChecked = false;
const pushOn_ = () => !!(pushSub && pushOK() && Notification.permission === 'granted');
/** After the data loads: find this device's subscription, and make sure the server has it (covers renewed subscriptions). */
/* Is this device subscribed? Asked of the app's background worker once it's running (navigator.serviceWorker.ready) –
   asking too early (before the worker has started, which fast loading made common) found nothing and showed Off for good.
   Re-checked whenever the app comes back to the screen and when Settings/Notifications open. */
let pushAt = 0;
async function pushCheck(force) {
  if (!pushOK() || !data || !data.push || pushChecked === 'busy' || shop()) return; // no notifications on the shop iPad
  if (!force && pushChecked && Date.now() - pushAt < 5000) return;
  pushChecked = 'busy';
  try {
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((r) => setTimeout(() => r(null), 10000)),
    ]);
    if (!reg) {
      pushChecked = false;
      return;
    } // worker still not running: try again next time
    const was = !!pushSub;
    pushSub = await reg.pushManager.getSubscription();
    pushChecked = true;
    pushAt = Date.now();
    if (
      pushSub &&
      data.push.ready &&
      Notification.permission === 'granted' &&
      (data.push.devices || []).indexOf(pushSub.endpoint) < 0
    )
      act('pushSub', { sub: JSON.stringify(pushSub), device: deviceName() });
    if (was !== !!pushSub) render();
  } catch (_) {
    pushChecked = false;
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) pushCheck(true);
});
async function pushTurnOn() {
  if (pushNeedsHome()) {
    moreView = 'push';
    tab = 'more';
    render();
    return;
  }
  if (!pushOK()) {
    toast("This browser can't get notifications");
    return;
  }
  const perm = await Notification.requestPermission(); // first thing in the tap, so the browser allows the prompt
  if (perm !== 'granted') {
    toast(
      perm === 'denied'
        ? 'Notifications are blocked – allow them in Settings for this app'
        : 'Notifications not turned on'
    );
    render();
    return;
  }
  try {
    const reg = await navigator.serviceWorker.ready,
      key = b64u8(data.push.key);
    let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options && sub.options.applicationServerKey) {
      const old = new Uint8Array(sub.options.applicationServerKey);
      if (old.length !== key.length || old.some((x, i) => x !== key[i])) {
        await sub.unsubscribe();
        sub = null;
      }
    }
    sub = sub || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
    pushSub = sub;
    render();
    const r = await act('pushSub', { sub: JSON.stringify(sub), device: deviceName() });
    if (r) toast('Notifications on');
  } catch (e) {
    toast("Couldn't turn on notifications: " + (e.message || e));
  }
}
async function pushTurnOff() {
  const sub = pushSub;
  pushSub = null;
  render();
  if (sub) {
    act('pushUnsub', { endpoint: sub.endpoint });
    try {
      await sub.unsubscribe();
    } catch (_) {}
  }
  toast('Notifications off on this ' + deviceKind());
}
function viewPush() {
  pushCheck(); // re-check this device whenever the screen opens
  const P = data.push || {},
    pr = P.prefs || {},
    on = pushOn_(),
    back = '<button class="btn sm" data-more="settings">‹ Settings</button>';
  let top;
  if (!P.ready)
    top = `<div class="empty">Push notifications aren't set up ${ro() ? 'here' : 'for the shop'} yet.${mgr() ? ' Fill in the Push settings in the sheet.' : ' Ask a manager.'}</div>`;
  else if (pushNeedsHome())
    top = `<div class="row"><div class="txt"><b>First, add the app to your Home Screen</b><div class="sub">iPhones only send notifications to apps on the Home Screen.<br>1. Tap the Share button <b>⎋</b> at the bottom of Safari.<br>2. Tap <b>Add to Home Screen</b>, then <b>Add</b>.<br>3. Open ${esc(brand().name)} from your Home Screen and come back here.</div></div></div>`;
  else if (!pushOK())
    top = '<div class="empty">This browser can\'t get notifications. On iPhone you need iOS 16.4 or newer.</div>';
  else if (Notification.permission === 'denied')
    top = `<div class="row"><div class="txt"><b>Notifications are blocked</b><div class="sub">${isIOS() ? 'Open iPhone Settings › Notifications › ' + brand().name + ' and allow them, then come back.' : "Allow notifications for this site in the browser's site settings, then reload."}</div></div></div>`;
  else
    top = on
      ? `<div class="row"><div class="txt"><b>On for this ${deviceKind()}</b><div class="sub">${esc(deviceName())}</div></div><span class="pill ok">On</span></div>
      <div class="row"><div class="btns" style="margin:0"><button class="btn sm" data-pushtest>Send a test</button><button class="btn sm" data-pushoff>Turn off here</button></div></div>`
      : `<div class="row"><div class="txt"><b>Off on this ${deviceKind()}</b><div class="sub">Get notified about new messages, schedule changes and prep, even when the app is closed.</div></div></div>
      <div class="row"><button class="btn go" data-pushon>Turn on notifications</button></div>`;
  const tog = (k, label, sub) =>
    `<div class="row"><div class="txt"><b>${label}</b><div class="sub">${sub}</div></div><button class="btn sm ${pr[k] !== false ? 'go' : ''}" data-pushpref="${k}" data-v="${pr[k] !== false ? 0 : 1}" aria-pressed="${pr[k] !== false}">${pr[k] !== false ? 'On' : 'Off'}</button></div>`;
  const n = (P.devices || []).length;
  return `<div class="weeknav" style="margin-bottom:8px">${back}<b>Notifications</b><span style="width:60px"></span></div>
    <div class="card">${top}</div>
    ${
      P.ready
        ? `<h2>What to send me</h2><div class="card">
      <div class="row"><div class="txt"><b>Messages</b><div class="sub">Direct only = DMs and groups, not channels</div></div></div>
      <div class="row"><div class="seg" style="flex:1;margin:0">${[
        ['all', 'All'],
        ['direct', 'Direct only'],
        ['off', 'Off'],
      ]
        .map(
          ([k, l]) =>
            `<button data-pushpref="msg" data-v="${k}" aria-pressed="${(pr.msg || 'all') === k}">${l}</button>`
        )
        .join('')}</div></div>
      ${tog('schedule', 'Schedule', "When a schedule you're on is posted or changed")}
      ${ro() && !on('prep') ? '' : tog('prep', 'Prep', 'When someone asks your shift to prep something')}
      ${tog('remind', 'Shift reminders', 'At the times you picked under Shift reminders')}
      ${tog('news', 'Announcements', 'New posts from managers and leads')}</div>
      <p class="sub">These apply to every device you've turned notifications on (${n} so far).</p>
      ${Number(data.version) >= 5.14 ? dndCard(pr) : ''}`
        : ''
    }
    <h2>Privacy</h2><div class="card">${tog('active', "Show when I'm active", 'Others see "Active now" or "Active 20 min ago" next to your name in Messages')}</div>`;
}
/** Do Not Disturb: quiet hours, held notifications sent as one summary, and the locked shift rule. */
function dndCard(pr) {
  const on = !!(pr.dndFrom && pr.dndTo);
  return `<h2>Do Not Disturb</h2><div class="card" data-form="dnd">
    <div class="row"><div class="txt"><b>Quiet hours</b><div class="sub">${on ? `No buzzing from ${esc(fmtHM(pr.dndFrom))} to ${esc(fmtHM(pr.dndTo))}. You get one summary when it ends.` : 'Hold notifications at night (or any time) and get one summary when it ends.'}</div></div><button class="btn sm ${on ? 'go' : ''}" data-dnd="${on ? 0 : 1}" aria-pressed="${on}">${on ? 'On' : 'Off'}</button></div>
    ${on ? `<div class="row dndtimes"><label class="f">From<input type="time" name="dndFrom" value="${esc(pr.dndFrom)}"></label><label class="f">To<input type="time" name="dndTo" value="${esc(pr.dndTo)}"></label></div>` : ''}
    <div class="row"><div class="txt"><b>🔒 Turns off 1 hour before your shift</b><div class="sub">Always on for everyone, so nobody misses a message about a shift they're about to work. It stays off until the shift ends.</div></div></div></div>`;
}
/** "21:00" → "9:00pm" */
function fmtHM(hm) {
  const [h, m] = String(hm || '0:0').split(':').map(Number);
  return (h % 12 || 12) + ':' + pad(m) + (h < 12 ? 'am' : 'pm');
}
/** Saves quiet hours: "21:00-07:00", or blank for off. */
function saveDnd(from, to) {
  const P = (data.push.prefs = data.push.prefs || {});
  P.dndFrom = from || '';
  P.dndTo = to || '';
  render();
  act('pushPrefs', { dnd: from && to ? from + '-' + to : '' }).then((r) => {
    if (r !== undefined) toast(from ? 'Quiet ' + fmtHM(from) + ' to ' + fmtHM(to) : 'Do Not Disturb is off');
  });
}
document.addEventListener('change', (e) => {
  const c = e.target.closest && e.target.closest('[data-form=dnd]');
  if (!c || !/^dnd(From|To)$/.test(e.target.name)) return;
  const from = c.querySelector('[name=dndFrom]').value,
    to = c.querySelector('[name=dndTo]').value;
  if (!from || !to) return;
  if (from === to) {
    toast('The start and end need to be different times');
    return;
  }
  saveDnd(from, to);
});
/** Open the screen a notification (or a ?go= link) points at. */
function goTo(go) {
  go = String(go || '');
  if (!go || !data) return;
  const [where, arg] = go.split(':');
  sheet = null;
  viewer = null;
  if (where === 'chat') {
    tab = 'chat';
    save('pt-tab', tab);
    if (arg) openChat(arg);
    else render();
    return;
  }
  stopChat();
  if (where === 'more') {
    tab = mgrOwns(arg) ? 'mgr' : 'more'; // a notification to a manager page opens in the Manager tab
    moreView = arg || '';
  } else if (where === 'lists') {
    tab = 'lists';
    if (arg === 'prep') listTab = PREP;
    if (arg === 'edit' && cleCan()) {
      CLE.on = true;
      CLE.d = null;
    }
  } else if (/^(schedule|today|tests)$/.test(where)) tab = where;
  save('pt-tab', tab);
  window.scrollTo(0, 0);
  render();
}
/* Managers (server 5.53+): a Home Screen widget for iPhone through the free Scriptable app. The script below is the same as
   widget/peregrine-widget.js in the repo, with this manager's private data address filled in. */
const WIDGET_JS = "// Peregrine Team \u2013 iPhone Home Screen widget (Scriptable). Shows who's on the clock, today's labor and what's waiting on you.\n// Small, medium and large sizes all work. Tap it to open the app. Refreshes about every 15 minutes (iOS decides exactly).\nconst DATA = '__DATA_URL__';\nconst APP = '__APP_URL__';\nconst C = { bg: new Color('#1f5662'), card: new Color('#ffffff', 0.08), ink: Color.white(), dim: new Color('#ffffff', 0.68), gold: new Color('#e3a63b'), warn: new Color('#ffb199') };\n\nasync function load() {\n  const fm = FileManager.local(), cache = fm.joinPath(fm.cacheDirectory(), 'peregrine-widget.json');\n  try {\n    const r = new Request(DATA);\n    r.timeoutInterval = 20;\n    const d = await r.loadJSON();\n    if (d && d.ok) fm.writeString(cache, JSON.stringify(d));\n    return d;\n  } catch (e) {\n    if (fm.fileExists(cache)) return Object.assign(JSON.parse(fm.readString(cache)), { stale: true });\n    return { error: \"Couldn't reach the app\" };\n  }\n}\nconst money = (n) => '$' + Math.round(Number(n) || 0).toLocaleString();\nconst time = (iso) => { const f = new DateFormatter(); f.useNoDateStyle(); f.useShortTimeStyle(); return f.string(new Date(iso)); };\nconst first = (n) => String(n || '').split(' ')[0];\nfunction txt(stack, s, size, color, bold) {\n  const t = stack.addText(String(s));\n  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);\n  t.textColor = color || C.ink;\n  t.lineLimit = 1;\n  return t;\n}\nfunction stat(stack, n, label, warn) {\n  const s = stack.addStack();\n  s.layoutVertically();\n  txt(s, n, 20, warn ? C.warn : C.ink, true);\n  txt(s, label, 10, C.dim);\n  return s;\n}\n\nconst d = await load();\nconst size = config.widgetFamily || 'medium';\nconst w = new ListWidget();\nw.backgroundColor = C.bg;\nw.url = APP;\nw.setPadding(14, 14, 14, 14);\nw.refreshAfterDate = new Date(Date.now() + 15 * 60000);\n\nif (!d || d.error) {\n  txt(w, 'PEREGRINE', 11, C.gold, true);\n  w.addSpacer(6);\n  const e = w.addText((d && d.error) || 'No data');\n  e.font = Font.systemFont(12);\n  e.textColor = C.ink;\n} else {\n  const head = w.addStack();\n  head.centerAlignContent();\n  txt(head, String(d.shop || 'Peregrine').toUpperCase(), 11, C.gold, true);\n  head.addSpacer();\n  txt(head, (d.stale ? 'offline \u00b7 ' : '') + time(d.at), 9, C.dim);\n  w.addSpacer(8);\n  const W = d.waiting || {}, L = d.labor || {}, on = d.on || [];\n  if (size === 'small') {\n    stat(w, on.length, 'on the clock');\n    w.addSpacer(4);\n    stat(w, money(L.cost), 'labor today');\n    w.addSpacer(4);\n    const wait = (W.requests || 0) + (W.announcements || 0) + (W.late || 0);\n    txt(w, wait ? wait + ' waiting on you' : 'Nothing waiting', 10, wait ? C.warn : C.dim, !!wait);\n  } else {\n    const row = w.addStack();\n    row.topAlignContent();\n    const left = row.addStack();\n    left.layoutVertically();\n    txt(left, 'ON THE CLOCK \u00b7 ' + on.length, 10, C.dim, true);\n    left.addSpacer(4);\n    const max = size === 'large' ? 10 : 4;\n    on.slice(0, max).forEach((p) => {\n      const r = left.addStack();\n      txt(r, first(p.name), 13, C.ink, true);\n      r.addSpacer(4);\n      txt(r, 'since ' + time(p.in), 11, C.dim);\n    });\n    if (on.length > max) txt(left, '+' + (on.length - max) + ' more', 11, C.dim);\n    if (!on.length) txt(left, 'Nobody right now', 12, C.dim);\n    row.addSpacer();\n    const right = row.addStack();\n    right.layoutVertically();\n    txt(right, 'LABOR TODAY', 10, C.dim, true);\n    right.addSpacer(4);\n    txt(right, money(L.cost), 20, C.ink, true);\n    txt(right, (L.hours || 0) + ' h \u00b7 ' + money(L.rate) + '/h now', 10, C.dim);\n    right.addSpacer(8);\n    txt(right, 'WAITING ON YOU', 10, C.dim, true);\n    right.addSpacer(2);\n    const items = [[W.requests, 'request', 'requests'], [W.announcements, 'announcement', 'announcements'], [W.late, 'not in yet', 'not in yet']].filter((x) => x[0]);\n    if (!items.length) txt(right, 'All clear', 12, C.dim);\n    items.forEach(([n, one, many]) => txt(right, n + ' ' + (n === 1 ? one : many), 12, C.warn, true));\n  }\n}\nif (config.runsInWidget) Script.setWidget(w);\nelse await w.presentMedium();\nScript.complete();\n";
function widgetScript() {
  const data_ = API + '?w=' + encodeURIComponent(data.me.widget),
    app = location.origin + location.pathname;
  return WIDGET_JS.replace('__DATA_URL__', data_).replace('__APP_URL__', app);
}
function viewWidget() {
  if (!data.me.widget) return viewSettings();
  return `${back()}<h1>iPhone widget</h1>
    <p class="sub" style="margin:-4px 4px 12px">A Home Screen widget showing who's on the clock, labor so far today, and what's waiting on you (requests, announcements, anyone not in yet). Tap it to open the app.</p>
    <div class="card"><div class="row"><div class="txt"><b>1. Get Scriptable</b><div class="sub">Free in the App Store, by Simon B. Støvring.</div></div></div>
      <div class="row"><div class="txt"><b>2. Copy the widget</b><div class="sub">It has your own private address in it – don't share it.</div></div><button class="btn sm go" data-copywidget>Copy</button></div>
      <div class="row"><div class="txt"><b>3. Paste it into Scriptable</b><div class="sub">Open Scriptable › ＋ › paste › name it "Peregrine" (tap the title at the top).</div></div></div>
      <div class="row"><div class="txt"><b>4. Add it to your Home Screen</b><div class="sub">Long-press the Home Screen › ＋ › Scriptable › pick a size › Add. Long-press the new widget › Edit Widget › Script: Peregrine.</div></div></div></div>
    <p class="sub" style="margin:0 4px">It refreshes about every 15 minutes (iPhone decides exactly). A new sign-in code stops the old widget – copy it again here. Unread Messages aren't in it.</p>`;
}
document.addEventListener('click', async (e) => {
  if (!(e.target.closest && e.target.closest('[data-copywidget]')) || !data || !data.me.widget) return;
  toast((await copyText(widgetScript())) ? 'Copied – now paste it into Scriptable' : "Couldn't copy on this device");
});
function viewReminders() {
  const me = data.me,
    R = data.reminders || {},
    cal = API && me.cal ? API + '?cal=' + encodeURIComponent(me.cal) : '';
  const webcal = cal.replace(/^https?:/, 'webcal:');
  const my = me.remind || {},
    night = my.night || hm24(R.night) || '19:00',
    morning = my.morning || '07:00',
    before = my.before || (R.hours || 2) * 60;
  const modes = [
    ['Night before', 'The night before'],
    ['Morning of', 'The morning of'],
    ['Before shift', 'A little before it starts'],
    ['Both', 'Night before + before it starts'],
    ['Morning and before', 'Morning of + before it starts'],
    ['Off', 'Off'],
  ];
  const times = (from, to, step) => {
    const o = [];
    for (let m = from; m <= to; m += step) o.push(pad(Math.floor(m / 60)) + ':' + pad(m % 60));
    return o;
  };
  const sel = (name, list, cur, label) =>
    `<select name="${name}">${(list.indexOf(cur) < 0 ? [cur].concat(list) : list).map((x) => `<option value="${x}" ${x === cur ? 'selected' : ''}>${esc(label(x))}</option>`).join('')}</select>`;
  const lead = (m) => (m < 60 ? m + ' minutes before' : m / 60 + (m === 60 ? ' hour' : ' hours') + ' before');
  const show = remShow(me.reminders);
  return `${back('settings')}<h1>Shift reminders</h1>
    ${R.on ? '' : '<div class="hint">Shift reminders are turned off for the shop right now. A manager can turn them on in the sheet\'s Settings.</div>'}
    ${
      R.on && R.by !== 'email'
        ? pushOn_()
          ? '<div class="hint">Reminders come as a notification on this ' + deviceKind() + '.</div>'
          : `<div class="hint"><b>Turn on notifications to get your reminders</b>${R.by === 'push' ? " – they don't go by email." : '.'} <div class="btns" style="margin-top:8px"><button class="btn sm go" data-more="push">Turn on notifications</button></div></div>`
        : ''
    }
    <div class="card"><form class="stack" data-form="reminders">
      ${R.by && R.by !== 'push' ? `<label class="f">Email for reminders<input name="email" type="email" autocomplete="email" maxlength="120" value="${esc(me.email || '')}" placeholder="you@example.com"></label>` : ''}
      <div class="f" style="display:grid;gap:6px;font-size:.8rem;color:var(--muted)">When to remind me
        ${modes.map(([k, n]) => `<label class="opt"><input type="radio" name="mode" value="${k}" ${me.reminders === k ? 'checked' : ''}> ${esc(n)}</label>`).join('')}</div>
      <label class="f" data-rem="night" ${show.night ? '' : 'hidden'}>Night-before reminder at${sel('night', times(15 * 60, 23 * 60, 30), night, t12)}</label>
      <label class="f" data-rem="morning" ${show.morning ? '' : 'hidden'}>Morning reminder at${sel('morning', times(4 * 60, 12 * 60, 30), morning, t12)}<span class="sub">If your shift starts before this, you'll get the before-shift one (or none).</span></label>
      <label class="f" data-rem="before" ${show.before ? '' : 'hidden'}>How long before the shift${sel('before', [15, 30, 45, 60, 90, 120, 180, 240, 360, 480, 720], before, lead)}</label>
      <div class="btns"><button class="btn go">Save</button>${me.email && R.by && R.by !== 'push' ? '<button type="button" class="btn" data-testmail>Send me a test</button>' : ''}</div></form></div>
    ${
      cal
        ? `<h2>Put your shifts in your calendar</h2><div class="card"><div class="row" style="display:block">
      <p style="margin:0 0 10px">Your shifts show up in your phone's calendar and update by themselves, with an alert 1 hour before each one.</p>
      <div class="btns"><a class="btn go" href="${esc(webcal)}">iPhone / Mac calendar</a><button class="btn" data-copycal="${esc(cal)}">Copy link for Google Calendar</button></div>
      <details class="more" style="margin-top:10px"><summary>How to set it up</summary><div class="sub">
        <b>iPhone:</b> tap the first button, then Subscribe. To get the 1-hour alerts: Settings › Calendar › Accounts › Subscribed Calendars › this calendar › turn off <i>Remove Alerts</i>.<br>
        <b>Google Calendar:</b> copy the link, then on a computer go to calendar.google.com › Other calendars › + › From URL, and paste it. Google refreshes it every few hours, so last-minute changes can show up late – the emails are faster.<br>
        This link is private to you. If you get a new sign-in code, the old link stops working and you'll need to add it again.</div></details></div></div>`
        : ''
    }`;
}
const hm24 = (t) => {
  const m = String(t || '').match(/^(\d{1,2}):(\d{2})/);
  return m ? pad(+m[1]) + ':' + m[2] : '';
};
const remShow = (mode) => ({
  night: /Night before|^Both$/.test(mode || ''),
  morning: /Morning/.test(mode || ''),
  before: /Before shift|Both|and before/.test(mode || ''),
});
document.addEventListener('change', (e) => {
  const f = e.target.closest && e.target.closest('form[data-form=reminders]');
  if (!f || e.target.name !== 'mode') return;
  const s = remShow(e.target.value);
  f.querySelectorAll('[data-rem]').forEach((x) => {
    x.hidden = !s[x.dataset.rem];
  });
});
document.addEventListener('change', (e) => {
  const f = e.target.closest && e.target.closest('form[data-form=request]');
  if (!f) return;
  const thru = f.querySelector('[data-reqthru]'),
    until = f.elements.namedItem('until'),
    first = f.elements.namedItem('date');
  if (e.target.name === 'type' && thru) thru.hidden = e.target.value !== 'Time off';
  if (e.target.name === 'date' && until) {
    until.min = first.value;
    if (until.value && until.value < first.value) until.value = '';
  }
});
/* ----- announcements ----- */
function annRow(a) {
  return `<div class="row" style="display:block"><div style="display:flex;gap:8px;align-items:baseline"><b style="flex:1">${a.pinned ? '📌 ' : ''}${esc(a.title)}</b><span class="sub">${ago(a.posted)}</span></div>
    ${a.message ? `<div class="msg">${linkify(esc(a.message))}</div>` : ''}<div class="sub">From ${esc(a.from)}${a.mustAck ? ' · must acknowledge' : ''}</div>
    <div class="btns" style="margin-top:8px">${a.read ? '<span class="pill ok">Seen</span>' : `<button class="btn sm go" data-read="${esc(a.id)}">Got it</button>`}
      ${can('news') && a.notRead ? `<span class="sub" style="align-self:center">${a.notRead.length ? 'Not seen: ' + a.notRead.map(esc).join(', ') : 'Everyone has seen it'}</span>` : ''}
      ${can('news') ? `<button class="btn sm" data-unann="${esc(a.id)}">Remove</button>` : ''}</div></div>`;
}
function viewNews() {
  const postF = can('news')
    ? `<h2>Post an announcement</h2><div class="card"><form class="stack" data-form="announce"><label class="f">Title<input name="title" maxlength="150"></label>
      <label class="f">Message<textarea name="message" maxlength="3000"></textarea></label>
      <label style="display:flex;gap:8px;align-items:center;font-size:.9rem"><input type="checkbox" name="mustAck" ${mgr() ? 'checked' : ''} style="width:auto;min-height:0"> Everyone must read it before using the app</label>
      <label style="display:flex;gap:8px;align-items:center;font-size:.9rem"><input type="checkbox" name="pinned" style="width:auto;min-height:0"> Pin to the top</label><button class="btn go">Post</button></form></div>`
    : '';
  return `${back()}<h1>Announcements</h1><div class="card">${(data.announcements || []).map(annRow).join('') || '<div class="empty">No announcements.</div>'}</div>${postF}`;
}

/* ----- requests ----- */
/** Managers decide every request; Leads with "Approve swaps & covers" decide other people's swaps and covers. */
const swapReq = (q) => q.type === 'Swap' || q.type === 'Cover';
/** A swap that names both shifts: "Jake's Sat 6:30am–1pm ⇄ Maya's Sun 12–6pm". */
function swapLine(q) {
  const f = (id) => (data.shifts || []).find((x) => x.id === id),
    a = f(q.shift),
    b = f(q.withShift),
    who = (n) => (n === data.me.name ? 'Your' : esc(first(n)) + "'s"),
    one = (n, s) => `${who(n)} ${s ? esc(shortDay(s.date)) + ' ' + t12(s.start) + '–' + t12(s.end) : 'shift'}`;
  return `<div class="sub"><b>${one(q.from, a)}</b> ⇄ <b>${one(q.takenBy, b)}</b>${q.status === 'Approved' ? ' · on the schedule now' : ''}</div>`;
}
const canDecide = (q) => q.status === 'Pending' && q.from !== data.me.name && (mgr() || (can('swaps') && swapReq(q)));
function reqRow(q) {
  const cls = q.status === 'Approved' ? 'ok' : q.status === 'Denied' ? 'warn' : 'mute';
  return `<div class="row" style="display:block"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1">${esc(q.type)} · ${reqWhen(q)}</b><span class="pill ${cls}">${esc(q.status)}</span></div>
    <div class="sub">${(mgr() || can('swaps')) && q.from !== data.me.name ? esc(q.from) + ' · ' : ''}${esc(q.details)}${q.note ? ' — ' + esc(q.by) + ': ' + esc(q.note) : ''}</div>
    ${q.type === 'Swap' && q.withShift ? swapLine(q) : ''}
    ${q.type === 'Cover' && q.takenBy ? `<div class="sub"><b>${esc(q.takenBy)}</b> offered to take it${q.status === 'Approved' ? ' · the shift is theirs now' : ''}</div>` : ''}
    ${canDecide(q) ? `<div class="btns" style="margin-top:8px"><button class="btn sm go" data-decide="${esc(q.id)}" data-ok="1">${q.type === 'Cover' && q.takenBy && q.shift ? 'Approve · give it to ' + esc(first(q.takenBy)) : q.type === 'Swap' && q.withShift ? 'Approve · swap and publish' : 'Approve'}</button><button class="btn sm" data-decide="${esc(q.id)}" data-ok="0">Deny</button>${((n) => (n && q.type === 'Time off' ? `<span class="pill warn" style="align-self:center">Scheduled ${q.until ? n + (n > 1 ? ' shifts' : ' shift') + ' in this time' : 'that day'}</span>` : ''))(Array.from({ length: offDays(q) }, (_, k) => plus(q.date, k)).reduce((a, d) => a + shiftsOn(d).filter((s) => s.name === q.from).length, 0))}</div>` : ''}
    ${reqCanChange(q) ? `<div class="btns" style="margin-top:8px"><button class="btn sm" data-editreq="${esc(q.id)}">Edit</button><button class="btn sm" data-cancelreq="${esc(q.id)}">${q.status === 'Approved' ? 'Cancel time off' : 'Cancel request'}</button></div>` : ''}</div>`;
}
/** Your own pending or approved request that hasn't finished yet – or anyone's, for a manager. */
const reqCanChange = (q) =>
  !String(q.id).startsWith('tmp') &&
  (q.status === 'Pending' || q.status === 'Approved') &&
  (q.from === data.me.name || mgr()) &&
  (mgr() || (q.until || q.date) >= T());
function reqEditSheet() {
  const q = (data.requests || []).find((x) => x.id === sheet.id);
  if (!q) return '';
  const off = q.type === 'Time off',
    mine = q.from === data.me.name;
  return `<div class="sheet" role="dialog" aria-label="Edit request"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">Edit ${esc(q.type.toLowerCase())}</h1><button class="btn sm" data-closesheet>Close</button></div>
    ${mine ? '' : `<p class="sub" style="margin:0">${esc(q.from)}'s request</p>`}
    <form class="stack" data-form="reqedit" style="padding:0">
      <label class="f">${off ? 'First day' : 'Date'}<input name="date" type="date" ${mgr() ? '' : `min="${T()}"`} value="${esc(q.date)}"></label>
      ${off ? `<label class="f">Last day<input name="until" type="date" min="${esc(q.date)}" value="${esc(q.until || '')}"><span class="sub">Leave blank for one day.</span></label>` : ''}
      <label class="f">Details<textarea name="details" maxlength="1000">${esc(q.details)}</textarea></label>
      ${q.status === 'Approved' && mine && !mgr() ? '<p class="sub" style="margin:0">This is approved. Changing it sends it back to a manager to approve again.</p>' : ''}
      <button class="btn go">Save changes</button></form></div></div>`;
}
const DAYS_ = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};
/** Times for the availability picker: every half hour, 5am–11:30pm, plus whatever is already saved. */
function availTimes(extra) {
  const out = [];
  for (let m = 5 * 60; m <= 23 * 60 + 30; m += 30) out.push(pad(Math.floor(m / 60)) + ':' + pad(m % 60));
  extra.filter(Boolean).forEach((t) => {
    if (out.indexOf(t) < 0) out.push(t);
  });
  return out.sort();
}
/* Adding and editing a time you can't work happen in one pop-up: day, all day or the times, a note, and Save – no
   separate time pickers to open and close (the phone's own time wheel made people leave the pop-up to set the end time). */
function availEditSheet() {
  const isNew = !sheet.id,
    a = isNew
      ? { name: data.me.name, day: sheet.day || 'Mon', from: '', to: '', note: '' }
      : (data.availability || []).find((x) => x.id === sheet.id);
  if (!a) return '';
  const isDate = /^\d{4}-/.test(a.day),
    from = hm24(a.from),
    to = hm24(a.to),
    part = !!(from || to),
    times = availTimes([from, to]);
  const col = (k, cur) =>
    `<div class="tpcol"><div class="tphead">${k === 'from' ? 'Starts' : 'Ends'}</div><div class="tplist" data-tplist="${k}" role="listbox" aria-label="${k === 'from' ? 'Start time' : 'End time'}">${times.map((t) => `<button type="button" class="tpopt ${t === cur ? 'on' : ''}" data-tpick="${k}|${t}" role="option" aria-selected="${t === cur}">${t12(t)}</button>`).join('')}</div></div>`;
  return `<div class="sheet" role="dialog" aria-label="${isNew ? 'Add' : 'Edit'} a time you can't work"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">${isNew ? "Add a time you can't work" : "Edit time you can't work"}</h1><button class="btn sm" data-closesheet>Close</button></div>
    ${a.name !== data.me.name ? `<p class="sub" style="margin:0">${esc(a.name)}</p>` : ''}
    <form class="stack" data-form="availedit" style="padding:0">
      <label class="f">When<select name="day">${Object.keys(DAYS_)
        .map((x) => `<option value="${x}" ${a.day === x ? 'selected' : ''}>Every ${DAYS_[x]}</option>`)
        .join('')}<option value="date" ${isDate ? 'selected' : ''}>One date…</option></select></label>
      <label class="f" data-onlydate ${isDate ? '' : 'hidden'}>Date<input name="date" type="date" ${isNew ? `min="${T()}"` : ''} value="${isDate ? esc(a.day) : ''}"></label>
      <div class="seg" role="radiogroup" aria-label="How long"><label class="segopt"><input type="radio" name="span" value="all" ${part ? '' : 'checked'}> All day</label><label class="segopt"><input type="radio" name="span" value="part" ${part ? 'checked' : ''}> Part of the day</label></div>
      <div class="tppick" data-tppick ${part ? '' : 'hidden'}>${col('from', from)}${col('to', to)}</div>
      <input type="hidden" name="from" value="${esc(from)}"><input type="hidden" name="to" value="${esc(to)}">
      <div class="sub" data-tpsum aria-live="polite"></div>
      <label class="f">Note (optional)<input name="note" maxlength="200" value="${esc(a.note || '')}" placeholder="e.g. Class"></label>
      <div class="btns"><button class="btn go">${isNew ? 'Add' : 'Save changes'}</button>${isNew ? '<button class="btn" name="again" value="1">＋ Add &amp; add another</button>' : ''}</div></form></div></div>`;
}
/** Keep the time lists, the summary line and the end times in step with what's picked. */
function syncAvailPick(f) {
  if (!f) return;
  const part = (f.querySelector('input[name=span]:checked') || {}).value === 'part',
    from = f.elements.namedItem('from').value,
    to = f.elements.namedItem('to').value;
  const pick = f.querySelector('[data-tppick]');
  if (pick) pick.hidden = !part;
  f.querySelectorAll('[data-tpick]').forEach((b) => {
    const [k, t] = b.dataset.tpick.split('|'),
      on = (k === 'from' ? from : to) === t;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on);
    b.disabled = k === 'to' && !!from && t <= from;
  });
  const sum = f.querySelector('[data-tpsum]');
  if (sum)
    sum.textContent = !part
      ? "You can't work any time that day."
      : from && to
        ? "Can't work " + t12(from) + ' – ' + t12(to) + '.'
        : from
          ? 'Now pick when it ends.'
          : 'Pick when it starts and when it ends.';
}
function scrollAvailPick(f) {
  if (!f) return;
  f.querySelectorAll('.tplist').forEach((l) => {
    const on = l.querySelector('.tpopt.on') || l.querySelector('.tpopt:not([disabled])');
    if (on) l.scrollTop = Math.max(0, on.offsetTop - l.offsetTop - 60);
  });
}
document.addEventListener('change', (e) => {
  const f = e.target.closest && e.target.closest('form[data-form=availedit]');
  if (!f || e.target.name !== 'span') return;
  if (e.target.value === 'all') {
    f.elements.namedItem('from').value = '';
    f.elements.namedItem('to').value = '';
  }
  syncAvailPick(f);
  if (e.target.value === 'part') scrollAvailPick(f);
});
/** Open shifts: cover requests from others that anyone can offer to take. */
function openShiftRow(q) {
  const s = (data.shifts || []).find((x) => x.id === q.shift),
    mineOffer = q.takenBy === data.me.name;
  return `<div class="row"><div class="txt"><b>${esc(shortDay(q.date))}${s ? ' · ' + t12(s.start) + '–' + t12(s.end) : ''}</b><div class="sub">${esc(first(q.from))}'s shift${s && s.position ? ' · ' + esc(s.position) : ''}${q.details ? ' · ' + esc(q.details) : ''}</div>${q.takenBy ? `<div class="sub">${mineOffer ? 'You offered to take it · waiting on a manager' : esc(first(q.takenBy)) + ' offered to take it'}</div>` : ''}</div>
    ${q.from === data.me.name || mgr() ? '' : mineOffer ? `<button class="btn sm" data-takeshift="${esc(q.id)}" data-undo="1">Withdraw</button>` : q.takenBy ? '' : `<button class="btn sm go" data-takeshift="${esc(q.id)}">I can take it</button>`}</div>`;
}
function viewRequests() {
  const all = (data.requests || []).filter((q) => q.status !== 'Cancelled'),
    pend = all.filter(canDecide),
    decider = mgr() || can('swaps');
  const open = all.filter((q) => q.type === 'Cover' && q.status === 'Pending' && q.date >= T() && q.from !== data.me.name && !mgr());
  const myShifts = (data.shifts || []).map(pubView).filter((x) => x && x.name === data.me.name && x.date >= T()).slice(0, 20);
  const swapOk = Number(data.version) >= 5.39,
    theirShifts = swapOk ? (data.shifts || []).map(pubView).filter((x) => x && x.name !== data.me.name && x.date >= T() && (data.people || []).some((u) => u.name === x.name)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 60) : [];
  const pre = reqPre && myShifts.find((x) => x.id === reqPre),
    preType = pre ? (swapOk ? 'Swap' : 'Cover') : '';
  const mine = all.filter((q) => q.from === data.me.name),
    others = all.filter((q) => q.status !== 'Pending' && q.from !== data.me.name && (mgr() || (can('swaps') && swapReq(q))));
  const P = phm() && decider ? [['wait', 'Waiting', pend.length + open.length], ['new', 'New'], ['mine', 'Yours'], ['done', 'Decided']] : null,
    at = P && pgAt('requests', P),
    show = (k) => !P || at === k;
  return `${back()}<h1>Requests</h1>${P ? pgSeg('requests', P) : ''}
    ${decider && show('wait') ? `<h2>Waiting for you</h2><div class="card">${pend.map(reqRow).join('') || '<div class="empty">All caught up. Nothing to approve.</div>'}</div>${mgr() ? '' : '<p class="sub" style="margin:-4px 4px 10px">You can approve swaps and covers. Time off goes to a manager, and managers hear about each one you decide.</p>'}` : ''}
    ${open.length && show('wait') ? `<h2>Open shifts</h2><div class="card">${open.map(openShiftRow).join('')}</div>` : ''}
    ${show('new') ? `<h2>New request</h2><div class="card"><form class="stack" data-form="request">
      <label class="f">What<select name="type"><option>Time off</option><option ${preType === 'Swap' ? 'selected' : ''} value="Swap">Swap (trade shifts with someone)</option><option value="Cover" ${preType === 'Cover' ? 'selected' : ''}>Cover (post my shift for pickup)</option></select></label>
      ${myShifts.length ? `<label class="f" data-reqshift ${preType ? '' : 'hidden'}>Your shift<select name="shift"><option value="">Pick a shift</option>${myShifts.map((x) => `<option value="${esc(x.id)}" data-date="${esc(x.date)}" ${pre && pre.id === x.id ? 'selected' : ''}>${esc(shortDay(x.date))} · ${t12(x.start)}–${t12(x.end)}</option>`).join('')}</select></label>` : ''}
      ${swapOk ? `<label class="f" data-reqwith ${preType === 'Swap' ? '' : 'hidden'}>Swap for<select name="withShift"><option value="">Pick their shift</option>${theirShifts.map((x) => `<option value="${esc(x.id)}">${esc(first(x.name))} · ${esc(shortDay(x.date))} · ${t12(x.start)}–${t12(x.end)}</option>`).join('')}</select><span class="sub">When it's approved, the schedule updates and both of you are told. Check with them first.</span></label>` : ''}
      <label class="f" data-reqdate ${pre ? 'hidden' : ''}>First day<input name="date" type="date" min="${T()}" value="${pre ? pre.date : plus(T(), 1)}"></label>
      <label class="f" data-reqthru ${preType ? 'hidden' : ''}>Last day<input name="until" type="date" min="${T()}"><span class="sub">Leave blank for one day.</span></label>
      <label class="f">Details<textarea name="details" maxlength="1000" placeholder="Anything a manager should know (optional for swaps and covers)"></textarea></label><button class="btn go">${mgr() ? 'Send' : 'Send to managers'}</button>${mgr() ? '<p class="sub">Your own time off is approved right away.</p>' : ''}</form></div>` : ''}
    ${show('mine') ? `<h2>Yours</h2><div class="card">${mine.map(reqRow).join('') || `<div class="empty">Nothing yet. Need a day off, a swap, or someone to cover? Use ${P ? 'New' : 'the form above'}.</div>`}</div>` : ''}
    ${(P ? at === 'done' : others.length) ? `<h2>Recently decided</h2><div class="card">${others.map(reqRow).join('') || '<div class="empty">Nothing decided in the last two weeks.</div>'}</div>` : ''}
    <p class="sub">Regular times you can't work go under <button class="lnk" data-more="avail">Availability</button>.</p>`;
}

/* ----- recipes: the in-app recipe book (Recipes tab in the sheet; costs for managers from the COGS calculators) ----- */
let recSel = '',
  recKind = load('pt-reckind') || 'Drink',
  recScale = 1,
  recEdit = '', // '' | 'new' | a recipe id: managers editing in the app
  recNextCat = '', // "Add & add another": the next new recipe starts in the same category
  recCost = null,
  recCostBusy = false,
  wakeLock = null;
const RECIPES = () => data.recipes || [];
/** The espresso dose in grams from the shop's "Espresso" drink recipe ("18g espresso" in its ingredients), or ''. */
const espDose = () => {
  const r = RECIPES().find((x) => x.type === 'Drink' && /^espresso$/i.test(x.name));
  return ((r && [].concat(r.ing || []).join('\n').match(/([\d.]+)\s*g\s+espresso/i)) || [])[1] || '';
};
const canEditRec = () => mgr() && Number(data.version) >= 5.05;
const rnorm = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
const rbase = (s) =>
  rnorm(s)
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .trim();
const recById = (id) => RECIPES().find((r) => r.id === id);
// "2,000g coffee" → ["2,000g", "coffee"]; "Espresso shot" → ["", "Espresso shot"]
const AMT_RE =
  /^([~≈]?\s*(?:about\s+)?[\d½¼¾⅓⅔⅛][\d.,/½¼¾⅓⅔⅛]*(?:\s*[-–]\s*[\d.,/½¼¾⅓⅔⅛]+)?\s*(?:fl\.?\s?oz|kg|g|ml|l|oz|lb|gal|qt|quarts?|cups?|tsp|tbsp|drops?|shakes?|pumps?|shots?|sticks?|packs?|bottles?)?\.?)(?=\s|$)\s*(.*)$/i;
const splitAmt = (line) => {
  const m = String(line).match(AMT_RE);
  return m && m[2] ? [m[1].trim(), m[2]] : ['', line];
};
const FRAC = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };
/** Multiply the numbers in an amount ("2,000g" ×2 → "4,000g", "½ gal" ×3 → "1.5 gal"). */
function scaleAmt(a, k) {
  if (k === 1 || !a) return a;
  return a.replace(/(\d[\d,]*(?:\.\d+)?(?:\s*\/\s*\d+)?|\d*[½¼¾⅓⅔⅛])/g, (t) => {
    let v;
    if (/\//.test(t)) {
      const [x, y] = t.split('/').map((z) => Number(z.replace(/,/g, '')));
      v = x / y;
    } else {
      const f = t.slice(-1) in FRAC ? FRAC[t.slice(-1)] : 0;
      v = (Number((f ? t.slice(0, -1) : t).replace(/,/g, '')) || 0) + f;
    }
    v *= k;
    return v >= 100
      ? Math.round(v).toLocaleString('en-US')
      : v >= 10
        ? String(Math.round(v * 10) / 10)
        : String(Math.round(v * 100) / 100);
  });
}
const rmoney = (n, d) => (n == null ? '—' : '$' + Number(n).toFixed(d == null ? 2 : d));
async function loadRecCost(force) {
  if (!mgr() || recCostBusy || (!force && recCost && Date.now() - recCost.at < 600000)) return;
  recCostBusy = true;
  try {
    recCost = await post({ fn: 'recipeCosts', token: TOKEN });
    recCost.at = Date.now();
  } catch (e) {
    recCost = { menu: [], prep: [], errs: [String(e.message || e)], at: Date.now() };
  }
  recCostBusy = false;
  if (recSel || isRecView()) render();
}
/** The COGS rows for a recipe: names in its COGS column, else the same name (sizes in brackets ignored). */
function recCosts(r) {
  if (!recCost) return null;
  const pool = r.type === 'Prep' ? recCost.prep || [] : recCost.menu || [],
    names = r.cogs ? r.cogs.split('|').map(rnorm).filter(Boolean) : [rnorm(r.name)];
  let hits = pool.filter((x) => names.indexOf(rnorm(x.item)) >= 0);
  if (!hits.length && !r.cogs) hits = pool.filter((x) => rbase(x.item) === rnorm(r.name));
  return hits;
}
/** Where the recipe book opens: the shop iPad's recipe tab, or More › Recipes. */
function recHome(r) {
  if (shop() && r && r.type === 'Drink' && barTab()) return ['bar', ''];
  if (shop()) return [shopPrepRec() || 'recipes', ''];
  return mainTabs().some((t) => t[0] === 'recipes') ? ['recipes', ''] : ['more', 'recipes'];
}
const isRecView = () =>
  (tab === 'more' && moreView === 'recipes') ||
  tab === 'bar' ||
  tab === 'recipes' ||
  (/^res:/.test(tab) && /recipe/i.test(tab) && RECIPES().length > 0);
const recFavs = () => {
  try {
    return JSON.parse(load('pt-recfav') || '[]');
  } catch (e) {
    return [];
  }
};
const recRecent = () => {
  try {
    return JSON.parse(load('pt-recrecent') || '[]');
  } catch (e) {
    return [];
  }
};
let barMode = load('pt-barmode') === '1';
function openRecipe(id) {
  const r = recById(id);
  if (!r) return;
  save('pt-recrecent', JSON.stringify([id].concat(recRecent().filter((x) => x !== id)).slice(0, 8)));
  if (!isRecView() || (shop() && (tab === 'bar') !== (r.type === 'Drink'))) {
    const [t, mv] = recHome(r);
    tab = t;
    moreView = mv;
    sheet = null;
    stopChat();
  }
  recSel = id;
  recKind = r.type;
  recScale = 1;
  window.scrollTo(0, 0);
  render();
  loadRecCost();
}
/** A prep item's recipe: the one it was picked from, else the one its name says ("Batch cold brew" → Cold Brew). */
function recipeFor(text, picked) {
  if (picked) {
    const r = RECIPES().find((y) => y.type === 'Prep' && rnorm(y.name) === rnorm(picked));
    if (r) return r;
  }
  const t = rnorm(text);
  if (!t) return null;
  return RECIPES().find((r) => r.type === 'Prep' && rbase(r.name).length >= 4 && t.indexOf(rbase(r.name)) >= 0) || null;
}
/* ----- recipe step counter: a step ending in [count: 10 × ½ gal] gets a tap counter (it survives the phone sleeping) ----- */
const CNT_RE = /\s*\[count:\s*(\d+)\s*[×x*]\s*([^\]]+)\]\s*$/i;
const cntAll = () => {
  try {
    const o = JSON.parse(load('pt-reccnt') || '{}'),
      fresh = {};
    Object.keys(o).forEach((k) => Date.now() - o[k].at < 12 * 36e5 && (fresh[k] = o[k]));
    return fresh;
  } catch (_) {
    return {};
  }
};
const cntSub = (n, unit) => (n ? esc(scaleAmt(unit, n)) + ' in' : 'Tap after each pour');
function cntHtml(r, si, base, unit, prep) {
  const max = Math.max(1, Math.round(base * (prep ? recScale : 1))),
    key = r.id + '|' + si + '|' + max,
    n = Math.min(max, (cntAll()[key] || {}).n || 0);
  return `<div class="rc-cnt ${n >= max ? 'full' : ''}" data-cntkey="${esc(key)}" data-cntmax="${max}" data-cntunit="${esc(unit)}">
    <button class="btn" data-cnt="-1" aria-label="Take one back" ${n ? '' : 'disabled'}>−</button>
    <div class="rc-cnt-mid"><b class="rc-cnt-n">${n} of ${max}</b><div class="sub rc-cnt-sub">${cntSub(n, unit)}</div>
      <div class="rc-cnt-dots" aria-hidden="true">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div>
    <button class="btn go" data-cnt="1" ${n >= max ? 'disabled' : ''}>+ ${esc(unit)}</button></div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-cnt]');
  if (!b) return;
  const box = b.closest('.rc-cnt'),
    key = box.dataset.cntkey,
    max = Number(box.dataset.cntmax),
    unit = box.dataset.cntunit,
    all = cntAll();
  const n = Math.max(0, Math.min(max, ((all[key] || {}).n || 0) + Number(b.dataset.cnt)));
  if (n) all[key] = { n, at: Date.now() };
  else delete all[key];
  save('pt-reccnt', JSON.stringify(all));
  if (navigator.vibrate) navigator.vibrate(n >= max ? [20, 60, 20] : 10);
  box.querySelector('.rc-cnt-n').textContent = n + ' of ' + max;
  box.querySelector('.rc-cnt-sub').innerHTML = cntSub(n, unit);
  box.querySelectorAll('.rc-cnt-dots i').forEach((d, i) => d.classList.toggle('on', i < n));
  box.querySelector('[data-cnt="-1"]').disabled = !n;
  box.querySelector('[data-cnt="1"]').disabled = n >= max;
  box.classList.toggle('full', n >= max);
  const step = box.parentNode.querySelector('.rc-step');
  if (step && (n >= max) !== step.classList.contains('on')) {
    step.classList.toggle('on', n >= max);
    recStepsReady();
  }
  if (n >= max) toast('Full · ' + max + ' × ' + unit);
});
/** Where a recipe was opened from, so finishing its steps can go back to that checklist task. */
let RECFROM = null;
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest && e.target.closest('[data-recfrom]');
    if (b) RECFROM = { id: b.dataset.recipe, list: b.dataset.recfrom, task: b.dataset.rectask };
    else if (e.target.closest && e.target.closest('[data-recipe], [data-recback]')) RECFROM = null;
  },
  true
);
/** After a step is ticked: when every step is done, go back to the checklist (if it came from one) or point at the tick-off card. */
function recStepsReady() {
  const all = [...document.querySelectorAll('.rc-step')],
    ready = all.length > 0 && all.every((x) => x.classList.contains('on')),
    card = $('#rc-prep');
  if (ready && RECFROM && RECFROM.id === recSel) {
    const go = RECFROM;
    RECFROM = null;
    toast('All steps done · check it off');
    setTimeout(() => {
      if (recSel !== go.id) return;
      recSel = '';
      listTab = go.list;
      tab = 'lists';
      save('pt-tab', tab);
      render();
      const row = [...document.querySelectorAll('[data-check]')].find((x) => x.dataset.check === go.task);
      const r = row && row.closest('.row');
      if (r) {
        r.scrollIntoView({ block: 'center' });
        r.classList.add('ckflash');
      }
    }, 900);
    return;
  }
  if (card) {
    card.classList.toggle('ready', ready);
    const q = card.querySelector('.rc-prep-q');
    if (q) {
      q.dataset.label = q.dataset.label || q.textContent;
      q.textContent = ready ? 'All done — tick it off?' : q.dataset.label;
    }
    if (ready) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
/** The prep recipe a checklist task is about: "Batch matcha" finds "Batched Matcha" (every word of the recipe's name, ignoring -s/-ed/-ing). */
const rstem = (w) => w.replace(/(ing|ed|es|s)$/, '');
const rwords = (t) =>
  rnorm(t)
    .replace(/[^a-z0-9' ]/g, ' ')
    .split(' ')
    .filter((w) => w.length >= 3)
    .map(rstem);
function recipeForTask(task) {
  if (!on('recipes')) return null;
  const direct = recipeFor(task);
  if (direct) return direct;
  const have = new Set(rwords(task));
  return (
    RECIPES().find((r) => {
      if (r.type !== 'Prep') return false;
      const ws = rwords(rbase(r.name));
      return ws.length && ws.every((w) => have.has(w));
    }) || null
  );
}
/** Keep the screen on while a recipe is open (someone is following it with their hands full). */
function syncWake() {
  const want = (!!recSel || barMode || tab === 'bar') && isRecView() && !document.hidden; // bar mode keeps the whole recipe book awake
  try {
    if (want && !wakeLock && navigator.wakeLock)
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          wakeLock = l;
          l.addEventListener('release', () => (wakeLock = null));
        })
        .catch(() => {});
    if (!want && wakeLock) {
      wakeLock.release().catch(() => {});
      wakeLock = null;
    }
  } catch (_) {}
}
document.addEventListener('visibilitychange', syncWake);
function viewRecipes(o) {
  o = o || {};
  if (o.prepOnly === undefined) o.prepOnly = !o.drinksOnly && shop() && barTab(); // iPad: drinks live on the Bar tab
  const rs = RECIPES();
  if (recEdit && canEditRec()) return viewRecipeEdit(recEdit === 'new' ? null : recById(recEdit), o);
  recEdit = '';
  if (recSel && recById(recSel)) return viewRecipe(recById(recSel), o);
  recSel = '';
  if (mgr()) loadRecCost();
  const head = `${o.back || ''}<div class="rb-hero"><div class="rb-mark" aria-hidden="true"></div><div><div class="rb-eye">${esc(brand().company)}</div><h1>${esc(o.prepOnly && (!o.title || /^recipes?$/i.test(o.title)) ? 'Prep recipes' : o.title && !/^recipes?$/i.test(o.title) ? o.title : 'Recipe Book')}</h1><div class="rb-sub">${[!o.prepOnly && rs.filter((r) => r.type === 'Drink').length + ' drinks', !o.drinksOnly && rs.filter((r) => r.type === 'Prep').length + ' prep'].filter(Boolean).join(' · ')}</div></div></div>`;
  const docs = (o.docs || []).length ? `<h2>Documents</h2><div class="card">${o.docs.map(resRow).join('')}</div>` : '';
  if (!rs.length)
    return `${head}<div class="card"><div class="empty">${
      Number(data.version) < 5.04
        ? "The recipe book needs the server update (Code.gs 5.04) in this location's sheet."
        : mgr()
          ? 'No recipes yet. Add one here, or on the <b>Recipes</b> tab in the sheet.'
          : 'No recipes yet. Ask a manager to add the menu to the app.'
    }</div>${canEditRec() ? '<div class="btns" style="padding:0 14px 14px"><button class="btn go" data-recedit="new">+ Add a recipe</button></div>' : ''}${mgr() && data.recipeSheet ? `<div class="btns" style="padding:0 14px 14px"><a class="btn" href="${esc(data.recipeSheet)}" target="_blank" rel="noopener">Open the Recipes tab ↗</a></div>` : ''}</div>${docs}`;
  const only = o.drinksOnly ? 'Drink' : o.prepOnly ? 'Prep' : '';
  const kinds = ['Drink', 'Prep'].filter((k) => (!only || k === only) && rs.some((r) => r.type === k));
  if (kinds.indexOf(recKind) < 0) recKind = kinds[0];
  const pct = (r) => {
    const h = mgr() && r.type === 'Drink' && recCosts(r);
    const x = h && h.find((y) => y.pct != null);
    return x ? `<span class="rb-pct ${/over/i.test(x.status) ? 'over' : ''}">${Math.round(x.pct)}%</span>` : '';
  };
  const card = (r) =>
    `<button class="rb-card${pct(r) ? ' has-pct' : ''}" data-recipe="${esc(r.id)}" data-kind="${r.type}" data-q="${esc(rnorm([r.name, r.cat, r.ing.join(' ')].join(' ')))}"><b>${esc(r.name)}</b>${pct(r)}<small>${r.hidden ? '<span class="pill mute">Hidden</span> ' : ''}${esc(r.size || r.serve || '')}</small></button>`;
  const sections = kinds
    .map((k) => {
      const cats = [...new Set(rs.filter((r) => r.type === k).map((r) => r.cat || 'Other'))];
      return cats
        .map(
          (c) =>
            `<section class="rb-cat" data-kind="${k}" ${k === recKind ? '' : 'hidden'}><h2>${esc(c)}</h2><div class="rb-grid">${rs
              .filter((r) => r.type === k && (r.cat || 'Other') === c)
              .map(card)
              .join('')}</div></section>`
        )
        .join('');
    })
    .join('');
  const favs = recFavs()
      .map(recById)
      .filter((r) => r && (!only || r.type === only)),
    recent = recRecent()
      .map(recById)
      .filter((r) => r && favs.indexOf(r) < 0 && (!only || r.type === only))
      .slice(0, 6);
  const quick = favs.length || recent.length
    ? `${favs.length ? `<section class="rb-cat"><h2>★ Favorites</h2><div class="rb-grid">${favs.map(card).join('')}</div></section>` : ''}${recent.length ? `<section class="rb-cat"><h2>Recent</h2><div class="rb-grid">${recent.map(card).join('')}</div></section>` : ''}`
    : '';
  return `${head}
    ${o.top || ''}<div class="rb-tools">${only ? '' : `<button class="btn sm ${barMode ? 'go' : ''}" data-barmode aria-pressed="${barMode}">Bar mode ${barMode ? 'on' : 'off'}</button>`}${kinds.length > 1 ? `<div class="seg" role="tablist">${kinds.map((k) => `<button data-reckind="${k}" aria-pressed="${k === recKind}">${k === 'Drink' ? 'Drinks' : 'Prep'}</button>`).join('')}</div>` : ''}
    <input type="search" class="rb-search" data-recsearch placeholder="Search recipes or ingredients" autocomplete="off" aria-label="Search recipes">${canEditRec() ? '<button class="btn go" data-recedit="new">+ Add recipe</button>' : ''}</div>
    <div class="rb-none sub" hidden>No recipe matches that.</div>
    ${quick}${sections}${docs}
    ${mgr() ? `<p class="sub">Recipes live on the Recipes tab in the sheet${data.recipeSheet ? ` (<a href="${esc(data.recipeSheet)}" target="_blank" rel="noopener">open it</a>)` : ''}. ${canEditRec() ? 'Edit them here or there; edits made here show for everyone straight away, edits in the sheet within a few minutes.' : 'Edits show up here within a few minutes.'}${recCost && recCost.errs && recCost.errs.length ? ' Costs: ' + esc(recCost.errs.join(' · ')) : ''}</p>` : ''}`;
}
/** Managers: add or change a recipe in the app. Saves to the same Recipes tab row the sheet shows. */
function viewRecipeEdit(r, o) {
  const x = r || {
    name: '',
    type: recKind || 'Drink',
    cat: recNextCat,
    size: '',
    serve: '',
    keeps: '',
    ing: [],
    steps: [],
    notes: '',
    tier: 'Everyone',
    cogs: '',
    order: '',
  };
  const cats = [
    ...new Set(
      RECIPES()
        .map((y) => y.cat)
        .filter(Boolean)
    ),
  ].sort();
  const cogsNames = recCost ? (x.type === 'Prep' ? recCost.prep : recCost.menu).map((y) => y.item) : [];
  const f = (label, name, val, extra) =>
    `<label class="f">${label}<input name="${name}" value="${esc(val || '')}" ${extra || ''}></label>`;
  return `<button class="btn sm" data-reccancel style="margin-bottom:8px">‹ ${r ? 'Back to the recipe' : 'Recipes'}</button>
    <h1>${r ? 'Edit recipe' : 'New recipe'}</h1>
    <form class="card stack rc-form" data-form="recipe" data-id="${esc(r ? r.id : 'new')}" style="padding:14px" autocomplete="off">
      ${f('Name', 'name', x.name, 'maxlength="120" required placeholder="e.g. Vanilla Latte"')}
      <div class="f">Type<div class="seg" role="radiogroup">${['Drink', 'Prep']
        .map(
          (k) =>
            `<label class="segopt"><input type="radio" name="type" value="${k}" ${x.type === k ? 'checked' : ''}> ${k === 'Drink' ? 'Drink' : 'Prep'}</label>`
        )
        .join('')}</div></div>
      ${f('Category', 'cat', x.cat, 'maxlength="60" list="rec-cats" placeholder="e.g. Flavored Lattes"')}
      <datalist id="rec-cats">${cats.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
      <div class="rc-two">${f('Size or yield', 'size', x.size, 'maxlength="80" placeholder="e.g. 12oz hot · 16oz iced"')}${f('Serve in / store in', 'serve', x.serve, 'maxlength="80" placeholder="e.g. Latte mug"')}</div>
      ${f('Keeps for (prep)', 'keeps', x.keeps, 'maxlength="60" placeholder="e.g. 24 hours, fridge"')}
      <label class="f">Ingredients<span class="sub">One per line, amount first (“32g vanilla syrup”). A line ending in : is a heading. Amounts are what the batch buttons multiply.</span><textarea name="ing" rows="${Math.max(5, x.ing.length + 1)}" maxlength="5000">${esc(x.ing.join('\n'))}</textarea></label>
      <label class="f">Steps<span class="sub">One per line, in order; the app numbers them. Start a line with ! for a red warning.</span><textarea name="steps" rows="${Math.max(5, x.steps.length + 1)}" maxlength="8000">${esc(x.steps.join('\n'))}</textarea></label>
      <label class="f">Good to know<span class="sub">Optional. Tips, when to make it, how long it keeps.</span><textarea name="notes" rows="3" maxlength="2000">${esc(x.notes)}</textarea></label>
      <label class="f">Who sees it<select name="tier">${['Everyone', 'Leads and managers', 'Managers']
        .map((t) => `<option ${t === (x.tier || 'Everyone') ? 'selected' : ''}>${t}</option>`)
        .join('')}</select></label>
      ${f('COGS name', 'cogs', x.cogs, `maxlength="400" list="rec-cogs" placeholder="Blank = same as the name"`)}
      <datalist id="rec-cogs">${cogsNames.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
      <p class="sub" style="margin:-6px 0 0">Its name in the COGS sheet, for costs. Several (hot and iced, say) go with | between them.</p>
      ${r ? f('Order in the book', 'order', x.order, 'type="number" inputmode="numeric" min="0" step="1"') : ''}
      <div class="btns"><button class="btn go">${r ? 'Save changes' : 'Add recipe'}</button>${r ? '' : '<button class="btn" name="again" value="1">＋ Add &amp; add another</button>'}<button type="button" class="btn" data-reccancel>Cancel</button></div>
    </form>
    ${
      r
        ? `<div class="card"><div class="row"><div class="txt"><b>${r.hidden ? 'Hidden from the team' : 'Hide from the team'}</b><div class="sub">${r.hidden ? 'Only managers see it. Show it to bring it back.' : 'Keeps the recipe for later (a seasonal drink, say) but takes it out of everyone else’s book.'}</div></div><button class="btn sm" data-recshow="${esc(r.id)}" data-on="${r.hidden ? 1 : 0}">${r.hidden ? 'Show it' : 'Hide it'}</button></div>
          <div class="row"><div class="txt"><b>Delete</b><div class="sub">Removes its row from the sheet for good.</div></div><button class="btn sm warn" data-recdel="${esc(r.id)}">Delete</button></div></div>`
        : ''
    }`;
}
/** Open prep items for this recipe: tick them off from here once it's made. */
function recPrepCard(r) {
  if (r.type !== 'Prep') return '';
  const xs = (data.prep || []).filter((x) => !x.doneAt && !/^tmp/.test(x.id) && recipeFor(x.item, x.recipe) === r);
  const ck = [];
  (data.checklists || []).forEach((c) =>
    (c.items || []).forEach((i) => {
      const k = 'c|' + c.list + '|' + i.task;
      if (!(busy[k] !== undefined ? busy[k] : !!i.by) && recipeForTask(i.task) === r) ck.push({ c, i });
    })
  );
  if (!xs.length && !ck.length) return '';
  return `<section class="rc-prep" id="rc-prep"><h2 class="rc-h"><span class="rc-prep-q">${xs.length ? 'On the prep list' : "On today's checklist"}</span></h2>
    ${xs
      .map(
        (x) =>
          `<div class="rc-prow"><div class="txt"><b>${esc(x.item)}</b><div class="sub">For ${esc(x.label || 'next shift')}${x.details ? ' · ' + esc(x.details) : ''}</div></div><button class="btn go sm" data-prepdone="${esc(x.id)}" data-on="0">Mark done</button></div>`
      )
      .join('')}${ck
      .map(
        ({ c, i }) =>
          `<div class="rc-prow"><div class="txt"><b>${esc(i.task)}</b><div class="sub">${esc(c.list)} checklist</div></div><button class="btn go sm" data-recck="${esc(c.list)}" data-task="${esc(i.task)}">Mark done</button></div>`
      )
      .join('')}</section>`;
}
function recCostCard(r) {
  if (!mgr()) return '';
  if (!recCost) return `<div class="rc-cost"><span class="sub">Loading costs…</span></div>`;
  const hits = recCosts(r);
  if (!hits.length)
    return `<div class="rc-cost"><span class="sub">Not found in the ${r.type === 'Prep' ? 'Prep' : 'Menu'} COGS sheet${r.cogs ? ' under “' + esc(r.cogs) + '”' : ''}. Put its name from that sheet in the COGS name column.</span></div>`;
  if (r.type === 'Prep')
    return `<div class="rc-cost">${hits
      .map(
        (x) =>
          `<div class="rc-crow"><span><b>${rmoney(x.batch == null ? null : x.batch * recScale)}</b><small>batch${recScale !== 1 ? ' ×' + recScale : ''}</small></span><span><b>${rmoney(x.perOz, 3)}</b><small>per fl oz</small></span><span><b>${x.yieldOz == null ? '—' : Math.round(x.yieldOz * recScale)}</b><small>fl oz</small></span></div>`
      )
      .join('')}</div>`;
  return `<div class="rc-cost">${hits
    .map(
      (x) =>
        `<div class="rc-crow">${hits.length > 1 ? `<i>${esc(x.item)}</i>` : ''}<span><b>${rmoney(x.cost)}</b><small>cost</small></span><span><b>${rmoney(x.price)}</b><small>price</small></span><span class="${/over/i.test(x.status) ? 'over' : ''}"><b>${x.pct == null ? '—' : Math.round(x.pct * 10) / 10 + '%'}</b><small>${esc(x.status || 'COGS')}</small></span></div>`
    )
    .join('')}</div>`;
}
function viewRecipe(r, o) {
  if (mgr()) loadRecCost();
  const prep = r.type === 'Prep';
  const chips = [
    r.size && ['Yield', r.size].map(esc),
    r.serve && [prep ? 'Store in' : 'Serve in', r.serve].map(esc),
    r.keeps && ['Keeps', r.keeps].map(esc),
  ].filter(Boolean);
  const ing = r.ing
    .map((l) => {
      if (/:\s*$/.test(l)) return `<li class="rc-sub">${esc(l.replace(/:\s*$/, ''))}</li>`;
      const [a, t] = splitAmt(l);
      // a measured amount in brackets scales too: "milk (3 gal)" ×2 → "milk (6 gal)"; "(~2-inch)" is left alone
      const t2 =
        prep && recScale !== 1
          ? t.replace(
              /\(([~≈]?\s*[\d½¼¾⅓⅔⅛][\d.,/½¼¾⅓⅔⅛]*\s*(?:fl\.?\s?oz|gal|qt|quarts?|oz|lb|kg|g|ml|l)\b[^)]*)\)/gi,
              (m, x) => '(' + scaleAmt(x, recScale) + ')'
            )
          : t;
      return `<li><b class="amt">${esc(prep ? scaleAmt(a, recScale) : a)}</b><span>${esc(t2)}</span></li>`;
    })
    .join('');
  let n = 0;
  const steps = r.steps
    .map((l, si) => {
      if (/^!/.test(l)) return `<li class="rc-warn"><span class="n" aria-hidden="true">!</span><p>${esc(l.replace(/^!\s*/, ''))}</p></li>`;
      const m = l.match(CNT_RE),
        txt = m ? l.replace(CNT_RE, '').trim() : l;
      return `<li><button class="rc-step" data-recstep><span class="n">${++n}</span><p>${esc(txt)}</p></button>${m ? cntHtml(r, si, Number(m[1]), m[2].trim(), prep) : ''}</li>`;
    })
    .join('');
  const sib = RECIPES().filter((x) => x.type === r.type && (x.cat || 'Other') === (r.cat || 'Other')),
    at = sib.indexOf(r),
    prev = sib[at - 1],
    next = sib[at + 1],
    fav = recFavs().indexOf(r.id) >= 0;
  return `<div class="rc-nav"><button class="btn sm" data-recback>‹ ${esc(o && o.title && !/^recipes?$/i.test(o.title) ? o.title : 'Recipes')}</button><span style="flex:1"></span>
    <button class="btn sm" data-recfav="${esc(r.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove from favorites' : 'Add to favorites'}">${fav ? '★' : '☆'}</button>
    ${prev ? `<button class="btn sm" data-recipe="${esc(prev.id)}" data-swipe="prev" aria-label="Previous: ${esc(prev.name)}">‹</button>` : ''}${next ? `<button class="btn sm" data-recipe="${esc(next.id)}" data-swipe="next" aria-label="Next: ${esc(next.name)}">›</button>` : ''}</div>
    ${r.hidden ? `<div class="card rc-hidden"><div class="row"><div class="txt"><b>Hidden from the team</b><div class="sub">Only managers can see this recipe.</div></div>${canEditRec() ? `<button class="btn sm" data-recshow="${esc(r.id)}" data-on="1">Show it</button>` : ''}</div></div>` : ''}
    <article class="rc ${prep ? 'prep' : 'drink'}">
      <header class="rc-head"><div class="rc-brand"><img src="${esc(brand().mark)}" alt=""><span>${esc(brand().name)}${r.cat ? ' · ' + esc(r.cat) : ''}</span></div>
        <h1 class="rc-title">${esc(r.name)}</h1>
        ${chips.length ? `<div class="rc-meta">${chips.map(([k, v]) => `<span><small>${k}</small>${v}</span>`).join('')}</div>` : ''}
      </header>
      ${recCostCard(r)}
      ${prep && r.ing.some((l) => splitAmt(l)[0]) ? `<div class="rc-scale"><span class="sub">Batch</span><div class="seg">${[0.5, 1, 2, 3].map((k) => `<button data-recscale="${k}" aria-pressed="${k === recScale}">${k === 0.5 ? '½' : k}×</button>`).join('')}</div></div>` : ''}
      ${ing ? `<section><h2 class="rc-h">Ingredients${prep && recScale !== 1 ? ` <span class="pill">${recScale === 0.5 ? '½' : recScale}× batch</span>` : ''}</h2><ul class="rc-ing">${ing}</ul></section>` : ''}
      ${steps ? `<section><h2 class="rc-h">${prep ? 'Method' : 'Build'}</h2><ol class="rc-steps">${steps}</ol>${n > 1 ? '<p class="sub rc-hint">Tap a step to tick it off.</p>' : ''}</section>` : ''}
      ${recPrepCard(r)}
      ${r.notes ? `<section class="rc-note"><h2 class="rc-h">Good to know</h2><p>${linkify(esc(r.notes)).replace(/\n/g, '<br>')}</p></section>` : ''}
      <footer class="rc-foot"><span class="rc-branch" aria-hidden="true"></span>${esc(brand().company)}</footer>
    </article>
    ${
      mgr()
        ? `<div class="btns">${canEditRec() ? `<button class="btn go" data-recedit="${esc(r.id)}">Edit recipe</button><button class="btn" data-recedit="new">＋ Add another recipe</button>` : ''}${data.recipeSheet && r.row ? `<a class="btn" href="${esc(data.recipeSheet)}&range=A${r.row}" target="_blank" rel="noopener">Open in the sheet ↗</a>` : ''}</div>`
        : ''
    }`;
}
document.addEventListener('input', (e) => {
  const q = e.target.closest && e.target.closest('[data-recsearch]');
  if (!q) return;
  const t = rnorm(q.value),
    root = q.closest('#main') || document;
  let any = false;
  root.querySelectorAll('.rb-cat').forEach((sec) => {
    let shown = 0;
    sec.querySelectorAll('.rb-card').forEach((c) => {
      const ok = t ? c.dataset.q.indexOf(t) >= 0 : c.dataset.kind === recKind;
      c.hidden = !ok;
      if (ok) shown++;
    });
    sec.hidden = t ? !shown : sec.dataset.kind !== recKind;
    if (shown && !sec.hidden) any = true;
  });
  const none = root.querySelector('.rb-none');
  if (none) none.hidden = any || !t;
});

/* ----- resources (in-app PDFs) ----- */
const opensIn = (u) =>
  /\/spreadsheets\//.test(u)
    ? '<div class="sub">Opens in Google Sheets</div>'
    : /\/document\//.test(u)
      ? '<div class="sub">Opens in Google Docs</div>'
      : /drive\.google\.com/.test(u)
        ? '<div class="sub">Opens in Google Drive</div>'
        : '';

/* ----- training: a Level I checklist per trainee, for leads and managers ----- */
let trainSel = '';
const TR = () => data.training || { items: [], active: [], filed: [] };
const trDone = (t) => TR().items.filter((it) => t.done && t.done[it.skill]).length;
// Level I test result (filled in from the online test results; a score typed in by hand wins)
const trTest = (t, short) => {
  const r = t.test;
  if (t.score !== '' && t.score != null)
    return `<span class="pill ${Number(t.score) >= 12 ? 'ok' : 'warn'}">Test ${Number(t.score) >= 12 ? 'passed' : 'not passed'} ${esc(t.score)}/15</span>${short ? '' : '<span class="sub"> typed in by hand</span>'}`;
  if (!r) return '';
  const sc = r.score !== '' ? ' ' + esc(r.score) + (r.outOf ? '/' + esc(r.outOf) : '') : '';
  const pill =
    r.s === 'pass'
      ? `<span class="pill ok">Test passed${sc}</span>`
      : r.s === 'wait'
        ? '<span class="pill mute">Test being scored</span>'
        : `<span class="pill warn">Test not passed${sc}</span>`;
  return short
    ? pill
    : pill +
        `<span class="sub"> ${r.at ? shortDay(ymdOf(new Date(r.at))) : ''}${r.tries > 1 ? ' · ' + r.tries + ' tries' : ''}</span>`;
};
const trBar = (t) => {
  const n = TR().items.length,
    d = trDone(t);
  return `<div class="progress"><i style="width:${n ? Math.round((d / n) * 100) : 0}%"></i></div><div class="sub" style="margin-top:4px">${d} of ${n} skills</div>`;
};
function viewTraining(embed) {
  const T = TR(),
    t = trainSel && T.active.find((x) => x.id === trainSel);
  if (t) return viewTrainee(t, embed);
  trainSel = '';
  const leadLinks = (data.links || []).filter((l) => l.tier !== 'Everyone');
  return `${embed ? '' : back() + '<h1>Training</h1>'}
    <div class="btns" style="margin-bottom:10px"><button class="btn go" data-trainnew>Start a trainee checklist</button></div>
    <h2>In training</h2><div class="card">${T.active.map((x) => rowBtn(`data-trainopen="${esc(x.id)}"`, `<div class="txt"><b>${esc(x.name)}</b>${levelPill(x.name)}<div class="sub">${x.trainer ? 'Trainer: ' + esc(first(x.trainer)) + ' · ' : ''}${x.started ? 'Started ' + shortDay(x.started) : ''}</div>${trBar(x)}${trTest(x, true) ? `<div style="margin-top:6px">${trTest(x, true)}</div>` : ''}</div><span>›</span>`)).join('') || '<div class="empty">Nobody in training. Start a checklist when a new barista begins.</div>'}</div>
    ${T.filed.length ? `<h2>Filed</h2><div class="card">${T.filed.map((x) => `<a class="row" href="${esc(x.filed)}" target="_blank" rel="noopener" style="text-decoration:none"><div class="txt"><b>${esc(x.name)}</b><div class="sub">Filed${x.filedAt ? ' ' + shortDay(ymdOf(new Date(x.filedAt))) : ''}${x.filedBy ? ' by ' + esc(first(x.filedBy)) : ''} · opens in Google Docs</div></div><span>↗</span></a>`).join('')}</div>` : ''}
    ${leadLinks.length ? `<h2>Lead resources</h2><div class="card">${leadLinks.map((l) => (l.file && !/\/spreadsheets\//.test(l.url) ? rowBtn(`data-pdf="${esc(l.id)}"`, `<div class="txt"><b>${esc(l.name)}</b><div class="sub">${l.tier === 'Managers' ? 'Managers · ' : ''}Opens in the app</div></div><span>›</span>`) : `<a class="row" href="${esc(l.url)}" target="_blank" rel="noopener" style="text-decoration:none"><div class="txt"><b>${esc(l.name)}</b>${opensIn(l.url)}</div><span>↗</span></a>`)).join('')}</div>` : ''}
    <p class="sub">Leads and managers see every checklist; each barista sees only their own, read-only. The skills come from the Training items tab in the sheet.${T.folder ? '' : ' Add a folder in Settings › Training records folder so managers can file finished checklists.'}</p>`;
}
function viewTrainee(t, embed) {
  const T = TR(),
    secs = [...new Set(T.items.map((x) => x.section))],
    n = T.items.length,
    d = trDone(t);
  const row = (it) => {
    const x = t.done[it.skill];
    return `<div class="row trow ${x ? 'on' : ''}"><button class="tchk" data-traincheck="${esc(it.skill)}" aria-pressed="${x ? 'true' : 'false'}" aria-label="${esc(it.skill)}">${x ? '✓' : ''}</button>
      <div class="txt"><b>${esc(it.skill)}</b><div class="sub">${esc(it.standard)}</div>${x ? `<div class="sub tby">✓ ${esc(first(x.by))}${x.at ? ' · ' + shortDay(ymdOf(new Date(x.at))) : ''}${x.note ? ' · ' + esc(x.note) : ''}</div>` : ''}</div>
      ${x ? `<button class="lnk" data-trainnote="${esc(it.skill)}">${x.note ? 'Edit note' : 'Note'}</button>` : ''}</div>`;
  };
  return `<button class="btn sm" data-trainback style="margin-bottom:6px">‹ ${embed ? 'All trainees' : 'Training'}</button>
    ${embed ? `<h2>${esc(t.name)}</h2>` : `<h1>${esc(t.name)}</h1>`}
    <div class="card"><div class="row"><div class="txt"><div class="sub">Primary trainer: <b>${esc(t.trainer || '—')}</b> · Started ${t.started ? shortDay(t.started) : '—'}</div>${trBar(t)}</div></div></div>
    ${secs
      .map(
        (sec) =>
          `<h2>${esc(sec)}</h2><div class="card">${T.items
            .filter((x) => x.section === sec)
            .map(row)
            .join('')}</div>`
      )
      .join('')}
    <h2>Level I sign-off</h2>
    <div class="card"><div class="row"><div class="txt"><b>Level I test</b><div style="margin-top:4px">${trTest(t) || '<span class="sub">Not taken yet. Results from the online test show up here on their own.</span>'}</div></div></div></div>
    <form class="card stack" data-form="trainedit" style="padding:14px">
      <label class="f">Primary trainer<select name="trainer">${[
        ...new Set([t.trainer].concat((data.people || []).filter((u) => u.role !== 'Staff').map((u) => u.name))),
      ]
        .filter(Boolean)
        .map((nm) => `<option ${nm === t.trainer ? 'selected' : ''}>${esc(nm)}</option>`)
        .join('')}</select></label>
      <label class="f">Start date<input type="date" name="started" value="${esc(t.started || '')}"></label>
      <label class="f">${t.test ? 'Test score typed in by hand (only to replace the online result)' : 'Level I test score, if taken on paper (12 of 15 to pass)'}<input type="number" name="score" min="0" max="15" inputmode="numeric" value="${esc(t.score)}" placeholder="—"></label>
      <label class="f">Anything to keep an eye on<textarea name="watch" rows="3" maxlength="1000">${esc(t.watch)}</textarea></label>
      <button class="btn go">Save</button></form>
    ${
      mgr()
        ? `<div class="card"><div class="row"><div class="txt"><b>File in Drive</b><div class="sub">${d < n ? n - d + ' skill' + (n - d > 1 ? 's' : '') + ' not checked off yet. ' : 'Every skill is checked off. '}Filing saves this checklist as a Google Doc in your HR folder and takes it off this list.</div></div></div>
      <div class="btns" style="padding:0 14px 14px"><button class="btn go" data-trainfile="${esc(t.id)}" ${T.folder ? '' : 'disabled title="Add Settings › Training records folder first"'}>File checklist</button><button class="btn" data-traindel="${esc(t.id)}">Delete</button></div></div>`
        : '<p class="sub">When training is done, a manager files this checklist in Drive.</p>'
    }`;
}
function trainNewSheet() {
  const busy = new Set(TR().active.map((x) => x.name)),
    staff = (data.people || [])
      .filter((u) => u.role === 'Staff' && !busy.has(u.name))
      .map((u) => u.name)
      .sort();
  const trainers = (data.people || [])
    .filter((u) => u.role !== 'Staff')
    .map((u) => u.name)
    .sort();
  return `<div class="sheet" role="dialog" aria-label="New trainee checklist"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">New checklist</h1><button class="btn sm" data-closesheet>Close</button></div>
    <form class="stack" data-form="trainnew" style="padding:0">
      <label class="f">Trainee<select name="who"><option value="">Pick someone…</option>${staff.map((nm) => `<option>${esc(nm)}</option>`).join('')}<option value="*">Someone not in the app yet…</option></select></label>
      <label class="f" data-trainother hidden>Their name<input name="other" maxlength="80" autocomplete="off"></label>
      <label class="f">Primary trainer<select name="trainer">${trainers.map((nm) => `<option ${nm === data.me.name ? 'selected' : ''}>${esc(nm)}</option>`).join('')}</select></label>
      <label class="f">Start date<input type="date" name="started" value="${T()}"></label>
      <button class="btn go">Start checklist</button></form></div></div>`;
}
function trainNoteSheet() {
  const t = TR().active.find((x) => x.id === trainSel),
    x = t && t.done[sheet.skill];
  if (!x) return '';
  return `<div class="sheet" role="dialog" aria-label="Note"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">${esc(sheet.skill)}</h1><button class="btn sm" data-closesheet>Close</button></div>
    <form class="stack" data-form="trainnote" style="padding:0"><label class="f">Note<textarea name="note" rows="4" maxlength="300" placeholder="What still needs work, or anything the next trainer should know">${esc(x.note)}</textarea></label><button class="btn go">Save note</button></form></div></div>`;
}
/* Level II acknowledgment (server 5.51+): one sheet that records the acknowledgment, sets the raise,
   messages the person and/or announces it to the team. The approver sees and can edit every word before it goes. */
const L2_RAISE = 0.5; // Policy 10: Level II is +$0.50/hr
function ackPerson(name) {
  const u = (data.users || []).find((x) => x.name === name && !x.locked),
    p = (data.people || []).find((x) => x.name === name);
  return { name, first: first(name), id: (u && u.id) || (p && p.id) || '', wage: u ? Number(u.wage) || 0 : null };
}
function ackRaiseOk(P) {
  return can('team') && P.wage !== null && !!P.id && P.id !== data.meId;
}
function ackDmText(P, wage) {
  return `Congrats, ${P.first}! 🎉 You passed Level II and Coffee Knowledge, and your proficiency on shift is signed off.` + (wage ? ` Your raise to ${money(Number(wage), true)}/hr is in, starting this pay period.` : '') + ' Proud of you!';
}
function ackNewsBody(P) {
  return `${P.first} passed the Level II and Coffee Knowledge tests and is now a Barista (Level II). Give them a high five next time you see them!`;
}
function ackProfSheet() {
  const P = ackPerson(sheet.who),
    raise = ackRaiseOk(P),
    next = raise && P.wage ? (Math.round((P.wage + L2_RAISE) * 100) / 100).toFixed(2) : '',
    dmOk = !!P.id && !!data.meId,
    newsOk = can('news') && on('news');
  return `<div class="sheet" role="dialog" aria-label="Level II for ${esc(P.name)}"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">Level II · ${esc(P.first)}</h1><button class="btn sm" data-closesheet>Cancel</button></div>
    <p class="sub" style="margin:4px 0 0">${esc(P.name)} passed Level II and Coffee Knowledge. Acknowledge their proficiency on shift.</p>
    <form class="stack" data-form="ackprof" style="padding:0">
      <label class="f">What did you observe? (optional)<textarea name="note" rows="2" maxlength="500"></textarea></label>
      <h2 style="margin:6px 0 0">Raise</h2>
      ${
        raise
          ? `<label class="opt"><input type="checkbox" name="raise" ${P.wage ? 'checked' : ''}> Give the Level II raise</label>
      <div data-ackraise ${P.wage ? '' : 'hidden'}><label class="f">New hourly wage<input name="wage" inputmode="decimal" value="${next}" placeholder="16.50" autocomplete="off"></label>
      <div class="sub">${P.wage ? `Now ${money(P.wage, true)}/hr · Policy 10 raise is ${money(L2_RAISE, true)}/hr.` : 'No wage on file yet – type the new one.'} Payroll uses it for the whole pay period that's still open.</div></div>`
          : `<div class="sub">${P.id === data.meId ? 'Another manager sets your own raise.' : "A manager sets the raise – they'll get a notification to do it."}</div>`
      }
      <h2 style="margin:6px 0 0">Let people know</h2>
      ${dmOk ? `<label class="opt"><input type="checkbox" name="tell" checked> Message ${esc(P.first)}</label>
      <label class="f" data-acktell>${LIVE ? 'Direct message from you' : 'Notification to them'}<textarea name="dm" rows="4" maxlength="500">${esc(ackDmText(P, raise && P.wage ? next : ''))}</textarea></label>` : ''}
      ${newsOk ? `<label class="opt"><input type="checkbox" name="announce"> Announce it to the whole team</label>
      <div data-acknews hidden><label class="f">Title<input name="title" maxlength="150" value="${esc('🎉 ' + P.first + ' made Barista (Level II)!')}"></label>
      <label class="f">Message<textarea name="message" rows="4" maxlength="3000">${esc(ackNewsBody(P))}</textarea></label>
      <div class="sub">Goes to everyone as an announcement with a notification – keep pay out of this one.</div></div>` : ''}
      <button class="btn go" ${sheet.busy ? 'disabled' : ''}>${sheet.busy ? 'Saving…' : 'Acknowledge'}</button></form></div></div>`;
}
document.addEventListener('change', (e) => {
  const f = e.target.closest && e.target.closest('form[data-form=ackprof]');
  if (!f) return;
  const show = (sel, on) => {
    const x = f.querySelector(sel);
    if (x) x.hidden = !on;
  };
  if (e.target.name === 'raise') show('[data-ackraise]', e.target.checked);
  if (e.target.name === 'tell') show('[data-acktell]', e.target.checked);
  if (e.target.name === 'announce') show('[data-acknews]', e.target.checked);
  if (e.isTrusted && (e.target.name === 'raise' || e.target.name === 'wage')) ackSyncDm(f); // not when a redraw restores the form
});
document.addEventListener('input', (e) => {
  const f = e.target.closest && e.target.closest('form[data-form=ackprof]');
  if (!f) return;
  if (e.target.name === 'dm') f.dataset.dmEdited = '1';
  if (e.target.name === 'wage') ackSyncDm(f);
});
/** Keep the raise amount in the message in step with the wage box, until the approver edits the message themselves. */
function ackSyncDm(f) {
  const dm = f.elements.namedItem('dm');
  if (!dm || f.dataset.dmEdited === '1' || !sheet || sheet.kind !== 'ackprof') return;
  const r = f.elements.namedItem('raise'),
    w = f.elements.namedItem('wage'),
    on2 = r && r.checked && w && Number(String(w.value).replace(/[$,\s]/g, '')) > 0;
  dm.value = ackDmText(ackPerson(sheet.who), on2 ? String(w.value).replace(/[$,\s]/g, '') : '');
}
document.addEventListener('change', (e) => {
  const f = e.target.closest && e.target.closest('form[data-form=trainnew]');
  if (!f || e.target.name !== 'who') return;
  const o = f.querySelector('[data-trainother]');
  if (o) o.hidden = e.target.value !== '*';
});
const resRow = (l) =>
  l.file && !/\/spreadsheets\//.test(l.url)
    ? rowBtn(
        `data-pdf="${esc(l.id)}"`,
        `<div class="txt"><b>${esc(l.name)}</b><div class="sub">Opens in the app</div></div><span>›</span>`
      )
    : `<a class="row" href="${esc(l.url)}" target="_blank" rel="noopener" style="text-decoration:none"><div class="txt"><b>${esc(l.name)}</b>${opensIn(l.url)}</div><span>↗</span></a>`;
/** Shop iPad: one resource group as its own tab. */
function viewResGroup(g) {
  const xs = (data.links || []).filter((l) => l.group === g);
  if (/recipe/i.test(g) && RECIPES().length) return viewRecipes({ title: shop() && barTab() ? 'Prep recipes' : g, docs: xs });
  return `<h1>${esc(g)}</h1><div class="card">${xs.map(resRow).join('') || '<div class="empty">Nothing here yet.</div>'}</div>`;
}
function viewResources() {
  const tiers = ['Everyone', 'Leads and managers', 'Managers'],
    ls = (data.links || []).filter((l) => !shop() || !l.group); // on the shop iPad, grouped ones have their own tabs
  return `${back()}<h1>Resources</h1>${
    tiers
      .map((t) => {
        const xs = ls.filter((l) => l.tier === t);
        return xs.length
          ? `<h2>${t === 'Everyone' ? 'Everyone' : t}</h2><div class="card">${xs.map(resRow).join('')}</div>`
          : '';
      })
      .join('') || '<div class="card"><div class="empty">No resources yet.</div></div>'
  }`;
}
async function openPdf(id) {
  const l = (data.links || []).find((x) => x.id === id);
  if (!l) return;
  viewer = { id, name: l.name, state: 'loading' };
  render();
  const key = 'https://pt-files/' + id;
  let bytes = null,
    fromCache = false;
  try {
    const r = await post({ fn: 'file', token: TOKEN, id });
    const bin = atob(r.data);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    try {
      const c = await caches.open(NS + 'pt-files');
      await c.put(key, new Response(bytes, { headers: { 'Content-Type': 'application/pdf' } }));
    } catch (_) {}
  } catch (e) {
    const m = String(e.message || e);
    if (/^signin/.test(m)) return signOut(m.replace(/^signin:\s*/, ''));
    try {
      const c = await caches.open(NS + 'pt-files'),
        hit = await c.match(key);
      if (hit) {
        bytes = new Uint8Array(await hit.arrayBuffer());
        fromCache = true;
      }
    } catch (_) {}
    if (!bytes) {
      viewer = null;
      render();
      toast(m === 'timeout' ? 'That file took too long – try again' : m);
      return;
    }
  }
  if (!viewer || viewer.id !== id) return;
  viewer.state = 'ready';
  viewer.cached = fromCache;
  render();
  return drawPdf(id, bytes);
}
/** Draw a PDF's pages into the open viewer (pdf.js), or hand it to the phone's own viewer. */
async function drawPdf(id, bytes) {
  try {
    const pdfjs = await import('./vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = './vendor/pdfjs/pdf.worker.min.mjs';
    const doc = await pdfjs.getDocument({ data: bytes }).promise,
      box = $('#pages');
    for (let n = 1; n <= doc.numPages && viewer && viewer.id === id; n++) {
      const page = await doc.getPage(n),
        w = Math.min(box.clientWidth || 360, 900),
        vp = page.getViewport({ scale: 1 }),
        scale = w / vp.width,
        dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const v = page.getViewport({ scale: scale * dpr }),
        cv = document.createElement('canvas');
      cv.width = v.width;
      cv.height = v.height;
      cv.style.width = w + 'px';
      cv.style.height = v.height / dpr + 'px';
      box.appendChild(cv);
      await page.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise;
    }
  } catch (e) {
    // no PDF viewer available: let the phone's own viewer open it
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const box = $('#pages');
    if (box)
      box.innerHTML = `<div class="empty">This phone couldn't show it here. <a href="${url}" target="_blank">Open the PDF</a></div>`;
  }
}
function viewViewer() {
  return `<div class="viewer"><div class="vbar"><button class="btn sm" data-closeviewer>‹ Back</button><b>${esc(viewer.name)}</b>${viewer.dl ? `<a class="btn sm go" href="${esc(viewer.dl)}" download="${esc(viewer.file || viewer.name)}">Download</a>` : '<span style="width:52px"></span>'}</div>
    ${viewer.drive ? `<div class="sub" style="margin:6px 12px;text-align:center">Also filed in Drive · <a href="${esc(viewer.drive)}" target="_blank" rel="noopener">Open in Drive</a></div>` : ''}
    ${viewer.cached ? '<div class="offline" style="margin:8px">Offline – showing the saved copy</div>' : ''}
    <div id="pages" class="pages">${viewer.state === 'loading' ? '<div class="empty">Opening…</div>' : ''}</div></div>`;
}

/* ----- tests ----- */
/* ----- tests: a tab of its own. Taken right in the app (signed in, so no typing your name); results go to the results sheet. ----- */
let tdata = null,
  tAt = 0,
  runner = null;
async function loadTests() {
  try {
    const r = await post({ fn: 'tests', token: TOKEN });
    tdata = r;
    tAt = Date.now();
  } catch (e) {
    const m = String(e.message || e);
    if (/^signin/.test(m)) return signOut(m.replace(/^signin:\s*/, ''));
    toast(m);
  }
  if (tab === 'tests') render();
}
/* The training portal (manual, study guides, tests, resources, forms, dashboards) opens right here, signed in with
   this app's sign-in. The address is kept for the session so the page isn't reloaded every time the app refreshes. */
/** A small level pill for a name (from the training portal's Staff Levels tab). */
/* ----- People profiles: tap anyone's name anywhere in the app to see their profile. What's in it follows the same rules
   as the rest of the app: everyone sees role, level, shifts and availability; managers (and Leads with the matching
   permission) see training, hours and contact details; pay only for managers, or your own. ----- */
function personList() {
  const m = {};
  (data.people || []).forEach((p) => (m[p.name] = Object.assign({}, p)));
  (data.users || []).forEach((u) => (m[u.name] = Object.assign(m[u.name] || {}, u)));
  return Object.values(m).filter((p) => p.role !== 'Shop');
}
/** Marks every plain (not already tappable) name on screen so a tap opens that person's profile. */
function tagNames() {
  if (!data || !data.me || shop()) return;
  const P = personList();
  if (!P.length) return;
  const full = {},
    firsts = {};
  P.forEach((p) => {
    full[p.name.toLowerCase()] = p.name;
    const f = first(p.name).toLowerCase();
    firsts[f] = firsts[f] === undefined ? p.name : null; // null: two people share it
  });
  document.querySelectorAll('#main b, #main strong, #main .from, #overlay b, #overlay .from').forEach((el) => {
    if (el.dataset.person || el.closest('button, a, label, select, form, .tabs, header, [data-person], .sheet-in > .pmhead, .pv')) return;
    const t = el.textContent.trim().toLowerCase();
    const name = full[t] || (el.classList.contains('from') && firsts[t]) || '';
    if (!name || el.children.length > 1) return;
    el.dataset.person = name;
    el.classList.add('pname');
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
  });
}
document.addEventListener(
  'click',
  (e) => {
    const el = e.target.closest && e.target.closest('[data-person]');
    if (!el || !data || dashDrag) return;
    e.preventDefault();
    e.stopPropagation();
    sheet = { kind: 'person', name: el.dataset.person };
    if (can('train') && !TRN.dash) trLoadDash().then(() => sheet && sheet.kind === 'person' && render());
    render();
  },
  true
);
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest && e.target.closest('[data-tsfor], [data-pmclose]');
    if (!b || !sheet || sheet.kind !== 'person') return;
    if (b.dataset.tsfor) {
      tsPerson = b.dataset.tsfor; // the full time sheet opens on this person, this pay period
      tsMode = 'period';
      tsDate = T();
    }
    sheet = null; // then the button's own data-more carries on
  },
  true
);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.dataset && e.target.dataset.person) e.target.click();
});
function personSheet() {
  const name = sheet.name,
    p = personList().find((x) => x.name === name) || { name, role: '' },
    me = name === data.me.name,
    M = mgr(),
    seeTime = M || me || mgrCan('time'),
    seePay = M || me,
    today = T();
  const row = (label, val) => (val ? `<div class="row"><div class="txt"><div class="sub">${label}</div><b class="pmv">${val}</b></div></div>` : '');
  let h = `<div class="sheet" role="dialog" aria-label="${esc(name)}"><div class="sheet-in pm"><div class="pmhead"><div class="pmav">${esc(
    name
      .split(' ')
      .map((x) => x[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
  )}</div><div style="flex:1;min-width:0"><h1 style="margin:0">${esc(name)}</h1><div class="sub">${esc(p.role || '')}${p.role ? ' ' : ''}${levelPill(name)}${p.active === false ? ' · <span class="pill mute">Off</span>' : ''}</div></div><button class="btn sm" data-closesheet>Close</button></div>`;
  // right now + quick actions
  const open = (data.punches || []).find((x) => x.name === name && x.in && !x.out && Date.now() - new Date(x.in) < 16 * 36e5) || (data.onClock || []).find((x) => x.name === name);
  const acts = [
    !me && p.id && on('chat') ? `<button class="btn sm go" data-dm="${esc(p.id)}" data-dmname="${esc(name)}">Message</button>` : '',
    (M || can('team')) && p.phone ? `<a class="btn sm" href="tel:${esc(p.phone.replace(/[^\d+]/g, ''))}">Call</a><a class="btn sm" href="sms:${esc(p.phone.replace(/[^\d+]/g, ''))}">Text</a>` : '',
    (M || can('team')) && p.email ? `<a class="btn sm" href="mailto:${esc(p.email)}">Email</a>` : '',
  ].join('');
  h += `${acts ? `<div class="btns" style="margin:10px 0 4px">${acts}</div>` : ''}${open ? `<div class="card"><div class="row"><div class="txt"><b>On the clock</b><div class="sub">Since ${timeOf(open.in)}${open.as ? ' · ' + esc(open.as) : ''}</div></div><span class="pill ok">In</span></div></div>` : ''}`;
  // shifts
  const sh = (data.shifts || []).filter((x) => x.name === name && x.date >= today && (typeof live !== 'function' || live(x))).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 6);
  h += `<h2>Upcoming shifts</h2><div class="card">${sh.map((x) => `<div class="row"><div class="txt"><b>${esc(dayName(x.date))}</b><div class="sub">${t12(x.start)}–${t12(x.end)}${x.position ? ' · ' + esc(x.position) : ''}</div></div></div>`).join('') || '<div class="empty">No shifts on the schedule.</div>'}</div>`;
  // hours and pay this pay period
  if (seeTime && typeof rangeReport === 'function') {
    try {
      const [from, to] = periodOf(today),
        r = rangeReport(from, to, name)[0] || { sched: 0, worked: 0 },
        w = seePay ? wageOf(name) : 0,
        PW = w ? costIn(punchItems(punchesNow(name)), from, to, { noExtra: true }) : null,
        tp = w ? tipsIn(name, from, to) : null,
        wk = rangeReport(monday(today), plus(monday(today), 6), name)[0] || { worked: 0, sched: 0 };
      h += `<h2>Hours${w ? ' & pay' : ''}</h2><div class="card laborcard"><div class="row lc-top">
        <div class="lc-stat"><b>${hrs(wk.worked)}</b><span class="sub">this week</span></div>
        <div class="lc-stat"><b>${hrs(r.worked)}</b><span class="sub">this pay period</span></div>
        ${w && !tp ? `<div class="lc-stat"><b>${money(PW.total, true)}</b><span class="sub">est. pay so far</span></div>` : `<div class="lc-stat"><b>${hrs(r.sched)}</b><span class="sub">scheduled</span></div>`}</div>
        ${tp ? tipRow(PW.total, tp) : ''}
        ${seePay ? `<div class="row"><div class="txt sub">${w ? 'Wage ' + money(w, true) + '/h · ' : M ? 'No wage set · ' : ''}${esc(shortDay(from))} – ${esc(shortDay(to))}. Before taxes – an estimate, may have errors.</div></div>` : ''}${tipNote(tp)}
        ${M || mgrCan('time') || me ? rowBtn(`data-more="time" data-tsfor="${esc(name)}"`, '<div class="txt"><b>Full time sheet</b></div><span>›</span>') : ''}</div>`;
    } catch (_) {}
  }
  // training
  const D = TRN.dash && TRN.dash.team && TRN.dash.team.find((x) => x.name === name);
  if (D && (can('train') || me)) {
    const tests = (TRN.dash.tests || []).map((t) => (D.tests[t] ? `<span class="pill ${D.tests[t].s === 'pass' ? 'ok' : D.tests[t].s === 'wait' ? 'mute' : 'warn'}">${esc(t.replace(/^Barista\s+/i, ''))}</span>` : '')).filter(Boolean).join(' ');
    h += `<h2>Training</h2><div class="card">
      <div class="row"><div class="txt"><b>${esc(D.level.label)}</b><div class="trtests">${tests || '<span class="sub">No tests yet</span>'}</div></div>${D.level.code === 'L2P' && can('train') ? `<button class="btn sm go" data-tr="ackprof" data-who="${esc(name)}">Acknowledge</button>` : ''}</div>
      <div class="row"><div class="txt"><div class="sub">${D.manual ? 'Manual signed' : '<span style="color:var(--warn)">Manual not signed</span>'} · ${D.food.on ? 'Food handler on file' : 'Food handler ' + (D.food.overdue ? '<span style="color:var(--warn)">overdue</span>' : 'due' + (D.food.due ? ' ' + esc(D.food.due) : ''))}${D.prof ? ' · Level II acknowledged by ' + esc(first(D.prof)) : ''}${D.unread ? ' · ' + D.unread + ' recipe change' + (D.unread > 1 ? 's' : '') + ' unread' : ''}</div></div></div></div>`;
  } else if (can('train') && !TRN.dash) h += `<h2>Training</h2><div class="card"><div class="empty">Loading…</div></div>`;
  // requests and availability
  const rq = (data.requests || []).filter((q) => q.from === name && q.status !== 'Cancelled' && (q.status === 'Pending' || (q.until || q.date) >= today)).slice(0, 4);
  if (rq.length && (M || can('swaps') || me))
    h += `<h2>Requests</h2><div class="card">${rq.map((q) => `<div class="row"><div class="txt"><b>${esc(q.type)} · ${esc(shortDay(q.date))}${q.until ? ' – ' + esc(shortDay(q.until)) : ''}</b>${q.details ? `<div class="sub">${esc(q.details)}</div>` : ''}</div><span class="pill ${q.status === 'Approved' ? 'ok' : q.status === 'Pending' ? '' : 'mute'}">${esc(q.status)}</span></div>`).join('')}</div>`;
  const av = (data.availability || []).filter((a) => a.name === name && (!/^\d{4}-/.test(a.day) || a.day >= today)).slice(0, 8);
  if (av.length)
    h += `<h2>Can't work</h2><div class="card"><div class="row"><div class="txt sub">${av.map((a) => esc(/^\d{4}-/.test(a.day) ? shortDay(a.day) : a.day) + (a.from ? ' ' + t12(a.from) + '–' + t12(a.to) : ' all day')).join('<br>')}</div></div></div>`;
  if (p.id && (M || can('team')) && !p.locked) h += `<div class="btns" style="margin-top:12px"><button class="btn sm" data-more="team" data-pmclose>Edit in Team</button></div>`;
  return h + '</div></div>';
}
function levelPill(name) {
  const L = data && data.levels && data.levels[name];
  if (!L || !L.code) return '';
  const t = { T: 'Trainee', L1: 'Junior Barista', L2P: 'Barista · ack', L2: 'Barista', SU: 'Senior Barista', GE: 'Mentor Barista', SP: 'Coffee Specialist', LD: 'Lead', MA: 'Coffee Master', MG: 'Manager' }[L.code] || L.label;
  return `<span class="lvp lvp-${esc(L.code)}" title="${esc(L.label)}">${esc(t)}</span>${L.also ? `<span class="lvp lvp-GE">${esc(L.also)}</span>` : ''}`;
}
let trainSrc = '',
  trainUntil = 0;
/* ===== Feature switches, Dial-in log, Drawer count ===== */
/** Is this part of the app turned on for this shop? (Everything is on with an older server.) */
const on = (k) => !data || !data.features || data.features[k] !== false;
const DIAL = { open: false, busy: false, list: '', ovr: null, ovrErr: '' };
/** A checklist task that is really "log the dial-in" (any task with "dial in" in it, while the Dial-in log is on). */
const isDialTask = (t) => on('dialin') && /dial[\s-]?in/i.test(String(t || ''));
const dialToday = () => (on('dialin') && (data.dialin || []).find((d) => d.date === T())) || null;
/** One line for a dial-in: coffee · grind · dose in · yield out · time. */
const dialLine = (x) => [esc(x.coffee) + ' · grind ' + esc(x.grind), x.dose && x.dose + 'g in', x.yield && x.yield + 'g out', x.time && x.time + ' sec'].filter(Boolean).join(' · ');
/** Shown right after someone clocks in: today's espresso settings, or a nudge to log them. */
/** Shop iPad: signing out takes the iPad's own 4-digit sign-in code, so a passer-by can't sign it out. */
function shopOutSheet() {
  return `<div class="sheet" role="dialog" aria-label="Sign out the shop iPad"><div class="sheet-in"><h1 style="margin:0 0 4px">Sign out this iPad?</h1>
    <p class="sub" style="margin:0 0 12px">Type the iPad's 4-digit sign-in code (the one on <b>${esc(data.me.name)}</b> in Team).</p>
    <input data-shopoutcode inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" class="code" style="text-align:center;width:100%" aria-label="Sign-in code">
    ${sheet.err ? `<p class="sub" style="color:var(--warn);margin:8px 0 0">${esc(sheet.err)}</p>` : ''}
    <div class="btns" style="margin-top:12px"><button class="btn" data-closesheet>Cancel</button><button class="btn go" data-shopout ${sheet.busy ? 'disabled' : ''}>${sheet.busy ? 'Checking…' : 'Sign out'}</button></div></div></div>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-shopout]');
  if (!b || !sheet || sheet.kind !== 'shopout' || sheet.busy) return;
  const code = (($('[data-shopoutcode]') || {}).value || '').trim();
  if (!/^\d{4}$/.test(code)) {
    sheet.err = 'Type the 4-digit code';
    render();
    return;
  }
  sheet.busy = true;
  sheet.err = '';
  render();
  const names = [load('pt-last') || data.me.name]; // the name this iPad signed in with – one try per tap, so wrong codes don't stack up
  let ok = false,
    why = '';
  for (const name of names) {
    try {
      await post({ fn: 'signIn', name, code }); // checks the code the same way signing in does
      ok = true;
      break;
    } catch (err) {
      why = String((err && err.message) || '');
    }
  }
  if (ok) {
    sheet = null;
    return signOut('signed out');
  }
  if (sheet && sheet.kind === 'shopout') {
    sheet.busy = false;
    sheet.err =
      navigator.onLine === false
        ? "You're offline – the code can't be checked"
        : /too many/i.test(why)
          ? why // the sign-in lockout: say so, rather than blaming a code that may be right
          : /don't match|more than one/i.test(why)
            ? "That's not this iPad's code"
            : "The code couldn't be checked – try again in a minute";
    render();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.dataset && e.target.dataset.shopoutcode !== undefined) $('[data-shopout]') && $('[data-shopout]').click();
});
function dialPopSheet() {
  // one row per espresso on the dial-in helper (Timberline, Barrel Aged…): today's latest for each, or its last one
  const P = espProfiles(),
    L = data.dialin || [],
    same = (x, n) => String(x.coffee || '').trim().toLowerCase() === String(n).trim().toLowerCase(),
    rows = (P.length ? P.map((p) => p.name) : [(L[0] && L[0].coffee) || 'Espresso']).map((n) => {
      const x = L.find((d) => d.date === T() && same(d, n)),
        last = !x && L.find((d) => same(d, n));
      return x
        ? `<div class="row"><div class="txt"><b>${dialLine(x)}</b>${x.note ? `<div class="sub">${esc(x.note)}</div>` : ''}<div class="sub">Logged by ${esc(first(x.by))} · ${timeOf(x.at)}</div></div><span class="pill ok">Today</span></div>`
        : `<div class="row"><div class="txt"><b>${esc(n)}</b><div class="sub">Not dialed in yet today.${last ? ' Last: grind ' + esc(last.grind) + (last.time ? ' · ' + esc(last.time) + ' sec' : '') + ' (' + esc(shortDay(last.date)) + ').' : ''}</div></div><button class="btn sm" data-dialok data-dialnew data-dialesp="${esc(n)}">Log it</button></div>`;
    });
  return `<div class="sheet" role="dialog" aria-label="Today's dial-in"><div class="sheet-in"><h1 style="margin:0 0 4px">◎ Today's dial-in</h1>
    <div class="card">${rows.join('')}</div>
    <div class="btns" style="margin-top:12px"><button class="btn go" data-dialok>Got it</button></div></div></div>`;
}
/* ----- clock-out check: the person's shift checklist has to be done (or each open task skipped with a reason) ----- */
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-recck]');
  if (!b || !data) return;
  const list = b.dataset.recck,
    task = b.dataset.task;
  busy['c|' + list + '|' + task] = true;
  if (navigator.vibrate) navigator.vibrate(10);
  act('check', { list, task, done: '1' });
  toast('Checked off · ' + task);
  recSel = '';
  listTab = list;
  tab = 'lists';
  save('pt-tab', tab);
  window.scrollTo(0, 0);
  render();
});
const CK = { open: false, pass: false, list: '', why: '', note: '' };
/** No shift handoff for meetings, Training, Admin or Manager shifts, or anything under an hour on the clock. */
function skipHandoff() {
  const o = data && data.open;
  if (!o) return false;
  const s = (data.shifts || []).find((x) => x.id === o.shift);
  if (/meeting|training|admin|manager/i.test([o.as, o.type, s && s.position].filter(Boolean).join(' '))) return true;
  return Date.now() - new Date(o.in) < 36e5;
}
/** Open tasks on the checklist(s) for the shift this person is scheduled for today (each item knows its list). Empty when there's nothing to hold them to. */
function clockOutOpen() {
  if (!on('lists') || !data.open) return [];
  if (/meeting|training|admin/i.test(data.open.as || '')) return [];
  const Ls = shiftLists();
  CK.list = Ls.join(' & ');
  return Ls.flatMap((L) => {
    const c = (data.checklists || []).find((x) => x.list === L);
    return ((c && c.items) || [])
      .filter((i) => {
        const k = 'c|' + L + '|' + i.task;
        return !(busy[k] !== undefined ? busy[k] : !!i.by);
      })
      .map((i) => Object.assign({ list: L }, i));
  });
}
function viewClockOutCheck() {
  const open = clockOutOpen(),
    ho = on('handoff') && !skipHandoff();
  if (!open.length) {
    CK.open = false;
    return viewToday();
  }
  return `<div class="btns" style="margin-bottom:8px"><button class="btn sm" data-ckcancel>‹ Back</button></div><h1>Before you clock out</h1>
    <p class="sub" style="margin:-4px 4px 10px">${open.length} left on the ${esc(CK.list)} checklist. Finish ${open.length > 1 ? 'them' : 'it'}, or clock out anyway – ${ho ? 'the unfinished list goes in your handoff' : 'what\'s left stays unticked on the checklist'}.</p>
    <div class="card">${open.map((i) => `<div class="row"><div class="txt"><b>${esc(i.task)}</b>${CK.list.indexOf('&') > 0 ? `<div class="sub">${esc(i.list)}</div>` : ''}</div></div>`).join('')}</div>
    <label class="f" style="margin-top:12px">Why couldn't ${open.length > 1 ? 'these' : 'it'} get done? <span class="sub">(optional)</span><textarea class="ckwhy" data-ckwhy rows="2" maxlength="500" placeholder="e.g. Slammed with a rush until close" aria-label="Why the checklist isn't finished">${esc(CK.why)}</textarea></label>
    <div class="btns" style="margin-top:12px"><button class="btn go" data-ckgo>Go finish them</button><button class="btn" data-ckskip>Clock out anyway</button></div>`;
}
document.addEventListener('input', (e) => {
  if (e.target.dataset && e.target.dataset.ckwhy !== undefined) CK.why = e.target.value;
});
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest && e.target.closest('[data-clock="out"], [data-ckcancel], [data-ckgo], [data-ckskip], [data-dialok], [data-dialtask]');
    if (!b || !data) return;
    const d = b.dataset;
    if (d.clock === 'out') {
      if (CK.pass) {
        CK.pass = false; // let it through to the handoff / clock out
        return;
      }
      if (!clockOutOpen().length) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      CK.open = true;
      tab = 'today';
      window.scrollTo(0, 0);
      return render();
    }
    if (d.ckcancel !== undefined) {
      CK.open = false;
      return render();
    }
    if (d.ckgo !== undefined) {
      CK.open = false;
      listTab = (clockOutOpen()[0] || {}).list || shiftList();
      tab = 'lists';
      save('pt-tab', tab);
      window.scrollTo(0, 0);
      return render();
    }
    if (d.ckskip !== undefined) {
      const open = clockOutOpen(),
        why = String(CK.why || '').trim();
      CK.note = open.length ? 'Not finished (' + CK.list + '):\n' + open.map((i) => '• ' + i.task).join('\n') + (why ? '\nWhy: ' + why : '') : '';
      CK.open = false;
      CK.pass = true;
      if (CK.note && on('handoff') && !skipHandoff()) {
        HO.open = true; // a skipped task always gets a handoff, even when handoffs aren't required
        tab = 'today';
        window.scrollTo(0, 0);
        CK.pass = false;
        return render();
      }
      render();
      const cb = $('[data-clock="out"]');
      if (cb) cb.click();
      else CK.pass = false;
      return;
    }
    if (d.dialok !== undefined) {
      sheet = null;
      if (d.dialesp) {
        // "Log it" on one espresso: open the dial-in form on that espresso
        if (d.dialesp !== (espNow() || {}).name) TOOL.dial = { esp: d.dialesp, taste: '', time: '', out: '', dose: '' };
        save('pt-esp', d.dialesp);
      }
      if (d.dialnew === undefined) render();
      return; // "Log it now" carries on to the dial-in form
    }
    if (d.dialtask !== undefined) {
      e.stopImmediatePropagation();
      DIAL.list = d.dialtask;
      tab = 'more';
      moreView = 'dialin';
      window.scrollTo(0, 0);
      return render();
    }
  },
  true
);
const DRAW = { busy: false, last: null };
/** Today: the current dial-in, one tap to log a new one. */
const dialCan = () => !shop() || Number(data.version) >= 5.09; // the shop iPad logs dial-ins from Code.gs 5.09
function dialCard() {
  if (!on('dialin') || !data.dialin) return '';
  const today = data.dialin.filter((d) => d.date === T()),
    x = today[0],
    sub = (y) => [y.dose && y.dose + 'g in', y.yield && y.yield + 'g out', y.time && y.time + ' sec'].filter(Boolean).join(' · ') + (y.note ? ' · ' + esc(y.note) : '');
  return `<h2>Dial-in${today.length > 1 ? ' · ' + today.length + ' today' : ''}</h2><div class="card">${
    x
      ? `<div class="row dialnow ${!dialCan() ? 'ro' : ''}"><div class="txt"><span class="pill ok">Now · ${timeOf(x.at)}</span><b class="dialbig">${esc(x.coffee)} · grind ${esc(x.grind)}</b><div class="sub">${sub(x)}</div><div class="sub">${esc(first(x.by))}</div></div>${dialCan() ? '<button class="btn go" data-dialnew>＋ New dial-in</button>' : ''}</div>
        ${today
          .slice(1, 4)
          .map((y) => `<div class="row dialold"><span class="sub dialt">${timeOf(y.at)}</span><div class="txt"><b>${esc(y.coffee)} · grind ${esc(y.grind)}</b><div class="sub">${sub(y)} · ${esc(first(y.by))}</div></div></div>`)
          .join('')}${dialPage() && !staffOnly() && (today.length > 4 || data.dialin.length > today.length) ? `<button class="row rb" data-more="dialin"><div class="txt sub">All dial-ins</div><span>›</span></button>` : ''}`
      : `<div class="row"><div class="txt"><b>Not dialed in yet today</b><div class="sub">${data.dialin[0] ? 'Last: ' + esc(data.dialin[0].coffee) + ' · grind ' + esc(data.dialin[0].grind) + ' (' + esc(shortDay(data.dialin[0].date)) + ')' : 'Log the first one'}</div></div>${dialCan() ? '<button class="btn go" data-dialnew>Log it</button>' : ''}</div>`
  }</div>`;
}
/** Shop iPad: the Bar tab – today's dial-in on top, then the drink recipes in big type, screen kept on. */
function viewBar() {
  return viewRecipes({ title: 'Bar Menu', drinksOnly: true, top: recSel ? '' : dialCard() });
}
function viewDialIn() {
  const L = data.dialin || [],
    seen = staffOnly() ? L.filter((x) => x.date === T()) : L,
    last = L[0] || {},
    coffees = [...new Set(L.map((x) => x.coffee).filter(Boolean))];
  const f = (n, label, attrs, val) => `<label class="f">${label}<input name="${n}" ${attrs} value="${esc(val || '')}"></label>`;
  const whoPick = shop()
    ? (() => {
        const { today, rest } = shopPeople(),
          cur = whoNow();
        return `<label class="f">Who's dialing in?<select name="as"><option value="">Pick your name…</option>${today
          .concat(rest)
          .map((p) => `<option ${p.name === cur ? 'selected' : ''}>${esc(p.name)}</option>`)
          .join('')}</select></label>`;
      })()
    : '';
  const E = espNow(),
    lastE = (E && L.find((x) => x.coffee === E.name)) || last;
  return `${DIAL.list ? `<div class="btns" style="margin-bottom:8px"><button class="btn sm" data-tab="lists">‹ Checklists</button></div>` : shop() ? '<div class="btns" style="margin-bottom:8px"><button class="btn sm" data-tab="bar">‹ Bar Menu</button></div>' : back()}<h1>${DIAL.list ? 'Dial in espresso' : 'Dial-in log'}</h1>
    ${dialHelpBlock()}
    ${!dialCan() ? `<div class="card"><div class="empty">Dial-ins can't be logged from the shop iPad yet – this location's server (Code.gs ${esc(data.version || '?')}) needs updating to 5.09. Log it on your own phone for now.</div></div>` : `<h2>Log a dial-in</h2><p class="sub" style="margin:-4px 4px 8px">Log every time you adjust – each one keeps its time.</p><div class="card"><form class="stack" data-form="dialin" onsubmit="return false">${whoPick}
      ${f('coffee', 'Coffee', 'list="dialcoffees" placeholder="House"', E ? E.name : last.coffee)}<datalist id="dialcoffees">${coffees.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
      <div class="trtwo">${f('grind', 'Grind setting', 'inputmode="decimal" placeholder="e.g. 4.2"', lastE.grind)}${f('dose', 'Dose (g)', 'type="number" step="0.1" inputmode="decimal"', E ? E.dose || lastE.dose || '' : espDose() || last.dose || '17.5')}</div>
      <div class="trtwo">${f('yield', 'Yield (g)', 'type="number" step="0.1" inputmode="decimal"', (DIAL.ovr && DIAL.ovr.out) || lastE.yield || '')}${f('time', 'Time (sec)', 'type="number" step="1" inputmode="numeric"', (DIAL.ovr && DIAL.ovr.time) || '')}</div>
      ${f('note', 'Taste / notes', 'placeholder="e.g. balanced, a touch sour – went finer"', DIAL.ovr ? 'Lead override (' + first(DIAL.ovr.by) + '): ' + DIAL.ovr.txt + ', tastes good' : '')}
      <button class="btn go" data-dialsave ${DIAL.busy ? 'disabled' : ''}>${DIAL.busy ? 'Saving…' : 'Save'}</button></form></div>`}
    ${dialAskCard()}
    <h2>${staffOnly() ? 'Today' : 'History'}</h2><div class="card">${
      seen.map((x) => `<div class="row"><div class="txt"><b>${esc(x.coffee)} · grind ${esc(x.grind)}</b><div class="sub">${[x.dose && x.dose + 'g in', x.yield && x.yield + 'g out', x.time && x.time + ' sec'].filter(Boolean).join(' · ')}${x.note ? ' · ' + esc(x.note) : ''}</div></div><span class="sub" style="text-align:right">${esc(shortDay(x.date))} · ${timeOf(x.at)}<br>${esc(first(x.by))}</span></div>`).join('') ||
      '<div class="empty">No dial-ins yet. The opener logs the first one each morning.</div>'
    }</div>`;
}
/* Managers and leads (server 5.52+): ask everyone on the clock right now to dial in, with a preset message they can edit.
   Sent as a direct message from them in Messages (live Messages on), otherwise as a notification. */
const dialAskText = () =>
  load('pt-dialask') ||
  `Hey team – please dial in the espresso (${espProfiles().map((p) => p.name).join(' and ') || 'espresso'}) and log it in the app. Taste every shot and adjust the grind until it's in range. Thanks!`;
function dialAskCard() {
  if (shop() || !data.me || !/^(Manager|Lead)$/.test(data.me.role) || !(Number(data.version) >= 5.52)) return '';
  return `<h2>Ask the team to dial in</h2><div class="card"><form class="stack" data-form="dialask" onsubmit="return false">
    <label class="f">Message<textarea name="text" rows="4" maxlength="500">${esc(dialAskText())}</textarea></label>
    <p class="sub" style="margin:0">Goes to everyone on the clock right now${LIVE ? ' as a direct message from you' : ' as a notification'}. Your edits are kept as the preset on this phone.</p>
    <button class="btn go" data-dialask ${DIAL.asking ? 'disabled' : ''}>${DIAL.asking ? 'Sending…' : 'Send to the team on shift'}</button></form></div>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-dialask]');
  if (!b || !data || DIAL.asking) return;
  const f = b.closest('form'),
    text = f.elements.namedItem('text').value.trim();
  if (!text) return toast('Write the message first');
  if (!confirm('Send this to everyone on the clock right now?\n\n' + text)) return;
  save('pt-dialask', text);
  const live = !!LIVE && !!data.meId;
  DIAL.asking = true;
  render();
  try {
    const r = await act('dialAsk', { text, push: live ? '' : '1' }); // a refusal (nobody on the clock) shows as a toast
    const to = (r && r.result && r.result.to) || [];
    if (!to.length) throw new Error('');
    let failed = [];
    if (live)
      for (const u of to)
        try {
          await LIVE.ask({ t: 'send', ch: 'dm-' + [data.meId, u.id].sort().join('-'), text, photo: '', reply: '', tmp: 'tmp' });
        } catch (err) {
          failed.push(first(u.name));
        }
    const ok = to.filter((u) => failed.indexOf(first(u.name)) < 0).map((u) => first(u.name));
    toast((ok.length ? 'Sent to ' + ok.join(', ') : 'Not sent') + (failed.length ? " · didn't reach " + failed.join(', ') : ''));
  } catch (err) {
    if (err.message) toast(err.message);
  }
  DIAL.asking = false;
  render();
});
function viewDrawer() {
  const base = data.drawerBase || 200,
    L = data.drawer || [];
  return `${back()}<h1>Drawer count</h1>
    <h2>Count and close</h2><div class="card"><form class="stack" data-form="drawer" onsubmit="return false">
      <div class="sub">Enter how many of each bill, like Count Bills in the POS. The drawer keeps $${base}.</div>
      <div class="drw">${[100, 50, 20, 10, 5, 1].map((d) => `<label class="f">$${d}s<input type="number" min="0" step="1" inputmode="numeric" data-bill="${d}" placeholder="0"></label>`).join('')}<label class="f">Coins ($)<input type="number" min="0" step="0.01" inputmode="decimal" data-coins placeholder="0.00"></label></div>
      <label class="f">POS expected cash ($)<input type="number" step="0.01" inputmode="decimal" data-expected placeholder="From the Count and Close summary"></label>
      <div id="drwout" class="hint" style="margin:0">Counted $0.00</div>
      <label class="f">Note (optional)<input data-drnote placeholder="Anything about this count"></label>
      <button class="btn go" data-drawersave ${DRAW.busy ? 'disabled' : ''}>${DRAW.busy ? 'Saving…' : 'Save count'}</button></form></div>
    <h2>${lead() ? 'Recent counts' : 'Your counts'}</h2><div class="card">${
      L.map((x) => `<div class="row"><div class="txt"><b>$${x.counted.toFixed(2)} counted · deposit $${x.deposit}</b><div class="sub">${esc(first(x.by))} · ${timeOf(x.at)}${x.note ? ' · ' + esc(x.note) : ''}</div></div>${x.diff == null ? '' : `<span class="pill ${Math.abs(x.diff) > 5 ? 'warn' : Math.abs(x.diff) > 0 ? 'mute' : 'ok'}">${x.diff > 0 ? '+' : x.diff < 0 ? '−' : ''}$${Math.abs(x.diff).toFixed(2)}</span>`}</div>`).join('') ||
      '<div class="empty">No counts yet.</div>'
    }</div>`;
}
function drawerMath() {
  const base = data.drawerBase || 200;
  let t = 0;
  document.querySelectorAll('[data-bill]').forEach((i) => (t += (Number(i.value) || 0) * Number(i.dataset.bill)));
  t += Number(($('[data-coins]') || {}).value) || 0;
  const exp = ($('[data-expected]') || {}).value,
    dep = Math.max(0, Math.round(t) - base),
    diff = exp === '' || exp == null ? null : t - Number(exp);
  const o = $('#drwout');
  if (o)
    o.innerHTML = `<b>Counted $${t.toFixed(2)}</b> · deposit <b>$${dep}</b> · $${(t - dep).toFixed(2)} stays in the drawer${diff == null ? '' : `<br>${Math.abs(diff) < 0.005 ? 'Matches the POS.' : (diff < 0 ? 'Short' : 'Over') + ' $' + Math.abs(diff).toFixed(2) + (Math.abs(diff) > 5 ? ' — recount. If it stands, the manager is told the same day.' : ' — note it with the deposit.')}`}`;
  return { t, exp };
}
/* ---------- payroll (managers only): More › Payroll – everything the payroll workbook did, straight from the time clock.
   The server works it all out (payReport_ in Code.gs); wages and pay never reach anyone but managers. ---------- */
const payCan = () => !!data && mgrCan('pay') && on('payroll') && Number(data.version) >= 5.26;
const paySal = (D) => Number(data && data.version) >= 5.26 && D && D.perYear; // salary option (server 5.26+)
const PAY = { date: '', d: null, busy: false, err: '', errFor: '', sub: 'sum', saving: '', at: 0, edit: '' }; // edit: punch id, or 'new:<date>', being edited in Shifts
const payHere = () => (tab === 'more' || tab === 'mgr') && moreView === 'pay';
const pm = (x) =>
  (x < -0.004 ? '−' : '') + '$' + Math.abs(x || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ph = (h) => (Math.round((h || 0) * 100) / 100).toFixed(2);
async function payLoad(force) {
  if (PAY.busy) return;
  const date = PAY.date || T();
  if (!force && PAY.errFor === date) return; // don't keep retrying a failure on every redraw
  if (!PAY.d) {
    const st = stashGet('pay');
    if (st && st.from <= date && st.to >= date) {
      PAY.d = st; // last copy of this pay period first; the fresh one replaces it
      setTimeout(() => payHere() && render(), 0);
    }
  }
  PAY.busy = true;
  PAY.err = '';
  try {
    PAY.d = await post({ fn: 'payroll', token: TOKEN, call: 'get', args: { date } });
    PAY.at = Date.now();
    PAY.errFor = '';
    if (PAY.d && PAY.d.people) stashPut('pay', PAY.d);
  } catch (e) {
    PAY.err = String(e.message || e);
    PAY.errFor = date;
  }
  PAY.busy = false;
  if (payHere()) render();
}
async function payCall(call, args, msg) {
  PAY.saving = call + (args && args.name ? ':' + args.name : '');
  if (payHere()) render();
  try {
    const out = await post({ fn: 'payroll', token: TOKEN, call, args: Object.assign({ date: PAY.date || T() }, args || {}) });
    if (out && out.people) {
      PAY.d = out;
      PAY.at = Date.now();
    }
    if (msg) toast(msg);
    return out;
  } catch (e) {
    toast(String(e.message || e));
    return null;
  } finally {
    PAY.saving = '';
    if (payHere()) render();
  }
}
function viewPay() {
  const today = T();
  if (!PAY.date) PAY.date = today;
  const D = PAY.d && PAY.d.from <= PAY.date && PAY.d.to >= PAY.date ? PAY.d : null;
  if (!PAY.busy && (!D || Date.now() - PAY.at > 120000)) setTimeout(() => payLoad(), 0);
  const [from, to] = D ? [D.from, D.to] : periodOf(PAY.date),
    isNow = today >= from && today <= to;
  const nav = `<div class="weeknav"><button class="btn sm" data-paystep="-1" aria-label="Earlier pay period">‹</button><div><b>${isNow ? 'This pay period' : to < today ? 'Past pay period' : 'Next pay period'}</b><div class="sub">${shortDay(from)} – ${shortDay(to)}${isNow ? '' : ' · <button class="linkbtn" data-paystep="0">Back to this one</button>'}</div></div><button class="btn sm" data-paystep="1" ${from > today ? 'disabled' : ''} aria-label="Later pay period">›</button></div>`;
  // Leads with Payroll see the numbers; entering tips, tip settings and marking paid stay with managers (the server checks too)
  if (!mgr() && /^(tips|people)$/.test(PAY.sub)) PAY.sub = 'sum';
  const seg = `<div class="seg">${[
    ['sum', 'Summary'],
    ['tips', 'Tips'],
    ['shifts', 'Shifts'],
    ['people', 'People'],
  ]
    .filter(([k]) => mgr() || !/^(tips|people)$/.test(k))
    .map(([k, n]) => `<button data-paysub="${k}" aria-pressed="${PAY.sub === k}">${n}</button>`)
    .join('')}</div>`;
  const body = D
    ? { sum: paySummary, tips: payTipsView, shifts: payShiftsView, people: payPeopleView }[PAY.sub](D)
    : PAY.err
      ? `<div class="card"><div class="row"><div class="txt"><b>Couldn't load payroll</b><div class="sub">${esc(PAY.err)}</div></div><button class="btn sm" data-payreload>Try again</button></div></div>`
      : '<div class="hint">Working out payroll…</div>';
  const early = phm() && D && !D.paid && T() < D.to; // nothing to do yet: on a phone the numbers come first
  return `${back()}<h1>Payroll</h1>${nav}${D && mgr() && !early ? payPaidBar(D) : ''}${seg}${D && PAY.busy ? '<div class="hint">Updating…</div>' : ''}${body}`;
}
/** Mark as paid: once payroll is run, the pay period's numbers are kept as they are and reports use them (server 5.29+). */
function payPaidBar(D) {
  if (Number(data.version) < 5.29 || !('paid' in D)) return '';
  const busy = PAY.saving === 'markPaid' || PAY.saving === 'reopen';
  if (D.paid) {
    const moved = Math.abs((D.paid.pay || 0) - (D.totals.pay || 0)) >= 0.01;
    return `<div class="card${moved ? ' paywarn' : ''}"><div class="row"><div class="txt"><b>Marked paid</b><div class="sub">${esc(first(D.paid.by))} · ${new Date(D.paid.at).toLocaleDateString([], { month: 'short', day: 'numeric' })} · total pay ${pm(D.paid.pay)}. Reports use these numbers.${moved ? ` <b>Punches or tips changed since: it's now ${pm(D.totals.pay)}.</b> Mark it paid again to keep the new numbers.` : ''}</div></div>${moved ? `<button class="btn sm" data-paymark ${busy ? 'disabled' : ''}>Mark paid again</button>` : ''}<button class="btn sm" data-payreopen ${busy ? 'disabled' : ''}>Reopen</button></div></div>`;
  }
  const ready = T() >= D.to;
  return `<div class="card"><div class="row"><div class="txt"><b>Not marked paid</b><div class="sub">${ready ? 'After you run payroll, mark it paid: reports (sales vs. labor, payroll summary) then use these exact numbers.' : `You can mark it paid on ${shortDay(D.to)}, the last day of the pay period. Until then reports show estimates.`}</div></div>${ready ? `<button class="btn sm go" data-paymark ${busy ? 'disabled' : ''}>${busy ? 'Saving…' : 'Mark as paid'}</button>` : ''}</div></div>`;
}
function paySummary(D) {
  const T0 = D.totals,
    L = D.people.filter((p) => p.hours > 0 || p.reimb > 0 || p.salary > 0),
    today = T(),
    noTips = D.days.filter((d) => d.date <= today && d.tippedH > 0 && d.tips == null);
  const warn = [
    D.open.length
      ? `<b>Not counted – no clock-out:</b> ${D.open.map((o) => esc(first(o.name)) + ' ' + shortDay(o.date)).join(', ')}. Fix them in <button class="linkbtn" data-more="time">Time sheets</button>.`
      : '',
    noTips.length
      ? `<b>No tips entered</b> for ${noTips.length} day${noTips.length > 1 ? 's' : ''} with tipped shifts (${noTips.map((d) => shortDay(d.date)).join(', ')}). <button class="linkbtn" data-paysub="tips">Enter tips</button>`
      : '',
    D.check.unsplit.length
      ? `<b>Tips nobody gets:</b> ${D.check.unsplit.map(shortDay).join(', ')} had tips but no tipped shifts.`
      : '',
    D.noRate.length ? `<b>No hourly wage</b> (paid $0 here): ${D.noRate.map((n) => esc(n)).join(', ')}. Set it in <button class="linkbtn" data-more="team">Team</button>.` : '',
  ].filter(Boolean);
  const any = (k) => L.some((p) => p[k] > 0.004),
    showOt = any('otPay'),
    showSal = any('salary'),
    showTop = any('topUp'),
    showRe = any('reimb');
  const head = `<th scope="col" style="text-align:left">Name</th><th scope="col">Hours</th>${showSal ? '<th scope="col">Salary</th>' : ''}<th scope="col">Hourly pay</th>${showOt ? '<th scope="col">Overtime extra</th>' : ''}<th scope="col">Tips</th>${showTop ? '<th scope="col">Min. pay top-up</th>' : ''}<th scope="col">Total pay</th>${showRe ? '<th scope="col">Reimb.</th><th scope="col">Payout</th>' : ''}<th scope="col">Per hour</th>`;
  const line = (p, tot) =>
    `<tr${tot ? ' class="paytot"' : ''}><th scope="row" style="text-align:left">${tot ? 'Total' : esc(p.name)}${tot ? '' : '<small>' + [p.salaryYear ? 'Salary' : '', p.never ? 'Never tipped' : '', !p.salaryYear && p.minPay ? 'Min. ' + pm(p.minPay) + '/tipped h' : ''].filter(Boolean).join(' · ') + '</small>'}</th><td>${ph(p.hours)}<small>${ph(p.tippedH)} tipped${p.otH > 0.004 ? ' · ' + ph(p.otH) + ' OT' : ''}</small></td>${showSal ? `<td>${pm(p.salary)}${tot || !p.salaryYear ? '' : '<small>' + pm(p.salaryYear).replace(/\.00$/, '') + '/yr</small>'}</td>` : ''}<td>${p.salaryYear && !tot ? '—' : pm(p.reg)}${tot || !p.rate || p.salaryYear ? '' : '<small>@ ' + pm(p.rate) + '</small>'}</td>${showOt ? `<td>${pm(p.otPay)}</td>` : ''}<td>${pm(p.tips)}</td>${showTop ? `<td>${pm(p.topUp)}</td>` : ''}<td><b>${pm(p.pay)}</b></td>${showRe ? `<td>${pm(p.reimb)}</td><td><b>${pm(p.payout)}</b></td>` : ''}<td>${p.hours ? pm(p.pay / p.hours) : '—'}</td></tr>`;
  const C = D.check,
    ok = Math.abs(C.diff) < 0.01;
  const paySend = `${rowBtn('data-paycsv', '<div class="txt"><b>Download spreadsheet (CSV)</b><div class="sub">Summary and every shift, opens in Excel or Google Sheets</div></div><span>↓</span>')}
      ${D.canWorkbook ? `<div class="row"><div class="txt"><b>Payroll workbook</b><div class="sub">${D.workbook ? 'A Google Sheets copy is in the Payroll folder. Update it after changing tips or punches.' : 'Make the Google Sheets copy in the Payroll folder (it is also made by itself the morning after the pay period ends).'}</div></div>${D.workbook ? `<a class="btn sm" href="${esc(D.workbook)}" target="_blank" rel="noopener">Open</a>` : ''}<button class="btn sm" data-paywb ${PAY.saving === 'workbook' ? 'disabled' : ''}>${PAY.saving === 'workbook' ? 'Working…' : D.workbook ? 'Update' : 'Make'}</button></div>` : ''}`,
    payHow = `Hours × wage${showSal ? `, or a salary split over ${D.perYear % 1 ? D.perYear.toFixed(1) : D.perYear} pay periods a year (salaried: no overtime)` : ''}. Each day's tips are split among that day's tipped shifts (${(D.shiftTypes || []).filter((t) => D.tipTypes.indexOf(t.toLowerCase()) >= 0).map(esc).join(', ') || 'none'}) by hours worked. Anyone with a minimum pay per tipped hour is topped up to it. Overtime: hours past ${D.ot.day ? D.ot.day + ' a day or ' : ''}${D.ot.week} a week (Mon–Sun) add ${Math.round((D.ot.rate - 1) * 100)}% of the wage on top. Before taxes. Missed paid rest breaks are added as time worked.`;
  if (phm()) {
    const who = (p) => {
      const more = [
        p.salaryYear ? 'Salary ' + pm(p.salary) + ' (' + pm(p.salaryYear).replace(/\.00$/, '') + '/yr)' : 'Wages ' + pm(p.reg) + (p.rate ? ' at ' + pm(p.rate) + '/h' : ''),
        p.otPay > 0.004 ? 'Overtime extra ' + pm(p.otPay) + ' (' + ph(p.otH) + ' h)' : '',
        'Tips ' + pm(p.tips) + ' over ' + ph(p.tippedH) + ' tipped hours' + (p.never ? ' (never tipped)' : ''),
        p.topUp > 0.004 ? 'Minimum pay top-up ' + pm(p.topUp) : '',
        !p.salaryYear && p.minPay ? 'Minimum ' + pm(p.minPay) + ' per tipped hour' : '',
        p.reimb > 0.004 ? 'Reimbursed ' + pm(p.reimb) + ', payout ' + pm(p.payout) : '',
        p.hours ? 'Works out to ' + pm(p.pay / p.hours) + ' an hour' : '',
      ].filter(Boolean);
      const k = 'pay-' + p.name;
      return `${rowBtn(`data-pgfold="${esc(k)}" aria-expanded="${!!PGF[k]}"`, `<div class="txt"><b>${esc(p.name)}</b><div class="sub">${ph(p.hours)} h${p.tips > 0.004 ? ' · tips ' + pm(p.tips) : ''}</div></div><b>${pm(p.pay)}</b><span>${PGF[k] ? '▾' : '›'}</span>`)}${PGF[k] ? `<div class="row"><div class="txt sub">${more.join('<br>')}</div></div>` : ''}`;
    };
    return `${warn.length ? `<div class="card paywarn">${warn.map((w) => `<div class="row"><div class="txt sub">⚠︎ ${w}</div></div>`).join('')}</div>` : ''}
    <div class="paystats">${[['Total pay', pm(T0.pay)], ['Hours', ph(T0.hours)], ['Tips paid out', pm(T0.tips)], [showRe ? 'Payout incl. reimb.' : 'Tipped hours', showRe ? pm(T0.payout) : ph(T0.tippedH)]].map(([k, v]) => `<div class="card"><div class="sub">${k}</div><b>${v}</b></div>`).join('')}</div>
    <div class="card">${L.map(who).join('') || '<div class="empty">No finished shifts in this pay period yet.</div>'}</div>
    ${D.reimb.length ? pgFold('payreimb', 'Reimbursements', D.reimb.map((r) => `<div class="row"><div class="txt"><b>${esc(r.name)} · ${pm(r.amount)}</b><div class="sub">${esc(r.type)}</div></div></div>`).join('')) : ''}
    ${pgFold('paytip', 'Tip check', `<div class="row"><div class="txt">Tips entered</div><b>${pm(C.tipsIn)}</b></div><div class="row"><div class="txt">Tips paid out</div><b>${pm(C.tipsOut)}</b></div>`, `<span class="pill ${ok ? 'ok' : 'warn'}">${ok ? 'Matches' : pm(C.diff)}</span>`)}
    ${pgFold('paysend', 'Download or send', paySend)}
    ${pgFold('payhow', 'How pay is worked out', `<div class="row"><div class="txt sub">${payHow}</div></div>`)}
    ${mgr() && !D.paid && T() < D.to ? payPaidBar(D) : ''}`;
  }
  return `${warn.length ? `<div class="card paywarn">${warn.map((w) => `<div class="row"><div class="txt sub">⚠︎ ${w}</div></div>`).join('')}</div>` : ''}
    <div class="paystats">${[
      ['Total pay', pm(T0.pay)],
      ['Hours', ph(T0.hours)],
      ['Tips paid out', pm(T0.tips)],
      [showRe ? 'Payout incl. reimb.' : 'Tipped hours', showRe ? pm(T0.payout) : ph(T0.tippedH)],
    ]
      .map(([k, v]) => `<div class="card"><div class="sub">${k}</div><b>${v}</b></div>`)
      .join('')}</div>
    <h2>By person</h2>${
      L.length
        ? `<div class="card"><div class="tpwrap"><table class="tpgrid paygrid"><thead><tr>${head}</tr></thead><tbody>${L.map((p) => line(p)).join('')}${line(Object.assign({ name: 'Total', perHour: 0 }, T0), true)}</tbody></table></div></div>`
        : '<div class="card"><div class="empty">No finished shifts in this pay period yet.</div></div>'
    }
    ${D.reimb.length ? `<h2>Reimbursements</h2><div class="card">${D.reimb.map((r) => `<div class="row"><div class="txt"><b>${esc(r.name)} · ${pm(r.amount)}</b><div class="sub">${esc(r.type)}</div></div></div>`).join('')}</div>` : ''}
    <h2>Tip check</h2><div class="card">
      <div class="row"><div class="txt">Tips entered</div><b>${pm(C.tipsIn)}</b></div>
      <div class="row"><div class="txt">Tips paid out</div><b>${pm(C.tipsOut)}</b></div>
      <div class="row"><div class="txt">Difference</div><span class="pill ${ok ? 'ok' : 'warn'}">${ok ? 'Matches' : pm(C.diff)}</span></div></div>
    <h2>Send it on</h2><div class="card">
      ${paySend}
    </div>
    <p class="sub" style="margin:10px 4px">${payHow}</p>`;
}
function payTipsView(D) {
  const today = T(),
    posAny = D.days.some((d) => d.pos != null && d.tips == null && d.date <= today);
  return `<p class="sub" style="margin:0 4px 10px">Enter each day's total tips. They're split among everyone who worked a tipped shift that day, by hours worked.</p>
    <div class="card"><form class="stack" data-form="paytips-${D.from}" onsubmit="return false">
    ${D.days
      .map(
        (d) => `<div class="row payday${d.date > today ? ' later' : ''}"><div class="txt"><b>${shortDay(d.date)}</b><div class="sub">${d.tippedH ? ph(d.tippedH) + ' tipped hours' : d.workedH ? 'No tipped shifts' : 'Nobody worked'}${d.pos != null ? ` · POS tips ${pm(d.pos)} <button type="button" class="linkbtn" data-payuse="${d.date}" data-v="${d.pos}">Use</button>` : ''}</div></div><label class="payin"><span>$</span><input type="text" inputmode="decimal" name="t-${d.date}" value="${d.tips == null ? '' : d.tips.toFixed(2)}" placeholder="0.00" aria-label="Tips ${esc(shortDay(d.date))}"></label></div>`
      )
      .join('')}
    <div class="row"><div class="txt"><b>Total</b></div><b id="paytipsum">${pm(D.check.tipsIn)}</b></div>
    ${posAny ? '<button type="button" class="btn" data-payposfill>Fill empty days from POS tips</button>' : ''}
    <button type="button" class="btn go" data-paytipsave ${PAY.saving === 'tips' ? 'disabled' : ''}>${PAY.saving === 'tips' ? 'Saving…' : 'Save tips'}</button></form></div>`;
}
/** Shifts tab: every punch in the pay period, editable right here (same savePunch/deletePunch the Time sheets use). */
const payNote = (n) => String(n || '').replace(/(^| · )Includes \d+ min for missed rest breaks$/, ''); // the server adds that part, don't save it back
const payEditOk = (name) => on('timeclock') && punchFixable(name);
function payPunchForm(D, x) {
  // x: { id, date, name, in: 'HH:MM', out: 'HH:MM', type, note, open }
  const busy = PAY.saving === 'punch',
    names = [...new Set((D.roster || []).map((u) => u.name).concat(x.name ? [x.name] : []))].filter((n) => n === x.name || payEditOk(n)),
    types = D.shiftTypes || [];
  return `<form class="stack payedit" data-form="payedit-${esc(x.id || 'new')}" onsubmit="return false">
    <div class="sub"><b>${x.id ? (x.open ? 'Add the clock-out' : 'Edit shift') : 'Add a shift'}</b>${x.id ? '' : ' – for a missed punch'}</div>
    <div class="payeditgrid">
      <label class="f">Who<select name="name">${names.map((n) => `<option ${n === x.name ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label class="f">Date<input type="date" name="date" value="${esc(x.date)}" min="${D.from}" max="${D.to}"></label>
      <label class="f">In<input type="time" name="in" value="${esc(x.in || '')}" required></label>
      <label class="f">Out<input type="time" name="out" value="${esc(x.out || '')}"></label>
      ${types.length ? `<label class="f">Shift type<select name="type">${types.map((t) => `<option ${t === x.type ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>` : ''}
      <label class="f paynote">Note<input type="text" name="note" maxlength="200" value="${esc(x.note || '')}" placeholder="Why it changed (optional)"></label>
    </div>
    <div class="sub">An out time earlier than the in time counts as the next morning.</div>
    <div class="row" style="gap:8px;justify-content:flex-end;padding:0">
      ${x.id ? `<button type="button" class="btn sm" data-paydel="${esc(x.id)}" data-n="${esc(x.name)}" ${busy ? 'disabled' : ''} style="margin-right:auto">Delete</button>` : ''}
      <button type="button" class="btn sm" data-paycancel ${busy ? 'disabled' : ''}>Cancel</button>
      <button type="button" class="btn sm go" data-paysave="${esc(x.id || '')}" data-n="${esc(x.name)}" ${busy ? 'disabled' : ''}>${busy ? 'Saving…' : 'Save'}</button>
    </div></form>`;
}
function payShiftsView(D) {
  const byDay = {},
    today = T(),
    fixAny = on('timeclock') && (mgr() || can('punches'));
  D.rows.forEach((r) => (byDay[r.date] = byDay[r.date] || []).push(r));
  const tipOf = (d) => (D.days.find((x) => x.date === d) || {}).tips;
  const E = PAY.edit,
    newDay = /^new:/.test(E) ? E.slice(4) : '';
  if (newDay && !byDay[newDay]) byDay[newDay] = [];
  // shifts with no clock-out aren't paid until they're fixed – fix them here too
  const open = (D.open || []).filter((o) => o.id);
  const openCard = open.length
    ? `<h2>No clock-out <span class="sub" style="font-weight:400">· not paid until fixed</span></h2><div class="card paywarn">${open
        .map((o) => {
          const p = (data.punches || []).find((x) => x.id === o.id),
            ok = payEditOk(o.name);
          return E === o.id && ok
            ? payPunchForm(D, { id: o.id, date: o.date, name: o.name, in: p && p.in ? hmOf(p.in) : '', out: '', type: p && p.type ? p.type : (D.shiftTypes || [])[0], note: p ? payNote(p.note) : '', open: true })
            : `<div class="row"><div class="txt"><b>${esc(o.name)}</b><div class="sub">${shortDay(o.date)}${p && p.in ? ' · in ' + timeOf(p.in) : ''} · no clock-out</div></div>${ok ? `<button class="btn sm" data-payedit="${esc(o.id)}">Fix</button>` : ''}</div>`;
        })
        .join('')}</div>`
    : '';
  if (!D.rows.length && !open.length && !newDay)
    return `<div class="card"><div class="empty">No finished shifts in this pay period yet.</div>${fixAny ? `<div class="row"><button class="btn" data-payadd="${today >= D.from && today <= D.to ? today : D.from}">+ Add a shift</button></div>` : ''}</div>`;
  const days = Object.keys(byDay).sort();
  // each day's totals: all hours worked and the tipped ones (what the day's tips are split over)
  const dayTot = (rows) => {
    const sum = (f) => rows.reduce((a, r) => a + (f(r) || 0), 0),
      h = sum((r) => r.h),
      th = sum((r) => (r.tipped ? r.h : 0));
    return `<tr class="paytot"><th scope="row" style="text-align:left">Total<small>${ph(h)} h · ${ph(th)} tipped h</small></th><td>${ph(th)}<small>tipped h</small></td><td>${ph(h)}<small>hours</small></td><td>${pm(sum((r) => r.reg))}${sum((r) => r.otPay) > 0.004 ? '<small>+' + pm(sum((r) => r.otPay)) + ' OT</small>' : ''}</td><td>${pm(sum((r) => r.tip))}</td><td><b>${pm(sum((r) => r.total))}</b></td><td>${h ? pm(sum((r) => r.total) / h) : '—'}</td>${fixAny ? '<td class="payedcol"></td>' : ''}</tr>`;
  };
  return `<p class="sub" style="margin:0 4px 10px">Every finished punch. ${fixAny ? 'Tap <b>Edit</b> to change times, shift type or note, or delete a punch – pay and tips update when you save.' : `To change one, ask a manager or fix it in <button class="linkbtn" data-more="time">Time sheets</button>.`}</p>${openCard}${days
    .map((d) => {
      const t = tipOf(d),
        rows = byDay[d],
        editing = rows.find((r) => r.id === E);
      const table = rows.length
        ? `<div class="tpwrap"><table class="tpgrid paygrid"><thead><tr><th scope="col" style="text-align:left">Name</th><th scope="col">Type</th><th scope="col">Time</th><th scope="col">Regular</th><th scope="col">Tip share</th><th scope="col">Total</th><th scope="col">Per hour</th>${fixAny ? '<th scope="col" class="payedcol"><span class="vh">Edit</span></th>' : ''}</tr></thead><tbody>${rows
            .map(
              (r) =>
                `<tr${r.id === E ? ' class="payediting"' : ''}><th scope="row" style="text-align:left">${esc(r.name)}<small>${timeOf(r.in)}–${timeOf(r.out)}</small>${fixAny && payEditOk(r.name) && r.id && r.id !== E ? `<button class="linkbtn payednarrow" data-payedit="${esc(r.id)}">Edit</button>` : ''}</th><td>${esc(r.type)}<small>${r.tipped ? 'Tipped' : 'Not tipped'}</small></td><td>${esc(r.hm)}<small>${ph(r.h)} h${r.ot > 0.004 ? ' · ' + ph(r.ot) + ' OT' : ''}</small></td><td>${r.salaried ? 'Salary' : pm(r.reg)}${r.otPay > 0.004 ? '<small>+' + pm(r.otPay) + ' OT</small>' : ''}</td><td>${pm(r.tip)}</td><td><b>${pm(r.total)}</b></td><td>${r.h ? pm(r.total / r.h) : '—'}</td>${fixAny ? `<td class="payedcol">${payEditOk(r.name) && r.id ? `<button class="btn sm" data-payedit="${esc(r.id)}" ${r.id === E ? 'aria-pressed="true"' : ''} aria-label="Edit ${esc(first(r.name))}'s shift on ${esc(shortDay(d))}">Edit</button>` : ''}</td>` : ''}</tr>`
            )
            .join('')}${dayTot(rows)}</tbody></table></div>`
        : '';
      const form = editing
        ? payPunchForm(D, { id: editing.id, date: d, name: editing.name, in: hmOf(editing.in), out: hmOf(editing.out), type: editing.type, note: payNote(editing.note) })
        : newDay === d
          ? payPunchForm(D, { id: '', date: d, name: '', in: '', out: '', type: (D.shiftTypes || [])[0], note: '' })
          : fixAny && !E
            ? `<div class="row payaddrow"><button class="linkbtn" data-payadd="${d}">+ Add a shift on ${shortDay(d)}</button></div>`
            : '';
      return `<h2>${shortDay(d)} <span class="sub" style="font-weight:400">· tips ${t == null ? 'not entered' : pm(t)}</span></h2><div class="card">${table}${form}</div>`;
    })
    .join('')}${fixAny && !E ? `<div class="row" style="padding:6px 4px"><button class="btn" data-payadd="${today >= D.from && today <= D.to ? today : D.to < today ? D.to : D.from}">+ Add a shift on another day</button></div>` : ''}`;
}
function payPeopleView(D) {
  const types = D.shiftTypes || [];
  return `<h2>Shift types that share tips</h2><div class="card"><form class="stack" data-form="paytypes" onsubmit="return false">
      <div class="sub">Shifts of these types get a share of the day's tips.</div>
      <div class="paychips">${types.map((t) => `<label class="paychip"><input type="checkbox" name="tt" value="${esc(t)}" ${D.tipTypes.indexOf(t.toLowerCase()) >= 0 ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</div>
      <button type="button" class="btn sm" data-paytypes ${PAY.saving === 'tipTypes' ? 'disabled' : ''}>${PAY.saving === 'tipTypes' ? 'Saving…' : 'Save'}</button></form></div>
    <h2>People</h2><p class="sub" style="margin:0 4px 10px">Wages are set in <button class="linkbtn" data-more="team">Team</button>. <b>Min. pay per tipped hour</b> includes tips – if wage plus tips comes in under it, payroll tops them up. <b>Never gets tips</b> keeps someone out of the tip pool on every shift.${paySal(D) ? ' <b>Salary</b>: a yearly amount, paid evenly each pay period instead of hours × wage, with no overtime. Leave it blank for hourly.' : ''}</p>
    <div class="card">${D.roster
      .map((u) => {
        const busy = PAY.saving === 'person:' + u.name;
        return `<form class="row payperson" data-form="payp-${esc(u.name)}" onsubmit="return false"><div class="txt"><b>${esc(u.name)}</b><div class="sub">${esc(u.role)} · ${u.salary ? 'salary ' + pm(u.salary).replace(/\.00$/, '') + '/yr' : u.wage ? pm(u.wage) + '/h' : 'no wage set'}</div></div>
          ${paySal(D) ? `<label class="payin"><span>Salary $/yr</span><input type="text" inputmode="decimal" name="salary" value="${u.salary ? Math.round(u.salary) : ''}" placeholder="Hourly" aria-label="Yearly salary for ${esc(u.name)} (blank = hourly)" style="width:92px"></label>` : ''}
          <label class="payin sm"><span>Min $</span><input type="text" inputmode="decimal" name="min" value="${u.minPay ? u.minPay.toFixed(2) : ''}" placeholder="—" aria-label="Minimum pay per tipped hour for ${esc(u.name)}"></label>
          <label class="paychip"><input type="checkbox" name="never" ${u.never ? 'checked' : ''}> Never gets tips</label>
          <button type="button" class="btn sm" data-payperson="${esc(u.name)}" ${busy ? 'disabled' : ''}>${busy ? '…' : 'Save'}</button></form>`;
      })
      .join('')}</div>`;
}
function payCsv(D) {
  const q = (v) => {
    const s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const n2 = (x) => (Math.round((x || 0) * 100) / 100).toFixed(2);
  const out = [
    ['Pay period', D.from + ' to ' + D.to],
    [],
    ['Employee', 'Total hours', 'Tipped hours', 'Non-tipped hours', 'Overtime hours', 'Hourly rate', 'Salary (this period)', 'Regular pay', 'Overtime extra', 'Tips', 'Min. pay top-up', 'Total pay', 'Reimbursement', 'Total payout', 'Rate / hr'],
  ];
  D.people.forEach((p) =>
    out.push([p.name, n2(p.hours), n2(p.tippedH), n2(p.hours - p.tippedH), n2(p.otH), n2(p.rate), n2(p.salary), n2(p.reg), n2(p.otPay), n2(p.tips), n2(p.topUp), n2(p.pay), n2(p.reimb), n2(p.payout), p.hours ? n2(p.pay / p.hours) : ''])
  );
  const t = D.totals;
  out.push(['GRAND TOTAL', n2(t.hours), n2(t.tippedH), n2(t.hours - t.tippedH), n2(t.otH), '', n2(t.salary), n2(t.reg), n2(t.otPay), n2(t.tips), n2(t.topUp), n2(t.pay), n2(t.reimb), n2(t.payout), t.hours ? n2(t.pay / t.hours) : '']);
  out.push([], ['Tip pool entered', n2(D.check.tipsIn)], ['Tips distributed', n2(D.check.tipsOut)], ['Difference (should be 0)', n2(D.check.diff)]);
  out.push([], ['Date', 'Total tips collected', 'Tipped hours that day']);
  D.days.forEach((d) => out.push([d.date, d.tips == null ? '' : n2(d.tips), n2(d.tippedH)]));
  out.push([], ['Date', 'Employee', 'Shift type', 'Time worked (H:MM)', 'Hours worked', 'Hourly rate', 'Tipped?', 'Regular pay', 'Overtime hours', 'Overtime extra', 'Tip share', 'Total pay', 'Pay / hour', 'In', 'Out', 'Note']);
  D.rows.forEach((r) =>
    out.push([r.date, r.name, r.type, r.hm, n2(r.h), n2(r.rate), r.tipped ? 'Yes' : 'No', n2(r.reg), n2(r.ot), n2(r.otPay), n2(r.tip), n2(r.total), r.h ? n2(r.total / r.h) : '', timeOf(r.in), timeOf(r.out), r.note])
  );
  const blob = new Blob([out.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }),
    a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'Payroll ' + D.from + ' to ' + D.to + '.csv';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 4000);
}
function payTipTotal() {
  let t = 0;
  document.querySelectorAll('.payday input').forEach((i) => (t += Number(String(i.value).replace(/[$,\s]/g, '')) || 0));
  const o = $('#paytipsum');
  if (o) o.textContent = pm(t);
}
document.addEventListener('input', (e) => {
  if (e.target.closest && e.target.closest('.payday')) payTipTotal();
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-paystep],[data-paysub],[data-payreload],[data-paycsv],[data-paywb],[data-payuse],[data-payposfill],[data-paytipsave],[data-paytypes],[data-payperson],[data-paymark],[data-payreopen],[data-payedit],[data-paycancel],[data-paysave],[data-paydel],[data-payadd]');
  if (!b || !payCan()) return;
  const d = b.dataset,
    D = PAY.d;
  if (d.paymark !== undefined || d.payreopen !== undefined) {
    if (b.disabled || PAY.saving) return;
    const mark = d.paymark !== undefined;
    payCall(mark ? 'markPaid' : 'reopen', { date: D ? D.from : PAY.date }, mark ? 'Marked paid – reports now use these numbers' : 'Reopened – reports show estimates again');
    return;
  }
  if (d.paystep !== undefined) {
    const cur = D && D.from <= PAY.date && D.to >= PAY.date ? [D.from, D.to] : periodOf(PAY.date || T());
    PAY.date = d.paystep === '0' ? T() : d.paystep === '-1' ? plus(cur[0], -1) : plus(cur[1], 1);
    PAY.errFor = '';
    render();
    return;
  }
  if (d.paysub) {
    PAY.sub = d.paysub;
    PAY.edit = '';
    render();
    return;
  }
  if (d.payreload !== undefined) return payLoad(true);
  if (!D) return;
  if (d.payedit !== undefined || d.payadd !== undefined || d.paycancel !== undefined) {
    if (PAY.saving === 'punch') return;
    PAY.edit = d.payedit !== undefined ? d.payedit : d.payadd !== undefined ? 'new:' + d.payadd : '';
    render();
    const f = document.querySelector('.payedit');
    if (f) {
      f.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const i = f.querySelector(d.payadd !== undefined ? 'select[name=name]' : 'input[name=' + (/^No clock/.test(f.textContent) || !f.elements.out.value ? 'out' : 'in') + ']');
      if (i) setTimeout(() => i.focus({ preventScroll: true }), 50);
    }
    return;
  }
  if (d.paysave !== undefined || d.paydel) {
    if (PAY.saving) return;
    const f = b.closest('form'),
      del = !!d.paydel;
    let call, p;
    if (del) {
      if (!confirm('Delete ' + first(d.n) + "'s punch? It comes off payroll.")) return;
      call = 'deletePunch';
      p = { id: d.paydel };
    } else {
      const v = (n) => (f.elements.namedItem(n) ? String(f.elements.namedItem(n).value || '').trim() : '');
      p = { id: d.paysave, name: v('name'), date: v('date'), in: v('in'), out: v('out'), note: v('note') };
      if (f.elements.namedItem('type')) p.type = v('type');
      if (!p.name) return toast('Pick who worked');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date) || p.date < D.from || p.date > D.to) return toast('Pick a day in this pay period (' + shortDay(D.from) + ' – ' + shortDay(D.to) + ')');
      if (!/^\d{2}:\d{2}$/.test(p.in)) return toast('Add the clock-in time');
      if (!/^\d{2}:\d{2}$/.test(p.out)) return toast('Add the clock-out time – payroll only counts finished shifts');
      if (p.out === p.in) return toast('In and out are the same time');
      const span = ((+p.out.slice(0, 2) * 60 + +p.out.slice(3)) - (+p.in.slice(0, 2) * 60 + +p.in.slice(3)) + 1440) % 1440;
      if (span > 16 * 60 && !confirm('That shift is ' + Math.floor(span / 60) + 'h ' + (span % 60) + 'm long. Save it anyway?')) return;
      call = 'savePunch';
    }
    PAY.saving = 'punch';
    render();
    let r = null;
    try {
      r = await act(call, p);
    } finally {
      PAY.saving = '';
    }
    if (r) {
      PAY.edit = '';
      if (f) DIRTY_FORMS.delete(formKey(f));
      toast(del ? 'Punch deleted' : p.id ? 'Shift saved' : 'Shift added');
      await payLoad(true);
    } else if (payHere()) render();
    return;
  }
  if (d.paycsv !== undefined) return payCsv(D);
  if (d.paywb !== undefined) {
    const r = await payCall('workbook', {});
    if (r && r.url) {
      toast(r.warn && r.warn.length ? 'Workbook updated – check its warnings' : 'Workbook updated');
      payLoad(true);
    }
    return;
  }
  if (d.payuse) {
    const i = document.querySelector(`.payday input[name="t-${d.payuse}"]`);
    if (i) {
      i.value = Number(d.v).toFixed(2);
      i.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return;
  }
  if (d.payposfill !== undefined) {
    D.days.forEach((x) => {
      const i = document.querySelector(`.payday input[name="t-${x.date}"]`);
      if (i && !i.value && x.pos != null && x.date <= T()) {
        i.value = x.pos.toFixed(2);
        i.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    return;
  }
  if (d.paytipsave !== undefined) {
    const f = b.closest('form'),
      tips = {};
    f.querySelectorAll('.payday input').forEach((i) => (tips[i.name.slice(2)] = i.value.trim()));
    const r = await payCall('tips', { tips }, 'Tips saved');
    if (r) DIRTY_FORMS.delete(formKey(f));
    return;
  }
  if (d.paytypes !== undefined) {
    const f = b.closest('form'),
      types = [...f.querySelectorAll('input[name="tt"]:checked')].map((i) => i.value);
    const r = await payCall('tipTypes', { types }, 'Saved');
    if (r) DIRTY_FORMS.delete(formKey(f));
    return;
  }
  if (d.payperson) {
    const f = b.closest('form');
    const r = await payCall('person', { name: d.payperson, minPay: f.elements.min.value.trim(), salary: f.elements.salary ? f.elements.salary.value.trim() : undefined, never: f.elements.never.checked ? '1' : '0' }, 'Saved for ' + first(d.payperson));
    if (r) DIRTY_FORMS.delete(formKey(f));
  }
});

/* ---------- tools (barista calculators and guides; nothing here saves to the sheet) ---------- */
const TOOL = { v: '', val: {}, mode: { strength: 'filter', ratio: 'c2w' }, cat: -1, notes: [], st: {}, cups: { uni: [1, 1, 1, 1, 1], clean: [1, 1, 1, 1, 1], sweet: [1, 1, 1, 1, 1] }, cup: { start: 0, held: 0 }, dial: { esp: '', taste: '', time: '', out: '', dose: '' } };
const TOOLS_LIST = [
  ['strength', '◉', 'Coffee strength', 'Ratio, TDS and extraction on a brewing chart'],
  ['ratio', '⚖', 'Ratio & batch', 'Coffee to water, water to coffee, cold brew'],
  ['dialhelp', '◎', 'Dial-in helper', "Shot tastes off? What to change"],
  ['wheel', '❀', 'Flavor wheel', 'Find the words and build tasting notes'],
  ['cupping', '☕︎', 'Cupping guide', 'Protocol steps, timer and score sheet', 'nostaff'],
  ['cuplog', '▤', 'Cupping records', 'Saved score sheets and branded PDFs', 'lead'],
  ['drawer', '$', 'Drawer calculator', 'Count, deposit and which bills to pull'],
  ['units', '⇄', 'Unit converter', 'Grams, ounces, cups, gallons, °F and °C'],
];
const tNum = (k) => {
  const v = parseFloat(TOOL.val[k]);
  return isFinite(v) ? v : null;
};
const tFix = (n, d) => (n == null || !isFinite(n) ? '–' : Number(n.toFixed(d == null ? 1 : d)).toLocaleString(undefined, { maximumFractionDigits: d == null ? 1 : d }));
/** A number field that remembers its value while you move between tools. */
const tIn = (k, label, ph, unit, extra) =>
  `<label class="f"><span>${label}${unit ? ` <span class="tlunit">(${unit})</span>` : ''}</span><input name="${k}" data-tl="${k}" type="number" inputmode="decimal" step="any" min="0" placeholder="${esc(ph || '')}" value="${esc(TOOL.val[k] == null ? '' : TOOL.val[k])}" ${extra || ''}></label>`;
const tSel = (k, opts, def) => {
  const cur = TOOL.val[k] || def;
  return `<select name="${k}" data-tl="${k}" aria-label="Unit">${opts.map(([v, n]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
};
const tSeg = (group, opts) => `<div class="seg">${opts.map(([k, n]) => `<button data-tlmode="${group}:${k}" aria-pressed="${TOOL.mode[group] === k}">${n}</button>`).join('')}</div>`;
const tBack = () => `<button class="btn sm" data-tool="" style="margin-bottom:6px">‹ Tools</button>`;

/** The shop's espresso spec, read from the Recipes tab (e.g. "18g … 26–30 sec"), so the tools follow the recipe. */
function espSpec() {
  const R = (typeof RECIPES === 'function' ? RECIPES() : []).filter((r) => r.type !== 'Prep' && /espresso/i.test(r.name || ''));
  const r = R.find((x) => /^(double\s+)?espresso(\s+shot)?s?$/i.test(String(x.name).trim())) || R[0];
  if (!r) return null;
  const txt = [r.size, ...(r.ing || []), ...(r.steps || []), r.notes].filter(Boolean).join(' · ');
  const tm = txt.match(/(\d{2})\s*(?:–|-|to)\s*(\d{2})\s*(?:s\b|sec)/i),
    yl = txt.match(/(\d+(?:\.\d+)?)\s*g\s*(?:out|yield|in the cup|liquid|beverage)/i) || txt.match(/(?:yield|out)[^\d]{0,12}(\d+(?:\.\d+)?)\s*g\b/i),
    ds = txt.match(/(\d+(?:\.\d+)?)\s*g\s*(?:in\b|dose|of (?:ground )?coffee)/i) || txt.match(/(?:dose|in)[^\d]{0,12}(\d+(?:\.\d+)?)\s*g\b/i) || txt.match(/(\d+(?:\.\d+)?)\s*g\b/i);
  const o = { name: r.name, id: r.id, dose: ds ? Number(ds[1]) : null, yield: yl ? Number(yl[1]) : null, t0: tm ? Number(tm[1]) : null, t1: tm ? Number(tm[2]) : null };
  if (o.yield && o.dose && o.yield === o.dose) o.yield = null; // the same number matched twice
  return o.dose || o.t0 ? o : null;
}
const specLine = (s) => [s.dose && s.dose + ' g in', s.yield && s.yield + ' g out', s.t0 && s.t0 + '–' + s.t1 + ' sec'].filter(Boolean).join(' · ');

function viewTools() {
  if (!on('tools')) return viewMoreList();
  const V = { strength: toolStrength, ratio: toolRatio, dialhelp: toolDialHelp, wheel: toolWheel, cupping: toolCupping, cuplog: toolCupLog, cuprec: toolCupRec, drawer: toolDrawer, units: toolUnits };
  if (staffOnly() && /^cup/.test(TOOL.v)) TOOL.v = ''; // cupping is for Leads and Managers
  if (roX() && /^(drawer|dialhelp)$/.test(TOOL.v)) TOOL.v = ''; // café tools
  if (V[TOOL.v]) return V[TOOL.v]();
  if (roX()) return back() + roX().toolsHub();
  return `${back()}<h1>Tools</h1><p class="sub" style="margin:-4px 4px 12px">Calculators and guides for the bar. ${can('cup') ? 'Only Cupping records are saved – the rest stays on this phone.' : 'Nothing here is saved or sent anywhere.'}</p>
    <div class="tlgrid">${TOOLS_LIST.filter((t) => (t[4] !== 'lead' || can('cup')) && (t[4] !== 'nostaff' || !staffOnly())).map(([k, ic, n, s]) => `<button class="tlcard" data-tool="${k}"><span class="tlic" aria-hidden="true">${ic}</span><b>${n}</b><span class="sub">${s}</span></button>`).join('')}</div>`;
}

/* ----- coffee strength: brewing control chart ----- */
function strengthCalc() {
  const esp = TOOL.mode.strength === 'esp';
  if (esp) {
    const d = tNum('ed'), y = tNum('ey'), s = tNum('es'), t = tNum('et');
    const o = { esp, d, y, s, t, ratio: d && y ? y / d : null, bev: y };
    o.ey = d && y && t ? (y * t) / d : null;
    return o;
  }
  const d = tNum('fd'), w = tNum('fw'), b = tNum('fb'), t = tNum('ft');
  const o = { esp, d, w, t, ratio: d && w ? w / d : null };
  o.bevEst = !b && d && w ? Math.max(0, w - 2 * d) : null;
  o.bev = b || o.bevEst;
  o.ey = d && o.bev && t ? (o.bev * t) / d : null;
  return o;
}
/** x = extraction %, y = TDS %. k is the ratio line's slope: TDS = EY × dose ÷ beverage. */
function brewChart(c) {
  const W = 320, H = 240, L = 40, Rr = 10, Tp = 10, B = 34, pw = W - L - Rr, ph = H - Tp - B;
  const X = (v) => L + ((v - c.x0) / (c.x1 - c.x0)) * pw, Y = (v) => Tp + ph - ((v - c.y0) / (c.y1 - c.y0)) * ph;
  let g = '';
  for (let v = c.x0; v <= c.x1 + 1e-9; v += c.xs) g += `<line x1="${X(v)}" x2="${X(v)}" y1="${Tp}" y2="${Tp + ph}" class="tlgl"/><text x="${X(v)}" y="${Tp + ph + 14}" text-anchor="middle" class="tltk">${v}</text>`;
  for (let v = c.y0; v <= c.y1 + 1e-9; v += c.ys) g += `<line x1="${L}" x2="${L + pw}" y1="${Y(v)}" y2="${Y(v)}" class="tlgl"/><text x="${L - 5}" y="${Y(v) + 3}" text-anchor="end" class="tltk">${Number(v.toFixed(2))}</text>`;
  const [bx0, bx1, by0, by1] = c.box;
  g += `<rect x="${X(bx0)}" y="${Y(by1)}" width="${X(bx1) - X(bx0)}" height="${Y(by0) - Y(by1)}" class="tlbox"/>`;
  const zx = [(c.x0 + bx0) / 2, (bx0 + bx1) / 2, (bx1 + c.x1) / 2], zy = [(by1 + c.y1) / 2, (by0 + by1) / 2, (c.y0 + by0) / 2];
  const zn = [['Strong · under', 'Strong', 'Strong · bitter'], ['Under-extracted', 'Ideal', 'Over-extracted'], ['Weak · under', 'Weak', 'Weak · bitter']];
  zy.forEach((yy, r) => zx.forEach((xx, i) => (g += `<text x="${X(xx)}" y="${Y(yy) + 3}" text-anchor="middle" class="tlzone${r === 1 && i === 1 ? ' tlzi' : ''}">${zn[r][i]}</text>`)));
  if (c.k) g += `<g clip-path="url(#tlclip)"><line x1="${X(c.x0)}" y1="${Y(c.x0 * c.k)}" x2="${X(c.x1)}" y2="${Y(c.x1 * c.k)}" class="tlline"/></g>`;
  if (c.pt) {
    const px = Math.min(Math.max(c.pt[0], c.x0), c.x1), py = Math.min(Math.max(c.pt[1], c.y0), c.y1);
    g += `<circle cx="${X(px)}" cy="${Y(py)}" r="6.5" class="tlpt"/>`;
  }
  g += `<text x="${L + pw / 2}" y="${H - 4}" text-anchor="middle" class="tlax">Extraction %</text><text x="11" y="${Tp + ph / 2}" text-anchor="middle" class="tlax" transform="rotate(-90 11 ${Tp + ph / 2})">Strength (TDS %)</text>`;
  return `<svg class="tlchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Brewing control chart"><defs><clipPath id="tlclip"><rect x="${L}" y="${Tp}" width="${pw}" height="${ph}"/></clipPath></defs>${g}</svg>`;
}
function strengthOut() {
  const o = strengthCalc();
  const C = o.esp ? { x0: 14, x1: 26, xs: 2, y0: 6, y1: 14, ys: 2, box: [18, 22, 8, 12] } : { x0: 14, x1: 26, xs: 2, y0: 0.8, y1: 1.8, ys: 0.2, box: [18, 22, 1.15, 1.35] };
  C.k = o.d && o.bev ? o.d / o.bev : null;
  C.pt = o.ey != null ? [o.ey, o.t] : null;
  const [ex0, ex1, ty0, ty1] = C.box;
  let lines = [];
  if (o.ratio) lines.push(`<b>Ratio 1:${tFix(o.ratio, 1)}</b>${o.bevEst ? ` · about ${tFix(o.bevEst, 0)} g in the cup (grounds hold ~2 g water per g)` : ''}`);
  if (o.ey != null) {
    const eOk = o.ey >= ex0 && o.ey <= ex1, tOk = o.t >= ty0 && o.t <= ty1;
    lines.push(`<b>Extraction ${tFix(o.ey, 1)}%</b> · strength ${tFix(o.t, 2)}% TDS ${eOk && tOk ? '<span class="pill ok">In the target</span>' : ''}`);
    const fix = [];
    if (o.ey < ex0) fix.push(o.esp ? 'Under-extracted: grind finer or pull a longer shot.' : 'Under-extracted: grind finer, brew longer or use hotter water.');
    if (o.ey > ex1) fix.push(o.esp ? 'Over-extracted: grind coarser or pull a shorter shot.' : 'Over-extracted: grind coarser or shorten the brew.');
    if (o.t < ty0) fix.push(o.esp ? 'Weak: pull less liquid for the same dose (tighter ratio).' : 'Weak: use more coffee for the same water (tighter ratio).');
    if (o.t > ty1) fix.push(o.esp ? 'Strong: pull more liquid for the same dose.' : 'Strong: use more water for the same coffee (looser ratio).');
    if (fix.length) lines.push(fix.join(' '));
  } else if (C.k) {
    const lo = ex0 * C.k, hi = ex1 * C.k, inBand = hi >= ty0 && lo <= ty1;
    lines.push(`At this ratio, a ${ex0}–${ex1}% extraction lands at <b>${tFix(lo, o.esp ? 1 : 2)}–${tFix(hi, o.esp ? 1 : 2)}% TDS</b>${inBand ? ' – inside the strength target.' : lo > ty1 ? ' – stronger than the target. Add water.' : ' – weaker than the target. Add coffee.'}`);
    lines.push('<span class="sub">Have a refractometer? Add the TDS reading to plot the brew.</span>');
  }
  if (o.esp && o.s) {
    const sp = espSpec();
    if (sp && sp.t0) lines.push(o.s < sp.t0 ? `${o.s} sec is <b>fast</b> for the recipe (${sp.t0}–${sp.t1}).` : o.s > sp.t1 ? `${o.s} sec is <b>slow</b> for the recipe (${sp.t0}–${sp.t1}).` : `${o.s} sec is on the recipe time.`);
  }
  return `${brewChart(C)}<div class="hint tlres" style="margin:8px 0 0">${lines.length ? lines.join('<br>') : 'Enter the dose and water to see the ratio and where it lands.'}</div>`;
}
function toolStrength() {
  const esp = TOOL.mode.strength === 'esp', sp = espSpec();
  return `${tBack()}<h1>Coffee strength</h1>${tSeg('strength', [['filter', 'Brewed coffee'], ['esp', 'Espresso']])}
    <div class="card"><form class="stack" data-form="tl-strength" onsubmit="return false">${
      esp
        ? `${sp ? `<div class="sub">Recipe (${esc(sp.name)}): <b>${esc(specLine(sp))}</b></div>` : ''}<div class="tltwo">${tIn('ed', 'Dose', sp && sp.dose ? sp.dose : '18', 'g')}${tIn('ey', 'Yield', sp && sp.yield ? sp.yield : '38', 'g')}${tIn('es', 'Time', '28', 'sec')}${tIn('et', 'TDS', '9.5', '% · optional')}</div>`
        : `<div class="tltwo">${tIn('fd', 'Coffee', '20', 'g')}${tIn('fw', 'Water', '320', 'g')}${tIn('fb', 'Brewed coffee', 'Optional', 'g')}${tIn('ft', 'TDS', '1.30', '% · optional')}</div>`
    }</form><div id="tlout" style="padding:0 14px 14px">${strengthOut()}</div></div>
    <details class="card tlmore"><summary>How to read this</summary><div class="sub" style="padding:0 14px 14px">
      <p><b>Strength</b> (TDS) is how much coffee is dissolved in the cup – what a refractometer reads. <b>Extraction</b> is how much of the dry coffee ended up in the cup. ${esp ? 'For espresso, 18–22% extraction at 8–12% TDS is a common starting window – taste decides.' : 'The shaded box is the classic gold-cup window: 18–22% extraction at 1.15–1.35% TDS.'}</p>
      <p>The line is your ratio. Grinding finer or coarser slides you <b>along</b> the line; changing the ratio <b>moves</b> the line.</p>
      <p>Extraction = brewed coffee (g) × TDS ÷ dose (g).</p></div></details>`;
}

/* ----- ratio & batch ----- */
const ML = { g: 1, ml: 1, floz: 29.5735, cup: 236.588, qt: 946.353, gal: 3785.41, l: 1000 };
const VOL_OPTS = [['ml', 'g / ml'], ['floz', 'fl oz'], ['cup', 'cups'], ['qt', 'quarts'], ['gal', 'gallons'], ['l', 'liters']];
const volLine = (ml) => `${tFix(ml, 0)} g/ml · ${tFix(ml / ML.floz, 1)} fl oz · ${tFix(ml / ML.l, 2)} L · ${tFix(ml / ML.gal, 2)} gal`;
const wLine = (g) => `<b>${tFix(g, g < 100 ? 1 : 0)} g</b> · ${tFix(g / 28.3495, 2)} oz${g > 400 ? ` · ${tFix(g / 453.592, 2)} lb` : ''}`;
function ratioOut() {
  const m = TOOL.mode.ratio;
  if (m === 'c2w') {
    const c = tNum('rc'), n = tNum('rn') || 16;
    if (!c) return 'Enter the coffee to see the water.';
    const w = c * n;
    return `Water: <b>${volLine(w)}</b><br><span class="sub">Brewed: about ${tFix(Math.max(0, w - 2 * c) / ML.floz, 1)} fl oz (grounds hold ~2 g water per g)</span>`;
  }
  if (m === 'w2c') {
    const w = tNum('rw'), n = tNum('rn') || 16;
    if (!w) return 'Enter the water to see the coffee.';
    const ml = w * ML[TOOL.val.rwu || 'ml'];
    return `Coffee: ${wLine(ml / n)}<br><span class="sub">for ${volLine(ml)} of water at 1:${tFix(n, 1)}</span>`;
  }
  const c = tNum('cc'), a = tNum('ca') || 5, x = tNum('cx') == null ? 1 : tNum('cx');
  if (!c) return 'Enter the coffee for the batch.';
  const water = c * a, conc = Math.max(0, water - 2.5 * c), total = conc * (1 + x);
  return `Brew with <b>${volLine(water)}</b> of water<br>Makes about <b>${tFix(conc / ML.gal, 2)} gal</b> of concentrate (${tFix(conc / ML.floz, 0)} fl oz)<br>Mixed 1 part concentrate to ${tFix(x, 2)} water: about <b>${tFix(total / ML.gal, 2)} gal</b> to serve (${tFix(total / ML.floz / 16, 0)} × 16 oz)<br><span class="sub">Grounds hold about 2–3 g of water per g, so yields are estimates. Check against your cold brew recipe.</span>`;
}
function toolRatio() {
  const m = TOOL.mode.ratio;
  const body =
    m === 'c2w'
      ? `<div class="tltwo">${tIn('rc', 'Coffee', '22', 'g')}${tIn('rn', 'Ratio 1:', '16')}</div>`
      : m === 'w2c'
        ? `<div class="tltwo"><label class="f">Water<span class="tlu"><input name="rw" data-tl="rw" type="number" inputmode="decimal" step="any" min="0" placeholder="1" value="${esc(TOOL.val.rw || '')}">${tSel('rwu', VOL_OPTS, 'ml')}</span></label>${tIn('rn', 'Ratio 1:', '16')}</div>`
        : `<div class="tltwo">${tIn('cc', 'Coffee', '454', 'g')}${tIn('ca', 'Brew ratio 1:', '5')}${tIn('cx', 'Dilute: water per 1 part', '1', 'parts')}</div>`;
  return `${tBack()}<h1>Ratio & batch</h1>${tSeg('ratio', [['c2w', 'Coffee → water'], ['w2c', 'Water → coffee'], ['cold', 'Cold brew']])}
    <div class="card"><form class="stack" data-form="tl-ratio-${m}" onsubmit="return false">${body}</form><div id="tlout" class="hint tlres" style="margin:0 14px 14px">${ratioOut()}</div></div>
    <p class="sub" style="margin:0 4px">Common ratios: pour-over and batch brew 1:15–1:17 · espresso 1:2 by weight. The shop's recipes win over these.</p>`;
}

/* ----- dial-in helper ----- */
/* ----- dial-in helper: baristas only change the grind. Water flow never changes; on a by-weight espresso the grinder
   weighs the dose (off = calibrate the grinder), on a by-time espresso the shot time is set on the machine and never changed.
   The espressos and their targets come from Manager › Setup › Espresso dial-in (server 5.50); built-in until then. ----- */
const ESP_DEFAULT = [
  { name: 'Timberline', by: 'Weight', dose: '18', out: '38-42', time: '26-30', notes: '' },
  { name: 'Barrel Aged', by: 'Time', dose: '', out: '', time: '20-30', notes: 'It runs inconsistent, so the time range is wide.' },
];
const espProfiles = () => (data && Array.isArray(data.espresso) ? data.espresso : ESP_DEFAULT);
const espRange = (t) => {
  const m = String(t || '').match(/(\d+(?:\.\d+)?)\s*(?:[-–]|to)\s*(\d+(?:\.\d+)?)/);
  if (m) return [Number(m[1]), Number(m[2])];
  const one = String(t || '').match(/(\d+(?:\.\d+)?)/);
  return one ? [Number(one[1]), Number(one[1])] : null;
};
const rangeTxt = (r, unit) => (r ? (r[0] === r[1] ? r[0] : r[0] + '–' + r[1]) + ' ' + unit : '');
/** The espresso picked on the helper (remembered on this device). */
function espNow() {
  const P = espProfiles();
  if (!P.length) return null;
  const want = TOOL.dial.esp || load('pt-esp') || '';
  return P.find((p) => p.name === want) || P[0];
}
/** Lead override: how far under the time or weight range a good-tasting shot may be kept (Setup › Lead override margin). */
const espMargin = () => {
  const t = data && data.espOverride !== undefined ? String(data.espOverride || '') : '2 sec, 2 g',
    sec = t.match(/(\d+(?:\.\d+)?)\s*s/i),
    g = t.match(/(\d+(?:\.\d+)?)\s*g/i);
  return sec || g ? { sec: sec ? Number(sec[1]) : 0, g: g ? Number(g[1]) : 0, txt: [sec && sec[1] + ' sec', g && g[1] + ' g'].filter(Boolean).join(' / ') } : null;
};
/** Tastes good and only on the low side (fast and/or light), never slow or heavy, and overrides are on. */
function ovrCase(D, E) {
  if (!E || D.taste !== 'good' || !espMargin()) return null;
  const weigh = E.by === 'Weight',
    tR = espRange(E.time),
    oR = weigh ? espRange(E.out) : null,
    fast = !!tR && D.time === 'fast',
    light = !!oR && D.out === 'under',
    M = espMargin();
  if (!(fast || light) || D.time === 'slow' || (oR && D.out === 'over')) return null;
  if ((fast && !M.sec) || (light && !M.g)) return null;
  return { fast, light, tR, oR, M };
}
const DH_TASTE = [['sour', 'Sour / thin'], ['weak', 'Weak / watery'], ['bitter', 'Bitter / harsh'], ['good', 'Tastes good']];
/** The answer: grind finer, coarser, keep it – or, on a by-weight espresso with the dose off, calibrate the grinder. */
function dialAdvice(D, E) {
  if (!E) return '';
  const tR = espRange(E.time),
    oR = espRange(E.out),
    weigh = E.by === 'Weight',
    T = tR ? rangeTxt(tR, 'sec') : '',
    O = oR ? rangeTxt(oR, 'g') : '';
  if (weigh && E.dose && D.dose === 'off')
    return `<b>Don't touch the grind – the grinder needs calibrating.</b> The dose should be ${esc(E.dose)} g. Tell a lead or manager, and dial in again once it's weighing ${esc(E.dose)} g.`;
  const need = [tR && !D.time, weigh && oR && !D.out].some(Boolean); // the dose check is only needed when it's off
  if (need) return '';
  // what the numbers say: +1 finer, -1 coarser, 0 on target
  const tv = D.time === 'fast' ? 1 : D.time === 'slow' ? -1 : 0,
    ov = !weigh || !oR ? 0 : D.out === 'over' ? 1 : D.out === 'under' ? -1 : 0;
  const oc = ovrCase(D, E);
  if (oc) {
    if (DIAL.ovr) return `<b>Approved by ${esc(first(DIAL.ovr.by))} – keep this grind.</b> Lead override: ${esc(DIAL.ovr.txt)}, tastes good. Log it so the next shift knows.`;
    const what = [oc.fast && 'fast', oc.light && 'light'].filter(Boolean).join(' and '),
      fix = oc.fast && oc.light ? 'pull another shot' : oc.fast ? 'grind one step finer' : 'grind one step coarser';
    return `<b>Tastes good, but a little ${what}.</b> Normally: ${fix}. If it's only slightly under (no more than ${esc(oc.M.txt)} under), a lead or manager can approve keeping it.`;
  }
  const finer = (why) => `<b>Grind finer – one step.</b> ${why} Pull another shot and check again.`,
    coarser = (why) => `<b>Grind coarser – one step.</b> ${why} Pull another shot and check again.`;
  if (tv && ov && tv !== ov)
    return `<b>Pull one more shot before changing anything.</b> The time and the weight point different ways (${tv > 0 ? 'fast but light' : 'slow but heavy'}). If it happens again, tell a lead or manager – the grinder may need calibrating.`;
  const dir = tv || ov;
  if (dir > 0)
    return finer(
      (tv > 0 ? `It ran under ${tR[0]} sec` : `It came out over ${oR[1]} g`) +
        (tv > 0 && ov > 0 ? ` and over ${oR[1]} g` : '') +
        ' – the grind is too coarse.'
    );
  if (dir < 0)
    return coarser(
      (tv < 0 ? `It ran over ${tR[1]} sec` : `It came out under ${oR[0]} g`) +
        (tv < 0 && ov < 0 ? ` and under ${oR[0]} g` : '') +
        ' – the grind is too fine.'
    );
  // on target: taste decides
  if (!D.taste) return '<p class="sub" style="margin:0">On target. How does it taste?</p>';
  if (D.taste === 'good') return `<b>Keep it.</b> On target and tasting good – log the dial-in so the next shift starts here.`;
  if (D.taste === 'bitter')
    return `<b>Grind a touch coarser.</b> It's on target but bitter. Go the smallest step coarser – it should still land in ${[T, O].filter(Boolean).join(' and ')}.`;
  return `<b>Grind a touch finer.</b> It's on target but ${D.taste === 'weak' ? 'thin' : 'sour'}. Go the smallest step finer – it should still land in ${[T, O].filter(Boolean).join(' and ')}.`;
}
/** The helper: pick the espresso, see its targets, answer what happened, get the grind change. */
function dialHelpBlock() {
  const D = TOOL.dial,
    P = espProfiles(),
    E = espNow();
  if (!E) return '';
  const seg = (k, opts) => `<div class="seg tlwrap">${opts.map(([v, n]) => `<button type="button" data-tldial="${k}:${esc(v)}" aria-pressed="${D[k] === v}">${esc(n)}</button>`).join('')}</div>`;
  const tR = espRange(E.time),
    oR = espRange(E.out),
    weigh = E.by === 'Weight';
  const targets = [weigh && E.dose ? 'Grinder dose ' + esc(E.dose) + ' g' : '', oR && weigh ? rangeTxt(oR, 'g out') : '', tR ? rangeTxt(tR, 'sec') : ''].filter(Boolean).join(' · ');
  const how = weigh
    ? 'The grinder weighs the dose. Only change the grind.'
    : 'The shot time is set on the machine – never change it. Only change the grind; it moves the weight and the time.';
  const adv = dialAdvice(D, E);
  return `<h2>Dial-in helper</h2>
    ${P.length > 1 ? `<div class="seg tlwrap">${P.map((p) => `<button type="button" data-tldial="esp:${esc(p.name)}" aria-pressed="${p.name === E.name}">${esc(p.name)}</button>`).join('')}</div>` : ''}
    <div class="hint"><b>${esc(E.name)}</b>${targets ? ' · ' + targets : ''}<br>${how}${E.notes ? ' ' + esc(E.notes) : ''}</div>
    ${weigh && E.dose ? `<h3 class="dhq">Dose on the scale</h3>${seg('dose', [['ok', esc(E.dose) + ' g'], ['off', 'Not ' + esc(E.dose) + ' g']])}` : ''}
    ${tR ? `<h3 class="dhq">Shot time</h3>${seg('time', [['fast', 'Under ' + tR[0] + ' sec'], ['on', rangeTxt(tR, 'sec')], ['slow', 'Over ' + tR[1] + ' sec']])}` : ''}
    ${weigh && oR ? `<h3 class="dhq">Weight out</h3>${seg('out', [['under', 'Under ' + oR[0] + ' g'], ['on', rangeTxt(oR, 'g')], ['over', 'Over ' + oR[1] + ' g']])}` : ''}
    <h3 class="dhq">Taste</h3>${seg('taste', DH_TASTE)}
    ${adv ? `<div class="card"><div class="row"><div class="txt">${adv}</div></div></div>` : '<p class="sub" style="margin:0 4px 12px">Answer the questions above to get the next step.</p>'}
    ${ovrPanel(D, E)}`;
}
/** Lead override: the real numbers, who approves (a lead or manager), and the approve button. */
function ovrPanel(D, E) {
  const oc = ovrCase(D, E);
  if (!oc || DIAL.ovr) return '';
  const leads = (data.people || []).filter((p) => /^(Lead|Manager)$/.test(p.role)),
    canMe = !shop() && lead();
  if (!shop() && !canMe) return `<p class="sub" style="margin:0 4px 12px">Only a lead or manager can approve an override – ask them to approve it on their phone or on the iPad.</p>`;
  const num = (n, label, ph) => `<label class="f">${label}<input name="${n}" type="number" step="0.1" inputmode="decimal" placeholder="${ph}"></label>`;
  return `<h3 class="dhq">Lead override</h3><div class="card"><form class="stack" data-form="dialovr" onsubmit="return false">
    <div class="trtwo">${oc.fast ? num('ot', 'Actual time (sec)', 'e.g. ' + (oc.tR[0] - 1)) : ''}${oc.light ? num('ow', 'Actual weight out (g)', 'e.g. ' + (oc.oR[0] - 1)) : ''}</div>
    ${shop() ? `<label class="f">Lead or manager approving<select name="by"><option value="">Pick your name…</option>${leads.map((p) => `<option>${esc(p.name)}</option>`).join('')}</select></label>` : ''}
    ${DIAL.ovrErr ? `<p class="kerr" role="alert">${esc(DIAL.ovrErr)}</p>` : ''}
    <button type="button" class="btn go" data-dialovr>Approve – keep this grind${canMe ? ' (as ' + esc(first(data.me.name)) + ')' : ''}</button>
    <p class="sub" style="margin:0">Up to ${esc(oc.M.txt)} under the target, and only when it tastes good. It's logged with your name.</p></form></div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-dialovr]');
  if (!b || !data) return;
  const f = b.closest('form'),
    val = (n) => (f.elements.namedItem(n) ? String(f.elements.namedItem(n).value).trim() : ''),
    E = espNow(),
    oc = ovrCase(TOOL.dial, E);
  if (!oc) return;
  const by = shop() ? val('by') : data.me.name,
    t = Number(val('ot')),
    w = Number(val('ow'));
  DIAL.ovrErr = '';
  if (!by) DIAL.ovrErr = 'Pick the lead or manager approving it';
  else if (oc.fast && !t) DIAL.ovrErr = 'Enter the actual shot time';
  else if (oc.light && !w) DIAL.ovrErr = 'Enter the actual weight out';
  else if (oc.fast && t < oc.tR[0] - oc.M.sec) DIAL.ovrErr = t + ' sec is more than ' + oc.M.sec + ' sec under – too far for an override. Grind finer.';
  else if (oc.light && w < oc.oR[0] - oc.M.g) DIAL.ovrErr = w + ' g is more than ' + oc.M.g + ' g under – too far for an override. Grind coarser.';
  if (DIAL.ovrErr) return render();
  DIAL.ovr = { by, time: oc.fast ? t : '', out: oc.light ? w : '', txt: [oc.fast && t + ' sec', oc.light && w + ' g'].filter(Boolean).join(', ') };
  toast('Override approved by ' + first(by) + (moreView === 'dialin' ? ' · save the dial-in to log it' : ''));
  render();
});
function toolDialHelp() {
  return `${tBack()}<h1>Dial-in helper</h1>${dialHelpBlock()}
    ${on('dialin') ? `<div class="btns" style="margin-bottom:12px"><button class="btn go" data-more="dialin">Log a dial-in</button></div>` : ''}
    <h2>Ground rules</h2><div class="card"><div class="row"><div class="txt sub">
      The grind is the only thing baristas change – <b>one step at a time</b>, then pull again. · Water flow never changes. · Never change the shot time on a by-time espresso. · On a by-weight espresso, a dose that's off means the grinder needs calibrating – tell a lead or manager. · Purge a shot's worth after changing the grind, and taste every shot.</div></div></div>`;
}

/* ----- flavor wheel ----- */
const WHEEL = [
  ['Fruity', '#c8473d', 'Bright, juicy – often washed or natural coffees from high elevations.', [['Berry', 'blackberry, raspberry, blueberry, strawberry, cranberry'], ['Citrus', 'lemon, lime, orange, grapefruit, tangerine'], ['Stone fruit', 'cherry, peach, apricot, plum, nectarine'], ['Tropical', 'pineapple, mango, passion fruit, papaya, guava'], ['Orchard & grape', 'red apple, green apple, pear, white grape, red grape'], ['Dried fruit', 'raisin, prune, date, fig, dried cherry']]],
  ['Floral', '#a85f9b', 'Delicate aromatics – easiest to catch as the cup cools.', [['Flowers', 'jasmine, rose, orange blossom, lavender, hibiscus, honeysuckle'], ['Tea-like', 'black tea, green tea, chamomile, bergamot, lemongrass']]],
  ['Sweet', '#d29229', 'Sugar browning and ripe fruit – good roasting and good extraction.', [['Sugars', 'brown sugar, cane sugar, molasses, maple syrup, honey'], ['Caramelized', 'caramel, toffee, butterscotch, burnt sugar'], ['Vanilla & candy', 'vanilla, marshmallow, nougat, candied fruit']]],
  ['Nutty & cocoa', '#8a5a3b', 'Comfortable, familiar flavors – common in Brazil and blends.', [['Nutty', 'almond, hazelnut, peanut, walnut, pecan, macadamia'], ['Cocoa', 'milk chocolate, dark chocolate, cocoa powder, cacao nib']]],
  ['Spice', '#b4652c', 'Warm or sharp spice notes.', [['Warm spice', 'cinnamon, clove, nutmeg, allspice, cardamom'], ['Sharp', 'black pepper, ginger, anise']]],
  ['Roasted', '#5b4636', 'Roast-driven flavors – pleasant in moderation, harsh when pushed.', [['Grain & toast', 'malt, toast, graham cracker, cereal, biscuit'], ['Roast', 'smoky, roasty, tobacco, burnt, ashy']]],
  ['Sour & fermented', '#8f9a2b', 'Can be lively (winey) or a flaw (vinegar). Sour can also mean under-extracted.', [['Acids', 'tart, sour, malic (apple), citric (lemon), acetic (vinegar)'], ['Fermented', 'winey, boozy, rum, overripe, funky']]],
  ['Green & earthy', '#4f8a4b', 'Herbal and vegetal notes – pleasant when light, a flaw when grassy.', [['Fresh', 'herbal, grassy, pea pod, under-ripe, green pepper'], ['Earthy & woody', 'earthy, woody, cedar, mushroom, leather']]],
  ['Off-flavors', '#767b80', 'Defects – flag these. Check the beans, the grinder and the water.', [['Stale', 'papery, cardboard, flat, stale'], ['Taints', 'musty, moldy, rubbery, medicinal, potato, chemical']]],
];
const WHEEL_ST = [['Body', 'tea-like, light, silky, round, creamy, syrupy, heavy'], ['Acidity', 'muted, soft, balanced, bright, crisp, juicy, sharp'], ['Finish', 'short, clean, sweet, dry, lingering']];
function wheelSvg() {
  const C = 150, r0 = 44, r1 = 128, r2 = 142, n = WHEEL.length, step = (Math.PI * 2) / n;
  const pt = (r, a) => [C + r * Math.sin(a), C - r * Math.cos(a)];
  const arc = (ra, rb, a0, a1) => {
    const [x0, y0] = pt(rb, a0), [x1, y1] = pt(rb, a1), [x2, y2] = pt(ra, a1), [x3, y3] = pt(ra, a0), lg = a1 - a0 > Math.PI ? 1 : 0;
    return `M${x0.toFixed(1)},${y0.toFixed(1)} A${rb},${rb} 0 ${lg} 1 ${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} A${ra},${ra} 0 ${lg} 0 ${x3.toFixed(1)},${y3.toFixed(1)}Z`;
  };
  let g = '';
  WHEEL.forEach(([name, col, , subs], i) => {
    const a0 = i * step, a1 = a0 + step, mid = a0 + step / 2, sel = TOOL.cat === i, dim = TOOL.cat >= 0 && !sel;
    const off = sel ? 7 : 0, dx = off * Math.sin(mid), dy = -off * Math.cos(mid);
    let seg = `<path d="${arc(r0, r1, a0 + 0.004, a1 - 0.004)}" style="fill:${col}"/>`;
    subs.forEach((s, j) => {
      const s0 = a0 + (step * j) / subs.length, s1 = a0 + (step * (j + 1)) / subs.length;
      seg += `<path d="${arc(r1 + 2, r2, s0 + 0.006, s1 - 0.006)}" style="fill:${col};opacity:${0.45 + 0.4 * (j % 2)}"/>`;
    });
    const [tx, ty] = pt((r0 + r1) / 2 + 2, mid), words = name.split(' ');
    const lines = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [name];
    seg += `<text x="${tx.toFixed(1)}" y="${(ty - (lines.length - 1) * 6 + 4).toFixed(1)}" text-anchor="middle" class="tlwt">${lines.map((l, k) => `<tspan x="${tx.toFixed(1)}" dy="${k ? 12 : 0}">${esc(l)}</tspan>`).join('')}</text>`;
    g += `<g data-fw="${i}" role="button" tabindex="0" aria-label="${esc(name)}" aria-pressed="${sel}" class="tlwseg" style="transform:translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px);opacity:${dim ? 0.45 : 1}">${seg}</g>`;
  });
  const cn = TOOL.notes.length;
  g += `<circle cx="${C}" cy="${C}" r="${r0 - 4}" class="tlwc" data-fw="-1"/><text x="${C}" y="${C - 2}" text-anchor="middle" class="tlwcn">${cn || '•'}</text><text x="${C}" y="${C + 12}" text-anchor="middle" class="tlwcs">${cn ? 'picked' : 'tap a slice'}</text>`;
  return `<svg class="tlwheel" viewBox="0 0 300 300" aria-label="Flavor wheel">${g}</svg>`;
}
const tlChip = (attr, val, onn, label) => `<button class="tlchip" ${attr}="${esc(val)}" aria-pressed="${onn}">${esc(label || val)}</button>`;
function notesText() {
  const st = WHEEL_ST.map(([k]) => TOOL.st[k] && k + ': ' + TOOL.st[k]).filter(Boolean);
  return [TOOL.notes.length ? TOOL.notes.join(', ') : '', ...st].filter(Boolean).join(' · ');
}
function toolWheel() {
  const c = WHEEL[TOOL.cat];
  return `${tBack()}<h1>Flavor wheel</h1><p class="sub" style="margin:-4px 4px 8px">Smell and taste first, then tap a slice to find the words. Start broad (fruity?) and narrow down (citrus → orange).</p>
    <div class="card" style="padding:10px">${wheelSvg()}</div>
    ${c ? `<h2 style="color:${c[1]}">${esc(c[0])}</h2><p class="sub" style="margin:-4px 4px 8px">${esc(c[2])}</p><div class="card" style="padding:4px 12px 12px">${c[3].map(([s, words]) => `<div class="tlsub"><b>${esc(s)}</b><div class="tlchips">${words.split(', ').map((w) => tlChip('data-fwpick', w, TOOL.notes.indexOf(w) >= 0)).join('')}</div></div>`).join('')}</div>` : ''}
    <h2>Body, acidity & finish</h2><div class="card" style="padding:4px 12px 12px">${WHEEL_ST.map(([k, words]) => `<div class="tlsub"><b>${k}</b><div class="tlchips">${words.split(', ').map((w) => tlChip('data-fwst', k + '|' + w, TOOL.st[k] === w, w)).join('')}</div></div>`).join('')}</div>
    <h2>Tasting notes</h2><div class="card"><div class="row"><div class="txt" id="tlnotes">${notesText() ? esc(notesText()) : '<span class="sub">Tap words to build the note.</span>'}</div></div>
    <div class="btns" style="padding:0 14px 14px"><button class="btn go" data-tlcopy="notes" ${notesText() ? '' : 'disabled'}>Copy</button><button class="btn" data-fwclear ${notesText() ? '' : 'disabled'}>Clear</button></div></div>
    <p class="sub" style="margin:0 4px">Tip for guests: pick two or three notes they'll recognize ("milk chocolate, cherry, brown sugar"), not ten.</p>`;
}

/* ----- cupping ----- */
const CUP_STEPS = [
  [null, 'Set up', 'Roast samples light-medium, rested 8–24 hours. Five cups per coffee (it checks consistency). Clean, odor-free water at 200°F (93°C).'],
  [null, 'Weigh and grind', '8.25 g per 150 ml of water (scale to your cups – about 1:18). Grind each cup separately, a little coarser than drip, and purge the grinder with a bit of the next coffee between samples.'],
  [null, 'Dry fragrance', 'Within 15 minutes of grinding, smell the dry grounds. Note what you get before any water touches them.'],
  [0, 'Pour', 'Start the timer. Pour to the brim, making sure all the grounds are wet. Don\'t touch the cups now.'],
  [240, 'Break the crust', 'At 4:00, break the crust with three gentle stirs at the front of the cup, nose close. This is the wet aroma.'],
  [300, 'Skim', 'Skim the foam and floating grounds with two spoons. Rinse spoons in hot water between cups.'],
  [480, 'First taste (hot)', 'Around 8–10 minutes (about 160°F / 71°C): slurp hard to spray the palate. Flavor and aftertaste first.'],
  [720, 'As it cools', 'Around 140–160°F: acidity, body and balance. Keep tasting each cup in turn.'],
  [1080, 'Near room temperature', 'Sweetness, uniformity across the five cups and clean cup. Flavors change a lot as it cools – note them.'],
  [1500, 'Finish and score', 'Stop at about 70°F (21°C). Total the scores, then compare and talk it through.'],
];
const CUP_ATTR = [['frag', 'Fragrance / aroma'], ['flav', 'Flavor'], ['after', 'Aftertaste'], ['acid', 'Acidity'], ['body', 'Body'], ['bal', 'Balance'], ['over', 'Overall']];
const CUP_CUPS = [['uni', 'Uniformity'], ['clean', 'Clean cup'], ['sweet', 'Sweetness']];
const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const cupElapsed = () => (TOOL.cup.start ? (Date.now() - TOOL.cup.start) / 1000 : 0) + TOOL.cup.held;
function cupScore() {
  const att = CUP_ATTR.reduce((a, [k]) => a + (tNum('cs_' + k) == null ? 7.5 : tNum('cs_' + k)), 0);
  const cups = CUP_CUPS.reduce((a, [k]) => a + TOOL.cups[k].filter(Boolean).length * 2, 0);
  const def = 2 * (tNum('cs_taint') || 0) + 4 * (tNum('cs_fault') || 0);
  const tot = att + cups - def;
  return { att, cups, def, tot, grade: tot >= 90 ? 'Outstanding' : tot >= 85 ? 'Excellent' : tot >= 80 ? 'Very good · specialty' : 'Below specialty (under 80)' };
}
const cupCur = () => {
  if (!TOOL.cup.start && !TOOL.cup.held) return null;
  const c = CUP_STEPS.filter((x) => x[0] != null && cupElapsed() >= x[0]).pop();
  return c ? c[0] : null;
};
function cupNext() {
  const s = cupElapsed(), timed = CUP_STEPS.filter((x) => x[0] != null);
  const cur = timed.filter((x) => s >= x[0]).pop(), nxt = timed.find((x) => x[0] > s);
  return TOOL.cup.start || TOOL.cup.held ? `Now: <b>${esc(cur ? cur[1] : 'Pour')}</b>${nxt ? ` · next: ${esc(nxt[1])} in ${mmss(nxt[0] - s)}` : ''}${TOOL.cup.start ? '' : ' · paused'}` : 'Tap Start when you begin the pour.';
}
function cupTick() {
  const el = $('#cuptime');
  if (!el) return;
  const s = cupElapsed(), timed = CUP_STEPS.filter((x) => x[0] != null);
  const cur = timed.filter((x) => s >= x[0]).pop(), nxt = timed.find((x) => x[0] > s);
  el.textContent = mmss(s);
  const n = $('#cupnext');
  if (n) n.innerHTML = cupNext();
  document.querySelectorAll('[data-cupstep]').forEach((r) => r.classList.toggle('tlnow', cur && r.dataset.cupstep === String(cur[0])));
  if (cur && TOOL.cup.lastCue !== cur[0] && TOOL.cup.start) {
    if (TOOL.cup.lastCue != null && navigator.vibrate) navigator.vibrate(300);
    TOOL.cup.lastCue = cur[0];
  }
}
setInterval(() => {
  if (TOOL.cup.start) cupTick();
}, 500);
function cupOut() {
  const S = cupScore();
  return `<b>Total ${S.tot.toFixed(2)}</b> <span class="pill ${S.tot >= 85 ? 'ok' : S.tot >= 80 ? 'mute' : 'warn'}">${S.grade}</span><div class="sub">Attributes ${S.att.toFixed(2)} + cups ${S.cups} − defects ${S.def}</div>`;
}
function toolCupping() {
  const running = !!TOOL.cup.start;
  const nSaved = (data.cuppings || []).length;
  return `${tBack()}<h1>Cupping guide</h1>
    ${cupSaveCan() ? `<div class="card">${rowBtn('data-tool="cuplog"', `<div class="txt"><b>Cupping records</b><div class="sub">${nSaved ? nSaved + ' saved · revisit, edit or download as PDF' : 'Saved score sheets show here'}</div></div><span>›</span>`)}</div>` : ''}
    <div class="card tltimer"><div class="row"><div class="txt"><div id="cuptime" class="tlclock">${mmss(cupElapsed())}</div><div class="sub" id="cupnext">${cupNext()}</div></div></div>
      <div class="btns" style="padding:0 14px 14px"><button class="btn go" data-cuptimer="${running ? 'pause' : 'start'}">${running ? 'Pause' : TOOL.cup.held ? 'Resume' : 'Start'}</button><button class="btn" data-cuptimer="reset" ${running || TOOL.cup.held ? '' : 'disabled'}>Reset</button></div></div>
    <h2>Steps</h2><div class="card">${CUP_STEPS.map(([t, n, d], i) => `<div class="row tlstep${t != null && cupCur() === t ? ' tlnow' : ''}" ${t != null ? `data-cupstep="${t}"` : ''}><span class="tlnum">${t != null ? mmss(t) : i + 1}</span><div class="txt"><b>${n}</b><div class="sub">${d}</div></div></div>`).join('')}</div>
    <h2 id="cupsheet">Score sheet</h2><div class="card"><form class="stack" data-form="tl-cup" onsubmit="return false">
      ${TOOL.edit ? `<div class="hint" style="margin:0">Editing a saved cupping. <button type="button" class="lnk" data-cupnew>Start a new sheet instead</button></div>` : ''}
      <label class="f">Session<input name="cs_session" data-tl="cs_session" type="text" maxlength="80" placeholder="e.g. Weekly calibration" value="${esc(TOOL.val.cs_session || '')}"></label>
      <label class="f">Coffee<input name="cs_name" data-tl="cs_name" type="text" maxlength="80" placeholder="e.g. Cauca washed, roast 12/1" value="${esc(TOOL.val.cs_name || '')}"></label>
      ${CUP_ATTR.map(([k, n]) => {
        const v = tNum('cs_' + k) == null ? 7.5 : tNum('cs_' + k);
        return `<label class="f tlrange"><span><b>${n}</b> <span class="tlrv" data-rv="cs_${k}">${v.toFixed(2)}</span></span><input name="cs_${k}" data-tl="cs_${k}" type="range" min="6" max="10" step="0.25" value="${v}"></label>`;
      }).join('')}
      <div class="sub">6 good · 7 very good · 8 excellent · 9 outstanding. Tap a cup to mark it (2 points each).</div>
      ${CUP_CUPS.map(([k, n]) => `<div class="tlcups"><b>${n}</b><span>${TOOL.cups[k].map((c, i) => `<button type="button" class="tlcupb" data-cupcup="${k}:${i}" aria-pressed="${!!c}" aria-label="${n} cup ${i + 1}">${i + 1}</button>`).join('')}</span></div>`).join('')}
      <div class="tltwo">${tIn('cs_taint', 'Cups with a taint', '0', '−2 each', 'max="5" step="1"')}${tIn('cs_fault', 'Cups with a fault', '0', '−4 each', 'max="5" step="1"')}</div>
      <label class="f">Notes<textarea name="cs_notes" data-tl="cs_notes" rows="3" maxlength="1500" placeholder="Flavors, what stood out, defects you found">${esc(TOOL.val.cs_notes || '')}</textarea></label>
      ${notesText() ? `<button type="button" class="btn sm" data-cupwheel style="justify-self:start">＋ Add flavor wheel notes (${esc(notesText().slice(0, 40))}${notesText().length > 40 ? '…' : ''})</button>` : ''}
    </form><div id="tlout" class="hint tlres" style="margin:0 14px 10px">${cupOut()}</div>
    <div class="btns" style="padding:0 14px 14px">${cupSaveCan() ? `<button class="btn go" data-cupsave ${TOOL.busy ? 'disabled' : ''}>${TOOL.busy ? 'Saving…' : TOOL.edit ? 'Save changes' : 'Save cupping'}</button>` : ''}<button class="btn" data-tlcopy="cup">Copy scores</button><button class="btn" data-cupclear>Clear sheet</button></div>
    ${cupSaveCan() || !can('cup') ? '' : '<p class="sub" style="margin:0 14px 14px">Saving cuppings needs the server update (Code.gs 5.24). Copy the scores for now.</p>'}</div>
    <p class="sub" style="margin:0 4px">Follows the classic SCA cupping form (100 points; 80+ is specialty). The SCA's newer CVA form scores differently.</p>`;
}

/* ----- drawer calculator ----- */
const BILLS = [100, 50, 20, 10, 5, 2, 1], COINS = [['q', 'Quarters', 0.25], ['d', 'Dimes', 0.1], ['n', 'Nickels', 0.05], ['p', 'Pennies', 0.01]];
function drawerCalc() {
  const base = tNum('db') || (data && data.drawerBase) || 200;
  let bills = 0, coins = 0;
  BILLS.forEach((b) => (bills += (tNum('b' + b) || 0) * b));
  COINS.forEach(([k, , v]) => (coins += (tNum('c' + k) || 0) * v));
  coins += tNum('cr') || 0;
  const t = Math.round((bills + coins) * 100) / 100, r = Math.round(t), dep = Math.max(0, r - base);
  let left = dep;
  const pull = [];
  BILLS.forEach((b) => {
    const n = Math.min(tNum('b' + b) || 0, Math.floor(left / b));
    if (n > 0) {
      pull.push(n + ' × $' + b);
      left -= n * b;
    }
  });
  const exp = tNum('dx');
  return { base, bills, coins, t, dep, pull, left, diff: exp == null ? null : Math.round((t - exp) * 100) / 100 };
}
function drawerOut() {
  const o = drawerCalc();
  if (!o.t) return 'Enter the count to see the deposit.';
  let h = `<b>Counted $${o.t.toFixed(2)}</b> <span class="sub">(bills $${o.bills.toFixed(0)} · coins $${o.coins.toFixed(2)})</span>`;
  if (o.t < o.base) h += `<br><b>No deposit.</b> The drawer is $${(o.base - o.t).toFixed(2)} under $${o.base}. Recount first.`;
  else {
    h += `<br><b>Deposit $${o.dep}</b> · leaves $${(o.t - o.dep).toFixed(2)} in the drawer`;
    if (o.dep) h += `<br>Pull: <b>${o.pull.join(' + ') || '–'}</b>${o.left ? ` <span class="sub">– the counted bills can't make the last $${o.left}; make change from the safe or pull coins.</span>` : ''}`;
  }
  if (o.diff != null) h += `<br>${Math.abs(o.diff) < 0.005 ? '<span class="pill ok">Matches the POS</span>' : `<span class="pill ${Math.abs(o.diff) > 5 ? 'warn' : 'mute'}">${o.diff < 0 ? 'Short' : 'Over'} $${Math.abs(o.diff).toFixed(2)}</span> ${Math.abs(o.diff) > 5 ? 'Over $5: recount. If it stands, report it to the manager the same day.' : 'Note it with the deposit.'}`}`;
  return h;
}
function toolDrawer() {
  return `${tBack()}<h1>Drawer calculator</h1><p class="sub" style="margin:-4px 4px 10px">Enter how many of each, like Count Bills in the POS. This only does the math${on('drawer') ? ' – use <button class="lnk" data-more="drawer">Drawer count</button> to save a count' : ''}.</p>
    <div class="card"><form class="stack" data-form="tl-drawer" onsubmit="return false">
      <div class="drw">${BILLS.map((b) => tIn('b' + b, '$' + b + 's', '0', '', 'step="1"')).join('')}</div>
      <div class="drw">${COINS.map(([k, n]) => tIn('c' + k, n, '0', '', 'step="1"')).join('')}${tIn('cr', 'Rolls / other', '0.00', '$')}</div>
      <div class="tltwo">${tIn('dx', 'POS expected cash', 'Optional', '$')}${tIn('db', 'Drawer keeps', String((data && data.drawerBase) || 200), '$')}</div>
    </form><div id="tlout" class="hint tlres" style="margin:0 14px 10px">${drawerOut()}</div>
    <div class="btns" style="padding:0 14px 14px"><button class="btn" data-drclear>Clear</button></div></div>`;
}

/* ----- units ----- */
const WT = { g: 1, oz: 28.3495, lb: 453.592, kg: 1000 };
function unitsOut(k) {
  if (k === 'w') {
    const v = tNum('uw');
    if (v == null) return '';
    const g = v * WT[TOOL.val.uwu || 'g'];
    return `${tFix(g, 1)} g · ${tFix(g / WT.oz, 2)} oz · ${tFix(g / WT.lb, 3)} lb · ${tFix(g / 1000, 3)} kg`;
  }
  if (k === 'v') {
    const v = tNum('uv');
    if (v == null) return '';
    const ml = v * ML[TOOL.val.uvu || 'ml'];
    return `${tFix(ml, 0)} ml · ${tFix(ml / ML.floz, 1)} fl oz · ${tFix(ml / ML.cup, 2)} cups · ${tFix(ml / ML.qt, 2)} qt · ${tFix(ml / ML.gal, 3)} gal · ${tFix(ml / 1000, 2)} L`;
  }
  const v = parseFloat(TOOL.val.ut);
  if (!isFinite(v)) return '';
  return (TOOL.val.utu || 'f') === 'f' ? `${tFix(v, 1)}°F = <b>${tFix(((v - 32) * 5) / 9, 1)}°C</b>` : `${tFix(v, 1)}°C = <b>${tFix((v * 9) / 5 + 32, 1)}°F</b>`;
}
function toolUnits() {
  const row = (k, label, inName, sel) =>
    `<label class="f">${label}<span class="tlu"><input name="${inName}" data-tl="${inName}" type="number" inputmode="decimal" step="any" ${k === 't' ? '' : 'min="0"'} value="${esc(TOOL.val[inName] == null ? '' : TOOL.val[inName])}" placeholder="0">${sel}</span></label><div class="tlres sub" data-uout="${k}">${unitsOut(k)}</div>`;
  return `${tBack()}<h1>Unit converter</h1><div class="card"><form class="stack" data-form="tl-units" onsubmit="return false">
    ${row('w', 'Weight', 'uw', tSel('uwu', [['g', 'g'], ['oz', 'oz'], ['lb', 'lb'], ['kg', 'kg']], 'g'))}
    ${row('v', 'Volume', 'uv', tSel('uvu', VOL_OPTS.map((x) => (x[0] === 'ml' ? ['ml', 'ml'] : x)), 'ml'))}
    ${row('t', 'Temperature', 'ut', tSel('utu', [['f', '°F'], ['c', '°C']], 'f'))}
    </form></div><p class="sub" style="margin:0 4px">Water: 1 ml weighs 1 g. Milk is about 3% heavier.</p>`;
}

/* ----- cupping records: saved in the sheet's Cuppings tab, revisited here, downloaded as a branded PDF ----- */
const cupSaveCan = () => Number(data && data.version) >= 5.24 && can('cup') && on('cupping'); // cupping records: Leads and Managers (Lead permission)
const cupMine = () => can('cup') && on('cupping');
const cupDay = (r) => (r.date ? shortDay(r.date) : '');
function cupGroups() {
  const out = [];
  (data.cuppings || []).forEach((r) => {
    const k = (r.session || 'No session') + '|' + r.date;
    let g = out.find((x) => x.k === k);
    if (!g) out.push((g = { k, name: r.session || 'No session', date: r.date, recs: [] }));
    g.recs.push(r);
  });
  return out;
}
function toolCupLog() {
  if (!cupSaveCan()) return `${tBack()}<h1>Cupping records</h1><div class="card"><div class="empty">${can('cup') ? 'Saving cuppings needs the server update (Code.gs 5.24).' : 'Cupping records are for Leads and Managers.'}</div></div>`;
  const sel = TOOL.sel || (TOOL.sel = {}),
    n = Object.keys(sel).filter((k) => sel[k]).length,
    G = cupGroups();
  return `${tBack()}<h1>Cupping records</h1><p class="sub" style="margin:-4px 4px 10px">Saved score sheets, newest first (Leads and Managers only). Tick some and download them as one PDF – it's also filed in the shop's Drive folder.</p>
    <div class="btns" style="margin-bottom:12px"><button class="btn go" data-cuppdf="sel" ${n && !TOOL.pdfBusy ? '' : 'disabled'}>${TOOL.pdfBusy ? 'Making the PDF…' : n ? `Download PDF (${n})` : 'Tick cuppings for a PDF'}</button><button class="btn" data-tool="cupping" data-cupfresh>New score sheet</button>${n ? '<button class="btn" data-cupselnone>Clear ticks</button>' : ''}${roX() && n ? roX().saveCup(Object.keys(sel).filter((k) => sel[k])) : ''}</div>
    ${
      G.map(
        (g) => `<h2 style="display:flex;align-items:center;gap:8px"><span style="flex:1">${esc(g.name)} · ${esc(shortDay(g.date))}</span><button class="btn sm" data-cupselg="${esc(g.k)}">${g.recs.every((r) => sel[r.id]) ? 'Untick all' : 'Tick all'}</button></h2>
      <div class="card">${g.recs
        .map(
          (r) => `<div class="row"><label class="tlpick"><input type="checkbox" data-cupsel="${esc(r.id)}" ${sel[r.id] ? 'checked' : ''} aria-label="Pick ${esc(r.coffee)}"></label>
        <button class="txt tlrecbtn" data-cupopen="${esc(r.id)}"><b>${esc(r.coffee)}</b><div class="sub">${esc(first(r.by))} · ${timeOf(r.at)}${r.notes ? ' · ' + esc(r.notes.slice(0, 50)) + (r.notes.length > 50 ? '…' : '') : ''}</div></button>
        <span class="pill ${r.total >= 85 ? 'ok' : r.total >= 80 ? 'mute' : 'warn'}">${r.total.toFixed(2)}</span></div>`
        )
        .join('')}</div>`
      ).join('') || '<div class="card"><div class="empty">No saved cuppings yet. Fill in a score sheet in the Cupping guide and tap Save.</div></div>'
    }`;
}
function toolCupRec() {
  const r = (data.cuppings || []).find((x) => x.id === TOOL.rec);
  if (!r) return toolCupLog();
  const cups = (k) => (r.cups[k] || [1, 1, 1, 1, 1]).map((c) => `<span class="tlcupb" aria-pressed="${!!c}" style="width:26px;height:26px;cursor:default">${c ? '✓' : ''}</span>`).join('');
  const sc = (k) => (r.s[k] == null ? 7.5 : r.s[k]);
  const grade = r.total >= 90 ? 'Outstanding' : r.total >= 85 ? 'Excellent' : r.total >= 80 ? 'Very good · specialty' : 'Below specialty';
  return `<button class="btn sm" data-tool="cuplog" style="margin-bottom:6px">‹ Cupping records</button><h1>${esc(r.coffee)}</h1>
    <p class="sub" style="margin:-4px 4px 10px">${esc(r.session || 'No session')} · ${esc(r.by)} · ${esc(cupDay(r))} ${timeOf(r.at)}</p>
    <div class="card"><div class="row"><div class="txt"><div class="tlclock">${r.total.toFixed(2)}</div><div class="sub">${grade}</div></div></div>
      ${CUP_ATTR.map(([k, n]) => `<div class="row"><div class="txt">${n}</div><b>${sc(k).toFixed(2)}</b></div>`).join('')}
      ${CUP_CUPS.map(([k, n]) => `<div class="row"><div class="txt">${n}</div><span style="display:flex;gap:4px">${cups(k)}</span></div>`).join('')}
      <div class="row"><div class="txt">Defects</div><b>${r.taint || r.fault ? [r.taint && r.taint + ' taint', r.fault && r.fault + ' fault'].filter(Boolean).join(', ') + ' (−' + (2 * r.taint + 4 * r.fault) + ')' : 'None'}</b></div>
      ${r.notes ? `<div class="row"><div class="txt"><b>Notes</b><div class="sub" style="white-space:pre-wrap">${esc(r.notes)}</div></div></div>` : ''}</div>
    <div class="btns"><button class="btn go" data-cuppdf="${esc(r.id)}" ${TOOL.pdfBusy ? 'disabled' : ''}>${TOOL.pdfBusy ? 'Making the PDF…' : 'Download PDF'}</button>${roX() ? roX().saveCup([r.id]) : ''}${cupMine(r) ? `<button class="btn" data-cupedit="${esc(r.id)}">Edit</button><button class="btn" data-cupdel="${esc(r.id)}">Delete</button>` : ''}</div>`;
}
/** The logo as a data address, so the server can put it in the PDF (it can't reach the app's own files). */
async function logoData() {
  const src = brand().logo || '';
  if (/^data:image\//.test(src)) return src;
  try {
    const b = await (await fetch(src)).blob();
    return await new Promise((ok) => {
      const fr = new FileReader();
      fr.onload = () => ok(String(fr.result || ''));
      fr.onerror = () => ok('');
      fr.readAsDataURL(b);
    });
  } catch (_) {
    return '';
  }
}
async function cupPdf(ids) {
  TOOL.pdfBusy = true;
  render();
  try {
    const r = await post({ fn: 'cupPdf', token: TOKEN, ids, logo: await logoData() });
    const bin = atob(r.data),
      bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const id = 'cup-' + Date.now();
    viewer = { id, name: r.name.replace(/\.pdf$/, ''), file: r.name, state: 'ready', dl: URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), drive: r.url || '' };
    TOOL.pdfBusy = false;
    render();
    drawPdf(id, bytes);
  } catch (e) {
    TOOL.pdfBusy = false;
    const m = String(e.message || e);
    if (/^signin/.test(m)) return signOut(m.replace(/^signin:\s*/, ''));
    toast(m === 'timeout' ? 'The PDF took too long – try fewer cuppings' : m);
    render();
  }
}
function cupReset(keepSession) {
  const ses = TOOL.val.cs_session;
  Object.keys(TOOL.val)
    .filter((k) => k.indexOf('cs_') === 0)
    .forEach((k) => delete TOOL.val[k]);
  if (keepSession && ses) TOOL.val.cs_session = ses;
  CUP_CUPS.forEach(([k]) => (TOOL.cups[k] = [1, 1, 1, 1, 1]));
  TOOL.edit = '';
  DIRTY_FORMS.forEach((k) => k.indexOf('tl-cup') >= 0 && DIRTY_FORMS.delete(k));
  const f = $('form[data-form="tl-cup"]');
  if (f) f.reset();
}
document.addEventListener('change', (e) => {
  const id = e.target.dataset && e.target.dataset.cupsel;
  if (id === undefined) return;
  (TOOL.sel || (TOOL.sel = {}))[id] = e.target.checked;
  render();
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-cupsave], [data-cupopen], [data-cupedit], [data-cupdel], [data-cuppdf], [data-cupselg], [data-cupselnone], [data-cupnew], [data-cupfresh], [data-cupwheel]');
  if (!b || !data) return;
  const d = b.dataset;
  if (d.cupfresh !== undefined) return cupReset(true); // the data-tool handler opens the sheet
  if (d.cupnew !== undefined) {
    cupReset(true);
    return render();
  }
  if (d.cupwheel !== undefined) {
    const t = notesText();
    TOOL.val.cs_notes = (TOOL.val.cs_notes ? TOOL.val.cs_notes.trim() + '\n' : '') + t;
    DIRTY_FORMS.forEach((k) => k.indexOf('tl-cup') >= 0 && DIRTY_FORMS.delete(k));
    return render();
  }
  if (d.cupsave !== undefined) {
    if (!cupSaveCan()) return toast('Update the server to Code.gs 5.24 to save cuppings');
    if (!String(TOOL.val.cs_name || '').trim()) return toast('Name the coffee first');
    const s = {};
    CUP_ATTR.forEach(([k]) => (s[k] = tNum('cs_' + k) == null ? 7.5 : tNum('cs_' + k)));
    TOOL.busy = true;
    render();
    const wasEdit = TOOL.edit,
      r = await act('saveCupping', { id: TOOL.edit || '', session: TOOL.val.cs_session || '', coffee: TOOL.val.cs_name, s, cups: TOOL.cups, taint: tNum('cs_taint') || 0, fault: tNum('cs_fault') || 0, notes: TOOL.val.cs_notes || '' });
    TOOL.busy = false;
    if (r) {
      toast(wasEdit ? 'Changes saved' : 'Saved – the sheet is ready for the next coffee');
      cupReset(true);
      if (wasEdit) {
        TOOL.v = 'cuprec';
        TOOL.rec = wasEdit;
        window.scrollTo(0, 0);
      } else {
        const h = $('#cupsheet');
        if (h) h.scrollIntoView();
      }
    }
    return render();
  }
  if (d.cupopen) {
    TOOL.v = 'cuprec';
    TOOL.rec = d.cupopen;
    window.scrollTo(0, 0);
    return render();
  }
  if (d.cupedit) {
    const r = (data.cuppings || []).find((x) => x.id === d.cupedit);
    if (!r) return;
    cupReset(false);
    TOOL.edit = r.id;
    Object.assign(TOOL.val, { cs_session: r.session, cs_name: r.coffee, cs_notes: r.notes, cs_taint: r.taint ? String(r.taint) : '', cs_fault: r.fault ? String(r.fault) : '' });
    CUP_ATTR.forEach(([k]) => (TOOL.val['cs_' + k] = String(r.s[k] == null ? 7.5 : r.s[k])));
    CUP_CUPS.forEach(([k]) => (TOOL.cups[k] = (r.cups[k] || [1, 1, 1, 1, 1]).slice()));
    TOOL.v = 'cupping';
    render();
    const h = $('#cupsheet');
    return h && h.scrollIntoView();
  }
  if (d.cupdel) {
    const r = (data.cuppings || []).find((x) => x.id === d.cupdel);
    if (!r || !confirm('Delete the cupping of ' + r.coffee + '? This can\'t be undone.')) return;
    data.cuppings = data.cuppings.filter((x) => x.id !== r.id);
    if (TOOL.sel) delete TOOL.sel[r.id];
    TOOL.v = 'cuplog';
    render();
    const ok = await act('delCupping', { id: r.id });
    if (ok) toast('Deleted');
    return;
  }
  if (d.cuppdf) {
    if (TOOL.pdfBusy) return;
    const sel = TOOL.sel || {},
      ids = d.cuppdf === 'sel' ? Object.keys(sel).filter((k) => sel[k] && (data.cuppings || []).some((r) => r.id === k)) : [d.cuppdf];
    if (!ids.length) return toast('Tick at least one cupping');
    return cupPdf(ids);
  }
  if (d.cupselg) {
    const g = cupGroups().find((x) => x.k === d.cupselg);
    if (!g) return;
    const sel = TOOL.sel || (TOOL.sel = {}),
      all = g.recs.every((r) => sel[r.id]);
    g.recs.forEach((r) => (sel[r.id] = !all));
    return render();
  }
  if (d.cupselnone !== undefined) {
    TOOL.sel = {};
    return render();
  }
});
/** Recalculate the open tool without redrawing the page (keeps the keyboard up). */
function toolCalc() {
  const o = $('#tlout');
  if (TOOL.v === 'strength' && o) o.innerHTML = strengthOut();
  if (TOOL.v === 'ratio' && o) o.innerHTML = ratioOut();
  if (TOOL.v === 'drawer' && o) o.innerHTML = drawerOut();
  if (TOOL.v === 'cupping' && o) o.innerHTML = cupOut();
  if (TOOL.v === 'units') document.querySelectorAll('[data-uout]').forEach((el) => (el.innerHTML = unitsOut(el.dataset.uout)));
}
document.addEventListener('input', (e) => {
  const k = e.target.dataset && e.target.dataset.tl;
  if (!k) return;
  TOOL.val[k] = e.target.value;
  const rv = $(`[data-rv="${k}"]`);
  if (rv) rv.textContent = Number(e.target.value).toFixed(2);
  toolCalc();
});
document.addEventListener('change', (e) => {
  const k = e.target.dataset && e.target.dataset.tl;
  if (!k || e.target.tagName !== 'SELECT') return;
  TOOL.val[k] = e.target.value;
  toolCalc();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-tool], [data-tlmode], [data-tldial], [data-fw], [data-fwpick], [data-fwst], [data-fwclear], [data-tlcopy], [data-cuptimer], [data-cupcup], [data-cupclear], [data-drclear], [data-more="tools"]');
  if (!b || !data) return;
  const d = b.dataset;
  if (d.more === 'tools') return void (TOOL.v = ''); // the menu always opens on the Tools list; the menu handler draws it
  if (d.tool !== undefined) {
    TOOL.v = d.tool;
    tab = 'more';
    moreView = 'tools';
    window.scrollTo(0, 0);
    return render();
  }
  if (d.tlmode) {
    const [g, m] = d.tlmode.split(':');
    TOOL.mode[g] = m;
    return render();
  }
  if (d.tldial) {
    const [g, m] = d.tldial.split(':');
    if (g === 'esp') {
      if (m !== (espNow() || {}).name) {
        TOOL.dial = { esp: m, taste: '', time: '', out: '', dose: '' };
        DIAL.ovr = null;
        DIAL.ovrErr = '';
      }
      save('pt-esp', m);
      return render();
    }
    TOOL.dial[g] = TOOL.dial[g] === m ? '' : m;
    DIAL.ovr = null;
    DIAL.ovrErr = '';
    return render();
  }
  if (d.fw !== undefined) {
    const i = Number(d.fw);
    TOOL.cat = i < 0 || TOOL.cat === i ? -1 : i;
    return render();
  }
  if (d.fwpick) {
    const i = TOOL.notes.indexOf(d.fwpick);
    if (i >= 0) TOOL.notes.splice(i, 1);
    else TOOL.notes.push(d.fwpick);
    return render();
  }
  if (d.fwst) {
    const [g, w] = d.fwst.split('|');
    TOOL.st[g] = TOOL.st[g] === w ? '' : w;
    return render();
  }
  if (d.fwclear !== undefined) {
    TOOL.notes = [];
    TOOL.st = {};
    return render();
  }
  if (d.tlcopy) {
    let txt = '';
    if (d.tlcopy === 'notes') txt = notesText();
    else {
      const S = cupScore();
      txt = [(TOOL.val.cs_name || 'Cupping') + ' – ' + S.tot.toFixed(2) + ' (' + S.grade + ')', ...CUP_ATTR.map(([k, n]) => n + ': ' + (tNum('cs_' + k) == null ? 7.5 : tNum('cs_' + k)).toFixed(2)), ...CUP_CUPS.map(([k, n]) => n + ': ' + TOOL.cups[k].filter(Boolean).length * 2), 'Defects: −' + S.def].join('\n');
    }
    if (!txt) return;
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copied'), () => toast("Couldn't copy on this device"));
    return;
  }
  if (d.cuptimer) {
    const C = TOOL.cup;
    if (d.cuptimer === 'start') {
      C.start = Date.now();
      if (!C.held) C.lastCue = null;
    } else if (d.cuptimer === 'pause') {
      C.held = cupElapsed();
      C.start = 0;
    } else {
      C.start = 0;
      C.held = 0;
      C.lastCue = null;
    }
    render();
    return cupTick();
  }
  if (d.cupcup) {
    const [k, i] = d.cupcup.split(':');
    TOOL.cups[k][i] = TOOL.cups[k][i] ? 0 : 1;
    b.setAttribute('aria-pressed', String(!!TOOL.cups[k][i]));
    return toolCalc();
  }
  if (d.cupclear !== undefined) {
    cupReset(false);
    return render();
  }
  if (d.drclear !== undefined) {
    Object.keys(TOOL.val).filter((k) => /^(b\d+|c[qdnpr]|dx)$/.test(k)).forEach((k) => delete TOOL.val[k]);
    DIRTY_FORMS.forEach((k) => k.indexOf('tl-drawer') >= 0 && DIRTY_FORMS.delete(k));
    $('form[data-form="tl-drawer"]') && $('form[data-form="tl-drawer"]').reset();
    return render();
  }
});
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.fw !== undefined) {
    e.preventDefault();
    e.target.click();
  }
});
/* ---------- shop setup (managers set the shop up from the app; Setup.gs writes it into the sheet) ---------- */
const SETUP = { d: null, busy: false, err: '', open: '', tab: null, edit: null, q: '' };
const setupCan = () => mgr() && Number(data && data.version) >= 5.15;
async function setupCall(call, args) {
  SETUP.busy = true;
  render();
  try {
    const r = await post({ fn: 'setup', token: TOKEN, call, args: args || {} });
    SETUP.err = '';
    return r;
  } catch (e) {
    toast(String(e.message || e));
    if (call === 'load') SETUP.err = String(e.message || e);
    return null;
  } finally {
    SETUP.busy = false;
  }
}
async function setupLoad() {
  const r = await setupCall('load');
  if (r) SETUP.d = r;
  render();
}
/** Branding: a preview of the top bar, a button and a heading in this shop's look, plus logo and icon uploads. */
function setupBrandBox() {
  const B = brand(),
    D = SETUP.d || {},
    sb = D.brand || {};
  const up = (kind, label, help, has) => `<div style="display:grid;grid-template-columns:56px minmax(0,1fr);gap:4px 12px;align-items:start;padding:6px 0"><img src="${esc(kind === 'icon' ? B.mark : B.logo)}" alt="" style="width:56px;height:56px;object-fit:contain;border-radius:${kind === 'icon' ? '12px' : '8px'};background:var(--soft);grid-row:span 2">
    <div><b>${label}</b><div class="sub">${help}</div></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn sm" style="cursor:pointer">${has ? 'Change' : 'Upload'}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-brandup="${kind}" hidden></label>
    ${has ? `<button class="btn sm" data-setup="brandclear" data-kind="${kind}">Remove</button>` : ''}</div></div>`;
  return `<div style="border:1px solid var(--line);border-radius:12px;overflow:hidden;margin-bottom:6px;min-width:0">
      <div style="background:var(--bar);color:var(--on-bar);padding:10px 14px;display:flex;align-items:center;gap:10px"><img src="${esc(B.mark)}" alt="" style="width:26px;height:26px;object-fit:contain;border-radius:6px"><span style="font-family:var(--head);letter-spacing:.06em;text-transform:uppercase">${esc(B.name)}</span></div>
      <div style="padding:12px 14px;display:grid;gap:8px;background:var(--card)"><div style="font-family:var(--head);font-size:1.3rem;text-transform:uppercase">Good morning</div><div class="sub">This is how ${esc(B.name)} looks in the app.</div><button class="btn go" type="button" tabindex="-1">Clock in</button></div></div>
    ${up('logo', 'Logo', 'Sign-in and loading screens. A wide or round logo on a clear background works best.', sb.logo)}
    ${up('icon', 'App icon', 'Square. Home screen and the top bar. Re-add the app to the home screen to see a new icon there.', sb.icon)}`;
}
/** Shrinks an uploaded image on the phone before it's sent: a logo fits in 600 px, an icon is a 512 px square on white. */
function brandShrink(file, kind) {
  return new Promise((res, rej) => {
    const img = new Image(),
      url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement('canvas'),
        x = c.getContext('2d');
      if (kind === 'icon') {
        c.width = c.height = 512;
        x.fillStyle = '#ffffff';
        x.fillRect(0, 0, 512, 512);
        const s = Math.min(img.width, img.height); // centre crop to a square
        x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 512, 512);
      } else {
        const k = Math.min(1, 600 / Math.max(img.width, img.height));
        c.width = Math.max(1, Math.round(img.width * k));
        c.height = Math.max(1, Math.round(img.height * k));
        x.drawImage(img, 0, 0, c.width, c.height);
      }
      URL.revokeObjectURL(url);
      let out = c.toDataURL('image/png');
      if (out.length > 420000) out = c.toDataURL('image/jpeg', 0.88); // photos: smaller as JPEG
      res(out);
    };
    img.onerror = () => rej(new Error("That file isn't an image this phone can read"));
    img.src = url;
  });
}
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.matches && t.matches('[data-colorfor]')) {
    const f = t.closest('form') && [...t.closest('form').querySelectorAll('[data-label]')].find((n) => n.dataset.label === t.dataset.colorfor);
    if (f) f.value = t.value;
  }
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (!(t.matches && t.matches('[data-brandup]')) || !t.files || !t.files[0]) return;
  try {
    const dataUrl = await brandShrink(t.files[0], t.dataset.brandup);
    const r = await setupCall('brandUpload', { kind: t.dataset.brandup, data: dataUrl });
    if (r) {
      SETUP.d = r;
      save('pt-brandver', ''); // fetch the new image
      await refresh();
      toast(t.dataset.brandup === 'icon' ? 'App icon saved' : 'Logo saved');
    }
  } catch (err) {
    toast(String(err.message || err));
  }
  render();
});
/** One setting as a form field; data-label carries the setting's name back to the save. */
function setupField(x) {
  const k = x.kind,
    v = x.value || '',
    a = `data-label="${esc(x.label)}"${x.locked ? ' disabled' : ''}`;
  let inner;
  if (k === 'onoff')
    inner = `<select ${a}><option ${/^on$/i.test(v) ? 'selected' : ''}>On</option><option ${/^off$/i.test(v) ? 'selected' : ''}>Off</option></select>`;
  else if (k.indexOf('select:') === 0) {
    const opts = k.slice(7).split('|');
    inner = `<select ${a}>${opts.indexOf(v) < 0 ? `<option selected value="${esc(v)}">${esc(v || '–')}</option>` : ''}${opts.map((o) => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(o || 'App default')}</option>`).join('')}</select>`;
  } else if (k === 'color')
    inner = `<span style="display:grid;grid-template-columns:52px 1fr;gap:8px;align-items:center"><input type="color" data-colorfor="${esc(x.label)}" value="${/^#[0-9a-f]{6}$/i.test(v) ? esc(v) : '#2f4a44'}" style="width:52px;height:44px;padding:2px" ${x.locked ? 'disabled' : ''}><input ${a} type="text" maxlength="7" placeholder="App default" value="${esc(v)}"></span>`;
  else if (k === 'list') inner = `<textarea ${a} rows="2">${esc(v)}</textarea>`;
  else if (k === 'secret') inner = `<input ${a} type="password" autocomplete="off" placeholder="${v ? 'Set – type to replace' : 'Not set'}">`;
  else {
    const type = k === 'date' ? 'date' : k === 'time' ? 'time' : k === 'link' || k === 'folder' ? 'url' : 'text',
      mode = k === 'money' || k === 'number' ? ' inputmode="decimal"' : '';
    inner = `<input ${a} type="${type}"${mode} value="${esc(v)}"${k === 'money' ? ' placeholder="$"' : ''}>`;
  }
  return `<label class="f">${esc(x.label)}${inner}${x.help ? `<span class="sub" style="font-size:.76rem">${esc(x.help)}</span>` : ''}</label>`;
}
const suName = () => (ro() ? 'Roastery setup' : 'Shop setup');
function viewSetup() {
  if (!setupCan()) return viewMoreList();
  if (SETUP.tab) return viewSetupTab();
  const D = SETUP.d;
  if (!D) {
    if (!SETUP.busy && !SETUP.err) setTimeout(setupLoad, 0);
    return `${back()}<h1>${suName()}</h1><div class="card"><div class="empty">${SETUP.err ? esc(SETUP.err) : 'Loading…'}</div></div>${SETUP.err ? '<button class="btn" data-setup="reload">Try again</button>' : ''}`;
  }
  const P = D.progress || [],
    left = P.filter((p) => !p.ok);
  const prog = `<h2>Setup progress</h2><div class="card">
    <div class="row"><div class="txt"><b>${P.length - left.length} of ${P.length} ready</b><div class="sub">${left.length ? 'Tap anything below to fix it.' : 'This shop is set up.'}</div></div>${left.length ? '' : '<span class="pill ok">Ready</span>'}</div>
    ${P.map((p) =>
      p.ok
        ? `<div class="row"><div class="txt">${esc(p.label)}</div><span class="pill ok">Done</span></div>`
        : rowBtn(`data-setup="go" data-go="${esc(p.go)}"`, `<div class="txt"><b>${esc(p.label)}</b><div class="sub">${esc(p.hint)}</div></div><span class="pill warn">To do</span>`)
    ).join('')}</div>`;
  const drive = `<h2>Drive</h2><div class="card">${
    D.folder
      ? `<div class="row"><div class="txt"><b>${ro() ? 'Roastery' : 'Shop'} folder</b><div class="sub">${ro() ? 'Saved cuppings, reports and other records go here.' : 'Forms, trainee records and payroll file here, each in its own folder.'}</div></div><a class="btn sm" href="${esc(D.folder)}" target="_blank" rel="noopener">Open</a></div>`
      : `<div class="row"><div class="txt"><b>No shop folder yet</b><div class="sub">Makes “${esc(data.name || 'Shop')} – Team app files” next to this shop's sheet, with HR records, Training records, Payroll and Documents inside.</div></div></div>`
  }<div class="stack" style="padding:0 14px 14px"><button class="btn${D.folder ? '' : ' go'}" data-setup="folders" ${SETUP.busy ? 'disabled' : ''}>${D.folder ? 'Check folders' : 'Make the Drive folders'}</button>
    ${(D.newLoc || D.master) && !(ro() && !on('resources')) ? `<button class="btn" data-setup="docs" ${SETUP.busy ? 'disabled' : ''}>Make this shop's own documents</button><div class="sub" style="font-size:.76rem">Copies each document on the Documents list into this shop's folder and points the link at the copy. The originals are never changed.${D.newLoc ? '' : " This shop's documents count as originals, so this is for Master Admins only."}</div>` : ''}</div></div>`;
  const groups = (D.groups || [])
    .map((g, i) => {
      const open = SETUP.open === g.name;
      return `<div class="card">${rowBtn(`data-setup="open" data-g="${esc(g.name)}" aria-expanded="${open}"`, `<div class="txt"><b>${esc(g.name)}</b>${g.desc ? `<div class="sub">${esc(g.desc)}</div>` : ''}</div><span>${open ? '▾' : '›'}</span>`)}
      ${open ? `<form class="stack" data-form="setup-${i}" onsubmit="return false">${g.brand ? setupBrandBox() : ''}${g.fields.map(setupField).join('')}<button class="btn go" data-setup="saveg" data-g="${esc(g.name)}" ${SETUP.busy ? 'disabled' : ''}>Save ${esc(g.name.toLowerCase())}</button></form>` : ''}</div>`;
    })
    .join('');
  const content = `<h2>${ro() ? 'Lists' : 'Manual, SOPs & lists'}</h2><div class="card">${(D.tabs || [])
    .map((t) => rowBtn(`data-setup="tab" data-t="${esc(t.tab)}"`, `<div class="txt"><b>${esc(t.name)}</b><div class="sub">${esc(t.desc)}</div></div><span class="pill mute" style="margin-right:8px">${t.count}</span><span>›</span>`))
    .join('')}
    ${on('recipes') ? rowBtn('data-more="recipes"', '<div class="txt"><b>Recipes</b><div class="sub">Drinks and prep – edit them in the recipe book.</div></div><span>›</span>') : ''}
    ${rowBtn('data-more="team"', '<div class="txt"><b>Team, roles & wages</b><div class="sub">People, sign-in codes and hourly wages.</div></div><span>›</span>')}</div>`;
  if (phm()) {
    const SP = [left.length && ['todo', 'To do', left.length], ['settings', 'Settings'], ['content', 'Lists'], ['drive', 'Drive']].filter(Boolean),
      at = pgAt('setup', SP);
    return `${back()}<h1>${suName()}</h1>${pgSeg('setup', SP)}${at === 'todo' ? `<div class="card">${left.map((p) => rowBtn(`data-setup="go" data-go="${esc(p.go)}"`, `<div class="txt"><b>${esc(p.label)}</b><div class="sub">${esc(p.hint)}</div></div><span>›</span>`)).join('')}</div><p class="sub">${P.length - left.length} of ${P.length} parts of setup are done.</p>` : at === 'settings' ? groups : at === 'content' ? content : drive}`;
  }
  return `${back()}<h1>${suName()}</h1><p class="sub" style="margin:-4px 4px 10px">Everything here is written into ${esc(data.name || 'this shop')}'s sheet. Changes reach the team within a few minutes.</p>
    ${prog}${drive}<h2>Settings</h2>${groups}${content}`;
}
/** A content tab (Manual, Checklists…): rows grouped by their first column, then one row's edit form. */
function viewSetupTab() {
  const T = SETUP.tab;
  if (!T.rows) return `<button class="btn sm" data-setup="tabs" style="margin-bottom:6px">‹ ${suName()}</button><h1>${esc(T.name)}</h1><div class="card"><div class="empty">Loading…</div></div>`;
  if (SETUP.edit) return T.md && docCan() ? viewDocSection() : viewSetupRow();
  if (T.md && docCan()) return viewDocTab();
  const q = SETUP.q.trim().toLowerCase(),
    rows = T.rows.filter((r) => !q || r.v.join(' ').toLowerCase().indexOf(q) >= 0),
    activeAt = T.cols.findIndex((c) => c[0] === 'Active'),
    gi = T.group >= 0 ? T.group : -1,
    groups = [...new Set(rows.map((r) => (gi >= 0 ? r.v[gi] : '') || ''))];
  const row = (r) => {
    const off = activeAt >= 0 && r.v[activeAt] === 'FALSE',
      title = r.v[T.title] || r.v[0],
      sub = T.cols
        .map((c, i) => (c[1] === 'md' || c[1] === 'long' ? String(r.v[i] || '').replace(/\s+/g, ' ').slice(0, 90) : ''))
        .filter(Boolean)[0];
    return rowBtn(`data-setup="row" data-r="${r.r}"`, `<div class="txt"><b>${esc(title)}</b>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div>${off ? '<span class="pill mute" style="margin-right:8px">Off</span>' : ''}<span>›</span>`);
  };
  return `<button class="btn sm" data-setup="tabs" style="margin-bottom:6px">‹ ${suName()}</button><h1>${esc(T.name)}</h1><p class="sub" style="margin:-4px 4px 10px">${esc(T.desc)}</p>
    <div style="display:grid;grid-template-columns:1fr auto;gap:8px;padding:0 0 10px"><input type="search" data-setupq placeholder="Search ${esc(T.name.toLowerCase())}" value="${esc(SETUP.q)}"><button class="btn go" data-setup="row" data-r="new">Add</button></div>
    ${
      rows.length
        ? groups.map((g) => `${gi >= 0 ? `<h2>${esc(g || '(none)')}</h2>` : ''}<div class="card">${rows.filter((r) => gi < 0 || (r.v[gi] || '') === g).map(row).join('')}</div>`).join('')
        : `<div class="card"><div class="empty">${q ? 'Nothing matches.' : 'Nothing here yet.'}</div></div>`
    }`;
}
function viewSetupRow() {
  const T = SETUP.tab,
    E = SETUP.edit,
    v = E.v || [];
  const fld = (c, i) => {
    const [name, k] = c,
      val = v[i] == null ? '' : v[i],
      a = `data-col="${i}"`;
    let inner;
    if (k === 'onoff') return `<label class="f" style="grid-template-columns:auto 1fr;align-items:center;gap:10px"><input type="checkbox" ${a} ${val !== 'FALSE' ? 'checked' : ''} style="width:22px;min-height:22px">${esc(name)}</label>`;
    if (k.indexOf('select:') === 0) {
      const opts = k.slice(7).split('|');
      inner = `<select ${a}>${opts.indexOf(val) < 0 && val ? `<option selected>${esc(val)}</option>` : ''}${opts.map((o) => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    } else if (k === 'md') inner = `<textarea ${a} rows="14" style="font-family:ui-monospace,Menlo,monospace;font-size:14px">${esc(val)}</textarea>`;
    else if (k === 'long') inner = `<textarea ${a} rows="3">${esc(val)}</textarea>`;
    else if (k === 'key') {
      const known = [...new Set(T.rows.map((r) => r.v[i]).filter(Boolean))];
      inner = `<input ${a} list="setup-keys" value="${esc(val)}"><datalist id="setup-keys">${known.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
    } else inner = `<input ${a} ${k === 'number' ? 'inputmode="decimal"' : ''} value="${esc(val)}">`;
    return `<label class="f">${esc(name)}${inner}</label>`;
  };
  const help = T.md
    ? `<details class="more"><summary>Formatting and shop details</summary><div class="sub" style="padding:6px 0;line-height:1.6">
      ## Heading · - bullet · 1. numbered step · [ ] tap-to-check · **bold** · *italic*<br>Note: … / Tip: … / Warning: … makes a box · | a | b | is a table row · ?? Question | Answer is tap-to-reveal<br>
      {{deposit}} drawer calculator · {{list Drawer close}} opens a checklist<br><b>Shop details</b> (filled in from Settings, so this text works at every location): ${(T.tokens || []).map((t) => '{{' + esc(t) + '}}').join(' · ')}</div></details>`
    : '';
  return `<button class="btn sm" data-setup="back" style="margin-bottom:6px">‹ ${esc(T.name)}</button><h1>${E.r === 'new' ? 'Add to ' + esc(T.name) : 'Edit'}</h1>
    <div class="card"><form class="stack" data-form="setup-row" onsubmit="return false">${T.cols.map(fld).join('')}${help}
    ${T.tab === 'Manual' ? '<label class="f" style="grid-template-columns:auto 1fr;align-items:center;gap:10px"><input type="checkbox" data-resign style="width:22px;min-height:22px">Ask everyone to read and sign the Manual again</label>' : ''}
    <button class="btn go" data-setup="saverow" ${SETUP.busy ? 'disabled' : ''}>Save</button>
    ${E.r !== 'new' ? `<button class="btn" data-setup="delrow" ${SETUP.busy ? 'disabled' : ''}>Delete</button>` : ''}</form></div>`;
}
document.addEventListener('input', (e) => {
  if (e.target.matches && e.target.matches('[data-setupq]')) {
    SETUP.q = e.target.value;
    const at = e.target.selectionStart;
    render();
    const n = $('[data-setupq]');
    if (n) {
      n.focus();
      try {
        n.setSelectionRange(at, at);
      } catch (_) {}
    }
  }
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-setup]');
  if (!b || !data) return;
  const d = b.dataset,
    D = SETUP.d;
  e.preventDefault();
  if (d.setup === 'reload') {
    SETUP.err = '';
    return setupLoad();
  }
  if (d.setup === 'open') {
    SETUP.open = SETUP.open === d.g ? '' : d.g;
    return render();
  }
  if (d.setup === 'saveg') {
    const g = (D.groups || []).find((x) => x.name === d.g),
      form = b.closest('form'),
      values = {};
    form.querySelectorAll('[data-label]').forEach((n) => {
      const f = g.fields.find((x) => x.label === n.dataset.label);
      if (!f) return;
      if (f.kind === 'secret') {
        if (n.value.trim()) values[f.label] = n.value.trim();
      } else if (n.value.trim() !== String(f.value || '').trim()) values[f.label] = n.value.trim();
    });
    if (!Object.keys(values).length) return toast('Nothing changed');
    const r = await setupCall('saveSettings', { values });
    if (r) {
      SETUP.d = r;
      toast('Saved ' + (r.changed || []).length + ' setting' + ((r.changed || []).length === 1 ? '' : 's') + (r.law && r.law.place ? ' · ' + r.law.place + ' rules applied' + (r.law.changed.length ? ' (' + r.law.changed.length + ' changed)' : '') : ''));
      refresh();
    }
    return render();
  }
  if (d.setup === 'brandclear') {
    if (!confirm('Remove the ' + (d.kind === 'icon' ? 'app icon' : 'logo') + '? The app goes back to its default one.')) return;
    const r = await setupCall('brandClear', { kind: d.kind });
    if (r) {
      SETUP.d = r;
      save('pt-brandver', '');
      await refresh();
    }
    return render();
  }
  if (d.setup === 'folders') {
    const r = await setupCall('folders');
    if (r) {
      SETUP.d = r;
      toast('Drive folders ready');
    }
    return render();
  }
  if (d.setup === 'docs') {
    if (!D.newLoc && !confirm("This shop's documents are its originals. Copy every linked document into this shop's folder and point the links at the copies? The originals won't change.")) return;
    const r = await setupCall('docs', D.newLoc ? {} : { force: '1' });
    if (r) {
      SETUP.d = r;
      toast('Copied ' + r.copied.length + (r.kept.length ? ' · ' + r.kept.length + ' already this shop\'s' : '') + (r.failed.length ? ' · ' + r.failed.length + " couldn't be copied" : ''));
      refresh();
    }
    return render();
  }
  if (d.setup === 'go') {
    const go = d.go;
    if (phm()) {
      PG.setup = go === 'docs' || go === 'folders' ? 'drive' : 'settings'; // the part of the page the button or form is on
      render();
    }
    if (go === 'docs') return document.querySelector('[data-setup="docs"]').click();
    if (go === 'folders') return document.querySelector('[data-setup="folders"]').click();
    if (go === 'team' || go === 'recipes') {
      moreView = go;
      window.scrollTo(0, 0);
      return render();
    }
    if (go === 'schedule') {
      tab = 'schedule';
      window.scrollTo(0, 0);
      return render();
    }
    if (go === 'content') {
      SETUP.tab = { tab: 'Manual', name: 'Employee Manual' };
      render();
      const r = await setupCall('rows', { tab: 'Manual' });
      SETUP.tab = r || null;
      return render();
    }
    SETUP.open = go;
    render();
    const h = [...document.querySelectorAll('[data-setup="open"]')].find((x) => x.dataset.g === go);
    if (h) h.scrollIntoView({ block: 'start' });
    return;
  }
  if (d.setup === 'tab') {
    SETUP.q = '';
    SETUP.edit = null;
    Object.assign(DOC, { ch: null, fresh: null, arrange: null, chArrange: null });
    SETUP.tab = { tab: d.t, name: ((D.tabs || []).find((t) => t.tab === d.t) || {}).name || d.t };
    window.scrollTo(0, 0);
    render();
    const r = await setupCall('rows', { tab: d.t });
    SETUP.tab = r || null;
    return render();
  }
  if (d.setup === 'tabs') {
    Object.assign(DOC, { ch: null, fresh: null, arrange: null, chArrange: null });
    SETUP.tab = null;
    SETUP.edit = null;
    window.scrollTo(0, 0);
    setupLoad(); // fresh counts and progress
    return render();
  }
  if (d.setup === 'back') {
    const E = SETUP.edit && SETUP.edit.ed;
    if (E && ((E.raw != null ? E.raw.trim() : blocksMd(E.blocks)) !== E.orig || E.title.trim() !== E.origTitle) && !confirm('Leave without saving? Your changes to this section will be lost.')) return;
    SETUP.edit = null;
    window.scrollTo(0, 0);
    return render();
  }
  if (d.setup === 'row') {
    const T = SETUP.tab;
    SETUP.edit = d.r === 'new' ? { r: 'new', v: T.cols.map((c) => (c[1] === 'onoff' ? 'TRUE' : '')) } : Object.assign({}, T.rows.find((x) => String(x.r) === d.r));
    if (d.r === 'new' && SETUP.q === '' && T.group >= 0 && T.rows.length) SETUP.edit.v[T.group] = T.rows[T.rows.length - 1].v[T.group];
    window.scrollTo(0, 0);
    return render();
  }
  if (d.setup === 'saverow' || d.setup === 'delrow') {
    const T = SETUP.tab,
      E = SETUP.edit,
      form = b.closest('form');
    if (d.setup === 'delrow' && !confirm('Delete this from ' + T.name + "? It can't be undone here (turn it Off to hide it instead).")) return;
    if (E.ed) {
      // the section editor: delete the row as it was loaded
      const r = await setupCall('deleteRow', { tab: T.tab, r: E.r, was: E.v, v: E.v });
      if (r) {
        SETUP.tab = r;
        SETUP.edit = null;
        if (!docGroups(r).of(DOC.ch).length) DOC.ch = null;
        toast('Deleted');
      }
      return render();
    }
    const v = T.cols.map((c, i) => {
      const n = form.querySelector(`[data-col="${i}"]`);
      return !n ? '' : n.type === 'checkbox' ? (n.checked ? 'TRUE' : 'FALSE') : n.value;
    });
    const args = { tab: T.tab, r: E.r, was: E.r === 'new' ? null : E.v, v };
    if (form.querySelector('[data-resign]') && form.querySelector('[data-resign]').checked) args.resign = '1';
    const r = await setupCall(d.setup === 'saverow' ? 'saveRow' : 'deleteRow', args);
    if (r) {
      SETUP.tab = r;
      SETUP.edit = null;
      toast(r.note || (d.setup === 'saverow' ? 'Saved' : 'Deleted'));
    }
    return render();
  }
});

/* ===== Edit checklists from the Checklists screen (server 5.23). Managers change them straight away; leads suggest
   changes that a manager approves. Everything is written into the Checklists tab and Settings › Checklist lists. ===== */
const CLE = { on: false, d: null, list: '', edit: null, newList: false, rename: false, arrange: null, arrangeLists: null, extra: [] };
const cleCan = () => !shop() && lead() && Number(data && data.version) >= 5.23;
const CL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const clDays = (s) => {
  s = String(s || '').trim().toLowerCase();
  if (!s || /^(every ?day|daily|all)$/.test(s)) return [];
  const out = [];
  s.split(/[,\/&]+|\band\b/).map((x) => x.trim()).forEach((x) => {
    if (/^weekdays?$/.test(x)) out.push('Mon', 'Tue', 'Wed', 'Thu', 'Fri');
    else if (/^weekends?$/.test(x)) out.push('Sat', 'Sun');
    else {
      const d = CL_DAYS.find((d) => x.startsWith(d.toLowerCase()));
      if (d) out.push(d);
    }
  });
  return CL_DAYS.filter((d) => out.indexOf(d) >= 0);
};
const clDaysText = (s) => {
  const d = clDays(s);
  return !d.length || d.length === 7 ? 'Every day' : d.join(', ') === 'Mon, Tue, Wed, Thu, Fri' ? 'Weekdays' : d.join(', ');
};
/** Edit button for the Checklists header (with the number of suggestions waiting, for managers). */
const cleBtn = () =>
  cleCan()
    ? `<button class="btn sm" data-cle="open" style="flex:none">✎ Edit${mgr() && data.clSuggest ? ` <span class="pill warn">${data.clSuggest}</span>` : ''}</button>`
    : '';
async function cleLoad() {
  const r = await setupCall('clData');
  if (r) CLE.d = r;
  else CLE.on = false;
  render();
}
/** Every list name: Settings order first, then any only the tasks name, then lists a lead started locally. */
function cleLists() {
  const D = CLE.d,
    have = D.lists.slice();
  D.rows.forEach((r) => r.v[0] && have.indexOf(r.v[0]) < 0 && have.push(r.v[0]));
  CLE.extra.forEach((x) => have.indexOf(x) < 0 && have.push(x));
  return have;
}
const cleRows = (list) =>
  CLE.d.rows.filter((r) => r.v[0] === list).sort((a, b) => (Number(a.v[2]) || 0) - (Number(b.v[2]) || 0) || a.r - b.r);
function cleForm(E) {
  const v = E.v,
    M = CLE.d.mgr,
    days = clDays(v[5]),
    secs = [...new Set(cleRows(v[0] || CLE.list).map((r) => r.v[6]).filter(Boolean))];
  return `<form class="stack cleform" data-form="cle" onsubmit="return false">
    <label class="f">Task<input name="task" maxlength="200" value="${esc(v[1])}" placeholder="Wipe down the steam wands" autocomplete="off"></label>
    <label class="f">How to do it (optional)<textarea name="notes" rows="2" maxlength="600" placeholder="Shows under the task">${esc(v[4])}</textarea></label>
    <div class="f">Which days<div class="daychips">${CL_DAYS.map((d) => `<label class="daychip"><input type="checkbox" name="d_${d}" ${days.indexOf(d) >= 0 ? 'checked' : ''}><span>${d.slice(0, 2)}</span></label>`).join('')}</div>
      <span class="sub" style="font-size:.76rem">Leave them all off for every day.</span></div>
    <label class="f">Section (optional)<input name="section" list="cle-secs" value="${esc(v[6])}" placeholder="e.g. Bar, Lobby, Back"><datalist id="cle-secs">${secs.map((s) => `<option value="${esc(s)}">`).join('')}</datalist></label>
    <label class="f">Checklist<select name="list">${cleLists().map((l) => `<option ${l === (v[0] || CLE.list) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
    <label class="opt"><input type="checkbox" name="active" ${v[3] !== 'FALSE' ? 'checked' : ''}> Show it on the checklist</label>
    ${M ? '' : '<label class="f">Why (optional)<input name="note" maxlength="300" placeholder="Helps the manager decide"></label>'}
    <div class="btns"><button class="btn go" data-cle="save">${M ? 'Save' : 'Send to a manager'}</button><button class="btn" data-cle="cancel">Cancel</button>${M && E.r !== 'new' ? '<button class="btn" data-cle="del">Delete</button>' : ''}</div></form>`;
}
function cleDiff(s) {
  const was = s.was,
    v = s.v || [];
  if (!was) return [v[4] && 'How: ' + v[4], clDays(v[5]).length ? 'Days: ' + clDaysText(v[5]) : '', v[6] && 'Section: ' + v[6]].filter(Boolean).map(esc).join('<br>');
  const F = [['Task', 1], ['How to do it', 4], ['Days', 5], ['Section', 6], ['Checklist', 0], ['Shown', 3]];
  return F.filter(([, i]) => String(was[i] || '') !== String(v[i] || ''))
    .map(([n, i]) => {
      const f = (x) => (i === 5 ? clDaysText(x) : i === 3 ? (x === 'FALSE' ? 'Hidden' : 'Shown') : x || '(blank)');
      return `${esc(n)}: <s>${esc(f(was[i]))}</s> → <b>${esc(f(v[i]))}</b>`;
    })
    .join('<br>');
}
function viewClEdit() {
  const D = CLE.d;
  const top = `<div class="btns" style="margin-bottom:6px"><button class="btn sm" data-cle="close">‹ Checklists</button></div><h1>Edit checklists</h1>`;
  if (!D) {
    if (!SETUP.busy) setTimeout(cleLoad, 0);
    return top + '<div class="card"><div class="empty">Loading…</div></div>';
  }
  const M = D.mgr,
    lists = cleLists();
  if (!CLE.list || lists.indexOf(CLE.list) < 0) CLE.list = lists[0] || '';
  const sug = D.suggestions || [];
  const sugHtml = M
    ? sug.length
      ? `<h2>Suggested by leads</h2><div class="card">${sug
          .map(
            (s) => `<div class="row" style="flex-wrap:wrap"><div class="txt"><b>${esc(s.what)}: ${esc(s.task)}</b><div class="sub">${esc(s.from)} · ${esc(s.list)} · ${esc(ago(s.sent))}</div>
            ${cleDiff(s) ? `<div class="sub" style="margin-top:4px">${cleDiff(s)}</div>` : ''}${s.note ? `<div class="sub" style="margin-top:4px">“${esc(s.note)}”</div>` : ''}</div>
            <div class="btns" style="width:100%;margin-top:6px"><button class="btn sm go" data-cle="approve" data-id="${esc(s.id)}">Approve</button><button class="btn sm" data-cle="deny" data-id="${esc(s.id)}">Don't approve</button></div></div>`
          )
          .join('')}</div>`
      : ''
    : `<p class="sub" style="margin:-4px 4px 10px">Changes you make here go to a manager to approve. Nothing changes on the checklists until they do.</p>${
        sug.length
          ? `<h2>Your suggestions</h2><div class="card">${sug
              .slice(0, 10)
              .map(
                (s) => `<div class="row"><div class="txt"><b>${esc(s.what)}: ${esc(s.task)}</b><div class="sub">${esc(s.list)} · ${esc(ago(s.sent))}${s.by && s.status !== 'Waiting' ? ' · ' + esc(s.by) + ' ' + esc(s.at) : ''}</div></div>
                <span class="pill ${s.status === 'Approved' ? 'ok' : s.status === 'Waiting' ? 'warn' : 'mute'}">${esc(s.status === 'Denied' ? 'Not approved' : s.status)}</span>${s.status === 'Waiting' ? `<button class="btn sm" data-cle="withdraw" data-id="${esc(s.id)}" style="margin-left:6px">Withdraw</button>` : ''}</div>`
              )
              .join('')}</div>`
          : ''
      }`;
  // arranging the order of the checklists themselves
  if (CLE.arrangeLists) {
    const L = CLE.arrangeLists;
    return `${top}<h2>Order of the checklists</h2><div class="card">${L.map(
      (l, i) => `<div class="row"><div class="txt"><b>${esc(l)}</b></div><button class="btn sm" data-cle="lup" data-i="${i}" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button class="btn sm" data-cle="ldown" data-i="${i}" ${i < L.length - 1 ? '' : 'disabled'} aria-label="Move down" style="margin-left:6px">↓</button></div>`
    ).join('')}</div><div class="btns"><button class="btn go" data-cle="lsave">Save order</button><button class="btn" data-cle="lcancel">Cancel</button></div>`;
  }
  const seg = `<div class="seg" style="flex-wrap:wrap">${lists.map((l) => `<button data-cle="list" data-l="${esc(l)}" aria-pressed="${l === CLE.list}">${esc(l)}</button>`).join('')}<button data-cle="newlist" aria-pressed="${CLE.newList}">＋ New list</button></div>`;
  if (CLE.newList)
    return `${top}${sugHtml}${seg}<div class="card"><form class="stack" data-form="clenew" onsubmit="return false"><label class="f">Name of the new checklist<input name="name" maxlength="60" placeholder="e.g. Weekly deep clean" autocomplete="off"></label>
      <span class="sub" style="font-size:.76rem">${M ? 'It shows on the Checklists screen once it has a task.' : 'Add its first task next; a manager approves the new list with it.'}</span>
      <div class="btns"><button class="btn go" data-cle="createlist">Next: add a task</button><button class="btn" data-cle="cancel">Cancel</button></div></form></div>`;
  const rows = cleRows(CLE.list),
    E = CLE.edit,
    mine = (r) => !M && sug.some((s) => s.status === 'Waiting' && s.r === r.r);
  const shiftName = /^(ope|mid|clo)/i.test(CLE.list);
  const head = `<div class="row" style="padding:8px 4px 2px;border:0"><div class="txt"><b style="font-size:1.05rem">${esc(CLE.list || 'No checklists yet')}</b><div class="sub">${rows.filter((r) => r.v[3] !== 'FALSE').length} tasks shown${rows.some((r) => r.v[3] === 'FALSE') ? ' · ' + rows.filter((r) => r.v[3] === 'FALSE').length + ' hidden' : ''}</div></div></div>
    ${M && CLE.list && !CLE.arrange ? `<div class="btns" style="margin:0 0 8px"><button class="btn sm" data-cle="rename">Rename</button>${rows.length > 1 ? '<button class="btn sm" data-cle="arrange">Reorder tasks</button>' : ''}${lists.length > 1 ? '<button class="btn sm" data-cle="arrangelists">Reorder lists</button>' : ''}<button class="btn sm" data-cle="removelist">Remove list</button></div>` : ''}
    ${CLE.rename ? `<div class="card"><form class="stack" data-form="clename" onsubmit="return false"><label class="f">New name<input name="name" maxlength="60" value="${esc(CLE.list)}"></label>${shiftName ? `<span class="sub" style="font-size:.76rem">The app matches shifts to this list by its first letters (“${esc(CLE.list.slice(0, 3))}…”). Keep them, or openers and closers won't get it.</span>` : ''}<span class="sub" style="font-size:.76rem">Its history comes with it.</span><div class="btns"><button class="btn go" data-cle="dorename">Rename</button><button class="btn" data-cle="cancel">Cancel</button></div></form></div>` : ''}`;
  let body;
  if (CLE.arrange) {
    const A = CLE.arrange;
    body = `<div class="card">${A.map((rn, i) => {
      const r = rows.find((x) => x.r === rn);
      return `<div class="row"><div class="txt"><b>${esc(r.v[1])}</b>${r.v[6] ? `<div class="sub">${esc(r.v[6])}</div>` : ''}</div><button class="btn sm" data-cle="up" data-i="${i}" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button class="btn sm" data-cle="down" data-i="${i}" ${i < A.length - 1 ? '' : 'disabled'} aria-label="Move down" style="margin-left:6px">↓</button></div>`;
    }).join('')}</div><div class="btns"><button class="btn go" data-cle="savearr">Save order</button><button class="btn" data-cle="cancel">Cancel</button></div>`;
  } else {
    let sec = null;
    body = `<div class="card">${
      rows
        .map((r) => {
          const off = r.v[3] === 'FALSE',
            h = r.v[6] && r.v[6] !== sec ? `<div class="sec">${esc(r.v[6])}</div>` : '';
          sec = r.v[6] || sec;
          if (E && E.r === r.r) return h + `<div style="padding:10px 14px;background:var(--soft)">${cleForm(E)}</div>`;
          return (
            h +
            rowBtn(
              `data-cle="edit" data-r="${r.r}"`,
              `<div class="txt"><b>${esc(r.v[1])}</b><div class="sub">${esc(clDaysText(r.v[5]))}${r.v[4] ? ' · ' + esc(r.v[4].slice(0, 70)) : ''}</div></div>${off ? '<span class="pill mute" style="margin-right:6px">Hidden</span>' : ''}${mine(r) ? '<span class="pill warn" style="margin-right:6px">Suggested</span>' : ''}<span>✎</span>`
            )
          );
        })
        .join('') || '<div class="empty">No tasks on this list yet.</div>'
    }${E && E.r === 'new' ? `<div style="padding:10px 14px;background:var(--soft)">${cleForm(E)}</div>` : ''}</div>
    ${E && E.r === 'new' ? '' : `<button class="btn go" data-cle="new" style="width:100%">＋ Add a task to ${esc(CLE.list)}</button>`}`;
  }
  return `${top}${sugHtml}${seg}${head}${body}`;
}
function cleRead(form) {
  const E = CLE.edit,
    el = (n) => form.elements.namedItem(n),
    days = CL_DAYS.filter((d) => el('d_' + d).checked);
  return [
    el('list').value,
    el('task').value.trim(),
    E.r === 'new' ? '' : E.v[2],
    el('active').checked ? 'TRUE' : 'FALSE',
    el('notes').value.trim(),
    days.length === 7 ? '' : days.join(', '),
    el('section').value.trim(),
  ];
}
async function cleAfter(r, msg) {
  if (!r) return render();
  CLE.d = r.lists ? r : Object.assign({}, CLE.d, { rows: r.rows });
  CLE.edit = null;
  CLE.rename = false;
  CLE.arrange = null;
  CLE.arrangeLists = null;
  if (msg) toast(msg);
  render();
  if (CLE.d.mgr) refresh(); // the Checklists screen shows the change straight away
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-cle]');
  if (!b || !data) return;
  e.preventDefault();
  if (SETUP.busy) return;
  const d = b.dataset,
    D = CLE.d,
    form = b.closest('form');
  const reset = () => {
    CLE.edit = null;
    CLE.newList = false;
    CLE.rename = false;
    CLE.arrange = null;
  };
  switch (d.cle) {
    case 'open':
      CLE.on = true;
      CLE.d = null;
      reset();
      window.scrollTo(0, 0);
      return render();
    case 'close':
      CLE.on = false;
      reset();
      window.scrollTo(0, 0);
      return render();
    case 'list':
      reset();
      CLE.list = d.l;
      return render();
    case 'newlist':
      reset();
      CLE.newList = true;
      return render();
    case 'cancel':
      reset();
      return render();
    case 'createlist': {
      const n = form.elements.namedItem('name').value.trim();
      if (!n) return toast('Give the list a name');
      if (/,/.test(n)) return toast("A list name can't have a comma in it");
      if (cleLists().some((l) => l.toLowerCase() === n.toLowerCase())) return toast('There is already a list called ' + n);
      if (D.mgr) {
        const r = await setupCall('clLists', { lists: D.lists.concat([n]) });
        if (!r) return render();
        CLE.d = r;
      } else CLE.extra.push(n);
      CLE.list = n;
      CLE.newList = false;
      CLE.edit = { r: 'new', v: [n, '', '', 'TRUE', '', '', ''] };
      return render();
    }
    case 'new':
      reset();
      CLE.edit = { r: 'new', v: [CLE.list, '', '', 'TRUE', '', '', ''] };
      render();
      setTimeout(() => {
        const t = $('form[data-form="cle"] [name="task"]');
        if (t) t.focus();
      }, 0);
      return;
    case 'edit': {
      reset();
      const r = D.rows.find((x) => String(x.r) === d.r);
      CLE.edit = { r: r.r, v: r.v.slice(), was: r.v.slice() };
      return render();
    }
    case 'save': {
      const E = CLE.edit,
        v = cleRead(form);
      if (!v[1]) return toast('Write the task');
      if (E.r !== 'new' && v.join('\u0001') === E.was.join('\u0001')) return toast('Nothing changed');
      if (!D.mgr) {
        const r = await setupCall('suggest', { r: E.r === 'new' ? '' : E.r, was: E.was || null, v, note: (form.elements.namedItem('note') || {}).value || '' });
        if (r) CLE.extra = CLE.extra.filter((x) => x !== v[0] || r.rows.some((y) => y.v[0] === x));
        return cleAfter(r, 'Sent to a manager to approve');
      }
      const r = await setupCall('saveRow', { tab: 'Checklists', r: E.r, was: E.r === 'new' ? null : E.was, v });
      if (r && D.lists.length && D.lists.indexOf(v[0]) < 0) {
        const r2 = await setupCall('clLists', { lists: D.lists.concat([v[0]]) });
        return cleAfter(r2 || r, 'Saved');
      }
      CLE.list = v[0];
      return cleAfter(r, E.r === 'new' ? 'Task added' : 'Saved');
    }
    case 'del': {
      const E = CLE.edit;
      if (!confirm('Delete “' + E.was[1] + '” from ' + E.was[0] + '? To keep it for later, untick “Show it on the checklist” instead.')) return;
      const r = await setupCall('deleteRow', { tab: 'Checklists', r: E.r, was: E.was });
      return cleAfter(r, 'Deleted');
    }
    case 'approve':
    case 'deny': {
      const s = D.suggestions.find((x) => x.id === d.id);
      if (d.cle === 'deny' && !confirm("Don't approve " + s.from + "'s suggestion? They're told it wasn't approved.")) return;
      const r = await setupCall('decide', { id: d.id, ok: d.cle === 'approve' ? '1' : '0' });
      if (r) data.clSuggest = (r.suggestions || []).length;
      return cleAfter(r, d.cle === 'approve' ? "Approved – it's on the checklist" : 'Not approved');
    }
    case 'withdraw': {
      const r = await setupCall('unsuggest', { id: d.id });
      return cleAfter(r, 'Withdrawn');
    }
    case 'rename':
      reset();
      CLE.rename = true;
      return render();
    case 'dorename': {
      const n = form.elements.namedItem('name').value.trim();
      if (!n || n === CLE.list) return toast('Type the new name');
      if (/^(ope|mid|clo)/i.test(CLE.list) && CLE.list.slice(0, 3).toLowerCase() !== n.slice(0, 3).toLowerCase() && !confirm('Shifts are matched to “' + CLE.list + '” by its first letters. Renaming it to “' + n + '” means openers, mids or closers stop being asked for it. Rename anyway?')) return;
      const r = await setupCall('group', { tab: 'Checklists', from: CLE.list, to: n });
      if (r) CLE.list = n;
      return cleAfter(r, 'Renamed');
    }
    case 'removelist': {
      const n = CLE.list;
      if (!confirm('Take the “' + n + '” checklist off? Its tasks are hidden (not deleted), so you can bring them back by adding the list again.')) return;
      const r = await setupCall('clLists', { lists: D.lists.filter((x) => x !== n), remove: n });
      if (r) {
        CLE.extra = CLE.extra.filter((x) => x !== n);
        CLE.list = '';
      }
      return cleAfter(r, 'Removed ' + n);
    }
    case 'arrange':
      reset();
      CLE.arrange = cleRows(CLE.list).map((r) => r.r);
      return render();
    case 'up':
    case 'down': {
      const A = CLE.arrange,
        i = +d.i,
        j = d.cle === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= A.length) return;
      [A[i], A[j]] = [A[j], A[i]];
      return render();
    }
    case 'savearr': {
      const lists = cleLists(),
        all = [];
      lists.forEach((l) => (l === CLE.list ? CLE.arrange : cleRows(l).map((r) => r.r)).forEach((x) => all.push(x)));
      D.rows.forEach((r) => all.indexOf(r.r) < 0 && all.push(r.r));
      const r = await setupCall('reorder', { tab: 'Checklists', rows: all });
      return cleAfter(r, 'Order saved');
    }
    case 'arrangelists':
      reset();
      CLE.arrangeLists = cleLists().filter((l) => D.lists.indexOf(l) >= 0 || D.rows.some((r) => r.v[0] === l));
      return render();
    case 'lup':
    case 'ldown': {
      const A = CLE.arrangeLists,
        i = +d.i,
        j = d.cle === 'lup' ? i - 1 : i + 1;
      if (j < 0 || j >= A.length) return;
      [A[i], A[j]] = [A[j], A[i]];
      return render();
    }
    case 'lcancel':
      CLE.arrangeLists = null;
      return render();
    case 'lsave': {
      const r = await setupCall('clLists', { lists: CLE.arrangeLists });
      return cleAfter(r, 'Order saved');
    }
  }
});

/* ===== Manual and Guides editor (Shop setup › Employee Manual / Guides & policies). Chapters → sections → a section built
   from blocks (paragraph, subheading, bullets, steps, note box, table, Q&A…) instead of typing formatting codes.
   The blocks are written back as the same Text the sheet always had, so the reader, the quiz and every location keep
   working unchanged. Order and chapter changes need server 5.23. ===== */
const DOC = { ch: null, fresh: null, arrange: null, chArrange: null };
const docCan = () => Number(data && data.version) >= 5.23;
const docCol = (T, name) => T.cols.findIndex((c) => c[0] === name);
const docAt = (T) => ({
  g: T.group,
  t: T.title,
  md: T.cols.findIndex((c) => c[1] === 'md'),
  ord: docCol(T, 'Order'),
  on: docCol(T, 'Active'),
  intro: T.tab === 'Manual' ? 1 : -1,
});
const docWord = (T) => (T.tab === 'Manual' ? 'chapter' : 'page');
const docCap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** The tab's rows in reading order, and its chapters (or pages) in the order they first appear. */
function docGroups(T) {
  const A = docAt(T),
    rows = T.rows.slice().sort((a, b) => (Number(a.v[A.ord]) || 0) - (Number(b.v[A.ord]) || 0) || a.r - b.r),
    names = [];
  rows.forEach((r) => names.indexOf(r.v[A.g]) < 0 && names.push(r.v[A.g]));
  return { rows, names, of: (n) => rows.filter((r) => r.v[A.g] === n) };
}

/* ---------- the formatting codes ⇄ blocks ---------- */
/** Text (as the sheet keeps it) → blocks. Mirrors the reader on the server (trMd_ in Training.gs). */
function mdBlocks(text) {
  const B = [];
  let cur = null;
  const end = () => (cur = null),
    item = (t, x) => {
      if (!cur || cur.t !== t) B.push((cur = { t, items: [] }));
      cur.items.push(x);
    };
  String(text || '')
    .replace(/\r/g, '')
    .split('\n')
    .forEach((raw) => {
      const l = raw.trim();
      let m;
      if (!l) return end();
      if ((m = l.match(/^##\s+(.*)$/))) return B.push({ t: 'h', text: m[1] }), end();
      if ((m = l.match(/^\[\s?\]\s+(.*)$/))) return item('tick', m[1]);
      if ((m = l.match(/^[-•]\s+(.*)$/))) return item('ul', m[1]);
      if ((m = l.match(/^\d+[.)]\s+(.*)$/))) return item('ol', m[1]);
      if ((m = l.match(/^(Note|Tip|Warning|Key):\s*(.*)$/i))) return B.push({ t: 'box', kind: m[1].toLowerCase(), text: m[2] }), end();
      if ((m = l.match(/^\?\?\s*(.*?)\s*\|\s*(.*)$/))) return B.push({ t: 'qa', q: m[1], a: m[2] }), end();
      if (/^\|.*\|$/.test(l)) {
        const cells = l.slice(1, -1).split('|').map((c) => c.trim());
        if (cells.every((c) => /^:?-{2,}:?$/.test(c))) return;
        if (!cur || cur.t !== 'table') B.push((cur = { t: 'table', rows: [] }));
        cur.rows.push(cells);
        return;
      }
      if (/^\{\{\s*deposit\s*\}\}$/i.test(l)) return B.push({ t: 'deposit' }), end();
      if ((m = l.match(/^\{\{\s*list\s+(.+?)\s*\}\}$/i))) return B.push({ t: 'golist', name: m[1] }), end();
      if (!cur || cur.t !== 'p') B.push((cur = { t: 'p', text: l }));
      else cur.text += '\n' + l;
    });
  B.forEach((b) => {
    if (b.t !== 'table') return;
    const n = Math.max(...b.rows.map((r) => r.length));
    b.rows.forEach((r) => {
      while (r.length < n) r.push('');
    });
  });
  return B;
}
const docOne = (s) => String(s || '').replace(/\s*\n\s*/g, ' ').trim();
/** Blocks → Text for the sheet. Empty blocks are dropped. */
function blocksMd(B) {
  return B.map((b) => {
    if (b.t === 'p') return String(b.text || '').split('\n').map((x) => x.trim()).filter(Boolean).join('\n');
    if (b.t === 'h') return docOne(b.text) ? '## ' + docOne(b.text) : '';
    if (b.t === 'ul' || b.t === 'ol' || b.t === 'tick')
      return b.items.map(docOne).filter(Boolean).map((x, i) => (b.t === 'ul' ? '- ' : b.t === 'tick' ? '[ ] ' : i + 1 + '. ') + x).join('\n');
    if (b.t === 'box') return docOne(b.text) ? docCap(b.kind) + ': ' + docOne(b.text) : '';
    if (b.t === 'qa') return docOne(b.q) ? '?? ' + docOne(b.q).replace(/\|/g, '/') + ' | ' + docOne(b.a) : '';
    if (b.t === 'table')
      return b.rows
        .filter((r) => r.some((c) => docOne(c)))
        .map((r) => '| ' + r.map((c) => docOne(c).replace(/\|/g, '/')).join(' | ') + ' |')
        .join('\n');
    if (b.t === 'deposit') return '{{deposit}}';
    if (b.t === 'golist') return docOne(b.name) ? '{{list ' + docOne(b.name) + '}}' : '';
    return '';
  })
    .filter(Boolean)
    .join('\n\n');
}
/** What a section looks like to staff (the same HTML the server makes, with shop details filled in). */
function docHtml(text, vals) {
  const fill = (s) =>
    String(s || '').replace(/\{\{\s*([a-z][a-z \-]*?)\s*\}\}/gi, (all, k) => {
      const key = k.toLowerCase().replace(/\s+/g, ' ');
      return vals && key in vals ? vals[key] : all;
    });
  const inl = (s) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<i>$2</i>');
  return mdBlocks(fill(text))
    .map((b) => {
      if (b.t === 'p') return '<p>' + b.text.split('\n').map(inl).join('<br>') + '</p>';
      if (b.t === 'h') return '<h3>' + inl(b.text) + '</h3>';
      if (b.t === 'ul' || b.t === 'tick' || b.t === 'ol')
        return `<${b.t === 'ol' ? 'ol class="steps"' : b.t === 'tick' ? 'ul class="tick"' : 'ul'}>${b.items.map((x) => '<li>' + inl(x) + '</li>').join('')}</${b.t === 'ol' ? 'ol' : 'ul'}>`;
      if (b.t === 'box') return `<div class="${b.kind === 'warning' ? 'warn' : b.kind}">${inl(b.text)}</div>`;
      if (b.t === 'qa') return `<details class="reveal"><summary>${inl(b.q)}</summary><p>${inl(b.a)}</p></details>`;
      if (b.t === 'table') return '<table>' + b.rows.map((r, i) => '<tr>' + r.map((c) => (i ? '<td>' : '<th>') + inl(c) + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table>';
      if (b.t === 'deposit') return '<div class="note">The drawer calculator shows here.</div>';
      if (b.t === 'golist') return `<div class="btns" style="margin:12px 0"><span class="btn go">Open the ${esc(b.name)} checklist ›</span></div>`;
      return '';
    })
    .join('');
}

/* ---------- text fields: what you see (bold, italic, shop-detail chips) ⇄ the formatting codes ---------- */
const docTokName = (k) => docCap(String(k).toLowerCase());
function edToHtml(s) {
  return esc(s)
    .replace(/\{\{\s*([a-z][a-z \-]*?)\s*\}\}/gi, (all, k) => {
      const key = k.toLowerCase().replace(/\s+/g, ' ');
      return /^(deposit|list)\b/.test(key) ? all : `<span class="edtok" contenteditable="false" data-tok="${esc(key)}">${esc(docTokName(key))}</span>`;
    })
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<i>$2</i>')
    .replace(/\n/g, '<br>');
}
function edToMd(el) {
  const go = (n) =>
    [...n.childNodes]
      .map((c) => {
        if (c.nodeType === 3) return c.nodeValue.replace(/ /g, ' ');
        if (c.nodeType !== 1) return '';
        if (c.dataset && c.dataset.tok) return '{{' + c.dataset.tok + '}}';
        const tg = c.tagName,
          st = c.style || {};
        if (tg === 'BR') return '\n';
        const s = go(c),
          wrap = (m) => {
            const t = s.trim();
            return t ? s.match(/^\s*/)[0] + m + t + m + s.match(/\s*$/)[0] : s;
          };
        if (tg === 'B' || tg === 'STRONG' || /bold|[6-9]00/.test(st.fontWeight || '')) return wrap('**');
        if (tg === 'I' || tg === 'EM' || st.fontStyle === 'italic') return wrap('*');
        if (tg === 'DIV' || tg === 'P') return '\n' + s + '\n';
        return s;
      })
      .join('');
  return go(el)
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
/** One editable text field. k: what it is (text, item, cell, q, a); single: no line breaks. */
const edField = (b, k, val, ph, extra, single) =>
  `<div class="edf${single ? ' one' : ''}" contenteditable="true" role="textbox" ${single ? '' : 'aria-multiline="true"'} data-ed data-b="${b}" data-k="${k}" ${extra || ''} data-ph="${esc(ph)}">${edToHtml(val)}</div>`;

const ED_TYPES = {
  p: ['Paragraph', '¶'],
  h: ['Subheading', 'H'],
  ul: ['Bullet list', '•'],
  ol: ['Numbered steps', '1.'],
  tick: ['Tap-to-check list', '☐'],
  box: ['Note box', '!'],
  table: ['Table', '▦'],
  qa: ['Question and answer', '?'],
  deposit: ['Drawer calculator', '$'],
  golist: ['Checklist button', '✓'],
};
const ED_BOX = [['note', 'Note'], ['tip', 'Tip'], ['warning', 'Warning'], ['key', 'Key point']];
function edBlock(b, i, n) {
  const ctl = `<span class="edctl"><button class="btn sm" data-edop="up" data-b="${i}" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button class="btn sm" data-edop="down" data-b="${i}" ${i < n - 1 ? '' : 'disabled'} aria-label="Move down">↓</button><button class="btn sm" data-edop="del" data-b="${i}" aria-label="Remove this block">✕</button></span>`;
  let label = ED_TYPES[b.t][0],
    body = '';
  if (b.t === 'ul' || b.t === 'ol' || b.t === 'tick')
    label = `<select data-edkind="${i}" aria-label="List style">${[['ul', '• Bullets'], ['ol', '1. Steps'], ['tick', '☐ Tap-to-check']].map(([k, l]) => `<option value="${k}" ${k === b.t ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  if (b.t === 'box')
    label = `<select data-edkind="${i}" aria-label="Box style">${ED_BOX.map(([k, l]) => `<option value="${k}" ${k === b.kind ? 'selected' : ''}>${l} box</option>`).join('')}</select>`;
  if (b.t === 'p') body = edField(i, 'text', b.text, 'Write here…');
  else if (b.t === 'h') body = edField(i, 'text', b.text, 'Subheading', '', true);
  else if (b.t === 'box') body = edField(i, 'text', b.text, 'What should stand out', '', true);
  else if (b.t === 'qa') body = `<div class="edsub">Question</div>${edField(i, 'q', b.q, 'The question', '', true)}<div class="edsub">Answer (shown when tapped)</div>${edField(i, 'a', b.a, 'The answer', '', true)}`;
  else if (b.t === 'ul' || b.t === 'ol' || b.t === 'tick')
    body = `<div class="edlist ${b.t}">${b.items.map((x, j) => `<div class="edli"><span class="edbul">${b.t === 'ol' ? j + 1 + '.' : b.t === 'tick' ? '☐' : '•'}</span>${edField(i, 'item', x, b.t === 'ol' ? 'Step' : 'Item', `data-i="${j}"`, true)}</div>`).join('')}</div>
      <button class="btn sm" data-edop="additem" data-b="${i}">＋ ${b.t === 'ol' ? 'Step' : 'Item'}</button>`;
  else if (b.t === 'table')
    body = `<div class="edtable" style="grid-template-columns:repeat(${b.rows[0].length},minmax(150px,1fr))">${b.rows
      .map((r, ri) => r.map((c, ci) => `<div class="edcell${ri ? '' : ' head'}">${edField(i, 'cell', c, ri ? '' : 'Heading', `data-r="${ri}" data-c="${ci}"`, true)}</div>`).join(''))
      .join('')}</div><div class="btns" style="margin-top:6px"><button class="btn sm" data-edop="addrow" data-b="${i}">＋ Row</button><button class="btn sm" data-edop="addcol" data-b="${i}">＋ Column</button>${b.rows.length > 2 ? `<button class="btn sm" data-edop="delrow" data-b="${i}">− Last row</button>` : ''}${b.rows[0].length > 1 ? `<button class="btn sm" data-edop="delcol" data-b="${i}">− Last column</button>` : ''}</div><div class="edsub">The first row is the heading row.</div>`;
  else if (b.t === 'deposit') body = '<div class="sub">Staff see the drawer calculator here.</div>';
  else if (b.t === 'golist') {
    const L = [...new Set((data.checklists || []).map((c) => c.list).concat(CLE.d ? CLE.d.lists : []))];
    body = `<label class="f">Opens this checklist<input data-edname="${i}" list="ed-lists" value="${esc(b.name || '')}" placeholder="e.g. Drawer close"><datalist id="ed-lists">${L.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label>`;
  }
  return `<div class="edblk ed-${b.t}${b.t === 'box' ? ' ed-' + b.kind : ''}"><div class="edhd"><span class="edtype">${ED_TYPES[b.t][1] ? `<i aria-hidden="true">${ED_TYPES[b.t][1]}</i>` : ''}${label}</span>${ctl}</div>${body}</div>`;
}
/** The section editor. Its HTML is only rebuilt when blocks are added, moved or removed, so a background refresh
    never redraws a field you're typing in. */
function viewDocSection() {
  const T = SETUP.tab,
    E = SETUP.edit,
    A = docAt(T);
  if (!E.ed) {
    const v = E.v;
    const blocks = mdBlocks(v[A.md]);
    if (!blocks.length) blocks.push({ t: 'p', text: '' });
    E.ed = { blocks, title: v[A.t] || '', active: v[A.on] !== 'FALSE', group: v[A.g] || '', resign: '', raw: null, preview: false, html: '', rebuild: true, orig: blocksMd(mdBlocks(v[A.md])), origTitle: v[A.t] || '' };
  }
  const D = E.ed;
  if (!D.rebuild && D.html && $('.docedit')) return D.html; // unchanged while you type (a fresh screen is drawn from what you typed)
  const G = docGroups(T),
    groups = G.names.indexOf(D.group) < 0 ? G.names.concat([D.group]) : G.names,
    word = docWord(T),
    M = T.tab === 'Manual',
    vals = T.tokenVals || {},
    toks = T.tokens || [];
  const top = `<button class="btn sm" data-setup="back" style="margin-bottom:6px">‹ ${esc(D.group || T.name)}</button><h1>${E.r === 'new' ? 'New section' : 'Edit section'}</h1>
    <div class="seg" style="max-width:320px;margin:0 0 12px"><button data-edop="mode" data-m="edit" aria-pressed="${!D.preview}">Edit</button><button data-edop="mode" data-m="preview" aria-pressed="${D.preview}">Preview</button></div>`;
  let main;
  if (D.preview) {
    const text = D.raw != null ? D.raw : blocksMd(D.blocks);
    main = `<p class="sub" style="margin:-4px 4px 10px">This is how the team sees it, with this shop's details filled in.</p>
      <div class="card trdoc"><div class="trbody"><div class="trtitle">${esc(D.title || 'Untitled section')}</div>${docHtml(text, vals) || '<p class="sub">Nothing written yet.</p>'}</div></div>`;
  } else if (D.raw != null) {
    main = `<div class="card"><div class="stack" style="padding:14px"><label class="f">Section title<input data-edtitle value="${esc(D.title)}" maxlength="200"></label>
      <label class="f">Text with formatting codes<textarea data-edraw rows="16" style="font-family:ui-monospace,Menlo,monospace;font-size:14px">${esc(D.raw)}</textarea></label>
      <div class="sub" style="font-size:.76rem;line-height:1.6">## Heading · - bullet · 1. step · [ ] tap-to-check · **bold** · *italic* · Note: / Tip: / Warning: box · | a | b | table row · ?? Question | Answer · {{deposit}} · {{list Name}}<br>Shop details: ${toks.map((t) => '{{' + esc(t) + '}}').join(' · ')}</div>
      <button class="btn" data-edop="blocks">Back to the editor</button></div></div>`;
  } else {
    main = `<div class="card"><div class="stack" style="padding:14px 14px 4px">
      <label class="f">Section title<input data-edtitle value="${esc(D.title)}" maxlength="200" placeholder="e.g. Breaks and shift drinks"></label>
      <label class="f">${docCap(word)}<select data-edgroup>${groups.map((g) => `<option ${g === D.group ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label></div></div>
      <div class="edbar" role="toolbar" aria-label="Formatting"><button class="btn sm" data-edcmd="bold" aria-label="Bold"><b>B</b></button><button class="btn sm" data-edcmd="italic" aria-label="Italic"><i>I</i></button>
        <select data-edtok aria-label="Insert a shop detail"><option value="">＋ Shop detail…</option>${toks.map((t) => `<option value="${esc(t)}">${esc(docTokName(t))}${vals[t] && vals[t] !== '—' ? ' (' + esc(String(vals[t]).slice(0, 30)) + ')' : ''}</option>`).join('')}</select></div>
      <div class="edblocks">${D.blocks.map((b, i) => edBlock(b, i, D.blocks.length)).join('') || '<div class="card"><div class="empty">Add a block below to start.</div></div>'}</div>
      <div class="edadd"><div class="sub" style="margin:0 0 6px">Add</div>${['p', 'h', 'ul', 'ol', 'box', 'table', 'qa'].map((t) => `<button class="btn sm" data-edop="add" data-t="${t}"><i aria-hidden="true">${ED_TYPES[t][1]}</i> ${ED_TYPES[t][0]}</button>`).join('')}
        <details class="more" style="margin-top:6px"><summary>More</summary><div class="btns" style="margin-top:6px">${['tick', 'golist', 'deposit'].map((t) => `<button class="btn sm" data-edop="add" data-t="${t}"><i aria-hidden="true">${ED_TYPES[t][1]}</i> ${ED_TYPES[t][0]}</button>`).join('')}</div></details></div>`;
  }
  const foot = `<div class="card"><div class="stack" style="padding:14px">
      <label class="opt"><input type="checkbox" data-edactive ${D.active ? 'checked' : ''}> Show this section to the team</label>
      ${M ? `<fieldset class="edresign"><legend>When you save</legend>
        <label class="opt"><input type="radio" name="edresign" value="0" data-edresign ${D.resign === '0' ? 'checked' : ''}> Small fix – nobody needs to sign again</label>
        <label class="opt"><input type="radio" name="edresign" value="1" data-edresign ${D.resign === '1' ? 'checked' : ''}> Real change – everyone reads and signs the Manual again</label></fieldset>` : ''}
      <button class="btn go" data-edop="save">Save</button>
      ${E.r !== 'new' ? '<button class="btn" data-setup="delrow">Delete section</button>' : ''}
      ${D.raw == null && !D.preview ? '<button class="linkbtn sub" data-edop="raw" style="text-align:left;font-size:.8rem">Advanced: edit as text with formatting codes</button>' : ''}</div></div>`;
  D.html = `<div class="docedit">${top}${main}${foot}</div>`;
  D.rebuild = false;
  return D.html;
}
/** A chapter (or page) and its sections; or, with no chapter open, the list of chapters. */
function viewDocTab() {
  const T = SETUP.tab,
    A = docAt(T),
    G = docGroups(T),
    word = docWord(T),
    M = T.tab === 'Manual';
  const toSetup = `<button class="btn sm" data-setup="tabs" style="margin-bottom:6px">‹ ${suName()}</button>`;
  const arrows = (op, i, n, extra) =>
    `<button class="btn sm" data-doc="${op}up" data-i="${i}" ${extra || ''} ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button class="btn sm" data-doc="${op}down" data-i="${i}" ${i < n - 1 ? '' : 'disabled'} aria-label="Move down" style="margin-left:6px">↓</button>`;
  if (DOC.ch == null) {
    if (DOC.chArrange) {
      const L = DOC.chArrange;
      return `${toSetup}<h1>${esc(T.name)}</h1><h2>Order of the ${word}s</h2><div class="card">${L.map((n, i) => `<div class="row"><div class="txt"><b>${esc(n)}</b></div>${arrows('ch', i, L.length)}</div>`).join('')}</div>
        <div class="btns"><button class="btn go" data-doc="chsave">Save order</button><button class="btn" data-doc="chcancel">Cancel</button></div>`;
    }
    return `${toSetup}<h1>${esc(T.name)}</h1><p class="sub" style="margin:-4px 4px 10px">${M ? 'Tap a chapter to change it. Everyone reads the Manual in this order.' : 'Tap a page to change it.'}</p>
      <div class="card">${
        G.names
          .map((n) => {
            const S = G.of(n),
              on = S.filter((r) => r.v[A.on] !== 'FALSE').length;
            return rowBtn(`data-doc="ch" data-g="${esc(n)}"`, `<div class="txt"><b>${esc(n)}</b><div class="sub">${S.length} section${S.length === 1 ? '' : 's'}${on < S.length ? ' · ' + (S.length - on) + ' hidden' : ''}</div></div>${on ? '' : '<span class="pill mute" style="margin-right:8px">Hidden</span>'}<span>›</span>`);
          })
          .join('') || `<div class="empty">No ${word}s yet.</div>`
      }</div>
      <div class="btns"><button class="btn go" data-doc="newch">＋ New ${word}</button>${G.names.length > 1 ? `<button class="btn" data-doc="charrange">Reorder ${word}s</button>` : ''}${M ? '<button class="btn" data-setup="tab" data-t="Manual checks">Quiz questions ›</button>' : ''}</div>`;
  }
  const back = `<button class="btn sm" data-doc="chback" style="margin-bottom:6px">‹ ${esc(T.name)}</button>`;
  const S = G.of(DOC.ch),
    first = S[0],
    F = DOC.fresh;
  if (!S.length && !F) {
    DOC.ch = null;
    return viewDocTab();
  }
  const who = (x) => `<select name="who">${['Everyone', 'Leads and managers'].map((o) => `<option ${o === x ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  const details = F
    ? ''
    : `<div class="card"><form class="stack" data-form="docch" onsubmit="return false" style="padding:14px">
      <label class="f">${docCap(word)} name<input name="name" maxlength="200" value="${esc(DOC.ch)}"></label>
      ${M ? `<label class="f">Intro (optional, under the chapter name)<input name="intro" maxlength="300" value="${esc(S.map((r) => r.v[1]).find(Boolean) || '')}" placeholder="e.g. Read this before your first shift."></label>` : ''}
      ${!M ? `<label class="f">Who sees it${who(first.v[1])}</label><label class="f">Icon (one character)<input name="icon" maxlength="4" value="${esc(first.v[2])}"></label><label class="f">Summary (under the name in Resources)<input name="summary" maxlength="300" value="${esc(first.v[3])}"></label>` : ''}
      <button class="btn" data-doc="savech">Save ${word} details</button></form></div>`;
  let secs;
  if (DOC.arrange) {
    const L = DOC.arrange;
    secs = `<h2>Order of the sections</h2><div class="card">${L.map((rn, i) => `<div class="row"><div class="txt"><b>${esc(S.find((r) => r.r === rn).v[A.t])}</b></div>${arrows('s', i, L.length)}</div>`).join('')}</div>
      <div class="btns"><button class="btn go" data-doc="ssave">Save order</button><button class="btn" data-doc="scancel">Cancel</button></div>`;
  } else
    secs = `<h2>Sections</h2><div class="card">${
      S.map((r) => {
        const off = r.v[A.on] === 'FALSE',
          sub = String(r.v[A.md] || '').replace(/[#*|\[\]]|\{\{[^}]*\}\}|^(Note|Tip|Warning|Key):/gim, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
        return rowBtn(`data-setup="row" data-r="${r.r}"`, `<div class="txt"><b>${esc(r.v[A.t])}</b>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div>${off ? '<span class="pill mute" style="margin-right:8px">Hidden</span>' : ''}<span>›</span>`);
      }).join('') || '<div class="empty">No sections yet – add the first one.</div>'
    }</div>
    <div class="btns"><button class="btn go" data-doc="newsec">＋ Add a section</button>${S.length > 1 ? '<button class="btn" data-doc="sarrange">Reorder sections</button>' : ''}</div>`;
  return `${back}<h1>${esc(DOC.ch)}</h1>${F ? `<p class="sub" style="margin:-4px 4px 10px">New ${word}. It's saved with its first section.</p>` : ''}${details}${secs}`;
}
function edSync(f) {
  const E = SETUP.edit && SETUP.edit.ed;
  if (!E) return;
  const b = E.blocks[+f.dataset.b];
  if (!b) return;
  const one = f.classList.contains('one'),
    md = one ? docOne(edToMd(f)) : edToMd(f),
    k = f.dataset.k;
  if (k === 'item') b.items[+f.dataset.i] = md;
  else if (k === 'cell') b.rows[+f.dataset.r][+f.dataset.c] = md;
  else b[k] = md;
}
function edFocus(sel, atStart) {
  setTimeout(() => {
    const el = $(sel);
    if (!el) return;
    el.focus();
    try {
      const r = document.createRange();
      r.selectNodeContents(el);
      r.collapse(!!atStart);
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
    } catch (_) {}
    el.scrollIntoView({ block: 'center' });
  }, 0);
}
const edRedraw = () => {
  SETUP.edit.ed.rebuild = true;
  render();
};
let edRange = null; // where the cursor was in a field (the toolbar and Shop detail menu act on it)
document.addEventListener('selectionchange', () => {
  const s = getSelection();
  if (!s.rangeCount) return;
  const n = s.anchorNode,
    el = n && (n.nodeType === 1 ? n : n.parentElement);
  if (el && el.closest && el.closest('[data-ed]')) edRange = s.getRangeAt(0).cloneRange();
});
document.addEventListener('input', (e) => {
  const t = e.target,
    E = SETUP.edit && SETUP.edit.ed;
  if (!E || !t.closest) return;
  const f = t.closest('[data-ed]');
  if (f) return edSync(f);
  if (t.matches('[data-edtitle]')) E.title = t.value;
  else if (t.matches('[data-edraw]')) E.raw = t.value;
  else if (t.matches('[data-edname]')) E.blocks[+t.dataset.edname].name = t.value;
});
document.addEventListener('change', (e) => {
  const t = e.target,
    E = SETUP.edit && SETUP.edit.ed;
  if (!E || !t.matches) return;
  if (t.matches('[data-edactive]')) E.active = t.checked;
  else if (t.matches('[data-edresign]')) E.resign = t.value;
  else if (t.matches('[data-edgroup]')) E.group = t.value;
  else if (t.matches('[data-edkind]')) {
    const b = E.blocks[+t.dataset.edkind];
    if (b.t === 'box') b.kind = t.value;
    else b.t = t.value;
    edRedraw();
  } else if (t.matches('[data-edtok]')) {
    const tok = t.value;
    t.value = '';
    if (!tok) return;
    if (!edRange) return toast('Tap in the text where the detail goes first');
    const host = (edRange.startContainer.nodeType === 1 ? edRange.startContainer : edRange.startContainer.parentElement).closest('[data-ed]');
    if (!host || !document.body.contains(host)) return toast('Tap in the text where the detail goes first');
    const chip = document.createElement('span');
    chip.className = 'edtok';
    chip.contentEditable = 'false';
    chip.dataset.tok = tok;
    chip.textContent = docTokName(tok);
    const sp = document.createTextNode(' ');
    edRange.deleteContents();
    edRange.insertNode(sp);
    edRange.insertNode(chip);
    host.focus();
    const r = document.createRange();
    r.setStartAfter(sp);
    r.collapse(true);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
    edSync(host);
  }
});
document.addEventListener('paste', (e) => {
  const f = e.target.closest && e.target.closest('[data-ed]');
  if (!f) return;
  e.preventDefault();
  let t = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
  if (f.classList.contains('one')) t = t.replace(/\s*\n\s*/g, ' ');
  document.execCommand('insertText', false, t);
});
document.addEventListener('keydown', (e) => {
  const f = e.target.closest && e.target.closest('[data-ed]'),
    E = SETUP.edit && SETUP.edit.ed;
  if (!f || !E) return;
  const bi = +f.dataset.b,
    b = E.blocks[bi];
  if ((e.metaKey || e.ctrlKey) && /^[bi]$/i.test(e.key)) {
    e.preventDefault();
    document.execCommand(e.key.toLowerCase() === 'b' ? 'bold' : 'italic');
    return edSync(f);
  }
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (f.dataset.k === 'item') {
      edSync(f);
      const i = +f.dataset.i;
      b.items.splice(i + 1, 0, '');
      edRedraw();
      return edFocus(`[data-ed][data-b="${bi}"][data-i="${i + 1}"]`);
    }
    if (f.dataset.k === 'cell') {
      const nx = $(`[data-ed][data-b="${bi}"][data-r="${+f.dataset.r + 1}"][data-c="${f.dataset.c}"]`);
      if (nx) edFocus(`[data-ed][data-b="${bi}"][data-r="${+f.dataset.r + 1}"][data-c="${f.dataset.c}"]`);
      return;
    }
    if (!f.classList.contains('one') && !document.execCommand('insertLineBreak')) document.execCommand('insertHTML', false, '<br>');
    return;
  }
  if (e.key === 'Backspace' && f.dataset.k === 'item' && !f.textContent.trim() && b.items.length > 1) {
    e.preventDefault();
    const i = +f.dataset.i;
    b.items.splice(i, 1);
    edRedraw();
    return edFocus(`[data-ed][data-b="${bi}"][data-i="${Math.max(0, i - 1)}"]`);
  }
});
// the B and I buttons keep the cursor in the field
document.addEventListener('mousedown', (e) => e.target.closest && e.target.closest('[data-edcmd]') && e.preventDefault());
document.addEventListener(
  'touchstart',
  (e) => {
    if (e.target.closest && e.target.closest('[data-edcmd]')) e.preventDefault();
  },
  { passive: false }
);
document.addEventListener('touchend', (e) => {
  const b = e.target.closest && e.target.closest('[data-edcmd]');
  if (b) {
    e.preventDefault();
    b.click();
  }
});
document.addEventListener('click', async (e) => {
  const c = e.target.closest && e.target.closest('[data-edcmd]');
  if (c) {
    e.preventDefault();
    const f = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-ed]');
    if (!f) return toast('Select some text first');
    document.execCommand(c.dataset.edcmd);
    return edSync(f);
  }
  const b = e.target.closest && e.target.closest('[data-edop]');
  if (!b || !SETUP.edit || !SETUP.edit.ed) return;
  e.preventDefault();
  const E = SETUP.edit.ed,
    d = b.dataset,
    B = E.blocks,
    i = +d.b,
    T = SETUP.tab,
    A = docAt(T);
  switch (d.edop) {
    case 'mode':
      E.preview = d.m === 'preview';
      window.scrollTo(0, 0);
      return edRedraw();
    case 'raw':
      if (!confirm('Edit this section as text with formatting codes? Use this only for something the editor can’t do.')) return;
      E.raw = blocksMd(B);
      return edRedraw();
    case 'blocks':
      E.blocks = mdBlocks(E.raw);
      if (!E.blocks.length) E.blocks.push({ t: 'p', text: '' });
      E.raw = null;
      return edRedraw();
    case 'up':
    case 'down': {
      const j = d.edop === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= B.length) return;
      [B[i], B[j]] = [B[j], B[i]];
      return edRedraw();
    }
    case 'del': {
      const x = blocksMd([B[i]]);
      if (x && !confirm('Remove this ' + ED_TYPES[B[i].t][0].toLowerCase() + '?')) return;
      B.splice(i, 1);
      return edRedraw();
    }
    case 'add': {
      const t = d.t,
        nb = t === 'table' ? { t, rows: [['', ''], ['', '']] } : t === 'box' ? { t, kind: 'note', text: '' } : t === 'qa' ? { t, q: '', a: '' } : /^(ul|ol|tick)$/.test(t) ? { t, items: [''] } : t === 'golist' ? { t, name: '' } : { t, text: '' };
      // an empty paragraph left at the end is replaced rather than kept
      if (B.length && B[B.length - 1].t === 'p' && !String(B[B.length - 1].text || '').trim() && t !== 'p') B.pop();
      B.push(nb);
      edRedraw();
      return edFocus(`[data-ed][data-b="${B.length - 1}"]`);
    }
    case 'additem':
      B[i].items.push('');
      edRedraw();
      return edFocus(`[data-ed][data-b="${i}"][data-i="${B[i].items.length - 1}"]`);
    case 'addrow':
      B[i].rows.push(B[i].rows[0].map(() => ''));
      edRedraw();
      return edFocus(`[data-ed][data-b="${i}"][data-r="${B[i].rows.length - 1}"][data-c="0"]`);
    case 'addcol':
      B[i].rows.forEach((r) => r.push(''));
      return edRedraw();
    case 'delrow': {
      const r = B[i].rows[B[i].rows.length - 1];
      if (r.some((x) => x.trim()) && !confirm('Remove the last row of this table?')) return;
      B[i].rows.pop();
      return edRedraw();
    }
    case 'delcol': {
      if (B[i].rows.some((r) => String(r[r.length - 1]).trim()) && !confirm('Remove the last column of this table?')) return;
      B[i].rows.forEach((r) => r.pop());
      return edRedraw();
    }
    case 'save': {
      if (SETUP.busy) return;
      const text = E.raw != null ? E.raw.trim() : blocksMd(B),
        title = E.title.trim();
      if (!title) return toast('Give the section a title');
      if (!text) return toast('Write something in the section first');
      const changed = text !== E.orig || title !== E.origTitle;
      if (T.tab === 'Manual' && changed && E.resign === '') return toast('Choose whether everyone needs to sign again');
      const v = SETUP.edit.v.slice();
      v[A.t] = title;
      v[A.md] = text;
      v[A.g] = E.group;
      if (A.on >= 0) v[A.on] = E.active ? 'TRUE' : 'FALSE';
      if (SETUP.edit.r === 'new' && DOC.fresh) {
        const F = DOC.fresh;
        if (A.intro >= 0) v[A.intro] = F.intro || '';
        if (T.tab === 'Resource pages') {
          v[1] = F.who || 'Everyone';
          v[2] = F.icon || '❏';
          v[3] = F.summary || '';
        }
      } else if (SETUP.edit.r === 'new' && T.tab === 'Resource pages') {
        const f = docGroups(T).of(E.group)[0];
        if (f) [1, 2, 3].forEach((k) => (v[k] = f.v[k]));
      }
      const args = { tab: T.tab, r: SETUP.edit.r, was: SETUP.edit.r === 'new' ? null : SETUP.edit.v, v };
      if (T.tab === 'Manual' && changed && E.resign === '1') args.resign = '1';
      const r = await setupCall('saveRow', args);
      if (r) {
        SETUP.tab = r;
        SETUP.edit = null;
        DOC.ch = E.group;
        DOC.fresh = null;
        toast(r.note || 'Saved');
        window.scrollTo(0, 0);
      }
      return render();
    }
  }
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-doc]');
  if (!b || !SETUP.tab) return;
  e.preventDefault();
  if (SETUP.busy) return;
  const T = SETUP.tab,
    A = docAt(T),
    G = docGroups(T),
    d = b.dataset,
    word = docWord(T);
  const fullOrder = (names, within) => {
    const out = [];
    names.forEach((n) => (within && within[0] === n ? within[1] : G.of(n).map((r) => r.r)).forEach((x) => out.push(x)));
    return out;
  };
  const swap = (L, op) => {
    const i = +d.i,
      j = /up$/.test(op) ? i - 1 : i + 1;
    if (j >= 0 && j < L.length) [L[i], L[j]] = [L[j], L[i]];
    render();
  };
  switch (d.doc) {
    case 'ch':
      DOC.ch = d.g;
      DOC.fresh = null;
      DOC.arrange = null;
      window.scrollTo(0, 0);
      return render();
    case 'chback':
      DOC.ch = null;
      DOC.fresh = null;
      DOC.arrange = null;
      window.scrollTo(0, 0);
      return render();
    case 'newch': {
      const n = (prompt('Name of the new ' + word + ':') || '').trim();
      if (!n) return;
      if (G.names.some((x) => x.toLowerCase() === n.toLowerCase())) return toast('There is already a ' + word + ' called ' + n);
      DOC.ch = n;
      DOC.fresh = { intro: '', who: 'Everyone', icon: '❏', summary: '' };
      DOC.arrange = null;
      SETUP.edit = { r: 'new', v: T.cols.map((c) => (c[1] === 'onoff' ? 'TRUE' : '')) };
      SETUP.edit.v[A.g] = n;
      window.scrollTo(0, 0);
      return render();
    }
    case 'newsec':
      SETUP.edit = { r: 'new', v: T.cols.map((c) => (c[1] === 'onoff' ? 'TRUE' : '')) };
      SETUP.edit.v[A.g] = DOC.ch;
      window.scrollTo(0, 0);
      return render();
    case 'savech': {
      const f = b.closest('form'),
        el = (n) => f.elements.namedItem(n),
        to = el('name').value.trim();
      if (!to) return toast('Give the ' + word + ' a name');
      const args = { tab: T.tab, from: DOC.ch, to };
      if (el('intro')) args.intro = el('intro').value;
      if (el('who')) args.set = { 'Who sees it': el('who').value, Icon: el('icon').value.trim() || '❏', Summary: el('summary').value };
      const r = await setupCall('group', args);
      if (r) {
        SETUP.tab = r;
        DOC.ch = to;
        toast('Saved');
      }
      return render();
    }
    case 'charrange':
      DOC.chArrange = G.names.slice();
      return render();
    case 'chup':
    case 'chdown':
      return swap(DOC.chArrange, d.doc);
    case 'chcancel':
      DOC.chArrange = null;
      return render();
    case 'chsave': {
      const r = await setupCall('reorder', { tab: T.tab, rows: fullOrder(DOC.chArrange) });
      if (r) {
        SETUP.tab = r;
        DOC.chArrange = null;
        toast('Order saved');
      }
      return render();
    }
    case 'sarrange':
      DOC.arrange = G.of(DOC.ch).map((r) => r.r);
      return render();
    case 'sup':
    case 'sdown':
      return swap(DOC.arrange, d.doc);
    case 'scancel':
      DOC.arrange = null;
      return render();
    case 'ssave': {
      const r = await setupCall('reorder', { tab: T.tab, rows: fullOrder(G.names, [DOC.ch, DOC.arrange]) });
      if (r) {
        SETUP.tab = r;
        DOC.arrange = null;
        toast('Order saved');
      }
      return render();
    }
  }
});

/** The footer line on More and Settings: the app's name and server version, and "The Shop by Comorant Services" unless white-label. */
const poweredLine = () =>
  `<p class="sub" style="text-align:center">${esc(brand().product)} · server ${esc((data && data.version) || '')}${brand().poweredBy ? `<br>${esc(PRODUCT.name)} by ${esc(PRODUCT.by)}` : ''}</p>`;
/** Master Admin: turn parts of the app on or off for this shop. */
function viewMaster() {
  if (!data.master) return viewMoreList();
  const L = data.featureList || [],
    groups = [...new Set(L.map((f) => f.group))];
  const note = {
    'Manager tab': ro() ? '' : 'What shows in the Manager tab. Payroll and Sales vs labor are under Time &amp; pay.',
    'Financial tab': ro() ? '' : on('financial') ? 'Which blocks show on Manager › Financial. Turn off what this shop doesn’t use.' : 'Financial is off (Manager tab above), so none of these show until it’s back on.',
  };
  return `${back()}<h1>Master admin</h1><p class="sub" style="margin:-4px 4px 10px">Turn parts of the app on or off for ${esc(data.name || 'this shop')}. Changes reach everyone within a minute. Sign-in, Today, Team and Settings are always on.</p>
    ${L.some((f) => f.group === 'Financial tab') ? '' : '<div class="hint">Update the server to 5.43 for the Manager tab and Financial tab switches.</div>'}
    ${groups.map((g) => {
      const ks = L.filter((f) => f.group === g).map((f) => f.key),
        n = ks.filter((k) => on(k)).length,
        st = n === ks.length ? 'true' : n ? 'mixed' : 'false';
      if (phm())
        return pgFold('feat-' + g, esc(g), `${note[g] ? `<div class="row"><div class="txt sub">${note[g]}</div></div>` : ''}${L.filter((f) => f.group === g).map((f) => `<div class="row"><div class="txt"><b>${esc(f.name)}</b><div class="sub">${esc(f.desc)}</div></div><button class="tgl" data-feat="${esc(f.key)}" aria-pressed="${on(f.key)}" aria-label="${esc(f.name)}"><i></i></button></div>`).join('')}`, `<span class="sub">${n === ks.length ? 'All on' : n ? n + ' of ' + ks.length : 'Off'}</span><button class="tgl" data-featgrp="${esc(g)}" aria-pressed="${st}" aria-label="Whole ${esc(g)} section"><i></i></button>`);
      return `<h2 class="mgrp"><span>${esc(g)}</span><span class="mgrpsw"><span class="sub">${n === ks.length ? 'All on' : n ? n + ' of ' + ks.length + ' on' : 'All off'}</span><button class="tgl" data-featgrp="${esc(g)}" aria-pressed="${st}" aria-label="Whole ${esc(g)} section"><i></i></button></span></h2>${note[g] ? `<p class="sub" style="margin:-4px 4px 8px">${note[g]}</p>` : ''}<div class="card${g === 'Financial tab' && !on('financial') ? ' dim' : ''}">${L.filter((f) => f.group === g).map((f) => `<div class="row"><div class="txt"><b>${esc(f.name)}</b><div class="sub">${esc(f.desc)}</div></div><button class="tgl" data-feat="${esc(f.key)}" aria-pressed="${on(f.key)}" aria-label="${esc(f.name)}"><i></i></button></div>`).join('')}</div>`;
    }).join('')}`;
}
document.addEventListener('input', (e) => {
  if (e.target.matches && e.target.matches('[data-bill], [data-coins], [data-expected]')) drawerMath();
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-dialnew], [data-dialsave], [data-drawersave], [data-feat], [data-featgrp]');
  if (!b || !data) return;
  const d = b.dataset;
  if (d.dialnew !== undefined) {
    tab = 'more';
    moreView = 'dialin';
    window.scrollTo(0, 0);
    return render();
  }
  if (d.dialsave !== undefined) {
    const f = $('form[data-form="dialin"]'),
      v = (n) => f.elements.namedItem(n).value;
    if (!dialCan()) return toast('Update the server to Code.gs 5.09 to log dial-ins from the iPad');
    if (!v('grind').trim()) return toast('Add the grind setting');
    const as = shop() ? v('as') : '';
    if (shop() && !as) return toast("Pick who's dialing in");
    if (as) setWho(as);
    // show it now: the dial-in and the check-offs save together in the background
    act('dialIn', Object.assign({ coffee: v('coffee'), grind: v('grind'), dose: v('dose'), yield: v('yield'), time: v('time'), note: v('note') }, as ? { as } : {}));
    {
      (data.checklists || []).forEach((c) =>
        (c.items || []).forEach((i) => {
          if (!i.by && isDialTask(i.task)) {
            busy['c|' + c.list + '|' + i.task] = true;
            act('check', Object.assign({ list: c.list, task: i.task, done: '1' }, as ? { as } : {}));
          }
        })
      );
      toast('Dial-in saved' + (DIAL.list ? ' · checked off' : ''));
      DIAL.ovr = null;
      DIAL.ovrErr = '';
      TOOL.dial = { esp: TOOL.dial.esp, taste: '', time: '', out: '', dose: '' };
      if (DIAL.list) {
        listTab = DIAL.list;
        tab = 'lists';
        save('pt-tab', tab);
        window.scrollTo(0, 0);
      }
      DIAL.list = '';
      if (shop() && tab === 'more') {
        tab = 'bar'; // back to the Bar Menu with the new numbers on top
        moreView = '';
        save('pt-tab', tab);
        window.scrollTo(0, 0);
      }
    }
    render();
  }
  if (d.drawersave !== undefined) {
    const { t, exp } = drawerMath();
    if (!t) return toast('Enter the bill counts');
    const bills = {};
    document.querySelectorAll('[data-bill]').forEach((i) => (bills[i.dataset.bill] = Number(i.value) || 0));
    if (!confirm('Save a count of $' + t.toFixed(2) + '?')) return;
    DRAW.busy = true;
    render();
    const r = await act('drawerCount', { bills, coins: ($('[data-coins]') || {}).value, expected: exp, note: ($('[data-drnote]') || {}).value });
    DRAW.busy = false;
    if (r) toast('Count saved');
    render();
  }
  if (d.featgrp) {
    // a whole section: all on → all off; otherwise (some or none on) → all on
    const g = d.featgrp,
      ks = (data.featureList || []).filter((f) => f.group === g).map((f) => f.key),
      now = !ks.every((k) => on(k));
    if (!ks.length || !confirm((now ? 'Turn on everything in ' : 'Turn off everything in ') + g + ' for everyone at this shop?')) return;
    const ch = {};
    ks.forEach((k) => {
      ch[k] = now;
      data.features[k] = now;
    });
    render();
    const r = await act('setFeatures', { features: ch });
    if (r) toast(g + (now ? ': all on' : ': all off'));
    return;
  }
  if (d.feat) {
    const now = !on(d.feat);
    if (!confirm((now ? 'Turn on ' : 'Turn off ') + b.getAttribute('aria-label') + ' for everyone at this shop?')) return;
    data.features[d.feat] = now;
    render();
    const r = await act('setFeatures', { features: { [d.feat]: now } });
    if (r) toast(b.getAttribute('aria-label') + (now ? ' is on' : ' is off'));
  }
});

/* ===== Drop 3: swipe a list row right to check it off ===== */
let lsw = null;
document.addEventListener(
  'touchstart',
  (e) => {
    const row = e.target.closest && e.target.closest('.row');
    const chk = row && row.querySelector('button.chk[data-check], button.chk[data-prepdone]');
    lsw = chk && !e.target.closest('textarea, input, select') ? { row, chk, x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0 } : null;
  },
  { passive: true }
);
document.addEventListener(
  'touchmove',
  (e) => {
    if (!lsw) return;
    const dx = e.touches[0].clientX - lsw.x,
      dy = e.touches[0].clientY - lsw.y;
    if (Math.abs(dy) > Math.abs(dx)) {
      lsw.row.style.transform = '';
      lsw = null;
      return;
    }
    lsw.dx = Math.max(0, Math.min(dx, 120));
    lsw.row.style.transform = 'translateX(' + lsw.dx + 'px)';
    lsw.row.classList.toggle('swipe-go', lsw.dx > 70);
  },
  { passive: true }
);
document.addEventListener(
  'touchend',
  () => {
    if (!lsw) return;
    const { row, chk, dx } = lsw;
    lsw = null;
    row.style.transform = '';
    row.classList.remove('swipe-go');
    if (dx > 70) {
      if (navigator.vibrate) navigator.vibrate(12);
      chk.click();
    }
  },
  { passive: true }
);
/* ===== Drop 2: bar mode, open shifts, clock in to your checklist ===== */
document.documentElement.classList.toggle('barmode', barMode);
/** The checklist that goes with today's shift: Opening for early starts, Closing for late finishes, Mid otherwise. */
/** The shift this person is working now: the one their clock-in matched, else today's shift nearest the time. */
function myShiftNow() {
  const mine = (data.shifts || []).filter((x) => x.name === data.me.name && x.date === T() && x.status !== 'removed' && x.status !== 'draft');
  if (!mine.length) return null;
  const o = data.open,
    hit = o && o.shift && mine.find((x) => x.id === o.shift);
  if (hit) return hit;
  const at = shopMins(),
    gap = (x) => (at >= mins(x.start) && at <= mins(x.end) ? 0 : Math.min(Math.abs(at - mins(x.start)), Math.abs(at - mins(x.end))));
  return mine.slice().sort((a, b) => gap(a) - gap(b))[0];
}
/** The checklist(s) this person's shift is held to – only those. The server works it out from the shift presets (Open → Opening, Mid → Mid, Close → Closing). */
function shiftLists() {
  const s = myShiftNow(),
    names = (data.checklists || []).map((c) => c.list);
  if (!s) return [];
  if (Array.isArray(s.lists)) return s.lists.filter((l) => names.indexOf(l) >= 0);
  // an older server: the old rule by the clock
  const pick = (re) => names.find((n) => re.test(n));
  const one = mins(s.start) <= 8 * 60 ? pick(/^open/i) : mins(s.end) >= 17 * 60 ? pick(/^clos/i) : pick(/^mid/i);
  return one ? [one] : [];
}
const shiftList = () => shiftLists()[0] || '';
document.addEventListener('change', (e) => {
  const f = e.target.closest && e.target.closest('form[data-form="request"]');
  if (f && e.target.name === 'type') {
    const w = f.querySelector('[data-reqshift]'),
      ww = f.querySelector('[data-reqwith]'),
      dt = f.querySelector('[data-reqdate]'),
      t = e.target.value,
      shiftKind = t === 'Cover' || t === 'Swap';
    if (w) w.hidden = !shiftKind;
    if (ww) ww.hidden = t !== 'Swap';
    if (dt) dt.hidden = shiftKind && !!w && !!f.elements.namedItem('shift').value;
    const thru = f.querySelector('[data-reqthru]');
    if (thru) thru.hidden = e.target.value !== 'Time off';
  }
  if (f && e.target.name === 'shift') {
    const o = e.target.selectedOptions[0];
    if (o && o.dataset.date) f.elements.namedItem('date').value = o.dataset.date;
    const dt = f.querySelector('[data-reqdate]');
    if (dt) dt.hidden = !!e.target.value;
  }
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-takeshift], [data-barmode], [data-recfav]');
  if (!b) return;
  const d = b.dataset;
  if (d.barmode !== undefined) {
    barMode = !barMode;
    save('pt-barmode', barMode ? '1' : '0');
    document.documentElement.classList.toggle('barmode', barMode);
    toast(barMode ? 'Bar mode on: bigger type, and the screen stays on in Recipes' : 'Bar mode off');
    return render();
  }
  if (d.recfav) {
    const f = recFavs(),
      i = f.indexOf(d.recfav);
    if (i >= 0) f.splice(i, 1);
    else f.unshift(d.recfav);
    save('pt-recfav', JSON.stringify(f.slice(0, 24)));
    return render();
  }
  if (d.takeshift) {
    const q = (data.requests || []).find((x) => x.id === d.takeshift);
    if (!d.undo && !confirm('Offer to take ' + (q ? first(q.from) + "'s shift on " + shortDay(q.date) : 'this shift') + '? A manager approves it.')) return;
    if (q) q.takenBy = d.undo ? '' : data.me.name;
    render();
    const r = await act('takeShift', { id: d.takeshift, undo: d.undo ? '1' : '' });
    if (r) toast(d.undo ? 'Withdrawn' : "Sent · we'll let you know when it's approved");
  }
});
/* swipe left or right on a recipe to move through its category */
let swX = null,
  swY = null;
document.addEventListener(
  'touchstart',
  (e) => {
    if (!e.target.closest || !e.target.closest('.rc')) return (swX = null);
    swX = e.touches[0].clientX;
    swY = e.touches[0].clientY;
  },
  { passive: true }
);
document.addEventListener(
  'touchend',
  (e) => {
    if (swX == null) return;
    const dx = e.changedTouches[0].clientX - swX,
      dy = e.changedTouches[0].clientY - swY;
    swX = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    const btn = document.querySelector(`[data-swipe="${dx < 0 ? 'next' : 'prev'}"]`);
    if (btn) openRecipe(btn.dataset.recipe);
  },
  { passive: true }
);

/* ===== Drop 1: Today inbox, search everywhere, shift handoff ===== */
/** Where this person is: 'new' (trainee, Level I, or manual not signed), 'staff', or 'lead'. Decides the bottom bar. */
function stage() {
  if (!data || !data.me) return 'staff';
  if (lead()) return 'lead';
  const L = data.levels && data.levels[data.me.name],
    c = L ? L.code : 'T';
  return /^(T|L1)$/.test(c) || (data.trBadge && data.trBadge.manual) ? 'new' : 'staff';
}
const SRCH = { open: false, q: '' };
const HO = { open: false, low: '', prepped: '', issues: '', note: '', nothing: false, busy: false };
/** Anything typed into the handoff? Then "Nothing to hand off" can't be ticked. */
const hoFilled = () => ['low', 'prepped', 'issues', 'note'].some((k) => String(HO[k] || '').trim());
/** Everything someone might look for, from what the app already has on this phone. */
let findIdx = null,
  findT = 0;
const findTxt = new WeakMap(); // manual and resource sections as plain text: worked out once, not on every letter
const findStrip = (b) => {
  let t = findTxt.get(b);
  if (t === undefined) findTxt.set(b, (t = b.filter((x) => typeof x === 'string').map(trStrip).join(' ')));
  return t;
};
function searchIndex() {
  const idx = [];
  if (on('recipes')) (data.recipes || []).forEach((r) => idx.push({ w: r.type === 'Prep' ? 'Prep recipe' : 'Drink', t: r.name, x: [r.cat, r.size, (r.ing || []).join(' '), (r.steps || []).join(' '), r.notes].join(' '), a: `data-recipe="${esc(r.id)}"` }));
  (data.checklists || []).forEach((c) => (c.items || []).forEach((it) => idx.push({ w: 'Checklist · ' + c.list, t: it.task, x: [it.section, it.notes].join(' '), a: `data-golist="${esc(c.list)}"` })));
  if (on('chat')) (data.people || []).filter((p) => p.id !== data.meId).forEach((p) => idx.push({ w: 'Message', t: p.name, x: p.role, a: `data-dm="${esc(p.id)}" data-dmname="${esc(p.name)}"` }));
  (data.announcements || []).forEach((a) => idx.push({ w: 'Announcement', t: a.title, x: a.message, a: 'data-more="news"' }));
  if (on('handoff')) (data.handoffs || []).forEach((h) => idx.push({ w: 'Handoff · ' + timeOf(h.at), t: 'From ' + first(h.name), x: [h.low, h.prepped, h.issues, h.note].join(' '), a: hoCan() ? 'data-more="handoffs"' : 'data-tab="today"' }));
  (data.links || []).forEach((l) => idx.push({ w: 'Document', t: l.name, x: l.tier || '', a: `data-tr="doclink" data-id="${esc(l.id)}"` }));
  [['Requests', 'requests', 'request time off swap cover open shift pick up', 'requests'], ['Availability', 'avail', 'availability days', 'availability'], [mgr() ? 'Time sheets' : 'My time', 'time', 'hours pay timecard punches', 'timeclock'], ['Dial-in log', 'dialin', 'espresso grind dose yield dial in', 'dialin'], ['Handoffs', 'handoffs', 'shift handoff ran out low prepped equipment issues next shift', 'handoff'], ['Drawer count', 'drawer', 'drawer count cash deposit close', 'drawer'], ['Tools', 'tools', 'calculator coffee strength brew ratio tds extraction refractometer batch cold brew flavor wheel tasting notes cupping score cupping records pdf drawer deposit bills unit converter grams ounces dial in sour bitter', 'tools'], ['Reminders', 'reminders', 'notifications email shift reminders', ''], ...(payCan() ? [['Payroll', 'pay', 'payroll pay tips tip pool tip out wages timesheet top-up reimbursements', 'payroll']] : [])].filter((x) => (!x[3] || on(x[3])) && !(staffOnly() && /^handoffs$/.test(x[1]))).forEach(([t, k, x]) => idx.push({ w: 'App', t, x, a: `data-more="${k}"` }));
  if (on('schedule') && !shop()) {
    idx.push({ w: 'Go to', t: 'My shifts', x: 'schedule when do I work next shift', a: 'data-schedgo="mine"' }, { w: 'Go to', t: 'My shifts on a calendar', x: 'schedule month calendar', a: 'data-schedgo="cal"' });
    if (can('schedView')) idx.push({ w: 'Go to', t: can('schedEdit') ? 'Build and publish the schedule' : 'Everyone’s schedule', x: 'schedule week shifts team copy publish', a: 'data-schedgo="build"' });
  }
  if (TRN.res) {
    TRN.res.resources.forEach((r) => (r.sections || []).forEach((s, i) => idx.push({ w: r.title, t: s.title, x: findStrip(s.b), a: `data-tr="doc" data-id="${esc(r.id)}" data-i="${i}"` })));
    TRN.res.manual.forEach((c, ci) => c.sections.forEach((s, si) => idx.push({ w: 'Employee Manual', t: s.title, x: findStrip(s.b), a: `data-trsub="manual" data-man="${ci}|${si}"` })));
  }
  idx.forEach((e) => {
    e.lt = String(e.t).toLowerCase();
    e.lo = e.lt + ' ' + String(e.x).toLowerCase();
  });
  return idx;
}
function runFind() {
  clearTimeout(findT);
  const box = $('#gshits');
  if (!box) return;
  const words = SRCH.q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return (box.innerHTML = '<p class="sub" style="margin:10px 4px">Recipes, checklist steps, people, announcements, documents, the manual and resources.</p>');
  const hits = (findIdx || (findIdx = searchIndex()))
    .filter((e) => words.every((w) => e.lo.indexOf(w) >= 0))
    .map((e) => ({ e, s: words.filter((w) => e.lt.indexOf(w) >= 0).length }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 50);
  const snip = (t) => {
    const lo = String(t).toLowerCase();
    let at = -1;
    words.some((w) => (at = lo.indexOf(w)) >= 0);
    const s = Math.max(0, at - 40);
    let o = esc((s ? '…' : '') + String(t).slice(s, s + 140) + (s + 140 < String(t).length ? '…' : ''));
    words.forEach((w) => w.length > 1 && (o = o.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>')));
    return o;
  };
  box.innerHTML = hits.length
    ? `<div class="card">${hits.map(({ e }) => `<button class="row rb trhit" ${e.a} data-gsclose><div class="txt"><div class="trw">${esc(e.w)}</div><b>${snip(e.t)}</b>${e.x ? `<div class="sub">${snip(e.x)}</div>` : ''}</div><span>›</span></button>`).join('')}</div>`
    : '<p class="sub" style="margin:10px 4px">Nothing matches. Try fewer or different words.</p>';
}
function viewSearch() {
  if (!TRN.res) trLoadRes();
  findIdx = null; // fresh data each time the page is drawn, then reused while typing
  setTimeout(() => {
    const i = $('#gsq');
    if (i && i.value !== SRCH.q) i.value = SRCH.q;
    if (i && document.activeElement !== i) i.focus();
    runFind();
  }, 0);
  return `<div class="btns" style="margin-bottom:8px"><button class="btn sm" data-gsclose>‹ Back</button></div><h1>Search</h1>
    <input class="search" id="gsq" type="search" placeholder="Search everything" autocomplete="off" aria-label="Search everything"><div id="gshits"></div>`;
}
/** The handoff the person leaves when they clock out. */
function viewHandoff() {
  const f = (id, label, ph, rows) => `<label class="f">${label}<textarea id="${id}" rows="${rows || 2}" placeholder="${ph}">${esc(HO[id.slice(2)] || '')}</textarea></label>`;
  return `<div class="sheet hopop" role="dialog" aria-modal="true" aria-label="Shift handoff"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">Shift handoff</h1><button class="btn sm" data-hocancel>Cancel</button></div>
    <p class="sub" style="margin:4px 4px 10px">${CK.note && !data.handoffRequired ? 'You left checklist tasks unfinished, so leave a handoff before you clock out.' : 'A handoff is required before you clock out.'} The next shift sees it on Today.</p>
    ${CK.note ? `<div class="card"><div class="row"><div class="txt"><div class="sub">Goes in with your handoff</div><div>${esc(CK.note).replace(/\n/g, '<br>')}</div></div></div></div>` : ''}
    <div class="card"><form class="stack" onsubmit="return false">
      ${f('holow', 'Ran out or running low', 'e.g. oat milk, 12oz lids, almond croissants')}
      ${f('hoprepped', 'Prepped', 'e.g. chai concentrate, 2 iced teas, matcha')}
      ${f('hoissues', 'Equipment or issues', 'e.g. group 3 dripping, dish machine slow to drain')}
      ${f('honote', 'Anything else the next shift should know', '', 3)}
      </form></div>${breaksForm()}<div class="card"><form class="stack" onsubmit="return false">
      <label class="trcheck"><input type="checkbox" id="honothing" ${HO.nothing && !hoFilled() ? 'checked' : ''} ${hoFilled() ? 'disabled' : ''}> Nothing to hand off</label>
      <p class="sub" id="honothint" style="margin:-6px 4px 0;${hoFilled() ? '' : 'display:none'}">You've written something above, so this isn't needed.</p>
      <button class="btn go" data-hosubmit ${HO.busy ? 'disabled' : ''}>${HO.busy ? 'Clocking out…' : 'Save handoff and clock out'}</button></form></div></div></div>`;
}
/* ----- shift handoffs: one item (open when unread, one line once read), the Today card and the Handoffs screen ----- */
const HOH = { mode: 'day', date: '', key: '', list: null, at: 0, from: '', to: '', busy: '', err: '', open: {} };
const hoCan = () => on('handoff') && Number(data && data.version) >= 5.1 && !shop() && !staffOnly(); // Staff see their shift's handoff on Today only
const dialPage = () => on('dialin'); // everyone logs dial-ins; Staff see today's, Leads and Managers the whole log
function hoItem(h) {
  const part = (l, v) => (v ? `<div class="row"><div class="txt"><div class="sub">${l}</div><div>${esc(v).replace(/\n/g, '<br>')}</div></div></div>` : '');
  const who = h.mine ? 'You' : esc(first(h.name)),
    when = timeOf(h.at),
    forTxt = h.for !== undefined ? (h.for ? 'for ' + esc(h.for) : 'nobody scheduled next') : '',
    gist = [h.low && 'Low: ' + h.low, h.issues && 'Issues: ' + h.issues, h.prepped && 'Prepped: ' + h.prepped, h.note].filter(Boolean)[0] || '';
  const full = !h.read || HOH.open[h.id];
  if (!full)
    return `<div class="card hoitem">${rowBtn(
      `data-hotoggle="${esc(h.id)}"`,
      `<div class="txt"><b>${h.mine ? 'You' : 'From ' + who}</b> <span class="sub">· ${when}</span><div class="sub hogist">${esc(gist.replace(/\s*\n+\s*/g, ' '))}</div></div><span class="sub">›</span>`
    )}</div>`;
  const readBy = h.readers && h.readers.length ? `<div class="row"><div class="txt sub">Read by ${h.readers.map((n) => esc(first(n))).join(', ')}</div></div>` : '';
  return `<div class="card hoitem"><div class="row"><img class="trmark" src="${esc(brand().mark)}" alt=""><div class="txt"><b>${h.mine ? 'Your handoff' : 'From ' + who}</b><div class="sub">${when}${forTxt ? ' · ' + forTxt : ''}</div></div>${h.read ? `<button class="btn sm" data-hotoggle="${esc(h.id)}">Hide</button>` : `<button class="btn sm go" data-horead="${esc(h.id)}">Got it</button>`}</div>
      ${part('Ran out or running low', h.low)}${part('Prepped', h.prepped)}${part('Equipment or issues', h.issues)}${part('Note', h.note)}${readBy}</div>`;
}
/** Today: handoffs from the last day – unread ones open, read ones folded to one line. */
function handoffCard() {
  const hs = data.handoffs || [];
  if (!hs.length) return '';
  const unread = hs.filter((h) => !h.read).length;
  return `<h2>Shift handoff${unread ? ` <span class="pill warn">${unread} new</span>` : ''}</h2>${hs.map(hoItem).join('')}${hoCan() ? `<p class="sub" style="margin:-2px 4px 12px"><button class="linkbtn" data-more="handoffs">All handoffs ›</button></p>` : ''}`;
}
/** Fetch the handoffs for a stretch of days (managers) or the last few days (everyone else). */
function hoLoad(from, to) {
  const key = data.me.id + data.me.role + from + to,
    have = HOH.key === key && HOH.list;
  if (have && Date.now() - HOH.at < 6e4) return true;
  if (HOH.busy === key) return !!have;
  HOH.busy = key; // older than a minute: refresh quietly while the last copy stays on screen
  HOH.err = '';
  post({ fn: 'api', token: TOKEN, p: { hoHist: { from, to } } })
    .then((r) => {
      if (HOH.busy !== key) return;
      HOH.busy = '';
      const h = r && r.hoHist;
      if (!h) return;
      Object.assign(HOH, { key, list: h.list || [], from: h.from, to: h.to, at: Date.now() });
      if ((tab === 'more' || tab === 'mgr') && moreView === 'handoffs') render();
    })
    .catch((e) => {
      if (HOH.busy !== key) return;
      HOH.busy = '';
      HOH.err = String(e.message || e) === 'timeout' ? 'Handoffs took too long to load – try again' : String(e.message || e);
      if ((tab === 'more' || tab === 'mgr') && moreView === 'handoffs') render();
    });
  return !!have;
}
function viewHandoffs() {
  const today = T(),
    M = mgr();
  if (!HOH.date) HOH.date = today;
  const [from, to] = M ? rangeOf(HOH.mode, HOH.date) : [plus(today, -2), today];
  const ready = hoLoad(from, to);
  let nav = '';
  if (M) {
    const lo = plus(today, -399),
      title =
        HOH.mode === 'day'
          ? dayName(from)
          : from === monday(today)
            ? 'This week'
            : from === monday(plus(today, -7))
              ? 'Last week'
              : 'Week of ' + shortDay(from),
      sub = HOH.mode === 'day' ? (dayName(from) === shortDay(from) ? '' : shortDay(from)) : shortDay(from) + ' – ' + shortDay(to),
      away = !(today >= from && today <= to);
    nav = `<div class="seg">${[
      ['day', 'Day'],
      ['week', 'Week'],
    ]
      .map(([k, n]) => `<button data-homode="${k}" aria-pressed="${HOH.mode === k}">${n}</button>`)
      .join('')}</div>
    <div class="weeknav"><button class="btn sm" data-hostep="-1" ${from <= lo ? 'disabled' : ''} aria-label="Earlier">‹</button><div><b>${title}</b><div class="sub">${sub}${away ? `${sub ? ' · ' : ''}<button class="linkbtn" data-hojump>Back to today</button>` : ''}</div></div><button class="btn sm" data-hostep="1" ${to >= today ? 'disabled' : ''} aria-label="Later">›</button></div>`;
  }
  const intro = M ? '' : `<p class="sub" style="margin:-4px 4px 10px">Handoffs left for your shifts, and your own, from the last 3 days.</p>`;
  let body;
  if (!ready) body = HOH.err ? `<div class="card"><div class="empty">${esc(HOH.err)}</div></div>` : '<div class="hint">Loading handoffs…</div>';
  else if (!HOH.list.length) body = `<div class="card"><div class="empty">No handoffs ${M ? (HOH.mode === 'day' ? 'this day' : 'this week') : 'in the last 3 days'}.</div></div>`;
  else {
    const days = [];
    HOH.list.forEach((h) => {
      const d = days.find((x) => x.date === h.date);
      d ? d.items.push(h) : days.push({ date: h.date, items: [h] });
    });
    const unread = HOH.list.filter((h) => !h.read).length;
    body =
      (unread ? `<p class="sub" style="margin:0 4px 8px"><span class="pill warn">${unread} new</span> Tap “Got it” once you've read one – it folds up but stays here.</p>` : '') +
      days.map((d) => `${days.length > 1 || !M || HOH.mode !== 'day' ? `<h2>${dayName(d.date)}</h2>` : ''}${d.items.map(hoItem).join('')}`).join('');
  }
  return `${back()}<h1>Handoffs</h1>${intro}${nav}${body}`;
}
/** New hires: one guided path through their first week. Disappears once every step is done. */
function firstWeekCard() {
  if (stage() !== 'new' || lead()) return '';
  const d = data,
    b = d.trBadge || {},
    L = d.levels && d.levels[d.me.name],
    code = L ? L.code : 'T',
    M = d.myTraining || {},
    t = M.me,
    items = M.items || [],
    got = t ? items.filter((it) => t.done[it.skill]).length : 0;
  const home = window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone);
  const steps = [
    ['Sign the Employee Manual', 'Training › Manual', !b.manual, 'data-tab="tests" data-trsub="manual"', 'manual'],
    ['Add the app to your Home Screen', 'So it opens like any app', !!home, 'data-more="push"'],
    ['Turn on notifications', 'Shift reminders, schedule changes, messages', typeof pushOn_ === 'function' && pushOn_(), 'data-more="push"'],
    ['Upload your food handler certificate', b.food ? (/overdue/.test(b.food) ? 'Overdue' : 'Due ' + esc(b.food.replace(/^due /, ''))) : 'Due by the end of week 2', !!b.foodOn, 'data-tab="tests" data-trsub="forms"', 'foodhandler'],
    ['Level I study guide and test', 'Within your first 4 shifts', code !== 'T', 'data-tab="tests" data-trsub="study"', 'tests'],
    ['Level I skill checklist', t ? got + ' of ' + items.length + ' skills checked off by your trainer' : 'Your trainer starts it with you', !!t && items.length > 0 && got === items.length, 'data-tab="tests" data-trsub="skills"', 'training'],
  ].filter((x) => !x[4] || on(x[4]));
  const done = steps.filter((x) => x[2]).length;
  if (done === steps.length) return '';
  return `<h2>Your first week</h2><div class="card"><div class="row"><div class="txt"><b>${done} of ${steps.length} done</b><div class="progress" style="margin-top:8px"><i style="width:${Math.round((done / steps.length) * 100)}%"></i></div></div></div>
    ${steps.map(([title, sub, ok, attrs]) => (ok ? `<div class="row fw-done"><span class="fwchk" aria-hidden="true">✓</span><div class="txt"><b>${title}</b></div></div>` : rowBtn(attrs, `<span class="fwchk todo" aria-hidden="true"></span><div class="txt"><b>${title}</b><div class="sub">${sub}</div></div><span>›</span>`))).join('')}</div>`;
}
/** One list of what needs this person, most urgent first. */
/** skipReq: the manager's phone Today already lists requests under Needs you. */
function forYouCard(skipReq) {
  const fw = stage() === 'new' && !lead();
  const d = data,
    b = d.trBadge || {},
    items = [];
  const L = d.levels && d.levels[d.me.name],
    code = L ? L.code : '';
  const add = (attrs, title, sub, tone) => items.push(rowBtn(attrs, `<span class="fydot ${tone || ''}" aria-hidden="true"></span><div class="txt"><b>${title}</b>${sub ? `<div class="sub">${sub}</div>` : ''}</div><span>›</span>`));
  if (b.sign) add('data-tab="tests" data-trsub="forms"', 'A document to sign', 'Training › Forms', 'warn');
  if (mgr() && lvCan() && (b.promo || []).length) {
    const P = b.promo;
    P.slice(0, 2).forEach((t) => add('data-more="path"', esc(t.text), esc(t.sub), t.kind === 'setup' ? '' : 'warn'));
    if (P.length > 2) add('data-more="path"', P.length - 2 + ' more promotion step' + (P.length > 3 ? 's' : ''), 'Levels › Coming up', '');
  }
  if (evCan()) {
    const ev = b.evals || {};
    if (ev.todo) add('data-more="evals"', ev.todo + ' evaluation' + (ev.todo > 1 ? 's' : '') + ' to do', evMonth(ev.month) + (ev.late ? ' · late, was due ' : ' · due ') + evDay(ev.due), ev.late ? 'warn' : '');
    if (ev.review) add('data-more="evals"', ev.review + ' evaluation' + (ev.review > 1 ? 's' : '') + ' ready to share', 'Review the averages, then share', '');
    if (ev.fresh) add('data-more="evals"', 'Your ' + evMonth(ev.fresh) + ' evaluation is ready', 'Your score and what to work on next', '');
  }
  (b.pages || []).forEach((t) => add(`data-tr="doc" data-id="${esc(pgIdOf(t))}"`, 'Read and sign the ' + esc(t), 'Training › ' + (lead() ? 'Lead' : 'Resources'), 'warn'));
  if (b.cosign) add('data-tab="tests" data-trsub="dash"', b.cosign + ' signed document' + (b.cosign > 1 ? 's' : '') + ' waiting on your signature', 'Training › Progress', 'warn');
  if (b.manual && !fw) add('data-tab="tests" data-trsub="manual"', 'Read and sign the Employee Manual', 'It unlocks the tests', 'warn');
  if (b.food && !fw) add('data-tab="tests" data-trsub="forms"', /overdue/.test(b.food) ? 'Food handler certificate is overdue' : 'Upload your food handler certificate', /overdue/.test(b.food) ? 'Upload it in Training › Forms' : 'Due ' + esc(b.food.replace(/^due /, '')), /overdue/.test(b.food) ? 'warn' : '');
  if (b.recipes) add('data-tab="tests" data-trsub="skills"', b.recipes + ' recipe change' + (b.recipes > 1 ? 's' : '') + ' to read', 'Before your next shift', '');
  const mustAck = (d.announcements || []).filter((a) => !a.read && a.mustAck);
  if (mustAck.length) add('data-more="news"', mustAck.length + ' announcement' + (mustAck.length > 1 ? 's' : '') + ' to acknowledge', esc(mustAck[0].title), 'warn');
  if (!mgr()) {
    // Staff and Leads: new announcements and messages sit here instead of in their own cards on Today
    const news = (d.announcements || []).filter((a) => !a.read && !a.mustAck);
    if (news.length) add('data-more="news"', news.length + ' new announcement' + (news.length > 1 ? 's' : ''), esc(news[0].title), '');
    const chatN = (d.channels || []).reduce((n, c) => n + (Number(c.unread) || 0), 0);
    if (chatN && on('chat')) add('data-tab="chat"', chatN + ' unread message' + (chatN > 1 ? 's' : ''), '', '');
  }
  if (!lead() && !(underL2() && trainGo().length)) {
    if (code === 'T' && !fw) add('data-tab="tests" data-trsub="study"', 'Next: the Level I study guide and test', 'Within your first 4 shifts', '');
    else if (code === 'L1') add('data-tab="tests" data-trsub="study"', 'Next: Level II and Coffee Knowledge', 'Study guides first, then the tests', '');
    else if (code === 'L2P') items.push(`<div class="row"><span class="fydot" aria-hidden="true"></span><div class="txt"><b>Level II passed</b><div class="sub">A Lead or Manager acknowledges your proficiency on shift for the raise</div></div></div>`);
  }
  if (can('train') && TRN.dash) {
    const ack = TRN.dash.team.filter((p) => p.level.code === 'L2P').length;
    if (ack) add('data-tab="tests" data-trsub="dash"', ack + ' waiting on a Level II acknowledgment', 'Training › Progress', '');
  }
  const swaps = (d.requests || []).filter((q) => q.status === 'Pending' && q.from !== d.me.name && (mgr() || (can('swaps') && q.type !== 'Time off') || (q.type !== 'Time off' && String(q.details || '').indexOf(d.me.name) >= 0) || (q.type === 'Swap' && q.takenBy === d.me.name)));
  const minePend = (d.requests || []).filter((q) => q.from === d.me.name && q.status === 'Pending');
  if (!mgr() && minePend.length) add('data-more="requests"', minePend.length === 1 ? 'Your ' + esc(String(minePend[0].type || 'request').toLowerCase()) + ' request is waiting' : minePend.length + ' of your requests are waiting', 'A manager will approve or deny it', '');
  if (swaps.length && !skipReq) add('data-more="requests"', swaps.length + ' request' + (swaps.length > 1 ? 's' : '') + ' waiting on you', mgr() ? 'To approve' : can('swaps') ? 'Swaps and covers to approve' : 'Swaps and covers that name you', '');
  return items.length ? `<h2>For you</h2><div class="card">${items.join('')}</div>` : '';
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'gsq') {
    SRCH.q = e.target.value;
    clearTimeout(findT);
    findT = setTimeout(runFind, 60);
  }
  if (/^ho(low|prepped|issues|note)$/.test(e.target.id || '')) {
    HO[e.target.id.slice(2)] = e.target.value;
    const full = hoFilled(),
      box = $('#honothing'),
      hint = $('#honothint');
    if (full) HO.nothing = false;
    if (box) {
      box.disabled = full;
      if (full) box.checked = false;
    }
    if (hint) hint.style.display = full ? '' : 'none';
  }
});
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-hotoggle], [data-homode], [data-hostep], [data-hojump]');
  if (!b) return;
  const d = b.dataset;
  if (d.hotoggle) {
    HOH.open[d.hotoggle] = !HOH.open[d.hotoggle];
    return render();
  }
  if (d.homode) {
    HOH.mode = d.homode;
    return render();
  }
  if (d.hostep) {
    const n = Number(d.hostep) * (HOH.mode === 'day' ? 1 : 7),
      nx = plus(HOH.mode === 'day' ? HOH.date : monday(HOH.date), n);
    HOH.date = nx > T() ? T() : nx;
    return render();
  }
  if (d.hojump !== undefined) {
    HOH.date = T();
    return render();
  }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'honothing') HO.nothing = e.target.checked && !hoFilled();
});
document.addEventListener(
  'click',
  async (e) => {
    const b = e.target.closest && e.target.closest('[data-gsopen], [data-gsclose], [data-hocancel], [data-hosubmit], [data-horead], [data-clock="out"]');
    if (!b) return;
    const d = b.dataset;
    if (d.clock === 'out' && data && data.handoffRequired && !HO.done && !CK.open && !skipHandoff()) {
      e.stopImmediatePropagation();
      e.preventDefault();
      HO.open = true;
      tab = 'today';
      window.scrollTo(0, 0);
      return render();
    }
    if (d.gsopen !== undefined) {
      SRCH.open = true;
      tab = 'today';
      window.scrollTo(0, 0);
      render();
      const gi = $('#gsq');
      if (gi) gi.focus(); // inside the tap, so iPhones bring the keyboard up right away
      return;
    }
    if (d.gsclose !== undefined && d.tr === 'doclink') return; // the document opens on top; the results stay underneath
    if (d.gsclose !== undefined) {
      SRCH.open = false;
      if (b.id || b.classList.contains('btn')) return render();
      setTimeout(render, 0); // a result: let its own handler run, then close search
      return;
    }
    if (d.hocancel !== undefined) {
      HO.open = false;
      Object.assign(CK, { note: '', pass: false });
      return render();
    }
    if (d.horead) {
      const h = (data.handoffs || []).find((x) => x.id === d.horead);
      if (h) h.read = true;
      const h2 = (HOH.list || []).find((x) => x.id === d.horead);
      if (h2) h2.read = true;
      delete HOH.open[d.horead];
      render();
      act('readHandoff', { id: d.horead });
      return;
    }
    if (d.hosubmit !== undefined) {
      if (!(HO.low || HO.prepped || HO.issues || HO.note || CK.note).trim() && !HO.nothing) return toast('Fill in at least one part, or tick "Nothing to hand off"');
      if (breaksAsk() && breaksOwed().mealDue && !breaksOwed().mealTaken && !BR.meal) return toast('Say what happened with your meal break');
      const note = [CK.note, HO.note].filter((x) => String(x || '').trim()).join('\n\n');
      if (clockTapTooSoon()) return;
      const send = Object.assign({ handoff: { low: HO.low, prepped: HO.prepped, issues: HO.issues, note, nothing: HO.nothing && !hoFilled() && !CK.note } }, breaksPayload()),
        keep = { HO: Object.assign({}, HO), CK: Object.assign({}, CK) };
      // show it now; the Sheet saves the handoff and the clock-out in the background
      Object.assign(BR, { asked: false, missed: 0, meal: '' });
      Object.assign(HO, { open: false, busy: false, low: '', prepped: '', issues: '', note: '', nothing: false });
      Object.assign(CK, { why: '', note: '' });
      localClockOut(false);
      render();
      toast('Handoff saved · clocked out · have a good one');
      const r = await withPos((pos) => act('clockOut', Object.assign(send, pos)));
      // the Sheet said no and still has them clocked in: bring the handoff back so nothing they typed is lost
      if (!r && data && data.open) {
        Object.assign(HO, keep.HO, { open: true, busy: false });
        Object.assign(CK, keep.CK);
        render();
      }
    }
  },
  true
);

/* ===== Training tab =====
   Study & tests: the test portal (study guides and tests), signed in. Everything else lives here and on this app's
   server (Training.gs): the Employee Manual, Resources, Forms and the Lead/Manager dashboards. */
const TRN = { sub: '', home: null, homeAt: 0, man: null, at: 0, checks: {}, res: null, doc: null, q: '', dash: null, filter: '', busy: '' };
async function trCall(call, args) {
  try {
    return await post({ fn: 'hr', token: TOKEN, call, args: args || {} });
  } catch (e) {
    const m = String(e.message || e);
    if (/^signin/.test(m)) signOut(m.replace(/^signin:\s*/, ''));
    throw new Error(m);
  }
}
async function trLoadHome(force) {
  if (!TRN.home && (TRN.home = stashGet('trhome'))) setTimeout(() => tab === 'tests' && render(), 0); // last copy first
  if (TRN.busy === 'home' || (!force && TRN.home && Date.now() - TRN.homeAt < 60000)) return;
  TRN.busy = 'home';
  try {
    TRN.home = await trCall('home');
    TRN.homeAt = Date.now();
    if (TRN.home && TRN.home.ok) stashPut('trhome', TRN.home);
  } catch (e) {
    toast(e.message);
  }
  TRN.busy = '';
  if (tab === 'tests') render();
}
const trEsc = (s) => esc(s == null ? '' : s);
/* Training › Lead (Leads and managers): the lead-only pages that get signed – Training Guide, Policy Booklet, Expectations.
   Other lead-only pages stay in Resources. */
const trLeadPage = (r) => !!r && r.who === 'lead' && !!r.sign;
const trLeadPages = () => ((TRN.res && TRN.res.resources) || []).filter(trLeadPage);
/** Pages this person still has to sign, split between the Lead tab and Resources. Until the pages load, a Lead's count as Lead pages. */
function trToSign() {
  const P = (data.trBadge || {}).pages || [],
    L = !lead() ? [] : TRN.res ? P.filter((t) => trLeadPages().some((r) => r.title === t)) : P;
  return { lead: L.length, res: P.length - L.length };
}
function trLeadView() {
  if (!TRN.res) {
    trLoadRes();
    return '<div class="card"><div class="empty">Loading…</div></div>';
  }
  if (TRN.doc) return trResView();
  const L = trLeadPages();
  return `<h2>Lead library</h2><div class="card">${
    L.map((r) => {
      const S = r.sign,
        pill = !S.on ? '<span class="pill mute">Draft</span>' : pgMustRead(r) ? '<span class="pill warn">To sign</span>' : S.mine ? '<span class="pill ok">Signed</span>' : '';
      return rowBtn(`data-tr="doc" data-id="${trEsc(r.id)}"`, `<div class="txt"><b>${trEsc(r.title)}</b><div class="sub">${trEsc(r.blurb)}</div></div>${pill}<span>›</span>`);
    }).join('') || `<div class="empty">Nothing here yet.${mgr() ? ' Open a lead-only page in Resources and tap “Ask people to sign this page” to move it here.' : ''}</div>`
  }</div>`;
}
function trPillsHtml() {
  const subs = [['skills', 'Checklist', 'training'], ['study', 'Study & tests', 'tests'], ['manual', 'Manual', 'manual'], ['res', 'Resources', 'library'], ['forms', 'Forms', '']]
    .concat(lead() ? [['lead', 'Lead', 'library']] : [])
    .concat(can('train') ? [['dash', 'Progress', 'progress']] : [])
    .filter(([k, , f]) => (k === 'forms' ? on('hr') || on('foodhandler') : on(f)));
  const H = TRN.home || {},
    n = { res: trToSign().res, lead: trToSign().lead, skills: can('train') ? ((data.training || {}).active || []).length : 0, manual: H.manual && !H.manual.acked ? 1 : 0, forms: (H.docs || []).length + (H.food && !H.food.onFile ? 1 : 0) };
  return `<div class="seg trseg">${subs.map(([k, l]) => `<button data-trsub="${k}" aria-pressed="${TRN.sub === k}">${l}${n[k] ? ' ' + n[k] : ''}</button>`).join('')}</div>`;
}
function trDiff(a, b) {
  const A = String(a || '').split('\n'),
    B = String(b || '').split('\n');
  return `<div class="trdiff">${A.filter((l) => B.indexOf(l) < 0).map((l) => `<span class="del">− ${trEsc(l)}</span>`).concat(B.map((l) => (A.indexOf(l) < 0 ? `<span class="add">+ ${trEsc(l)}</span>` : trEsc(l)))).join('\n')}</div>`;
}
function trAlertHtml() {
  const al = (TRN.home && TRN.home.alerts) || [];
  if (!al.length) return '';
  return `<h2>Recipe changes</h2><div class="card tralert"><div class="row"><img class="trmark" src="${esc(brand().mark)}" alt=""><div class="txt"><b>${al.length} recipe change${al.length > 1 ? 's' : ''} since you last checked</b><div class="sub">Read the new builds before your next shift. Tap one to see what changed.</div></div></div>
    ${al.map((c) => `<details class="row"><summary><b>${trEsc(c.recipe)}</b> <span class="pill mute">${trEsc(c.change)}</span><div class="sub">${trEsc(c.type)} · ${trEsc(c.date)}</div></summary>${c.change === 'Removed' ? '<p class="sub">Taken off the recipe list.</p>' : trDiff(c.before, c.after)}</details>`).join('')}
    <div class="row"><div class="txt"></div><button class="btn sm go" data-tr="recipeok">Got it</button></div></div>`;
}
function viewTests() {
  trLoadHome();
  const okSubs = [['skills', 'training'], ['study', 'tests'], ['manual', 'manual'], ['res', 'library'], ['forms', 'hr'], ['lead', 'library'], ['dash', 'progress']].filter(([k, f]) => (k === 'forms' ? on('hr') || on('foodhandler') : on(f)) && (k !== 'dash' || can('train')) && (k !== 'lead' || lead())).map((x) => x[0]);
  if (TRN.doc && TRN.res && /^(res|lead)$/.test(TRN.sub)) TRN.sub = lead() && trLeadPage(TRN.res.resources.find((x) => x.id === TRN.doc.id)) ? 'lead' : 'res'; // an open page shows under its own tab
  if (!TRN.sub || okSubs.indexOf(TRN.sub) < 0) TRN.sub = okSubs[0] || '';
  if (!TRN.sub) return '<h1>Training</h1><div class="card"><div class="empty">Training is turned off for this shop.</div></div>';
  const body = TRN.sub === 'skills' ? trSkillsView() : TRN.sub === 'manual' ? trManualView() : TRN.sub === 'res' ? trResView() : TRN.sub === 'lead' ? trLeadView() : TRN.sub === 'forms' ? trFormsView() : TRN.sub === 'dash' && can('train') ? (TRN.g ? gradeView() : gradeCard() + testResultsCard() + testAccCard() + trDashView()) : trStudyView();
  setTimeout(trAfter, 0);
  return `<div class="trhub"><h1>Training ${levelPill(data.me.name)}</h1>${trPillsHtml()}${trAlertHtml()}${body}</div>`;
}
/* --- Checklist: the Level I skill checklist. Leads and managers: every trainee, editable. Staff: their own, read-only. --- */
function trSkillsView() {
  if (can('train')) return viewTraining(true);
  const M = data.myTraining,
    t = M && M.me;
  if (!t) return '<div class="card"><div class="empty">You don\'t have a training checklist right now. Your trainer starts one when you begin, and you\'ll see your progress here.</div></div>';
  const items = M.items || [],
    secs = [...new Set(items.map((x) => x.section))],
    d = items.filter((it) => t.done[it.skill]).length,
    pct = items.length ? Math.round((d / items.length) * 100) : 0;
  const r = t.test,
    test = t.score !== '' && t.score != null ? `<span class="pill ${Number(t.score) >= 12 ? 'ok' : 'warn'}">Test ${esc(t.score)}/15</span>` : r ? `<span class="pill ${r.s === 'pass' ? 'ok' : r.s === 'wait' ? 'mute' : 'warn'}">${r.s === 'pass' ? 'Test passed' : r.s === 'wait' ? 'Test being scored' : 'Test not passed yet'}${r.score !== '' && r.s !== 'wait' ? ' ' + esc(r.score) + (r.outOf ? '/' + esc(r.outOf) : '') : ''}</span>` : '';
  const row = (it) => {
    const x = t.done[it.skill];
    return `<div class="row trow ${x ? 'on' : ''}"><span class="tchk" aria-pressed="${x ? 'true' : 'false'}" aria-hidden="true" style="cursor:default">${x ? '✓' : ''}</span><div class="txt"><b>${esc(it.skill)}</b><div class="sub">${esc(it.standard)}</div>${x ? `<div class="sub tby">✓ ${esc(first(x.by))}${x.at ? ' · ' + shortDay(ymdOf(new Date(x.at))) : ''}${x.note ? ' · ' + esc(x.note) : ''}</div>` : ''}</div></div>`;
  };
  return `<h2>My Level I checklist</h2><div class="card"><div class="row"><div class="txt"><b>${d} of ${items.length} skills checked off</b><div class="progress" style="margin-top:8px"><i style="width:${pct}%"></i></div>
      <div class="sub" style="margin-top:6px">Trainer: ${esc(t.trainer || '—')}${t.started ? ' · started ' + shortDay(t.started) : ''}</div></div>${test}</div></div>
    ${secs.map((sec) => `<h2>${esc(sec)}</h2><div class="card">${items.filter((x) => x.section === sec).map(row).join('')}</div>`).join('')}
    <p class="sub">Your trainer checks skills off as you show them on shift. Ask them if something looks wrong.</p>`;
}
/* Study & tests: the portal's own Next / Back buttons sit at the bottom of the frame. A fixed CSS height (screen minus a
   guess) let the frame run under the bottom tab bar on phones (notch, home bar, the menu above the frame), so Next was
   hidden until the page itself was scrolled. Size the frame to end exactly above the tab bar instead. */
function fitTrainFrame() {
  const f = document.querySelector('.trainframe iframe');
  if (!f) return;
  if (window.innerWidth >= 1000) {
    f.style.height = '';
    return;
  } // desktop: tab bar is a sidebar, the CSS height is right
  const tabs = $('#tabs'),
    tabH = tabs && !tabs.hidden ? tabs.getBoundingClientRect().height : 0,
    top = f.getBoundingClientRect().top + window.scrollY; // where the frame starts with the page scrolled to the top
  f.style.height = Math.max(320, Math.floor(window.innerHeight - top - tabH - 6)) + 'px';
}
window.addEventListener('resize', fitTrainFrame);
window.addEventListener('orientationchange', () => setTimeout(fitTrainFrame, 300));
function trStudyView() {
  if (!tdata || Date.now() - tAt > 60000) loadTests();
  const H = TRN.home || {};
  const gate = H.manual && H.manual.gates && !H.manual.acked && !mgr() ? `<div class="hint trlock"><img class="trmark" src="${esc(brand().mark)}" alt=""><span>Read and sign the <button class="linkbtn" data-trsub="manual">Employee Manual</button> to unlock the tests.</span></div>` : '';
  if (!tdata) return gate + '<div class="card"><div class="empty">Loading…</div></div>';
  if (!tdata.portal) return gate + '<div class="card"><div class="empty">The study guides and tests aren\'t connected yet. A manager needs to add Settings › Training service secret.</div></div>';
  if (!trainSrc || Date.now() > trainUntil) {
    trainSrc = tdata.portal;
    trainUntil = Date.now() + 10 * 3600e3;
  }
  return gate + `<div class="trainframe"><iframe src="${trEsc(trainSrc)}" title="Study guides and tests" allow="clipboard-write"></iframe></div>`;
}
/* --- Employee Manual --- */
function trPages() {
  const out = [];
  (TRN.man ? TRN.man.chapters : []).forEach((c, ci) => {
    c.sections.forEach((s, si) => out.push({ kind: 'sec', id: s.id, ci, si }));
    if (c.check.length) out.push({ kind: 'check', id: c.id + 'q', ci });
  });
  return out;
}
async function trLoadManual() {
  if (TRN.busy === 'man') return;
  TRN.busy = 'man';
  try {
    TRN.man = await trCall('manual');
    TRN.man.doneSet = {};
    TRN.man.done.forEach((id) => (TRN.man.doneSet[id] = true));
    const P = trPages(),
      i = P.findIndex((p) => !TRN.man.doneSet[p.id]);
    TRN.at = i < 0 ? 0 : i;
  } catch (e) {
    toast(e.message);
  }
  TRN.busy = '';
  if (tab === 'tests') render();
}
function trManualView() {
  if (!TRN.man) {
    trLoadManual();
    return '<div class="card"><div class="empty">Opening the manual…</div></div>';
  }
  if (TRN.manGo) {
    const i = trPages().findIndex((x) => x.kind === 'sec' && x.ci + '|' + x.si === TRN.manGo);
    if (i >= 0) TRN.at = i;
    TRN.manGo = '';
  }
  const M = TRN.man,
    P = trPages(),
    p = P[TRN.at] || P[0],
    c = M.chapters[p.ci],
    st = M.status,
    n = P.filter((x) => M.doneSet[x.id]).length,
    pct = Math.round((n / P.length) * 100);
  const toc = M.chapters.map((ch, ci) => `<option value="${P.findIndex((x) => x.ci === ci)}" ${ci === p.ci ? 'selected' : ''}>${ci + 1}. ${trEsc(ch.title)}${P.filter((x) => x.ci === ci).every((x) => M.doneSet[x.id]) ? ' ✓' : ''}</option>`).join('');
  let h = `<h2>Employee Manual</h2><div class="card"><div class="row"><div class="txt"><b>${st.acked ? 'Signed ' + trEsc(st.acked) : n === P.length ? 'Ready to sign' : n + ' of ' + P.length + ' done'}</b><div class="progress" style="margin-top:8px"><i style="width:${pct}%"></i></div></div>${st.acked ? '<span class="pill ok">Signed</span>' : ''}</div>
    <form class="stack" onsubmit="return false"><label class="f">Chapter<select data-trchap>${toc}</select></label></form></div>`;
  if (!st.acked && (n === P.length || st.complete))
    h += `<h2>Acknowledgment</h2><div class="card"><form class="stack" onsubmit="return false"><div>You've read every section. Sign below to finish.</div>
      <label class="trcheck"><input type="checkbox" id="trackok"> I have read the ${esc(brand().company)} Employee Manual and agree to follow it.</label>
      <label class="f">Type your full name to sign<input id="tracknm" placeholder="${trEsc(data.me.name)}" autocomplete="off"></label><button class="btn go" data-tr="manack">Sign</button></form></div>`;
  h += `<h2>Chapter ${p.ci + 1} · ${trEsc(c.title)}</h2><div class="card trdoc"><div class="trbody">`;
  if (p.kind === 'sec') {
    const s = c.sections[p.si];
    h += `<div class="trtitle">${trEsc(s.title)}</div>${p.si === 0 && c.intro ? `<p class="sub">${trEsc(c.intro)}</p>` : ''}${s.b.map((b) => (typeof b === 'string' ? b : '')).join('')}
      <div class="btns trnav"><button class="btn" data-tr="manprev" ${TRN.at === 0 ? 'disabled' : ''}>‹ Back</button><button class="btn go" data-tr="mannext">${M.doneSet[p.id] ? 'Next ›' : 'Done reading ›'}</button></div>`;
  } else {
    const ck = TRN.checks[p.id] || (TRN.checks[p.id] = {}),
      solved = M.doneSet[p.id];
    h += `<div class="trtitle">Chapter check</div><p class="sub">Answer each one correctly to finish the chapter. It isn't graded.</p>` +
      c.check.map((q, qi) => {
        const s = ck[qi] || {},
          ok = solved || s.right;
        return `<div class="trq"><b>${qi + 1}. ${trEsc(q.p)}</b>${q.o.map((o, oi) => `<button class="tropt ${ok && oi === q.a ? 'right' : s.tried && s.tried[oi] && oi !== q.a ? 'wrong' : ''}" data-tr="ans" data-q="${qi}" data-o="${oi}" ${ok ? 'disabled' : ''}>${trEsc(o)}</button>`).join('')}${ok ? `<div class="sub" style="color:var(--ok,#3d7a47)">✓ ${trEsc(q.why)}</div>` : s.no ? '<div class="sub" style="color:#b5462b">Not quite. Try another answer.</div>' : ''}</div>`;
      }).join('') +
      `<div class="btns trnav"><button class="btn" data-tr="manprev">‹ Back</button><button class="btn go" data-tr="mannext" ${solved || c.check.every((_, qi) => ck[qi] && ck[qi].right) ? '' : 'disabled'}>Next ›</button></div>`;
  }
  return h + '</div></div>';
}
function trManMark(id) {
  if (TRN.man.doneSet[id]) return;
  TRN.man.doneSet[id] = true;
  trCall('manualStep', { id })
    .then((r) => {
      if (r.complete) TRN.man.status.complete = true;
      if (TRN.home && TRN.home.manual) TRN.home.manual.done = r.done;
    })
    .catch((e) => {
      delete TRN.man.doneSet[id];
      toast('Not saved – ' + e.message);
      render();
    });
}
/* --- Resources --- */
async function trLoadRes() {
  if (!TRN.res && (TRN.res = stashGet('trres'))) setTimeout(() => tab === 'tests' && render(), 0);
  if (TRN.busy === 'res') return;
  TRN.busy = 'res';
  try {
    TRN.res = await trCall('resources');
    TRN.resAt = Date.now();
    stashPut('trres', TRN.res);
    if (SRCH.open && $('#gshits')) {
      findIdx = null;
      runFind(); // the manual just arrived: add it to what's on screen
    }
  } catch (e) {
    toast(e.message);
  }
  TRN.busy = '';
  if (tab === 'tests') render();
}
/* Managers edit resource page sections right here (backend 5.25+ sends each section's sheet text as src). */
const trCanEdit = (r) => mgr() && r && r.src && r.src.length === r.sections.length;
function trSecEditor(i) {
  const e = TRN.edit;
  return `<div class="card trdoc tredit" id="trsec${i === 'new' ? 'new' : i}"><div class="trbody">
    <label class="f">Section title<input id="tresT" value="${trEsc(e.title)}" maxlength="120"></label>
    <label class="f">Text<textarea id="tresX" rows="14" maxlength="20000">${trEsc(e.text)}</textarea></label>
    <div class="sub">## Heading · - bullet · 1. step · [ ] checkbox · **bold** · Note: / Tip: / Warning: makes a box · | a | b | table row · ?? Question | Answer</div>
    <div class="btns" style="margin-top:10px"><button class="btn go" data-tr="secsave">Save</button><button class="btn sm" data-tr="seccancel">Cancel</button>${i === 'new' ? '' : '<button class="btn sm trhide" data-tr="sechide">Hide section</button>'}</div>
  </div></div>`;
}
/* Pages people sign (backend 5.61+, Sign.gs): read every section, tick it, then sign. Managers set it up on the page itself. */
const pgRead = (r) => {
  try {
    return JSON.parse(load('pt-pgread-' + r.id + '-' + r.sign.textId) || '{}');
  } catch (e) {
    return {};
  }
};
const pgMustRead = (r) => !!(r.sign && r.sign.need && !r.sign.mine);
function pgTop(r) {
  const S = r.sign;
  if (!S) return '';
  if (!S.on) return `<div class="hint">Draft: only managers can see this page. When the wording is right, tap <b>Start signing</b> at the bottom.</div>`;
  if (!S.need) return '';
  if (!S.mine) {
    const n = r.sections.filter((_, i) => pgRead(r)[i]).length;
    return `<div class="card"><div class="row"><div class="txt"><b>Read each section, then sign at the bottom</b><div class="sub" id="pgcount">${n} of ${r.sections.length} read</div></div><span class="pill warn">To sign</span></div></div>`;
  }
  const m = S.mine;
  return `<div class="card"><div class="row"><div class="txt"><b>You signed this ${trEsc(m.at)}</b><div class="sub">${S.cosign ? (m.mgr ? trEsc(m.mgr) + ' signed ' + trEsc(m.mgrAt) : 'Waiting for a manager to sign') : 'A copy is in your HR folder'}</div></div><span class="pill ok">Signed</span></div>
    ${S.area && m.area ? `<div class="row"><div class="txt"><div class="sub">${trEsc(S.area)}</div><b>${trEsc(m.area)}</b></div></div>` : ''}</div>`;
}
const pgTick = (r, i) => (pgMustRead(r) ? `<label class="trcheck pgtick"><input type="checkbox" data-pgread="${i}" ${pgRead(r)[i] ? 'checked' : ''}> I've read this section</label>` : '');
function pgBottom(r) {
  const S = r.sign;
  let h = '';
  if (pgMustRead(r)) {
    const all = r.sections.every((_, i) => pgRead(r)[i]);
    h += `<h2>Sign</h2><div class="card"><div class="row" id="pgnot" ${all ? 'hidden' : ''}><div class="txt"><div class="sub">Tick every section above first.</div></div></div>
      <form class="stack" id="pgform" onsubmit="return false" ${all ? '' : 'hidden'}><label class="trcheck"><input type="checkbox" id="pgok"> I have read the ${trEsc(r.title)} and agree to follow it.</label>
      <label class="f">Type your full name to sign<input id="pgname" placeholder="${trEsc(data.me.name)}" autocomplete="off"></label><button class="btn go" data-tr="pgsign">Sign</button></form></div>`;
  }
  if (!mgr() || !(Number(data.version) >= 5.61)) return h;
  if (TRN.pgset) {
    const s = S || { who: 'Leads and managers', cosign: false, skip: [], area: '' };
    return h + `<h2>Signing setup</h2><div class="card"><form class="stack" onsubmit="return false">
      <label class="f">Who signs it<select id="pgwho">${['Leads', 'Leads and managers', 'Everyone'].map((w) => `<option ${w === s.who ? 'selected' : ''}>${w}</option>`).join('')}</select></label>
      <label class="trcheck"><input type="checkbox" id="pgco" ${s.cosign ? 'checked' : ''}> A manager signs after them</label>
      <label class="f">Leave out (full names, separated by commas)<input id="pgskip" value="${trEsc((s.skip || []).join(', '))}" autocomplete="off"></label>
      <label class="f">Something to assign each person (optional)<input id="pgarea" value="${trEsc(s.area)}" placeholder="Area of specialty" autocomplete="off"></label>
      <div class="btns"><button class="btn go" data-tr="pgsave">Save</button><button class="btn sm" data-tr="pgcancel">Cancel</button></div></form></div>`;
  }
  if (!S) return h + '<div class="btns" style="margin-top:8px"><button class="btn sm" data-tr="pgset">Ask people to sign this page</button></div>';
  const P = S.people || [];
  h += `<h2>Signatures</h2><div class="card">${S.on && S.edited ? '<div class="row"><div class="txt"><div class="sub">The wording changed after some people signed. If the change matters, ask everyone to sign again.</div></div></div>' : ''}${
    P.map((p) => {
      const wait = p.id && S.cosign && !p.mgr && p.name !== data.me.name;
      return `<div class="row"><div class="txt"><b>${trEsc(p.name)}</b><div class="sub">${p.id ? 'Signed ' + trEsc(p.at) + (p.mgr ? ' · ' + trEsc(first(p.mgr)) + ' signed ' + trEsc(p.mgrAt) : '') : S.on ? 'Not signed yet' : 'Will be asked to sign'}${S.area && p.id ? '<br>' + trEsc(S.area) + ': ' + (p.area ? trEsc(p.area) : 'not assigned') : ''}</div></div>
        ${S.area && p.id ? `<button class="btn sm" data-tr="pgarea" data-id="${trEsc(p.id)}" data-was="${trEsc(p.area)}">${p.area ? 'Change' : 'Assign'}</button>` : ''}${wait ? `<button class="btn sm go" data-tr="pgco" data-id="${trEsc(p.id)}">Sign</button>` : p.id ? '<span class="pill ok">Done</span>' : ''}</div>
        ${wait && TRN.pgco === p.id ? `<form class="stack" onsubmit="return false"><div class="sub">Your signature confirms you went over this with ${trEsc(first(p.name))}.</div><label class="f">Type your full name to sign<input id="pgconame" placeholder="${trEsc(data.me.name)}" autocomplete="off"></label><button class="btn go" data-tr="pgcosign" data-id="${trEsc(p.id)}">Sign as manager</button></form>` : ''}`;
    }).join('') || '<div class="empty">Nobody needs to sign this yet.</div>'
  }</div><div class="btns" style="margin-top:8px">${S.on ? '<button class="btn sm" data-tr="pgresign">Ask everyone to sign again</button>' : '<button class="btn go" data-tr="pgstart">Start signing</button>'}<button class="btn sm" data-tr="pgset">Signing setup</button>${S.on ? '<button class="btn sm" data-tr="pgoff">Stop signing</button>' : ''}</div>`;
  return h;
}
/** After any signing change: the fresh pages, and the counts on Today and the tab bar without waiting for a reload. */
function pgGot(res) {
  TRN.res = res;
  stashPut('trres', res);
  TRN.idx = null;
  TRN.dash = null;
  if (!data.trBadge) return;
  const S = res.resources.filter((x) => x.sign && x.sign.on);
  data.trBadge.pages = S.filter(pgMustRead).map((x) => x.title);
  if (mgr()) data.trBadge.cosign = S.filter((x) => x.sign.cosign).reduce((n, x) => n + (x.sign.people || []).filter((p) => p.id && !p.mgr && p.name !== data.me.name).length, 0);
}
const pgDue = (b) => ((b && b.pages) || []).length + (Number(b && b.cosign) || 0);
const pgIdOf = (t) => 'pg-' + String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-');
function trResView() {
  if (!TRN.res) {
    trLoadRes();
    return '<div class="card"><div class="empty">Loading resources…</div></div>';
  }
  if (TRN.doc) {
    const r = TRN.res.resources.find((x) => x.id === TRN.doc.id);
    if (r && r.sections)
      return `<div class="btns" style="margin-bottom:4px"><button class="btn sm" data-tr="resback">‹ ${TRN.sub === 'lead' ? 'Lead' : 'Resources'}</button></div><h2>${trEsc(r.title)}</h2>${pgTop(r)}
        ${r.sections.map((s, i) => (trCanEdit(r) && TRN.edit && TRN.edit.i === i ? trSecEditor(i) : `<div class="card trdoc" id="trsec${i}"><div class="trbody">${r.sections.length > 1 || trCanEdit(r) ? `<div class="trtitle${trCanEdit(r) ? ' trtrow' : ''}"><span>${trEsc(s.title)}</span>${trCanEdit(r) && !TRN.edit ? `<button class="lnk trsecedit" data-tr="secedit" data-i="${i}">Edit</button>` : ''}</div>` : ''}${s.b.map((b) => (typeof b === 'string' ? b : b.live === 'list' ? `<div class="btns" style="margin:12px 0"><button class="btn go" data-golist="${trEsc(b.list)}">Open the ${trEsc(b.list)} checklist ›</button></div>` : `<div data-trlive="${trEsc(b.live)}"></div>`)).join('')}${pgTick(r, i)}</div></div>`)).join('')}
        ${trCanEdit(r) ? (TRN.edit && TRN.edit.i === 'new' ? trSecEditor('new') : TRN.edit ? '' : `<div class="btns" style="margin-top:8px"><button class="btn sm" data-tr="secadd">+ Add a section</button></div>`) : ''}${pgBottom(r)}`;
  }
  const item = (attrs, ic, t, sub, hue) => rowBtn(attrs, `<span class="tric" style="--hue:${hue}" aria-hidden="true">${ic}︎</span><div class="txt"><b>${t}</b><div class="sub">${sub}</div></div><span>›</span>`);
  return `<input class="search" id="trq" type="search" placeholder="Search a drink, a policy, a cleaning step…" value="${trEsc(TRN.q)}" autocomplete="off" aria-label="Search resources"><div id="trhits"></div>
    <div id="trgrid"><h2>Library</h2><div class="card">${item('data-trsub="manual"', '❏', 'Employee Manual', TRN.home && TRN.home.manual && TRN.home.manual.acked ? 'Signed' : 'Read and sign it', 188)}
    ${TRN.res.resources.filter((r) => !trLeadPage(r)).map((r, i) => item(r.more ? `data-more="${r.more}"` : r.golist ? `data-golist="${trEsc(r.golist)}"` : r.tab ? `data-tab="${r.tab}"` : `data-tr="doc" data-id="${trEsc(r.id)}"`, trEsc(r.icon), trEsc(r.title) + (r.who === 'lead' ? ' <span class="pill mute">Leads</span>' : '') + (r.sign && !r.sign.on ? ' <span class="pill mute">Draft</span>' : pgMustRead(r) ? ' <span class="pill warn">Sign</span>' : ''), trEsc(r.blurb), [28, 340, 150, 210, 260, 100, 188, 36][i % 8])).join('')}</div>
    ${(data.links || []).length ? `<h2>Documents</h2><div class="card">${(data.links || []).map(resRow).join('')}</div>` : ''}</div>`;
}
const trStrip = (h) => {
  const d = document.createElement('div');
  d.innerHTML = String(h).replace(/<[^>]+>/g, ' ');
  return (d.textContent || '').replace(/\s+/g, ' ').trim();
};
function trIndex() {
  if (TRN.idx) return TRN.idx;
  const idx = [];
  TRN.res.resources.forEach((r) => (r.sections || []).forEach((s, i) => idx.push({ w: r.title, t: s.title, x: s.b.filter((b) => typeof b === 'string').map(trStrip).join(' '), go: { doc: r.id, i } })));
  Object.keys(TRN.res.sidework || {}).forEach((d) => TRN.res.sidework[d].forEach((t) => idx.push({ w: 'Side Work · ' + d, t: t[0], x: t[1], go: { doc: 'sidework', i: 0 } })));
  TRN.res.manual.forEach((c, ci) => c.sections.forEach((s, si) => idx.push({ w: 'Employee Manual · ' + c.title, t: s.title, x: s.b.filter((b) => typeof b === 'string').map(trStrip).join(' '), go: { man: ci + '|' + si } })));
  (data.links || []).forEach((l) => idx.push({ w: 'Documents', t: l.name, x: l.tier || '', go: { link: l.id } }));
  (data.recipes || []).forEach((r) => idx.push({ w: r.type === 'Prep' ? 'Prep Recipe Book' : 'Drink Build Menu', t: r.name, x: [r.cat, r.size, (r.ing || []).join(' '), (r.steps || []).join(' '), r.notes].join(' '), go: { recipe: r.id } }));
  return (TRN.idx = idx);
}
function trSearch() {
  const box = $('#trhits'),
    grid = $('#trgrid');
  if (!box) return;
  const words = TRN.q.toLowerCase().split(/\s+/).filter(Boolean);
  if (grid) grid.style.display = words.length ? 'none' : '';
  if (!words.length) return (box.innerHTML = '');
  const hits = trIndex()
    .map((e) => {
      const hay = (e.t + ' ' + e.x).toLowerCase();
      if (!words.every((w) => hay.indexOf(w) >= 0)) return null;
      return { e, s: words.filter((w) => e.t.toLowerCase().indexOf(w) >= 0).length };
    })
    .filter(Boolean)
    .sort((a, b) => b.s - a.s)
    .slice(0, 40);
  const snip = (t) => {
    const lo = t.toLowerCase();
    let at = -1;
    words.some((w) => (at = lo.indexOf(w)) >= 0);
    const s = Math.max(0, at - 50);
    let o = trEsc((s ? '…' : '') + t.slice(s, s + 170) + (s + 170 < t.length ? '…' : ''));
    words.forEach((w) => w.length > 1 && (o = o.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>')));
    return o;
  };
  box.innerHTML = hits.length
    ? `<div class="card">${hits.map(({ e }) => `<button class="row rb trhit" ${e.go.recipe ? `data-recipe="${trEsc(e.go.recipe)}"` : e.go.link ? `data-tr="doclink" data-id="${trEsc(e.go.link)}"` : e.go.man ? `data-trsub="manual" data-man="${e.go.man}"` : `data-tr="doc" data-id="${trEsc(e.go.doc)}" data-i="${e.go.i}"`}><div class="txt"><div class="trw">${trEsc(e.w)}</div><b>${snip(e.t)}</b><div class="sub">${snip(e.x)}</div></div></button>`).join('')}</div>`
    : `<p class="sub">Nothing matches. Try fewer or different words.</p>`;
}
function trToday() {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
function trAfter() {
  const pill = document.querySelector('.trseg [aria-pressed="true"]'); // keep the open tab in view on a phone
  if (pill) pill.parentNode.scrollLeft = Math.max(0, pill.offsetLeft - pill.parentNode.offsetLeft - 60);
  if (tab !== 'tests') return;
  if ($('#trq') && $('#trhits') && !$('#trhits').dataset.done) {
    $('#trhits').dataset.done = '1';
    trSearch();
  }
  // tap-to-check lists, remembered on this phone for the day
  document.querySelectorAll('.trdoc ul.tick').forEach((ul, ui) => {
    const key = 'pt-tick-' + (TRN.doc ? TRN.doc.id : 'x') + '-' + ui + '-' + trToday();
    let st = {};
    try {
      st = JSON.parse(load(key) || '{}');
    } catch (e) {}
    ul.querySelectorAll('li').forEach((li, i) => {
      li.classList.toggle('done', !!st[i]);
      li.dataset.tick = key + '|' + i;
    });
  });
  document.querySelectorAll('[data-trlive]').forEach((el) => {
    if (el.dataset.ready) return;
    el.dataset.ready = '1';
    if (el.dataset.trlive === 'sidework') trSidework(el, '');
    if (el.dataset.trlive === 'deposit')
      el.innerHTML = `<div class="hint trdep"><b>Deposit calculator</b><label class="f" style="margin-top:8px">Drawer total from Count Bills ($)<input type="number" step="0.01" inputmode="decimal" data-trdep placeholder="242.30"></label><div class="trdepout"></div></div>`;
  });
  if (TRN.jump != null) {
    const s = $('#trsec' + TRN.jump);
    TRN.jump = null;
    if (s) s.scrollIntoView();
  }
}
function trSidework(el, day) {
  const SW = TRN.res.sidework || {},
    days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    now = days[(new Date().getDay() + 6) % 7],
    cur = day || now;
  el.innerHTML = `<div class="seg">${days.map((d) => `<button data-trday="${d}" aria-pressed="${d === cur}">${d.slice(0, 3)}${d === now ? '•' : ''}</button>`).join('')}</div>
    <div class="trtitle">${cur}${cur === now ? ' · today' : ''}</div><ul class="tick">${(SW[cur] || []).map((t) => `<li><span><b>${trEsc(t[0])}</b><br><span class="sub">${trEsc(t[1])}</span></span></li>`).join('')}</ul>`;
  const key = 'pt-tick-sidework-' + cur + '-' + trToday();
  let st = {};
  try {
    st = JSON.parse(load(key) || '{}');
  } catch (e) {}
  el.querySelectorAll('li').forEach((li, i) => {
    li.classList.toggle('done', !!st[i]);
    li.dataset.tick = key + '|' + i;
  });
}
/* --- Forms --- */
function trFormsView() {
  const H = TRN.home;
  if (!H) return '<div class="card"><div class="empty">Loading…</div></div>';
  const F = H.food || {},
    names = (data.people || []).map((p) => `<option value="${trEsc(p.name)}">`).join(''),
    f = (label, inner) => `<label class="f">${label}${inner}</label>`;
  let h = '';
  if ((H.docs || []).length) {
    h += '<h2>Waiting for your signature</h2>';
    H.docs.forEach((d) => {
      h += `<div class="card"><div class="row"><div class="txt"><b>${trEsc(d.title)}</b><div class="sub">From ${trEsc(d.by)} · ${trEsc(d.filed)}</div></div><span class="pill warn">Sign</span></div>
        ${d.fields.map((x) => `<div class="row"><div class="txt"><div class="sub">${trEsc(x[0])}</div><div>${trEsc(x[1]).replace(/\n/g, '<br>')}</div></div></div>`).join('')}
        <form class="stack" onsubmit="return false"><div class="sub">Signing means you received this, not that you agree. You can add your side below.</div>
        ${f('Your comments (optional)', `<textarea rows="3" data-trcomment="${trEsc(d.id)}"></textarea>`)}<button class="btn go" data-tr="sign" data-id="${trEsc(d.id)}">Sign as received</button></form></div>`;
    });
  }
  if (!on('foodhandler')) return h + (on('hr') ? trFormsHr(H, f, names) : '');
  h += '<h2>Food handler certificate</h2><div class="card">';
  h += F.onFile
    ? `<div class="row"><div class="txt"><b>Certificate on file</b><div class="sub">Uploaded ${trEsc(F.onFile.uploaded)}${F.onFile.expires ? ' · expires ' + trEsc(F.onFile.expires) : ''}</div></div><span class="pill ok">Done</span></div>`
    : `<div class="row"><div class="txt"><b>Upload your certificate</b><div class="sub">${F.req ? trEsc(F.req.charAt(0).toUpperCase() + F.req.slice(1)) + '.' : 'Your food handler certificate.'}${F.law ? ' ' + trEsc(F.law) : ''} We pay back the course (up to $${F.max}) on your next paycheck.</div></div><span class="pill ${F.overdue ? 'warn' : 'mute'}">${F.overdue ? 'Overdue' : 'Due ' + trEsc(F.due || 'week 2')}</span></div>
      <form class="stack" onsubmit="return false">${f('Certificate (photo or PDF)', '<input type="file" id="trfc" accept="image/*,application/pdf">')}${f('Receipt (optional)', '<input type="file" id="trfr" accept="image/*,application/pdf">')}
      <div class="trtwo">${f('Expiration date', '<input id="trfe" placeholder="MM/DD/YYYY">')}${f('What you paid ($)', '<input id="trfp" type="number" step="0.01" inputmode="decimal" placeholder="7.00">')}</div>
      <button class="btn go" data-tr="food">Upload</button></form>`;
  h += '</div>';
  return h + (on('hr') ? trFormsHr(H, f, names) : '');
}
function trFormsHr(H, f, names) {
  let h = '';
  h += `<h2>Report a concern</h2><div class="card"><div class="row"><div class="txt"><b>Confidential</b><div class="sub">Harassment, discrimination, safety, or anything you aren't comfortable raising on shift. Handled as privately as possible. Retaliation for reporting in good faith is not allowed.</div></div></div>
    <form class="stack" onsubmit="return false">${f('Kind of concern', '<select id="trck"><option>Harassment</option><option>Sexual harassment</option><option>Discrimination</option><option>Threats or violence</option><option>Safety</option><option>Other</option></select>')}
    ${f('Who was involved', '<input id="trci">')}<div class="trtwo">${f('When', '<input id="trcd" placeholder="Date and time">')}${f('Where', '<input id="trcw">')}</div>
    ${f('What happened', '<textarea id="trcx" rows="5"></textarea>')}${f('Witnesses', '<input id="trcv">')}${f('Reported before? To whom?', '<input id="trcb">')}
    <label class="trcheck"><input type="checkbox" id="trcm"> This involves the Manager</label>
    <div class="hint" id="trcmnote" hidden style="margin:0">Please report this directly to the owner: ${trEsc(H.owner)}. Concerns that involve the Manager aren't submitted through the app.</div>
    <button class="btn go" data-tr="concern" id="trcgo">Submit privately</button></form></div>`;
  if (lead())
    h += `<h2>Lead report</h2><div class="card"><div class="row"><div class="txt"><div class="sub">Repeat conduct or performance (Policy 3), cash over $5 (1), safety or equipment (4), call-offs (13), trainee notes (7). Saved as a PDF in the person's HR folder.</div></div></div>
      <form class="stack" onsubmit="return false">${f('Type', '<select id="trlt"><option>Repeat conduct issue</option><option>Repeat performance issue</option><option>Cash discrepancy over $5</option><option>Safety or equipment incident</option><option>Staff called off or sent home</option><option>Trainee progress</option><option>Guest recovery beyond one item</option><option>Other</option></select>')}
      <div class="trtwo">${f('About (one person, if any)', '<input id="trla" list="trnames">')}${f('Date', '<input id="trld">')}</div>${f('Policy', '<input id="trlp" placeholder="e.g. Policy 3">')}
      ${f('What happened', '<textarea id="trlw" rows="4"></textarea>')}${f('Action taken', '<textarea id="trlx" rows="3"></textarea>')}<button class="btn go" data-tr="leadreport">File report</button></form></div>`;
  if (mgr())
    h += `<h2>Corrective action / write-up</h2><div class="card"><div class="row"><div class="txt"><div class="sub">Saved as a PDF in the employee's HR folder. They sign it as received in the app.</div></div></div>
      <form class="stack" onsubmit="return false"><div class="trtwo">${f('Employee', '<input id="trwe" list="trnames">')}${f('Step', '<select id="trws"><option>Coaching (documented)</option><option>Documented verbal warning</option><option>Written warning</option><option>Final written warning</option><option>Suspension</option><option>Termination</option></select>')}</div>
      <div class="trtwo">${f('Date of incident', '<input id="trwd">')}${f('Policy or standard', '<input id="trwp">')}</div>${f('What happened', '<textarea id="trww" rows="4"></textarea>')}
      ${f('Previous steps (dates)', '<textarea id="trwr" rows="2"></textarea>')}${f('What must change', '<textarea id="trwx" rows="3"></textarea>')}
      <div class="trtwo">${f('If it happens again', '<input id="trwc">')}${f('Probation (if any)', '<input id="trwb">')}</div><button class="btn go" data-tr="writeup">Save write-up</button></form></div>`;
  return h + `<datalist id="trnames">${names}</datalist>`;
}
/* --- Dashboard --- */
async function trLoadDash() {
  if (!TRN.dash && (TRN.dash = stashGet('trdash'))) setTimeout(() => tab === 'tests' && render(), 0);
  if (TRN.busy === 'dash') return;
  TRN.busy = 'dash';
  try {
    TRN.dash = await trCall('dash');
    TRN.dashAt = Date.now();
    stashPut('trdash', TRN.dash);
  } catch (e) {
    toast(e.message);
  }
  TRN.busy = '';
  if (tab === 'tests') render();
}
function trDashView() {
  if (!TRN.dash || Date.now() - (TRN.dashAt || 0) > 120000) trLoadDash();
  const D = TRN.dash;
  if (!D) return '<div class="card"><div class="empty">Loading the team…</div></div>';
  const T = D.team,
    groups = {
      train: T.filter((p) => /^(T|L1)$/.test(p.level.code)),
      ack: T.filter((p) => p.level.code === 'L2P'),
      man: T.filter((p) => !p.manual),
      food: T.filter((p) => !p.food.on && p.food.overdue),
      rc: T.filter((p) => p.unread),
    };
  const stat = (k, l) => rowBtn(`data-trfilter="${k}"`, `<div class="txt"><b>${l}</b></div><span class="pill ${TRN.filter === k ? 'ok' : groups[k].length ? '' : 'mute'}">${groups[k].length}</span><span>${TRN.filter === k ? '✕' : '›'}</span>`);
  const order = { T: 0, L1: 1, L2P: 2, L2: 3, SU: 3.2, GE: 3.4, SP: 3.6, LD: 4, MA: 4.5, MG: 5 },
    list = (groups[TRN.filter] || T).slice().sort((a, b) => order[a.level.code] - order[b.level.code] || a.name.localeCompare(b.name));
  const short = (n) => n.replace(/^Barista\s+/i, '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+[–-]\s+.*$/, '').trim();
  const names = { train: 'Still training', ack: 'Need a Level II acknowledgment', man: "Haven't signed the manual", food: 'Overdue food handler', rc: 'Unread recipe changes' };
  let h = `<h2>Needs attention</h2><div class="card">${Object.keys(names).map((k) => stat(k, names[k])).join('')}</div>`;
  h += `<h2>${TRN.filter ? trEsc(names[TRN.filter]) : 'Team'}</h2><div class="card">${
    list
      .map((p) => {
        const tests = D.tests.map((t) => (p.tests[t] ? `<span class="pill ${p.tests[t].s === 'pass' ? 'ok' : p.tests[t].s === 'wait' ? 'mute' : 'warn'}">${trEsc(short(t))}</span>` : '')).filter(Boolean).join(' ');
        const food = p.food.on ? 'Food handler on file' + (D.manager && p.food.amount ? ' · $' + p.food.amount.toFixed(2) : '') : 'Food handler ' + (p.food.overdue ? 'overdue' : 'due') + (p.food.due ? ' ' + trEsc(p.food.due) : '');
        return `<div class="row trperson"><div class="txt"><b>${trEsc(p.name)}</b>${levelPill(p.name)}
          <div class="trtests">${tests || '<span class="sub">No tests yet</span>'}</div>
          <div class="sub">${p.manual ? 'Manual signed' : '<span style="color:var(--warn)">Manual not signed</span>'} · ${p.food.overdue && !p.food.on ? `<span style="color:var(--warn)">${food}</span>` : food}${p.unread ? ' · ' + p.unread + ' recipe change' + (p.unread > 1 ? 's' : '') + ' unread' : ''}${p.prof ? ' · Level II acknowledged by ' + trEsc(first(p.prof)) : ''}</div></div>
          ${p.level.code === 'L2P' ? `<button class="btn sm go" data-tr="ackprof" data-who="${trEsc(p.name)}">Acknowledge</button>` : ''}</div>`;
      })
      .join('') || '<div class="empty">Nobody here.</div>'
  }</div>`;
  if ((D.pages || []).length)
    h += `<h2>Documents to sign</h2><div class="card">${D.pages.map((p) => rowBtn(`data-tr="doc" data-id="${trEsc(pgIdOf(p.title))}"`, `<div class="txt"><b>${trEsc(p.title)}</b><div class="sub">${p.signed} of ${p.total} signed${p.missing.length ? ' · waiting on ' + p.missing.map((n) => trEsc(first(n))).join(', ') : ''}${p.cosign.length ? '<br>Needs your signature: ' + p.cosign.map((n) => trEsc(first(n))).join(', ') : ''}</div></div>${p.cosign.length ? '<span class="pill warn">Sign</span>' : p.signed === p.total ? '<span class="pill ok">Done</span>' : ''}<span>›</span>`)).join('')}</div>`;
  // Recipe change history stays in the sheet (Recipe changes tab), not in the app.
  if (D.manager) {
    h += `<h2>HR records</h2><div class="card">${D.hrFolder ? `<a class="row rb" href="${trEsc(D.hrFolder)}" target="_blank" rel="noopener" style="text-decoration:none"><div class="txt"><b>Open the HR folder</b><div class="sub">Every PDF, filed by person</div></div><span>↗</span></a>` : ''}${
      D.hr.map((x) => `<div class="row"><div class="txt"><b>${trEsc(x.type)}</b><div class="sub">${trEsc(x.about)} · by ${trEsc(first(x.by))} · ${trEsc(x.date)}</div></div>${x.link ? `<a class="btn sm" href="${trEsc(x.link)}" target="_blank" rel="noopener">PDF</a>` : `<span class="pill mute">${trEsc(x.status)}</span>`}</div>`).join('') || '<div class="empty">Nothing filed yet.</div>'
    }</div>`;
    h += `<h2>Reimbursements</h2><div class="card">${
      D.reimb.map((x) => `<div class="row"><div class="txt"><b>${trEsc(x.name)} · $${x.amount.toFixed(2)}</b><div class="sub">${trEsc(x.type)} · pay period from ${trEsc(x.period)}</div></div>${x.status === 'Queued' ? `<span class="pill mute">Queued</span><button class="btn sm" data-tr="void" data-id="${trEsc(x.id)}">Void</button>` : x.link ? `<a class="btn sm" href="${trEsc(x.link)}" target="_blank" rel="noopener">Payroll</a>` : `<span class="pill mute">${trEsc(x.status)}</span>`}</div>`).join('') || '<div class="empty">None yet.</div>'
    }</div>`;
  }
  return h;
}
function trFile(inp) {
  return new Promise((ok) => {
    const f = inp && inp.files && inp.files[0];
    if (!f) return ok(null);
    const r = new FileReader();
    r.onload = () => ok({ name: f.name, type: f.type, data: String(r.result).split(',')[1] });
    r.readAsDataURL(f);
  });
}
const trv = (id) => ($('#' + id) ? $('#' + id).value : '');
document.addEventListener('input', (e) => {
  if (e.target.id === 'trq') {
    TRN.q = e.target.value;
    trSearch();
  }
  if (TRN.edit && (e.target.id === 'tresT' || e.target.id === 'tresX')) TRN.edit[e.target.id === 'tresT' ? 'title' : 'text'] = e.target.value;
  if (e.target.dataset && e.target.dataset.trdep !== undefined) {
    const t = parseFloat(e.target.value),
      out = e.target.closest('.trdep').querySelector('.trdepout');
    if (!(t >= 0)) return (out.innerHTML = '');
    const r = Math.round(t),
      dep = r - 200;
    out.innerHTML =
      dep < 0
        ? `<p><b>No deposit.</b> The drawer is $${(200 - t).toFixed(2)} under $200. Recount first. ${200 - t > 5 ? 'Over $5: log it and tell the manager the same day.' : '$5 or less: note the amount, date, shift and cashier with the deposit.'}</p>`
        : `<p><b>Deposit: $${dep}.</b> Rounds to $${r}. Pull $${dep} and leave $${(t - dep).toFixed(2)} in the drawer.</p>`;
  }
});
document.addEventListener('change', (e) => {
  if (e.target.matches && e.target.matches('[data-trchap]')) {
    TRN.at = Number(e.target.value) || 0;
    render();
    window.scrollTo(0, 0);
  }
  if (e.target.matches && e.target.matches('[data-pgread]') && TRN.doc && TRN.res) {
    const r = TRN.res.resources.find((x) => x.id === TRN.doc.id),
      st = pgRead(r);
    st[e.target.dataset.pgread] = e.target.checked;
    save('pt-pgread-' + r.id + '-' + r.sign.textId, JSON.stringify(st));
    const n = r.sections.filter((_, i) => st[i]).length,
      all = n === r.sections.length;
    if ($('#pgcount')) $('#pgcount').textContent = n + ' of ' + r.sections.length + ' read';
    if ($('#pgform')) $('#pgform').hidden = !all;
    if ($('#pgnot')) $('#pgnot').hidden = all;
  }
  if (e.target.id === 'trcm') {
    $('#trcmnote').hidden = !e.target.checked;
    $('#trcgo').hidden = e.target.checked;
  }
});
document.addEventListener('click', async (e) => {
  const li = e.target.closest && e.target.closest('li[data-tick]');
  if (li) {
    const [key, i] = li.dataset.tick.split('|');
    let st = {};
    try {
      st = JSON.parse(load(key) || '{}');
    } catch (x) {}
    st[i] = !st[i];
    save(key, JSON.stringify(st));
    li.classList.toggle('done', !!st[i]);
    return;
  }
  const b = e.target.closest && e.target.closest('[data-trsub], [data-tr], [data-trfilter], [data-trday]');
  if (!b) return;
  const d = b.dataset;
  if (d.trsub) {
    if (TRN.g && !TRN.g.loading && gTimer) gradeSave(false).catch((err) => toast('Not saved – ' + err.message));
    TRN.g = null;
    TRN.sub = d.trsub;
    TRN.manGo = d.man || ''; // a search result opens the manual at that section
    TRN.doc = null;
    save('pt-trsub', TRN.sub);
    if (tab !== 'tests') tab = 'tests';
    window.scrollTo(0, 0);
    return render();
  }
  if (d.trfilter) {
    TRN.filter = TRN.filter === d.trfilter ? '' : d.trfilter;
    return render();
  }
  if (d.trday) return trSidework(b.closest('[data-trlive]'), d.trday);
  const a = d.tr;
  if (/^g(all|open|back|mark|finish)$/.test(a || '')) return gradeAction(a, d, b);
  try {
    if (a === 'recipeok') {
      b.disabled = true;
      await trCall('recipeAck', { ids: TRN.home.alerts.map((c) => c.id) });
      TRN.home.alerts = [];
      if (data.trBadge) data.trBadge.recipes = 0;
      toast('Thanks!');
    } else if (a === 'manprev') {
      TRN.at = Math.max(0, TRN.at - 1);
      window.scrollTo(0, 0);
    } else if (a === 'mannext') {
      const P = trPages(),
        p = P[TRN.at];
      if (p.kind === 'sec') trManMark(p.id);
      if (TRN.at < P.length - 1) TRN.at++;
      window.scrollTo(0, 0);
    } else if (a === 'ans') {
      const P = trPages(),
        p = P[TRN.at],
        q = TRN.man.chapters[p.ci].check[+d.q],
        ck = TRN.checks[p.id],
        s = ck[d.q] || (ck[d.q] = { tried: {} });
      s.tried[d.o] = true;
      if (+d.o === q.a) {
        s.right = true;
        s.no = false;
      } else s.no = true;
      if (TRN.man.chapters[p.ci].check.every((_, qi) => ck[qi] && ck[qi].right)) trManMark(p.id);
    } else if (a === 'manack') {
      b.disabled = true;
      const r = await trCall('manualAck', { agree: $('#trackok').checked, signature: trv('tracknm') });
      TRN.man.status.acked = r.acked;
      if (TRN.home) TRN.home.manual.acked = r.acked;
      if (data.trBadge) data.trBadge.manual = 0;
      toast('Signed. Thank you!');
    } else if (a === 'doc') {
      TRN.doc = { id: d.id };
      TRN.edit = null;
      TRN.pgset = false;
      TRN.pgco = '';
      TRN.sub = 'res';
      if (tab !== 'tests') tab = 'tests'; // opened from Search on another tab
      TRN.jump = d.i ? Number(d.i) : null;
      if (TRN.res && Date.now() - (TRN.resAt || 0) > 60000) trLoadRes(); // the wording being signed has to be the latest
      window.scrollTo(0, 0);
    } else if (a === 'doclink') {
      const l = (data.links || []).find((x) => x.id === d.id);
      if (l) l.file ? openPdf(l.id) : window.open(l.url, '_blank', 'noopener');
      return;
    } else if (a === 'pgset') {
      TRN.pgset = true;
      render();
      const el = $('#pgwho');
      if (el) el.scrollIntoView({ block: 'center' });
      return;
    } else if (a === 'pgcancel') {
      TRN.pgset = false;
    } else if (a === 'pgco') {
      TRN.pgco = TRN.pgco === d.id ? '' : d.id;
    } else if (/^pg(sign|save|start|resign|cosign|area|off)$/.test(a)) {
      const r = TRN.res.resources.find((x) => x.id === TRN.doc.id),
        S = r.sign;
      let call = 'pageSetup',
        args = { page: r.title, mode: a.slice(2) },
        said = 'Saved';
      if (a === 'pgsign') {
        if (!$('#pgok').checked) return toast('Check the box to agree');
        if (!trv('pgname').trim()) return toast('Type your full name to sign');
        call = 'pageSign';
        args = { page: r.title, version: S.version, textId: S.textId, agree: true, signature: trv('pgname') };
        said = 'Signed. Thank you!';
      } else if (a === 'pgcosign') {
        if (!trv('pgconame').trim()) return toast('Type your full name to sign');
        call = 'pageCosign';
        args = { id: d.id, signature: trv('pgconame') };
        said = 'Signed';
      } else if (a === 'pgarea') {
        const v = prompt(S.area + ' (for example: ordering, training, checklists)', d.was || '');
        if (v === null) return;
        call = 'pageArea';
        args = { id: d.id, area: v };
      } else if (a === 'pgsave') Object.assign(args, { who: trv('pgwho'), cosign: $('#pgco').checked ? '1' : '', skip: trv('pgskip'), area: trv('pgarea') });
      else if (a === 'pgstart') {
        if (!confirm('Start signing? ' + (S.people || []).length + ' people will see “' + r.title + '” and be asked to sign it.')) return;
        said = 'Open for signing';
      } else if (a === 'pgoff') {
        if (!confirm('Stop asking for signatures on “' + r.title + '”? The page stays, and signatures already given stay on file.')) return;
        said = 'Stopped asking for signatures';
      } else if (a === 'pgresign') {
        if (!confirm('Ask everyone to read and sign “' + r.title + '” again? Earlier signatures stay on file.')) return;
        said = 'Everyone will be asked to sign again';
      }
      b.disabled = true;
      pgGot(await trCall(call, args));
      TRN.pgset = false;
      TRN.pgco = '';
      toast(said);
    } else if (a === 'resback') {
      TRN.doc = null;
      TRN.edit = null;
    } else if (a === 'secedit' || a === 'secadd') {
      const r = TRN.res.resources.find((x) => x.id === TRN.doc.id),
        s = a === 'secedit' ? r.src[Number(d.i)] : null;
      TRN.edit = s ? { i: Number(d.i), title: s.title, text: s.text } : { i: 'new', title: '', text: '' };
      render();
      const el = $('#trsec' + (s ? d.i : 'new'));
      if (el) el.scrollIntoView({ block: 'start' });
      return;
    } else if (a === 'seccancel') {
      TRN.edit = null;
    } else if (a === 'secsave' || a === 'sechide') {
      const r = TRN.res.resources.find((x) => x.id === TRN.doc.id),
        e = TRN.edit,
        s = e.i === 'new' ? null : r.src[e.i];
      if (a === 'sechide' && !confirm('Hide this section? It stays in the sheet with Active off, so you can bring it back there.')) return;
      if (a === 'secsave' && !String(e.title).trim()) return toast('Give the section a title');
      b.disabled = true;
      TRN.res = await trCall('resEdit', { mode: a === 'sechide' ? 'hide' : s ? 'save' : 'add', page: r.title, row: s && s.row, section: s && s.title, title: e.title, text: e.text });
      TRN.idx = null;
      TRN.edit = null;
      stashPut('trres', TRN.res);
      toast(a === 'sechide' ? 'Section hidden' : 'Saved');
    } else if (a === 'jump') {
      const s = $('#trsec' + d.i);
      if (s) s.scrollIntoView({ behavior: 'smooth' });
      return;
    } else if (a === 'sign') {
      if (!confirm('Sign this as received?')) return;
      b.disabled = true;
      await trCall('sign', { id: d.id, comment: ($('[data-trcomment="' + d.id + '"]') || {}).value || '' });
      toast('Signed.');
      await trLoadHome(true);
    } else if (a === 'food') {
      if (!$('#trfc').files.length) return toast('Attach your certificate');
      b.disabled = true;
      b.textContent = 'Uploading…';
      const [f, r] = await Promise.all([trFile($('#trfc')), trFile($('#trfr'))]);
      const out = await trCall('food', { file: f, receipt: r, expires: trv('trfe'), cost: trv('trfp') });
      toast(out.amount ? '$' + out.amount.toFixed(2) + ' will be on payroll for ' + out.period : 'Uploaded. Thank you!');
      await trLoadHome(true);
    } else if (a === 'concern') {
      if (!trv('trcx').trim()) return toast('Describe what happened');
      if (!confirm('Submit this report privately?')) return;
      b.disabled = true;
      const r = await trCall('form', { type: 'concern', data: { kind: trv('trck'), involved: trv('trci'), date: trv('trcd'), where: trv('trcw'), details: trv('trcx'), witnesses: trv('trcv'), before: trv('trcb'), involvesManager: $('#trcm').checked } });
      alert(r.msg);
      if (r.ok) ['trci', 'trcd', 'trcw', 'trcx', 'trcv', 'trcb'].forEach((i) => ($('#' + i).value = ''));
      b.disabled = false;
      return;
    } else if (a === 'leadreport') {
      b.disabled = true;
      const r = await trCall('form', { type: 'leadreport', data: { category: trv('trlt'), about: trv('trla'), date: trv('trld'), policy: trv('trlp'), details: trv('trlw'), action: trv('trlx') } });
      toast(r.msg);
      ['trla', 'trld', 'trlp', 'trlw', 'trlx'].forEach((i) => ($('#' + i).value = ''));
      b.disabled = false;
      return;
    } else if (a === 'writeup') {
      if (!confirm('Save this write-up to ' + trv('trwe') + "'s HR folder?")) return;
      b.disabled = true;
      const r = await trCall('form', { type: 'corrective', data: { employee: trv('trwe'), step: trv('trws'), date: trv('trwd'), policy: trv('trwp'), details: trv('trww'), prior: trv('trwr'), expect: trv('trwx'), consequence: trv('trwc'), probation: trv('trwb') } });
      toast(r.msg);
      ['trwe', 'trwd', 'trwp', 'trww', 'trwr', 'trwx', 'trwc', 'trwb'].forEach((i) => ($('#' + i).value = ''));
      b.disabled = false;
      return;
    } else if (a === 'ackprof' && Number(data.version) >= 5.51) {
      sheet = { kind: 'ackprof', who: d.who, busy: false };
      render();
      return;
    } else if (a === 'ackprof') {
      const note = prompt('Acknowledge ' + d.who + "'s Level II proficiency? This makes them eligible for the raise.\n\nWhat did you observe? (optional)", '');
      if (note === null) return;
      b.disabled = true;
      await trCall('ackProf', { who: d.who, note });
      toast('Acknowledged');
      TRN.dash = null;
    } else if (a === 'void') {
      if (!confirm("Void this reimbursement so it doesn't go on payroll?")) return;
      await trCall('voidReimb', { id: d.id });
      TRN.dash = null;
    } else return;
  } catch (err) {
    b.disabled = false;
    if (a === 'food') b.textContent = 'Upload';
    if (a === 'pgsign') trLoadRes(); // most likely the page changed: show the new wording
    toast(err.message);
    return;
  }
  render();
});

/* ----- Monthly evaluations (server 5.62+, Evals.gs). Leads and managers score each barista 1–5; a manager shares the result.
   A barista's phone is only ever sent an overall score, where to improve and a note. ----- */
const EV = { d: null, at: 0, busy: false, err: '', who: '', s: {}, well: '', improve: '', month: '', person: '', focus: null, note: '', edit: '', part: '' };
const evCan = () => !!data && !shop() && Number(data.version) >= 5.62 && on('evals') && (mgr() || !!((data.trBadge || {}).evals || {}).on);
const evB = () => (data && data.trBadge && data.trBadge.evals) || {};
const evN = () => (lead() ? (evB().todo || 0) + (evB().review || 0) : 0) + (evB().fresh ? 1 : 0);
/** The list of items for the person being scored: Leads have their own (server 5.72+). */
const evIt = () => (((EV.d.list || []).find((x) => x.name === EV.who) || {}).lead ? EV.d.leadItems : EV.d.items);
const evMonth = (m, short) => new Date(m + '-15T12:00:00').toLocaleDateString(undefined, short ? { month: 'short' } : { month: 'long', year: 'numeric' });
const evDay = (d) => new Date(d + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const evGrade = (n) => ((EV.d.grades || []).find((g) => n >= g[0]) || ['', ''])[1];
const EV_NUM = ['', 'Needs a plan now', 'Below standard', 'Meets standard', 'Above standard', 'Outstanding'];
const evHere = () => (tab === 'more' || tab === 'mgr') && moreView === 'evals';
const evDraftKey = () => stashKey('evdraft:' + EV.d.now.month + ':' + EV.who);
function evGot(d) {
  EV.d = d;
  EV.at = Date.now();
  EV.err = '';
  if (data.trBadge && data.trBadge.evals && d.list) data.trBadge.evals.todo = d.list.filter((x) => !x.done && !x.locked).length;
}
async function evLoad(force) {
  if (EV.busy || (!force && EV.d && Date.now() - EV.at < 60000)) return;
  EV.busy = true;
  try {
    evGot(await post({ fn: 'evals', token: TOKEN, call: 'home', args: {} }));
  } catch (e) {
    EV.err = String(e.message || e) === 'timeout' ? 'That took too long – try again' : String(e.message || e);
    EV.at = Date.now();
  }
  EV.busy = false;
  if (evHere() && !(EV.who && EV.d)) render(); // never redraw under someone who's scoring
}
const evCall = async (call, args) => evGot(await post({ fn: 'evals', token: TOKEN, call, args }));
const evRubric = (x) => `<div class="evrub"><div><b>5</b>${esc(x.five)}</div><div><b>3</b>${esc(x.three)}</div><div><b>1</b>${esc(x.one)}</div></div>`;
function viewEvals() {
  if (EV.uid !== data.me.id) Object.assign(EV, { uid: data.me.id, d: null, at: 0, who: '', person: '', edit: '', part: '', month: '', focus: null, note: '', saw: false }); // someone else signed in on this phone
  setTimeout(() => evLoad(), 0);
  const D = EV.d,
    top = back() + '<h1>' + (lead() ? 'Evaluations' : 'My evaluations') + '</h1>';
  if (!D) return top + `<div class="card"><div class="empty">${EV.err ? esc(EV.err) : 'Loading…'}</div></div>`;
  if (EV.who && D.now && (D.list || []).some((x) => x.name === EV.who)) return evForm();
  if (EV.person && mgr()) return evPerson();
  if (EV.edit && mgr()) return evItemForm();
  if (!lead()) return top + evMineView();
  if (!mgr() && evB().fresh && !EV.saw) EV.part = 'mine';
  const tabs = [D.now && D.scorer && ['score', 'To score', (D.list || []).filter((x) => !x.done && !x.locked).length], mgr() && ['results', 'Results', evB().review || 0], mgr() && ['setup', 'Setup'], !mgr() && D.leadItems && ['mine', 'Mine', evB().fresh ? 1 : 0], ['how', 'How it works']].filter(Boolean);
  if (!tabs.some((t) => t[0] === EV.part)) EV.part = mgr() && !D.start ? 'setup' : tabs[0][0];
  const body = { score: evListView, results: evResultsView, setup: evSetupView, mine: evMineView, how: evHowView }[EV.part]();
  return top + (D.start || mgr() ? `<div class="seg pgseg">${tabs.map(([k, n, c]) => `<button type="button" data-ev="part" data-k="${k}" aria-pressed="${EV.part === k}">${n}${c ? ' ' + c : ''}</button>`).join('')}</div>` : '') + body;
}
function evListView() {
  const D = EV.d,
    L = D.list || [],
    left = L.filter((x) => !x.done && !x.locked).length;
  return `<div class="card"><div class="row"><div class="txt"><b>${evMonth(D.now.month)}</b><div class="sub">${left ? left + ' of ' + L.length + ' left · ' : 'All done · '}due ${evDay(D.now.due)}</div><div class="progress" style="margin-top:8px"><i style="width:${L.length ? Math.round(((L.length - left) / L.length) * 100) : 0}%"></i></div></div>${D.now.late && left ? '<span class="pill warn">Late</span>' : ''}</div></div>
    <div class="card">${L.map((x) => {
      const inner = `<div class="txt"><b>${esc(x.name)}</b>${x.lead ? ' <span class="pill">Lead</span>' : ''}<div class="sub">${x.none ? "Didn't work with them enough" : x.done ? 'Your score: ' + x.avg.toFixed(2) : x.locked ? 'Already shared' : 'Not scored yet'}</div></div>${x.done ? '<span class="pill ok">Done</span>' : ''}`;
      return x.locked ? `<div class="row">${inner}</div>` : rowBtn(`data-ev="open" data-who="${esc(x.name)}"`, inner + '<span>›</span>');
    }).join('') || '<div class="empty">Nobody to score clocked in this month.</div>'}</div>
    <p class="sub">Score what you saw this month, not who you like. Your scores go to the manager. Baristas never see them, or who gave them.${mgr() && D.leadItems ? ' Leads have their own list of items, and only managers score them.' : ''}</p>`;
}
function evForm() {
  const D = EV.d,
    I = evIt(),
    n = I.filter((x) => EV.s[x.id]).length;
  let cat = '';
  return `<button class="btn sm" data-ev="close" style="margin-bottom:6px">‹ Evaluations</button><h1>${esc(EV.who)}</h1>
    <p class="sub">${evMonth(D.now.month)} · <span id="evn">${n} of ${I.length} scored</span></p>
    <div class="card evkey"><div class="row"><div class="txt sub">${[5, 4, 3, 2, 1].map((k) => `<b>${k}</b> ${EV_NUM[k]}`).join(' · ')}<br>A 3 is a solid month. Save 5s for work you'd show a new hire.</div></div></div>
    ${I.map((x) => {
      const head = x.cat !== cat ? `<h2>${esc((cat = x.cat))}</h2>` : '';
      return `${head}<div class="card evitem"><b>${esc(x.name)}</b>
        <div class="evnums" role="group" aria-label="${esc(x.name)}">${[1, 2, 3, 4, 5].map((k) => `<button type="button" data-ev="rate" data-id="${esc(x.id)}" data-n="${k}" aria-pressed="${EV.s[x.id] === k}" aria-label="${k}, ${EV_NUM[k]}">${k}</button>`).join('')}</div>
        <details><summary>What 5, 3 and 1 look like</summary>${evRubric(x)}</details></div>`;
    }).join('')}
    <h2>Notes for the manager</h2><div class="card"><form class="stack" onsubmit="return false">
      <label class="f">One thing they can improve<textarea id="evimp" rows="3" maxlength="1000" placeholder="Be specific: what you saw, and what better looks like">${esc(EV.improve)}</textarea></label>
      <label class="f">What they're doing well (optional)<textarea id="evwell" rows="2" maxlength="1000">${esc(EV.well)}</textarea></label>
      <button class="btn go" data-ev="save">Save evaluation</button><button class="btn sm" data-ev="none">I didn't work with them enough this month</button></form></div>`;
}
function evMineView() {
  const D = EV.d,
    M = D.mine || [];
  if (!D.start && !M.length) return '<div class="card"><div class="empty">Evaluations haven\'t started yet.</div></div>';
  const c = M[0];
  if (c && !c.seen && !EV.saw) {
    EV.saw = true;
    if (data.trBadge && data.trBadge.evals) data.trBadge.evals.fresh = '';
    post({ fn: 'evals', token: TOKEN, call: 'seen', args: { month: c.month } }).catch(() => {});
  }
  return `${
    c
      ? `<div class="card evscore"><div class="sub">${evMonth(c.month)}</div><div class="evbig">${c.score.toFixed(2)}<small> of 5</small></div><b>${esc(c.grade)}</b></div>
    <h2>Where to improve</h2><div class="card">${c.focus.map((f) => `<div class="row"><div class="txt"><b>${esc(f.name)}</b><div class="sub">What great looks like: ${esc(f.five)}</div></div></div>`).join('')}</div>
    ${c.note ? `<h2>From your manager</h2><div class="card"><div class="row"><div class="txt">${esc(c.note).replace(/\n/g, '<br>')}</div></div></div>` : ''}
    ${M.length > 1 ? `<h2>Earlier months</h2><div class="card">${M.slice(1).map((x) => `<div class="row"><div class="txt"><b>${evMonth(x.month)}</b><div class="sub">${esc(x.grade)} · worked on: ${x.focus.map((f) => esc(f.name)).join(', ')}</div></div><b>${x.score.toFixed(2)}</b></div>`).join('')}</div>` : ''}`
      : '<div class="card"><div class="empty">Your first evaluation shows here once your manager shares it.</div></div>'
  }${evHowView(lead())}`;
}
/** forLead: how a Lead is scored, instead of how baristas are. */
function evHowView(forLead) {
  const D = EV.d,
    I = forLead ? D.leadItems : D.items,
    G = D.grades;
  let cat = '';
  return `<h2>How it works</h2><div class="card"><div class="row"><div class="txt">${forLead ? `Every month, managers score each Lead from 1 to 5 on the ${I.length} items below, which come from the Lead Expectations. You get one overall number and what to work on next. Other Leads don't see it.` : `Every month, Leads and managers score each barista from 1 to 5 on the ${I.length} items below. Everyone's scores count equally and are averaged into one number. The manager shares that number and what to work on next.`}</div></div>
    ${G.map((g, i) => `<div class="row"><div class="txt"><b>${esc(g[1])}</b></div><span class="sub">${i ? (g[0] || 1).toFixed(2) + ' – ' + (G[i - 1][0] - 0.01).toFixed(2) : g[0].toFixed(2) + ' – 5.00'}</span></div>`).join('')}</div>
    ${I.map((x) => `${x.cat !== cat ? `<h2>${esc((cat = x.cat))}</h2>` : ''}<div class="card evitem"><b>${esc(x.name)}</b>${evRubric(x)}</div>`).join('')}`;
}
function evResultsView() {
  const D = EV.d,
    ms = D.months || [],
    m = ms.find((x) => x.month === EV.month) || ms[0];
  if (!m) return '<div class="card"><div class="empty">Results show here once someone has been scored.</div></div>';
  EV.month = m.month;
  return `${ms.length > 1 ? `<div class="card"><form class="stack" onsubmit="return false"><label class="f">Month<select data-evmonth>${ms.map((x) => `<option value="${x.month}" ${x.month === m.month ? 'selected' : ''}>${evMonth(x.month)}</option>`).join('')}</select></label></form></div>` : `<h2>${evMonth(m.month)}</h2>`}
    <div class="card">${m.people.map((p) => rowBtn(`data-ev="person" data-who="${esc(p.name)}"`, `<div class="txt"><b>${esc(p.name)}</b>${p.lead ? ' <span class="pill">Lead</span>' : ''}<div class="sub">${p.n ? esc(evGrade(p.score)) + ' · ' + p.n + ' evaluation' + (p.n > 1 ? 's' : '') : 'Not scored yet'}${p.waiting.length ? ' · waiting on ' + p.waiting.map((w) => esc(first(w))).join(', ') : ''}</div></div>${p.n ? `<b>${p.score.toFixed(2)}</b>` : ''}${p.shared ? '<span class="pill ok">Shared</span>' : p.n && !p.waiting.length ? '<span class="pill warn">Review</span>' : ''}<span>›</span>`)).join('') || '<div class="empty">Nobody yet.</div>'}</div>
    <p class="sub">Only managers see this page. Nobody sees their own result until you share it.</p>`;
}
function evPerson() {
  const D = EV.d,
    m = D.months.find((x) => x.month === EV.month),
    p = m && m.people.find((x) => x.name === EV.person);
  if (!p) return ((EV.person = ''), viewEvals());
  const ids = Object.keys(p.items).sort((a, b) => p.items[a] - p.items[b]);
  if (!EV.focus) EV.focus = p.shared ? p.shared.focus : ids.slice(0, 2);
  const hist = D.months.map((x) => [x.month, x.people.find((y) => y.name === p.name)]).filter((x) => x[1] && x[1].n);
  return `<button class="btn sm" data-ev="unperson" style="margin-bottom:6px">‹ Results</button><h1>${esc(p.name)}</h1>
    <div class="card evscore"><div class="sub">${evMonth(m.month)}</div>${p.n ? `<div class="evbig">${p.score.toFixed(2)}<small> of 5</small></div><b>${esc(evGrade(p.score))}</b><div class="sub">${p.std ? 'Meets the badge standard' : 'Below the badge standard (4.00 overall, no item under 3' + (p.lead ? ')' : ', two evaluators)')}</div>` : '<b>Not scored yet</b>'}${p.waiting.length ? `<div class="sub">Waiting on ${p.waiting.map(esc).join(', ')}</div>` : ''}</div>
    ${p.n ? `<h2>Item averages</h2><div class="card">${ids.map((k) => `<div class="row"><div class="txt"><b>${esc(D.names[k] || k)}</b><div class="sub">${p.evals.map((e) => esc(first(e.by)) + ' ' + (e.s[k] || '–')).join(' · ')}</div></div><b>${p.items[k].toFixed(2)}</b></div>`).join('')}</div>
    <h2>Notes</h2><div class="card">${p.evals.map((e) => `<div class="row"><div class="txt"><b>${esc(e.by)} · ${e.avg.toFixed(2)}</b><div class="sub">Improve: ${esc(e.improve)}${e.well ? '<br>Doing well: ' + esc(e.well) : ''}</div></div></div>`).join('')}</div>` : ''}
    ${p.shared
      ? `<h2>What ${esc(first(p.name))} sees</h2><div class="card"><div class="row"><div class="txt"><b>${p.shared.score.toFixed(2)} · ${esc(evGrade(p.shared.score))}</b><div class="sub">Improve: ${p.shared.focus.map((k) => esc(D.names[k] || k)).join(', ')}${p.shared.note ? '<br>' + esc(p.shared.note) : ''}</div><div class="sub">Shared by ${esc(first(p.shared.by))} ${esc(p.shared.at)}${p.shared.seen ? ' · seen' : ' · not opened yet'}</div></div></div></div>`
      : p.n
        ? `<h2>Share with ${esc(first(p.name))}</h2><div class="card"><form class="stack" onsubmit="return false">${p.n === 1 && !p.lead ? '<div class="hint" style="margin:0">Only one person has scored them, so this score is really that person\'s. Two or more is fairer.</div>' : ''}
      <div class="sub">They'll see ${p.score.toFixed(2)}, the grade, the places you tick and your note. Nothing else.</div>
      <div class="f"><span>Where to improve (up to 4, lowest first)</span>${ids.map((k) => `<label class="trcheck" style="margin:6px 0"><input type="checkbox" data-evfocus="${esc(k)}" ${EV.focus.indexOf(k) >= 0 ? 'checked' : ''}> ${esc(D.names[k] || k)}</label>`).join('')}</div>
      <label class="f">Note to ${esc(first(p.name))} (optional)<textarea id="evnote" rows="4" maxlength="1500" placeholder="In your own words, so it doesn't point to who said what">${esc(EV.note)}</textarea></label>
      <button class="btn go" data-ev="share">Share with ${esc(first(p.name))}</button></form></div>`
        : ''}
    ${hist.length > 1 ? `<h2>By month</h2><div class="card">${hist.map(([k, x]) => `<div class="row"><div class="txt"><b>${evMonth(k)}</b><div class="sub">${esc(evGrade(x.score))}</div></div>${x.std ? '<span class="pill ok">Badge standard</span>' : ''}<b>${x.score.toFixed(2)}</b></div>`).join('')}</div>` : ''}`;
}
function evSetupView() {
  const D = EV.d,
    S = D.setup,
    t = T(),
    cur = t.slice(0, 7),
    next = new Date(Date.UTC(+cur.slice(0, 4), +cur.slice(5, 7), 1)).toISOString().slice(0, 7),
    tick = (k, l) => l.map((p) => `<label class="trcheck row" style="cursor:pointer"><input type="checkbox" data-evwho="${k}" value="${esc(p.name)}" ${p.on ? 'checked' : ''}> ${esc(p.name)}</label>`).join('') || '<div class="empty">Nobody yet.</div>';
  const list = (I) => {
    let cat = '';
    return I.map((x) => `${x.cat !== cat ? `<h2>${esc((cat = x.cat))}</h2>` : ''}<div class="card evitem"><div style="display:flex;justify-content:space-between;gap:12px"><b>${esc(x.name)}</b><button class="lnk" data-ev="edit" data-id="${esc(x.id)}">Edit</button></div>${evRubric(x)}</div>`).join('');
  };
  if (!D.leadItems || !EV.set) EV.set = 'staff';
  return `${D.start ? `<div class="card"><div class="row"><div class="txt"><b>Running since ${evMonth(D.start)}</b><div class="sub">Opens on the ${D.openDay}th, due the ${D.dueDay}th of the next month. Leads and managers get a notification each time.</div></div><button class="btn sm" data-ev="stop">Stop</button></div></div>`
    : `<div class="card"><div class="row"><div class="txt"><b>Not started</b><div class="sub">Only managers can see this. Check the items and names below, then pick the first month. Scoring opens on the ${D.openDay}th and is due the ${D.dueDay}th.</div></div></div><form class="stack" onsubmit="return false"><div class="btns">${[cur, next].map((m) => `<button class="btn ${m === next ? 'go' : ''}" data-ev="start" data-m="${m}">Start with ${evMonth(m, true)}</button>`).join('')}</div></form></div>`}
    <h2>Who scores</h2><div class="card">${tick('noEval', S.evaluators)}</div>
    <h2>Who gets scored</h2><div class="card">${tick('noScore', S.baristas)}</div>${S.leads ? `<h2>Leads who get scored</h2><div class="card">${tick('noScore', S.leads)}</div>` : ''}<p class="sub">Anyone who didn't clock in that month is skipped automatically.</p>
    ${D.leadItems ? `<h2>What they're scored on</h2><div class="seg pgseg">${[['staff', 'Baristas'], ['lead', 'Leads']].map(([k, n]) => `<button type="button" data-ev="set" data-k="${k}" aria-pressed="${EV.set === k}">${n}</button>`).join('')}</div>` : ''}
    ${list(EV.set === 'lead' ? D.leadItems : D.items)}
    <div class="btns"><button class="btn sm" data-ev="edit" data-id="new">+ Add an item</button></div>`;
}
function evItemForm() {
  const x = EV.d.items.concat(EV.d.leadItems || []).find((i) => i.id === EV.edit) || { cat: '', name: '', five: '', three: '', one: '' },
    f = (id, l, v, rows) => `<label class="f">${l}${rows ? `<textarea id="${id}" rows="3" maxlength="300">${esc(v)}</textarea>` : `<input id="${id}" maxlength="80" value="${esc(v)}">`}</label>`;
  return `<button class="btn sm" data-ev="unedit" style="margin-bottom:6px">‹ Setup</button><h1>${EV.edit === 'new' ? 'New item' : 'Edit item'}${EV.set === 'lead' ? ' for Leads' : ''}</h1><div class="card"><form class="stack" onsubmit="return false">${f('evcat', 'Category', x.cat)}${f('evname', 'Item', x.name)}${f('ev5', 'What a 5 looks like', x.five, 1)}${f('ev3', 'What a 3 looks like', x.three, 1)}${f('ev1', 'What a 1 looks like', x.one, 1)}
    <div class="btns"><button class="btn go" data-ev="saveitem">Save</button>${EV.edit === 'new' ? '' : '<button class="btn sm" data-ev="hideitem">Remove</button>'}</div></form></div>`;
}
/** What's typed so far stays on the phone until it's saved, so a call or a rush doesn't lose it. */
function evDraft() {
  if ($('#evimp')) EV.improve = $('#evimp').value;
  if ($('#evwell')) EV.well = $('#evwell').value;
  save(evDraftKey(), JSON.stringify({ s: EV.s, improve: EV.improve, well: EV.well }));
}
document.addEventListener('input', (e) => {
  if (/^ev(imp|well)$/.test(e.target.id || '')) evDraft();
  if (e.target.id === 'evnote') EV.note = e.target.value;
});
document.addEventListener('change', async (e) => {
  const d = e.target.dataset || {};
  if (e.target.matches && e.target.matches('[data-evmonth]')) {
    EV.month = e.target.value;
    render();
  }
  if (d.evfocus) {
    const on_ = EV.focus.filter((k) => k !== d.evfocus);
    if (e.target.checked && on_.length >= 4) {
      e.target.checked = false;
      return toast('Four at most – pick what matters most');
    }
    EV.focus = e.target.checked ? on_.concat(d.evfocus) : on_;
  }
  if (d.evwho) {
    const off = [...document.querySelectorAll(`[data-evwho="${d.evwho}"]`)].filter((x) => !x.checked).map((x) => x.value);
    try {
      await evCall('setup', { [d.evwho]: off });
      toast('Saved');
    } catch (err) {
      e.target.checked = !e.target.checked;
      toast(String(err.message || err));
    }
  }
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-ev]');
  if (!b) return;
  const d = b.dataset,
    a = d.ev,
    D = EV.d,
    go = () => {
      window.scrollTo(0, 0);
      render();
    };
  if (a === 'rate') {
    EV.s[d.id] = Number(d.n);
    b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $('#evn').textContent = evIt().filter((x) => EV.s[x.id]).length + ' of ' + evIt().length + ' scored';
    return evDraft();
  }
  if (a === 'part') return (EV.part = d.k), go();
  if (a === 'set') return (EV.set = d.k), render();
  if (a === 'open') {
    const x = D.list.find((p) => p.name === d.who);
    let k = null;
    EV.who = d.who;
    try {
      k = JSON.parse(load(evDraftKey()) || 'null');
    } catch (_) {}
    Object.assign(EV, { s: Object.assign({}, x.s, k && k.s), improve: k ? k.improve : x.none ? '' : x.improve, well: k ? k.well : x.well });
    return go();
  }
  if (a === 'close') return (EV.who = ''), go();
  if (a === 'person') return Object.assign(EV, { person: d.who, focus: null, note: '' }), go();
  if (a === 'unperson') return (EV.person = ''), go();
  if (a === 'edit') return (EV.edit = d.id), go();
  if (a === 'unedit') return (EV.edit = ''), go();
  let call = '',
    args = {},
    said = 'Saved';
  if (a === 'save' || a === 'none') {
    evDraft();
    if (a === 'save') {
      const miss = evIt().find((x) => !EV.s[x.id]);
      if (miss) {
        toast('Still to score: ' + miss.name);
        const el = document.querySelector(`[data-ev="rate"][data-id="${miss.id}"]`);
        return el && el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      if (!EV.improve.trim()) return $('#evimp').focus(), toast('Write one thing they can improve');
    } else if (!confirm("Skip " + first(EV.who) + " this month? Only do this if you really didn't work with them.")) return;
    call = 'save';
    args = { month: D.now.month, who: EV.who, s: EV.s, improve: EV.improve, well: EV.well, none: a === 'none' ? '1' : '' };
  } else if (a === 'share') {
    if (!EV.focus.length) return toast('Tick at least one place to improve');
    if (!confirm('Share with ' + EV.person + '? They get a notification, and scores for this month are locked.')) return;
    call = 'share';
    args = { month: EV.month, who: EV.person, focus: EV.focus, note: EV.note };
    said = 'Shared';
  } else if (a === 'start') {
    if (!confirm('Start with ' + evMonth(d.m) + '? Leads will see Evaluations, and everyone will see how they’re scored.')) return;
    call = 'setup';
    args = { start: d.m };
    said = 'Started';
  } else if (a === 'stop') {
    if (!confirm('Stop evaluations? Everything already saved stays.')) return;
    call = 'setup';
    args = { start: '' };
    said = 'Stopped';
  } else if (a === 'saveitem' || a === 'hideitem') {
    if (a === 'hideitem' && !confirm('Remove this item from new evaluations?')) return;
    call = 'item';
    args = { mode: a === 'hideitem' ? 'hide' : 'save', lead: EV.set === 'lead' ? '1' : '', id: EV.edit === 'new' ? '' : EV.edit, cat: trv('evcat'), name: trv('evname'), five: trv('ev5'), three: trv('ev3'), one: trv('ev1') };
  } else return;
  b.disabled = true;
  try {
    await evCall(call, args);
    if (call === 'save') {
      save(evDraftKey(), null);
      EV.who = '';
    }
    if (call === 'share' && evB().review) evB().review--;
    if (call === 'item') EV.edit = '';
    toast(said);
    go();
  } catch (err) {
    b.disabled = false;
    toast(String(err.message || err) === 'timeout' ? 'That took too long – check it saved' : String(err.message || err));
  }
});

/* ----- The barista path (server 5.63+, Levels.gs): Senior Barista, Mentor Barista, Coffee Specialist and Coffee Master. Managers award levels; once a
   manager shows it to the team, everyone sees the ladder and where they stand. ----- */
const LVP = { d: null, at: 0, busy: false, err: '', uid: '', who: '', ticks: {}, part: '', raise: null, step: '' };
const lvCan = () => !!data && !shop() && Number(data.version) >= 5.63 && on('levels') && !ro() && (mgr() || !!(data.trBadge && data.trBadge.path));
const lvHere = () => (tab === 'more' || tab === 'mgr') && moreView === 'path';
async function lvLoad() {
  if (LVP.busy || (LVP.d && Date.now() - LVP.at < 60000)) return;
  LVP.busy = true;
  try {
    LVP.d = await trCall('path');
    LVP.err = '';
  } catch (e) {
    LVP.err = e.message === 'timeout' ? 'That took too long – try again' : e.message;
  }
  LVP.at = Date.now();
  LVP.busy = false;
  if (lvHere() && !LVP.who) render();
}
const lvChecks = (p) =>
  p.checks.map((c) => `<div class="row"><span class="fwchk ${c.ok ? '' : 'todo'}" aria-hidden="true">${c.ok ? '✓' : ''}</span><div class="txt"><b>${esc(c.label)}</b>${c.now ? `<div class="sub">${esc(c.now)}</div>` : ''}</div><span class="sub">${c.ok ? 'Done' : 'Not yet'}</span></div>`).join('');
const lvLadderHtml = (D) =>
  `<h2>The path</h2>${D.ladder.map((L) => `<div class="card evitem"><div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline"><b>${esc(L.name)}${L.sub ? ` <span class="sub">${esc(L.sub)}</span>` : ''}</b>${L.raise ? `<span class="pill ${/\+/.test(L.raise) ? 'ok' : 'mute'}">${esc(L.raise)}</span>` : ''}</div>${L.pay ? `<div class="sub" style="margin-top:4px">${esc(L.pay)}</div>` : ''}<ul class="lvneeds">${L.needs.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>`).join('')}${D.ladder.some((L) => L.pay) ? '<p class="sub">Totals are hourly pay before tips, counting up from the starting wage. Anyone already paid above a total gets the title only.</p>' : ''}<p class="sub">${esc(D.standard)}</p>`;
function viewPath() {
  if (LVP.uid !== data.meId && LVP.uid !== data.me.id) Object.assign(LVP, { uid: data.me.id, d: null, at: 0, who: '', part: '' });
  setTimeout(lvLoad, 0);
  const D = LVP.d,
    top = back() + `<h1>${mgr() ? 'Levels' : 'My path'}</h1>`;
  if (!D) return top + `<div class="card"><div class="empty">${LVP.err ? esc(LVP.err) : 'Loading…'}</div></div>`;
  if (!mgr()) {
    if (!D.on) return top + '<div class="card"><div class="empty">Nothing here yet.</div></div>';
    const p = D.me;
    return `${top}${p ? `<div class="card evscore"><div class="sub">You are</div><div class="evbig" style="font-size:2.1rem">${esc(p.level.label)}</div>${p.level.also ? `<b>${esc(p.level.also)}</b>` : ''}</div>
      ${p.next ? `<h2>Next: ${esc(p.next.name)}</h2><div class="card">${lvChecks(p)}${p.manual.map((m) => `<div class="row"><span class="fwchk ${m.done ? '' : 'todo'}" aria-hidden="true">${m.done ? '✓' : ''}</span><div class="txt"><b>${esc(m.label)}</b><div class="sub">${m.done ? 'Done' : m.trainee ? 'You’re coaching ' + esc(m.trainee) : m.date ? 'Planned for ' + evDay(m.date) : 'Your manager sets this up with you'}</div></div></div>`).join('')}</div>` : ''}` : ''}${lvLadderHtml(D)}`;
  }
  if (LVP.who) return lvAwardView();
  const tr_ = !!D.todo, // the tracker needs server 5.67
    tabs = [...(tr_ ? [['track', 'Coming up']] : []), ['team', 'Team'], ['path', 'The path'], ['setup', 'Setup']];
  if (!LVP.part) LVP.part = tr_ ? 'track' : 'team';
  const rank = (p) => p.checks.filter((c) => c.ok).length / (p.checks.length || 1),
    body =
      LVP.part === 'track'
        ? lvTrackView()
        : LVP.part === 'path'
        ? lvLadderHtml(D)
        : LVP.part === 'setup'
          ? `<div class="card"><div class="row"><div class="txt"><b>${D.on ? 'The team can see the path' : 'Only managers can see this'}</b><div class="sub">${D.on ? 'Baristas and Leads have a My path page with the ladder, the raises and where they stand.' : 'Read “The path” first. Showing it gives every barista and Lead a My path page with the ladder, the raises and where they stand.'}</div></div></div><form class="stack" onsubmit="return false"><button class="btn ${D.on ? '' : 'go'}" data-lv="show" data-to="${D.on ? '' : '1'}">${D.on ? 'Hide it from the team' : 'Show it to the team'}</button></form></div>
      <h2>Pay scale</h2><div class="card"><form class="stack" onsubmit="return false"><label class="f">Hourly wage at Junior Barista, Level I ($)<input id="lvbase" inputmode="decimal" value="${D.base ? D.base.toFixed(2) : ''}" placeholder="10.00"></label><div class="sub">Used for the totals on the path, which the team sees once it's shown. Also used to spot people already paid above the scale, so an award starts as title only for them.</div>${D.max ? `<label class="f">Lead maximum ($)<input id="lvmax" inputmode="decimal" value="${D.max.toFixed(2)}"></label><div class="sub">Level raises stop here for a Lead.</div>` : ''}<button class="btn go" data-lv="base">Save</button></form></div>`
          : `<div class="card">${D.team.slice().sort((a, b) => b.have - a.have || rank(b) - rank(a) || a.name.localeCompare(b.name)).map((p) => {
              const n = p.checks.filter((c) => !c.ok).length;
              return p.next ? rowBtn(`data-lv="open" data-who="${esc(p.name)}"`, `<div class="txt"><b>${esc(p.name)}</b>${levelPill(p.name)}<div class="sub">Next: ${esc(p.next.name)} · ${n ? n + ' thing' + (n > 1 ? 's' : '') + ' to go' : 'ready for you to confirm'}</div></div>${n ? '' : '<span class="pill warn">Review</span>'}<span>›</span>`) : `<div class="row"><div class="txt"><b>${esc(p.name)}</b>${levelPill(p.name)}<div class="sub">Top of the path</div></div></div>`;
            }).join('') || '<div class="empty">Nobody yet.</div>'}</div>`;
  return `${top}<div class="seg pgseg">${tabs.map(([k, n]) => `<button type="button" data-lv="part" data-k="${k}" aria-pressed="${LVP.part === k}">${n}</button>`).join('')}</div>${body}`;
}
/* The promotion tracker (server 5.67+, Promo.gs): who's coming up, what a manager still has to set up, and each step's plan and result. */
const lvStatus = (p) =>
  p.status === 'ready' ? '<span class="pill ok">Ready</span>' : p.status === 'confirm' ? '<span class="pill warn">Needs you</span>' : p.status === 'soon' ? '<span class="pill">Coming up</span>' : '';
const lvTracked = (p) => p.next && p.status && (p.role === 'Staff' ? !/^(T|L1|L2P)$/.test(p.level.code) : p.track);
const lvWhen = (p) => (p.status === 'ready' ? 'Everything is met' : p.status === 'confirm' ? 'Only your part is left' : p.when ? 'Earliest ' + evDay(p.when) + (p.when.slice(0, 4) !== LVP.d.today.slice(0, 4) ? ', ' + p.when.slice(0, 4) : '') : 'No date yet');
/** One dot per monthly evaluation: filled = at standard. */
const lvDots = (p) =>
  p.size
    ? `<div class="lvdots" aria-label="${p.recent.filter((r) => r.std).length} of ${p.size} recent evaluations at standard">${p.recent.map((r) => `<i class="${r.std ? 'ok' : 'no'}" title="${evMonth(r.month)}: ${r.credit ? 'credited' : r.score.toFixed(2)}">${evMonth(r.month, true)[0]}</i>`).join('')}${Array(Math.max(0, p.size - p.recent.length)).fill('<i></i>').join('')}</div>`
    : '';
function lvTrackView() {
  const D = LVP.d,
    L = D.team.filter(lvTracked).sort((a, b) => ['ready', 'confirm', 'soon', 'later'].indexOf(a.status) - ['ready', 'confirm', 'soon', 'later'].indexOf(b.status) || (a.when || '9').localeCompare(b.when || '9'));
  return `${D.started ? '' : '<div class="hint">Dates start once monthly evaluations do. Start them in Evaluations › Setup. Until then you won\'t get promotion notifications.</div>'}
    ${D.todo.length ? `<h2>For you to do</h2><div class="card">${D.todo.map((t) => rowBtn(`data-lv="open" data-who="${esc(t.who)}"${t.id ? ` data-step="${t.id}"` : ''}`, `<span class="fydot ${t.kind === 'setup' ? '' : 'warn'}" aria-hidden="true"></span><div class="txt"><b>${esc(t.text)}</b><div class="sub">${esc(t.sub)}</div></div><span>›</span>`)).join('')}</div>` : ''}
    <h2>Coming up</h2><div class="card">${L.map((p) => {
      const miss = p.checks.filter((c) => !c.ok && c.test).map((c) => c.label);
      return rowBtn(`data-lv="open" data-who="${esc(p.name)}"`, `<div class="txt"><b>${esc(p.name)}</b> ${levelPill(p.name)}<div class="sub">${esc(p.next.name)} · ${lvWhen(p)}${miss.length ? ' · needs ' + esc(miss.join(', ')) : ''}</div>${lvDots(p)}</div>${lvStatus(p)}<span>›</span>`);
    }).join('') || '<div class="empty">Nobody is at Level II yet.</div>'}</div>
    ${(() => {
      const B = D.team.filter((p) => p.basic).sort((a, b) => b.ack - a.ack || b.next.i - a.next.i || a.name.localeCompare(b.name));
      return B.length
        ? `<h2>Working toward Level I and II</h2><div class="card">${B.map((p) => rowBtn(`data-lv="open" data-who="${esc(p.name)}"`, `<div class="txt"><b>${esc(p.name)}</b> ${levelPill(p.name)}<div class="sub">Next: ${esc(p.next.name)} · ${p.ack ? 'both tests passed, needs a sign-off on shift' : 'needs ' + esc(p.checks.filter((c) => !c.ok && !/signs off/.test(c.label)).map((c) => c.label.replace(/^Pass the /, '')).join(', '))}</div></div>${p.ack ? '<span class="pill warn">Needs you</span>' : ''}<span>›</span>`)).join('')}</div>`
        : '';
    })()}
    <p class="sub">Dates assume every evaluation from here on is at standard. Managers ticked under Evaluations › Setup › Who scores get a notification when someone is coming up, when there's something to set up, and when someone is ready.</p>`;
}
const lvCal = (title, date) => {
  const n = new Date(Date.parse(date + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10);
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + date.replace(/-/g, '') + '/' + n.replace(/-/g, '');
};
/** One hand-done step: tick it off, or plan it and record the result. */
function lvStepCard(p, m) {
  const f = esc(first(p.name)),
    open = LVP.step === m.id,
    state = m.done ? (m.trainee ? esc(first(m.trainee)) + ' made Level II' : m.result ? 'Passed: ' + esc(m.result) : 'Done') : m.trainee ? 'Coaching ' + esc(m.trainee) + ' · ' + esc(m.traineeLevel) : m.failed ? 'Not passed (' + esc(m.result) + '). Plan another try' : m.date ? (m.overdue ? 'Was planned for ' : 'Planned for ') + evDay(m.date) : 'Not set up yet';
  const team = LVP.d.team.filter((x) => x.role === 'Staff' && x.name !== p.name && /^(T|L1|L2P)$/.test(x.level.code));
  const body = !open
    ? ''
    : `<form class="stack" onsubmit="return false"><ul class="lvneeds" style="margin:0">${m.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
      ${m.id === 'coach'
        ? `<label class="f">Who will ${f} coach?<select id="lvtrainee"><option value="">Pick someone</option>${team.map((x) => `<option value="${esc(x.name)}" ${x.name === m.trainee ? 'selected' : ''}>${esc(x.name)} · ${esc(x.level.label)}</option>`).join('')}</select></label>${team.length ? '' : '<div class="sub">Nobody is below Level II right now. Come back when you hire, or mark it done if they already coached someone.</div>'}
        <div class="btns"><button class="btn go" data-lv="plan" data-step="coach">Save</button><button class="btn sm" data-lv="result" data-step="coach">They already did this</button></div>`
        : `<label class="f">Date<input id="lvdate" type="date" min="${esc(LVP.d.today)}" value="${esc(m.date && !m.failed && !m.overdue ? m.date : m.suggest)}"></label>
        <div class="btns"><button class="btn ${m.planned ? '' : 'go'}" data-lv="plan" data-step="${m.id}">${m.planned ? 'Change the date' : 'Plan it'}</button>${m.planned ? `<a class="btn sm" target="_blank" rel="noopener" href="${esc(lvCal(first(p.name) + ': ' + m.short, m.date))}">Add to calendar</a>` : ''}</div>
        ${m.planned && m.id === 'taste' ? (m.key ? `<div class="lvkey"><b>Answer key (managers only)</b><ol>${m.key.cups.map((c) => `<li>${esc(c.name)}${c.notes ? `<div class="sub">${esc(c.notes)}</div>` : ''}</li>`).join('')}</ol><b>Names to give ${f}</b><div class="sub">${m.key.names.map(esc).join(' · ')}</div><button class="btn sm" data-lv="plan" data-step="taste" data-shuffle="1" style="margin-top:10px">Pick different coffees</button></div>` : '<div class="sub">The coffee lineup couldn\'t be read, so pick four coffees and two extra names yourself.</div>') : ''}
        ${m.planned ? `<label class="f">${m.id === 'taste' ? 'How many did they get right? (0–4)' : 'Score (%)'}<input id="lvscore" inputmode="numeric" maxlength="5"></label><button class="btn go" data-lv="result" data-step="${m.id}">Save the result</button>` : ''}`}</form>`;
  return `<div class="card" id="lvstep-${m.id}"><div class="row"><label class="trcheck" style="flex:1;cursor:pointer"><input type="checkbox" data-lvtick="${esc(m.id)}" ${LVP.ticks[m.id] ? 'checked' : ''} ${m.done ? 'disabled' : ''}><span class="txt"><b>${esc(m.label)}</b><span class="sub" style="display:block">${state}</span></span></label>${m.done ? '<span class="pill ok">Done</span>' : `<button class="btn sm" data-lv="step" data-step="${m.id}" aria-expanded="${open}">${open ? 'Close' : m.planned ? 'Open' : 'Set up'}</button>`}</div>${body}</div>`;
}
/** What the scale says someone should earn before this raise; 0 when there's no starting wage to go by. */
const lvScale = (p) => (LVP.d.base ? LVP.d.base + LVP.d.l2 + LVP.d.raises.slice(0, p.next.i).reduce((a, b) => a + b, 0) : 0);
function lvAwardView() {
  const D = LVP.d,
    p = D.team.find((x) => x.name === LVP.who);
  if (!p || !p.next) return ((LVP.who = ''), viewPath());
  if (p.basic)
    // Level I and II: nothing to award here, the tests and the sign-off do it
    return `<button class="btn sm" data-lv="close" style="margin-bottom:6px">‹ Levels</button><h1>${esc(p.next.name)} · ${esc(first(p.name))}</h1><div class="card">${lvChecks(p)}</div>
    ${p.ack && can('train') ? `<div class="btns"><button class="btn go" data-tr="ackprof" data-who="${esc(p.name)}">Sign off Level II</button></div><p class="sub">You can set the raise in the same step.</p>` : `<p class="sub">${p.next.i === -2 ? 'This finishes by itself when they pass the test.' : 'Once both tests are passed, a Lead or manager signs off their proficiency on shift.'}</p>`}`;
  const L = p.next,
    f = esc(first(p.name)),
    isLead = p.role === 'Lead',
    max = isLead ? D.max || 0 : 0,
    to = Math.round((max ? Math.min(max, p.wage + L.raise) : p.wage + L.raise) * 100) / 100,
    above = isLead ? !!max && p.wage >= max - 0.001 : !!lvScale(p) && p.wage > lvScale(p) + 0.001, // Leads: at the top of the scale
    left = p.checks.filter((c) => !c.ok).length;
  if (LVP.raise === null) LVP.raise = !above && p.wage > 0;
  return `<button class="btn sm" data-lv="close" style="margin-bottom:6px">‹ Levels</button><h1>${esc(L.name)} · ${f}</h1>
    ${p.status && (p.role === 'Staff' || p.track) ? `<p class="sub" style="margin:0 4px 8px">${lvWhen(p)}${p.block.length && p.status !== 'confirm' ? ' · waiting on: ' + esc(p.block.join(', ')) : ''}</p>` : ''}
    <div class="card">${lvChecks(p)}${p.recent && p.size ? `<div class="row"><div class="txt"><div class="sub">Monthly evaluations (filled = at standard)</div>${lvDots(p)}</div></div>` : ''}</div>
    ${p.manual.length ? `<h2>Your part</h2>${p.manual.map((m) => (m.how ? lvStepCard(p, m) : `<div class="card"><label class="trcheck row" style="cursor:pointer"><input type="checkbox" data-lvtick="${esc(m.id)}" ${LVP.ticks[m.id] ? 'checked' : ''}> ${esc(m.label)}</label></div>`)).join('')}` : ''}
    <h2>Award</h2><div class="card"><form class="stack" onsubmit="return false">
      ${isLead && above ? `<div class="sub">${f} is at the Lead maximum (${money(max, true)}/hr), so this is title only.</div>` : p.wage ? `<label class="trcheck"><input type="checkbox" id="lvraise" ${LVP.raise ? 'checked' : ''}> Give the raise: ${money(p.wage, true)} to ${money(to, true)}/hr</label><div class="sub">${above ? `${f} is already paid above the scale, so this starts as title only.` : isLead ? (max && to < p.wage + L.raise - 0.001 ? `This stops at the Lead maximum, ${money(max, true)}/hr.` : 'Leads get level raises too' + (max ? ', up to ' + money(max, true) + '/hr.' : '.')) : 'Turn this off for anyone already paid above the scale: title only.'} It applies to the whole pay period that's still open.</div>` : `<div class="sub">No wage on file for ${f}, so this is title only. Set it in Team first to give the raise.</div>`}
      <label class="f">Note for the record${left ? ' (needed: not everything is met)' : ' (optional)'}<textarea id="lvnote" rows="2" maxlength="500"></textarea></label>
      ${can('news') && on('news') ? `<label class="trcheck"><input type="checkbox" id="lvnews"> Announce it to the whole team</label><div id="lvnewsbox" hidden class="stack" style="padding:0;display:none"><label class="f">Title<input id="lvtitle" maxlength="150" value="${esc('🎉 ' + first(p.name) + ' made ' + L.name + '!')}"></label><label class="f">Message<textarea id="lvmsg" rows="3" maxlength="3000">${esc(first(p.name) + ' is now a ' + L.name + ' (' + L.sub + '). Give them a high five next time you see them!')}</textarea></label></div>` : ''}
      <button class="btn go" data-lv="award">Award ${esc(L.name)}</button></form></div>`;
}
document.addEventListener('change', (e) => {
  const d = e.target.dataset || {};
  if (d.lvtick) LVP.ticks[d.lvtick] = e.target.checked;
  if (e.target.id === 'lvraise') LVP.raise = e.target.checked;
  if (e.target.id === 'lvnews') {
    $('#lvnewsbox').hidden = !e.target.checked;
    $('#lvnewsbox').style.display = e.target.checked ? 'grid' : 'none';
  }
  // Team › Edit: making a barista a Lead adds the Lead raise to the wage box, where it can still be changed before saving
  const f = e.target.name === 'role' && e.target.closest('form[data-form=user]'),
    up = data && data.trBadge && data.trBadge.leadRaise;
  if (f && f.dataset.id && up) {
    const u = (data.users || []).find((x) => x.id === f.dataset.id),
      w = f.elements.namedItem('wage');
    if (u && u.role === 'Staff' && Number(u.wage) && w) {
      const to = (Number(u.wage) + up).toFixed(2);
      if (e.target.value === 'Lead') {
        w.value = to;
        toast('Lead raise added: ' + money(Number(to), true) + '/hr');
      } else if (w.value === to) w.value = Number(u.wage).toFixed(2);
    }
  }
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-lv]');
  if (!b) return;
  const d = b.dataset,
    a = d.lv,
    go = () => {
      window.scrollTo(0, 0);
      render();
    };
  if (a === 'part') return (LVP.part = d.k), go();
  const doneTicks = (n) => Object.fromEntries((((LVP.d.team.find((x) => x.name === n) || {}).manual) || []).filter((m) => m.done).map((m) => [m.id, true]));
  if (a === 'open') {
    Object.assign(LVP, { who: d.who, ticks: doneTicks(d.who), raise: null, step: d.step || '' });
    go();
    const el = d.step && $('#lvstep-' + d.step);
    if (el) el.scrollIntoView({ block: 'center' });
    return;
  }
  if (a === 'step') return (LVP.step = LVP.step === d.step ? '' : d.step), render();
  if (a === 'close') return (LVP.who = ''), go();
  let call = 'pathSetup',
    args = {},
    said = 'Saved';
  if (a === 'plan' || a === 'result') {
    const p = LVP.d.team.find((x) => x.name === LVP.who);
    call = 'levelStep';
    args = { who: p.name, level: p.next.i, step: d.step, mode: a };
    if (a === 'plan' && d.step === 'coach') {
      if (!trv('lvtrainee')) return toast('Pick who they will coach');
      args.trainee = trv('lvtrainee');
    } else if (a === 'plan') Object.assign(args, { date: trv('lvdate'), shuffle: d.shuffle || '' });
    else if (d.step === 'coach') {
      if (!confirm('Mark coaching as done for ' + p.name + '?')) return;
    } else if (!trv('lvscore').trim()) return $('#lvscore').focus(), toast('Put the result first');
    else args.score = trv('lvscore').replace('%', '').trim();
    said = a === 'plan' ? (d.shuffle ? 'New coffees picked' : 'Planned') : 'Result saved';
  } else if (a === 'show') {
    if (d.to && !confirm('Show the path to the team? Every barista and Lead will see the levels, the raises and where they stand.')) return;
    args = { on: d.to };
    said = d.to ? 'The team can see it now' : 'Hidden';
  } else if (a === 'base') args = Object.assign({ base: trv('lvbase') }, $('#lvmax') && Number(trv('lvmax')) !== LVP.d.max ? { max: trv('lvmax') } : {});
  else if (a === 'award') {
    const p = LVP.d.team.find((x) => x.name === LVP.who),
      raise = !!($('#lvraise') && $('#lvraise').checked),
      news = !!($('#lvnews') && $('#lvnews').checked),
      open = p.checks.some((c) => !c.ok) || p.manual.some((m) => !LVP.ticks[m.id]);
    if (open && !trv('lvnote').trim()) return $('#lvnote').focus(), toast('Not everything is met. Say why in the note.');
    if (!confirm('Award ' + p.next.name + ' to ' + p.name + (raise ? ' with the raise' : ', title only') + '? They get a notification' + (news ? ', and the team gets the announcement' : '') + '.')) return;
    call = 'award';
    args = { who: p.name, level: p.next.i, manual: Object.keys(LVP.ticks).filter((k) => LVP.ticks[k]), note: trv('lvnote'), raise: raise ? '1' : '', announce: news ? '1' : '', title: trv('lvtitle'), message: trv('lvmsg') };
    said = 'Awarded';
  } else return;
  b.disabled = true;
  try {
    LVP.d = await trCall(call, args);
    LVP.at = Date.now();
    if (data.trBadge) {
      data.trBadge.path = LVP.d.on;
      if (LVP.d.todo) data.trBadge.promo = LVP.d.started ? LVP.d.todo : [];
    }
    if (call === 'levelStep') {
      Object.assign(LVP.ticks, doneTicks(LVP.who));
      toast(said);
      return render();
    }
    if (call === 'award') {
      LVP.who = '';
      TRN.dash = null;
      refresh();
    }
    toast(said);
    go();
  } catch (err) {
    b.disabled = false;
    toast(err.message === 'timeout' ? 'That took too long – check it saved' : err.message);
  }
});

/* Managers: who has passed which test. ✓ passed · … waiting to be scored · ✗ taken, not passed yet · – not taken. */
let tpFilter = '';
function teamProgress(T) {
  const short = (n) =>
    n
      .replace(/^Barista\s+/i, '')
      .replace(/\s*\(.*?\)\s*/g, ' ')
      .replace(/\s+-\s+.*$/, '')
      .trim();
  const people = T.people
    .filter((u) => u.role !== 'Manager' || Object.keys(u.r).length)
    .filter((u) => !tpFilter || (tpFilter === 'staff' ? u.role === 'Staff' : u.role === 'Lead'));
  const cell = (u, t) => {
    const x = u.r[t];
    if (!x) return '<td class="tp none" aria-label="Not taken">–</td>';
    const when = x.at ? shortDay(ymdOf(new Date(x.at))) : '',
      sc = x.score !== '' ? x.score + (x.outOf ? '/' + x.outOf : '') : '';
    const tip =
      (x.s === 'pass' ? 'Passed' : x.s === 'wait' ? 'Waiting to be scored' : 'Not passed yet') +
      (sc ? ' · ' + sc : '') +
      (when ? ' · ' + when : '') +
      (x.tries > 1 ? ' · ' + x.tries + ' tries' : '');
    return `<td class="tp ${x.s}"><button class="tpb" data-tptip="${esc(u.name.split(' ')[0] + ' – ' + t + ': ' + tip)}" title="${esc(tip)}" aria-label="${esc(t + ': ' + tip)}">${x.s === 'pass' ? '✓' : x.s === 'wait' ? '…' : '✗'}${x.s !== 'pass' && sc ? `<small>${esc(sc)}</small>` : ''}</button></td>`;
  };
  const passedN = (t) => T.people.filter((u) => u.r[t] && u.r[t].s === 'pass').length;
  return `<h2>Team progress</h2>
    <div class="card"><div class="row" style="flex-wrap:wrap;gap:6px"><span class="sub" style="flex:1;min-width:160px">✓ passed · … waiting to be scored · ✗ not passed yet · – not taken. Tap a mark for the score and date.</span>
      ${[
        ['', 'Everyone'],
        ['staff', 'Staff'],
        ['lead', 'Leads'],
      ]
        .map(([k, l]) => `<button class="btn sm ${tpFilter === k ? 'go' : ''}" data-tpfilter="${k}">${l}</button>`)
        .join('')}</div>
    <div class="tpwrap"><table class="tpgrid"><thead><tr><th scope="col">Name</th>${T.tests.map((t) => `<th scope="col" title="${esc(t)}">${esc(short(t))}<small>${passedN(t)} passed</small></th>`).join('')}</tr></thead>
      <tbody>${people.map((u) => `<tr><th scope="row">${esc(u.name)}${u.role !== 'Staff' ? `<small>${esc(u.role)}</small>` : ''}</th>${T.tests.map((t) => cell(u, t)).join('')}</tr>`).join('') || `<tr><td colspan="${T.tests.length + 1}" class="empty">Nobody here.</td></tr>`}</tbody></table></div>
    ${T.unmatched && T.unmatched.length ? `<div class="row"><div class="sub">Results under names that don't match anyone in the app: ${esc(T.unmatched.join(', '))}. Fix the name in the results sheet or in Users to count them.</div></div>` : ''}</div>`;
}
const accSummary = (t) =>
  [
    t.who === 'Only people picked'
      ? 'Only: ' + (t.allow.length ? t.allow.map(first).join(', ') : 'nobody yet')
      : 'Shown to ' + t.who.toLowerCase(),
    t.need ? 'after ' + t.need : '',
    t.who !== 'Only people picked' && t.allow.length ? 'also ' + t.allow.map(first).join(', ') : '',
    t.block.length ? 'not ' + t.block.map(first).join(', ') : '',
  ]
    .filter(Boolean)
    .join(' · ');
/* ===== Written tests (Lead): managers grade them here, question by question (server 5.36+) ===== */
const G_MARKS = [['DN', 'Does not meet'], ['NI', 'Needs improvement'], ['MS', 'Meets'], ['EX', 'Exceeds']];
const gradeOn = () => mgr() && Number(data && data.version) >= 5.36;
async function gradeLoadList() {
  if (TRN.gbusy) return;
  TRN.gbusy = true;
  try {
    TRN.glist = (await trCall('gradeList')).subs;
    TRN.glistAt = Date.now();
  } catch (e) {
    TRN.glist = TRN.glist || [];
    TRN.gerr = e.message;
  }
  TRN.gbusy = false;
  if (tab === 'tests') render();
}
function gradeCard() {
  if (!gradeOn()) return '';
  if (!TRN.glist || Date.now() - (TRN.glistAt || 0) > 120000) gradeLoadList();
  const L = TRN.glist;
  if (!L) return '<h2>Written tests</h2><div class="card"><div class="empty">Loading…</div></div>';
  const wait = L.filter((x) => x.wait),
    done = L.filter((x) => !x.wait).slice(0, TRN.gall ? 99 : 3);
  const row = (x) =>
    rowBtn(`data-tr="gopen" data-id="${esc(x.id)}"`, `<div class="txt"><b>${esc(x.name)}</b><div class="sub">${esc(x.test)} · ${x.at && /^\d{4}-/.test(x.at) ? shortDay(ymdOf(new Date(x.at))) : esc(x.at)}</div></div>${x.wait ? '<span class="pill warn">Needs grading</span>' : `<span class="pill ${/^pass$/i.test(x.result) ? 'ok' : ''}">${esc(x.result || 'Graded')}${x.count && /^\d/.test(x.count) ? ' ' + esc(x.count) : ''}</span>`}<span>›</span>`);
  return `<h2>Written tests${wait.length ? ' · ' + wait.length + ' to grade' : ''}</h2><div class="card">${
    wait.map(row).join('') || `<div class="empty">${TRN.gerr && !L.length ? esc(TRN.gerr) : 'Nothing waiting to be graded.'}</div>`
  }${done.length ? done.map(row).join('') : ''}${!TRN.gall && L.filter((x) => !x.wait).length > 3 ? '<div class="row"><button class="btn sm" data-tr="gall">Show all graded</button></div>' : ''}</div>`;
}
/** Tally of the marks so far against the pass rule. */
function gradeTally(G) {
  const m = G.qs.map((q) => q.mark),
    n = m.length,
    ok = m.filter((x) => x === 'MS' || x === 'EX').length,
    left = m.filter((x) => !x).length,
    bad = G.rule.critical.filter((q) => m[q - 1] === 'DN');
  const state = bad.length ? 'fail' : ok >= G.rule.need ? (left ? 'on' : 'pass') : ok + left < G.rule.need ? 'fail' : left ? 'open' : 'fail';
  return { n, ok, left, bad, state };
}
function gradeBar(G) {
  const t = gradeTally(G);
  const msg =
    t.bad.length
      ? `Not a pass: Does not meet on Q${t.bad.join(', Q')}`
      : t.state === 'pass'
        ? 'Pass'
        : t.state === 'on'
          ? 'Passing so far'
          : t.state === 'fail'
            ? `Not a pass: ${t.ok} at Meets or higher, needs ${G.rule.need}`
            : `Needs ${G.rule.need - t.ok} more at Meets or higher`;
  return `<div class="gbar" id="gbar"><div><b>${t.ok}/${t.n}</b> at Meets or higher · ${t.n - t.left} of ${t.n} graded</div><span class="pill ${t.state === 'pass' || t.state === 'on' ? 'ok' : t.state === 'fail' ? 'warn' : 'mute'}">${esc(msg)}</span></div>`;
}
function gradeView() {
  const G = TRN.g;
  if (G.loading) return '<button class="btn sm" data-tr="gback">‹ Written tests</button><div class="card" style="margin-top:10px"><div class="empty">Opening…</div></div>';
  const crit = G.rule.critical;
  const q = (x, i) => `<div class="card gq" id="gq${i}"><div class="row" style="display:block">
      <div class="sub">Question ${i + 1} of ${G.qs.length}${crit.indexOf(i + 1) >= 0 ? ' · <b style="color:var(--warn)">Must not be "Does not meet"</b>' : ''}</div>
      <b class="gqt">${esc(x.q)}</b>
      <div class="gans">${esc(x.a) || '<span class="sub">No answer</span>'}</div>
      ${x.rub ? `<details class="grub"><summary>Rubric</summary><p><b>A strong answer covers:</b> ${esc(x.rub.strong)}</p><p><b>Red flags:</b> ${esc(x.rub.red)}</p></details>` : ''}
      <div class="gmarks" role="group" aria-label="Mark for question ${i + 1}">${G_MARKS.map(([k, l]) => `<button type="button" class="gm gm-${k}" data-tr="gmark" data-q="${i}" data-m="${k}" aria-pressed="${x.mark === k}">${l}</button>`).join('')}</div>
      <textarea class="gnote" name="g${i}" data-gnote="${i}" rows="1" placeholder="Note (optional)" maxlength="1000">${esc(x.note)}</textarea>
    </div></div>`;
  const t = gradeTally(G);
  return `<div class="gwrap"><button class="btn sm" data-tr="gback">‹ Written tests</button>
    <h2 style="margin-top:12px">${esc(G.name)}</h2><p class="sub" style="margin:0 0 8px">${esc(G.test)} · submitted ${G.at && /^\d{4}-/.test(G.at) ? shortDay(ymdOf(new Date(G.at))) : esc(G.at)}${G.graded ? ` · graded${G.by ? ' by ' + esc(first(G.by)) : ''}: ${esc(G.result)} ${esc(G.count)}` : ''}</p>
    <p class="sub" style="margin:0 0 8px">Pass: Meets or higher on ${G.rule.need} of ${G.qs.length}${crit.length ? ', with no "Does not meet" on Q' + crit.join(', Q') : ''}. Marks save as you go.${G.qs.some((x) => x.rub) ? '' : ' Add Settings › Lead scoring rubric to see the rubric under each answer.'}</p>
    ${gradeBar(G)}
    <form data-form="grade" onsubmit="return false">${G.qs.map(q).join('')}
    <h2>Overall notes</h2><div class="card"><div class="row" style="display:block"><textarea class="gnote" name="gall" data-gnote="all" rows="4" maxlength="3000" placeholder="Shown in the results sheet">${esc(G.overall || '')}</textarea></div></div></form>
    <div class="btns" style="margin:12px 0 24px"><button type="button" class="btn go" data-tr="gfinish" ${t.left ? 'disabled' : ''}>${t.left ? `Grade all ${t.n} to finish` : `Finish: record ${t.state === 'pass' ? 'Pass' : 'Not yet'} (${t.ok}/${t.n})`}</button><span class="sub" id="gsaved"></span></div></div>`;
}
let gTimer = 0;
function gradeQueue() {
  clearTimeout(gTimer);
  const s = $('#gsaved');
  if (s) s.textContent = '';
  gTimer = setTimeout(() => gradeSave(false), 1200);
}
async function gradeSave(final) {
  clearTimeout(gTimer);
  gTimer = 0;
  const G = TRN.g;
  if (!G || G.loading) return;
  const r = await trCall('gradeSave', { id: G.id, name: G.name, marks: G.qs.map((x) => x.mark), notes: G.qs.map((x) => x.note), overall: G.overall || '', final: !!final });
  const s = $('#gsaved');
  if (s && !final) s.textContent = 'Saved';
  return r;
}
document.addEventListener('input', (e) => {
  const k = e.target.dataset && e.target.dataset.gnote;
  if (k === undefined || !TRN.g || TRN.g.loading) return;
  if (k === 'all') TRN.g.overall = e.target.value;
  else TRN.g.qs[Number(k)].note = e.target.value;
  gradeQueue();
});
async function gradeAction(a, d, b) {
  if (a === 'gall') {
    TRN.gall = true;
    return render();
  }
  if (a === 'gopen') {
    TRN.g = { loading: true };
    render();
    window.scrollTo(0, 0);
    try {
      TRN.g = await trCall('gradeGet', { id: d.id });
    } catch (e) {
      TRN.g = null;
      toast(e.message);
    }
    return render();
  }
  if (a === 'gback') {
    if (TRN.g && !TRN.g.loading && gTimer) await gradeSave(false).catch((e) => toast('Not saved – ' + e.message));
    TRN.g = null;
    render();
    return window.scrollTo(0, 0);
  }
  if (a === 'gmark') {
    const G = TRN.g,
      x = G.qs[Number(d.q)];
    x.mark = x.mark === d.m ? '' : d.m;
    b.parentNode.querySelectorAll('.gm').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.m === x.mark)));
    const bar = $('#gbar');
    if (bar) bar.outerHTML = gradeBar(G);
    const t = gradeTally(G),
      f = $('[data-tr="gfinish"]');
    if (f) {
      f.disabled = !!t.left;
      f.textContent = t.left ? `Grade all ${t.n} to finish` : `Finish: record ${t.state === 'pass' ? 'Pass' : 'Not yet'} (${t.ok}/${t.n})`;
    }
    gradeQueue();
    return;
  }
  if (a === 'gfinish') {
    const t = gradeTally(TRN.g);
    if (!confirm(`Record ${t.state === 'pass' ? 'Pass' : 'Not yet'} (${t.ok}/${t.n}) for ${TRN.g.name}? It shows on their Training tab.`)) return;
    b.disabled = true;
    try {
      const r = await gradeSave(true);
      toast(`${TRN.g.name}: ${r.pass ? 'Pass' : 'Not yet'} ${r.count}/${r.n}`);
      TRN.g = null;
      TRN.glist = null;
      tdata = null;
      TRN.dash = null;
    } catch (e) {
      b.disabled = false;
      toast(e.message);
      return;
    }
    render();
    return window.scrollTo(0, 0);
  }
}
/* Managers: everyone's test results (pass, score, date, tries) on the Progress tab. The server sends tdata.team to managers only. */
function testResultsCard() {
  if (!mgr()) return '';
  if (!tdata || Date.now() - tAt > 60000) loadTests();
  if (!tdata) return '<h2>Team progress</h2><div class="card"><div class="empty">Loading test results…</div></div>';
  const R = String(tdata.results || '').trim(),
    url = /^https?:\/\//.test(R) ? R : /^[\w-]{25,}$/.test(R) ? 'https://docs.google.com/spreadsheets/d/' + R : '';
  const link = url ? `<div class="card"><a class="row rb" href="${esc(url)}" target="_blank" rel="noopener" style="text-decoration:none"><div class="txt"><b>Open the test results sheet</b><div class="sub">Every submission, with answers</div></div><span>↗</span></a></div>` : '';
  if (!tdata.team || !(tdata.team.tests || []).length)
    return '<h2>Team progress</h2><div class="card"><div class="empty">No test results to show yet. A manager needs Settings › Test results sheet set, and tests listed in the Tests tab.</div></div>' + link;
  return teamProgress(tdata.team) + link;
}
/** Managers: who can take each test – open a test to allow or block people one by one. */
function testAccCard() {
  if (!mgr()) return '';
  if (!tdata || Date.now() - tAt > 60000) loadTests();
  const L = ((tdata && tdata.tests) || []).filter((t) => t.who);
  return `<h2>Test access</h2><div class="card">${
    !tdata
      ? '<div class="empty">Loading…</div>'
      : L.map((t) => rowBtn(`data-testacc="${esc(t.name)}"`, `<div class="txt"><b>${esc(t.name)}</b><div class="sub">${esc(accSummary(t))}</div></div><span class="btn sm">Access</span>`)).join('') ||
        '<div class="empty">No tests in the Tests tab yet.</div>'
  }</div>`;
}
function testAccSheet() {
  const t = ((tdata && tdata.tests) || []).find((x) => x.name === sheet.test);
  if (!t) return '';
  const others = (tdata.tests || []).filter((x) => x.name !== t.name).map((x) => x.name),
    people = (data.people || [])
      .filter((u) => u.role !== 'Manager')
      .map((u) => u.name)
      .sort();
  const st = (n) => (t.block.indexOf(n) >= 0 ? 'block' : t.allow.indexOf(n) >= 0 ? 'allow' : '');
  const def = (n) => {
    const u = (data.people || []).find((x) => x.name === n) || {};
    return t.who === 'Only people picked' || t.who === 'Managers'
      ? 'Hidden'
      : t.who === 'Leads and managers' && u.role !== 'Lead'
        ? 'Hidden'
        : 'Shown';
  };
  return `<div class="sheet" role="dialog" aria-label="Test access"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">${esc(t.name)}</h1><button class="btn sm" data-closesheet>Close</button></div>
    <form class="stack" data-form="testacc" style="padding:0">
      <label class="f">Who sees it<select name="who">${['Everyone', 'Leads and managers', 'Managers', 'Only people picked'].map((w) => `<option ${w === t.who ? 'selected' : ''}>${w}</option>`).join('')}</select></label>
      <label class="f">Must pass first<select name="need"><option value="">Nothing – open right away</option>${others.map((n) => `<option ${n === t.need ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <h2 style="margin:6px 0 0">People</h2><p class="sub" style="margin:0">Allow shows it to someone and lets them skip the "must pass first" step. Block hides it from them. The test pages follow these settings too (within a minute).</p>
      <div class="card">${people.map((n) => `<div class="row"><div class="txt">${esc(n)}<div class="sub">Default: ${def(n)}</div></div><select name="p:${esc(n)}" style="width:auto"><option value="" ${!st(n) ? 'selected' : ''}>Default</option><option value="allow" ${st(n) === 'allow' ? 'selected' : ''}>Allow</option><option value="block" ${st(n) === 'block' ? 'selected' : ''}>Block</option></select></div>`).join('')}</div>
      <button class="btn go">Save</button></form></div></div>`;
}
async function startTest(level) {
  runner = { level, loading: true };
  render();
  try {
    const t = await post({ fn: 'getTest', token: TOKEN, level });
    runner = {
      level,
      t,
      i: 0,
      a: load('pt-test-' + level) ? JSON.parse(load('pt-test-' + level)) : {},
      started: Date.now(),
    };
  } catch (e) {
    runner = null;
    toast(String(e.message || e));
  }
  render();
}
function viewRunner() {
  if (runner.loading) return '<div class="runner"><div class="empty">Opening the test…</div></div>';
  if (runner.done) {
    const d = runner.done;
    return `<div class="runner"><div class="runner-in"><h1>${esc(runner.t.title)}</h1>
      ${runner.t.written ? "<p>Submitted. Your Manager will score it and you'll see the result here.</p>" : `<div class="score ${d.result === 'Pass' ? 'ok' : ''}">${esc(d.score)} / ${esc(d.outOf)}</div><p><b>${d.result === 'Pass' ? 'You passed.' : 'Not yet.'}</b> ${d.result === 'Pass' ? '' : 'You need ' + esc(d.needed) + ' to pass. Review the material and try again.'}</p>${d.missed && d.missed.length ? `<p class="sub">Questions to review: ${d.missed.join(', ')}</p>` : ''}`}
      <button class="btn go" data-closetest style="width:100%">Done</button></div></div>`;
  }
  const t = runner.t,
    q = t.q[runner.i],
    n = t.q.length,
    ans = runner.a[runner.i],
    answered = Object.keys(runner.a).filter((k) => String(runner.a[k]).trim()).length;
  const sec =
    q.s && (runner.i === 0 || t.q[runner.i - 1].s !== q.s)
      ? `<div class="sub" style="margin-bottom:6px">${esc(q.s)}</div>`
      : `<div class="sub" style="margin-bottom:6px">${esc(q.s || '')}</div>`;
  return `<div class="runner"><div class="runner-in">
    <div class="rhead"><button class="btn sm" data-closetest>Close</button><span class="sub">${runner.i + 1} of ${n}</span></div>
    <div class="progress" style="margin:10px 0 16px"><i style="width:${Math.round((answered / n) * 100)}%"></i></div>
    ${sec}<h2 class="q">${esc(q.p)}</h2>
    ${
      t.written
        ? `<textarea data-wans rows="7" placeholder="Type your answer">${esc(ans || '')}</textarea><p class="sub">Saved on this phone as you type.</p>`
        : `<div class="opts">${q.o.map((o, k) => `<button class="opt2 ${ans === o ? 'on' : ''}" data-pick="${k}">${esc(o)}</button>`).join('')}</div>`
    }
    <div class="btns rfoot"><button class="btn" data-tq="-1" ${runner.i === 0 ? 'disabled' : ''}>Back</button>
      ${runner.i < n - 1 ? `<button class="btn go" data-tq="1">Next</button>` : `<button class="btn go" data-submittest ${answered < n ? 'title="Some questions are blank"' : ''}>Submit</button>`}</div>
    ${runner.i === n - 1 && answered < n ? `<p class="sub warn-t">${n - answered} question${n - answered > 1 ? 's are' : ' is'} blank.</p>` : ''}
  </div></div>`;
}
async function submitTest() {
  const t = runner.t,
    answers = t.q.map((_, k) => (runner.a[k] == null ? '' : runner.a[k]));
  if (
    !confirm(answers.some((a) => !String(a).trim()) ? 'Some answers are blank. Submit anyway?' : 'Submit your answers?')
  )
    return;
  runner.sending = true;
  render();
  try {
    const d = await post({ fn: 'submitTest', token: TOKEN, level: runner.level, answers });
    save('pt-test-' + runner.level, null);
    runner.done = d;
    tdata = null;
  } catch (e) {
    toast('Not submitted – ' + String(e.message || e));
  }
  runner.sending = false;
  render();
}
/* ----- team ----- */
const back = (to) =>
  !to && wide() && tab !== 'mgr'
    ? ''
    : `<button class="btn sm" data-more="${to || ''}" style="margin-bottom:6px">‹ ${to ? (to === 'settings' ? 'Settings' : 'Back') : tab === 'mgr' ? tabName() : NL() ? 'Find' : 'More'}</button>`; // desktop: the sidebar is the menu (the Manager tab keeps its own menu)
/** Team › Edit: the clock-in types this person gets on top of their role's list. */
function ctExtraField(u) {
  const sets = data.clockSets || {},
    base = sets[u.role] || sets.Staff || [],
    known = [...new Set([].concat(sets.Staff || [], sets.Lead || [], sets.Manager || [], u.extra || []))],
    can = known.filter((t) => base.indexOf(t) < 0); // extras typed in before show here as boxes too
  return `<div class="f ctextra"><span>Clock-in types</span>
      <span class="sub">As ${esc(u.role.toLowerCase())}: ${esc(base.join(', '))}. Tick any extra ones ${esc(first(u.name))} can also pick.</span>
      <div class="ctchecks">${can
        .map(
          (t) =>
            `<label class="chip"><input type="checkbox" name="extra" value="${esc(t)}" ${(u.extra || []).indexOf(t) >= 0 ? 'checked' : ''}> ${esc(t)}</label>`
        )
        .join('')}</div>
      <input name="extraother" maxlength="120" placeholder="Something else? e.g. Roasting, Catering (commas between)">
    </div>`;
}
/* Manager › Team › a Lead › Permissions: one switch per Lead permission, grouped. Saved as soon as it's flipped. */
let permOpen = '';
function permCard(u) {
  const P = u.perms || {},
    list = leadPermList(),
    groups = [...new Set(list.map((x) => x[3]))];
  const sw = ([k, name, sub]) => {
    const dep = (k === 'schedEdit' && !P.schedView) || (k === 'punches' && !P.timeView);
    return `<div class="row"><div class="txt"><b>${esc(name)}</b>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}${dep ? `<div class="sub">Turns on “${k === 'schedEdit' ? 'See the full schedule' : 'See time sheets'}” too</div>` : ''}</div><button class="tgl" data-perm="${esc(u.id)}" data-key="${k}" aria-pressed="${!!P[k]}" aria-label="${esc(name)} for ${esc(first(u.name))}"><i></i></button></div>`;
  };
  return `<div class="permcard"><p class="sub" style="margin:10px 0 4px">What ${esc(first(u.name))} can do as a Lead. Changes apply on their next refresh (within about a minute).</p>
    ${groups.map((g) => `<h3>${esc(g)}</h3>${list.filter((x) => x[3] === g).map(sw).join('')}`).join('')}
    <div class="btns" style="margin-top:8px"><button class="btn sm" data-permall="${esc(u.id)}" data-to="1">Turn all on</button><button class="btn sm" data-permall="${esc(u.id)}" data-to="0">Turn all off</button></div></div>`;
}
function savePerms(u, P) {
  if (!P.schedView) P.schedEdit = false;
  if (!P.timeView) P.punches = false;
  u.perms = P;
  render();
  act('setPerms', { id: u.id, on: LEAD_PERMS.map((x) => x[0]).filter((k) => P[k]).join(',') });
}
function viewTeam() {
  const us = (data.users || []).slice().sort((a, b) => b.active - a.active || a.name.localeCompare(b.name));
  const added = justAdded && us.find((u) => u.name === justAdded),
    inv = added || (inviteFor && us.find((u) => u.id === inviteFor));
  const addedCard =
    inv && inv.invite
      ? `<div class="hint" id="invite"><b>${added ? esc(inv.name) + ' is on the team.' : 'Invite ' + esc(inv.name)}</b>
      <div class="sub" style="margin:4px 0 8px">${
        inv.joined && !added
          ? `${esc(first(inv.name))} is already set up (code: last 4 digits of their phone). This link lets them set it up again – it changes their code to match the phone they type and signs them out on other phones.`
          : `Send this link. ${esc(first(inv.name))} opens it, adds their phone number and email, and that creates their account – their code is the last 4 digits of their phone.`
      }</div>
      <input class="linkbox" readonly value="${esc(inviteLink(inv))}" aria-label="Invite link" onclick="this.select()">
      <div class="btns" style="margin-top:8px">${navigator.share ? `<button class="btn sm go" data-shareinvite="${esc(inv.id)}">Share…</button>` : ''}<button class="btn sm ${navigator.share ? '' : 'go'}" data-copyinvite="${esc(inv.id)}">Copy</button>
        ${inv.phone ? `<a class="btn sm" href="sms:${esc(inv.phone.replace(/[^\d+]/g, ''))}${isIOS() ? '&' : '?'}body=${encodeURIComponent(inviteText(inv))}">Text it</a>` : ''}
        ${inv.email ? `<a class="btn sm" href="mailto:${esc(inv.email)}?subject=${encodeURIComponent('Your ' + brand().name + ' team app')}&body=${encodeURIComponent(inviteText(inv))}">Email it</a>` : ''}
        <button class="btn sm" data-dismiss>Done</button></div>
      <div class="sub" style="margin-top:6px">Each link works once.</div></div>`
      : inv
        ? `<div class="hint" id="invite"><b>${esc(inv.name)} is on the team.</b> Their invite link appears here once the server is updated (paste the new Code.gs). <button class="btn sm" data-dismiss>Done</button></div>`
        : '';
  const form = (u) => `<form class="stack" data-form="user" ${u ? `data-id="${esc(u.id)}"` : ''}>
      <label class="f">Name<input name="name" maxlength="60" value="${esc(u ? u.name : '')}" placeholder="First and last name"></label>
      <label class="f">Role<select name="role">${(mgr() ? ['Staff', 'Lead', 'Manager'].concat(ro() && !(u && u.role === 'Shop') ? [] : 'Shop') : ['Staff', 'Lead']).map((r) => `<option value="${r}" ${u && u.role === r ? 'selected' : ''}>${r === 'Shop' ? 'Shop iPad (shared device)' : r}</option>`).join('')}</select></label>
      <div class="two"><label class="f">Phone${u ? '' : ' (optional)'}<input name="phone" type="tel" maxlength="40" value="${esc(u ? u.phone : '')}"></label><label class="f">Email${u ? '' : ' (optional)'}<input name="email" type="email" maxlength="120" value="${esc(u ? u.email : '')}"></label></div>
      ${u ? '' : '<p class="sub" style="margin:0">Leave these blank and they\'ll add them from their invite link. Their code is always the last 4 digits of their phone.</p>'}
      ${u && data.clockSets && u.role !== 'Shop' ? ctExtraField(u) : ''}
      <label class="f">Hourly wage ($) – ${mgr() ? 'only managers see this' : 'only managers and Leads with Team access see this'}<input name="wage" inputmode="decimal" maxlength="8" value="${u && u.wage ? Number(u.wage).toFixed(2) : ''}" placeholder="e.g. 15.50"></label>
      <div class="btns"><button class="btn go">${u ? 'Save' : 'Add to the team'}</button>${u ? '<button type="button" class="btn" data-canceledit>Cancel</button>' : ''}</div></form>`;
  const row = (u) =>
    u.locked
      ? `<div class="row" style="display:block;${u.active ? '' : 'opacity:.55'}"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1">${esc(u.name)}</b><span class="pill warn">${esc(u.role)}</span>${u.active ? '' : '<span class="pill mute">Off</span>'}</div><div class="sub">Only a manager can change a manager.</div></div>`
      : editUser === u.id
      ? `<div class="row" style="display:block;padding:0">${form(u)}</div>`
      : `<div class="row" style="display:block;${u.active ? '' : 'opacity:.55'}">
      <div style="display:flex;gap:8px;align-items:center"><b style="flex:1">${esc(u.name)}</b><span class="pill ${u.role === 'Manager' ? 'warn' : u.role === 'Lead' ? 'ok' : 'mute'}">${esc(u.role)}</span>${u.active ? '' : '<span class="pill mute">Off</span>'}${u.active && u.invite && !u.joined ? '<span class="pill warn">Not set up yet</span>' : ''}</div>
      <div class="sub">${u.wage ? money(u.wage, true) + '/h · ' : ''}${u.email ? (u.reminders === 'Off' ? 'Reminders off' : 'Reminders: ' + esc(u.reminders)) : 'No email – no reminders'}</div><div class="sub">${u.phone ? esc(u.phone) + ' · ' : ''}Code ${showCode[u.id] ? `<b>${esc(u.code)}</b>` : '••••'} <button class="btn sm" data-showcode="${esc(u.id)}" style="padding:4px 8px;min-height:0">${showCode[u.id] ? 'Hide' : 'Show'}</button></div>
      <div class="btns" style="margin-top:8px">${u.active ? `<button class="btn sm go" data-invite="${esc(u.id)}">Invite link</button>` : ''}<button class="btn sm" data-edit="${esc(u.id)}">Edit</button><button class="btn sm" data-newcode="${esc(u.id)}" data-name="${esc(u.name)}">New code</button>
        <button class="btn sm" data-active="${esc(u.id)}" data-to="${u.active ? 0 : 1}" data-name="${esc(u.name)}">${u.active ? 'Turn off' : 'Turn on'}</button>${mgr() && u.role === 'Lead' && u.perms ? `<button class="btn sm" data-permopen="${esc(u.id)}" aria-expanded="${permOpen === u.id}">Permissions</button>` : ''}</div>${mgr() && u.role === 'Lead' && u.perms && permOpen === u.id ? permCard(u) : ''}</div>`;
  const TP = phm() ? [['people', 'People'], ['add', 'Add someone'], ['order', 'Schedule order']] : null,
    at = TP && pgAt('team', TP),
    // a phone lists names; a tap opens that person's details and buttons
    slim = (u) => (editUser === u.id || u.locked ? row(u) : `${rowBtn(`data-tmopen="${esc(u.id)}" aria-expanded="${teamOpen === u.id}"${u.active ? '' : ' style="opacity:.55"'}`, `<div class="txt"><b>${esc(u.name)}</b></div><span class="pill ${u.role === 'Manager' ? 'warn' : u.role === 'Lead' ? 'ok' : 'mute'}">${esc(u.role)}</span>${u.active ? (u.invite && !u.joined ? '<span class="pill warn">Not set up</span>' : '') : '<span class="pill mute">Off</span>'}<span>${teamOpen === u.id ? '▾' : '›'}</span>`)}${teamOpen === u.id ? row(u).replace(/<div style="display:flex;gap:8px;align-items:center"><b style="flex:1">.*?<\/div>/, '') : ''}`);
  if (at === 'people') return `${back()}<h1>Team</h1>${pgSeg('team', TP)}${addedCard}<div class="card">${us.map(slim).join('')}</div><p class="sub">Tap a name for their code, invite link and wage. Turning someone off or giving a new code signs them out on every phone right away.</p>`;
  if (at === 'add') return `${back()}<h1>Team</h1>${pgSeg('team', TP)}<div class="card">${form(null)}</div>`;
  return `${back()}<h1>Team</h1>${TP ? pgSeg('team', TP) : `${addedCard}<div class="card">${us.map(row).join('')}</div>
    <h2>Schedule lineup</h2>`}<p class="sub" style="margin:0 4px 8px">Drag ⠿ to set the order people appear on the schedule. Hidden people stay on the team (they can still sign in); they just don't take up a row.</p>
    <div class="card" data-reorder>${lineup()
      .map(
        (u) =>
          `<div class="row" data-rid="${esc(u.id)}"><span class="handle" data-rowdrag aria-label="Drag to reorder ${esc(u.name)}">⠿</span><div class="txt ${shown(u) ? '' : 'muted'}"><b>${esc(u.name)}</b>${levelPill(u.name)}<div class="sub">${esc(u.role)}${shown(u) ? '' : ' · hidden from the schedule'}</div></div><button class="btn sm" data-onsched="${esc(u.id)}" data-to="${shown(u) ? 0 : 1}">${shown(u) ? 'Hide' : 'Show'}</button></div>`
      )
      .join('')}</div>
    ${TP ? '' : `<h2>Add someone</h2><div class="card">${form(null)}</div>
    <p class="sub">Turning someone off or giving a new code signs them out on every phone right away. Everything here is also on the Users tab of the sheet.</p>`}`;
}

/* ---------- Manager tab (managers only): everything only a manager does, in one place – time sheets, payroll, team,
   reports, shop setup. The pages are the same ones More used to hold; they just live here now. ---------- */
const MGR_KEYS = ['sched', 'requests', 'time', 'pay', 'team', 'setup', 'master', 'reports', 'cogs', 'fin', 'books', 'numbers', 'evals', 'path', 'miles'];
// Leads get the Manager tab too, with only the pages their permissions open (the rest stays managers-only)
const MGR_PERM = { sched: 'schedView', requests: 'swaps', time: 'timeView', pay: 'pay', team: 'team', reports: 'reports', cogs: 'cogs', miles: 'miles' };
const mgrCan = (k) => !!data && !shop() && (mgr() || (!!MGR_PERM[k] && !!data.me.perms && can(MGR_PERM[k])));
const mgrTab = () => !!data && !shop() && (mgr() || leadOnly());
// Leads' own tools open in the Lead tab too
const LEAD_KEYS = ['handoffs', 'dialin', 'drawer', 'books', 'evals', 'path'];
const mgrOwns = (k) => mgrTab() && ((MGR_KEYS.indexOf(k) >= 0 && mgrCan(k)) || (leadOnly() && LEAD_KEYS.indexOf(k) >= 0));
const tabName = () => (NL() && !wide() ? (mgr() ? 'Manage' : 'Find') : mgr() ? 'Manager' : 'Lead');
const repCan = () => mgrCan('reports') && Number(data.version) >= 5.28;
const repOn = () => repCan() && on('reports'); // the Reports screen itself (Master admin can turn it off; Financial still runs its reports)
function viewMgr() {
  const views = {
    sched: () => (on('schedule') && mgrCan('sched') ? back() + viewScheduleBuild('') : viewMgrHub()),
    requests: () => (on('requests') ? viewRequests() : viewMgrHub()),
    time: () => (mgrCan('time') || !mgrTab() ? viewTime() : viewMgrHub()),
    pay: () => (payCan() ? viewPay() : viewMgrHub()),
    team: () => (mgrCan('team') ? viewTeam() : viewMgrHub()),
    setup: () => (mgr() ? viewSetup() : viewMgrHub()),
    master: () => (data.master ? viewMaster() : viewMgrHub()),
    reports: () => (repOn() ? viewReports() : viewMgrHub()),
    cogs: () => (cogsCan() ? viewCogs() : viewMgrHub()),
    fin: () => (finCan() ? viewFin() : viewMgrHub()),
    books: () => (qbUse() ? viewBooks() : viewMgrHub()),
    numbers: () => (mgr() ? viewNumbers() : viewMgrHub()),
    miles: () => (mlOn() ? mlView() : viewMgrHub()),
    handoffs: () => (leadOnly() && hoCan() ? viewHandoffs() : viewMgrHub()),
    evals: () => (evCan() ? viewEvals() : viewMgrHub()),
    path: () => (lvCan() ? viewPath() : viewMgrHub()),
    dialin: () => (leadOnly() && dialPage() ? viewDialIn() : viewMgrHub()),
    drawer: () => (leadOnly() && on('drawer') ? viewDrawer() : viewMgrHub()),
  };
  if (!views[moreView]) return viewMgrHub();
  const html = views[moreView](),
    sibs = moreView === 'miles' || (moreView === 'time' && tsPerson) || (moreView === 'setup' && SETUP.tab) || (moreView === 'evals' && (EV.who || EV.person || EV.edit)) || (moreView === 'path' && LVP.who) ? '' : mgrSibs(moreView);
  return sibs ? html.replace('</h1>', () => '</h1>' + sibs) : html;
}
/* ----- Manager pages on a phone (new look): one part of a page at a time instead of one long scroll, and links to the
   related pages under the title. A computer keeps every part side by side or stacked, as before. ----- */
const phm = () => NL() && !wide() && (mgr() || leadOnly());
const PG = {}, // which part of each page is showing: { requests: 'new' }
  pgForms = {},
  PGF = {}; // folded blocks that are open
let schedDow = null, // the day showing on the phone's schedule builder: 0 (Mon) – 6, or null for today
  teamOpen = ''; // the person whose buttons are showing on Team
const pgAt = (page, items) => (items.some((x) => x[0] === PG[page]) ? PG[page] : items[0][0]);
/** The part buttons at the top of a page: items are [key, label, count]. */
const pgSeg = (page, items) =>
  `<div class="seg pgseg">${items.map(([k, n, c]) => `<button type="button" data-pg="${page}|${k}" aria-pressed="${pgAt(page, items) === k}">${n}${c ? ' ' + c : ''}</button>`).join('')}</div>`;
const pgFold = (id, title, body, extra) =>
  `<div class="card pgfold"><div class="row"><button type="button" class="pgfb" data-pgfold="${esc(id)}" aria-expanded="${!!PGF[id]}"><b>${title}</b><span aria-hidden="true">${PGF[id] ? '▾' : '›'}</span></button>${extra || ''}</div>${PGF[id] ? body : ''}</div>`;
/** The Manager pages in groups, for the phone's Manage screen and the links under each page's title. */
function mgrGroups() {
  const pend = (data.requests || []).filter(canDecide).length,
    b = data.trBadge || {};
  return [
    ...(roX() ? [['Roastery', roX().pages()]] : []),
    ['Schedule and time', [
      on('schedule') && mgrCan('sched') && ['sched', 'Schedule', 'schedule', can('schedEdit') ? data.unpublished || 0 : 0],
      on('timeclock') && mgrCan('time') && ['time', 'Time sheets', 'time'],
      on('requests') && mgrCan('requests') && ['requests', 'Requests', 'requests', pend],
    ]],
    ['People', [
      mgrCan('team') && ['team', 'Team', 'mgr'],
      trainAny() && ['training', 'Training', 'tests', (b.manual || 0) + (b.recipes || 0) + (b.sign || 0)],
      evCan() && ['evals', 'Evaluations', 'lists', evN()],
      lvCan() && ['path', mgr() ? 'Levels' : 'My path', 'flight', ((data.trBadge || {}).promo || []).length],
      payCan() && ['pay', 'Payroll', 'pay'],
    ]],
    ['Money', [finCan() && ['fin', 'Financial', 'numbers'], qbCan() && ['books', 'QuickBooks', 'expense'], repOn() && ['reports', 'Reports', 'res']]],
    [roX() ? 'Roastery setup' : 'Shop', [roX() && ['find', 'Find', 'more'], roX() && on('news') && ['news', 'Announcements', 'news'], roX() && ['settings', 'Settings', 'settings'], cogsCan() && ['cogs', 'COGS', 'cogs'], !roX() && mlOn() && ['miles', 'Mileage', 'car'], setupCan() && ['setup', suName(), 'settings'], data.master && ['master', 'Master admin', 'master']]],
  ]
    .map(([t, xs]) => [t, xs.filter(Boolean)])
    .filter((g) => g[1].length);
}
/** Training from the Manager tab: opens on the team's progress. */
const trainAttr = () => 'data-tab="tests"' + (can('train') && on('progress') ? ' data-trsub="dash"' : '');
function mgrSibs(page) {
  if (!phm()) return '';
  const g = mgrGroups().find((x) => x[1].some((y) => y[0] === page)),
    xs = g ? g[1].filter((y) => y[0] !== 'training') : [];
  return xs.length < 2 ? '' : `<nav class="nl-sib" aria-label="${g[0]}">${xs.map(([k, n, , c]) => `<button type="button" data-more="${k}" ${k === page ? 'aria-current="page"' : ''}>${n}${c && k !== page ? `<span class="nl-sn">${c}</span>` : ''}</button>`).join('')}</nav>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-pg], [data-pgfold], [data-schedday], [data-tmopen]');
  if (!b || !data) return;
  const d = b.dataset;
  if (d.pg) {
    const [page, k] = d.pg.split('|');
    Object.assign(pgForms, snapForms()); // a half-filled form is still there when you come back to its part
    PG[page] = k;
    window.scrollTo(0, 0);
    render();
    restoreForms(pgForms);
    document.querySelectorAll('form[data-form]').forEach((f) => delete pgForms[formKey(f)]);
    return;
  } else if (d.pgfold) PGF[d.pgfold] = !PGF[d.pgfold];
  else if (d.schedday) schedDow = Number(d.schedday);
  else teamOpen = teamOpen === d.tmopen ? '' : d.tmopen;
  render();
});
/** Manager › Numbers (its own tab on a manager's phone): Financial, QuickBooks, Reports and COGS in one place. */
function viewNumbers() {
  const item = (k, label, sub) => rowBtn(`data-more="${k}"`, `<div class="txt"><b>${label}</b>${sub ? `<div class="sub">${sub}</div>` : ''}</div><span>›</span>`);
  const S = data.sales && data.sales.days ? data.sales.days.filter((d) => d.net != null) : [],
    y = S.length ? S[S.length - 1] : null;
  const rows =
    (qbCan() ? rowBtn('data-more="books"', '<div class="txt"><b>＋ Log an expense</b><div class="sub">Scan a receipt or type it in – it goes to QuickBooks</div></div><span>›</span>') : '') +
    (finCan() ? item('fin', 'Financial', 'Sales and labor charts, sales mix, busiest hours, sales tax') : '') +
    (qbCan() ? item('books', 'QuickBooks', 'Profit and loss, expenses logged here') : '') +
    (repOn() ? item('reports', 'Reports', 'Every report for any dates, as CSV or PDF') : '') +
    (cogsCan() ? item('cogs', 'COGS', 'Menu costs, ingredients and prep recipes') : '');
  return `<h1>Numbers</h1>
    ${y ? `<div class="card"><div class="row"><div class="txt"><b>Last day of sales</b><div class="sub">${shortDay(y.date)} · net ${pm(y.net)}</div></div></div></div>` : ''}
    <div class="card">${rows || '<div class="empty">Nothing here is turned on for this shop.</div>'}</div>`;
}
function viewMgrHub() {
  if (NL() && !wide() && !mgr()) return nlFind(); // a Lead's tools are part of Find
  if (NL() && !wide())
    return `<h1>${tabName()}</h1><div class="nl-mg">${mgrGroups()
      .map(([t, xs]) => `<section><h2>${t}</h2><div class="nl-tiles">${xs.map(([k, n, ic, c]) => nlTile(k === 'training' ? trainAttr() : `data-more="${k}"`, ic, n, c)).join('')}</div></section>`)
      .join('')}</div>`;
  const pendN = (data.requests || []).filter(canDecide).length;
  const item = (k, label, sub, extra) =>
    rowBtn(`data-more="${k}"`, `<div class="txt"><b>${label}</b>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${extra || ''}<span>›</span>`);
  const S = data.sales && data.sales.days ? data.sales.days.filter((d) => d.net != null) : [],
    y = S.length ? S[S.length - 1] : null;
  const unpub = data.unpublished || 0;
  const M = mgr(),
    edit = can('schedEdit');
  const sched = [
    on('timeclock') && mgrCan('time') ? item('time', 'Time sheets', M || can('punches') ? 'Labor by day, week or pay period; fix punches' : 'Hours by day, week or pay period') : '',
    on('schedule') && mgrCan('sched') ? item('sched', edit ? 'Scheduling' : 'Full schedule', unpub ? unpub + ' change' + (unpub > 1 ? 's' : '') + ' not published yet' : edit ? 'Build, copy and publish the week' : "Everyone's shifts, drafts and availability", unpub && edit ? `<span class="pill warn" style="margin-right:8px">${unpub}</span>` : '') : '',
    on('requests') && mgrCan('requests') ? item('requests', 'Requests', pendN ? pendN + ' waiting – ' + (M ? 'time off, swaps and covers' : 'swaps and covers') : M ? 'Time off, swaps, covers and open shifts' : 'Approve swaps and covers', pendN ? `<span class="pill warn" style="margin-right:8px">${pendN}</span>` : '') : '',
  ].join('');
  const people = (M && lvCan() ? item('path', 'Levels', 'Who is coming up, what to set up, and awards', ((data.trBadge || {}).promo || []).length ? `<span class="pill warn" style="margin-right:8px">${data.trBadge.promo.length}</span>` : '') : '') + (M && evCan() ? item('evals', 'Evaluations', 'Monthly barista scores, results and setup', evN() ? `<span class="pill warn" style="margin-right:8px">${evN()}</span>` : '') : '') + (payCan() ? item('pay', 'Payroll', M ? 'Hours, tips and pay for each pay period' : 'Hours, tips and pay for each pay period (view)') : '') + (mgrCan('team') ? item('team', 'Team & sign-in codes', M ? 'People, roles, wages, codes and Lead permissions' : 'Staff and Leads, wages and codes') : '') + (M && trainAny() ? rowBtn(trainAttr(), '<div class="txt"><b>Training</b><div class="sub">Team progress, skill checklists, tests and the manual</div></div><span>›</span>') : '');
  const numbers =
    (finCan() ? item('fin', 'Financial', repOn() ? 'Sales and labor charts, sales tax, Sales vs. labor and all reports' : 'Sales and labor charts, sales tax and Sales vs. labor') : '') +
    (qbCan() ? item('books', 'QuickBooks', 'Log an expense and send it to QuickBooks · profit and loss') : '') +
    (!M && repOn() && Number(data.version) >= 5.29 ? rowBtn('data-repgo="saleslabor"', '<div class="txt"><b>Sales vs. labor</b><div class="sub">Labor % by day, with and without manager salaries</div></div><span>›</span>') : '') +
    (repOn() && !finCan() ? item('reports', 'Reports', 'Every report for any dates, as CSV or PDF') : M && !repCan() ? `<div class="row"><div class="txt sub">Reports need the server updated to 5.28.</div></div>` : '') +
    (cogsCan() ? item('cogs', 'COGS', 'Menu costs, ingredients and prep recipes – edits go into your COGS sheets') : '') +
    (y && M ? `<div class="row"><div class="txt"><b>Last day of sales</b><div class="sub">${shortDay(y.date)} · net ${pm(y.net)}</div></div></div>` : '');
  const shopRows = (M && !ro() && mlOn() ? item('miles', 'Mileage', 'Trips in the company vehicle') : '') + (setupCan() ? item('setup', suName(), ro() ? 'Profile, wages, schedule, checklists and Drive' : 'Profile, wages, Manual, SOPs, lists and Drive') : '') + (data.master ? item('master', 'Master admin', 'Turn parts of the app on or off') : '');
  const hoN = (data.handoffs || []).filter((h) => !h.read).length;
  const leadRows = M
    ? ''
    : (on('inventory') ? rowBtn('data-tab="inventory"', '<div class="txt"><b>Inventory</b><div class="sub">Count and reorder</div></div><span>›</span>') : '') +
      (hoCan() ? item('handoffs', 'Handoffs', 'Handoffs for your shifts, last 3 days', hoN ? `<span class="pill warn" style="margin-right:8px">${hoN}</span>` : '') : '') +
      (lvCan() ? item('path', 'My path', 'Levels, raises and where you stand') : '') +
      (evCan() ? item('evals', 'Evaluations', 'Score each barista once a month', evN() ? `<span class="pill warn" style="margin-right:8px">${evN()}</span>` : '') : '') +
      (dialPage() ? item('dialin', 'Dial-in log', "Today's espresso settings and history") : '') +
      (on('drawer') ? item('drawer', 'Drawer count', 'Count and close the drawer') : '') +
      (!ro() && mlOn() ? item('miles', 'Mileage', 'Trips in the company vehicle') : '') +
      (can('train') && on('progress') ? rowBtn('data-tab="tests" data-trsub="dash"', '<div class="txt"><b>Training progress</b><div class="sub">Check off skills, see the team</div></div><span>›</span>') : '');
  if (NL()) {
    // a computer has the room: the groups side by side
    const sec = (t, xs) => (xs ? `<section><h2>${t}</h2><div class="card">${xs}</div></section>` : '');
    if (wide()) return `<h1>${M ? 'Manager pages' : 'Lead tools'}</h1><div class="nl-hub">${sec('On shift', leadRows)}${sec('Time & scheduling', sched)}${sec('People & pay', people)}${sec('Numbers', numbers)}${sec(ro() ? 'Setup' : 'Shop', shopRows)}</div>${M ? '' : '<p class="sub">Need something else here? Ask a manager to open it up for you.</p>'}`;
  }
  return `<h1>${tabName()}</h1>
    ${leadRows ? `<h2>On shift</h2><div class="card">${leadRows}</div>` : ''}
    ${sched ? `<h2>Time & scheduling</h2><div class="card">${sched}</div>` : ''}
    ${people ? `<h2>People & pay</h2><div class="card">${people}</div>` : ''}
    ${numbers ? `<h2>Numbers</h2><div class="card">${numbers}</div>` : ''}
    ${shopRows ? `<h2>${ro() ? 'Setup' : 'Shop'}</h2><div class="card">${shopRows}</div>` : ''}
    ${M ? '' : '<p class="sub" style="margin:4px 4px 12px">Need something else here? Ask a manager to open it up for you.</p>'}`;
}

/* ---------- Manager › Reports: pick a report and dates, preview it, download CSV or PDF.
   The server builds every report (reports_ in Reports.gs); CSV is made here from the same table. ---------- */
const REP = { list: null, busy: false, err: '', key: '', range: 'period', from: '', to: '', tab: '', res: null, pdf: false, at: 0 };
const repHere = () => tab === 'mgr' && moreView === 'reports';
async function repLoadList() {
  if (REP.busy) return;
  if (!REP.list && (REP.list = stashGet('replist'))) setTimeout(() => repHere() && render(), 0);
  REP.busy = true;
  REP.err = '';
  try {
    REP.list = await post({ fn: 'reports', token: TOKEN, call: 'list' });
    REP.at = Date.now();
    if (REP.list && Array.isArray(REP.list.reports)) stashPut('replist', REP.list);
    if (REP.autorun) {
      REP.autorun = false;
      REP.busy = false;
      repGet('run');
      return;
    }
  } catch (e) {
    REP.err = String(e.message || e);
  }
  REP.busy = false;
  if (repHere()) render();
}
/** [from, to] for the chosen range. */
function repRange() {
  const L = REP.list,
    t = T(),
    mon = monday(t),
    ym = t.slice(0, 8),
    lastDay = (s) => {
      const d = pd(s.slice(0, 8) + '01');
      d.setMonth(d.getMonth() + 1);
      d.setDate(0);
      return ymdOf(d);
    },
    prevMonth = plus(ym + '01', -1);
  switch (REP.range) {
    case 'period':
      return L ? [L.period.from, L.period.to] : periodOf(t);
    case 'lastperiod':
      return L ? [L.lastPeriod.from, L.lastPeriod.to] : periodOf(plus(periodOf(t)[0], -1));
    case 'yesterday':
      return [plus(t, -1), plus(t, -1)];
    case 'week':
      return [mon, plus(mon, 6)];
    case 'lastweek':
      return [plus(mon, -7), plus(mon, -1)];
    case 'month':
      return [ym + '01', lastDay(t)];
    case 'lastmonth':
      return [prevMonth.slice(0, 8) + '01', prevMonth];
    case 'year':
      return [t.slice(0, 4) + '-01-01', t];
    default:
      return [REP.from || t, REP.to || t];
  }
}
function viewReports() {
  if (!REP.list && !REP.busy && !REP.err) setTimeout(repLoadList, 0);
  const L = REP.list;
  if (!L)
    return `${back(REP.back)}<h1>Reports</h1>${REP.err ? `<div class="card"><div class="row"><div class="txt"><b>Couldn't load reports</b><div class="sub">${esc(REP.err)}</div></div><button class="btn sm" data-repreload>Try again</button></div></div>` : '<div class="hint">Loading…</div>'}`;
  const groups = [...new Set(L.reports.map((r) => r.group))],
    cur = L.reports.find((r) => r.key === REP.key),
    raw = REP.key === 'raw',
    [f, t] = repRange();
  const pick = `<label class="f">Report<select data-repkey><option value="">Choose a report…</option>${groups
    .map((g) => `<optgroup label="${esc(g)}">${L.reports.filter((r) => r.group === g).map((r) => `<option value="${r.key}" ${r.key === REP.key ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</optgroup>`)
    .join('')}</select></label>${cur ? `<div class="sub" style="margin:-4px 2px 4px">${esc(cur.desc)}</div>` : ''}`;
  const ranges = [
    ['period', 'This pay period'],
    ['lastperiod', 'Last pay period'],
    ['yesterday', 'Yesterday'],
    ['week', 'This week'],
    ['lastweek', 'Last week'],
    ['month', 'This month'],
    ['lastmonth', 'Last month'],
    ['year', 'This year'],
    ['custom', 'Custom dates'],
  ];
  const when = raw
    ? `<label class="f">Tab<select data-reptab><option value="">Choose a tab…</option>${L.tabs.map((n) => `<option ${n === REP.tab ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label><div class="sub" style="margin:-4px 2px 4px">The whole tab. Sign-in codes and "do not edit" columns are left out.</div>`
    : `<label class="f">Dates<select data-reprange>${ranges.map(([k, n]) => `<option value="${k}" ${k === REP.range ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      ${REP.range === 'custom' ? `<div class="two"><label class="f">From<input type="date" data-repfrom value="${esc(REP.from || f)}"></label><label class="f">To<input type="date" data-repto value="${esc(REP.to || t)}"></label></div>` : `<div class="sub" style="margin:-4px 2px 4px">${f === t ? shortDay(f) : shortDay(f) + ' – ' + shortDay(t)}</div>`}`;
  const ready = !!cur && (raw ? !!REP.tab : true);
  const R = REP.res;
  return `${back(REP.back)}<h1>Reports</h1>
    <div class="card"><div class="stack" style="padding:14px">${pick}${cur ? when : ''}
      <div class="btnrow" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
        <button class="btn go" data-reprun ${ready && !REP.running ? '' : 'disabled'}>${REP.running === 'run' ? 'Building…' : 'Show report'}</button>
        <button class="btn" data-repcsv ${ready && !REP.running ? '' : 'disabled'}>${REP.running === 'csv' ? 'Building…' : 'Download CSV'}</button>
        <button class="btn" data-reppdf ${ready && !REP.running ? '' : 'disabled'}>${REP.running === 'pdf' ? 'Making PDF…' : 'Download PDF'}</button>
      </div></div></div>
    ${R ? repTable(R) : ''}`;
}
const repFmt = (v, isNum) =>
  isNum && typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : esc(v == null ? '' : String(v));
function repTable(R) {
  const SHOW = 300,
    num = R.num || [],
    td = (r, tag) => r.map((v, i) => `<${tag}${num.indexOf(i) >= 0 ? ' style="text-align:right"' : ' style="text-align:left"'}>${repFmt(v, num.indexOf(i) >= 0)}</${tag}>`).join('');
  const range = R.from ? (R.from === R.to ? shortDay(R.from) : shortDay(R.from) + ' – ' + shortDay(R.to)) : '';
  return `<h2>${esc(R.title)} <span class="sub" style="font-weight:400">· ${R.rows.length} row${R.rows.length === 1 ? '' : 's'}${range ? ' · ' + range : ''}</span></h2>
    ${R.sub ? `<p class="sub" style="margin:0 4px 8px">${esc(R.sub)}</p>` : ''}
    ${(R.notes || []).map((n) => `<p class="sub" style="margin:0 4px 8px"><b>Note:</b> ${esc(n)}</p>`).join('')}
    ${R.rows.length ? `<div class="card"><div class="tpwrap"><table class="tpgrid paygrid"><thead><tr>${td(R.cols, 'th')}</tr></thead><tbody>${R.rows.slice(0, SHOW).map((r) => `<tr>${td(r, 'td')}</tr>`).join('')}${R.totals ? `<tr class="paytot">${td(R.totals, 'td')}</tr>` : ''}</tbody></table></div></div>${R.rows.length > SHOW ? `<p class="sub" style="margin:6px 4px">Showing the first ${SHOW}. The CSV and PDF have all ${R.rows.length}.</p>` : ''}` : '<div class="card"><div class="empty">Nothing in this range.</div></div>'}`;
}
function repArgs() {
  const [from, to] = repRange();
  return { key: REP.key, from, to, tab: REP.tab };
}
async function repGet(kind) {
  REP.running = kind;
  render();
  try {
    if (kind === 'pdf') {
      const r = await post({ fn: 'reports', token: TOKEN, call: 'pdf', args: Object.assign(repArgs(), { logo: await logoData() }) });
      const bin = atob(r.data),
        bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const id = 'rep-' + Date.now();
      viewer = { id, name: r.name.replace(/\.pdf$/, ''), file: r.name, state: 'ready', dl: URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), drive: r.url || '' };
      REP.running = '';
      render();
      drawPdf(id, bytes);
      return;
    }
    const R = await post({ fn: 'reports', token: TOKEN, call: 'run', args: repArgs() });
    REP.res = R;
    if (kind === 'csv') repCsv(R);
  } catch (e) {
    const m = String(e.message || e);
    if (/^signin/.test(m)) return signOut(m.replace(/^signin:\s*/, ''));
    toast(m === 'timeout' ? 'That report took too long – try fewer days' : m);
  }
  REP.running = '';
  if (repHere()) render();
}
function repCsv(R) {
  const q = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const out = [[R.title + (R.from ? ' · ' + (R.from === R.to ? R.from : R.from + ' to ' + R.to) : '')], [], R.cols].concat(R.rows);
  if (R.totals) out.push(R.totals);
  (R.notes || []).forEach((n) => out.push([], ['Note: ' + n]));
  const blob = new Blob(['﻿' + out.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }),
    a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (R.title + (R.from ? ' ' + (R.from === R.to ? R.from : R.from + ' to ' + R.to) : '')).replace(/[^\w\- ]+/g, ' ').replace(/\s+/g, ' ').trim() + '.csv';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 4000);
}
document.addEventListener('change', (e) => {
  const el = e.target;
  if (!el || !el.dataset) return;
  const d = el.dataset;
  if (d.repkey === undefined && d.reprange === undefined && d.reptab === undefined && d.repfrom === undefined && d.repto === undefined) return;
  if (d.repkey !== undefined) {
    REP.key = el.value;
    REP.res = null;
  }
  if (d.reprange !== undefined) {
    if (el.value === 'custom' && REP.range !== 'custom') [REP.from, REP.to] = repRange();
    REP.range = el.value;
    REP.res = null;
  }
  if (d.reptab !== undefined) {
    REP.tab = el.value;
    REP.res = null;
  }
  if (d.repfrom !== undefined) REP.from = el.value;
  if (d.repto !== undefined) REP.to = el.value;
  render();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-reprun],[data-repcsv],[data-reppdf],[data-repreload],[data-repgo]');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.repgo) {
    // a shortcut straight to one report, run for this pay period
    REP.key = d.repgo;
    REP.back = d.repback || ''; // opened from Financial: Back goes there
    REP.range = 'period';
    REP.res = null;
    tab = 'mgr';
    moreView = 'reports';
    window.scrollTo(0, 0);
    render();
    if (REP.list && !REP.running) repGet('run');
    else REP.autorun = true;
    return;
  }
  if (d.repreload !== undefined) {
    REP.err = '';
    repLoadList();
    render();
    return;
  }
  if (REP.running) return;
  if (d.reprun !== undefined) repGet('run');
  if (d.repcsv !== undefined) repGet('csv');
  if (d.reppdf !== undefined) repGet('pdf');
});

/* ---------- Manager › Financial: sales, labor and SkyTab numbers on charts (managers only).
   One date range at the top drives every section: a preset (this week … this year) or custom dates, up to 400 days.
   Time charts group by day, week or month (picked from the range's length unless the manager picks one).
   Daily numbers come from the Sales vs. labor report (SkyTab import + time clock); whole months before the daily import
   come from the "Sales history" tab (e.g. the Texas sales tax return). SkyTab's other reports (hourly, items, mix,
   discounts, tax) come from Pos.gs (server 5.41+). ---------- */
const FIN = { d: null, busy: false, err: '', at: 0, key: '', hist: null, histAt: 0, tip: null, pos: null, posBusy: false, posErr: '', posAt: 0, posKey: '', sal: false };
const finCan = () => mgr() && repCan() && on('financial') && Number(data.version) >= 5.29;
const finPosCan = () => finCan() && Number(data.version) >= 5.41 && FIN_POS.some((id) => finOn(id));
const finHere = () => tab === 'mgr' && moreView === 'fin';
/* The range and grouping are kept on this device. */
const FIN_RANGES = [
  ['thisweek', 'This week'],
  ['lastweek', 'Last week'],
  ['thismonth', 'This month'],
  ['lastmonth', 'Last month'],
  ['last30', 'Last 30 days'],
  ['last90', 'Last 90 days'],
  ['thisyear', 'This year'],
  ['last365', 'Last 12 months'],
  ['custom', 'Custom dates…'],
];
let finPick = (() => {
  try {
    return Object.assign({ rng: 'last30', from: '', to: '', gran: '' }, JSON.parse(load('fin-range') || '{}') || {});
  } catch (_) {
    return { rng: 'last30', from: '', to: '', gran: '' };
  }
})();
const finPickSave = () => save('fin-range', JSON.stringify(finPick));
/** [from, to, note] for the chosen range. Days run through yesterday (today's sales arrive tomorrow morning). */
function finRange() {
  const t = T(),
    y = plus(t, -1),
    first = (d) => d.slice(0, 8) + '01',
    clamp = (a, b) => [a > b ? b : a, b];
  const k = finPick.rng;
  if (k === 'thisweek') return clamp(monday(t), monday(t) > y ? t : y);
  if (k === 'lastweek') return [plus(monday(t), -7), plus(monday(t), -1)];
  if (k === 'thismonth') return clamp(first(t), first(t) > y ? t : y);
  if (k === 'lastmonth') {
    const e = plus(first(t), -1);
    return [first(e), e];
  }
  if (k === 'last90') return [plus(y, -89), y];
  if (k === 'thisyear') return clamp(t.slice(0, 4) + '-01-01', y);
  if (k === 'last365') return [plus(y, -364), y];
  if (k === 'custom' && /^\d{4}-\d\d-\d\d$/.test(finPick.from) && /^\d{4}-\d\d-\d\d$/.test(finPick.to)) {
    let [a, b] = finPick.from <= finPick.to ? [finPick.from, finPick.to] : [finPick.to, finPick.from];
    if (plus(a, 399) < b) a = plus(b, -399); // the server reads 400 days at most
    return [a, b];
  }
  return [plus(y, -29), y];
}
const finDaysIn = (a, b) => Math.round((pd(b) - pd(a)) / 864e5) + 1;
const finGran = (a, b) => finPick.gran || (finDaysIn(a, b) <= 31 ? 'day' : finDaysIn(a, b) <= 150 ? 'week' : 'month');
/* Every section folds: tap its heading. Which ones are closed is kept on this device. */
const FIN_SECS = ['sales', 'sl', 'dow', 'hours', 'selling', 'items', 'disc', 'tax'];
let finShut = (() => {
  try {
    return JSON.parse(load('fin-shut') || '{}') || {};
  } catch (_) {
    return {};
  }
})();
/* Master admin › Financial tab: each block can be switched off for the shop (server 5.43+; older servers show them all). */
const FIN_KEYS = { tiles: 'finTiles', sales: 'finSales', sl: 'finLabor', dow: 'finDow', hours: 'finHours', selling: 'finMix', items: 'finItems', disc: 'finDisc', tax: 'finTax' };
const FIN_POS = ['hours', 'selling', 'items', 'disc'];
const finOn = (id) => !FIN_KEYS[id] || on(FIN_KEYS[id]);
/* a phone shows one group of charts at a time */
const FIN_PARTS = { sales: ['sales', 'dow', 'hours'], labor: ['sl'], items: ['selling', 'items', 'disc'], tax: ['tax'] };
const finParts = () => {
  const xs = [['sales', 'Sales'], ['labor', 'Labor'], ['items', 'Items'], ['tax', 'Tax']].filter(([k]) => FIN_PARTS[k].some((id) => finOn(id) && (FIN_POS.indexOf(id) < 0 || finPosCan())));
  return xs.length ? xs : [['sales', 'Sales']];
};
const finSec = (id, title, body) => {
  if (!finOn(id)) return '';
  if (phm()) return FIN_PARTS[pgAt('fin', finParts())].indexOf(id) >= 0 ? `<h2>${title}</h2>${body}` : '';
  const shut = !!finShut[id];
  return `<h2 class="finsec"><button type="button" data-finsec="${id}" aria-expanded="${!shut}"><span class="finchev">${shut ? '▸' : '▾'}</span>${title}</button></h2>${shut ? '' : body}`;
};
const finNum = (v) => (v === '' || v == null || isNaN(Number(String(v).replace(/[$,%\s]/g, ''))) ? null : Number(String(v).replace(/[$,%\s]/g, '')));
const finK = (v) => (Math.abs(v) >= 1000 ? '$' + (v / 1000).toLocaleString('en-US', { maximumFractionDigits: v >= 10000 ? 0 : 1 }) + 'k' : '$' + Math.round(v));
const finMon = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1).toLocaleDateString([], { month: 'short' });
const finMonLong = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1).toLocaleDateString([], { month: 'long', year: 'numeric' });
const finMD = (d) => pd(d).toLocaleDateString([], { month: 'numeric', day: 'numeric' });
const finMonthEnd = (m) => {
  const d = pd(m + '-01');
  d.setMonth(d.getMonth() + 1);
  d.setDate(0);
  return ymdOf(d);
};
const finCol = (R, re) => (R && R.cols ? R.cols.findIndex((c) => re.test(String(c).trim())) : -1);
function finDays(R) {
  const iD = finCol(R, /^date$/i),
    iN = finCol(R, /^net sales$/i),
    iL = finCol(R, /^hourly labor$/i),
    iS = finCol(R, /^labor incl\. salaries$/i),
    iH = finCol(R, /^hours worked$/i);
  if (iD < 0 || iN < 0) return [];
  return R.rows
    .filter((r) => /^\d{4}-\d\d-\d\d$/.test(String(r[iD])))
    .map((r) => ({ d: String(r[iD]), net: finNum(r[iN]), lab: iL < 0 ? null : finNum(r[iL]), labS: iS < 0 ? null : finNum(r[iS]), h: iH < 0 ? null : finNum(r[iH]) }));
}
function finHist(R) {
  if (!R || !R.cols) return [];
  const c = (re) => finCol(R, re),
    iM = c(/^month$/i),
    iS = c(/^total sales$/i),
    iX = c(/^taxable sales$/i),
    iT = c(/^tax due$/i),
    iP = c(/^late fees/i),
    iC = c(/^timely discount$/i),
    iA = c(/^amount paid$/i),
    iF = c(/^filed$/i),
    iU = c(/^due$/i),
    iR = c(/^source$/i);
  if (iM < 0 || iS < 0) return [];
  const g = (r, i) => (i < 0 ? null : finNum(r[i])),
    s = (r, i) => (i < 0 ? '' : String(r[i] == null ? '' : r[i]).slice(0, 10));
  return R.rows
    .map((r) => ({ m: String(r[iM]).slice(0, 7), sales: g(r, iS), taxable: g(r, iX), tax: g(r, iT), pen: g(r, iP) || 0, disc: g(r, iC) || 0, paid: g(r, iA), filed: s(r, iF), due: s(r, iU), src: iR < 0 ? '' : String(r[iR] || '') }))
    .filter((h) => /^\d{4}-\d\d$/.test(h.m) && h.sales != null)
    .sort((a, b) => (a.m < b.m ? -1 : 1));
}
const finFail = (e) => {
  const m = String(e.message || e);
  if (/^signin/.test(m)) {
    signOut(m.replace(/^signin:\s*/, ''));
    return '';
  }
  return m === 'timeout' ? 'That took too long – try again' : m;
};
/** Daily sales + labor for the range (and the Sales history tab, kept for 5 minutes). */
async function finLoad(force) {
  if (FIN.busy) return;
  const [from, to] = finRange(),
    key = from + '|' + to;
  if (!FIN.d) {
    const st = stashGet('fin2');
    if (st && st.key === key) (FIN.d = st.d), (FIN.key = key), (FIN.hist = st.hist), setTimeout(() => finHere() && render(), 0);
  }
  if (!force && FIN.d && FIN.key === key && Date.now() - FIN.at < 5 * 60e3) return;
  FIN.busy = true;
  FIN.err = '';
  try {
    const needHist = force || !FIN.hist || Date.now() - FIN.histAt > 5 * 60e3;
    const [sl, hist] = await Promise.all([
      post({ fn: 'reports', token: TOKEN, call: 'run', args: { key: 'saleslabor', from, to } }),
      needHist ? post({ fn: 'reports', token: TOKEN, call: 'run', args: { key: 'raw', tab: 'Sales history' } }).catch(() => null) : Promise.resolve(undefined), // no tab yet = no history, not an error
    ]);
    if (hist !== undefined) (FIN.hist = finHist(hist)), (FIN.histAt = Date.now());
    FIN.d = { days: finDays(sl), from, to };
    FIN.key = key;
    FIN.at = Date.now();
    stashPut('fin2', { key, d: FIN.d, hist: FIN.hist });
  } catch (e) {
    FIN.err = finFail(e);
  }
  FIN.busy = false;
  if (finHere()) render();
}
/** SkyTab's other reports for the same range. */
async function finPosLoad(force) {
  if (FIN.posBusy || !finPosCan()) return;
  const [from, to] = finRange(),
    key = from + '|' + to;
  if (!force && FIN.pos && FIN.posKey === key && Date.now() - FIN.posAt < 5 * 60e3) return;
  FIN.posBusy = true;
  FIN.posErr = '';
  const run = (k) => post({ fn: 'reports', token: TOKEN, call: 'run', args: { key: k, from, to } });
  try {
    const [hours, cls, items, disc, tax] = await Promise.all([run('poshours'), run('posclass'), run('positems'), run('posdisc'), run('postax')]);
    FIN.pos = { hours, cls, items, disc, tax };
    FIN.posKey = key;
    FIN.posAt = Date.now();
  } catch (e) {
    FIN.posErr = finFail(e);
  }
  FIN.posBusy = false;
  if (finHere()) render();
}
/** The range's days grouped by day, week (Mon–Sun) or month. Each group: sales (all days with sales), the sales and labor
   of days that have time-clock labor (so labor % compares like with like), and whether it's a part period. In monthly
   view a whole month on the Sales history tab uses that total for its sales. */
function finGroups(D, hist, gran, from, to) {
  const G = {},
    keyOf = (d) => (gran === 'day' ? d : gran === 'week' ? monday(d) : d.slice(0, 7));
  D.days.forEach((x) => {
    if (x.d < from || x.d > to) return;
    const k = keyOf(x.d),
      o = (G[k] = G[k] || { k, net: 0, netL: 0, lab: 0, labS: 0, n: 0, nl: 0 });
    if (x.net != null) {
      o.net += x.net;
      o.n++;
      if (x.lab) {
        o.lab += x.lab;
        o.labS += x.labS || x.lab;
        o.netL += x.net;
        o.nl++;
      }
    }
  });
  if (gran === 'month')
    (hist || []).forEach((h) => {
      if (h.m + '-01' < from || finMonthEnd(h.m) > to) return; // only whole months inside the range
      const o = (G[h.m] = G[h.m] || { k: h.m, net: 0, netL: 0, lab: 0, labS: 0, n: 0, nl: 0 });
      o.net = h.sales;
      o.hist = h.src || 'Sales history';
    });
  return Object.keys(G)
    .sort()
    .map((k) => {
      const o = G[k],
        start = gran === 'day' ? k : gran === 'week' ? k : k + '-01',
        end = gran === 'day' ? k : gran === 'week' ? plus(k, 6) : finMonthEnd(k),
        span = finDaysIn(start, end);
      o.start = start;
      o.end = end;
      o.partial = !o.hist && (start < from || end > to || o.n < span);
      o.label = gran === 'month' ? finMon(k) : finMD(k);
      o.long = gran === 'day' ? shortDay(k) : gran === 'week' ? 'Week of ' + shortDay(k) : finMonLong(k);
      return o;
    })
    .filter((o) => o.n || o.hist);
}
/* Bar chart, one or two series on one $ axis. items: [{ label, v, v2?, tip, faint }]. Tapping a bar shows its numbers. */
function finBars(id, items, opt) {
  opt = opt || {};
  if (!items.length) return `<div class="empty">${opt.empty || 'No numbers yet.'}</div>`;
  const two = items.some((x) => x.v2 != null),
    W = 360,
    H = 190,
    L = 40,
    R = 6,
    Tp = 10,
    B = 22,
    pw = W - L - R,
    ph = H - Tp - B,
    max = Math.max(...items.map((x) => Math.max(x.v || 0, x.v2 || 0)), 1),
    step = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000, 100000, 200000, 250000].find((s) => max / s <= 4) || Math.ceil(max / 4),
    top = Math.ceil(max / step) * step,
    y = (v) => Tp + ph - (v / top) * ph,
    slot = pw / items.length,
    bw = Math.max(2, Math.min(two ? 18 : 34, (two ? (slot - 4) / 2 : slot - 2))),
    every = Math.ceil(items.length / (opt.labels || 13)),
    sel = FIN.tip && FIN.tip.c === id ? FIN.tip.i : -1;
  const bar = (x0, v, cls) => {
    const h = Math.max(0, y(0) - y(v)),
      r = Math.min(4, bw / 2, h),
      y0 = y(v);
    return h ? `<path d="M${x0},${y(0)}V${y0 + r}Q${x0},${y0} ${x0 + r},${y0}H${x0 + bw - r}Q${x0 + bw},${y0} ${x0 + bw},${y0 + r}V${y(0)}Z" class="${cls}"/>` : '';
  };
  let g = '';
  for (let v = 0; v <= top; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="fgrid"/><text x="${L - 5}" y="${y(v) + 3.5}" class="fax" text-anchor="end">${finK(v)}</text>`;
  items.forEach((x, i) => {
    const cx = L + slot * i + slot / 2,
      f = x.faint ? ' faint' : '';
    const marks = two ? bar(cx - bw - 1, x.v || 0, 'fbar' + f) + bar(cx + 1, x.v2 || 0, 'fbar s2' + f) : bar(cx - bw / 2, x.v || 0, 'fbar' + f);
    g += `<g class="fhit${i === sel ? ' on' : ''}" data-fintip="${id}:${i}"><rect x="${L + slot * i}" y="${Tp}" width="${slot}" height="${ph}" fill="transparent"/>${marks}<title>${esc(x.tip)}</title></g>`;
    if ((i % every === 0 && items.length - 1 - i >= every * 0.6) || i === items.length - 1) g += `<text x="${cx}" y="${H - 7}" class="fax" text-anchor="middle">${esc(x.label)}</text>`;
  });
  const read = sel >= 0 && items[sel] ? items[sel].tip : opt.hint || 'Tap a bar for its numbers.';
  const legend = opt.legend ? `<div class="flegend"><span><b class="sq s1"></b>${esc(opt.legend[0])}</span><span><b class="sq s2"></b>${esc(opt.legend[1])}</span></div>` : '';
  return `${legend}<svg class="finchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.aria || 'Bar chart')}">${g}</svg><div class="finread">${esc(read)}</div>`;
}
/* Labor % per period: hourly labor, and labor including manager salaries. Two lines, one % axis. */
function finLabor(P) {
  if (P.length < 2) return '';
  const W = 360,
    H = 190,
    L = 34,
    R = 64,
    Tp = 10,
    B = 22,
    pw = W - L - R,
    ph = H - Tp - B,
    a = P.map((w) => (w.lab / w.netL) * 100),
    b = P.map((w) => (w.labS / w.netL) * 100),
    top = Math.max(10, Math.ceil(Math.max(...a, ...b) / 10) * 10),
    y = (v) => Tp + ph - (v / top) * ph,
    x = (i) => L + (i / (P.length - 1)) * pw,
    sel = FIN.tip && FIN.tip.c === 'lab' ? FIN.tip.i : -1,
    every = Math.ceil(P.length / 7);
  let g = '';
  for (let v = 0; v <= top; v += top > 60 ? 20 : 10) g += `<line x1="${L}" x2="${L + pw}" y1="${y(v)}" y2="${y(v)}" class="fgrid"/><text x="${L - 5}" y="${y(v) + 3.5}" class="fax" text-anchor="end">${v}%</text>`;
  if (sel >= 0) g += `<line x1="${x(sel)}" x2="${x(sel)}" y1="${Tp}" y2="${Tp + ph}" class="fcross"/>`;
  const dots = P.length <= 40;
  const line = (arr, cls) => `<path d="${arr.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(v).toFixed(1)).join('')}" class="fline ${cls}"/>` + (dots ? arr.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${i === sel ? 5 : 3.5}" class="fdot ${cls}"/>`).join('') : sel >= 0 ? `<circle cx="${x(sel)}" cy="${y(arr[sel])}" r="5" class="fdot ${cls}"/>` : '');
  g += line(b, 's2') + line(a, 's1');
  let ya = y(a[a.length - 1]) + 3.5,
    yb = y(b[b.length - 1]) + 3.5;
  if (Math.abs(ya - yb) < 12) yb = ya - 12;
  g += `<text x="${L + pw + 7}" y="${ya}" class="flab">Hourly ${a[a.length - 1].toFixed(0)}%</text><text x="${L + pw + 7}" y="${yb}" class="flab">+ salaries ${b[b.length - 1].toFixed(0)}%</text>`;
  const half = pw / (P.length - 1) / 2;
  P.forEach((w, i) => {
    g += `<rect x="${x(i) - half}" y="${Tp}" width="${half * 2}" height="${ph}" fill="transparent" data-fintip="lab:${i}"><title>${esc(finLabTip(w))}</title></rect>`;
    if ((i % every === 0 && P.length - 1 - i >= every * 0.6) || i === P.length - 1) g += `<text x="${x(i)}" y="${H - 7}" class="fax" text-anchor="middle">${esc(w.label)}</text>`;
  });
  const read = sel >= 0 && P[sel] ? finLabTip(P[sel]) : 'Tap a point for its numbers.';
  return `<h3 style="margin:14px 0 6px">Labor %</h3><div class="flegend"><span><i class="s1"></i>Hourly labor %</span><span><i class="s2"></i>With manager salaries</span></div><svg class="finchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Labor percent over time">${g}</svg><div class="finread">${esc(read)}</div>`;
}
const finLabTip = (w) =>
  w.long + (w.partial ? ' (part)' : '') + ': sales ' + pm(w.netL) + ' · hourly labor ' + pm(w.lab) + ' (' + ((w.lab / w.netL) * 100).toFixed(1) + '%) · with salaries ' + pm(w.labS) + ' (' + ((w.labS / w.netL) * 100).toFixed(1) + '%)';
function finPosView(span) {
  if (!finPosCan()) return '';
  const [from, to] = finRange(),
    key = from + '|' + to;
  if (!FIN.posBusy && !FIN.posErr && (!FIN.pos || FIN.posKey !== key || Date.now() - FIN.posAt > 5 * 60e3)) setTimeout(finPosLoad, 0);
  const P = FIN.pos && FIN.posKey === key ? FIN.pos : null,
    wait = FIN.posErr ? `<div class="hint">Couldn't load SkyTab reports: ${esc(FIN.posErr)} <button class="btn sm" data-finposreload>Try again</button></div>` : '<div class="hint">Loading…</div>',
    none = (what) => `<div class="empty">No SkyTab ${what} report for ${esc(span)} yet. Lighthouse emails of it to the shop inbox land here on their own.</div>`;
  let hours = wait,
    mix = wait,
    items = wait,
    disc = wait,
    tax = '';
  if (P) {
    const Hr = (P.hours.rows || []).filter((r) => Number(r[3]) > 0),
      hl = (h) => (h % 12 || 12) + (h < 12 ? 'a' : 'p');
    hours = Hr.length
      ? finBars('hours', Hr.map((r) => ({ label: hl(Number(r[1])), v: Number(r[4]) || 0, tip: r[0] + ': average ' + pm(Number(r[4]) || 0) + ' a day · ' + pm(Number(r[3]) || 0) + ' over ' + r[5] + ' day' + (r[5] == 1 ? '' : 's') })), { aria: 'Average net sales by hour of the day', labels: 14 }) +
        `<p class="sub" style="margin:6px 0 0">Average net sales in each hour, from ${P.hours.days} day${P.hours.days === 1 ? '' : 's'} of SkyTab Hourly Sales. Line it up with the schedule to see where an extra person earns their keep.</p>`
      : none('Hourly Sales');
    const C = P.cls.rows || [],
      net = C.reduce((s, r) => s + (Number(r[3]) || 0), 0),
      giftLike = C.filter((r) => /non-?sales|gift/i.test(r[0])).reduce((s, r) => s + (Number(r[3]) || 0), 0); // Non-Sales Revenue = the Dual Pricing card surcharge
    mix = C.length
      ? `<div class="finmix">${C.map((r) => `<div class="fmrow"><div class="fmname">${esc(r[0])}</div><div class="fmbar"><span style="width:${Math.max(1, Math.min(100, Number(r[4]) || 0))}%"></span></div><div class="fmval"><b>${pm(Number(r[3]) || 0).replace(/\.\d\d$/, '')}</b> <span class="sub">${(Number(r[4]) || 0).toFixed(1)}%</span></div></div>`).join('')}</div>
        <p class="sub" style="margin:8px 0 0">Net sales ${pm(net).replace(/\.\d\d$/, '')}. ${esc(P.cls.sub || '')}${giftLike ? `${P.cls.sub ? '. ' : ''}<b>Non-Sales Revenue (${pm(giftLike)}) is the Dual Pricing card surcharge</b> passed on to guests – it covers card fees, so leave it out when judging what the menu sold.` : ''}</p>`
      : none('revenue class');
    const I = (P.items.rows || []).slice(0, 10),
      CG = P.items.cogs || {},
      costLine = CG.err
        ? `<div class="hint" style="margin:10px 12px 0">No item costs: ${esc(CG.err)}</div>`
        : CG.net > 0
          ? `<div class="hint" style="margin:10px 12px 0"><b>Cost of items sold: ${pm(CG.cost)}</b> on ${pm(CG.net)} of sales – <b>${((CG.cost / CG.net) * 100).toFixed(1)}%</b>, from the Menu COGS sheet.${CG.missing ? ` ${CG.missing} item${CG.missing > 1 ? 's' : ''} sold aren’t on the COGS sheet under the same name and aren’t counted (see Item sales in Reports).` : ''}</div>`
          : '';
    items = I.length
      ? `${costLine}<div class="tpwrap"><table class="tpgrid paygrid"><thead><tr><th style="text-align:left">Item</th><th style="text-align:right">Qty</th><th style="text-align:right">Net</th><th style="text-align:right">Cost %</th></tr></thead><tbody>${I.map((r) => `<tr><td style="text-align:left">${esc(r[0])}<div class="sub">${esc(r[2] || r[1] || '')}</div></td><td style="text-align:right">${Math.round(Number(r[3]) || 0)}</td><td style="text-align:right">${pm(Number(r[6]) || 0)}</td><td style="text-align:right">${r[10] === '' || r[10] == null ? '<span class="sub">—</span>' : (Number(r[10]) || 0).toFixed(0) + '%'}</td></tr>`).join('')}</tbody></table></div><p class="sub" style="margin:6px 12px 10px">Top 10 by net sales. Cost % = the item's cost on the Menu COGS sheet × qty sold, against its net sales (— = not on the COGS sheet). ${esc(P.items.sub || '')}</p>`
      : none('Sales Summary by Item');
    // "Credit Card Fee Adjustment" isn't a guest discount: it trims the Dual Pricing surcharge from 3% (Shift4's lowest) to 2%
    const isFee = (n) => /fee adjust/i.test(String(n || '')),
      Dd = (P.disc.rows || []).filter((r) => !isFee(r[0])),
      Df = (P.disc.rows || []).filter((r) => isFee(r[0])),
      dt = Dd.reduce((s, r) => s + (Number(r[4]) || 0), 0),
      fa = Df.reduce((s, r) => s + (Number(r[4]) || 0), 0),
      sur = (P.items.fee && P.items.fee.surcharge) || 0,
      base = net - giftLike;
    const feeLine = sur || fa ? `<div class="hint"><b>Card fees:</b> ${sur ? 'Dual Pricing surcharge ' + pm(sur) : ''}${sur && fa ? ' − ' : ''}${fa ? 'fee adjustment ' + pm(fa) + ' (brings 3%, Shift4’s lowest, down to 2%)' : ''}${sur && fa ? ' = <b>' + pm(sur - fa) + '</b> kept to cover card fees' : ''}. Not counted as sales or discounts here.</div>` : '';
    disc = Dd.length || feeLine
      ? `${feeLine}${Dd.length ? `<div class="hint"><b>${pm(dt)} in guest discounts</b>${base > 0 ? ' – ' + ((dt / base) * 100).toFixed(1) + '% of net sales' : ''}.</div>` : ''}${Dd.length ? `<div class="tpwrap"><table class="tpgrid paygrid"><thead><tr><th style="text-align:left">Discount</th><th style="text-align:right">Uses</th><th style="text-align:right">Cost</th></tr></thead><tbody>${Dd.map((r) => `<tr><td style="text-align:left">${esc(r[0])}<div class="sub">${esc([r[1], r[2]].filter(Boolean).join(' · '))}</div></td><td style="text-align:right">${Math.round(Number(r[3]) || 0).toLocaleString()}</td><td style="text-align:right">${pm(Number(r[4]) || 0)}</td></tr>`).join('')}</tbody></table></div>` : ''}`
      : none('Discount Summary');
    const X = P.tax.rows || [],
      taxed = X.reduce((s, r) => s + (Number(r[4]) || 0), 0),
      untaxed = X.reduce((s, r) => s + (Number(r[6]) || 0), 0),
      exemptClass = C.filter((r) => /non-?tax|exempt/i.test(r[0])).reduce((s, r) => s + (Number(r[3]) || 0), 0);
    tax = X.length
      ? `<div class="card" style="margin-top:10px"><div class="row"><div class="txt"><b>SkyTab tax report</b><div class="sub">Taxed ${pm(taxed)} · untaxed ${pm(untaxed)} · collected ${pm(X.reduce((s, r) => s + (Number(r[5]) || 0), 0))}</div></div></div>${
          exemptClass > 0 && untaxed < exemptClass / 2 ? `<div class="hint" style="margin:0 12px 12px"><b>Tax check:</b> ${pm(exemptClass)} was rung as non-taxable, but SkyTab shows ${pm(untaxed)} of untaxed sales. Expected for dates before retail beans were made non-taxable; if it shows up for dates after that, check those items' tax setting in SkyTab.</div>` : ''
        }</div>`
      : '';
  }
  return `${finSec('hours', 'Busiest hours', `<div class="card"><div class="finbox">${hours}</div></div>`)}
    ${finSec('selling', 'Sales mix', `<div class="card"><div class="finbox">${mix}</div></div>`)}
    ${finSec('items', 'Top items', `<div class="card">${items}</div>`)}
    ${finSec('disc', 'Discounts', `<div class="card">${disc}</div>${tax}`)}`;
}
function viewFin() {
  const [from, to] = finRange(),
    key = from + '|' + to,
    gran = finGran(from, to),
    span = from === to ? shortDay(from) : shortDay(from) + ' – ' + shortDay(to);
  if (!FIN.busy && !FIN.err && (!FIN.d || FIN.key !== key || Date.now() - FIN.at > 5 * 60e3)) setTimeout(finLoad, 0);
  const upd = FIN.busy || FIN.posBusy ? 'Loading…' : FIN.at ? 'Updated ' + new Date(FIN.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
  const custom = finPick.rng === 'custom';
  const finbar = `<div class="finbar">${repOn() && !phm() ? '<button type="button" class="btn sm" data-more="reports" data-repback="fin">Reports</button>' : ''}<button type="button" class="btn sm" data-finreload title="Refresh numbers">↻ Refresh</button><span class="sub">${upd}</span></div>`;
  const top = `${back()}<h1>Financial</h1>
    ${phm() ? '' : finbar}
    <div class="card finrange"><div class="finbox">
      <label class="f">Dates<select data-finrng>${FIN_RANGES.map(([k, n]) => `<option value="${k}" ${finPick.rng === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      ${custom ? `<div class="findates"><label class="f">From<input type="date" data-finfrom value="${esc(finPick.from || from)}" max="${T()}"></label><label class="f">To<input type="date" data-finto value="${esc(finPick.to || to)}" max="${T()}"></label></div>${finDaysIn(finPick.from || from, finPick.to || to) > 400 ? '<div class="hint">Up to 400 days at a time – showing the last 400.</div>' : ''}` : ''}
      <div class="sub" style="margin:4px 0 8px">${esc(span)} · ${finDaysIn(from, to)} day${finDaysIn(from, to) === 1 ? '' : 's'}</div>
      <div class="seg findgran" aria-label="Group by">${[['day', 'Daily'], ['week', 'Weekly'], ['month', 'Monthly']].map(([k, n]) => `<button type="button" aria-pressed="${gran === k}" data-fingran="${k}">${n}</button>`).join('')}</div>
      ${finPick.gran || phm() ? '' : '<div class="sub" style="margin-top:4px">Grouping follows the range; tap one to choose.</div>'}
    </div></div>`;
  const D = FIN.d && FIN.key === key ? FIN.d : null;
  if (!D)
    return `${top}${FIN.err ? `<div class="card"><div class="row"><div class="txt"><b>Couldn't load the numbers</b><div class="sub">${esc(FIN.err)}</div></div><button class="btn sm" data-finreload>Try again</button></div></div>` : '<div class="hint">Loading sales and labor…</div>'}`;
  const days = D.days.filter((x) => x.net != null && x.d >= from && x.d <= to),
    open = days.filter((x) => x.net > 0),
    hist = FIN.hist || [],
    groups = finGroups(D, hist, gran, from, to),
    salesTot = groups.reduce((a, o) => a + (o.net || 0), 0),
    fromHist = groups.filter((o) => o.hist).length,
    lab = days.filter((x) => x.lab),
    labNet = lab.reduce((a, x) => a + x.net, 0),
    lp = labNet ? (lab.reduce((a, x) => a + x.lab, 0) / labNet) * 100 : null,
    lps = labNet ? (lab.reduce((a, x) => a + (x.labS || x.lab), 0) / labNet) * 100 : null,
    openSum = open.reduce((a, x) => a + x.net, 0);
  const tile = (n, v, s) => `<div class="fintile"><div class="sub">${n}</div><b>${v}</b>${s ? `<div class="sub">${s}</div>` : ''}</div>`;
  const tiles = `<div class="fintiles">${tile('Sales', groups.length ? pm(salesTot).replace(/\.\d\d$/, '') : '—', fromHist ? fromHist + ' month' + (fromHist > 1 ? 's' : '') + ' from Sales history' : open.length + ' open day' + (open.length === 1 ? '' : 's'))}${tile('Per open day', open.length ? pm(openSum / open.length).replace(/\.\d\d$/, '') : '—', 'SkyTab days')}${tile('Labor %', lp == null ? '—' : lp.toFixed(1) + '%', 'hourly wages')}${tile('With salaries', lps == null ? '—' : lps.toFixed(1) + '%', lab.length ? lab.length + ' days with labor' : 'no time-clock days')}</div>`;
  const per = gran === 'day' ? 'day' : gran === 'week' ? 'week' : 'month',
    lbl = gran === 'day' ? 10 : gran === 'week' ? 8 : 13;
  // sales over time
  const sItems = groups.map((o) => ({ label: o.label, v: o.net || 0, faint: o.partial, tip: o.long + ': ' + pm(o.net || 0) + (o.hist ? ' · from ' + o.hist : o.partial ? ' (part ' + per + ', ' + o.n + ' day' + (o.n === 1 ? '' : 's') + ')' : '') + (gran === 'day' && !o.net ? ' (closed)' : '') }));
  // sales vs labor: periods with time-clock labor
  const LP = groups.filter((o) => o.nl && o.netL > 0),
    slItems = LP.map((o) => {
      const l = FIN.sal ? o.labS : o.lab;
      return { label: o.label, v: o.netL, v2: l, faint: o.partial, tip: o.long + (o.partial ? ' (part)' : '') + ': sales ' + pm(o.netL) + ' · labor ' + pm(l) + ' (' + ((l / o.netL) * 100).toFixed(1) + '%)' + (FIN.sal ? ' incl. salaries' : '') };
    });
  const salT = (k, n) => `<button type="button" aria-pressed="${FIN.sal === k}" data-finsal="${k ? 1 : 0}">${n}</button>`;
  const sl = LP.length
    ? `<div class="seg" aria-label="Labor" style="margin-bottom:8px">${salT(false, 'Hourly wages')}${salT(true, 'With salaries')}</div>
      ${finBars('sl', slItems, { aria: 'Sales and labor cost by ' + per, labels: lbl, legend: ['Sales (days with labor)', FIN.sal ? 'Labor incl. salaries' : 'Hourly labor'] })}
      ${finLabor(LP)}
      <p class="sub" style="margin:6px 0 0">Only days with time-clock labor count here, so sales and labor cover the same days. Labor = wages + overtime (+ employer cost if set in Shop setup); tips aren't labor. Paid pay periods use final payroll numbers, the rest are estimates. The daily table is in Reports › Sales vs. labor.</p>`
    : '<div class="empty">No days in this range have both SkyTab sales and time-clock labor.</div>';
  // day of week
  const dname = (wd) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][wd];
  const DW = [1, 2, 3, 4, 5, 6, 0].map((wd) => {
    const xs = open.filter((x) => pd(x.d).getDay() === wd);
    return { wd, n: xs.length, v: xs.length ? xs.reduce((a, x) => a + x.net, 0) / xs.length : 0 };
  });
  const dowItems = open.length ? DW.map((x) => ({ label: dname(x.wd), v: x.v, tip: dname(x.wd) + ': average ' + pm(x.v) + ' over ' + x.n + ' day' + (x.n === 1 ? '' : 's') })) : [];
  // sales tax: returns for months that overlap the range
  const Hx = hist.filter((h) => (h.paid != null || h.tax != null) && h.m >= from.slice(0, 7) && h.m <= to.slice(0, 7)),
    penT = Hx.reduce((a, h) => a + (h.pen || 0), 0),
    lateN = Hx.filter((h) => h.pen > 0).length;
  const taxRows = Hx.slice()
    .reverse()
    .map((h) => {
      const late = h.pen > 0 || (h.filed && h.due && h.filed > h.due);
      return `<tr><td style="text-align:left">${esc(finMon(h.m) + ' ' + h.m.slice(2, 4))}</td><td style="text-align:right">${h.sales == null ? '' : pm(h.sales).replace(/\.00$/, '')}</td><td style="text-align:right">${h.paid == null ? '' : pm(h.paid)}</td><td style="text-align:left">${h.filed ? esc(pd(h.filed).toLocaleDateString([], { month: 'short', day: 'numeric' })) : ''}${late ? ` <span class="pill warn">Late${h.pen ? ' +$' + Math.round(h.pen) : ''}</span>` : h.disc ? ' <span class="sub">✓ on time</span>' : ''}</td></tr>`;
    })
    .join('');
  const tax = finSec(
    'tax',
    'Sales tax',
    Hx.length
      ? `${lateN ? `<div class="hint"><b>${lateN} late return${lateN > 1 ? 's' : ''} cost ${pm(penT)}</b> in fees and penalties, on top of the timely-filing discount those months lost. Texas returns are due the 20th of the next month.</div>` : ''}<div class="card"><div class="tpwrap"><table class="tpgrid paygrid"><thead><tr><th style="text-align:left">Month</th><th style="text-align:right">Sales</th><th style="text-align:right">Paid</th><th style="text-align:left">Filed</th></tr></thead><tbody>${taxRows}</tbody></table></div></div>`
      : `<div class="card"><div class="empty">${hist.length ? 'No sales tax returns on the Sales history tab for these months (' + hist.length + ' on file – pick a longer range to see them).' : 'Add a "Sales history" tab to the sheet (Month, Total sales, Tax due, Late fees &amp; penalties, Timely discount, Amount paid, Filed, Due) to see your sales tax here.'}</div></div>`
  );
  const none = Object.keys(FIN_KEYS).every((k) => !finOn(k));
  if (none) return `${top}<div class="card"><div class="empty">Every Financial block is turned off. A Master Admin can turn them back on in Manager › Master admin › Financial tab.</div></div>`;
  return `${top}
    ${finOn('tiles') ? tiles : ''}
    ${phm() ? pgSeg('fin', finParts()) : '<div class="finfold"><button type="button" class="linkbtn" data-finall="open">Open all</button> · <button type="button" class="linkbtn" data-finall="shut">Close all</button></div>'}
    ${finSec('sales', 'Sales over time', `<div class="card"><div class="finbox">${finBars('sales', sItems, { aria: 'Net sales by ' + per, labels: lbl, empty: 'No sales in this range yet.' })}
      <p class="sub" style="margin:6px 0 0">Net sales by ${per}. A lighter bar is a part ${per} (the range cuts it, or SkyTab days are missing).${gran === 'month' ? ' Whole months on the Sales history tab use those totals (sales tax return).' : ''}</p></div></div>`)}
    ${finSec('sl', 'Sales vs. labor', `<div class="card"><div class="finbox">${sl}</div></div>`)}
    ${finSec('dow', 'Sales by day of the week', `<div class="card"><div class="finbox">${finBars('dow', dowItems, { aria: 'Average net sales by day of the week', empty: 'No SkyTab days in this range yet.' })}<p class="sub" style="margin:6px 0 0">Average net sales on open days${open.length ? ', from ' + open.length + ' day' + (open.length === 1 ? '' : 's') : ''}. Use it to staff the busy days.</p></div></div>`)}
    ${finPosView(span)}
    ${tax}
    ${qbCan() && !phm() ? `<div class="card">${rowBtn('data-more="books"', '<div class="txt"><b>QuickBooks</b><div class="sub">Log expenses and see the profit and loss</div></div><span>›</span>')}</div>` : ''}${phm() ? finbar : ''}`;
}
function finSetRange() {
  finPickSave();
  FIN.tip = null;
  FIN.err = '';
  FIN.posErr = '';
  render();
}
document.addEventListener('change', (e) => {
  const t = e.target;
  if (!t || !t.closest) return;
  if (t.matches('[data-finrng]')) {
    finPick.rng = t.value;
    finPick.gran = '';
    if (t.value === 'custom' && !(finPick.from && finPick.to)) {
      const y = plus(T(), -1);
      finPick.from = plus(y, -29);
      finPick.to = y;
    }
    finSetRange();
  } else if (t.matches('[data-finfrom],[data-finto]')) {
    if (!/^\d{4}-\d\d-\d\d$/.test(t.value)) return;
    finPick[t.matches('[data-finfrom]') ? 'from' : 'to'] = t.value;
    finPick.gran = '';
    finSetRange();
  }
});
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-fintip],[data-fingran],[data-finreload],[data-finposreload],[data-finsec],[data-finall],[data-finsal]');
  if (!b) return;
  const d = b.dataset;
  if (d.fintip) {
    const [c, i] = d.fintip.split(':');
    FIN.tip = FIN.tip && FIN.tip.c === c && FIN.tip.i === +i ? null : { c, i: +i };
  }
  if (d.finsec || d.finall) {
    if (d.finsec) finShut[d.finsec] = !finShut[d.finsec];
    else finShut = d.finall === 'shut' ? Object.fromEntries(FIN_SECS.map((k) => [k, true])) : {};
    save('fin-shut', JSON.stringify(finShut));
  }
  if (d.fingran) {
    finPick.gran = d.fingran;
    finPickSave();
    FIN.tip = null;
  }
  if (d.finsal) {
    FIN.sal = d.finsal === '1';
    FIN.tip = null;
  }
  if (d.finreload !== undefined) {
    FIN.err = '';
    FIN.posErr = '';
    FIN.histAt = 0;
    finLoad(true);
    finPosLoad(true);
  }
  if (d.finposreload !== undefined) {
    FIN.posErr = '';
    finPosLoad(true);
  }
  render();
});

/* ---------- Manager › Financial › QuickBooks (server 5.45+, Books.gs). Managers only.
   Pull: QuickBooks' Profit and Loss for the same dates as the rest of the tab.
   Push: expenses logged here go to the sheet's "QB expenses" tab and on to QuickBooks as Expenses. ---------- */
const QB = { st: null, stBusy: false, stErr: '', pnl: null, pnlKey: '', pnlAt: 0, pnlBusy: false, pnlErr: '', acc: null, exp: null, listBusy: false, listErr: '', setup: false, busy: '' };
const qbCan = () => !!data && finCan() && mgr() && Number(data.version) >= 5.45 && on('finBooks');
const qbHere = () => tab === 'mgr' && moreView === 'books';
// Leads log expenses too (server 5.48+); a manager reviews and sends them to QuickBooks
const qbLead = () => !!data && leadOnly() && on('financial') && on('finBooks') && Number(data.version) >= 5.48;
const qbUse = () => qbCan() || qbLead();
const qbPost = (call, args) => post({ fn: 'books', token: TOKEN, call, args: args || {} });
async function qbStatus() {
  if (QB.stBusy) return;
  QB.stBusy = true;
  QB.stErr = '';
  try {
    QB.st = await qbPost('status');
  } catch (e) {
    QB.stErr = finFail(e);
  }
  QB.stBusy = false;
  if (qbHere()) render();
}
async function qbPnl(force) {
  if (QB.pnlBusy || !QB.st || !QB.st.connected) return;
  const [from, to] = finRange(),
    key = from + '|' + to;
  if (!force && QB.pnl && QB.pnlKey === key && Date.now() - QB.pnlAt < 5 * 60e3) return;
  QB.pnlBusy = true;
  QB.pnlErr = '';
  try {
    QB.pnl = await qbPost('pnl', { from, to });
    QB.pnlKey = key;
    QB.pnlAt = Date.now();
  } catch (e) {
    QB.pnlErr = finFail(e);
  }
  QB.pnlBusy = false;
  if (qbHere()) render();
}
async function qbLists(fresh) {
  if (QB.listBusy || !QB.st || !QB.st.connected) return;
  QB.listBusy = true;
  QB.listErr = '';
  try {
    const [acc, exp] = await Promise.all([qbPost('accounts', { fresh: !!fresh }), qbPost('expenses')]);
    QB.acc = acc;
    QB.exp = exp.rows || [];
  } catch (e) {
    QB.listErr = finFail(e);
  }
  QB.listBusy = false;
  if (qbHere()) render();
}
function viewBooks() {
  if (!QB.st && !QB.stBusy && !QB.stErr) setTimeout(qbStatus, 0);
  const S = QB.st,
    upd = QB.stBusy || QB.pnlBusy || QB.listBusy ? 'Loading…' : '',
    M = mgr(),
    qbar = `<div class="finbar"><button type="button" class="btn sm" data-qb="refresh" title="Refresh">↻ Refresh</button><span class="sub">${upd}</span></div>`,
    sec = (body) => `${back()}<h1>${M ? 'QuickBooks' : 'Expenses'}</h1>${phm() ? body + qbar : qbar + body}`;
  if (!S) return sec(QB.stErr ? `<div class="hint">Couldn't check QuickBooks: ${esc(QB.stErr)} <button class="btn sm" data-qb="status">Try again</button></div>` : '<div class="hint">Checking QuickBooks…</div>');
  if (!M && !S.connected) return sec('<div class="card"><div class="empty">A manager needs to connect QuickBooks before expenses can be logged here.</div></div>');
  // 1. app keys
  if (!S.configured || QB.setup)
    return sec(`<div class="card"><div class="finbox">
      <p style="margin:0 0 8px"><b>Connect QuickBooks Online</b> to see its profit and loss here and send expenses to it.</p>
      <ol class="sub" style="margin:0 0 10px;padding-left:18px">
        <li>Sign in at <b>developer.intuit.com</b> with the QuickBooks login, create an app (QuickBooks Online and Payments) with the <b>Accounting</b> scope.</li>
        <li>Under Keys &amp; credentials › <b>Redirect URIs</b>, add this exactly:<div class="qbcopy"><code>${esc(S.redirect)}</code> <button type="button" class="btn sm" data-qbcopy="${esc(S.redirect)}">Copy</button></div></li>
        <li>Copy its Client ID and Client secret into the boxes below. Use the <b>Production</b> keys for the real books (Intuit asks a few questions about the app before it shows them); Development keys only reach a test company.</li>
      </ol>
      <form class="stack" data-form="qbkeys" style="padding:0">
        <label class="f">Client ID<input name="clientId" autocomplete="off" spellcheck="false"></label>
        <label class="f">Client secret<input name="clientSecret" type="password" autocomplete="off"></label>
        <label class="f">Keys are for<select name="mode"><option value="production" ${S.mode !== 'sandbox' ? 'selected' : ''}>Production – the real books</option><option value="sandbox" ${S.mode === 'sandbox' ? 'selected' : ''}>Development – a test company</option></select></label>
        <div class="row" style="gap:8px;padding:0"><button class="btn go" type="submit">Save keys</button>${S.configured ? '<button type="button" class="btn" data-qb="cancelsetup">Cancel</button>' : ''}</div>
        ${S.configured ? '<p class="sub" style="margin:0">Saving new keys disconnects QuickBooks until you connect again.</p>' : ''}
      </form></div></div>`);
  // 2. connect
  if (!S.connected)
    return sec(`<div class="card"><div class="finbox">
      <p style="margin:0 0 10px">Keys saved${S.mode === 'sandbox' ? ' (Development – test company)' : ''}. Now sign in to QuickBooks and pick the company. When it says it's connected, come back here and tap ↻ Refresh.</p>
      <div class="row" style="gap:8px;padding:0"><button type="button" class="btn go" data-qb="connect" ${QB.busy ? 'disabled' : ''}>${QB.busy === 'connect' ? 'Opening…' : 'Connect QuickBooks'}</button><button type="button" class="linkbtn" data-qb="setup">Change keys</button></div></div></div>`);
  // 3. connected: the expense form first (the reason managers come here), then what's logged, then the profit and loss
  const [from, to] = finRange(),
    key = from + '|' + to,
    span = from === to ? shortDay(from) : shortDay(from) + ' – ' + shortDay(to),
    custom = finPick.rng === 'custom';
  if (M && !QB.pnlBusy && !QB.pnlErr && (!QB.pnl || QB.pnlKey !== key || Date.now() - QB.pnlAt > 5 * 60e3)) setTimeout(qbPnl, 0);
  if (!QB.acc && !QB.listBusy && !QB.listErr) setTimeout(qbLists, 0);
  const P = QB.pnl && QB.pnlKey === key ? QB.pnl : null,
    money = (v) => pm(v).replace(/\.\d\d$/, ''),
    tile = (n, v, s) => `<div class="fintile"><div class="sub">${n}</div><b>${v}</b>${s ? `<div class="sub">${s}</div>` : ''}</div>`;
  let pnl;
  if (!P) pnl = QB.pnlErr ? `<div class="hint">Couldn't load the profit and loss: ${esc(QB.pnlErr)} <button class="btn sm" data-qb="pnl">Try again</button></div>` : '<div class="hint">Loading the profit and loss…</div>';
  else {
    const pct = (v) => (P.income ? ((v / P.income) * 100).toFixed(1) + '% of income' : ''),
      L = P.expenseLines.slice(0, 10),
      top = L.length ? L[0].v : 0;
    pnl = `<div class="fintiles">${tile('Income', money(P.income), '')}${tile('Cost of goods', money(P.cogs), pct(P.cogs))}${tile('Expenses', money(P.expenses + P.otherExpenses), pct(P.expenses + P.otherExpenses))}${tile('Net income', money(P.net), pct(P.net))}</div>
      <div class="card"><div class="finbox">${
        L.length
          ? `<div class="qbmix"><div class="qbrow qbhead sub"><span>Biggest expenses</span><span></span><span>Amount</span><span title="Share of income">% inc.</span></div>${L.map((x) => `<div class="qbrow"><span class="qbname">${esc(x.name)}</span><span class="fmbar"><span style="width:${top ? Math.max(1, (x.v / top) * 100) : 1}%"></span></span><b>${money(x.v)}</b><span class="sub">${P.income ? ((x.v / P.income) * 100).toFixed(1) + '%' : ''}</span></div>`).join('')}</div>`
          : '<div class="empty">No expenses in QuickBooks for these dates.</div>'
      }
      <p class="sub" style="margin:8px 0 0">From QuickBooks${P.company ? ' (' + esc(P.company) + ')' : ''}, ${esc(span)}${P.basis ? ', ' + esc(P.basis.toLowerCase()) + ' basis' : ''}. “% inc.” is each expense as a share of income. Only what's categorized in QuickBooks counts – bank transactions still waiting in Banking › For review aren't in here yet.</p></div></div>`;
  }
  // expenses
  const A = QB.acc,
    X = QB.exp || [],
    opt = (L, sel) => L.map((a) => `<option value="${esc(a.id)}" ${a.id === sel ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
  let last = {};
  try {
    last = JSON.parse(load('qb-last') || '{}') || {};
  } catch (_) {}
  const D = QB.draft || {};
  const form = !A
    ? QB.listErr
      ? `<div class="hint">Couldn't load QuickBooks accounts: ${esc(QB.listErr)} <button class="btn sm" data-qb="lists">Try again</button></div>`
      : '<div class="hint">Loading QuickBooks accounts…</div>'
    : `${
        Number(data.version) >= 5.47
          ? `<label class="btn qbscan${QB.busy === 'scan' ? ' dim' : ''}">${QB.busy === 'scan' ? 'Reading the receipt…' : D.receiptId ? '📷 Scan a different receipt' : '📷 Scan a receipt'}<input type="file" accept="image/*" data-qbscan hidden ${QB.busy ? 'disabled' : ''}></label>
        ${D.receiptId ? `<div class="hint" style="margin:8px 0">${D.read ? `<b>Filled in from the receipt</b>${D.missed.length ? ' – couldn’t find the ' + esc(D.missed.join(', ')) + ', so pick ' + (D.missed.length > 1 ? 'those' : 'that') : ''}. Check it before adding.` : '<b>Receipt saved</b>, but the text couldn’t be read – fill it in by hand.'} <a href="${esc(D.receiptUrl)}" target="_blank" rel="noopener">View receipt</a> · <button type="button" class="linkbtn" data-qb="clearscan">Remove</button></div>` : ''}`
          : ''
      }<form class="stack" data-form="qbexp" style="padding:0">
        <input type="hidden" name="receiptId" value="${esc(D.receiptId || '')}">
        <div class="findates"><label class="f">Date<input type="date" name="date" value="${esc(D.date || T())}" max="${T()}"></label><label class="f">Amount<input name="amount" inputmode="decimal" placeholder="0.00" value="${esc(D.amount || '')}"></label></div>
        <label class="f">Vendor<input name="vendor" placeholder="e.g. Costco, Sysco, Home Depot" value="${esc(D.vendor || '')}"></label>
        <label class="f">Category<select name="catId"><option value="">Pick one…</option>${opt(A.categories, D.receiptId ? D.catId : last.catId)}</select></label>
        <label class="f">Paid from<select name="fromId"><option value="">Pick one…</option>${opt(A.payFrom, D.receiptId ? D.fromId : last.fromId)}</select></label>
        ${A.noCash ? '<p class="sub" style="margin:-4px 0 0">No cash account in QuickBooks yet – add a Bank account with the detail type “Cash on hand” to log cash buys.</p>' : ''}
        <label class="f">Note (optional)<input name="note" placeholder="What it was for"></label>
        ${M ? '<label class="opt"><input type="checkbox" name="send" checked> Send to QuickBooks now</label>' : ''}
        <button class="btn go" type="submit">Add expense</button>
      </form>`;
  const rows = X.length
    ? X.slice(0, 25)
        .map(
          (x) => `<div class="row"><div class="txt"><b>${esc(x.vendor || x.cat)}</b> · ${pm(x.amount)}<div class="sub">${esc(shortDay(x.date))} · ${esc(x.cat)} · ${esc(x.from)}${x.note ? ' · ' + esc(x.note) : ''}${x.receipt ? ` · <a href="${esc(x.receipt)}" target="_blank" rel="noopener">Receipt</a>` : ''}${M && x.by && x.by !== data.me.name ? ' · by ' + esc(x.by) : ''}</div></div>${
            x.qbId
              ? '<span class="pill">In QuickBooks</span>'
              : `<span style="display:flex;gap:6px">${M ? `<button type="button" class="btn sm" data-qb="send" data-qbid="${esc(x.id)}" ${QB.busy ? 'disabled' : ''}>${QB.busy === 'send:' + x.id ? 'Sending…' : 'Send'}</button>` : '<span class="pill mute">Waiting for a manager</span>'}<button type="button" class="btn sm" data-qb="del" data-qbid="${esc(x.id)}" ${QB.busy ? 'disabled' : ''} aria-label="Delete">✕</button></span>`
          }</div>`
        )
        .join('')
    : '<div class="empty">No expenses logged here yet.</div>';
  const dates = `<div class="card finrange"><div class="finbox">
      <label class="f">Dates<select data-finrng>${FIN_RANGES.map(([k, n]) => `<option value="${k}" ${finPick.rng === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      ${custom ? `<div class="findates"><label class="f">From<input type="date" data-finfrom value="${esc(finPick.from || from)}" max="${T()}"></label><label class="f">To<input type="date" data-finto value="${esc(finPick.to || to)}" max="${T()}"></label></div>` : ''}
      <div class="sub" style="margin-top:4px">${esc(span)} · the same dates as the Financial tab</div></div></div>`;
  if (!M)
    return sec(`<h2 class="mgrp"><span>Log an expense</span></h2>
    <div class="card"><div class="finbox">${form}
      <p class="sub" style="margin:8px 0 0">A manager checks it and sends it to QuickBooks. Scan the receipt so it's kept with the expense.</p></div></div>
    <h2 class="mgrp"><span>Yours</span>${A ? '<button type="button" class="linkbtn" data-qb="lists">↻</button>' : ''}</h2>
    <div class="card">${rows}</div>`);
  const BP = phm() ? [['add', 'Add expense'], ['log', 'Logged'], ['pnl', 'Profit and loss']] : null,
    at = BP && pgAt('books', BP),
    show = (k) => !BP || at === k,
    head = (t) => (BP ? '' : t); // the part button already says it
  return sec(`${BP ? pgSeg('books', BP) : ''}${show('add') ? `${head('<h2 class="mgrp"><span>Log an expense</span></h2>')}
    <div class="card"><div class="finbox">${form}
      <p class="sub" style="margin:8px 0 0">Goes to QuickBooks as an Expense. If that card or bank account is connected in QuickBooks, its transaction will show as a <b>Match</b> in Banking – match it instead of adding it, or it counts twice.</p></div></div>` : ''}
    ${show('log') ? `${head(`<h2 class="mgrp"><span>Logged here</span>${A ? '<button type="button" class="linkbtn" data-qb="lists">↻</button>' : ''}</h2>`)}
    <div class="card">${rows}</div>` : ''}
    ${show('pnl') ? `${head('<h2 class="mgrp" style="margin-top:14px"><span>Profit and loss</span></h2>')}
    ${dates}${pnl}
    <p class="sub" style="margin:8px 4px 0">Connected to <b>${esc(S.company || 'QuickBooks')}</b>${S.mode === 'sandbox' ? ' (test company)' : ''}. <button type="button" class="linkbtn" data-qb="disconnect">Disconnect</button> · <button type="button" class="linkbtn" data-qb="setup">Change keys</button></p>
    <p class="sub" style="margin:4px 4px 0">Problem with QuickBooks in the app? <a href="legal/privacy.html#contact" target="_blank" rel="noopener">Contact support</a> and include any “Intuit ref” number from the error.</p>` : ''}`);
}
/** Let the expense form redraw from QB.draft instead of keeping what was typed before. */
function qbFormFresh() {
  DIRTY_FORMS.forEach((k) => k.indexOf('|qbexp|') >= 0 && DIRTY_FORMS.delete(k));
  lastOvHtml = lastMainHtml = '';
}
/* Scan a receipt: the photo is saved to the shop's Drive, read on the server, and the form filled in with what was found. */
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (!t || !t.matches || !t.matches('[data-qbscan]') || !t.files || !t.files[0]) return;
  const file = t.files[0];
  t.value = '';
  QB.busy = 'scan';
  render();
  try {
    const photo = await shrinkPhoto(file);
    const r = await qbPost('readReceipt', { photo });
    const s = r.suggest || {},
      want = { amount: 'amount', date: 'date', vendor: 'vendor', category: 'catId', 'paid from': 'fromId' };
    QB.draft = Object.assign({}, s, { receiptId: r.receiptId, receiptUrl: r.receiptUrl, read: r.read, missed: Object.keys(want).filter((n) => !s[want[n]]) });
    qbFormFresh();
    toast(r.read ? 'Receipt read – check the details' : "Receipt saved, but it couldn't be read");
  } catch (err) {
    toast(finFail(err));
  }
  QB.busy = '';
  render();
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-qb],[data-qbcopy]');
  if (!b) return;
  const d = b.dataset;
  if (d.qbcopy) return copyText(d.qbcopy);
  const k = d.qb;
  if (k === 'refresh') {
    QB.stErr = QB.pnlErr = QB.listErr = '';
    QB.pnlAt = 0;
    await qbStatus();
    if (QB.st && QB.st.connected) qbPnl(true), qbLists();
    return;
  }
  if (k === 'status') return (QB.stErr = ''), qbStatus();
  if (k === 'pnl') return (QB.pnlErr = ''), qbPnl(true);
  if (k === 'lists') return (QB.listErr = ''), qbLists(true);
  if (k === 'setup' || k === 'cancelsetup') return (QB.setup = k === 'setup'), render();
  if (k === 'clearscan') return (QB.draft = null), qbFormFresh(), render();
  if (k === 'connect') {
    const w = window.open('', '_blank'); // opened on the tap itself so it isn't blocked as a pop-up
    QB.busy = 'connect';
    render();
    try {
      const r = await qbPost('connectUrl');
      if (w) w.location = r.url;
      else location.href = r.url;
    } catch (err) {
      if (w) w.close();
      toast(finFail(err));
    }
    QB.busy = '';
    render();
    return;
  }
  if (k === 'disconnect') {
    if (!confirm('Disconnect QuickBooks? The Financial tab stops showing its numbers and expenses can’t be sent until you connect again. Nothing in QuickBooks changes.')) return;
    try {
      QB.st = await qbPost('disconnect');
      QB.pnl = QB.acc = QB.exp = null;
      toast('QuickBooks disconnected');
    } catch (err) {
      toast(finFail(err));
    }
    return render();
  }
  if (k === 'send' || k === 'del') {
    const x = (QB.exp || []).find((r) => r.id === d.qbid);
    if (!x) return;
    if (k === 'del' && !confirm('Delete ' + (x.vendor || x.cat) + ' ' + pm(x.amount) + '? It was never sent to QuickBooks.')) return;
    QB.busy = k + ':' + x.id;
    render();
    try {
      const r = await qbPost(k === 'send' ? 'sendExpense' : 'delExpense', { id: x.id });
      QB.exp = r.rows || QB.exp;
      toast(k === 'send' ? (r.attachErr ? 'Sent to QuickBooks, but ' + r.attachErr : 'Sent to QuickBooks') : 'Deleted');
      if (k === 'send') QB.pnlAt = 0;
    } catch (err) {
      toast(finFail(err));
    }
    QB.busy = '';
    render();
  }
});
document.addEventListener('submit', async (e) => {
  const f = e.target.closest && e.target.closest('form[data-form="qbkeys"],form[data-form="qbexp"]');
  if (!f) return;
  e.preventDefault();
  const v = (n) => {
    const el = f.elements.namedItem(n);
    return el ? (el.type === 'checkbox' ? el.checked : el.value.trim()) : '';
  };
  const btn = f.querySelector('button.go');
  if (btn) btn.disabled = true;
  try {
    if (f.dataset.form === 'qbkeys') {
      if (!v('clientId') || !v('clientSecret')) throw new Error('Paste both the Client ID and the Client secret');
      QB.st = await qbPost('saveKeys', { clientId: v('clientId'), clientSecret: v('clientSecret'), mode: v('mode') });
      QB.setup = false;
      QB.pnl = QB.acc = QB.exp = null;
      toast('Keys saved – now connect');
    } else {
      const sel = (n) => {
        const el = f.elements.namedItem(n);
        return el && el.selectedIndex > 0 ? el.options[el.selectedIndex].text : '';
      };
      const a = { date: v('date'), amount: v('amount'), vendor: v('vendor'), catId: v('catId'), cat: sel('catId'), fromId: v('fromId'), from: sel('fromId'), note: v('note'), send: v('send'), receiptId: v('receiptId') };
      if (!(Number(String(a.amount).replace(/[$,\s]/g, '')) > 0)) throw new Error('Type the amount');
      if (!a.catId) throw new Error('Pick a category');
      if (!a.fromId) throw new Error('Pick what it was paid from');
      const r = await qbPost('addExpense', a);
      save('qb-last', JSON.stringify({ catId: a.catId, fromId: a.fromId }));
      QB.exp = r.rows || QB.exp;
      if (a.send && !r.sendError) QB.pnlAt = 0;
      toast(r.sendError ? 'Saved here, but QuickBooks said: ' + r.sendError : r.attachErr ? 'Sent to QuickBooks, but ' + r.attachErr : a.send ? 'Added and sent to QuickBooks' + (a.receiptId ? ' with the receipt' : '') : mgr() ? 'Added – send it when you’re ready' : 'Logged – a manager will check it and send it');
      f.reset();
      QB.draft = null;
      qbFormFresh();
    }
  } catch (err) {
    toast(finFail(err));
  }
  if (btn) btn.disabled = false;
  render();
});

/* ---------- Manager › COGS: the Menu COGS and Prep COGS sheets, in the app. The sheets still do the math – the app
   writes only the cells you'd type in (names, ingredients, amounts, prices, pack sizes) and never a formula. ---------- */
const CG = { sub: 'menu', d: null, busy: '', err: '', open: {}, item: null, ings: null, ing: null, prep: null, recipe: null, price: null, saving: false };
const cogsCan = () => mgrCan('cogs') && on('cogs') && Number(data.version) >= 5.3;
const cogsHere = () => tab === 'mgr' && moreView === 'cogs';
const m4 = (x) => (x == null ? '—' : '$' + Number(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 }));
/* The COGS sheets work in oz. The app shows prices and amounts in the unit you pick (kept on this phone); f = that unit per oz. */
const CGU = { oz: { f: 1, l: 'oz' }, g: { f: 28.3495, l: 'g' }, lb: { f: 1 / 16, l: 'lb' }, kg: { f: 0.0283495, l: 'kg' } };
let cgU = (() => {
  try {
    return CGU[localStorage.getItem(NS + 'cg-unit')] ? localStorage.getItem(NS + 'cg-unit') : 'oz';
  } catch (_) {
    return 'oz';
  }
})();
/** Ingredients bought by the piece (cups, lids, bottles, a shake of garnish): their "per oz" in the sheet is really per piece. */
const cgEach = (unit) => /^(each|ea|ct|count|pcs?|pieces?|shakes?|bottles?|cups?|lids?|bags?|sleeves?)$/i.test(String(unit || '').trim());
const cgEachName = (unit) => (/^shake/i.test(String(unit || '').trim()) ? 'shake' : 'each');
/** Price for one of the chosen unit, from the sheet's cost per oz. */
function cgPer(perOz, unit) {
  if (perOz == null) return '—';
  if (cgEach(unit)) return m4(perOz) + '/' + cgEachName(unit);
  const v = perOz / CGU[cgU].f;
  return '$' + Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: v < 0.1 ? 5 : 4 }) + '/' + CGU[cgU].l;
}
const cgConv = (l) => l.unit === 'oz' && !l.qtyLinked; // recipe columns in plain oz convert; oz/ea and sheet-worked amounts stay as they are
const cgToU = (oz) => {
  if (oz == null || oz === '') return '';
  const d = cgU === 'oz' ? 10000 : cgU === 'g' ? 100 : 10000; // grams read better without the long tail
  return Math.round(Number(oz) * CGU[cgU].f * d) / d;
};
/** An amount box's value in oz: the original number when it wasn't touched, so rounding never rewrites the sheet. */
const cgBoxOz = (el, l) => (el && el.dataset.shown === el.value && el.dataset.oz !== undefined ? el.dataset.oz : cgConv(l) ? cgToOz(el ? el.value : '') : el ? el.value : '');
const cgToOz = (v) => {
  const t = String(v == null ? '' : v).replace(/[$,\s]/g, '');
  return t === '' ? '' : Math.round((Number(t) / CGU[cgU].f) * 10000) / 10000;
};
const cgUnitBar = () =>
  `<div class="seg" style="margin-bottom:10px" aria-label="Show prices per">${Object.keys(CGU)
    .map((k) => `<button data-cgunit="${k}" aria-pressed="${cgU === k}">per ${CGU[k].l}</button>`)
    .join('')}</div>`;
async function cgCall(call, args, quiet) {
  try {
    return await post({ fn: 'cogs', token: TOKEN, call, args: args || {} });
  } catch (e) {
    const m = String(e.message || e);
    if (/^signin/.test(m)) return signOut(m.replace(/^signin:\s*/, ''));
    if (!quiet) toast(m === 'timeout' ? 'The COGS sheet took too long – try again' : m);
    throw e;
  }
}
async function cgLoad(what, force) {
  if (CG.busy === what) return;
  if (!force && CG[what === 'overview' ? 'd' : what]) return;
  CG.busy = what;
  CG.err = '';
  try {
    const r = await cgCall(what, {}, true);
    if (what === 'overview') CG.d = r;
    if (what === 'ings') CG.ings = r.ingredients;
    if (what === 'prep') CG.prep = r;
  } catch (e) {
    CG.err = String(e.message || e);
  }
  CG.busy = '';
  if (cogsHere()) render();
}
const cgPill = (x) =>
  x.price == null || x.price === 0
    ? '<span class="pill mute">Set price</span>'
    : x.pct == null
      ? ''
      : `<span class="pill ${/over/i.test(x.status) ? 'warn' : 'ok'}">${x.pct.toFixed(1)}%</span>`;
function viewCogs() {
  const seg = `<div class="seg">${[
    ['menu', 'Menu'],
    ['ings', 'Ingredients'],
    ['prep', 'Prep'],
  ]
    .map(([k, n]) => `<button data-cgsub="${k}" aria-pressed="${CG.sub === k}">${n}</button>`)
    .join('')}</div>`;
  const err = CG.err ? `<div class="card"><div class="row"><div class="txt"><b>Couldn't open the COGS sheet</b><div class="sub">${esc(CG.err)}</div></div><button class="btn sm" data-cgreload>Try again</button></div></div>` : '';
  const body = CG.sub === 'ings' ? cgIngsView() : CG.sub === 'prep' ? cgPrepView() : cgMenuView();
  const url = CG.sub === 'prep' ? CG.prep && CG.prep.url : CG.d && CG.d.url;
  return `${back()}<h1>COGS</h1>${seg}${url ? `<p class="sub" style="margin:0 4px 10px">Edits write straight into your ${CG.sub === 'prep' ? 'Prep' : 'Menu'} COGS sheet, which works out the costs. <a href="${esc(url)}" target="_blank" rel="noopener">Open the sheet ↗</a></p>` : ''}${err}${body}`;
}
/* menu: categories start open on a computer, closed on a phone */
const cgOpen = (t) => (phm() ? CG.open[t] === true : CG.open[t] !== false);
function cgMenuView() {
  if (CG.item) return cgItemForm();
  if (!CG.d) {
    if (!CG.err) setTimeout(() => cgLoad('overview'), 0);
    return CG.err ? '' : '<div class="hint">Opening the Menu COGS sheet…</div>';
  }
  const D = CG.d,
    all = D.categories.reduce((a, c) => a.concat(c.items), []),
    over = all.filter((x) => /over/i.test(x.status)).length,
    noPrice = all.filter((x) => !x.price).length,
    missing = all.filter((x) => !x.inSummary);
  const warn = [
    D.narrow.length ? `<div class="card paywarn"><div class="row"><div class="txt"><b>Some costs are missing ingredients</b><div class="sub">${D.narrow.map((n) => `${esc(n.tab)} only looks up Ingredients rows 4–${n.end} (the list goes to row ${n.last})`).join('; ')}, so anything below that costs $0 there.</div></div><button class="btn sm go" data-cgwiden ${CG.saving ? 'disabled' : ''}>${CG.saving ? 'Fixing…' : 'Fix'}</button></div></div>` : '',
    missing.length ? `<p class="sub" style="margin:0 4px 10px"><b>Not on the Menu Summary tab:</b> ${missing.map((x) => esc(x.name)).join(', ')}. Saving one of them in the app adds it.</p>` : '',
  ].join('');
  return `${warn}<div class="card"><div class="row"><div class="txt"><b>${all.length} items</b><div class="sub">${over} over the COGS target${noPrice ? ' · ' + noPrice + ' without a price' : ''}</div></div><button class="btn sm" data-cgreload>Refresh</button></div></div>
    ${D.categories
      .map((c) => {
        const open = cgOpen(c.tab);
        return `<h2><button class="linkbtn" data-cgcat="${esc(c.tab)}" style="font:inherit;color:inherit">${open ? '▾' : '▸'} ${esc(c.tab)}</button> <span class="sub" style="font-weight:400">· ${c.items.length}</span></h2>
        ${open ? `<div class="card">${c.items.map((x) => rowBtn(`data-cgitem="${esc(c.tab)}" data-row="${x.row}"`, `<div class="txt"><b>${esc(x.name)}</b><div class="sub">${x.price ? m4(x.price) : 'No price'} · cost ${m4(x.cost)}</div></div>${cgPill(x)}<span>›</span>`)).join('')}${rowBtn(`data-cgadd="${esc(c.tab)}"`, '<div class="txt"><b>+ Add an item</b></div>')}</div>` : ''}`;
      })
      .join('')}`;
}
function cgItemForm() {
  const I = CG.item,
    ings = I.ingredients || [],
    names = ings.map((x) => x.name);
  if (I.loading) return '<div class="hint">Opening…</div>';
  const line = (l, i) => {
    const opts = `<option value="">—</option>${names.map((n) => `<option ${n === l.ing ? 'selected' : ''}>${esc(n)}</option>`).join('')}${l.ing && names.indexOf(l.ing) < 0 ? `<option selected>${esc(l.ing)}</option>` : ''}`;
    return `<div class="two" style="grid-template-columns:1fr 110px;align-items:end"><label class="f">Ingredient ${l.n}<select name="ing${i}" data-cgest ${l.ingLinked ? 'disabled' : ''}>${opts}</select></label>
      <label class="f">Amount (${esc(cgConv(l) ? CGU[cgU].l : l.unit)})<input name="qty${i}" type="text" inputmode="decimal" data-cgest value="${l.qty == null ? '' : cgConv(l) ? cgToU(l.qty) : l.qty}" data-oz="${l.qty == null ? '' : l.qty}" data-shown="${l.qty == null ? '' : cgConv(l) ? cgToU(l.qty) : l.qty}" ${l.qtyLinked ? 'disabled title="Worked out in the sheet (Assumptions)"' : ''}></label></div><div class="sub" id="cgl${i}" style="margin:-6px 2px 8px"></div>${l.qtyLinked ? '<div class="sub" style="margin:-6px 2px 6px">Amount comes from the Assumptions tab – change it in the sheet.</div>' : ''}`;
  };
  return `<button class="btn sm" data-cgback style="margin-bottom:6px">‹ Menu</button>${cgUnitBar()}
    <h2>${I.isNew ? 'New item · ' + esc(I.tab) : esc(I.name) + ' <span class="sub" style="font-weight:400">· ' + esc(I.tab) + '</span>'}</h2>
    ${I.isNew ? '' : `<div class="card"><div class="row"><div class="txt"><b>Cost ${m4(I.cost)}</b><div class="sub">${I.pct == null ? 'No price yet' : I.pct.toFixed(1) + '% of the price'}${I.margin == null ? '' : ' · margin ' + I.margin.toFixed(1) + '%'}${I.ideal ? ' · price for 25%: ' + m4(I.ideal) : ''}</div></div>${cgPill(I)}</div></div>`}
    <div class="card"><form class="stack" id="cgform" onsubmit="return false" style="padding:14px">
      <label class="f">Name<input name="name" maxlength="80" value="${esc(I.name || '')}"></label>
      <label class="f">Selling price ($)<input name="price" type="text" inputmode="decimal" data-cgest value="${I.price == null ? '' : I.price}" ${I.priceLinked ? 'disabled' : ''}></label>
      ${I.lines.map(line).join('')}
      <div class="sub" id="cgest"></div>
      <button class="btn go" data-cgsave ${CG.saving ? 'disabled' : ''}>${CG.saving ? 'Saving…' : I.isNew ? 'Add to ' + esc(I.tab) : 'Save'}</button>
    </form></div>`;
}
/** Live estimate while editing: amount × cost per oz from the Ingredients tab (the sheet works it out the same way). */
function cgEstimate() {
  const f = $('#cgform'),
    out = $('#cgest');
  if (!f || !out || !CG.item) return;
  const per = {},
    unitOf = {};
  (CG.item.ingredients || []).forEach((x) => {
    per[x.name] = x.perOz;
    unitOf[x.name] = x.unit;
  });
  let c = 0,
    unknown = 0;
  CG.item.lines.forEach((l, i) => {
    const ing = (f.elements['ing' + i] || {}).value,
      q = Number(String(cgBoxOz(f.elements['qty' + i], l) || '').replace(/[$,\s]/g, '')),
      note = $('#cgl' + i);
    if (note) note.innerHTML = ing && per[ing] != null ? `${cgPer(per[ing], unitOf[ing])}${q ? ` · this line <b>${m4(Math.round(q * per[ing] * 10000) / 10000)}</b>` : ''}` : ing ? 'No cost for this ingredient yet' : '';
    if (!ing || !q) return;
    if (per[ing] == null) unknown++;
    else c += q * per[ing];
  });
  const p = Number(String(f.elements.price.value || '').replace(/[$,\s]/g, ''));
  out.innerHTML = `Estimated cost <b>${m4(Math.round(c * 100) / 100)}</b>${p > 0 ? ` · <b>${((c / p) * 100).toFixed(1)}%</b> of the price` : ''}${unknown ? ` · ${unknown} ingredient${unknown > 1 ? 's' : ''} without a cost` : ''}. The sheet's number shows after you save.`;
}
/* ingredients */
function cgIngsView() {
  if (CG.ing) return cgIngForm();
  if (!CG.ings) {
    if (!CG.err) setTimeout(() => cgLoad('ings'), 0);
    return CG.err ? '' : '<div class="hint">Loading ingredients…</div>';
  }
  const cats = [...new Set(CG.ings.map((x) => x.cat || 'Other'))];
  return `${cgUnitBar()}<div class="card"><div class="row"><input type="search" data-cgq placeholder="Search ingredients" autocomplete="off" style="flex:1"><button class="btn sm go" data-cgingnew>+ Add</button></div></div>
    ${cats
      .map(
        (c) => `<h2 data-cgcathead>${esc(c)}</h2><div class="card">${CG.ings
          .filter((x) => (x.cat || 'Other') === c)
          .map((x) => rowBtn(`data-cging="${x.row}" data-q="${esc((x.name + ' ' + x.cat).toLowerCase())}"`, `<div class="txt"><b>${esc(x.name)}</b><div class="sub">${x.cost == null ? 'No cost' : m4(x.cost)} for ${x.qty == null ? '?' : x.qty} ${esc(x.unit)}${x.src === 'inv' ? ' · from Inventory' : x.src === 'prep' ? ' · from Prep' : x.costLinked ? ' · linked' : ''}${x.catchingUp ? ' · updating' : ''}</div></div>${x.cost == null || !x.cost ? '<span class="pill mute">No cost</span>' : `<span class="money">${cgPer(x.perOz, x.unit)}</span>`}<span>›</span>`))
          .join('')}</div>`
      )
      .join('')}`;
}
function cgIngForm() {
  const x = CG.ing,
    isNew = !x.row;
  return `<button class="btn sm" data-cgback style="margin-bottom:6px">‹ Ingredients</button><h2>${isNew ? 'New ingredient' : esc(x.name)}</h2>
    <div class="card"><form class="stack" id="cgform" onsubmit="return false" style="padding:14px">
      ${isNew ? '<label class="f">Name<input name="name" maxlength="80"></label>' : ''}
      <label class="f">Category<input name="cat" maxlength="60" value="${esc(x.cat || '')}" list="cgcats"></label>
      <datalist id="cgcats">${[...new Set((CG.ings || []).map((i) => i.cat).filter(Boolean))].map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
      <div class="two"><label class="f">Purchase unit<input name="unit" maxlength="30" value="${esc(x.unit || '')}" placeholder="oz, lbs, gal, each"></label>
      <label class="f">Purchase qty<input name="qty" type="text" inputmode="decimal" value="${x.qty == null ? '' : x.qty}" ${x.qtyLinked ? 'disabled' : ''}></label></div>
      ${
        x.src === 'inv'
          ? `<label class="f">Price in Inventory ($ per ${esc(x.invUnit || 'unit')})<input name="invcost" type="text" inputmode="decimal" value="${x.invCost == null ? '' : x.invCost}"></label>
      <div class="sub" style="margin:-4px 2px 4px">Saves to Inventory › ${esc(x.srcItem)} › Unit cost, so the Inventory screen and reorder costs match.${x.invMult && x.invMult !== 1 ? ` COGS uses it × ${Math.round(x.invMult * 100) / 100} for the ${x.qty == null ? '' : x.qty + ' '}${esc(x.unit)} here.` : ''} Cost for that qty now: <b>${x.cost == null ? '—' : m4(x.cost)}</b>.</div>`
          : `<label class="f">Cost for that qty ($)<input name="cost" type="text" inputmode="decimal" value="${x.cost == null ? '' : x.cost}" ${x.costLinked ? 'disabled' : ''}></label>
      ${
        x.src === 'prep'
          ? `<div class="sub" style="margin:-4px 2px 4px">This is the batch cost of “${esc(x.srcItem)}” in Prep COGS. Change its ingredient prices or amounts under Prep. <button type="button" class="linkbtn" data-cgsub="prep">Go to Prep ›</button></div>`
          : x.costLinked
            ? `<div class="sub" style="margin:-4px 2px 4px">This cost is worked out by a formula${x.link ? ' (' + esc(x.link) + ')' : ''} – change it in the sheet.</div>`
            : ''
      }`
      }
      ${isNew ? '' : `<div class="sub">${cgEach(x.unit) ? cgPer(x.perOz, x.unit) : Object.keys(CGU).map((k) => { const u = cgU; cgU = k; const t = cgPer(x.perOz, x.unit); cgU = u; return t; }).join(' · ')}. Renaming isn't done here because recipes look ingredients up by name.</div>`}
      <button class="btn go" data-cgingsave ${CG.saving ? 'disabled' : ''}>${CG.saving ? 'Saving…' : isNew ? 'Add ingredient' : 'Save'}</button>
    </form></div>`;
}
/* prep */
function cgPrepView() {
  if (CG.recipe) return cgRecipeView();
  if (CG.price) return cgPriceForm();
  if (!CG.prep) {
    if (!CG.err) setTimeout(() => cgLoad('prep'), 0);
    return CG.err ? '' : '<div class="hint">Opening the Prep COGS sheet…</div>';
  }
  const P = CG.prep;
  return `<h2>Batch recipes</h2><div class="card">${P.summary
    .map((x) => (x.tab ? rowBtn(`data-cgrecipe="${esc(x.tab)}"`, `<div class="txt"><b>${esc(x.name)}</b><div class="sub">Batch ${m4(x.batch)} · ${x.yieldOz == null ? '?' : x.yieldOz} fl oz</div></div><span class="money">${m4(x.perOz)}/oz</span><span>›</span>`) : `<div class="row"><div class="txt"><b>${esc(x.name)}</b><div class="sub">Batch ${m4(x.batch)}</div></div><span class="money">${m4(x.perOz)}/oz</span></div>`))
    .join('')}</div>
    <h2>Master price list</h2><div class="card"><div class="row"><input type="search" data-cgq placeholder="Search prices" autocomplete="off" style="flex:1"><button class="btn sm go" data-cgpricenew>+ Add</button></div>
    ${P.prices.map((x) => rowBtn(`data-cgprice="${x.row}" data-q="${esc(x.name.toLowerCase())}"`, `<div class="txt"><b>${esc(x.name)}</b><div class="sub">${m4(x.price)} for ${esc(x.unit)} (${x.qty == null ? '?' : x.qty} ${esc(x.costUnit)}) · ${x.perUnit == null ? '—' : '$' + x.perUnit}/${esc(x.costUnit)}</div></div>${!x.price ? '<span class="pill mute">No price</span>' : ''}<span>›</span>`)).join('')}</div>`;
}
function cgPriceForm() {
  const x = CG.price,
    isNew = !x.row;
  return `<button class="btn sm" data-cgback style="margin-bottom:6px">‹ Prep</button><h2>${isNew ? 'New price' : esc(x.name)}</h2>
    <div class="card"><form class="stack" id="cgform" onsubmit="return false" style="padding:14px">
      ${isNew ? '<label class="f">Ingredient<input name="name" maxlength="80"></label>' : ''}
      <label class="f">Purchase unit<input name="unit" maxlength="40" value="${esc(x.unit || '')}" placeholder="10 lb bag, Gallon, 1.75 L"></label>
      <div class="two"><label class="f">Purchase qty (in ${isNew ? 'costing unit' : esc(x.costUnit)})<input name="qty" type="text" inputmode="decimal" value="${x.qty == null ? '' : x.qty}" ${x.qtyLinked ? 'disabled' : ''}></label>
      ${isNew ? '<label class="f">Costing unit<select name="costUnit"><option>g</option><option>mL</option><option>each</option><option>stick</option></select></label>' : ''}</div>
      <label class="f">Purchase price ($)<input name="price" type="text" inputmode="decimal" value="${x.price == null ? '' : x.price}" ${x.priceLinked ? 'disabled' : ''}></label>
      <button class="btn go" data-cgpricesave ${CG.saving ? 'disabled' : ''}>${CG.saving ? 'Saving…' : isNew ? 'Add' : 'Save'}</button>
    </form></div>`;
}
function cgRecipeView() {
  const R = CG.recipe;
  if (R.loading) return '<button class="btn sm" data-cgback style="margin-bottom:6px">‹ Prep</button><div class="hint">Opening…</div>';
  return `<button class="btn sm" data-cgback style="margin-bottom:6px">‹ Prep</button><h2>${esc(R.title)}</h2>${R.note ? `<p class="sub" style="margin:0 4px 10px">${esc(R.note)}</p>` : ''}
    <div class="card">${R.lines
      .map((l) => `<div class="row"><div class="txt"><b>${esc(l.ing)}</b><div class="sub">${esc(l.written)} · ${m4(l.cost)}</div></div>${l.qtyLinked ? `<span class="sub">${l.qty} ${esc(l.unit)}</span>` : `<input type="text" inputmode="decimal" data-cgqty="${l.row}" data-ing="${esc(l.ing)}" value="${l.qty == null ? '' : l.qty}" style="width:84px;text-align:right" aria-label="Amount of ${esc(l.ing)}"><span class="sub" style="min-width:34px">${esc(l.unit)}</span><button class="btn sm" data-cglinesave="${l.row}" ${CG.saving ? 'disabled' : ''}>Save</button>`}</div>`)
      .join('')}</div>
    <div class="card">${R.totals.map((t) => `<div class="row"><div class="txt">${esc(t.label)}</div><b>${t.value == null ? '—' : /yield/i.test(t.label) ? t.value : m4(t.value)}</b></div>`).join('')}</div>`;
}
const cgVal = (f, n) => (f.elements[n] && !f.elements[n].disabled ? f.elements[n].value : undefined);
document.addEventListener('input', (e) => {
  const el = e.target;
  if (!el || !el.dataset) return;
  if (el.dataset.cgest !== undefined) cgEstimate();
  if (el.dataset.cgq !== undefined) {
    const q = el.value.trim().toLowerCase(),
      card = el.closest('.card') && el.closest('.card').parentElement;
    (card || document).querySelectorAll('[data-q]').forEach((r) => (r.hidden = !!q && r.dataset.q.indexOf(q) < 0));
  }
});
document.addEventListener('change', (e) => {
  if (e.target && e.target.dataset && e.target.dataset.cgest !== undefined) cgEstimate();
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-cgsub],[data-cgreload],[data-cgcat],[data-cgitem],[data-cgadd],[data-cgback],[data-cgsave],[data-cgwiden],[data-cging],[data-cgingnew],[data-cgingsave],[data-cgrecipe],[data-cgprice],[data-cgpricenew],[data-cgpricesave],[data-cglinesave],[data-cgunit]');
  if (!b || !cogsCan() || b.disabled) return;
  const d = b.dataset;
  if (d.cgunit) {
    // keep what's typed in an open item: amounts go back to oz before the unit changes
    const f = $('#cgform'),
      I = CG.item;
    if (f && I && I.lines && f.elements.price) {
      I.name = f.elements.name.value;
      if (!f.elements.price.disabled) I.price = f.elements.price.value;
      I.lines.forEach((l, i) => {
        if (f.elements['ing' + i] && !f.elements['ing' + i].disabled) l.ing = f.elements['ing' + i].value;
        const q = f.elements['qty' + i];
        if (q && !q.disabled) l.qty = cgBoxOz(q, l);
      });
    }
    cgU = d.cgunit;
    try {
      localStorage.setItem(NS + 'cg-unit', cgU);
    } catch (_) {}
    render();
    return setTimeout(cgEstimate, 0);
  }
  if (d.cgsub) {
    CG.sub = d.cgsub;
    CG.item = CG.ing = CG.recipe = CG.price = null;
    window.scrollTo(0, 0);
    return render();
  }
  if (d.cgreload !== undefined) {
    CG.err = '';
    const w = CG.sub === 'ings' ? 'ings' : CG.sub === 'prep' ? 'prep' : 'overview';
    cgLoad(w, true);
    return render();
  }
  if (d.cgcat) {
    CG.open[d.cgcat] = !cgOpen(d.cgcat);
    return render();
  }
  if (d.cgback !== undefined) {
    CG.item = CG.ing = CG.recipe = CG.price = null;
    return render();
  }
  if (d.cgitem) {
    CG.item = { loading: true };
    window.scrollTo(0, 0);
    render();
    try {
      const r = await cgCall('item', { tab: d.cgitem, row: d.row });
      CG.item = Object.assign(r.item, { ingredients: r.ingredients });
    } catch (_) {
      CG.item = null;
    }
    render();
    return setTimeout(cgEstimate, 0);
  }
  if (d.cgadd) {
    const c = CG.d.categories.find((x) => x.tab === d.cgadd);
    CG.item = { loading: true };
    render();
    try {
      // the ingredient list comes with any item; a category's first item is enough
      const first = c.items[0],
        r = first ? await cgCall('item', { tab: c.tab, row: first.row }) : { item: { lines: [] }, ingredients: [] };
      CG.item = { isNew: true, tab: c.tab, name: '', price: null, ingredients: r.ingredients, lines: r.item.lines.map((l) => ({ n: l.n, unit: l.unit, ing: '', qty: null })) };
    } catch (_) {
      CG.item = null;
    }
    render();
    return setTimeout(cgEstimate, 0);
  }
  if (d.cgsave !== undefined) {
    const f = $('#cgform'),
      I = CG.item;
    const args = {
      tab: I.tab,
      row: I.row,
      expect: I.isNew ? undefined : I.name,
      name: f.elements.name.value.trim(),
      price: cgVal(f, 'price'),
      lines: I.lines.map((l, i) => {
        return { ing: (f.elements['ing' + i] || {}).value || '', qty: l.qtyLinked ? '' : String(cgBoxOz(f.elements['qty' + i], l)) };
      }),
    };
    if (!args.name) return toast('Give the item a name');
    CG.saving = true;
    render();
    try {
      const r = await cgCall(I.isNew ? 'addItem' : 'saveItem', args);
      CG.item = Object.assign(r.item, { ingredients: I.ingredients });
      CG.d = null; // the list reloads with the sheet's new numbers
      toast(I.isNew ? 'Added to ' + I.tab : 'Saved');
    } catch (_) {}
    CG.saving = false;
    render();
    return setTimeout(cgEstimate, 0);
  }
  if (d.cgwiden !== undefined) {
    CG.saving = true;
    render();
    try {
      CG.d = await cgCall('widen');
      toast('Fixed – every ingredient is looked up now');
    } catch (_) {}
    CG.saving = false;
    return render();
  }
  if (d.cging) {
    CG.ing = Object.assign({}, (CG.ings || []).find((x) => String(x.row) === d.cging));
    window.scrollTo(0, 0);
    return render();
  }
  if (d.cgingnew !== undefined) {
    CG.ing = { row: 0 };
    return render();
  }
  if (d.cgingsave !== undefined) {
    const f = $('#cgform'),
      x = CG.ing,
      isNew = !x.row;
    const args = { row: x.row, expect: isNew ? undefined : x.name, name: isNew ? f.elements.name.value.trim() : undefined, cat: cgVal(f, 'cat'), unit: cgVal(f, 'unit'), qty: cgVal(f, 'qty'), cost: cgVal(f, 'cost'), invCost: cgVal(f, 'invcost') };
    if (args.invCost !== undefined && Number(String(args.invCost).replace(/[$,\s]/g, '')) === x.invCost) delete args.invCost; // unchanged
    if (isNew && !args.name) return toast('Give the ingredient a name');
    CG.saving = true;
    render();
    try {
      const r = await cgCall(isNew ? 'addIng' : 'saveIng', args);
      CG.ings = r.ingredients;
      CG.ing = null;
      CG.d = null;
      if (inv) inv.at = 0; // the Inventory screen picks up a new coffee cost
      toast(isNew ? 'Added ' + args.name : args.invCost !== undefined ? 'Saved to Inventory – the sheet catches up in a minute' : 'Saved');
    } catch (_) {}
    CG.saving = false;
    return render();
  }
  if (d.cgrecipe) {
    CG.recipe = { loading: true };
    window.scrollTo(0, 0);
    render();
    try {
      CG.recipe = (await cgCall('prepRecipe', { tab: d.cgrecipe })).recipe;
    } catch (_) {
      CG.recipe = null;
    }
    return render();
  }
  if (d.cglinesave) {
    const inp = $(`[data-cgqty="${d.cglinesave}"]`);
    CG.saving = true;
    render();
    try {
      CG.recipe = (await cgCall('savePrepLine', { tab: CG.recipe.tab, row: Number(d.cglinesave), expect: inp ? inp.dataset.ing : undefined, qty: inp ? inp.value : '' })).recipe;
      CG.prep = null;
      toast('Saved');
    } catch (_) {}
    CG.saving = false;
    return render();
  }
  if (d.cgprice) {
    CG.price = Object.assign({}, CG.prep.prices.find((x) => String(x.row) === d.cgprice));
    window.scrollTo(0, 0);
    return render();
  }
  if (d.cgpricenew !== undefined) {
    CG.price = { row: 0 };
    return render();
  }
  if (d.cgpricesave !== undefined) {
    const f = $('#cgform'),
      x = CG.price,
      isNew = !x.row;
    const args = { row: x.row, expect: isNew ? undefined : x.name, name: isNew ? f.elements.name.value.trim() : undefined, unit: cgVal(f, 'unit'), qty: cgVal(f, 'qty'), price: cgVal(f, 'price'), costUnit: isNew ? f.elements.costUnit.value : undefined };
    if (isNew && !args.name) return toast('Give it a name');
    CG.saving = true;
    render();
    try {
      const r = await cgCall(isNew ? 'addPrice' : 'savePrice', args);
      CG.prep = Object.assign({}, CG.prep, { prices: r.prices, summary: r.summary });
      CG.price = null;
      toast(isNew ? 'Added' : 'Saved');
    } catch (_) {}
    CG.saving = false;
    return render();
  }
});

function viewMore() {
  const views = {
    settings: viewSettings,
    push: viewPush,
    reminders: viewReminders,
    widget: viewWidget,
    requests: viewRequests,
    avail: viewAvail,
    time: viewTime,
    news: viewNews,
    resources: viewResources,
    recipes: () => viewRecipes({ back: back() }),
    training: () => (can('train') ? viewTraining() : viewMoreList()),
    dialin: () => (dialPage() ? viewDialIn() : viewMoreList()),
    handoffs: () => (hoCan() ? viewHandoffs() : viewMoreList()),
    evals: () => (evCan() ? viewEvals() : viewMoreList()),
    path: () => (lvCan() ? viewPath() : viewMoreList()),
    drawer: () => (on('drawer') ? viewDrawer() : viewMoreList()),
    tools: viewTools,
    master: viewMaster,
    setup: viewSetup,
    team: () => (mgr() ? viewTeam() : viewMoreList()),
    pay: () => (payCan() ? viewPay() : viewMoreList()),
    miles: () => (mlOn() ? mlView() : viewMoreList()),
    find: () => (NL() ? nlFind() : viewMoreList()), // a computer's Find, from the side menu (phones have the tab)
    flight: () => (flightOn() ? viewFlight() : viewMoreList()),
    hubbar: () => (NL() && lead() ? nlHubView('hubbar') : viewMoreList()),
    hubteam: () => (NL() && lead() ? nlHubView('hubteam') : viewMoreList()),
  };
  if (shop() && ['news', 'resources', 'settings', 'recipes', 'dialin', 'tools'].indexOf(moreView) < 0) moreView = wide() && !BB() ? 'news' : '';
  if (!views[moreView] && wide() && !BB()) moreView = 'settings'; // desktop has no More list – the sidebar lists everything
  return views[moreView] ? views[moreView]() : viewMoreList();
}
/** Checklists go in More when the phone bar has no Lists button (managers with Numbers on). */
const listsInMore = () => on('lists') && mainTabs().some((t) => t[0] === 'lists' && t[3] === 'deskonly');
function viewMoreList() {
  if (NL() && !wide()) return nlFind();
  if (BB()) return bbMore();
  if (shop())
    return `<h1>More</h1><div class="card">${rowBtn('data-more="news"', '<div class="txt"><b>Announcements</b></div><span>›</span>')}${(data.links || []).some((l) => !l.group) ? rowBtn('data-more="resources"', '<div class="txt"><b>Other resources</b></div><span>›</span>') : ''}${on('tools') ? rowBtn('data-more="tools"', '<div class="txt"><b>Tools</b><div class="sub">Strength, drawer, flavor wheel, cupping</div></div><span>›</span>') : ''}</div>
    <div class="card">${rowBtn('data-more="settings"', '<div class="txt"><b>Settings</b><div class="sub">Look, sign out</div></div><span>›</span>')}</div>`;
  const pendN = (data.requests || []).filter(canDecide).length;
  const unreadN = (data.announcements || []).filter((a) => !a.read).length;
  const item = (k, label, sub, extra) =>
    rowBtn(
      `data-more="${k}"`,
      `<div class="txt"><b>${label}</b>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${extra || ''}<span>›</span>`
    );
  const pill = (n) => (n ? `<span class="pill warn" style="margin-right:8px">${n}</span>` : '');
  return `<h1>More</h1><div class="card">
      ${on('news') ? item('news', 'Announcements', '', pill(unreadN)) : ''}
      ${on('timeclock') && !mgrOwns('time') && mgr() ? item('time', mgrCan('time') ? 'Time sheets' : 'My time', mgrCan('time') ? 'Labor by day, week or pay period' : 'Your hours and estimated pay') : ''}
      ${on('requests') && !mgrOwns('requests') ? item('requests', 'Requests', 'Time off, swaps, covers and open shifts', pill(pendN)) : ''}
      ${on('availability') ? item('avail', 'Availability', "When you can't work") : ''}
      ${dialPage() && !leadOnly() ? item('dialin', 'Dial-in log', "Today's espresso settings and history") : ''}
      ${hoCan() && !leadOnly() ? item('handoffs', 'Handoffs', mgr() ? 'Every shift handoff, by day or week' : 'Handoffs for your shifts, last 3 days', pill((data.handoffs || []).filter((h) => !h.read).length)) : ''}
      ${on('drawer') && !leadOnly() ? item('drawer', 'Drawer count', 'Count and close the drawer') : ''}
      ${listsInMore() ? `<span class="mobonly">${rowBtn('data-tab="lists"', '<div class="txt"><b>Checklists</b><div class="sub">Opening, mid, closing and side work</div></div><span>›</span>')}</span>` : ''}
      ${['training', 'tests', 'manual', 'library', 'hr', 'foodhandler', 'progress'].some(on) ? rowBtn('data-tab="tests" class="mobonly"', '<div class="txt"><b>Training</b><div class="sub">Manual, study guides, tests, resources and forms</div></div><span>›</span>') : ''}
      ${Number(data.version) >= 5.04 && on('recipes') ? item('recipes', 'Recipes', 'Drink builds and prep, step by step') : ''}
      ${on('tools') ? item('tools', 'Tools', staffOnly() ? 'Coffee strength, ratios, flavor wheel, drawer' : 'Coffee strength, ratios, flavor wheel, cupping, drawer') : ''}
      ${mgr() && on('inventory') ? `<span class="mobonly">${rowBtn('data-tab="inventory"', '<div class="txt"><b>Inventory</b><div class="sub">Count and reorder</div></div><span>›</span>')}</span>` : ''}
      ${shop() ? item('resources', 'Resources', 'Guides, handbooks, documents') : ''}

      ${mgr() ? rowBtn('data-tab="mgr"', `<div class="txt"><b>Manager</b><div class="sub">${mgr() ? 'Time sheets, scheduling, requests, payroll, team, reports' : 'The manager pages opened up for you'}</div></div><span>›</span>`) : ''}</div>
    <div class="card">${item('settings', 'Settings', 'Notifications, reminders, look, sign out')}</div>
    ${poweredLine()}`;
}
/** Settings: everything about this person and this phone, in one place (phone: from More; desktop: in the sidebar). */
function viewSettings() {
  if (shop())
    return `${wide() ? '' : back()}<h1>Settings</h1>
    <h2>Look</h2><div class="seg">${[
      ['auto', 'Auto'],
      ['light', 'Light'],
      ['dark', 'Dark'],
    ]
      .map(([k, n]) => `<button data-theme="${k}" aria-pressed="${theme() === k}">${n}</button>`)
      .join('')}</div>
    ${!lookAll() && Number(data.version) ? `<h2>New look (only on this iPad)</h2><div class="seg"><button data-look="old" aria-pressed="${!NX()}">Current look</button><button data-look="new" aria-pressed="${NX()}">Bar Board</button></div><p class="sub" style="margin:-4px 4px 12px">A preview of the redesign. Phones and other iPads don’t change.</p>` : ''}
    <h2>Shop iPad</h2><div class="card"><div class="row"><div class="txt sub">Signed in as <b>${esc(data.me.name)}</b>. It stays signed in. Signing out takes this iPad's 4-digit code; a manager can also sign it out from Team by giving it a new code.</div><button class="btn sm" data-signout>Sign out</button></div></div>
    ${poweredLine()}`;
  pushCheck();
  const item = (k, label, sub) =>
      rowBtn(
        `data-more="${k}"`,
        `<div class="txt"><b>${label}</b>${sub ? `<div class="sub">${sub}</div>` : ''}</div><span>›</span>`
      ),
    R = data.reminders || {};
  const remindSub =
    data.me.reminders === 'Off'
      ? 'Off'
      : R.by === 'push'
        ? data.me.reminders + ' · by notification'
        : data.me.email
          ? data.me.reminders + ' · ' + esc(data.me.email)
          : 'Off – no email';
  return `${back()}<h1>Settings</h1><div class="card">
      ${data.push && data.push.ready ? item('push', 'Notifications', pushOn_() ? 'On for this ' + deviceKind() : 'Off on this ' + deviceKind()) : ''}
      ${item('reminders', 'Shift reminders', remindSub)}
      ${data.me.widget && !shop() ? item('widget', 'iPhone widget', "Who's on the clock, labor today and what's waiting") : ''}
      ${canSwitch() ? rowBtn('data-locs', `<div class="txt"><b>Location</b><div class="sub">${esc(locName(HERE))}</div></div><span>›</span>`) : ''}</div>
    <h2>Look</h2><div class="seg">${[
      ['auto', 'Auto'],
      ['light', 'Light'],
      ['dark', 'Dark'],
    ]
      .map(([k, n]) => `<button data-theme="${k}" aria-pressed="${theme() === k}">${n}</button>`)
      .join('')}</div>
    ${!lookAll() && (data.master || load('pt-look')) ? `<h2>New look (only on this ${deviceKind()})</h2><div class="seg"><button data-look="old" aria-pressed="${!NL()}">Current look</button><button data-look="new" aria-pressed="${NL()}">New look</button></div><p class="sub" style="margin:-4px 4px 12px">A preview of the redesign. Nobody else sees it.</p>` : ''}
    ${mgr() ? loadsCard() : ''}
    <h2>${esc(data.me.name)} · ${esc(data.me.role)}</h2><div class="card"><div class="row"><div class="txt sub">Signed in on this ${deviceKind()}.${!standalone() && !wide() ? ' Tip: add this app to your home screen.' : ''}</div><button class="btn sm" data-signout>Sign out</button></div></div>
    ${poweredLine()}`;
}

/* ---------- loading screen (in index.html, so it shows before this file has even loaded) ---------- */
/* It stays up for at least SPLASH_MIN_MS every time the app opens, even when saved data is ready at once – the pause is
   part of the feel. Only a fresh open shows it (coming back from the background on a phone or iPad doesn't reload). */
const SPLASH_MIN_MS = 2500;
let splashT = 0,
  splashGoing = false;
function splash(show) {
  const el = $('#splash');
  if (!el) return;
  if (show) {
    if (!splashT) splashT = setTimeout(() => el.classList.add('slow'), 9000); // "taking longer than usual"
    return;
  }
  if (splashGoing) return;
  splashGoing = true;
  clearTimeout(splashT);
  setTimeout(
    () => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 450);
    },
    Math.max(0, SPLASH_MIN_MS - performance.now()) // performance.now() = time since the app started opening
  );
}
/* ---------- shop iPad: new-message alert – a big banner, a chime and a pulsing Chat tab until someone looks ---------- */
let pingN = -1,
  ping = null,
  pingAudio = null;
document.addEventListener(
  'pointerdown',
  () => {
    // iPads only play sound after a tap; the first tap of the day unlocks the chime
    try {
      if (!pingAudio) pingAudio = new (window.AudioContext || window.webkitAudioContext)();
      if (pingAudio.state === 'suspended') pingAudio.resume();
    } catch (_) {}
  },
  { capture: true, passive: true }
);
function chime() {
  try {
    if (!pingAudio) return;
    const t0 = pingAudio.currentTime;
    [880, 1318.5].forEach((f, i) => {
      const o = pingAudio.createOscillator(),
        g = pingAudio.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t0 + i * 0.18);
      g.gain.linearRampToValueAtTime(0.25, t0 + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + i * 0.18 + 0.6);
      o.connect(g).connect(pingAudio.destination);
      o.start(t0 + i * 0.18);
      o.stop(t0 + i * 0.18 + 0.65);
    });
  } catch (_) {}
}
function shopPing(n) {
  const looking = tab === 'chat' && !!chat.open;
  if (pingN >= 0 && n > pingN && !looking) {
    const c = (data.channels || [])
      .filter((x) => x.unread && x.last)
      .sort((a, b) => String(b.last.at || '').localeCompare(String(a.last.at || '')))[0];
    ping = {
      id: c ? c.id : '',
      from: c && c.last ? first(c.last.from) : '',
      where: c && c.kind !== 'dm' ? c.name : '',
      text: c && c.last ? c.last.text : '',
      n,
    };
    kioskIdle = Date.now();
    if (asleep) setAsleep(false); // a new message wakes the iPad
    chime();
  }
  if (!n || looking) ping = null;
  if (ping) ping.n = n;
  pingN = n;
  let el = $('#ping');
  if (!el) {
    el = document.createElement('div');
    el.id = 'ping';
    el.setAttribute('role', 'alert');
    document.body.appendChild(el);
  }
  el.hidden = !ping;
  el.innerHTML = ping
    ? `<button class="ping-go" data-pingopen="${esc(ping.id)}"><span class="ping-ic">✉︎</span><span class="ping-txt"><b>New message${ping.from ? ' from ' + esc(ping.from) : ''}${ping.where ? ' in ' + esc(ping.where) : ''}</b>${ping.text ? `<span>${esc(ping.text)}</span>` : ''}${ping.n > 1 ? `<small>${ping.n} unread</small>` : ''}</span><span class="ping-open">Open</span></button><button class="ping-x" data-pingx aria-label="Dismiss">✕</button>`
    : '';
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-pingopen], [data-pingx]');
  if (!b || !data) return;
  e.preventDefault();
  ping = null;
  if (b.dataset.pingx !== undefined) return render();
  sheet = null;
  viewer = null;
  recSel = '';
  tab = 'chat';
  save('pt-tab', tab);
  if (b.dataset.pingopen) openChat(b.dataset.pingopen);
  else render();
});
/* ---------- shop iPad: clock-in screen, whole-team schedule, "who did it" ---------- */
const featOn = (k) => on(k); // for screens where a local "on" (who's on the clock) hides the feature check
const shopToday = () =>
  shiftsOn(T())
    .filter(live)
    .sort((a, b) => a.start.localeCompare(b.start));
const onClockSince = (name) => ((data.onClock || []).find((x) => x.name === name) || {}).in || '';
/** People for the clock-in screen and the "who did it" picker: today's shifts first, then anyone on the clock, then everyone else. */
function shopPeople() {
  const ppl = (data.people || []).slice().sort((a, b) => a.name.localeCompare(b.name)),
    sh = shopToday(),
    today = [];
  sh.forEach((s) => {
    if (today.indexOf(s.name) < 0) today.push(s.name);
  });
  (data.onClock || []).forEach((x) => {
    if (today.indexOf(x.name) < 0) today.push(x.name);
  });
  const known = today.map((n) => ppl.find((p) => p.name === n)).filter(Boolean);
  return { today: known, rest: ppl.filter((p) => today.indexOf(p.name) < 0) };
}
/** Shop iPad home: today's reminders – prep to do and side work left – each line opens its list. */
function shopReminders() {
  const prep = (data.prep || []).filter((x) => !x.doneAt && (!x.date || x.date <= T())),
    side = (data.checklists || []).filter((c) => /side/i.test(c.list)),
    left = side.flatMap((c) => (c.items || []).filter((i) => !i.by).map((i) => ({ list: c.list, task: i.task })));
  if (!prep.length && !left.length) return '';
  const few = (xs, f) => xs.slice(0, 3).map(f).join(' · ') + (xs.length > 3 ? ' · +' + (xs.length - 3) + ' more' : '');
  return `<div class="hs-rem"><div class="hs-rem-h">Today's reminders</div>
    ${prep.length ? `<button class="hs-rem-row" data-golist="${PREP}"><b>✎ Prep · ${prep.length}</b><span>${few(prep, (x) => esc(x.item))}</span><i>›</i></button>` : ''}
    ${left.length ? `<button class="hs-rem-row" data-golist="${esc(left[0].list)}"><b>☾ Side work · ${left.length} left</b><span>${few(left, (x) => esc(x.task))}</span><i>›</i></button>` : ''}</div>`;
}
/** Shop iPad home screen: big clock, one big Clock in / out button, who's on now, and app-style tiles. */
function viewShopHome() {
  const now = new Date(),
    on = data.onClock || [],
    sh = shopToday(),
    chatN = (data.channels || []).reduce((n, c) => n + (Number(c.unread) || 0), 0),
    cl = tabLists(false), // what the Checklists tab shows (Side work is on the Closing tile too)
    clDone = cl.reduce((n, c) => n + c.done, 0),
    clAll = cl.reduce((n, c) => n + c.total, 0),
    prepN = (data.prep || []).filter((x) => !x.doneAt && (!x.date || x.date <= T())).length,
    pinned = (data.announcements || []).find((a) => a.pinned);
  const working = [...new Set(sh.map((s) => s.name))].length;
  const tile = (attrs, ic, label, sub, n, hue, cls) =>
    `<button class="hs-app ${cls || ''}" ${attrs}><span class="hs-ic" style="--hue:${hue}">${ic}${n ? `<span class="hs-n">${n > 99 ? '99+' : n}</span>` : ''}</span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  return `<div class="hs">
    <div class="hs-top"><div class="hs-time">${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '')}<span>${now.getHours() < 12 ? 'AM' : 'PM'}</span></div><div class="hs-date">${now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</div></div>
    <button class="hs-clock" data-kpick><span class="hs-cic">◷</span><span><b>Clock in / out</b><small>Tap, pick your name, type your code</small></span></button>
    <div class="hs-on">${
      on.length
        ? `<span class="sub">On the clock</span>${on
            .map((x) => {
              const p = (data.people || []).find((q) => q.name === x.name) || { name: x.name, id: x.name };
              return `<span class="hs-who">${avatar(p, 30)}<span>${esc(first(x.name))}<small>since ${timeOf(x.in)}</small></span></span>`;
            })
            .join('')}`
        : '<span class="sub">No one is clocked in</span>'
    }</div>
    ${shopReminders()}
    ${pinned ? `<div class="hs-ann"><span class="pill">Pinned</span> <b>${esc(pinned.title)}</b>${pinned.message ? ` <span class="sub">${linkify(esc(pinned.message))}</span>` : ''}</div>` : ''}
    <div class="hs-grid">
      ${barTab() ? tile('data-tab="bar"', '◎', 'Bar Menu', ((x) => (x ? 'Grind ' + esc(x.grind) + ' · ' + timeOf(x.at) : featOn('dialin') ? 'Not dialed in yet' : 'Drink recipes'))(dialToday()), 0, 15) : ''}
      ${tile('data-tab="lists"', '✓', 'Checklists', clAll ? clDone + ' of ' + clAll + ' done' : '', 0, 120)}
      ${sideLists().length ? tile('data-tab="sidework"', '☾︎', 'Closing', ((xs) => xs.reduce((n, c) => n + c.done, 0) + ' of ' + xs.reduce((n, c) => n + c.total, 0) + ' done')(sideLists()), 0, 260) : ''}
      ${tile('data-tab="prep"', '✎', 'Prep to-do', prepN ? prepN + ' to do' : 'All done', prepN, 40)}
      ${tile('data-tab="addprep"', '＋', 'Add prep', 'Send to a shift', 0, 80)}
      ${featOn('inventory') ? tile('data-tab="inventory"', '▤', 'Inventory', 'Count stock', 0, 225) : ''}
      ${shopPrepRec() ? tile(`data-tab="${esc(shopPrepRec())}"`, '❦', 'Prep recipes', ((n) => n + (n === 1 ? ' recipe' : ' recipes'))(RECIPES().filter((r) => r.type === 'Prep').length), 0, 28) : ''}
    </div></div>`;
}
/* ---------- prep done: "how much do we have now?" → straight into the inventory sheet ---------- */
function askCount(id, as) {
  const x = (data.prep || []).find((p) => p.id === id);
  if (!x || !(data.invNames || []).length || x.inv === 'none') return false;
  sheet = { kind: 'prepcount', id, as, pick: x.inv || '', val: '', err: '' };
  render();
  return true;
}
function finishPrep(w, extra) {
  const x = (data.prep || []).find((p) => p.id === w.id),
    it = extra && extra.inv ? (data.invNames || []).find((n) => n.k === extra.inv) : null;
  if (x) {
    x.doneAt = new Date().toISOString();
    x.doneBy = w.as || data.me.name;
    if (extra) x.inv = extra.noinv ? 'none' : extra.inv;
  }
  if (it) {
    it.onHand = Number(extra.count);
    if (inv) {
      const ii = inv.items.find((i) => i.tab + '|' + i.row === extra.inv);
      if (ii) {
        ii.onHand = Number(extra.count);
        ii.counted = T();
      }
    }
  }
  sheet = null;
  render();
  act(
    'donePrep',
    Object.assign({ id: w.id, done: '1' }, w.as ? { as: w.as } : {}, extra || {}, it ? { invItem: it.item } : {})
  ).then((r) => {
    if (r && it) toast(`Saved – ${it.item}: ${extra.count}${it.unit ? ' ' + it.unit : ''}`);
  });
}
function prepCountSheet() {
  const x = (data.prep || []).find((p) => p.id === sheet.id);
  if (!x) return '';
  const names = data.invNames || [],
    it = sheet.pick && sheet.pick !== 'none' ? names.find((n) => n.k === sheet.pick) : null,
    tabs = [...new Set(names.map((n) => n.tab))];
  const picker = `<label class="f">Which inventory item is it?<select name="pick" data-pcpick><option value="">Pick one…</option>${tabs
    .map(
      (t) =>
        `<optgroup label="${esc(t)}">${names
          .filter((n) => n.tab === t)
          .sort((a, b) => String(a.item).localeCompare(String(b.item), undefined, { sensitivity: 'base', numeric: true }))
          .map(
            (n) =>
              `<option value="${esc(n.k)}" ${n.k === sheet.pick ? 'selected' : ''}>${esc(n.item)}${n.unit ? ' (' + esc(n.unit) + ')' : ''}</option>`
          )
          .join('')}</optgroup>`
    )
    .join(
      ''
    )}<option value="none" ${sheet.pick === 'none' ? 'selected' : ''}>It's not in inventory</option></select></label>`;
  return `<div class="sheet" role="dialog" aria-label="How much do we have now?"><div class="sheet-in pc"><div class="pc-ok">✓</div>
    <h1 style="margin:0">${esc(x.item)} done</h1><p class="sub" style="margin:4px 0 14px">${sheet.as ? esc(first(sheet.as)) + ', how' : 'How'} much do we have now?</p>
    <form class="stack" data-form="prepcount" style="padding:0" onsubmit="return false">
      ${it && !sheet.relink ? `<div class="pc-item"><b>${esc(it.item)}</b><span class="sub">${it.unit ? esc(it.unit) + ' · ' : ''}${it.onHand === '' ? 'not counted yet' : 'last count ' + it.onHand}</span><button type="button" class="lnk" data-pcrelink>Not this item?</button></div>` : picker}
      <div class="ic-step pc-step"><button type="button" data-pcstep="-1" aria-label="One less">−</button><input class="cnt" name="n" inputmode="decimal" value="${esc(sheet.val)}" placeholder="–" aria-label="How many now"><button type="button" data-pcstep="1" aria-label="One more">+</button></div>
      ${sheet.err ? `<p class="kerr" role="alert">${esc(sheet.err)}</p>` : ''}
      <div class="btns"><button type="button" class="btn go" data-pcsave>Save</button><button type="button" class="btn" data-pcskip>Skip</button></div>
      <p class="sub" style="margin:0">This updates the inventory count${it ? ' for ' + esc(it.item) : ''}.</p></form></div></div>`;
}
document.addEventListener('change', (e) => {
  if (!e.target.matches || !e.target.matches('[data-pcpick]') || !sheet || sheet.kind !== 'prepcount') return;
  const f = e.target.form;
  sheet.val = f.elements.namedItem('n').value.trim();
  sheet.pick = e.target.value;
  sheet.relink = !sheet.pick; // picked an item: show it like a linked one
  render();
});
/* ---------- openers: "anything the closers didn't finish?" → a message group with last night's closers, leads and managers ---------- */
const CLOSER_TASK_RE = /closers? didn.?t finish|flag (the )?last shift/i;
/** The follow-up info from the server, or – if this device didn't get it – one worked out from the Opening checklist
    (the task is found by its wording; the server still picks last night's closers when it's sent). */
const closerFUInfo = () => {
  if (!data) return null;
  if (data.closerFU) return data.closerFU;
  const c = (data.checklists || []).find((x) => /^ope/i.test(x.list) && (x.items || []).some((i) => CLOSER_TASK_RE.test(i.task)));
  if (!c) return null;
  return { list: c.list, task: c.items.find((i) => CLOSER_TASK_RE.test(i.task)).task, date: '', closers: [], left: [], due: '', guessed: true };
};
const isCloserTask = (list, task) => {
  const f = closerFUInfo();
  return !!(f && f.list === list && f.task === task);
};
const closerFuDone = () => {
  const f = closerFUInfo();
  if (!f) return true;
  const k = 'c|' + f.list + '|' + f.task;
  if (busy[k] !== undefined) return busy[k];
  const c = (data.checklists || []).find((x) => x.list === f.list),
    it = c && (c.items || []).find((i) => i.task === f.task);
  return !it || !!it.by;
};
let cfSnooze = 0;
let cfBusy = false,
  cfT = 0;
/** Send the waiting closing note. No answer: try again (the server posts each note once, however often it's sent). */
async function cfSend() {
  const x = CFOUT;
  if (!x || cfBusy || !TOKEN || !data || !data.me) return;
  if (x.uid !== data.me.id || Date.now() - x.at > 12 * 36e5) {
    CFOUT = null;
    save('pt-cfout', null);
    return;
  }
  cfBusy = true;
  clearTimeout(cfT);
  try {
    const got = await post({
      fn: 'api',
      token: TOKEN,
      p: Object.assign({ action: 'closerFollowup', ticks: 1, cid: x.cid, text: x.text, nothing: x.nothing ? '1' : '', have: haveNow() }, shop() ? { as: x.who } : {}),
    });
    if (CFOUT !== x) return;
    CFOUT = null;
    save('pt-cfout', null);
    wrote(got); // a fast-loading copy older than this save is ignored
    if (data && !pending) {
      data = mergeGot(data, got);
      save('pt-cache', JSON.stringify(data));
      if (!typing() && !sheet && !viewer) render();
    } else gotTicks(got.ticks);
    if (!x.nothing) toast('Sent to ' + x.to);
  } catch (e) {
    const m = String(e.message || e);
    if (CFOUT !== x) return;
    if (/^signin/.test(m)) return signOut(m.replace(/^signin:\s*/, ''));
    if (/^(That task changed|Pick who|Say what|That part of the app|The shop iPad)/.test(m)) {
      // the server said no: put the note back in front of them, nothing lost
      CFOUT = null;
      save('pt-cfout', null);
      sheet = { kind: 'closerfu', auto: false, text: x.text, who: x.who, err: m, busy: false };
      refresh(undefined, { fresh: true });
      return render();
    }
    x.tries++;
    save('pt-cfout', JSON.stringify(x));
    if (x.tries === 1) toast(x.nothing ? 'Not saved yet – trying again' : 'Your note hasn’t sent yet – trying again');
    cfT = setTimeout(cfSend, Math.min(60000, 4000 * Math.pow(2, x.tries - 1)));
  } finally {
    cfBusy = false;
  }
}
/** Shop iPad: an hour after the opening shift starts, ask until someone answers (or snoozes it for 15 minutes). */
const closerFuDue = () =>
  shop() && on('lists') && data && data.closerFU && data.closerFU.due && Date.now() >= Date.parse(data.closerFU.due) && Date.now() >= cfSnooze && !closerFuDone();
function openCloserFu(auto) {
  sheet = { kind: 'closerfu', auto: !!auto, text: '', who: shop() ? whoNow() : '', err: '', busy: false };
  render();
}
function closerFuSheet() {
  const f = closerFUInfo() || { closers: [], left: [] },
    S = sheet,
    who = f.closers.length ? f.closers.map(first).join(', ') : '';
  const people = shop() ? shopPeople() : null;
  const pickWho = shop()
    ? `<label class="f">Who's answering?<select name="who"><option value="">Pick your name…</option>${people.today
        .concat(people.rest)
        .map((p) => `<option ${p.name === S.who ? 'selected' : ''}>${esc(p.name)}</option>`)
        .join('')}</select></label>`
    : '';
  return `<div class="sheet" role="dialog" aria-label="Anything the closers didn't finish?"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h1 style="margin:0">Anything the closers didn't finish?</h1><button class="btn sm" data-closesheet>${S.auto ? 'Later' : 'Close'}</button></div>
    <p class="sub" style="margin:4px 0 10px">${f.date ? esc(dayName(f.date)) + ' close' + (who ? ' · ' + esc(who) : '') : 'Last close'}. What you write goes to a message group with ${who ? 'them' : 'the closers'}, the leads and the managers.</p>
    <form class="stack" data-form="closerfu" style="padding:0" onsubmit="return false">
      ${pickWho}
      ${f.left && f.left.length ? `<div><div class="sub" style="margin-bottom:6px">Left unticked on the closing checklist – tap to add:</div><div class="cfchips">${f.left.map((t) => `<button type="button" class="pill" data-cfadd="${esc(t)}">＋ ${esc(t)}</button>`).join('')}</div></div>` : ''}
      <label class="f">What wasn't done<textarea name="text" rows="4" maxlength="1500" placeholder="e.g. Syrups left out, group 2 not cleaned, trash still full">${esc(S.text)}</textarea></label>
      ${S.err ? `<p class="kerr" role="alert">${esc(S.err)}</p>` : ''}
      <div class="btns"><button type="button" class="btn go" data-cfsend ${S.busy ? 'disabled' : ''}>${S.busy ? 'Sending…' : 'Send to closers'}</button><button type="button" class="btn" data-cfnone ${S.busy ? 'disabled' : ''}>Nothing to flag</button></div></form></div></div>`;
}
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest && e.target.closest('[data-closerfu], [data-cfadd], [data-cfsend], [data-cfnone], [data-closesheet]');
    if (!b || !data) return;
    const d = b.dataset;
    if (d.closerfu !== undefined) {
      e.stopImmediatePropagation();
      return openCloserFu(false);
    }
    if (!sheet || sheet.kind !== 'closerfu') return;
    if (d.closesheet !== undefined) {
      if (sheet.auto) cfSnooze = Date.now() + 15 * 60000; // "Later": ask again in 15 minutes
      return; // the normal handler closes it
    }
    e.stopImmediatePropagation();
    const f = $('form[data-form=closerfu]'),
      ta = f && f.elements.namedItem('text'),
      wsel = f && f.elements.namedItem('who');
    if (ta) sheet.text = ta.value;
    if (wsel) sheet.who = wsel.value;
    if (d.cfadd) {
      if (ta) {
        ta.value = (ta.value.trim() ? ta.value.replace(/\s+$/, '') + '\n' : '') + '• ' + d.cfadd;
        sheet.text = ta.value;
        b.remove();
      }
      return;
    }
    const nothing = d.cfnone !== undefined,
      text = String(sheet.text || '').trim();
    if (shop() && !sheet.who) {
      sheet.err = 'Pick your name first';
      return render();
    }
    if (!nothing && !text) {
      sheet.err = "Say what wasn't finished, or tap Nothing to flag";
      return render();
    }
    const fu = closerFUInfo() || { list: '', task: '', closers: [] },
      who = sheet.who;
    if (shop()) setWho(who);
    // shown as done straight away; the note is kept on the device and sent in the background until the server has it
    CFOUT = {
      cid: 'cf' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      list: fu.list,
      task: fu.task,
      text: nothing ? '' : text,
      nothing,
      who: shop() ? who : data.me.name,
      uid: data.me.id,
      to: (fu.closers.length ? fu.closers.map(first).join(', ') + ', ' : '') + 'leads and managers',
      at: Date.now(),
      tries: 0,
    };
    save('pt-cfout', JSON.stringify(CFOUT));
    applyTicks(data);
    sheet = null;
    render();
    toast(nothing ? 'Ticked off · nothing to flag' : 'Sending to ' + CFOUT.to);
    cfSend();
  },
  true
);
setInterval(() => {
  if (!sheet && !document.hidden && closerFuDue()) openCloserFu(true);
}, 30000);
/** Shop iPad: pick your name, then the keypad. */
function kpickSheet() {
  const { today, rest } = shopPeople(),
    sh = shopToday();
  const b = (p) => {
    const since = onClockSince(p.name),
      mine = sh.filter((s) => s.name === p.name);
    const sub = since
      ? `<span class="pill ok">In since ${timeOf(since)}</span>`
      : mine.length
        ? `<span class="sub">${mine.map((s) => t12(s.start) + '–' + t12(s.end)).join(', ')}</span>`
        : '';
    return `<button class="kbtn ${since ? 'in' : ''}" data-kiosk="${esc(p.id)}">${avatar(p, 48)}<b>${esc(p.name)}</b>${sub}</button>`;
  };
  return `<div class="sheet" role="dialog" aria-label="Clock in or out"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">Who are you?</h1><button class="btn sm" data-closesheet>Cancel</button></div>
    ${today.length ? `<h2>Working today</h2><div class="kgrid">${today.map(b).join('')}</div>` : ''}
    ${rest.length ? `<details class="kmore" ${today.length ? '' : 'open'}><summary>Someone else</summary><div class="kgrid">${rest.map(b).join('')}</div></details>` : ''}</div></div>`;
}
/* ---------- shop iPad: back to the home screen after a minute, asleep after five ---------- */
const KIOSK_HOME_MS = 60000,
  KIOSK_SLEEP_MS = 5 * 60000,
  KIOSK_RECIPE_MS = 20 * 60000; // an open recipe stays up longer: someone is making it with their hands full
let kioskIdle = Date.now(),
  asleep = false;
function kioskHome() {
  NAV.length = 0; // back to the home screen: nothing to go back to
  navCur = null;
  clearWho();
  recSel = '';
  recEdit = '';
  sheet = null;
  viewer = null;
  runner = null;
  moreView = '';
  stopChat();
  tab = 'today';
  save('pt-tab', tab);
  window.scrollTo(0, 0);
  render();
}
function sleepEl() {
  let el = $('#sleep');
  if (!el) {
    el = document.createElement('div');
    el.id = 'sleep';
    el.hidden = true;
    el.setAttribute('aria-label', 'Tap to wake');
    el.innerHTML =
      `<div class="sl-in"><img src="${esc(brand().logo)}" alt=""><div class="sl-name">${esc(brand().name)}</div><div class="sl-tap">Tap to start</div></div>`;
    document.body.appendChild(el);
  }
  return el;
}
function setAsleep(on) {
  asleep = on;
  const el = sleepEl();
  el.hidden = !on;
  if (on) sleepDrift();
}
function sleepDrift() {
  // move the logo a little now and then, so the screen doesn't wear in one spot
  const i = $('#sleep .sl-in');
  if (i)
    i.style.transform = `translate(${Math.round((Math.random() - 0.5) * 8)}px, ${Math.round((Math.random() - 0.5) * 8)}px)`; // a few pixels: looks centred, still moves
}
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) =>
  document.addEventListener(
    ev,
    (e) => {
      kioskIdle = Date.now();
      if (asleep) {
        e.preventDefault();
        e.stopPropagation();
        setAsleep(false);
        kioskHome(); // a tap wakes it straight to the home screen (and doesn't press whatever was underneath)
      }
    },
    { capture: true, passive: false }
  )
);
document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest && e.target.closest('#sleep')) {
      e.preventDefault();
      e.stopPropagation();
    }
  },
  true
);
/* The shop iPad never gets closed, so it never "reopens" to pick up a new version. Check for one every 20 minutes and
   reload once it's in place and nobody has touched the iPad for a minute. */
let kioskNewApp = false;
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    kioskNewApp = true;
  });
  setInterval(() => {
    if (shop())
      navigator.serviceWorker
        .getRegistration()
        .then((r) => r && r.update())
        .catch(() => {});
  }, 20 * 60000);
}
setInterval(() => {
  if (!shop() || !TOKEN) return asleep && setAsleep(false);
  const idle = Date.now() - kioskIdle;
  if (kioskNewApp && idle > KIOSK_HOME_MS && !sheet && !INFLIGHT.size) return location.reload();
  if (asleep) return idle % 60000 < 5000 && sleepDrift();
  if (recSel && isRecView() && idle < KIOSK_RECIPE_MS) return;
  if (idle > KIOSK_SLEEP_MS) return setAsleep(true);
  if (idle > KIOSK_HOME_MS && (tab !== 'today' || sheet || viewer || chat.open || moreView)) kioskHome();
}, 5000);
const kioskTypes = (id) => (data.clockTypesBy || {})[id] || [];
function kioskSheet() {
  const p = (data.people || []).find((x) => x.id === sheet.id);
  if (!p) return '';
  const types = kioskTypes(p.id);
  if (!onClockSince(p.name) && types.length > 1 && !sheet.type)
    return `<div class="sheet" role="dialog" aria-label="What are you clocking in for?"><div class="sheet-in kiosk"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">${esc(p.name)}</h1><button class="btn sm" data-closesheet>Cancel</button></div>
    <p class="sub">Clocking <b>in</b> for…</p>${ctPicker(types, (t) => `data-ktype="${esc(t)}"`)}</div></div>`;
  const since = onClockSince(p.name),
    dots = [0, 1, 2, 3].map((i) => `<span class="${i < sheet.code.length ? 'on' : ''}"></span>`).join(''),
    keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
  return `<div class="sheet" role="dialog" aria-label="Clock ${since ? 'out' : 'in'}"><div class="sheet-in kiosk"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">${esc(p.name)}</h1><button class="btn sm" data-closesheet>Cancel</button></div>
    <p class="sub">${since ? 'Clocking <b>out</b> · in since ' + timeOf(since) : 'Clocking <b>in</b>' + (sheet.type ? ' as <b>' + esc(sheet.type) + '</b>' + (types.length > 1 ? ' <button class="linkbtn" data-ktype="">change</button>' : '') : '')} · type your code</p>
    <div class="kdots" aria-live="polite">${dots}</div>${sheet.err ? `<p class="kerr" role="alert">${esc(sheet.err)}</p>` : ''}
    <div class="kpad">${keys.map((k) => (k ? `<button data-kpad="${k === '⌫' ? 'del' : k}" ${sheet.busy ? 'disabled' : ''} aria-label="${k === '⌫' ? 'Delete' : k}">${k}</button>` : '<span></span>')).join('')}</div>
    ${sheet.busy ? `<p class="sub" style="text-align:center">Clocking ${since ? 'out' : 'in'}…</p>` : ''}</div></div>`;
}
function kioskDoneSheet() {
  return `<div class="sheet" role="dialog" aria-label="Done"><div class="sheet-in kiosk kdone"><div class="kok">✓</div><h1>${esc(first(sheet.name))} clocked ${sheet.did}</h1><p class="sub">${timeOf(sheet.at)}</p>${
    sheet.did === 'in' && on('dialin') ? ((x) => `<p class="sub" style="margin-top:14px">${x ? "Today's dial-in: <b>" + dialLine(x) + '</b>' : 'Not dialed in yet today'}</p>`)(dialToday()) : ''
  }</div></div>`;
}
async function kioskGo() {
  const k = sheet;
  k.busy = true;
  k.err = '';
  render();
  let got = null,
    err = '';
  try {
    const pos = await getPos();
    got = await post({
      fn: 'api',
      token: TOKEN,
      p: Object.assign(
        { action: 'kioskClock', who: k.id, code: k.code, have: haveNow() },
        k.type ? { type: k.type } : {},
        pos
      ),
    });
  } catch (e) {
    err = String(e.message || e);
  }
  if (sheet !== k) return;
  if (err) {
    if (/^signin/.test(err)) return signOut(err.replace(/^signin:\s*/, ''));
    k.busy = false;
    k.code = '';
    k.err = err === 'timeout' ? 'That took too long – check the list before trying again' : err;
    render();
    return;
  }
  data = mergeGot(data, got);
  save('pt-cache', JSON.stringify(data));
  const r = got.result || {};
  sheet = { kind: 'kioskdone', name: r.name || '', did: r.did || '', at: r.at || new Date().toISOString() };
  render();
  setTimeout(() => {
    if (sheet && sheet.kind === 'kioskdone') {
      sheet = null;
      render();
    }
  }, r.did === 'in' && on('dialin') ? 6000 : 2500);
}
/* Shop iPad: whoever just ticked something off keeps ticking without being asked again, for a minute after their last tick */
const WHO_MS = 60000;
let shopWho = { name: '', at: 0 },
  whoT = 0;
const whoNow = () => (shopWho.name && Date.now() - shopWho.at < WHO_MS ? shopWho.name : '');
function setWho(name) {
  shopWho = { name, at: Date.now() };
  clearTimeout(whoT);
  whoT = setTimeout(() => {
    if (!whoNow()) render(); // the "ticking off as" bar goes away when the minute is up
  }, WHO_MS + 300);
}
function clearWho() {
  shopWho = { name: '', at: 0 };
  clearTimeout(whoT);
}
/** Record a shop-iPad tick (a checklist task or a prep item) under the person who did it. */
function shopDone(w, who) {
  setWho(who);
  if (w.what === 'prep' && askCount(w.id, who)) return;
  if (w.what === 'prep') {
    const x = (data.prep || []).find((p) => p.id === w.id);
    if (x) {
      x.doneAt = new Date().toISOString();
      x.doneBy = who;
    }
    render();
    act('donePrep', { id: w.id, done: '1', as: who });
  } else {
    busy['c|' + w.list + '|' + w.task] = true;
    render();
    if (navigator.vibrate) navigator.vibrate(10);
    act('check', { list: w.list, task: w.task, done: '1', as: who });
  }
}
const whoBar = () =>
  shop() && whoNow()
    ? `<div class="whobar" role="status">${avatar((data.people || []).find((q) => q.name === whoNow()) || { name: whoNow(), id: whoNow() }, 28)}<span class="whotxt">Ticking off as <b>${esc(first(whoNow()))}</b></span><button class="btn sm" data-whoclear>Not you?</button></div>`
    : '';
function whoSheet() {
  const { today, rest } = shopPeople(),
    what = sheet.what === 'prep' ? ((data.prep || []).find((x) => x.id === sheet.id) || {}).item : sheet.task;
  const b = (p) =>
    `<button class="kbtn sm" data-whopick="${esc(p.name)}">${avatar(p, 40)}<b>${esc(p.name)}</b></button>`;
  return `<div class="sheet" role="dialog" aria-label="Who did it?"><div class="sheet-in"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">Who did it?</h1><button class="btn sm" data-closesheet>Cancel</button></div>
    <p class="sub">${esc(what || '')}</p>
    ${today.length ? `<div class="kgrid sm">${today.map(b).join('')}</div>` : ''}
    ${rest.length ? `<details class="kmore" ${today.length ? '' : 'open'}><summary>Someone else</summary><div class="kgrid sm">${rest.map(b).join('')}</div></details>` : ''}</div></div>`;
}
/** Whole-team schedule, published shifts only, a week at a time. */
let shopWeek = '';
function viewShopSchedule() {
  const mon = shopWeek || monday(T()),
    days = [0, 1, 2, 3, 4, 5, 6].map((n) => plus(mon, n));
  const day = (d) => {
    const xs = shiftsOn(d)
      .filter(live)
      .sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name));
    return `<h2 ${d === T() ? 'class="today"' : ''}>${dayName(d)}${d === T() ? ' · Today' : ''}</h2><div class="card">${
      xs.length
        ? xs
            .map(
              (s) =>
                `<div class="row"><div class="txt"><b>${esc(s.name)}</b>${levelPill(s.name)}${s.position ? `<div class="sub">${esc(s.position)}</div>` : ''}</div><span class="sub">${t12(s.start)}–${t12(s.end)}</span></div>`
            )
            .join('')
        : '<div class="empty">No one scheduled</div>'
    }</div>`;
  };
  const vis = days.filter((d) => d >= (data.from || ''));
  return `<h1>Schedule</h1><div class="weeknav"><button class="btn sm" data-shopweek="-7" aria-label="Previous week">‹</button><b>${shortDay(mon)} – ${shortDay(plus(mon, 6))}</b><button class="btn sm" data-shopweek="7" aria-label="Next week">›</button>${mon !== monday(T()) ? '<button class="btn sm" data-shopweek="0">This week</button>' : ''}</div>
    ${BB() && wide() ? bbWeek(vis) : vis.map(day).join('')}`;
}
// Phone: Schedule · Chat · [Today] · Lists · More (Today raised in the middle; Tests lives under More).
// Desktop sidebar: Today first, Tests shown (see .home / .deskonly in app.css).
// The shop iPad: clock-in screen first, then one tab per resource group (Links › Group column), no Tests, a short More.
const RES_ICONS = ['☾︎', '❦', '☑', '❏', '◇', '✧'];
/** A resource tab's icon follows its name (so renaming or merging groups keeps sensible icons). */
const resIcon = (g, i) =>
  /recipe|drink|menu|season/i.test(g)
    ? '❦'
    : /manual|handbook|training|policy/i.test(g)
      ? '❏'
      : /clos|clean|side|check/i.test(g)
        ? '☾︎'
        : RES_ICONS[i % RES_ICONS.length];
const barTab = () => RECIPES().some((r) => r.type === 'Drink') || on('dialin');
const resGroups = () =>
  (data.links || []).reduce((a, l) => (l.group && a.indexOf(l.group) < 0 ? a.concat(l.group) : a), []);
/* Shop iPad menu: every screen one tap away. Home's tiles are the shift work (Bar Menu, lists, prep, inventory). */
const shopTabs = () =>
  [['today', 'Home', '◷'], ...(barTab() ? [['bar', 'Bar Menu', '◎']] : []), ['lists', 'Checklists', '✓']]
    .concat(sideLists().length ? [['sidework', SIDE_TAB, '☾︎']] : [])
    .concat([
      ['prep', 'Prep', '✎'],
      ['inventory', 'Inventory', '▤'],
      ['chat', 'Chat', '✉︎'],
      ['schedule', 'Schedule', '▦'],
    ])
    .concat(resGroups().filter((g) => !/recipe/i.test(g) && g !== SIDE_TAB).map((g, i) => ['res:' + g, g, resIcon(g, i)]))
    .concat([['more', 'More', '☰']]);
/* Screens opened from Home or Prep rather than the menu (the menu lights up the item they belong to). */
const SHOP_REACH = /^(addprep|recipes|more|res:.*)$/;
const shopUnder = (t) =>
  t === 'more' && moreView === 'dialin'
    ? 'bar'
    : /^(addprep|recipes)$/.test(t) || (/^res:/.test(t) && /recipe/i.test(t))
      ? 'prep'
      : t;
/** Shop iPad: where the prep recipes live (the recipe book, or a resource group of recipe docs). */
const shopPrepRec = () => {
  const g = resGroups().find((x) => /recipe/i.test(x));
  return g ? 'res:' + g : RECIPES().some((r) => r.type !== 'Drink') ? 'recipes' : '';
};
/** Shop iPad: the Prep tab – what to make, add prep, prep recipes and the inventory count in one place. */
function viewShopPrep() {
  listTab = PREP;
  return whoBar() + viewPrep([]);
}
let navHide = load('pt-navhide') === '1';
const INV_TAB = ['inventory', 'Inventory', '▤'];
/* The bottom bar is the same for everyone, with Today in the middle. On wide screens, Leads and Managers also get an
   Inventory tab in the side menu (just before Manager/Lead and More). */
const mainTabs = () => {
  const t = mainTabs0();
  if (shop() || !lead() || !on('inventory') || t.some((x) => x[0] === 'inventory')) return t;
  const at = t.findIndex((x) => x[0] === 'mgr' || x[0] === 'more');
  t.splice(at < 0 ? t.length : at, 0, INV_TAB.concat(['deskonly']));
  return t;
};
const mainTabs0 = () => {
  const st = stage(),
    trainOn = ['training', 'tests', 'manual', 'library', 'hr', 'foodhandler', 'progress'].some(on),
    feat = { schedule: 'schedule', chat: 'chat', lists: 'lists', recipes: 'recipes', inventory: 'inventory' },
    keep = (t) => (t[0] === 'tests' ? trainOn : !feat[t[0]] || on(feat[t[0]]));
  // Phone bar: Schedule · Chat · Lists | Today | Recipes · Training · More – Today sits in the middle.
  if (!mgr()) {
    // Staff and Leads: Schedule · Chat · Today · Lists (· Lead) · More. Recipes and Training live in More on the phone
    // and stay in the desktop sidebar.
    const vis = [['schedule', 'Schedule', '▦'], ['chat', 'Chat', '✉︎'], ['lists', 'Lists', '✓']].filter(keep);
    if (leadOnly() && qbLead()) vis.push(EXP_TAB);
    if (leadOnly()) vis.push(['mgr', 'Lead', '◆']);
    vis.push(['more', 'More', '☰']);
    vis.splice(Math.floor(vis.length / 2), 0, ['today', 'Today', '☀︎', 'home']);
    const desk = [['recipes', 'Recipes', '❦'], ['tests', 'Training', '✎']].filter(keep).map((t) => t.concat(['deskonly']));
    vis.splice(vis.length - 1 - (leadOnly() ? 1 : 0), 0, ...desk);
    return vis;
  }
  const bar = [['schedule', 'Schedule', '▦'], ['chat', 'Chat', '✉︎'], ['lists', 'Lists', '✓'], ['recipes', 'Recipes', '❦'], ['tests', 'Training', '✎']]
    .filter(keep)
    .concat([['more', 'More', '☰']]);
  bar.splice(Math.floor(bar.length / 2), 0, ['today', 'Today', '☀︎', 'home']);
  if (mgrTab() && finCan()) {
    // managers with the numbers on: Schedule · Chat · Numbers | Today | Expense · Manager · More on the phone.
    // Lists, Recipes and Training move off the phone bar (they stay in More and in the desktop sidebar).
    const desk = [['lists', 'Lists', '✓'], ['recipes', 'Recipes', '❦'], ['tests', 'Training', '✎']].filter(keep).map((t) => t.concat(['deskonly']));
    const phone = [['schedule', 'Schedule', '▦'], ['chat', 'Chat', '✉︎']].filter(keep).concat([NUM_TAB, ['today', 'Today', '☀︎', 'home']]);
    if (qbCan()) phone.push(EXP_TAB);
    return phone.concat(desk, [['mgr', 'Manager', '◆'], ['more', 'More', '☰']]);
  }
  if (mgrTab()) {
    // managers: Manager takes Training's place on the phone bar (Training stays in More, and in the desktop sidebar)
    const ti = bar.findIndex((t) => t[0] === 'tests');
    if (ti >= 0) bar[ti] = bar[ti].slice(0, 3).concat(['deskonly']);
    bar.splice(bar.length - 1, 0, ['mgr', 'Manager', '◆']);
  }
  return bar;
};
/* Tabs that open a Manager page: [key, label, icon, class, the Manager page] */
const NUM_TAB = ['numbers', 'Numbers', '$', '', 'numbers'],
  EXP_TAB = ['expense', 'Expense', '＋', '', 'books'],
  NUM_VIEWS = ['numbers', 'fin', 'reports', 'cogs'];
/** Which bottom-bar button is lit: Numbers and Expense take over from Manager/Lead while one of their pages is open. */
const tabLit = (k, sub) => {
  if (sub) return tab === 'mgr' && (moreView === sub || (k === 'numbers' && NUM_VIEWS.indexOf(moreView) >= 0));
  if (k === 'mgr' && tab === 'mgr') return !mainTabs().some((t) => t[4] && tabLit(t[0], t[4]));
  return tab === k;
};
/* ===== The new look (Dec 2026) – off unless this phone turns it on (Settings › New look, or open the app with ?look=new).
   Everything it changes sits behind NL(): the 5-button phone bar, Find, the shift timeline on Today and the list screen.
   Colors, type and spacing are the :root[data-look='new'] section at the end of app.css. The shop iPad gets its own version, Bar Board, further down. ===== */
function NL() {
  return (lookAll() || load('pt-look') === 'new') && !shop();
}
try {
  const q = new URLSearchParams(location.search).get('look');
  if (q === 'new' || q === 'old') save('pt-look', q);
} catch (_) {}
function lookSync() {
  const el = document.documentElement,
    v = NX() ? 'new' : '',
    bd = BB() ? '1' : '';
  if ((el.dataset.look || '') === v && (el.dataset.board || '') === bd) return;
  if (v) el.dataset.look = v;
  else delete el.dataset.look;
  if (bd) el.dataset.board = bd;
  else delete el.dataset.board;
  setTheme(theme());
}
function setLook(v) {
  save('pt-look', v); // 'old' is kept too, so the choice stays on this phone's Settings
  lastMainHtml = '';
  lookSync();
  window.scrollTo(0, 0);
  render();
}
const NL_IC = {
  today: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  whole: '<path d="M4 9l1.500-5h13L20 9M5 9v11h14V9M4 9h16M10 20v-6h4v6"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="1"/><path d="M4 10h16M9 3v4M15 3v4M8 14h2M14 14h2"/>',
  proj: '<path d="M9 5H5v16h14V5h-4M9 3h6v4H9zM8.500 14l2.500 2.500 4.500-5"/>',
  schedule: '<rect x="4" y="5" width="16" height="15" rx="1"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  lists: '<path d="m4 6 1.5 1.5L8 5M4 13l1.5 1.5L8 12M12 6.5h8M12 13.5h8M12 19.5h8M4.5 19.5h3"/>',
  chat: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>',
  more: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/>',
  mgr: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.200.9 3.500 2.800 3.500 5.500"/>',
  recipes: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 9h1.500a2.500 2.500 0 0 1 0 6H17M8 2.500V5M12.500 2.500V5"/>',
  tests: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12"/>',
  inventory: '<path d="m3.500 7.500 8.500-4.500 8.500 4.500v9L12 21l-8.500-4.500zM3.500 7.500 12 12l8.500-4.500M12 12v9"/>',
  numbers: '<path d="M4 4v16h16M8 16v-4M12.500 16V8M17 16v-6"/>',
  expense: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
  news: '<path d="M4 10v4h3l8 4V6l-8 4zM18.500 9.500a4 4 0 0 1 0 5"/>',
  time: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 1.500M9.500 2h5"/>',
  requests: '<path d="M4 8h14l-3.500-3.500M20 16H6l3.500 3.500"/>',
  avail: '<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',
  dialin: '<circle cx="12" cy="13" r="8"/><path d="m12 13 3.500-3.500M12 5V2M9.500 2h5"/>',
  tools: '<path d="M4 20 13 11M12 5a4.500 4.500 0 0 1 6-1.500L15.500 6 18 8.500 20.500 6A4.500 4.500 0 0 1 13 11"/>',
  handoffs: '<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>',
  drawer: '<path d="M3 7h18v11H3zM3 11h18M10 14.500h4"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  go: '<path d="m9 5 7 7-7 7"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7"/>',
  bar: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 9h1.500a2.500 2.500 0 0 1 0 6H17M8 2.500V5M12.500 2.500V5"/>',
  sidework: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>',
  prep: '<path d="M8 3h8v4H8zM7 7h10v14H7zM7 11h10"/>',
  flight: '<circle cx="5" cy="19" r="2.200"/><path d="M7.200 19H15a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8h7.800"/><circle cx="19" cy="3.800" r="2"/>',
  grid: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  car: '<path d="M4 17v-5l2-6h12l2 6v5zM4 12h16M6 17v2.500M18 17v2.500M7.500 14.500h.01M16.500 14.500h.01"/>',
  pay: '<path d="M3 7h18v11H3z"/><circle cx="12" cy="12.500" r="2.500"/><path d="M6.500 12.500h.01M17.500 12.500h.01"/>',
  cogs: '<path d="M4 4h7l9 9-7 7-9-9z"/><path d="M8 8h.01"/>',
  master: '<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="16" cy="12" r="2"/>',
  res: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
};
const nlSvg = (k, z) =>
  `<svg viewBox="0 0 24 24" width="${z || 24}" height="${z || 24}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NL_IC[k]}</svg>`;
const nlIc = (k, ic) => (NX() && NL_IC[k] ? nlSvg(k, 20) : ic);
const nlGl = (k, ch) => (NX() ? nlSvg(k, 22) : ch); // a line icon in the new look, the old symbol otherwise
/** The phone bar: five buttons for everyone. Managers get Manage where Staff and Leads get Lists; the rest is under Find. */
function nlTabs() {
  if (roX()) return roX().tabs();
  return [
    ['today', 'Today'],
    on('schedule') && ['schedule', 'Schedule'],
    mgr() ? ['mgr', 'Manage'] : on('lists') && ['lists', 'Lists'],
    on('chat') && ['chat', 'Chat'],
    ['more', 'Find'],
  ].filter(Boolean);
}
function nlBar(badge) {
  const T5 = nlTabs(),
    own = T5.map((t) => t[0]),
    cur = tab === 'more' && /^(hub|flight)/.test(moreView) ? 'today' : own.indexOf(tab) >= 0 ? tab : own.indexOf('more') < 0 ? (tab === 'chat' ? '' : 'mgr') : 'more', // a page without a button of its own lives under Find
    n = Object.assign({}, badge);
  if (!mgr()) n.more = (n.more || 0) + (n.mgr || 0);
  if (mgr()) n.more = (n.more || 0) + (n.lists || 0);
  n.more += n.tests || 0;
  return T5.map(
    ([k, name]) =>
      `<button data-tab="${k}" ${cur === k ? 'aria-current="page"' : ''}><span class="ic" aria-hidden="true">${nlSvg(k)}</span>${name}${n[k] ? `<span class="n">${n[k]}</span>` : ''}</button>`
  ).join('');
}
/** On one of the five buttons' own screens there's nothing to go back to, so the top bar's Back steps aside. */
const nlRoot = () =>
  (NL() && wide() && !SRCH.open && !CK.open && !HO.open && !(moreView && /^(whole|proj)$/.test(tab)) && !recSel && !recEdit && !(tab === 'chat' && chat.open) && !((tab === 'mgr') && moreView) && !(tab === 'more' && /^(push|reminders|widget|hub.*|flight)$/.test(moreView)) && !(tab === 'lists' && CLE.on)) ||
  NL() && !wide() && !SRCH.open && !CK.open && !HO.open && !(moreView && /^(whole|proj)$/.test(tab)) && !(tab === 'chat' && chat.open) && !((tab === 'mgr' || tab === 'more') && moreView) && !(tab === 'lists' && CLE.on) && !(tab === 'lists' && NAV.length && /^(hub|flight)/.test(NAV[NAV.length - 1].moreView)) && nlTabs().some((t) => t[0] === tab);
const nlRow = (attrs, ic, label, extra) =>
  `<button class="nl-row" ${attrs}>${ic ? nlSvg(ic, 22) : ''}<span class="nl-t">${label}</span>${extra ? `<span class="pill warn">${extra}</span>` : ''}</button>`;
/** Find: search on top, then every page that doesn't have its own button, grouped by what you're doing. */
function nlFind() {
  const more = (k, label, extra) => nlRow(`data-more="${k}"`, NL_IC[k] ? k : 'go', label, extra),
    toTab = (k, label, extra) => nlRow(`data-tab="${k}"`, k, label, extra),
    group = (t, xs) => ((xs = xs.filter(Boolean)), xs.length ? `<section class="nl-g"><h2>${t}</h2>${xs.join('')}</section>` : ''),
    pend = (data.requests || []).filter(canDecide).length,
    news = (data.announcements || []).filter((a) => !a.read).length,
    ho = (data.handoffs || []).filter((h) => !h.read).length,
    L = leadOnly(),
    train = trainAny(),
    tr = data.trBadge ? (data.trBadge.manual || 0) + (data.trBadge.recipes || 0) + (data.trBadge.sign || 0) + pgDue(data.trBadge) : 0;
  return `<div class="nl-panel"><h1>Find</h1><button class="nl-search" data-gsopen>${nlSvg('more', 22)}${ro() ? 'Search lists, people, pages' : 'Search recipes, lists, people'}</button></div>
    <div class="nl-find">${underL2() && train ? group('Your training', nlTrainRows()) : ''}
    ${roX() ? group('Roastery', roX().pages().filter((p) => p[0] !== 'ro-tools').map((p) => nlRow(`data-more="${p[0]}"`, p[2], p[1])).concat(lead() && on('chat') && toTab('chat', 'Chat'))) : flightOn() ? nlRow('data-more="flight"', 'flight', flightName()) : ''}
    ${group(roX() ? 'Coffee and checklists' : 'On the bar', [
      Number(data.version) >= 5.04 && on('recipes') && more('recipes', 'Recipes'),
      on('lists') && toTab('lists', 'Checklists', prepMine().length || ''),
      lead() && on('inventory') && toTab('inventory', 'Inventory'),
      dialPage() && more('dialin', 'Dial-in log'),
      on('tools') && more('tools', 'Tools and calculators'),
      on('drawer') && more('drawer', 'Drawer count'),
    ])}
    ${group('Schedule and time', [
      on('schedule') && nlRow('data-schedgo="mine"', 'schedule', 'My shifts'),
      on('schedule') && nlRow('data-schedgo="cal"', 'schedule', 'My shifts on a calendar'),
      on('schedule') && can('schedView') && nlRow('data-schedgo="build"', 'schedule', can('schedEdit') ? 'Build and publish the schedule' : 'Everyone’s schedule', can('schedEdit') && data.unpublished ? data.unpublished + ' to publish' : ''),
      on('requests') && more('requests', 'Time off, swaps and covers', pend || ''),
      on('availability') && more('avail', 'When you can’t work'),
      on('timeclock') && more('time', mgrCan('time') ? 'Time sheets' : 'Your hours and pay'),
    ])}
    ${group('Manage', !mgr() ? [] : [
      finCan() && nlRow('data-more="fin"', 'numbers', 'Financial'),
      nlRow('data-more="team"', 'mgr', 'Team and sign-in codes'),
      !roX() && mlOn() && more('miles', 'Mileage'),
    ])}
    ${group('Lead tools', !L ? [] : [
      !roX() && mlOn() && more('miles', 'Mileage'),
      qbUse() && nlRow('data-more="books"', 'expense', 'Log an expense'),
      can('train') && on('progress') && nlRow('data-tab="tests" data-trsub="dash"', 'tests', 'Training progress'),
      payCan() && nlRow('data-more="pay"', 'numbers', 'Payroll'),
      mgrCan('team') && nlRow('data-more="team"', 'mgr', 'Team and sign-in codes'),
      repOn() && nlRow('data-more="reports"', 'numbers', 'Reports'),
      cogsCan() && nlRow('data-more="cogs"', 'numbers', 'COGS'),
    ])}
    ${group(roX() ? 'News and settings' : 'The shop', [
      on('news') && more('news', 'Announcements', news ? news + ' new' : ''),
      hoCan() && more('handoffs', 'Shift handoffs', ho || ''),
      train && toTab('tests', 'Training and manual', tr || ''),
      evCan() && nlRow('data-more="evals"', 'lists', lead() ? 'Evaluations' : 'My evaluations', evN() || ''),
      lvCan() && nlRow('data-more="path"', 'flight', mgr() ? 'Levels' : 'My path'),
      more('settings', 'Settings'),
    ])}
    </div>${poweredLine()}`;
}
/* Leads and Managers: two shortcuts on Today, each opening a short menu of big buttons. Everything in them is in Find too. */
function nlHubs() {
  const news = (data.announcements || []).filter((a) => !a.read).length,
    b = data.trBadge || {};
  return {
    hubbar: ['On the bar', 'bar', [
      Number(data.version) >= 5.04 && on('recipes') && ['data-more="recipes"', 'recipes', 'Recipes'],
      on('lists') && ['data-tab="lists"', 'lists', 'Checklists', prepMine().length],
      on('inventory') && ['data-tab="inventory"', 'inventory', 'Inventory'],
      dialPage() && ['data-more="dialin"', 'dialin', 'Dial-in log'],
    ].filter(Boolean)],
    hubteam: ['Team', 'mgr', [
      ...(mgr()
        ? [
            on('requests') && ['data-more="requests"', 'requests', 'Requests', (data.requests || []).filter(canDecide).length],
            on('timeclock') && ['data-more="time"', 'time', 'Time sheets'],
            finCan() && ['data-more="fin"', 'numbers', 'Financial'],
            ['data-more="team"', 'mgr', 'Team and <span style="white-space:nowrap">sign-in</span> codes'],
          ]
        : []),
      mlOn() && ['data-more="miles"', 'car', 'Mileage'],
      on('tools') && ['data-more="tools"', 'tools', 'Tools'],
      on('news') && ['data-more="news"', 'news', 'Announcements', news],
      trainAny() && ['data-tab="tests"', 'tests', 'Training', (b.manual || 0) + (b.recipes || 0) + (b.sign || 0)],
    ].filter(Boolean)],
  };
}
const trainAny = () => ['training', 'tests', 'manual', 'library', 'hr', 'foodhandler', 'progress'].some(on);
const nlTile = (attrs, ic, label, n, sub) =>
  `<button class="nl-tile" ${attrs}><span class="nl-ti">${nlSvg(ic, 28)}${n ? `<span class="nl-tn">${n}</span>` : ''}</span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
function nlQuick() {
  if (!mgr()) return ''; // everyone else has the Flightpath tile
  const H = nlHubs(),
    t = Object.keys(H)
      .filter((k) => H[k][2].length)
      .map((k) => nlTile(`data-more="${k}"`, H[k][1], H[k][0], H[k][2].reduce((n, x) => n + (x[3] || 0), 0), k === 'hubteam' && mgr() ? 'Requests, time sheets, codes and more' : H[k][2].map((x, i) => (i ? x[2].toLowerCase() : x[2])).join(', ')));
  return t.length ? `<div class="nl-tiles">${t.join('')}</div>` : '';
}
const nlHubView = (k) => {
  const h = nlHubs()[k];
  return `<h1>${h[0]}</h1><div class="nl-tiles">${h[2].map((x) => nlTile(x[0], x[1], x[2], x[3])).join('')}</div>`;
};
/** Everyone but Managers: one tile on Today that opens the everyday pages. The name is Peregrine's; other shops get a plain one. */
const flightOn = () => !!data && !!data.me && !mgr() && !shop();
const flightName = () => (/peregrine/i.test(brand().company) ? 'Today’s Flightpath' : 'Today’s essentials');
function flightCard() {
  if (!flightOn()) return '';
  const x = on('dialin') ? dialToday() : null,
    names = [on('recipes') && 'recipes', on('dialin') && 'dial-in' + (x ? ' (grind ' + esc(x.grind) + ')' : ''), trainAny() && 'training', on('lists') && 'checklists'].filter(Boolean).join(', ');
  return `<div class="card fpcard">${rowBtn('data-more="flight"', `<span class="fpic" aria-hidden="true">${nlSvg('flight', 30)}</span><div class="txt"><b>${flightName()}</b><div class="sub">${names.charAt(0).toUpperCase() + names.slice(1)} and more</div></div><span>›</span>`)}${trainRow()}</div>`;
}
function viewFlight() {
  const x = on('dialin') ? dialToday() : null,
    L = data.levels && data.levels[data.me.name],
    b = data.trBadge || {},
    news = (data.announcements || []).filter((a) => !a.read).length,
    cl = (data.checklists || []).filter((c) => c.total && c.done < c.total),
    xs = [
      Number(data.version) >= 5.04 && on('recipes') && ['data-more="recipes"', 'recipes', 'Recipes', 0, 'Drinks and prep'],
      on('dialin') && ['data-more="dialin"', 'dialin', 'Dial-in', 0, x ? `Grind ${esc(x.grind)} at ${timeOf(x.at)}` : 'Not dialed in yet'],
      trainAny() && ['data-tab="tests"', 'tests', 'Training', (b.manual || 0) + (b.recipes || 0) + (b.sign || 0) + pgDue(b), underL2() ? (L && L.code === 'L1' ? 'Next up: Level II' : 'Next up: Level I') : 'Guides, tests, manual'],
      on('lists') && ['data-tab="lists"', 'lists', 'Checklists', 0, cl.length ? `${esc(cl[0].list)}, ${cl[0].done} of ${cl[0].total}` : 'All done'],
      lead() && on('inventory') && ['data-tab="inventory"', 'inventory', 'Inventory', 0, 'Count stock'],
      !lead() && on('requests') && ['data-more="requests"', 'requests', 'Time off', 0, 'Swaps and covers'],
      on('tools') && ['data-more="tools"', 'tools', 'Tools', 0, 'Strength, ratios, drawer'],
      mlOn() && ['data-more="miles"', 'car', 'Mileage', 0, 'Company vehicle'],
      lead() && on('news') && ['data-more="news"', 'news', 'Announcements', news, news ? news + ' new' : 'From your managers'],
    ].filter(Boolean);
  return `<h1>${flightName()}</h1><div class="nl-tiles">${xs.map((t) => nlTile(...t)).join('')}</div>${dialCard()}`;
}
/** Not Level II yet (Trainee or Level I): training gets its own card on Today and the first spot in Find. */
const underL2 = () => {
  if (!data || !data.me || shop() || lead() || !data.levels || !Object.keys(data.levels).length) return false;
  const L = data.levels[data.me.name];
  return !L || /^(T|L1)$/.test(L.code);
};
const trainGo = () =>
  [
    on('tests') && ['study', 'Study guides and tests'],
    on('training') && ['skills', 'Skill checklist'],
    on('manual') && ['manual', 'Employee Manual'],
  ].filter(Boolean);
const nlTrainRows = () => trainGo().map(([k, n]) => nlRow(`data-tab="tests" data-trsub="${k}"`, 'tests', n));
/** Under Level II: what's next in training, one tap away, in the same card as the Flightpath tile. */
function trainRow() {
  const go = trainGo();
  if (!underL2() || !go.length) return '';
  const L = data.levels[data.me.name],
    one = !!L && L.code === 'L1',
    M = data.myTraining || {},
    items = M.items || [],
    got = M.me ? items.filter((it) => M.me.done[it.skill]).length : 0;
  return rowBtn('data-tab="tests" data-trsub="' + go[0][0] + '"', `<div class="txt"><b>Your training</b><div class="sub">${one ? 'Next up: Level II. Study guides, then the tests' : 'Next up: Level I. Study guide, then the test'}${M.me && items.length ? `. ${got} of ${items.length} skills checked off` : ''}</div></div><span>›</span>`);
}
/** Top of Today: the clock for everyone; for managers, who's in and what labor has cost so far. */
function nlClock(next) {
  const o = data.open,
    meal = mealNow(),
    exp = qbUse() ? `<button class="btn" data-more="books">${nlSvg('expense', 20)}Expense</button>` : '',
    big = (b, sub, btn) => `<div class="nl-clock"><div class="nl-big">${b}<div class="nl-bigsub">${sub}</div></div>${btn}</div>`,
    clockOn = on('timeclock'),
    F = mgr() && clockOn && data.floor && can('labor') ? data.floor : null,
    run = (iso) => `<span class="runclock" data-clocksince="${esc(iso)}">${elapsed(iso)}</span>`,
    s = o && (data.shifts || []).find((x) => x.id === o.shift),
    mealBtn = o && mealCan() ? '<button class="btn" data-meal>Meal break</button>' : '',
    inOut = !clockOn
      ? ''
      : o
        ? '<button class="btn" data-clock="out">Clock out</button>'
        : meal
          ? `<button class="btn go" data-clock="in" data-ctype="${esc(meal.as || (data.clockTypes || [])[0] || '')}">End meal break</button>`
          : '<button class="btn go" data-clock="in">Clock in</button>';
  const w = o ? wageOf(data.me.name) : 0,
    pay = w ? ` · about <span data-paysince="${esc(o.in)}" data-pw="${w}">${money(((Date.now() - new Date(o.in)) / 36e5) * w, true)}</span>` : '';
  if (F) {
    const noPay = F.on.filter((x) => !x.wage).map((x) => esc(first(x.name)));
    return `<div class="nl-clock"><div class="nl-big"><b>${F.on.length} in</b></div></div>
      <div class="nl-pay"><div><b data-labornow>${money(laborNow(F), true)}</b><span>On the clock now</span><span>${money(F.rate, true)} an hour</span></div><div><b data-labor>${money(F.cost + (F.rate * Math.max(0, Date.now() - new Date(F.at))) / 36e5, true)}</b><span>Total today</span><span>Includes clocked out</span></div></div>
      ${noPay.length ? `<p class="nl-you">Not counted, no hourly wage set: ${noPay.join(', ')}</p>` : ''}
      ${o ? `<p class="nl-you">You’ve been in for ${run(o.in)}${o.as ? ' as ' + esc(o.as) : ''}</p>` : meal ? `<p class="nl-you">On your meal break for ${run(meal.out)}</p>` : ''}
      <div class="nl-btns">${inOut}${mealBtn}${exp}</div>`;
  }
  const second = mealBtn || exp ? `<div class="nl-btns">${mealBtn}${exp}</div>` : '';
  if (!clockOn) return second;
  if (o) return big(`<b>${run(o.in)}</b>`, (s ? 'Clocked in until ' + t12(s.end) : 'Clocked in, not on the schedule') + (o.as ? ' · ' + esc(o.as) : '') + pay, inOut) + second;
  if (meal) return big(`<b>${run(meal.out)}</b>`, `Meal break, unpaid. Take the full ${(data.law && data.law.mealMin) || 30} minutes`, inOut) + second;
  const soon = next && next.date === T();
  return big(`<b class="t">${soon ? t12(next.start) : 'Off the clock'}</b>`, soon ? `Your shift, until ${t12(next.end)}${next.position ? ' · ' + esc(next.position) : ''}` : next ? `Next: ${esc(dayName(next.date))} ${t12(next.start)}` : 'No shifts coming up', inOut) + second;
}
/** Your shift as a line: lists finished, what to do now, who comes and goes, and the end of the shift. */
function nlLine() {
  const s = myShiftNow(),
    o = data.open;
  if (!s && !o) return '';
  const cur = shopMins();
  if (s && !o && cur > mins(s.end)) return '';
  const names = shiftLists(),
    CL = (data.checklists || []).filter((c) => names.indexOf(c.list) >= 0 && c.total),
    left = CL.filter((c) => c.done < c.total),
    row = (t, kind, body) => `<li class="${kind}"><time>${t}</time><i aria-hidden="true">${kind === 'done' ? nlSvg('check', 20) : ''}</i><div>${body}</div></li>`,
    out = [];
  if (!o && s) out.push(row(t12(s.start), 'next', `<b>Your shift starts</b>`));
  CL.filter((c) => c.done === c.total).forEach((c) => {
    const at = (c.items || []).map((i) => i.at).filter(Boolean).sort().pop();
    out.push(row(at ? timeOf(at) : '', 'done', `${esc(c.list)} list finished`));
  });
  left.forEach((c, i) => {
    const nx = (c.items || []).find((x) => !x.by),
      sub = `${c.total - c.done} of ${c.total} left${nx ? '. Next: ' + esc(nx.task) : ''}`;
    out.push(
      o && !i
        ? row('Now', 'now', `<div class="nl-now"><b>${esc(c.list)} list</b><span class="sub">${sub}</span><button class="btn go" data-golist="${esc(c.list)}">${c.done ? 'Continue list' : 'Start list'}</button></div>`)
        : row('', 'next', `<button class="nl-lnk" data-golist="${esc(c.list)}"><b>${esc(c.list)} list</b><span class="sub">${sub}</span></button>`)
    );
  });
  if (s) {
    const ev = [];
    shiftsOn(T())
      .filter((x) => live(x) && x.name !== data.me.name)
      .forEach((x) => {
        if (mins(x.start) > Math.max(cur, mins(s.start)) && mins(x.start) < mins(s.end)) ev.push([mins(x.start), t12(x.start), `<b>${esc(first(x.name))} comes in</b>${x.position ? `<span class="sub">${esc(x.position)}</span>` : ''}`]);
        if (mins(x.end) > Math.max(cur, mins(s.start)) && mins(x.end) < mins(s.end)) ev.push([mins(x.end), t12(x.end), `<b>${esc(first(x.name))} heads out</b>`]);
      });
    ev.sort((a, b) => a[0] - b[0]).forEach((e) => out.push(row(e[1], 'next', e[2])));
    out.push(row(t12(s.end), 'next', `<b>${on('handoff') ? 'Hand off and clock out' : 'Clock out'}</b>`));
  }
  return out.length ? `<h2>Your shift</h2><ol class="nl-line">${out.join('')}</ol>` : '';
}
/** Managers: today's shifts as bars, filled in once someone is clocked in. */
function nlFloor(today) {
  if (!today.length) return `<h2>On the floor</h2><p class="sub nl-none">Nobody is scheduled today.</p>`;
  const lo = Math.floor(Math.min(...today.map((s) => mins(s.start))) / 60) * 60,
    hi = Math.ceil(Math.max(...today.map((s) => mins(s.end))) / 60) * 60,
    pc = (m) => ((m - lo) / Math.max(60, hi - lo)) * 100,
    hr = (m) => t12(pad(Math.floor(m / 60)) + ':00').replace(':00', ''),
    inNow = new Set(((data.floor || {}).on || []).map((x) => x.name));
  const n = nlNowAt(lo, hi);
  return `<h2>On the floor</h2><div class="nl-floor" data-nowlo="${lo}" data-nowhi="${hi}" data-now="${n.on}" style="--now:${n.at}%">${today
    .slice()
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((s) => `<div class="nl-fl"><div class="nl-fn"><b>${esc(first(s.name))}</b>${clockState(s) || (inNow.has(s.name) ? '<span class="pill ok">In</span>' : '')}<span class="sub">${t12(s.start)} – ${t12(s.end)}</span></div><div class="nl-fb"><i class="${inNow.has(s.name) ? 'in' : ''}" style="left:${pc(mins(s.start)).toFixed(1)}%;width:${(pc(mins(s.end)) - pc(mins(s.start))).toFixed(1)}%"></i><u></u></div></div>`)
    .join('')}<div class="nl-fh"><span>${hr(lo)}</span><b><span class="vh">Now </span><span data-nowtxt>${n.txt}</span></b><span>${hr(hi)}</span></div></div>`;
}
/** Where the "now" line sits on the floor bars, on the shop's clock. on: '' outside the bars' hours, else 'start', 'mid' or 'end' (near an end, the time takes the place of that end's label). */
function nlNowAt(lo, hi) {
  const m = shopMins(),
    at = ((m - lo) / Math.max(60, hi - lo)) * 100;
  return { at: at.toFixed(2), on: at < 0 || at > 100 ? '' : at < 20 ? 'start' : at > 80 ? 'end' : 'mid', txt: t12(pad(Math.floor(m / 60)) + ':' + pad(m % 60)) };
}
setInterval(() => {
  // the now line moves along by itself, without redrawing the page
  if (!data || document.hidden) return;
  document.querySelectorAll('[data-nowlo]').forEach((e) => {
    const n = nlNowAt(Number(e.dataset.nowlo), Number(e.dataset.nowhi)),
      x = e.querySelector('[data-nowtxt]');
    e.style.setProperty('--now', n.at + '%');
    e.dataset.now = n.on;
    if (x) x.textContent = n.txt;
  });
}, 15000);
/** Managers: what's waiting on a decision, each with the one button that deals with it. */
function nlNeeds(pendingReq, waitCard) {
  const it = (attrs, t, sub, b) => `<div class="nl-need"><div><b>${t}</b>${sub ? `<span class="sub">${sub}</span>` : ''}</div><button class="btn" ${attrs}>${b}</button></div>`,
    xs = pendingReq.slice(0, 3).map((q) => it('data-more="requests"', `${esc(first(q.from))} ${{ 'Time off': 'asked for time off', Cover: 'needs a cover', Swap: 'wants to swap' }[q.type] || 'sent a request'}`, q.date ? esc(reqWhen(q)) : '', 'Review'));
  if (pendingReq.length > 3) xs.push(it('data-more="requests"', `${pendingReq.length - 3} more to approve`, '', 'See all'));
  if (can('schedEdit') && data.unpublished) xs.push(it('data-more="sched"', `${data.unpublished} schedule change${data.unpublished > 1 ? 's' : ''}`, 'The team can’t see them yet', 'Publish'));
  const sheet = /<b>This week's time sheet<\/b><div class="sub">([^<]*)</.exec(waitCard);
  if (sheet) xs.push(it('data-more="time"', 'This week’s time sheet', sheet[1], 'Check'));
  return xs.length ? `<h2>Needs you</h2>${xs.join('')}` : '';
}
function nlToday(P) {
  const day = esc(pd(T()).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })),
    top = `<div class="nl-panel"><div class="nl-head"><h1>${day}</h1><button class="iconbtn" data-gsopen aria-label="Search everything">${nlSvg('more')}</button></div>${nlClock(P.next)}</div>`,
    line = nlLine();
  if (mgr())
    return `${top}${nlQuick()}${nlNeeds(P.pendingReq, P.waitCard)}${forYouCard(true)}${nlFloor(P.today)}${line}${handoffCard()}${P.prep}${dialCard()}${P.listsCard}${P.annCard ? '<h2>Announcements</h2>' + P.annCard : ''}${P.sales}${P.mineCard}${P.hints.replace(/<div class="hint"><b>\d+ schedule change[\s\S]*?<\/div><\/div>/, '')}`;
  return `${top}${flightCard()}${lead() && data.unpublished && can('schedEdit') ? nlNeeds([], '') : ''}${line}${firstWeekCard()}${forYouCard()}${handoffCard()}${P.prep}${line ? '' : P.workCard}${P.labor}${P.hints.replace(/<div class="hint"><b>\d+ schedule change[\s\S]*?<\/div><\/div>/, '')}`;
}
/** A checklist: what's left on top with the whole row to tap, what's done folded underneath. */
function nlLists(c, cl, title, rows, hist) {
  const isOn = (i) => {
      const k = 'c|' + c.list + '|' + i.task;
      return busy[k] !== undefined ? busy[k] : !!i.by;
    },
    left = c.items.filter((i) => !isOn(i)),
    done = c.items.filter(isOn);
  return `<div class="nl-panel"><div class="nl-head"><h1>${title}</h1>${cleBtn()}<b class="nl-n">${done.length} of ${c.items.length}</b></div>${listSeg(cl)}<div class="progress"><i style="width:${c.items.length ? Math.round((done.length / c.items.length) * 100) : 0}%"></i></div></div>
    <div class="nl-list">${left.length ? rows(left) : `<p class="nl-fin">${esc(c.list)} list is finished. Nice work.</p>`}</div>
    ${done.length ? `<h2>Done, tap to undo</h2><div class="nl-list nl-did">${rows(done)}</div>` : ''}${hist}`;
}
/* ===== The new look on the shop iPad: Bar Board. Dark, big tiles you can read from across the bar. A slim rail (a bottom
   bar when the iPad is upright) keeps every screen one tap away; less-used ones are tiles under More. Turned on for one iPad in its
   Settings. Settings › Look › Light still gives a light board. ===== */
const NX = () => lookAll() || load('pt-look') === 'new',
  BB = () => NX() && shop();
/** What the rail shows: [key, short name]. Resource groups live under More. */
const bbTabs = () =>
  shopTabs()
    .filter((t) => !/^res:/.test(t[0]))
    .map((t) => [t[0], { bar: 'Bar menu', sidework: 'Closing' }[t[0]] || t[1]]);
function bbBar(badge) {
  const u = shopUnder(tab),
    cur = bbTabs().some((t) => t[0] === u) ? u : 'more';
  return bbTabs()
    .map(
      ([k, name]) =>
        `<button data-tab="${k}" class="${k === 'chat' && badge.chat ? 'ping' : ''}" ${cur === k ? 'aria-current="page"' : ''}><span class="ic" aria-hidden="true">${nlSvg(k === 'more' ? 'grid' : NL_IC[k] ? k : 'res', 28)}</span>${name}${badge[k] ? `<span class="n">${badge[k]}</span>` : ''}</button>`
    )
    .join('');
}
const bbRoot = () => BB() && !recSel && !recEdit && !DIAL.list && !(tab === 'chat' && chat.open) && !(tab === 'more' && moreView) && bbTabs().some((t) => t[0] === tab);
const bbTile = (attrs, ic, label, sub, n) =>
  `<button class="bb-tile" ${attrs}><span class="bb-ic">${nlSvg(ic, 38)}${n ? `<span class="bb-n">${n > 99 ? '99+' : n}</span>` : ''}</span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
/** The newest unread message, across the top of the board until someone opens it. */
function bbMsg() {
  const xs = (data.channels || []).filter((c) => Number(c.unread)),
    n = xs.reduce((a, c) => a + Number(c.unread), 0),
    c = xs.filter((x) => x.last).sort((a, b) => String(b.last.at || '').localeCompare(String(a.last.at || '')))[0] || xs[0];
  if (!n) return '';
  return `<button class="bb-msg" data-pingopen="${esc(c.id)}">${nlSvg('chat', 38)}<span class="bb-mt"><b>${n} new message${n > 1 ? 's' : ''}</b>${c.last && c.last.text ? `<span>${esc(first(c.last.from))}${c.kind !== 'dm' ? ' in ' + esc(c.name) : ''}: ${esc(c.last.text)}</span>` : ''}</span><strong>Open chat</strong>${nlSvg('go', 28)}</button>`;
}
function bbHome() {
  const now = new Date(),
    on = data.onClock || [],
    side = sideLists(),
    prep = (data.prep || []).filter((x) => !x.doneAt && (!x.date || x.date <= T())),
    pinned = (data.announcements || []).find((a) => a.pinned),
    few = (xs) => xs.slice(0, 3).map(esc).join(', ') + (xs.length > 3 ? ' and ' + (xs.length - 3) + ' more' : ''),
    sum = (xs, k) => xs.reduce((n, c) => n + c[k], 0),
    dial = dialToday(),
    recN = RECIPES().filter((r) => r.type === 'Prep').length,
    cl = tabLists(false),
    tiles = [
      barTab() && bbTile('data-tab="bar"', 'bar', 'Bar menu', dial ? 'Grind ' + esc(dial.grind) + ' at ' + timeOf(dial.at) : featOn('dialin') ? 'Not dialed in yet' : 'Drink recipes'),
      side.length && bbTile('data-tab="sidework"', 'sidework', 'Closing', sum(side, 'done') + ' of ' + sum(side, 'total') + ' done'),
      bbTile('data-tab="prep"', 'prep', 'Prep to-do', prep.length ? few(prep.map((x) => x.item)) : 'All done', prep.length),
      bbTile('data-tab="addprep"', 'plus', 'Add prep', 'Send to a shift'),
      featOn('inventory') && bbTile('data-tab="inventory"', 'inventory', 'Inventory', 'Count stock'),
      shopPrepRec() && bbTile(`data-tab="${esc(shopPrepRec())}"`, 'tests', 'Prep recipes', recN ? recN + (recN === 1 ? ' recipe' : ' recipes') : ''),
    ].filter(Boolean);
  return `<div class="bb">
    <div class="bb-top"><div class="bb-when"><div class="bb-time">${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '')}<span>${now.getHours() < 12 ? 'AM' : 'PM'}</span></div><div class="bb-date">${now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</div></div>
      <button class="bb-clock" data-kpick>${nlSvg('today', 44)}<span><b>Clock in / out</b><small>Pick your name, type your code</small></span></button></div>
    <div class="bb-on">${
      on.length
        ? `<span class="bb-onl">On the clock</span>${on
            .map((x) => `<span class="bb-who">${avatar((data.people || []).find((q) => q.name === x.name) || { name: x.name, id: x.name }, 40)}<span><b>${esc(first(x.name))}</b><small>since ${timeOf(x.in)}</small></span></span>`)
            .join('')}`
        : '<span class="bb-onl">No one is clocked in</span>'
    }</div>
    ${bbMsg()}
    ${pinned ? `<div class="bb-pin">${nlSvg('news', 28)}<div><b>${esc(pinned.title)}</b>${pinned.message ? `<span>${linkify(esc(pinned.message))}</span>` : ''}</div></div>` : ''}
    <div class="bb-grid">
      <section class="bb-lists"><h2>Checklists</h2>${
        cl
          .map((c) => {
            const fin = c.total && c.done === c.total;
            return `<button class="bb-list ${fin ? 'fin' : ''}" data-golist="${esc(c.list)}"><span><b>${esc(c.list)}</b><em>${fin ? 'Done' : c.done + ' of ' + c.total}</em></span><i><u style="width:${c.total ? Math.round((c.done / c.total) * 100) : 0}%"></u></i></button>`;
          })
          .join('') || '<p>Nothing on the checklists today.</p>'
      }</section>
      <div class="bb-tiles n${tiles.length}">${tiles.join('')}</div>
    </div></div>`;
}
function bbMore() {
  const t = [
    bbTile('data-more="news"', 'news', 'Announcements', 'From your managers'),
    ...resGroups()
      .filter((g) => !/recipe/i.test(g) && g !== SIDE_TAB)
      .map((g) => bbTile(`data-tab="res:${esc(g)}"`, 'res', esc(g), '')),
    (data.links || []).some((l) => !l.group) && bbTile('data-more="resources"', 'res', 'Other resources', 'Guides and documents'),
    on('tools') && bbTile('data-more="tools"', 'tools', 'Tools', 'Strength, drawer, flavor wheel'),
    bbTile('data-more="settings"', 'settings', 'Settings', 'Look, sign out'),
  ].filter(Boolean);
  return `<h1>More</h1><div class="bb-tiles bb-more">${t.join('')}</div>`;
}
/** Shop iPad, wide: the week side by side. */
function bbWeek(days) {
  return `<div class="bb-week">${days
    .map((d) => {
      const xs = shiftsOn(d).filter(live).sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name));
      return `<section class="${d === T() ? 'today' : ''}"><h2>${esc(pd(d).toLocaleDateString(undefined, { weekday: 'short' }))} <span>${pd(d).getDate()}</span></h2>${xs.map((s) => `<div><b>${esc(first(s.name))}</b><span>${t12(s.start)}–${t12(s.end)}</span>${s.position ? `<small>${esc(s.position)}</small>` : ''}</div>`).join('') || '<p>No one</p>'}</section>`;
    })
    .join('')}</div>`;
}
/* ===== The new look on a computer: the menu in groups, and Today with the clock on top and the shift, the floor and what's
   waiting underneath. The tiles and sections are still the person's own layout (Edit layout). ===== */
function nlSide(badge) {
  const mt = {};
  mainTabs().forEach((t) => (mt[t[0]] = t));
  const btn = (attrs, k, name, lit, n) => `<button ${attrs} ${lit ? 'aria-current="page"' : ''}><span class="ic" aria-hidden="true">${nlSvg(NL_IC[k] ? k : 'go', 20)}</span>${name}${n ? `<span class="n">${n}</span>` : ''}</button>`,
    t = (k, name) => mt[k] && btn(mt[k][4] ? `data-more="${mt[k][4]}"` : `data-tab="${k}"`, k, name || mt[k][1], tabLit(k, mt[k][4]), badge[k]),
    m = (ok, k, name, n) => ok && btn(`data-more="${k}"`, k, name, tab === 'more' && (moreView === k || (k === 'settings' && /^(push|reminders)$/.test(moreView))), n),
    g = (name, xs) => ((xs = xs.filter(Boolean)), xs.length ? `${name ? `<div class="nl-sg">${name}</div>` : ''}${xs.join('')}` : ''),
    ho = (data.handoffs || []).filter((h) => !h.read).length;
  return `${g('', [btn('data-tab="today"', 'today', 'Today', tab === 'today' || (tab === 'more' && /^(hub|flight)/.test(moreView)), badge.today), t('schedule'), t('chat'), t('lists'), btn('data-more="find"', 'more', 'Find', tab === 'more' && moreView === 'find')])}
    ${roX() ? g('Roastery', [...roX().tabs().filter((x) => /^(whole|cal|proj)$/.test(x[0])).map((x) => btn(`data-tab="${x[0]}"`, x[0], x[1], tab === x[0])), ...roX().pages().filter((p) => p[0] !== 'ro-tools').map((p) => btn(`data-more="${p[0]}"`, p[2], p[1], moreView === p[0]))]) : ''}
    ${g(roX() ? 'Coffee' : 'Bar', [t('recipes'), t('inventory'), m(dialPage(), 'dialin', 'Dial-in log'), m(on('tools'), 'tools', 'Tools'), m(on('drawer'), 'drawer', 'Drawer count')])}
    ${g('Team', [m(on('news'), 'news', 'Announcements', (data.announcements || []).filter((a) => !a.read).length), t('tests'), m(evCan() && !mgrOwns('evals'), 'evals', 'My evaluations', evN()), m(lvCan() && !mgrOwns('path'), 'path', 'My path'), m(hoCan(), 'handoffs', 'Handoffs', ho), m(on('requests') && !mgrOwns('requests'), 'requests', 'Requests', (data.requests || []).filter(canDecide).length), m(on('timeclock') && !mgrOwns('time'), 'time', mgrCan('time') ? 'Time sheets' : 'My time'), m(on('availability') && !on('schedule'), 'avail', 'Availability')])}
    ${g(mgr() ? 'Manage' : 'Lead tools', [t('mgr'), t('numbers'), t('expense'), !roX() && mlOn() && btn('data-more="miles"', 'car', 'Mileage', moreView === 'miles')])}
    <div class="tabspacer" aria-hidden="true"></div>${m(true, 'settings', 'Settings')}${navFoldBtn()}`;
}
const nlDeskHead = (next, tools) =>
  `<div class="nl-panel nl-desk"><div class="nl-dm"><h1>${esc(pd(T()).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }))}</h1>${nlClock(next)}</div><div class="nl-dt">${tools}</div></div>`;
const TABS = [
  ['schedule', 'Schedule', '▦'],
  ['chat', 'Chat', '✉︎'],
  ['today', 'Today', '☀︎', 'home'],
  ['lists', 'Lists', '✓'],
  ['tests', 'Training', '✎', 'deskonly'],
  ['more', 'More', '☰'],
];
let lastView = '';
/* ----- icon badge: unread messages as a number on the app icon (installed apps; iPhone needs notifications on) ----- */
let lastBadge = -1;
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    lastBadge = -1;
    syncBadge();
  }
});
function syncBadge() {
  const n = data && data.channels ? data.channels.reduce((a, c) => a + (Number(c.unread) || 0), 0) : 0;
  if (n === lastBadge) return;
  lastBadge = n;
  try {
    if ('setAppBadge' in navigator) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  } catch (_) {}
  try {
    caches
      .open(NS + 'chat-pass')
      .then((c) => c.put('/badge', new Response(String(n))))
      .catch(() => {});
  } catch (_) {} // the notification handler counts up from here
}
/** Desktop sidebar: the More pages listed out, with Settings at the bottom (the phone keeps them under More). */
/* Desktop: the side menu folds down to a narrow strip of icons (pt-navmini, per computer); hovering an icon names it. */
const navMini = () => load('pt-navmini') === '1';
function navFoldBtn() {
  return `<button type="button" class="deskonly navfold" data-navfold title="${navMini() ? 'Open the menu' : 'Collapse the menu'}" aria-expanded="${!navMini()}"><span class="ic" aria-hidden="true">${navMini() ? '»' : '«'}</span>Collapse</button>`;
}
document.addEventListener('click', (e) => {
  if (!(e.target.closest && e.target.closest('[data-navfold]'))) return;
  e.stopPropagation();
  save('pt-navmini', navMini() ? null : '1');
  lastMainHtml = '';
  render();
});
function navMiniSync() {
  document.body.classList.toggle('navmini', wide() && navMini());
  if (!document.body.classList.contains('navmini')) return;
  document.querySelectorAll('#tabs button').forEach((b) => {
    if (!b.title) b.title = [...b.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join('').trim();
  });
}
function deskMore() {
  if (!wide() || !data) return '';
  if (shop()) {
    const it = (k, n, ic) =>
      `<button data-more="${k}" class="deskonly" ${tab === 'more' && moreView === k ? 'aria-current="page"' : ''}><span class="ic" aria-hidden="true">${ic}</span>${n}</button>`;
    return `<div class="tabsep deskonly" aria-hidden="true"></div>${it('news', 'Announcements', '⚑')}${(data.links || []).some((l) => !l.group) ? it('resources', 'Other resources', '❏') : ''}${on('tools') ? it('tools', 'Tools', '⚒') : ''}<div class="tabspacer deskonly" aria-hidden="true"></div>${it('settings', 'Settings', '⚙︎')}${navFoldBtn()}`;
  }
  const pendN = (data.requests || []).filter(canDecide).length,
    unreadN = (data.announcements || []).filter((a) => !a.read).length;
  const it = (k, n, ic, badge) =>
    `<button data-more="${k}" class="deskonly" ${tab === 'more' && (moreView === k || (k === 'settings' && /^(push|reminders)$/.test(moreView))) ? 'aria-current="page"' : ''}><span class="ic" aria-hidden="true">${nlIc(k, ic)}</span>${n}${badge ? `<span class="n">${badge}</span>` : ''}</button>`;
  return `<div class="tabsep deskonly" aria-hidden="true"></div>${on('news') ? it('news', 'Announcements', '⚑', unreadN) : ''}${on('timeclock') && !mgrOwns('time') ? it('time', mgrCan('time') ? 'Time sheets' : 'My time', '⏱') : ''}${on('requests') && !mgrOwns('requests') ? it('requests', 'Requests', '⇄', pendN) : ''}${on('availability') && !on('schedule') ? it('avail', 'Availability', '◷') : ''}${dialPage() && !leadOnly() ? it('dialin', 'Dial-in log', '◎') : ''}${on('tools') ? it('tools', 'Tools', '⚒') : ''}${hoCan() && !leadOnly() ? it('handoffs', 'Handoffs', '↻', (data.handoffs || []).filter((h) => !h.read).length) : ''}${on('drawer') && !leadOnly() ? it('drawer', 'Drawer count', '$') : ''}
    <div class="tabspacer deskonly" aria-hidden="true"></div>${it('settings', 'Settings', '⚙︎')}${navFoldBtn()}`;
}
function setShop(t) {
  const el = $('#shop');
  if (canSwitch())
    el.innerHTML = `<button class="locbtn" data-locs aria-label="Switch location">${esc(locName(HERE))} <span aria-hidden="true">▾</span></button>`;
  else el.textContent = t;
} // with the switcher, the bar names the location
/* A save, a refresh or a chat update redraws the screen. Whatever someone is in the middle of choosing in an open
   pop-up (or in a form they've started on the page) is put back after the redraw, so a choice never "reverts".
   Parts of the screen that come out exactly the same aren't rebuilt at all. */
let lastMainHtml = '',
  lastOvHtml = '';
const DIRTY_FORMS = new Set();
const sheetId = () => (sheet ? [sheet.kind, sheet.id, sheet.date, sheet.name, sheet.test, sheet.skill].join('|') : '');
const formKey = (f) =>
  f.closest('#overlay')
    ? 'ov|' + f.dataset.form + '|' + sheetId()
    : 'mn|' + f.dataset.form + '|' + tab + '|' + moreView + '|' + trainSel;
function snapForms() {
  const out = {},
    ae = document.activeElement;
  document.querySelectorAll('form[data-form]').forEach((f) => {
    const k = formKey(f);
    if (k.indexOf('ov|') !== 0 && !DIRTY_FORMS.has(k)) return;
    const vals = {};
    [...f.elements].forEach((el) => {
      if (!el.name || el.type === 'submit' || el.type === 'button' || el.type === 'file') return;
      if (el.type === 'radio') {
        if (el.checked) vals[el.name] = el.value;
        else if (!(el.name in vals)) vals[el.name] = null;
      } else vals[el.name] = el.type === 'checkbox' ? el.checked : el.value;
    });
    out[k] = { vals, focus: ae && ae.form === f && ae.name ? [ae.name, ae.selectionStart, ae.selectionEnd] : null };
  });
  return out;
}
function restoreForms(snap) {
  document.querySelectorAll('form[data-form]').forEach((f) => {
    const sv = snap[formKey(f)];
    if (!sv) return;
    const changed = [];
    [...f.elements].forEach((el) => {
      if (!el.name || !(el.name in sv.vals)) return;
      const v = sv.vals[el.name];
      if (el.type === 'radio') {
        const on = el.value === v;
        if (el.checked !== on) {
          el.checked = on;
          if (on) changed.push(el);
        }
      } else if (el.type === 'checkbox') {
        if (el.checked !== v) {
          el.checked = v;
          changed.push(el);
        }
      } else if (el.value !== v) {
        el.value = v;
        changed.push(el);
      }
    });
    changed.forEach((el) => {
      if (el.tagName === 'SELECT' || el.type === 'radio' || el.type === 'checkbox')
        el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    if (sv.focus) {
      const el = f.elements.namedItem(sv.focus[0]);
      if (el && el.focus && document.activeElement !== el) {
        el.focus();
        try {
          el.setSelectionRange(sv.focus[1], sv.focus[2]);
        } catch (_) {}
      }
    }
  });
}
document.addEventListener(
  'input',
  (e) => {
    const f = e.target.form;
    if (f && f.dataset.form) DIRTY_FORMS.add(formKey(f));
  },
  true
);
document.addEventListener(
  'change',
  (e) => {
    const f = e.target.form;
    if (f && f.dataset.form && e.isTrusted) DIRTY_FORMS.add(formKey(f));
  },
  true
);
document.addEventListener('focusout', (e) => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))
    setTimeout(() => {
      if (!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || ''))
        window.scrollTo(window.scrollX, window.scrollY);
    }, 60);
});
/* ---------- back: a ‹ Back button in the top bar returns to the screen you came from ----------
   render() notes each screen after it's drawn; when the screen changes, the one you left goes on the NAV stack
   (with where you'd scrolled to). Back pops it and puts tab, list, recipe, More page, chat, etc. back as they were.
   Going back to the screen just before (A → B → A) pops instead of piling up, so Back never ping-pongs. */
const NAV = [], // screens before this one, newest last
  NAV_MAX = 30;
let navCur = null,
  navBusy = false; // true while going back: don't record the screen being left
const navSnap = () => ({
  tab,
  moreView,
  listTab,
  recSel,
  recEdit,
  editUser,
  tsPerson,
  trainSel,
  trSub: TRN.sub,
  trDoc: TRN.doc ? TRN.doc.id : '',
  chat: chat.open || '',
  chatName: chat.dmName || '',
});
const navKey = (n) =>
  [
    n.tab,
    n.moreView,
    n.tab === 'lists' || n.tab === 'sidework' ? n.listTab : '',
    n.recEdit === 'new' ? '' : n.recSel, // a blank new-recipe form is the same screen wherever it came from
    n.recEdit,
    n.editUser || '',
    n.tsPerson,
    n.trainSel,
    n.tab === 'tests' ? n.trSub : '',
    n.trDoc,
    n.tab === 'chat' ? n.chat : '',
  ].join('\u0001');
function navBtn() {
  let b = $('#navback');
  if (b) return b;
  const brand = $('#top .bar .brand');
  if (!brand) return null;
  const left = document.createElement('span');
  left.className = 'navleft';
  brand.before(left);
  b = document.createElement('button');
  b.id = 'navback';
  b.className = 'navback';
  b.hidden = true;
  b.setAttribute('aria-label', 'Back to the last screen');
  b.innerHTML = '<span aria-hidden="true">‹</span> Back';
  left.appendChild(b);
  left.appendChild(brand);
  return b;
}
function navRecord() {
  const btn = navBtn();
  if (!TOKEN || !data || joined) {
    NAV.length = 0;
    navCur = null;
    if (btn) btn.hidden = true;
    return;
  }
  const n = navSnap(),
    k = navKey(n);
  if (navCur && navCur.k !== k && !navBusy) {
    const top = NAV[NAV.length - 1];
    if (top && top.k === k) NAV.pop();
    else {
      NAV.push(navCur);
      if (NAV.length > NAV_MAX) NAV.shift();
    }
  }
  if (!navCur || navCur.k !== k) {
    n.k = k;
    n.y = 0;
    navCur = n;
  }
  if (btn) btn.hidden = !NAV.length || nlRoot() || bbRoot();
}
function navBack() {
  const n = NAV.pop();
  if (!n) return;
  navBusy = true;
  try {
    sheet = null;
    viewer = null;
    tab = n.tab;
    save('pt-tab', tab);
    moreView = n.moreView;
    listTab = n.listTab;
    recSel = n.recSel;
    recEdit = n.recEdit;
    editUser = n.editUser;
    tsPerson = n.tsPerson;
    trainSel = n.trainSel;
    TRN.sub = n.trSub;
    TRN.doc = n.trDoc ? { id: n.trDoc } : null;
    if (chat.open && chat.open !== n.chat) stopChat();
    if (n.tab === 'chat' && n.chat && chat.open !== n.chat) openChat(n.chat, n.chatName); // draws the screen itself
    else render();
    navCur = Object.assign(navSnap(), { k: n.k, y: n.y });
    if ($('#navback')) $('#navback').hidden = !NAV.length;
  } finally {
    navBusy = false;
  }
  window.scrollTo(0, n.y || 0);
}
window.addEventListener(
  'scroll',
  () => {
    if (navCur) navCur.y = window.scrollY;
  },
  { passive: true }
);
document.addEventListener('click', (e) => {
  if (!e.target.closest || !e.target.closest('#navback')) return;
  e.preventDefault();
  navBack();
});

/** The current page's HTML, without drawing it. */
/* ---------- Roastery & wholesale (roastery.js): only at a location where a Master Admin turned it on ---------- */
const ro = () => !!(data && data.features && data.features.roastery === true) && !shop(), // off, or an older server: false
  roX = () => (ro() && NL() && window.RO) || null;
let roAsked = false;
/* ---------- Mileage log (mileage.js): the company vehicle. Kept by the roastery; Richardson's managers, and Leads a manager
   allows, open the same log from here with their own roastery sign-in. ---------- */
const mlLoc = LOCS.find((l) => l.key === 'roastery'),
  mlShop = () => !!mlLoc && HERE === 'richardson',
  mlOn = () => !!data && !shop() && (ro() ? lead() : mlShop() && (mgr() || can('miles')));
let mlAsked = false,
  mlFail = false;
/** Loaded with the app at the roastery, and at Richardson for anyone signed in to the roastery here, so an open trip can ask to be ended. */
function mlNeed(now) {
  if (window.MILES || mlAsked || !mlOn()) return;
  let signed = ro();
  try {
    signed = signed || !!localStorage.getItem(mlLoc.ns + 'pt-token');
  } catch (_) {}
  if (!signed && !now) return;
  mlAsked = true;
  const s = document.createElement('script');
  s.src = 'mileage.js';
  s.onerror = () => {
    mlFail = true;
    s.remove();
    setTimeout(() => (mlAsked = false), 15000); // offline the first time: a redraw after this tries again
    if (moreView === 'miles') render();
  };
  document.head.appendChild(s);
}
function mlView() {
  if (window.MILES) return MILES.view();
  mlNeed(true);
  return `<h1>Mileage</h1><p class="sub">${mlFail ? 'This page needs a connection the first time. Check your signal, then open it again.' : 'Loading…'}</p>`;
}
function roNeed() {
  if (!ro() || window.RO || roAsked) return;
  roAsked = true;
  const s = document.createElement('script');
  s.src = 'roastery.js';
  s.onerror = () => {
    roAsked = false;
    s.remove();
  }; // offline the first time: the next redraw tries again
  document.head.appendChild(s);
}
function viewMain() {
  const R = roX() && !SRCH.open && !CK.open ? roX().view() : '';
  if (R) return R;
  if (ro() && !window.RO && /^(whole|cal|proj)$/.test(tab)) return '<div class="empty">Loading…</div>';
  return /^res:/.test(tab)
    ? viewResGroup(tab.slice(4))
    : tab === 'bar'
      ? viewBar()
      : tab === 'prep'
        ? viewShopPrep()
      : tab === 'addprep'
        ? viewPrep([], true)
    : tab === 'recipes'
      ? viewRecipes(shop() && barTab() ? { title: 'Prep recipes' } : undefined)
      : tab === 'inventory'
        ? viewInventory()
        : tab === 'tests'
          ? viewTests()
          : tab === 'lists' || tab === 'sidework'
            ? whoBar() + viewLists()
            : tab === 'schedule'
              ? viewSchedule()
              : tab === 'chat'
                ? viewChat()
                : tab === 'more'
                  ? viewMore()
                  : tab === 'mgr' && mgrTab()
                    ? viewMgr()
                    : viewToday();
}
function render() {
  lookSync();
  roNeed();
  mlNeed();
  syncBadge();
  syncWake();
  if (DIAL.list && !(tab === 'more' && moreView === 'dialin')) DIAL.list = ''; // left the dial-in page without logging: no longer from the checklist
  if (dashDrag) {
    dashDrag.later = true; // redraw after the drop, so the dragged piece isn't swapped out under the pointer
    return;
  }
  if (rowDrag) {
    rowDrag.later = true;
    return;
  } // don't redraw under a finger mid-drag
  $('#offline').hidden = !offline;
  if (joined && TOKEN) {
    $('#tabs').hidden = true;
    $('#refresh').hidden = true;
    $('#overlay').innerHTML = '';
    lastMainHtml = lastOvHtml = '';
    $('#main').innerHTML = viewJoined();
    return;
  }
  if (TOKEN && !data) splash(true);
  else splash(false);
  if (!TOKEN || !data) {
    $('#tabs').hidden = true;
    $('#refresh').hidden = true;
    $('#overlay').innerHTML = '';
    lastMainHtml = lastOvHtml = '';
    applyBrand();
    setShop(load('pt-shop') || window.PT_NAME || brand().name);
    $('#main').innerHTML = TOKEN ? '<div class="empty">Loading…</div>' : viewSignIn();
    navRecord();
    return;
  }
  data.meId = data.me.id;
  applyBrand();
  if (data.brand && data.brand.ver !== brandSeen) {
    brandSeen = data.brand.ver;
    brandSync();
  }
  const short = (data.brand && data.brand.name) || String(data.name || brand().name).replace(/\s+(coffee|roasters?|roastery|co\.?)\b.*$/i, '') || data.name;
  setShop(short);
  save('pt-shop', short);
  $('#refresh').hidden = false;
  const gate = mustRead();
  if (gate.length) {
    $('#tabs').hidden = true;
    $('#overlay').innerHTML = '';
    lastMainHtml = lastOvHtml = '';
    $('#main').innerHTML = viewMustRead(gate[0], gate.length);
    return;
  }
  const chatN = (data.channels || []).reduce((n, c) => n + c.unread, 0);
  const badge = {
    lists: shop() ? 0 : prepMine().length,
    prep: shop() ? prepOpen().length : 0,
    chat: chatN,
    mgr: mgrOwns('requests') ? (data.requests || []).filter(canDecide).length : 0,
    more:
      (!mgrOwns('requests') ? (data.requests || []).filter(canDecide).length : 0) +
      (data.announcements || []).filter((a) => !a.read).length,
    tests: data.trBadge ? (data.trBadge.manual || 0) + (data.trBadge.recipes || 0) + (data.trBadge.sign || 0) + pgDue(data.trBadge) : 0,
  };
  $('#tabs').hidden = false;
  if (shop()) shopPing(chatN);
  if (shop() && !shopTabs().some((t) => t[0] === tab) && !SHOP_REACH.test(tab)) tab = 'today';
  if (!shop() && tab === 'inventory' && !lead()) tab = 'today';
  $('#tabs').innerHTML = NL() ? (wide() ? nlSide(badge) : nlBar(badge)) : BB() ? bbBar(badge) :
    (shop() ? shopTabs() : mainTabs())
      .map(
        ([k, n, ic, cls, sub]) =>
          `<button ${sub ? `data-more="${sub}"` : `data-tab="${k}"`} class="${cls || ''}${k === 'more' ? ' mobonly' : ''}${k === 'more' && tab === 'tests' ? ' cur-m' : ''}${shop() && k === 'chat' && chatN ? ' ping' : ''}" ${(shop() ? shopUnder(tab) === k : tabLit(k, sub)) && !(k === 'more' && wide()) ? 'aria-current="page"' : ''}><span class="ic" aria-hidden="true">${nlIc(k, ic)}</span>${n}${badge[k] ? `<span class="n">${badge[k]}</span>` : ''}</button>`
      )
      .join('') +
    deskMore() +
    (shop()
      ? '<button data-navhide class="navhidebtn" aria-label="Hide menu"><span class="ic" aria-hidden="true">⌄</span>Hide</button>'
      : '');
  const ae = document.activeElement,
    keepWage =
      ae && ae.dataset && (ae.dataset.wage || ae.dataset.invf)
        ? [
            ae.dataset.wage
              ? `[data-wage="${ae.dataset.wage}"]`
              : `[data-invf="${ae.dataset.invf}"][data-invk="${ae.dataset.invk}"]`,
            ae.value,
            ae.selectionStart,
          ]
        : null;
  const typingIn =
    document.activeElement && document.activeElement.closest && document.activeElement.closest('.composer');
  const draft = typingIn ? document.activeElement.value : null;
  document.body.classList.toggle('inchat', tab === 'chat' && !!chat.open);
  document.body.classList.toggle('bbhome', BB() && tab === 'today');
  document.body.classList.toggle('dash', wide() && tab === 'today' && !shop() && !CK.open && !SRCH.open);
  document.body.classList.toggle('wide', wide() && ((tab === 'schedule' && can('schedView') && schedView !== 'mine' && !(schedView === 'avail' && deskAvail())) || (tab === 'mgr' && moreView === 'sched')));
  const vkey = tab + '|' + schedView + '|' + week + '|' + moreView,
    same = vkey === lastView,
    gw = $('.gridwrap'),
    keep = same && gw ? [gw.scrollTop, gw.scrollLeft] : null,
    wy = window.scrollY;
  lastView = vkey;
  const ms0 = $('#msgs'),
    keepMs =
      ms0 && tab === 'chat' && chat.open
        ? [chat.open, ms0.scrollTop, ms0.scrollHeight - ms0.scrollTop - ms0.clientHeight]
        : null;
  const formSnap = snapForms();
  document.documentElement.classList.toggle('barmode', barMode || tab === 'bar');
  const mainHtml = viewMain();
  if (mainHtml !== lastMainHtml || !$('#main').firstChild) {
    $('#main').innerHTML = mainHtml;
    lastMainHtml = mainHtml;
  }
  fitTrainFrame();
  if (keepMs && chat.open === keepMs[0]) {
    const ms = $('#msgs');
    if (ms) ms.scrollTop = keepMs[2] < 80 ? ms.scrollHeight : keepMs[1];
  }
  if (same && tab !== 'chat') {
    const g2 = $('.gridwrap');
    if (keep && g2) {
      g2.scrollTop = keep[0];
      g2.scrollLeft = keep[1];
    }
    if (window.scrollY !== wy) window.scrollTo(0, wy);
  } // a save or refresh redraws the page; stay where you were
  if (draft !== null) {
    const t = $('.composer textarea');
    if (t) {
      t.value = draft;
      t.focus();
    }
  }
  if (!sheet && !viewer && !runner && !joined && prepPopItems().length) sheet = { kind: 'preppop' };
  if (!sheet && !viewer && !runner && !joined && closerFuDue()) sheet = { kind: 'closerfu', auto: true, text: '', who: whoNow(), err: '', busy: false };
  const ovHtml = runner
    ? viewRunner()
    : viewer
      ? viewViewer()
      : sheet
        ? /^ro-/.test(sheet.kind)
          ? (roX() && roX().sheet()) || ''
        : /^ml-/.test(sheet.kind)
          ? (window.MILES && MILES.sheet()) || ''
        : sheet.kind === 'shift'
          ? shiftSheet()
          : sheet.kind === 'publish'
            ? publishSheet()
            : sheet.kind === 'clocktype'
              ? clockTypeSheet()
              : sheet.kind === 'breaks'
                ? breaksSheet()
              : sheet.kind === 'punch'
                ? punchSheet()
                : sheet.kind === 'sendlater'
                  ? sendLaterSheet()
                  : sheet.kind === 'editchat'
                  ? editChatSheet()
                  : sheet.kind === 'loc'
                    ? locSheet()
                    : sheet.kind === 'shopout'
                      ? shopOutSheet()
                      : sheet.kind === 'preppop'
                      ? prepPopSheet()
                      : sheet.kind === 'dialpop'
                        ? dialPopSheet()
                      : sheet.kind === 'testacc'
                        ? testAccSheet()
                        : sheet.kind === 'reqedit'
                          ? reqEditSheet()
                          : sheet.kind === 'availedit'
                            ? availEditSheet()
                            : sheet.kind === 'trainnew'
                              ? trainNewSheet()
                              : sheet.kind === 'trainnote'
                                ? trainNoteSheet()
                                : sheet.kind === 'kiosk'
                                  ? kioskSheet()
                                  : sheet.kind === 'kioskdone'
                                    ? kioskDoneSheet()
                                    : sheet.kind === 'kpick'
                                      ? kpickSheet()
                                      : sheet.kind === 'prepcount'
                                        ? prepCountSheet()
                                        : sheet.kind === 'invadd'
                                        ? invAddSheet()
                                        : sheet.kind === 'closerfu'
                                        ? closerFuSheet()
                                        : sheet.kind === 'who'
                                          ? whoSheet()
                                          : sheet.kind === 'ackprof'
                                          ? ackProfSheet()
                                          : sheet.kind === 'person'
                                          ? personSheet()
                                          : pickSheet(sheet.kind)
        : '';
  if (ovHtml !== lastOvHtml) {
    $('#overlay').innerHTML = ovHtml;
    lastOvHtml = ovHtml;
  }
  try {
    tagNames();
  } catch (_) {}
  try {
    navMiniSync();
  } catch (_) {}

  restoreForms(formSnap);
  document.querySelectorAll('form[data-form=availedit]').forEach((f) => {
    syncAvailPick(f);
    if (!f.dataset.scrolled) {
      f.dataset.scrolled = '1';
      scrollAvailPick(f);
    }
  });
  document.body.classList.toggle('noscroll', !!(viewer || sheet || runner || (HO.open && tab === 'today')));
  document.body.classList.toggle('navhide', shop() && navHide && !BB()); // shop iPad: menu folded away
  let fab = $('#navfab');
  if (shop() && !fab) {
    fab = document.createElement('button');
    fab.id = 'navfab';
    fab.dataset.navshow = '';
    fab.setAttribute('aria-label', 'Show menu');
    fab.innerHTML = '<span aria-hidden="true">☰</span> Menu';
    document.body.appendChild(fab);
  }
  if (fab) fab.hidden = !(shop() && navHide && !BB());
  if (keepWage) {
    const el = document.querySelector(keepWage[0]);
    if (el) {
      el.value = keepWage[1];
      el.focus();
      try {
        el.setSelectionRange(keepWage[2], keepWage[2]);
      } catch (_) {}
    }
  }
  const sf = document.querySelector('form[data-form=shift]'),
    est = $('#est');
  if (sf && est) est.innerHTML = shiftEstimate(sf);
  if (window.RO) RO.top();
  navRecord();
}

/* ---------- events ---------- */
const theme = () => load('pt-theme') || 'auto';
function setTheme(t) {
  save('pt-theme', t === 'auto' ? null : t);
  if (t === 'auto' && BB()) document.documentElement.dataset.theme = 'dark'; // the board is dark unless Light is picked
  else if (t === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelectorAll('meta[name=theme-color]').forEach((m) => {
    m.content = NX() ? getComputedStyle(document.documentElement).getPropertyValue(BB() ? '--paper' : '--panel').trim() || '#FAE4B2' : dark ? '#0E1111' : '#1E5662';
  });
}
function scrollToday() {
  const h = $('#todayh');
  if (h) window.scrollTo(0, h.getBoundingClientRect().top + window.scrollY - 70);
}
/* ---------- Instant saves: the screen changes at the tap and the Sheet confirms in the background ----------
   If the Sheet says no, its own copy replaces the guess on screen and the reason shows as a toast. While the phone is
   still finding its location, the save counts as pending so a background refresh can't undo what's showing. */
let clockTapAt = 0;
function clockTapTooSoon() {
  // a second tap lands on the button that just turned from Clock in to Clock out
  if (Date.now() - clockTapAt < 2500) return true;
  clockTapAt = Date.now();
  return false;
}
async function withPos(fn) {
  pending++;
  saving();
  const pos = await getPos();
  pending--;
  return fn(pos); // act() counts the save as pending straight away, so there's no gap
}
function localClockIn(type) {
  const s = myShiftNow(),
    p = { id: 'tmp' + Date.now(), name: data.me.name, date: T(), in: new Date().toISOString(), out: '', shift: s ? s.id : '', inPlace: '', outPlace: '', note: '', edited: '', type: '', as: type || '', missed: 0, meal: '' };
  (data.punches = data.punches || []).push(p);
  data.open = p;
}
function localClockOut(meal) {
  const o = data.open;
  if (!o) return;
  const L = (data.punches = data.punches || []),
    p = L.find((x) => x.id === o.id) || (L.push(Object.assign({}, o)), L[L.length - 1]);
  p.out = new Date().toISOString();
  if (meal) p.meal = 'Clocked out for meal';
  data.open = null;
}
function getPos() {
  if (!data.geo || !navigator.geolocation) return Promise.resolve({});
  return new Promise((res) =>
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => res({}),
      { timeout: 7000, maximumAge: 60000, enableHighAccuracy: true }
    )
  );
}
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[data-file]');
  if (a && !chat.sel) openFile(e, a);
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button, a[data-x]');
  if (!b) {
    const td = e.target.closest && e.target.closest('td[data-cell]');
    if (td && can('schedEdit')) {
      const [who, date] = td.dataset.cell.split('|');
      sheet = {
        kind: 'shift',
        date,
        name: who,
        start: (data.presets[0] || {}).start,
        end: (data.presets[0] || {}).end,
      };
      render();
    }
    return;
  }
  const d = b.dataset;
  // recipe book
  if (d.recipe) {
    openRecipe(d.recipe);
    return;
  }
  if (d.recedit) {
    recEdit = d.recedit;
    if (d.recedit !== 'new') recSel = d.recedit;
    loadRecCost();
    window.scrollTo(0, 0);
    render();
    return;
  }
  if (d.reccancel !== undefined) {
    if (recEdit === 'new') recSel = '';
    recEdit = '';
    DIRTY_FORMS.clear();
    window.scrollTo(0, 0);
    render();
    return;
  }
  if (d.recshow) {
    const r = recById(d.recshow);
    if (!r) return;
    const on = d.on === '1';
    r.hidden = !on;
    render();
    act('showRecipe', { id: r.id, orig: r.name, on: on ? '1' : '0' });
    toast(on ? 'Shown to the team' : 'Hidden from the team');
    return;
  }
  if (d.recdel) {
    const r = recById(d.recdel);
    if (!r || !confirm('Delete “' + r.name + '” for good? It comes out of the sheet too.')) return;
    data.recipes = RECIPES().filter((y) => y.id !== r.id);
    recEdit = '';
    recSel = '';
    render();
    act('delRecipe', { id: r.id, orig: r.name });
    return;
  }
  if (d.prepfill) {
    const inp = $('form[data-form=prep] input[name=item]');
    if (inp) {
      inp.value = d.prepfill;
      document.querySelectorAll('.pchip').forEach((c) => c.classList.toggle('on', c === b));
      const det = $('form[data-form=prep] input[name=details]');
      if (det) det.focus();
    }
    return;
  }
  if (d.recback !== undefined) {
    recSel = '';
    recScale = 1;
    window.scrollTo(0, 0);
    render();
    return;
  }
  if (d.reckind) {
    recKind = d.reckind;
    save('pt-reckind', recKind);
    render();
    return;
  }
  if (d.recscale) {
    recScale = Number(d.recscale) || 1;
    render();
    return;
  }
  if (d.recstep !== undefined) {
    b.classList.toggle('on'); // ticked steps live on screen only; leaving the recipe clears them
    recStepsReady();
    return;
  }
  if (d.prepok !== undefined) {
    prepSeenAll();
    sheet = null;
    if (d.golist === undefined) {
      render();
      return;
    }
  } // prep pop-up: Got it / Open the prep list
  if (b.id === 'refresh') {
    manualRefresh();
    return;
  } // the refresh button always asks the Sheet itself
  if (d.install !== undefined && installEvt) {
    installEvt.prompt();
    installEvt = null;
    return;
  }
  if (d.ack) {
    const a = data.announcements.find((x) => x.id === d.ack);
    if (a) a.read = true;
    render();
    act('read', { id: d.ack });
    return;
  }
  if (d.tab) {
    if (d.tab !== tab) CLE.on = false; // leaving Checklists closes the editor
    tab = d.tab;
    save('pt-tab', tab);
    sheet = null;
    viewer = null;
    recSel = '';
    recEdit = '';
    editUser = null;
    tsPerson = '';
    if (/^(more|mgr|whole|cal|proj)$/.test(tab)) moreView = '';
    stopChat();
    window.scrollTo(0, 0);
    /* a tab always opens on its main screen: backs out of a DM, a More page, etc. */ render();
    if (tab === 'schedule') scrollToday();
    return;
  }
  if (d.schedgo) {
    // straight to one part of the Schedule tab, from Find or Search
    if (d.schedgo !== 'build') {
      myCal = d.schedgo === 'cal';
      save('pt-mycal', myCal ? '1' : '0');
    }
    schedView = d.schedgo === 'build' ? 'build' : 'mine';
    save('pt-sview', schedView);
    tab = 'schedule';
    save('pt-tab', tab);
    window.scrollTo(0, 0);
    render();
    if (schedView === 'build') scrollToday();
    return;
  }
  if (d.golist) {
    listTab = d.golist;
    tab =
      shop() && d.golist === PREP
        ? 'prep'
        : shop() && (CLOSE_ONLY_RE.test(d.golist) || (SHARED_RE.test(d.golist) && tab !== 'lists'))
          ? 'sidework'
          : 'lists';
    save('pt-tab', tab);
    window.scrollTo(0, 0);
    render();
    return;
  }
  if (d.more === 'avail' && deskAvail()) {
    tab = 'schedule';
    save('pt-tab', tab);
    schedView = 'avail';
    save('pt-sview', schedView);
    window.scrollTo(0, 0);
    render();
    return;
  }
  if (d.more !== undefined) {
    tab = mgrOwns(d.more) || (d.more === '' && tab === 'mgr') ? 'mgr' : 'more'; // manager pages open in the Manager tab
    save('pt-tab', tab);
    moreView = d.more;
    editUser = null;
    recSel = '';
    recEdit = '';
    if (d.more !== 'time') tsPerson = '';
    if (d.more === 'time' && b.textContent.includes('Back')) tsPerson = '';
    window.scrollTo(0, 0);
    render();
    if (d.more === 'sched') scrollToday();
    return;
  }
  if (d.list) {
    listTab = d.list;
    if (d.list === INV) loadInv();
    render();
    return;
  }
  if (d.invtab) {
    invTab = d.invtab;
    save('pt-invtab', invTab);
    render();
    return;
  }
  if (d.invfull !== undefined) {
    invFull = !invFull;
    render();
    return;
  }
  if (d.invadd !== undefined && inv && inv.canManage) {
    sheet = { kind: 'invadd', tab: invTab !== 'Reorder' ? invTab : inv.tabs[0], err: '' };
    render();
    return;
  }
  if (d.invoff || d.invon) {
    invSetActive(d.invoff || d.invon, !!d.invon);
    return;
  }
  if (d.invtodo !== undefined) {
    invTodo = !invTodo;
    render();
    return;
  }
  if (d.invstep) {
    const x = inv && inv.items.find((i) => i.tab + '|' + i.row === d.invk);
    if (!x) return;
    const v = Math.max(0, (Number(x.onHand) || 0) + Number(d.invstep));
    queueCount(x, 'onHand', String(v));
    render();
    return;
  }
  if (d.prepdone && shop() && d.on !== '1') {
    if (whoNow()) return shopDone({ what: 'prep', id: d.prepdone }, whoNow());
    sheet = { kind: 'who', what: 'prep', id: d.prepdone };
    render();
    return;
  }
  if (d.prepdone && d.on !== '1' && askCount(d.prepdone, '')) return;
  if (d.prepdone) {
    const x = (data.prep || []).find((p) => p.id === d.prepdone),
      on = d.on !== '1';
    if (x) {
      x.doneAt = on ? new Date().toISOString() : '';
      x.doneBy = on ? data.me.name : '';
    }
    render();
    act('donePrep', { id: d.prepdone, done: on ? '1' : '0' });
    return;
  }
  if (d.prepdel) {
    if (!confirm('Remove this prep item?')) return;
    data.prep = (data.prep || []).filter((p) => p.id !== d.prepdel);
    render();
    act('delPrep', { id: d.prepdel });
    return;
  }
  if (d.look) return setLook(d.look);
  if (d.theme) {
    setTheme(d.theme);
    render();
    return;
  }
  if (d.sview) {
    schedView = d.sview;
    save('pt-sview', schedView);
    render();
    if (schedView === 'build') scrollToday();
    return;
  }
  if (d.mine !== undefined) {
    schedMine = d.mine === '1';
    save('pt-mine', schedMine ? '1' : '0');
    render();
    return;
  }
  if (d.week) {
    week = plus(week, Number(d.week));
    render();
    window.scrollTo(0, 0);
    scrollToday();
    return;
  }
  if (d.tsmode) {
    tsMode = d.tsmode;
    save('pt-tsmode', tsMode);
    render();
    return;
  }
  if (d.tsstep) {
    const [f, t] = rangeOf(tsMode, tsDate || T());
    tsDate =
      tsMode === 'day'
        ? plus(f, Number(d.tsstep))
        : Number(d.tsstep) < 0
          ? tsMode === 'period'
            ? plus(f, -1)
            : plus(f, -7)
          : plus(t, 1);
    render();
    return;
  }
  if (d.tsjump !== undefined) {
    tsDate = T();
    render();
    return;
  }
  if (d.tsday) {
    tab = mgrOwns('time') ? 'mgr' : 'more';
    save('pt-tab', tab);
    moreView = 'time';
    tsMode = 'day';
    tsDate = d.tsday;
    tsPerson = '';
    window.scrollTo(0, 0);
    render();
    return;
  }
  if (d.tsperson) {
    tsPerson = d.tsperson;
    window.scrollTo(0, 0);
    render();
    return;
  }
  if (d.signout !== undefined) {
    if (shop()) {
      sheet = { kind: 'shopout', err: '' }; // the shop iPad needs its own sign-in code to sign out
      render();
      setTimeout(() => $('[data-shopoutcode]') && $('[data-shopoutcode]').focus(), 50);
      return;
    }
    if (confirm('Sign out on this phone?')) signOut();
    return;
  }
  if (d.copyloads !== undefined) {
    const txt = LOADS.map((x) => new Date(x.at).toISOString() + ' ' + x.src + ' ' + x.ms + 'ms' + (x.server != null ? ' server ' + x.server + 'ms' : '') + (x.age != null ? ' age ' + x.age + 's' : '') + (x.why ? ' (' + x.why + ')' : '') + (x.err ? ' ERROR ' + x.err : '')).join('\n');
    try {
      await navigator.clipboard.writeText(txt);
      toast('Copied – paste it to Claude');
    } catch (_) {
      prompt('Copy this', txt);
    }
    return;
  }
  if (d.permopen) {
    permOpen = permOpen === d.permopen ? '' : d.permopen;
    render();
    return;
  }
  if (d.perm || d.permall) {
    const u = (data.users || []).find((x) => x.id === (d.perm || d.permall));
    if (!u || !u.perms) return;
    const P = Object.assign({}, u.perms);
    if (d.permall) LEAD_PERMS.forEach(([k]) => (P[k] = d.to === '1'));
    else {
      P[d.key] = !P[d.key];
      if (P[d.key] && d.key === 'schedEdit') P.schedView = true;
      if (P[d.key] && d.key === 'punches') P.timeView = true;
    }
    savePerms(u, P);
    return;
  }
  if (d.showcode) {
    showCode[d.showcode] = !showCode[d.showcode];
    render();
    return;
  }
  if (d.edit) {
    editUser = d.edit;
    render();
    return;
  }
  if (d.canceledit !== undefined) {
    editUser = null;
    render();
    return;
  }
  if (d.readall !== undefined) {
    (data.channels || []).forEach((c) => {
      if (c.unread) {
        c.unread = 0;
        try {
          LIVE && LIVE.send({ t: 'read', ch: c.id });
        } catch (_) {}
      }
    });
    lastBadge = -1;
    render();
    toast('All caught up');
    return;
  }
  if (d.locs !== undefined) {
    sheet = { kind: 'loc' };
    render();
    return;
  }
  if (d.loc) {
    if (d.loc === HERE) {
      sheet = null;
      render();
      return;
    }
    switchTo(d.loc);
    return;
  }
  if (d.joindone !== undefined) {
    joined = null;
    render();
    return;
  }
  if (d.dismiss !== undefined) {
    justAdded = null;
    inviteFor = '';
    render();
    return;
  }
  if (d.invite) {
    inviteFor = d.invite;
    justAdded = null;
    render();
    const el = $('#invite');
    if (el) el.scrollIntoView({ block: 'start' });
    return;
  }
  if (d.shareinvite || d.copyinvite) {
    const u = (data.users || []).find((x) => x.id === (d.shareinvite || d.copyinvite));
    if (!u) return;
    if (d.shareinvite) {
      navigator
        .share({
          title: brand().name + ' team app',
          text: inviteText(u)
            .replace(inviteLink(u), '')
            .replace(/\n\n\n/, '\n\n'),
          url: inviteLink(u),
        })
        .catch(() => {});
      return;
    }
    (navigator.clipboard ? navigator.clipboard.writeText(inviteText(u)) : Promise.reject()).then(
      () => toast('Invite copied – paste it in a text'),
      () => {
        const i = $('#invite .linkbox');
        if (i) {
          i.select();
          document.execCommand('copy');
          toast('Link copied');
        }
      }
    );
    return;
  }
  if (d.closesheet !== undefined) {
    sheet = null;
    render();
    return;
  }
  if (d.taketest) {
    startTest(d.taketest);
    return;
  }
  if (d.closetest !== undefined) {
    if (
      runner &&
      !runner.done &&
      Object.keys(runner.a || {}).length &&
      !confirm('Leave the test? Your answers stay saved on this phone.')
    )
      return;
    runner = null;
    render();
    if (tab === 'tests') loadTests();
    return;
  }
  if (d.pick !== undefined && runner) {
    runner.a[runner.i] = runner.t.q[runner.i].o[Number(d.pick)];
    save('pt-test-' + runner.level, JSON.stringify(runner.a));
    render();
    return;
  }
  if (d.tq && runner) {
    runner.i = Math.max(0, Math.min(runner.t.q.length - 1, runner.i + Number(d.tq)));
    render();
    const o = document.querySelector('.runner');
    if (o) o.scrollTop = 0;
    return;
  }
  if (d.submittest !== undefined && runner && !runner.sending) {
    submitTest();
    return;
  }
  if (d.closeviewer !== undefined) {
    viewer = null;
    render();
    return;
  }
  if (d.pdf) {
    openPdf(d.pdf);
    return;
  }
  if (d.openchat) {
    openChat(d.openchat);
    return;
  }
  if (d.closechat !== undefined) {
    stopChat();
    render();
    return;
  }
  if (d.newdm !== undefined) {
    sheet = { kind: 'dm' };
    render();
    return;
  }
  if (d.newgroup !== undefined) {
    sheet = { kind: 'group' };
    render();
    return;
  }
  if (d.reply) {
    startReply(d.reply);
    return;
  }
  if (d.unreply !== undefined) {
    chat.reply = null;
    render();
    return;
  }
  if (d.mack) {
    if (chat.open) toggleAck(d.mack);
    return;
  }
  if (d.copymsg) {
    const m = (chat.msgs || []).find((x) => x.id === d.copymsg);
    chat.meta = '';
    render();
    if (m && m.text) copyText(m.text).then((ok) => toast(ok ? 'Copied' : "Couldn't copy"));
    return;
  }
  if (d.acks) {
    const m = (chat.msgs || []).find((x) => x.id === d.acks);
    if (m) toast('👍 from ' + (m.acks || []).map((n) => (n === data.me.name ? 'you' : first(n))).join(', '));
    return;
  }
  if (d.seenall !== undefined) {
    const c = curChat(),
      last = (chat.msgs || []).filter((m) => m.fromId === chat.me).pop();
    toast(
      'Seen by ' +
        (chat.seen || [])
          .filter((x) => last && new Date(x.at) >= new Date(last.at))
          .map((x) => first(x.name))
          .join(', ')
    );
    return;
  }
  if (d.jump) {
    jumpTo(d.jump);
    return;
  }
  if (d.openfind) {
    const [c, id] = d.openfind.split('|');
    chat.msgs = [];
    openChat(c, null, undefined, undefined, { find: id });
    return;
  }
  if (d.clearsearch !== undefined) {
    chat.q = '';
    runChatSearch(); // drops any answer still on its way
    render();
    const el = $('[data-csearch]');
    if (el) el.focus();
    return;
  }
  if (d.ment) {
    const t = $('.composer textarea');
    if (t) {
      const pos = t.selectionStart,
        before = t.value.slice(0, pos).replace(/@[\w]*$/, '@' + d.ment + ' ');
      t.value = before + t.value.slice(pos);
      t.focus();
      t.setSelectionRange(before.length, before.length);
    }
    $('#ment').hidden = true;
    return;
  }
  if (d.delchat !== undefined) return delChat();
  if (d.editchat !== undefined) {
    sheet = { kind: 'editchat' };
    render();
    return;
  }
  if (d.newchannel !== undefined) {
    sheet = { kind: 'channel' };
    render();
    return;
  }
  if (d.dm) {
    sheet = null;
    const id = 'dm-' + [data.meId, d.dm].sort().join('-');
    chat.msgs = [];
    if (tab !== 'chat') {
      tab = 'chat'; // tapped from Search on another tab
      save('pt-tab', tab);
      window.scrollTo(0, 0);
    }
    openChat(id, d.dmname);
    return;
  }
  if (d.preset) {
    const [s, en] = d.preset.split('|'),
      f = b.closest('form');
    f.elements.namedItem('start').value = s;
    f.elements.namedItem('end').value = en;
    const e2 = $('#est');
    if (e2) e2.innerHTML = shiftEstimate(f);
    return;
  }
  if (!data) return;
  if (d.clock) {
    const types = data.clockTypes || [];
    // clocking in: ask what for, unless there's only one choice (or the server is too old to know)
    if (d.clock === 'in' && d.ctype === undefined && types.length > 1) {
      sheet = { kind: 'clocktype' };
      render();
      return;
    }
    const type = d.clock === 'in' ? d.ctype || (types.length === 1 ? types[0] : '') : '';
    if (sheet && sheet.kind === 'clocktype') sheet = null;
    if (clockTapTooSoon()) return render();
    const isIn = d.clock === 'in',
      brk = !isIn && BR.asked ? breaksPayload() : {};
    // show it now; the Sheet records it in the background (and corrects the screen if it says no)
    if (isIn) localClockIn(type);
    else {
      localClockOut(false);
      Object.assign(BR, { asked: false, missed: 0, meal: '' });
    }
    if (isIn && on('dialin') && !/meeting/i.test(type) && !sheet) sheet = { kind: 'dialpop' };
    if (isIn && tab === 'today') {
      const L = shiftList();
      if (L) {
        listTab = L;
        tab = 'lists';
        save('pt-tab', tab);
        window.scrollTo(0, 0);
      }
    }
    render();
    toast(isIn ? 'Clocked in' + (type ? ' as ' + type : '') + ' · ' + timeOf(new Date().toISOString()) : 'Clocked out · have a good one');
    withPos((pos) => act(isIn ? 'clockIn' : 'clockOut', Object.assign(type ? { type } : {}, pos, brk)));
    return;
  }
  if (
    sheet &&
    sheet.kind === 'prepcount' &&
    (d.pcstep || d.pcsave !== undefined || d.pcskip !== undefined || d.pcrelink !== undefined)
  ) {
    const f = $('form[data-form=prepcount]'),
      val = f ? f.elements.namedItem('n').value.trim() : '',
      pick = f && f.elements.namedItem('pick') ? f.elements.namedItem('pick').value : sheet.pick;
    sheet.val = val;
    sheet.pick = pick;
    if (d.pcrelink !== undefined) {
      sheet.pick = '';
      sheet.relink = true;
      render();
      return;
    }
    if (d.pcstep) {
      sheet.val = String(Math.max(0, (Number(val) || 0) + Number(d.pcstep)));
      if (f) f.elements.namedItem('n').value = sheet.val; // change the number in place (a redraw would put the typed value back)
      return;
    }
    if (d.pcsave !== undefined && pick && pick !== 'none' && (val === '' || isNaN(+val) || +val < 0)) {
      sheet.err = 'Type how many we have';
      render();
      return;
    }
    finishPrep(
      sheet,
      d.pcskip !== undefined ? null : pick === 'none' ? { noinv: '1' } : pick ? { inv: pick, count: val } : null
    );
    return;
  }
  if (d.kpick !== undefined) {
    sheet = { kind: 'kpick' };
    render();
    return;
  }
  if (d.navhide !== undefined || d.navshow !== undefined) {
    navHide = d.navhide !== undefined;
    save('pt-navhide', navHide ? '1' : null);
    render();
    return;
  }
  if (d.ktype !== undefined && sheet && sheet.kind === 'kiosk') {
    sheet.type = d.ktype;
    sheet.code = '';
    sheet.err = '';
    render();
    return;
  }
  if (d.kiosk) {
    const ts = kioskTypes(d.kiosk);
    sheet = { kind: 'kiosk', id: d.kiosk, code: '', err: '', type: ts.length === 1 ? ts[0] : '' };
    render();
    return;
  }
  if (d.kpad && sheet && sheet.kind === 'kiosk' && !sheet.busy) {
    if (d.kpad === 'del') sheet.code = sheet.code.slice(0, -1);
    else if (sheet.code.length < 4) sheet.code += d.kpad;
    sheet.err = '';
    render();
    if (sheet.code.length === 4) kioskGo();
    return;
  }
  if (d.whopick && sheet && sheet.kind === 'who') {
    const w = sheet;
    sheet = null;
    shopDone(w, d.whopick);
    return;
  }
  if (d.whoclear !== undefined) {
    clearWho();
    render();
    return;
  }
  if (d.shopweek !== undefined) {
    shopWeek = d.shopweek === '0' ? '' : plus(shopWeek || monday(T()), Number(d.shopweek));
    if (shopWeek === monday(T())) shopWeek = '';
    render();
    return;
  }
  if (d.check && shop() && d.on !== '1') {
    if (whoNow()) return shopDone({ what: 'check', list: listTab, task: d.check }, whoNow());
    sheet = { kind: 'who', what: 'check', list: listTab, task: d.check };
    render();
    return;
  }
  if (d.check) {
    const on = d.on !== '1',
      k = 'c|' + listTab + '|' + d.check;
    busy[k] = on;
    render();
    if (on && navigator.vibrate) navigator.vibrate(10);
    act('check', { list: listTab, task: d.check, done: on ? '1' : '0' });
    return;
  }
  if (d.read) {
    const a = data.announcements.find((x) => x.id === d.read);
    if (a) a.read = true;
    render();
    act('read', { id: d.read });
    return;
  }
  if (d.unann) {
    if (!confirm('Remove this announcement for everyone?')) return;
    data.announcements = data.announcements.filter((x) => x.id !== d.unann);
    render();
    act('unannounce', { id: d.unann });
    return;
  }
  if (d.decide) {
    const note = d.ok === '1' ? '' : prompt('Reason (optional) – they will see it') || '';
    act('decide', { id: d.decide, approve: d.ok, note }).then((r) => {
      if (r) toast(d.ok === '1' ? 'Approved' : 'Denied');
    });
    return;
  }
  if (d.pinchat) {
    const id = d.pinchat,
      on = myPins().indexOf(id) < 0;
    if (on && myPins().length >= 10) {
      toast('You can pin up to 10 chats');
      return;
    }
    data.me.pins = on ? [id].concat(myPins()) : myPins().filter((x) => x !== id);
    render();
    act('pinChat', { id, on: on ? '1' : '0' }).then((r) => {
      if (r) toast(on ? 'Pinned to the top of Messages' : 'Unpinned');
    });
    return;
  }
  if (d.cancelreq) {
    const q = (data.requests || []).find((x) => x.id === d.cancelreq);
    if (!q) return;
    if (
      q.status === 'Approved' &&
      !confirm(
        'Cancel ' + (q.from === data.me.name ? 'your' : q.from + "'s") + ' approved time off (' + reqWhen(q) + ')?'
      )
    )
      return;
    q.status = 'Cancelled';
    render();
    act('cancelRequest', { id: q.id }).then((r) => {
      if (r) toast(q.from === data.me.name ? 'Cancelled' : 'Removed');
    });
    return;
  }
  if (d.editreq) {
    sheet = { kind: 'reqedit', id: d.editreq };
    render();
    return;
  }
  if (d.editavail) {
    sheet = { kind: 'availedit', id: d.editavail };
    render();
    return;
  }
  if (d.mycal !== undefined) {
    myCal = d.mycal === '1';
    save('pt-mycal', myCal ? 1 : 0);
    render();
    return;
  }
  if (d.calstep) {
    const [y, m] = (calMonth || T().slice(0, 7) + '-01').split('-').map(Number),
      nd = new Date(y, m - 1 + Number(d.calstep), 1);
    calMonth = nd.getFullYear() + '-' + pad(nd.getMonth() + 1) + '-01';
    render();
    return;
  }
  if (d.calday) {
    calDay = calDay === d.calday ? '' : d.calday;
    render();
    return;
  }
  if (d.addavail !== undefined) {
    sheet = { kind: 'availedit', id: '' };
    render();
    return;
  }
  if (d.tpick) {
    const f = b.closest('form'),
      [k, t] = d.tpick.split('|');
    if (!f) return;
    f.elements.namedItem(k).value = t;
    if (k === 'from' && f.elements.namedItem('to').value && f.elements.namedItem('to').value <= t)
      f.elements.namedItem('to').value = '';
    DIRTY_FORMS.add(formKey(f));
    syncAvailPick(f);
    return;
  }
  if (d.addshift) {
    sheet = {
      kind: 'shift',
      date: d.addshift,
      name: d.who || '',
      start: (data.presets[0] || {}).start,
      end: (data.presets[0] || {}).end,
    };
    render();
    return;
  }
  if (d.editshift) {
    const s = data.shifts.find((x) => x.id === d.editshift);
    if (s) {
      sheet = Object.assign({ kind: 'shift' }, s);
      render();
    }
    return;
  }
  if (d.delshift) {
    if (!confirm('Delete this shift?')) return;
    const x = data.shifts.find((s) => s.id === d.delshift);
    if (x && x.status && x.status !== 'draft') x.status = 'removed';
    else data.shifts = data.shifts.filter((s) => s.id !== d.delshift);
    sheet = null;
    render();
    act('deleteShift', { id: d.delshift });
    return;
  }
  if (d.restore) {
    const x = data.shifts.find((s) => s.id === d.restore);
    if (x) x.status = 'changed';
    sheet = null;
    render();
    act('restoreShift', { id: d.restore });
    return;
  }
  if (d.onsched) {
    const u = (data.users || []).find((x) => x.id === d.onsched);
    if (u) u.onSchedule = d.to === '1';
    render();
    act('setOnSchedule', { id: d.onsched, on: d.to }).then((r) => {
      if (r && u) toast(first(u.name) + (d.to === '1' ? ' is back on the schedule' : ' is hidden from the schedule'));
    });
    return;
  }
  if (d.trainnew !== undefined) {
    sheet = { kind: 'trainnew' };
    render();
    return;
  }
  if (d.trainopen) {
    trainSel = d.trainopen;
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (d.trainback !== undefined) {
    trainSel = '';
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (d.trainnote) {
    sheet = { kind: 'trainnote', skill: d.trainnote };
    render();
    return;
  }
  if (d.traincheck) {
    const t = TR().active.find((x) => x.id === trainSel);
    if (!t) return;
    const sk = d.traincheck,
      had = t.done[sk];
    if (had && had.by !== data.me.name && !confirm('Un-check "' + sk + '"? ' + first(had.by) + ' checked it off.'))
      return;
    if (had) delete t.done[sk];
    else t.done[sk] = { by: data.me.name, at: new Date().toISOString(), note: '' };
    render();
    act('trainCheck', { id: t.id, skill: sk, done: had ? '0' : '1' });
    return;
  }
  if (d.trainfile) {
    const t = TR().active.find((x) => x.id === d.trainfile);
    if (!t) return;
    const left = TR().items.length - trDone(t);
    if (
      !confirm(
        (left ? left + ' skill' + (left > 1 ? 's are' : ' is') + ' not checked off. ' : '') +
          'File ' +
          t.name +
          "'s checklist in Drive now?"
      )
    )
      return;
    b.disabled = true;
    b.textContent = 'Filing…';
    act('trainFile', { id: t.id }).then((r) => {
      if (r && r.result && r.result.url) {
        toast('Filed in Drive');
        trainSel = '';
        render();
      } else {
        b.disabled = false;
        b.textContent = 'File checklist';
      }
    });
    return;
  }
  if (d.traindel) {
    const t = TR().active.find((x) => x.id === d.traindel);
    if (!t || !confirm('Delete ' + t.name + "'s checklist? This can't be undone.")) return;
    data.training.active = TR().active.filter((x) => x.id !== t.id);
    trainSel = '';
    render();
    act('trainDelete', { id: t.id });
    return;
  }
  if (d.tpfilter !== undefined) {
    tpFilter = d.tpfilter;
    render();
    return;
  }
  if (d.tptip) {
    toast(d.tptip);
    return;
  }
  if (d.testacc) {
    sheet = { kind: 'testacc', test: d.testacc };
    render();
    return;
  }
  if (d.publish !== undefined) {
    sheet = { kind: 'publish' };
    render();
    return;
  }
  if (d.sendweek !== undefined) {
    if (!confirm('Email everyone working the week of ' + shortDay(week) + ' their shifts?')) return;
    b.disabled = true;
    act('sendWeek', { from: week }).then((r) => {
      if (r && r.result)
        toast(
          'Sent to ' +
            r.result.sent +
            (r.result.noEmail.length ? ' · no email for ' + r.result.noEmail.map(first).join(', ') : '')
        );
    });
    return;
  }
  if (d.testmail !== undefined) {
    b.disabled = true;
    act('testReminder').then((r) => {
      if (r) toast('Sent – check your inbox (and spam)');
    });
    return;
  }
  if (d.copycal) {
    (navigator.clipboard ? navigator.clipboard.writeText(d.copycal) : Promise.reject()).then(
      () => toast('Link copied'),
      () => prompt('Copy this link', d.copycal)
    );
    return;
  }
  if (d.nohint !== undefined) {
    save('pt-nohint', '1');
    render();
    return;
  }
  if (d.thisweek !== undefined) {
    week = monday(T());
    render();
    return;
  }
  if (d.print !== undefined) {
    window.print();
    return;
  }
  if (d.copyweek !== undefined) {
    if (!confirm("Copy last week's shifts into this week? Shifts already here stay; exact duplicates are skipped."))
      return;
    act('copyWeek', { from: plus(week, -7), to: week }).then((r) => {
      if (r) toast('Copied');
    });
    return;
  }
  if (d.clearweek !== undefined) {
    if (!confirm('Delete every shift this week?')) return;
    act('clearWeek', { from: week }).then((r) => {
      if (r) toast('Week cleared');
    });
    return;
  }
  if (d.delavail) {
    if (!confirm("Delete this time you can't work?")) return;
    data.availability = data.availability.filter((a) => a.id !== d.delavail);
    render();
    act('delAvail', { id: d.delavail });
    return;
  }
  if (d.editpunch !== undefined) {
    sheet = { kind: 'punch', id: d.editpunch, date: d.pdate, name: d.pname || tsPerson, start: d.pstart, end: d.pend };
    render();
    return;
  }
  if (d.delpunch) {
    if (!confirm('Delete this punch?')) return;
    sheet = null;
    act('deletePunch', { id: d.delpunch });
    return;
  }
  if (d.pushon !== undefined) {
    pushTurnOn();
    return;
  }
  if (d.pushoff !== undefined) {
    pushTurnOff();
    return;
  }
  if (d.nopush !== undefined) {
    save('pt-nopush', '1');
    render();
    return;
  }
  if (d.pushtest !== undefined) {
    const r = await act('pushTest');
    const x = r && r.result;
    if (x)
      toast(
        x.sent
          ? 'Sent – it should arrive in a few seconds'
          : x.off
            ? "Push isn't set up in the sheet yet"
            : 'Nothing was sent – try turning notifications off and on'
      );
    return;
  }
  if (d.dnd) {
    if (d.dnd === '1') saveDnd('21:00', '07:00');
    else saveDnd('', '');
    return;
  }
  if (d.pushpref) {
    const P = (data.push.prefs = data.push.prefs || {});
    const v = d.v;
    if (d.pushpref === 'msg') P.msg = v;
    else P[d.pushpref] = v === '1';
    render();
    act('pushPrefs', { [d.pushpref]: v });
    return;
  }
  if (d.pic) {
    const m = (chat.msgs || []).find((x) => x.id === d.pic),
      src = (m && m.local) || picCache[d.pic];
    if (src) zoomPic(src);
    else loadPic(d.pic);
    return;
  }
  if (d.unphoto !== undefined) {
    const t = $('.composer textarea');
    if (t) chat.compose = t.value;
    chat.photo = '';
    chat.file = null;
    render();
    return;
  }
  if (d.selmsg) {
    const ta = $('.composer textarea');
    if (ta) chat.compose = ta.value;
    chat.sel = [d.selmsg];
    chat.meta = '';
    chat.reply = null;
    render();
    return;
  }
  if (d.selcancel !== undefined) {
    chat.sel = null;
    render();
    return;
  }
  if (d.seldel !== undefined) {
    const ids = (chat.sel || []).slice();
    if (!ids.length) return;
    if (
      !confirm(
        ids.length === 1
          ? "Delete this message? It can't be undone."
          : `Delete these ${ids.length} messages? It can't be undone.`
      )
    )
      return;
    delMsgs(ids);
    return;
  }
  if (d.editmsg) {
    const m = (chat.msgs || []).find((x) => x.id === d.editmsg),
      t = $('.composer textarea');
    if (!m) return;
    chat.editing = { id: m.id, photo: !!m.photo, prev: chat.editing ? chat.editing.prev : t ? t.value : chat.compose || '' };
    chat.meta = '';
    chat.reply = null;
    chat.when = null;
    setComposer(m.text || '');
    return;
  }
  if (d.uneditmsg !== undefined) {
    const prev = (chat.editing && chat.editing.prev) || '';
    chat.editing = null;
    setComposer(prev);
    return;
  }
  if (d.sendlater !== undefined) {
    if (chat.photo || chat.file) {
      toast('Scheduled messages are text only – remove the photo or PDF first');
      return;
    }
    const t = $('.composer textarea');
    if (t) chat.compose = t.value;
    sheet = { kind: 'sendlater' };
    render();
    return;
  }
  if (d.whenpick) {
    setWhen(Number(d.whenpick));
    return;
  }
  if (d.unwhen !== undefined) {
    chat.when = null;
    const t = $('.composer textarea');
    setComposer(t ? t.value : chat.compose || '');
    return;
  }
  if (d.schedit) {
    const x = (chat.schedList || []).find((y) => y.id === d.schedit),
      t = $('.composer textarea');
    if (!x) return;
    chat.editing = { id: x.id, sched: true, prev: chat.editing ? chat.editing.prev : t ? t.value : chat.compose || '' };
    chat.reply = null;
    chat.when = null;
    setComposer(x.text);
    return;
  }
  if (d.schedtime) {
    sheet = { kind: 'sendlater', id: d.schedtime };
    render();
    return;
  }
  if (d.schednow || d.schedcancel) {
    const id = d.schednow || d.schedcancel;
    if (d.schedcancel && !confirm('Cancel this scheduled message? It won\'t be sent.')) return;
    chat.schedList = (chat.schedList || []).filter((x) => x.id !== id);
    if (chat.editing && chat.editing.id === id) {
      chat.compose = chat.editing.prev || '';
      chat.editing = null;
    }
    render();
    LIVE.ask(d.schednow ? { t: 'schedit', id, now: 1 } : { t: 'schedit', id, cancel: 1 }).then(
      (r) => {
        chat.schedList = r.list || [];
        toast(d.schednow ? 'Sent' : 'Cancelled');
        render();
        if (d.schednow) scrollChat();
      },
      (e) => {
        toast(e.message);
        openChat(chat.open);
      }
    );
    return;
  }
  if (d.delmsg) {
    if (!confirm('Delete this message?')) return;
    chat.msgs = chat.msgs.filter((m) => m.id !== d.delmsg);
    render();
    if (LIVE) {
      LIVE.ask({ t: 'del', id: d.delmsg }).catch((e) => {
        toast(e.message);
        openChat(chat.open);
      });
      return;
    }
    await act('deleteMessage', { id: d.delmsg });
    openChat(chat.open);
    return;
  }
  if (d.newcode) {
    if (!confirm('Give ' + d.name + ' a new code? Their old code stops working and they are signed out everywhere.'))
      return;
    showCode[d.newcode] = true;
    act('newCode', { id: d.newcode }).then((r) => {
      if (r) toast('New code made – tell ' + first(d.name));
    });
    return;
  }
  if (d.active) {
    if (d.to === '0' && !confirm('Turn off ' + d.name + '? They are signed out right away and cannot sign in.')) return;
    act('setActive', { id: d.active, active: d.to });
    return;
  }
});
let wageTimer = {};
document.addEventListener('input', (e) => {
  const t = e.target;
  if (!t.dataset) return;
  if (t.dataset.wans !== undefined && runner) {
    runner.a[runner.i] = t.value;
    save('pt-test-' + runner.level, JSON.stringify(runner.a));
    return;
  }
  if (t.dataset.invsearch !== undefined) {
    invQ = t.value;
    const pos = t.selectionStart;
    render();
    const el = document.querySelector('[data-invsearch]');
    if (el) {
      el.focus();
      try {
        el.setSelectionRange(pos, pos);
      } catch (_) {}
    }
    return;
  }
  if (t.dataset.invf) {
    const x = inv && inv.items.find((i) => i.tab + '|' + i.row === t.dataset.invk);
    const v = t.value.trim();
    if (x && (v === '' || (!isNaN(+v) && +v >= 0))) queueCount(x, t.dataset.invf, v);
  }
});
document.addEventListener('change', (e) => {
  if (e.target.dataset && e.target.dataset.invf && tab === 'inventory') render();
});
window.addEventListener('pagehide', () => {
  if (Object.keys(invQueue).length) flushCounts();
});
document.addEventListener('input', (e) => {
  const f = e.target.closest && e.target.closest('form[data-form=shift]');
  if (f) {
    const el = $('#est');
    if (el) el.innerHTML = shiftEstimate(f);
  }
  const w = e.target.dataset && e.target.dataset.wage;
  if (w) {
    const u = (data.users || []).find((x) => x.id === w),
      val = e.target.value.replace(/[$,\s]/g, '');
    if (u && (val === '' || (!isNaN(+val) && +val >= 0 && +val < 1000))) {
      u.wage = val === '' ? 0 : +val;
      render();
      clearTimeout(wageTimer[w]);
      wageTimer[w] = setTimeout(() => act('setWage', { id: w, wage: val }), 900);
    }
  }
});
document.addEventListener('change', (e) => {
  if (e.target.name === 'day' && e.target.closest('form[data-form=avail],form[data-form=availedit]')) {
    const f = e.target.closest('form');
    f.querySelector('[data-onlydate]').hidden = e.target.value !== 'date';
  }
});
let tch = null,
  noTap = 0;
document.addEventListener(
  'touchstart',
  (e) => {
    const b = e.target.closest && e.target.closest('[data-bub]');
    if (!b || chat.sel || !v3() || b.dataset.bub === 'tmp' || e.touches.length > 1) {
      tch = null;
      return;
    }
    const t = e.touches[0];
    tch = { b, row: b.closest('.mrow'), x: t.clientX, y: t.clientY, dx: 0, h: false };
    if (b.dataset.mine !== '1')
      tch.lp = setTimeout(() => {
        if (tch && !tch.h) {
          noTap = Date.now();
          const id = b.dataset.bub;
          tch = null;
          toggleAck(id);
        }
      }, 450);
  },
  { passive: true }
);
document.addEventListener(
  'touchmove',
  (e) => {
    if (!tch) return;
    const t = e.touches[0],
      dx = t.clientX - tch.x,
      dy = t.clientY - tch.y;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) clearTimeout(tch.lp);
    if (!tch.h && Math.abs(dy) > Math.abs(dx)) {
      if (Math.abs(dy) > 8) tch = null;
      return;
    }
    if (dx > 6) {
      tch.h = true;
      tch.dx = Math.min(dx, 80);
      tch.row.style.transform = `translateX(${tch.dx}px)`;
      tch.row.classList.toggle('armed', tch.dx > 55);
    }
  },
  { passive: true }
);
document.addEventListener(
  'touchend',
  () => {
    if (!tch) return;
    clearTimeout(tch.lp);
    const { row, dx, b } = tch;
    tch = null;
    if (row) {
      row.style.transition = 'transform .18s';
      row.style.transform = '';
      row.classList.remove('armed');
      setTimeout(() => {
        row.style.transition = '';
      }, 200);
    }
    if (dx > 55) {
      noTap = Date.now();
      if (navigator.vibrate)
        try {
          navigator.vibrate(10);
        } catch (_) {}
      startReply(b.dataset.bub);
    }
  },
  { passive: true }
);
document.addEventListener('contextmenu', (e) => {
  if (e.target.closest && e.target.closest('[data-bub]') && v3()) e.preventDefault();
});
document.addEventListener('dblclick', (e) => {
  const b = e.target.closest && e.target.closest('[data-bub]');
  if (b && v3() && b.dataset.mine !== '1' && b.dataset.bub !== 'tmp' && !('ontouchstart' in window)) {
    e.preventDefault();
    toggleAck(b.dataset.bub);
  }
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset && t.dataset.csearch !== undefined) {
    chat.q = t.value;
    runChatSearch();
    paintChatSearch();
    return;
  }
  if (t.tagName === 'TEXTAREA' && t.closest && t.closest('.composer')) {
    const box = $('#ment');
    if (!box) return;
    const m = t.value.slice(0, t.selectionStart).match(/(?:^|\s)@([\w]*)$/),
      ppl = m
        ? audience(curChat())
            .filter(
              (p) =>
                !m[1] ||
                p.name
                  .toLowerCase()
                  .split(' ')
                  .some((w) => w.indexOf(m[1].toLowerCase()) === 0)
            )
            .slice(0, 6)
        : [];
    const team = m && 'team'.indexOf(m[1].toLowerCase()) === 0 && (curChat() || {}).kind !== 'dm';
    box.hidden = !ppl.length && !team;
    box.innerHTML =
      (team
        ? `<button type="button" data-ment="team"><span class="tmav" aria-hidden="true">@</span><span><b>team</b> <small>– everyone in this chat</small></span></button>`
        : '') +
      ppl
        .map(
          (p) =>
            `<button type="button" data-ment="${esc(mentionLabel(p))}">${avatar({ id: p.id, name: p.name }, 24)}${esc(p.name)}</button>`
        )
        .join('');
  }
});
document.addEventListener('pointerdown', (e) => {
  if (e.target.closest && e.target.closest('#ment')) e.preventDefault();
});
document.addEventListener(
  'click',
  (e) => {
    if (!chat.sel || !chat.open) return;
    const r = e.target.closest && e.target.closest('[data-selrow]');
    if (!r) return;
    e.preventDefault();
    e.stopPropagation();
    const id = r.dataset.selrow,
      i = chat.sel.indexOf(id);
    if (i >= 0) chat.sel.splice(i, 1);
    else chat.sel.push(id);
    render();
  },
  true
);
document.addEventListener('click', (e) => {
  if (chat.sel) return;
  if (Date.now() - noTap < 500 && e.target.closest && e.target.closest('[data-bub]')) return;
  const b = e.target.closest && e.target.closest('[data-bub]');
  if (!b || e.target.closest('button, a')) return;
  chat.meta = chat.meta === b.dataset.bub ? '' : b.dataset.bub;
  const near = isNearBottom();
  render();
  if (near) scrollChat();
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.closest && t.closest('.composer') && t.tagName === 'TEXTAREA') {
    setDraft(chat.open, t.value);
    t.style.height = 'auto';
    t.style.height = Math.min(t.scrollHeight, 140) + 'px';
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && e.target.closest && e.target.closest('.composer') && !isIOS()) {
    e.preventDefault();
    e.target.closest('form').requestSubmit();
  }
});

document.addEventListener('submit', async (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  DIRTY_FORMS.delete(formKey(f));
  const v = (n) => {
    const el = f.elements.namedItem(n);
    return el ? (el.type === 'checkbox' ? (el.checked ? '1' : '0') : el.value.trim()) : '';
  };
  const kind = f.dataset.form,
    btn = f.querySelector('button.go'),
    again = !!(e.submitter && e.submitter.name === 'again'); // "Add & add another": stay on the form
  // a fresh copy of the form for the next one: drop this one so its values aren't carried over by the redraw
  const freshForm = () => {
    f.remove();
    lastOvHtml = lastMainHtml = '';
  };
  if (kind === 'invadd') {
    const add = { item: v('item'), tab: v('tab'), cat: v('cat'), vendor: v('vendor'), unit: v('unit'), par: v('par'), caseSize: v('caseSize'), cost: v('cost') };
    if (!add.item) return toast('Give the item a name');
    btn.disabled = true;
    btn.textContent = 'Adding…';
    try {
      await post({ fn: 'inventory', token: TOKEN, add });
      toast('Added – ' + add.item);
      invTab = add.tab;
      save('pt-invtab', invTab);
      sheet = again ? { kind: 'invadd', tab: add.tab, cat: add.cat, vendor: add.vendor, err: '' } : null;
      if (again) freshForm();
      render();
      inv.at = 0;
      loadInv();
    } catch (err) {
      Object.assign(sheet || {}, add, { err: String(err.message || err) });
      btn.disabled = false;
      btn.textContent = 'Add';
      render();
    }
    return;
  }
  if (kind === 'join') {
    if (!/\d{3}\D*\d{4}\s*$/.test(v('phone')) || v('phone').replace(/\D/g, '').length < 10) {
      toast('Type your whole phone number, area code first');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))) {
      toast('Type your email address');
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Setting up…';
    try {
      const r = await post({ fn: 'join', invite: invite.key, phone: v('phone'), email: v('email') });
      TOKEN = r.token;
      save('pt-token', TOKEN);
      save('pt-last', first(r.name));
      history.replaceState(null, '', location.pathname + location.search);
      joined = { first: first(r.name), code: r.code };
      invite = null;
      data = null;
      tab = 'today';
      render();
      refresh();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Create my account';
      toast(
        String(err.message || err) === 'timeout' ? 'The server took too long – try again' : String(err.message || err)
      );
    }
    return;
  }
  if (kind === 'signin') {
    const name = v('name'),
      code = v('code');
    if (!name || !/^\d{4}$/.test(code)) {
      toast('Type your first name and your 4-digit code');
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Signing in…';
    try {
      const r = await post({ fn: 'signIn', name, code });
      TOKEN = r.token;
      save('pt-token', TOKEN);
      save('pt-last', name);
      if (/^#join=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
      invite = null;
      data = null;
      tab = 'today';
      render();
      refresh();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Sign in';
      toast(
        String(err.message || err) === 'timeout' ? 'The server took too long – try again' : String(err.message || err)
      );
    }
    return;
  }
  if (kind === 'send' && chat.editing) {
    const ed = chat.editing,
      text = f.elements.namedItem('text').value.trim();
    if (!text && !ed.photo) {
      toast(ed.sched ? "A message can't be empty – cancel it instead" : "A message can't be empty – delete it instead");
      return;
    }
    chat.editing = null;
    if (ed.sched)
      LIVE.ask({ t: 'schedit', id: ed.id, text }).then(
        (r) => {
          chat.schedList = r.list || [];
          toast('Saved');
          render();
        },
        (e) => toast('Not saved: ' + e.message)
      );
    else {
      const m = (chat.msgs || []).find((x) => x.id === ed.id);
      if (m) Object.assign(m, { text, edited: new Date().toISOString() });
      LIVE.ask({ t: 'edit', id: ed.id, text }).then(
        (r) => {
          const i = (chat.msgs || []).findIndex((x) => x.id === r.m.id);
          if (i >= 0) chat.msgs[i] = liveMsg(r.m);
          render();
        },
        (e) => {
          toast('Not saved: ' + e.message);
          openChat(chat.open);
        }
      );
    }
    setComposer(ed.prev || '');
    return;
  }
  if (kind === 'send' && chat.when) {
    const text = f.elements.namedItem('text').value.trim(),
      at = chat.when,
      ch = chat.open,
      reply = chat.reply;
    if (chat.photo || chat.file) {
      toast('Scheduled messages are text only – remove the photo, or tap × on "Sends…" to send now');
      return;
    }
    if (!text) return;
    chat.when = null;
    chat.reply = null;
    setDraft(ch, '');
    setComposer('');
    LIVE.ask({ t: 'sched', ch, text, at, reply: reply ? reply.id : '' }).then(
      (r) => {
        if (chat.open === ch) chat.schedList = r.list || [];
        toast('Scheduled for ' + whenLabel(at));
        render();
        scrollChat();
      },
      (e) => {
        if (chat.open === ch) {
          chat.when = at;
          chat.reply = reply;
          setComposer(text);
        }
        toast('Not scheduled: ' + e.message);
      }
    );
    return;
  }
  if (kind === 'sendlater') {
    const v0 = f.elements.namedItem('at').value,
      ms = v0 ? new Date(v0).getTime() : 0;
    setWhen(ms);
    return;
  }
  if (kind === 'send') {
    const text = f.elements.namedItem('text').value.trim(),
      photo = chat.photo || '',
      file = chat.file || null;
    if (!text && !photo && !file) return;
    const reply = chat.reply;
    chat.reply = null;
    $('#ment') && ($('#ment').hidden = true);
    setDraft(chat.open, '');
    chat.compose = '';
    chat.photo = '';
    chat.file = null;
    chat.msgs = (chat.msgs || []).concat({
      id: 'tmp',
      fromId: chat.me || data.meId,
      from: data.me.name,
      at: new Date().toISOString(),
      text,
      photo: photo ? 1 : 0,
      local: photo,
      file: file ? file.name : undefined,
      size: file ? file.blob.size : 0,
      reply: reply ? { id: reply.id, from: reply.from, text: reply.text } : null,
    });
    render();
    scrollChat();
    const t = $('.composer textarea');
    if (t) {
      t.value = '';
      t.focus();
      t.style.height = '';
    }
    openChat(
      chat.open,
      null,
      text,
      photo || undefined,
      reply || file ? Object.assign(reply ? { replyTo: reply.id, reply } : {}, file ? { file } : {}) : undefined
    );
    return;
  }
  if (kind === 'shift') {
    if (!v('name')) {
      toast('Pick who is working');
      return;
    }
    const p = {
      id: (sheet && sheet.id) || '',
      name: v('name'),
      date: v('date'),
      start: v('start'),
      end: v('end'),
      position: v('position'),
      notes: v('notes'),
    };
    if (p.end <= p.start) {
      toast('The end has to be after the start');
      return;
    }
    const ex = p.id && (data.shifts || []).find((x) => x.id === p.id);
    if (ex) Object.assign(ex, p, { status: ex.status === 'draft' ? 'draft' : 'changed' });
    else {
      p.cid = 'tmp' + Date.now() + Math.random().toString(36).slice(2, 5);
      data.shifts.push(Object.assign({}, p, { id: p.cid, status: 'draft' }));
    }
    data.shifts.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    // another shift: same day, times and position, pick the next person
    sheet = again && !p.id ? { kind: 'shift', date: p.date, start: p.start, end: p.end, position: p.position } : null;
    if (sheet) freshForm();
    render();
    if (sheet) toast('Shift added · pick the next person');
    // Repeat (roastery): the same shift in the weeks after, as drafts too
    const reps = p.id || !f.elements.namedItem('rep') ? 1 : Number(v('rep')) || 1;
    for (let i = 1; i < reps; i++) {
      const q = Object.assign({}, p, { date: plus(p.date, i * 7), cid: p.cid + 'r' + i });
      data.shifts.push(Object.assign({}, q, { id: q.cid, status: 'draft' }));
      act('saveShift', q);
    }
    act('saveShift', p).then((r) => {
      if (r) toast(p.id ? 'Shift saved' : reps > 1 ? reps + ' shifts added' : 'Shift added');
    });
    return;
  }
  if (kind === 'trainnew') {
    const name = v('who') === '*' ? v('other') : v('who');
    if (!name) {
      toast('Pick the trainee');
      return;
    }
    const tmp = {
      id: 'tmp' + Date.now(),
      name,
      trainer: v('trainer'),
      started: v('started') || T(),
      status: 'In training',
      score: '',
      watch: '',
      done: {},
    };
    data.training = TR();
    data.training.active = data.training.active.concat(tmp);
    sheet = null;
    trainSel = '';
    render();
    act('trainStart', { name, trainer: v('trainer'), started: v('started') }).then((r) => {
      if (r && r.result && r.result.id) {
        trainSel = r.result.id;
        render();
      }
    });
    return;
  }
  if (kind === 'recipe') {
    if (!v('name')) {
      toast('Give the recipe a name');
      return;
    }
    const id = f.dataset.id,
      old = id !== 'new' && recById(id),
      typ = (f.querySelector('input[name=type]:checked') || {}).value || 'Drink',
      lines = (n) =>
        v(n)
          .split('\n')
          .map((l) => l.replace(/^\s*(?:[-•*·]|\d+[.)])\s+/, '').trim())
          .filter(Boolean);
    const p = {
      id: old ? id : '',
      orig: old ? old.name : '',
      name: v('name'),
      type: typ,
      cat: v('cat'),
      size: v('size'),
      serve: v('serve'),
      keeps: v('keeps'),
      ing: lines('ing').join('\n'),
      steps: lines('steps').join('\n'),
      notes: v('notes'),
      tier: v('tier'),
      cogs: v('cogs'),
    };
    if (old) p.order = v('order');
    // show it straight away; the save brings back the sheet's copy
    const shown = Object.assign({}, old || { id: 'tmp' + Date.now(), order: 9999, hidden: false }, {
      name: p.name,
      type: p.type,
      cat: p.cat,
      size: p.size,
      serve: p.serve,
      keeps: p.keeps,
      ing: lines('ing'),
      steps: lines('steps'),
      notes: p.notes,
      tier: p.tier,
      cogs: p.cogs,
    });
    data.recipes = old ? RECIPES().map((y) => (y.id === id ? shown : y)) : RECIPES().concat(shown);
    recKind = typ;
    if (again && !old) {
      recEdit = 'new'; // a blank form for the next one, same type and category
      recSel = '';
      recNextCat = p.cat;
      freshForm();
      window.scrollTo(0, 0);
      render();
      act('saveRecipe', p).then((r) => {
        if (r && r.result && r.result.id) toast('“' + p.name + '” added · add the next one');
      });
      return;
    }
    recNextCat = '';
    recEdit = '';
    recSel = shown.id;
    window.scrollTo(0, 0);
    render();
    act('saveRecipe', p).then((r) => {
      if (r && r.result && r.result.id) {
        if (!recEdit && isRecView() && (recSel === shown.id || !recSel)) recSel = r.result.id; // open the saved recipe
        toast(old ? 'Recipe saved' : 'Recipe added');
        render();
      }
    });
    return;
  }
  if (kind === 'ackprof') {
    if (!sheet || sheet.kind !== 'ackprof' || sheet.busy) return;
    const P = ackPerson(sheet.who),
      raise = v('raise') === '1' && ackRaiseOk(P),
      wage = raise ? v('wage').replace(/[$,\s]/g, '') : '',
      tell = v('tell') === '1' && !!v('dm'),
      announce = v('announce') === '1';
    if (raise && !(Number(wage) > 0)) return toast('Put the new hourly wage, like 16.50');
    if (raise && P.wage && Number(wage) < P.wage) return toast("That's lower than their wage now");
    if (announce && !v('title')) return toast('Give the announcement a title');
    const parts = [raise ? 'set ' + P.first + "'s wage to " + money(Number(wage), true) + '/hr' : '', tell ? 'message ' + P.first : '', announce ? 'announce it to the team' : ''].filter(Boolean);
    if (parts.length && !confirm('Acknowledge ' + P.name + "'s Level II and " + parts.join(', ').replace(/, ([^,]*)$/, ' and $1') + '?')) return;
    const dmLive = tell && !!LIVE && !!P.id && !!data.meId;
    sheet.busy = true;
    render();
    try {
      const r = await trCall('ackProf', { who: P.name, note: v('note'), wage: raise ? wage : undefined, announce: announce ? '1' : '', title: v('title'), message: v('message'), push: tell && !dmLive ? '1' : '', note2: tell && !dmLive ? v('dm') : '' });
      let dmFail = '';
      if (dmLive)
        try {
          await LIVE.ask({ t: 'send', ch: 'dm-' + [data.meId, P.id].sort().join('-'), text: v('dm'), photo: '', reply: '', tmp: 'tmp' });
        } catch (err) {
          dmFail = err.message || 'the message didn\'t send';
        }
      if (r && r.raised) {
        const u = (data.users || []).find((x) => x.id === P.id);
        if (u) u.wage = r.wage;
      }
      sheet = null;
      TRN.dash = null;
      Object.assign(LVP, { at: 0, who: '' }); // Levels reads their new level
      toast(dmFail ? 'Acknowledged – but the message to ' + P.first + " didn't send (" + dmFail + ')' : 'Acknowledged' + (r && r.raised ? ' · raise set' : '') + (tell ? ' · ' + P.first + ' told' : '') + (r && r.announced ? ' · announced' : ''));
    } catch (err) {
      sheet.busy = false;
      toast(err.message);
    }
    render();
    return;
  }
  if (kind === 'trainnote') {
    const t = TR().active.find((x) => x.id === trainSel),
      sk = sheet.skill;
    if (t && t.done[sk]) t.done[sk].note = v('note');
    sheet = null;
    render();
    if (t) act('trainCheck', { id: t.id, skill: sk, done: '1', note: v('note') });
    return;
  }
  if (kind === 'trainedit') {
    const t = TR().active.find((x) => x.id === trainSel);
    if (!t) return;
    if (v('score') !== '' && !(Number(v('score')) >= 0 && Number(v('score')) <= 15)) {
      toast('The test score is out of 15');
      return;
    }
    Object.assign(t, {
      trainer: v('trainer'),
      started: v('started') || t.started,
      score: v('score'),
      watch: v('watch'),
    });
    render();
    act('trainEdit', { id: t.id, trainer: t.trainer, started: t.started, score: t.score, watch: t.watch }).then((r) => {
      if (r) toast('Saved');
    });
    return;
  }
  if (kind === 'testacc') {
    const t = (tdata.tests || []).find((x) => x.name === sheet.test);
    if (!t) return;
    const allow = [],
      block = [];
    [...f.elements].forEach((el) => {
      if (!el.name || el.name.indexOf('p:') !== 0) return;
      const n = el.name.slice(2);
      if (el.value === 'allow') allow.push(n);
      if (el.value === 'block') block.push(n);
    });
    Object.assign(t, { who: v('who'), need: v('need'), allow, block });
    sheet = null;
    render();
    act('testAccess', { test: t.name, who: t.who, need: t.need, allow, block }).then((r) => {
      if (r) {
        toast('Saved');
        tAt = 0;
        loadTests();
      }
    });
    return;
  }
  if (kind === 'publish') {
    const notify = f.elements.namedItem('notify').checked ? '1' : '0';
    sheet = null;
    const to = plus(week, 6),
      inWk = (x) => x.date >= week && x.date <= to;
    data.shifts = (data.shifts || []).filter((x) => !(inWk(x) && x.status === 'removed'));
    data.shifts.forEach((x) => {
      if (inWk(x) && (x.status === 'draft' || x.status === 'changed')) {
        x.status = 'published';
        delete x.was;
      }
    });
    data.unpublished = data.shifts.filter((x) => x.status === 'draft' || x.status === 'changed' || x.status === 'removed').length;
    render();
    toast(notify === '1' ? 'Published · emailing the team…' : 'Published');
    act('publish', { from: week, to, notify }).then((r) => {
      if (r && r.result && notify === '1') toast('Emailed ' + r.result.emailed + (r.result.noEmail.length ? ' · no email: ' + r.result.noEmail.map(first).join(', ') : ''));
    });
    return;
  }
  if (kind === 'prep') {
    if (!v('item')) {
      toast('What needs prepping?');
      return;
    }
    const notify = f.elements.namedItem('notify').checked ? '1' : '0';
    (data.prep = data.prep || []).unshift({
      id: 'tmp' + Date.now(),
      item: v('item'),
      details: v('details'),
      label: 'Sending…',
      for: [],
      by: data.me.name,
      at: new Date().toISOString(),
      doneAt: '',
      recipe: (recipeFor('', v('item')) || {}).name || '',
      mine: false,
    });
    render();
    const rec = recipeFor('', v('item'));
    act('addPrep', {
      item: v('item'),
      details: v('details'),
      when: v('when'),
      notify,
      recipe: rec ? rec.name : '',
    }).then((r) => {
      if (r && r.result) {
        const x = r.result;
        toast(
          x.names.length
            ? 'Sent to ' + x.label + ' · ' + x.names.map(first).join(', ') + ''
            : 'Added – nobody is scheduled for that shift yet'
        );
      }
    });
    f.reset();
    return;
  }
  if (kind === 'punch') {
    const p = {
      id: (sheet && sheet.id) || '',
      name: v('name'),
      date: v('date'),
      in: v('in'),
      out: v('out'),
      note: v('note'),
    };
    if (f.elements.namedItem('type')) p.type = v('type');
    sheet = again && !p.id ? { kind: 'punch', id: '', date: p.date, name: p.name, start: '', end: '' } : null;
    if (sheet) {
      freshForm();
      render();
      toast('Punch saved · add the next one');
    }
    act('savePunch', p).then((r) => {
      if (r) toast('Saved');
    });
    return;
  }
  if (kind === 'reminders') {
    const mode = (f.querySelector('input[name=mode]:checked') || {}).value || '';
    const em = f.elements.namedItem('email') ? v('email') : data.me.email || '',
      push = data.reminders && data.reminders.by === 'push';
    const pick = (n) => (f.elements.namedItem(n) ? f.elements.namedItem(n).value : undefined);
    const night = pick('night'),
      morning = pick('morning'),
      before = Number(pick('before')) || 0;
    data.me.reminders = mode;
    data.me.remind = { night, morning, before };
    act('myReminders', { email: em, mode, night, morning, before }).then((r) => {
      if (r)
        toast(
          mode === 'Off'
            ? 'Reminders off'
            : push
              ? pushOn_()
                ? 'Saved'
                : 'Saved – turn on notifications to get them'
              : em
                ? 'Saved'
                : 'Saved – add an email to get them'
        );
    });
    return;
  }
  if (kind === 'reqedit') {
    const q = (data.requests || []).find((x) => x.id === sheet.id);
    if (!q) {
      sheet = null;
      render();
      return;
    }
    const until = q.type === 'Time off' && v('until') && v('until') !== v('date') ? v('until') : '';
    if (!v('date')) {
      toast('Pick a date');
      return;
    }
    if (until && until < v('date')) {
      toast('The last day is before the first day');
      return;
    }
    const again = q.status === 'Approved' && q.from === data.me.name && !mgr();
    Object.assign(q, { date: v('date'), until, details: v('details') });
    if (again) q.status = 'Pending';
    sheet = null;
    render();
    act('editRequest', { id: q.id, date: q.date, until, details: q.details }).then((r) => {
      if (r) toast(again ? 'Saved – sent to a manager to approve again' : 'Saved');
    });
    return;
  }
  if (kind === 'availedit') {
    const isNew = !sheet.id,
      a = isNew ? null : (data.availability || []).find((x) => x.id === sheet.id);
    if (!isNew && !a) {
      sheet = null;
      render();
      return;
    }
    const day = v('day') === 'date' ? v('date') : v('day');
    if (!day) {
      toast('Pick a date');
      return;
    }
    const part = v('span') === 'part',
      from = part ? v('from') : '',
      to = part ? v('to') : '';
    if (part && (!from || !to)) {
      toast(from ? 'Pick when it ends' : 'Pick when it starts and ends');
      return;
    }
    if (part && to <= from) {
      toast('The end time is before the start time');
      return;
    }
    sheet = again && isNew ? { kind: 'availedit', id: '' } : null;
    if (isNew) {
      if (sheet) {
        freshForm();
        toast('Added · add the next one');
      }
      (data.availability = data.availability || []).push({
        id: 'tmp' + Date.now(),
        name: data.me.name,
        day,
        from,
        to,
        note: v('note'),
      });
      render();
      act('addAvail', { day, from, to, note: v('note') }).then((r) => {
        if (r) toast('Added');
      });
      return;
    }
    Object.assign(a, { day, from, to, note: v('note') });
    render();
    act('editAvail', { id: a.id, day, from, to, note: a.note }).then((r) => {
      if (r) toast('Saved');
    });
    return;
  }
  if (kind === 'avail') {
    const day = v('day') === 'date' ? v('date') : v('day');
    if (!day) {
      toast('Pick a date');
      return;
    }
    (data.availability = data.availability || []).push({
      id: 'tmp' + Date.now(),
      name: data.me.name,
      day,
      from: v('from'),
      to: v('to'),
      note: v('note'),
    });
    render();
    act('addAvail', { day, from: v('from'), to: v('to'), note: v('note') }).then((r) => {
      if (r) toast('Added');
    });
    f.reset();
    return;
  }
  if (kind === 'editchat') {
    const c = curChat();
    if (!c) {
      sheet = null;
      render();
      return;
    }
    if (!v('name')) {
      toast('Give it a name');
      return;
    }
    const p = { id: c.id, name: v('name') };
    if (c.kind === 'group') {
      const m = [...f.querySelectorAll('input[name=m]:checked')].map((x) => x.value);
      if (!m.length) {
        toast('Pick at least one other person');
        return;
      }
      p.members = m.concat(data.meId).join(',');
    } else p.who = v('who');
    c.name = p.name;
    if (p.who) c.who = p.who;
    sheet = null;
    render();
    if (LIVE) {
      LIVE.ask(Object.assign({ t: 'editch' }, p)).then(
        () => toast('Saved'),
        (e) => {
          toast(e.message);
          LIVE.send({ t: 'list' });
        }
      );
      return;
    }
    act('editChannel', p).then((r) => {
      if (r) {
        toast('Saved');
        if (chat.open === c.id) openChat(c.id);
      }
    });
    return;
  }
  if (kind === 'group') {
    const members = [...f.querySelectorAll('input[name=m]:checked')].map((x) => x.value).join(',');
    sheet = null;
    if (LIVE) {
      render();
      liveMake({ kind: 'group', name: v('name'), members }, 'Group made');
      return;
    }
    act('newChannel', { kind: 'group', name: v('name'), members }).then((r) => {
      if (r) toast('Group made');
    });
    return;
  }
  if (kind === 'channel') {
    sheet = null;
    if (LIVE) {
      render();
      liveMake({ kind: 'channel', name: v('name'), who: v('who') }, 'Channel made');
      return;
    }
    act('newChannel', { kind: 'channel', name: v('name'), who: v('who') }).then((r) => {
      if (r) toast('Channel made');
    });
    return;
  }
  if (kind === 'announce') {
    if (!v('title')) {
      toast('Add a title');
      return;
    }
    (data.announcements = data.announcements || []).unshift({
      id: 'tmp' + Date.now(),
      title: v('title'),
      message: f.elements.namedItem('message').value,
      pinned: v('pinned') === '1',
      mustAck: v('mustAck') === '1',
      from: data.me.name,
      posted: new Date().toISOString(),
      read: true,
    });
    render();
    act('announce', {
      title: v('title'),
      message: f.elements.namedItem('message').value,
      pinned: v('pinned'),
      mustAck: v('mustAck'),
    }).then((r) => {
      if (r) toast('Posted');
    });
    f.reset();
    return;
  }
  if (kind === 'request') {
    const until = v('type') === 'Time off' && v('until') && v('until') !== v('date') ? v('until') : '';
    const swapNew = v('type') === 'Swap' && !!f.querySelector('[data-reqwith]');
    if (swapNew && (!v('shift') || !v('withShift'))) {
      toast(!v('shift') ? 'Pick your shift' : 'Pick the shift you want instead');
      return;
    }
    const theirs = swapNew ? (data.shifts || []).find((x) => x.id === v('withShift')) : null;
    reqPre = '';
    if (!v('date')) {
      toast('Pick a date');
      return;
    }
    if (until && until < v('date')) {
      toast('The last day is before the first day');
      return;
    }
    (data.requests = data.requests || []).unshift({
      id: 'tmp' + Date.now(),
      from: data.me.name,
      type: v('type'),
      date: v('date'),
      until,
      details: v('details'),
      status: mgr() && v('type') === 'Time off' ? 'Approved' : 'Pending',
      created: new Date().toISOString(),
      shift: v('type') !== 'Time off' ? v('shift') : '',
      takenBy: theirs ? theirs.name : '',
      withShift: theirs ? theirs.id : '',
    });
    if (phm() && (mgr() || can('swaps'))) PG.requests = 'mine'; // show it in the list
    render();
    act('request', { type: v('type'), date: v('date'), until, details: v('details'), shift: v('type') !== 'Time off' ? v('shift') : '', withShift: swapNew ? v('withShift') : '' }).then((r) => {
      if (r) toast(mgr() && v('type') === 'Time off' ? 'Time off approved' : 'Sent to managers');
    });
    f.reset();
    return;
  }
  if (kind === 'user') {
    if (!v('name')) {
      toast('Add a name');
      return;
    }
    const p = { name: v('name'), role: v('role'), phone: v('phone'), email: v('email'), wage: v('wage') };
    if (f.querySelector('.ctextra'))
      p.extra = [...f.querySelectorAll('input[name=extra]:checked')]
        .map((x) => x.value)
        .concat(v('extraother').split(','))
        .map((x) => x.trim())
        .filter(Boolean)
        .join(', ');
    if (f.dataset.id) {
      editUser = null;
      act('editUser', Object.assign({ id: f.dataset.id }, p)).then((r) => {
        if (r) toast('Saved');
      });
    } else {
      act('addUser', p).then((r) => {
        if (r) {
          justAdded = p.name;
          PG.team = 'people'; // the invite link shows above the list
          render();
          window.scrollTo(0, 0);
        }
      });
      f.reset();
    }
  }
});

/* Desktop Home dashboard: drag the number tiles and the sections to arrange it. Saved on this computer (pt-dash).
   A press only becomes a drag after the pointer moves a few pixels, so tapping a tile or a button still works. */
function dashLayout() {
  try {
    return JSON.parse(load('pt-dash') || '{}') || {};
  } catch (_) {
    return {};
  }
}
let dashDrag = null,
  dashPress = null;
document.addEventListener('pointerdown', (e) => {
  if (!document.body.classList.contains('dash') || !DASH.edit || e.button !== 0) return;
  const el = e.target.closest && e.target.closest('[data-dk]');
  if (!el || e.target.closest('input, textarea, select, a[href], [data-dsize], [data-dfold], [data-dashedit], [data-dxadd], [data-dxdel], [data-dhide], [data-dunhide]')) return;
  dashPress = { el, x: e.clientX, y: e.clientY, id: e.pointerId };
});
document.addEventListener('pointermove', (e) => {
  if (dashPress && !dashDrag) {
    if (Math.abs(e.clientX - dashPress.x) + Math.abs(e.clientY - dashPress.y) < 8) return;
    const el = dashPress.el;
    dashDrag = { el, tile: el.dataset.dk.indexOf('t:') === 0 };
    el.classList.add('lifting');
    document.body.classList.add('dragging');
  }
  if (!dashDrag) return;
  e.preventDefault();
  const { el, tile } = dashDrag,
    x = e.clientX,
    y = e.clientY;
  if (tile) {
    const box = el.parentElement,
      sibs = [...box.querySelectorAll(':scope > [data-dk]')].filter((t) => t !== el);
    const next = sibs.find((t) => {
      const b = t.getBoundingClientRect();
      return y < b.bottom && (y < b.top || x < b.left + b.width / 2);
    });
    if (next) {
      if (el.nextElementSibling !== next) box.insertBefore(el, next);
    } else if (box.lastElementChild !== el) box.appendChild(el);
    return;
  }
  // a section: drop it before or after whichever section the pointer is over
  const grid = el.parentElement,
    over = [...grid.querySelectorAll(':scope > .dsec')].find((t) => {
      if (t === el) return false;
      const r = t.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });
  if (over) {
    const r = over.getBoundingClientRect(),
      after = over.classList.contains('z-f') ? y > r.top + r.height / 2 : x > r.left + r.width / 2;
    const ref = after ? over.nextElementSibling : over;
    if (ref !== el && el.nextElementSibling !== ref) grid.insertBefore(el, ref);
    dashPack();
  } else {
    const last = grid.lastElementChild,
      lr = last && last.getBoundingClientRect();
    if (lr && y > lr.bottom && last !== el) {
      grid.appendChild(el);
      dashPack();
    }
  }
});
function dashPack() {} // sections now come in standard sizes, so nothing to measure
function endDashDrag() {
  dashPress = null;
  if (!dashDrag) return;
  const { el, later } = dashDrag;
  el.classList.remove('lifting');
  document.body.classList.remove('dragging');
  dashDrag = null;
  const tiles = [...document.querySelectorAll('[data-dbox="tiles"] > [data-dk]')].map((t) => t.dataset.dk.slice(2)),
    order = [...document.querySelectorAll('.dgrid > .dsec')].map((t) => t.dataset.dk.slice(2)),
    L = dashLayout(),
    keep = (L.order || []).filter((id) => order.indexOf(id) < 0); // sections that are empty today keep their place for later
  save('pt-dash', JSON.stringify(Object.assign({}, L, { tiles, order: order.concat(keep) })));
  // the click that ends a drag shouldn't also open the tile or button under it
  const stop = (ev) => {
    ev.stopPropagation();
    ev.preventDefault();
  };
  document.addEventListener('click', stop, { capture: true, once: true });
  setTimeout(() => document.removeEventListener('click', stop, { capture: true }), 50);
  lastMainHtml = '';
  render(); // also catches up on any redraw held back while dragging (later)
  return later;
}
document.addEventListener('pointerup', endDashDrag);
/* Standard section sizes on the desktop dashboard (a 4-wide grid of square cells):
   square 1×1, wide 2×1, full 4×1, tall 1×2, heading = collapsed to just its title. */
const DASH_SIZES = [
  ['s', 'Square', '◻'],
  ['w', 'Wide', '▭'],
  ['f', 'Full width', '▬'],
  ['t', 'Tall', '▯'],
  ['h', 'Heading only', '–'],
];
const DASH = { edit: false };
/** Edit mode: every screen in the menu that isn't on the dashboard yet, to add as a tile. Read from the menu itself,
    so it always matches what this person can open. */
function dashScreens() {
  const seen = {},
    out = [];
  document.querySelectorAll('#tabs [data-tab], #tabs [data-more]').forEach((b) => {
    const k = b.dataset.tab ? 'tab:' + b.dataset.tab : 'more:' + b.dataset.more;
    if (seen[k] || /^(tab:(today|more)|more:find)$/.test(k)) return;
    seen[k] = 1;
    const ic = (b.querySelector('.ic') || {}).textContent || '',
      n = [...b.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join('').trim() || b.getAttribute('aria-label') || '';
    if (n) out.push({ k, n, ic: ic.trim() });
  });
  return out;
}
/* ----- Previews: any screen drawn small and read-only – inside its dashboard tile (hovering the side menu opens nothing).
   The real screen function draws it (same data, same permissions), with ids, forms and clicks taken out. ----- */
/* What each screen's tile shows: the information on that screen that matters right now, not its menus or settings. */
function infoPreview(k) {
  const d = data,
    today = T(),
    card = (rows, empty) => `<div class="card">${rows.join('') || `<div class="empty">${empty}</div>`}</div>`,
    line = (b, sub, right) => `<div class="row"><div class="txt"><b>${b}</b>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${right || ''}</div>`,
    key = k.replace(/^(tab|more):/, '');
  try {
    switch (key) {
      case 'chat': {
        const C = (d.channels || []).filter((c) => c.last).sort((a, b) => String((b.last || {}).at).localeCompare(String((a.last || {}).at))).slice(0, 5);
        return card(C.map((c) => line(esc(c.name), (c.last.from === d.me.name ? 'You: ' : c.kind === 'dm' ? '' : esc(first(c.last.from)) + ': ') + esc(c.last.text), `<span class="sub">${shortWhen(c.last.at)}</span>${c.unread ? ` <span class="pill warn">${c.unread}</span>` : ''}`)), 'No messages yet.');
      }
      case 'numbers':
      case 'fin': {
        const S = d.sales && d.sales.days ? d.sales.days.filter((x) => x.net != null) : [],
          wk = S.filter((x) => x.date >= monday(today)).reduce((a, x) => a + Number(x.net || 0), 0),
          lw = S.filter((x) => x.date >= monday(plus(today, -7)) && x.date < monday(today)).reduce((a, x) => a + Number(x.net || 0), 0);
        return (on('sales') ? salesCard() : '') + (S.length ? card([line(money(wk), 'Net sales this week so far' + (lw ? ' · last week ' + money(lw) : ''))], '') : '') + (on('timeclock') ? laborCard() : '');
      }
      case 'schedule': {
        const sh = (d.shifts || []).filter((x) => (x.date === today || x.date === plus(today, 1)) && (typeof notGone !== 'function' || notGone(x))).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
        const day = (dt) => sh.filter((x) => x.date === dt).map((x) => line(esc(x.name), t12(x.start) + '–' + t12(x.end) + (x.position ? ' · ' + esc(x.position) : '')));
        return `<h2>Today</h2>${card(day(today), 'Nobody scheduled.')}<h2>Tomorrow</h2>${card(day(plus(today, 1)), 'Nobody scheduled.')}`;
      }
      case 'lists':
        return card((d.checklists || []).map((c) => line(esc(c.list), `<div class="progress"><i style="width:${c.total ? Math.round((c.done / c.total) * 100) : 0}%"></i></div>`, `<span class="pill ${c.done === c.total && c.total ? 'ok' : 'mute'}">${c.done}/${c.total}</span>`)), 'No lists today.');
      case 'news':
        return card((d.announcements || []).slice(0, 4).map((a) => line(esc(a.title), esc(String(a.message || '').slice(0, 90)), a.read ? '' : '<span class="pill warn">New</span>')), 'No announcements.');
      case 'requests': {
        const R = (d.requests || []).filter((q) => q.status === 'Pending').slice(0, 5);
        return card(R.map((q) => line(esc(q.from) + ' · ' + esc(q.type), esc(shortDay(q.date)) + (q.until ? ' – ' + esc(shortDay(q.until)) : '') + (q.details ? ' · ' + esc(q.details) : ''))), 'Nothing waiting.');
      }
      case 'avail': {
        const A = (d.availability || []).filter((a) => !/^\d{4}-/.test(a.day) || a.day >= today).slice(0, 8);
        return card(A.map((a) => line(esc(a.name), esc(/^\d{4}-/.test(a.day) ? shortDay(a.day) : a.day) + (a.from ? ' ' + t12(a.from) + '–' + t12(a.to) : ' · all day'))), "No times anyone can't work.");
      }
      case 'dialin':
        return dialCard() || card([], 'No dial-ins yet.');
      case 'handoffs':
        return card((d.handoffs || []).slice(0, 3).map((h) => line(esc(first(h.name)) + ' · ' + shortWhen(h.at), esc([h.low && 'Low: ' + h.low, h.issues && 'Issues: ' + h.issues, h.note].filter(Boolean).join(' · ').slice(0, 140)), h.read ? '' : '<span class="pill warn">New</span>')), 'No handoffs in the last day.');
      case 'time': {
        const who = mgrCan('time') ? '' : d.me.name,
          wk = rangeReport(monday(today), plus(monday(today), 6), who || undefined);
        return card(wk.slice(0, 6).map((r) => line(esc(r.name || d.me.name), hrs(r.worked) + ' worked · ' + hrs(r.sched) + ' scheduled this week', r.running ? '<span class="pill ok">In</span>' : '')), 'No hours this week.');
      }
      case 'tests': {
        if (TRN.dash && TRN.dash.team) {
          const T2 = TRN.dash.team,
            n = (c) => T2.filter((x) => x.level.code === c).length;
          return card([line(n('L2P') + ' waiting on a Level II acknowledgment', ''), line(n('T') + ' trainee' + (n('T') === 1 ? '' : 's') + ' · ' + n('L1') + ' Junior Barista' + (n('L1') === 1 ? '' : 's') + ' · ' + ['L2', 'SU', 'GE', 'SP'].reduce((s, c) => s + n(c), 0) + ' Barista and up', ''), line(T2.filter((x) => !x.manual).length + ' manual not signed · ' + T2.filter((x) => x.food && x.food.overdue).length + ' food handler overdue', '')], '');
        }
        const L = d.levels || {},
          me = L[d.me.name];
        return card([me ? line('You: ' + esc(me.label), '') : '', line(Object.keys(L).length + ' people in training records', '')].filter(Boolean), 'Open Training to see progress.');
      }
      case 'mgr': {
        const att = weekReport(monday(today)).reduce((a, r) => ({ late: a.late + (r.lates || 0), no: a.no + (r.noShow || 0) }), { late: 0, no: 0 });
        return card([line((d.requests || []).filter(canDecide).length + ' requests to approve', ''), line(personList().length + ' on the team', ''), d.period ? line('Pay period ' + shortDay(periodOf(today)[0]) + ' – ' + shortDay(periodOf(today)[1]), '') : '', att.late || att.no ? line('This week: ' + [att.late ? att.late + ' late' : '', att.no ? att.no + ' no-show' : ''].filter(Boolean).join(' · '), '') : ''].filter(Boolean), '');
      }
      case 'recipes': {
        const R = d.recipes || [],
          drinks = R.filter((r) => r.type !== 'Prep');
        return card([line(drinks.length + ' drinks · ' + (R.length - drinks.length) + ' prep recipes', '')].concat(drinks.slice(0, 5).map((r) => line(esc(r.name), esc([r.cat, r.size].filter(Boolean).join(' · '))))), 'No recipes yet.');
      }
      case 'tools':
        return card(['Coffee strength calculator', 'Flavor wheel', 'Cupping protocol & scores', 'Drawer calculator'].map((t) => line(t, '')), '');
      default:
        return '';
    }
  } catch (e) {
    return '';
  }
}
const pvBox = (k) => {
  const h = infoPreview(k);
  return h ? `<div class="pv" aria-hidden="true" inert><div class="pvin">${h}</div></div>` : '';
};
function dashAddPicker(L, removed) {
  const have = (L.extra || []).map((x) => x.k),
    list = dashScreens().filter((x) => have.indexOf(x.k) < 0);
  if (!list.length && !removed.length) return '';
  return `<h2 style="margin-top:22px">＋ Add a tile</h2>${
    removed.length ? `<p class="sub" style="margin:0 4px 6px">Removed from Home</p><div class="dadd" style="margin-bottom:12px">${removed.map((x) => `<button type="button" class="dsz" data-dunhide="${esc(x.h)}">↺ <span>${esc(x.n)}</span></button>`).join('')}</div><p class="sub" style="margin:0 4px 6px">Other screens</p>` : ''
  }<div class="dadd">${list.map((x) => `<button type="button" class="dsz" data-dxadd="${esc(x.k)}" data-dxn="${esc(x.n)}" data-dxic="${esc(x.ic)}">${esc(x.ic)} <span>${esc(x.n)}</span></button>`).join('')}</div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-dhide], [data-dunhide]');
  if (!b || !DASH.edit) return;
  e.stopPropagation();
  dashSave((L) => {
    const k = b.dataset.dhide || b.dataset.dunhide;
    L.hidden = (L.hidden || []).filter((h) => h !== k).concat(b.dataset.dhide ? [k] : []);
  });
});
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-dxadd], [data-dxdel]');
  if (!b || !DASH.edit) return;
  e.stopPropagation();
  dashSave((L) => {
    L.extra = (L.extra || []).filter((x) => x.k !== (b.dataset.dxadd || b.dataset.dxdel));
    if (b.dataset.dxadd) {
      L.extra.push({ k: b.dataset.dxadd, n: b.dataset.dxn, ic: b.dataset.dxic });
      L.order = (L.order || []).filter((id) => id !== 'x-' + b.dataset.dxadd).concat('x-' + b.dataset.dxadd);
    }
  });
});
function dashSize(L, id) {
  const z = (L.z || {})[id];
  if (z) return z;
  const w = (L.w || {})[id]; // layouts saved before sizes: 1/3, 2/3, full
  return w === 3 ? 'f' : w === 2 ? 'w' : id === 'work' || id === 'foryou' ? 't' : 's';
}
function dashSave(fn) {
  const L = dashLayout();
  if (!L.order) L.order = [...document.querySelectorAll('.dgrid > .dsec')].map((t) => t.dataset.dk.slice(2));
  fn(L);
  save('pt-dash', JSON.stringify(L));
  lastMainHtml = '';
  render();
}
document.addEventListener('click', (e) => {
  const t = e.target.closest && e.target.closest('[data-dsize], [data-dfold], [data-dashedit]');
  if (!t || !document.body.classList.contains('dash')) return;
  e.stopPropagation();
  if (t.dataset.dashedit !== undefined) {
    DASH.edit = !DASH.edit;
    lastMainHtml = '';
    return render();
  }
  const id = t.dataset.dfor || t.dataset.dfold;
  dashSave((L) => {
    L.z = Object.assign({}, L.z);
    L.open = Object.assign({}, L.open);
    const cur = dashSize(L, id);
    if (t.dataset.dsize) {
      if (t.dataset.dsize === 'h' && cur !== 'h') L.open[id] = cur;
      L.z[id] = t.dataset.dsize;
    } else L.z[id] = cur === 'h' ? L.open[id] || 's' : 'h'; // the ▾ / ▸ on a heading: collapse, or open back to the size it had
    if (cur !== 'h' && L.z[id] === 'h') L.open[id] = cur;
  });
});
document.addEventListener('pointercancel', endDashDrag);
document.addEventListener('click', (e) => {
  if (!(e.target.closest && e.target.closest('[data-dashreset]'))) return;
  save('pt-dash', null);
  render();
});
/* drag ⠿ to reorder people (works with mouse and touch) */
let rowDrag = null;
document.addEventListener('pointerdown', (e) => {
  const h = e.target.closest && e.target.closest('[data-rowdrag]');
  if (!h || !mgr()) return;
  const row = h.closest('[data-rid]'),
    box = row && row.closest('[data-reorder]');
  if (!box) return;
  e.preventDefault();
  try {
    h.setPointerCapture(e.pointerId);
  } catch (_) {}
  rowDrag = { row, box, before: [...box.querySelectorAll(':scope > [data-rid]')].map((x) => x.dataset.rid).join(',') };
  row.classList.add('lifting');
});
document.addEventListener('pointermove', (e) => {
  if (!rowDrag) return;
  e.preventDefault();
  const { row, box } = rowDrag,
    y = e.clientY,
    sibs = [...box.querySelectorAll(':scope > [data-rid]')].filter((x) => x !== row);
  const next = sibs.find((x) => {
    const b = x.getBoundingClientRect();
    return y < b.top + b.height / 2;
  });
  if (next) {
    if (row.nextElementSibling !== next) box.insertBefore(row, next);
  } else {
    const last = sibs[sibs.length - 1];
    if (last && last.nextElementSibling !== row) last.after(row);
  }
});
const endRowDrag = () => {
  if (!rowDrag) return;
  const { row, box, before, later } = rowDrag;
  row.classList.remove('lifting');
  const ids = [...box.querySelectorAll(':scope > [data-rid]')].map((x) => x.dataset.rid);
  rowDrag = null;
  if (ids.join(',') !== before) {
    // Keep people not shown here (e.g. hidden ones off the grid) after the ones that were dragged.
    const all = lineup().map((u) => u.id),
      full = ids.concat(all.filter((id) => ids.indexOf(id) < 0));
    full.forEach((id, k) => {
      const u = (data.users || []).find((x) => x.id === id);
      if (u) u.order = k + 1;
    });
    render();
    act('scheduleOrder', { ids: full.join(',') });
  } else if (later) render();
};
document.addEventListener('pointerup', endRowDrag);
document.addEventListener('pointercancel', endRowDrag);

let dragId = '';
document.addEventListener('dragstart', (e) => {
  const c = e.target.closest && e.target.closest('[data-drag]');
  if (!c) return;
  dragId = c.dataset.drag;
  e.dataTransfer.effectAllowed = 'copyMove';
  e.dataTransfer.setData('text/plain', dragId);
  c.classList.add('dragging');
});
document.addEventListener('dragend', (e) => {
  dragId = '';
  document.querySelectorAll('.dragging,.drop').forEach((x) => x.classList.remove('dragging', 'drop'));
});
document.addEventListener('dragover', (e) => {
  const td = dragId && e.target.closest && e.target.closest('[data-cell]');
  if (!td) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = e.altKey ? 'copy' : 'move';
  document.querySelectorAll('.drop').forEach((x) => x !== td && x.classList.remove('drop'));
  td.classList.add('drop');
});
document.addEventListener('drop', (e) => {
  const td = dragId && e.target.closest && e.target.closest('[data-cell]');
  if (!td) return;
  e.preventDefault();
  const s = (data.shifts || []).find((x) => x.id === dragId);
  dragId = '';
  if (!s) return;
  const [name, date] = td.dataset.cell.split('|'),
    copy = e.altKey;
  if (!copy && name === s.name && date === s.date) return render();
  const p = { id: copy ? '' : s.id, name, date, start: s.start, end: s.end, position: s.position, notes: s.notes };
  if (copy) {
    p.cid = 'tmp' + Date.now() + Math.random().toString(36).slice(2, 5);
    data.shifts.push(Object.assign({}, s, { id: p.cid, name, date, status: 'draft' }));
  } else
    Object.assign(s, {
      name,
      date,
      status: s.status === 'draft' ? 'draft' : 'changed',
      was:
        s.was ||
        (s.status === 'published' || !s.status ? { date: s.date, start: s.start, end: s.end, name: s.name } : s.was),
    });
  render();
  act('saveShift', p).then((r) => {
    if (r)
      toast(
        copy ? 'Copied to ' + first(name) + ', ' + shortDay(date) : 'Moved to ' + first(name) + ', ' + shortDay(date)
      );
  });
});
WIDE.addEventListener &&
  WIDE.addEventListener('change', () => {
    if (data) render();
  });
const typing = () => {
  const a = document.activeElement;
  return (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || !!runner;
};
document.addEventListener('visibilitychange', () => {
  if (LIVE && chat.open && tab === 'chat' && document.hidden) LIVE.send({ t: 'close' });
  if (document.hidden || !TOKEN) return;
  unstick();
  pullTicks();
  cfSend();
  if (chat.open && tab === 'chat') openChat(chat.open);
  else if (!pending && !typing() && !sheet) refresh();
});
setInterval(() => {
  if (!document.hidden && TOKEN && !pending && !typing() && !sheet && !viewer && !chat.open) refresh();
}, 90000);
window.addEventListener('online', () => {
  unstick();
  if (queue.length) flush();
  cfSend();
  if (TOKEN) refresh();
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted && TOKEN) {
    unstick();
    refresh();
  }
}); // reopened from the phone's app switcher
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvt = e;
  if (!TOKEN) render();
});
if ('serviceWorker' in navigator && location.protocol === 'https:')
  navigator.serviceWorker.register(window.PT_SW || 'sw.js').catch(() => {});

if (theme() !== 'auto') setTheme(theme());
let pendingGo = new URLSearchParams(location.search).get('go') || '';
if (pendingGo) history.replaceState(null, '', location.pathname);
if ('serviceWorker' in navigator)
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data && e.data.go !== undefined) goTo(e.data.go);
  });
if (invite && TOKEN) {
  invite = null;
  history.replaceState(null, '', location.pathname + location.search);
  setTimeout(() => toast('That invite link is for someone new – sign out first to use it on this phone'), 600);
} else if (invite) loadInvite();
render();
if (TOKEN) refresh();

/* The logo at the top goes home (Today, or the shop iPad's home screen). The location switcher next to it keeps working. */
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('#top .brand');
  if (!b || e.target.closest('.locbtn') || !TOKEN || !data) return;
  if (shop()) return kioskHome();
  sheet = null;
  viewer = null;
  editUser = null;
  moreView = '';
  stopChat();
  tab = 'today';
  save('pt-tab', tab);
  window.scrollTo(0, 0);
  render();
});
(() => {
  const b = document.querySelector('#top .brand');
  if (b) {
    b.title = 'Home';
    b.style.cursor = 'pointer';
  }
})();
