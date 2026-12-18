/* Laundry Manager: printed receipt and bag tags.
   Used inside the app (window.print) and by print.html, which the Android app opens in the phone's browser.
   The data comes already written in the chosen language; this file only lays it out. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const W = { '58': '48mm', '80': '72mm', a4: '120mm' };
  /* d: { paper: '58'|'80'|'a4', what: 'both'|'receipt'|'tag', tags: n, shop, title, no, c, ph, rows: [[label, value]], items: [[text, amount]],
          sums: [[label, value, strong]], nt, foot, tag: { lines: [text] }, flags: text } */
  function build(d) {
    const w = W[d.paper] || W['80'], big = d.paper === 'a4';
    const css = '@page{margin:' + (big ? '12mm' : '2mm') + '}' +
      '.lxp{width:' + w + ';margin:0 auto;font:' + (big ? '14px' : '11.5px') + '/1.35 "Noto Sans Ethiopic","Nyala",system-ui,sans-serif;color:#000;background:#fff}' +
      '.lxp div,.lxp p,.lxp .no{display:block}.lxp h1{font-size:1.35em;text-align:center;margin:0}.lxp .t{text-align:center;margin:0 0 4px}.lxp .no{font-size:2.6em;font-weight:800;text-align:center;letter-spacing:1px;margin:2px 0}' +
      '.lxp table{width:100%;border-collapse:collapse}.lxp td{padding:1px 0;vertical-align:top}.lxp td+td{text-align:right;white-space:nowrap;padding-left:6px}' +
      '.lxp hr{border:0;border-top:1px dashed #000;margin:5px 0}.lxp .s td{font-weight:800;font-size:1.12em}.lxp .f{text-align:center;margin-top:4px;font-size:.95em}' +
      '.lxp .cut{border-top:2px dashed #000;margin:10px 0 6px;text-align:center;font-size:.8em}.lxp .lxtag{border:2px solid #000;border-radius:6px;padding:4px 6px;margin:0 0 6px;break-inside:avoid;page-break-inside:avoid}' +
      '.lxp .lxtag .no{font-size:3em;margin:0}.lxp .lxtag p{margin:0;text-align:center}.lxp .fl{text-align:center;font-weight:800}';
    let h = '';
    if (d.what !== 'tag') {
      h += '<h1>' + esc(d.shop) + '</h1><p class="t">' + esc(d.title) + '</p><div class="no">#' + esc(d.no) + '</div>' + (d.flags ? '<p class="fl">' + esc(d.flags) + '</p>' : '') +
        '<table>' + (d.rows || []).map(r => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</table><hr>' +
        '<table>' + (d.items || []).map(r => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</table><hr>' +
        '<table>' + (d.sums || []).map(r => '<tr' + (r[2] ? ' class="s"' : '') + '><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</table>' +
        (d.nt ? '<hr><div>' + esc(d.nt) + '</div>' : '') + (d.foot ? '<hr><p class="f">' + esc(d.foot) + '</p>' : '');
    }
    if (d.what !== 'receipt') {
      const n = Math.max(1, Math.min(20, Math.round(+d.tags || 1)));
      if (d.what === 'both') h += '<div class="cut">✂</div>';
      for (let i = 1; i <= n; i++) h += '<div class="lxtag"><div class="no">#' + esc(d.no) + '</div>' + ((d.tag && d.tag.lines) || []).map(x => '<p>' + esc(x) + '</p>').join('') + (n > 1 ? '<p><b>' + i + ' / ' + n + '</b></p>' : '') + '</div>';
    }
    return { css, html: '<div class="lxp">' + h + '</div>' };
  }
  /* data packed into the address of print.html (after #), so nothing is sent to any server */
  const pack = d => btoa(unescape(encodeURIComponent(JSON.stringify(d)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unpack = s => JSON.parse(decodeURIComponent(escape(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')))));
  window.LXPrint = { build, pack, unpack };
})();
