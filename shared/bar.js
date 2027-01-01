/* Drinks, minibar, decoration and packages: kept on their own list, apart from the room bill.
   The amount left is worked out from what came in and what was sold, so two phones can never spoil the count.
   Used by Reception (selling) and the management app (stock chart, trends and what to buy). */
(function () {
  'use strict';
  const CATS = [['water', 'Water'], ['soft', 'Soft drinks'], ['beer', 'Beer'], ['wine', 'Wine'], ['spirit', 'Whisky and spirits'], ['snack', 'Minibar snacks'], ['decor', 'Decoration']];
  const D = x => x instanceof Date ? x : new Date(x && x.$d !== undefined ? x.$d : x);
  const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
  /* names and sizes only: the hotel sets its own prices */
  const I0 = [['water', 'Water', '0.5 L'], ['water', 'Water', '1 L'], ['water', 'Water', '2 L'], ['water', 'Sparkling water', '0.5 L'], ['soft', 'Coca-Cola', '300 ml'], ['soft', 'Coca-Cola', '500 ml'], ['soft', 'Fanta', '300 ml'], ['soft', 'Sprite', '300 ml'], ['soft', 'Tonic water', '300 ml'], ['soft', 'Juice', '250 ml'], ['soft', 'Juice', '1 L'], ['soft', 'Energy drink', '250 ml'],
    ['beer', 'St. George', '330 ml'], ['beer', 'Habesha', '330 ml'], ['beer', 'Dashen', '330 ml'], ['beer', 'Walia', '330 ml'], ['beer', 'Bedele', '330 ml'], ['beer', 'Heineken', '330 ml'], ['wine', 'Red wine', 'Glass'], ['wine', 'Red wine', '750 ml'], ['wine', 'White wine', 'Glass'], ['wine', 'White wine', '750 ml'], ['wine', 'Sparkling wine', '750 ml'],
    ['spirit', 'Whisky', 'Single'], ['spirit', 'Whisky', '750 ml'], ['spirit', 'Gin', 'Single'], ['spirit', 'Vodka', 'Single'], ['snack', 'Peanuts', 'Pack'], ['snack', 'Chips', 'Pack'], ['snack', 'Chocolate', 'Bar'], ['snack', 'Biscuits', 'Pack'],
    ['decor', 'Flower bouquet', ''], ['decor', 'Rose petals', 'Bag'], ['decor', 'Balloons', 'Set'], ['decor', 'Candles', 'Set'], ['decor', 'Birthday cake', ''], ['decor', 'Birthday banner', ''], ['decor', 'Heart lights', 'Set'], ['decor', 'Fruit basket', '']];
  const id = i => 'bi' + i, P0 = [['Birthday', 'Banner on the wall, balloons by the bed, cake and candles on the table.', [33, 34, 35, 36]], ['Valentine’s', 'Rose petals on the bed, heart lights, candles and a bouquet.', [31, 32, 34, 37, 22]], ['Anniversary', 'Bouquet, candles and sparkling wine with two glasses.', [31, 34, 22]], ['Honeymoon', 'Rose petals on the bed, heart lights, fruit basket and sparkling wine.', [32, 37, 38, 22]], ['Special occasion', 'Ask the guest what they want and write it in the note.', [31, 33]]];
  function fresh() {
    return { items: I0.map((x, i) => ({ uid: id(i), cat: x[0], name: x[1], size: x[2], price: 0, cost: 0, min: x[0] === 'decor' ? 2 : /Single|Glass|750/.test(x[2]) ? 3 : 12 })), moves: [], sales: [],
      packs: P0.map((x, i) => ({ uid: 'bp' + i, name: x[0], text: x[1], price: 0, suite: 0, inc: x[2].map(id) })) };
  }
  function norm(b) { if (!b || !Array.isArray(b.items)) return fresh(); ['moves', 'sales', 'packs'].forEach(k => { if (!Array.isArray(b[k])) b[k] = []; }); return b; }
  const label = x => x.name + (x.size ? ' ' + x.size : '');
  const live = b => b.sales.filter(s => !s.void);
  /* how many are left of every item */
  function left(b) { const n = {}; b.items.forEach(x => { n[x.uid] = 0; }); b.moves.forEach(m => { n[m.item] = r2((n[m.item] || 0) + m.q); }); live(b).forEach(s => s.lines.forEach(l => { n[l.i] = r2((n[l.i] || 0) - l.q); })); return n; }
  const counted = (b, u) => b.moves.some(m => m.item === u);
  /* sold in the last 30 days, in the 30 before, how long it will last and how many to buy */
  function trends(b, t) {
    const L = left(b), a1 = +t - 30 * 864e5, a0 = +t - 60 * 864e5, S = live(b), first = S.length ? Math.min.apply(null, S.map(s => +D(s.at))) : +t, span = Math.max(7, Math.min(30, (+t - first) / 864e5));
    return b.items.filter(x => !x.off).map(x => {
      let now = 0, was = 0, money = 0, cost = 0; S.forEach(s => { const at = +D(s.at); s.lines.forEach(l => { if (l.i !== x.uid) return; if (at >= a1) { now += l.q; money += l.p * l.q; cost += (l.k || 0) * l.q; } else if (at >= a0) was += l.q; }); });
      const day = now / span, grow = was >= 5 ? Math.max(0.7, Math.min(1.5, now / was)) : 1, last = day > 0 ? L[x.uid] / day : null, low = counted(b, x.uid) && L[x.uid] < x.min;
      let buy = day > 0 ? Math.ceil(day * 30 * grow - L[x.uid]) : 0; if (low) buy = Math.max(buy, Math.ceil(x.min * 1.5 - L[x.uid])); buy = Math.max(0, buy);
      return { x: x, left: L[x.uid], known: counted(b, x.uid), now: now, was: was, money: r2(money), profit: r2(money - cost), day: day, last: last, low: low, buy: buy, way: was >= 5 || now >= 5 ? (now > was * 1.2 ? 'up' : now < was * 0.8 ? 'down' : 'same') : '' };
    });
  }
  const isPaid = s => !!s.paid, take = s => s.paid && s.paid.take != null ? s.paid.take : s.amount;
  const what = s => s.kind === 'pack' ? s.name : s.lines.map(l => l.q + ' × ' + l.n).join(', ');
  /* How each thing is written on a receipt: what it really was */
  function receiptLines(s) {
    if (s.kind === 'pack') { const add = s.lines.filter(l => l.p > 0), base = r2(s.amount - add.reduce((a, l) => a + l.p * l.q, 0)); return [['Room decoration: ' + s.name + ' package', base]].concat(add.map(l => [(l.c === 'decor' ? 'Room decoration: ' : 'Minibar: ') + l.q + ' × ' + l.n, r2(l.p * l.q)])); }
    return s.lines.map(l => [(l.c === 'decor' ? 'Room decoration: ' : 'Minibar: ') + l.q + ' × ' + l.n, r2(l.p * l.q)]);
  }
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* the stock chart: one bar for each item, the mark is the least to keep */
  function chart(b, t, cat, tap) {
    const T = trends(b, t).filter(r => !cat || r.x.cat === cat);
    return CATS.filter(c => !cat || c[0] === cat).map(c => { const R = T.filter(r => r.x.cat === c[0]); if (!R.length) return '';
      return '<div class="card"><h3>' + c[1] + '</h3>' + R.map(r => { const top = Math.max(r.x.min * 2, r.left, 1), cls = !r.known ? 'n' : r.left <= 0 ? 'l0' : r.low ? 'l1' : '', tag = tap ? 'button' : 'div';
        return '<' + tag + ' class="barst"' + (tap ? ' type="button" data-bar="item" data-id="' + r.x.uid + '"' : '') + '><span class="bn">' + E(label(r.x)) + '</span><b class="' + cls + '">' + (r.known || r.left ? r.left : '–') + '</b><i class="bt"><u class="' + cls + '" style="width:' + Math.max(0, Math.min(100, r.left / top * 100)) + '%"></u><s style="left:' + Math.min(99, r.x.min / top * 100) + '%"></s></i></' + tag + '>'; }).join('') + '</div>'; }).join('');
  }
  const css = document.createElement('style');
  css.textContent = '.barst{display:grid;grid-template-columns:1fr auto;gap:3px 10px;width:100%;padding:9px 0;border:0;border-bottom:1px solid var(--line);background:none;color:var(--ink);font:inherit;text-align:left;min-height:48px}.barst:last-child{border-bottom:0}button.barst{cursor:pointer}.barst b.l0{color:var(--bad)}.barst b.l1{color:var(--warn)}.barst b.n{color:var(--ink2)}.barst .bt{grid-column:1/-1;position:relative;height:9px;border-radius:9px;background:var(--paper);border:1px solid var(--line);display:block}.barst .bt u{display:block;height:100%;border-radius:9px;background:var(--ok)}.barst .bt u.l0{background:var(--bad)}.barst .bt u.l1{background:var(--warn)}.barst .bt s{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink);opacity:.6}' +
    '.trend{font-size:13px;font-weight:600;border-radius:999px;padding:1px 8px;background:var(--paper);border:1px solid var(--line);white-space:nowrap}.trend.up{background:var(--ok-bg);color:var(--ok)}.trend.down{background:var(--bad-bg);color:var(--bad)}';
  document.head.appendChild(css);
  window.HBar = { CATS: CATS, fresh: fresh, norm: norm, left: left, trends: trends, chart: chart, label: label, live: live, what: what, take: take, isPaid: isPaid, receiptLines: receiptLines, counted: counted, D: D };
})();
/* What sells and what to buy: the same card in both apps */
window.HBarBuy = function (b, t) {
  'use strict';
  const B = window.HBar, T = B.trends(b, t), W = T.filter(r => r.buy > 0).sort((x, y) => (y.low - x.low) || y.now - x.now), S = T.filter(r => r.now > 0).sort((x, y) => y.now - x.now), slow = T.filter(r => r.known && r.left > 0 && !r.now && !r.was);
  const way = r => r.way ? ' <i class="trend ' + r.way + '" style="font-style:normal">' + ({ up: 'Selling more', down: 'Selling less', same: 'Steady' })[r.way] + '</i>' : '';
  return '<div class="card"><h3>Buy these</h3><p class="sub">Worked out from the last 30 days of sales, for the next 30 days.</p>' + (W.length ? W.map(r => '<div class="barst"><span><b>' + esc(B.label(r.x)) + '</b>' + way(r) + '<br><small class="sub"><span>' + (r.known ? r.left + ' left' : 'Not counted yet') + '</span>' + (r.last != null && r.known ? ' · <span>' + (r.last < 1 ? 'Finishes today' : 'Lasts ' + Math.floor(r.last) + ' days') + '</span>' : '') + '</small></span><b>+' + r.buy + '</b></div>').join('') : '<p class="sub">Nothing to buy now. It fills in as drinks are sold and counted.</p>') + '</div>' +
    '<div class="card"><h3>Best sellers</h3><p class="sub">Last 30 days.</p>' + (S.length ? S.slice(0, 10).map(r => '<div class="barst"><span><b>' + esc(B.label(r.x)) + '</b>' + way(r) + '</span><b>' + r.now + '</b><small class="sub" style="grid-column:1/-1"><span>Taken</span>: ' + birr(r.money) + (r.x.cost ? ' · <span>Profit</span>: ' + birr(r.profit) : '') + '</small><i class="bt"><u style="width:' + r.now / S[0].now * 100 + '%"></u></i></div>').join('') : '<p class="sub">No sales yet.</p>') + '</div>' +
    (slow.length ? '<div class="card"><h3>Not selling</h3><p class="sub">In the store, but none sold in 60 days. Buy less of these.</p><p>' + slow.map(r => '<span>' + esc(B.label(r.x)) + '</span>').join(', ') + '</p></div>' : '');
};
