/* 1212 중개 도구 — 원경 레이블 · 리츠부동산 탭 같이 씀
   👥 손님(조건 → 매물노트 자동 추천) · 📝 계약 일정(D-day·체크리스트) · 📣 광고 현황(매물노트 진행 매물 × 채널) · ✋ 소장님 요청·결재 */
(function(H){
const {esc, sb} = H;
const B = H.S.bk = H.S.bk || {};
const T = () => H.ymd(H.today()), md = d => d ? `${+String(d).slice(5,7)}/${+String(d).slice(8,10)}` : '';
const dd = d => { const n = Math.round((new Date(d) - new Date(T())) / 864e5); return n === 0 ? 'D-day' : n > 0 ? 'D-' + n : 'D+' + (-n); };
const sqlMsg = e => /bk_/.test(String(e && (e.message || e))) ? '중개 도구 SQL(update_broker.sql)을 먼저 넣어주세요' : '저장 실패 · ' + ((e && e.message) || e);
const me = () => H.S.owner ? '대표' : String(H.S.name || '').slice(-2);
const mask = n => { n = String(n || ''); return n.length <= 1 ? n : n.length === 2 ? n[0] + '○' : n[0] + '○'.repeat(n.length - 2) + n.slice(-1); };
const MM = () => (H.mm ? H.mm.rows() : []), mwon = r => H.mm ? H.mm.won(r) : '', mnm = r => H.mm ? H.mm.name(r) : r.id;
const sqlBox = () => B.err ? `<section class="box"><div class="banner warn"><b>중개 도구를 쓰려면 SQL이 필요해요</b> — update_broker.sql을 한 번 실행해 주세요.</div></section>` : '';
const tbl = (t, q) => sb.from(t).select('*').order(q || 'created_at', {ascending: false}).limit(500);
H.bkLoad = async () => { const [c, d, a, r] = await Promise.all([tbl('bk_client'), tbl('bk_deal'), sb.from('bk_ad').select('*'), tbl('bk_req')]);
  B.err = c.error || d.error || a.error || r.error || null; B.cli = c.data || []; B.deal = d.data || []; B.ad = a.data || []; B.req = r.data || [];
  if (H.resLoad) await H.resLoad().catch(() => {}); };
const up = async (t, id, v, msg) => { const {error} = await sb.from(t).update(v).eq(t === 'bk_ad' ? 'mm_id' : 'id', id); if (error) return H.toast(sqlMsg(error)); if (msg) H.toast(msg); await H.bkLoad(); H.render(); };
const close = (t) => `<div class="sacts">${t || ''}<button type="button" class="btn ghost" data-a="close">닫기</button>`;

/* ---------- 👥 손님 ---------- */
const KIND = ['매매', '전세', '월세'];
const match = c => { const toks = String(c.areas || '').split(/[,\s·]+/).filter(Boolean), pyeong = r => (+r.area || 0) / 3.3058;
  return MM().filter(r => r.status === '진행' && (!c.kind || r.deal === c.kind)
    && (!toks.length || toks.some(t => (String(r.gu) + String(r.dong) + String(r.loc)).includes(t)))
    && (!c.size_min || pyeong(r) >= +c.size_min)
    && (c.kind === '매매' ? (!c.price_max || +r.sale <= +c.price_max) : c.kind === '전세' ? (!c.price_max || +r.deposit <= +c.price_max)
      : ((!c.dep_max || +r.deposit <= +c.dep_max) && (!c.rent_max || +r.rent <= +c.rent_max)))).slice(0, 6); };
const cond = c => [c.areas, c.kind === '월세' ? [c.dep_max ? '보증 ' + c.dep_max : '', c.rent_max ? '월 ' + c.rent_max + ' 이하' : ''].filter(Boolean).join(' · ') : c.price_max ? c.price_max + '만 이하' : '', c.size_min ? c.size_min + '평+' : '', c.move_in ? c.move_in + ' 입주' : ''].filter(Boolean);
const cliRow = c => { const m = match(c), t = T();
  return `<div class="bkr"><div class="bkt" data-a="bkCliEdit" data-id="${c.id}" role="button"><b>${esc(mask(c.name))} 님<span class="bkk k${KIND.indexOf(c.kind)}">${esc(c.kind || '-')}</span></b>${c.next_at ? `<span class="pill ${c.next_at <= t ? 'p-warn' : 'p-mute'}">${c.next_at <= t ? (c.next_at === t ? '오늘' : '지남 ' + md(c.next_at)) : md(c.next_at)}</span>` : ''}</div>
    <div class="bkc">${cond(c).map(x => `<i>${esc(x)}</i>`).join('')}</div>
    ${m.length ? `<div class="bkm"><div class="h"><b>✨ 맞는 매물 ${m.length}</b>${c.phone ? `<a href="${smsHref(c, m)}">문자로 보내기 ›</a>` : ''}</div>${m.map(r => `<div data-a="resOne" data-id="${esc(r.id)}" role="button"><span>${esc(r.id)} · ${esc(mnm(r))}</span><span>${esc(mwon(r))}</span></div>`).join('')}</div>` : `<div class="bkm none">맞는 진행 매물이 아직 없어요${MM().length ? '' : ' (매물노트 연결 확인)'}</div>`}
    <div class="bkb"><button class="btn sm ghost" data-a="bkCliDone" data-id="${c.id}" data-r="부재">부재</button><button class="btn sm ghost" data-a="bkCliDone" data-id="${c.id}" data-r="연락함">연락함</button><button class="btn sm ghost" data-a="bkCliDone" data-id="${c.id}" data-r="계약">계약됨</button></div></div>`; };
const smsHref = (c, m) => { const body = `안녕하세요, 리츠부동산입니다.\n말씀하신 조건에 맞는 매물이에요.\n` + m.map(r => `· ${r.id} ${mnm(r)} ${mwon(r)}`).join('\n') + `\n편하실 때 연락 주세요!`;
  return `sms:${String(c.phone).replace(/[^0-9]/g, '')}${/iPhone|iPad|Mac/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(body)}`; };
const cliBox = lim => { const t = T(), A = (B.cli || []).filter(c => c.status !== '종료' && c.status !== '계약'), f = B.cf || 'today';
  const L = f === 'today' ? A.filter(c => c.next_at && c.next_at <= t) : f === 'match' ? A.filter(c => match(c).length) : f === 'end' ? (B.cli || []).filter(c => c.status === '종료' || c.status === '계약') : A;
  const n = g => g === 'today' ? A.filter(c => c.next_at && c.next_at <= t).length : g === 'match' ? A.filter(c => match(c).length).length : '';
  return `<section class="box bk"><div class="bh"><h3>👥 손님 <small class="note">진행 중 ${A.length}명 · 조건에 맞는 매물노트 매물을 자동으로 찾아요</small></h3><button class="btn sm bkp" data-a="bkCliNew">＋ 손님 등록</button></div>
    <div class="lbcs">${[['today', '오늘 연락'], ['match', '매물 보여줄 것'], ['all', '전체'], ['end', '계약·종료']].map(([k, l]) => `<button class="lbc ${f === k ? 'on' : ''}" data-a="bkCf" data-f="${k}">${l} ${n(k)}</button>`).join('')}</div>
    ${L.slice(0, lim || 500).map(cliRow).join('') || '<p class="empty">해당하는 손님이 없어요</p>'}${lim && L.length > lim ? '<a class="note" href="#bkcli">전체 보기 ›</a>' : ''}</section>`; };
H.ACT.bkCf = el => { B.cf = el.dataset.f; H.render(); };
const cliForm = (c = {kind: '월세'}) => `<form id="bkcf" class="grid" onsubmit="return false">
  <div class="field"><label>손님 이름</label><input class="in" name="name" value="${esc(c.name || '')}"></div><div class="field"><label>연락처</label><input class="in" name="phone" value="${esc(c.phone || '')}"></div>
  <div class="field"><label>구분</label><select class="in" name="kind">${KIND.map(k => `<option ${c.kind === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div><div class="field"><label>원하는 동네 <small>(쉼표로)</small></label><input class="in" name="areas" value="${esc(c.areas || '')}" placeholder="망미동, 수영동"></div>
  <div class="field"><label>매매·전세 금액 이하 <small>(만원)</small></label><input class="in" type="number" name="price_max" value="${c.price_max || ''}"></div><div class="field"><label>평수 이상</label><input class="in" type="number" step="0.5" name="size_min" value="${c.size_min || ''}"></div>
  <div class="field"><label>월세 보증금 이하 <small>(만원)</small></label><input class="in" type="number" name="dep_max" value="${c.dep_max || ''}"></div><div class="field"><label>월세 이하 <small>(만원)</small></label><input class="in" type="number" name="rent_max" value="${c.rent_max || ''}"></div>
  <div class="field"><label>입주 시기</label><input class="in" name="move_in" value="${esc(c.move_in || '')}" placeholder="1월 · 바로"></div><div class="field"><label>다음 연락일</label><input class="in" type="date" name="next_at" value="${c.next_at || T()}"></div>
  <div class="field full"><label>메모</label><input class="in" name="memo" value="${esc(c.memo || '')}" placeholder="예: 반려동물 있음 · 주차 필수"></div></form><p class="note">🔒 화면에는 이름 가운데를 가려서 보여줘요 (김○○)</p>`;
H.ACT.bkCliNew = () => H.open(`<h3>＋ 손님 등록</h3>${cliForm()}${close('<button class="btn" data-a="bkCliSave">저장</button>')}</div>`);
H.ACT.bkCliEdit = el => { const c = (B.cli || []).find(x => String(x.id) === el.dataset.id); if (!c) return;
  H.open(`<h3>👥 ${esc(c.name)} 님</h3>${c.phone ? `<p><a class="btn sm ghost" href="tel:${esc(c.phone)}">📞 ${esc(c.phone)}</a></p>` : ''}${cliForm(c)}${close(`<button class="btn ghost" data-a="bkCliDel" data-id="${c.id}" style="color:#B91C1C;border-color:#FECACA;margin-right:auto">🗑 삭제</button><button class="btn" data-a="bkCliSave" data-id="${c.id}">저장</button>`)}</div>`); };
H.ACT.bkCliSave = async el => { const f = document.getElementById('bkcf'); if (!f.name.value.trim()) return H.toast('손님 이름을 적어주세요');
  const v = {name: f.name.value.trim(), phone: f.phone.value.trim() || null, kind: f.kind.value, areas: f.areas.value.trim() || null, move_in: f.move_in.value.trim() || null, memo: f.memo.value.trim() || null, next_at: f.next_at.value || null};
  ['price_max', 'dep_max', 'rent_max', 'size_min'].forEach(k => v[k] = f[k].value === '' ? null : +f[k].value);
  const {error} = el.dataset.id ? await sb.from('bk_client').update(v).eq('id', +el.dataset.id) : await sb.from('bk_client').insert(Object.assign({added_by: me()}, v));
  if (error) return H.toast(sqlMsg(error)); H.close(); H.toast('저장했어요'); await H.bkLoad(); H.render(); };
H.ACT.bkCliDel = async el => { if (!confirm('이 손님을 지울까요?')) return; const {error} = await sb.from('bk_client').delete().eq('id', +el.dataset.id); if (error) return H.toast(sqlMsg(error)); H.close(); await H.bkLoad(); H.render(); };
H.ACT.bkCliDone = el => { const r = el.dataset.r, n = r === '부재' ? 2 : 7, d = new Date(H.today()); d.setDate(d.getDate() + n);
  up('bk_client', +el.dataset.id, r === '계약' ? {status: '계약', last_at: T(), next_at: null} : {last_at: T(), next_at: H.ymd(d)}, r === '계약' ? '계약됨으로 옮겼어요 · 계약 탭에 등록해 주세요' : `${r} · ${md(H.ymd(d))}에 다시 연락`); };

/* ---------- 📝 계약 일정 ---------- */
const CK = ['등기부등본 확인', '신분증 확인', '특약 정리', '계약서 사본 전달', '잔금 영수증', '중개보수 입금'];
const DT = [['contract_at', '계약'], ['mid_at', '중도금'], ['bal_at', '잔금'], ['fix_at', '확정일자']];
const nextOf = d => DT.filter(([k]) => d[k] && d[k] >= T()).sort((a, b) => d[a[0]].localeCompare(d[b[0]]))[0];
const dealRow = d => { const nx = nextOf(d), ck = d.checks || {};
  return `<div class="bkr"><div class="bkt" data-a="bkDealEdit" data-id="${d.id}" role="button"><b>${esc(d.title)}<span class="bkk k${KIND.indexOf(d.kind)}">${esc(d.kind || '-')}</span></b>${d.status === '완료' ? '<span class="pill p-ok">완료</span>' : nx ? `<span class="pill ${dd(d[nx[0]]) === 'D-day' || /^D-[12]$/.test(dd(d[nx[0]])) ? 'p-bad' : 'p-warn'}">${nx[1]} ${dd(d[nx[0]])}</span>` : ''}</div>
    <div class="bktl">${DT.map(([k, l]) => d[k] ? `<span class="${d[k] < T() ? 'ok' : nx && nx[0] === k ? 'nx' : ''}">${l} ${md(d[k])}${d[k] < T() ? ' ✓' : ''}</span>` : '').join('')}${d.fee ? `<span>중개보수 ${d.fee}만</span>` : ''}</div>
    <div class="bkck">${CK.map(c => `<label><input type="checkbox" data-c="bkCk" data-id="${d.id}" data-k="${c}" ${ck[c] ? 'checked' : ''}> ${c}</label>`).join('')}</div>
    ${H.S.owner && ck['중개보수 입금'] && !d.settled ? `<div class="bkb"><button class="btn sm" data-a="bkSettle" data-id="${d.id}">💰 정산(부동산 계약)에 넣기</button></div>` : ''}</div>`; };
const dealBox = lim => { const A = (B.deal || []).filter(d => B.df === 'done' ? d.status === '완료' : d.status !== '완료')
    .sort((a, b) => ((nextOf(a) || [])[0] ? a[nextOf(a)[0]] : '9999').localeCompare((nextOf(b) || [])[0] ? b[nextOf(b)[0]] : '9999'));
  return `<section class="box bk"><div class="bh"><h3>📝 계약 <small class="note">진행 ${(B.deal || []).filter(d => d.status !== '완료').length}건 · 날짜 하루 전 아침에 알림</small></h3><button class="btn sm bkp" data-a="bkDealNew">＋ 계약 등록</button></div>
    <div class="lbcs"><button class="lbc ${B.df !== 'done' ? 'on' : ''}" data-a="bkDf" data-f="">진행</button><button class="lbc ${B.df === 'done' ? 'on' : ''}" data-a="bkDf" data-f="done">완료</button></div>
    ${A.slice(0, lim || 500).map(dealRow).join('') || '<p class="empty">계약이 없어요</p>'}${lim && A.length > lim ? '<a class="note" href="#bkdeal">전체 보기 ›</a>' : ''}</section>`; };
H.ACT.bkDf = el => { B.df = el.dataset.f; H.render(); };
H.CHANGE.bkCk = el => { const d = (B.deal || []).find(x => String(x.id) === el.dataset.id); if (!d) return; const ck = Object.assign({}, d.checks || {}); ck[el.dataset.k] = el.checked;
  const all = CK.every(c => ck[c]) && (!d.bal_at || d.bal_at <= T()); up('bk_deal', d.id, Object.assign({checks: ck}, all ? {status: '완료'} : {}), all ? '체크 다 했어요 · 완료로 옮겼어요' : null); };
const dealForm = (d = {kind: '월세'}) => { const opts = MM().filter(r => ['진행', '보류', '계약완료'].includes(r.status) || r.id === d.mm_id);
  return `<form id="bkdf" class="grid" onsubmit="return false">
  <div class="field full"><label>매물노트 매물</label><select class="in" name="mm_id"><option value="">(직접 입력)</option>${opts.map(r => `<option value="${esc(r.id)}" ${r.id === d.mm_id ? 'selected' : ''}>${esc(r.id)} · ${esc(mnm(r))} · ${esc(mwon(r))}</option>`).join('')}</select></div>
  <div class="field"><label>계약 이름</label><input class="in" name="title" value="${esc(d.title || '')}" placeholder="비우면 매물 이름으로"></div><div class="field"><label>구분</label><select class="in" name="kind">${KIND.map(k => `<option ${d.kind === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
  ${DT.map(([k, l]) => `<div class="field"><label>${l}</label><input class="in" type="date" name="${k}" value="${d[k] || ''}"></div>`).join('')}
  <div class="field"><label>중개보수 <small>(만원)</small></label><input class="in" type="number" name="fee" value="${d.fee || ''}"></div>
  <div class="field"><label>손님</label><select class="in" name="client_id"><option value="">-</option>${(B.cli || []).map(c => `<option value="${c.id}" ${c.id === d.client_id ? 'selected' : ''}>${esc(mask(c.name))} · ${esc(c.kind || '')}</option>`).join('')}</select></div>
  <div class="field full"><label>메모</label><input class="in" name="memo" value="${esc(d.memo || '')}"></div></form>`; };
H.ACT.bkDealNew = () => H.open(`<h3>＋ 계약 등록</h3>${dealForm()}${close('<button class="btn" data-a="bkDealSave">저장</button>')}</div>`);
H.ACT.bkDealEdit = el => { const d = (B.deal || []).find(x => String(x.id) === el.dataset.id); if (!d) return;
  H.open(`<h3>📝 ${esc(d.title)}</h3>${dealForm(d)}${close(`<button class="btn ghost" data-a="bkDealDel" data-id="${d.id}" style="color:#B91C1C;border-color:#FECACA;margin-right:auto">🗑 삭제</button><button class="btn" data-a="bkDealSave" data-id="${d.id}">저장</button>`)}</div>`); };
H.ACT.bkDealSave = async el => { const f = document.getElementById('bkdf'), r = MM().find(x => String(x.id) === f.mm_id.value);
  const v = {mm_id: f.mm_id.value || null, title: f.title.value.trim() || (r ? `${r.id} · ${mnm(r)}` : ''), kind: f.kind.value, fee: f.fee.value === '' ? null : +f.fee.value, client_id: f.client_id.value ? +f.client_id.value : null, memo: f.memo.value.trim() || null};
  DT.forEach(([k]) => v[k] = f[k].value || null); if (!v.title) return H.toast('매물을 고르거나 계약 이름을 적어주세요');
  const {error} = el.dataset.id ? await sb.from('bk_deal').update(v).eq('id', +el.dataset.id) : await sb.from('bk_deal').insert(Object.assign({added_by: me()}, v));
  if (error) return H.toast(sqlMsg(error)); H.close(); H.toast('저장했어요'); await H.bkLoad(); H.render(); };
H.ACT.bkDealDel = async el => { if (!confirm('이 계약을 지울까요?')) return; const {error} = await sb.from('bk_deal').delete().eq('id', +el.dataset.id); if (error) return H.toast(sqlMsg(error)); H.close(); await H.bkLoad(); H.render(); };
// 대표님: 중개보수 입금 체크된 계약 → 정산용 부동산 계약(deals)으로 한 번에
H.ACT.bkSettle = async el => { const d = (B.deal || []).find(x => String(x.id) === el.dataset.id); if (!d || !H.S.owner) return;
  const st = (H.S.staffAll || H.S.staff || []).find(s => s.name === '조원경');
  const {error} = await sb.from('deals').insert({deal_date: d.contract_at || T(), maemul_id: d.mm_id, title: d.title, deal_kind: d.kind, sides: d.fee ? [{side: '중개보수', amount: d.fee * 10000, paid: true}] : [], agents: st ? [st.id] : [], memo: '중개 도구에서 넣음'});
  if (error) return H.toast('정산에 넣지 못했어요 · ' + (error.message || error)); up('bk_deal', d.id, {settled: true}, '부동산 계약(정산)에 넣었어요 · 금액·배분은 운영 › 부동산 계약에서 확인'); };

/* ---------- 📣 광고 현황 ---------- */
const CH = [['dabang', '다방'], ['blog', '블로그'], ['insta', '인스타'], ['danggn', '당근']], IC = ['❌', '🟡', '✅'];
const adBox = () => { const rows = MM().filter(r => r.status === '진행'), A = Object.fromEntries((B.ad || []).map(a => [a.mm_id, a]));
  const miss = r => { const a = A[r.id] || {}; return !(H.mm && H.mm.hasPh(r)) || CH.some(([k]) => (a[k] || 0) < 2); };
  const L = rows.slice().sort((a, b) => miss(b) - miss(a)), nm = rows.filter(miss).length;
  return `<section class="box bk"><div class="bh"><h3>📣 광고 현황 <small class="note">진행 매물 ${rows.length} · 빠진 곳 있는 매물 ${nm}</small></h3></div>
    ${H.mm && H.mm.err() ? `<p class="note" style="color:#B45309">${esc(H.mm.err())}</p>` : ''}
    <div class="tbl"><table class="bkad"><tr><th>매물</th><th>사진</th>${CH.map(([, l]) => `<th>${l}</th>`).join('')}</tr>
    ${L.map(r => { const a = A[r.id] || {}; return `<tr><td data-a="resOne" data-id="${esc(r.id)}" style="cursor:pointer"><b>${esc(r.id)}</b><br><small>${esc(mnm(r))}</small></td><td>${H.mm && H.mm.hasPh(r) ? '✅' : '❌'}</td>
      ${CH.map(([k]) => `<td><button class="bkic" data-a="bkAd" data-id="${esc(r.id)}" data-k="${k}">${IC[a[k] || 0]}</button></td>`).join('')}</tr>`; }).join('') || '<tr><td colspan="6" class="empty">진행 매물이 없어요</td></tr>'}</table></div>
    <p class="note">칸을 누르면 ❌ → 🟡(올리는 중) → ✅(올림) · 사진은 매물노트 사진 기준으로 자동</p></section>`; };
H.ACT.bkAd = async el => { const id = el.dataset.id, k = el.dataset.k, a = (B.ad || []).find(x => x.mm_id === id) || {mm_id: id}, n = ((a[k] || 0) + 1) % 3;
  el.textContent = IC[n]; const v = Object.assign({mm_id: id, dabang: 0, blog: 0, insta: 0, danggn: 0}, a, {[k]: n, updated_at: new Date().toISOString()});
  const {error} = await sb.from('bk_ad').upsert(v); if (error) return H.toast(sqlMsg(error)); const i = (B.ad || []).findIndex(x => x.mm_id === id); if (i >= 0) B.ad[i] = v; else (B.ad = B.ad || []).push(v); };

/* ---------- ✋ 소장님 요청 · 결재 ---------- */
const RK = [['홍보물', '🎨'], ['사진', '📷'], ['광고비·결재', '💳'], ['기타', '💬']], RK2 = RK.filter(k => k[0] !== '광고비·결재'), RS = {'요청': 'p-warn', '처리 중': 'p-warn', '승인': 'p-ok', '완료': 'p-ok', '반려': 'p-bad'};
const SIGN = '광고비·결재', isSign = r => r.kind === SIGN, OPEN = r => !['완료', '반려', '승인'].includes(r.status) || (!isSign(r) && r.status === '승인');
const reqRow = (r, own) => `<div class="bkr bkq"><div class="bkt"><b>${(RK.find(k => k[0] === r.kind) || ['', '💬'])[1]} ${esc(r.title)}</b><span>${isSign(r) && r.amount ? `<b class="bkamt">${Number(r.amount).toLocaleString()}원</b> ` : ''}<span class="pill ${RS[r.status] || 'p-mute'}">${esc(isSign(r) && r.status === '요청' ? '결재 대기' : r.status)}</span></span></div>
  <small class="note">${[isSign(r) ? '' : r.kind, md(String(r.created_at).slice(0, 10)), r.due ? '희망 ' + md(r.due) : '', r.who].filter(Boolean).map(esc).join(' · ')}${r.body ? '<br>' + esc(r.body) : ''}${r.reply ? `<br>↳ <b>${esc(r.status)} "${esc(r.reply)}"</b>` : ''}</small>
  ${own && OPEN(r) ? `<div class="bkb">${(isSign(r) ? ['승인', '반려'] : ['처리 중', '완료', '반려']).map(x => `<button class="btn sm ${x === '반려' ? 'ghost' : ''}" data-a="bkReqSt" data-id="${r.id}" data-s="${x}">${x}</button>`).join('')}</div>` : ''}</div>`;
const reqBox = lim => { const own = H.S.owner, R = (B.req || []).filter(r => !isSign(r)), A = R.filter(r => B.rf === 'done' ? !OPEN(r) : OPEN(r));
  return `<section class="box bk"><div class="bh"><h3>✋ 소장님 요청 <small class="note">홍보물 · 사진 · 기타${own ? '' : ' · 보내면 대표님 대화방으로 알림'}</small></h3>${own ? '' : '<button class="btn sm bkp" data-a="bkReqNew">＋ 요청하기</button>'}</div>
    <div class="lbcs"><button class="lbc ${B.rf !== 'done' ? 'on' : ''}" data-a="bkRf" data-f="">진행 ${R.filter(OPEN).length}</button><button class="lbc ${B.rf === 'done' ? 'on' : ''}" data-a="bkRf" data-f="done">끝난 것</button></div>
    ${A.slice(0, lim || 500).map(r => reqRow(r, own)).join('') || '<p class="empty">요청이 없어요</p>'}${lim && A.length > lim ? '<a class="note" href="#bkreq">전체 보기 ›</a>' : ''}</section>`; };
const signBox = lim => { const own = H.S.owner, R = (B.req || []).filter(isSign), A = R.filter(r => B.sf === 'done' ? !OPEN(r) : OPEN(r)), ym = T().slice(0, 7);
  const ok = R.filter(r => r.status === '승인' && String(r.updated_at || r.created_at).slice(0, 7) === ym).reduce((n, r) => n + (+r.amount || 0), 0);
  return `<section class="box bk"><div class="bh"><h3>💳 결재 <small class="note">광고비 · 비용 · 금액 있는 것${ok ? ` · 이번 달 승인 ${ok.toLocaleString()}원` : ''}</small></h3>${own ? '' : '<button class="btn sm bkp" data-a="bkSignNew">＋ 결재 올리기</button>'}</div>
    <div class="lbcs"><button class="lbc ${B.sf !== 'done' ? 'on' : ''}" data-a="bkSf" data-f="">대기 ${R.filter(OPEN).length}</button><button class="lbc ${B.sf === 'done' ? 'on' : ''}" data-a="bkSf" data-f="done">처리된 것</button></div>
    ${A.slice(0, lim || 500).map(r => reqRow(r, own)).join('') || '<p class="empty">결재할 게 없어요</p>'}</section>`; };
H.ACT.bkSf = el => { B.sf = el.dataset.f; H.render(); };
H.ACT.bkSignNew = () => H.open(`<form id="bkrf" onsubmit="return false"><h3>＋ 결재 올리기</h3><input type="hidden" name="kind" value="${SIGN}">
  <div class="field"><label>무엇을</label><input class="in" name="title" maxlength="60" placeholder="예: 다방 프리미엄 광고 1개월"></div>
  <div class="grid"><div class="field"><label>금액 (원)</label><input class="in" type="number" name="amount"></div><div class="field"><label>희망 날짜</label><input class="in" type="date" name="due"></div></div>
  <div class="field"><label>자세히 (선택)</label><textarea class="in" name="body" rows="2"></textarea></div></form>${close('<button class="btn" data-a="bkReqSave">올리기</button>')}</div>`);
H.ACT.bkRf = el => { B.rf = el.dataset.f; H.render(); };
H.ACT.bkReqNew = () => H.open(`<form id="bkrf" onsubmit="return false"><h3>＋ 요청하기</h3><div class="field"><label>종류</label><div class="bkkind">${RK2.map(([k, i], n) => `<label><input type="radio" name="kind" value="${k}" ${n ? '' : 'checked'}><span>${i} ${k}</span></label>`).join('')}</div></div>
  <div class="field"><label>무엇을</label><input class="in" name="title" maxlength="60" placeholder="예: 2611-광007 상가 홍보물 만들어 주세요"></div>
  <div class="field"><label>자세히 (선택)</label><textarea class="in" name="body" rows="2"></textarea></div>
  <div class="field"><label>희망 날짜 (선택)</label><input class="in" type="date" name="due"></div></form>${close('<button class="btn" data-a="bkReqSave">보내기</button>')}</div>`);
H.ACT.bkReqSave = async () => { const f = document.getElementById('bkrf'); if (!f.title.value.trim()) return H.toast('무엇을 요청할지 적어주세요'); if (f.kind.value === '광고비·결재' && !f.amount.value) return H.toast('결재 금액을 적어주세요');
  const {error} = await sb.from('bk_req').insert({kind: f.kind.value, title: f.title.value.trim(), body: f.body.value.trim() || null, amount: !f.amount || f.amount.value === '' ? null : +f.amount.value, due: f.due.value || null, who: H.S.owner ? '대표' : H.S.name});
  if (error) return H.toast(sqlMsg(error)); H.close(); H.toast('대표님께 보냈어요'); await H.bkLoad(); H.render(); };
H.ACT.bkReqSt = el => { const s = el.dataset.s, rp = ['반려', '승인'].includes(s) ? prompt(`${s} · 한 줄 남길 말 (선택)`) : null;
  up('bk_req', +el.dataset.id, Object.assign({status: s, updated_at: new Date().toISOString()}, rp ? {reply: rp} : {}), `${s}로 바꿨어요`); };

/* ---------- 화면 ---------- */
H.bk = {cliBox, dealBox, adBox, reqBox, signBox, sqlBox, todayN: () => (B.cli || []).filter(c => c.status === '진행' && c.next_at && c.next_at <= T()).length,
  dealSoon: () => (B.deal || []).filter(d => d.status !== '완료' && nextOf(d)).length, reqOpen: () => (B.req || []).filter(r => ['요청', '처리 중'].includes(r.status)).length};
H.view('bkcli', {label:'손님', async load(){ await H.bkLoad(); }, render(){ return sqlBox() + cliBox(0); }});
H.view('bkdeal', {label:'계약', async load(){ await H.bkLoad(); }, render(){ return sqlBox() + dealBox(0); }});
H.view('bkad', {label:'광고 현황', async load(){ await H.bkLoad(); }, render(){ return sqlBox() + adBox(); }});
// 1218 대표님 본사 홈 맨 위 — 🗝️ 소장님이 기다려요 (결재는 바로 승인·반려, 요청은 보기)
H.bk.wkBanner = () => { if (!H.S.owner) return ''; const R = (B.req || []).filter(r => /원경/.test(r.who || '') && (isSign(r) ? ['요청', '처리 중'].includes(r.status) : ['요청', '처리 중'].includes(r.status)));
  if (!R.length) return ''; const ym = T().slice(0, 7);
  const ok = (B.req || []).filter(r => isSign(r) && r.status === '승인' && String(r.updated_at || r.created_at).slice(0, 7) === ym).reduce((n, r) => n + (+r.amount || 0), 0);
  const dt = s => { const d = new Date(s); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const L = R.sort((a, b) => (isSign(b) - isSign(a)) || String(a.created_at).localeCompare(String(b.created_at)));
  return `<section class="wkb"><div class="h"><b>🗝️ 소장님이 기다려요</b><span>${R.length}건</span></div>${L.slice(0, 5).map(r => `<div class="wkr"><span class="tg ${isSign(r) ? 's' : 'r'}">${isSign(r) ? '결재' : '요청'}</span><div class="t"><b>${esc(r.title)}${r.amount ? ' ' + (+r.amount).toLocaleString() + '원' : ''}</b><small>${dt(r.created_at)}${r.due ? ' · 희망 ' + esc(r.due.slice(5).replace('-', '/')) : ''}${isSign(r) && ok ? ' · 이번 달 승인 ' + ok.toLocaleString() + '원' : ''}</small></div>${isSign(r)
    ? `<button class="bt ok" data-a="bkReqSt" data-s="승인" data-id="${r.id}">승인</button><button class="bt no" data-a="bkReqSt" data-s="반려" data-id="${r.id}">반려</button>`
    : `<a class="bt go" href="#bkreq">보기</a>`}</div>`).join('')}<a class="more" href="#bkreq">원경 레이블 › 요청·결재 전체${R.length > 5 ? ` (${R.length}건)` : ''} →</a></section>`; };
H.view('bkreq', {label:'소장님 요청', async load(){ await H.bkLoad(); }, render(){ return sqlBox() + `<div class="wlg">${reqBox(0)}${signBox(0)}</div>`; }});
})(window.HQ);
