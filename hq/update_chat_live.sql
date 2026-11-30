-- 1130 대화 실시간 신호: 새 메시지가 저장되면 'chat' 채널로 방 번호만 알림 (내용은 안 보냄) — 편집창 비우고 붙여넣기
create or replace function public._chat_ping() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform realtime.send(jsonb_build_object('room', new.room_id), 'new', 'chat', false);
  return null;
exception when others then return null;   -- 신호가 실패해도 메시지 저장은 그대로
end $$;
drop trigger if exists chat_ping on public.chat_messages;
create trigger chat_ping after insert on public.chat_messages for each row execute function public._chat_ping();
select 'ok' as result;
