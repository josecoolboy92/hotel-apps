/* Costs 1.7: help and emergency for every worker, and for the owner and the manager a check of the bed sheets
   collected against the stays that ended: more dirty sheets than stays can mean rooms used without a booking. */
(function () {
  'use strict';
  if (KEEP.indexOf('linenRule') < 0) KEEP.push('linenRule');
  const D = x => x instanceof Date ? x : new Date(x && x.$d !== undefined ? x.$d : x);
  const num = v => Number(String(v == null ? '' : v).replace(/[, ]/g, ''));
  const tg = text => (!window.PRACTICE && NET.user) ? rpc('tg_report', { p_user: NET.user, p_pin: NET.pin, p_text: text }).catch(() => null) : Promise.resolve(null);

  /* ---------- Help and emergency (shared/help.js) ---------- */
  function recContacts() {
    const c = REC_DATA && Array.isArray(REC_DATA.contacts) ? REC_DATA.contacts.filter(x => x && x.phone) : null;
    if (c) { try { localStorage.setItem('hotel-contacts', JSON.stringify(c)); } catch (e) { /* fine */ } }
    return c || [];
  }
  window.HELP_CFG = {
    contacts: recContacts,
    signedIn: () => !!(S.user && NET.user),
    send: async text => { try { logIt(S.user.name, 'Sent a red flag: ' + text.split('\n')[0]); save(); } catch (e) { /* the message still goes */ } return tg('\u{1F6A8} RED FLAG from ' + S.user.name + '\n' + text); },
    sos: (kind, tel) => { try { logIt(S.user.name, kind + ': called ' + tel); save(); } catch (e) { /* the message still goes */ } return { id: kind, sent: tg('\u{1F6A8} ' + kind.toUpperCase() + '\n' + S.user.name + ' is calling ' + tel + ' now.') }; },
    more: (id, where, text) => tg('\u{1F6A8} ' + id + (where ? ' · ' + where : '') + '\n' + text + '\n' + S.user.name),
    mistake: () => tg('\u2705 False alarm: the emergency button was pressed by mistake. ' + S.user.name),
    shift: () => ''
  };
  const _menu = headerMenu;
  window.headerMenu = function (items) { return _menu('<button class="mi" data-a="help-open">Help and emergency</button>' + items); };
  const _login = viewLogin;
  window.viewLogin = function () { return _login() + '<div class="stack" style="margin-top:14px"><button class="btn ghost" type="button" data-a="help-open">Emergency numbers</button></div>'; };
  if (!S.user) { try { renderMain(); } catch (e) { /* drawn on the next render */ } }

  /* ---------- Linen against stays ---------- */
  function rule() { const r = S.linenRule || {}; return { out: Number.isFinite(r.out) ? r.out : 2, stay: Number.isFinite(r.stay) ? r.stay : 0, slack: Number.isFinite(r.slack) ? r.slack : 2 }; }
  function dayStartMin() { const t = REC_DATA && REC_DATA.times; return t && Number.isInteger(t.dayStart) ? t.dayStart : 450; }
  function sheetsIn(text) { if (!/Dirty linen collected:/i.test(text || '')) return 0; let n = 0; String(text).replace(/(\d+) bed sheets?/gi, (z, k) => { n += +k; return z; }); return n; }
  function linenDays(n) {
    const ds = dayStartMin(), t = now(), cur = new Date(t); cur.setUTCHours(Math.floor(ds / 60), ds % 60, 0, 0); if (t < cur) cur.setUTCDate(cur.getUTCDate() - 1);
    const B = (REC_DATA && REC_DATA.bookings) || [], M = (STORE && STORE.moves) || [], R = rule(), out = [];
    for (let i = n - 1; i >= 0; i--) {
      const a = addDays(cur, -i), z = addDays(a, 1);
      const left = B.filter(b => b.status === 'closed' && b.outAt && D(b.outAt) >= a && D(b.outAt) < z).length;
      const over = B.filter(b => b.status !== 'cancelled' && !b.tentative && b.stay === 'night' && D(b.inAt) < a && (b.outAt ? D(b.outAt) >= z : true) && D(b.exitAt) >= z).length;
      const got = M.filter(m => D(m.at) >= a && D(m.at) < z).reduce((s, m) => s + sheetsIn(m.text), 0);
      const exp = left * R.out + over * R.stay;
      out.push({ a: a, left: left, over: over, got: got, exp: exp, extra: got - exp - R.slack > 0 ? got - exp : 0 });
    }
    return out;
  }
  function linenCard() {
    if (!STORE || !REC_DATA) return '<div class="card" id="xLinen"><h3>Linen and stays</h3><p class="sub">Loading the store and reception records…</p></div>';
    const R = rule(), L = linenDays(14), bad = L.filter(d => d.extra > 0), can = isAdm();
    let h = '<div class="card" id="xLinen"><h3>Linen and stays</h3><p class="sub">Bed sheets the store keeper records as collected dirty, against the stays that ended that day. Many more sheets than stays can mean a room was used without a booking. It only works if dirty linen is recorded the same day.</p>';
    h += bad.length ? '<p class="note warn">' + bad.length + (bad.length === 1 ? ' day has' : ' days have') + ' more sheets than the stays explain.</p>' : '<p class="note ok">The sheets match the stays.</p>';
    h += '<div class="scroll" tabindex="0"><table class="t xlin"><tr><th>Day</th><th class="n">Stays ended</th><th class="n">Staying on</th><th class="n">Sheets expected</th><th class="n">Sheets collected</th></tr>' +
      L.slice().reverse().map(d => '<tr' + (d.extra > 0 ? ' class="xwarn"' : '') + '><td>' + fmtDay(d.a) + '</td><td class="n">' + d.left + '</td><td class="n">' + d.over + '</td><td class="n">' + d.exp + '</td><td class="n">' + d.got + (d.extra > 0 ? ' ⚠ +' + d.extra : '') + '</td></tr>').join('') + '</table></div>';
    if (can) h += '<form id="xLinenRule" novalidate style="margin-top:10px"><div class="err" role="alert" hidden></div><div class="xpair3"><label class="f">Sheets per stay that ends<input id="xl_out" inputmode="numeric" value="' + R.out + '"></label><label class="f">Sheets per room staying on, each day<input id="xl_stay" inputmode="numeric" value="' + R.stay + '"></label><label class="f">Extra allowed per day<input id="xl_slack" inputmode="numeric" value="' + R.slack + '"></label></div><button class="btn ghost" type="submit">Save</button></form>';
    return h + '</div>';
  }
  const _upk = viewUpkeep;
  window.viewUpkeep = function () { return _upk() + (isAdm() ? linenCard() : ''); };
  document.addEventListener('submit', e => {
    if (e.target.id !== 'xLinenRule') return;
    e.preventDefault(); e.stopImmediatePropagation();
    const o = num(document.getElementById('xl_out').value), s = num(document.getElementById('xl_stay').value), k = num(document.getElementById('xl_slack').value);
    const ok = v => Number.isInteger(v) && v >= 0 && v <= 20;
    if (!ok(o) || !ok(s) || !ok(k)) { showErrors(['Use whole numbers from 0 to 20.'], e.target); return; }
    S.linenRule = { out: o, stay: s, slack: k }; logIt(S.user.name, 'Linen check: ' + o + ' sheets per stay, ' + s + ' per room staying on, ' + k + ' extra allowed'); save(); render(); toast('Saved.');
  }, true);
  const css = document.createElement('style');
  css.textContent = '.xpair3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-items:end}.xlin td:first-child{white-space:nowrap}.xpair3 .f{font-size:14px}tr.xwarn td{background:var(--warn-bg,#FFF4D6)}';
  document.head.appendChild(css);
  window.COSTS_PLUS2 = { linenDays: linenDays, sheetsIn: sheetsIn };
})();
