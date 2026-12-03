/**
 * The Shop – Manager › COGS: view and edit the Menu COGS and Prep COGS sheets (Settings › Menu COGS sheet / Prep COGS
 * sheet) from the app. The sheets keep doing the math: the app only writes input cells (item names, ingredients,
 * amounts, prices, pack sizes) and never overwrites a formula. Managers only.
 *
 * Menu sheet layout it expects (found by header names in row 3, so columns can move):
 *   category tabs – "#", "Item Name", "Ing. 1"/"Qty 1 …" pairs, "Selling Price ($)", "Total COGs ($)", "COGs %", "Status"
 *   Ingredients – "Ingredient Name", "Category", "Purchase Unit", "Purchase Qty", "Unit Cost ($)", "Cost per oz ($)"
 *   Menu Summary – one row per item: Category, Item, then formulas pointing at the item's row
 * Prep sheet: Summary (Recipe, batch cost, yield, cost per fl oz), Master Price List, one tab per recipe.
 */
const COGS_HEAD_ROW_ = 3;

function cogs_(token, call, args) {
  const ss = SpreadsheetApp.getActive(),
    me = who_(ss, token);
  if (me.role !== 'Manager') throw new Error('Only managers see COGS');
  args = args || {};
  const R = {
    overview: () => cogsOverview_(ss),
    item: () => cogsItem_(ss, args),
    saveItem: () => cogsSaveItem_(ss, me, args, false),
    addItem: () => cogsSaveItem_(ss, me, args, true),
    ings: () => cogsIngs_(ss),
    saveIng: () => cogsSaveIng_(ss, me, args, false),
    addIng: () => cogsSaveIng_(ss, me, args, true),
    widen: () => {
      const n = cogsWiden_(cogsBook_(ss, 'Menu COGS sheet'));
      cogsAudit_(ss, me, 'COGS: widened ingredient lookups on ' + n + ' tab(s)');
      return cogsOverview_(ss);
    },
    prep: () => cogsPrep_(ss),
    prepRecipe: () => cogsPrepRecipe_(ss, args),
    savePrice: () => cogsSavePrice_(ss, me, args, false),
    addPrice: () => cogsSavePrice_(ss, me, args, true),
    savePrepLine: () => cogsSavePrepLine_(ss, me, args),
  }[call];
  if (!R) throw new Error('Unknown COGS request');
  if (/^(save|add|widen)/.test(call)) {
    const lock = LOCK_();
    lock.waitLock(25000);
    try {
      return Object.assign({ ok: true }, R());
    } finally {
      lock.releaseLock();
    }
  }
  return Object.assign({ ok: true }, R());
}

/* ---------- helpers ---------- */
function cogsBook_(ss, label) {
  const id = driveId_(setting_(ss, label));
  if (!id) throw new Error('Add the ' + label + ' link in Shop setup first');
  try {
    return SpreadsheetApp.openById(id);
  } catch (e) {
    throw new Error("Can't open the " + label + ' – check that the server account can edit it (' + e.message + ')');
  }
}
function cogsAudit_(ss, me, what) {
  try {
    if (!ss.getSheetByName('Audit')) buildTab_(ss, 'Audit');
    ss.getSheetByName('Audit').appendRow([new Date(), me.name, what]);
  } catch (e) {}
  try {
    CACHE_().remove('RCOST:' + gen_('Settings')); // the recipe book's cost line reads the same sheets
  } catch (e) {}
}
const cogsNum_ = (v) => (typeof v === 'number' ? v : Number(String(v == null ? '' : v).replace(/[$,%\s]/g, '')));
const cogsOk_ = (v) => v !== '' && v != null && isFinite(cogsNum_(v));
const cogsR_ = (v, d) => (cogsOk_(v) ? Math.round(cogsNum_(v) * Math.pow(10, d)) / Math.pow(10, d) : null);
function cogsColL_(i) {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}
function cogsText_(v, max, what) {
  const s = String(v == null ? '' : v).trim();
  if (s.length > max) throw new Error(what + ' is too long (' + max + ' characters at most)');
  return s;
}
function cogsAmount_(v, max, what) {
  if (v === '' || v == null) return '';
  const n = Number(String(v).replace(/[$,\s]/g, ''));
  if (!isFinite(n) || n < 0 || n > max) throw new Error(what + " doesn't look right: " + v);
  return Math.round(n * 10000) / 10000;
}
/** A category tab's columns, by header name. null when the tab isn't a recipe tab. */
function cogsHead_(sh) {
  if (sh.getLastRow() < COGS_HEAD_ROW_ || sh.getLastColumn() < 4) return null;
  const h = sh.getRange(COGS_HEAD_ROW_, 1, 1, sh.getLastColumn()).getValues()[0].map((x) => String(x).trim()),
    find = (re) => h.findIndex((x) => re.test(x));
  const item = find(/^item\s*name$/i),
    cogs = find(/^total\s*cogs/i);
  if (item < 0 || cogs < 0) return null;
  const pairs = [];
  h.forEach((x, i) => {
    const m = x.match(/^ing\.?\s*(\d+)$/i);
    if (m && /^qty/i.test(h[i + 1] || '')) pairs.push({ n: Number(m[1]), ing: i, qty: i + 1, unit: (h[i + 1].match(/\(([^)]+)\)/) || [])[1] || 'oz' });
  });
  return { item, cogs, num: find(/^#$/), price: find(/^selling\s*price/i), pct: find(/^cogs\s*%/i), margin: find(/^profit\s*margin/i), ideal: find(/^ideal\s*price/i), status: find(/^status$/i), pairs, width: h.length };
}
function cogsCats_(mss) {
  return mss
    .getSheets()
    // a tab hidden in the sheet (an old copy, say) stays out of the app
    .map((sh) => ({ sh, tab: sh.getName(), H: sh.isSheetHidden() || /^(menu summary|ingredients|assumptions|prep link|inventory link)$/i.test(sh.getName()) ? null : cogsHead_(sh) }))
    .filter((c) => c.H);
}
/** Last row (1-based) of a block that starts on row 4, by a column that must be filled. */
function cogsLast_(sh, col) {
  const n = sh.getLastRow();
  if (n < 4) return 3;
  const v = sh.getRange(4, col + 1, n - 3, 1).getValues();
  for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0]).trim()) return i + 4;
  return 3;
}
function cogsIngSheet_(mss) {
  const sh = mss.getSheetByName('Ingredients');
  if (!sh) throw new Error('No Ingredients tab in the Menu COGS sheet');
  const h = sh.getRange(COGS_HEAD_ROW_, 1, 1, sh.getLastColumn()).getValues()[0].map((x) => String(x).trim()),
    f = (re) => h.findIndex((x) => re.test(x));
  const C = { name: f(/^ingredient\s*name/i), cat: f(/^category$/i), unit: f(/^purchase\s*unit/i), qty: f(/^purchase\s*qty/i), cost: f(/^unit\s*cost/i), oz: f(/cost\s*per\s*oz/i), g: f(/cost\s*per\s*g/i), link: f(/^live\s*link/i), num: f(/^#$/) };
  if (C.name < 0 || C.oz < 0) throw new Error('The Ingredients tab needs "Ingredient Name" and "Cost per oz ($)" headers in row 3');
  return { sh, C, width: h.length };
}
/** Tabs whose cost formulas only look at part of the Ingredients list (e.g. $B$4:$B$76 when there are 84 rows). */
function cogsNarrow_(mss, cats) {
  const I = cogsIngSheet_(mss),
    last = cogsLast_(I.sh, I.C.name),
    out = [];
  cats.forEach((c) => {
    const lr = cogsLast_(c.sh, c.H.item);
    if (lr < 4) return;
    const fs = c.sh.getRange(4, c.H.cogs + 1, lr - 3, 1).getFormulas();
    let end = Infinity;
    fs.forEach((r) => (String(r[0]).match(/Ingredients!\$[A-Z]+\$4:\$[A-Z]+\$(\d+)/g) || []).forEach((m) => (end = Math.min(end, Number(m.match(/(\d+)$/)[1])))));
    if (end < last) out.push({ tab: c.tab, end, last });
  });
  return out;
}
/** Makes every Ingredients lookup in the cost formulas open-ended ($B$4:$B), so new ingredients are always found. */
function cogsWiden_(mss) {
  let n = 0;
  cogsCats_(mss).forEach((c) => {
    const lr = Math.max(cogsLast_(c.sh, c.H.item), 4),
      rg = c.sh.getRange(4, c.H.cogs + 1, lr - 3, 1),
      fs = rg.getFormulas();
    let changed = false;
    const nf = fs.map((r) => {
      const f = String(r[0] || ''),
        g = f.replace(/Ingredients!\$([A-Z]+)\$4:\$\1\$\d+/g, 'Ingredients!$$$1$$4:$$$1');
      if (g !== f) changed = true;
      return [g];
    });
    if (changed) {
      // keep plain values (a row without a formula) as they are
      const vals = rg.getValues();
      rg.setValues(nf.map((r, i) => [r[0] || vals[i][0]]));
      n++;
    }
  });
  return n;
}

/* ---------- menu ---------- */
function cogsOverview_(ss) {
  const mss = cogsBook_(ss, 'Menu COGS sheet'),
    cats = cogsCats_(mss);
  const sum = mss.getSheetByName('Menu Summary'),
    inSum = {};
  if (sum && sum.getLastRow() > 3)
    sum
      .getRange(4, 1, sum.getLastRow() - 3, 2)
      .getValues()
      .forEach((r) => (inSum[String(r[0]).trim() + '|' + String(r[1]).trim()] = 1));
  const categories = cats.map((c) => {
    const lr = cogsLast_(c.sh, c.H.item),
      v = lr >= 4 ? c.sh.getRange(4, 1, lr - 3, c.H.width).getValues() : [];
    return {
      tab: c.tab,
      lines: c.H.pairs.length,
      items: v
        .map((r, i) => ({ r, row: i + 4 }))
        .filter((x) => String(x.r[c.H.item]).trim())
        .map(({ r, row }) => ({
          row,
          name: String(r[c.H.item]).trim(),
          price: c.H.price >= 0 ? cogsR_(r[c.H.price], 2) : null,
          cost: cogsR_(r[c.H.cogs], 2),
          pct: c.H.pct >= 0 && cogsOk_(r[c.H.pct]) ? Math.round(cogsNum_(r[c.H.pct]) * 1000) / 10 : null,
          status: c.H.status >= 0 ? String(r[c.H.status] || '').replace(/^#.*/, '') : '',
          inSummary: !!inSum[c.tab + '|' + String(r[c.H.item]).trim()],
        })),
    };
  });
  return { url: mss.getUrl(), categories, narrow: cogsNarrow_(mss, cats) };
}
/** Where a linked Ingredients cost comes from, read off its formula:
 *  =IFERROR(VLOOKUP("Item",'Inventory Link'!…,11,FALSE)/12*80, …) → { src: 'inv', item, mult: 80/12 }
 *  =IFERROR(VLOOKUP("Recipe",'Prep Link'!…,2,FALSE), …)           → { src: 'prep', item }
 *  anything else → null (a plain formula: change it in the sheet). */
function cogsLinkOf_(formula) {
  const s = String(formula || '');
  let m = s.match(/VLOOKUP\(\s*"([^"]+)"\s*,\s*'Inventory Link'![^,]+,\s*11\s*,\s*FALSE\s*\)((?:\s*[*\/]\s*[\d.]+)*)/i);
  if (m) {
    let mult = 1;
    (m[2].match(/[*\/]\s*[\d.]+/g) || []).forEach((t) => {
      const n = Number(t.slice(1).trim());
      if (n > 0) mult = t[0] === '*' ? mult * n : mult / n;
    });
    return { src: 'inv', item: m[1], mult };
  }
  m = s.match(/VLOOKUP\(\s*"([^"]+)"\s*,\s*'Prep Link'!/i);
  return m ? { src: 'prep', item: m[1] } : null;
}
/** The Inventory sheet and tab the "Inventory Link" tab copies (its IMPORTRANGE), else Settings › Inventory sheet + Coffee. */
function cogsInvSource_(ss, mss) {
  let id = '',
    tab = 'Coffee';
  const lk = mss.getSheetByName('Inventory Link');
  if (lk) {
    const m = String(lk.getRange(2, 1).getFormula() || '').match(/IMPORTRANGE\(\s*"([^"]+)"\s*,\s*"'?([^'!"]+)'?!/i);
    if (m) {
      id = driveId_(m[1]) || m[1];
      tab = m[2];
    }
  }
  if (!id) id = driveId_(setting_(ss, 'Inventory sheet'));
  if (!id) throw new Error('Add the inventory sheet link in Settings › Inventory sheet');
  let book;
  try {
    book = SpreadsheetApp.openById(id);
  } catch (e) {
    throw new Error("Can't open the Inventory sheet – check that the server account can edit it (" + e.message + ')');
  }
  const sh = book.getSheetByName(tab);
  if (!sh) throw new Error('No ' + tab + ' tab in the Inventory sheet');
  return { sh, tab };
}
/** Units of the Inventory items the coffee rows point at ("12 oz bag"), from the Inventory Link tab. */
function cogsInvUnits_(mss) {
  const out = {},
    lk = mss.getSheetByName('Inventory Link');
  if (!lk || lk.getLastRow() < 3) return out;
  lk.getRange(3, 1, lk.getLastRow() - 2, 4)
    .getValues()
    .forEach((r) => {
      const n = String(r[0] || '').trim();
      if (n) out[n] = String(r[3] || '');
    });
  return out;
}
function cogsIngList_(mss) {
  const I = cogsIngSheet_(mss),
    last = cogsLast_(I.sh, I.C.name);
  if (last < 4) return [];
  const v = I.sh.getRange(4, 1, last - 3, I.width).getValues(),
    f = I.sh.getRange(4, 1, last - 3, I.width).getFormulas();
  let units = null;
  return v
    .map((r, i) => ({ r, f: f[i], row: i + 4 }))
    .filter((x) => String(x.r[I.C.name]).trim())
    .map(({ r, f, row }) => {
      const L = I.C.cost >= 0 ? cogsLinkOf_(f[I.C.cost]) : null,
        cost = I.C.cost >= 0 ? cogsR_(r[I.C.cost], 2) : null,
        x = cogsIngRow_(I, r, f, row);
      if (L) {
        x.src = L.src;
        x.srcItem = L.item;
        if (L.src === 'inv') {
          if (!units) units = cogsInvUnits_(mss);
          x.invMult = Math.round(L.mult * 10000) / 10000;
          x.invUnit = units[L.item] || '';
          x.invCost = cost == null ? null : Math.round((cost / L.mult) * 100) / 100;
        }
      }
      return x;
    });
}
function cogsIngRow_(I, r, f, row) {
  return {
      row,
      name: String(r[I.C.name]).trim(),
      cat: I.C.cat >= 0 ? String(r[I.C.cat] || '') : '',
      unit: I.C.unit >= 0 ? String(r[I.C.unit] || '') : '',
      qty: I.C.qty >= 0 ? cogsR_(r[I.C.qty], 4) : null,
      cost: I.C.cost >= 0 ? cogsR_(r[I.C.cost], 2) : null,
      perOz: cogsR_(r[I.C.oz], 4),
      perG: I.C.g >= 0 ? cogsR_(r[I.C.g], 4) : null,
      link: I.C.link >= 0 ? String(r[I.C.link] || '') : '',
      costLinked: I.C.cost >= 0 && !!f[I.C.cost],
      qtyLinked: I.C.qty >= 0 && !!f[I.C.qty],
  };
}
function cogsIngs_(ss) {
  return { ingredients: cogsIngList_(cogsBook_(ss, 'Menu COGS sheet')) };
}
function cogsCat_(mss, tab) {
  const c = cogsCats_(mss).find((x) => x.tab === String(tab || ''));
  if (!c) throw new Error('There is no recipe tab called ' + tab);
  return c;
}
function cogsItem_(ss, args) {
  const mss = cogsBook_(ss, 'Menu COGS sheet'),
    c = cogsCat_(mss, args.tab),
    row = Number(args.row);
  if (!(row >= 4)) throw new Error('Pick an item');
  return { item: cogsItemRead_(c, row), ingredients: cogsIngList_(mss).map((x) => ({ name: x.name, perOz: x.perOz, unit: x.unit, cat: x.cat })) };
}
function cogsItemRead_(c, row) {
  const rg = c.sh.getRange(row, 1, 1, c.H.width),
    v = rg.getValues()[0],
    f = rg.getFormulas()[0];
  return {
    tab: c.tab,
    row,
    name: String(v[c.H.item]).trim(),
    price: c.H.price >= 0 ? cogsR_(v[c.H.price], 2) : null,
    priceLinked: c.H.price >= 0 && !!f[c.H.price],
    cost: cogsR_(v[c.H.cogs], 4),
    pct: c.H.pct >= 0 && cogsOk_(v[c.H.pct]) ? Math.round(cogsNum_(v[c.H.pct]) * 1000) / 10 : null,
    margin: c.H.margin >= 0 && cogsOk_(v[c.H.margin]) ? Math.round(cogsNum_(v[c.H.margin]) * 1000) / 10 : null,
    ideal: c.H.ideal >= 0 ? cogsR_(v[c.H.ideal], 2) : null,
    status: c.H.status >= 0 ? String(v[c.H.status] || '') : '',
    lines: c.H.pairs.map((p) => ({
      n: p.n,
      unit: p.unit,
      ing: String(v[p.ing] || '').trim(),
      qty: cogsR_(v[p.qty], 4),
      ingLinked: !!f[p.ing],
      qtyLinked: !!f[p.qty],
      qtyFormula: f[p.qty] || '',
    })),
  };
}
/** Saves (or adds) a menu item: name, selling price and ingredient lines. args: { tab, row, expect, name, price, lines: [{ ing, qty }] } */
function cogsSaveItem_(ss, me, args, isNew) {
  const mss = cogsBook_(ss, 'Menu COGS sheet'),
    c = cogsCat_(mss, args.tab),
    name = cogsText_(args.name, 80, 'The item name'),
    price = cogsAmount_(args.price, 1000, 'The selling price'),
    lines = (Array.isArray(args.lines) ? args.lines : []).slice(0, c.H.pairs.length);
  if (!name) throw new Error('Give the item a name');
  const ings = {};
  cogsIngList_(mss).forEach((x) => (ings[x.name.toLowerCase()] = x.name));
  const clean = lines.map((l, i) => {
    const ing = cogsText_(l && l.ing, 80, 'Ingredient ' + (i + 1));
    if (ing && !ings[ing.toLowerCase()]) throw new Error('"' + ing + '" is not on the Ingredients tab – add it there first');
    return { ing: ing ? ings[ing.toLowerCase()] : '', qty: cogsAmount_(l && l.qty, 10000, 'The amount of ' + (ing || 'ingredient ' + (i + 1))) };
  });
  const lastItem = cogsLast_(c.sh, c.H.item);
  let row;
  if (isNew) {
    if (lastItem < 4) throw new Error('The ' + c.tab + ' tab has no items to copy the formulas from');
    const dup = c.sh.getRange(4, c.H.item + 1, lastItem - 3, 1).getValues().some((r) => String(r[0]).trim().toLowerCase() === name.toLowerCase());
    if (dup) throw new Error(c.tab + ' already has an item called ' + name);
    cogsWiden_(mss); // so the new row (and any new ingredient) is always looked up
    c.sh.insertRowAfter(lastItem);
    row = lastItem + 1;
    c.sh.getRange(lastItem, 1, 1, c.H.width).copyTo(c.sh.getRange(row, 1, 1, c.H.width)); // formulas and formats
    if (c.H.num >= 0) {
      const nf = c.sh.getRange(row, c.H.num + 1).getFormula();
      if (!nf) {
        const nums = c.sh.getRange(4, c.H.num + 1, lastItem - 3, 1).getValues().map((r) => Number(r[0]) || 0);
        c.sh.getRange(row, c.H.num + 1).setValue(Math.max.apply(null, nums.concat([0])) + 1);
      }
    }
  } else {
    row = Number(args.row);
    if (!(row >= 4 && row <= lastItem)) throw new Error('That item moved – reopen COGS and try again');
    const was = String(c.sh.getRange(row, c.H.item + 1).getValue()).trim();
    if (args.expect != null && was !== String(args.expect).trim()) throw new Error('That row changed in the sheet (it now says "' + was + '") – reopen COGS and try again');
  }
  const f = c.sh.getRange(row, 1, 1, c.H.width).getFormulas()[0],
    put = (col, val) => {
      if (col < 0) return;
      if (!isNew && f[col]) return; // never overwrite a formula on an existing item
      c.sh.getRange(row, col + 1).setValue(val);
    };
  const oldName = isNew ? '' : String(c.sh.getRange(row, c.H.item + 1).getValue()).trim();
  put(c.H.item, name);
  if (args.price !== undefined) put(c.H.price, price);
  c.H.pairs.forEach((p, i) => {
    const l = clean[i] || { ing: '', qty: '' };
    if (!isNew && f[p.qty]) {
      // the amount comes from a formula (the Assumptions tab): keep it; the ingredient can still change
      const cur = cogsNum_(c.sh.getRange(row, p.qty + 1).getValue()) || 0;
      if (l.qty !== '' && Math.abs(Number(l.qty) - cur) >= 0.0001) throw new Error('The amount on line ' + p.n + ' is worked out by a formula in the sheet (Assumptions) – change it there');
      put(p.ing, l.ing);
      return;
    }
    put(p.ing, l.ing);
    put(p.qty, l.ing ? l.qty : '');
  });
  // Menu Summary: a new item gets its row; a renamed item gets its name changed there too
  const sum = mss.getSheetByName('Menu Summary');
  if (sum) cogsSummaryRow_(sum, c, row, name, isNew ? '' : oldName);
  SpreadsheetApp.flush();
  cogsAudit_(ss, me, 'COGS: ' + (isNew ? 'added ' : 'updated ') + c.tab + ' › ' + name + (oldName && oldName !== name ? ' (was ' + oldName + ')' : ''));
  return { item: cogsItemRead_(c, row) };
}
function cogsSummaryRow_(sum, c, row, name, oldName) {
  const last = Math.max(sum.getLastRow(), 3),
    n = last - 3,
    v = n > 0 ? sum.getRange(4, 1, n, 2).getValues() : [],
    fs = n > 0 ? sum.getRange(4, 3, n, 1).getFormulas() : [],
    ref = (col) => "='" + c.tab.replace(/'/g, "''") + "'!$" + cogsColL_(col) + '$' + row;
  // the existing summary row for this item: its formulas point at this row of this tab
  const mine = fs.findIndex((r) => r[0] && r[0].replace(/\s/g, '') === ref(c.H.price).replace(/\s/g, ''));
  if (mine >= 0) {
    if (String(v[mine][1]).trim() !== name) sum.getRange(mine + 4, 2).setValue(name);
    return;
  }
  if (oldName) {
    const byName = v.findIndex((r) => String(r[0]).trim() === c.tab && String(r[1]).trim() === oldName);
    if (byName >= 0) {
      sum.getRange(byName + 4, 2).setValue(name);
      return;
    }
  }
  // new: right after this category's last summary row (or at the end)
  let at = -1;
  v.forEach((r, i) => {
    if (String(r[0]).trim() === c.tab) at = i;
  });
  const target = at >= 0 ? at + 4 + 1 : last + 1;
  if (at >= 0) sum.insertRowAfter(at + 4);
  const cols = [c.H.price, c.H.cogs, c.H.pct, c.H.status];
  sum.getRange(target, 1, 1, 2).setValues([[c.tab, name]]);
  sum.getRange(target, 3, 1, 4).setFormulas([cols.map((col) => (col >= 0 ? ref(col) : ''))]);
  if (at >= 0) sum.getRange(at + 4, 1, 1, 6).copyTo(sum.getRange(target, 1, 1, 6), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
}

/* ---------- ingredients ---------- */
/** args: { row, expect, name (new only), cat, unit, qty, cost } */
function cogsSaveIng_(ss, me, args, isNew) {
  const mss = cogsBook_(ss, 'Menu COGS sheet'),
    I = cogsIngSheet_(mss),
    C = I.C,
    last = cogsLast_(I.sh, C.name);
  const cat = cogsText_(args.cat, 60, 'The category'),
    unit = cogsText_(args.unit, 30, 'The purchase unit'),
    qty = cogsAmount_(args.qty, 1000000, 'The purchase quantity'),
    cost = cogsAmount_(args.cost, 100000, 'The cost');
  let row, name;
  if (isNew) {
    name = cogsText_(args.name, 80, 'The ingredient name');
    if (!name) throw new Error('Give the ingredient a name');
    if (last >= 4 && I.sh.getRange(4, C.name + 1, last - 3, 1).getValues().some((r) => String(r[0]).trim().toLowerCase() === name.toLowerCase())) throw new Error(name + ' is already on the Ingredients tab');
    if (last < 4) throw new Error('The Ingredients tab has no rows to copy the formulas from');
    cogsWiden_(mss);
    I.sh.insertRowAfter(last);
    row = last + 1;
    I.sh.getRange(last, 1, 1, I.width).copyTo(I.sh.getRange(row, 1, 1, I.width));
    const f = I.sh.getRange(row, 1, 1, I.width).getFormulas()[0];
    // keep the row's math (cost per oz / g, numbering); everything typed is new
    [C.name, C.cat, C.unit, C.qty, C.cost, C.link].forEach((col) => {
      if (col >= 0) I.sh.getRange(row, col + 1).setValue('');
    });
    if (C.num >= 0 && !f[C.num]) I.sh.getRange(row, C.num + 1).setValue((Number(I.sh.getRange(last, C.num + 1).getValue()) || last - 3) + 1);
    I.sh.getRange(row, C.name + 1).setValue(name);
  } else {
    row = Number(args.row);
    if (!(row >= 4 && row <= last)) throw new Error('That ingredient moved – reopen COGS and try again');
    name = String(I.sh.getRange(row, C.name + 1).getValue()).trim();
    if (args.expect != null && name !== String(args.expect).trim()) throw new Error('That row changed in the sheet (it now says "' + name + '") – reopen COGS and try again');
  }
  const f = I.sh.getRange(row, 1, 1, I.width).getFormulas()[0],
    put = (col, val, key) => {
      if (col < 0 || args[key] === undefined) return;
      if (!isNew && f[col]) return; // linked (Inventory / Prep COGS): change it at the source
      I.sh.getRange(row, col + 1).setValue(val);
    };
  put(C.cat, cat, 'cat');
  put(C.unit, unit, 'unit');
  put(C.qty, qty, 'qty');
  put(C.cost, cost, 'cost');
  // a coffee row whose cost comes from the Inventory sheet: the new price goes into Inventory › Unit cost, the source
  let fresh = null;
  if (!isNew && args.invCost !== undefined && args.invCost !== '') {
    const L = C.cost >= 0 ? cogsLinkOf_(f[C.cost]) : null;
    if (!L || L.src !== 'inv') throw new Error("This ingredient's cost doesn't come from the Inventory sheet – reopen COGS and try again");
    const ic = cogsAmount_(args.invCost, 100000, 'The inventory price'),
      src = cogsInvSource_(ss, mss),
      n = src.sh.getLastRow(),
      names = n >= 2 ? src.sh.getRange(2, 1, n - 1, 1).getValues() : [],
      at = names.findIndex((r) => String(r[0]).trim() === L.item);
    if (at < 0) throw new Error(L.item + ' isn\'t on the Inventory sheet\'s ' + src.tab + ' tab any more – fix the name in the COGS sheet');
    const cell = src.sh.getRange(at + 2, 11);
    if (cell.getFormula()) throw new Error('Unit cost for ' + L.item + ' is a formula in the Inventory sheet – change it there');
    const before = cogsNum_(I.sh.getRange(row, C.cost + 1).getValue());
    cell.setValue(ic);
    CACHE_().put('G:INV', String(Date.now()), 21600); // the app's Inventory screen shows the new cost
    // the COGS sheet catches up through IMPORTRANGE (usually under a minute); show the new numbers now
    fresh = { row, cost: Math.round(ic * L.mult * 100) / 100, ratio: before > 0 ? (ic * L.mult) / before : null, invCost: ic };
    cogsAudit_(ss, me, 'COGS: ' + L.item + ' unit cost in Inventory › ' + src.tab + ' set to $' + ic + ' (from ' + name + ')');
  }
  SpreadsheetApp.flush();
  cogsAudit_(ss, me, 'COGS: ' + (isNew ? 'added ingredient ' : 'updated ingredient ') + name);
  const ingredients = cogsIngList_(mss);
  if (fresh)
    ingredients.forEach((x) => {
      if (x.row !== fresh.row) return;
      x.cost = fresh.cost;
      x.invCost = fresh.invCost;
      if (fresh.ratio != null) {
        if (x.perOz != null) x.perOz = Math.round(x.perOz * fresh.ratio * 10000) / 10000;
        if (x.perG != null) x.perG = Math.round(x.perG * fresh.ratio * 10000) / 10000;
      }
      x.catchingUp = true;
    });
  return { ingredients };
}

/* ---------- prep ---------- */
function cogsPrep_(ss) {
  const pss = cogsBook_(ss, 'Prep COGS sheet'),
    sum = pss.getSheetByName('Summary'),
    rows = [];
  if (sum && sum.getLastRow() > 3)
    sum
      .getRange(4, 1, sum.getLastRow() - 3, 4)
      .getValues()
      .forEach((r) => {
        if (String(r[0]).trim() && cogsOk_(r[1])) rows.push({ name: String(r[0]).trim(), batch: cogsR_(r[1], 2), yieldOz: cogsR_(r[2], 2), perOz: cogsR_(r[3], 4) });
      });
  const skip = /^(conversions|units|summary|master price list)$/i,
    tabs = pss
      .getSheets()
      .map((s) => s.getName())
      .filter((n) => !skip.test(n));
  // match each summary row to its tab by the formula it uses
  if (sum && sum.getLastRow() > 3) {
    const fs = sum.getRange(4, 2, sum.getLastRow() - 3, 1).getFormulas();
    let k = 0;
    sum
      .getRange(4, 1, sum.getLastRow() - 3, 2)
      .getValues()
      .forEach((r, i) => {
        if (!(String(r[0]).trim() && cogsOk_(r[1]))) return;
        const m = String(fs[i][0] || '').match(/^='?([^'!]+)'?!/);
        rows[k].tab = m && tabs.indexOf(m[1]) >= 0 ? m[1] : '';
        k++;
      });
  }
  return { url: pss.getUrl(), summary: rows, tabs, prices: cogsPriceList_(pss) };
}
function cogsPriceSheet_(pss) {
  const sh = pss.getSheetByName('Master Price List');
  if (!sh) throw new Error('No Master Price List tab in the Prep COGS sheet');
  return sh;
}
function cogsPriceList_(pss) {
  const sh = cogsPriceSheet_(pss),
    last = cogsLast_(sh, 0);
  if (last < 4) return [];
  const v = sh.getRange(4, 1, last - 3, 6).getValues(),
    f = sh.getRange(4, 1, last - 3, 6).getFormulas();
  return v
    .map((r, i) => ({ r, f: f[i], row: i + 4 }))
    .filter((x) => String(x.r[0]).trim())
    .map(({ r, f, row }) => ({ row, name: String(r[0]).trim(), unit: String(r[1] || ''), qty: cogsR_(r[2], 4), costUnit: String(r[3] || ''), price: cogsR_(r[4], 2), perUnit: cogsR_(r[5], 5), priceLinked: !!f[4], qtyLinked: !!f[2] }));
}
/** args: { row, expect, name (new), unit, qty, costUnit (new), price } */
function cogsSavePrice_(ss, me, args, isNew) {
  const pss = cogsBook_(ss, 'Prep COGS sheet'),
    sh = cogsPriceSheet_(pss),
    last = cogsLast_(sh, 0),
    unit = cogsText_(args.unit, 40, 'The purchase unit'),
    qty = cogsAmount_(args.qty, 10000000, 'The purchase quantity'),
    price = cogsAmount_(args.price, 100000, 'The purchase price');
  let row, name;
  if (isNew) {
    name = cogsText_(args.name, 80, 'The name');
    const cu = cogsText_(args.costUnit, 20, 'The costing unit') || 'g';
    if (!name) throw new Error('Give it a name');
    if (last >= 4 && sh.getRange(4, 1, last - 3, 1).getValues().some((r) => String(r[0]).trim().toLowerCase() === name.toLowerCase())) throw new Error(name + ' is already on the Master Price List');
    if (!(Number(qty) > 0)) throw new Error('Give the purchase quantity in ' + cu);
    row = last + 1;
    if (last >= 4) sh.getRange(last, 1, 1, 6).copyTo(sh.getRange(row, 1, 1, 6));
    sh.getRange(row, 1, 1, 5).setValues([[name, unit, qty, cu, price === '' ? 0 : price]]);
    sh.getRange(row, 6).setFormula('=E' + row + '/C' + row);
  } else {
    row = Number(args.row);
    if (!(row >= 4 && row <= last)) throw new Error('That item moved – reopen COGS and try again');
    name = String(sh.getRange(row, 1).getValue()).trim();
    if (args.expect != null && name !== String(args.expect).trim()) throw new Error('That row changed in the sheet (it now says "' + name + '") – reopen COGS and try again');
    const f = sh.getRange(row, 1, 1, 6).getFormulas()[0],
      put = (col, val, key) => {
        if (args[key] === undefined || f[col]) return;
        sh.getRange(row, col + 1).setValue(val);
      };
    put(1, unit, 'unit');
    if (args.qty !== undefined && !(Number(qty) > 0)) throw new Error('The purchase quantity has to be more than 0');
    put(2, qty, 'qty');
    put(4, price, 'price');
  }
  SpreadsheetApp.flush();
  cogsAudit_(ss, me, 'COGS: ' + (isNew ? 'added price ' : 'updated price ') + name);
  return { prices: cogsPriceList_(pss), summary: cogsPrep_(ss).summary };
}
/** One prep recipe tab: its ingredient lines (until the TOTAL row) and totals. */
function cogsPrepRecipe_(ss, args) {
  const pss = cogsBook_(ss, 'Prep COGS sheet'),
    sh = pss.getSheetByName(String(args.tab || ''));
  if (!sh || /^(conversions|units|summary|master price list)$/i.test(sh.getName())) throw new Error('Pick a recipe');
  return { recipe: cogsPrepRead_(sh) };
}
function cogsPrepRead_(sh) {
  const n = Math.min(sh.getLastRow(), 80),
    w = Math.min(Math.max(sh.getLastColumn(), 7), 10),
    v = sh.getRange(1, 1, n, w).getValues(),
    f = sh.getRange(1, 1, n, w).getFormulas(),
    hi = v.findIndex((r) => /^ingredient$/i.test(String(r[0]).trim()));
  if (hi < 0) throw new Error('This tab has no "Ingredient" header row');
  const lines = [],
    totals = [];
  for (let i = hi + 1; i < n; i++) {
    const a = String(v[i][0]).trim();
    if (!a) {
      if (lines.length && !totals.length) continue;
      continue;
    }
    if (/^total|^cost per|yield/i.test(a)) {
      totals.push({ label: a, value: cogsR_(v[i][5], 4) });
      continue;
    }
    if (totals.length) continue; // notes below the totals
    lines.push({ row: i + 1, ing: a, written: String(v[i][1] || ''), qty: cogsR_(v[i][2], 4), unit: String(v[i][3] || ''), perUnit: cogsR_(v[i][4], 5), cost: cogsR_(v[i][5], 4), item: String(v[i][6] || ''), qtyLinked: !!f[i][2] });
  }
  return { tab: sh.getName(), title: String(v[0][0] || sh.getName()), note: String(v[1][0] || ''), lines, totals };
}
/** args: { tab, row, expect, qty, written } – changes one line's amount. */
function cogsSavePrepLine_(ss, me, args) {
  const pss = cogsBook_(ss, 'Prep COGS sheet'),
    sh = pss.getSheetByName(String(args.tab || ''));
  if (!sh) throw new Error('Pick a recipe');
  const R = cogsPrepRead_(sh),
    L = R.lines.find((l) => l.row === Number(args.row));
  if (!L) throw new Error('That line moved – reopen the recipe and try again');
  if (args.expect != null && L.ing !== String(args.expect).trim()) throw new Error('That line changed in the sheet – reopen the recipe and try again');
  if (L.qtyLinked) throw new Error("That amount is worked out by a formula in the sheet – change it there");
  const qty = cogsAmount_(args.qty, 1000000, 'The amount');
  if (qty === '') throw new Error('Give the amount');
  sh.getRange(L.row, 3).setValue(qty);
  if (args.written !== undefined) sh.getRange(L.row, 2).setValue(cogsText_(args.written, 80, '"As written"'));
  SpreadsheetApp.flush();
  cogsAudit_(ss, me, 'COGS: ' + sh.getName() + ' › ' + L.ing + ' now ' + qty + ' ' + L.unit);
  return { recipe: cogsPrepRead_(sh) };
}
