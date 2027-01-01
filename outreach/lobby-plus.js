/* Lobby page 1.6: advertising first. Celebrations and getaways, food to the room, rides, offers, the menu,
   a request form that reaches reception on Telegram, contact and map, and a visitor count. */
(function () {
  'use strict';
  const q = s => document.querySelector(s);
  const pg = c => (c && c.pages) || {};
  const on = (c, k) => pg(c)[k] !== false;
  const photo = (kind) => { const p = ((D && D.photos) || []).find(x => x.category === kind); return p ? p.data : STOCK[kind]; };
  const today = () => { const d = new Date(Date.now() + 3 * 3600000); return d.toISOString().slice(0, 10); };
  const telOf = v => String(v || '').replace(/[^0-9+]/g, '');
  const wa = v => { let n = telOf(v).replace(/^\+/, ''); if (/^0\d{9}$/.test(n)) n = '251' + n.slice(1); return n; };

  function ctaRow(c) {
    const k = c.contact || {}, b = [];
    if (on(c, 'request')) b.push('<button class="btn" data-rq="room">Ask for a room</button>');
    if (k.phone) b.push('<a class="btn ghost" href="tel:' + telOf(k.phone) + '">Call us</a>');
    if (k.whatsapp) b.push('<a class="btn ghost" href="https://wa.me/' + wa(k.whatsapp) + '" target="_blank" rel="noopener">WhatsApp</a>');
    if (k.telegram) b.push('<a class="btn ghost" href="https://t.me/' + esc(String(k.telegram).replace(/^@/, '')) + '" target="_blank" rel="noopener">Telegram</a>');
    return b.length ? '<div class="cta row">' + b.join('') + '</div>' : '';
  }
  function heroStock(c) {
    return '<section aria-label="The hotel"><div class="stockhero"><img src="' + photo('hotel') + '" alt="" fetchpriority="high"><div class="sh-in"><b>' + esc((D.identity && D.identity.name) || c.name || 'Welcome') + '</b><span>' + esc((D.identity && D.identity.slogan) || c.tagline || 'Rest, celebrate and feel at home.') + '</span></div></div></section>';
  }
  function offers(c) {
    const L = (c.offers || []).filter(o => o && o.title && (!o.until || o.until >= today()));
    if (!L.length || !on(c, 'offers')) return '';
    return '<section class="offers-sec"><h2>Offers</h2><div class="grid">' + L.map(o => '<div class="card offer"><span class="tag">Offer</span><h3 data-notr>' + esc(o.title) + '</h3>' + (o.text ? '<p data-notr>' + esc(o.text) + '</p>' : '') +
      (o.until ? '<p class="sub">Until ' + dayText(new Date(o.until + 'T00:00:00Z')) + '</p>' : '') + (on(c, 'request') ? '<button class="btn ghost" data-rq="room" data-occ="' + esc(o.title) + '">Ask about this</button>' : '') + '</div>').join('') + '</div></section>';
  }
  function occasions(c) {
    if (!on(c, 'occasions')) return '';
    const oc = c.occasions || {}, L = Object.keys(OCCASIONS).filter(k => !oc[k] || oc[k].on !== false);
    if (!L.length) return '';
    return '<section><h2>Make it special</h2><p class="sub" style="margin-bottom:12px">Tell us what you are celebrating. We prepare the room before you arrive.</p><div class="grid occ">' + L.map(k => '<div class="card pcard"><img src="' + photo(k) + '" alt="" loading="lazy"' + (k === 'celebration' ? ' style="object-position:center 75%"' : '') + '><div class="pc"><h3>' + OCCASIONS[k][0] + '</h3>' +
      '<p' + (oc[k] && oc[k].text ? ' data-notr>' + esc(oc[k].text) : '>' + OCCASIONS[k][1]) + '</p>' + (on(c, 'request') ? '<button class="btn" data-rq="occasion" data-occ="' + OCCASIONS[k][0] + '">Plan it with us</button>' : '') + '</div></div>').join('') + '</div></section>';
  }
  function foodRide(c) {
    let h = '';
    if (on(c, 'food')) h += '<div class="card pcard"><img src="' + photo('inroom') + '" alt="" loading="lazy"><div class="pc"><h3>Food to your room</h3><p>' +
      (D.restoOpen ? 'Our restaurant is open: order from the menu and we bring it up. ' : '') + 'We can also order for you from nearby restaurants, or from any place you choose, and bring it to your room.</p>' +
      '<div class="row">' + (on(c, 'request') ? '<button class="btn" data-rq="food">Order food</button>' : '') + ((c.menu || []).length && on(c, 'menu') ? '<a class="btn ghost" href="#menu">See the menu</a>' : '') + '</div></div></div>';
    if (on(c, 'ride')) h += '<div class="card pcard"><img src="' + photo('ride') + '" alt="" loading="lazy"><div class="pc"><h3>Rides around the city</h3><p>Reception calls a car for you with ' + esc(c.rides || RIDES) + ', or a meter taxi, at any hour.</p>' +
      (on(c, 'request') ? '<button class="btn" data-rq="ride">Ask for a ride</button>' : '') + '</div></div>';
    return h ? '<section><h2>While you stay</h2><div class="grid occ">' + h + '</div></section>' : '';
  }
  function menu(c) {
    const L = (c.menu || []).filter(x => x && x.name);
    if (!L.length || !on(c, 'menu')) return '';
    const cats = []; L.forEach(x => { const k = x.cat || 'Menu'; if (cats.indexOf(k) < 0) cats.push(k); });
    return '<section id="menu"><h2>Menu</h2><div class="card menu">' + cats.map(k => '<h3>' + esc(k) + '</h3>' + L.filter(x => (x.cat || 'Menu') === k).map(x => '<div class="mi"><span><b data-notr>' + esc(x.name) + '</b>' + (x.desc ? '<small data-notr>' + esc(x.desc) + '</small>' : '') + '</span>' + (c.menuPrices && x.price ? '<em>' + birr(Number(x.price)) + '</em>' : '') + '</div>').join('')).join('') +
      (on(c, 'request') ? '<button class="btn wide" data-rq="food" style="margin-top:12px">Order to your room</button>' : '') + '</div></section>';
  }
  function contact(c) {
    const k = c.contact || {};
    if (!on(c, 'contact') || !(k.phone || k.address || k.map || k.whatsapp || k.telegram)) return '';
    const map = k.map ? (/^https?:/.test(k.map) ? k.map : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(k.map)) : k.address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(k.address) : '';
    return '<section><h2>Find us</h2><div class="card">' + (k.address ? '<p data-notr>' + esc(k.address) + '</p>' : '') + (k.phone ? '<p>Phone: <a href="tel:' + telOf(k.phone) + '">' + esc(k.phone) + '</a></p>' : '') +
      '<div class="row" style="margin-top:10px">' + (map ? '<a class="btn" href="' + esc(map) + '" target="_blank" rel="noopener">Directions</a>' : '') + (k.whatsapp ? '<a class="btn ghost" href="https://wa.me/' + wa(k.whatsapp) + '" target="_blank" rel="noopener">WhatsApp</a>' : '') +
      (k.telegram ? '<a class="btn ghost" href="https://t.me/' + esc(String(k.telegram).replace(/^@/, '')) + '" target="_blank" rel="noopener">Telegram</a>' : '') + '</div></div></section>';
  }
  /* Services the hotel gives outside the room: airport pickup, tours, events, laundry and more (set in Website and TV) */
  function outside(c) {
    if (!window.HSiteCfg || !on(c, 'outside')) return '';
    const o = c.outside || {}, list = Object.keys(HSiteCfg.OUTSIDE).filter(k => !(o[k] && o[k].on === false)); if (!list.length) return '';
    return '<section><h2>Beyond your room</h2><div class="grid2">' + list.map(k => '<div class="card"><h3>' + HSiteCfg.OUTSIDE[k][0] + '</h3><p' + (o[k] && o[k].text ? ' data-notr>' + esc(o[k].text) : '>' + HSiteCfg.OUTSIDE[k][1]) + '</p>' +
      (on(c, 'request') ? '<button class="btn ghost" data-rq="service" data-occ="' + esc(HSiteCfg.OUTSIDE[k][0]) + '" style="margin-top:10px">Ask about it</button>' : '') + '</div>').join('') + '</div></section>';
  }
  /* Room types without prices, when the hotel keeps prices private */
  function roomsNoPrice(c) {
    if (pg(c).prices === true || !D.types) return '';
    const am = c.amenities || {}, types = Object.keys(TYPES).filter(k => (D.types || {})[k] > 0);
    if (!types.length) return '';
    return '<section><h2>Our rooms</h2><div class="grid">' + types.map(k => { const th = (D.photos || []).filter(p => p.category === k).slice(0, 4);
      return '<div class="card room"><h3>' + TYPES[k] + '</h3>' + (am[k] ? '<p class="amen" data-notr>' + esc(am[k]) + '</p>' : '') + (th.length ? '<div class="thumbs">' + th.map(x => '<img src="' + x.data + '" alt="' + esc(x.caption || TYPES[k]) + '">').join('') + '</div>' : '') +
        (on(c, 'request') ? '<button class="btn ghost" data-rq="room" data-type="' + TYPES[k] + '" style="margin-top:10px">Ask about this room</button>' : '') + '</div>'; }).join('') + '</div><p class="sub">Ask reception or send a request for the price and free rooms on your dates.</p></section>';
  }

  let HR = null; rpc('public_house_rules').then(r => { if (r && r.ok) { HR = r; if (D) render(); } }).catch(() => { /* the usual rules show */ });
  const _render = render;
  window.render = function () {
    _render();
    const c = (D && D.content) || {}, m = q('#main');
    if (!m || !D) return;
    const secs = [...m.querySelectorAll(':scope > section')];
    const first = secs[0], hasShow = !!q('#show');
    const top = (hasShow ? '' : heroStock(c)) + ctaRow(c) + offers(c);
    if (hasShow && first) { first.insertAdjacentHTML('afterend', ctaRow(c) + offers(c)); } else m.insertAdjacentHTML('afterbegin', top);
    const after = occasions(c) + foodRide(c) + outside(c);
    const tilesSec = [...m.querySelectorAll(':scope > section')].find(s => s.querySelector('.tiles'));
    if (tilesSec) tilesSec.insertAdjacentHTML('afterend', after); else { const anchor = m.querySelector('.offers-sec') || m.querySelector('.cta') || m.firstElementChild; anchor.insertAdjacentHTML('afterend', after); }
    const revSec = [...m.querySelectorAll(':scope > section')].find(s => s.querySelector('.rev'));
    const rooms = roomsNoPrice(c);
    if (rooms) { const svcSec = [...m.querySelectorAll(':scope > section')].find(s => s.querySelector('.svc')); (svcSec ? svcSec.insertAdjacentHTML('beforebegin', rooms) : m.insertAdjacentHTML('beforeend', rooms)); }
    const mn = menu(c);
    if (mn) { if (revSec) revSec.insertAdjacentHTML('beforebegin', mn); else m.insertAdjacentHTML('beforeend', mn); }
    if (on(c, 'rules')) m.insertAdjacentHTML('beforeend', '<section id="rules"><h2>House rules</h2><details class="card"><summary>Check-out time, payment, safety and more</summary>' + HRules.html(HR || { rules: c.rules, phone: (c.contact || {}).phone }, I18N.otherName() === 'English') + '</details></section>');
    if (location.hash === '#rules' && q('#rules')) { q('#rules details').open = true; setTimeout(() => q('#rules').scrollIntoView(), 50); }
    if (HR && HR.times && Number.isInteger(HR.times.exit)) m.querySelectorAll('p.sub').forEach(p => { if (/Check-out is at 10:00 AM \(4:00/.test(p.textContent)) p.textContent = p.textContent.replace(/ Check-out is at.*$/, ' The check-out time is in the house rules below.'); });
    if (on(c, 'look')) { const vb = (window.HOTEL_PUBLIC_BASE || '..') + '/learn/staff/guest-' + (I18N.otherName() === 'English' ? 'am' : 'en'); const lk = '<section id="look"><h2>Look around the hotel</h2><video controls playsinline preload="none" poster="' + vb + '.jpg?v=2" src="' + vb + '.mp4?v=2" style="width:100%;border-radius:14px;background:#000;display:block"></video><p style="font-size:13px;opacity:.7;margin:6px 0 0" data-notr><a style="color:inherit" target="_blank" rel="noopener" href="' + vb.replace(/guest-..$/, 'credits.html') + '">Film credits</a></p></section>', os = m.querySelector('.offers-sec') || m.querySelector('.cta'); if (os) os.insertAdjacentHTML('afterend', lk); else m.insertAdjacentHTML('beforeend', lk); if (location.hash === '#look') setTimeout(() => q('#look').scrollIntoView(), 50); }
    const vd = (D.videos || []).filter(x => x.lobby !== false);
    if (vd.length) { const lk = '<section id="videos"><h2>Videos</h2>' + vd.map(x => '<figure style="margin:0 0 16px"><video controls playsinline preload="none"' + (x.poster ? ' poster="' + esc(x.poster) + '"' : '') + ' src="' + SB_URL + '/storage/v1/object/public/hotel-videos/' + esc(x.path) + '" style="width:100%;max-height:70vh;border-radius:14px;background:#000;display:block"></video>' + (x.caption ? '<figcaption data-notr style="margin-top:6px">' + esc(x.caption) + '</figcaption>' : '') + '</figure>').join('') + '</section>', an = q('#look') || m.querySelector('.offers-sec') || m.querySelector('.cta'); if (an) an.insertAdjacentHTML('afterend', lk); else m.insertAdjacentHTML('beforeend', lk); }
    m.insertAdjacentHTML('beforeend', contact(c));
    if (location.hash === '#menu' && q('#menu')) setTimeout(() => q('#menu').scrollIntoView(), 50);
  };

  /* ---------- The request form ---------- */
  const KIND = { room: 'Ask for a room', occasion: 'Plan a celebration', food: 'Order food', ride: 'Ask for a ride', service: 'Ask about a service' };
  function form(kind, occ, type) {
    const d = q('#rqd') || document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'rqd' }));
    const roomish = kind === 'room' || kind === 'occasion';
    d.innerHTML = '<form id="rqf" method="dialog" novalidate><div class="rqh"><h2>' + KIND[kind] + '</h2><button type="button" class="x" data-rqx aria-label="Close">×</button></div><div class="err" role="alert" hidden></div>' +
      '<label class="f">Your name<input name="name" autocomplete="name" maxlength="60" required></label><label class="f">Phone<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="09…"></label>' +
      (roomish ? '<div class="row"><label class="f" style="flex:1 1 140px">Arriving<input name="from" type="date" min="' + today() + '"></label><label class="f" style="flex:1 1 140px">Leaving<input name="to" type="date" min="' + today() + '"></label></div><label class="f">How many people<input name="people" inputmode="numeric" maxlength="2"></label>' : '') +
      (kind === 'occasion' || kind === 'service' || occ ? '<label class="f">What for<input name="occasion" maxlength="80" value="' + esc(occ || '') + '"></label>' : '') + (type ? '<input type="hidden" name="type" value="' + esc(type) + '">' : '') +
      (kind === 'food' ? '<label class="f">What would you like, and from where?<input name="where" maxlength="120" placeholder="' + (D && D.restoOpen ? 'Our restaurant, or a place you like' : 'A restaurant you like, or ask us') + '"></label><label class="f">Room number (if you are staying)<input name="room" maxlength="6"></label>' : '') +
      (kind === 'ride' ? '<label class="f">Where to?<input name="where" maxlength="120"></label><label class="f">When?<input name="when" maxlength="60" placeholder="Now, or a time"></label><label class="f">Room number (if you are staying)<input name="room" maxlength="6"></label>' : '') +
      '<label class="f">Anything else<textarea name="note" maxlength="400" rows="3"></textarea></label><button class="btn wide" type="submit">Send</button><p class="sub" style="margin-top:8px">Reception gets this at once and calls you back. Prices are given on the phone.</p></form>';
    d.dataset.kind = kind;
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    setTimeout(() => { const n = d.querySelector('[name=name]'); if (n) n.focus(); }, 50);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rq]'); if (b) { form(b.dataset.rq, b.dataset.occ || '', b.dataset.type || ''); return; }
    if (e.target.closest('[data-rqx]')) { const d = q('#rqd'); if (d) d.close ? d.close() : d.removeAttribute('open'); }
  });
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'rqf') return;
    e.preventDefault();
    const f = e.target, d = q('#rqd'), v = k => (f.elements[k] ? f.elements[k].value.trim() : ''), err = f.querySelector('.err'), btn = f.querySelector('[type=submit]');
    const phone = v('phone').replace(/[^0-9+]/g, '');
    const es = []; if (v('name').length < 2) es.push(I18N.t('Write your name.')); if (phone.length < 9) es.push(I18N.t('Write a phone number we can call.'));
    if (v('from') && v('to') && v('to') <= v('from')) es.push(I18N.t('The leaving day must be after the arriving day.'));
    if (es.length) { err.textContent = es.join(' '); err.hidden = false; return; }
    btn.disabled = true; btn.textContent = I18N.t('Sending…');
    const info = {}; ['from', 'to', 'people', 'occasion', 'type', 'where', 'when', 'room', 'note'].forEach(k => { if (v(k)) info[k] = v(k); }); info.lang = I18N.lang; if (d.dataset.kind === 'service' && info.occasion) { info.service = info.occasion; delete info.occasion; }
    try {
      const r = await rpc('submit_request', { p_kind: d.dataset.kind, p_name: v('name'), p_phone: phone, p_info: info });
      if (r && r.ok) { f.innerHTML = '<div class="rqh"><h2>' + I18N.t('Thank you') + '</h2><button type="button" class="x" data-rqx aria-label="Close">×</button></div><p>' + I18N.t('Reception has your request and will call you soon.') + '</p><button type="button" class="btn wide" data-rqx style="margin-top:14px">' + I18N.t('Close') + '</button>'; return; }
      err.textContent = I18N.t(r && r.error === 'too_many' ? 'You have sent several requests today. Please call us instead.' : 'Something went wrong. Please call us instead.'); err.hidden = false;
    } catch (x) { err.textContent = I18N.t('No connection. Try again.'); err.hidden = false; }
    btn.disabled = false; btn.textContent = I18N.t('Send');
  });

  /* ---------- Visitor count: a random number on this phone, nothing personal ---------- */
  try {
    let vid = localStorage.getItem('hotel-vid'); if (!vid) { vid = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('hotel-vid', vid); }
    const src = (new URLSearchParams(location.search).get('src') || (location.hash === '#menu' ? 'menu' : '') || (document.referrer && !document.referrer.includes(location.host) ? 'link' : '')).toLowerCase();
    if (!window.HOTEL_KIOSK) setTimeout(() => rpc('log_visit', { p_vid: vid, p_page: location.hash === '#menu' ? 'menu' : 'lobby', p_src: src }).catch(() => {}), 1500);
  } catch (e) { /* counting is optional */ }

  const css = document.createElement('style');
  css.textContent = '.cta{margin:16px 0 0}.cta .btn{flex:1 1 140px}' +
    '.stockhero{position:relative;border-radius:14px;overflow:hidden;aspect-ratio:16/9;max-height:62vh;background:#222}.stockhero img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.sh-in{position:absolute;left:0;right:0;bottom:0;padding:50px 18px 16px;background:linear-gradient(transparent,rgba(0,0,0,.78));color:#fff}.sh-in b{display:block;font:700 clamp(24px,4vw,40px)/1.1 "Barlow Semi Condensed","Barlow",sans-serif}.sh-in span{font-size:clamp(15px,2vw,20px);opacity:.9}' +
    '.pcard{padding:0;overflow:hidden;display:flex;flex-direction:column}.pcard img{width:100%;aspect-ratio:3/2;object-fit:cover;display:block}.pc{padding:14px 16px 16px;display:flex;flex-direction:column;gap:8px;flex:1}.pc h3{font-size:22px}.pc .btn{margin-top:auto}' +
    '.offer{border-left:4px solid var(--brass)}.offer h3{font-size:22px;margin:2px 0 6px}.offer .btn{margin-top:10px}' +
    '.menu h3{font-size:18px;margin:14px 0 6px;color:var(--brand)}.menu h3:first-child{margin-top:0}.mi{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--line)}.mi small{display:block;color:var(--ink2)}.mi em{font-style:normal;font-weight:600;white-space:nowrap}' +
    '#rqd{border:0;border-radius:16px;padding:18px;width:min(520px,94vw);max-height:90vh;background:var(--surface);color:var(--ink);box-shadow:0 20px 60px rgba(0,0,0,.4)}#rqd::backdrop{background:rgba(0,0,0,.5)}' +
    '.rqh{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}.rqh h2{font-size:26px}.x{border:0;background:transparent;font-size:30px;line-height:1;min-width:44px;min-height:44px;color:var(--ink);cursor:pointer}.err{background:var(--bad-bg);color:var(--bad);border-radius:8px;padding:10px;margin-bottom:10px}' +
    '@media (prefers-reduced-motion:no-preference){#rqd[open]{animation:rqin .28s cubic-bezier(.2,.8,.2,1)}.pcard img{transition:transform .5s ease}.pcard:hover img{transform:scale(1.04)}}@keyframes rqin{from{transform:translateY(24px);opacity:0}}' +
    '@media (prefers-color-scheme:dark){.menu h3{color:var(--brass)}}';
  document.head.appendChild(css);
})();
