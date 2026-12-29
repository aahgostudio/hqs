/* 🏷 아고셀렉트 — 상품 셀렉트 → 주문(오프라인 납품 · 온라인) → 거래처 (v48, 대표님 전용)
   1229 시안 v4 OK · 지금은 SELECT 01 타일만 · 가격은 박스당 · 공급가·납품가는 대표님만 */
(function(H){
const {esc, sb} = H, won = H.won;
const num = v => +v || 0;
const STAGES = ['문의','견적','발주','배송','수금','완료'];
const CH = ['오프라인','스토어','홈페이지'];
const CST = ['연락 예정','미팅','거래중','보류'];
const PST = ['준비','판매중','중지'];
const PROOF = ['세금계산서','현금영수증','카드','없음'];
const CHK = [['seen','실물 확인'],['used','현장 시공 확인'],['compared','가격 비교']];
const S = H.S;
const P = id => (S.agP||[]).find(x => x.id == id), O = id => (S.agO||[]).find(x => x.id == id), C = id => (S.agC||[]).find(x => x.id == id);
const purl = p => `${H.C.SUPABASE_URL}/storage/v1/object/public/select/${p.path}`;
const thumb = p => { const f = (p.photos||[])[0];
  return f ? `<span class="sl-th"><img src="${esc(purl(f))}" alt="" loading="lazy"></span>` : `<span class="sl-th sl-th0"><svg class="i"><use href="#i-cam"/></svg></span>`; };
// 주문 계산: 매출 = 품목 합 + 받은 배송비, 원가 = 공급가 합 + 낸 배송비
H.agCalc = o => { const it = o.items || [];
  const sale = it.reduce((a, x) => a + num(x.box) * num(x.price), 0) + num(o.ship_fee);
  const cost = it.reduce((a, x) => a + num(x.box) * num(x.cost), 0) + num(o.ship_cost);
  const box = it.reduce((a, x) => a + num(x.box), 0);
  return {sale, cost, margin: sale - cost, rate: sale ? (sale - cost) / sale : null, box, due: Math.max(0, sale - num(o.paid))}; };
const pct = r => r == null ? '-' : (r * 100).toFixed(1) + '%';
const who = o => o.client_id && C(o.client_id) ? C(o.client_id).name : (o.client_name || '고객');
const chTag = c => c === '오프라인' ? '<span class="ag-src off">오프라인</span>' : `<span class="ag-src on">온라인·${esc(c)}</span>`;
const stCls = s => ({'문의':'q','견적':'q','발주':'o','배송':'d','수금':'m','완료':'ok'})[s] || 'q';
const cCls = s => ({'거래중':'ok','미팅':'o','연락 예정':'q','보류':'x'})[s] || 'q';

H.view('agosel', {label:'아고셀렉트', owner:true,
  async load(){
    if (S.schemaV < 48) return;
    const [p, o, c] = await Promise.all([
      H.q(sb.from('ago_products').select('*').order('created_at', {ascending:false})),
      H.q(sb.from('ago_orders').select('*').order('created_at', {ascending:false})),
      H.q(sb.from('ago_clients').select('*').order('created_at', {ascending:false}))]);
    S.agP = p || []; S.agO = o || []; S.agC = c || [];
  },
  render(){
    if (S.schemaV < 48) return `<section class="box"><div class="bh"><h3>아고셀렉트 시작하기 (서버 업데이트 한 번)</h3></div>
      <p class="note" style="line-height:1.7">1. [SQL 복사] → 2. Supabase SQL Editor에 붙여넣고 Run → 3. '업데이트 완료 (v48)'가 보이면 새로고침</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn" data-a="agSql">SQL 복사</button><a class="btn ghost" href="https://supabase.com/dashboard/project/ldvknvmsnpbporxhnsli/sql/new" target="_blank" rel="noopener">SQL Editor 열기</a></div></section>`;
    const tab = S.agTab || '상품';
    const ym = H.ymd(H.today()).slice(0, 7), m = new Date().getMonth() + 1;
    const mo = (S.agO||[]).filter(o => (o.created_at||'').slice(0, 7) === ym);
    const sum = mo.reduce((a, o) => { const c = H.agCalc(o); a.sale += c.sale; a.margin += c.margin; return a; }, {sale:0, margin:0});
    const due = (S.agO||[]).filter(o => o.stage !== '완료' && ['배송','수금'].includes(o.stage)).reduce((a, o) => a + H.agCalc(o).due, 0);
    return `<div class="sl ag">
      <section class="sl-hero">
        <div class="sl-hr"><span>${m}월 아고셀렉트 마진 (지금까지)</span><b class="sl-badge">SELECT 01 · 타일</b></div>
        <div class="sl-big">${won(sum.margin)}원</div>
        <div class="sl-g3"><div><small>매출</small><b>${won(sum.sale)}</b></div><div><small>마진율</small><b style="color:#C8F04C">${pct(sum.sale ? sum.margin / sum.sale : null)}</b></div><div><small>미수금</small><b>${won(due)}</b></div></div>
        <small class="sl-foot">이번 달 들어온 주문 기준 · 운영 참고용, 신고 숫자는 세무사 기준</small>
      </section>
      <div class="ag-seg">${['상품','주문','거래처'].map(t => `<button class="${tab === t ? 'on' : ''}" data-a="agTab" data-t="${t}">${t}</button>`).join('')}</div>
      ${tab === '상품' ? prodList() : tab === '주문' ? orderList() : clientList()}
    </div>`;
  }
});

/* ---------- 상품 ---------- */
function prodList(){
  const all = S.agP || [];
  return `<div class="sl-list">${all.map(p => `<button class="sl-it" data-a="agPOpen" data-id="${p.id}">${thumb(p)}<span class="sl-tx">
      <span class="sl-t1"><b>${p.pick ? '<i class="ag-pick">PICK</i>' : ''}${esc(p.name)}</b><span class="sl-st ${p.status === '판매중' ? 'sl-on' : p.status === '준비' ? 'sl-new' : ''}">${esc(p.status)}</span></span>
      <small>박스당${p.spec ? ' · ' + esc(p.spec) : ''}${p.per_box ? ' · ' + p.per_box + '장' : ''}${p.m2_box ? ' · ' + p.m2_box + '㎡' : ''}</small>
      <small class="ag-pp"><span>공급 <b>${won(p.cost)}</b></span><span>납품 <b>${won(p.b2b_price)}</b></span><span>소비자 <b>${won(p.price)}</b></span></small>
      ${p.why ? `<small class="ag-why">✓ 셀렉트 이유 · ${esc(p.why)}</small>` : '<small class="ag-why w">셀렉트 이유를 적어 주세요</small>'}
      <span class="ag-chs"><i class="${p.web ? 'on' : ''}">홈페이지${p.web ? '' : ' 대기'}</i><i class="${p.store_url ? 'on' : ''}">스마트스토어${p.store_url ? '' : ' 대기'}</i></span>
    </span></button>`).join('') || '<p class="empty">아직 셀렉트한 상품이 없어요 · 아래 [상품 셀렉트]로 시작해요</p>'}</div>
    <button class="sl-fab" data-a="agPNew"><svg class="i"><use href="#i-plus"/></svg>상품 셀렉트</button>`;
}
const pForm = (p, isNew) => `<form data-f="agPSave"><h3>${isNew ? '상품 셀렉트 · SELECT 01 타일' : '수정 · ' + esc(p.code || '')}</h3>
  <input type="hidden" name="id" value="${p.id || ''}">
  <div class="fg">
    <div class="field full"><label>상품명</label><input name="name" value="${esc(p.name || '')}" placeholder="예) 포세린 600×600 무광 그레이" required></div>
    <div class="field"><label>규격</label><input name="spec" value="${esc(p.spec || '')}" placeholder="600×600 · 9mm"></div>
    <div class="field"><label>1박스 장수</label><input name="per_box" inputmode="decimal" value="${p.per_box ?? ''}"></div>
    <div class="field"><label>1박스 ㎡</label><input name="m2_box" inputmode="decimal" value="${p.m2_box ?? ''}"></div>
    <div class="field"><label>공급처 (내부용)</label><input name="supplier" value="${esc(p.supplier || '')}"></div>
    <div class="field"><label>박스당 공급가</label><input name="cost" inputmode="numeric" value="${p.cost ?? ''}" data-c="agPPrev"></div>
    <div class="field"><label>박스당 납품가 (업체)</label><input name="b2b_price" inputmode="numeric" value="${p.b2b_price ?? ''}" data-c="agPPrev"></div>
    <div class="field"><label>박스당 소비자가</label><input name="price" inputmode="numeric" value="${p.price ?? ''}" data-c="agPPrev"></div>
    <div class="field"><label>상태</label><select name="status">${PST.map(s => `<option ${p.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="field full"><label>왜 골랐냐면 (셀렉트 이유)</label><textarea name="why" rows="2" placeholder="예) 무광이라 얼룩이 잘 안 보이고 덜 미끄러워 상가 바닥에도 씀">${esc(p.why || '')}</textarea></div>
    <div class="field full"><label>셀렉트 기준 (실제로 한 것만 체크)</label><div class="chips">${CHK.map(([k, l]) => `<label><input type="checkbox" name="chk_${k}" ${(p.checks||{})[k] ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
    <div class="field full"><label>표시</label><div class="chips"><label><input type="checkbox" name="pick" ${p.pick ? 'checked' : ''}><span>AAHGO PICK</span></label><label><input type="checkbox" name="web" ${p.web ? 'checked' : ''}><span>홈페이지에 올림</span></label></div></div>
    <div class="field full"><label>스마트스토어 상품 주소</label><input name="store_url" value="${esc(p.store_url || '')}" placeholder="등록하면 붙여 넣기"></div>
    <div class="field full"><label>사진 (여러 장)</label><input type="file" name="files" accept="image/*" multiple>${(p.photos||[]).length ? `<div class="hint">지금 ${p.photos.length}장 · 새로 고르면 뒤에 붙어요</div>` : ''}</div>
    <div class="field full"><label>메모</label><input name="memo" value="${esc(p.memo || '')}"></div>
  </div>
  <div class="sl-prev" id="agPPrev">${pPrev(p)}</div>
  ${H.sacts(isNew ? '셀렉트' : '저장')}</form>`;
function pPrev(p){ const c = num(p.cost); if (!c || !(num(p.b2b_price) || num(p.price))) return '<span>공급가와 판매가를 넣으면 박스당 마진이 보여요</span>';
  const m = v => num(v) ? `${won(num(v) - c)} (${pct((num(v) - c) / num(v))})` : '-';
  return `<span>박스당 마진</span><b style="font-size:14px">납품 ${m(p.b2b_price)} · 소비자 ${m(p.price)}</b>`; }
H.CHANGE.agPPrev = el => { const f = el.form, g = n => H.nnum(f[n].value); document.getElementById('agPPrev').innerHTML = pPrev({cost: g('cost'), b2b_price: g('b2b_price'), price: g('price')}); };
H.ACT.agPNew = () => H.open(pForm({}, true), true);
H.ACT.agPEdit = el => { const p = P(el.dataset.id); if (p) H.open(pForm(p, false), true); };
const shrink = async file => { try { const bmp = await createImageBitmap(file, {imageOrientation:'from-image'}); const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width*s); c.height = Math.round(bmp.height*s); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85)); } catch(_) { return file; } };
H.FORM.agPSave = async v => {
  const id = H.nnum(v.get('id')), old = id ? P(id) : {};
  const photos = [...(old.photos || [])], files = v.getAll('files').filter(f => f && f.size);
  if (files.length) { H.toast(`사진 ${files.length}장 올리는 중…`);
    for (let i = 0; i < files.length; i++) { const b = await shrink(files[i]); const path = `ago/${H.ymd(H.today()).slice(0,7)}/${Date.now()}_${i}.jpg`;
      const r = await sb.storage.from('select').upload(path, b, {contentType:'image/jpeg', cacheControl:'31536000'});
      if (r.error) return H.toast('사진 올리기 실패 · ' + r.error.message);
      photos.push({path}); } }
  const t = k => H.nn((v.get(k) || '').trim());
  const row = {name: String(v.get('name')).trim(), spec: t('spec'), per_box: H.nnum(v.get('per_box')), m2_box: H.nnum(v.get('m2_box')), supplier: t('supplier'),
    cost: H.nnum(v.get('cost')), b2b_price: H.nnum(v.get('b2b_price')), price: H.nnum(v.get('price')), status: v.get('status') || '준비',
    why: t('why'), checks: Object.fromEntries(CHK.map(([k]) => [k, !!v.get('chk_' + k)])), pick: !!v.get('pick'), web: !!v.get('web'),
    store_url: t('store_url'), memo: t('memo'), photos, updated_at: new Date().toISOString()};
  if (!id) row.code = 'S01-' + String((S.agP||[]).length + 1).padStart(3, '0');
  await H.q(id ? sb.from('ago_products').update(row).eq('id', id) : sb.from('ago_products').insert(row));
  H.close(); H.toast(id ? '저장했어요' : `셀렉트했어요 · ${row.code}`); H._dirty = Date.now(); H.render(); };
H.ACT.agPOpen = el => { const p = P(el.dataset.id); if (!p) return; const ck = p.checks || {};
  const r = (a, b) => `<div class="sl-r"><span>${a}</span><span>${b}</span></div>`;
  const mg = v => num(v) && num(p.cost) ? `${won(num(v) - num(p.cost))}원 (${pct((num(v) - num(p.cost)) / num(v))})` : '-';
  H.open(`<div class="sl-det"><h3 style="margin-bottom:2px">${p.pick ? '<i class="ag-pick">PICK</i>' : ''}${esc(p.name)}</h3>
    <p class="note" style="margin:0 0 12px">${esc(p.code || '')} · SELECT 01 타일 · ${esc(p.status)}${p.supplier ? ' · 공급처 ' + esc(p.supplier) : ''}</p>
    ${(p.photos||[]).length ? `<div class="sl-phs">${p.photos.map(f => `<a href="${esc(purl(f))}" target="_blank" rel="noopener"><img src="${esc(purl(f))}" alt="" loading="lazy"></a>`).join('')}</div>` : '<p class="note">아직 사진이 없어요</p>'}
    <div class="ag-note"><small>왜 골랐냐면</small><p>${p.why ? esc(p.why) : '아직 안 적었어요'}</p><div>${CHK.map(([k, l]) => `<span class="${ck[k] ? '' : 'x'}">${ck[k] ? '✓' : '·'} ${l}</span>`).join('')}</div></div>
    <div class="sl-card"><b>박스당 가격</b>${r('규격', esc(p.spec || '-'))}${r('1박스', `${p.per_box ?? '-'}장 · ${p.m2_box ?? '-'}㎡`)}${r('공급가 (내부)', won(p.cost))}${r('납품가 · 마진', `${won(p.b2b_price)} · ${mg(p.b2b_price)}`)}${r('소비자가 · 마진', `${won(p.price)} · ${mg(p.price)}`)}</div>
    <div class="sl-card"><b>채널</b>${r('홈페이지', p.web ? '올림' : '대기')}${r('스마트스토어', p.store_url ? `<a href="${esc(p.store_url)}" target="_blank" rel="noopener">열기</a>` : '대기')}</div>
    ${p.memo ? `<p class="note">메모 · ${esc(p.memo)}</p>` : ''}
    <div class="sacts"><button type="button" class="btn danger sm" data-a="agPDel" data-id="${p.id}">지우기</button><button type="button" class="btn ghost" data-a="close">닫기</button><button type="button" class="btn" data-a="agPEdit" data-id="${p.id}">수정</button></div></div>`, true); };
H.ACT.agPDel = async el => { const p = P(el.dataset.id); if (!confirm(`'${p.name}'을(를) 지울까요? 사진도 같이 지워져요.`)) return;
  const ps = (p.photos||[]).map(f => f.path); if (ps.length) await sb.storage.from('select').remove(ps);
  await H.q(sb.from('ago_products').delete().eq('id', p.id)); H.close(); H.toast('지웠어요'); H._dirty = Date.now(); H.render(); };

/* ---------- 주문 ---------- */
function orderList(){
  const f = S.agOF || '전체', all = S.agO || [];
  const list = (f === '전체' ? all : f === '오프라인' ? all.filter(o => o.channel === '오프라인') : all.filter(o => o.channel !== '오프라인'))
    .filter(o => o.stage !== '완료').sort((a, b) => (a.deliver_on || '9999') < (b.deliver_on || '9999') ? -1 : 1);
  const done = all.filter(o => o.stage === '완료').length;
  const cnt = s => all.filter(o => o.stage === s).length;
  return `<div class="sl-pills">${[['전체', all.length], ['오프라인', all.filter(o => o.channel === '오프라인').length], ['온라인', all.filter(o => o.channel !== '오프라인').length]]
      .map(([k, n]) => `<button class="${f === k ? 'on' : ''}" data-a="agOF" data-f="${k}">${k === '오프라인' ? '오프라인 · 납품' : k} ${n}</button>`).join('')}</div>
    <div class="ag-pipe">${STAGES.slice(0, 5).map(s => `<div class="${s === '견적' && cnt(s) ? 'hot' : ''}"><small>${s}</small><b>${cnt(s)}</b></div>`).join('')}</div>
    <div class="ag-sec">진행 중 주문 <span>배송일 빠른 순${done ? ` · 완료 ${done}건` : ''}</span></div>
    <div class="sl-list">${list.map(o => { const c = H.agCalc(o), it = o.items || [];
      return `<button class="ag-card" data-a="agOOpen" data-id="${o.id}"><span class="ag-r1"><b>${chTag(o.channel)}${esc(who(o))}${o.site ? ' · ' + esc(o.site.split(' ').slice(0, 2).join(' ')) : ''}</b>
        <span class="ag-st ${stCls(o.stage)}">${o.stage === '배송' && o.deliver_on ? '배송 ' + H.md(o.deliver_on) : o.stage === '수금' ? '수금 대기' : esc(o.stage)}</span></span>
        <small>${it.length ? esc(it[0].name) + ' ' + num(it[0].box) + '박스' + (it.length > 1 ? ` 외 ${it.length - 1}종 · ${c.box}박스` : '') : '품목 미입력'}</small>
        <small class="ag-mg">${won(c.sale)} · 마진 ${won(c.margin)} (${pct(c.rate)})${c.due && ['배송','수금'].includes(o.stage) ? ` · 미수 ${won(c.due)}` : ''}</small></button>`; }).join('') || '<p class="empty">진행 중인 주문이 없어요</p>'}</div>
    <button class="sl-fab" data-a="agONew"><svg class="i"><use href="#i-plus"/></svg>새 주문</button>`;
}
const itemRow = (x, i) => `<div class="ag-ir"><select name="pid${i}" data-c="agOPrev"><option value="">품목 ${i + 1}</option>${(S.agP||[]).map(p => `<option value="${p.id}" ${x && x.pid == p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
  <input name="box${i}" inputmode="numeric" placeholder="박스" value="${x ? x.box ?? '' : ''}" data-c="agOPrev"><input name="price${i}" inputmode="numeric" placeholder="박스당 판매가" value="${x ? x.price ?? '' : ''}" data-c="agOPrev"></div>`;
const oForm = (o, isNew) => { const it = o.items || [], n = Math.max(3, it.length + 1);
  return `<form data-f="agOSave"><h3>${isNew ? '새 주문' : '수정 · ' + esc(o.code || '')}</h3><input type="hidden" name="id" value="${o.id || ''}">
  <div class="fg">
    <div class="field full"><label>판매 방식</label><div class="chips">${CH.map(c => `<label><input type="radio" name="channel" value="${c}" ${(o.channel || '오프라인') === c ? 'checked' : ''} data-c="agOPrev"><span>${c === '오프라인' ? '오프라인 · 납품' : '온라인 · ' + c}</span></label>`).join('')}</div></div>
    <div class="field"><label>거래처</label><select name="client_id"><option value="">거래처 없음 (개인)</option>${(S.agC||[]).map(c => `<option value="${c.id}" ${o.client_id == c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
    <div class="field"><label>고객 이름 (거래처 없을 때)</label><input name="client_name" value="${esc(o.client_name || '')}"></div>
    <div class="field full"><label>현장 주소</label><input name="site" value="${esc(o.site || '')}" placeholder="배송 갈 현장"></div>
    <div class="field full"><label>품목 (판매가 비우면 오프라인은 납품가 · 온라인은 소비자가)</label>${Array.from({length: n}, (_, i) => itemRow(it[i], i)).join('')}</div>
    <div class="field"><label>받은 배송비</label><input name="ship_fee" inputmode="numeric" value="${o.ship_fee || ''}" data-c="agOPrev"></div>
    <div class="field"><label>공급처에 낸 배송비</label><input name="ship_cost" inputmode="numeric" value="${o.ship_cost || ''}" data-c="agOPrev"></div>
    <div class="field"><label>배송일</label><input type="date" name="deliver_on" value="${o.deliver_on || ''}"></div>
    <div class="field"><label>단계</label><select name="stage">${STAGES.map(s => `<option ${(o.stage || '문의') === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="field"><label>받은 돈 (계약금+잔금)</label><input name="paid" inputmode="numeric" value="${o.paid || ''}"></div>
    <div class="field"><label>증빙</label><select name="proof"><option value="">아직</option>${PROOF.map(p => `<option ${o.proof === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
    <div class="field full"><label>메모</label><input name="memo" value="${esc(o.memo || '')}"></div>
  </div><div class="sl-prev" id="agOPrev">${oPrevHtml(o)}</div>${H.sacts(isNew ? '등록' : '저장')}</form>`; };
function readItems(f){ const off = (f.querySelector('input[name=channel]:checked') || {}).value === '오프라인', out = [];
  for (let i = 0; f['pid' + i]; i++) { const p = P(f['pid' + i].value); const box = H.nnum(f['box' + i].value); if (!p || !box) continue;
    out.push({pid: p.id, name: p.name, box, cost: num(p.cost), price: H.nnum(f['price' + i].value) ?? num(off ? (p.b2b_price || p.price) : (p.price || p.b2b_price))}); }
  return out; }
function oPrevHtml(o){ const c = H.agCalc(o); if (!(o.items||[]).length) return '<span>품목을 고르면 매출·마진이 보여요</span>';
  return `<span>${c.box}박스 · 매출 ${won(c.sale)}</span><b>마진 ${won(c.margin)}</b><em>${pct(c.rate)}</em>`; }
H.CHANGE.agOPrev = el => { const f = el.form; document.getElementById('agOPrev').innerHTML = oPrevHtml({items: readItems(f), ship_fee: H.nnum(f.ship_fee.value), ship_cost: H.nnum(f.ship_cost.value)}); };
H.ACT.agONew = () => { if (!(S.agP||[]).length) return H.toast('먼저 [상품]에서 타일을 셀렉트해 주세요'); H.open(oForm({}, true), true); };
H.ACT.agOEdit = el => { const o = O(el.dataset.id); if (o) H.open(oForm(o, false), true); };
H.FORM.agOSave = async (v, form) => {
  const id = H.nnum(v.get('id')), f = form || document.querySelector('#sheet form');
  const row = {channel: v.get('channel') || '오프라인', client_id: H.nnum(v.get('client_id')), client_name: H.nn((v.get('client_name')||'').trim()), site: H.nn((v.get('site')||'').trim()),
    items: readItems(f), ship_fee: H.nnum(v.get('ship_fee')) || 0, ship_cost: H.nnum(v.get('ship_cost')) || 0, deliver_on: H.nn(v.get('deliver_on')),
    stage: v.get('stage') || '문의', paid: H.nnum(v.get('paid')) || 0, proof: H.nn(v.get('proof')), memo: H.nn((v.get('memo')||'').trim()), updated_at: new Date().toISOString()};
  if (!row.items.length) return H.toast('품목을 하나 이상 골라 주세요');
  if (!id) { const ym = H.ymd(H.today()).slice(2, 7).replace('-', ''), pre = `T-${ym}-`; row.code = pre + String((S.agO||[]).filter(x => (x.code||'').startsWith(pre)).length + 1).padStart(3, '0'); }
  await H.q(id ? sb.from('ago_orders').update(row).eq('id', id) : sb.from('ago_orders').insert(row));
  H.close(); H.toast(id ? '저장했어요' : `주문 등록 · ${row.code}`); H._dirty = Date.now(); H.render(); };
H.ACT.agOOpen = el => { const o = O(el.dataset.id); if (!o) return; const c = H.agCalc(o), si = STAGES.indexOf(o.stage), cl = o.client_id ? C(o.client_id) : null;
  const r = (a, b) => `<div class="sl-r"><span>${a}</span><span>${b}</span></div>`;
  H.open(`<div class="sl-det"><h3 style="margin-bottom:2px">${esc(who(o))}${o.site ? ' · ' + esc(o.site) : ''}</h3>
    <p class="note" style="margin:0 0 12px">${esc(o.code || '')} · ${o.channel === '오프라인' ? '오프라인 · 납품' : '온라인 · ' + esc(o.channel)}${cl && cl.person ? ' · 담당 ' + esc(cl.person) : ''}${cl && cl.phone ? ` · <a href="tel:${esc(cl.phone)}">${esc(cl.phone)}</a>` : ''}</p>
    <div class="ag-step">${STAGES.slice(0, 5).map((s, i) => `<div class="${i < si || o.stage === '완료' ? 'done' : i === si ? 'cur' : ''}"><i>${i < si || o.stage === '완료' ? '✓' : i + 1}</i><small>${s}</small></div>`).join('')}</div>
    <table class="ag-tb"><tr><th>품목</th><th>박스</th><th>공급가</th><th>판매가</th></tr>
      ${(o.items||[]).map(x => `<tr><td>${esc(x.name)}</td><td>${num(x.box)}</td><td>${won(x.cost)}</td><td>${won(x.price)}</td></tr>`).join('')}
      ${o.ship_fee || o.ship_cost ? `<tr><td>배송비</td><td></td><td>${won(o.ship_cost)}</td><td>${won(o.ship_fee)}</td></tr>` : ''}
      <tr class="tot"><td>합계</td><td>${c.box}</td><td>${won(c.cost)}</td><td>${won(c.sale)}</td></tr>
      <tr class="tot"><td>마진</td><td></td><td></td><td class="lm">${won(c.margin)} (${pct(c.rate)})</td></tr></table>
    <div class="sl-card">${r('배송', o.deliver_on ? H.md(o.deliver_on) + ' · 공급처 직배송' : '날짜 미정')}${r('받은 돈', `${won(o.paid)}원${c.due ? ` · 남은 돈 <b style="color:var(--warn)">${won(c.due)}원</b>` : ' · 다 받음'}`)}${r('증빙', esc(o.proof || '아직'))}</div>
    ${o.memo ? `<p class="note">메모 · ${esc(o.memo)}</p>` : ''}
    <div class="sacts"><button type="button" class="btn danger sm" data-a="agODel" data-id="${o.id}">지우기</button><button type="button" class="btn ghost" data-a="agOEdit" data-id="${o.id}">수정</button>
      ${o.stage !== '완료' ? `<button type="button" class="btn" data-a="agONext" data-id="${o.id}">${STAGES[si + 1]} 단계로</button>` : ''}</div></div>`, true); };
H.ACT.agONext = async el => { const o = O(el.dataset.id), nx = STAGES[STAGES.indexOf(o.stage) + 1]; if (!nx) return;
  if (nx === '완료' && H.agCalc(o).due && !confirm(`아직 ${won(H.agCalc(o).due)}원을 안 받았어요. 그래도 완료할까요?`)) return;
  await H.q(sb.from('ago_orders').update({stage: nx, updated_at: new Date().toISOString()}).eq('id', o.id)); o.stage = nx; H.toast(nx + ' 단계로 넘겼어요'); H.ACT.agOOpen(el); H._dirty = Date.now(); H.render(); };
H.ACT.agODel = async el => { const o = O(el.dataset.id); if (!confirm(`${o.code || '이 주문'}을(를) 지울까요?`)) return;
  await H.q(sb.from('ago_orders').delete().eq('id', o.id)); H.close(); H.toast('지웠어요'); H._dirty = Date.now(); H.render(); };

/* ---------- 거래처 ---------- */
function clientList(){
  const all = S.agC || [], today = H.ymd(H.today());
  const todo = all.filter(c => c.next_on && c.next_on <= today && c.status !== '보류');
  const tot = id => (S.agO||[]).filter(o => o.client_id == id).reduce((a, o) => a + H.agCalc(o).sale, 0);
  const due = id => (S.agO||[]).filter(o => o.client_id == id && ['배송','수금'].includes(o.stage)).reduce((a, o) => a + H.agCalc(o).due, 0);
  return `${todo.length ? `<div class="ag-todo"><b>오늘 연락할 곳 ${todo.length}곳</b> · ${todo.map(c => esc(c.name) + (c.memo ? ' ' + esc(c.memo.slice(0, 14)) : '')).join(' / ')}</div>` : ''}
    <div class="sl-list">${all.map(c => { const d = due(c.id), t = tot(c.id);
      return `<button class="sl-it" data-a="agCEdit" data-id="${c.id}"><span class="ag-av">${esc(c.name.slice(0, 1))}</span><span class="sl-tx">
        <span class="sl-t1"><b>${esc(c.name)}</b><span class="ag-st ${d ? 'm' : cCls(c.status)}">${d ? '미수 ' + won(d) : c.next_on && c.status !== '거래중' ? esc(c.status) + ' ' + H.md(c.next_on) : esc(c.status)}</span></span>
        <small>${[c.area, c.kind].filter(Boolean).map(esc).join(' · ') || '지역·업종 미입력'}</small>
        <small class="sl-m">${t ? '누적 ' + won(t) + '원' : '첫 거래 전'}</small></span></button>`; }).join('') || '<p class="empty">아직 거래처가 없어요 · 리츠클린 B2B 업체부터 넣어 봐요</p>'}</div>
    <button class="sl-fab" data-a="agCNew"><svg class="i"><use href="#i-plus"/></svg>거래처 추가</button>`;
}
const cForm = (c, isNew) => `<form data-f="agCSave"><h3>${isNew ? '거래처 추가' : esc(c.name)}</h3><input type="hidden" name="id" value="${c.id || ''}">
  <div class="fg">
    <div class="field full"><label>업체명</label><input name="name" value="${esc(c.name || '')}" required></div>
    <div class="field"><label>지역</label><input name="area" value="${esc(c.area || '')}" placeholder="해운대"></div>
    <div class="field"><label>주력</label><input name="kind" value="${esc(c.kind || '')}" placeholder="아파트 리모델링"></div>
    <div class="field"><label>담당자</label><input name="person" value="${esc(c.person || '')}"></div>
    <div class="field"><label>연락처</label><input name="phone" inputmode="tel" value="${esc(c.phone || '')}"></div>
    <div class="field"><label>상태</label><select name="status">${CST.map(s => `<option ${(c.status || '연락 예정') === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="field"><label>다음 연락일</label><input type="date" name="next_on" value="${c.next_on || ''}"></div>
    <div class="field full"><label>메모</label><input name="memo" value="${esc(c.memo || '')}" placeholder="예) 샘플 전달 / 재주문 확인"></div>
  </div>${H.sacts(isNew ? '추가' : '저장', isNew ? '' : `<button type="button" class="btn danger sm" data-a="agCDel" data-id="${c.id}">지우기</button>${c.phone ? `<a class="btn ghost" href="tel:${esc(c.phone)}">전화</a>` : ''}`)}</form>`;
H.ACT.agCNew = () => H.open(cForm({}, true));
H.ACT.agCEdit = el => { const c = C(el.dataset.id); if (c) H.open(cForm(c, false)); };
H.FORM.agCSave = async v => { const id = H.nnum(v.get('id')), t = k => H.nn((v.get(k) || '').trim());
  const row = {name: String(v.get('name')).trim(), area: t('area'), kind: t('kind'), person: t('person'), phone: t('phone'), status: v.get('status'), next_on: H.nn(v.get('next_on')), memo: t('memo'), updated_at: new Date().toISOString()};
  await H.q(id ? sb.from('ago_clients').update(row).eq('id', id) : sb.from('ago_clients').insert(row));
  H.close(); H.toast(id ? '저장했어요' : '거래처를 추가했어요'); H._dirty = Date.now(); H.render(); };
H.ACT.agCDel = async el => { const c = C(el.dataset.id); if (!confirm(`'${c.name}'을(를) 지울까요? 주문 기록은 남아요.`)) return;
  await H.q(sb.from('ago_clients').delete().eq('id', c.id)); H.close(); H.toast('지웠어요'); H._dirty = Date.now(); H.render(); };

H.ACT.agTab = el => { S.agTab = el.dataset.t; H.render(); };
H.ACT.agOF = el => { S.agOF = el.dataset.f; H.render(); };
H.ACT.agSql = async () => { const t = await (await fetch('update_v48.sql', {cache:'no-store'})).text(); H.copy(t, 'SQL을 복사했어요 · SQL Editor에 붙여넣고 Run'); };
})(window.HQ);
/* 폰 ＋ 메뉴에서 바로 아고셀렉트 새 주문 */
window.HQ.ACT.agQuick = () => { const H = window.HQ; H.close(); H.S.agTab = '주문'; if (H.S.schemaV < 48) return H.go('agosel');
  const go = () => H.ACT.agONew(); if (H.cur() === 'agosel') return go(); H.go('agosel'); setTimeout(go, 600); };
