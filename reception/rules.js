/* Reception 2.0: the house rules go to the guest after booking or check-in: by SMS, WhatsApp or Telegram, or as a QR code to scan at the desk. */
(function () {
  'use strict';
  const q = (s, r) => (r || document).querySelector(s), URL0 = () => window.HOTEL_PUBLIC_BASE + '/outreach/rules.html';
  const byUid = u => S.bookings.find(b => b.uid === u), dig = p => String(p || '').replace(/\D/g, ''), intl = p => { const d = dig(p); return /^0\d{9}$/.test(d) ? '251' + d.slice(1) : /^[79]\d{8}$/.test(d) ? '251' + d : d; };
  const times = () => ({ exit: EXIT_MIN, noon: NOON_MIN, shortEnd: SHORT_END });
  const msg = b => HRules.message(b.guest.first, times(), URL0(), rl(b.roomNo));
  let next = '';
  window.HRulesRec = { booked: b => { const c = q('#f_rules'); if (c && c.checked) { next = b.uid; setTimeout(() => { if (next && !S.sheet) { S.sheet = { kind: 'r-send', b: next }; renderSheet(); } next = ''; }, 60); } } };
  function qr() { if (typeof qrcode !== 'function') return ''; const k = qrcode(0, 'M'); k.addData(URL0()); k.make(); return k.createSvgTag({ cellSize: 6, margin: 3, scalable: true }); }
  function sheet() {
    const b = byUid(S.sheet.b), n = intl(b.guest.phone), t = encodeURIComponent(msg(b)), ok = n.length > 8;
    return '<div class="sheet-in" role="dialog" aria-modal="true" aria-labelledby="sh-title"><div class="sheet-head"><div><h2 id="sh-title" tabindex="-1">House rules for the guest</h2><p class="sub">Room ' + rl(b.roomNo) + ', ' + esc(guestName(b)) + '</p></div><button class="btn ghost" data-a="close">Close</button></div>' +
      '<div class="card"><h3>Send them</h3>' + (ok ? '<div class="stack"><a class="btn" data-rl="sent" data-b="' + b.uid + '" href="sms:+' + n + '?body=' + t + '">Send by SMS</a><a class="btn ghost" data-rl="sent" data-b="' + b.uid + '" target="_blank" rel="noopener" href="https://wa.me/' + n + '?text=' + t + '">WhatsApp</a><a class="btn ghost" data-rl="sent" data-b="' + b.uid + '" target="_blank" rel="noopener" href="https://t.me/share/url?url=' + encodeURIComponent(URL0()) + '&text=' + t + '">Telegram</a></div><p class="hint">Your phone opens with the message written. You only press send.</p>' : '<p class="note warn">This guest has no phone number. Use the QR code.</p>') + '</div>' +
      '<div class="card" style="text-align:center"><h3>Or the guest scans this</h3><div class="rqr">' + qr() + '</div></div>' +
      '<details class="card"><summary>Read the rules here</summary>' + HRules.html({ times: times() }, I18N.otherName() === 'English') + '</details>' +
      '<button class="btn wide" data-rl="ok" data-b="' + b.uid + '">The guest saw the rules and accepts them</button></div>';
  }
  const _rs = renderSheet;
  window.renderSheet = function () {
    if (S.sheet && S.sheet.kind === 'r-send') { const el = q('#sheet'); el.innerHTML = sheet(); el.hidden = false; el.scrollTop = 0; document.body.classList.add('sheet-open'); q('#sh-title', el).focus({ preventScroll: true }); return; }
    const x = _rs(), f = q('#bookForm'); if (f && !q('#f_rules')) { const b = q('button[type=submit]', f); if (b) b.insertAdjacentHTML('beforebegin', '<label class="check"><input type="checkbox" id="f_rules" checked><span>Send the house rules after booking</span></label>'); } return x;
  };
  const _occ = occupiedCard;
  window.occupiedCard = function (r, t) { const h = _occ(r, t), b = activeBooking(r.no); if (!b || S.priv) return h; const D = x => x instanceof Date ? x : new Date(x.$d !== undefined ? x.$d : x);
    return h + '<div class="card"><h3>House rules</h3>' + (b.rulesOk ? '<p class="note ok">The guest accepted them on ' + fmtDay(D(b.rulesOk)) + ', ' + fmtTime(D(b.rulesOk)) + '.</p>' : b.rulesAt ? '<p class="sub">Sent on ' + fmtDay(D(b.rulesAt)) + ', ' + fmtTime(D(b.rulesAt)) + '.</p>' : '<p class="sub">Not sent yet.</p>') + (canAct() ? '<button class="btn ghost wide" data-rl="open" data-b="' + b.uid + '">Send or show the house rules</button>' : '') + '</div>'; };
  document.addEventListener('click', e => { const el = e.target.closest('[data-rl]'); if (!el || !S.user || !canAct()) return; const b = byUid(el.dataset.b), a = el.dataset.rl; if (!b) return;
    if (a === 'open') { S.sheet = { kind: 'r-send', b: b.uid }; renderSheet(); }
    else if (a === 'sent') { b.rulesAt = now(); save(); }
    else { b.rulesOk = now(); logIt(S.user.name, 'Room ' + rl(b.roomNo) + ': the guest accepted the house rules'); save(); closeSheet(); toast('Saved.'); } });
  const css = document.createElement('style'); css.textContent = '.rqr svg{width:200px;height:200px;background:#fff;border-radius:8px}'; document.head.appendChild(css);
})();
