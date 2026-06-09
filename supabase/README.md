# Supabase Local Development

This directory contains the Supabase project configuration, migrations, and pgTAP tests.

## Prerequisites

- Docker Desktop (running)
- Supabase CLI installed locally (`npm i -D supabase` already done — use `npx supabase`)

## Deferred Run Steps

The following commands require Docker and cannot be run in the current build environment.
Execute them once Docker is available:

### 1. Start the local Supabase stack

```sh
npx supabase start
```

This prints the local API URL and anon key. Add them to your `.env` file:

```
EXPO_PUBLIC_SUPABASE_URL=<Local URL printed by supabase start>
EXPO_PUBLIC_SUPABASE_ANON_KEY=<Anon key printed by supabase start>
```

### 2. Apply migrations

```sh
npx supabase db reset
```

This applies all migrations in `supabase/migrations/` in order (including `0001_init.sql`
which creates the `profiles` table with RLS enabled and 3 policies).

### 3. Run the pgTAP RLS tests

```sh
npx supabase test db
```

Expect **2 passing** pgTAP tests:
- `user can update their own profile`
- `user cannot update another user's profile`

> ⚠️ **First-run validation required.** The pgTAP harness was authored but **could not be
> executed in the build environment** (no Docker). On your first `supabase test db` run, confirm
> the harness loads cleanly. Known design points already applied: (1) the helper file is named
> `_helpers.psql` (not `.sql`) so `pg_prove` does not run it as a standalone, planless test;
> (2) `profiles_rls.test.sql` loads `pgtap` + the helpers itself via `create extension if not
> exists pgtap;` and `\ir _helpers.psql` within its own session. If `supabase test db` reports a
> helper-loading or path error, adjust the `\ir` path or the helper-loading mechanism for the
> vendored v0.0.6 file and update this note.

## Notes

- `supabase/tests/_helpers.psql` is vendored from
  [usebasejump/supabase-test-helpers](https://github.com/usebasejump/supabase-test-helpers)
  (version 0.0.6). It provides `tests.create_supabase_user`, `tests.get_supabase_uid`,
  and `tests.authenticate_as` for safe auth user creation in pgTAP tests. It uses the `.psql`
  extension so `pg_prove` (which scans `*.sql`/`*.pg` in `tests/`) does not execute it as a test;
  `profiles_rls.test.sql` pulls it in with `\ir _helpers.psql`.

- `src/lib/supabase.ts` calls `requireEnv(...)` at module load time (fail-fast on missing
  env vars). Only import it in application code where `EXPO_PUBLIC_SUPABASE_URL` and
  `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set. Do not import it in Jest tests without mocking
  or providing those env vars.
