/* The hotel's public website: rooms, photos, services, reviews, policies and online booking.
   Everything comes from what the owner and manager set in the apps; parts they switch off are not shown. */
(function () {
  'use strict';
  const SB_URL = 'https://kaacqwqjzautbfwuwjef.supabase.co';
  const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImthYWNxd3FqemF1dGJmd3V3amVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzODY4MTQsImV4cCI6MjEwOTk2MjgxNH0.hj299DvfPiDtuPnDDB1rAQyJe1h1Pp4HrkffmopVdbE';
  const CFG = window.HSiteCfg;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const birr = n => Math.round(n).toLocaleString('en-US') + ' birr';
  const STOCK = { hotel: '../outreach/img/lobby.jpg', romantic: '../outreach/img/romantic.jpg', birthday: '../outreach/img/birthday.jpg', celebration: '../outreach/img/celebration.jpg', getaway: '../outreach/img/getaway.jpg', food: '../outreach/img/restaurant.jpg', inroom: '../outreach/img/inroom.jpg', ride: '../outreach/img/ride.jpg' };
  const TILES = { wifi: ['📶', 'Free Wi-Fi'], water: ['🚿', 'Hot water all day'], parking: ['🅿️', 'Parking'], breakfast: ['🍳', 'Breakfast'], shuttle: ['🚐', 'Airport shuttle'], tv: ['📺', 'DSTV in every room'],
    roomservice: ['🛎️', 'Room service'], laundry: ['👕', 'Laundry service'], power: ['🔌', 'Generator backup'], security: ['🛡️', '24-hour security'], restaurant: ['🍽️', 'Restaurant nearby'], desk: ['🕐', 'Reception open 24 hours'] };
  const SERVICES = { wake: ['Wake-up calls', 'Tell reception the time and we call your phone.'], shuttle: ['Shuttle', 'Airport and city rides. Book at reception.'], taxi: ['Meter taxi', 'We call a taxi for you at any hour.'],
    food: ['Food delivery', 'Order from nearby restaurants; we bring it to your room.'], special: ['Special requests', 'Birthdays, flowers, late check-in and more. Just ask.'] };
  const OCC = { romantic: ['Romantic stay', 'Rose petals, candles and a quiet room for two.'], birthday: ['Birthday in your room', 'Balloons, a banner and a cake waiting in the room.'],
    celebration: ['Other celebrations', 'Anniversaries, graduations and good news. We decorate and arrange food.'], getaway: ['Weekend getaway', 'A quiet room, breakfast in bed and no alarm clock.'] };
  const CHIPS = { suite_b: ['Balcony', 'Kitchenette', 'Mini fridge', 'Sitting area'], suite: ['Kitchenette', 'Mini fridge', 'Sitting area'], queen_b: ['Queen bed', 'Private balcony', 'Street view'],
    twin_b: ['Two beds', 'Private balcony'], twin: ['Two beds'], standard: ['Queen bed'], small: ['Double bed', 'Best price'] };
  let D = null, C = {}, PHOTOS = {};

  async function rpc(fn, args) {
    const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, body: JSON.stringify(args || {}) });
    if (!r.ok) throw new Error('http ' + r.status); return r.json();
  }
  function toast(m) { const t = $('#toast'); t.innerHTML = '<div>' + esc(m) + '</div>'; clearTimeout(toast.t); toast.t = setTimeout(() => { t.innerHTML = ''; }, 3500); }
  const on = k => CFG.onSite(C, k);
  const today = () => { const d = new Date(Date.now() + 3 * 3600000); return d.toISOString().slice(0, 10); };
  const addD = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const nightsOf = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
  const roomName = k => ((C.roomNames || {})[k] || {}).name || CFG.ROOMS[k][0];
  const roomText = k => ((C.roomNames || {})[k] || {}).text || CFG.ROOMS[k][1];
  const types = () => CFG.TYPE_ORDER.filter(k => (D.types || {})[k]);
  const priceOf = k => { const p = (D.prices || {})[k]; return p && p[0] ? Number(p[0]) : 0; };
  const photosOf = cat => (D.photos || []).filter(p => p.category === cat);
  /* photos are loaded one by one when they come near the screen */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); fill(x.target); } }), { rootMargin: '400px' }) : null;
  async function photo(id) { if (!PHOTOS[id]) PHOTOS[id] = rpc('public_photo', { p_id: id }).catch(() => null); return PHOTOS[id]; }
  async function fill(el) { const id = Number(el.dataset.pid); if (!id) return; const d = await photo(id); if (!d) return; if (el.tagName === 'IMG') el.src = d; else el.style.backgroundImage = 'url("' + d + '")'; }
  function lazy(root) { (root || document).querySelectorAll('[data-pid]').forEach(el => io ? io.observe(el) : fill(el)); }
  const reveal = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); reveal.unobserve(x.target); } }), { threshold: .12 }) : null;

  function head(id, eyebrow, title, intro, cls) { return '<section class="s ' + (cls || '') + '" id="' + id + '"><div class="wrap reveal"><p class="eyebrow">' + eyebrow + '</p><h2>' + title + '</h2>' + (intro ? '<p class="intro">' + intro + '</p>' : ''); }
  function rooms() {
    const T = types(); if (!on('rooms') || !T.length) return '';
    const showP = on('prices') && T.some(priceOf), vatAdd = (D.prices || {})._vat === 1;
    return head('rooms', 'Stay with us', 'Rooms and suites', 'Every room has a hot shower, fresh linen every day, TV and free Wi-Fi.' + (showP ? ' Prices are per night' + (vatAdd ? ', VAT not included' : ', VAT included') + '.' : '')) +
      '<div class="grid g3">' + T.map(k => { const ph = photosOf(k)[0], p = priceOf(k);
        return '<article class="room"><div class="ph" ' + (ph ? 'data-pid="' + ph.id + '"' : 'style="background-image:url(' + STOCK.hotel + ')"') + ' role="img" aria-label="' + esc(roomName(k)) + '"><span class="tag">' + (D.types[k] > 1 ? D.types[k] + ' rooms' : 'Only one') + '</span></div>' +
          '<div class="body"><h3>' + esc(roomName(k)) + '</h3><p>' + esc(roomText(k)) + '</p><div class="chips">' + (CHIPS[k] || []).map(c => '<span>' + c + '</span>').join('') + '</div>' +
          (showP && p ? '<div class="price"><small>From</small><b>' + birr(p) + '</b><small>a night</small></div>' : '') +
          '<button class="btn ' + (bookingOpen() ? 'gold' : 'line') + '" data-book="' + k + '">' + (bookingOpen() ? 'Book this room' : 'Ask about this room') + '</button></div></article>'; }).join('') + '</div></div></section>';
  }
  function gallery() {
    const ph = (D.photos || []).filter(p => !/^tile_/.test(p.category)); if (!on('photos') || !ph.length) return '';
    return head('gallery', 'Take a look', 'The hotel', '') + '<div class="gnav"><button type="button" data-g="-1" aria-label="Previous photos">‹</button><button type="button" data-g="1" aria-label="Next photos">›</button></div>' +
      '<div class="gallery" id="gal" tabindex="0" aria-label="Photos">' + ph.map(p => '<figure><img alt="' + esc(p.caption || '') + '" data-pid="' + p.id + '" loading="lazy">' + (p.caption ? '<figcaption>' + esc(p.caption) + '</figcaption>' : '') + '</figure>').join('') + '</div></div></section>';
  }
  function tiles() {
    const t = (C.tiles && C.tiles.length ? C.tiles : ['wifi', 'water', 'tv', 'security', 'desk', 'laundry']).filter(k => TILES[k]); if (!on('tiles')) return '';
    return head('offer', 'Comfort', 'What we offer', '') + '<div class="tiles">' + t.map(k => '<div class="tile"><i aria-hidden="true">' + TILES[k][0] + '</i><b>' + TILES[k][1] + '</b></div>').join('') + '</div></div></section>';
  }
  function services() {
    const sv = C.services || {}, list = Object.keys(SERVICES).filter(k => !(sv[k] && sv[k].on === false)); if (!on('services') || !list.length) return '';
    return head('services', 'During your stay', 'Guest services', '') + '<div class="grid g3">' + list.map(k => '<div class="svc"><h3>' + SERVICES[k][0] + '</h3><p>' + esc((sv[k] && sv[k].text) || SERVICES[k][1]) + '</p></div>').join('') + '</div></div></section>';
  }
  function outside() {
    const o = C.outside || {}, list = Object.keys(CFG.OUTSIDE).filter(k => !(o[k] && o[k].on === false)); if (!on('outside') || !list.length) return '';
    return '<div class="band dark">' + head('beyond', 'Beyond your room', 'Services outside the hotel', 'For guests and visitors alike. Ask and we call you back to arrange it.') +
      '<div class="grid g3">' + list.map(k => '<div class="svc"><h3>' + esc(CFG.OUTSIDE[k][0]) + '</h3><p>' + esc((o[k] && o[k].text) || CFG.OUTSIDE[k][1]) + '</p>' + (on('request') ? '<button class="btn line" data-ask="' + k + '">Ask about it</button>' : '') + '</div>').join('') + '</div></div></section></div>';
  }
  function occasions() {
    if (!on('occasions')) return ''; const oc = C.occasions || {}, list = Object.keys(OCC).filter(k => !(oc[k] && oc[k].on === false)); if (!list.length) return '';
    return head('occasions', 'Make it special', 'Celebrations and getaways', '') + '<div class="grid g2">' + list.map(k => { const ph = photosOf(k)[0];
      return '<article class="room"><div class="ph" ' + (ph ? 'data-pid="' + ph.id + '"' : 'style="background-image:url(' + STOCK[k] + ')"') + ' role="img" aria-label=""></div><div class="body"><h3>' + OCC[k][0] + '</h3><p>' + esc((oc[k] && oc[k].text) || OCC[k][1]) + '</p>' +
        (on('request') ? '<button class="btn line" data-ask="occ_' + k + '">Plan it with us</button>' : '') + '</div></article>'; }).join('') + '</div></div></section>';
  }
  function offers() {
    const now = Date.now(), list = (C.offers || []).filter(o => o && o.title && (!o.until || new Date(o.until).getTime() + 864e5 > now)); if (!on('offers') || !list.length) return '';
    return head('offers', 'Right now', 'Offers', '') + '<div class="grid g3">' + list.map(o => '<div class="svc"><h3>' + esc(o.title) + '</h3><p>' + esc(o.text || '') + '</p>' + (o.until ? '<small>Until ' + esc(o.until) + '</small>' : '') + '</div>').join('') + '</div></div></section>';
  }
  function reviews() {
    const r = (D.reviews || []).slice(0, 6); if (!on('reviews') || !r.length) return '';
    return head('reviews', 'Guests say', 'Reviews', '') + '<div class="grid g3">' + r.map(x => { const s = Math.round(x.stars || x.overall || x.rating || 0), t = x.text || x.comment || x.improve || '';
      return '<div class="quote">' + (s ? '<span class="stars" aria-label="' + s + ' out of 5">' + '★'.repeat(s) + '</span>' : '') + (t ? '<p>“' + esc(t) + '”</p>' : '') + '<small>' + esc(x.name || 'A guest') + '</small></div>'; }).join('') + '</div></div></section>';
  }
  function policy() {
    const lines = String((C.booking || {}).policy || CFG.POLICY).split('\n').map(s => s.trim()).filter(Boolean);
    return head('policy', 'Good to know', 'Stay and cancellation policy', '') + '<div class="policy"><ul>' + lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul></div></div></section>';
  }
  function contact() {
    const k = C.contact || {}; if (!on('contact') && !on('map')) return '';
    const q = k.map && !/^https?:/.test(k.map) ? k.map : k.address, mapUrl = k.map ? (/^https?:/.test(k.map) ? k.map : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(k.map)) : k.address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(k.address) : '';
    let h = head('contact', 'Find us', 'Contact and directions', '');
    if (on('contact')) h += '<div class="grid g3">' + (k.phone ? '<div class="svc"><h3>Call</h3><p><a href="tel:' + esc(String(k.phone).replace(/[^\d+]/g, '')) + '">' + esc(k.phone) + '</a></p></div>' : '') +
      (k.whatsapp ? '<div class="svc"><h3>WhatsApp</h3><p><a href="https://wa.me/' + esc(String(k.whatsapp).replace(/\D/g, '')) + '" rel="noopener" target="_blank">Message us</a></p></div>' : '') +
      (k.telegram ? '<div class="svc"><h3>Telegram</h3><p><a href="https://t.me/' + esc(String(k.telegram).replace(/^@/, '')) + '" rel="noopener" target="_blank">' + esc(k.telegram) + '</a></p></div>' : '') +
      (k.address ? '<div class="svc"><h3>Address</h3><p>' + esc(k.address) + '</p></div>' : '') + '</div>';
    if (on('map') && q) h += '<iframe class="map" title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=' + encodeURIComponent(q) + '&output=embed" style="margin-top:20px"></iframe>';
    if (on('map') && mapUrl) h += '<p style="margin-top:14px"><a class="btn dark" href="' + esc(mapUrl) + '" target="_blank" rel="noopener">Directions</a></p>';
    if (!on('contact') && !(on('map') && q)) return '';
    return h + '</div></section>';
  }
  function bookingOpen() { const b = C.booking || {}; return on('booking') && !!b.on; }

  function render() {
    const I = D.identity || {}, name = I.name || C.name || 'Our Hotel', tag = I.slogan || C.tagline || '';
    document.title = name + ' · Rooms and online booking';
    $('#hname').textContent = name; $('#htag').textContent = 'Addis Ababa'; $('#heroKick').textContent = 'Welcome to ' + name;
    if (tag) $('#heroLead').textContent = tag; if (C.about) $('#heroTitle').textContent = C.heroTitle || 'A calm room in the heart of the city';
    if (I.logo) $('.mark').innerHTML = '<img src="' + esc(I.logo) + '" alt="">';
    const first = (D.photos || []).find(p => /^(exterior|hotel|lobby|suite_b|queen_b)$/.test(p.category));
    if (first) { const el = $('#heroImg'); el.dataset.pid = first.id; fill(el); } else $('#heroImg').style.backgroundImage = 'url(' + STOCK.hotel + ')';
    setTimeout(() => $('#hero').classList.add('ready'), 50);
    const parts = [rooms(), gallery(), tiles(), services(), outside(), occasions(), offers(), reviews(), policy(), contact()];
    $('#content').innerHTML = parts.join('');
    const nav = [['rooms', 'Rooms'], ['gallery', 'Photos'], ['services', 'Services'], ['beyond', 'Beyond'], ['reviews', 'Reviews'], ['contact', 'Contact']].filter(x => document.getElementById(x[0]));
    $('#nav').innerHTML = nav.map(x => '<a href="#' + x[0] + '">' + x[1] + '</a>').join('');
    const k = C.contact || {};
    $('#foot').innerHTML = '<div class="wrap grid g3"><div><h3>' + esc(name) + '</h3><p style="margin-top:8px">' + esc(tag || 'Addis Ababa, Ethiopia') + '</p></div>' +
      '<div>' + (k.phone ? '<p>Phone: <a href="tel:' + esc(String(k.phone).replace(/[^\d+]/g, '')) + '">' + esc(k.phone) + '</a></p>' : '') + (k.address ? '<p>' + esc(k.address) + '</p>' : '') + '</div>' +
      '<div><p><a href="#policy">Stay and cancellation policy</a></p><p style="margin-top:6px">Payments only to the hotel\u2019s own accounts shown when you book.</p></div></div>';
    if (!bookingOpen()) document.querySelectorAll('.book-top,#fab').forEach(b => { b.textContent = on('request') ? 'Ask for a room' : 'Contact us'; });
    if (!on('request') && !bookingOpen()) document.querySelectorAll('.book-top,#fab').forEach(b => { b.setAttribute('href', '#contact'); b.removeAttribute('data-book'); });
    lazy(); document.querySelectorAll('.reveal').forEach(el => reveal ? reveal.observe(el) : el.classList.add('in'));
  }

  /* ---------- booking and requests ---------- */
  const Q = { type: '', from: '', to: '', guests: 2 };
  function openSheet(html) { $('#sheetIn').innerHTML = '<button class="x" type="button" data-close aria-label="Close">×</button>' + html; $('#sheet').hidden = false; document.body.style.overflow = 'hidden'; const f = $('#sheetIn input,#sheetIn select'); if (f && matchMedia('(min-width:700px)').matches) f.focus(); }
  function closeSheet() { $('#sheet').hidden = true; document.body.style.overflow = ''; }
  function total(type, from, to) {
    const p = priceOf(type); if (!p || !on('prices')) return 0; let t = 0;
    for (let d = from; d < to; d = addD(d, 1)) { const ms = new Date(d + 'T12:00:00Z').getTime(), h = (D.holidays || []).find(x => { const a = x.from && (x.from.$d || Date.parse(x.from)), b = x.to && (x.to.$d || Date.parse(x.to)); return a <= ms + 864e5 && ms <= b + 864e5; });
      t += h ? Math.round(p * (1 + h.pct / 100) / 50) * 50 : p; }
    return t;
  }
  function payNow(t, nights) { const dep = (C.booking || {}).deposit || 'night'; return !t ? 0 : dep === 'full' ? t : dep === 'half' ? Math.ceil(t / 2) : dep === 'night' ? Math.round(t / nights) : 0; }
  function bookForm(type) {
    const T = types(), b = C.booking || {}, open = bookingOpen();
    Q.type = type || Q.type || T[0] || ''; Q.from = Q.from || today(); Q.to = Q.to && Q.to > Q.from ? Q.to : addD(Q.from, 1);
    const pays = [];
    if (b.acct) pays.push(['bank', 'Bank transfer', (b.bank || 'Bank') + ', first account']);
    if (b.tele) pays.push(['telebirr', 'Telebirr', 'To the hotel\u2019s first Telebirr']);
    if ((b.deposit || 'night') === 'none' || !pays.length) pays.push(['arrival', 'Pay when you arrive', 'Cash, transfer or Telebirr at reception']);
    openSheet('<h2 id="sheetTitle">' + (open ? 'Book your stay' : 'Ask for a room') + '</h2><p class="note">' + (open ? 'Reception confirms your booking by phone, usually within an hour.' : 'Tell us what you need and we call you back.') + '</p>' +
      '<form id="bookForm" novalidate><div class="err" role="alert" hidden></div>' +
      '<label class="f">Room<select id="b_type">' + T.map(k => '<option value="' + k + '"' + (k === Q.type ? ' selected' : '') + '>' + esc(roomName(k)) + (on('prices') && priceOf(k) ? ', ' + birr(priceOf(k)) + ' a night' : '') + '</option>').join('') + '</select></label>' +
      '<div class="two"><label class="f">Arrive<input type="date" id="b_from" value="' + Q.from + '" min="' + today() + '" max="' + addD(today(), 60) + '"></label><label class="f">Leave<input type="date" id="b_to" value="' + Q.to + '" min="' + addD(today(), 1) + '" max="' + addD(today(), 90) + '"></label></div>' +
      '<div class="two"><label class="f">Guests<select id="b_guests">' + [1, 2, 3, 4].map(n => '<option' + (n === Number(Q.guests) ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label><label class="f">Arriving around<input type="time" id="b_time" value="14:00"></label></div>' +
      '<label class="f">Your full name<input id="b_name" autocomplete="name" maxlength="60"></label><label class="f">Phone<input id="b_phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16" placeholder="09…"></label>' +
      '<div id="b_sum"></div>' +
      (open ? '<p class="f" style="margin-bottom:0">How you pay</p><div class="pick" role="radiogroup" aria-label="How you pay">' + pays.map((p, i) => '<label><input type="radio" name="b_pay" value="' + p[0] + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + p[1] + '</b><br><small>' + esc(p[2]) + '</small></span></label>').join('') + '</div><div id="b_acct"></div>' : '') +
      '<label class="f">Anything we should know<textarea id="b_note" maxlength="400" placeholder="Late arrival, a celebration, airport pickup…"></textarea></label>' +
      (open ? '<label class="chk"><input type="checkbox" id="b_ok"><span>I have read the <a href="#policy" data-close>stay and cancellation policy</a>.</span></label>' : '') +
      '<button class="btn gold wide" type="submit" style="margin-top:16px">' + (open ? 'Send my booking' : 'Send') + '</button>' +
      '<p class="note">The hotel never asks for card numbers or passwords. Pay only to the accounts shown here.</p></form>');
    updSum();
  }
  function updSum() {
    const f = $('#bookForm'); if (!f) return; const t = $('#b_type').value, a = $('#b_from').value, z = $('#b_to').value, n = a && z ? nightsOf(a, z) : 0, sum = $('#b_sum');
    const tot = n > 0 ? total(t, a, z) : 0, now = payNow(tot, n), pay = (document.querySelector('input[name=b_pay]:checked') || {}).value, b = C.booking || {};
    sum.innerHTML = n > 0 ? '<div class="sum"><div><span>' + esc(roomName(t)) + '</span><span>' + n + ' night' + (n > 1 ? 's' : '') + '</span></div>' + (tot ? '<div class="t"><span>Stay</span><span>' + birr(tot) + '</span></div>' + (bookingOpen() && pay !== 'arrival' && now ? '<div><span>To pay now</span><b>' + birr(now) + '</b></div>' : '') : '<div><span>Price</span><span>Reception tells you the price when they call</span></div>') + '</div>' : '';
    const ac = $('#b_acct'); if (!ac) return;
    const keep = $('#b_ref') ? $('#b_ref').value : '', key = pay + '|' + now; if (ac.dataset.k === key) return; ac.dataset.k = key;
    if (pay === 'bank') ac.innerHTML = '<div class="acct"><small>' + esc(b.bank || 'Bank') + (b.acctName ? ', ' + esc(b.acctName) : '') + '</small><div class="row"><b>' + esc(b.acct) + '</b><button type="button" data-copy="' + esc(b.acct) + '">Copy</button></div></div><label class="f">Transaction number from your transfer<input id="b_ref" maxlength="40" autocomplete="off"><small>Send ' + (now ? birr(now) : 'the amount') + ', then type the number on your receipt here.</small></label>';
    else if (pay === 'telebirr') ac.innerHTML = '<div class="acct"><small>Telebirr' + (b.acctName ? ', ' + esc(b.acctName) : '') + '</small><div class="row"><b>' + esc(b.tele) + '</b><button type="button" data-copy="' + esc(b.tele) + '">Copy</button></div></div><label class="f">Telebirr transaction number<input id="b_ref" maxlength="40" autocomplete="off"><small>Send ' + (now ? birr(now) : 'the amount') + ', then type the transaction number from the SMS.</small></label>';
    else ac.innerHTML = '';
    if (keep && $('#b_ref')) $('#b_ref').value = keep;
  }
  async function submitBook(f) {
    const err = f.querySelector('.err'), fail = m => { err.hidden = false; err.textContent = m; err.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    const t = $('#b_type').value, a = $('#b_from').value, z = $('#b_to').value, name = $('#b_name').value.trim(), phone = $('#b_phone').value.trim(), open = bookingOpen();
    const pay = (document.querySelector('input[name=b_pay]:checked') || {}).value || 'arrival', ref = $('#b_ref') ? $('#b_ref').value.trim() : '';
    if (!a || !z || z <= a) return fail('Choose the arrival and leaving days; leaving must be after arriving.');
    if (name.length < 2) return fail('Type your full name.');
    if (phone.replace(/\D/g, '').length < 9) return fail('Type a phone number we can call, for example 0911 234567.');
    if (open && pay !== 'arrival' && ref.length < 4) return fail('Type the transaction number from your transfer, so reception can find your payment.');
    if (open && !$('#b_ok').checked) return fail('Please read and tick the stay and cancellation policy.');
    const n = nightsOf(a, z), tot = total(t, a, z), btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Sending…';
    const info = { type: t, typeName: roomName(t), from: a, to: z, nights: n, guests: $('#b_guests').value, arrive: $('#b_time').value, note: $('#b_note').value.trim(), total: tot || '', paynow: payNow(tot, n) || '', pay: pay, payref: ref };
    try {
      const r = open ? await rpc('submit_booking', { p_name: name, p_phone: phone, p_info: info }) : await rpc('submit_request', { p_kind: 'room', p_name: name, p_phone: phone, p_info: { type: roomName(t), from: a, to: z, people: info.guests, note: info.note } });
      if (!r || !r.ok) { btn.disabled = false; btn.textContent = 'Try again'; return fail({ too_many: 'You have sent several requests today. Please call us instead.', busy: 'Many people are booking right now. Try again in a few minutes.', bad_dates: 'Bookings open up to 60 days ahead and for up to 30 nights.', closed: 'Online booking is closed right now. Please call us.' }[r && r.error] || 'That did not go through. Check the details and try again.'); }
      openSheet('<h2 id="sheetTitle">Thank you, ' + esc(name.split(' ')[0]) + '</h2><div class="ok">' + (open ? 'Your booking <b>' + esc(r.ref || '') + '</b> is with reception. They call you on ' + esc(phone) + ' to confirm.' : 'We received your request and call you on ' + esc(phone) + ' soon.') + '</div>' +
        '<div class="sum"><div><span>' + esc(roomName(t)) + '</span><span>' + n + ' night' + (n > 1 ? 's' : '') + '</span></div><div><span>Arrive</span><span>' + a + '</span></div><div><span>Leave</span><span>' + z + '</span></div>' + (ref ? '<div><span>Transaction</span><span>' + esc(ref) + '</span></div>' : '') + '</div>' +
        '<p class="note">Keep your transfer receipt. If we cannot give you the room you booked and you do not want another, you get a full refund.</p><button class="btn dark wide" data-close style="margin-top:14px">Close</button>');
    } catch (e) { btn.disabled = false; btn.textContent = 'Try again'; fail('No connection. Check your internet and try again.'); }
  }
  function askForm(key) {
    const occ = /^occ_/.test(key), k = key.replace(/^occ_/, ''), title = occ ? OCC[k][0] : CFG.OUTSIDE[k][0];
    openSheet('<h2 id="sheetTitle">' + esc(title) + '</h2><p class="note">Tell us what you need and we call you back.</p><form id="askForm" data-k="' + esc(key) + '" novalidate><div class="err" role="alert" hidden></div>' +
      '<label class="f">Your name<input id="a_name" autocomplete="name" maxlength="60"></label><label class="f">Phone<input id="a_phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16"></label>' +
      '<label class="f">When<input id="a_when" type="date" min="' + today() + '"></label><label class="f">Details<textarea id="a_note" maxlength="400"></textarea></label><button class="btn gold wide" type="submit" style="margin-top:16px">Send</button></form>');
  }
  async function submitAsk(f) {
    const err = f.querySelector('.err'), fail = m => { err.hidden = false; err.textContent = m; }, key = f.dataset.k, occ = /^occ_/.test(key), k = key.replace(/^occ_/, '');
    const name = $('#a_name').value.trim(), phone = $('#a_phone').value.trim();
    if (name.length < 2) return fail('Type your name.'); if (phone.replace(/\D/g, '').length < 9) return fail('Type a phone number we can call.');
    const btn = f.querySelector('[type=submit]'); btn.disabled = true;
    try {
      const r = await rpc('submit_request', { p_kind: occ ? 'occasion' : 'service', p_name: name, p_phone: phone, p_info: { occasion: occ ? OCC[k][0] : '', service: occ ? '' : CFG.OUTSIDE[k][0], when: $('#a_when').value, note: $('#a_note').value.trim(), web: true } });
      if (!r || !r.ok) { btn.disabled = false; return fail(r && r.error === 'too_many' ? 'You have sent several requests today. Please call us instead.' : 'That did not go through. Try again.'); }
      openSheet('<h2 id="sheetTitle">Thank you</h2><div class="ok">We call you on ' + esc(phone) + ' soon.</div><button class="btn dark wide" data-close style="margin-top:14px">Close</button>');
    } catch (e) { btn.disabled = false; fail('No connection. Try again.'); }
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-book]'); if (b) { e.preventDefault(); if (!D) return; bookForm(b.dataset.book); return; }
    const a = e.target.closest('[data-ask]'); if (a) { askForm(a.dataset.ask); return; }
    if (e.target.closest('[data-close]') || e.target.id === 'sheet') { closeSheet(); return; }
    const c = e.target.closest('[data-copy]'); if (c) { (navigator.clipboard ? navigator.clipboard.writeText(c.dataset.copy) : Promise.reject()).then(() => toast('Copied'), () => toast(c.dataset.copy)); return; }
    const g = e.target.closest('[data-g]'); if (g) { const el = $('#gal'); el.scrollBy({ left: Number(g.dataset.g) * el.clientWidth * .9, behavior: 'smooth' }); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
  document.addEventListener('change', e => { if (e.target.closest('#bookForm')) { if (e.target.id === 'b_from' && $('#b_to').value <= e.target.value) $('#b_to').value = addD(e.target.value, 1); updSum(); } });
  document.addEventListener('submit', e => { if (e.target.id === 'bookForm') { e.preventDefault(); submitBook(e.target); } else if (e.target.id === 'askForm') { e.preventDefault(); submitAsk(e.target); }
    else if (e.target.id === 'quick') { e.preventDefault(); Q.from = $('#q_from').value; Q.to = $('#q_to').value; Q.guests = $('#q_guests').value; const r = document.getElementById('rooms'); if (r) r.scrollIntoView({ behavior: 'smooth' }); else if (D) bookForm(''); } });
  $('#q_from').value = today(); $('#q_from').min = today(); $('#q_to').value = addD(today(), 1); $('#q_to').min = addD(today(), 1);
  $('#q_from').addEventListener('change', () => { if ($('#q_to').value <= $('#q_from').value) $('#q_to').value = addD($('#q_from').value, 1); });

  async function load() {
    try { const r = await rpc('public_site'); if (!r || !r.ok) throw new Error('bad'); D = r; C = r.content || {}; try { localStorage.setItem('site-cache', JSON.stringify(r)); } catch (e) { /* no storage */ } }
    catch (e) { try { D = JSON.parse(localStorage.getItem('site-cache') || 'null'); } catch (e2) { D = null; } if (!D) { $('#content').innerHTML = '<p class="wrap loading">The page could not load. Check your internet and refresh.</p>'; return; } C = D.content || {}; }
    render();
    try { rpc('log_visit', { p_vid: (localStorage.getItem('vid') || (() => { const v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('vid', v); return v; })()), p_page: 'site', p_src: new URLSearchParams(location.search).get('src') || 'web' }); } catch (e) { /* not counted */ }
  }
  load();
})();
