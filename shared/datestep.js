/* Puts ‹ and › beside every date box, to move the date one day back or forward without opening the calendar.
   Works on boxes added later too. A box with data-nostep is left alone. Keeps to the box's min and max. */
(function () {
  'use strict';
  if (window.__dateStep) return; window.__dateStep = true;
  const css = '.dstep{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;gap:6px;align-items:center;width:100%}' +
    '.dstep>button{min-height:48px;min-width:48px;border:1px solid var(--line,#ccd);border-radius:12px;background:var(--card,#fff);color:var(--accent,var(--ac,#0E5EA8));font:700 26px/1 system-ui,sans-serif;cursor:pointer;touch-action:manipulation;padding:0}' +
    '.dstep>button:disabled{opacity:.35;cursor:default}.dstep>button:focus-visible{outline:3px solid var(--accent,#0E5EA8);outline-offset:2px}.dstep>input{min-width:0;width:100%}';
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const pad = n => String(n).padStart(2, '0');
  const shift = (v, n) => { const p = String(v).split('-').map(Number); if (p.length !== 3 || !p[0]) return ''; const d = new Date(p[0], p[1] - 1, p[2] + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const todayIso = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const lang = () => document.documentElement.lang === 'am';
  function sync(inp) {
    const w = inp.parentNode; if (!w || !w.classList || !w.classList.contains('dstep')) return;
    const [b1, b2] = w.querySelectorAll(':scope>button'), v = inp.value;
    b1.disabled = inp.disabled || (!!inp.min && !!v && v <= inp.min); b2.disabled = inp.disabled || (!!inp.max && !!v && v >= inp.max);
  }
  function wrap(inp) {
    if (inp.dataset.step || inp.hasAttribute('data-nostep') || !inp.parentNode) return;
    inp.dataset.step = '1';
    const w = document.createElement('span'); w.className = 'dstep';
    const mk = (n, t) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.dstep = n; b.setAttribute('aria-label', lang() ? (n < 0 ? 'አንድ ቀን ቀደም' : 'አንድ ቀን ዘግይቶ') : (n < 0 ? 'One day earlier' : 'One day later')); b.setAttribute('data-notr', ''); return b; };
    inp.parentNode.insertBefore(w, inp); w.appendChild(mk(-1, '‹')); w.appendChild(inp); w.appendChild(mk(1, '›'));
    sync(inp);
  }
  const scan = root => { if (root.nodeType !== 1) return; if (root.matches && root.matches('input[type=date]')) wrap(root); root.querySelectorAll && root.querySelectorAll('input[type=date]').forEach(wrap); };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.dstep>button'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const inp = b.parentNode.querySelector('input[type=date]'); if (!inp || inp.disabled || inp.readOnly) return;
    let v = shift(inp.value || todayIso(), +b.dataset.dstep);
    if (inp.min && v < inp.min) v = inp.min; if (inp.max && v > inp.max) v = inp.max;
    if (v === inp.value) return;
    inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); sync(inp);
  }, true);
  document.addEventListener('input', e => { if (e.target && e.target.type === 'date') sync(e.target); }, true);
  const start = () => { scan(document.body); new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(scan))).observe(document.body, { childList: true, subtree: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
