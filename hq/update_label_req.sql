-- 1201m 실장님 → 대표님 요청함 · 편집창 비우고 붙여넣기
create table if not exists public.label_req (
  id         bigserial primary key,
  kind       text not null check (kind in ('db','doc','quote','site','imjang','off','idea','call')),
  memo       text,
  off_day    date,
  photo      text,
  status     text not null default 'open' check (status in ('open','doing','done')),
  reply      text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  done_at    timestamptz
);
alter table public.label_req enable row level security;
drop policy if exists "admin_all" on public.label_req;
create policy "admin_all" on public.label_req for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.label_req to authenticated;
grant usage, select on sequence public.label_req_id_seq to authenticated;
revoke all on public.label_req from anon;
notify pgrst, 'reload schema';
select 'ok' as result;
