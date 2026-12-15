-- 1215 대표 매물노트에서도 '실장님께 임장 요청' 되게 (대표 링크는 staff 명단이 아니라 settings.hq_maemul_code로 확인)
create or replace function public.imjang_from_maemul(
  p_token text, p_mm_id text, p_addr text, p_unit text, p_needs text,
  p_due date, p_memo text, p_source text, p_purpose text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff; v_id text; v_name text;
begin
  if exists (select 1 from public.settings where key = 'hq_maemul_code' and value #>> '{}' = p_token) then
    v_id := 'boss'; v_name := '권성환 대표';
  else
    s := public._me(p_token); v_id := s.id::text; v_name := s.name;
  end if;
  if coalesce(p_mm_id, '') = '' or coalesce(p_addr, '') = '' then raise exception 'need_addr'; end if;
  if exists (select 1 from public.imjang where mm_id = p_mm_id and status = 'open') then return 'already'; end if;
  insert into public.imjang (addr, unit, due, requested_by, purpose, needs, link, mm_id, source, req_staff, memo)
  values (p_addr, nullif(p_unit, ''), coalesce(p_due, public._today() + 3), v_name, nullif(p_purpose, ''),
          nullif(p_needs, ''), null, p_mm_id, coalesce(nullif(p_source, ''), 'button'), v_id, nullif(p_memo, ''));
  return 'ok';
end $$;
grant execute on function public.imjang_from_maemul(text, text, text, text, text, date, text, text, text) to anon, authenticated;

create or replace function public.imjang_for_maemul(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare s public.staff; v_id text;
begin
  if exists (select 1 from public.settings where key = 'hq_maemul_code' and value #>> '{}' = p_token) then
    v_id := 'boss';
  else
    s := public._me(p_token); v_id := s.id::text;
  end if;
  return coalesce((select jsonb_object_agg(mm_id, jsonb_build_object('status', status, 'due', due, 'reason', reason))
    from (select distinct on (mm_id) mm_id, status, due, reason from public.imjang
           where mm_id is not null and req_staff = v_id order by mm_id, created_at desc) x), '{}'::jsonb);
end $$;
grant execute on function public.imjang_for_maemul(text) to anon, authenticated;
notify pgrst, 'reload schema';
select 'ok' as result;
