/* 1212 리츠종합클린 › 건물관리 — 정기관리 계약관리 + 월 정산 (원경 소장님 담당 · 대표 같이)
   흐름: 원경 수집 → 하진 영업(정기관리) → 계약 → 여기 · 세금계산서는 홈택스에서 발행하고 여기는 '했다' 기록만 */
(function(H){
const {esc, sb} = H, won = n => Number(n || 0).toLocaleString();
const M = H.S.bm = H.S.bm || {};
const T = () => H.ymd(H.today()), md = d => d ? `${+String(d).slice(5,7)}/${+String(d).slice(8,10)}` : '';
const ymOf = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
const addM = (ym, n) => { const [y, m] = ym.split('-').map(Number); return ymOf(new Date(y, m - 1 + n, 1)); };
const dleft = d => Math.round((new Date(d) - new Date(T())) / 864e5);
const sqlMsg = e => /bm_/.test(String(e && (e.message || e))) ? '건물관리 SQL(update_bldmgr.sql)을 먼저 넣어주세요' : '저장 실패 · ' + ((e && e.message) || e);
const me = () => H.S.owner ? '대표' : String(H.S.name || '').slice(-2);
const active = () => (M.c || []).filter(c => c.status !== '종료');

H.bmLoad = async () => { M.ym = M.ym || ymOf(H.today());
  const [c, b] = await Promise.all([sb.from('bm_contract').select('*').order('name'), sb.from('bm_bill').select('*').eq('ym', M.ym)]);
  M.err = c.error || b.error || null; M.c = c.data || []; M.b = b.data || [];
  // 이번 달·지난달: 계약대로 청구 줄 자동 생성
  if (!M.err && M.ym <= ymOf(H.today())) { const need = active().filter(x => x.price && (!x.start_at || x.start_at.slice(0, 7) <= M.ym) && (!x.end_at || x.end_at.slice(0, 7) >= M.ym) && !M.b.some(y => y.contract_id === x.id));
    if (need.length) { const r = await sb.from('bm_bill').upsert(need.map(x => ({contract_id: x.id, ym: M.ym, amount: x.price})), {onConflict: 'contract_id,ym', ignoreDuplicates: true}).select(); if (!r.error) M.b = M.b.concat(r.data || []); } }
  // 인건비: 그 달 현장 중 이름에 job_key(없으면 건물명)가 들어간 현장의 직원 지급액
  M.labor = {}; const keys = active().map(x => [x.id, (x.job_key || x.name || '').trim()]).filter(x => x[1]);
  if (keys.length) { const [y, m] = M.ym.split('-').map(Number);
    const jobs = await H.q(sb.from('jobs').select('id,title,status,job_date,helpers,assignments(*)').gte('job_date', M.ym + '-01').lte('job_date', H.ymd(new Date(y, m, 0)))).then(H.payMerge || (x => x)).catch(() => []);
    (jobs || []).filter(j => j.status !== 'cancelled' && j.status !== 'quote').forEach(j => { const k = keys.find(([, w]) => String(j.title || '').includes(w)); if (!k) return;
      let g = 0; (j.assignments || []).filter(a => a.status === 'approved').forEach(a => { const s = H.P ? H.P(a.staff_id) : null; g += (s && H.payBase ? H.payBase(s, a) : (+a.pay_amount || 0)) + (+a.extra_amount || 0); });
      (H.helpers ? H.helpers(j) : []).forEach(x => g += (+x.pay || 0) + (+x.extra || 0)); M.labor[k[0]] = (M.labor[k[0]] || 0) + g; }); } };

const bill = id => (M.b || []).find(b => b.contract_id === id);
const late = (c, b) => { if (!b || b.paid_at) return false; const [y, m] = M.ym.split('-').map(Number), last = new Date(y, m, 0).getDate(), d = c.bill_day ? Math.min(c.bill_day, last) : last; return dleft(H.ymd(new Date(y, m - 1, d))) < -7; };
H.bmSum = () => { const A = active(), bs = A.map(c => bill(c.id)).filter(Boolean), tot = bs.reduce((n, b) => n + (+b.amount || 0), 0), paid = bs.filter(b => b.paid_at).reduce((n, b) => n + (+b.amount || 0), 0);
  return {n: A.length, tot, paid, miss: tot - paid, exp: A.filter(c => c.end_at && dleft(c.end_at) <= 60).length}; };
const kpis = () => { const S = H.bmSum();
  return `<div class="bmk"><div><span>관리 중 건물</span><b>${S.n}</b></div><div><span>${+M.ym.slice(5)}월 청구</span><b>${won(S.tot)}</b></div><div><span>입금 완료</span><b>${won(S.paid)}</b></div><div class="${S.miss ? 'r' : ''}"><span>미수</span><b>${won(S.miss)}</b></div><div class="${S.exp ? 'w' : ''}"><span>만료 60일 이내</span><b>${S.exp}곳</b></div></div>`; };
const card = c => { const n = c.end_at ? dleft(c.end_at) : null;
  return `<div class="bmc" data-a="bmEdit" data-id="${c.id}" role="button"><div class="t"><b>${esc(c.name)}${c.owner_by ? `<span class="sdwho ${c.owner_by === '대표' ? 'ld' : 'wk'}">${esc(c.owner_by)}</span>` : ''}</b>${c.status === '종료' ? '<span class="pill p-mute">종료</span>' : n == null ? '' : n < 0 ? '<span class="pill p-bad">만료 지남</span>' : n <= 60 ? `<span class="pill p-bad">만료 D-${n}</span>` : `<span class="pill p-mute">~${esc(c.end_at.slice(0, 7))}</span>`}</div>
    <small>${[c.scope, c.visits, c.price ? '월 ' + won(c.price) + '원' : '', c.bill_day != null && c.bill_day !== '' ? (c.bill_day ? `매월 ${c.bill_day}일 청구` : '매월 말일 청구') : ''].filter(Boolean).map(esc).join(' · ')}</small>
    <small>${[c.start_at || c.end_at ? `계약 ${c.start_at || '?'} ~ ${c.end_at || '?'}` : '', [c.mgr_type, c.contact].filter(Boolean).join(' ')].filter(Boolean).map(esc).join(' · ')}</small></div>`; };
const conBox = () => { const A = (M.c || []).filter(c => M.cf === 'end' ? c.status === '종료' : c.status !== '종료');
  return `<section class="box"><div class="bh"><h3>🏢 관리 계약 <small class="note">${active().length}곳 · 만료 60일 전 재계약 알림</small></h3><button class="btn sm" data-a="bmNew">＋ 계약 등록</button></div>
    <div class="lbcs"><button class="lbc ${M.cf !== 'end' ? 'on' : ''}" data-a="bmCf" data-f="">진행</button><button class="lbc ${M.cf === 'end' ? 'on' : ''}" data-a="bmCf" data-f="end">종료</button></div>
    ${A.map(card).join('') || '<p class="empty">아직 관리 계약이 없어요 · ＋ 계약 등록 (하진 영업 DB의 정기관리 건물에서도 넘겨올 수 있어요)</p>'}</section>`; };
const payBox = () => { const A = active().filter(c => bill(c.id)), tot = k => A.reduce((n, c) => n + (k === 'amt' ? +(bill(c.id).amount || 0) : k === 'lab' ? (M.labor[c.id] || 0) : (+(bill(c.id).amount || 0) - (M.labor[c.id] || 0))), 0);
  return `<section class="box"><div class="bh"><h3>💰 ${+M.ym.slice(5)}월 정산 <span class="bmnav"><button class="btn ghost sm" data-a="bmMon" data-n="-1">‹</button><button class="btn ghost sm" data-a="bmMon" data-n="1">›</button></span></h3><button class="btn sm ghost" data-a="bmCsv">⬇ 엑셀</button></div>
    <div class="tbl"><table class="bmt"><tr><th>건물</th><th class="num">청구</th><th>계산서</th><th>입금</th><th class="num">인건비</th><th class="num">남는 돈</th></tr>
    ${A.map(c => { const b = bill(c.id), lab = M.labor[c.id] || 0;
      return `<tr><td><b>${esc(c.name)}</b></td><td class="num"><button class="lk" data-a="bmAmt" data-id="${b.id}">${won(b.amount)}</button></td>
        <td>${b.issued_at ? `<button class="pill p-ok" data-a="bmMark" data-id="${b.id}" data-k="issued_at">발행 ${md(b.issued_at)}</button>` : `<button class="pill p-warn" data-a="bmMark" data-id="${b.id}" data-k="issued_at">발행 전</button>`}</td>
        <td>${b.paid_at ? `<button class="pill p-ok" data-a="bmMark" data-id="${b.id}" data-k="paid_at">${md(b.paid_at)} ✓</button>` : `<button class="pill ${late(c, b) ? 'p-bad' : 'p-mute'}" data-a="bmMark" data-id="${b.id}" data-k="paid_at">${late(c, b) ? '미입금' : '입금 전'}</button>`}</td>
        <td class="num">${lab ? won(lab) : '-'}</td><td class="num">${won((+b.amount || 0) - lab)}</td></tr>`; }).join('') || '<tr><td colspan="6" class="empty">이 달 청구가 없어요</td></tr>'}
    ${A.length ? `<tr class="bmsum"><td>합계</td><td class="num">${won(tot('amt'))}</td><td></td><td></td><td class="num">${won(tot('lab'))}</td><td class="num">${won(tot('net'))}</td></tr>` : ''}</table></div>
    <p class="note">매달 계약대로 청구 줄이 자동으로 생겨요 · [발행 전]·[입금 전]을 누르면 오늘 날짜로 체크 (다시 누르면 취소) · 세금계산서 발행은 홈택스에서<br>인건비 = 그 달 일정판 현장 중 이름에 건물명(또는 '현장 이름 키워드')이 들어간 현장의 직원 지급액</p></section>`; };
H.ACT.bmCf = el => { M.cf = el.dataset.f; H.render(); };
H.ACT.bmMon = async el => { M.ym = addM(M.ym, +el.dataset.n); await H.bmLoad(); H.render(); };
H.ACT.bmMark = async el => { const b = (M.b || []).find(x => String(x.id) === el.dataset.id), k = el.dataset.k; if (!b) return;
  const v = {[k]: b[k] ? null : T()}; const {error} = await sb.from('bm_bill').update(v).eq('id', b.id); if (error) return H.toast(sqlMsg(error)); Object.assign(b, v); H.render(); };
H.ACT.bmAmt = async el => { const b = (M.b || []).find(x => String(x.id) === el.dataset.id); if (!b) return; const v = prompt('이 달 청구 금액 (원)', b.amount || ''); if (v == null) return;
  const {error} = await sb.from('bm_bill').update({amount: +String(v).replace(/[^0-9]/g, '') || 0}).eq('id', b.id); if (error) return H.toast(sqlMsg(error)); await H.bmLoad(); H.render(); };
H.ACT.bmCsv = () => { const rows = [['건물', '청구', '계산서 발행', '입금', '인건비', '남는 돈'], ...active().filter(c => bill(c.id)).map(c => { const b = bill(c.id), l = M.labor[c.id] || 0; return [c.name, b.amount || 0, b.issued_at || '', b.paid_at || '', l, (+b.amount || 0) - l]; })];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.join(',')).join('\n')], {type: 'text/csv'})); a.download = `건물관리_${M.ym}.csv`; document.body.appendChild(a); a.click(); a.remove(); };
const form = (c = {}) => `<form id="bmf" class="grid" onsubmit="return false">
  <div class="field"><label>건물명</label><input class="in" name="name" value="${esc(c.name || '')}"></div><div class="field"><label>주소</label><input class="in" name="addr" value="${esc(c.addr || '')}"></div>
  <div class="field"><label>범위</label><input class="in" name="scope" value="${esc(c.scope || '')}" placeholder="공용부 계단·복도"></div><div class="field"><label>횟수</label><input class="in" name="visits" value="${esc(c.visits || '')}" placeholder="주 3회"></div>
  <div class="field"><label>월 단가 <small>(원)</small></label><input class="in" type="number" name="price" value="${c.price || ''}"></div><div class="field"><label>청구일 <small>(0 = 말일)</small></label><input class="in" type="number" name="bill_day" min="0" max="31" value="${c.bill_day ?? ''}"></div>
  <div class="field"><label>계약 시작</label><input class="in" type="date" name="start_at" value="${c.start_at || ''}"></div><div class="field"><label>계약 만료</label><input class="in" type="date" name="end_at" value="${c.end_at || ''}"></div>
  <div class="field"><label>관리 주체</label><input class="in" name="mgr_type" value="${esc(c.mgr_type || '')}" placeholder="관리단 · 관리업체 · 건물주"></div><div class="field"><label>담당자</label><input class="in" name="contact" value="${esc(c.contact || '')}"></div>
  <div class="field"><label>연락처</label><input class="in" name="phone" value="${esc(c.phone || '')}"></div><div class="field"><label>현장 이름 키워드 <small>(인건비용)</small></label><input class="in" name="job_key" value="${esc(c.job_key || '')}" placeholder="비우면 건물명"></div>
  <div class="field"><label>담당</label><select class="in" name="owner_by">${['원경', '대표'].map(x => `<option ${(c.owner_by || '원경') === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
  <div class="field"><label>상태</label><select class="in" name="status">${['진행', '종료'].map(x => `<option ${(c.status || '진행') === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
  <div class="field full"><label>메모 <small>(특약 · 계약서 위치)</small></label><input class="in" name="memo" value="${esc(c.memo || '')}"></div></form>`;
const acts = (c, id) => `<div class="sacts">${id ? `<button class="btn ghost" data-a="bmDel" data-id="${id}" style="color:#B91C1C;border-color:#FECACA;margin-right:auto">🗑 삭제</button>` : ''}<button class="btn ghost" data-a="close">닫기</button><button class="btn" data-a="bmSave" ${id ? `data-id="${id}"` : ''}${c && c.sales_id ? ` data-sales="${c.sales_id}"` : ''}>저장</button></div>`;
H.ACT.bmNew = () => H.open(`<h3>＋ 관리 계약 등록</h3>${form()}${acts()}`);
H.ACT.bmEdit = el => { const c = (M.c || []).find(x => String(x.id) === el.dataset.id); if (!c) return; H.open(`<h3>🏢 ${esc(c.name)}</h3>${c.phone ? `<p><a class="btn sm ghost" href="tel:${esc(c.phone)}">📞 ${esc(c.phone)}</a></p>` : ''}${form(c)}${acts(c, c.id)}`); };
// 하진 영업 DB(정기관리) → 건물관리로
H.ACT.bmFromSales = el => { const r = ((H.S.lb || {}).sd || []).find(x => String(x.id) === el.dataset.id); if (!r) return;
  const c = {name: r.name, addr: r.addr, contact: r.contact, phone: r.phone, visits: r.visits, price: r.price ? r.price * 10000 : null, end_at: r.expire_at, sales_id: r.id};
  H.open(`<h3>🏢 건물관리로 등록 · ${esc(r.name)}</h3><p class="note">영업 DB 내용을 옮겨왔어요 · 계약 시작·만료·청구일만 확인해 주세요</p>${form(c)}${acts(c)}`); };
H.ACT.bmSave = async el => { const f = document.getElementById('bmf'); if (!f.name.value.trim()) return H.toast('건물명을 적어주세요');
  const v = {}; ['name', 'addr', 'scope', 'visits', 'mgr_type', 'contact', 'phone', 'job_key', 'owner_by', 'status', 'memo'].forEach(k => v[k] = f[k].value.trim() || null);
  v.price = f.price.value === '' ? null : +f.price.value; v.bill_day = f.bill_day.value === '' ? null : +f.bill_day.value; v.start_at = f.start_at.value || null; v.end_at = f.end_at.value || null;
  if (el.dataset.sales) v.sales_id = +el.dataset.sales;
  const {error} = el.dataset.id ? await sb.from('bm_contract').update(v).eq('id', +el.dataset.id) : await sb.from('bm_contract').insert(v);
  if (error) return H.toast(sqlMsg(error));
  if (el.dataset.sales) await sb.from('sales_db').update({result: '✍️ 계약 · 건물관리 등록', next_at: null, updated_at: new Date().toISOString()}).eq('id', +el.dataset.sales);
  H.close(); H.toast('저장했어요'); await H.bmLoad(); H.render(); };
H.ACT.bmDel = async el => { if (!confirm('이 계약을 지울까요? 청구 기록도 같이 지워져요.')) return; const {error} = await sb.from('bm_contract').delete().eq('id', +el.dataset.id); if (error) return H.toast(sqlMsg(error)); H.close(); await H.bmLoad(); H.render(); };

H.view('bldmgr', {label:'건물관리', async load(){ await H.bmLoad(); },
  render(){ return `<div class="bmflow">🏢 원경 레이블 수집 → 📞 하진 레이블 영업 → ✍️ 계약 → <b>건물관리 (계약관리·정산 · 원경 소장님 담당)</b></div>`
    + (M.err ? `<section class="box"><div class="banner warn"><b>건물관리를 쓰려면 SQL이 필요해요</b> — update_bldmgr.sql을 한 번 실행해 주세요.</div></section>` : '')
    + kpis() + `<div class="bmg">${conBox()}${payBox()}</div>`; }});
})(window.HQ);
