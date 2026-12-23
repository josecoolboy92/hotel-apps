/* Management app: what the website, the lobby page and the counter TV show, room names, online booking and outside services. */
(function () {
  'use strict';
  const X = { c: null, loading: false, err: '' };
  const BASE = 'https://josecoolboy92.github.io/hotel-apps/';
  async function load() {
    if (X.loading) return; X.loading = true;
    try { const r = window.PRACTICE ? { ok: true, content: {} } : await rpc('get_outreach_content', { p_user: NET.user, p_pin: NET.pin }); X.c = r && r.ok ? r.content || {} : null; X.photos = r && r.ok ? r.photos || [] : []; X.err = r && r.ok ? '' : 'That did not load. Check the internet and open this tab again.'; }
    catch (e) { X.err = 'No connection. Open this tab again when you are online.'; }
    X.loading = false; render();
  }
  window.viewSite = function () {
    const h = '<h2 class="pg">Website and TV</h2><p class="pgsub">Choose what guests see on the website, the lobby page and the counter TV. Photos, the menu and the lobby words are added in the Outreach app.</p>';
    if (!X.c) { if (!X.err) load(); return h + '<p class="note ' + (X.err ? 'bad' : 'plain') + '">' + (X.err || 'Loading…') + '</p>' + (X.err ? '<button class="btn ghost" data-a="site-reload">Try again</button>' : ''); }
    return h + HSiteCfg.view(X.c, { base: BASE, photos: X.photos,
      photoData: id => rpc('public_photo', { p_id: id }),
      upload: async (file, k) => { if (window.PRACTICE) return { ok: false }; const d = await HScan.shrink(file, { grey: false }); return rpc('add_photo', { p_user: NET.user, p_pin: NET.pin, p_data: d, p_caption: '', p_category: k }); } });
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-a="site-reload"]')) { X.err = ''; load(); render(); } });
  document.addEventListener('submit', async e => {
    if (!e.target || e.target.id !== 'scfForm' || !X.c) return; e.preventDefault(); e.stopImmediatePropagation();
    const c = HSiteCfg.read(X.c), err = e.target.querySelector('.err'), btn = e.target.querySelector('[type=submit]');
    if (window.PRACTICE) { X.c = c; toast('Practice: not saved.'); return; }
    btn.disabled = true;
    try { const r = await rpc('set_outreach', { p_user: NET.user, p_pin: NET.pin, p_data: c }); btn.disabled = false;
      if (!r || !r.ok) { err.hidden = false; err.textContent = r && r.error === 'not_allowed' ? 'Only the owner and the manager can change this.' : 'That did not save. Try again.'; return; }
      X.c = c; toast(c.site && c.site.booking && !c.booking.on ? 'Saved. Online booking stays closed until a first account or Telebirr number is filled in.' : 'Saved. The website, lobby and TV change within a few minutes.'); render(); }
    catch (x) { btn.disabled = false; err.hidden = false; err.textContent = 'No connection. Try again.'; }
  }, true);
})();
