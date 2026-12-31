/* Laundry Manager 2.0
   Works offline: every phone keeps a working copy and sends its changes when there is internet.
   The newest change to a ticket wins. The admin phone sees all shops; a shop phone sees its own shop. */
(function () {
  'use strict';
  const SB = 'https://eyfzimqzvvoijemoabdi.supabase.co', SBK = 'sb_publishable_U8goWKWOUK6CpQF7kGjS_g_x7GBlgmP';
  const VERSION = '3.4.0';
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
    wash: I('<rect x="3" y="2" width="18" height="20" rx="2.5"/><circle cx="12" cy="13" r="5"/><path d="M7 6h.01M11 6h6M8 13.5c1.3-1.2 2.7 1.2 4 0s2.7-1.2 4 0"/>'),
    new: I('<path d="M12 5v14M5 12h14"/>'), list: I('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
    cal: I('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'), stock: I('<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>'),
    cash: I('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'), price: I('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
    more: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    rug: I('<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 7h8M8 11h8M8 15h8M4 21v1M8 21v1M12 21v1M16 21v1M20 21v1"/>'), msg: I('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'), x: I('<path d="M18 6 6 18M6 6l12 12"/>'), dl: I('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>')
  };

  /* ---------------- local data ---------------- */
  let AUTH = LS.get('lx_auth', null);
  let DB = LS.get('lx_db', null) || { rows: {}, last: 0, dirty: {}, owner: null };
  if (!DB.rows) DB = { rows: {}, last: 0, dirty: {}, owner: null };
  let T = [], EXP = [], PR = [], CST = [], CPT = [], GAPS = {}, WSH = {}, TRIP = [], MSG = [], NEED = [], THC = null, USU = null, HUBT = false, SET = {}, DK = null, GC = null, QC = {}, BOOK = null; // GC: missing numbers, worked out once per change
  const SET0 = { stores: Array.from({ length: 8 }, (_, i) => 'Shop ' + (i + 1)), n: 8, cur: 'birr', dd: 2, gapDays: 2, oldDays: 120, hub: 'Wash hub' };
  const HUB = 19; // the central washing place: its expenses and monthly costs are kept under this number
  let PREF = Object.assign({ cal: 'eu', msgLang: 'am' }, LS.get('lx_pref', {}));
  window.CAL_FIRST = PREF.cal; window.CLOCK = PREF.clk === 'eu' ? 'eu' : 'et';
  let saveFail = false;
  function persist() { saveFail = !LS.set('lx_db', DB); }
  function rebuild() {
    const R = DB.rows; T = []; EXP = []; PR = []; CST = []; CPT = []; GAPS = {}; WSH = {}; TRIP = []; MSG = []; NEED = []; let s = null;
    for (const k in R) { const r = R[k]; if (r.deleted) continue;
      if (r.kind === 'ticket') T.push(r.data); else if (r.kind === 'expense') EXP.push(r.data); else if (r.kind === 'price') PR.push(r.data);
      else if (r.kind === 'gap') GAPS[r.id] = r.data; else if (r.kind === 'cost') CST.push(r.data); else if (r.kind === 'carpet') CPT.push(r.data); else if (r.kind === 'wash') WSH[r.id] = r.data; else if (r.kind === 'trip') TRIP.push(r.data); else if (r.kind === 'wmsg') MSG.push(r.data); else if (r.kind === 'need') NEED.push(r.data); else if (r.kind === 'setting' && r.id === 'main') s = r.data; }
    SET = Object.assign({}, SET0, s || {});
    if (!Array.isArray(SET.stores) || !SET.stores.length) SET.stores = SET0.stores.slice();
    SET.stores = SET0.stores.map((d, i) => (typeof SET.stores[i] === 'string' && SET.stores[i].trim()) ? SET.stores[i].trim().slice(0, 40) : d);
    SET.n = Math.max(1, Math.min(8, Math.round(num(SET.n)) || 8));
    SET.hub = typeof SET.hub === 'string' && SET.hub.trim() ? SET.hub.trim().slice(0, 40) : 'Wash hub';
    PR.sort((a, b) => a.name.localeCompare(b.name)); DK = null; GC = null; QC = {}; BOOK = null; THC = null; USU = null; HUBT = T.some(t => t.s === HUB);
  }
  rebuild();
  let lastU = 0;
  function put(kind, id, data, store, deleted) {
    const key = kind + ':' + id, old = DB.rows[key];
    let u = Date.now(); if (old && u <= old.u) u = old.u + 1; if (u <= lastU) u = lastU + 1; lastU = u;
    DB.rows[key] = { kind, id, store: store == null ? null : store, data, u, deleted: !!deleted };
    DB.dirty[key] = 1; persist(); rebuild(); Sync.soon();
  }
  /* several changes in one go: written once, so ticking a long list stays quick */
  function putMany(L0) { L0.forEach(r => { const key = r[0] + ':' + r[1], old = DB.rows[key]; let u = Math.max(Date.now(), (old ? old.u : 0) + 1, lastU + 1); lastU = u; DB.rows[key] = { kind: r[0], id: r[1], store: r[3] == null ? null : r[3], data: r[2], u, deleted: false }; DB.dirty[key] = 1; }); persist(); rebuild(); Sync.soon(); }
  const saveTicket = t => put('ticket', t.id, t, t.s);
  const isAdmin = () => AUTH && AUTH.role === 'admin';
  const myStore = () => (AUTH && AUTH.role === 'shop' ? AUTH.store : null);
  const shopIdx = () => Array.from({ length: SET.n }, (_, i) => i).filter(i => myStore() == null || i === myStore()).concat(myStore() == null && (SET.washNew || HUBT) ? [HUB] : []); // the wash is one more place once it has walk-in tickets
  const shopName = i => i === HUB ? SET.hub : (SET.stores[i] || 'Shop ' + (i + 1));
  const money = n => (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }) + (SET.cur ? ' ' + SET.cur : '');

  /* ---------------- tickets ---------------- */
  const itemsTot = t => t.bulk ? (num(t.bulk.a) || 0) : sum(t.it || [], i => (num(i.q) || 0) * (num(i.p) || 0));
  const tot = t => itemsTot(t) + (num(t.xp) || 0) + (t.pen ? num(t.pen.a) || 0 : 0);
  /* Services: each price can have a price for wash and iron, iron only and dry clean. */
  const SVC = { w: 'Wash and iron', i: 'Iron only', d: 'Dry clean' };
  const svcName = k => tr(SVC[k] || SVC.w);
  /* Express: a percent added for next-morning or same-day delivery (set by the admin in Prices). */
  const xpPct = sv => sv === 'same' ? (num(SET.xpS) || 0) : sv === 'next' ? (num(SET.xpN) || 0) : 0;
  const xpOf = (sv, sub) => r2(sub * xpPct(sv) / 100);
  const pcs = t => t.bulk ? (num(t.bulk.q) || 0) : sum(t.it || [], i => num(i.q) || 0);
  const paid = t => sum(t.pay || [], p => num(p.a) || 0);
  const bal = t => r2(tot(t) - paid(t));
  const dueOf = t => t.rw ? t.rw.due : t.due;
  const stt = t => t.vd ? 'void' : t.rw ? 'rewash' : t.tout ? 'out' : t.twash ? 'ready' : t.part ? 'part' : 'wash';
  const LB = { wash: 'At wash', part: 'Partly back', ready: 'Ready', rewash: 'Rewash', out: 'Delivered', void: 'Voided' };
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
    const L = T.filter(t => t.s === store && !t.op && !t.gf && Number.isFinite(nv(t.no))).sort((a, b) => b.tin - a.tin);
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
    // the order of numbers is checked only for tickets written in this app (they carry "by"); tickets brought in
    // from the old app were not numbered in order, but their numbers still count as used
    const ns = [...new Set(T.filter(t => t.s === store && t.by && !t.op && t.tin >= since && Number.isFinite(nv(t.no))).map(t => nv(t.no)))].sort((a, b) => a - b), out = [];
    if (ns.length < 2) return [];
    for (let i = 0; i < ns.length - 1; i++) {
      const a = ns[i], b = ns[i + 1]; if (b - a <= 1) continue;
      if ((used.get(b) || 0) > cut) continue;
      const since_ = used.get(b);
      if (b - a > 3000) { out.push({ id: store + '-j' + (a + 1) + '-' + (b - 1), store, no: (a + 1) + '–' + (b - 1), jump: true, since: since_ }); continue; }
      // only numbers that were never used are missing; a long empty stretch is one item
      let run = [];
      const flush = () => { if (!run.length) return; if (run.length > 30) out.push({ id: store + '-j' + run[0] + '-' + run[run.length - 1], store, no: run[0] + '–' + run[run.length - 1], jump: true, since: since_ }); else run.forEach(n => out.push({ id: store + '-' + n, store, no: String(n), since: since_ })); run = []; };
      for (let n = a + 1; n < b; n++) { if (used.has(n)) flush(); else run.push(n); }
      flush();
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
        this.state = 'ok'; this.err = ''; rcSync(); limPull();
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
  const blank = () => ({ s: myStore() != null ? myStore() : AUTH && AUTH.role === 'wash' ? HUB : 0, no: '', noAuto: true, c: '', ph: '', mode: PREF.mode || 'count', bq: '', ba: '', it: [{ d: '', q: 1, p: '', k: 'w' }], sv: '', star: false, nt: '', pre: '', py: '', pb: '', due: addDays(today(), SET.dd), dueA: true, kind: 'new', st: 'wash' });
  let F = blank();
  const L = { q: '', st: 'active', s: 'all', d1: '', d2: '', pay: '', sp: '', open: null, panel: '', more: false };
  let CM = { k: null, sel: today() }, CASH = { k: null }, SFILT = String(PREF.stkShop == null ? 'all' : PREF.stkShop);

  /* ---------------- rendering ---------------- */
  function toast(s, ms) { const e = $('#toast'); e.textContent = s; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), ms || 2600); }
  const TABS = () => isWash() ? [['wash', 'Clothes', IC.wash]].concat(SET.washNew ? [['walk', 'Walk-ins', IC.new]] : [], [['wmsg', 'Messages', IC.msg], ['wneed', 'Stock', IC.stock], ['more', 'More', IC.more]]) : [['new', 'New', IC.new], ['list', 'Tickets', IC.list], ['cal', 'Calendar', IC.cal], ['stock', 'Stock', IC.stock]].concat(washOn() ? [['wash', 'Wash', IC.wash]] : [], [['cash', 'Cash', IC.cash], isAdmin() ? ['carpet', 'Carpets', IC.rug] : ['prices', 'Prices', IC.price], ['more', 'More', IC.more]]);
  function navBadges() {
    if (isWash()) { const o = {}, n = wLive().filter(t => wst(t) === 'sent').length, u = wUnread(), r = wNeedN(); if (n) o.wash = n; if (u) o.wmsg = u; if (r) o.wneed = r; return o; }
    const g = allGaps(), b = {};
    const qr = Object.keys(GAPS).filter(k => /^q-/.test(k) && !GAPS[k].ok).map(k => GAPS[k]), gapN = isAdmin() ? g.filter(x => x.st === 'waiting').length + qr.filter(x => x.reason && !(x.rej && x.rej.t > x.t)).length : g.filter(x => x.st === 'open' || x.st === 'rejected').length + qr.filter(x => x.rej && !(x.reason && x.t > x.rej.t)).length;
    if (washOn()) { const n = wUnread() + (isAdmin() ? wNeedN() : 0); if (n) b.wash = n; }
    const oldN = live().filter(t => isOld(t) && !t.pen).length;
    if (gapN + (isAdmin() ? oldN : 0)) b.stock = gapN + (isAdmin() ? oldN : 0);
    const oldP = PR.filter(p => Date.now() - (p.t || 0) > 180 * 864e5).length; if (isAdmin() && oldP) b.more = oldP;
    if (isAdmin()) { const td = today(), n = CPT.filter(o => !o.vd && ((o.st === 'booked' && o.pick && o.pick.date <= td) || ((o.st === 'ready' || o.st === 'out') && o.del && o.del.home && o.del.date <= td))).length; if (n) b.carpet = n; }
    return b;
  }
  function renderNav() {
    const b = navBadges();
    $('#navIn').innerHTML = TABS().map(x => '<button type="button" data-tab="' + x[0] + '"' + (tab === x[0] || (tab === 'new' && x[0] === 'walk') || (tab === 'cust' && x[0] === 'list') || (tab === 'prices' && x[0] === 'more' && isAdmin()) ? ' aria-current="page"' : '') + '>' + x[2] + '<span>' + esc(I18N.lang === 'am' && x[0] === 'cal' ? 'ቀናት' : x[1]) + '</span>' + (b[x[0]] ? '<span class="badge">' + b[x[0]] + '</span>' : '') + '</button>').join('');
  }
  /* The strip on top: today's work, then one button for every kind of problem. Each button opens the list where it can be solved. */
  const BARK = ['late', 'part', 'gap', 'unc'];
  function renderBar() {
    if (!AUTH || isWash()) { $('#bar').innerHTML = saveFail ? '<div class="note bad">' + esc(tr('This phone’s storage is full. Changes may not be kept.')) + '</div>' : ''; return; }
    const td = today(), P = live().filter(t => !t.tout && dueOf(t) === td), rd = P.filter(t => stt(t) === 'ready').length, n = {}; let all = 0;
    shopIdx().forEach(i => issues(i).forEach(x => { if (x.st !== 'ok') { n[x.c] = (n[x.c] || 0) + 1; all++; } }));
    const b = (a, v, c, x) => '<button type="button" class="' + c + '" data-a="' + a + '"' + (v ? ' data-v="' + v + '"' : '') + '>' + x + ' <i aria-hidden="true">›</i></button>';
    const there = tab === 'stock' && STK.view === 'check'; // the same buttons are already on that page
    let h = there ? '' : '<div class="bar">' + b('today', '', 'w', '<b>' + esc(tr('Today')) + ':</b> ' + (P.length ? '<b>' + P.length + '</b> ' + esc(tr('to deliver')) + ' · ' + rd + ' ' + esc(tr('ready')) + ' · ' + (P.length - rd) + ' ' + esc(tr('at wash')) : esc(tr('nothing due')))) +
      BARK.filter(k => n[k]).map(k => { const q = QK.find(x => x[0] === k); return b('goq', k, k === 'unc' ? '' : 'bad', q[1] + ' <b>' + n[k] + '</b> ' + esc(tr(q[4]))); }).join('') +
      (all ? b('goq', 'all', 'w', '⚠ <b>' + all + '</b> ' + esc(tr('need attention: see all'))) : '') + '</div>';
    if (isAdmin()) { const dueC = costsDue(7); if (dueC.length) h += '<button type="button" class="note warn" data-a="gotocosts" style="width:100%;text-align:left;border:0;cursor:pointer;margin:6px 0 0">💳 ' + dueC.length + ' ' + esc(tr('payments due soon (rent, salaries, bills)')) + '</button>'; }
    if (saveFail) h += '<div class="note bad" style="margin:6px 0 0">' + esc(tr('This phone’s storage is full. Changes may not be kept.')) + '</div>';
    $('#bar').innerHTML = h;
  }
  /* What is typed or chosen in an open box (amount, how it was paid, pieces, note) survives a redraw of the same box. */
  function keepPanel(draw) {
    const old = {}; $$('.panel[data-pk]').forEach(p => { const v = old[p.dataset.pk] = {}; p.querySelectorAll('input[id],select[id]').forEach(x => { v[x.id] = x.value; }); });
    draw();
    $$('.panel[data-pk]').forEach(p => { const v = old[p.dataset.pk]; if (!v) return;
      p.querySelectorAll('input[id],select[id]').forEach(x => { if (v[x.id] === undefined) return; x.value = v[x.id]; if (x.type === 'date') { const l = x.closest('label'), s = l && l.querySelector('[data-et-for]'); if (s) s.innerHTML = dateHtml(x.value); } });
      p.querySelectorAll('[data-pmx]').forEach(x => pmPut(x.dataset.pmx, v[x.dataset.pmx + 'y'], v[x.dataset.pmx + 'b'])); });
  }
  let lastTab = null;
  function render() { keepPanel(render0); }
  const calNow = () => { window.CAL_FIRST = ['stock', 'wash', 'wmsg', 'wneed', 'walk'].indexOf(tab) >= 0 ? 'et' : PREF.cal; }; // Stock always shows the Ethiopian date first
  function render0() {
    if (AUTH && !TABS().some(x => x[0] === tab) && (isWash() || tab === 'wash') && !(isWash() && tab === 'new' && SET.washNew)) tab = isWash() ? (['list', 'cust', 'cal'].indexOf(tab) >= 0 && SET.washNew ? 'walk' : 'wash') : 'new';
    calNow(); if (!AUTH) return renderLogin(); $('#srchBtn').hidden = isWash();
    $('#top').hidden = false; $('#nav').hidden = false;
    $('#who').textContent = isWash() ? meName() : (isAdmin() ? tr('Admin') : shopName(myStore())) + (AUTH.name && !isAdmin() && AUTH.name !== shopName(myStore()) ? ' · ' + AUTH.name : '');
    $('#langTxt').textContent = I18N.lang === 'am' ? 'EN' : 'አማ';
    renderNav(); renderBar(); pill();
    const V = { wash: vWash, wmsg: vMsgs, wneed: vNeeds, walk: vWalk, carpet: vCarpet, cust: vCust, new: vNew, list: vList, cal: vCal, stock: vStock, cash: vCash, prices: vPrices, more: vMore };
    const app = $('#app'); app.innerHTML = '<div' + (lastTab === tab ? '' : ' class="fade"') + '>' + (V[tab] || vNew)() + '</div>'; lastTab = tab; { const on = $('.shtabs [aria-selected=true]'); if (on) on.parentNode.scrollLeft = on.offsetLeft - (on.parentNode.clientWidth - on.offsetWidth) / 2; const q = $('.qk.strip [aria-selected=true]'); if (q) q.parentNode.scrollLeft = q.offsetLeft - 60; }
    if (tab === 'new') { updTotal(); noHint(); }
    if (tab === 'list') renderListBody();
    renderSheet0();
  }
  function softRender() {
    if (!AUTH) return;
    renderNav(); renderBar();
    if (sheet && sheet.k === 'wth' && !WD.x && !WD.im.length) { READ[sheet.id] = Date.now(); renderSheet(); }
    const f = document.activeElement;
    if (sheet || tab === 'new' || L.open || (f && f.closest && f.closest('#app') && /^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName)) || (tab === 'wneed' && WD.rq)) { if (tab === 'new') noHint(); return; }
    if (tab === 'list') renderListBody(); else render();
  }
  const shopSel = (attr, sel, any) => '<select ' + attr + '>' + (any ? '<option value="all"' + (sel === 'all' ? ' selected' : '') + '>' + esc(tr('All shops')) + '</option>' : '') + shopIdx().map(i => '<option value="' + i + '"' + (String(sel) === String(i) ? ' selected' : '') + '>' + esc(shopName(i)) + '</option>').join('') + '</select>';
  /* ---------- Day limits: on a holiday or when the power is off, only so many tickets can be given for a day ----------
     A limit is kept in the settings: { id, a: first day, z: last day, n: most tickets a day (0 = closed), s: 'all' (all shops together) | 'each' | shop number, why }.
     A shop phone has only its own tickets, so the number given by the other shops comes from the server (LIMC). */
  let LIMC = LS.get('lx_limc', { at: 0, days: {} });
  const lims = () => Array.isArray(SET.lim) ? SET.lim : [];
  const lday = t => t.rw ? t.rw.due : t.part && !t.twash ? t.part.due : t.due;
  const limN = (r, d, s, ex) => { const own = isWash() ? HUB : myStore(); let n = 0;
    T.forEach(t => { if (lday(t) !== d || t.vd || (ex && ex.indexOf(t.id) >= 0) || (t.tout && !t.rw && ymdOf(t.tout) !== d)) return; if (r.s === 'all' ? own == null || t.s === own : t.s === (r.s === 'each' ? s : +r.s)) n++; });
    return n + (r.s === 'all' && own != null ? +(LIMC.days || {})[d] || 0 : 0); };
  const limsOn = (d, s) => lims().filter(r => d >= r.a && d <= r.z && (r.s === 'all' || r.s === 'each' || s == null || +r.s === +s));
  /* the limit that matters most on a day: the one with the fewest places left. over = no place for `add` more */
  function limAt(d, s, ex, add) {
    if (!/^\d{4}-/.test(d || '') || d < today()) return null;
    return limsOn(d, s).filter(r => s != null || r.s === 'all').map(r => { const c = limN(r, d, s, ex); return { r, c, left: r.n - c, over: c + (add == null ? 1 : add) > r.n }; }).sort((x, y) => (y.over - x.over) || x.left - y.left)[0] || null;
  }
  function limFree(d, s, dir, ex, add) { for (let i = 0; i < 90; i++, d = addDays(d, dir)) { if (d < today()) return ''; const x = limAt(d, s, ex, add); if (!x || !x.over) return d; } return ''; }
  const limTxt = x => (x.r.n === 0 ? tr('Closed: no tickets for this day') : x.over ? tr('This day is full') + ': ' + x.c + ' / ' + x.r.n : x.c + ' / ' + x.r.n + ' ' + tr('given for this day')) + (x.r.why ? ' · ' + x.r.why : '');
  /* true = the date may be used. A shop is stopped; the admin is asked. */
  function limOk(d, s, ex, add) {
    const x = limAt(d, s, ex, add); if (!x || !x.over) return true;
    if (isAdmin()) return confirm(both(d) + '\n' + limTxt(x) + '\n\n' + tr('You are the admin. Give this day anyway?'));
    const f = limFree(d, s, 1, ex, add); toast('⛔ ' + limTxt(x) + '. ' + (f ? tr('Next free day') + ': ' + both(f) : ''), 5000); return false;
  }
  function limNote(d, s, ex, moved) {
    const x = limAt(d, s, ex); if (!x) return moved ? '<span class="limn"><b>📅 ' + esc(tr('The usual day is full, so the next free day was chosen.')) + '</b></span>' : '';
    if (!x.over) return '<span class="limn">' + (moved ? '<b>📅 ' + esc(tr('The usual day is full, so the next free day was chosen.')) + '</b>' : '') + '⚠ ' + esc(limTxt(x)) + '</span>';
    const f = limFree(d, s, 1, ex), g = limFree(d, s, -1, ex), b = y => y ? '<button type="button" data-a="limpick" data-v="' + y + '">' + esc(both(y)) + '</button>' : '';
    return '<span class="limn bad" role="alert"><b>⛔ ' + esc(limTxt(x)) + '</b>' + (f || g ? esc(tr('Free days')) + ':' : '') + '<span class="qd">' + b(g) + b(f) + '</span></span>';
  }
  async function limPull() {
    if (!AUTH || isAdmin()) return; const L0 = lims().filter(r => r.s === 'all' && r.z >= today()); if (!L0.length || Date.now() - LIMC.at < 45000) return;
    const a = L0.reduce((m, r) => r.a < m ? r.a : m, '9999'), z = L0.reduce((m, r) => r.z > m ? r.z : m, '');
    try { const r = await rpc('lx_due_counts', { p_user: AUTH.user, p_pin: AUTH.pin, p_from: a < today() ? today() : a, p_to: z }); if (!r || !r.ok || !r.days) return; const ch = JSON.stringify(r.days) !== JSON.stringify(LIMC.days); LIMC = { at: Date.now(), days: r.days }; LS.set('lx_limc', LIMC); if (ch) softRender(); } catch (e) { /* the last known numbers stay */ }
  }
  /* The settings card */
  let LF = null; // the limit being written
  const limWho = r => r.s === 'all' ? tr('All shops together') : r.s === 'each' ? tr('Each shop on its own') : shopName(+r.s);
  const limDays = r => both(r.a) + (r.z > r.a ? ' – ' + both(r.z) : '');
  function limCard() {
    const A = lims().slice().sort((x, y) => x.a < y.a ? -1 : 1).filter(r => r.z >= today());
    let h = '<div class="card" id="limits"><h3 style="margin-top:0">🚦 ' + esc(tr('Limit a day')) + '</h3><p class="sub">' + esc(tr('For a holiday or a day without power. When a day is full, the shops cannot choose it and the app offers the next free day.')) + '</p>';
    A.forEach(r => { const S = r.s === 'each' ? shopIdx() : [r.s === 'all' ? null : +r.s], D0 = []; for (let d = r.a < today() ? today() : r.a, i = 0; d <= r.z && i < 62; d = addDays(d, 1), i++) S.forEach(s => { const c = limN(r, d, s); if (c) D0.push([d, s, c]); });
      const ov = D0.filter(x => x[2] > r.n), sh = (ov.length ? ov : D0).slice(0, 6);
      h += '<div class="limr"><b>' + (r.n ? '🚦 ' + esc(tr('At most')) + ' ' + r.n + ' ' + esc(tr('tickets a day')) : '⛔ ' + esc(tr('Closed'))) + (r.why ? ' · ' + esc(r.why) : '') + '</b><span>' + esc(limDays(r)) + '</span><small>' + esc(limWho(r)) + '</small>' +
        sh.map(x => '<button type="button" class="' + (x[2] > r.n ? 'down' : '') + '" data-a="limday" data-v="' + x[0] + '">' + (r.z > r.a ? esc(D8.etText(x[0])) + ': ' : '') + (x[1] != null && r.s === 'each' ? esc(shopName(x[1])) + ' ' : '') + x[2] + ' ' + esc(tr('given already')) + (x[2] > r.n ? ' · ' + (x[2] - r.n) + ' ' + esc(tr('too many: move some')) : '') + ' ›</button>').join('') +
        '<span class="row" style="margin-top:6px"><button type="button" class="btn ghost sm" data-a="limedit" data-v="' + esc(r.id) + '">' + esc(tr('Edit')) + '</button><button type="button" class="btn ghost sm" data-a="limdel" data-v="' + esc(r.id) + '">' + esc(tr('Remove')) + '</button></span></div>'; });
    if (!LF) return h + '<button type="button" class="btn wide" data-a="limnew" style="margin-top:10px">+ ' + esc(tr('Limit a day')) + '</button></div>';
    const H = holidaysBetween(today(), addDays(today(), 150)).slice(0, 6), sg = (k, v, o) => '<div class="seg" role="group">' + o.map(x => '<button type="button" data-a="limset" data-k="' + k + '" data-v="' + x[0] + '" aria-pressed="' + (v === x[0]) + '">' + esc(tr(x[1])) + '</button>').join('') + '</div>';
    return h + '<div class="limf">' + (H.length ? '<label class="f"><span class="l">' + esc(tr('Coming holidays')) + '</span></label><div class="chips wrap">' + H.map(x => '<button type="button" data-a="limhol" data-v="' + x.d + '" data-n="' + esc(x.n) + '" aria-pressed="' + (LF.a === x.d && LF.why === tr(x.n)) + '">' + esc(tr(x.n)) + ' · ' + esc(D8.etText(x.d)) + '</button>').join('') + '</div>' : '') +
      dateField('First day', 'data-lf="a" min="' + today() + '"', LF.a) + dateField('Last day', 'data-lf="z" min="' + LF.a + '"', LF.z) +
      '<label class="f"><span class="l">' + esc(tr('On these days')) + '</span></label>' + sg('m', LF.m, [['max', 'Only some tickets'], ['no', 'Closed: no tickets']]) +
      (LF.m === 'max' ? '<label class="f"><span class="l">' + esc(tr('Most tickets a day')) + '</span><input data-lf="n" id="limn" inputmode="numeric" autocomplete="off" maxlength="4" value="' + esc(LF.n) + '"></label>' : '') +
      '<label class="f"><span class="l">' + esc(tr('Counted for')) + '</span><select data-lf="s">' + [['all', tr(LF.m === 'max' ? 'All shops together' : 'All shops')]].concat(LF.m === 'max' ? [['each', tr('Each shop on its own')]] : [], shopIdx().map(i => [String(i), shopName(i)])).map(o => '<option value="' + o[0] + '"' + (LF.s === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>' +
      '<label class="f"><span class="l">' + esc(tr('Reason (optional, the shops see it)')) + '</span><input data-lf="why" maxlength="60" value="' + esc(LF.why) + '" placeholder="' + esc(tr('e.g. holiday, no power')) + '"></label>' +
      '<button type="button" class="btn wide" data-a="limsave" style="margin-top:10px">' + esc(tr('Save the limit')) + '</button><button type="button" class="btn ghost wide" data-a="limcan" style="margin-top:8px">' + esc(tr('Cancel')) + '</button></div></div>';
  }
  const limBlank = d => ({ id: '', a: d || addDays(today(), 1), z: d || addDays(today(), 1), m: 'max', n: '', s: 'all', why: '' });
  const limPut = A => put('setting', 'main', Object.assign({}, SET, { lim: A }), null);
  function limSave() {
    const n = LF.m === 'no' ? 0 : Math.round(num(LF.n)); if (!/^\d{4}-/.test(LF.a) || !/^\d{4}-/.test(LF.z)) return toast(tr('Pick a date.'));
    if (LF.z < LF.a) return toast(tr('The last day is before the first day.')); if (LF.z < today()) return toast(tr('These days have passed.')); if (daysBetween(LF.a, LF.z) > 60) return toast(tr('At most 60 days in one limit.'));
    if (LF.m === 'max' && !(n >= 1 && n <= 9999)) { toast(tr('Write the most tickets a day, 1 or more.')); const e = $('#limn'); if (e) e.focus(); return; }
    const r = { id: LF.id || 'l' + Date.now().toString(36), a: LF.a, z: LF.z, n, s: LF.s === 'each' && !n ? 'all' : LF.s, why: LF.why.replace(/[<>]/g, '').trim().slice(0, 60) };
    limPut(lims().filter(x => x.id !== r.id && x.z >= addDays(today(), -30)).concat([r])); LF = null; toast(tr('Saved. The shops get it in a few seconds.'), 3500); render(); const c = $('#limits'); if (c) c.scrollIntoView({ block: 'start' });
  }

  /* how far a date is from today, in words: today, tomorrow, in 3 days, yesterday, 2 days ago */
  const relDay = v => { if (!/^\d{4}-\d\d-\d\d$/.test(v || '')) return ''; const n = Math.round((Date.parse(v + 'T12:00') - Date.parse(today() + 'T12:00')) / 864e5);
    return n === 0 ? tr('today') : n === 1 ? tr('tomorrow') : n === -1 ? tr('yesterday') : I18N.lang === 'am' ? 'ከ' + Math.abs(n) + ' ቀን ' + (n > 0 ? 'በኋላ' : 'በፊት') : n > 1 ? 'in ' + n + ' days' : -n + ' days ago'; };
  const dateHtml = v => /^\d{4}-\d\d-\d\d$/.test(v || '') ? '<b>' + esc(D8.etText(v, true)) + ' · ' + esc(relDay(v)) + '</b><span>' + esc(D8.euText(v, true)) + '</span>' : '<b>—</b><span>&nbsp;</span>';
  /* a date box with ‹ › to move one day back or forward, so the default date can be changed without opening the calendar */
  const dateField = (label, attr, val, help, quick, lim) => '<label class="f"><span class="l">' + esc(tr(label)) + '</span><span class="dstep"><button type="button" data-a="dstep" data-v="-1" aria-label="' + esc(tr('One day earlier')) + '">‹</button><input type="date" ' + attr + ' value="' + esc(val || '') + '"><button type="button" data-a="dstep" data-v="1" aria-label="' + esc(tr('One day later')) + '">›</button></span><span class="datee" data-et-for>' + dateHtml(val) + '</span>' + (quick ? '<span class="qd">' + [[1, 'Tomorrow'], [2, '2 days'], [3, '3 days'], [7, '1 week']].map(q => '<button type="button" data-a="dq" data-v="' + q[0] + '">' + (lim && (limAt(addDays(today(), q[0]), lim.s, lim.ex) || {}).over ? '⛔ ' : '') + esc(tr(q[1])) + '</button>').join('') + '</span>' : '') + (help ? '<small>' + esc(tr(help)) + '</small>' : '') + (lim ? '<span data-lim="' + esc(JSON.stringify({ s: lim.s, ex: lim.ex })) + '">' + limNote(val, lim.s, lim.ex, lim.moved) + '</span>' : '') + '</label>';
  const BANKS = ['CBE', 'BOA', 'Awash', 'Hibret', 'Berhan', 'Dashen', 'Wegagen', 'Nib', 'Coopbank', 'Abay', 'Zemen', 'Oromia', 'Bunna', 'Enat', 'Lion', 'Global', 'Amhara', 'Addis', 'Siinqee', 'Other'];
  const PML = { cash: 'Cash in hand', tele: 'Telebirr', bank: 'Bank' };
  /* How it was paid: one tap for cash, Telebirr or CBE; the other banks open a list. The choice is kept when the screen is drawn again. */
  const pmKey = (y, b) => y === 'tele' ? 'tele' : y === 'bank' ? ((b || 'CBE') === 'CBE' ? 'cbe' : 'bank') : 'cash';
  const pmSel = (id, y, b) => { const k = pmKey(y, b); return '<div class="pmx" data-pmx="' + id + '"><div class="seg pm" role="group" aria-label="' + esc(tr('Payment method')) + '">' + [['cash', tr('Cash')], ['tele', tr('Telebirr')], ['cbe', 'CBE'], ['bank', tr('Other bank')]].map(o => '<button type="button" data-a="pm" data-v="' + o[0] + '" aria-pressed="' + (k === o[0]) + '">' + esc(o[1]) + '</button>').join('') + '</div>' +
    '<input type="hidden" id="' + id + 'y" value="' + esc(y || 'cash') + '"><select id="' + id + 'b" data-pmb aria-label="' + esc(tr('Which bank')) + '"' + (k === 'bank' ? '' : ' hidden') + '>' + BANKS.map(x => '<option' + ((b || 'CBE') === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>'; };
  function pmPut(id, y, b) {
    const yi = $('#' + id + 'y'), bi = $('#' + id + 'b'); if (!yi || !bi) return;
    yi.value = y || 'cash'; if (y === 'bank') bi.value = b || 'CBE'; const k = pmKey(yi.value, bi.value); bi.hidden = k !== 'bank';
    yi.parentNode.querySelectorAll('[data-a=pm]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === k)));
    const o = id === 'fp' ? F : id === 'cpf' ? CP.form : null; if (o) { o.py = yi.value; o.pb = y === 'bank' ? bi.value : ''; }
  }
  const pmRead = id => { const y = ($('#' + id + 'y') || {}).value || 'cash', b = ($('#' + id + 'b') || {}).value || ''; return y === 'bank' && b ? { y, b } : { y }; };
  const pmTxt = t => [...new Set((t.pay || []).map(p => tr(PML[p.y] || PML.cash) + (p.y === 'bank' && p.b ? ' ' + p.b : '')))].join(', ');
  /* Every payment is money received. A payment with no method counts as cash in hand; each bank is listed on its own. */
  const methodOf = p => p.y === 'tele' ? 'Telebirr' : p.y === 'bank' ? 'Bank: ' + (p.b || '?') : 'Cash in hand';
  const methodName = m => m.indexOf('Bank: ') === 0 ? tr('Bank') + ': ' + (m.slice(6) === '?' ? tr('bank not named') : m.slice(6)) : tr(m);
  function payBreak(stores, a, z) {
    const M = {}; T.forEach(t => { if (stores && stores.indexOf(t.s) < 0) return; (t.pay || []).forEach(p => { if (p.k === 'open') return; const d = ymdOf(p.t); if (d < a || d > z) return;
      const k = methodOf(p), x = M[k] = M[k] || { n: 0, a: 0, by: {} }; x.n++; x.a += num(p.a) || 0; x.by[t.s] = (x.by[t.s] || 0) + (num(p.a) || 0); }); });
    return Object.keys(M).sort((x, y) => (x === 'Cash in hand' ? 0 : x === 'Telebirr' ? 1 : 2) - (y === 'Cash in hand' ? 0 : y === 'Telebirr' ? 1 : 2) || M[y].a - M[x].a).map(k => Object.assign({ k }, M[k]));
  }
  function payTable(stores, a, z, perShop) {
    const R = payBreak(stores, a, z), cols = perShop ? stores.filter(i => R.some(r => r.by[i])) : [];
    if (!R.length) return '<p class="sub">' + esc(tr('No money received yet.')) + '</p>';
    return '<div class="sc"><table><tr><th>' + esc(tr('How it was paid')) + '</th><th>' + esc(tr('Payments')) + '</th>' + cols.map(i => '<th>' + esc(shopName(i)) + '</th>').join('') + '<th>' + esc(tr('Total')) + '</th></tr>' +
      R.map(r => '<tr><td>' + esc(methodName(r.k)) + '</td><td>' + r.n + '</td>' + cols.map(i => '<td>' + esc(money(r.by[i] || 0)) + '</td>').join('') + '<td><b>' + esc(money(r.a)) + '</b></td></tr>').join('') +
      '<tr class="tt"><td>' + esc(tr('All money received')) + '</td><td>' + sum(R, r => r.n) + '</td>' + cols.map(i => '<td>' + esc(money(sum(R, r => r.by[i] || 0))) + '</td>').join('') + '<td>' + esc(money(sum(R, r => r.a))) + '</td></tr></table></div>';
  }
  const payLine = (stores, d) => payBreak(stores, d, d).map(r => esc(methodName(r.k)) + ' ' + esc(money(r.a))).join(' · ') || esc(tr('No money received yet.'));

  /* ---------- New ticket ---------- */
  function priceOf(name, k) { const n = String(name || '').trim().toLowerCase(); const p = PR.find(x => x.name.toLowerCase() === n); if (!p) return null; const v = k === 'i' ? p.pi : k === 'd' ? p.pd : p.price; return v == null || v === '' ? null : v; }
  function vNew() {
    if (F.noAuto && !F.eid) F.no = nextNo(F.s);
    const ed = !!F.eid;
    let h = '<h1>' + esc(tr(ed ? 'Edit ticket' : 'Receive clothes')) + '</h1><div class="card">';
    if (!ed && !isWash()) h += '<div class="seg" role="group" aria-label="' + esc(tr('Entry type')) + '"><button type="button" data-a="kind" data-v="new" aria-pressed="' + (F.kind !== 'open') + '">' + esc(tr('New clothes')) + '</button><button type="button" data-a="kind" data-v="open" aria-pressed="' + (F.kind === 'open') + '">' + esc(tr('Already in the shop')) + '</button></div>';
    if (F.kind === 'open' && !ed) h += '<label class="f"><span class="l">' + esc(tr('Where are they now?')) + '</span><select data-k="st"><option value="wash"' + (F.st !== 'ready' ? ' selected' : '') + '>' + esc(tr('At wash')) + '</option><option value="ready"' + (F.st === 'ready' ? ' selected' : '') + '>' + esc(tr('Ready in the shop')) + '</option></select></label>';
    if (myStore() == null && !isWash()) h += '<label class="f"><span class="l">' + esc(tr('Shop')) + '</span>' + shopSel('data-k="s"' + (ed ? ' disabled' : ''), F.s) + '</label>';
    h += '<label class="f"><span class="l">' + esc(tr('Ticket number')) + '</span><input id="fno" data-k="no" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="1234" value="' + esc(F.no) + '"><div class="hint" id="noHint" aria-live="polite"></div></label>';
    h += '<div class="g2"><label class="f"><span class="l">' + esc(tr('Customer')) + '</span><input data-k="c" autocomplete="off" autocapitalize="words" enterkeyhint="next" maxlength="60" value="' + esc(F.c) + '"></label>' +
      '<label class="f"><span class="l">' + esc(tr('Phone')) + '</span><input data-k="ph" type="tel" inputmode="tel" autocomplete="off" maxlength="20" placeholder="09…" value="' + esc(F.ph) + '"></label></div><div class="sug" id="cnSug" hidden></div><div class="hint info" id="phHint">' + custHint() + '</div>';
    h += '<h3>' + esc(tr('Clothes')) + '</h3><div class="seg" role="group" aria-label="' + esc(tr('How to enter the clothes')) + '"><button type="button" data-a="mode" data-v="count" aria-pressed="' + (F.mode === 'count') + '">' + esc(tr('Total only')) + '</button><button type="button" data-a="mode" data-v="items" aria-pressed="' + (F.mode === 'items') + '">' + esc(tr('Item by item')) + '</button></div>';
    if (F.mode === 'count') h += '<div class="g2"><label class="f"><span class="l">' + esc(tr('Number of clothes')) + '</span><input data-k="bq" inputmode="numeric" autocomplete="off" value="' + esc(F.bq) + '"></label><label class="f"><span class="l">' + esc(tr('Total price')) + '</span><input data-k="ba" inputmode="decimal" autocomplete="off" value="' + esc(F.ba) + '"></label></div>';
    else {
      h += F.it.map((x, i) => '<div class="iitem"><input data-i="' + i + '" data-f="d" autocomplete="off" autocapitalize="sentences" enterkeyhint="next" placeholder="' + esc(tr('Shirt, suit…')) + '" aria-label="' + esc(tr('Item')) + '" value="' + esc(x.d) + '"><div class="sug" id="itSug' + i + '" hidden></div><select data-i="' + i + '" data-f="k" aria-label="' + esc(tr('Service')) + '">' + Object.keys(SVC).map(k => '<option value="' + k + '"' + ((x.k || 'w') === k ? ' selected' : '') + '>' + esc(svcName(k)) + '</option>').join('') + '</select><input data-i="' + i + '" data-f="q" inputmode="numeric" aria-label="' + esc(tr('How many')) + '" value="' + esc(x.q) + '"><input data-i="' + i + '" data-f="p" inputmode="decimal" aria-label="' + esc(tr('Price each')) + '" placeholder="' + esc(tr('Price')) + '" value="' + esc(x.p) + '"><button type="button" data-a="rmrow" data-i="' + i + '" aria-label="' + esc(tr('Remove')) + '">' + IC.x + '</button></div>').join('') +
        '<button class="btn ghost sm" type="button" data-a="addrow" style="margin-top:8px">+ ' + esc(tr('Add item')) + '</button>' + (PR.length ? '' : '<p class="sub">' + esc(tr('Tip: add your prices in the Prices tab, then the price fills in by itself.')) + '</p>');
    }
    if (!ed) h += '<label class="f"><span class="l">' + esc(tr(F.kind === 'open' ? 'Already paid (optional)' : 'Paid now (optional)')) + '</span><input data-k="pre" inputmode="decimal" autocomplete="off" value="' + esc(F.pre) + '"></label>' + pmSel('fp', F.py, F.pb);
    h += '<button class="btn ' + (F.star ? '' : 'ghost') + ' wide" type="button" data-a="star">' + (F.star ? '⭐ ' + esc(tr('Special attention')) : '☆ ' + esc(tr('Mark for special attention'))) + '</button>' +
      '<label class="f"><span class="l">' + esc(tr('Note (optional)')) + '</span><textarea data-k="nt" maxlength="200" rows="2" placeholder="' + esc(tr('e.g. delicate silk, stain on collar')) + '">' + esc(F.nt) + '</textarea></label>' +
      (isWash() ? '' : '<div class="rcbox">' + (F.rc ? '<img class="rcthumb" alt="' + esc(tr('Paper receipt')) + '" src="data:image/jpeg;base64,' + F.rc.th + '"><span class="grow sub">🧾 ' + esc(tr('Receipt scanned')) + ' · ' + F.rc.kb + ' KB</span><button type="button" class="btn ghost sm" data-a="rcrm">' + esc(tr('Remove')) + '</button>' : '<button type="button" class="btn ghost wide" data-a="rcscan">📷 ' + esc(tr(ed ? 'Scan the paper receipt' : 'Scan the paper receipt (optional)')) + '</button>') + '</div>');
    if (F.dueA && !F.eid && !F.sv) F.due = limFree(addDays(today(), SET.dd), +F.s, 1) || addDays(today(), SET.dd); // a full day is never the default
    h += '<h3>' + esc(tr('Delivery')) + '</h3><div class="seg" role="group" aria-label="' + esc(tr('Delivery speed')) + '">' + [['', 'Standard'], ['next', 'Next morning'], ['same', 'Same day']].map(o => '<button type="button" data-a="sv" data-v="' + o[0] + '" aria-pressed="' + (F.sv === o[0]) + '">' + esc(tr(o[1])) + (xpPct(o[0]) ? ' <small>+' + xpPct(o[0]) + '%</small>' : '') + '</button>').join('') + '</div>' +
      dateField('Delivery date', 'data-k="due"', F.due, '', 1, { s: +F.s, ex: F.eid ? [F.eid] : [], moved: F.dueA && F.due !== addDays(today(), SET.dd) });
    h += '<p class="big-total" id="ftot"></p><button class="btn wide" type="button" data-a="save">' + esc(tr(ed ? 'Save changes' : 'Save ticket')) + '</button>' + (ed || PREF.noPrint ? '' : '<button class="btn ghost wide" type="button" data-a="saveprint">🖨 ' + esc(tr('Save and print')) + '</button>') + (ed ? '<button class="btn ghost wide" type="button" data-a="canedit">' + esc(tr('Cancel')) + '</button>' : '') + '</div>';
    return h;
  }
  function fSub() { return F.mode === 'count' ? (num(F.ba) || 0) : sum(F.it, i => (num(i.q) || 0) * (num(i.p) || 0)); }
  function fTot() { const s0 = fSub(); return s0 + xpOf(F.sv, s0); }
  function fPcs() { return F.mode === 'count' ? (num(F.bq) || 0) : sum(F.it, i => num(i.q) || 0); }
  function updTotal() { const e = $('#ftot'); if (!e) return; const t = fTot(), p = num(F.pre) || 0; const xq = xpOf(F.sv, fSub()); e.textContent = tr('Total') + ' ' + money(t) + (xq ? ' (' + tr('incl. express') + ' +' + xpPct(F.sv) + '% ' + money(xq) + ')' : '') + ' · ' + fPcs() + ' ' + tr('pcs') + (p ? ' · ' + tr('Balance') + ' ' + money(t - p) : ''); }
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
  function saveTicketForm(andPrint) {
    const no = F.no.trim(), es = [];
    if (!/^\d{1,8}$/.test(no)) es.push('Ticket number: numbers only, up to 8 digits.');
    else if (dupOf(F.s, no, F.eid)) es.push('This number is already used in this shop.');
    let it = [], bulk = null;
    if (F.mode === 'count') { const q = num(F.bq), a = num(F.ba); if (!(q > 0) || q % 1) es.push('Enter how many clothes.'); if (!(a >= 0)) es.push('Enter the total price.'); bulk = { q, a: r2(a) }; }
    else { it = F.it.filter(x => String(x.d).trim() || num(x.p)).map(x => { const o = { d: String(x.d).trim(), q: num(x.q) || 1, p: num(x.p) || 0 }; if (x.k && x.k !== 'w' && SVC[x.k]) o.k = x.k; return o; }); if (!it.length) es.push('Add at least one item.'); if (it.some(x => x.q <= 0 || x.p < 0 || !Number.isFinite(x.p))) es.push('No negative or empty amounts.'); }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(F.due || '')) es.push('Pick a delivery date.');
    const sub = F.mode === 'count' ? (bulk ? bulk.a : 0) : sum(it, x => x.q * x.p), xp = xpOf(F.sv, sub), total = sub + xp, pre = num(F.pre) || 0;
    if (pre < 0 || pre > total + 0.005) es.push('The amount paid is more than the total.');
    const pd = String(F.ph || '').replace(/\D/g, ''); if (String(F.ph || '').trim() && (pd.length < 9 || pd.length > 13)) es.push('The phone number looks wrong.');
    if (es.length) { toast(tr(es[0]), 3500); const n = $('#fno'); if (/number/.test(es[0]) && n) n.focus(); return; }
    { const o = F.eid ? T.find(x => x.id === F.eid) : null; if ((!o || dueOf(o) !== F.due) && !limOk(F.due, +F.s, F.eid ? [F.eid] : [])) return; }
    const now = Date.now();
    if (F.eid) {
      const t = T.find(x => x.id === F.eid); if (!t) return;
      if (total + (t.pen ? t.pen.a : 0) < paid(t) - 0.005) return toast(tr('The new total is less than what was already paid.'));
      const tt = JSON.parse(JSON.stringify(t));
      Object.assign(tt, { no, c: F.c.trim(), ph: F.ph.trim(), sv: F.sv, star: F.star ? 1 : 0, nt: F.nt.trim().slice(0, 200), it, bulk });
      if (!bulk) delete tt.bulk; if (xp) tt.xp = xp; else delete tt.xp;
      if (F.rc && (!tt.rc || tt.rc.id !== F.rc.id)) { tt.rc = F.rc; lg(tt, 'receipt scanned', F.rc.kb + ' KB'); rcLink(F.rc.id, tt); } else if (!F.rc && tt.rc) delete tt.rc;
      if (tt.rw) tt.rw.due = F.due; else tt.due = F.due; lg(tt, 'edited'); saveTicket(tt);
      F = blank(); tab = 'list'; L.q = no; toast(tr('Ticket updated')); return render();
    }
    const t = { id: now.toString(36) + Math.random().toString(36).slice(2, 7), s: +F.s, no, c: F.c.trim(), ph: F.ph.trim(), it, tin: now, due: F.due, due0: F.due, pay: [], by: AUTH.name };
    if (gapsFor(t.s).some(g => !g.jump && nv(g.no) === nv(no))) t.gf = 1; // fills a skipped number: the numbering goes on from the newest one
    if (bulk) t.bulk = bulk; if (F.sv) t.sv = F.sv; if (xp) t.xp = xp; if (F.star) t.star = 1; if (F.nt.trim()) t.nt = F.nt.trim().slice(0, 200);
    if (F.kind === 'open') { t.op = true; if (F.st === 'ready') t.twash = now; }
    if (F.rc) { t.rc = F.rc; rcLink(F.rc.id, t); }
    if (pre) t.pay.push(Object.assign({ t: now, a: r2(pre), k: F.kind === 'open' ? 'open' : 'pre', by: AUTH.name }, pmRead('fp')));
    lg(t, 'received'); saveTicket(t); if (isWash() || (tab === 'new' && F.s === HUB)) { tab = isWash() ? 'walk' : 'wash'; WZ.sec = 'walk'; }
    const keep = { s: F.s, kind: F.kind, mode: F.mode }; F = Object.assign(blank(), keep); PREF.mode = F.mode; LS.set('lx_pref', PREF);
    toast(tr('Ticket saved') + ' · #' + no); if (andPrint) sheet = { k: 'print', id: t.id }; render(); window.scrollTo(0, 0);
  }
  const phNorm = x => String(x || '').replace(/\D/g, '').replace(/^(251|0)/, '');
  const hasPh = p => phNorm(p).length >= 7;

  /* ---------- Customer book ----------
     Every shop has its own customers: the same name in two shops is usually two people. Inside a shop, tickets belong together
     when the phone is the same, or the name when there is no phone. Another shop is mentioned only when phone AND name are both the same. */
  const nmNorm = x => String(x || '').trim().toLowerCase().replace(/\s+/g, ' ');
  /* ---------- Searching: exact names first, then the same price, then names that are written or sound alike ----------
     A name is turned into plain sounds, so Tirualem and Tiruwalem, or ቤቲ and Beti, can be compared. */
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
  const nameRank = (q, name) => { const n = nmNorm(name); return n === q ? 0 : n.split(' ').indexOf(q) >= 0 ? 1 : n.indexOf(q) === 0 ? 2 : 3; };
  /* 1000, 1,000, 1000 birr or ብር 1000 */
  const amtOf = q => { const m = /^(?:birr|br|etb|ብር)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:birr|br|etb|ብር)?$/i.exec(q.trim()); const n = m ? num(m[1]) : NaN; return n > 0 && !/^0/.test(m[1]) ? n : NaN; };
  /* Every search box has two choices under it: name or number (always the first choice), or price. Price is only searched when it is chosen. */
  let FM = 'name';
  const FPH = { lq: 'Search by name or ticket number', cq: 'Search by name or phone', gq: 'Name or ticket number', wsq: 'Find a ticket number, name or phone', cpq: 'Search by name, phone, address or order number' };
  const fPh = id => tr(FM === 'price' ? 'Type a price, like 1000' : FPH[id]);
  const fBox = id => ' inputmode="' + (FM === 'price' ? 'decimal' : 'search') + '" placeholder="' + esc(fPh(id)) + '" aria-label="' + esc(fPh(id)) + '"';
  const fTabs = id => '<div class="chips fmode" role="group" aria-label="' + esc(tr('Search by')) + '" style="margin-top:8px">' + [['name', '🔤 ' + tr('Name or number')], ['price', '💵 ' + tr('Price')]].map(x => '<button type="button" data-a="fmode" data-v="' + x[0] + '" data-for="' + id + '" aria-pressed="' + (FM === x[0]) + '">' + esc(x[1]) + '</button>').join('') + '</div>';
  function fSet(v, id) { FM = v; $$('[data-a=fmode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); $$('.fmode [data-v=name]').forEach(b => { const i = $('#' + b.dataset.for); if (!i) return; i.placeholder = fPh(i.id); i.setAttribute('aria-label', fPh(i.id)); i.inputMode = v === 'price' ? 'decimal' : 'search'; i.dispatchEvent(new Event('input', { bubbles: true })); }); const i = $('#' + id); if (i) i.focus(); }
  /* L0 sorted into { hit, near }. hit: what was asked for; prices: the amounts of one row; name: its name */
  function find3(q0, L0, hit, prices, name) {
    const q = nmNorm(q0), seen = new Map(), o = { hit: [], near: [] };
    if (FM === 'price') { const pr = amtOf(q0); if (pr > 0) o.hit = L0.filter(x => prices(x).some(v => Math.abs(v - pr) < 0.005)); return o; }
    L0.forEach(x => { if (hit(x)) o.hit.push(x); else if (!/\d/.test(q)) { const n = nmNorm(name(x)); let d = seen.get(n); if (d == null) seen.set(n, d = n ? nameFar(q, n) : 9); if (d < 9) o.near.push([d, x]); } });
    if (!/\d/.test(q)) { const R = new Map(o.hit.map((x, i) => [x, nameRank(q, name(x)) * 1e7 + i])); o.hit.sort((a, b) => R.get(a) - R.get(b)); }
    o.near = o.near.map((y, i) => [y[0], i, y[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(y => y[2]);
    return o;
  }
  const secHead = n => '<h3 class="fsec">≈ ' + esc(tr('Similar names')) + ' <span class="sub">· ' + n + '</span></h3>';
  const tkPrices = t => [tot(t), bal(t)];
  function book(shop) {
    const key = myStore() == null ? 'a' : String(myStore());
    if (!BOOK || BOOK.key !== key) {
      const by = {}; visT().forEach(t => { if (!t.vd) (by[t.s] = by[t.s] || []).push(t); }); const S = {}, all = [];
      Object.keys(by).forEach(s0 => { S[s0] = bookOf(+s0, by[s0]); all.push(...S[s0]); }); BOOK = { key, S, all };
    }
    return shop == null || shop === 'all' ? BOOK.all : BOOK.S[shop] || [];
  }
  function bookOf(shop, L0) {
    const M = new Map(), byName = new Map(), K = shop + '~';
    const add = (k, t) => { let c = M.get(k); if (!c) M.set(k, c = { key: k, s: shop, T: [], ph: '' }); c.T.push(t); };
    L0.forEach(t => { const p = phNorm(t.ph); if (p.length >= 7) { add(K + 'p:' + p, t); const n = nmNorm(t.c); if (n) { const s0 = byName.get(n) || new Set(); s0.add(K + 'p:' + p); byName.set(n, s0); } } });
    L0.forEach(t => { if (hasPh(t.ph)) return; const n = nmNorm(t.c); if (!n) return; const s0 = byName.get(n); add(s0 && s0.size === 1 ? [...s0][0] : K + 'n:' + n, t); });
    return [...M.values()].map(c => { c.T.sort((a, b) => b.tin - a.tin); const l = c.T[0], withPh = c.T.find(t => hasPh(t.ph));
      return Object.assign(c, { name: (c.T.find(t => t.c) || {}).c || '', ph: withPh ? withPh.ph : '', n: c.T.length, spent: sum(c.T, paid), owed: sum(c.T, t => Math.max(0, bal(t))), last: l.tin, first: c.T[c.T.length - 1].tin, open: c.T.filter(t => !t.tout).length }); });
  }
  /* The same person in other shops (same phone and same name). The admin's phone has every shop; a shop's phone asks the server. */
  const ELSE = {};
  function elsewhere(name, phone, shop) {
    const n = nmNorm(name), p = phNorm(phone); if (!n || p.length < 9 || isWash()) return [];
    const group = L0 => { const G = {}; L0.forEach(t => { const g = G[t.s] = G[t.s] || { s: t.s, n: 0, open: 0, owed: 0 }; g.n++; if (!t.tout) g.open++; g.owed += Math.max(0, bal(t)); }); return Object.values(G); };
    if (myStore() == null) return group(T.filter(t => !t.vd && t.s !== shop && phNorm(t.ph) === p && nmNorm(t.c) === n));
    const k = p + '|' + n, e = ELSE[k]; if (e && Date.now() - e.t < 3e5) return e.v;
    ELSE[k] = { t: Date.now(), v: e ? e.v : [] };
    rpc('lx_customer_elsewhere', { p_user: AUTH.user, p_pin: AUTH.pin, p_name: n, p_phone: p }).then(r => { if (!r || !r.ok) return; ELSE[k].v = group(r.rows || []); if (!ELSE[k].v.length) return; hintDraw(); if (sheet && sheet.k === 'cust') renderSheet(); }).catch(() => { delete ELSE[k]; });
    return ELSE[k].v;
  }
  const elseHtml = (name, phone, shop) => elsewhere(name, phone, shop).map(g => '<div class="celse">🏪 ' + esc(tr('Also in')) + ' <b>' + esc(shopName(g.s)) + '</b> (' + esc(tr('same name and phone')) + '): ' + g.n + ' ' + esc(tr(g.n === 1 ? 'ticket' : 'tickets')) + (g.open ? ' · ' + g.open + ' ' + esc(tr('not collected')) : '') + (g.owed > 0.005 ? ' · <b class="down">' + esc(tr('owes')) + ' ' + esc(money(g.owed)) + '</b>' : '') + '</div>').join('');
  /* Under the name on a new ticket: what this shop already has for this person */
  function custHint() {
    if (F.eid) return ''; const B = book(F.s), p = phNorm(F.ph), n = nmNorm(F.c);
    let R = p.length >= 7 ? B.filter(c => phNorm(c.ph) === p) : []; const byPh = R.length > 0;
    if (!byPh && n) R = B.filter(c => c.T.some(t => nmNorm(t.c) === n) && (p.length < 7 || !c.ph));
    return R.slice(0, 3).map(c => { const O = c.T.filter(t => !t.tout || bal(t) > 0.005);
      return '<div class="chint"><div>👤 <b>' + U(c.name || '—') + '</b>' + (c.ph ? ' · ' + esc(c.ph) : '') + ' · ' + c.n + ' ' + esc(tr(c.n === 1 ? 'ticket' : 'tickets')) + (c.owed > 0.005 ? ' · <b class="down">' + esc(tr('owes')) + ' ' + esc(money(c.owed)) + '</b>' : ' · ✓ ' + esc(tr('owes nothing'))) + '</div>' +
        (O.length ? '<div class="ctk">' + O.slice(0, 4).map(t => '<button type="button" data-a="qopen" data-t="' + esc(t.id) + '"><b>#' + esc(t.no) + '</b> ' + esc(tr(LB[stt(t)])) + (bal(t) > 0.005 ? ' · <span class="down">' + esc(money(bal(t))) + '</span>' : '') + '</button>').join('') + (O.length > 4 ? '<button type="button" data-a="copen" data-v="' + esc(c.key) + '">+' + (O.length - 4) + '</button>' : '') + '</div>' : '') +
        (!byPh && !c.ph && c.n > 1 ? '<small>' + esc(tr('Only the name is the same, so these may be different people. Ask for the phone number.')) + '</small>' : '') + '</div>'; }).join('') + elseHtml(F.c, F.ph, F.s);
  }
  function hintDraw() { const e = $('#phHint'); if (e) e.innerHTML = custHint(); }
  let CB = { s: String(PREF.custShop == null ? 0 : PREF.custShop), q: '', sort: 'last', n: 60 };
  const cbShop = () => { if (myStore() != null) return myStore(); if (CB.s !== 'all' && shopIdx().indexOf(+CB.s) < 0) CB.s = String(shopIdx()[0]); return CB.s; };
  const cbTabs = a => myStore() != null ? '' : '<div class="shtabs" role="tablist" aria-label="' + esc(tr('Shop')) + '">' + shopIdx().map(i => [String(i), shopName(i)]).concat([['all', tr('All shops')]]).map(x => '<button type="button" role="tab" data-a="' + a + '" data-v="' + x[0] + '" aria-selected="' + (String(cbShop()) === x[0]) + '">' + esc(x[1]) + '</button>').join('') + '</div>';
  function custList() {
    const B = book(cbShop()), q = nmNorm(CB.q), qd = CB.q.replace(/\D/g, '');
    let R = B.slice();
    const S = { last: (a, b) => b.last - a.last, visits: (a, b) => b.n - a.n || b.last - a.last, spent: (a, b) => b.spent - a.spent, owed: (a, b) => b.owed - a.owed };
    if (CB.sort === 'owed') R = R.filter(c => c.owed > 0.005);
    R.sort(S[CB.sort] || S.last); if (!q) return { hit: R, near: [] };
    return find3(CB.q, R, c => nmNorm(c.name).indexOf(q) >= 0 || (qd.length >= 3 && phNorm(c.ph).indexOf(qd.replace(/^(251|0)/, '')) >= 0), c => [c.owed].concat(c.T.map(tot)), c => c.name);
  }
  function vCust() {
    const B = book(cbShop()), R = custList();
    let h = '<div class="row" style="justify-content:space-between"><h1 style="margin:6px 0">👥 ' + esc(tr('Customers')) + '</h1><button type="button" class="btn ghost sm" data-a="custback">' + IC.list + esc(tr('Tickets')) + '</button></div>' + cbTabs('cbshop') +
      '<div class="stats" style="margin-top:10px"><div class="stat"><span>' + esc(tr('Customers')) + '</span><b>' + B.length + '</b></div><div class="stat"><span>' + esc(tr('With phone')) + '</span><b>' + B.filter(c => c.ph).length + '</b></div><div class="stat"><span>' + esc(tr('Name only')) + '</span><b>' + B.filter(c => !c.ph).length + '</b></div><div class="stat"><span>' + esc(tr('Owe money')) + '</span><b class="down">' + B.filter(c => c.owed > 0.005).length + '</b></div></div>' +
      '<input id="cq" type="search" autocomplete="off"' + fBox('cq') + ' value="' + esc(CB.q) + '" style="margin-top:10px">' + fTabs('cq') +
      '<div class="chips" role="group" aria-label="' + esc(tr('Sort')) + '" style="margin-top:8px">' + [['last', 'Last visit'], ['visits', 'Most visits'], ['spent', 'Most paid'], ['owed', 'Owes money']].map(x => '<button type="button" data-a="csort" data-v="' + x[0] + '" aria-pressed="' + (CB.sort === x[0]) + '">' + esc(tr(x[1])) + '</button>').join('') + '</div>' +
      '<p class="sub">' + esc(tr('Each shop has its own customers. Tickets with no phone are matched by the name, so two people with the same name are shown as one.')) + '</p><div id="clist">' + custRows(R) + '</div>';
    return h;
  }
  function custRows(o) {
    if (!o.near.length) return custRows1(o.hit);
    return (o.hit.length ? custRows1(o.hit) : '') + ['near'].map(k => o[k].length ? secHead(o[k].length) + custRows1(o[k]) : '').join('');
  }
  function custRows1(R) {
    if (!R.length) return '<div class="empty">' + esc(tr('No customers found.')) + '</div>';
    return '<div class="card">' + R.slice(0, CB.n).map(c => '<button type="button" class="list-item" data-a="copen" data-v="' + esc(c.key) + '" style="width:100%;background:none;border:0;border-bottom:1px solid var(--line);text-align:left;cursor:pointer;padding:10px 0"><span class="grow"><b>' + U(c.name || tr('No name')) + '</b>' + (c.n >= 5 ? ' ⭐' : '') +
      '<span class="sub" style="display:block">' + (c.ph ? esc(c.ph) : esc(tr('no phone'))) + ' · ' + c.n + ' ' + esc(tr(c.n === 1 ? 'visit' : 'visits')) + ' · ' + esc(tr('last')) + ' ' + esc(short(ymdOf(c.last))) + (myStore() == null && CB.s === 'all' ? ' · ' + esc(shopName(c.s)) : '') + (c.open ? ' · ' + c.open + ' ' + esc(tr('not collected')) : '') + '</span></span>' +
      '<span style="text-align:right"><b>' + esc(money(c.spent)) + '</b>' + (c.owed > 0.005 ? '<span class="sub down" style="display:block">' + esc(tr('owes')) + ' ' + esc(money(c.owed)) + '</span>' : '') + '</span></button>').join('') + '</div>' +
      (R.length > CB.n ? '<button type="button" class="btn ghost wide" data-a="cmore">' + esc(tr('Show more')) + ' (' + (R.length - CB.n) + ')</button>' : '');
  }
  function vCustSheet(c) {
    const row = t => '<button type="button" class="list-item" data-a="ctk" data-id="' + esc(t.id) + '" style="width:100%;background:none;border:0;border-bottom:1px solid var(--line);text-align:left;cursor:pointer;padding:8px 0"><span class="grow"><b>#' + esc(t.no) + '</b> · ' + esc(short(ymdOf(t.tin))) + ' · ' + pcs(t) + ' ' + esc(tr('pcs')) + '<span class="sub" style="display:block">' + esc(money(tot(t))) + (bal(t) > 0.005 ? ' · ' + esc(tr('owes')) + ' ' + esc(money(bal(t))) : ' · ✓ ' + esc(tr('Paid'))) + '</span></span><span class="tag t-' + stt(t) + '">' + esc(tr(LB[stt(t)])) + '</span></button>';
    return '<div class="hd"><h2>👤 ' + U(c.name || tr('No name')) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div>' +
      '<p class="sub">' + (c.ph ? '<a href="tel:' + esc(String(c.ph).replace(/[^\d+]/g, '')) + '">📞 ' + esc(c.ph) + '</a>' : esc(tr('No phone number. Matched by name.'))) + ' · ' + esc(tr('first visit')) + ' ' + esc(short(ymdOf(c.first))) + (myStore() == null ? ' · ' + esc(shopName(c.s)) : '') + '</p>' + elseHtml(c.name, c.ph, c.s) +
      '<div class="stats"><div class="stat"><span>' + esc(tr('Visits')) + '</span><b>' + c.n + '</b></div><div class="stat"><span>' + esc(tr('Paid')) + '</span><b>' + esc(money(c.spent)) + '</b></div><div class="stat"><span>' + esc(tr('Owes')) + '</span><b class="' + (c.owed > 0.005 ? 'down' : 'up') + '">' + esc(money(c.owed)) + '</b></div><div class="stat"><span>' + esc(tr('Not yet collected')) + '</span><b>' + c.open + '</b></div></div>' +
      '<div class="g2" style="margin-top:10px"><button type="button" class="btn" data-a="cnew" data-v="' + esc(c.key) + '">+ ' + esc(tr('New ticket')) + '</button>' + (c.ph ? '<button type="button" class="btn ghost" data-a="msg" data-id="' + esc(c.T[0].id) + '">' + IC.msg + esc(tr('Message')) + '</button>' : '') + '</div>' +
      '<h3>' + esc(tr('Tickets')) + '</h3><div class="card">' + c.T.slice(0, 80).map(row).join('') + '</div>';
  }

  /* ---------- Ticket list ---------- */
  function vList() {
    const adm = myStore() == null;
    return '<div class="row" style="justify-content:space-between"><h1 style="margin:6px 0">' + esc(tr('Tickets')) + '</h1><span class="row" style="gap:6px"><button class="btn ghost sm" type="button" data-a="custs">👥 ' + esc(tr('Customers')) + '</button><button class="btn ghost sm" type="button" data-a="csv">' + IC.dl + esc(tr('CSV')) + '</button></span></div>' +
      '<input id="lq" type="search" autocomplete="off"' + fBox('lq') + ' value="' + esc(L.q) + '">' + fTabs('lq') +
      '<div class="chips" role="group" aria-label="' + esc(tr('Status')) + '" style="margin-top:8px">' + [['active', 'Active'], ['wash', 'At wash'], ['part', 'Partly back'], ['ready', 'Ready'], ['rewash', 'Rewash'], ['out', 'Delivered'], ['owed', 'Owes money'], ['old', '4+ months'], ['void', 'Voided'], ['all', 'All']].map(c => '<button type="button" data-a="lst" data-v="' + c[0] + '" aria-pressed="' + (L.st === c[0]) + '">' + esc(tr(c[1])) + '</button>').join('') + '</div>' +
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
    const base = (st === 'void' ? visT() : live()).filter(t => {
      if (L.s !== 'all' && myStore() == null && t.s !== +L.s) return false;
      if (st === 'active' && t.tout) return false;
      if (st === 'owed' && !(t.tout && bal(t) > 0.005)) return false;
      if (st === 'old' && !isOld(t)) return false;
      if (['wash', 'part', 'ready', 'rewash', 'out', 'void'].indexOf(st) >= 0 && stt(t) !== st) return false;
      if (L.d1 && ymdOf(t.tin) < L.d1) return false; if (L.d2 && ymdOf(t.tin) > L.d2) return false;
      if (L.pay && pst(t) !== L.pay) return false;
      if (L.sp === 'exp' && !t.sv) return false; if (L.sp === 'star' && !t.star) return false;
      return true;
    }).sort((a, b) => (Number.isFinite(qn) ? (nv(a.no) === qn ? -1 : 0) - (nv(b.no) === qn ? -1 : 0) : 0) || b.tin - a.tin);
    return q ? find3(q, base, t => (Number.isFinite(qn) && (nv(t.no) === qn || String(t.no).indexOf(q) === 0)) || (t.c || '').toLowerCase().includes(ql) || (qd.length >= 4 && phNorm(t.ph).includes(phNorm(qd))) || (t.nt || '').toLowerCase().includes(ql) || (t.it || []).some(i => String(i.d || '').toLowerCase().includes(ql)), tkPrices, t => t.c) : { hit: base, near: [] };
  }
  let LAST = [];
  function renderListBody() {
    const el = $('#lbody'); if (!el) return;
    const o = filtered(), A = o.hit, S = o.hit.slice(0, 80); LAST = A;
    const part = k => o[k].length ? secHead(o[k].length) + o[k].slice(0, 60).map(t => card(t)).join('') + (o[k].length > 60 ? '<p class="sub">' + esc(tr('Showing the first')) + ' 60</p>' : '') : '';
    el.innerHTML = '<p class="sub">' + A.length + ' ' + esc(tr('tickets')) + ' · ' + sum(A, pcs) + ' ' + esc(tr('pcs')) + ' · ' + esc(tr('owed')) + ' <b style="color:var(--bad)">' + esc(money(sum(A, t => Math.max(0, bal(t))))) + '</b></p>' +
      (S.length || o.near.length ? S.map(t => card(t)).join('') : '<div class="empty">' + esc(tr(L.q ? 'No ticket matches this search.' : 'No tickets here yet.')) + '</div>') +
      (o.hit.length > 80 ? '<p class="sub">' + esc(tr('Showing the newest 80. Search to find others.')) + '</p>' : '') + part('near');
  }
  const btn = (cls, a, label, t) => '<button type="button" class="btn sm ' + cls + '" data-a="' + a + '" data-id="' + esc(t.id) + '">' + esc(tr(label)) + '</button>';
  /* ---------- When a move happened ----------
     Each move of clothes (sent to the wash hub, back from wash, handed over, returned to wash) is saved with its date and time.
     By default it is now; it can be changed to another day and time, or to a time range when the exact time is not known. */
  const WH = {};
  const hhmm = ms => D8.time(ms), hh24 = ms => D8.time24(ms), span = (a, b) => D8.span(a, b);
  const atTime = (d, tm) => { const [y, m, dd] = d.split('-').map(Number), [h, mi] = (tm || '00:00').split(':').map(Number); return new Date(y, m - 1, dd, h || 0, mi || 0).getTime(); };
  function whenRead(key) {
    const w = WH[key]; if (!w) return { t: Date.now() };
    if (!/^\d{4}-\d\d-\d\d$/.test(w.d || '')) return { err: tr('Pick a date.') };
    if (w.mode === 'range') { const a = atTime(w.d, w.a), b = atTime(w.d, w.b); if (!(b > a)) return { err: tr('The end of the time range must be after its start.') }; if (a > Date.now() + 120000) return { err: tr('The time cannot be in the future.') }; return { t: Math.round((a + b) / 2), r: [a, Math.min(b, Math.max(a, Date.now()))] }; }
    const t = atTime(w.d, w.t); if (t > Date.now() + 120000) return { err: tr('The time cannot be in the future.') }; return { t };
  }
  const whenLabel = w => w.r ? short(ymdOf(w.r[0])) + ', ' + span(w.r[0], w.r[1]) : short(ymdOf(w.t)) + ', ' + hhmm(w.t);
  const momText = (t0, r) => r ? short(ymdOf(r[0])) + ', ' + span(r[0], r[1]) : short(ymdOf(t0)) + ', ' + hhmm(t0);
  /* A box for the time. With the Ethiopian clock it has the hour (12, 1 … 11), the minute and the part of the day; the app keeps the 24-hour time. */
  const DPART = [['m', 'morning', 6], ['a', 'afternoon', 12], ['e', 'evening', 18], ['n', 'night', 0]];
  const etTime = v => { const [h, m] = (v || '00:00').split(':').map(Number); return { h: (h + 6) % 12 || 12, m, p: h < 6 ? 'n' : h < 12 ? 'm' : h < 18 ? 'a' : 'e' }; };
  function etTo24(h, m, p) { const st = DPART.find(x => x[0] === p)[2], g = (h + 6) % 12; return D8.pad(st >= 12 ? g + 12 : g) + ':' + D8.pad(m); }
  function timeBox(label, f, key, v) {
    const at = 'data-w="' + f + '" data-k="' + esc(key) + '"'; if (window.CLOCK !== 'et') return '<label class="f"><span class="l">' + esc(tr(label)) + '</span><input type="time" ' + at + ' value="' + esc(v) + '"></label>';
    const e = etTime(v), op = (V, s0) => V.map(x => '<option value="' + x[0] + '"' + (x[0] === s0 ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join(''), hs = p => (p === 'm' || p === 'e' ? [12, 1, 2, 3, 4, 5] : [6, 7, 8, 9, 10, 11]).map(x => [x, x]);
    return '<div class="f"><span class="l">' + esc(tr(label)) + '</span><div class="ett" data-ett><select data-et="p" aria-label="' + esc(tr('Part of the day')) + '">' + op(DPART.map(x => [x[0], tr(x[1])]), e.p) + '</select><select data-et="h" aria-label="' + esc(tr('Hour')) + '">' + op(hs(e.p), e.h) + '</select><b>:</b><select data-et="m" aria-label="' + esc(tr('Minute')) + '">' + op(Array.from({ length: 60 }, (_, i) => [i, D8.pad(i)]), e.m) + '</select><input type="hidden" ' + at + ' value="' + esc(v) + '"></div></div>';
  }
  function whenHtml(key) {
    const w = WH[key];
    if (!w || !w.edit) return '<div class="when">🕒 <span class="grow">' + esc(tr('Time of this move')) + ': <b>' + (w ? esc(whenLabel(whenRead(key).err ? { t: Date.now() } : whenRead(key))) : esc(tr('now')) + ' · ' + esc(short(today())) + ', ' + hhmm(Date.now())) + '</b></span><button type="button" class="btn ghost sm" data-a="wedit" data-k="' + esc(key) + '">' + esc(tr('Change')) + '</button></div>';
    return '<div class="when open"><div class="g2">' + dateField('Day', 'data-w="d" data-k="' + esc(key) + '" max="' + today() + '"', w.d) +
      '<label class="f"><span class="l">' + esc(tr('Time')) + '</span><select data-w="mode" data-k="' + esc(key) + '"><option value="exact"' + (w.mode !== 'range' ? ' selected' : '') + '>' + esc(tr('Exact time')) + '</option><option value="range"' + (w.mode === 'range' ? ' selected' : '') + '>' + esc(tr('Not sure: a time range')) + '</option></select></label></div>' +
      (w.mode === 'range' ? '<div class="g2">' + timeBox('From', 'a', key, w.a) + '' + timeBox('To', 'b', key, w.b) + '</div>'
        : '' + timeBox('Exact time', 't', key, w.t) + '') +
      '<div class="row" style="margin-top:8px"><button type="button" class="btn ghost sm" data-a="wnow" data-k="' + esc(key) + '">' + esc(tr('Use now')) + '</button></div></div>';
  }
  /* One move on one ticket. Returns the changed copy, or an error text. */
  function moveTicket(kind, t, w) {
    const c = JSON.parse(JSON.stringify(t)), lab = whenLabel(w);
    if (kind === 'sent') { if (stt(c) !== 'wash') return tr('Only clothes not yet back can be sent.'); c.tsent = w.t; if (w.r) c.tsentR = w.r; else delete c.tsentR; lg(c, 'sent to the wash hub', lab); return c; }
    if (kind === 'back') {
      const s0 = stt(c); if (['wash', 'part', 'rewash'].indexOf(s0) < 0) return tr('This ticket is not at wash.');
      if (w.t < c.tin - 60000) return tr('The time is before the clothes were received.');
      if (c.rw && c.rw.due) c.due = c.rw.due; lg(c, c.rw ? 'back from rewash' : c.part ? 'the rest is back from wash' : 'back from wash', lab);
      c.twash = w.t; if (w.r) c.twashR = w.r; else delete c.twashR; c.rw = null; if (c.part) { c.partDone = c.part; delete c.part; } return c;
    }
    return 'bad move';
  }
  function movesLine(t) {
    const m = [[tr('In'), t.tin], [tr('Sent'), t.tsent, t.tsentR], [tr('Back'), t.twash, t.twashR], [tr('Out'), t.tout, t.toutR]].filter(x => x[1]);
    return m.length > 1 ? '<div class="moves">🕒 ' + m.map(x => '<span><b>' + esc(x[0]) + '</b> ' + esc(momText(x[1], x[2])) + '</span>').join('<span class="sub"> → </span>') + '</div>' : '';
  }
  function card(t, inSheet) {
    const s = stt(t), b = bal(t), dk = dueOf(t), late = dk && !t.tout && dk < today(), open = L.open === t.id && (!!inSheet || !(sheet && sheet.k === 'tk')); // the same ticket can also be in the list behind the sheet
    let acts = '';
    if (s === 'wash') acts += btn('ok', 'washed', 'All back from wash', t) + btn('', 'p-part', 'Partly back', t) + (t.tsent || t.s === HUB ? '' : btn('ghost', 'sentgo', 'Sent to the wash hub', t)) + btn('ghost', 'p-date', 'New date', t);
    if (s === 'part') acts += btn('ok', 'washed', 'The rest is back', t) + btn('ghost', 'p-part', 'Change what is back', t) + btn('ghost', 'p-date', 'New date', t);
    if (s === 'rewash') acts += btn('ok', 'washed', 'Back from rewash', t) + btn('ghost', 'p-date', 'New date', t);
    if (s === 'ready') acts += btn('ok', 'p-out', 'Hand over', t) + btn('ghost', 'p-date', 'New date', t) + btn('ghost', 'unwash', 'Back to wash', t);
    if (s === 'out') acts += (b > 0 ? btn('', 'p-col', 'Collect balance', t) : '') + btn('ghost', 'p-rw', 'Returned to wash (all or part)', t) + btn('ghost', 'undoout', 'Undo handover', t);
    if (s === 'void') acts += btn('ghost', 'unvoid', 'Restore', t);
    if (s !== 'void') {
      if (b > 0 && s !== 'out') acts += btn('ghost', 'p-col', 'Take payment', t);
      if (t.ph) acts += '<button type="button" class="btn sm ghost" data-a="msg" data-id="' + esc(t.id) + '">' + IC.msg + esc(tr('Message')) + '</button>';
      if (!isWash()) acts += t.rc ? '<button type="button" class="btn sm ghost" data-a="rcview" data-id="' + esc(t.id) + '">🧾 ' + esc(tr('Receipt')) + '</button>' : '<button type="button" class="btn sm ghost" data-a="rcadd" data-id="' + esc(t.id) + '">📷 ' + esc(tr('Scan receipt')) + '</button>';
      if (!PREF.noPrint) acts += '<button type="button" class="btn sm ghost" data-a="print" data-id="' + esc(t.id) + '">🖨 ' + esc(tr('Print')) + '</button>';
      acts += btn('ghost', 'edit', 'Edit', t);
      if (isAdmin() && (t.pay || []).length) acts += btn('ghost', 'p-pay', 'Payments', t);
      if (isAdmin() && (isOld(t) || t.pen)) acts += btn('ghost', 'p-pen', t.pen ? 'Change penalty' : 'Add penalty', t);
      acts += btn('ghost', 'p-void', 'Void', t);
    }
    const items = t.bulk ? pcs(t) + ' ' + tr('clothes (total)') : (t.it || []).map(i => i.q + '× ' + i.d + (i.k && i.k !== 'w' ? ' (' + svcName(i.k) + ')' : '')).join(', ');
    let panel = '';
    if (open) panel = '<div class="panel" data-pk="' + esc(t.id + ':' + L.panel) + '">' + panelHtml(t) + '</div>';
    return '<article class="tk ' + s + '" id="t-' + esc(t.id) + '"><div class="hd"><div class="grow"><span class="no">#' + esc(t.no) + '</span> ' + (t.star ? '⭐ ' : '') + (t.sv ? '<span class="tag xp">' + (t.sv === 'same' ? '⚡ ' + esc(tr('Same day')) : '🌅 ' + esc(tr('Next morning'))) + '</span> ' : '') + (myStore() == null ? '<span class="sub">· ' + esc(shopName(t.s)) + '</span>' : '') + '</div><span class="tag t-' + s + '">' + esc(tr(LB[s])) + '</span></div>' +
      '<div class="meta">' + (t.c ? U(t.c) : esc(tr('No name'))) + (t.ph ? ' · <a href="tel:' + esc(String(t.ph).replace(/[^\d+]/g, '')) + '">' + esc(t.ph) + '</a>' : '') + ' · ' + pcs(t) + ' ' + esc(tr('pcs')) + ' · ' + esc(tr('in')) + ' ' + esc(short(ymdOf(t.tin))) +
      (t.tout ? ' · ' + esc(tr('out')) + ' ' + esc(short(ymdOf(t.tout))) : '') + (t.rwn ? ' · ' + esc(tr('rewash')) + ' ×' + t.rwn : '') + (t.part && !t.twash ? ' · <b class="pt">' + t.part.back + '/' + t.part.of + ' ' + esc(tr('pcs back')) + ' · ' + esc(tr('rest due')) + ' ' + esc(short(t.part.due)) + '</b>' : '') + (t.rw ? ' · <b style="color:var(--ac)">' + (t.rw.q ? t.rw.q + '/' + pcs(t) + ' ' + esc(tr('pcs back for rewash')) : esc(tr('all back for rewash'))) + '</b>' + (t.rw.note ? ' · ' + U(t.rw.note) : '') : '') + (t.op ? ' · ' + esc(tr('opening stock')) : '') + (t.vd ? ' · ' + esc(t.vd.r || '') : '') + '</div>' +
      (dk && !t.tout && s !== 'void' ? '<div class="duel' + (late ? ' late' : '') + '">📅 ' + esc(tr('due')) + ' ' + esc(both(dk)) + ' · ' + esc(relDay(dk)) + '</div>' : '') +
      '<div class="its">' + (t.bulk ? esc(items) : U(items)) + '</div>' + (t.nt ? '<div class="ntx">📝 ' + U(t.nt) + '</div>' : '') + (isOld(t) ? '<div class="note bad" style="margin:6px 0 0">⏳ ' + esc(tr('Waiting more than 4 months')) + ' (' + Math.floor((Date.now() - readyAt(t)) / 864e5) + ' ' + esc(tr('days')) + ')' + (t.pen ? '' : ' · ' + esc(tr('penalty can be added'))) + '</div>' : '') +
      '<div class="money"><b>' + esc(money(tot(t))) + '</b>' + (t.xp ? '<span class="sub">(' + esc(tr('incl. express')) + ' ' + esc(money(t.xp)) + ')</span>' : '') + (t.pen ? '<span class="sub">(' + esc(tr('incl. penalty')) + ' ' + esc(money(t.pen.a)) + ')</span>' : '') + (paid(t) ? '<span class="sub">· ' + esc(tr('paid')) + ' ' + esc(money(paid(t))) + (pmTxt(t) ? ' (' + esc(pmTxt(t)) + ')' : '') + '</span>' : '') +
      '<span class="paid-' + pst(t) + '">' + (pst(t) === 'full' ? '✓ ' + esc(tr('Paid')) : esc(tr(pst(t) === 'part' ? 'Owes' : 'Not paid')) + ' ' + esc(money(b))) + '</span></div>' +
      (Array.isArray(t.lg) && t.lg.length ? '<details><summary>' + esc(tr('History')) + '</summary>' + t.lg.slice().reverse().map(e => '<div>' + esc(short(ymdOf(e.t))) + ' ' + D8.time(e.t) + ' · ' + esc(tr(e.a)) + (e.v ? ' · ' + (/^\d{4}-\d\d-\d\d$/.test(e.v) ? esc(short(e.v)) : U(e.v)) : '') + (e.by ? ' · ' + esc(tr(e.by)) : '') + '</div>').join('') + '</details>' : '') +
      movesLine(t) + washLine(t) + (['wash', 'part', 'rewash', 'ready', 'out'].indexOf(s) >= 0 ? whenHtml(t.id) : '') + panel + (open ? '' : '<div class="acts">' + acts + '</div>') + '</article>';
  }
  function panelHtml(t) {
    const b = bal(t), p = L.panel, cx = '<button type="button" class="btn ghost sm" data-a="pcancel">' + esc(tr('Cancel')) + '</button>';
    if (p === 'out' || p === 'col') return '<label class="f"><span class="l">' + esc(tr(p === 'out' ? 'Money taken now' : 'Amount')) + '</span><input id="pamt" inputmode="decimal" value="' + (b > 0 ? b : 0) + '"></label>' + pmSel('pp', '', '') + '<div class="row" style="margin-top:10px"><button type="button" class="btn ok sm" data-a="' + (p === 'out' ? 'outgo' : 'colgo') + '" data-id="' + esc(t.id) + '">' + esc(tr(p === 'out' ? 'Confirm handover' : 'Confirm payment')) + '</button>' + cx + '</div>';
    if (p === 'date') return dateField('New date', 'id="pdate"', limFree(addDays(today(), 1), t.s, 1, [t.id]) || addDays(today(), 1), '', 1, { s: t.s, ex: [t.id] }) + '<div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="dategoo" data-id="' + esc(t.id) + '">' + esc(tr('Set date')) + '</button>' + cx + '</div>';
    if (p === 'rw') return '<p class="sub">' + esc(tr('The customer brought clothes back to be washed again. Write how many pieces; if it is only some of them, the shop checks those when they come back.')) + '</p><label class="f"><span class="l">' + esc(tr('Pieces returned to wash')) + ' (' + esc(tr('of')) + ' ' + pcs(t) + ')</span><input id="pq" inputmode="numeric" value="' + pcs(t) + '"></label>' +
      dateField('Ready again on', 'id="pdate"', limFree(addDays(today(), 1), t.s, 1, [t.id]) || addDays(today(), 1), '', 0, { s: t.s, ex: [t.id] }) + '<label class="f"><span class="l">' + esc(tr('What to correct (optional)')) + '</span><input id="prsn" maxlength="120" placeholder="' + esc(tr('e.g. stain on the collar, iron again')) + '"></label><div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="rwgo" data-id="' + esc(t.id) + '">' + esc(tr('Return to wash')) + '</button>' + cx + '</div>';
    if (p === 'part') return '<p class="sub">' + esc(tr('Only some of the clothes came back from the wash hub. The rest is expected later and you will be reminded.')) + '</p><label class="f"><span class="l">' + esc(tr('Pieces back now')) + ' (' + esc(tr('of')) + ' ' + pcs(t) + ')</span><input id="pq" inputmode="numeric" value="' + (t.part ? t.part.back : '') + '"></label>' +
      dateField('The rest comes on', 'id="pdate"', t.part ? t.part.due : limFree(addDays(today(), 1), t.s, 1, [t.id]) || addDays(today(), 1), '', 0, { s: t.s, ex: [t.id] }) + '<label class="f"><span class="l">' + esc(tr('Note (optional)')) + '</span><input id="prsn" maxlength="120" value="' + esc(t.part && t.part.note || '') + '"></label><div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="partgo" data-id="' + esc(t.id) + '">' + esc(tr('Save: partly back')) + '</button>' + cx + '</div>';
    if (p === 'void') return '<label class="f"><span class="l">' + esc(tr('Why void this ticket? (required)')) + '</span><input id="prsn" maxlength="100"></label><div class="row" style="margin-top:10px"><button type="button" class="btn bad sm" data-a="voidgo" data-id="' + esc(t.id) + '">' + esc(tr('Void')) + '</button>' + cx + '</div>';
    if (p === 'pen') return '<p class="sub">' + esc(tr('Clothes left more than 4 months. Add the penalty you decide; it is added to what the customer owes.')) + '</p><label class="f"><span class="l">' + esc(tr('Penalty amount')) + '</span><input id="pamt" inputmode="decimal" value="' + (t.pen ? t.pen.a : '') + '"></label><label class="f"><span class="l">' + esc(tr('Reason')) + '</span><input id="prsn" maxlength="100" value="' + esc(t.pen ? t.pen.r : tr('Storage over 4 months')) + '"></label><div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="pengo" data-id="' + esc(t.id) + '">' + esc(tr('Save penalty')) + '</button>' + (t.pen ? '<button type="button" class="btn ghost sm" data-a="penrm" data-id="' + esc(t.id) + '">' + esc(tr('Remove penalty')) + '</button>' : '') + cx + '</div>';
    if (p === 'pay') return (t.pay || []).map((x, i) => '<div class="g2" style="align-items:end"><span class="sub">' + esc(short(ymdOf(x.t))) + ' · ' + esc(tr({ pre: 'Paid at drop-off', open: 'Already paid', pick: 'At handover', late: 'Collected later' }[x.k] || '')) + (x.by ? ' · ' + esc(x.by) : '') + '</span><input id="pe' + i + '" inputmode="decimal" value="' + x.a + '" aria-label="' + esc(tr('Amount')) + '"></div>' + pmSel('pm' + i, x.y || '', x.b || '')).join('') + '<div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="paygo" data-id="' + esc(t.id) + '">' + esc(tr('Save payments')) + '</button>' + cx + '</div>';
    return '';
  }
  function act(a, t) {
    const now = Date.now(), c = JSON.parse(JSON.stringify(t));
    const done = (msg) => { saveTicket(c); L.open = null; L.panel = ''; if (sheet && sheet.k === 'tk') sheet = null; if (msg) toast(msg); render(); };
    const W = whenRead(t.id);
    if (['washed', 'sentgo', 'partgo', 'outgo', 'colgo', 'rwgo'].indexOf(a) >= 0 && W.err) return toast(W.err);
    const fin = msg => { delete WH[t.id]; done(msg); };
    if (a === 'washed' || a === 'sentgo') { const r = moveTicket(a === 'washed' ? 'back' : 'sent', t, W); if (typeof r === 'string') return toast(r); Object.keys(c).forEach(k => delete c[k]); Object.assign(c, r); return fin(tr(a === 'washed' ? 'Ready in the shop' : 'Sent to the wash hub') + ' · ' + whenLabel(W)); }
    if (a === 'partgo') { const n = Math.round(num($('#pq').value)), all = pcs(c), d = $('#pdate').value; if (!(n >= 1 && n < all)) return toast(tr('Pieces back must be at least 1 and fewer than') + ' ' + all + '. ' + tr('If all are back, use All back from wash.'), 4500); if (!d) return toast(tr('Pick a date.'));
      if (!(t.part && t.part.due === d) && !limOk(d, t.s, [t.id])) return;
      c.part = { back: n, of: all, due: d, t: W.t, note: $('#prsn').value.trim().slice(0, 120), by: AUTH.name }; if (W.r) c.part.r = W.r; lg(c, 'partly back from wash', n + '/' + all + ' · ' + whenLabel(W) + ' · ' + tr('rest') + ' ' + d); return fin(tr('Partly back') + ': ' + n + '/' + all + ' · ' + tr('rest due') + ' ' + both(d)); }
    if (a === 'unwash') { c.twash = null; lg(c, 'back to wash'); return done(); }
    if (a === 'outgo') { const x = num($('#pamt').value); if (!(x >= 0) || x > bal(c) + 0.005) return toast(tr('The amount must be between 0 and what is owed.')); if (W.t < (c.twash || c.tin) - 60000) return toast(tr('The time is before the clothes were back.')); if (x) c.pay.push(Object.assign({ t: W.t, a: r2(x), k: 'pick', by: AUTH.name }, pmRead('pp'))); c.tout = W.t; if (W.r) c.toutR = W.r; else delete c.toutR; lg(c, 'handed over', (x ? money(x) + ' · ' : '') + whenLabel(W)); return fin(tr('Handed over') + (x ? ' · ' + money(x) : '')); }
    if (a === 'colgo') { const x = num($('#pamt').value); if (!(x > 0) || x > bal(c) + 0.005) return toast(tr('The amount must be above 0 and not more than what is owed.')); if (W.t < c.tin - 60000) return toast(tr('The time is before the clothes were received.')); const pm = pmRead('pp'); c.pay.push(Object.assign({ t: W.t, a: r2(x), k: c.tout ? 'late' : 'pre', by: AUTH.name }, pm)); lg(c, 'payment', money(x) + ' · ' + methodName(methodOf(pm)) + ' · ' + whenLabel(W)); return fin(tr('Payment recorded') + ' · ' + money(x)); }
    if (a === 'dategoo') { const d = $('#pdate').value; if (!d) return toast(tr('Pick a date.')); if (dueOf(c) !== d && !limOk(d, t.s, [t.id])) return; if (c.rw) c.rw.due = d; else c.due = d; lg(c, 'new date', d); return done(tr('New date') + ': ' + both(d)); }
    if (a === 'rwgo') { const d = $('#pdate').value; if (!d) return toast(tr('Pick a date.')); if (T.some(x => x.id !== c.id && !x.vd && x.s === c.s && nv(x.no) === nv(c.no) && !x.tout)) return toast(tr('This number is in use by another ticket that is not delivered.')); const q = Math.round(num($('#pq').value)); if (!(q >= 1 && q <= pcs(c))) return toast(tr('Pieces returned must be between 1 and') + ' ' + pcs(c) + '.'); if (!limOk(d, t.s, [t.id])) return; c.rw = { due: d, note: $('#prsn').value.trim(), out: c.tout, t: W.t }; if (W.r) c.rw.r = W.r; if (q < pcs(c)) c.rw.q = q; c.rwn = (c.rwn || 0) + 1; c.tout = null; delete c.toutR; lg(c, 'returned for rewash', (c.rw.q ? c.rw.q + '/' + pcs(c) + ' · ' : '') + whenLabel(W) + (c.rw.note ? ' · ' + c.rw.note : '')); return fin(tr('Back for rewash')); }
    if (a === 'undoout') { if (c.rw) return; c.tout = null; const i = (c.pay || []).map(p => p.k).lastIndexOf('pick'); if (i >= 0) { lg(c, 'undo handover, payment removed', money(c.pay[i].a)); c.pay.splice(i, 1); } else lg(c, 'undo handover'); return done(); }
    if (a === 'voidgo') { const r = $('#prsn').value.trim(); if (!r) return toast(tr('A reason is needed.')); c.vd = { t: now, r, by: AUTH.name }; lg(c, 'voided', r); return done(tr('Ticket voided')); }
    if (a === 'unvoid') { if (!c.tout && dupOf(c.s, c.no, c.id)) return toast(tr('This number is in use by another ticket.')); c.vd = null; lg(c, 'restored'); return done(); }
    if (a === 'pengo' && isAdmin()) { const x = num($('#pamt').value), r = $('#prsn').value.trim(); if (!(x > 0)) return toast(tr('Enter the penalty amount.')); c.pen = { a: r2(x), r: r || tr('Storage over 4 months'), by: AUTH.name, t: now }; lg(c, 'penalty', money(x) + ' · ' + c.pen.r); return done(tr('Penalty added')); }
    if (a === 'penrm' && isAdmin()) { if (paid(c) > itemsTot(c) + (num(c.xp) || 0) + 0.005) return toast(tr('Part of the penalty is already paid. Edit the payments first.')); delete c.pen; lg(c, 'penalty removed'); return done(); }
    if (a === 'paygo' && isAdmin()) {
      const N = c.pay.map((p, i) => ({ p, a: num(($('#pe' + i) || {}).value), m: pmRead('pm' + i) }));
      if (N.some(n => !(n.a > 0))) return toast(tr('Each amount must be above 0.'));
      if (sum(N, n => n.a) > tot(c) + 0.005) return toast(tr('Payments cannot be more than the total.'));
      N.forEach(n => { const ch = []; if (n.p.a !== n.a) ch.push(n.p.a + '→' + n.a); if ((n.p.y || '') !== (n.m.y || '') || (n.p.b || '') !== (n.m.b || '')) ch.push((n.p.y || '-') + '→' + (n.m.y || '-')); if (ch.length) { n.p.a = r2(n.a); delete n.p.y; delete n.p.b; Object.assign(n.p, n.m); lg(c, 'payment changed', ch.join(', ')); } });
      return done(tr('Payments saved'));
    }
  }

  /* ---------- Scanned paper receipts: a small grey photo kept on the phone and on the server ---------- */
  const IDB = {
    db: null,
    open() { if (this.db) return Promise.resolve(this.db); return new Promise((ok, no) => { if (!window.indexedDB) return no(new Error('no idb')); const r = indexedDB.open('lx_img', 1); r.onupgradeneeded = () => r.result.createObjectStore('img', { keyPath: 'id' }); r.onsuccess = () => { this.db = r.result; ok(this.db); }; r.onerror = () => no(r.error); }); },
    async tx(mode, fn) { const db = await this.open(); return new Promise((ok, no) => { const t = db.transaction('img', mode), st = t.objectStore('img'), q = fn(st); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }); },
    get(id) { return this.tx('readonly', s => s.get(id)).catch(() => null); },
    put(rec) { return this.tx('readwrite', s => s.put(rec)); },
    all() { return this.tx('readonly', s => s.getAll()).catch(() => []); }
  };
  /* photo → grey, cleaned-up JPEG of at most about 250 KB, long side up to 1400 px (enough to read handwriting) */
  async function shrinkReceipt(file) {
    if (!file || !/^image\//.test(file.type || 'image/')) throw new Error('not an image');
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('bad image')); i.src = url; });
      let max = 1400, out = null;
      for (let round = 0; round < 4 && !out; round++, max = Math.round(max * 0.8)) {
        const sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.max(1, Math.round(img.naturalWidth * sc)), h = Math.max(1, Math.round(img.naturalHeight * sc));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
        const id = cx.getImageData(0, 0, w, h), p = id.data, hist = new Uint32Array(256);
        for (let i = 0; i < p.length; i += 4) { const g = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8; p[i] = g; hist[g]++; }
        // stretch from the darkest 1% to the lightest 1% so faded ink and grey paper become clear
        let lo = 0, hi = 255, acc = 0; const n = w * h; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * 0.01) { lo = v; break; } } acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > n * 0.01) { hi = v; break; } }
        const rg = Math.max(30, hi - lo);
        for (let i = 0; i < p.length; i += 4) { const v = Math.max(0, Math.min(255, Math.round((p[i] - lo) * 255 / rg))); p[i] = p[i + 1] = p[i + 2] = v; }
        cx.putImageData(id, 0, 0);
        for (let q = 0.62; q >= 0.32; q -= 0.1) { const d = cv.toDataURL('image/jpeg', q); if (d.length <= 340000) { out = { b64: d.slice(d.indexOf(',') + 1), w, h }; break; } }
        if (out) { const tc = document.createElement('canvas'), ts = 160 / Math.max(w, h); tc.width = Math.round(w * ts); tc.height = Math.round(h * ts); tc.getContext('2d').drawImage(cv, 0, 0, tc.width, tc.height); const td = tc.toDataURL('image/jpeg', 0.6); out.th = td.slice(td.indexOf(',') + 1); }
      }
      if (!out) throw new Error('too big');
      out.kb = Math.round(out.b64.length * 3 / 4 / 1024);
      return out;
    } finally { URL.revokeObjectURL(url); }
  }
  /* ties a photo scanned on the form to its saved ticket, then sends it */
  async function rcLink(id, t) { const r = await IDB.get(id); if (r) { r.tid = t.id; r.s = t.s; await IDB.put(r); } rcSync(); }
  let rcBusy = false;
  async function rcSync() {
    if (rcBusy || !AUTH || !navigator.onLine) return; rcBusy = true;
    try {
      const L = (await IDB.all()).filter(r => !r.sent && r.tid);
      for (const r of L) {
        let res; try { res = await rpc('lx_img_put', { p_user: AUTH.user, p_pin: AUTH.pin, p_id: r.id, p_store: r.s, p_tid: r.tid, p_data: r.b64 }, 60000); } catch (e) { break; } // not reachable yet (or the server is not updated): try again later
        if (res && res.ok) { r.sent = Date.now(); await IDB.put(r); }
        else if (res && /wrong|locked|unknown/.test(res.error || '')) break;
      }
    } finally { rcBusy = false; }
  }
  async function rcLoad(id, s) {
    const r = await IDB.get(id); if (r && r.b64) return r.b64;
    if (!navigator.onLine) return null;
    try { const res = await rpc('lx_img_get', { p_user: AUTH.user, p_pin: AUTH.pin, p_id: id }, 40000); if (res && res.ok && res.data) { await IDB.put({ id, b64: res.data, s, sent: Date.now(), tid: res.tid || '' }); return res.data; } } catch (e) {}
    return null;
  }
  let RCFOR = null; // 'form' or a ticket id
  const rcInput = document.createElement('input'); rcInput.type = 'file'; rcInput.accept = 'image/*'; rcInput.setAttribute('capture', 'environment'); rcInput.hidden = true; rcInput.id = 'rcfile'; document.body.appendChild(rcInput);
  rcInput.addEventListener('change', async () => {
    const f = rcInput.files && rcInput.files[0], target = RCFOR; rcInput.value = ''; if (!f) return;
    toast(tr('Making the receipt photo smaller…'), 6000);
    let o; try { o = await shrinkReceipt(f); } catch (e) { return toast(tr('This photo could not be read. Try again.')); }
    const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), meta = { id, w: o.w, h: o.h, kb: o.kb, t: Date.now(), th: o.th };
    if (target === 'form') {
      await IDB.put({ id, b64: o.b64, s: F.s, tid: '', sent: 0 }); F.rc = meta; toast(tr('Receipt scanned') + ' · ' + o.kb + ' KB'); render(); return;
    }
    const t = T.find(x => x.id === target); if (!t) return;
    await IDB.put({ id, b64: o.b64, s: t.s, tid: t.id, sent: 0 });
    const c = JSON.parse(JSON.stringify(t)); c.rc = meta; lg(c, 'receipt scanned', o.kb + ' KB'); saveTicket(c); toast(tr('Receipt scanned') + ' · ' + o.kb + ' KB'); render(); rcSync();
  });
  function vRcSheet(t) {
    return '<div class="hd"><h2>🧾 ' + esc(tr('Paper receipt')) + ' #' + esc(t.no) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div>' +
      '<p class="sub">' + esc(short(ymdOf(t.rc.t))) + ' ' + D8.time(t.rc.t) + ' · ' + (t.rc.kb || '?') + ' KB</p>' +
      '<div class="rcview" id="rcview"><p class="sub">' + esc(tr('Loading…')) + '</p></div>' +
      '<div class="row" style="margin-top:10px"><button type="button" class="btn ghost sm" data-a="rcadd" data-id="' + esc(t.id) + '">📷 ' + esc(tr('Scan again')) + '</button><a class="btn ghost sm" id="rcdl" hidden download="receipt-' + esc(t.no) + '.jpg">' + IC.dl + esc(tr('Save the photo')) + '</a></div>';
  }
  async function fillRcSheet(t) {
    const b = await rcLoad(t.rc.id, t.s), box = $('#rcview'); if (!box || !sheet || sheet.k !== 'rc' || sheet.id !== t.id) return;
    if (!b) { box.innerHTML = '<p class="sub">' + esc(tr(navigator.onLine ? 'The photo is not on the server yet. It is still on the phone that scanned it and will upload from there.' : 'You are offline. The photo will show when the internet is back.')) + '</p>'; return; }
    const src = 'data:image/jpeg;base64,' + b; box.innerHTML = '<img alt="' + esc(tr('Paper receipt')) + ' #' + esc(t.no) + '" src="' + src + '">';
    const dl = $('#rcdl'); if (dl) { dl.href = src; dl.hidden = false; }
  }

  /* ---------- Printing: receipt and bag tags ---------- */
  const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  function printData(t, o) {
    const am = o.lang === 'am', P = x => am ? ((window.AM_DICT || {})[x] || x) : x;
    const m = n => (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }) + (SET.cur ? ' ' + (am && /^birr$/i.test(SET.cur) ? 'ብር' : SET.cur) : '');
    const dt = d => am ? D8.etText(d, true) + ' (' + D8.euText(d) + ')' : D8.euText(d, true) + ' (' + D8.etText(d) + ')';
    const sv = k => P(SVC[k] || SVC.w), due = dueOf(t) || today();
    const flags = [t.sv === 'same' ? '⚡ ' + P('Same day') : t.sv === 'next' ? '🌅 ' + P('Next morning') : '', t.star ? '⭐ ' + P('Special attention') : ''].filter(Boolean).join(' · ');
    const items = t.bulk ? [[pcs(t) + ' ' + P('clothes (total)'), m(num(t.bulk.a) || 0)]] : (t.it || []).map(i => [i.q + '× ' + i.d + (i.k && i.k !== 'w' ? ' (' + sv(i.k) + ')' : ''), m(i.q * i.p)]);
    const sums = [];
    if (t.xp) sums.push([P('Express charge'), m(t.xp)]);
    if (t.pen) sums.push([P('Penalty'), m(num(t.pen.a) || 0)]);
    sums.push([P('Total'), m(tot(t)), 1], [P('Paid'), m(paid(t))], [P('Balance'), m(bal(t)), 1]);
    return { paper: o.paper, what: o.what, tags: o.tags, shop: shopName(t.s), title: P('Laundry receipt'), no: t.no, flags,
      rows: [[P('Received'), dt(ymdOf(t.tin)) + ' ' + D8.time(t.tin, am ? 'am' : 'en')], [P('Ready on'), dt(due)], [P('Customer'), t.c || '—']].concat(t.ph ? [[P('Phone'), t.ph]] : []).concat([[P('Pieces'), String(pcs(t))]]),
      items, sums, nt: t.nt || '', foot: P('Please bring this receipt to collect your clothes. Thank you!'),
      tag: { lines: [shopName(t.s), t.c || '', pcs(t) + ' ' + P('pcs') + ' · ' + P('Ready on') + ' ' + (am ? D8.etText(due) : short(due)), flags].filter(Boolean) } };
  }
  function printOpts() { return Object.assign({ what: 'both', paper: '80', lang: PREF.msgLang || 'am', tags: 1 }, PREF.print || {}); }
  function vPrintSheet(t) {
    const o = Object.assign(printOpts(), sheet.o || {}), r = LXPrint.build(printData(t, o));
    const seg = (key, opts) => '<div class="seg" role="group" style="margin-top:8px">' + opts.map(x => '<button type="button" data-a="popt" data-k="' + key + '" data-v="' + x[0] + '" aria-pressed="' + (String(o[key]) === x[0]) + '"' + (x[2] ? ' data-notr' : '') + '>' + (x[2] ? x[1] : esc(tr(x[1]))) + '</button>').join('') + '</div>';
    return '<div class="hd"><h2>🖨 ' + esc(tr('Print')) + ' #' + esc(t.no) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div>' +
      seg('what', [['both', 'Receipt and bag tag'], ['receipt', 'Receipt only'], ['tag', 'Bag tag only']]) +
      seg('paper', [['58', '58 mm', 1], ['80', '80 mm', 1], ['a4', 'A4 page']]) +
      seg('lang', [['am', 'አማርኛ', 1], ['en', 'English', 1]]) +
      (o.what !== 'receipt' ? '<label class="f"><span class="l">' + esc(tr('How many bag tags')) + '</span><input id="ptags" inputmode="numeric" value="' + o.tags + '"></label>' : '') +
      '<div class="pprev" data-notr><style>' + r.css.replace(/@page\{[^}]*\}/, '') + '</style>' + r.html + '</div>' +
      '<button type="button" class="btn wide" data-a="printgo" data-id="' + esc(t.id) + '">🖨 ' + esc(tr('Print')) + '</button>' +
      '<p class="sub">' + esc(tr(isNative() ? 'The phone’s browser opens with the receipt. Choose your printer there (a Bluetooth receipt printer needs its printing app, for example RawBT).' : 'Choose your printer in the print window. For a small receipt printer pick 58 or 80 mm.')) + '</p>';
  }
  function doPrint(t) {
    const o = Object.assign(printOpts(), sheet && sheet.o || {}), ti = $('#ptags'); if (ti) o.tags = Math.max(1, Math.min(20, Math.round(num(ti.value)) || 1));
    PREF.print = o; LS.set('lx_pref', PREF);
    const d = printData(t, o);
    if (isNative()) { const url = 'https://josecoolboy92.github.io/hotel-apps/laundry/print.html#' + LXPrint.pack(d), P = window.Capacitor.Plugins || {}; if (P.Browser && P.Browser.open) P.Browser.open({ url }); else window.open(url, '_system'); return; }
    const r = LXPrint.build(d), el = $('#print'); el.innerHTML = '<style>' + r.css + '</style>' + r.html;
    const t0 = T.find(x => x.id === t.id); if (t0) { const c = JSON.parse(JSON.stringify(t0)); c.prn = (c.prn || 0) + 1; lg(c, 'printed', tr(o.what === 'tag' ? 'Bag tag only' : o.what === 'receipt' ? 'Receipt only' : 'Receipt and bag tag')); saveTicket(c); }
    setTimeout(() => { window.print(); }, 50);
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
      const lm = limsOn(k, myStore()).length ? limAt(k, myStore()) || (k >= td ? limsOn(k, null).map(r => ({ r, c: 0, over: !r.n }))[0] : null) : null, big = cal === 'et' ? e.d : gd, small = cal === 'et' ? gd + ' ' + D8.MO[+k.slice(5, 7) - 1] : D8.etMonthName(e.m).slice(0, 3) + ' ' + e.d;
      g += '<button type="button" class="day' + (k === CM.sel ? ' sel' : '') + (k === td ? ' now' : '') + '" data-a="day" data-v="' + k + '" aria-label="' + esc(both(k)) + (x.p ? ', ' + x.p + ' ' + esc(tr('to deliver')) : '') + (lm ? ', ' + esc(limTxt(lm)) : '') + '">' + (lm ? '<i class="lm' + (lm.over ? ' full' : '') + '">' + (lm.over ? '⛔' : '🚦') + '</i>' : '') + '<span>' + big + '</span><small>' + esc(small) + '</small>' + (x.p ? '<b class="bg' + (k < td ? ' late' : '') + '">' + x.p + '</b>' : x.d ? '<b class="bg done">✓</b>' : '') + '</button>'; }
    const sel = CM.sel, D = live().filter(t => dueOf(t) === sel).sort((x, y) => (!!x.tout) - (!!y.tout)), O = sel === td ? live().filter(t => !t.tout && dueOf(t) && dueOf(t) < td) : [];
    const miss = D.concat(O).filter(t => ['wash', 'part', 'rewash'].indexOf(stt(t)) >= 0);
    return '<h1>' + esc(tr('Calendar')) + '</h1><div class="seg" role="group" aria-label="' + esc(tr('Calendar')) + '"><button type="button" data-a="calset" data-v="et" aria-pressed="' + (cal === 'et') + '">' + esc(tr('Ethiopian')) + '</button><button type="button" data-a="calset" data-v="eu" aria-pressed="' + (cal === 'eu') + '">' + esc(tr('European')) + '</button></div>' +
      '<div class="row" style="margin-top:10px"><button type="button" class="ib" data-a="cm" data-v="-1" aria-label="' + esc(tr('Previous month')) + '">‹</button><b class="grow" style="text-align:center">' + esc(D8.monthLabel(CM.k)) + '</b><button type="button" class="ib" data-a="cm" data-v="1" aria-label="' + esc(tr('Next month')) + '">›</button></div>' +
      '<div class="cal">' + g + '</div><h2>' + esc(both(sel, true)) + '</h2>' +
      (sel >= td ? limsOn(sel, myStore()).map(r => { const c = r.s === 'each' && myStore() == null ? null : limN(r, sel, r.s === 'each' ? myStore() : r.s === 'all' ? null : +r.s); return '<div class="note ' + (c != null && c >= r.n ? 'bad' : 'warn') + '" style="margin:0 0 8px">' + (r.n ? '🚦 ' + esc(tr('At most')) + ' ' + r.n + ' ' + esc(tr('tickets a day')) : '⛔ ' + esc(tr('Closed'))) + ' · ' + esc(limWho(r)) + (c != null ? ' · <b>' + c + ' ' + esc(tr('given already')) + '</b>' : '') + (r.why ? ' · ' + esc(r.why) : '') + '</div>'; }).join('') + (isAdmin() ? '<button type="button" class="btn ghost wide" data-a="limnew" data-v="' + sel + '" style="margin:0 0 10px">🚦 ' + esc(tr('Limit this day')) + '</button>' : '') : '') +
      (miss.length ? '<div class="card"><p class="sub" style="margin:0">' + esc(tr('Not back from washing yet')) + ': ' + miss.length + '</p>' + dateField('Move them to', 'id="bmd"', limFree(addDays(sel > td ? sel : td, 1), myStore(), 1, miss.map(t => t.id), miss.length) || addDays(sel > td ? sel : td, 1), '', 0, { s: myStore(), ex: miss.map(t => t.id) }) + '<button type="button" class="btn sm" data-a="bmv" style="margin-top:10px">' + esc(tr('Move')) + ' ' + miss.length + '</button></div>' : '') +
      (O.length ? '<h3 style="color:var(--bad)">' + esc(tr('Overdue')) + ' (' + O.length + ')</h3>' + O.map(card).join('') : '') + (D.length ? D.map(card).join('') : '<div class="empty">' + esc(tr('Nothing due this day.')) + '</div>');
  }

  /* ---------- Stock ---------- */
  // Like the old app: each shop with Ready / At wash buttons; the chosen one shows its tickets in a grid. Tap a ticket to act on it,
  // and after the action you come back to the same shop and the same list.
  const STK = { sec: PREF.stkSec || 'ready', xf: '', more: {}, gaps: false, old: false, openA: {}, q: {}, view: 'clothes', kind: 'all', selOn: null, sel: {} };
  let CHK = LS.get('lx_chk', null); // a stock check in progress (kept on this phone until it is finished)
  const SECS = [['ready', 'Ready', 'Ready for pickup'], ['wash', 'At wash', 'At wash (not in the shop yet)'], ['part', 'Partly back', 'Partly back: the rest is still at wash'], ['rewash', 'Rewash', 'Back for rewash']];
  const daysIn = t => Math.floor((Date.now() - (t.twash || t.tin)) / 864e5);
  const priOf = t => (t.sv === 'same' ? 4 : t.sv === 'next' ? 3 : 0) + (t.star ? 1 : 0);
  const svIcon = t => (t.star ? '⭐' : '') + (t.sv === 'same' ? '⚡' : t.sv === 'next' ? '🌅' : '');
  const usesSent = i => T.some(t => t.s === i && t.tsent && Date.now() - t.tsent < 45 * 864e5); // only shops that record sending are asked about it
  function tile(t, k) {
    const b = bal(t), td = today(), due = k === 'part' ? t.part.due : dueOf(t), late = k === 'ready' ? daysIn(t) >= 7 : due && due < td;
    const line = k === 'ready' ? (daysIn(t) > 0 ? daysIn(t) + ' ' + tr('days in the shop') : tr('in the shop today')) : k === 'part' ? t.part.back + '/' + t.part.of + ' ' + tr('back') : k === 'rewash' ? (t.rw && t.rw.q ? t.rw.q + '/' + pcs(t) + ' ' + tr('pcs') : '') : SET.wash && WSH[wid(t)] ? tr(WL[wst(t)]) : t.tsent ? tr('sent') + ' ' + short(ymdOf(t.tsent)) + ' ' + hhmm(t.tsent) : usesSent(t.s) ? tr('not sent yet') : '';
    const dl = due ? '<small class="due' + (due < td ? ' down' : '') + '">📅 ' + esc(D8.etText(due)) + ' · ' + esc(relDay(due)) + '</small>' : '';
    const selm = STK.selOn != null && STK.selOn === t.s, on = selm && STK.sel[t.id];
    return '<button type="button" class="tile ' + k + (late ? ' late' : '') + (on ? ' sel' : '') + '" data-a="' + (selm ? 'stkpick' : 'stk') + '" data-id="' + esc(t.id) + '"' + (selm ? ' aria-pressed="' + !!on + '"' : '') + '>' + (selm ? '<i class="tick">' + (on ? '✓' : '') + '</i>' : '') + '<b>' + svIcon(t) + esc(t.no) + '</b><small>' + (t.c ? U(t.c) : esc(tr('No name'))) + ' · ' + pcs(t) + ' ' + esc(tr('pcs')) + '</small>' + dl + (line ? '<small' + (late && k === 'ready' ? ' class="down"' : '') + '>' + esc(line) + '</small>' : '') + (b > 0 ? '<small class="down">' + esc(tr('owes')) + ' ' + esc(money(b)) + '</small>' : '') + '</button>';
  }
  function vStock() {
    const adm = myStore() == null; if (adm && SFILT !== 'all' && shopIdx().indexOf(+SFILT) < 0) SFILT = 'all';
    const one = !adm || SFILT !== 'all', shops = !adm ? [myStore()] : shopIdx().filter(i => SFILT === 'all' || i === +SFILT);
    if (CHK && isAdmin()) return vCheck();
    const Q = {}; (adm ? shopIdx() : shops).forEach(i => { Q[i] = issues(i).filter(x => x.st !== 'ok'); });
    const qn = sum(shops, i => Q[i].length), n99 = n => n > 99 ? '99+' : n;
    let h = '<h1>' + esc(tr('Stock')) + '</h1>';
    if (adm) h += '<div class="shtabs" role="tablist" aria-label="' + esc(tr('Shop')) + '">' + [['all', tr('All shops')]].concat(shopIdx().map(i => [String(i), shopName(i)])).map(x => '<button type="button" role="tab" data-a="shtab" data-v="' + x[0] + '" aria-selected="' + (SFILT === x[0]) + '">' + esc(x[1]) + (x[0] !== 'all' && Q[x[0]].length ? '<i>' + n99(Q[x[0]].length) + '</i>' : '') + '</button>').join('') + '</div>';
    h += '<div class="seg" role="tablist" style="margin:10px 0"><button type="button" role="tab" data-a="stkview" data-v="clothes" aria-pressed="' + (STK.view !== 'check') + '">🧺 ' + esc(tr('Clothes')) + '</button><button type="button" role="tab" data-a="stkview" data-v="check" aria-pressed="' + (STK.view === 'check') + '">' + (qn ? '⚠' : '✓') + ' ' + esc(tr('Needs attention')) + (qn ? ' · ' + qn : '') + '</button></div>';
    if (STK.view === 'check') return h + vIssues(shops, one, Q);
    const A = live().filter(t => !t.tout && shops.indexOf(t.s) >= 0), xf = t => !STK.xf || (STK.xf === 'star' ? t.star : t.sv === STK.xf);
    const of = k => A.filter(t => stt(t) === k);
    h += '<div class="sect" role="group" aria-label="' + esc(tr('Which clothes')) + '">' + SECS.map(x => { const L0 = of(x[0]); return '<button type="button" class="s-' + x[0] + '" data-a="stksec" data-v="' + x[0] + '" aria-pressed="' + (STK.sec === x[0]) + '"><b>' + L0.length + '</b><span>' + esc(tr(x[1])) + '</span><small>' + sum(L0, pcs) + ' ' + esc(tr('pcs')) + '</small></button>'; }).join('') + '</div>';
    const cnt = k => A.filter(t => stt(t) === STK.sec && (k === 'star' ? t.star : t.sv === k)).length;
    h += '<div class="chips" role="group" aria-label="' + esc(tr('Speed')) + '">' + [['same', '⚡ ' + tr('Same day')], ['next', '🌅 ' + tr('Next morning')], ['star', '⭐ ' + tr('Special attention')]].map(x => '<button type="button" data-a="stkxf" data-v="' + x[0] + '" aria-pressed="' + (STK.xf === x[0]) + '">' + esc(x[1]) + ' · ' + cnt(x[0]) + '</button>').join('') + '</div>';
    h += '<p class="sub" style="margin:4px 0">' + esc(tr('Tap a ticket to open it. Red = waiting 7 days or more, or late.')) + '</p>';
    // how many tickets and pieces each shop has, in the shop and still at wash
    const inShop = t => stt(t) === 'ready' ? pcs(t) : stt(t) === 'part' ? t.part.back : 0, atHub = t => stt(t) === 'wash' ? pcs(t) : stt(t) === 'part' ? t.part.of - t.part.back : stt(t) === 'rewash' ? (t.rw.q || pcs(t)) : 0;
    const ov = shops.map(i => { const a = A.filter(t => t.s === i), sh = a.filter(t => inShop(t) > 0), hb = a.filter(t => atHub(t) > 0), lc = lastCheck(i); return { i, st: sh.length, sp: sum(sh, inShop), ht: hb.length, hp: sum(hb, atHub), lc }; });
    if (!one) h += '<div class="sc"><table class="ov"><tr><th>' + esc(tr('Shop')) + '</th><th>' + esc(tr('In the shop')) + '</th><th>' + esc(tr('At wash')) + '</th><th>' + esc(tr('All')) + '</th><th>' + esc(tr('Last check')) + '</th></tr>' +
      ov.map(r => '<tr><td><button type="button" class="lnk" data-a="shtab" data-v="' + r.i + '">' + esc(shopName(r.i)) + '</button>' + '</td><td><b>' + r.st + '</b> ' + esc(tr('tickets')) + '<br><span class="sub">' + r.sp + ' ' + esc(tr('pcs')) + '</span></td><td><b>' + r.ht + '</b> ' + esc(tr('tickets')) + '<br><span class="sub">' + r.hp + ' ' + esc(tr('pcs')) + '</span></td><td><b>' + (r.sp + r.hp) + '</b> ' + esc(tr('pcs')) + '</td><td>' + (r.lc ? esc(short(ymdOf(r.lc.end))) + '<br><span class="' + (r.lc.sum.bad ? 'down' : 'up') + '">' + (r.lc.sum.bad ? r.lc.sum.bad + ' ' + esc(tr('problems')) : '✓ ' + esc(tr('all found'))) + '</span>' : '<span class="sub">' + esc(tr('never')) + '</span>') + '</td></tr>').join('') +
      (ov.length > 1 ? '<tr class="tt"><td>' + esc(tr('Total')) + '</td><td>' + sum(ov, r => r.st) + ' · ' + sum(ov, r => r.sp) + ' ' + esc(tr('pcs')) + '</td><td>' + sum(ov, r => r.ht) + ' · ' + sum(ov, r => r.hp) + ' ' + esc(tr('pcs')) + '</td><td>' + sum(ov, r => r.sp + r.hp) + ' ' + esc(tr('pcs')) + '</td><td></td></tr>' : '') + '</table></div>';
    const sec = SECS.find(x => x[0] === STK.sec) || SECS[0];
    shops.forEach(i => {
      const a = A.filter(t => t.s === i), L0 = a.filter(t => stt(t) === sec[0] && xf(t)).sort(sec[0] === 'ready' ? (x, y) => priOf(y) - priOf(x) || readyAt(x) - readyAt(y) : (x, y) => priOf(y) - priOf(x) || String((x.part && x.part.due) || dueOf(x) || '').localeCompare(String((y.part && y.part.due) || dueOf(y) || '')));
      const pill = k => { const n = a.filter(t => stt(t) === k).length; return (k === 'part' || k === 'rewash') && !n ? '' : '<button type="button" class="pillb s-' + k + '" data-a="stksec" data-v="' + k + '" aria-pressed="' + (STK.sec === k) + '">' + esc(tr(LB[k])) + ' ' + n + '</button>'; };
      const cap = STK.more[i] ? 1000 : 60;
      h += (one ? '<div class="shopbox one">' : '<details class="shopbox" data-shop="' + i + '"' + (STK.openA[i] ? ' open' : '') + '><summary><span class="grow"><b>' + esc(shopName(i)) + '</b></span><span class="pills">' + ['ready', 'wash', 'part', 'rewash'].map(pill).join('') + '</span></summary>') +
        '<div class="row" style="justify-content:space-between;margin:4px 0"><h3 class="s-' + sec[0] + '" style="margin:6px 0">' + esc(tr(sec[2])) + ' · ' + L0.length + ' / ' + sum(L0, pcs) + ' ' + esc(tr('pcs')) + '</h3>' +
          (sec[0] !== 'ready' && L0.length ? '<button type="button" class="btn ghost sm" data-a="stkselmode" data-v="' + i + '">' + esc(tr(STK.selOn === i ? 'Stop choosing' : 'Choose several')) + '</button>' : '') +
          (isAdmin() ? '<button type="button" class="btn ghost sm" data-a="chkstart" data-v="' + i + '">📋 ' + esc(tr('Check shop items')) + '</button>' : '') + '</div>' +
        (STK.selOn === i ? batchBar(i, sec[0], L0) : '') +
        (L0.length ? '<div class="tiles">' + L0.slice(0, cap).map(t => tile(t, sec[0])).join('') + '</div>' + (L0.length > cap ? '<button type="button" class="btn ghost wide" data-a="stkmore" data-v="' + i + '">' + esc(tr('Show all')) + ' (' + L0.length + ')</button>' : '') : '<p class="sub">' + esc(tr('Nothing here.')) + '</p>') +
        (lastCheck(i) ? '<button type="button" class="note ' + (lastCheck(i).sum.bad ? 'warn' : 'ok') + '" data-a="chkopen" data-id="' + esc(lastCheck(i).id) + '" style="width:100%;text-align:left;border:0;cursor:pointer;margin:10px 0 0">📋 ' + esc(tr('Last check')) + ': ' + esc(short(ymdOf(lastCheck(i).end))) + ' ' + hhmm(lastCheck(i).end) + ' · ' + lastCheck(i).sum.ok + '/' + lastCheck(i).sum.n + ' ' + esc(tr('all found')) + (lastCheck(i).sum.bad ? ' · ⚠ ' + lastCheck(i).sum.bad + ' ' + esc(tr('problems')) : '') + '</button>' : '') +
        (a.some(t => bal(t) > 0) ? '<p class="sub" style="margin:10px 0 0">' + esc(tr('Balance to collect')) + ': <b class="down">' + esc(money(sum(a, t => Math.max(0, bal(t))))) + '</b></p>' : '') + (one ? '</div>' : '</details>');
    });
    return h;
  }
  function batchBar(i, sec, L0) {
    const ids = Object.keys(STK.sel).filter(id => STK.sel[id] && L0.some(t => t.id === id)), key = 'b' + i;
    const btns = sec === 'wash' ? [['sent', 'Sent to the wash hub'], ['back', 'All back from wash']] : sec === 'part' ? [['back', 'The rest is back']] : [['back', 'Back from rewash']];
    return '<div class="batch"><div class="row"><b class="grow">' + ids.length + ' ' + esc(tr('chosen')) + '</b><button type="button" class="btn ghost sm" data-a="stkall" data-v="' + i + '">' + esc(tr('Choose all')) + '</button><button type="button" class="btn ghost sm" data-a="stknone">' + esc(tr('Clear')) + '</button></div>' + whenHtml(key) +
      '<div class="row" style="margin-top:8px">' + btns.map(x => '<button type="button" class="btn ' + (x[0] === 'back' ? 'ok' : '') + ' sm" data-a="stkbatch" data-v="' + x[0] + '" data-s="' + i + '"' + (ids.length ? '' : ' disabled') + '>' + esc(tr(x[1])) + ' (' + ids.length + ')</button>').join('') + '</div></div>';
  }
  /* ---------- Stock check: the owner counts what is really in a shop ---------- */
  const CHKS = () => Object.values(DB.rows).filter(r => r.kind === 'check' && !r.deleted).map(r => r.data);
  const lastCheck = i => CHKS().filter(c => c.s === i).sort((a, b) => b.end - a.end)[0] || null;
  const chkList = i => live().filter(t => t.s === i && !t.tout && (stt(t) === 'ready' || stt(t) === 'part')).map(t => ({ t, exp: stt(t) === 'part' ? t.part.back : pcs(t) })).sort((a, b) => nv(a.t.no) - nv(b.t.no));
  const chkSave = () => LS.set('lx_chk', CHK);
  function chkSum(L0) {
    let ok = 0, bad = 0, open = 0, got = 0, exp = 0;
    L0.forEach(x => { const m = CHK.m[x.t.id]; exp += x.exp; if (!m) { open++; return; } got += m.got; if (m.got >= x.exp) ok++; else bad++; });
    return { ok, bad: bad + CHK.extra.length, open, got, exp, n: L0.length, checked: ok + bad };
  }
  function vCheck() {
    const L0 = chkList(CHK.s), S0 = chkSum(L0), f = CHK.f || 'all';
    const show = L0.filter(x => { const m = CHK.m[x.t.id]; return f === 'all' || (f === 'open' ? !m : m && m.got < x.exp); });
    let h = '<h1>📋 ' + esc(tr('Check shop items')) + ' · ' + esc(shopName(CHK.s)) + '</h1><p class="sub">' + esc(tr('Started')) + ' ' + esc(short(ymdOf(CHK.st))) + ' ' + hhmm(CHK.st) + ' · ' + esc(tr('Count the clothes that are really in the shop. Tap a ticket when its clothes are all there, or type the number on the bag.')) + '</p>' +
      '<div class="stats"><div class="stat"><span>' + esc(tr('Tickets checked')) + '</span><b>' + S0.checked + ' / ' + S0.n + '</b></div><div class="stat"><span>' + esc(tr('Pieces counted')) + '</span><b>' + S0.got + ' / ' + S0.exp + '</b></div><div class="stat"><span>' + esc(tr('Problems')) + '</span><b class="' + (S0.bad ? 'down' : 'up') + '">' + S0.bad + '</b></div></div>' +
      '<div style="height:10px;background:var(--line);border-radius:99px;overflow:hidden"><i style="display:block;height:100%;width:' + (S0.n ? Math.round(S0.checked / S0.n * 100) : 100) + '%;background:var(--ok)"></i></div>' +
      '<div class="row" style="margin-top:12px"><input id="chkno" class="grow" inputmode="numeric" autocomplete="off" placeholder="' + esc(tr('Ticket number on the bag')) + '" aria-label="' + esc(tr('Ticket number on the bag')) + '"><button type="button" class="btn sm" data-a="chkfind">' + esc(tr('Found')) + '</button></div><div class="hint" id="chkhint"></div>' +
      '<div class="chips" role="group">' + [['all', 'All'], ['open', 'Not checked'], ['bad', 'Problems']].map(x => '<button type="button" data-a="chkf" data-v="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">' + esc(tr(x[1])) + '</button>').join('') + '</div>' +
      '<div class="tiles">' + show.map(x => { const m = CHK.m[x.t.id], st = !m ? '' : m.got >= x.exp ? ' ok' : m.got ? ' short' : ' miss';
        return '<button type="button" class="tile chk' + st + '" data-a="chktap" data-id="' + esc(x.t.id) + '"><b>' + esc(x.t.no) + '</b><small>' + (x.t.c ? U(x.t.c) : esc(tr('No name'))) + '</small><small>' + (m ? (m.got >= x.exp ? '✓ ' + x.exp + ' ' + esc(tr('pcs')) : '⚠ ' + m.got + ' / ' + x.exp + ' ' + esc(tr('pcs'))) : x.exp + ' ' + esc(tr('pcs')) + (stt(x.t) === 'part' ? ' (' + esc(tr('partly back')) + ')' : '')) + '</small></button>'; }).join('') + '</div>' +
      (show.length ? '' : '<p class="sub">' + esc(tr('Nothing here.')) + '</p>') +
      (CHK.extra.length ? '<h3>' + esc(tr('Found in the shop but not on the list')) + '</h3><div class="card">' + CHK.extra.map((e, k) => '<div class="list-item"><div class="grow"><b>#' + esc(e.no) + '</b> · ' + e.q + ' ' + esc(tr('pcs')) + (e.note ? ' · ' + U(e.note) : '') + '</div><button type="button" class="btn ghost sm" data-a="chkxdel" data-v="' + k + '" aria-label="' + esc(tr('Remove')) + '">' + IC.x + '</button></div>').join('') + '</div>' : '') +
      '<button type="button" class="btn ok wide" data-a="chkdone">' + esc(tr('Finish the check')) + '</button><button type="button" class="btn ghost wide" data-a="chkcancel">' + esc(tr('Stop without saving')) + '</button>';
    return h;
  }
  function chkSheet() {
    const x = chkList(CHK.s).find(y => y.t.id === sheet.id); if (!x) return '';
    const m = CHK.m[x.t.id];
    return '<div class="hd"><h2>#' + esc(x.t.no) + ' · ' + esc(shopName(CHK.s)) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div><p>' + (x.t.c ? U(x.t.c) + ' · ' : '') + esc(tr('should be')) + ' <b>' + x.exp + ' ' + esc(tr('pcs')) + '</b></p>' +
      '<label class="f"><span class="l">' + esc(tr('Pieces found')) + '</span><input id="chkq" inputmode="numeric" value="' + (m ? m.got : x.exp) + '"></label><label class="f"><span class="l">' + esc(tr('Note (optional)')) + '</span><input id="chkn" maxlength="100" value="' + esc(m && m.note || '') + '"></label>' +
      '<div class="g2" style="margin-top:12px"><button type="button" class="btn ok" data-a="chkset" data-v="all" data-id="' + esc(x.t.id) + '">✓ ' + esc(tr('All here')) + '</button><button type="button" class="btn" data-a="chkset" data-v="count" data-id="' + esc(x.t.id) + '">' + esc(tr('Save this count')) + '</button><button type="button" class="btn bad" data-a="chkset" data-v="none" data-id="' + esc(x.t.id) + '">✗ ' + esc(tr('Not in the shop')) + '</button><button type="button" class="btn ghost" data-a="chkset" data-v="clear" data-id="' + esc(x.t.id) + '">' + esc(tr('Not checked yet')) + '</button></div>';
  }
  function chkFinish() {
    const L0 = chkList(CHK.s), S0 = chkSum(L0), now = Date.now(), id = 'k' + now.toString(36);
    const items = L0.map(x => { const m = CHK.m[x.t.id]; return { id: x.t.id, no: x.t.no, exp: x.exp, got: m ? m.got : null, note: m && m.note || '' }; });
    const rec = { id, s: CHK.s, st: CHK.st, end: now, by: AUTH.name, items: items.filter(x => x.got != null && x.got < x.exp).concat(items.filter(x => x.got == null)).slice(0, 250).map(x => ({ no: x.no, exp: x.exp, got: x.got, note: x.note })), extra: CHK.extra.slice(0, 60).map(e => ({ no: e.no, q: e.q, note: e.note.slice(0, 80) })), sum: { n: S0.n, ok: S0.ok, bad: S0.bad, open: S0.open, got: S0.got, exp: S0.exp } };
    put('check', id, rec, CHK.s);
    items.forEach(it => { if (it.got == null || it.got >= it.exp) return; const t = T.find(y => y.id === it.id); if (!t) return; const c = JSON.parse(JSON.stringify(t)); lg(c, it.got === 0 ? 'stock check: not in the shop' : 'stock check: pieces missing', it.got + '/' + it.exp + (it.note ? ' · ' + it.note : '')); saveTicket(c); });
    CHK = null; LS.del('lx_chk'); sheet = { k: 'chkview', id }; render();
  }
  function chkView(rec) {
    const bad = rec.items.filter(x => x.got != null && x.got < x.exp), open = rec.items.filter(x => x.got == null);
    return '<div class="hd"><h2>📋 ' + esc(shopName(rec.s)) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div><p class="sub">' + esc(both(ymdOf(rec.end), true)) + ' · ' + hhmm(rec.st) + '–' + hhmm(rec.end) + ' · ' + esc(rec.by || '') + '</p>' +
      '<div class="stats"><div class="stat"><span>' + esc(tr('All found')) + '</span><b class="up">' + rec.sum.ok + '</b></div><div class="stat"><span>' + esc(tr('Problems')) + '</span><b class="' + (rec.sum.bad ? 'down' : 'up') + '">' + rec.sum.bad + '</b></div><div class="stat"><span>' + esc(tr('Pieces counted')) + '</span><b>' + rec.sum.got + ' / ' + rec.sum.exp + '</b></div>' + (rec.sum.open ? '<div class="stat"><span>' + esc(tr('Not checked')) + '</span><b>' + rec.sum.open + '</b></div>' : '') + '</div>' +
      (bad.length ? '<h3 class="down">' + esc(tr('Missing pieces or tickets')) + '</h3><div class="card">' + bad.map(x => '<div class="list-item"><div class="grow"><b>#' + esc(x.no) + '</b> · ' + x.got + ' / ' + x.exp + ' ' + esc(tr('pcs')) + (x.note ? ' · ' + U(x.note) : '') + '</div></div>').join('') + '</div>' : '') +
      (rec.extra && rec.extra.length ? '<h3>' + esc(tr('Found in the shop but not on the list')) + '</h3><div class="card">' + rec.extra.map(e => '<div class="list-item"><div class="grow"><b>#' + esc(e.no) + '</b> · ' + e.q + ' ' + esc(tr('pcs')) + (e.note ? ' · ' + U(e.note) : '') + '</div></div>').join('') + '</div>' : '') +
      (open.length ? '<h3>' + esc(tr('Not checked')) + '</h3><p class="sub">' + open.map(x => '#' + esc(x.no)).join(', ') + '</p>' : '') +
      (!bad.length && !open.length && !(rec.extra || []).length ? '<div class="note ok">✓ ' + esc(tr('Every ticket and every piece was found.')) + '</div>' : '');
  }
  /* ---------- Needs checking ----------
     Everything that looks wrong in a shop, sorted into kinds. The admin ticks what is fine; nothing has to be written.
     A tick holds for that situation only: if the ticket gets a new date and is late again, it comes back.
     Ticks and replies are kept as "gap" rows, which only the admin can mark as fine. */
  // kind, sign, title, what it means, short name for the button, what to do
  const QK = [['late', '⏰', 'Late: due date passed, not back yet', 'The date has passed and the clothes are not ready.', 'late, not back', 'If the clothes are here, tap All back from wash. If only some are, tap Partly back. If not, give a new date and tell the customer.'],
    ['part', '🧺', 'Partly back: the rest is still at wash', 'Only some pieces came back from wash.', 'partly back', 'Ask the wash for the rest. When it comes, tap The rest is back. If it will come later, change the day.'],
    ['gap', '🔢', 'Missing ticket numbers', 'A number was skipped and later ones were used.', 'missing numbers', ''],
    ['cnt', '🔍', 'Not found when counting', 'From the last count of the clothes in this shop.', 'not found', 'Look for the missing pieces, then count again or tap ✓ when they are found.'], ['sent', '🚚', 'Not sent to wash', 'Received more than a day ago and not marked as sent.', 'not sent', 'If they were picked up, tap Sent to the wash hub.'], ['price', '🏷', 'No price', 'The ticket total is zero.', 'no price', 'Tap Edit and write the price.'],
    ['owed', '💰', 'Handed over but not fully paid', 'The customer took the clothes and still owes money.', 'not fully paid', 'When the customer pays, tap Collect balance.'], ['unc', '📦', 'Ready, not collected for 7 days or more', 'Call the customer.', 'not collected', 'Call the customer or tap Message. If the clothes were already taken, tap Hand over.'], ['old', '⏳', 'Uncollected for more than 4 months', 'A penalty can be added on the ticket.', 'over 4 months', 'Call the customer. The admin can add a penalty.']];
  // worked out once per change, because the strip on top needs it on every page
  function issues(i) { const k = [I18N.lang, window.CLOCK, today(), Math.floor(Date.now() / 6e5), SET.gapDays, SET.oldDays, myStore()].join(); if (QC.k !== k) QC = { k }; return QC[i] || (QC[i] = issues0(i)); }
  function issues0(i) {
    const R = [], td = today(), us = usesSent(i), day = 864e5;
    const add = (c, id, sig, o) => { const x = GAPS[id] || null, fine = !!(x && x.ok && (c === 'gap' || x.sig === sig)); R.push(Object.assign({ c, id, sig, s: i, x, st: fine ? 'ok' : !x || x.ok || !x.reason ? (x && x.rej && !x.ok ? 'rejected' : 'open') : x.rej && x.rej.t > x.t ? 'rejected' : 'waiting' }, o)); };
    allGaps().forEach(g => { if (g.store === i) add('gap', g.id, '', { no: g.no, jump: g.jump, sub: tr(g.jump ? 'A big jump in the numbers' : 'Skipped') + ' · ' + tr('next number used') + ' ' + D8.etText(ymdOf(g.since)), at: g.since }); });
    T.forEach(t => {
      if (t.s !== i || t.vd) return; const k = stt(t), due = dueOf(t), on = (c, sig, sub, at) => add(c, 'q-' + c + '-' + t.id, String(sig), { t, no: t.no, sub, at });
      const dd = v => tr('due') + ' ' + D8.etText(v) + ' · ' + relDay(v);
      if (!t.tout) {
        if (k === 'part') { on('part', t.part.due, t.part.back + '/' + t.part.of + ' ' + tr('back') + ' · ' + dd(t.part.due), Date.parse(t.part.due)); }
        else if (k !== 'ready' && due && due < td) on('late', due, dd(due), Date.parse(due));
        else if (k === 'wash' && us && !t.tsent && Date.now() - t.tin > day) on('sent', 1, tr('in') + ' ' + D8.etText(ymdOf(t.tin)), t.tin);
        if (k === 'ready') { if (isOld(t)) { if (!t.pen) on('old', 1, Math.floor((Date.now() - readyAt(t)) / day) + ' ' + tr('days in the shop'), readyAt(t)); } else if (daysIn(t) >= 7) on('unc', t.twash || 1, daysIn(t) + ' ' + tr('days in the shop'), readyAt(t)); }
        if (!(tot(t) > 0)) on('price', 1, pcs(t) + ' ' + tr('pcs'), t.tin);
      } else if (bal(t) > 0.005) on('owed', r2(bal(t)), tr('out') + ' ' + D8.etText(ymdOf(t.tout)), t.tout);
    });
    const lc = lastCheck(i); if (lc) { const m = (lc.items || []).filter(x => x.got != null && x.got < x.exp), W = n => T.find(t => t.s === i && !t.vd && !t.tout && nv(t.no) === nv(n));
      m.forEach((x, n) => { const t = W(x.no); if (!t) return; add('cnt', 'q-cnt-' + lc.id + '-' + n, lc.id, { t, no: x.no, sub: tr('found') + ' ' + x.got + ' / ' + x.exp + ' ' + tr('pcs') + (x.note ? ' · ' + x.note : ''), at: lc.end }); });
      (lc.extra || []).forEach((x, n) => add('cnt', 'q-cnt-' + lc.id + '-x' + n, lc.id, { no: x.no, sub: tr('In the shop but not on the list') + ' · ' + x.q + ' ' + tr('pcs') + (x.note ? ' · ' + x.note : ''), at: lc.end })); }
    return R;
  }
  const qRow = (x, o) => ['gap', x.id, Object.assign({}, x.x || {}, { store: x.s, q: x.c, sig: x.sig, no: x.no }, o), x.s];
  const qOk = L0 => putMany(L0.map(x => qRow(x, { ok: { by: AUTH.name, t: Date.now() } })));
  const qFind = (id, s) => issues(+s).find(x => x.id === id);
  function qLine(x) {
    const adm = isAdmin(), r = x.x || {}, t = x.t, ds = ' data-id="' + esc(x.id) + '" data-s="' + x.s + '"';
    return '<div class="qi">' + (adm ? '<button type="button" class="qt" data-a="qok"' + ds + ' aria-label="' + esc(tr('This is okay')) + ' #' + esc(x.no) + '">✓</button>' : '') +
      '<button type="button" ' + (t ? 'data-a="qopen" data-nav="t:' + esc(t.id) + '"' : x.c === 'gap' ? 'data-a="qopen" data-nav="g:' + x.s + ':' + esc(x.id) + '"' : 'disabled') + ' class="qb"><span><b>' + (x.jump ? '' : '#') + esc(x.no) + '</b>' + (t ? ' · ' + (t.c ? U(t.c) : esc(tr('No name'))) : '') + (t || x.c === 'gap' ? ' <i class="go" aria-hidden="true">›</i>' : '') + '</span><small>' + esc(x.sub) + (t && bal(t) > 0.005 ? ' · <b class="down">' + esc(tr('owes')) + ' ' + esc(money(bal(t))) + '</b>' : '') + '</small>' +
      (r.rej && !r.ok && x.st === 'rejected' ? '<small class="ask">❓ ' + esc(tr('Admin')) + ': ' + U(r.rej.why || tr('Please explain')) + '</small>' : '') + (r.reason && !r.ok ? '<small class="ans">💬 ' + U(r.reason) + (r.by ? ' (' + esc(r.by) + ')' : '') + '</small>' : '') + '</button>' +
      (adm ? '<button type="button" class="qa" data-a="qask"' + ds + ' aria-label="' + esc(tr('Ask the shop')) + ' #' + esc(x.no) + '">❓</button>' : '<button type="button" class="btn ghost sm" data-a="qsay"' + ds + '>' + esc(tr(r.reason && x.st === 'waiting' ? 'Change' : 'Reply')) + '</button>') + '</div>';
  }
  function vIssues(shops, one, Q) {
    const adm = isAdmin(), A = shops.flatMap(i => Q[i]), cn = k => A.filter(x => x.c === k).length; let h = '', c = STK.kind;
    if (c !== 'all' && !cn(c) && ['late', 'part', 'gap'].indexOf(c) < 0) c = 'all';
    const done = shops.flatMap(i => issues(i).filter(x => x.st === 'ok')).sort((a, b) => b.x.ok.t - a.x.ok.t);
    // one button for each kind; the three that matter most are always there, so "0" can be seen too
    h += '<div class="' + (c === 'all' ? 'qk' : 'qk strip') + '" role="tablist" aria-label="' + esc(tr('Kind of problem')) + '">' + [['all', '⚠', '', '', 'all']].concat(QK).filter(k => k[0] === 'all' || ['late', 'part', 'gap'].indexOf(k[0]) >= 0 || cn(k[0])).map(k => { const n = k[0] === 'all' ? A.length : cn(k[0]); return '<button type="button" role="tab" data-a="qkind" data-v="' + k[0] + '" aria-selected="' + (c === k[0]) + '" class="' + (n ? '' : 'z') + '"><b>' + (n || '✓') + '</b><span>' + k[1] + ' ' + esc(tr(k[4])) + '</span></button>'; }).join('') + '</div>';
    h += '<p class="sub">' + esc(tr('Tap a ticket to open it and solve it.')) + ' ' + esc(tr(adm ? 'Tap ✓ when something is okay and it leaves the list. Tap ❓ only if you want the shop to explain.' : 'Tap Reply to tell the admin what happened. The admin ticks it when it is okay.')) + '</p>';
    if (adm && one) h += '<button type="button" class="btn ghost wide" style="margin:4px 0 10px" data-a="chkstart" data-v="' + shops[0] + '">📋 ' + esc(tr('Count the clothes in this shop')) + '</button>';
    if (!(c === 'all' ? A.length : cn(c))) h += '<div class="note ok">✓ ' + esc(tr('Nothing to check.')) + '</div>';
    const few = (c === 'all' ? A.length : cn(c)) <= 40;
    QK.filter(k => c === 'all' || k[0] === c).forEach(k => {
      const by = shops.map(i => [i, Q[i].filter(x => x.c === k[0]).sort((a, b) => (b.st === 'waiting') - (a.st === 'waiting') || a.at - b.at)]).filter(x => x[1].length), n = sum(by, x => x[1].length); if (!n) return;
      const box = (key, title, L0, inner, op0) => { const op = STK.q[key] == null ? op0 : STK.q[key]; return '<details class="shopbox" data-box="q" data-c="' + key + '"' + (op ? ' open' : '') + '><summary><span class="grow"><b>' + title + '</b></span><span class="pillb s-late">' + L0 + '</span></summary>' + inner + '</details>'; };
      const list = (i, L0) => { const key = k[0] + i, cap = STK.more['q' + key] ? 2000 : 30; return (adm && L0.length > 1 ? '<div class="row" style="justify-content:flex-end;margin:0 0 4px"><button type="button" class="btn ghost sm" data-a="qall" data-c="' + k[0] + '" data-s="' + i + '">✓ ' + esc(tr('All okay')) + '</button></div>' : '') + L0.slice(0, cap).map(qLine).join('') + (L0.length > cap ? '<button type="button" class="btn ghost wide" data-a="stkmore" data-v="q' + key + '">' + esc(tr('Show all')) + ' (' + L0.length + ')</button>' : ''); };
      const head = k[1] + ' ' + esc(tr(k[2])), sub = '<p class="sub" style="margin:0 0 4px">' + esc(tr(k[3])) + '</p>', ask = by.some(x => x[1].some(y => y.st === (adm ? 'waiting' : 'rejected')));
      if (one) h += box(k[0], head, n, sub + list(by[0][0], by[0][1]), c !== 'all' || few || ask);
      else if (c === 'all') h += '<button type="button" class="card qshop" data-a="qkind" data-v="' + k[0] + '"><span class="row"><b class="grow">' + head + '</b><span class="pillb s-late">' + n + '</span></span><span class="qsum">' + by.map(x => '<span>' + esc(shopName(x[0])) + ' <b>' + x[1].length + '</b></span>').join('') + '</span></button>';
      else h += '<h3 style="margin:10px 0 2px">' + head + '</h3>' + sub + by.map(x => box(k[0] + x[0], esc(shopName(x[0])), x[1].length, list(x[0], x[1]), few || by.length === 1)).join('');
    });
    if (done.length) h += '<details class="shopbox" data-box="q" data-c="done"' + (STK.q.done ? ' open' : '') + '><summary><span class="grow"><b>✓ ' + esc(tr('Marked as okay')) + '</b></span><span class="pillb s-ready">' + done.length + '</span></summary>' + done.slice(0, 40).map(x => '<div class="qi"><div class="qb"><span><b>' + (x.jump ? '' : '#') + esc(x.no) + '</b> · ' + esc(tr((QK.find(k => k[0] === x.c) || [])[2])) + (one ? '' : ' · ' + esc(shopName(x.s))) + '</span><small>' + esc(x.x.ok.by || '') + ' · ' + esc(D8.etText(ymdOf(x.x.ok.t))) + '</small></div>' + (adm ? '<button type="button" class="btn ghost sm" data-a="qundo" data-id="' + esc(x.id) + '" data-s="' + x.s + '">' + esc(tr('Put back')) + '</button>' : '') + '</div>').join('') + '</details>';
    return h;
  }

  /* What is wrong with an open ticket and what to do about it, above the ticket itself */
  function probBox(t) {
    const P = issues(t.s).filter(x => x.t && x.t.id === t.id && x.st !== 'ok'); if (!P.length) return '';
    return '<div class="prob">' + P.map(x => { const k = QK.find(y => y[0] === x.c), r = x.x || {}, ds = ' data-id="' + esc(x.id) + '" data-s="' + x.s + '"';
      return '<div><b>' + k[1] + ' ' + esc(tr(k[2])) + '</b><span>' + esc(x.sub) + '</span><small>👉 ' + esc(tr(k[5])) + '</small>' + (r.reason && !r.ok ? '<small>💬 ' + U(r.reason) + '</small>' : '') +
        '<span class="row" style="gap:6px;margin-top:6px">' + (isAdmin() ? '<button type="button" class="btn ghost sm" data-a="qok"' + ds + '>✓ ' + esc(tr('This is okay')) + '</button><button type="button" class="btn ghost sm" data-a="qask"' + ds + '>❓ ' + esc(tr('Ask the shop')) + '</button>' : '<button type="button" class="btn ghost sm" data-a="qsay"' + ds + '>💬 ' + esc(tr('Reply')) + '</button>') + '</span></div>'; }).join('') + '</div>';
  }
  /* Going through a list one by one: ‹ 3 / 11 › */
  function navHtml() {
    const N = sheet.nav || [], i = sheet.at; if (N.length < 2) return '';
    return '<div class="qnav"><button type="button" class="btn ghost sm" data-a="qnav" data-v="-1"' + (i > 0 ? '' : ' disabled') + '>‹ ' + esc(tr('Previous')) + '</button><b>' + (i + 1) + ' / ' + N.length + '</b><button type="button" class="btn ghost sm" data-a="qnav" data-v="1"' + (i < N.length - 1 ? '' : ' disabled') + '>' + esc(tr('Next')) + ' ›</button></div>';
  }
  function openNav(N, i) {
    const p = N[i].split(':'); L.open = null; L.panel = '';
    sheet = p[0] === 't' ? { k: 'tk', id: p.slice(1).join(':'), nav: N, at: i } : { k: 'gap', s: +p[1], id: p.slice(2).join(':'), nav: N, at: i }; renderSheet();
  }
  /* A skipped number: what was written before and after it, whether another shop has it, and what can be done */
  function vGap(x) {
    const A = T.filter(t => t.s === x.s && Number.isFinite(nv(t.no))), lo = nv(String(x.no).split('–')[0]), hi = nv(String(x.no).split('–').pop()), r = x.x || {}, ds = ' data-id="' + esc(x.id) + '" data-s="' + x.s + '"';
    const before = A.filter(t => nv(t.no) < lo).sort((a, b) => nv(b.no) - nv(a.no) || b.tin - a.tin)[0], after = A.filter(t => nv(t.no) > hi).sort((a, b) => nv(a.no) - nv(b.no) || b.tin - a.tin)[0];
    const other = x.jump || myStore() != null ? [] : T.filter(t => t.s !== x.s && !t.vd && nv(t.no) === lo && Math.abs(t.tin - x.at) < 15 * 864e5).slice(0, 5);
    const row = (l, t, sh) => t ? '<button type="button" class="qb gp" data-a="ctk" data-id="' + esc(t.id) + '"><small>' + esc(tr(l)) + '</small><span><b>#' + esc(t.no) + '</b> · ' + (t.c ? U(t.c) : esc(tr('No name'))) + (sh ? ' · ' + esc(shopName(t.s)) : '') + ' <i class="go">›</i></span><small>' + esc(D8.etText(ymdOf(t.tin))) + ', ' + hhmm(t.tin) + (t.by ? ' · ' + U(t.by) : '') + '</small></button>' : '';
    return '<div class="prob"><div><b>🔢 ' + esc(tr(x.jump ? 'These numbers were never written' : 'This number was never written')) + '</b><small>👉 ' + esc(tr('Look for the paper ticket. If a customer has it, write it now. If the paper was spoiled or never used, it is okay.')) + '</small>' + (r.reason && !r.ok ? '<small>💬 ' + U(r.reason) + (r.by ? ' (' + esc(r.by) + ')' : '') + '</small>' : '') + '</div></div>' +
      '<div class="card">' + row('Written before it', before) + row('Written after it', after) + '</div>' +
      (other.length ? '<h3>' + esc(tr('The same number in another shop')) + '</h3><p class="sub">' + esc(tr('It may have been saved under the wrong shop.')) + '</p><div class="card">' + other.map(t => row('In', t, 1)).join('') + '</div>' : '') +
      (x.jump ? '' : '<button type="button" class="btn wide" style="margin-top:10px" data-a="gapwrite" data-v="' + esc(x.no) + '" data-s="' + x.s + '">✏️ ' + esc(tr('Write this ticket now')) + '</button>') +
      (isAdmin() ? '<button type="button" class="btn ok wide" style="margin-top:8px" data-a="qok"' + ds + '>✓ ' + esc(tr('Spoiled or not used: okay')) + '</button><button type="button" class="btn ghost wide" style="margin-top:8px" data-a="qask"' + ds + '>❓ ' + esc(tr('Ask the shop')) + '</button>' : '<button type="button" class="btn ghost wide" style="margin-top:8px" data-a="qsay"' + ds + '>💬 ' + esc(tr('Tell the admin what happened')) + '</button>');
  }

  /* ---------- Wash ----------
     An optional tab, switched on in settings. The driver ticks what is picked up and what is brought back; the wash ticks what
     it received, washed and loaded, reports problems with photos, and tells the admin what is running low.
     The steps at the wash are kept in their own rows ("wash"), so the wash never changes a ticket and never sees money. */
  const isWash = () => !!AUTH && AUTH.role === 'wash';
  const washOn = () => !!AUTH && (isWash() || (!!SET.wash && (isAdmin() || !!SET.washShop)));
  const canTick = () => isWash() || isAdmin();
  const WZ = { sec: 'pick', st: 'sent', s: 'all', off: {}, on: {}, more: {}, q: '', ms: 'open', day: null };
  const meName = () => AUTH.name + (isWash() && PREF.wname ? ' · ' + PREF.wname : '');
  const sentAt = t => t.rw ? t.rw.sent : t.tsent;
  const wid = t => t.id + '.' + (t.rwn || 0);
  const wq = t => t.rw ? (num(t.rw.q) || pcs(t)) : t.part && !t.twash ? Math.max(0, t.part.of - t.part.back) : pcs(t); // pieces that are (or go) at the wash
  const WL = { shop: 'still in the shop', sent: 'picked up', got: 'received at the wash', washed: 'washed', load: 'loaded for delivery' };
  const wAfter = (t, x) => x && (stt(t) !== 'part' || x[0] > (t.part.t || 0)) ? x : null; // when the rest is still there, only what happened since counts
  function wst(t) {
    const s = stt(t); if (['wash', 'part', 'rewash'].indexOf(s) < 0) return null; const w = WSH[wid(t)] || {};
    return wAfter(t, w.l) ? 'load' : wAfter(t, w.w) ? 'washed' : w.g || s === 'part' || t.s === HUB ? 'got' : sentAt(t) ? 'sent' : 'shop';
  }
  const wLate = t => { const d = stt(t) === 'part' ? t.part.due : dueOf(t); return d && d <= today(); };
  const wSort = (a, b) => { const d = t => (stt(t) === 'part' ? t.part.due : dueOf(t)) || '9'; return d(a) < d(b) ? -1 : d(a) > d(b) ? 1 : priOf(b) - priOf(a) || nv(a.no) - nv(b.no); };
  const wItems = t => t.bulk || !(t.it || []).length ? wq(t) + ' ' + tr('clothes') : (t.it || []).map(i => i.q + '× ' + i.d + (i.k && i.k !== 'w' ? ' (' + svcName(i.k) + ')' : '')).join(', ');
  /* one step at the wash: g received, w washed, l loaded, u undo the last step */
  function wStep(t, k, q) {
    const id = wid(t), o = JSON.parse(JSON.stringify(WSH[id] || {})), now = Date.now(), by = meName(), n = q == null ? wq(t) : q; o.tid = t.id; o.no = t.no;
    if (k === 'u') { const x = wAfter(t, o.l) ? 'l' : wAfter(t, o.w) ? 'w' : 'g'; delete o[x]; }
    else { if (!o.g || k === 'g') o.g = [now, by, n]; if (k === 'w' || (k === 'l' && !wAfter(t, o.w))) o.w = [now, by, n]; if (k === 'l') o.l = [now, by, n]; }
    o.lg = (o.lg || []).concat([[now, by, k, n]]).slice(-24); return ['wash', id, o, t.s];
  }
  /* a step on a ticket; a walk-in ticket of the wash itself is ready for the customer as soon as it is washed */
  function wSteps(t, k, q) { const R = [wStep(t, k, q)]; if (t.s === HUB && (k === 'w' || k === 'l')) { const c = moveTicket('back', t, { t: Date.now() }); if (typeof c !== 'string') R.push(['ticket', c.id, c, c.s]); } return R; }
  const wLive = () => live().filter(t => wst(t));
  const wShops = (cnt, any, noHub) => myStore() != null ? '' : '<div class="shtabs" role="tablist" aria-label="' + esc(tr('Shop')) + '">' + (any ? [['all', tr('All shops')]] : []).concat(shopIdx().filter(i => !noHub || i !== HUB).map(i => [String(i), shopName(i)])).map(x => { const n = x[0] === 'all' ? 0 : cnt[x[0]] || 0; return '<button type="button" role="tab" data-a="wshop" data-v="' + x[0] + '" aria-selected="' + (WZ.s === x[0]) + '">' + esc(x[1]) + (n ? '<i class="cn">' + n + '</i>' : '') + '</button>'; }).join('') + '</div>';
  const wCount = f => { const c = {}; wLive().forEach(t => { if (f(wst(t))) c[t.s] = (c[t.s] || 0) + 1; }); return c; };
  function vWash() {
    if (!washOn()) return '<h1>' + esc(tr('Wash')) + '</h1><p class="sub">' + esc(tr('This tab is off. The admin can switch it on in More.')) + '</p>';
    const S = isWash() ? [['at', 'Clothes'], ['log', 'Day log']] : [['pick', 'Pick up'], ['at', 'At the wash'], ['back', 'Bring back'], ['msg', 'Messages']].concat(isAdmin() ? [['need', 'Stock and requests']] : [], SET.washNew || HUBT ? [['walk', 'Walk-ins']] : [], [['log', 'Day log']]);
    if (!S.some(x => x[0] === WZ.sec)) WZ.sec = S[0][0];
    const B = { msg: wUnread(), need: wNeedN() };
    let h = '<h1>🫧 ' + esc(isWash() ? SET.hub : tr('Wash')) + '</h1><div class="chips" role="group" aria-label="' + esc(tr('Wash')) + '">' + S.map(x => '<button type="button" data-a="wsec" data-v="' + x[0] + '" aria-pressed="' + (WZ.sec === x[0]) + '">' + esc(tr(x[1])) + (B[x[0]] ? ' · ' + B[x[0]] : '') + '</button>').join('') + '</div>';
    return h + ({ pick: vPick, at: vAt, back: vBack, msg: vMsgs, need: vNeeds, walk: vWalk, log: vLog }[WZ.sec])();
  }
  const wBadges = t => { const m = threads().filter(x => x.root.tid === t.id && !x.done).length, d = stt(t) === 'part' ? t.part.due : dueOf(t); return (d ? '<span class="' + (wLate(t) ? 'down' : '') + '">📅 ' + esc(D8.etText(d)) + ' · ' + esc(relDay(d)) + '</span>' : '') + (t.sv ? ' · <b>' + (t.sv === 'same' ? '⚡ ' + esc(tr('Same day')) : '🌅 ' + esc(tr('Next morning'))) + '</b>' : '') + (t.star ? ' · ⭐ <b>' + esc(tr('Special attention')) + '</b>' : '') + (m ? ' · 💬 ' + m : '') + (canTick() && priceChk(t).low ? ' · <b class="down">💰 ' + esc(tr('low price')) + '</b>' : ''); };
  const wBody = (t, x) => '<button type="button" class="qb" data-a="wopen" data-id="' + esc(t.id) + '"><span><b>#' + esc(t.no) + '</b> · ' + (t.c ? U(t.c) : esc(tr('No name'))) + ' · <b>' + wq(t) + ' ' + esc(tr('pcs')) + '</b></span><small>' + wBadges(t) + '</small>' + (t.bulk ? '' : '<small>' + U(wItems(t)) + '</small>') + (t.rw ? '<small class="ask">🔁 ' + esc(tr('Wash again')) + (t.rw.note ? ': ' + U(t.rw.note) : '') + '</small>' : '') + (t.nt ? '<small class="ask">📝 ' + U(t.nt) + '</small>' : '') + (x || '') + '</button>';
  const wPcs = L0 => L0.length + ' ' + tr(L0.length === 1 ? 'ticket' : 'tickets') + ' · ' + sum(L0, wq) + ' ' + tr('pcs');
  const tick = (on, id, a) => '<button type="button" class="qt' + (on ? ' on' : '') + '" data-a="' + a + '" data-id="' + esc(id) + '" aria-pressed="' + on + '" aria-label="#' + esc((T.find(t => t.id === id) || {}).no || '') + '">' + (on ? '✓' : '') + '</button>';
  /* shops to choose from, with what waits in each */
  const wPickShop = (f, none) => { const c = {}; wLive().forEach(t => { if (f(wst(t))) (c[t.s] = c[t.s] || []).push(t); }); return shopIdx().filter(i => i !== HUB).map(i => '<button type="button" class="card qshop" data-a="wshop" data-v="' + i + '"><span class="row"><b class="grow">' + esc(shopName(i)) + '</b><span class="' + (c[i] ? '' : 'sub') + '">' + esc(c[i] ? wPcs(c[i]) : tr(none)) + '</span></span></button>').join(''); };
  const tripList = (d, i) => { const L0 = TRIP.filter(x => x.d === d && x.s === i).sort((a, b) => b.t - a.t).slice(0, 20); return L0.length ? '<details class="shopbox"><summary><span class="grow"><b>🚐 ' + esc(tr(d === 'out' ? 'Earlier pickups' : 'Earlier deliveries')) + '</b></span><span class="sub">' + L0.length + '</span></summary>' + L0.map(x => '<div class="list-item"><div class="grow"><b>' + esc(D8.etText(ymdOf(x.t))) + ', ' + hhmm(x.t) + '</b> · ' + x.tk.length + ' ' + esc(tr(x.tk.length === 1 ? 'ticket' : 'tickets')) + ' · ' + x.q + ' ' + esc(tr('pcs')) + '<div class="sub">' + x.tk.slice(0, 60).map(k => '#' + esc(k[1])).join(' ') + (x.left && x.left.length ? '<br>' + esc(tr('Left behind')) + ': ' + x.left.map(k => '#' + esc(k[1])).join(' ') : '') + '<br>' + esc(x.by) + '</div></div></div>').join('') + '</details>' : ''; };
  const wOne = () => myStore() != null ? myStore() : WZ.s === 'all' || +WZ.s === HUB ? null : +WZ.s;
  function vPick() {
    const i = wOne(), f = s => s === 'shop'; let h = wShops(wCount(f), true, true);
    if (i == null) return h + '<p class="sub">' + esc(tr('Tap the shop you are at.')) + '</p>' + wPickShop(f, 'nothing to pick up');
    const L0 = wLive().filter(t => t.s === i && f(wst(t))).sort(wSort), on = L0.filter(t => !WZ.off[t.id]), lf = {}; TRIP.forEach(x => { if (x.s === i && x.d === 'out') (x.left || []).forEach(k => { lf[k[0]] = (lf[k[0]] || 0) + 1; }); });
    if (!L0.length) return h + '<div class="note ok" style="margin-top:10px">✓ ' + esc(tr('Nothing is waiting to be picked up here.')) + '</div>' + tripList('out', i);
    h += '<p class="sub">' + esc(tr('All are ticked. Remove the tick from what stays behind, then tap Picked up.')) + '</p><div class="card">' + L0.map(t => '<div class="qi' + (WZ.off[t.id] ? ' off' : '') + '">' + tick(!WZ.off[t.id], t.id, 'wpk') + wBody(t, lf[t.id] ? '<small class="down">' + esc(tr('Left behind before')) + ' ×' + lf[t.id] + '</small>' : '') + '</div>').join('') + '</div>' +
      '<div class="batch"><div class="row"><b class="grow">' + esc(wPcs(on)) + '</b>' + (L0.length > on.length ? '<span class="sub">' + (L0.length - on.length) + ' ' + esc(tr('stay')) + '</span>' : '') + '<button type="button" class="btn ghost sm" data-a="wpall" data-v="' + (on.length ? '0' : '1') + '">' + esc(tr(on.length ? 'Untick all' : 'Tick all')) + '</button></div>' + whenHtml('wpick') + '<button type="button" class="btn wide" style="margin-top:8px" data-a="wpickgo"' + (on.length ? '' : ' disabled') + '>🚐 ' + esc(tr('Picked up')) + ' · ' + esc(wPcs(on)) + '</button></div>';
    return h + tripList('out', i);
  }
  const wBackOn = t => WZ.on[t.id] == null ? wst(t) === 'load' : WZ.on[t.id];
  const wBackQ = t => { const w = WSH[wid(t)] || {}, l = wAfter(t, w.l); return l && l[2] < wq(t) ? l[2] : wq(t); };
  function vBack() {
    const i = wOne(), f = s => s && s !== 'shop'; let h = wShops(wCount(f), true, true);
    if (i == null) return h + '<p class="sub">' + esc(tr('Tap the shop you are bringing clothes to.')) + '</p>' + wPickShop(f, 'nothing at the wash');
    const R = { load: 0, washed: 1, got: 2, sent: 3 }, L0 = wLive().filter(t => t.s === i && f(wst(t))).sort((a, b) => R[wst(a)] - R[wst(b)] || wSort(a, b)), on = L0.filter(wBackOn);
    if (!L0.length) return h + '<div class="note ok" style="margin-top:10px">✓ ' + esc(tr('Nothing of this shop is at the wash.')) + '</div>' + tripList('back', i);
    h += '<p class="sub">' + esc(tr('What the wash has loaded is ticked. Tick what you hand to the shop; it becomes ready for the customer.')) + '</p><div class="card">' + L0.map(t => '<div class="qi">' + tick(wBackOn(t), t.id, 'wbk') + wBody(t, '<small class="' + (wst(t) === 'load' ? 'up' : '') + '">' + esc(tr(WL[wst(t)])) + (wBackQ(t) < wq(t) ? ' · <b class="down">' + wBackQ(t) + '/' + wq(t) + ' ' + esc(tr('pcs')) + '</b>' : '') + '</small>') + '</div>').join('') + '</div>' +
      '<div class="batch"><div class="row"><b class="grow">' + on.length + ' ' + esc(tr(on.length === 1 ? 'ticket' : 'tickets')) + ' · ' + sum(on, wBackQ) + ' ' + esc(tr('pcs')) + '</b><button type="button" class="btn ghost sm" data-a="wball" data-v="' + (on.length === L0.length ? '0' : '1') + '">' + esc(tr(on.length === L0.length ? 'Untick all' : 'Tick all')) + '</button></div>' + whenHtml('wback') + '<button type="button" class="btn ok wide" style="margin-top:8px" data-a="wbackgo"' + (on.length ? '' : ' disabled') + '>🏪 ' + esc(tr('Brought back to the shop')) + '</button></div>';
    return h + tripList('back', i);
  }
  const WSTG = [['sent', 'To receive', 'g', 'Received'], ['got', 'To wash', 'w', 'Washed'], ['washed', 'To load', 'l', 'Loaded'], ['load', 'Loaded', '', '']];
  function vAt() {
    const inS = t => WZ.s === 'all' || myStore() != null || t.s === +WZ.s, A = wLive().filter(t => wst(t) !== 'shop' && inS(t)); if (!WSTG.some(x => x[0] === WZ.st)) WZ.st = 'sent';
    return wShops(wCount(s => s === WZ.st), true) + '<div class="sect" role="group" aria-label="' + esc(tr('Step')) + '">' + WSTG.map((x, n) => { const L0 = A.filter(t => wst(t) === x[0]); return '<button type="button" class="s-' + ['late', 'wash', 'rewash', 'ready'][n] + '" data-a="wstg" data-v="' + x[0] + '" aria-pressed="' + (WZ.st === x[0]) + '"><b>' + L0.length + '</b><span>' + esc(tr(x[1])) + '</span><small>' + sum(L0, wq) + ' ' + esc(tr('pcs')) + '</small></button>'; }).join('') + '</div>' +
      '<input id="wsq" type="search" autocomplete="off"' + fBox('wsq') + ' value="' + esc(WZ.q) + '">' + fTabs('wsq') + '<div id="wlist">' + wAtRows() + '</div>' + (canTick() ? '<button type="button" class="btn ghost wide" style="margin-top:12px" data-a="wnew" data-v="">💬 ' + esc(tr('Report something without a ticket')) + '</button>' : '');
  }
  function wAtRows() {
    const q = nmNorm(WZ.q), all = wLive().filter(t => WZ.s === 'all' || myStore() != null || t.s === +WZ.s), x = WSTG.find(y => y[0] === WZ.st);
    if (!q) { const L1 = all.filter(t => wst(t) === WZ.st).sort(wSort); return L1.length ? wAtGroup(L1, q, x) : '<div class="empty">' + esc(tr('Nothing here now.')) + '</div>'; }
    const o = find3(WZ.q, all.sort(wSort), t => String(t.no).indexOf(q) === 0 || nmNorm(t.c).indexOf(q) >= 0 || (q.replace(/\D/g, '').length >= 4 && phNorm(t.ph).indexOf(phNorm(q)) >= 0), tkPrices, t => t.c);
    return ['hit', 'near'].map(k => o[k].length ? (k === 'hit' ? '' : secHead(o[k].length)) + wAtGroup(o[k], q, x) : '').join('') || '<div class="empty">' + esc(tr('No ticket matches this search.')) + '</div>';
  }
  function wAtGroup(L0, q, x) {
    const g = {}; L0.forEach(t => { (g[t.s] = g[t.s] || []).push(t); });
    return Object.keys(g).map(s0 => { const G = g[s0], cap = WZ.more[s0] ? 2000 : 40;
      return '<div class="shopbox one"><div class="row"><b class="grow">' + esc(shopName(+s0)) + ' <span class="sub">· ' + esc(wPcs(G)) + '</span></b>' + (!q && canTick() && x[2] && G.length > 1 ? '<button type="button" class="btn ghost sm" data-a="wallgo" data-s="' + s0 + '">✓ ' + esc(tr('All')) + '</button>' : '') + '</div>' +
        G.slice(0, cap).map(t => { const y = WSTG.find(z => z[0] === wst(t)) || ['shop', '', 'g', 'Received']; return '<div class="qi">' + (canTick() && y[2] ? '<button type="button" class="qt" data-a="wgo" data-k="' + y[2] + '" data-id="' + esc(t.id) + '" aria-label="' + esc(tr(y[3])) + ' #' + esc(t.no) + '">✓</button>' : '') + wBody(t, q ? '<small>' + esc(tr(WL[wst(t)])) + '</small>' : '') + '</div>'; }).join('') +
        (G.length > cap ? '<button type="button" class="btn ghost wide" data-a="wmore" data-v="' + s0 + '">' + esc(tr('Show all')) + ' (' + G.length + ')</button>' : '') + '</div>'; }).join('');
  }
  /* ---------- Is a price fair? Compared with the price list, or with what is usually charged when the list has nothing ---------- */
  const med = A => { const B = A.slice().sort((x, y) => x - y), n = B.length; return n ? (n % 2 ? B[(n - 1) / 2] : (B[n / 2 - 1] + B[n / 2]) / 2) : 0; };
  function usual(d, k) {
    if (!USU) { USU = { i: {}, b: [] }; T.forEach(t => { if (t.vd) return; if (t.bulk) { const q = num(t.bulk.q), a = num(t.bulk.a); if (q > 0 && a > 0) USU.b.push(a / q); } else (t.it || []).forEach(i => { if (num(i.p) > 0) { const n = nmNorm(i.d) + '|' + (i.k || 'w'); (USU.i[n] = USU.i[n] || []).push(num(i.p)); } }); }); USU.m = {}; }
    if (d == null) return USU.b.length >= 8 ? { v: r2(USU.bm = USU.bm || med(USU.b)), avg: true } : null;
    const l = priceOf(d, k); if (l != null && num(l) > 0) return { v: num(l), list: true };
    if (nmNorm(d).length < 3) return null; // a letter such as N or O stands for mixed clothes: nothing to compare
    const n = nmNorm(d) + '|' + (k || 'w'), A = USU.i[n]; return A && A.length >= 5 ? { v: r2(USU.m[n] = USU.m[n] || med(A)) } : null;
  }
  const isLow = (p, u) => !!u && (u.list ? p < u.v - 0.5 : p < u.v * (u.avg ? 0.5 : 0.7)); // an average over mixed clothes varies a lot, so only half the usual counts as low
  function priceChk(t) {
    const R = t.bulk ? (num(t.bulk.q) > 0 ? [{ d: tr('each, on average'), q: num(t.bulk.q), p: r2(num(t.bulk.a) / num(t.bulk.q)), u: usual() }] : []) : (t.it || []).map(i => ({ d: i.d, k: i.k, q: num(i.q), p: num(i.p), u: usual(i.d, i.k) }));
    R.forEach(x => { x.low = isLow(x.p, x.u); }); const lost = r2(sum(R, x => x.low ? (x.u.v - x.p) * x.q : 0)); return { R, low: R.some(x => x.low), lost };
  }
  const uTxt = u => (u.list ? tr('price list') : tr('usually about')) + ' ' + money(u.v);
  function priceHtml(t) {
    const C = priceChk(t); return '<h3>' + esc(tr('Prices')) + '</h3><div class="card">' + C.R.map(x => '<div class="list-item"><span class="grow">' + U(x.d) + '<span class="sub" style="display:block">' + (x.u ? esc(uTxt(x.u)) : esc(tr('nothing to compare with yet'))) + '</span></span><span style="text-align:right"><b class="' + (x.low ? 'down' : '') + '">' + esc(money(x.p)) + '</b>' + (x.low ? '<span class="sub down" style="display:block">▼ ' + Math.round((1 - x.p / x.u.v) * 100) + '% ' + esc(tr('lower')) + '</span>' : '') + '</span></div>').join('') +
      '<div class="list-item"><b class="grow">' + esc(tr('Total')) + '</b><b>' + esc(money(tot(t))) + '</b></div></div>' + (C.low ? '<div class="note warn" style="margin-top:8px">💰 ' + esc(tr('This looks too low, by about')) + ' <b>' + esc(money(C.lost)) + '</b></div>' : '');
  }
  /* ---------- Customers who come straight to the wash ---------- */
  function vWalk() {
    const A = T.filter(t => t.s === HUB && !t.vd), O = A.filter(t => !t.tout).sort((a, b) => (stt(a) === 'ready' ? 0 : 1) - (stt(b) === 'ready' ? 0 : 1) || wSort(a, b)), Z = A.filter(t => t.tout).sort((a, b) => b.tout - a.tout);
    return (isWash() ? '<h1>🙋 ' + esc(tr('Walk-ins')) + '</h1>' : '') + '<p class="sub">' + esc(tr('Customers who bring their clothes straight to the wash.')) + '</p>' + (SET.washNew ? '<button type="button" class="btn wide" data-a="wwalk">+ ' + esc(tr('New ticket')) + '</button>' : '') +
      '<div style="margin-top:10px">' + (O.length ? O.slice(0, WZ.more.walk ? 2000 : 30).map(card).join('') : '<div class="empty">' + esc(tr('No tickets here yet.')) + '</div>') + '</div>' + (O.length > 30 && !WZ.more.walk ? '<button type="button" class="btn ghost wide" data-a="wmore" data-v="walk">' + esc(tr('Show all')) + ' (' + O.length + ')</button>' : '') +
      (Z.length ? '<details class="shopbox"><summary><span class="grow"><b>' + esc(tr('Delivered')) + '</b></span><span class="sub">' + Z.length + '</span></summary>' + Z.slice(0, 20).map(card).join('') + '</details>' : '');
  }
  /* one ticket as the wash needs it: what to do, how many, by when, what to watch for, the phone and the prices. Nothing here can be edited. */
  function vWtk(t) {
    const s = wst(t), w = WSH[wid(t)] || {}, y = WSTG.find(z => z[0] === s) || (s === 'shop' ? ['shop', '', 'g', 'Received'] : null), d = stt(t) === 'part' ? t.part.due : dueOf(t), M = threads().filter(x => x.root.tid === t.id);
    const row = (l, x) => x ? '<div class="list-item"><span class="grow">✓ ' + esc(tr(l)) + (x[2] != null ? ' · <b>' + x[2] + ' ' + esc(tr('pcs')) + '</b>' : '') + '</span><span class="sub">' + esc(D8.etText(ymdOf(x[0]))) + ', ' + hhmm(x[0]) + (x[1] ? '<br>' + esc(x[1]) : '') + '</span></div>' : '';
    return '<div class="hd"><h2>' + svIcon(t) + '#' + esc(t.no) + ' · ' + esc(shopName(t.s)) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div>' +
      '<p style="margin:0 0 6px"><b style="font-size:18px">' + (t.c ? U(t.c) : esc(tr('No name'))) + '</b> · <b>' + wq(t) + ' ' + esc(tr('pcs')) + '</b>' + (s ? ' · ' + esc(tr(WL[s])) : '') + '</p>' + (d ? '<div class="duel' + (wLate(t) ? ' late' : '') + '">📅 ' + esc(tr('Needed')) + ' ' + esc(D8.etText(d)) + ' · ' + esc(relDay(d)) + (t.sv ? ' · ' + esc(tr(t.sv === 'same' ? 'Same day' : 'Next morning')) : '') + '</div>' : '') +
      (t.ph ? '<div class="g2" style="margin-top:8px"><a class="btn ghost" href="tel:' + esc(String(t.ph).replace(/[^\d+]/g, '')) + '">📞 ' + esc(t.ph) + '</a><a class="btn ghost" href="sms:' + esc(String(t.ph).replace(/[^\d+]/g, '')) + '">' + IC.msg + esc(tr('Message')) + '</a></div>' : '') +
      (t.star ? '<div class="note warn" style="margin-top:8px">⭐ ' + esc(tr('Special attention')) + '</div>' : '') + (t.rw ? '<div class="note warn" style="margin-top:8px">🔁 ' + esc(tr('Wash again')) + (t.rw.note ? ': ' + U(t.rw.note) : '') + '</div>' : '') + (t.nt ? '<div class="note info" style="margin-top:8px">📝 ' + U(t.nt) + '</div>' : '') +
      '<h3>' + esc(tr('Clothes')) + '</h3><div class="card">' + (t.bulk || !(t.it || []).length ? '<b>' + wq(t) + '</b> ' + esc(tr('clothes (total)')) : t.it.map(i => '<div class="list-item"><b style="min-width:34px">' + esc(i.q) + '×</b><span class="grow">' + U(i.d) + '</span><span class="' + (i.k && i.k !== 'w' ? 'tag xp' : 'sub') + '">' + esc(svcName(i.k)) + '</span></div>').join('')) + '</div>' +
      (canTick() && y && y[2] ? '<div class="card"><label class="f"><span class="l">' + esc(tr('Count')) + ' (' + esc(tr('should be')) + ' ' + wq(t) + ')</span><input id="wcnt" inputmode="numeric" autocomplete="off" value="' + (y[2] === 'g' ? wq(t) : Math.min(wq(t), (w.g || [])[2] == null || stt(t) === 'part' ? wq(t) : w.g[2])) + '"></label><button type="button" class="btn ok wide" data-a="wgo1" data-k="' + y[2] + '" data-id="' + esc(t.id) + '">✓ ' + esc(tr(y[3])) + '</button></div>' : '') +
      priceHtml(t) + (isWash() && s ? '<div class="chips wrap" style="margin-top:8px">' + [['price', '💰', 'Price too low'], ['short', '⏱', 'Too little time'], ['cant', '🚫', 'Cannot be done']].map(x => '<button type="button" data-a="wflag" data-id="' + esc(t.id) + '" data-v="' + x[0] + '">' + x[1] + ' ' + esc(tr(x[2])) + '</button>').join('') + '</div>' : '') +
      (w.g || sentAt(t) ? '<h3>' + esc(tr('Steps')) + '</h3><div class="card">' + (sentAt(t) ? row('Picked up', [sentAt(t), '']) : '') + row('Received', w.g) + row('Washed', w.w) + row('Loaded', w.l) + (canTick() && w.g && s ? '<button type="button" class="btn ghost sm" data-a="wundo" data-id="' + esc(t.id) + '" style="margin-top:8px">↩ ' + esc(tr('Undo the last step')) + '</button>' : '') + (isAdmin() && s === 'sent' ? '<button type="button" class="btn ghost sm" data-a="wunpick" data-id="' + esc(t.id) + '" style="margin-top:8px">↩ ' + esc(tr('It was not picked up')) + '</button>' : '') + '</div>' : '') +
      (M.length ? '<h3>' + esc(tr('Messages')) + '</h3><div class="card">' + M.map(thRow).join('') + '</div>' : '') +
      '<button type="button" class="btn ' + (isWash() ? '' : 'ghost ') + 'wide" style="margin-top:10px" data-a="wnew" data-v="' + esc(t.id) + '">💬 ' + esc(tr(isWash() ? 'Report a problem with this ticket' : 'Write to the wash')) + '</button>' + (isWash() ? '' : '<button type="button" class="btn ghost wide" data-a="ctk" data-id="' + esc(t.id) + '">' + esc(tr('Open the ticket')) + '</button>');
  }
  /* ---------- Messages between the wash, the shops and the admin: written once, never changed, so they are also the log ---------- */
  const WT = [['price', '💰', 'Price too low'], ['short', '⏱', 'Too little time'], ['cant', '🚫', 'Cannot be done'], ['stain', '🟤', 'Stain did not come out'], ['miss', '❗', 'Item missing'], ['count', '🔢', 'Count is different'], ['extra', '➕', 'Extra item, no ticket'], ['torn', '🧵', 'Torn or worn out'], ['color', '🎨', 'Colour changed'], ['button', '🔘', 'Button or zip broken'], ['found', '👛', 'Found in a pocket'], ['care', '⚠️', 'Needs special care'], ['other', '💬', 'Other']];
  const wt = k => WT.find(x => x[0] === k) || WT[WT.length - 1];
  let READ = LS.get('lx_wread', {}), WD = { x: '', im: [], k: 'stain', s: '', tid: '' }; // WD: the message being written
  function threads() {
    if (THC) return THC; const G = {};
    MSG.slice().sort((a, b) => a.t - b.t).forEach(m => { const k = m.th || m.id, g = G[k] = G[k] || { id: k, root: m, L: [], done: false }; g.L.push(m); g.last = m; g.done = m.st === 'done' ? true : false; });
    return THC = Object.values(G).sort((a, b) => b.last.t - a.last.t);
  }
  const isNew = g => g.L.some(m => m.r !== AUTH.role && m.t > (READ[g.id] || Date.now() - 14 * 864e5));
  const wUnread = () => threads().filter(isNew).length;
  const wNeedN = () => isAdmin() ? NEED.filter(n => n.k === 'sup' ? n.st !== 'ok' : n.st === 'new').length : NEED.filter(n => n.k === 'req' && n.at && n.at > (READ.need || 0)).length;
  const readSave = () => { const ids = {}; threads().forEach(g => { ids[g.id] = 1; }); Object.keys(READ).forEach(k => { if (k !== 'need' && !ids[k]) delete READ[k]; }); LS.set('lx_wread', READ); };
  const wTo = s => s === HUB ? tr('Admin') : shopName(s);
  function thRow(g) {
    const m = g.root, l = g.last, im = sum(g.L, x => (x.im || []).length);
    return '<button type="button" class="list-item thr' + (isNew(g) ? ' new' : '') + '" data-a="wth" data-id="' + esc(g.id) + '"><span class="grow"><b>' + wt(m.k)[1] + ' ' + esc(tr(wt(m.k)[2])) + '</b><span class="sub" style="display:block">' + (m.no ? '#' + esc(m.no) + ' · ' : '') + esc(wTo(m.s)) + (im ? ' · 📷 ' + im : '') + (g.L.length > 1 ? ' · 💬 ' + g.L.length : '') + '</span><span style="display:block">' + (l.st === 'done' ? '✓ ' + esc(tr('Settled')) : U(l.x || '')) + '</span></span><span class="sub" style="text-align:right">' + esc(D8.etText(ymdOf(l.t))) + '<br>' + hhmm(l.t) + '</span></button>';
  }
  function vMsgs() {
    const A = threads(), L0 = A.filter(g => WZ.ms === 'all' || (WZ.ms === 'done') === g.done);
    return (isWash() ? '<h1>💬 ' + esc(tr('Messages')) + '</h1>' : '') + '<button type="button" class="btn wide" data-a="wnew" data-v="">+ ' + esc(tr('New message')) + '</button><div class="chips" role="group" aria-label="' + esc(tr('Status')) + '" style="margin-top:10px">' + [['open', 'Open'], ['done', 'Settled'], ['all', 'All']].map(x => '<button type="button" data-a="wms" data-v="' + x[0] + '" aria-pressed="' + (WZ.ms === x[0]) + '">' + esc(tr(x[1])) + ' · ' + (x[0] === 'all' ? A.length : A.filter(g => g.done === (x[0] === 'done')).length) + '</button>').join('') + '</div>' +
      (L0.length ? '<div class="card">' + L0.slice(0, WZ.more.msg ? 2000 : 40).map(thRow).join('') + '</div>' + (L0.length > 40 && !WZ.more.msg ? '<button type="button" class="btn ghost wide" data-a="wmore" data-v="msg">' + esc(tr('Show all')) + ' (' + L0.length + ')</button>' : '') : '<div class="empty">' + esc(tr('No messages here.')) + '</div>');
  }
  const wPhotos = (im, s) => (im || []).length ? '<div class="wphs">' + im.map(id => '<button type="button" class="wph" data-a="wzoom" data-img="' + esc(id) + '" data-s="' + s + '" aria-label="' + esc(tr('Photo')) + '">📷</button>').join('') + '</div>' : '';
  const wDraft = a => '<label class="f"><span class="l">' + esc(tr(a === 'wsend' ? 'What did you see? (optional)' : 'Reply')) + '</span><textarea id="wtx" data-wd="x" rows="3" maxlength="600">' + esc(WD.x) + '</textarea></label>' + (WD.im.length ? '<div class="wphs">' + WD.im.map((p, i) => '<span class="wph on"><img alt="" src="data:image/jpeg;base64,' + p.b64 + '"><button type="button" class="ib" data-a="wphx" data-i="' + i + '" aria-label="' + esc(tr('Remove')) + '">' + IC.x + '</button></span>').join('') + '</div>' : '') +
    '<div class="g2" style="margin-top:8px"><button type="button" class="btn ghost" data-a="wph"' + (WD.im.length >= 4 ? ' disabled' : '') + '>📷 ' + esc(tr('Add a photo')) + '</button><button type="button" class="btn" data-a="' + a + '">' + esc(tr('Send')) + '</button></div>';
  const wHead = (t, x) => '<div class="hd"><h2>' + t + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div>' + (x || '');
  function vWnew() {
    const t = WD.tid && T.find(x => x.id === WD.tid), to = myStore() != null ? '' : t ? '' : '<label class="f"><span class="l">' + esc(tr('To')) + '</span><select data-wd="s"><option value="">' + esc(tr('Choose')) + '…</option>' + shopIdx().filter(i => i !== HUB).map(i => '<option value="' + i + '"' + (WD.s === String(i) ? ' selected' : '') + '>' + esc(shopName(i)) + '</option>').join('') + '<option value="' + HUB + '"' + (WD.s === String(HUB) ? ' selected' : '') + '>' + esc(tr(isWash() ? 'Admin only' : 'The wash only')) + '</option></select></label>';
    return wHead('💬 ' + (t ? '#' + esc(t.no) + ' · ' + esc(shopName(t.s)) : esc(tr('New message')))) + to + '<p class="sub" style="margin:8px 0 6px">' + esc(tr('What is it about?')) + '</p><div class="chips wrap">' + WT.map(x => '<button type="button" data-a="wtype" data-v="' + x[0] + '" aria-pressed="' + (WD.k === x[0]) + '">' + x[1] + ' ' + esc(tr(x[2])) + '</button>').join('') + '</div>' + wDraft('wsend');
  }
  function vWth(g) {
    const m = g.root, t = m.tid && T.find(x => x.id === m.tid);
    return wHead(wt(m.k)[1] + ' ' + esc(tr(wt(m.k)[2])), '<p class="sub" style="margin:0 0 8px">' + (m.no ? '#' + esc(m.no) + ' · ' : '') + esc(wTo(m.s)) + (t && t.c ? ' · ' + U(t.c) : '') + '</p>') + (t ? '<button type="button" class="btn ghost sm" data-a="wopen" data-id="' + esc(t.id) + '">' + esc(tr('Open the ticket')) + '</button>' : '') +
      '<div class="wmsgs">' + g.L.map(x => '<div class="wm' + (x.r === AUTH.role ? ' me' : '') + '"><small>' + esc(x.by || '') + ' · ' + esc(tr(x.r === 'wash' ? 'Wash' : x.r === 'admin' ? 'Admin' : 'Shop')) + ' · ' + esc(D8.etText(ymdOf(x.t))) + ', ' + hhmm(x.t) + '</small>' + (x.st === 'done' ? '<div>✓ ' + esc(tr('Settled')) + '</div>' : '') + (x.x ? '<div>' + U(x.x) + '</div>' : '') + wPhotos(x.im, x.s) + '</div>').join('') + '</div>' + wDraft('wreply') + (g.done ? '' : '<button type="button" class="btn ghost wide" data-a="wdone">✓ ' + esc(tr('Settled, nothing more to do')) + '</button>');
  }
  function wPost(o) {
    const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), im = WD.im.map(p => p.id), d = Object.assign({ id, r: AUTH.role, t: Date.now(), by: meName(), x: WD.x.trim().slice(0, 600) }, im.length ? { im } : {}, o); if (!d.x) delete d.x;
    const P = WD.im.slice(); WD = { x: '', im: [], k: 'stain', s: '', tid: '' }; READ[d.th || id] = d.t; put('wmsg', id, d, d.s); readSave();
    Promise.all(P.map(p => IDB.put({ id: p.id, b64: p.b64, s: d.s, tid: 'msg:' + id, sent: 0 }))).then(() => rcSync()).catch(() => toast(tr('The photo could not be kept on this phone.')));
  }
  /* photo → colour JPEG of at most about 90 KB, long side up to 1100 px */
  async function shrinkPhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('bad image')); i.src = url; });
      for (let max = 1100; max > 380; max = Math.round(max * 0.8)) { const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        for (const q of [0.66, 0.54, 0.42]) { const d = c.toDataURL('image/jpeg', q); if (d.length <= 125000) return d.slice(d.indexOf(',') + 1); } }
      throw new Error('too big');
    } finally { URL.revokeObjectURL(url); }
  }
  const wInput = document.createElement('input'); wInput.type = 'file'; wInput.accept = 'image/*'; wInput.multiple = true; wInput.hidden = true; wInput.id = 'wfile'; document.body.appendChild(wInput);
  wInput.addEventListener('change', async () => {
    const F0 = [...(wInput.files || [])].slice(0, 4 - WD.im.length); wInput.value = '';
    for (const f of F0) { try { const b64 = await shrinkPhoto(f); WD.im.push({ id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), b64 }); } catch (e) { toast(tr('This photo could not be read. Try again.')); } }
    if (sheet && (sheet.k === 'wnew' || sheet.k === 'wth')) renderSheet();
  });
  function wFill() { $$('#sheet .wph[data-img]').forEach(async e => { const b = await rcLoad(e.dataset.img, +e.dataset.s); e.innerHTML = b ? '<img alt="" src="data:image/jpeg;base64,' + b + '">' : '<small>' + esc(tr(navigator.onLine ? 'Photo is on its way' : 'Offline')) + '</small>'; }); }
  /* ---------- Supplies running low, and requests to the admin ---------- */
  const SUPS = ['Detergent', 'Bleach', 'Softener', 'Stain remover', 'Starch', 'Dry-clean liquid', 'Plastic covers', 'Hangers', 'Tags and pins', 'Fuel or gas'];
  const REQ = [['buy', '🛒', 'Something to buy'], ['fix', '🔧', 'Machine problem'], ['ppl', '👥', 'Workers'], ['pay', '💵', 'Money'], ['other', '✋', 'Other']];
  const supId = n => 'sup-' + SUPS.indexOf(n);
  function vNeeds() {
    const H = {}; NEED.forEach(n => { if (n.k === 'sup') H[n.id] = n; }); const L0 = SUPS.map(n => H[supId(n)] || { id: supId(n), k: 'sup', n, st: 'ok' }).concat(Object.values(H).filter(n => !/^sup-\d+$/.test(n.id)));
    const O = { out: 0, low: 1, ok: 2 }; if (isAdmin()) L0.sort((a, b) => O[a.st] - O[b.st]);
    const R = NEED.filter(n => n.k === 'req').sort((a, b) => (a.st === 'new' ? 0 : 1) - (b.st === 'new' ? 0 : 1) || b.t - a.t), bad = L0.filter(n => n.st !== 'ok').length;
    const LS0 = { new: 'Waiting', yes: 'Approved', no: 'Not now', done: 'Done' };
    return (isWash() ? '<h1>📦 ' + esc(tr('Stock and requests')) + '</h1>' : '') + '<h3>' + esc(tr('Supplies at the wash')) + '</h3><p class="sub">' + esc(isAdmin() ? (bad ? bad + ' ' + tr('running low or finished. Tap OK when you have bought it.') : tr('Everything is fine.')) : tr('Tap Low or Finished and the admin sees it.')) + '</p><div class="card">' +
      L0.map(n => '<div class="list-item sup"><span class="grow"><b>' + esc(tr(n.n)) + '</b>' + (n.t ? '<span class="sub" style="display:block">' + esc(D8.etText(ymdOf(n.t))) + ', ' + hhmm(n.t) + ' · ' + esc(n.by || '') + '</span>' : '') + '</span><span class="seg" role="group" aria-label="' + esc(tr(n.n)) + '">' + [['ok', 'OK'], ['low', 'Low'], ['out', 'Finished']].map(x => '<button type="button" class="x-' + x[0] + '" data-a="wsup" data-id="' + esc(n.id) + '" data-n="' + esc(n.n) + '" data-v="' + x[0] + '" aria-pressed="' + (n.st === x[0]) + '">' + esc(tr(x[1])) + '</button>').join('') + '</span></div>').join('') +
      '<div class="row" style="margin-top:10px"><input id="wsupn" maxlength="40" placeholder="' + esc(tr('Another supply')) + '" aria-label="' + esc(tr('Another supply')) + '"><button type="button" class="btn ghost" data-a="wsupadd">' + esc(tr('Add')) + '</button></div></div>' +
      '<h3>' + esc(tr('Requests to the admin')) + '</h3>' + (isWash() ? '<div class="card"><div class="chips wrap">' + REQ.map(x => '<button type="button" data-a="wrt" data-v="' + x[0] + '" aria-pressed="' + ((WZ.rq || 'buy') === x[0]) + '">' + x[1] + ' ' + esc(tr(x[2])) + '</button>').join('') + '</div><label class="f"><span class="l">' + esc(tr('What do you need?')) + '</span><textarea id="wreq" data-wd="rq" rows="2" maxlength="400">' + esc(WD.rq || '') + '</textarea></label><label class="row" style="margin:8px 0;min-height:40px"><input type="checkbox" id="wurg" style="width:22px;height:22px;min-height:0"' + (WD.ug ? ' checked' : '') + '> ' + esc(tr('Urgent')) + '</label><button type="button" class="btn wide" data-a="wreqgo">' + esc(tr('Send to the admin')) + '</button></div>' : '') +
      (R.length ? '<div class="card">' + R.slice(0, WZ.more.req ? 2000 : 30).map(n => { const y = REQ.find(x => x[0] === n.q) || REQ[4]; return '<div class="list-item" style="flex-wrap:wrap"><span class="grow"><b>' + y[1] + ' ' + (n.ug ? '<span class="down">' + esc(tr('Urgent')) + '</span> · ' : '') + U(n.x) + '</b><span class="sub" style="display:block">' + esc(D8.etText(ymdOf(n.t))) + ', ' + hhmm(n.t) + ' · ' + esc(n.by || '') + '</span>' + (n.an ? '<span class="chint" style="display:block">' + U(n.an) + '</span>' : '') + '</span><span class="tag ' + (n.st === 'new' ? 't-wash' : n.st === 'no' ? 't-void' : 't-ready') + '">' + esc(tr(LS0[n.st])) + '</span>' +
        (isAdmin() && n.st !== 'done' ? '<span class="row" style="flex-basis:100%;gap:6px">' + [['yes', 'Approve'], ['no', 'Not now'], ['done', 'Done']].filter(x => x[0] !== n.st).map(x => '<button type="button" class="btn ghost sm" data-a="wans" data-id="' + esc(n.id) + '" data-v="' + x[0] + '">' + esc(tr(x[1])) + '</button>').join('') + '<button type="button" class="btn ghost sm" data-a="wans" data-id="' + esc(n.id) + '" data-v="say">💬 ' + esc(tr('Reply')) + '</button></span>' : '') + '</div>'; }).join('') + '</div>' + (R.length > 30 && !WZ.more.req ? '<button type="button" class="btn ghost wide" data-a="wmore" data-v="req">' + esc(tr('Show all')) + ' (' + R.length + ')</button>' : '') : '<p class="sub">' + esc(tr('No requests yet.')) + '</p>');
  }
  /* ---------- Day log: who did what, and when ---------- */
  function vLog() {
    const d = WZ.day || today(), E = [], ok = s => myStore() != null || WZ.s === 'all' || s === +WZ.s, on = t => ymdOf(t) === d, K = { g: 'Received', w: 'Washed', l: 'Loaded', u: 'Step undone' }, Z = { out: 0, g: 0, w: 0, l: 0, back: 0 };
    Object.keys(DB.rows).forEach(k => { const r = DB.rows[k]; if (r.kind !== 'wash' || r.deleted || !ok(r.store)) return; (r.data.lg || []).forEach(e => { if (on(e[0])) { E.push([e[0], e[1], '#' + r.data.no + ' · ' + tr(K[e[2]]) + ' · ' + e[3] + ' ' + tr('pcs'), r.store]); } }); ['g', 'w', 'l'].forEach(x => { const v = r.data[x]; if (v && on(v[0])) Z[x] += v[2] || 0; }); });
    TRIP.forEach(x => { if (ok(x.s) && on(x.t)) { Z[x.d] += x.q; E.push([x.t, x.by, '🚐 ' + tr(x.d === 'out' ? 'Picked up' : 'Brought back to the shop') + ' · ' + x.tk.length + ' ' + tr(x.tk.length === 1 ? 'ticket' : 'tickets') + ' · ' + x.q + ' ' + tr('pcs') + (x.left && x.left.length ? ' · ' + x.left.length + ' ' + tr('stay') : ''), x.s]); } });
    MSG.forEach(m => { if (on(m.t) && (m.s === HUB || ok(m.s))) E.push([m.t, m.by, '💬 ' + (m.no ? '#' + m.no + ' · ' : '') + (m.st === 'done' ? tr('Settled') : (m.th ? tr('Reply') : tr(wt(m.k)[2])) + (m.x ? ': ' + m.x : '')), m.s]); });
    NEED.forEach(n => (n.lg || []).forEach(e => { if (on(e[0])) E.push([e[0], e[1], '📦 ' + (n.k === 'sup' ? tr(n.n) : n.x) + ' · ' + tr(e[2]), HUB]); }));
    E.sort((a, b) => b[0] - a[0]);
    return wShops({}, true) + dateField('Day', 'id="wday" max="' + today() + '"', d) + '<div class="stats" style="margin-top:10px">' + [['out', 'Picked up'], ['g', 'Received'], ['w', 'Washed'], ['l', 'Loaded'], ['back', 'Brought back']].map(x => '<div class="stat"><span>' + esc(tr(x[1])) + '</span><b>' + Z[x[0]] + ' <small class="sub">' + esc(tr('pcs')) + '</small></b></div>').join('') + '</div>' +
      (E.length ? '<div class="card">' + E.slice(0, 400).map(e => '<div class="list-item"><span class="sub" style="min-width:64px">' + hhmm(e[0]) + '</span><span class="grow">' + U(e[2]) + '<span class="sub" style="display:block">' + esc(e[3] === HUB ? SET.hub : shopName(e[3])) + ' · ' + esc(e[1] || '') + '</span></span></div>').join('') + '</div>' : '<div class="empty">' + esc(tr('Nothing was recorded on this day.')) + '</div>');
  }
  /* on the ordinary ticket: where it is, and what the wash wrote about it */
  function washLine(t) {
    if (!washOn() || isWash()) return ''; const s = wst(t), M = threads().filter(g => g.root.tid === t.id);
    return (s ? '<div class="moves">🫧 ' + esc(tr(WL[s])) + '</div>' : '') + M.map(g => '<button type="button" class="note ' + (g.done ? 'info' : 'warn') + '" data-a="wth" data-id="' + esc(g.id) + '" style="width:100%;text-align:left;border:0;cursor:pointer;margin:6px 0 0">💬 ' + esc(tr(wt(g.root.k)[2])) + (g.root.x ? ': ' + U(g.root.x) : '') + (g.done ? ' · ✓' : '') + '</button>').join('');
  }
  /* settings, admin only */
  function washSet() {
    const two = (a, on) => '<div class="seg" role="group"><button type="button" data-a="' + a + '" data-v="0" aria-pressed="' + !on + '">' + esc(tr('Off')) + '</button><button type="button" data-a="' + a + '" data-v="1" aria-pressed="' + !!on + '">' + esc(tr('On')) + '</button></div>', has = ACC.find(x => x.role === 'wash');
    return '<div class="card" id="washset"><h3 style="margin-top:0">🫧 ' + esc(tr('Wash tab')) + '</h3><p class="sub">' + esc(tr('For picking up and bringing back clothes, and for the people at the wash.')) + '</p>' + two('wseton', SET.wash) +
      (SET.wash ? '<p class="sub" style="margin:12px 0 6px"><b>' + esc(tr('Shops see it too')) + '</b><br>' + esc(tr('Leave this off while you drive yourself. On: each shop can tick what it gave to the driver and answer the wash.')) + '</p>' + two('wsetshop', SET.washShop) +
        '<p class="sub" style="margin:12px 0 6px"><b>' + esc(tr('The wash may write tickets')) + '</b><br>' + esc(tr('Only for customers who come straight to the wash. The money they take there is counted in your cash as its own place.')) + '</p>' + two('wsetnew', SET.washNew) +
        '<p class="sub" style="margin:12px 0 0"><b>' + esc(tr('Login for the wash workers')) + '</b><br>' + esc(tr(has ? 'It is on. They choose this name when signing in.' : 'Not made yet. They see tickets, clothes, notes, prices and phone numbers but cannot change them, and never see cash.')) + (has ? ' <b>' + esc(has.name) + '</b>' : '') + '</p><div class="g2"><label class="f"><span class="l">' + esc(tr('Name')) + '</span><input id="wlname" maxlength="40" value="' + esc(has ? has.name : SET.hub) + '"></label><label class="f"><span class="l">' + esc(tr(has ? 'New PIN' : 'PIN, 4 to 8 digits')) + '</span><input id="wlpin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8"></label></div><button type="button" class="btn wide" data-a="wlogin">' + esc(tr(has ? 'Change the PIN' : 'Make the wash login')) + '</button>' + (has ? '<button type="button" class="btn ghost wide" data-a="wlogoff">' + esc(tr('Remove the wash login')) + '</button>' : '') : '') + '</div>';
  }
  /* everything tapped in the wash tab; returns true when it was one of these */
  async function washAct(a, v, b) {
    const t = b.dataset.id ? T.find(x => x.id === b.dataset.id) : null, go = () => { render(); return true; };
    switch (a) {
      case 'wsec': WZ.sec = v; if (v === 'need') { READ.need = Date.now(); LS.set('lx_wread', READ); } return go();
      case 'wshop': WZ.s = v; WZ.off = {}; WZ.on = {}; delete WH.wpick; delete WH.wback; go(); window.scrollTo(0, 0); return true;
      case 'wstg': WZ.st = v; WZ.q = ''; return go();
      case 'wmore': WZ.more[v] = 1; return go();
      case 'wms': WZ.ms = v; return go();
      case 'wpk': WZ.off[t.id] = !WZ.off[t.id]; return go();
      case 'wpall': case 'wball': wLive().forEach(x => { if (x.s !== wOne()) return; if (a === 'wpall') WZ.off[x.id] = v === '0'; else WZ.on[x.id] = v === '1'; }); return go();
      case 'wbk': WZ.on[t.id] = !wBackOn(t); return go();
      case 'wpickgo': {
        const i = wOne(), W = whenRead('wpick'); if (W.err) { toast(W.err); return true; } const L0 = wLive().filter(x => x.s === i && wst(x) === 'shop'), on = L0.filter(x => !WZ.off[x.id]), rows = []; if (!on.length) return true;
        on.forEach(x => { const c = JSON.parse(JSON.stringify(x)), at = Math.max(W.t, c.rw ? c.rw.t || 0 : c.tin); if (c.rw) c.rw.sent = at; else { c.tsent = at; if (W.r) c.tsentR = W.r; else delete c.tsentR; } lg(c, 'picked up for the wash', whenLabel({ t: at, r: W.r })); rows.push(['ticket', c.id, c, c.s]); });
        const id = 'tp' + Date.now().toString(36); rows.push(['trip', id, { id, d: 'out', s: i, t: W.t, by: meName(), q: sum(on, wq), tk: on.map(x => [x.id, x.no, wq(x)]), left: L0.filter(x => WZ.off[x.id]).map(x => [x.id, x.no]) }, i]);
        const msg = '🚐 ' + tr('Picked up') + ' · ' + wPcs(on); putMany(rows); WZ.off = {}; delete WH.wpick; toast(msg, 4000); go(); window.scrollTo(0, 0); return true; }
      case 'wbackgo': {
        const i = wOne(), W = whenRead('wback'); if (W.err) { toast(W.err); return true; } const on = wLive().filter(x => x.s === i && wst(x) !== 'shop' && wBackOn(x)), rows = [], bad = [], tk = [];
        on.forEach(x => { const q = wBackQ(x), all = wq(x); let c;
          if (q < all && !x.rw) { c = JSON.parse(JSON.stringify(x)); const b0 = x.part ? x.part.back : 0, of = x.part ? x.part.of : pcs(x), d = addDays(today(), 1); c.part = { back: b0 + q, of, due: d, t: W.t, note: '', by: AUTH.name }; lg(c, 'partly back from wash', (b0 + q) + '/' + of + ' · ' + whenLabel(W)); }
          else c = moveTicket('back', x, W);
          if (typeof c === 'string') { bad.push('#' + x.no + ': ' + c); return; } rows.push(['ticket', c.id, c, c.s]); tk.push([x.id, x.no, q]); });
        if (tk.length) { const id = 'tp' + Date.now().toString(36); rows.push(['trip', id, { id, d: 'back', s: i, t: W.t, by: meName(), q: sum(tk, k => k[2]), tk }, i]); putMany(rows); WZ.on = {}; delete WH.wback; }
        toast(bad.length ? bad.slice(0, 3).join(' · ') : '🏪 ' + tr('Brought back to the shop') + ' · ' + tk.length, 4000); go(); window.scrollTo(0, 0); return true; }
      case 'wgo': if (!t || !canTick()) return true; putMany(wSteps(t, b.dataset.k)); toast('✓ #' + t.no + ' · ' + tr({ g: 'Received', w: 'Washed', l: 'Loaded' }[b.dataset.k])); return go();
      case 'wallgo': { const s = +b.dataset.s, x = WSTG.find(y => y[0] === WZ.st), L0 = wLive().filter(y => y.s === s && wst(y) === WZ.st); if (!x || !x[2] || !canTick() || !L0.length || !confirm(shopName(s) + ': ' + tr(x[3]) + ' · ' + wPcs(L0) + '?')) return true; putMany(L0.flatMap(y => wSteps(y, x[2]))); toast('✓ ' + wPcs(L0)); return go(); }
      case 'wopen': if (!t) return true; WD = Object.assign(WD, { x: '', im: [] }); sheet = { k: 'wtk', id: t.id }; renderSheet(); return true;
      case 'wgo1': { if (!t || !canTick()) return true; const n = Math.round(num($('#wcnt').value)), all = wq(t), k = b.dataset.k; if (!(n >= 0 && n <= 500)) { toast(tr('Write how many pieces you counted.')); return true; }
        putMany(wSteps(t, k, n)); const w = WSH[wid(t)] || {}; toast('✓ #' + t.no + ' · ' + n + ' ' + tr('pcs'));
        if (n !== all && (k === 'g' || !w.g || w.g[2] === all)) { WD = { x: tr('Counted') + ' ' + n + ', ' + tr('should be') + ' ' + all, im: [], k: n < all ? 'miss' : 'count', s: '', tid: t.id }; sheet = { k: 'wnew' }; } else sheet = null; return go(); }
      case 'wundo': if (!t || !canTick()) return true; putMany([wStep(t, 'u')]); return go();
      case 'wunpick': { if (!t || !isAdmin()) return true; const c = JSON.parse(JSON.stringify(t)); if (c.rw) delete c.rw.sent; else { c.tsent = null; delete c.tsentR; } lg(c, 'not picked up after all'); saveTicket(c); sheet = null; return go(); }
      case 'wnew': WD = { x: '', im: [], k: isWash() ? 'stain' : 'other', s: WZ.s !== 'all' && myStore() == null ? WZ.s : '', tid: v || '' }; sheet = { k: 'wnew' }; renderSheet(); return true;
      case 'wwalk': F = blank(); F.s = HUB; F.noAuto = true; tab = 'new'; go(); window.scrollTo(0, 0); return true;
      case 'wflag': { if (!t) return true; const C = priceChk(t), d = stt(t) === 'part' ? t.part.due : dueOf(t); WD = { im: [], s: '', tid: t.id, k: v, x: v === 'price' ? C.R.filter(x => x.low).map(x => x.d + ': ' + money(x.p) + ' (' + uTxt(x.u) + ')').join(', ') : v === 'short' && d ? tr('Needed') + ' ' + D8.etText(d) + ' · ' + relDay(d) + '. ' : '' }; sheet = { k: 'wnew' }; renderSheet(); return true; }
      case 'wtype': WD.k = v; renderSheet(); return true;
      case 'wph': wInput.click(); return true;
      case 'wphx': WD.im.splice(+b.dataset.i, 1); renderSheet(); return true;
      case 'wsend': { const x = WD.tid && T.find(y => y.id === WD.tid), s = x ? x.s : myStore() != null ? myStore() : WD.s === '' ? null : +WD.s; if (s == null) { toast(tr('Choose who it is for.')); return true; } if (!x && !WD.x.trim() && !WD.im.length) { toast(tr('Write a few words or add a photo.')); return true; }
        wPost(Object.assign({ s, k: WD.k }, x ? { tid: x.id, no: x.no } : {})); sheet = null; toast(tr('Sent')); return go(); }
      case 'wth': { const g = threads().find(x => x.id === b.dataset.id); if (!g) return true; READ[g.id] = Date.now(); readSave(); WD = { x: '', im: [], k: 'other', s: '', tid: '' }; sheet = { k: 'wth', id: g.id }; return go(); }
      case 'wreply': case 'wdone': { const g = sheet && threads().find(x => x.id === sheet.id); if (!g) return true; if (a === 'wreply' && !WD.x.trim() && !WD.im.length) { toast(tr('Write a few words or add a photo.')); return true; }
        wPost(Object.assign({ s: g.root.s, th: g.id }, g.root.tid ? { tid: g.root.tid, no: g.root.no } : {}, a === 'wdone' ? { st: 'done' } : {})); if (a === 'wdone') sheet = null; return go(); }
      case 'wzoom': { const i = b.querySelector('img'); if (i) b.classList.toggle('big'); return true; }
      case 'wsup': { const o = NEED.find(n => n.id === b.dataset.id) || { id: b.dataset.id, k: 'sup', n: b.dataset.n }, now = Date.now(); put('need', o.id, Object.assign({}, o, { st: v, t: now, by: meName(), lg: (o.lg || []).concat([[now, meName(), v === 'ok' ? 'OK' : v === 'low' ? 'Low' : 'Finished']]).slice(-20) }), HUB); return go(); }
      case 'wsupadd': { const n = $('#wsupn').value.trim(), now = Date.now(); if (!n) return true; if (SUPS.concat(NEED.filter(x => x.k === 'sup').map(x => x.n)).some(x => nmNorm(x) === nmNorm(n) || nmNorm(tr(x)) === nmNorm(n))) { toast(tr('It is already in the list.')); return true; } const id = 'sup' + now.toString(36); put('need', id, { id, k: 'sup', n, st: 'low', t: now, by: meName(), lg: [[now, meName(), 'Low']] }, HUB); return go(); }
      case 'wrt': WZ.rq = v; return go();
      case 'wreqgo': { const x = (WD.rq || '').trim(), now = Date.now(), id = 'rq' + now.toString(36); if (!x) { toast(tr('Write what you need.')); return true; } put('need', id, Object.assign({ id, k: 'req', q: WZ.rq || 'buy', x: x.slice(0, 400), st: 'new', t: now, by: meName(), lg: [[now, meName(), 'Request']] }, WD.ug ? { ug: 1 } : {}), HUB); WD.rq = ''; WD.ug = false; toast(tr('Sent to the admin')); return go(); }
      case 'wans': { const n = NEED.find(x => x.id === b.dataset.id); if (!n || !isAdmin()) return true; const now = Date.now(), c = Object.assign({}, n, { at: now }); if (v === 'say') { const r = prompt(n.x, n.an || ''); if (r == null) return true; c.an = r.trim().slice(0, 300); } else c.st = v; c.lg = (n.lg || []).concat([[now, meName(), v === 'say' ? 'Reply' : { yes: 'Approved', no: 'Not now', done: 'Done' }[v]]]).slice(-20); put('need', n.id, c, HUB); return go(); }
      case 'wseton': case 'wsetshop': case 'wsetnew': if (!isAdmin()) return true; put('setting', 'main', Object.assign({}, SET, { [{ wseton: 'wash', wsetshop: 'washShop', wsetnew: 'washNew' }[a]]: +v }), null); return go();
      case 'wlogin': case 'wlogoff': { if (!isAdmin()) return true; const p = a === 'wlogin' ? $('#wlpin').value.trim() : null, n = a === 'wlogin' ? $('#wlname').value.trim() : null; if (a === 'wlogin' && !/^\d{4,8}$/.test(p)) { toast(tr('The PIN is 4 to 8 digits.')); return true; } if (a === 'wlogoff' && !confirm(tr('Remove the wash login? The wash phones can no longer open the app.'))) return true;
        try { const r = await rpc('lx_wash_login', { p_user: AUTH.user, p_pin: AUTH.pin, p_on: a === 'wlogin', p_new: p, p_name: n }); toast(tr(r && r.ok ? 'Saved.' : 'It could not be changed.')); if (r && r.ok) { await loadAccounts(); if (a === 'wlogoff') ACC = ACC.filter(x => x.role !== 'wash'); } } catch (e) { toast(tr('No internet.')); } return go(); }
      case 'wname': PREF.wname = $('#wname').value.trim().slice(0, 30); LS.set('lx_pref', PREF); toast(tr('Saved.')); return go();
    }
    return false;
  }

  /* ---------- Cash, reports, monthly costs and expenses ---------- */
  // Kinds of day-to-day spending, in groups. Rent and salaries are monthly costs (see Monthly costs), not entered here.
  const EXPG = [
    ['Washing supplies', ['Liquid soap', 'Powder soap', 'Strong detergent', 'Clothes dye powder', 'Leather paint', 'Scrubbing brushes']],
    ['Packing', ['Small plastic bags', 'Large plastic bags', 'Hangers', 'Suit covers']],
    ['Shop supplies', ['Plaster (tape) and pens', 'Receipt books']],
    ['Car and delivery', ['Diesel', 'Car delivery', 'Car repairs']],
    ['Bills and other', ['Water', 'Electricity', 'Repairs', 'Transport', 'Other']]
  ];
  const EXPCAT = EXPG.flatMap(g => g[1]);
  const ROLES = { shop: ['Shop keeper', 'Guard', 'Cleaner', 'Other worker'], hub: ['Washer', 'Ironer', 'Quality control', 'Manager', 'Driver', 'Guard', 'Cleaner', 'Other worker'] };
  const BILLS = ['Electricity (light)', 'Water', 'Phone and internet', 'Guard service', 'Cleaning service', 'Car (monthly)', 'Other'];
  let CV = 'money';
  const RCAL = () => PREF.rcal || 'et';           // reports use the Ethiopian calendar unless the admin picks the European one
  const places = () => shopIdx().filter(i => i !== HUB).concat(isAdmin() ? [HUB] : []);
  const placeSel = (attr, sel) => '<select ' + attr + '>' + places().map(i => '<option value="' + i + '"' + (String(sel) === String(i) ? ' selected' : '') + '>' + esc(shopName(i)) + '</option>').join('') + '</select>';
  function cashIn(store, a, z) { // money received between days a..z (inclusive), not counting opening-stock payments
    let s = 0; T.forEach(t => { if (store != null && t.s !== store) return; (t.pay || []).forEach(p => { if (p.k === 'open') return; const d = ymdOf(p.t); if (d >= a && d <= z) s += num(p.a) || 0; }); }); return r2(s);
  }
  function expOf(store, a, z) { return r2(sum(EXP.filter(e => !e.del && (store == null || e.s === store) && e.d >= a && e.d <= z), e => num(e.a) || 0)); }
  /* Monthly costs (rent, salaries, bills) are spread day by day: a worker who left on the 10th costs 10 days. */
  const perDay = c => (num(c.amt) || 0) / (num(c.per) || 1) * 12 / 365;
  function fixedOf(place, a, z, type) {
    return Math.round(sum(CST.filter(c => !c.del && (place == null || c.at === place) && (!type || c.type === type)), c => {
      const f = c.from > a ? c.from : a, t = c.to && c.to < z ? c.to : z; return t >= f ? perDay(c) * (daysBetween(f, t) + 1) : 0; }));
  }
  function addMonths(d, n) { const [y, m, dd] = d.split('-').map(Number), x = new Date(y, m - 1 + n, 1), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); return ymdOf(new Date(x.getFullYear(), x.getMonth(), Math.min(dd, last))); }
  function costsDue(days) { const lim = addDays(today(), days); return CST.filter(c => !c.del && c.next && (!c.to || c.to >= today()) && c.next <= lim).sort((x, y) => x.next < y.next ? -1 : 1); }
  // In reports the 5 or 6 days of Pagume are counted with Nehase, so no month looks like a sudden drop
  const isPag = k => k[0] === 'E' && +k.slice(-2) === 13;
  const rKey = k => isPag(k) ? D8.monthShift(k, -1) : k;
  const rRange = k => { const r = D8.monthRange(k); return k[0] === 'E' && +k.slice(-2) === 12 ? [r[0], D8.monthRange(D8.monthShift(k, 1))[1]] : r; };
  const rShift = (k, n) => { let x = k; const st = n > 0 ? 1 : -1; for (let i = 0; i < Math.abs(n); i++) { x = D8.monthShift(x, st); if (isPag(x)) x = D8.monthShift(x, st); } return x; };
  const monthsBack = (k, n) => { const ks = []; for (let i = n - 1; i >= 0; i--) ks.push(rShift(k, -i)); return ks; };
  const mShort = m => { const l = D8.monthLabel(m).split(' '); return l[0].slice(0, m[0] === 'E' ? 4 : 3); };
  const pct = (c, p) => p > 0 ? Math.round((c - p) / p * 100) : null;
  const growth = g => g == null ? '' : '<small class="' + (g >= 0 ? 'up' : 'down') + '">' + (g >= 0 ? '▲' : '▼') + Math.abs(g) + '%</small>';

  function vCash() {
    const adm = isAdmin();
    let h = '<h1>' + esc(tr(adm ? 'Cash and reports' : 'Cash')) + '</h1>';
    if (adm) {
      h += '<div class="seg" role="group" aria-label="' + esc(tr('Report')) + '">' + [['money', 'Money'], ['analysis', 'Analysis'], ['work', 'Work'], ['costs', 'Monthly costs']].map(x => '<button type="button" data-a="cv" data-v="' + x[0] + '" aria-pressed="' + (CV === x[0]) + '">' + esc(tr(x[1])) + '</button>').join('') + '</div>';
      if (CV !== 'costs') {
        if (!CASH.k || (CASH.k[0] === 'E') !== (RCAL() === 'et')) CASH.k = rKey(D8.monthKey(today(), RCAL()));
        h += '<div class="row" style="margin-top:10px"><button type="button" class="ib" data-a="cashm" data-v="-1" aria-label="' + esc(tr('Previous month')) + '">‹</button><b class="grow" style="text-align:center">' + esc(D8.monthLabel(CASH.k)) + (CASH.k[0] === 'E' && +CASH.k.slice(-2) === 12 ? ' + ' + esc(D8.etMonthName(13)) : '') + '</b><button type="button" class="ib" data-a="cashm" data-v="1" aria-label="' + esc(tr('Next month')) + '">›</button></div>' +
          '<div class="chips" role="group" aria-label="' + esc(tr('Calendar')) + '" style="justify-content:center;margin-top:6px"><button type="button" data-a="rcal" data-v="et" aria-pressed="' + (RCAL() === 'et') + '">' + esc(tr('Ethiopian months')) + '</button><button type="button" data-a="rcal" data-v="eu" aria-pressed="' + (RCAL() === 'eu') + '">' + esc(tr('European months')) + '</button></div>';
      }
      if (CV === 'work') return h + vWork();
      if (CV === 'analysis') return h + vAnalysis();
      if (CV === 'costs') return h + vCosts();
      h += vMoney();
    } else {
      const td = today(), s = myStore(), byM = { cash: 0, tele: 0, bank: 0, none: 0 };
      T.forEach(t => { if (t.s !== s) return; (t.pay || []).forEach(p => { if (p.k === 'open' || ymdOf(p.t) !== td) return; byM[p.y in byM ? p.y : 'none'] += num(p.a) || 0; }); });
      h += '<div class="stats"><div class="stat"><span>' + esc(tr('Cash in today')) + '</span><b>' + esc(money(sum(Object.values(byM)))) + '</b><small class="sub">' + payLine([s], td) + '</small></div><div class="stat"><span>' + esc(tr('Expenses today')) + '</span><b>' + esc(money(expOf(s, td, td))) + '</b></div></div>' +
        '<h2>' + esc(tr('How the money came in today')) + '</h2>' + payTable([s], td, td, false);
    }
    return h + vExpenses();
  }

  function vMoney() {
    const k = CASH.k, [a, z] = rRange(k), [pa, pz0] = rRange(rShift(k, -1)), td = today(), partial = td >= a && td <= z;
    // a month still running is compared with the same number of days of the month before
    const pz = partial && D8.addDays(pa, daysBetween(a, td)) < pz0 ? D8.addDays(pa, daysBetween(a, td)) : pz0;
    const shops = shopIdx(), byM = { cash: 0, tele: 0, bank: 0, none: 0 };
    T.forEach(t => (t.pay || []).forEach(p => { if (p.k === 'open' || ymdOf(p.t) !== td) return; byM[p.y in byM ? p.y : 'none'] += num(p.a) || 0; }));
    const ci = cashIn(null, a, z), pc = cashIn(null, pa, pz), ex = expOf(null, a, z), fx = fixedOf(null, a, z), pr = ci - ex - fx;
    let h = '<div class="stats"><div class="stat"><span>' + esc(tr('Cash in today')) + '</span><b>' + esc(money(sum(Object.values(byM)))) + '</b><small class="sub">' + payLine(null, td) + '</small></div>' +
      '<div class="stat"><span>' + esc(tr('Cash in')) + '</span><b>' + esc(money(ci)) + '</b>' + (pct(ci, pc) == null ? '' : '<small class="' + (ci >= pc ? 'up' : 'down') + '">' + (ci >= pc ? '▲ ' : '▼ ') + Math.abs(pct(ci, pc)) + '% ' + esc(tr(partial ? 'vs the same days last month' : 'vs last month')) + '</small>') + '</div>' +
      '<div class="stat"><span>' + esc(tr('Expenses')) + '</span><b>' + esc(money(ex)) + '</b></div><div class="stat"><span>' + esc(tr('Monthly costs')) + '</span><b>' + esc(money(fx)) + '</b><small class="sub">' + esc(tr('Rent, salaries and bills')) + '</small></div>' +
      '<div class="stat"><span>' + esc(tr('Profit')) + '</span><b class="' + (pr >= 0 ? 'up' : 'down') + '">' + esc(money(pr)) + '</b></div></div>';
    h += '<h2>' + esc(tr('How the money came in')) + '</h2><p class="sub">' + esc(tr('All of it is cash in: cash in hand, Telebirr and each bank, shop by shop. A payment with no method counts as cash in hand.')) + '</p>' + payTable(shops, a, z, true);
    // money month by month, all shops and the wash hub together
    const ks = monthsBack(k, 6), M = ks.map(m => { const [x, y] = rRange(m), c = cashIn(null, x, y), e = expOf(null, x, y) + fixedOf(null, x, y); return { m, c, e, p: c - e }; });
    h += '<h2>' + esc(tr('Income, costs and profit')) + '</h2>' + barChart(ks.map(mShort), [{ n: tr('Cash in'), c: '#127A4E', v: M.map(x => x.c) }, { n: tr('All costs'), c: '#C2410C', v: M.map(x => x.e) }], { n: tr('Profit'), c: '#0E5EA8', v: M.map(x => x.p) });
    const rows = shops.map(i => { const c = cashIn(i, a, z), p = cashIn(i, pa, pz), e = expOf(i, a, z), f = fixedOf(i, a, z); return { i, c, p, e, f, g: pct(c, p) }; });
    const mx = Math.max(1, ...rows.map(r => r.c));
    h += '<h2>' + esc(tr('Which shop is doing well')) + '</h2><div class="chart">' + rows.slice().sort((x, y) => y.c - x.c).map((r, n) => '<div class="hbar"><span>' + (n === 0 && r.c > 0 ? '🏆 ' : '') + esc(shopName(r.i)) + '</span><span class="tr"><i style="width:' + Math.round(r.c / mx * 100) + '%;background:' + COL[r.i % COL.length] + '"></i></span><span><b>' + esc(money(r.c)) + '</b> ' + growth(r.g) + '</span></div>').join('') + '</div>';
    h += '<h2>' + esc(tr('Cash in, month over month')) + '</h2>' + lineChart(ks, shops.map(i => ({ n: shopName(i), c: COL[i % COL.length], v: ks.map(m => { const [x, y] = rRange(m); return cashIn(i, x, y); }) })));
    const hubE = expOf(HUB, a, z), hubF = fixedOf(HUB, a, z);
    h += '<div class="sc"><table><tr><th>' + esc(tr('Place')) + '</th><th>' + esc(tr('Cash in')) + '</th><th>' + esc(tr(partial ? 'Same days last month' : 'Last month')) + '</th><th>' + esc(tr('Growth')) + '</th><th>' + esc(tr('Expenses')) + '</th><th>' + esc(tr('Monthly costs')) + '</th><th>' + esc(tr('Profit')) + '</th></tr>' +
      rows.map(r => '<tr><td>' + esc(shopName(r.i)) + '</td><td>' + esc(money(r.c)) + '</td><td>' + esc(money(r.p)) + '</td><td class="' + (r.g == null ? '' : r.g >= 0 ? 'up' : 'down') + '">' + (r.g == null ? '—' : (r.g >= 0 ? '+' : '') + r.g + '%') + '</td><td>' + esc(money(r.e)) + '</td><td>' + esc(money(r.f)) + '</td><td>' + esc(money(r.c - r.e - r.f)) + '</td></tr>').join('') +
      (shops.indexOf(HUB) >= 0 ? '' : '<tr><td>' + esc(SET.hub) + '</td><td>—</td><td>—</td><td>—</td><td>' + esc(money(hubE)) + '</td><td>' + esc(money(hubF)) + '</td><td>' + esc(money(-hubE - hubF)) + '</td></tr>') +
      '<tr class="tt"><td>' + esc(tr('Total')) + '</td><td>' + esc(money(ci)) + '</td><td>' + esc(money(pc)) + '</td><td>' + (pct(ci, pc) == null ? '—' : (ci >= pc ? '+' : '') + pct(ci, pc) + '%') + '</td><td>' + esc(money(ex)) + '</td><td>' + esc(money(fx)) + '</td><td>' + esc(money(pr)) + '</td></tr></table></div>';
    const cats = {}; EXP.filter(e => !e.del && e.d >= a && e.d <= z).forEach(e => { cats[e.cat] = (cats[e.cat] || 0) + (num(e.a) || 0); });
    ['rent', 'staff', 'bill'].forEach(t => { const v = fixedOf(null, a, z, t); if (v) cats[{ rent: 'Rent', staff: 'Salaries', bill: 'Monthly bills' }[t]] = v; });
    if (Object.keys(cats).length) { const cm = Math.max(...Object.values(cats)); h += '<h3>' + esc(tr('Where the money went')) + '</h3><div class="chart">' + Object.entries(cats).sort((x, y) => y[1] - x[1]).map(([c, v]) => '<div class="hbar"><span>' + esc(tr(c)) + '</span><span class="tr"><i style="width:' + Math.round(v / cm * 100) + '%;background:var(--warn)"></i></span><b>' + esc(money(v)) + '</b></div>').join('') + '</div>'; }
    return h;
  }

  /* Tickets taken compared: what was registered each month (and each day) against the 3 months before and the same month last year,
     and, apart from that, the money not yet collected for clothes still at the shops */
  let AN = { shop: 'all', m: 'value', cum: 1, full: 0 };
  function dayChart(n, series, money_) {
    const all = series.flatMap(s => s.v.filter(v => v != null)), mx = Math.max(1, ...all), W = 640, H = 230, L0 = 58, B = 34, T0 = 12, R0 = 10, x = i => L0 + i * (W - L0 - R0) / Math.max(1, n - 1), y = v => T0 + (H - T0 - B) * (1 - v / mx);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(series.map(z => z.n).join(', ')) + '">';
    [0, .5, 1].forEach(f => { const v = mx * f; s += '<line x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="currentColor" stroke-opacity=".12"/><text x="' + (L0 - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="17" fill="currentColor" opacity=".6">' + (money_ ? fmtK(v) : Math.round(v)) + '</text>'; });
    for (let i = 0; i < n; i++) if (i === 0 || (i + 1) % 5 === 0) s += '<text x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="17" fill="currentColor" opacity=".7">' + (i + 1) + '</text>';
    series.slice().reverse().forEach(z => { const pts = z.v.map((v, i) => v == null ? null : x(i) + ',' + y(v)).filter(Boolean); if (!pts.length) return;
      s += '<polyline fill="none" stroke="' + z.c + '" stroke-width="' + (z.main ? 3.5 : 2) + '"' + (z.dash ? ' stroke-dasharray="6 5"' : '') + ' stroke-linejoin="round" points="' + pts.join(' ') + '"/>'; });
    return '<div class="chart">' + s + '</svg><div class="legend">' + series.map(z => '<span><i style="background:' + z.c + '"></i>' + esc(z.n) + '</span>').join('') + '</div></div>';
  }
  function vOrders() {
    const k = CASH.k, td = today(), [a, z] = rRange(k), partial = td >= a && td <= z, N = partial ? daysBetween(a, td) + 1 : daysBetween(a, z) + 1;
    const ly = rShift(k, -12), cols = [k, rShift(k, -1), rShift(k, -2), rShift(k, -3)], shops = shopIdx();
    const inShop = t => AN.shop === 'all' || t.s === +AN.shop, L0 = T.filter(t => !t.vd && !t.op && inShop(t));
    const hasLy = L0.some(t => { const d = ymdOf(t.tin), r = rRange(ly); return d >= r[0] && d <= r[1]; });
    if (hasLy) cols.push(ly);
    const endTs = d => Date.parse(d + 'T23:59:59') || 0;
    // the days of each month that are compared: the same first N days while this month is running (unless "whole months" is chosen)
    const span = m => { const r = rRange(m); if (m === k || !partial || AN.full) return m === k && partial ? [r[0], td] : r; const e = D8.addDays(r[0], N - 1); return [r[0], e < r[1] ? e : r[1]]; };
    const C = cols.map(m => { const [x, y] = span(m), A = L0.filter(t => { const d = ymdOf(t.tin); return d >= x && d <= y; }), cut = m === k && partial ? Date.now() : endTs(rRange(m)[1]);
      const paidBy = t => sum((t.pay || []).filter(p => p.t <= cut), p => num(p.a) || 0), atShop = A.filter(t => !(t.tout && t.tout <= cut));
      return { m, x, y, n: A.length, pc: sum(A, pcs), v: sum(A, tot), paid: sum(A, paidBy), owe: sum(A, t => Math.max(0, tot(t) - paidBy(t))), shopN: atShop.length, shopOwe: sum(atShop, t => Math.max(0, tot(t) - paidBy(t))) }; });
    const c0 = C[0], g = (v, b) => b ? growth(pct(v, b)) : '', f0 = v => money(Math.round(v));
    const name = m => (m === ly && m !== k ? '📅 ' : '') + D8.monthLabel(m);
    let h = '<h2>🧾 ' + esc(tr('Tickets taken, compared')) + '</h2><p class="sub">' + esc(tr('The value of the tickets written in each month, whether paid or not, compared with the 3 months before and the same month last year.')) + (partial && !AN.full ? ' ' + esc(tr('This month is still running, so every month shows only its first')) + ' ' + N + ' ' + esc(tr('days')) + '.' : '') + '</p>' +
      '<div class="chips" role="group" aria-label="' + esc(tr('Shop')) + '"><button type="button" data-a="anshop" data-v="all" aria-pressed="' + (AN.shop === 'all') + '">' + esc(tr('All shops')) + '</button>' + shops.map(i => '<button type="button" data-a="anshop" data-v="' + i + '" aria-pressed="' + (String(AN.shop) === String(i)) + '">' + esc(shopName(i)) + '</button>').join('') + '</div>' +
      (partial ? '<div class="chips" role="group" style="margin-top:6px"><button type="button" data-a="anfull" data-v="0" aria-pressed="' + !AN.full + '">' + esc(tr('Same days')) + ' (1–' + N + ')</button><button type="button" data-a="anfull" data-v="1" aria-pressed="' + !!AN.full + '">' + esc(tr('Whole months')) + '</button></div>' : '');
    const row = (l, f, money_, cls) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + esc(tr(l)) + '</td>' + C.map((c, i) => '<td>' + (money_ ? esc(f0(f(c))) : Math.round(f(c)).toLocaleString('en-US')) + (i ? '' : '') + '</td>').join('') + '</tr>';
    const chg = (f) => '<tr class="sub"><td>' + esc(tr('This month compared')) + '</td><td></td>' + C.slice(1).map(c => '<td>' + (f(c) ? g(f(c0), f(c)) : '—') + '</td>').join('') + '</tr>';
    h += '<div class="sc"><table class="cmp"><tr><th></th>' + C.map(c => '<th>' + esc(name(c.m)) + '<br><small class="sub">' + esc(short(c.x)) + '–' + esc(short(c.y)) + '</small></th>').join('') + '</tr>' +
      row('Tickets taken', c => c.n) + row('Pieces', c => c.pc) + row('Value of tickets taken', c => c.v, 1, 'tt') + chg(c => c.v) +
      row('Average ticket', c => c.n ? c.v / c.n : 0, 1) + row('Paid on these tickets', c => c.paid, 1) + row('Not paid yet on these tickets', c => c.owe, 1) +
      row('Of these, still at the shops', c => c.shopN) + row('Money to collect at the shops', c => c.shopOwe, 1, 'down') + '</table></div>' +
      '<p class="sub">' + esc(tr('Paid and not paid are counted up to the end of each month (up to now for this month).')) + '</p>';
    // day by day
    const nD = Math.max(...C.map(c => daysBetween(rRange(c.m)[0], rRange(c.m)[1]) + 1)), COLS = ['#0E5EA8', '#C2410C', '#127A4E', '#A16207', '#7C3AED'];
    const daily = c => { const r = rRange(c.m), out = new Array(daysBetween(r[0], r[1]) + 1).fill(0); L0.forEach(t => { const d = ymdOf(t.tin); if (d < r[0] || d > r[1]) return; out[daysBetween(r[0], d)] += AN.m === 'value' ? tot(t) : 1; }); if (c.m === k && partial) for (let i = N; i < out.length; i++) out[i] = null; return out; };
    const S = C.map((c, i) => { let v = daily(c); if (AN.cum) { let acc = 0; v = v.map(x => x == null ? null : (acc += x)); } return { n: name(c.m), c: COLS[i], v, main: i === 0, dash: c.m === ly && i > 0 }; });
    h += '<h3>' + esc(tr('Day by day')) + '</h3><div class="chips" role="group"><button type="button" data-a="anm" data-v="value" aria-pressed="' + (AN.m === 'value') + '">' + esc(tr('Value')) + '</button><button type="button" data-a="anm" data-v="count" aria-pressed="' + (AN.m === 'count') + '">' + esc(tr('Tickets')) + '</button>' +
      '<button type="button" data-a="ancum" data-v="1" aria-pressed="' + !!AN.cum + '">' + esc(tr('Running total')) + '</button><button type="button" data-a="ancum" data-v="0" aria-pressed="' + !AN.cum + '">' + esc(tr('Each day')) + '</button></div>' +
      dayChart(nD, S, AN.m === 'value') + '<p class="sub">' + esc(tr('Across: day of the month. A higher line means more tickets were taken by that day.')) + '</p>';
    // this month, day by day, with the same day of the months before
    const D0 = daily(C[0]), D1 = C[1] ? daily(C[1]) : [], D3 = C.slice(1, 4).map(daily), Dy = hasLy ? daily(C[C.length - 1]) : null, ra = rRange(k)[0];
    const days = []; for (let i = 0; i < (partial ? N : D0.length); i++) days.push(i);
    const cnt = c => { const r = rRange(c.m), out = new Array(daysBetween(r[0], r[1]) + 1).fill(0); L0.forEach(t => { const d = ymdOf(t.tin); if (d >= r[0] && d <= r[1]) out[daysBetween(r[0], d)]++; }); return out; };
    const K0 = AN.m === 'value' ? cnt(C[0]) : null;
    h += '<details' + (partial ? ' open' : '') + '><summary><b>' + esc(tr('Each day of')) + ' ' + esc(D8.monthLabel(k)) + '</b></summary><div class="sc"><table class="cmp"><tr><th>' + esc(tr('Day')) + '</th><th>' + esc(tr(AN.m === 'value' ? 'Value of tickets taken' : 'Tickets taken')) + '</th><th>' + esc(tr('Same day last month')) + '</th><th>' + esc(tr('Average of the 3 months before')) + '</th>' + (Dy ? '<th>' + esc(tr('Same day last year')) + '</th>' : '') + '</tr>' +
      days.slice().reverse().map(i => { const d = D8.addDays(ra, i), v = D0[i] || 0, p1 = D1[i], av = D3.length ? sum(D3, x => x[i] || 0) / D3.length : null, fmt = x => x == null ? '—' : AN.m === 'value' ? esc(f0(x)) : Math.round(x * 10) / 10;
        return '<tr' + (d === td ? ' class="tt"' : '') + '><td>' + (i + 1) + ' <small class="sub">' + esc(tr(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(d + 'T12:00').getDay()])) + '</small></td><td><b>' + fmt(v) + '</b>' + (K0 ? ' <small class="sub">' + K0[i] + ' ' + esc(tr(K0[i] === 1 ? 'ticket' : 'tickets')) + '</small>' : '') + '</td><td>' + fmt(p1) + ' ' + (p1 ? g(v, p1) : '') + '</td><td>' + fmt(av) + ' ' + (av ? g(v, av) : '') + '</td>' + (Dy ? '<td>' + fmt(Dy[i]) + '</td>' : '') + '</tr>'; }).join('') + '</table></div></details>';
    // money not collected, still at the shops, right now
    const W = T.filter(t => !t.vd && !t.tout && inShop(t)), byS = shops.filter(i => AN.shop === 'all' || i === +AN.shop).map(i => { const A = W.filter(t => t.s === i), O = A.filter(t => bal(t) > 0.005); return { i, n: A.length, pc: sum(A, pcs), v: sum(A, tot), paid: sum(A, paid), owe: sum(O, bal), ready: sum(O.filter(t => stt(t) === 'ready' || stt(t) === 'part'), bal), old: sum(O.filter(t => daysBetween(ymdOf(t.tin), td) > 120), bal) }; });
    h += '<h3>💰 ' + esc(tr('Money not yet collected, clothes still at the shops (now)')) + '</h3><div class="sc"><table class="cmp"><tr><th>' + esc(tr('Shop')) + '</th><th>' + esc(tr('Tickets')) + '</th><th>' + esc(tr('Value')) + '</th><th>' + esc(tr('Paid ahead')) + '</th><th>' + esc(tr('To collect')) + '</th><th>' + esc(tr('of it ready to hand over')) + '</th><th>' + esc(tr('over 4 months')) + '</th></tr>' +
      byS.map(r => '<tr><td>' + esc(shopName(r.i)) + '</td><td>' + r.n + ' <small class="sub">' + r.pc + ' ' + esc(tr('pcs')) + '</small></td><td>' + esc(f0(r.v)) + '</td><td>' + esc(f0(r.paid)) + '</td><td><b>' + esc(f0(r.owe)) + '</b></td><td>' + esc(f0(r.ready)) + '</td><td class="' + (r.old ? 'down' : '') + '">' + esc(f0(r.old)) + '</td></tr>').join('') +
      (byS.length > 1 ? '<tr class="tt"><td>' + esc(tr('Total')) + '</td><td>' + sum(byS, r => r.n) + '</td><td>' + esc(f0(sum(byS, r => r.v))) + '</td><td>' + esc(f0(sum(byS, r => r.paid))) + '</td><td><b>' + esc(f0(sum(byS, r => r.owe))) + '</b></td><td>' + esc(f0(sum(byS, r => r.ready))) + '</td><td>' + esc(f0(sum(byS, r => r.old))) + '</td></tr>' : '') + '</table></div>';
    const ins = [];
    if (C[1] && C[1].v) ins.push((c0.v >= C[1].v ? '🧾 ' : '🔻 ') + tr('Tickets taken') + ': ' + f0(c0.v) + ', ' + (c0.v >= C[1].v ? tr('up') : tr('down')) + ' ' + Math.abs(pct(c0.v, C[1].v)) + '% ' + tr(partial && !AN.full ? 'vs the same days last month' : 'vs last month') + '.');
    if (hasLy) { const y0 = C[C.length - 1]; if (y0.v) ins.push('📅 ' + tr('Compared with the same month last year') + ': ' + (c0.v >= y0.v ? '+' : '−') + Math.abs(pct(c0.v, y0.v)) + '% (' + f0(y0.v) + ' → ' + f0(c0.v) + ').'); }
    const so = sum(byS, r => r.owe); if (so) ins.push('💰 ' + f0(so) + ' ' + tr('is still to be collected for clothes at the shops') + (sum(byS, r => r.ready) ? ', ' + f0(sum(byS, r => r.ready)) + ' ' + tr('of it on clothes that are ready') : '') + '.');
    return { h, ins };
  }

  /* Planning: busy days of the month, busy times of the year, holidays, a 30-day forecast and when to raise prices */
  function fasika(gy) { // Orthodox Easter (Julian computus, then +13 days to the Gregorian calendar; right for 1900–2099)
    const a = gy % 4, b = gy % 7, c = gy % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7, m = Math.floor((d + e + 114) / 31), dd = ((d + e + 114) % 31) + 1;
    return D8.addDays(gy + '-' + D8.pad(m) + '-' + D8.pad(dd), 13);
  }
  function holidaysBetween(x, y) {
    const out = [], gy0 = +x.slice(0, 4), gy1 = +y.slice(0, 4);
    for (let gy = gy0 - 1; gy <= gy1 + 1; gy++) {
      const ey = gy - 8; // Ethiopian year that starts in September of this Gregorian year
      [['Enkutatash (New Year)', ey + 1, 1, 1], ['Meskel', ey + 1, 1, 17], ['Genna (Christmas)', ey + 1, 4, 29], ['Timket (Epiphany)', ey + 1, 5, 11], ['Adwa Victory Day', ey + 1, 6, 23]].forEach(h => { const d = D8.fromEt(h[1], h[2], h[3]); if (d >= x && d <= y) out.push({ n: h[0], d }); });
      const f = fasika(gy); if (f >= x && f <= y) out.push({ n: 'Fasika (Easter)', d: f });
    }
    return out.sort((p, q) => p.d < q.d ? -1 : 1).filter((h, i, A) => !i || h.d !== A[i - 1].d || h.n !== A[i - 1].n);
  }
  function vPlan() {
    const td = today(), L0 = T.filter(t => !t.vd && !t.op && (AN.shop === 'all' || t.s === +AN.shop)), P = {};
    L0.forEach(t => { const d = ymdOf(t.tin); if (d < td) P[d] = (P[d] || 0) + pcs(t); });
    const ds = Object.keys(P).sort(), ins = [];
    let h = '<h2>🗓 ' + esc(tr('Planning: busy times and prices')) + '</h2>';
    if (!ds.length || daysBetween(ds[0], td) < 28) return { h: h + '<p class="sub">' + esc(tr('About a month of tickets is needed before busy times can be predicted.')) + '</p>', ins };
    const d0 = ds[0], nDays = daysBetween(d0, td), days = []; for (let i = 0; i < nDays; i++) days.push(D8.addDays(d0, i));
    const v = d => P[d] || 0, avg = sum(days, v) / days.length || 1, et = RCAL() === 'et';
    const dom = d => et ? D8.et(d).d : +d.slice(8, 10), mo = d => et ? D8.et(d).m : +d.slice(5, 7);
    // day of the month
    const nM = et ? 30 : 31, sDom = new Array(nM + 1).fill(0), cDom = new Array(nM + 1).fill(0);
    days.forEach(d => { const k = Math.min(dom(d), nM); sDom[k] += v(d); cDom[k]++; });
    const fDom = sDom.map((s, k) => cDom[k] ? s / cDom[k] / avg : 1), domOk = nDays >= 60;
    const topDom = Array.from({ length: nM }, (_, i) => i + 1).filter(k => cDom[k]).sort((p, q) => fDom[q] - fDom[p]);
    h += '<p class="sub">' + esc(tr('Worked out from every day since')) + ' ' + esc(both(d0)) + ' (' + nDays + ' ' + esc(tr('days')) + '). ' + esc(tr('A normal day brings about')) + ' <b>' + Math.round(avg) + '</b> ' + esc(tr('pieces')) + (AN.shop === 'all' ? ' ' + esc(tr('across all shops')) : ' ' + esc(tr('at')) + ' ' + esc(shopName(+AN.shop))) + '.</p>';
    h += '<h3>' + esc(tr(et ? 'Busiest days of the Ethiopian month' : 'Busiest days of the month')) + '</h3>' +
      barChart(Array.from({ length: nM }, (_, i) => (i + 1) % 5 === 0 || i === 0 ? String(i + 1) : ''), [{ n: tr('Compared with a normal day (100 = normal)'), c: '#0E5EA8', v: Array.from({ length: nM }, (_, i) => Math.round(fDom[i + 1] * 100)) }]) +
      '<p class="sub">' + esc(tr('Busiest')) + ': ' + topDom.slice(0, 4).map(k => '<b>' + k + '</b> (' + (fDom[k] >= 1 ? '+' : '') + Math.round((fDom[k] - 1) * 100) + '%)').join(', ') + ' · ' + esc(tr('quietest')) + ': ' + topDom.slice(-3).reverse().map(k => k + ' (' + Math.round((fDom[k] - 1) * 100) + '%)').join(', ') + (domOk ? '' : ' · ' + esc(tr('Still rough: needs 2 months or more.'))) + '</p>';
    if (domOk && fDom[topDom[0]] >= 1.25) ins.push('🗓 ' + tr('Days') + ' ' + topDom.slice(0, 3).join(', ') + ' ' + tr('of each month are the busiest (up to') + ' +' + Math.round((fDom[topDom[0]] - 1) * 100) + '%). ' + tr('Plan extra workers for them.'));
    // weekday
    const sW = [0, 0, 0, 0, 0, 0, 0], cW = [0, 0, 0, 0, 0, 0, 0]; days.forEach(d => { const w = new Date(d + 'T12:00').getDay(); sW[w] += v(d); cW[w]++; });
    const fW = sW.map((s, w) => cW[w] ? s / cW[w] / avg : 1);
    // time of the year
    const MN = et ? Array.from({ length: 12 }, (_, i) => D8.etMonthName(i + 1)) : D8.MO.slice(), sMo = new Array(13).fill(0), cMo = new Array(13).fill(0);
    days.forEach(d => { const m = Math.min(mo(d), 12); sMo[m] += v(d); cMo[m]++; });
    const fMo = sMo.map((s, m) => cMo[m] ? s / cMo[m] / avg : null), seen = fMo.filter(x => x != null).length - (fMo[0] == null ? 0 : 1);
    h += '<h3>' + esc(tr('Busy times of the year')) + '</h3>' + barChart(MN.map(x => x.slice(0, 3)), [{ n: tr('Pieces a day compared with normal (100 = normal)'), c: '#C2410C', v: MN.map((_, i) => fMo[i + 1] == null ? 0 : Math.round(fMo[i + 1] * 100)) }]) +
      '<p class="sub">' + (seen < 12 ? esc(tr('So far')) + ' ' + seen + ' ' + esc(tr('of the 12 months have tickets. Months with no bar have no data yet; the picture gets clearer after a full year.')) : esc(tr('Based on a full year or more.'))) + '</p>';
    const moR = Array.from({ length: 12 }, (_, i) => i + 1).filter(m => fMo[m] != null && cMo[m] >= 20).sort((p, q) => fMo[q] - fMo[p]);
    if (moR.length >= 4 && fMo[moR[0]] >= 1.2) ins.push('📈 ' + MN[moR[0] - 1] + ' ' + tr('is the busiest month of the year so far') + ' (+' + Math.round((fMo[moR[0]] - 1) * 100) + '% ' + tr('a day') + ').');
    // holidays: how much busier the 7 days before them were
    const pastH = holidaysBetween(D8.addDays(d0, 7), D8.addDays(td, -1)), lift = {};
    pastH.forEach(x => { const w = []; for (let i = 1; i <= 7; i++) w.push(v(D8.addDays(x.d, -i))); const l = sum(w, y => y) / 7 / avg; (lift[x.n] = lift[x.n] || []).push(l); });
    const liftOf = n => lift[n] ? sum(lift[n], y => y) / lift[n].length : null;
    const nextH = holidaysBetween(td, D8.addDays(td, 120));
    h += '<h3>' + esc(tr('Coming holidays')) + '</h3><div class="sc"><table class="cmp"><tr><th>' + esc(tr('Holiday')) + '</th><th>' + esc(tr('Date')) + '</th><th>' + esc(tr('In')) + '</th><th>' + esc(tr('The week before, last time')) + '</th></tr>' +
      (nextH.length ? nextH.map(x => { const l = liftOf(x.n); return '<tr><td>' + esc(tr(x.n)) + '</td><td>' + esc(both(x.d)) + '</td><td>' + daysBetween(td, x.d) + ' ' + esc(tr('days')) + '</td><td class="' + (l != null && l >= 1.2 ? 'down' : '') + '">' + (l == null ? '<span class="sub">' + esc(tr('no data yet')) + '</span>' : (l >= 1 ? '+' : '') + Math.round((l - 1) * 100) + '%') + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="sub">' + esc(tr('No holidays in the next 4 months.')) + '</td></tr>') + '</table></div><p class="sub">' + esc(tr('Eid holidays follow the moon and are not counted.')) + '</p>';
    // forecast for the next 30 days: last 8 weeks by weekday × day of the month × holiday week
    const rec = days.filter(d => daysBetween(d, td) <= 56), bW = [0, 0, 0, 0, 0, 0, 0], nW = [0, 0, 0, 0, 0, 0, 0]; rec.forEach(d => { const w = new Date(d + 'T12:00').getDay(); bW[w] += v(d); nW[w]++; });
    const recAvg = rec.length ? sum(rec, v) / rec.length : avg, base = w => nW[w] ? bW[w] / nW[w] : recAvg * fW[w];
    const F = []; for (let i = 0; i < 30; i++) { const d = D8.addDays(td, i), w = new Date(d + 'T12:00').getDay(), hd = nextH.find(x => { const g = daysBetween(d, x.d); return g >= 1 && g <= 7; });
      const fd = domOk ? Math.max(.6, Math.min(1.8, fDom[Math.min(dom(d), nM)] || 1)) : 1, fh = hd ? Math.max(1, Math.min(2, liftOf(hd.n) || 1.15)) : 1;
      F.push({ d, w, e: base(w) * fd * fh, hd }); }
    const busy = F.filter(x => x.e >= recAvg * 1.3).sort((p, q) => q.e - p.e);
    h += '<h3>🔮 ' + esc(tr('Next 30 days: expected pieces a day')) + '</h3>' + barChart(F.map((x, i) => i % 5 === 0 ? String(dom(x.d)) : ''), [{ n: tr('Expected pieces'), c: '#127A4E', v: F.map(x => Math.round(x.e)) }]) +
      '<p class="sub">' + esc(tr('From the last 8 weeks, the day of the week, the day of the month and the week before holidays. A guide, not a promise.')) + '</p>' +
      (busy.length ? '<div class="card"><h3 style="margin-top:0">👷 ' + esc(tr('Days to plan extra workers')) + '</h3>' + busy.slice(0, 8).sort((p, q) => p.d < q.d ? -1 : 1).map(x => '<div class="list-item"><div class="grow"><b>' + esc(both(x.d)) + '</b>' + (x.hd ? '<div class="sub">' + esc(tr('before')) + ' ' + esc(tr(x.hd.n)) + '</div>' : '') + '</div><span>~' + Math.round(x.e) + ' ' + esc(tr('pcs')) + ' <b class="down">+' + Math.round((x.e / recAvg - 1) * 100) + '%</b></span></div>').join('') + '</div>' : '<p class="sub">' + esc(tr('No day in the next 30 days is expected to be much busier than normal.')) + '</p>');
    if (busy.length) { const b0 = busy[0]; ins.push('👷 ' + tr('Busiest day coming') + ': ' + both(b0.d) + ' (~' + Math.round(b0.e) + ' ' + tr('pcs') + ', +' + Math.round((b0.e / recAvg - 1) * 100) + '% ' + tr('above a normal day') + (b0.hd ? ', ' + tr('before') + ' ' + tr(b0.hd.n) : '') + ').'); }
    // is it time to raise prices?
    const win = (x, y) => { const A = L0.filter(t => { const d = ymdOf(t.tin); return d >= x && d <= y; }), out = L0.filter(t => t.tout && ymdOf(t.tout) >= x && ymdOf(t.tout) <= y), sh = AN.shop === 'all' ? null : +AN.shop;
      const p = sum(A, pcs), cost = expOf(sh, x, y) + fixedOf(sh, x, y), po = sum(out, pcs); return { p, ppp: p ? sum(A, tot) / p : 0, cpp: po ? cost / po : null }; };
    const n0 = win(D8.addDays(td, -90), D8.addDays(td, -1)), n1 = win(D8.addDays(td, -180), D8.addDays(td, -91)), enough = n1.p >= 50;
    const dem = enough ? pct(n0.p, n1.p) : null, pr = enough ? pct(n0.ppp, n1.ppp) : null, co = enough && n0.cpp && n1.cpp ? pct(n0.cpp, n1.cpp) : null;
    const stale = PR.filter(p => Date.now() - (p.t || 0) > 180 * 864e5).length, peak = busy.length ? Math.round((busy[0].e / recAvg - 1) * 100) : 0;
    const sig = []; let score = 0;
    if (dem != null) { sig.push([dem >= 10 ? '🟢' : dem <= -10 ? '🔴' : '⚪', tr('Demand (pieces), last 3 months vs the 3 before'), (dem >= 0 ? '+' : '') + dem + '%']); if (dem >= 10) score++; if (dem <= -10) score -= 2; }
    if (co != null) { sig.push([co > (pr || 0) + 3 ? '🟢' : '⚪', tr('Cost per piece'), (co >= 0 ? '+' : '') + co + '%']); if (co > (pr || 0) + 3) score++; }
    if (pr != null) sig.push(['⚪', tr('Price per piece'), (pr >= 0 ? '+' : '') + pr + '%']);
    sig.push([stale ? '🟢' : '⚪', tr('Prices not changed for 6 months or more'), String(stale)]); if (stale) score++;
    if (peak >= 30) { sig.push(['🟢', tr('Busiest day coming, above normal'), '+' + peak + '%']); score++; }
    const up = Math.max(5, Math.min(15, co != null && pr != null ? co - pr : 5));
    const verdict = !enough ? tr('About 6 months of tickets are needed to judge this well. Watch these signs for now.') : score >= 2 ? tr('A good time to raise prices, by about') + ' ' + Math.round(up) + '%. ' + tr('Raise them a week or two before the busiest days or holidays, when customers need you most.') : score <= -1 ? tr('Hold prices: demand is falling. Bring customers back first (messages, regular-customer offers).') : tr('No strong reason to raise prices now. Check again next month.');
    h += '<h3>💲 ' + esc(tr('Is it time to raise prices?')) + '</h3><div class="card">' + sig.map(x => '<div class="list-item"><span>' + x[0] + '</span><span class="grow">' + esc(x[1]) + '</span><b>' + esc(x[2]) + '</b></div>').join('') + '<p style="margin:10px 0 0"><b>' + esc(verdict) + '</b></p>' +
      (peak >= 30 || busy.length ? '<p class="sub" style="margin:6px 0 0">' + esc(tr('On the busiest days you can also use the Express charge (Prices) for customers who want their clothes fast.')) + '</p>' : '') + '</div>';
    if (enough && score >= 2) ins.push('💲 ' + tr('Signs say prices could go up by about') + ' ' + Math.round(up) + '% (' + tr('see Planning').toLowerCase() + ').');
    return { h, ins };
  }

  /* Analysis: prices month by month and a business check-up, all worked out from the tickets, expenses and monthly costs */
  function vAnalysis() {
    const k = CASH.k, [a, z] = rRange(k), [pa, pz0] = rRange(rShift(k, -1)), td = today(), partial = td >= a && td <= z, shops = shopIdx(), ks = monthsBack(k, 6);
    const pz = partial && D8.addDays(pa, daysBetween(a, td)) < pz0 ? D8.addDays(pa, daysBetween(a, td)) : pz0;
    const L0 = T.filter(t => !t.vd && !t.op), inR = (t, x, y) => { const d = ymdOf(t.tin); return d >= x && d <= y; };
    const M = (x, y) => L0.filter(t => inR(t, x, y)), cur = M(a, z), prev = M(pa, pz);
    const bill = A => sum(A, tot), pieces = A => sum(A, pcs);
    const perPc = A => { const p = pieces(A); return p ? bill(A) / p : 0; }, perTk = A => A.length ? bill(A) / A.length : 0;
    const f0 = v => money(Math.round(v)), f1 = v => money(Math.round(v * 10) / 10), pc = (x, y) => y ? Math.round(x / y * 100) : 0;
    const stat = (l, v, g, sub) => '<div class="stat"><span>' + esc(tr(l)) + '</span><b>' + v + '</b>' + (g != null ? growth(g) : '') + (sub ? '<small class="sub">' + sub + '</small>' : '') + '</div>';
    const OR = vOrders(), PL = vPlan(), ins = OR.ins.concat(PL.ins);
    let h = OR.h + PL.h + '<p class="sub">' + esc(tr('Worked out from the tickets received in this month, the money that came in, the expenses and the monthly costs.')) + (partial ? ' ' + esc(tr('This month is still running, so it is compared with the same days of last month.')) : '') + '</p>';

    /* --- 1. prices --- */
    const xpM = sum(cur, t => num(t.xp) || 0), penM = sum(cur, t => t.pen ? num(t.pen.a) || 0 : 0);
    const pp = perPc(cur), ppP = perPc(prev), pt = perTk(cur), ptP = perTk(prev);
    // each item and service actually charged, compared with the price list and with last month
    const norm = s => String(s || '').trim().toLowerCase(), listP = (n, s) => { const p = PR.find(x => x.name.toLowerCase() === n); if (!p) return null; const v = s === 'i' ? p.pi : s === 'd' ? p.pd : p.price; return v == null || v === '' ? null : num(v); };
    const itemStats = A => { const o = {}; A.forEach(t => { if (t.bulk) return; (t.it || []).forEach(i => { const n = norm(i.d); if (!n) return; const s = i.k || 'w', key = n + '|' + s, q = num(i.q) || 0; const r = o[key] || (o[key] = { n: i.d.trim(), s, q: 0, m: 0, below: 0 }); r.q += q; r.m += q * (num(i.p) || 0); const lp = listP(n, s); if (lp != null && num(i.p) < lp - 0.005) r.below += q; }); }); return o; };
    const IS = itemStats(cur), ISP = itemStats(prev), items = Object.entries(IS).map(([key, r]) => Object.assign(r, { key, avg: r.q ? r.m / r.q : 0, pavg: ISP[key] && ISP[key].q ? ISP[key].m / ISP[key].q : null, lp: listP(norm(r.n), r.s) })).sort((x, y) => y.m - x.m);
    const belowQ = sum(items, r => r.below), belowLoss = sum(items, r => r.below && r.lp != null ? r.below * r.lp - (r.m / r.q) * r.below : 0);
    h += '<h2>💲 ' + esc(tr('Prices this month')) + '</h2><div class="stats">' + stat('Average ticket', esc(f0(pt)), pct(pt, ptP)) + stat('Average price per piece', esc(f1(pp)), pct(pp, ppP)) +
      stat('Express charges', esc(f0(xpM))) + stat('Penalties', esc(f0(penM))) + (belowQ ? stat('Charged below the price list', belowQ + ' ' + esc(tr('pcs')), null, esc(tr('about')) + ' ' + esc(f0(belowLoss)) + ' ' + esc(tr('less'))) : '') + '</div>';
    h += '<h3>' + esc(tr('Average price per piece, month by month')) + '</h3>' + lineChart(ks, shops.map(i => ({ n: shopName(i), c: COL[i % COL.length], v: ks.map(m => { const [x, y] = rRange(m); return Math.round(perPc(M(x, y).filter(t => t.s === i))); }) })));
    if (items.length) h += '<h3>' + esc(tr('What each item really sold for')) + '</h3><p class="sub">' + esc(tr('Only tickets entered item by item. Red means it was sold below the price list.')) + '</p><div class="sc"><table><tr><th>' + esc(tr('Item')) + '</th><th>' + esc(tr('Pieces')) + '</th><th>' + esc(tr('Price list')) + '</th><th>' + esc(tr('Average charged')) + '</th><th>' + esc(tr('Last month')) + '</th><th>' + esc(tr('Money')) + '</th></tr>' +
      items.slice(0, 20).map(r => '<tr><td>' + U(r.n) + (r.s !== 'w' ? ' <small class="sub">' + esc(svcName(r.s)) + '</small>' : '') + '</td><td>' + r.q + '</td><td>' + (r.lp == null ? '—' : esc(money(r.lp))) + '</td><td class="' + (r.lp != null && r.avg < r.lp - 0.005 ? 'down' : '') + '">' + esc(f1(r.avg)) + '</td><td>' + (r.pavg == null ? '—' : esc(f1(r.pavg)) + ' ' + growth(pct(r.avg, r.pavg))) + '</td><td>' + esc(f0(r.m)) + '</td></tr>').join('') + '</table></div>';
    // money by service
    const svM = { w: 0, i: 0, d: 0, b: 0 }; cur.forEach(t => { if (t.bulk) { svM.b += num(t.bulk.a) || 0; return; } (t.it || []).forEach(i => { svM[i.k && svM[i.k] != null ? i.k : 'w'] += (num(i.q) || 0) * (num(i.p) || 0); }); });
    const svL = [['w', svcName('w')], ['i', svcName('i')], ['d', svcName('d')], ['b', tr('Total-only tickets')]].filter(x => svM[x[0]] > 0), svT = sum(svL, x => svM[x[0]]);
    if (svT) h += '<h3>' + esc(tr('Money by service')) + '</h3><div class="chart">' + svL.map((x, j) => '<div class="hbar"><span>' + esc(x[1]) + '</span><span class="tr"><i style="width:' + pc(svM[x[0]], svT) + '%;background:' + COL[j] + '"></i></span><span><b>' + pc(svM[x[0]], svT) + '%</b> <small class="sub">' + esc(f0(svM[x[0]])) + '</small></span></div>').join('') + '</div>';
    // price list changes made in this month
    const ch = []; PR.forEach(p => { const hs = (p.h || []).concat([{ t: p.t, p: p.price, pi: p.pi, pd: p.pd, now: 1 }]); for (let j = 1; j < hs.length; j++) { const d = ymdOf(hs[j].t); if (d < a || d > z) continue; ['p', 'pi', 'pd'].forEach((f, n) => { const o = hs[j - 1][f], v = hs[j][f]; if (v != null && v !== '' && (o == null || o === '' || num(o) !== num(v))) ch.push({ d, n: p.name, s: ['w', 'i', 'd'][n], o: o == null || o === '' ? null : num(o), v: num(v) }); }); } });
    if (ch.length) h += '<h3>' + esc(tr('Price changes this month')) + '</h3><div class="card">' + ch.sort((x, y) => x.d < y.d ? -1 : 1).map(c => '<div class="list-item"><div class="grow"><b>' + U(c.n) + '</b> · ' + esc(svcName(c.s)) + '<div class="sub">' + esc(short(c.d)) + '</div></div><span>' + (c.o == null ? esc(tr('new')) + ' → <b>' + esc(money(c.v)) + '</b>' : esc(money(c.o)) + ' → <b>' + esc(money(c.v)) + '</b> ' + growth(pct(c.v, c.o))) + '</span></div>').join('') + '</div>';
    if (pct(pp, ppP) != null && Math.abs(pct(pp, ppP)) >= 5) ins.push((pp > ppP ? '📈 ' : '📉 ') + tr('Average price per piece') + ' ' + (pp > ppP ? tr('went up') : tr('went down')) + ' ' + Math.abs(pct(pp, ppP)) + '% (' + f1(ppP) + ' → ' + f1(pp) + ').');
    if (belowQ) ins.push('⚠️ ' + belowQ + ' ' + tr('pieces were charged below the price list, about') + ' ' + f0(belowLoss) + ' ' + tr('less') + '.');

    /* --- 2. money health --- */
    const ci = cashIn(null, a, z), cip = cashIn(null, pa, pz), ex = expOf(null, a, z), fx = fixedOf(null, a, z), pr = ci - ex - fx, outP = sum(L0.filter(t => t.tout && ymdOf(t.tout) >= a && ymdOf(t.tout) <= z), pcs);
    const billed = bill(cur), paidOn = sum(cur, paid), dim = daysBetween(a, z) + 1, el = partial ? daysBetween(a, td) + 1 : dim, fc = partial && el > 2 ? ci / el * dim : null;
    const margin = ci > 0 ? Math.round(pr / ci * 100) : null, cpp = outP ? (ex + fx) / outP : null, varPc = outP ? ex / outP : 0, be = pp > varPc ? Math.ceil(fx / (pp - varPc)) : null;
    h += '<h2>🩺 ' + esc(tr('Money health')) + '</h2><div class="stats">' + stat('Profit margin', margin == null ? '—' : '<span class="' + (margin >= 0 ? 'up' : 'down') + '">' + margin + '%</span>', null, esc(tr('of the cash that came in'))) +
      stat('Collected from this month’s tickets', pc(paidOn, billed) + '%', null, esc(f0(paidOn)) + ' / ' + esc(f0(billed))) +
      (fc != null ? stat('Expected by month end', esc(f0(fc)), pct(fc, cashIn(null, pa, pz0)), esc(tr('if the pace stays the same'))) : '') +
      stat('Cost per piece handed over', cpp == null ? '—' : esc(f1(cpp)), null, esc(tr('expenses and monthly costs'))) +
      (be ? stat('Break-even', be.toLocaleString('en-US') + ' ' + esc(tr('pcs')), null, esc(tr('pieces a month to cover the monthly costs')) + (outP ? ' · ' + esc(tr('now')) + ' ' + outP : '')) : '') + '</div>';
    // unpaid money by age
    const ow = L0.filter(t => bal(t) > 0.005), age = t => daysBetween(ymdOf(t.tout || t.tin), td), B4 = [['Up to 30 days', 0, 30], ['31 to 90 days', 31, 90], ['Over 90 days', 91, 1e9]];
    const owB = B4.map(b => { const A = ow.filter(t => t.tout && age(t) >= b[1] && age(t) <= b[2]); return { l: b[0], n: A.length, v: sum(A, bal) }; }), owIn = ow.filter(t => !t.tout), owT = sum(ow, bal);
    h += '<h3>' + esc(tr('Money still owed')) + ' · ' + esc(f0(owT)) + '</h3><div class="sc"><table><tr><th>' + esc(tr('Handed over, not fully paid')) + '</th><th>' + esc(tr('Tickets')) + '</th><th>' + esc(tr('Owed')) + '</th></tr>' + owB.map(b => '<tr><td>' + esc(tr(b.l)) + '</td><td>' + b.n + '</td><td class="' + (b.l === 'Over 90 days' && b.v ? 'down' : '') + '">' + esc(f0(b.v)) + '</td></tr>').join('') +
      '<tr><td>' + esc(tr('Still in the shop (balance to collect at handover)')) + '</td><td>' + owIn.length + '</td><td>' + esc(f0(sum(owIn, bal))) + '</td></tr></table></div>';
    if (owB[2].v > 0) ins.push('⚠️ ' + f0(owB[2].v) + ' ' + tr('is owed on clothes handed over more than 90 days ago') + ' (' + owB[2].n + ' ' + tr('tickets') + ').');
    // how the money comes in, month by month
    const pm = ks.map(m => { const [x, y] = rRange(m), o = { c: 0, t: 0, b: 0 }; T.forEach(t => (t.pay || []).forEach(p => { if (p.k === 'open') return; const d = ymdOf(p.t); if (d < x || d > y) return; o[p.y === 'tele' ? 't' : p.y === 'bank' ? 'b' : 'c'] += num(p.a) || 0; })); return o; });
    h += '<h3>' + esc(tr('Cash in hand, Telebirr and banks, month by month')) + '</h3>' + lineChart(ks, [{ n: tr('Cash in hand'), c: '#127A4E', v: pm.map(o => o.c) }, { n: 'Telebirr', c: '#0E5EA8', v: pm.map(o => o.t) }, { n: tr('Bank'), c: '#7C3AED', v: pm.map(o => o.b) }]);
    if (fc != null) ins.push('🔮 ' + tr('At this pace the month will end at about') + ' ' + f0(fc) + (cashIn(null, pa, pz0) ? ' (' + tr('last month') + ' ' + f0(cashIn(null, pa, pz0)) + ')' : '') + '.');
    if (pct(ci, cip) != null) ins.push((ci >= cip ? '✅ ' : '🔻 ') + tr('Cash in is') + ' ' + (ci >= cip ? tr('up') : tr('down')) + ' ' + Math.abs(pct(ci, cip)) + '% ' + tr(partial ? 'vs the same days last month' : 'vs last month') + '.');
    if (margin != null && margin < 15) ins.push('💡 ' + tr('Profit margin is') + ' ' + margin + '%. ' + tr('Check the biggest costs under “Where the money went” in Money.'));

    /* --- 3. customers --- */
    const B = book(), first = c => ymdOf(c.first), seenIn = c => c.T.some(t => inR(t, a, z));
    const act = B.filter(seenIn), nw = act.filter(c => first(c) >= a), ret = act.length - nw.length, lost = B.filter(c => c.n >= 2 && daysBetween(ymdOf(c.last), td) > 90);
    const topC = act.map(c => ({ c, v: sum(c.T.filter(t => inR(t, a, z)), tot) })).sort((x, y) => y.v - x.v).slice(0, 8);
    h += '<h2>👥 ' + esc(tr('Customers')) + '</h2><div class="stats">' + stat('Customers this month', String(act.length)) + stat('New customers', String(nw.length)) + stat('Came back', act.length ? pc(ret, act.length) + '%' : '—', null, ret + ' ' + esc(tr('returning'))) + stat('May have stopped coming', String(lost.length), null, esc(tr('came 2+ times, not seen for 3 months'))) + '</div>';
    if (topC.length) h += '<h3>' + esc(tr('Best customers this month')) + '</h3><div class="card">' + topC.map((x, n) => '<div class="list-item"><div class="grow"><b>' + (n + 1) + '. ' + U(x.c.name || tr('No name')) + '</b><div class="sub">' + (x.c.ph ? esc(x.c.ph) + ' · ' : '') + x.c.n + ' ' + esc(tr('visits')) + '</div></div><b>' + esc(f0(x.v)) + '</b></div>').join('') + '</div>';
    if (act.length >= 10) ins.push('👥 ' + pc(ret, act.length) + '% ' + tr('of this month’s customers had come before') + '; ' + nw.length + ' ' + tr('are new') + '.');
    if (lost.length) ins.push('📞 ' + lost.length + ' ' + tr('regular customers have not come for 3 months. A message could bring them back (Tickets → Customers).'));

    /* --- 4. busy days and hours --- */
    const wd = [0, 0, 0, 0, 0, 0, 0], hr = {}; cur.forEach(t => { const d = new Date(t.tin); wd[d.getDay()] += pcs(t); const hh = d.getHours(); hr[hh] = (hr[hh] || 0) + 1; });
    const WDN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], order = [1, 2, 3, 4, 5, 6, 0];
    if (cur.length) {
      h += '<h2>📅 ' + esc(tr('Busy days and hours')) + '</h2><p class="sub">' + esc(tr('Pieces taken in on each day of the week, and tickets taken in each hour. Useful for planning workers.')) + '</p>' +
        barChart(order.map(i => tr(WDN[i]).slice(0, 3)), [{ n: tr('Pieces taken in'), c: '#0E5EA8', v: order.map(i => wd[i]) }]);
      const hrs = Object.keys(hr).map(Number).sort((x, y) => x - y), h0 = Math.max(6, hrs[0] || 7), h1 = Math.min(22, hrs[hrs.length - 1] || 20), HL = []; for (let i = h0; i <= h1; i++) HL.push(i);
      if (HL.length > 1) h += barChart(HL.map(i => window.CLOCK === 'et' ? String((i + 6) % 12 || 12) : (i % 12 || 12) + (i < 12 ? 'a' : 'p')), [{ n: tr('Tickets taken in'), c: '#C2410C', v: HL.map(i => hr[i] || 0) }]);
      const bd = order.slice().sort((x, y) => wd[y] - wd[x])[0], qd = order.slice().sort((x, y) => wd[x] - wd[y])[0];
      ins.push('📅 ' + tr(WDN[bd]) + ' ' + tr('is the busiest day') + '; ' + tr(WDN[qd]) + ' ' + tr('is the quietest') + '.');
    }

    /* --- 5. speed and quality --- */
    const sq = shops.map(i => { const A = cur.filter(t => t.s === i), back = A.filter(t => t.twash), due = back.filter(t => t.due0 || t.due), onT = due.filter(t => ymdOf(t.twash) <= (t.due0 || t.due)), rw = A.filter(t => (t.lg || []).some(e => e.a === 'returned for rewash') || t.rw), col = L0.filter(t => t.s === i && t.tout && t.twash && ymdOf(t.tout) >= a && ymdOf(t.tout) <= z);
      return { i, n: A.length, wash: back.length ? sum(back, t => (t.twash - t.tin) / 864e5) / back.length : null, on: due.length ? pc(onT.length, due.length) : null, rw: A.length ? pc(rw.length, A.length) : null, coll: col.length ? sum(col, t => Math.max(0, t.tout - t.twash) / 864e5) / col.length : null }; });
    const d1 = v => v == null ? '—' : (Math.round(v * 10) / 10) + ' ' + tr('days');
    h += '<h2>⏱ ' + esc(tr('Speed and quality')) + '</h2><div class="sc"><table><tr><th>' + esc(tr('Shop')) + '</th><th>' + esc(tr('Tickets')) + '</th><th>' + esc(tr('Days at wash')) + '</th><th>' + esc(tr('Ready on time')) + '</th><th>' + esc(tr('Sent back for rewash')) + '</th><th>' + esc(tr('Days until collected')) + '</th></tr>' +
      sq.map(x => '<tr><td>' + esc(shopName(x.i)) + '</td><td>' + x.n + '</td><td>' + esc(d1(x.wash)) + '</td><td class="' + (x.on != null && x.on < 80 ? 'down' : '') + '">' + (x.on == null ? '—' : x.on + '%') + '</td><td class="' + (x.rw != null && x.rw >= 5 ? 'down' : '') + '">' + (x.rw == null ? '—' : x.rw + '%') + '</td><td>' + esc(d1(x.coll)) + '</td></tr>').join('') + '</table></div>';
    const late = sq.filter(x => x.on != null && x.on < 80), rwHi = sq.filter(x => x.rw != null && x.rw >= 5);
    if (late.length) ins.push('⏱ ' + tr('Ready on time less than 80% of the time') + ': ' + late.map(x => shopName(x.i) + ' ' + x.on + '%').join(', ') + '.');
    if (rwHi.length) ins.push('🔁 ' + tr('Many clothes sent back for rewash') + ': ' + rwHi.map(x => shopName(x.i) + ' ' + x.rw + '%').join(', ') + '.');
    if (isAdmin() && CPT.length) { const cpIn = sum(CPT.filter(o => !o.vd), o => sum((o.pay || []).filter(p => { const d = ymdOf(p.t); return d >= a && d <= z; }), p => num(p.a) || 0)); if (cpIn) ins.push('🧶 ' + tr('Carpets brought in') + ' ' + f0(cpIn) + ' ' + tr('this month') + (ci ? ' (' + pc(cpIn, ci + cpIn) + '% ' + tr('of all money in') + ')' : '') + '.'); }

    return '<div class="card insights"><h2 style="margin-top:0">💡 ' + esc(tr('What stands out')) + '</h2>' + (ins.length ? '<ul>' + ins.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '<p class="sub">' + esc(tr('Not enough tickets in this month yet.')) + '</p>') + '</div>' + h;
  }

  /* Work: clothes handed over, clothes in the shops, the hardest-working shop, and how far ahead each shop books */
  function vWork() {
    const k = CASH.k, [a, z] = rRange(k), shops = shopIdx(), ks = monthsBack(k, 6), td = today();
    const inM = (t, x, y) => { const d = ymdOf(t.tin); return d >= x && d <= y; }, outM = (t, x, y) => { if (!t.tout) return false; const d = ymdOf(t.tout); return d >= x && d <= y; };
    const L0 = T.filter(t => !t.vd);
    let h = '<h2>' + esc(tr('Clothes handed over')) + '</h2><p class="sub">' + esc(tr('Pieces given back to customers each month.')) + '</p>' +
      lineChart(ks, shops.map(i => ({ n: shopName(i), c: COL[i % COL.length], v: ks.map(m => { const [x, y] = rRange(m); return sum(L0.filter(t => t.s === i && outM(t, x, y)), pcs); }) })), true);
    // clothes in the shops right now
    const st = shops.map(i => { const A = L0.filter(t => t.s === i && !t.tout); return { i, w: sum(A.filter(t => stt(t) === 'wash' || stt(t) === 'part'), pcs), r: sum(A.filter(t => stt(t) === 'ready'), pcs), rw: sum(A.filter(t => stt(t) === 'rewash'), pcs), o: sum(A.filter(t => isOld(t)), pcs) }; });
    const sm = Math.max(1, ...st.map(x => x.w + x.r + x.rw));
    h += '<h2>' + esc(tr('Clothes in the shops now')) + '</h2><div class="chart">' + st.map(x => '<div class="hbar"><span>' + esc(shopName(x.i)) + '</span><span class="tr" style="display:flex"><i style="width:' + (x.w / sm * 100) + '%;background:var(--warn);border-radius:0"></i><i style="width:' + (x.r / sm * 100) + '%;background:var(--ok);border-radius:0"></i><i style="width:' + (x.rw / sm * 100) + '%;background:var(--ac);border-radius:0"></i></span><b>' + (x.w + x.r + x.rw) + '</b></div>').join('') +
      '<div class="legend"><span><i style="background:var(--warn)"></i>' + esc(tr('At wash')) + '</span><span><i style="background:var(--ok)"></i>' + esc(tr('Ready')) + '</span><span><i style="background:var(--ac)"></i>' + esc(tr('Rewash')) + '</span></div>' +
      (st.some(x => x.o) ? '<p class="sub">⏳ ' + esc(tr('Waiting more than 4 months')) + ': ' + st.filter(x => x.o).map(x => esc(shopName(x.i)) + ' ' + x.o).join(' · ') + ' ' + esc(tr('pcs')) + '</p>' : '') + '</div>';
    // the hardest-working shop this month: pieces taken in plus pieces handed over
    const days = Math.max(1, daysBetween(a, td < z ? (td < a ? a : td) : z) + 1);
    const wk = shops.map(i => { const inn = L0.filter(t => t.s === i && !t.op && inM(t, a, z)), out = L0.filter(t => t.s === i && outM(t, a, z)); return { i, pin: sum(inn, pcs), pout: sum(out, pcs), tk: inn.length }; }).map(x => Object.assign(x, { score: x.pin + x.pout }));
    const wm = Math.max(1, ...wk.map(x => x.score));
    h += '<h2>' + esc(tr('Which shop is working the hardest')) + '</h2><p class="sub">' + esc(tr('Pieces taken in plus pieces handed over this month.')) + '</p><div class="chart">' +
      wk.slice().sort((x, y) => y.score - x.score).map((x, n) => '<div class="hbar"><span>' + (n === 0 && x.score ? '💪 ' : '') + esc(shopName(x.i)) + '</span><span class="tr"><i style="width:' + Math.round(x.score / wm * 100) + '%;background:' + COL[x.i % COL.length] + '"></i></span><span><b>' + x.score + '</b> <small class="sub">' + x.tk + ' ' + esc(tr('tickets')) + ' · ' + Math.round(x.score / days) + ' ' + esc(tr('a day')) + '</small></span></div>').join('') + '</div>';
    // appointments: how many days between taking clothes and the delivery date given
    const ap = shops.map(i => { const A = L0.filter(t => t.s === i && !t.op && inM(t, a, z) && (t.due0 || t.due)); const b = [0, 0, 0, 0]; let tot = 0;
      A.forEach(t => { const d = Math.max(0, daysBetween(ymdOf(t.tin), t.due0 || t.due)); tot += d; b[Math.min(3, d)]++; }); return { i, b, n: A.length, avg: A.length ? tot / A.length : 0 }; });
    const AC = ['#B3261E', '#F2B451', '#5AA8F0', '#127A4E'], AL = ['Same day', 'Next day', '2 days', '3 days or more'];
    h += '<h2>' + esc(tr('Appointments: next day or longer')) + '</h2><p class="sub">' + esc(tr('Longer appointments give the wash hub time to wash well. Same-day work is the hardest.')) + '</p><div class="chart">' +
      ap.map(x => '<div class="hbar"><span>' + esc(shopName(x.i)) + '</span><span class="tr" style="display:flex">' + (x.n ? x.b.map((v, j) => '<i style="width:' + (v / x.n * 100) + '%;background:' + AC[j] + ';border-radius:0" title="' + esc(tr(AL[j])) + ': ' + v + '"></i>').join('') : '') + '</span><span><b>' + (x.n ? (Math.round(x.avg * 10) / 10) : '—') + '</b> <small class="sub">' + esc(tr('days on average')) + '</small></span></div>').join('') +
      '<div class="legend">' + AL.map((l, j) => '<span><i style="background:' + AC[j] + '"></i>' + esc(tr(l)) + '</span>').join('') + '</div></div>' +
      '<div class="sc"><table><tr><th>' + esc(tr('Shop')) + '</th>' + AL.map(l => '<th>' + esc(tr(l)) + '</th>').join('') + '<th>' + esc(tr('Average')) + '</th></tr>' +
      ap.map(x => '<tr><td>' + esc(shopName(x.i)) + '</td>' + x.b.map(v => '<td>' + (x.n ? Math.round(v / x.n * 100) + '%' : '—') + '</td>').join('') + '<td>' + (x.n ? (Math.round(x.avg * 10) / 10) + ' ' + esc(tr('days')) : '—') + '</td></tr>').join('') + '</table></div>';
    return h;
  }

  /* Monthly costs: rent with its due date, salaries of the workers in each shop and in the wash hub, monthly bills */
  let CF = { at: 0, type: 'staff' };
  function vCosts() {
    const td = today(), [a, z] = rRange(rKey(D8.monthKey(td, RCAL())));
    const typeL = { rent: 'Rent', staff: 'Worker', bill: 'Bill' };
    const due = costsDue(10);
    let h = '<p class="sub">' + esc(tr('Rent, salaries and bills that come back every month. They are counted day by day in the profit: a worker added or removed in the middle of a month is counted only for the days worked.')) + '</p>';
    if (due.length) h += '<h2>' + esc(tr('Payments due soon')) + '</h2><div class="card">' + due.map(c => '<div class="list-item"><div class="grow"><b>' + esc(tr(c.type === 'staff' ? c.role : c.type === 'rent' ? 'Rent' : c.role)) + (c.name ? ' · ' + U(c.name) : '') + '</b> · ' + esc(shopName(c.at)) + '<div class="sub' + (c.next < td ? ' down' : '') + '">' + esc(tr(c.next < td ? 'Late since' : 'Due')) + ' ' + esc(both(c.next)) + ' · ' + esc(money(c.amt)) + '</div></div><button type="button" class="btn ok sm" data-a="cpaid" data-id="' + esc(c.id) + '">' + esc(tr('Paid')) + '</button></div>').join('') + '</div>';
    const tot = places().map(p => ({ p, v: fixedOf(p, a, z) })), tm = Math.max(1, ...tot.map(x => x.v));
    h += '<h2>' + esc(tr('This month')) + ' · ' + esc(money(sum(tot, x => x.v))) + '</h2><div class="chart">' + tot.map(x => '<div class="hbar"><span>' + esc(shopName(x.p)) + '</span><span class="tr"><i style="width:' + Math.round(x.v / tm * 100) + '%;background:' + (x.p === HUB ? 'var(--ex)' : COL[x.p % COL.length]) + '"></i></span><b>' + esc(money(x.v)) + '</b></div>').join('') + '</div>';
    // add form
    const roles = CF.type === 'staff' ? ROLES[CF.at === HUB ? 'hub' : 'shop'] : CF.type === 'bill' ? BILLS : [];
    h += '<h2>' + esc(tr('Add a monthly cost')) + '</h2><div class="card"><div class="g2"><label class="f"><span class="l">' + esc(tr('Place')) + '</span>' + placeSel('id="cf_at" data-cf="at"', CF.at) + '</label>' +
      '<label class="f"><span class="l">' + esc(tr('Kind')) + '</span><select id="cf_type" data-cf="type">' + Object.keys(typeL).map(t => '<option value="' + t + '"' + (CF.type === t ? ' selected' : '') + '>' + esc(tr(typeL[t])) + '</option>').join('') + '</select></label></div>' +
      (roles.length ? '<div class="g2"><label class="f"><span class="l">' + esc(tr(CF.type === 'staff' ? 'Job' : 'Bill')) + '</span><select id="cf_role">' + roles.map(r => '<option value="' + esc(r) + '">' + esc(tr(r)) + '</option>').join('') + '</select></label>' +
        (CF.type === 'staff' ? '<label class="f"><span class="l">' + esc(tr('Worker’s name')) + '</span><input id="cf_name" maxlength="40" autocomplete="off"></label>' : '<label class="f"><span class="l">' + esc(tr('Note (optional)')) + '</span><input id="cf_name" maxlength="40" autocomplete="off"></label>') + '</div>' : '') +
      '<div class="g2"><label class="f"><span class="l">' + esc(tr(CF.type === 'staff' ? 'Monthly salary' : 'Amount each time')) + '</span><input id="cf_amt" inputmode="decimal" autocomplete="off"></label>' +
      '<label class="f"><span class="l">' + esc(tr('Paid every')) + '</span><select id="cf_per">' + [1, 2, 3, 6, 12].map(n => '<option value="' + n + '"' + (CF.type === 'rent' && n === 1 ? ' selected' : '') + '>' + n + ' ' + esc(tr(n === 1 ? 'month' : 'months')) + '</option>').join('') + '</select></label></div>' +
      '<div class="g2">' + dateField(CF.type === 'staff' ? 'Started work on' : 'Counts from', 'id="cf_from"', a) + dateField('Next payment date', 'id="cf_next"', CF.type === 'rent' ? addMonths(a, 1) : z) + '</div>' +
      '<button type="button" class="btn wide" data-a="cadd">' + esc(tr('Add')) + '</button></div>';
    // per place
    places().forEach(p => {
      const C = CST.filter(c => !c.del && c.at === p).sort((x, y) => (x.to ? 1 : 0) - (y.to ? 1 : 0) || x.type.localeCompare(y.type));
      if (!C.length) return;
      h += '<h3>' + esc(shopName(p)) + ' · ' + esc(money(fixedOf(p, a, z))) + ' ' + esc(tr('this month')) + '</h3><div class="card">' + C.map(c => { const gone = c.to && c.to < td;
        return '<div class="list-item pr"' + (gone ? ' style="opacity:.55"' : '') + '><div class="grow"><b>' + esc(tr(c.type === 'rent' ? 'Rent' : c.role)) + (c.name ? ' · ' + U(c.name) : '') + '</b><div class="sub">' + esc(money(c.amt)) + (num(c.per) > 1 ? ' ' + esc(tr('every')) + ' ' + c.per + ' ' + esc(tr('months')) : ' ' + esc(tr('a month'))) +
          ' · ' + esc(tr('since')) + ' ' + esc(short(c.from)) + (c.to ? ' · ' + esc(tr(gone ? 'left on' : 'until')) + ' ' + esc(short(c.to)) : '') + (c.next && !gone ? ' · ' + esc(tr('next payment')) + ' ' + esc(short(c.next)) : '') + '</div></div>' +
          (gone ? '' : (c.type === 'staff' ? '<button type="button" class="btn ghost sm" data-a="craise" data-id="' + esc(c.id) + '">' + esc(tr('Change salary')) + '</button><button type="button" class="btn ghost sm" data-a="cend" data-id="' + esc(c.id) + '">' + esc(tr('Not needed')) + '</button>' : '<button type="button" class="btn ghost sm" data-a="craise" data-id="' + esc(c.id) + '">' + esc(tr('Change amount')) + '</button><button type="button" class="btn ghost sm" data-a="cend" data-id="' + esc(c.id) + '">' + esc(tr('Stop')) + '</button>')) +
          '<button type="button" class="btn ghost sm" data-a="cdel" data-id="' + esc(c.id) + '" aria-label="' + esc(tr('Remove')) + '">' + IC.x + '</button></div>'; }).join('') + '</div>';
    });
    if (!CST.length) h += '<div class="empty">' + esc(tr('No monthly costs yet. Add the rent of each shop and the workers of each shop and of the wash hub.')) + '</div>';
    return h;
  }

  function vExpenses() {
    const adm = isAdmin(), td = today(), pl = adm ? places() : [myStore()];
    let h = '<h2>' + esc(tr('Expenses')) + '</h2><div class="card"><div class="g2">' + (adm ? '<label class="f"><span class="l">' + esc(tr('Place')) + '</span>' + placeSel('id="ex_s"', 0) + '</label>' : '') +
      '<label class="f"><span class="l">' + esc(tr('Kind')) + '</span><select id="ex_c">' + EXPG.map(g => '<optgroup label="' + esc(tr(g[0])) + '">' + g[1].map(c => '<option value="' + esc(c) + '">' + esc(tr(c)) + '</option>').join('') + '</optgroup>').join('') + '</select></label>' +
      '<label class="f"><span class="l">' + esc(tr('Amount')) + '</span><input id="ex_a" inputmode="decimal" autocomplete="off"></label></div>' + dateField('Day', 'id="ex_d"', td) +
      '<label class="f"><span class="l">' + esc(tr('Note (optional)')) + '</span><input id="ex_n" maxlength="100" autocomplete="off" placeholder="' + esc(tr('e.g. 20 litres, 2 packs')) + '"></label><button type="button" class="btn wide" data-a="exadd">' + esc(tr('Add expense')) + '</button></div>';
    const recent = EXP.filter(e => !e.del && pl.indexOf(e.s) >= 0).sort((x, y) => (y.d + y.t) > (x.d + x.t) ? 1 : -1).slice(0, 15);
    if (recent.length) h += '<div class="card">' + recent.map(e => '<div class="list-item"><div class="grow"><b>' + esc(money(e.a)) + '</b> · ' + esc(tr(e.cat)) + (e.note ? ' · ' + U(e.note) : '') + '<div class="sub">' + esc(both(e.d)) + (adm ? ' · ' + esc(shopName(e.s)) : '') + ' · ' + esc(e.by || '') + '</div></div>' + (adm || e.by === AUTH.name ? '<button type="button" class="btn ghost sm" data-a="exdel" data-id="' + esc(e.id) + '" aria-label="' + esc(tr('Remove')) + '">' + IC.x + '</button>' : '') + '</div>').join('') + '</div>';
    return h;
  }

  const COL = ['#0E5EA8', '#C2410C', '#127A4E', '#7C3AED', '#B45309', '#0891B2', '#BE185D', '#4D7C0F'];
  const fmtK = v => Math.abs(v) >= 1000 ? Math.round(v / 1000) + 'k' : String(Math.round(v));
  function lineChart(ks, series, plain) {
    const all = series.flatMap(s => s.v), mx = Math.max(1, ...all), W = 640, H = 220, L0 = 58, B = 34, T0 = 12, R0 = 10, n = ks.length, x = i => L0 + i * (W - L0 - R0) / (n - 1), y = v => T0 + (H - T0 - B) * (1 - v / mx);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(series.map(z => z.n).join(', ')) + '">';
    [0, .5, 1].forEach(f => { const v = mx * f; s += '<line x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="currentColor" stroke-opacity=".12"/><text x="' + (L0 - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="17" fill="currentColor" opacity=".6">' + fmtK(v) + '</text>'; });
    ks.forEach((m, i) => { s += '<text x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="17" fill="currentColor" opacity=".7">' + esc(mShort(m)) + '</text>'; });
    series.forEach(z => { s += '<polyline fill="none" stroke="' + z.c + '" stroke-width="2.5" stroke-linejoin="round" points="' + z.v.map((v, i) => x(i) + ',' + y(v)).join(' ') + '"/>' + z.v.map((v, i) => '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="3.5" fill="' + z.c + '"><title>' + esc(z.n + ' · ' + D8.monthLabel(ks[i]) + ': ' + (plain ? v + ' ' + tr('pcs') : money(v))) + '</title></circle>').join(''); });
    return '<div class="chart">' + s + '</svg><div class="legend">' + series.map(z => '<span><i style="background:' + z.c + '"></i>' + esc(z.n) + '</span>').join('') + '</div></div>';
  }
  function barChart(labels, bars, line) {
    const vals = bars.flatMap(b => b.v).concat(line ? line.v : []), mx = Math.max(1, ...vals), mn = Math.min(0, ...vals), W = 640, H = 230, L0 = 58, B = 34, T0 = 12, R0 = 10, n = labels.length, gw = (W - L0 - R0) / n, bw = gw * .7 / bars.length;
    const y = v => T0 + (H - T0 - B) * (mx - v) / (mx - mn);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(bars.map(b => b.n).concat(line ? [line.n] : []).join(', ')) + '">';
    [mn, (mx + mn) / 2, mx].forEach(v => { s += '<line x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="currentColor" stroke-opacity=".12"/><text x="' + (L0 - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="17" fill="currentColor" opacity=".6">' + fmtK(v) + '</text>'; });
    if (mn < 0) s += '<line x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="currentColor" stroke-opacity=".4"/>';
    labels.forEach((l, i) => { const gx = L0 + i * gw + gw * .15; bars.forEach((b, j) => { const v = b.v[i], y0 = y(Math.max(0, v)), hh = Math.abs(y(v) - y(0)); s += '<rect x="' + (gx + j * bw) + '" y="' + y0 + '" width="' + (bw - 2) + '" height="' + Math.max(1, hh) + '" rx="3" fill="' + b.c + '"><title>' + esc(b.n + ' · ' + l + ': ' + money(v)) + '</title></rect>'; });
      s += '<text x="' + (L0 + i * gw + gw / 2) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="17" fill="currentColor" opacity=".7">' + esc(l) + '</text>'; });
    if (line) s += '<polyline fill="none" stroke="' + line.c + '" stroke-width="2.5" points="' + line.v.map((v, i) => (L0 + i * gw + gw / 2) + ',' + y(v)).join(' ') + '"/>' + line.v.map((v, i) => '<circle cx="' + (L0 + i * gw + gw / 2) + '" cy="' + y(v) + '" r="4" fill="' + line.c + '"><title>' + esc(line.n + ' · ' + labels[i] + ': ' + money(v)) + '</title></circle>').join('');
    return '<div class="chart">' + s + '</svg><div class="legend">' + bars.concat(line ? [line] : []).map(b => '<span><i style="background:' + b.c + '"></i>' + esc(b.n) + '</span>').join('') + '</div></div>';
  }

  /* ---------- Prices ---------- */
  function vPrices() {
    const adm = isAdmin(), old = p => Date.now() - (p.t || 0) > 180 * 864e5, pv = v => v == null || v === '' ? '' : v;
    let h = '<h1>' + esc(tr('Prices')) + '</h1><p class="sub">' + esc(tr(adm ? 'Each kind of clothes can have a price for wash and iron, iron only and dry clean. Leave a service empty if you do not offer it. Prices not changed for 6 months are marked.' : 'Set by the admin. They fill in when you pick an item and a service.')) + '</p>';
    const svIn = (id, v) => Object.keys(SVC).map(k => '<label class="f"><span class="l">' + esc(svcName(k)) + '</span><input id="' + id + k + '" inputmode="decimal" autocomplete="off" value="' + esc(pv(k === 'w' ? v.price : k === 'i' ? v.pi : v.pd)) + '"></label>').join('');
    if (adm) {
      h += '<div class="card"><h3 style="margin-top:0">' + esc(tr('Add a price')) + '</h3><label class="f"><span class="l">' + esc(tr('Item')) + '</span><input id="pr_n" maxlength="40" autocomplete="off" placeholder="' + esc(tr('e.g. Suit (2 pieces)')) + '"></label><div class="g3">' + svIn('pr_', {}) + '</div><button type="button" class="btn wide" data-a="pradd">' + esc(tr('Add price')) + '</button></div>';
      h += '<div class="card"><h3 style="margin-top:0">⚡ ' + esc(tr('Express charge')) + '</h3><p class="sub">' + esc(tr('Added to the ticket total when the customer wants the clothes faster. 0 means no extra charge.')) + '</p><div class="g2"><label class="f"><span class="l">' + esc(tr('Next morning')) + ' (+%)</span><input id="xp_n" inputmode="numeric" value="' + (num(SET.xpN) || 0) + '"></label><label class="f"><span class="l">' + esc(tr('Same day')) + ' (+%)</span><input id="xp_s" inputmode="numeric" value="' + (num(SET.xpS) || 0) + '"></label></div><button type="button" class="btn ghost wide" data-a="xpsave">' + esc(tr('Save express charge')) + '</button></div>';
    } else if (num(SET.xpN) || num(SET.xpS)) h += '<div class="note info">⚡ ' + esc(tr('Express charge')) + ': ' + esc(tr('Next morning')) + ' +' + (num(SET.xpN) || 0) + '% · ' + esc(tr('Same day')) + ' +' + (num(SET.xpS) || 0) + '%</div>';
    const row = p => '<div class="list-item pr" style="flex-wrap:wrap"><div class="grow" style="min-width:60%"><b>' + U(p.name) + '</b><div class="sub' + (old(p) ? ' price-old' : '') + '">' + (old(p) ? '⚠ ' + esc(tr('Not updated for')) + ' ' + Math.floor((Date.now() - p.t) / 864e5 / 30) + ' ' + esc(tr('months')) : esc(tr('Updated')) + ' ' + esc(short(ymdOf(p.t || Date.now())))) + (p.by ? ' · ' + esc(p.by) : '') + '</div>' +
      (Array.isArray(p.h) && p.h.length ? '<details class="sub"><summary>' + esc(tr('Earlier prices')) + '</summary>' + p.h.slice().reverse().map(x => '<div>' + esc(short(ymdOf(x.t))) + ' · ' + Object.keys(SVC).filter(k => (k === 'w' ? x.p : k === 'i' ? x.pi : x.pd) != null).map(k => esc(svcName(k)) + ' ' + esc(money(k === 'w' ? x.p : k === 'i' ? x.pi : x.pd))).join(' · ') + '</div>').join('') + '</details>' : '') + '</div>' +
      (adm ? '<div class="g3" style="width:100%">' + svIn('pp-' + p.id + '-', p) + '</div><div class="row" style="width:100%"><button type="button" class="btn sm" data-a="prsave" data-id="' + esc(p.id) + '">' + esc(tr('Save')) + '</button><button type="button" class="btn ghost sm" data-a="prdel" data-id="' + esc(p.id) + '" aria-label="' + esc(tr('Remove')) + '">' + IC.x + '</button></div>'
        : '<div class="sub" style="width:100%">' + Object.keys(SVC).filter(k => pv(k === 'w' ? p.price : k === 'i' ? p.pi : p.pd) !== '').map(k => esc(svcName(k)) + ' <b>' + esc(money(k === 'w' ? p.price : k === 'i' ? p.pi : p.pd)) + '</b>').join(' · ') + '</div>') + '</div>';
    h += PR.length ? '<div class="card">' + PR.map(row).join('') + '</div>' : '<div class="empty">' + esc(tr('No prices yet.')) + '</div>';
    return h;
  }
  /* reads the three service prices; empty = service not offered. Returns null when a typed price is wrong. */
  function readSvc(id) { const o = {}; for (const k of Object.keys(SVC)) { const v = ($('#' + CSS.escape(id + k)) || {}).value; const x = String(v == null ? '' : v).trim(); if (x === '') { o[k] = null; continue; } const n = num(x); if (!(n >= 0)) return null; o[k] = r2(n); } return o; }

  /* ---------- Carpets: a separate service the owner fills in, with home pickup and delivery ---------- */
  const CPS = { booked: 'To pick up', in: 'Received', wash: 'Washing', dry: 'Drying', ready: 'Ready', out: 'Out for delivery', done: 'Delivered' };
  const cpTot = o => r2(sum(o.lines || [], l => num(l.a) || 0) + (o.pick && o.pick.home ? num(o.pick.fee) || 0 : 0) + (o.del && o.del.home ? num(o.del.fee) || 0 : 0));
  const cpPaid = o => sum(o.pay || [], p => num(p.a) || 0);
  const cpBal = o => r2(cpTot(o) - cpPaid(o));
  const cpArea = o => r2(sum(o.lines || [], l => (num(l.w) || 0) * (num(l.l) || 0)));
  const cpSt = o => o.vd ? 'void' : o.st || 'in';
  const cpDoneLabel = o => o.del && o.del.home ? 'Delivered' : 'Collected';
  /* the next step of an order */
  function cpNext(o) {
    const s = cpSt(o);
    if (s === 'booked') return ['in', 'Picked up / received'];
    if (s === 'in') return ['wash', 'Start washing'];
    if (s === 'wash') return ['dry', 'Washed, now drying'];
    if (s === 'dry') return ['ready', 'Dry and ready'];
    if (s === 'ready') return o.del && o.del.home ? ['out', 'Out for delivery'] : ['done', 'Collected by the customer'];
    if (s === 'out') return ['done', 'Delivered'];
    return null;
  }
  const CP = { f: 'active', q: '', form: null };
  const cpNo = () => String(Math.max(0, ...CPT.map(o => nv(o.no) || 0)) + 1);
  function cpBlank() { return { c: '', ph: '', addr: '', loc: '', rate: num(SET.cpRate) || '', pickHome: true, pickDate: today(), pickFee: num(SET.cpPick) || 0, lines: [{ d: '', w: '', l: '', a: '' }], delHome: true, delDate: addDays(today(), 3), delFee: num(SET.cpDel) || 0, pre: '', nt: '' }; }
  function vCarpet() {
    if (!isAdmin()) return '<div class="empty">' + esc(tr('Only the owner can open this.')) + '</div>';
    if (CP.form) return vCarpetForm();
    const td = today(), A = CPT.filter(o => !o.vd), act = A.filter(o => cpSt(o) !== 'done');
    const trips = act.filter(o => (cpSt(o) === 'booked' && o.pick && o.pick.date <= td) || ((cpSt(o) === 'ready' || cpSt(o) === 'out') && o.del && o.del.home && o.del.date <= td)).sort((a, b) => (a.pick && cpSt(a) === 'booked' ? a.pick.date : a.del.date) < (b.pick && cpSt(b) === 'booked' ? b.pick.date : b.del.date) ? -1 : 1);
    const mk = D8.monthKey(td, 'et'), mr = D8.monthRange(mk), inM = sum(A, o => sum(o.pay || [], p => { const d = ymdOf(p.t); return d >= mr[0] && d <= mr[1] ? num(p.a) || 0 : 0; }));
    let h = '<div class="row" style="justify-content:space-between"><h1 style="margin:6px 0">🧶 ' + esc(tr('Carpets')) + '</h1><button type="button" class="btn sm" data-a="cpnew">+ ' + esc(tr('New carpet order')) + '</button></div>' +
      '<div class="stats"><div class="stat"><span>' + esc(tr('Active orders')) + '</span><b>' + act.length + '</b></div><div class="stat"><span>' + esc(tr('To pick up')) + '</span><b>' + act.filter(o => cpSt(o) === 'booked').length + '</b></div><div class="stat"><span>' + esc(tr('Ready')) + '</span><b>' + act.filter(o => cpSt(o) === 'ready' || cpSt(o) === 'out').length + '</b></div><div class="stat"><span>' + esc(tr('Owed')) + '</span><b class="down">' + esc(money(sum(A, o => Math.max(0, cpBal(o))))) + '</b></div><div class="stat"><span>' + esc(tr('Money in this month')) + '</span><b class="up">' + esc(money(inM)) + '</b></div></div>';
    h += '<div class="card"><h3 style="margin-top:0">🚚 ' + esc(tr('Trips for today')) + ' (' + trips.length + ')</h3>' + (trips.length ? trips.map(o => { const pk = cpSt(o) === 'booked', d = pk ? o.pick.date : o.del.date;
      return '<div class="list-item" style="flex-wrap:wrap"><div class="grow"><b>' + (pk ? '⬆ ' + esc(tr('Pick up')) : '⬇ ' + esc(tr('Deliver'))) + ' · C' + esc(o.no) + ' · ' + U(o.c || tr('No name')) + '</b><div class="sub' + (d < td ? ' down' : '') + '">' + (d < td ? '⚠ ' + esc(tr('late since')) + ' ' : '') + esc(both(d)) + (o.addr ? ' · ' + U(o.addr) : '') + (o.loc ? ' · ' + U(o.loc) : '') + (!pk && cpBal(o) > 0.005 ? ' · ' + esc(tr('collect')) + ' ' + esc(money(cpBal(o))) : '') + '</div></div>' +
        '<div class="row">' + (o.ph ? '<a class="btn ghost sm" href="tel:' + esc(String(o.ph).replace(/[^\d+]/g, '')) + '">📞</a>' : '') + (o.addr ? '<a class="btn ghost sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.addr) + '">🗺</a>' : '') + '<button type="button" class="btn ok sm" data-a="cpstep" data-id="' + esc(o.id) + '">' + esc(tr(pk ? 'Picked up' : 'Delivered')) + '</button></div></div>'; }).join('') : '<p class="sub">' + esc(tr('No pickups or deliveries due today.')) + '</p>') + '</div>';
    h += '<input id="cpq" type="search" autocomplete="off"' + fBox('cpq') + ' value="' + esc(CP.q) + '">' + fTabs('cpq') +
      '<div class="chips" role="group" style="margin-top:8px">' + [['active', 'Active'], ['booked', 'To pick up'], ['hub', 'At the wash hub'], ['ready', 'Ready'], ['out', 'Out for delivery'], ['done', 'Delivered'], ['owed', 'Owes money'], ['void', 'Cancelled'], ['all', 'All']].map(c => '<button type="button" data-a="cpf" data-v="' + c[0] + '" aria-pressed="' + (CP.f === c[0]) + '">' + esc(tr(c[1])) + '</button>').join('') + '</div><div id="cplist">' + cpRows() + '</div>';
    return h;
  }
  function cpRows() {
    const q = nmNorm(CP.q), f = CP.f;
    const L0 = CPT.filter(o => { const s = cpSt(o);
      if (f === 'void') { if (s !== 'void') return false; } else if (s === 'void' && f !== 'all') return false;
      if (f === 'active' && s === 'done') return false; if (f === 'booked' && s !== 'booked') return false; if (f === 'hub' && ['in', 'wash', 'dry'].indexOf(s) < 0) return false;
      if (f === 'ready' && s !== 'ready') return false; if (f === 'out' && s !== 'out') return false; if (f === 'done' && s !== 'done') return false; if (f === 'owed' && !(cpBal(o) > 0.005)) return false;
      return true; }).sort((a, b) => b.tin - a.tin);
    if (q) { const r = find3(CP.q, L0, o => [o.c, o.ph, o.addr, o.loc, 'c' + o.no, o.no].some(x => nmNorm(x).indexOf(q) >= 0), o => [cpTot(o), cpBal(o)], o => o.c);
      return ['hit', 'near'].map(k => r[k].length ? (k === 'hit' ? '' : secHead(r[k].length)) + r[k].slice(0, 100).map(cpCard).join('') : '').join('') || '<div class="empty">' + esc(tr('No carpet orders here.')) + '</div>'; }
    return L0.length ? L0.slice(0, 150).map(cpCard).join('') : '<div class="empty">' + esc(tr('No carpet orders here.')) + '</div>';
  }
  function cpCard(o) {
    const s = cpSt(o), nx = cpNext(o), b = cpBal(o), open = CP.open === o.id;
    const lines = (o.lines || []).map(l => (l.d ? l.d : tr('Carpet')) + (num(l.w) && num(l.l) ? ' ' + l.w + '×' + l.l + ' m' : '') + ' · ' + money(num(l.a) || 0)).join(', ');
    let acts = '';
    if (s !== 'void') {
      if (nx) acts += '<button type="button" class="btn ok sm" data-a="cpstep" data-id="' + esc(o.id) + '">' + esc(tr(nx[1])) + '</button>';
      if (b > 0.005) acts += '<button type="button" class="btn sm" data-a="cppay" data-id="' + esc(o.id) + '">' + esc(tr('Take payment')) + '</button>';
      if (o.ph) acts += '<button type="button" class="btn ghost sm" data-a="cpmsg" data-id="' + esc(o.id) + '">' + IC.msg + esc(tr('Message')) + '</button>';
      acts += '<button type="button" class="btn ghost sm" data-a="cpedit" data-id="' + esc(o.id) + '">' + esc(tr('Edit')) + '</button>';
      if (s !== 'booked' && s !== 'in') acts += '<button type="button" class="btn ghost sm" data-a="cpback" data-id="' + esc(o.id) + '">' + esc(tr('Step back')) + '</button>';
      acts += '<button type="button" class="btn ghost sm" data-a="cpvoid" data-id="' + esc(o.id) + '">' + esc(tr('Cancel order')) + '</button>';
    } else acts += '<button type="button" class="btn ghost sm" data-a="cpunvoid" data-id="' + esc(o.id) + '">' + esc(tr('Restore')) + '</button>';
    const panel = open ? '<div class="panel" data-pk="cp:' + esc(o.id) + '"><label class="f"><span class="l">' + esc(tr('Amount')) + '</span><input id="cpamt" inputmode="decimal" value="' + (b > 0 ? b : 0) + '"></label>' + pmSel('cpp', '', '') + '<div class="row" style="margin-top:10px"><button type="button" class="btn ok sm" data-a="cppaygo" data-id="' + esc(o.id) + '">' + esc(tr('Confirm payment')) + '</button><button type="button" class="btn ghost sm" data-a="cppayx">' + esc(tr('Cancel')) + '</button></div></div>' : '';
    const steps = ['booked', 'in', 'wash', 'dry', 'ready'].concat(o.del && o.del.home ? ['out', 'done'] : ['done']).filter(k => k !== 'booked' || (o.pick && o.pick.home));
    return '<article class="tk cp ' + (s === 'done' ? 'out' : s === 'void' ? 'void' : s === 'ready' ? 'ready' : 'wash') + '"><div class="hd"><div class="grow"><span class="no">C' + esc(o.no) + '</span> ' + U(o.c || tr('No name')) + '</div><span class="tag t-' + (s === 'done' ? 'out' : s === 'void' ? 'void' : s === 'ready' || s === 'out' ? 'ready' : 'wash') + '">' + esc(tr(s === 'void' ? 'Cancelled' : s === 'done' ? cpDoneLabel(o) : CPS[s])) + '</span></div>' +
      (s !== 'void' ? '<div class="cpsteps">' + steps.map(k => '<i class="' + (steps.indexOf(k) < steps.indexOf(s) ? 'ok' : k === s ? 'now' : '') + '" title="' + esc(tr(k === 'done' ? cpDoneLabel(o) : CPS[k])) + '"></i>').join('') + '</div>' : '') +
      '<div class="meta">' + (o.ph ? '<a href="tel:' + esc(String(o.ph).replace(/[^\d+]/g, '')) + '">' + esc(o.ph) + '</a> · ' : '') + (o.addr ? U(o.addr) + ' · ' : '') + (o.lines || []).length + ' ' + esc(tr('carpets')) + (cpArea(o) ? ' · ' + cpArea(o) + ' m²' : '') + ' · ' + esc(tr('in')) + ' ' + esc(short(ymdOf(o.tin))) + '</div>' +
      '<div class="its">' + U(lines) + '</div>' +
      '<div class="meta">' + (o.pick && o.pick.home ? '⬆ ' + esc(tr('Home pickup')) + ' ' + esc(short(o.pick.date)) + (num(o.pick.fee) ? ' · ' + esc(money(o.pick.fee)) : '') + (o.pick.done ? ' ✓' : '') : '⬆ ' + esc(tr('Brought by the customer'))) + ' · ' +
        (o.del && o.del.home ? '⬇ ' + esc(tr('Home delivery')) + ' ' + esc(short(o.del.date)) + (num(o.del.fee) ? ' · ' + esc(money(o.del.fee)) : '') + (o.del.done ? ' ✓' : '') : '⬇ ' + esc(tr('Customer collects')) + (o.del && o.del.date ? ' ' + esc(short(o.del.date)) : '')) + '</div>' +
      (o.nt ? '<div class="ntx">📝 ' + U(o.nt) + '</div>' : '') +
      '<div class="money"><b>' + esc(money(cpTot(o))) + '</b>' + (cpPaid(o) ? '<span class="sub">· ' + esc(tr('paid')) + ' ' + esc(money(cpPaid(o))) + '</span>' : '') + '<span class="paid-' + (b <= 0.005 ? 'full' : cpPaid(o) ? 'part' : 'none') + '">' + (b <= 0.005 ? '✓ ' + esc(tr('Paid')) : esc(tr(cpPaid(o) ? 'Owes' : 'Not paid')) + ' ' + esc(money(b))) + '</span></div>' +
      (Array.isArray(o.lg) && o.lg.length ? '<details><summary>' + esc(tr('History')) + '</summary>' + o.lg.slice().reverse().map(e => '<div>' + esc(short(ymdOf(e.t))) + ' ' + D8.time(e.t) + ' · ' + esc(tr(e.a)) + (e.v ? ' · ' + U(e.v) : '') + '</div>').join('') + '</details>' : '') +
      panel + (open ? '' : '<div class="acts">' + acts + '</div>') + '</article>';
  }
  function vCarpetForm() {
    const F2 = CP.form, ed = !!F2.id, rate = num(F2.rate) || 0;
    const ln = F2.lines.map((l, i) => '<div class="cpline"><input data-cl="' + i + '" data-cf2="d" maxlength="40" placeholder="' + esc(tr('Carpet (e.g. living room, red)')) + '" aria-label="' + esc(tr('Carpet')) + '" value="' + esc(l.d) + '"><input data-cl="' + i + '" data-cf2="w" inputmode="decimal" placeholder="' + esc(tr('Width m')) + '" aria-label="' + esc(tr('Width m')) + '" value="' + esc(l.w) + '"><input data-cl="' + i + '" data-cf2="l" inputmode="decimal" placeholder="' + esc(tr('Length m')) + '" aria-label="' + esc(tr('Length m')) + '" value="' + esc(l.l) + '"><input data-cl="' + i + '" data-cf2="a" inputmode="decimal" placeholder="' + esc(tr('Price')) + '" aria-label="' + esc(tr('Price')) + '" value="' + esc(l.a) + '"><button type="button" data-a="cprm" data-v="' + i + '" aria-label="' + esc(tr('Remove')) + '">' + IC.x + '</button></div>').join('');
    return '<h1>🧶 ' + esc(tr(ed ? 'Edit carpet order' : 'New carpet order')) + (ed ? ' C' + esc(F2.no) : '') + '</h1><div class="card">' +
      '<div class="g2"><label class="f"><span class="l">' + esc(tr('Customer')) + '</span><input data-cp="c" maxlength="60" autocomplete="off" autocapitalize="words" enterkeyhint="next" value="' + esc(F2.c) + '"></label><label class="f"><span class="l">' + esc(tr('Phone')) + '</span><input data-cp="ph" type="tel" inputmode="tel" maxlength="20" autocomplete="off" placeholder="09…" value="' + esc(F2.ph) + '"></label></div><div class="sug" id="cpSug" hidden></div>' +
      '<label class="f"><span class="l">' + esc(tr('Address (area, street, house)')) + '</span><input data-cp="addr" maxlength="120" autocomplete="off" value="' + esc(F2.addr) + '"></label>' +
      '<label class="f"><span class="l">' + esc(tr('Directions for the driver (optional)')) + '</span><input data-cp="loc" maxlength="120" autocomplete="off" placeholder="' + esc(tr('e.g. behind the school, blue gate')) + '" value="' + esc(F2.loc) + '"></label>' +
      '<h3>⬆ ' + esc(tr('Pickup')) + '</h3><div class="seg" role="group"><button type="button" data-a="cpo" data-k="pickHome" data-v="1" aria-pressed="' + !!F2.pickHome + '">' + esc(tr('We pick up from home')) + '</button><button type="button" data-a="cpo" data-k="pickHome" data-v="" aria-pressed="' + !F2.pickHome + '">' + esc(tr('Customer brings it')) + '</button></div>' +
      (F2.pickHome ? '<div class="g2">' + dateField('Pickup date', 'data-cp="pickDate"', F2.pickDate) + '<label class="f"><span class="l">' + esc(tr('Pickup fee')) + '</span><input data-cp="pickFee" inputmode="decimal" value="' + esc(F2.pickFee) + '"></label></div>' : '') +
      '<h3>' + esc(tr('Carpets')) + '</h3><label class="f"><span class="l">' + esc(tr('Price per square meter')) + '</span><input data-cp="rate" inputmode="decimal" value="' + esc(F2.rate) + '"><small>' + esc(tr('With width and length the price is worked out. Without a size, type the price.')) + '</small></label>' +
      '<div class="cplhd sub"><span>' + esc(tr('Carpet')) + '</span><span>' + esc(tr('Width m')) + '</span><span>' + esc(tr('Length m')) + '</span><span>' + esc(tr('Price')) + '</span><span></span></div>' + ln +
      '<button class="btn ghost sm" type="button" data-a="cpadd" style="margin-top:8px">+ ' + esc(tr('Add carpet')) + '</button>' +
      '<h3>⬇ ' + esc(tr('Delivery')) + '</h3><div class="seg" role="group"><button type="button" data-a="cpo" data-k="delHome" data-v="1" aria-pressed="' + !!F2.delHome + '">' + esc(tr('We deliver to home')) + '</button><button type="button" data-a="cpo" data-k="delHome" data-v="" aria-pressed="' + !F2.delHome + '">' + esc(tr('Customer collects')) + '</button></div>' +
      '<div class="g2">' + dateField(F2.delHome ? 'Delivery date' : 'Ready on', 'data-cp="delDate"', F2.delDate) + (F2.delHome ? '<label class="f"><span class="l">' + esc(tr('Delivery fee')) + '</span><input data-cp="delFee" inputmode="decimal" value="' + esc(F2.delFee) + '"></label>' : '') + '</div>' +
      '<label class="f"><span class="l">' + esc(tr('Note (optional)')) + '</span><textarea data-cp="nt" maxlength="200" rows="2" placeholder="' + esc(tr('e.g. wool, stain in the middle, fringe needs care')) + '">' + esc(F2.nt) + '</textarea></label>' +
      (ed ? '' : '<label class="f"><span class="l">' + esc(tr('Paid now (optional)')) + '</span><input data-cp="pre" inputmode="decimal" value="' + esc(F2.pre) + '"></label>' + pmSel('cpf', F2.py, F2.pb)) +
      '<p class="big-total" id="cptot">' + esc(cpFormTotText()) + '</p><button type="button" class="btn wide" data-a="cpsave">' + esc(tr(ed ? 'Save changes' : 'Save carpet order')) + '</button><button type="button" class="btn ghost wide" data-a="cpcancel">' + esc(tr('Cancel')) + '</button></div>' +
      '<div class="card"><h3 style="margin-top:0">' + esc(tr('Usual carpet prices')) + '</h3><p class="sub">' + esc(tr('Filled in for each new order. You can change them on any order.')) + '</p><div class="g3"><label class="f"><span class="l">' + esc(tr('Per m²')) + '</span><input id="cps_r" inputmode="decimal" value="' + esc(num(SET.cpRate) || '') + '"></label><label class="f"><span class="l">' + esc(tr('Pickup fee')) + '</span><input id="cps_p" inputmode="decimal" value="' + esc(num(SET.cpPick) || 0) + '"></label><label class="f"><span class="l">' + esc(tr('Delivery fee')) + '</span><input id="cps_d" inputmode="decimal" value="' + esc(num(SET.cpDel) || 0) + '"></label></div><button type="button" class="btn ghost wide" data-a="cpsetsave">' + esc(tr('Save usual prices')) + '</button></div>';
  }
  function cpFormObj() {
    const F2 = CP.form;
    const lines = F2.lines.map(l => ({ d: String(l.d || '').trim().slice(0, 40), w: num(l.w) > 0 ? r2(num(l.w)) : '', l: num(l.l) > 0 ? r2(num(l.l)) : '', a: num(l.a) })).filter(l => l.d || l.a > 0 || (l.w && l.l));
    return { lines, pick: { home: !!F2.pickHome, date: F2.pickHome ? F2.pickDate : '', fee: F2.pickHome ? r2(num(F2.pickFee) || 0) : 0 }, del: { home: !!F2.delHome, date: F2.delDate, fee: F2.delHome ? r2(num(F2.delFee) || 0) : 0 } };
  }
  function cpFormTotText() { const x = cpFormObj(), n = x.lines.length, area = cpArea(x); return tr('Total') + ' ' + money(cpTot(x)) + ' · ' + n + ' ' + tr('carpets') + (area ? ' · ' + area + ' m²' : ''); }
  function cpLineAuto(i) { const F2 = CP.form, l = F2.lines[i], w = num(l.w), ll = num(l.l), rate = num(F2.rate); if (w > 0 && ll > 0 && rate > 0 && !l.man) { l.a = String(r2(w * ll * rate)); const e = $('[data-cl="' + i + '"][data-cf2=a]'); if (e) e.value = l.a; } }
  function cpSave() {
    const F2 = CP.form, x = cpFormObj(), es = [];
    if (!F2.c.trim() && !F2.ph.trim()) es.push('Write the customer name or phone.');
    const pd = String(F2.ph || '').replace(/\D/g, ''); if (F2.ph.trim() && (pd.length < 9 || pd.length > 13)) es.push('The phone number looks wrong.');
    if ((F2.pickHome || F2.delHome) && !F2.addr.trim()) es.push('Write the address for pickup or delivery.');
    if (F2.pickHome && !/^\d{4}-\d\d-\d\d$/.test(F2.pickDate || '')) es.push('Pick the pickup date.');
    if (!x.lines.length) es.push('Add at least one carpet.');
    if (x.lines.some(l => !(l.a >= 0) || !Number.isFinite(l.a))) es.push('Each carpet needs a price (or width, length and the price per m²).');
    if (!/^\d{4}-\d\d-\d\d$/.test(F2.delDate || '')) es.push(F2.delHome ? 'Pick the delivery date.' : 'Pick the ready date.');
    if (!(x.pick.fee >= 0) || !(x.del.fee >= 0)) es.push('Fees cannot be negative.');
    const total = cpTot(x), pre = num(F2.pre) || 0; if (pre < 0 || pre > total + 0.005) es.push('The amount paid is more than the total.');
    if (es.length) return toast(tr(es[0]), 3800);
    const now = Date.now(), base = { c: F2.c.trim().slice(0, 60), ph: F2.ph.trim(), addr: F2.addr.trim().slice(0, 120), loc: F2.loc.trim().slice(0, 120), rate: num(F2.rate) || 0, nt: F2.nt.trim().slice(0, 200) };
    if (F2.id) {
      const o = CPT.find(y => y.id === F2.id); if (!o) return; const c = JSON.parse(JSON.stringify(o));
      if (total < cpPaid(c) - 0.005) return toast(tr('The new total is less than what was already paid.'));
      Object.assign(c, base, { lines: x.lines, pick: Object.assign({}, c.pick || {}, x.pick, { done: c.pick && c.pick.done }), del: Object.assign({}, c.del || {}, x.del, { done: c.del && c.del.done }) });
      if (!x.pick.home && c.st === 'booked') c.st = 'in';
      lg(c, 'edited'); put('carpet', c.id, c, null); CP.form = null; toast(tr('Carpet order saved')); return render();
    }
    const o = Object.assign({ id: 'cp' + now.toString(36) + Math.random().toString(36).slice(2, 5), no: cpNo(), tin: now, by: AUTH.name, st: x.pick.home ? 'booked' : 'in', pay: [] }, base, { lines: x.lines, pick: x.pick, del: x.del });
    if (pre) o.pay.push(Object.assign({ t: now, a: r2(pre), by: AUTH.name }, pmRead('cpf')));
    lg(o, x.pick.home ? 'booked for pickup' : 'received'); put('carpet', o.id, o, null); CP.form = null; CP.f = 'active'; toast(tr('Carpet order saved') + ' · C' + o.no); render(); window.scrollTo(0, 0);
  }
  function cpMsgText(o, kind, lang) {
    const am = lang === 'am', b = cpBal(o), name = o.c || '', m = n => (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }) + (SET.cur ? ' ' + (am && /^birr$/i.test(SET.cur) ? 'ብር' : SET.cur) : '');
    const due = o.del && o.del.date ? (am ? D8.etText(o.del.date, true) : both(o.del.date, true)) : '';
    if (am) {
      if (kind === 'pick') return 'ሰላም ' + name + '፣ ምንጣፍዎን ለመውሰድ ' + (o.pick && o.pick.date ? D8.etText(o.pick.date, true) + ' ' : '') + 'እንመጣለን። ትዕዛዝ C' + o.no + '።';
      if (kind === 'ready') return 'ሰላም ' + name + '፣ ምንጣፍዎ (ትዕዛዝ C' + o.no + ') ታጥቦ ዝግጁ ነው።' + (o.del && o.del.home ? ' ' + due + ' እናደርሳለን።' : '') + (b > 0 ? ' ቀሪ ክፍያ፦ ' + m(b) + '።' : '') + ' እናመሰግናለን!';
      if (kind === 'out') return 'ሰላም ' + name + '፣ ምንጣፍዎ (ትዕዛዝ C' + o.no + ') አሁን በመንገድ ላይ ነው።' + (b > 0 ? ' ቀሪ ክፍያ፦ ' + m(b) + '።' : '');
      return 'ሰላም ' + name + '፣ ምንጣፍዎን (ትዕዛዝ C' + o.no + ') ተቀብለናል። ' + (due ? 'የሚደርስበት ቀን፦ ' + due + '።' : '');
    }
    if (kind === 'pick') return 'Hello ' + name + ', we will come to pick up your carpet' + (o.pick && o.pick.date ? ' on ' + both(o.pick.date, true) : '') + '. Order C' + o.no + '.';
    if (kind === 'ready') return 'Hello ' + name + ', your carpet (order C' + o.no + ') is washed and ready.' + (o.del && o.del.home ? ' We will deliver it on ' + due + '.' : '') + (b > 0 ? ' Balance: ' + m(b) + '.' : '') + ' Thank you!';
    if (kind === 'out') return 'Hello ' + name + ', your carpet (order C' + o.no + ') is on its way now.' + (b > 0 ? ' Balance: ' + m(b) + '.' : '');
    return 'Hello ' + name + ', we received your carpet (order C' + o.no + ').' + (due ? ' Ready on ' + due + '.' : '');
  }
  function vCpMsgSheet(o) {
    const s = cpSt(o), kind = sheet.kind || (s === 'booked' ? 'pick' : s === 'ready' ? 'ready' : s === 'out' ? 'out' : 'got'), lang = sheet.lang || PREF.msgLang, txt = cpMsgText(o, kind, lang), ph = intlPhone(o.ph);
    return '<div class="hd"><h2>' + esc(tr('Message the customer')) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div><p class="sub">' + esc(o.c || '') + ' · ' + esc(o.ph) + '</p>' +
      '<div class="seg" role="group" style="margin-top:8px">' + [['pick', 'Pickup'], ['got', 'Received'], ['ready', 'Ready'], ['out', 'On the way']].map(k => '<button type="button" data-a="mkind" data-v="' + k[0] + '" aria-pressed="' + (kind === k[0]) + '">' + esc(tr(k[1])) + '</button>').join('') + '</div>' +
      '<div class="seg" role="group" style="margin-top:8px" data-notr><button type="button" data-a="mlang" data-v="am" aria-pressed="' + (lang === 'am') + '">አማርኛ</button><button type="button" data-a="mlang" data-v="en" aria-pressed="' + (lang === 'en') + '">English</button></div>' +
      '<textarea id="mtxt" rows="4" style="margin-top:10px" data-notr>' + esc(txt) + '</textarea>' +
      '<div class="g3" style="margin-top:10px"><a class="btn" id="mSms" href="sms:+' + ph + '?body=' + encodeURIComponent(txt) + '">SMS</a><a class="btn ghost" id="mWa" target="_blank" rel="noopener" href="https://wa.me/' + ph + '?text=' + encodeURIComponent(txt) + '">WhatsApp</a><a class="btn ghost" id="mTg" target="_blank" rel="noopener" href="https://t.me/share/url?url=%20&text=' + encodeURIComponent(txt) + '">Telegram</a></div>';
  }
  function cpAct(a, o) {
    const c = JSON.parse(JSON.stringify(o)), now = Date.now(), done = m => { put('carpet', c.id, c, null); CP.open = null; if (m) toast(m); render(); };
    if (a === 'cpstep') { const nx = cpNext(c); if (!nx) return; if (c.st === 'booked' && c.pick) c.pick.done = now; if (nx[0] === 'done' && c.del && c.del.home) c.del.done = now; if (nx[0] === 'done') c.tout = now; c.st = nx[0]; lg(c, nx[1]); return done(tr(nx[1]) + ' · C' + c.no); }
    if (a === 'cpback') { const order = ['booked', 'in', 'wash', 'dry', 'ready', 'out', 'done'], i = order.indexOf(cpSt(c)); let p = order[i - 1]; if (p === 'out' && !(c.del && c.del.home)) p = 'ready'; if (p === 'booked' && !(c.pick && c.pick.home)) return; if (cpSt(c) === 'done') { delete c.tout; if (c.del) delete c.del.done; } if (p === 'booked' && c.pick) delete c.pick.done; c.st = p; lg(c, 'step back', tr(CPS[p])); return done(); }
    if (a === 'cppaygo') { const x = num($('#cpamt').value); if (!(x > 0) || x > cpBal(c) + 0.005) return toast(tr('The amount must be above 0 and not more than what is owed.')); (c.pay = c.pay || []).push(Object.assign({ t: now, a: r2(x), by: AUTH.name }, pmRead('cpp'))); lg(c, 'payment', money(x)); return done(tr('Payment recorded') + ' · ' + money(x)); }
    if (a === 'cpvoid') { const r = prompt(tr('Why cancel this order? (required)')); if (r == null) return; if (!r.trim()) return toast(tr('A reason is needed.')); c.vd = { t: now, r: r.trim().slice(0, 100), by: AUTH.name }; lg(c, 'cancelled', c.vd.r); return done(tr('Order cancelled')); }
    if (a === 'cpunvoid') { delete c.vd; lg(c, 'restored'); return done(); }
  }

  /* ---------- More (settings) ---------- */
  function vMore() {
    const adm = isAdmin();
    let h = '<h1>' + esc(tr('More')) + '</h1><button type="button" class="btn ghost wide" data-a="gotothemes" style="margin:0 0 10px">🎨 ' + esc(tr('Themes')) + ' · ' + esc(tr(LXT.T[LXT.now()].n)) + '</button>';
    if (isWash()) h += '<div class="card"><h3 style="margin-top:0">' + esc(tr('Who is working on this phone?')) + '</h3><p class="sub">' + esc(tr('The name is written beside everything ticked on this phone.')) + '</p><div class="row"><input id="wname" maxlength="30" value="' + esc(PREF.wname || '') + '" aria-label="' + esc(tr('Name')) + '"><button type="button" class="btn" data-a="wname">' + esc(tr('Save')) + '</button></div></div>';
    if (adm) h += limCard() + washSet();
    if (adm) h += '<button type="button" class="btn ghost wide" data-a="gotoprices" style="margin-bottom:10px">' + IC.price + esc(tr('Prices')) + (PR.filter(p => Date.now() - (p.t || 0) > 180 * 864e5).length ? ' · ⚠ ' + PR.filter(p => Date.now() - (p.t || 0) > 180 * 864e5).length + ' ' + esc(tr('not updated')) : '') + '</button>';
    if (adm) {
      h += '<div class="card"><h3 style="margin-top:0">' + esc(tr('Shops: names and PINs')) + '</h3><p class="sub">' + esc(tr('To rename a shop, change its name here and tap Save. The new name shows on every phone.')) + '</p><label class="f"><span class="l">' + esc(tr('Shops in use')) + '</span><select id="st_n">' + [1, 2, 3, 4, 5, 6, 7, 8].map(n => '<option' + (n === SET.n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
        SET.stores.map((n, i) => '<div class="g2" style="align-items:end"' + (i >= SET.n ? ' hidden' : '') + '><label class="f"><span class="l">' + esc(tr('Shop')) + ' ' + (i + 1) + '</span><input id="st_' + i + '" maxlength="40" value="' + esc(n) + '"></label><label class="f"><span class="l">' + esc(tr('New PIN for this shop')) + '</span><input id="sp_' + i + '" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="' + esc(tr('leave empty to keep')) + '"></label></div>').join('') +
        '<label class="f"><span class="l">' + esc(tr('Name of the central washing place')) + '</span><input id="st_hub" maxlength="40" value="' + esc(SET.hub) + '"></label>' +
        '<div class="g2"><label class="f"><span class="l">' + esc(tr('Currency')) + '</span><input id="st_cur" maxlength="8" value="' + esc(SET.cur) + '"></label><label class="f"><span class="l">' + esc(tr('Usual days until ready')) + '</span><input id="st_dd" inputmode="numeric" value="' + SET.dd + '"></label></div>' +
        '<div class="g2"><label class="f"><span class="l">' + esc(tr('Flag a missing number after (days)')) + '</span><input id="st_gap" inputmode="numeric" value="' + SET.gapDays + '"></label><label class="f"><span class="l">' + esc(tr('Uncollected penalty after (days)')) + '</span><input id="st_old" inputmode="numeric" value="' + SET.oldDays + '"></label></div>' +
        '<button type="button" class="btn wide" data-a="savesettings">' + esc(tr('Save shops and settings')) + '</button></div>';
    }
    { const o = LXT.o, cur = LXT.now(), sw = id => '<button type="button" class="thb" data-a="thset" data-v="' + id + '" aria-pressed="' + (o.t === id) + '"><span class="thp" style="' + LXT.swatch(id) + '"><i></i><i></i><u></u></span>' + esc(tr(LXT.T[id].n)) + '</button>';
      const grp = g => '<div class="ths">' + Object.keys(LXT.T).filter(k => LXT.T[k].g === g).map(sw).join('') + '</div>', two = (a, on, x, y) => '<div class="seg" role="group"><button type="button" data-a="' + a + '" data-v="0" aria-pressed="' + !on + '">' + esc(tr(x)) + '</button><button type="button" data-a="' + a + '" data-v="1" aria-pressed="' + !!on + '">' + esc(tr(y)) + '</button></div>';
      h += '<div class="card" id="themes"><h3 style="margin-top:0">🎨 ' + esc(tr('Themes')) + '</h3><p class="sub">' + esc(tr('Only for this phone. Standard is the look you know.')) + '</p><h3>' + esc(tr('Colours')) + '</h3>' + grp('c') + '<h3>' + esc(tr('Holidays')) + '</h3>' + grp('h') +
        '<p class="sub" style="margin:8px 0 6px">' + esc(tr('Dress up for each holiday by itself')) + (o.hol && cur !== o.t ? ' · <b>' + esc(tr(LXT.T[cur].n)) + '</b>' : '') + '</p>' + two('thhol', o.hol, 'No', 'Yes') + '<p class="sub">' + esc(tr('Eid follows the moon, so choose it yourself.')) + '</p>' +
        '<h3>' + esc(tr('Look')) + '</h3>' + two('thglass', o.glass, 'Solid', 'Liquid glass') + '<h3>' + esc(tr('Background')) + '</h3><div class="chips wrap">' + LXT.BGS.map(x => '<button type="button" data-a="thbg" data-v="' + x[0] + '" aria-pressed="' + (o.bg === x[0]) + '">' + esc(tr(x[1])) + '</button>').join('') + '</div><input type="file" id="thphoto" accept="image/*" hidden></div>'; }
    h += '<div class="card"><h3 style="margin-top:0">' + esc(tr('Signed in as')) + ' ' + esc(isAdmin() ? tr('Admin') : isWash() ? AUTH.name : shopName(myStore())) + '</h3><p class="sub">' + esc(tr('Version')) + ' ' + VERSION + '</p>' +
      '<label class="f"><span class="l">' + esc(tr('Show dates first in')) + '</span></label><div class="seg" role="group"><button type="button" data-a="calset" data-v="eu" aria-pressed="' + (PREF.cal === 'eu') + '">' + esc(tr('European calendar')) + '</button><button type="button" data-a="calset" data-v="et" aria-pressed="' + (PREF.cal === 'et') + '">' + esc(tr('Ethiopian calendar')) + '</button></div>' +
      '<label class="f"><span class="l">' + esc(tr('Clock')) + '</span></label><div class="seg" role="group"><button type="button" data-a="clkset" data-v="et" aria-pressed="' + (window.CLOCK === 'et') + '">' + esc(tr('Ethiopian')) + ' · 3:00</button><button type="button" data-a="clkset" data-v="eu" aria-pressed="' + (window.CLOCK !== 'et') + '">' + esc(tr('European')) + ' · 09:00</button></div>' +
      '<p class="sub">' + esc(tr('Today')) + ': ' + esc(both(today(), true)) + '</p>' +
      '<label class="f"><span class="l">🖨 ' + esc(tr('Printing on this phone')) + '</span></label><div class="seg" role="group"><button type="button" data-a="prset" data-v="on" aria-pressed="' + !PREF.noPrint + '">' + esc(tr('Show print buttons')) + '</button><button type="button" data-a="prset" data-v="off" aria-pressed="' + !!PREF.noPrint + '">' + esc(tr('No printer: hide them')) + '</button></div><p class="sub">' + esc(tr('Printing is never required. Tickets are saved the same way either way.')) + '</p>' +
      '<label class="f"><span class="l">' + esc(tr('Change my PIN')) + '</span><input id="mypin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="' + esc(tr('New PIN, 4 to 8 digits')) + '"></label><button type="button" class="btn ghost wide" data-a="mypin">' + esc(tr('Change PIN')) + '</button>' +
      (isWash() ? '' : '<button type="button" class="btn ghost wide" data-a="backup">' + IC.dl + esc(tr('Save a backup file')) + '</button>' +
      '<label class="f"><span class="l">' + esc(tr('Bring in a file from the old app')) + '</span><input type="file" id="oldfile" accept=".json,.txt,application/json"><small>' + esc(tr('A backup or a “Send to admin” file. Tickets are merged; nothing is lost.')) + '</small></label>') +
      '<button type="button" class="btn ghost wide" data-a="signout">' + esc(tr('Sign out')) + '</button></div>';
    if (adm) {

      h += '<div class="card" id="tgcard"><h3 style="margin-top:0">' + esc(tr('Telegram: evening report')) + '</h3><p class="sub">' + esc(tr('Every day the owner gets each shop’s cash in, tickets in and out, expenses, what is owed, clothes waiting over 4 months, and the carpets.')) + '</p><div id="tgstate" class="sub">' + esc(TGS) + '</div><div id="tgtime">' + tgTime() + '</div>' +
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
  /* When the report is sent. The server keeps the time (Ethiopian local time, HH:MM) and sends the report by itself. */
  let TGT = '', TGS = '…';
  const tgClock = v => hhmm(Date.parse(today() + 'T' + v + ':00'));
  const tgTime = () => !TGT ? '' : '<div class="when open" style="margin-top:10px"><p style="margin:0 0 6px">🕒 ' + esc(tr('The report is sent every day at')) + ' <b>' + esc(tgClock(TGT)) + '</b>' + (window.CLOCK === 'et' ? ' <span class="sub">(' + TGT + ')</span>' : '') + '</p>' + timeBox('Send the report at', 'tg', 'tg', (WH.tg && WH.tg.tg) || TGT) +
    '<p class="sub" style="margin:8px 0">' + esc(tr('It counts everything up to that moment. If it is sent between midnight and 6 AM, it is about the day before.')) + '</p><button type="button" class="btn wide" data-a="tgtimeset">' + esc(tr('Save the time')) + '</button></div>';
  async function tgState() { const e = $('#tgstate'); if (!e) return; try { const r = await rpc('lx_tg_status', { p_user: AUTH.user, p_pin: AUTH.pin }); if (r && r.ok && r.time && (r.time !== TGT || !$('#tgtime .when'))) { TGT = r.time; const x = $('#tgtime'); if (x) x.innerHTML = tgTime(); } e.textContent = r && r.ok ? (r.linked ? '✅ ' + tr('Linked. Reports are on.') : r.token ? tr('Token saved. Send the bot a message, then tap Link.') : tr('Not set up.')) : tr('Could not check (no internet?).'); } catch (x) { e.textContent = tr('Could not check (no internet?).'); } TGS = e.textContent; }

  /* ---------- Sheet (search, message) ---------- */
  let lastSheet = '';
  function renderSheet() { keepPanel(renderSheet0); }
  function renderSheet0() {
    const el = $('#sheet');
    if (!sheet) { lastSheet = ''; el.hidden = true; el.innerHTML = ''; document.body.style.overflow = ''; return; }
    let h = '';
    if (sheet.k === 'msg') { const t = T.find(x => x.id === sheet.id); if (!t) { sheet = null; return renderSheet(); } h = vMsgSheet(t); }
    if (sheet.k === 'tk') { const t = T.find(x => x.id === sheet.id); if (!t) { sheet = null; return renderSheet(); } h = '<div class="hd"><h2>#' + esc(t.no) + ' · ' + esc(shopName(t.s)) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div>' + navHtml() + probBox(t) + card(t, 1); }
    if (sheet.k === 'gap') { const x = qFind(sheet.id, sheet.s); if (!x || x.st === 'ok') { sheet = null; return renderSheet(); } h = '<div class="hd"><h2>' + (x.jump ? '' : '#') + esc(x.no) + ' · ' + esc(shopName(x.s)) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div>' + navHtml() + vGap(x); }
    if (sheet.k === 'wtk') { const t = T.find(x => x.id === sheet.id); if (!t) { sheet = null; return renderSheet(); } h = vWtk(t); }
    if (sheet.k === 'wnew') h = vWnew();
    if (sheet.k === 'wth') { const g = threads().find(x => x.id === sheet.id); if (!g) { sheet = null; return renderSheet(); } h = vWth(g); setTimeout(wFill, 0); }
    if (sheet.k === 'rc') { const t = T.find(x => x.id === sheet.id); if (!t || !t.rc) { sheet = null; return renderSheet(); } h = vRcSheet(t); setTimeout(() => fillRcSheet(t), 0); }
    if (sheet.k === 'cpmsg') { const o = CPT.find(x => x.id === sheet.id); if (!o) { sheet = null; return renderSheet(); } h = vCpMsgSheet(o); }
    if (sheet.k === 'cust') { const c = book().find(x => x.key === sheet.v); if (!c) { sheet = null; return renderSheet(); } h = vCustSheet(c); }
    if (sheet.k === 'print') { const t = T.find(x => x.id === sheet.id); if (!t) { sheet = null; return renderSheet(); } h = vPrintSheet(t); }
    if (sheet.k === 'chk') { if (!CHK) { sheet = null; return renderSheet(); } h = chkSheet(); }
    if (sheet.k === 'chkview') { const r = (CHKS() || []).find(x => x.id === sheet.id); if (!r) { sheet = null; return renderSheet(); } h = chkView(r); }
    if (sheet.k === 'search') h = '<div class="hd"><h2>' + esc(tr('Search')) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div><input id="gq" type="search" autocomplete="off"' + fBox('gq') + ' value="' + esc(sheet.q || '') + '">' + fTabs('gq') + cbTabs('gsshop') + '<div id="gres"></div>';
    const sk = sheet.k + ':' + (sheet.id || sheet.v || ''), same = sk === lastSheet, sy = same && el.firstElementChild ? el.firstElementChild.scrollTop : 0; lastSheet = sk;
    el.innerHTML = '<div class="in' + (same ? ' still' : '') + '" role="dialog" aria-modal="true">' + h + '</div>'; el.hidden = false; if (sy) el.firstElementChild.scrollTop = sy; document.body.style.overflow = 'hidden';
    if (sheet.k === 'search') { const i = $('#gq'); i.focus(); gsearch(); }
  }
  function gsearch() {
    const q = ($('#gq') || {}).value || '', el = $('#gres'); if (!el) return;
    const qq = q.trim(); if (!qq) { el.innerHTML = '<p class="sub">' + esc(tr(FM === 'price' ? 'Type the full price or the amount still owed.' : 'Type a name, a ticket number or a phone number.')) + '</p>'; return; }
    const keep = Object.assign({}, L); Object.assign(L, { q: qq, st: 'all', s: 'all', d1: '', d2: '', pay: '', sp: '' }); const o = filtered(); Object.assign(L, keep);
    const sh = cbShop(), here = t => myStore() != null || sh === 'all' || t.s === +sh, more = o.hit.concat(o.near).filter(t => !here(t)).length;
    const row = t => '<button type="button" class="list-item" data-a="gopen" data-id="' + esc(t.id) + '" style="width:100%;background:none;border:0;border-bottom:1px solid var(--line);text-align:left;cursor:pointer"><span class="grow"><b>#' + esc(t.no) + '</b> · ' + (t.c ? U(t.c) : esc(tr('No name'))) + '<span class="sub" style="display:block">' + esc(shopName(t.s)) + ' · ' + esc(short(ymdOf(t.tin))) + ' · ' + esc(money(tot(t))) + (bal(t) > 0.005 ? ' · <span class="down">' + esc(tr('owes')) + ' ' + esc(money(bal(t))) + '</span>' : '') + '</span></span><span class="tag t-' + stt(t) + '">' + esc(tr(LB[stt(t)])) + '</span></button>';
    const html = ['hit', 'near'].map(k => { const R = o[k].filter(here); return R.length ? (k === 'hit' ? '' : secHead(R.length)) + R.slice(0, 30).map(row).join('') + (R.length > 30 ? '<p class="sub">' + esc(tr('Showing the first')) + ' 30</p>' : '') : ''; }).join('');
    el.innerHTML = html || '<div class="empty">' + esc(tr('No ticket matches this search.')) + '</div>';
    if (more) el.innerHTML += '<button type="button" class="btn ghost wide" style="margin-top:10px" data-a="gsshop" data-v="all">' + esc(tr('In other shops')) + ': ' + more + '</button>';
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
    F = blank(); tab = isWash() ? 'wash' : 'new'; render(); toast(tr('Welcome') + ', ' + r.name);
    Sync.run();
  }

  /* ---------------- names and items to tap while typing ----------------
     One low row right under the box, inside the page: it never covers the box or the keyboard. */
  function sugShow(id, html) { const e = $('#' + id); if (!e) return; e.innerHTML = html; e.hidden = !html; e.scrollLeft = 0; if (html) kbSee(); }
  function sugNames(id, q) {
    const n = nmNorm(q); if (!n) return sugShow(id, '');
    const cp = id === 'cpSug', R = book(cp ? null : F.s).filter(c => c.name && nmNorm(c.name) !== '' && nmNorm(c.name).split(' ').some((w, i, W) => W.slice(i).join(' ').indexOf(n) === 0)).sort((a, b) => b.last - a.last);
    if (R.length === 1 && nmNorm(R[0].name) === n) return sugShow(id, '');
    sugShow(id, R.slice(0, 8).map(c => '<button type="button" data-a="sugname" data-v="' + esc(c.key) + '" data-to="' + id + '"><b>' + U(c.name) + '</b>' + '<small>' + [c.ph ? esc(c.ph) : '', cp ? esc(shopName(c.s)) : c.owed > 0.005 ? esc(tr('owes')) + ' ' + esc(money(c.owed)) : c.open ? c.open + ' ' + esc(tr('not collected')) : c.ph ? '' : c.n + ' ' + esc(tr(c.n === 1 ? 'ticket' : 'tickets'))].filter(Boolean).join(' · ') + '</small></button>').join(''));
  }
  function sugItems(i, q) {
    const n = String(q || '').trim().toLowerCase(), R = PR.filter(p => !n || p.name.toLowerCase().split(/\s+/).some(w => w.indexOf(n) === 0) || p.name.toLowerCase().indexOf(n) === 0);
    if (R.length === 1 && R[0].name.toLowerCase() === n) return sugShow('itSug' + i, '');
    sugShow('itSug' + i, R.slice(0, 14).map(p => { const v = priceOf(p.name, F.it[i].k); return '<button type="button" data-a="sugitem" data-v="' + esc(p.name) + '" data-i="' + i + '"><b>' + esc(p.name) + '</b>' + (v != null ? '<small>' + esc(money(v)) + '</small>' : '') + '</button>'; }).join(''));
  }
  // tapping a choice keeps the keyboard open
  document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.sug')) e.preventDefault(); });
  document.addEventListener('focusin', e => {
    const t = e.target, d = t.dataset || {};
    if (d.f === 'd' && F.it[+d.i]) { $$('[id^=itSug]').forEach(x => { if (x.id !== 'itSug' + d.i) x.hidden = true; }); sugItems(+d.i, t.value); }
    // a number that is already filled in is replaced by what is typed (typing 2 over 1 gives 2, not 12)
    if (d.f === 'q' || ['pamt', 'cpamt', 'pq'].indexOf(t.id) >= 0) setTimeout(() => { try { t.select(); } catch (x) { /* not a text box */ } }, 0);
  });

  /* ---------------- the phone's keyboard ----------------
     While it is open the bottom menu is put away, so there is more room to see the form. When it closes the screen gets
     taller; near the end of a page the browser would then pull everything down. Spare room at the end of the page stops
     that jump, and it goes away again as the page is scrolled up. */
  const KB = { base: {}, open: false, room: 0, tm: 0 };
  const vh = () => Math.round(window.visualViewport ? window.visualViewport.height * window.visualViewport.scale : window.innerHeight);
  const typing = () => { const f = document.activeElement; return !!f && (f.tagName === 'TEXTAREA' || (f.tagName === 'INPUT' && !/^(date|time|checkbox|radio|file|hidden|button)$/.test(f.type))); };
  function kbRoom(px) { KB.room = Math.max(0, Math.round(px)); document.documentElement.style.setProperty('--room', KB.room + 'px'); }
  function kbCheck() {
    const w = window.innerWidth, h = vh(); if (!KB.base[w] || h > KB.base[w]) { KB.base[w] = h; document.documentElement.style.setProperty('--fullh', h + 'px'); }
    const k = KB.base[w] - h, open = k > 140 && (typing() || KB.open);
    if (open) { KB.open = true; document.body.classList.add('kb'); if (KB.room < k) kbRoom(k); clearTimeout(KB.see); KB.see = setTimeout(kbSee, 60); }
    else if (KB.open) { KB.open = false; document.body.classList.remove('kb'); kbTrim(); }
  }
  // the box being typed in, and the row of choices under it, stay above the keyboard
  function kbSee() {
    if (!KB.open || !typing()) return; const f = document.activeElement; if (!f.closest('#app')) return;
    const g = $$('.sug').find(x => !x.hidden), r = f.getBoundingClientRect(), top = ($('#top').getBoundingClientRect().bottom || 0) + 8;
    const end = Math.max(r.bottom, g ? g.getBoundingClientRect().bottom : 0) + 10, over = end - window.innerHeight;
    if (over > 0) window.scrollBy(0, Math.min(over, r.top - top)); else if (r.top < top) window.scrollBy(0, r.top - top);
  }
  // keep only the spare room that is still on the screen
  function kbTrim() { if (KB.open || !KB.room) return; const need = window.scrollY + window.innerHeight - (document.documentElement.scrollHeight - KB.room); if (need < KB.room) kbRoom(need); }
  window.addEventListener('resize', kbCheck);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', kbCheck);
  window.addEventListener('scroll', () => { clearTimeout(KB.tm); KB.tm = setTimeout(kbTrim, 120); }, { passive: true });
  kbCheck(); document.documentElement.style.setProperty('--fullh', KB.base[window.innerWidth] + 'px');

  /* ---------------- events ---------------- */
  document.addEventListener('input', e => {
    const t = e.target, d = t.dataset;
    if (d.wd) { WD[d.wd] = t.value; return; }
    if (t.id === 'wsq') { WZ.q = t.value; const e = $('#wlist'); if (e) e.innerHTML = wAtRows(); return; }
    if (t.id === 'wurg') { WD.ug = t.checked; return; }
    if (t.id === 'wday') { if (/^\d{4}-/.test(t.value)) { WZ.day = t.value; render(); } return; }
    if (d.lf && LF) { const o = LF.a; LF[d.lf] = t.value; if (d.lf === 'a' && t.value && (LF.z === o || LF.z < t.value)) LF.z = t.value; if (d.lf === 'a') { render(); return; } }
    if (d.k && !d.w) { if (d.k === 'due') F.dueA = false; F[d.k] = d.k === 's' ? +t.value : t.value; if (d.k === 'no') { F.noAuto = false; noHint(); } if (d.k === 's') { F.noAuto = true; render(); return; }
      if (d.k === 'ph' && !F.eid && hasPh(t.value) && !F.c.trim()) { const p = phNorm(t.value), r = book(F.s).find(c => phNorm(c.ph) === p); if (r && r.name) { F.c = r.name; const ci = $('[data-k=c]'); if (ci) ci.value = F.c; } }
      if (d.k === 'c') sugNames('cnSug', t.value);
      if (d.k === 'c' || d.k === 'ph') hintDraw();
      updTotal(); }
    else if (d.f) { const i = +d.i; F.it[i][d.f] = t.value; if (d.f === 'd') sugItems(i, t.value); if (d.f === 'd' || d.f === 'k') { const p = priceOf(F.it[i].d, F.it[i].k), known = PR.some(x => x.name.toLowerCase() === String(F.it[i].d || '').trim().toLowerCase()); if (p != null || (known && d.f === 'k')) { F.it[i].p = p == null ? '' : p; const pi = $('[data-i="' + i + '"][data-f=p]'); if (pi) pi.value = F.it[i].p; } if (known && p == null) toast(tr('No price for this service. Type the price.')); } updTotal(); }
    else if (t.id === 'lq') { L.q = t.value; renderListBody(); }
    else if (d.cp && CP.form) { CP.form[d.cp] = t.value; if (d.cp === 'c') sugNames('cpSug', t.value); if (d.cp === 'rate') CP.form.lines.forEach((_, i) => cpLineAuto(i)); const e2 = $('#cptot'); if (e2) e2.textContent = cpFormTotText(); }
    else if (d.cf2 && CP.form) { const i = +d.cl, l = CP.form.lines[i]; if (!l) return; l[d.cf2] = t.value; if (d.cf2 === 'a') l.man = t.value.trim() !== ''; if (d.cf2 === 'w' || d.cf2 === 'l') cpLineAuto(i); const e2 = $('#cptot'); if (e2) e2.textContent = cpFormTotText(); }
    else if (t.id === 'cpq') { CP.q = t.value; const e2 = $('#cplist'); if (e2) e2.innerHTML = cpRows(); }
    else if (t.id === 'cq') { CB.q = t.value; CB.n = 60; const B = $('#clist'); if (B) B.innerHTML = custRows(custList()); }
    else if (t.id === 'gq') { if (sheet) sheet.q = t.value; gsearch(); }
    else if (d.l) { L[d.l] = t.value; renderListBody(); }
    else if (t.id === 'mtxt') { const v = t.value, ph = intlPhone((T.find(x => x.id === sheet.id) || CPT.find(x => x.id === sheet.id) || {}).ph); $('#mSms').href = 'sms:+' + ph + '?body=' + encodeURIComponent(v); $('#mWa').href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(v); $('#mTg').href = 'https://t.me/share/url?url=%20&text=' + encodeURIComponent(v); }
    if (d.et) { const x = t.closest('[data-ett]'), g = k => x.querySelector('[data-et=' + k + ']'), hs = g('h'); // the Ethiopian clock box
      if (d.et === 'p') { const i = Math.max(0, hs.selectedIndex); hs.innerHTML = (t.value === 'm' || t.value === 'e' ? [12, 1, 2, 3, 4, 5] : [6, 7, 8, 9, 10, 11]).map(n => '<option value="' + n + '">' + n + '</option>').join(''); hs.selectedIndex = i; }
      const hi = x.querySelector('[data-w]'); hi.value = etTo24(+hs.value, +g('m').value, g('p').value); hi.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (d.w) { const w = WH[d.k] = WH[d.k] || { edit: 1 }; w[d.w] = t.value; if (d.w === 'mode') { if (sheet && sheet.k === 'tk') renderSheet(); else render(); return; } }
    if (t.type === 'date') { const l = t.closest('label') || t.parentNode, s = l && l.querySelector('[data-et-for]'); if (s) s.innerHTML = dateHtml(t.value); const y = l && l.querySelector('[data-lim]'); if (y) { const o = JSON.parse(y.dataset.lim); y.innerHTML = limNote(t.value, o.s, o.ex); } }
    if (d.pmb !== undefined) { const x = t.closest('[data-pmx]'); if (x) pmPut(x.dataset.pmx, 'bank', t.value); }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'thphoto') { const f = t.files && t.files[0]; if (f) LXT.setPhoto(f).then(ok => { if (!ok) toast(tr('This photo could not be used. Try another one.')); render(); }); }
    else if (t.dataset && t.dataset.cf) { CF[t.dataset.cf] = t.dataset.cf === 'at' ? +t.value : t.value; render(); }
    else if (t.id === 'st_n') { $$('[id^=st_]').forEach(() => {}); const n = +t.value; SET.stores.forEach((_, i) => { const r = $('#st_' + i); if (r) r.closest('.g2').hidden = i >= n; }); }
    else if (t.id === 'oldfile' && t.files && t.files[0]) { const r = new FileReader(); r.onload = () => importOld(r.result); r.readAsText(t.files[0]); t.value = ''; }
    else if (t.id === 'lmore') L.more = t.open;
  });
  document.addEventListener('toggle', e => { const d = e.target; if (!d.classList || !d.classList.contains('shopbox')) return; if (d.dataset.shop != null) { if (SFILT === 'all') STK.openA[+d.dataset.shop] = d.open; } else if (d.dataset.box === 'q') STK.q[d.dataset.c] = d.open; }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'chkno') { const bb = $('[data-a=chkfind]'); if (bb) bb.click(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'lpin') login(); if (e.key === 'Escape' && sheet) { sheet = null; renderSheet(); } });
  document.addEventListener('click', async e => {
    if (e.target.id === 'langBtn' || e.target.closest('#langBtn') || e.target.id === 'langBtn2') { I18N.toggle(); return render(); }
    if (e.target.closest('#srchBtn')) { FM = 'name'; sheet = { k: 'search', q: '' }; return renderSheet(); }
    if (e.target.closest('#sync')) { if (Sync.state === 'auth') { pick = AUTH.user; AUTH = null; LS.del('lx_auth'); Sync.state = 'idle'; render(); const lp = $('#lpin'); if (lp) lp.focus(); return; } Sync.run(true); return; }
    if (e.target.id === 'sheet') { if (sheet && sheet.k === 'tk') { L.open = null; L.panel = ''; } sheet = null; return renderSheet(); }
    const nb = e.target.closest('[data-tab]'); if (nb) { FM = 'name'; tab = nb.dataset.tab; L.open = null; if (tab === 'new' && F.eid) F = blank(); render(); window.scrollTo(0, 0); $('#app').focus({ preventScroll: true }); if (tab === 'more' && isAdmin()) tgState(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, v = b.dataset.v, t = b.dataset.id ? T.find(x => x.id === b.dataset.id) : null;
    if (a[0] === 'w' && await washAct(a, v, b)) return;
    switch (a) {
      case 'pick': pick = v; $$('[data-a=pick]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v)); $('#lpin').focus(); return;
      case 'login': return login();
      case 'kind': F.kind = v; return render();
      case 'mode': F.mode = v; if (v === 'count' && !F.bq) { const q = sum(F.it, i => num(i.q) || 0), s = sum(F.it, i => (num(i.q) || 0) * (num(i.p) || 0)); if (s) { F.bq = String(q); F.ba = String(s); } } return render();
      case 'sv': F.sv = v; F.dueA = !v; F.due = v === 'same' ? today() : v === 'next' ? addDays(today(), 1) : addDays(today(), SET.dd); return render();
      case 'star': F.star = !F.star; return render();
      case 'addrow': F.it.push({ d: '', q: 1, p: '', k: (F.it[F.it.length - 1] || {}).k || 'w' }); render(); { const r = $$('[data-f=d]'); if (r.length) r[r.length - 1].focus(); } return;
      case 'rmrow': F.it.splice(+b.dataset.i, 1); if (!F.it.length) F.it.push({ d: '', q: 1, p: '' }); return render();
      case 'dstep': { const inp = b.parentNode.querySelector('input[type=date]'); if (!inp) return; const base = /^\d{4}-\d\d-\d\d$/.test(inp.value) ? inp.value : today(); const nx = addDays(base, +v); if ((inp.max && nx > inp.max) || (inp.min && nx < inp.min)) return; inp.value = nx; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); return; }
      case 'sugname': { const c = book().find(x => x.key === v); if (!c) return; const cp = b.dataset.to === 'cpSug', o = cp ? CP.form : F, at = cp ? 'data-cp' : 'data-k'; if (!o) return;
        const ci = $('[' + at + '=c]'), pi = $('[' + at + '=ph]'); sugShow(b.dataset.to, ''); if (c.ph) { o.ph = c.ph; if (pi) pi.value = c.ph; } o.c = c.name; if (ci) { ci.value = c.name; ci.dispatchEvent(new Event('input', { bubbles: true })); } sugShow(b.dataset.to, '');
        const nx = !c.ph ? pi : cp ? $('[data-cp=addr]') : F.mode === 'count' ? $('[data-k=bq]') : $('[data-f=d]'); if (nx) nx.focus(); return; }
      case 'sugitem': { const i = +b.dataset.i, di = $('[data-i="' + i + '"][data-f=d]'); if (!di) return; di.value = v; di.dispatchEvent(new Event('input', { bubbles: true })); sugShow('itSug' + i, ''); const q = $('[data-i="' + i + '"][data-f=q]'); if (q) q.focus(); return; }
      case 'dq': { e.preventDefault(); const inp = b.closest('label').querySelector('input[type=date]'); inp.value = addDays(today(), +v); inp.dispatchEvent(new Event('input', { bubbles: true })); return; }
      case 'limpick': { e.preventDefault(); const inp = b.closest('label').querySelector('input[type=date]'); inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); return; }
      case 'limnew': LF = limBlank(v); tab = 'more'; render(); { const c = $('.limf'); if (c) c.scrollIntoView({ block: 'start' }); } return;
      case 'limedit': { const r = lims().find(x => x.id === v); if (!r) return; LF = { id: r.id, a: r.a, z: r.z, m: r.n ? 'max' : 'no', n: r.n ? String(r.n) : '', s: String(r.s), why: r.why || '' }; render(); const c = $('.limf'); if (c) c.scrollIntoView({ block: 'start' }); return; }
      case 'limdel': { const r = lims().find(x => x.id === v); if (!r || !confirm(tr('Remove this limit?') + '\n' + limDays(r))) return; if (LF && LF.id === v) LF = null; limPut(lims().filter(x => x.id !== v)); toast(tr('Removed')); return render(); }
      case 'limset': LF[b.dataset.k] = v; if (v === 'no' && LF.s === 'each') LF.s = 'all'; return render();
      case 'limhol': LF.a = LF.z = v; LF.why = tr(b.dataset.n); return render();
      case 'limcan': LF = null; return render();
      case 'limsave': return limSave();
      case 'limday': tab = 'cal'; CM.k = D8.monthKey(v, PREF.cal); CM.sel = v; render(); window.scrollTo(0, 0); return;
      case 'pm': { const id = b.closest('[data-pmx]').dataset.pmx, bi = $('#' + id + 'b'); return pmPut(id, v === 'cash' || v === 'tele' ? v : 'bank', v === 'cbe' ? 'CBE' : v === 'bank' ? (bi && bi.value !== 'CBE' ? bi.value : 'BOA') : ''); }
      case 'save': return saveTicketForm();
      case 'prset': PREF.noPrint = v === 'off'; LS.set('lx_pref', PREF); toast(tr('Saved')); return render();
      case 'rcscan': RCFOR = 'form'; rcInput.click(); return;
      case 'rcrm': F.rc = null; return render();
      case 'rcadd': if (!t) return; RCFOR = t.id; rcInput.click(); return;
      case 'rcview': if (!t) return; L.open = null; sheet = { k: 'rc', id: t.id }; return renderSheet();
      case 'anshop': AN.shop = v; return render();
      case 'anfull': AN.full = +v; return render();
      case 'anm': AN.m = v; return render();
      case 'ancum': AN.cum = +v; return render();
      case 'saveprint': return saveTicketForm(true);
      case 'print': if (!t) return; L.open = null; sheet = { k: 'print', id: t.id }; return renderSheet();
      case 'popt': { const ti = $('#ptags'); sheet.o = Object.assign({}, sheet.o || {}, { [b.dataset.k]: v }); if (ti) sheet.o.tags = Math.max(1, Math.min(20, Math.round(num(ti.value)) || 1)); PREF.print = Object.assign(printOpts(), sheet.o); LS.set('lx_pref', PREF); return renderSheet(); }
      case 'printgo': if (!t) return; return doPrint(t);
      case 'canedit': F = blank(); tab = 'list'; return render();
      case 'today': tab = 'cal'; CM = { k: null, sel: today() }; return render();
      case 'goq': tab = 'stock'; STK.view = 'check'; STK.kind = v; STK.q = {}; if (myStore() == null) SFILT = 'all'; render(); window.scrollTo(0, 0); return;
      case 'qkind': STK.kind = v; STK.q = {}; return render();
      case 'qnav': { const i = sheet && sheet.nav ? sheet.at + +v : -1; if (i < 0 || i >= sheet.nav.length) return; return openNav(sheet.nav, i); }
      case 'gapwrite': sheet = null; renderSheet(); F = blank(); F.s = +b.dataset.s; F.no = v; F.noAuto = false; tab = 'new'; render(); window.scrollTo(0, 0); return;
      case 'stksec': { e.preventDefault(); const box = b.closest('details.shopbox'), same = STK.sec === v; STK.sec = v; PREF.stkSec = v; LS.set('lx_pref', PREF);
        if (!same) { STK.selOn = null; STK.sel = {}; }
        if (box) { STK.openA[+box.dataset.shop] = true; return render(); } // a shop's own button opens that shop
        if (myStore() != null || SFILT !== 'all') return render();
        // the big buttons on top show these clothes for every shop; pressed again they close the list
        const has = shopIdx().filter(i => live().some(t => t.s === i && !t.tout && stt(t) === v)), shut = same && has.length > 0 && has.every(i => STK.openA[i]);
        STK.openA = {}; if (!shut) has.forEach(i => { STK.openA[i] = true; STK.more[i] = 1; });
        render(); if (!shut && has.length) { const d = $('details.shopbox[data-shop="' + has[0] + '"]'); if (d) window.scrollTo(0, d.getBoundingClientRect().top + window.scrollY - $('#top').offsetHeight - 8); }
        return; }
      case 'fmode': return fSet(v, b.dataset.for);
      case 'stkxf': STK.xf = STK.xf === v ? '' : v; return render();
      case 'stkmore': STK.more[v] = 1; return render();
      case 'shtab': SFILT = v; PREF.stkShop = v; LS.set('lx_pref', PREF); STK.selOn = null; STK.sel = {}; return render();
      case 'stkview': STK.view = v; return render();
      case 'wedit': { const n = Date.now(); WH[b.dataset.k] = { edit: 1, d: today(), t: hh24(n), mode: 'exact', a: hh24(Math.max(n - 3 * 36e5, atTime(today(), '00:00'))), b: hh24(n) }; return sheet && sheet.k === 'tk' ? renderSheet() : render(); }
      case 'wnow': delete WH[b.dataset.k]; return sheet && sheet.k === 'tk' ? renderSheet() : render();
      case 'stkselmode': STK.selOn = STK.selOn === +v ? null : +v; STK.sel = {}; return render();
      case 'stkpick': STK.sel[b.dataset.id] = !STK.sel[b.dataset.id]; return render();
      case 'stkall': { const sec0 = STK.sec; live().filter(t => t.s === +v && !t.tout && stt(t) === sec0).forEach(t => { STK.sel[t.id] = true; }); return render(); }
      case 'stknone': STK.sel = {}; return render();
      case 'stkbatch': { const i = +b.dataset.s, W = whenRead('b' + i); if (W.err) return toast(W.err);
        const L1 = T.filter(t => STK.sel[t.id] && t.s === i), bad = []; let n = 0;
        L1.forEach(t => { const r = moveTicket(v, t, W); if (typeof r === 'string') bad.push('#' + t.no); else { saveTicket(r); n++; } });
        delete WH['b' + i]; STK.sel = {}; STK.selOn = null; toast(n + ' ' + tr(v === 'sent' ? 'sent to the wash hub' : 'back from wash') + ' · ' + whenLabel(W) + (bad.length ? ' · ' + tr('not changed') + ': ' + bad.join(', ') : ''), 4500); return render(); }
      case 'chkstart': if (CHK && CHK.s !== +v && !confirm(tr('Another shop check is not finished. Stop it and start this one?'))) return; if (!CHK || CHK.s !== +v) { CHK = { s: +v, st: Date.now(), m: {}, extra: [] }; chkSave(); } window.scrollTo(0, 0); return render();
      case 'chkf': CHK.f = v; chkSave(); return render();
      case 'chktap': { const x = chkList(CHK.s).find(y => y.t.id === b.dataset.id); if (!x) return; if (!CHK.m[x.t.id]) { CHK.m[x.t.id] = { got: x.exp }; chkSave(); return render(); } sheet = { k: 'chk', id: x.t.id }; return renderSheet(); }
      case 'chkset': { const x = chkList(CHK.s).find(y => y.t.id === b.dataset.id); if (!x) return; const note = (($('#chkn') || {}).value || '').trim().slice(0, 100);
        if (v === 'all') CHK.m[x.t.id] = { got: x.exp, note }; else if (v === 'none') CHK.m[x.t.id] = { got: 0, note }; else if (v === 'clear') delete CHK.m[x.t.id];
        else { const q = Math.round(num($('#chkq').value)); if (!(q >= 0 && q <= x.exp)) return toast(tr('Enter a count from 0 to') + ' ' + x.exp + '.'); CHK.m[x.t.id] = { got: q, note }; }
        chkSave(); sheet = null; return render(); }
      case 'chkfind': { const raw = ($('#chkno').value || '').trim(), n = nv(raw); if (!Number.isFinite(n)) return;
        const x = chkList(CHK.s).find(y => nv(y.t.no) === n);
        if (x) { CHK.m[x.t.id] = { got: x.exp }; chkSave(); render(); const h2 = $('#chkhint'); if (h2) { h2.className = 'hint ok'; h2.textContent = '✓ #' + x.t.no + ' · ' + x.exp + ' ' + tr('pcs'); } const i2 = $('#chkno'); if (i2) i2.focus(); return; }
        const other = T.find(t => t.s === CHK.s && nv(t.no) === n && !t.vd);
        const why = !other ? tr('This number is not a ticket in this shop.') : other.tout ? tr('This ticket was already handed over on') + ' ' + short(ymdOf(other.tout)) + '.' : tr('This ticket is still at wash in the app.');
        const q = prompt('#' + raw + ': ' + why + '\n' + tr('How many pieces did you find? They will be listed as found but not on the list.'), '1'); if (q == null) return;
        CHK.extra.push({ no: raw.slice(0, 8), q: Math.min(200, Math.max(1, Math.round(num(q)) || 1)), note: why, id: other ? other.id : '' }); chkSave(); return render(); }
      case 'chkxdel': CHK.extra.splice(+v, 1); chkSave(); return render();
      case 'chkdone': { const S0 = chkSum(chkList(CHK.s)); if (S0.open && !confirm(S0.open + ' ' + tr('tickets are not checked yet. Finish anyway? They will be saved as not checked.'))) return; return chkFinish(); }
      case 'chkcancel': if (!confirm(tr('Stop this check without saving it?'))) return; CHK = null; LS.del('lx_chk'); return render();
      case 'chkopen': sheet = { k: 'chkview', id: b.dataset.id }; return renderSheet();

      case 'stk': { const x = T.find(y => y.id === b.dataset.id); if (!x) return; sheet = { k: 'tk', id: x.id }; const k = stt(x); L.open = k === 'ready' ? x.id : null; L.panel = k === 'ready' ? 'out' : ''; renderSheet(); const i = $('#sheet #pamt'); if (i) i.focus(); return; }
      case 'lst': L.st = v; return render();
      case 'seeold': tab = 'list'; L.st = 'old'; L.q = ''; return render();
      case 'lclear': Object.assign(L, { q: '', st: 'active', s: 'all', d1: '', d2: '', pay: '', sp: '' }); return render();
      case 'csv': return csv(LAST);
      case 'gotoprices': tab = 'prices'; render(); window.scrollTo(0, 0); return;
      case 'cpnew': CP.form = cpBlank(); render(); window.scrollTo(0, 0); return;
      case 'cpcancel': CP.form = null; return render();
      case 'cpsave': return cpSave();
      case 'cpadd': CP.form.lines.push({ d: '', w: '', l: '', a: '' }); render(); { const r = $$('[data-cf2=d]'); if (r.length) r[r.length - 1].focus(); } return;
      case 'cprm': if (CP.form.lines.length > 1) CP.form.lines.splice(+v, 1); else CP.form.lines = [{ d: '', w: '', l: '', a: '' }]; return render();
      case 'cpo': CP.form[b.dataset.k] = !!v; return render();
      case 'cpf': CP.f = v; return render();
      case 'cpedit': { const o = CPT.find(x => x.id === b.dataset.id); if (!o) return; CP.form = { id: o.id, no: o.no, c: o.c || '', ph: o.ph || '', addr: o.addr || '', loc: o.loc || '', rate: o.rate || '', pickHome: !!(o.pick && o.pick.home), pickDate: (o.pick && o.pick.date) || today(), pickFee: (o.pick && o.pick.fee) || 0, lines: (o.lines || []).map(l => ({ d: l.d || '', w: l.w === '' || l.w == null ? '' : String(l.w), l: l.l === '' || l.l == null ? '' : String(l.l), a: String(l.a) })), delHome: !!(o.del && o.del.home), delDate: (o.del && o.del.date) || today(), delFee: (o.del && o.del.fee) || 0, nt: o.nt || '' }; if (!CP.form.lines.length) CP.form.lines = [{ d: '', w: '', l: '', a: '' }]; render(); window.scrollTo(0, 0); return; }
      case 'cppay': CP.open = b.dataset.id; return render();
      case 'cppayx': CP.open = null; return render();
      case 'cpmsg': sheet = { k: 'cpmsg', id: b.dataset.id }; return renderSheet();
      case 'cpstep': case 'cpback': case 'cppaygo': case 'cpvoid': case 'cpunvoid': { const o = CPT.find(x => x.id === b.dataset.id); if (o && isAdmin()) cpAct(a, o); return; }
      case 'cpsetsave': { const [r, p, dl] = ['#cps_r', '#cps_p', '#cps_d'].map(k => { const x = num($(k).value); return Number.isFinite(x) ? x : 0; }); if ([r, p, dl].some(x => x < 0)) return toast(tr('Fees cannot be negative.')); put('setting', 'main', Object.assign({}, SET, { cpRate: r2(r || 0), cpPick: r2(p || 0), cpDel: r2(dl || 0) }), null); if (CP.form && !CP.form.id) { CP.form.rate = r2(r || 0) || ''; CP.form.pickFee = r2(p || 0); CP.form.delFee = r2(dl || 0); } toast(tr('Saved')); return render(); }
      case 'custs': FM = 'name'; tab = 'cust'; CB.n = 60; render(); window.scrollTo(0, 0); return;
      case 'custback': tab = 'list'; return render();
      case 'csort': CB.sort = v; CB.n = 60; return render();
      case 'cmore': CB.n += 100; return render();
      case 'cbshop': case 'gsshop': CB.s = v; PREF.custShop = v; LS.set('lx_pref', PREF); CB.n = 60; return a === 'gsshop' ? renderSheet() : render();
      case 'copen': sheet = { k: 'cust', v }; return renderSheet();
      case 'ctk': sheet = { k: 'tk', id: b.dataset.id }; L.open = null; return renderSheet();
      case 'cnew': { const c = book().find(x => x.key === v); sheet = null; renderSheet(); F = blank(); if (c) { F.c = c.name || ''; F.ph = c.ph || ''; if (myStore() == null && c.T[0]) F.s = c.T[0].s; } tab = 'new'; render(); window.scrollTo(0, 0); return; }
      case 'washed': case 'sentgo': case 'unwash': case 'undoout': case 'unvoid': return act(a, t);
      case 'p-out': case 'p-col': case 'p-date': case 'p-rw': case 'p-part': case 'p-void': case 'p-pen': case 'p-pay': L.open = t.id; L.panel = a.slice(2); if (sheet && sheet.k === 'tk') renderSheet(); else if (tab === 'list') renderListBody(); else render(); { const c = $((sheet ? '#sheet ' : '') + '#t-' + CSS.escape(t.id)); if (c) c.scrollIntoView({ block: 'nearest' }); const i = c && c.querySelector('input'); if (i) i.focus(); } return;
      case 'pcancel': L.open = null; L.panel = ''; return sheet && sheet.k === 'tk' ? renderSheet() : tab === 'list' ? renderListBody() : render();
      case 'outgo': case 'colgo': case 'dategoo': case 'rwgo': case 'partgo': case 'voidgo': case 'pengo': case 'penrm': case 'paygo': if (t) act(a, t); return;
      case 'edit': sheet = null; renderSheet(); F = { rc: t.rc || null, eid: t.id, s: t.s, no: t.no, noAuto: false, c: t.c || '', ph: t.ph || '', mode: t.bulk ? 'count' : 'items', bq: t.bulk ? String(t.bulk.q) : '', ba: t.bulk ? String(t.bulk.a) : '', it: t.bulk ? [{ d: '', q: 1, p: '', k: 'w' }] : (t.it || []).map(x => ({ d: x.d, q: x.q, p: x.p, k: x.k || 'w' })), sv: t.sv || '', star: !!t.star, nt: t.nt || '', pre: '', due: dueOf(t) || today(), kind: t.op ? 'open' : 'new', st: 'wash' }; tab = 'new'; L.open = null; render(); window.scrollTo(0, 0); return;
      case 'msg': sheet = { k: 'msg', id: t.id }; return renderSheet();
      case 'mkind': sheet.kind = v; return renderSheet();
      case 'mlang': sheet.lang = v; PREF.msgLang = v; LS.set('lx_pref', PREF); return renderSheet();
      case 'mcopy': try { await navigator.clipboard.writeText($('#mtxt').value); toast(tr('Copied')); } catch (x) { $('#mtxt').select(); } return;
      case 'close': if (sheet && sheet.k === 'tk') { L.open = null; L.panel = ''; } sheet = null; return renderSheet();
      case 'gopen': L.open = null; L.panel = ''; sheet = { k: 'tk', id: b.dataset.id }; return renderSheet();
      case 'clkset': PREF.clk = window.CLOCK = v; LS.set('lx_pref', PREF); return render();
      case 'calset': PREF.cal = v; LS.set('lx_pref', PREF); CM.k = null; CASH.k = null; return render();
      case 'cm': CM.k = D8.monthShift(CM.k, +v); { const [x] = D8.monthRange(CM.k); CM.sel = x; } return render();
      case 'day': CM.sel = v; return render();
      case 'bmv': { const d = $('#bmd').value; if (!d) return toast(tr('Pick a date.')); const td = today(), sel = CM.sel, L0 = live().filter(x => (dueOf(x) === sel || (sel === td && !x.tout && dueOf(x) && dueOf(x) < td)) && ['wash', 'part', 'rewash'].indexOf(stt(x)) >= 0);
        for (const i of [...new Set(L0.map(x => x.s))]) { const ex = L0.map(x => x.id), all = limAt(d, null, ex, L0.length), one = limAt(d, i, ex, L0.filter(x => x.s === i).length); if ((all && all.over) || (one && one.over)) { if (!limOk(d, all && all.over ? null : i, ex, all && all.over ? L0.length : L0.filter(x => x.s === i).length)) return; break; } }
        L0.forEach(x => { const c = JSON.parse(JSON.stringify(x)); if (c.rw) c.rw.due = d; else c.due = d; lg(c, 'new date', d); saveTicket(c); }); toast(tr('Moved') + ' ' + L0.length); return render(); }
      case 'cashm': CASH.k = rShift(CASH.k, +v); return render();
      case 'cv': CV = v; return render();
      case 'rcal': PREF.rcal = v; LS.set('lx_pref', PREF); CASH.k = null; return render();
      case 'gotocosts': tab = 'cash'; CV = 'costs'; return render();
      case 'cadd': { const at = +$('#cf_at').value, type = $('#cf_type').value, amt = num($('#cf_amt').value), per = +$('#cf_per').value, from = $('#cf_from').value, next = $('#cf_next').value, role = ($('#cf_role') || {}).value || '', name = (($('#cf_name') || {}).value || '').trim().slice(0, 40);
        if (!(amt > 0)) return toast(tr('Enter the amount.')); if (!from) return toast(tr('Pick a date.'));
        if (type === 'staff' && !name) return toast(tr('Write the worker’s name.'));
        const id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        put('cost', id, { id, at, type, role: type === 'rent' ? 'Rent' : role, name, amt: r2(amt), per: per || 1, from, to: '', next: next || '', by: AUTH.name, t: Date.now(), paid: [] }, null);
        CF = { at, type }; toast(tr('Added')); return render(); }
      case 'cend': { const c = CST.find(x => x.id === b.dataset.id); if (!c) return; const d = prompt(tr('Last day to count (YYYY-MM-DD). Leave as it is for today.'), today()); if (d == null) return; if (!/^\d{4}-\d\d-\d\d$/.test(d) || d < c.from) return toast(tr('Pick a date.'));
        put('cost', c.id, Object.assign({}, c, { to: d }), null); toast(tr('Stopped from') + ' ' + both(d)); return render(); }
      case 'craise': { const c = CST.find(x => x.id === b.dataset.id); if (!c) return; const v2 = prompt(tr('New amount'), c.amt); if (v2 == null) return; const n2 = num(v2); if (!(n2 > 0)) return toast(tr('Enter the amount.'));
        const td = today(), id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        if (c.from >= td) { put('cost', c.id, Object.assign({}, c, { amt: r2(n2) }), null); } else { put('cost', c.id, Object.assign({}, c, { to: addDays(td, -1), next: '' }), null); put('cost', id, Object.assign({}, c, { id, amt: r2(n2), from: td, to: '', t: Date.now(), paid: [] }), null); }
        toast(tr('Saved.')); return render(); }
      case 'cdel': { const c = CST.find(x => x.id === b.dataset.id); if (!c || !confirm(tr('Remove this monthly cost completely? It will also leave the past months. To stop it from today, use Not needed or Stop instead.'))) return; put('cost', c.id, Object.assign({}, c, { del: 1 }), null, true); return render(); }
      case 'cpaid': { const c = CST.find(x => x.id === b.dataset.id); if (!c) return; const p = (c.paid || []).concat([{ d: c.next, t: Date.now(), by: AUTH.name }]).slice(-24);
        put('cost', c.id, Object.assign({}, c, { paid: p, next: addMonths(c.next, num(c.per) || 1) }), null); toast(tr('Paid. Next payment') + ' ' + both(addMonths(c.next, num(c.per) || 1))); return render(); }
      case 'exadd': { const x = num($('#ex_a').value), d = $('#ex_d').value, s = isAdmin() ? +$('#ex_s').value : myStore(); if (!(x > 0)) return toast(tr('Enter the amount.')); if (!d) return toast(tr('Pick a date.'));
        const id = 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); put('expense', id, { id, s, d, a: r2(x), cat: $('#ex_c').value, note: $('#ex_n').value.trim(), by: AUTH.name, t: Date.now() }, s); toast(tr('Expense added')); return render(); }
      case 'exdel': { const x = EXP.find(y => y.id === b.dataset.id); if (!x || !confirm(tr('Remove this expense?'))) return; put('expense', x.id, Object.assign({}, x, { del: 1 }), x.s, true); return render(); }
      case 'pradd': { const n = $('#pr_n').value.trim(), o = readSvc('pr_'); if (!n) return toast(tr('Write the item name.')); if (!o) return toast(tr('Enter the price.')); if (o.w == null && o.i == null && o.d == null) return toast(tr('Enter at least one price.')); if (PR.some(x => x.name.toLowerCase() === n.toLowerCase())) return toast(tr('This item is already on the list.'));
        const id = 'p' + Date.now().toString(36); put('price', id, { id, name: n.slice(0, 40), price: o.w, pi: o.i, pd: o.d, t: Date.now(), by: AUTH.name, h: [] }, null); toast(tr('Price added')); return render(); }
      case 'prsave': { const x = PR.find(y => y.id === b.dataset.id), o = readSvc('pp-' + b.dataset.id + '-'); if (!x || !o) return toast(tr('Enter the price.')); if (o.w == null && o.i == null && o.d == null) return toast(tr('Enter at least one price.')); const c = JSON.parse(JSON.stringify(x));
        if (c.price !== o.w || (c.pi == null ? null : c.pi) !== o.i || (c.pd == null ? null : c.pd) !== o.d) { (c.h = c.h || []).push({ t: c.t, p: c.price, pi: c.pi == null ? null : c.pi, pd: c.pd == null ? null : c.pd }); if (c.h.length > 20) c.h.shift(); }
        c.price = o.w; c.pi = o.i; c.pd = o.d; c.t = Date.now(); c.by = AUTH.name; put('price', c.id, c, null); toast(tr('Price saved')); return render(); }
      case 'xpsave': { const n = Math.round(num($('#xp_n').value)), sd = Math.round(num($('#xp_s').value)); if (!(n >= 0 && n <= 300) || !(sd >= 0 && sd <= 300)) return toast(tr('Express charge: a percent from 0 to 300.')); put('setting', 'main', Object.assign({}, SET, { xpN: n, xpS: sd }), null); toast(tr('Saved')); return render(); }
      case 'prdel': { const x = PR.find(y => y.id === b.dataset.id); if (!x || !confirm(tr('Remove this price?'))) return; put('price', x.id, x, null, true); return render(); }
      case 'qok': { const x = isAdmin() && qFind(b.dataset.id, b.dataset.s); if (!x) return; qOk([x]); toast('✓ #' + x.no + ' ' + tr('okay')); return render(); }
      case 'qall': { if (!isAdmin()) return; const A = issues(+b.dataset.s).filter(x => x.c === b.dataset.c && x.st !== 'ok'); if (!A.length || !confirm(tr('Mark all of these as okay?') + ' (' + A.length + ')')) return; qOk(A); toast('✓ ' + A.length + ' ' + tr('okay')); return render(); }
      case 'qundo': { const x = isAdmin() && qFind(b.dataset.id, b.dataset.s); if (!x) return; putMany([qRow(x, { ok: null })]); return render(); }
      case 'qask': { const x = isAdmin() && qFind(b.dataset.id, b.dataset.s); if (!x) return; const why = prompt('#' + x.no + ': ' + tr('What should the shop explain?'), tr('Please explain')); if (why == null) return; putMany([qRow(x, { ok: null, rej: { by: AUTH.name, t: Date.now(), why: why.trim().slice(0, 120) } })]); toast(tr('Sent to the shop')); return render(); }
      case 'qsay': { const x = qFind(b.dataset.id, b.dataset.s); if (!x) return; const r = prompt('#' + x.no + ': ' + tr('What happened?'), x.x && x.x.reason || ''); if (r == null || !r.trim()) return; const row = qRow(x, { reason: r.trim().slice(0, 120), by: AUTH.name, t: Date.now() }); if (!x.x || !x.x.ok) delete row[2].ok; putMany([row]); toast(tr('Sent to the admin')); return render(); }
      case 'qopen': { if (!b.dataset.nav) { L.open = null; L.panel = ''; sheet = { k: 'tk', id: b.dataset.t }; return renderSheet(); } const N = $$('#app [data-nav]').map(y => y.dataset.nav), i = N.indexOf(b.dataset.nav); return openNav(N, Math.max(0, i)); }
      case 'thset': LXT.set({ t: v }); return render();
      case 'thbg': if (v === 'photo') { $('#thphoto').click(); return; } LXT.set({ bg: v }); return render();
      case 'thglass': LXT.set({ glass: v === '1' }); return render();
      case 'thhol': LXT.set({ hol: v === '1' }); return render();
      case 'gotothemes': { const c = $('#themes'); if (c) c.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
      case 'mypin': { const p = $('#mypin').value; if (!/^\d{4,8}$/.test(p)) return toast(tr('The PIN is 4 to 8 digits.')); try { const r = await rpc('lx_set_pin', { p_user: AUTH.user, p_pin: AUTH.pin, p_target: AUTH.user, p_new: p }); if (r && r.ok) { AUTH.pin = p; LS.set('lx_auth', AUTH); toast(tr('PIN changed')); $('#mypin').value = ''; } else toast(tr('It could not be changed.')); } catch (x) { toast(tr('No internet.')); } return; }
      case 'savesettings': return saveSettings();
      case 'tgset': { const k = $('#tg_tok').value.trim(); try { const r = await rpc('lx_tg_set', { p_user: AUTH.user, p_pin: AUTH.pin, p_token: k }); toast(r && r.ok ? tr('Token saved. Now send the bot a message and tap Link.') : tr('That does not look like a bot token.'), 4500); $('#tg_tok').value = ''; } catch (x) { toast(tr('No internet.')); } return tgState(); }
      case 'tgtimeset': { const i = $('#tgtime [data-w=tg]'), v = i ? i.value : ''; if (!/^\d\d:\d\d$/.test(v)) return toast(tr('Choose a time.')); b.disabled = true;
        try { const r = await rpc('lx_tg_time', { p_user: AUTH.user, p_pin: AUTH.pin, p_time: v }); if (r && r.ok) { TGT = r.time; delete WH.tg; $('#tgtime').innerHTML = tgTime(); toast(tr('Saved') + ' · ' + tgClock(TGT)); } else { b.disabled = false; toast(tr('The time was not saved. Try again.')); } } catch (x) { b.disabled = false; toast(tr('No internet.')); } return; }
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
    put('setting', 'main', Object.assign({}, SET, { stores: names, n, hub: (($('#st_hub') || {}).value || '').replace(/[<>]/g, '').trim().slice(0, 40) || 'Wash hub', cur: $('#st_cur').value.replace(/[<>&"']/g, '').trim().slice(0, 8), dd, gapDays: gd, oldDays: od }), null);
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
  window.LX = { get T() { return T; }, get F() { return F; }, get CST() { return CST; }, fixedOf, costsDue, addMonths, HUB, get SET() { return SET; }, get DB() { return DB; }, put, nextNo, gapsFor, allGaps, dupOf, Sync, rebuild, render, tot, bal, cashIn, D8, importOld, Migrate };
})();
