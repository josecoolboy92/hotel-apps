/* Backup files: when the server or the internet is not working, staff can send everything on this phone
   (including changes not yet uploaded) as a file through Telegram. The owner or manager loads the file later,
   and it is merged into the server like a phone coming back online. Used by Reception and Costs. */
(function () {
  'use strict';
  function stamp(d) { const p = n => String(n).padStart(2, '0'); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()); }
  /* Make the file: what this phone shows now, plus what the server had when this phone last saved (to merge safely) */
  function make(opts) {
    const o = {
      kind: 'hotel-backup', format: 1, app: opts.app, at: new Date().toISOString(), by: opts.by, user: opts.user,
      version: opts.version || 0, unsent: !!opts.unsent, epoch: (opts.data && opts.data.epoch) || 0,
      base: opts.base || null, data: opts.data
    };
    return { name: 'hotel-' + opts.app + '-backup-' + stamp(new Date()) + '.json', text: JSON.stringify(o) };
  }
  /* Share the file: Telegram (or any app) on phones; a saved file on computers */
  async function share(file, title, type) {
    type = type || 'application/json';
    const C = window.Capacitor, P = C && C.Plugins;
    if (C && C.isNativePlatform && C.isNativePlatform() && P && P.Filesystem && P.Share) {
      const w = await P.Filesystem.writeFile({ path: file.name, data: file.text, directory: 'CACHE', encoding: 'utf8' });
      await P.Share.share({ title: title, text: title, files: [w.uri], dialogTitle: type === 'application/json' ? 'Send with Telegram' : title });
      return 'shared';
    }
    const blob = new Blob([file.text], { type: type });
    try {
      const f = new File([blob], file.name, { type: type });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: title, text: title }); return 'shared'; }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    return 'saved';
  }
  /* Read a chosen file and check it */
  function read(fileInput) {
    return new Promise((resolve, reject) => {
      const f = fileInput.files && fileInput.files[0];
      if (!f) { reject(new Error('Choose the backup file first.')); return; }
      const r = new FileReader();
      r.onload = () => {
        try { const o = JSON.parse(r.result); if (!o || o.kind !== 'hotel-backup' || !o.data) throw 0; resolve(o); }
        catch (e) { reject(new Error('That file is not a hotel backup file.')); }
      };
      r.onerror = () => reject(new Error('The file could not be read.'));
      r.readAsText(f);
    });
  }
  window.HotelBackup = { make: make, share: share, read: read };
})();
