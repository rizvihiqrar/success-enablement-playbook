// Builds the knowledge base search page, playbook/knowledge-base/search.html, from the articles and error-lookup.csv, so the page
// never drifts from them. One self-contained file: inline style and script, no network, no outside addresses.
//
// Run: node scripts/build-kb-search.js            writes the page
//      node scripts/build-kb-search.js --check    exits 1 when the checked-in page is not what the articles would build (line endings ignored)
//      --root <folder> and --out <file> point it somewhere else (the tests do). Exit 2 means a folder or file could not be read or written.
const fs = require('fs');
const path = require('path');
const { loadKb, InputError } = require('./kb-check.js');

// What the page needs from each article: title, area, symptom and the error texts that point to it.
function pageData({ articles, lookup }, warn = () => {}) {
  const ids = new Set(articles.map((a) => a.id));
  const errors = new Map(); // article id -> [{ error, meaning }]; a row for an article that is not there is never read
  for (const row of lookup.rows) {
    const [error, meaning, article] = row.cells.map((c) => c.trim());
    if (row.cells.length !== 3 || !error) { warn(`error-lookup.csv line ${row.line} is not a complete row, so the page leaves it out`); continue; }
    if (!ids.has(article)) { warn(`error-lookup.csv line ${row.line} (${error}) names article "${article}", which is not there, so the page leaves it out`); continue; }
    if (!errors.has(article)) errors.set(article, []);
    errors.get(article).push({ error, meaning });
  }
  return articles
    .map((a) => ({ id: a.id, title: a.fields.get('title') || a.id, area: a.fields.get('product_area') || '', symptom: a.symptom, errors: errors.get(a.id) || [] }))
    .sort((x, y) => x.title.localeCompare(y.title) || x.id.localeCompare(y.id));
}

// JSON that is safe inside a script tag: no < > & or line separators can end the tag or break the script.
const safeJson = (v) => JSON.stringify(v).replace(/[<>&\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

const STYLE = `
:root{--bg:#f7f8fa;--card:#fff;--text:#1c2430;--muted:#55606e;--line:#d5dbe3;--accent:#1f5fbf;--accent-text:#fff;--mark:#fff3b0}
@media (prefers-color-scheme:dark){:root{--bg:#12161c;--card:#1b212a;--text:#e8ecf1;--muted:#a6b0bd;--line:#333c49;--accent:#7db0ff;--accent-text:#12161c;--mark:#5a4b00}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 system-ui,"Segoe UI",Arial,sans-serif}
main{max-width:720px;margin:0 auto;padding:24px 16px 48px}
h1{font-size:1.5rem;margin:0 0 4px}
h2{font-size:1.1rem;margin:0 0 4px}
.sub,.hint{color:var(--muted);margin:0 0 16px}
form{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px}
label{display:block;font-weight:600;margin:0 0 4px;width:100%}
input[type=search]{flex:1 1 220px;min-height:44px;padding:8px 12px;font:inherit;color:var(--text);background:var(--card);border:1.5px solid var(--line);border-radius:8px}
button{min-height:44px;min-width:44px;padding:8px 16px;font:inherit;border-radius:8px;cursor:pointer;border:1.5px solid var(--accent)}
button.primary{background:var(--accent);color:var(--accent-text)}
button.plain{background:var(--card);color:var(--text);border-color:var(--line)}
input:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
#count{font-weight:600;margin:12px 0}
ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}
li{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px}
li a{display:inline-flex;align-items:center;min-height:44px;color:var(--accent);font-weight:600;font-size:1.05rem}
.meta{color:var(--muted);font-size:.9rem;margin:0 0 6px}
.err{margin:6px 0 0;font-size:.95rem}
code{background:var(--mark);padding:1px 5px;border-radius:4px}
#empty{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px}
#empty[hidden]{display:none}
`.trim();

// The script is plain DOM calls and textContent only, so nothing from an article is ever read as HTML.
const SCRIPT = `
(function () {
  var data = JSON.parse(document.getElementById('kb-data').textContent);
  var form = document.getElementById('search-form');
  var box = document.getElementById('q');
  var list = document.getElementById('results');
  var count = document.getElementById('count');
  var empty = document.getElementById('empty');
  function text(el, s) { el.textContent = s; return el; }
  function make(tag, cls, s) { var el = document.createElement(tag); if (cls) el.className = cls; if (s !== undefined) el.textContent = s; return el; }
  function haystack(a) {
    return [a.id, a.title, a.area, a.symptom].concat(a.errors.map(function (e) { return e.error + ' ' + e.meaning; })).join(' ').toLowerCase();
  }
  function score(a, words) {
    var title = a.title.toLowerCase();
    var errs = a.errors.map(function (e) { return (e.error + ' ' + e.meaning).toLowerCase(); }).join(' ');
    var hay = haystack(a);
    var total = 0;
    for (var i = 0; i < words.length; i += 1) {
      if (hay.indexOf(words[i]) < 0) return 0;
      total += 1 + (title.indexOf(words[i]) >= 0 ? 3 : 0) + (errs.indexOf(words[i]) >= 0 ? 3 : 0);
    }
    return total;
  }
  function show(query) {
    var words = query.toLowerCase().split(/\\s+/).filter(Boolean);
    var found = [];
    data.forEach(function (a) {
      var s = words.length ? score(a, words) : 1;
      if (s > 0) found.push({ a: a, s: s });
    });
    found.sort(function (x, y) { return y.s - x.s || x.a.title.localeCompare(y.a.title); });
    list.textContent = '';
    found.forEach(function (f) {
      var a = f.a;
      var li = make('li');
      var h = make('h2');
      var link = make('a', '', a.title);
      link.setAttribute('href', encodeURIComponent(a.id) + '.md');
      h.appendChild(link);
      li.appendChild(h);
      li.appendChild(make('p', 'meta', a.area + ' \\u00b7 ' + a.id));
      if (a.symptom) li.appendChild(make('p', '', a.symptom));
      a.errors.forEach(function (e) {
        var hit = words.length && words.some(function (w) { return (e.error + ' ' + e.meaning).toLowerCase().indexOf(w) >= 0; });
        if (!words.length || !hit) return;
        var p = make('p', 'err');
        p.appendChild(make('code', '', e.error));
        p.appendChild(document.createTextNode(' ' + e.meaning));
        li.appendChild(p);
      });
      list.appendChild(li);
    });
    var n = found.length;
    if (!words.length) text(count, n + (n === 1 ? ' Article' : ' Articles'));
    else text(count, n === 0 ? 'No Results' : n + (n === 1 ? ' Result' : ' Results'));
    empty.hidden = n !== 0;
  }
  form.addEventListener('submit', function (ev) { ev.preventDefault(); show(box.value); });
  box.addEventListener('input', function () { show(box.value); });
  document.getElementById('clear').addEventListener('click', function () { box.value = ''; show(''); box.focus(); });
  document.getElementById('all').addEventListener('click', function () { box.value = ''; show(''); box.focus(); });
  show('');
})();
`.trim();

function buildPage(kb, warn) {
  const data = pageData(kb, warn);
  return [
    '<!DOCTYPE html>',
    '<html lang="en-CA">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="color-scheme" content="light dark">',
    '<title>Tasklane Support Knowledge Base</title>',
    '<!-- Built by scripts/build-kb-search.js from the articles and error-lookup.csv. Do not edit by hand: run npm run kb:build. -->',
    `<style>\n${STYLE}\n</style>`,
    '</head>',
    '<body>',
    '<main>',
    '<h1>Tasklane Support Knowledge Base</h1>',
    '<p class="sub">Search by the words a customer uses, or by the error text or code on their screen. Every example here is invented.</p>',
    '<form id="search-form" role="search">',
    '<label for="q">Search Articles And Errors</label>',
    '<input id="q" type="search" autocomplete="off" placeholder="For example: E-1002 or reminder">',
    '<button class="primary" type="submit">Search</button>',
    '<button class="plain" type="button" id="clear">Clear</button>',
    '</form>',
    '<p id="count" role="status" aria-live="polite"></p>',
    '<noscript><p>This page needs JavaScript to search. The articles are in this folder as Markdown files.</p></noscript>',
    '<div id="empty" hidden>',
    '<h2>No Results</h2>',
    '<p>Nothing matched. Try fewer words, one word from the customer\'s own message, or only the code, such as E-1002. Check the spelling too.</p>',
    '<button class="plain" type="button" id="all">Show All Articles</button>',
    '</div>',
    '<ul id="results"></ul>',
    '</main>',
    `<script type="application/json" id="kb-data">${safeJson(data)}</script>`,
    `<script>\n${SCRIPT}\n</script>`,
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

const lf = (s) => s.replace(/\r\n?/g, '\n');

function parseArgs(argv) {
  const known = ['--root', '--out', '--check'];
  const flags = new Map();
  for (let i = 0; i < argv.length; i += 1) {
    if (!known.includes(argv[i])) throw new InputError(`Unknown option ${argv[i]}. Use ${known.join(', ')}.`);
    if (argv[i] === '--check') flags.set('--check', true);
    else {
      if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new InputError(`${argv[i]} needs a value`);
      flags.set(argv[i], argv[i + 1]);
      i += 1;
    }
  }
  const root = path.resolve(flags.get('--root') ?? path.join(__dirname, '..', 'playbook', 'knowledge-base'));
  return { root, out: path.resolve(flags.get('--out') ?? path.join(root, 'search.html')), check: flags.has('--check') };
}

if (require.main === module) {
  try {
    const { root, out, check } = parseArgs(process.argv.slice(2));
    const page = buildPage(loadKb(root), (m) => console.error(`Warning: ${m}`));
    if (check) {
      let have = null;
      try { have = lf(fs.readFileSync(out, 'utf8').replace(/^\uFEFF/, '')); } catch (e) {
        if (e.code !== 'ENOENT') throw new InputError(`Cannot read ${out}: ${e.code || e.message}`); // only a file that is not there counts as missing
      }
      if (have === page) console.log(`Knowledge base search page is current: ${path.basename(out)}`);
      else { console.log(`Knowledge base search page is out of date or missing: ${path.basename(out)}. Run npm run kb:build.`); process.exitCode = 1; }
    } else {
      try { fs.writeFileSync(out, page); } catch (e) { throw new InputError(`Cannot write ${out}: ${e.code || e.message}`); }
      console.log(`Wrote ${path.basename(out)}`);
    }
  } catch (e) {
    if (!(e instanceof InputError)) throw e;
    console.error(`Knowledge base search page: ${e.message}`);
    process.exitCode = 2;
  }
}

module.exports = { buildPage, pageData, safeJson };
