-- 12/22 김연자 고객님 현장: 잘못 눌린 [작업 끝] 되돌리기
-- ① 작업 끝 표시 지우기 → 고객님 화면이 다시 '작업 중'으로
update public.jobs set work_done_at = null
 where job_date = '2026-12-22' and cust_name = '김연자' and work_done_at is not null
returning id, title, work_done_at;

-- ② 그때 고객님 방에 자동으로 올라간 '작업이 모두 끝났어요' 안내글 지우기
delete from public.chat_messages m
 using public.chat_rooms r, public.jobs j
 where m.room_id = r.id and r.kind = 'cust' and r.job_id = j.id
   and j.job_date = '2026-12-22' and j.cust_name = '김연자'
   and m.body like '✅ 작업이 모두 끝났어요%'
returning m.id;
