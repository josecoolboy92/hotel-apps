/* Reception 1.6: receipts, booking calendar, housekeeping, repairs, laundry and minibar, the restaurant,
   company accounts, discounts and the cash count at the end of a shift.
   Loaded after the main script; it adds to the screens through the main script's own functions. */
(function () {
  'use strict';
  const q = (s, r) => (r || document).querySelector(s);
  const NEWKEYS = ['rcpt', 'receipts', 'extras', 'resto', 'lost', 'repairs', 'companies', 'discounts', 'cashCounts', 'restoOpen'];
  NEWKEYS.forEach(k => { if (KEEP.indexOf(k) < 0) KEEP.push(k); }); /* also listed in the main script, so saved data loads */
  function ensure() {
    if (!S.rcpt || typeof S.rcpt !== 'object') S.rcpt = { draft: null, ok: null };
    ['receipts', 'extras', 'resto', 'lost', 'repairs', 'companies', 'discounts', 'cashCounts'].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
    if (S.seq && S.seq.R === undefined) S.seq.R = 0;
  }
  ensure();
  const tg = text => { if (!window.PRACTICE && NET.user) rpc('tg_report', { p_user: NET.user, p_pin: NET.pin, p_text: text }).catch(() => {}); };
  const num = v => Number(String(v || '').replace(/[, ]/g, ''));
  const D = x => x instanceof Date ? x : new Date(x && x.$d !== undefined ? x.$d : x);
  const whenTxt = x => fmtDay(D(x)) + ', ' + fmtTime(D(x));
  const HOW = { cash: 'Cash', bank: 'Bank transfer', telebirr: 'Telebirr' };
  function howSeg(name, sel) {
    return '<div class="seg seg3" role="group" aria-label="How it was paid">' + ['cash', 'bank', 'telebirr'].map(k => '<label><input type="radio" name="' + name + '" value="' + k + '"' + ((sel || 'cash') === k ? ' checked' : '') + '><span>' + HOW[k] + '</span></label>').join('') + '</div>';
  }
  const pick = name => { const x = q('input[name="' + name + '"]:checked'); return x ? x.value : ''; };
  const sheetHead = (title, sub) => '<div class="sheet-in" role="dialog" aria-modal="true" aria-labelledby="sh-title"><div class="sheet-head"><div><h2 id="sh-title" tabindex="-1">' + title + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div><button class="btn ghost" data-a="close">Close</button></div>';
  function openX(kind, extra) { S.sheet = Object.assign({ kind: kind }, extra || {}); renderSheet(); }
  function backToRoom(no) { if (no) { S.sheet = { no: no, mode: '' }; renderSheet(); } else closeSheet(); render(); }
  function bookingByUid(uid) { return S.bookings.find(b => b.uid === uid); }

  /* ================= Receipt details: set by the owner or the manager, used by reception after approval ================= */
  const RFIELDS = [
    ['legal', 'Registered business name', 'As on the trade licence.'], ['trade', 'Hotel name on the receipt', ''], ['tin', 'TIN (10 digits)', ''],
    ['vatno', 'VAT registration number', 'Leave empty if the hotel is not VAT registered.'], ['region', 'Region', ''], ['city', 'City', ''],
    ['subcity', 'Sub-city', ''], ['woreda', 'Woreda', ''], ['kebele', 'Kebele', ''], ['house', 'House number', ''], ['phone', 'Phone', ''],
    ['email', 'Email', 'Optional.'], ['prefix', 'Receipt number starts with', 'For example HR. Numbers count up by themselves.'], ['foot', 'Note at the bottom', 'For example: Thank you for staying with us.']];
  function rcptReady() { return !!(S.rcpt && S.rcpt.ok && S.rcpt.ok.f && S.rcpt.ok.f.tin); }
  function rcptAdminCard() {
    const r = S.rcpt, d = r.draft || r.ok || {}, waiting = r.draft && (!r.ok || JSON.stringify(r.draft.f) !== JSON.stringify(r.ok.f));
    let h = '<div class="card"><h3>Receipt details</h3><p class="sub">The layout of the electronic receipts the finance manager keeps for each payment. Approve it once; it is used for every payment after that. Reception works the same with or without it.</p>';
    h += rcptReady() ? '<p class="note ok">In use since ' + whenTxt(r.ok.at) + ', approved by ' + esc(r.ok.by) + '.</p>' : '<p class="note warn">Not approved yet, so no electronic receipts are made.</p>';
    if (waiting) h += '<p class="note warn">Changes by ' + esc(r.draft.by) + ' are waiting for approval.</p><div class="row"><button class="btn" data-a="x-rcptok">Approve these details</button><button class="btn ghost" data-a="x-rcptdrop">Throw the changes away</button></div>';
    const f = (d.f || {});
    h += '<form id="xRcptForm" novalidate><div class="err" role="alert" hidden></div>' + RFIELDS.map(x => '<label class="f">' + x[1] + '<input id="xr_' + x[0] + '" value="' + esc(f[x[0]] || '') + '" autocomplete="off"' + (x[0] === 'tin' ? ' inputmode="numeric" maxlength="10"' : '') + (x[0] === 'phone' ? ' inputmode="tel"' : '') + '>' + (x[2] ? '<small>' + x[2] + '</small>' : '') + '</label>').join('') +
      '<button class="btn wide" type="submit">Save for approval</button></form><p class="hint" style="margin-top:8px">For the hotel’s own records only. Guests still get the cash register or paper receipt as now.</p></div>';
    return h;
  }
  function makeReceipt(b) {
    const f = S.rcpt.ok.f, t = now(), ex = S.extras.filter(x => x.bookingUid === b.uid && x.paid);
    const bars = window.HBar && S.bar ? HBar.live(S.bar).filter(s => s.b === b.uid && s.paid && s.receipt && !s.rno) : [], barTake = round2(bars.reduce((s, x) => s + HBar.take(x), 0)), barVat = round2(bars.reduce((s, x) => s + (x.paid.vat || 0), 0)), barAdd = round2(bars.reduce((s, x) => s + HBar.take(x) - x.amount, 0));
    const lines = b.charges.map(c => [c.label, c.amount]).concat(ex.map(x => [x.kind + ': ' + x.item, x.amount]));
    bars.forEach(s => HBar.receiptLines(s).forEach(l => lines.push(l)));
    const paidRoom = paidOn(b), addVat = round2((b.payments || []).reduce((s, p) => s + (p.vatAdd || 0), 0)), totalPaid = round2(paidRoom + barTake + ex.reduce((s, x) => s + x.amount, 0));
    const vat = f.vatno ? round2((addVat ? addVat : paidRoom - paidRoom / 1.15) + barVat) : 0;
    if (addVat || barAdd) lines.push(['VAT (15%)', round2(addVat + barAdd)]);
    const rec = { uid: uidNew(), no: (f.prefix || 'R') + '-' + pad4(++S.seq.R), at: t, bookingUid: b.uid, roomNo: b.roomNo, guest: guestName(b), company: b.company || '', buyerTin: b.tin || '', lines: lines, paid: totalPaid, vat: vat, by: S.user.name };
    bars.forEach(s => { s.rno = rec.no; }); S.receipts.push(rec); if (S.receipts.length > 400) S.receipts.splice(0, S.receipts.length - 400);
    logIt(S.user.name, 'Made receipt ' + rec.no + ' for room ' + rl(b.roomNo)); save();
    return rec;
  }
  function receiptHtml(rec) {
    const f = S.rcpt.ok.f, addr = [f.region, f.city, f.subcity && 'Sub-city ' + f.subcity, f.woreda && 'Woreda ' + f.woreda, f.kebele && 'Kebele ' + f.kebele, f.house && 'House no. ' + f.house].filter(Boolean).join(', ');
    const d = D(rec.at);
    return '<!doctype html><html><head><meta charset="utf-8"><title>Receipt ' + esc(rec.no) + '</title><style>body{font:14px/1.45 Arial,sans-serif;max-width:420px;margin:20px auto;color:#111}h1{font-size:20px;margin:0}table{width:100%;border-collapse:collapse;margin:10px 0}td{padding:4px 0;border-bottom:1px solid #ddd}td:last-child{text-align:right}.t td{font-weight:700;border-top:2px solid #111}.s{color:#555;font-size:12px}</style></head><body>' +
      '<h1>' + esc(f.trade || f.legal) + '</h1><div class="s">' + esc(f.legal) + '<br>TIN ' + esc(f.tin) + (f.vatno ? ' · VAT reg. ' + esc(f.vatno) : '') + '<br>' + esc(addr) + '<br>' + esc(f.phone) + (f.email ? ' · ' + esc(f.email) : '') + '</div>' +
      '<p><b>Receipt ' + esc(rec.no) + '</b><br>' + fmtDate(d) + ', ' + fmtTime(d) + ' (' + esc(toEth(d).text) + ')</p>' +
      '<p>Guest: ' + esc(rec.guest) + ', room ' + esc(String(rl(rec.roomNo))) + (rec.company ? '<br>Company: ' + esc(rec.company) : '') + (rec.buyerTin ? '<br>Buyer TIN: ' + esc(rec.buyerTin) : '') + '</p>' +
      '<table>' + rec.lines.map(l => '<tr><td>' + esc(l[0]) + '</td><td>' + money2(l[1]) + '</td></tr>').join('') + '<tr class="t"><td>Total</td><td>' + money2(rec.lines.reduce((a, l) => a + l[1], 0)) + ' birr</td></tr><tr><td>Paid</td><td>' + money2(rec.paid) + ' birr</td></tr></table>' +
      (rec.vat ? '<p class="s">Includes VAT (15%) of ' + money2(rec.vat) + ' birr.</p>' : '') +
      '<p class="s">Served by ' + esc(rec.by) + '.' + (f.foot ? '<br>' + esc(f.foot) : '') + '</p></body></html>';
  }
  function shareReceipt(rec) {
    const html = receiptHtml(rec), name = 'receipt-' + rec.no + '.html';
    if (window.HotelBackup) HotelBackup.share({ name: name, text: html }, 'Receipt ' + rec.no, 'text/html').catch(() => toast('Could not share the receipt.'));
  }

  /* ================= Laundry and minibar: on the guest's bill, but kept apart from the hotel's money ================= */
  const EX_KIND = ['Laundry', 'Minibar'];
  function exFor(b) { return S.extras.filter(x => x.bookingUid === b.uid); }
  function exOwed(b) { return round2(exFor(b).filter(x => !x.paid).reduce((s, x) => s + x.amount, 0)); }
  function extrasCard(b) {
    const L = exFor(b), owed = exOwed(b);
    let h = '<div class="card"><h3>Laundry and minibar</h3><p class="sub">Paid apart from the room. Not counted in the hotel’s room money.</p>';
    h += L.length ? '<table class="bill">' + L.map(x => '<tr><td>' + esc(x.kind) + ': ' + esc(x.item) + '<br><small class="sub">' + whenTxt(x.at) + (x.paid ? ', paid by ' + HOW[x.paid.how].toLowerCase() : ', not paid') + '</small></td><td>' + birr(x.amount) + '</td></tr>').join('') + '</table>' : '<p class="sub">Nothing yet.</p>';
    if (owed > 0) h += '<p class="note warn">Still to pay: ' + birr(owed) + '. Take it before check-out.</p>';
    if (canAct()) h += '<div class="row" style="margin-top:10px"><button class="btn ghost" data-a="x-exadd" data-b="' + b.uid + '">Add laundry or minibar</button>' + (owed > 0 ? '<button class="btn" data-a="x-expay" data-b="' + b.uid + '">Take ' + birr(owed) + '</button>' : '') + '</div>';
    return h + '</div>';
  }
  function exAddSheet() {
    const b = bookingByUid(S.sheet.b);
    return sheetHead('Laundry or minibar', b ? 'Room ' + rl(b.roomNo) + ', ' + esc(guestName(b)) : '') + '<form id="xExForm" class="card" novalidate><div class="err" role="alert" hidden></div>' +
      '<div class="seg" role="group" aria-label="What kind">' + EX_KIND.map((k, i) => '<label><input type="radio" name="xe_kind" value="' + k + '"' + (i ? '' : ' checked') + '><span>' + k + '</span></label>').join('') + '</div>' +
      '<label class="f">What was it?<input id="xe_item" autocomplete="off" placeholder="For example: 2 shirts, or 1 soft drink"></label><label class="f">Amount in birr<input id="xe_amt" inputmode="numeric" autocomplete="off"></label>' +
      '<label class="check"><input type="checkbox" id="xe_now">The guest pays now</label><div id="xe_howbox" hidden>' + howSeg('xe_how') + '</div>' +
      '<button class="btn wide" type="submit">Add it to the bill</button></form></div>';
  }
  function exPaySheet() {
    const b = bookingByUid(S.sheet.b);
    return sheetHead('Take laundry and minibar money', b ? 'Room ' + rl(b.roomNo) + ': ' + birr(exOwed(b)) : '') + '<form id="xExPayForm" class="card" novalidate>' + howSeg('xp_how') + '<button class="btn wide" type="submit">Record ' + (b ? birr(exOwed(b)) : '') + '</button></form></div>';
  }

  /* ================= Discounts: the owner approves every one ================= */
  function discCard(b) {
    const L = S.discounts.filter(x => x.bookingUid === b.uid);
    let h = '<div class="card"><h3>Discount</h3>';
    h += L.length ? L.map(x => '<p class="note ' + (x.status === 'approved' ? 'ok' : x.status === 'refused' ? 'bad' : 'warn') + '">' + birr(x.amount) + ' (' + esc(x.reason) + '): ' + (x.status === 'approved' ? 'approved by ' + esc(x.decidedBy) : x.status === 'refused' ? 'refused by ' + esc(x.decidedBy) : 'waiting for the owner') + '</p>').join('') : '<p class="sub">Any discount needs the owner’s approval before it counts.</p>';
    if (canAct()) h += '<div class="row" style="margin-top:10px"><button class="btn ghost" data-a="x-disc" data-b="' + b.uid + '">' + ((window.mayDo ? mayDo('discounts') : isOwner()) ? 'Give a discount' : 'Ask the owner for a discount') + '</button></div>';
    return h + '</div>';
  }
  function discSheet() {
    const b = bookingByUid(S.sheet.b);
    return sheetHead((window.mayDo ? mayDo('discounts') : isOwner()) ? 'Give a discount' : 'Ask for a discount', b ? 'Room ' + rl(b.roomNo) + ', ' + esc(guestName(b)) : '') + '<form id="xDiscForm" class="card" novalidate><div class="err" role="alert" hidden></div>' +
      '<label class="f">Discount in birr<input id="xd_amt" inputmode="numeric" autocomplete="off"></label><label class="f">Why?<input id="xd_why" autocomplete="off" placeholder="For example: regular guest, long stay, complaint"></label>' +
      ((window.mayDo ? mayDo('discounts') : isOwner()) ? '' : '<p class="hint">The owner gets a message and decides. The bill changes only after approval.</p>') + '<button class="btn wide" type="submit">' + ((window.mayDo ? mayDo('discounts') : isOwner()) ? 'Give the discount' : 'Send to the owner') + '</button></form></div>';
  }
  function applyDiscount(x, who) {
    const b = bookingByUid(x.bookingUid);
    x.status = 'approved'; x.decidedBy = who; x.decidedAt = now();
    if (b) b.charges.push({ label: 'Discount (' + x.reason + ')', amount: -x.amount, at: now(), discount: true });
    logIt(who, 'Approved a discount of ' + birr(x.amount) + ' for room ' + rl(x.roomNo) + ': ' + x.reason);
  }

  /* ================= Company accounts: the manager or the owner approves each company ================= */
  function approvedCos() { return S.companies.filter(c => c.status === 'approved'); }
  function coCard(b) {
    const co = b.coUid ? S.companies.find(c => c.uid === b.coUid) : null, L = approvedCos();
    let h = '<div class="card"><h3>Company account</h3>';
    h += co ? '<p>This stay is for <b>' + esc(co.name) + '</b> (TIN ' + esc(co.tin) + ').</p>' : '<p class="sub">For guests sent by a company. Only approved companies can be chosen.</p>';
    if (canAct()) h += '<form id="xCoPick" class="row" style="margin-top:10px" novalidate><select id="xc_pick" aria-label="Company"><option value="">No company</option>' + L.map(c => '<option value="' + c.uid + '"' + (co && co.uid === c.uid ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select><button class="btn ghost" type="submit">Save</button></form>' +
      '<button class="btn ghost wide" data-a="x-coask">' + (adminCanChange() ? 'Add a company' : 'Ask to add a company') + '</button>';
    return h + '</div>';
  }
  function coSheet() {
    return sheetHead(adminCanChange() ? 'Add a company' : 'Ask to add a company', adminCanChange() ? '' : 'The manager or the owner approves it.') + '<form id="xCoForm" class="card" novalidate><div class="err" role="alert" hidden></div>' +
      '<label class="f">Company name<input id="xc_name" autocomplete="off"></label><label class="f">TIN (10 digits)<input id="xc_tin" inputmode="numeric" maxlength="10" autocomplete="off"></label>' +
      '<label class="f">Contact person<input id="xc_who" autocomplete="off"></label><label class="f">Phone<input id="xc_phone" inputmode="tel" autocomplete="off"></label>' +
      '<label class="f">Agreed terms<input id="xc_terms" autocomplete="off" placeholder="For example: pays at the end of each month"></label><button class="btn wide" type="submit">' + (adminCanChange() ? 'Add and approve' : 'Send for approval') + '</button></form></div>';
  }
  function coStays(c) { return S.bookings.filter(b => b.coUid === c.uid && b.status !== 'cancelled'); }

  /* ================= Admin tab: receipts, companies and discounts ================= */
  if (!ADMIN_TABS.some(x => x[0] === 'money')) ADMIN_TABS.splice(2, 0, ['money', 'Receipts & approvals', 'The electronic receipt layout, companies and discounts waiting for approval.']);
  function moneyTab() {
    const wd = S.discounts.filter(x => x.status === 'waiting'), wc = S.companies.filter(c => c.status === 'waiting');
    let h = '<div class="card"><h3>Discounts waiting</h3>' + (wd.length ? wd.map(x => '<div class="logline">Room ' + rl(x.roomNo) + ': ' + birr(x.amount) + ' — ' + esc(x.reason) + '<small>Asked by ' + esc(x.askedBy) + ', ' + whenTxt(x.at) + '</small>' +
      ((window.mayDo ? mayDo('discounts') : isOwner()) ? '<div class="row" style="margin-top:6px"><button class="btn" data-a="x-dok" data-u="' + x.uid + '">Approve</button><button class="btn ghost" data-a="x-dno" data-u="' + x.uid + '">Refuse</button></div>' : '<small>Only the owner can approve.</small>') + '</div>').join('') : '<p class="sub">None.</p>') + '</div>';
    h += '<div class="card"><h3>Companies</h3>' + (wc.length ? '<p class="note warn">' + wc.length + ' waiting for approval.</p>' : '') +
      (S.companies.length ? S.companies.map(c => { const st = coStays(c), sum = st.reduce((s, b) => s + total(b), 0), owe = st.reduce((s, b) => s + Math.max(0, due(b)), 0);
        return '<div class="logline"><b>' + esc(c.name) + '</b> · TIN ' + esc(c.tin) + '<small>' + esc(c.who || '') + ' ' + esc(c.phone || '') + (c.terms ? ' · ' + esc(c.terms) : '') + '</small><small>' + (c.status === 'approved' ? 'Approved by ' + esc(c.approvedBy) + '. ' + st.length + ' stays, ' + birr(sum) + (owe ? ', unpaid ' + birr(owe) : '') : c.status === 'waiting' ? 'Asked by ' + esc(c.askedBy) + ', waiting' : 'Refused') + '</small>' +
          (c.status === 'waiting' && adminCanChange() ? '<div class="row" style="margin-top:6px"><button class="btn" data-a="x-cok" data-u="' + c.uid + '">Approve</button><button class="btn ghost" data-a="x-cno" data-u="' + c.uid + '">Refuse</button></div>' : '') + '</div>'; }).join('') : '<p class="sub">No companies yet.</p>') +
      '<button class="btn ghost wide" data-a="x-coask" style="margin-top:10px">Add a company</button></div>';
    return rcptAdminCard() + h;
  }

  /* ================= Booking calendar: rooms down the side, days across ================= */
  function calView() {
    const t = now(), d0 = at(t, 0, 0), days = 14, cell = 30;
    let h = '<div class="cal" role="region" aria-label="Booking calendar" tabindex="0"><table><tr><th class="rc">Room</th>';
    for (let i = 0; i < days; i++) { const d = addDays(d0, i); h += '<th' + (i === 0 ? ' class="today"' : '') + '>' + WD[d.getUTCDay()].slice(0, 2) + '<br>' + d.getUTCDate() + '</th>'; }
    h += '</tr>';
    const ah = (S.resv || []).filter(x => x.status === 'booked');
    if (ah.length) { h += '<tr><th class="rc">Booked ahead</th>'; for (let i = 0; i < days; i++) { const d = isoDay(addDays(d0, i)), n = ah.filter(x => x.from <= d && x.to > d).length; h += '<td class="' + (n ? 'w' : 'f') + '">' + (n || '') + '</td>'; } h += '</tr>'; }
    S.rooms.forEach(r => {
      h += '<tr><th class="rc"><button data-a="room" data-no="' + r.no + '">' + rl(r.no) + '</button></th>';
      for (let i = 0; i < days; i++) {
        const a = addDays(d0, i), z = addDays(d0, i + 1);
        const b = S.bookings.find(x => x.roomNo === r.no && x.status === 'active' && D(x.inAt) < z && D(x.exitAt || x.outAt || addDays(D(x.inAt), 1)) > a);
        const cls = r.status === 'out' && i === 0 ? 'o' : b ? (b.tentative ? 'w' : 'b') : 'f';
        h += '<td class="' + cls + '"' + (b ? ' title="' + esc(guestName(b)) + '"' : '') + '>' + (b && (D(b.inAt) >= a || i === 0) ? esc(b.guest.first.slice(0, 6)) : '') + '</td>';
      }
      h += '</tr>';
    });
    return h + '</table></div><p class="key"><span class="ck b"></span> Staying <span class="ck w"></span> Booked, not arrived <span class="ck f"></span> Free <span class="ck o"></span> Out of order. Tap a room number to open it.</p>';
  }

  /* ================= Services: housekeeping, repairs and the restaurant ================= */
  const SVC_TABS = [['svc', 'Guest services'], ['asks', 'Lobby requests'], ['house', 'Housekeeping'], ['fix', 'Repairs'], ['food', 'Restaurant'], ['bar', 'Drinks and packages'], ['safe', 'Safety'], ['keys', 'Keys'], ['linen', 'Sheets and laundry']];
  const ASK = { list: null, at: 0 };
  async function loadAsks() { if (window.PRACTICE) { ASK.list = []; return; } try { const r = await rpc('list_requests', { p_user: NET.user, p_pin: NET.pin }); if (r.ok) { ASK.list = r.requests || []; ASK.at = Date.now(); if (S.view === 'svc' && S.xsvc === 'asks') render(); } } catch (e) { /* tried again */ } }
  function asksView() {
    if (!ASK.list || Date.now() - ASK.at > 60000) loadAsks();
    const K = { room: 'Room', occasion: 'Celebration', food: 'Food', ride: 'Ride', service: 'Service outside the hotel' }, L = (ASK.list || []).filter(r => r.status === 'new' && r.kind !== 'booking');
    let h = '<h2 class="pg">Lobby requests</h2><p class="pgsub">Sent by guests from the lobby page. Call them back.</p>';
    if (!ASK.list) return h + '<p class="note plain top0">Loading…</p>';
    h += L.length ? L.map(r => { const i = r.info || {}; return '<div class="card"><h3>' + (K[r.kind] || r.kind) + ': ' + esc(r.name) + '</h3><p class="sub">' + esc([i.service, i.occasion, i.type, i.from && 'from ' + i.from, i.to && 'to ' + i.to, i.people && i.people + ' people', i.room && 'room ' + i.room, i.where, i.when].filter(Boolean).join(' · ')) + '</p>' + (i.note ? '<p>“' + esc(i.note) + '”</p>' : '') +
      '<div class="row" style="margin-top:10px"><a class="btn" href="tel:' + esc(r.phone) + '">Call ' + esc(r.phone) + '</a><button class="btn ghost" data-a="x-askdone" data-u="' + r.id + '">Done</button></div></div>'; }).join('') : '<p class="note plain top0">No new requests.</p>';
    return h;
  }
  function svcSeg() { return '<div class="seg seg4 xseg" role="group" aria-label="Services">' + SVC_TABS.map(x => '<label><input type="radio" name="x_svc" value="' + x[0] + '"' + ((S.xsvc || 'svc') === x[0] ? ' checked' : '') + '><span>' + x[1] + '</span></label>').join('') + '</div>'; }
  function houseView() {
    const t = now(), cl = S.rooms.filter(r => r.cleanSince), lost = S.lost.slice().reverse();
    let h = '<h2 class="pg">Housekeeping</h2><p class="pgsub">Rooms being cleaned, and things guests left behind.</p>';
    h += cl.length ? '<ul class="list">' + cl.map(r => '<li><button class="row-btn" data-a="room" data-no="' + r.no + '"><b>Room ' + rl(r.no) + '</b> cleaning for ' + minsSince(r.cleanSince, t) + ' min</button></li>').join('') + '</ul>' : '<p class="note plain top0">No room is being cleaned right now.</p>';
    h += '<div class="card"><h3>Lost and found</h3>' + (canAct() ? '<form id="xLostForm" novalidate><div class="err" role="alert" hidden></div><label class="f">What was found?<input id="xl_item" autocomplete="off"></label><label class="f">Room or place<input id="xl_where" autocomplete="off"></label><label class="f">Found by<input id="xl_by" autocomplete="off"></label><button class="btn wide" type="submit">Add to the list</button></form>' : '') +
      (lost.length ? lost.slice(0, 30).map(x => '<div class="logline">' + esc(x.item) + ' (' + esc(x.where) + ')<small>Found by ' + esc(x.foundBy) + ', ' + whenTxt(x.at) + (x.back ? '. Given back to ' + esc(x.back) + ', ' + whenTxt(x.backAt) : '') + '</small>' + (!x.back && canAct() ? '<button class="btn ghost" data-a="x-lostback" data-u="' + x.uid + '" style="margin-top:6px">Given back</button>' : '') + '</div>').join('') : '<p class="sub" style="margin-top:8px">Nothing on the list.</p>') + '</div>';
    return h;
  }
  function fixView() {
    const open = S.repairs.filter(x => x.status === 'open'), done = S.repairs.filter(x => x.status !== 'open').slice(-15).reverse();
    let h = '<h2 class="pg">Repairs</h2><p class="pgsub">Broken things in rooms. A room that cannot be used is put out of order until the repair is done.</p>';
    if (canAct()) h += '<form id="xFixForm" class="card" novalidate><div class="err" role="alert" hidden></div><label class="f">Room<select id="xf_room"><option value="">Choose the room</option>' + S.rooms.map(r => '<option value="' + r.no + '">Room ' + rl(r.no) + '</option>').join('') + '<option value="0">Not a room (corridor, lobby…)</option></select></label>' +
      '<label class="f">What is broken?<input id="xf_what" autocomplete="off" placeholder="For example: AC not cooling, TV remote missing"></label><label class="check"><input type="checkbox" id="xf_oos">The room cannot be used until it is fixed</label><button class="btn wide" type="submit">Report the repair</button></form>';
    h += open.length ? open.map(x => '<div class="card"><h3>' + (x.roomNo ? 'Room ' + rl(x.roomNo) : 'Hotel') + ': ' + esc(x.what) + '</h3><p class="sub">Reported by ' + esc(x.by) + ', ' + whenTxt(x.at) + (x.oos ? '. Room out of order.' : '') + '</p>' +
      (canAct() ? '<div class="row" style="margin-top:10px"><button class="btn" data-a="x-fixed" data-u="' + x.uid + '">Fixed</button></div>' : '') + '</div>').join('') : '<p class="note plain top0">No open repairs.</p>';
    if (done.length) h += '<h3 class="pg2">Done</h3>' + done.map(x => '<div class="logline">' + (x.roomNo ? 'Room ' + rl(x.roomNo) : 'Hotel') + ': ' + esc(x.what) + '<small>Fixed ' + whenTxt(x.fixedAt) + ' (' + esc(x.fixedBy) + ')</small></div>').join('');
    return h;
  }
  function foodView() {
    const t = now(), from = hotelDayStart(t), today = S.resto.filter(x => D(x.at) >= from), sum = k => round2(today.filter(x => !k || x.how === k).reduce((s, x) => s + x.amount, 0));
    let h = '<h2 class="pg">Restaurant</h2><p class="pgsub">The restaurant’s own sales. Kept apart: not on the guest’s room bill and not in the hotel’s money.</p>';
    if (adminCanChange()) h += '<label class="check card"><input type="checkbox" data-a="x-restoopen"' + (S.restoOpen ? ' checked' : '') + '>The hotel restaurant is open for guests</label>';
    if (canAct()) h += '<form id="xFoodForm" class="card" novalidate><div class="err" role="alert" hidden></div><label class="f">What was sold?<input id="xo_item" autocomplete="off" placeholder="For example: 2 breakfasts"></label><label class="f">Amount in birr<input id="xo_amt" inputmode="numeric" autocomplete="off"></label>' +
      '<label class="f">For whom<input id="xo_who" autocomplete="off" placeholder="Walk-in, or the guest’s name and room"></label>' + howSeg('xo_how') + '<button class="btn wide" type="submit">Record the sale</button></form>';
    h += '<div class="card"><h3>Today</h3><div class="stats"><div class="stat"><b>' + Math.round(sum()) + '</b><span>birr in all</span></div><div class="stat"><b>' + Math.round(sum('cash')) + '</b><span>cash</span></div><div class="stat"><b>' + Math.round(sum('bank') + sum('telebirr')) + '</b><span>bank and Telebirr</span></div></div>' +
      (today.length ? today.slice().reverse().map(x => '<div class="logline">' + esc(x.item) + ' · ' + birr(x.amount) + ' (' + HOW[x.how].toLowerCase() + ')<small>' + esc(x.who || 'Walk-in') + ', ' + fmtTime(D(x.at)) + ' by ' + esc(x.by) + '</small></div>').join('') : '<p class="sub">No sales yet today.</p>') + '</div>';
    return h;
  }

  /* ================= Report: laundry, minibar and the restaurant shown apart, with a 7-day chart ================= */
  function sideCharts() {
    const t = now(), d0 = hotelDayStart(t), days = [];
    for (let i = 6; i >= 0; i--) { const a = addDays(d0, -i), z = addDays(a, 1); const ex = S.extras.filter(x => x.paid && D(x.paid.at) >= a && D(x.paid.at) < z), rs = S.resto.filter(x => D(x.at) >= a && D(x.at) < z);
      days.push({ d: a, lau: ex.filter(x => x.kind === 'Laundry').reduce((s, x) => s + x.amount, 0), mini: ex.filter(x => x.kind === 'Minibar').reduce((s, x) => s + x.amount, 0), food: rs.reduce((s, x) => s + x.amount, 0) }); }
    const max = Math.max(1, ...days.map(d => d.lau + d.mini + d.food));
    return '<div class="card"><h3>Laundry, minibar and restaurant</h3><p class="sub">Last 7 days. Not part of the hotel’s room money.</p><div class="xbars" role="img" aria-label="Laundry, minibar and restaurant money for the last 7 days">' +
      days.map(d => '<div class="xb"><div class="xs"><i class="r" style="height:' + (d.food / max * 100) + '%"></i><i class="m" style="height:' + (d.mini / max * 100) + '%"></i><i class="l" style="height:' + (d.lau / max * 100) + '%"></i></div><small>' + WD[d.d.getUTCDay()].slice(0, 2) + '</small></div>').join('') +
      '</div><p class="key"><span class="ck l"></span> Laundry ' + birr(days[6].lau) + ' <span class="ck m"></span> Minibar ' + birr(days[6].mini) + ' <span class="ck r"></span> Restaurant ' + birr(days[6].food) + ' (today)</p></div>';
  }

  /* ================= Cash count before "Done for the day" ================= */
  function shiftCash() {
    const t = now(), d = reportData(t), from = S.shift ? D(S.shift.at) : hotelDayStart(t), me = S.user.name;
    const ex = S.extras.filter(x => x.paid && x.paid.how === 'cash' && x.paid.by === me && D(x.paid.at) >= from).reduce((s, x) => s + x.amount, 0);
    const rs = S.resto.filter(x => x.how === 'cash' && x.by === me && D(x.at) >= from).reduce((s, x) => s + x.amount, 0);
    const br = window.HBar && S.bar ? HBar.live(S.bar).filter(x => x.paid && x.paid.how === 'cash' && x.paid.by === me && D(x.paid.at) >= from).reduce((s, x) => s + HBar.take(x), 0) : 0;
    return { hotel: round2(d.cash - (d.refundsCash || 0)), ex: round2(ex), rs: round2(rs), br: round2(br) };
  }
  function cashSheet() {
    const c = shiftCash(), all = round2(c.hotel + c.ex + c.rs + c.br);
    return sheetHead('Count the cash', 'Before you finish, count the money in the drawer.') + '<form id="xCashForm" class="card" novalidate><div class="err" role="alert" hidden></div>' +
      '<table class="bill"><tr><td>Rooms (cash)</td><td>' + birr(c.hotel) + '</td></tr><tr><td>Laundry and minibar (cash)</td><td>' + birr(c.ex) + '</td></tr><tr><td>Restaurant (cash)</td><td>' + birr(c.rs) + '</td></tr><tr><td>Drinks and packages (cash)</td><td>' + birr(c.br) + '</td></tr><tr class="sumrow"><td>The app expects</td><td>' + birr(all) + '</td></tr></table>' +
      '<label class="f">Cash you counted, in birr<input id="xk_cnt" inputmode="numeric" autocomplete="off"></label><label class="f" id="xk_notel" hidden>Why is it different?<input id="xk_note" autocomplete="off"><small>The owner and the manager see this.</small></label>' +
      '<button class="btn wide" type="submit">Save the count and finish</button></form></div>';
  }

  /* ================= Hooks into the main screens ================= */
  const _occupied = occupiedCard;
  window.occupiedCard = function (r, t) {
    ensure();
    let h = _occupied(r, t);
    const b = activeBooking(r.no);
    if (!b || S.priv) return h;
    h += extrasCard(b) + discCard(b) + coCard(b);
    return h;
  };
  const _rooms = viewRooms;
  window.viewRooms = function () {
    if (S.priv) return _rooms();
    const seg = '<div class="seg xseg" role="group" aria-label="Rooms or calendar"><label><input type="radio" name="x_rv" value="rooms"' + (S.xrv !== 'cal' ? ' checked' : '') + '><span>Rooms</span></label><label><input type="radio" name="x_rv" value="cal"' + (S.xrv === 'cal' ? ' checked' : '') + '><span>Calendar</span></label></div>';
    return seg + (S.xrv === 'cal' ? '<h2 class="pg">Booking calendar</h2><p class="pgsub">The next 14 days. Scroll sideways to see more days.</p>' + calView() : _rooms());
  };
  const _svc = viewServices;
  window.viewServices = function () {
    ensure();
    const v = S.xsvc || 'svc';
    return svcSeg() + (v === 'asks' ? asksView() : v === 'house' ? houseView() : v === 'fix' ? fixView() : v === 'food' ? foodView() : v === 'bar' && window.barView ? barView() : v === 'safe' && window.safeView ? safeView() : v === 'keys' && window.keysView ? keysView() : v === 'linen' && window.linenView ? linenView() : _svc());
  };
  const _report = viewReport;
  window.viewReport = function () { ensure(); return _report() + (S.priv ? '' : sideCharts()); };
  const _admin = viewAdmin;
  window.viewAdmin = function () {
    ensure();
    let h = _admin();
    if (S.atab === 'money') h = h.replace(/<p class="atab-sub">([\s\S]*?)<\/p>[\s\S]*$/, m => m.slice(0, m.indexOf('</p>') + 4)) + moneyTab();
    return h;
  };
  const _sheet = renderSheet;
  window.renderSheet = function () {
    const k = S.sheet && S.sheet.kind;
    const V = { 'x-exadd': exAddSheet, 'x-expay': exPaySheet, 'x-disc': discSheet, 'x-co': coSheet, 'x-cash': cashSheet };
    if (!V[k]) return _sheet();
    const el = q('#sheet'); el.innerHTML = V[k](); el.hidden = false; el.scrollTop = 0; document.body.classList.add('sheet-open');
    const h = q('#sh-title', el); if (h) h.focus({ preventScroll: true });
  };
  /* "Food" and "Drinks" now belong to the restaurant; laundry and minibar have their own card */
  if (Array.isArray(window.EXTRA_KINDS || EXTRA_KINDS)) { EXTRA_KINDS.length = 0; Array.prototype.push.apply(EXTRA_KINDS, ['Phone or internet', 'Transport', 'Damage', 'Other']); }

  document.addEventListener('change', e => {
    const n = e.target.name;
    if (n === 'x_rv') { S.xrv = e.target.value; render(); }
    else if (n === 'x_svc') { S.xsvc = e.target.value; render(); }
    else if (e.target.id === 'xe_now') { const b = q('#xe_howbox'); if (b) b.hidden = !e.target.checked; }
    else if (e.target.id === 'xk_cnt' || e.target.id === 'xk_cnt') { /* handled on input */ }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'xk_cnt') { const c = shiftCash(), all = round2(c.hotel + c.ex + c.rs + c.br), v = num(e.target.value); q('#xk_notel').hidden = !(e.target.value && Math.abs(v - all) >= 1); }
  });

  /* Finishing a shift asks for the cash count first */
  let cashDone = false;
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a="doneday"]');
    if (!el || cashDone || !(S.shift && S.user && S.shift.by === S.user.id)) return;
    e.stopImmediatePropagation(); e.preventDefault(); openX('x-cash');
  }, true);

  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-a^="x-"]');
    if (!el) return;
    const a = el.dataset.a, u = el.dataset.u, b = el.dataset.b;
    ensure();
    if (a === 'x-exadd') openX('x-exadd', { b: b, back: bookingByUid(b) && bookingByUid(b).roomNo });
    else if (a === 'x-expay') openX('x-expay', { b: b, back: bookingByUid(b) && bookingByUid(b).roomNo });
    else if (a === 'x-disc') openX('x-disc', { b: b, back: bookingByUid(b) && bookingByUid(b).roomNo });
    else if (a === 'x-coask') openX('x-co', { back: S.sheet && S.sheet.no });
    else if (a === 'x-rcpt') { if (!rcptReady()) return; const bk = bookingByUid(b); if (bk) { shareReceipt(makeReceipt(bk)); renderSheet(); } }
    else if (a === 'x-rcptagain') { const r = S.receipts.find(x => x.uid === u); if (r && rcptReady()) shareReceipt(r); }
    else if (a === 'x-rcptok' && adminCanChange()) { S.rcpt.ok = Object.assign({}, S.rcpt.draft, { by: S.user.name, at: now() }); S.rcpt.draft = null; logIt(S.user.name, 'Approved the receipt details'); save(); render(); toast('Approved. Electronic receipts use this layout from now on.'); }
    else if (a === 'x-rcptdrop' && adminCanChange()) { S.rcpt.draft = null; save(); render(); }
    else if ((a === 'x-dok' || a === 'x-dno') && (window.mayDo ? mayDo('discounts') : isOwner())) { const x = S.discounts.find(d => d.uid === u); if (!x || x.status !== 'waiting') return; if (a === 'x-dok') applyDiscount(x, S.user.name); else { x.status = 'refused'; x.decidedBy = S.user.name; x.decidedAt = now(); logIt(S.user.name, 'Refused a discount for room ' + rl(x.roomNo)); } save(); render(); toast(a === 'x-dok' ? 'Discount approved. The bill is lower now.' : 'Discount refused.'); }
    else if ((a === 'x-cok' || a === 'x-cno') && adminCanChange()) { const c = S.companies.find(x => x.uid === u); if (!c) return; c.status = a === 'x-cok' ? 'approved' : 'refused'; c.approvedBy = S.user.name; c.decidedAt = now(); logIt(S.user.name, (a === 'x-cok' ? 'Approved' : 'Refused') + ' the company ' + c.name); save(); render(); }
    else if (a === 'x-lostback') { const x = S.lost.find(l => l.uid === u); const who = prompt('Given back to whom?'); if (x && who) { x.back = who.trim(); x.backAt = now(); logIt(S.user.name, 'Gave back ' + x.item + ' to ' + x.back); save(); render(); } }
    else if (a === 'x-fixed') { const x = S.repairs.find(r => r.uid === u); if (!x || x.status !== 'open') return; x.status = 'fixed'; x.fixedAt = now(); x.fixedBy = S.user.name; const r = x.roomNo && room(x.roomNo);
      if (r && x.oos && r.status === 'out' && !S.repairs.some(o => o.status === 'open' && o.oos && o.roomNo === x.roomNo)) { r.status = 'free'; r.reason = ''; }
      logIt(S.user.name, 'Repair done' + (x.roomNo ? ' in room ' + rl(x.roomNo) : '') + ': ' + x.what); save(); render(); toast('Marked as fixed.'); }
    else if (a === 'x-askdone') { el.disabled = true; try { await rpc('set_request_status', { p_user: NET.user, p_pin: NET.pin, p_id: Number(u), p_status: 'done' }); } catch (x) { toast('No connection. Try again.'); } ASK.at = 0; await loadAsks(); render(); }
    else if (a === 'x-restoopen' && adminCanChange()) { S.restoOpen = !!el.checked; save(); }
  });

  document.addEventListener('submit', e => {
    const f = e.target, id = f.id;
    if (/^x(Times|Dmg|Spot|Con|Wv|Debt)Form$/.test(id)) return; /* handled in plus2.js */
    if (!/^x[A-Z]/.test(id)) {
      /* Check-out waits until laundry and minibar are paid */
      if (id === 'outForm') { const bk = activeBooking(S.sheet && S.sheet.no); if (bk && exOwed(bk) > 0) { e.stopImmediatePropagation(); e.preventDefault(); showErrors(['Take ' + birr(exOwed(bk)) + ' for laundry and minibar first (in the room, under “Laundry and minibar”).'], f); } }
      return;
    }
    e.preventDefault(); e.stopImmediatePropagation();
    ensure();
    const err = list => showErrors(list, f), t = now(), me = S.user.name, back = S.sheet && S.sheet.back;
    if (id === 'xRcptForm') {
      if (!adminCanChange()) return;
      const v = {}; RFIELDS.forEach(x => { v[x[0]] = (q('#xr_' + x[0]).value || '').trim(); });
      const es = []; if (!v.legal) es.push('Enter the registered business name.'); if (!/^\d{10}$/.test(v.tin)) es.push('The TIN has 10 digits.'); if (!v.city) es.push('Enter the city.'); if (!v.phone) es.push('Enter the phone number.');
      if (es.length) return err(es);
      S.rcpt.draft = { f: v, by: me, at: t }; logIt(me, 'Changed the receipt details (waiting for approval)'); save(); render(); toast('Saved. Now tap “Approve these details”, or ask the owner or the manager to.');
    } else if (id === 'xExForm') {
      const bk = bookingByUid(S.sheet.b), item = q('#xe_item').value.trim(), amt = num(q('#xe_amt').value), now_ = q('#xe_now').checked, es = [];
      if (!item) es.push('Say what it was.'); if (!(amt > 0)) es.push('Enter the amount.'); if (!bk) es.push('This stay has ended.');
      if (es.length) return err(es);
      const x = { uid: uidNew(), at: t, bookingUid: bk.uid, roomNo: bk.roomNo, kind: pick('xe_kind') || 'Laundry', item: item, amount: amt, by: me, paid: now_ ? { at: t, how: pick('xe_how') || 'cash', by: me } : null };
      S.extras.push(x); logIt(me, x.kind + ' for room ' + rl(bk.roomNo) + ': ' + item + ', ' + birr(amt) + (now_ ? ', paid' : '')); save(); backToRoom(back); toast(x.kind + ' added.');
    } else if (id === 'xExPayForm') {
      const bk = bookingByUid(S.sheet.b); if (!bk) return; const how = pick('xp_how') || 'cash', L = exFor(bk).filter(x => !x.paid), sum = round2(L.reduce((s, x) => s + x.amount, 0));
      L.forEach(x => { x.paid = { at: t, how: how, by: me }; }); logIt(me, 'Took ' + birr(sum) + ' for laundry and minibar, room ' + rl(bk.roomNo) + ', by ' + HOW[how].toLowerCase()); save(); backToRoom(back); toast('Recorded ' + birr(sum) + '.');
    } else if (id === 'xDiscForm') {
      const bk = bookingByUid(S.sheet.b), amt = num(q('#xd_amt').value), why = q('#xd_why').value.trim(), es = [];
      if (!(amt > 0)) es.push('Enter the discount in birr.'); if (!why) es.push('Say why.'); if (bk && amt >= total(bk)) es.push('The discount must be less than the bill.');
      if (es.length || !bk) return err(es);
      const x = { uid: uidNew(), at: t, bookingUid: bk.uid, roomNo: bk.roomNo, amount: amt, reason: why, askedBy: me, status: 'waiting' };
      S.discounts.push(x);
      if ((window.mayDo ? mayDo('discounts') : isOwner())) applyDiscount(x, me); else { logIt(me, 'Asked the owner for a discount of ' + birr(amt) + ' for room ' + rl(bk.roomNo) + ': ' + why); tg('\u{1F4B8} Discount request: room ' + rl(bk.roomNo) + ', ' + birr(amt) + ' (' + why + ') by ' + me + '. Approve it in Reception, Admin, Receipts & approvals.'); }
      save(); backToRoom(back); toast((window.mayDo ? mayDo('discounts') : isOwner()) ? 'Discount given.' : 'Sent to the owner. The bill changes after approval.');
    } else if (id === 'xCoForm') {
      const v = { name: q('#xc_name').value.trim(), tin: q('#xc_tin').value.replace(/\s/g, ''), who: q('#xc_who').value.trim(), phone: q('#xc_phone').value.trim(), terms: q('#xc_terms').value.trim() }, es = [];
      if (!v.name) es.push('Enter the company name.'); if (!/^\d{10}$/.test(v.tin)) es.push('The TIN has 10 digits.'); if (S.companies.some(c => c.tin === v.tin && c.status !== 'refused')) es.push('A company with this TIN is already on the list.');
      if (es.length) return err(es);
      const c = Object.assign({ uid: uidNew(), at: t, askedBy: me }, v, adminCanChange() ? { status: 'approved', approvedBy: me } : { status: 'waiting' });
      S.companies.push(c); logIt(me, (adminCanChange() ? 'Added the company ' : 'Asked to add the company ') + v.name);
      if (!adminCanChange()) tg('\u{1F3E2} ' + me + ' asked to add the company ' + v.name + ' (TIN ' + v.tin + '). Approve it in Reception, Admin, Receipts & approvals.');
      save(); backToRoom(back); toast(adminCanChange() ? 'Company added.' : 'Sent for approval.');
    } else if (id === 'xCoPick') {
      const bk = activeBooking(S.sheet && S.sheet.no), v = q('#xc_pick').value, c = S.companies.find(x => x.uid === v);
      if (!bk) return; bk.coUid = c ? c.uid : ''; if (c) { bk.company = c.name; bk.tin = c.tin; } logIt(me, 'Room ' + rl(bk.roomNo) + (c ? ' is now for ' + c.name : ': no company')); save(); renderSheet(); toast('Saved.');
    } else if (id === 'xLostForm') {
      const item = q('#xl_item').value.trim(), where = q('#xl_where').value.trim(), by = q('#xl_by').value.trim();
      if (!item || !where) return err(['Say what was found and where.']);
      S.lost.push({ uid: uidNew(), at: t, item: item, where: where, foundBy: by || me }); logIt(me, 'Lost and found: ' + item + ' (' + where + ')'); save(); render(); toast('Added to lost and found.');
    } else if (id === 'xFixForm') {
      const rn = q('#xf_room').value, what = q('#xf_what').value.trim(), oos = q('#xf_oos').checked;
      if (rn === '' || !what) return err(['Choose the room and say what is broken.']);
      const no = Number(rn), x = { uid: uidNew(), at: t, roomNo: no, what: what, by: me, oos: !!(oos && no), status: 'open' };
      S.repairs.push(x);
      const r = no && room(no);
      if (r && x.oos && !activeBooking(no)) { r.status = 'out'; r.reason = 'Repair: ' + what; }
      logIt(me, 'Repair reported' + (no ? ' for room ' + rl(no) : '') + ': ' + what + (x.oos ? ' (room out of order)' : ''));
      tg('\u{1F527} Repair' + (no ? ' in room ' + rl(no) : '') + ': ' + what + (x.oos ? '. The room cannot be used.' : '') + ' Reported by ' + me + '.');
      save(); render(); toast(r && x.oos && activeBooking(no) ? 'Reported. The guest is still in the room, so it goes out of order after check-out.' : 'Repair reported.');
    } else if (id === 'xFoodForm') {
      const item = q('#xo_item').value.trim(), amt = num(q('#xo_amt').value);
      if (!item || !(amt > 0)) return err(['Say what was sold and enter the amount.']);
      S.resto.push({ uid: uidNew(), at: t, item: item, amount: amt, who: q('#xo_who').value.trim(), how: pick('xo_how') || 'cash', by: me });
      if (S.resto.length > 3000) S.resto.splice(0, S.resto.length - 3000);
      logIt(me, 'Restaurant sale: ' + item + ', ' + birr(amt)); save(); render(); toast('Sale recorded.');
    } else if (id === 'xCashForm') {
      const raw = q('#xk_cnt').value, cnt = num(raw), c = shiftCash(), all = round2(c.hotel + c.ex + c.rs + c.br), note = q('#xk_note').value.trim(), diff = round2(cnt - all);
      if (raw === '' || !Number.isFinite(cnt)) return err(['Enter the cash you counted.']);
      if (Math.abs(diff) >= 1 && !note) return err(['The count is ' + birr(Math.abs(diff)) + (diff < 0 ? ' short' : ' over') + '. Say why before you finish.']);
      S.cashCounts.push({ uid: uidNew(), at: t, by: me, expected: all, counted: cnt, diff: diff, note: note, parts: c });
      logIt(me, 'Counted the cash: ' + birr(cnt) + (Math.abs(diff) >= 1 ? ' (' + (diff < 0 ? 'short ' : 'over ') + birr(Math.abs(diff)) + ': ' + note + ')' : ' (matches)'));
      tg('\u{1F4B5} Cash count by ' + me + ': ' + birr(cnt) + ', expected ' + birr(all) + (Math.abs(diff) >= 1 ? '. ' + (diff < 0 ? 'Short ' : 'Over ') + birr(Math.abs(diff)) + ': ' + note : '. It matches.'));
      save(); S.sheet = null; renderSheet();
      if (window.PRACTICE) { toast('Cash counted. In practice the shift stays open.'); render(); return; }
      cashDone = true; const btn = document.createElement('button'); btn.dataset.a = 'doneday'; btn.hidden = true; document.body.appendChild(btn); btn.click(); btn.remove(); cashDone = false;
    }
  }, true);

  const css = document.createElement('style');
  css.textContent = '.xseg{margin-bottom:12px}.seg4 span{font-size:14px}' +
    '.cal{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:var(--surface);margin-bottom:8px}.cal table{border-collapse:separate;border-spacing:2px;font-size:12px}' +
    '.cal th{font-weight:600;color:var(--ink2);padding:2px;min-width:34px;text-align:center}.cal th.today{color:var(--ink);background:var(--warn-bg);border-radius:4px}.cal .rc{position:sticky;left:0;background:var(--surface);z-index:1}' +
    '.cal .rc button{min-width:40px;min-height:30px;border:1px solid var(--line);border-radius:6px;background:var(--paper);font-weight:700}.cal td{height:30px;min-width:34px;border-radius:4px;font-size:10px;overflow:hidden;white-space:nowrap;color:#fff;padding:0 2px}' +
    '.cal td.f{background:var(--paper)}.cal td.b{background:var(--occ)}.cal td.w{background:#7A5AC0}.cal td.o{background:var(--out)}' +
    '.ck{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px;margin-left:6px}.ck.b{background:var(--occ)}.ck.w{background:#7A5AC0}.ck.f{background:var(--paper);border:1px solid var(--line)}.ck.o{background:var(--out)}' +
    '.ck.l{background:#2E86AB}.ck.m{background:#E3B552}.ck.r{background:#B0523A}' +
    '.xbars{display:flex;gap:8px;align-items:flex-end;height:130px;margin:10px 0}.xb{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%}.xs{flex:1;width:100%;display:flex;flex-direction:column-reverse;border-radius:4px;overflow:hidden;background:var(--paper)}' +
    '.xs i{display:block;width:100%}.xs i.l{background:#2E86AB}.xs i.m{background:#E3B552}.xs i.r{background:#B0523A}' +
    '.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}.stat{background:var(--paper);border-radius:8px;padding:8px;text-align:center}.stat b{display:block;font:700 22px/1.1 "Barlow Semi Condensed","Barlow",sans-serif}.stat span{font-size:12px;color:var(--ink2)}' +
    '.row-btn{width:100%;text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:8px;padding:12px;min-height:48px}.linkbtn{background:none;border:0;padding:4px;color:var(--action);text-decoration:underline;font:inherit}' +
    '.logline .row .btn{flex:1 1 100px}.seg4{overflow-x:auto;scrollbar-width:none}.seg4::-webkit-scrollbar{display:none}.seg4 label{flex:0 0 auto}.seg4 span{padding:8px 12px;white-space:nowrap}';
  document.head.appendChild(css);
  window.RECEPTION_PLUS = { rcptReady: rcptReady, exOwed: exOwed, shiftCash: shiftCash };
})();
