/* 1130 하진 레이블 (인샵 4호 · 첫 레이블) — 이번 주 · 임장 요청 · 영업 DB
   · 대표: 매장 탭 '하진 레이블' / 관리자(HQS): [리츠종합클린 | 하진 레이블] 두 탭
   · 고객·직원 데이터는 리츠 소속 그대로, 레이블 탭은 레이블 자기 일만 */
(function(H){
const {esc, sb} = H;
const LB = {k:'label', name:'하진 레이블', no:4, color:'#0F766E', fixed:'오피스 입점', person:'김하진', views:['label','imjang','salesdb','lbphoto','lbeval','lecture','hqsm','lbdone'], hide:['lbdone'],
  lab:{label:'한눈에', imjang:'🏠 임장·매물', salesdb:'📞 영업', lbphoto:'📷 홍보 사진', lbeval:'📝 평가 노트', lecture:'🎓 강의 준비', hqsm:'🧹 HQS 관리'}};
if (H.STORES && !H.STORES.find(s => s.k === 'label')) H.STORES.push(LB);
const pad = n => String(n).padStart(2, '0'), md = d => d ? `${+d.slice(5,7)}/${+d.slice(8,10)}` : '';
const monday = (d = H.today()) => { const x = new Date(d); const w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x; };
const wk = () => { const m = monday(), e = new Date(m); e.setDate(m.getDate() + 5); return [H.ymd(m), H.ymd(e)]; };
const L = H.S.lb = H.S.lb || {};
const needSql = e => /promo|folder/.test(String(e && (e.message || e))) ? '홍보 SQL(update_imjang_promo.sql)을 먼저 넣어주세요' : /label_week|imjang|sales_db/.test(String(e && (e.message || e))) ? '레이블 SQL(update_label.sql)을 먼저 넣어주세요' : '저장 실패 · ' + ((e && e.message) || e);

/* ---------- 데이터 ---------- */
// 1215: 영업 DB가 1000개를 넘으면 새로 올린 곳(다음 연락일 없음)이 잘려 안 보이던 문제 → 1000개씩 끝까지 받기
const sdAll = async () => { let all = [];
  for (let p = 0; p < 10; p++) { const r = await sb.from('sales_db').select('*').order('next_at', {nullsFirst:false}).order('id', {ascending:false}).range(p * 1000, p * 1000 + 999);
    if (r.error) return r; all = all.concat(r.data || []); if ((r.data || []).length < 1000) break; }
  return {data: all, error: null}; };
H.lbLoad = async () => {
  const [w0, w1] = wk();
  const [wr, im, sd] = await Promise.all([
    sb.from('label_week').select('*').eq('week', w0).maybeSingle(),
    sb.from('imjang').select('*').order('status').order('due', {nullsFirst:false}).limit(200),
    sdAll()]);
  L.err = wr.error || im.error || sd.error || null;
  L.week = wr.data || {week:w0, sales_goal:15}; L.im = im.data || []; L.sd = (sd.data || []).filter(r => !r.archived_at); H.S.lbSalesN = L.sd.length;
  // 1215: 이번 주 영업 수 = 이번 주에 연락했거나(last_at) 새로 등록한(created_at) 곳 — 서버에서 바로 셈 (1000개 넘어도 정확)
  { const nx = H.ymd(new Date(new Date(w1 + 'T00:00:00').getTime() + 864e5));
    const c = await sb.from('sales_db').select('id', {count: 'exact', head: true}).is('archived_at', null)
      .or(`and(last_at.gte.${w0},last_at.lte.${w1}),and(created_at.gte.${w0}T00:00:00+09:00,created_at.lt.${nx}T00:00:00+09:00)`);
    L.sN = c.error ? null : c.count;
    const t = await sb.from('sales_db').select('id', {count: 'exact', head: true}).is('archived_at', null); if (!t.error && t.count != null) H.S.lbSalesN = t.count; }
  // 현장: 이번 주 실장님 배정 현장 (이름으로 찾기)
  const me = (H.S.staff||[]).find(s => s.name === LB.person);
  L.jobs = [];
  if (me) { const {data} = await sb.from('jobs').select('id,job_date,status,title,assignments(staff_id,status)').gte('job_date', w0).lte('job_date', w1).neq('status', 'cancelled');
    L.jobs = (data||[]).filter(j => (j.assignments||[]).some(a => a.staff_id === me.id && a.status === 'approved')); }
  L.monN = me ? (await doneOf(H.ymd(H.today()).slice(0, 7), me)).length : 0;   // 1205m 이번 달 다녀온 현장 수
};
const weekBox = () => { const [w0, w1] = wk(), W = L.week, today = H.ymd(H.today());
  const jd = L.jobs.filter(j => j.status === 'done' || j.job_date < today).length, jn = L.jobs.length;
  const sN = L.sN != null ? L.sN : L.sd.filter(r => (r.last_at && r.last_at >= w0 && r.last_at <= w1) || (r.created_at && H.ymd(new Date(r.created_at)) >= w0 && H.ymd(new Date(r.created_at)) <= w1)).length, sg = +W.sales_goal || 15;
  const imW = L.im.filter(r => !r.due || (r.due >= w0 && r.due <= w1) || r.status === 'open'), iD = imW.filter(r => r.status !== 'open').length;
  const row = (e, t, sub, a, b, warn) => `<div class="lbi"><span class="e">${e}</span><div><b>${t}</b><small>${sub}</small>${b != null ? `<div class="bar"><i style="width:${b ? Math.min(100, Math.round(a / b * 100)) : 0}%"></i></div>` : ''}</div><em${warn ? ' class="w"' : ''}>${b != null ? `${a}/${b}` : a}</em></div>`;
  return `<section class="box lbw"><div class="bh"><h3>📅 이번 주 업무</h3><span class="note">${md(w0)} ~ ${md(w1)}${H.S.owner ? ` · <button class="btn sm ghost" data-a="lbWeekEdit">이번 주 정하기</button>` : ''}</span></div>
    ${row('🧹', '현장 청소 · 교육', `배정 현장 ${jn}곳 · 일정표에서 자동`, jd, jn)}
    ${row('🏢', '정기 건물관리 영업', `목표 ${sg}곳 · 영업 DB에 남기면 올라가요`, sN, sg)}
    ${row('🏠', '부동산 임장', `요청 ${imW.length}건 · 사진 올리면 완료`, iD, imW.length)}
    ${row('✅', '주간 확인', '마지막 근무일 · 일정표 · 매물노트 · 영업 DB', '토', null, true)}
    ${W.priority ? `<div class="lbp"><b>📌 대표님이 정한 우선순위</b><div>${esc(W.priority).replace(/\n/g, '<br>')}</div></div>` : ''}
    ${W.memo ? `<div class="lbm"><b>📝 이번 주 메모</b> ${esc(W.memo)}</div>` : ''}</section>`; };
H.ACT.lbWeekEdit = () => { const W = L.week;
  H.open(`<h3>📅 이번 주 정하기</h3><form id="lbwf" class="grid" onsubmit="return false">
    <div class="field full"><label>영업 목표 (곳)</label><input class="in" name="goal" type="number" value="${+W.sales_goal || 15}"></div>
    <div class="field full"><label>우선순위 (한 줄에 하나)</label><textarea class="in" name="pri" rows="3" placeholder="1. 해운대 임장 2건 (목까지)\n2. 수영구 상가 영업 10곳">${esc(W.priority || '')}</textarea></div>
    <div class="field full"><label>이번 주 메모</label><input class="in" name="memo" value="${esc(W.memo || '')}" placeholder="예: 교육 없음 · 영업은 문자+정기 안내자료로 시작"></div></form>
    <div class="sacts"><button class="btn ghost" data-a="close">닫기</button><button class="btn" data-a="lbWeekSave">저장</button></div>`); };
H.ACT.lbWeekSave = async () => { const f = document.getElementById('lbwf'); const v = {week: L.week.week, sales_goal: +f.goal.value || 15, priority: f.pri.value.trim() || null, memo: f.memo.value.trim() || null, updated_at: new Date().toISOString()};
  const {error} = await sb.from('label_week').upsert(v); if (error) return H.toast(needSql(error)); L.week = v; H.close(); H.toast('이번 주 업무를 정했어요'); H.render(); };

/* ---------- 임장 ---------- */
const imUrg = r => /^\[급함\]/.test(r.memo || '');   // 1205m 급함 = 메모 앞 [급함]
const imCard = r => { const urg = imUrg(r), late = r.status === 'open' && r.due && r.due < H.ymd(H.today()), today = r.due === H.ymd(H.today());
  const due = r.status === 'done' ? `<span class="due ok">✓ 완료 ${r.done_at ? md(H.ymd(new Date(r.done_at))) : ''}</span>` : r.status === 'fail' ? `<span class="due no">못 들어감</span>`
    : r.due ? `${urg ? '<span class="due red">🔴 급함</span> ' : ''}<span class="due ${urg && (late || today) ? 'red' : ''}">${today ? '오늘까지' : late ? (urg ? '기한 지남' : '편할 때') : md(r.due) + '까지'}</span>` : '';
  return `<div class="imq ${r.status !== 'open' ? 'done' : ''}"><div class="t"><b>${esc(r.addr)}${r.unit ? ' · ' + esc(r.unit) : ''}</b>${due}</div>
    <div class="iw">${H.S.owner ? `요청: ${esc(r.requested_by || '-')}` : '리츠부동산 요청'}${r.source === 'auto' ? ' · 🔄 매물노트 자동' : r.source === 'button' ? ' · 📍 직접 요청' : ''}${r.purpose ? ' · ' + esc(r.purpose) : ''}${r.photos ? ` · 사진 ${r.photos}장` : ''}${r.reason ? ` · 사유: ${esc(r.reason)}` : ''}</div>
    ${r.needs ? `<div class="need">${r.needs.split(/[,，]/).map(x => x.trim()).filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
    ${r.memo && r.memo.replace(/^\[급함\]\s*/, '') ? `<div class="iw">💬 ${esc(r.memo.replace(/^\[급함\]\s*/, ''))}</div>` : ''}
    ${r.status === 'open' ? `<div class="acts"><a class="btn sm ghost" target="_blank" rel="noopener" href="https://map.naver.com/p/search/${encodeURIComponent(r.addr)}">🗺 길찾기</a><button class="btn sm ghost" data-a="imFail" data-id="${r.id}">못 들어감 · 사유</button><label class="btn sm" style="cursor:pointer">📷 사진 올리기<input type="file" accept="image/*" multiple hidden data-imup="${r.id}"></label><button class="btn sm imok" data-a="imDone" data-id="${r.id}">✓ 사진 올렸어요 · 완료</button></div>`
      : `<div class="acts">${r.link ? `<a class="btn sm ghost" href="${esc(r.link)}" target="_blank" rel="noopener">매물노트 열기</a>` : ''}${r.folder ? `<a class="btn sm ghost" target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/${esc(r.folder)}">📁 사진 폴더</a>` : ''}${r.mm_id ? `<span class="note">사진은 매물노트에 붙었어요</span>` : `<button class="btn sm ghost" data-a="imPhotos" data-id="${r.id}">사진 보기</button>`}${H.S.owner ? `<button class="btn sm ghost" data-a="imReopen" data-id="${r.id}">다시 열기</button>` : ''}</div>`}</div>`; };
const imBox = (lim) => { const open = L.im.filter(r => r.status === 'open').sort((a, b) => (imUrg(b) - imUrg(a)) || String(a.due || '9').localeCompare(String(b.due || '9'))), done = L.im.filter(r => r.status !== 'open').slice(0, lim ? 3 : 30);
  return `<section class="box"><div class="bh"><h3>🏠 임장 요청 <small class="note">요청받은 매물만 보여요</small></h3><button class="btn sm" data-a="imAdd">＋ 임장 요청</button></div>
    ${open.map(imCard).join('') || '<p class="note">지금 요청된 임장이 없어요</p>'}${done.length ? `<div class="ptitle">끝난 것</div>${done.map(imCard).join('')}` : ''}
    <p class="note" style="margin-top:8px">📷 사진은 이 요청에 모이고, 부동산팀이 매물노트로 옮겨요</p></section>`; };
const imWeekDue = () => { const d = new Date(H.today()), w = d.getDay(); d.setDate(d.getDate() + (w >= 4 ? 13 - w : 6 - w)); return H.ymd(d); };   // 1205m 이번 주 토요일 (목·금·토면 다음 주)
H.imWeekDue = imWeekDue; H.imDue3 = () => { const d = new Date(H.today()); d.setDate(d.getDate() + 3); return H.ymd(d); };
H.ACT.imAdd = () => H.open(`<h3>🏠 임장 요청</h3><form id="imf" class="grid" onsubmit="return false">
  <div class="field full"><label>주소</label><input class="in" name="addr" placeholder="예: 해운대구 재송동 1039-5"></div>
  <div class="field"><label>호실</label><input class="in" name="unit" placeholder="204호"></div><div class="field"><label>방문 기한 <small style="font-weight:500">(기본 이번 주 안)</small></label><input class="in" name="due" type="date" value="${imWeekDue()}"></div><div class="field"><label style="display:flex;gap:8px;align-items:center;color:#B91C1C"><input type="checkbox" name="urg" onchange="this.form.due.value=this.checked?HQ.imDue3():HQ.imWeekDue()"> 🔴 급해요 (3일 안)</label></div>
  <div class="field"><label>요청한 사람 <small style="font-weight:500">(실장님 화면엔 안 보여요)</small></label><input class="in" name="by" value="${H.S.owner ? '대표님' : esc(H.S.name || '')}"></div><div class="field"><label>무슨 매물</label><input class="in" name="purpose" placeholder="원룸 매물 확인"></div>
  <div class="field full"><label>필요한 사진 · 확인 항목 (쉼표로)</label><input class="in" name="needs" placeholder="거실·주방·욕실 사진, 창 방향, 출입 메모"></div>
  <div class="field full"><label>매물노트 링크 (있으면)</label><input class="in" name="link" placeholder="https://..."></div></form>
  <div class="sacts"><button class="btn ghost" data-a="close">닫기</button><button class="btn" data-a="imSave">요청 넣기</button></div>`);
H.ACT.imSave = async () => { const f = document.getElementById('imf'); if (!f.addr.value.trim()) return H.toast('주소를 적어주세요');
  const v = {addr:f.addr.value.trim(), unit:f.unit.value.trim() || null, due:f.due.value || null, requested_by:f.by.value.trim() || null, purpose:f.purpose.value.trim() || null, needs:f.needs.value.trim() || null, link:f.link.value.trim() || null, memo: f.urg.checked ? '[급함]' : null};
  const {error} = await sb.from('imjang').insert(v); if (error) return H.toast(needSql(error)); H.close(); H.toast('임장 요청을 넣었어요'); await H.lbLoad(); H.render(); };
H.ACT.imFail = async el => { const why = prompt('못 들어간 사유를 적어주세요 (예: 출입 비번 모름)'); if (!why) return;
  const {error} = await sb.from('imjang').update({status:'fail', reason:why, done_at:new Date().toISOString()}).eq('id', +el.dataset.id); if (error) return H.toast(needSql(error)); await H.lbLoad(); H.render(); };
H.ACT.imDone = async el => { if (!confirm('매물노트에 사진 올리셨죠?\n완료로 바꾸면 목록에서 빠지고 대표님께 알림이 가요')) return;   // 1223
  const {error} = await sb.from('imjang').update({status:'done', done_at:new Date().toISOString()}).eq('id', +el.dataset.id); if (error) return H.toast(needSql(error)); H.toast('✓ 임장 완료 · 목록에서 뺐어요'); await H.lbLoad(); H.render(); };
H.ACT.imReopen = async el => { await sb.from('imjang').update({status:'open', reason:null}).eq('id', +el.dataset.id); await H.lbLoad(); H.render(); };
H.ACT.imPhotos = async el => { const {data} = await sb.storage.from('live').list('imjang/' + el.dataset.id, {limit:100});
  H.open(`<h3>📷 임장 사진</h3><div class="imgs">${(data||[]).filter(o => !o.name.endsWith('.t.jpg')).map(o => `<a href="${esc(H.photoUrl('imjang/' + el.dataset.id + '/' + o.name))}" target="_blank" rel="noopener"><img loading="lazy" src="${esc(H.photoUrl('imjang/' + el.dataset.id + '/' + o.name))}" alt=""></a>`).join('') || '<p class="note">사진이 없어요</p>'}</div><div class="sacts"><button class="btn" data-a="close">닫기</button></div>`); };
/* 1130 매물노트 요청 → 사진은 수파베이스 말고 그 매물의 구글 드라이브 폴더로 바로 (매물노트에 자동으로 붙음) */
const MF = ['agent','id','regDate','status','type','deal','gu','dong','loc','floor','area','sale','deposit','rent','fee','moveIn','feature','photo','checked','memo','owner','phone','addr','access','commission','privMemo','rooms','baths','totalFloor','elevator','parking','direction','subType','roomShape','duplex','dirBase','parkCount','feeType','feeTier','feeBasis','feeItems','loan','buildUse','supplyArea','approvalDate','title'];
const MAPI = 'https://script.google.com/macros/s/AKfycbxZFsXwTIiiq7xd2iFbbAb5vgtS4lRbNuBp0XCrleCQZYAzr_1ja6VnZKhnvh6fkp-h/exec';
const mcall = async (k, fn, ...args) => { const r = await fetch(MAPI, {method:'POST', body: JSON.stringify({fn, k, args})}); const j = await r.json(); if (!j.ok) throw new Error(j.error || '매물노트 오류'); return j.data; };
const toData = f => new Promise(async (res) => { try { const bmp = await createImageBitmap(f, {imageOrientation:'from-image'}); const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width*s); c.height = Math.round(bmp.height*s); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.85)); }
  catch(_) { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(f); } });
async function toMaemul(rq, fs) {
  const st = (H.S.staffAll || []).find(x => String(x.id) === String(rq.req_staff)); const k = (st && st.maemul_code) || H.S.mcode;
  if (!k) throw new Error('요청한 분의 매물노트 연결이 없어요');
  const find = d => (d.mine || []).map(a => Object.fromEntries(MF.map((f, i) => [f, a[i] ?? '']))).find(x => String(x.id) === String(rq.mm_id));
  let rec = find(await mcall(k, 'getBootstrap')); if (!rec) throw new Error('매물을 찾지 못했어요');
  const t = String(rec.photo || ''), h = t.indexOf('#ids='), m = t.match(/folders\/([^\/?#]+)/);
  let folder = m ? m[1] : '', ids = h >= 0 ? t.slice(h + 5).split(',').filter(Boolean) : [], ok = 0;
  for (const f of fs.slice(0, Math.max(0, 20 - ids.length))) { H.toast(`매물노트에 올리는 중… ${ok + 1}/${fs.length}`);
    try { const r = await mcall(k, 'uploadPhoto', {folder, data: await toData(f), label: rec.loc || rec.dong || ''}); folder = r.folder; ids.push(r.id); ok++; } catch(_) {} }
  if (!ok) throw new Error('사진을 못 올렸어요');
  rec = find(await mcall(k, 'getBootstrap')) || rec;   // 그사이 바뀐 내용 덮어쓰지 않게 최신으로 다시
  rec.photo = 'https://drive.google.com/drive/folders/' + folder + '#ids=' + ids.join(',');
  rq._folder = folder;
  await mcall(k, 'saveListing', rec); return ok; }
document.addEventListener('change', async e => { const i = e.target.closest && e.target.closest('[data-imup]'); if (!i) return; const id = i.dataset.imup, fs = [...(i.files || [])]; if (!fs.length) return;
  H.toast(`사진 ${fs.length}장 올리는 중…`); let ok = 0;
  const rq = L.im.find(x => String(x.id) === id);
  if (rq && rq.mm_id) { try { ok = await toMaemul(rq, fs); } catch(err) { i.value = ''; return H.toast('매물노트에 못 붙였어요 · ' + (err.message || err)); } }
  else if (H.S.mcode) { let folder = rq && rq.folder || '';   // 1223 매물노트 없는 요청도 드라이브 '임장 주소' 폴더로
    for (const f of fs) { H.toast(`드라이브에 올리는 중… ${ok + 1}/${fs.length}`); try { const x = await mcall(H.S.mcode, 'uploadPhoto', {folder, data: await toData(f), label: '임장 ' + (rq ? rq.addr + (rq.unit ? ' ' + rq.unit : '') : '')}); folder = x.folder; ok++; } catch(_) {} }
    if (rq) rq._folder = folder; if (!ok) { i.value = ''; return H.toast('드라이브에 못 올렸어요 · 다시 해주세요'); } }
  else for (const f of fs) { const ext = (f.name.split('.').pop() || 'jpg').toLowerCase(); const p = `imjang/${id}/${Date.now()}-${ok}.${ext}`; const {error} = await sb.storage.from('live').upload(p, f, {contentType: f.type || 'image/jpeg'}); if (!error) { ok++; if (window.epThumbUp) await epThumbUp(sb, 'live', p, f); } }
  const r = rq; const {error} = await sb.from('imjang').update(Object.assign({status:'done', photos:(r && r.photos || 0) + ok, done_at:new Date().toISOString()}, r && r._folder ? {folder: r._folder} : {})).eq('id', +id);
  if (error) return H.toast(needSql(error)); H.toast(`사진 ${ok}장 올렸어요 · 임장 완료`); await H.lbLoad(); H.render(); });

/* 1227 💼 하진 실장이 받아온 일 (하진 계정으로 올렸거나, 대표님이 '하진이 받아온 일' 체크한 현장) */
const BY = {m: null, rows: [], all: null, t: 0, key: '', err: null};
const byMonth = () => BY.m || H.ymd(H.today()).slice(0, 7);
H.lbByLoad = async () => { const m = byMonth(); if (BY.key === m && Date.now() - BY.t < 30e3) return;
  const [y, mo] = m.split('-').map(Number), m1 = H.ymd(new Date(y, mo, 0));
  const r = await sb.from('jobs').select('*').eq('created_by', LB.person).neq('status', 'cancelled').gte('job_date', m + '-01').lte('job_date', m1).order('job_date');
  if (r.error) { BY.rows = []; BY.err = r.error.message; return; } BY.err = null; BY.rows = r.data || [];
  const c = await sb.from('jobs').select('id', {count: 'exact', head: true}).eq('created_by', LB.person).neq('status', 'cancelled'); BY.all = c.error ? null : c.count;
  BY.key = m; BY.t = Date.now(); };
const byAmt = rows => rows.reduce((n, j) => n + (H.jobRevenue ? H.jobRevenue(j) : (+j.total_amount || 0)), 0);
const man = n => n >= 10000 ? (Math.round(n / 1000) / 10).toLocaleString() + '만' : H.won(n);
const byBox = () => { if (BY.err) return ''; const m = byMonth(), rows = BY.rows;
  const st = j => j.status === 'done' || j.work_done_at ? '<span class="byst done">끝남</span>' : j.owner_ok_at ? '<span class="byst ok">✓ 대표님 확인</span>' : '<span class="byst wait">🟡 확인 전</span>';
  return `<section class="box bybox" id="bybox"><div class="bh"><h3>💼 하진 실장이 받아온 일</h3><span class="bynav"><button class="btn sm ghost" data-a="byM" data-d="-1">‹</button><b>${+m.slice(5)}월</b><button class="btn sm ghost" data-a="byM" data-d="1">›</button></span></div>
  <div class="bysum"><div><b>${rows.length}건</b><small>${+m.slice(5)}월</small></div><div><b>${man(byAmt(rows))}원</b><small>현장 금액 합계</small></div>${BY.all != null ? `<div><b>${BY.all}건</b><small>누적</small></div>` : ''}</div>
  ${rows.map(j => `<a class="byr" role="button" style="cursor:pointer" data-a="schedGo" data-d="${j.job_date}" data-j="${j.id}"><span class="d">${md(j.job_date)}</span><span class="tt">${esc(j.title)}${j.headcount ? ' · ' + j.headcount + '명' : ''}</span><span class="rt">${H.jobRevenue && H.jobRevenue(j) ? `<b>${man(H.jobRevenue(j))}</b>` : ''}${st(j)}</span></a>`).join('') || '<p class="empty">이 달에 받아온 일이 아직 없어요</p>'}</section>`; };
H.ACT.byGo = (el, e) => { if (e && e.preventDefault) e.preventDefault(); const b = document.getElementById('bybox'); if (b) b.scrollIntoView({behavior:'smooth', block:'start'}); };
H.ACT.byM = async el => { const [y, mo] = byMonth().split('-').map(Number), d = new Date(y, mo - 1 + +el.dataset.d, 1); BY.m = H.ymd(d).slice(0, 7); await H.lbByLoad(); H.render(); };

/* 1223 📷 사진 들어온 매물 → 홍보 채널 현황 (대표님 본사 홈 · 원경 HQS) */
const PCH = [['dabang','다방'], ['blog','블로그'], ['insta','인스타'], ['daangn','당근'], ['home','홈페이지']], PST = {'':'❌', draft:'🟡', done:'✅'};
H.phBox = () => { const T = Date.now() - 30 * 864e5;
  const rows = (L.im || []).filter(r => r.status === 'done' && new Date(r.done_at || 0) > T && (r.photos > 0 || r.mm_id || r.folder) && !PCH.every(([k]) => (r.promo || {})[k] === 'done'));
  if (!rows.length) return '';
  return `<section class="box phbox"><div class="bh"><h3>📷 사진 들어온 매물 <small class="note">채널을 누르면 ❌ → 🟡 준비 → ✅ 올림</small></h3></div>
  ${rows.map(r => { const pr = r.promo || {};
    return `<div class="phr"><div class="t"><b>${esc(r.addr)}${r.unit ? ' · ' + esc(r.unit) : ''}</b><span class="note">${r.photos ? r.photos + '장 · ' : ''}${md(H.ymd(new Date(r.done_at)))}${r.mm_id ? ' · 매물 ' + esc(r.mm_id) : ''}</span></div>
    <div class="phch">${PCH.map(([k, n]) => `<button class="pc ${pr[k] || 'no'}" data-a="phCh" data-id="${r.id}" data-k="${k}">${n} ${PST[pr[k] || '']}</button>`).join('')}</div>
    <div class="acts">${r.folder ? `<a class="btn sm ghost" target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/${esc(r.folder)}">📁 폴더 열기</a>` : r.mm_id ? '<span class="note">📁 사진은 매물노트 그 매물에</span>' : `<button class="btn sm ghost" data-a="imPhotos" data-id="${r.id}">사진 보기</button>`}
      <button class="btn sm phgo" data-a="phGo" data-id="${r.id}">${r.promo_at ? '🚀 홍보 진행 중' : '🚀 홍보 시작'}</button></div></div>`; }).join('')}</section>`; };
H.ACT.phCh = async el => { const r = L.im.find(x => x.id === +el.dataset.id); if (!r) return; const k = el.dataset.k, cur = (r.promo || {})[k] || '';
  const promo = Object.assign({}, r.promo || {}, {[k]: cur === '' ? 'draft' : cur === 'draft' ? 'done' : ''});
  const {error} = await sb.from('imjang').update({promo}).eq('id', r.id); if (error) return H.toast(needSql(error)); r.promo = promo; H.render(); };
H.ACT.phGo = async el => { const r = L.im.find(x => x.id === +el.dataset.id); if (!r) return;
  if (!r.promo_at) { const {error} = await sb.from('imjang').update({promo_at: new Date().toISOString()}).eq('id', r.id); if (error) return H.toast(needSql(error)); r.promo_at = new Date().toISOString(); }
  if (H.S.owner) { const cmd = r.mm_id ? `매물2차 ${r.mm_id}` : `홍보 시작 · ${r.addr}${r.unit ? ' ' + r.unit : ''}${r.folder ? ' · https://drive.google.com/drive/folders/' + r.folder : ''}`;
    try { await navigator.clipboard.writeText(cmd); H.toast(`📋 "${cmd.slice(0, 40)}" 복사했어요 · 붙여넣으면 바로 시작해요`); } catch(_) { prompt('이 글을 복사해 주세요', cmd); } }
  else H.toast('🚀 홍보 시작으로 표시했어요 · 대표님 화면에도 보여요');
  H.render(); };

/* ---------- 영업 DB ---------- */
/* 1205z 정기관리 / 일반 청소 분리: kind 'reg' | 'gen' (비어 있으면 업종 보고 자동) */
const REGW = /관리단|관리소|병원|의원|치과|한의원|학원|교습|사무실|오피스|빌딩|상가|센터|은행|어린이집|유치원|교회|헬스|요양/, GENW = /인테리어|디자인|건축|건설|리모델링|타일|도배|목공|시공|집테리어/;
const sdK = r => r.kind || (GENW.test([r.name, r.contact, r.note].join(' ')) ? 'gen' : REGW.test([r.name, r.contact, r.note].join(' ')) ? 'reg' : 'gen');
const sdT = () => L.sk || 'reg', sdF = () => L.f || 'today';
const dAdd = (n, b) => { const d = new Date(b || H.today()); d.setDate(d.getDate() + n); return H.ymd(d); };
const sdRows = () => { const t = H.ymd(H.today()), f = sdF(), k = sdT(), A = L.sd.filter(r => sdK(r) === k);
  if (f === 'today') return A.filter(r => r.next_at && r.next_at <= t);
  if (f === 'exp') return A.filter(r => r.expire_at && r.expire_at <= dAdd(60)).sort((a, b) => a.expire_at.localeCompare(b.expire_at));
  if (f === 'qt') return A.filter(r => /견적/.test(r.result || ''));
  if (f === 'due') return A.filter(r => r.due_at && r.due_at <= dAdd(14)).sort((a, b) => a.due_at.localeCompare(b.due_at));
  if (f === 'mine') return A.filter(r => r.added_by === myTag());
  return A; };
// 1212 올린 사람 (대표 / 실장 이름 뒤 두 글자)
const myTag = () => H.S.owner ? '대표' : String(H.S.name || '실장').slice(-2);
const whoTag = r => r.added_by ? `<span class="sdwho ${r.added_by === '대표' ? 'ld' : 'hj'}">${esc(r.added_by)}</span>` : '';
const sdIns = async rows => { let {error} = await sb.from('sales_db').insert(rows.map(r => Object.assign({added_by: myTag()}, r)));
  if (error && /added_by/.test(error.message || '')) ({error} = await sb.from('sales_db').insert(rows)); return {error}; };
const dday = d => { const n = Math.round((new Date(d) - new Date(H.ymd(H.today()))) / 864e5); return n === 0 ? 'D-day' : n > 0 ? 'D-' + n : 'D+' + (-n); };
const sdBox = (lim) => { const t = H.ymd(H.today()), k = sdT(), rows = sdRows(), A = L.sd.filter(r => sdK(r) === k), nReg = L.sd.filter(r => sdK(r) === 'reg').length, nGen = L.sd.length - nReg;
  const n = f => { const o = L.f; L.f = f; const c = sdRows().length; L.f = o; return c; };
  const pill = r => r.next_at ? `<span class="pill ${r.next_at <= t ? 'p-warn' : 'p-mute'}">${r.next_at <= t ? (r.next_at === t ? '오늘' : '지남 ' + md(r.next_at)) : md(r.next_at)}</span>` : (r.regular ? '<span class="pill p-ok">📬 정기 안내</span>' : '');
  const sub = r => { const a = [r.addr, r.contact].filter(Boolean).map(esc);
    if (k === 'reg') { if (r.visits || r.price) a.push(esc([r.visits, r.price ? '월 ' + r.price + '만' : ''].filter(Boolean).join(' · ')));
      a.push(r.expire_at ? `<b class="sdx ${r.expire_at <= dAdd(60) ? 'r' : ''}">계약 만료 ${md(r.expire_at)} (${dday(r.expire_at)})</b>` : '<b class="sdx o">만료일 물어보기</b>'); }
    else if (r.due_at) a.push(`<b class="sdx g">공사 끝 ${md(r.due_at)} (${dday(r.due_at)})</b>`);
    return a.join(' · '); };
  const chips = k === 'reg' ? [['today', '오늘 연락'], ['exp', '계약 만료 임박'], ['qt', '견적 보냄'], ['mine', '내가 올린 곳'], ['all', '전체']] : [['today', '오늘 연락'], ['due', '공사 끝나는 곳'], ['mine', '내가 올린 곳'], ['all', '전체']];
  return `<section class="box"><div class="bh"><h3>🏢 영업 DB <small class="note">업종 보고 자동 분류 · ${L.sd.length}곳</small></h3><span style="display:flex;gap:6px"><button class="btn sm ghost" data-a="sdPaste">엑셀 붙여넣기</button><button class="btn sm" data-a="sdAdd">＋ 영업처 등록</button></span></div>
    <div class="sdseg"><button class="${k==='reg'?'on r':''}" data-a="sdK" data-k="reg">🔁 정기관리 영업 <em>${nReg}곳</em></button><button class="${k==='gen'?'on g':''}" data-a="sdK" data-k="gen">🧹 일반 청소 영업 <em>${nGen}곳</em></button></div>
    <div class="lbcs">${chips.map(([f, l]) => `<button class="lbc ${sdF()===f?'on':''}" data-a="sdF" data-f="${f}">${l} ${f === 'all' ? '' : n(f)}</button>`).join('')}</div>
    <div class="sdl">${rows.slice(0, lim || 500).map(r => `<div class="sdr" data-a="sdEdit" data-id="${r.id}" role="button"><div><b>${esc(r.name)}${whoTag(r)}</b><small>${sub(r)}</small></div><div class="rs">${r.last_at ? md(r.last_at) + ' ' : ''}${esc(r.result || '')}</div>${pill(r)}<span class="sdq">${r.phone ? `<a class="b" href="tel:${esc(r.phone)}">📞</a>` : ''}${SDR.map(([q,c]) => `<button class="b ${c}${q==='견적 요청'&&k==='reg'?' rq':''}" data-a="sdRes" data-id="${r.id}" data-r="${q}">${q==='견적 요청'&&k==='reg'?'정기 견적':q}</button>`).join('')}</span></div>`).join('') || `<p class="note">${sdF()==='today'?'오늘 연락할 곳이 없어요':'해당하는 곳이 없어요'}</p>`}</div>
    ${lim && rows.length > lim ? `<a class="note" href="#salesdb">전체 보기 ›</a>` : ''}
    <p class="note" style="margin-top:8px">${k==='reg'?'🔁 정기관리는 <b>계약 만료일</b>이 핵심이에요 · 만료 60일 전에 자동으로 \'오늘 연락\'에 올라와요':'🧹 일반 청소는 <b>공사 끝나는 날</b>이 핵심이에요 · 준공 예정일 3일 전에 다시 올라와요'}</p></section>`; };
H.ACT.sdK = el => { L.sk = el.dataset.k; L.f = 'today'; H.render(); };
H.ACT.sdF = el => { L.f = el.dataset.f; H.render(); };
const sdForm = (r = {kind: sdT()}) => `<form id="sdf" class="grid" onsubmit="return false">
  <div class="field"><label>건물명</label><input class="in" name="name" value="${esc(r.name || '')}"></div><div class="field"><label>주소</label><input class="in" name="addr" value="${esc(r.addr || '')}"></div>
  <div class="field"><label>담당자</label><input class="in" name="contact" value="${esc(r.contact || '')}" placeholder="관리소장 · 건물주"></div><div class="field"><label>연락처</label><input class="in" name="phone" value="${esc(r.phone || '')}"></div>
  <div class="field"><label>연락일</label><input class="in" type="date" name="last_at" value="${r.last_at || H.ymd(H.today())}"></div><div class="field"><label>다음 연락일</label><input class="in" type="date" name="next_at" value="${r.next_at || ''}"></div>
  <div class="field full"><label>결과</label><input class="in" name="result" value="${esc(r.result || '')}" placeholder="예: 문자 → 자료 요청"></div>
  <div class="field"><label>구분</label><select class="in" name="kind"><option value="reg" ${sdK(r)==='reg'?'selected':''}>🔁 정기관리</option><option value="gen" ${sdK(r)==='gen'?'selected':''}>🧹 일반 청소</option></select></div>
  <div class="field"><label>계약 만료일 <small>(정기)</small></label><input class="in" type="date" name="expire_at" value="${r.expire_at || ''}"></div>
  <div class="field"><label>주 몇 회 <small>(정기)</small></label><input class="in" name="visits" value="${esc(r.visits || '')}" placeholder="예: 주 3회"></div><div class="field"><label>월 단가 만원 <small>(정기)</small></label><input class="in" type="number" name="price" value="${r.price || ''}"></div>
  <div class="field"><label>공사 끝나는 날 <small>(일반)</small></label><input class="in" type="date" name="due_at" value="${r.due_at || ''}"></div>
  <div class="field full"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="regular" ${r.regular ? 'checked' : ''}> 📬 정기 안내 받기로 함</label></div></form>`;
H.ACT.sdAdd = () => H.open(`<h3>＋ 영업처 등록</h3>${sdForm()}<div class="sacts"><button class="btn ghost" data-a="close">닫기</button><button class="btn" data-a="sdSave">저장</button></div>`);
H.ACT.sdEdit = el => { const r = L.sd.find(x => String(x.id) === el.dataset.id); if (!r) return;
  H.open(`<h3>🏢 ${esc(r.name)}</h3>${r.phone ? `<p><a class="btn sm ghost" href="tel:${esc(r.phone)}">📞 ${esc(r.phone)}</a></p>` : ''}${sdForm(r)}${sdK(r) === 'reg' && H.ACT.bmFromSales ? `<p><button class="btn sm" data-a="bmFromSales" data-id="${r.id}">🏢 계약됐어요 → 건물관리로 등록</button></p>` : ''}<div class="sacts"><button class="btn ghost" data-a="sdDel" data-id="${r.id}" style="color:#B91C1C;border-color:#FECACA;margin-right:auto">🗑 삭제</button><button class="btn ghost" data-a="close">닫기</button><button class="btn" data-a="sdSave" data-id="${r.id}">저장</button></div>`); };
H.ACT.sdDel = async el => { const r = L.sd.find(x => String(x.id) === el.dataset.id); if (!r || !confirm(`'${r.name}'을(를) 지울까요?\n연락 기록도 같이 지워져요.`)) return;
  const {error} = await sb.from('sales_db').delete().eq('id', r.id); if (error) return H.toast(needSql(error));
  L.sd = L.sd.filter(x => x.id !== r.id); H.S.lbSalesN = L.sd.length; H.close(); H.toast('지웠어요'); H.render(); };
H.ACT.sdSave = async el => { const f = document.getElementById('sdf'); if (!f.name.value.trim()) return H.toast('건물명을 적어주세요');
  const v = {name:f.name.value.trim(), addr:f.addr.value.trim() || null, contact:f.contact.value.trim() || null, phone:f.phone.value.trim() || null, last_at:f.last_at.value || null, next_at:f.next_at.value || null, result:f.result.value.trim() || null, regular:f.regular.checked, updated_at:new Date().toISOString(),
    kind:f.kind.value, expire_at:f.expire_at.value || null, due_at:f.due_at.value || null, visits:f.visits.value.trim() || null, price:+f.price.value || null};
  // 만료 60일 전 · 공사 끝 3일 전으로 다음 연락일 당기기
  const pull = v.kind === 'reg' && v.expire_at ? dAdd(-60, v.expire_at) : v.kind === 'gen' && v.due_at ? dAdd(-3, v.due_at) : null;
  if (pull && (!v.next_at || pull < v.next_at)) v.next_at = pull < H.ymd(H.today()) ? H.ymd(H.today()) : pull;
  const {error} = el.dataset.id ? await sb.from('sales_db').update(v).eq('id', +el.dataset.id) : await sdIns([v]); if (error) return H.toast(needSql(error)); H.close(); H.toast('저장했어요'); await H.lbLoad(); H.render(); };
/* 1205m 새로 들어온 곳 다음 연락일: 오늘부터 하루 SD_DAY곳씩 (이미 잡힌 날은 남은 자리만, 일요일 빼고) */
const SD_DAY = 10;
H.sdSpread = n => { const cnt = {}; (L.sd || []).forEach(r => { if (r.next_at) cnt[r.next_at] = (cnt[r.next_at] || 0) + 1; });
  const out = [], d = new Date(H.today()); let guard = 0;
  while (out.length < n && guard++ < 400) { const k = H.ymd(d); if (d.getDay() !== 0) { while ((cnt[k] || 0) < SD_DAY && out.length < n) { cnt[k] = (cnt[k] || 0) + 1; out.push(k); } } d.setDate(d.getDate() + 1); }
  return out; };
H.ACT.sdPaste = () => H.open(`<h3>엑셀 붙여넣기</h3><p class="note">지금 보고 있는 <b>${sdT()==='reg'?'정기관리':'일반 청소'}</b> 쪽으로 들어가요. 엑셀에서 <b>건물명 · 주소 · 담당자 · 연락처</b> 순서로 4칸을 복사해서 붙여넣으세요 (첫 줄 제목은 빼도 돼요)</p>
  <textarea class="in" id="sdp" rows="8" style="width:100%" placeholder="수영빌딩\t수영로 123\t관리소장\t010-0000-0000"></textarea><div class="sacts"><button class="btn ghost" data-a="close">닫기</button><button class="btn" data-a="sdPasteSave">올리기</button></div>`);
H.ACT.sdPasteSave = async () => { const rows = document.getElementById('sdp').value.split(/\n/).map(l => l.split('\t')).filter(c => c[0] && c[0].trim() && !/건물/.test(c[0]));
  if (!rows.length) return H.toast('붙여넣은 줄이 없어요');
  const days = H.sdSpread(rows.length);   // 1205m 하루 10곳씩 '오늘 연락할 곳'으로 나눠 넣기 (일요일 빼고)
  const {error} = await sdIns(rows.map((c, i) => ({name:c[0].trim(), addr:(c[1]||'').trim() || null, contact:(c[2]||'').trim() || null, phone:(c[3]||'').trim() || null, next_at: days[i], kind: sdT()})));
  if (error) return H.toast(needSql(error)); H.close(); H.toast(`${rows.length}곳 올렸어요`); await H.lbLoad(); H.render(); };

/* ---------- 화면 ---------- */
/* ---------- 1201 영업 결과 한 번 누르기 (다음 연락일 자동) ---------- */
const SDR = [['부재',''],['관심','o'],['거절','r'],['견적 요청','p']], SDN = {'부재':2, '관심':7};
H.ACT.sdRes = async el => { const t = H.ymd(H.today()), k = el.dataset.r, n = SDN[k]; let nx = null;
  if (n) { const d = new Date(H.today()); d.setDate(d.getDate() + n); nx = H.ymd(d); }
  const v = {last_at: t, result: k, next_at: nx, updated_at: new Date().toISOString()};
  const {error} = await sb.from('sales_db').update(v).eq('id', +el.dataset.id); if (error) return H.toast(needSql(error));
  const r = L.sd.find(x => String(x.id) === el.dataset.id); if (r) Object.assign(r, v);
  H.toast(k === '견적 요청' ? '견적 요청으로 남겼어요 · 대표님 화면에 보여요' : nx ? `${k} · ${md(nx)}에 다시 연락` : `${k}로 남겼어요`); H.render(); };

/* ---------- 영업파트너 정리 (읽기 · 연락만, 정산·승인은 대표님) ---------- */
const ptBox = () => { const P = (H.S.partners || []).filter(p => p.status === 'active'), R = H.S.refs || [], now = Date.now(), ym = H.ymd(H.today()).slice(0, 7);
  if (!H.S.partners) return '';
  const rows = P.map(p => { const rs = R.filter(r => r.partner_id === p.id), last = rs[0] ? new Date(rs[0].created_at).getTime() : new Date(p.created_at).getTime();
    return {p, m: rs.filter(r => String(r.created_at).slice(0, 7) === ym).length, won: rs.filter(r => r.status === 'won').length, idle: Math.floor((now - last) / 864e5)}; }).sort((a, b) => b.idle - a.idle);
  const nw = R.filter(r => r.status === 'new').length;
  return `<section class="box"><div class="bh"><h3>🤝 영업파트너 정리 <small class="note">활동 중 ${P.length}명 · 정산·승인은 대표님</small></h3>${nw ? `<span class="pill p-warn">새 소개 ${nw}건</span>` : ''}</div>
    <div class="sdl">${rows.map(x => `<div class="sdr fx"><div><b>${esc(x.p.name || '')}</b><small>이번 달 소개 ${x.m}건 · 계약 ${x.won}건</small></div><div class="rs">${x.idle >= 30 ? `${x.idle}일째 조용` : ''}</div>${x.idle >= 30 ? `<span class="pill p-warn">안부 연락</span>` : '<span class="pill p-ok">활동 중</span>'}<span class="sdq">${x.p.phone ? `<a class="b" href="tel:${esc(x.p.phone)}">📞</a>` : ''}</span></div>`).join('') || '<p class="note">아직 활동 중인 파트너가 없어요</p>'}</div></section>`; };

/* ---------- 강의 준비 (창업반) · settings lecture_plan ---------- */
const LP = () => { const v = (H.S.settings || {}).lecture_plan; if (v && v.items) { const n = v.n || 16; while (v.items.length < n) v.items.push({t: `${v.items.length + 1}회`, doc: false, mat: false, done: false, site: ''}); return v; }   // 1206 회차 기본 16회 · 늘리고 줄이기
  return {gen: 1, cap: 5, min: 4, enrolled: 0, n: 16, items: Array.from({length: 16}, (_, i) => ({t: `${i + 1}회`, doc: false, mat: false, done: false, site: ''}))}; };
const lpSave = async v => { const {error} = await sb.from('settings').upsert({key: 'lecture_plan', value: v}); if (error) return H.toast('저장 실패 · ' + error.message); H.S.settings.lecture_plan = v; H.render(); };
const lecBox = (lim) => { const v = LP(), dn = v.items.filter(i => i.done).length;
  const it = (i, n) => `<div class="sdr fx"><button class="ck ${i.done ? 'on' : ''}" data-a="lpT" data-i="${n}" data-f="done" aria-label="끝"></button><div data-a="lpName" data-i="${n}" role="button"><b>${esc(i.t)}</b><small>${i.site ? '실습 현장: ' + esc(i.site) : '누르면 이름 바꾸기'}</small></div>
    <span class="sdq"><button class="b ${i.doc ? 'p' : ''}" data-a="lpT" data-i="${n}" data-f="doc">자료${i.doc ? ' ✓' : ''}</button><button class="b ${i.mat ? 'p' : ''}" data-a="lpT" data-i="${n}" data-f="mat">준비물${i.mat ? ' ✓' : ''}</button><button class="b ${i.site ? '' : 'o'}" data-a="lpSite" data-i="${n}">현장</button></span></div>`;
  return `<section class="box"><div class="bh"><h3>🎓 강의 준비 <small class="note">창업반 ${v.gen}기 · ${dn}/${v.items.length}회 준비 끝</small></h3>
    <span class="sdq"><button class="b" data-a="lpEn" data-n="-1">－</button><b style="font-size:13px">모집 ${v.enrolled}/${v.cap}명</b><button class="b" data-a="lpEn" data-n="1">＋</button></span></div>
    <div class="bar" style="margin:2px 0 10px"><i style="width:${Math.min(100, Math.round(v.enrolled / v.cap * 100))}%"></i></div>
    ${v.enrolled < v.min ? `<p class="note">최소 ${v.min}명까지 ${v.min - v.enrolled}명 남았어요</p>` : ''}
    <div class="sdl">${v.items.slice(0, lim || 99).map(it).join('')}</div>${lim && v.items.length > lim ? `<a class="note" href="#lecture">전체 보기 ›</a>` : `<div class="sdq" style="margin-top:10px;align-items:center"><span class="note">회차 수</span><button class="b" data-a="lpN" data-n="-1">－</button><b style="font-size:13px">${v.items.length}회</b><button class="b" data-a="lpN" data-n="1">＋</button></div>`}</section>`; };
H.ACT.lpN = el => { const v = LP(), d = +el.dataset.n; if (d < 0) { const last = v.items[v.items.length - 1]; if (v.items.length <= 1) return; if ((last.done || last.doc || last.mat || last.site) && !confirm(`${last.t}에 적어둔 게 있어요. 빼도 될까요?`)) return; v.items.pop(); } else v.items.push({t: `${v.items.length + 1}회`, doc: false, mat: false, done: false, site: ''}); v.n = v.items.length; lpSave(v); };
H.ACT.lpT = el => { const v = LP(), i = v.items[+el.dataset.i]; i[el.dataset.f] = !i[el.dataset.f]; lpSave(v); };
H.ACT.lpName = el => { const v = LP(), i = v.items[+el.dataset.i], t = prompt('회차 이름 (예: 3회 입주청소 실습)', i.t); if (t == null || !t.trim()) return; i.t = t.trim(); lpSave(v); };
H.ACT.lpSite = el => { const v = LP(), i = v.items[+el.dataset.i], t = prompt('실습 현장 (일정 이름이나 날짜)', i.site || ''); if (t == null) return; i.site = t.trim(); lpSave(v); };
H.ACT.lpEn = el => { const v = LP(); v.enrolled = Math.max(0, Math.min(v.cap + 3, v.enrolled + +el.dataset.n)); lpSave(v); };

/* ---------- HQS 관리: 놓치기 쉬운 것만 ---------- */
H.lbHqs = async () => { const t = H.ymd(H.today()), e = new Date(H.today()); e.setDate(e.getDate() + 7); const s0 = new Date(H.today()); s0.setDate(s0.getDate() - 14);
  const [{data: js}, home] = await Promise.all([
    sb.from('jobs').select('id,title,job_date,status,collector_id,balance_amount,collected_at,work_done_at,done_at,assignments(status)').gte('job_date', H.ymd(s0)).lte('job_date', H.ymd(e)).neq('status', 'cancelled').neq('status', 'quote').order('job_date'),
    sb.rpc('chat_admin_home').then(r => r.data).catch(() => null)]);
  const J = js || [];
  L.hq = {
    unassigned: J.filter(j => j.job_date >= t && !(j.assignments || []).some(a => a.status === 'approved')),
    collect: J.filter(j => j.job_date <= t && j.collector_id && j.balance_amount && !j.collected_at),
    notDone: J.filter(j => j.job_date < t && !(j.work_done_at || j.done_at || j.status === 'done')),
    cust: ((home && home.rooms) || []).filter(r => r.job_id && !r.closed && (r.unread || 0) > 0) }; };
const hqsN = () => L.hq ? L.hq.unassigned.length + L.hq.collect.length + L.hq.notDone.length + L.hq.cust.length : 0;
const hqsBox = () => { const Q = L.hq; if (!Q) return '<section class="box"><p class="note">불러오는 중…</p></section>';
  const ln = (b, list, lab, btn, go) => `<div class="sdr fx"><div><b>${b} ${list.length}건</b><small>${list.slice(0, 3).map(x => esc(md(x.job_date || '') + ' ' + (x.title || x.name || ''))).join(' · ') || '없어요 👍'}</small></div>${list.length ? `<span class="sdq"><a class="b ${btn}" href="#${go}">${lab}</a></span>` : ''}</div>`;
  return `<section class="box"><div class="bh"><h3>🧹 HQS 관리 <small class="note">오늘 확인할 것 · 누르면 그 화면으로</small></h3></div><div class="sdl">
    ${ln('인원 미배정 일정', Q.unassigned, '일정판 열기', 'p', 'sched')}
    ${ln('수금 대기', Q.collect, '수금 확인', 'o', 'home')}
    ${ln('작업 끝 안 누른 현장', Q.notDone, '일정 보기', '', 'sched')}
    ${ln('고객님 방 답장 대기', Q.cust, '대화 열기', '', 'chat')}</div></section>`; };

/* ---------- 1205m 다녀온 현장 (실적 기록) — 금액 없음 · 일정판 확정 현장 자동 · 역할은 대표님이 일정에서 ---------- */
const ROLE = {lead:['현장 책임','p'], edu:['교육 동행','o']}, WD = ['일','월','화','수','목','금','토'];
async function doneOf(ym, me) { const [y, m] = ym.split('-').map(Number), last = new Date(y, m, 0).getDate(), today = H.ymd(H.today());
  const end = `${ym}-${pad(last)}` < today ? `${ym}-${pad(last)}` : today;
  if (`${ym}-01` > end) return [];
  const {data, error} = await sb.from('jobs').select('*, assignments(*)').gte('job_date', `${ym}-01`).lte('job_date', end).not('status', 'in', '(cancelled,quote)').order('job_date', {ascending:false});
  if (error) throw error;
  return (data||[]).filter(j => (j.assignments||[]).some(a => a.staff_id === me.id && a.status === 'approved')); }
const myRole = (j, me) => ((j.assignments||[]).find(a => a.staff_id === me.id) || {}).role || null;
const mates = (j, me) => (j.boss_on ? ['대표님'] : []).concat((j.assignments||[]).filter(a => a.status === 'approved' && a.staff_id !== me.id).map(a => (H.P(a.staff_id)||{}).name).filter(Boolean), H.helpers(j).map(x => x.name).filter(Boolean));
H.lbDoneLoad = async () => { const me = (H.S.staff||[]).find(s => s.name === LB.person); L.dm = L.dm || H.ymd(H.today()).slice(0, 7); L.dErr = null; L.done = [];
  if (!me) { L.dErr = '김하진 실장님 직원 정보를 못 찾았어요'; return; }
  try { L.done = (await doneOf(L.dm, me)).map(j => ({j, role: myRole(j, me), with: mates(j, me)})); } catch(e) { L.dErr = /role/.test(String(e.message||e)) ? '역할 SQL(update_label_role.sql)을 먼저 넣어주세요' : String(e.message||e); } };
H.ACT.lbMon = async el => { const [y, m] = L.dm.split('-').map(Number), d = new Date(y, m - 1 + +el.dataset.n, 1), nx = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  if (nx > H.ymd(H.today()).slice(0, 7)) return; L.dm = nx; await H.lbDoneLoad(); H.render(); };
const doneBox = () => { const [y, m] = L.dm.split('-').map(Number), D = L.done || [], isNow = L.dm === H.ymd(H.today()).slice(0, 7);
  const n = r => D.filter(x => x.role === r).length;
  const row = x => { const d = new Date(x.j.job_date + 'T00:00:00'), t = x.role && ROLE[x.role];
    return `<div class="ldr"><div class="dd"><b>${d.getDate()}</b><small>${WD[d.getDay()]}</small></div><div class="tx"><b>${esc(x.j.title || '')}</b><small>${x.with.length ? esc(x.with.join(' · ')) : (H.isPartner && H.isPartner(x.j) ? '도급 현장' : '혼자')}</small></div>${t ? `<span class="rt ${t[1]}">${t[0]}</span>` : `<span class="rt">역할 미정</span>`}</div>`; };
  return `<section class="ldn"><div class="ldh"><b>🧹 다녀온 현장</b><small>하진 레이블 실적 기록 · 금액은 안 보여요</small></div>
    <div class="ldm"><button data-a="lbMon" data-n="-1" aria-label="이전 달">‹</button><b>${y}년 ${m}월</b><button data-a="lbMon" data-n="1" aria-label="다음 달" ${isNow ? 'disabled' : ''}>›</button></div>
    <div class="ld3"><div><b>${D.length}</b><small>다녀온 현장</small></div><div><b>${n('lead')}</b><small>현장 책임으로</small></div><div><b>${n('edu')}</b><small>교육 동행</small></div></div>
    ${L.dErr ? `<p class="note" style="padding:12px 16px">⚠️ ${esc(L.dErr)}</p>` : ''}
    <div>${D.map(row).join('') || '<p class="note" style="padding:16px">이 달에 다녀온 현장이 없어요</p>'}</div>
    <p class="ldf">일정판에서 실장님이 확정된 현장이 자동으로 쌓여요${H.S.owner ? ' · 역할은 일정 카드에서 이름 옆 버튼으로 골라요' : ''}</p></section>`; };
/* 일정 카드: 대표님이 실장님 역할 고르기 (없음 → 현장 책임 → 교육 동행) */
H.lbRoleChip = (j, a) => { if (!H.S.owner || (H.P(a.staff_id)||{}).name !== LB.person) return ''; const t = ROLE[a.role];
  return `<button class="lrole ${t ? t[1] : ''}" data-a="lbRole" data-j="${j.id}" data-s="${a.staff_id}" title="실적 기록 역할">${t ? t[0] : '역할 ▾'}</button>`; };
H.ACT.lbRole = async el => { const j = (H.S.jobs||[]).find(x => x.id === +el.dataset.j), a = j && (j.assignments||[]).find(x => String(x.staff_id) === el.dataset.s); if (!a) return;
  const nx = !a.role ? 'lead' : a.role === 'lead' ? 'edu' : null;
  const {error} = await sb.from('assignments').update({role: nx}).match({job_id: j.id, staff_id: a.staff_id});
  if (error) return H.toast(/role/.test(error.message) ? '역할 SQL(update_label_role.sql)을 먼저 넣어주세요' : '저장 실패 · ' + error.message);
  a.role = nx; H.toast(nx ? `${LB.person} 실장님 · 이 현장 ${ROLE[nx][0]}` : '역할을 비웠어요'); H.render(); };

/* ---------- 한눈에 숫자 5칸 ---------- */
const kpis = () => { const [w0, w1] = wk(), today = H.ymd(H.today()), W = L.week || {};
  const jd = (L.jobs || []).filter(j => j.status === 'done' || j.job_date < today).length, jn = (L.jobs || []).length;
  const sN = (L.sd || []).filter(r => r.last_at && r.last_at >= w0 && r.last_at <= w1).length, sg = +W.sales_goal || 15;
  const imW = (L.im || []).filter(r => !r.due || (r.due >= w0 && r.due <= w1) || r.status === 'open'), iD = imW.filter(r => r.status !== 'open').length;
  const v = LP(), dn = v.items.filter(i => i.done).length;
  const k = (n, l, h) => `<a class="lbk" href="#${h}"><b>${n}</b><small>${l}</small></a>`;
  const k1 = `<a class="lbk on" href="#lbdone"><b>${jd}/${jn}</b><small>🧹 현장 청소·교육</small><em>이번 달 ${L.monN || 0}곳 ›</em></a>`;   // 1205m 누르면 다녀온 현장
  const kBy = BY.err ? '' : `<a class="lbk by" role="button" style="cursor:pointer" data-a="byGo"><b>${BY.rows.length}건</b><small>💼 받아온 일</small><em>${+byMonth().slice(5)}월 · ${man(byAmt(BY.rows))}원 ›</em></a>`;
  return `<div class="lbks">${k1}${k(`${sN}/${sg}`, '📞 영업 연락', 'salesdb')}${kBy}${k(`${iD}/${imW.length}`, '🏠 임장', 'imjang')}${k(`${dn}/${v.items.length}`, '🎓 강의 준비', 'lecture')}${k(L.hq ? hqsN() + '건' : '…', '🧹 HQS 확인할 것', 'hqsm')}</div>`; };

/* ---------- 1205m 실장님 → 대표님 요청함 (label_req) ---------- */
const RQK = [['db','📋','DB 다 했어요','새 업체 더 주세요'],['doc','📦','자료 주세요','소개서·견적틀·명함·전단'],['quote','💰','견적 봐주세요','견적 요청 온 업체 금액'],['site','🧹','현장 지원','인원·장비·자재'],
  ['imjang','🏠','매물·임장 확인','임장 결과 보고'],['off','🗓','쉬는 날 알림','이날은 쉬어요'],['idea','💡','아이디어·건의','이렇게 해보면 어때요'],['call','📞','통화 부탁','급한 일 · 전화 주세요']];
const rqk = k => RQK.find(x => x[0] === k) || RQK[0];
const RQS = {open:['대기','p-warn'], doing:['처리 중','p-info'], done:['완료','p-ok']};
H.lbRqLoad = async () => { const {data, error} = await sb.from('label_req').select('*').order('created_at', {ascending:false}).limit(60); L.rq = error ? null : (data || []); L.rqErr = error ? error.message : null; };
H.ACT.rqNew = () => { L.rqk = L.rqk || 'db';
  H.open(`<h3>✋ 대표님께 요청하기</h3><div class="rqg">${RQK.map(([k,e,t,d]) => `<button class="rqk ${L.rqk===k?'on':''}" data-a="rqPick" data-k="${k}"><b>${e} ${t}</b><small>${d}</small></button>`).join('')}</div>
    <form id="rqf" onsubmit="return false" style="margin-top:10px">${L.rqk === 'off' ? `<div class="field"><label>쉬는 날</label><input class="in" type="date" name="day" value="${H.ymd(H.today())}"></div>` : ''}
    <div class="field"><label>한 줄 메모</label><input class="in" name="memo" placeholder="${L.rqk==='db'?'예: 수영구 30곳 다 돌렸어요':L.rqk==='off'?'예: 개인 일정':'한 줄로 적어주세요'}"></div>
    <label class="btn sm ghost" style="cursor:pointer;margin-top:6px">📷 사진 붙이기<input type="file" accept="image/*" name="ph" hidden></label></form>
    <div class="sacts"><button class="btn ghost" data-a="close">닫기</button><button class="btn" data-a="rqSave">보내기</button></div>`); };
H.ACT.rqPick = el => { L.rqk = el.dataset.k; H.ACT.rqNew(); };
H.ACT.rqSave = async () => { const f = document.getElementById('rqf'), k = L.rqk || 'db', memo = f.memo.value.trim(), day = f.day ? f.day.value : null;
  if (k === 'off' && !day) return H.toast('쉬는 날을 골라주세요');
  let photo = null; const file = f.ph.files && f.ph.files[0];
  if (file) { const path = `labelreq/${Date.now()}.${(file.name.split('.').pop() || 'jpg').toLowerCase()}`; const {error} = await sb.storage.from('live').upload(path, file, {contentType: file.type || 'image/jpeg'}); if (!error) photo = path; }
  const {error} = await sb.from('label_req').insert({kind:k, memo: memo || null, off_day: day, photo});
  if (error) return H.toast(/label_req/.test(error.message) ? '요청함 SQL(update_label_req.sql)을 먼저 넣어주세요' : '보내기 실패 · ' + error.message);
  if (k === 'off') { const me = (H.S.staff||[]).find(s => s.name === LB.person); if (me) await sb.from('availability').upsert({staff_id: me.id, day, kind:'no', memo:'쉬는 날 알림' + (memo ? ' · ' + memo : '')}); }
  H.close(); H.toast(k === 'off' ? '쉬는 날을 알렸어요 · 일정판에 표시돼요' : '대표님께 보냈어요'); LBB.t = 0; await H.lbRqLoad(); H.render(); };
H.ACT.rqSet = async el => { const id = +el.dataset.id, st = el.dataset.s; let reply;
  if (st === 'done') { reply = prompt('실장님께 한 줄 답 (비워도 돼요)', ''); if (reply === null) return; }
  const v = {status: st, done_at: st === 'done' ? new Date().toISOString() : null}; if (reply) v.reply = reply.trim();
  const {error} = await sb.from('label_req').update(v).eq('id', id); if (error) return H.toast('저장 실패 · ' + error.message);
  LBB.t = 0; await H.lbRqLoad(); H.render(); };
const rqRow = r => { const [, e, t] = rqk(r.kind), S = RQS[r.status] || RQS.open, when = new Date(r.created_at);
  const sub = [r.kind === 'off' && r.off_day ? md(r.off_day) + ' 쉬어요' : '', r.memo || '', `${when.getMonth()+1}/${when.getDate()} ${pad(when.getHours())}:${pad(when.getMinutes())}`].filter(Boolean).map(esc).join(' · ');
  const own = H.S.owner, act = own ? (r.status === 'open' ? `<button class="b p" data-a="rqSet" data-id="${r.id}" data-s="doing">처리 중</button><button class="b o" data-a="rqSet" data-id="${r.id}" data-s="done">${r.kind==='off'?'확인했어요':'완료'}</button>`
      : r.status === 'doing' ? `<button class="b o" data-a="rqSet" data-id="${r.id}" data-s="done">완료</button>` : '') : '';
  return `<div class="sdr fx"><div><b>${e} ${t}</b><small>${sub}</small>${r.reply ? `<small style="color:#0F766E">↳ 대표님: ${esc(r.reply)}</small>` : ''}${r.photo ? ` <a class="note" href="${esc(H.photoUrl(r.photo))}" target="_blank" rel="noopener">📷 사진</a>` : ''}</div><div class="rs"></div><span class="pill ${S[1]}">${S[0]}</span>${act ? `<span class="sdq">${act}</span>` : ''}</div>`; };
const rqBox = () => { if (L.rq === undefined) return '';
  if (L.rq === null) return H.S.owner ? `<section class="box"><p class="note">✋ 실장님 요청함을 쓰려면 SQL(update_label_req.sql)을 먼저 넣어주세요</p></section>` : '';
  const own = H.S.owner, list = own ? L.rq.filter(r => r.status !== 'done').concat(L.rq.filter(r => r.status === 'done').slice(0, 5)) : L.rq.slice(0, 5);
  return `<section class="box rqb"><div class="bh"><h3>${own ? '✋ 실장님 요청' : '✋ 내 요청'} ${own && L.rq.filter(r => r.status === 'open').length ? bd(L.rq.filter(r => r.status === 'open').length) : ''}</h3>${own ? '' : '<button class="btn" data-a="rqNew">대표님께 요청하기</button>'}</div>
    <div class="sdl">${list.map(rqRow).join('') || `<p class="note">${own ? '아직 받은 요청이 없어요' : '필요한 게 있으면 버튼을 눌러 보내주세요'}</p>`}</div></section>`; };
const sqlNote = () => L.err ? `<section class="box"><p class="note">⚠️ 임장·영업 DB를 못 불러왔어요 · <b>${esc(String((L.err.code ? L.err.code + ' ' : '') + (L.err.message || L.err)).slice(0, 160))}</b></p></section>` : '';   // 1130 진짜 오류를 보여줘서 원인 찾기
const office = () => H.landmark ? `<section class="lbo"><div class="t"><small>EARNING PLACE</small><b>📍 하진 레이블 사무실</b><span>어닝플레이스 레이블동 2층 · 1층 EDU 강의장 위</span><button class="btn sm ghost" data-a="opiVillage">⤢ 오피니 스퀘어 보기</button></div>${H.landmark({hi:'hajin', vb:'300 385 480 300'})}</section>` : '';   // 1201 내 사무실
const head = () => `<div class="lbh"><h2>${esc(LB.name)}</h2><span class="tag" style="background:#FFD76B;color:#3B2A00">오피스 입점</span></div>`;

/* ---------- 1205o 내 현장 일정 (박스 3개: 교육 동행 · 현장 책임 · 팀원으로) ---------- */
const MY = {rows: [], t: 0, err: null};
const RQt0 = () => {};
H.lbMyLoad = async () => { if (Date.now() - MY.t < 30e3) return; MY.t = Date.now();
  try { const me = (H.S.staff||[]).find(s => s.name === LB.person); if (!me) { MY.rows = []; return; }
    const t0 = H.ymd(H.today()), t1 = H.ymd(H.addDays(H.today(), 14));
    const r = await sb.from('assignments').select('role,jobs!inner(id,title,job_date,start_time,status,address,assignments(staff_id,status))').eq('staff_id', me.id).eq('status', 'approved').gte('jobs.job_date', t0).lte('jobs.job_date', t1);
    if (r.error) throw r.error;
    MY.rows = (r.data || []).filter(x => x.jobs && !['cancelled','quote'].includes(x.jobs.status)).map(x => ({role: x.role || 'mem', j: x.jobs, me: me.id}))
      .sort((a, b) => (a.j.job_date + (a.j.start_time || '')).localeCompare(b.j.job_date + (b.j.start_time || ''))); MY.err = null;
  } catch(e) { MY.rows = []; MY.err = e.message; } };
const myBox = () => { const T = H.ymd(H.today()), DW = ['일','월','화','수','목','금','토'];
  const item = x => { const d = H.parse(x.j.job_date), ppl = (x.j.assignments || []).filter(a => a.status === 'approved' && a.staff_id !== x.me).map(a => H.P(a.staff_id)).filter(p => p && p.id);
    return `<a class="myit" href="#sched"><span class="myd ${x.j.job_date === T ? 'td' : ''}">${x.j.job_date === T ? '오늘 ' : ''}${d.getDate()}(${DW[d.getDay()]})${x.j.start_time ? ' ' + x.j.start_time.slice(0, 5) : ''}</span><b>${esc(x.j.title || '')}</b>
      <span class="myp">${ppl.map(p => `<span class="${p.role === '교육생' ? 'tr' : ''}">${esc(p.name)}${/팀장/.test(p.role || '') ? ' 팀장' : ''}</span>`).join('') || '<span>혼자</span>'}</span></a>`; };
  const B = [['edu','🎓','교육 동행'],['lead','🧭','현장 책임'],['mem','🧹','팀원으로']].map(([k, ic, l]) => { const xs = MY.rows.filter(x => (x.role === 'edu' || x.role === 'lead' ? x.role : 'mem') === k);
    return `<div class="mybox ${k}"><div class="mybh">${ic} <b>${l}</b><span class="myn">${xs.length}</span></div>${xs.map(item).join('') || '<p class="myno">예정 없음</p>'}</div>`; }).join('');
  return `<section class="mysec"><h3>🗓 내 현장 일정 <small>오늘부터 2주 · 일정판에서 자동</small></h3><div class="myrow">${B}</div></section>`; };

/* 1205z 📷 홍보 사진: 끝난 지 14일 안 · 사진 없는 현장 → 현장 책임자에게 요청 */
const PH = {};
const phRows = () => { const T = H.today(), t = H.ymd(T), f = H.ymd(H.addDays(T, -14));
  return (H.S.jobs || []).filter(j => j.job_date <= t && j.job_date >= f && !['cancelled', 'quote'].includes(j.status) && !(H.promoState ? H.promoState(j).photo > 0 : H.photosOf(j.id).length) && !(j.promo && j.promo.photo === -1)).sort((a, b) => a.job_date.localeCompare(b.job_date)); };
H.lbPhN = () => PH.n || 0;
const phBox = () => { const rows = phRows(), t = new Date(H.ymd(H.today())); PH.n = rows.length;
  const lead = j => { const c = (j.assignments || []).filter(a => a.status === 'approved').map(a => H.P(a.staff_id)).filter(Boolean); const p = c.find(p => p.id === j.collector_id) || c.find(p => /팀장|실장/.test(p.role || '')) || c[0]; return p ? p.name : '대표님'; };
  return `<section class="box"><div class="bh"><h3>📷 사진 없는 현장 <small class="note">리츠종합클린 › 홍보에서 '사진 못 받음'인 현장 · 최근 14일</small></h3></div>
    ${rows.map(j => { const d = Math.round((t - new Date(j.job_date)) / 864e5), ask = j.promo && j.promo.ask;
      return `<div class="rw phr"><span><b>${md(j.job_date)} ${esc(j.title)}</b><small class="note" style="display:block">${esc(j.kind || '')} · 현장 책임 ${esc(lead(j))} · 끝난 지 ${d}일</small></span>
        <span style="display:flex;gap:6px;align-items:center;white-space:nowrap">${ask ? `<span class="pill p-warn">요청함 ${md(ask)} · 대기</span><button class="btn sm ghost" data-a="photoAsk" data-j="${j.id}">다시 요청</button>` : `<span class="pill ${d >= 3 ? 'p-bad' : 'p-mute'}">D+${d}</span><button class="btn sm" data-a="photoAsk" data-j="${j.id}">📷 사진 요청하기</button>`}</span></div>`; }).join('') || '<p class="note">사진 못 받은 현장이 없어요 👍</p>'}
    <p class="note" style="margin-top:10px">• 요청하면 현장 책임자 1:1 대화로 안내가 가요 · 사진이 올라오면 자동으로 빠져요<br>• 3일 넘게 안 오면 빨간색이에요</p></section>`; };
H.view('lbphoto', {label:'홍보 사진', async load(){ const T = H.today(); await H.loadRange(H.addDays(T, -14), H.addDays(T, 1)); H.S.promoJobs = H.S.jobs; }, render(){ return head() + `<div class="lbg2">${phBox()}</div>`; }});
H.lbImBox = imBox; H.lbImOpen = () => (L.im || []).filter(r => r.status === 'open').length; H.lbImMm = () => new Set((L.im || []).filter(r => r.status === 'open' && r.mm_id).map(r => String(r.mm_id)));   // 1205u 부동산 탭에서 씀
H.view('label', {label:'레이블', async load(){ MY.t = 0; await Promise.all([H.lbLoad(), H.lbRqLoad(), H.clLoad ? H.clLoad('김하진') : null, H.evEduLoad ? H.evEduLoad() : null, H.lbMyLoad(), H.evReqLoad ? (RQt0(), H.evReqLoad()) : null, H.lbByLoad().catch(() => {})]); H.lbHqs().then(() => H.cur() === 'label' && H.render()).catch(() => {}); }, render(){ const rq2 = `<div class="lbrq2">${rqBox()}${H.evReqBox ? H.evReqBox() : ''}</div>`;   // 1205zj 대표님: 협업 요청 바로 밑에 실장 요청 · 결재
    return office() + head() + sqlNote() + (H.clBox ? H.clBox() : '') + rq2 + kpis() + (H.evEduBox ? H.evEduBox() : '') + myBox() + byBox() + `<div class="lbg">${weekBox()}${imBox(true)}${sdBox(6)}</div>`; }});   // 1205o 숫자 5칸 맨 위 · 내 현장 일정 박스
H.view('imjang', {label:'임장', async load(){ await H.lbLoad(); if (H.leadLoad) await H.leadLoad().catch(() => {}); }, render(){ return head() + sqlNote() + (H.leadMine ? H.leadMine('하진') : '') + imBox(false); }});
H.view('salesdb', {label:'영업', async load(){ await H.lbLoad(); if (H.loadPartners && !H.S.partners) await H.loadPartners().catch(() => {}); }, render(){ return head() + sqlNote() + `<div class="lbg2">${sdBox(0)}${ptBox()}</div>`; }});
H.view('lecture', {label:'강의 준비', async load(){ await H.lbLoad(); }, render(){ return lecBox(0); }});
H.view('lbdone', {label:'다녀온 현장', async load(){ await H.lbDoneLoad(); }, render(){ return head() + doneBox(); }});
H.view('hqsm', {label:'HQS 관리', async load(){ await H.lbLoad(); await H.lbHqs(); }, render(){ return head() + hqsBox(); }});

/* ---------- 1205m 작은 알림 배지 (푸시 없음 · 열었을 때만) ---------- */
const LBB = {t: 0, busy: false, im: 0, sd: 0, rq: 0};
const lbCnt = async () => { if (LBB.busy || Date.now() - LBB.t < 60e3) return; LBB.busy = true;
  try { const t = H.ymd(H.today());
    const [a, b, c] = await Promise.all([sb.from('imjang').select('id', {count: 'exact', head: true}).eq('status', 'open'),
      sb.from('sales_db').select('id', {count: 'exact', head: true}).lte('next_at', t).is('archived_at', null),
      H.S.owner ? sb.from('label_req').select('id', {count: 'exact', head: true}).eq('status', 'open') : Promise.resolve({count: 0})]);
    const ch = LBB.im !== (a.count || 0) || LBB.sd !== (b.count || 0) || LBB.rq !== (c.count || 0); LBB.im = a.count || 0; LBB.sd = b.count || 0; LBB.rq = c.count || 0; LBB.t = Date.now();
    if (!H.S.owner && navigator.setAppBadge) { const n = LBB.im + LBB.sd; (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); }
    if (ch) H.render(); } catch(_) {} finally { LBB.busy = false; } };
const lbNow = () => { const t = H.ymd(H.today());   // 레이블 화면을 열었으면 그 데이터로 바로
  if (L.im) LBB.im = L.im.filter(r => r.status === 'open').length;
  if (L.sd) LBB.sd = L.sd.filter(r => r.next_at && r.next_at <= t).length;
  if (L.rq) LBB.rq = L.rq.filter(r => r.status === 'open').length; };
const bd = n => n ? `<b class="stbd">${n > 99 ? '99+' : n}</b>` : '';
H.lbBadge = k => { lbCnt(); lbNow();
  if (k === 'imjang') return bd(LBB.im); if (k === 'salesdb') return bd(LBB.sd); if (k === 'lbphoto') return bd(PH.n || 0);
  if (k === 'hqsm') return L.hq && hqsN() ? '<i class="stdot"></i>' : '';
  const ed = (H.evEduN ? H.evEduN() : 0) + (!H.S.owner && H.clN ? H.clN() : 0);   // 1205m 교육 평가 남음 · 1205zh 협업 요청
  if (k === 'label:tab' || k === 'label') return H.S.owner ? bd(LBB.rq) : (k === 'label' ? bd(ed) : bd(LBB.im + LBB.sd + ed)); return ''; };

/* ---------- 관리자(HQS) 탭: [리츠종합클린 | 하진 레이블] ---------- */
H.mgrBar = (k, ritzViews) => { const RZ = {k:'ritz', name:'리츠종합클린', color:'#16347A', views:ritzViews, lab:{}}, RS = {k:'res', name:'리츠부동산', color:'#4B2A8C', views:['reshome','bkcli','bkdeal','bkad','resim','resmm'], lab:{reshome:'홈', bkcli:'👥 손님', bkdeal:'📝 계약', bkad:'📣 광고 현황', resim:'🏠 임장', resmm:'📒 매물노트'}};
  const WK = H.WLB && H.isWK && H.isWK();   // 1212 원경 소장님: [원경 레이블 | 리츠부동산 | 리츠종합클린]
  const M = WK ? [H.WLB, Object.assign({}, RS, {views:['reshome','resim','resmm']}), RZ] : [LB, RZ, RS, {k:'egg', name:'에그홈케어', color:'#8A6A2E', views:['egg'], lab:{egg:'🥚 준비'}}];   // 1205u 리츠부동산 독립 탭   // 1205m 평가 노트·강의 준비는 리츠종합클린 탭   // 1205m 하진 레이블을 앞으로
  const cur = M.find(s => s.views.includes(k)) || M[0];
  const tabs = M.map(st => `<button class="stp ${st.k===cur.k?'on':''}" data-a="mgrGo" data-k="${st.k}" style="--k:${st.color}"><i></i>${esc(st.name)}${st.k === 'label' || st.k === 'wlabel' ? '<small>오피스</small>' : ''}${st.k === 'label' ? H.lbBadge('label:tab') : ''}</button>`).join('');
  const sub = cur.views.filter(x => H.views[x] && !(cur.hide||[]).includes(x)).map(x => `<a href="#${x}" ${x===k?'aria-current="page"':''}>${esc(H.noEmo(cur.lab[x] || H.views[x].label))}${cur.k === 'label' ? H.lbBadge(x) : ''}</a>`).join('');
  return {cur, html:`<div class="stores">${tabs}</div><nav class="snav" style="--k:${cur.color}" aria-label="메뉴">${sub}</nav>`}; };
H.ACT.mgrGo = el => H.go(el.dataset.k === 'label' ? 'label' : el.dataset.k === 'wlabel' ? 'wlabel' : el.dataset.k === 'res' ? 'reshome' : el.dataset.k === 'egg' ? 'egg' : 'home');
})(window.HQ);
