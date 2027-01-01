/* Five tabs instead of eight. Requests, Duties and Upkeep are together under "Work"; Staff and Website are together under "Hotel".
   The pages themselves are the same as before: S.view keeps its old names, so every button and lesson still opens the right page. */
(function () {
  'use strict';
  const G = { work: ['Work', [['req', 'Requests'], ['duties', 'Duties'], ['upkeep', 'Upkeep']]], hotel: ['Hotel', [['staff', 'Staff'], ['site', 'Website and TV']]] };
  const last = { work: 'req', hotel: 'staff' };
  const groupOf = v => Object.keys(G).find(g => G[g][1].some(x => x[0] === v));
  const on = () => isOwner();
  const _tabs = tabsFor;
  let all = [];
  window.tabsFor = function () {
    all = _tabs(); if (!on()) return all;
    const g0 = groupOf(S.view); if (g0) last[g0] = S.view;
    const out = []; all.forEach(x => { const g = groupOf(x[0]); if (!g) out.push(x); else if (!out.some(y => y.g === g)) { const t = [last[g], G[g][0]]; t.g = g; out.push(t); } });
    return out;
  };
  const count = v => { const t = now(); return v === 'req' ? S.requests.filter(q => q.status === 'waiting').length : v === 'duties' ? attention(t, false).length : v === 'upkeep' && window.COSTS_PLUS ? COSTS_PLUS.upkeepAlerts(t).length : 0; };
  const badge = n => n ? '<span class="badge" aria-label="' + n + ' to see">' + n + '</span>' : '';
  const _rt = renderTabs;
  window.renderTabs = function () {
    _rt(); if (!S.user || !on()) return;
    const b = [...document.querySelectorAll('#tabs [data-a="tab"]')].find(x => groupOf(x.dataset.v) === 'work'); if (!b) return;
    const o = b.querySelector('.badge'); if (o) o.remove(); b.insertAdjacentHTML('beforeend', badge(G.work[1].reduce((n, x) => n + count(x[0]), 0)));
  };
  const _rm = renderMain;
  window.renderMain = function () {
    _rm(); const g = S.user && on() && groupOf(S.view), m = document.getElementById('main'); if (!g || !m || m.querySelector('.grpnav')) return;
    m.insertAdjacentHTML('afterbegin', '<div class="grpnav" role="group" aria-label="' + G[g][0] + '">' + G[g][1].filter(x => all.some(y => y[0] === x[0])).map(x => '<button type="button" data-a="tab" data-v="' + x[0] + '" aria-pressed="' + (S.view === x[0]) + '">' + x[1] + badge(count(x[0])) + '</button>').join('') + '</div>');
  };
  const css = document.createElement('style');
  css.textContent = '.grpnav{display:flex;gap:8px;margin:0 0 14px}.grpnav button{flex:1;position:relative;min-height:48px;padding:6px 8px;border:1.5px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}.grpnav button[aria-pressed=true]{background:var(--action,#0E4F43);border-color:transparent;color:var(--on-action,#fff)}.grpnav .badge{position:static;display:inline-block;margin-left:6px}';
  document.head.appendChild(css);
})();
