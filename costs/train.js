/* Training in the management app: who watched, kept with the store keeper's or the manager's own records. */
(function () {
  'use strict';
  if (KEEP.indexOf('training') < 0) KEEP.push('training');
  const D = x => x instanceof Date ? x : new Date(x && x.$d !== undefined ? x.$d : x), sk = () => APP.name === 'store';
  window.TRAIN_CFG = { hide: () => isFin(), role: () => S.user ? (isFin() ? 'finance' : sk() ? 'store' : isOwner() ? 'owner' : 'manager') : 'manager', admin: () => !!(S.user && isAdm()),
    list: () => [].concat((REC_DATA && REC_DATA.training) || [], S.training || [], (STORE && STORE.training) || []).map(x => ({ role: x.role, name: x.name, t: +D(x.at), when: fmtDay(D(x.at)) })),
    save: async x => { if (!S.user || isFin()) return false; const r = { uid: uidNew(), at: now(), role: x.role, name: x.name, by: S.user.name }; if (sk()) { STORE.training = (STORE.training || []).concat([r]); } else S.training = (S.training || []).concat([r]); save(); return true; } };
})();
