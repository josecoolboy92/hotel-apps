/* What the website, the lobby page and the counter TV show, plus the website's rooms, online booking and outside services.
   Used by the management (Costs) app and the Outreach staff app. The host app loads the outreach content, calls
   HSiteCfg.view(content) to draw the form and HSiteCfg.read(content) to get the changed content, then saves it with set_outreach.
   Storage: content.site[key] for the website, content.pages[key] for the lobby page (as before), content.tv[key] for the TV. */
(function () {
  'use strict';
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* key, name, on the website, on the lobby page, on the TV (null = not shown there at all) */
  const SECTIONS = [
    ['photos', 'Photos of the hotel', true, true, true], ['rooms', 'Rooms and their photos', true, null, null], ['prices', 'Room prices', true, true, true],
    ['holidays', 'Holiday prices', true, true, true], ['booking', 'Book online', true, null, null], ['tiles', 'What we offer (amenities)', true, true, true],
    ['services', 'Guest services in the hotel', true, true, true], ['outside', 'Services outside the hotel', true, true, null], ['occasions', 'Celebrations and getaways', true, true, true],
    ['food', 'Food to your room', true, true, true], ['ride', 'Rides', true, true, true], ['offers', 'Offers', true, true, true], ['menu', 'Menu', null, true, true],
    ['request', 'Request form', true, true, null], ['reviews', 'Guest reviews', true, true, true], ['contact', 'Contact', true, true, true], ['map', 'Map and directions', true, true, null]
  ];
  /* off unless turned on: prices, and the website's booking until the payment accounts are in */
  const DEFAULT_OFF = { prices: true, holidays: true, booking: true };
  const TYPE_ORDER = ['suite_b', 'suite', 'queen_b', 'twin_b', 'twin', 'standard', 'small'];
  const ROOMS = {
    suite_b: ['Deluxe Panorama Suite', 'Our finest room: a private balcony over the street, a sitting area, a small kitchen and a mini fridge.'],
    suite: ['Deluxe Suite', 'Space to live and work, with a small kitchen and a mini fridge. Quiet and comfortable for longer stays.'],
    queen_b: ['Superior Balcony Queen', 'A queen bed and your own balcony with a view of the street. Fresh air, morning light and a calm night.'],
    twin_b: ['Superior Twin with Balcony', 'Two beds and a private balcony. Made for friends, colleagues and families travelling together.'],
    twin: ['Classic Twin', 'Two comfortable beds, hot shower and all you need for a restful stay.'],
    standard: ['Classic Queen', 'A comfortable queen bed, hot shower, TV and Wi-Fi. Everything you need, nothing you don\u2019t.'],
    small: ['Cozy Double', 'A smaller, snug room at our best price. Ideal for one guest or a short stay.']
  };
  const OUTSIDE = {
    airport: ['Airport pickup and drop-off', 'We meet you at Bole airport and bring you to the hotel, or take you back on time.'],
    tours: ['City tours', 'Entoto, Merkato, the National Museum and more, with a trusted driver who knows the city.'],
    events: ['Meetings and small events', 'Space and catering for meetings, birthdays and family gatherings.'],
    laundry: ['Laundry and dry cleaning', 'Washed, ironed and back the same or next day, for guests and visitors.'],
    takeaway: ['Food to take away', 'Order from our kitchen or nearby restaurants and pick it up or have it brought to you.'],
    carhire: ['Car with driver', 'Hire a car with a driver by the hour or the day for business or family visits.']
  };
  const POLICY = 'Check-in from 10:00 in the morning. Check-out by 10:00 the next morning; you may stay until 12:00 noon at no cost, after noon another night is charged.\n' +
    'Cancel at least 24 hours before the arrival day for a full refund of what you paid.\n' +
    'If you have not arrived by 8:00 PM on the arrival day and have not told us, the booking is cancelled and what you paid is not refunded.\n' +
    'If we cannot give you the room type you booked and you do not want another, you get a full refund.\n' +
    'Payments are made to the hotel\u2019s own accounts shown on the booking page only. Please keep your transfer receipt.';
  const onSite = (c, k) => { const s = (c && c.site) || {}; return s[k] === undefined ? !DEFAULT_OFF[k] : s[k] !== false; };
  const onLobby = (c, k) => { const p = (c && c.pages) || {}; return k === 'prices' ? p.prices === true : p[k] !== false; };
  const onTv = (c, k) => onLobby(c, k) && ((c && c.tv) || {})[k] !== false;
  const CSS = '.scf table{width:100%;border-collapse:collapse}.scf th,.scf td{padding:8px 4px;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle}.scf th.c,.scf td.c{text-align:center;width:64px}' +
    '.scf td.c input{width:26px;height:26px;accent-color:var(--brand,var(--accent,#1d4e89))}.scf .na{color:var(--ink2);font-size:.85rem}.scf h3{margin:0 0 6px}.scf .card{margin-bottom:14px}.scf textarea{min-height:120px}' +
    '.scf .two{display:grid;grid-template-columns:1fr;gap:0 12px}@media(min-width:640px){.scf .two{grid-template-columns:1fr 1fr}}';
  function css() { if (document.getElementById('scfCss')) return; const s = document.createElement('style'); s.id = 'scfCss'; s.textContent = CSS; document.head.appendChild(s); }

  function view(c, opts) {
    css(); c = c || {}; opts = opts || {};
    const rn = c.roomNames || {}, bk = c.booking || {}, out = c.outside || {}, base = opts.base || '';
    const box = (id, on, avail) => avail === null ? '<td class="c na">\u2013</td>' : '<td class="c"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + ' aria-label="' + id + '"></td>';
    return '<div class="scf"><form id="scfForm" novalidate><div class="err" role="alert" hidden></div>' +
      '<div class="card"><h3>What shows where</h3><p class="sub" style="margin-bottom:8px">Tick what each screen shows. Anything unticked disappears there within a few minutes; your text and photos are kept.</p>' +
      '<div class="scroll" tabindex="0"><table><tr><th>Part</th><th class="c">Website</th><th class="c">Lobby page</th><th class="c">TV</th></tr>' +
      SECTIONS.map(s => '<tr><td>' + e(s[1]) + '</td>' + box('sw_' + s[0], onSite(c, s[0]), s[2]) + box('sl_' + s[0], onLobby(c, s[0]), s[3]) + box('st_' + s[0], onTv(c, s[0]), s[4]) + '</tr>').join('') + '</table></div>' +
      '<p class="sub" style="margin-top:8px">The TV only shows what the lobby page shows. Prices and online booking start off; turn them on when you are ready.</p>' +
      (base ? '<p style="margin-top:8px"><a href="' + base + 'site/" target="_blank" rel="noopener">Open the website</a> \u00b7 <a href="' + base + 'outreach/index.html" target="_blank" rel="noopener">Lobby page</a> \u00b7 <a href="' + base + 'wall/" target="_blank" rel="noopener">TV screen</a></p>' : '') + '</div>' +
      '<div class="card"><h3>Room names on the website</h3><p class="sub" style="margin-bottom:8px">Guests see these names and words. Leave a box empty to use the name shown in grey.</p>' +
      TYPE_ORDER.map(k => { const r = rn[k] || {}; return '<div class="two"><label class="f">' + e(ROOMS[k][0]) + '<input id="rn_' + k + '" maxlength="40" value="' + e(r.name || '') + '" placeholder="' + e(ROOMS[k][0]) + '"></label>' +
        '<label class="f">About it<input id="rt_' + k + '" maxlength="220" value="' + e(r.text || '') + '" placeholder="' + e(ROOMS[k][1]) + '"></label></div>'; }).join('') + '</div>' +
      '<div class="card"><h3>Book online</h3><p class="sub" style="margin-bottom:8px">Guests pay only into the hotel\u2019s first accounts. Each booking goes to Telegram and to Requests in the Outreach app; reception confirms it and records the payment as first account.</p>' +
      '<div class="two"><label class="f">Bank<input id="bk_bank" maxlength="40" value="' + e(bk.bank || 'Commercial Bank of Ethiopia') + '"></label><label class="f">First bank account number<input id="bk_acct" maxlength="30" inputmode="numeric" value="' + e(bk.acct || '') + '"></label>' +
      '<label class="f">Account name<input id="bk_name" maxlength="60" value="' + e(bk.acctName || '') + '"></label><label class="f">First Telebirr number<input id="bk_tele" maxlength="16" inputmode="tel" value="' + e(bk.tele || '') + '"></label></div>' +
      '<label class="f">What the guest pays to book<select id="bk_dep">' + [['full', 'The full stay'], ['half', 'At least half of the stay'], ['night', 'The first night'], ['none', 'Nothing now: pay on arrival']].map(x => '<option value="' + x[0] + '"' + ((bk.deposit || 'night') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label>' +
      '<label class="f">Cancellation policy<textarea id="bk_pol" maxlength="1500">' + e(bk.policy || POLICY) + '</textarea><small>One rule per line. Shown before the guest books.</small></label>' +
      '<p class="sub">Online booking only opens when it is ticked under Website above and a first account number or Telebirr number is filled in.</p></div>' +
      '<div class="card"><h3>Services outside the hotel</h3><p class="sub" style="margin-bottom:8px">Shown under \u201cBeyond your room\u201d. Guests and visitors can ask for each one; the request goes to Telegram.</p>' +
      Object.keys(OUTSIDE).map(k => { const o = out[k] || {}; return '<label class="check"><input type="checkbox" id="oo_' + k + '"' + (o.on === false ? '' : ' checked') + '>' + e(OUTSIDE[k][0]) + '</label>' +
        '<label class="f">Words<input id="ot_' + k + '" maxlength="200" value="' + e(o.text || '') + '" placeholder="' + e(OUTSIDE[k][1]) + '"></label>'; }).join('') + '</div>' +
      '<button class="btn wide" type="submit">Save</button></form></div>';
  }
  function read(c0) {
    const c = JSON.parse(JSON.stringify(c0 || {})), q = id => document.getElementById(id), v = id => (q(id) ? q(id).value.trim() : '');
    c.site = c.site || {}; c.pages = c.pages || {}; c.tv = c.tv || {};
    SECTIONS.forEach(s => { const k = s[0];
      if (s[2] !== null && q('sw_' + k)) c.site[k] = q('sw_' + k).checked;
      if (s[3] !== null && q('sl_' + k)) c.pages[k] = q('sl_' + k).checked;
      if (s[4] !== null && q('st_' + k)) c.tv[k] = q('st_' + k).checked; });
    c.roomNames = {}; TYPE_ORDER.forEach(k => { const n = v('rn_' + k), t = v('rt_' + k); if (n || t) c.roomNames[k] = { name: n, text: t }; });
    const pol = v('bk_pol');
    c.booking = { bank: v('bk_bank'), acct: v('bk_acct').replace(/\s+/g, ''), acctName: v('bk_name'), tele: v('bk_tele').replace(/[^\d+]/g, ''), deposit: (q('bk_dep') || {}).value || 'night', policy: pol && pol !== POLICY ? pol : '' };
    c.booking.on = !!c.site.booking && !!(c.booking.acct || c.booking.tele || c.booking.deposit === 'none');
    c.outside = {}; Object.keys(OUTSIDE).forEach(k => { c.outside[k] = { on: !!(q('oo_' + k) && q('oo_' + k).checked), text: v('ot_' + k) }; });
    return c;
  }
  window.HSiteCfg = { view: view, read: read, SECTIONS: SECTIONS, ROOMS: ROOMS, OUTSIDE: OUTSIDE, POLICY: POLICY, TYPE_ORDER: TYPE_ORDER, onSite: onSite, onLobby: onLobby, onTv: onTv };
})();
