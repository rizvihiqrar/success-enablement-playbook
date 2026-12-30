// Finds the same claim repeated on several guides, and the copies that drifted: a page that says the same thing but
// adds a condition the others leave out ("Reset links stop working after 24 hours." against "Reset links stop working.").
// Plain rules, read-only: the same pages always give the same findings. Every example is invented.
// The same algorithm is in the small-apps Workbench (Repeated Claim Finder); both run the same saved cases.
//
// Run: node scripts/repeated-claims.js          prints the report, always exits 0
//      node scripts/repeated-claims.js --strict exits 1 when at least one drifted claim is found
const fs = require('fs');
const path = require('path');

const LIMITS = { pages: 40, chars: 60000, sentences: 1200, minWords: 4, maxAdded: 8 };

// Words that put a limit or a requirement on a claim. A copy that adds one of these has changed what the claim promises.
const CONDITION_WORDS = ['if', 'unless', 'only', 'after', 'before', 'when', 'once', 'until', 'within', 'except', 'provided', 'while', 'never', 'always', 'at least', 'at most', 'no more than', 'no longer'];

const MARKS = /[*_`~]/g;
const ABBREVIATION = /\b(e\.g|i\.e|dr|mr|mrs|approx)\./gi;
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

// Words of a sentence, for comparing: lower case, no Markdown, no punctuation. A letter or digit in any language is a word character.
function words(sentence) {
  return clean(sentence).toLowerCase().replace(MARKS, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

// A page as sentences. Front matter, headings, code fences and table rules are skipped; list marks come off; a table row
// is read cell by cell; a link keeps its text.
function sentencesOf(text) {
  let t = (typeof text === 'string' ? text : '').replaceAll('\r\n', '\n');
  t = t.replace(/^---\n[\s\S]*?\n---\n/, '');
  const out = [];
  let fence = false;
  for (const raw of t.split('\n')) {
    const line = raw.trim();
    if (/^(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence || !line || /^#{1,6}(\s|$)/.test(line) || /^\|?[\s:|-]+\|?$/.test(line) || /^(-{3,}|={3,}|\*{3,})$/.test(line)) continue;
    let body = line.replace(/^(>\s*)+/, '').replace(/^([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/, '');
    body = body.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, ' ');
    // A table row is its cells, each read on its own.
    const parts = body.startsWith('|') ? body.split('|') : [body];
    // A full stop after an abbreviation (e.g. i.e. etc. vs. Dr.) is not the end of a sentence.
    for (const part of parts) for (const s of part.replace(ABBREVIATION, '$1\u0001').split(/(?<=[.!?])\s+(?=[\p{Lu}\p{N}"'(\[])/u)) {
      const c = clean(s.replaceAll('\u0001', '.'));
      if (words(c).length >= LIMITS.minWords) out.push(c);
    }
  }
  return out;
}

// Are all the words of `a` in `b`, in the same order? Returns the words of `b` that `a` does not have, or null.
function extraWords(a, b) {
  const added = [];
  let i = 0;
  for (const w of b) {
    if (i < a.length && w === a[i]) i += 1; else added.push(w);
  }
  return i === a.length ? added : null;
}
const hasCondition = (added) => {
  const phrase = ` ${added.join(' ')} `;
  return CONDITION_WORDS.some((c) => phrase.includes(` ${c} `));
};

function find(pagesIn) {
  const src = Array.isArray(pagesIn) ? pagesIn : [];
  const issues = [];
  const pages = [];
  for (const p of src) {
    if (!p || typeof p !== 'object') continue;
    const name = clean(p.name).slice(0, 80) || `Page ${pages.length + 1}`;
    const text = typeof p.text === 'string' ? p.text : '';
    if (!clean(text)) continue;
    if (pages.length >= LIMITS.pages) { issues.push(`Only the first ${LIMITS.pages} pages were read.`); break; }
    if (text.length > LIMITS.chars) issues.push(`Only the first ${LIMITS.chars.toLocaleString('en-CA')} characters of ${name} were read.`);
    pages.push({ name, text: text.slice(0, LIMITS.chars) });
  }
  const seenNames = new Map();
  for (const p of pages) { // two pages with one name stay apart
    const k = p.name.toLowerCase();
    const n = (seenNames.get(k) ?? 0) + 1;
    seenNames.set(k, n);
    if (n > 1) p.name = `${p.name} (${n})`;
  }
  if (pages.length < 2) return { state: pages.length ? 'one-page' : 'empty', issues };

  // Every sentence once per page: the same sentence twice on one page is one claim on that page.
  let all = [];
  for (const p of pages) {
    const seen = new Set();
    for (const s of sentencesOf(p.text)) {
      const w = words(s);
      const key = w.join(' ');
      if (seen.has(key)) continue;
      seen.add(key);
      all.push({ page: p.name, text: s, w, key });
    }
  }
  if (all.length > LIMITS.sentences) { issues.push(`Only the first ${LIMITS.sentences} sentences were compared.`); all = all.slice(0, LIMITS.sentences); }

  // Exact claims: the same words on two or more pages.
  const groups = new Map();
  for (const s of all) { if (!groups.has(s.key)) groups.set(s.key, []); groups.get(s.key).push(s); }
  const claims = [];
  for (const [key, list] of groups) {
    if (new Set(list.map((s) => s.page)).size < 2) continue;
    claims.push({ key, text: list[0].text, pages: list.map((s) => s.page), variants: [], w: list[0].w });
  }
  // Drifted copies: another page says the same claim and adds a condition. The shorter text is the base claim.
  const bases = new Map(); // base key -> claim (exact or one-page)
  for (const c of claims) bases.set(c.key, c);
  const drift = [];
  for (const a of all) {
    for (const b of all) {
      if (a.page === b.page || a.key === b.key || a.w.length >= b.w.length) continue;
      if (b.w.length - a.w.length > LIMITS.maxAdded) continue;
      const added = extraWords(a.w, b.w);
      if (!added || !hasCondition(added)) continue;
      drift.push({ base: a, copy: b, added: added.join(' ') });
    }
  }
  for (const d of drift) {
    let c = bases.get(d.base.key);
    if (!c) { c = { key: d.base.key, text: d.base.text, pages: groups.get(d.base.key).map((s) => s.page), variants: [], w: d.base.w }; bases.set(c.key, c); claims.push(c); }
    if (!c.variants.some((v) => v.page === d.copy.page && v.key === d.copy.key)) c.variants.push({ page: d.copy.page, text: d.copy.text, key: d.copy.key, added: d.added });
  }
  const out = claims
    .map((c) => ({ text: c.text, pages: [...new Set(c.pages)], variants: c.variants.map(({ page, text, added }) => ({ page, text, added })), drifted: c.variants.length > 0 }))
    .sort((x, y) => Number(y.drifted) - Number(x.drifted) || y.pages.length - x.pages.length || x.text.localeCompare(y.text));
  const counts = { pages: pages.length, sentences: all.length, repeated: out.filter((c) => !c.drifted).length, drifted: out.filter((c) => c.drifted).length };
  return { state: 'ready', claims: out, counts, issues, pageNames: pages.map((p) => p.name) };
}

// The report printed by the command line.
function report(r) {
  if (r.state !== 'ready') return `Repeated claims: not enough pages to compare (${r.state}).`;
  const lines = [`Repeated claims: ${r.counts.pages} pages, ${r.counts.sentences} sentences, ${r.counts.drifted} drifted, ${r.counts.repeated} repeated word for word`];
  for (const i of r.issues) lines.push(`note: ${i}`);
  const drifted = r.claims.filter((c) => c.drifted);
  if (drifted.length) {
    lines.push('', 'Drifted claims (one page adds a condition that the claim elsewhere leaves out):');
    for (const c of drifted) {
      lines.push('', `  Claim: ${c.text}`, `  Said plainly on: ${c.pages.join(', ') || 'no page (only the longer copy exists)'}`);
      for (const v of c.variants) lines.push(`  ${v.page} adds "${v.added}": ${v.text}`);
    }
  }
  const same = r.claims.filter((c) => !c.drifted);
  if (same.length) {
    lines.push('', 'Repeated word for word:');
    for (const c of same) lines.push(`  ${c.text} (${c.pages.join(', ')})`);
  }
  if (!r.claims.length) lines.push('', 'No sentence is repeated across these pages.');
  return lines.join('\n');
}

function markdownFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? markdownFiles(full) : e.name.endsWith('.md') ? [full] : [];
  });
}

// Every guide under the playbook folder as a page named by its path inside that folder.
function readPlaybook(root) {
  return markdownFiles(root)
    .filter((file) => path.basename(file) !== 'CHANGELOG.md') // the changelog repeats guide wording on purpose
    .filter((file) => path.basename(file) !== 'README.md') // a folder README describes the folder; it is not a guide
    .map((file) => ({ name: path.relative(root, file).split(path.sep).join('/'), text: fs.readFileSync(file, 'utf8') }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

if (require.main === module) {
  const root = path.resolve(__dirname, '..', 'playbook');
  const result = find(readPlaybook(root));
  console.log(report(result));
  const strict = process.argv.includes('--strict');
  // Strict fails on a drifted claim, and also when the limits cut the comparison short, so a cap can never hide drift.
  process.exitCode = strict && result.state === 'ready' && (result.counts.drifted > 0 || result.issues.length > 0) ? 1 : 0;
}

module.exports = { find, sentencesOf, words, LIMITS, CONDITION_WORDS, report, readPlaybook };
