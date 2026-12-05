/* 1205m 평가 노트 · 승급 결재
   결재라인: 작성(팀장·팀원·실장) → 1차 실장 → 최종 대표
   실장님: 하진 레이블 › 📝 평가 노트 / 대표님: 리츠종합클린 › 📝 평가·결재 (같은 화면, 대표님만 승인 버튼) */
(function(H){
const {esc, sb} = H;
const ACC = '#0F766E';
// 청소 등급 사다리 (hr.js 레벨과 같은 이름)
const LADDER = ['교육생', '가정청소 팀원 (일반)', '가정청소 팀원 (고정)', '가정청소 팀장', '상가청소 팀장', '특수청소 팀장'];
const ROLE2LV = {'교육생':'교육생', '팀원':'가정청소 팀원 (일반)', '고정팀원':'가정청소 팀원 (고정)', '팀장':'가정청소 팀장', '상가팀장':'상가청소 팀장', '특수팀장':'특수청소 팀장'};
const LV2ROLE = Object.fromEntries(Object.entries(ROLE2LV).map(([r, l]) => [l, r]));
const SHORT = l => String(l || '').replace('가정청소 ', '').replace(' (일반)', '').replace(' (고정)', ' 고정');
// 기준 예시 (제안) — 승인 전 기준안 칸에 미리 채워두는 값
const SUGGEST = [
  {to:'가정청소 팀원 (일반)', jobs:10, acc:1, months:0, star:3.5, rec:false},
  {to:'가정청소 팀원 (고정)', jobs:30, acc:0, months:3, star:4.0, rec:false},
  {to:'가정청소 팀장',        jobs:60, acc:0, months:3, star:4.3, rec:true},
  {to:'상가청소 팀장',        jobs:null, acc:null, months:null, star:null, rec:true},
  {to:'특수청소 팀장',        jobs:null, acc:null, months:null, star:null, rec:true}];
const KIND = {promo:['⬆️ 승급','up'], rule:['📏 승급 기준','ch'], contract:['📄 계약 변경','ch'], end:['⛔ 계약 해지','end'], ask:['💬 요청','ask']};
const DEC = {ok:'✅ 승인', hold:'⏸ 보류', no:'✖ 반려'};
const E = {tab:'tr', notes:[], reqs:[], rules:null, ruleHist:[], jobs:{}, need:false};

const owner = () => !!H.S.owner;
const cleanTeams = () => ((H.GROUPS||[]).find(g => g.key === 'CLEAN') || {teams:['OPS','SPT','PRT']}).teams;
// 1205m 실장급(김하진 등)은 대표님만 평가 · 실장 화면엔 안 보임 / 팀장끼리는 서로 안 보이게 (직원 앱 단계에서 적용)
const MGRS = ['김하진', '신봉진'];   // 1205m 직급이 '팀장'으로 저장돼 있어도 실장급으로
const isMgrLv = s => /실장/.test(s.role || '') || MGRS.includes(s.name);
const people = () => (H.S.staff||[]).filter(s => cleanTeams().includes(s.team) && s.status !== 'left' && !/대표|소장/.test(s.role || '') && (owner() || !isMgrLv(s)));
const byJobs = (a, b) => ((E.jobs[b.id] || []).length - (E.jobs[a.id] || []).length) || String(a.name).localeCompare(b.name);
const rk = s => isMgrLv(s) ? 99 : LADDER.indexOf(lvOf(s));
const lvOf = s => s.team === 'PRT' ? '도급' : isMgrLv(s) ? '실장' : (ROLE2LV[s.role] || s.role || '미정');
const nextLv = lv => { const i = LADDER.indexOf(lv); return i >= 0 && i < 3 ? LADDER[i + 1] : null; };
const dt = s => { const d = new Date(s); return `${d.getMonth()+1}/${d.getDate()}`; };
const stars = n => n ? '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n)) : '';

H.evLoad = async () => {
  try {
    const [n, r, ru, as] = await Promise.all([
      H.q(sb.from('eval_notes').select('*').order('created_at', {ascending:false}).limit(1000)),
      H.q(sb.from('eval_req').select('*').order('created_at', {ascending:false}).limit(300)),
      H.q(sb.from('promo_rules').select('*').order('eff_date', {ascending:false}).order('id', {ascending:false}).limit(20)),
      H.q(sb.from('assignments').select('staff_id,jobs!inner(id,job_date,status,cs)').eq('status', 'approved').lte('jobs.job_date', H.ymd(H.today())).limit(20000))]);
    E.notes = n || []; E.reqs = r || []; E.ruleHist = ru || []; E.need = false;
    const t = H.ymd(H.today()); E.rules = (E.ruleHist.find(x => x.eff_date <= t) || null);
    const J = {}; (as || []).forEach(a => { const j = a.jobs; if (!j || ['cancelled','quote'].includes(j.status)) return;
      (J[a.staff_id] = J[a.staff_id] || []).push({d: j.job_date, bad: !!(j.cs && (j.cs.claim || j.cs.revisit)), why: j.cs && (j.cs.claim || (j.cs.revisit ? '재방문' : ''))}); });
    E.jobs = J;
  } catch(e) { if (/eval_|promo_rules|relation|does not exist/i.test(e.message || '')) { E.need = true; return; } throw e; }
};

// 한 사람 숫자: 현장 수 · 사고(기간) · 평균 별
const statOf = (sid, months) => {
  const js = E.jobs[sid] || [], since = months ? H.ymd(H.addDays(H.today(), -Math.round(months * 30.4))) : '';
  const bad = js.filter(j => j.bad && (!since || j.d >= since));
  const ns = E.notes.filter(x => x.staff_id === sid), sc = ns.flatMap(x => [x.s_skill, x.s_att, x.s_time]).filter(Boolean);
  return {jobs: js.length, acc: bad.length, accList: bad.slice(-3), star: sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : null, nN: ns.length, rec: ns.filter(x => x.rec).length, last: ns[0]};
};
const ruleFor = to => E.rules && (E.rules.rules || []).find(r => r.to === to);
// 기준 판정: null = 기준 없음, {ok, miss:[...]}
const check = (s, to) => { const r = ruleFor(to); if (!r || (r.jobs == null && r.acc == null && r.star == null)) return null;
  const st = statOf(s.id, r.months || 0), miss = [];
  if (r.jobs != null && st.jobs < r.jobs) miss.push(`현장 ${st.jobs}/${r.jobs}곳`);
  if (r.acc != null && st.acc > r.acc) miss.push(`사고 ${st.acc}건 (${r.months ? '최근 ' + r.months + '달 ' : ''}${r.acc}건 이하)`);
  if (r.star != null && (st.star == null || st.star < r.star)) miss.push(`평균 ★${st.star ? st.star.toFixed(1) : '없음'} (${r.star} 이상)`);
  if (r.rec && !st.rec) miss.push('실장·팀장 추천 필요');
  return {ok: !miss.length, miss}; };

const pend = () => E.reqs.filter(r => r.step !== 'done');
H.evBossN = () => E.reqs.filter(r => r.step === 'boss').length;

function statRow(s){ const st = statOf(s.id, (ruleFor(nextLv(lvOf(s))) || {}).months || 3);
  return `<div class="evk"><div><b>${st.jobs}</b><small>현장</small></div><div class="${st.acc ? 'bad' : 'good'}"><b>${st.acc}</b><small>사고${(ruleFor(nextLv(lvOf(s))) || {}).months === 0 ? '' : ' 3달'}</small></div><div><b>${st.star ? '★' + st.star.toFixed(1) : '–'}</b><small>평가 ${st.nN}건</small></div>${st.rec ? `<div><b>${st.rec}</b><small>추천</small></div>` : ''}</div>`; }

function personCard(s){
  const lv = lvOf(s), nx = s.team === 'PRT' ? null : nextLv(lv), ck = nx ? check(s, nx) : null, st = statOf(s.id, 3);
  const open = E.reqs.find(r => r.staff_id === s.id && r.step !== 'done');
  const crew = s.team === 'PRT' ? (H.S.staff || []).filter(x => x.crew_lead === s.id && x.status !== 'left') : [];
  return `<div class="evc"><div class="evn"><b>${esc(s.name)}${s.team === 'PRT' ? '팀' : ''}</b><span class="evlv ${s.team === 'PRT' ? 'p' : ''}">${s.team === 'PRT' ? '도급 사장' : esc(SHORT(lv))}</span>${crew.length ? `<small class="note">팀원 ${crew.map(x => esc(x.name)).join('·')}</small>` : ''}${ck && ck.ok ? '<span class="evgo">🎯 승급 가능</span>' : ''}${open ? `<span class="evpend">${KIND[open.kind][0]} 결재 중</span>` : ''}</div>
    ${statRow(s)}${st.last ? `<div class="evmemo"><span class="st">${stars((st.last.s_skill + st.last.s_att + st.last.s_time) / 3)}</span> ${esc(st.last.memo || '')} <small>· ${esc(st.last.by_name || '')} ${dt(st.last.created_at)}</small></div>` : ''}
    ${st.accList.length ? `<div class="evacc">⚠ 사고: ${st.accList.map(a => `${H.md(a.d)} ${esc(a.why || '')}`).join(' · ')}</div>` : ''}
    <div class="evb"><button class="btn sm ghost" data-a="evNote" data-s="${s.id}">✏️ 평가</button>
    ${s.team === 'PRT' ? `<button class="btn sm ghost evy" data-a="evReq" data-k="contract" data-s="${s.id}">📄 계약 변경</button><button class="btn sm ghost evr" data-a="evReq" data-k="end" data-s="${s.id}">⛔ 계약 해지</button>`
      : nx ? `<button class="btn sm ghost" data-a="evReq" data-k="promo" data-s="${s.id}">⬆️ 승급 요청</button>` : ''}
    <button class="btn sm ghost" data-a="evReq" data-k="ask" data-s="${s.id}">💬 요청</button></div></div>`; }

function line(r){ const by = esc(r.by_name || ''), a = r.by_staff ? `<span class="d">작성 ${by} ✓</span>` : '';
  const m = r.by_staff ? (r.mgr_at ? `<span class="d">실장 ${r.mgr_ok ? '👍' : '⏸'}</span>` : '<span class="n">실장 검토</span>') : `<span class="d">${by || '실장'} 작성 ✓</span>`;
  const b = r.step === 'done' ? `<span class="d">${DEC[r.decision] || '끝'}</span>` : r.step === 'boss' ? '<span class="n">대표 승인</span>' : '<span>대표 승인</span>';
  return `<div class="evline">${a}${m}${b}</div>`; }

function ruleTable(rules, old){ const o = old ? Object.fromEntries((old.rules || []).map(r => [r.to, r])) : {};
  const c = (r, k, f) => { const v = r[k], ov = o[r.to] ? o[r.to][k] : undefined, ch = old && ov !== undefined && ov !== v;
    return `<td>${ch ? `<b style="color:#B45309">${f(v)}</b><span class="evold">${f(ov)}</span>` : f(v)}</td>`; };
  const n = v => v == null ? '—' : v, mo = v => v == null ? '—' : v === 0 ? '전체' : v + '달';
  return `<table class="evt"><tr><th>승급</th><th>현장</th><th>사고</th><th>기간</th><th>별</th><th>추천</th></tr>${(rules || []).map(r => `<tr><td>→ ${esc(SHORT(r.to))}</td>${c(r,'jobs',n)}${c(r,'acc',n)}${c(r,'months',mo)}${c(r,'star',n)}${c(r,'rec',v => v ? '✔' : '–')}</tr>`).join('')}</table>`; }

function reqCard(r){ const s = r.staff_id ? H.P(r.staff_id) : null, [kl, kc] = KIND[r.kind] || ['요청','ask'];
  const title = r.kind === 'promo' ? `${esc(s.name)} · ${esc(SHORT(r.from_lv))} → ${esc(SHORT(r.to_lv))}` : r.kind === 'rule' ? `청소 승급 기준안${r.eff_date ? ' · ' + H.md(r.eff_date) + '부터' : ''}` : `${s ? esc(s.name) : ''}${r.eff_date ? ' · ' + H.md(r.eff_date) + (r.kind === 'end' ? ' 마지막 현장' : '부터') : ''}`;
  const pl = r.payload || {}, ck = r.kind === 'promo' && s && s.id ? check(s, r.to_lv) : null;
  const acts = r.step === 'done' ? `<div class="evres ${r.decision}">${DEC[r.decision] || ''} ${r.decided_at ? dt(r.decided_at) : ''}${r.boss_note ? ` · "${esc(r.boss_note)}"` : ''}</div>`
    : owner() && r.step === 'boss' ? `<div class="evb"><button class="btn sm evok" data-a="evDec" data-d="ok" data-id="${r.id}">승인${r.kind === 'promo' ? ' (등급 바뀜)' : r.kind === 'rule' ? ' (이 기준 적용)' : ''}</button><button class="btn sm ghost" data-a="evDec" data-d="hold" data-id="${r.id}">보류</button><button class="btn sm ghost evr" data-a="evDec" data-d="no" data-id="${r.id}">반려</button>${r.kind === 'rule' ? `<button class="btn sm ghost" data-a="evRule" data-id="${r.id}">✏️ 고쳐서 승인</button>` : ''}</div>`
    : !owner() && r.step === 'mgr' ? `<div class="evb"><button class="btn sm evokg" data-a="evMgr" data-ok="1" data-id="${r.id}">추천해서 올리기</button><button class="btn sm ghost" data-a="evMgr" data-ok="0" data-id="${r.id}">보류해서 올리기</button></div>`
    : '<div class="evres wait">대표님 결재 기다리는 중</div>';
  return `<div class="evc"><span class="evkind ${kc}">${kl}</span><div class="evt1">${title}</div>
    ${r.kind === 'promo' && s && s.id ? statRow(s) : ''}${ck && !ck.ok ? `<div class="evacc">⚠ 기준 미달: ${ck.miss.map(esc).join(' · ')}</div>` : ''}
    ${r.kind === 'rule' ? ruleTable(pl.rules, E.rules) : ''}
    ${r.kind === 'contract' && pl.what ? `<div class="evmemo"><b>${esc(pl.what)}</b></div>` : ''}
    ${r.body ? `<div class="evmemo">${esc(r.body)}</div>` : ''}${r.mgr_note ? `<div class="evmemo">실장: ${esc(r.mgr_note)}</div>` : ''}
    ${line(r)}${acts}</div>`; }

function evView(){
  if (E.need) return `<section class="box"><div class="banner warn"><b>평가 노트를 쓰려면 SQL 업데이트가 필요해요</b> — 대표님이 update_eval.sql을 한 번 실행해 주세요.</div></section>`;
  const P = people(), tr = P.filter(s => lvOf(s) === '교육생'), tm = P.filter(s => s.team === 'OPS' && lvOf(s) !== '교육생'), sp = P.filter(s => s.team === 'SPT' && lvOf(s) !== '교육생'), pr = P.filter(s => s.team === 'PRT' && !s.crew_lead);   // 1205m 도급은 사장(팀장)만 팀 단위로
  const box = owner() ? E.reqs.filter(r => r.step === 'boss').length : E.reqs.filter(r => r.step === 'mgr').length;
  const sign = H.cur && H.cur() === 'evsign', evOnly = H.cur && H.cur() === 'evalbox';   // 1205zf 대표님: 평가 / 결재 분리
  let T = [['tr', `교육생 ${tr.length}`], ['tm', `직영 ${tm.length}`], ['sp', `지원 ${sp.length}`], ['pr', `도급업체 ${pr.length}`], ['rule', '기준'], ['box', `결재함${box ? ' ' + box : ''}`]];
  if (sign) { T = [['box', `기다림 ${box}`], ['done', '끝난 결재'], ['rule', '승급 기준']]; if (!['box', 'done', 'rule'].includes(E.tab)) E.tab = 'box'; }
  else if (evOnly) { T = T.slice(0, 4); if (!['tr', 'tm', 'sp', 'pr'].includes(E.tab)) E.tab = 'tm'; }
  let body = '';
  if (E.tab === 'tr') body = tr.map(personCard).join('') || '<p class="empty">교육생이 없어요</p>';
  else if (E.tab === 'tm') body = tm.sort((a, b) => rk(b) - rk(a) || String(a.name).localeCompare(b.name)).map(personCard).join('') || '<p class="empty">없어요</p>';   // 직영 = 등급 높은 순
  else if (E.tab === 'sp') body = sp.sort(byJobs).map(personCard).join('') || '<p class="empty">없어요</p>';   // 지원 = 현장 많이 간 순
  else if (E.tab === 'pr') body = `<p class="note" style="margin:0 0 8px">🔒 도급업체 평가는 실장님·대표님만 봐요</p>` + (pr.sort(byJobs).map(personCard).join('') || '<p class="empty">도급업체가 없어요</p>');
  else if (E.tab === 'rule') { const pr0 = E.reqs.find(r => r.kind === 'rule' && r.step !== 'done');
    body = `${E.rules ? `<div class="evc"><div class="evt1">지금 승급 기준 <small class="note">${H.md(E.rules.eff_date)}부터</small></div>${ruleTable(E.rules.rules)}</div>` : ''}
      ${pr0 ? reqCard(pr0) : `<div class="evc"><div class="evt1">📏 ${E.rules ? '기준 바꾸기' : '승급 기준안'}</div>${ruleForm(null, true)}</div>`}
      ${E.ruleHist.length > 1 ? `<details class="evc"><summary>예전 기준 ${E.ruleHist.length - 1}개</summary>${E.ruleHist.slice(1).map(x => `<p class="note">${H.md(x.eff_date)}부터</p>${ruleTable(x.rules)}`).join('')}</details>` : ''}`; }
  else if (E.tab === 'done') { const D = E.reqs.filter(r => r.step === 'done').slice(0, 40); body = D.map(reqCard).join('') || '<p class="empty">끝난 결재가 없어요</p>'; }
  else { const P0 = pend(), D = sign ? [] : E.reqs.filter(r => r.step === 'done').slice(0, 15);
    body = (P0.length ? P0.map(reqCard).join('') : '<p class="empty">기다리는 결재가 없어요</p>') + (D.length ? `<h4 class="evh">끝난 결재</h4>` + D.map(reqCard).join('') : ''); }
  return `<section class="box evbox"><div class="bh"><h3>${sign ? '결재' : evOnly ? '평가' : '평가 노트'}</h3><span class="sub">${sign ? '작성 → 실장 1차 → 대표 최종' : evOnly ? '사고·현장 수는 자동 · 승급은 결재로 올라가요' : '작성 → 실장 1차 → 대표 최종 · 사고·현장 수는 자동'}</span></div>
    <div class="evseg">${T.map(([k, l]) => `<button class="${E.tab === k ? 'on' : ''}" data-a="evTab" data-k="${k}">${l}</button>`).join('')}</div>${body}</section>`; }

H.ACT.evTab = el => { E.tab = el.dataset.k; H.render(); };
const reload = async () => { await H.evLoad(); H.render(); };

/* ---- 평가 쓰기 ---- */
const starSel = (n, l) => `<div class="field"><label>${l}</label><div class="evstars">${[1,2,3,4,5].map(i => `<label><input type="radio" name="${n}" value="${i}" ${i === 4 ? 'checked' : ''}><span>${'★'.repeat(i)}</span></label>`).join('')}</div></div>`;
H.ACT.evNote = el => { const s = H.P(el.dataset.s), j = el.dataset.j ? (H.S.jobs || []).find(x => x.id === +el.dataset.j) : null;
  H.open(`<form data-f="evNote"><h3>✏️ ${esc(s.name)} 평가</h3>${el.dataset.j ? `<p class="note">🎓 교육 동행 현장${j ? ' · ' + esc(j.title || '') : ''}</p>` : ''}<input type="hidden" name="s" value="${s.id}"><input type="hidden" name="j" value="${el.dataset.j || ''}">
    ${starSel('a', '실력')}${starSel('b', '태도')}${starSel('c', '시간 약속')}
    <div class="field"><label>한 줄 메모</label><input name="memo" maxlength="300" placeholder="현장에서 본 것"></div>
    ${s.team === 'PRT' ? '' : '<label class="chk"><input type="checkbox" name="rec"> 👍 승급 추천</label>'}${H.sacts('저장')}</form>`); };
H.FORM.evNote = async v => { await H.q(sb.from('eval_notes').insert({staff_id: v.get('s'), job_id: +v.get('j') || null, s_skill: +v.get('a'), s_att: +v.get('b'), s_time: +v.get('c'), memo: (v.get('memo') || '').trim() || null, rec: !!v.get('rec'), by_name: H.S.name || null}));
  H.close(); H.toast('평가를 저장했어요'); EDU.t = 0; if (H.cur() === 'label') { await H.evEduLoad(); H.render(); } else await reload(); };

/* ---- 승급·계약·요청 올리기 ---- */
H.ACT.evReq = el => { const s = H.P(el.dataset.s), k = el.dataset.k, lv = lvOf(s), nx = nextLv(lv);
  const ups = LADDER.filter((l, i) => i > LADDER.indexOf(lv));
  const f = k === 'promo' ? `<div class="field"><label>${esc(SHORT(lv))} → 올릴 등급</label><select name="to">${ups.map(l => `<option ${l === nx ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
      <div class="field"><label>이유 (현장에서 본 것)</label><textarea name="body" rows="3" required></textarea></div><div class="field"><label>언제부터</label><input type="date" name="eff" value="${H.ymd(H.addDays(H.today(), 2))}"></div>`
    : k === 'contract' ? `<div class="field"><label>무엇을 바꾸나요</label><select name="what"><option>정산 방식 A ↔ B</option><option>본사 몫 비율</option><option>맡는 지역</option><option>기타</option></select></div>
      <div class="field"><label>내용</label><textarea name="body" rows="3" required placeholder="예: B → A로 (예약금만 본사)"></textarea></div><div class="field"><label>언제부터</label><input type="date" name="eff" required></div>`
    : k === 'end' ? `<div class="field"><label>해지 이유</label><textarea name="body" rows="3" required></textarea></div><div class="field"><label>마지막 현장 날짜</label><input type="date" name="eff" required></div>`
    : `<div class="field"><label>대표님께 요청</label><textarea name="body" rows="4" required></textarea></div>`;
  H.open(`<form data-f="evReq"><h3>${KIND[k][0]} · ${esc(s.name)}</h3><p class="note">${owner() ? '바로 결재함에 올라가요' : '대표님 결재함으로 올라가요'}</p><input type="hidden" name="s" value="${s.id}"><input type="hidden" name="k" value="${k}">${f}${H.sacts('대표님께 올리기')}</form>`); };
H.FORM.evReq = async v => { const s = H.P(v.get('s')), k = v.get('k');
  if (E.reqs.find(r => r.staff_id === s.id && r.kind === k && r.step !== 'done')) return H.toast('같은 요청이 이미 결재 중이에요');
  await H.q(sb.from('eval_req').insert({kind: k, staff_id: s.id, from_lv: k === 'promo' ? lvOf(s) : null, to_lv: k === 'promo' ? v.get('to') : null,
    body: (v.get('body') || '').trim(), eff_date: v.get('eff') || null, payload: k === 'contract' ? {what: v.get('what')} : null, step: 'boss', by_name: H.S.name || null}));
  H.close(); H.toast('대표님 결재함에 올렸어요'); E.tab = 'box'; await reload(); };

/* ---- 기준안 (실장: 올리기 / 대표: 바로 적용 · 고쳐서 승인) ---- */
// 1205m 기준안은 탭에서 바로 보이는 표 (버튼 없이) · 맨 아래 [결재 요청]
function ruleForm(rq, inline){ const base = (rq && rq.payload && rq.payload.rules) || (E.rules && E.rules.rules) || SUGGEST;
  const inp = (i, k, v, w) => `<input name="${k}${i}" value="${v == null ? '' : v}" inputmode="decimal" placeholder="—" style="width:${w || 52}px;text-align:center">`;
  return `<form data-f="evRule">${inline ? '' : `<h3>📏 ${rq ? '고쳐서 승인' : '승급 기준'}</h3>`}
    <p class="note">${E.rules ? '지금 기준에서 고칠 칸만 바꾸세요' : '예시 숫자(제안)가 채워져 있어요 · 고쳐서 쓰세요'} · 빈칸 = 기준 없음 · 기간 0 = 전체</p><input type="hidden" name="rq" value="${rq ? rq.id : ''}">
    <div class="tbl"><table class="evt"><tr><th>승급</th><th>현장<br>몇 곳+</th><th>사고<br>몇 건↓</th><th>기간<br>(달)</th><th>별<br>이상</th><th>추천</th></tr>
    ${base.map((r, i) => `<tr><td>→ ${esc(SHORT(r.to))}<input type="hidden" name="to${i}" value="${esc(r.to)}"></td><td>${inp(i,'j',r.jobs)}</td><td>${inp(i,'a',r.acc,44)}</td><td>${inp(i,'m',r.months,44)}</td><td>${inp(i,'s',r.star,48)}</td><td><input type="checkbox" name="r${i}" ${r.rec ? 'checked' : ''}></td></tr>`).join('')}</table></div>
    ${rq ? '' : `<div class="field"><label>이유</label><input name="body" ${owner() ? '' : 'required'} placeholder="왜 이 숫자인지 (예: 고정팀원 30곳은 3달 넘게 걸림)"></div>`}<div class="field"><label>언제부터</label><input type="date" name="eff" value="${(rq && rq.eff_date) || H.ymd(H.today())}" required></div>
    <input type="hidden" name="n" value="${base.length}">${inline ? `<div class="evb"><button class="btn" type="submit" style="background:${ACC};border-color:${ACC}">${owner() ? '✅ 이 기준 바로 적용' : '📨 대표님께 결재 요청'}</button></div>` : H.sacts(rq ? '이대로 승인' : owner() ? '바로 적용' : '대표님께 결재 요청')}</form>`; }
H.ACT.evRule = el => { const rq = el.dataset.id ? E.reqs.find(r => r.id === +el.dataset.id) : null; H.open(ruleForm(rq), true); };
H.FORM.evRule = async v => { const n = +v.get('n'), num = x => { const t = String(v.get(x) || '').trim(); return t === '' ? null : +t; };
  const rules = Array.from({length: n}, (_, i) => ({to: v.get('to' + i), jobs: num('j' + i), acc: num('a' + i), months: num('m' + i), star: num('s' + i), rec: !!v.get('r' + i)}));
  const eff = v.get('eff'), rq = +v.get('rq') || null;
  if (owner()) {
    let id = rq; if (!id) { const r = await H.q(sb.from('eval_req').insert({kind: 'rule', payload: {rules}, body: (v.get('body') || '').trim() || '대표님 직접', eff_date: eff, step: 'done', decision: 'ok', decided_at: new Date().toISOString(), by_name: H.S.name || null}).select('id').single()); id = r.id; }
    else await H.q(sb.from('eval_req').update({payload: {rules}, eff_date: eff, step: 'done', decision: 'ok', decided_at: new Date().toISOString(), boss_note: '고쳐서 승인'}).eq('id', id));
    await H.q(sb.from('promo_rules').insert({rules, eff_date: eff, req_id: id}));
    H.close(); H.toast(`승급 기준을 ${H.md(eff)}부터 적용해요`);
  } else { await H.q(sb.from('eval_req').insert({kind: 'rule', payload: {rules}, body: (v.get('body') || '').trim(), eff_date: eff, step: 'boss', by_name: H.S.name || null}));
    H.close(); H.toast('기준안을 대표님 결재함에 올렸어요'); }
  await reload(); };

/* ---- 실장 1차 (직원 앱에서 올라온 것) ---- */
H.ACT.evMgr = async el => { const note = prompt(el.dataset.ok === '1' ? '추천 의견 (안 써도 돼요)' : '보류 이유', ''); if (note === null) return;
  await H.q(sb.from('eval_req').update({mgr_ok: el.dataset.ok === '1', mgr_note: note.trim() || null, mgr_at: new Date().toISOString(), step: 'boss'}).eq('id', +el.dataset.id));
  H.toast('대표님께 올렸어요'); await reload(); };

/* ---- 대표 최종 결정 + 본인 안내 ---- */
async function dmTo(sid, text){ try { const dm = await H.q(sb.from('chat_rooms').select('id').eq('kind', 'dm').eq('staff_id', sid).maybeSingle());
  if (!dm) return false; await H.q(sb.rpc('chat_admin_send', {p_room: dm.id, p_body: text, p_photo: null})); return true; } catch(_) { return false; } }
H.ACT.evDec = async el => { if (!owner()) return; const r = E.reqs.find(x => x.id === +el.dataset.id); if (!r) return; const d = el.dataset.d;
  const s = r.staff_id ? H.P(r.staff_id) : null;
  if (d === 'ok' && r.kind === 'rule') return H.ACT.evRuleOk(r);
  const note = prompt(d === 'ok' ? '한마디 (안 써도 돼요 · 본인에게 같이 가요)' : d === 'no' ? '반려 이유 (본인에게 가요)' : '보류 이유 (실장님께 보여요)', ''); if (note === null) return;
  await H.q(sb.from('eval_req').update({decision: d, boss_note: note.trim() || null, decided_at: new Date().toISOString(), step: d === 'hold' ? 'boss' : 'done'}).eq('id', r.id));
  let sent = false;
  if (r.kind === 'promo' && s && s.id && d !== 'hold') {
    if (d === 'ok') {   // 등급 바꾸기 (인사카드 레벨 + 직급)
      const m = {...((H.S.settings || {}).staff_hr || {})}; m[s.id] = {...(m[s.id] || {}), level: r.to_lv, at: new Date().toISOString()};
      await H.q(sb.from('settings').upsert({key: 'staff_hr', value: m})); if (H.S.settings) H.S.settings.staff_hr = m;
      if (LV2ROLE[r.to_lv]) { await H.q(sb.from('staff').update({role: LV2ROLE[r.to_lv]}).eq('id', s.id)); s.role = LV2ROLE[r.to_lv]; }
      sent = await dmTo(s.id, `🎉 ${s.name}님, 승급 축하해요!\n${SHORT(r.from_lv)} → ${r.to_lv}\n${r.eff_date ? H.md(r.eff_date) + '부터 적용돼요.' : ''}${note.trim() ? `\n💬 "${note.trim()}"` : ''}\n— 대표`);
    } else { const ck = check(s, r.to_lv);
      sent = await dmTo(s.id, `📝 ${s.name}님, 이번 승급은 다음 기회에\n${note.trim() || ''}${ck && ck.miss.length ? `\n다시 되려면: ${ck.miss.join(' · ')}` : ''}\n— 대표`); }
  }
  H.toast(`${DEC[d]} 했어요${sent ? ' · 본인에게 안내 보냈어요' : ''}`); await reload(); };
H.ACT.evRuleOk = async r => { const note = prompt('한마디 (실장님께 보여요 · 안 써도 돼요)', ''); if (note === null) return;
  await H.q(sb.from('eval_req').update({decision: 'ok', boss_note: note.trim() || null, decided_at: new Date().toISOString(), step: 'done'}).eq('id', r.id));
  await H.q(sb.from('promo_rules').insert({rules: (r.payload || {}).rules || [], eff_date: r.eff_date || H.ymd(H.today()), req_id: r.id}));
  H.toast('승급 기준을 적용했어요'); await reload(); };


/* ---- 1205m 교육 동행 현장 → '교육 평가 남음' (레이블 한눈에) ---- */
const EDU = {list: [], t: 0};
H.evEduLoad = async () => { if (Date.now() - EDU.t < 30e3) return; EDU.t = Date.now();
  try { const me = (H.S.staff||[]).find(s => s.name === '김하진'); if (!me) { EDU.list = []; return; }
    const since = H.ymd(H.addDays(H.today(), -60)), t = H.ymd(H.today());
    const rows = await H.q(sb.from('assignments').select('job_id,jobs!inner(id,title,job_date,status,assignments(staff_id,status))').eq('staff_id', me.id).eq('role', 'edu').eq('status', 'approved').gte('jobs.job_date', since).lte('jobs.job_date', t));
    const jobs = (rows || []).map(r => r.jobs).filter(j => j && !['cancelled','quote'].includes(j.status));
    if (!jobs.length) { EDU.list = []; return; }
    const ns = await H.q(sb.from('eval_notes').select('job_id,staff_id').in('job_id', jobs.map(j => j.id)));
    const done = new Set((ns || []).map(n => n.job_id + ':' + n.staff_id));
    EDU.list = jobs.map(j => { const ppl = (j.assignments || []).filter(a => a.status === 'approved' && a.staff_id !== me.id).map(a => H.P(a.staff_id)).filter(p => p && p.id && !isMgrLv(p));
      const tr = ppl.filter(p => lvOf(p) === '교육생'), who = (tr.length ? tr : ppl).filter(p => !done.has(j.id + ':' + p.id));
      return {j, who}; }).filter(x => x.who.length).sort((a, b) => a.j.job_date.localeCompare(b.j.job_date));
  } catch(_) { EDU.list = []; } };
H.evEduBox = () => !EDU.list.length ? '' : `<section class="box evedu"><div class="bh"><h3>🎓 교육 평가 남음 <b class="stbd">${EDU.list.reduce((n, x) => n + x.who.length, 0)}</b></h3><span class="sub">교육 동행으로 간 현장 · 같이 간 교육생 평가를 남겨주세요</span></div>
  ${EDU.list.map(x => `<div class="evc"><div class="evn"><b>${H.md(x.j.job_date)}</b><span>${esc(x.j.title || '')}</span></div><div class="evb">${x.who.map(p => `<button class="btn sm" style="background:${ACC};border-color:${ACC}" data-a="evNote" data-s="${p.id}" data-j="${x.j.id}">✏️ ${esc(p.name)} 평가</button>`).join('')}</div></div>`).join('')}</section>`;
H.evEduN = () => EDU.list.reduce((n, x) => n + x.who.length, 0);


/* ---- 1205q 대표님 결재 현황 (레이블 한눈에 · 내 요청 아래) ---- */
const RQ = {rows: [], t: 0};
H.evReqLoad = async () => { if (Date.now() - RQ.t < 30e3) return; RQ.t = Date.now();
  try { RQ.rows = await H.q(sb.from('eval_req').select('id,kind,staff_id,from_lv,to_lv,step,decision,decided_at,created_at,boss_note,payload').order('created_at', {ascending:false}).limit(60)); } catch(_) { RQ.rows = []; } };
H.evReqBox = () => { const wk = Date.now() - 7 * 864e5, P0 = RQ.rows.filter(r => r.step !== 'done'), D = RQ.rows.filter(r => r.step === 'done' && new Date(r.decided_at || r.created_at) > wk);
  const nm = r => { const s = r.staff_id ? H.P(r.staff_id) : null; return r.kind === 'promo' && s ? `${esc(s.name)} · ${esc(SHORT(r.from_lv))} → ${esc(SHORT(r.to_lv))}` : r.kind === 'rule' ? '청소 승급 기준안' : s ? esc(s.name) + (s.team === 'PRT' ? '팀' : '') : ''; };
  const st = r => r.step !== 'done' ? `<span class="evs wait">⏳ ${r.step === 'mgr' ? '실장 검토' : '결재 기다림'} · ${dt(r.created_at)}</span>` : `<span class="evs ${r.decision}">${DEC[r.decision] || ''} ${dt(r.decided_at)}</span>`;
  return `<section class="box"><div class="bh"><h3>📨 대표님 결재 ${P0.length ? `<b class="stbd">${P0.length}</b>` : ''}</h3><span class="sub">기다림 위 · 끝난 건 7일까지</span></div>
    ${!P0.length && !D.length ? '<p class="note" style="margin:4px 0">지금 올린 결재가 없어요 · 평가 노트에서 승급·기준·계약 요청을 올리면 여기서 결과를 볼 수 있어요</p>' : ''}${P0.concat(D).map(r => `<a class="evrow" href="#lbeval" data-a="evGoBox"><span class="evkind ${(KIND[r.kind] || [])[1] || 'ask'}">${(KIND[r.kind] || ['요청'])[0]}</span><span class="evnm">${nm(r)}</span>${st(r)}</a>${r.boss_note && r.step === 'done' ? `<div class="evnote">💬 ${esc(r.boss_note)}</div>` : ''}`).join('')}</section>`; };
H.ACT.evGoBox = () => { E.tab = 'box'; };

H.view('lbeval', {label:'평가 노트', async load(){ await H.evLoad(); }, render(){ return evView(); }});
H.view('evalbox', {label:'평가', owner:true, async load(){ await H.evLoad(); }, render(){ return evView(); }});
H.view('evsign', {label:'결재', owner:true, async load(){ await H.evLoad(); E.tab = 'box'; }, render(){ return evView(); }});
H.evSignN = () => (E.reqs || []).filter(r => r.step === 'boss').length;
})(window.HQ);
