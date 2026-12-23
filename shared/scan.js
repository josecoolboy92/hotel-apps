/* Makes photos small before they are sent.
   Receipts ("scan"): grey, faded ink made dark and grey paper made white, long side up to 1400 px, about 100–300 KB.
   Other photos (items, screenshots): colour, long side up to 1280 px, at most about 400 KB.
   Returns a data:image/jpeg;base64,… address. */
(function () {
  'use strict';
  function load(file) {
    return new Promise((ok, no) => { const url = URL.createObjectURL(file), img = new Image(); img.onload = () => { URL.revokeObjectURL(url); ok(img); }; img.onerror = () => { URL.revokeObjectURL(url); no(new Error('bad image')); }; img.src = url; });
  }
  async function shrink(file, opt) {
    opt = opt || {};
    if (!file || (file.type && !/^image\//.test(file.type))) throw new Error('not an image');
    const img = await load(file), grey = opt.grey !== false && opt.kind !== 'color', limit = grey ? 340000 : 540000;
    let max = grey ? 1400 : 1280;
    for (let round = 0; round < 4; round++, max = Math.round(max * 0.8)) {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
      if (grey) {
        const id = x.getImageData(0, 0, w, h), p = id.data, hist = new Uint32Array(256), n = w * h;
        for (let i = 0; i < p.length; i += 4) { const g = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8; p[i] = g; hist[g]++; }
        let lo = 0, hi = 255, acc = 0;
        for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * 0.01) { lo = v; break; } }
        acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > n * 0.01) { hi = v; break; } }
        const rg = Math.max(30, hi - lo);
        for (let i = 0; i < p.length; i += 4) { const v = Math.max(0, Math.min(255, Math.round((p[i] - lo) * 255 / rg))); p[i] = p[i + 1] = p[i + 2] = v; }
        x.putImageData(id, 0, 0);
      }
      for (let q = grey ? 0.62 : 0.72; q >= 0.32; q -= 0.1) { const d = c.toDataURL('image/jpeg', q); if (d.length <= limit) return d; }
    }
    throw new Error('too big');
  }
  const kb = dataUrl => Math.round((dataUrl.length - dataUrl.indexOf(',') - 1) * 3 / 4 / 1024);
  window.HScan = { shrink, kb };
})();
