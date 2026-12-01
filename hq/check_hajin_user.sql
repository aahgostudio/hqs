-- 하진 실장님 계정이 Supabase에 만들어졌는지 확인 — 읽기만 함
select email, created_at, email_confirmed_at from auth.users where email ilike '%hajin%' order by created_at desc;
