// ============================================================
// GOLDEN FORT CUSTOMER PORTAL – SETTINGS (like config.js in Golden Fort Bills)
// Fill the values below, then upload this whole folder to Cloudflare Pages.
// _worker.js runs on the SERVER; Cloudflare never serves it to visitors.
// ============================================================
const CFG = {
  // 1) Supabase → Project Settings → API → "Project URL"  (same URL as in your Golden Fort Bills config.js)
  SUPABASE_URL: "https://omanxmrynkkrczsfhlqq.supabase.co",

  // 2) Supabase → Project Settings → API → "service_role" / "secret" key.
  //    NOT the publishable/anon key. It gives full database access, so never put it in /public.
  SUPABASE_SERVICE_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9tYW54bXJ5bmtrcmN6c2ZobHFxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NzMyNjk1MywiZXhwIjoyMTEyOTAyOTUzfQ.Jc2JnAzZqfTGJSGBG9CdMBm550gKnJaNK5lkQef0EHA",

  // 3) Any long random text (40+ characters). Used to sign customer/admin logins. Change it to log everyone out.
  SESSION_SECRET: "k9P#mX2vL8qR$wN5tY7zB4cF6jH3gD9sA1eU0iO2pM8xV",

  // 4) Another long random text. Used to look up custom passwords. Set once and NEVER change it later
  //    (changing it makes all custom passwords stop working; default passwords are not affected).
  PEPPER: "k9R2mP7vX4nQ8wL3zT6yB5hJ1cF0gD8sA2eU4iO6pM9xZ3vN7bC1qW5rY8tK",

  // Admin page password (https://goldenfort.tezzdeal78.workers.dev/admin.html)
  ADMIN_PASSWORD: "Hussain786",
};

// Golden Fort Customer Portal API (Cloudflare Pages Function) – same Supabase DB as Golden Fort Bills.
// Default customer password = lowercase(name letters/digits) + "1234". Custom passwords live in table portal_access (hashed).
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
const norm = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const defPw = (key) => key.toLowerCase() + '1234';
const q = encodeURIComponent;

async function hmac(secret, data) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(data));
}
const same = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
async function pbkdf2(password, salt, iter = 100000) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256));
}
const hashPw = async (pw) => { const salt = crypto.getRandomValues(new Uint8Array(16)); return `pbkdf2$100000$${b64(salt)}$${await pbkdf2(pw, salt)}`; };
const checkPw = async (pw, st) => { const [, it, salt, h] = st.split('$'); return same(await pbkdf2(pw, unb64(salt), +it), h); };

function H(env, extra = {}) { const k = env.SUPABASE_SERVICE_KEY, h = { apikey: k, ...extra }; if (k.startsWith('eyJ')) h.Authorization = 'Bearer ' + k; return h; }
const base = (env) => env.SUPABASE_URL.replace(/\/$/, '');
async function db(env, method, path, body, prefer) {
  const r = await fetch(base(env) + '/rest/v1/' + path, { method, headers: H(env, { 'content-type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) }), body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) { const t = await r.text(); throw Object.assign(new Error('db ' + r.status), { detail: t }); }
  return method === 'GET' || prefer?.includes('return=representation') ? r.json() : null;
}
const get = (env, p) => db(env, 'GET', p);

async function sign(env, payload) { const p = btoa(JSON.stringify(payload)); return p + '.' + hex(await hmac(env.SESSION_SECRET, p)); }
async function readCookie(req, env, name) {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  if (!m) return null; const [p, sig] = m[1].split('.');
  if (!p || !sig || !same(sig, hex(await hmac(env.SESSION_SECRET, p)))) return null;
  try { const d = JSON.parse(atob(p)); return d.exp > Date.now() ? d : null; } catch { return null; }
}
const cookie = (n, v, age) => `${n}=${v}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`;
const tries = new Map();
const throttled = (ip) => { const now = Date.now(), t = (tries.get(ip) || []).filter((x) => now - x < 600000); tries.set(ip, t); return t.length >= 8; };

async function admin(request, env, path, url) {
  if (path === 'admin/login') {
    const ip = request.headers.get('cf-connecting-ip') || 'x';
    if (throttled(ip)) return json({ error: 'Too many attempts. Wait 10 minutes.' }, 429);
    const { password } = await request.json().catch(() => ({}));
    const real = env.ADMIN_PASSWORD || 'Hussain786';
    if (!password || !same(hex(await hmac('a', password)), hex(await hmac('a', real)))) { tries.get(ip).push(Date.now()); return json({ error: 'Wrong password' }, 401); }
    return json({ ok: true }, 200, { 'set-cookie': cookie('gf_admin', await sign(env, { admin: 1, exp: Date.now() + 12 * 36e5 }), 12 * 3600) });
  }
  if (path === 'admin/logout') return json({ ok: true }, 200, { 'set-cookie': cookie('gf_admin', '', 0) });
  const a = await readCookie(request, env, 'gf_admin'); if (!a || !a.admin) return json({ error: 'auth' }, 401);
  const B = request.method === 'POST' ? await request.json().catch(() => ({})) : {};

  if (path === 'admin/customers') {
    const [cs, ac] = await Promise.all([get(env, 'customers?select=id,name,key,category&deleted_at=is.null&order=name&limit=2000'), get(env, 'portal_access?select=key,disabled')]);
    const m = Object.fromEntries(ac.map((x) => [x.key, x]));
    return json(cs.map((c) => ({ ...c, custom: !!m[c.key], disabled: !!(m[c.key] && m[c.key].disabled), defaultPw: defPw(c.key) })));
  }
  const one = async () => { const r = await get(env, `customers?select=id,name,key&id=eq.${+B.id}&deleted_at=is.null`); if (!r.length) throw Object.assign(new Error('Customer not found'), { user: 1 }); return r[0]; };
  if (path === 'admin/set-password') {
    const c = await one(), pw = String(B.password || '');
    if (pw.length < 6 || pw.length > 100) return json({ error: 'Password must be 6–100 characters' }, 400);
    const lookup = hex(await hmac(env.PEPPER, pw));
    if (pw === defPw(c.key)) { await db(env, 'DELETE', `portal_access?key=eq.${q(c.key)}`); return json({ ok: true }); }
    const clash = await get(env, `portal_access?select=key&lookup=eq.${lookup}&key=neq.${q(c.key)}`);
    const all = await get(env, 'customers?select=key&deleted_at=is.null&limit=2000');
    if (clash.length || all.some((x) => x.key !== c.key && defPw(x.key) === pw)) return json({ error: 'That password is already used by another customer. Choose a different one.' }, 400);
    await db(env, 'POST', 'portal_access?on_conflict=key', { key: c.key, lookup, hash: await hashPw(pw), disabled: false, updated_at: new Date().toISOString() }, 'resolution=merge-duplicates');
    return json({ ok: true });
  }
  if (path === 'admin/reset') { const c = await one(); await db(env, 'DELETE', `portal_access?key=eq.${q(c.key)}`); return json({ ok: true }); }
  if (path === 'admin/disable') {
    const c = await one();
    const r = await get(env, `portal_access?select=key&key=eq.${q(c.key)}`);
    if (r.length) await db(env, 'PATCH', `portal_access?key=eq.${q(c.key)}`, { disabled: !!B.disabled });
    else if (B.disabled) await db(env, 'POST', 'portal_access', { key: c.key, disabled: true }); // disabled, no custom password
    return json({ ok: true });
  }
  if (path === 'admin/add') {
    const name = String(B.name || '').trim(), key = norm(name); if (!key) return json({ error: 'Enter a name' }, 400);
    const ex = await get(env, `customers?select=id&key=eq.${q(key)}`); if (ex.length) return json({ error: 'Customer already exists (maybe in Golden Fort Bills recycle bin)' }, 400);
    await db(env, 'POST', 'customers', { name, key, category: B.category === 'WAQAS' ? 'WAQAS' : 'JANI' });
    return json({ ok: true });
  }
  if (path === 'admin/rename') {
    const c = await one(), name = String(B.name || '').trim(), key = norm(name); if (!key) return json({ error: 'Enter a name' }, 400);
    const ex = await get(env, `customers?select=id&key=eq.${q(key)}&id=neq.${c.id}`); if (ex.length) return json({ error: 'Another customer already has that name' }, 400);
    await db(env, 'PATCH', `customers?id=eq.${c.id}`, { name, key });
    if (key !== c.key) await db(env, 'DELETE', `portal_access?key=eq.${q(c.key)}`); // password resets to the new default
    return json({ ok: true });
  }
  if (path === 'admin/delete') { // same as Golden Fort Bills: moves to its Recycle Bin (restorable there); bills & ledgers kept
    const c = await one(); await db(env, 'PATCH', `customers?id=eq.${c.id}`, { deleted_at: new Date().toISOString() });
    await db(env, 'DELETE', `portal_access?key=eq.${q(c.key)}`); return json({ ok: true });
  }
  return json({ error: 'not found' }, 404);
}

async function onRequest({ request, env: cfEnv }) {
  const env = { ...cfEnv, ...CFG }; // values from portal-config.js (Cloudflare env vars also work)
  for (const k in env) if (/PASTE_/.test(String(env[k]))) delete env[k];
  const url = new URL(request.url), path = url.pathname.replace(/^\/api\//, '');
  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY || !env.SESSION_SECRET || !env.PEPPER) return json({ error: 'Server not configured' }, 500);
    if (path.startsWith('admin/')) return await admin(request, env, path, url);

    if (path === 'login' && request.method === 'POST') {
      const ip = request.headers.get('cf-connecting-ip') || 'x';
      if (throttled(ip)) return json({ error: 'Too many attempts. Try again in 10 minutes.' }, 429);
      const { password } = await request.json().catch(() => ({}));
      const fail = () => { tries.get(ip).push(Date.now()); return json({ error: 'Wrong password' }, 401); };
      if (!password || password.length > 100) return fail();
      const lookup = hex(await hmac(env.PEPPER, password));
      let cust = null, lv = 'default';
      const row = (await get(env, `portal_access?select=key,hash,disabled&lookup=eq.${lookup}`))[0];
      if (row) { if (row.disabled || !(await checkPw(password, row.hash))) return fail(); cust = (await get(env, `customers?select=id,key&key=eq.${q(row.key)}&deleted_at=is.null`))[0]; lv = lookup.slice(0, 16); }
      else {
        const [cs, ac] = await Promise.all([get(env, 'customers?select=id,key&deleted_at=is.null&limit=2000'), get(env, 'portal_access?select=key')]);
        const has = new Set(ac.map((x) => x.key)); // customers with a custom (or disabled) entry can't use the default
        cust = cs.find((c) => !has.has(c.key) && same(defPw(c.key), password.length === defPw(c.key).length ? password : '\0'.repeat(defPw(c.key).length)));
      }
      if (!cust) return fail();
      const tok = await sign(env, { cid: cust.id, key: cust.key, lv, exp: Date.now() + 30 * 864e5 });
      return json({ ok: true }, 200, { 'set-cookie': cookie('gf_session', tok, 30 * 86400) });
    }
    if (path === 'logout') return json({ ok: true }, 200, { 'set-cookie': cookie('gf_session', '', 0) });

    const d = await readCookie(request, env, 'gf_session'); if (!d) return json({ error: 'auth' }, 401);
    const [cr, ar] = await Promise.all([get(env, `customers?select=id,name,key&id=eq.${+d.cid}&deleted_at=is.null`), get(env, `portal_access?select=lookup,disabled&key=eq.${q(d.key)}`)]);
    const c = cr[0], a = ar[0];
    if (!c || c.key !== d.key || (a && a.disabled) || (a ? (a.lookup || '').slice(0, 16) : 'default') !== d.lv) return json({ error: 'auth' }, 401); // deleted/disabled/password changed
    const cid = c.id; // ALWAYS from the signed session, never from the request
    const settings = async () => Object.fromEntries((await get(env, 'settings?select=k,v')).map((r) => [r.k, r.v]));

    if (path === 'me') {
      const st = await settings(), v = +st.current_version || 0;
      const [l, b] = await Promise.all([get(env, `ledgers?select=closing&customer_id=eq.${cid}&version=eq.${v}`), get(env, `bills?select=id&customer_id=eq.${cid}&deleted_at=is.null&limit=5000`)]);
      return json({ name: c.name, balance: l[0] ? l[0].closing : null, bills: b.length, updated: st.last_updated || null });
    }
    if (path === 'bills') {
      const page = Math.max(0, +url.searchParams.get('page') || 0);
      return json(await get(env, `bills?select=id,invoice_no,bill_date,created_at&customer_id=eq.${cid}&deleted_at=is.null&order=bill_date.desc,id.desc&limit=40&offset=${page * 40}`));
    }
    if (path === 'ledger') {
      const st = await settings(), v = +st.current_version || 0;
      const l = await get(env, `ledgers?select=data,closing&customer_id=eq.${cid}&version=eq.${v}`);
      return json({ rows: l[0] ? l[0].data : [], closing: l[0] ? l[0].closing : null, updated: st.last_updated || null });
    }
    if (path === 'bill-file') {
      const id = +url.searchParams.get('id'); if (!id) return json({ error: 'bad id' }, 400);
      const r = await get(env, `bills?select=path&id=eq.${id}&customer_id=eq.${cid}&deleted_at=is.null`); // ownership check
      if (!r.length) return json({ error: 'not found' }, 404);
      const p = r[0].path + (url.searchParams.get('thumb') ? '.t.jpg' : '');
      const f = await fetch(base(env) + '/storage/v1/object/bills/' + p.split('/').map(encodeURIComponent).join('/'), { headers: H(env) });
      if (!f.ok) return json({ error: 'file' }, 404);
      return new Response(f.body, { headers: { 'content-type': f.headers.get('content-type') || 'image/jpeg', 'cache-control': 'private, max-age=3600' } });
    }
    return json({ error: 'not found' }, 404);
  } catch (e) { return json({ error: e.user ? e.message : 'Server error' }, e.user ? 400 : 500); }
}

export default {
  fetch(request, env, ctx) {
    if (new URL(request.url).pathname.startsWith('/api/')) return onRequest({ request, env });
    return env.ASSETS.fetch(request);
  },
};