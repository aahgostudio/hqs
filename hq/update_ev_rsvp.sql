-- 1205zo 초대한 일정 참석 여부 (직원: 참석 / 불참 → 대표님 일정판에 표시)
alter table public.events add column if not exists rsvp text check (rsvp in ('yes','no'));
alter table public.events add column if not exists rsvp_at timestamptz;
alter table public.events add column if not exists rsvp_note text;

create or replace function public.staff_ev_rsvp(p_token text, p_id bigint, p_ans text, p_note text default null) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff := public._me(p_token);
begin
  if s.id is null or p_ans not in ('yes','no') then raise exception 'no'; end if;
  update public.events set rsvp = p_ans, rsvp_at = now(), rsvp_note = nullif(trim(coalesce(p_note, '')), '')
   where id = p_id and staff_id = s.id and grp is not null;
  return found;
end $$;
grant execute on function public.staff_ev_rsvp(text, bigint, text, text) to anon, authenticated;

-- 직원 일정판(staff_board)이 초대 표시·응답을 같이 보내도록 (지금 DB 함수를 읽어서 한 줄만 고침)
do $$
declare d text; n text; f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace where ns.nspname = 'public' and p.proname = 'staff_board' loop
    d := pg_get_functiondef(f);
    if position('''rsvp''' in d) > 0 then continue; end if;
    n := replace(d, '''gcal'', e.to_gcal)', '''gcal'', e.to_gcal, ''grp'', e.grp, ''rsvp'', e.rsvp)');
    if n = d then raise exception '고칠 자리를 못 찾았어요 — 클로에게 알려주세요'; end if;
    execute n;
  end loop;
end $$;
notify pgrst, 'reload schema';
select 'ok · 참석 여부' as result,
  (select bool_and(position('''rsvp''' in pg_get_functiondef(p.oid)) > 0) from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace where ns.nspname = 'public' and p.proname = 'staff_board') as 직원일정판_적용;
