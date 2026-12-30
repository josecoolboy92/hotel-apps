/* Sheets and covers: which types there are, and what one room needs. Shared by Reception and the management app. */
(function () {
  'use strict';
  const ITEMS = [['sheet_s', 'Single sheets'], ['sheet_q', 'Queen sheets'], ['sheet_k', 'King sheets'], ['dcover', 'Duvet covers'], ['duvet', 'Duvets'], ['pcover', 'Pillow covers'], ['towel', 'Towels']];
  const SET0 = { sheet: 2, dcover: 1, pcover: 2, towel: 2 };
  const set = s => { const o = Object.assign({}, SET0, (s && s.linenSet) || {}); return o; };
  /* twin rooms have two single beds, suites a king bed, all others a queen bed */
  function need(type, s) { const x = set(s), tw = /^twin/.test(type), n = tw ? 2 : 1, o = {}; o[tw ? 'sheet_s' : /^suite/.test(type) ? 'sheet_k' : 'sheet_q'] = x.sheet * n; ['dcover', 'pcover', 'towel'].forEach(k => { if (x[k]) o[k] = x[k] * n; }); return o; }
  const add = (a, b) => { Object.keys(b || {}).forEach(k => { a[k] = (a[k] || 0) + (Number(b[k]) || 0); }); return a; };
  const sheets = o => ['sheet_s', 'sheet_q', 'sheet_k'].reduce((n, k) => n + ((o || {})[k] || 0), 0);
  const text = (o, t) => ITEMS.filter(i => (o || {})[i[0]]).map(i => o[i[0]] + ' ' + (t ? t(i[1]) : i[1].toLowerCase())).join(', ');
  window.HLinen = { ITEMS: ITEMS, SET0: SET0, set: set, need: need, add: add, sheets: sheets, text: text };
})();
