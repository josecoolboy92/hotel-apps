/* Costs 1.9: the Manage tab. One place for what needs the owner, the manager or the finance manager:
   payments to collect with their dates, every cash entry and bank transfer with its time, receipts with labels,
   store items running out, finances that need attention, and when the Telegram reports are sent. */
(function () {
  'use strict';
  const q = (s, r) => (r || document).querySelector(s), E = window.HEasy, CBE = 'Commercial Bank of Ethiopia';
  const D = x => x instanceof Date ? x : new Date(x && x.$d !== undefined ? x.$d : x);
  const may = () => !!(S.user && (isAdm() || isFin())), me = () => ({ p_user: NET.user, p_pin: NET.pin });
  const M = { v: 'now', how: 'all', day: '', q: '', mode: 'name', lab: '', cq: '', tm: null, tmBusy: false };
  const guest = b => [b.guest && b.guest.first, b.guest && b.guest.father, b.guest && b.guest.grand].filter(Boolean).join(' ') || 'Guest';
  const ok = b => b && Array.isArray(b.charges) && Array.isArray(b.payments);

  /* ---------- Payments to collect ---------- */
  function dues(t) {
    const R = REC_DATA || {}, out = [], B = (R.bookings || []).filter(ok);
    (R.debts || []).forEach(x => { if (x.left > 0.001) out.push({ k: 'debt', id: x.uid, name: x.guest, room: x.roomNo, phone: x.phone, amt: x.left, by: x.payBy || '', why: 'Pay later' + (x.approvedBy ? ', approved by ' + x.approvedBy : '') }); });
    B.forEach(b => { const d = due(b); if (d > 0.001 && b.status === 'active' && !b.tentative) out.push({ k: 'stay', id: b.uid || b.id, name: guest(b), room: b.roomNo, phone: (b.guest || {}).phone, amt: d, by: b.collectBy || (b.exitAt ? E.iso(D(b.exitAt)) : ''), why: b.collectBy ? 'In the hotel now' : 'In the hotel now. The date is their exit day' }); });
    (R.companies || []).forEach(c => { const amt = round2(B.filter(b => b.coUid === c.uid && b.status === 'closed').reduce((s, b) => s + Math.max(0, due(b)), 0)); if (amt > 0.001) out.push({ k: 'co', id: c.uid, name: c.name, phone: c.phone, amt: amt, by: c.payBy || '', why: 'Company' + (c.terms ? ': ' + c.terms : '') }); });
    return out.sort((a, b) => E.byDate(a.by, b.by) || b.amt - a.amt);
  }
  const late = (L, t) => L.filter(x => { const n = E.left(x.by, t); return n != null && n <= 0; });
  const tel = p => String(p || '').replace(/[^\d+]/g, '');
  function dueRow(x, t) {
    const msg = I18N.t('Hello') + ' ' + x.name + ', ' + I18N.t('this is a reminder from the hotel. Amount to pay') + ': ' + birr(x.amt) + (x.by ? '. ' + I18N.t('Date') + ': ' + ethShort(E.day(x.by)) + ' (' + fmtDay(E.day(x.by)) + ')' : '') + '.';
    return '<div class="duerow">' + E.badge(x.by, t) + '<div class="dx"><b><span>' + esc(x.name) + '</span><span>' + birr(x.amt) + '</span></b>' + E.pill(x.by, t) + '<small>' + (x.room ? 'Room ' + esc(rl(x.room)) + '. ' : '') + esc(x.why) + '</small>' +
      '<div class="row">' + (tel(x.phone) ? '<a class="btn ghost" href="tel:' + tel(x.phone) + '">Call</a><a class="btn ghost" href="sms:' + tel(x.phone) + '?body=' + encodeURIComponent(msg) + '">Text a reminder</a>' : '') + (isAdm() ? '<button class="btn ghost" data-mg="date" data-k="' + x.k + '" data-id="' + esc(x.id) + '">' + (x.by ? 'Change the date' : 'Set a date') + '</button>' : '') + '</div></div></div>';
  }
  const modes = id => '<div class="seg" role="group" aria-label="Search by" style="margin:8px 0 12px">' + [['name', 'Name or room'], ['price', 'Price']].map(x => '<label><input type="radio" name="' + id + '" value="' + x[0] + '"' + (M.mode === x[0] ? ' checked' : '') + '><span>' + x[1] + '</span></label>').join('') + '</div>';
  const ph = () => M.mode === 'price' ? 'Type a price, like 1000' : 'Search by name, room or reference';
  const near = () => '<h3 style="margin:16px 0 4px">Similar names</h3>';
  function dueList(t) {
    const L = dues(t); if (!L.length) return '<p class="note ok top0">Nobody owes the hotel money.</p>';
    const f = E.find(M.cq, L, { mode: M.mode, name: x => x.name, text: x => (x.room ? 'room ' + rl(x.room) : '') + ' ' + (x.phone || ''), prices: x => [x.amt] });
    if (M.cq.trim()) return (f.hit.length ? '<div class="card">' + f.hit.map(x => dueRow(x, t)).join('') + '</div>' : '') + (f.near.length ? near() + '<div class="card">' + f.near.map(x => dueRow(x, t)).join('') + '</div>' : '') || '<p class="note plain top0">Nothing matches this search.</p>';
    const G = [['late', 'Late'], ['now', 'Today'], ['soon', 'In the next 3 days'], ['later', 'Later'], ['none', 'No date set']];
    return G.map(g => { const R = L.filter(x => E.level(E.left(x.by, t)) === g[0]); return R.length ? '<div class="card"><h3>' + g[1] + '</h3><p class="sub">' + birr(R.reduce((s, x) => s + x.amt, 0)) + '</p>' + R.map(x => dueRow(x, t)).join('') + '</div>' : ''; }).join('');
  }

  /* ---------- Cash and transfers, with the time of each ---------- */
  function moneyIn() {
    const out = [];
    ((REC_DATA || {}).bookings || []).forEach(b => (b.payments || []).forEach(p => { if (p && p.at && p.amount) out.push({ at: D(p.at), got: p.got ? D(p.got) : null, amt: Number(p.amount), m: p.method || 'cash', bank: p.bank || '', acct: p.account, tacct: p.tacct, rtgs: p.rtgs, ref: p.ref || '', who: p.who || '', room: b.roomNo, name: guest(b), rc: !!p.receipt, id: p.id || '' }); }));
    const br = window.HBar && REC_DATA && REC_DATA.bar ? HBar.live(HBar.norm(REC_DATA.bar)) : [];
    br.forEach(s => { const p = s.paid; if (p) out.push({ at: D(p.at), got: p.got ? D(p.got) : null, amt: HBar.take(s), m: p.how, bank: p.bank || '', acct: p.account, tacct: p.tacct, ref: p.ref || '', who: p.by || '', room: s.room, name: s.guest, rc: !!s.receipt, id: s.rno || '', what: HBar.what(s) }); });
    return out.sort((a, b) => b.at - a.at);
  }
  const FL = [['all', 'All', () => true], ['cash', 'Cash', x => x.m === 'cash'], ['cbe1', 'CBE account 1', x => x.m === 'bank' && x.acct !== 'second'], ['cbe2', 'CBE account 2', x => x.m === 'bank' && x.acct === 'second'], ['tele', 'Telebirr', x => x.m === 'telebirr'], ['rc', 'With a VAT receipt', x => x.rc], ['norc', 'Without a receipt', x => !x.rc]];
  const howIn = x => x.m === 'cash' ? 'Cash' : x.m === 'telebirr' ? (x.tacct === 'second' ? 'Telebirr, second account' : 'Telebirr, first account') : 'CBE account ' + (x.acct === 'second' ? 2 : 1);
  function inRow(x, dayToo) {
    const lag = x.got ? Math.round((x.at - x.got) / 60000) : 0, g = x.got || x.at;
    return '<div class="mgin"><span class="mgt"><b>' + fmtTime(g) + '</b><small>' + ethClock(g) + '</small></span><span class="mgw"><b>' + esc(howIn(x)) + '</b><small>Room ' + esc(rl(x.room)) + ', ' + esc(x.name) + '</small>' + (x.what ? '<small>' + esc(x.what) + '</small>' : '') + (x.m === 'bank' && x.bank ? '<small>From ' + esc(x.bank) + (x.rtgs ? ', RTGS' : '') + '</small>' : '') + (x.rc ? '<small>With a VAT receipt</small>' : '') + (dayToo ? '<small>' + bothDays(x.at) + '</small>' : '') +
      (x.ref ? '<small>Reference: ' + esc(x.ref) + '</small>' : '') + (x.got ? '<small>Written at ' + fmtTime(x.at) + '</small>' : '') + (lag >= 60 ? '<small class="warnt">Written ' + (lag >= 120 ? Math.floor(lag / 60) + ' hours' : lag + ' minutes') + ' after the money came</small>' : '') + (x.who ? '<small>Entered by ' + esc(x.who) + '</small>' : '') + '</span><b class="mga' + (x.amt < 0 ? ' out' : '') + '">' + birr(x.amt) + '</b></div>';
  }
  const sumRow = (f, W) => { const R = W.filter(f[2]), z = R[0]; return '<tr><td>' + f[1] + '<small class="sub" style="display:block">' + (z ? 'Last entry at ' + fmtTime(z.at) : 'No entry') + '</small></td><td>' + birr(R.reduce((s, x) => s + x.amt, 0)) + '</td></tr>'; };
  function inList(t) {
    const F = FL.find(f => f[0] === M.how) || FL[0], all = moneyIn().filter(F[2]);
    if (M.q.trim()) {
      const f = E.find(M.q, all, { mode: M.mode, name: x => x.name, text: x => 'room ' + rl(x.room) + ' ' + x.ref + ' ' + x.id, prices: x => [Math.abs(x.amt)] });
      const box = L => '<div class="card">' + L.slice(0, 60).map(x => inRow(x, true)).join('') + (L.length > 60 ? '<p class="sub">Showing the newest 60.</p>' : '') + '</div>';
      return (f.hit.length ? box(f.hit) : '') + (f.near.length ? near() + box(f.near) : '') || '<p class="note plain top0">Nothing matches this search.</p>';
    }
    const d = E.day(M.day) || dayStart(t), L = all.filter(x => sameDay(x.at, d)), W = moneyIn().filter(x => sameDay(x.at, d)), isT = sameDay(d, t);
    let h = '<div class="mgday"><button class="btn ghost" data-mg="day" data-n="-1" aria-label="Day before">‹</button><b>' + (isT ? 'Today' : WD[d.getUTCDay()]) + '<small>' + bothDays(d) + '</small></b><button class="btn ghost" data-mg="day" data-n="1" aria-label="Day after"' + (isT ? ' disabled' : '') + '>›</button></div>';
    h += '<div class="card"><table class="bill">' + FL.slice(1, 5).map(f => sumRow(f, W)).join('') + '<tr class="sumrow"><td>Total</td><td>' + birr(W.reduce((s, x) => s + x.amt, 0)) + '</td></tr>' + FL.slice(5).map(f => sumRow(f, W)).join('') + '</table></div>';
    return h + (L.length ? '<div class="card">' + L.map(x => inRow(x)).join('') + '</div>' : '<p class="note plain top0">No money was written down on this day.</p>');
  }

  /* ---------- Receipts and their labels ---------- */
  const KN = { receipt: 'Receipt', expense: 'Purchase receipt', screenshot: 'Screenshot', item: 'Items bought', other: 'Photo' };
  const loc = v => hotelTime(typeof v === 'number' ? v : new Date(v).getTime());
  function rcView() {
    if (!S.rcpts) { loadReceipts(); return '<p class="note plain">Loading…</p>'; }
    const P = S.rcpts, cnt = {}; P.forEach(p => { const k = p.label || ''; cnt[k] = (cnt[k] || 0) + 1; }); E.addLabels(Object.keys(cnt).filter(Boolean));
    const un = P.filter(p => !p.reviewed_by).length, L = P.filter(p => M.lab === '' ? true : M.lab === '!new' ? !p.reviewed_by : M.lab === '!none' ? !p.label : p.label === M.lab);
    const chip = (v, n, c) => '<label><input type="radio" name="mg_lab" value="' + esc(v) + '"' + (M.lab === v ? ' checked' : '') + '><span>' + '<i style="font-style:normal">' + esc(n) + '</i>&nbsp;· ' + c + '</span></label>';
    return '<div class="stack"><button class="btn" data-mg="scan">Scan a receipt</button></div><p class="sub" style="margin:4px 0 10px">Each photo also goes to the linked Telegram phones, with its label.</p>' +
      '<div class="lbls">' + chip('', 'All', P.length) + (un ? chip('!new', 'Not checked', un) : '') + Object.keys(cnt).filter(Boolean).sort((a, b) => cnt[b] - cnt[a]).map(k => chip(k, k, cnt[k])).join('') + (cnt[''] ? chip('!none', 'No label', cnt['']) : '') + '</div>' +
      (L.length ? L.map(p => { const d = loc(p.at); return '<button class="card rost" data-mg="rc" data-id="' + p.id + '"><b>' + (KN[p.kind] || 'Photo') + (p.amount ? ', ' + birr(p.amount) : '') + '</b>' + (p.label ? '<span><i class="mglab">' + esc(p.label) + '</i></span>' : '<span class="warnt">No label yet</span>') +
        '<span class="sub">' + esc(p.by || '') + ', ' + ethShort(d) + ' ' + fmtTime(d) + (p.room ? ', room ' + esc(rl(p.room)) : '') + '</span>' + (p.note ? '<span>' + esc(p.note) + '</span>' : '') + '<span class="' + (p.reviewed_by ? 'okt' : 'warnt') + '">' + (p.reviewed_by ? 'Checked by ' + esc(p.reviewed_by) : 'Not checked yet') + '</span></button>'; }).join('') : '<p class="note plain">No photos here yet.</p>');
  }
  function scanSheet() {
    return '<form id="mgScan" novalidate><div class="err" role="alert" hidden></div><label class="f">Photo<input id="mgs_file" type="file" accept="image/*" capture="environment"><small>Take a photo of the receipt. It is made small and clear by itself.</small></label><label class="f">Or choose a saved picture<input id="mgs_file2" type="file" accept="image/*"><small>For example, a screenshot of a bank transfer.</small></label>' +
      E.labelPick('mgs_lab', '') + '<label class="f">Amount in birr<input id="mgs_amt" inputmode="decimal" autocomplete="off"><small>Optional.</small></label><label class="f">Note<input id="mgs_note" maxlength="200" autocomplete="off"><small>Optional.</small></label><button class="btn wide" type="submit" id="mgsBtn">Send the receipt</button></form>';
  }
  function rcSheet() {
    const p = (S.rcpts || []).find(x => x.id === S.sheet.id); if (!p) return '';
    return '<div id="rcImg" class="rcimg"><p class="sub">' + (window.PRACTICE ? 'Practice: there is no real photo.' : 'Loading the photo…') + '</p></div>' + (p.note ? '<p>' + esc(p.note) + '</p>' : '') + '<form id="mgLab" novalidate style="margin-top:12px">' + E.labelPick('mgl_lab', p.label || '') + '<button class="btn ghost wide" type="submit">Save the label</button></form>' +
      (!p.reviewed_by ? '<div class="stack" style="margin-top:12px"><button class="btn" data-mg="rcok" data-id="' + p.id + '">Mark as checked</button></div>' : '');
  }

  /* ---------- Items running out ---------- */
  function stock() {
    const out = []; if (STORE && STORE.moves.length) STORE.items.forEach(i => { if (!(i.min > 0)) return; const r = i.qty / i.min; if (r < 1.25) out.push({ name: i.name, cat: (STORE_CATS.find(c => c[0] === i.cat) || ['', 'Other'])[1], qty: i.qty, unit: i.unit, min: i.min, lvl: i.qty <= 0 ? 0 : r < 1 ? 1 : 2 }); });
    if (window.HBar && REC_DATA && REC_DATA.bar) HBar.trends(HBar.norm(REC_DATA.bar), now()).forEach(r => { if (r.low) out.push({ name: HBar.label(r.x), cat: 'Drinks and packages', qty: r.left, unit: 'pieces', min: r.x.min, lvl: r.left <= 0 ? 0 : 1 }); });
    if (!isFin() && S.slippers && S.slippers.log && (S.slippers.log.length || S.slippers.stock) && S.slippers.stock < S.slippers.min) out.push({ name: 'Slippers for the rooms', cat: 'Room items', qty: S.slippers.stock, unit: 'pairs', min: S.slippers.min, lvl: S.slippers.stock <= 0 ? 0 : 1 });
    return out.sort((a, b) => a.lvl - b.lvl || a.qty / a.min - b.qty / b.min);
  }
  const buyText = () => '🛒 ' + I18N.t('To buy') + ' · ' + bothDays(now()) + '\n' + stock().filter(x => x.lvl < 2).map(x => '• ' + I18N.t(x.name) + ': ' + (x.min - x.qty) + ' ' + I18N.t(x.unit) + ' (' + I18N.t('left') + ' ' + x.qty + ')').join('\n');
  function stView() {
    const L = stock();
    if (STORE && !STORE.moves.length && !L.length) return '<p class="note plain top0">The store has not been counted yet. When the store keeper records what is there, items that run low show here.</p>';
    if (!L.length) return '<p class="note ok top0">Nothing is running out.</p>';
    const G = [[0, 'Finished'], [1, 'Running out'], [2, 'Soon']];
    return (L.some(x => x.lvl < 2) ? '<div class="row" style="margin-bottom:12px"><button class="btn" data-mg="buytg">Send the list to Telegram</button><button class="btn ghost" data-mg="buyshare">Share or copy it</button></div>' : '') +
      G.map(g => { const R = L.filter(x => x.lvl === g[0]); return R.length ? '<div class="card"><h3>' + g[1] + '</h3>' + R.map(x => '<div class="mgst"><span><b>' + esc(x.name) + '</b><small>' + x.cat + '</small></span><span class="r"><b class="l' + x.lvl + '">' + x.qty + ' <i>' + esc(x.unit) + '</i></b><small>Keep at least ' + x.min + '</small></span><i class="mgbar"><u class="l' + x.lvl + '" style="width:' + Math.max(2, Math.min(100, x.qty / x.min * 100)) + '%"></u></i></div>').join('') + '</div>' : ''; }).join('') +
      (isAdm() ? '<button class="btn ghost wide" data-mg="store">Open the store</button>' : '');
  }

  /* ---------- What needs attention ---------- */
  function finList(t) {
    const L = [], add = (lvl, text, go) => L.push({ lvl: lvl, text: text, go: go }), R = REC_DATA || {};
    const A = late(dues(t), t), od = A.filter(x => E.left(x.by, t) < 0), td = A.filter(x => E.left(x.by, t) === 0), sum = X => birr(X.reduce((s, x) => s + x.amt, 0));
    if (od.length) add('bad', plural(od.length, 'payment is', 'payments are') + ' late: ' + sum(od) + '.', 'due');
    if (td.length) add('warn', plural(td.length, 'payment', 'payments') + ' to collect today: ' + sum(td) + '.', 'due');
    const nd = dues(t).filter(x => !x.by).length; if (nd) add('warn', plural(nd, 'payment has', 'payments have') + ' no collection date.', 'due');
    const w = finWaiting().length; if (w) add('warn', plural(w, 'change is', 'changes are') + ' waiting for approval.', 'appr');
    const un = (S.rcpts || []).filter(p => !p.reviewed_by).length; if (un) add('warn', plural(un, 'receipt photo is', 'receipt photos are') + ' not checked yet.', 'rcpt');
    (R.waivers || []).filter(x => x.status === 'waiting').forEach(x => add('warn', 'Room ' + rl(x.roomNo) + ': a waiver or pay later of ' + birr(x.amount) + ' waits for a yes in the Reception app.', ''));
    (R.discounts || []).filter(x => x.status === 'waiting').forEach(x => add('warn', 'Room ' + rl(x.roomNo) + ': a discount of ' + birr(x.amount) + ' waits for a yes in the Reception app.', ''));
    const ni = (R.incidents || []).filter(x => !x.closed && !x.false).length, bw = (R.blacklist || []).filter(x => x.st === 'wait').length; if (ni) add('bad', plural(ni, 'incident is', 'incidents are') + ' open. See them in the Reception app: Services, Safety.', ''); const wc = (R.wrongChecks || []).filter(x => x.st === 'wait').length; if (wc) add('warn', plural(wc, 'wrong room check waits', 'wrong room checks wait') + ' for a decision, in the Reception app.', ''); if (bw) add('warn', plural(bw, 'guest waits', 'guests wait') + ' for a decision on the blacklist, in the Reception app.', '');
    (R.cashCounts || []).filter(c => Math.abs(c.diff || 0) >= 1 && t - D(c.at) < 7 * 864e5).slice(-5).forEach(c => add(c.diff < 0 ? 'bad' : 'warn', 'Cash count by ' + c.by + ' on ' + ethShort(D(c.at)) + ' was ' + birr(Math.abs(c.diff)) + (c.diff < 0 ? ' short.' : ' over.'), 'in'));
    if (!isFin()) {
      attention(t, isOwner()).filter(x => x.area === 'bills' || x.area === 'staff').forEach(x => add(x.lvl, x.text, x.area));
      const owed = round2(S.expenses.filter(e => !e.void && e.how === 'owed').reduce((s, e) => s + e.amount, 0)); if (owed > 0) add('warn', 'The manager is owed ' + birr(owed) + '.', isOwner() ? 'req' : '');
      if (S.petty && S.petty.float > 0 && window.COSTS_PLUS) { const b = COSTS_PLUS.pettyBal(); if (b < S.petty.float * 0.25) add(b <= 0 ? 'bad' : 'warn', 'Petty cash is low: ' + birr(b) + ' left.', 'petty'); }
      if (window.COSTS_PLUS) COSTS_PLUS.upkeepAlerts(t).filter(x => /budget|price went up/.test(x)).forEach(x => add('warn', x, 'upkeep'));
    }
    if (FIN && (isOwner() || isFin() || mayDo('fin_reports'))) { const k = ethKey(t), pk = prevKey(k); if (keyParts(pk).m !== 13) { const st = statement(mStart(pk), mEnd(pk)), pd = round2((FIN.vatPaid || []).filter(p => D(p.at) >= mStart(k) && (p.kind || 'vat') === 'vat').reduce((s, p) => s + p.amount, 0)), v = round2(st.vatDue - pd); if (v > 1) add('warn', 'VAT for ' + mName(pk) + ': ' + birr(v) + ' to pay.', 'vat'); } }
    return L.sort((a, b) => (a.lvl === 'bad' ? 0 : 1) - (b.lvl === 'bad' ? 0 : 1));
  }
  const badge = t => late(dues(t), t).length + stock().filter(x => x.lvl < 2).length + finWaiting().length + (S.rcpts || []).filter(p => !p.reviewed_by).length;
  function nowView(t) {
    if (!S.rcpts) loadReceipts();
    const du = dues(t), A = late(du, t), st = stock().filter(x => x.lvl < 2), W = moneyIn().filter(x => sameDay(x.at, t)), un = (S.rcpts || []).filter(p => !p.reviewed_by).length, L = finList(t), z = W[0];
    const tile = (v, cls, big, name, sub) => '<button class="mgtile ' + cls + '" data-mg="go" data-v="' + v + '"><b>' + big + '</b><span>' + name + '</span><small>' + sub + '</small></button>';
    return '<div class="mgtiles">' + tile('due', A.some(x => E.left(x.by, t) < 0) ? 'bad' : A.length ? 'warn' : '', du.length, 'To collect', birr(du.reduce((s, x) => s + x.amt, 0))) + tile('in', '', Math.round(W.reduce((s, x) => s + x.amt, 0)).toLocaleString('en-US'), 'Birr taken today', z ? 'Last entry at ' + fmtTime(z.at) : 'No entry yet') +
      tile('stock', st.some(x => !x.lvl) ? 'bad' : st.length ? 'warn' : '', st.length, 'Running out', st.length ? esc(st[0].name) : 'Nothing is running out') + tile('rcpt', un ? 'warn' : '', un, 'Receipts to check', (S.rcpts || []).length + ' <i style="font-style:normal">in all</i>') + '</div>' +
      '<div class="card"><h3>Finances that need attention</h3>' + (L.length ? L.map(x => x.go ? '<button class="attn ' + x.lvl + '" data-mg="fix" data-v="' + x.go + '"><span>' + esc(x.text) + '</span><b>Open</b></button>' : '<div class="attn ' + x.lvl + '"><span>' + esc(x.text) + '</span></div>').join('') : '<p>Nothing right now.</p>') + '</div>' +
      (du.length ? '<div class="card"><h3>Next payments to collect</h3>' + du.slice(0, 3).map(x => dueRow(x, t)).join('') + (du.length > 3 ? '<button class="btn ghost wide" data-mg="go" data-v="due" style="margin-top:8px">See all</button>' : '') + '</div>' : '');
  }

  /* ---------- When Telegram reports are sent ---------- */
  const RP = [['evening', 'Evening report', 'Money taken, guests in and out, rooms and what is still unpaid.'], ['morning', 'Morning report', 'Who checked out, who must still leave, and rooms to clean.'], ['manage', 'Money and stock report', 'Payments to collect with their dates, items running out, and receipts or changes that wait. Nothing is sent when nothing needs attention.']];
  function tgLoadTimes() { if (M.tmBusy) return; M.tmBusy = true; const set = r => { M.tm = r && r.ok ? r : { error: (r && r.error) || 'offline' }; M.tmBusy = false; if (S.view === 'manage' && M.v === 'tg') renderMain(); };
    if (window.PRACTICE) { set({ ok: true, on: true, phones: 1, times: { evening: { time: '22:30', on: true }, morning: { time: '10:30', on: true }, manage: { time: '09:00', on: true } } }); return; }
    rpc('tg_times', me()).then(set).catch(() => set(null)); }
  const eth = v => { const p = String(v).split(':').map(Number), H = p[0] || 0; return ethClock(at(now(), H, p[1] || 0)) + (H < 6 ? ' at night' : H < 12 ? ' in the morning' : H < 18 ? ' in the afternoon' : ' in the evening') + ', Ethiopian clock'; };
  function tgView() {
    if (!M.tm) { setTimeout(tgLoadTimes, 0); return '<p class="note plain top0">Checking…</p>'; }
    if (M.tm.error) return '<p class="note bad top0">' + (M.tm.error === 'offline' ? 'No connection. Try again later.' : 'The times could not be loaded.') + '</p><button class="btn ghost" data-mg="tmreload">Try again</button>';
    return (!M.tm.on ? '<p class="note warn top0">Telegram is off. Connect the bot below first.</p>' : !M.tm.phones ? '<p class="note bad top0">No phone is linked yet, so nobody gets the reports. Link the owner’s phone below.</p>' : '<p class="note ok top0">' + plural(M.tm.phones, 'phone gets', 'phones get') + ' the reports.</p>') +
      RP.map(r => { const x = M.tm.times[r[0]] || { time: '09:00', on: false }; return '<form class="card mgtm" data-k="' + r[0] + '" novalidate><h3>' + r[1] + '</h3><p class="sub">' + r[2] + '</p><div class="err" role="alert" hidden></div><label class="f">Time to send it<input type="time" name="tm" value="' + x.time + '"><small class="mgeth">' + eth(x.time) + '</small></label>' +
        '<label class="check"><input type="checkbox" name="on"' + (x.on ? ' checked' : '') + '>Send it every day</label><button class="btn wide" type="submit">Save the time</button><div class="row" style="margin-top:8px"><button class="btn ghost" type="button" data-mg="tgsee" data-k="' + r[0] + '">See it now</button><button class="btn ghost" type="button" data-mg="tgsend" data-k="' + r[0] + '"' + (M.tm.on && M.tm.phones ? '' : ' disabled') + '>Send it now</button></div><pre class="mgpre" hidden></pre></form>'; }).join('') + telegramCard();
  }

  /* ---------- The tab itself ---------- */
  function view() {
    const t = now(), A = late(dues(t), t).length, st = stock().filter(x => x.lvl < 2).length, un = (S.rcpts || []).filter(p => !p.reviewed_by).length;
    const T = [['now', 'Attention', 0], ['due', 'To collect', A], ['in', 'Cash and transfers', 0], ['rcpt', 'Receipts', un], ['stock', 'Running out', st], ['bar', 'Drinks and packages', 0]].concat(isAdm() ? [['check', 'Daily check', HDaily.badge()]] : []).concat(mayDo('telegram') ? [['tg', 'Telegram times', 0]] : []);
    if (!T.some(x => x[0] === M.v)) M.v = 'now';
    let h = (window.PRACTICE && isFin() ? practiceGuide() : '') + '<h2 class="pg">Manage</h2><div class="seg seg4 dseg" role="group" aria-label="Manage">' + T.map(x => '<label><input type="radio" name="mg_v" value="' + x[0] + '"' + (M.v === x[0] ? ' checked' : '') + '><span><i style="font-style:normal">' + x[1] + '</i>' + (x[2] ? ' <i class="cnt">' + x[2] + '</i>' : '') + '</span></label>').join('') + '</div>';
    if (!REC_DATA && M.v !== 'rcpt' && M.v !== 'stock' && M.v !== 'tg') h += '<p class="note plain top0">The reception records are loading. If this stays, check the internet.</p>';
    const box = (id, v) => '<input id="' + id + '" type="search" autocomplete="off" value="' + esc(v) + '" placeholder="' + esc(I18N.t(ph())) + '" aria-label="' + esc(I18N.t(ph())) + '"' + (M.mode === 'price' ? ' inputmode="decimal"' : '') + ' class="mgq">' + modes('mg_mode');
    if (M.v === 'due') h += box('mg_cq', M.cq) + '<div id="mg_list">' + dueList(t) + '</div>';
    else if (M.v === 'in') h += '<div class="lbls">' + FL.map(f => '<label><input type="radio" name="mg_how" value="' + f[0] + '"' + (M.how === f[0] ? ' checked' : '') + '><span>' + f[1] + '</span></label>').join('') + '</div>' + box('mg_q', M.q) + '<div id="mg_list">' + inList(t) + '</div>';
    else if (M.v === 'rcpt') h += rcView(); else if (M.v === 'stock') h += stView(); else if (M.v === 'bar') h += HMore.drinks(); else if (M.v === 'check') h += HDaily.view(); else if (M.v === 'tg') h += tgView(); else h += nowView(t);
    return h;
  }
  const relist = () => { const el = q('#mg_list'); if (el) el.innerHTML = M.v === 'due' ? dueList(now()) : inList(now()); };
  const show = v => { M.v = v; M.q = ''; M.cq = ''; M.mode = 'name'; S.view = 'manage'; render(); window.scrollTo(0, 0); loadIncome(true); };

  const _tabs = tabsFor;
  window.tabsFor = function () { const L = _tabs(); if (may()) L.splice(isFin() ? 0 : 1, 0, ['manage', 'Manage']); return L; };
  const _rt = renderTabs; let lastTab = '';
  window.renderTabs = function () {
    const o = q('#tabs .tabs-in'), x = o ? o.scrollLeft : 0; _rt(); const n = q('#tabs .tabs-in'); if (!n) return; n.scrollLeft = x;
    if (may()) { const b = q('#tabs [data-v="manage"]'), c = badge(now()); if (b && c) b.insertAdjacentHTML('beforeend', '<span class="badge" aria-label="' + c + ' to see">' + (c > 99 ? '99+' : c) + '</span>'); }
    if (S.view !== lastTab) { lastTab = S.view; const u = q('#tabs [aria-current="page"]'); if (u) n.scrollLeft = u.offsetLeft - (n.clientWidth - u.offsetWidth) / 2; }
  };
  const _rm = renderMain;
  window.renderMain = function () { if (S.user && S.view === 'manage' && may()) { q('#main').innerHTML = view(); return; } _rm(); };
  const _rs = renderSheet, TT = { 'mg-scan': ['Scan a receipt', 'Sent to the owner and the manager', scanSheet], 'mg-rc': ['Receipt photo', 'Look at it, give it a label, and mark it as checked.', rcSheet], 'mg-date': ['Payment date', '', dateSheet] };
  window.renderSheet = function () {
    const k = S.sheet && S.sheet.kind; if (!TT[k]) { _rs(); return; }
    const el = q('#sheet'); el.innerHTML = '<div class="sheet-in" role="dialog" aria-modal="true" aria-labelledby="sh-title"><div class="sheet-head"><div><h2 id="sh-title" tabindex="-1">' + TT[k][0] + '</h2><p class="sub">' + (k === 'mg-date' ? esc(S.sheet.name) : TT[k][1]) + '</p></div><button class="btn ghost" data-a="close">Close</button></div>' + TT[k][2]() + '</div>';
    el.hidden = false; el.scrollTop = 0; document.body.classList.add('sheet-open');
  };
  function dateSheet() {
    const t = now(), n = d => E.iso(addDays(dayStart(t), d));
    return '<form id="mgDate" novalidate><div class="err" role="alert" hidden></div><p>' + birr(S.sheet.amt) + ' <i style="font-style:normal">to collect</i></p><div class="lbls" style="margin-top:10px">' + [[0, 'Today'], [1, 'Tomorrow'], [3, 'In 3 days'], [7, 'In a week'], [30, 'In 30 days']].map(x => '<label><input type="radio" name="mgd_q" value="' + n(x[0]) + '"><span>' + x[1] + '</span></label>').join('') + '</div>' +
      '<label class="f">They will pay on<input id="mgd_d" type="date" value="' + esc(S.sheet.by || '') + '"></label><p class="sub" id="mgd_e" style="margin-bottom:12px">' + (S.sheet.by ? ethLong(E.day(S.sheet.by)) : '') + '</p><button class="btn wide" type="submit">Save the date</button></form>';
  }
  const _th = themeButton; window.themeButton = function (cls) { return '<button class="' + (cls || 'link') + '" type="button" data-lookopen="1"><span>Themes</span> · <span>' + HLook.name() + '</span></button>'; };

  /* made-up money, dates and receipts for practice */
  const _pr = buildCostsPractice;
  window.buildCostsPractice = function () {
    _pr(); const t = now(), n = d => E.iso(addDays(dayStart(t), d)), h = (H, m) => at(t, H, m), R = REC_DATA;
    R.debts = [{ uid: 'pd1', guest: 'Samuel Bekele Tadesse', phone: '0911000001', roomNo: 12, payBy: n(-2), amount: 1400, left: 1400, approvedBy: 'Manager', at: t, pays: [] }, { uid: 'pd2', guest: 'Hanna Girma Alemu', phone: '0911000002', roomNo: 20, payBy: n(0), amount: 2800, left: 2300, approvedBy: 'Owner', at: t, pays: [] }, { uid: 'pd3', guest: 'Yonas Tilahun Abera', phone: '0911000003', roomNo: 3, payBy: n(6), amount: 1000, left: 1000, approvedBy: 'Manager', at: t, pays: [] }];
    const A = R.bookings.filter(b => b.status === 'active'); A.forEach((b, i) => { b.exitAt = addDays(at(t, 10, 0), i + 1); b.charges.push({ label: 'Night', amount: 1400, at: t }); if (i) b.payments.push(Object.assign({ id: 'N-P' + i, amount: 1400, at: h(Math.max(0, t.getUTCHours() - i), 15), who: 'Receptionist A' }, [{}, { method: 'cash' }, { method: 'bank', bank: CBE, account: 'first', ref: 'FT26364PRAC', got: h(Math.max(0, t.getUTCHours() - i - 2), 5) }, { method: 'telebirr', tacct: 'first' }][i])); });
    S.rcpts = [{ id: 1, kind: 'expense', label: 'Repairs', amount: 1200, note: 'Plumber', by: 'Manager', at: Date.now() - 36e5 }, { id: 2, kind: 'screenshot', label: 'CBE transfer', amount: 1400, note: '', by: 'Receptionist A', at: Date.now() - 72e5, reviewed_by: 'Owner' }, { id: 3, kind: 'receipt', label: null, amount: null, note: 'Which purchase was this?', by: 'Receptionist B', at: Date.now() - 9e7 }];
    S.income = incomeAll(R);
  };

  /* ---------- Taps, typing and forms ---------- */
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-mg]'); if (!el || !may()) return; const a = el.dataset.mg, v = el.dataset.v;
    if (a === 'go') show(v);
    else if (a === 'fix') { if (v === 'due' || v === 'in' || v === 'rcpt') return show(v); if (v === 'appr' || v === 'vat') { S.view = 'fin'; S.fview = v; } else if (v === 'bills') { S.view = 'duties'; S.dview = 'bills'; } else if (v === 'petty') { S.view = 'upkeep'; S.upv = 'petty'; } else S.view = v; render(); window.scrollTo(0, 0); }
    else if (a === 'day') { const d = addDays(E.day(M.day) || dayStart(now()), Number(el.dataset.n)); M.day = d > now() ? '' : E.iso(d); relist(); }
    else if (a === 'store') { S.view = 'duties'; S.dview = 'store'; render(); window.scrollTo(0, 0); }
    else if (a === 'scan') openSheet({ kind: 'mg-scan' });
    else if (a === 'date') { const x = dues(now()).find(y => y.k === el.dataset.k && y.id === el.dataset.id); if (x) openSheet({ kind: 'mg-date', k: x.k, id: x.id, name: x.name, amt: x.amt, by: x.by }); }
    else if (a === 'rc') { const id = Number(el.dataset.id); openSheet({ kind: 'mg-rc', id: id }); if (window.PRACTICE) return;
      rpc('get_receipt_photo', Object.assign(me(), { p_id: id })).then(r => { const b = q('#rcImg'); if (!b || !S.sheet || S.sheet.id !== id) return; b.innerHTML = r.ok ? '<img alt="Receipt photo">' : '<p class="note bad">The photo could not be loaded.</p>'; if (r.ok) b.firstChild.src = r.data; }).catch(() => { const b = q('#rcImg'); if (b) b.innerHTML = '<p class="note bad">The photo could not be loaded.</p>'; }); }
    else if (a === 'rcok') { const id = Number(el.dataset.id), done = () => { const p = (S.rcpts || []).find(x => x.id === id); if (p) p.reviewed_by = S.user.name; closeSheet(); toast('Marked as checked.'); }; if (window.PRACTICE) return done(); el.disabled = true; rpc('mark_receipt_reviewed', Object.assign(me(), { p_id: id })).then(r => { if (r.ok) done(); else { el.disabled = false; toast('That did not save. Try again.'); } }).catch(() => { el.disabled = false; toast('No connection. Try again.'); }); }
    else if (a === 'buyshare') { const x = buyText(); try { if (navigator.share) await navigator.share({ text: x }); else { await navigator.clipboard.writeText(x); toast('Copied.'); } } catch (z) { if (!z || z.name !== 'AbortError') toast('It could not be shared from this phone.'); } }
    else if (a === 'buytg') { if (window.PRACTICE) return toast('Practice: it was not really sent.'); el.disabled = true; try { const r = await rpc('tg_report', Object.assign(me(), { p_text: buyText() })); toast(r.ok && r.sent ? 'Sent to Telegram.' : r.note === 'already_sent' ? 'It was already sent a few minutes ago.' : r.note === 'telegram_off' ? 'Telegram is off.' : 'That did not work. Try again.'); } catch (z) { toast('No connection. Try again.'); } el.disabled = false; }
    else if (a === 'tmreload') { M.tm = null; renderMain(); }
    else if (a === 'tgsee' || a === 'tgsend') { const box = el.closest('form').querySelector('.mgpre'); if (window.PRACTICE) return toast('Practice: reports are not made from examples.'); el.disabled = true;
      try { const r = await rpc('tg_report_now', Object.assign(me(), { p_kind: el.dataset.k, p_send: a === 'tgsend' })); if (r.ok) { box.textContent = r.text || ''; box.hidden = !r.text; if (a === 'tgsend') toast(r.sent ? 'Sent to Telegram.' : 'Nothing was sent: nothing needs attention.'); } else toast('That did not work. Try again.'); } catch (z) { toast('No connection. Try again.'); } el.disabled = false; }
  });
  document.addEventListener('change', e => {
    const x = e.target, n = x.name; if (!may()) return;
    if (n === 'mg_v') { M.tm = null; if (x.value === 'check') HDaily.load(); show(x.value); } else if (n === 'mg_how') { M.how = x.value; relist(); } else if (n === 'mg_lab') { M.lab = x.value; renderMain(); }
    else if (n === 'mg_mode') { M.mode = x.value; const i = q('#mg_cq') || q('#mg_q'); if (i) { i.placeholder = I18N.t(ph()); i.setAttribute('aria-label', i.placeholder); i.inputMode = M.mode === 'price' ? 'decimal' : 'search'; i.focus(); } relist(); }
    else if (n === 'mgd_q') { q('#mgd_d').value = x.value; q('#mgd_e').textContent = ethLong(E.day(x.value)); }
  });
  document.addEventListener('input', e => { const x = e.target; if (x.id === 'mg_cq') { M.cq = x.value; relist(); } else if (x.id === 'mg_q') { M.q = x.value; relist(); } else if (x.id === 'mgd_d') q('#mgd_e').textContent = E.day(x.value) ? ethLong(E.day(x.value)) : ''; else if (x.name === 'tm' && x.closest('.mgtm') && x.value) x.parentNode.closest('.f').querySelector('.mgeth').textContent = eth(x.value); });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!may()) return;
    if (f.id === 'mgDate') {
      const v = q('#mgd_d').value, s = S.sheet, b = f.querySelector('[type=submit]'); if (!E.day(v)) { showErrors(['Choose the day they will pay.'], f); return; }
      b.disabled = true; const who = S.user.name;
      const r = await editReception(d => { const x = s.k === 'debt' ? (d.debts || []).find(y => y.uid === s.id) : s.k === 'co' ? (d.companies || []).find(y => y.uid === s.id) : (d.bookings || []).find(y => (y.uid || y.id) === s.id); if (!x) return { error: 'gone' }; if (s.k === 'stay') x.collectBy = v; else x.payBy = v; d.log = d.log || []; d.log.push({ at: now(), who: who, text: 'Payment date for ' + s.name + ' (' + birr(s.amt) + ') set to ' + v }); });
      if (r.ok) { closeSheet(); toast('Date saved.'); } else { b.disabled = false; showErrors([editFailText(r.error)], f); }
    } else if (f.id === 'mgScan') {
      const file = (q('#mgs_file').files || [])[0] || (q('#mgs_file2').files || [])[0], amt = amountOf(q('#mgs_amt').value), lab = E.labelRead('mgs_lab'), es = [], b = q('#mgsBtn'), note = q('#mgs_note').value.trim();
      if (!file) es.push('Take or choose a photo first.'); if (!lab) es.push('Choose a label, or write a new one.'); if (q('#mgs_amt').value.trim() && !(amt > 0)) es.push('Check the amount.'); if (es.length) { showErrors(es, f); return; }
      b.disabled = true; b.textContent = 'Sending…'; const kind = /transfer|telebirr/i.test(lab) ? 'screenshot' : lab === 'Room payment' ? 'receipt' : 'expense';
      try { const r = window.PRACTICE ? { ok: true } : await rpc('add_receipt_photo', Object.assign(me(), { p_data: await shrinkPhoto(file, kind), p_kind: kind, p_note: note, p_room: null, p_booking: '', p_amount: amt > 0 ? amt : null, p_label: lab }));
        if (!r.ok) throw new Error(r.error); if (!window.PRACTICE) { S.rcpts = null; loadReceipts(); } closeSheet(); toast(window.PRACTICE ? 'Practice: the photo was not really sent.' : 'Receipt saved.'); } catch (z) { b.disabled = false; b.textContent = 'Send the receipt'; showErrors(['The photo could not be sent. Check the internet and try again.'], f); }
    } else if (f.id === 'mgLab') {
      const lab = E.labelRead('mgl_lab'), p = (S.rcpts || []).find(x => x.id === S.sheet.id); if (!lab || !p) { toast('Choose a label, or write a new one.'); return; }
      try { const r = window.PRACTICE ? { ok: true } : await rpc('set_receipt_label', Object.assign(me(), { p_id: p.id, p_label: lab })); if (r.ok) { p.label = lab; closeSheet(); toast('Label saved.'); } else toast('That did not save. Try again.'); } catch (z) { toast('No connection. Try again.'); }
    } else if (f.classList.contains('mgtm')) {
      const k = f.dataset.k, v = f.elements.tm.value, on = f.elements.on.checked, b = f.querySelector('[type=submit]'); if (!/^\d\d:\d\d$/.test(v)) { showErrors(['Choose a time.'], f); return; }
      b.disabled = true; try { const r = window.PRACTICE ? { ok: true, time: v, on: on } : await rpc('tg_time_set', Object.assign(me(), { p_kind: k, p_time: v, p_on: on })); if (r.ok) { M.tm.times[k] = { time: r.time, on: r.on }; toast(on ? 'Saved. It is sent every day at ' + r.time + '.' : 'Saved. This report is off.'); } else toast('That did not save. Try again.'); } catch (z) { toast('No connection. Try again.'); } b.disabled = false;
    }
  });

  const css = document.createElement('style');
  css.textContent = '.tabs-in{overflow-x:auto;scrollbar-width:none}.tabs-in::-webkit-scrollbar{display:none}.tabs button{flex:1 0 auto;min-width:64px;padding:0 9px}' +
    '.mgtiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}.mgtile{text-align:left;background:var(--surface);border:1.5px solid var(--line);border-radius:12px;padding:12px;color:var(--ink);display:flex;flex-direction:column;gap:2px;min-height:96px;cursor:pointer;font:inherit}.mgtile b{font:700 28px/1 "Barlow Semi Condensed","Barlow",sans-serif}.mgtile span{font-weight:600}.mgtile small{color:var(--ink2);font-size:14px}.mgtile.bad{background:var(--bad-bg);border-color:var(--bad)}.mgtile.bad b{color:var(--bad)}.mgtile.warn{background:var(--warn-bg);border-color:var(--warn)}.mgtile.warn b{color:var(--warn)}.mgtile.bad small,.mgtile.warn small{color:var(--ink)}' +
    '.mgq{width:100%;box-sizing:border-box;min-height:48px;border:1.5px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font:inherit;padding:8px 12px}.mgday{display:flex;align-items:center;gap:10px;margin-bottom:12px}.mgday b{flex:1;text-align:center}.mgday small{display:block;font-weight:400;color:var(--ink2)}.mgday .btn{min-width:52px;font-size:22px}' +
    '.mgin{display:flex;gap:12px;padding:11px 0;border-bottom:1px solid var(--line);align-items:flex-start}.mgin:last-child{border-bottom:0}.mgt{flex:none;width:78px}.mgt b{display:block;font-size:17px}.mgin small{display:block;color:var(--ink2);font-size:14px}.mgin small.warnt{color:var(--warn)}.mgw{flex:1;min-width:0}.mga{white-space:nowrap}.mga.out{color:var(--bad)}' +
    '.mglab{font-style:normal;display:inline-block;background:var(--paper);border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:14px;font-weight:600}.mgst{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:10px 0;border-bottom:1px solid var(--line)}.mgst:last-child{border-bottom:0}.mgst small{display:block;color:var(--ink2);font-size:14px}.mgst .r{text-align:right}.mgst i{font-style:normal}.mgst .r .l0,.mgst .r .l1{color:var(--bad)}.mgst .r .l1{color:var(--warn)}.mgbar{grid-column:1/-1;height:7px;border-radius:9px;background:var(--paper);border:1px solid var(--line);overflow:hidden;margin-top:4px}.mgbar u{display:block;height:100%;background:var(--ok)}.mgbar .l0{background:var(--bad)}.mgbar .l1{background:var(--warn)}' +
    '.mgpre{white-space:pre-wrap;font:inherit;font-size:15px;background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:10px;margin:10px 0 0}div.attn{cursor:default}';
  document.head.appendChild(css);
  window.HManage = { dues: dues, stock: stock, moneyIn: moneyIn, finList: finList, show: show };
})();
