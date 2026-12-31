// The Guide Catalog: reads catalog.json (built from the guides by scripts/build-catalog.js) and draws the table, the search box
// and the topic chips. Everything from the file goes in with textContent, never as HTML.
var PlaybookCatalog = (function () {
  var FIRST = 10;
  var TAGS = ['t-a', 't-b', 't-c', 't-d', 't-e', 't-f'];

  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // Every word typed must appear somewhere in the guide's title, description, topic, owner or version.
  function matches(guide, topic, query) {
    if (topic !== 'All' && guide.topic !== topic) return false;
    var hay = [guide.title, guide.description, guide.topic, guide.owner, guide.version].join(' ').toLowerCase();
    return query.toLowerCase().split(/\s+/).filter(Boolean).every(function (w) { return hay.indexOf(w) > -1; });
  }

  function load() {
    return fetch('catalog.json').then(function (r) {
      if (!r.ok) throw new Error('catalog.json ' + r.status);
      return r.json();
    });
  }

  function mount(data) {
    var guides = data.guides;
    var body = document.getElementById('tb');
    var table = document.getElementById('table');
    var chips = document.getElementById('chips');
    var input = document.getElementById('q');
    var count = document.getElementById('cnt');
    var empty = document.getElementById('empty');
    var more = document.getElementById('more');
    var topic = 'All';
    var expanded = false;

    ['All'].concat(data.topics).forEach(function (t) {
      var b = make('button', '', t);
      b.type = 'button';
      b.dataset.topic = t;
      b.setAttribute('aria-pressed', String(t === 'All'));
      chips.appendChild(b);
    });

    function row(g) {
      var tr = make('tr');
      var th = make('th');
      th.scope = 'row';
      var a = make('a', 'gt', g.title);
      a.href = g.url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.appendChild(make('span', 'sr-only', ' (opens the guide on GitHub)'));
      th.appendChild(a);
      th.appendChild(make('span', 'gd', g.description));
      var tdTopic = make('td');
      tdTopic.dataset.label = 'Topic';
      tdTopic.appendChild(make('span', 'tag ' + TAGS[data.topics.indexOf(g.topic) % TAGS.length], g.topic));
      var tdOwner = make('td', 'owner', g.owner);
      tdOwner.dataset.label = 'Owner';
      var tdDate = make('td');
      tdDate.dataset.label = 'Reviewed';
      var time = make('time', '', g.last_reviewed);
      time.dateTime = g.last_reviewed;
      tdDate.appendChild(time);
      var tdVer = make('td', '', g.version);
      tdVer.dataset.label = 'Version';
      [th, tdTopic, tdOwner, tdDate, tdVer].forEach(function (c) { tr.appendChild(c); });
      return tr;
    }

    function draw() {
      var found = guides.filter(function (g) { return matches(g, topic, input.value); });
      var shown = expanded ? found : found.slice(0, FIRST);
      body.replaceChildren.apply(body, shown.map(row));
      table.hidden = !found.length;
      empty.hidden = found.length > 0;
      count.textContent = shown.length + ' of ' + guides.length + ' guides';
      more.hidden = shown.length >= found.length;
      more.textContent = 'Show all ' + found.length + ' guides';
    }

    chips.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      topic = b.dataset.topic;
      Array.prototype.forEach.call(chips.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); });
      draw();
    });
    input.addEventListener('input', draw);
    more.addEventListener('click', function () {
      expanded = true;
      draw();
      // The button disappears, so the keyboard position moves to the first guide that was not shown before.
      var link = body.querySelectorAll('.gt')[FIRST];
      if (link) link.focus();
    });
    draw();
  }

  // Looks a guide up by its path, such as playbook/troubleshooting/cannot-sign-in.md.
  function finder(data) {
    var byPath = {};
    ((data && data.guides) || []).forEach(function (g) { byPath[g.path] = g; });
    return function (path) {
      return byPath[path] || { path: path, title: 'the guide', topic: '', url: 'https://github.com/rizvihiqrar/success-enablement-playbook/blob/main/' + path };
    };
  }

  return { load: load, mount: mount, finder: finder, matches: matches };
})();

if (typeof module !== 'undefined') module.exports = PlaybookCatalog;
