/* Costs 1.6: the Upkeep tab (meter readings, water trucks, service schedule, petty cash, suppliers and prices, budget),
   electronic receipts and laundry / minibar / restaurant money for the finance manager, and Export to Excel. */
(function () {
  'use strict';
  const q = (s, r) => (r || document).querySelector(s);
  const D = x => x instanceof Date ? x : new Date(x && x.$d !== undefined ? x.$d : x);
  const num = v => Number(String(v == null ? '' : v).replace(/[, ]/g, ''));
  const isMgr = () => !!(S.user && S.user.id === 'mg');
  const tg = text => { if (!window.PRACTICE && NET.user) rpc('tg_report', { p_user: NET.user, p_pin: NET.pin, p_text: text }).catch(() => {}); };
  function ensure() {
    if (!S.budget || typeof S.budget !== 'object') S.budget = {};
    if (!Array.isArray(S.suppliers)) S.suppliers = [];
    if (!S.petty || typeof S.petty !== 'object') S.petty = { float: 0, log: [] };
    if (!Array.isArray(S.petty.log)) S.petty.log = [];
    if (!Array.isArray(S.upkeep)) S.upkeep = UPKEEP0.map(x => ({ uid: uidNew(), what: x[0], every: x[1], last: null, note: '' }));
    if (!S.meters || typeof S.meters !== 'object') S.meters = { day: 1, readings: [] };
    if (!Array.isArray(S.meters.readings)) S.meters.readings = [];
  }
  const UPKEEP0 = [['Generator service', 90], ['AC cleaning and gas check', 180], ['Water pump service', 180], ['Water tank cleaning', 180], ['Fire extinguisher check', 365], ['Elevator inspection', 90]];
  const METERS = { water: ['Water meter', 'm³'], power: ['Electricity meter', 'kWh'] };

  /* ---------- Meter readings: once a month on a set day ---------- */
  function readingsOf(kind) { return S.meters.readings.filter(r => r.kind === kind).sort((a, b) => D(a.at) - D(b.at)); }
  function usage(kind) {
    const L = readingsOf(kind), out = [];
    for (let i = 1; i < L.length; i++) {
      const used = round2(L[i].value - L[i - 1].value), prev = out.slice(-3).map(x => x.used), normal = prev.length ? round2(prev.reduce((s, v) => s + v, 0) / prev.length) : null;
      out.push({ r: L[i], used: used, normal: normal, high: normal !== null && used > normal * 1.25, cost: L[i].tariff ? round2(used * L[i].tariff) : null,
        tariffChange: L[i - 1].tariff && L[i].tariff && Math.abs(L[i].tariff - L[i - 1].tariff) > 0.001 ? [L[i - 1].tariff, L[i].tariff] : null });
    }
    return out;
  }
  function readingDue(kind, t) {
    const e = toEth(t), k = ethKey(t), done = readingsOf(kind).some(r => ethKey(D(r.at)) === k);
    return !done && e.d >= (S.meters.day || 1);
  }
  function meterCard(kind, t) {
    const M = METERS[kind], L = readingsOf(kind), U = usage(kind), last = U[U.length - 1], base = L[0];
    let h = '<div class="card"><h3>' + M[0] + '</h3>';
    if (readingDue(kind, t)) h += '<p class="note warn">This month’s reading is due (day ' + (S.meters.day || 1) + ' of the Ethiopian month).</p>';
    if (!L.length) h += '<p class="sub">No readings yet. The first reading is the starting point; the next month’s use is counted from it.</p>';
    else if (!last) h += '<p class="sub">Starting reading ' + base.value + ' ' + M[1] + ' on ' + ethShort(D(base.at)) + '. Use is shown from the next reading.</p>';
    else {
      h += '<div class="stats"><div class="stat"><b>' + Math.round(last.used) + '</b><span>' + M[1] + ' last month</span></div><div class="stat"><b>' + (last.normal === null ? '–' : Math.round(last.normal)) + '</b><span>normal (3 months)</span></div><div class="stat"><b>' + (last.cost === null ? '–' : Math.round(last.cost)) + '</b><span>birr, about</span></div></div>';
      if (last.high) h += '<p class="note bad">' + Math.round((last.used / last.normal - 1) * 100) + '% more than normal. Check for leaks' + (kind === 'power' ? ', heaters or ACs left on' : ', running toilets and the tank float') + '.</p>';
      if (last.tariffChange) h += '<p class="note warn">The price changed from ' + last.tariffChange[0] + ' to ' + last.tariffChange[1] + ' birr per ' + M[1] + '.</p>';
      const max = Math.max(1, ...U.slice(-6).map(x => x.used));
      h += '<div class="ubars" role="img" aria-label="' + M[0] + ' use for the last months">' + U.slice(-6).map(x => '<div class="ub"><i class="' + (x.high ? 'hi' : '') + '" style="height:' + Math.max(3, x.used / max * 100) + '%"></i><small>' + ETH_MONTHS[toEth(D(x.r.at)).m - 1].slice(0, 3) + '</small></div>').join('') + '</div>';
    }
    h += '<form id="upMeter_' + kind + '" class="upm" novalidate><div class="err" role="alert" hidden></div><div class="row"><label class="f" style="flex:1 1 140px">Reading (' + M[1] + ')<input name="v" inputmode="decimal" autocomplete="off"></label>' +
      '<label class="f" style="flex:1 1 140px">Price per ' + M[1] + ' (birr)<input name="p" inputmode="decimal" autocomplete="off" value="' + (L.length && L[L.length - 1].tariff ? L[L.length - 1].tariff : '') + '"></label></div><button class="btn wide" type="submit">Save the reading</button></form>';
    if (L.length) h += '<details class="upd"><summary>All readings</summary>' + L.slice().reverse().map(r => '<div class="logline">' + r.value + ' ' + M[1] + (r.tariff ? ' · ' + r.tariff + ' birr per ' + M[1] : '') + '<small>' + ethShort(D(r.at)) + ', by ' + esc(r.by) + '</small></div>').join('') + '</details>';
    return h + '</div>';
  }
  function trucksCard(t) {
    const L = liveExp().filter(e => e.group === 'tanker').sort((a, b) => b.at - a.at), k = ethKey(t), m = L.filter(e => ethKey(e.at) === k);
    return '<div class="card"><h3>Water truck fill-ups</h3><p class="sub">A separate cost from the water meter.</p>' +
      '<div class="stats"><div class="stat"><b>' + m.length + '</b><span>this month</span></div><div class="stat"><b>' + Math.round(m.reduce((s, e) => s + e.amount, 0)) + '</b><span>birr this month</span></div><div class="stat"><b>' + Math.round(m.reduce((s, e) => s + (e.litres || 0), 0)) + '</b><span>litres</span></div></div>' +
      '<form id="upTruck" novalidate><div class="err" role="alert" hidden></div><div class="row"><label class="f" style="flex:1 1 120px">Litres<input id="ut_l" inputmode="numeric" autocomplete="off"></label><label class="f" style="flex:1 1 120px">Cost in birr<input id="ut_c" inputmode="numeric" autocomplete="off"></label></div>' +
      '<label class="f">Who delivered<input id="ut_who" autocomplete="off"></label><button class="btn wide" type="submit">Record the fill-up</button></form>' +
      (L.length ? L.slice(0, 6).map(e => '<div class="logline">' + (e.litres ? e.litres + ' litres · ' : '') + birr(e.amount) + '<small>' + ethShort(e.at) + (e.note ? ', ' + esc(e.note) : '') + '</small></div>').join('') : '') + '</div>';
  }

  /* ---------- Service schedule ---------- */
  function dueOf(x) { return x.last ? addDays(D(x.last), x.every) : null; }
  function upkeepCard(t) {
    const L = S.upkeep.slice().sort((a, b) => (dueOf(a) || 0) - (dueOf(b) || 0));
    return '<div class="card"><h3>Service schedule</h3><p class="sub">Regular servicing, so things do not break when guests need them.</p>' + L.map(x => {
      const d = dueOf(x), late = d && d <= t, soon = d && !late && d - t < 14 * 864e5;
      return '<div class="logline"><b>' + esc(x.what) + '</b> · every ' + x.every + ' days<small>' + (x.last ? 'Last done ' + ethShort(D(x.last)) + '. ' + (late ? '<span class="bad">Due since ' + ethShort(d) + '</span>' : 'Next ' + ethShort(d) + (soon ? ' (soon)' : '')) : 'Never recorded') + '</small>' +
        '<div class="row" style="margin-top:6px"><button class="btn ghost" data-a="up-done" data-u="' + x.uid + '">Done today</button>' + (isOwner() || isMgr() ? '<button class="btn ghost" data-a="up-del" data-u="' + x.uid + '">Remove</button>' : '') + '</div></div>';
    }).join('') + '<form id="upSvc" class="row" style="margin-top:10px" novalidate><input id="us_what" placeholder="Add: what needs servicing" aria-label="What needs servicing" style="flex:2 1 160px"><input id="us_every" inputmode="numeric" placeholder="Every … days" aria-label="Every how many days" style="flex:1 1 90px"><button class="btn ghost" type="submit">Add</button></form></div>';
  }

  /* ---------- Petty cash ---------- */
  function pettyBal() { return round2(S.petty.log.reduce((s, x) => s + (x.kind === 'top' ? x.amount : x.kind === 'spend' ? -x.amount : 0), 0)); }
  function pettyCard() {
    const bal = pettyBal(), lastCount = S.petty.log.filter(x => x.kind === 'count').slice(-1)[0];
    return '<div class="card"><h3>Petty cash</h3><div class="stats"><div class="stat"><b>' + Math.round(bal) + '</b><span>birr should be in the box</span></div><div class="stat"><b>' + Math.round(S.petty.float || 0) + '</b><span>birr float</span></div><div class="stat"><b>' + (lastCount ? ethShort(D(lastCount.at)) : '–') + '</b><span>last counted</span></div></div>' +
      (lastCount && Math.abs(lastCount.diff) >= 1 ? '<p class="note ' + (lastCount.diff < 0 ? 'bad' : 'warn') + '">Last count was ' + birr(Math.abs(lastCount.diff)) + (lastCount.diff < 0 ? ' short' : ' over') + ': ' + esc(lastCount.note) + '</p>' : '') +
      '<form id="upPetty" novalidate><div class="err" role="alert" hidden></div><div class="seg seg3" role="group" aria-label="What happened"><label><input type="radio" name="up_pk" value="spend" checked><span>Spent</span></label><label><input type="radio" name="up_pk" value="top"><span>Topped up</span></label><label><input type="radio" name="up_pk" value="count"><span>Counted</span></label></div>' +
      '<label class="f">Amount in birr<input id="up_amt" inputmode="numeric" autocomplete="off"></label><label class="f">What for / note<input id="up_note" autocomplete="off"></label><button class="btn wide" type="submit">Save</button></form>' +
      ((window.mayDo ? mayDo('upkeep') : isOwner()) ? '<form id="upFloat" class="row" style="margin-top:10px" novalidate><input id="up_float" inputmode="numeric" placeholder="Float in birr" aria-label="Petty cash float" value="' + (S.petty.float || '') + '" style="flex:1 1 120px"><button class="btn ghost" type="submit">Set the float</button></form>' : '') +
      '<details class="upd"><summary>History</summary>' + S.petty.log.slice(-25).reverse().map(x => '<div class="logline">' + (x.kind === 'top' ? 'Topped up ' : x.kind === 'spend' ? 'Spent ' : 'Counted ') + birr(x.kind === 'count' ? x.counted : x.amount) + (x.note ? ': ' + esc(x.note) : '') + '<small>' + ethShort(D(x.at)) + ', ' + esc(x.by) + '</small></div>').join('') + '</details></div>';
  }

  /* ---------- Suppliers and price history ---------- */
  function priceRows() {
    const m = {};
    S.suppliers.forEach(s => (s.prices || []).forEach(p => { const k = p.item.trim().toLowerCase(); (m[k] = m[k] || []).push({ s: s, p: p }); }));
    return Object.keys(m).sort().map(k => { const L = m[k].sort((a, b) => D(a.p.at) - D(b.p.at)), last = L[L.length - 1], prev = L.length > 1 ? L[L.length - 2] : null, best = L.slice().sort((a, b) => a.p.price - b.p.price)[0];
      return { item: last.p.item, last: last, prev: prev, best: best, up: prev && last.p.price > prev.p.price * 1.15 }; });
  }
  function suppliersCard() {
    const P = priceRows();
    return '<div class="card"><h3>Suppliers and prices</h3><p class="sub">Write down each price you are given. A jump of more than 15% is marked.</p>' +
      (P.length ? P.map(r => '<div class="logline"><b>' + esc(r.item) + '</b>: ' + birr(r.last.p.price) + (r.last.p.unit ? ' per ' + esc(r.last.p.unit) : '') + ' from ' + esc(r.last.s.name) + (r.up ? ' <span class="bad">up from ' + birr(r.prev.p.price) + '</span>' : '') +
        '<small>' + ethShort(D(r.last.p.at)) + (r.best.s !== r.last.s || r.best.p.price < r.last.p.price ? '. Cheapest seen: ' + birr(r.best.p.price) + ' from ' + esc(r.best.s.name) : '') + '</small></div>').join('') : '<p class="sub">No prices yet.</p>') +
      '<form id="upPrice" novalidate style="margin-top:10px"><div class="err" role="alert" hidden></div><label class="f">Supplier<select id="upr_s"><option value="">Choose</option>' + S.suppliers.map(s => '<option value="' + s.uid + '">' + esc(s.name) + '</option>').join('') + '</select></label>' +
      '<div class="row"><label class="f" style="flex:2 1 150px">Item<input id="upr_i" autocomplete="off" list="upr_items"></label><label class="f" style="flex:1 1 90px">Price<input id="upr_p" inputmode="decimal" autocomplete="off"></label><label class="f" style="flex:1 1 90px">Per<input id="upr_u" autocomplete="off" placeholder="kg, box…"></label></div>' +
      '<datalist id="upr_items">' + P.map(r => '<option value="' + esc(r.item) + '">').join('') + '</datalist><button class="btn wide" type="submit">Save the price</button></form>' +
      '<details class="upd"><summary>Suppliers (' + S.suppliers.length + ')</summary>' + S.suppliers.map(s => '<div class="logline"><b>' + esc(s.name) + '</b> · ' + esc(s.what || '') + '<small>' + esc(s.phone || '') + (s.tin ? ' · TIN ' + esc(s.tin) : '') + '</small></div>').join('') +
      '<form id="upSup" novalidate style="margin-top:8px"><div class="err" role="alert" hidden></div><label class="f">Name<input id="ups_n" autocomplete="off"></label><label class="f">Phone<input id="ups_p" inputmode="tel" autocomplete="off"></label><label class="f">What they sell<input id="ups_w" autocomplete="off"></label><label class="f">TIN (optional)<input id="ups_t" inputmode="numeric" maxlength="10" autocomplete="off"></label><button class="btn ghost wide" type="submit">Add the supplier</button></form></details></div>';
  }

  /* ---------- Monthly budget per kind of cost ---------- */
  function budgetRows(t) {
    const k = ethKey(t), a = mStart(k), b = mEnd(k);
    return ENTRY_GROUPS.concat(GROUPS.filter(g => g[0] === 'salaries')).filter(g => S.budget[g[0]] > 0).map(g => { const spent = spentBetween(a, b, g[0]), lim = S.budget[g[0]]; return { g: g, spent: spent, lim: lim, pct: spent / lim }; });
  }
  function budgetCard(t, small) {
    const R = budgetRows(t);
    let h = '<div class="card"><h3>Budget for ' + mName(ethKey(t)) + '</h3>' + (R.length ? R.map(r => '<div class="bud"><div class="bl"><span>' + esc(r.g[1]) + '</span><b class="' + (r.pct >= 1 ? 'bad' : r.pct >= 0.8 ? 'warnc' : '') + '">' + birr(r.spent) + ' of ' + birr(r.lim) + '</b></div><div class="bt"><i class="' + (r.pct >= 1 ? 'over' : r.pct >= 0.8 ? 'near' : '') + '" style="width:' + Math.min(100, r.pct * 100) + '%"></i></div></div>').join('') : '<p class="sub">No budget set yet.</p>');
    if (!small && (window.mayDo ? mayDo('upkeep') : isOwner())) h += '<details class="upd"><summary>Set the monthly budget</summary><form id="upBudget" novalidate>' + ENTRY_GROUPS.concat(GROUPS.filter(g => g[0] === 'salaries')).map(g => '<label class="f">' + esc(g[1]) + '<input data-g="' + g[0] + '" inputmode="numeric" autocomplete="off" value="' + (S.budget[g[0]] || '') + '" placeholder="No limit"></label>').join('') + '<button class="btn wide" type="submit">Save the budget</button></form></details>';
    return h + '</div>';
  }

  /* ---------- The Upkeep tab ---------- */
  window.viewUpkeep = function () {
    ensure();
    const t = now(), v = S.upv || 'meters', segs = [['meters', 'Meters'], ['svc', 'Servicing'], ['petty', 'Petty cash'], ['sup', 'Suppliers']].concat((window.mayDo ? mayDo('upkeep') : isOwner()) ? [['budget', 'Budget']] : []);
    let h = (window.PRACTICE ? practiceGuide() : '') + '<h2 class="pg">Upkeep</h2><p class="pgsub">Meters, servicing, petty cash and suppliers.</p><div class="seg seg4 upseg" role="group" aria-label="Upkeep">' + segs.map(x => '<label><input type="radio" name="upv" value="' + x[0] + '"' + (v === x[0] ? ' checked' : '') + '><span>' + x[1] + '</span></label>').join('') + '</div>';
    if (v === 'meters') h += ((window.mayDo ? mayDo('upkeep') : isOwner()) ? '<form id="upDay" class="card row" novalidate><label class="f" style="flex:1 1 200px;margin:0">Reading day of each Ethiopian month<input id="up_day" inputmode="numeric" value="' + (S.meters.day || 1) + '"></label><button class="btn ghost" type="submit" style="align-self:flex-end">Save</button></form>' : '') + meterCard('water', t) + meterCard('power', t) + trucksCard(t);
    else if (v === 'svc') h += upkeepCard(t);
    else if (v === 'petty') h += pettyCard();
    else if (v === 'sup') h += suppliersCard();
    else h += budgetCard(t);
    if ((window.mayDo ? mayDo('upkeep') : isOwner())) h += '<button class="btn ghost wide" data-a="up-xlsx" style="margin-top:4px">Export to Excel</button>';
    return h;
  };
  /* Things that need someone, for the owner's Home and the manager's Duties */
  function upkeepAlerts(t) {
    ensure();
    const out = [];
    Object.keys(METERS).forEach(k => { if (readingDue(k, t)) out.push(METERS[k][0] + ' reading is due.'); const U = usage(k), l = U[U.length - 1]; if (l && l.high && ethKey(D(l.r.at)) === ethKey(t)) out.push(METERS[k][0] + ': much higher use than normal this month.'); });
    S.upkeep.forEach(x => { const d = dueOf(x); if (d && d <= t) out.push(x.what + ' is due.'); });
    budgetRows(t).forEach(r => { if (r.pct >= 1) out.push(r.g[1] + ' is over budget.'); else if (r.pct >= 0.8) out.push(r.g[1] + ' has used ' + Math.round(r.pct * 100) + '% of the budget.'); });
    priceRows().filter(r => r.up && t - D(r.last.p.at) < 30 * 864e5).forEach(r => out.push(r.item + ' price went up to ' + birr(r.last.p.price) + '.'));
    return out;
  }
  function alertCard(t) {
    const L = upkeepAlerts(t);
    return L.length ? '<div class="card upal"><h3>Upkeep</h3>' + L.map(x => '<p>• ' + esc(x) + '</p>').join('') + '<button class="btn ghost wide" data-a="tab" data-v="upkeep" style="margin-top:8px">Open Upkeep</button></div>' : '';
  }
  const _home = viewHome;
  window.viewHome = function () { const t = now(); ensure(); return alertCard(t) + _home() + (S.budget && Object.keys(S.budget).length ? budgetCard(t, true) : ''); };
  const _duties = viewDuties;
  window.viewDuties = function () { return (isMgr() ? alertCard(now()) : '') + _duties(); };

  /* ---------- Finance: electronic receipts and the money kept apart ---------- */
  function recPays(a, b) {
    const d = REC_DATA; if (!d) return [];
    const out = [];
    (d.bookings || []).forEach(bk => (bk.payments || []).forEach(p => { const at = D(p.at); if (at >= a && at < b && p.amount > 0) out.push({ p: p, b: bk, at: at }); }));
    return out.sort((x, y) => x.at - y.at);
  }
  function ercHtml(list, f) {
    const addr = [f.region, f.city, f.subcity && 'Sub-city ' + f.subcity, f.woreda && 'Woreda ' + f.woreda, f.kebele && 'Kebele ' + f.kebele, f.house && 'House no. ' + f.house].filter(Boolean).join(', ');
    return '<!doctype html><html><head><meta charset="utf-8"><title>Electronic receipts</title><style>body{font:13px/1.4 Arial,sans-serif;color:#111;max-width:760px;margin:20px auto}.r{border:1px solid #bbb;border-radius:6px;padding:10px 14px;margin:0 0 12px;page-break-inside:avoid}h1{font-size:16px;margin:0}.s{color:#555;font-size:11px}table{width:100%;border-collapse:collapse}td{padding:2px 0}td:last-child{text-align:right}</style></head><body>' +
      '<p class="s">Electronic copies for the hotel’s own records. Not a legal (fiscal) receipt.</p>' + list.map(x => { const p = x.p, bk = x.b, g = bk.guest || {};
        return '<div class="r"><h1>' + esc(f.trade || f.legal) + '</h1><div class="s">' + esc(f.legal) + ' · TIN ' + esc(f.tin) + (f.vatno ? ' · VAT reg. ' + esc(f.vatno) : '') + '<br>' + esc(addr) + ' · ' + esc(f.phone) + '</div>' +
          '<table><tr><td>' + esc((f.prefix || 'R') + '-' + p.id) + '</td><td>' + ethShort(x.at) + ' (' + x.at.getUTCDate() + ' ' + MO[x.at.getUTCMonth()] + ' ' + x.at.getUTCFullYear() + '), ' + fmtTime(x.at) + '</td></tr>' +
          '<tr><td>Guest</td><td>' + esc([g.first, g.father, g.grand].filter(Boolean).join(' ')) + ', room ' + esc(rl(bk.roomNo)) + '</td></tr>' + (bk.company ? '<tr><td>Company</td><td>' + esc(bk.company) + (bk.tin ? ', TIN ' + esc(bk.tin) : '') + '</td></tr>' : '') +
          '<tr><td>Paid by</td><td>' + esc(p.method === 'bank' ? 'Bank transfer' + (p.bank ? ' (' + p.bank + ')' : '') : p.method === 'telebirr' ? 'Telebirr' : 'Cash') + '</td></tr>' +
          '<tr><td><b>Amount</b></td><td><b>' + birr(p.amount) + '</b></td></tr>' + (f.vatno && p.receipt ? '<tr><td>VAT (15%) inside</td><td>' + birr(p.vatAdd || p.amount - p.amount / 1.15) + '</td></tr>' : '') + '<tr><td>Received by</td><td>' + esc(p.who || p.by || '') + '</td></tr></table></div>'; }).join('') + '</body></html>';
  }
  function viewERC() {
    if (window.PRACTICE) return '<p class="note plain">Electronic receipts come from the real reception records, so they are not shown in practice.</p>';
    const d = REC_DATA, f = d && d.rcpt && d.rcpt.ok && d.rcpt.ok.f;
    if (!d) { if (REC_VERSION < 0) { loadIncome(true); return '<p class="note plain">Loading the reception records…</p>'; } return '<p class="note plain">There are no reception records yet.</p>'; }
    if (!f) return '<div class="card"><h3>Electronic receipts</h3><p class="note warn">The owner or the manager has not approved the receipt layout yet (Reception, Admin, Receipts & approvals).</p></div>';
    const t = now(), k = S.ercK || ethKey(t), L = recPays(mStart(k), mEnd(k));
    return '<div class="card"><h3>Electronic receipts</h3><p class="sub">One for each payment taken at reception, in the approved layout. For the hotel’s records, not legal receipts.</p>' +
      '<div class="row" style="align-items:center"><button class="btn ghost" data-a="erc-prev" style="flex:0 0 auto">‹</button><b style="flex:1;text-align:center">' + mName(k) + '</b><button class="btn ghost" data-a="erc-next" style="flex:0 0 auto">›</button></div>' +
      '<p>' + L.length + ' payments, ' + birr(L.reduce((s, x) => s + x.p.amount, 0)) + '.</p><button class="btn wide" data-a="erc-dl"' + (L.length ? '' : ' disabled') + '>Save or send this month’s receipts</button>' +
      L.slice(-20).reverse().map(x => '<div class="logline">' + esc((f.prefix || 'R') + '-' + x.p.id) + ' · ' + birr(x.p.amount) + '<small>Room ' + esc(rl(x.b.roomNo)) + ', ' + ethShort(x.at) + ', ' + fmtTime(x.at) + '</small></div>').join('') + '</div>';
  }
  function viewSide() {
    if (window.PRACTICE) return '<p class="note plain">These come from the real reception records, so they are not shown in practice.</p>';
    const d = REC_DATA;
    if (!d) { if (REC_VERSION < 0) { loadIncome(true); return '<p class="note plain">Loading the reception records…</p>'; } return '<p class="note plain">There are no reception records yet.</p>'; }
    const t = now(), k = S.ercK || ethKey(t), a = mStart(k), b = mEnd(k), ex = (d.extras || []).filter(x => x.paid && D(x.paid.at) >= a && D(x.paid.at) < b), rs = (d.resto || []).filter(x => D(x.at) >= a && D(x.at) < b);
    const sum = L => round2(L.reduce((s, x) => s + x.amount, 0)), by = (L, k2) => sum(L.filter(x => (x.paid ? x.paid.how : x.how) === k2));
    const tbl = (title, L, note) => '<div class="card"><h3>' + title + '</h3><p class="sub">' + note + '</p><table class="bill"><tr><td>Cash</td><td>' + birr(by(L, 'cash')) + '</td></tr><tr><td>Bank transfer</td><td>' + birr(by(L, 'bank')) + '</td></tr><tr><td>Telebirr</td><td>' + birr(by(L, 'telebirr')) + '</td></tr><tr class="sumrow"><td>' + L.length + ' sales</td><td>' + birr(sum(L)) + '</td></tr></table></div>';
    return '<div class="row" style="align-items:center"><button class="btn ghost" data-a="erc-prev" style="flex:0 0 auto">‹</button><b style="flex:1;text-align:center">' + mName(k) + '</b><button class="btn ghost" data-a="erc-next" style="flex:0 0 auto">›</button></div>' +
      tbl('Laundry', ex.filter(x => x.kind === 'Laundry'), 'Charged to guests. Not in the room money.') + tbl('Minibar', ex.filter(x => x.kind === 'Minibar'), 'Charged to guests. Not in the room money.') + tbl('Restaurant', rs, 'The restaurant’s own sales, kept apart from the hotel.');
  }
  const _fin = viewFinance;
  window.viewFinance = function () {
    let h = _fin();
    if (!FIN) return h;
    const extra = [['erc', 'E-receipts'], ['side', 'Laundry & restaurant']];
    h = h.replace(/(<div class="seg seg4 dseg" role="tablist" aria-label="Finance">[\s\S]*?)(<\/div>)/, (m, a, z) => a + extra.map(x => '<label><input type="radio" name="fview" value="' + x[0] + '"' + (S.fview === x[0] ? ' checked' : '') + '><span>' + x[1] + '</span></label>').join('') + z);
    if (S.fview === 'erc' || S.fview === 'side') {
      const cut = h.indexOf('</div>', h.indexOf('aria-label="Finance"')) + 6;
      h = h.slice(0, cut).replace(/(<input type="radio" name="fview" value="(?!erc|side)[^"]*") checked/g, '$1') + (S.fview === 'erc' ? viewERC() : viewSide());
    }
    if (isOwner() || isFin()) h += '<button class="btn ghost wide" data-a="up-xlsx" style="margin-top:4px">Export to Excel</button>';
    return h;
  };

  /* ---------- Excel export ---------- */
  function dstr(x) { const d = D(x); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); }
  async function exportXlsx() {
    ensure();
    if (!REC_DATA && !window.PRACTICE) await loadIncome(true);
    const sheets = [];
    sheets.push({ name: 'Spending', rows: [['Date', 'Ethiopian date', 'Kind', 'Item', 'Birr', 'Paid by', 'From', 'Note', 'Entered by']].concat(liveExp().slice().sort((a, b) => a.at - b.at).map(e => [dstr(e.at), ethShort(e.at), gname(e.group), e.item, e.amount, e.how, e.payer, e.note || '', e.by || ''])) });
    if (S.income) sheets.push({ name: 'Room income', rows: [['Date', 'Ethiopian date', 'Kind', 'Birr']].concat(S.income.slice().sort((a, b) => a.at - b.at).map(x => [dstr(x.at), ethShort(D(x.at)), x.kind, x.amount])) });
    const d = REC_DATA || {};
    sheets.push({ name: 'Laundry and minibar', rows: [['Date', 'Room', 'Kind', 'Item', 'Birr', 'Paid', 'How']].concat((d.extras || []).map(x => [dstr(x.at), rl(x.roomNo), x.kind, x.item, x.amount, x.paid ? 'Yes' : 'No', x.paid ? x.paid.how : ''])) });
    sheets.push({ name: 'Restaurant', rows: [['Date', 'Item', 'For', 'Birr', 'How', 'By']].concat((d.resto || []).map(x => [dstr(x.at), x.item, x.who || 'Walk-in', x.amount, x.how, x.by])) });
    if (S.meters) sheets.push({ name: 'Meter readings', rows: [['Date', 'Ethiopian date', 'Meter', 'Reading', 'Price per unit', 'Used since last', 'Cost estimate']].concat(['water', 'power'].reduce((rows, k) => { const U = usage(k), L = readingsOf(k); return rows.concat(L.map((r, i) => { const u = i ? U[i - 1] : null; return [dstr(r.at), ethShort(D(r.at)), METERS[k][0], r.value, r.tariff || '', u ? u.used : '', u && u.cost !== null ? u.cost : '']; })); }, [])) });
    if (S.petty) sheets.push({ name: 'Petty cash', rows: [['Date', 'What', 'Birr', 'Note', 'By']].concat(S.petty.log.map(x => [dstr(x.at), x.kind === 'top' ? 'Topped up' : x.kind === 'spend' ? 'Spent' : 'Counted', x.kind === 'count' ? x.counted : x.amount, x.note || '', x.by])) });
    const blob = XLSX_LITE.book(sheets), name = 'hotel-' + dstr(now()) + '.xlsx';
    const C = window.Capacitor, P = C && C.Plugins;
    try {
      if (C && C.isNativePlatform && C.isNativePlatform() && P && P.Filesystem && P.Share) {
        const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
        const w = await P.Filesystem.writeFile({ path: name, data: b64, directory: 'CACHE' }); await P.Share.share({ title: name, files: [w.uri] }); return;
      }
      const f = new File([blob], name, { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }

  /* ---------- Taps and forms ---------- */
  document.addEventListener('change', e => {
    if (e.target.name === 'upv') { S.upv = e.target.value; render(); }
  });
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-a^="up-"],[data-a^="erc-"]');
    if (!el) return;
    ensure();
    const a = el.dataset.a, u = el.dataset.u, me = S.user.name, t = now();
    if (a === 'up-done') { const x = S.upkeep.find(y => y.uid === u); if (!x) return; x.last = t; logIt(me, 'Serviced: ' + x.what); save(); render(); toast(x.what + ' recorded. Next: ' + ethShort(dueOf(x)) + '.'); }
    else if (a === 'up-del') { const i = S.upkeep.findIndex(y => y.uid === u); if (i >= 0) { logIt(me, 'Removed from the service schedule: ' + S.upkeep[i].what); S.upkeep.splice(i, 1); save(); render(); } }
    else if (a === 'up-xlsx') { el.disabled = true; try { await exportXlsx(); } finally { el.disabled = false; } }
    else if (a === 'erc-prev' || a === 'erc-next') { const k = S.ercK || ethKey(t); S.ercK = a === 'erc-prev' ? prevKey(k) : nextKey(k); render(); }
    else if (a === 'erc-dl') {
      const k = S.ercK || ethKey(t), f = REC_DATA && REC_DATA.rcpt && REC_DATA.rcpt.ok && REC_DATA.rcpt.ok.f; if (!f) return;
      const html = ercHtml(recPays(mStart(k), mEnd(k)), f);
      HotelBackup.share({ name: 'receipts-' + k + '.html', text: html }, 'Electronic receipts ' + mName(k), 'text/html').catch(() => toast('Could not save the file.'));
    }
  });
  document.addEventListener('submit', e => {
    const f = e.target, id = f.id;
    if (!/^up[A-Z_]/.test(id)) return;
    e.preventDefault(); e.stopImmediatePropagation(); ensure();
    const me = S.user.name, t = now(), err = L => showErrors(L, f);
    if (id.indexOf('upMeter_') === 0) {
      const kind = id.slice(8), v = num(f.elements.v.value), p = f.elements.p.value === '' ? null : num(f.elements.p.value), L = readingsOf(kind), last = L[L.length - 1];
      if (!(v >= 0) || f.elements.v.value === '') return err(['Enter the number on the meter.']);
      if (last && v < last.value) return err(['This is lower than the last reading (' + last.value + '). Check the number.']);
      S.meters.readings.push({ uid: uidNew(), kind: kind, at: t, value: v, tariff: p, by: me });
      logIt(me, METERS[kind][0] + ' reading: ' + v + ' ' + METERS[kind][1]); save(); render();
      const U = usage(kind), l = U[U.length - 1];
      if (l && l.high) tg('\u{1F4A7} ' + METERS[kind][0] + ': ' + Math.round(l.used) + ' ' + METERS[kind][1] + ' this month, normal is about ' + Math.round(l.normal) + '. Check for waste or leaks.');
      toast(l ? 'Saved. Used ' + Math.round(l.used) + ' ' + METERS[kind][1] + ' since the last reading.' : 'Saved as the starting reading.');
    } else if (id === 'upDay') { const d = Math.round(num(q('#up_day').value)); if (!(d >= 1 && d <= 30)) return err(['Choose a day from 1 to 30.']); S.meters.day = d; save(); render(); toast('Readings are due on day ' + d + ' of each month.'); }
    else if (id === 'upTruck') {
      const l = num(q('#ut_l').value), c = num(q('#ut_c').value), who = q('#ut_who').value.trim();
      if (!(c > 0)) return err(['Enter the cost.']);
      const ex = addExpense({ at: t, group: 'tanker', item: 'Water truck delivery', amount: c, how: 'cash', payer: 'hotel', note: [l > 0 ? l + ' litres' : '', who].filter(Boolean).join(', '), by: me });
      if (l > 0) ex.litres = l; logIt(me, 'Water truck fill-up: ' + birr(c) + (l > 0 ? ', ' + l + ' litres' : '')); save(); render(); toast('Fill-up recorded as a cost.');
    } else if (id === 'upSvc') { const w = q('#us_what').value.trim(), ev = Math.round(num(q('#us_every').value)); if (!w || !(ev > 0)) return err(['Say what needs servicing and how many days apart.']); S.upkeep.push({ uid: uidNew(), what: w, every: ev, last: null, note: '' }); save(); render(); }
    else if (id === 'upPetty') {
      const k = (q('input[name="up_pk"]:checked') || {}).value || 'spend', amt = num(q('#up_amt').value), note = q('#up_note').value.trim();
      if (q('#up_amt').value === '' || !(amt >= 0)) return err(['Enter the amount.']);
      if (k === 'spend' && !note) return err(['Say what the money was spent on.']);
      if (k === 'count') { const bal = pettyBal(), diff = round2(amt - bal); if (Math.abs(diff) >= 1 && !note) return err(['The box should have ' + birr(bal) + '. Say why it is different.']); S.petty.log.push({ uid: uidNew(), at: t, kind: 'count', counted: amt, expected: bal, diff: diff, note: note, by: me }); logIt(me, 'Counted petty cash: ' + birr(amt) + (Math.abs(diff) >= 1 ? ' (' + birr(diff) + ')' : '')); }
      else { S.petty.log.push({ uid: uidNew(), at: t, kind: k, amount: amt, note: note, by: me }); if (k === 'spend') addExpense({ at: t, group: 'daily', item: note, amount: amt, how: 'cash', payer: 'hotel', note: 'Petty cash', by: me }); logIt(me, (k === 'top' ? 'Topped up petty cash: ' : 'Petty cash spent: ') + birr(amt) + (note ? ' (' + note + ')' : '')); }
      save(); render(); toast('Saved.');
    } else if (id === 'upFloat') { const v = num(q('#up_float').value); if (!(v >= 0)) return err(['Enter the float.']); S.petty.float = v; save(); render(); }
    else if (id === 'upSup') { const n = q('#ups_n').value.trim(); if (!n) return err(['Enter the supplier’s name.']); S.suppliers.push({ uid: uidNew(), name: n, phone: q('#ups_p').value.trim(), what: q('#ups_w').value.trim(), tin: q('#ups_t').value.trim(), prices: [] }); logIt(me, 'Added the supplier ' + n); save(); render(); }
    else if (id === 'upPrice') {
      const s = S.suppliers.find(x => x.uid === q('#upr_s').value), i = q('#upr_i').value.trim(), p = num(q('#upr_p').value);
      if (!s || !i || !(p > 0)) return err(['Choose the supplier, the item and the price.']);
      s.prices = s.prices || []; s.prices.push({ uid: uidNew(), at: t, item: i, price: p, unit: q('#upr_u').value.trim(), by: me });
      const r = priceRows().find(x => x.item.toLowerCase() === i.toLowerCase());
      if (r && r.up) tg('\u{1F4C8} Price up: ' + i + ' now ' + birr(p) + ' from ' + s.name + ' (was ' + birr(r.prev.p.price) + ').');
      save(); render(); toast(r && r.up ? 'Saved. This is more than 15% above the last price.' : 'Saved.');
    } else if (id === 'upBudget') { if (!(window.mayDo ? mayDo('upkeep') : isOwner())) return; f.querySelectorAll('input[data-g]').forEach(x => { const v = num(x.value); if (x.value !== '' && v > 0) S.budget[x.dataset.g] = v; else delete S.budget[x.dataset.g]; }); logIt(me, 'Changed the monthly budget'); save(); render(); toast('Budget saved.'); }
  }, true);

  const css = document.createElement('style');
  css.textContent = '.upseg,.seg4.dseg{overflow-x:auto;scrollbar-width:none}.upseg::-webkit-scrollbar{display:none}.upseg label{flex:0 0 auto}.upseg span{padding:8px 12px;white-space:nowrap}' +
    '.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0 10px}.stat{background:var(--paper);border-radius:8px;padding:8px;text-align:center}.stat b{display:block;font:700 22px/1.1 "Barlow Semi Condensed","Barlow",sans-serif}.stat span{font-size:12px;color:var(--ink2)}' +
    '.ubars{display:flex;gap:8px;align-items:flex-end;height:90px;margin:8px 0 12px}.ub{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;gap:3px}.ub i{display:block;width:70%;background:var(--action);border-radius:4px 4px 0 0}.ub i.hi{background:var(--bad)}.ub small{font-size:11px;color:var(--ink2)}' +
    '.upd{margin-top:10px}.upd summary{cursor:pointer;min-height:40px;display:flex;align-items:center;color:var(--ink2)}.bad{color:var(--bad)}.warnc{color:var(--warn)}' +
    '.bud{margin:8px 0}.bl{display:flex;justify-content:space-between;gap:8px;font-size:14px}.bt{height:8px;border-radius:4px;background:var(--paper);overflow:hidden;margin-top:4px}.bt i{display:block;height:100%;background:var(--action)}.bt i.near{background:#C98A12}.bt i.over{background:var(--bad)}' +
    '.upal p{margin:4px 0}@media (prefers-reduced-motion:no-preference){.ub i{animation:growy .6s cubic-bezier(.2,.8,.2,1) both;transform-origin:bottom}.bt i{animation:growx .6s cubic-bezier(.2,.8,.2,1) both;transform-origin:left}}@keyframes growy{from{transform:scaleY(.1)}}@keyframes growx{from{transform:scaleX(.05)}}';
  document.head.appendChild(css);
  window.COSTS_PLUS = { usage: usage, pettyBal: pettyBal, upkeepAlerts: upkeepAlerts, exportXlsx: exportXlsx };
})();
