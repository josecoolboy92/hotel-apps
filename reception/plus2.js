/* Reception 1.7: stay times and staffing set by the owner, a watch on abuse of the stay rules (check-outs just before a
   charge, short stays that leave early, room checks that do not match the system), the damage price list, waivers and
   "pay later" that need the manager's or owner's approval, money owed by guests, and the hotel's emergency contacts.
   Loaded after plus.js; it adds to the screens through the main script's own functions. */
(function () {
  'use strict';
  const q = (s, r) => (r || document).querySelector(s);
  ['damages', 'damageLog', 'waivers', 'debts', 'spots', 'contacts', 'priceLock', 'linenPer'].forEach(k => { if (KEEP.indexOf(k) < 0) KEEP.push(k); });
  const tg = text => { if (!window.PRACTICE && NET.user) return rpc('tg_report', { p_user: NET.user, p_pin: NET.pin, p_text: text }).catch(() => null); return Promise.resolve(null); };
  const num = v => Number(String(v == null ? '' : v).replace(/[, ]/g, ''));
  const D = x => x instanceof Date ? x : new Date(x && x.$d !== undefined ? x.$d : x);
  const whenTxt = x => fmtDay(D(x)) + ', ' + fmtTime(D(x));
  const MIN = 60000;
  const sheetHead = (title, sub) => '<div class="sheet-in" role="dialog" aria-modal="true" aria-labelledby="sh-title"><div class="sheet-head"><div><h2 id="sh-title" tabindex="-1">' + title + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div><button class="btn ghost" data-a="close">Close</button></div>';
  function openX(kind, extra) { S.sheet = Object.assign({ kind: kind }, extra || {}); renderSheet(); }
  function backToRoom(no) { if (no) { S.sheet = { no: no, mode: '' }; renderSheet(); } else closeSheet(); render(); }
  const byUid = uid => S.bookings.find(b => b.uid === uid);

  /* ---------- Damage price list: starting estimates for Addis Ababa, late 2026 (about 160 birr to the US dollar).
     The owner and the manager change them as prices move. ---------- */
  const DAMAGES0 = [
    ['Door glass', 2500], ['Window glass', 3000], ['Mirror', 3500], ['Bed sheet', 1800], ['Stained bed sheets (cleaning)', 600],
    ['Pillow', 1500], ['Pillow cover', 500], ['Duvet or blanket', 4500], ['Mattress', 18000], ['Mattress protector', 2500],
    ['Towel', 900], ['Bath mat', 600], ['Slippers (pair)', 250], ['Rug or carpet', 6000], ['Curtain', 3500], ['Chair', 4500], ['Table', 7000],
    ['TV remote', 1200], ['TV (32 inch)', 28000], ['Kettle', 2500], ['Hair dryer', 3000],
    ['Toilet seat', 2500], ['Toilet (whole)', 15000], ['Sink or basin', 6000], ['Tap', 1800], ['Shower head', 2000], ['Water heater (boiler)', 22000],
    ['Light fixture', 2000], ['Light bulb', 250], ['Light switch or socket', 450], ['Kitchen cabinet door', 6000], ['Wardrobe door', 5000],
    ['Door lock', 3000], ['Lost key', 800], ['Wall damage (repair and paint)', 5000], ['Extra cleaning (blood, vomit or excrement)', 1500], ['Smoking in the room', 2000]];
  function ensure() {
    if (!Array.isArray(S.damages) || !S.damages.length) S.damages = DAMAGES0.map((x, i) => ({ id: 'd' + (i + 1), name: x[0], price: x[1] }));
    ['damageLog', 'waivers', 'debts', 'spots'].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
    if (!Array.isArray(S.contacts)) S.contacts = [{ uid: 'c-owner', name: 'Owner', phone: '' }, { uid: 'c-manager', name: 'Manager', phone: '' }];
    if (!S.damages.some(d => d.name === 'Lost key')) S.damages.push({ id: 'dk', name: 'Lost key', price: 800 });
  }
  ensure();
  const dmg = id => S.damages.find(d => d.id === id);

  /* Penalties at check-out come from the price list. The amount is filled in and cannot be typed over;
     "Something else" lets reception write it and set the amount, for the owner to review. */
  window.penaltyRows = function () {
    ensure();
    const opts = S.damages.slice().sort((a, b) => a.name.localeCompare(b.name)).map(d => '<option value="' + d.id + '">' + esc(d.name) + ' (' + birr(d.price) + ')</option>').join('');
    let h = '';
    for (let i = 1; i <= 3; i++) {
      h += '<div id="pen' + i + '"' + (i > 1 ? ' hidden' : '') + '><label class="f">' + (i === 1 ? 'Damage or loss' : 'Damage or loss, number ' + i) + '<select id="pk' + i + '"><option value="">None</option>' + opts + '<option value="other">Something else (write it)</option></select></label>' +
        '<div id="pal' + i + '" hidden><label class="f" id="pol' + i + '" hidden>What was it?<input id="po' + i + '" autocomplete="off" maxlength="80"></label>' +
        '<div class="xpair"><label class="f">How many<input id="pq' + i + '" inputmode="numeric" autocomplete="off" value="1"></label><label class="f">Penalty in birr<input id="pv' + i + '" inputmode="numeric" autocomplete="off" readonly></label></div></div></div>';
    }
    return h + '<div class="stack" id="penMoreBox" hidden><button class="btn ghost" type="button" data-a="penmore">Add another penalty</button></div>';
  };
  window.readPenalties = function () {
    const out = [];
    for (let i = 1; i <= 3; i++) {
      const k = field('pk' + i); if (!k || q('#pen' + i).hidden) continue;
      if (k === 'other') { out.push({ what: field('po' + i) || 'Other damage', amount: num(field('pv' + i)), other: true }); continue; }
      const d = dmg(k), n = Math.max(1, Math.floor(num(field('pq' + i))) || 1);
      if (d) out.push({ what: d.name === 'Lost key' ? 'Lost key' : d.name + (n > 1 ? ' × ' + n : ''), amount: round2(d.price * n) });
    }
    return out;
  };
  function penSync(i) {
    const k = field('pk' + i), other = k === 'other', d = dmg(k), pv = q('#pv' + i), pq = q('#pq' + i);
    if (!pv) return;
    q('#pol' + i).hidden = !other; pv.readOnly = !other; pq.closest('label').hidden = other || (d && d.name === 'Lost key');
    if (d) { const n = Math.max(1, Math.floor(num(pq.value)) || 1); pv.value = String(round2(d.price * n)); }
    else if (!other) pv.value = '';
  }
  document.addEventListener('change', e => { const m = /^p[kq](\d)$/.exec(e.target.id || ''); if (m) penSync(+m[1]); }, true);
  document.addEventListener('input', e => { const m = /^pq(\d)$/.exec(e.target.id || ''); if (m) { penSync(+m[1]); if (q('#outForm')) updateOutForm(); } }, true);
  const _coForm = checkoutForm;
  window.checkoutForm = function (r, t) { return _coForm(r, t).replace('You set the amount. The owner reviews every penalty later.', 'Prices come from the hotel’s damage price list. Choose “Something else” only for things not on the list. The owner reviews every penalty.'); };

  function damageCard() {
    const can = adminCanChange(), L = S.damages.slice().sort((a, b) => a.name.localeCompare(b.name));
    let h = '<form id="xDmgForm" class="card" novalidate><h3>Damage price list</h3><div class="err" role="alert" hidden></div><p class="sub" style="margin-bottom:8px">Reception charges these at check-out and cannot change them. The starting prices are estimates for Addis Ababa; set them to what things cost you. Every change is logged.</p>' +
      '<div class="xdmg">' + L.map(d => '<label class="xdrow"><span>' + esc(d.name) + '</span><input id="xdp_' + d.id + '" inputmode="numeric" autocomplete="off" value="' + d.price + '" aria-label="' + esc(d.name) + ', price in birr"' + (can ? '' : ' disabled') + '>' +
        (can && d.name !== 'Lost key' ? '<button type="button" class="linkbtn" data-a="x-dmgdel" data-u="' + d.id + '" aria-label="Remove ' + esc(d.name) + '">Remove</button>' : '<i></i>') + '</label>').join('') + '</div>';
    if (can) h += '<div class="xpair" style="margin-top:10px"><label class="f">New item<input id="xd_new" autocomplete="off" maxlength="60" placeholder="For example: Balcony door"></label><label class="f">Price in birr<input id="xd_newp" inputmode="numeric" autocomplete="off"></label></div>' +
      '<button class="btn wide" type="submit">Save the price list</button>';
    const lg = S.damageLog.slice(-8).reverse();
    if (lg.length) h += '<h3 style="margin-top:14px">Recent changes</h3>' + lg.map(x => '<div class="logline">' + esc(x.text) + '<small>' + esc(x.by) + ', ' + whenTxt(x.at) + '</small></div>').join('');
    return h + '</form>';
  }

  /* ---------- Prices with and without a receipt, and who may change prices ---------- */
  function receiptPriceCard() {
    const ks = Object.keys(TYPES), add = vatAdding();
    let h = '<div class="card" id="xRcPrice"><h3>With and without a receipt</h3><p class="sub" style="margin-bottom:8px">' + (add ? 'The price sheet is the price without a receipt. A guest who wants a receipt pays 15% VAT on top.' : 'The price sheet is the price with or without a receipt: VAT is inside it.') + ' The owner chooses this under VAT.</p>' +
      '<div class="scroll" tabindex="0"><table class="t"><tr><th>Room type</th><th class="n">No receipt</th><th class="n">With receipt</th></tr>' +
      ks.map(k => '<tr><td>' + TYPES[k].name + '</td><td class="n">' + birr(TYPES[k].night) + '</td><td class="n">' + birr(withVat(TYPES[k].night, true)) + '</td></tr>').join('') + '</table></div>';
    if (isOwner()) h += '<fieldset style="margin-top:12px"><legend>Who may change room prices</legend><label class="check"><input type="radio" name="x_plock" value=""' + (S.priceLock ? '' : ' checked') + '>The owner and the manager</label>' +
      '<label class="check"><input type="radio" name="x_plock" value="owner"' + (S.priceLock ? ' checked' : '') + '>Only the owner</label></fieldset>';
    else if (S.priceLock) h += '<p class="note warn" style="margin-top:10px">The owner has set room prices to “only the owner”.</p>';
    return h + '</div>';
  }
  document.addEventListener('submit', e => {
    if (e.target.id === 'priceForm' && S.priceLock && !mayDo('prices')) { e.preventDefault(); e.stopImmediatePropagation(); showErrors(['Only the owner can change room prices.'], e.target); }
  }, true);

  /* ---------- Stay times and staffing ---------- */
  const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const mm = v => { const x = /^(\d{1,2}):(\d{2})$/.exec(String(v || '').trim()); return x && +x[1] < 24 && +x[2] < 60 ? +x[1] * 60 + +x[2] : NaN; };
  const TFIELDS = [['dayStart', 'The hotel day starts', 'Before this, a new booking belongs to last night.'], ['exit', 'Exit time for night guests', ''], ['noon', 'Free extra time ends', 'After this the next day is charged.'],
    ['shortEnd', 'Short stays end', 'No new short stays after this.'], ['lateFrom', 'Late short stays start', 'A short stay booked from this time on…'], ['lateTo', '…may stay until', '']];
  function timesCard() {
    const x = Object.assign({}, TIMES0, S.times || {}), own = mayDo('times') && adminCanChange(), dis = own ? '' : ' disabled';
    let h = '<form id="xTimesForm" class="card" novalidate><h3>Stay times</h3><div class="err" role="alert" hidden></div><p class="sub" style="margin-bottom:8px">' + (own ? 'Only you can change these.' : 'Only the owner can change these.') + ' Times are on the international clock. Bookings already made keep their end time; charges for staying late use the new times.</p>' +
      TFIELDS.map(f => '<label class="f">' + f[1] + '<input type="time" id="xt_' + f[0] + '" value="' + hm(x[f[0]]) + '"' + dis + '><small>' + TE(x[f[0]]) + ' on the Ethiopian clock' + (f[2] ? '. ' + f[2] : '') + '</small></label>').join('') +
      '<label class="f">Longest short stay, in hours<input id="xt_shortMax" inputmode="numeric" value="' + x.shortMax + '"' + dis + '><small>0 means a short stay runs to the end time, however early it starts.</small></label>' +
      '<label class="check"><input type="checkbox" id="xt_none"' + (x.noon === x.exit ? ' checked' : '') + dis + '><span>No free extra time for night guests<small class="sub" style="display:block">The next day is charged right after the exit time.</small></span></label>' +
      '<label class="f">Extra minutes for short stays<input id="xt_shortGrace" inputmode="numeric" value="' + x.shortGrace + '"' + dis + '><small>0 means none: the full day is charged as soon as the short stay ends.</small></label>' +
      '<label class="f">Minutes for cleaning a room<input id="xt_clean" inputmode="numeric" value="' + x.clean + '"' + dis + '></label>';
    if (own) h += '<div class="row"><button class="btn" type="submit">Save the times</button><button class="btn ghost" type="button" data-a="x-times0">Back to the usual times</button></div>';
    return h + '</form>';
  }
  function staffCard() {
    const own = mayDo('times') && adminCanChange(), v = S.staffing || 'two', dis = own ? '' : ' disabled';
    return '<div class="card" id="xStaff"><h3>Reception staffing</h3><p class="sub" style="margin-bottom:8px">' + (own ? 'How many receptionists work at the desk.' : 'Set by the owner.') + '</p>' +
      [['two', 'Two receptionists take turns', 'When one taps “Done for the day”, the other is put on shift.'], ['ra', 'Only ' + userName('ra') + ' works', 'The same person is put back on the schedule after each shift.'], ['rb', 'Only ' + userName('rb') + ' works', 'The same person is put back on the schedule after each shift.']]
        .map(o => '<label class="check"><input type="radio" name="x_staff" value="' + o[0] + '"' + (v === o[0] ? ' checked' : '') + dis + '><span>' + o[1] + '<small class="sub" style="display:block">' + o[2] + '</small></span></label>').join('') +
      '<p class="note plain" style="margin-top:8px">If a receptionist also does manager work, give them the manager password and let them sign in as the Manager for that work. One account never holds two jobs, so the records always show who did what.</p></div>';
  }

  /* ---------- The watch: patterns that can hide an unrecorded guest ---------- */
  const JIT_MIN = 20, EARLY_MIN = 90;
  function stayEnd(b) { return b.stay === 'short' ? new Date(+D(b.limitAt) + SHORT_GRACE * MIN) : noonOf(D(b.exitAt)); }
  function flagStay(b) {
    if (b.status !== 'closed' || !b.outAt) return '';
    const out = D(b.outAt), cut = stayEnd(b), left = (cut - out) / MIN;
    if (b.stay === 'short' && !b.converted && left >= EARLY_MIN) return 'early';
    if (left >= 0 && left <= JIT_MIN && (b.stay === 'short' || sameDay(out, D(b.exitAt)))) return 'jit';
    return '';
  }
  function watchData(days) {
    const t = now(), from = new Date(t - days * 1440 * MIN), staff = {};
    const who = n => staff[n] || (staff[n] = { out: 0, jit: 0, early: 0, cancel: 0, refunds: 0, waivers: 0, pens: 0 });
    const closed = S.bookings.filter(b => b.status === 'closed' && b.outAt && D(b.outAt) >= from);
    const jit = [], early = [];
    closed.forEach(b => { const f = flagStay(b), n = b.outBy || b.who || 'Unknown'; who(n).out++; if (f === 'jit') { who(n).jit++; jit.push(b); } if (f === 'early') { who(n).early++; early.push(b); } });
    S.bookings.filter(b => b.status === 'cancelled' && b.outAt && D(b.outAt) >= from).forEach(b => who(b.cancelBy || b.who || 'Unknown').cancel++);
    S.tx.filter(p => p.amount < 0 && D(p.at) >= from && p.who && p.who !== 'System').forEach(p => { who(p.who).refunds = round2(who(p.who).refunds - p.amount); });
    S.waivers.filter(x => D(x.at) >= from).forEach(x => who(x.askedBy).waivers++);
    (S.penalties || []).filter(p => D(p.at) >= from).forEach(p => who(p.by).pens++);
    const over = S.bookings.filter(b => b.status === 'active' && !b.tentative && t > D(b.exitAt)).map(b => ({ b: b, m: Math.round((t - D(b.exitAt)) / MIN) }));
    return { staff: staff, jit: jit, early: early, over: over };
  }
  function watchCard() {
    const w = watchData(30), names = Object.keys(w.staff).filter(n => !/^(Owner|Manager|System)$/.test(n));
    const line = (b, txt) => '<div class="logline">Room ' + rl(b.roomNo) + ': ' + esc(guestName(b)) + ' · ' + txt + '<small>Checked out ' + whenTxt(b.outAt) + ' by ' + esc(b.outBy || '—') + '</small></div>';
    let h = '<div class="card" id="xWatch"><h3>Watch</h3><p class="sub">The last 30 days. None of this proves anything by itself; it shows where to look. A room that is sold again without a booking usually shows up as a check-out just before a charge, a short stay that “left early”, linen that does not match the stays (in the Costs app), or a room check that does not match.</p>';
    h += '<h3 class="pg2">Past the exit time now</h3>' + (w.over.length ? '<p class="sub">' + w.over.length + (w.over.length === 1 ? ' guest is' : ' guests are') + ' past the exit time, in the free extra time until ' + TT(NOON_MIN) + ': rooms ' + w.over.map(o => rl(o.b.roomNo)).join(', ') + '. After that the app charges them. If a room check finds one of these rooms empty but not checked out, ask why.</p>' : '<p class="sub">Nobody.</p>');
    h += '<h3 class="pg2">Checked out within ' + JIT_MIN + ' minutes of a charge</h3>' + (w.jit.length ? w.jit.slice(-12).reverse().map(b => line(b, (Math.round((stayEnd(b) - D(b.outAt)) / MIN)) + ' min before ' + (b.stay === 'short' ? 'the short-stay end' : TT(NOON_MIN)))).join('') : '<p class="sub">None.</p>');
    h += '<h3 class="pg2">Short stays that left ' + EARLY_MIN + '+ minutes early</h3>' + (w.early.length ? w.early.slice(-12).reverse().map(b => line(b, Math.round((D(b.limitAt) - D(b.outAt)) / MIN) + ' min before the end, ' + (S.bookings.some(x => x !== b && x.roomNo === b.roomNo && D(x.inAt) >= D(b.outAt) && D(x.inAt) < D(b.limitAt)) ? 'room sold again' : 'room then empty'))).join('') : '<p class="sub">None.</p>');
    h += '<h3 class="pg2">By receptionist</h3>' + (names.length ? '<div class="scroll" tabindex="0"><table class="t"><tr><th>Who</th><th class="n">Check-outs</th><th class="n">Just before a charge</th><th class="n">Short stays left early</th><th class="n">Cancelled</th><th class="n">Refunded</th><th class="n">Waivers asked</th></tr>' +
      names.map(n => { const s = w.staff[n]; return '<tr><td>' + esc(n) + '</td><td class="n">' + s.out + '</td><td class="n">' + s.jit + (s.out >= 5 && s.jit / s.out > 0.25 ? ' ⚠' : '') + '</td><td class="n">' + s.early + '</td><td class="n">' + s.cancel + '</td><td class="n">' + birr(s.refunds) + '</td><td class="n">' + s.waivers + '</td></tr>'; }).join('') + '</table></div><p class="sub" style="margin-top:6px">⚠ More than a quarter of check-outs happen just before a charge.</p>' : '<p class="sub">No check-outs yet.</p>');
    return h + '</div>';
  }

  /* ---------- Room checks: the owner or manager looks into rooms and the app compares with what it shows ---------- */
  const FOUND = [['', 'Not checked'], ['empty', 'Empty and clean'], ['guest', 'Guest or belongings inside'], ['used', 'Used, not cleaned'], ['cleaning', 'Being cleaned']];
  function sysState(r) { return activeBooking(r.no) ? 'occ' : r.cleanSince ? 'clean' : r.status === 'out' ? 'out' : 'free'; }
  const SYS = { occ: 'a guest staying', clean: 'being cleaned', out: 'out of order', free: 'empty' };
  function lastOut(no) { const L = S.bookings.filter(b => b.roomNo === no && b.outAt && b.status === 'closed').map(b => D(b.outAt)).sort((a, b) => b - a); return L[0] || null; }
  function judge(r, found, t) {
    const s = sysState(r), lo = lastOut(r.no);
    if (found === 'guest' && s !== 'occ') return { level: 'bad', text: 'Someone is in the room, but the app shows it ' + SYS[s] + '.' };
    if (found === 'used' && s === 'free' && (!lo || t - lo > 3 * 60 * MIN)) return { level: 'bad', text: 'The room was used, but no stay ended in the last 3 hours' + (lo ? ' (last check-out ' + whenTxt(lo) + ')' : '') + '.' };
    if (found === 'cleaning' && s === 'free' && (!lo || t - lo > 2 * 60 * MIN)) return { level: 'warn', text: 'Being cleaned, but no stay ended in the last 2 hours.' };
    if (found === 'empty' && s === 'occ') return { level: 'info', text: 'Looks empty, but a guest is booked (they may be out).' };
    return { level: 'ok', text: '' };
  }
  function spotCard() {
    const t = now(), recent = S.spots.slice(-6).reverse();
    let h = '<form id="xSpotForm" class="card" novalidate><h3>Room check</h3><div class="err" role="alert" hidden></div><p class="sub" style="margin-bottom:8px">Walk the floors, or look into a few rooms without warning. Mark only the rooms you looked into. Anything that does not match the app goes to Telegram at once.</p>' +
      '<div class="xspots">' + S.rooms.map(r => '<label class="xspot"><span><b>' + rl(r.no) + '</b><small>' + SYS[sysState(r)] + '</small></span><select id="xs_' + r.no + '" aria-label="Room ' + rl(r.no) + '">' + FOUND.map(f => '<option value="' + f[0] + '">' + f[1] + '</option>').join('') + '</select></label>').join('') + '</div>' +
      '<label class="f" style="margin-top:10px">Note<input id="xs_note" autocomplete="off" maxlength="200" placeholder="Optional"></label><button class="btn wide" type="submit">Save the room check</button></form>';
    if (recent.length) h += '<div class="card" id="xSpots"><h3>Recent room checks</h3>' + recent.map(x => { const bad = x.rows.filter(r => r.level === 'bad' || r.level === 'warn');
      return '<div class="logline"><b>' + x.rows.length + (x.rows.length === 1 ? ' room' : ' rooms') + '</b>, ' + (bad.length ? '<span class="xbad">' + bad.length + ' not matching</span>' : 'all match') + '<small>' + esc(x.by) + ', ' + whenTxt(x.at) + (x.onShift ? ' · on shift: ' + esc(x.onShift) : '') + '</small>' +
        bad.map(r => '<small>Room ' + rl(r.no) + ': ' + esc(r.text) + '</small>').join('') + (x.note ? '<small>' + esc(x.note) + '</small>' : '') + '</div>'; }).join('') + '</div>';
    return h;
  }

  /* ---------- Emergency and hotel contacts ---------- */
  function contactsCard() {
    const can = adminCanChange(), L = S.contacts.concat([{ name: '', phone: '' }, { name: '', phone: '' }]).slice(0, 8);
    return '<form id="xConForm" class="card" novalidate><h3>Hotel contacts for emergencies</h3><div class="err" role="alert" hidden></div><p class="sub" style="margin-bottom:8px">Every worker sees these under Menu, “Help and emergency”, next to the national emergency numbers. Add the owner’s and the manager’s numbers, and anyone else to call: security, an electrician, a plumber.</p>' +
      L.map((c, i) => '<div class="xpair"><label class="f">Name<input id="xcn_' + i + '" autocomplete="off" maxlength="40" value="' + esc(c.name) + '"' + (can ? '' : ' disabled') + '></label><label class="f">Phone<input id="xcp_' + i + '" type="tel" inputmode="tel" autocomplete="off" maxlength="20" value="' + esc(c.phone) + '"' + (can ? '' : ' disabled') + '></label></div>').join('') +
      (can ? '<button class="btn wide" type="submit">Save the contacts</button>' : '') + '</form>';
  }
  function cacheContacts() { try { localStorage.setItem('hotel-contacts', JSON.stringify((S.contacts || []).filter(c => c.phone))); } catch (e) { /* fine */ } }

  /* ---------- Waivers and "pay later": asked by reception, approved by the manager or the owner ---------- */
  const WK = { waive: 'Waive', later: 'Pay later' };
  function wvFor(b) { return S.waivers.filter(x => x.bookingUid === b.uid); }
  function waiverCard(b) {
    const L = wvFor(b), d = due(b);
    let h = '<div class="card" id="xWvCard"><h3>Waive or pay later</h3><p class="sub">Only the manager or the owner can let a guest off part of the bill, or let them pay the rest later. Every step is logged.</p>';
    if (L.length) h += L.map(x => '<div class="logline">' + WK[x.kind] + ': ' + birr(x.amount) + ' — ' + esc(x.reason) + '<small>' + (x.status === 'waiting' ? 'Waiting for approval. Asked by ' + esc(x.askedBy) : x.status === 'approved' ? 'Approved by ' + esc(x.decidedBy) + ', ' + whenTxt(x.decidedAt) : 'Refused by ' + esc(x.decidedBy)) + '</small>' +
      (x.status === 'waiting' && adminCanChange() ? '<div class="row" style="margin-top:6px"><button class="btn" data-a="x-wvok" data-u="' + x.uid + '">Approve</button><button class="btn ghost" data-a="x-wvno" data-u="' + x.uid + '">Refuse</button></div>' : '') + '</div>').join('');
    if (canAct()) h += d > 0 ? '<div class="row" style="margin-top:8px"><button class="btn ghost" data-a="x-wvask" data-b="' + b.uid + '">' + (adminCanChange() ? 'Waive or pay later' : 'Ask for approval') + '</button></div>' : '<p class="sub" style="margin-top:6px">Nothing is owed right now.</p>';
    return h + '</div>';
  }
  function wvSheet() {
    const b = byUid(S.sheet.b); if (!b) return sheetHead('Waive or pay later') + '<p class="note plain">This stay has ended.</p></div>';
    const d = due(b);
    return sheetHead(adminCanChange() ? 'Waive or pay later' : 'Ask to waive or pay later', 'Room ' + rl(b.roomNo) + ', ' + esc(guestName(b)) + '. Owes ' + birr(d) + '.') +
      '<form id="xWvForm" class="card" novalidate><div class="err" role="alert" hidden></div><div class="seg" role="group" aria-label="What is asked"><label><input type="radio" name="xw_kind" value="waive" checked><span>Waive part of the bill</span></label><label><input type="radio" name="xw_kind" value="later"><span>Pay the rest later</span></label></div>' +
      '<label class="f">Amount in birr<input id="xw_amt" inputmode="numeric" autocomplete="off"><small>At most ' + birr(d) + '.</small></label><label class="f">Why?<input id="xw_why" autocomplete="off" maxlength="160"></label>' +
      '<div id="xw_laterbox" hidden><label class="f">Guest’s phone<input id="xw_phone" type="tel" inputmode="tel" autocomplete="off" value="' + esc((b.guest && b.guest.phone) || '') + '"></label><label class="f">Will pay by<input id="xw_by" type="date"></label></div>' +
      '<button class="btn wide" type="submit">' + (adminCanChange() ? 'Approve and apply' : 'Send for approval') + '</button></form></div>';
  }
  function applyWaiver(x, by) {
    const b = byUid(x.bookingUid), t = now();
    if (!b || b.status !== 'active') { toast('This stay has ended, so it cannot be applied.'); return false; }
    if (x.amount > due(b) + 0.001) { toast('The guest now owes ' + birr(due(b)) + ', less than ' + birr(x.amount) + '. Ask again with the right amount.'); return false; }
    x.status = 'approved'; x.decidedBy = by; x.decidedAt = t;
    b.charges.push({ label: (x.kind === 'waive' ? 'Waived' : 'To pay later') + ' (approved by ' + by + '): ' + x.reason, amount: -x.amount, at: t, waiver: x.kind });
    if (x.kind === 'later') S.debts.push({ uid: uidNew(), at: t, bookingUid: b.uid, roomNo: b.roomNo, guest: guestName(b), phone: x.phone || '', payBy: x.payBy || '', amount: x.amount, left: x.amount, approvedBy: by, askedBy: x.askedBy, pays: [] });
    logIt(by, (x.kind === 'waive' ? 'Waived ' : 'Let the guest pay later: ') + birr(x.amount) + ' for room ' + rl(b.roomNo) + ' (asked by ' + x.askedBy + '): ' + x.reason, t);
    tg((x.kind === 'waive' ? '✅ Waived ' : '⏳ Pay later: ') + birr(x.amount) + ', room ' + rl(b.roomNo) + ', ' + guestName(b) + '. Asked by ' + x.askedBy + ', approved by ' + by + '. Reason: ' + x.reason);
    return true;
  }
  function wvAdminCard() {
    const w = S.waivers.filter(x => x.status === 'waiting'), done = S.waivers.filter(x => x.status !== 'waiting').slice(-8).reverse();
    let h = '<div class="card" id="xWvAdmin"><h3>Waivers and pay later</h3>' + (w.length ? w.map(x => '<div class="logline">Room ' + rl(x.roomNo) + ' · ' + WK[x.kind] + ' ' + birr(x.amount) + ' — ' + esc(x.reason) + '<small>Asked by ' + esc(x.askedBy) + ', ' + whenTxt(x.at) + '</small>' +
      (adminCanChange() ? '<div class="row" style="margin-top:6px"><button class="btn" data-a="x-wvok" data-u="' + x.uid + '">Approve</button><button class="btn ghost" data-a="x-wvno" data-u="' + x.uid + '">Refuse</button></div>' : '') + '</div>').join('') : '<p class="sub">Nothing waiting.</p>');
    if (done.length) h += '<h3 class="pg2">Decided</h3>' + done.map(x => '<div class="logline">Room ' + rl(x.roomNo) + ' · ' + WK[x.kind] + ' ' + birr(x.amount) + ' — ' + esc(x.reason) + '<small>Asked by ' + esc(x.askedBy) + '. ' + (x.status === 'approved' ? 'Approved' : 'Refused') + ' by ' + esc(x.decidedBy) + ', ' + whenTxt(x.decidedAt) + '</small></div>').join('');
    return h + '</div>';
  }
  function debtsCard() {
    const open = S.debts.filter(x => x.left > 0.001).sort((a, b) => HEasy.byDate(a.payBy, b.payBy)), t = now();
    if (!open.length && !isAdmin()) return '';
    let h = '<div class="card" id="xDebts"><h3>Money owed by guests</h3>' + (open.length ? '<p class="sub">Approved “pay later”. Record the money when the guest brings it; it counts in the shift report and the cash count.</p>' +
      open.map(x => { return '<div class="duerow">' + HEasy.badge(x.payBy, t) + '<div class="dx"><b><span>' + esc(x.guest) + '</span><span>' + birr(x.left) + '</span></b>' + HEasy.pill(x.payBy, t) + '<small>Room ' + esc(rl(x.roomNo)) + '. ' + (x.phone ? '<a href="tel:' + esc(x.phone) + '">' + esc(x.phone) + '</a> · ' : '') + 'approved by ' + esc(x.approvedBy) + ', ' + whenTxt(x.at) + '</small>' +
          (canAct() ? '<div class="row" style="margin-top:6px"><button class="btn ghost" data-a="x-debtpay" data-u="' + x.uid + '">Record a payment</button></div>' : '') + '</div></div>'; }).join('') : '<p class="sub">Nobody owes the hotel money.</p>');
    return h + '</div>';
  }
  function debtSheet() {
    const x = S.debts.find(d => d.uid === S.sheet.u);
    if (!x) return sheetHead('Record a payment') + '</div>';
    return sheetHead('Record a payment', esc(x.guest) + ' owes ' + birr(x.left) + '.') + '<form id="xDebtForm" class="card" novalidate><div class="err" role="alert" hidden></div><label class="f">Amount in birr<input id="xb_amt" inputmode="numeric" autocomplete="off" value="' + x.left + '"></label>' +
      '<fieldset><legend>How the guest pays</legend>' + payFields() + '</fieldset><button class="btn wide" type="submit">Record the payment</button></form></div>';
  }

  /* ---------- Hooks into the main script ---------- */
  const _co = checkOut;
  window.checkOut = function (r, how, pens) {
    const b = activeBooking(r.no), res = _co(r, how, pens);
    if (b) { b.outBy = S.user.name; const f = flagStay(b); if (f) b.flag = f; }
    return res;
  };
  const _cancel = cancelBooking;
  window.cancelBooking = function (r, reason) { const b = activeBooking(r.no), res = _cancel(r, reason); if (b) b.cancelBy = S.user.name; return res; };

  if (!ADMIN_TABS.some(x => x[0] === 'rules')) ADMIN_TABS.splice(1, 0, ['rules', 'Rules & watch', 'Stay times, staffing, the watch on the stay rules, room checks and emergency contacts.']);
  const _admin = viewAdmin;
  window.viewAdmin = function () {
    ensure();
    let h = _admin();
    if (S.atab === 'rules') h = h.replace(/undefined$/, '') + watchCard() + spotCard() + fold('xtimes', 'Stay times', timesCard()) + fold('xstaff', 'Reception staffing', staffCard()) + fold('xcon', 'Hotel contacts for emergencies', contactsCard());
    else if (S.atab === 'prices') { h += fold('xrc', 'With and without a receipt', receiptPriceCard()) + fold('xdmg', 'Damage price list', damageCard()); if (S.priceLock && !mayDo('prices')) h = h.replace(/(<input id="p_[a-z_]+_[ns]"[^>]*?)>/g, (m, a) => /disabled/.test(a) ? m : a + ' disabled>'); }
    else if (S.atab === 'money') h += wvAdminCard() + debtsCard();
    return h;
  };
  const _occ = occupiedCard;
  window.occupiedCard = function (r, t) { ensure(); const h = _occ(r, t), b = activeBooking(r.no); return b && !S.priv ? h + waiverCard(b) : h; };
  const _rep = viewReport;
  window.viewReport = function () { ensure(); return _rep() + (S.priv ? '' : debtsCard()); };
  const _sheet = renderSheet;
  window.renderSheet = function () {
    const k = S.sheet && S.sheet.kind, V = { 'x-wv': wvSheet, 'x-debt': debtSheet };
    if (!V[k]) return _sheet();
    const el = q('#sheet'); el.innerHTML = V[k](); el.hidden = false; el.scrollTop = 0; document.body.classList.add('sheet-open');
    if (k === 'x-debt') syncPay(false);
    const hh = q('#sh-title', el); if (hh) hh.focus({ preventScroll: true });
  };
  const _menu = headerMenu;
  window.headerMenu = function (items) { return _menu('<button class="mi" data-a="help-open">Help and emergency</button>' + items); };
  const _login = viewLogin;
  window.viewLogin = function () { return _login() + '<div class="stack" style="margin-top:14px"><button class="btn ghost" data-a="help-open">Emergency numbers</button></div>'; };
  if (!S.user) { try { renderMain(); } catch (e) { /* drawn on the next render */ } }

  /* Data for the shared help sheet */
  window.HELP_CFG = {
    contacts: () => { ensure(); cacheContacts(); return S.contacts.filter(c => c.phone); },
    signedIn: () => !!(S.user && NET.user),
    send: async (text) => { logIt(S.user.name, 'Sent a red flag: ' + text); save(); return tg('\u{1F6A8} RED FLAG from ' + S.user.name + '\n' + text); },
    shift: () => (S.shift ? userName(S.shift.by) : '')
  };

  document.addEventListener('change', e => {
    const n = e.target.name;
    if (n === 'xw_kind') { const b = q('#xw_laterbox'); if (b) b.hidden = e.target.value !== 'later'; }
    else if (n === 'x_plock' && isOwner()) { S.priceLock = e.target.value; logIt(S.user.name, S.priceLock ? 'Room prices can now be changed only by the owner' : 'Room prices can be changed by the owner and the manager'); save(); render(); }
    else if (n === 'x_staff' && mayDo('times') && adminCanChange()) {
      const v = e.target.value; S.staffing = v === 'two' ? '' : v;
      if (S.staffing && !S.shift) S.scheduled = S.staffing;
      logIt(S.user.name, v === 'two' ? 'Reception staffing: two receptionists take turns' : 'Reception staffing: only ' + userName(v) + ' works'); save(); render(); toast('Saved.');
    }
    else if (e.target.dataset && e.target.dataset.pay) { /* nothing */ }
  });
  document.addEventListener('input', e => { if (e.target.closest && e.target.closest('#xDebtForm')) syncPay(false); });

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a^="x-"]'); if (!el) return;
    const a = el.dataset.a, u = el.dataset.u; ensure();
    if (a === 'x-wvask') openX('x-wv', { b: el.dataset.b, back: byUid(el.dataset.b) && byUid(el.dataset.b).roomNo });
    else if ((a === 'x-wvok' || a === 'x-wvno') && adminCanChange()) {
      const x = S.waivers.find(w => w.uid === u); if (!x || x.status !== 'waiting') return;
      if (a === 'x-wvok') { if (!applyWaiver(x, S.user.name)) return; toast('Approved and applied.'); }
      else { x.status = 'refused'; x.decidedBy = S.user.name; x.decidedAt = now(); logIt(S.user.name, 'Refused: ' + WK[x.kind].toLowerCase() + ' ' + birr(x.amount) + ' for room ' + rl(x.roomNo)); toast('Refused.'); }
      save(); if (S.sheet && S.sheet.no) renderSheet(); render();
    }
    else if (a === 'x-debtpay') openX('x-debt', { u: u });
    else if (a === 'x-times0' && mayDo('times')) { S.times = null; applyTimes(); logIt(S.user.name, 'Set the stay times back to the usual times'); save(); render(); toast('Back to the usual times.'); }
    else if (a === 'x-dmgdel' && adminCanChange()) { const d = dmg(u); if (!d || d.name === 'Lost key') return; S.damages = S.damages.filter(x => x.id !== u); S.damageLog.push({ uid: uidNew(), at: now(), by: S.user.name, text: 'Removed ' + d.name + ' (' + birr(d.price) + ')' }); logIt(S.user.name, 'Removed ' + d.name + ' from the damage price list'); save(); render(); }
  });

  document.addEventListener('submit', async e => {
    const f = e.target, id = f.id;
    if (!/^x(Times|Dmg|Spot|Con|Wv|Debt)Form$/.test(id)) return;
    e.preventDefault(); e.stopImmediatePropagation(); ensure();
    const err = list => showErrors(list, f), t = now(), me = S.user.name;
    if (id === 'xTimesForm') {
      if (!(mayDo('times') && adminCanChange())) return;
      const x = {}; TFIELDS.forEach(k => { x[k[0]] = mm(q('#xt_' + k[0]).value); }); x.shortMax = num(q('#xt_shortMax').value); x.clean = num(q('#xt_clean').value); x.shortGrace = num(q('#xt_shortGrace').value); if (q('#xt_none').checked) x.noon = x.exit;
      const es = timesErrors(x); if (es.length) return err(es);
      const old = Object.assign({}, TIMES0, S.times || {}), ch = Object.keys(x).filter(k => x[k] !== old[k]);
      if (!ch.length) { toast('Nothing changed.'); return; }
      S.times = x; applyTimes();
      const nm = { dayStart: 'day start', exit: 'exit', noon: 'free extra time', shortEnd: 'short-stay end', lateFrom: 'late short stays from', lateTo: 'late short stays to', shortMax: 'longest short stay', clean: 'cleaning time', shortGrace: 'extra time for short stays' };
      const txt = ch.map(k => nm[k] + ' ' + (k === 'shortMax' ? old[k] + 'h → ' + x[k] + 'h' : k === 'clean' || k === 'shortGrace' ? old[k] + ' → ' + x[k] + ' min' : TT(old[k]) + ' → ' + TT(x[k]))).join(', ');
      logIt(me, 'Changed the stay times: ' + txt); tg('\u{1F552} The owner changed the stay times: ' + txt); save(); render(); toast('Saved. The new times apply from now on.');
    } else if (id === 'xDmgForm') {
      if (!adminCanChange()) return;
      const es = [], ch = [];
      S.damages.forEach(d => { const el = q('#xdp_' + d.id); if (!el) return; const v = num(el.value); if (!(v > 0) || !Number.isFinite(v)) es.push(d.name + ': enter a price above 0.'); else if (v !== d.price) ch.push([d, v]); });
      const nn = q('#xd_new').value.trim(), np = num(q('#xd_newp').value);
      if (nn && !(np > 0)) es.push('Enter the price for ' + nn + '.');
      if (nn && S.damages.some(d => d.name.toLowerCase() === nn.toLowerCase())) es.push(nn + ' is already on the list.');
      if (es.length) return err(es);
      ch.forEach(c => { S.damageLog.push({ uid: uidNew(), at: t, by: me, text: c[0].name + ': ' + birr(c[0].price) + ' → ' + birr(c[1]) }); c[0].price = c[1]; });
      if (nn) { S.damages.push({ id: 'u' + Date.now().toString(36), name: nn, price: np }); S.damageLog.push({ uid: uidNew(), at: t, by: me, text: 'Added ' + nn + ' (' + birr(np) + ')' }); }
      if (S.damageLog.length > 300) S.damageLog.splice(0, S.damageLog.length - 300);
      if (!ch.length && !nn) { toast('Nothing changed.'); return; }
      logIt(me, 'Changed the damage price list (' + (ch.length + (nn ? 1 : 0)) + ' changes)'); save(); render(); toast('Price list saved.');
    } else if (id === 'xSpotForm') {
      if (!isAdmin()) return;
      const rows = []; S.rooms.forEach(r => { const v = q('#xs_' + r.no).value; if (v) { const j = judge(r, v, t); rows.push({ no: r.no, found: v, sys: sysState(r), level: j.level, text: j.text }); } });
      if (!rows.length) return err(['Mark at least one room you looked into.']);
      const x = { uid: uidNew(), at: t, by: me, rows: rows, note: q('#xs_note').value.trim(), onShift: S.shift ? userName(S.shift.by) : '' };
      S.spots.push(x); if (S.spots.length > 200) S.spots.splice(0, S.spots.length - 200);
      const bad = rows.filter(r => r.level === 'bad' || r.level === 'warn');
      logIt(me, 'Room check: ' + rows.length + ' rooms, ' + (bad.length ? bad.length + ' not matching' : 'all match'));
      if (bad.length) tg('\u{1F6A9} Room check by ' + me + ' does not match the app' + (x.onShift ? ' (on shift: ' + x.onShift + ')' : '') + ':\n' + bad.map(r => 'Room ' + rl(r.no) + ': ' + r.text).join('\n') + (x.note ? '\nNote: ' + x.note : ''));
      save(); render(); toast(bad.length ? bad.length + (bad.length === 1 ? ' room does' : ' rooms do') + ' not match. Sent to Telegram.' : 'All rooms match the app.');
    } else if (id === 'xConForm') {
      if (!adminCanChange()) return;
      const L = [], es = [];
      for (let i = 0; i < 8; i++) { const n = q('#xcn_' + i), p = q('#xcp_' + i); if (!n) continue; const nv = n.value.trim(), pv = p.value.trim();
        if (!nv && !pv) continue; if (!nv) es.push('Give a name for ' + pv + '.'); else if (pv && !/^[+\d][\d\s-]{2,19}$/.test(pv)) es.push(nv + ': the phone number looks wrong.'); L.push({ uid: (S.contacts[L.length] && S.contacts[L.length].uid) || uidNew(), name: nv, phone: pv }); }
      if (es.length) return err(es);
      S.contacts = L; cacheContacts(); logIt(me, 'Changed the hotel contacts for emergencies'); save(); render(); toast('Contacts saved.');
    } else if (id === 'xWvForm') {
      const b = byUid(S.sheet.b), kind = (q('input[name="xw_kind"]:checked') || {}).value || 'waive', amt = num(q('#xw_amt').value), why = q('#xw_why').value.trim(), es = [];
      if (!b || b.status !== 'active') return err(['This stay has ended.']);
      if (!(amt > 0) || !Number.isFinite(amt)) es.push('Enter the amount.'); else if (amt > due(b) + 0.001) es.push('The guest owes only ' + birr(due(b)) + '.');
      if (!why) es.push('Say why.');
      const phone = kind === 'later' ? q('#xw_phone').value.trim() : '', by = kind === 'later' ? q('#xw_by').value : '';
      if (kind === 'later' && phone.replace(/\D/g, '').length < 9) es.push('Enter the guest’s phone number, so the hotel can reach them.');
      if (kind === 'later' && !HEasy.day(by)) es.push('Choose the day the guest will pay.');
      if (S.waivers.some(x => x.bookingUid === b.uid && x.status === 'waiting')) es.push('A request for this guest is already waiting.');
      if (es.length) return err(es);
      const x = { uid: uidNew(), at: t, bookingUid: b.uid, roomNo: b.roomNo, guest: guestName(b), kind: kind, amount: amt, reason: why, phone: phone, payBy: by, askedBy: me, status: 'waiting' };
      S.waivers.push(x);
      if (adminCanChange()) { if (!applyWaiver(x, me)) { S.waivers.pop(); return err(['It could not be applied.']); } toast('Applied.'); }
      else { logIt(me, 'Asked to ' + (kind === 'waive' ? 'waive ' : 'let the guest pay later: ') + birr(amt) + ' for room ' + rl(b.roomNo) + ': ' + why);
        tg('\u{1F4DD} ' + me + ' asks: ' + WK[kind].toLowerCase() + ' ' + birr(amt) + ', room ' + rl(b.roomNo) + ', ' + guestName(b) + '. Reason: ' + why + '. Approve in Reception (the room, or Admin, Receipts & approvals).'); toast('Sent to the manager and the owner.'); }
      save(); backToRoom(S.sheet.back);
    } else if (id === 'xDebtForm') {
      const x = S.debts.find(d => d.uid === S.sheet.u), b = x && byUid(x.bookingUid), amt = num(q('#xb_amt').value), how = readPay(), es = payErrors(how);
      if (!x || !b) return err(['This record is gone.']);
      if (!canAct()) es.push('Start work first.');
      if (!(amt > 0) || !Number.isFinite(amt)) es.push('Enter the amount.'); else if (amt > x.left + 0.001) es.push('The guest owes only ' + birr(x.left) + '.');
      if (es.length) return err(es);
      b.charges.push({ label: 'Paid what was owed', amount: amt, at: t });
      const p = pay(b, amt, Object.assign({}, how, { receipt: lastReceipt(b) }), t, me);
      x.left = round2(x.left - amt); x.pays.push({ at: t, amount: amt, by: me, method: how.method, pay: p.id });
      logIt(me, 'Took ' + birr(amt) + ' owed by ' + x.guest + ' (room ' + rl(x.roomNo) + ')' + (x.left > 0 ? ', ' + birr(x.left) + ' still owed' : ', paid in full'));
      tg('\u{1F4B0} ' + x.guest + ' paid ' + birr(amt) + ' of what they owed' + (x.left > 0 ? '. Still owes ' + birr(x.left) + '.' : '. Paid in full.') + ' Taken by ' + me + '.');
      save(); closeSheet(); render(); toast('Payment recorded.');
    }
  }, true);

  const css = document.createElement('style');
  css.textContent = '.xpair{display:grid;grid-template-columns:1fr 1fr;gap:8px}.xpair .f{margin-bottom:8px}' +
    '.xdmg{display:grid;gap:4px}.xdrow{display:grid;grid-template-columns:1fr 96px auto;gap:8px;align-items:center;padding:4px 0;border-bottom:1px solid var(--line)}.xdrow span{font-size:15px}.xdrow input{min-height:40px;border:1px solid var(--line);border-radius:8px;padding:0 8px;text-align:right;font:inherit;background:var(--surface);color:var(--ink);width:100%}' +
    '.xspots{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.xspot{display:flex;flex-direction:column;gap:4px;border:1px solid var(--line);border-radius:8px;padding:6px;background:var(--surface)}.xspot span{display:flex;justify-content:space-between;gap:6px;align-items:baseline}.xspot small{color:var(--ink2);font-size:12px}.xspot select{min-height:40px;width:100%;border-radius:6px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font:inherit;font-size:14px}' +
    '.xdrow .linkbtn{color:var(--ink)}.xbad{color:#fff;background:#B3261E;border-radius:6px;padding:0 6px;font-size:13px}';
  document.head.appendChild(css);
  window.RECEPTION_PLUS2 = { flagStay: flagStay, judge: judge, watchData: watchData, applyWaiver: applyWaiver };
})();
