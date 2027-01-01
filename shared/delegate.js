/* Owner jobs passed on to the manager, reception, finance or the store keeper, so the owner never has to give out a password.
   The owner ticks who may do what; the server keeps the list and checks the jobs that touch accounts and the hotel name.
   The master key, starting the hotel over, saved copies and this list itself always stay with the owner.
   Needs from the app: window.S (S.user), window.NET (user, pin), rpc(fn, args), render(), toast(msg). */
(function () {
  'use strict';
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const GROUPS = [['manager', 'Manager'], ['reception', 'Reception'], ['finance', 'Finance'], ['store', 'Store keeper']];
  /* key, job, where it is done, which groups can use it there */
  const POWERS = [
    ['unlock', 'Unlock accounts and set new passwords, without the master key', 'Menu, Staff accounts', ['manager', 'reception', 'finance', 'store']],
    ['pause', 'Pause and un-pause staff accounts', 'Menu, Staff accounts', ['manager', 'reception', 'finance', 'store']],
    ['discounts', 'Give discounts and approve discount requests', 'Reception, a guest\u2019s room', ['manager', 'reception']],
    ['prices', 'Change room prices when they are locked to the owner', 'Reception, Admin, Prices', ['manager']],
    ['rooms', 'Room numbers and room types', 'Reception, Admin, Prices', ['manager']],
    ['vat', 'VAT setting', 'Reception, Admin, Prices', ['manager']],
    ['times', 'Stay times and how many receptionists per shift', 'Reception, Admin', ['manager']],
    ['practice', 'Allow practice mode for staff', 'Reception, Admin, Staff', ['manager']],
    ['identity', 'Hotel name, slogan and logo', 'Reception, Admin, Hotel', ['manager']],
    ['cashflow', 'See the cash flow sheet', 'Reception, Admin, Hotel', ['manager']],
    ['telegram', 'Telegram bot settings', 'Reception and Costs', ['manager']],
    ['fin_approve', 'Approve changes to payments, starting amounts and corrections', 'Costs, Finance', ['manager', 'finance']],
    ['fin_reports', 'Spending, reports and cost analysis', 'Costs, Finance', ['manager', 'finance']],
    ['bills', 'Change the list of monthly bills', 'Costs, Duties', ['manager']],
    ['upkeep', 'Petty cash float, monthly budget and meter reading day', 'Costs, Upkeep', ['manager']]
  ];
  const KEEP = ['Change the master key', 'Start the hotel over and restore saved copies', 'Security rules: auto-lock and money passwords', 'Who may change room prices', 'This list'];
  const LS = 'hotel-deleg';
  let D = (() => { try { return JSON.parse(localStorage.getItem(LS) || 'null') || { data: {} }; } catch (x) { return { data: {} }; } })(), loading = false, last = 0;
  /* the apps keep S and NET as top-level constants, which are not properties of window */
  const user = () => (typeof S !== 'undefined' && S && S.user) || null;
  const net = () => (typeof NET !== 'undefined' && NET && NET.user ? NET : null);
  const isOwner = () => !!(user() && user().id === 'ow');
  const groupOf = u => !u ? 'none' : u.id === 'ow' ? 'owner' : u.id === 'mg' ? 'manager' : u.role === 'reception' ? 'reception' : u.role === 'finance' ? 'finance' : u.role === 'store' ? 'store' : 'none';
  function can(k) { const u = user(); if (!u) return false; if (u.id === 'ow') return true; if (window.PRACTICE) return false; refresh(); return ((D.data || {})[k] || []).indexOf(groupOf(u)) >= 0; }
  async function refresh(force) {
    if (loading || !user() || !net()) return; if (!force && Date.now() - last < 5 * 60000) return;
    loading = true; last = Date.now();
    try { const r = await rpc('get_delegations', { p_user: NET.user, p_pin: NET.pin });
      if (r && r.ok) { const changed = JSON.stringify(r.data || {}) !== JSON.stringify(D.data || {}); D = { data: r.data || {}, at: r.at }; try { localStorage.setItem(LS, JSON.stringify(D)); } catch (x) { /* none */ } if (changed && typeof render === 'function') render(); } }
    catch (x) { /* offline: keep the last list */ }
    loading = false;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(true); });

  /* ---------- the owner's table ---------- */
  function ownerCard() {
    if (!isOwner() || window.PRACTICE) return ''; refresh();
    const d = D.data || {};
    return '<form id="dgForm" class="card" novalidate><h3>Pass on owner jobs</h3><p class="sub" style="margin-bottom:8px">Tick who may do each job with their own password. You never need to give out yours. Every change is sent to Telegram.</p>' +
      '<div class="err" role="alert" hidden></div>' +
      POWERS.map(p => '<div class="dg-job"><b>' + e(p[1]) + '</b><small class="sub">' + e(p[2]) + '</small><div class="dg-who" role="group" aria-label="' + e(p[1]) + '">' +
        GROUPS.filter(g => p[3].indexOf(g[0]) >= 0).map(g => '<label class="dg-chip"><input type="checkbox" data-dg="' + p[0] + '|' + g[0] + '"' + ((d[p[0]] || []).indexOf(g[0]) >= 0 ? ' checked' : '') + '><span>' + g[1] + '</span></label>').join('') + '</div></div>').join('') +
      '<p class="sub" style="margin-top:8px">Always yours: ' + KEEP.map(e).join('; ') + '. Nobody you pass jobs to can change your password or the manager\u2019s.</p>' +
      '<label class="f">Your password<input id="dg_pw" type="password" inputmode="numeric" autocomplete="current-password"><small>To confirm it is you.</small></label>' +
      '<button class="btn wide" type="submit">Save who may do what</button></form>';
  }
  document.addEventListener('submit', async ev => {
    if (!ev.target || ev.target.id !== 'dgForm') return; ev.preventDefault(); ev.stopImmediatePropagation();
    const f = ev.target, err = f.querySelector('.err'), pw = f.querySelector('#dg_pw').value, out = {};
    f.querySelectorAll('[data-dg]').forEach(c => { if (!c.checked) return; const [k, g] = c.dataset.dg.split('|'); (out[k] = out[k] || []).push(g); });
    if (!pw) { err.hidden = false; err.textContent = 'Enter your password to confirm.'; return; }
    const btn = f.querySelector('[type=submit]'); btn.disabled = true;
    try { const r = await rpc('set_delegations', { p_user: 'ow', p_pin: pw, p_data: out }); btn.disabled = false;
      if (!r || !r.ok) { err.hidden = false; err.textContent = r && (r.error === 'wrong' || r.error === 'locked_now') ? 'That password is not right.' : r && r.error === 'locked' ? 'Too many wrong passwords here. Try again in ' + (r.mins || 15) + ' minutes.' : 'That did not save. Try again.'; return; }
      D = { data: r.data || {}, at: new Date().toISOString() }; try { localStorage.setItem(LS, JSON.stringify(D)); } catch (x) { /* none */ }
      toast('Saved. Each person sees their new jobs the next time their app refreshes.'); render(); }
    catch (x) { btn.disabled = false; err.hidden = false; err.textContent = 'No connection. Try again.'; }
  }, true);

  /* ---------- delegated staff accounts (menu item and dialog) ---------- */
  function menuItem() { return !isOwner() && (can('unlock') || can('pause')) ? '<button class="mi" data-dgopen="staff">Staff accounts</button>' : ''; }
  let dlg = null;
  function close() { if (dlg) { dlg.remove(); dlg = null; document.body.style.overflow = ''; } }
  async function openStaff() {
    close(); dlg = document.createElement('div'); dlg.className = 'dg-back'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'dgTitle');
    dlg.innerHTML = '<div class="dg-box"><button type="button" class="dg-x" data-dgclose aria-label="Close">\u00d7</button><h2 id="dgTitle">Staff accounts</h2><p class="sub">Loading\u2026</p></div>';
    document.body.appendChild(dlg); document.body.style.overflow = 'hidden';
    let r; try { r = await rpc('delegate_accounts', { p_user: NET.user, p_pin: NET.pin }); } catch (x) { r = { ok: false, error: 'offline' }; }
    const box = dlg && dlg.querySelector('.dg-box'); if (!box) return;
    if (!r || !r.ok) { box.innerHTML = '<button type="button" class="dg-x" data-dgclose aria-label="Close">\u00d7</button><h2 id="dgTitle">Staff accounts</h2><p class="note bad">' + (r && r.error === 'not_allowed' ? 'The owner has not passed this job on to you.' : 'No connection. Try again when you are online.') + '</p>'; return; }
    const u = can('unlock'), p = can('pause'), acc = r.accounts || [];
    box.innerHTML = '<button type="button" class="dg-x" data-dgclose aria-label="Close">\u00d7</button><h2 id="dgTitle">Staff accounts</h2><p class="sub" style="margin-bottom:10px">The owner passed this job to you. Everything you do here is sent to the owner on Telegram.</p>' +
      acc.map(a => '<div class="swap"><span>' + e(a.name) + '<small class="sub" style="display:block">' + (a.locked ? 'Access ended' : a.paused ? 'Paused' : 'Working') + '</small></span>' +
        (p ? '<button class="btn ' + (a.paused ? '' : 'ghost') + '" data-dgpause="' + e(a.id) + '" data-to="' + (a.paused ? '0' : '1') + '">' + (a.paused ? 'Give rights back' : 'Pause') + '</button>' : '') + '</div>').join('') +
      (u ? '<form id="dgPinForm" novalidate style="margin-top:14px"><div class="err" role="alert" hidden></div><label class="f">Account<select id="dg_who">' + acc.map(a => '<option value="' + e(a.id) + '">' + e(a.name) + (a.locked ? ' (access ended)' : '') + '</option>').join('') + '</select></label>' +
        '<label class="f">New password for that person<input id="dg_new" type="password" inputmode="numeric" autocomplete="new-password"><small>At least 4 characters. Tell it to them in person.</small></label>' +
        '<label class="f">The same again<input id="dg_new2" type="password" inputmode="numeric" autocomplete="new-password"></label><button class="btn wide" type="submit">Unlock and set the password</button></form>' : '');
  }
  document.addEventListener('click', async ev => {
    if (ev.target.closest('[data-dgopen]')) { ev.preventDefault(); ev.stopPropagation(); openStaff(); return; }
    if (ev.target.closest('[data-dgclose]') || (dlg && ev.target === dlg)) { close(); return; }
    const b = ev.target.closest('[data-dgpause]'); if (!b) return;
    b.disabled = true; let r; try { r = await rpc('set_paused', { p_user: NET.user, p_pin: NET.pin, p_target: b.dataset.dgpause, p_paused: b.dataset.to === '1' }); } catch (x) { r = null; }
    toast(r && r.ok ? (b.dataset.to === '1' ? 'Paused.' : 'Rights given back.') : 'That did not work. Try again.'); openStaff();
  }, true);
  document.addEventListener('submit', async ev => {
    if (!ev.target || ev.target.id !== 'dgPinForm') return; ev.preventDefault(); ev.stopImmediatePropagation();
    const f = ev.target, err = f.querySelector('.err'), a = f.querySelector('#dg_new').value, b = f.querySelector('#dg_new2').value, who = f.querySelector('#dg_who').value;
    if (a.length < 4) { err.hidden = false; err.textContent = 'Give a new password of at least 4 characters.'; return; }
    if (a !== b) { err.hidden = false; err.textContent = 'The two passwords are not the same.'; return; }
    let r; try { r = await rpc('delegate_set_pin', { p_user: NET.user, p_pin: NET.pin, p_target: who, p_new: a }); } catch (x) { r = null; }
    if (!r || !r.ok) { err.hidden = false; err.textContent = r && r.error === 'not_allowed' ? 'You cannot set a password for that account.' : 'That did not work. Try again.'; return; }
    toast('Done. The account is unlocked with the new password.'); openStaff();
  }, true);
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && dlg) close(); });
  const st = document.createElement('style');
  st.textContent = '.dg-back{position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}.dg-box{background:var(--card,#fff);color:var(--ink,#111);width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px}' +
    '@media(min-width:640px){.dg-back{align-items:center}.dg-box{border-radius:18px}}.dg-x{float:right;width:44px;height:44px;border-radius:50%;border:1px solid var(--line,#ccc);background:transparent;font-size:22px;color:inherit;cursor:pointer}.dg-job{border-top:1px solid var(--line,#ddd);padding:12px 0}.dg-job b{display:block}.dg-job small{display:block;margin:2px 0 8px}.dg-who{display:flex;flex-wrap:wrap;gap:8px}' +
    '.dg-chip{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:6px 14px;border:1.5px solid var(--line,#ccc);border-radius:999px;cursor:pointer}.dg-chip input{width:20px;height:20px;margin:0}.dg-chip:has(input:checked){border-color:var(--accent,var(--brand,#1d4e89));background:color-mix(in srgb,var(--accent,#1d4e89) 12%,transparent)}';
  document.head.appendChild(st);
  window.HDeleg = { can: can, refresh: refresh, ownerCard: ownerCard, menuItem: menuItem, POWERS: POWERS };
})();
