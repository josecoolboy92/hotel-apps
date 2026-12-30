/* Screenshots and screen recording are blocked for everybody except the owner's own sign-in.
   The installed Android and Windows apps start blocked (see packaging/) and only this file asks them to allow it, while the owner is signed in.
   A web browser gives a page no way to block screenshots, so there the page is only covered while it is in the background. */
(function () {
  'use strict';
  var last = null, cover = null;
  function owner() { try { return !!(typeof S !== 'undefined' && S && S.user && S.user.id === 'ow'); } catch (e) { return false; } }
  function tell(allow) {
    var C = window.Capacitor, P = C && C.Plugins && C.Plugins.ScreenGuard;
    if (P && P.set) return Promise.resolve(P.set({ allow: allow }));
    if (window.HotelGuard && window.HotelGuard.set) return Promise.resolve(window.HotelGuard.set(allow));
    return Promise.resolve();
  }
  function check() { var a = owner(); if (a === last) return; last = a; tell(a).catch(function () { last = null; }); if (a) hide(false); }
  function hide(on) {
    if (on && !cover) { cover = document.createElement('div'); cover.id = 'guard'; cover.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--desk,#0E4F43)'; document.body.appendChild(cover); }
    else if (!on && cover) { cover.remove(); cover = null; }
  }
  document.addEventListener('visibilitychange', function () { hide(document.hidden && !owner()); });
  if (window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) { window.addEventListener('blur', function () { if (!owner()) hide(true); }); window.addEventListener('focus', function () { hide(false); }); }
  document.addEventListener('click', function () { setTimeout(check, 0); }, true);
  check(); setInterval(check, 400);
})();
