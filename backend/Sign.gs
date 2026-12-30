/**
 * Signable resource pages (5.61+): any page in Resources can ask for signatures, the way the Employee Manual does.
 *  - Page signing: one row per page that needs signatures (who signs, whether a manager signs too, Draft or On).
 *    A page set to Draft is only visible to managers.
 *  - Page signatures: one row per signature. Page versions: the exact wording each signature was for.
 * Managers set all of it up from the page itself. A signed copy goes to the person's HR folder as a PDF.
 */
const PG_WHO_ = ['Leads', 'Leads and managers', 'Everyone'];
/** Rows of a tab that may not exist yet (never creates it, so loading the app doesn't add tabs to every shop). */
const pgRows_ = (ss, n) => (ss.getSheetByName(n) ? rv_(ss, n) : []);
const pgNames_ = (t) => String(t || '').split(',').map((x) => x.trim()).filter(Boolean);

/** Every page that asks for signatures: title → its setup. */
function pgCfg_(ss) {
  if (MEMO_.pgCfg) return MEMO_.pgCfg;
  const out = {};
  pgRows_(ss, 'Page signing').forEach((r) => {
    const t = String(r[0]).trim();
    if (!t || /^off$/i.test(String(r[4]).trim())) return;
    out[t] = {
      page: t,
      who: PG_WHO_.find((w) => w.toLowerCase() === String(r[1]).trim().toLowerCase()) || PG_WHO_[1],
      cosign: r[2] === true || truthy_(r[2]),
      version: String(r[3] || 1).trim(),
      on: /^on$/i.test(String(r[4]).trim()),
      skip: pgNames_(r[5]),
      area: String(r[6] || '').trim(),
    };
  });
  return (MEMO_.pgCfg = out);
}
function pgNeeds_(c, name, role) {
  if (!c || !c.on || role === 'Shop') return false;
  if (c.skip.some((x) => x.toLowerCase() === String(name).toLowerCase())) return false;
  return c.who === 'Everyone' || role === 'Lead' || (role === 'Manager' && c.who === 'Leads and managers');
}
function pgSigs_(ss, live) {
  const v = live ? vals_(ss.getSheetByName('Page signatures')) : pgRows_(ss, 'Page signatures');
  return v
    .map((r, i) => ({ row: i + 2, id: String(r[0]), page: String(r[1]).trim(), version: String(r[2]).trim(), name: String(r[3]).trim(), at: r[5], mgr: String(r[6] || '').trim(), mgrAt: r[7], pdf: String(r[8] || ''), textId: String(r[9] || ''), area: String(r[10] || '').trim() }))
    .filter((s) => s.id && s.page);
}
const pgCurrent_ = (sigs, c, name) => sigs.filter((s) => s.page === c.page && s.version === c.version && s.name === name).pop() || null;
const pgWhen_ = (ss, d) => (d instanceof Date ? trWhen_(ss, d) : String(d || ''));

/** The wording being signed: section titles and text, with the shop's own details filled in, plus a fingerprint of it. */
function pgText_(ss, page) {
  const secs = rv_(ss, 'Resource pages')
    .filter((r) => String(r[0]).trim() === page && String(r[4]).trim() && trOn_(r[7]))
    .sort((a, b) => (Number(a[6]) || 0) - (Number(b[6]) || 0))
    .map((r) => ({ t: String(r[4]).trim(), x: trFill_(r[5]) }));
  const json = JSON.stringify(secs),
    id = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, json, Utilities.Charset.UTF_8)
      .map((b) => ('0' + (b & 255).toString(16)).slice(-2))
      .join('')
      .slice(0, 16);
  return { secs, json, id };
}

/** Adds each page's signing details to what the Resources screen gets, and hides Draft pages from everyone but managers. */
function pgAttach_(ss, me, list) {
  const cfg = pgCfg_(ss),
    mgr = me.role === 'Manager';
  if (!Object.keys(cfg).length) return list;
  const sigs = pgSigs_(ss);
  return list
    .filter((r) => !cfg[r.title] || cfg[r.title].on || mgr)
    .map((r) => {
      const c = cfg[r.title];
      if (!c || !r.sections) return r;
      const text = pgText_(ss, c.page),
        mine = pgCurrent_(sigs, c, me.name),
        view = (s) => (s ? { id: s.id, at: pgWhen_(ss, s.at), mgr: s.mgr, mgrAt: s.mgr ? pgWhen_(ss, s.mgrAt) : '', area: s.area } : null);
      r.sign = { who: c.who, cosign: c.cosign, version: c.version, on: c.on, area: c.area, textId: text.id, need: pgNeeds_(c, me.name, me.role), mine: view(mine) };
      if (mgr) {
        r.sign.skip = c.skip;
        r.sign.edited = sigs.some((s) => s.page === c.page && s.version === c.version && s.textId !== text.id);
        r.sign.people = pgPeople_(ss, c, true).map((p) => Object.assign({ name: p.name }, view(pgCurrent_(sigs, c, p.name)) || {}));
      }
      return r;
    });
}
function pgPeople_(ss, c, evenDraft) {
  const k = evenDraft ? Object.assign({}, c, { on: true }) : c;
  return rv_(ss, 'Users')
    .filter((r) => String(r[0]).trim() && truthy_(r[3]) && !isShop_(r))
    .map((r) => ({ name: String(r[0]).trim(), role: role_(r[1]) }))
    .filter((p) => pgNeeds_(k, p.name, p.role));
}
/** For the app's own data load: the pages this person still has to sign, and how many wait on a manager's signature. */
function pgBadge_(ss, me) {
  const cfg = pgCfg_(ss),
    keys = Object.keys(cfg);
  if (!keys.length || !feat_('library')) return { pages: [], cosign: 0 };
  const sigs = pgSigs_(ss),
    live = pgLivePages_(ss);
  return {
    pages: keys.filter((k) => live[k] && pgNeeds_(cfg[k], me.name, me.role) && !pgCurrent_(sigs, cfg[k], me.name)),
    cosign: me.role === 'Manager' ? keys.reduce((n, k) => n + (cfg[k].on && cfg[k].cosign ? pgPeople_(ss, cfg[k]).filter((p) => p.name !== me.name && (pgCurrent_(sigs, cfg[k], p.name) || { mgr: 'x' }).mgr === '').length : 0), 0) : 0,
  };
}
function pgLivePages_(ss) {
  const out = {};
  pgRows_(ss, 'Resource pages').forEach((r) => {
    if (String(r[0]).trim() && String(r[4]).trim() && trOn_(r[7])) out[String(r[0]).trim()] = true;
  });
  return out;
}
/** Progress tab, managers: how each signable page is going. */
function pgDash_(ss) {
  const cfg = pgCfg_(ss),
    sigs = pgSigs_(ss);
  return Object.keys(cfg)
    .filter((k) => cfg[k].on)
    .map((k) => {
      const c = cfg[k],
        P = pgPeople_(ss, c).map((p) => ({ name: p.name, s: pgCurrent_(sigs, c, p.name) }));
      return { title: k, total: P.length, signed: P.filter((p) => p.s).length, missing: P.filter((p) => !p.s).map((p) => p.name), cosign: c.cosign ? P.filter((p) => p.s && !p.s.mgr).map((p) => p.name) : [] };
    });
}

const pgSame_ = (a, b) => String(a || '').trim().toLowerCase().replace(/\s+/g, ' ') === String(b || '').trim().toLowerCase().replace(/\s+/g, ' ');
function pgLocked_(fn) {
  const lock = LOCK_();
  lock.waitLock(15000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}
/** Sign a page. The app sends the fingerprint of the wording on screen, so nobody signs words they haven't seen. */
function pgSign_(ss, me, a) {
  const c = pgCfg_(ss)[String(a.page || '').trim()];
  if (!c || !c.on) throw new Error("That page isn't open for signing");
  if (!pgNeeds_(c, me.name, me.role)) throw new Error("You don't need to sign this one");
  if (!a.agree) throw new Error('Check the box to agree');
  if (!pgSame_(a.signature, me.name)) throw new Error('Type your full name exactly: ' + me.name);
  const text = pgText_(ss, c.page);
  if (!text.secs.length) throw new Error('That page is empty');
  if (text.id !== String(a.textId || '') || c.version !== String(a.version || '')) throw new Error('This page was just updated. Close it, open it again and read the new wording first.');
  if (text.json.length > 49000) throw new Error('That page is too long to sign. Ask a manager to split it.');
  const id = 's' + newId_(8),
    now = new Date();
  const fresh = pgLocked_(() => {
    const sh = trTab_(ss, 'Page signatures');
    if (pgCurrent_(pgSigs_(ss, true), c, me.name)) return false;
    const vs = trTab_(ss, 'Page versions');
    if (!vals_(vs).some((r) => String(r[0]).trim() === c.page && String(r[2]) === text.id)) vs.appendRow([c.page, "'" + c.version, "'" + text.id, text.json, now]);
    sh.appendRow([id, c.page, "'" + c.version, me.name, clean_(a.signature, 80), now, '', '', '', "'" + text.id, '']);
    SpreadsheetApp.flush();
    return true;
  });
  dirty_(['Page signatures', 'Page versions']);
  if (fresh) {
    pgFile_(ss, c, id);
    if (c.cosign) pgTellManagers_(ss, me, c);
  }
  return trResPayload_(me);
}
/** A manager signs after the employee. */
function pgCosign_(ss, me, a) {
  const s = pgSigs_(ss, true).find((x) => x.id === String(a.id));
  if (!s) throw new Error('That signature is gone. Reload and try again.');
  if (s.name === me.name) throw new Error('Another manager signs your own');
  if (!pgSame_(a.signature, me.name)) throw new Error('Type your full name exactly: ' + me.name);
  const c = pgCfg_(ss)[s.page];
  if (!c || !c.cosign) throw new Error("That page doesn't need a manager's signature");
  if (c.version !== s.version) throw new Error('That was for an older version. They need to sign the new one first.');
  if (!s.mgr) {
    pgLocked_(() => {
      const sh = ss.getSheetByName('Page signatures'),
        now = pgSigs_(ss, true).find((x) => x.id === s.id);
      if (now && !now.mgr) sh.getRange(now.row, 7, 1, 2).setValues([[me.name, new Date()]]);
      SpreadsheetApp.flush();
    });
    dirty_('Page signatures');
    pgFile_(ss, c, s.id);
  }
  return trResPayload_(me);
}
/** The area someone looks after (ordering, training…). A manager can set or change it at any time; it isn't part of the signed text. */
function pgArea_(ss, me, a) {
  const area = clean_(a.area, 120);
  const s = pgLocked_(() => {
    const x = pgSigs_(ss, true).find((y) => y.id === String(a.id));
    if (!x) throw new Error('They need to sign first');
    ss.getSheetByName('Page signatures').getRange(x.row, 11).setValue(area);
    return x;
  });
  dirty_('Page signatures');
  const c = pgCfg_(ss)[s.page];
  trLog_(ss, ((c && c.area) || 'Area') + ' · ' + (area || 'none'), s.name, me.name, 'Assigned', '');
  return trResPayload_(me);
}
/** The PDF for one signature, into the person's HR folder. A folder problem never undoes the signature itself. */
function pgFile_(ss, c, id) {
  try {
    const s = pgSigs_(ss, true).find((x) => x.id === id),
      ver = vals_(ss.getSheetByName('Page versions')).find((r) => String(r[0]).trim() === s.page && String(r[2]) === s.textId),
      secs = JSON.parse(ver[3]),
      e = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;'),
      body = secs.map((x) => '<h2 style="font-size:12.5pt;color:#1e5662;margin:18px 0 4px">' + e(x.t) + '</h2>' + trMd_(x.x).filter((b) => typeof b === 'string').join('')).join(''),
      who = trPerson_(ss, s.name),
      wait = c.cosign && !s.mgr;
    const sig =
      '<div class="sig"><b>Signed:</b> ' + e(s.name) + (who ? ' (' + who.role + ')' : '') + ' · ' + e(pgWhen_(ss, s.at)) + '<br>I have read this and agree to follow it.</div>' +
      (c.cosign ? '<div class="sig"><b>Manager:</b> ' + (s.mgr ? e(s.mgr) + ' · ' + e(pgWhen_(ss, s.mgrAt)) : '<i>Awaiting the manager\'s signature.</i>') + '</div>' : '');
    const f = trPdf_(ss, trHrFolder_(ss, s.name), trStamp_(ss) + ' ' + s.page + (wait ? ' (awaiting manager)' : ' (signed)'), s.page, 'Version ' + s.version + ' · ' + s.name, [], body + sig);
    const old = driveId_2(s.pdf);
    ss.getSheetByName('Page signatures').getRange(s.row, 9).setValue(f.getUrl());
    dirty_('Page signatures');
    const sh = trTab_(ss, 'HR log'),
      i = vals_(sh).findIndex((r) => String(r[0]) === id);
    if (i >= 0) {
      sh.getRange(i + 2, 6, 1, 2).setValues([['Signed', f.getUrl()]]);
      dirty_('HR log');
    } else trLog_(ss, s.page, s.name, s.name, wait ? 'Awaiting manager signature' : 'Signed', f.getUrl(), id);
    if (old)
      try {
        DriveApp.getFileById(old).setTrashed(true);
      } catch (x) {}
  } catch (err) {
    console.warn('page signature PDF: ' + err);
  }
}
function pgTellManagers_(ss, me, c) {
  try {
    push_(
      ss,
      rv_(ss, 'Users')
        .filter((r) => truthy_(r[3]) && r[6] && role_(r[1]) === 'Manager' && String(r[6]) !== me.id)
        .map((r) => ({ uid: String(r[6]), kind: 'news', title: c.page + ' to sign', body: me.name + ' signed. It needs your signature too.', url: '?go=tests', tag: 'pgsign' }))
    );
  } catch (e) {}
}
/** Managers set up signing for a page. mode: save (who, manager signs too, leave out, area), start, resign (everyone signs again), off. */
function pgSetup_(ss, me, a) {
  const page = String(a.page || '').trim();
  if (!pgLivePages_(ss)[page]) throw new Error('That page is no longer in Resources');
  pgLocked_(() => {
    const sh = trTab_(ss, 'Page signing'),
      v = vals_(sh),
      i = v.findIndex((r) => String(r[0]).trim() === page),
      cur = i >= 0 ? v[i] : [page, PG_WHO_[1], false, 1, 'Draft', '', ''],
      row = [page, cur[1], cur[2] === true || truthy_(cur[2]), Number(cur[3]) || 1, String(cur[4] || 'Draft'), cur[5] || '', cur[6] || ''];
    if (a.mode === 'save') {
      if (PG_WHO_.indexOf(a.who) < 0) throw new Error('Pick who signs it');
      const bad = pgNames_(a.skip).filter((n) => !trPerson_(ss, n));
      if (bad.length) throw new Error('No active team member named ' + bad.join(', '));
      row[1] = a.who;
      row[2] = a.cosign === '1' || a.cosign === true;
      row[5] = pgNames_(a.skip).map((n) => trPerson_(ss, n).name).join(', ');
      row[6] = clean_(a.area, 60);
      if (/^off$/i.test(row[4])) row[4] = 'Draft';
    } else if (a.mode === 'start') row[4] = 'On';
    else if (a.mode === 'resign') row[3]++;
    else if (a.mode === 'off') row[4] = 'Off';
    else throw new Error('Unknown request');
    if (i >= 0) sh.getRange(i + 2, 1, 1, 7).setValues([row]);
    else sh.appendRow(row);
    SpreadsheetApp.flush();
  });
  delete MEMO_.pgCfg;
  dirty_('Page signing');
  return trResPayload_(me);
}
