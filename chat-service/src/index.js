/**
 * team-chat – live messages for the Peregrine Team app and Bellah Family HQ.
 *
 * Each app is a "space" (family, peregrine, westcliffe) with its own Durable Object and SQLite database:
 * channels, groups and private messages, read marks, who-has-read, search, photos (R2).
 * Apps connect over a WebSocket and get every change within a second.
 *
 * Trust: the app's Google Sheet (Apps Script) signs a short-lived chat pass ("ticket") for each signed-in
 * person, and pushes the list of people + roles ("roster") here, signed with the same per-space secret.
 * Notifications go back out through the sheet (it knows everyone's notification settings and phones).
 */
const SPACES = { family: 'SECRET_FAMILY', peregrine: 'SECRET_PEREGRINE', westcliffe: 'SECRET_WESTCLIFFE', roastery: 'SECRET_ROASTERY' };
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'content-type,x-sig',
};
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', ...CORS } });
const enc = new TextEncoder();
const b64u = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
async function hmac(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}
/** ticket = base64url(json) + "." + base64url(HMAC-SHA256(secret, base64url(json))) */
async function readTicket(env, space, t) {
  const secret = env[SPACES[space]];
  if (!secret || !t) return null;
  const [body, sig] = String(t).split('.');
  if (!body || !sig) return null;
  if (!same(await hmac(secret, body), sig)) return null;
  let p;
  try {
    p = JSON.parse(atob(body.replace(/-/g, '+').replace(/_/g, '/')));
  } catch (_) {
    return null;
  }
  if (p.s !== space || !p.u || !(p.e > Date.now() / 1000)) return null;
  return p;
}

/** Sends a stored photo or PDF back (R2 when it's switched on, otherwise the space's own database). */
async function serveAttachment(env, stub, space, { key, file }, cc) {
  const cache = { 'cache-control': cc, ...CORS };
  if (file)
    cache['content-disposition'] =
      'inline; filename="' +
      String(file).replace(/[^\w .()-]/g, '_') +
      "\"; filename*=UTF-8''" +
      encodeURIComponent(file);
  if (!env.PHOTOS) {
    const p = await stub.fetch(
      new Request('https://do/photoget?key=' + encodeURIComponent(key), { headers: { 'x-space': space } })
    );
    return new Response(p.body, {
      status: p.status,
      headers: { 'content-type': p.headers.get('content-type') || 'application/json', ...(p.ok ? cache : CORS) },
    });
  }
  const obj = await env.PHOTOS.get(key);
  if (!obj) return json({ error: 'That file has expired' }, 404);
  return new Response(obj.body, {
    headers: { 'content-type': (obj.httpMetadata && obj.httpMetadata.contentType) || 'image/jpeg', ...cache },
  });
}
export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url),
      m = url.pathname.match(/^\/s\/(family|peregrine|westcliffe|roastery)\/(ws|roster|system|photo|dlv|file)(?:\/([\w.-]+))?$/);
    if (url.pathname === '/' || url.pathname === '/health') return json({ ok: true, service: 'team-chat' });
    if (!m) return json({ error: 'not found' }, 404);
    const [, space, what, arg] = m,
      secret = env[SPACES[space]];
    if (!secret) return json({ error: 'This space has no secret set yet' }, 503);
    const stub = env.SPACE.get(env.SPACE.idFromName(space));
    // signed calls from the sheet
    if (what === 'roster' || what === 'system') {
      const body = await req.text();
      const want = await hmac(secret, body),
        got = req.headers.get('x-sig') || '';
      if (!same(want, got)) {
        console.log(
          JSON.stringify({
            refused: what,
            space,
            reason: got ? "signature mismatch (check the sheet's Chat service secret)" : 'no signature',
          })
        );
        return json({ error: 'bad signature' }, 401);
      }
      return stub.fetch(new Request('https://do/' + what, { method: 'POST', body, headers: { 'x-space': space } }));
    }
    // a PDF link handed out to someone who can see it: just that one file, for 6 hours, no sign-in needed (so it opens in any viewer)
    if (what === 'file' && arg) {
      const e = Number(url.searchParams.get('e')) || 0;
      if (
        !(e > Date.now() / 1000) ||
        !same(await hmac(secret, 'file.' + space + '.' + arg + '.' + e), String(url.searchParams.get('s') || ''))
      )
        return json({ error: 'That link has expired – open the file from the chat again' }, 403);
      const r = await stub.fetch(
        new Request('https://do/filekey?id=' + encodeURIComponent(arg), { headers: { 'x-space': space } })
      );
      if (!r.ok) return r;
      return serveAttachment(env, stub, space, await r.json(), 'private, max-age=21600');
    }
    const who = await readTicket(env, space, url.searchParams.get('t'));
    if (!who) {
      const t = String(url.searchParams.get('t') || '');
      console.log(JSON.stringify({ refused: what, space, ticketLen: t.length, parts: t.split('.').length }));
      return json({ error: 'expired' }, 401);
    }
    const hdr = { 'x-space': space, 'x-who': JSON.stringify(who) };
    if (what === 'dlv' && req.method === 'POST') {
      // the phone got the notification: "Delivered"
      const b = await req.json().catch(() => ({}));
      return stub.fetch(
        new Request('https://do/dlv', {
          method: 'POST',
          body: JSON.stringify({ ch: String(b.ch || '') }),
          headers: hdr,
        })
      );
    }
    if (what === 'ws') {
      if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'expected a WebSocket' }, 426);
      return stub.fetch(new Request('https://do/ws', { headers: { ...hdr, upgrade: 'websocket' } }));
    }
    if (what === 'photo' && req.method === 'POST') {
      // upload first, then send the message with the returned key
      const type = req.headers.get('content-type') || '';
      const pdf = type === 'application/pdf'; // PDFs ride the same route as photos (up to 10 MB)
      if (!pdf && !/^image\/(jpeg|png|webp)$/.test(type))
        return json({ error: "That photo couldn't be read – try another" }, 400);
      const bytes = await req.arrayBuffer();
      if (bytes.byteLength > (pdf ? 10 : env.PHOTOS ? 5 : 1.9) * 1024 * 1024)
        return json({ error: pdf ? 'That PDF is too big – 10 MB at most' : 'That photo is too big' }, 413);
      if (pdf && new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-')
        return json({ error: "That file isn't a PDF" }, 400);
      const key = space + '/' + who.u + '/' + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
      if (env.PHOTOS)
        await env.PHOTOS.put(key, bytes, { httpMetadata: { contentType: type } }); // R2 when it's switched on
      else {
        const r = await stub.fetch(
          new Request('https://do/photoput', {
            method: 'POST',
            body: bytes,
            headers: { ...hdr, 'x-key': key, 'content-type': type },
          })
        );
        if (!r.ok) return r;
      }
      return json({ ok: true, key });
    }
    if (what === 'photo' && arg) {
      // a message's photo, only for people who can see that conversation
      const r = await stub.fetch(new Request('https://do/photo?id=' + encodeURIComponent(arg), { headers: hdr }));
      if (!r.ok) return r;
      const att = await r.json();
      if (url.searchParams.get('link')) {
        // a 6-hour link to just this file (PDFs open in the phone's own viewer)
        const e = Math.floor(Date.now() / 1000) + 21600,
          s = await hmac(secret, 'file.' + space + '.' + arg + '.' + e);
        return json({
          ok: true,
          exp: e,
          url: url.origin + '/s/' + space + '/file/' + encodeURIComponent(arg) + '?e=' + e + '&s=' + s,
        });
      }
      return serveAttachment(env, stub, space, att, 'private, max-age=31536000, immutable');
    }
    return json({ error: 'not found' }, 404);
  },
};

const MAX_HISTORY = 150;
const PART = 1572864; // 1.5 MB: SQLite rows top out at 2 MB
export class Space {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.sql = ctx.storage.sql;
    this.sql
      .exec(`CREATE TABLE IF NOT EXISTS people (id TEXT PRIMARY KEY, name TEXT, tier INTEGER, ro INTEGER, active INTEGER);
      CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS channels (id TEXT PRIMARY KEY, name TEXT, kind TEXT, members TEXT, who INTEGER, by TEXT, created INTEGER);
      CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, ch TEXT, uid TEXT, name TEXT, at INTEGER, text TEXT, photo TEXT, reply TEXT);
      CREATE INDEX IF NOT EXISTS messages_ch_at ON messages (ch, at);
      CREATE TABLE IF NOT EXISTS acks (mid TEXT, uid TEXT, PRIMARY KEY (mid, uid));
      CREATE TABLE IF NOT EXISTS reads (uid TEXT, ch TEXT, at INTEGER, PRIMARY KEY (uid, ch));
      CREATE TABLE IF NOT EXISTS dlv (uid TEXT, ch TEXT, at INTEGER, PRIMARY KEY (uid, ch));
      CREATE TABLE IF NOT EXISTS photos (key TEXT PRIMARY KEY, type TEXT, data BLOB, at INTEGER);`);
    if (!this.one("SELECT 1 AS x FROM pragma_table_info('messages') WHERE name = 'file'"))
      this.sql.exec('ALTER TABLE messages ADD COLUMN file TEXT'); // PDFs: the file's name
    if (!this.one("SELECT 1 AS x FROM pragma_table_info('people') WHERE name = 'kiosk'"))
      this.sql.exec('ALTER TABLE people ADD COLUMN kiosk INTEGER'); // a shared shop device: team channels only, no private conversations
    if (!this.one("SELECT 1 AS x FROM pragma_table_info('messages') WHERE name = 'edited'"))
      this.sql.exec('ALTER TABLE messages ADD COLUMN edited INTEGER'); // when the sender last changed the text
    // messages waiting to go out at a set time (text only: photos uploaded but unsent are cleared after a day)
    this.sql.exec(`CREATE TABLE IF NOT EXISTS scheduled (id TEXT PRIMARY KEY, ch TEXT, uid TEXT, name TEXT, at INTEGER, text TEXT, reply TEXT, made INTEGER);
      CREATE INDEX IF NOT EXISTS scheduled_at ON scheduled (at);`);
  }
  /* ---------- small helpers ---------- */
  q(sql, ...a) {
    return [...this.sql.exec(sql, ...a)];
  }
  one(sql, ...a) {
    return this.q(sql, ...a)[0] || null;
  }
  meta(k, d) {
    const r = this.one('SELECT v FROM meta WHERE k = ?', k);
    try {
      return r ? JSON.parse(r.v) : d;
    } catch (_) {
      return d;
    }
  }
  setMeta(k, v) {
    this.sql.exec(
      'INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v',
      k,
      JSON.stringify(v)
    );
  }
  rules() {
    return Object.assign(
      {
        makeChannel: 2,
        editChannel: 2,
        deleteAny: 2,
        deleteOwn: true,
        editOwn: 2, // who may change their own sent messages (managers / organizers)
        whoLabels: { 0: 'Everyone', 2: 'Organizers' },
      },
      this.meta('rules', {})
    );
  }
  person(id) {
    return this.one('SELECT * FROM people WHERE id = ?', id);
  }
  whoLabel(n) {
    const L = this.rules().whoLabels || {};
    return L[n] || L[String(n)] || 'Everyone';
  }
  whoTier(label) {
    const L = this.rules().whoLabels || {};
    const k = Object.keys(L).find((k) => String(L[k]).toLowerCase() === String(label || '').toLowerCase());
    return k ? Number(k) : 0;
  }
  /** The person behind a connection, refreshed from the roster (so a role change or switch-off applies at once). */
  me(who) {
    const p = this.person(who.u);
    return p
      ? { id: p.id, name: p.name, tier: p.tier, ro: !!p.ro, kiosk: !!p.kiosk, active: !!p.active }
      : { id: who.u, name: who.n, tier: Number(who.t) || 0, ro: !!who.ro, kiosk: !!who.k, active: true };
  }
  canSee(me, ch) {
    if (!me.active) return false;
    if (/^dm-/.test(ch)) {
      const ids = ch.split('-').slice(1);
      if (ids.length !== 2 || ids.indexOf(me.id) < 0 || ch !== 'dm-' + ids.slice().sort().join('-')) return false;
      if (me.kiosk || ids.some((x) => this.isKiosk(x))) return false; // nobody messages the shop device privately
      return (
        !!this.one('SELECT 1 FROM messages WHERE ch = ? LIMIT 1', ch) ||
        ids.every((x) => {
          const p = this.person(x);
          return p && p.active;
        })
      );
    }
    const c = this.one('SELECT * FROM channels WHERE id = ?', ch);
    if (!c) return false;
    return c.kind === 'channel'
      ? me.tier >= (c.who || 0)
      : !me.kiosk &&
          String(c.members || '')
            .split(',')
            .indexOf(me.id) >= 0;
  }
  isKiosk(id) {
    return !!this.one('SELECT 1 AS x FROM people WHERE id = ? AND kiosk = 1', id);
  }
  memberIds(ch) {
    if (/^dm-/.test(ch)) return ch.split('-').slice(1);
    const c = this.one('SELECT * FROM channels WHERE id = ?', ch);
    if (!c) return [];
    if (c.kind !== 'channel')
      return String(c.members || '')
        .split(',')
        .filter(Boolean);
    return this.q('SELECT id FROM people WHERE active = 1 AND tier >= ?', c.who || 0).map((r) => r.id);
  }
  /** The conversation list for one person: newest first, with unread counts and the last message. */
  channelsFor(me) {
    const out = [],
      names = {};
    this.q('SELECT id, name FROM people').forEach((p) => {
      names[p.id] = p.name;
    });
    const unread = {};
    this.q(
      `SELECT m.ch AS ch, COUNT(*) AS n FROM messages m LEFT JOIN reads r ON r.uid = ? AND r.ch = m.ch WHERE m.uid != ? AND m.at > COALESCE(r.at, 0) GROUP BY m.ch`,
      me.id,
      me.id
    ).forEach((r) => {
      unread[r.ch] = r.n;
    });
    const last = (ch) => {
      const m = this.one('SELECT name, text, photo, file, at FROM messages WHERE ch = ? ORDER BY at DESC LIMIT 1', ch);
      return m
        ? {
            from: m.name,
            text:
              String(m.text || '').slice(0, 80) ||
              (m.file ? '📄 ' + m.file : m.photo && m.photo !== 'expired' ? '📷 Photo' : ''),
            at: new Date(m.at).toISOString(),
          }
        : null;
    };
    this.q('SELECT * FROM channels ORDER BY created').forEach((c) => {
      if (!this.canSee(me, c.id)) return;
      const ids = String(c.members || '')
        .split(',')
        .filter(Boolean);
      out.push({
        id: c.id,
        name: c.name,
        kind: c.kind,
        who: c.kind === 'channel' ? this.whoLabel(c.who || 0) : '',
        members: c.kind === 'channel' ? [] : ids.map((x) => names[x]).filter(Boolean),
        memberIds: c.kind === 'group' ? ids.filter((x) => names[x]) : [],
        unread: unread[c.id] || 0,
        last: last(c.id),
      });
    });
    this.q(
      "SELECT DISTINCT ch FROM messages WHERE ch LIKE 'dm-%' AND (ch LIKE ? OR ch LIKE ?)",
      '%-' + me.id,
      '%-' + me.id + '-%'
    ).forEach(({ ch }) => {
      if (ch.split('-').indexOf(me.id) < 1) return;
      const other =
        ch
          .split('-')
          .slice(1)
          .find((x) => x !== me.id) || me.id;
      out.push({
        id: ch,
        name: names[other] || 'Former member',
        kind: 'dm',
        who: '',
        members: ch
          .split('-')
          .slice(1)
          .map((x) => names[x])
          .filter(Boolean),
        memberIds: [],
        unread: unread[ch] || 0,
        last: last(ch),
      });
    });
    return out.sort(
      (a, b) =>
        String((b.last || {}).at || '').localeCompare(String((a.last || {}).at || '')) ||
        (a.kind === 'channel' ? -1 : 1)
    );
  }
  shape(m, names) {
    const acks = this.q('SELECT uid FROM acks WHERE mid = ?', m.id)
      .map((r) => r.uid)
      .filter((u) => names[u]);
    let reply = null;
    if (m.reply) {
      const o = this.one('SELECT id, name, text, photo, file FROM messages WHERE id = ?', m.reply);
      reply = o
        ? {
            id: o.id,
            from: o.name,
            text: String(o.text || '').slice(0, 90) || (o.file ? '📄 ' + o.file : ''),
            photo: o.photo && o.photo !== 'expired' && !o.file ? 1 : 0,
          }
        : { id: m.reply, from: '', text: 'Older message', photo: 0 };
    }
    return {
      id: m.id,
      fromId: m.uid,
      from: m.name,
      at: new Date(m.at).toISOString(),
      text: m.text || '',
      photo: m.photo && m.photo !== 'expired' && !m.file ? 1 : 0,
      ...(m.file ? { file: m.file } : {}),
      expired: m.photo === 'expired' ? 1 : 0,
      ...(m.edited ? { edited: new Date(m.edited).toISOString() } : {}),
      reply,
      acks: acks.map((u) => names[u]),
      ackIds: acks,
    };
  }
  names() {
    const n = {};
    this.q('SELECT id, name FROM people').forEach((p) => {
      n[p.id] = p.name;
    });
    return n;
  }
  history(me, ch, find) {
    const names = this.names(),
      total = this.one('SELECT COUNT(*) AS n FROM messages WHERE ch = ?', ch).n;
    let limit = MAX_HISTORY;
    if (find) {
      const f = this.one('SELECT at FROM messages WHERE id = ? AND ch = ?', find, ch);
      if (f) {
        const newer = this.one('SELECT COUNT(*) AS n FROM messages WHERE ch = ? AND at >= ?', ch, f.at).n;
        limit = Math.min(400, Math.max(limit, newer + 20));
      }
    }
    const rows = this.q('SELECT * FROM messages WHERE ch = ? ORDER BY at DESC LIMIT ?', ch, limit).reverse();
    return {
      ch,
      messages: rows.map((m) => this.shape(m, names)),
      seen: this.seen(me, ch),
      dlv: this.dlv(me, ch),
      more: total > rows.length ? 1 : 0,
      scheduled: this.schedFor(me.id, ch),
    };
  }
  /** This person's messages waiting to go out in one conversation, soonest first. */
  schedFor(uid, ch) {
    return this.q('SELECT * FROM scheduled WHERE uid = ? AND ch = ? ORDER BY at', uid, ch).map((s) => ({
      id: s.id,
      at: new Date(s.at).toISOString(),
      text: s.text || '',
      reply: s.reply || '',
    }));
  }
  /** Tell every phone this person has signed in on (their list changed on one of them). */
  schedNotify(uid, ch) {
    const list = this.schedFor(uid, ch);
    this.sockets().forEach(({ ws, a }) => {
      if (a.who.u === uid) this.send(ws, { t: 'sched', ch, list });
    });
  }
  /** The next wake-up: the hourly photo clean-up or the soonest scheduled message, whichever comes first. */
  async armAlarm() {
    const now = Date.now(),
      clean = this.meta('cleanAt', 0) || now + 3600e3,
      n = this.one('SELECT MIN(at) AS at FROM scheduled'),
      want = Math.max(now + 500, Math.min(clean, n && n.at ? n.at : Infinity));
    const cur = await this.ctx.storage.getAlarm();
    if (!cur || cur > want || cur < now) await this.ctx.storage.setAlarm(want);
  }
  /** Puts a message into a conversation and tells everyone; returns the message and the notification to send. */
  post(me, ch, o, skipSid) {
    const replyTo =
      o.replyTo && this.one('SELECT 1 FROM messages WHERE id = ? AND ch = ?', String(o.replyTo), ch)
        ? String(o.replyTo)
        : '';
    const id = 'm' + crypto.randomUUID().replace(/-/g, '').slice(0, 12),
      at = Date.now();
    this.sql.exec(
      'INSERT INTO messages (id, ch, uid, name, at, text, photo, reply, file) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      id,
      ch,
      me.id,
      me.name,
      at,
      o.text || '',
      o.photo || '',
      replyTo,
      o.file || null
    );
    this.markRead(me, ch);
    const m = this.shape(this.one('SELECT * FROM messages WHERE id = ?', id), this.names());
    const got = new Set();
    this.fanout(ch, (them, ta) => {
      if (skipSid && ta.sid === skipSid) return null;
      if (them.id !== me.id) got.add(them.id);
      return { t: 'msg', ch, m };
    });
    this.delivered(ch, [...got]);
    return { m, push: () => this.relayPush(me, ch, o.text || (o.file ? '📄 ' + o.file : ''), !!o.photo && !o.file) };
  }
  /** Sends scheduled messages that are due. Each is taken off the list first, so it can never go out twice. */
  async sendDue() {
    const due = this.q('SELECT * FROM scheduled WHERE at <= ? ORDER BY at LIMIT 50', Date.now() + 1000);
    for (const s of due) {
      this.sql.exec('DELETE FROM scheduled WHERE id = ?', s.id);
      const p = this.person(s.uid);
      const me = p && { id: p.id, name: p.name, tier: p.tier, ro: !!p.ro, kiosk: !!p.kiosk, active: !!p.active };
      if (me && me.active && !me.ro && this.canSee(me, s.ch)) {
        const { push } = this.post(me, s.ch, { text: s.text, replyTo: s.reply });
        try {
          await push();
        } catch (_) {}
      } // someone switched off, or no longer in the conversation: dropped
      this.schedNotify(s.uid, s.ch);
    }
    if (due.length) this.refreshLists();
  }
  seen(me, ch) {
    return this.q(
      'SELECT r.uid AS uid, r.at AS at, p.name AS name FROM reads r JOIN people p ON p.id = r.uid WHERE r.ch = ? AND r.uid != ? AND p.active = 1 AND COALESCE(p.kiosk, 0) = 0',
      ch,
      me.id
    ).map((r) => ({ id: r.uid, name: r.name, at: new Date(r.at).toISOString() }));
  }
  dlv(me, ch) {
    return this.q(
      'SELECT d.uid AS uid, d.at AS at, p.name AS name FROM dlv d JOIN people p ON p.id = d.uid WHERE d.ch = ? AND d.uid != ? AND p.active = 1 AND COALESCE(p.kiosk, 0) = 0',
      ch,
      me.id
    ).map((r) => ({ id: r.uid, name: r.name, at: new Date(r.at).toISOString() }));
  }
  /** "Delivered": the conversation reached these people's app (an open connection, or the next time they open it). */
  delivered(ch, ids) {
    const at = Date.now(),
      names = this.names(),
      kiosk = this.q('SELECT id FROM people WHERE kiosk = 1').map((r) => r.id);
    ids.forEach((u) => {
      this.sql.exec(
        'INSERT INTO dlv (uid, ch, at) VALUES (?, ?, ?) ON CONFLICT(uid, ch) DO UPDATE SET at = excluded.at',
        u,
        ch,
        at
      );
      this.fanout(ch, (them, ta) =>
        ta.who.u !== u && ta.open === ch && kiosk.indexOf(u) < 0
          ? { t: 'dlv', ch, id: u, name: names[u] || '', at: new Date(at).toISOString() }
          : null
      );
    });
  }
  markRead(me, ch) {
    const now = Date.now();
    this.sql.exec(
      'INSERT INTO reads (uid, ch, at) VALUES (?, ?, ?) ON CONFLICT(uid, ch) DO UPDATE SET at = excluded.at',
      me.id,
      ch,
      now
    );
    return now;
  }
  /* ---------- live connections ---------- */
  sockets() {
    return this.ctx
      .getWebSockets()
      .map((ws) => {
        let a = null;
        try {
          a = ws.deserializeAttachment();
        } catch (_) {}
        return { ws, a };
      })
      .filter((x) => x.a);
  }
  send(ws, o) {
    try {
      ws.send(JSON.stringify(o));
    } catch (_) {}
  }
  /** Tell everyone who can see the conversation; everyone else's lists are untouched. */
  fanout(ch, build) {
    this.sockets().forEach(({ ws, a }) => {
      const me = this.me(a.who);
      if (this.canSee(me, ch)) {
        const o = build(me, a);
        if (o) this.send(ws, o);
      }
    });
  }
  refreshLists() {
    this.sockets().forEach(({ ws, a }) => {
      const me = this.me(a.who);
      this.send(ws, { t: 'channels', channels: me.active ? this.channelsFor(me) : [] });
    });
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/roster') return this.roster(await req.json());
    if (url.pathname === '/system') return this.system(await req.json());
    if (url.pathname === '/filekey') {
      // only reached after the Worker checked a signed file link
      const m = this.one('SELECT photo, file FROM messages WHERE id = ?', url.searchParams.get('id'));
      if (!m || !m.photo || m.photo === 'expired') return json({ error: 'That file is gone or has expired' }, 404);
      return json({ key: m.photo, file: m.file || '' });
    }
    const who = JSON.parse(req.headers.get('x-who') || '{}');
    if (url.pathname === '/photo') {
      const me = this.me(who),
        m = this.one('SELECT ch, photo, file FROM messages WHERE id = ?', url.searchParams.get('id'));
      if (!m) return json({ error: 'That message is gone' }, 404);
      if (!this.canSee(me, m.ch)) return json({ error: "You can't see that conversation" }, 403);
      if (!m.photo || m.photo === 'expired') return json({ error: 'That photo has expired' }, 404);
      return json({ key: m.photo, file: m.file || '' });
    }
    if (url.pathname === '/dlv') {
      const { ch } = await req.json(),
        me = this.me(who);
      if (ch && me.active && this.canSee(me, ch)) this.delivered(ch, [me.id]);
      return json({ ok: true });
    }
    if (url.pathname === '/photoput') {
      // photos kept in this database (when R2 isn't switched on)
      const key = req.headers.get('x-key') || '';
      if (key.indexOf(this.space() + '/' + who.u + '/') !== 0) return json({ error: 'bad photo key' }, 400);
      const buf = await req.arrayBuffer(),
        type = req.headers.get('content-type') || 'image/jpeg',
        at = Date.now();
      for (let i = 0, o = 0; o < buf.byteLength || i === 0; i++, o += PART)
        // big files (PDFs) are kept in 1.5 MB pieces: key, key~1, key~2…
        this.sql.exec(
          'INSERT OR REPLACE INTO photos (key, type, data, at) VALUES (?, ?, ?, ?)',
          i ? key + '~' + i : key,
          type,
          buf.slice(o, o + PART),
          at
        );
      return json({ ok: true });
    }
    if (url.pathname === '/photoget') {
      const k = url.searchParams.get('key') || '',
        p = this.one('SELECT type, data FROM photos WHERE key = ?', k);
      if (!p) return json({ error: 'That photo has expired' }, 404);
      const more = this.q('SELECT key, data FROM photos WHERE key > ? AND key < ?', k + '~', k + '~~').sort(
        (a, b) => Number(a.key.split('~').pop()) - Number(b.key.split('~').pop())
      );
      if (!more.length) return new Response(p.data, { headers: { 'content-type': p.type } });
      return new Response(new Blob([p.data, ...more.map((x) => x.data)]), { headers: { 'content-type': p.type } });
    }
    if (url.pathname === '/api') {
      // the Peregrine connector (peregrine-mcp Worker, via its Durable Object binding – not reachable from the internet)
      const msg = await req.json().catch(() => ({})),
        me = this.me(who);
      if (!who.u || !me.active) return json({ t: 'err', msg: 'This sign-in is switched off' }, 403);
      if (msg.t === 'people')
        return json({
          t: 'people',
          people: this.q(
            'SELECT id, name, tier FROM people WHERE active = 1 AND COALESCE(kiosk, 0) = 0 ORDER BY name'
          ).map((p) => ({
            id: p.id,
            name: p.name,
            tier: p.tier,
          })),
        });
      if (msg.t === 'peek') {
        // read a conversation without marking it read or showing "Seen"
        const ch = String(msg.ch || '');
        if (!this.canSee(me, ch)) return json({ t: 'err', msg: "You can't see that conversation" }, 403);
        return json(Object.assign({ t: 'history' }, this.history(me, ch)));
      }
      if (['list', 'search', 'send', 'read', 'ack', 'newch'].indexOf(msg.t) < 0)
        return json({ t: 'err', msg: 'Not available here' }, 400);
      let out = null;
      const a = { who, open: '', sid: 'api-' + crypto.randomUUID() },
        ws = { serializeAttachment() {}, send() {} };
      try {
        await this.handle(
          ws,
          a,
          me,
          msg,
          (o) => {
            out = out || o;
          },
          (text) => {
            out = out || { t: 'err', msg: text };
          }
        );
      } catch (e) {
        out = { t: 'err', msg: String((e && e.message) || e) };
      }
      return json(out || { t: 'ok' }, out && out.t === 'err' ? 400 : 200);
    }
    if (url.pathname === '/ws') {
      const pair = new WebSocketPair(),
        [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, [who.u]);
      server.serializeAttachment({ who, open: '', sid: crypto.randomUUID() });
      const me = this.me(who);
      const list = me.active ? this.channelsFor(me) : [];
      const R = this.rules();
      this.send(server, {
        t: 'hello',
        me: me.id,
        channels: list,
        online: this.online(),
        feat: ['edit', 'sched', 'delch'],
        canEdit: me.active && !me.ro && me.tier >= (R.editOwn === undefined ? 2 : R.editOwn) ? 1 : 0,
      });
      list.forEach((c) => {
        const d = this.one('SELECT at FROM dlv WHERE uid = ? AND ch = ?', me.id, c.id),
          n = this.one('SELECT MAX(at) AS at FROM messages WHERE ch = ? AND uid != ?', c.id, me.id);
        if (n && n.at && (!d || d.at < n.at)) this.delivered(c.id, [me.id]);
      });
      this.presence();
      return new Response(null, { status: 101, webSocket: client });
    }
    return json({ error: 'not found' }, 404);
  }
  online() {
    return [...new Set(this.sockets().map((x) => x.a.who.u))];
  }
  presence() {
    const on = this.online();
    this.sockets().forEach(({ ws }) => this.send(ws, { t: 'online', online: on }));
  }
  async webSocketClose(ws) {
    try {
      ws.close();
    } catch (_) {}
    setTimeout(() => this.presence(), 0);
  }
  async webSocketError(ws) {
    try {
      ws.close();
    } catch (_) {}
  }
  async webSocketMessage(ws, raw) {
    let a, msg;
    try {
      a = ws.deserializeAttachment();
      msg = JSON.parse(raw);
    } catch (_) {
      return;
    }
    if (!a || !msg || !msg.t) return;
    if (a.who.e && a.who.e < Date.now() / 1000) {
      this.send(ws, { t: 'err', code: 'expired', msg: 'expired' });
      try {
        ws.close(4001, 'expired');
      } catch (_) {}
      return;
    }
    const me = this.me(a.who),
      reply = (o) => this.send(ws, Object.assign({ rid: msg.rid }, o)),
      fail = (text) => reply({ t: 'err', tmp: msg.tmp, msg: text });
    if (!me.active) return fail('This sign-in is switched off');
    try {
      await this.handle(ws, a, me, msg, reply, fail);
    } catch (e) {
      fail(String((e && e.message) || e));
    }
  }
  async handle(ws, a, me, msg, reply, fail) {
    const R = this.rules(),
      ch = String(msg.ch || '');
    switch (msg.t) {
      case 'ping':
        return reply({ t: 'pong' });
      case 'list':
        return reply({ t: 'channels', channels: this.channelsFor(me) });
      case 'close':
        ws.serializeAttachment(Object.assign(a, { open: '' }));
        return; // left the conversation (or put the phone down): notify again
      case 'open': {
        if (!this.canSee(me, ch)) return fail("You can't see that conversation");
        ws.serializeAttachment(Object.assign(a, { open: ch }));
        const at = this.markRead(me, ch);
        reply(Object.assign({ t: 'history' }, this.history(me, ch, msg.find)));
        this.fanout(ch, (them, ta) =>
          ta.who.u !== me.id && ta.open === ch && !me.kiosk
            ? { t: 'seen', ch, id: me.id, name: me.name, at: new Date(at).toISOString() }
            : null
        );
        return;
      }
      case 'read': {
        if (!this.canSee(me, ch)) return;
        const at = this.markRead(me, ch);
        this.fanout(ch, (them, ta) =>
          ta.who.u !== me.id && ta.open === ch && !me.kiosk
            ? { t: 'seen', ch, id: me.id, name: me.name, at: new Date(at).toISOString() }
            : null
        );
        return;
      }
      case 'send': {
        if (me.ro) return fail('This sign-in is view-only');
        if (!this.canSee(me, ch)) return fail("You can't see that conversation");
        const text = String(msg.text || '')
          .replace(/\u0000/g, '')
          .trim()
          .slice(0, 2000);
        const photo =
          msg.photo && String(msg.photo).indexOf(this.space() + '/' + me.id + '/') === 0 ? String(msg.photo) : '';
        if (!text && !photo) return;
        const file =
          photo && msg.file
            ? String(msg.file)
                .split(/[\\/]/)
                .pop()
                .replace(/[\u0000-\u001f]/g, '')
                .trim()
                .slice(0, 120) || 'Document.pdf'
            : '';
        const { m, push } = this.post(me, ch, { text, photo, file, replyTo: msg.reply }, a.sid);
        reply({ t: 'sent', tmp: msg.tmp, ch, m });
        this.ctx.waitUntil(push());
        return;
      }
      case 'edit': {
        // managers change their own sent message; everyone sees it live, marked "edited"
        const m = this.one('SELECT * FROM messages WHERE id = ?', String(msg.id));
        if (!m || !this.canSee(me, m.ch)) return fail('That message is gone');
        if (me.ro || m.uid !== me.id || me.tier < (R.editOwn === undefined ? 2 : R.editOwn))
          return fail('Only managers can edit their own messages');
        const text = String(msg.text || '')
          .replace(/\u0000/g, '')
          .trim()
          .slice(0, 2000);
        if (!text && !(m.photo && m.photo !== 'expired')) return fail("A message can't be empty – delete it instead");
        if (text === (m.text || '')) return reply({ t: 'edited', ch: m.ch, m: this.shape(m, this.names()) });
        this.sql.exec('UPDATE messages SET text = ?, edited = ? WHERE id = ?', text, Date.now(), m.id);
        const out = this.shape(this.one('SELECT * FROM messages WHERE id = ?', m.id), this.names());
        reply({ t: 'edited', ch: m.ch, m: out });
        this.fanout(m.ch, () => ({ t: 'edited', ch: m.ch, m: out }));
        const last = this.one('SELECT id FROM messages WHERE ch = ? ORDER BY at DESC LIMIT 1', m.ch);
        if (last && last.id === m.id) this.refreshLists(); // the preview in the list shows this text
        return;
      }
      case 'sched': {
        // a message to send later (text only)
        if (me.ro) return fail('This sign-in is view-only');
        if (!this.canSee(me, ch)) return fail("You can't see that conversation");
        const text = String(msg.text || '')
          .replace(/\u0000/g, '')
          .trim()
          .slice(0, 2000);
        if (!text) return fail('Type the message first');
        const at = Number(msg.at) || 0,
          now = Date.now();
        if (at < now + 30e3) return fail('Pick a time at least a minute from now');
        if (at > now + 31 * 864e5) return fail('Pick a time within the next month');
        if (this.one('SELECT COUNT(*) AS n FROM scheduled WHERE uid = ?', me.id).n >= 25)
          return fail('You already have 25 messages waiting – send or cancel some first');
        const replyTo =
          msg.reply && this.one('SELECT 1 FROM messages WHERE id = ? AND ch = ?', String(msg.reply), ch)
            ? String(msg.reply)
            : '';
        const id = 's' + crypto.randomUUID().replace(/-/g, '').slice(0, 12);
        this.sql.exec(
          'INSERT INTO scheduled (id, ch, uid, name, at, text, reply, made) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          id,
          ch,
          me.id,
          me.name,
          at,
          text,
          replyTo,
          now
        );
        await this.armAlarm();
        reply({ t: 'ok', id, list: this.schedFor(me.id, ch) });
        this.schedNotify(me.id, ch);
        return;
      }
      case 'schedit': {
        // change, send now, or cancel one of your own waiting messages
        const s = this.one('SELECT * FROM scheduled WHERE id = ? AND uid = ?', String(msg.id), me.id);
        if (!s) return fail('That message already went out or was cancelled');
        if (msg.cancel) this.sql.exec('DELETE FROM scheduled WHERE id = ?', s.id);
        else if (msg.now) {
          this.sql.exec('UPDATE scheduled SET at = ? WHERE id = ?', Date.now() - 1, s.id);
          await this.sendDue();
          return reply({ t: 'ok', list: this.schedFor(me.id, s.ch) });
        } else {
          const text = String(msg.text === undefined ? s.text : msg.text)
            .replace(/\u0000/g, '')
            .trim()
            .slice(0, 2000);
          if (!text) return fail("A message can't be empty – cancel it instead");
          let at = s.at;
          if (msg.at !== undefined) {
            at = Number(msg.at) || 0;
            if (at < Date.now() + 30e3) return fail('Pick a time at least a minute from now');
            if (at > Date.now() + 31 * 864e5) return fail('Pick a time within the next month');
          }
          this.sql.exec('UPDATE scheduled SET text = ?, at = ? WHERE id = ?', text, at, s.id);
        }
        await this.armAlarm();
        reply({ t: 'ok', list: this.schedFor(me.id, s.ch) });
        this.schedNotify(me.id, s.ch);
        return;
      }
      case 'ack': {
        if (me.ro) return fail('This sign-in is view-only');
        const m = this.one('SELECT * FROM messages WHERE id = ?', String(msg.id));
        if (!m || !this.canSee(me, m.ch) || m.uid === me.id) return;
        if (this.one('SELECT 1 FROM acks WHERE mid = ? AND uid = ?', m.id, me.id))
          this.sql.exec('DELETE FROM acks WHERE mid = ? AND uid = ?', m.id, me.id);
        else this.sql.exec('INSERT INTO acks (mid, uid) VALUES (?, ?)', m.id, me.id);
        const names = this.names(),
          ids = this.q('SELECT uid FROM acks WHERE mid = ?', m.id)
            .map((r) => r.uid)
            .filter((u) => names[u]);
        this.fanout(m.ch, () => ({ t: 'acks', ch: m.ch, id: m.id, acks: ids.map((u) => names[u]), ackIds: ids }));
        return;
      }
      case 'del': {
        const m = this.one('SELECT * FROM messages WHERE id = ?', String(msg.id));
        if (!m) return reply({ t: 'ok' });
        if (!(me.tier >= R.deleteAny || (R.deleteOwn && m.uid === me.id)) || me.ro)
          return fail(R.deleteOwn ? 'You can only delete your own messages' : 'Only managers can delete messages');
        if (m.photo && m.photo !== 'expired') this.ctx.waitUntil(this.dropPhoto(m.photo));
        this.sql.exec('DELETE FROM messages WHERE id = ?', m.id);
        this.sql.exec('DELETE FROM acks WHERE mid = ?', m.id);
        this.fanout(m.ch, () => ({ t: 'deleted', ch: m.ch, id: m.id }));
        return reply({ t: 'ok' });
      }
      case 'search': {
        const q = String(msg.q || '')
          .trim()
          .toLowerCase();
        if (q.length < 2) return reply({ t: 'results', results: [] });
        const vis = {};
        this.channelsFor(me).forEach((c) => {
          vis[c.id] = c;
        });
        const like = '%' + q.replace(/[%_]/g, '') + '%';
        const rows = this.q(
          'SELECT * FROM messages WHERE (LOWER(text) LIKE ? OR LOWER(name) LIKE ?) ORDER BY at DESC LIMIT 300',
          like,
          q.replace(/[%_]/g, '') + '%'
        );
        return reply({
          t: 'results',
          results: rows
            .filter((m) => vis[m.ch])
            .slice(0, 60)
            .map((m) => ({
              id: m.id,
              channel: m.ch,
              name: vis[m.ch].name,
              kind: vis[m.ch].kind,
              from: m.name,
              at: new Date(m.at).toISOString(),
              text: String(m.text || '').slice(0, 160) || (m.photo ? '📷 Photo' : ''),
            })),
        });
      }
      case 'newch': {
        if (me.ro) return fail('This sign-in is view-only');
        if (me.kiosk) return fail("The shop iPad can't start conversations");
        const kind = msg.kind === 'group' ? 'group' : 'channel',
          name = String(msg.name || '')
            .trim()
            .slice(0, 40);
        if (!name) return fail('Give it a name');
        if (kind === 'channel' && me.tier < R.makeChannel)
          return fail(R.channelHint || 'Only organizers can make channels – start a group instead');
        const act = this.q('SELECT id FROM people WHERE active = 1 AND COALESCE(kiosk, 0) = 0').map((r) => r.id);
        let members = String(msg.members || '')
          .split(',')
          .filter((x, i, arr) => act.indexOf(x) >= 0 && arr.indexOf(x) === i);
        if (kind === 'group') {
          if (members.indexOf(me.id) < 0) members.push(me.id);
          if (members.length < 2) return fail('Pick at least one other person');
        } else members = [];
        const id = 'c' + crypto.randomUUID().replace(/-/g, '').slice(0, 8);
        this.sql.exec(
          'INSERT INTO channels (id, name, kind, members, who, by, created) VALUES (?, ?, ?, ?, ?, ?, ?)',
          id,
          name,
          kind,
          members.join(','),
          kind === 'channel' ? Math.min(me.tier, this.whoTier(msg.who)) : 0,
          me.name,
          Date.now()
        );
        reply({ t: 'ok', id });
        this.refreshLists();
        return;
      }
      case 'editch': {
        const c = this.one('SELECT * FROM channels WHERE id = ?', String(msg.id));
        if (!c) return fail('That conversation was removed');
        if (me.ro) return fail('This sign-in is view-only');
        if (me.kiosk) return fail("The shop iPad can't change conversations");
        if (
          c.kind === 'channel'
            ? me.tier < R.editChannel
            : String(c.members || '')
                .split(',')
                .indexOf(me.id) < 0
        )
          return fail(c.kind === 'channel' ? "You can't edit channels" : 'Only people in this group can edit it');
        const name = String(msg.name || '')
          .trim()
          .slice(0, 40);
        if (!name) return fail('Give it a name');
        let members = c.members,
          who = c.who;
        if (c.kind === 'group' && msg.members !== undefined) {
          const act = this.q('SELECT id FROM people WHERE active = 1 AND COALESCE(kiosk, 0) = 0').map((r) => r.id);
          const list = String(msg.members || '')
            .split(',')
            .filter((x, i, arr) => act.indexOf(x) >= 0 && arr.indexOf(x) === i);
          if (list.length < 2) return fail('A group needs at least two people');
          members = list.join(',');
        }
        if (c.kind === 'channel' && msg.who !== undefined) who = Math.min(me.tier, this.whoTier(msg.who));
        this.sql.exec('UPDATE channels SET name = ?, members = ?, who = ? WHERE id = ?', name, members, who, c.id);
        reply({ t: 'ok' });
        this.refreshLists();
        return;
      }
      case 'delch': {
        // managers / organizers: a channel, or a group they're in, with everything in it
        if (me.ro) return fail('This sign-in is view-only');
        if (me.kiosk || me.tier < R.deleteAny) return fail('Only managers can delete channels');
        const c = this.one('SELECT * FROM channels WHERE id = ?', String(msg.id));
        if (!c) return reply({ t: 'ok' });
        if (!this.canSee(me, c.id)) return fail("You can't see that conversation");
        if (c.kind === 'channel' && this.one("SELECT COUNT(*) AS n FROM channels WHERE kind = 'channel'").n < 2)
          return fail('This is the only channel left. Make another one first');
        const photos = this.q("SELECT photo FROM messages WHERE ch = ? AND photo != '' AND photo != 'expired'", c.id).map((m) => m.photo);
        this.sql.exec('DELETE FROM channels WHERE id = ?', c.id);
        this.sql.exec('DELETE FROM acks WHERE mid IN (SELECT id FROM messages WHERE ch = ?)', c.id);
        ['messages', 'reads', 'dlv', 'scheduled'].forEach((t) => this.sql.exec('DELETE FROM ' + t + ' WHERE ch = ?', c.id));
        this.ctx.waitUntil(Promise.all(photos.map((k) => this.dropPhoto(k))));
        reply({ t: 'ok' });
        this.refreshLists();
        return;
      }
    }
  }
  space() {
    return this.meta('space', '');
  }
  /** The sheet sends who's who (and, once, the channels it already had). */
  roster(b) {
    if (!b || !Array.isArray(b.people)) return json({ error: 'bad roster' }, 400);
    this.setMeta('space', b.space || '');
    this.setMeta('rules', b.rules || {});
    this.setMeta('relay', b.relay || '');
    this.setMeta('photoDays', Number(b.photoDays) || 60);
    this.sql.exec('DELETE FROM people');
    b.people.forEach((p) => {
      if (p && p.id)
        this.sql.exec(
          'INSERT INTO people (id, name, tier, ro, active, kiosk) VALUES (?, ?, ?, ?, ?, ?)',
          String(p.id),
          String(p.name || ''),
          Number(p.tier) || 0,
          p.ro ? 1 : 0,
          p.active ? 1 : 0,
          p.kiosk ? 1 : 0
        );
    });
    if (Array.isArray(b.channels) && !this.one('SELECT 1 FROM channels LIMIT 1'))
      b.channels.forEach((c, i) => {
        if (c && c.id && c.name)
          this.sql.exec(
            'INSERT OR IGNORE INTO channels (id, name, kind, members, who, by, created) VALUES (?, ?, ?, ?, ?, ?, ?)',
            String(c.id),
            String(c.name).slice(0, 40),
            c.kind === 'group' ? 'group' : 'channel',
            String(c.members || ''),
            this.whoTier(c.who),
            String(c.by || 'Setup'),
            Date.now() - 1e6 + i
          );
      });
    if (!this.one('SELECT 1 FROM channels LIMIT 1'))
      this.sql.exec(
        "INSERT INTO channels (id, name, kind, members, who, by, created) VALUES ('general', 'Everyone', 'channel', '', 0, 'Setup', ?)",
        Date.now()
      );
    this.armAlarm();
    this.refreshLists();
    return json({ ok: true, people: b.people.length, channels: this.one('SELECT COUNT(*) AS n FROM channels').n });
  }
  /** A note from the sheet itself (e.g. "the schedule is posted") into a channel. */
  /** A group for these people (the sheet's "system" posts, e.g. a closing follow-up): the same name and members reuse the one already made. */
  groupFor(g) {
    const act = this.q('SELECT id FROM people WHERE active = 1 AND COALESCE(kiosk, 0) = 0').map((r) => r.id),
      members = [...new Set((Array.isArray(g.members) ? g.members : []).map(String))].filter((id) => act.indexOf(id) >= 0).sort();
    if (members.length < 2) return null;
    const name = String(g.name || 'Group').trim().slice(0, 40) || 'Group',
      key = members.join(',');
    const hit = this.q("SELECT * FROM channels WHERE kind = 'group' AND name = ?", name).find(
      (c) => String(c.members || '').split(',').filter(Boolean).sort().join(',') === key
    );
    if (hit) return hit;
    const id = 'c' + crypto.randomUUID().replace(/-/g, '').slice(0, 8);
    this.sql.exec(
      'INSERT INTO channels (id, name, kind, members, who, by, created) VALUES (?, ?, ?, ?, ?, ?, ?)',
      id,
      name,
      'group',
      key,
      0,
      String(g.by || 'Dashboard').slice(0, 60),
      Date.now()
    );
    this.refreshLists();
    return this.one('SELECT * FROM channels WHERE id = ?', id);
  }
  system(b) {
    const c =
      this.one('SELECT * FROM channels WHERE id = ?', String(b.ch || '')) ||
      (b.match
        ? this.q("SELECT * FROM channels WHERE kind = 'channel'").find((x) =>
            new RegExp(String(b.match), 'i').test(x.name)
          )
        : null) ||
      (b.group && typeof b.group === 'object' ? this.groupFor(b.group) : null);
    if (!c) return json({ ok: false, error: 'no such channel' });
    const id = 'm' + crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    this.sql.exec(
      'INSERT INTO messages (id, ch, uid, name, at, text, photo, reply) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      id,
      c.id,
      String(b.uid || 'system'),
      String(b.name || 'Dashboard'),
      Date.now(),
      String(b.text || '').slice(0, 2000),
      '',
      ''
    );
    const m = this.shape(this.one('SELECT * FROM messages WHERE id = ?', id), this.names());
    const got = new Set();
    this.fanout(c.id, (them) => {
      got.add(them.id);
      return { t: 'msg', ch: c.id, m };
    });
    this.delivered(c.id, [...got]);
    // posts into a group the sheet made notify its members like any message (channel posts – the schedule – keep their own notices)
    if (b.group) this.ctx.waitUntil(this.relayPush({ id: String(b.uid || 'system'), name: String(b.name || 'Dashboard') }, c.id, b.text, false));
    return json({ ok: true, id, ch: c.id });
  }
  /** Ask the sheet to send notifications (it knows everyone's settings and phones). */
  async relayPush(me, ch, text, photo) {
    const relay = this.meta('relay', ''),
      secret = this.env[SPACES[this.space()]];
    if (!relay || !secret) return;
    const c = /^dm-/.test(ch)
      ? { id: ch, kind: 'dm', name: me.name }
      : this.one('SELECT id, kind, name FROM channels WHERE id = ?', ch);
    if (!c) return;
    const viewing = new Set(
      this.sockets()
        .filter((x) => x.a.open === ch)
        .map((x) => x.a.who.u)
    ); // already looking at it: no buzz
    const to = this.memberIds(ch).filter((id) => id !== me.id && !viewing.has(id));
    if (!to.length) return;
    const payload = JSON.stringify({
      ch,
      kind: c.kind,
      name: c.name,
      from: { id: me.id, name: me.name },
      text: String(text || '').slice(0, 200),
      photo,
      to,
      at: Date.now(),
    });
    try {
      await fetch(relay, {
        method: 'POST',
        body: JSON.stringify({ fn: 'chatPush', args: [payload, await hmac(secret, payload)] }),
        redirect: 'follow',
      });
    } catch (_) {}
  }
  /** Hourly: delete photos past the sheet's "Delete chat photos after" setting. */
  async alarm() {
    try {
      await this.sendDue();
    } catch (e) {
      console.log('scheduled: ' + e);
    }
    if (Date.now() < this.meta('cleanAt', 0)) return this.armAlarm(); // woke only for a scheduled message
    this.setMeta('cleanAt', Date.now() + 3600e3);
    const days = this.meta('photoDays', 60),
      cut = Date.now() - days * 864e5;
    const old = this.q(
      "SELECT id, photo FROM messages WHERE photo != '' AND photo != 'expired' AND at < ? LIMIT 500",
      cut
    );
    for (const m of old) {
      try {
        await this.dropPhoto(m.photo);
      } catch (_) {}
      this.sql.exec("UPDATE messages SET photo = 'expired' WHERE id = ?", m.id);
    }
    // photos uploaded but never sent (closed the app mid-send): gone after a day
    if (!this.env.PHOTOS)
      this.sql.exec(
        "DELETE FROM photos WHERE at < ? AND substr(key, 1, instr(key || '~', '~') - 1) NOT IN (SELECT photo FROM messages)",
        Date.now() - 864e5
      );
    await this.armAlarm();
  }
  async dropPhoto(key) {
    if (this.env.PHOTOS) await this.env.PHOTOS.delete(key);
    else this.sql.exec('DELETE FROM photos WHERE key = ? OR (key > ? AND key < ?)', key, key + '~', key + '~~');
  }
}
