/* Dates on both calendars. Days are kept as "YYYY-MM-DD" (European / Gregorian) and as times in milliseconds;
   every date the app shows also gives the Ethiopian date. */
(function () {
  'use strict';
  const ET_EN = ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miyazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'];
  const ET_AM = ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜ'];
  const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MOL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const pad = n => String(n).padStart(2, '0');
  function g2j(y, m, d) { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; }
  function j2g(j) { const a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4), d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    return { y: 100 * b + d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 }; }
  /* Gregorian y-m-d to Ethiopian {y, m, d} */
  function toEt(y, m, d) {
    const j = g2j(y, m, d), r = (j - 1723856) % 1461, n = (r % 365) + 365 * Math.floor(r / 1460);
    return { y: 4 * Math.floor((j - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460), m: Math.floor(n / 30) + 1, d: (n % 30) + 1 };
  }
  /* Ethiopian y-m-d to "YYYY-MM-DD" */
  function fromEt(y, m, d) { const q = Math.floor(y / 4), rem = y - 4 * q, g = j2g(1723856 + 1461 * q + 365 * rem + 30 * (m - 1) + d - 1); return g.y + '-' + pad(g.m) + '-' + pad(g.d); }
  const ymdOf = t => { const x = new Date(t); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
  const parts = s => s.split('-').map(Number);
  const today = () => ymdOf(Date.now());
  function addDays(s, n) { const [y, m, d] = parts(s), x = new Date(y, m - 1, d + n); return ymdOf(x); }
  function daysBetween(a, b) { const [y1, m1, d1] = parts(a), [y2, m2, d2] = parts(b); return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 864e5); }
  const am = () => document.documentElement.lang === 'am';
  const etMonthName = m => (am() ? ET_AM : ET_EN)[m - 1];
  function et(s) { const [y, m, d] = parts(s); return toEt(y, m, d); }
  function etText(s, withYear) { const e = et(s); return etMonthName(e.m) + ' ' + e.d + (withYear ? ', ' + e.y : ''); }
  function euText(s, withYear) { const [y, m, d] = parts(s), x = new Date(y, m - 1, d); return WD[x.getDay()] + ' ' + d + ' ' + MO[m - 1] + (withYear ? ' ' + y : ''); }
  /* The main way to show a day. Which calendar comes first is a setting (window.CAL_FIRST: 'eu' or 'et'). */
  function both(s, withYear) {
    if (!s) return '';
    const e = etText(s, withYear), g = euText(s, withYear);
    return window.CAL_FIRST === 'et' ? e + ' (' + g + ')' : g + ' (' + e + ')';
  }
  function short(s) { if (!s) return ''; const [, m, d] = parts(s), e = et(s); return window.CAL_FIRST === 'et' ? etMonthName(e.m) + ' ' + e.d : d + ' ' + MO[m - 1]; }
  function time24(t) { const x = new Date(t); return pad(x.getHours()) + ':' + pad(x.getMinutes()); }
  /* The Ethiopian clock counts from sunrise: 9:00 in the morning is 3:00. The part of the day is always said, so it cannot be mistaken. window.CLOCK: 'et' or 'eu' */
  const PART = (h, l) => ((l ? l === 'am' : am()) ? ['ሌሊት', 'ጠዋት', 'ከሰዓት', 'ማታ'] : ['night', 'morning', 'afternoon', 'evening'])[Math.floor(h / 6)];
  function etClock(t, bare, l) { const x = new Date(t), h = x.getHours(); return ((h + 6) % 12 || 12) + ':' + pad(x.getMinutes()) + (bare ? '' : ' ' + PART(h, l)); }
  function time(t, l) { return window.CLOCK === 'et' ? etClock(t, false, l) : time24(t); }
  function span(a, b) { return window.CLOCK === 'et' && PART(new Date(a).getHours()) === PART(new Date(b).getHours()) ? etClock(a, true) + '–' + etClock(b) : time(a) + '–' + time(b); }
  /* Months: Gregorian "2026-12" or Ethiopian "E2019-03" */
  function monthKey(s, cal) { if (cal === 'et') { const e = et(s); return 'E' + e.y + '-' + pad(e.m); } return s.slice(0, 7); }
  function monthLabel(k) {
    if (k[0] === 'E') { const [y, m] = k.slice(1).split('-').map(Number); return etMonthName(m) + ' ' + y; }
    const [y, m] = k.split('-').map(Number); return MOL[m - 1] + ' ' + y;
  }
  function monthShift(k, n) {
    if (k[0] === 'E') { let [y, m] = k.slice(1).split('-').map(Number); m += n; while (m > 13) { m -= 13; y++; } while (m < 1) { m += 13; y--; } return 'E' + y + '-' + pad(m); }
    let [y, m] = k.split('-').map(Number); m += n; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return y + '-' + pad(m);
  }
  /* First and last day ("YYYY-MM-DD") of a month key */
  function monthRange(k) {
    if (k[0] === 'E') { const [y, m] = k.slice(1).split('-').map(Number), len = m < 13 ? 30 : ((y + 1) % 4 === 0 ? 6 : 5); return [fromEt(y, m, 1), fromEt(y, m, len)]; }
    const [y, m] = k.split('-').map(Number); return [k + '-01', k + '-' + pad(new Date(y, m, 0).getDate())];
  }
  window.D8 = { toEt, fromEt, ymdOf, today, addDays, daysBetween, et, etText, euText, both, short, time, time24, span, monthKey, monthLabel, monthShift, monthRange, etMonthName, MO, WD, pad };
})();
