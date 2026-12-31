// Page wiring: the theme button (same key and icons as the portfolio; browsers keep it per site, so a choice made on the portfolio does not carry over), the two tabs with their deep links, and starting the
// catalog and the simulator.
(function () {
  var SUN = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/></svg>';
  var root = document.documentElement;
  var themeButton = document.getElementById('theme');

  function setTheme(t) {
    root.setAttribute('data-theme', t);
    var dark = t === 'dark';
    themeButton.innerHTML = dark ? SUN : MOON;
    var label = dark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    themeButton.setAttribute('aria-label', label);
    themeButton.title = label;
  }
  var saved;
  try { saved = localStorage.getItem('theme'); } catch (e) { /* no storage */ }
  if (saved !== 'dark' && saved !== 'light') saved = null;
  setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  themeButton.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem('theme', next); } catch (e) { /* no storage */ }
  });

  // Tabs: Left and Right move between them, Home and End jump, and the address bar follows (#catalog, #simulator).
  var views = ['catalog', 'simulator'];
  function show(view) {
    views.forEach(function (v) {
      var on = v === view;
      var tab = document.getElementById('tab-' + v);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      document.getElementById('p-' + v).hidden = !on;
    });
  }
  function fromHash() { var v = location.hash.slice(1); return views.indexOf(v) > -1 ? v : 'catalog'; }
  views.forEach(function (v, i) {
    var tab = document.getElementById('tab-' + v);
    tab.addEventListener('click', function () { history.replaceState(null, '', '#' + v); show(v); });
    tab.addEventListener('keydown', function (e) {
      var to = { ArrowRight: (i + 1) % views.length, ArrowLeft: (i + views.length - 1) % views.length, Home: 0, End: views.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      history.replaceState(null, '', '#' + views[to]);
      show(views[to]);
      document.getElementById('tab-' + views[to]).focus();
    });
  });
  // Other hashes, such as the Skip to Content link (#main), leave the current view alone.
  addEventListener('hashchange', function () { if (views.indexOf(location.hash.slice(1)) > -1) show(fromHash()); });
  show(fromHash());

  document.getElementById('n-simulator').textContent = SCENARIOS.length + ' scenarios';
  // The simulator starts whether or not the catalog loads; it only needs the catalog for guide titles.
  function failed() {
    document.getElementById('table').hidden = true;
    document.getElementById('load-error').hidden = false;
  }
  PlaybookCatalog.load().then(function (data) {
    PlaybookSimulator.mount(PlaybookCatalog.finder(data));
    try {
      document.getElementById('n-catalog').textContent = String(data.count);
      PlaybookCatalog.mount(data);
    } catch (e) { failed(); }
  }, function () {
    failed();
    PlaybookSimulator.mount(PlaybookCatalog.finder(null));
  });
})();
