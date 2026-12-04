-- Function lockdown (Principle II; 001 review CR9 and CR9b; 003 contracts/database.md).
-- No Data API role can run a function in public, now or later. PUBLIC loses the right too,
-- because anon and authenticated also get rights through PUBLIC.
-- service_role gets no rights on anything made later in public.
-- The app's own connection owns these objects, so none of this limits it.

-- Functions and procedures that exist now.
revoke execute on all routines in schema public from public;
revoke all on all routines in schema public from anon, authenticated, service_role;

-- Sequences that exist now (001 covered anon and authenticated).
revoke all on all sequences in schema public from service_role;

-- Functions made later by this role. No "in schema": a schema-level line can't remove a right
-- that is given globally.
alter default privileges revoke execute on functions from public;

-- Tables, sequences and functions made later in public by this role.
alter default privileges in schema public revoke all on tables from service_role;
alter default privileges in schema public revoke all on sequences from service_role;
alter default privileges in schema public revoke all on functions from service_role;
