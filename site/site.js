/* The hotel's public website, in English and Amharic: rooms, photos, services, reviews, policies and, in the full version, online booking.
   Everything comes from what the owner and manager set in the apps; parts they switch off are not shown.
   config.js sets window.SITE_MODE: 'full' (booking when it is switched on) or 'info' (the free website: no booking, ask or call instead). */
(function () {
  'use strict';
  const SB_URL = 'https://kaacqwqjzautbfwuwjef.supabase.co';
  const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImthYWNxd3FqemF1dGJmd3V3amVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzODY4MTQsImV4cCI6MjEwOTk2MjgxNH0.hj299DvfPiDtuPnDDB1rAQyJe1h1Pp4HrkffmopVdbE';
  const MODE = window.SITE_MODE === 'info' ? 'info' : 'full';
  const CFG = window.HSiteCfg, A = window.SITE_ASSETS || '../';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let LANG = (() => { try { const l = new URLSearchParams(location.search).get('lang') || localStorage.getItem('site-lang'); if (l === 'am' || l === 'en') return l; } catch (e) { /* none */ } return (navigator.languages || [navigator.language || '']).some(l => /^am/i.test(l)) ? 'am' : 'en'; })();
  const AM = {
    'Book now': 'አሁን ይያዙ', 'Arrive': 'የሚገቡበት ቀን', 'Leave': 'የሚወጡበት ቀን', 'Guests': 'እንግዶች', 'See rooms': 'ክፍሎችን ይመልከቱ', 'Addis Ababa': 'አዲስ አበባ',
    'Stay with us': 'ከእኛ ጋር ይቆዩ', 'Rooms and suites': 'ክፍሎችና ስዊቶች', 'Every room has a hot shower, fresh linen every day, TV and free Wi-Fi.': 'እያንዳንዱ ክፍል ሙቅ ሻወር፣ በየቀኑ የሚቀየር አንሶላ፣ ቴሌቪዥን እና ነፃ ዋይፋይ አለው።',
    ' Prices are per night, VAT included.': ' ዋጋዎቹ ለአንድ ሌሊት ሲሆኑ ተ.እ.ታን ያካትታሉ።', ' Prices are per night, VAT not included.': ' ዋጋዎቹ ለአንድ ሌሊት ሲሆኑ ተ.እ.ታን አያካትቱም።',
    'rooms': 'ክፍሎች', 'Only one': 'አንድ ብቻ', 'From': 'ከ', 'a night': 'በሌሊት', 'birr': 'ብር', 'Book this room': 'ይህን ክፍል ይያዙ', 'Ask about this room': 'ስለዚህ ክፍል ይጠይቁ',
    'Take a look': 'ይመልከቱ', 'The hotel': 'ሆቴሉ', 'Comfort': 'ምቾት', 'What we offer': 'የምናቀርበው', 'During your stay': 'በቆይታዎ ወቅት', 'Guest services': 'የእንግዳ አገልግሎቶች',
    'Beyond your room': 'ከክፍልዎ ባሻገር', 'Services outside the hotel': 'ከሆቴሉ ውጪ የሚሰጡ አገልግሎቶች', 'For guests and visitors alike. Ask and we call you back to arrange it.': 'ለእንግዶችም ለጎብኚዎችም። ይጠይቁን፤ መልሰን ደውለን እናዘጋጃለን።',
    'Ask about it': 'ይጠይቁ', 'Make it special': 'ልዩ ያድርጉት', 'Celebrations and getaways': 'በዓላት እና የእረፍት ቆይታዎች', 'Plan it with us': 'ከእኛ ጋር ያቅዱ', 'Right now': 'አሁን', 'Offers': 'ቅናሾች', 'Until': 'እስከ',
    'Guests say': 'እንግዶች ምን ይላሉ', 'Reviews': 'አስተያየቶች', 'A guest': 'አንድ እንግዳ', 'Good to know': 'ማወቅ ያለብዎት', 'Stay and cancellation policy': 'የቆይታ እና የስረዛ ደንብ',
    'Find us': 'ያግኙን', 'Contact and directions': 'አድራሻ እና አቅጣጫ', 'Call': 'ይደውሉ', 'Message us': 'መልእክት ይላኩ', 'Address': 'አድራሻ', 'Directions': 'አቅጣጫ', 'About us': 'ስለ እኛ', 'Welcome': 'እንኳን ደህና መጡ',
    'Rooms': 'ክፍሎች', 'Photos': 'ፎቶዎች', 'Services': 'አገልግሎቶች', 'Beyond': 'ተጨማሪ', 'Contact': 'ያግኙን', 'Ask for a room': 'ክፍል ይጠይቁ', 'Contact us': 'ያግኙን',
    'Payments only to the hotel’s own accounts shown when you book.': 'ክፍያ የሚፈጸመው ሲይዙ በሚታዩት የሆቴሉ የራሱ ሂሳቦች ብቻ ነው።', 'Book your stay': 'ቆይታዎን ይያዙ',
    'Reception confirms your booking by phone, usually within an hour.': 'እንግዳ መቀበያው በአብዛኛው በአንድ ሰዓት ውስጥ በስልክ ያረጋግጥልዎታል።', 'Tell us what you need and we call you back.': 'የሚፈልጉትን ይንገሩን፤ መልሰን እንደውልልዎታለን።',
    'Room': 'ክፍል', 'Arriving around': 'የሚደርሱበት ሰዓት', 'Your full name': 'ሙሉ ስምዎ', 'Phone': 'ስልክ', 'How you pay': 'የሚከፍሉበት መንገድ', 'Bank transfer': 'የባንክ ዝውውር', ', first account': '፣ የመጀመሪያው ሂሳብ',
    'To the hotel’s first Telebirr': 'ወደ ሆቴሉ የመጀመሪያ ቴሌብር', 'Pay when you arrive': 'ሲደርሱ ይክፈሉ', 'Cash, transfer or Telebirr at reception': 'በእንግዳ መቀበያ በጥሬ ገንዘብ፣ በዝውውር ወይም በቴሌብር',
    'Anything we should know': 'ማወቅ ያለብን ነገር ካለ', 'Late arrival, a celebration, airport pickup…': 'ዘግይቶ መድረስ፣ በዓል፣ ከኤርፖርት መቀበል…', 'Send my booking': 'ቦታ ማስያዣዬን ላክ', 'Send': 'ላክ',
    'The hotel never asks for card numbers or passwords. Pay only to the accounts shown here.': 'ሆቴሉ የካርድ ቁጥር ወይም የይለፍ ቃል በፍጹም አይጠይቅም። እዚህ በሚታዩት ሂሳቦች ብቻ ይክፈሉ።',
    'night': 'ሌሊት', 'nights': 'ሌሊቶች', 'Stay': 'ቆይታ', 'To pay now': 'አሁን የሚከፈል', 'Price': 'ዋጋ', 'Reception tells you the price when they call': 'ዋጋውን እንግዳ መቀበያው ሲደውል ይነግርዎታል',
    'Copy': 'ቅዳ', 'Copied': 'ተቀድቷል', 'Transaction number from your transfer': 'የዝውውሩ የግብይት ቁጥር', 'Telebirr transaction number': 'የቴሌብር የግብይት ቁጥር', 'the amount': 'መጠኑን',
    'Send {x}, then type the number on your receipt here.': '{x} ይላኩ፣ ከዚያ በደረሰኝዎ ላይ ያለውን ቁጥር እዚህ ይጻፉ።', 'Send {x}, then type the transaction number from the SMS.': '{x} ይላኩ፣ ከዚያ በኤስኤምኤስ የመጣውን የግብይት ቁጥር ይጻፉ።',
    'I have read the stay and cancellation policy.': 'የቆይታ እና የስረዛ ደንቡን አንብቤያለሁ።', 'Read the policy': 'ደንቡን ያንብቡ',
    'Choose the arrival and leaving days; leaving must be after arriving.': 'የሚገቡበትንና የሚወጡበትን ቀን ይምረጡ፤ የሚወጡበት ቀን ከሚገቡበት በኋላ መሆን አለበት።', 'Type your full name.': 'ሙሉ ስምዎን ይጻፉ።',
    'Type a phone number we can call, for example 0911 234567.': 'የምንደውልበትን ስልክ ቁጥር ይጻፉ፤ ለምሳሌ 0911 234567።', 'Type the transaction number from your transfer, so reception can find your payment.': 'እንግዳ መቀበያው ክፍያዎን እንዲያገኝ የዝውውሩን የግብይት ቁጥር ይጻፉ።',
    'Please read and tick the stay and cancellation policy.': 'እባክዎ የቆይታ እና የስረዛ ደንቡን አንብበው ምልክት ያድርጉ።', 'Sending…': 'በመላክ ላይ…', 'Try again': 'እንደገና ይሞክሩ',
    'You have sent several requests today. Please call us instead.': 'ዛሬ ብዙ ጥያቄዎችን ልከዋል። እባክዎ ይደውሉልን።', 'Many people are booking right now. Try again in a few minutes.': 'አሁን ብዙ ሰዎች እየያዙ ነው። ከጥቂት ደቂቃዎች በኋላ ይሞክሩ።',
    'Bookings open up to 60 days ahead and for up to 30 nights.': 'ቦታ ማስያዝ የሚቻለው እስከ 60 ቀናት አስቀድሞ እና እስከ 30 ሌሊቶች ድረስ ነው።', 'Online booking is closed right now. Please call us.': 'የኦንላይን ቦታ ማስያዝ አሁን ዝግ ነው። እባክዎ ይደውሉልን።',
    'This type of room is full on those days. Choose another room or other days.': 'ይህ ዓይነት ክፍል በእነዚያ ቀናት ሞልቷል። ሌላ ክፍል ወይም ሌሎች ቀናት ይምረጡ።', 'full': 'ሞልቷል', 'Only {n} left for these days.': 'ለእነዚህ ቀናት የቀረው {n} ብቻ ነው።',
    'That did not go through. Check the details and try again.': 'አልተላከም። ዝርዝሩን አረጋግጠው እንደገና ይሞክሩ።', 'No connection. Check your internet and try again.': 'ግንኙነት የለም። ኢንተርኔትዎን አረጋግጠው እንደገና ይሞክሩ።',
    'Thank you': 'እናመሰግናለን', 'Your booking {r} is with reception. They call you on {p} to confirm.': 'ቦታ ማስያዣዎ {r} ለእንግዳ መቀበያ ደርሷል። ለማረጋገጥ በ{p} ይደውሉልዎታል።',
    'We received your request and call you on {p} soon.': 'ጥያቄዎ ደርሶናል፤ በቅርቡ በ{p} እንደውልልዎታለን።', 'Transaction': 'የግብይት ቁጥር',
    'Keep your transfer receipt. If we cannot give you the room you booked and you do not want another, you get a full refund.': 'የዝውውር ደረሰኝዎን ያስቀምጡ። የያዙትን ዓይነት ክፍል መስጠት ካልቻልን እና ሌላ ካልፈለጉ ሙሉ ገንዘብዎ ይመለሳል።',
    'Close': 'ዝጋ', 'When': 'መቼ', 'Details': 'ዝርዝር', 'Your name': 'ስምዎ', 'Type your name.': 'ስምዎን ይጻፉ።', 'Type a phone number we can call.': 'የምንደውልበትን ስልክ ቁጥር ይጻፉ።',
    'That did not go through. Try again.': 'አልተላከም። እንደገና ይሞክሩ።', 'No connection. Try again.': 'ግንኙነት የለም። እንደገና ይሞክሩ።', 'We call you on {p} soon.': 'በቅርቡ በ{p} እንደውልልዎታለን።',
    'Welcome to {n}': 'እንኳን ወደ {n} በደህና መጡ', 'Loading…': 'በመጫን ላይ…', 'The page could not load. Check your internet and refresh.': 'ገጹ አልተከፈተም። ኢንተርኔትዎን አረጋግጠው እንደገና ይክፈቱ።',
    'Call us to book': 'ለመያዝ ይደውሉልን', 'Rooms and online booking': 'ክፍሎች እና ኦንላይን ቦታ ማስያዝ', 'Skip to the content': 'ወደ ይዘቱ ይዝለሉ', 'Previous photos': 'ቀዳሚ ፎቶዎች', 'Next photos': 'ቀጣይ ፎቶዎች',
    'Balcony': 'በረንዳ', 'Kitchenette': 'አነስተኛ ኩሽና', 'Mini fridge': 'ሚኒ ፍሪጅ', 'Sitting area': 'የመቀመጫ ቦታ', 'Queen bed': 'ኩዊን አልጋ', 'Private balcony': 'የግል በረንዳ', 'Street view': 'የመንገድ እይታ',
    'Two beds': 'ሁለት አልጋዎች', 'Double bed': 'ደብል አልጋ', 'Best price': 'ተመጣጣኝ ዋጋ',
    'Free Wi-Fi': 'ነፃ ዋይፋይ', 'Hot water all day': 'ቀኑን ሙሉ ሙቅ ውሃ', 'Parking': 'የመኪና ማቆሚያ', 'Breakfast': 'ቁርስ', 'Airport shuttle': 'የኤርፖርት ትራንስፖርት', 'DSTV in every room': 'በሁሉም ክፍል ዲኤስቲቪ',
    'Room service': 'የክፍል አገልግሎት', 'Laundry service': 'የልብስ እጥበት', 'Generator backup': 'ተጠባባቂ ጀነሬተር', '24-hour security': 'የ24 ሰዓት ጥበቃ', 'Restaurant nearby': 'በአቅራቢያ ምግብ ቤት', 'Reception open 24 hours': '24 ሰዓት ክፍት እንግዳ መቀበያ',
    'Wake-up calls': 'የማንቂያ ጥሪ', 'Tell reception the time and we call your phone.': 'ሰዓቱን ለእንግዳ መቀበያ ይንገሩ፤ ስልክዎ ላይ እንደውላለን።', 'Shuttle': 'የትራንስፖርት አገልግሎት', 'Airport and city rides. Book at reception.': 'የኤርፖርት እና የከተማ ጉዞዎች። በእንግዳ መቀበያ ያስይዙ።',
    'Meter taxi': 'ሜትር ታክሲ', 'We call a taxi for you at any hour.': 'በማንኛውም ሰዓት ታክሲ እንጠራልዎታለን።', 'Food delivery': 'ምግብ ማድረስ', 'Order from nearby restaurants; we bring it to your room.': 'ከአቅራቢያ ምግብ ቤቶች ይዘዙ፤ ክፍልዎ ድረስ እናመጣለን።',
    'Special requests': 'ልዩ ጥያቄዎች', 'Birthdays, flowers, late check-in and more. Just ask.': 'ልደት፣ አበባ፣ ዘግይቶ መግባት እና ሌሎችም። ብቻ ይጠይቁ።',
    'Romantic stay': 'የፍቅር ቆይታ', 'Rose petals, candles and a quiet room for two.': 'የጽጌረዳ ቅጠሎች፣ ሻማዎች እና ለሁለት ጸጥ ያለ ክፍል።', 'Birthday in your room': 'ልደት በክፍልዎ', 'Balloons, a banner and a cake waiting in the room.': 'ፊኛዎች፣ ባነር እና ኬክ ክፍሉ ውስጥ ይጠብቅዎታል።',
    'Other celebrations': 'ሌሎች በዓላት', 'Anniversaries, graduations and good news. We decorate and arrange food.': 'የጋብቻ በዓል፣ ምረቃ እና መልካም ዜና። እናስጌጣለን፣ ምግብም እናዘጋጃለን።', 'Weekend getaway': 'የሳምንት መጨረሻ እረፍት', 'A quiet room, breakfast in bed and no alarm clock.': 'ጸጥ ያለ ክፍል፣ አልጋ ላይ ቁርስ እና ማንቂያ የሌለበት ጠዋት።'
  };
  const T = (s, vars) => { let r = LANG === 'am' && AM[s] ? AM[s] : s; if (vars) Object.keys(vars).forEach(k => { r = r.split('{' + k + '}').join(vars[k]); }); return r; };
  const L = (o, key) => (LANG === 'am' && o && o[key + '_am']) || (o && o[key]) || '';
  const birr = n => Math.round(n).toLocaleString('en-US') + ' ' + T('birr');
  const STOCK = { hotel: A + 'outreach/img/lobby.jpg', romantic: A + 'outreach/img/romantic.jpg', birthday: A + 'outreach/img/birthday.jpg', celebration: A + 'outreach/img/celebration.jpg', getaway: A + 'outreach/img/getaway.jpg' };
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
  const on = k => (k === 'booking' && MODE === 'info') ? false : CFG.onSite(C, k);
  const today = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
  const addD = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const nightsOf = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
  const RN = k => (C.roomNames || {})[k] || {};
  const roomName = k => L(RN(k), 'name') || (LANG === 'am' ? CFG.ROOMS_AM[k][0] : CFG.ROOMS[k][0]);
  const roomText = k => L(RN(k), 'text') || (LANG === 'am' ? CFG.ROOMS_AM[k][1] : CFG.ROOMS[k][1]);
  const TX = () => C.siteText || {};
  const types = () => CFG.TYPE_ORDER.filter(k => (D.types || {})[k]);
  const priceOf = k => { const p = (D.prices || {})[k]; return p && p[0] ? Number(p[0]) : 0; };
  const photosOf = cat => (D.photos || []).filter(p => p.category === cat);
  const roomPhotos = k => { const ids = (RN(k).photos || []).filter(id => (D.photos || []).some(p => p.id === id)); return ids.length ? ids : photosOf(k).map(p => p.id); };
  const nights = n => n + ' ' + T(n > 1 ? 'nights' : 'night');
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); fill(x.target); } }), { rootMargin: '400px' }) : null;
  function photo(id) { if (!PHOTOS[id]) PHOTOS[id] = rpc('public_photo', { p_id: id }).catch(() => null); return PHOTOS[id]; }
  async function fill(el) { const id = Number(el.dataset.pid); if (!id) return; const d = await photo(id); if (!d) return; if (el.tagName === 'IMG') el.src = d; else el.style.backgroundImage = 'url("' + d + '")'; }
  function lazy(root) { (root || document).querySelectorAll('[data-pid]').forEach(el => io ? io.observe(el) : fill(el)); }
  const reveal = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); reveal.unobserve(x.target); } }), { threshold: .12 }) : null;
  const bookingOpen = () => on('booking') && !!(C.booking || {}).on;

  function head(id, eyebrow, title, intro, cls) { return '<section class="s ' + (cls || '') + '" id="' + id + '"><div class="wrap reveal"><p class="eyebrow">' + T(eyebrow) + '</p><h2>' + T(title) + '</h2>' + (intro ? '<p class="intro">' + intro + '</p>' : ''); }
  function about() { const a = L(TX(), 'about'); if (!a) return ''; return head('about', 'Welcome', 'About us', '') + '<div class="about">' + a.split(/\n+/).map(p => '<p>' + esc(p) + '</p>').join('') + '</div></div></section>'; }
  function rooms() {
    const Ts = types(); if (!on('rooms') || !Ts.length) return '';
    const showP = on('prices') && Ts.some(priceOf), vatAdd = (D.prices || {})._vat === 1;
    return head('rooms', 'Stay with us', 'Rooms and suites', T('Every room has a hot shower, fresh linen every day, TV and free Wi-Fi.') + (showP ? T(vatAdd ? ' Prices are per night, VAT not included.' : ' Prices are per night, VAT included.') : '')) +
      '<div class="grid g3">' + Ts.map(k => { const ids = roomPhotos(k), p = priceOf(k);
        const ph = ids.length ? '<div class="ph roll" tabindex="0" aria-label="' + esc(roomName(k)) + '">' + ids.map(id => '<div class="slide" data-pid="' + id + '"></div>').join('') + '</div>' + (ids.length > 1 ? '<span class="count">' + ids.length + ' 📷</span>' : '') : '<div class="ph" style="background-image:url(' + STOCK.hotel + ')" role="img" aria-label="' + esc(roomName(k)) + '"></div>';
        return '<article class="room"><div class="phw">' + ph + '<span class="tag">' + (D.types[k] > 1 ? D.types[k] + ' ' + T('rooms') : T('Only one')) + '</span></div>' +
          '<div class="body"><h3>' + esc(roomName(k)) + '</h3><p>' + esc(roomText(k)) + '</p><div class="chips">' + (CHIPS[k] || []).map(c => '<span>' + T(c) + '</span>').join('') + '</div>' +
          (showP && p ? '<div class="price"><small>' + T('From') + '</small><b>' + birr(p) + '</b><small>' + T('a night') + '</small></div>' : '') +
          (bookingOpen() ? '<button class="btn gold" data-book="' + k + '">' + T('Book this room') + '</button>' : on('request') ? '<button class="btn line" data-book="' + k + '">' + T('Ask about this room') + '</button>' : '') + '</div></article>'; }).join('') + '</div></div></section>';
  }
  function gallery() {
    const ph = (D.photos || []).filter(p => !/^tile_/.test(p.category)); if (!on('photos') || !ph.length) return '';
    return head('gallery', 'Take a look', 'The hotel', '') + '<div class="gnav"><button type="button" data-g="-1" aria-label="' + T('Previous photos') + '">‹</button><button type="button" data-g="1" aria-label="' + T('Next photos') + '">›</button></div>' +
      '<div class="gallery" id="gal" tabindex="0">' + ph.map(p => '<figure><img alt="' + esc(p.caption || '') + '" data-pid="' + p.id + '">' + (p.caption ? '<figcaption>' + esc(p.caption) + '</figcaption>' : '') + '</figure>').join('') + '</div></div></section>';
  }
  function tiles() {
    if (!on('tiles')) return ''; const t = (C.tiles && C.tiles.length ? C.tiles : ['wifi', 'water', 'tv', 'security', 'desk', 'laundry']).filter(k => TILES[k]);
    return head('offer', 'Comfort', 'What we offer', '') + '<div class="tiles">' + t.map(k => '<div class="tile"><i aria-hidden="true">' + TILES[k][0] + '</i><b>' + T(TILES[k][1]) + '</b></div>').join('') + '</div></div></section>';
  }
  function services() {
    const sv = C.services || {}, list = Object.keys(SERVICES).filter(k => !(sv[k] && sv[k].on === false)); if (!on('services') || !list.length) return '';
    return head('services', 'During your stay', 'Guest services', '') + '<div class="grid g3">' + list.map(k => '<div class="svc"><h3>' + T(SERVICES[k][0]) + '</h3><p>' + esc((LANG === 'en' && sv[k] && sv[k].text) || T(SERVICES[k][1])) + '</p></div>').join('') + '</div></div></section>';
  }
  function outside() {
    const o = C.outside || {}, list = Object.keys(CFG.OUTSIDE).filter(k => !(o[k] && o[k].on === false)); if (!on('outside') || !list.length) return '';
    const nm = k => LANG === 'am' ? CFG.OUTSIDE_AM[k][0] : CFG.OUTSIDE[k][0], tx = k => L(o[k], 'text') || (LANG === 'am' ? CFG.OUTSIDE_AM[k][1] : CFG.OUTSIDE[k][1]);
    return '<div class="band dark">' + head('beyond', 'Beyond your room', 'Services outside the hotel', T('For guests and visitors alike. Ask and we call you back to arrange it.')) +
      '<div class="grid g3">' + list.map(k => '<div class="svc"><h3>' + esc(nm(k)) + '</h3><p>' + esc(tx(k)) + '</p>' + (on('request') ? '<button class="btn line" data-ask="' + k + '">' + T('Ask about it') + '</button>' : '') + '</div>').join('') + '</div></div></section></div>';
  }
  function occasions() {
    if (!on('occasions')) return ''; const oc = C.occasions || {}, list = Object.keys(OCC).filter(k => !(oc[k] && oc[k].on === false)); if (!list.length) return '';
    return head('occasions', 'Make it special', 'Celebrations and getaways', '') + '<div class="grid g2">' + list.map(k => { const ph = photosOf(k)[0];
      return '<article class="room"><div class="phw"><div class="ph" ' + (ph ? 'data-pid="' + ph.id + '"' : 'style="background-image:url(' + STOCK[k] + ')"') + ' role="img" aria-label=""></div></div><div class="body"><h3>' + T(OCC[k][0]) + '</h3><p>' + esc((LANG === 'en' && oc[k] && oc[k].text) || T(OCC[k][1])) + '</p>' +
        (on('request') ? '<button class="btn line" data-ask="occ_' + k + '">' + T('Plan it with us') + '</button>' : '') + '</div></article>'; }).join('') + '</div></div></section>';
  }
  function offers() {
    const now = Date.now(), list = (C.offers || []).filter(o => o && o.title && (!o.until || new Date(o.until).getTime() + 864e5 > now)); if (!on('offers') || !list.length) return '';
    return head('offers', 'Right now', 'Offers', '') + '<div class="grid g3">' + list.map(o => '<div class="svc"><h3>' + esc(o.title) + '</h3><p>' + esc(o.text || '') + '</p>' + (o.until ? '<small>' + T('Until') + ' ' + esc(o.until) + '</small>' : '') + '</div>').join('') + '</div></div></section>';
  }
  function reviews() {
    const r = (D.reviews || []).slice(0, 6); if (!on('reviews') || !r.length) return '';
    return head('reviews', 'Guests say', 'Reviews', '') + '<div class="grid g3">' + r.map(x => { const s = Math.round(x.stars || x.overall || x.rating || 0), t = x.text || x.comment || x.improve || '';
      return '<div class="quote">' + (s ? '<span class="stars" aria-label="' + s + '/5">' + '★'.repeat(s) + '</span>' : '') + (t ? '<p>“' + esc(t) + '”</p>' : '') + '<small>' + esc(x.name || T('A guest')) + '</small></div>'; }).join('') + '</div></div></section>';
  }
  function policyLines() { const b = C.booking || {}; return String(LANG === 'am' ? (b.policy_am || CFG.POLICY_AM) : (b.policy || CFG.POLICY)).split('\n').map(s => s.trim()).filter(Boolean); }
  function policy() { return head('policy', 'Good to know', 'Stay and cancellation policy', '') + '<div class="policy"><ul>' + policyLines().map(l => '<li>' + esc(l) + '</li>').join('') + '</ul></div></div></section>'; }
  function contact() {
    const k = C.contact || {}; if (!on('contact') && !on('map')) return '';
    const q = k.map && !/^https?:/.test(k.map) ? k.map : k.address, mapUrl = k.map ? (/^https?:/.test(k.map) ? k.map : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(k.map)) : k.address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(k.address) : '';
    let h = head('contact', 'Find us', 'Contact and directions', ''), any = false;
    if (on('contact')) { const cards = (k.phone ? '<div class="svc"><h3>' + T('Call') + '</h3><p><a href="tel:' + esc(String(k.phone).replace(/[^\d+]/g, '')) + '">' + esc(k.phone) + '</a></p></div>' : '') +
      (k.whatsapp ? '<div class="svc"><h3>WhatsApp</h3><p><a href="https://wa.me/' + esc(String(k.whatsapp).replace(/\D/g, '')) + '" rel="noopener" target="_blank">' + T('Message us') + '</a></p></div>' : '') +
      (k.telegram ? '<div class="svc"><h3>Telegram</h3><p><a href="https://t.me/' + esc(String(k.telegram).replace(/^@/, '')) + '" rel="noopener" target="_blank">' + esc(k.telegram) + '</a></p></div>' : '') +
      (k.address ? '<div class="svc"><h3>' + T('Address') + '</h3><p>' + esc(k.address) + '</p></div>' : ''); if (cards) { any = true; h += '<div class="grid g3">' + cards + '</div>'; } }
    if (on('map') && q) { any = true; h += '<iframe class="map" title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=' + encodeURIComponent(q) + '&output=embed" style="margin-top:20px"></iframe>'; }
    if (on('map') && mapUrl) h += '<p style="margin-top:14px"><a class="btn dark" href="' + esc(mapUrl) + '" target="_blank" rel="noopener">' + T('Directions') + '</a></p>';
    return any ? h + '</div></section>' : '';
  }

  function render() {
    const I = D.identity || {}, tx = TX(), name = L(tx, 'name') || I.name || C.name || 'Our Hotel', tag = L(tx, 'slogan') || I.slogan || C.tagline || '';
    document.documentElement.lang = LANG; document.body.classList.toggle('am', LANG === 'am');
    document.title = name + ' · ' + T('Rooms and online booking');
    $('#hname').textContent = name; $('#htag').textContent = T('Addis Ababa'); $('#heroKick').textContent = T('Welcome to {n}', { n: name });
    $('#heroTitle').textContent = L(tx, 'title') || (LANG === 'am' ? CFG.TEXT_DEF.title_am : CFG.TEXT_DEF.title);
    $('#heroLead').textContent = (LANG === 'am' ? tx.lead_am || tx.slogan_am || (tx.lead ? tx.lead : CFG.TEXT_DEF.lead_am) : tx.lead || tag || CFG.TEXT_DEF.lead);
    $('#lang').textContent = LANG === 'am' ? 'English' : 'አማርኛ'; $('#lang').setAttribute('lang', LANG === 'am' ? 'en' : 'am');
    $('.skip').textContent = T('Skip to the content');
    ['Arrive', 'Leave', 'Guests'].forEach((s, i) => { const l = document.querySelectorAll('.quick label')[i]; if (l) l.firstChild.textContent = T(s); });
    $('#quick .btn').textContent = T('See rooms');
    if (I.logo) $('.mark').innerHTML = '<img src="' + esc(I.logo) + '" alt="">';
    const heroIds = roomPhotos('suite_b').concat(roomPhotos('queen_b')), first = (D.photos || []).find(p => /^(exterior|hotel|lobby)$/.test(p.category));
    const hid = first ? first.id : heroIds[0];
    if (hid) { const el = $('#heroImg'); el.dataset.pid = hid; fill(el); } else $('#heroImg').style.backgroundImage = 'url(' + STOCK.hotel + ')';
    setTimeout(() => $('#hero').classList.add('ready'), 50);
    $('#content').innerHTML = [about(), rooms(), gallery(), tiles(), services(), outside(), occasions(), offers(), reviews(), policy(), contact()].join('');
    const nav = [['rooms', 'Rooms'], ['gallery', 'Photos'], ['services', 'Services'], ['beyond', 'Beyond'], ['reviews', 'Reviews'], ['contact', 'Contact']].filter(x => document.getElementById(x[0]));
    $('#nav').innerHTML = nav.map(x => '<a href="#' + x[0] + '">' + T(x[1]) + '</a>').join('');
    const k = C.contact || {}, tel = k.phone ? 'tel:' + String(k.phone).replace(/[^\d+]/g, '') : '';
    $('#foot').innerHTML = '<div class="wrap grid g3"><div><h3>' + esc(name) + '</h3><p style="margin-top:8px">' + esc(tag || T('Addis Ababa')) + '</p></div>' +
      '<div>' + (k.phone ? '<p>' + T('Phone') + ': <a href="' + tel + '">' + esc(k.phone) + '</a></p>' : '') + (k.address ? '<p>' + esc(k.address) + '</p>' : '') + '</div>' +
      '<div><p><a href="#policy">' + T('Stay and cancellation policy') + '</a></p>' + (bookingOpen() ? '<p style="margin-top:6px">' + T('Payments only to the hotel’s own accounts shown when you book.') + '</p>' : '') + '</div></div>';
    const cta = bookingOpen() ? ['Book now', '#book', true] : on('request') ? ['Ask for a room', '#book', true] : tel ? ['Call us to book', tel, false] : ['Contact us', '#contact', false];
    document.querySelectorAll('.book-top,#fab').forEach(b => { b.textContent = T(cta[0]); b.setAttribute('href', cta[1]); if (cta[2]) b.setAttribute('data-book', ''); else b.removeAttribute('data-book'); });
    lazy(); document.querySelectorAll('.reveal').forEach(el => reveal ? reveal.observe(el) : el.classList.add('in'));
  }

  /* ---------- booking and requests ---------- */
  const Q = { type: '', from: '', to: '', guests: 2 };
  function openSheet(html) { $('#sheetIn').innerHTML = '<button class="x" type="button" data-close aria-label="' + T('Close') + '">×</button>' + html; $('#sheet').hidden = false; document.body.style.overflow = 'hidden'; }
  function closeSheet() { $('#sheet').hidden = true; document.body.style.overflow = ''; }
  function total(type, from, to) {
    const p = priceOf(type); if (!p || !on('prices')) return 0; let t = 0;
    for (let d = from; d < to; d = addD(d, 1)) { const ms = new Date(d + 'T12:00:00Z').getTime(), h = (D.holidays || []).find(x => { const a = x.from && (x.from.$d || Date.parse(x.from)), b = x.to && (x.to.$d || Date.parse(x.to)); return a <= ms + 864e5 && ms <= b + 864e5; });
      t += h ? Math.round(p * (1 + h.pct / 100) / 50) * 50 : p; }
    return t;
  }
  function payNow(t, n) { const dep = (C.booking || {}).deposit || 'night'; return !t ? 0 : dep === 'full' ? t : dep === 'half' ? Math.ceil(t / 2) : dep === 'night' ? Math.round(t / n) : 0; }
  function bookForm(type) {
    const Ts = types(), b = C.booking || {}, open = bookingOpen();
    Q.type = type || Q.type || Ts[0] || ''; Q.from = Q.from && Q.from >= today() ? Q.from : today(); Q.to = Q.to && Q.to > Q.from ? Q.to : addD(Q.from, 1);
    const pays = [];
    if (b.acct) pays.push(['bank', T('Bank transfer'), (b.bank || 'Bank') + T(', first account')]);
    if (b.tele) pays.push(['telebirr', 'Telebirr', T('To the hotel’s first Telebirr')]);
    if ((b.deposit || 'night') === 'none' || !pays.length) pays.push(['arrival', T('Pay when you arrive'), T('Cash, transfer or Telebirr at reception')]);
    openSheet('<h2 id="sheetTitle">' + T(open ? 'Book your stay' : 'Ask for a room') + '</h2><p class="note">' + T(open ? 'Reception confirms your booking by phone, usually within an hour.' : 'Tell us what you need and we call you back.') + '</p>' +
      '<form id="bookForm" novalidate><div class="err" role="alert" hidden></div>' +
      '<label class="f">' + T('Room') + '<select id="b_type">' + Ts.map(k => '<option value="' + k + '"' + (k === Q.type ? ' selected' : '') + '>' + esc(roomName(k)) + (on('prices') && priceOf(k) ? ', ' + birr(priceOf(k)) + ' ' + T('a night') : '') + '</option>').join('') + '</select></label>' +
      '<div class="two"><label class="f">' + T('Arrive') + '<input type="date" id="b_from" value="' + Q.from + '" min="' + today() + '" max="' + addD(today(), 60) + '"></label><label class="f">' + T('Leave') + '<input type="date" id="b_to" value="' + Q.to + '" min="' + addD(today(), 1) + '" max="' + addD(today(), 90) + '"></label></div>' +
      '<div class="two"><label class="f">' + T('Guests') + '<select id="b_guests">' + [1, 2, 3, 4].map(n => '<option' + (n === Number(Q.guests) ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label><label class="f">' + T('Arriving around') + '<input type="time" id="b_time" value="14:00"></label></div>' +
      '<label class="f">' + T('Your full name') + '<input id="b_name" autocomplete="name" maxlength="60"></label><label class="f">' + T('Phone') + '<input id="b_phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16" placeholder="09…"></label>' +
      '<div id="b_sum"></div>' +
      (open ? '<p class="f" style="margin-bottom:0">' + T('How you pay') + '</p><div class="pick" role="radiogroup" aria-label="' + T('How you pay') + '">' + pays.map((p, i) => '<label><input type="radio" name="b_pay" value="' + p[0] + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + esc(p[1]) + '</b><br><small>' + esc(p[2]) + '</small></span></label>').join('') + '</div><div id="b_acct"></div>' : '') +
      '<label class="f">' + T('Anything we should know') + '<textarea id="b_note" maxlength="400" placeholder="' + T('Late arrival, a celebration, airport pickup…') + '"></textarea></label>' +
      (open ? '<details class="pol"><summary>' + T('Read the policy') + '</summary><ul>' + policyLines().map(l => '<li>' + esc(l) + '</li>').join('') + '</ul></details><label class="chk"><input type="checkbox" id="b_ok"><span>' + T('I have read the stay and cancellation policy.') + '</span></label>' : '') +
      '<button class="btn gold wide" type="submit" style="margin-top:16px">' + T(open ? 'Send my booking' : 'Send') + '</button>' +
      (open ? '<p class="note">' + T('The hotel never asks for card numbers or passwords. Pay only to the accounts shown here.') + '</p>' : '') + '</form>');
    updSum();
  }
  function updSum() {
    const f = $('#bookForm'); if (!f) return; checkFree(); const t = $('#b_type').value, a = $('#b_from').value, z = $('#b_to').value, n = a && z ? nightsOf(a, z) : 0, sum = $('#b_sum');
    const tot = n > 0 ? total(t, a, z) : 0, now = payNow(tot, n), pay = (document.querySelector('input[name=b_pay]:checked') || {}).value, b = C.booking || {};
    sum.innerHTML = n > 0 ? '<div class="sum"><div><span>' + esc(roomName(t)) + '</span><span>' + nights(n) + '</span></div>' + (tot ? '<div class="t"><span>' + T('Stay') + '</span><span>' + birr(tot) + '</span></div>' + (bookingOpen() && pay !== 'arrival' && now ? '<div><span>' + T('To pay now') + '</span><b>' + birr(now) + '</b></div>' : '') : '<div><span>' + T('Price') + '</span><span>' + T('Reception tells you the price when they call') + '</span></div>') + '</div>' : '';
    const ac = $('#b_acct'); if (!ac) return;
    const keep = $('#b_ref') ? $('#b_ref').value : '', key = pay + '|' + now; if (ac.dataset.k === key) return; ac.dataset.k = key;
    const amt = now ? birr(now) : T('the amount');
    if (pay === 'bank') ac.innerHTML = '<div class="acct"><small>' + esc(b.bank || 'Bank') + (b.acctName ? ', ' + esc(b.acctName) : '') + '</small><div class="row"><b>' + esc(b.acct) + '</b><button type="button" data-copy="' + esc(b.acct) + '">' + T('Copy') + '</button></div></div><label class="f">' + T('Transaction number from your transfer') + '<input id="b_ref" maxlength="40" autocomplete="off"><small>' + T('Send {x}, then type the number on your receipt here.', { x: amt }) + '</small></label>';
    else if (pay === 'telebirr') ac.innerHTML = '<div class="acct"><small>Telebirr' + (b.acctName ? ', ' + esc(b.acctName) : '') + '</small><div class="row"><b>' + esc(b.tele) + '</b><button type="button" data-copy="' + esc(b.tele) + '">' + T('Copy') + '</button></div></div><label class="f">' + T('Telebirr transaction number') + '<input id="b_ref" maxlength="40" autocomplete="off"><small>' + T('Send {x}, then type the transaction number from the SMS.', { x: amt }) + '</small></label>';
    else ac.innerHTML = '';
    if (keep && $('#b_ref')) $('#b_ref').value = keep;
  }
  /* which rooms are full on the chosen days: shown in the list, and checked again by the hotel when the booking is sent */
  const FR = { key: '', free: null };
  async function checkFree() {
    const s = $('#b_type'); if (!s || !bookingOpen()) return; const a = $('#b_from').value, z = $('#b_to').value, key = a + z; if (!a || !z || z <= a) return;
    if (FR.key !== key) { FR.key = key; FR.free = null; try { const r = await rpc('public_free', { p_from: a, p_to: z }); if (FR.key !== key) return; FR.free = r && r.ok ? r.free : null; } catch (e) { FR.key = ''; return; } }
    if (!$('#b_type') || !FR.free) return;
    [...$('#b_type').options].forEach(o => { if (!o.dataset.t) o.dataset.t = o.textContent; const full = FR.free[o.value] === 0; o.textContent = o.dataset.t + (full ? ' (' + T('full') + ')' : ''); });
    let n = $('#b_free'); if (!n) { n = document.createElement('div'); n.id = 'b_free'; n.setAttribute('aria-live', 'polite'); $('#b_sum').before(n); }
    const k = FR.free[$('#b_type').value]; n.innerHTML = k === 0 ? '<div class="err">' + T('This type of room is full on those days. Choose another room or other days.') + '</div>' : k === 1 || k === 2 ? '<p class="note">' + T('Only {n} left for these days.', { n: k }) + '</p>' : '';
  }
  async function submitBook(f) {
    const err = f.querySelector('.err'), fail = m => { err.hidden = false; err.textContent = T(m); err.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    const t = $('#b_type').value, a = $('#b_from').value, z = $('#b_to').value, name = $('#b_name').value.trim(), phone = $('#b_phone').value.trim(), open = bookingOpen();
    const pay = (document.querySelector('input[name=b_pay]:checked') || {}).value || 'arrival', ref = $('#b_ref') ? $('#b_ref').value.trim() : '';
    if (!a || !z || z <= a) return fail('Choose the arrival and leaving days; leaving must be after arriving.');
    if (open && FR.free && FR.key === a + z && FR.free[t] === 0) return fail('This type of room is full on those days. Choose another room or other days.');
    if (name.length < 2) return fail('Type your full name.');
    if (phone.replace(/\D/g, '').length < 9) return fail('Type a phone number we can call, for example 0911 234567.');
    if (open && pay !== 'arrival' && ref.length < 4) return fail('Type the transaction number from your transfer, so reception can find your payment.');
    if (open && !$('#b_ok').checked) return fail('Please read and tick the stay and cancellation policy.');
    const n = nightsOf(a, z), tot = total(t, a, z), btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = T('Sending…');
    const info = { type: t, typeName: (RN(t).name || CFG.ROOMS[t][0]), from: a, to: z, nights: n, guests: $('#b_guests').value, arrive: $('#b_time').value, note: $('#b_note').value.trim(), total: tot || '', paynow: payNow(tot, n) || '', pay: pay, payref: ref, lang: LANG };
    FR.key = '';
    try {
      const r = open ? await rpc('submit_booking', { p_name: name, p_phone: phone, p_info: info }) : await rpc('submit_request', { p_kind: 'room', p_name: name, p_phone: phone, p_info: { type: info.typeName, from: a, to: z, people: info.guests, note: info.note, lang: LANG, web: true } });
      if (!r || !r.ok) { btn.disabled = false; btn.textContent = T('Try again'); return fail({ too_many: 'You have sent several requests today. Please call us instead.', busy: 'Many people are booking right now. Try again in a few minutes.', bad_dates: 'Bookings open up to 60 days ahead and for up to 30 nights.', closed: 'Online booking is closed right now. Please call us.', full: 'This type of room is full on those days. Choose another room or other days.' }[r && r.error] || 'That did not go through. Check the details and try again.'); }
      openSheet('<h2 id="sheetTitle">' + T('Thank you') + '</h2><div class="ok">' + (open ? T('Your booking {r} is with reception. They call you on {p} to confirm.', { r: '<b>' + esc(r.ref || '') + '</b>', p: esc(phone) }) : T('We received your request and call you on {p} soon.', { p: esc(phone) })) + '</div>' +
        '<div class="sum"><div><span>' + esc(roomName(t)) + '</span><span>' + nights(n) + '</span></div><div><span>' + T('Arrive') + '</span><span>' + a + '</span></div><div><span>' + T('Leave') + '</span><span>' + z + '</span></div>' + (ref ? '<div><span>' + T('Transaction') + '</span><span>' + esc(ref) + '</span></div>' : '') + '</div>' +
        (open ? '<p class="note">' + T('Keep your transfer receipt. If we cannot give you the room you booked and you do not want another, you get a full refund.') + '</p>' : '') + '<button class="btn dark wide" data-close style="margin-top:14px">' + T('Close') + '</button>');
    } catch (e) { btn.disabled = false; btn.textContent = T('Try again'); fail('No connection. Check your internet and try again.'); }
  }
  function askForm(key) {
    const occ = /^occ_/.test(key), k = key.replace(/^occ_/, ''), title = occ ? T(OCC[k][0]) : (LANG === 'am' ? CFG.OUTSIDE_AM[k][0] : CFG.OUTSIDE[k][0]);
    openSheet('<h2 id="sheetTitle">' + esc(title) + '</h2><p class="note">' + T('Tell us what you need and we call you back.') + '</p><form id="askForm" data-k="' + esc(key) + '" novalidate><div class="err" role="alert" hidden></div>' +
      '<label class="f">' + T('Your name') + '<input id="a_name" autocomplete="name" maxlength="60"></label><label class="f">' + T('Phone') + '<input id="a_phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16"></label>' +
      '<label class="f">' + T('When') + '<input id="a_when" type="date" min="' + today() + '"></label><label class="f">' + T('Details') + '<textarea id="a_note" maxlength="400"></textarea></label><button class="btn gold wide" type="submit" style="margin-top:16px">' + T('Send') + '</button></form>');
  }
  async function submitAsk(f) {
    const err = f.querySelector('.err'), fail = m => { err.hidden = false; err.textContent = T(m); }, key = f.dataset.k, occ = /^occ_/.test(key), k = key.replace(/^occ_/, '');
    const name = $('#a_name').value.trim(), phone = $('#a_phone').value.trim();
    if (name.length < 2) return fail('Type your name.'); if (phone.replace(/\D/g, '').length < 9) return fail('Type a phone number we can call.');
    const btn = f.querySelector('[type=submit]'); btn.disabled = true;
    try {
      const r = await rpc('submit_request', { p_kind: occ ? 'occasion' : 'service', p_name: name, p_phone: phone, p_info: { occasion: occ ? OCC[k][0] : '', service: occ ? '' : CFG.OUTSIDE[k][0], when: $('#a_when').value, note: $('#a_note').value.trim(), web: true, lang: LANG } });
      if (!r || !r.ok) { btn.disabled = false; return fail(r && r.error === 'too_many' ? 'You have sent several requests today. Please call us instead.' : 'That did not go through. Try again.'); }
      openSheet('<h2 id="sheetTitle">' + T('Thank you') + '</h2><div class="ok">' + T('We call you on {p} soon.', { p: esc(phone) }) + '</div><button class="btn dark wide" data-close style="margin-top:14px">' + T('Close') + '</button>');
    } catch (e) { btn.disabled = false; fail('No connection. Try again.'); }
  }

  document.addEventListener('click', e => {
    if (e.target.closest('#lang')) { LANG = LANG === 'am' ? 'en' : 'am'; try { localStorage.setItem('site-lang', LANG); } catch (x) { /* none */ } if (D) render(); return; }
    const b = e.target.closest('[data-book]'); if (b) { e.preventDefault(); if (!D) return; bookForm(b.dataset.book); return; }
    const a = e.target.closest('[data-ask]'); if (a) { askForm(a.dataset.ask); return; }
    if (e.target.closest('[data-close]') || e.target.id === 'sheet') { closeSheet(); return; }
    const c = e.target.closest('[data-copy]'); if (c) { (navigator.clipboard ? navigator.clipboard.writeText(c.dataset.copy) : Promise.reject()).then(() => toast(T('Copied')), () => toast(c.dataset.copy)); return; }
    const g = e.target.closest('[data-g]'); if (g) { const el = $('#gal'); el.scrollBy({ left: Number(g.dataset.g) * el.clientWidth * .9, behavior: 'smooth' }); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
  document.addEventListener('change', e => { if (e.target.closest('#bookForm')) { if (e.target.id === 'b_from' && $('#b_to').value <= e.target.value) $('#b_to').value = addD(e.target.value, 1); updSum(); } });
  document.addEventListener('submit', e => { if (e.target.id === 'bookForm') { e.preventDefault(); submitBook(e.target); } else if (e.target.id === 'askForm') { e.preventDefault(); submitAsk(e.target); }
    else if (e.target.id === 'quick') { e.preventDefault(); Q.from = $('#q_from').value; Q.to = $('#q_to').value; Q.guests = $('#q_guests').value; const r = document.getElementById('rooms'); if (r) r.scrollIntoView({ behavior: 'smooth' }); else if (D) bookForm(''); } });
  $('#q_from').value = today(); $('#q_from').min = today(); $('#q_to').value = addD(today(), 1); $('#q_to').min = addD(today(), 1);
  $('#q_from').addEventListener('change', () => { if ($('#q_to').value <= $('#q_from').value) $('#q_to').value = addD($('#q_from').value, 1); });

  async function load() {
    $('#content').innerHTML = '<p class="wrap loading">' + T('Loading…') + '</p>';
    try { const r = await rpc('public_site'); if (!r || !r.ok) throw new Error('bad'); D = r; C = r.content || {}; try { localStorage.setItem('site-cache', JSON.stringify(r)); } catch (e) { /* no storage */ } }
    catch (e) { try { D = JSON.parse(localStorage.getItem('site-cache') || 'null'); } catch (e2) { D = null; } if (!D) { $('#content').innerHTML = '<p class="wrap loading">' + T('The page could not load. Check your internet and refresh.') + '</p>'; return; } C = D.content || {}; }
    render();
    try { let v = localStorage.getItem('vid'); if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('vid', v); }
      rpc('log_visit', { p_vid: v, p_page: MODE === 'info' ? 'info' : 'site', p_src: new URLSearchParams(location.search).get('src') || 'web' }).catch(() => {}); } catch (e) { /* not counted */ }
  }
  load();
})();
