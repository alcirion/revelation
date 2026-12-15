/* On-page correction mode for the Revelation translations (from the Latin and from the Greek).
   Edits are kept in this browser (localStorage); nothing is sent anywhere.
   Use Copy list or Download to get the corrections. */
(function () {
  var KEY = 'revelation-corrections';
  var m = /revelation_ch(\d+)\.html/.exec(location.pathname);
  var chap = m ? parseInt(m[1], 10) : null;
  var editing = false;
  var SEL = '.verse .english .t, .verse .english-gr .t';

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function clean(s) { return s.replace(/\s+/g, ' ').trim(); }
  function src(t) { return t.parentNode.classList.contains('english-gr') ? 'greek' : 'latin'; }
  function verseNo(t) { var n = t.parentNode.querySelector('.verse-num'); return n ? clean(n.textContent) : ''; }
  function keyOf(t) { return chap + '.' + verseNo(t) + '.' + src(t); }
  function all() { return Array.prototype.slice.call(document.querySelectorAll(SEL)); }

  var css = document.createElement('style');
  css.textContent =
    'body{padding-bottom:5.5rem !important}' +
    '#corr-bar{position:fixed;left:0;right:0;bottom:0;z-index:50;background:#fff;border-top:1px solid #e0ddd6;box-shadow:0 -2px 8px rgba(0,0,0,.06);padding:.6rem 1rem;display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;justify-content:center;font-family:"Source Sans 3",system-ui,sans-serif;font-size:.9rem;color:#5c5c5c}' +
    '#corr-bar button{font-family:inherit;font-size:.9rem;font-weight:600;padding:.4rem .9rem;border:1px solid #e0ddd6;background:#fff;color:#2c3e50;border-radius:6px;cursor:pointer}' +
    '#corr-bar button:hover{background:#f0eeea}' +
    '#corr-bar button.on{background:#2c3e50;color:#fff;border-color:#2c3e50}' +
    '#corr-bar .hint{flex-basis:100%;text-align:center;font-size:.8rem}' +
    'body.corr-editing .t{outline:1px dashed #b8a06a;background:#fffbea;cursor:text;border-radius:4px}' +
    '.t.corrected{background:#e9f3f1;border-radius:3px}' +
    'body.corr-editing .t.corrected{background:#fffbea}';
  document.head.appendChild(css);

  var bar = document.createElement('div');
  bar.id = 'corr-bar';
  bar.innerHTML =
    '<button type="button" id="corr-toggle" title="Click English lines to edit them">✎ Edit translation: off</button>' +
    '<span id="corr-count"></span>' +
    '<button type="button" id="corr-copy">Copy list</button>' +
    '<button type="button" id="corr-dl">Download</button>' +
    '<button type="button" id="corr-clear">Clear</button>' +
    '<span class="hint" id="corr-hint"></span>';
  document.body.appendChild(bar);

  function count() { return Object.keys(load()).length; }
  function view() { return document.body.getAttribute('data-view') || 'latin'; }
  function refresh() {
    var n = count();
    document.getElementById('corr-count').textContent = n + (n === 1 ? ' correction' : ' corrections') + ' saved in this browser';
    var t = document.getElementById('corr-toggle');
    t.textContent = '✎ Edit translation: ' + (editing ? 'on' : 'off'); t.className = editing ? 'on' : '';
    var v = view();
    document.getElementById('corr-hint').textContent = editing
      ? 'Click an English line, change it, press Enter to save (Esc cancels). ' +
        (v === 'both' ? 'Blue-ruled English is from the Latin, gold-ruled from the Greek.' : 'You are editing the English from the ' + (v === 'greek' ? 'Greek' : 'Latin') + '.')
      : '';
  }
  function markCorrected() {
    var o = load();
    all().forEach(function (t) { t.classList.toggle('corrected', !!o[keyOf(t)]); });
  }
  function applySaved() {
    var o = load();
    all().forEach(function (t) {
      t.dataset.text = clean(t.textContent);
      var r = o[keyOf(t)];
      if (r && (t.dataset.text === r.old || t.dataset.text === r['new'])) { t.textContent = r['new']; t.dataset.text = r['new']; }
    });
    markCorrected();
  }
  function commit(t) {
    var txt = clean(t.textContent);
    if (!txt) { t.textContent = t.dataset.text; return; }
    if (txt === t.dataset.text) { t.textContent = txt; return; }
    var o = load(), key = keyOf(t), rec = o[key];
    var base = rec ? rec.old : t.dataset.text;
    if (txt === base) delete o[key];
    else o[key] = { chapter: chap, verse: parseInt(verseNo(t), 10), source: src(t), old: base, 'new': txt };
    t.dataset.text = txt; t.textContent = txt; save(o); markCorrected(); refresh();
  }
  function setEditing(on) {
    editing = on;
    document.body.classList.toggle('corr-editing', on);
    all().forEach(function (t) {
      if (on) {
        try { t.contentEditable = 'plaintext-only'; if (t.contentEditable !== 'plaintext-only') t.contentEditable = 'true'; }
        catch (x) { t.contentEditable = 'true'; }
      } else { t.removeAttribute('contenteditable'); }
    });
    refresh();
  }
  function isT(e) { return editing && e.classList && e.classList.contains('t'); }
  document.addEventListener('focusout', function (ev) { if (isT(ev.target)) commit(ev.target); });
  document.addEventListener('keydown', function (ev) {
    var e = ev.target; if (!isT(e)) return;
    if (ev.key === 'Enter') { ev.preventDefault(); e.blur(); }
    else if (ev.key === 'Escape') { ev.preventDefault(); e.textContent = e.dataset.text; e.blur(); }
  });
  document.addEventListener('paste', function (ev) {
    if (!isT(ev.target)) return;
    ev.preventDefault();
    document.execCommand('insertText', false, clean((ev.clipboardData || window.clipboardData).getData('text')));
  });
  document.addEventListener('click', function (ev) {
    if (ev.target.id === 'corr-toggle') setEditing(!editing);
    else if (ev.target.closest && ev.target.closest('.toggle')) setTimeout(refresh, 0);
  });

  function exportText() {
    var o = load(), list = Object.keys(o).map(function (k) { return o[k]; });
    list.sort(function (a, b) { return a.chapter - b.chapter || a.verse - b.verse || (a.source < b.source ? -1 : 1); });
    var out = ['REVELATION TRANSLATION CORRECTIONS', 'Format: CHAPTER.VERSE SOURCE-OF-ENGLISH (latin = English from the Latin, greek = English from the Greek) / "-" old text / "+" new text', ''];
    list.forEach(function (r) {
      out.push(r.chapter + '.' + r.verse + ' ' + r.source);
      out.push('- ' + r.old);
      out.push('+ ' + r['new']);
      out.push('');
    });
    return out.join('\n');
  }
  document.getElementById('corr-copy').onclick = function () {
    if (!count()) { alert('No corrections yet.'); return; }
    var t = exportText();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); alert('Copied.'); } catch (e) { alert('Copy failed; use Download instead.'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { alert('Copied.'); }, fallback);
    else fallback();
  };
  document.getElementById('corr-dl').onclick = function () {
    if (!count()) { alert('No corrections yet.'); return; }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportText()], { type: 'text/plain' }));
    a.download = 'revelation-corrections.txt';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };
  document.getElementById('corr-clear').onclick = function () {
    if (!count()) return;
    if (confirm('Discard all saved corrections? Download or copy them first if you want to keep them.')) {
      try { localStorage.removeItem(KEY); } catch (e) {}
      location.reload();
    }
  };
  function init() { applySaved(); refresh(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
