/* Small helpers shared by Reception and the management app:
   payment dates shown big with the days left, and a search where names that are written or sound alike come after the exact ones. */
(function () {
  'use strict';
  const nmNorm = x => String(x == null ? '' : x).trim().toLowerCase().replace(/\s+/g, ' ');
  const ETS = { 0x1200: 'h', 0x1208: 'l', 0x1210: 'h', 0x1218: 'm', 0x1220: 's', 0x1228: 'r', 0x1230: 's', 0x1238: 'sh', 0x1240: 'k', 0x1260: 'b', 0x1268: 'v', 0x1270: 't', 0x1278: 'ch', 0x1280: 'h', 0x1290: 'n', 0x1298: 'n', 0x12A0: '', 0x12A8: 'k', 0x12B8: 'h', 0x12C8: 'w', 0x12D0: '', 0x12D8: 'z', 0x12E0: 'zh', 0x12E8: 'y', 0x12F0: 'd', 0x1300: 'j', 0x1308: 'g', 0x1320: 't', 0x1328: 'ch', 0x1330: 'p', 0x1338: 'ts', 0x1340: 'ts', 0x1348: 'f', 0x1350: 'p' };
  const FOLD = new Map();
  const fold = w => { let f = FOLD.get(w); if (f != null) return f;
    f = w.replace(/[\u1200-\u1357]/g, c => { const n = c.charCodeAt(0), k = ETS[n & ~7]; if (k == null) return ''; return k + (k ? ['e', 'u', 'i', 'a', 'e', '', 'o', 'ua'] : ['a', 'u', 'i', 'a', 'e', 'i', 'o', 'a'])[n & 7]; })
      .normalize('NFD').replace(/[^a-z]/g, '').replace(/ph/g, 'f').replace(/tz/g, 'ts').replace(/ck|q/g, 'k').replace(/c(?!h)/g, 'k').replace(/x/g, 'ks').replace(/ee|y/g, 'i').replace(/oo/g, 'u').replace(/([ui])w/g, '$1').replace(/(.)\1+/g, '$1');
    if (FOLD.size > 20000) FOLD.clear(); FOLD.set(w, f); return f; };
  const VOW = /[aeiou]/;
  function farOff(a, b) { // how different two words sound: a vowel counts half
    const v = c => VOW.test(c) ? 0.5 : 1; let P = [0]; for (let j = 1; j <= b.length; j++) P[j] = P[j - 1] + v(b[j - 1]);
    for (let i = 1; i <= a.length; i++) { const N = [P[0] + v(a[i - 1])]; for (let j = 1; j <= b.length; j++) N[j] = Math.min(P[j] + v(a[i - 1]), N[j - 1] + v(b[j - 1]), P[j - 1] + (a[i - 1] === b[j - 1] ? 0 : Math.max(v(a[i - 1]), v(b[j - 1])))); P = N; }
    return P[b.length];
  }
  const sameStart = (a, b) => a[0] === b[0] || (VOW.test(a[0]) && VOW.test(b[0]));
  /* 9 = not alike; smaller is closer. Every word that was typed must be like some word of the name. */
  function nameFar(q, name) {
    const W = nmNorm(name).split(' ').map(fold).filter(Boolean), Q = q.split(' ').map(fold).filter(Boolean); if (!W.length || !Q.length || Q.join('').length < 3) return 9; let all = 0;
    for (const a of Q) { let best = 9; W.forEach(w => { if (!sameStart(a, w)) return; const n = Math.max(a.length, w.length), lim = n <= 3 ? 0.5 : n <= 5 ? 1 : n <= 7 ? 1.5 : 2; let d = farOff(a, w); if (d > lim) d = 9; if (a.length >= 4 && w.length > a.length) { const e = farOff(a, w.slice(0, a.length)); if (e <= 0.5) d = Math.min(d, e + 0.5); } best = Math.min(best, d); }); if (best === 9) return 9; all += best; }
    return all;
  }
  const rank = (q, n) => n === q ? 0 : n.split(' ').indexOf(q) >= 0 ? 1 : n.indexOf(q) === 0 ? 2 : 3;
  const priceOf = q => { const m = /^\s*(\d[\d,]*(?:\.\d+)?)\s*(?:birr|br|etb|ብር)?\s*$/i.exec(String(q || '')); return m ? Number(m[1].replace(/,/g, '')) : NaN; };
  /* L: rows. o.mode 'name' or 'price'; o.text(x) what a normal search looks in; o.name(x); o.prices(x) → { hit, near } */
  function find(q0, L, o) {
    const q = nmNorm(q0); if (!q) return { hit: L.slice(), near: [] };
    if (o.mode === 'price') { const p = priceOf(q0); return { hit: p > 0 ? L.filter(x => o.prices(x).some(v => Math.abs(v - p) < 0.005)) : [], near: [] }; }
    const hit = [], near = []; L.forEach((x, i) => { const n = nmNorm(o.name(x)); if (n.indexOf(q) >= 0 || nmNorm(o.text(x)).indexOf(q) >= 0) hit.push([rank(q, n), i, x]); else if (!/\d/.test(q)) { const d = nameFar(q, n); if (d < 9) near.push([d, i, x]); } });
    const s = (a, b) => a[0] - b[0] || a[1] - b[1]; return { hit: hit.sort(s).map(y => y[2]), near: near.sort(s).map(y => y[2]) };
  }
  /* ---------- Payment dates ---------- */
  const EM = ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miyazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'], GM = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3])) : null; };
  const iso = d => new Date(d).toISOString().slice(0, 10);
  /* days until a date (hotel time); less than 0 = late, null = no date */
  const left = (v, t) => { const d = day(v); return d ? Math.round((d - day(iso(t))) / 864e5) : null; };
  const level = n => n == null ? 'none' : n < 0 ? 'late' : n === 0 ? 'now' : n <= 3 ? 'soon' : 'later';
  const words = n => n == null ? 'No date set' : n < 0 ? (n === -1 ? '1 day late' : -n + ' days late') : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'In ' + n + ' days';
  function badge(v, t) {
    const d = day(v), n = left(v, t), e = d && window.toEth(d);
    return '<span class="duedate ' + level(n) + '">' + (d ? '<b>' + e.d + '</b><span>' + EM[e.m - 1] + '</span><small>' + d.getUTCDate() + ' ' + GM[d.getUTCMonth()] + '</small>' : '<b>?</b><span>No date</span>') + '</span>';
  }
  const pill = (v, t) => { const n = left(v, t); return '<span class="duepill ' + level(n) + '">' + words(n) + '</span>'; };
  const byDate = (a, b) => (a || '9999').localeCompare(b || '9999');
  const css = document.createElement('style');
  css.textContent = '.duedate{flex:none;width:76px;border-radius:10px;border:1.5px solid var(--line);background:var(--paper);color:var(--ink);text-align:center;padding:6px 4px;display:flex;flex-direction:column;line-height:1.15}.duedate b{font:700 24px/1 "Barlow Semi Condensed","Barlow","Noto Sans Ethiopic",sans-serif}.duedate span{font-size:13px;font-weight:600}.duedate small{font-size:12.5px;color:inherit;opacity:.85}' +
    '.duedate.late{background:var(--bad-bg);color:var(--bad);border-color:currentColor}.duedate.now,.duedate.soon{background:var(--warn-bg);color:var(--warn);border-color:currentColor}.duepill{display:inline-block;border-radius:999px;padding:2px 9px;font-size:13.5px;font-weight:600;background:var(--paper);color:var(--ink2);border:1px solid var(--line)}.duepill.late{background:var(--bad-bg);color:var(--bad);border-color:transparent}.duepill.now,.duepill.soon{background:var(--warn-bg);color:var(--warn);border-color:transparent}' +
    '.duerow{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px solid var(--line)}.duerow:last-child{border-bottom:0}.duerow .dx{flex:1;min-width:0}.duerow .dx>b{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}.duerow small{display:block;color:var(--ink2);font-size:14px;margin:3px 0}.duerow .row{margin-top:8px;flex-wrap:wrap;gap:8px}.duerow .btn{min-height:44px;padding:8px 14px;font-size:15px;flex:0 1 auto;text-decoration:none}' +
    '.lbls{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}.lbls label{position:relative}.lbls input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}.lbls span{display:flex;align-items:center;min-height:44px;padding:6px 13px;border:1.5px solid var(--line);border-radius:999px;background:var(--surface);font-size:15px;font-weight:500}.lbls input:checked+span{background:var(--action);border-color:var(--action);color:var(--on-action)}.lbls input:focus-visible+span{outline:3px solid var(--focus);outline-offset:2px}';
  document.head.appendChild(css);
  /* ---------- Receipt labels: the usual ones, and any that people at the hotel have added ---------- */
  const LABELS = ['Room payment', 'CBE transfer', 'Telebirr', 'Food and drinks', 'Cleaning supplies', 'Repairs', 'Electricity and water', 'Fuel', 'Tax', 'Salary'];
  let mine = []; try { mine = JSON.parse(localStorage.getItem('hotel-labels') || '[]'); } catch (e) { /* only the usual ones */ }
  const addLabels = L => { mine = mine.concat(L || []).filter((x, i, A) => x && LABELS.indexOf(x) < 0 && A.indexOf(x) === i).slice(0, 30); try { localStorage.setItem('hotel-labels', JSON.stringify(mine)); } catch (e) { /* asked again next time */ } };
  const labels = () => LABELS.concat(mine);
  const escq = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const labelPick = (id, sel) => '<fieldset><legend>Label</legend><div class="lbls">' + labels().concat(sel && labels().indexOf(sel) < 0 ? [sel] : []).map(l => '<label><input type="radio" name="' + id + '" value="' + escq(l) + '"' + (l === sel ? ' checked' : '') + '><span>' + escq(l) + '</span></label>').join('') + '</div><label class="f">Or write a new label<input id="' + id + '_new" maxlength="40" autocomplete="off"></label></fieldset>';
  const labelRead = id => { const n = document.getElementById(id + '_new'), c = document.querySelector('input[name="' + id + '"]:checked'), v = n && n.value.trim() ? n.value.trim() : c ? c.value : ''; if (v) addLabels([v]); return v; };
  window.HEasy = { find: find, nameFar: nameFar, badge: badge, pill: pill, left: left, level: level, words: words, iso: iso, day: day, byDate: byDate, labels: labels, addLabels: addLabels, labelPick: labelPick, labelRead: labelRead };
})();
