// Prints the SHA-256 of each file copied from the portfolio, to paste into docs/assets/VENDORED.json after a deliberate re-copy.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'assets', 'VENDORED.json'), 'utf8'));
for (const f of Object.keys(manifest.files)) {
  console.log(`${f}  ${crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, '..', 'docs', 'assets', f))).digest('hex')}`);
}
