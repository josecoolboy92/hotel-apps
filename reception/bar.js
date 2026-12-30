/* Reception 2.0: drinks, minibar and occasion packages. Their own list, their own stock and their own money:
   nothing here is added to the room bill. When the guest wants a receipt, each thing is written on it as what it was. */
(function () {
  'use strict';
  ['bar', 'twinMsg'].forEach(k => { if (KEEP.indexOf(k) < 0) KEEP.push(k); });
  const q = (s, r) => (r || document).querySelector(s), B = window.HBar, D = B.D, V = { t: 'sell', cat: 'water', n: {} };
  const ens = () => { S.bar = B.norm(S.bar); return S.bar; };
  const num = v => Number(String(v || '').replace(/[, ]/g, ''));
  const tg = text => { if (!window.PRACTICE && NET.user) rpc('tg_report', { p_user: NET.user, p_pin: NET.pin, p_text: text }).catch(() => {}); };
  const openX = (kind, x) => { S.sheet = Object.assign({ kind: kind }, x || {}); renderSheet(); };
  const stays = () => S.bookings.filter(b => b.status === 'active').sort((a, b) => a.roomNo - b.roomNo);
  const byUid = u => S.bookings.find(b => b.uid === u);
  const mine = b => B.live(ens()).filter(s => s.b === b.uid);
  const owed = b => round2(mine(b).filter(s => !s.paid).reduce((a, s) => a + s.amount, 0));
  const item = u => S.bar.items.find(x => x.uid === u);
  const mayPrice = () => adminCanChange() && (!S.priceLock || mayDo('prices'));
  const head = (t, sub) => '<div class="sheet-in" role="dialog" aria-modal="true" aria-labelledby="sh-title"><div class="sheet-head"><div><h2 id="sh-title" tabindex="-1">' + t + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div><button class="btn ghost" data-a="close">Close</button></div>';
  const ERR = '<div class="err" role="alert" hidden></div>';
  const roomSel = sel => '<label class="f">Room<select id="b_room">' + (sel ? '' : '<option value="">Choose the room</option>') + stays().map(b => '<option value="' + b.uid + '"' + (sel === b.uid ? ' selected' : '') + '>' + esc(rl(b.roomNo) + ', ' + guestName(b)) + (b.tentative ? ' (coming)' : '') + '</option>').join('') + '</select></label>';
  const payPart = () => '<label class="check"><input type="checkbox" id="b_rc"><span>The guest wants a receipt<small class="sub" style="display:block">It is written on the receipt as minibar or room decoration, with its real name.</small></span></label><label class="check"><input type="checkbox" id="b_now"><span>The guest pays now</span></label><div id="b_paybox" hidden>' + payFields() + '</div>';

  /* ---------- Paying ---------- */
  function settle(L, how, who, t) { L.forEach(s => { const add = s.receipt && vatAdding() ? vatOn(s.amount) : 0; s.paid = { at: t, how: how.method, by: who, take: round2(s.amount + add), vat: s.receipt ? round2(add || s.amount - s.amount / 1.15) : 0 };
    if (how.method === 'bank') { s.paid.account = s.receipt ? 'first' : how.account; s.paid.bank = how.bank; } if (how.method === 'telebirr') s.paid.tacct = s.receipt ? 'first' : how.tacct; if (how.ref) s.paid.ref = how.ref; if (how.gotAt) { const m = how.gotAt.split(':').map(Number); let g = at(t, m[0], m[1]); if (g - t > 60000) g = addDays(g, -1); s.paid.got = g; } }); }
  const topay = L => round2(L.reduce((a, s) => a + s.amount + (s.receipt && vatAdding() ? vatOn(s.amount) : 0), 0));
  function short(lines) { const L = B.left(S.bar), need = {}; lines.forEach(l => { need[l.i] = (need[l.i] || 0) + l.q; }); return Object.keys(need).filter(i => B.counted(S.bar, i) && L[i] < need[i]).map(i => 'Only ' + Math.max(0, L[i]) + ' left of ' + B.label(item(i)) + '.'); }

  /* ---------- Selling drinks ---------- */
  function pickList(priced) {
    const L = B.left(S.bar);
    return '<div class="lbls">' + B.CATS.map(c => '<label><input type="radio" name="b_cat" value="' + c[0] + '"' + (V.cat === c[0] ? ' checked' : '') + '><span>' + c[1] + '</span></label>').join('') + '</div><div id="b_items">' +
      S.bar.items.filter(x => !x.off).map(x => '<div class="bitem" data-c="' + x.cat + '"' + (x.cat === V.cat ? '' : ' hidden') + '><span class="bi"><b>' + esc(B.label(x)) + '</b><small>' + (x.price > 0 ? '<span>' + birr(x.price) + '</span>' : '<span class="warnt">No price yet</span>') + (B.counted(S.bar, x.uid) ? ' · <span>' + L[x.uid] + ' left</span>' : '') + '</small></span>' +
        (x.price > 0 || !priced ? '<span class="step"><button type="button" data-bar="less" data-id="' + x.uid + '" aria-label="One less">−</button><b id="bn_' + x.uid + '">' + (V.n[x.uid] || 0) + '</b><button type="button" data-bar="more" data-id="' + x.uid + '" aria-label="One more">+</button></span>' : '') + '</div>').join('') + '</div>';
  }
  const picked = () => Object.keys(V.n).filter(i => V.n[i] > 0 && item(i)).map(i => { const x = item(i); return { i: i, n: B.label(x), c: x.cat, q: V.n[i], p: x.price, k: x.cost || 0 }; });
  const sum = L => round2(L.reduce((a, l) => a + l.p * l.q, 0));
  function sellSheet() {
    return head('Drinks and minibar', 'Kept apart from the room bill.') + '<form id="barSell" class="card" novalidate>' + ERR + roomSel(S.sheet.b) + pickList(true) + '<p class="big" id="b_sum" aria-live="polite">' + birr(sum(picked())) + '</p>' + payPart() + '<button class="btn wide" type="submit">Save</button></form></div>';
  }
  /* ---------- Packages ---------- */
  const isSuite = b => /^suite/.test((room(b.roomNo) || {}).type || '');
  const packPrice = (p, b) => b && isSuite(b) && p.suite > 0 ? p.suite : p.price;
  const incl = p => p.inc.map(i => item(i)).filter(Boolean);
  function packSheet() {
    const p = S.bar.packs.find(x => x.uid === S.sheet.id), b = byUid(S.sheet.b);
    return head(esc(p.name), 'A package for the room the guest chooses.') + '<form id="barPack" class="card" novalidate>' + ERR + roomSel(S.sheet.b) + '<p>' + esc(p.text) + '</p><p class="sub"><span>In the package</span>: ' + (incl(p).map(x => '<span>' + esc(B.label(x)) + '</span>').join(', ') || '–') + '</p>' +
      '<label class="f">Ready on<input id="b_day" type="date" value="' + HEasy.iso(mins(now()) < 17 * 60 ? now() : addDays(now(), 1)) + '"></label><label class="f">Ready at<input id="b_time" type="time" value="18:00"></label><label class="f">What to change in the room<textarea id="b_note" rows="2" maxlength="300" placeholder="For example: put the beds together, name on the cake, colour of the flowers"></textarea></label>' +
      '<details class="card"><summary>Add more flowers, decoration or drinks</summary>' + pickList(true) + '</details><p class="big" id="b_sum" aria-live="polite">' + birr(round2(packPrice(p, b) + sum(picked()))) + '</p>' + payPart() + '<button class="btn wide" type="submit">Book the package</button></form></div>';
  }
  function packEdit() {
    const p = S.bar.packs.find(x => x.uid === S.sheet.id) || { name: '', text: '', price: '', suite: '', inc: [] };
    return head(p.uid ? 'Change the package' : 'New package') + '<form id="barPackEdit" class="card" novalidate>' + ERR + '<label class="f">Name<input id="bp_name" maxlength="50" value="' + esc(p.name) + '"></label><label class="f">What is done in the room<textarea id="bp_text" rows="3" maxlength="300">' + esc(p.text) + '</textarea></label>' +
      '<label class="f">Price in birr<input id="bp_price" inputmode="decimal" value="' + (p.price || '') + '"></label><label class="f">Price in a suite<input id="bp_suite" inputmode="decimal" value="' + (p.suite || '') + '"><small>Leave it empty if it is the same.</small></label>' +
      '<fieldset><legend>In the package</legend>' + S.bar.items.filter(x => !x.off && (x.cat === 'decor' || p.inc.indexOf(x.uid) >= 0 || /750/.test(x.size))).map(x => '<label class="check"><input type="checkbox" name="bp_inc" value="' + x.uid + '"' + (p.inc.indexOf(x.uid) >= 0 ? ' checked' : '') + '><span>' + esc(B.label(x)) + '</span></label>').join('') + '</fieldset><p class="hint">What is in the package leaves the stock by itself when it is booked.</p><button class="btn wide" type="submit">Save the package</button>' + (p.uid ? '<button class="btn ghost wide" type="button" data-bar="packdel" data-id="' + p.uid + '" style="margin-top:8px">Take it off the list</button>' : '') + '</form></div>';
  }
  function paySheet() { const b = byUid(S.sheet.b), L = mine(b).filter(s => !s.paid); return head('Take ' + birr(topay(L)), 'Room ' + rl(b.roomNo) + ', ' + esc(guestName(b))) + '<form id="barPay" class="card" novalidate>' + ERR + '<table class="bill">' + L.map(s => '<tr><td>' + esc(B.what(s)) + '</td><td>' + birr(s.amount) + '</td></tr>').join('') + '</table><label class="check"><input type="checkbox" id="b_rc"' + (L.some(s => s.receipt) ? ' checked' : '') + '><span>The guest wants a receipt</span></label>' + payFields() + '<button class="btn wide" type="submit">Record the payment</button></form></div>'; }
  /* ---------- One item: stock and price ---------- */
  function itemSheet() {
    const x = item(S.sheet.id), n = B.left(S.bar)[x.uid], mv = S.bar.moves.filter(m => m.item === x.uid).slice(-6).reverse();
    return head(esc(B.label(x)), n + ' left') + (canAct() ? '<form id="barMove" class="card" novalidate>' + ERR + '<div class="seg" role="group" aria-label="What happened"><label><input type="radio" name="b_mv" value="in" checked><span>New delivery</span></label><label><input type="radio" name="b_mv" value="count"><span>I counted it</span></label><label><input type="radio" name="b_mv" value="lost"><span>Broken or expired</span></label></div><label class="f">How many?<input id="bm_q" inputmode="numeric" autocomplete="off"></label><button class="btn wide" type="submit">Save</button></form>' : '') +
      (mayPrice() ? '<form id="barItem" class="card" novalidate>' + ERR + itemFields(x) + '<button class="btn wide" type="submit">Save the changes</button><button class="btn ghost wide" type="button" data-bar="itemoff" data-id="' + x.uid + '" style="margin-top:8px">Take it off the list</button></form>' : '') +
      (mv.length ? '<div class="card"><h3>Last changes</h3>' + mv.map(m => '<div class="logline">' + (m.q > 0 ? '+' : '') + m.q + ' · <span>' + ({ in: 'New delivery', count: 'Counted', lost: 'Broken or expired' })[m.why] + '</span><small>' + fmtDay(D(m.at)) + ', ' + fmtTime(D(m.at)) + ', ' + esc(m.by) + '</small></div>').join('') + '</div>' : '') + '</div>';
  }
  const itemFields = x => '<label class="f">Kind<select id="bi_cat">' + B.CATS.map(c => '<option value="' + c[0] + '"' + (x.cat === c[0] ? ' selected' : '') + '>' + c[1] + '</option>').join('') + '</select></label><label class="f">Name<input id="bi_name" maxlength="50" value="' + esc(x.name) + '"></label><label class="f">Size<input id="bi_size" maxlength="20" placeholder="For example: 0.5 L, 330 ml, 2 L" value="' + esc(x.size) + '"></label><label class="f">Price for the guest, in birr<input id="bi_price" inputmode="decimal" value="' + (x.price || '') + '"></label><label class="f">What the hotel pays, in birr<input id="bi_cost" inputmode="decimal" value="' + (x.cost || '') + '"><small>Optional. It shows the profit of each item.</small></label><label class="f">Keep at least<input id="bi_min" inputmode="numeric" value="' + x.min + '"></label>';
  const newSheet = () => head('Add an item') + '<form id="barItem" class="card" novalidate>' + ERR + itemFields({ cat: V.cat, name: '', size: '', price: '', cost: '', min: 6 }) + '<button class="btn wide" type="submit">Add it</button></form></div>';
  function priceSheet() { return head('Prices', 'In birr, for each item.') + '<form id="barPrices" class="card" novalidate>' + ERR + B.CATS.map(c => { const L = S.bar.items.filter(x => !x.off && x.cat === c[0]); return L.length ? '<h3>' + c[1] + '</h3>' + L.map(x => '<label class="bprice"><span>' + esc(B.label(x)) + '</span><input data-pr="' + x.uid + '" inputmode="decimal" autocomplete="off" value="' + (x.price || '') + '"></label>').join('') : ''; }).join('') + '<button class="btn wide" type="submit">Save the prices</button></form></div>'; }

  /* ---------- The page: Services, Drinks and packages ---------- */
  const setups = () => B.live(ens()).filter(s => s.kind === 'pack' && !s.ready && byUid(s.b) && byUid(s.b).status === 'active').sort((a, b) => D(a.for) - D(b.for));
  const setRow = s => '<div class="logline"><b>Room ' + rl(s.room) + ': ' + esc(s.name) + '</b><small>' + fmtDay(D(s.for)) + ', ' + fmtTime(D(s.for)) + ' (' + ethClock(D(s.for)) + ')</small>' + (s.note ? '<p>' + esc(s.note) + '</p>' : '') + (canAct() ? '<div class="row"><button class="btn ghost" data-bar="ready" data-id="' + s.uid + '">The room is ready</button></div>' : '') + '</div>';
  function saleRow(s) { const b = byUid(s.b); return '<tr><td>' + esc(B.what(s)) + '<br><small class="sub">' + (b ? '' : '') + fmtDay(D(s.at)) + ', ' + fmtTime(D(s.at)) + (s.paid ? ', paid by ' + HOW_LABEL[s.paid.how].toLowerCase() : ', not paid') + (s.receipt ? ', with a receipt' : '') + '</small>' + ((s.paid ? adminCanChange() : canAct()) && !s.rno ? '<br><button class="link" data-bar="void" data-id="' + s.uid + '">Cancel it</button>' : '') + '</td><td>' + birr(B.take(s)) + '</td></tr>'; }
  window.barView = function () {
    const b = ens(), t = now(), T = [['sell', 'Sell'], ['pack', 'Packages'], ['stock', 'Stock chart'], ['buy', 'What to buy']];
    let h = '<h2 class="pg">Drinks and packages</h2><p class="pgsub">Their own list and money, apart from the room bill.</p><div class="seg seg4" role="group" aria-label="Drinks and packages">' + T.map(x => '<label><input type="radio" name="b_view" value="' + x[0] + '"' + (V.t === x[0] ? ' checked' : '') + '><span>' + x[1] + '</span></label>').join('') + '</div>';
    if (V.t === 'sell') {
      const d0 = hotelDayStart(t), P = B.live(b).filter(s => s.paid && D(s.paid.at) >= d0), m = f => Math.round(P.filter(f).reduce((a, s) => a + B.take(s), 0)), O = stays().filter(x => owed(x) > 0), np = b.items.filter(x => !x.off && !(x.price > 0)).length;
      if (np) h += '<p class="note warn"><span>' + np + ' items have no price, so they cannot be sold yet.</span></p>';
      h += '<div class="stack">' + (canAct() ? '<button class="btn" data-bar="sell">Sell drinks to a room</button>' : '') + (mayPrice() ? '<button class="btn ghost" data-bar="prices">Set the prices</button>' : '') + '</div>' +
        '<div class="card"><h3>Today</h3><div class="stats"><div class="stat"><b>' + m(() => true) + '</b><span>birr in all</span></div><div class="stat"><b>' + m(s => s.paid.how === 'cash') + '</b><span>cash</span></div><div class="stat"><b>' + m(s => s.receipt) + '</b><span>with a receipt</span></div></div></div>' +
        '<div class="card"><h3>Not paid yet</h3>' + (O.length ? O.map(x => '<div class="lrow"><b>Room ' + rl(x.roomNo) + ': ' + birr(owed(x)) + '</b><p class="sub">' + esc(guestName(x)) + '</p>' + (canAct() ? '<button class="btn ghost" data-bar="pay" data-b="' + x.uid + '">Take the money</button>' : '') + '</div>').join('') : '<p class="sub">Everything is paid.</p>') + '</div>';
    } else if (V.t === 'pack') {
      const L = setups(); if (L.length) h += '<div class="card"><h3>Rooms to prepare</h3>' + L.map(setRow).join('') + '</div>';
      h += b.packs.filter(p => !p.off).map(p => '<div class="card"><h3>' + esc(p.name) + '</h3><p>' + esc(p.text) + '</p><p class="sub">' + incl(p).map(x => '<span>' + esc(B.label(x)) + '</span>').join(', ') + '</p><p class="big">' + (p.price > 0 ? birr(p.price) : '<span class="warnt" style="font-size:17px">No price yet</span>') + '</p>' + (p.suite > 0 ? '<p class="sub"><span>In a suite</span>: ' + birr(p.suite) + '</p>' : '') +
        '<div class="row">' + (canAct() && p.price > 0 ? '<button class="btn" data-bar="book" data-id="' + p.uid + '">Book it for a room</button>' : '') + (mayPrice() ? '<button class="btn ghost" data-bar="packedit" data-id="' + p.uid + '">Change it</button>' : '') + '</div></div>').join('') + (mayPrice() ? '<button class="btn ghost wide" data-bar="packedit" data-id="">Add a package</button>' : '');
    } else if (V.t === 'stock') h += '<p class="sub">Tap an item to add a delivery, count it or change it. The line shows the least to keep.</p>' + B.chart(b, t, '', true) + (mayPrice() ? '<button class="btn ghost wide" data-bar="newitem">Add an item</button>' : '');
    else h += buyCards(b, t);
    return h;
  };
  function buyCards(b, t) { return window.HBarBuy(b, t); }

  /* ---------- In the room, on the Rooms page and in the alerts ---------- */
  const _occ = occupiedCard;
  window.occupiedCard = function (r, t) {
    let h = _occ(r, t); const b = activeBooking(r.no); if (!b || S.priv) return h; const L = mine(b), o = owed(b);
    h += '<div class="card"><h3>Drinks and packages</h3><p class="sub">On their own list, not on the room bill.</p>' + (L.length ? '<table class="bill">' + L.map(saleRow).join('') + '</table>' : '<p class="sub">Nothing yet.</p>') + (o > 0 ? '<p class="note warn">Still to pay: ' + birr(o) + '. Take it before check-out.</p>' : '') +
      (canAct() ? '<div class="row" style="margin-top:10px"><button class="btn ghost" data-bar="sell" data-b="' + b.uid + '">Add drinks</button><button class="btn ghost" data-bar="packs" data-b="' + b.uid + '">Add a package</button>' + (o > 0 ? '<button class="btn" data-bar="pay" data-b="' + b.uid + '">Take ' + birr(o) + '</button>' : '') + '</div>' : '') + '</div>';
    if (canAct() && (b.receipt || L.some(s => s.receipt && s.paid)) && RECEPTION_PLUS.rcptReady()) h += '<div class="card"><h3>Receipt for the guest</h3><p class="sub">The room and everything paid with a receipt, each with its real name.</p><button class="btn ghost wide" data-a="x-rcpt" data-b="' + b.uid + '">Make the receipt</button></div>';
    return h;
  };
  /* when the one-bed rooms are full, the free twins should be turned into queen rooms */
  function twinsToTurn() { const free = r => r.status !== 'out' && !activeBooking(r.no) && !waitingBooking(r.no); if (S.rooms.some(r => (r.type === 'standard' || r.type === 'queen_b') && free(r))) return []; return S.rooms.filter(r => canSwap(r) && /^twin/.test(r.type) && free(r)); }
  const twinText = L => 'Rooms with one bed are full. Free twin rooms to change: ' + L.map(r => rl(r.no)).join(', ') + '.';
  const _al = alertList;
  window.alertList = function (t) {
    const L = _al(t); if (S.priv) return L; const tw = twinsToTurn(); if (tw.length) L.unshift({ cls: 'shift', tag: 'Twins', text: twinText(tw) });
    setups().forEach(s => { if (D(s.for) - t < 6 * 36e5) L.push({ cls: 'occ', room: s.room, text: s.name + ' package: prepare the room by ' + bothClocks(D(s.for)) + '.' }); });
    const low = B.trends(S.bar, t).filter(r => r.low); if (low.length) L.push({ cls: 'shift', tag: 'Stock', text: 'Running low: ' + low.slice(0, 5).map(r => B.label(r.x)).join(', ') + (low.length > 5 ? ' and ' + (low.length - 5) + ' more' : '') + '.' });
    return L;
  };
  const _vr = viewRooms;
  window.viewRooms = function () { const L = S.priv || S.xrv === 'cal' ? [] : twinsToTurn();
    return (L.length ? '<div class="card" id="xTwins"><h3>Rooms with one bed are full</h3><p class="sub">Change these free twin rooms to one bed:</p><div class="row">' + L.slice(0, 8).map(r => canAct() ? '<button class="btn ghost" data-a="swap" data-no="' + r.no + '">Room ' + rl(r.no) + '</button>' : '<b>Room ' + rl(r.no) + '</b>').join('') + '</div></div>' : '') + _vr(); };
  const _rr = runRules;
  window.runRules = function (a) { const x = _rr(a); try { ens(); const L = S.user && canAct() ? twinsToTurn() : [], day = HEasy.iso(now()); if (L.length && S.twinMsg !== day) { S.twinMsg = day; tg('🛏 ' + twinText(L)); save(); } } catch (e) { /* never stops the rules */ } return x; };

  /* ---------- Sheets, taps and forms ---------- */
  const SH = { 'b-sell': sellSheet, 'b-pack': packSheet, 'b-packedit': packEdit, 'b-pay': paySheet, 'b-item': itemSheet, 'b-new': newSheet, 'b-prices': priceSheet };
  const _rs = renderSheet;
  window.renderSheet = function () { const k = S.sheet && S.sheet.kind; if (!SH[k]) return _rs(); ens(); const el = q('#sheet'); el.innerHTML = SH[k](); el.hidden = false; el.scrollTop = 0; document.body.classList.add('sheet-open'); if (q('#bankBox', el)) syncPay(!!(q('#b_rc') || {}).checked); const h = q('#sh-title', el); if (h) h.focus({ preventScroll: true }); };
  const back = no => { if (no) { S.sheet = { no: no, mode: '' }; renderSheet(); } else closeSheet(); render(); };
  function resum() { const el = q('#b_sum'); if (!el) return; const L = picked(), p = S.sheet.kind === 'b-pack' ? S.bar.packs.find(x => x.uid === S.sheet.id) : null, u = q('#b_room').value; el.textContent = birr(round2(sum(L) + (p ? packPrice(p, byUid(u)) : 0))); }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-bar]'); if (!el || !S.user) return; const a = el.dataset.bar, id = el.dataset.id, b = el.dataset.b; ens();
    if (a === 'more' || a === 'less') { V.n[id] = Math.max(0, Math.min(99, (V.n[id] || 0) + (a === 'more' ? 1 : -1))); q('#bn_' + id).textContent = V.n[id]; return resum(); }
    const room0 = S.sheet && S.sheet.no;
    if (a === 'item') openX('b-item', { id: id });
    else if (a === 'packs') { V.t = 'pack'; V.b = b; S.xsvc = 'bar'; S.view = 'svc'; closeSheet(); render(); window.scrollTo(0, 0); }
    else if (!canAct()) return;
    else if (a === 'sell') { V.n = {}; openX('b-sell', { b: b, back: room0 }); }
    else if (a === 'book') { V.n = {}; openX('b-pack', { id: id, b: V.b && byUid(V.b) && byUid(V.b).status === 'active' ? V.b : '' }); }
    else if (a === 'pay') openX('b-pay', { b: b, back: room0 });
    else if (a === 'ready') { const s = S.bar.sales.find(x => x.uid === id); s.ready = now(); logIt(S.user.name, 'Room ' + rl(s.room) + ' is ready for ' + s.name); save(); render(); toast('Marked as ready.'); }
    else if (a === 'void') { const s = S.bar.sales.find(x => x.uid === id); if (!s || s.rno || (s.paid && !adminCanChange()) || !confirm(I18N.t('Cancel this and put the items back in the stock?'))) return; s.void = { at: now(), by: S.user.name }; logIt(S.user.name, 'Cancelled for room ' + rl(s.room) + ': ' + B.what(s) + ', ' + birr(s.amount) + (s.paid ? ' (it was paid, money given back)' : '')); if (s.paid) tg('↩️ ' + S.user.name + ' cancelled a paid sale, room ' + rl(s.room) + ': ' + B.what(s) + ', ' + birr(B.take(s))); save(); if (S.sheet) renderSheet(); render(); toast('Cancelled.'); }
    else if (!mayPrice()) return;
    else if (a === 'prices') openX('b-prices'); else if (a === 'newitem') openX('b-new'); else if (a === 'packedit') openX('b-packedit', { id: id });
    else if (a === 'itemoff') { const x = item(id); x.off = 1; logIt(S.user.name, 'Took off the drinks list: ' + B.label(x)); save(); back(); }
    else if (a === 'packdel') { const p = S.bar.packs.find(x => x.uid === id); p.off = 1; logIt(S.user.name, 'Took off the package list: ' + p.name); save(); back(); }
  });
  document.addEventListener('change', e => { const x = e.target;
    if (x.name === 'b_view') { V.t = x.value; render(); } else if (x.name === 'b_cat') { V.cat = x.value; document.querySelectorAll('#b_items .bitem').forEach(d => { d.hidden = d.dataset.c !== V.cat; }); }
    else if (x.id === 'b_now') q('#b_paybox').hidden = !x.checked; else if (x.id === 'b_room') resum(); if (/^(b_rc|b_now)$/.test(x.id) || (x.name && /^(method|account|tacct)$/.test(x.name) && q('#b_rc'))) syncPay(q('#b_rc').checked); });
  document.addEventListener('submit', e => {
    const f = e.target; if (!/^bar[A-Z]/.test(f.id || '')) return; e.preventDefault(); e.stopImmediatePropagation(); if (!canAct()) return; ens();
    const err = L => showErrors(L, f), t = now(), me = S.user.name, bk = S.sheet.back;
    if (f.id === 'barSell' || f.id === 'barPack') {
      const b = byUid(q('#b_room').value), L = picked(), p = f.id === 'barPack' ? S.bar.packs.find(x => x.uid === S.sheet.id) : null, es = [], rc = q('#b_rc').checked, payNow = q('#b_now').checked, how = readPay();
      if (!b) es.push('Choose the room.'); if (!p && !L.length) es.push('Choose what the guest takes.');
      const lines = p ? incl(p).map(x => ({ i: x.uid, n: B.label(x), c: x.cat, q: 1, p: 0, k: x.cost || 0 })).concat(L) : L; es.push.apply(es, short(lines)); if (payNow) es.push.apply(es, payErrors(how));
      let when = null; if (p) { const d = HEasy.day(q('#b_day').value), m = /^(\d\d):(\d\d)$/.exec(q('#b_time').value); if (!d || !m) es.push('Choose the day and the time.'); else when = at(d, +m[1], +m[2]); }
      if (es.length) return err(es);
      const s = { uid: uidNew(), at: t, b: b.uid, room: b.roomNo, guest: guestName(b), kind: p ? 'pack' : 'drink', name: p ? p.name : '', lines: lines, amount: round2(sum(L) + (p ? packPrice(p, b) : 0)), receipt: rc, by: me, paid: null }; if (p) { s.for = when; s.note = q('#b_note').value.trim(); }
      if (payNow) settle([s], how, me, t); S.bar.sales.push(s); logIt(me, 'Room ' + rl(b.roomNo) + ': ' + B.what(s) + ', ' + birr(s.amount) + (s.paid ? ', paid' : ', to pay')); if (p) tg('🎉 ' + p.name + ' · room ' + rl(b.roomNo) + ' · ready ' + fmtDay(when) + ' ' + fmtTime(when) + (s.note ? '\n' + s.note : '')); V.n = {}; V.b = ''; save(); back(bk); toast('Saved.');
    } else if (f.id === 'barPay') { const b = byUid(S.sheet.b), L = mine(b).filter(s => !s.paid), how = readPay(), es = payErrors(how); if (es.length) return err(es); L.forEach(s => { s.receipt = q('#b_rc').checked; }); settle(L, how, me, t); logIt(me, 'Took ' + birr(L.reduce((a, s) => a + B.take(s), 0)) + ' for drinks and packages, room ' + rl(b.roomNo)); save(); back(bk); toast('Payment recorded.');
    } else if (f.id === 'barMove') { const x = item(S.sheet.id), n = num(q('#bm_q').value), w = q('input[name=b_mv]:checked').value; if (q('#bm_q').value.trim() === '' || !Number.isInteger(n) || n < 0 || (n === 0 && w !== 'count')) return err(['Write how many, in whole numbers.']); const had = B.left(S.bar)[x.uid], d = w === 'in' ? n : w === 'lost' ? -n : round2(n - had); S.bar.moves.push({ uid: uidNew(), at: t, item: x.uid, q: d, why: w, by: me }); logIt(me, B.label(x) + ': ' + (w === 'in' ? n + ' delivered' : w === 'lost' ? n + ' broken or expired' : 'counted ' + n + (B.counted(S.bar, x.uid) && d && had ? ' (the app had ' + had + ')' : ''))); save(); renderSheet(); render(); toast('Saved.');
    } else if (!mayPrice()) return;
    else if (f.id === 'barPrices') { const es = [], ch = []; f.querySelectorAll('[data-pr]').forEach(i => { const v = num(i.value), x = item(i.dataset.pr); if (!(v >= 0)) es.push('Check the price of ' + B.label(x) + '.'); else if (v !== (x.price || 0)) ch.push([x, round2(v)]); }); if (es.length) return err(es); ch.forEach(c => { c[0].price = c[1]; }); if (ch.length) { logIt(me, 'Changed drink prices: ' + ch.map(c => B.label(c[0]) + ' ' + birr(c[1])).join(', ').slice(0, 300)); save(); } back(); toast('Prices saved.');
    } else if (f.id === 'barItem') { const name = q('#bi_name').value.trim(), v = ['price', 'cost', 'min'].map(k => num(q('#bi_' + k).value)), es = []; if (!name) es.push('Write the name.'); if (v.some(n => !(n >= 0))) es.push('Check the numbers.'); if (es.length) return err(es); let x = S.sheet.id && item(S.sheet.id); if (!x) { x = { uid: uidNew() }; S.bar.items.push(x); } Object.assign(x, { name: name, size: q('#bi_size').value.trim(), cat: q('#bi_cat').value, price: round2(v[0]), cost: round2(v[1]), min: v[2] }); logIt(me, 'Drinks list: ' + B.label(x) + ', ' + birr(x.price)); save(); back(); toast('Saved.');
    } else if (f.id === 'barPackEdit') { const name = q('#bp_name').value.trim(), pr = num(q('#bp_price').value), su = num(q('#bp_suite').value), es = []; if (!name) es.push('Write the name.'); if (!(pr >= 0) || !(su >= 0)) es.push('Check the numbers.'); if (es.length) return err(es); let p = S.bar.packs.find(x => x.uid === S.sheet.id); if (!p) { p = { uid: uidNew() }; S.bar.packs.push(p); } Object.assign(p, { name: name, text: q('#bp_text').value.trim(), price: round2(pr), suite: round2(su), inc: Array.from(f.querySelectorAll('[name=bp_inc]:checked')).map(x => x.value) }); logIt(me, 'Package ' + name + ': ' + birr(p.price)); save(); back(); toast('Saved.'); }
  });
  /* check-out waits for this money too */
  document.addEventListener('submit', e => { if (e.target.id !== 'outForm') return; const b = activeBooking(S.sheet && S.sheet.no); if (b && owed(b) > 0) { e.stopImmediatePropagation(); e.preventDefault(); showErrors(['Take ' + birr(owed(b)) + ' for drinks and packages first (in the room, under “Drinks and packages”).'], e.target); } }, true);
  /* examples for practice */
  const _bp = buildPractice;
  window.buildPractice = function () { _bp(); S.bar = B.fresh(); const t = now(), P = { water: 40, soft: 50, beer: 120, wine: 900, spirit: 350, snack: 80, decor: 500 }; S.bar.items.forEach((x, i) => { x.price = P[x.cat]; x.cost = Math.round(P[x.cat] * 0.6); S.bar.moves.push({ uid: 'pm' + i, at: addDays(t, -40), item: x.uid, q: x.min * 3 + 12, why: 'in', by: 'Practice' }); }); S.bar.packs.forEach((p, i) => { p.price = 2500 + i * 500; p.suite = p.price + 1000; });
    const b = stays()[0]; if (b) [0, 5, 12, 15, 12, 0, 33].forEach((k, i) => { const x = S.bar.items[k]; S.bar.sales.push({ uid: 'ps' + i, at: addDays(t, -i * 4), b: i ? 'old' : b.uid, room: b.roomNo, guest: guestName(b), kind: 'drink', name: '', lines: [{ i: x.uid, n: B.label(x), c: x.cat, q: 4 + i, p: x.price, k: x.cost }], amount: x.price * (4 + i), receipt: i % 2 === 1, by: 'Practice', paid: i ? { at: addDays(t, -i * 4), how: 'cash', by: 'Practice', take: x.price * (4 + i), vat: 0 } : null }); }); };
  const css = document.createElement('style');
  css.textContent = '.bitem{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--line)}.bitem[hidden]{display:none}.bitem .bi{min-width:0}.bitem small{display:block;color:var(--ink2);font-size:14px}.step{display:flex;align-items:center;gap:6px;flex:none}.step b{min-width:26px;text-align:center;font-size:18px}.step button{width:46px;height:46px;border-radius:10px;border:1.5px solid var(--line);background:var(--paper);color:var(--ink);font-size:24px;line-height:1}.bprice{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--line)}.bprice input{width:112px;flex:none;min-height:46px;text-align:right}label.f textarea{display:block;width:100%;min-height:72px;border:1px solid var(--line);border-radius:8px;padding:10px;font:inherit;background:var(--surface);color:var(--ink)}#sheet a.btn{text-decoration:none}.warnt{color:var(--warn)}.lrow{padding:10px 0;border-bottom:1px solid var(--line)}.lrow:last-child{border-bottom:0}.lbls{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}';
  document.head.appendChild(css);
  window.HBarRec = { owed: owed, twinsToTurn: twinsToTurn };
})();
