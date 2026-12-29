
/* Kysmac Technologies — lightweight local language preference */
(function () {
  'use strict';
  const KEY = 'kysmac-language';
  const script = document.currentScript;
  const LANGS = {
    en: { name: 'English' },
    ta: { name: 'தமிழ்', file: 'i18n-ta.js', global: 'KYSMAC_TA', block: 'ta' },
  };
  const LANG_CODES = Object.keys(LANGS);
  const isTranslated = code => code !== 'en' && !!LANGS[code];
  let lang = 'en';
  let saved = null;
  let prompt = null;
  let observer = null;
  let timer = null;
  let loading = null;
  let request = 0;
  const nodes = new WeakMap();
  const attrs = new WeakMap();
  const blocks = new WeakMap();
  let dict = new Map();
  let blockMap = new Map();

  const norm = s => String(s).replace(/\s+/g, ' ').trim();
  try {
    const v = localStorage.getItem(KEY);
    if (LANG_CODES.includes(v)) saved = v;
  } catch (_) {}

  function save(v) {
    saved = v;
    try { localStorage.setItem(KEY, v); } catch (_) {}
  }

  const taPatterns = [
    [/^(\d{2}:\d{2}(?:–\d{2}:\d{2})?) IST$/, 'm', m => m[1] + ' இந்திய நேரம்'],
    [/^(\d+) entries in (\d+) min$/, 'm', m => m[2] + ' நிமிடங்களில் ' + m[1] + ' டிரேடுகள்'],
    [/^Peak (.+)$/, 'm', m => 'உச்சம் ' + m[1]],
    [/^Close: (.+)$/, 'm', m => 'முடிவு: ' + m[1]],
    [/^(₹[\d,]+) \/ yr$/, 'm', m => m[1] + ' / ஆண்டு'],
    [/^(₹[\d,]+) saved per month$/, 'm', m => 'மாதத்துக்கு ' + m[1] + ' சேமிப்புக்கு மாற்றம்'],
    [/^On your device · (.+)$/, 'm', m => 'உங்கள் சாதனத்தில் · ' + m[1]],
    [/^of loss came from$/, 'm', () => 'நஷ்டம்'],
    [/^trade\(s\) your rules would have blocked ·$/, 'm', () => 'தடுக்கப்பட்டிருக்கும் டிரேடுகள் ·'],
    [/^Could not read this file on your device: (.+)$/, 'm', m => 'இந்த CSV-ஐ உங்கள் சாதனத்தில் படிக்க முடியவில்லை: ' + tr(m[1])],
    [/^Re-entries within (\d+) min of a loss, size jumps after a loss, or trades placed during a 2\+ losing streak\.$/, 'm',
      m => 'நஷ்டத்துக்குப் பிறகு ' + m[1] + ' நிமிடங்களுக்குள் மீண்டும் செய்த டிரேடுகள், நஷ்டத்துக்குப் பின் அளவைக் கூட்டிய டிரேடுகள், அல்லது 2 அல்லது அதற்கு மேற்பட்ட தொடர் நஷ்டங்களுக்கிடையே செய்த டிரேடுகள்.'],
    [/^Entries opened within (\d+) seconds of the previous entry\.$/, 'm', m => 'முந்தைய டிரேடிலிருந்து ' + m[1] + ' வினாடிகளுக்குள் தொடங்கிய டிரேடுகள்.'],
    [/^Time-of-Day Leaks \((.+)\)$/, 'm', m => 'நேர வாரியான பணக் கசிவுகள் (' + m[1] + ')'],
    [/^(\d+) trades flagged · (.+)$/, 'm', m => m[1] + ' டிரேடுகள் கண்டறியப்பட்டன · ' + tr(m[2])],
    [/^(\d+) of (\d+) trades stayed inside your rules across (\d+) session\(s\)\.$/, 'm',
      m => m[3] + ' சந்தை நேரங்களில் செய்த ' + m[2] + ' டிரேடுகளில் ' + m[1] + ' டிரேடுகள் உங்கள் விதிகளுக்குள் இருந்தன.'],
    [/^(\d+) trades flagged \((\d+(?:\.\d+)?)% of sample\)$/, 'm', m => m[1] + ' டிரேடுகள் கண்டறியப்பட்டன (மாதிரியில் ' + m[2] + '%)']
  ];

  let patterns = taPatterns;
  const dictCache = {};

  function tr(value) {
    if (!isTranslated(lang)) return String(value);
    const key = norm(value);
    if (dict.has(key)) return dict.get(key);
    for (const [re, , fn] of patterns) {
      const m = key.match(re);
      if (m) return fn(m);
    }
    return String(value);
  }

  function excluded(el) {
    return !el || !!el.closest('script,style,noscript,[translate="no"],[data-i18n-skip]');
  }

  function restoreText(n) {
    const rec = nodes.get(n);
    if (rec) {
      if (n.nodeValue === rec.translated) n.nodeValue = rec.original;
      nodes.delete(n);
    }
  }

  function translateText(n) {
    const original = n.nodeValue;
    const key = norm(original);
    if (!key) return;
    const value = tr(key);
    if (value === key) return;
    const lead = original.match(/^\s*/)[0];
    const tail = original.match(/\s*$/)[0];
    const translated = lead + value + tail;
    nodes.set(n, { original, translated });
    n.nodeValue = translated;
  }

  const ATTRS = ['aria-label', 'alt', 'title', 'placeholder'];
  function translateAttrs(el) {
    const rec = attrs.get(el) || {};
    const list = el.matches('meta[name="description"],meta[property="og:title"],meta[property="og:description"],meta[name="twitter:title"],meta[name="twitter:description"]')
      ? ATTRS.concat('content') : ATTRS;
    for (const a of list) {
      if (!el.hasAttribute(a)) continue;
      let v = el.getAttribute(a);
      const old = rec[a];
      if (old && v === old.translated) v = old.original;
      delete rec[a];
      const next = isTranslated(lang) ? tr(v) : v;
      if (el.getAttribute(a) !== next) el.setAttribute(a, next);
      if (next !== v) rec[a] = { original: v, translated: next };
    }
    if (Object.keys(rec).length) attrs.set(el, rec);
    else attrs.delete(el);
  }

  function blockHtml(el, template) {
    const children = Array.from(el.childNodes).filter(n => n.nodeType === 1);
    const frag = document.createDocumentFragment();
    const re = /<(\d+)>([\s\S]*?)<\/\1>/g;
    let last = 0, m;
    while ((m = re.exec(template))) {
      if (m.index > last) frag.appendChild(document.createTextNode(template.slice(last, m.index)));
      const child = children[Number(m[1])].cloneNode(true);
      child.textContent = m[2];
      frag.appendChild(child);
      last = re.lastIndex;
    }
    if (last < template.length) frag.appendChild(document.createTextNode(template.slice(last)));
    return frag;
  }

  function replayTemplate(el) {
    // The replay sentence is generated from the user's loaded data.
    const strong = el.querySelector('strong');
    if (!strong) return null;
    const children = Array.from(el.childNodes);
    const elements = children.filter(n => n.nodeType === 1);
    if (elements.length !== 5 || !norm(strong.textContent).startsWith('Test on your past trades')) return null;
    const tpl = replayTemplates[lang];
    if (!tpl) return null;
    return {
      template: tpl
        .replace('{blocked}', elements[2].textContent)
        .replace('{loss}', elements[1].textContent)
        .replace('{rate}', elements[3].textContent)
        .replace('{note}', tr(elements[4].textContent))
    };
  }

  const replayTemplates = {
    ta: '<0>உங்கள் பழைய டிரேடுகளின் சோதனை:</0> உங்கள் விதிகள் தடுத்திருக்கும் <2>{blocked}</2> டிரேடுகளால் <1>{loss}</1> நஷ்டம் ஏற்பட்டது · விதிகளைக் கடைப்பிடித்த விகிதம்: <3>{rate}</3>. <4>{note}</4>'
  };

  const knownBlocks = new Set();
  function restoreAll() {
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    const list = [];
    while (walker.nextNode()) list.push(walker.currentNode);
    list.forEach(restoreText);
    for (const el of knownBlocks) {
      const rec = blocks.get(el);
      if (rec && el.innerHTML === rec.translated) {
        el.replaceChildren(...rec.original);
      }
      blocks.delete(el);
    }
    knownBlocks.clear();
    if (document.title) {
      const titleNode = document.querySelector('title');
      if (titleNode && titleOriginal !== null) {
        document.title = titleOriginal;
      }
    }
  }
  let titleOriginal = null;

  function apply() {
    if (observer) observer.disconnect();
    restoreAll();
    document.documentElement.lang = lang;
    if (document.title) {
      titleOriginal = document.title;
      if (isTranslated(lang)) document.title = tr(titleOriginal);
    }

    document.querySelectorAll('*').forEach(el => {
      if (!excluded(el)) translateAttrs(el);
    });

    if (isTranslated(lang)) {
      const candidates = Array.from(document.body.querySelectorAll('h1,h2,h3,p,li,div,section,ul,td,th'));
      for (const el of candidates) {
        if (excluded(el)) continue;
        let parent = el.parentElement, nested = false;
        while (parent) {
          if (knownBlocks.has(parent)) { nested = true; break; }
          parent = parent.parentElement;
        }
        if (nested) continue;
        let template = blockMap.get(norm(el.textContent));
        if (!template && el.id === 'replayVerdict') {
          const r = replayTemplate(el);
          if (r) template = r.template;
        }
        if (!template) continue;
        if (Array.from(el.children).some(c => norm(c.textContent) === norm(el.textContent) &&
            (blockMap.has(norm(c.textContent)) || c.id === 'replayVerdict'))) continue;
        // Prefer the deepest matching element; parent containers with identical text are rare,
        // but nested identical wrappers would still preserve content.
        const original = Array.from(el.childNodes);
        const fragment = blockHtml(el, template);
        el.replaceChildren(fragment);
        blocks.set(el, { original, translated: el.innerHTML });
        knownBlocks.add(el);
      }

      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
          let p = n.parentElement;
          if (excluded(p)) return NodeFilter.FILTER_REJECT;
          while (p) {
            if (knownBlocks.has(p)) return NodeFilter.FILTER_REJECT;
            p = p.parentElement;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      const textNodes = [];
      while (walker.nextNode()) textNodes.push(walker.currentNode);
      textNodes.forEach(translateText);
    }

    document.querySelectorAll('.lang-select').forEach(sel => { sel.value = lang; });
    if (observer) observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  function loadDict(code) {
    if (dictCache[code]) return Promise.resolve(dictCache[code]);
    const info = LANGS[code];
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = new URL(info.file, script.src).href;
      el.onload = () => {
        const data = window[info.global];
        if (!data) { reject(new Error(code + ' dictionary unavailable')); return; }
        const fill = v => window.KYSMAC_AI.fill(v);
        const entry = {
          dict: new Map(Object.entries(data.text).map(([k, v]) => [norm(fill(k)), fill(v)])),
          blockMap: new Map((data.blocks || []).map(b => [norm(fill(b.key)), fill(b[info.block] || b.t || b.ta)])),
          patterns: code === 'ta' ? taPatterns : compilePatterns(data.patterns || []),
          replay: data.replay || null
        };
        if (entry.replay) replayTemplates[code] = fill(entry.replay);
        dictCache[code] = entry;
        resolve(entry);
      };
      el.onerror = () => { el.remove(); reject(new Error(code + ' dictionary unavailable')); };
      document.head.appendChild(el);
    });
  }

  function compilePatterns(list) {
    // Each entry: [regex source, replacement template using $1..$9, optional list of group numbers to translate recursively]
    return list.map(([src, tpl, groups]) => [new RegExp(src), null, m => {
      return tpl.replace(/\$(\d)/g, (_, n) => {
        const val = m[Number(n)] || '';
        return groups && groups.includes(Number(n)) ? tr(val) : val;
      });
    }]);
  }

  async function choose(next, remember = true) {
    if (!LANG_CODES.includes(next)) return;
    const current = ++request;
    try {
      if (isTranslated(next)) {
        const entry = await loadDict(next);
        if (current !== request) return;
        dict = entry.dict;
        blockMap = entry.blockMap;
        patterns = entry.patterns;
      }
    } catch (_) {
      if (prompt) {
        const msg = prompt.querySelector('.lang-error');
        if (msg) msg.hidden = false;
      }
      document.querySelectorAll('.lang-select').forEach(sel => { sel.value = lang; });
      return;
    }
    if (current !== request) return;
    const changed = lang !== next;
    lang = next;
    if (remember) save(next);
    apply();
    if (remember && prompt) { prompt.remove(); prompt = null; }
    if (changed) document.dispatchEvent(new CustomEvent('kysmac:languagechange', { detail: { lang } }));
  }

  function makeSwitch(place) {
    const wrap = document.createElement('div');
    wrap.className = 'lang-switch lang-switch-' + place;
    wrap.setAttribute('translate', 'no');
    if (place === 'footer') {
      const label = document.createElement('span');
      label.className = 'lang-switch-label';
      label.textContent = 'Language / மொழி';
      wrap.appendChild(label);
    }
    const sel = document.createElement('select');
    sel.className = 'lang-select';
    sel.setAttribute('aria-label', 'Language / மொழி');
    LANG_CODES.forEach(code => {
      const o = document.createElement('option');
      o.value = code;
      o.lang = code;
      o.textContent = LANGS[code].name;
      sel.appendChild(o);
    });
    sel.value = lang;
    sel.addEventListener('change', () => choose(sel.value));
    wrap.appendChild(sel);
    return wrap;
  }

  function showPrompt() {
    prompt = document.createElement('aside');
    prompt.className = 'lang-prompt';
    prompt.setAttribute('translate', 'no');
    prompt.setAttribute('aria-label', 'Choose your language / உங்கள் மொழியைத் தேர்ந்தெடுங்கள்');
    const buttons = LANG_CODES.map(code =>
      '<button type="button" data-lang="' + code + '" lang="' + code + '">' + LANGS[code].name + '</button>').join('');
    prompt.innerHTML =
      '<div class="lang-prompt-title"><span lang="en">Choose your language</span></div>' +
      '<div class="lang-prompt-actions">' + buttons + '</div>' +
      '<div class="lang-prompt-note"><span lang="en">You can change this anytime from the language menu.</span></div>' +
      '<div class="lang-error" role="alert" hidden>Could not load that language. Please try again.</div>';
    prompt.querySelectorAll('button[data-lang]').forEach(b => b.addEventListener('click', () => choose(b.dataset.lang)));
    document.body.appendChild(prompt);
  }

  window.KysmacI18n = {
    t: tr,
    get lang() { return lang; },
    setLanguage: choose
  };

  function init() {
    window.KYSMAC_AI_SYNC();
    const nav = document.querySelector('header .nav-inner');
    if (nav) {
      let actions = nav.querySelector('.nav-actions');
      if (!actions) {
        actions = document.createElement('div');
        actions.className = 'nav-actions';
        let sibling = nav.firstElementChild ? nav.firstElementChild.nextElementSibling : null;
        nav.appendChild(actions);
        while (sibling && sibling !== actions) {
          const next = sibling.nextElementSibling;
          if (sibling.tagName !== 'SCRIPT') actions.appendChild(sibling);
          sibling = next;
        }
      }
      actions.insertBefore(makeSwitch('header'), actions.firstChild);
    }
    let footer = document.querySelector('footer .container') || document.querySelector('footer');
    if (!footer) {
      footer = document.createElement('footer');
      footer.className = 'lang-fallback-footer';
      const main = document.body;
      main.appendChild(footer);
    }
    footer.appendChild(makeSwitch('footer'));

    observer = new MutationObserver(records => {
      if (!isTranslated(lang)) return;
      const relevant = records.some(r => {
        const el = r.target.nodeType === 1 ? r.target : r.target.parentElement;
        return el && !excluded(el);
      });
      if (!relevant) return;
      clearTimeout(timer);
      timer = setTimeout(apply, 30);
    });
    observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });

    if (saved) choose(saved, false);
    else showPrompt();
  }

  window.addEventListener('storage', e => {
    if (e.key === KEY && LANG_CODES.includes(e.newValue)) choose(e.newValue, false).then(() => {
      saved = e.newValue;
      if (prompt) { prompt.remove(); prompt = null; }
    });
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
