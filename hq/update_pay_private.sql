-- 1201j 직원 일당·추가금·지급메모 → 대표님 전용 표(assignment_pay)로 옮기기 · 편집창 비우고 붙여넣기
-- 한 덩어리로 실행돼서 중간에 하나라도 실패하면 전부 취소(아무것도 안 바뀜)
do $$
declare f record; d text; nd text;
begin
  -- ① 대표님 전용 표 만들고 기존 일당 그대로 옮기기
  if to_regclass('public.assignment_pay') is null then
    create table public.assignment_pay as
      select job_id, staff_id, pay_amount, extra_amount, pay_memo, now() as updated_at
      from public.assignments
      where pay_amount is not null or extra_amount is not null or pay_memo is not null;
    alter table public.assignment_pay add primary key (job_id, staff_id);
    alter table public.assignment_pay alter column updated_at set default now();
    alter table public.assignment_pay add foreign key (job_id) references public.jobs(id) on delete cascade;
  end if;
  alter table public.assignment_pay enable row level security;
  drop policy if exists "owner_all" on public.assignment_pay;
  create policy "owner_all" on public.assignment_pay for all to authenticated using (public.is_owner()) with check (public.is_owner());
  grant select, insert, update, delete on public.assignment_pay to authenticated;
  revoke all on public.assignment_pay from anon;

  -- ② 직원 앱 함수(staff_board·staff_money·staff_pay)가 새 표에서 읽게 고치기
  for f in select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prokind = 'f' and p.proname in ('staff_board','staff_money','staff_pay') loop
    d := pg_get_functiondef(f.oid);
    nd := regexp_replace(d, '([A-Za-z_][A-Za-z0-9_]*)\.(pay_amount|extra_amount|pay_memo)\M',
          '(select ap_.\2 from public.assignment_pay ap_ where ap_.job_id = \1.job_id and ap_.staff_id = \1.staff_id)', 'g');
    if regexp_replace(nd, 'ap_\.(pay_amount|extra_amount|pay_memo)', '', 'g') ~ '(^|[^_A-Za-z])(pay_amount|extra_amount|pay_memo)' then
      raise exception '함수 % 안에 자동으로 못 고친 곳이 있어요 — 클로에게 이 메시지를 보내주세요', f.proname;
    end if;
    execute nd;
  end loop;

  -- ③ 예전 칸은 비우기 (이제 새 표만 씀)
  update public.assignments set pay_amount = null, extra_amount = null, pay_memo = null
   where pay_amount is not null or extra_amount is not null or pay_memo is not null;
end $$;

-- ④ 예전 화면이 예전 칸에 일당을 써도 새 표로 넘기고 칸은 비움 (대표님만 저장됨)
create or replace function public._asg_pay_redirect() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.pay_amount is not null or new.extra_amount is not null or new.pay_memo is not null then
    if public.is_owner() then
      insert into public.assignment_pay (job_id, staff_id, pay_amount, extra_amount, pay_memo, updated_at)
      values (new.job_id, new.staff_id, new.pay_amount, new.extra_amount, new.pay_memo, now())
      on conflict (job_id, staff_id) do update set
        pay_amount   = coalesce(excluded.pay_amount,   assignment_pay.pay_amount),
        extra_amount = coalesce(excluded.extra_amount, assignment_pay.extra_amount),
        pay_memo     = coalesce(excluded.pay_memo,     assignment_pay.pay_memo),
        updated_at   = now();
    end if;
    new.pay_amount := null; new.extra_amount := null; new.pay_memo := null;
  end if;
  return new;
end $$;
drop trigger if exists asg_pay_redirect on public.assignments;
create trigger asg_pay_redirect before insert or update on public.assignments for each row execute function public._asg_pay_redirect();
notify pgrst, 'reload schema';

select (select count(*) from public.assignment_pay) as "옮긴 일당 줄",
       (select count(*) from public.assignments where pay_amount is not null or extra_amount is not null) as "예전 칸에 남은 줄 (0이어야 함)";
