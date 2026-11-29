/* Help and emergency: national emergency numbers, the hotel's own contacts, and a "red flag" message to the owner and
   the manager through the hotel's Telegram bot. Shared by the reception and costs apps.
   Each app sets window.HELP_CFG = { contacts(), signedIn(), send(text) -> Promise, shift() }.
   Any element with data-a="help-open" opens it. */
(function () {
  'use strict';
  /* Ethiopia: 911 general emergency, 991 police, 907 ambulance (Ethiopian Red Cross), 939 fire, 905 Ethiopian Electric Utility */
  const NATIONAL = [['911', 'Emergency', 'Any emergency'], ['991', 'Police', ''], ['907', 'Ambulance', 'Ethiopian Red Cross'], ['939', 'Fire', 'Fire and rescue'], ['905', 'Electricity', 'Ethiopian Electric Utility: power cuts and danger']];
  const KINDS = ['Emergency', 'Fire or smoke', 'Injury or illness', 'Fight or threat', 'Theft or missing money', 'A guest problem', 'Broken or dangerous', 'Something is not right', 'Other'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const tel = p => String(p).replace(/[^\d+]/g, '');
  function cfg() { return window.HELP_CFG || {}; }
  function contacts() {
    let L = [];
    try { L = (cfg().contacts && cfg().contacts()) || []; } catch (e) { L = []; }
    if (!L.length) { try { L = JSON.parse(localStorage.getItem('hotel-contacts') || '[]'); } catch (e) { L = []; } }
    return L.filter(c => c && c.phone);
  }
  function signedIn() { try { return !!(cfg().signedIn && cfg().signedIn()); } catch (e) { return false; } }
  function html() {
    const C = contacts(), si = signedIn();
    return '<div class="hp-in"><div class="hp-head"><h2 id="hp-title" tabindex="-1">Help and emergency</h2><button class="hp-x" data-hp="close">Close</button></div>' +
      '<p class="hp-sub">Tap a number to call. In danger, call first, then tell the owner.</p>' +
      '<div class="hp-grid">' + NATIONAL.map(n => '<a class="hp-call' + (n[0] === '911' ? ' hp-red' : '') + '" href="tel:' + n[0] + '"><b>' + n[0] + '</b><span>' + n[1] + '</span>' + (n[2] ? '<small>' + n[2] + '</small>' : '') + '</a>').join('') + '</div>' +
      '<h3>Hotel contacts</h3>' + (C.length ? '<div class="hp-list">' + C.map(c => '<a class="hp-row" href="tel:' + esc(tel(c.phone)) + '"><span>' + esc(c.name) + '</span><b>' + esc(c.phone) + '</b></a>').join('') + '</div>'
        : '<p class="hp-sub">No hotel numbers yet. The owner or the manager adds them in Reception: Admin, Rules &amp; watch.</p>') +
      '<h3>Send a red flag to the owner and the manager</h3>' + (si
        ? '<form id="hpForm" novalidate><p class="hp-err" role="alert" hidden></p><label class="hp-f">What is happening?<select id="hp_kind">' + KINDS.map(k => '<option>' + k + '</option>').join('') + '</select></label>' +
          '<label class="hp-f">Room or place<input id="hp_where" autocomplete="off" maxlength="40" placeholder="Optional. For example: room 12, the gate"></label>' +
          '<label class="hp-f">Message<textarea id="hp_msg" rows="3" maxlength="600"></textarea></label><button class="hp-send" type="submit">Send now</button><p class="hp-sub">It goes at once to the hotel’s Telegram, with your name and the time.</p></form>'
        : '<p class="hp-sub">Sign in first to send a message. You can call without signing in.</p>') + '</div>';
  }
  let dlg = null, lastFocus = null;
  function open() {
    if (!dlg) {
      dlg = document.createElement('div'); dlg.id = 'helpSheet'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'hp-title');
      document.body.appendChild(dlg);
      dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-hp="close"]')) close(); });
      dlg.addEventListener('submit', send);
    }
    lastFocus = document.activeElement; dlg.innerHTML = html(); dlg.hidden = false; document.body.classList.add('hp-open');
    const h = dlg.querySelector('#hp-title'); if (h) h.focus({ preventScroll: true });
  }
  function close() { if (!dlg) return; dlg.hidden = true; document.body.classList.remove('hp-open'); if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* gone */ } }
  async function send(e) {
    e.preventDefault();
    const f = e.target, err = f.querySelector('.hp-err'), btn = f.querySelector('.hp-send'), kind = f.querySelector('#hp_kind').value, where = f.querySelector('#hp_where').value.trim(), msg = f.querySelector('#hp_msg').value.trim();
    const say = (t, ok) => { err.textContent = t; err.hidden = false; err.className = 'hp-err' + (ok ? ' hp-ok' : ''); };
    if (!msg && (kind === 'Other' || kind === 'Something is not right')) return say('Write what is happening.');
    let shift = ''; try { shift = cfg().shift ? cfg().shift() : ''; } catch (x) { shift = ''; }
    const text = kind + (where ? ' · ' + where : '') + (msg ? '\n' + msg : '') + (shift ? '\nOn shift: ' + shift : '');
    btn.disabled = true; btn.textContent = 'Sending…';
    let r = null;
    try { r = await cfg().send(text); } catch (x) { r = null; }
    btn.disabled = false; btn.textContent = 'Send now';
    if (r && r.ok && r.sent) { say('Sent. If it is urgent, also call the owner or the manager.', true); f.querySelector('#hp_msg').value = ''; }
    else if (r && r.ok && r.note === 'already_sent') say('This message was already sent a moment ago.', true);
    else if (r && r.note === 'telegram_off') say('The hotel’s Telegram bot is not set up, so nothing was sent. Call instead.');
    else say('It could not be sent (no internet?). Call instead.');
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-a="help-open"]'); if (b) { e.preventDefault(); e.stopImmediatePropagation(); const m = b.closest('details'); if (m) m.open = false; open(); } }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && dlg && !dlg.hidden) close(); });
  const css = document.createElement('style');
  css.textContent = '#helpSheet{position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;overscroll-behavior:contain}#helpSheet[hidden]{display:none}' +
    '.hp-in{background:var(--surface,#fff);color:var(--ink,#16211C);width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px 16px calc(20px + env(safe-area-inset-bottom))}' +
    '.hp-head{display:flex;justify-content:space-between;align-items:center;gap:8px}.hp-head h2{margin:0;font-size:22px}.hp-x{min-height:44px;padding:0 14px;border-radius:10px;border:1.5px solid currentColor;background:none;color:inherit;font:inherit;font-weight:600}' +
    '.hp-in h3{margin:18px 0 8px;font-size:17px}.hp-sub{color:var(--ink2,#55625B);font-size:14px;margin:6px 0}' +
    '.hp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:10px}.hp-call{display:flex;flex-direction:column;padding:12px;border-radius:12px;background:#FDE7EA;color:#5A0D1C;text-decoration:none;min-height:64px}.hp-call b{font:700 28px/1 "Barlow Semi Condensed",Barlow,sans-serif}.hp-call span{font-weight:600}.hp-call small{font-size:12px;opacity:.85}.hp-red{background:#B3261E;color:#fff}' +
    '.hp-list{display:grid;gap:6px}.hp-row{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:12px;border:1px solid var(--line,#DCE3DE);border-radius:10px;text-decoration:none;color:inherit;min-height:48px}.hp-row b{color:inherit;text-decoration:underline}' +
    '.hp-f{display:block;margin-bottom:10px;font-weight:600}.hp-f select,.hp-f input,.hp-f textarea{display:block;width:100%;margin-top:4px;min-height:44px;border:1px solid var(--line,#DCE3DE);border-radius:8px;padding:8px;font:inherit;font-weight:400;background:var(--paper,#F3F5F2);color:inherit}' +
    '.hp-send{width:100%;min-height:48px;border:0;border-radius:10px;background:#B3261E;color:#fff;font:inherit;font-weight:700;font-size:17px}.hp-send:disabled{opacity:.6}' +
    '.hp-err{background:#FDE7EA;color:#5A0D1C;border-radius:8px;padding:8px 10px;margin:0 0 10px}.hp-err.hp-ok{background:#E3F4EA;color:#0E3D26}' +
    '.hp-in a:focus-visible,.hp-in button:focus-visible{outline:3px solid #E3B552;outline-offset:2px}body.hp-open{overflow:hidden}';
  document.head.appendChild(css);
  window.HOTEL_HELP = { open: open, close: close, NATIONAL: NATIONAL };
})();
