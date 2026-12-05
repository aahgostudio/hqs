-- 1205d 평가 노트 · 승급 결재 (결재라인: 작성 → 실장 1차 → 대표 최종)
-- eval_notes = 평가(별 3개 + 메모), eval_req = 결재 요청(승급·기준·계약 변경·해지·요청), promo_rules = 승인된 승급 기준(날짜별 기록)

create table if not exists public.eval_notes (
  id bigserial primary key,
  staff_id uuid not null references public.staff(id) on delete cascade,
  job_id bigint references public.jobs(id) on delete set null,
  s_skill smallint check (s_skill between 1 and 5),
  s_att   smallint check (s_att between 1 and 5),
  s_time  smallint check (s_time between 1 and 5),
  memo text,
  rec boolean not null default false,          -- 승급 추천
  by_user uuid default auth.uid(),
  by_staff uuid references public.staff(id) on delete set null,   -- 직원 앱(팀장)이 쓴 경우
  by_name text,
  created_at timestamptz not null default now()
);
create index if not exists eval_notes_staff on public.eval_notes(staff_id, created_at desc);

create table if not exists public.eval_req (
  id bigserial primary key,
  kind text not null check (kind in ('promo','rule','contract','end','ask')),
  staff_id uuid references public.staff(id) on delete cascade,
  from_lv text, to_lv text,
  body text,                                   -- 이유·내용
  payload jsonb,                               -- 기준표·계약 변경 항목 등
  eff_date date,                               -- 언제부터
  step text not null default 'boss' check (step in ('mgr','boss','done')),
  mgr_ok boolean, mgr_note text, mgr_at timestamptz,
  decision text check (decision in ('ok','hold','no')),
  boss_note text, decided_at timestamptz,
  by_user uuid default auth.uid(),
  by_staff uuid references public.staff(id) on delete set null,
  by_name text,
  created_at timestamptz not null default now()
);
create index if not exists eval_req_step on public.eval_req(step, created_at desc);

create table if not exists public.promo_rules (
  id bigserial primary key,
  rules jsonb not null,                        -- [{to:'가정청소 팀원 (일반)', jobs:10, acc:1, months:0, star:3.5, rec:false}, ...]
  eff_date date not null default current_date,
  req_id bigint references public.eval_req(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.eval_notes enable row level security;
alter table public.eval_req enable row level security;
alter table public.promo_rules enable row level security;

drop policy if exists admin_all on public.eval_notes;
create policy admin_all on public.eval_notes for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_all on public.eval_req;
create policy admin_all on public.eval_req for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_read on public.promo_rules;
create policy admin_read on public.promo_rules for select to authenticated using (public.is_admin());
drop policy if exists owner_all on public.promo_rules;
create policy owner_all on public.promo_rules for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- 최종 결정(승인·보류·반려)은 대표님만
create or replace function private.eval_req_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_owner() then return new; end if;
  if tg_op = 'INSERT' then
    if new.decision is not null or new.decided_at is not null or new.boss_note is not null then raise exception '최종 결정은 대표님만 할 수 있어요'; end if;
    return new; end if;
  if new.decision is distinct from old.decision or new.decided_at is distinct from old.decided_at
     or new.boss_note is distinct from old.boss_note or (old.step = 'done' and new.step <> 'done') or (new.step = 'done' and old.step <> 'done') then
    raise exception '최종 결정은 대표님만 할 수 있어요'; end if;
  return new;
end $$;
drop trigger if exists eval_req_guard on public.eval_req;
create trigger eval_req_guard before insert or update on public.eval_req for each row execute function private.eval_req_guard();

select 'ok' as 결과,
  (select count(*) from public.eval_notes) as 평가, (select count(*) from public.eval_req) as 결재, (select count(*) from public.promo_rules) as 기준;
