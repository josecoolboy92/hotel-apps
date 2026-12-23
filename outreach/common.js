/* Outreach app: shared pieces for the lobby screen, the review form and the staff screen. */
'use strict';
const SB_URL = 'https://kaacqwqjzautbfwuwjef.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImthYWNxd3FqemF1dGJmd3V3amVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzODY4MTQsImV4cCI6MjEwOTk2MjgxNH0.hj299DvfPiDtuPnDDB1rAQyJe1h1Pp4HrkffmopVdbE';
async function rpc(fn, args) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 30000);
  try {
    const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, { method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, body: JSON.stringify(args || {}) });
    if (!r.ok) throw new Error('Server error ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function birr(n) { return Math.round(n).toLocaleString('en-US') + ' birr'; }
function dateOf(v) { return v && typeof v === 'object' && typeof v.$d === 'number' ? new Date(v.$d) : v ? new Date(v) : null; }

/* Room types, in the order the lobby shows them */
const TYPES = {
  suite_b: 'Suite with balcony', suite: 'Suite', twin_b: 'Twin with balcony', twin: 'Twin',
  queen_b: 'Queen with balcony', standard: 'Standard queen', small: 'Small room'
};
const PHOTO_KINDS = Object.assign({ hotel: 'The hotel', exterior: 'Outside the building', lobby: 'Lobby and reception', view: 'The view', restaurant: 'Restaurant and bar', events: 'Meeting and event space', amenity: 'Amenities', food: 'Food and drink', romantic: 'Romantic stay', birthday: 'Birthday decor', celebration: 'Celebrations', getaway: 'Weekend getaway', inroom: 'Food to your room', ride: 'Rides' }, TYPES);
/* Celebrations and getaways the lobby page offers. Stock photos show until the hotel adds its own (Photos tab, same kind). */
const OCCASIONS = {
  romantic: ['Romantic stay', 'Rose petals, candles and a quiet room for two. Tell us the date and we prepare the room before you arrive.'],
  birthday: ['Birthday in your room', 'Balloons, a banner and a cake waiting in the room. Choose the colours and we do the rest.'],
  celebration: ['Other celebrations', 'Anniversaries, graduations, engagements or good news. We decorate the room and arrange food and drinks.'],
  getaway: ['Get away from a stressful week', 'A quiet room, hot water, breakfast in bed and no alarm clock. Come on Friday and leave rested.']
};
const STOCK = { hotel: 'img/lobby.jpg', romantic: 'img/romantic.jpg', birthday: 'img/birthday.jpg', celebration: 'img/celebration.jpg', getaway: 'img/getaway.jpg', inroom: 'img/inroom.jpg', food: 'img/restaurant.jpg', ride: 'img/ride.jpg' };
const RIDES = 'Ride, Feres, ZayRide and Yango';

/* Guest services the hotel offers, with the default words for the lobby */
const SERVICES = {
  wake: ['Wake-up calls', 'Tell reception the time and we call your phone.'],
  shuttle: ['Shuttle', 'Airport and city rides. Book at reception.'],
  taxi: ['Meter taxi', 'We call a taxi for you at any hour.'],
  food: ['Food delivery', 'Order from nearby restaurants; we bring it to your room.'],
  special: ['Special requests', 'Birthdays, flowers, late check-in and more. Just ask.']
};

/* Ethiopian calendar, for the dates shown in the lobby */
const ETH_MONTHS = ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miyazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'];
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function toEth(date) {
  const y0 = date.getUTCFullYear(), m0 = date.getUTCMonth() + 1, d0 = date.getUTCDate();
  const a = Math.floor((14 - m0) / 12), yy = y0 + 4800 - a, mm = m0 + 12 * a - 3;
  const jdn = d0 + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  const r = (jdn - 1723856) % 1461, n = (r % 365) + 365 * Math.floor(r / 1460);
  return { m: Math.floor(n / 30) + 1, d: (n % 30) + 1 };
}
function dayText(d) { const e = toEth(d); return ETH_MONTHS[e.m - 1] + ' ' + e.d + ' (' + d.getUTCDate() + ' ' + MO[d.getUTCMonth()] + ')'; }
function stars(n) { n = Math.round(n || 0); return '<span class="stars" aria-label="' + n + ' out of 5 stars">' + '★★★★★'.slice(0, n) + '<span class="off">' + '★★★★★'.slice(n) + '</span></span>'; }
function raise(price, pct) { return Math.round(price * (1 + pct / 100) / 50) * 50; }

/* Ready-made amenity tiles the owner or manager switch on, each with an optional photo */
const TILES = {
  wifi: ['📶', 'Free Wi-Fi'], water: ['🚿', 'Hot water all day'], parking: ['🅿️', 'Parking'], breakfast: ['🍳', 'Breakfast'], shuttle: ['🚐', 'Airport shuttle'],
  tv: ['📺', 'DSTV in every room'], roomservice: ['🛎️', 'Room service'], laundry: ['👕', 'Laundry service'], power: ['🔌', 'Generator backup'],
  security: ['🛡️', '24-hour security'], restaurant: ['🍽️', 'Restaurant nearby'], desk: ['🕐', 'Reception open 24 hours']
};
