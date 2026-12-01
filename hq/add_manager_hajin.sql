-- 김하진 실장님 관리자(manager) 등록 · 먼저 Supabase › Authentication › Add user 로 hajin6685@gmail.com 만든 뒤 붙여넣기
insert into public.admins (user_id, name, role)
select id, '김하진', 'manager' from auth.users where email = 'hajin6685@gmail.com'
on conflict (user_id) do update set role = 'manager', name = excluded.name;

select a.name as "이름", a.role as "권한", u.email from public.admins a join auth.users u on u.id = a.user_id order by a.role;
