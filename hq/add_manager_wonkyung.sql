-- 조원경 소장님 관리자(manager) 등록 · 먼저 Supabase › Authentication › Add user 로 소장님 이메일 계정을 만든 뒤
-- 아래 '소장님이메일@gmail.com'을 실제 이메일로 바꿔서 실행
insert into public.admins (user_id, name, role)
select id, '조원경', 'manager' from auth.users where email = '소장님이메일@gmail.com'
on conflict (user_id) do update set role = 'manager', name = excluded.name;

select a.name as "이름", a.role as "권한", u.email from public.admins a join auth.users u on u.id = a.user_id order by a.role;
