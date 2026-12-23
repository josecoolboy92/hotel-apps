/* The hotel's books, kept by themselves from what the apps record.
   Double entry with a numbered chart of accounts. Two books:
     Book 1: everything with a receipt, the first bank account and the first Telebirr (the official books),
     Book 2: the second bank account and the second Telebirr.
   Cash without a receipt goes to the book chosen in the settings (Book 2 unless changed). "Both" merges them.
   Journals as a service business keeps them: cash receipts (room and service income), cash payments,
   purchases on credit, payroll, and the general journal (opening, depreciation, tax, corrections).
   Reports: journal, general ledger, trial balance, income statement, balance sheet, notes with the fixed asset schedule.
   Export: Excel workbook, Peachtree (Sage 50) general journal and chart of accounts files, and saved backup copies. */
(function () {
  'use strict';
  /* id, name, Peachtree account type, section */
  const COA = [
    ['1010', 'Cash on Hand', 'Cash', 'ca'], ['1020', 'Cash at Bank - First Account', 'Cash', 'ca'], ['1021', 'Cash at Bank - Second Account', 'Cash', 'ca'],
    ['1030', 'Telebirr - First Account', 'Cash', 'ca'], ['1031', 'Telebirr - Second Account', 'Cash', 'ca'], ['1160', 'VAT Receivable', 'Other Current Assets', 'ca'],
    ['1510', 'Buildings', 'Fixed Assets', 'fa'], ['1520', 'Furniture and Fittings', 'Fixed Assets', 'fa'], ['1530', 'Computers and Office Equipment', 'Fixed Assets', 'fa'],
    ['1540', 'Plant and Machinery', 'Fixed Assets', 'fa'], ['1550', 'Motor Vehicles', 'Fixed Assets', 'fa'], ['1590', 'Other Fixed Assets', 'Fixed Assets', 'fa'],
    ['1900', 'Accumulated Depreciation', 'Accumulated Depreciation', 'ad'],
    ['2100', 'Accounts Payable', 'Accounts Payable', 'cl'], ['2210', 'Payable to Owner', 'Other Current Liabilities', 'cl'], ['2220', 'Payable to Manager', 'Other Current Liabilities', 'cl'],
    ['2310', 'VAT Payable', 'Other Current Liabilities', 'cl'], ['2320', 'Profit Tax Payable', 'Other Current Liabilities', 'cl'], ['2400', 'Other Payables', 'Other Current Liabilities', 'cl'],
    ['2700', 'Long Term Loan', 'Long Term Liabilities', 'll'],
    ['3900', 'Registered Capital', 'Equity-doesn\'t close', 'eq'], ['3910', 'Retained Earnings', 'Equity-Retained Earnings', 'eq'], ['3920', 'Prior Period Adjustments', 'Equity-doesn\'t close', 'eq'],
    ['4000', 'Room and Service Income', 'Income', 'inc'],
    ['5010', 'Guest Supplies', 'Cost of Sales', 'cos'], ['5020', 'Linen', 'Cost of Sales', 'cos'], ['5030', 'Laundry', 'Cost of Sales', 'cos'], ['5040', 'Minibar Purchases', 'Cost of Sales', 'cos'], ['5050', 'Room Items', 'Cost of Sales', 'cos'],
    ['6010', 'Salaries and Wages', 'Expenses', 'exp'], ['6020', 'Pension Contribution', 'Expenses', 'exp'], ['6100', 'Utilities', 'Expenses', 'exp'], ['6110', 'Water Tanker', 'Expenses', 'exp'],
    ['6120', 'Fuel and Generator', 'Expenses', 'exp'], ['6200', 'Repairs and Maintenance', 'Expenses', 'exp'], ['6210', 'Security and Cameras', 'Expenses', 'exp'], ['6300', 'Cleaning Supplies', 'Expenses', 'exp'],
    ['6400', 'Daily Operating Expenses', 'Expenses', 'exp'], ['6500', 'Taxes and Licence Fees', 'Expenses', 'exp'], ['6800', 'Depreciation Expense', 'Expenses', 'exp'], ['6900', 'Other Expenses', 'Expenses', 'exp'],
    ['8000', 'Profit Tax Expense', 'Expenses', 'tax']
  ];
  const ACC = {}; COA.forEach(a => { ACC[a[0]] = { id: a[0], name: a[1], type: a[2], sec: a[3] }; });
  const GROUP_ACCT = { guest: '5010', linen: '5020', laundry: '5030', minibar: '5040', roomitems: '5050', salaries: '6010', pension: '6020', utilities: '6100', tanker: '6110', fuel: '6120',
    repairs: '6200', cameras: '6210', cleaning: '6300', daily: '6400', tax: '6500', other: '6900' };
  const JRNL = { CRJ: 'Cash receipts journal', CDJ: 'Cash payments journal', PJ: 'Purchases journal (on credit)', PRJ: 'Payroll journal', GENJ: 'General journal' };
  /* fixed asset groups: account, yearly rate, method */
  const FA = [['1510', 0.05, 'sl', /build|house|wall|fence/i], ['1530', 0.20, 'pool', /computer|laptop|printer|\btv\b|televis|camera|phone|tablet|screen|server|router/i],
    ['1540', 0.20, 'pool', /generator|machine|pump|boiler|heater|freezer|fridge|refrig|washer|dryer|elevator|lift|solar/i], ['1550', 0.20, 'pool', /car|vehicle|truck|bajaj|motor|van|minibus/i],
    ['1520', 0.15, 'pool', /bed|furnit|chair|table|sofa|wardrobe|mattress|curtain|desk|shelf|cupboard|carpet/i]];
  const faOf = name => FA.find(f => f[3].test(name || '')) || ['1590', 0.15, 'pool'];
  const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
  const set = () => Object.assign({ cashBook: 2, taxRate: 30, name: '', tin: '' }, (FIN && FIN.settings) || {});
  const fmt = n => { const v = r2(n); if (!v) return '-'; const t = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return v < 0 ? '(' + t + ')' : t; };
  const D = v => v instanceof Date ? v : new Date(v && v.$d != null ? v.$d : v);
  const greg = d => { d = D(d); return String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0') + '/' + d.getFullYear(); };
  const iso = d => { d = D(d); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const both = d => ethLong(D(d)) + ' (' + iso(d) + ')';
  const fyStart = t => { const fy = fyOf(t); return ethDate(fy - 1, 11, 1); };

  /* ---------- which book, which account ---------- */
  function incBook(x) { const p = x.p || {}; if (x.receipt) return 1; if (p.account === 'second' || p.tacct === 'second') return 2; if (x.method === 'cash') return set().cashBook === 1 ? 1 : 2; return 1; }
  function incCash(x) { const p = x.p || {}; return x.method === 'bank' ? (p.account === 'second' ? '1021' : '1020') : x.method === 'telebirr' ? (p.tacct === 'second' ? '1031' : '1030') : '1010'; }
  function expBook(e) { if (e.receipt) return 1; if (e.acct === 'second') return 2; if ((e.how || 'cash') === 'cash' || e.how === 'owed' || (e.payer && e.payer !== 'hotel')) return set().cashBook === 1 ? 1 : 2; return 1; }
  function expCredit(e) {
    if (e.how === 'owed' || e.payer === 'manager') return '2220';
    if (e.payer === 'owner') return '2210';
    return e.how === 'bank' ? (e.acct === 'second' ? '1021' : '1020') : e.how === 'telebirr' ? (e.acct === 'second' ? '1031' : '1030') : '1010';
  }
  const ADJ = { cash: '1010', bank: '1020', telebirr: '1030', asset: '1590', loan: '2700', payable: '2400' };

  /* ---------- the journal: every entry, all books ---------- */
  function base() {
    const E = [], add = (at, ref, jrnl, desc, book, lines) => { lines = lines.filter(l => r2(l.dr) || r2(l.cr)); if (lines.length) E.push({ at: D(at), ref: ref, jrnl: jrnl, desc: desc, book: book, lines: lines }); };
    const o = FIN && FIN.opening;
    if (o) {
      const L = [], capital = { acct: '3900', dr: 0, cr: 0 }, put = (acct, v, debit) => { v = r2(v); if (!v) return; L.push(debit ? { acct: acct, dr: v, cr: 0 } : { acct: acct, dr: 0, cr: v }); };
      put('1010', o.cash, true); put('1020', o.bank, true); put('1030', o.telebirr, true);
      (o.assets || []).forEach(a => put(faOf(a.name)[0], a.amount, true));
      (o.loans || []).forEach(a => put('2700', a.amount, false)); (o.payables || []).forEach(a => put('2400', a.amount, false));
      const net = r2(L.reduce((s, l) => s + l.dr - l.cr, 0)); if (net > 0) capital.cr = net; else capital.dr = -net; L.push(capital);
      add(o.at, 'OPEN', 'GENJ', 'Opening balances', 1, L);
    }
    allIncome().forEach(x => {
      const p = x.p || {}, gross = r2(x.amount), vat = x.receipt ? vatOf(gross) : 0, net = r2(gross - vat), c = incCash(x), room = x.room != null ? ', room ' + rl(x.room) : '';
      const desc = (gross < 0 ? 'Refund to ' : 'Received from ') + (x.guest || 'guest') + room + (x.receipt ? ', receipt ' + (p.receipt || '') : '');
      const L = gross >= 0 ? [{ acct: c, dr: gross, cr: 0 }, { acct: '4000', dr: 0, cr: net }, { acct: '2310', dr: 0, cr: vat }] : [{ acct: c, dr: 0, cr: -gross }, { acct: '4000', dr: -net, cr: 0 }, { acct: '2310', dr: -vat, cr: 0 }];
      add(x.at, p.id || 'RCPT', 'CRJ', desc, incBook(x), L);
    });
    allExpenses().forEach(e => {
      const g = r2(e.amount), vat = r2(expVat(e)), net = r2(g - vat), cr = expCredit(e), ex = GROUP_ACCT[e.group] || '6900';
      const j = e.group === 'salaries' || e.group === 'pension' ? 'PRJ' : (cr === '2220' || cr === '2210') ? 'PJ' : 'CDJ';
      add(e.at, e.id || 'EXP', j, (e.item || gname(e.group)) + (e.receipt ? ', with receipt' : ''), expBook(e), [{ acct: ex, dr: net, cr: 0 }, { acct: '1160', dr: vat, cr: 0 }, { acct: cr, dr: 0, cr: g }]);
    });
    ((FIN && FIN.vatPaid) || []).forEach(v => { const a = r2(v.amount), c = v.how === 'cash' ? '1010' : v.how === 'telebirr' ? '1030' : '1020';
      add(v.at, v.ref || v.id, 'CDJ', (v.kind === 'profit' ? 'Profit tax paid for ' : 'VAT paid for ') + (v.period || ''), 1, [{ acct: v.kind === 'profit' ? '2320' : '2310', dr: a, cr: 0 }, { acct: c, dr: 0, cr: a }]); });
    ((FIN && FIN.changes) || []).filter(c => c.kind === 'adjust' && c.status === 'approved').forEach(c => {
      const acct = ADJ[c.account] || '1010', a = r2(c.amount), up = a >= 0, v = Math.abs(a), debitSide = ACC[acct].sec === 'ca' || ACC[acct].sec === 'fa';
      const L = (debitSide === up) ? [{ acct: acct, dr: v, cr: 0 }, { acct: '3920', dr: 0, cr: v }] : [{ acct: '3920', dr: v, cr: 0 }, { acct: acct, dr: 0, cr: v }];
      add(c.decidedAt || c.at, c.id || 'ADJ', 'GENJ', 'Correction: ' + (c.reason || c.title || ''), c.book === 2 ? 2 : 1, L);
    });
    return E;
  }
  /* depreciation, month by month, on the fixed assets in the opening balances and approved additions */
  function depreciation(asOf) {
    const o = FIN && FIN.opening, out = [], list = [];
    if (o) (o.assets || []).forEach(a => list.push({ name: a.name, cost: r2(a.amount), from: D(o.at), f: faOf(a.name) }));
    ((FIN && FIN.changes) || []).filter(c => c.kind === 'adjust' && c.status === 'approved' && c.account === 'asset' && c.amount > 0).forEach(c => list.push({ name: c.reason || 'Asset', cost: r2(c.amount), from: D(c.decidedAt || c.at), f: ['1590', 0.15, 'pool'], book: c.book === 2 ? 2 : 1 }));
    const acc = (a, m) => a.f[2] === 'sl' ? Math.min(a.cost, a.cost * a.f[1] * m / 12) : a.cost * (1 - Math.pow(1 - a.f[1], m / 12));
    const months = {};
    list.forEach(a => { let k = ethKey(a.from), m = 0;
      while (mEnd(k) <= asOf && m < 600) { m++; const v = r2(acc(a, m) - acc(a, m - 1)); if (v) { const key = k + '|' + (a.book || 1); (months[key] = months[key] || { k: k, book: a.book || 1, v: 0, n: [] }).v += v; months[key].n.push(a.name); } k = nextKey(k); } });
    Object.keys(months).forEach(key => { const x = months[key], at = new Date(mEnd(x.k).getTime() - 60000), v = r2(x.v);
      out.push({ at: at, ref: 'DEP-' + x.k, jrnl: 'GENJ', desc: 'Depreciation for ' + mName(x.k), book: x.book, lines: [{ acct: '6800', dr: v, cr: 0 }, { acct: '1900', dr: 0, cr: v }] }); });
    return out;
  }
  const inBook = (e, b) => b === 'both' || e.book === Number(b);
  /* the full ledger for a book up to a date (not included), with profit tax worked out per fiscal year */
  function ledger(book, asOf) {
    const E = base().concat(depreciation(asOf)).filter(e => inBook(e, book) && e.at < asOf);
    const rate = (Number(set().taxRate) || 0) / 100;
    if (rate > 0 && E.length) {
      const first = E.reduce((m, e) => e.at < m ? e.at : m, asOf);
      for (let s = fyStart(first); s < asOf; s = ethDate(fyOf(s), 11, 1)) {
        const end = ethDate(fyOf(s), 11, 1), stop = end < asOf ? end : asOf;
        let pl = 0; E.forEach(e => { if (e.at >= s && e.at < stop) e.lines.forEach(l => { const sec = ACC[l.acct].sec; if (sec === 'inc' || sec === 'cos' || sec === 'exp') pl += l.cr - l.dr; }); });
        const tax = r2(Math.max(0, pl) * rate);
        if (tax) E.push({ at: new Date(stop.getTime() - 1000), ref: 'TAX-' + fyOf(s), jrnl: 'GENJ', desc: (end <= asOf ? 'Profit tax for the year ' : 'Profit tax so far this year, ') + (fyOf(s) - 1) + '/' + fyOf(s) + ' at ' + set().taxRate + '%', book: book === 'both' ? 'both' : Number(book), lines: [{ acct: '8000', dr: tax, cr: 0 }, { acct: '2320', dr: 0, cr: tax }] });
      }
    }
    return E.sort((a, b) => a.at - b.at);
  }
  const isPL = id => { const s = ACC[id].sec; return s === 'inc' || s === 'cos' || s === 'exp' || s === 'tax'; };
  /* balances at a date: balance sheet accounts from the start, income and costs from the start of the fiscal year;
     earlier profit is carried into retained earnings */
  function balancesAt(E, at) {
    const fy = fyStart(new Date(at.getTime() - 1)), b = {};
    COA.forEach(a => { b[a[0]] = 0; });
    E.forEach(e => { if (e.at >= at) return; e.lines.forEach(l => { const v = r2(l.dr - l.cr); if (isPL(l.acct) && e.at < fy) b['3910'] = r2(b['3910'] + v); else b[l.acct] = r2(b[l.acct] + v); }); });
    return b;
  }
  function trialBalance(book, asOf) {
    const E = ledger(book, asOf), b = balancesAt(E, asOf);
    const rows = COA.filter(a => b[a[0]]).map(a => ({ id: a[0], name: a[1], dr: b[a[0]] > 0 ? b[a[0]] : 0, cr: b[a[0]] < 0 ? -b[a[0]] : 0 }));
    return { rows: rows, dr: r2(rows.reduce((s, r) => s + r.dr, 0)), cr: r2(rows.reduce((s, r) => s + r.cr, 0)) };
  }
  function incomeStatement(book, a, b) {
    const E = ledger(book, b).filter(e => e.at >= a && e.at < b), m = {};
    E.forEach(e => e.lines.forEach(l => { if (isPL(l.acct) && ACC[l.acct].sec !== 'tax') m[l.acct] = r2((m[l.acct] || 0) + l.cr - l.dr); }));
    const pick = sec => COA.filter(x => x[3] === sec && m[x[0]]).map(x => ({ id: x[0], name: x[1], v: sec === 'inc' ? m[x[0]] : -m[x[0]] }));
    const inc = pick('inc'), cos = pick('cos'), exp = pick('exp'), sum = l => r2(l.reduce((s, x) => s + x.v, 0));
    const rev = sum(inc), cs = sum(cos), gp = r2(rev - cs), ex = sum(exp), pbt = r2(gp - ex), tax = r2(Math.max(0, pbt) * (Number(set().taxRate) || 0) / 100);
    return { inc: inc, cos: cos, exp: exp, rev: rev, cs: cs, gp: gp, ex: ex, pbt: pbt, tax: tax, pat: r2(pbt - tax) };
  }
  function balanceSheet(book, asOf) {
    const E = ledger(book, asOf), b = balancesAt(E, asOf), get = id => b[id] || 0;
    const line = (sec, sign) => COA.filter(x => x[3] === sec && get(x[0])).map(x => ({ id: x[0], name: x[1], v: r2(sign * get(x[0])) }));
    const ca = line('ca', 1), fa = line('fa', 1), ad = get('1900'), cl = line('cl', -1), ll = line('ll', -1);
    let ni = 0; COA.forEach(x => { if (isPL(x[0])) ni += -get(x[0]); });
    const eq = line('eq', -1).concat([{ id: '', name: 'Net Income (this fiscal year, after profit tax)', v: r2(ni) }]);
    const s = l => r2(l.reduce((t, x) => t + x.v, 0)), tca = s(ca), tfa = r2(s(fa) + ad), tcl = s(cl), tll = s(ll), teq = s(eq);
    return { ca: ca, fa: fa, ad: ad, cl: cl, ll: ll, eq: eq, tca: tca, tfa: tfa, ta: r2(tca + tfa), tcl: tcl, tll: tll, tl: r2(tcl + tll), teq: teq, tle: r2(tcl + tll + teq) };
  }
  function generalLedger(book, a, b) {
    const E = ledger(book, b), start = balancesAt(E, a), out = [];
    COA.forEach(x => {
      const id = x[0], lines = [];
      E.forEach(e => { if (e.at >= a && e.at < b) e.lines.forEach(l => { if (l.acct === id) lines.push({ at: e.at, ref: e.ref, jrnl: e.jrnl, desc: e.desc, dr: l.dr, cr: l.cr }); }); });
      const beg = (isPL(id) && fyStart(a).getTime() === a.getTime()) ? 0 : start[id] || 0;
      if (!lines.length && !beg) return;
      let bal = beg; lines.forEach(l => { bal = r2(bal + l.dr - l.cr); l.bal = bal; });
      out.push({ id: id, name: x[1], beg: beg, lines: lines, dr: r2(lines.reduce((s, l) => s + l.dr, 0)), cr: r2(lines.reduce((s, l) => s + l.cr, 0)), end: bal });
    });
    return out;
  }
  function fixedAssets(asOf) {
    const o = FIN && FIN.opening, rows = {};
    FA.concat([['1590', 0.15, 'pool']]).forEach(f => { rows[f[0]] = { id: f[0], name: ACC[f[0]].name, rate: f[1], method: f[2], cost: 0, add: 0 }; });
    if (o) (o.assets || []).forEach(a => { rows[faOf(a.name)[0]].cost += r2(a.amount); });
    ((FIN && FIN.changes) || []).filter(c => c.kind === 'adjust' && c.status === 'approved' && c.account === 'asset' && D(c.decidedAt || c.at) < asOf).forEach(c => { rows['1590'].add += r2(c.amount); });
    const dep = r2(depreciation(asOf).reduce((s, e) => s + e.lines[0].dr, 0));
    return { rows: Object.keys(rows).map(k => rows[k]).filter(r => r.cost || r.add), dep: dep };
  }

  /* ---------- screens ---------- */
  const T = (cls, cells) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '>' + cells.map(c => typeof c === 'number' ? '<td class="n">' + fmt(c) + '</td>' : '<td>' + c + '</td>').join('') + '</tr>';
  const head = cells => '<tr>' + cells.map((c, i) => '<th' + (i && /Amount|Debit|Credit|Balance|Birr|Rate|Cost|Additions|book value|Depreciation|Closing/.test(c) ? ' class="n"' : '') + '>' + c + '</th>').join('') + '</tr>';
  const table = (rows) => '<div class="scroll" tabindex="0"><table class="t bk">' + rows + '</table></div>';
  const bookName = b => b === 'both' ? 'Book 1 and Book 2 together' : b === '2' ? 'Book 2: second accounts' : 'Book 1: receipts, first bank account, first Telebirr';
  function title(rep, sub) { const s = set(); return '<div class="bkhead"><b>' + esc(s.name || 'The hotel') + '</b>' + (s.tin ? '<span>TIN ' + esc(s.tin) + '</span>' : '') + '<b>' + rep + '</b><span>' + sub + '</span><span>' + bookName(S.bkBook || '1') + '. Amounts in birr.</span></div>'; }
  function view(perBar, P) {
    const b = S.bkBook || '1', v = S.bkView || 'journal', t = now(), asOf = P.b > t ? addDays(dayStart(t), 1) : P.b;
    autoBackup();
    let h = '<div class="seg" role="radiogroup" aria-label="Which book" style="margin-bottom:8px">' + [['1', 'Book 1'], ['2', 'Book 2'], ['both', 'Both']].map(x => '<label><input type="radio" name="bk_book" value="' + x[0] + '"' + (b === x[0] ? ' checked' : '') + '><span>' + x[1] + '</span></label>').join('') + '</div>' +
      '<label class="f">Report<select id="bk_view">' + [['journal', 'Journal (day by day)'], ['ledger', 'General ledger'], ['tb', 'Trial balance'], ['is', 'Income statement'], ['bs', 'Balance sheet'], ['notes', 'Notes and fixed assets'], ['export', 'Excel, Peachtree and backups'], ['settings', 'Book settings']].map(x => '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label>';
    if (v !== 'settings') h += perBar;
    let body = '';
    if (v === 'journal') {
      const day = S.bkDay ? D(S.bkDay) : null, a = day ? dayStart(day) : P.a, z = day ? addDays(dayStart(day), 1) : asOf, jk = S.bkJ || '';
      const E = ledger(b, z).filter(e => e.at >= a && (!jk || e.jrnl === jk));
      h += '<div class="row"><label class="f" style="flex:1">One day<input type="date" id="bk_day" value="' + (day ? iso(day) : '') + '" max="' + iso(t) + '"><small>Leave empty for the whole period.</small></label>' +
        '<label class="f" style="flex:1">Journal<select id="bk_j"><option value="">All journals</option>' + Object.keys(JRNL).map(k => '<option value="' + k + '"' + (jk === k ? ' selected' : '') + '>' + k + ': ' + JRNL[k] + '</option>').join('') + '</select></label></div>';
      let dr = 0, cr = 0;
      body = title(jk ? JRNL[jk] : 'General Journal', day ? both(day) : 'For the period from ' + both(a) + ' to ' + both(addDays(z, -1))) + (E.length ? table(head(['Date', 'Ref', 'Jrnl', 'Account', 'Description', 'Debit Amt', 'Credit Amt']) +
        E.map(e => e.lines.map((l, i) => { dr += l.dr; cr += l.cr; return T(i ? '' : 'jtop', [i ? '' : ethShort(e.at) + '<small> ' + iso(e.at) + '</small>', i ? '' : esc(e.ref), i ? '' : e.jrnl, l.acct + ' ' + esc(ACC[l.acct].name), i ? '' : esc(e.desc), l.dr, l.cr]); }).join('')).join('') +
        T('tot', ['', '', '', '', 'Total', dr, cr])) : '<p class="note plain">No entries.</p>');
    } else if (v === 'ledger') {
      const G = generalLedger(b, P.a, asOf);
      body = title('General Ledger', 'For the period from ' + both(P.a) + ' to ' + both(addDays(asOf, -1))) + (G.length ? table(head(['Account ID / Description', 'Date', 'Reference', 'Jrnl', 'Trans Description', 'Debit Amt', 'Credit Amt', 'Balance']) +
        G.map(g => T('acct', [g.id + ' ' + esc(g.name), '', '', '', 'Beginning Balance', '', '', g.beg]) + g.lines.map(l => T('', ['', ethShort(l.at), esc(l.ref), l.jrnl, esc(l.desc), l.dr, l.cr, ''])).join('') +
          T('sub', ['', '', '', '', 'Current Period Change', g.dr, g.cr, r2(g.dr - g.cr)]) + T('tot', ['', ethShort(addDays(asOf, -1)), '', '', 'Ending Balance', '', '', g.end])).join('')) : '<p class="note plain">No entries.</p>');
    } else if (v === 'tb') {
      const tb = trialBalance(b, asOf);
      body = title('General Ledger Trial Balance', 'As of ' + both(addDays(asOf, -1))) + table(head(['Account ID', 'Account Description', 'Debit Amt', 'Credit Amt']) + tb.rows.map(r => T('', [r.id, esc(r.name), r.dr, r.cr])).join('') + T('tot', ['', 'Total:', tb.dr, tb.cr])) +
        '<p class="note ' + (Math.abs(tb.dr - tb.cr) < 0.01 ? 'ok">Debits equal credits.' : 'bad">Debits and credits differ by ' + fmt(tb.dr - tb.cr) + '.') + '</p>';
    } else if (v === 'is') {
      const s = incomeStatement(b, P.a, asOf), L = (l) => l.map(x => T('', [esc(x.name), x.v])).join('');
      body = title('Income Statement', 'For the period from ' + both(P.a) + ' to ' + both(addDays(asOf, -1))) + table(head(['', 'Birr']) +
        T('sec', ['<b>Revenues</b>', '']) + L(s.inc) + T('sub', ['Total Revenues', s.rev]) +
        T('sec', ['<b>Cost of Sales</b>', '']) + L(s.cos) + T('sub', ['Total Cost of Sales', s.cs]) + T('tot', ['Gross Profit', s.gp]) +
        T('sec', ['<b>General and Administrative Expenses</b>', '']) + L(s.exp) + T('sub', ['Total Expenses', s.ex]) +
        T('tot', ['Net Profit before Tax', s.pbt]) + T('', ['Profit Tax (' + set().taxRate + '%)', s.tax]) + T('tot', ['Net Profit after Tax', s.pat]));
    } else if (v === 'bs') {
      const B = balanceSheet(b, asOf), L = l => l.map(x => T('', [esc(x.name), x.v])).join(''), ok = Math.abs(B.ta - B.tle) < 0.01;
      body = title('Balance Sheet', 'As of ' + both(addDays(asOf, -1))) + table(head(['', 'Birr']) +
        T('sec', ['<b>ASSETS</b>', '']) + T('sec', ['Current Assets', '']) + L(B.ca) + T('sub', ['Total Current Assets', B.tca]) +
        T('sec', ['Property and Equipment', '']) + L(B.fa) + (B.ad ? T('', ['Accumulated Depreciation', B.ad]) : '') + T('sub', ['Total Property and Equipment', B.tfa]) +
        T('tot', ['Total Assets', B.ta]) + T('sec', ['<b>LIABILITIES AND CAPITAL</b>', '']) + T('sec', ['Current Liabilities', '']) + L(B.cl) + T('sub', ['Total Current Liabilities', B.tcl]) +
        T('sec', ['Long-Term Liabilities', '']) + L(B.ll) + T('sub', ['Total Long-Term Liabilities', B.tll]) + T('sub', ['Total Liabilities', B.tl]) +
        T('sec', ['Capital', '']) + L(B.eq) + T('sub', ['Total Capital', B.teq]) + T('tot', ['Total Liabilities and Capital', B.tle])) +
        '<p class="note ' + (ok ? 'ok">Balanced.' : 'bad">Not balanced by ' + fmt(B.ta - B.tle) + '.') + '</p>' + (FIN.opening ? '' : '<p class="note warn">Enter the starting amounts under Balance sheet so capital and fixed assets are complete.</p>');
    } else if (v === 'notes') body = notesHtml(asOf);
    else if (v === 'export') body = exportHtml(b, P, asOf);
    else body = settingsHtml();
    if (/journal|ledger|tb|is|bs|notes/.test(v)) body += '<div class="row"><button class="btn ghost" data-bk="print">Print</button><button class="btn ghost" data-bk="xlsx">Excel</button></div>';
    return h + '<div class="card bkcard" id="bkReport">' + body + '</div>';
  }
  function notesHtml(asOf) {
    const F = fixedAssets(asOf), cost = F.rows.reduce((s, r) => s + r.cost + r.add, 0);
    return title('Notes to the Financial Statements', 'As of ' + both(addDays(asOf, -1))) +
      '<h4>1. Basis of preparation</h4><p>The statements are prepared under generally accepted accounting principles (GAAP) on the historical cost convention. They are built by the hotel apps from the payments, costs and corrections recorded in them. Income is recorded when it is received.</p>' +
      '<h4>2. Accounting policies</h4><p>a) Fixed assets are stated at cost less accumulated depreciation. Depreciation uses the pooling (reducing balance) method, except buildings, which use the straight-line method. Yearly rates: buildings 5%, computers and office equipment 20%, plant and machinery 20%, motor vehicles 20%, furniture and other fixed assets 15%.</p>' +
      '<p>b) Guest supplies, linen, laundry, minibar and room items are charged to cost of sales when they are bought.</p><p>c) Sales are stated net of VAT (15%). VAT on purchases with a receipt is held as VAT receivable.</p>' +
      '<p>d) Profit tax is estimated at ' + set().taxRate + '% of the profit of each fiscal year (Hamle to Sene).</p><p>e) Book 1 holds the receipted transactions, the first bank account and the first Telebirr. Book 2 holds the second bank account and the second Telebirr. Cash without a receipt is kept in Book ' + (set().cashBook === 1 ? '1' : '2') + '.</p>' +
      '<h4>3. Property and equipment</h4>' + (F.rows.length ? table(head(['Class', 'Rate', 'Cost', 'Additions', 'Closing Cost']) + F.rows.map(r => T('', [esc(r.name) + (r.method === 'sl' ? ' (straight line)' : ''), Math.round(r.rate * 100) + '%', r.cost, r.add, r2(r.cost + r.add)])).join('') +
        T('tot', ['Total', '', '', '', r2(cost)]) + T('', ['Accumulated depreciation', '', '', '', -F.dep]) + T('tot', ['Net book value', '', '', '', r2(cost - F.dep)])) +
        '<p class="sub">Each asset is placed in its class by its name in the starting amounts, for example "Generator, 120000" goes to plant and machinery.</p>' : '<p class="note plain">No fixed assets entered.</p>');
  }
  function exportHtml(b, P, asOf) {
    const snaps = ((FIN && FIN.snapshots) || []).slice().reverse();
    return '<h3>Excel</h3><p class="sub">All reports for ' + esc(P.label) + ' in one workbook: journal, general ledger, trial balance, income statement, balance sheet, notes and the chart of accounts.</p><div class="stack"><button class="btn" data-bk="xlsx">Download the Excel workbook</button></div>' +
      '<h3>Peachtree (Sage 50)</h3><p class="sub">Two files to import: first the chart of accounts, then the general journal. In Peachtree: File, Select Import/Export, General Ledger. Import "Chart of Accounts" with the first file, then "General Journal" with the second. Dates are in month/day/year; debits are positive and credits negative.</p>' +
      '<div class="stack"><button class="btn ghost" data-bk="ptcoa">Chart of accounts (CSV)</button><button class="btn ghost" data-bk="ptgj">General journal for ' + esc(P.label) + ' (CSV)</button></div>' +
      '<h3>Backups of the statements</h3><p class="sub">A copy of the trial balance, income statement and balance sheet of all books is kept here at the end of each month by itself. You can also keep one now. Copies stay even if amounts are changed later.</p>' +
      '<div class="stack"><button class="btn ghost" data-bk="snap">Keep a copy now</button><button class="btn ghost" data-bk="json">Download the full finance backup (file)</button></div>' +
      (snaps.length ? snaps.map(s => '<div class="swap"><span>' + esc(s.label) + '<small class="sub" style="display:block">Kept ' + ethShort(D(s.at)) + ' by ' + esc(s.by) + '</small></span><button class="btn ghost" data-bk="snapx" data-id="' + esc(s.id) + '">Excel</button></div>').join('') : '<p class="note plain">No copies yet.</p>');
  }
  function settingsHtml() {
    const s = set();
    return '<form id="bkSetForm" novalidate><div class="err" role="alert" hidden></div><label class="f">Hotel name on the reports<input id="bs_name" maxlength="80" value="' + esc(s.name) + '"></label>' +
      '<label class="f">TIN<input id="bs_tin" maxlength="20" inputmode="numeric" value="' + esc(s.tin) + '"></label>' +
      '<p class="flab">Cash without a receipt goes to</p><div class="seg" role="radiogroup" aria-label="Cash without a receipt"><label><input type="radio" name="bs_cash" value="1"' + (s.cashBook === 1 ? ' checked' : '') + '><span>Book 1</span></label><label><input type="radio" name="bs_cash" value="2"' + (s.cashBook !== 1 ? ' checked' : '') + '><span>Book 2</span></label></div>' +
      '<label class="f">Profit tax rate, %<input id="bs_tax" inputmode="decimal" value="' + s.taxRate + '"><small>30% for companies; change it if your rate is different.</small></label><button class="btn wide" type="submit">Save</button></form>';
  }

  /* ---------- Excel, Peachtree, backups ---------- */
  function sheetsFor(b, P, asOf) {
    const n = v => r2(v), tb = trialBalance(b, asOf), s = incomeStatement(b, P.a, asOf), B = balanceSheet(b, asOf), G = generalLedger(b, P.a, asOf), E = ledger(b, asOf).filter(e => e.at >= P.a);
    const hdr = rep => [[set().name || 'The hotel'], [rep], [bookName(b)], []];
    const J = hdr('General Journal, ' + P.label).concat([['Date', 'Ethiopian date', 'Reference', 'Jrnl', 'Account ID', 'Account', 'Description', 'Debit Amt', 'Credit Amt']]);
    E.forEach(e => e.lines.forEach(l => J.push([iso(e.at), ethShort(e.at), e.ref, e.jrnl, l.acct, ACC[l.acct].name, e.desc, n(l.dr), n(l.cr)])));
    const GL = hdr('General Ledger, ' + P.label).concat([['Account ID', 'Account', 'Date', 'Reference', 'Jrnl', 'Trans Description', 'Debit Amt', 'Credit Amt', 'Balance']]);
    G.forEach(g => { GL.push([g.id, g.name, '', '', '', 'Beginning Balance', '', '', n(g.beg)]); g.lines.forEach(l => GL.push(['', '', iso(l.at), l.ref, l.jrnl, l.desc, n(l.dr), n(l.cr), n(l.bal)])); GL.push(['', '', '', '', '', 'Current Period Change', g.dr, g.cr, n(g.dr - g.cr)]); GL.push(['', '', '', '', '', 'Ending Balance', '', '', n(g.end)]); });
    const TB = hdr('Trial Balance as of ' + iso(addDays(asOf, -1))).concat([['Account ID', 'Account Description', 'Debit Amt', 'Credit Amt']], tb.rows.map(r => [r.id, r.name, n(r.dr), n(r.cr)]), [['', 'Total', tb.dr, tb.cr]]);
    const IS = hdr('Income Statement, ' + P.label).concat([['', 'Birr']], [['Revenues']], s.inc.map(x => [x.name, x.v]), [['Total Revenues', s.rev], ['Cost of Sales']], s.cos.map(x => [x.name, x.v]),
      [['Total Cost of Sales', s.cs], ['Gross Profit', s.gp], ['General and Administrative Expenses']], s.exp.map(x => [x.name, x.v]), [['Total Expenses', s.ex], ['Net Profit before Tax', s.pbt], ['Profit Tax', s.tax], ['Net Profit after Tax', s.pat]]);
    const BS = hdr('Balance Sheet as of ' + iso(addDays(asOf, -1))).concat([['', 'Birr']], [['Current Assets']], B.ca.map(x => [x.name, x.v]), [['Total Current Assets', B.tca], ['Property and Equipment']], B.fa.map(x => [x.name, x.v]),
      [['Accumulated Depreciation', B.ad], ['Total Property and Equipment', B.tfa], ['Total Assets', B.ta], ['Current Liabilities']], B.cl.map(x => [x.name, x.v]), [['Total Current Liabilities', B.tcl], ['Long-Term Liabilities']], B.ll.map(x => [x.name, x.v]),
      [['Total Liabilities', B.tl], ['Capital']], B.eq.map(x => [x.name, x.v]), [['Total Capital', B.teq], ['Total Liabilities and Capital', B.tle]]);
    const F = fixedAssets(asOf), FAS = hdr('Fixed asset schedule').concat([['Class', 'Rate', 'Cost', 'Additions', 'Closing cost']], F.rows.map(r => [r.name, r.rate, r.cost, r.add, n(r.cost + r.add)]), [['Accumulated depreciation', '', '', '', -F.dep]]);
    const C = [['Account ID', 'Account Description', 'Account Type']].concat(COA.map(a => [a[0], a[1], a[2]]));
    return [{ name: 'Journal', rows: J }, { name: 'General Ledger', rows: GL }, { name: 'Trial Balance', rows: TB }, { name: 'Income Statement', rows: IS }, { name: 'Balance Sheet', rows: BS }, { name: 'Fixed Assets', rows: FAS }, { name: 'Chart of Accounts', rows: C }];
  }
  async function save(blob, name) {
    const C = window.Capacitor, Pl = C && C.Plugins;
    try {
      if (C && C.isNativePlatform && C.isNativePlatform() && Pl && Pl.Filesystem && Pl.Share) {
        const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
        const w = await Pl.Filesystem.writeFile({ path: name, data: b64, directory: 'CACHE' }); await Pl.Share.share({ title: name, files: [w.uri] }); return;
      }
      const f = new File([blob], name, { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  const csv = rows => new Blob(['\ufeff' + rows.map(r => r.map(v => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n')], { type: 'text/csv' });
  function peachtreeJournal(b, P, asOf) {
    const rows = [['Date', 'Reference', 'Number of Distributions', 'G/L Account', 'Description', 'Amount']];
    ledger(b, asOf).filter(e => e.at >= P.a).forEach(e => e.lines.forEach(l => rows.push([greg(e.at), String(e.ref).slice(0, 20), e.lines.length, l.acct, String(e.desc).slice(0, 30), r2(l.dr - l.cr).toFixed(2)])));
    return csv(rows);
  }
  function snapshot(label) {
    const t = now(), P = period('m', addDays(mStart(ethKey(t)), -1)), out = { id: 'K-' + Date.now(), at: t, by: S.user ? S.user.name : '', label: label || mName(ethKey(P.a)), from: P.a, asOf: P.b, books: {} };
    if (label) { out.from = mStart(ethKey(t)); out.asOf = addDays(dayStart(t), 1); }
    ['1', '2', 'both'].forEach(b => { const tb = trialBalance(b, out.asOf), s = incomeStatement(b, out.from, out.asOf), B = balanceSheet(b, out.asOf);
      out.books[b] = { tb: tb.rows.map(r => [r.id, r.name, r.dr, r.cr]), is: [['Revenues', s.rev], ['Cost of Sales', s.cs], ['Gross Profit', s.gp], ['Expenses', s.ex], ['Profit before Tax', s.pbt], ['Profit Tax', s.tax], ['Profit after Tax', s.pat]],
        bs: [['Total Current Assets', B.tca], ['Property and Equipment, net', B.tfa], ['Total Assets', B.ta], ['Total Liabilities', B.tl], ['Total Capital', B.teq], ['Total Liabilities and Capital', B.tle]] }; });
    return out;
  }
  async function keep(snap) {
    return editSide('finance', d => { d.snapshots = (d.snapshots || []).concat([snap]).slice(-36); sideLog(d, 'Kept a copy of the statements: ' + snap.label); });
  }
  let autoDone = false;
  function autoBackup() {
    if (autoDone || window.PRACTICE || !FIN || !(isOwner() || isFin())) return; autoDone = true;
    const last = mName(ethKey(addDays(mStart(ethKey(now())), -1)));
    if (!(FIN.opening || allIncome().length || allExpenses().length)) return;
    if ((FIN.snapshots || []).some(s => s.label === last)) return;
    setTimeout(() => { keep(snapshot()).then(r => { if (r && r.ok) toast('A copy of last month’s statements was kept.'); }); }, 1500);
  }
  function printReport() {
    const el = document.getElementById('bkReport'); if (!el) return;
    const html = '<!doctype html><html><head><meta charset="utf-8"><title>Report</title><style>body{font:12px/1.4 Arial,sans-serif;margin:16mm}table{border-collapse:collapse;width:100%}td,th{padding:3px 6px;border-bottom:1px solid #ddd;text-align:left}.n{text-align:right;white-space:nowrap}.tot td{font-weight:700;border-top:1px solid #000}.sub td{font-weight:600}.acct td{font-weight:700;padding-top:10px}.bkhead{text-align:center;margin-bottom:12px}.bkhead b,.bkhead span{display:block}button,.row,.note{display:none}</style></head><body>' + el.innerHTML + '</body></html>';
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; document.body.appendChild(f);
    f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close();
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* printing not available */ } setTimeout(() => f.remove(), 60000); }, 300);
  }
  function curP() { const t = now(), P = period(S.fper || 'm', S.fat || t); return { P: P, asOf: P.b > t ? addDays(dayStart(t), 1) : P.b, b: S.bkBook || '1' }; }
  const fname = (k, P, b) => 'hotel-' + k + '-' + String(P.label).replace(/[^\w]+/g, '-').toLowerCase() + '-book-' + b;

  document.addEventListener('change', e => {
    const t = e.target; if (!t) return;
    if (t.name === 'bk_book') { S.bkBook = t.value; render(); }
    else if (t.id === 'bk_view') { S.bkView = t.value; render(); }
    else if (t.id === 'bk_j') { S.bkJ = t.value; render(); }
    else if (t.id === 'bk_day') { S.bkDay = t.value ? new Date(t.value + 'T12:00:00') : null; render(); }
  });
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-bk]'); if (!el) return;
    const k = el.dataset.bk, c = curP();
    try {
      if (k === 'print') printReport();
      else if (k === 'xlsx') await save(XLSX_LITE.book(sheetsFor(c.b, c.P, c.asOf)), fname('books', c.P, c.b) + '.xlsx');
      else if (k === 'ptcoa') await save(csv([['Account ID', 'Account Description', 'Account Type', 'Inactive']].concat(COA.map(a => [a[0], a[1], a[2], 'FALSE']))), 'peachtree-chart-of-accounts.csv');
      else if (k === 'ptgj') await save(peachtreeJournal(c.b, c.P, c.asOf), 'peachtree-' + fname('general-journal', c.P, c.b) + '.csv');
      else if (k === 'json') await save(new Blob([JSON.stringify({ kind: 'hotel-finance-backup', at: now(), finance: FIN, expenses: allExpenses(), income: allIncome().map(x => ({ at: x.at, amount: x.amount, method: x.method, receipt: x.receipt, ref: x.p && x.p.id })) })], { type: 'application/json' }), 'hotel-finance-backup-' + iso(now()) + '.json');
      else if (k === 'snap') { const r = await keep(snapshot('Copy of ' + ethShort(now()) + ' ' + fmtTime(now()))); toast(r.ok ? 'A copy was kept.' : 'That did not save. Try again.'); render(); }
      else if (k === 'snapx') { const s = ((FIN && FIN.snapshots) || []).find(x => x.id === el.dataset.id); if (!s) return;
        const sh = []; ['1', '2', 'both'].forEach(b => { const x = s.books[b]; if (!x) return; const lab = b === 'both' ? 'Both' : 'Book ' + b;
          sh.push({ name: lab + ' trial balance', rows: [[s.label, 'Kept ' + iso(s.at) + ' by ' + s.by], [], ['Account ID', 'Account Description', 'Debit Amt', 'Credit Amt']].concat(x.tb) });
          sh.push({ name: lab + ' statements', rows: [[s.label], [], ['Income statement', 'Birr']].concat(x.is, [[], ['Balance sheet', 'Birr']], x.bs) }); });
        await save(XLSX_LITE.book(sh), 'hotel-statements-copy-' + String(s.label).replace(/[^\w]+/g, '-').toLowerCase() + '.xlsx'); }
    } catch (err) { toast('That did not work. Try again.'); }
  });
  document.addEventListener('submit', async e => {
    if (!e.target || e.target.id !== 'bkSetForm') return; e.preventDefault(); e.stopImmediatePropagation();
    const err = e.target.querySelector('.err'), tax = Number(String($('#bs_tax').value).replace(',', '.'));
    if (!(tax >= 0 && tax <= 60)) { err.hidden = false; err.textContent = 'Enter a profit tax rate between 0 and 60.'; return; }
    const v = { name: $('#bs_name').value.trim(), tin: $('#bs_tin').value.trim(), cashBook: radioVal('bs_cash') === '1' ? 1 : 2, taxRate: tax };
    const r = await editSide('finance', d => { d.settings = Object.assign({}, d.settings || {}, v); sideLog(d, 'Changed the book settings'); });
    if (!r.ok) { err.hidden = false; err.textContent = 'That did not save. Try again.'; return; }
    toast('Saved.'); render();
  }, true);

  window.HBooks = { view: view, ledger: ledger, trialBalance: trialBalance, incomeStatement: incomeStatement, balanceSheet: balanceSheet, generalLedger: generalLedger, sheetsFor: sheetsFor, COA: COA, snapshot: snapshot };
})();
