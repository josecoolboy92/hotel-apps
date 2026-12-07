/* Laundry Manager 2.0
   Works offline: every phone keeps a working copy and sends its changes when there is internet.
   The newest change to a ticket wins. The admin phone sees all shops; a shop phone sees its own shop. */
(function () {
  'use strict';
  const SB = 'https://eyfzimqzvvoijemoabdi.supabase.co', SBK = 'sb_publishable_U8goWKWOUK6CpQF7kGjS_g_x7GBlgmP';
  const VERSION = '2.0.1';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const U = s => '<span data-notr>' + esc(s) + '</span>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = v => { const x = Number(String(v == null ? '' : v).replace(/[, ]/g, '')); return Number.isFinite(x) ? x : NaN; };
  const r2 = n => Math.round(n * 100) / 100;
  const sum = (a, f) => a.reduce((x, y) => x + (f ? f(y) : y), 0);
  const T8 = () => I18N.t.bind(I18N);
  const tr = s => (window.I18N ? I18N.t(s) : s);
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) { /* fine */ } } };
  const { today, addDays, daysBetween, ymdOf, both, short } = D8;

  /* ---------------- icons ---------------- */
  const I = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  const IC = {
    new: I('<path d="M12 5v14M5 12h14"/>'), list: I('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
    cal: I('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'), stock: I('<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>'),
    cash: I('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'), price: I('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
    more: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    msg: I('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'), x: I('<path d="M18 6 6 18M6 6l12 12"/>'), dl: I('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>')
  };

  /* ---------------- local data ---------------- */
  let AUTH = LS.get('lx_auth', null);
  let DB = LS.get('lx_db', null) || { rows: {}, last: 0, dirty: {}, owner: null };
  if (!DB.rows) DB = { rows: {}, last: 0, dirty: {}, owner: null };
  let T = [], EXP = [], PR = [], GAPS = {}, SET = {}, DK = null, GC = null; // GC: missing numbers, worked out once per change
  const SET0 = { stores: Array.from({ length: 8 }, (_, i) => 'Shop ' + (i + 1)), n: 8, cur: 'birr', dd: 2, gapDays: 2, oldDays: 120 };
  let PREF = Object.assign({ cal: 'eu', msgLang: 'am' }, LS.get('lx_pref', {}));
  window.CAL_FIRST = PREF.cal;
  let saveFail = false;
  function persist() { saveFail = !LS.set('lx_db', DB); }
  function rebuild() {
    const R = DB.rows; T = []; EXP = []; PR = []; GAPS = {}; let s = null;
    for (const k in R) { const r = R[k]; if (r.deleted) continue;
      if (r.kind === 'ticket') T.push(r.data); else if (r.kind === 'expense') EXP.push(r.data); else if (r.kind === 'price') PR.push(r.data);
      else if (r.kind === 'gap') GAPS[r.id] = r.data; else if (r.kind === 'setting' && r.id === 'main') s = r.data; }
    SET = Object.assign({}, SET0, s || {});
    if (!Array.isArray(SET.stores) || !SET.stores.length) SET.stores = SET0.stores.slice();
    SET.stores = SET0.stores.map((d, i) => (typeof SET.stores[i] === 'string' && SET.stores[i].trim()) ? SET.stores[i].trim().slice(0, 40) : d);
    SET.n = Math.max(1, Math.min(8, Math.round(num(SET.n)) || 8));
    PR.sort((a, b) => a.name.localeCompare(b.name)); DK = null; GC = null;
  }
  rebuild();
  let lastU = 0;
  function put(kind, id, data, store, deleted) {
    const key = kind + ':' + id, old = DB.rows[key];
    let u = Date.now(); if (old && u <= old.u) u = old.u + 1; if (u <= lastU) u = lastU + 1; lastU = u;
    DB.rows[key] = { kind, id, store: store == null ? null : store, data, u, deleted: !!deleted };
    DB.dirty[key] = 1; persist(); rebuild(); Sync.soon();
  }
  const saveTicket = t => put('ticket', t.id, t, t.s);
  const isAdmin = () => AUTH && AUTH.role === 'admin';
  const myStore = () => (AUTH && AUTH.role === 'shop' ? AUTH.store : null);
  const shopIdx = () => Array.from({ length: SET.n }, (_, i) => i).filter(i => myStore() == null || i === myStore());
  const shopName = i => SET.stores[i] || 'Shop ' + (i + 1);
  const money = n => (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }) + (SET.cur ? ' ' + SET.cur : '');

  /* ---------------- tickets ---------------- */
  const itemsTot = t => t.bulk ? (num(t.bulk.a) || 0) : sum(t.it || [], i => (num(i.q) || 0) * (num(i.p) || 0));
  const tot = t => itemsTot(t) + (t.pen ? num(t.pen.a) || 0 : 0);
  const pcs = t => t.bulk ? (num(t.bulk.q) || 0) : sum(t.it || [], i => num(i.q) || 0);
  const paid = t => sum(t.pay || [], p => num(p.a) || 0);
  const bal = t => r2(tot(t) - paid(t));
  const dueOf = t => t.rw ? t.rw.due : t.due;
  const stt = t => t.vd ? 'void' : t.rw ? 'rewash' : t.tout ? 'out' : t.twash ? 'ready' : 'wash';
  const LB = { wash: 'At wash', ready: 'Ready', rewash: 'Rewash', out: 'Delivered', void: 'Voided' };
  const pst = t => bal(t) <= 0.005 ? 'full' : paid(t) > 0 ? 'part' : 'none';
  const nv = no => parseInt(String(no || '').replace(/\D/g, ''), 10);
  const visT = () => T.filter(t => myStore() == null || t.s === myStore());
  const live = () => visT().filter(t => !t.vd);
  const readyAt = t => t.twash || t.tin;
  const isOld = t => !t.vd && !t.tout && Date.now() - readyAt(t) > SET.oldDays * 864e5;
  const lg = (t, a, v) => { if (!Array.isArray(t.lg)) t.lg = []; t.lg.push({ t: Date.now(), a, v: v == null ? '' : String(v), by: AUTH ? AUTH.name : '' }); if (t.lg.length > 60) t.lg.shift(); };
  function dupOf(store, no, exceptId) {
    const n = nv(no); if (!Number.isFinite(n)) return null;
    return T.find(t => t.s === store && t.id !== exceptId && !t.vd && nv(t.no) === n) || null;
  }
  /* Next number for a shop: one more than the ticket registered most recently, keeping its zeros. */
  function nextNo(store) {
    const L = T.filter(t => t.s === store && !t.op && Number.isFinite(nv(t.no))).sort((a, b) => b.tin - a.tin);
    if (!L.length) return '';
    const last = L[0].no, w = /^0/.test(last) ? last.length : 0;
    let n = nv(last) + 1;
    for (let k = 0; k < 200 && dupOf(store, String(n)); k++) n++;
    return w ? String(n).padStart(w, '0') : String(n);
  }
  /* Numbers that were skipped: a higher number was registered more than SET.gapDays days ago, but this one never was. */
  function gapsFor(store) {
    const used = new Map(); T.forEach(t => { if (t.s === store) { const n = nv(t.no); if (Number.isFinite(n)) { const o = used.get(n); if (!o || t.tin < o) used.set(n, t.tin); } } });
    const since = Date.now() - 120 * 864e5, cut = Date.now() - SET.gapDays * 864e5;
    const recent = T.filter(t => t.s === store && !t.op && t.tin >= since && Number.isFinite(nv(t.no))).map(t => nv(t.no));
    if (recent.length < 2) return [];
    const ns = [...new Set(recent)].sort((a, b) => a - b), out = [];
    for (let i = 0; i < ns.length - 1; i++) {
      const a = ns[i], b = ns[i + 1]; if (b - a <= 1) continue;
      if ((used.get(b) || 0) > cut) continue;
      if (b - a > 30) { out.push({ id: store + '-j' + a + '-' + b, store, no: (a + 1) + '–' + (b - 1), jump: true, since: used.get(b) }); continue; }
      for (let n = a + 1; n < b; n++) if (!used.has(n)) out.push({ id: store + '-' + n, store, no: String(n), since: used.get(b) });
    }
    return out;
  }
  function gapState(g) { const x = GAPS[g.id]; if (!x || !x.reason) return 'open'; if (x.ok) return 'ok'; if (x.rej && x.rej.t > x.t) return 'rejected'; return 'waiting'; }
  function allGaps() { const k = (myStore() == null ? 'a' : myStore()) + ':' + SET.gapDays; if (!GC || GC.k !== k || GC.day !== today()) GC = { k, day: today(), v: shopIdx().flatMap(gapsFor).map(g => Object.assign(g, { st: gapState(g), x: GAPS[g.id] || null })) }; return GC.v; }

  /* ---------------- sync ---------------- */
  async function rpc(fn, args, ms) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms || 25000);
    try {
      const r = await fetch(SB + '/rest/v1/rpc/' + fn, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', apikey: SBK }, body: JSON.stringify(args || {}) });
      if (!r.ok) throw new Error('server ' + r.status);
      return await r.json();
    } finally { clearTimeout(to); }
  }
  const Sync = {
    busy: false, again: false, timer: null, state: 'idle', err: '',
    soon() { clearTimeout(this.timer); this.timer = setTimeout(() => this.run(), 900); pill(); },
    dirtyCount() { return Object.keys(DB.dirty).length; },
    async run(force) {
      if (!AUTH) return;
      if (this.state === 'auth' && !force) return; // a wrong PIN is not retried by itself, so the account is not locked
      if (this.busy) { this.again = true; return; }
      if (!navigator.onLine) { this.state = 'offline'; pill(); return; }
      this.busy = true; this.state = 'busy'; pill();
      try {
        await this.push(); await this.pull();
        if (isAdmin()) await Migrate.check();
        this.state = 'ok'; this.err = '';
      } catch (e) { this.state = e && e.auth ? 'auth' : 'offline'; this.err = String(e && e.message || e); }
      this.busy = false; pill();
      if (this.again) { this.again = false; this.soon(); }
    },
    async push() {
      let keys = Object.keys(DB.dirty);
      while (keys.length) {
        const part = keys.slice(0, 300), sent = {};
        const rows = part.map(k => { const r = DB.rows[k]; if (!r) return null; sent[k] = r.u; return { kind: r.kind, id: r.id, store: r.store, data: r.data, u: r.u, deleted: r.deleted }; }).filter(Boolean);
        const res = await rpc('lx_push', { p_user: AUTH.user, p_pin: AUTH.pin, p_rows: rows });
        if (!res || !res.ok) { const e = new Error(res && res.error || 'push'); e.auth = res && /wrong|locked|unknown/.test(res.error || ''); throw e; }
        part.forEach(k => { if (!DB.rows[k] || DB.rows[k].u === sent[k]) delete DB.dirty[k]; });
        persist(); keys = Object.keys(DB.dirty).filter(k => part.indexOf(k) < 0);
      }
    },
    async pull() {
      let more = true, got = 0, guard = 0;
      while (more && guard++ < 40) {
        const res = await rpc('lx_pull', { p_user: AUTH.user, p_pin: AUTH.pin, p_since: DB.last || 0 }, 40000);
        if (!res || !res.ok) { const e = new Error(res && res.error || 'pull'); e.auth = res && /wrong|locked|unknown/.test(res.error || ''); throw e; }
        (res.rows || []).forEach(x => {
          const key = x.kind + ':' + x.id, loc = DB.rows[key];
          if (loc && DB.dirty[key] && loc.u > x.u) return;
          DB.rows[key] = { kind: x.kind, id: x.id, store: x.store, data: x.data, u: x.u, deleted: x.deleted };
          delete DB.dirty[key]; got++;
        });
        DB.last = Math.max(DB.last || 0, res.last || 0); more = !!res.more;
        if (res.me && res.me.name && AUTH.name !== res.me.name) { AUTH.name = res.me.name; LS.set('lx_auth', AUTH); }
      }
      persist();
      if (got) { rebuild(); softRender(); }
    }
  };
  setInterval(() => { if (AUTH && !document.hidden) Sync.run(); }, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && AUTH) Sync.run(); });
  window.addEventListener('online', () => Sync.run());
  window.addEventListener('offline', () => { Sync.state = 'offline'; pill(); });
  function pill() {
    const p = $('#sync'); if (!p) return;
    const n = Sync.dirtyCount();
    let cls = 'ok', txt = 'Synced';
    if (Sync.state === 'auth') { cls = 'bad'; txt = tr('Sign in again'); }
    else if (!navigator.onLine || Sync.state === 'offline') { cls = 'warn'; txt = tr('Offline') + (n ? ' · ' + n : ''); }
    else if (Sync.state === 'busy') { cls = ''; txt = tr('Syncing…'); }
    else if (n) { cls = 'warn'; txt = tr('Sending') + ' ' + n; }
    else txt = tr('Synced');
    p.className = 'pill ' + cls; p.innerHTML = '<span class="dot"></span><span>' + esc(txt) + '</span>';
    if (saveFail) { p.className = 'pill bad'; p.innerHTML = '<span class="dot"></span><span>' + esc(tr('Phone storage full')) + '</span>'; }
  }

  /* ---------------- the old app's data ---------------- */
  const Migrate = {
    at: 0, info: null,
    async check(force) {
      if (!isAdmin() || (!force && Date.now() - this.at < 60000)) return;
      this.at = Date.now();
      const st = await rpc('lx_migrate_status', { p_user: AUTH.user, p_pin: AUTH.pin });
      if (!st || !st.ok) return;
      this.info = st.list;
      if (st.list.some(x => !x.applied_at)) {
        const r = await rpc('lx_migrate_apply', { p_user: AUTH.user, p_pin: AUTH.pin }, 60000);
        if (r && r.ok) { toast(tr('Moved from the old app') + ': ' + r.new + ' ' + tr('new tickets') + (r.updated ? ', ' + r.updated + ' ' + tr('updated') : ''), 5000); await Sync.pull(); const s2 = await rpc('lx_migrate_status', { p_user: AUTH.user, p_pin: AUTH.pin }); if (s2 && s2.ok) this.info = s2.list; }
      }
    }
  };
  /* A backup or data file from the old app, merged on this phone (newest wins) */
  function importOld(txt) {
    let o; try { o = JSON.parse(txt); } catch (e) { return toast(tr('This is not a laundry data file.')); }
    const L = o && (o.tickets || (o.S && o.S.tickets));
    if (!Array.isArray(L)) return toast(tr('This is not a laundry data file.'));
    let a = 0, u = 0, bad = 0;
    L.forEach(x => {
      if (!x || typeof x.id !== 'string' || !/^[\w.-]{1,40}$/.test(x.id) || !Number.isInteger(x.s) || x.s < 0 || x.s > 7 || !Array.isArray(x.it) || x.no == null) { bad++; return; }
      if (myStore() != null && x.s !== myStore()) return;
      const key = 'ticket:' + x.id, cur = DB.rows[key], xu = x.u || x.tin || 1;
      if (cur && cur.u >= xu) return;
      const d = Object.assign({}, x); delete d.h; d.no = String(d.no);
      DB.rows[key] = { kind: 'ticket', id: x.id, store: x.s, data: d, u: xu, deleted: false }; DB.dirty[key] = 1; cur ? u++ : a++;
    });
    if (isAdmin() && Array.isArray(o.stores) && !DB.rows['setting:main']) put('setting', 'main', Object.assign({}, SET, { stores: o.stores.map(String) }), null);
    persist(); rebuild(); Sync.soon(); render();
    toast(a + ' ' + tr('new') + ', ' + u + ' ' + tr('updated') + (bad ? ', ' + bad + ' ' + tr('could not be read') : ''), 5000);
  }

  /* ---------------- UI state ---------------- */
  let tab = 'new', sheet = null;
  const blank = () => ({ s: myStore() != null ? myStore() : 0, no: '', noAuto: true, c: '', ph: '', mode: PREF.mode || 'count', bq: '', ba: '', it: [{ d: '', q: 1, p: '' }], sv: '', star: false, nt: '', pre: '', py: '', pb: '', due: addDays(today(), SET.dd), kind: 'new', st: 'wash' });
  let F = blank();
  const L = { q: '', st: 'active', s: 'all', d1: '', d2: '', pay: '', sp: '', open: null, panel: '', more: false };
  let CM = { k: null, sel: today() }, CASH = { k: null }, SFILT = 'all';

  /* ---------------- rendering ---------------- */
  function toast(s, ms) { const e = $('#toast'); e.textContent = s; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), ms || 2600); }
  const TABS = () => [['new', 'New', IC.new], ['list', 'Tickets', IC.list], ['cal', 'Calendar', IC.cal], ['stock', 'Stock', IC.stock], ['cash', 'Cash', IC.cash], ['prices', 'Prices', IC.price], ['more', 'More', IC.more]];
  function navBadges() {
    const g = allGaps(), b = {};
    const gapN = isAdmin() ? g.filter(x => x.st === 'waiting').length : g.filter(x => x.st === 'open' || x.st === 'rejected').length;
    const oldN = live().filter(t => isOld(t) && !t.pen).length;
    if (gapN + (isAdmin() ? oldN : 0)) b.stock = gapN + (isAdmin() ? oldN : 0);
    const oldP = PR.filter(p => Date.now() - (p.t || 0) > 180 * 864e5).length; if (isAdmin() && oldP) b.prices = oldP;
    return b;
  }
  function renderNav() {
    const b = navBadges();
    $('#navIn').innerHTML = TABS().map(x => '<button type="button" data-tab="' + x[0] + '"' + (tab === x[0] ? ' aria-current="page"' : '') + '>' + x[2] + '<span>' + esc(I18N.lang === 'am' && x[0] === 'cal' ? 'ቀናት' : x[1]) + '</span>' + (b[x[0]] ? '<span class="badge">' + b[x[0]] + '</span>' : '') + '</button>').join('');
  }
  function renderBar() {
    if (!AUTH) { $('#bar').innerHTML = ''; return; }
    const td = today(), A = live().filter(t => !t.tout && dueOf(t)), P = A.filter(t => dueOf(t) === td), O = A.filter(t => dueOf(t) < td), rd = P.filter(t => stt(t) === 'ready').length;
    const g = allGaps(), mine = g.filter(x => x.st === 'open' || x.st === 'rejected');
    let h = '<button type="button" class="note ' + (O.length ? 'bad' : 'info') + '" data-a="today" style="width:100%;text-align:left;border:0;cursor:pointer;margin:0">' +
      (P.length ? '<b>' + esc(tr('Today')) + ':</b> ' + P.length + ' ' + esc(tr('to deliver')) + ' · ' + rd + ' ' + esc(tr('ready')) : '<b>' + esc(tr('Today')) + ':</b> ' + esc(tr('nothing due'))) + (O.length ? ' · ⚠ ' + O.length + ' ' + esc(tr('overdue')) : '') + '</button>';
    if (!isAdmin() && mine.length) h += '<button type="button" class="note warn" data-a="gotogaps" style="width:100%;text-align:left;border:0;cursor:pointer;margin:6px 0 0">⚠ ' + mine.length + ' ' + esc(tr('missing ticket numbers need a reason')) + '</button>';
    if (saveFail) h += '<div class="note bad" style="margin:6px 0 0">' + esc(tr('This phone’s storage is full. Changes may not be kept.')) + '</div>';
    $('#bar').innerHTML = h;
  }
  function render() {
    if (!AUTH) return renderLogin();
    $('#top').hidden = false; $('#nav').hidden = false;
    $('#who').textContent = (isAdmin() ? tr('Admin') : shopName(myStore())) + (AUTH.name && !isAdmin() && AUTH.name !== shopName(myStore()) ? ' · ' + AUTH.name : '');
    $('#langTxt').textContent = I18N.lang === 'am' ? 'EN' : 'አማ';
    renderNav(); renderBar(); pill();
    const V = { new: vNew, list: vList, cal: vCal, stock: vStock, cash: vCash, prices: vPrices, more: vMore };
    const app = $('#app'); app.innerHTML = '<div class="fade">' + (V[tab] || vNew)() + '</div>';
    if (tab === 'new') { updTotal(); noHint(); }
    if (tab === 'list') renderListBody();
    if (sheet) renderSheet();
  }
  function softRender() {
    if (!AUTH) return;
    renderNav(); renderBar();
    const f = document.activeElement;
    if (sheet || tab === 'new' || L.open || (f && f.closest && f.closest('#app') && /^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName))) { if (tab === 'new') noHint(); return; }
    if (tab === 'list') renderListBody(); else render();
  }
  const shopSel = (attr, sel, any) => '<select ' + attr + '>' + (any ? '<option value="all"' + (sel === 'all' ? ' selected' : '') + '>' + esc(tr('All shops')) + '</option>' : '') + shopIdx().map(i => '<option value="' + i + '"' + (String(sel) === String(i) ? ' selected' : '') + '>' + esc(shopName(i)) + '</option>').join('') + '</select>';
  const dateField = (label, attr, val, help) => '<label class="f"><span class="l">' + esc(tr(label)) + '</span><input type="date" ' + attr + ' value="' + esc(val || '') + '"><span class="datee" data-et-for>' + (val ? esc(D8.etText(val, true) + ' · ' + D8.euText(val, true)) : '') + '</span>' + (help ? '<small>' + esc(tr(help)) + '</small>' : '') + '</label>';
  const BANKS = ['CBE', 'Awash', 'BOA', 'Hibret', 'Berhan', 'Dashen', 'Wegagen', 'Nib', 'Coopbank', 'Abay', 'Zemen', 'Oromia', 'Bunna', 'Enat', 'Lion', 'Global', 'Amhara', 'Addis', 'Siinqee', 'Other'];
  const PML = { cash: 'Cash', tele: 'Telebirr', bank: 'Bank' };
  const pmSel = (id, y, b) => '<div class="g2" style="margin-top:8px"><select id="' + id + 'y" data-pm aria-label="' + esc(tr('Payment method')) + '"><option value="">' + esc(tr('Payment method')) + '</option>' + Object.keys(PML).map(k => '<option value="' + k + '"' + (y === k ? ' selected' : '') + '>' + esc(tr(PML[k])) + '</option>').join('') + '</select>' +
    '<select id="' + id + 'b" aria-label="' + esc(tr('Which bank')) + '"' + (y === 'bank' ? '' : ' hidden') + '><option value="">' + esc(tr('Which bank')) + '</option>' + BANKS.map(k => '<option' + (b === k ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></div>';
  const pmRead = id => { const y = ($('#' + id + 'y') || {}).value || '', b = ($('#' + id + 'b') || {}).value || ''; return y ? (y === 'bank' && b ? { y, b } : { y }) : {}; };
  const pmTxt = t => [...new Set((t.pay || []).filter(p => p.y).map(p => tr(PML[p.y] || '') + (p.y === 'bank' && p.b ? ' ' + p.b : '')))].join(', ');

  /* ---------- New ticket ---------- */
  function priceOf(name) { const n = String(name || '').trim().toLowerCase(); const p = PR.find(x => x.name.toLowerCase() === n); return p ? p.price : null; }
  function vNew() {
    if (F.noAuto && !F.eid) F.no = nextNo(F.s);
    const ed = !!F.eid, ph = phInfo(F.ph);
    let h = '<h1>' + esc(tr(ed ? 'Edit ticket' : 'Receive clothes')) + '</h1><div class="card">';
    if (!ed) h += '<div class="seg" role="group" aria-label="' + esc(tr('Entry type')) + '"><button type="button" data-a="kind" data-v="new" aria-pressed="' + (F.kind !== 'open') + '">' + esc(tr('New clothes')) + '</button><button type="button" data-a="kind" data-v="open" aria-pressed="' + (F.kind === 'open') + '">' + esc(tr('Already in the shop')) + '</button></div>';
    if (F.kind === 'open' && !ed) h += '<label class="f"><span class="l">' + esc(tr('Where are they now?')) + '</span><select data-k="st"><option value="wash"' + (F.st !== 'ready' ? ' selected' : '') + '>' + esc(tr('At wash')) + '</option><option value="ready"' + (F.st === 'ready' ? ' selected' : '') + '>' + esc(tr('Ready in the shop')) + '</option></select></label>';
    if (myStore() == null) h += '<label class="f"><span class="l">' + esc(tr('Shop')) + '</span>' + shopSel('data-k="s"' + (ed ? ' disabled' : ''), F.s) + '</label>';
    h += '<label class="f"><span class="l">' + esc(tr('Ticket number')) + '</span><input id="fno" data-k="no" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="1234" value="' + esc(F.no) + '"><div class="hint" id="noHint" aria-live="polite"></div></label>';
    h += '<div class="g2"><label class="f"><span class="l">' + esc(tr('Customer')) + '</span><input data-k="c" autocomplete="off" maxlength="60" value="' + esc(F.c) + '"></label>' +
      '<label class="f"><span class="l">' + esc(tr('Phone')) + '</span><input data-k="ph" type="tel" inputmode="tel" autocomplete="off" maxlength="20" placeholder="09…" value="' + esc(F.ph) + '"></label></div><div class="hint info" id="phHint">' + (ph && !ed ? esc(tr('Returning customer')) + ': <b>' + esc(ph.last.c || '—') + '</b> · ' + ph.M.length + ' ' + esc(tr('tickets')) : '') + '</div>';
    h += '<h3>' + esc(tr('Clothes')) + '</h3><div class="seg" role="group" aria-label="' + esc(tr('How to enter the clothes')) + '"><button type="button" data-a="mode" data-v="count" aria-pressed="' + (F.mode === 'count') + '">' + esc(tr('Total only')) + '</button><button type="button" data-a="mode" data-v="items" aria-pressed="' + (F.mode === 'items') + '">' + esc(tr('Item by item')) + '</button></div>';
    if (F.mode === 'count') h += '<div class="g2"><label class="f"><span class="l">' + esc(tr('Number of clothes')) + '</span><input data-k="bq" inputmode="numeric" autocomplete="off" value="' + esc(F.bq) + '"></label><label class="f"><span class="l">' + esc(tr('Total price')) + '</span><input data-k="ba" inputmode="decimal" autocomplete="off" value="' + esc(F.ba) + '"></label></div>';
    else {
      h += '<datalist id="prl">' + PR.map(p => '<option value="' + esc(p.name) + '">').join('') + '</datalist>' + F.it.map((x, i) => '<div class="iitem"><input data-i="' + i + '" data-f="d" list="prl" autocomplete="off" placeholder="' + esc(tr('Shirt, suit…')) + '" aria-label="' + esc(tr('Item')) + '" value="' + esc(x.d) + '"><input data-i="' + i + '" data-f="q" inputmode="numeric" aria-label="' + esc(tr('How many')) + '" value="' + esc(x.q) + '"><input data-i="' + i + '" data-f="p" inputmode="decimal" aria-label="' + esc(tr('Price each')) + '" placeholder="' + esc(tr('Price')) + '" value="' + esc(x.p) + '"><button type="button" data-a="rmrow" data-i="' + i + '" aria-label="' + esc(tr('Remove')) + '">' + IC.x + '</button></div>').join('') +
        '<button class="btn ghost sm" type="button" data-a="addrow" style="margin-top:8px">+ ' + esc(tr('Add item')) + '</button>' + (PR.length ? '' : '<p class="sub">' + esc(tr('Tip: add your prices in the Prices tab, then the price fills in by itself.')) + '</p>');
    }
    h += '<h3>' + esc(tr('Delivery')) + '</h3><div class="seg" role="group" aria-label="' + esc(tr('Delivery speed')) + '">' + [['', 'Standard'], ['next', 'Next morning'], ['same', 'Same day']].map(o => '<button type="button" data-a="sv" data-v="' + o[0] + '" aria-pressed="' + (F.sv === o[0]) + '">' + esc(tr(o[1])) + '</button>').join('') + '</div>' +
      dateField('Delivery date', 'data-k="due"', F.due) +
      '<button class="btn ' + (F.star ? '' : 'ghost') + ' wide" type="button" data-a="star">' + (F.star ? '⭐ ' + esc(tr('Special attention')) : '☆ ' + esc(tr('Mark for special attention'))) + '</button>' +
      '<label class="f"><span class="l">' + esc(tr('Note (optional)')) + '</span><textarea data-k="nt" maxlength="200" rows="2" placeholder="' + esc(tr('e.g. delicate silk, stain on collar')) + '">' + esc(F.nt) + '</textarea></label>';
    if (!ed) h += '<label class="f"><span class="l">' + esc(tr(F.kind === 'open' ? 'Already paid (optional)' : 'Paid now (optional)')) + '</span><input data-k="pre" inputmode="decimal" autocomplete="off" value="' + esc(F.pre) + '"></label>' + pmSel('fp', F.py, F.pb);
    h += '<p class="big-total" id="ftot"></p><button class="btn wide" type="button" data-a="save">' + esc(tr(ed ? 'Save changes' : 'Save ticket')) + '</button>' + (ed ? '<button class="btn ghost wide" type="button" data-a="canedit">' + esc(tr('Cancel')) + '</button>' : '') + '</div>';
    return h;
  }
  function fTot() { return F.mode === 'count' ? (num(F.ba) || 0) : sum(F.it, i => (num(i.q) || 0) * (num(i.p) || 0)); }
  function fPcs() { return F.mode === 'count' ? (num(F.bq) || 0) : sum(F.it, i => num(i.q) || 0); }
  function updTotal() { const e = $('#ftot'); if (!e) return; const t = fTot(), p = num(F.pre) || 0; e.textContent = tr('Total') + ' ' + money(t) + ' · ' + fPcs() + ' ' + tr('pcs') + (p ? ' · ' + tr('Balance') + ' ' + money(t - p) : ''); }
  function noHint() {
    const e = $('#noHint'), inp = $('#fno'); if (!e || !inp) return;
    const v = F.no.trim(); inp.classList.remove('bad', 'good'); e.className = 'hint';
    if (!v) { const n = nextNo(F.s); e.className = 'hint info'; e.innerHTML = n ? esc(tr('Next number in this shop')) + ': <b>' + esc(n) + '</b>' : esc(tr('Type the number on the paper ticket.')); return; }
    if (!/^\d{1,8}$/.test(v)) { inp.classList.add('bad'); e.className = 'hint bad'; e.textContent = tr('Numbers only, up to 8 digits.'); return; }
    const d = dupOf(F.s, v, F.eid);
    if (d) { inp.classList.add('bad'); e.className = 'hint bad'; e.innerHTML = '⚠ ' + esc(tr('Number already used in this shop')) + ': #' + esc(d.no) + ' · ' + esc(d.c || tr('no name')) + ' · ' + esc(tr(LB[stt(d)])) + ' · ' + esc(short(ymdOf(d.tin))); return; }
    inp.classList.add('good'); const n = nextNo(F.s);
    e.className = 'hint ok'; e.textContent = '✓ ' + tr('Number is free') + (n && nv(v) !== nv(n) && !F.eid ? ' · ' + tr('the next in order would be') + ' ' + n : '');
  }
  function saveTicketForm() {
    const no = F.no.trim(), es = [];
    if (!/^\d{1,8}$/.test(no)) es.push('Ticket number: numbers only, up to 8 digits.');
    else if (dupOf(F.s, no, F.eid)) es.push('This number is already used in this shop.');
    let it = [], bulk = null;
    if (F.mode === 'count') { const q = num(F.bq), a = num(F.ba); if (!(q > 0) || q % 1) es.push('Enter how many clothes.'); if (!(a >= 0)) es.push('Enter the total price.'); bulk = { q, a: r2(a) }; }
    else { it = F.it.filter(x => String(x.d).trim() || num(x.p)).map(x => ({ d: String(x.d).trim(), q: num(x.q) || 1, p: num(x.p) || 0 })); if (!it.length) es.push('Add at least one item.'); if (it.some(x => x.q <= 0 || x.p < 0 || !Number.isFinite(x.p))) es.push('No negative or empty amounts.'); }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(F.due || '')) es.push('Pick a delivery date.');
    const total = F.mode === 'count' ? (bulk ? bulk.a : 0) : sum(it, x => x.q * x.p), pre = num(F.pre) || 0;
    if (pre < 0 || pre > total + 0.005) es.push('The amount paid is more than the total.');
    const pd = String(F.ph || '').replace(/\D/g, ''); if (String(F.ph || '').trim() && (pd.length < 9 || pd.length > 13)) es.push('The phone number looks wrong.');
    if (es.length) { toast(tr(es[0]), 3500); const n = $('#fno'); if (/number/.test(es[0]) && n) n.focus(); return; }
    const now = Date.now();
    if (F.eid) {
      const t = T.find(x => x.id === F.eid); if (!t) return;
      if (total + (t.pen ? t.pen.a : 0) < paid(t) - 0.005) return toast(tr('The new total is less than what was already paid.'));
      const tt = JSON.parse(JSON.stringify(t));
      Object.assign(tt, { no, c: F.c.trim(), ph: F.ph.trim(), sv: F.sv, star: F.star ? 1 : 0, nt: F.nt.trim().slice(0, 200), it, bulk });
      if (!bulk) delete tt.bulk;
      if (tt.rw) tt.rw.due = F.due; else tt.due = F.due; lg(tt, 'edited'); saveTicket(tt);
      F = blank(); tab = 'list'; L.q = no; toast(tr('Ticket updated')); return render();
    }
    const t = { id: now.toString(36) + Math.random().toString(36).slice(2, 7), s: +F.s, no, c: F.c.trim(), ph: F.ph.trim(), it, tin: now, due: F.due, pay: [], by: AUTH.name };
    if (bulk) t.bulk = bulk; if (F.sv) t.sv = F.sv; if (F.star) t.star = 1; if (F.nt.trim()) t.nt = F.nt.trim().slice(0, 200);
    if (F.kind === 'open') { t.op = true; if (F.st === 'ready') t.twash = now; }
    if (pre) t.pay.push(Object.assign({ t: now, a: r2(pre), k: F.kind === 'open' ? 'open' : 'pre', by: AUTH.name }, pmRead('fp')));
    lg(t, 'received'); saveTicket(t);
    const keep = { s: F.s, kind: F.kind, mode: F.mode }; F = Object.assign(blank(), keep); PREF.mode = F.mode; LS.set('lx_pref', PREF);
    toast(tr('Ticket saved') + ' · #' + no); render(); window.scrollTo(0, 0);
  }
  const phNorm = x => String(x || '').replace(/\D/g, '').replace(/^(251|0)/, '');
  function phInfo(ph) { const q = phNorm(ph); if (q.length < 7) return null; const M = visT().filter(t => !t.vd && t.ph && phNorm(t.ph) === q); return M.length ? { M, last: M.reduce((a, b) => b.tin > a.tin ? b : a) } : null; }

  /* ---------- Ticket list ---------- */
  function vList() {
    const adm = myStore() == null;
    return '<div class="row" style="justify-content:space-between"><h1 style="margin:6px 0">' + esc(tr('Tickets')) + '</h1><button class="btn ghost sm" type="button" data-a="csv">' + IC.dl + esc(tr('CSV')) + '</button></div>' +
      '<input id="lq" type="search" autocomplete="off" placeholder="' + esc(tr('Search by name or ticket number')) + '" aria-label="' + esc(tr('Search by name or ticket number')) + '" value="' + esc(L.q) + '">' +
      '<div class="chips" role="group" aria-label="' + esc(tr('Status')) + '" style="margin-top:8px">' + [['active', 'Active'], ['wash', 'At wash'], ['ready', 'Ready'], ['rewash', 'Rewash'], ['out', 'Delivered'], ['owed', 'Owes money'], ['old', '4+ months'], ['void', 'Voided'], ['all', 'All']].map(c => '<button type="button" data-a="lst" data-v="' + c[0] + '" aria-pressed="' + (L.st === c[0]) + '">' + esc(tr(c[1])) + '</button>').join('') + '</div>' +
      '<details' + (L.more ? ' open' : '') + ' id="lmore"><summary class="sub" style="cursor:pointer;padding:4px 0">' + esc(tr('More filters')) + '</summary><div class="card">' +
      (adm ? '<label class="f"><span class="l">' + esc(tr('Shop')) + '</span>' + shopSel('data-l="s"', L.s, true) + '</label>' : '') +
      '<div class="g2"><label class="f"><span class="l">' + esc(tr('Received from')) + '</span><input type="date" data-l="d1" value="' + esc(L.d1) + '"></label><label class="f"><span class="l">' + esc(tr('to')) + '</span><input type="date" data-l="d2" value="' + esc(L.d2) + '"></label></div>' +
      '<div class="g2"><label class="f"><span class="l">' + esc(tr('Payment')) + '</span><select data-l="pay"><option value="">' + esc(tr('Any')) + '</option><option value="full"' + (L.pay === 'full' ? ' selected' : '') + '>' + esc(tr('Fully paid')) + '</option><option value="part"' + (L.pay === 'part' ? ' selected' : '') + '>' + esc(tr('Partly paid')) + '</option><option value="none"' + (L.pay === 'none' ? ' selected' : '') + '>' + esc(tr('Not paid')) + '</option></select></label>' +
      '<label class="f"><span class="l">' + esc(tr('Speed')) + '</span><select data-l="sp"><option value="">' + esc(tr('Any')) + '</option><option value="exp"' + (L.sp === 'exp' ? ' selected' : '') + '>' + esc(tr('Express')) + '</option><option value="star"' + (L.sp === 'star' ? ' selected' : '') + '>⭐ ' + esc(tr('Special attention')) + '</option></select></label></div>' +
      '<button class="btn ghost sm" type="button" data-a="lclear" style="margin-top:10px">' + esc(tr('Clear filters')) + '</button></div></details><div id="lbody"></div>';
  }
  function filtered() {
    const q = L.q.trim(), ql = q.toLowerCase(), qd = q.replace(/\D/g, ''), qn = /^\d+$/.test(q) ? nv(q) : NaN;
    const st = (q || L.d1 || L.d2 || L.pay || L.sp) && L.st === 'active' ? 'all' : L.st;
    return (st === 'void' ? visT() : live()).filter(t => {
      if (L.s !== 'all' && myStore() == null && t.s !== +L.s) return false;
      if (st === 'active' && t.tout) return false;
      if (st === 'owed' && !(t.tout && bal(t) > 0.005)) return false;
      if (st === 'old' && !isOld(t)) return false;
      if (['wash', 'ready', 'rewash', 'out', 'void'].indexOf(st) >= 0 && stt(t) !== st) return false;
      if (q) { const hit = (Number.isFinite(qn) && (nv(t.no) === qn || String(t.no).indexOf(q) === 0)) || (t.c || '').toLowerCase().includes(ql) || (qd.length >= 4 && phNorm(t.ph).includes(phNorm(qd))) || (t.nt || '').toLowerCase().includes(ql) || (t.it || []).some(i => String(i.d || '').toLowerCase().includes(ql)); if (!hit) return false; }
      if (L.d1 && ymdOf(t.tin) < L.d1) return false; if (L.d2 && ymdOf(t.tin) > L.d2) return false;
      if (L.pay && pst(t) !== L.pay) return false;
      if (L.sp === 'exp' && !t.sv) return false; if (L.sp === 'star' && !t.star) return false;
      return true;
    }).sort((a, b) => (Number.isFinite(qn) ? (nv(a.no) === qn ? -1 : 0) - (nv(b.no) === qn ? -1 : 0) : 0) || b.tin - a.tin);
  }
  let LAST = [];
  function renderListBody() {
    const el = $('#lbody'); if (!el) return;
    const A = filtered(); LAST = A; const S = A.slice(0, 80);
    el.innerHTML = '<p class="sub">' + A.length + ' ' + esc(tr('tickets')) + ' · ' + sum(A, pcs) + ' ' + esc(tr('pcs')) + ' · ' + esc(tr('owed')) + ' <b style="color:var(--bad)">' + esc(money(sum(A, t => Math.max(0, bal(t))))) + '</b></p>' +
      (S.length ? S.map(card).join('') : '<div class="empty">' + esc(tr(L.q ? 'No ticket matches this search.' : 'No tickets here yet.')) + '</div>') +
      (A.length > 80 ? '<p class="sub">' + esc(tr('Showing the newest 80. Search to find others.')) + '</p>' : '');
  }
  const btn = (cls, a, label, t) => '<button type="button" class="btn sm ' + cls + '" data-a="' + a + '" data-id="' + esc(t.id) + '">' + esc(tr(label)) + '</button>';
  function card(t) {
    const s = stt(t), b = bal(t), dk = dueOf(t), late = dk && !t.tout && dk < today(), open = L.open === t.id;
    let acts = '';
    if (s === 'wash' || s === 'rewash') acts += btn('ok', 'washed', s === 'rewash' ? 'Back from rewash' : 'Back from wash', t) + btn('ghost', 'p-date', 'New date', t);
    if (s === 'ready') acts += btn('ok', 'p-out', 'Hand over', t) + btn('ghost', 'p-date', 'New date', t) + btn('ghost', 'unwash', 'Back to wash', t);
    if (s === 'out') acts += (b > 0 ? btn('', 'p-col', 'Collect balance', t) : '') + btn('ghost', 'p-rw', 'Return for rewash', t) + btn('ghost', 'undoout', 'Undo handover', t);
    if (s === 'void') acts += btn('ghost', 'unvoid', 'Restore', t);
    if (s !== 'void') {
      if (b > 0 && s !== 'out') acts += btn('ghost', 'p-col', 'Take payment', t);
      if (t.ph) acts += '<button type="button" class="btn sm ghost" data-a="msg" data-id="' + esc(t.id) + '">' + IC.msg + esc(tr('Message')) + '</button>';
      acts += btn('ghost', 'edit', 'Edit', t);
      if (isAdmin() && (t.pay || []).length) acts += btn('ghost', 'p-pay', 'Payments', t);
      if (isAdmin() && (isOld(t) || t.pen)) acts += btn('ghost', 'p-pen', t.pen ? 'Change penalty' : 'Add penalty', t);
      acts += btn('ghost', 'p-void', 'Void', t);
    }
    const items = t.bulk ? pcs(t) + ' ' + tr('clothes (total)') : (t.it || []).map(i => i.q + '× ' + i.d).join(', ');
    let panel = '';
    if (open) panel = '<div class="panel">' + panelHtml(t) + '</div>';
    return '<article class="tk ' + s + '" id="t-' + esc(t.id) + '"><div class="hd"><div class="grow"><span class="no">#' + esc(t.no) + '</span> ' + (t.star ? '⭐ ' : '') + (t.sv ? '<span class="tag xp">' + (t.sv === 'same' ? '⚡ ' + esc(tr('Same day')) : '🌅 ' + esc(tr('Next morning'))) + '</span> ' : '') + (myStore() == null ? '<span class="sub">· ' + esc(shopName(t.s)) + '</span>' : '') + '</div><span class="tag t-' + s + '">' + esc(tr(LB[s])) + '</span></div>' +
      '<div class="meta">' + (t.c ? U(t.c) : esc(tr('No name'))) + (t.ph ? ' · <a href="tel:' + esc(String(t.ph).replace(/[^\d+]/g, '')) + '">' + esc(t.ph) + '</a>' : '') + ' · ' + pcs(t) + ' ' + esc(tr('pcs')) + ' · ' + esc(tr('in')) + ' ' + esc(short(ymdOf(t.tin))) +
      (dk && !t.tout ? ' · <span' + (late ? ' style="color:var(--bad);font-weight:600"' : '') + '>' + esc(tr('due')) + ' ' + esc(both(dk)) + '</span>' : '') + (t.tout ? ' · ' + esc(tr('out')) + ' ' + esc(short(ymdOf(t.tout))) : '') + (t.rwn ? ' · ' + esc(tr('rewash')) + ' ×' + t.rwn : '') + (t.op ? ' · ' + esc(tr('opening stock')) : '') + (t.vd ? ' · ' + esc(t.vd.r || '') : '') + '</div>' +
      '<div class="its">' + (t.bulk ? esc(items) : U(items)) + '</div>' + (t.nt ? '<div class="ntx">📝 ' + U(t.nt) + '</div>' : '') + (isOld(t) ? '<div class="note bad" style="margin:6px 0 0">⏳ ' + esc(tr('Waiting more than 4 months')) + ' (' + Math.floor((Date.now() - readyAt(t)) / 864e5) + ' ' + esc(tr('days')) + ')' + (t.pen ? '' : ' · ' + esc(tr('penalty can be added'))) + '</div>' : '') +
      '<div class="money"><b>' + esc(money(tot(t))) + '</b>' + (t.pen ? '<span class="sub">(' + esc(tr('incl. penalty')) + ' ' + esc(money(t.pen.a)) + ')</span>' : '') + (paid(t) ? '<span class="sub">· ' + esc(tr('paid')) + ' ' + esc(money(paid(t))) + (pmTxt(t) ? ' (' + esc(pmTxt(t)) + ')' : '') + '</span>' : '') +
      '<span class="paid-' + pst(t) + '">' + (pst(t) === 'full' ? '✓ ' + esc(tr('Paid')) : esc(tr(pst(t) === 'part' ? 'Owes' : 'Not paid')) + ' ' + esc(money(b))) + '</span></div>' +
      (Array.isArray(t.lg) && t.lg.length ? '<details><summary>' + esc(tr('History')) + '</summary>' + t.lg.slice().reverse().map(e => '<div>' + esc(short(ymdOf(e.t))) + ' ' + D8.time(e.t) + ' · ' + esc(tr(e.a)) + (e.v ? ' · ' + (/^\d{4}-\d\d-\d\d$/.test(e.v) ? esc(short(e.v)) : U(e.v)) : '') + (e.by ? ' · ' + esc(tr(e.by)) : '') + '</div>').join('') + '</details>' : '') +
      panel + (open ? '' : '<div class="acts">' + acts + '</div>') + '</article>';
  }
  function panelHtml(t) {
    const b = bal(t), p = L.panel, cx = '<button type="button" class="btn ghost sm" data-a="pcancel">' + esc(tr('Cancel')) + '</button>';
    if (p === 'out' || p === 'col') return '<label class="f"><span class="l">' + esc(tr(p === 'out' ? 'Money taken now' : 'Amount')) + '</span><input id="pamt" inputmode="decimal" value="' + (b > 0 ? b : 0) + '"></label>' + pmSel('pp', '', '') + '<div class="row" style="margin-top:10px"><button type="button" class="btn ok sm" data-a="' + (p === 'out' ? 'outgo' : 'colgo') + '" data-id="' + esc(t.id) + '">' + esc(tr(p === 'out' ? 'Confirm handover' : 'Confirm payment')) + '</button>' + cx + '</div>';
    if (p === 'date') return dateField('New date', 'id="pdate"', addDays(today(), 1)) + '<div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="dategoo" data-id="' + esc(t.id) + '">' + esc(tr('Set date')) + '</button>' + cx + '</div>';
    if (p === 'rw') return dateField('New due date', 'id="pdate"', addDays(today(), 1)) + '<label class="f"><span class="l">' + esc(tr('Reason (optional)')) + '</span><input id="prsn" maxlength="100"></label><div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="rwgo" data-id="' + esc(t.id) + '">' + esc(tr('Return for rewash')) + '</button>' + cx + '</div>';
    if (p === 'void') return '<label class="f"><span class="l">' + esc(tr('Why void this ticket? (required)')) + '</span><input id="prsn" maxlength="100"></label><div class="row" style="margin-top:10px"><button type="button" class="btn bad sm" data-a="voidgo" data-id="' + esc(t.id) + '">' + esc(tr('Void')) + '</button>' + cx + '</div>';
    if (p === 'pen') return '<p class="sub">' + esc(tr('Clothes left more than 4 months. Add the penalty you decide; it is added to what the customer owes.')) + '</p><label class="f"><span class="l">' + esc(tr('Penalty amount')) + '</span><input id="pamt" inputmode="decimal" value="' + (t.pen ? t.pen.a : '') + '"></label><label class="f"><span class="l">' + esc(tr('Reason')) + '</span><input id="prsn" maxlength="100" value="' + esc(t.pen ? t.pen.r : tr('Storage over 4 months')) + '"></label><div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="pengo" data-id="' + esc(t.id) + '">' + esc(tr('Save penalty')) + '</button>' + (t.pen ? '<button type="button" class="btn ghost sm" data-a="penrm" data-id="' + esc(t.id) + '">' + esc(tr('Remove penalty')) + '</button>' : '') + cx + '</div>';
    if (p === 'pay') return (t.pay || []).map((x, i) => '<div class="g2" style="align-items:end"><span class="sub">' + esc(short(ymdOf(x.t))) + ' · ' + esc(tr({ pre: 'Paid at drop-off', open: 'Already paid', pick: 'At handover', late: 'Collected later' }[x.k] || '')) + (x.by ? ' · ' + esc(x.by) : '') + '</span><input id="pe' + i + '" inputmode="decimal" value="' + x.a + '" aria-label="' + esc(tr('Amount')) + '"></div>' + pmSel('pm' + i, x.y || '', x.b || '')).join('') + '<div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="paygo" data-id="' + esc(t.id) + '">' + esc(tr('Save payments')) + '</button>' + cx + '</div>';
    return '';
  }
  function act(a, t) {
    const now = Date.now(), c = JSON.parse(JSON.stringify(t));
    const done = (msg) => { saveTicket(c); L.open = null; L.panel = ''; if (msg) toast(msg); render(); };
    if (a === 'washed') { if (c.rw && c.rw.due) c.due = c.rw.due; lg(c, c.rw ? 'back from rewash' : 'back from wash'); c.twash = now; c.rw = null; return done(tr('Ready in the shop')); }
    if (a === 'unwash') { c.twash = null; lg(c, 'back to wash'); return done(); }
    if (a === 'outgo') { const x = num($('#pamt').value); if (!(x >= 0) || x > bal(c) + 0.005) return toast(tr('The amount must be between 0 and what is owed.')); if (x) c.pay.push(Object.assign({ t: now, a: r2(x), k: 'pick', by: AUTH.name }, pmRead('pp'))); c.tout = now; lg(c, 'handed over', x ? money(x) : ''); return done(tr('Handed over') + (x ? ' · ' + money(x) : '')); }
    if (a === 'colgo') { const x = num($('#pamt').value); if (!(x > 0) || x > bal(c) + 0.005) return toast(tr('The amount must be above 0 and not more than what is owed.')); c.pay.push(Object.assign({ t: now, a: r2(x), k: c.tout ? 'late' : 'pre', by: AUTH.name }, pmRead('pp'))); lg(c, 'payment', money(x)); return done(tr('Payment recorded') + ' · ' + money(x)); }
    if (a === 'dategoo') { const d = $('#pdate').value; if (!d) return toast(tr('Pick a date.')); if (c.rw) c.rw.due = d; else c.due = d; lg(c, 'new date', d); return done(tr('New date') + ': ' + both(d)); }
    if (a === 'rwgo') { const d = $('#pdate').value; if (!d) return toast(tr('Pick a date.')); if (T.some(x => x.id !== c.id && !x.vd && x.s === c.s && nv(x.no) === nv(c.no) && !x.tout)) return toast(tr('This number is in use by another ticket that is not delivered.')); c.rw = { due: d, note: $('#prsn').value.trim(), out: c.tout }; c.rwn = (c.rwn || 0) + 1; c.tout = null; lg(c, 'returned for rewash', c.rw.note); return done(tr('Back for rewash')); }
    if (a === 'undoout') { if (c.rw) return; c.tout = null; const i = (c.pay || []).map(p => p.k).lastIndexOf('pick'); if (i >= 0) { lg(c, 'undo handover, payment removed', money(c.pay[i].a)); c.pay.splice(i, 1); } else lg(c, 'undo handover'); return done(); }
    if (a === 'voidgo') { const r = $('#prsn').value.trim(); if (!r) return toast(tr('A reason is needed.')); c.vd = { t: now, r, by: AUTH.name }; lg(c, 'voided', r); return done(tr('Ticket voided')); }
    if (a === 'unvoid') { if (!c.tout && dupOf(c.s, c.no, c.id)) return toast(tr('This number is in use by another ticket.')); c.vd = null; lg(c, 'restored'); return done(); }
    if (a === 'pengo' && isAdmin()) { const x = num($('#pamt').value), r = $('#prsn').value.trim(); if (!(x > 0)) return toast(tr('Enter the penalty amount.')); c.pen = { a: r2(x), r: r || tr('Storage over 4 months'), by: AUTH.name, t: now }; lg(c, 'penalty', money(x) + ' · ' + c.pen.r); return done(tr('Penalty added')); }
    if (a === 'penrm' && isAdmin()) { if (paid(c) > itemsTot(c) + 0.005) return toast(tr('Part of the penalty is already paid. Edit the payments first.')); delete c.pen; lg(c, 'penalty removed'); return done(); }
    if (a === 'paygo' && isAdmin()) {
      const N = c.pay.map((p, i) => ({ p, a: num(($('#pe' + i) || {}).value), m: pmRead('pm' + i) }));
      if (N.some(n => !(n.a > 0))) return toast(tr('Each amount must be above 0.'));
      if (sum(N, n => n.a) > tot(c) + 0.005) return toast(tr('Payments cannot be more than the total.'));
      N.forEach(n => { const ch = []; if (n.p.a !== n.a) ch.push(n.p.a + '→' + n.a); if ((n.p.y || '') !== (n.m.y || '') || (n.p.b || '') !== (n.m.b || '')) ch.push((n.p.y || '-') + '→' + (n.m.y || '-')); if (ch.length) { n.p.a = r2(n.a); delete n.p.y; delete n.p.b; Object.assign(n.p, n.m); lg(c, 'payment changed', ch.join(', ')); } });
      return done(tr('Payments saved'));
    }
  }

  /* ---------- Customer messages ---------- */
  function msgText(t, kind, lang) {
    const shop = shopName(t.s), b = bal(t), name = t.c || '';
    const money = n => (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }) + (SET.cur ? ' ' + (lang === 'am' && /^birr$/i.test(SET.cur) ? 'ብር' : SET.cur) : '');
    if (lang === 'am') {
      if (kind === 'ready') return 'ሰላም ' + name + '፣ ልብሶችዎ (ቲኬት #' + t.no + ') ዝግጁ ናቸው። ' + shop + (b > 0 ? '። ቀሪ ክፍያ፦ ' + money(b) : '') + '። እናመሰግናለን!';
      if (kind === 'remind') return 'ሰላም ' + name + '፣ ልብሶችዎ (ቲኬት #' + t.no + ') በ' + shop + ' እየጠበቁዎት ነው' + (b > 0 ? '። ቀሪ ክፍያ፦ ' + money(b) : '') + '። እባክዎ በቅርቡ ይውሰዱ።';
      return 'ሰላም ' + name + '፣ ልብሶችዎን (ቲኬት #' + t.no + ') ተቀብለናል። የሚደርሱበት ቀን፦ ' + D8.etText(dueOf(t) || today(), true) + '። ' + shop;
    }
    if (kind === 'ready') return 'Hello ' + name + ', your clothes (ticket #' + t.no + ') are ready at ' + shop + (b > 0 ? '. Balance: ' + money(b) : '') + '. Thank you!';
    if (kind === 'remind') return 'Hello ' + name + ', your clothes (ticket #' + t.no + ') are still waiting at ' + shop + (b > 0 ? '. Balance: ' + money(b) : '') + '. Please collect them soon.';
    return 'Hello ' + name + ', we received your clothes (ticket #' + t.no + '). Ready on ' + both(dueOf(t) || today(), true) + '. ' + shop;
  }
  function intlPhone(ph) { let d = String(ph || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '251' + d.slice(1); else if (d.length === 9) d = '251' + d; return d; }
  function vMsgSheet(t) {
    const kind = sheet.kind || (stt(t) === 'ready' ? (Date.now() - readyAt(t) > 7 * 864e5 ? 'remind' : 'ready') : 'got'), lang = sheet.lang || PREF.msgLang, txt = msgText(t, kind, lang), ph = intlPhone(t.ph);
    return '<div class="hd"><h2>' + esc(tr('Message the customer')) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div><p class="sub">' + esc(t.c || '') + ' · ' + esc(t.ph) + '</p>' +
      '<div class="seg" role="group" aria-label="' + esc(tr('Which message')) + '" style="margin-top:8px">' + [['got', 'Received'], ['ready', 'Ready'], ['remind', 'Reminder']].map(k => '<button type="button" data-a="mkind" data-v="' + k[0] + '" aria-pressed="' + (kind === k[0]) + '">' + esc(tr(k[1])) + '</button>').join('') + '</div>' +
      '<div class="seg" role="group" aria-label="' + esc(tr('Message language')) + '" style="margin-top:8px" data-notr><button type="button" data-a="mlang" data-v="am" aria-pressed="' + (lang === 'am') + '">አማርኛ</button><button type="button" data-a="mlang" data-v="en" aria-pressed="' + (lang === 'en') + '">English</button></div>' +
      '<textarea id="mtxt" rows="4" style="margin-top:10px" data-notr>' + esc(txt) + '</textarea>' +
      '<div class="g3" style="margin-top:10px"><a class="btn" id="mSms" href="sms:+' + ph + '?body=' + encodeURIComponent(txt) + '">SMS</a><a class="btn ghost" id="mWa" target="_blank" rel="noopener" href="https://wa.me/' + ph + '?text=' + encodeURIComponent(txt) + '">WhatsApp</a><a class="btn ghost" id="mTg" target="_blank" rel="noopener" href="https://t.me/share/url?url=%20&text=' + encodeURIComponent(txt) + '">Telegram</a></div>' +
      '<button type="button" class="btn ghost wide" data-a="mcopy">' + esc(tr('Copy the text')) + '</button>';
  }

  /* ---------- Calendar ---------- */
  function vCal() {
    const cal = PREF.cal; if (!CM.k || (CM.k[0] === 'E') !== (cal === 'et')) CM.k = D8.monthKey(today(), cal);
    const [a, z] = D8.monthRange(CM.k), n = daysBetween(a, z) + 1, td = today(), map = {};
    live().forEach(t => { const k = dueOf(t); if (k && k >= a && k <= z) { const x = map[k] = map[k] || { p: 0, d: 0 }; t.tout ? x.d++ : x.p++; } });
    const [y0, m0, d0] = a.split('-').map(Number), off = new Date(y0, m0 - 1, d0).getDay();
    let g = D8.WD.map(w => '<div class="w">' + esc(tr(w)) + '</div>').join('') + '<i></i>'.repeat(off);
    for (let i = 0; i < n; i++) { const k = addDays(a, i), x = map[k] || { p: 0, d: 0 }, e = D8.et(k), gd = +k.slice(8);
      const big = cal === 'et' ? e.d : gd, small = cal === 'et' ? gd + ' ' + D8.MO[+k.slice(5, 7) - 1] : D8.etMonthName(e.m).slice(0, 3) + ' ' + e.d;
      g += '<button type="button" class="day' + (k === CM.sel ? ' sel' : '') + (k === td ? ' now' : '') + '" data-a="day" data-v="' + k + '" aria-label="' + esc(both(k)) + (x.p ? ', ' + x.p + ' ' + esc(tr('to deliver')) : '') + '"><span>' + big + '</span><small>' + esc(small) + '</small>' + (x.p ? '<b class="bg' + (k < td ? ' late' : '') + '">' + x.p + '</b>' : x.d ? '<b class="bg done">✓</b>' : '') + '</button>'; }
    const sel = CM.sel, D = live().filter(t => dueOf(t) === sel).sort((x, y) => (!!x.tout) - (!!y.tout)), O = sel === td ? live().filter(t => !t.tout && dueOf(t) && dueOf(t) < td) : [];
    const miss = D.concat(O).filter(t => ['wash', 'rewash'].indexOf(stt(t)) >= 0);
    return '<h1>' + esc(tr('Calendar')) + '</h1><div class="seg" role="group" aria-label="' + esc(tr('Calendar')) + '"><button type="button" data-a="calset" data-v="et" aria-pressed="' + (cal === 'et') + '">' + esc(tr('Ethiopian')) + '</button><button type="button" data-a="calset" data-v="eu" aria-pressed="' + (cal === 'eu') + '">' + esc(tr('European')) + '</button></div>' +
      '<div class="row" style="margin-top:10px"><button type="button" class="ib" data-a="cm" data-v="-1" aria-label="' + esc(tr('Previous month')) + '">‹</button><b class="grow" style="text-align:center">' + esc(D8.monthLabel(CM.k)) + '</b><button type="button" class="ib" data-a="cm" data-v="1" aria-label="' + esc(tr('Next month')) + '">›</button></div>' +
      '<div class="cal">' + g + '</div><h2>' + esc(both(sel, true)) + '</h2>' +
      (miss.length ? '<div class="card"><p class="sub" style="margin:0">' + esc(tr('Not back from washing yet')) + ': ' + miss.length + '</p>' + dateField('Move them to', 'id="bmd"', addDays(sel > td ? sel : td, 1)) + '<button type="button" class="btn sm" data-a="bmv" style="margin-top:10px">' + esc(tr('Move')) + ' ' + miss.length + '</button></div>' : '') +
      (O.length ? '<h3 style="color:var(--bad)">' + esc(tr('Overdue')) + ' (' + O.length + ')</h3>' + O.map(card).join('') : '') + (D.length ? D.map(card).join('') : '<div class="empty">' + esc(tr('Nothing due this day.')) + '</div>');
  }

  /* ---------- Stock ---------- */
  function vStock() {
    const A = live().filter(t => !t.tout), adm = myStore() == null, shops = shopIdx().filter(i => SFILT === 'all' || i === +SFILT);
    const g = k => A.filter(t => stt(t) === k && shops.indexOf(t.s) >= 0);
    const box = (cls, l, a) => '<div class="stat"><span>' + esc(tr(l)) + '</span><b class="' + cls + '">' + a.length + '</b><small class="sub">' + sum(a, pcs) + ' ' + esc(tr('pcs')) + '</small></div>';
    let h = '<h1>' + esc(tr('Stock')) + '</h1>' + (adm ? shopSel('data-a="sfilt" id="sfilt"', SFILT, true) : '') +
      '<div class="stats">' + box('', 'Ready', g('ready')) + box('', 'At wash', g('wash')) + box('', 'Rewash', g('rewash')) + '<div class="stat"><span>' + esc(tr('Owed on delivered')) + '</span><b style="color:var(--bad)">' + esc(money(sum(live().filter(t => t.tout && shops.indexOf(t.s) >= 0), t => Math.max(0, bal(t))))) + '</b></div></div>';
    const gaps = allGaps().filter(x => shops.indexOf(x.store) >= 0 && x.st !== 'ok');
    h += '<h2 id="gaps">' + esc(tr('Missing ticket numbers')) + '</h2><p class="sub">' + esc(tr('A number was skipped and a higher one was used more than')) + ' ' + SET.gapDays + ' ' + esc(tr('days ago. The shop gives a reason; the admin accepts it.')) + '</p>';
    h += gaps.length ? gaps.slice(0, 40).map(gapCard).join('') + (gaps.length > 40 ? '<p class="sub">' + esc(tr('Showing the first 40.')) + ' ' + gaps.length + ' ' + esc(tr('in all')) + '</p>' : '') : '<div class="note ok">✓ ' + esc(tr('No missing numbers.')) + '</div>';
    const old = A.filter(t => isOld(t) && shops.indexOf(t.s) >= 0).sort((a, b) => readyAt(a) - readyAt(b));
    h += '<h2>' + esc(tr('Uncollected for more than 4 months')) + ' (' + old.length + ')</h2>' + (old.length ? '<p class="sub">' + esc(tr(isAdmin() ? 'Add a penalty where you see fit. Call the customer first.' : 'The admin decides the penalty. Call the customer.')) + '</p>' + old.slice(0, 40).map(card).join('') + (old.length > 40 ? '<button type="button" class="btn ghost wide" data-a="seeold">' + esc(tr('See all in Tickets')) + ' (' + old.length + ')</button>' : '') : '<div class="note ok">✓ ' + esc(tr('Nothing waiting that long.')) + '</div>');
    h += '<h2>' + esc(tr('Ready, waiting longest')) + '</h2>' + (g('ready').length ? g('ready').filter(t => !isOld(t)).sort((a, b) => readyAt(a) - readyAt(b)).slice(0, 20).map(card).join('') : '<div class="empty">' + esc(tr('Nothing ready in the shop.')) + '</div>');
    return h;
  }
  function gapCard(g) {
    const x = g.x || {}, st = g.st, lab = g.jump ? tr('Numbers') + ' ' + g.no : '#' + g.no;
    let h = '<div class="card"><div class="row"><b class="grow">' + esc(lab) + (myStore() == null ? ' · <span class="sub">' + esc(shopName(g.store)) + '</span>' : '') + '</b><span class="tag ' + (st === 'waiting' ? 't-rewash' : st === 'rejected' ? 't-void' : 't-wash') + '">' + esc(tr(st === 'waiting' ? 'Waiting for the admin' : st === 'rejected' ? 'Reason not accepted' : 'Needs a reason')) + '</span></div>' +
      '<p class="sub">' + esc(tr(g.jump ? 'A big jump in the numbers' : 'Skipped')) + ' · ' + esc(tr('next number used')) + ' ' + esc(short(ymdOf(g.since))) + '</p>';
    if (x.reason) h += '<div class="note info">' + esc(tr('Reason')) + ': ' + U(x.reason) + ' <span class="sub">(' + esc(x.by || '') + ')</span></div>';
    if (st === 'rejected') h += '<div class="note bad">' + esc(tr('Admin')) + ': ' + esc(x.rej.why || tr('Not accepted')) + '</div>';
    if (!isAdmin() && (st === 'open' || st === 'rejected')) h += '<div class="row"><input class="grow" id="gr-' + esc(g.id) + '" maxlength="120" placeholder="' + esc(tr('e.g. ticket torn, customer cancelled')) + '" aria-label="' + esc(tr('Reason')) + '"><button type="button" class="btn sm" data-a="gapsend" data-g="' + esc(g.id) + '" data-s="' + g.store + '">' + esc(tr('Send')) + '</button></div>';
    if (isAdmin() && st !== 'ok') h += '<div class="row" style="margin-top:6px">' + (x.reason ? '<button type="button" class="btn ok sm" data-a="gapok" data-g="' + esc(g.id) + '" data-s="' + g.store + '">' + esc(tr('Accept')) + '</button><button type="button" class="btn ghost sm" data-a="gapno" data-g="' + esc(g.id) + '" data-s="' + g.store + '">' + esc(tr('Ask again')) + '</button>' : '<input class="grow" id="gr-' + esc(g.id) + '" maxlength="120" placeholder="' + esc(tr('Reason (the admin can also write it)')) + '" aria-label="' + esc(tr('Reason')) + '"><button type="button" class="btn sm" data-a="gapself" data-g="' + esc(g.id) + '" data-s="' + g.store + '">' + esc(tr('Accept with this reason')) + '</button>') + '</div>';
    return h + '</div>';
  }

  /* ---------- Cash, charts and expenses ---------- */
  const EXPCAT = ['Detergent and soap', 'Water', 'Electricity', 'Rent', 'Wages', 'Repairs', 'Transport', 'Other'];
  function cashIn(store, a, z) { // money received between days a..z (inclusive), not counting opening-stock payments
    let s = 0; T.forEach(t => { if (store != null && t.s !== store) return; (t.pay || []).forEach(p => { if (p.k === 'open') return; const d = ymdOf(p.t); if (d >= a && d <= z) s += num(p.a) || 0; }); }); return r2(s);
  }
  function expOf(store, a, z) { return r2(sum(EXP.filter(e => !e.del && (store == null || e.s === store) && e.d >= a && e.d <= z), e => num(e.a) || 0)); }
  function vCash() {
    const td = today(), adm = isAdmin();
    let h = '<h1>' + esc(tr('Cash')) + '</h1>';
    const shops = shopIdx();
    // today, per shop, by method
    const byM = { cash: 0, tele: 0, bank: 0, none: 0 };
    T.forEach(t => { if (shops.indexOf(t.s) < 0) return; (t.pay || []).forEach(p => { if (p.k === 'open' || ymdOf(p.t) !== td) return; byM[p.y in byM ? p.y : 'none'] += num(p.a) || 0; }); });
    h += '<div class="stats"><div class="stat"><span>' + esc(tr('Cash in today')) + '</span><b>' + esc(money(sum(Object.values(byM)))) + '</b><small class="sub">' + esc(tr('Cash')) + ' ' + esc(money(byM.cash)) + ' · ' + esc(tr('Telebirr')) + ' ' + esc(money(byM.tele)) + ' · ' + esc(tr('Bank')) + ' ' + esc(money(byM.bank)) + '</small></div><div class="stat"><span>' + esc(tr('Expenses today')) + '</span><b>' + esc(money(sum(shops, i => expOf(i, td, td)))) + '</b></div></div>';
    if (adm) {
      if (!CASH.k || (CASH.k[0] === 'E') !== (PREF.cal === 'et')) CASH.k = D8.monthKey(td, PREF.cal);
      const k = CASH.k, [a, z] = D8.monthRange(k), pk = D8.monthShift(k, -1), [pa, pz0] = D8.monthRange(pk), td2 = today(), partial = td2 >= a && td2 <= z;
      // a month still running is compared with the same number of days of the month before
      const pz = partial ? (D8.addDays(pa, daysBetween(a, td2)) < pz0 ? D8.addDays(pa, daysBetween(a, td2)) : pz0) : pz0;
      const ci = cashIn(null, a, z), pc = cashIn(null, pa, pz), ex = expOf(null, a, z), gr = pc > 0 ? Math.round((ci - pc) / pc * 100) : null;
      h += '<div class="row" style="margin-top:14px"><button type="button" class="ib" data-a="cashm" data-v="-1" aria-label="' + esc(tr('Previous month')) + '">‹</button><b class="grow" style="text-align:center">' + esc(D8.monthLabel(k)) + '</b><button type="button" class="ib" data-a="cashm" data-v="1" aria-label="' + esc(tr('Next month')) + '">›</button></div>' +
        '<div class="stats"><div class="stat"><span>' + esc(tr('Cash in')) + '</span><b>' + esc(money(ci)) + '</b>' + (gr == null ? '' : '<small class="' + (gr >= 0 ? 'up' : 'down') + '">' + (gr >= 0 ? '▲ ' : '▼ ') + Math.abs(gr) + '% ' + esc(tr(partial ? 'vs the same days last month' : 'vs last month')) + '</small>') + '</div><div class="stat"><span>' + esc(tr('Expenses')) + '</span><b>' + esc(money(ex)) + '</b></div><div class="stat"><span>' + esc(tr('Profit')) + '</span><b class="' + (ci - ex >= 0 ? 'up' : 'down') + '">' + esc(money(ci - ex)) + '</b></div></div>';
      // per shop with growth
      const rows = shops.map(i => { const c = cashIn(i, a, z), p = cashIn(i, pa, pz), e = expOf(i, a, z); return { i, c, p, e, g: p > 0 ? Math.round((c - p) / p * 100) : null }; });
      const mx = Math.max(1, ...rows.map(r => r.c));
      h += '<h2>' + esc(tr('Which shop is doing well')) + '</h2><div class="chart">' + rows.slice().sort((x, y) => y.c - x.c).map((r, n) => '<div class="hbar"><span>' + (n === 0 && r.c > 0 ? '🏆 ' : '') + esc(shopName(r.i)) + '</span><span class="tr"><i style="width:' + Math.round(r.c / mx * 100) + '%;background:' + COL[r.i % COL.length] + '"></i></span><span><b>' + esc(money(r.c)) + '</b> ' + (r.g == null ? '' : '<small class="' + (r.g >= 0 ? 'up' : 'down') + '">' + (r.g >= 0 ? '▲' : '▼') + Math.abs(r.g) + '%</small>') + '</span></div>').join('') + '</div>';
      h += '<h2>' + esc(tr('Month over month')) + '</h2>' + lineChart(k, shops);
      h += '<div class="sc"><table><tr><th>' + esc(tr('Shop')) + '</th><th>' + esc(tr('Cash in')) + '</th><th>' + esc(tr(partial ? 'Same days last month' : 'Last month')) + '</th><th>' + esc(tr('Growth')) + '</th><th>' + esc(tr('Expenses')) + '</th><th>' + esc(tr('Profit')) + '</th></tr>' +
        rows.map(r => '<tr><td>' + esc(shopName(r.i)) + '</td><td>' + esc(money(r.c)) + '</td><td>' + esc(money(r.p)) + '</td><td class="' + (r.g == null ? '' : r.g >= 0 ? 'up' : 'down') + '">' + (r.g == null ? '—' : (r.g >= 0 ? '+' : '') + r.g + '%') + '</td><td>' + esc(money(r.e)) + '</td><td>' + esc(money(r.c - r.e)) + '</td></tr>').join('') +
        '<tr class="tt"><td>' + esc(tr('Total')) + '</td><td>' + esc(money(ci)) + '</td><td>' + esc(money(pc)) + '</td><td>' + (gr == null ? '—' : (gr >= 0 ? '+' : '') + gr + '%') + '</td><td>' + esc(money(ex)) + '</td><td>' + esc(money(ci - ex)) + '</td></tr></table></div>';
      const cats = {}; EXP.filter(e => !e.del && e.d >= a && e.d <= z).forEach(e => { cats[e.cat] = (cats[e.cat] || 0) + (num(e.a) || 0); });
      if (Object.keys(cats).length) h += '<h3>' + esc(tr('Expenses by kind')) + '</h3><div class="chart">' + Object.entries(cats).sort((x, y) => y[1] - x[1]).map(([c, v]) => '<div class="hbar"><span>' + esc(tr(c)) + '</span><span class="tr"><i style="width:' + Math.round(v / Math.max(...Object.values(cats)) * 100) + '%;background:var(--warn)"></i></span><b>' + esc(money(v)) + '</b></div>').join('') + '</div>';
    }
    h += '<h2>' + esc(tr('Expenses')) + '</h2><div class="card"><div class="g2">' + (adm ? '<label class="f"><span class="l">' + esc(tr('Shop')) + '</span>' + shopSel('id="ex_s"', 0) + '</label>' : '') +
      '<label class="f"><span class="l">' + esc(tr('Kind')) + '</span><select id="ex_c">' + EXPCAT.map(c => '<option value="' + esc(c) + '">' + esc(tr(c)) + '</option>').join('') + '</select></label>' +
      '<label class="f"><span class="l">' + esc(tr('Amount')) + '</span><input id="ex_a" inputmode="decimal" autocomplete="off"></label></div>' + dateField('Day', 'id="ex_d"', td) +
      '<label class="f"><span class="l">' + esc(tr('Note (optional)')) + '</span><input id="ex_n" maxlength="100" autocomplete="off"></label><button type="button" class="btn wide" data-a="exadd">' + esc(tr('Add expense')) + '</button></div>';
    const recent = EXP.filter(e => !e.del && shops.indexOf(e.s) >= 0).sort((x, y) => (y.d + y.t) > (x.d + x.t) ? 1 : -1).slice(0, 15);
    if (recent.length) h += '<div class="card">' + recent.map(e => '<div class="list-item"><div class="grow"><b>' + esc(money(e.a)) + '</b> · ' + esc(tr(e.cat)) + (e.note ? ' · ' + U(e.note) : '') + '<div class="sub">' + esc(both(e.d)) + (adm ? ' · ' + esc(shopName(e.s)) : '') + ' · ' + esc(e.by || '') + '</div></div>' + (adm || e.by === AUTH.name ? '<button type="button" class="btn ghost sm" data-a="exdel" data-id="' + esc(e.id) + '" aria-label="' + esc(tr('Remove')) + '">' + IC.x + '</button>' : '') + '</div>').join('') + '</div>';
    return h;
  }
  const COL = ['#0E5EA8', '#C2410C', '#127A4E', '#7C3AED', '#B45309', '#0891B2', '#BE185D', '#4D7C0F'];
  function lineChart(k, shops) {
    const ks = []; for (let i = 5; i >= 0; i--) ks.push(D8.monthShift(k, -i));
    const data = shops.map(s => ks.map(m => { const [a, z] = D8.monthRange(m); return cashIn(s, a, z); }));
    const mx = Math.max(1, ...data.flat()), W = 640, H = 220, L0 = 56, B = 30, T0 = 12, R0 = 10, x = i => L0 + i * (W - L0 - R0) / 5, y = v => T0 + (H - T0 - B) * (1 - v / mx);
    const ticks = [0, .5, 1].map(f => mx * f);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(tr('Cash in per shop, last 6 months')) + '">';
    ticks.forEach(v => { s += '<line x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="currentColor" stroke-opacity=".12"/><text x="' + (L0 - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">' + (v >= 1000 ? Math.round(v / 1000) + 'k' : Math.round(v)) + '</text>'; });
    ks.forEach((m, i) => { const lab = D8.monthLabel(m).split(' ')[0].slice(0, 3); s += '<text x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="currentColor" opacity=".7">' + esc(lab) + '</text>'; });
    data.forEach((d, si) => { const c = COL[shops[si] % COL.length]; s += '<polyline fill="none" stroke="' + c + '" stroke-width="2.5" stroke-linejoin="round" points="' + d.map((v, i) => x(i) + ',' + y(v)).join(' ') + '"/>' + d.map((v, i) => '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="3.5" fill="' + c + '"><title>' + esc(shopName(shops[si]) + ' · ' + D8.monthLabel(ks[i]) + ': ' + money(v)) + '</title></circle>').join(''); });
    s += '</svg>';
    return '<div class="chart">' + s + '<div class="legend">' + shops.map(i => '<span><i style="background:' + COL[i % COL.length] + '"></i>' + esc(shopName(i)) + '</span>').join('') + '</div></div>';
  }

  /* ---------- Prices ---------- */
  function vPrices() {
    const adm = isAdmin(), old = p => Date.now() - (p.t || 0) > 180 * 864e5;
    let h = '<h1>' + esc(tr('Prices')) + '</h1><p class="sub">' + esc(tr(adm ? 'The price for each kind of clothes. When reception picks an item, its price fills in. Prices not changed for 6 months are marked.' : 'Set by the admin. They fill in when you pick an item.')) + '</p>';
    if (adm) h += '<div class="card"><div class="g2"><label class="f"><span class="l">' + esc(tr('Item')) + '</span><input id="pr_n" maxlength="40" autocomplete="off" placeholder="' + esc(tr('e.g. Suit (2 pieces)')) + '"></label><label class="f"><span class="l">' + esc(tr('Price')) + '</span><input id="pr_p" inputmode="decimal" autocomplete="off"></label></div><button type="button" class="btn wide" data-a="pradd">' + esc(tr('Add price')) + '</button></div>';
    h += PR.length ? '<div class="card">' + PR.map(p => '<div class="list-item pr"><div class="grow"><b>' + U(p.name) + '</b><div class="sub' + (old(p) ? ' price-old' : '') + '">' + (old(p) ? '⚠ ' + esc(tr('Not updated for')) + ' ' + Math.floor((Date.now() - p.t) / 864e5 / 30) + ' ' + esc(tr('months')) : esc(tr('Updated')) + ' ' + esc(short(ymdOf(p.t || Date.now())))) + (p.by ? ' · ' + esc(p.by) : '') + '</div>' +
      (Array.isArray(p.h) && p.h.length ? '<details class="sub"><summary>' + esc(tr('Earlier prices')) + '</summary>' + p.h.slice().reverse().map(x => '<div>' + esc(short(ymdOf(x.t))) + ' · ' + esc(money(x.p)) + '</div>').join('') + '</details>' : '') + '</div>' +
      (adm ? '<input style="width:110px" inputmode="decimal" id="pp-' + esc(p.id) + '" value="' + p.price + '" aria-label="' + esc(p.name) + '"><button type="button" class="btn sm" data-a="prsave" data-id="' + esc(p.id) + '">' + esc(tr('Save')) + '</button><button type="button" class="btn ghost sm" data-a="prdel" data-id="' + esc(p.id) + '" aria-label="' + esc(tr('Remove')) + '">' + IC.x + '</button>' : '<b>' + esc(money(p.price)) + '</b>') + '</div>').join('') + '</div>' : '<div class="empty">' + esc(tr('No prices yet.')) + '</div>';
    return h;
  }

  /* ---------- More (settings) ---------- */
  function vMore() {
    const adm = isAdmin();
    let h = '<h1>' + esc(tr('More')) + '</h1>';
    h += '<div class="card"><h3 style="margin-top:0">' + esc(tr('Signed in as')) + ' ' + esc(isAdmin() ? tr('Admin') : shopName(myStore())) + '</h3><p class="sub">' + esc(tr('Version')) + ' ' + VERSION + '</p>' +
      '<label class="f"><span class="l">' + esc(tr('Show dates first in')) + '</span></label><div class="seg" role="group"><button type="button" data-a="calset" data-v="eu" aria-pressed="' + (PREF.cal === 'eu') + '">' + esc(tr('European calendar')) + '</button><button type="button" data-a="calset" data-v="et" aria-pressed="' + (PREF.cal === 'et') + '">' + esc(tr('Ethiopian calendar')) + '</button></div>' +
      '<p class="sub">' + esc(tr('Today')) + ': ' + esc(both(today(), true)) + '</p>' +
      '<label class="f"><span class="l">' + esc(tr('Change my PIN')) + '</span><input id="mypin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="' + esc(tr('New PIN, 4 to 8 digits')) + '"></label><button type="button" class="btn ghost wide" data-a="mypin">' + esc(tr('Change PIN')) + '</button>' +
      '<button type="button" class="btn ghost wide" data-a="backup">' + IC.dl + esc(tr('Save a backup file')) + '</button>' +
      '<label class="f"><span class="l">' + esc(tr('Bring in a file from the old app')) + '</span><input type="file" id="oldfile" accept=".json,.txt,application/json"><small>' + esc(tr('A backup or a “Send to admin” file. Tickets are merged; nothing is lost.')) + '</small></label>' +
      '<button type="button" class="btn ghost wide" data-a="signout">' + esc(tr('Sign out')) + '</button></div>';
    if (adm) {
      h += '<div class="card"><h3 style="margin-top:0">' + esc(tr('Shops')) + '</h3><label class="f"><span class="l">' + esc(tr('Shops in use')) + '</span><select id="st_n">' + [1, 2, 3, 4, 5, 6, 7, 8].map(n => '<option' + (n === SET.n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
        SET.stores.map((n, i) => '<div class="g2" style="align-items:end"' + (i >= SET.n ? ' hidden' : '') + '><label class="f"><span class="l">' + esc(tr('Shop')) + ' ' + (i + 1) + '</span><input id="st_' + i + '" maxlength="40" value="' + esc(n) + '"></label><label class="f"><span class="l">' + esc(tr('New PIN for this shop')) + '</span><input id="sp_' + i + '" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="' + esc(tr('leave empty to keep')) + '"></label></div>').join('') +
        '<div class="g2"><label class="f"><span class="l">' + esc(tr('Currency')) + '</span><input id="st_cur" maxlength="8" value="' + esc(SET.cur) + '"></label><label class="f"><span class="l">' + esc(tr('Usual days until ready')) + '</span><input id="st_dd" inputmode="numeric" value="' + SET.dd + '"></label></div>' +
        '<div class="g2"><label class="f"><span class="l">' + esc(tr('Flag a missing number after (days)')) + '</span><input id="st_gap" inputmode="numeric" value="' + SET.gapDays + '"></label><label class="f"><span class="l">' + esc(tr('Uncollected penalty after (days)')) + '</span><input id="st_old" inputmode="numeric" value="' + SET.oldDays + '"></label></div>' +
        '<button type="button" class="btn wide" data-a="savesettings">' + esc(tr('Save shops and settings')) + '</button></div>';
      h += '<div class="card" id="tgcard"><h3 style="margin-top:0">' + esc(tr('Telegram: evening report')) + '</h3><p class="sub">' + esc(tr('Every evening at 9 PM the owner gets each shop’s cash in, tickets in and out, expenses, what is owed and clothes waiting over 4 months.')) + '</p><div id="tgstate" class="sub">…</div>' +
        '<label class="f"><span class="l">' + esc(tr('Bot token (from @BotFather)')) + '</span><input id="tg_tok" autocomplete="off" spellcheck="false" placeholder="123456789:ABC…"></label><button type="button" class="btn ghost wide" data-a="tgset">' + esc(tr('Save token')) + '</button>' +
        '<p class="sub">' + esc(tr('Then open your bot in Telegram, send it any message, and tap Link.')) + '</p><button type="button" class="btn wide" data-a="tglink">' + esc(tr('Link Telegram')) + '</button><button type="button" class="btn ghost wide" data-a="tgtest">' + esc(tr('Send a test message')) + '</button></div>';
      const mi = Migrate.info || [];
      h += '<div class="card"><h3 style="margin-top:0">' + esc(tr('Data from the old app')) + '</h3><p class="sub">' + esc(tr('When a phone opens the old app, it sends its tickets here, and they are brought in by themselves.')) + '</p>' +
        (mi.length ? mi.map(m => '<div class="list-item"><div class="grow"><b>' + (m.my == null ? esc(tr('Admin phone')) : esc(shopName(+m.my))) + '</b> · ' + m.tickets + ' ' + esc(tr('tickets')) + '<div class="sub">' + esc(both(ymdOf(Date.parse(m.at)))) + ' · ' + (m.applied_at ? '✓ ' + esc(tr('brought in')) + (m.result ? ': ' + m.result.new + ' ' + esc(tr('new')) + ', ' + m.result.updated + ' ' + esc(tr('updated')) : '') : esc(tr('waiting'))) + '</div></div></div>').join('') : '<p class="sub">' + esc(tr('Nothing has arrived yet.')) + '</p>') +
        '<button type="button" class="btn ghost wide" data-a="migcheck">' + esc(tr('Check now')) + '</button></div>';
    }
    h += '<div class="card"><h3 style="margin-top:0">' + esc(tr('Help')) + '</h3><a class="btn ghost wide" href="https://josecoolboy92.github.io/hotel-apps/learn/#' + (isAdmin() ? 'lowner' : 'lshop') + '" target="_blank" rel="noopener">' + esc(tr('Lessons and videos')) + '</a></div>';
    return h;
  }
  async function tgState() { const e = $('#tgstate'); if (!e) return; try { const r = await rpc('lx_tg_status', { p_user: AUTH.user, p_pin: AUTH.pin }); e.textContent = r && r.ok ? (r.linked ? '✅ ' + tr('Linked. Reports are on.') : r.token ? tr('Token saved. Send the bot a message, then tap Link.') : tr('Not set up.')) : tr('Could not check (no internet?).'); } catch (x) { e.textContent = tr('Could not check (no internet?).'); } }

  /* ---------- Sheet (search, message) ---------- */
  function renderSheet() {
    const el = $('#sheet');
    if (!sheet) { el.hidden = true; el.innerHTML = ''; document.body.style.overflow = ''; return; }
    let h = '';
    if (sheet.k === 'msg') { const t = T.find(x => x.id === sheet.id); if (!t) { sheet = null; return renderSheet(); } h = vMsgSheet(t); }
    if (sheet.k === 'search') h = '<div class="hd"><h2>' + esc(tr('Search')) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div><input id="gq" type="search" autocomplete="off" placeholder="' + esc(tr('Name or ticket number')) + '" value="' + esc(sheet.q || '') + '"><div id="gres"></div>';
    el.innerHTML = '<div class="in" role="dialog" aria-modal="true">' + h + '</div>'; el.hidden = false; document.body.style.overflow = 'hidden';
    if (sheet.k === 'search') { const i = $('#gq'); i.focus(); gsearch(); }
  }
  function gsearch() {
    const q = ($('#gq') || {}).value || '', el = $('#gres'); if (!el) return;
    const qq = q.trim(); if (!qq) { el.innerHTML = '<p class="sub">' + esc(tr('Type a name, a ticket number or a phone number.')) + '</p>'; return; }
    const keep = L.q; L.q = qq; const st = L.st; L.st = 'all'; const R = filtered(); L.q = keep; L.st = st;
    el.innerHTML = R.length ? R.slice(0, 30).map(t => '<button type="button" class="list-item" data-a="gopen" data-id="' + esc(t.id) + '" style="width:100%;background:none;border:0;border-bottom:1px solid var(--line);text-align:left;cursor:pointer"><span class="grow"><b>#' + esc(t.no) + '</b> · ' + (t.c ? U(t.c) : esc(tr('No name'))) + '<span class="sub" style="display:block">' + esc(shopName(t.s)) + ' · ' + esc(short(ymdOf(t.tin))) + ' · ' + esc(money(tot(t))) + '</span></span><span class="tag t-' + stt(t) + '">' + esc(tr(LB[stt(t)])) + '</span></button>').join('') : '<div class="empty">' + esc(tr('No ticket matches this search.')) + '</div>';
  }

  /* ---------------- sign in ---------------- */
  let ACC = LS.get('lx_acc', []), pick = null;
  async function loadAccounts() { try { const a = await rpc('lx_accounts_list', {}); if (Array.isArray(a)) { ACC = a; LS.set('lx_acc', a); if (!AUTH) renderLogin(); } } catch (e) { /* offline: use the saved list */ } }
  function renderLogin() {
    $('#top').hidden = true; $('#nav').hidden = true; $('#bar').innerHTML = '';
    $('#app').innerHTML = '<div class="login fade"><div style="text-align:center"><img src="icons/icon-192.png" alt="" width="72" height="72" style="border-radius:18px"><h1 style="margin:10px 0 2px">Laundry Manager</h1><p class="sub">' + esc(tr('Choose your shop and type its PIN.')) + '</p></div>' +
      '<div class="card"><div class="acc" role="group" aria-label="' + esc(tr('Account')) + '">' + (ACC.length ? ACC.map(a => '<button type="button" data-a="pick" data-v="' + esc(a.id) + '" aria-pressed="' + (pick === a.id) + '">' + esc(a.role === 'admin' ? tr('Admin') : a.name) + '</button>').join('') : '<p class="sub">' + esc(tr('Connect to the internet to sign in the first time.')) + '</p>') + '</div>' +
      '<label class="f"><span class="l">PIN</span><input id="lpin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="8"></label><div class="hint bad" id="lerr" role="alert"></div><button type="button" class="btn wide" data-a="login">' + esc(tr('Sign in')) + '</button></div>' +
      '<div style="text-align:center"><button type="button" class="btn ghost sm" id="langBtn2">' + (I18N.lang === 'am' ? 'English' : 'አማርኛ') + '</button></div></div>';
  }
  async function login() {
    const pin = ($('#lpin') || {}).value || '', err = $('#lerr');
    if (!pick) { err.textContent = tr('Choose your shop first.'); return; }
    if (!/^\d{4,8}$/.test(pin)) { err.textContent = tr('The PIN is 4 to 8 digits.'); return; }
    const b = $('[data-a=login]'); b.disabled = true; b.innerHTML = '<span class="spin"></span>';
    let r = null; try { r = await rpc('lx_login', { p_user: pick, p_pin: pin }); } catch (e) { r = null; }
    b.disabled = false; b.textContent = tr('Sign in');
    if (!r) { err.textContent = tr('No internet. Connect to sign in.'); return; }
    if (!r.ok) { err.textContent = r.error === 'locked' ? tr('Too many wrong PINs. Wait 15 minutes.') : tr('Wrong PIN.') + (r.left != null ? ' ' + r.left + ' ' + tr('tries left.') : ''); return; }
    if (DB.owner && DB.owner !== pick && Object.keys(DB.dirty).length) { if (!confirm(tr('This phone has changes from another account that were not sent. Sign in anyway? Those changes will be lost.'))) return; }
    if (DB.owner !== pick) { DB = { rows: {}, last: 0, dirty: {}, owner: pick }; persist(); rebuild(); }
    AUTH = { user: pick, pin, name: r.name, role: r.role, store: r.store }; LS.set('lx_auth', AUTH); Sync.state = 'idle';
    F = blank(); tab = 'new'; render(); toast(tr('Welcome') + ', ' + r.name);
    Sync.run();
  }

  /* ---------------- events ---------------- */
  document.addEventListener('input', e => {
    const t = e.target, d = t.dataset;
    if (d.k) { F[d.k] = d.k === 's' ? +t.value : t.value; if (d.k === 'no') { F.noAuto = false; noHint(); } if (d.k === 's') { F.noAuto = true; render(); return; }
      if (d.k === 'ph') { const r = phInfo(t.value), hh = $('#phHint'); if (hh) hh.innerHTML = r && !F.eid ? esc(tr('Returning customer')) + ': <b>' + esc(r.last.c || '—') + '</b> · ' + r.M.length + ' ' + esc(tr('tickets')) : ''; if (r && r.last.c && !F.c.trim()) { F.c = r.last.c; const ci = $('[data-k=c]'); if (ci) ci.value = F.c; } }
      updTotal(); }
    else if (d.f) { const i = +d.i; F.it[i][d.f] = t.value; if (d.f === 'd') { const p = priceOf(t.value); if (p != null) { F.it[i].p = p; const pi = $('[data-i="' + i + '"][data-f=p]'); if (pi) pi.value = p; } } updTotal(); }
    else if (t.id === 'lq') { L.q = t.value; renderListBody(); }
    else if (t.id === 'gq') { if (sheet) sheet.q = t.value; gsearch(); }
    else if (d.l) { L[d.l] = t.value; renderListBody(); }
    else if (t.id === 'mtxt') { const v = t.value, ph = intlPhone((T.find(x => x.id === sheet.id) || {}).ph); $('#mSms').href = 'sms:+' + ph + '?body=' + encodeURIComponent(v); $('#mWa').href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(v); $('#mTg').href = 'https://t.me/share/url?url=%20&text=' + encodeURIComponent(v); }
    if (t.type === 'date') { const s = t.parentNode.querySelector('[data-et-for]'); if (s) s.textContent = t.value ? D8.etText(t.value, true) + ' · ' + D8.euText(t.value, true) : ''; }
    if (d.pm !== undefined) { const b = $('#' + t.id.slice(0, -1) + 'b'); if (b) b.hidden = t.value !== 'bank'; }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'sfilt') { SFILT = t.value; render(); }
    else if (t.id === 'st_n') { $$('[id^=st_]').forEach(() => {}); const n = +t.value; SET.stores.forEach((_, i) => { const r = $('#st_' + i); if (r) r.closest('.g2').hidden = i >= n; }); }
    else if (t.id === 'oldfile' && t.files && t.files[0]) { const r = new FileReader(); r.onload = () => importOld(r.result); r.readAsText(t.files[0]); t.value = ''; }
    else if (t.id === 'lmore') L.more = t.open;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'lpin') login(); if (e.key === 'Escape' && sheet) { sheet = null; renderSheet(); } });
  document.addEventListener('click', async e => {
    if (e.target.id === 'langBtn' || e.target.closest('#langBtn') || e.target.id === 'langBtn2') { I18N.toggle(); return render(); }
    if (e.target.closest('#srchBtn')) { sheet = { k: 'search', q: '' }; return renderSheet(); }
    if (e.target.closest('#sync')) { if (Sync.state === 'auth') { pick = AUTH.user; AUTH = null; LS.del('lx_auth'); Sync.state = 'idle'; render(); const lp = $('#lpin'); if (lp) lp.focus(); return; } Sync.run(true); return; }
    if (e.target.id === 'sheet') { sheet = null; return renderSheet(); }
    const nb = e.target.closest('[data-tab]'); if (nb) { tab = nb.dataset.tab; L.open = null; if (tab === 'new' && F.eid) F = blank(); render(); window.scrollTo(0, 0); $('#app').focus({ preventScroll: true }); if (tab === 'more' && isAdmin()) tgState(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, v = b.dataset.v, t = b.dataset.id ? T.find(x => x.id === b.dataset.id) : null;
    switch (a) {
      case 'pick': pick = v; $$('[data-a=pick]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v)); $('#lpin').focus(); return;
      case 'login': return login();
      case 'kind': F.kind = v; return render();
      case 'mode': F.mode = v; if (v === 'count' && !F.bq) { const q = sum(F.it, i => num(i.q) || 0), s = sum(F.it, i => (num(i.q) || 0) * (num(i.p) || 0)); if (s) { F.bq = String(q); F.ba = String(s); } } return render();
      case 'sv': F.sv = v; F.due = v === 'same' ? today() : v === 'next' ? addDays(today(), 1) : addDays(today(), SET.dd); return render();
      case 'star': F.star = !F.star; return render();
      case 'addrow': F.it.push({ d: '', q: 1, p: '' }); render(); { const r = $$('[data-f=d]'); if (r.length) r[r.length - 1].focus(); } return;
      case 'rmrow': F.it.splice(+b.dataset.i, 1); if (!F.it.length) F.it.push({ d: '', q: 1, p: '' }); return render();
      case 'save': return saveTicketForm();
      case 'canedit': F = blank(); tab = 'list'; return render();
      case 'today': tab = 'cal'; CM = { k: null, sel: today() }; return render();
      case 'gotogaps': tab = 'stock'; render(); { const g = $('#gaps'); if (g) g.scrollIntoView(); } return;
      case 'lst': L.st = v; return render();
      case 'seeold': tab = 'list'; L.st = 'old'; L.q = ''; return render();
      case 'lclear': Object.assign(L, { q: '', st: 'active', s: 'all', d1: '', d2: '', pay: '', sp: '' }); return render();
      case 'csv': return csv(LAST);
      case 'washed': case 'unwash': case 'undoout': case 'unvoid': return act(a, t);
      case 'p-out': case 'p-col': case 'p-date': case 'p-rw': case 'p-void': case 'p-pen': case 'p-pay': L.open = t.id; L.panel = a.slice(2); if (tab === 'list') renderListBody(); else render(); { const c = $('#t-' + CSS.escape(t.id)); if (c) c.scrollIntoView({ block: 'nearest' }); const i = c && c.querySelector('input'); if (i) i.focus(); } return;
      case 'pcancel': L.open = null; L.panel = ''; return tab === 'list' ? renderListBody() : render();
      case 'outgo': case 'colgo': case 'dategoo': case 'rwgo': case 'voidgo': case 'pengo': case 'penrm': case 'paygo': if (t) act(a, t); return;
      case 'edit': F = { eid: t.id, s: t.s, no: t.no, noAuto: false, c: t.c || '', ph: t.ph || '', mode: t.bulk ? 'count' : 'items', bq: t.bulk ? String(t.bulk.q) : '', ba: t.bulk ? String(t.bulk.a) : '', it: t.bulk ? [{ d: '', q: 1, p: '' }] : (t.it || []).map(x => ({ d: x.d, q: x.q, p: x.p })), sv: t.sv || '', star: !!t.star, nt: t.nt || '', pre: '', due: dueOf(t) || today(), kind: t.op ? 'open' : 'new', st: 'wash' }; tab = 'new'; L.open = null; render(); window.scrollTo(0, 0); return;
      case 'msg': sheet = { k: 'msg', id: t.id }; return renderSheet();
      case 'mkind': sheet.kind = v; return renderSheet();
      case 'mlang': sheet.lang = v; PREF.msgLang = v; LS.set('lx_pref', PREF); return renderSheet();
      case 'mcopy': try { await navigator.clipboard.writeText($('#mtxt').value); toast(tr('Copied')); } catch (x) { $('#mtxt').select(); } return;
      case 'close': sheet = null; return renderSheet();
      case 'gopen': { const x = T.find(y => y.id === b.dataset.id); sheet = null; renderSheet(); tab = 'list'; L.q = x ? x.no : ''; L.st = 'all'; if (x && myStore() == null) L.s = 'all'; render(); return; }
      case 'calset': PREF.cal = v; window.CAL_FIRST = v; LS.set('lx_pref', PREF); CM.k = null; CASH.k = null; return render();
      case 'cm': CM.k = D8.monthShift(CM.k, +v); { const [x] = D8.monthRange(CM.k); CM.sel = x; } return render();
      case 'day': CM.sel = v; return render();
      case 'bmv': { const d = $('#bmd').value; if (!d) return toast(tr('Pick a date.')); const td = today(), sel = CM.sel, L0 = live().filter(x => (dueOf(x) === sel || (sel === td && !x.tout && dueOf(x) && dueOf(x) < td)) && ['wash', 'rewash'].indexOf(stt(x)) >= 0);
        L0.forEach(x => { const c = JSON.parse(JSON.stringify(x)); if (c.rw) c.rw.due = d; else c.due = d; lg(c, 'new date', d); saveTicket(c); }); toast(tr('Moved') + ' ' + L0.length); return render(); }
      case 'cashm': CASH.k = D8.monthShift(CASH.k, +v); return render();
      case 'exadd': { const x = num($('#ex_a').value), d = $('#ex_d').value, s = isAdmin() ? +$('#ex_s').value : myStore(); if (!(x > 0)) return toast(tr('Enter the amount.')); if (!d) return toast(tr('Pick a date.'));
        const id = 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); put('expense', id, { id, s, d, a: r2(x), cat: $('#ex_c').value, note: $('#ex_n').value.trim(), by: AUTH.name, t: Date.now() }, s); toast(tr('Expense added')); return render(); }
      case 'exdel': { const x = EXP.find(y => y.id === b.dataset.id); if (!x || !confirm(tr('Remove this expense?'))) return; put('expense', x.id, Object.assign({}, x, { del: 1 }), x.s, true); return render(); }
      case 'pradd': { const n = $('#pr_n').value.trim(), p = num($('#pr_p').value); if (!n) return toast(tr('Write the item name.')); if (!(p >= 0)) return toast(tr('Enter the price.')); if (PR.some(x => x.name.toLowerCase() === n.toLowerCase())) return toast(tr('This item is already on the list.'));
        const id = 'p' + Date.now().toString(36); put('price', id, { id, name: n.slice(0, 40), price: r2(p), t: Date.now(), by: AUTH.name, h: [] }, null); toast(tr('Price added')); return render(); }
      case 'prsave': { const x = PR.find(y => y.id === b.dataset.id), p = num($('#pp-' + CSS.escape(b.dataset.id)).value); if (!x || !(p >= 0)) return toast(tr('Enter the price.')); const c = JSON.parse(JSON.stringify(x)); if (c.price !== p) { (c.h = c.h || []).push({ t: c.t, p: c.price }); if (c.h.length > 20) c.h.shift(); } c.price = r2(p); c.t = Date.now(); c.by = AUTH.name; put('price', c.id, c, null); toast(tr('Price saved')); return render(); }
      case 'prdel': { const x = PR.find(y => y.id === b.dataset.id); if (!x || !confirm(tr('Remove this price?'))) return; put('price', x.id, x, null, true); return render(); }
      case 'gapsend': case 'gapself': { const g = b.dataset.g, s = +b.dataset.s, r = ($('#gr-' + CSS.escape(g)) || {}).value || ''; if (!r.trim()) return toast(tr('Write the reason.')); const now = Date.now(), x = Object.assign({}, GAPS[g] || {}, { store: s, reason: r.trim().slice(0, 120), by: AUTH.name, t: now });
        if (a === 'gapself') x.ok = { by: AUTH.name, t: now }; put('gap', g, x, s); toast(tr(a === 'gapself' ? 'Accepted' : 'Sent to the admin')); return render(); }
      case 'gapok': { const g = b.dataset.g, x = Object.assign({}, GAPS[g], { ok: { by: AUTH.name, t: Date.now() } }); put('gap', g, x, +b.dataset.s); toast(tr('Accepted')); return render(); }
      case 'gapno': { const g = b.dataset.g, why = prompt(tr('What should the shop explain?')) || ''; const x = Object.assign({}, GAPS[g], { rej: { by: AUTH.name, t: Date.now(), why: why.trim() } }); put('gap', g, x, +b.dataset.s); toast(tr('Sent back to the shop')); return render(); }
      case 'mypin': { const p = $('#mypin').value; if (!/^\d{4,8}$/.test(p)) return toast(tr('The PIN is 4 to 8 digits.')); try { const r = await rpc('lx_set_pin', { p_user: AUTH.user, p_pin: AUTH.pin, p_target: AUTH.user, p_new: p }); if (r && r.ok) { AUTH.pin = p; LS.set('lx_auth', AUTH); toast(tr('PIN changed')); $('#mypin').value = ''; } else toast(tr('It could not be changed.')); } catch (x) { toast(tr('No internet.')); } return; }
      case 'savesettings': return saveSettings();
      case 'tgset': { const k = $('#tg_tok').value.trim(); try { const r = await rpc('lx_tg_set', { p_user: AUTH.user, p_pin: AUTH.pin, p_token: k }); toast(r && r.ok ? tr('Token saved. Now send the bot a message and tap Link.') : tr('That does not look like a bot token.'), 4500); $('#tg_tok').value = ''; } catch (x) { toast(tr('No internet.')); } return tgState(); }
      case 'tglink': { b.disabled = true; let r = null; for (let i = 0; i < 4; i++) { try { r = await rpc('lx_tg_link', { p_user: AUTH.user, p_pin: AUTH.pin }); } catch (x) { r = null; } if (r && r.ok && r.state === 'waiting') await new Promise(z => setTimeout(z, 1500)); else break; } b.disabled = false;
        toast(!r ? tr('No internet.') : r.state === 'linked' ? tr('Linked. A message was sent to Telegram.') : r.state === 'no_message' ? tr('No message found. Send the bot a message, wait a few seconds, then tap Link again.') : r.error === 'bad_token' ? tr('The token is wrong.') : r.error === 'no_token' ? tr('Save the token first.') : tr('Try again in a few seconds.'), 5000); return tgState(); }
      case 'tgtest': { try { const r = await rpc('lx_tg_send', { p_user: AUTH.user, p_pin: AUTH.pin, p_text: '🧺 ' + tr('Test message from Laundry Manager') }); toast(r && r.ok && r.sent ? tr('Sent.') : tr('Not sent. Link Telegram first.')); } catch (x) { toast(tr('No internet.')); } return; }
      case 'migcheck': try { await Migrate.check(true); } catch (x) { toast(tr('No internet.')); } return render();
      case 'backup': { const txt = JSON.stringify({ app: 'laundry', kind: 'backup2', at: Date.now(), settings: SET, tickets: T, expenses: EXP, prices: PR }); const u = URL.createObjectURL(new Blob([txt], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = 'laundry-backup-' + today() + '.json'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return; }
      case 'signout': if (Object.keys(DB.dirty).length && !confirm(tr('Some changes are not sent yet. Sign out anyway? They stay on this phone and are sent when you sign in again with this account.'))) return; AUTH = null; LS.del('lx_auth'); sheet = null; pick = null; return render();
    }
  });
  async function saveSettings() {
    const n = +$('#st_n').value, names = SET.stores.map((x, i) => (($('#st_' + i) || {}).value || '').trim() || 'Shop ' + (i + 1));
    if (new Set(names.slice(0, n).map(x => x.toLowerCase())).size < n) return toast(tr('Two shops have the same name.'));
    const dd = Math.round(num($('#st_dd').value)), gd = Math.round(num($('#st_gap').value)), od = Math.round(num($('#st_old').value));
    if (!(dd >= 0 && dd <= 60) || !(gd >= 1 && gd <= 30) || !(od >= 30 && od <= 720)) return toast(tr('Check the numbers: days until ready 0–60, missing number 1–30, penalty 30–720.'), 4000);
    const pins = []; for (let i = 0; i < 8; i++) { const p = (($('#sp_' + i) || {}).value || '').trim(); if (p) { if (!/^\d{4,8}$/.test(p)) return toast(tr('A shop PIN is 4 to 8 digits.')); pins.push([i, p]); } }
    const old = SET.stores.slice();
    put('setting', 'main', Object.assign({}, SET, { stores: names, n, cur: $('#st_cur').value.replace(/[<>&"']/g, '').trim().slice(0, 8), dd, gapDays: gd, oldDays: od }), null);
    let bad = 0;
    try {
      for (let i = 0; i < 8; i++) if (names[i] !== old[i]) { const r = await rpc('lx_rename', { p_user: AUTH.user, p_pin: AUTH.pin, p_target: 's' + i, p_name: names[i] }); if (!r || !r.ok) bad++; }
      for (const [i, p] of pins) { const r = await rpc('lx_set_pin', { p_user: AUTH.user, p_pin: AUTH.pin, p_target: 's' + i, p_new: p }); if (!r || !r.ok) bad++; }
    } catch (x) { bad++; }
    toast(bad ? tr('Saved on this phone. Some names or PINs need the internet; try again later.') : tr('Saved.'), 4000); render(); loadAccounts();
  }
  function csv(A) {
    const h = ['Shop', 'Ticket', 'Customer', 'Phone', 'In', 'In (Ethiopian)', 'Due', 'Ready', 'Out', 'Pieces', 'Total', 'Paid', 'Balance', 'Status', 'Penalty', 'Note'];
    const safe = v => /^[=+\-@]/.test(String(v || '')) ? "'" + v : v;
    const rows = A.map(t => [shopName(t.s), t.no, safe(t.c), safe(t.ph), ymdOf(t.tin), D8.etText(ymdOf(t.tin), true), dueOf(t) || '', t.twash ? ymdOf(t.twash) : '', t.tout ? ymdOf(t.tout) : '', pcs(t), tot(t), paid(t), bal(t), LB[stt(t)], t.pen ? t.pen.a : '', safe(t.nt)]);
    const txt = '﻿' + [h].concat(rows).map(r => r.map(v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(',')).join('\n');
    const u = URL.createObjectURL(new Blob([txt], { type: 'text/csv' })), l = document.createElement('a'); l.href = u; l.download = 'laundry-tickets-' + today() + '.csv'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  }

  /* ---------------- start ---------------- */
  I18N.onChange = () => { if (AUTH) render(); else renderLogin(); };
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  render(); loadAccounts();
  if (AUTH) Sync.run();
  window.LX = { get T() { return T; }, get SET() { return SET; }, get DB() { return DB; }, put, nextNo, gapsFor, allGaps, dupOf, Sync, rebuild, render, tot, bal, cashIn, D8, importOld, Migrate };
})();
