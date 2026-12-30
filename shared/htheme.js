/* Colour themes, holiday looks and backgrounds for the hotel apps. Kept on this phone only (hotel-look).
   "Standard" is the look the app always had and follows the phone's light or dark setting.
   Colours that mean something (empty, occupied, late, paid) stay the same in every theme. */
(function () {
  'use strict';
  let OP = 0.16;
  /* name, group, light or dark, background drawing, its colours, then: page, card, words, small words, lines, top bar, small words on it, buttons, words on buttons */
  const T = {
    auto: { n: 'Standard', g: 'c' }, light: { n: 'Always light', g: 'c', m: 'light' }, dark: { n: 'Always dark', g: 'c', m: 'dark' },
    black: { n: 'Pure black', g: 'c', m: 'dark', v: ['#000000', '#0D0F12', '#EDF1F4', '#A3ADB8', '#2A2F36', '#0A1420', '#A9BDD4', '#1F6FB2', '#FFFFFF'] },
    ocean: { n: 'Ocean', g: 'c', m: 'dark', b: 'waves', p: ['#2DD4BF', '#38BDF8'], v: ['#06212B', '#0C2E3A', '#E6F4F6', '#A3C2CC', '#1E4654', '#083B4A', '#A9D8E2', '#0F766E', '#FFFFFF'] },
    forest: { n: 'Forest', g: 'c', m: 'dark', b: 'leaves', p: ['#6FBF73', '#A3C46C'], v: ['#0D1B13', '#15281C', '#E9F2EA', '#A9BFAE', '#28412F', '#12361F', '#B4D6BC', '#2C7A3F', '#FFFFFF'] },
    night: { n: 'Lavender night', g: 'c', m: 'dark', b: 'bubbles', p: ['#A78BFA', '#F0ABFC'], v: ['#15122B', '#201B3D', '#F0EDFA', '#B9B2D4', '#38305E', '#2A2156', '#CFC6EF', '#6D4BC9', '#FFFFFF'] },
    sunset: { n: 'Sunset', g: 'c', m: 'light', b: 'waves', p: ['#F97316', '#F59E0B'], v: ['#FFF3EA', '#FFFFFF', '#33190D', '#75543F', '#F0DACA', '#8F3208', '#FBD9C4', '#B0400A', '#FFFFFF'] },
    rose: { n: 'Rose', g: 'c', m: 'light', b: 'bubbles', p: ['#EC4899', '#FB7185'], v: ['#FFF1F5', '#FFFFFF', '#351322', '#75505F', '#F3D5E0', '#861646', '#F9CFDF', '#B01E5D', '#FFFFFF'] },
    coffee: { n: 'Buna', g: 'c', m: 'light', b: 'tibeb', p: ['#8B5E34', '#C08A4E'], v: ['#F6EFE6', '#FFFCF7', '#2B1C10', '#6A5540', '#E3D5C2', '#4F2C0E', '#E8D3BA', '#7A4416', '#FFFFFF'] },
    enkutatash: { n: 'Enkutatash', g: 'h', m: 'light', b: 'daisies', p: ['#F2B705', '#5E9732'], v: ['#FFFBE8', '#FFFFFF', '#2A2707', '#625C30', '#EBDFAE', '#3B5F16', '#DCEABF', '#4B7A1E', '#FFFFFF'] },
    meskel: { n: 'Meskel', g: 'h', m: 'dark', b: 'flames', p: ['#F59E0B', '#EF4444'], v: ['#1E1109', '#2C1A0E', '#F7EDE4', '#CDB6A1', '#4A2F1B', '#5A2A08', '#F2D3B0', '#B4530F', '#FFFFFF'] },
    genna: { n: 'Genna', g: 'h', m: 'dark', b: 'genna', p: ['#F7D774', '#E5484D'], v: ['#0C2119', '#133026', '#EAF3EE', '#ACC6BA', '#264B3C', '#7A1420', '#F6D0D2', '#B4232D', '#FFFFFF'] },
    timket: { n: 'Timket', g: 'h', m: 'light', b: 'umbrellas', p: ['#B8860B', '#2563EB'], v: ['#EEF6FF', '#FFFFFF', '#10233C', '#4B607A', '#CFE0F3', '#16397F', '#CFDEF8', '#1D4FB8', '#FFFFFF'] },
    adwa: { n: 'Adwa', g: 'h', m: 'dark', b: 'ribbons', p: ['#1FA54A', '#F6C915', '#DA2B2B'], v: ['#0E1A12', '#16261B', '#ECF3EE', '#ABBFB0', '#2B4332', '#0F4A24', '#CBE8D3', '#1C7A3B', '#FFFFFF'] },
    fasika: { n: 'Fasika', g: 'h', m: 'light', b: 'candles', p: ['#C99A2E', '#7C3AED'], v: ['#FBF7FF', '#FFFFFF', '#24163A', '#625478', '#E5DAF2', '#4A1F80', '#DDCDF3', '#6B2FB3', '#FFFFFF'] },
    eid: { n: 'Eid', g: 'h', m: 'dark', b: 'moons', p: ['#F5D77A', '#5EEAD4'], v: ['#071E22', '#0E2C31', '#E8F3F4', '#A5C2C6', '#1F474D', '#0B4650', '#BCE0E4', '#0E7490', '#FFFFFF'] }
  };
  const KEYS = ['--paper', '--surface', '--ink', '--ink2', '--line', '--desk', '--on-desk2', '--action', '--on-action'];
  const BGS = [['', 'From the theme'], ['none', 'Plain'], ['bubbles', 'Bubbles'], ['waves', 'Waves'], ['leaves', 'Leaves'], ['tibeb', 'Tibeb'], ['daisies', 'Flowers']];
  const svg = (w, h, s) => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><g opacity="' + OP + '">' + s + '</g></svg>') + '")';
  const at = (x, y, r, k, s) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + k + ')">' + s + '</g>';
  const star = c => '<path fill="' + c + '" d="M0-10 2.6-3.2 10-3 4.2 1.6 6.2 9 0 4.8-6.2 9-4.2 1.6-10-3-2.6-3.2z"/>';
  const daisy = (c, g) => [0, 45, 90, 135, 180, 225, 270, 315].map(a => '<ellipse rx="4.2" ry="9" cy="-11" fill="' + c + '" transform="rotate(' + a + ')"/>').join('') + '<circle r="5" fill="' + g + '"/>';
  const candle = (c, f) => '<rect x="-3" y="-2" width="6" height="22" rx="1.5" fill="' + c + '"/><path fill="' + f + '" d="M0-16c4 5 4 10 0 12-4-2-4-7 0-12z"/>';
  const DRAW = {
    bubbles: p => svg(260, 300, [[40, 50, 26], [150, 30, 12], [210, 110, 34], [90, 150, 16], [30, 230, 20], [160, 220, 28], [230, 260, 10], [110, 270, 9]].map((b, i) => '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '" fill="' + p[i % 2] + '" fill-opacity=".35" stroke="' + p[i % 2] + '" stroke-width="1.5"/><path d="M' + (b[0] - b[2] * .5) + ' ' + (b[1] - b[2] * .2) + 'a' + b[2] * .55 + ' ' + b[2] * .55 + ' 0 0 1 ' + b[2] * .4 + '-' + b[2] * .4 + '" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>').join('')),
    waves: p => svg(240, 120, [20, 60, 100].map((y, i) => '<path d="M0 ' + y + 'c40-22 80-22 120 0s80 22 120 0" fill="none" stroke="' + p[i % 2] + '" stroke-width="' + (5 - i) + '"/>').join('')),
    leaves: p => svg(220, 240, [[40, 50, 20], [160, 40, -40], [100, 130, 70], [30, 190, -20], [180, 190, 120]].map((a, i) => at(a[0], a[1], a[2], 1.5, '<path d="M0-18c12 8 12 26 0 36-12-10-12-28 0-36z" fill="' + p[i % 2] + '"/><path d="M0-12V22" stroke="#000" stroke-opacity=".35" stroke-width="1.2"/>')).join('')),
    tibeb: p => svg(80, 160, '<g fill="none" stroke-width="3"><path stroke="' + p[0] + '" d="M0 20 20 0 40 20 60 0 80 20M0 40 20 20 40 40 60 20 80 40"/><path stroke="' + p[1] + '" d="M40 52 58 70 40 88 22 70zM0 52 18 70 0 88M80 52 62 70 80 88"/></g><circle cx="40" cy="70" r="5" fill="' + p[0] + '"/>'),
    daisies: p => svg(230, 260, at(50, 50, 10, 1.4, daisy(p[0], '#B45309')) + at(170, 90, 30, 1, daisy(p[0], '#B45309')) + at(80, 180, 0, 1.1, daisy(p[0], '#B45309')) + at(195, 215, 20, 1.5, daisy(p[0], '#B45309')) + '<g stroke="' + p[1] + '" stroke-width="3" fill="none" stroke-linecap="round"><path d="M120 40c8 10 8 22 0 32M20 120c12 4 18 14 16 28M140 150c-10 8-12 20-6 32"/></g>'),
    flames: p => svg(220, 240, at(60, 90, 0, 2.2, '<path fill="' + p[1] + '" d="M0-24c14 14 18 26 8 38C4 20-4 20-8 14-18 2-10-8 0-24z"/><path fill="' + p[0] + '" d="M0-8c7 8 8 16 3 21-2 3-4 3-6 0C-8 8-5 0 0-8z"/>') + at(170, 60, 15, 1, daisy(p[0], '#7C2D12')) + at(165, 180, 0, 1.2, daisy(p[0], '#7C2D12')) + '<g stroke="' + p[0] + '" stroke-width="4" stroke-linecap="round"><path d="M30 130 90 130M40 138 80 122"/></g>'),
    genna: p => svg(240, 280, at(50, 50, 0, 1.7, star(p[0])) + at(190, 110, 20, 1, star(p[0])) + at(100, 230, 10, 1.2, star(p[0])) + '<path d="M150 0v34" stroke="' + p[0] + '" stroke-width="1.5"/><circle cx="150" cy="48" r="14" fill="' + p[1] + '"/><path d="M60 120v26" stroke="' + p[0] + '" stroke-width="1.5"/><circle cx="60" cy="156" r="10" fill="' + p[1] + '"/>' + at(195, 215, 0, 1.4, candle('#F8F4E8', p[0])) + '<g fill="#fff"><circle cx="110" cy="90" r="3"/><circle cx="20" cy="205" r="2.5"/><circle cx="220" cy="40" r="3"/><circle cx="140" cy="165" r="2.5"/></g>'),
    umbrellas: p => svg(240, 260, [[60, 60, 1.5, 0], [180, 110, 1.1, 1], [80, 200, 1.2, 1], [200, 225, 1, 0]].map(a => at(a[0], a[1], 0, a[2], '<path fill="' + p[a[3]] + '" d="M-24 0C-22-18-10-26 0-26S22-18 24 0c-5-4-11-4-16 0-5-4-11-4-16 0-5-4-11-4-16 0z"/><path d="M0-31V26" stroke="' + p[a[3]] + '" stroke-width="2.4" stroke-linecap="round"/>')).join('') + '<g fill="none" stroke="' + p[1] + '" stroke-width="2.5"><path d="M110 40c8-6 16-6 24 0s16 6 24 0M10 145c8-6 16-6 24 0s16 6 24 0"/></g>'),
    ribbons: p => svg(280, 220, p.map((c, i) => '<path d="M0 ' + (50 + i * 16) + 'c50-34 90-34 140 0s90 34 140 0" fill="none" stroke="' + c + '" stroke-width="12"/>').join('') + at(70, 170, 0, 1.4, star(p[1])) + at(210, 185, 15, 1, star(p[1]))),
    candles: p => svg(200, 240, at(45, 60, 0, 1.6, candle(p[1], p[0])) + at(150, 100, 0, 1.2, candle(p[1], p[0])) + at(70, 185, 0, 1.3, star(p[0])) + at(160, 205, 20, .9, star(p[0])) + at(110, 30, 0, .8, star(p[0]))),
    moons: p => svg(240, 260, at(60, 60, -20, 1.6, '<path fill="' + p[0] + '" d="M6-18A19 19 0 1 0 6 18 15 15 0 1 1 6-18z"/>') + at(185, 170, -10, 1.1, '<path fill="' + p[0] + '" d="M6-18A19 19 0 1 0 6 18 15 15 0 1 1 6-18z"/>') + at(100, 45, 0, .8, star(p[0])) + '<g stroke="' + p[1] + '" stroke-width="2" fill="' + p[1] + '" fill-opacity=".5"><path d="M180 0v30M168 30h24l5 20-17 18-17-18z"/><path d="M70 150v24M60 174h20l4 16-14 15-14-15z"/></g>' + at(130, 225, 10, .8, star(p[0])))
  };
  const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* kept for this visit */ } } };
  const old = LS.get('hotel-theme');
  let O = { t: old === 'light' || old === 'dark' ? old : 'auto', bg: '', hol: false };
  try { O = Object.assign(O, JSON.parse(LS.get('hotel-look') || '{}')); } catch (e) { /* the standard look */ }
  function easter(y) { const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7, m = Math.floor((d + e + 114) / 31); return new Date(y, m - 1, (d + e + 114) % 31 + 1 + 13); } // Orthodox Easter, 1900 to 2099
  /* the holiday of today, if any; the Ethiopian date comes from the app's own calendar */
  function holiday() {
    if (typeof window.toEth !== 'function') return null;
    const d = new Date(Date.now() + 3 * 3600000), e = window.toEth(d), n = e.m * 100 + e.d, y = d.getUTCFullYear(), x = Math.round((new Date(y, d.getUTCMonth(), d.getUTCDate()) - easter(y)) / 864e5);
    if (e.m === 13 || n <= 105) return 'enkutatash'; if (n >= 114 && n <= 118) return 'meskel'; if (n >= 422 && n <= 430) return 'genna'; if (n >= 509 && n <= 512) return 'timket'; if (n >= 619 && n <= 623) return 'adwa'; if (x >= -7 && x <= 1) return 'fasika';
    return null;
  }
  const cur = () => (O.hol && holiday()) || (T[O.t] ? O.t : 'auto');
  function apply() {
    const H = document.documentElement, t = T[cur()], b = O.bg || t.b || 'none', p = t.p || ['#2E8B74', '#B98A1F'];
    if (t.m) H.setAttribute('data-theme', t.m); else H.removeAttribute('data-theme');
    LS.set('hotel-theme', t.m || null);
    KEYS.forEach((k, i) => t.v ? H.style.setProperty(k, t.v[i]) : H.style.removeProperty(k));
    OP = t.m === 'dark' ? 0.2 : 0.16;
    H.style.setProperty('--look', DRAW[b] ? DRAW[b](b === 'ribbons' && p.length < 3 ? T.adwa.p : p) : 'none');
    const m = document.querySelector('meta[name="theme-color"]'); if (m) { if (!m.dataset.std) m.dataset.std = m.content; m.content = t.v ? t.v[5] : m.dataset.std; }
  }
  const save = o => { O = Object.assign(O, o); LS.set('hotel-look', JSON.stringify(O)); apply(); };
  const css = document.createElement('style');
  css.textContent = ':root{--card:var(--surface);--accent:var(--ink)}html body{background-image:var(--look,none)}' +
    '.look-ov{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}.look-in{background:var(--paper);color:var(--ink);width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px calc(24px + env(safe-area-inset-bottom,0px))}' +
    '.look-hd{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px}.look-hd h2{margin:0;font-size:24px}.look-in h3{margin:16px 0 8px;font-size:17px}.look-in p{color:var(--ink2);margin:0 0 6px;font-size:15px}' +
    '.looks{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px}.lookb{border:0;background:none;padding:0;color:var(--ink);font-family:inherit;font-size:14px;font-weight:600;line-height:1.25;cursor:pointer;min-height:48px}.lookb i{display:block;height:62px;border-radius:12px;border:1.5px solid var(--line);margin-bottom:5px;position:relative;overflow:hidden}' +
    '.lookb i b{position:absolute;left:0;right:0;top:0;height:16px}.lookb i u{position:absolute;left:8px;right:8px;top:24px;height:14px;border-radius:4px}.lookb i s{position:absolute;right:8px;bottom:7px;width:24px;height:12px;border-radius:4px}.lookb[aria-pressed=true] i{outline:3px solid var(--brass-edge);outline-offset:2px}' +
    '.lookc{display:flex;flex-wrap:wrap;gap:8px}.lookc button{border:1.5px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;min-height:44px;padding:8px 14px;font:inherit;font-size:15px;cursor:pointer}.lookc button[aria-pressed=true]{background:var(--action);border-color:var(--action);color:var(--on-action)}';
  document.head.appendChild(css);
  const STD = { light: ['#EDF1EE', '#FFFFFF', '', '', '', '#22324A', '', '#0E4F43'], dark: ['#0F1719', '#18242A', '', '', '', '#1A2638', '', '#237A66'] };
  function body() {
    const sw = id => { const t = T[id], v = t.v || STD[t.m || 'light']; return '<button type="button" class="lookb" data-look="' + id + '" aria-pressed="' + (O.t === id) + '"><i style="background:' + (id === 'auto' ? 'linear-gradient(110deg,#EDF1EE 50%,#0F1719 50%)' : v[0]) + '"><b style="background:' + v[5] + '"></b><u style="background:' + v[1] + '"></u><s style="background:' + v[7] + '"></s></i><span>' + t.n + '</span></button>'; };
    const grp = g => '<div class="looks">' + Object.keys(T).filter(k => T[k].g === g).map(sw).join('') + '</div>';
    return '<div class="look-hd"><h2 id="look-t" tabindex="-1">Themes</h2><button type="button" class="btn ghost" data-lookx="1">Close</button></div><p>Only for this phone. Standard is the look you know.</p><h3>Colours</h3>' + grp('c') + '<h3>Holidays</h3>' + grp('h') +
      '<h3>Dress up for each holiday by itself</h3><div class="lookc"><button type="button" data-lookh="0" aria-pressed="' + !O.hol + '">No</button><button type="button" data-lookh="1" aria-pressed="' + !!O.hol + '">Yes</button></div><p style="margin-top:6px">Eid follows the moon, so choose it yourself.</p>' +
      '<h3>Background</h3><div class="lookc">' + BGS.map(x => '<button type="button" data-lookg="' + x[0] + '" aria-pressed="' + (O.bg === x[0]) + '">' + x[1] + '</button>').join('') + '</div>';
  }
  let ov = null, from = null;
  function close() { if (ov) { ov.remove(); ov = null; if (from && from.isConnected) from.focus(); } }
  function open() { close(); from = document.activeElement; ov = document.createElement('div'); ov.className = 'look-ov'; ov.innerHTML = '<div class="look-in" role="dialog" aria-modal="true" aria-labelledby="look-t">' + body() + '</div>'; document.body.appendChild(ov); document.getElementById('look-t').focus(); }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-lookopen]')) { open(); return; }
    if (!ov) return; if (e.target === ov || e.target.closest('[data-lookx]')) { close(); return; }
    const a = e.target.closest('[data-look]'), h = e.target.closest('[data-lookh]'), g = e.target.closest('[data-lookg]');
    if (a) save({ t: a.dataset.look }); else if (h) save({ hol: h.dataset.lookh === '1' }); else if (g) save({ bg: g.dataset.lookg }); else return;
    const box = ov.firstChild, y = box.scrollTop; box.innerHTML = body(); box.scrollTop = y;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ov) close(); });
  apply(); document.addEventListener('DOMContentLoaded', apply);
  window.HLook = { open: open, name: () => T[cur()].n, now: cur, themes: T };
})();
