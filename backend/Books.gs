/**
 * The Shop – Manager › Financial › QuickBooks (server 5.45+). Managers only.
 *
 * Pull: the QuickBooks Online Profit and Loss for the Financial tab's dates (income, COGS, expenses, net income).
 * Push: expenses logged in the app go to the "QB expenses" tab, and each one can be sent to QuickBooks as an Expense
 *       (a Purchase: paid from a bank or credit card account, booked to one expense category).
 *
 * Setup (once per shop): create an app at developer.intuit.com (Accounting scope), add this script's /exec address as
 * its Redirect URI, then in the app: Manager › Financial › QuickBooks › paste the Client ID and Client secret › Connect.
 * The keys and QuickBooks sign-in live in Script Properties (never on a sheet tab):
 *   QB_CLIENT_ID, QB_CLIENT_SECRET, QB_MODE (production | sandbox), QB_REALM, QB_REFRESH, QB_COMPANY, QB_CONNECTED
 *
 * Deliberately simple: one expense line per entry, no receipt upload, no bank matching. If the bank feed is connected
 * in QuickBooks, the bank transaction for an expense sent from here shows up as a "Match" in Banking: match it, don't add it.
 */
const QB_MINOR_ = 75;
const QB_TAB_ = 'QB expenses';
const QB_HEAD_ = ['ID', 'Date', 'Vendor', 'Amount', 'Category', 'Category ID (do not edit)', 'Paid from', 'Paid from ID (do not edit)', 'Note', 'Added by', 'Added at', 'QuickBooks ID', 'Sent at', 'Receipt'];

function books_(token, call, args) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token);
  // Leads can log expenses (and scan receipts) for a manager to review and send; everything else is managers only
  const LEAD_CALLS = ['status', 'accounts', 'expenses', 'addExpense', 'readReceipt', 'delExpense'];
  if (me.role !== 'Manager' && !(me.role === 'Lead' && LEAD_CALLS.indexOf(call) >= 0)) throw new Error('Only managers can use QuickBooks');
  const lead = me.role !== 'Manager';
  needFeature_('financial');
  needFeature_('finBooks');
  args = args || {};
  const R = {
    status: () => qbStatus_(ss),
    saveKeys: () => qbSaveKeys_(ss, me, args),
    connectUrl: () => ({ url: qbConnectUrl_(ss, me) }),
    disconnect: () => qbDisconnect_(ss, me),
    pnl: () => qbPnl_(args),
    accounts: () => qbAccounts_(!!args.fresh),
    expenses: () => ({ rows: qbMine_(qbExpenseRows_(ss).slice(-60).reverse(), me, lead) }),
    addExpense: () => {
      const r = qbAddExpense_(ss, me, Object.assign({}, args, lead ? { send: false } : {}));
      r.rows = qbMine_(r.rows, me, lead);
      return r;
    },
    sendExpense: () => qbSendExpense_(ss, me, String(args.id || '')),
    delExpense: () => {
      const x = qbExpenseRows_(ss).find((r) => r.id === String(args.id || ''));
      if (lead && x && x.by !== me.name) throw new Error('You can only delete expenses you logged');
      const r = qbDelExpense_(ss, me, String(args.id || ''));
      r.rows = qbMine_(r.rows, me, lead);
      return r;
    },
    readReceipt: () => qbReadReceipt_(ss, me, args),
  }[call];
  if (!R) throw new Error('Unknown QuickBooks request');
  const out = Object.assign({ ok: true }, R());
  if (lead && call === 'status') ['redirect', 'connectedAt', 'mode'].forEach((k) => delete out[k]);
  return out;
}
/** A Lead sees only the expenses they logged. */
const qbMine_ = (rows, me, lead) => (lead ? (rows || []).filter((r) => r.by === me.name) : rows);

/* ---------- keys, sign-in, tokens ---------- */
const qbProp_ = (k) => PROPS_().getProperty(k) || '';
const qbRedirect_ = (ss) => setting_(ss, 'Server address') || APP_().getService().getUrl();
const qbBase_ = () => (qbProp_('QB_MODE') === 'sandbox' ? 'https://sandbox-quickbooks.api.intuit.com' : 'https://quickbooks.api.intuit.com');
function qbStatus_(ss) {
  return {
    configured: !!(qbProp_('QB_CLIENT_ID') && qbProp_('QB_CLIENT_SECRET')),
    connected: !!(qbProp_('QB_REFRESH') && qbProp_('QB_REALM')),
    company: qbProp_('QB_COMPANY'),
    connectedAt: qbProp_('QB_CONNECTED'),
    mode: qbProp_('QB_MODE') || 'production',
    redirect: qbRedirect_(ss),
  };
}
function qbSaveKeys_(ss, me, a) {
  const id = String(a.clientId || '').trim(),
    sec = String(a.clientSecret || '').trim(),
    mode = a.mode === 'sandbox' ? 'sandbox' : 'production';
  if (!id || !sec) throw new Error('Paste both the Client ID and the Client secret');
  const p = PROPS_();
  p.setProperties({ QB_CLIENT_ID: id, QB_CLIENT_SECRET: sec, QB_MODE: mode });
  ['QB_REFRESH', 'QB_REALM', 'QB_COMPANY', 'QB_CONNECTED'].forEach((k) => p.deleteProperty(k)); // new keys = connect again
  CACHE_().remove('QB_ACCESS');
  qbAudit_(ss, me, 'QuickBooks: saved app keys (' + mode + ')');
  return qbStatus_(ss);
}
function qbConnectUrl_(ss, me) {
  const id = qbProp_('QB_CLIENT_ID');
  if (!id) throw new Error('Save the QuickBooks Client ID and secret first');
  const state = newId_(24);
  CACHE_().put('QB_STATE_' + state, me.name, 900); // 15 minutes to finish signing in
  return (
    'https://appcenter.intuit.com/connect/oauth2?client_id=' + encodeURIComponent(id) +
    '&response_type=code&scope=com.intuit.quickbooks.accounting&redirect_uri=' + encodeURIComponent(qbRedirect_(ss)) +
    '&state=' + state
  );
}
/** doGet: QuickBooks sends the manager back here after they approve the connection. */
function booksCallback_(e) {
  const P = e.parameter || {},
    page = (title, msg) =>
      HtmlService.createHtmlOutput('<div style="font:16px/1.5 -apple-system,sans-serif;max-width:480px;margin:48px auto;padding:0 20px"><h2>' + esc_(title) + '</h2><p>' + msg + '</p></div>')
        .setTitle(title)
        .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  try {
    if (P.error) return page("QuickBooks wasn't connected", esc_(P.error_description || P.error) + '. Close this tab and try again from the app.');
    const ss = SpreadsheetApp.getActive(),
      who = CACHE_().get('QB_STATE_' + String(P.state || ''));
    if (!who) return page('That link expired', 'Close this tab and tap Connect QuickBooks in the app again.');
    CACHE_().remove('QB_STATE_' + P.state);
    const t = qbToken_({ grant_type: 'authorization_code', code: String(P.code), redirect_uri: qbRedirect_(ss) });
    PROPS_().setProperties({ QB_REALM: String(P.realmId), QB_REFRESH: t.refresh_token, QB_CONNECTED: new Date().toISOString() });
    CACHE_().put('QB_ACCESS', t.access_token, 3000);
    let name = '';
    try {
      const ci = qbGet_('/companyinfo/' + P.realmId);
      name = (ci.CompanyInfo && ci.CompanyInfo.CompanyName) || '';
    } catch (err) {}
    PROPS_().setProperty('QB_COMPANY', name);
    qbAudit_(ss, { name: who }, 'QuickBooks: connected ' + (name || P.realmId));
    return page('QuickBooks is connected', 'Connected to <b>' + esc_(name || 'your company') + '</b>. Close this tab and go back to the app (tap ↻ Refresh on the Financial tab).');
  } catch (err) {
    return page("QuickBooks wasn't connected", esc_(String(err.message || err)));
  }
}
function qbToken_(form) {
  const res = UrlFetchApp.fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
    method: 'post',
    payload: form,
    headers: { Accept: 'application/json', Authorization: 'Basic ' + Utilities.base64Encode(qbProp_('QB_CLIENT_ID') + ':' + qbProp_('QB_CLIENT_SECRET')) },
    muteHttpExceptions: true,
  });
  let j = {};
  try {
    j = JSON.parse(res.getContentText());
  } catch (e) {}
  if (res.getResponseCode() !== 200 || !j.access_token) {
    const tid = qbTid_(res);
    console.warn('QuickBooks sign-in error ' + res.getResponseCode() + ' intuit_tid=' + tid);
    if (j.error === 'invalid_grant' && form.grant_type === 'refresh_token') {
      PROPS_().deleteProperty('QB_REFRESH');
      throw new Error('QuickBooks signed this app out – tap Connect QuickBooks again');
    }
    throw new Error('QuickBooks sign-in failed: ' + (j.error_description || j.error || 'HTTP ' + res.getResponseCode()) + (tid ? ' (Intuit ref ' + tid + ')' : ''));
  }
  return j;
}
/** A working access token (an hour long); the refresh token changes as it's used, so the new one is always saved. */
function qbAccess_() {
  const c = CACHE_().get('QB_ACCESS');
  if (c) return c;
  if (!qbProp_('QB_REFRESH')) throw new Error('QuickBooks isn’t connected');
  const lock = LOCK_();
  lock.waitLock(20000);
  try {
    const again = CACHE_().get('QB_ACCESS');
    if (again) return again;
    const t = qbToken_({ grant_type: 'refresh_token', refresh_token: qbProp_('QB_REFRESH') });
    if (t.refresh_token) PROPS_().setProperty('QB_REFRESH', t.refresh_token);
    CACHE_().put('QB_ACCESS', t.access_token, 3000);
    return t.access_token;
  } finally {
    lock.releaseLock();
  }
}
function qbCall_(method, path, body, retried) {
  const sep = path.indexOf('?') >= 0 ? '&' : '?',
    res = UrlFetchApp.fetch(qbBase_() + '/v3/company/' + qbProp_('QB_REALM') + path + sep + 'minorversion=' + QB_MINOR_, {
      method,
      contentType: 'application/json',
      payload: body ? JSON.stringify(body) : undefined,
      headers: { Accept: 'application/json', Authorization: 'Bearer ' + qbAccess_() },
      muteHttpExceptions: true,
    });
  const code = res.getResponseCode();
  if (code === 401 && !retried) {
    CACHE_().remove('QB_ACCESS');
    return qbCall_(method, path, body, true);
  }
  let j = {};
  try {
    j = JSON.parse(res.getContentText());
  } catch (e) {}
  const tid = qbTid_(res);
  if (code >= 300 || j.Fault) {
    const f = j.Fault && j.Fault.Error && j.Fault.Error[0];
    console.warn('QuickBooks error ' + code + ' ' + method + ' ' + path.split('?')[0] + ' intuit_tid=' + tid);
    throw new Error('QuickBooks: ' + (f ? f.Detail || f.Message : 'HTTP ' + code) + (tid ? ' (Intuit ref ' + tid + ')' : ''));
  }
  if (tid) PROPS_().setProperty('QB_LAST_TID', tid + ' ' + new Date().toISOString());
  return j;
}
const qbGet_ = (path) => qbCall_('get', path);
/** Intuit's transaction ID for a response (intuit_tid header) – their support asks for it when troubleshooting. */
function qbTid_(res) {
  try {
    const h = res.getAllHeaders(),
      k = Object.keys(h).find((x) => x.toLowerCase() === 'intuit_tid');
    return k ? String(h[k]) : '';
  } catch (e) {
    return '';
  }
}
function qbDisconnect_(ss, me) {
  try {
    UrlFetchApp.fetch('https://developer.api.intuit.com/v2/oauth2/tokens/revoke', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ token: qbProp_('QB_REFRESH') }),
      headers: { Accept: 'application/json', Authorization: 'Basic ' + Utilities.base64Encode(qbProp_('QB_CLIENT_ID') + ':' + qbProp_('QB_CLIENT_SECRET')) },
      muteHttpExceptions: true,
    });
  } catch (e) {}
  ['QB_REFRESH', 'QB_REALM', 'QB_COMPANY', 'QB_CONNECTED'].forEach((k) => PROPS_().deleteProperty(k));
  CACHE_().remove('QB_ACCESS');
  CACHE_().remove('QB_ACCTS2');
  qbAudit_(ss, me, 'QuickBooks: disconnected');
  return qbStatus_(ss);
}
function qbAudit_(ss, me, what) {
  try {
    if (!ss.getSheetByName('Audit')) buildTab_(ss, 'Audit');
    ss.getSheetByName('Audit').appendRow([new Date(), me.name, what]);
  } catch (e) {}
}

/* ---------- pull: Profit and Loss ---------- */
function qbPnl_(a) {
  const ok = (d) => /^\d{4}-\d\d-\d\d$/.test(String(d || ''));
  if (!ok(a.from) || !ok(a.to)) throw new Error('Pick the dates first');
  const r = qbGet_('/reports/ProfitAndLoss?start_date=' + a.from + '&end_date=' + a.to + (a.basis === 'Cash' || a.basis === 'Accrual' ? '&accounting_method=' + a.basis : ''));
  const num = (v) => (v === '' || v == null || isNaN(Number(v)) ? 0 : Number(v));
  const sum = (row) => (row && row.Summary && row.Summary.ColData ? num(row.Summary.ColData[1] && row.Summary.ColData[1].value) : 0);
  const lines = (row) =>
    ((row && row.Rows && row.Rows.Row) || [])
      .map((x) =>
        x.type === 'Section' || x.Summary
          ? { name: String((x.Header && x.Header.ColData && x.Header.ColData[0].value) || ''), v: sum(x) }
          : { name: String((x.ColData && x.ColData[0].value) || ''), v: num(x.ColData && x.ColData[1] && x.ColData[1].value) }
      )
      .filter((x) => x.name && x.v);
  const G = {};
  ((r.Rows && r.Rows.Row) || []).forEach((row) => row.group && (G[row.group] = row));
  return {
    from: a.from,
    to: a.to,
    basis: (r.Header && r.Header.ReportBasis) || '',
    company: qbProp_('QB_COMPANY'),
    income: sum(G.Income),
    cogs: sum(G.COGS),
    gross: sum(G.GrossProfit),
    expenses: sum(G.Expenses),
    otherIncome: sum(G.OtherIncome),
    otherExpenses: sum(G.OtherExpenses),
    net: sum(G.NetIncome),
    incomeLines: lines(G.Income),
    cogsLines: lines(G.COGS),
    expenseLines: lines(G.Expenses).concat(lines(G.OtherExpenses)).sort((x, y) => y.v - x.v),
  };
}

/* ---------- accounts for the expense form (kept an hour) ---------- */
/* Only what comes up in a day's running of the shop: supplies, food and drink costs, small tools, repairs, office,
   marketing, meals, shipping, fuel. Taxes, licenses, fees, payroll, rent, insurance and the like are left to QuickBooks. */
const QB_OPS_SUB_ = ['SuppliesMaterials', 'SuppliesMaterialsCogs', 'OfficeGeneralAdministrativeExpenses', 'OfficeExpenses', 'RepairMaintenance', 'AdvertisingPromotional', 'EntertainmentMeals', 'PromotionalMeals', 'TravelMeals', 'Auto', 'ShippingFreightDelivery', 'ShippingFreightDeliveryCos', 'OtherCostsOfServiceCos'];
const QB_OPS_NAME_ = /suppl|small tools|tools|equipment|repair|mainten|office|advertis|marketing|meal|food|milk|dairy|coffee|\btea\b|bever|syrup|bakery|pastr|ingredient|\bcups?\b|paper|dispos|clean|janitor|shipping|deliver|postage|\bgas\b|fuel|auto|mileage|cost of goods|cogs|merchandise|inventory/i;
const QB_NOT_OPS_ = /tax|licen|fee|interest|payroll|wage|salar|\brent\b|building|lease|insur|depreci|amortiz|bank|penalt|legal|professional|commission|contribut|charit|uncategor|accountant|loan|owner|draw|utilit|subscri|software|dues/i;
function qbAccounts_(fresh) {
  const c = CACHE_();
  if (!fresh) {
    const hit = c.get('QB_ACCTS2');
    if (hit) return JSON.parse(hit);
  }
  const q = (where) => (qbGet_('/query?query=' + encodeURIComponent('select * from Account where ' + where + ' maxresults 1000')).QueryResponse.Account || []),
    byName = (x, y) => (x.name < y.name ? -1 : 1);
  const cats = q("AccountType in ('Expense', 'Cost of Goods Sold', 'Other Expense') and Active = true")
    .filter((x) => {
      const n = String(x.FullyQualifiedName || x.Name);
      if (QB_NOT_OPS_.test(n)) return false;
      return x.AccountType === 'Cost of Goods Sold' || QB_OPS_SUB_.indexOf(String(x.AccountSubType)) >= 0 || QB_OPS_NAME_.test(n);
    })
    .map((x) => ({ id: String(x.Id), name: String(x.FullyQualifiedName || x.Name), type: String(x.AccountType) }))
    .sort(byName);
  // Paid from: the checking account (debit card), the credit card ending 2267, and cash – nothing else
  const pay = [];
  q("AccountType in ('Bank', 'Credit Card') and Active = true").forEach((x) => {
    const n = String(x.FullyQualifiedName || x.Name),
      num = String(x.AcctNum || ''),
      sub = String(x.AccountSubType || '');
    let kind = '';
    if (x.AccountType === 'Credit Card' && /2267/.test(n + ' ' + num)) kind = 'card';
    else if (x.AccountType === 'Bank' && (sub === 'CashOnHand' || /\bcash\b|petty/i.test(n))) kind = 'cash';
    else if (x.AccountType === 'Bank' && sub === 'Checking' && !/saving/i.test(n)) kind = 'debit';
    if (kind) pay.push({ id: String(x.Id), name: n + (kind === 'debit' ? ' (debit)' : kind === 'card' && !/2267/.test(n) ? ' ••2267' : ''), type: String(x.AccountType), kind });
  });
  pay.sort((a, b) => ['debit', 'card', 'cash'].indexOf(a.kind) - ['debit', 'card', 'cash'].indexOf(b.kind));
  const out = { categories: cats, payFrom: pay, noCash: !pay.some((p) => p.kind === 'cash') };
  try {
    c.put('QB_ACCTS2', JSON.stringify(out), 3600);
  } catch (e) {}
  return out;
}

/* ---------- push: the QB expenses tab ---------- */
function qbSheet_(ss) {
  let sh = ss.getSheetByName(QB_TAB_);
  if (!sh) {
    sh = ss.insertSheet(QB_TAB_);
    sh.getRange(1, 1, 1, QB_HEAD_.length).setValues([QB_HEAD_]).setFontWeight('bold');
    sh.setFrozenRows(1);
  } else if (sh.getRange(1, QB_HEAD_.length).getValue() !== QB_HEAD_[QB_HEAD_.length - 1]) sh.getRange(1, 1, 1, QB_HEAD_.length).setValues([QB_HEAD_]).setFontWeight('bold');
  return sh;
}
function qbExpenseRows_(ss) {
  const sh = ss.getSheetByName(QB_TAB_);
  if (!sh || sh.getLastRow() < 2) return [];
  const tz = ss.getSpreadsheetTimeZone(),
    d = (v) => (v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : String(v || '').slice(0, 10));
  return sh
    .getRange(2, 1, sh.getLastRow() - 1, QB_HEAD_.length)
    .getValues()
    .map((r, i) => ({ row: i + 2, id: String(r[0]), date: d(r[1]), vendor: String(r[2]), amount: Number(r[3]) || 0, cat: String(r[4]), catId: String(r[5]), from: String(r[6]), fromId: String(r[7]), note: String(r[8]), by: String(r[9]), qbId: String(r[11]), sent: r[12] instanceof Date ? r[12].toISOString() : String(r[12] || ''), receipt: String(r[13] || '') }))
    .filter((x) => x.id);
}
function qbAddExpense_(ss, me, a) {
  const amt = Math.round(Number(String(a.amount || '').replace(/[$,\s]/g, '')) * 100) / 100;
  if (!/^\d{4}-\d\d-\d\d$/.test(String(a.date || ''))) throw new Error('Pick the date');
  if (!(amt > 0)) throw new Error('Type the amount');
  if (!a.catId) throw new Error('Pick a category');
  if (!a.fromId) throw new Error('Pick what it was paid from');
  const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
  let receipt = '';
  if (a.receiptId)
    try {
      receipt = DriveApp.getFileById(String(a.receiptId)).getUrl();
    } catch (e) {}
  const id = newId_(10),
    lock = LOCK_();
  lock.waitLock(20000);
  try {
    qbSheet_(ss).appendRow([id, String(a.date), clip(a.vendor, 100), amt, clip(a.cat, 200), String(a.catId), clip(a.from, 200), String(a.fromId), clip(a.note, 500), me.name, new Date(), '', '', receipt]);
  } finally {
    lock.releaseLock();
  }
  if (a.send) {
    try {
      const r = qbSendExpense_(ss, me, id);
      return { id, attachErr: r.attachErr, rows: r.rows };
    } catch (e) {
      return { id, sendError: String(e.message || e), rows: qbExpenseRows_(ss).slice(-60).reverse() };
    }
  }
  return { id, rows: qbExpenseRows_(ss).slice(-60).reverse() };
}
function qbSendExpense_(ss, me, id) {
  // No script lock around the QuickBooks call (getting a token can take the lock itself); a short cache marker stops a double tap sending twice.
  const c = CACHE_(),
    mark = 'QB_SEND_' + id;
  if (c.get(mark)) throw new Error('That one is being sent – give it a moment');
  c.put(mark, '1', 90);
  try {
    const x = qbExpenseRows_(ss).find((r) => r.id === id);
    if (!x) throw new Error('That expense is gone');
    if (x.qbId) throw new Error('That one is already in QuickBooks');
    const acc = qbAccounts_(false),
      from = acc.payFrom.find((p) => p.id === x.fromId);
    const memo = [x.vendor, x.note].filter(Boolean).join(' – ');
    const res = qbCall_('post', '/purchase', {
      PaymentType: from && from.type === 'Credit Card' ? 'CreditCard' : 'Cash',
      AccountRef: { value: x.fromId },
      TxnDate: x.date,
      PrivateNote: (memo + ' (from the team app, ' + me.name + ')').slice(0, 4000),
      Line: [{ DetailType: 'AccountBasedExpenseLineDetail', Amount: x.amount, Description: memo.slice(0, 4000), AccountBasedExpenseLineDetail: { AccountRef: { value: x.catId } } }],
    });
    const qid = String((res.Purchase && res.Purchase.Id) || '');
    let attachErr = '';
    if (qid && x.receipt)
      try {
        qbAttach_(qid, x.receipt);
      } catch (e) {
        attachErr = String(e.message || e);
      }
    const lock = LOCK_();
    lock.waitLock(20000);
    try {
      const now = qbExpenseRows_(ss).find((r) => r.id === id); // rows may have moved while QuickBooks answered
      if (now) qbSheet_(ss).getRange(now.row, 12, 1, 2).setValues([[qid, new Date()]]);
    } finally {
      lock.releaseLock();
    }
    qbAudit_(ss, me, 'QuickBooks: sent expense ' + x.vendor + ' $' + x.amount + ' (QuickBooks #' + qid + ')');
    return { qbId: qid, attachErr, rows: qbExpenseRows_(ss).slice(-60).reverse() };
  } finally {
    c.remove(mark);
  }
}
function qbDelExpense_(ss, me, id) {
  const lock = LOCK_();
  lock.waitLock(20000);
  try {
    const x = qbExpenseRows_(ss).find((r) => r.id === id);
    if (!x) throw new Error('That expense is gone');
    if (x.qbId) throw new Error('It’s already in QuickBooks – delete it there instead');
    qbSheet_(ss).deleteRow(x.row);
    qbAudit_(ss, me, 'QuickBooks: deleted unsent expense ' + x.vendor + ' $' + x.amount);
  } finally {
    lock.releaseLock();
  }
  return { rows: qbExpenseRows_(ss).slice(-60).reverse() };
}

/* ---------- receipts: saved to the shop's Drive (Receipts folder), read with Google Drive's text recognition, and the
   expense form filled in with what it found. The photo goes on the QuickBooks expense as an attachment when it's sent. ---------- */
function qbReadReceipt_(ss, me, a) {
  const m = /^data:(image\/(?:jpeg|png|webp|heic));base64,(.+)$/.exec(String(a.photo || ''));
  if (!m) throw new Error('That photo couldn’t be read – try again');
  const tz = ss.getSpreadsheetTimeZone(),
    blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], 'Receipt ' + Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HHmmss') + ' ' + me.name + (m[1] === 'image/png' ? '.png' : '.jpg'));
  const file = DriveApp.getFolderById(shopFolder_(ss, 'Receipts folder', 'Receipts')).createFile(blob);
  const text = driveOcr_(file.getId());
  let acc = { categories: [], payFrom: [] };
  try {
    acc = qbAccounts_(false);
  } catch (e) {}
  const sug = qbParseReceipt_(String(text || ''), acc, qbExpenseRows_(ss), Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'));
  return { receiptId: file.getId(), receiptUrl: file.getUrl(), read: !!String(text).trim(), suggest: sug };
}
/** The words in a photo that's already in Drive (Google Drive's text recognition); '' when it can't be read. Receipts and odometer photos. */
function driveOcr_(id) {
  let text = '';
  const tok = APP_().getOAuthToken(),
    api = 'https://www.googleapis.com/drive/v3/files/';
  try {
    const cp = UrlFetchApp.fetch(api + id + '/copy?ocrLanguage=en&fields=id', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ name: 'OCR tmp', mimeType: 'application/vnd.google-apps.document' }),
      headers: { Authorization: 'Bearer ' + tok },
      muteHttpExceptions: true,
    });
    const doc = JSON.parse(cp.getContentText() || '{}');
    if (doc.id) {
      text = UrlFetchApp.fetch(api + doc.id + '/export?mimeType=text/plain', { headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true }).getContentText();
      UrlFetchApp.fetch(api + doc.id, { method: 'delete', headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true });
    }
  } catch (e) {
    console.warn('Photo text: ' + e);
  }
  return String(text || '');
}
function qbParseReceipt_(text, acc, rows, today) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean),
    out = { found: [] },
    money = (l) => (l.match(/-?\$?\s?\d{1,3}(?:,\d{3})*\.\d{2}\b|-?\$?\s?\d+\.\d{2}\b/g) || []).map((x) => Number(x.replace(/[$,\s]/g, ''))).filter((v) => v > 0 && v < 20000);
  // amount: the grand total line (not subtotal/tax/savings), else the next line's number, else the biggest amount
  let amt = null;
  const strong = /(grand\s*total|amount\s*due|balance\s*due|total\s*due|^total\b|\btotal\s*(sale|amount|usd|\$)?\s*[:$]?\s*[\d$]|\btotal$)/i,
    weak = /sub\s*-?\s*total|tax|saving|discount|items?\s*sold|# ?items|tip|change|tendered|points/i;
  lines.forEach((l, i) => {
    if (!strong.test(l) || weak.test(l)) return;
    const v = money(l).concat(money(l).length ? [] : money(lines[i + 1] || ''));
    if (v.length) amt = v[v.length - 1];
  });
  if (amt == null) {
    const all = lines.flatMap(money);
    if (all.length) amt = Math.max.apply(null, all);
  } else out.found.push('amount');
  if (amt != null) out.amount = amt.toFixed(2);
  // date
  const mon = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 },
    pad = (n) => String(n).padStart(2, '0'),
    okDate = (y, mo, d) => {
      if (y < 100) y += 2000;
      const s = y + '-' + pad(mo) + '-' + pad(d);
      return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && s <= today && s >= String(Number(today.slice(0, 4)) - 1) + today.slice(4) ? s : '';
    };
  for (const l of lines) {
    let m, s = '';
    if ((m = /\b(20\d\d)-(\d\d)-(\d\d)\b/.exec(l))) s = okDate(+m[1], +m[2], +m[3]);
    else if ((m = /\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})\b/.exec(l))) s = okDate(+m[3], +m[1], +m[2]);
    else if ((m = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2}),?\s+(20\d\d)\b/i.exec(l))) s = okDate(+m[3], mon[m[1].toLowerCase()], +m[2]);
    if (s) {
      out.date = s;
      out.found.push('date');
      break;
    }
  }
  // vendor: one used before, a known chain, or the first line that looks like a name
  const known = rows.map((r) => r.vendor).filter(Boolean),
    chains = ['Costco', "Sam's Club", 'Sysco', 'Restaurant Depot', 'WebstaurantStore', 'Walmart', 'Target', 'Kroger', 'H-E-B', 'Tom Thumb', 'Aldi', 'Whole Foods', 'Trader Joe', 'Home Depot', "Lowe's", 'Ace Hardware', 'Harbor Freight', 'Staples', 'Office Depot', 'USPS', 'UPS', 'FedEx', 'Amazon', 'Shell', 'Exxon', 'Chevron', 'QuikTrip', '7-Eleven', 'Walgreens', 'CVS', 'Central Market', 'Sprouts', 'Dollar Tree', 'Michaels', 'Hobby Lobby'],
    top = lines.slice(0, 10).join(' ').toLowerCase().replace(/[^a-z0-9 ]/g, ''),
    norm = (v) => v.toLowerCase().replace(/[^a-z0-9 ]/g, '');
  let vendor = known.concat(chains).find((v) => norm(v).length > 2 && top.indexOf(norm(v)) >= 0) || '';
  if (!vendor) {
    const l = lines.slice(0, 6).find((x) => /[a-z]{3}/i.test(x) && !/receipt|welcome|thank|store\s*#|\d{3}[-.)\s]\d{3}|street|\bst\b|\bave\b|\brd\b|\bblvd\b|suite|www\.|http|invoice|order/i.test(x));
    if (l) vendor = l.length > 40 ? l.slice(0, 40) : l;
    if (vendor && vendor === vendor.toUpperCase()) vendor = vendor.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
  } else out.found.push('vendor');
  if (vendor) out.vendor = vendor;
  // category: what this vendor was booked to last time, else a guess from the kind of store
  const cats = acc.categories || [],
    findCat = (re) => cats.find((c) => re.test(c.name));
  const prev = vendor ? rows.find((r) => norm(r.vendor) === norm(vendor) && r.catId) : null;
  let cat = prev && cats.some((c) => c.id === prev.catId) ? cats.find((c) => c.id === prev.catId) : null;
  if (!cat) {
    const v = norm(vendor + ' ' + top);
    const guess = [
      [/home depot|lowes|ace hardware|harbor freight|hardware/, /repair|mainten|small tools|tools|equipment/i],
      [/\busps\b|\bups\b|fedex|postage|shipping/, /shipping|postage|deliver/i],
      [/shell|exxon|chevron|quiktrip|7eleven|fuel|gasoline/, /fuel|\bgas\b|auto|mileage/i],
      [/staples|office depot|officemax/, /office/i],
      [/canva|meta|facebook|instagram|vistaprint|google ads/, /advertis|marketing/i],
      [/costco|sams club|sysco|restaurant depot|webstaurant|walmart|target|kroger|\bheb\b|tom thumb|aldi|whole foods|central market|sprouts|dollar tree/, /suppl/i],
      [/\bmilk\b|dairy|creamer/, /dairy|milk|cost of goods|cogs/i],
    ].find(([vre]) => vre.test(v));
    cat = (guess && findCat(guess[1])) || null;
  }
  if (cat) (out.catId = cat.id), out.found.push('category');
  // paid with: the card ending 2267, cash, or the debit card
  const pay = acc.payFrom || [],
    t = text.toLowerCase(),
    byKind = (k) => pay.find((p) => p.kind === k);
  const p = /2267/.test(t) ? byKind('card') : /\bcash\b|change due/.test(t) ? byKind('cash') : /debit/.test(t) ? byKind('debit') : null;
  if (p) (out.fromId = p.id), out.found.push('paid from');
  return out;
}
/** Put the receipt photo on the QuickBooks expense (Attachable upload). */
function qbAttach_(purchaseId, url) {
  const id = (String(url).match(/[-\w]{25,}/) || [])[0];
  if (!id) return;
  const f = DriveApp.getFileById(id),
    blob = f.getBlob(),
    type = blob.getContentType() || 'image/jpeg',
    name = f.getName().replace(/[^\w .-]/g, '') || 'receipt.jpg',
    b = 'shop' + newId_(16),
    meta = JSON.stringify({ AttachableRef: [{ EntityRef: { type: 'Purchase', value: purchaseId } }], FileName: name, ContentType: type }),
    head = '--' + b + '\r\nContent-Disposition: form-data; name="file_metadata_01"; filename="attachment.json"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta + '\r\n--' + b + '\r\nContent-Disposition: form-data; name="file_content_01"; filename="' + name + '"\r\nContent-Type: ' + type + '\r\n\r\n',
    tail = '\r\n--' + b + '--\r\n';
  const res = UrlFetchApp.fetch(qbBase_() + '/v3/company/' + qbProp_('QB_REALM') + '/upload?minorversion=' + QB_MINOR_, {
    method: 'post',
    contentType: 'multipart/form-data; boundary=' + b,
    payload: Utilities.newBlob(head).getBytes().concat(blob.getBytes()).concat(Utilities.newBlob(tail).getBytes()),
    headers: { Accept: 'application/json', Authorization: 'Bearer ' + qbAccess_() },
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() >= 300) throw new Error('the receipt didn’t attach in QuickBooks (HTTP ' + res.getResponseCode() + (qbTid_(res) ? ', Intuit ref ' + qbTid_(res) : '') + ')');
}
