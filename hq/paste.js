/* 예약글(계약서) 붙여넣기 → 클린 현장 칸 자동 채우기
   리츠 계약서 양식(◈ 항목 : 값) 기준. 양식이 조금 달라도 날짜·시간·금액·주소는 최대한 찾아요. */
(function(H){
const won = s => { if (!s) return null; s = String(s).replace(/,/g,'');
  let m = s.match(/(\d+(?:\.\d+)?)\s*만\s*(\d+)?\s*천?/); if (m) return Math.round(parseFloat(m[1])*10000 + (m[2] ? +m[2]*1000 : 0));
  m = s.match(/(\d{4,})\s*원?/); return m ? +m[1] : null; };
const after = (t, keys) => { for (const k of keys) { const m = t.match(new RegExp(k + '\\s*(?:[:：]\\s*|(?=\\d))([^\\n]*)')); if (m && m[1].trim()) return m[1].trim(); } return ''; };
// 1213f: 계약서 속 약속 내용 → [무상]/[확인]/[미선택]/[안내] 한 줄씩 (현장 카드·직원 앱에 보임)
H.parseTerms = (raw) => {
  const SEC = [[/무상\s*A\s*\/?\s*S/, '안내', '무상 A/S: '], [/무상\s*서비스/, '무상'], [/유상\s*서비스|미선택|옵션/, '미선택'], [/확인\s*사항|추가\s*품목/, '확인'], [/안내\s*사항|유의\s*사항/, '안내']];
  const out = []; let sec = null, pre = '', cur = null;
  const push = () => { if (cur && cur.t.trim()) out.push(`[${cur.s}] ${cur.t.replace(/\s+/g, ' ').trim()}`); cur = null; };
  String(raw || '').replace(/\r/g, '').split('\n').forEach(l0 => {
    const l = l0.replace(/^\s*(->|→|=>)\s*/, '').replace(/^[\s◈◆■□●•·\-*]+/, '').trim(); if (!l) return;
    const arrowL = /^\s*(->|→|=>)/.test(l0);
    const hd = l.length <= 24 && !/^\d+\s*\)/.test(l) && SEC.find(([re]) => re.test(l));
    if (hd) { push(); sec = hd[1]; pre = hd[2] || ''; return; }
    if (/^◈|^◆/.test(l0.trim()) || /\s:\s|[:：]\s*\S/.test(l) && !/^\d+\s*\)/.test(l) && !arrowL) { push(); sec = null; return; }   // 다른 항목(계약 금액 등) 시작
    if (!sec) return;
    const arrow = /^\s*(->|→|=>)/.test(l0), num = /^\d+\s*\)\s*/.test(l), dot = /^\s*[•·]/.test(l0);
    const txt = l.replace(/^(->|→|=>)\s*/, '').replace(/^\d+\s*\)\s*/, '');
    if (!cur || num || dot || (!arrow && sec === '미선택')) { push(); cur = {s: sec, t: pre + txt}; pre = ''; }
    else cur.t += (arrow || sec === '무상' || sec === '확인' ? ' → ' : ' ') + txt;
  });
  push();
  return out.join('\n');
};
// 1213b: 리츠 견적서(이미지) 양식 — 왼쪽 '수신' 칸만 읽고 오른쪽 '공급자'(우리 회사 주소·전화)는 버림
const OURS = /연수로\s*367|010[-\s.]?7193[-\s.]?2246|earningplace/i;
const cutR = v => String(v || '').split(/\s(?:상호|사업자|주소|연락처|earningplace|\S+@\S+)/)[0].trim();
const line = (t, k) => { const m = t.match(new RegExp('(?:^|\\n)\\s*' + k + '\\s*[:：]?\\s*([^\\n]*)')); return m ? cutR(m[1]) : ''; };
H.parseQuote = (t) => {
  const o = {}, memo = [], L = t.split('\n');
  // 작업일
  const wd = line(t, '작업\\s*일');
  let m = wd.match(/(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/);
  if (m) o.job_date = `${m[1]}-${String(m[2]).padStart(2,'0')}-${String(m[3]).padStart(2,'0')}`;
  m = wd.match(/(오전|오후)?\s*(\d{1,2})\s*(?:시|:)\s*(\d{1,2})?\s*(분|반)?/);
  if (m && o.job_date) { let h = +m[2], mi = m[3] ? +m[3] : (m[4]==='반' ? 30 : 0); if (m[1]==='오후' && h < 12) h += 12; o.start_time = `${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}`; }
  // 현장 주소 (다음 줄이 건물명·층이면 붙임)
  const i = L.findIndex(l => /^\s*현\s*장\s/.test(l));
  if (i >= 0) { let a = cutR(L[i].replace(/^\s*현\s*장\s*[:：]?\s*/, '')); const nx = L[i+1] && cutR(L[i+1]);
    if (nx && !/^(건\s*명|작업\s*일|연락처|받는)/.test(nx)) a += ' ' + nx; if (!OURS.test(a)) o.address = a.trim(); }
  // 건명 → 종류·평수
  const nm = line(t, '건\\s*명'); const py = (nm.match(/(\d+(?:\.\d+)?)\s*평/) || [])[1];
  const kind = (nm.match(/(이사청소|입주청소|거주청소|준공청소|시설청소|상가청소|사무실청소|정기청소|특수청소|외벽청소|에어컨청소)/) || [])[1] || (nm.replace(/\(.*?\)/g,'').replace(/\s/g,'').match(/(\S*청소)/) || [])[1];
  if (kind) o.kind = kind.replace(/^(상가|사무실|아파트)(?=\S+청소)/, '');
  let area = ''; if (o.address) { const a = o.address.replace(/^(부산광역시|부산시|부산)\s*/,''); const g = a.match(/(\S+[구군])\s+(\S+?[동읍면리가로길])(?=\s|\d|$)/); area = g ? `${g[1]} ${g[2]}` : a.split(' ').slice(0,2).join(' '); }
  o.title = [area, nm.replace(/\(\s*\d+(?:\.\d+)?\s*평\s*\)/, '').trim(), py ? py + '평' : ''].filter(Boolean).join(' ');
  if (py) o.headcount = +py <= 20 ? 2 : +py <= 32 ? 3 : 4;
  // 작업 항목 → 팀 공개 메모
  const items = L.filter(l => /^\s*\d\s+\S.*\d회/.test(l)).map(l => l.replace(/^\s*\d\s+[、,.]?\s*/, '').replace(/\s*\d+회.*$/, '').trim());
  if (items.length) o.public_note = items.join(' / ');
  // 금액
  const amt = k => { const x = t.match(new RegExp(k + '[^\\n\\d]*([\\d,.]{5,})\\s*[원윈월]')); return x ? won(x[1].replace(/\\./g, ',')) : null; };
  const sup = amt('공급\\s*가액'), vat = amt('부가세\\s*\\(?10%\\)?'), sum = amt('견적\\s*합계'), bal = amt('잔\\s*금');
  o.total_amount = sum || (sup != null ? sup + (vat || 0) : null);
  m = t.match(/예약금\s*([\d,.]+\s*만\s*원?|[\d,]{5,}\s*원)/); o.deposit_amount = m ? won(m[1]) : null;
  if (o.total_amount == null && bal != null) o.total_amount = bal + (o.deposit_amount || 0);   // 1217: 합계를 못 읽으면 잔금+예약금
  if (o.total_amount != null) o.balance_amount = o.total_amount - (o.deposit_amount || 0);
  if (vat) memo.push('부가세 포함'); if (/세금계산서/.test(t)) memo.push('세금계산서 발행');
  const no = (t.match(/견적번호\s*([\d\-]+)/) || [])[1]; if (no) memo.push('견적 ' + no);
  // 고객
  const who = line(t, '받는\\s*분').replace(/\s*(귀하|님)\s*$/, ''); const ph = (line(t, '연락처').match(/0\d{1,2}[-\s.]?\d{3,4}[-\s.]?\d{4}/) || [])[0];
  if (who) o.cust_name = who; if (ph && !OURS.test(ph)) o.cust_phone = ph.replace(/[\s.]/g,'-');
  if (memo.length) o.admin_memo = memo.join(' · ');
  return o;
};
H.parseOrder = (raw) => {
  const t = String(raw || '').replace(/\r/g,'').replace(/[ \t]+/g,' ');
  if (/견적번호|QUOTATION|견\s*적\s*서/.test(t)) { const q = H.parseQuote(t), tm = H.parseTerms(raw); if (tm) q.terms = tm; return q; }
  const o = {}, memo = [];
  // 날짜
  let m = t.match(/(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/) || t.match(/(\d{4})[.\-/]\s*(\d{1,2})[.\-/]\s*(\d{1,2})/);
  if (m) o.job_date = `${m[1]}-${String(m[2]).padStart(2,'0')}-${String(m[3]).padStart(2,'0')}`;
  else { m = t.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/); if (m) { const now = new Date(); let y = now.getFullYear(); if (+m[1] < now.getMonth()+1 - 6) y++; o.job_date = `${y}-${String(m[1]).padStart(2,'0')}-${String(m[2]).padStart(2,'0')}`; } }
  // 시간
  const tl = after(t, ['시작 ?시간','시간']) || (t.match(/(오전|오후|아침|저녁)\s*\d{1,2}\s*시[^\n]*/)||[''])[0];
  m = tl.match(/(오전|오후|아침|저녁)?\s*(\d{1,2})\s*(?:시|:)\s*(\d{1,2})?\s*(?:분|반)?/);
  if (m) { let h = +m[2], mi = m[3] ? +m[3] : (/반/.test(tl) ? 30 : 0); if ((m[1]==='오후'||m[1]==='저녁') && h < 12) h += 12; o.start_time = `${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}`; }
  // 주소: '서비스 주소' 다음 줄 또는 같은 줄
  { const re = /주소\s*[:：]?\s*\n?\s*([^\n◈]+)/g; let x; while ((x = re.exec(t))) { if (!OURS.test(x[1])) { o.address = x[1].trim(); break; } } }
  // 종류 · 타입 · 평형
  const kind = after(t, ['서비스 종류','종류']).replace(/\s/g,''); if (kind) o.kind = kind;
  const typ = after(t, ['서비스 타입','타입','건물']);
  const py = (after(t, ['서비스 평형','평형','평수']).match(/(\d+(?:\.\d+)?)/)||[])[1];
  // 지역: 주소에서 구·동
  let area = '';
  if (o.address) { const a = o.address.replace(/^(부산광역시|부산시|부산)\s*/,''); const g = a.match(/(\S+[구군])\s+(\S+?[동읍면리가])(?=\s|\d|$)/); area = g ? `${g[1]} ${g[2]}` : a.split(' ').slice(0,2).join(' '); }
  o.title = [area, typ, kind, py ? py + '평' : ''].filter(Boolean).join(' ');
  if (py) o.headcount = +py <= 20 ? 2 : +py <= 32 ? 3 : 4;
  // 구조 → 팀 공개 메모
  const rooms = after(t, ['방 ?개수']), bath = after(t, ['화장실 ?개수']), ver = after(t, ['베란다 ?개수']);
  const pub = [rooms && rooms.replace(/\s+/g,''), bath && '화장실 ' + bath.replace(/\s+/g,''), ver && '베란다 ' + ver.replace(/\s+/g,'')].filter(Boolean);
  if (/주차비/.test(t)) pub.push('주차비 별도');
  if (pub.length) o.public_note = pub.join(' · ');
  // 금액
  const tot = after(t, ['계\\s*약\\s*금\\s*액','총\\s*금\\s*액','합\\s*계','금\\s*액']); o.total_amount = won(tot);
  m = t.match(/예약금\s*[:：]?\s*([\d,.]+\s*만?\s*원?)/); o.deposit_amount = m ? won(m[1]) : null;
  if (o.total_amount != null) o.balance_amount = o.total_amount - (o.deposit_amount || 0);
  if (/현금가/.test(tot)) memo.push('현금가');
  if (/VAT|부가세/.test(t)) memo.push('카드·현금영수증 시 VAT 10% 별도');
  // 고객 (관리 메모에만 · 직원에게 안 보임)
  const nm = after(t, ['고객님? ?성함','성함','고객명']).replace(/\s*님$/,''), ph = after(t, ['고객님? ?연락처','연락처']);
  if (nm) o.cust_name = nm; if (ph) o.cust_phone = (ph.match(/0\d{1,2}[-\s.]?\d{3,4}[-\s.]?\d{4}/)||[ph])[0].replace(/[\s.]/g,'-');
  if ((nm || ph) && H.S && H.S.needV19) memo.unshift(`고객 ${[nm, ph].filter(Boolean).join(' ')}`);   // 업데이트 전엔 메모로
  if (memo.length) o.admin_memo = memo.join(' · ');
  { const tm = H.parseTerms(raw); if (tm) o.terms = tm; }
  return o;
};
const LABEL = {terms:'약속 내용', job_date:'날짜', start_time:'시간', title:'현장 이름', kind:'종류', headcount:'인원', address:'주소', public_note:'구조 메모', total_amount:'계약 금액', deposit_amount:'예약금', balance_amount:'잔금', admin_memo:'메모', cust_name:'고객 이름', cust_phone:'고객 전화'};
H.ACT.jobPaste = () => {
  const f = document.querySelector('#sheet form[data-f="job"]'), ta = document.getElementById('jpaste'), out = document.getElementById('jpaste-out');
  if (!f || !ta) return;
  if (!ta.value.trim()) { out.textContent = '예약글을 먼저 붙여넣어 주세요'; return; }
  const o = H.parseOrder(ta.value), got = [];
  Object.entries(o).forEach(([k, v]) => { const el = f.elements[k]; if (!el || v == null || v === '') return; el.value = v; el.classList.add('filled'); got.push(LABEL[k] || k); el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true})); });
  if (!f.querySelector('[name="teams"]:checked')) { const ops = f.querySelector('[name="teams"][value="OPS"]'); if (ops) ops.checked = true; }
  out.innerHTML = got.length ? `✅ 채웠어요: ${got.join(' · ')}<br><small>인원은 평수로 넣은 추천값이에요. 확인하고 [올리기]만 누르면 돼요.</small>` : '찾은 내용이 없어요. 양식을 확인해 주세요.';
  const d = ta.closest('details'); if (d && got.length) d.open = false;
};
// 1213a: 캡처 사진 → 글 읽기(휴대폰 안에서 처리, 키 필요 없음) → 위 파서로 채우기
let tessP = null;
const tess = () => tessP || (tessP = new Promise((ok, no) => { if (window.Tesseract) return ok(window.Tesseract);
  const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  s.onload = () => ok(window.Tesseract); s.onerror = () => { tessP = null; no(new Error('글 읽기 도구를 못 불러왔어요')); }; document.head.appendChild(s); }));
// 1217: 휴대폰 세로 캡처가 줄어들어 숫자를 못 읽던 문제 → 가로 1600px로 키우고, 주황·파랑 글자(금액)도 진하게 (밝은 바탕은 RGB 중 가장 어두운 값, 어두운 바탕은 뒤집기)
const prep = file => new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image();
  im.onload = () => { let sc = Math.max(1, 1600 / im.width); if (im.height * sc > 7000) sc = 7000 / im.height;
    const c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
    const x = c.getContext('2d', {willReadFrequently: true}); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
    try { const d = x.getImageData(0, 0, c.width, c.height), a = d.data; let L = 0, n = 0;
      for (let k = 0; k < a.length; k += 4 * 97) { L += a[k] * .3 + a[k + 1] * .59 + a[k + 2] * .11; n++; }
      const dark = L / n < 110, h = new Uint32Array(256), v = new Uint8Array(a.length / 4);
      for (let k = 0, q = 0; k < a.length; k += 4, q++) { const m = dark ? 255 - Math.max(a[k], a[k + 1], a[k + 2]) : Math.min(a[k], a[k + 1], a[k + 2]); v[q] = m; h[m]++; }
      let lo = 0, hi = 255, acc = 0; const N = v.length; for (let g = 0; g < 256; g++) { acc += h[g]; if (acc > N * .02) { lo = g; break; } } acc = 0; for (let g = 255; g >= 0; g--) { acc += h[g]; if (acc > N * .02) { hi = g; break; } }
      const sp = Math.max(1, hi - lo); for (let k = 0, q = 0; k < a.length; k += 4, q++) { const y = Math.max(0, Math.min(255, (v[q] - lo) * 255 / sp)); a[k] = a[k + 1] = a[k + 2] = y; }
      x.putImageData(d, 0, 0); } catch (_) {}
    ok(c); };
  im.onerror = () => no(new Error('사진을 열지 못했어요')); im.src = u; });
const clean = t => String(t || '')
  .replace(/[|¦]/g, '').replace(/[ \t]+/g, ' ')
  .replace(/\s*[;:：]\s*/g, ' : ').replace(/(\d) ?, ?(\d{3})/g, '$1,$2')
  .replace(/(\d) (\d{1,2}) ?(월|일|시)/g, '$1$2$3').split('\n').map(l => l.trim().replace(/^[^0-9A-Za-z가-힣\[(]+\s*/, '')).filter(Boolean).join('\n');
H.CHANGE.jobImg = async (el) => {   // 1213e: 사진 여러 장(계약서가 길어 2~3장 캡처) 한 번에
  const files = [...(el.files || [])]; if (!files.length) return;
  const lab = el.closest('.jpimg'), out = document.getElementById('jpaste-out'), ta = document.getElementById('jpaste');
  const set = m => { if (out) out.textContent = m; };
  lab.classList.add('busy'); set('사진 글 읽는 중… (처음엔 10~30초 걸려요)');
  try {
    const T = await tess(), parts = [];
    for (let k = 0; k < files.length; k++) {
      const cv = await prep(files[k]), tag = files.length > 1 ? `${k + 1}/${files.length}장 ` : '';
      const r = await T.recognize(cv, 'kor+eng', { logger: g => { if (g.status === 'recognizing text') set(`사진 글 읽는 중… ${tag}${Math.round(g.progress * 100)}%`); } });
      const x = clean(r && r.data && r.data.text); if (x) parts.push(x);
    }
    const txt = parts.join('\n');
    if (!txt) { set('글을 못 찾았어요. 계약서 글 부분이 잘 보이게 다시 캡처해 주세요'); return; }
    ta.value = txt; H.ACT.jobPaste();
    if (out) out.innerHTML += `<br><small>📷 사진 ${files.length}장에서 읽은 거라 날짜·금액·전화는 한 번 더 봐 주세요. 계약서가 길면 캡처 여러 장을 한 번에 고르세요.</small>`;
    const d = ta.closest('details'); if (d) d.open = true;
  } catch (x) { set('읽지 못했어요: ' + (x && x.message || x) + ' · 글 붙여넣기로 해 주세요'); }
  finally { lab.classList.remove('busy'); el.value = ''; }
};
// 약속 내용 박스 (HQ 현장 카드)
H.termsBox = (txt) => { const T = {무상:['🎁 무상 서비스 (꼭 해 드려요)','ok'], 확인:['⚠️ 현장에서 확인할 것','ch'], 미선택:['🚫 고객님이 안 고른 유상 옵션 (하지 않아요)','no'], 안내:['ℹ️ 안내','inf']};
  const g = {}; String(txt || '').split('\n').forEach(l => { const m = l.match(/^\s*\[(무상|확인|미선택|안내)\]\s*(.+)/); const k = m ? m[1] : '안내', v = m ? m[2] : l.trim(); if (v) (g[k] = g[k] || []).push(v); });
  const ks = Object.keys(T).filter(k => g[k]); if (!ks.length) return '';
  return `<div class="tmbx"><b>📄 고객님과 약속한 내용</b>${ks.map(k => `<div class="g ${T[k][1]}">${T[k][0]}</div><ul>${g[k].map(v => `<li>${H.esc(v)}</li>`).join('')}</ul>`).join('')}</div>`; };
})(window.HQ);
