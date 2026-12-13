-- 1213 고객님과 약속한 내용(무상 서비스·확인할 것·안 고른 옵션·안내)을 현장마다 저장 + 직원 앱에도 보이게
alter table public.jobs add column if not exists terms text;
do $$
declare d text; n text; f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace where ns.nspname = 'public' and p.proname = 'staff_board' loop
    d := pg_get_functiondef(f);
    if position('''terms''' in d) > 0 then continue; end if;
    n := replace(d, '''public_note'', j.public_note,', '''public_note'', j.public_note, ''terms'', j.terms,');
    if n = d then raise exception '고칠 자리를 못 찾았어요 — 클로에게 알려주세요'; end if;
    execute n;
  end loop;
end $$;
notify pgrst, 'reload schema';
select 'ok · 약속 내용' as result,
  (select bool_and(position('''terms''' in pg_get_functiondef(p.oid)) > 0) from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace where ns.nspname = 'public' and p.proname = 'staff_board') as 직원앱_적용;
