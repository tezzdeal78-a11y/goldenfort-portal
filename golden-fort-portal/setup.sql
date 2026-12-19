-- Run ONCE in Supabase > SQL Editor. Adds one new table; existing tables are untouched.
create table if not exists portal_access(key text primary key, lookup text unique, hash text, disabled boolean not null default false, updated_at timestamptz default now());
alter table portal_access enable row level security;  -- no policies: only the server's secret key can read/write
