/* ─────────────────────────────────────────────────────────────
   Site-wide search box. Loaded once by analytics.js on every page
   that uses the shared nav. It injects a small search field into the
   nav's tail; submitting goes to search.html?q=… (the results page).
   No-ops on pages without the shared nav (e.g. the Circuit Lab app).
   ───────────────────────────────────────────────────────────── */
(function () {
  function init() {
    var tail = document.querySelector('.tw-nav-inner .tw-nav-tail') || document.querySelector('.tw-nav-tail');
    if (!tail || document.getElementById('tw-search-form')) return;

    // Styles (injected once).
    if (!document.getElementById('tw-search-css')) {
      var st = document.createElement('style');
      st.id = 'tw-search-css';
      st.textContent =
        '.tw-search{display:flex;align-items:center;gap:0;border:2px solid var(--ink,#220111);border-radius:999px;background:#fff;overflow:hidden;height:38px}' +
        '.tw-search-input{border:0;outline:0;background:transparent;font:inherit;font-size:14px;color:var(--ink,#220111);padding:0 10px;width:132px;min-width:0}' +
        '.tw-search-input::placeholder{color:var(--text-2,#5A4A50)}' +
        '.tw-search-btn{border:0;background:transparent;cursor:pointer;display:grid;place-items:center;height:100%;padding:0 10px 0 4px;color:var(--ink,#220111)}' +
        '.tw-search-btn:hover{color:var(--orange,#FF7F32)}' +
        '@media (max-width:900px){.tw-search{width:100%}.tw-search-input{width:100%;flex:1}}';
      document.head.appendChild(st);
    }

    var f = document.createElement('form');
    f.id = 'tw-search-form';
    f.className = 'tw-search';
    f.setAttribute('role', 'search');
    f.action = 'search.html';
    f.method = 'get';
    f.innerHTML =
      '<input type="search" name="q" class="tw-search-input" placeholder="Search" ' +
      'aria-label="Search the site" autocomplete="off" maxlength="80">' +
      '<button type="submit" class="tw-search-btn" aria-label="Search" data-ga="site-search">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg></button>';

    // Keep the current query in the box if we're already on the results page.
    try {
      var q = new URLSearchParams(location.search).get('q');
      if (q && /search\.html$/.test(location.pathname)) f.querySelector('input').value = q;
    } catch (e) {}

    tail.insertBefore(f, tail.firstChild);
  }

  if (document.readyState !== 'loading') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
