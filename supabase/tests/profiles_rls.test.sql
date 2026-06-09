-- Load pgTAP + the vendored supabase_test_helpers into THIS test session.
-- _helpers.psql is deliberately NOT a .sql file so pg_prove does not run it as a
-- standalone test (it has no TAP plan). \ir resolves relative to this file's dir.
create extension if not exists pgtap;
\ir _helpers.psql

begin;
select plan(2);

select tests.create_supabase_user('alice');
select tests.create_supabase_user('bob');

-- Bob is discoverable=true so Alice CAN see him via the SELECT policy; this makes
-- the negative test below actually exercise the UPDATE policy (not the SELECT one).
insert into public.profiles (id, first_name, dob, discoverable) values
  (tests.get_supabase_uid('alice'), 'Alice', '1990-01-01', true),
  (tests.get_supabase_uid('bob'),   'Bob',   '1991-01-01', true);

select tests.authenticate_as('alice');

select lives_ok(
  format($$ update public.profiles set about = 'hi' where id = %L $$, tests.get_supabase_uid('alice')),
  'user can update their own profile'
);

update public.profiles set about = 'hack' where id = tests.get_supabase_uid('bob');
select is(
  (select about from public.profiles where id = tests.get_supabase_uid('bob')),
  null,
  'user cannot update another user''s profile'
);

select * from finish();
rollback;
