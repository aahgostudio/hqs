/* 1215 확보 매물: 하진 실장·소장님이 확보 → 대표님·소장님이 보고 매물노트에 등록 → '확보' 칸 */
(function(H){
const {esc, sb} = H;
const M = H.lead = {rows: null, err: null, t: 0, th: {}};
const KINDS = ['원룸', '오피스텔', '투룸', '쓰리룸', '상가', '사무실'], DEALS = ['월세', '전세', '매매'];
const md = s => { const d = new Date(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
const who = n => /하진/.test(n || '') ? ['hj', '하진'] : /원경/.test(n || '') ? ['wk', '소장님'] : ['ld', '대표'];
H.leadLoad = async (force) => { if (!force && M.rows && Date.now() - M.t < 60e3) return;
  const r = await sb.from('mm_lead').select('*').order('created_at', {ascending: false}).limit(300);
  M.err = r.error; M.rows = r.data || []; M.t = Date.now();
  const need = M.rows.filter(x => (x.photos || []).length && !M.th[x.id]).slice(0, 40);   // 첫 사진 미리보기
  if (need.length) { const s = await sb.storage.from('docs').createSignedUrls(need.map(x => x.photos[0].path), 3600); (s.data || []).forEach((u, i) => { if (u.signedUrl) M.th[need[i].id] = u.signedUrl; }); } };
H.leadByCode = () => { const o = {}; (M.rows || []).forEach(r => { if (r.maemul_code) o[r.maemul_code.trim()] = r.by_name; }); return o; };
const money = r => r.deal === '매매' ? `매매 ${r.deposit || ''}` : r.deal === '전세' ? `전세 ${r.deposit || ''}` : `월세 ${r.deposit || ''}/${r.rent || ''}`;
const title = r => `${r.addr}${r.unit ? ' ' + r.unit : ''}`;
const sub = (r, full) => [r.kind, money(r), r.area ? r.area + '㎡' : '', r.floor ? r.floor + '층' : '', full && r.owner_phone ? '집주인 ' + r.owner_phone : '', full && r.memo ? r.memo : '', md(r.created_at)].filter(Boolean).map(esc).join(' · ');
const thumb = r => `<div class="ldph" ${M.th[r.id] ? `style="background-image:url('${M.th[r.id]}')"` : ''} ${(r.photos || []).length ? `data-a="leadPh" data-id="${r.id}" role="button"` : ''}><b>${(r.photos || []).length || ''}</b></div>`;
const stTag = r => r.status === 'done' ? `<span class="ldst ok">등록됨 ${esc(r.maemul_code || '')}</span>` : r.status === 'hold' ? '<span class="ldst h">보류</span>' : '<span class="ldst w">검토 대기</span>';
const sqlMsg = () => M.err ? `<p class="note" style="color:#B45309">서버 업데이트 한 번 필요해요 · update_mm_lead.sql</p>` : '';
// ① 확보한 사람 화면 (하진 HQS 임장 탭 · 원경 HQS)
H.leadMine = (person) => { const L = (M.rows || []).filter(r => !person || (r.by_name || '').includes(person)).slice(0, 20);
  return `<section class="box"><div class="bh"><h3>🔑 내가 확보한 매물</h3><button class="btn sm" data-a="leadNew">＋ 확보한 매물 올리기</button></div>
    <p class="note" style="margin:-4px 0 6px">올리면 대표님·소장님이 보고 매물노트에 등록해요</p>${sqlMsg()}
    ${L.map(r => `<div class="ldr">${thumb(r)}<div class="t"><b>${esc(title(r))}</b><small>${sub(r, false)}</small></div>${stTag(r)}</div>`).join('') || '<p class="note">아직 올린 매물이 없어요</p>'}</section>`; };
// ② 검토 (리츠부동산·원경 레이블 매물노트 탭)
H.leadReview = () => { if (M.err) return ''; const W = (M.rows || []).filter(r => r.status === 'wait'); if (!W.length) return '';
  return `<section class="box"><div class="bh"><h3>🔑 확보 매물 검토 <span class="ldst w">대기 ${W.length}</span></h3><span class="sub">하진 실장·소장님이 올린 것</span></div>
    ${W.map(r => { const [c, n] = who(r.by_name); return `<div class="ldr new">${thumb(r)}<div class="t"><b>${esc(title(r))} <span class="ldby ${c}">${n} 확보</span></b><small>${sub(r, true)}</small>
      <div class="ldacts"><button class="btn sm" data-a="leadDone" data-id="${r.id}">📒 매물노트에 등록했어요 → 번호 적기</button>${(r.photos || []).length ? `<button class="btn sm ghost" data-a="leadPh" data-id="${r.id}">사진 받기</button>` : ''}<button class="btn sm ghost" data-a="leadHold" data-id="${r.id}">보류</button></div></div>${stTag(r)}</div>`; }).join('')}</section>`; };
H.leadTag = (code) => { const b = H.leadByCode()[String(code || '').trim()]; if (!b) return ''; const [c, n] = who(b); return `<span class="ldby ${c}">${n}</span>`; };
// 올리기
const pick = (nm, list, v) => `<div class="lbcs">${list.map(x => `<label class="lbc ${x === v ? 'on' : ''}"><input type="radio" name="${nm}" value="${x}" ${x === v ? 'checked' : ''} hidden onchange="this.closest('.lbcs').querySelectorAll('.lbc').forEach(b=>b.classList.toggle('on',b.contains(this)))">${x}</label>`).join('')}</div>`;
H.ACT.leadNew = () => H.open(`<form data-f="leadNew"><h3>＋ 확보한 매물 올리기</h3><p class="note">대표님·소장님이 보고 매물노트에 등록해요</p>
  <div class="field"><label>주소</label><input class="in" name="addr" required placeholder="예: 해운대구 재송동 1039-5"></div>
  <div class="grid"><div class="field"><label>호실</label><input class="in" name="unit" placeholder="1207호"></div><div class="field"><label>면적(㎡) · 층</label><div style="display:flex;gap:6px"><input class="in" name="area" inputmode="decimal" placeholder="19.8"><input class="in" name="floor" inputmode="numeric" placeholder="12"></div></div></div>
  <div class="field"><label>종류</label>${pick('kind', KINDS, '원룸')}</div>
  <div class="field"><label>거래</label>${pick('deal', DEALS, '월세')}</div>
  <div class="grid"><div class="field"><label>보증금(만 원) · 매매가</label><input class="in" name="deposit" inputmode="numeric" placeholder="500"></div><div class="field"><label>월세(만 원)</label><input class="in" name="rent" inputmode="numeric" placeholder="45"></div></div>
  <div class="field"><label>집주인 연락처 <small>(대표님·소장님만 봐요)</small></label><input class="in" name="owner_phone" inputmode="tel" placeholder="010-0000-0000"></div>
  <div class="field"><label>📷 사진 <small>(여러 장 · PC는 끌어다 놓기)</small></label><label class="fpk"><input type="file" name="files" multiple accept="image/*" hidden data-c="fpk"><b>📎 사진 고르기</b><span>고른 사진 없음</span></label></div>
  <div class="field"><label>메모</label><input class="in" name="memo" placeholder="입주 가능일 · 반려동물 · 주차 등"></div>${H.sacts('올리기')}</form>`);
H.FORM.leadNew = async v => { const n = x => { const k = parseInt(String(v.get(x) || '').replace(/[^0-9]/g, '')); return isNaN(k) ? null : k; };
  const ph = H.docUp ? await H.docUp(v.getAll('files'), 'lead') : []; if (ph === null) return;
  const row = {addr: String(v.get('addr')).trim(), unit: String(v.get('unit') || '').trim() || null, kind: v.get('kind'), deal: v.get('deal'), deposit: n('deposit'), rent: n('rent'),
    area: String(v.get('area') || '').trim() || null, floor: String(v.get('floor') || '').trim() || null, owner_phone: String(v.get('owner_phone') || '').trim() || null,
    memo: String(v.get('memo') || '').trim() || null, photos: ph.length ? ph : null, by_name: H.S.name || (H.S.owner ? '대표' : '')};
  const {error} = await sb.from('mm_lead').insert(row); if (error) return H.toast(/mm_lead/.test(error.message || '') ? '서버 업데이트(update_mm_lead.sql) 먼저 필요해요' : '저장 실패 · ' + error.message);
  H.close(); H.toast('올렸어요 · 대표님·소장님 화면에 떠요'); await H.leadLoad(true); H.render(); };
H.ACT.leadDone = el => H.open(`<form data-f="leadDone"><h3>📒 매물노트에 등록했어요</h3><input type="hidden" name="id" value="${el.dataset.id}">
  <div class="field"><label>매물번호</label><input class="in" name="code" required placeholder="2612-오007"></div><p class="note">적으면 매물노트 목록 '확보' 칸에 확보한 사람이 표시돼요</p>${H.sacts('완료')}</form>`);
H.FORM.leadDone = async v => { const {error} = await sb.from('mm_lead').update({status: 'done', maemul_code: String(v.get('code')).trim(), reviewed_by: H.S.name || '대표', reviewed_at: new Date().toISOString()}).eq('id', +v.get('id'));
  if (error) return H.toast('저장 실패 · ' + error.message); H.close(); H.toast('등록 완료로 표시했어요'); await H.leadLoad(true); H.render(); };
H.ACT.leadHold = async el => { if (!confirm('보류로 둘까요? (확보한 사람 화면에 보류로 보여요)')) return;
  await H.q(sb.from('mm_lead').update({status: 'hold', reviewed_by: H.S.name || '대표', reviewed_at: new Date().toISOString()}).eq('id', +el.dataset.id)); await H.leadLoad(true); H.render(); };
H.ACT.leadPh = async el => { const r = (M.rows || []).find(x => x.id == el.dataset.id); if (!r || !(r.photos || []).length) return;
  const s = await sb.storage.from('docs').createSignedUrls(r.photos.map(p => p.path), 3600); if (s.error) return H.toast('사진을 못 불러왔어요 · ' + s.error.message);
  H.open(`<h3>📷 ${esc(title(r))} · ${r.photos.length}장</h3><p class="note">사진을 누르면 크게 열려요 · 저장은 열린 사진에서</p><div class="ldgal">${(s.data || []).map((u, i) => `<a href="${esc(u.signedUrl)}" target="_blank" rel="noopener"><img src="${esc(u.signedUrl)}" alt="${i + 1}" loading="lazy"></a>`).join('')}</div><div class="sacts"><button class="btn ghost" data-a="close">닫기</button></div>`); };
})(window.HQ);
