/* Reception 2.0: incidents (medical, police, accident, theft, disorder), the guest blacklist, and what to look for on the cameras. */
(function () {
  'use strict';
  ['incidents', 'blacklist'].forEach(k => { if (KEEP.indexOf(k) < 0) KEEP.push(k); });
  const q = (s, r) => (r || document).querySelector(s), D = x => x instanceof Date ? x : new Date(x && x.$d !== undefined ? x.$d : x);
  const ens = () => { if (!Array.isArray(S.incidents)) S.incidents = []; if (!Array.isArray(S.blacklist)) S.blacklist = []; };
  const KIND = ['Disorderly conduct', 'Theft', 'Unwanted activity', 'Damage', 'Fight or threat', 'Medical emergency', 'Accident', 'Police', 'Fire', 'Other'];
  const tg = text => window.PRACTICE || !NET.user ? Promise.resolve({ ok: true, sent: 0 }) : rpc('tg_report', { p_user: NET.user, p_pin: NET.pin, p_text: text }).catch(() => null);
  const byUid = u => S.bookings.find(b => b.uid === u), dig = s => String(s || '').replace(/\D/g, '').slice(-9), idn = s => String(s || '').replace(/[^a-z0-9]/gi, '').toUpperCase(), nm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const decide = () => adminCanChange();
  /* the same phone or ID number is a sure match; the same full name only asks for a look at the ID card */
  function match(g) { ens(); const p = dig(g.phone), n = idn(g.idNo), full = nm([g.first, g.father, g.grand].join(' ')); let near = null;
    for (const x of S.blacklist) { if (x.st === 'off') continue; if ((p.length === 9 && dig(x.phone) === p) || (n.length > 3 && idn(x.idNo) === n)) return { x: x, sure: true }; if (full.split(' ').length > 2 && nm(x.name) === full) near = { x: x, sure: false }; } return near; }
  const warn = m => m.sure ? (m.x.st === 'wait' ? 'This guest was reported and waits for the owner’s decision: ' : 'This guest is on the blacklist: ') + m.x.why : 'Same name as someone on the blacklist. Compare the ID card: ' + m.x.why;
  window.HBlack = { match: match };

  function live() { const box = q('#retGuest'); if (!box) return; let w = q('#blWarn'); const v = i => (q('#' + i) || {}).value || '', m = match({ first: v('f_first'), father: v('f_father'), grand: v('f_grand'), phone: v('f_phone'), idNo: v('f_idnum') });
    if (!m) { if (w) w.remove(); return; } if (!w) { w = document.createElement('p'); w.id = 'blWarn'; w.className = 'note bad'; w.setAttribute('role', 'alert'); box.after(w); } w.textContent = warn(m); }
  document.addEventListener('input', e => { if (/^f_(first|father|grand|phone|idnum)$/.test(e.target.id || '')) { live(); PASS = ''; } });
  let PASS = '';
  document.addEventListener('submit', e => {
    if (e.target.id !== 'bookForm') return; const g = readGuest(), m = match(g); if (!m || !m.sure || m.x.st !== 'on') return;
    if (!decide()) { e.preventDefault(); e.stopImmediatePropagation(); showErrors([warn(m), 'Only the owner or the manager can book this guest.'], e.target); return; }
    if (PASS !== m.x.uid) { PASS = m.x.uid; e.preventDefault(); e.stopImmediatePropagation(); showErrors([warn(m), 'Press the booking button again to book anyway.'], e.target); }
    else { PASS = ''; logIt(S.user.name, 'Booked a guest who is on the blacklist: ' + m.x.name); }
  }, true);
  const _al = alertList;
  window.alertList = function (t) { const L = _al(t); if (S.priv) return L; ens(); S.bookings.forEach(b => { if (b.status !== 'active' || b.blOk) return; const m = match(b.guest || {}); if (m && m.sure) L.unshift({ cls: 'occ', room: b.roomNo, text: guestName(b) + ': ' + warn(m) }); });
    const w = S.blacklist.filter(x => x.st === 'wait').length; if (w && decide()) L.unshift({ cls: 'shift', tag: 'Safety', text: w + ' guests wait for your decision on the blacklist: Services, Safety.' }); return L; };

  /* ---------- One tap: the phone calls and the owner gets the message ---------- */
  Object.assign(window.HELP_CFG = window.HELP_CFG || {}, {
    sos: function (kind, tel) { ens(); const x = { uid: uidNew(), at: now(), kind: kind, room: '', guest: '', text: '', by: S.user.name, called: tel }; S.incidents.push(x); logIt(S.user.name, kind + ': called ' + tel); save(); return { id: x.uid, sent: tg('🚨 ' + kind.toUpperCase() + '\n' + S.user.name + ' is calling ' + tel + ' now, ' + fmtTime(now()) + '.') }; },
    more: function (id, where, text) { const x = S.incidents.find(i => i.uid === id); if (x) { x.room = where; x.text = text; } save(); if (S.view === 'svc') render(); return tg('🚨 ' + (x ? x.kind : 'Incident') + (where ? ' · ' + where : '') + '\n' + text + '\n' + S.user.name); },
    mistake: function (id) { const x = S.incidents.find(i => i.uid === id); if (x) { x.false = 1; x.closed = now(); } logIt(S.user.name, 'The emergency tap was a mistake'); save(); if (S.view === 'svc') render(); return tg('✅ False alarm: the emergency button was pressed by mistake. ' + S.user.name); }
  });

  /* ---------- Services: Safety ---------- */
  const last = () => S.incidents.slice().sort((a, b) => D(b.at) - D(a.at));
  function incRow(x) { return '<div class="logline"><b><span>' + x.kind + '</span>' + (x.room ? ' · ' + esc(x.room) : '') + (x.guest ? ' · ' + esc(x.guest) : '') + '</b><small>' + fmtDay(D(x.at)) + ', ' + fmtTime(D(x.at)) + ' (' + ethClock(D(x.at)) + '), ' + esc(x.by) + (x.called ? ', called ' + esc(x.called) : '') + '</small>' + (x.false ? '<p class="sub">False alarm</p>' : x.text ? '<p>' + esc(x.text) + '</p>' : '') + (x.cam ? '<small>Camera to check: ' + esc(x.cam) + '</small>' : '') + (canAct() && !x.closed ? '<div class="row"><button class="btn ghost" data-sf="done" data-id="' + x.uid + '">It is solved</button></div>' : '') + '</div>'; }
  function blRow(x) { return '<div class="logline"><b>' + esc(x.name) + '</b><small>' + (x.phone ? esc(x.phone) + ' · ' : '') + (x.idNo ? 'ID ' + esc(x.idNo) + ' · ' : '') + fmtDay(D(x.at)) + ', ' + esc(x.by) + '</small><p>' + esc(x.why) + '</p>' + (decide() ? '<div class="row">' + (x.st === 'wait' ? '<button class="btn" data-sf="yes" data-id="' + x.uid + '">Blacklist</button><button class="btn ghost" data-sf="no" data-id="' + x.uid + '">Do not blacklist</button>' : '<button class="btn ghost" data-sf="no" data-id="' + x.uid + '">Take off the blacklist</button>') + '</div>' : '') + '</div>'; }
  window.safeView = function () {
    ens(); const L = last(), op = L.filter(x => !x.closed), wt = S.blacklist.filter(x => x.st === 'wait'), on = S.blacklist.filter(x => x.st === 'on');
    return '<h2 class="pg">Safety</h2><p class="pgsub">Emergencies, incidents and guests who may not come back.</p><div class="stack"><button class="btn sosb" data-a="help-open">Emergency: police or ambulance</button>' + (canAct() ? '<button class="btn ghost" data-sf="report">Write down an incident</button>' : '') + '</div>' +
      (wt.length ? '<div class="card"><h3>Waiting for the owner or the manager</h3>' + wt.map(blRow).join('') + '</div>' : '') +
      '<div class="card"><h3>Open incidents</h3>' + (op.length ? op.map(incRow).join('') : '<p class="sub">None.</p>') + '</div><div class="card"><h3>Blacklist</h3>' + (on.length ? on.map(blRow).join('') : '<p class="sub">Nobody is on the blacklist.</p>') + (decide() ? '<button class="btn ghost wide" data-sf="add" style="margin-top:10px">Add someone</button>' : '') + '</div>' +
      (L.length > op.length ? '<details class="card"><summary>Earlier incidents</summary>' + L.filter(x => x.closed).slice(0, 40).map(incRow).join('') + '</details>' : '');
  };
  const head = (t, sub) => '<div class="sheet-in" role="dialog" aria-modal="true" aria-labelledby="sh-title"><div class="sheet-head"><div><h2 id="sh-title" tabindex="-1">' + t + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div><button class="btn ghost" data-a="close">Close</button></div>', ERR = '<div class="err" role="alert" hidden></div>';
  const who = () => S.bookings.filter(b => b.status === 'active' || (b.outAt && now() - D(b.outAt) < 14 * 864e5)).sort((a, b) => (a.status === 'active' ? 0 : 1) - (b.status === 'active' ? 0 : 1) || a.roomNo - b.roomNo);
  function repSheet() { const t = now(), p = n => String(n).padStart(2, '0'); return head('Write down an incident', 'The owner gets it on Telegram at once.') + '<form id="safeRep" class="card" novalidate>' + ERR + '<label class="f">What kind?<select id="sf_kind">' + KIND.map(k => '<option>' + k + '</option>').join('') + '</select></label>' +
    '<label class="f">Which guest?<select id="sf_who"><option value="">No guest, or not known</option>' + who().map(b => '<option value="' + b.uid + '"' + (S.sheet.b === b.uid ? ' selected' : '') + '>' + esc(rl(b.roomNo) + ', ' + guestName(b)) + (b.status === 'active' ? '' : ' (left)') + '</option>').join('') + '</select></label><label class="f">Where?<input id="sf_where" maxlength="60" placeholder="For example: corridor on floor 2, the gate"></label>' +
    '<label class="f">What happened?<textarea id="sf_text" rows="4" maxlength="600"></textarea><small>Write only what was seen or found.</small></label><label class="f">Time it happened<input id="sf_time" type="time" value="' + p(t.getUTCHours()) + ':' + p(t.getUTCMinutes()) + '"></label><label class="f">Camera that could show it<input id="sf_cam" maxlength="40" placeholder="For example: reception, corridor floor 2"><small>Optional. The owner sees which camera and what time to look at.</small></label>' +
    '<label class="check"><input type="checkbox" id="sf_bl"><span>' + (decide() ? 'Put this guest on the blacklist' : 'Ask the owner to blacklist this guest') + '</span></label><button class="btn wide" type="submit">Save and tell the owner</button></form><div class="row"><a class="btn ghost" href="tel:991">Call the police, 991</a><a class="btn ghost" href="tel:907">Call an ambulance, 907</a></div></div>'; }
  const addSheet = () => head('Add to the blacklist') + '<form id="safeAdd" class="card" novalidate>' + ERR + '<label class="f">Full name<input id="sa_name" maxlength="80"></label><label class="f">Phone number<input id="sa_phone" type="tel" inputmode="tel"></label><label class="f">ID number<input id="sa_id" maxlength="40"></label><label class="f">Why?<input id="sa_why" maxlength="200"></label><button class="btn wide" type="submit">Blacklist</button></form></div>';
  const SH = { 'sf-rep': repSheet, 'sf-add': addSheet }, _rs = renderSheet;
  window.renderSheet = function () { const k = S.sheet && S.sheet.kind; if (!SH[k]) return _rs(); ens(); const el = q('#sheet'); el.innerHTML = SH[k](); el.hidden = false; el.scrollTop = 0; document.body.classList.add('sheet-open'); const h = q('#sh-title', el); if (h) h.focus({ preventScroll: true }); };
  const _occ = occupiedCard;
  window.occupiedCard = function (r, t) { const h = _occ(r, t), b = activeBooking(r.no); if (!b || S.priv) return h; const m = match(b.guest || {}); return (m && !b.blOk ? '<p class="note bad">' + esc(warn(m)) + '</p>' : '') + h + (canAct() ? '<div class="card"><h3>Safety</h3><p class="sub">Disorder, theft, damage or anything unwanted.</p><button class="btn ghost wide" data-sf="report" data-b="' + b.uid + '">Report this guest</button></div>' : ''); };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-sf]'); if (!el || !S.user || !canAct()) return; const a = el.dataset.sf, id = el.dataset.id; ens();
    if (a === 'report') { S.sheet = { kind: 'sf-rep', b: el.dataset.b || '', back: S.sheet && S.sheet.no }; renderSheet(); return; }
    if (a === 'done') { const x = S.incidents.find(i => i.uid === id); x.closed = now(); x.closedBy = S.user.name; logIt(S.user.name, 'Incident solved: ' + x.kind); save(); render(); return toast('Marked as solved.'); }
    if (!decide()) return; if (a === 'add') { S.sheet = { kind: 'sf-add' }; return renderSheet(); }
    const x = S.blacklist.find(i => i.uid === id); if (!x) return; x.st = a === 'yes' ? 'on' : 'off'; x.decidedBy = S.user.name; x.decidedAt = now(); logIt(S.user.name, (a === 'yes' ? 'Blacklisted ' : 'Not on the blacklist: ') + x.name); save(); render(); toast('Saved.');
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (f.id !== 'safeRep' && f.id !== 'safeAdd') return; e.preventDefault(); e.stopImmediatePropagation(); if (!canAct()) return; ens(); const t = now(), me = S.user.name, v = i => q('#' + i).value.trim();
    if (f.id === 'safeAdd') { if (!decide()) return; const es = []; if (v('sa_name').split(/\s+/).length < 2) es.push('Write the full name.'); if (dig(v('sa_phone')).length < 9 && idn(v('sa_id')).length < 4) es.push('Write the phone number or the ID number, so the right person is stopped.'); if (!v('sa_why')) es.push('Write why.'); if (es.length) return showErrors(es, f);
      S.blacklist.push({ uid: uidNew(), at: t, name: v('sa_name'), phone: v('sa_phone'), idNo: v('sa_id'), why: v('sa_why'), by: me, st: 'on' }); logIt(me, 'Blacklisted ' + v('sa_name') + ': ' + v('sa_why')); save(); closeSheet(); render(); return toast('Saved.'); }
    const b = byUid(v('sf_who')), k = q('#sf_kind').value, bl = q('#sf_bl').checked, es = [], m = /^(\d\d):(\d\d)$/.exec(v('sf_time')); if (!v('sf_text')) es.push('Write what happened.'); if (bl && !b) es.push('Choose the guest to blacklist.'); if (es.length) return showErrors(es, f);
    let w = m ? at(t, +m[1], +m[2]) : t; if (w - t > 60000) w = addDays(w, -1); const room0 = b ? 'Room ' + rl(b.roomNo) : '', where = [room0, v('sf_where')].filter(Boolean).join(', ');
    S.incidents.push({ uid: uidNew(), at: w, kind: k, room: where, guest: b ? guestName(b) : '', bookingUid: b ? b.uid : '', text: v('sf_text'), cam: v('sf_cam'), by: me });
    if (bl) { const g = b.guest; if (!S.blacklist.some(x => x.st !== 'off' && dig(x.phone) && dig(x.phone) === dig(g.phone))) S.blacklist.push({ uid: uidNew(), at: t, name: guestName(b), phone: g.phone || '', idNo: g.idNo || '', why: k + ': ' + v('sf_text').slice(0, 150), by: me, st: decide() ? 'on' : 'wait' }); }
    logIt(me, 'Incident: ' + k + (where ? ', ' + where : '')); save(); const back = S.sheet.back, txt = '⚠️ ' + k.toUpperCase() + (where ? ' · ' + where : '') + (b ? '\nGuest: ' + guestName(b) + (b.guest.phone ? ', ' + b.guest.phone : '') : '') + '\n' + v('sf_text') + '\nTime: ' + fmtTime(w) + (v('sf_cam') ? '\nCamera to check: ' + v('sf_cam') : '') + (bl ? '\n' + (decide() ? 'Blacklisted.' : 'Asks to blacklist this guest.') : '') + '\n' + me;
    if (back) { S.sheet = { no: back, mode: '' }; renderSheet(); } else closeSheet(); render(); const r = await tg(txt); toast(r && r.ok && r.sent ? 'Saved. The owner got the message.' : 'Saved. The Telegram message did not go out, so call the owner.');
  });
  const css = document.createElement('style'); css.textContent = '.btn.sosb{background:#B3261E;border-color:#B3261E;color:#fff}'; document.head.appendChild(css);
})();
