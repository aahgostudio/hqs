/* 1205zh 협업 요청: 대표님 → 하진 레이블 (레이블은 도급·협업 사업자라 '지시'가 아니라 '요청')
   보내기 → 수락 → 완료 공유 → 대표님 확인 · 희망 완료일 하루 전 아침 9시에 한 번 더 알림 */
(function(H){
const {esc, md, sb} = H; const C = {};
const dday = d => { if (!d) return ''; const n = Math.round((new Date(d) - new Date(H.ymd(H.today()))) / 864e5); return n === 0 ? 'D-day' : n > 0 ? 'D-' + n : 'D+' + (-n); };
const late = r => r.due && r.due < H.ymd(H.today()) && r.status !== 'done' && r.status !== 'closed';
// 1212 받는 레이블: 하진 레이블(김하진) · 원경 레이블(조원경) — 보고 있는 화면 기준
C.who = '김하진';
const target = () => (H.S.staffAll || H.S.staff || []).find(s => s.name === C.who);
const lbName = () => (C.who === '조원경' ? '원경' : '하진') + ' 레이블';
H.clLoad = async who => { if (who) C.who = who; const {data, error} = await sb.from('collab_req').select('*').order('created_at', {ascending:false}).limit(80); C.need = !!error;
  const t = target(), hj = C.who === '김하진'; C.rows = (data || []).filter(r => t ? (r.staff_id === t.id || (hj && !r.staff_id)) : hj); };
H.clN = () => (C.rows || []).filter(r => r.status === 'sent' || r.status === 'accepted').length;
const sorted = A => A.slice().sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
const pill = r => r.status === 'done' ? '<span class="pill p-ok">완료 공유됨</span>' : `<span class="pill ${late(r) ? 'p-bad' : r.urgent ? 'p-warn' : 'p-mute'}">${r.due ? dday(r.due) : '날짜 없음'}${r.urgent ? ' · 급함' : ''}</span>`;
const line = r => { const a = [md(r.created_at.slice(0, 10)) + ' 요청']; if (r.status === 'sent') a.push('아직 수락 전'); if (r.status === 'accepted') a.push('수락 ' + md(r.accepted_at.slice(0, 10)) + ' · 진행 중'); if (r.due) a.push('희망 ' + md(r.due)); return a.join(' · '); };
H.clBox = () => { if (!C.rows) return ''; const own = H.S.owner;
  if (C.need) return own ? `<section class="box"><div class="banner warn"><b>협업 요청을 쓰려면 SQL이 필요해요</b> — update_collab.sql을 한 번 실행해 주세요.</div></section>` : '';
  const open = sorted(C.rows.filter(r => r.status !== 'closed'));
  if (own) return `<section class="box clb"><div class="bh"><h3>협업 요청 <small class="note">${lbName()}에게 · 희망 완료일과 함께</small></h3><button class="btn sm" data-a="clNew">+ 요청 보내기</button></div>
    ${open.map(r => `<div class="rw clr"><span><b>${esc(r.title)}</b><small class="note" style="display:block">${r.status === 'done' ? `완료 공유: ${esc(r.done_note || '')}${r.link ? ` · <a href="${esc(r.link)}" target="_blank" rel="noopener">자료</a>` : ''}` : line(r)}</small>${(r.files || r.done_files) ? `<span class="docs">${H.docChips(r.files)}${H.docChips(r.done_files)}</span>` : ''}</span>
      <span style="display:flex;gap:6px;align-items:center">${pill(r)}${r.status === 'done' ? `<button class="btn sm" data-a="clClose" data-id="${r.id}">확인했어요</button>` : `<button class="btn sm ghost" data-a="clDel" data-id="${r.id}">취소</button>`}</span></div>`).join('') || '<p class="note">보낸 요청이 없어요</p>'}</section>`;
  const mine = open.filter(r => r.status !== 'done'); if (!mine.length) return '';
  return `<section class="box clb clin"><div class="bh"><h3>대표님 협업 요청 ${mine.length}건${mine.some(late) ? ` <small style="color:#B91C1C">· 희망일 지난 것 ${mine.filter(late).length}</small>` : ''}</h3></div>
    ${mine.map(r => `<div class="rw clr"><span><b>${esc(r.title)}</b><small class="note" style="display:block">${r.body ? esc(r.body) + ' · ' : ''}${line(r)}${r.link ? ` · <a href="${esc(r.link)}" target="_blank" rel="noopener">참고 자료</a>` : ''}</small>${(r.files || r.done_files) ? `<span class="docs">${H.docChips(r.files)}${H.docChips(r.done_files)}</span>` : ''}</span>
      <span style="display:flex;gap:6px;align-items:center">${pill(r)}${r.status === 'sent' ? `<button class="btn sm" data-a="clAcc" data-id="${r.id}">수락</button>` : `<button class="btn sm" data-a="clDone" data-id="${r.id}">완료 공유</button>`}</span></div>`).join('')}</section>`; };
const d2 = n => H.ymd(H.addDays(H.today(), n)), fri = () => { const t = H.today(), k = (5 - t.getDay() + 7) % 7; return H.ymd(H.addDays(t, k)); };
// 1215 파일 첨부 (잠긴 보관함 docs · 관리자로 로그인한 사람만 열림)
const FI = n => /\.(xlsx?|csv)$/i.test(n) ? '📊' : /\.(pptx?|key)$/i.test(n) ? '📑' : /\.(jpe?g|png|heic|webp|gif)$/i.test(n) ? '🖼️' : /\.hwpx?$/i.test(n) ? '📝' : '📄';
const fField = (lab) => `<div class="field"><label>${lab} <small>(엑셀·PPT·PDF·사진 · 여러 개 · 50MB까지)</small></label><label class="fpk"><input type="file" name="files" multiple hidden data-c="fpk"><b>📎 파일 고르기</b><span>고른 파일 없음 · PC는 여기로 끌어다 놓아도 돼요</span></label></div>`;
H.CHANGE.fpk = el => { const n = [...(el.files || [])].map(f => f.name); el.parentNode.querySelector('span').textContent = n.length ? n.join(' · ') : '고른 파일 없음 · PC는 여기로 끌어다 놓아도 돼요'; };
// 1215: PC에서 파일을 끌어다 놓으면 바로 붙음 (창 어디에 놓아도 · 에그 단계는 그 줄에 놓으면 그 단계로 올라감)
const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
document.addEventListener('dragover', e => { if (!hasFiles(e)) return; const k = document.querySelector('#sheet .fpk'), g = e.target.closest && e.target.closest('.egs');
  if (k || (g && H.eggDrop)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; document.querySelectorAll('.drag').forEach(x => x.classList.remove('drag')); (k || g).classList.add('drag'); } });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) document.querySelectorAll('.drag').forEach(x => x.classList.remove('drag')); });
document.addEventListener('drop', e => { if (!hasFiles(e)) return; document.querySelectorAll('.drag').forEach(x => x.classList.remove('drag'));
  const k = document.querySelector('#sheet .fpk'), g = e.target.closest && e.target.closest('.egs');
  if (k) { e.preventDefault(); const inp = k.querySelector('input[type=file]'), dt = new DataTransfer(); [...(inp.files || []), ...e.dataTransfer.files].forEach(f => dt.items.add(f)); inp.files = dt.files; H.CHANGE.fpk(inp); return; }
  if (g && H.eggDrop) { e.preventDefault(); H.eggDrop(g, [...e.dataTransfer.files]); } });
H.docUp = async (list, dir) => { const out = [], fs = (list || []).filter(f => f && f.size);
  for (let k = 0; k < fs.length; k++) { const f = fs[k]; if (f.size > 52428800) { H.toast(`${f.name} · 50MB 넘어서 뺐어요`); continue; }
    H.toast(`파일 올리는 중… ${k + 1}/${fs.length}`);
    const ext = ((f.name.match(/\.([A-Za-z0-9]{1,6})$/) || [])[1] || 'bin').toLowerCase(), path = `${dir}/${Date.now()}_${H.rnd(6)}.${ext}`;
    const r = await sb.storage.from('docs').upload(path, f, {contentType: f.type || 'application/octet-stream'});
    if (r.error) { H.toast(/bucket|not found/i.test(r.error.message || '') ? '자료 보관함이 아직 없어요 · update_docs.sql 먼저' : '파일 올리기 실패 · ' + r.error.message); return null; }
    out.push({name: f.name, path, size: f.size, by: H.S.name || '', at: H.ymd(H.today())}); }
  return out; };
H.docChips = F => (F || []).map(f => `<button type="button" class="docc" data-a="docOpen" data-p="${esc(f.path)}" data-n="${esc(f.name)}">${FI(f.name)} ${esc(f.name)}</button>`).join('');
H.ACT.docOpen = async el => { const w = window.open('', '_blank'); const r = await sb.storage.from('docs').createSignedUrl(el.dataset.p, 600, {download: el.dataset.n});
  if (r.error) { if (w) w.close(); return H.toast('열지 못했어요 · ' + r.error.message); } if (w) w.location = r.data.signedUrl; else location.href = r.data.signedUrl; };
const ins = async (row) => { let r = await sb.from('collab_req').insert(row); if (r.error && /files/.test(r.error.message || '')) { const n = (row.files || []).length; delete row.files; r = await sb.from('collab_req').insert(row); if (!r.error && n) H.toast('파일 칸은 SQL(update_collab_files.sql) 후에 붙어요'); } return r; };
H.ACT.clNew = () => H.open(`<form data-f="clNew"><h3>협업 요청 보내기</h3><p class="note">${lbName()}에게 가요 · 희망 완료일 하루 전에 한 번 더 알림</p>
  <div class="field"><label>무엇을</label><input class="in" name="title" required maxlength="60" placeholder="예: 창업반 1기 모집 공고문 초안"></div>
  <div class="field"><label>자세히 (선택)</label><textarea class="in" name="body" rows="2"></textarea></div>
  <div class="field"><label>희망 완료일</label><div class="lbcs">${[['오늘', d2(0)], ['내일', d2(1)], ['이번 주 금', fri()]].map(([l, v]) => `<button type="button" class="lbc" data-a="clPick" data-v="${v}">${l}</button>`).join('')}</div><input class="in" type="date" name="due" value="${fri()}" style="margin-top:6px"></div>
  <div class="field"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="urgent" style="width:auto;margin:0"> 급함</label></div>
  ${fField('파일 첨부 (선택)')}<div class="field"><label>참고 자료 링크 (선택)</label><input class="in" name="link" placeholder="드라이브·사진 링크"></div>${H.sacts('보내기')}</form>`);
H.ACT.clPick = el => { const f = el.closest('form'); f.due.value = el.dataset.v; f.querySelectorAll('.lbc').forEach(b => b.classList.toggle('on', b === el)); };
H.FORM.clNew = async v => { const t = target(); const F = await H.docUp(v.getAll('files'), 'collab'); if (F === null) return; const {error} = await ins({files: F.length ? F : null, staff_id: t ? t.id : null, title: String(v.get('title')).trim(), body: String(v.get('body') || '').trim() || null, due: v.get('due') || null, urgent: v.get('urgent') === 'on', link: String(v.get('link') || '').trim() || null});
  if (error) return H.toast('저장 실패 · update_collab.sql을 먼저 넣어주세요'); H.close(); H.toast(t ? lbName() + '에게 보냈어요' : '저장했어요 (알림 받을 사람을 못 찾았어요)'); await H.clLoad(); H.render(); };
const up = async (id, v, msg) => { await H.q(sb.from('collab_req').update(v).eq('id', +id)); H.toast(msg); await H.clLoad(); H.render(); };
H.ACT.clAcc = el => up(el.dataset.id, {status:'accepted', accepted_at:new Date().toISOString()}, '수락했어요');
H.ACT.clClose = el => up(el.dataset.id, {status:'closed', closed_at:new Date().toISOString()}, '확인했어요');
H.ACT.clDel = el => { if (confirm('이 요청을 취소할까요?')) up(el.dataset.id, {status:'closed', closed_at:new Date().toISOString(), done_note:'(취소)'}, '취소했어요'); };
H.ACT.clDone = el => H.open(`<form data-f="clDone"><h3>완료 공유</h3><input type="hidden" name="id" value="${el.dataset.id}"><div class="field"><label>한 줄 메모</label><input class="in" name="note" required placeholder="예: 초안 드라이브에 올렸어요"></div>${fField('결과 파일 (선택)')}<div class="field"><label>자료 링크 (선택)</label><input class="in" name="link"></div>${H.sacts('공유하기')}</form>`);
H.FORM.clDone = async v => { const F = await H.docUp(v.getAll('files'), 'collab'); if (F === null) return; const p = {status:'done', done_at:new Date().toISOString(), done_note:String(v.get('note')).trim()}; const l = String(v.get('link') || '').trim(); if (l) p.link = l; if (F.length) p.done_files = F; H.close();
  const r = await sb.from('collab_req').update(p).eq('id', +v.get('id')); if (r.error && /files/.test(r.error.message || '')) { delete p.done_files; await sb.from('collab_req').update(p).eq('id', +v.get('id')); H.toast('파일 칸은 SQL(update_collab_files.sql) 후에 붙어요'); } else H.toast('대표님께 공유했어요'); await H.clLoad(); H.render(); };
})(window.HQ);
