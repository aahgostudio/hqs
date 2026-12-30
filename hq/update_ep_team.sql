-- 1231 어닝플레이스 인원 칸 (이사·고문 등) — 직원 목록 맨 위
insert into public.teams (code, name, color, sort)
select 'EP', '어닝플레이스', '#B8892B', -1
where not exists (select 1 from public.teams where code = 'EP');

select code, name, sort from public.teams order by sort;
