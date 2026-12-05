/* 1205z 에그홈케어: 리츠종합클린 안의 프리미엄 입주·이사·리모델링 청소 브랜드 · 준비 프로세스 */
(function(H){
const {esc, md, sb} = H;
const STEPS = [
  ['브랜드 방향 정하기', '프리미엄 입주·이사·리모델링 · 리츠 안의 상위 라인'],
  ['서비스 기준 만들기', '프리미엄 체크리스트(일반 리츠보다 항목 많게) · 마감 검수 · 작업 전후 사진 리포트'],
  ['가격 정하기', '평당 단가 · 리츠 일반 대비 몇 % 위로 갈지 · 옵션(새집증후군·줄눈·코팅)'],
  ['전담 팀 꾸리기', '평가 노트 상위 등급 팀장만 · 에그 인증 교육 · 유니폼'],
  ['브랜드 자료', '로고·색 · 명함 · 소개서 · 홈페이지 /egg 페이지'],
  ['고객 경험 설계', '예약 → 사전 방문 점검 → 작업 → 고객 동행 검수 → 7일 A/S 보증'],
  ['판매 채널', '인테리어·리모델링 업체 제휴(영업 DB 일반 청소) · 입주 박람회 · 숨고 · 인스타'],
  ['베타 → 정식 오픈', '베타 고객 5곳 · 후기·사진 쌓기 → 정식 오픈']];
const st = () => Object.assign({0:{s:2, at:'2026-12-05'}, 1:{s:1}}, (H.S.settings || {}).egg_steps || {});
H.ACT.eggStep = async el => { if (!H.S.owner) return; const i = el.dataset.i, v = st(), c = (v[i] && v[i].s) || 0, n = (c + 1) % 3;
  v[i] = n === 2 ? {s:2, at:H.ymd(H.today())} : {s:n}; await H.q(sb.from('settings').upsert({key:'egg_steps', value:v})); H.S.settings.egg_steps = v; H.render(); };
H.view('egg', {label:'에그홈케어', owner:true, async load(){}, render(){
  const v = st(), done = STEPS.filter((_, i) => v[i] && v[i].s === 2).length, LB = ['대기', '진행 중', '완료'];
  return `<div class="egh"><div><h1><small>PREMIUM HOME CARE · by RITZ</small>에그홈케어</h1><p class="egt">*리츠종합클린의 프리미엄 홈케어 서비스</p><p>프리미엄 입주 · 이사 · 리모델링 청소</p></div>
    <div class="egl"><div>현대 <b>→ 제네시스</b></div><div>도요타 <b>→ 렉서스</b></div><div class="pm">리츠종합클린 <b>→ 에그홈케어</b></div></div></div>
  <div class="gside"><section class="box"><div class="bh"><h3>🥚 준비 프로세스</h3><span class="sub">${STEPS.length}단계 · ${done}/${STEPS.length} 완료${H.S.owner ? ' · 누르면 대기 → 진행 → 완료' : ''}</span></div>
    <div class="egb"><i style="width:${Math.round(done / STEPS.length * 100)}%"></i></div>
    ${STEPS.map(([t, d], i) => { const s = (v[i] && v[i].s) || 0; return `<div class="egs s${s}" data-a="eggStep" data-i="${i}" role="button"><div class="n">${i + 1}</div><div class="tx"><b>${esc(t)}</b><i>${esc(d)}</i></div><span class="eg${s}">${LB[s]}${s === 2 && v[i].at ? ' ' + md(v[i].at) : ''}</span></div>`; }).join('')}</section>
  <div><section class="box"><div class="bh"><h3>리츠 vs 에그 <small class="note">(제안)</small></h3></div>
    <div class="rw"><b>리츠종합클린</b><span class="note">상가·사무실·일반 가정 · 정기관리</span></div><div class="rw"><b style="color:#7A5A1E">에그홈케어</b><span class="note">입주·이사·리모델링 · 프리미엄 1회</span></div>
    <div class="rw"><b>팀</b><span class="note">에그는 상위 등급 팀장만</span></div><div class="rw"><b>약속</b><span class="note">검수 동행 · 사진 리포트 · 7일 보증</span></div></section>
  <section class="box"><div class="bh"><h3>이번 달 에그</h3><span class="sub">정식 오픈 후 채워져요</span></div><div class="rw"><b>문의</b><span>0</span></div><div class="rw"><b>예약</b><span>0</span></div><div class="rw"><b>후기</b><span>0</span></div></section>
  <div class="egw">⚠️ <b>놓치기 쉬운 것</b><br>• '에그홈케어' <b>상표 등록</b> 가능 여부 — 변리사 확인<br>• 프리미엄은 사고 1건이 치명적 → <b>배상책임보험</b> 보장 범위 확인<br>• 사업자는 어닝플레이스 그대로, 브랜드만 분리 — 세무사 확인</div></div></div>`; }});
})(window.HQ);
