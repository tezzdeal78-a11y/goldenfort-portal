// Usage:
//   PEPPER=your-secret node tools/set-password.mjs "ATHAR HARDWARE" "their-password"   (add or change)
//   PEPPER=your-secret node tools/set-password.mjs --disable "ATHAR HARDWARE"
//   PEPPER=your-secret node tools/set-password.mjs --bulk list.csv      (lines: Name,password)
// Then redeploy (wrangler pages deploy public  OR  git push). PEPPER must equal the PEPPER secret set in Cloudflare.
import { readFileSync, writeFileSync } from 'node:fs';
import { pbkdf2Sync, randomBytes, createHmac } from 'node:crypto';
const F = new URL('../customers.json', import.meta.url);
const pepper = process.env.PEPPER; if (!pepper) { console.error('Set PEPPER env var'); process.exit(1); }
const norm = (s) => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
const db = JSON.parse(readFileSync(F, 'utf8'));
const mk = (name, pw) => {
  if (pw.length < 6) throw Error('Password too short (min 6): ' + name);
  const lookup = createHmac('sha256', pepper).update(pw).digest('hex');
  const dup = db.customers.find((c) => c.lookup === lookup && c.key !== norm(name));
  if (dup) throw Error(`Password already used by ${dup.name}. Passwords must be unique.`);
  const salt = randomBytes(16);
  const hash = `pbkdf2$100000$${salt.toString('base64')}$${pbkdf2Sync(pw, salt, 100000, 32, 'sha256').toString('base64')}`;
  const e = { name, key: norm(name), lookup, hash };
  const i = db.customers.findIndex((c) => c.key === e.key);
  i >= 0 ? (db.customers[i] = e) : db.customers.push(e);
  console.log((i >= 0 ? 'updated: ' : 'added:   ') + name);
};
const a = process.argv.slice(2);
if (a[0] === '--disable') { const c = db.customers.find((x) => x.key === norm(a[1])); if (!c) throw Error('not found'); c.disabled = true; console.log('disabled ' + c.name); }
else if (a[0] === '--bulk') readFileSync(a[1], 'utf8').split(/\r?\n/).filter(Boolean).forEach((l) => { const i = l.lastIndexOf(','); mk(l.slice(0, i).trim(), l.slice(i + 1).trim()); });
else if (a.length === 2) mk(a[0], a[1]);
else { console.error('Usage: see top of file'); process.exit(1); }
writeFileSync(F, JSON.stringify(db, null, 2));
