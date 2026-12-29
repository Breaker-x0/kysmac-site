/* Brand names: change a name here, then run "node brands.js" before deploying.
   Trading and services page folders use the lowercase form of their names. */
(function () {
  'use strict';
  const BRAND_NAMES = {
    group: 'Kysmac',
    trading: 'Stoiq',
    services: 'Tickd'
  };

  const slug = name => name.toLowerCase().replace(/\s+/g, '-');
  const escape = s => s.replace(/[.*+?^()|[\]\\{}]/g, '\\$&');

  function fill(value) {
    const tokens = {
      '{{AI}}': BRAND_NAMES.trading,
      '{{AI_UPPER}}': BRAND_NAMES.trading.toUpperCase(),
      '{{GROUP}}': BRAND_NAMES.group,
      '{{GROUP_UPPER}}': BRAND_NAMES.group.toUpperCase(),
      '{{SERVICES}}': BRAND_NAMES.services,
      '{{SERVICES_UPPER}}': BRAND_NAMES.services.toUpperCase()
    };
    return String(value).replace(/[{][{][A-Z_]+[}][}]/g, token => tokens[token] || token);
  }

  function replaceNames(value, previous) {
    let v = fill(value);
    if (!previous) return v;
    const map = new Map();
    Object.keys(BRAND_NAMES).forEach(key => {
      const old = previous[key];
      const now = BRAND_NAMES[key];
      if (old === now) return;
      map.set(old, now);
      map.set(old.toUpperCase(), now.toUpperCase());
      if (key !== 'group') map.set(slug(old), slug(now));
    });
    if (!map.size) return v;
    const keys = Array.from(map.keys()).sort((a, b) => b.length - a.length);
    const re = new RegExp('(^|[^A-Za-z0-9_])(' + keys.map(escape).join('|') + ')(?![A-Za-z0-9_])', 'g');
    return v.replace(re, (_, before, match) => before + map.get(match));
  }

  function readPrevious(html) {
    const m = html.match(/<html\b[^>]*\bdata-brands='([^']*)'/);
    return m ? JSON.parse(m[1]) : null;
  }

  if (typeof document !== 'undefined') {
    window.KYSMAC_BRANDS = Object.freeze(Object.assign({}, BRAND_NAMES));
    window.KYSMAC_AI = Object.freeze({ name: BRAND_NAMES.trading, fill: replaceNamesCached });
    function replaceNamesCached(text) { return fill(text); }

    function sync() {
      const html = document.documentElement;
      const raw = html.getAttribute('data-brands');
      const previous = raw ? JSON.parse(raw) : BRAND_NAMES;
      if (JSON.stringify(previous) === JSON.stringify(BRAND_NAMES)) return;
      const change = value => replaceNames(value, previous);
      const walker = document.createTreeWalker(html, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const n = walker.currentNode;
        if (n.parentElement && ['SCRIPT', 'STYLE'].includes(n.parentElement.tagName)) continue;
        const v = change(n.nodeValue);
        if (v !== n.nodeValue) n.nodeValue = v;
      }
      document.querySelectorAll('*').forEach(el => {
        Array.from(el.attributes).forEach(a => {
          if (a.name === 'data-brands' || a.name === 'class') return;
          const v = change(a.value);
          if (v !== a.value) el.setAttribute(a.name, v);
        });
      });
      document.querySelectorAll('[data-brand-mark]').forEach(el => {
        el.textContent = BRAND_NAMES[el.getAttribute('data-brand-mark')].charAt(0).toUpperCase();
      });
      html.setAttribute('data-brands', JSON.stringify(BRAND_NAMES));
    }
    window.KYSMAC_AI_SYNC = sync;
    // Run before other scripts read the page, after the document has been parsed.
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync);
    else sync();

    // Older homepage bookmarks point to trading sections.
    if (document.documentElement.hasAttribute('data-group-home')) {
      window.addEventListener('load', () => {
        const legacy = ['#money-report','#leak-report','#best','#savings','#discipline','#edge-engine','#manifesto','#algo-rules','#security','#pricing','#faq'];
        if (legacy.includes(location.hash)) {
          location.replace('./' + slug(BRAND_NAMES.trading) + '/' + location.hash);
        }
      });
    }
  } else if (typeof require !== 'undefined' && require.main === module) {
    const fs = require('fs');
    const path = require('path');
    const base = __dirname;
    const indexFile = path.join(base, 'index.html');
    const previous = readPrevious(fs.readFileSync(indexFile, 'utf8'));
    if (!previous) throw new Error('Missing data-brands in index.html');

    ['trading', 'services'].forEach(key => {
      const from = path.join(base, slug(previous[key]));
      const to = path.join(base, slug(BRAND_NAMES[key]));
      if (from !== to) {
        if (fs.existsSync(to)) throw new Error('Folder already exists: ' + to);
        fs.renameSync(from, to);
      }
    });

    const files = ['index.html', 'privacy.html', 'terms.html', '404.html', 'README.md'];
    ['trading', 'services'].forEach(key => {
      const dir = slug(BRAND_NAMES[key]);
      fs.readdirSync(path.join(base, dir)).forEach(f => {
        if (/\.(html|js)$/.test(f)) files.push(path.join(dir, f));
      });
    });

    files.forEach(file => {
      const full = path.join(base, file);
      if (!fs.existsSync(full)) return;
      let content = fs.readFileSync(full, 'utf8');
      const isHtml = file.endsWith('.html');
      const prev = isHtml ? (readPrevious(content) || previous) : previous;
      const protectedParts = [];
      if (isHtml) {
        content = content.replace(/<(svg|style)\b[\s\S]*?<\/\1>|class="[^"]*"|<html\b[^>]*>/g, part => {
          protectedParts.push(part);
          return '<!--KYSMAC_PROTECTED_' + (protectedParts.length - 1) + '-->';
        });
      }
      content = replaceNames(content, prev);
      if (isHtml) {
        content = content.replace(/<!--KYSMAC_PROTECTED_(\d+)-->/g, (_, i) => protectedParts[Number(i)]);
        content = content.replace(/(<span\b[^>]*\bdata-brand-mark="(group|trading|services)"[^>]*>)[^<]*(<\/span>)/g,
          (_, open, key, close) => open + BRAND_NAMES[key].charAt(0).toUpperCase() + close);
        content = content.replace(/\sdata-brands='[^']*'/, '');
        content = content.replace(/<html\b/, () => "<html data-brands='" + JSON.stringify(BRAND_NAMES) + "'");
      }
      fs.writeFileSync(full, content);
    });
    console.log('Updated brand names: ' + Object.values(BRAND_NAMES).join(', '));
  }
})();
