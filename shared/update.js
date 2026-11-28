/* Installed apps (Android and Windows) carry their own copy of these pages, so they work without internet.
   When online, this checks the website for a newer version and offers the download. In a web browser it does nothing. */
(function () {
  'use strict';
  var PUBLIC = 'https://josecoolboy92.github.io/hotel-apps';
  window.HOTEL_PUBLIC_BASE = /github\.io$/.test(location.hostname) ? location.origin + location.pathname.replace(/\/(reception|costs|outreach|wall|review)\/.*$/, '') : PUBLIC;
  window.HOTEL_INSTALLED = !/github\.io$/.test(location.hostname) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'app:';
  /* The Lessons page: inside the website it opens next to the app; in an installed app it opens the website in the browser */
  window.lessonsLink = function (role) { return (window.HOTEL_INSTALLED ? PUBLIC + '/learn/' : '../learn/') + '#' + role; };
  if (!window.HOTEL_INSTALLED) return;
  /* In the installed app, links to the website and other sites open in the phone's browser */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/^https?:/i.test(href) && href.indexOf(location.origin) !== 0) {
      e.preventDefault();
      var C = window.Capacitor, P = C && C.Plugins;
      if (P && P.Browser && P.Browser.open) P.Browser.open({ url: href }); else window.open(href, '_system') || (location.href = href);
    }
  }, true);
  function here(cb) {
    var x = new XMLHttpRequest(); x.open('GET', '../version.json', true);
    x.onload = function () { try { cb(JSON.parse(x.responseText).version); } catch (e) { cb(''); } }; x.onerror = function () { cb(''); }; x.send();
  }
  function newer(a, b) { a = String(a).split('.').map(Number); b = String(b).split('.').map(Number); for (var i = 0; i < 3; i++) { if ((a[i] || 0) > (b[i] || 0)) return true; if ((a[i] || 0) < (b[i] || 0)) return false; } return false; }
  function check() {
    if (!navigator.onLine) return;
    here(function (mine) {
      fetch(PUBLIC + '/version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (v) {
        if (!mine || !newer(v.version, mine) || document.getElementById('updbar')) return;
        var b = document.createElement('div'); b.id = 'updbar'; b.setAttribute('role', 'status');
        b.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(8px + env(safe-area-inset-top,0px));z-index:80;background:#0E4F43;color:#fff;border-radius:12px;padding:10px 14px;display:flex;gap:10px;align-items:center;justify-content:space-between;font:500 15px/1.35 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.25)';
        b.innerHTML = '<span>A newer version (' + v.version + ') is ready.</span><span style="display:flex;gap:8px"><a href="https://github.com/josecoolboy92/hotel-apps/releases/latest" target="_blank" rel="noopener" style="color:#fff;font-weight:700;padding:8px 10px;border:1.5px solid #fff;border-radius:8px;text-decoration:none">Download</a><button type="button" style="background:none;border:0;color:#fff;font:inherit;padding:8px;min-height:40px">Later</button></span>';
        b.querySelector('button').onclick = function () { b.remove(); };
        document.body.appendChild(b);
      }).catch(function () { /* no internet: try again later */ });
    });
  }
  setTimeout(check, 4000); setInterval(check, 6 * 3600000); window.addEventListener('online', check);
})();
