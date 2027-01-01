// Builds docs/catalog.json, the list the hub page shows in its Guide Catalog, from the guides in playbook/, so the page
// can never forget a guide. A guide is every .md file under playbook/ except folder README.md files and CHANGELOG.md.
//
// Run: node scripts/build-catalog.js            writes docs/catalog.json
//      node scripts/build-catalog.js --check    exits 1 when the checked-in file is not what the guides would build (line endings ignored)
//      --root <folder> and --out <file> point it somewhere else (the tests do). Exit 2 means a folder or file could not be read.
const fs = require('fs');
const path = require('path');

const REPO_URL = 'https://github.com/rizvihiqrar/success-enablement-playbook/blob/main/';
const LABELS = { 'ai-use': 'AI use', 'knowledge-base': 'Knowledge base', 'release-notes': 'Release notes' };
const MAX_DESCRIPTION = 150;
const MAX_SENTENCE = 240; // a whole first sentence reads better than a cut one
const MIN_DESCRIPTION = 30;

const topicLabel = (folder) => LABELS[folder] || folder.charAt(0).toUpperCase() + folder.slice(1);

function markdownFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? markdownFiles(full) : e.name.endsWith('.md') ? [full] : [];
  });
}

function split(text) {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text.replace(/\r\n/g, '\n'));
  if (!m) return { fm: {}, body: text.replace(/\r\n/g, '\n') };
  const fm = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) fm[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^(["'])(.*)\1$/, '$2');
  }
  return { fm, body: m[2] };
}

const plain = (s) => s
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/[*_`]/g, '')
  .replace(/\s+/g, ' ')
  .trim();

// Keeps the first sentence when it fits (up to MAX_SENTENCE); otherwise cuts at a word with an ellipsis.
function clip(s) {
  if (s.length <= MAX_DESCRIPTION) return s;
  const sentence = /^.{30,}?[.!?](?=\s|$)/.exec(s);
  if (sentence && sentence[0].length <= MAX_SENTENCE) return sentence[0];
  const cut = s.slice(0, MAX_DESCRIPTION - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '') + '\u2026';
}

// The first paragraph after the title: plain sentences only, not a list, a table, a quote, a code block or another heading.
// A paragraph shorter than MIN_DESCRIPTION (such as "Released 2026-11-09.") says too little, so the next one is used.
function firstParagraph(body) {
  const lines = body.split('\n');
  let i = lines.findIndex((l) => /^#\s/.test(l));
  i = i < 0 ? 0 : i + 1;
  let para = [];
  for (; i < lines.length; i += 1) {
    const l = lines[i];
    if (!l.trim()) {
      if (para.length && plain(para.join(' ')).length >= MIN_DESCRIPTION) break;
      para = [];
      continue;
    }
    if (/^(#|[-*>|]|\d+\.|```|<|!\[|\[!\[)/.test(l.trim())) { if (para.length) break; continue; }
    para.push(l.trim());
  }
  return plain(para.join(' '));
}

function buildCatalog(root) {
  const guides = [];
  for (const file of markdownFiles(root)) {
    const rel = path.relative(root, file).split(path.sep).join('/');
    if (path.basename(rel) === 'README.md' || rel === 'CHANGELOG.md') continue;
    const { fm, body } = split(fs.readFileSync(file, 'utf8'));
    const h1 = /^#\s+(.+)$/m.exec(body);
    const folder = rel.split('/')[0];
    const version = (/(\d+(?:\.\d+)*)\s*$/.exec(fm.applies_to || '') || [])[1] || '';
    guides.push({
      title: fm.title || (h1 ? plain(h1[1]) : rel),
      path: `playbook/${rel}`,
      url: REPO_URL + `playbook/${rel}`,
      topic: topicLabel(folder),
      owner: fm.owner || '',
      last_reviewed: fm.last_reviewed || '',
      applies_to: fm.applies_to || '',
      version,
      description: clip(fm.description || firstParagraph(body)),
    });
  }
  guides.sort((a, b) => b.last_reviewed.localeCompare(a.last_reviewed) || a.title.localeCompare(b.title) || a.path.localeCompare(b.path));
  return { count: guides.length, topics: [...new Set(guides.map((g) => g.topic))].sort(), guides };
}

const render = (catalog) => JSON.stringify(catalog, null, 2) + '\n';
const norm = (s) => s.replace(/\r\n/g, '\n');

function main(argv) {
  const arg = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fallback; };
  const root = path.resolve(arg('--root', path.join(__dirname, '..', 'playbook')));
  const out = path.resolve(arg('--out', path.join(__dirname, '..', 'docs', 'catalog.json')));
  let text;
  try { text = render(buildCatalog(root)); } catch (e) { console.error(`Could not read the guides: ${e.message}`); return 2; }
  if (argv.includes('--check')) {
    let current = '';
    try { current = fs.readFileSync(out, 'utf8'); } catch (e) { /* a missing file counts as out of date */ }
    if (norm(current) !== text) {
      console.error(`${path.relative(process.cwd(), out)} is out of date. Run: npm run catalog`);
      return 1;
    }
    console.log(`Catalog is up to date (${JSON.parse(text).count} guides).`);
    return 0;
  }
  try { fs.writeFileSync(out, text); } catch (e) { console.error(`Could not write ${out}: ${e.message}`); return 2; }
  console.log(`Wrote ${path.relative(process.cwd(), out)} with ${JSON.parse(text).count} guides.`);
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { buildCatalog, firstParagraph, render, main };
