/* Profit and income analysis for the owner, shown above the cost analysis:
   profit month by month, takings compared day by day (this month against the three months before and the same month last year),
   occupancy, average room price (ADR) and income per available room (RevPAR), busy weekdays, holidays coming up,
   a 30-day forecast and signals for when prices could go up or down. */
(function () {
  'use strict';
  const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
  const takings = () => (S.income && S.income.length ? S.income : allIncome().map(x => ({ at: x.at, amount: x.amount })));
  const sumIn = (a, b) => r2(takings().filter(x => x.at >= a && x.at < b).reduce((s, x) => s + x.amount, 0));
  const ROOMS = () => Math.max(1, ((REC_DATA && REC_DATA.rooms) || []).length || 34);
  /* nights sold in [a, b): every night a guest was in a room, counted at midnight */
  function nights(a, b) {
    let n = 0;
    ((REC_DATA && REC_DATA.bookings) || []).forEach(k => {
      if (k.status === 'cancelled' || k.stay !== 'night' || !k.inAt) return;
      const s = dayStart(new Date(k.inAt)), e = dayStart(new Date(k.outAt || k.exitAt || now()));
      for (let d = s; d < e; d = addDays(d, 1)) if (d >= a && d < b) n++;
    });
    return n;
  }
  const days = (a, b) => Math.max(1, Math.round((b - a) / 86400000));
  /* Ethiopian holidays with a fixed date: month, day, name. Fasika and the Eids move each year. */
  const HOLI = [[1, 1, 'Enkutatash (New Year)'], [1, 17, 'Meskel'], [4, 29, 'Genna (Christmas)'], [5, 11, 'Timket (Epiphany)'], [6, 23, 'Adwa Victory Day'], [8, 23, 'Labour Day'], [8, 27, 'Patriots\u2019 Day'], [9, 20, 'Downfall of the Derg']];
  function view() {
    const t = now(), k0 = ethKey(t), ks = [k0, prevKey(k0), prevKey(prevKey(k0)), prevKey(prevKey(prevKey(k0)))].filter(k => keyParts(k).m !== 13 || k === k0);
    const ly = (keyParts(k0).y - 1) + '-' + String(keyParts(k0).m).padStart(2, '0');
    let h = '<h2 class="pg">Profit and income</h2><p class="pgsub">From the room payments and the costs entered. The month now is counted up to today.</p>';
    /* profit by month */
    const rows = ks.map(k => { const a = mStart(k), b = k === k0 ? addDays(dayStart(t), 1) : mEnd(k), s = statement(a, b), nn = nights(a, b), dd = days(a, b), inc = sumIn(a, b);
      return { k: k, inc: inc, cost: s.spent, profit: r2(inc - s.vatIn - s.netSpent), occ: nn / (ROOMS() * dd), adr: nn ? s.net / nn : 0, revpar: s.net / (ROOMS() * dd), nn: nn }; });
    h += '<div class="card"><h3>Month by month</h3><div class="scroll" tabindex="0"><table class="t"><tr><th>Month</th><th class="n">Taken</th><th class="n">Costs</th><th class="n">Profit</th><th class="n">Margin</th></tr>' +
      rows.map(r => '<tr><td>' + mName(r.k) + (r.k === k0 ? ' (so far)' : '') + '</td><td class="n">' + num(r.inc) + '</td><td class="n">' + num(r.cost) + '</td><td class="n ' + (r.profit >= 0 ? 'okt' : 'warnt') + '">' + num(r.profit) + '</td><td class="n">' + (r.inc ? Math.round(r.profit / r.inc * 100) + '%' : '-') + '</td></tr>').join('') + '</table></div>' +
      '<p class="sub">Profit is after VAT and before profit tax.</p></div>';
    h += '<div class="card"><h3>Rooms</h3><div class="scroll" tabindex="0"><table class="t"><tr><th>Month</th><th class="n">Nights sold</th><th class="n">Occupancy</th><th class="n">Average price a night (ADR)</th><th class="n">Income per room (RevPAR)</th></tr>' +
      rows.map(r => '<tr><td>' + mName(r.k) + '</td><td class="n">' + r.nn + '</td><td class="n">' + Math.round(r.occ * 100) + '%</td><td class="n">' + num(r.adr) + '</td><td class="n">' + num(r.revpar) + '</td></tr>').join('') + '</table></div>' +
      '<p class="sub">' + ROOMS() + ' rooms. ADR is income without VAT divided by the nights sold; RevPAR divides it by every room, sold or not.</p></div>';
    /* day by day comparison */
    const cols = [k0, ks[1], ks[2], ks[3], ly].filter(Boolean), maxD = 30, dayIn = (k, d) => { const a = addDays(mStart(k), d - 1); return a < mEnd(k) ? sumIn(a, addDays(a, 1)) : null; };
    const today = toEth(t).d, run = cols.map(() => 0);
    let tb = '<tr><th>Day</th>' + cols.map((k, i) => '<th class="n">' + mName(k) + (i === cols.length - 1 && k === ly ? ' (last year)' : '') + '</th>').join('') + '</tr>';
    for (let d = 1; d <= maxD; d++) { const v = cols.map((k, i) => (k === k0 && d > today) ? null : dayIn(k, d)); v.forEach((x, i) => { if (x != null) run[i] += x; });
      if (v.every(x => !x)) continue; tb += '<tr' + (d === today ? ' class="sumrow"' : '') + '><td>' + d + '</td>' + v.map(x => '<td class="n">' + (x == null ? '' : num(x)) + '</td>').join('') + '</tr>'; }
    tb += '<tr class="sumrow"><td>Total</td>' + run.map(x => '<td class="n">' + num(x) + '</td>').join('') + '</tr>';
    const upTo = k => { const a = mStart(k), b = addDays(a, Math.min(today, 30)); return sumIn(a, b < mEnd(k) ? b : mEnd(k)); }, prev = upTo(ks[1]), cur = upTo(k0);
    h += '<div class="card"><h3>Taken day by day</h3><p class="sub">' + mName(k0) + ' up to day ' + today + ': ' + birr(cur) + (prev ? ', ' + (cur >= prev ? 'up ' : 'down ') + Math.abs(Math.round((cur / prev - 1) * 100)) + '% on the same days of ' + mName(ks[1]) : '') + '.</p><div class="scroll" tabindex="0"><table class="t">' + tb + '</table></div></div>';
    /* weekdays, forecast, holidays, price signals */
    const since = addDays(dayStart(t), -84), wd = [0, 0, 0, 0, 0, 0, 0], wn = [0, 0, 0, 0, 0, 0, 0];
    for (let d = since; d < dayStart(t); d = addDays(d, 1)) { const w = d.getUTCDay(); wd[w] += sumIn(d, addDays(d, 1)); wn[w]++; }
    const avg = wd.map((v, i) => wn[i] ? v / wn[i] : 0), names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], best = avg.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
    let fc = 0; for (let i = 1; i <= 30; i++) fc += avg[addDays(dayStart(t), i).getUTCDay()];
    const maxA = Math.max(1, ...avg);
    h += '<div class="card"><h3>Busy days of the week</h3>' + avg.map((v, i) => '<div class="hb"><div class="hb-top"><span>' + names[i] + '</span><span>' + birr(v) + ' a day</span></div><div class="hb-track"><i class="tg-needed" style="width:' + Math.round(v / maxA * 100) + '%"></i></div></div>').join('') +
      '<p class="sub">Average over the last 12 weeks. Busiest: ' + names[best[0][1]] + ' and ' + names[best[1][1]] + '. Put more staff on those days.</p></div>';
    const e = toEth(t), up = HOLI.map(x => { let y = e.y; if (x[0] < e.m || (x[0] === e.m && x[1] < e.d)) y++; return [ethDate(y, x[0], x[1]), x[2]]; }).sort((a, b) => a[0] - b[0]).slice(0, 5);
    h += '<div class="card"><h3>Next 30 days</h3><p class="big">' + birr(r2(fc)) + '</p><p class="sub">Expected takings if each weekday goes like the last 12 weeks.</p>' +
      '<h4 style="margin:12px 0 4px">Holidays coming up</h4>' + up.map(x => '<div class="logline">' + esc(x[1]) + '<small>' + ethLong(x[0]) + ', in ' + Math.round((x[0] - dayStart(t)) / 86400000) + ' days</small></div>').join('') +
      '<p class="sub">Fasika and the two Eids move each year; plan for them too. Guests come before holidays: think of more staff and a slightly higher price for those nights.</p></div>';
    const sig = [], last = rows[1] || rows[0];
    if (last && last.occ >= 0.8) sig.push(['ok', mName(last.k) + ' was ' + Math.round(last.occ * 100) + '% full. Rooms sell out: a price rise of 5 to 10% is worth trying, starting with the busy weekdays.']);
    else if (last && last.occ < 0.4 && last.nn) sig.push(['warn', mName(last.k) + ' was only ' + Math.round(last.occ * 100) + '% full. Hold prices, and think of offers for longer stays or for companies.']);
    if (rows[1] && rows[2] && rows[1].adr && rows[2].adr && rows[1].adr < rows[2].adr * 0.95) sig.push(['warn', 'The average price a night fell from ' + birr(rows[2].adr) + ' to ' + birr(rows[1].adr) + '. Check discounts and short stays.']);
    if (rows[1] && rows[1].inc && rows[1].cost / rows[1].inc > 0.8) sig.push(['bad', 'Costs were ' + Math.round(rows[1].cost / rows[1].inc * 100) + '% of what was taken in ' + mName(rows[1].k) + '. See the cost analysis below for what to cut.']);
    if (!sig.length) sig.push(['plain', 'Nothing stands out yet. The signals get better as more months are recorded.']);
    h += '<div class="card"><h3>Price and cost signals</h3>' + sig.map(x => '<p class="note ' + x[0] + '">' + esc(x[1]) + '</p>').join('') + '</div>';
    return h;
  }
  window.HAnalysis = { view: view, nights: nights };
})();
