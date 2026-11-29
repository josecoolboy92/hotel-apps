/* Motion and touch for all the hotel apps: tap feedback, screens that slide in, numbers that count up,
   swipe down to close a panel, pull down to refresh and a short buzz when something is saved.
   It only changes how things look and feel; it never changes data. Phones set to "reduce motion" get no movement. */
(function () {
  'use strict';
  var RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var moving = function () { return !RM.matches; };
  var css = [
    '@media (prefers-reduced-motion: no-preference){',
    '.btn,.plate,.chip,.tabs button,.seg button,.seg label,.pick,.tile,.jumps button,.rv,.card.tap{transition:transform .12s ease,box-shadow .12s ease,background-color .2s ease,filter .12s ease}',
    '.btn:active,.plate:active,.chip:active,.tabs button:active,.seg button:active,.pick:active,.tile:active,.jumps button:active,.card.tap:active{transform:scale(.965)}',
    '.plate:active{filter:brightness(1.08)}',
    '.m-enter{animation:m-in .32s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--mi,0) * 35ms)}',
    '@keyframes m-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}',
    '.m-up{animation:m-up .3s cubic-bezier(.2,.8,.2,1) both}',
    '@keyframes m-up{from{opacity:.4;transform:translateY(40px)}to{opacity:1;transform:none}}',
    '#toast>div{animation:m-toast .28s cubic-bezier(.2,.8,.2,1) both}',
    '@keyframes m-toast{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:none}}',
    '.m-pop .ti,.m-pop svg{animation:m-pop .35s cubic-bezier(.3,1.6,.5,1) both}',
    '@keyframes m-pop{0%{transform:scale(.7)}100%{transform:scale(1)}}',
    '.m-flash{animation:m-flash .9s ease both}',
    '@keyframes m-flash{0%{box-shadow:0 0 0 0 rgba(227,181,82,.9)}100%{box-shadow:0 0 0 12px rgba(227,181,82,0)}}',
    '}',
    '.m-rip{position:absolute;border-radius:50%;pointer-events:none;background:currentColor;opacity:.18;transform:scale(0);animation:m-rip .5s ease-out forwards}',
    '@keyframes m-rip{to{transform:scale(1);opacity:0}}',
    '#m-ptr{position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top,0px));z-index:70;width:40px;height:40px;margin-left:-20px;border-radius:50%;background:var(--surface,#fff);color:var(--ink,#222);',
    'box-shadow:0 3px 12px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;transform:translateY(-60px);opacity:0;pointer-events:none}',
    '#m-ptr svg{width:22px;height:22px}',
    '#m-ptr.go svg{animation:m-spin .8s linear infinite}',
    '@keyframes m-spin{to{transform:rotate(360deg)}}',
    'body{overscroll-behavior-y:contain}',
    '#m-mini{position:fixed;left:0;right:0;top:var(--ringh,0px);z-index:45;padding:calc(6px + env(safe-area-inset-top,0px)) 12px 6px;background:var(--desk,#0E4F43);color:var(--on-desk,#fff);',
    'box-shadow:0 2px 10px rgba(0,0,0,.25);transform:translateY(-110%);transition:transform .22s ease;pointer-events:none}',
    '#m-mini.on{transform:none;pointer-events:auto}',
    '#m-mini .mi-in{max-width:560px;margin:0 auto;display:flex;align-items:center;gap:10px}',
    '#m-mini .mt{font:700 22px/1 "Barlow Semi Condensed","Barlow",system-ui,sans-serif}',
    '#m-mini .mw{flex:1;min-width:0;font-size:13px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#m-mini button{min-height:40px;padding:6px 14px;border-radius:8px;border:1.5px solid currentColor;background:transparent;color:inherit;font:inherit;font-weight:600}',
    'body.practice #m-mini{background:#5C4A12}',
    'body.sheet-open #m-mini,#m-mini.off{display:none}',
    '@media (prefers-reduced-motion: reduce){#m-mini{transition:none}}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'motion-css'; st.textContent = css; document.head.appendChild(st);

  /* A short buzz. Off when the phone asks for less motion? No: buzzing is not motion, but keep it gentle. */
  window.haptic = function (ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) { /* not on this phone */ } };

  /* Ripple where the finger touched */
  document.addEventListener('pointerdown', function (e) {
    if (!moving()) return;
    var b = e.target.closest && e.target.closest('.btn,.chip,.tabs button,.pick,.tile');
    if (!b || b.disabled) return;
    var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s = document.createElement('span');
    s.className = 'm-rip'; s.style.width = s.style.height = d + 'px';
    s.style.left = (e.clientX - r.left - d / 2) + 'px'; s.style.top = (e.clientY - r.top - d / 2) + 'px';
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    if (getComputedStyle(b).overflow !== 'hidden') b.style.overflow = 'hidden';
    b.appendChild(s); setTimeout(function () { s.remove(); }, 520);
  }, { passive: true });

  /* Which screen is showing. Apps can say it exactly with window.motionKey(). */
  function key() {
    try { if (typeof window.motionKey === 'function') return String(window.motionKey()); } catch (e) { /* fall back */ }
    var t = document.querySelector('#tabs [aria-current]'), h = document.querySelector('#main h1, #main h2');
    return (t ? t.getAttribute('data-v') || t.textContent : '') + '|' + (h ? h.textContent : '');
  }
  var lastKey = null, lastTab = null, nums = {};
  function enter(main) {
    var k = key();
    if (k === lastKey) return;
    lastKey = k;
    if (!moving()) return;
    var kids = main.children, n = 0;
    for (var i = 0; i < kids.length && n < 14; i++) {
      var c = kids[i];
      if (c.offsetParent === null) continue;
      c.classList.remove('m-enter'); void c.offsetWidth;
      c.style.setProperty('--mi', n++); c.classList.add('m-enter');
    }
  }
  /* Numbers count up when they first show or change */
  function counts(root) {
    var sel = window.MOTION_COUNT || '.chip b,.stat b,.count';
    var els = root.querySelectorAll(sel);
    els.forEach(function (el, i) {
      var txt = el.textContent.trim(), m = txt.match(/^(-?[\d,]+)(.*)$/);
      if (!m) return;
      var to = parseInt(m[1].replace(/,/g, ''), 10), rest = m[2], id = sel + i + '|' + (el.parentElement ? el.parentElement.className : '');
      var from = nums[id];
      nums[id] = to;
      if (!moving() || from === to || isNaN(to) || Math.abs(to) > 1e7) return;
      if (from === undefined) from = 0;
      var t0 = performance.now(), dur = 650, comma = m[1].indexOf(',') >= 0;
      (function step(t) {
        var p = Math.min(1, (t - t0) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
        el.textContent = (comma ? v.toLocaleString('en-US') : String(v)) + rest;
        if (p < 1 && el.isConnected) requestAnimationFrame(step);
      })(t0);
    });
  }
  function tabPop() {
    var t = document.querySelector('#tabs [aria-current]');
    var v = t ? (t.getAttribute('data-v') || t.textContent) : null;
    if (v === lastTab) return;
    lastTab = v;
    if (t && moving()) t.classList.add('m-pop');
  }
  function watch() {
    var main = document.getElementById('main');
    if (main) new MutationObserver(function () { enter(main); counts(main); }).observe(main, { childList: true });
    var tabs = document.getElementById('tabs');
    if (tabs) new MutationObserver(tabPop).observe(tabs, { childList: true, subtree: true });
    var toast = document.getElementById('toast');
    if (toast) new MutationObserver(function () { if (toast.textContent.trim()) window.haptic(15); }).observe(toast, { childList: true });
    var sheet = document.getElementById('sheet');
    if (sheet) {
      var wasHidden = sheet.hidden;
      new MutationObserver(function () {
        if (wasHidden && !sheet.hidden && moving()) { var c = sheet.firstElementChild; if (c) { c.classList.remove('m-up'); void c.offsetWidth; c.classList.add('m-up'); } }
        wasHidden = sheet.hidden;
      }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
      swipeClose(sheet);
    }
    if (main) { enter(main); counts(main); }
    pullRefresh();
    miniBar();
  }

  /* Swipe down on an open panel to close it, the same as tapping Close */
  function swipeClose(sheet) {
    var y0 = null, x0 = 0, dy = 0, inner = null;
    sheet.addEventListener('touchstart', function (e) {
      if (sheet.scrollTop > 2 || e.touches.length !== 1) { y0 = null; return; }
      if (e.target.closest('input,textarea,select,canvas,[contenteditable]')) { y0 = null; return; }
      y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = 0; inner = sheet.firstElementChild;
    }, { passive: true });
    sheet.addEventListener('touchmove', function (e) {
      if (y0 === null || !inner) return;
      dy = e.touches[0].clientY - y0;
      if (Math.abs(e.touches[0].clientX - x0) > Math.abs(dy) || dy < 0 || sheet.scrollTop > 2) { dy = 0; inner.style.transform = ''; return; }
      inner.style.transition = 'none'; inner.style.transform = 'translateY(' + Math.min(dy * 0.6, 160) + 'px)'; inner.style.opacity = String(1 - Math.min(dy / 600, 0.35));
    }, { passive: true });
    sheet.addEventListener('touchend', function () {
      if (y0 === null || !inner) return;
      var el = inner; y0 = null;
      el.style.transition = 'transform .2s ease, opacity .2s ease'; el.style.transform = ''; el.style.opacity = '';
      if (dy > 130) { var c = sheet.querySelector('[data-a="close"]'); if (c) { window.haptic(10); c.click(); } }
      setTimeout(function () { el.style.transition = ''; }, 220);
    });
  }

  /* Pull down at the top of a screen to fetch the newest data. Apps say how with window.pullRefresh(). */
  function pullRefresh() {
    if (typeof window.pullRefresh !== 'function') return;
    var ind = document.createElement('div'); ind.id = 'm-ptr'; ind.setAttribute('aria-hidden', 'true');
    ind.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg>';
    document.body.appendChild(ind);
    var y0 = null, dy = 0, busy = false;
    function blocked(e) {
      return busy || window.scrollY > 0 || document.body.classList.contains('sheet-open') || (document.getElementById('sheet') && !document.getElementById('sheet').hidden) ||
        e.target.closest('input,textarea,select,#ring,.tabs,[role=dialog]');
    }
    document.addEventListener('touchstart', function (e) { y0 = (e.touches.length === 1 && !blocked(e)) ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (y0 === null) return;
      dy = e.touches[0].clientY - y0;
      if (dy <= 0 || window.scrollY > 0) { ind.style.opacity = '0'; ind.style.transform = 'translateY(-60px)'; return; }
      var p = Math.min(dy / 90, 1);
      ind.style.transition = 'none'; ind.style.opacity = String(p); ind.style.transform = 'translateY(' + (Math.min(dy, 110) * 0.6 - 30) + 'px) rotate(' + (dy * 3) + 'deg)';
    }, { passive: true });
    document.addEventListener('touchend', function () {
      if (y0 === null) return;
      y0 = null; ind.style.transition = 'transform .25s ease, opacity .25s ease';
      if (dy < 90) { ind.style.opacity = '0'; ind.style.transform = 'translateY(-60px)'; return; }
      busy = true; ind.classList.add('go'); ind.style.transform = 'translateY(18px)'; window.haptic(12);
      Promise.resolve().then(function () { return window.pullRefresh(); }).catch(function () { /* the app shows its own message */ }).then(function () {
        setTimeout(function () { busy = false; ind.classList.remove('go'); ind.style.opacity = '0'; ind.style.transform = 'translateY(-60px)'; }, 350);
      });
    });
  }

  /* When the big clock header scrolls away, a slim bar keeps the time and the menu in reach */
  function miniBar() {
    var top = document.querySelector('.top');
    if (!top || !top.querySelector('.now-t') && !document.getElementById('hdr') || !('IntersectionObserver' in window)) return;
    var bar = document.createElement('div'); bar.id = 'm-mini'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<div class="mi-in"><span class="mt"></span><span class="mw"></span><button type="button" tabindex="-1">Menu</button></div>';
    document.body.appendChild(bar);
    function fill() {
      var t = top.querySelector('.now-t'), w = top.querySelector('.uname') || top.querySelector('.who'), n = top.querySelector('#net');
      bar.querySelector('.mt').textContent = t ? t.textContent : '';
      bar.querySelector('.mw').textContent = [w ? w.textContent.trim().split('\n')[0] : '', n ? n.textContent : ''].filter(Boolean).join(' · ');
    }
    var shown = false;
    new IntersectionObserver(function (en) {
      var sh = document.getElementById('sheet'), out = !en[0].isIntersecting && !top.hidden && top.offsetHeight > 0 && window.scrollY > 0 && !(sh && !sh.hidden);
      shown = out; bar.classList.toggle('on', out); if (out) fill();
    }, { threshold: 0 }).observe(top);
    setInterval(function () { if (shown) fill(); }, 5000);
    bar.querySelector('button').addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: moving() ? 'smooth' : 'auto' });
      setTimeout(function () { var m = top.querySelector('.hmenu'); if (m) { m.open = true; var sm = m.querySelector('summary'); if (sm) sm.focus(); } }, moving() ? 350 : 0);
    });
  }

  /* Draw attention to one element, for example a room that just changed */
  window.flash = function (el) { if (!el || !moving()) return; el.classList.remove('m-flash'); void el.offsetWidth; el.classList.add('m-flash'); };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
