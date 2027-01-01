/* The hotel's own videos, sent from this phone to the counter TV and the lobby page. A big file is made smaller on the phone first. */
(function () {
  'use strict';
  const q = (s, r) => (r || document).querySelector(s), t = s => I18N.t(s), MAX = 45e6, LONG = 300;
  const X = { file: null, busy: false, msg: '', pct: 0, stop: null };
  const src = v => SB_URL + '/storage/v1/object/public/hotel-videos/' + v.path, len = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  function card() {
    const L = S.pub ? S.pub.videos || [] : null;
    let h = '<h2 style="margin-top:26px">Videos</h2><p class="lead">Your own videos for the TV at the counter and the lobby page. Up to 5 minutes each, 30 in all.</p><form id="vdForm" class="card" novalidate><div class="err" role="alert" hidden></div>' +
      (X.busy ? '<p role="status" id="vdMsg">' + t(X.msg) + ' ' + X.pct + '%</p><progress id="vdBar" max="100" value="' + X.pct + '" style="width:100%"></progress><p class="sub" style="margin-top:8px">Keep this page open until it is finished.</p><button class="btn ghost wide" type="button" data-vd="stop">Stop</button>' :
      '<div class="row" style="margin-bottom:12px"><label class="btn ghost filebtn">Choose a video<input id="vd_file" type="file" accept="video/*" class="sr"></label></div><p class="sub" id="vd_name" style="margin-bottom:10px">' + (X.file ? '<span data-notr>' + esc(X.file.name) + ', ' + Math.round(X.file.size / 1e6) + ' MB</span>' : 'No video chosen yet.') + '</p>' +
      '<label class="f">Title<input id="vd_cap" maxlength="120" autocomplete="off"><small>Optional. Shown on the TV over the video.</small></label><button class="btn wide" type="submit">Send the video</button>') + '</form>';
    if (!L) return h;
    if (!L.length) return h + '<p class="note plain">No videos yet. The hotel film plays on the TV until you send your own; you can turn it off under Website and TV.</p>';
    return h + L.map((v, i) => '<form class="card vdOne" data-id="' + v.id + '" novalidate><video controls playsinline preload="none"' + (v.poster ? ' poster="' + esc(v.poster) + '"' : '') + ' src="' + esc(src(v)) + '" style="width:100%;max-height:300px;background:#000;border-radius:10px"></video><p class="sub" data-notr>' + len(v.secs || 0) + ', ' + Math.max(1, Math.round((v.bytes || 0) / 1e6)) + ' MB</p>' +
      '<label class="f">Title<input name="cap" maxlength="120" value="' + esc(v.caption || '') + '"></label><label class="check"><input type="checkbox" name="tv"' + (v.tv ? ' checked' : '') + '>Show on the TV</label><label class="check"><input type="checkbox" name="lobby"' + (v.lobby ? ' checked' : '') + '>Show on the lobby page</label><label class="check"><input type="checkbox" name="sound"' + (v.sound ? ' checked' : '') + '>Play with sound on the TV</label>' +
      '<div class="row"><button class="btn ghost" type="submit">Save</button>' + (i ? '<button class="btn ghost" type="button" data-vd="up">Move up</button>' : '') + (i < L.length - 1 ? '<button class="btn ghost" type="button" data-vd="down">Move down</button>' : '') + '<button class="btn warn" type="button" data-vd="del" data-path="' + esc(v.path) + '">Delete</button></div></form>').join('');
  }
  const _vp = viewPhotos; window.viewPhotos = function () { return _vp() + card(); };
  function prog(m, p) { X.msg = m; X.pct = Math.max(0, Math.min(100, Math.round(p))); const a = q('#vdMsg'), b = q('#vdBar'); if (a) a.textContent = t(m) + ' ' + X.pct + '%'; if (b) b.value = X.pct; }
  const fail = m => { const e = new Error(m); e.say = true; return e; };
  function openVideo(file) {
    return new Promise((ok, no) => { const v = document.createElement('video'), to = setTimeout(() => no(fail('This phone cannot read that video. Choose another one.')), 20000); v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.onloadeddata = () => { clearTimeout(to); if (!v.videoWidth) return no(fail('This phone cannot read that video. Choose another one.')); if (v.duration === Infinity) { v.currentTime = 1e7; v.ondurationchange = () => { if (isFinite(v.duration)) { v.currentTime = 0; ok(v); } }; setTimeout(() => ok(v), 3000); } else ok(v); };
      v.onerror = () => { clearTimeout(to); no(fail('This phone cannot read that video. Choose another one.')); }; v.src = URL.createObjectURL(file); });
  }
  const poster = v => { try { const c = document.createElement('canvas'), w = 360; c.width = w; c.height = Math.round(w * v.videoHeight / v.videoWidth); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', .7); return d.length < 118000 ? d : null; } catch (e) { return null; } };
  const seek = (v, s) => new Promise(r => { const to = setTimeout(r, 3000); v.onseeked = () => { clearTimeout(to); r(); }; v.currentTime = s; });
  /* many phones film in a format (HEVC) that most TVs cannot play */
  async function odd(file) { if (!/^video\/(mp4|webm)$/.test(file.type)) return true; const dec = new TextDecoder('latin1'); for (const p of [file.slice(0, 3e6), file.slice(Math.max(0, file.size - 3e6))]) if (/hvc1|hev1|dvh1/.test(dec.decode(await p.arrayBuffer()))) return true; return false; }
  async function smaller(v, secs) {
    const ty = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(x => window.MediaRecorder && MediaRecorder.isTypeSupported(x)); if (!ty) throw fail('This video is too big, and this phone cannot make it smaller. Send a shorter one.');
    const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k / 2) * 2; c.height = Math.round(v.videoHeight * k / 2) * 2; const g = c.getContext('2d'), st = c.captureStream(25);
    let ac = null; try { ac = new (window.AudioContext || window.webkitAudioContext)(); const d = ac.createMediaStreamDestination(); v.muted = false; ac.createMediaElementSource(v).connect(d); d.stream.getAudioTracks().forEach(a => st.addTrack(a)); } catch (e) { v.muted = true; }
    const rec = new MediaRecorder(st, { mimeType: ty, videoBitsPerSecond: Math.min(2500000, Math.floor(40e6 * 8 / secs) - 128000), audioBitsPerSecond: 96000 }), parts = []; rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    await seek(v, 0);
    return new Promise((ok, no) => { let on = true, last = -1, same = 0; const end = er => { if (!on) return; on = false; clearInterval(iv); X.stop = null; v.pause(); rec.onstop = () => { if (ac) ac.close(); st.getTracks().forEach(a => a.stop()); if (er) no(er); else ok(new Blob(parts, { type: ty.split(';')[0] })); }; try { rec.stop(); } catch (e) { no(er || e); } };
      X.stop = () => end(fail('Stopped.')); const iv = setInterval(() => { g.drawImage(v, 0, 0, c.width, c.height); prog('Making it smaller:', v.currentTime / secs * 100); if (v.currentTime === last) { if (++same > 500) end(fail('The phone stopped while making the video smaller. Keep the page open and try again.')); } else { same = 0; last = v.currentTime; } }, 40);
      v.onended = () => end(); rec.start(1000); v.play().catch(() => { v.muted = true; v.play().catch(e => end(e)); }); });
  }
  const edge = b => fetch(SB_URL + '/functions/v1/hotel-video', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, body: JSON.stringify(Object.assign({ user: S.user.id, pin: S.pin }, b)) }).then(r => r.json());
  function put(url, blob) { return new Promise((ok, no) => { const r = new XMLHttpRequest(); r.open('PUT', url); r.setRequestHeader('Content-Type', blob.type); r.upload.onprogress = e => { if (e.lengthComputable) prog('Sending:', e.loaded / e.total * 100); }; r.onload = () => r.status < 300 ? ok() : no(new Error('http ' + r.status)); r.onerror = r.onabort = () => no(X.cut ? fail('Stopped.') : new Error('net')); X.stop = () => { X.cut = true; r.abort(); }; X.cut = false; r.send(blob); }); }
  async function send(f) {
    const file = X.file, cap = q('#vd_cap').value.trim(), er = m => { X.busy = false; X.stop = null; render(); const b = q('#vdForm .err'); if (b) { b.textContent = t(m); b.hidden = false; b.scrollIntoView({ block: 'center' }); } };
    if (!file) { const b = f.querySelector('.err'); b.textContent = t('Choose a video first.'); b.hidden = false; return; }
    X.busy = true; X.msg = 'Getting ready:'; X.pct = 0; render(); let v = null, lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch (e) { /* not on this phone */ }
    try {
      v = await openVideo(file); const secs = isFinite(v.duration) ? v.duration : 60; if (secs > LONG + 1) throw fail('The video is longer than 5 minutes. Cut it shorter first.');
      await seek(v, Math.min(1, secs / 3)); const pic = poster(v); let blob = file; if (file.size > MAX || await odd(file)) { blob = await smaller(v, secs); if (blob.size > 49e6) throw fail('The video is still too big. Cut it shorter first.'); }
      const type = /webm/.test(blob.type) ? 'video/webm' : 'video/mp4'; if (blob.type !== type) blob = new Blob([blob], { type: type });
      prog('Sending:', 0); const s = await edge({ action: 'start', type: type, size: blob.size });
      if (!s || !s.ok) throw fail(s && s.error === 'full' ? 'There is no more room. Delete an old video first.' : s && s.error === 'too_big' ? 'The video is still too big. Cut it shorter first.' : 'That did not work. Try again.');
      await put(s.url, blob); const r = await A('add_video', { p_path: s.path, p_caption: cap, p_category: 'hotel', p_secs: Math.round(secs), p_poster: pic }); if (!r || !r.ok) throw fail('That did not work. Try again.');
      X.file = null; X.busy = false; X.stop = null; toast('The video is sent. The TV shows it within a few minutes.'); await loadPublic();
    } catch (e) { er(e && e.say ? e.message : 'No connection. Try again.'); }
    finally { if (v) { URL.revokeObjectURL(v.src); v.removeAttribute('src'); } if (lock) lock.release().catch(() => {}); }
  }
  document.addEventListener('change', e => { if (e.target.id === 'vd_file') { X.file = e.target.files[0] || null; const n = q('#vd_name'); if (X.file) n.innerHTML = '<span data-notr>' + esc(X.file.name) + ', ' + Math.max(1, Math.round(X.file.size / 1e6)) + ' MB</span>'; } });
  const act = async (id, set, say) => { try { const r = await A('set_video', { p_id: id, p_set: set }); if (!r.ok) { toast(failText(r)); return; } toast(say); await loadPublic(); } catch (x) { toast('No connection. Try again.'); } };
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-vd]'); if (!b) return; const a = b.dataset.vd, f = b.closest('.vdOne'), id = f && Number(f.dataset.id);
    if (a === 'stop') { if (X.stop) X.stop(); return; }
    if (a === 'up' || a === 'down') return act(id, { move: a === 'up' ? -1 : 1 }, 'Moved.');
    if (a === 'del') { if (!confirm(t('Delete this video?'))) return; b.disabled = true; try { const r = await edge({ action: 'remove', path: b.dataset.path }); if (!r.ok) { toast(failText(r)); b.disabled = false; return; } toast('Video deleted.'); await loadPublic(); } catch (x) { toast('No connection. Try again.'); b.disabled = false; } }
  });
  document.addEventListener('submit', e => { const f = e.target; if (f.id !== 'vdForm' && !(f.classList && f.classList.contains('vdOne'))) return; e.preventDefault(); e.stopImmediatePropagation();
    if (f.id === 'vdForm') { if (!X.busy) send(f); } else act(Number(f.dataset.id), { caption: f.cap.value, on_tv: f.tv.checked, on_lobby: f.lobby.checked, sound: f.sound.checked }, 'Video saved.'); }, true);
  window.addEventListener('beforeunload', e => { if (X.busy) { e.preventDefault(); e.returnValue = ''; } });
  window.HVideos = { X: X };
})();
