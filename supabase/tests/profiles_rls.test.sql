begin;
select plan(2);

select tests.create_supabase_user('alice');
select tests.create_supabase_user('bob');

insert into public.profiles (id, first_name, dob, discoverable) values
  (tests.get_supabase_uid('alice'), 'Alice', '1990-01-01', true),
  (tests.get_supabase_uid('bob'),   'Bob',   '1991-01-01', false);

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
