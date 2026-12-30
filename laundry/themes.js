/* Themes: colours, holiday looks, backgrounds and the glass look. Kept on this phone only (lx_theme, lx_bgphoto).
   With nothing chosen the app looks as it always did and follows the phone's light or dark setting. */
(function () {
  'use strict';
  const LIGHT = { bg: '#F2F5F8', card: '#FFFFFF', ink: '#14212E', sub: '#5A6878', line: '#DDE3EA', ac: '#0E5EA8', ac2: '#E6F0FA', on: '#FFFFFF', ok: '#127A4E', okbg: '#E3F4EA', warn: '#8A5200', warnbg: '#FFF4DA', bad: '#B3261E', badbg: '#FDE7E7', ex: '#C2410C' };
  const DARK = { bg: '#0E141B', card: '#17202A', ink: '#E9EEF3', sub: '#9DAAB8', line: '#2A3542', ac: '#5AA8F0', ac2: '#16283A', on: '#06121F', ok: '#46C98E', okbg: '#10291E', warn: '#F2B451', warnbg: '#2C2210', bad: '#FF8A80', badbg: '#341616', ex: '#FB923C' };
  const L = o => Object.assign({}, LIGHT, o), K = o => Object.assign({}, DARK, o);
  /* id: name, group, light or dark, its own background, colours, and the drawing colours */
  const T = {
    auto: { n: 'Standard', g: 'c' },
    light: { n: 'Always light', g: 'c', m: 'light', v: L({}) },
    dark: { n: 'Always dark', g: 'c', m: 'dark', v: K({}) },
    black: { n: 'Pure black', g: 'c', m: 'dark', v: K({ bg: '#000000', card: '#0D0F12', line: '#262A30', ac: '#7DB8F5', ac2: '#12202E' }) },
    ocean: { n: 'Ocean', g: 'c', m: 'dark', b: 'waves', p: ['#2DD4BF', '#38BDF8'], v: K({ bg: '#06212B', card: '#0C2E3A', line: '#1E4654', sub: '#9CBAC4', ac: '#4FD6C4', ac2: '#0E3A40', on: '#04201D' }) },
    forest: { n: 'Forest', g: 'c', m: 'dark', b: 'leaves', p: ['#6FBF73', '#A3C46C'], v: K({ bg: '#0D1B13', card: '#15281C', line: '#28412F', sub: '#A3B8A8', ac: '#8FD18B', ac2: '#1B3522', on: '#08170B' }) },
    night: { n: 'Lavender night', g: 'c', m: 'dark', b: 'bubbles', p: ['#A78BFA', '#F0ABFC'], v: K({ bg: '#15122B', card: '#201B3D', line: '#38305E', sub: '#B3ACCF', ac: '#B9A3FF', ac2: '#2B2450', on: '#150E33' }) },
    sunset: { n: 'Sunset', g: 'c', m: 'light', b: 'waves', p: ['#F97316', '#F59E0B'], v: L({ bg: '#FFF3EA', line: '#F0DACA', ink: '#33190D', sub: '#7A5A49', ac: '#B8430B', ac2: '#FFE6D6' }) },
    rose: { n: 'Rose', g: 'c', m: 'light', b: 'bubbles', p: ['#EC4899', '#FB7185'], v: L({ bg: '#FFF1F5', line: '#F3D5E0', ink: '#351322', sub: '#7A5365', ac: '#B01E5D', ac2: '#FFE1EC' }) },
    coffee: { n: 'Buna', g: 'c', m: 'light', b: 'tibeb', p: ['#8B5E34', '#C08A4E'], v: L({ bg: '#F6EFE6', card: '#FFFCF7', line: '#E3D5C2', ink: '#2B1C10', sub: '#6E5945', ac: '#7A4416', ac2: '#F1E2CF' }) },
    enkutatash: { n: 'Enkutatash', g: 'h', m: 'light', b: 'daisies', p: ['#F2B705', '#5E9732'], v: L({ bg: '#FFFBE8', line: '#EBDFAE', ink: '#2A2707', sub: '#686235', ac: '#4B7A1E', ac2: '#F0F6D8' }) },
    meskel: { n: 'Meskel', g: 'h', m: 'dark', b: 'flames', p: ['#F59E0B', '#EF4444'], v: K({ bg: '#1E1109', card: '#2C1A0E', line: '#4A2F1B', sub: '#C6AE99', ac: '#FFC24B', ac2: '#3E2811', on: '#241400' }) },
    genna: { n: 'Genna', g: 'h', m: 'dark', b: 'genna', p: ['#F7D774', '#E5484D'], v: K({ bg: '#0C2119', card: '#133026', line: '#264B3C', sub: '#A6C0B4', ac: '#F2CD6B', ac2: '#2A3A20', on: '#231A00' }) },
    timket: { n: 'Timket', g: 'h', m: 'light', b: 'umbrellas', p: ['#B8860B', '#2563EB'], v: L({ bg: '#EEF6FF', line: '#CFE0F3', ink: '#10233C', sub: '#50657F', ac: '#1D4FB8', ac2: '#DDEBFF' }) },
    adwa: { n: 'Adwa', g: 'h', m: 'dark', b: 'ribbons', p: ['#1FA54A', '#F6C915', '#DA2B2B'], v: K({ bg: '#0E1A12', card: '#16261B', line: '#2B4332', sub: '#A5B8AA', ac: '#F6D04D', ac2: '#33330F', on: '#211B00' }) },
    fasika: { n: 'Fasika', g: 'h', m: 'light', b: 'candles', p: ['#C99A2E', '#7C3AED'], v: L({ bg: '#FBF7FF', line: '#E5DAF2', ink: '#24163A', sub: '#66587C', ac: '#6B2FB3', ac2: '#F0E6FC' }) },
    eid: { n: 'Eid', g: 'h', m: 'dark', b: 'moons', p: ['#F5D77A', '#5EEAD4'], v: K({ bg: '#071E22', card: '#0E2C31', line: '#1F474D', sub: '#9FBCC0', ac: '#F0CF72', ac2: '#23371F', on: '#211A00' }) }
  };
  const BGS = [['', 'From the theme'], ['none', 'Plain'], ['glow', 'Soft glow'], ['bubbles', 'Bubbles'], ['waves', 'Waves'], ['leaves', 'Leaves'], ['tibeb', 'Tibeb'], ['daisies', 'Flowers'], ['photo', 'My photo']];

  /* ---------- drawings: small pictures repeated over the page, drawn faintly so the words stay easy to read ---------- */
  const svg = (w, h, s) => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + s + '</svg>') + '")';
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
  const glow = (a, b, c) => 'radial-gradient(60% 45% at 12% 8%,' + a + ',transparent 70%),radial-gradient(55% 45% at 95% 35%,' + b + ',transparent 70%),radial-gradient(70% 50% at 30% 100%,' + c + ',transparent 70%)';
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  let O = Object.assign({ t: 'auto', bg: '', glass: false, hol: false }, get('lx_theme', {}));

  /* ---------- holidays, for "Dress up by itself" ---------- */
  function easter(y) { const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7, m = Math.floor((d + e + 114) / 31); return new Date(y, m - 1, (d + e + 114) % 31 + 1 + 13); } // Orthodox Easter, 1900 to 2099
  function holiday(day) {
    const e = window.D8.et(day), n = e.m * 100 + e.d, x = Math.round((new Date(day + 'T00:00') - easter(+day.slice(0, 4))) / 864e5);
    if (e.m === 13 || n <= 105) return 'enkutatash'; if (n >= 114 && n <= 118) return 'meskel'; if (n >= 422 && n <= 430) return 'genna'; if (n >= 509 && n <= 512) return 'timket'; if (n >= 619 && n <= 623) return 'adwa'; if (x >= -7 && x <= 1) return 'fasika';
    return null;
  }
  const now = () => { const h = O.hol && window.D8 ? holiday(window.D8.today()) : null; return h || (T[O.t] ? O.t : 'auto'); };
  const phoneDark = () => window.matchMedia('(prefers-color-scheme:dark)').matches;

  function apply() {
    const H = document.documentElement, id = now(), t = T[id], dark = t.m ? t.m === 'dark' : phoneDark(), v = t.v || (dark ? DARK : LIGHT), p = t.p || [v.ac, v.ok];
    const plain = id === 'auto' && !O.bg && !O.glass;
    Object.keys(LIGHT).forEach(k => plain ? H.style.removeProperty('--' + k) : H.style.setProperty('--' + k, v[k]));
    H.style.colorScheme = plain ? '' : dark ? 'dark' : 'light';
    let b = O.bg || t.b || (O.glass ? 'glow' : 'none'), photo = b === 'photo' ? get('lx_bgphoto', '') : ''; if (b === 'photo' && !photo) b = 'none';
    const mix = (c, n) => 'color-mix(in srgb,' + c + ' ' + n + '%,transparent)';
    H.style.setProperty('--bgi', b === 'photo' ? 'url("' + photo + '")' : b === 'glow' ? glow(mix(v.ac, 42), mix(p[1], 32), mix(v.ac, 26)) : DRAW[b] ? DRAW[b](b === 'ribbons' && p.length < 3 ? T.adwa.p : p) : 'none');
    H.dataset.bg = b; H.classList.toggle('glass', !!O.glass); H.classList.toggle('dk', dark); H.classList.toggle('themed', !plain);
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = plain ? '#0E5EA8' : v.card;
  }
  function set(o) { O = Object.assign({}, O, o); try { localStorage.setItem('lx_theme', JSON.stringify(O)); } catch (e) { /* kept until the app closes */ } apply(); }
  async function setPhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      let out = ''; for (const [max, q] of [[1100, .6], [900, .5], [720, .42]]) { const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); if (out.length < 170000) break; }
      localStorage.setItem('lx_bgphoto', JSON.stringify(out)); set({ bg: 'photo' }); return true;
    } catch (e) { return false; } finally { URL.revokeObjectURL(url); }
  }
  try { window.matchMedia('(prefers-color-scheme:dark)').addEventListener('change', apply); } catch (e) { /* old phone */ }
  /* a small picture of a theme for the menu */
  function swatch(id) { const t = T[id], v = t.v || (phoneDark() ? DARK : LIGHT); return 'background-color:' + v.bg + ';--sc:' + v.card + ';--sa:' + v.ac + ';--si:' + v.ink + (t.b ? ';--sb:' + DRAW[t.b](t.p).replace(/"/g, "'").replace(/'(data:[^']*)'/, (m, x) => "'" + x.replace(/'/g, '%27') + "'") : ''); }
  window.LXT = { T, BGS, get o() { return O; }, set, setPhoto, apply, now, holiday, easter, swatch, LIGHT, DARK, hasPhoto: () => !!get('lx_bgphoto', '') };
  apply();
})();
