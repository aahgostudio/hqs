-- 1215 확보 매물 (하진 실장·소장님이 확보 → 대표님·소장님이 보고 매물노트에 등록)
create table if not exists public.mm_lead (
  id bigserial primary key, addr text not null, unit text, kind text, deal text,
  deposit int, rent int, area text, floor text, owner_phone text, memo text, photos jsonb,
  by_name text, status text default 'wait', maemul_code text, reviewed_by text, reviewed_at timestamptz,
  created_at timestamptz default now());
alter table public.mm_lead enable row level security;
drop policy if exists admin_all on public.mm_lead;
create policy admin_all on public.mm_lead for all to authenticated using (public.is_admin()) with check (public.is_admin());
notify pgrst, 'reload schema';
select 'ok · 확보 매물' as result;
