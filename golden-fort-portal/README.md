# Golden Fort Customer Portal (Cloudflare Pages)
Separate app, same Supabase database as Golden Fort Bills. Nothing in Golden Fort Bills or its database is changed.
Customers log in at one link with their own password; the server (Cloudflare Function) finds their account and returns ONLY their rows. The Supabase secret key lives only in Cloudflare — customers' browsers never see it.

## 1. Deploy (once)
1. Put this folder in a GitHub repo → Cloudflare Dashboard → Workers & Pages → Create → Pages → connect repo. Build command: none. Output directory: `public`. (Or: `npx wrangler pages deploy public --project-name golden-fort-portal`.)
2. Project → Settings → Variables and Secrets (Production), add as **Secrets**:
   - `SUPABASE_URL` = your Supabase project URL
   - `SUPABASE_SERVICE_KEY` = Supabase → Project Settings → API → **service_role / secret** key (NOT the publishable one)
   - `SESSION_SECRET` = any long random string
   - `PEPPER` = another long random string (keep a copy; never change it later or all passwords break)
3. Redeploy.

## 2. One-time database step
Supabase → SQL Editor → paste `setup.sql` → Run (adds one new table, `portal_access`; nothing existing is changed).
Also add secret `ADMIN_PASSWORD` in Cloudflare (default if missing: `Hussain786` — please set your own).

## 3. Customers & passwords
- Every customer in Golden Fort Bills can log in immediately with default password = name (lowercase letters/digits only) + `1234`, e.g. Athar Hardware → `atharhardware1234`.
- Admin page: `https://YOUR-SITE/admin.html` → set/reset password, disable login, add, rename, delete (delete = Golden Fort Bills Recycle Bin; restorable there). Changing a password or disabling logs that customer out at once. Passwords are stored as salted PBKDF2 hashes; no redeploy needed.

## 4. Share with customers
- Portal link: `https://YOUR-SITE.pages.dev/`
- Install link: `https://YOUR-SITE.pages.dev/install.html` → one big button installs the app (iPhone shows a 2-step hint).

## Notes
- Updates are automatic: the portal reads live data from the shared DB and refreshes every 30 s.
- Customers see: bills (images), ledger, balance. Wrong password: 8 tries / 10 min / IP.
- A true APK download needs a Play-Store-style package; to get one, paste your site URL into pwabuilder.com → Android → download APK, and host it in `public/` as `golden-fort.apk`.
- Not tested against your live Supabase (no access here). Test with one customer first.
