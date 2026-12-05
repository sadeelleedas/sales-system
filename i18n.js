// ==========================================================
// LANGUAGE ENGINE  (Arabic / English / 中文)
// You normally do not need to edit this file — edit translations.js instead.
// How it works: the site is written in Arabic. When the user picks another language,
// every Arabic text on the page (and in popups) is swapped using translations.js.
// Anything inside an element marked  translate="no"  (names, phones, addresses typed
// by users) is never changed.
// ==========================================================
(function(){
  const LANGS = {
    ar: { dir:'rtl', locale:'ar-JO', html:'ar'    },
    en: { dir:'ltr', locale:'en-GB', html:'en'    },
    zh: { dir:'ltr', locale:'zh-CN', html:'zh-CN' }
  };

  let lang = 'ar';
  try{
    const saved = localStorage.getItem('lang');
    if(saved && LANGS[saved]) lang = saved;
  }catch(e){}

  const AR_ANY = /[\u0600-\u06FF]/;
  const AR_LETTER = '\\u0620-\\u065F\\u0671-\\u06D3';
  const compiled = {};

  function escRe(s){ return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }

  function compile(l){
    const idx = l === 'en' ? 1 : 2;
    const map = new Map();
    I18N_DATA.forEach(r => map.set(r[0], r[idx]));
    const keys = Array.from(map.keys()).sort((a,b)=>b.length-a.length).map(escRe);
    // a key only matches when it is not glued to other Arabic letters (so short words never hit inside longer words)
    const re = new RegExp('(^|[^' + AR_LETTER + '])(' + keys.join('|') + ')(?![' + AR_LETTER + '])', 'g');
    compiled[l] = {
      map: map,
      re: re,
      pats: I18N_PATTERNS.map(p => [p[0], p[idx]]),
      exact: new Map(I18N_EXACT.map(r => [r[0], r[idx]]))
    };
  }
  compile('en'); compile('zh');

  function tr(s, l){
    l = l || lang;
    if(l === 'ar' || s === null || s === undefined) return s;
    s = String(s);
    if(!AR_ANY.test(s)) return s;
    const c = compiled[l];
    if(!c) return s;
    if(c.exact.has(s)) return c.exact.get(s);
    c.pats.forEach(p => { s = s.replace(p[0], p[1]); });
    return s.replace(c.re, (m, pre, key) => pre + c.map.get(key));
  }

  // ---------- popups (alert / confirm / prompt) ----------
  ['alert','confirm','prompt'].forEach(name=>{
    if(typeof window[name] !== 'function') return;
    const orig = window[name].bind(window);
    window[name] = function(msg){
      const args = Array.prototype.slice.call(arguments);
      args[0] = tr(msg === undefined ? '' : String(msg));
      return orig.apply(null, args);
    };
  });

  // ---------- translate the page ----------
  const SKIP_TAGS = { SCRIPT:1, STYLE:1, TEXTAREA:1, NOSCRIPT:1 };
  const ATTRS = ['placeholder', 'title', 'aria-label'];

  function inNoTranslate(node){
    for(let n = node.nodeType === 3 ? node.parentNode : node; n && n.nodeType === 1; n = n.parentNode){
      if(SKIP_TAGS[n.tagName]) return true;
      if(n.getAttribute('translate') === 'no') return true;
    }
    return false;
  }

  function renderText(node, skip){
    if(skip === undefined) skip = inNoTranslate(node);
    if(skip) return;
    const cur = node.nodeValue;
    if(node.__tr !== undefined && cur === node.__tr){
      // unchanged since we last wrote it: keep stored Arabic original
    } else {
      if(node.__ar === undefined && !AR_ANY.test(cur)) return;   // nothing to translate
      node.__ar = cur;                                           // new text written by the site
    }
    const target = lang === 'ar' ? node.__ar : tr(node.__ar);
    node.__tr = target;
    if(cur !== target) node.nodeValue = target;
  }

  function renderAttrs(el){
    ATTRS.forEach(a=>{
      if(!el.hasAttribute(a)) return;
      const cur = el.getAttribute(a);
      const kOrig = '__a_' + a, kLast = '__at_' + a;
      if(!(el[kLast] !== undefined && cur === el[kLast])){
        if(el[kOrig] === undefined && !AR_ANY.test(cur)) return;
        el[kOrig] = cur;
      }
      const target = lang === 'ar' ? el[kOrig] : tr(el[kOrig]);
      el[kLast] = target;
      if(cur !== target) el.setAttribute(a, target);
    });
  }

  function walk(node, skip){
    if(node.nodeType === 3){ renderText(node, skip); return; }
    if(node.nodeType !== 1) return;
    if(SKIP_TAGS[node.tagName] || node.getAttribute('translate') === 'no') return;
    renderAttrs(node);
    for(let c = node.firstChild; c; c = c.nextSibling) walk(c, false);
  }

  function applyLanguage(newLang, announce){
    if(!LANGS[newLang]) newLang = 'ar';
    lang = newLang;
    try{ localStorage.setItem('lang', lang); }catch(e){}
    const root = document.documentElement;
    root.setAttribute('lang', LANGS[lang].html);
    root.setAttribute('dir', LANGS[lang].dir);
    document.querySelectorAll('.lang-select').forEach(s => { s.value = lang; });
    walk(root);
    if(announce) window.dispatchEvent(new Event('langchange'));
  }

  function start(){
    document.querySelectorAll('.lang-select').forEach(s=>{
      s.addEventListener('change', e => applyLanguage(e.target.value, true));
    });
    const obs = new MutationObserver(muts=>{
      if(lang === 'ar') return;
      muts.forEach(m=>{
        if(m.type === 'childList'){
          m.addedNodes.forEach(n => {
            if(n.nodeType === 3) renderText(n);
            else if(!inNoTranslate(n)) walk(n);
          });
        } else if(m.type === 'characterData'){
          renderText(m.target);
        } else if(m.type === 'attributes'){
          if(!inNoTranslate(m.target)) renderAttrs(m.target);
        }
      });
    });
    obs.observe(document.documentElement, {
      childList:true, subtree:true, characterData:true,
      attributes:true, attributeFilter:ATTRS
    });
    applyLanguage(lang, false);
    if(lang !== 'ar') window.dispatchEvent(new Event('langchange'));
  }

  if(typeof document !== 'undefined' && document.addEventListener){
    // runs after script.js has been loaded (so script.js sees the original Arabic page)
    document.addEventListener('DOMContentLoaded', start);
  }

  window.tr = tr;
  window.localeCode = function(){ return LANGS[lang].locale; };
  window.getLang = function(){ return lang; };
  window.setLang = function(l){ applyLanguage(l, true); };
})();
