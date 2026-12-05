-- 1205zh 협업 요청 (대표님 → 하진 레이블) · 희망 완료일 · 수락 · 완료 공유
create table if not exists public.collab_req (
  id bigserial primary key,
  staff_id uuid references public.staff(id),          -- 받는 레이블 (하진 실장)
  title text not null,
  body text,
  link text,
  due date,                                            -- 희망 완료일
  urgent boolean not null default false,
  status text not null default 'sent' check (status in ('sent','accepted','done','closed')),
  accepted_at timestamptz, done_at timestamptz, done_note text, closed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.collab_req enable row level security;
drop policy if exists admin_all on public.collab_req;
create policy admin_all on public.collab_req for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 보내면 바로 그 사람 1:1 대화방에 알림 (알림톡 규칙 그대로)
create or replace function private.on_collab_new() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare rid bigint;
begin
  if new.staff_id is null then return null; end if;
  rid := private.jn_dm(new.staff_id);
  insert into public.chat_messages (room_id, staff_id, body)
  values (rid, null, '[협업 요청] ' || new.title || E'\n'
          || coalesce('희망 완료일 ' || private.jn_day(new.due), '') || case when new.urgent then ' · 급함' else '' end || E'\n'
          || 'HQS 하진 레이블에서 수락해 주세요');
  return null;
end $$;
drop trigger if exists collab_new on public.collab_req;
create trigger collab_new after insert on public.collab_req for each row execute function private.on_collab_new();

-- 매일 아침 9시: 내일이 희망 완료일인데 아직 안 끝난 요청 → 한 번 더 알림
create or replace function private.collab_remind() returns int
language plpgsql security definer set search_path = public, private as $$
declare r record; n int := 0;
begin
  for r in select * from public.collab_req where status in ('sent','accepted') and due = public._today() + 1 and staff_id is not null loop
    insert into public.chat_messages (room_id, staff_id, body)
    values (private.jn_dm(r.staff_id), null, '[내일 희망 완료일] ' || r.title || E'\n' || private.jn_day(r.due));
    n := n + 1;
  end loop;
  return n;
end $$;
select cron.unschedule('collab_remind') where exists (select 1 from cron.job where jobname = 'collab_remind');
select cron.schedule('collab_remind', '0 0 * * *', 'select private.collab_remind()');   -- UTC 0시 = 한국 아침 9시
revoke all on function private.on_collab_new(), private.collab_remind() from public, anon, authenticated;
notify pgrst, 'reload schema';
select 'ok · 협업 요청' as result;
