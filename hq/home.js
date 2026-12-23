/* 홈 */
(function(H){
const {esc, md, won} = H;
H.view('home', {label:'홈',
  async load(){
    const T = H.today(); const [m0, m1] = H.monthRange(T);
    const from = H.addDays(m0 < H.addDays(T,-35) ? m0 : H.addDays(T,-35), 0), to = H.addDays(T, 21) > m1 ? H.addDays(T,21) : m1;
    await Promise.all([H.loadRange(from, to), H.loadFeed()]);
    const [pu, dl] = H.S.owner ? await Promise.all([   // 1205m 관리자는 돈 표 안 읽음
      H.q(H.sb.from('purchases').select('*').eq('proof_status','요청함')),
      H.q(H.sb.from('deals').select('*').gte('deal_date', H.ymd(m0)).lte('deal_date', H.ymd(m1)))
    ]) : [[], []];
    H.S.puWait = pu; H.S.dealsMonth = dl;
    // 1107: 이번 달에 실제로 받은 예약금 (받은 날 기준) — SQL 안 돌렸으면 null → 예전 방식
    // 1112: 못 받은 예약금 — 날짜 상관없이 일정 올린 뒤 안 받은 건 전부 (다음 달 현장도)
    H.S.depWait = await H.q(H.sb.from('jobs').select('id,title,job_date,deposit_amount').eq('deposit_paid', false).gt('deposit_amount', 0)
      .not('status', 'in', '(cancelled,quote)').is('contract_mode', null).gte('job_date', H.ymd(new Date(T.getFullYear(), T.getMonth(), T.getDate() - 60))).order('job_date')).catch(() => null);
    H.S.depMonth = await H.q(H.sb.from('jobs').select('id,deposit_amount').eq('deposit_paid', true).neq('status', 'cancelled')
      .gte('deposit_paid_at', H.ymd(m0) + 'T00:00:00+09:00').lte('deposit_paid_at', H.ymd(m1) + 'T23:59:59+09:00')).catch(() => null);
    // 지난달 같은 날짜까지 받은 예약 건수 (비교용)
    if (H.S.depMonth) { const p0 = new Date(m0.getFullYear(), m0.getMonth() - 1, 1), pEnd = new Date(m0.getFullYear(), m0.getMonth() - 1, Math.min(T.getDate(), new Date(m0.getFullYear(), m0.getMonth(), 0).getDate()));
      H.S.depPrevN = await H.q(H.sb.from('jobs').select('id').eq('deposit_paid', true).neq('status', 'cancelled')
        .gte('deposit_paid_at', H.ymd(p0) + 'T00:00:00+09:00').lte('deposit_paid_at', H.ymd(pEnd) + 'T23:59:59+09:00')).then(r => r.length).catch(() => null); }
    // 1108: 부동산 지난달 정산 — 10일부터, 지급 안 한 사람이 있으면 계속 띄움
    H.S.resUnpaid = null;
    if (H.S.owner && T.getDate() >= 10) try {
      const l0 = new Date(T.getFullYear(), T.getMonth() - 1, 1), l1 = new Date(T.getFullYear(), T.getMonth(), 0), lm = l0.getMonth() + 1;
      const ds = (await H.q(H.sb.from('deals').select('id,agents').gte('deal_date', H.ymd(l0)).lte('deal_date', H.ymd(l1)))).filter(d => (d.agents||[]).length);
      if (ds.length) {
        const [sh, po] = await Promise.all([
          H.q(H.sb.from('deal_shares').select('deal_id,staff_id,paid').in('deal_id', ds.map(d => d.id))),
          H.S.needV9 ? [] : H.q(H.sb.from('payouts').select('staff_id').eq('void', false).like('body', `${lm}월 부동산 정산%`).gte('paid_on', H.ymd(l0))).catch(() => [])]);
        const who = new Set(); ds.forEach(d => d.agents.forEach(a => who.add(a)));
        const paidBy = new Set(po.map(p => p.staff_id));
        const left = [...who].filter(a => !paidBy.has(a) && ds.some(d => d.agents.includes(a) && !sh.some(x => x.deal_id === d.id && x.staff_id === a && x.paid)));
        H.S.resUnpaid = {m: lm, n: left.length};
      }
    } catch(_){}
    // 1108: 이번 달 순수익 (오늘까지 · 경영 탭과 같은 계산)
    H.S.homeNet = null;
    if (false) try {   // 1108: 홈 순수익 칸은 뺌 (정산 화면 대표님 카드에 청소 순수익)
      const f = H.ymd(m0), t = H.ymd(m1);
      const [jobs, shares, rules, ex, pu, staff] = await Promise.all([
        H.q(H.sb.from('jobs').select('*, assignments(*)').gte('job_date', f).lte('job_date', t)),
        H.q(H.sb.from('deal_shares').select('*')), H.q(H.sb.from('pay_rules').select('*')),
        H.q(H.sb.from('expenses').select('*').gte('ex_date', f).lte('ex_date', t)),
        H.q(H.sb.from('purchases').select('*').gte('pu_date', f).lte('pu_date', t)),
        H.q(H.sb.from('staff').select('*').order('created_at'))]);
      const keep = {mJobs:H.S.mJobs, mDeals:H.S.mDeals, mShares:H.S.mShares, payRules:H.S.payRules, mEx:H.S.mEx, mPu:H.S.mPu};
      Object.assign(H.S, {mJobs: jobs, mDeals: dl, mShares: shares, payRules: rules, mEx: ex, mPu: pu});
      if (!H.S.staffAll) H.S.staffAll = staff;
      const R = H.calcMonth(); Object.assign(H.S, keep);
      H.S.homeNet = {done: R.netDone, plan: R.net, planN: R.planN, boss: R.bossDone, bossN: R.bossN, ex: R.exTot, rev: R.revDone};
    } catch(_){}
    // 1:1 대화로 보낸 입금 기록 (정산 화면과 같은 기준으로 '입금 완료' 판단)
    H.S.payouts14 = H.S.owner && !H.S.needV9 ? await H.q(H.sb.from('payouts').select('staff_id,amount,paid_on').gte('paid_on', H.ymd(H.addDays(H.today(), -15))).eq('void', false)).catch(() => []) : [];
  },
  render(){
    const S = H.S, T = H.today(), today = H.ymd(T), wk = H.ymd(H.addDays(T,6)), ym = today.slice(0,7);
    const jobs = S.jobs.filter(j => j.status !== 'cancelled' && j.status !== 'quote');
    const appr = j => (j.assignments||[]).filter(a=>a.status==='approved');
    const todayJ = jobs.filter(j=>j.job_date===today);
    const weekJ = jobs.filter(j=>j.job_date>=today && j.job_date<=wk);
    const short = jobs.filter(j=>j.job_date>=today && j.job_date<=wk && j.status==='open' && appr(j).length<j.headcount);
    const waiting = jobs.filter(j=>j.job_date>=today).flatMap(j=>(j.assignments||[]).filter(a=>a.status==='applied').map(a=>({a, j}))).sort((x,y)=>(x.j.job_date+(x.j.start_time||'')).localeCompare(y.j.job_date+(y.j.start_time||'')));
    const unseen = jobs.filter(j=>j.job_date>=today).reduce((n,j)=>n+appr(j).filter(a=>!a.seen_at||new Date(a.seen_at)<new Date(j.changed_at)).length,0);
    const notClosed = jobs.filter(j=>j.job_date<today && (j.status==='open'||j.status==='full'));
    const balWait = jobs.filter(j => j.job_date <= today && !['cancelled','quote'].includes(j.status) && (j.work_done_at || j.done_at || j.status === 'done' || j.job_date < today) && !j.collected_at && (j.balance_amount != null ? +j.balance_amount : Math.max(0, (+j.total_amount||0) - (+j.deposit_amount||0))) > 0)   // 1218 잔금 수금 대기
      .map(j => Object.assign({}, j, {_pay: 1, _who: '잔금 ' + (j.balance_amount != null ? +j.balance_amount : Math.max(0, (+j.total_amount||0) - (+j.deposit_amount||0))).toLocaleString()}));
    const quotes = S.jobs.filter(j=>j.status==='quote');
    const past14 = jobs.filter(j=>j.job_date<=today && j.job_date>=H.ymd(H.addDays(T,-14)));
    const noPhoto = past14.filter(j=>!(j.promo&&j.promo.photo>0) && !H.photosOf(j.id).length);
    const month = jobs.filter(j=>j.job_date.startsWith(ym));
    const needRcpt = month.reduce((n,j)=>n+H.jobProofSplit(j).need,0);
    const unpaidCollect = jobs.filter(j=>j.job_date<=today && j.collector_id && j.balance_amount && !j.collected_at);
    const puOld = (S.puWait||[]).filter(p => (Date.now() - new Date(p.pu_date)) / 864e5 > 7);
    const newRep = (S.reports||[]).filter(r=>!r.checked_at).length;
    const serLast = {}; S.jobs.forEach(j => { if (j.series_id && (!serLast[j.series_id] || j.job_date > serLast[j.series_id])) serLast[j.series_id] = j.job_date; });
    const repEnding = Object.values(serLast).filter(d => d >= today && d <= H.ymd(H.addDays(T,14)));
    // 끝난 현장인데 아직 [입금 완료] 안 누른 직원 (지난 14일, 클린)
    const unpaidPay = new Set(), unpaidRows = []; past14.filter(j => j.job_date < today && (j.work_done_at || j.done_at || j.status === 'done'))
      .forEach(j => appr(j).forEach(a => { const s = H.P(a.staff_id); if (!a.paid && s.team !== 'RES' && s.pay_type !== 'salary' && !H.isFixed(a.staff_id)) { /* 1205m 월정액은 일별 입금 대상 아님 */ unpaidPay.add(a.staff_id); unpaidRows.push({j, s}); } }));
    // 정산 화면처럼: 그날 보낸 입금 기록이 보낼 돈 이상이면 완료로 봄
    if (H.paySummary && unpaidRows.length) { const sentOf = (sid, d) => (S.payouts14||[]).filter(x => x.staff_id === sid && x.paid_on === d).reduce((n,x) => n + (+x.amount||0), 0);
      const dayLeft = {}; [...new Set(unpaidRows.map(r => r.j.job_date))].forEach(d => { dayLeft[d] = {}; H.paySummary(jobs.filter(j => j.job_date === d)).left.forEach(p => { dayLeft[d][p.s.id] = p.net; }); });
      for (let i = unpaidRows.length - 1; i >= 0; i--) { const {j, s:st} = unpaidRows[i], net = dayLeft[j.job_date][st.id]; if (net != null && sentOf(st.id, j.job_date) >= net) unpaidRows.splice(i, 1); }
      unpaidPay.clear(); unpaidRows.forEach(r => unpaidPay.add(r.s.id)); }
    unpaidRows.sort((a,b) => a.j.job_date.localeCompare(b.j.job_date));

    const alerts = [
      short.length && ['warn', `인원 미달 ${short.length}건 (7일 안)`, 'sched'],
      unseen && ['warn', `확정됐는데 아직 안 본 직원 ${unseen}명 (연락 필요)`, 'sched'],
      quotes.length && ['info', `오더 접수함 견적 중 ${quotes.length}건`, 'ops/order'],
      notClosed.length && ['wait', `지난 현장 미마감 ${notClosed.length}건 (금액 기입)`, 'ops/money'],
      newRep && ['info', `안 본 현장 보고 ${newRep}건`, 'sched'],
      noPhoto.length && ['wait', `사진 못 받은 현장 ${noPhoto.length}곳 (14일)`, 'promo'],
      needRcpt && ['warn', `현금영수증 발행 필요 ${needRcpt}건 (이번 달)`, '!rcptList'],
      puOld.length && ['warn', `외주 세금계산서 요청 7일 넘음 ${puOld.length}건`, 'ops/buy'],
      unpaidCollect.length && ['wait', `현장 잔금 미수 ${unpaidCollect.length}건`, 'ops/money'],
      repEnding.length && ['wait', `정기 일정 2주 안에 끝남 ${repEnding.length}곳 (연장하기)`, 'sched'],
      // 1108: 미리 안 띄움 — 10일 당일부터, 지급 안 한 사람이 남아 있으면 계속
      S.owner && S.resUnpaid && S.resUnpaid.n && ['warn', `부동산 ${S.resUnpaid.m}월 정산 · ${T.getDate() === 10 ? '오늘 지급' : `미지급 ${S.resUnpaid.n}명 (10일 지남)`}`, 'money']
    ].filter(Boolean);

    // 부동산
    const mm = S.mm; let mmHtml = '';
    if (S.owner) {
      if (mm && mm.admin) {
        const all = (mm.all||[]).map(r=>({agent:r[0], id:r[1], regDate:r[2], status:r[3], checked:r[18]}));
        const live = all.filter(r=>r.status==='진행');
        const stale = live.filter(r=>!r.checked || (T - new Date(r.checked+'T00:00:00'))/864e5 > 30);
        const ai = mm.admin.ai||{};
        mmHtml = `<div class="kp">
          <div class="k"><span>진행 매물</span><b>${live.length}</b><small>전 직원</small></div>
          <div class="k"><span>이번 달 등록</span><b>${all.filter(r=>(r.regDate||'').startsWith(ym)).length}</b></div>
          <div class="k ${all.filter(r=>r.status==='보류').length?'wait':''}"><span>보류</span><b>${all.filter(r=>r.status==='보류').length}</b></div>
          <div class="k ${stale.length?'warn':''}"><span>30일 미확인</span><b>${stale.length}</b></div>
          <div class="k"><span>계약완료</span><b>${all.filter(r=>r.status==='계약완료').length}</b><small>누적</small></div>
          <div class="k"><span>이번 달 계약</span><b>${(S.dealsMonth||[]).length}</b><small>중개보수 ${won((S.dealsMonth||[]).reduce((n,d)=>n+(d.sides||[]).reduce((a,x)=>a+(+x.amount||0),0),0))}원</small></div>
          <div class="k"><span>자동 채우기</span><b>${ai.count||0}</b><small>$${(ai.cost||0).toFixed(2)}</small></div></div>`;
      } else {
        mmHtml = `<div class="banner info">${S.mmErr?'매물노트를 불러오지 못했어요: '+esc(S.mmErr):S.mcode?'매물노트 불러오는 중…':'매물노트가 아직 연결되지 않았어요.'} <button class="btn sm ghost" data-a="mmLink">연결하기</button></div>`;
      }
    }
    const resEv = (S.events||[]).filter(e => e.ev_date>=today && e.ev_date<=wk && e.staff_id && H.P(e.staff_id).team==='RES' && e.show_boss);
    const resHtml = `${mmHtml}
      <div class="ptitle">이번 7일 부동산 일정 ${resEv.length}건</div>
      ${S.owner&&S.settings.ics_key?`<div class="rw"><span class="note">부동산 직원 일정을 내 구글 캘린더에서 보기 (구글 캘린더 › 다른 캘린더 + › URL로 추가)</span><button class="btn sm ghost" data-a="bossIcs">구독 주소 복사</button></div>`:''}
      ${resEv.slice(0,8).map(e=>`<div class="rw"><span>${md(e.ev_date)} ${e.ev_time?e.ev_time.slice(0,5):''} · <b>${esc(H.P(e.staff_id).name)}</b> ${esc(e.kind)} ${e.maemul_id?esc(e.maemul_id)+' ':''}${esc(e.title)}</span></div>`).join('') || '<div class="note">직원이 일정판에 올린 계약·잔금·안내가 여기에 보여요</div>'}`;

    // 청소
    const deps = month.filter(j=>+j.deposit_amount);
    const hn = S.homeNet;
    const cleanMoney = S.owner ? `<div class="kp" style="margin-top:8px">
        <div class="k"><span>이번 달 클린 수익 (끝난 현장)</span><b>${won(month.filter(j=>j.status==='done'||j.work_done_at).reduce((n,j)=>n+H.jobRevenue(j),0))}</b><small>예정 포함 ${won(month.reduce((n,j)=>n+H.jobRevenue(j),0))}${(()=>{const bs=month.filter(j=>j.status==='done'||j.work_done_at).map(H.bossShare).filter(Boolean);return bs.length?` · 대표님 몫 ${won(bs.reduce((a,b)=>a+b,0))} (${bs.length}현장)`:''})()}</small></div>
        <div class="k"><span>임금 보냄 (이번 달)</span><b>${won(month.reduce((n,j)=>n+(j.assignments||[]).filter(a=>a.status==='approved'&&a.paid).reduce((m,a)=>m+(+a.pay_amount||0)+(+a.extra_amount||0),0)+H.helpers(j).filter(x=>x.paid).reduce((m,x)=>m+(+x.pay||0)+(+x.extra||0),0),0))}</b><small>예정 포함 ${won(month.reduce((n,j)=>n+H.jobLabor(j),0))} · 원</small></div>
        ${S.depMonth ? `<div class="k"><span>예약금 받음 (이번 달)</span><b>${won(S.depMonth.reduce((n,j)=>n+(+j.deposit_amount||0),0))}</b><small>예약 ${S.depMonth.length}건${S.depPrevN!=null?` · 지난달 ${S.depPrevN}건 ${S.depMonth.length>S.depPrevN?`<i style="font-style:normal;color:#16A34A;font-weight:800">▲${S.depMonth.length-S.depPrevN}</i>`:S.depMonth.length<S.depPrevN?`<i style="font-style:normal;color:#DC2626;font-weight:800">▼${S.depPrevN-S.depMonth.length}</i>`:'(같음)'}`:''}</small></div>`
          : `<div class="k"><span>예약금 받음 (이번 달 현장)</span><b>${won(deps.filter(j=>j.deposit_paid).reduce((n,j)=>n+(+j.deposit_amount),0))}</b><small>${deps.filter(j=>j.deposit_paid).length}건 · 그중 다가오는 현장 ${won(deps.filter(j=>j.deposit_paid&&j.job_date>today).reduce((n,j)=>n+(+j.deposit_amount),0))}</small></div>`}
${(() => { const w = S.depWait || deps.filter(j=>!j.deposit_paid); return w.length ? `<div class="k wait" data-a="depWaitList" role="button"><span>예약금 못 받음</span><b>${won(w.reduce((n,j)=>n+(+j.deposit_amount||0),0))}</b><small>${w.length}건 · ${w.slice(0,2).map(j=>`${md(j.job_date)} ${esc(String(j.title||'').slice(0,8))}`).join(', ')}${w.length>2?' 외':''}</small></div>` : `<div class="k"><span>예약금 못 받음</span><b style="color:#16A34A">✓</b><small>밀린 예약금 없음</small></div>`; })()}
      </div>` : '';
    const cleanHtml = `<div class="kp">
        <div class="k kc" data-a="hmList" data-k="today"><span>오늘 현장</span><b>${todayJ.length}</b><small>인원 확정 ${todayJ.filter(j=>appr(j).length>=j.headcount).length}</small></div>
        <div class="k kc" data-a="hmList" data-k="week"><span>이번 7일</span><b>${weekJ.length}</b><small>~${md(wk)}</small></div>
        ${/* 1107: 0이면 ✓ 이상 없음 */''}
        <div class="k kc ${short.length?'warn':''}" data-a="hmList" data-k="short"><span>인원 미달</span>${short.length?`<b>${short.length}</b><small>7일 안</small>`:`<b style="color:#16A34A">✓</b><small>7일 안 · 이상 없음</small>`}</div>
        <div class="k kc ${waiting.length?'wait':''}" data-a="hmList" data-k="wait"><span>신청 대기</span>${waiting.length?`<b>${waiting.length}</b><small>직원 신청 승인</small>`:`<b style="color:#16A34A">✓</b><small>승인할 신청 없음</small>`}</div>
        <div class="k kc ${quotes.length?'wait':''}" data-a="hmList" data-k="quote"><span>견적 중</span>${quotes.length?`<b>${quotes.length}</b><small>오더 접수함</small>`:`<b style="color:#16A34A">✓</b><small>밀린 견적 없음</small>`}</div>
        <div class="k kc ${notClosed.length?'wait':''}" data-a="hmList" data-k="close"><span>미마감</span>${notClosed.length?`<b>${notClosed.length}</b><small>지난 현장</small>`:`<b style="color:#16A34A">✓</b><small>지난 현장 다 마감</small>`}</div>
        ${S.owner ? `<div class="k kc ${unpaidRows.length?'wait':''}" data-a="hmList" data-k="unpaid"><span>미정산</span>${unpaidRows.length?`<b>${unpaidRows.length}</b><small>직원 입금 완료 안 누름</small>`:`<b style="color:#16A34A">✓</b><small>다 보냈어요</small>`}</div>
        <div class="k kc ${balWait.length?'wait':''}" data-a="hmList" data-k="bal"><span>잔금 수금 대기</span>${balWait.length?`<b>${balWait.length}</b><small>${balWait.reduce((a,j)=>a+(j.balance_amount!=null?+j.balance_amount:Math.max(0,(+j.total_amount||0)-(+j.deposit_amount||0))),0).toLocaleString()}원 받을 돈</small>`:`<b style="color:#16A34A">✓</b><small>다 받았어요</small>`}</div>` : ''}
      </div>${cleanMoney}
      ${short.length?`<div class="ptitle">사람이 더 필요한 현장</div>${short.slice(0,6).map(j=>`<div class="rw"><span>${md(j.job_date)} ${j.start_time?j.start_time.slice(0,5):''} ${esc(j.title)}</span><span class="pill p-warn">${appr(j).length}/${j.headcount}명</span></div>`).join('')}`:''}`;

    H._hl = {today: ['오늘 현장', todayJ], week: ['이번 7일 현장', weekJ], short: ['인원 미달 · 7일 안', short], wait: ['신청 대기', waiting.map(x => Object.assign({}, x.j, {_who: H.P(x.a.staff_id).name}))], quote: ['견적 중', quotes], close: ['미마감 · 지난 현장 (금액 기입)', notClosed], unpaid: ['미정산 · 입금 완료 안 누른 곳', unpaidRows.map(x => Object.assign({}, x.j, {_who: x.s.name, _pay: 1}))], bal: ['잔금 수금 대기 · 고객님께 아직 못 받음', balWait]};
    const todayList = [...todayJ.map(j=>({t:j.start_time, h:`<span class="tag" style="background:var(--clean)">클린</span> ${esc(j.title)} <span class="note">${appr(j).map(a=>esc(H.P(a.staff_id).name)).join('·')||'미배정'}</span>`})),
      ...(S.events||[]).filter(e=>e.ev_date===today && (!e.staff_id || e.show_boss)).map(e=>({t:e.ev_time, h:`<span class="tag" style="background:${e.staff_id?'var(--res)':'#6B7280'}">${e.staff_id?esc(H.P(e.staff_id).name):'내 일정'}</span> ${esc(e.kind)} ${esc(e.title)}`}))]
      .sort((a,b)=>(a.t||'').localeCompare(b.t||''));

    // 1104i: 오늘 챙길 사람 (대표님만) — 사무실 출근 · 생일 · 입사 기념일
    const care = (() => { if (!S.owner) return '';
      const who = s => esc(s.name.length >= 3 ? s.name.slice(1) : s.name) + (s.role && !/팀원|직원/.test(s.role) ? ' ' + esc(s.role) + '님' : '님');
      const act = (S.staff||[]).filter(s => s.status !== 'left' && !s.hidden);
      const rows = [];
      const w = (S.avail||[]).filter(a => a.day === today && (a.kind === 'work' || a.kind === 'ok')).map(a => ({s: H.P(a.staff_id), t: String(a.memo||'').split('-')[0]})).filter(x => x.s.team === 'RES').sort((a,b) => a.t.localeCompare(b.t));
      if (w.length) rows.push(`🏢 오늘 사무실 출근 · ${w.map(x => `<b>${who(x.s)}</b>${x.t ? ' ' + x.t : ''}`).join(' · ')}`);
      const md0 = d => H.ymd(d).slice(5);
      for (let k = 0; k <= 3; k++) { const d = H.addDays(T, k), key = md0(d), when = k === 0 ? '오늘' : k === 1 ? '내일' : `${k}일 뒤 (${md(H.ymd(d))})`;
        act.filter(s => s.birthday === key).forEach(s => rows.push(`🎂 ${when} <b>${who(s)}</b> 생일`));
        act.filter(s => s.joined_on).forEach(s => { const j = H.parse(s.joined_on), y = d.getFullYear() - j.getFullYear(), n = Math.round((d - j) / 864e5);
          if (y >= 1 && s.joined_on.slice(5) === key) rows.push(`🎉 ${when} <b>${who(s)}</b> 입사 ${y}주년`);
          else if ([100, 200, 300, 500, 1000].includes(n)) rows.push(`🎉 ${when} <b>${who(s)}</b> 입사 ${n}일`); }); }
      return rows.length ? `<section class="box care"><div class="bh"><h3>💛 오늘 챙길 사람</h3></div>${rows.map(r => `<div class="care-r">${r}</div>`).join('')}</section>` : ''; })();

    return `
    ${care}
    ${!S.needV29 && S.needV32 && S.isOwner ? (() => { const nx = S.schemaV < 30 ? 30 : S.schemaV < 31 ? 31 : S.schemaV < 32 ? 32 : S.schemaV < 33 ? 33 : S.schemaV < 34 ? 34 : S.schemaV < 35 ? 35 : S.schemaV < 36 ? 36 : S.schemaV < 37 ? 37 : S.schemaV < 38 ? 38 : 39;
      const what = {30:'도급 화면(고객님 방 바로·추가금·인원 완료) · 팀장 [작업 끝]', 31:'대화 답장(댓글) 인용', 32:'같이 가는 사람 이름·연락처', 33:'팀장·실장 팀별 현황', 34:'도급 사장님 지원 = 일반 인원', 35:'부동산 출근표', 36:'대표님 출퇴근부', 37:'대화 읽음 확인', 38:'대화 메뉴 (반응·고정·수정)', 39:'직원 생일 알림'}[nx];
      return `<section class="box"><div class="banner warn v3bar"><b>업데이트 ${39 - S.schemaV}개 남음 · 지금 v${nx}</b> ${what} — 복사 → SQL Editor 붙여넣기 → Run → 새로고침 (끝나면 다음 번호가 떠요)<span style="margin-left:auto;display:flex;gap:6px"><button class="btn sm" data-a="copyVN" data-v="${nx}">v${nx} SQL 복사</button><a class="btn sm ghost" href="https://supabase.com/dashboard/project/ldvknvmsnpbporxhnsli/sql/new" target="_blank" rel="noopener">SQL Editor 열기</a></span></div></section>`; })() : ''}
    ${S.needV29 && !S.needV10 && S.isOwner ? `<section class="box"><div class="banner warn v3bar"><b>업데이트 1개 (${S.needV19?'v19':S.needV22?'v22':S.needV23?'v23':S.needV24?'v24':S.needV25?'v25':S.needV26?'v26':S.needV27?'v27':'v29'})</b> ${S.needV19?'현장에 고객 이름·전화 칸 (수금 담당만 보임)':S.needV22?'고객님 방 (고객님 방 링크 = 사진+대화 한 흐름, 작업 끝은 수금 담당)':S.needV23?'고객님 방 이름·보관함 정리 + 현장을 지워도 사진·대화 기록 보관':S.needV24?'[작업 끝]은 수금 담당만 · 현장 대화방 하나로 · 작업 중 초록/끝 빨강':S.needV25?'고객님 방 사진이 자동으로 사진함·홍보 재료로':S.needV26?'고객님 방에 고객님 확인 여부(👀) 표시':S.needV27?'사진 묶음은 알림 한 번만':'외부지원(일용직) 인원 — 현장 표시·당일 마감·정산'} — SQL 한 번만 실행해 주세요<span style="margin-left:auto;display:flex;gap:6px"><button class="btn sm" data-a="copyV19">SQL 복사</button><a class="btn sm ghost" href="https://supabase.com/dashboard/project/ldvknvmsnpbporxhnsli/sql/new" target="_blank" rel="noopener">SQL Editor 열기</a></span></div></section>` : ''}
    ${(S.needV3||S.needV10) && S.isOwner ? `<section class="box"><div class="banner warn v3bar"><b>업데이트 1개 (${S.needV3?'v3':S.needV5?'v5':S.needV6?'v6':S.needV7?'v7':S.needV9?'v9':'v10'})</b> ${S.needV3?'프로필 사진 · 정기 반복 일정 · 문나원 퇴사 정리':S.needV5?'팀 대화 + 대표님 현장 → 직원 화면 상태 자동 (카카오워크 졸업)':S.needV6?'대화: 관리자(HQS)도 참여 · 방 관리는 대표만':S.needV7?'인사카드 대표 전용 칸':S.needV9?'인사카드 주민번호·계좌 칸 + 1:1 대화 입금 자동 기록':"이름 '청소' → '클린' (팀·대화방)"} — SQL 한 번만 실행해 주세요<span style="margin-left:auto;display:flex;gap:6px"><button class="btn sm" data-a="copyV3">SQL 복사</button><a class="btn sm ghost" href="https://supabase.com/dashboard/project/ldvknvmsnpbporxhnsli/sql/new" target="_blank" rel="noopener">SQL Editor 열기</a></span></div></section>` : ''}
    ${H.teamStrip ? H.teamStrip() : ''}
    ${waiting.length?`<section class="box"><div class="bh"><h3>✋ 승인 기다리는 신청 ${waiting.length}명</h3><span class="sub">여기서 바로 승인</span></div>
      ${waiting.map(({a,j})=>`<div class="hm-row"><div><b>${esc(H.P(a.staff_id).name)}</b><small>${md(j.job_date)} ${j.start_time?j.start_time.slice(0,5):''} · ${esc(j.title)} · ${appr(j).length}/${j.headcount}명</small></div>
        <span class="hm-btns"><button class="btn sm" data-a="approve" data-j="${j.id}" data-s="${a.staff_id}">승인</button><button class="btn sm ghost" data-a="reject" data-j="${j.id}" data-s="${a.staff_id}">거절</button></span></div>`).join('')}</section>`:''}
    ${S.owner && unpaidRows.length?`<section class="box"><div class="bh"><h3>💸 입금 완료 안 누른 지난 현장</h3><span class="sub">누르면 그날 정산으로</span></div>
      ${unpaidRows.map(({j,s})=>`<div class="hm-row"><div><b>${esc(s.name)}</b><small>${md(j.job_date)} · ${esc(j.title)}</small></div>
        <span class="hm-btns"><button class="btn sm" data-a="payDay" data-d="${j.job_date}">${md(j.job_date)} 정산 열기 →</button></span></div>`).join('')}</section>`:''}
    ${alerts.length?`<section class="box"><div class="bh"><h3>오늘 챙길 것</h3><span class="sub">누르면 해당 화면으로 가요</span></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px">${alerts.map(([c,t,go])=>`<a class="banner ${c==='warn'?'warn':'info'}" ${go[0]==='!'?`data-a="${go.slice(1)}" style="cursor:pointer;`:`href="#${go}" style="`}text-decoration:none;padding:8px 12px">${esc(t)} →</a>`).join('')}</div></section>`:''}
    <div class="g2">
      <section class="box"><div class="bh"><h3>오늘 ${md(today)}</h3><span style="display:flex;gap:6px">${S.owner?'<a class="btn sm" href="#pay" style="text-decoration:none">💸 오늘 정산</a>':''}<a class="btn sm ghost" href="#sched">일정판 →</a></span></div>
        ${todayList.map(x=>`<div class="rw"><span>${x.t?x.t.slice(0,5)+' · ':''}${x.h}</span></div>`).join('') || '<div class="note">오늘 일정이 없어요</div>'}</section>
      ${S.owner && H.paySummary ? (() => { const ps = H.paySummary(todayJ, (S.payouts14||[]).filter(x => x.paid_on === today && !x.void));
        return `<section class="box"><div class="bh"><h3>💸 오늘 정산</h3><a class="btn sm" href="#pay" style="text-decoration:none">정산 열기 →</a></div>
        ${ps.n ? `<div class="hp-k"><div><span>보낼 돈</span><b>${won(ps.net)}</b></div><div><span>남은 입금</span><b>${ps.left.length}명</b></div><div><span>입금 완료</span><b>${ps.paidN}명</b></div></div>
          ${ps.notDone ? `<div class="note" style="margin-top:8px">⏳ 아직 작업 끝 안 누른 직원 ${ps.notDone}명 · 끝나면 금액이 확정돼요</div>` : '<div class="note" style="margin-top:8px">✓ 오늘 현장 모두 끝났어요</div>'}
          ${ps.left.length ? `<div class="hp-list">${ps.left.slice(0,4).map(p => `<span>${esc(p.s.name)} <b>${won(p.net)}</b></span>`).join('')}${ps.left.length > 4 ? `<span>외 ${ps.left.length - 4}명</span>` : ''}</div>` : ''}`
        : '<div class="note">오늘 지급할 현장이 없어요</div>'}</section>`; })()
      : `<section class="box"><div class="bh"><h3>대표님 상태</h3></div><div class="note">${esc((S.boss||{}).state||'근무중')}${(S.boss||{}).memo?' · '+esc(S.boss.memo):''}</div></section>`}
    </div>
    ${H._hideRes || !S.owner ? '' : `    <section class="box hm-res"><div class="bh"><h3><i class="dot" style="background:var(--res)"></i>리츠부동산</h3>${S.owner&&S.mcode?`<a class="btn sm ghost" href="../maemul/?k=${encodeURIComponent(S.mcode)}">매물노트 열기 →</a>`:''}</div>${resHtml}</section>`}
    <section class="box"><div class="bh"><h3><i class="dot" style="background:var(--clean)"></i>리츠종합클린</h3><a class="btn sm ghost" href="#sched">일정판 →</a></div>${cleanHtml}</section>`;
  }
});

H.ACT.copyVN = async el => { const t = await (await fetch('update_v' + el.dataset.v + '.sql', {cache:'no-store'})).text(); H.copy(t, `v${el.dataset.v} SQL을 복사했어요 · SQL Editor에 붙여넣고 Run → 새로고침`); };
H.ACT.copyV19 = async () => { const t = await (await fetch(H.S.needV19 ? 'update_v19.sql' : H.S.needV22 ? 'update_v22.sql' : H.S.needV23 ? 'update_v23.sql' : H.S.needV24 ? 'update_v24.sql' : H.S.needV25 ? 'update_v25.sql' : H.S.needV26 ? 'update_v26.sql' : H.S.needV27 ? 'update_v27.sql' : 'update_v29.sql', {cache:'no-store'})).text(); H.copy(t, 'SQL을 복사했어요 · SQL Editor에 붙여넣고 Run → 새로고침'); };
H.ACT.copyV3 = async () => { const t = await (await fetch(H.S.needV3 ? 'update_v3.sql' : H.S.needV5 ? 'update_v5.sql' : H.S.needV6 ? 'update_v6.sql' : H.S.needV7 ? 'update_v7.sql' : H.S.needV9 ? 'update_v9.sql' : 'update_v10.sql', {cache:'no-store'})).text(); H.copy(t, 'SQL을 복사했어요 · SQL Editor에 붙여넣고 Run → 새로고침'); };
H.ACT.hmList = el => { const [t, L] = (H._hl || {})[el.dataset.k] || []; if (!L) return;
  if (!L.length) return H.toast(t + ' · 없어요');
  H.open(`<h3>${H.esc(t)} · ${L.length}건</h3><p class="note">누르면 그 현장으로 가요</p><div class="hml">${L.map(j => `<button type="button" class="hmi" data-a="${j._pay ? 'payDay' : 'schedGo'}" data-d="${j.job_date}" data-j="${j.id}"><b>${H.md(j.job_date)} ${j.start_time ? j.start_time.slice(0, 5) : ''}</b><span>${H.esc(j.title || '')}${j._who ? ` · <i>${H.esc(j._who)}</i>` : ''}</span><em>${j._pay ? '정산 열기 →' : j.status === 'quote' ? '견적 →' : '보기 →'}</em></button>`).join('')}</div><div class="sacts"><button class="btn ghost" data-a="close">닫기</button></div>`); };
H.ACT.payDay = el => { if (H.payDate) H.payDate(el.dataset.d); H.close && H.close(); H.go('pay'); };
H.ACT.bossIcs = () => { const k = H.S.settings.ics_key; H.copy(`${H.MAEMUL_API}?ics=${encodeURIComponent(typeof k === 'string' ? k : String(k))}&boss=1`, '구독 주소를 복사했어요 · 반영까지 몇 시간 걸릴 수 있어요'); };
// 매물노트 연결 (대표 링크 붙여넣기)
H.ACT.mmLink = () => H.open(`<form data-f="mmLink"><h3>매물노트 연결</h3><p class="note">대표님 매물노트 개인 링크를 붙여넣어 주세요. 예) team.earningplace.kr/maemul/?k=…</p>
  <div class="field"><label>매물노트 내 링크</label><input name="link" required autocomplete="off"></div>${H.sacts('연결하기')}</form>`);
H.FORM.mmLink = async v => {
  const raw = String(v.get('link')); const m = raw.match(/[?&]k=([A-Za-z0-9]+)/) || raw.match(/^([A-Za-z0-9]{16,})$/);
  if (!m) return H.toast('링크에서 개인 코드를 찾지 못했어요');
  const old = H.S.mcode; H.S.mcode = m[1];
  try { const d = await H.maemul('getBootstrap'); if (!d || !d.admin) throw new Error('대표 링크가 아니에요'); }
  catch(x){ H.S.mcode = old; return H.toast(x.message || '연결하지 못했어요'); }
  await H.q(H.sb.from('settings').upsert({key:'hq_maemul_code', value: H.S.mcode}));
  H.close(); H.toast('매물노트를 연결했어요'); await H.loadMaemul(); H.refresh();
};
// 1107: 현금영수증 발행할 것 목록 — 홈택스에서 발행하고 [발행했어요] 누르면 목록에서 빠짐
// 1207: 예약금 못 받음 — 목록에서 바로 [✓ 받았어요] / [금액 · 증빙] 열기
H.ACT.depWaitList = () => { const w = H.S.depWait || [], done = H.S.depDone || (H.S.depDone = []);
  const all = [...w, ...done.filter(d => !w.some(x => x.id === d.id))].sort((a,b) => a.job_date.localeCompare(b.job_date));
  const md = d => H.md ? H.md(d) : d, n = w.length;
  H.open(`<h3>예약금 못 받음 ${n}건</h3><p class="note">받았으면 <b>[✓ 받았어요]</b>만 누르면 끝이에요. 금액·결제 방법을 고칠 땐 [금액 · 증빙].</p>
    ${all.map(j => { const ok = done.some(d => d.id === j.id);
      return `<div class="dpr${ok ? ' ok' : ''}"><div class="dpt"><span>${ok ? '✓ ' : ''}${md(j.job_date)} ${H.esc(j.title||'')}</span><b>${Number(j.deposit_amount||0).toLocaleString()}</b></div>
      ${ok ? `<button class="dpu" data-a="depUndo" data-j="${j.id}">받음 처리됨 · 되돌리기</button>`
           : `<div class="dpb"><button class="btn" data-a="depPaid" data-j="${j.id}">✓ 받았어요</button><button class="btn ghost" data-a="depOpen" data-j="${j.id}">금액 · 증빙 ›</button></div>`}</div>`; }).join('') || '<div class="note">밀린 예약금이 없어요 👍</div>'}
    <div class="sacts"><button class="btn ghost" data-a="depClose">닫기</button></div>`); };
H.ACT.depPaid = async el => { const id = +el.dataset.j, S = H.S, j = (S.depWait||[]).find(x => x.id === id); if (!j) return;
  el.disabled = true;
  try { await H.q(H.sb.from('jobs').update({deposit_paid: true}).eq('id', id)); } catch(e){ el.disabled = false; return H.toast('저장하지 못했어요'); }
  S.depWait = S.depWait.filter(x => x.id !== id); (S.depDone || (S.depDone = [])).push(j);
  const jj = H.J && H.J(id); if (jj) jj.deposit_paid = true;
  H.toast('예약금 받음으로 바꿨어요'); H.ACT.depWaitList(); };
H.ACT.depUndo = async el => { const id = +el.dataset.j, S = H.S, j = (S.depDone||[]).find(x => x.id === id); if (!j) return;
  try { await H.q(H.sb.from('jobs').update({deposit_paid: false, deposit_paid_at: null}).eq('id', id)); } catch(e){ return H.toast('되돌리지 못했어요'); }
  S.depDone = S.depDone.filter(x => x.id !== id); S.depWait = [...(S.depWait||[]), j];
  const jj = H.J && H.J(id); if (jj) jj.deposit_paid = false;
  H.toast('되돌렸어요'); H.ACT.depWaitList(); };
H.ACT.depOpen = async el => { const id = +el.dataset.j;
  if (!(H.J && H.J(id))) { try { const r = await H.q(H.sb.from('jobs').select('*').eq('id', id)); if (r && r[0]) (H.S.jobs || (H.S.jobs = [])).push(r[0]); } catch(e){} }
  if (!(H.J && H.J(id))) return H.toast('현장을 찾지 못했어요');
  H.S.depDone = []; H.ACT.moneySheet(el); };
H.ACT.depClose = () => { const ch = (H.S.depDone||[]).length; H.S.depDone = []; H.close(); if (ch) H.refresh(); };
H.ACT.rcptList = () => {
  const ym = H.ymd(H.today()).slice(0,7), md = d => +d.slice(5,7) + '/' + +d.slice(8,10);
  const rows = (H.S.jobs||[]).filter(j => j.job_date.startsWith(ym)).flatMap(j => H.jobProofSplit(j).items.map(x => ({j, x})))
    .sort((a,b) => a.j.job_date.localeCompare(b.j.job_date));
  H.open(`<h3>현금영수증 발행할 것 · ${rows.length}건</h3><p class="note">지난 현장 중 받은 돈 10만 원 이상 현금·계좌이체예요. 홈택스에서 발행했으면 ⭕, 손님이 필요 없다고 하는 등 안 하면 ✕ — 누르면 빠져요.</p>
    ${rows.map(({j, x}) => `<div class="rw" style="align-items:center;gap:8px"><span><b>${md(j.job_date)} ${H.esc(j.title)}</b><br><small class="note">${H.esc(x.label)} ${H.won(x.amt)}원${x.how ? ' · ' + H.esc(x.how) : ''}${j.cust_phone ? ' · ' + H.esc(j.cust_phone) : ''}</small></span>
      <span style="display:flex;gap:6px;flex:none"><button class="btn sm" data-a="rcptDone" data-j="${j.id}" data-k="${x.k}" data-v="o">⭕ 발행</button><button class="btn sm ghost" data-a="rcptDone" data-j="${j.id}" data-k="${x.k}" data-v="x">✕ 안 함</button></span></div>`).join('') || '<div class="note">발행할 게 없어요 👍</div>'}
    <div class="sacts"><button type="button" class="btn ghost" data-a="close">닫기</button></div>`);
};
H.ACT.rcptDone = async el => {
  const j = (H.S.jobs||[]).find(x => x.id === +el.dataset.j), k = el.dataset.k; if (!j) return;
  const o = el.dataset.v !== 'x';   // ⭕ 발행 / ✕ 안 함 (증빙 '발행안함'으로 남김)
  let patch;
  if (k === 'deposit') patch = o ? {deposit_issued: true} : {deposit_proof: '발행안함'};
  else if (k === 'balance') patch = o ? {balance_issued: true} : {balance_proof: '발행안함'};
  else { const ex = (j.extras||[]).map((x, i) => 'x' + i === k ? Object.assign({}, x, o ? {issued: true} : {proof: '발행안함'}) : x); patch = {extras: ex}; }
  el.disabled = true;
  try { await H.q(H.sb.from('jobs').update(patch).eq('id', j.id)); Object.assign(j, patch); H.toast(o ? '발행으로 체크했어요' : '발행 안 함으로 체크했어요'); H.ACT.rcptList(); H.refresh && H.refresh(); }
  catch (e) { el.disabled = false; H.toast('저장 못 했어요: ' + (e.message || e)); }
};
})(window.HQ);
