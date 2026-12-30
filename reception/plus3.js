/* Reception 1.9: the time money really came and the transfer reference on each payment, payments to collect shown with
   their dates on the Rooms screen, receipt labels, and colour themes. Loaded after plus2.js. */
(function () {
  'use strict';
  const q = (s, r) => (r || document).querySelector(s), E = window.HEasy;
  const D = x => x instanceof Date ? x : new Date(x && x.$d !== undefined ? x.$d : x);

  /* ---------- When the money came, and the reference ---------- */
  const _pf = payFields;
  window.payFields = function () {
    return _pf() + '<label class="f" id="l_payref" hidden>Transfer reference<input id="f_payref" maxlength="40" autocomplete="off" autocapitalize="characters"><small>Optional. The number on the bank message, for example FT2636…</small></label>' +
      '<label class="f">Time the money came<input id="f_paytime" type="time"><small>Leave it empty if it came just now. The time you write it down is always kept too.</small></label>';
  };
  const _sp = syncPay;
  window.syncPay = function (receipt) { _sp(receipt); const l = q('#l_payref'); if (l) l.hidden = (radio('method') || 'cash') === 'cash'; };
  const _rp = readPay;
  window.readPay = function () { const h = _rp(), t = field('f_paytime'), r = field('f_payref'); if (/^\d\d:\d\d$/.test(t)) h.gotAt = t; if (r && h.method !== 'cash') h.ref = r; return h; };
  const _pay = pay;
  window.pay = function (b, amount, how, when, who) {
    const p = _pay(b, amount, how, when, who);
    if (how && how.ref) p.ref = how.ref;
    if (how && how.gotAt) { const w = new Date(when), m = how.gotAt.split(':').map(Number); let g = at(w, m[0], m[1]); if (g - w > 60000) g = addDays(g, -1); p.got = g; } // a time later than now means yesterday
    return p;
  };
  const _how = howText;
  window.howText = function (p) { return _how(p) + (p.ref ? ', reference ' + p.ref : '') + (p.got ? ', came at ' + fmtTime(D(p.got)) : ''); };

  /* ---------- Payments to collect, on the first screen ---------- */
  function collectCard() {
    const t = now(), L = (S.debts || []).filter(x => x.left > 0.001).sort((a, b) => E.byDate(a.payBy, b.payBy)), near = L.filter(x => { const n = E.left(x.payBy, t); return n == null || n <= 3; });
    if (!near.length) return '';
    return '<div class="card" id="xCollect"><h3>Payments to collect</h3>' + near.slice(0, 3).map(x => '<div class="duerow">' + E.badge(x.payBy, t) + '<div class="dx"><b><span>' + esc(x.guest) + '</span><span>' + birr(x.left) + '</span></b>' + E.pill(x.payBy, t) + '<small style="display:inline;margin-left:8px">Room ' + esc(rl(x.roomNo)) + '</small><div class="row">' + (x.phone ? '<a class="btn ghost" href="tel:' + esc(String(x.phone).replace(/[^\d+]/g, '')) + '">Call</a>' : '') +
      (canAct() ? '<button class="btn ghost" data-a="x-debtpay" data-u="' + x.uid + '">Record a payment</button>' : '') + '</div></div></div>').join('') + (L.length > Math.min(3, near.length) ? '<p class="sub">All of them are under Report.</p>' : '') + '</div>';
  }
  const _vr = viewRooms;
  window.viewRooms = function () { return (S.priv || S.xrv === 'cal' ? '' : collectCard()) + _vr(); };

  window.themeButton = function (cls) { return '<button class="' + (cls || 'link') + '" type="button" data-lookopen="1"><span>Themes</span> · <span>' + HLook.name() + '</span></button>'; };

  /* labels added on other phones */
  let asked = 0;
  document.addEventListener('click', e => { if (!e.target.closest('[data-a="photo"]') || window.PRACTICE || !NET.user || Date.now() - asked < 600000) return; asked = Date.now(); rpc('receipt_labels', { p_user: NET.user, p_pin: NET.pin }).then(r => { if (r && r.ok) E.addLabels(r.labels); }).catch(() => { asked = 0; }); }, true);

  /* a payment date for practice */
  const _bp = buildPractice;
  window.buildPractice = function () { _bp(); const t = now(), b = S.bookings.filter(x => x.status === 'closed')[0] || S.bookings[0], n = d => E.iso(addDays(dayOnly(t), d));
    if (b) S.debts = [['Samuel Bekele Tadesse', '0911000001', -2, 1400], ['Hanna Girma Alemu', '0911000002', 0, 2300], ['Yonas Tilahun Abera', '0911000003', 6, 1000]].map((x, i) => ({ uid: 'pd' + i, at: t, bookingUid: b.uid, roomNo: b.roomNo, guest: x[0], phone: x[1], payBy: n(x[2]), amount: x[3], left: x[3], approvedBy: 'Manager', askedBy: 'Practice', pays: [] })); };
  window.RECEPTION_PLUS3 = { collectCard: collectCard };
})();
