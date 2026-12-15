/* 1205u 리츠부동산 독립 탭 (실장님 HQS · 대표님도 같이) — 홈(숫자·임장·매물노트) · 매물노트
   매물노트 데이터는 매물노트 앱(구글 시트)에서 읽기만 · 집주인 연락처·주소 같은 비공개 칸은 받아오지 않음 */
(function(H){
const {esc} = H;
const API = 'https://script.google.com/macros/s/AKfycbxZFsXwTIiiq7xd2iFbbAb5vgtS4lRbNuBp0XCrleCQZYAzr_1ja6VnZKhnvh6fkp-h/exec';
const F = ['agent','id','regDate','status','type','deal','gu','dong','loc','floor','area','sale','deposit','rent','fee','moveIn','feature','photo','checked','memo','owner','phone','addr','access','commission','privMemo','rooms','baths','totalFloor','elevator','parking','direction','subType','roomShape','duplex','dirBase','parkCount','feeType','feeTier','feeBasis','feeItems','loan','buildUse','supplyArea','approvalDate','title'];
const PRIV = ['owner','phone','addr','access','commission','privMemo'];
const toObj = a => { const o = {}; F.forEach((k, i) => o[k] = a[i] ?? ''); PRIV.forEach(k => delete o[k]); return o; };
const ph = p => { const t = String(p || ''), i = t.indexOf('#ids='); return {folder: /folders\//.test(t), ids: i >= 0 ? t.slice(i + 5).split(',').filter(Boolean) : []}; };
const R = {rows: null, err: '', t: 0, seg: '진행'};

const key = () => { if (H.S.owner && H.S.mcode) return H.S.mcode;
  const st = H.S.staff || [], me = st.find(s => s.name === '김하진' && s.maemul_code);
  const any = st.find(s => s.team === 'RES' && s.status !== 'left' && s.maemul_code);
  return (me || any || {}).maemul_code || ''; };
H.resLoad = async (force) => { if (!force && R.rows && Date.now() - R.t < 120e3) return; const k = key();
  if (!k) { R.rows = []; R.err = '매물노트 코드가 없어요 · 대표님이 직원 카드에서 매물노트 링크를 만들어 주세요'; return; }
  try { const r = await fetch(API, {method: 'POST', body: JSON.stringify({fn: 'getBootstrap', k, args: []})}); const j = await r.json(); if (!j.ok) throw new Error(j.error || 'error');
    const d = j.data, seen = new Set(), rows = [];
    [...(d.mine || []), ...(d.all || [])].map(toObj).forEach(o => { if (!o.id || seen.has(String(o.id))) return; seen.add(String(o.id)); rows.push(o); });
    R.rows = rows.sort((a, b) => String(b.regDate).localeCompare(String(a.regDate))); R.err = ''; R.t = Date.now();
  } catch(e) { R.rows = R.rows || []; R.err = '매물노트를 불러오지 못했어요 · 잠시 뒤 다시'; } };

const won = (r) => { const n = v => { v = +v; return v >= 10000 ? (v / 10000).toFixed(v % 10000 ? 1 : 0) + '억' : v ? v + '' : ''; };
  return r.deal === '매매' ? n(r.sale) : r.deal === '전세' ? '전세 ' + n(r.deposit) : [n(r.deposit), n(r.rent)].filter(Boolean).join('/'); };
const name = r => r.title || [r.dong, r.type].filter(Boolean).join(' ');
const noPh = r => !ph(r.photo).ids.length && !ph(r.photo).folder;
const md = s => { const m = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})/); return m ? `${+m[2]}/${+m[3]}` : ''; };

function table(rows){ if (!rows.length) return '<p class="empty">매물이 없어요</p>';
  return `<div class="tbl"><table class="rest"><tr><th>매물</th><th>상태</th><th>금액</th><th>면적·층</th><th>사진</th><th>확보</th><th>확인</th></tr>${rows.map(r => { const p = ph(r.photo);
    return `<tr data-a="resOne" data-id="${esc(r.id)}" style="cursor:pointer"><td><b>${esc(r.id)}</b><br><small>${esc(name(r))}</small></td><td><span class="rst ${r.status === '진행' ? 'go' : 'hold'}">${esc(r.status || '-')}</span></td>
      <td>${esc(won(r))}</td><td>${r.area ? esc(r.area) + '㎡' : ''}${r.floor ? ' · ' + esc(r.floor) + '층' : ''}</td><td>${p.ids.length ? '✅ ' + p.ids.length : p.folder ? '🟡' : '❌'}</td><td>${H.leadTag ? H.leadTag(r.id) : ''}</td><td><small>${md(r.checked)}</small></td></tr>`; }).join('')}</table></div>`; }
function mmBox(full){ const rows = R.rows || [], S = R.seg;
  const segs = [['진행', rows.filter(r => r.status === '진행')], ['보류', rows.filter(r => r.status === '보류')], ['사진 없음', rows.filter(r => ['진행','보류'].includes(r.status) && noPh(r))], ['전체', rows]];
  const cur = (segs.find(x => x[0] === S) || segs[0])[1];
  return `<section class="box"><div class="bh"><h3>📒 매물노트 ${full ? '' : '상세'}</h3><span class="sub">매물노트 앱에서 자동 · 읽기 전용 · 줄 누르면 상세</span></div>
    ${R.err ? `<p class="note" style="color:#B45309">${esc(R.err)}</p>` : ''}
    <div class="evseg">${segs.map(([l, a]) => `<button class="${S === l ? 'on' : ''}" data-a="resSeg" data-k="${l}">${l} ${a.length}</button>`).join('')}</div>
    ${table(full ? cur : cur.slice(0, 8))}${!full && cur.length > 8 ? `<p class="note"><a href="#resmm">전체 ${cur.length}개 보기 →</a></p>` : ''}</section>`; }
function kpis(){ const rows = R.rows || [], im = H.lbImOpen ? H.lbImOpen() : 0;
  return `<div class="resk"><div><b>${rows.length}</b><small>등록 매물</small></div><div><b>${rows.filter(r => r.status === '진행').length}</b><small>진행</small></div><div class="${im ? 'bad' : ''}"><b>${im}</b><small>임장 할 일</small></div><div><b>${rows.filter(r => ['진행','보류'].includes(r.status) && noPh(r)).length}</b><small>사진 없는 매물</small></div></div>`; }

// 1212 중개 도구(손님·계약·광고)에서 매물노트 같이 씀
H.mm = {rows: () => R.rows || [], err: () => R.err, won, name, hasPh: r => !noPh(r)};
H.ACT.resSeg = el => { R.seg = el.dataset.k; H.render(); };
H.ACT.resOne = el => { const r = (R.rows || []).find(x => String(x.id) === el.dataset.id); if (!r) return; const p = ph(r.photo);
  const row = (k, v) => v ? `<div class="resr"><span>${k}</span><b>${esc(v)}</b></div>` : '';
  H.open(`<h3>${esc(r.id)} · ${esc(name(r))}</h3><div class="resd">${row('상태', r.status)}${row('종류', [r.type, r.subType, r.deal].filter(Boolean).join(' · '))}${row('금액', won(r) + (r.fee ? ` · 관리비 ${r.fee}` : ''))}
    ${row('위치', [r.gu, r.dong, r.loc].filter(Boolean).join(' '))}${row('면적', r.area ? r.area + '㎡' + (r.supplyArea ? ` (공급 ${r.supplyArea}㎡)` : '') : '')}${row('층', r.floor ? r.floor + (r.totalFloor ? '/' + r.totalFloor : '') + '층' : '')}
    ${row('방·욕실', r.rooms ? `방 ${r.rooms} · 욕실 ${r.baths || '-'}` : '')}${row('입주', r.moveIn)}${row('주차·엘베', [r.parking, r.elevator].filter(Boolean).join(' · '))}${row('특징', r.feature)}${row('메모', r.memo)}${row('담당', r.agent)}${row('등록·확인', [md(r.regDate), md(r.checked)].filter(Boolean).join(' · '))}</div>
    ${p.ids.length ? `<div class="resph">${p.ids.slice(0, 8).map(id => `<a href="https://drive.google.com/file/d/${encodeURIComponent(id)}/view" target="_blank" rel="noopener"><img src="https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w300" loading="lazy" alt=""></a>`).join('')}</div>` : '<p class="note">사진 없음 · 임장 요청으로 받아요</p>'}
    <p class="note">🔒 집주인 연락처·상세 주소는 매물노트 앱에서만 보여요</p><div class="sacts"><button type="button" class="btn ghost" data-a="close">닫기</button></div>`); };


/* 실장님(하진 레이블)께 임장 요청할 것: 진행·보류인데 사진 없고 요청도 안 간 매물 */
function reqBox(){ const ask = H.lbImMm ? H.lbImMm() : new Set(), rows = (R.rows || []).filter(r => ['진행','보류'].includes(r.status) && noPh(r) && !ask.has(String(r.id)));
  return `<section class="box"><div class="bh"><h3>📨 하진 레이블에 요청할 것 ${rows.length ? `<b class="stbd">${rows.length}</b>` : ''}</h3><span class="sub">사진 없는 매물 · 아직 임장 요청 안 감</span></div>
    ${rows.length ? rows.map(r => `<div class="rreq"><div><b>${esc(r.id)}</b> <small>${esc(name(r))} · ${esc(r.status)}</small></div><button class="btn sm" style="background:#0F766E;border-color:#0F766E" data-a="resAsk" data-id="${esc(r.id)}">🏠 실장님께 임장 요청</button></div>`).join('') : '<p class="note">요청할 매물이 없어요 👍</p>'}</section>`; }
H.ACT.resAsk = async el => { const r = (R.rows || []).find(x => String(x.id) === el.dataset.id); if (!r) return;
  const urg = confirm('급한 매물인가요? (확인 = 3일 안 · 취소 = 이번 주 안)');
  const v = {addr: [r.gu, r.dong, r.loc].filter(Boolean).join(' ') || name(r), purpose: name(r), needs: '사진 (거실·주방·욕실·외관)', mm_id: String(r.id), due: urg ? H.imDue3() : H.imWeekDue(), requested_by: '대표님', memo: urg ? '[급함]' : null};
  const {error} = await H.sb.from('imjang').insert(v); if (error) return H.toast('요청을 넣지 못했어요 · ' + (error.message || ''));
  H.toast('하진 레이블 임장 요청에 올렸어요'); if (H.lbLoad) await H.lbLoad(); H.render(); };
H.view('resreq', {label:'📨 요청할 것', owner:true, async load(){ await Promise.all([H.resLoad(), H.lbLoad ? H.lbLoad() : null]); }, render(){ return reqBox(); }});
H.view('resim', {label:'🏠 임장', async load(){ if (H.lbLoad) await H.lbLoad(); }, render(){ return H.lbImBox ? H.lbImBox(false) : ''; }});

H.view('reshome', {label:'홈', async load(){ await Promise.all([H.resLoad(), H.lbLoad ? H.lbLoad() : null]); },
  render(){ return kpis() + (H.S.owner ? reqBox() : '') + `<div class="resg">${H.lbImBox ? H.lbImBox(true) : ''}${mmBox(false)}</div>`; }});
H.view('resmm', {label:'📒 매물노트', async load(){ await Promise.all([H.resLoad(), H.leadLoad ? H.leadLoad().catch(() => {}) : null]); }, render(){ return (H.leadReview ? H.leadReview() : '') + mmBox(true); }});
})(window.HQ);
