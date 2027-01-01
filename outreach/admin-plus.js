/* Outreach staff screen 1.6: guest requests, visitors, and the lobby's celebrations, contact, offers, menu and QR codes. */
(function () {
  'use strict';
  const q = s => document.querySelector(s);
  const X = { asks: null, visits: null, days: 30 };
  const when = s => { const d = new Date(new Date(s).getTime() + 3 * 3600000); return dayText(d) + ', ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  const KIND = { room: 'Room', occasion: 'Celebration', food: 'Food', ride: 'Ride', booking: 'Website booking', service: 'Service outside the hotel' };
  const PAY = { bank: 'Bank transfer to the first account', telebirr: 'Telebirr, first account', arrival: 'Pays on arrival' };
  async function loadAsks() { try { const r = await A('list_requests'); if (r.ok) { X.asks = r.requests || []; render(); } else toast(failText(r)); } catch (e) { toast('No connection. Try again.'); } }
  async function loadVisits() { try { const r = await A('list_visits', { p_days: X.days }); if (r.ok) { X.visits = r.rows || []; render(); } else toast(failText(r)); } catch (e) { toast('No connection. Try again.'); } }
  const lobbyUrl = (src, hash) => (window.HOTEL_PUBLIC_BASE || location.origin + location.pathname.replace(/outreach\/.*$/, '').replace(/\/$/, '')) + '/outreach/index.html' + (src ? '?src=' + src : '') + (hash || '');

  window.viewAsks = function () {
    if (!X.asks) { loadAsks(); return '<h2>Requests</h2><p class="lead">Loading…</p>'; }
    const open = X.asks.filter(r => r.status === 'new'), done = X.asks.filter(r => r.status !== 'new').slice(0, 30);
    const row = r => { const i = r.info || {};
      return '<div class="card"><div class="meta"><b>' + (KIND[r.kind] || r.kind) + '</b><span>' + when(r.created_at) + '</span></div><p style="margin-top:6px"><b data-notr>' + esc(r.name) + '</b> · <a href="tel:' + esc(r.phone) + '">' + esc(r.phone) + '</a></p>' +
        '<p class="sub" data-notr>' + esc([i.ref, i.service, i.occasion, i.typeName || i.type, i.from && 'from ' + i.from, i.to && 'to ' + i.to, i.nights && i.nights + ' nights', (i.people || i.guests) && (i.people || i.guests) + ' people', i.arrive && 'arriving ' + i.arrive, i.room && 'room ' + i.room, i.where, i.when, i.pay && PAY[i.pay], i.payref && 'transaction ' + i.payref, i.total && 'stay ' + i.total + ' birr', i.paynow && 'to pay now ' + i.paynow + ' birr'].filter(Boolean).join(' · ')) + '</p>' + (i.note ? '<p data-notr>“' + esc(i.note) + '”</p>' : '') +
        (r.status === 'new' ? '<div class="row" style="margin-top:10px"><a class="btn" href="tel:' + esc(r.phone) + '">Call</a>' + (r.kind === 'booking' ? '</div><p class="sub">Reception accepts it: open Reception, Rooms, Bookings.</p>' : '<button class="btn ghost" data-a="ask-done" data-id="' + r.id + '">Done</button><button class="btn ghost" data-a="ask-no" data-id="' + r.id + '">Could not help</button></div>') : '<p class="sub">' + (r.status === 'done' ? 'Done' : 'Could not help') + ' · ' + esc(r.handled_by || '') + '</p>') + '</div>'; };
    return '<h2>Requests</h2><p class="lead">What guests asked for on the lobby page. Each one also goes to Telegram. Call them back, then mark it.</p>' +
      (open.length ? open.map(row).join('') : '<p class="note plain">No new requests.</p>') + (done.length ? '<h3 style="margin:18px 0 8px">Handled</h3>' + done.map(row).join('') : '') +
      '<button class="btn ghost wide" data-a="ask-reload">Check again</button>';
  };
  window.viewVisits = function () {
    if (!X.visits) { loadVisits(); return '<h2>Visitors</h2><p class="lead">Loading…</p>'; }
    const days = {}, src = {}, pages = {};
    X.visits.forEach(r => { const d = String(r.day).slice(0, 10); days[d] = days[d] || { v: 0, n: 0 }; days[d].v += r.views; days[d].n += r.visitors; src[r.src || 'direct'] = (src[r.src || 'direct'] || 0) + r.visitors; pages[r.page] = (pages[r.page] || 0) + r.views; });
    const list = []; for (let i = X.days - 1; i >= 0; i--) { const d = new Date(Date.now() + 3 * 3600000 - i * 864e5).toISOString().slice(0, 10); list.push([d, days[d] || { v: 0, n: 0 }]); }
    const max = Math.max(1, ...list.map(x => x[1].n)), tot = list.reduce((s, x) => s + x[1].n, 0), wk = list.slice(-7).reduce((s, x) => s + x[1].n, 0), td = list[list.length - 1][1].n;
    const SRC = { qr: 'QR code', link: 'A link (WhatsApp, Telegram, Google…)', menu: 'Room menu QR', direct: 'Typed or saved', tv: 'TV screen' };
    return '<h2>Visitors</h2><p class="lead">How many people opened the lobby page. Each phone counts once a day; nothing personal is kept.</p>' +
      '<div class="card"><div class="score"><div><b>' + td + '</b>today</div><div><b>' + wk + '</b>last 7 days</div><div><b>' + tot + '</b>last ' + X.days + ' days</div></div>' +
      '<div class="vbars" role="img" aria-label="Visitors per day">' + list.map(x => '<i style="height:' + Math.max(2, x[1].n / max * 100) + '%" title="' + x[0] + ': ' + x[1].n + '"></i>').join('') + '</div><p class="sub">' + dayText(new Date(list[0][0] + 'T00:00:00Z')) + ' to today</p></div>' +
      '<div class="card"><h3>Where they came from</h3>' + (Object.keys(src).length ? Object.keys(src).sort((a, b) => src[b] - src[a]).map(k => '<div class="meta" style="padding:4px 0"><span>' + esc(SRC[k] || k) + '</span><b>' + src[k] + '</b></div>').join('') : '<p class="sub">No visits yet.</p>') +
      '<p class="sub" style="margin-top:8px">Share the lobby link with “?src=” and a word to see it here, for example ' + esc(lobbyUrl('facebook')) + '</p></div>' +
      '<div class="seg" role="group" aria-label="How many days">' + [7, 30, 90].map(n => '<label><input type="radio" name="vdays" value="' + n + '"' + (X.days === n ? ' checked' : '') + '><span>' + n + ' days</span></label>').join('') + '</div>';
  };

  /* More lobby content, under the Lobby text tab */
  function moreForm() {
    const c = S.content || {}, oc = c.occasions || {}, k = c.contact || {}, offers = (c.offers || []).concat([{}, {}]).slice(0, Math.max(3, (c.offers || []).length + 1)), menu = (c.menu || []);
    return '<form id="moreForm" novalidate><div class="err" role="alert" hidden></div>' +
      '<div class="card"><h3 style="margin-bottom:6px">House rules</h3><p class="sub" style="margin-bottom:10px">The usual rules are already written, in Amharic and English, and use your check-out time. Add only what is special in your hotel, one on each line.</p><label class="f">Extra rules in English<textarea id="hr_en" rows="3" maxlength="1500">' + esc((c.rules || {}).en || '') + '</textarea></label><label class="f">Extra rules in Amharic<textarea id="hr_am" rows="3" maxlength="1500">' + esc((c.rules || {}).am || '') + '</textarea></label><p class="sub">Do not write that the hotel is not responsible for lost things. In Ethiopian law (Civil Code, article 2669) such a rule has no effect.</p><a class="btn ghost wide" href="rules.html" target="_blank" rel="noopener">See the guest’s page</a></div>' +
      '<div class="card"><h3 style="margin-bottom:6px">Celebrations and getaways</h3><p class="sub" style="margin-bottom:10px">Stock photos show until you add your own in the Photos tab (choose the same kind).</p>' +
      Object.keys(OCCASIONS).map(x => '<label class="check"><input type="checkbox" id="oc_' + x + '"' + (oc[x] && oc[x].on === false ? '' : ' checked') + '>' + OCCASIONS[x][0] + '</label><label class="f"><span class="sr">' + OCCASIONS[x][0] + ' text</span><textarea id="ot_' + x + '" maxlength="400" rows="2" placeholder="' + esc(OCCASIONS[x][1]) + '">' + esc((oc[x] && oc[x].text) || '') + '</textarea></label>').join('') + '</div>' +
      '<div class="card"><h3 style="margin-bottom:10px">Contact and map</h3>' +
      [['phone', 'Reception phone', 'tel'], ['whatsapp', 'WhatsApp number', 'tel'], ['telegram', 'Telegram username', 'text'], ['address', 'Address', 'text'], ['map', 'Google Maps link or place name', 'text'], ['google', 'Google review link', 'url']].map(f => '<label class="f">' + f[1] + '<input id="ck_' + f[0] + '" type="' + f[2] + '" maxlength="300" value="' + esc(k[f[0]] || '') + '"' + (f[0] === 'google' ? ' placeholder="https://g.page/r/…/review"' : '') + '>' + (f[0] === 'google' ? '<small>Guests who give a good review are asked to review you on Google too.</small>' : '') + '</label>').join('') +
      '<label class="f">Ride apps reception uses<input id="ck_rides" maxlength="120" value="' + esc(c.rides || '') + '" placeholder="' + esc(RIDES) + '"></label></div>' +
      '<div class="card"><h3 style="margin-bottom:10px">Offers</h3>' + offers.map((o, i) => '<div class="offrow"><label class="f">Offer ' + (i + 1) + '<input id="of_t' + i + '" maxlength="80" value="' + esc(o.title || '') + '" placeholder="For example: Weekend getaway, 2 nights with breakfast"></label><label class="f">Details<input id="of_x' + i + '" maxlength="200" value="' + esc(o.text || '') + '"></label><label class="f">Ends on<input id="of_u' + i + '" type="date" value="' + esc(o.until || '') + '"></label></div>').join('') + '<p class="sub">An offer disappears by itself after its end date.</p></div>' +
      '<div class="card"><h3 style="margin-bottom:6px">Menu</h3><p class="sub" style="margin-bottom:10px">One dish per line: <b>Kind | Name | Description | Price</b>. For example: Breakfast | Firfir | With injera | 250</p>' +
      '<label class="f"><span class="sr">Menu</span><textarea id="mn_text" rows="8" maxlength="6000">' + esc(menu.map(m => [m.cat || '', m.name, m.desc || '', m.price || ''].join(' | ')).join('\n')) + '</textarea></label>' +
      '<label class="check"><input type="checkbox" id="mn_prices"' + (c.menuPrices ? ' checked' : '') + '>Show menu prices</label></div>' +
      '<button class="btn wide" type="submit">Save</button></form>' + qrCards();
  }
  function qrSvg(text) { if (typeof qrcode !== 'function') return ''; const qq = qrcode(0, 'M'); qq.addData(text); qq.make(); return qq.createSvgTag({ cellSize: 6, margin: 3, scalable: true }); }
  function qrCards() {
    const a = lobbyUrl('qr'), m = lobbyUrl('menu', '#menu');
    return '<div class="card qrs"><h3>QR codes to print</h3><div class="qrg"><figure><div class="qr">' + qrSvg(a) + '</div><figcaption>Lobby page<br><small>' + esc(a) + '</small></figcaption></figure>' +
      '<figure><div class="qr">' + qrSvg(m) + '</div><figcaption>Menu for the rooms<br><small>' + esc(m) + '</small></figcaption></figure></div><button class="btn ghost wide" data-a="qr-print">Print the QR codes</button></div>';
  }
  const _text = viewText;
  window.viewText = function () { return _text() + moreForm(); };

  document.addEventListener('change', e => { if (e.target.name === 'vdays') { X.days = Number(e.target.value); X.visits = null; render(); } });
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-a^="ask-"],[data-a="qr-print"]'); if (!el) return;
    const a = el.dataset.a;
    if (a === 'ask-reload') { X.asks = null; render(); return; }
    if (a === 'qr-print') { const w = window.open('', '_blank'); if (w) { w.document.write('<title>QR codes</title><style>body{font:16px Arial;text-align:center}figure{display:inline-block;margin:20px;width:300px}svg{width:260px;height:260px}</style>' + q('.qrg').innerHTML); w.document.close(); w.print(); } return; }
    el.disabled = true;
    try { const r = await A('set_request_status', { p_id: Number(el.dataset.id), p_status: a === 'ask-done' ? 'done' : 'no' }); if (!r.ok) { toast(failText(r)); el.disabled = false; return; } await loadAsks(); }
    catch (x) { toast('No connection. Try again.'); el.disabled = false; }
  });
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'moreForm') return;
    e.preventDefault(); e.stopImmediatePropagation();
    const c = Object.assign({}, S.content || {}), v = id => (q('#' + id) ? q('#' + id).value.trim() : '');
    c.occasions = {}; Object.keys(OCCASIONS).forEach(x => { c.occasions[x] = { on: q('#oc_' + x).checked, text: v('ot_' + x) }; });
    c.contact = {}; ['phone', 'whatsapp', 'telegram', 'address', 'map', 'google'].forEach(x => { if (v('ck_' + x)) c.contact[x] = v('ck_' + x); });
    if (c.contact.google && !/^https:\/\//.test(c.contact.google)) { const er = e.target.querySelector('.err'); er.textContent = 'The Google review link must start with https://'; er.hidden = false; return; }
    c.rides = v('ck_rides'); c.rules = { en: v('hr_en'), am: v('hr_am') };
    c.offers = []; for (let i = 0; q('#of_t' + i); i++) if (v('of_t' + i)) c.offers.push({ title: v('of_t' + i), text: v('of_x' + i), until: v('of_u' + i) });
    c.menu = v('mn_text').split('\n').map(l => l.split('|').map(x => x.trim())).filter(p => p.some(Boolean)).map(p => p.length === 1 ? { name: p[0] } : { cat: p[0], name: p[1] || '', desc: p[2] || '', price: (p[3] || '').replace(/[^0-9.]/g, '') }).filter(m => m.name).slice(0, 150);
    c.menuPrices = q('#mn_prices').checked;
    try { const r = await A('set_outreach', { p_data: c }); if (!r.ok) { toast(failText(r)); return; } S.content = c; toast('Saved. The lobby page shows it within a few minutes.'); render(); }
    catch (x) { toast('No connection. Try again.'); }
  }, true);

  const css = document.createElement('style');
  css.textContent = '.vbars{display:flex;align-items:flex-end;gap:2px;height:120px;margin:12px 0 6px}.vbars i{flex:1;background:var(--brand);border-radius:3px 3px 0 0;min-height:2px}@media (prefers-color-scheme:dark){.vbars i{background:var(--brass)}}' +
    '.offrow{border-bottom:1px solid var(--line);margin-bottom:10px}.qrg{display:flex;flex-wrap:wrap;gap:16px;justify-content:center}.qrg figure{margin:0;text-align:center;flex:1 1 200px}.qrg .qr svg{width:180px;height:180px;background:#fff;border-radius:8px}.qrg small{font-size:11px;color:var(--ink2);word-break:break-all}' +
    'nav.tabs button{font-size:13.5px;padding:0 2px;line-height:1.15}.card .meta{display:flex;justify-content:space-between;gap:10px;color:var(--ink2);font-size:14px}';
  document.head.appendChild(css);
})();
