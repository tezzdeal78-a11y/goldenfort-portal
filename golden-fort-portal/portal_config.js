// ============================================================
// GOLDEN FORT CUSTOMER PORTAL – SETTINGS (like config.js in Golden Fort Bills)
// Fill the 4 values below. This file stays on the SERVER (it is NOT inside /public,
// so customers can never download it). Keep your GitHub repo PRIVATE.
// ============================================================
export default {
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