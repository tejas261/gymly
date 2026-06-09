-- Installs pgTAP + supabase_test_helpers for the local test DB.
create extension if not exists pgtap;
-- Vendor supabase_test_helpers (https://github.com/usebasejump/supabase-test-helpers):
-- download its supabase_test_helpers.sql into supabase/tests/_helpers.sql and \i it,
-- or install via dbdev. Provides tests.create_supabase_user / get_supabase_uid / authenticate_as.
\i _helpers.sql
