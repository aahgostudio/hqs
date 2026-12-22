/* 1212 원경 레이블 (리츠부동산 레이블 · 레이블동 3층) — 하진 레이블과 반대 비중
   · 주: 부동산 (매물노트 · 임장은 리츠부동산 데이터 그대로)
   · 부: 정기관리 건물 raw-data 수집 → [하진 영업으로] 넘기면 하진 레이블 영업 DB(정기관리)로 들어감
   · 대표: 매장 탭 '원경 레이블' / 관리자(HQS) 조원경: [원경 레이블 | 리츠부동산 | 리츠종합클린] */
(function(H){
const {esc, sb} = H;
const WLB = H.WLB = {k:'wlabel', name:'원경 레이블', no:5, color:'#7E4BC4', fixed:'오피스 입점', person:'조원경', views:['wlabel','bkcli','bkdeal','bkad','bkreq','wlsrc','resim','resmm'],
  lab:{wlabel:'한눈에', bkcli:'👥 손님', bkdeal:'📝 계약', bkad:'📣 광고 현황', bkreq:'✋ 요청·결재', wlsrc:'🏢 정기관리 수집', resim:'🏠 임장', resmm:'📒 매물노트'}};
if (H.STORES && !H.STORES.find(s => s.k === 'wlabel')) { const i = H.STORES.findIndex(s => s.k === 'label'); H.STORES.splice(i >= 0 ? i : H.STORES.length, 0, WLB); }   // 하진 레이블보다 앞
// 1212 에그홈케어는 준비 중이라 맨 뒤로
if (H.STORES) { const e = H.STORES.findIndex(s => s.k === 'egg'); if (e >= 0) H.STORES.push(H.STORES.splice(e, 1)[0]); }
const W = H.S.wl = H.S.wl || {};
const GOAL = 10, md = d => d ? `${+d.slice(5,7)}/${+d.slice(8,10)}` : '';
const monday = () => { const x = new Date(H.today()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return H.ymd(x); };
const sqlMsg = e => /bld_raw/.test(String(e && (e.message || e))) ? '원경 레이블 SQL(update_wlabel.sql)을 먼저 넣어주세요' : '저장 실패 · ' + ((e && e.message) || e);
const USE = ['상가', '오피스', '오피스텔', '아파트 상가', '지식산업센터', '기타'], MGR = ['관리단', '관리업체', '건물주', '모름'], NOW = ['업체', '자체', '모름'];

H.wlLoad = async () => { const {data, error} = await sb.from('bld_raw').select('*').order('created_at', {ascending:false}).limit(500); W.err = error || null; W.rows = data || []; };

const office = () => H.landmark ? `<section class="lbo wlo"><div class="t"><small>EARNING PLACE</small><b>📍 원경 레이블 사무실</b><span>어닝플레이스 레이블동 3층 · 하진 레이블 바로 위</span><button class="btn sm ghost" data-a="opiVillage">⤢ 오피니 스퀘어 보기</button></div>${H.landmark({hi:'wonkyung', vb:'300 250 480 300'})}</section>` : '';
const head = () => `<div class="lbh"><h2>${esc(WLB.name)}</h2><span class="tag" style="background:#FFD76B;color:#3B2A00">오피스 입점</span><span class="tag" style="background:#EDE9FE;color:#5B2D9C">리츠부동산 레이블</span></div>`;
const sqlNote = () => W.err ? `<section class="box"><div class="banner warn"><b>원경 레이블을 쓰려면 SQL이 필요해요</b> — update_wlabel.sql을 한 번 실행해 주세요.</div></section>` : '';

const kpis = () => { const m = monday(), R = W.rows || [], wk = R.filter(r => String(r.created_at).slice(0, 10) >= m).length, sent = R.filter(r => r.sent_at).length;
  const L = H.S.lb || {}, im = (L.im || []).filter(r => r.status === 'open').length;
  const k = (n, l, h, on) => `<a class="lbk${on ? ' on' : ''}" href="#${h}"><b>${n}</b><small>${l}</small></a>`;
  const K = H.bk; return `<div class="lbks wlks">${k(K ? K.todayN() : 0, '👥 오늘 연락할 손님', 'bkcli', true)}${k(K ? K.dealSoon() : 0, '📝 진행 중 계약', 'bkdeal')}${k(K ? K.reqOpen() : 0, '✋ 대표님 답 기다림', 'bkreq')}${H.bmSum ? k(Number(H.bmSum().miss).toLocaleString(), '🏢 건물관리 미수', 'bldmgr') : k(im, '🏠 진행 중 임장', 'resim')}${k(`${wk}/${GOAL}`, '🏢 이번 주 건물 수집', 'wlsrc')}</div>`; };

const row = r => `<div class="sdr" data-a="wlEdit" data-id="${r.id}" role="button"><div><b>${esc(r.name)}${r.added_by ? `<span class="sdwho ${r.added_by === '대표' ? 'ld' : 'wk'}">${esc(r.added_by)}</span>` : ''}</b>
  <small>${[r.addr, r.use_type, r.scale, r.mgr_type, r.clean_now ? '청소 ' + r.clean_now : '', r.expire_at ? '만료 ' + md(r.expire_at) : ''].filter(Boolean).map(esc).join(' · ')}</small></div>
  ${r.sent_at ? `<span class="pill p-ok">넘김 ✓ ${md(String(r.sent_at).slice(0, 10))}</span>` : `<button class="btn sm wlsend" data-a="wlSend" data-id="${r.id}">하진 영업으로 →</button>`}</div>`;
const srcBox = lim => { const R = W.rows || [], A = W.f === 'sent' ? R.filter(r => r.sent_at) : W.f === 'all' ? R : R.filter(r => !r.sent_at);
  return `<section class="box"><div class="bh"><h3>🏢 정기관리 건물 수집 <small class="note">${R.length}곳 · 넘긴 곳 ${R.filter(r => r.sent_at).length}</small></h3><span style="display:flex;gap:6px"><button class="btn sm ghost" data-a="wlPaste">엑셀 붙여넣기</button><button class="btn sm" data-a="wlAdd">＋ 건물 수집</button></span></div>
    <div class="wlflow">원경 레이블이 모은 건물 → <b>[하진 영업으로 →]</b> → 하진 레이블 <b>정기관리 영업 DB</b>에 바로 들어가요</div>
    <div class="lbcs">${[['todo', '아직 안 넘긴 곳'], ['sent', '넘긴 곳'], ['all', '전체']].map(([f, l]) => `<button class="lbc ${(W.f || 'todo') === f ? 'on' : ''}" data-a="wlF" data-f="${f}">${l}</button>`).join('')}</div>
    <div class="sdl">${A.slice(0, lim || 500).map(row).join('') || '<p class="empty">아직 모은 건물이 없어요 · ＋ 건물 수집으로 시작</p>'}</div>
    ${lim && A.length > lim ? '<a class="note" href="#wlsrc">전체 보기 ›</a>' : ''}</section>`; };
H.ACT.wlF = el => { W.f = el.dataset.f; H.render(); };
const sel = (n, A, v) => `<select class="in" name="${n}"><option value="">-</option>${A.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
const form = (r = {}) => `<form id="wlf" class="grid" onsubmit="return false">
  <div class="field"><label>건물명</label><input class="in" name="name" value="${esc(r.name || '')}"></div><div class="field"><label>주소</label><input class="in" name="addr" value="${esc(r.addr || '')}"></div>
  <div class="field"><label>용도</label>${sel('use_type', USE, r.use_type)}</div><div class="field"><label>규모</label><input class="in" name="scale" value="${esc(r.scale || '')}" placeholder="예: 지상 6층 · 1,200㎡"></div>
  <div class="field"><label>관리 주체</label>${sel('mgr_type', MGR, r.mgr_type)}</div><div class="field"><label>담당자</label><input class="in" name="contact" value="${esc(r.contact || '')}" placeholder="관리소장 · 건물주"></div>
  <div class="field"><label>연락처</label><input class="in" name="phone" value="${esc(r.phone || '')}"></div><div class="field"><label>지금 청소</label>${sel('clean_now', NOW, r.clean_now)}</div>
  <div class="field"><label>계약 만료 <small>(아는 경우)</small></label><input class="in" type="date" name="expire_at" value="${r.expire_at || ''}"></div>
  <div class="field full"><label>메모</label><input class="in" name="memo" value="${esc(r.memo || '')}" placeholder="예: 업체 불만 있음 · 다음 달 재계약"></div></form>`;
const by = () => H.S.owner ? '대표' : String(H.S.name || '원경').slice(-2);
H.ACT.wlAdd = () => H.open(`<h3>＋ 건물 수집</h3>${form()}<div class="sacts"><button class="btn ghost" data-a="close">닫기</button><button class="btn" data-a="wlSave">저장</button></div>`);
H.ACT.wlEdit = el => { const r = (W.rows || []).find(x => String(x.id) === el.dataset.id); if (!r) return;
  H.open(`<h3>🏢 ${esc(r.name)}</h3>${r.phone ? `<p><a class="btn sm ghost" href="tel:${esc(r.phone)}">📞 ${esc(r.phone)}</a></p>` : ''}${form(r)}<div class="sacts"><button class="btn ghost" data-a="wlDel" data-id="${r.id}" style="color:#B91C1C;border-color:#FECACA;margin-right:auto">🗑 삭제</button><button class="btn ghost" data-a="close">닫기</button><button class="btn" data-a="wlSave" data-id="${r.id}">저장</button></div>`); };
H.ACT.wlSave = async el => { const f = document.getElementById('wlf'); if (!f.name.value.trim()) return H.toast('건물명을 적어주세요');
  const v = {}; ['name', 'addr', 'use_type', 'scale', 'mgr_type', 'contact', 'phone', 'clean_now', 'memo'].forEach(k => v[k] = f[k].value.trim() || null); v.expire_at = f.expire_at.value || null;
  const {error} = el.dataset.id ? await sb.from('bld_raw').update(v).eq('id', +el.dataset.id) : await sb.from('bld_raw').insert(Object.assign({added_by: by()}, v));
  if (error) return H.toast(sqlMsg(error)); H.close(); H.toast('저장했어요'); await H.wlLoad(); H.render(); };
H.ACT.wlDel = async el => { const r = (W.rows || []).find(x => String(x.id) === el.dataset.id); if (!r || !confirm(`'${r.name}'을(를) 지울까요?`)) return;
  const {error} = await sb.from('bld_raw').delete().eq('id', r.id); if (error) return H.toast(sqlMsg(error)); H.close(); H.toast('지웠어요'); await H.wlLoad(); H.render(); };
H.ACT.wlPaste = () => H.open(`<h3>엑셀 붙여넣기</h3><p class="note">엑셀에서 <b>건물명 · 주소 · 용도 · 담당자 · 연락처</b> 순서로 5칸을 복사해서 붙여넣으세요 (첫 줄 제목은 빼도 돼요)</p>
  <textarea class="in" id="wlp" rows="8" style="width:100%" placeholder="망미빌딩\t수영구 망미동 …\t상가\t관리소장\t010-0000-0000"></textarea><div class="sacts"><button class="btn ghost" data-a="close">닫기</button><button class="btn" data-a="wlPasteSave">올리기</button></div>`);
H.ACT.wlPasteSave = async () => { const rows = document.getElementById('wlp').value.split(/\n/).map(l => l.split('\t')).filter(c => c[0] && c[0].trim() && !/건물/.test(c[0]));
  if (!rows.length) return H.toast('붙여넣은 줄이 없어요');
  const {error} = await sb.from('bld_raw').insert(rows.map(c => ({name: c[0].trim(), addr: (c[1]||'').trim() || null, use_type: (c[2]||'').trim() || null, contact: (c[3]||'').trim() || null, phone: (c[4]||'').trim() || null, added_by: by()})));
  if (error) return H.toast(sqlMsg(error)); H.close(); H.toast(`${rows.length}곳 올렸어요`); await H.wlLoad(); H.render(); };
// 하진 영업으로 넘기기 → sales_db(정기관리)에 한 줄 + 원본에 넘긴 날
H.ACT.wlSend = async el => { const r = (W.rows || []).find(x => String(x.id) === el.dataset.id); if (!r) return; el.disabled = true;
  const t = H.ymd(H.today()), memo = ['원경 수집', r.use_type, r.scale, r.mgr_type, r.clean_now ? '청소 ' + r.clean_now : '', r.memo].filter(Boolean).join(' · ');
  const v = {name: r.name, addr: r.addr, contact: r.contact, phone: r.phone, kind: 'reg', expire_at: r.expire_at, result: memo, next_at: t, added_by: '원경', updated_at: new Date().toISOString()};
  let {data, error} = await sb.from('sales_db').insert(v).select('id').maybeSingle();
  if (error && /added_by/.test(error.message || '')) { delete v.added_by; ({data, error} = await sb.from('sales_db').insert(v).select('id').maybeSingle()); }
  if (error) { el.disabled = false; return H.toast('넘기지 못했어요 · ' + (error.message || error)); }
  await sb.from('bld_raw').update({sent_at: new Date().toISOString(), sales_id: data && data.id}).eq('id', r.id);
  H.toast('하진 레이블 정기관리 영업 DB로 넘겼어요'); await H.wlLoad(); H.render(); };

H.view('wlabel', {label:'원경 레이블', async load(){ await Promise.all([H.wlLoad(), H.lbLoad ? H.lbLoad() : null, H.clLoad ? H.clLoad('조원경') : null, H.bkLoad ? H.bkLoad() : null, H.bmLoad ? H.bmLoad().catch(() => {}) : null]); },
  render(){ const K = H.bk; return office() + head() + sqlNote() + (H.phBox ? H.phBox() : '') + (K ? K.sqlBox() : '') + (H.clBox ? H.clBox() : '') + (K ? `<div class="wlg">${K.reqBox(3)}${K.signBox(3)}</div>` : '') + kpis() + (K ? `<div class="wlg">${K.cliBox(3)}${K.dealBox(3)}</div>` : '') + srcBox(4); }});   // 1212 하진처럼: 협업 요청·소장님 요청 → 숫자 위
H.view('wlsrc', {label:'정기관리 수집', async load(){ await H.wlLoad(); }, render(){ return head() + sqlNote() + srcBox(0); }});
})(window.HQ);
