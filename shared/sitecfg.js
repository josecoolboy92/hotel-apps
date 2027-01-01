/* What the website, the lobby page and the counter TV show, plus the website's rooms, online booking and outside services.
   Used by the management (Costs) app and the Outreach staff app. The host app loads the outreach content, calls
   HSiteCfg.view(content) to draw the form and HSiteCfg.read(content) to get the changed content, then saves it with set_outreach.
   Storage: content.site[key] for the website, content.pages[key] for the lobby page (as before), content.tv[key] for the TV. */
(function () {
  'use strict';
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* key, name, on the website, on the lobby page, on the TV (null = not shown there at all) */
  const SECTIONS = [
    ['photos', 'Photos of the hotel', true, true, true], ['look', 'Video of the hotel', null, true, true], ['rooms', 'Rooms and their photos', true, null, null], ['prices', 'Room prices', true, true, true],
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
  /* Amharic defaults, used when the owner has not written their own */
  const ROOMS_AM = {
    suite_b: ['ዴሉክስ ፓኖራማ ስዊት', 'የእኛ ምርጥ ክፍል፤ ወደ መንገዱ የሚያይ የግል በረንዳ፣ የመቀመጫ ቦታ፣ አነስተኛ ኩሽና እና ሚኒ ፍሪጅ።'],
    suite: ['ዴሉክስ ስዊት', 'ለመኖርም ለመሥራትም ሰፊ፤ አነስተኛ ኩሽና እና ሚኒ ፍሪጅ ያለው። ለረጅም ቆይታ ጸጥና ምቹ።'],
    queen_b: ['ሱፒሪየር በረንዳ ኩዊን', 'ኩዊን አልጋ እና መንገዱን የሚያይ የራስዎ በረንዳ። ንጹህ አየር፣ የጠዋት ብርሃን እና ጸጥ ያለ ሌሊት።'],
    twin_b: ['ሱፒሪየር ትዊን ከበረንዳ ጋር', 'ሁለት አልጋዎች እና የግል በረንዳ። አብረው ለሚጓዙ ጓደኞች፣ ባልደረቦች እና ቤተሰቦች።'],
    twin: ['ክላሲክ ትዊን', 'ሁለት ምቹ አልጋዎች፣ ሙቅ ሻወር እና ለእረፍትዎ የሚያስፈልገው ሁሉ።'],
    standard: ['ክላሲክ ኩዊን', 'ምቹ ኩዊን አልጋ፣ ሙቅ ሻወር፣ ቴሌቪዥን እና ዋይፋይ። የሚያስፈልግዎ ሁሉ።'],
    small: ['ኮዚ ደብል', 'አነስ ያለ ምቹ ክፍል በተሻለ ዋጋችን። ለአንድ እንግዳ ወይም ለአጭር ቆይታ ተስማሚ።']
  };
  const OUTSIDE_AM = {
    airport: ['ከኤርፖርት መቀበልና ማድረስ', 'ቦሌ ኤርፖርት ተቀብለን ወደ ሆቴሉ እናመጣዎታለን፣ ወይም በሰዓቱ እናደርስዎታለን።'],
    tours: ['የከተማ ጉብኝት', 'እንጦጦ፣ መርካቶ፣ ብሔራዊ ሙዚየም እና ሌሎችም፣ ከተማዋን ከሚያውቅ ታማኝ ሹፌር ጋር።'],
    events: ['ስብሰባዎችና አነስተኛ ዝግጅቶች', 'ለስብሰባ፣ ለልደት እና ለቤተሰብ ዝግጅቶች ቦታ እና ምግብ።'],
    laundry: ['ልብስ እጥበትና ደረቅ እጥበት', 'ታጥቦ፣ ተተኩሶ በዚያው ቀን ወይም በማግስቱ ይመለሳል፤ ለእንግዶችም ለጎብኚዎችም።'],
    takeaway: ['የሚወሰድ ምግብ', 'ከኩሽናችን ወይም ከአቅራቢያ ምግብ ቤቶች ይዘዙ፤ ይውሰዱ ወይም እናመጣልዎታለን።'],
    carhire: ['መኪና ከሹፌር ጋር', 'ለሥራ ወይም ለቤተሰብ ጉብኝት በሰዓት ወይም በቀን መኪና ከሹፌር ጋር ይከራዩ።']
  };
  const POLICY_AM = 'ከጠዋቱ 4:00 ሰዓት (10:00 AM) ጀምሮ መግባት ይቻላል። በማግስቱ ጠዋት 4:00 ሰዓት መውጣት፤ እስከ ቀኑ 6:00 ሰዓት (12:00 noon) ያለ ክፍያ መቆየት ይቻላል፣ ከዚያ በኋላ ሌላ ሌሊት ይከፈላል።\n' +
    'ከመድረሻው ቀን 24 ሰዓት በፊት ከሰረዙ የከፈሉት ሙሉ በሙሉ ይመለሳል።\n' +
    'በመድረሻው ቀን እስከ ምሽቱ 2:00 ሰዓት (8:00 PM) ካልደረሱ እና ካላሳወቁን ቦታ ማስያዣው ይሰረዛል፣ የተከፈለውም አይመለስም።\n' +
    'የያዙትን ዓይነት ክፍል መስጠት ካልቻልን እና ሌላ ካልፈለጉ ሙሉ ገንዘብዎ ይመለሳል።\n' +
    'ክፍያ የሚፈጸመው በቦታ ማስያዣ ገጹ ላይ በሚታዩት የሆቴሉ የራሱ ሂሳቦች ብቻ ነው። የዝውውር ደረሰኝዎን ያስቀምጡ።';
  const TEXT_DEF = { title: 'A calm room in the heart of the city', title_am: 'በከተማዋ እምብርት ጸጥ ያለ ክፍል',
    lead: 'Comfortable rooms and suites, hot water all day and a team that looks after you.', lead_am: 'ምቹ ክፍሎችና ስዊቶች፣ ቀኑን ሙሉ ሙቅ ውሃ እና እርስዎን የሚንከባከብ ቡድን።' };
  const onSite = (c, k) => { const s = (c && c.site) || {}; return s[k] === undefined ? !DEFAULT_OFF[k] : s[k] !== false; };
  const onLobby = (c, k) => { const p = (c && c.pages) || {}; return k === 'prices' ? p.prices === true : p[k] !== false; };
  const onTv = (c, k) => onLobby(c, k) && ((c && c.tv) || {})[k] !== false;
  const CSS = '.scf table{width:100%;border-collapse:collapse}.scf th,.scf td{padding:8px 4px;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle}.scf th.c,.scf td.c{text-align:center;width:64px}' +
    '.scf td.c input{width:26px;height:26px;accent-color:var(--brand,var(--accent,#1d4e89))}.scf .na{color:var(--ink2);font-size:.85rem}.scf h3{margin:0 0 6px}.scf .card{margin-bottom:14px}.scf textarea{min-height:120px}' +
    '.scf-room{border-top:1px solid var(--line);padding:12px 0}.scf-room h4{margin:0 0 4px;font-size:1.05rem}.scf-sel{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.scf-sel img{width:84px;height:63px;object-fit:cover;border-radius:6px;background:var(--line)}' +
    '.scf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin-top:10px}.scf-ph{padding:0;border:3px solid transparent;border-radius:8px;background:var(--line);aspect-ratio:4/3;overflow:hidden;cursor:pointer}.scf-ph img{width:100%;height:100%;object-fit:cover;display:block}.scf-ph.on{border-color:var(--brand,var(--accent,#1d4e89))}' +
    '.scf .two{display:grid;grid-template-columns:1fr;gap:0 12px}@media(min-width:640px){.scf .two{grid-template-columns:1fr 1fr}}';
  function css() { if (document.getElementById('scfCss')) return; const s = document.createElement('style'); s.id = 'scfCss'; s.textContent = CSS; document.head.appendChild(s); }

  let OPTS = {}, THUMBS = {};
  const isTile = p => /^tile_/.test(p.category || '');
  function thumb(id) { if (!THUMBS[id]) THUMBS[id] = (OPTS.photoData ? OPTS.photoData(id) : Promise.resolve(null)).catch(() => null); return THUMBS[id]; }
  function loadThumbs(root) { (root || document).querySelectorAll('img[data-tid]').forEach(im => { if (im.src) return; thumb(Number(im.dataset.tid)).then(d => { if (d) im.src = d; }); }); }
  const pick = (id, sel) => '<button type="button" class="scf-ph' + (sel ? ' on' : '') + '" data-scf-ph="' + id + '" aria-pressed="' + (sel ? 'true' : 'false') + '"><img data-tid="' + id + '" alt=""></button>';
  function selHtml(ids) { return ids.length ? ids.map(id => '<img data-tid="' + id + '" alt="">').join('') : '<span class="sub">No photo chosen: the website shows photos marked with this room type, or a sample photo.</span>'; }
  function view(c, opts) {
    css(); c = c || {}; OPTS = opts = opts || {};
    const rn = c.roomNames || {}, bk = c.booking || {}, out = c.outside || {}, base = opts.base || '', tx = c.siteText || {};
    const box = (id, on, avail) => avail === null ? '<td class="c na">\u2013</td>' : '<td class="c"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + ' aria-label="' + id + '"></td>';
    const pair = (id, lab, v, vam, ph, pham, max, area) => '<div class="two"><label class="f">' + lab + ' (English)' + (area ? '<textarea id="tx_' + id + '" maxlength="' + max + '" placeholder="' + e(ph) + '">' + e(v || '') + '</textarea>' : '<input id="tx_' + id + '" maxlength="' + max + '" value="' + e(v || '') + '" placeholder="' + e(ph) + '">') + '</label>' +
      '<label class="f">' + lab + ' (Amharic)' + (area ? '<textarea id="tx_' + id + '_am" maxlength="' + max + '" lang="am" placeholder="' + e(pham) + '">' + e(vam || '') + '</textarea>' : '<input id="tx_' + id + '_am" lang="am" maxlength="' + max + '" value="' + e(vam || '') + '" placeholder="' + e(pham) + '">') + '</label></div>';
    const html = '<div class="scf"><form id="scfForm" novalidate><div class="err" role="alert" hidden></div>' +
      '<div class="card"><h3>What shows where</h3><p class="sub" style="margin-bottom:8px">Tick what each screen shows. Anything unticked disappears there within a few minutes; your text and photos are kept.</p>' +
      '<div class="scroll" tabindex="0"><table><tr><th>Part</th><th class="c">Website</th><th class="c">Lobby page</th><th class="c">TV</th></tr>' +
      SECTIONS.map(s => '<tr><td>' + e(s[1]) + '</td>' + box('sw_' + s[0], onSite(c, s[0]), s[2]) + box('sl_' + s[0], onLobby(c, s[0]), s[3]) + box('st_' + s[0], onTv(c, s[0]), s[4]) + '</tr>').join('') + '</table></div>' +
      '<label class="check" style="margin-top:10px"><input type="checkbox" id="tv_sound"' + ((c.tv || {}).sound === true ? ' checked' : '') + '>Play the hotel video with sound on the TV</label>' +
      '<p class="sub" style="margin-top:8px">The TV only shows what the lobby page shows. Prices and online booking start off; turn them on when you are ready. The free website never takes bookings; it shows \u201cAsk for a room\u201d and your phone instead.</p>' +
      (base ? '<p style="margin-top:8px"><a href="' + base + 'site/" target="_blank" rel="noopener">Website with booking</a> \u00b7 <a href="' + base + 'info/" target="_blank" rel="noopener">Free website</a> \u00b7 <a href="' + base + 'outreach/index.html" target="_blank" rel="noopener">Lobby page</a> \u00b7 <a href="' + base + 'wall/" target="_blank" rel="noopener">TV screen</a></p>' : '') + '</div>' +
      '<div class="card"><h3>The hotel\u2019s words</h3><p class="sub" style="margin-bottom:8px">Shown at the top of the website, in English and in Amharic. Leave a box empty to use the words in grey.</p>' +
      pair('name', 'Hotel name', tx.name, tx.name_am, 'Your hotel name', 'የሆቴሉ ስም', 60) + pair('slogan', 'Slogan', tx.slogan, tx.slogan_am, 'Your quiet home in Addis Ababa', 'በአዲስ አበባ ጸጥ ያለ ቤትዎ', 120) +
      pair('title', 'Big heading', tx.title, tx.title_am, TEXT_DEF.title, TEXT_DEF.title_am, 80) + pair('lead', 'Line under the heading', tx.lead, tx.lead_am, TEXT_DEF.lead, TEXT_DEF.lead_am, 200) +
      pair('about', 'About the hotel', tx.about, tx.about_am, 'A few sentences about the hotel, the area and what makes a stay here good.', 'ስለ ሆቴሉ፣ ስለ አካባቢው እና እዚህ መቆየትን ምን ጥሩ እንደሚያደርገው ጥቂት ዓረፍተ ነገሮች።', 1200, true) + '</div>' +
      '<div class="card"><h3>Rooms on the website</h3><p class="sub" style="margin-bottom:8px">Name, words and photos for each kind of room, in English and Amharic. The first photo you choose is the main one.</p>' +
      TYPE_ORDER.map(k => { const r = rn[k] || {}, ids = (r.photos || []).filter(id => (opts.photos || []).some(p => p.id === id));
        return '<div class="scf-room"><h4>' + e(r.name || ROOMS[k][0]) + '</h4><div class="two"><label class="f">Name (English)<input id="rn_' + k + '" maxlength="40" value="' + e(r.name || '') + '" placeholder="' + e(ROOMS[k][0]) + '"></label>' +
          '<label class="f">Name (Amharic)<input id="rna_' + k + '" lang="am" maxlength="40" value="' + e(r.name_am || '') + '" placeholder="' + e(ROOMS_AM[k][0]) + '"></label>' +
          '<label class="f">About it (English)<input id="rt_' + k + '" maxlength="220" value="' + e(r.text || '') + '" placeholder="' + e(ROOMS[k][1]) + '"></label>' +
          '<label class="f">About it (Amharic)<input id="rta_' + k + '" lang="am" maxlength="220" value="' + e(r.text_am || '') + '" placeholder="' + e(ROOMS_AM[k][1]) + '"></label></div>' +
          '<input type="hidden" id="rp_' + k + '" value="' + ids.join(',') + '"><p class="flab" style="margin:10px 0 6px">Photos</p><div class="scf-sel" id="rs_' + k + '">' + selHtml(ids) + '</div>' +
          (opts.photoData ? '<div class="row" style="margin-top:8px"><button type="button" class="btn ghost" data-scf-pick="' + k + '">Choose photos</button>' +
            (opts.upload ? '<label class="btn ghost" style="position:relative;overflow:hidden">Add a new photo<input type="file" accept="image/*" data-scf-up="' + k + '" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>' : '') + '</div><div class="scf-grid" id="rg_' + k + '" hidden></div>' : '') + '</div>'; }).join('') + '</div>' +
      '<div class="card"><h3>Book online</h3><p class="sub" style="margin-bottom:8px">Guests pay only into the hotel\u2019s first accounts. Each booking goes to Telegram and to Requests in the Outreach app; reception confirms it and records the payment as first account.</p>' +
      '<div class="two"><label class="f">Bank<input id="bk_bank" maxlength="40" value="' + e(bk.bank || 'Commercial Bank of Ethiopia') + '"></label><label class="f">First bank account number<input id="bk_acct" maxlength="30" inputmode="numeric" value="' + e(bk.acct || '') + '"></label>' +
      '<label class="f">Account name<input id="bk_name" maxlength="60" value="' + e(bk.acctName || '') + '"></label><label class="f">First Telebirr number<input id="bk_tele" maxlength="16" inputmode="tel" value="' + e(bk.tele || '') + '"></label></div>' +
      '<label class="f">What the guest pays to book<select id="bk_dep">' + [['full', 'The full stay'], ['half', 'At least half of the stay'], ['night', 'The first night'], ['none', 'Nothing now: pay on arrival']].map(x => '<option value="' + x[0] + '"' + ((bk.deposit || 'night') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label>' +
      '<div class="two"><label class="f">Cancellation policy (English)<textarea id="bk_pol" maxlength="1500">' + e(bk.policy || POLICY) + '</textarea><small>One rule per line.</small></label>' +
      '<label class="f">Cancellation policy (Amharic)<textarea id="bk_pola" lang="am" maxlength="1500">' + e(bk.policy_am || POLICY_AM) + '</textarea><small>One rule per line.</small></label></div>' +
      '<p class="sub">Online booking only opens when it is ticked under Website above and a first account number or Telebirr number is filled in.</p></div>' +
      '<div class="card"><h3>Services outside the hotel</h3><p class="sub" style="margin-bottom:8px">Shown under \u201cBeyond your room\u201d. Guests and visitors can ask for each one; the request goes to Telegram.</p>' +
      Object.keys(OUTSIDE).map(k => { const o = out[k] || {}; return '<label class="check"><input type="checkbox" id="oo_' + k + '"' + (o.on === false ? '' : ' checked') + '>' + e(OUTSIDE[k][0]) + '</label>' +
        '<div class="two"><label class="f">Words (English)<input id="ot_' + k + '" maxlength="200" value="' + e(o.text || '') + '" placeholder="' + e(OUTSIDE[k][1]) + '"></label><label class="f">Words (Amharic)<input id="ota_' + k + '" lang="am" maxlength="200" value="' + e(o.text_am || '') + '" placeholder="' + e(OUTSIDE_AM[k][1]) + '"></label></div>'; }).join('') + '</div>' +
      '<button class="btn wide" type="submit">Save</button></form></div>';
    setTimeout(() => loadThumbs(document.querySelector('.scf')), 0);
    return html;
  }
  function setSel(k, ids) { const h = document.getElementById('rp_' + k), s = document.getElementById('rs_' + k); if (h) h.value = ids.join(','); if (s) { s.innerHTML = selHtml(ids); loadThumbs(s); } }
  const idsOf = k => { const h = document.getElementById('rp_' + k); return h && h.value ? h.value.split(',').map(Number).filter(Boolean) : []; };
  document.addEventListener('click', ev => {
    const pb = ev.target.closest('[data-scf-pick]');
    if (pb) { const k = pb.dataset.scfPick, g = document.getElementById('rg_' + k); if (!g) return; g.hidden = !g.hidden; pb.textContent = g.hidden ? 'Choose photos' : 'Done choosing';
      if (!g.hidden) { const ph = (OPTS.photos || []).filter(p => !isTile(p)), sel = idsOf(k);
        g.innerHTML = ph.length ? ph.map(p => pick(p.id, sel.indexOf(p.id) >= 0)).join('') : '<p class="sub">No photos yet. Add one with \u201cAdd a new photo\u201d, or in the Outreach app.</p>'; loadThumbs(g); } return; }
    const t = ev.target.closest('[data-scf-ph]');
    if (t) { const g = t.closest('.scf-grid'), k = g.id.slice(3), id = Number(t.dataset.scfPh), ids = idsOf(k), i = ids.indexOf(id);
      if (i >= 0) ids.splice(i, 1); else ids.push(id); t.classList.toggle('on', i < 0); t.setAttribute('aria-pressed', i < 0 ? 'true' : 'false'); setSel(k, ids); }
  });
  document.addEventListener('change', async ev => {
    const inp = ev.target; if (!inp || !inp.dataset || !inp.dataset.scfUp || !inp.files || !inp.files[0]) return;
    const k = inp.dataset.scfUp, lab = inp.parentNode, old = lab.firstChild.textContent; lab.firstChild.textContent = 'Sending…';
    try { const r = await OPTS.upload(inp.files[0], k); lab.firstChild.textContent = old; inp.value = '';
      if (r && r.ok) { (OPTS.photos = OPTS.photos || []).push({ id: r.id, category: k, caption: '' }); const ids = idsOf(k); ids.push(r.id); setSel(k, ids);
        const g = document.getElementById('rg_' + k); if (g && !g.hidden) { g.insertAdjacentHTML('beforeend', pick(r.id, true)); loadThumbs(g); } }
      else alert(r && r.error === 'too_many' ? 'There are already 150 photos. Delete some in the Outreach app first.' : 'The photo did not send. Try again.'); }
    catch (x) { lab.firstChild.textContent = old; alert('The photo could not be read or sent. Try another photo.'); }
  });
  function read(c0) {
    const c = JSON.parse(JSON.stringify(c0 || {})), q = id => document.getElementById(id), v = id => (q(id) ? q(id).value.trim() : '');
    c.site = c.site || {}; c.pages = c.pages || {}; c.tv = c.tv || {};
    SECTIONS.forEach(s => { const k = s[0];
      if (s[2] !== null && q('sw_' + k)) c.site[k] = q('sw_' + k).checked;
      if (s[3] !== null && q('sl_' + k)) c.pages[k] = q('sl_' + k).checked;
      if (s[4] !== null && q('st_' + k)) c.tv[k] = q('st_' + k).checked; });
    if (q('tv_sound')) c.tv.sound = q('tv_sound').checked;
    c.siteText = {}; ['name', 'slogan', 'title', 'lead', 'about'].forEach(k => { const a = v('tx_' + k), b = v('tx_' + k + '_am'); if (a) c.siteText[k] = a; if (b) c.siteText[k + '_am'] = b; });
    c.roomNames = {}; TYPE_ORDER.forEach(k => { const r = { name: v('rn_' + k), text: v('rt_' + k), name_am: v('rna_' + k), text_am: v('rta_' + k), photos: idsOf(k) };
      if (r.name || r.text || r.name_am || r.text_am || r.photos.length) c.roomNames[k] = r; });
    const pol = v('bk_pol'), pola = v('bk_pola');
    c.booking = { bank: v('bk_bank'), acct: v('bk_acct').replace(/\s+/g, ''), acctName: v('bk_name'), tele: v('bk_tele').replace(/[^\d+]/g, ''), deposit: (q('bk_dep') || {}).value || 'night',
      policy: pol && pol !== POLICY ? pol : '', policy_am: pola && pola !== POLICY_AM ? pola : '' };
    c.booking.on = !!c.site.booking && !!(c.booking.acct || c.booking.tele || c.booking.deposit === 'none');
    c.outside = {}; Object.keys(OUTSIDE).forEach(k => { c.outside[k] = { on: !!(q('oo_' + k) && q('oo_' + k).checked), text: v('ot_' + k), text_am: v('ota_' + k) }; });
    return c;
  }
  window.HSiteCfg = { view: view, read: read, SECTIONS: SECTIONS, ROOMS: ROOMS, OUTSIDE: OUTSIDE, POLICY: POLICY, ROOMS_AM: ROOMS_AM, OUTSIDE_AM: OUTSIDE_AM, POLICY_AM: POLICY_AM, TEXT_DEF: TEXT_DEF, TYPE_ORDER: TYPE_ORDER, onSite: onSite, onLobby: onLobby, onTv: onTv };
})();
