-- 1130 사무실 출근부 (관리자 · 위치 확인) — 편집창 비우고 붙여넣기
create table if not exists public.attend (
  id bigserial primary key,
  user_id uuid not null default auth.uid(),
  name text,
  day date not null,
  in_at timestamptz, out_at timestamptz,
  in_dist int, out_dist int,          -- 사무실까지 거리(m) · null = 위치 확인 못 함
  in_note text, out_note text,        -- 사무실 밖에서 찍을 때 이유
  created_at timestamptz default now(),
  unique (user_id, day)
);
alter table public.attend enable row level security;
drop policy if exists "admin_all" on public.attend;
create policy "admin_all" on public.attend for all to authenticated using (public.is_admin()) with check (public.is_admin());
notify pgrst, 'reload schema';
select 'ok' as result, count(*) as rows from public.attend;
