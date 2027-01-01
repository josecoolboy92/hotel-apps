/* Reception 2.11: bookings ahead (from the website or by phone), the guest book with search, texts to guests, and benefits for guests who come back.
   S.resv holds the bookings ahead. What the hotel knows about a guest (likes, birthday, no messages) and the benefits are kept by the server. */
(function () {
  'use strict';
  const q = (s, r) => (r || document).querySelector(s), v = id => (q('#' + id) ? q('#' + id).value.trim() : '');
  const D = x => x instanceof Date ? x : new Date(x && x.$d !== undefined ? x.$d : x);
  if (KEEP.indexOf('resv') < 0) KEEP.push('resv');
  const ens = () => { if (!Array.isArray(S.resv)) S.resv = []; return S.resv; }; ens();
  const ph9 = p => String(p || '').replace(/\D/g, '').slice(-9), intl = p => { const d = String(p || '').replace(/\D/g, ''); return /^0\d{9}$/.test(d) ? '251' + d.slice(1) : /^[79]\d{8}$/.test(d) ? '251' + d : d; };
  const today = () => isoDay(now()), addI = (d, n) => isoDay(new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5)), nn = (a, z) => Math.round((Date.parse(z) - Date.parse(a)) / 864e5);
  const dtx = d => /^\d{4}-\d\d-\d\d$/.test(d || '') ? fmtDay(new Date(d + 'T00:00:00Z')) : String(d || ''), tn = k => (TYPES[k] ? TYPES[k].name : k || '');
  const nm = x => [x.first, x.father, x.grand].filter(Boolean).join(' ') || x.name || '';
  const nights = n => n + (n === 1 ? ' night' : ' nights');
  const G = { asks: [], at: 0, kind: 'search', q: '', rows: null, busy: false, note: '', perks: (() => { try { return JSON.parse(localStorage.getItem('hotel-perks') || 'null'); } catch (e) { return null; } })() || { on: false, every: 5, pct: 10, from: 3, list: [] }, cur: null, seen: {} };
  const setPerks = p => { if (!p) return; G.perks = p; try { localStorage.setItem('hotel-perks', JSON.stringify(p)); } catch (e) { /* asked again */ } };
  const auth = a => Object.assign({ p_user: NET.user, p_pin: NET.pin }, a || {});
  const head = (t, sub) => '<div class="sheet-in" role="dialog" aria-modal="true" aria-labelledby="sh-title"><div class="sheet-head"><div><h2 id="sh-title" tabindex="-1">' + t + '</h2>' + (sub ? '<p class="sub" data-notr>' + sub + '</p>' : '') + '</div><button class="btn ghost" data-a="close">Close</button></div>';
  const open = (k, x) => { S.sheet = Object.assign({ kind: k }, x || {}); renderSheet(); };
  const phone = () => (S.rcpt && S.rcpt.ok && S.rcpt.ok.f && S.rcpt.ok.f.phone) || '', hotel = am => (IDENT && IDENT.name) || (am ? 'ሆቴላችን' : 'our hotel');
  const ETM = ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን'], ETE = ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miyazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'];
  const dam = d => { const m = /^(\w+) (\d+)/.exec(toEth(new Date(d + 'T12:00:00Z')).text), i = m ? ETE.indexOf(m[1]) : -1; return i < 0 ? d : ETM[i] + ' ' + m[2]; };

  /* ================= Website bookings waiting for reception ================= */
  const fresh = () => G.asks.filter(r => r.kind === 'booking' && r.status === 'new' && !ens().some(x => x.reqId === String(r.id)));
  async function load(force) {
    if (!S.user || !NET.user || window.PRACTICE || (!force && Date.now() - G.at < 175000)) return; G.at = Date.now();
    try { const r = await rpc('list_requests', auth()); if (!r || !r.ok) return;
      const had = fresh().map(x => x.id); G.asks = r.requests || [];
      /* accepted here while the connection was bad: the website is told now */
      G.asks.filter(x => x.kind === 'booking' && x.status === 'new' && ens().some(y => y.reqId === String(x.id))).forEach(x => rpc('set_request_status', auth({ p_id: x.id, p_status: 'done' })).catch(() => {}));
      const now_ = fresh(); if (now_.length !== had.length) { const nw = now_.filter(x => had.indexOf(x.id) < 0); if (nw.length && !S.priv) { toast('New website booking: ' + nw[0].name); try { if (ringsHere()) beep(); } catch (e) { /* no sound */ } } if (S.user && !S.sheet && !typingInMain()) { refreshMain(); renderTabs(); } }
    } catch (e) { G.at = Date.now() - 120000; }
  }
  const _op = APP.onPoll; APP.onPoll = function () { if (_op) _op(); load(); };
  const _ra = APP.refresh; APP.refresh = function () { _ra(); load(); };

  /* ================= How many rooms of a type are still free, day by day ================= */
  function freeOn(type, from, to, skip) {
    let min = 99; const rooms = S.rooms.filter(r => r.type === type && r.status !== 'out').map(r => r.no);
    const B = S.bookings.filter(b => b.status === 'active').map(b => [b.roomNo, isoDay(D(b.inAt)), isoDay(D(b.exitAt))]), R = ens().filter(x => x.status === 'booked' && x.type === type && x.uid !== skip), W = fresh().filter(r => (r.info || {}).type === type && 'w' + r.id !== skip);
    for (let d = from, i = 0; d < to && i < 62; d = addI(d, 1), i++) {
      const busy = rooms.filter(n => B.some(b => b[0] === n && b[1] <= d && b[2] > d)).length;
      min = Math.min(min, rooms.length - busy - R.filter(x => x.from <= d && x.to > d).length - W.filter(r => r.info.from <= d && r.info.to > d).length);
    }
    return min === 99 ? rooms.length : min;
  }
  const coming = () => ens().filter(x => x.status === 'booked').sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
  const payTx = x => x.paid ? 'Paid ' + birr(x.paid) + (x.how === 'telebirr' ? ' by Telebirr' : ' by bank transfer') + (x.ref ? ', ' + x.ref : '') : 'Pays on arrival';

  /* ================= Alerts ================= */
  const _sa = svcAlerts;
  window.svcAlerts = function (t) {
    const L = _sa(t), d = isoDay(t); fresh().forEach(r => L.push({ cls: 'occ', tag: 'Website', text: 'New website booking: ' + r.name + ', ' + tn((r.info || {}).type) + ', ' + dtx((r.info || {}).from) + '. Open Rooms, Bookings.' }));
    coming().forEach(x => { if (x.from === d) L.push({ cls: 'occ', tag: 'Today', text: nm(x) + ' arrives today' + (x.arrive ? ' around ' + x.arrive : '') + ': ' + tn(x.type) + '.' }); else if (x.from < d) L.push({ cls: 'occ', tag: 'Late', text: nm(x) + ' was booked for ' + dtx(x.from) + ' and has not come. Call them, or mark it under Bookings.' }); });
    return L;
  };

  /* ================= Page: Bookings ================= */
  function webCard(r) {
    const i = r.info || {}, left = TYPES[i.type] ? freeOn(i.type, i.from, i.to, 'w' + r.id) : 1, past = i.from < today();
    return '<div class="card g-web"><h3>Website booking <span data-notr>' + esc(i.ref || '') + '</span></h3><p><b data-notr>' + esc(r.name) + '</b> · <a href="tel:' + esc(r.phone) + '">' + esc(r.phone) + '</a></p><p>' + tn(i.type) + ', ' + dtx(i.from) + ' to ' + dtx(i.to) + ', ' + nights(nn(i.from, i.to)) + (i.guests ? ', ' + esc(i.guests) + ' guests' : '') + '</p>' + (i.arrive ? '<p class="sub">Arrives around ' + esc(i.arrive) + '</p>' : '') +
      '<p>' + (i.pay === 'arrival' ? 'Pays on arrival' : (i.pay === 'telebirr' ? 'Telebirr' : 'Bank transfer') + (i.paynow ? ' of ' + birr(Number(i.paynow)) : '') + (i.payref ? ', transaction <b data-notr>' + esc(i.payref) + '</b>' : '')) + '</p>' + (i.note ? '<p data-notr>“' + esc(i.note) + '”</p>' : '') +
      (past ? '<p class="note warn">The arrival day has passed.</p>' : left < 1 ? '<p class="note warn">No room of this type is free for all these days. Call the guest and offer another room.</p>' : '<p class="note ok">' + left + (left === 1 ? ' room is free for these days.' : ' rooms are free for these days.') + '</p>') +
      (canAct() ? '<div class="stack"><button class="btn" data-gb="accept" data-u="' + r.id + '">Accept the booking</button><a class="btn ghost" href="tel:' + esc(r.phone) + '">Call</a><button class="btn ghost" data-gb="refuse" data-u="' + r.id + '">Cannot take it</button></div>' : '<p class="sub">The receptionist on shift accepts it.</p>') + '</div>';
  }
  function resCard(x) {
    const d = today(), here = x.from <= d;
    return '<div class="card"><p><b data-notr>' + esc(nm(x)) + '</b>' + (x.ref ? ' <span class="sub" data-notr>' + esc(x.ref) + '</span>' : '') + '<br><a href="tel:' + esc(x.phone) + '">' + esc(x.phone) + '</a></p><p>' + tn(x.type) + ', ' + dtx(x.from) + ' to ' + dtx(x.to) + ', ' + nights(nn(x.from, x.to)) + '</p><p class="sub">' + payTx(x) + '</p>' + (x.note ? '<p data-notr>“' + esc(x.note) + '”</p>' : '') +
      (x.from < d ? '<p class="note warn">Has not come yet.</p>' : '') + (canAct() ? '<div class="stack" style="margin:10px 0 0">' + (here ? '<button class="btn" data-gb="here" data-u="' + x.uid + '">The guest is here: choose a room</button>' : '') +
      '<div class="row" style="margin:0"><button class="btn ghost" data-gb="text" data-t="' + (here ? 'free' : 'confirm') + '" data-r="' + x.uid + '">Text</button><button class="btn ghost" data-gb="cancel" data-u="' + x.uid + '">' + (x.from < d ? 'Did not come' : 'Cancel') + '</button></div></div>' : '') + '</div>';
  }
  function bookingsView() {
    load(); const W = fresh(), L = coming(), d = today(), grp = {}; L.forEach(x => { const k = x.from < d ? 'late' : x.from; (grp[k] = grp[k] || []).push(x); });
    return '<h2 class="pg">Bookings</h2><p class="pgsub">Guests who booked ahead, on the website or by phone.</p>' + (canAct() ? '<button class="btn wide" data-gb="new" style="margin-bottom:12px">New booking by phone</button>' : '') + W.map(webCard).join('') +
      (L.length ? Object.keys(grp).sort((a, b) => a === 'late' ? -1 : b === 'late' ? 1 : a < b ? -1 : 1).map(k => '<h3 class="pg2">' + (k === 'late' ? 'Should have come' : k === d ? 'Today' : k === addI(d, 1) ? 'Tomorrow' : dtx(k)) + '</h3>' + grp[k].map(resCard).join('')).join('') : W.length ? '' : '<p class="note plain top0">No bookings ahead.</p>');
  }

  /* ================= Page: Guests ================= */
  const KINDS = [['search', 'Search'], ['regular', 'Regulars'], ['away', 'Away a while'], ['birthday', 'Birthdays']];
  function local(s) {
    const o = {}, ql = s.toLowerCase(), k = s.replace(/\D/g, '');
    S.bookings.filter(b => b.status !== 'cancelled' && !b.tentative).forEach(b => { const p = ph9((b.guest || {}).phone); if (p.length !== 9) return; const x = o[p] = o[p] || { ph: p, stays: 0, nights: 0, last: 0, here: false }; x.stays++; x.nights += b.nights || 0; if (b.status === 'active') x.here = true;
      if (D(b.inAt).getTime() >= x.last) { x.last = D(b.inAt).getTime(); Object.assign(x, { first: b.guest.first, father: b.guest.father, grand: b.guest.grand, phone: b.guest.phone, note: b.guest.note, type: b.type, room: b.roomNo }); } });
    return Object.keys(o).map(p => o[p]).filter(x => (ql.length >= 3 && nm(x).toLowerCase().indexOf(ql) >= 0) || (k.length >= 6 && x.ph.indexOf(k.slice(-9)) >= 0)).sort((a, b) => b.last - a.last).slice(0, 50);
  }
  async function find(kind, s) {
    if (window.PRACTICE || !NET.user) return { rows: local(s), note: '' };
    try { const r = await rpc('guest_book', auth({ p_kind: kind, p_q: s })); if (r && r.ok) { setPerks(r.perks); return { rows: r.rows || [], note: '' }; } return { rows: [], note: r && r.error === 'short' ? 'Type at least 3 letters of the name, or 6 numbers of the phone.' : 'That did not work. Try again.' }; }
    catch (e) { return { rows: kind === 'search' ? local(s) : [], note: 'No internet: only the stays kept on this phone are shown.' }; }
  }
  async function run() { G.busy = true; render(); const k = G.kind, r = await find(k, G.q); if (k !== G.kind) return; G.rows = r.rows; G.note = r.note; G.busy = false; if (S.view === 'rooms' && S.xrv === 'guests') render(); }
  const nextN = g => g.stays + (g.here ? 0 : 1);
  const bday = b => /^\d\d-\d\d$/.test(b || '') ? fmtDay(new Date('2024-' + b + 'T00:00:00Z')).replace(/^\w+,? /, '') : '';
  function guestCard(g) {
    return '<div class="card"><p><b data-notr>' + esc(nm(g)) + '</b> <span class="g-tag">' + g.stays + (g.stays === 1 ? ' stay' : ' stays') + '</span>' + (g.here ? ' <span class="g-tag on">Here now</span>' : '') + '<br><a href="tel:' + esc(g.phone) + '">' + esc(g.phone) + '</a></p>' +
      '<p class="sub">Last came ' + fmtDay(new Date(g.last)) + (g.type ? ' · Usually ' + tn(g.type).toLowerCase() : '') + (g.spent != null ? ' · ' + birr(g.spent) + ' in all' : '') + '</p>' + (g.likes ? '<p>Likes: <span data-notr>' + esc(g.likes) + '</span></p>' : '') + (g.note ? '<p class="sub">Last note: <span data-notr>' + esc(g.note) + '</span></p>' : '') + (bday(g.birthday) ? '<p class="sub">Birthday: ' + bday(g.birthday) + '</p>' : '') +
      (g.noText ? '<p class="note warn">Asked for no messages.</p>' : g.texted ? '<p class="sub">Last text: ' + fmtDay(new Date(g.texted)) + '</p>' : '') + perkLines(g, false) +
      (canAct() ? '<div class="stack" style="margin:10px 0 0"><button class="btn" data-gb="bookfor" data-p="' + esc(g.ph) + '">Book for them</button><div class="row" style="margin:0"><button class="btn ghost" data-gb="text" data-t="invite" data-p="' + esc(g.ph) + '">Text</button><button class="btn ghost" data-gb="card" data-p="' + esc(g.ph) + '">What they like</button></div></div>' : '') + '</div>';
  }
  function guestsView() {
    const adm = isAdmin(), K = G.kind;
    let h = '<h2 class="pg">Guests</h2><p class="pgsub">Everyone who has stayed here. Find them, book for them by phone or send a text.</p>' + (adm ? '<div class="seg xseg seg4" role="group" aria-label="Which guests">' + KINDS.map(x => '<label><input type="radio" name="g_kind" value="' + x[0] + '"' + (K === x[0] ? ' checked' : '') + '><span>' + x[1] + '</span></label>').join('') + '</div>' : '');
    if (K === 'search') h += '<form id="gFind" class="card" novalidate><label class="f">Name or phone number<input id="g_q" type="search" autocomplete="off" spellcheck="false" value="' + esc(G.q) + '" placeholder="For example Abebe or 0911…"></label><button class="btn wide" type="submit">' + (G.busy ? 'Searching…' : 'Search') + '</button></form>';
    else h += '<p class="sub" style="margin-bottom:10px">' + ({ regular: 'Guests with 2 stays or more, the most loyal first.', away: 'Guests who have not come for 30 days or more. A short text can bring them back.', birthday: 'Birthdays in the next 14 days.' })[K] + '</p>';
    if (G.note) h += '<p class="note warn top0">' + G.note + '</p>';
    h += G.busy ? '<p class="note plain top0">Searching…</p>' : G.rows ? (G.rows.length ? G.rows.map(guestCard).join('') : G.note ? '' : '<p class="note plain top0">No guest found.</p>') : '';
    return h + perksCard();
  }
  const IDEAS = ['Free late exit until 12:00 noon', 'Free coffee or tea every morning', 'A better room when one is free', 'Their usual room kept for them', '3 pieces of laundry free', 'Pick-up from the airport at half price', 'Water and fruit in the room', 'No deposit needed to book'];
  function perksCard() {
    const p = G.perks;
    if (!isAdmin()) return p.on ? '<div class="card"><h3>Benefits for guests who come back</h3>' + perkText(p) + '</div>' : '';
    return '<details class="card"' + (G.perksOpen ? ' open' : '') + ' id="gPk"><summary>Benefits for guests who come back</summary><form id="gPerks" novalidate><p class="sub" style="margin:10px 0">Reception sees them by itself when the phone number of a known guest is typed.</p><div class="err" role="alert" hidden></div><label class="check"><input type="checkbox" id="gp_on"' + (p.on ? ' checked' : '') + '>Use benefits</label>' +
      '<div class="g-two"><label class="f">Every how many stays?<input id="gp_every" inputmode="numeric" value="' + p.every + '"></label><label class="f">Percent off that stay<input id="gp_pct" inputmode="numeric" value="' + p.pct + '"></label></div><p class="hint">For example 5 and 10: the 5th, 10th and 15th stay are 10% cheaper. Write 0 percent for no discount.</p>' +
      '<label class="f">Extras, from which stay on?<input id="gp_from" inputmode="numeric" value="' + p.from + '"></label><label class="f">The extras, one on each line<textarea id="gp_list" rows="4" maxlength="900">' + esc((p.list || []).join('\n')) + '</textarea></label><p class="sub">Tap an idea to add it:</p><div class="g-ideas">' + IDEAS.map(x => '<button type="button" class="btn ghost" data-gb="idea">' + x + '</button>').join('') + '</div><button class="btn wide" type="submit">Save the benefits</button></form></details>';
  }
  const perkText = p => (p.pct ? '<p>Every ' + p.every + 'th stay: ' + p.pct + '% off.</p>' : '') + ((p.list || []).length ? '<p>From stay ' + p.from + ' on:</p><ul class="g-ul">' + p.list.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '');
  const pctFor = g => { const p = G.perks; return g && p.on && p.pct > 0 && nextN(g) % p.every === 0 ? p.pct : 0; };
  function perkLines(g, box) {
    const p = G.perks; if (!p.on || !g) return ''; const n = nextN(g), pc = pctFor(g), ex = n >= p.from && (p.list || []).length;
    if (!pc && !ex) return !box && p.pct && p.every - n % p.every === 1 ? '<p class="sub">The stay after that is ' + p.pct + '% cheaper.</p>' : '';
    return '<div class="note ok g-perk">' + (pc ? '<b>Stay number ' + n + ': ' + pc + '% off.</b>' : '<b>Stay number ' + n + '.</b>') + (ex ? '<ul class="g-ul">' + p.list.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + '</div>';
  }

  /* ================= Texts ================= */
  const TX = {
    invite: ['Invite', (c) => 'Dear ' + c.n + ', thank you for staying at ' + c.h + '. We would be happy to see you again.' + c.perk + ' To book, call us' + c.p + ' or answer this message. If you do not want messages, answer NO.', (c) => 'ውድ ' + c.n + '፣ በ' + c.h + ' ስላረፉ እናመሰግናለን። እንደገና ብናገኝዎት ደስ ይለናል።' + c.perkAm + ' ለመያዝ ይደውሉልን' + c.p + ' ወይም ለዚህ መልእክት ይመልሱ። መልእክት ካልፈለጉ “አይ” ብለው ይመልሱ።'],
    offer: ['Special offer', (c) => 'Dear ' + c.n + ', a special offer for our guests at ' + c.h + ': [write the offer]. To book, call us' + c.p + ' or answer this message. If you do not want messages, answer NO.', (c) => 'ውድ ' + c.n + '፣ ከ' + c.h + ' ለእንግዶቻችን ልዩ ቅናሽ፦ [ቅናሹን ይጻፉ]። ለመያዝ ይደውሉልን' + c.p + ' ወይም ለዚህ መልእክት ይመልሱ። መልእክት ካልፈለጉ “አይ” ብለው ይመልሱ።'],
    birthday: ['Birthday', (c) => 'Dear ' + c.n + ', happy birthday from everyone at ' + c.h + '! If you celebrate with us, we prepare the room for you. Call us' + c.p + '.', (c) => 'ውድ ' + c.n + '፣ ከ' + c.h + ' መልካም ልደት! ከእኛ ጋር ካከበሩ ክፍሉን እናዘጋጅልዎታለን። ይደውሉልን' + c.p + '።'],
    thanks: ['Thank you', (c) => 'Dear ' + c.n + ', thank you for staying at ' + c.h + '. We hope you rested well. For your next stay, just call us' + c.p + ' or answer this message.', (c) => 'ውድ ' + c.n + '፣ በ' + c.h + ' ስላረፉ እናመሰግናለን። ጥሩ እረፍት እንዳደረጉ ተስፋ እናደርጋለን። ለሚቀጥለው ቆይታዎ ይደውሉልን' + c.p + ' ወይም ለዚህ መልእክት ይመልሱ።'],
    confirm: ['Booking confirmed', (c) => 'Dear ' + c.n + ', your booking at ' + c.h + ' is confirmed: ' + c.b + '. ' + c.pay + ' Please bring your ID. Questions or changes: call us' + c.p + '.', (c) => 'ውድ ' + c.n + '፣ በ' + c.h + ' ያስያዙት ክፍል ተረጋግጧል፦ ' + c.bAm + '። ' + c.payAm + ' እባክዎ መታወቂያዎን ይዘው ይምጡ። ለጥያቄ ወይም ለለውጥ ይደውሉልን' + c.p + '።'],
    full: ['No room', (c) => 'Dear ' + c.n + ', we are sorry: the room you asked for at ' + c.h + ' is not free on those days. Call us' + c.p + ' and we find other days or another room. Anything you paid is given back in full.', (c) => 'ውድ ' + c.n + '፣ ይቅርታ፤ በ' + c.h + ' የጠየቁት ክፍል በእነዚያ ቀናት ነፃ አይደለም። ይደውሉልን' + c.p + '፤ ሌላ ቀን ወይም ሌላ ክፍል እንፈልጋለን። የከፈሉት ካለ ሙሉ በሙሉ ይመለሳል።'],
    free: ['Empty text', (c) => 'Dear ' + c.n + ', ', (c) => 'ውድ ' + c.n + '፣ ']
  };
  const PROMO = ['invite', 'offer', 'birthday'];
  function textCtx(s, am) {
    const x = s.r ? ens().find(y => y.uid === s.r) : null, g = s.p ? who(s.p) : null, o = x || g || s.g || {}, p = G.perks, pc = g ? pctFor(g) : 0;
    return { x: x, g: g, phone: o.phone || '', name: nm(o), n: o.first || (o.name || '').split(' ')[0] || 'guest', h: hotel(am), p: phone() ? ' (' + phone() + ')' : '', perk: pc ? ' Your next stay is ' + pc + '% cheaper.' : '', perkAm: pc ? ' የሚቀጥለው ቆይታዎ በ' + pc + '% ቅናሽ ነው።' : '',
      b: x ? tn(x.type) + ', ' + dtx(x.from) + ' to ' + dtx(x.to) + ' (' + nights(nn(x.from, x.to)) + ')' : '', bAm: x ? ((window.AM_DICT || {})[tn(x.type)] || tn(x.type)) + '፣ ከ' + dam(x.from) + ' እስከ ' + dam(x.to) + ' (' + nn(x.from, x.to) + ' ሌሊት)' : '', pay: x && x.paid ? 'We received ' + birr(x.paid) + '.' : 'You pay when you arrive.', payAm: x && x.paid ? Math.round(x.paid).toLocaleString('en-US') + ' ብር ተቀብለናል።' : 'ክፍያው ሲደርሱ ነው።' };
  }
  const who = p => (G.rows || []).concat(G.cur ? [G.cur] : []).find(g => g.ph === p) || G.seen[p] || null;
  function textSheet() {
    const s = S.sheet, lg = s.l || (I18N.lang === 'am' ? 'am' : 'en'), c = textCtx(s, lg === 'am'), no = c.g && c.g.noText, L = Object.keys(TX).filter(k => (k !== 'confirm' || c.x) && (k !== 'full' || s.g) && !(no && PROMO.indexOf(k) >= 0)); if (L.indexOf(s.t) < 0) s.t = 'free'; const tx = s.body != null ? s.body : TX[s.t][lg === 'am' ? 2 : 1](c), n = intl(c.phone);
    return head('Text to the guest', esc(c.name) + ', ' + esc(c.phone)) + (no ? '<p class="note warn top0">This guest asked for no messages. Write only about their own booking.</p>' : '') +
      '<div class="card"><div class="g-ideas" role="group" aria-label="What about">' + L.map(k => '<button type="button" class="btn ' + (k === s.t ? '' : 'ghost') + '" data-gb="tkind" data-k="' + k + '" aria-pressed="' + (k === s.t) + '">' + TX[k][0] + '</button>').join('') + '</div><div class="seg" role="group" aria-label="Language"><label><input type="radio" name="g_lang" value="en"' + (lg === 'en' ? ' checked' : '') + '><span>English</span></label><label><input type="radio" name="g_lang" value="am"' + (lg === 'am' ? ' checked' : '') + '><span data-notr>አማርኛ</span></label></div>' +
      '<label class="f">The message<textarea id="g_msg" rows="7" maxlength="700" data-notr>' + esc(tx) + '</textarea><small>You can change the words.</small></label>' + (n.length > 8 ? '<div class="stack"><a class="btn" id="g_sms" data-gb="sent" href="sms:+' + n + '?body=' + encodeURIComponent(tx) + '">Send by SMS</a><a class="btn ghost" id="g_wa" data-gb="sent" target="_blank" rel="noopener" href="https://wa.me/' + n + '?text=' + encodeURIComponent(tx) + '">Send by WhatsApp</a><button class="btn ghost" type="button" data-gb="copy">Copy the message</button></div><p class="hint">The message opens in this phone’s own app, ready to send. SMS costs what your SIM card charges.</p>' : '<p class="note warn">The phone number is not complete.</p>') + '</div></div>';
  }

  /* ================= Sheets: accept, new booking, the guest is here, what they like ================= */
  function acceptSheet() {
    const r = G.asks.find(x => String(x.id) === S.sheet.u); if (!r) return head('Website booking', '') + '<p class="note plain">This booking was already handled.</p></div>'; const i = r.info || {}, pre = i.pay !== 'arrival';
    return head('Accept the booking', esc(r.name) + ', ' + esc(r.phone)) + '<form id="gAccept" class="card" novalidate><div class="err" role="alert" hidden></div><p>' + tn(i.type) + ', ' + dtx(i.from) + ' to ' + dtx(i.to) + ', ' + nights(nn(i.from, i.to)) + '</p>' + (pre ? '<p class="note warn">Look in the ' + (i.pay === 'telebirr' ? 'first Telebirr' : 'first bank') + ' account for transaction <b data-notr>' + esc(i.payref || '') + '</b> before you accept.</p>' +
      '<label class="f">Amount that came, in birr<input id="ga_amt" inputmode="numeric" autocomplete="off" value="' + esc(i.paynow || '') + '"><small>Write 0 when nothing came yet. The rest is paid on arrival.</small></label><label class="check"><input type="checkbox" id="ga_ok">I saw this amount in the account</label>' : '<p class="sub">The guest pays on arrival.</p>') + '<button class="btn wide" type="submit">Accept and write a text</button></form></div>';
  }
  function newSheet() {
    const g = S.sheet.p ? who(S.sheet.p) : null, d = today(), ty = (g && g.type) || 'standard';
    return head('New booking', g ? esc(nm(g)) : '') + '<form id="gNew" class="card" novalidate><div class="err" role="alert" hidden></div>' + (g ? '' : '') + '<label class="f">Phone number<input id="gn_ph" type="tel" inputmode="tel" autocomplete="off" value="' + esc(g ? g.phone : '') + '"><small>A guest who stayed before is found by their phone number.</small></label><div id="gn_known" aria-live="polite">' + (g ? perkLines(g, true) : '') + '</div>' +
      '<label class="f">Guest’s full name<input id="gn_nm" autocomplete="off" maxlength="80" value="' + esc(g ? nm(g) : '') + '"></label><label class="f">Room type<select id="gn_ty">' + Object.keys(TYPES).map(k => '<option value="' + k + '"' + (k === ty ? ' selected' : '') + '>' + TYPES[k].name + ', ' + birr(TYPES[k].night) + '</option>').join('') + '</select></label>' +
      '<label class="f">Arrives<input id="gn_a" type="date" min="' + d + '" value="' + d + '"></label><label class="f">Leaves<input id="gn_z" type="date" min="' + addI(d, 1) + '" value="' + addI(d, 1) + '"></label><div id="gn_free" aria-live="polite"></div><label class="f">Arrives around<input id="gn_t" type="time"></label>' +
      '<label class="f">Paid ahead, in birr<input id="gn_paid" inputmode="numeric" autocomplete="off" placeholder="0"><small>Only money that is already in the account.</small></label><div id="gn_hb" hidden><div class="seg" role="group" aria-label="How it was paid"><label><input type="radio" name="gn_how" value="bank" checked><span>Bank transfer</span></label><label><input type="radio" name="gn_how" value="telebirr"><span>Telebirr</span></label></div><label class="f">Transfer reference<input id="gn_ref" maxlength="40" autocomplete="off"></label></div>' +
      '<label class="f">Note for staff<input id="gn_note" maxlength="200" autocomplete="off" value="' + esc((g && g.likes) || '') + '"></label><button class="btn wide" type="submit">Save the booking</button></form></div>';
  }
  function hereSheet() {
    const x = ens().find(y => y.uid === S.sheet.u), L = S.rooms.filter(r => r.status !== 'out' && !activeBooking(r.no) && !waitingBooking(r.no)), a = L.filter(r => r.type === x.type), b = L.filter(r => r.type !== x.type).sort((m, n) => TYPES[n.type].night - TYPES[m.type].night);
    const btn = r => '<button class="btn ' + (r.type === x.type ? '' : 'ghost') + '" data-gb="room" data-no="' + r.no + '" data-u="' + x.uid + '">Room ' + rl(r.no) + (r.type === x.type ? '' : ', ' + TYPES[r.type].name + ', ' + birr(priceNow(r.type, now()).night)) + (r.cleanSince ? ', being cleaned' : '') + '</button>';
    return head('Choose a room', esc(nm(x))) + '<div class="card"><h3>' + tn(x.type) + '</h3>' + (a.length ? '<div class="stack">' + a.map(btn).join('') + '</div>' : '<p class="note warn">No room of this type is free now.</p>') + '</div>' + (b.length ? '<details class="card"' + (a.length ? '' : ' open') + '><summary>Another type of room</summary><p class="sub" style="margin:8px 0">The price of the room you choose counts.</p><div class="stack">' + b.map(btn).join('') + '</div></details>' : '') + '</div>';
  }
  function cardSheet() {
    const g = who(S.sheet.p); if (!g) return head('What they like', '') + '</div>'; const b = /^(\d\d)-(\d\d)$/.exec(g.birthday || '') || [];
    return head('What they like', esc(nm(g))) + '<form id="gCard" class="card" novalidate><div class="err" role="alert" hidden></div><label class="f">What this guest likes<textarea id="gc_l" rows="3" maxlength="300">' + esc(g.likes || '') + '</textarea><small>For example: a quiet room, two pillows, macchiato in the morning. Nothing private.</small></label>' +
      '<div class="g-two"><label class="f">Birthday: day<input id="gc_d" inputmode="numeric" maxlength="2" value="' + (b[2] || '') + '"></label><label class="f">Month<select id="gc_m"><option value="">-</option>' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => { const k = String(i + 1).padStart(2, '0'); return '<option value="' + k + '"' + (b[1] === k ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></label></div><p class="hint">Only if the guest told you. The year is not kept.</p>' +
      '<label class="check"><input type="checkbox" id="gc_n"' + (g.noText ? ' checked' : '') + '>This guest does not want messages</label><button class="btn wide" type="submit">Save</button></form></div>';
  }
  const SH = { 'g-accept': acceptSheet, 'g-new': newSheet, 'g-here': hereSheet, 'g-text': textSheet, 'g-card': cardSheet };
  const _rs = renderSheet;
  window.renderSheet = function () {
    const k = S.sheet && S.sheet.kind;
    if (SH[k]) { const el = q('#sheet'), top = S.sheet.keep ? el.scrollTop : 0; S.sheet.keep = false; el.innerHTML = SH[k](); el.hidden = false; el.scrollTop = top; document.body.classList.add('sheet-open'); if (!top) { const h = q('#sh-title', el); if (h) h.focus({ preventScroll: true }); } if (k === 'g-new') newFree(); return; }
    const r = _rs(); fill(); return r;
  };
  function newFree() { const b = q('#gn_free'); if (!b) return; const a = v('gn_a'), z = v('gn_z'), ty = v('gn_ty'); if (!a || !z || z <= a) { b.innerHTML = ''; return; } const n = freeOn(ty, a, z), P = TYPES[ty].night * nn(a, z); b.innerHTML = '<p class="note ' + (n > 0 ? 'ok' : 'warn') + ' top0">' + (n > 0 ? n + (n === 1 ? ' room is free for these days.' : ' rooms are free for these days.') + ' ' + nights(nn(a, z)) + ': ' + birr(P) + '.' : 'No room of this type is free for all these days.') + '</p>'; const h = q('#gn_hb'); if (h) h.hidden = !(num2(v('gn_paid')) > 0); }
  const num2 = s => Number(String(s || '').replace(/[, ]/g, '')) || 0;

  /* ================= In the room's booking form: the booked guest is filled in, benefits and money paid ahead are counted ================= */
  const cur = () => (S.sheet && S.sheet.resv ? ens().find(x => x.uid === S.sheet.resv && x.status === 'booked') : null);
  let filled = '';
  function fill() {
    const f = q('#bookForm'); if (!f) { filled = ''; if (!S.sheet) { G.cur = null; G.curKey = ''; } return; }
    const x = cur(), r = room(S.sheet.no), t = now();
    if (r && !x) { const d = today(), due_ = ens().filter(y => y.status === 'booked' && y.type === r.type && y.from <= d && y.to > d).length, free = S.rooms.filter(y => y.type === r.type && y.status !== 'out' && !activeBooking(y.no) && !waitingBooking(y.no)).length; if (due_ && due_ >= free) f.insertAdjacentHTML('afterbegin', '<p class="note warn top0">' + due_ + (due_ === 1 ? ' guest booked' : ' guests booked') + ' this type of room for tonight and only ' + free + (free === 1 ? ' is' : ' are') + ' free. Sell another type first.</p>'); }
    if (!x || filled === x.uid + r.no) return; filled = x.uid + r.no;
    const p = nm(x).split(/\s+/), set = (i, s) => { const e = q('#' + i); if (e && !e.value) e.value = s || ''; };
    set('f_first', x.first || p[0]); set('f_father', x.father || p[1]); set('f_grand', x.grand || p.slice(2).join(' ')); set('f_phone', x.phone); set('f_note', x.note); const n = q('#f_nights'); if (n) n.value = Math.max(1, Math.min(30, nn(isoDay(t), x.to)));
    f.insertAdjacentHTML('afterbegin', '<p class="note ok top0">Booked ahead: ' + tn(x.type) + ', ' + dtx(x.from) + ' to ' + dtx(x.to) + '. ' + payTx(x) + '.</p>');
    RET.key = ''; retCheck(); know(); updateBookForm();
  }
  const _ret = retShow;
  window.retShow = function () {
    _ret(); const b = q('#retGuest'); if (!b) return; if (G.cur && G.curKey === RET.key) b.insertAdjacentHTML('beforeend', (G.cur.likes ? '<p class="note top0">Likes: <span data-notr>' + esc(G.cur.likes) + '</span></p>' : '') + perkLines(G.cur, true) + (pctFor(G.cur) ? '<label class="check"><input type="checkbox" id="g_perk"' + (G.noPerk ? '' : ' checked') + '>Give ' + pctFor(G.cur) + '% off this stay</label>' : '')); know(); if (q('#bookForm') && q('#sum')) updateBookForm();
  };
  let asking = '';
  function know() { const k = ph9(v('f_phone')); if (k.length < 9) { G.cur = null; G.curKey = ''; return; } if (k === G.curKey || k === asking) return; asking = k; G.cur = null; G.noPerk = false;
    find('search', k).then(r => { asking = ''; if (ph9(v('f_phone')) !== k) return; G.curKey = k; G.cur = (r.rows || []).find(g => g.ph === k) || null; if (G.cur) { G.seen[k] = G.cur; if (RET.key === k) retShow(); } }); }
  /* what this booking gets: money off and money paid ahead */
  function deal(amount, stay) { const x = cur(), pc = stay === 'night' && G.cur && ph9(v('f_phone')) === G.cur.ph && q('#g_perk') && q('#g_perk').checked ? pctFor(G.cur) : 0; return { off: pc ? Math.round(amount * pc / 100) : 0, pct: pc, x: x, dep: x && x.paid ? x.paid : 0 }; }
  const _ub = updateBookForm;
  window.updateBookForm = function () {
    _ub(); const s = q('#sum'), f = readBookForm(); if (!s || S.sheet.mode === 'tbook') return; const P = priceNow(room(S.sheet.no).type, now()), am = f.stay === 'short' ? P.short : P.night * f.nights, d = deal(am, f.stay); if (!d.off && !d.dep) return;
    const all = withVat(am - d.off, f.receipt), left = round2(all - d.dep);
    s.insertAdjacentHTML('beforeend', (d.off ? '<p>Guest who came back, ' + d.pct + '% off: -' + birr(d.off) + '</p>' : '') + (d.dep ? '<p>Already paid: ' + birr(d.dep) + '</p>' : '') + '<p class="big">' + (left >= 0 ? 'Take now: ' + birr(left) : 'Give back: ' + birr(-left)) + '</p>');
  };
  const _bk = book;
  window.book = function (d, when, by) {
    if (!q('#bookForm') || !S.sheet || d.tentative || S.sheet.no !== d.roomNo) return _bk(d, when, by);
    const P = priceNow(room(d.roomNo).type, new Date(when)), k = deal(d.stay === 'short' ? P.short : P.night * d.nights, d.stay);
    if (k.off) { d.off = k.off; d.offWhy = 'guest who came back, ' + k.pct + '%'; } if (k.dep) d.dep = { amount: k.dep, how: k.x.how === 'telebirr' ? { method: 'telebirr', tacct: 'first', ref: k.x.ref || '' } : { method: 'bank', bank: 'Paid ahead', account: 'first', ref: k.x.ref || '' } };
    const b = _bk(d, when, by);
    if (k.x) { k.x.status = 'arrived'; k.x.bookingUid = b.uid; k.x.doneAt = now(); logIt(by, 'The booking of ' + nm(k.x) + ' for ' + k.x.from + ' became room ' + rl(b.roomNo)); }
    if (k.off) logIt(by, 'Gave ' + k.pct + '% off (' + birr(k.off) + ') to a guest who came back: ' + guestName(b)); G.cur = null; G.curKey = ''; return b;
  };

  /* ================= Rooms page: four parts, and a line when a website booking waits ================= */
  const _vr = viewRooms;
  window.viewRooms = function () {
    if (S.priv) return _vr(); load(); const n = fresh().length + coming().filter(x => x.from <= today()).length, m = S.xrv || 'rooms';
    const seg = '<div class="seg xseg g-seg" role="group" aria-label="Rooms, calendar, bookings or guests">' + [['rooms', 'Rooms'], ['cal', 'Calendar'], ['book', 'Bookings'], ['guests', 'Guests']].map(x => '<label><input type="radio" name="x_rv" value="' + x[0] + '"' + (m === x[0] ? ' checked' : '') + '><span>' + x[1] + (x[0] === 'book' && n ? '<b class="g-n" aria-label="' + n + ' to see">' + n + '</b>' : '') + '</span></label>').join('') + '</div>';
    if (m === 'book') return seg + bookingsView(); if (m === 'guests') return seg + guestsView();
    const w = fresh(); return _vr().replace(/<div class="seg xseg"[\s\S]*?<\/div>/, seg + (w.length ? '<div class="banner"><p>' + w.length + (w.length === 1 ? ' website booking waits for you.' : ' website bookings wait for you.') + '</p><button class="btn" data-gb="gobook">Open</button></div>' : ''));
  };
  const _oc = occupiedCard;
  window.occupiedCard = function (r, t) { const b = activeBooking(r.no), h = _oc(r, t); return !b || S.priv || !canAct() ? h : h + '<div class="card"><h3>Text to the guest</h3><p class="sub">A thank-you, or a message about their stay.</p><button class="btn ghost wide" style="margin-top:8px" data-gb="text" data-t="thanks" data-b="' + b.uid + '">Write a text</button></div>'; };

  /* ================= Taps ================= */
  function tidy() { const old = addI(today(), -60); S.resv = ens().filter(x => x.status === 'booked' || x.to > old); }
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-gb]'); if (!el || !S.user) return; const a = el.dataset.gb, u = el.dataset.u;
    if (a === 'idea') { const t = q('#gp_list'); if (t.value.indexOf(el.textContent) < 0) t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + el.textContent; return; }
    if (a === 'gobook') { S.xrv = 'book'; render(); window.scrollTo(0, 0); return; }
    if (a === 'sent') { const c = textCtx(S.sheet); if (!window.PRACTICE) rpc('guest_text_log', auth({ p_phone: c.phone, p_kind: S.sheet.t })).catch(() => {}); logIt(S.user.name, 'Wrote a text to ' + c.name + ' (' + TX[S.sheet.t][0].toLowerCase() + ')'); save(); if (c.g) c.g.texted = now().getTime(); return; }
    if (a === 'copy') { const t = v('g_msg'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Copied.'), () => { const m = q('#g_msg'); m.focus(); m.select(); }); return; }
    if (a === 'tkind') { S.sheet.t = el.dataset.k; S.sheet.body = null; S.sheet.keep = true; renderSheet(); return; }
    if (!canAct()) return;
    if (a === 'accept') open('g-accept', { u: u });
    else if (a === 'new') open('g-new'); else if (a === 'bookfor') open('g-new', { p: el.dataset.p }); else if (a === 'card') open('g-card', { p: el.dataset.p }); else if (a === 'here') open('g-here', { u: u });
    else if (a === 'text') { const b = el.dataset.b && S.bookings.find(y => y.uid === el.dataset.b); open('g-text', { t: el.dataset.t, r: el.dataset.r, p: el.dataset.p, g: b ? b.guest : null }); }
    else if (a === 'room') { filled = ''; S.sheet = { no: Number(el.dataset.no), mode: 'book', resv: u }; renderSheet(); }
    else if (a === 'refuse') { const r = G.asks.find(x => String(x.id) === u); if (!r || !confirm(I18N.t('Say no to this booking? You can write a text to the guest next.'))) return;
      if (!window.PRACTICE) { let k; try { k = await rpc('set_request_status', auth({ p_id: r.id, p_status: 'no' })); } catch (x) { k = null; } if (!k || !k.ok) { toast('No connection. Try again.'); return; } }
      r.status = 'no'; logIt(S.user.name, 'Could not take the website booking ' + ((r.info || {}).ref || '') + ' of ' + r.name); save(); render(); open('g-text', { t: 'full', g: { name: r.name, phone: r.phone } }); if (((r.info || {}).payref)) toast('The guest wrote a transaction number. Give any money back.'); }
    else if (a === 'cancel') { const x = ens().find(y => y.uid === u); if (!x) return; const late = x.from < today(); if (!confirm(I18N.t(late ? 'Mark that this guest did not come?' : 'Cancel this booking?') + (x.paid ? ' ' + I18N.t('Paid ahead') + ': ' + birr(x.paid) : ''))) return; x.status = late ? 'noshow' : 'cancelled'; x.doneAt = now(); x.doneBy = S.user.name; logIt(S.user.name, (late ? 'Did not come: ' : 'Cancelled the booking of ') + nm(x) + ', ' + x.from + (x.paid ? '. Paid ahead: ' + birr(x.paid) : '')); tidy(); save(); render(); toast(x.paid ? 'Saved. Decide with the manager about the ' + birr(x.paid) + ' paid ahead.' : 'Saved.'); }
  });
  document.addEventListener('change', e => { const t = e.target;
    if (t.name === 'g_kind') { G.kind = t.value; G.rows = null; G.note = ''; if (G.kind !== 'search') run(); else render(); }
    else if (t.name === 'g_lang') { S.sheet.l = t.value; S.sheet.body = null; S.sheet.keep = true; renderSheet(); }
    else if (t.id === 'g_perk') { G.noPerk = !t.checked; updateBookForm(); }
    else if (/^gn_(a|z|ty)$/.test(t.id)) { if (t.id === 'gn_a') { q('#gn_z').min = addI(t.value || today(), 1); if (v('gn_z') <= t.value) q('#gn_z').value = addI(t.value, 1); } newFree(); } });
  let tm; document.addEventListener('input', e => { const t = e.target;
    if (t.id === 'g_msg') { S.sheet.body = t.value; const n = intl(textCtx(S.sheet).phone), x = encodeURIComponent(t.value); if (q('#g_sms')) { q('#g_sms').href = 'sms:+' + n + '?body=' + x; q('#g_wa').href = 'https://wa.me/' + n + '?text=' + x; } }
    else if (t.id === 'gn_paid') newFree();
    else if (t.id === 'f_phone') { if (ph9(t.value) !== G.curKey) { G.cur = null; G.curKey = ''; } }
    else if (t.id === 'gn_ph') { clearTimeout(tm); tm = setTimeout(async () => { const k = ph9(v('gn_ph')); if (k.length < 9 || S.sheet.p === k) return; const r = await find('search', k), g = (r.rows || []).find(x => x.ph === k); if (!g || ph9(v('gn_ph')) !== k) return; G.seen[k] = g; S.sheet.p = k; if (!v('gn_nm')) q('#gn_nm').value = nm(g); if (!v('gn_note')) q('#gn_note').value = g.likes || ''; q('#gn_known').innerHTML = '<p class="note top0"><b>Stayed here before:</b> <span data-notr>' + esc(nm(g)) + '</span>, ' + g.stays + (g.stays === 1 ? ' stay' : ' stays') + '</p>' + perkLines(g, true); }, 400); } });
  document.addEventListener('submit', async e => {
    const f = e.target, id = f && f.id; if (!/^g(Find|Accept|New|Card|Perks)$/.test(id || '')) return; e.preventDefault(); e.stopImmediatePropagation(); const err = L => showErrors(L, f), btn = f.querySelector('[type=submit]');
    if (id === 'gFind') { G.q = v('g_q'); if (G.q.length < 3) { G.rows = []; G.note = 'Type at least 3 letters of the name, or 6 numbers of the phone.'; render(); return; } run(); return; }
    if (id === 'gPerks') { const d = { on: q('#gp_on').checked, every: num2(v('gp_every')), pct: num2(v('gp_pct')), from: num2(v('gp_from')), list: v('gp_list').split('\n').map(s => s.trim()).filter(Boolean) }; const L = []; if (!(d.every >= 2 && d.every <= 50)) L.push('Every how many stays: a number from 2 to 50.'); if (!(d.pct >= 0 && d.pct <= 50)) L.push('Percent off: a number from 0 to 50.'); if (!(d.from >= 2 && d.from <= 50)) L.push('Extras start at stay 2 or later.'); if (d.list.length > 8) L.push('Write at most 8 extras.'); if (L.length) return err(L);
      if (window.PRACTICE) { G.perks = d; render(); toast('Saved.'); return; } btn.disabled = true; let r; try { r = await rpc('set_guest_perks', auth({ p_data: d })); } catch (x) { r = null; } btn.disabled = false; if (!r || !r.ok) return err(['No connection. Try again.']); setPerks(r.perks); logIt(S.user.name, 'Changed the benefits for guests who come back'); save(); render(); toast('Saved. Reception uses it from now on.'); return; }
    if (!canAct()) return;
    if (id === 'gCard') { const g = who(S.sheet.p), d = v('gc_d'), m = v('gc_m'), L = []; if ((d && !m) || (m && !d) || (d && !(num2(d) >= 1 && num2(d) <= (/^(04|06|09|11)$/.test(m) ? 30 : m === '02' ? 29 : 31)))) L.push('Write the day and the month of the birthday, or leave both empty.'); if (L.length) return err(L); const s = { likes: v('gc_l'), birthday: d ? m + '-' + String(num2(d)).padStart(2, '0') : '', noText: q('#gc_n').checked };
      if (!window.PRACTICE) { btn.disabled = true; let r; try { r = await rpc('guest_card_save', auth({ p_phone: g.ph, p_set: s })); } catch (x) { r = null; } btn.disabled = false; if (!r || !r.ok) return err(['No connection. Try again.']); } Object.assign(g, s); closeSheet(); render(); toast('Saved.'); return; }
    const t = now(); let x;
    if (id === 'gAccept') {
      const r = G.asks.find(y => String(y.id) === S.sheet.u); if (!r) return; const i = r.info || {}, pre = i.pay !== 'arrival', am = pre ? num2(v('ga_amt')) : 0; if (pre && v('ga_amt') === '') return err(['Write the amount that came, or 0.']); if (am > 0 && !q('#ga_ok').checked) return err(['Look in the account first, then tick “I saw this amount in the account”.']);
      x = { uid: 'w' + r.id, reqId: String(r.id), ref: i.ref || '', web: true, type: i.type, from: i.from, to: i.to, guests: i.guests || '', arrive: i.arrive || '', name: r.name, phone: r.phone, note: i.note || '', paid: am, how: i.pay, payref: i.payref || '' };
      if (!window.PRACTICE) rpc('set_request_status', auth({ p_id: r.id, p_status: 'done' })).catch(() => { G.at = 0; }); r.status = 'done'; if (am) x.ref = i.payref || i.ref; 
    } else {
      const a = v('gn_a'), z = v('gn_z'), n = v('gn_nm'), p = v('gn_ph'), am = num2(v('gn_paid')), L = []; if (ph9(p).length < 9) L.push('Enter a phone number with at least 9 digits.'); if (n.length < 2) L.push('Enter the guest’s name.'); if (!a || !z || z <= a || a < today() || nn(a, z) > 30) L.push('Choose the days: leaving is after arriving, at most 30 nights.'); if (L.length) return err(L);
      if (freeOn(v('gn_ty'), a, z) < 1 && !confirm(I18N.t('No room of this type is free for all these days. Book it anyway?'))) return; const g = G.seen[ph9(p)] || who(ph9(p)), same_ = g && nm(g) === n;
      x = { uid: uidNew(), ref: am ? v('gn_ref') : '', type: v('gn_ty'), from: a, to: z, guests: '', arrive: v('gn_t'), name: n, phone: p, note: v('gn_note'), paid: am > 0 ? am : 0, how: am > 0 ? (radio('gn_how') || 'bank') : 'arrival' }; if (same_) Object.assign(x, { first: g.first, father: g.father, grand: g.grand });
    }
    Object.assign(x, { status: 'booked', by: S.user.name, at: t }); ens().push(x); tidy(); logIt(S.user.name, (x.web ? 'Accepted the website booking of ' : 'Booked ahead for ') + nm(x) + ': ' + tn(x.type) + ', ' + x.from + ' to ' + x.to + (x.paid ? ', paid ahead ' + birr(x.paid) : '')); save(); S.xrv = 'book'; render(); open('g-text', { t: 'confirm', r: x.uid }); toast('Saved.');
  }, true);

  /* practice: one website booking and one guest arriving today */
  const _bp = buildPractice;
  window.buildPractice = function () { _bp(); const d = today(); G.cur = null; G.rows = null; G.asks = [{ id: 1, kind: 'booking', status: 'new', name: 'Selam Tesfaye', phone: '0911000011', info: { ref: 'W-0000-1234', type: 'queen_b', from: addI(d, 1), to: addI(d, 3), guests: '2', arrive: '14:00', pay: 'bank', payref: 'FT26PRACTICE', paynow: 1500 } }];
    S.resv = [{ uid: 'pr1', type: 'standard', from: d, to: addI(d, 2), name: 'Dawit Alemu Bekele', phone: '0911000012', arrive: '16:00', note: 'Quiet room', paid: 1400, how: 'telebirr', ref: 'CPRACTICE', status: 'booked', by: 'Practice', at: now() }]; };
  const css = document.createElement('style');
  css.textContent = '.g-seg{gap:6px}.g-seg span{font-size:14px;padding:8px 3px}.g-n{position:absolute;top:-7px;right:-3px;min-width:20px;padding:1px 5px;border-radius:10px;background:#b3261e;color:#fff;font-size:12px;line-height:18px}.g-tag{display:inline-block;padding:2px 9px;border-radius:999px;background:var(--paper);border:1px solid var(--line);font-size:13px}.g-tag.on{background:var(--action);color:var(--on-action);border-color:var(--action)}.g-web{border-left:4px solid var(--brass-edge)}.g-two{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end}.g-ideas{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px}.g-ideas .btn{min-height:44px;padding:6px 12px;font-size:14px;width:auto;flex:0 1 auto}.g-ul{margin:4px 0 0;padding-left:20px}.card p+p{margin-top:4px}#sheet textarea,#main textarea{width:100%;box-sizing:border-box;padding:10px;border:1.5px solid var(--line);border-radius:8px;background:var(--surface);color:inherit;font:inherit}.g-perk{margin:8px 0}';
  document.head.appendChild(css);
  window.HGuests = { freeOn: freeOn, load: load, G: G };
})();
