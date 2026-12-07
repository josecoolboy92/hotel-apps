/* English / Amharic switch shared by all the hotel apps.
   The apps are written in English. When Amharic is chosen, every piece of screen text is looked up in
   the Amharic word list (am.js): first the whole text, then the sentence patterns with numbers and names in them.
   Text typed by people (guest names, notes) is never in the list, so it is left as it was typed.
   The choice is kept on each phone. */
(function () {
  'use strict';
  var KEY = window.I18N_KEY || 'hotel-lang';
  var lang = 'en';
  try { lang = localStorage.getItem(KEY) === 'am' ? 'am' : 'en'; } catch (e) { /* private mode: English */ }
  var D = window.AM_DICT || {};
  var PATS = (window.AM_PATTERNS || []).map(function (p) { return [new RegExp('^' + p[0] + '$'), p[1]]; });
  var WORDS = window.AM_WORDS || [];
  var lower = {};
  Object.keys(D).forEach(function (k) { lower[k.toLowerCase()] = D[k]; });

  /* One piece of text: exact, then without the end full stop, then the patterns, then small words like birr and month names */
  function one(t) {
    if (!t) return null;
    if (D[t] !== undefined) return D[t];
    var l = lower[t.toLowerCase()];
    if (l !== undefined) return l;
    var m = /^(.*?)([.:!?]|…)$/.exec(t);
    if (m && D[m[1]] !== undefined) return D[m[1]] + (m[2] === '.' ? '።' : m[2]);
    for (var i = 0; i < PATS.length; i++) {
      var x = PATS[i][0].exec(t);
      if (x) {
        return PATS[i][1].replace(/\$(\d)/g, function (_, n) { var v = x[Number(n)] || ''; var tv = /[A-Za-z]/.test(v) ? tr(v) : null; return tv !== null ? tv : words(v); });
      }
    }
    return null;
  }
  /* Sentences joined from several pieces: translate each sentence on its own */
  function tr(text) {
    var t = text.trim();
    if (!t || !/[A-Za-z]/.test(t)) return null;
    if (D[t] !== undefined) return D[t];
    var parts = t.split(/(?<=[.!?])\s+(?=[A-Z0-9“])/), whole = one(t), split = null;
    if (parts.length > 1) {
      var out = [], any = false;
      parts.forEach(function (p) { var x = one(p); if (x !== null) any = true; out.push(x !== null ? x : words(p)); });
      if (any) split = out.join(' ');
    }
    /* Keep whichever reading leaves less English */
    var latin = function (x) { return x === null ? 1e9 : (x.match(/[A-Za-z]/g) || []).length; };
    var r = latin(split) < latin(whole) ? split : whole;
    if (r !== null) return r;
    var w = words(t);
    return w !== t ? w : null;
  }
  function words(t) {
    var s = t;
    WORDS.forEach(function (w) { s = s.replace(w[0], w[1]); });
    return s;
  }
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CODE: 1 };
  var ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
  function walk(root) {
    if (lang !== 'am' || !root) return;
    if (root.nodeType === 3) { textNode(root); return; }
    if (root.nodeType !== 1 || SKIP[root.nodeName] || (root.closest && root.closest('[data-notr]'))) return;
    attrs(root);
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (n.nodeType === 1) return SKIP[n.nodeName] || n.hasAttribute('data-notr') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n, list = [];
    while ((n = tw.nextNode())) list.push(n);
    list.forEach(function (x) { if (x.nodeType === 3) textNode(x); else attrs(x); });
  }
  function textNode(n) {
    var p = n.parentNode;
    if (!p || SKIP[p.nodeName] || (p.closest && p.closest('[data-notr]'))) return;
    var v = n.nodeValue, r = tr(v);
    if (r !== null && r !== v.trim()) {
      /* A choice in a list keeps its English value, so what is saved does not depend on the language */
      if (p.nodeName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', v.trim());
      var lead = v.match(/^\s*/)[0], tail = v.match(/\s*$/)[0];
      n.__en = v; n.nodeValue = lead + r + tail; n.__am = n.nodeValue;
    }
  }
  function attrs(el) {
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute || !el.hasAttribute(a)) return;
      var v = el.getAttribute(a), r = tr(v);
      if (r !== null && r !== v) { (el.__en || (el.__en = {}))[a] = v; el.setAttribute(a, r); }
    });
  }
  function restore(root) {
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT), n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) { if (n.__en !== undefined && n.nodeValue === n.__am) n.nodeValue = n.__en; }
      else if (n.__en) { Object.keys(n.__en).forEach(function (a) { n.setAttribute(a, n.__en[a]); }); n.__en = null; }
    }
  }
  var obs = null;
  function start() {
    document.documentElement.lang = lang === 'am' ? 'am' : 'en';
    if (lang !== 'am') { if (obs) obs.disconnect(); return; }
    walk(document.body);
    if (!obs) obs = new MutationObserver(function (ms) {
      if (lang !== 'am') return;
      ms.forEach(function (m) {
        if (m.type === 'characterData') textNode(m.target);
        else if (m.type === 'attributes') attrs(m.target);
        else m.addedNodes.forEach(walk);
      });
    });
    obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  var api = {
    get lang() { return lang; },
    otherName: function () { return lang === 'am' ? 'English' : 'አማርኛ'; },
    t: function (s) { if (lang !== 'am') return s; var r = tr(s); return r === null ? s : r; },
    onChange: null,
    set: function (l) {
      lang = l === 'am' ? 'am' : 'en';
      try { localStorage.setItem(KEY, lang); } catch (e) { /* kept for this visit only */ }
      if (obs) obs.disconnect();
      if (lang === 'en') restore(document.body);
      if (api.onChange) api.onChange();
      start();
      if (lang === 'am') walk(document.body);
      document.title = api.t(api.baseTitle);
    },
    toggle: function () { api.set(lang === 'am' ? 'en' : 'am'); },
    walk: walk,
    baseTitle: document.title
  };
  window.I18N = api;
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  document.title = api.t(api.baseTitle);
})();
