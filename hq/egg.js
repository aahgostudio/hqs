/* 1205z 에그홈케어: 리츠종합클린 안의 프리미엄 입주·이사·리모델링 청소 브랜드 · 준비 프로세스
   1205zc 실무는 관리자(하진 실장)가 진행 · 대표님은 확인하고 '보완'을 남김 */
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
const save = async v => { const {error} = await sb.from('settings').upsert({key:'egg_steps', value:v}); if (error) return H.toast('저장 실패 · 에그 SQL(update_egg_mgr.sql)을 먼저 넣어주세요'), false; H.S.settings.egg_steps = v; return true; };
H.ACT.eggStep = async el => { if (el.closest('[data-a="eggMemo"]')) return; const i = el.dataset.i, v = st(), o = v[i] || {}, c = o.s || 0, n = (c + 1) % 3;
  v[i] = Object.assign({}, o, {s:n, at: n === 2 ? H.ymd(H.today()) : null, by: H.S.name || ''}); if (await save(v)) H.render(); };
// 대표님 보완 메모 (관리자는 읽고 반영 → '반영함' 누르면 메모 정리)
H.ACT.eggMemo = el => { const i = el.dataset.i, o = st()[i] || {};
  H.open(`<form data-f="eggMemo"><h3>${H.S.owner ? '✍️ 보완할 점 남기기' : '✍️ 대표님 보완 사항'}</h3><p class="note">${esc(STEPS[i][0])}</p><input type="hidden" name="i" value="${i}">
    ${H.S.owner ? `<textarea class="in" name="m" rows="4" placeholder="예: 체크리스트에 실리콘 곰팡이 항목 추가">${esc(o.memo || '')}</textarea>${H.sacts('남기기')}` : `<p style="white-space:pre-wrap">${esc(o.memo || '')}</p><div class="sacts"><button type="button" class="btn ghost" data-a="close">닫기</button><button class="btn">반영했어요</button></div>`}</form>`); };
H.FORM.eggMemo = async v => { const i = v.get('i'), all = st(), o = Object.assign({}, all[i] || {});
  if (H.S.owner) { o.memo = String(v.get('m') || '').trim(); o.memo_at = H.ymd(H.today()); o.done_memo = false; } else { o.done_memo = true; o.done_by = H.S.name || ''; }
  all[i] = o; if (await save(all)) { H.close(); H.toast(H.S.owner ? '하진 실장 화면에 보여요' : '반영 완료로 표시했어요'); H.render(); } };
// 1215 단계마다 자료 파일 (엑셀·PPT·PDF 등) — 잠긴 보관함 'docs'
const ICON = n => /\.(xlsx?|csv|numbers)$/i.test(n) ? '📊' : /\.(pptx?|key)$/i.test(n) ? '📑' : /\.(jpe?g|png|heic|webp|gif)$/i.test(n) ? '🖼️' : /\.(hwpx?)$/i.test(n) ? '📝' : '📄';
const KB = b => b >= 1048576 ? (b / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(b / 1024)) + 'KB';
const fileRow = (v, i) => { const F = (v[i] && v[i].files) || [];
  return `<div class="efs">${F.map((f, k) => `<span class="ef"><button type="button" class="efo" data-a="eggOpen" data-i="${i}" data-k="${k}">${ICON(f.name)} ${esc(f.name)} <small>${KB(f.size || 0)} · ${esc(f.owner ? '대표' : (f.by || '').slice(-2))} ${f.at ? md(f.at) : ''}</small></button>${H.S.owner || f.by === H.S.name ? `<button type="button" class="efx" data-a="eggFdel" data-i="${i}" data-k="${k}" aria-label="지우기">×</button>` : ''}</span>`).join('')}<button type="button" class="eup" data-a="eggUp" data-i="${i}">📎 파일 올리기</button></div>`; };
H.ACT.eggUp = el => { const i = el.dataset.i, inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true;
  inp.onchange = () => upFiles(i, [...(inp.files || [])]); inp.click(); };
H.eggDrop = (row, fs) => { const b = row.querySelector('[data-a="eggUp"]'); if (b) upFiles(b.dataset.i, fs); };
const upFiles = async (i, fs) => { if (!fs.length) return; const big = fs.find(f => f.size > 52428800); if (big) return H.toast(`${big.name} · 50MB 넘어서 못 올려요`);
    const add = [];
    for (let k = 0; k < fs.length; k++) { const f = fs[k]; H.toast(`올리는 중… ${k + 1}/${fs.length}`);
      const ext = ((f.name.match(/\.([A-Za-z0-9]{1,6})$/) || [])[1] || 'bin').toLowerCase(), path = `egg/${i}/${Date.now()}_${H.rnd(6)}.${ext}`;
      const r = await sb.storage.from('docs').upload(path, f, {contentType: f.type || 'application/octet-stream'});
      if (r.error) return H.toast(/bucket|not found/i.test(r.error.message || '') ? '자료 보관함이 아직 없어요 · update_docs.sql 먼저 넣어주세요' : '올리기 실패 · ' + r.error.message);
      add.push({name: f.name, path, size: f.size, by: H.S.name || '', owner: !!H.S.owner, at: H.ymd(H.today())}); }
    const all = st(); all[i] = Object.assign({}, all[i] || {}, {files: ((all[i] || {}).files || []).concat(add)});
    if (await save(all)) { H.toast(`${add.length}개 올렸어요`); H.render(); } };
H.ACT.eggOpen = async el => { const f = ((st()[el.dataset.i] || {}).files || [])[+el.dataset.k]; if (!f) return;
  const w = window.open('', '_blank'); const r = await sb.storage.from('docs').createSignedUrl(f.path, 600, {download: f.name});
  if (r.error) { if (w) w.close(); return H.toast('열지 못했어요 · ' + r.error.message); }
  if (w) w.location = r.data.signedUrl; else location.href = r.data.signedUrl; };
H.ACT.eggFdel = async el => { const i = el.dataset.i, k = +el.dataset.k, all = st(), F = ((all[i] || {}).files || []).slice(), f = F[k]; if (!f) return;
  if (!confirm(`'${f.name}' 파일을 지울까요? 되돌릴 수 없어요.`)) return;
  await sb.storage.from('docs').remove([f.path]); F.splice(k, 1); all[i] = Object.assign({}, all[i], {files: F}); if (await save(all)) { H.toast('지웠어요'); H.render(); } };
H.eggN = () => { const v = st(); return STEPS.filter((_, i) => v[i] && v[i].memo && !v[i].done_memo).length; };
H.view('egg', {label:'에그홈케어', async load(){}, render(){
  const v = st(), done = STEPS.filter((_, i) => v[i] && v[i].s === 2).length, LB = ['대기', '진행 중', '완료'];
  return `<div class="egh"><div><h1><small>PREMIUM HOME CARE · by RITZ</small>에그홈케어</h1><p class="egt">*리츠종합클린의 프리미엄 홈케어 서비스</p><p>프리미엄 입주 · 이사 · 리모델링 청소</p></div></div>
  <div class="gside"><section class="box"><div class="bh"><h3>🥚 준비 프로세스</h3><span class="sub">${STEPS.length}단계 · ${done}/${STEPS.length} 완료 · ${H.S.owner ? '실무 하진 실장 · 대표님은 ✍️ 보완' : '누르면 대기 → 진행 → 완료 · ✍️ 대표님 보완 확인'}</span></div>
    <div class="egb"><i style="width:${Math.round(done / STEPS.length * 100)}%"></i></div>
    ${STEPS.map(([t, d], i) => { const s = (v[i] && v[i].s) || 0; return `<div class="egs s${s}" ${H.S.owner ? '' : `data-a="eggStep" data-i="${i}" role="button"`}><div class="n">${i + 1}</div><div class="tx"><b>${esc(t)}</b><i>${esc(d)}</i>${fileRow(v, i)}</div><span style="display:flex;flex-direction:column;gap:4px;align-items:flex-end"><span class="eg${s}">${LB[s]}${s === 2 && v[i].at ? ' ' + md(v[i].at) : ''}</span>${v[i] && v[i].by ? `<small class="note">${esc(v[i].by)}</small>` : ''}<button type="button" class="egm ${v[i] && v[i].memo && !v[i].done_memo ? 'on' : v[i] && v[i].memo ? 'ok' : ''}" data-a="eggMemo" data-i="${i}">${v[i] && v[i].memo ? (v[i].done_memo ? '✓ 보완 반영' : '✍️ 보완 있음') : H.S.owner ? '✍️ 보완' : ''}</button></span></div>`; }).join('')}</section>
  <div><section class="box"><div class="bh"><h3>리츠 vs 에그 <small class="note">(제안)</small></h3></div>
    <div class="rw"><b>리츠종합클린</b><span class="note">상가·사무실·일반 가정 · 정기관리</span></div><div class="rw"><b style="color:#7A5A1E">에그홈케어</b><span class="note">입주·이사·리모델링 · 프리미엄 1회</span></div>
    <div class="rw"><b>팀</b><span class="note">에그는 상위 등급 팀장만</span></div><div class="rw"><b>약속</b><span class="note">검수 동행 · 사진 리포트 · 7일 보증</span></div></section>
  <section class="box"><div class="bh"><h3>이번 달 에그</h3><span class="sub">정식 오픈 후 채워져요</span></div><div class="rw"><b>문의</b><span>0</span></div><div class="rw"><b>예약</b><span>0</span></div><div class="rw"><b>후기</b><span>0</span></div></section>
  <div class="egw">⚠️ <b>놓치기 쉬운 것</b><br>• '에그홈케어' <b>상표 등록</b> 가능 여부 — 변리사 확인<br>• 프리미엄은 사고 1건이 치명적 → <b>배상책임보험</b> 보장 범위 확인<br>• 사업자는 어닝플레이스 그대로, 브랜드만 분리 — 세무사 확인</div></div></div>`; }});
})(window.HQ);
