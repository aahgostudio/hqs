-- 1204f 방마다 알림 끄기 (🔕)
-- 끈 방: 푸시·알림톡 안 감. 단 @대표·@이름·@all 멘션은 그대로 옴.
-- 대표(HQ)는 who='boss', 직원(어닝톡)은 who=직원 id.

create table if not exists public.chat_mute (
  room_id bigint not null references public.chat_rooms(id) on delete cascade,
  who text not null,
  at timestamptz not null default now(),
  primary key (room_id, who)
);
alter table public.chat_mute enable row level security;
revoke all on public.chat_mute from anon, authenticated;

create or replace function private.chat_muted(p_room bigint, p_who text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.chat_mute where room_id = p_room and who = p_who) $$;

-- 대표님 (HQ)
create or replace function public.chat_mute_list_boss() returns bigint[]
language sql stable security definer set search_path = public as $$
  select case when public.is_owner() then coalesce(array_agg(room_id), '{}') else '{}' end
  from public.chat_mute where who = 'boss' $$;
create or replace function public.chat_mute_set_boss(p_room bigint, p_on boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'owner only'; end if;
  if p_on then insert into public.chat_mute (room_id, who) values (p_room, 'boss') on conflict do nothing;
  else delete from public.chat_mute where room_id = p_room and who = 'boss'; end if;
  return p_on;
end $$;
grant execute on function public.chat_mute_list_boss() to authenticated;
grant execute on function public.chat_mute_set_boss(bigint, boolean) to authenticated;

-- 직원 (어닝톡)
create or replace function public.chat_mute_list(p_token text) returns bigint[]
language plpgsql stable security definer set search_path = public, extensions as $$
declare s public.staff := public._me(p_token);
begin
  if s.id is null then return '{}'; end if;
  return coalesce((select array_agg(room_id) from public.chat_mute where who = s.id::text), '{}');
end $$;
create or replace function public.chat_mute_set(p_token text, p_room bigint, p_on boolean) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff := public._me(p_token); r public.chat_rooms;
begin
  select * into r from public.chat_rooms where id = p_room;
  if s.id is null or r.id is null or not public._chat_can(s, r) then raise exception 'no room'; end if;
  if p_on then insert into public.chat_mute (room_id, who) values (p_room, s.id::text) on conflict do nothing;
  else delete from public.chat_mute where room_id = p_room and who = s.id::text; end if;
  return p_on;
end $$;
grant execute on function public.chat_mute_list(text) to anon, authenticated;
grant execute on function public.chat_mute_set(text, bigint, boolean) to anon, authenticated;

-- 알림 보내는 함수(on_chat_msg)에 🔕 확인 끼워 넣기 (지금 DB에 있는 걸 읽어서 두 군데만 고침)
do $$
declare d text := pg_get_functiondef('private.on_chat_msg()'::regprocedure); n text;
begin
  if position('chat_muted' in d) > 0 then raise notice '이미 적용됨'; return; end if;
  n := replace(d, 'pv := case when mn then',
       'if not mn and private.chat_muted(r.id, s.id::text) then continue; end if;   -- 1204f 🔕
    pv := case when mn then');
  n := replace(n, 'and not private.here(r.id, ''boss'') then',
       'and not private.here(r.id, ''boss'') and (position(''@대표'' in body) > 0 or not private.chat_muted(r.id, ''boss'')) then   -- 1204f 🔕');
  if n = d or (length(n) - length(d)) < 150 then raise exception '고칠 자리를 못 찾았어요 — 클로에게 알려주세요'; end if;
  execute n;
end $$;

select 'ok' as 결과, (select count(*) from public.chat_mute) as 꺼둔_방,
       position('chat_muted' in pg_get_functiondef('private.on_chat_msg()'::regprocedure)) > 0 as 알림함수_적용;
