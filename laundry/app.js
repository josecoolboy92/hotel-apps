/* Laundry Manager 2.0
   Works offline: every phone keeps a working copy and sends its changes when there is internet.
   The newest change to a ticket wins. The admin phone sees all shops; a shop phone sees its own shop. */
(function () {
  'use strict';
  const SB = 'https://eyfzimqzvvoijemoabdi.supabase.co', SBK = 'sb_publishable_U8goWKWOUK6CpQF7kGjS_g_x7GBlgmP';
  const VERSION = '2.3.0';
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
  let T = [], EXP = [], PR = [], CST = [], GAPS = {}, SET = {}, DK = null, GC = null; // GC: missing numbers, worked out once per change
  const SET0 = { stores: Array.from({ length: 8 }, (_, i) => 'Shop ' + (i + 1)), n: 8, cur: 'birr', dd: 2, gapDays: 2, oldDays: 120, hub: 'Wash hub' };
  const HUB = 19; // the central washing place: its expenses and monthly costs are kept under this number
  let PREF = Object.assign({ cal: 'eu', msgLang: 'am' }, LS.get('lx_pref', {}));
  window.CAL_FIRST = PREF.cal;
  let saveFail = false;
  function persist() { saveFail = !LS.set('lx_db', DB); }
  function rebuild() {
    const R = DB.rows; T = []; EXP = []; PR = []; CST = []; GAPS = {}; let s = null;
    for (const k in R) { const r = R[k]; if (r.deleted) continue;
      if (r.kind === 'ticket') T.push(r.data); else if (r.kind === 'expense') EXP.push(r.data); else if (r.kind === 'price') PR.push(r.data);
      else if (r.kind === 'gap') GAPS[r.id] = r.data; else if (r.kind === 'cost') CST.push(r.data); else if (r.kind === 'setting' && r.id === 'main') s = r.data; }
    SET = Object.assign({}, SET0, s || {});
    if (!Array.isArray(SET.stores) || !SET.stores.length) SET.stores = SET0.stores.slice();
    SET.stores = SET0.stores.map((d, i) => (typeof SET.stores[i] === 'string' && SET.stores[i].trim()) ? SET.stores[i].trim().slice(0, 40) : d);
    SET.n = Math.max(1, Math.min(8, Math.round(num(SET.n)) || 8));
    SET.hub = typeof SET.hub === 'string' && SET.hub.trim() ? SET.hub.trim().slice(0, 40) : 'Wash hub';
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
  const shopName = i => i === HUB ? SET.hub : (SET.stores[i] || 'Shop ' + (i + 1));
  const money = n => (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }) + (SET.cur ? ' ' + SET.cur : '');

  /* ---------------- tickets ---------------- */
  const itemsTot = t => t.bulk ? (num(t.bulk.a) || 0) : sum(t.it || [], i => (num(i.q) || 0) * (num(i.p) || 0));
  const tot = t => itemsTot(t) + (t.pen ? num(t.pen.a) || 0 : 0);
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
  let BAR_OPEN = false;
  function renderBar() {
    if (!AUTH) { $('#bar').innerHTML = ''; return; }
    const td = today(), A = live().filter(t => !t.tout && dueOf(t)), P = A.filter(t => dueOf(t) === td), O = A.filter(t => dueOf(t) < td).sort((x, y) => dueOf(x) < dueOf(y) ? -1 : 1);
    const PR_ = P.filter(t => stt(t) === 'ready'), PW = P.filter(t => stt(t) !== 'ready'), RB = live().filter(t => stt(t) === 'part' && t.part.due <= td).sort((x, y) => x.part.due < y.part.due ? -1 : 1);
    const g = allGaps(), mine = g.filter(x => x.st === 'open' || x.st === 'rejected');
    const OW = O.filter(t => stt(t) !== 'ready'), OR = O.filter(t => stt(t) === 'ready');
    let h = '<button type="button" class="note ' + (OW.length ? 'bad' : 'info') + '" data-a="bartoggle" aria-expanded="' + BAR_OPEN + '" style="width:100%;text-align:left;border:0;cursor:pointer;margin:0;display:flex;gap:8px;align-items:center"><span class="grow">' +
      (P.length ? '<b>' + esc(tr('Today')) + ':</b> ' + P.length + ' ' + esc(tr('to deliver')) + ' · ' + PR_.length + ' ' + esc(tr('ready')) + ' · ' + PW.length + ' ' + esc(tr('at wash')) : '<b>' + esc(tr('Today')) + ':</b> ' + esc(tr('nothing due'))) + (OW.length ? ' · ⚠ ' + OW.length + ' ' + esc(tr('late from wash')) : '') + (OR.length ? ' · ' + OR.length + ' ' + esc(tr('ready, not collected')) : '') + (RB.length ? ' · 🧺 ' + RB.length + ' ' + esc(tr('rest expected from wash')) : '') + '</span><span aria-hidden="true">' + (BAR_OPEN ? '▲' : '▼') + '</span></button>';
    if (BAR_OPEN) {
      const row = t => '<button type="button" class="list-item" data-a="gopen" data-id="' + esc(t.id) + '" style="width:100%;background:none;border:0;border-bottom:1px solid var(--line);text-align:left;cursor:pointer;padding:8px 0"><span class="grow"><b>#' + esc(t.no) + '</b> · ' + (t.c ? U(t.c) : esc(tr('No name'))) + (t.star ? ' ⭐' : '') + '<span class="sub" style="display:block">' + (myStore() == null ? esc(shopName(t.s)) + ' · ' : '') + esc(tr('due')) + ' ' + esc(both(dueOf(t))) + ' · ' + pcs(t) + ' ' + esc(tr('pcs')) + (bal(t) > 0 ? ' · ' + esc(tr('owes')) + ' ' + esc(money(bal(t))) : '') + '</span></span><span class="tag t-' + stt(t) + '">' + esc(tr(LB[stt(t)])) + '</span></button>';
      const grp = (title, L0) => L0.length ? '<h3 style="margin:10px 0 2px">' + esc(tr(title)) + ' (' + L0.length + ')</h3>' + L0.slice(0, 25).map(row).join('') + (L0.length > 25 ? '<p class="sub">' + esc(tr('Showing the first 25.')) + '</p>' : '') : '';
      h += '<div class="card" style="margin:6px 0 0">' + ((grp('Rest of the clothes expected back from wash', RB) + grp('Late from wash: the date has passed and they are not ready', OW) + grp('Ready, the customer has not come (date passed)', OR) + grp('Due today, not back from washing', PW) + grp('Due today, ready', PR_)) || '<p class="sub">' + esc(tr('Nothing due today.')) + '</p>') +
        '<button type="button" class="btn ghost sm" data-a="today" style="margin-top:10px">' + IC.cal + esc(tr('Open the calendar')) + '</button></div>';
    }
    if (!isAdmin() && mine.length) h += '<button type="button" class="note warn" data-a="gotogaps" style="width:100%;text-align:left;border:0;cursor:pointer;margin:6px 0 0">⚠ ' + mine.length + ' ' + esc(tr('missing ticket numbers need a reason')) + '</button>';
    if (isAdmin()) { const dueC = costsDue(7); if (dueC.length) h += '<button type="button" class="note warn" data-a="gotocosts" style="width:100%;text-align:left;border:0;cursor:pointer;margin:6px 0 0">💳 ' + dueC.length + ' ' + esc(tr('payments due soon (rent, salaries, bills)')) + '</button>'; }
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
    renderSheet();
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
  const BANKS = ['CBE', 'BOA', 'Awash', 'Hibret', 'Berhan', 'Dashen', 'Wegagen', 'Nib', 'Coopbank', 'Abay', 'Zemen', 'Oromia', 'Bunna', 'Enat', 'Lion', 'Global', 'Amhara', 'Addis', 'Siinqee', 'Other'];
  const PML = { cash: 'Cash in hand', tele: 'Telebirr', bank: 'Bank' };
  const pmSel = (id, y, b) => '<div class="g2" style="margin-top:8px"><select id="' + id + 'y" data-pm aria-label="' + esc(tr('Payment method')) + '">' + Object.keys(PML).map(k => '<option value="' + k + '"' + ((y || 'cash') === k ? ' selected' : '') + '>' + esc(tr(PML[k])) + '</option>').join('') + '</select>' +
    '<select id="' + id + 'b" aria-label="' + esc(tr('Which bank')) + '"' + (y === 'bank' ? '' : ' hidden') + '>' + BANKS.map(k => '<option' + ((b || 'CBE') === k ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></div>';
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
    h += '<button class="btn ' + (F.star ? '' : 'ghost') + ' wide" type="button" data-a="star">' + (F.star ? '⭐ ' + esc(tr('Special attention')) : '☆ ' + esc(tr('Mark for special attention'))) + '</button>' +
      '<label class="f"><span class="l">' + esc(tr('Note (optional)')) + '</span><textarea data-k="nt" maxlength="200" rows="2" placeholder="' + esc(tr('e.g. delicate silk, stain on collar')) + '">' + esc(F.nt) + '</textarea></label>';
    if (!ed) h += '<label class="f"><span class="l">' + esc(tr(F.kind === 'open' ? 'Already paid (optional)' : 'Paid now (optional)')) + '</span><input data-k="pre" inputmode="decimal" autocomplete="off" value="' + esc(F.pre) + '"></label>' + pmSel('fp', F.py, F.pb);
    h += '<h3>' + esc(tr('Delivery')) + '</h3><div class="seg" role="group" aria-label="' + esc(tr('Delivery speed')) + '">' + [['', 'Standard'], ['next', 'Next morning'], ['same', 'Same day']].map(o => '<button type="button" data-a="sv" data-v="' + o[0] + '" aria-pressed="' + (F.sv === o[0]) + '">' + esc(tr(o[1])) + '</button>').join('') + '</div>' +
      dateField('Delivery date', 'data-k="due"', F.due);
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
    const t = { id: now.toString(36) + Math.random().toString(36).slice(2, 7), s: +F.s, no, c: F.c.trim(), ph: F.ph.trim(), it, tin: now, due: F.due, due0: F.due, pay: [], by: AUTH.name };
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
    return (st === 'void' ? visT() : live()).filter(t => {
      if (L.s !== 'all' && myStore() == null && t.s !== +L.s) return false;
      if (st === 'active' && t.tout) return false;
      if (st === 'owed' && !(t.tout && bal(t) > 0.005)) return false;
      if (st === 'old' && !isOld(t)) return false;
      if (['wash', 'part', 'ready', 'rewash', 'out', 'void'].indexOf(st) >= 0 && stt(t) !== st) return false;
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
  /* ---------- When a move happened ----------
     Each move of clothes (sent to the wash hub, back from wash, handed over, returned to wash) is saved with its date and time.
     By default it is now; it can be changed to another day and time, or to a time range when the exact time is not known. */
  const WH = {};
  const hhmm = ms => D8.time(ms);
  const atTime = (d, tm) => { const [y, m, dd] = d.split('-').map(Number), [h, mi] = (tm || '00:00').split(':').map(Number); return new Date(y, m - 1, dd, h || 0, mi || 0).getTime(); };
  function whenRead(key) {
    const w = WH[key]; if (!w) return { t: Date.now() };
    if (!/^\d{4}-\d\d-\d\d$/.test(w.d || '')) return { err: tr('Pick a date.') };
    if (w.mode === 'range') { const a = atTime(w.d, w.a), b = atTime(w.d, w.b); if (!(b > a)) return { err: tr('The end of the time range must be after its start.') }; if (a > Date.now() + 120000) return { err: tr('The time cannot be in the future.') }; return { t: Math.round((a + b) / 2), r: [a, Math.min(b, Math.max(a, Date.now()))] }; }
    const t = atTime(w.d, w.t); if (t > Date.now() + 120000) return { err: tr('The time cannot be in the future.') }; return { t };
  }
  const whenLabel = w => w.r ? short(ymdOf(w.r[0])) + ' ' + hhmm(w.r[0]) + '–' + hhmm(w.r[1]) : short(ymdOf(w.t)) + ' ' + hhmm(w.t);
  const momText = (t0, r) => r ? short(ymdOf(r[0])) + ' ' + hhmm(r[0]) + '–' + hhmm(r[1]) : short(ymdOf(t0)) + ' ' + hhmm(t0);
  function whenHtml(key) {
    const w = WH[key];
    if (!w || !w.edit) return '<div class="when">🕒 <span class="grow">' + esc(tr('Time of this move')) + ': <b>' + (w ? esc(whenLabel(whenRead(key).err ? { t: Date.now() } : whenRead(key))) : esc(tr('now')) + ' · ' + esc(short(today())) + ' ' + hhmm(Date.now())) + '</b></span><button type="button" class="btn ghost sm" data-a="wedit" data-k="' + esc(key) + '">' + esc(tr('Change')) + '</button></div>';
    return '<div class="when open"><div class="g2"><label class="f"><span class="l">' + esc(tr('Day')) + '</span><input type="date" data-w="d" data-k="' + esc(key) + '" value="' + esc(w.d) + '" max="' + today() + '"><span class="datee" data-et-for>' + esc(D8.etText(w.d, true)) + '</span></label>' +
      '<label class="f"><span class="l">' + esc(tr('Time')) + '</span><select data-w="mode" data-k="' + esc(key) + '"><option value="exact"' + (w.mode !== 'range' ? ' selected' : '') + '>' + esc(tr('Exact time')) + '</option><option value="range"' + (w.mode === 'range' ? ' selected' : '') + '>' + esc(tr('Not sure: a time range')) + '</option></select></label></div>' +
      (w.mode === 'range' ? '<div class="g2"><label class="f"><span class="l">' + esc(tr('From')) + '</span><input type="time" data-w="a" data-k="' + esc(key) + '" value="' + esc(w.a) + '"></label><label class="f"><span class="l">' + esc(tr('To')) + '</span><input type="time" data-w="b" data-k="' + esc(key) + '" value="' + esc(w.b) + '"></label></div>'
        : '<label class="f"><span class="l">' + esc(tr('Exact time')) + '</span><input type="time" data-w="t" data-k="' + esc(key) + '" value="' + esc(w.t) + '"></label>') +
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
  function card(t) {
    const s = stt(t), b = bal(t), dk = dueOf(t), late = dk && !t.tout && dk < today(), open = L.open === t.id;
    let acts = '';
    if (s === 'wash') acts += btn('ok', 'washed', 'All back from wash', t) + btn('', 'p-part', 'Partly back', t) + (t.tsent ? '' : btn('ghost', 'sentgo', 'Sent to the wash hub', t)) + btn('ghost', 'p-date', 'New date', t);
    if (s === 'part') acts += btn('ok', 'washed', 'The rest is back', t) + btn('ghost', 'p-part', 'Change what is back', t) + btn('ghost', 'p-date', 'New date', t);
    if (s === 'rewash') acts += btn('ok', 'washed', 'Back from rewash', t) + btn('ghost', 'p-date', 'New date', t);
    if (s === 'ready') acts += btn('ok', 'p-out', 'Hand over', t) + btn('ghost', 'p-date', 'New date', t) + btn('ghost', 'unwash', 'Back to wash', t);
    if (s === 'out') acts += (b > 0 ? btn('', 'p-col', 'Collect balance', t) : '') + btn('ghost', 'p-rw', 'Returned to wash (all or part)', t) + btn('ghost', 'undoout', 'Undo handover', t);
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
      (dk && !t.tout ? ' · <span' + (late ? ' style="color:var(--bad);font-weight:600"' : '') + '>' + esc(tr('due')) + ' ' + esc(both(dk)) + '</span>' : '') + (t.tout ? ' · ' + esc(tr('out')) + ' ' + esc(short(ymdOf(t.tout))) : '') + (t.rwn ? ' · ' + esc(tr('rewash')) + ' ×' + t.rwn : '') + (t.part && !t.twash ? ' · <b style="color:#B45309">' + t.part.back + '/' + t.part.of + ' ' + esc(tr('pcs back')) + ' · ' + esc(tr('rest due')) + ' ' + esc(short(t.part.due)) + '</b>' : '') + (t.rw ? ' · <b style="color:var(--ac)">' + (t.rw.q ? t.rw.q + '/' + pcs(t) + ' ' + esc(tr('pcs back for rewash')) : esc(tr('all back for rewash'))) + '</b>' + (t.rw.note ? ' · ' + U(t.rw.note) : '') : '') + (t.op ? ' · ' + esc(tr('opening stock')) : '') + (t.vd ? ' · ' + esc(t.vd.r || '') : '') + '</div>' +
      '<div class="its">' + (t.bulk ? esc(items) : U(items)) + '</div>' + (t.nt ? '<div class="ntx">📝 ' + U(t.nt) + '</div>' : '') + (isOld(t) ? '<div class="note bad" style="margin:6px 0 0">⏳ ' + esc(tr('Waiting more than 4 months')) + ' (' + Math.floor((Date.now() - readyAt(t)) / 864e5) + ' ' + esc(tr('days')) + ')' + (t.pen ? '' : ' · ' + esc(tr('penalty can be added'))) + '</div>' : '') +
      '<div class="money"><b>' + esc(money(tot(t))) + '</b>' + (t.pen ? '<span class="sub">(' + esc(tr('incl. penalty')) + ' ' + esc(money(t.pen.a)) + ')</span>' : '') + (paid(t) ? '<span class="sub">· ' + esc(tr('paid')) + ' ' + esc(money(paid(t))) + (pmTxt(t) ? ' (' + esc(pmTxt(t)) + ')' : '') + '</span>' : '') +
      '<span class="paid-' + pst(t) + '">' + (pst(t) === 'full' ? '✓ ' + esc(tr('Paid')) : esc(tr(pst(t) === 'part' ? 'Owes' : 'Not paid')) + ' ' + esc(money(b))) + '</span></div>' +
      (Array.isArray(t.lg) && t.lg.length ? '<details><summary>' + esc(tr('History')) + '</summary>' + t.lg.slice().reverse().map(e => '<div>' + esc(short(ymdOf(e.t))) + ' ' + D8.time(e.t) + ' · ' + esc(tr(e.a)) + (e.v ? ' · ' + (/^\d{4}-\d\d-\d\d$/.test(e.v) ? esc(short(e.v)) : U(e.v)) : '') + (e.by ? ' · ' + esc(tr(e.by)) : '') + '</div>').join('') + '</details>' : '') +
      movesLine(t) + (['wash', 'part', 'rewash', 'ready', 'out'].indexOf(s) >= 0 ? whenHtml(t.id) : '') + panel + (open ? '' : '<div class="acts">' + acts + '</div>') + '</article>';
  }
  function panelHtml(t) {
    const b = bal(t), p = L.panel, cx = '<button type="button" class="btn ghost sm" data-a="pcancel">' + esc(tr('Cancel')) + '</button>';
    if (p === 'out' || p === 'col') return '<label class="f"><span class="l">' + esc(tr(p === 'out' ? 'Money taken now' : 'Amount')) + '</span><input id="pamt" inputmode="decimal" value="' + (b > 0 ? b : 0) + '"></label>' + pmSel('pp', '', '') + '<div class="row" style="margin-top:10px"><button type="button" class="btn ok sm" data-a="' + (p === 'out' ? 'outgo' : 'colgo') + '" data-id="' + esc(t.id) + '">' + esc(tr(p === 'out' ? 'Confirm handover' : 'Confirm payment')) + '</button>' + cx + '</div>';
    if (p === 'date') return dateField('New date', 'id="pdate"', addDays(today(), 1)) + '<div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="dategoo" data-id="' + esc(t.id) + '">' + esc(tr('Set date')) + '</button>' + cx + '</div>';
    if (p === 'rw') return '<p class="sub">' + esc(tr('The customer brought clothes back to be washed again. Write how many pieces; if it is only some of them, the shop checks those when they come back.')) + '</p><label class="f"><span class="l">' + esc(tr('Pieces returned to wash')) + ' (' + esc(tr('of')) + ' ' + pcs(t) + ')</span><input id="pq" inputmode="numeric" value="' + pcs(t) + '"></label>' +
      dateField('Ready again on', 'id="pdate"', addDays(today(), 1)) + '<label class="f"><span class="l">' + esc(tr('What to correct (optional)')) + '</span><input id="prsn" maxlength="120" placeholder="' + esc(tr('e.g. stain on the collar, iron again')) + '"></label><div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="rwgo" data-id="' + esc(t.id) + '">' + esc(tr('Return to wash')) + '</button>' + cx + '</div>';
    if (p === 'part') return '<p class="sub">' + esc(tr('Only some of the clothes came back from the wash hub. The rest is expected later and you will be reminded.')) + '</p><label class="f"><span class="l">' + esc(tr('Pieces back now')) + ' (' + esc(tr('of')) + ' ' + pcs(t) + ')</span><input id="pq" inputmode="numeric" value="' + (t.part ? t.part.back : '') + '"></label>' +
      dateField('The rest comes on', 'id="pdate"', t.part ? t.part.due : addDays(today(), 1)) + '<label class="f"><span class="l">' + esc(tr('Note (optional)')) + '</span><input id="prsn" maxlength="120" value="' + esc(t.part && t.part.note || '') + '"></label><div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="partgo" data-id="' + esc(t.id) + '">' + esc(tr('Save: partly back')) + '</button>' + cx + '</div>';
    if (p === 'void') return '<label class="f"><span class="l">' + esc(tr('Why void this ticket? (required)')) + '</span><input id="prsn" maxlength="100"></label><div class="row" style="margin-top:10px"><button type="button" class="btn bad sm" data-a="voidgo" data-id="' + esc(t.id) + '">' + esc(tr('Void')) + '</button>' + cx + '</div>';
    if (p === 'pen') return '<p class="sub">' + esc(tr('Clothes left more than 4 months. Add the penalty you decide; it is added to what the customer owes.')) + '</p><label class="f"><span class="l">' + esc(tr('Penalty amount')) + '</span><input id="pamt" inputmode="decimal" value="' + (t.pen ? t.pen.a : '') + '"></label><label class="f"><span class="l">' + esc(tr('Reason')) + '</span><input id="prsn" maxlength="100" value="' + esc(t.pen ? t.pen.r : tr('Storage over 4 months')) + '"></label><div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="pengo" data-id="' + esc(t.id) + '">' + esc(tr('Save penalty')) + '</button>' + (t.pen ? '<button type="button" class="btn ghost sm" data-a="penrm" data-id="' + esc(t.id) + '">' + esc(tr('Remove penalty')) + '</button>' : '') + cx + '</div>';
    if (p === 'pay') return (t.pay || []).map((x, i) => '<div class="g2" style="align-items:end"><span class="sub">' + esc(short(ymdOf(x.t))) + ' · ' + esc(tr({ pre: 'Paid at drop-off', open: 'Already paid', pick: 'At handover', late: 'Collected later' }[x.k] || '')) + (x.by ? ' · ' + esc(x.by) : '') + '</span><input id="pe' + i + '" inputmode="decimal" value="' + x.a + '" aria-label="' + esc(tr('Amount')) + '"></div>' + pmSel('pm' + i, x.y || '', x.b || '')).join('') + '<div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-a="paygo" data-id="' + esc(t.id) + '">' + esc(tr('Save payments')) + '</button>' + cx + '</div>';
    return '';
  }
  function act(a, t) {
    const now = Date.now(), c = JSON.parse(JSON.stringify(t));
    const done = (msg) => { saveTicket(c); L.open = null; L.panel = ''; if (sheet && sheet.k === 'tk') sheet = null; if (msg) toast(msg); render(); };
    const W = whenRead(t.id);
    if (['washed', 'sentgo', 'partgo', 'outgo', 'rwgo'].indexOf(a) >= 0 && W.err) return toast(W.err);
    const fin = msg => { delete WH[t.id]; done(msg); };
    if (a === 'washed' || a === 'sentgo') { const r = moveTicket(a === 'washed' ? 'back' : 'sent', t, W); if (typeof r === 'string') return toast(r); Object.keys(c).forEach(k => delete c[k]); Object.assign(c, r); return fin(tr(a === 'washed' ? 'Ready in the shop' : 'Sent to the wash hub') + ' · ' + whenLabel(W)); }
    if (a === 'partgo') { const n = Math.round(num($('#pq').value)), all = pcs(c), d = $('#pdate').value; if (!(n >= 1 && n < all)) return toast(tr('Pieces back must be at least 1 and fewer than') + ' ' + all + '. ' + tr('If all are back, use All back from wash.'), 4500); if (!d) return toast(tr('Pick a date.'));
      c.part = { back: n, of: all, due: d, t: W.t, note: $('#prsn').value.trim().slice(0, 120), by: AUTH.name }; if (W.r) c.part.r = W.r; lg(c, 'partly back from wash', n + '/' + all + ' · ' + whenLabel(W) + ' · ' + tr('rest') + ' ' + d); return fin(tr('Partly back') + ': ' + n + '/' + all + ' · ' + tr('rest due') + ' ' + both(d)); }
    if (a === 'unwash') { c.twash = null; lg(c, 'back to wash'); return done(); }
    if (a === 'outgo') { const x = num($('#pamt').value); if (!(x >= 0) || x > bal(c) + 0.005) return toast(tr('The amount must be between 0 and what is owed.')); if (W.t < (c.twash || c.tin) - 60000) return toast(tr('The time is before the clothes were back.')); if (x) c.pay.push(Object.assign({ t: W.t, a: r2(x), k: 'pick', by: AUTH.name }, pmRead('pp'))); c.tout = W.t; if (W.r) c.toutR = W.r; else delete c.toutR; lg(c, 'handed over', (x ? money(x) + ' · ' : '') + whenLabel(W)); return fin(tr('Handed over') + (x ? ' · ' + money(x) : '')); }
    if (a === 'colgo') { const x = num($('#pamt').value); if (!(x > 0) || x > bal(c) + 0.005) return toast(tr('The amount must be above 0 and not more than what is owed.')); c.pay.push(Object.assign({ t: now, a: r2(x), k: c.tout ? 'late' : 'pre', by: AUTH.name }, pmRead('pp'))); lg(c, 'payment', money(x)); return done(tr('Payment recorded') + ' · ' + money(x)); }
    if (a === 'dategoo') { const d = $('#pdate').value; if (!d) return toast(tr('Pick a date.')); if (c.rw) c.rw.due = d; else c.due = d; lg(c, 'new date', d); return done(tr('New date') + ': ' + both(d)); }
    if (a === 'rwgo') { const d = $('#pdate').value; if (!d) return toast(tr('Pick a date.')); if (T.some(x => x.id !== c.id && !x.vd && x.s === c.s && nv(x.no) === nv(c.no) && !x.tout)) return toast(tr('This number is in use by another ticket that is not delivered.')); const q = Math.round(num($('#pq').value)); if (!(q >= 1 && q <= pcs(c))) return toast(tr('Pieces returned must be between 1 and') + ' ' + pcs(c) + '.'); c.rw = { due: d, note: $('#prsn').value.trim(), out: c.tout, t: W.t }; if (W.r) c.rw.r = W.r; if (q < pcs(c)) c.rw.q = q; c.rwn = (c.rwn || 0) + 1; c.tout = null; delete c.toutR; lg(c, 'returned for rewash', (c.rw.q ? c.rw.q + '/' + pcs(c) + ' · ' : '') + whenLabel(W) + (c.rw.note ? ' · ' + c.rw.note : '')); return fin(tr('Back for rewash')); }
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
    const miss = D.concat(O).filter(t => ['wash', 'part', 'rewash'].indexOf(stt(t)) >= 0);
    return '<h1>' + esc(tr('Calendar')) + '</h1><div class="seg" role="group" aria-label="' + esc(tr('Calendar')) + '"><button type="button" data-a="calset" data-v="et" aria-pressed="' + (cal === 'et') + '">' + esc(tr('Ethiopian')) + '</button><button type="button" data-a="calset" data-v="eu" aria-pressed="' + (cal === 'eu') + '">' + esc(tr('European')) + '</button></div>' +
      '<div class="row" style="margin-top:10px"><button type="button" class="ib" data-a="cm" data-v="-1" aria-label="' + esc(tr('Previous month')) + '">‹</button><b class="grow" style="text-align:center">' + esc(D8.monthLabel(CM.k)) + '</b><button type="button" class="ib" data-a="cm" data-v="1" aria-label="' + esc(tr('Next month')) + '">›</button></div>' +
      '<div class="cal">' + g + '</div><h2>' + esc(both(sel, true)) + '</h2>' +
      (miss.length ? '<div class="card"><p class="sub" style="margin:0">' + esc(tr('Not back from washing yet')) + ': ' + miss.length + '</p>' + dateField('Move them to', 'id="bmd"', addDays(sel > td ? sel : td, 1)) + '<button type="button" class="btn sm" data-a="bmv" style="margin-top:10px">' + esc(tr('Move')) + ' ' + miss.length + '</button></div>' : '') +
      (O.length ? '<h3 style="color:var(--bad)">' + esc(tr('Overdue')) + ' (' + O.length + ')</h3>' + O.map(card).join('') : '') + (D.length ? D.map(card).join('') : '<div class="empty">' + esc(tr('Nothing due this day.')) + '</div>');
  }

  /* ---------- Stock ---------- */
  // Like the old app: each shop with Ready / At wash buttons; the chosen one shows its tickets in a grid. Tap a ticket to act on it,
  // and after the action you come back to the same shop and the same list.
  const STK = { sec: PREF.stkSec || 'ready', xf: '', more: {}, gaps: false, old: false, shut: {}, selOn: null, sel: {} };
  let CHK = LS.get('lx_chk', null); // a stock check in progress (kept on this phone until it is finished)
  const SECS = [['ready', 'Ready', 'Ready for pickup'], ['wash', 'At wash', 'At wash (not in the shop yet)'], ['part', 'Partly back', 'Partly back: the rest is still at wash'], ['rewash', 'Rewash', 'Back for rewash']];
  const daysIn = t => Math.floor((Date.now() - (t.twash || t.tin)) / 864e5);
  const priOf = t => (t.sv === 'same' ? 4 : t.sv === 'next' ? 3 : 0) + (t.star ? 1 : 0);
  const svIcon = t => (t.star ? '⭐' : '') + (t.sv === 'same' ? '⚡' : t.sv === 'next' ? '🌅' : '');
  function tile(t, k) {
    const b = bal(t), td = today(), due = k === 'part' ? t.part.due : dueOf(t), late = k === 'ready' ? daysIn(t) >= 7 : due && due < td;
    const line = k === 'ready' ? (daysIn(t) > 0 ? daysIn(t) + ' ' + tr('days in the shop') : tr('in the shop today')) : k === 'part' ? t.part.back + '/' + t.part.of + ' ' + tr('back') + ' · ' + tr('rest') + ' ' + short(due) : (k === 'rewash' && t.rw && t.rw.q ? t.rw.q + '/' + pcs(t) + ' ' + tr('pcs') + ' · ' : '') + (k === 'wash' ? (t.tsent ? tr('sent') + ' ' + hhmm(t.tsent) + ' · ' : tr('in the shop') + ' · ') : '') + tr('due') + ' ' + (due ? short(due) : '—');
    const selm = STK.selOn != null && STK.selOn === t.s, on = selm && STK.sel[t.id];
    return '<button type="button" class="tile ' + k + (late ? ' late' : '') + (on ? ' sel' : '') + '" data-a="' + (selm ? 'stkpick' : 'stk') + '" data-id="' + esc(t.id) + '"' + (selm ? ' aria-pressed="' + !!on + '"' : '') + '>' + (selm ? '<i class="tick">' + (on ? '✓' : '') + '</i>' : '') + '<b>' + svIcon(t) + esc(t.no) + '</b><small>' + (t.c ? U(t.c) : esc(tr('No name'))) + ' · ' + pcs(t) + ' ' + esc(tr('pcs')) + '</small><small' + (late ? ' class="down"' : '') + '>' + esc(line) + '</small>' + (b > 0 ? '<small class="down">' + esc(tr('owes')) + ' ' + esc(money(b)) + '</small>' : '') + '</button>';
  }
  function vStock() {
    const adm = myStore() == null, shops = shopIdx().filter(i => SFILT === 'all' || i === +SFILT);
    const A = live().filter(t => !t.tout && shops.indexOf(t.s) >= 0), xf = t => !STK.xf || (STK.xf === 'star' ? t.star : t.sv === STK.xf);
    const of = k => A.filter(t => stt(t) === k);
    let h = '<h1>' + esc(tr('Stock')) + '</h1>' + (adm ? shopSel('data-a="sfilt" id="sfilt"', SFILT, true) : '');
    h += '<div class="stats stk-sec" role="group" aria-label="' + esc(tr('Which clothes')) + '">' + SECS.map(x => { const L0 = of(x[0]); if (x[0] === 'part' && !L0.length && STK.sec !== 'part') return ''; if (x[0] === 'rewash' && !L0.length && STK.sec !== 'rewash') return '';
      return '<button type="button" class="stat sbtn s-' + x[0] + '" data-a="stksec" data-v="' + x[0] + '" aria-pressed="' + (STK.sec === x[0]) + '"><span>' + esc(tr(x[1])) + '</span><b>' + L0.length + '</b><small class="sub">' + sum(L0, pcs) + ' ' + esc(tr('pcs')) + '</small></button>'; }).join('') + '</div>';
    const cnt = k => A.filter(t => stt(t) === STK.sec && (k === 'star' ? t.star : t.sv === k)).length;
    h += '<div class="chips" role="group" aria-label="' + esc(tr('Speed')) + '">' + [['same', '⚡ ' + tr('Same day')], ['next', '🌅 ' + tr('Next morning')], ['star', '⭐ ' + tr('Special attention')]].map(x => '<button type="button" data-a="stkxf" data-v="' + x[0] + '" aria-pressed="' + (STK.xf === x[0]) + '">' + esc(x[1]) + ' · ' + cnt(x[0]) + '</button>').join('') + '</div>';
    h += '<p class="sub" style="margin:4px 0">' + esc(tr('Tap a ticket to open it. Red = waiting 7 days or more, or late.')) + ' ' + esc(tr('Owed on delivered tickets')) + ': <b class="down">' + esc(money(sum(live().filter(t => t.tout && shops.indexOf(t.s) >= 0), t => Math.max(0, bal(t))))) + '</b></p>';
    if (CHK && isAdmin()) return vCheck();
    // how many tickets and pieces each shop has, in the shop and still at wash
    const inShop = t => stt(t) === 'ready' ? pcs(t) : stt(t) === 'part' ? t.part.back : 0, atHub = t => stt(t) === 'wash' ? pcs(t) : stt(t) === 'part' ? t.part.of - t.part.back : stt(t) === 'rewash' ? (t.rw.q || pcs(t)) : 0;
    const ov = shops.map(i => { const a = A.filter(t => t.s === i), sh = a.filter(t => inShop(t) > 0), hb = a.filter(t => atHub(t) > 0), lc = lastCheck(i); return { i, st: sh.length, sp: sum(sh, inShop), ht: hb.length, hp: sum(hb, atHub), lc }; });
    h += '<div class="sc"><table class="ov"><tr><th>' + esc(tr('Shop')) + '</th><th>' + esc(tr('In the shop')) + '</th><th>' + esc(tr('At wash')) + '</th><th>' + esc(tr('All')) + '</th><th>' + esc(tr('Last check')) + '</th></tr>' +
      ov.map(r => '<tr><td>' + esc(shopName(r.i)) + '</td><td><b>' + r.st + '</b> ' + esc(tr('tickets')) + '<br><span class="sub">' + r.sp + ' ' + esc(tr('pcs')) + '</span></td><td><b>' + r.ht + '</b> ' + esc(tr('tickets')) + '<br><span class="sub">' + r.hp + ' ' + esc(tr('pcs')) + '</span></td><td><b>' + (r.sp + r.hp) + '</b> ' + esc(tr('pcs')) + '</td><td>' + (r.lc ? esc(short(ymdOf(r.lc.end))) + '<br><span class="' + (r.lc.sum.bad ? 'down' : 'up') + '">' + (r.lc.sum.bad ? r.lc.sum.bad + ' ' + esc(tr('problems')) : '✓ ' + esc(tr('all found'))) + '</span>' : '<span class="sub">' + esc(tr('never')) + '</span>') + '</td></tr>').join('') +
      (ov.length > 1 ? '<tr class="tt"><td>' + esc(tr('Total')) + '</td><td>' + sum(ov, r => r.st) + ' · ' + sum(ov, r => r.sp) + ' ' + esc(tr('pcs')) + '</td><td>' + sum(ov, r => r.ht) + ' · ' + sum(ov, r => r.hp) + ' ' + esc(tr('pcs')) + '</td><td>' + sum(ov, r => r.sp + r.hp) + ' ' + esc(tr('pcs')) + '</td><td></td></tr>' : '') + '</table></div>';
    const sec = SECS.find(x => x[0] === STK.sec) || SECS[0];
    shops.forEach(i => {
      const a = A.filter(t => t.s === i), L0 = a.filter(t => stt(t) === sec[0] && xf(t)).sort(sec[0] === 'ready' ? (x, y) => priOf(y) - priOf(x) || readyAt(x) - readyAt(y) : (x, y) => priOf(y) - priOf(x) || String((x.part && x.part.due) || dueOf(x) || '').localeCompare(String((y.part && y.part.due) || dueOf(y) || '')));
      const pill = k => { const n = a.filter(t => stt(t) === k).length; return (k === 'part' || k === 'rewash') && !n ? '' : '<button type="button" class="pillb s-' + k + '" data-a="stksec" data-v="' + k + '" aria-pressed="' + (STK.sec === k) + '">' + esc(tr(LB[k])) + ' ' + n + '</button>'; };
      const cap = STK.more[i] ? 1000 : 60;
      h += '<details class="shopbox" data-shop="' + i + '"' + (STK.shut[i] ? '' : ' open') + '><summary><span class="grow"><b>' + esc(shopName(i)) + '</b></span>' + ['ready', 'wash', 'part', 'rewash'].map(pill).join('') + '</summary>' +
        '<div class="row" style="justify-content:space-between;margin:4px 0"><h3 class="s-' + sec[0] + '" style="margin:6px 0">' + esc(tr(sec[2])) + ' · ' + L0.length + ' / ' + sum(L0, pcs) + ' ' + esc(tr('pcs')) + '</h3>' +
          (sec[0] !== 'ready' && L0.length ? '<button type="button" class="btn ghost sm" data-a="stkselmode" data-v="' + i + '">' + esc(tr(STK.selOn === i ? 'Stop choosing' : 'Choose several')) + '</button>' : '') +
          (isAdmin() ? '<button type="button" class="btn ghost sm" data-a="chkstart" data-v="' + i + '">📋 ' + esc(tr('Check shop items')) + '</button>' : '') + '</div>' +
        (STK.selOn === i ? batchBar(i, sec[0], L0) : '') +
        (L0.length ? '<div class="tiles">' + L0.slice(0, cap).map(t => tile(t, sec[0])).join('') + '</div>' + (L0.length > cap ? '<button type="button" class="btn ghost wide" data-a="stkmore" data-v="' + i + '">' + esc(tr('Show all')) + ' (' + L0.length + ')</button>' : '') : '<p class="sub">' + esc(tr('Nothing here.')) + '</p>') +
        (lastCheck(i) ? '<button type="button" class="note ' + (lastCheck(i).sum.bad ? 'warn' : 'ok') + '" data-a="chkopen" data-id="' + esc(lastCheck(i).id) + '" style="width:100%;text-align:left;border:0;cursor:pointer;margin:10px 0 0">📋 ' + esc(tr('Last check')) + ': ' + esc(short(ymdOf(lastCheck(i).end))) + ' ' + hhmm(lastCheck(i).end) + ' · ' + lastCheck(i).sum.ok + '/' + lastCheck(i).sum.n + ' ' + esc(tr('all found')) + (lastCheck(i).sum.bad ? ' · ⚠ ' + lastCheck(i).sum.bad + ' ' + esc(tr('problems')) : '') + '</button>' : '') +
        (a.some(t => bal(t) > 0) ? '<p class="sub" style="margin:10px 0 0">' + esc(tr('Balance to collect')) + ': <b class="down">' + esc(money(sum(a, t => Math.max(0, bal(t))))) + '</b></p>' : '') + '</details>';
    });
    const gaps = allGaps().filter(x => shops.indexOf(x.store) >= 0 && x.st !== 'ok'), need = gaps.filter(g => isAdmin() ? g.st === 'waiting' : g.st !== 'waiting').length;
    h += '<details class="shopbox" id="gaps"' + (STK.gaps || (need && !STK.gapsShut) ? ' open' : '') + ' data-box="gaps"><summary><span class="grow"><b>' + esc(tr('Missing ticket numbers')) + '</b></span>' + (gaps.length ? '<span class="pillb s-late">' + gaps.length + '</span>' : '<span class="pillb s-ready">✓</span>') + '</summary><p class="sub">' + esc(tr('A number was skipped and a higher one was used more than')) + ' ' + SET.gapDays + ' ' + esc(tr('days ago. The shop gives a reason; the admin accepts it.')) + '</p>' +
      (gaps.length ? gaps.slice(0, 40).map(gapCard).join('') + (gaps.length > 40 ? '<p class="sub">' + esc(tr('Showing the first 40.')) + ' ' + gaps.length + ' ' + esc(tr('in all')) + '</p>' : '') : '<div class="note ok">✓ ' + esc(tr('No missing numbers.')) + '</div>') + '</details>';
    const old = A.filter(t => isOld(t)).sort((a, b) => readyAt(a) - readyAt(b));
    h += '<details class="shopbox" data-box="old"' + (STK.old ? ' open' : '') + '><summary><span class="grow"><b>' + esc(tr('Uncollected for more than 4 months')) + '</b></span>' + (old.length ? '<span class="pillb s-late">' + old.length + '</span>' : '<span class="pillb s-ready">✓</span>') + '</summary>' + (old.length ? '<p class="sub">' + esc(tr(isAdmin() ? 'Add a penalty where you see fit. Call the customer first.' : 'The admin decides the penalty. Call the customer.')) + '</p><div class="tiles">' + old.slice(0, 120).map(t => tile(t, stt(t))).join('') + '</div>' : '<div class="note ok">✓ ' + esc(tr('Nothing waiting that long.')) + '</div>') + '</details>';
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
    const rec = { id, s: CHK.s, st: CHK.st, end: now, by: AUTH.name, items: items.filter(x => x.got == null || x.got < x.exp).slice(0, 250).map(x => ({ no: x.no, exp: x.exp, got: x.got, note: x.note })), extra: CHK.extra.slice(0, 60).map(e => ({ no: e.no, q: e.q, note: e.note.slice(0, 80) })), sum: { n: S0.n, ok: S0.ok, bad: S0.bad, open: S0.open, got: S0.got, exp: S0.exp } };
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
  const places = () => shopIdx().concat(isAdmin() ? [HUB] : []);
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
      h += '<div class="seg" role="group" aria-label="' + esc(tr('Report')) + '">' + [['money', 'Money'], ['work', 'Work'], ['costs', 'Monthly costs']].map(x => '<button type="button" data-a="cv" data-v="' + x[0] + '" aria-pressed="' + (CV === x[0]) + '">' + esc(tr(x[1])) + '</button>').join('') + '</div>';
      if (CV !== 'costs') {
        if (!CASH.k || (CASH.k[0] === 'E') !== (RCAL() === 'et')) CASH.k = rKey(D8.monthKey(today(), RCAL()));
        h += '<div class="row" style="margin-top:10px"><button type="button" class="ib" data-a="cashm" data-v="-1" aria-label="' + esc(tr('Previous month')) + '">‹</button><b class="grow" style="text-align:center">' + esc(D8.monthLabel(CASH.k)) + (CASH.k[0] === 'E' && +CASH.k.slice(-2) === 12 ? ' + ' + esc(D8.etMonthName(13)) : '') + '</b><button type="button" class="ib" data-a="cashm" data-v="1" aria-label="' + esc(tr('Next month')) + '">›</button></div>' +
          '<div class="chips" role="group" aria-label="' + esc(tr('Calendar')) + '" style="justify-content:center;margin-top:6px"><button type="button" data-a="rcal" data-v="et" aria-pressed="' + (RCAL() === 'et') + '">' + esc(tr('Ethiopian months')) + '</button><button type="button" data-a="rcal" data-v="eu" aria-pressed="' + (RCAL() === 'eu') + '">' + esc(tr('European months')) + '</button></div>';
      }
      if (CV === 'work') return h + vWork();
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
      '<tr><td>' + esc(SET.hub) + '</td><td>—</td><td>—</td><td>—</td><td>' + esc(money(hubE)) + '</td><td>' + esc(money(hubF)) + '</td><td>' + esc(money(-hubE - hubF)) + '</td></tr>' +
      '<tr class="tt"><td>' + esc(tr('Total')) + '</td><td>' + esc(money(ci)) + '</td><td>' + esc(money(pc)) + '</td><td>' + (pct(ci, pc) == null ? '—' : (ci >= pc ? '+' : '') + pct(ci, pc) + '%') + '</td><td>' + esc(money(ex)) + '</td><td>' + esc(money(fx)) + '</td><td>' + esc(money(pr)) + '</td></tr></table></div>';
    const cats = {}; EXP.filter(e => !e.del && e.d >= a && e.d <= z).forEach(e => { cats[e.cat] = (cats[e.cat] || 0) + (num(e.a) || 0); });
    ['rent', 'staff', 'bill'].forEach(t => { const v = fixedOf(null, a, z, t); if (v) cats[{ rent: 'Rent', staff: 'Salaries', bill: 'Monthly bills' }[t]] = v; });
    if (Object.keys(cats).length) { const cm = Math.max(...Object.values(cats)); h += '<h3>' + esc(tr('Where the money went')) + '</h3><div class="chart">' + Object.entries(cats).sort((x, y) => y[1] - x[1]).map(([c, v]) => '<div class="hbar"><span>' + esc(tr(c)) + '</span><span class="tr"><i style="width:' + Math.round(v / cm * 100) + '%;background:var(--warn)"></i></span><b>' + esc(money(v)) + '</b></div>').join('') + '</div>'; }
    return h;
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
    if (adm) {
      h += '<div class="card"><h3 style="margin-top:0">' + esc(tr('Shops: names and PINs')) + '</h3><p class="sub">' + esc(tr('To rename a shop, change its name here and tap Save. The new name shows on every phone.')) + '</p><label class="f"><span class="l">' + esc(tr('Shops in use')) + '</span><select id="st_n">' + [1, 2, 3, 4, 5, 6, 7, 8].map(n => '<option' + (n === SET.n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
        SET.stores.map((n, i) => '<div class="g2" style="align-items:end"' + (i >= SET.n ? ' hidden' : '') + '><label class="f"><span class="l">' + esc(tr('Shop')) + ' ' + (i + 1) + '</span><input id="st_' + i + '" maxlength="40" value="' + esc(n) + '"></label><label class="f"><span class="l">' + esc(tr('New PIN for this shop')) + '</span><input id="sp_' + i + '" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="' + esc(tr('leave empty to keep')) + '"></label></div>').join('') +
        '<label class="f"><span class="l">' + esc(tr('Name of the central washing place')) + '</span><input id="st_hub" maxlength="40" value="' + esc(SET.hub) + '"></label>' +
        '<div class="g2"><label class="f"><span class="l">' + esc(tr('Currency')) + '</span><input id="st_cur" maxlength="8" value="' + esc(SET.cur) + '"></label><label class="f"><span class="l">' + esc(tr('Usual days until ready')) + '</span><input id="st_dd" inputmode="numeric" value="' + SET.dd + '"></label></div>' +
        '<div class="g2"><label class="f"><span class="l">' + esc(tr('Flag a missing number after (days)')) + '</span><input id="st_gap" inputmode="numeric" value="' + SET.gapDays + '"></label><label class="f"><span class="l">' + esc(tr('Uncollected penalty after (days)')) + '</span><input id="st_old" inputmode="numeric" value="' + SET.oldDays + '"></label></div>' +
        '<button type="button" class="btn wide" data-a="savesettings">' + esc(tr('Save shops and settings')) + '</button></div>';
    }
    h += '<div class="card"><h3 style="margin-top:0">' + esc(tr('Signed in as')) + ' ' + esc(isAdmin() ? tr('Admin') : shopName(myStore())) + '</h3><p class="sub">' + esc(tr('Version')) + ' ' + VERSION + '</p>' +
      '<label class="f"><span class="l">' + esc(tr('Show dates first in')) + '</span></label><div class="seg" role="group"><button type="button" data-a="calset" data-v="eu" aria-pressed="' + (PREF.cal === 'eu') + '">' + esc(tr('European calendar')) + '</button><button type="button" data-a="calset" data-v="et" aria-pressed="' + (PREF.cal === 'et') + '">' + esc(tr('Ethiopian calendar')) + '</button></div>' +
      '<p class="sub">' + esc(tr('Today')) + ': ' + esc(both(today(), true)) + '</p>' +
      '<label class="f"><span class="l">' + esc(tr('Change my PIN')) + '</span><input id="mypin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="' + esc(tr('New PIN, 4 to 8 digits')) + '"></label><button type="button" class="btn ghost wide" data-a="mypin">' + esc(tr('Change PIN')) + '</button>' +
      '<button type="button" class="btn ghost wide" data-a="backup">' + IC.dl + esc(tr('Save a backup file')) + '</button>' +
      '<label class="f"><span class="l">' + esc(tr('Bring in a file from the old app')) + '</span><input type="file" id="oldfile" accept=".json,.txt,application/json"><small>' + esc(tr('A backup or a “Send to admin” file. Tickets are merged; nothing is lost.')) + '</small></label>' +
      '<button type="button" class="btn ghost wide" data-a="signout">' + esc(tr('Sign out')) + '</button></div>';
    if (adm) {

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
    if (sheet.k === 'tk') { const t = T.find(x => x.id === sheet.id); if (!t) { sheet = null; return renderSheet(); } h = '<div class="hd"><h2>#' + esc(t.no) + ' · ' + esc(shopName(t.s)) + '</h2><button type="button" class="ib" data-a="close" aria-label="' + esc(tr('Close')) + '">' + IC.x + '</button></div>' + card(t); }
    if (sheet.k === 'chk') { if (!CHK) { sheet = null; return renderSheet(); } h = chkSheet(); }
    if (sheet.k === 'chkview') { const r = (CHKS() || []).find(x => x.id === sheet.id); if (!r) { sheet = null; return renderSheet(); } h = chkView(r); }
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
    if (d.w) { const w = WH[d.k] = WH[d.k] || { edit: 1 }; w[d.w] = t.value; if (d.w === 'mode') { if (sheet && sheet.k === 'tk') renderSheet(); else render(); return; } }
    if (t.type === 'date') { const s = t.parentNode.querySelector('[data-et-for]'); if (s) s.textContent = t.value ? D8.etText(t.value, true) + ' · ' + D8.euText(t.value, true) : ''; }
    if (d.pm !== undefined) { const b = $('#' + t.id.slice(0, -1) + 'b'); if (b) b.hidden = t.value !== 'bank'; }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'sfilt') { SFILT = t.value; render(); }
    else if (t.dataset && t.dataset.cf) { CF[t.dataset.cf] = t.dataset.cf === 'at' ? +t.value : t.value; render(); }
    else if (t.id === 'st_n') { $$('[id^=st_]').forEach(() => {}); const n = +t.value; SET.stores.forEach((_, i) => { const r = $('#st_' + i); if (r) r.closest('.g2').hidden = i >= n; }); }
    else if (t.id === 'oldfile' && t.files && t.files[0]) { const r = new FileReader(); r.onload = () => importOld(r.result); r.readAsText(t.files[0]); t.value = ''; }
    else if (t.id === 'lmore') L.more = t.open;
  });
  document.addEventListener('toggle', e => { const d = e.target; if (!d.classList || !d.classList.contains('shopbox')) return; if (d.dataset.shop != null) STK.shut[+d.dataset.shop] = !d.open; else if (d.dataset.box === 'gaps') { STK.gaps = d.open; STK.gapsShut = !d.open; } else if (d.dataset.box === 'old') STK.old = d.open; }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'chkno') { const bb = $('[data-a=chkfind]'); if (bb) bb.click(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'lpin') login(); if (e.key === 'Escape' && sheet) { sheet = null; renderSheet(); } });
  document.addEventListener('click', async e => {
    if (e.target.id === 'langBtn' || e.target.closest('#langBtn') || e.target.id === 'langBtn2') { I18N.toggle(); return render(); }
    if (e.target.closest('#srchBtn')) { sheet = { k: 'search', q: '' }; return renderSheet(); }
    if (e.target.closest('#sync')) { if (Sync.state === 'auth') { pick = AUTH.user; AUTH = null; LS.del('lx_auth'); Sync.state = 'idle'; render(); const lp = $('#lpin'); if (lp) lp.focus(); return; } Sync.run(true); return; }
    if (e.target.id === 'sheet') { if (sheet && sheet.k === 'tk') { L.open = null; L.panel = ''; } sheet = null; return renderSheet(); }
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
      case 'gotogaps': tab = 'stock'; STK.gaps = true; render(); { const g = $('#gaps'); if (g) g.scrollIntoView(); } return;
      case 'stksec': e.preventDefault(); STK.sec = v; PREF.stkSec = v; LS.set('lx_pref', PREF); return render();
      case 'stkxf': STK.xf = STK.xf === v ? '' : v; return render();
      case 'stkmore': STK.more[+v] = 1; return render();
      case 'wedit': { const n = Date.now(); WH[b.dataset.k] = { edit: 1, d: today(), t: hhmm(n), mode: 'exact', a: hhmm(Math.max(n - 3 * 36e5, atTime(today(), '00:00'))), b: hhmm(n) }; return sheet && sheet.k === 'tk' ? renderSheet() : render(); }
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
      case 'washed': case 'sentgo': case 'unwash': case 'undoout': case 'unvoid': return act(a, t);
      case 'p-out': case 'p-col': case 'p-date': case 'p-rw': case 'p-part': case 'p-void': case 'p-pen': case 'p-pay': L.open = t.id; L.panel = a.slice(2); if (tab === 'list') renderListBody(); else render(); { const c = $('#t-' + CSS.escape(t.id)); if (c) c.scrollIntoView({ block: 'nearest' }); const i = c && c.querySelector('input'); if (i) i.focus(); } return;
      case 'pcancel': L.open = null; L.panel = ''; return tab === 'list' ? renderListBody() : render();
      case 'outgo': case 'colgo': case 'dategoo': case 'rwgo': case 'partgo': case 'voidgo': case 'pengo': case 'penrm': case 'paygo': if (t) act(a, t); return;
      case 'edit': sheet = null; renderSheet(); F = { eid: t.id, s: t.s, no: t.no, noAuto: false, c: t.c || '', ph: t.ph || '', mode: t.bulk ? 'count' : 'items', bq: t.bulk ? String(t.bulk.q) : '', ba: t.bulk ? String(t.bulk.a) : '', it: t.bulk ? [{ d: '', q: 1, p: '' }] : (t.it || []).map(x => ({ d: x.d, q: x.q, p: x.p })), sv: t.sv || '', star: !!t.star, nt: t.nt || '', pre: '', due: dueOf(t) || today(), kind: t.op ? 'open' : 'new', st: 'wash' }; tab = 'new'; L.open = null; render(); window.scrollTo(0, 0); return;
      case 'msg': sheet = { k: 'msg', id: t.id }; return renderSheet();
      case 'mkind': sheet.kind = v; return renderSheet();
      case 'mlang': sheet.lang = v; PREF.msgLang = v; LS.set('lx_pref', PREF); return renderSheet();
      case 'mcopy': try { await navigator.clipboard.writeText($('#mtxt').value); toast(tr('Copied')); } catch (x) { $('#mtxt').select(); } return;
      case 'close': if (sheet && sheet.k === 'tk') { L.open = null; L.panel = ''; } sheet = null; return renderSheet();
      case 'gopen': { const x = T.find(y => y.id === b.dataset.id); sheet = null; renderSheet(); tab = 'list'; L.q = x ? x.no : ''; L.st = 'all'; if (x && myStore() == null) L.s = 'all'; render(); return; }
      case 'calset': PREF.cal = v; window.CAL_FIRST = v; LS.set('lx_pref', PREF); CM.k = null; CASH.k = null; return render();
      case 'cm': CM.k = D8.monthShift(CM.k, +v); { const [x] = D8.monthRange(CM.k); CM.sel = x; } return render();
      case 'day': CM.sel = v; return render();
      case 'bmv': { const d = $('#bmd').value; if (!d) return toast(tr('Pick a date.')); const td = today(), sel = CM.sel, L0 = live().filter(x => (dueOf(x) === sel || (sel === td && !x.tout && dueOf(x) && dueOf(x) < td)) && ['wash', 'part', 'rewash'].indexOf(stt(x)) >= 0);
        L0.forEach(x => { const c = JSON.parse(JSON.stringify(x)); if (c.rw) c.rw.due = d; else c.due = d; lg(c, 'new date', d); saveTicket(c); }); toast(tr('Moved') + ' ' + L0.length); return render(); }
      case 'cashm': CASH.k = rShift(CASH.k, +v); return render();
      case 'cv': CV = v; return render();
      case 'rcal': PREF.rcal = v; LS.set('lx_pref', PREF); CASH.k = null; return render();
      case 'bartoggle': BAR_OPEN = !BAR_OPEN; return renderBar();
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
  window.LX = { get T() { return T; }, get CST() { return CST; }, fixedOf, costsDue, addMonths, HUB, get SET() { return SET; }, get DB() { return DB; }, put, nextNo, gapsFor, allGaps, dupOf, Sync, rebuild, render, tot, bal, cashIn, D8, importOld, Migrate };
})();
