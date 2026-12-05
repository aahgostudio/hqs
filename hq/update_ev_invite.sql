-- 1205zn 내 일정에 직원 초대 (회의·교육) — 초대받은 사람 일정에 복사본 · 1:1 대화로 알림
alter table public.events add column if not exists grp text;
alter table public.events add column if not exists invite uuid[];
create index if not exists events_grp on public.events (grp);

create or replace function private.on_ev_invite() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  if new.staff_id is null or new.grp is null or new.show_boss then return null; end if;
  insert into public.chat_messages (room_id, staff_id, body)
  values (private.jn_dm(new.staff_id), null, '[일정 초대] ' || new.kind || ' · ' || new.title || E'\n'
          || private.jn_day(new.ev_date) || coalesce(' ' || to_char(new.ev_time, 'HH24:MI'), '') || E'\n' || '내 일정에 넣어뒀어요');
  return null;
end $$;
drop trigger if exists ev_invite on public.events;
create trigger ev_invite after insert on public.events for each row execute function private.on_ev_invite();
revoke all on function private.on_ev_invite() from public, anon, authenticated;
notify pgrst, 'reload schema';
select 'ok · 일정 초대' as result;
