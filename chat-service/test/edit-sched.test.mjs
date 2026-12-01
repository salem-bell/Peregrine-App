// End-to-end test against `wrangler dev` (local): signed roster, tickets, live delivery, permissions, photos.
import { createHmac } from 'node:crypto';
import http from 'node:http';
const BASE = process.env.BASE || 'http://localhost:8799',
  WSB = BASE.replace(/^http/, 'ws');
const SECRET = 'test-family-secret',
  SPACE = 'family';
let pass = 0,
  fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else {
    fail++;
    console.log('FAIL', m);
  }
};
const b64u = (b) => Buffer.from(b).toString('base64url');
const sign = (text) => createHmac('sha256', SECRET).update(text).digest('base64url');
const ticket = (u, n, t, ro = false, e = Date.now() / 1000 + 3600) => {
  const body = b64u(JSON.stringify({ s: SPACE, u, n, t, ro, e }));
  return body + '.' + sign(body);
};
// a little "sheet" that records push relays
const pushes = [];
const relay = http
  .createServer((q, r) => {
    let b = '';
    q.on('data', (c) => (b += c));
    q.on('end', () => {
      pushes.push(JSON.parse(b));
      r.end('{"ok":true}');
    });
  })
  .listen(8798);
const people = [
  { id: 'pS', name: 'Salem', tier: 2, active: 1 },
  { id: 'pB', name: 'Ben', tier: 1, active: 1 },
  { id: 'pT', name: 'Tobias', tier: 1, active: 1 },
  { id: 'pG', name: 'Grandpa', tier: 1, ro: 1, active: 1 },
  { id: 'pX', name: 'Old', tier: 1, active: 0 },
];
const rules = {
  makeChannel: 2,
  editChannel: 2,
  deleteAny: 2,
  deleteOwn: true,
  whoLabels: { 0: 'Everyone', 2: 'Organizers' },
};
async function roster(extra = {}) {
  const body = JSON.stringify(
    Object.assign(
      {
        space: SPACE,
        people,
        rules,
        relay: 'http://localhost:8798/',
        photoDays: 60,
        channels: [
          { id: 'general', name: 'Everyone', kind: 'channel', who: 'Everyone' },
          { id: 'orgs', name: 'Organizers', kind: 'channel', who: 'Organizers' },
        ],
      },
      extra
    )
  );
  return (await fetch(BASE + '/s/family/roster', { method: 'POST', body, headers: { 'x-sig': sign(body) } })).json();
}
function client(tk) {
  const ws = new WebSocket(WSB + '/s/family/ws?t=' + encodeURIComponent(tk)),
    inbox = [],
    waiters = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    inbox.push(m);
    waiters.slice().forEach((w) => {
      if (w.f(m)) {
        waiters.splice(waiters.indexOf(w), 1);
        w.res(m);
      }
    });
  };
  const c = {
    ws,
    inbox,
    send: (o) => ws.send(JSON.stringify(o)),
    wait: (f, ms = 3000) =>
      new Promise((res, rej) => {
        const hit = inbox.find(f);
        if (hit) {
          inbox.splice(inbox.indexOf(hit), 1);
          return res(hit);
        }
        const w = {
          f,
          res: (m) => {
            inbox.splice(inbox.indexOf(m), 1);
            res(m);
          },
        };
        waiters.push(w);
        setTimeout(() => {
          const i = waiters.indexOf(w);
          if (i >= 0) {
            waiters.splice(i, 1);
            rej(new Error('timeout waiting'));
          }
        }, ms);
      }),
    ready: new Promise((r) => {
      ws.onopen = r;
    }),
  };
  c.ask = (o, f) => {
    const rid = Math.random().toString(36).slice(2);
    c.send(Object.assign({ rid }, o));
    return c.wait((m) => m.rid === rid && (!f || f(m)));
  };
  return c;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Edit (own messages, tier 2+) and scheduled messages. Run after live.test.mjs against the same `wrangler dev`.
try {
  await roster();
  const S = client(ticket('pS', 'Salem', 2)),
    B = client(ticket('pB', 'Ben', 1)),
    G = client(ticket('pG', 'Grandpa', 1, true));
  await Promise.all([S.ready, B.ready, G.ready]);
  const hs = await S.wait((m) => m.t === 'hello'),
    hb = await B.wait((m) => m.t === 'hello');
  ok(hs.feat && hs.feat.includes('edit') && hs.feat.includes('sched'), 'hello lists features');
  ok(hs.canEdit === 1 && hb.canEdit === 0, 'canEdit: organizer yes, member no');
  await S.ask({ t: 'open', ch: 'general' });
  await B.ask({ t: 'open', ch: 'general' });
  // --- edit
  const sent = await S.ask({ t: 'send', ch: 'general', text: 'Opening at 7', tmp: 'tmp' });
  await B.wait((m) => m.t === 'msg' && m.m.id === sent.m.id);
  const ed = await S.ask({ t: 'edit', id: sent.m.id, text: 'Opening at 6:30' });
  ok(ed.t === 'edited' && ed.m.text === 'Opening at 6:30' && ed.m.edited, 'organizer edits own message');
  const bs = await B.wait((m) => m.t === 'edited' && m.m.id === sent.m.id);
  ok(bs.m.text === 'Opening at 6:30', 'others see the edit live');
  const hist = await B.ask({ t: 'open', ch: 'general' });
  ok(hist.messages.find((m) => m.id === sent.m.id).edited, 'history keeps "edited"');
  const bm = await B.ask({ t: 'send', ch: 'general', text: 'ok', tmp: 'tmp' });
  const e1 = await B.ask({ t: 'edit', id: bm.m.id, text: 'okay' });
  ok(e1.t === 'err', 'member cannot edit own message');
  const e2 = await S.ask({ t: 'edit', id: bm.m.id, text: 'hacked' });
  ok(e2.t === 'err', "organizer cannot edit someone else's message");
  const e3 = await S.ask({ t: 'edit', id: sent.m.id, text: '   ' });
  ok(e3.t === 'err', 'empty edit refused');
  // --- schedule
  const tooSoon = await B.ask({ t: 'sched', ch: 'general', text: 'x', at: Date.now() + 1000 });
  ok(tooSoon.t === 'err', 'too-soon schedule refused');
  const tooFar = await B.ask({ t: 'sched', ch: 'general', text: 'x', at: Date.now() + 40 * 864e5 });
  ok(tooFar.t === 'err', 'too-far schedule refused');
  const ro = await G.ask({ t: 'sched', ch: 'general', text: 'x', at: Date.now() + 60e3 });
  ok(ro.t === 'err', 'view-only cannot schedule');
  const nope = await B.ask({ t: 'sched', ch: 'orgs', text: 'x', at: Date.now() + 60e3 });
  ok(nope.t === 'err', "can't schedule into a conversation you can't see");
  const sc = await B.ask({ t: 'sched', ch: 'general', text: 'Later hello', at: Date.now() + 35e3 });
  ok(sc.t === 'ok' && sc.list.length === 1, 'member schedules a message');
  const h2 = await B.ask({ t: 'open', ch: 'general' });
  ok(h2.scheduled && h2.scheduled.length === 1, 'history shows my scheduled message');
  const h3 = await S.ask({ t: 'open', ch: 'general' });
  ok(h3.scheduled.length === 0, "others don't see my scheduled message");
  const sedit = await B.ask({ t: 'schedit', id: sc.id, text: 'Later, hello!' });
  ok(sedit.t === 'ok' && sedit.list[0].text === 'Later, hello!', 'edit a scheduled message');
  const steal = await S.ask({ t: 'schedit', id: sc.id, cancel: 1 });
  ok(steal.t === 'err', "can't cancel someone else's scheduled message");
  // send-now path
  const sc2 = await B.ask({ t: 'sched', ch: 'general', text: 'Right now please', at: Date.now() + 120e3 });
  const now = await B.ask({ t: 'schedit', id: sc2.id, now: 1 });
  ok(now.t === 'ok' && now.list.length === 1, 'send now leaves the other one waiting');
  const got = await S.wait((m) => m.t === 'msg' && m.m.text === 'Right now please');
  ok(got.m.fromId === 'pB', 'send-now arrives from the author');
  // cancel path
  const sc3 = await B.ask({ t: 'sched', ch: 'general', text: 'never', at: Date.now() + 120e3 });
  const cx = await B.ask({ t: 'schedit', id: sc3.id, cancel: 1 });
  ok(cx.t === 'ok' && !cx.list.some((x) => x.id === sc3.id), 'cancel a scheduled message');
  // the alarm sends it on time
  const pushesBefore = pushes.length;
  const arrived = await S.wait((m) => m.t === 'msg' && m.m.text === 'Later, hello!', 50000);
  ok(arrived.m.fromId === 'pB', 'alarm sends the scheduled message on time');
  await sleep(800);
  ok(pushes.length > pushesBefore, 'scheduled message relays a notification');
  const h4 = await B.ask({ t: 'open', ch: 'general' });
  ok(h4.scheduled.length === 0, 'nothing left waiting');
  [S, B, G].forEach((c) => c.ws.close());
} catch (e) {
  fail++;
  console.log('ERROR', e);
}
console.log(pass + ' passed, ' + fail + ' failed');
relay.close();
process.exit(fail ? 1 : 0);
