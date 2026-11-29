/* Live practice situations.
   While someone practises, real-world situations arrive one after another, in real time.
   Each has a time limit; the app watches the made-up data and ticks it off as soon as the job is done.
   At the end the trainee sees a score. Nothing here is saved. */
(function () {
  'use strict';
  var D = { list: [], i: -1, cur: null, t0: 0, done: 0, missed: 0, skipped: 0, timer: null, gapUntil: 0, hint: false, results: [], last: '', min: false };
  var css = document.createElement('style');
  css.textContent = '#drill{position:fixed;left:8px;right:8px;bottom:calc(68px + env(safe-area-inset-bottom,0px));z-index:40;max-width:620px;margin:0 auto;background:#2A1A00;color:#FFF7E6;border:2px solid #E3B552;border-radius:14px;padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.35);font-size:15px}' +
    '#drill.dnew{animation:drnew .45s cubic-bezier(.2,.8,.2,1)}@keyframes drnew{0%{transform:translateY(30px) scale(.96);opacity:.3}60%{transform:translateY(-4px)}100%{transform:none;opacity:1}}#drill{transition:height .2s ease}#drill .dh{display:flex;justify-content:space-between;align-items:center;gap:8px}#drill .dh b{color:#E3B552;font-size:14px;letter-spacing:.03em}' +
    '#drill h4{margin:6px 0 4px;font-size:18px}#drill p{margin:4px 0}#drill .dt{font-weight:600;color:#FFD98A}#drill .dhint{background:rgba(255,255,255,.1);border-radius:8px;padding:8px 10px;margin-top:8px}' +
    '#drill .dr{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}#drill button{min-height:40px;border-radius:8px;border:1.5px solid #E3B552;background:transparent;color:#FFF7E6;padding:6px 12px;font:inherit;font-weight:600;cursor:pointer}' +
    '#drill button.pri{background:#E3B552;color:#2A1A00}#drill .dmin{border:0;min-height:32px;padding:2px 8px;text-decoration:underline}#drill ul{margin:6px 0 0;padding-left:18px}#drill .ok{color:#9BE3B8}#drill .no{color:#FFB3A8}' +
    'body.drilling main,body.drilling #main{padding-bottom:var(--drillpad)!important}body.drilling #sheet{padding-bottom:var(--drillpad)!important}body.drilling .sheet-in{padding-bottom:var(--drillpad)}';
  document.head.appendChild(css);
  function box() { var e = document.getElementById('drill'); if (!e) { e = document.createElement('div'); e.id = 'drill'; e.setAttribute('role', 'status'); e.setAttribute('aria-live', 'polite'); document.body.appendChild(e); } return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mmss(s) { s = Math.max(0, s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function start(list) {
    stop(); D.list = list.slice(); D.i = -1; D.done = D.missed = D.skipped = 0; D.results = []; D.last = ''; D.min = false;
    D.gapUntil = Date.now() + 12000; D.gapStart = Date.now(); D.pin = false; D.timer = setInterval(tick, 1000); paint();
  }
  function stop() { clearInterval(D.timer); D.timer = null; D.cur = null; var e = document.getElementById('drill'); if (e) e.remove(); document.body.classList.remove('drilling'); }
  function next() {
    D.i++;
    if (D.i >= D.list.length) { D.cur = null; paint(); return; }
    D.cur = D.list[D.i]; D.t0 = Date.now(); D.hint = false; D.min = false;
    try { if (D.cur.setup) D.cur.setup(); } catch (e) { /* the check still works */ }
    if (navigator.vibrate) navigator.vibrate([150, 80, 150]);
    paint(); var e = document.getElementById('drill'); if (e && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { e.classList.remove('dnew'); void e.offsetWidth; e.classList.add('dnew'); }
  }
  function tick() {
    if (!window.PRACTICE) { stop(); return; }
    if (!D.cur) { if (D.i < D.list.length - 1 && Date.now() >= D.gapUntil) next(); else paint(); return; }
    var ok = false; try { ok = !!D.cur.check(); } catch (e) { ok = false; }
    var left = (D.cur.limit || 240) - Math.floor((Date.now() - D.t0) / 1000);
    if (ok) finish('done'); else if (left <= 0) finish('missed'); else paint(left);
  }
  function finish(how) {
    D[how === 'done' ? 'done' : how === 'missed' ? 'missed' : 'skipped']++;
    D.results.push([D.cur.title, how]); D.last = how; D.lastHint = D.cur.hint; D.cur = null;
    D.gapUntil = Date.now() + (how === 'done' ? 20000 : 12000); D.gapStart = Date.now(); D.pin = false; paint();
  }
  function paint(left) {
    var e = box(), n = D.list.length, h = '';
    if (D.cur) {
      if (left === undefined) left = (D.cur.limit || 240) - Math.floor((Date.now() - D.t0) / 1000);
      h = '<div class="dh"><b>Situation ' + (D.i + 1) + ' of ' + n + '</b><button class="dmin" data-dr="min">' + (D.min ? 'Show' : 'Hide') + '</button></div>';
      if (!D.min) h += '<h4>' + esc(D.cur.title) + '</h4><p>' + esc(D.cur.text()) + '</p><p class="dt">Time left: ' + mmss(left) + '</p>' +
        (D.hint ? '<div class="dhint">' + esc(D.cur.hint) + '</div>' : '') +
        '<div class="dr"><button data-dr="hint">' + (D.hint ? 'Hide the help' : 'Show me how') + '</button><button data-dr="skip">Skip</button></div>';
      else h += '<p class="dt">' + esc(D.cur.title) + ', ' + mmss(left) + ' left</p>';
    } else if (D.i >= n - 1 && D.results.length === n && n) {
      h = '<div class="dh"><b>Practice score</b><button class="dmin" data-dr="min">' + (D.min ? 'Show' : 'Hide') + '</button></div>';
      if (!D.min) h += '<h4>' + D.done + ' of ' + n + ' done in time</h4><ul>' + D.results.map(function (r) {
        return '<li class="' + (r[1] === 'done' ? 'ok' : 'no') + '">' + esc(r[0]) + ': ' + (r[1] === 'done' ? 'done' : r[1] === 'missed' ? 'time ran out' : 'skipped') + '</li>'; }).join('') + '</ul>' +
        '<div class="dr"><button class="pri" data-dr="again">Start the situations again</button></div>';
    } else {
      var wait = Math.max(0, Math.ceil((D.gapUntil - Date.now()) / 1000));
      /* Between situations the panel shrinks to one line after a few seconds, so the screen stays free */
      var small = D.min || (!D.pin && Date.now() - (D.gapStart || 0) > 6000);
      h = '<div class="dh"><b>Live practice</b><button class="dmin" data-dr="' + (small ? 'show' : 'min') + '">' + (small ? 'Show' : 'Hide') + '</button></div>';
      if (small) h += '<p class="dt">Next situation in ' + wait + ' seconds</p>';
      else h += (D.last === 'done' ? '<p class="ok"><b>Well done!</b> That was right.</p>' : D.last === 'missed' ? '<p class="no"><b>Time ran out.</b> ' + esc(D.lastHint || '') + '</p>' : D.last === 'skipped' ? '<p>Skipped.</p>' : '<p>Situations from real hotel life will come one by one. Do each one in the app before the time runs out.</p>') +
        '<p class="dt">Next situation in ' + wait + ' seconds</p>';
    }
    if (e.innerHTML !== h) e.innerHTML = h;
    /* Leave room under the screen and under open forms, so nothing stays hidden behind this panel */
    document.documentElement.style.setProperty('--drillpad', (e.offsetHeight + 90) + 'px');
    document.body.classList.add('drilling');
  }
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('[data-dr]'); if (!a) return;
    var k = a.dataset.dr;
    if (k === 'hint') { D.hint = !D.hint; paint(); }
    else if (k === 'skip' && D.cur) finish('skipped');
    else if (k === 'again') start(D.list);
    else if (k === 'min') { D.min = !D.min; D.pin = false; paint(); }
    else if (k === 'show') { D.min = false; D.pin = true; paint(); }
  });
  window.DRILLS = { start: start, stop: stop, state: D };
})();
