/* Accounts on the phone: the workers' real names on the sign-in screen, and a reminder to choose your own password.
   Loaded after the app's own script in Reception and Costs. Needs rpc, NET, S, USERS, render, toast, esc. */
(function () {
  'use strict';
  const LS = 'hotel-names', q = s => document.querySelector(s);
  const DEF = {}; USERS.forEach(u => { DEF[u.id] = u.name; });
  function put(n) { if (!n) return; USERS.forEach(u => { if (n[u.id] && typeof n[u.id] === 'string') u.name = n[u.id]; }); }
  function keep(n) { if (!n) return; put(n); try { localStorage.setItem(LS, JSON.stringify(n)); } catch (e) { /* asked again at the next sign-in */ } }
  const known = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null') || {}; } catch (e) { return {}; } };
  put(known());
  const isA = () => !!(S.user && (S.user.id === 'ow' || S.user.id === 'mg'));
  let want = false;
  const _rpc = rpc;
  window.rpc = async function (fn, a) {
    const r = await _rpc(fn, a);
    if (fn === 'login' && r && r.ok) { keep(r.names); want = !!r.must_change; if (want) wait(0); }
    if (fn === 'set_pin' && r && r.ok) want = false;
    return r;
  };
  /* the reminder comes when the app is open, not over the sign-in screen */
  function wait(n) { setTimeout(() => { if (!want || window.PRACTICE) return; if (S.user && !S.sheet && !q('#pwgate') && !q('.dg-back')) ask(); else if (n < 90) wait(n + 1); }, 1000); }
  let box = null;
  function shut() { if (box) { box.remove(); box = null; document.body.style.overflow = ''; } }
  function dlg(title, html) { shut(); box = document.createElement('div'); box.className = 'dg-back'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'acT');
    box.innerHTML = '<div class="dg-box"><button type="button" class="dg-x" data-acx aria-label="Close">×</button><h2 id="acT">' + title + '</h2>' + html + '</div>'; document.body.appendChild(box); document.body.style.overflow = 'hidden'; }
  function ask() {
    want = false;
    dlg('Choose your own password', '<p class="sub" style="margin:6px 0 12px">You still use the first password, or one that somebody else gave you. Choose one that only you know, so nobody can work under your name.</p><form id="acPw" novalidate><div class="err" role="alert" hidden></div>' +
      '<label class="f">New password<input id="ac_a" type="password" inputmode="numeric" autocomplete="new-password"><small>At least 4 characters. Keep it to yourself.</small></label><label class="f">New password again<input id="ac_b" type="password" inputmode="numeric" autocomplete="new-password"></label>' +
      '<div class="stack"><button class="btn wide" type="submit">Save my password</button><button class="btn ghost wide" type="button" data-acx>Later</button></div></form>');
  }
  function names() {
    const k = known(), L = ['ra', 'rb', 'mg', 'fm', 'sk'].concat(S.user.id === 'ow' ? ['ow'] : []), JOB = { ra: 'First receptionist', rb: 'Second receptionist', mg: 'Manager', fm: 'Finance manager', sk: 'Store keeper', ow: 'Owner' };
    dlg('Names of the workers', '<p class="sub" style="margin:6px 0 12px">Write the real name of the person who uses each account. It shows when they sign in, and on everything they do from now on. When a new person takes over, change the name and give them a new password.</p><form id="acNm" novalidate><div class="err" role="alert" hidden></div>' +
      L.map(i => '<label class="f">' + JOB[i] + '<input id="an_' + i + '" maxlength="30" autocomplete="off" value="' + esc(k[i] || DEF[i] || JOB[i]) + '"></label>').join('') + '<button class="btn wide" type="submit">Save the names</button></form>');
  }
  const _mi = window.HDeleg && HDeleg.menuItem;
  if (_mi) HDeleg.menuItem = () => _mi() + (isA() && !window.PRACTICE ? '<button class="mi" data-acnames>Names of the workers</button>' : '');
  document.addEventListener('click', e => {
    if (e.target.closest('[data-acnames]')) { e.preventDefault(); e.stopPropagation(); names(); }
    else if (e.target.closest('[data-acx]') || (box && e.target === box)) shut();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
  document.addEventListener('submit', async e => {
    const id = e.target && e.target.id; if (id !== 'acPw' && id !== 'acNm') return; e.preventDefault(); e.stopImmediatePropagation();
    const f = e.target, er = f.querySelector('.err'), bad = m => { er.hidden = false; er.textContent = m; }, btn = f.querySelector('[type=submit]');
    if (id === 'acPw') {
      const a = q('#ac_a').value, b = q('#ac_b').value;
      if (a.length < 4) return bad('The new password needs at least 4 characters.'); if (a !== b) return bad('The two new passwords are not the same.');
      btn.disabled = true; let r; try { r = await rpc('set_pin', { p_user: NET.user, p_pin: NET.pin, p_new: a }); } catch (x) { r = null; } btn.disabled = false;
      if (!r) return bad('No connection. Try again.'); if (!r.ok) return bad(r.error === 'same_pin' ? 'That is the password you have now. Choose a different one.' : 'That did not work. Try again.');
      NET.pin = a; shut(); toast('Password changed.'); return;
    }
    const k = known(); let last = null; btn.disabled = true;
    for (const i of f.querySelectorAll('input')) { const t = i.id.slice(3), v = i.value.trim(), was = k[t] || DEF[t] || ''; if (!v || v === was) continue;
      let r; try { r = await rpc('set_staff_name', { p_user: NET.user, p_pin: NET.pin, p_target: t, p_name: v }); } catch (x) { r = null; }
      if (!r || !r.ok) { btn.disabled = false; if (last) keep(last); return bad(!r ? 'No connection. Try again.' : r.error === 'name_used' ? 'Two workers have the same name. Add the father’s name.' : r.error === 'bad_name' ? 'A name has 2 to 30 letters.' : 'That did not work. Try again.'); }
      last = r.names; if (typeof logIt === 'function') logIt(S.user.name, 'Changed the name ' + r.old + ' to ' + r.names[t]); }
    if (last) keep(last); shut(); render(); toast(last ? 'Saved. Other phones show the names after the next sign-in.' : 'Nothing was changed.');
  }, true);
  window.HAccount = { names: names, ask: ask };
})();
