/* 일정 (통합 일정판) */
(function(H){
const {esc, md, won, ymd, parse, addDays, DOW, I, sb} = H;
const V = H.V = H.V || {};
V.sched = {anchor: new Date(H.today().getFullYear(), H.today().getMonth(), 1), sel: ymd(H.today()), f: {clean:true, res:true, ntc:true, me:true, avail:false}, side:'day', mode:'month'};
const st = () => V.sched;
const gridRange = () => { const a = st().anchor; const s = addDays(a, -a.getDay()); const last = new Date(a.getFullYear(), a.getMonth()+1, 0); const e = addDays(last, 6 - last.getDay()); return [s, e]; };

H.view('sched', {label:'일정',
  async load(){ const [s, e] = gridRange(); await Promise.all([H.loadRange(s, e), H.loadFeed(), H.S.owner ? loadPunch(s, e) : null]); },
  render(){
    const S = H.S, v = st(), [gs, ge] = gridRange(), today = ymd(H.today());
    const newRep = (S.reports||[]).filter(r=>!r.checked_at).length;
    const head = `<div class="bh"><h3>${v.anchor.getFullYear()}년 ${v.anchor.getMonth()+1}월</h3>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        <div class="chips">${[['clean','클린','var(--clean)'],['res','부동산','var(--res)'],['ntc','공지','var(--notice)'],['me','내 일정','var(--me)'],['avail','가능·불가일','#86EFAC']].map(([k,l,c])=>`<label><input type="checkbox" data-c="schedF" value="${k}" ${v.f[k]?'checked':''}><span><i style="background:${c}"></i>${l}</span></label>`).join('')}</div>
        <div class="seg"><button data-a="schedMode" data-m="month" aria-pressed="${v.mode==='month'}">달력</button><button data-a="schedMode" data-m="list" aria-pressed="${v.mode==='list'}">목록</button></div>
        <button class="btn ghost sm" data-a="schedNav" data-n="-1" aria-label="이전 달">${I('left')}</button><button class="btn ghost sm" data-a="schedNav" data-n="0">오늘</button><button class="btn ghost sm" data-a="schedNav" data-n="1" aria-label="다음 달">${I('right')}</button>
        <button class="btn sm only-pc" data-a="addMenu">${I('plus')}올리기</button></div></div>`;
    let body = '';
    if (v.mode === 'month') {
      let h = `<div class="cal"><table><thead><tr>${DOW.map((d,i)=>`<th style="${i===0?'color:#EF4444':i===6?'color:#3B82F6':''}">${d}</th>`).join('')}</tr></thead><tbody>`;
      for (let d = new Date(gs); d <= ge; d = addDays(d, 1)) {
        if (d.getDay() === 0) h += '<tr>';
        const s = ymd(d); const items = dayItems(s);
        const av = v.f.avail ? (S.avail||[]).filter(a=>a.day===s) : [];
        const ok = av.filter(a=>a.kind==='ok' && H.P(a.staff_id).team !== 'RES').length, no = av.filter(a=>a.kind==='no' && H.P(a.staff_id).team !== 'RES').length;
        // 1104D: 칸에는 색 막대만 (카카오워크처럼) — 제목·인원은 아래 하루 목록에서
        const rw = v.f.res ? (S.avail||[]).filter(a => a.day === s && a.kind === 'work' && H.P(a.staff_id).team === 'RES') : [];
        const bd = H.S.owner ? bossDay(s) : null;
        const bars = (bd ? [{cls: bd.rest && !bd.p.length ? 'brest' : 'boss'}] : []).concat(items);
        h += `<td data-a="schedPick" data-d="${s}" class="${d.getMonth()!==v.anchor.getMonth()?'out':''} ${s===today?'t':''} ${s===v.sel?'sel':''} ${d.getDay()===0?'su':d.getDay()===6?'sa':''}"><span class="n">${d.getDate()}</span>${v.f.avail&&(ok||no)?`<span class="av">${ok?'○'+ok:''}${no?' <span style="color:var(--warn)">✕'+no+'</span>':''}</span>`:''}
          <div class="bars">${bars.slice(0,4).map(x=>`<i class="${x.cls}"></i>`).join('')}${bars.length>4?`<small>+${bars.length-4}</small>`:''}</div>
          <div class="chips2">${bd ? `<i class="${bd.rest && !bd.p.length ? 'brest' : 'boss'}"></i>` : ''}${items.slice(0,2).map(x=>`<em class="${x.cls}">${esc(shortName(x))}</em>`).join('')}${items.length>2?`<small>+${items.length-2}</small>`:''}</div></td>`;
        if (d.getDay() === 6) h += '</tr>';
      }
      body = monthSum(v.anchor) + h + `</tbody></table></div><div class="legend"><span><i style="background:var(--clean)"></i>인원 완료</span><span><i style="background:var(--cleanl)"></i>모집 중</span><span><i style="background:var(--prt)"></i>도급</span><span><i style="background:var(--res)"></i>부동산 직원</span><span><i style="background:var(--notice)"></i>공지</span><span><i style="background:var(--me)"></i>내 일정</span>${H.S.owner ? '<span><i style="background:#10B981"></i>대표 근무</span><span><i style="background:#DB2777"></i>대표 휴무</span>' : ''}</div>`;
    } else {
      const days = {}; for (let d = new Date(v.anchor); d.getMonth() === v.anchor.getMonth(); d = addDays(d,1)) { const s = ymd(d); const its = dayItems(s); if (its.length) days[s] = its; }
      body = Object.keys(days).map(s => `<div class="ptitle" style="${s===today?'color:var(--info)':''}">${md(s)}${s===today?' · 오늘':''}</div>` + dayCards(s)).join('') || '<p class="empty">이 달 일정이 없어요</p>';
    }
    const side = `<div class="tabsr" role="tablist">
        <button role="tab" data-a="schedSide" data-s="day" aria-selected="${v.side==='day'}">${md(v.sel)}</button>
        <button role="tab" data-a="schedSide" data-s="rep" aria-selected="${v.side==='rep'}">보고함${newRep?`<span class="cnt">${newRep}</span>`:''}</button>
        <button role="tab" data-a="schedSide" data-s="ntc" aria-selected="${v.side==='ntc'}">공지</button></div>
      ${v.side==='day' ? daySide(v.sel) : v.side==='rep' ? repView() : ntcView()}`;
    return `<div class="gside"><section class="box">${head}${body}</section><section class="box dayside" id="dayside">${side}</section></div>`;
  },
  after(){ if (st().side === 'rep') loadRepPhotos();
    // 1108e: 폰에서 달력 좌우로 밀면 달 넘기기
    const c = document.querySelector('.cal'); if (c && !c._sw) { c._sw = 1; let sx = 0, sy = 0;
      c.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive:true});
      c.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 60 && Math.abs(dy) < 50) H.ACT.schedNav({dataset:{n: dx < 0 ? 1 : -1}}); }, {passive:true}); } }
});

function jobMeta(j){
  const ap = H.crewN(j);   // 확정 직원 + 대표 + 외부지원
  const today = ymd(H.today());
  let cls = j.status==='quote' ? 'quote' : j.kind === '용달' ? 'truck' : H.isPartner(j) ? 'prt' : (j.status==='open' && ap < j.headcount) ? 'open' : 'clean';
  if (j.status === 'cancelled') cls += ' cancelled'; if (j.status === 'done') cls += ' done';
  let badge = '';
  if ((j.job_date < today || j.status === 'done') && j.status !== 'cancelled' && j.status !== 'quote') {
    const p = H.promoState(j);
    badge = p.photo <= 0 && !H.photosOf(j.id).length ? '<em class="w">📷 사진 없음</em>' : p.done ? '<em>📣 홍보 끝</em>' : `<em>📣 홍보 ${p.cnt}/${p.total}</em>`;
  } else if (j.status === 'open' && ap < j.headcount) badge = `<em class="w">👥 ${ap}/${j.headcount}</em>`;
  else if (j.status !== 'cancelled' && j.status !== 'quote') badge = `<em>👥 ${ap}명 완료</em>`;
  const st2 = j.status==='quote' ? '견적 중' : j.status==='cancelled' ? '취소' : j.status==='done' ? '마감' : H.isPartner(j) ? '도급' : ap >= j.headcount ? '인원 완료' : '모집 중';
  return {cls, badge, st: st2};
}
// 1108: PC 달력 칸 글자 블록용 짧은 이름 (동네·건물만)
function shortName(x){ let t = String(x.title||'').replace(/^[🔁📢🏢]\s*/u,'').trim();
  if (/^용달 · /.test(t)) return t.replace(/^용달 · /,'').replace(/\s*→\s*/,'→');
  if (x.cls === 'res' && t.includes(' · ')) { const [n, r] = t.split(' · '); return (n.length >= 3 ? n.slice(1) : n) + ' ' + (r||'').split(' ')[0]; }
  t = t.replace(/^(부산|창원|김해|울산|양산|경남)\s+/,'').replace(/^\S+(구|군)\s+/,'').replace(/(부분인테리어|인테리어|이사|입주|퇴실|정기|상가|사무실|공사후)?청소/g,'').replace(/\s+/g,' ').trim();
  return t.split(' ').slice(0,2).join(' ') || x.title; }
function dayItems(s){
  const S = H.S, f = st().f, out = [];
  if (f.clean) (S.jobs||[]).filter(j=>j.job_date===s).forEach(j=>{ const m = jobMeta(j); out.push({t:j.start_time||'', cls:m.cls + (j.created_by ? ' byhj' : ''), k:'j'+j.id, crew:(j.assignments||[]).filter(a=>a.status==='approved').map(a=>H.P(a.staff_id).name).concat(j.boss_on?['대표']:[]), title:(j.series_id?'🔁 ':'')+j.title, sub:[j.start_time?j.start_time.slice(0,5):'', m.st].filter(Boolean).join(' · '), badge:(j.created_by ? `<em class="hjb">${esc(String(j.created_by).slice(-2))} 등록${!j.owner_ok_at && H.S.owner ? ' · 확인 전' : ''}</em>` : '') + m.badge, card:()=>jobCard(j)}); });
  (S.events||[]).filter(e=>e.ev_date===s).forEach(e=>{
    if (e.staff_id && f.res && e.show_boss) out.push({t:e.ev_time||'', cls:'res', k:'e'+e.id, title:`${H.P(e.staff_id).name} · ${e.kind}${e.maemul_id?' '+e.maemul_id:''}`, sub:[e.ev_time?e.ev_time.slice(0,5):'시간 무관', e.title].filter(Boolean).join(' · '), card:()=>evCard(e)});
    if (!e.staff_id && f.me) out.push({t:e.ev_time||'', cls:'myev', k:'e'+e.id, title:e.title, sub:e.ev_time?e.ev_time.slice(0,5):'시간 무관', card:()=>evCard(e)});
  });
  // 1104E: 부동산 출근도 한 사람씩 일정처럼 — 출근 시간 순서대로 섞여 나옴
  if (f.res && H.S.owner) (S.avail||[]).filter(a => a.day === s && (a.kind === 'work' || a.kind === 'ok') && H.P(a.staff_id).team === 'RES').forEach(a => {
    const [b, e] = String(a.memo||'').split('-');
    out.push({t:(b||'09:00').padStart(5,'0'), cls:'res', k:'w'+a.staff_id, title:'🏢 출근 · '+H.P(a.staff_id).name, sub:[b,e].filter(Boolean).join(' – ') || '시간 미정', card:()=>attCard(a.staff_id, s)});
  });
  if (f.ntc) (S.notices||[]).filter(n=>ymd(new Date(n.created_at))===s).forEach(n=>out.push({t:'00', cls:'ntc', k:'n'+n.id, title:'📢 '+(n.title||n.body.slice(0,20)), sub:'공지', ntc:true}));
  return out.sort((a,b)=>a.t.localeCompare(b.t));
}
// 1209: 시간 무관 — 체크하면 시간 칸이 잠기고 비워서 저장(null)
const tmField = (name, v, extra='') => { const any = !v; return `<div class="field"><label>시간</label><input type="time" name="${name}" value="${(v||'').slice(0,5)}" ${any?'disabled':''} ${extra}><label class="anyt"><input type="checkbox" data-c="anyT" ${any?'checked':''}>시간 무관</label></div>`; };
H.CHANGE.anyT = el => { const i = el.closest('.field').querySelector('input[type=time]'); i.disabled = el.checked; if (el.checked) i.value = ''; else { i.value = i.value || '09:00'; i.focus(); } };
function dayBox(x){
  const on = st().open === x.k;
  // 1108e: 왼쪽 시간 + 함께 가는 사람 동그라미
  const tm = /^\d\d:\d\d/.test(x.t) ? x.t.slice(0,5) : '', hh = tm ? +tm.slice(0,2) : -1;
  const tmBox = `<div class="dtm">${tm ? `${tm}<small>${hh < 12 ? '오전' : hh < 18 ? '오후' : '저녁'}</small>` : '<span class="any">시간<br>무관</span>'}</div>`;
  const crew = (x.crew||[]).length ? `<div class="dcr">${x.crew.slice(0,4).map((n,i)=>`<span class="c${i%3}">${esc(String(n).slice(-2))}</span>`).join('')}${x.crew.length>4?`<small>+${x.crew.length-4}</small>`:''}</div>` : '';
  return `<div class="dbx ${x.cls}${on?' on':''}" data-a="${x.ntc?'schedSide':'dayOpen'}" data-s="ntc" data-k="${x.k}">${tmBox}<div class="dbd"><div class="dt"><b>${esc(x.title)}</b></div>${(()=>{ const sb2 = String(x.sub||'').replace(/^\d\d:\d\d( · | – )?/,'').replace(/^종일$/,''); return sb2 ? `<div class="ds">${esc(sb2)}</div>` : ''; })()}${crew || x.badge ? `<div class="dft">${crew}${x.badge||''}</div>` : ''}</div></div>${on && x.card ? `<div class="dbx-d">${x.card()}</div>` : ''}`;
}
// 1108e: 이번 달 요약 (폰 달력 위)
function monthSum(a){
  const y = a.getFullYear(), m = a.getMonth(), inM = d => { const t = parse(d); return t.getFullYear() === y && t.getMonth() === m; };
  const js = (H.S.jobs||[]).filter(j => inM(j.job_date) && j.status !== 'cancelled' && j.status !== 'quote');
  const today = ymd(H.today()), left = js.filter(j => j.job_date >= today && j.status !== 'done').length;
  const short = js.filter(j => j.job_date >= today && j.status === 'open' && H.crewN(j) < j.headcount).length;
  const me = (H.S.events||[]).filter(e => !e.staff_id && inM(e.ev_date)).length;
  return `<div class="msum"><span>현장 <b>${js.length}</b></span><span>남은 현장 <b>${left}</b></span>${short ? `<span class="w">인원 부족 <b>${short}</b></span>` : ''}<span>내 일정 <b>${me}</b></span></div>`;
}

/* 1104F: 부동산 출근부 — 출근 블럭 누르면 이번 달 근무 현황 */
function attCard(sid, day){
  const p = H.P(sid), d0 = parse(day), y = d0.getFullYear(), m = d0.getMonth(), today = ymd(H.today());
  const last = new Date(y, m+1, 0).getDate();
  const rows = (H.S.avail||[]).filter(a => a.staff_id === sid && parse(a.day).getFullYear() === y && parse(a.day).getMonth() === m);
  const byDay = Object.fromEntries(rows.map(a => [a.day, a]));
  const hrs = memo => { const [b, e] = String(memo||'').split('-').map(t => { const [h, mi] = (t||'').split(':').map(Number); return h + (mi||0)/60; }); return e > b ? e - b : 0; };
  const work = rows.filter(a => a.kind === 'work'), off = rows.filter(a => a.kind === 'no');
  const done = work.filter(a => a.day <= today), left = work.length - done.length;
  const h = work.reduce((t, a) => t + hrs(a.memo), 0), hDone = done.reduce((t, a) => t + hrs(a.memo), 0);
  const f1 = n => (Math.round(n*10)/10).toString().replace(/\.0$/, '');
  let cells = ''; const pre = new Date(y, m, 1).getDay();
  for (let i = 0; i < pre; i++) cells += '<i class="x"></i>';
  for (let n = 1; n <= last; n++) { const k = ymd(new Date(y, m, n)), a = byDay[k];
    const st = a ? (a.kind === 'work' ? 'w' : a.kind === 'no' ? 'o' : '') : '';
    cells += `<i class="${st}${k === today ? ' t' : ''}${k === day ? ' s' : ''}" title="${md(k)}${a && a.kind === 'work' ? ' ' + esc(a.memo) : a && a.kind === 'no' ? ' 휴무' : ''}">${n}</i>`; }
  return `<div class="att"><div class="att-h"><b>${esc(p.name)}</b> · ${m+1}월 출근부</div>
    <div class="att-k"><div><b>${work.length}</b>일<small>출근 (지금까지 ${done.length} · 남음 ${left})</small></div><div><b>${f1(h)}</b>시간<small>근무 예정 (지금까지 ${f1(hDone)})</small></div><div><b>${off.length}</b>일<small>휴무</small></div></div>
    <div class="att-g">${H.DOW.map(w => `<em>${w}</em>`).join('')}${cells}</div>
    <div class="att-l"><span><i class="w"></i>출근</span><span><i class="o"></i>휴무</span><span>빈칸 = 아직 안 적음</span></div></div>`;
}

/* ---------- 1104G 대표 출퇴근부 ---------- */
async function loadPunch(s, e){
  try { const [p, r] = await Promise.all([
      H.q(sb.from('boss_punch').select('id,at,kind').gte('at', s.toISOString()).lt('at', addDays(e, 1).toISOString()).order('at')),
      H.q(sb.from('boss_rest').select('day,memo').gte('day', ymd(s)).lte('day', ymd(e)))]);
    H.S.punch = p || []; H.S.brest = r || []; H.S.noV36 = false;
  } catch(_){ H.S.punch = []; H.S.brest = []; H.S.noV36 = true; }
}
const mins = t => { const d = new Date(t); return d.getHours()*60 + d.getMinutes(); };
const hmM = m => `${Math.floor(m/60)}시간${m%60 ? ' ' + (m%60) + '분' : ''}`;
function bossDay(day){
  const p = (H.S.punch||[]).filter(x => ymd(new Date(x.at)) === day);
  const rest = (H.S.brest||[]).some(r => r.day === day);
  if (!p.length && !rest) return null;
  const seg = {office:0, out:0, site:0}; let open = false;
  const now = new Date(), isToday = day === ymd(H.today());
  p.forEach((x, i) => { if (x.kind === 'off') return; const nx = p[i+1];
    const end = nx ? mins(nx.at) : isToday ? now.getHours()*60 + now.getMinutes() : null;
    if (end == null) { open = true; return; } seg[x.kind] += Math.max(0, end - mins(x.at)); });
  const offP = p.filter(x => x.kind === 'off').pop();
  return {p, rest, seg, total: seg.office + seg.out + seg.site, from: p[0] && H.hm(p[0].at), to: offP && H.hm(offP.at), miss: !isToday && p.length && !offP, open};
}
function bossBox(day){
  const b = bossDay(day), on = st().open === 'boss';
  const restBtn = `<button class="btn ghost sm" data-a="bossRest" data-d="${day}">${b && b.rest ? '휴무 표시 빼기' : '이날 대표 휴무로 표시'}</button>`;
  if (!b) return '';
  if (!b.p.length) return `<div class="dbx brest"><div class="dt"><b>대표 휴무</b></div><div class="ds">직원 달력에 분홍 점으로 보여요</div></div>`;
  const parts = [['office','사무실'],['site','현장'],['out','외근']].filter(([k]) => b.seg[k]).map(([k,l]) => l + ' ' + hmM(b.seg[k]));
  return `<div class="dbx boss${on?' on':''}" data-a="dayOpen" data-k="boss"><div class="dt"><b>대표 ${b.from} – ${b.to || (b.miss ? '퇴근 안 찍음' : '')}</b></div><div class="ds">${parts.join(' · ') || '기록 중'}</div></div>${on ? `<div class="dbx-d">${bossCard(day)}</div>` : ''}`;
}
function bossCard(day){
  const d0 = parse(day), y = d0.getFullYear(), m = d0.getMonth(), last = new Date(y, m+1, 0).getDate(), today = ymd(H.today());
  const days = []; for (let n = 1; n <= last; n++) { const k = ymd(new Date(y, m, n)); const b = bossDay(k); if (b) days.push([k, b]); }
  const work = days.filter(([, b]) => b.p.length), sum = {office:0, out:0, site:0, total:0};
  work.forEach(([, b]) => { ['office','out','site'].forEach(k => sum[k] += b.seg[k]); sum.total += b.total; });
  const h1 = mm => Math.round(mm/6)/10;
  const b = bossDay(day), tot = b && b.total || 1;
  let cells = ''; const pre = new Date(y, m, 1).getDay(); for (let i = 0; i < pre; i++) cells += '<i class="x"></i>';
  for (let n = 1; n <= last; n++) { const k = ymd(new Date(y, m, n)), x = bossDay(k);
    cells += `<i class="${x ? (x.p.length ? 'w' : 'o') : ''}${k === today ? ' t' : ''}${k === day ? ' s' : ''}">${n}</i>`; }
  return `<div class="att bat"><div class="att-h"><b>${m+1}월 내 출근부</b></div>
    <div class="att-k"><div><b>${work.length}</b>일<small>근무</small></div><div><b>${h1(sum.total)}</b>시간<small>총 근무</small></div><div><b>${h1(sum.office)}</b>시간<small>사무실</small></div></div>
    <div style="display:flex;gap:14px;font-size:12px;color:var(--sub);margin:-4px 2px 10px">${[['office',sum.office],['site',sum.site],['out',sum.out]].map(([k,v]) => `<span style="display:inline-flex;gap:4px;align-items:center">${H.bIco(k,13)}${H.BK[k][0]} <b style="color:#111">${h1(v)}</b>시간</span>`).join('')}</div>
    ${b && b.p.length ? `<div style="font-size:12px;color:var(--sub)">${md(day)} 하루</div><div class="bbar">${b.p.map((x, i) => { if (x.kind === 'off') return ''; const nx = b.p[i+1]; const e = nx ? mins(nx.at) : (day === today ? new Date().getHours()*60 + new Date().getMinutes() : mins(x.at)); return `<i style="width:${Math.max(0, e - mins(x.at))/tot*100}%;background:${H.BK[x.kind][1]}"></i>`; }).join('')}</div>
      <div style="display:flex;gap:10px;font-size:11px;color:var(--sub);margin-bottom:6px">${['office','site','out'].map(k => `<span style="display:inline-flex;gap:4px;align-items:center">${H.bIco(k,12)}${H.BK[k][0]}</span>`).join('')}</div>` : ''}
    <div class="att-g">${H.DOW.map(w => `<em>${w}</em>`).join('')}${cells}</div>
    <div style="margin-top:8px">${work.slice().reverse().slice(0, 7).map(([k, x]) => `<div class="brow"><span>${md(k)}</span><span>${x.from} – ${x.to ? x.to : x.miss ? '<b class="miss">퇴근 안 찍음</b>' : '지금'} · 사무실 ${hmM(x.seg.office)}</span></div>`).join('')}</div>
    <div class="acts" style="margin-top:8px"><button class="btn ghost sm" data-a="bossFix" data-d="${day}">시간 고치기</button>${b && b.p.length ? `<button class="btn ghost sm" style="color:#DC2626;border-color:#FECACA" data-a="bossDelDay" data-d="${day}">${md(day)} 기록 삭제</button>` : ''}</div></div>`;
}
H.ACT.bossRest = async el => { const d = el.dataset.d, on = (H.S.brest||[]).some(r => r.day === d);
  try { if (on) await H.q(sb.from('boss_rest').delete().eq('day', d)); else await H.q(sb.from('boss_rest').insert({day: d})); }
  catch(_){ return H.toast('SQL v36을 먼저 돌려주세요'); }
  H.toast(on ? '휴무 표시를 뺐어요' : '대표 휴무로 표시했어요 · 직원 달력에 분홍 점'); H._dirty = Date.now(); H.render(); };
H.ACT.bossDelDay = el => { const d = el.dataset.d, n = (bossDay(d) || {p: []}).p.length;
  H.open(`<h3>${md(d)} 출퇴근 기록 삭제</h3><p class="note">이날 찍은 기록 ${n}개를 모두 지워요. 직원 달력의 점도 같이 없어져요.</p>
    <div class="sacts"><button type="button" class="btn ghost" data-a="close">취소</button><button type="button" class="btn" style="background:#DC2626" data-a="bossDelDayOk" data-d="${d}">삭제</button></div>`); };
H.ACT.bossDelDayOk = async el => { const d = el.dataset.d, ids = (bossDay(d) || {p: []}).p.map(x => x.id);
  if (ids.length) await H.q(sb.from('boss_punch').delete().in('id', ids));
  H.close(); H.toast('삭제했어요'); st().open = null; await H.loadBossStatus(); H._dirty = Date.now(); H.render(); };
H.ACT.bossFix = el => { const d = el.dataset.d, b = bossDay(d) || {p: []};
  const row = (x, i) => `<div class="fg" style="grid-template-columns:1fr 1fr auto;align-items:end;margin-bottom:6px"><div class="field"><label>${i === 98 ? '출근 시간' : i === 99 ? (b.p.length ? '추가 (예: 퇴근)' : '퇴근 시간') : i === 0 ? '시간' : '&nbsp;'}</label><input type="time" name="t_${x.id||'n'+i}" value="${x.at ? H.hm(x.at) : ''}"></div>
    <div class="field"><label>${i === 0 || i === 98 || (i === 99 && b.p.length) ? '어디' : '&nbsp;'}</label><select name="k_${x.id||'n'+i}">${['office','site','out','off'].map(k => `<option value="${k}" ${x.kind===k?'selected':''}>${H.BK[k][0]}</option>`).join('')}</select></div>
    ${x.id ? `<label style="font-size:12.5px;padding-bottom:10px;color:#DC2626;font-weight:700;white-space:nowrap"><input type="checkbox" name="del_${x.id}"> 삭제</label>` : '<span></span>'}</div>`;
  H.open(`<form data-f="bossFix" data-d="${d}"><h3>${md(d)} 출퇴근 ${b.p.length ? '고치기' : '넣기'}</h3>${b.p.map(row).join('')}${b.p.length ? '' : row({kind:'office'}, 98)}${row({kind: 'off'}, 99)}
    <p class="note">빈 줄은 새로 넣기예요 (예: 출근 08:00 · 퇴근 19:30). 중간에 현장 간 시간도 넣으려면 저장 후 한 번 더 열어 추가하세요. 비워두면 안 넣어요.</p>${H.sacts('저장')}</form>`); };
H.FORM.bossFix = async (v, f) => { const d = f.dataset.d, b = bossDay(d) || {p: []};
  const at = t => { const [h, mi] = t.split(':').map(Number); const x = parse(d); x.setHours(h, mi, 0, 0); return x.toISOString(); };
  for (const x of b.p) { if (v.get('del_' + x.id)) { await H.q(sb.from('boss_punch').delete().eq('id', x.id)); continue; }
    const t = v.get('t_' + x.id), k = v.get('k_' + x.id); if (t && (t !== H.hm(x.at) || k !== x.kind)) await H.q(sb.from('boss_punch').update({at: at(t), kind: k}).eq('id', x.id)); }
  for (const n of ['n98','n99']) { const nt = v.get('t_' + n); if (nt) await H.q(sb.from('boss_punch').insert({at: at(nt), kind: v.get('k_' + n)})); }
  H.close(); H.toast('고쳤어요'); await H.loadBossStatus(); H._dirty = Date.now(); H.render(); };

/* ---------- 하루 패널 ---------- */
function daySide(s){
  const S = H.S;
  const items = dayItems(s);
  const av = (S.avail||[]).filter(a=>a.day===s);
  const ok = av.filter(a=>a.kind==='ok' && H.P(a.staff_id).team !== 'RES').map(a=>H.P(a.staff_id).name), no = av.filter(a=>a.kind==='no' && H.P(a.staff_id).team !== 'RES').map(a=>H.P(a.staff_id).name);
  const rw = av.filter(a => a.kind === 'work' && H.P(a.staff_id).team === 'RES');
  const hr = t => String(t||'').split('-').map(x => +x.split(':')[0]).join('–');
  return `<div class="dhd"><b>${md(s)}</b><span>${items.filter(x=>x.k[0]!=='w').length}개 일정</span></div>
    ${H.S.owner ? bossBox(s) : ''}
    ${items.map(dayBox).join('')}
    ${!items.length ? '<p class="empty">이날 일정이 없어요</p>' : ''}
    ${ok.length?`<div class="avl">이날 가능: ${ok.map(esc).join(' · ')}</div>`:''}${no.length?`<div class="avl no">이날 불가: ${no.map(esc).join(' · ')}</div>`:''}
    <div class="acts" style="margin:10px 0 0"><button class="btn sm" data-a="jobNew" data-d="${s}">+ 클린 현장</button><button class="btn sm ghost" data-a="evNew" data-d="${s}">+ 내 일정</button>${H.S.owner && !H.S.noV36 ? `<button class="btn sm ghost" data-a="bossRest" data-d="${s}">${(H.S.brest||[]).some(r => r.day === s) ? '대표 휴무 빼기' : '대표 휴무'}</button>` : ''}</div>`;
}
function dayCards(s){ const S = H.S, f = st().f;
  return (f.clean ? (S.jobs||[]).filter(j=>j.job_date===s).map(jobCard).join('') : '') + (S.events||[]).filter(e=>e.ev_date===s && ((e.staff_id && f.res && e.show_boss) || (!e.staff_id && f.me))).map(evCard).join(''); }

H.jobCard = jobCard;
function jobCard(j){
  const S = H.S;
  const ap = (j.assignments||[]).filter(a => a.status === 'approved');
  const wait = (j.assignments||[]).filter(a => a.status === 'applied');
  const boss = !!j.boss_on && !H.S.needV4;   // 대표님도 이 현장에 감 → 한 자리로 셈
  const hp = H.helpers(j);                     // 외부지원(일용직) — 이 현장에만 붙는 인원
  const left = H.prtOn(j) ? 0 : Math.max(0, j.headcount - ap.length - (boss ? 1 : 0) - hp.length);   // 도급 확정 = 인원 완료
  const pill = j.status==='cancelled' ? '<span class="pill p-mute">취소</span>' : j.status==='quote' ? '<span class="pill p-info">견적 중</span>'
    : j.status==='done' ? '<span class="pill p-mute">마감 완료</span>'
    : left===0 ? '<span class="pill p-ok">인원 완료</span>' : `<span class="pill p-warn">${left}자리 남음</span>`;
  const seen = a => a.seen_at && new Date(a.seen_at) >= new Date(j.changed_at);
  const active = j.status!=='done' && j.status!=='cancelled';
  const bossChip = boss ? `<span class="who ok">✓ ${esc(H.S.owner ? (H.S.name||'대표') : '대표님')}${active?`<button class="x" data-a="bossOn" data-j="${j.id}" aria-label="배정 빼기">✕</button>`:''}</span>` : '';   // 대표님도 직원처럼
  const people = bossChip + ap.map(a => `<span class="who ok ${seen(a)?'':'unseen'}" title="${seen(a)?'확인함 '+H.ago(a.seen_at):'아직 안 봤어요'}">${seen(a)?'✓':'!'} ${esc(H.P(a.staff_id).name)}${H.lbRoleChip ? H.lbRoleChip(j, a) : ''}${j.status!=='cancelled'?`<button class="x" data-a="unassign" data-j="${j.id}" data-s="${a.staff_id}" aria-label="배정 빼기">✕</button>`:''}</span>`).join('')
    + wait.map(a => `<span class="who wait">${esc(H.P(a.staff_id).name)} 신청<button data-a="approve" data-j="${j.id}" data-s="${a.staff_id}">승인</button><button class="no" data-a="reject" data-j="${j.id}" data-s="${a.staff_id}">거절</button></span>`).join('')
    + hp.map(x => `<span class="who ext" title="외부지원${x.src?' · '+esc(x.src):''}">외부 · ${esc(x.name)}${j.status!=='cancelled'?`<button class="x" data-a="helperDel" data-j="${j.id}" data-h="${x.id}" aria-label="외부지원 빼기">✕</button>`:''}</span>`).join('')
    + (j.status!=='cancelled' && j.status!=='quote' ? `<button class="btn ghost sm" data-a="assign" data-j="${j.id}">+ 직접 배정</button>` : '')
    + (j.status!=='cancelled' && j.status!=='quote' && !H.S.needV29 ? `<button class="btn ghost sm" data-a="helperAdd" data-j="${j.id}">+ 외부지원</button>` : '');
  const tc = H.isPartner(j) ? 'var(--prt)' : j.status==='open' && left ? 'var(--cleanl)' : 'var(--clean)';
  const phs = H.photosOf(j.id).length;
  const live = j.live_code ? `<span class="who" style="background:#EEF2FF;color:var(--navy);border-color:transparent" data-a="liveSheet" data-j="${j.id}" role="button">🔗 고객님 방 링크${j.live_views?' · '+j.live_views+'번 봄':''}</span>` : '';
  const money = (j.total_amount||j.balance_amount) ? `<span>계약금액 ${won(j.total_amount)}${j.deposit_amount?' · 예약금 '+won(j.deposit_amount):''} · 잔금 ${won(j.balance_amount)}${H.extrasSum(j)?' · 추가 '+won(H.extrasSum(j)):''}${H.refundSum(j)?` · <b style="color:#B91C1C">${esc((j.refunds||[]).map(r=>r.kind).filter((v,i,a)=>a.indexOf(v)===i).join('·'))} −${won(H.refundSum(j))}</b>`:''}${j.collector_id?` (${esc(H.P(j.collector_id).name)} ${j.collected_at?'✓ 수금':'수금 대기'})`:''}</span>` : '';
  // v30: 도급 현장인데 정산 방식·금액이 비어 있으면 빨간 알림 (누르면 금액·증빙)
  const prtMiss = H.isPartner(j) && !['cancelled','quote'].includes(j.status) && (!j.contract_mode || !(j.total_amount||j.balance_amount))
    ? `<button class="who" data-a="moneySheet" data-j="${j.id}" style="cursor:pointer;background:#FEF2F2;border-color:#FECACA;color:#B91C1C">⚠️ ${!j.contract_mode && !(j.total_amount||j.balance_amount) ? '도급 정산 방식·금액' : !j.contract_mode ? '도급 정산 방식' : '계약금액'} 안 넣음 ›</button>` : '';
  // 집 스펙 (평수 + 팀 공개 메모) — 직원·도급 화면과 같은 줄 (v30)
  const py = ((j.title||'').match(/(\d+(?:\.\d+)?)\s*평/)||[])[1];
  const spec = [py && !(j.public_note||'').includes(py+'평') ? py+'평' : '', j.public_note||''].filter(Boolean).join(' · ');
  const showPromo = j.job_date <= ymd(H.today()) && j.status !== 'cancelled' && j.status !== 'quote';
  const byN = H.byRank ? H.byRank(j) : '';
  const byBar = !j.created_by ? '' : j.owner_ok_at ? `<div class="hjok">✓ 대표님 확인 ${md(H.ymd(new Date(j.owner_ok_at)))} · ${esc(j.created_by)} 등록${byN}</div>`
    : `<div class="hjwait">🟡 ${esc(j.created_by)} 등록${byN} · 대표님 확인 전${H.S.owner ? ' · 금액·주소 한 번 봐 주세요' : ''}${H.S.owner ? `<button class="btn sm" data-a="jobOk" data-j="${j.id}">✓ 확인</button>` : ''}</div>`;
  return `<div class="card${j.created_by ? ' byhj' : ''}" style="--tc:${j.created_by ? '#0F766E' : tc}">${byBar}
    <div class="t"><span style="font-variant-numeric:tabular-nums">${j.start_time?j.start_time.slice(0,5):'시간 무관'}</span>${j.series_id?'<span title="정기 반복">🔁 </span>':''}${esc(j.title)} ${(j.target_staff||[]).length ? `<span class="tag" style="background:#FEF3C7;color:#92400E">🔒 ${esc(j.target_staff.map(id => (H.P(id)||{}).name || '').filter(Boolean).join('·'))}에게만</span> ` : ''}${(j.teams||[]).map(c=>`<span class="tag" style="background:${H.T(c).color}" title="${c}">${esc(H.T(c).name)}</span>`).join('')}${j.contract_mode?`<span class="tag" style="background:var(--prt)">도급 ${j.contract_mode}</span>`:''}${pill}</div>
    ${spec?`<div class="m" style="color:var(--ink);font-weight:600">${esc(spec)}</div>`:''}<div class="m"><span>${j.headcount}명</span>${j.kind?`<span>${esc(j.kind)}</span>`:''}${j.order_channel?`<span>오더: ${esc(j.order_channel)}</span>`:''}${j.address?`<span>🔒 ${esc(j.address)}</span>`:''}${money}</div>
    ${j.cust_name||j.cust_phone?`<div class="m crow"><span>👤 고객 ${esc(j.cust_name||'')}</span>${j.cust_phone?(()=>{ const n = j.cust_phone.replace(/[^0-9]/g,''), f = n.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3'); return `<span class="cph">${esc(f)}</span><a class="cbtn" href="tel:${n}" aria-label="전화">📞</a><a class="cbtn" href="sms:${n}" aria-label="문자">💬</a>`; })():''}</div>`:''}
    ${j.kind === '용달' ? `<div class="m tr-rt"><span>🚚 ${esc(j.vehicle||'차량 미정')}</span>${j.address?`<a href="https://map.naver.com/p/search/${encodeURIComponent(j.address)}" target="_blank" rel="noopener">출발 ${esc(j.address)}</a>`:''}${j.dest_address?`<a href="https://map.naver.com/p/search/${encodeURIComponent(j.dest_address)}" target="_blank" rel="noopener">도착 ${esc(j.dest_address)}</a>`:''}${j.cust_phone?`<a href="tel:${esc(j.cust_phone)}">${esc(j.cust_name||'고객')} ${esc(j.cust_phone)}</a>`:''}</div>` : ''}
    ${(()=>{ const m = (j.cust_name||j.cust_phone) ? (j.admin_memo||'').replace(/^고객\s+\S+\s+0[\d\s.\-]{8,}\d\s*(·\s*)?/, '').trim() : j.admin_memo; return m?`<div class="m">메모: ${esc(m)}</div>`:''; })()}
    ${j.terms && H.termsBox ? H.termsBox(j.terms) : ''}
    <div class="people">${people}${prtMiss}${j.status!=='quote'?`<button class="who" data-a="collPick" data-j="${j.id}" style="cursor:pointer;${j.collector_id?'background:#FFF7E6;border-color:#FDE68A;color:#92400E':'background:#FEF2F2;border-color:#FECACA;color:#B91C1C'}">💰 수금 ${j.collector_id?esc(H.P(j.collector_id).name):'담당 없음'} ▾</button>`:''}${phs?`<span class="who" data-a="photosSheet" data-j="${j.id}" role="button">📷 사진 ${phs}장</span>`:''}${j.job_date <= ymd(H.today()) && !['cancelled','quote'].includes(j.status) ? `<span class="who" data-a="dyBoss" data-j="${j.id}" role="button" style="background:#FFF8DC;border-color:#EFE3B8;color:#7A6A3A">📔 다이어리</span>` : ''}</div>
    ${j.status!=='quote' ? (j.live_code ? `<div class="croom">
      <button class="croom-go" ${H.S.needV21?'data-a="liveSheet"':'data-a="custRoom"'} data-j="${j.id}"><span class="ic">💬</span><span><b>고객님 방</b><small>${j.live_views?`고객 ${j.live_views}번 봄`:'고객이 아직 안 봄'}${phs?` · 사진 ${phs}장`:''}${j.work_done_at?' · ✅ 작업 끝':''}</small></span><span class="go">열기 ›</span></button>
      <button class="croom-ln" data-a="liveSheet" data-j="${j.id}">🔗 링크<small>안내 멘트</small></button></div>`
      : `<div class="croom"><button class="croom-ln" style="flex:1" data-a="liveSheet" data-j="${j.id}">🔗 고객님 방 링크 발급</button></div>`) : ''}
    <div class="acts"><button class="btn ghost sm" data-a="jobEdit" data-j="${j.id}">수정</button>
      ${j.status==='quote'?`<button class="btn sm" data-a="quoteConfirm" data-j="${j.id}">확정</button>`:''}
      ${active && j.status!=='quote'?`<button class="btn ghost sm" data-a="payClose" data-j="${j.id}">당일 마감 · 지급액</button>`:''}${j.status==='done'?`<button class="btn ghost sm" data-a="payClose" data-j="${j.id}">지급액 수정</button>`:''}
      <button class="btn ghost sm" data-a="moneySheet" data-j="${j.id}">금액 · 증빙</button>
      <button class="btn ghost sm" data-a="jobCopy" data-j="${j.id}">직원 안내 멘트</button>${H.S.owner?`<button class="btn sm danger" data-a="jobDel" data-j="${j.id}">🗑 삭제</button>`:""}</div>
    ${showPromo ? H.promoRow(j) : ''}
  </div>`;
}
// 1205zo 초대한 사람 참석 여부
function rsvpRow(e){ const L = (H.S.evInv || []).filter(x => x.grp === e.grp); if (!L.length) return '';
  const y = L.filter(x => x.rsvp === 'yes').length, n = L.filter(x => x.rsvp === 'no').length, w = L.length - y - n;
  return `<div class="rsvp"><span class="rs-sum">참석 <b>${y}</b> · 불참 <b>${n}</b> · 응답 전 <b>${w}</b></span>${L.map(x => { const p = H.P(x.staff_id); return `<span class="rs ${x.rsvp || 'wait'}" title="${x.rsvp_note ? esc(x.rsvp_note) : ''}">${esc(p ? p.name : '?')} ${x.rsvp === 'yes' ? '참석' : x.rsvp === 'no' ? '불참' : '응답 전'}</span>`; }).join('')}</div>`; }
function evCard(e){
  const who = e.staff_id ? H.P(e.staff_id) : null;
  const biz = {res:'부동산', clean:'클린', ago:'아고', edu:'교육', common:'공통', me:'개인'}[e.biz] || e.biz;
  return `<div class="card" style="--tc:${who?'var(--res)':'var(--me)'}">
    <div class="t"><span>${e.ev_time?e.ev_time.slice(0,5):'시간 무관'}</span>${who?`<b>${esc(who.name)}</b>`:'<span class="tag" style="background:var(--me)">내 일정</span>'} ${esc(e.kind)} ${e.maemul_id?`<span class="tag" style="background:var(--res)">${esc(e.maemul_id)}</span>`:''}${!who?`<span class="tag" style="background:#9CA3AF">${esc(biz)}</span>`:''}</div>
    <div class="m">${esc(e.title)}${!who&&e.memo?' · '+esc(e.memo):''}</div>${!who && e.grp ? rsvpRow(e) : ''}
    ${!who?`<div class="acts"><button class="btn ghost sm" data-a="evEdit" data-id="${e.id}">수정</button></div>`:''}</div>`;
}

/* ---------- 보고함 · 공지 ---------- */
function repView(){
  const S = H.S;
  return (S.reports||[]).map(r => { const s = H.P(r.staff_id);
    return `<div class="rep ${r.checked_at?'':'new'}"><div class="t"><b>${esc(s.name)}</b><span class="tag" style="background:${H.T(s.team).color}">${s.team||''}</span><small>${H.ago(r.created_at)}</small></div>
      <p>${esc(r.body)}</p>${r.photos.length?`<div class="pics" data-pics="${r.id}">${r.photos.map(()=>'<a><img alt=""></a>').join('')}</div>`:''}
      ${r.checked_at?'':`<div class="acts"><button class="btn ghost sm" data-a="repChk" data-id="${r.id}">확인</button></div>`}</div>`; }).join('') || '<p class="empty">들어온 보고가 없어요</p>';
}
async function loadRepPhotos(){
  const all = (H.S.reports||[]).flatMap(r => r.photos); if (!all.length) return;
  const {data, error} = await sb.storage.from('reports').createSignedUrls(all, 3600); if (error) return;
  const map = Object.fromEntries(data.map(d => [d.path, d.signedUrl]));
  (H.S.reports||[]).forEach(r => { const box = document.querySelector(`[data-pics="${r.id}"]`); if (!box) return;
    box.querySelectorAll('a').forEach((a,i) => { const u = map[r.photos[i]]; if (u){ a.href = u; a.target = '_blank'; a.querySelector('img').src = u; } }); });
}
const SCOPE = [['','전체'],['OPS','클린 (직영·지원·도급)'],['RES','부동산']];
function ntcView(){
  const S = H.S; const active = S.staff.filter(s => s.status !== 'left');
  const target = n => active.filter(s => !n.team || s.team === n.team || (n.team==='OPS' && ['SPT','PRT'].includes(s.team)));
  return `<form data-f="ntc" style="display:flex;flex-direction:column;gap:8px;padding-bottom:12px;border-bottom:1px solid var(--line)"><input class="in" name="title" placeholder="제목 (선택)"><textarea class="in" name="body" rows="3" placeholder="직원들에게 알릴 내용" required></textarea>
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><div class="chips">${SCOPE.map(([v,l],i)=>`<label><input type="radio" name="team" value="${v}" ${i===0?'checked':''}><span>${l}</span></label>`).join('')}</div>
    <label style="font-size:12.5px;display:flex;gap:4px;align-items:center"><input type="checkbox" name="important">확인 버튼</label><button class="btn sm" style="margin-left:auto" type="submit">올리기</button></div>
    <span class="note">올린 뒤 카톡으로 "새 공지가 있어요"만 보내면 돼요. 누가 읽었는지 여기서 보여요.</span></form>`
  + (S.notices||[]).map(n => { const tg = target(n);
      const read = n.notice_reads.filter(r => tg.some(s => s.id === r.staff_id));
      const unread = tg.filter(s => !read.some(r => r.staff_id === s.id));
      const conf = n.notice_reads.filter(r => r.confirmed_at).length;
      return `<div class="rep"><div class="t"><span class="tag" style="background:var(--notice)">${n.team==='OPS'?'클린':n.team==='RES'?'부동산':n.team?esc(H.T(n.team).name):'전체'}</span>${n.title?`<b>${esc(n.title)}</b>`:''}<small>${H.ago(n.created_at)}</small></div><p>${esc(n.body)}</p>
        <div class="people"><span class="pill p-ok">읽음 ${read.length}/${tg.length}</span>${n.important?`<span class="pill p-info">확인 ${conf}</span>`:''}${unread.length?`<span class="pill p-warn">안 읽음: ${esc(unread.map(s=>s.name).join(', '))}</span>`:''}
        <button class="btn ghost sm" data-a="ntcDel" data-id="${n.id}">삭제</button></div></div>`; }).join('');
}

/* ---------- 동작 ---------- */
H.CHANGE.schedF = el => { st().f[el.value] = el.checked; H.render(); };
H.ACT.schedMode = el => { st().mode = el.dataset.m; H.render(); };
H.ACT.schedNav = async el => { const n = +el.dataset.n; const v = st();
  v.anchor = n === 0 ? new Date(H.today().getFullYear(), H.today().getMonth(), 1) : new Date(v.anchor.getFullYear(), v.anchor.getMonth()+n, 1);
  if (n === 0) v.sel = ymd(H.today()); else v.sel = ymd(v.anchor);
  H._dirty = Date.now(); H.render(); };
H.ACT.schedPick = el => { st().sel = el.dataset.d; st().side = 'day'; st().open = null; H.render(); };
// 1218: 다른 화면에서 '그 현장'으로 바로 — 달력 그 날 + 카드 펼침
H.schedGo = (date, jobId) => { const v = V.sched; v.sel = date; const d = new Date(date + 'T00:00:00'); v.anchor = new Date(d.getFullYear(), d.getMonth(), 1); v.side = 'day'; v.open = jobId ? 'j' + jobId : null; H.close && H.close(); H.go('sched'); setTimeout(() => { const e = document.querySelector('.dbx.on'); if (e) e.scrollIntoView({block: 'center', behavior: 'smooth'}); }, 400); };
H.ACT.schedGo = el => H.schedGo(el.dataset.d, el.dataset.j);
H.ACT.dayOpen = el => { st().open = st().open === el.dataset.k ? null : el.dataset.k; H.render(); };
H.ACT.schedSide = el => { st().side = el.dataset.s; H.render(); };
H.ACT.addMenu = () => H.open(`<h3>무엇을 올릴까요?</h3><div style="display:flex;flex-direction:column;gap:8px">
  <button class="btn" data-a="jobNew" data-d="${st().sel}">클린 현장 (일정)</button>
  <button class="btn ghost" data-a="truckNew">🚚 용달</button>
  <button class="btn ghost" data-a="quoteNew">오더 접수 (견적 중)</button>
  <button class="btn ghost" data-a="evNew" data-d="${st().sel}">내 일정 (사업 꼬리표)</button>
  <button class="btn ghost" data-a="ntcGo">공지</button>
  ${H.S.owner ? `<button class="btn ghost" data-a="bossSheet">출근 · 퇴근 찍기</button><button class="btn ghost" data-a="bossPast">지난 출퇴근 넣기</button>` : ''}</div>`);
H.ACT.bossPast = () => { const y = ymd(addDays(H.today(), -1));
  H.open(`<form data-f="bossPast"><h3>지난 출퇴근 넣기</h3><div class="field"><label>날짜</label><input type="date" name="d" value="${y}" max="${y}" required></div>${H.sacts('다음')}</form>`); };
H.FORM.bossPast = async v => { const d = v.get('d'); if (!d) return;
  const [s0, e0] = gridRange(); if (d < ymd(s0) || d > ymd(e0)) await loadPunch(addDays(parse(d), -1), addDays(parse(d), 1));
  H.ACT.bossFix({dataset: {d}}); };
H.ACT.ntcGo = () => { H.close(); st().side = 'ntc'; if (H.cur() !== 'sched') H.go('sched'); else H.render(); };
H.ACT.repChk = async el => { await H.q(sb.from('reports').update({checked_at:new Date().toISOString()}).eq('id', +el.dataset.id)); H.refresh(); };
H.ACT.ntcDel = async el => { if (!confirm('공지를 지울까요?')) return; await H.q(sb.from('notices').delete().eq('id', +el.dataset.id)); H.refresh(); };
H.FORM.ntc = async v => {
  await H.q(sb.from('notices').insert({title:H.nn(v.get('title')), body:v.get('body'), team:H.nn(v.get('team')), important:v.get('important')==='on'}));
  H.copy(`[${H.C.BRAND}] 새 공지가 있어요. 일정판 [공지]에서 확인해주세요.`, '공지 올림 · 카톡 알림 문구 복사됐어요'); H.refresh();
};

const J = id => (H.S.jobs||[]).find(j => j.id == id);
H.J = J;
H.ACT.approve = async el => { const j = J(el.dataset.j), sid = el.dataset.s;
  await H.q(sb.from('assignments').update({status:'approved', decided_at:new Date().toISOString()}).match({job_id:j.id, staff_id:sid}));
  const n = H.isPrt(sid) && H.isPartner(j) ? j.headcount : H.crewN(j) + 1;
  if (n >= j.headcount) await H.q(sb.from('jobs').update({status:'full'}).eq('id', j.id));
  H.toast(`${H.P(sid).name}님 확정 · 카톡으로 알려주세요`); H.refresh(); };
H.ACT.reject = async el => { await H.q(sb.from('assignments').update({status:'rejected', decided_at:new Date().toISOString()}).match({job_id:+el.dataset.j, staff_id:el.dataset.s})); H.toast('거절했어요'); H.refresh(); };
H.ACT.unassign = async el => { const sid = el.dataset.s, jd = J(el.dataset.j), done = jd && jd.status === 'done';   // 1130 마감된 일정도 뺄 수 있게
  if (!confirm(`${H.P(sid).name}님을 이 일정에서 뺄까요?${done ? '\n(마감된 일정이라 정산·지급액에서도 빠져요)' : ''}`)) return;
  await H.q(sb.from('assignments').update({status:'cancelled', decided_at:new Date().toISOString()}).match({job_id:+el.dataset.j, staff_id:sid}));
  const jj = J(el.dataset.j); if (!jj || H.crewN(jj) - 1 < jj.headcount) await sb.from('jobs').update({status:'open'}).eq('id', +el.dataset.j).eq('status','full'); H.refresh(); };

// 👔 나도 가요 / 빼기: 대표님도 한 자리로 셈 → 자리가 다 차면 직원 신청 마감, 빼면 다시 열림
H.ACT.bossOn = async el => { const j = (H.S.jobs||[]).find(x => x.id === +el.dataset.j); if (!j) return;
  const on = !j.boss_on, ap = (j.assignments||[]).filter(a => a.status === 'approved').length, full = ap + (on ? 1 : 0) + H.helpers(j).length >= j.headcount;
  if (!on && !confirm(`${H.S.owner ? (H.S.name||'대표') + '님' : '대표님'}을 이 일정에서 뺄까요?`)) return;
  const row = {boss_on: on}; if (on && full && j.status === 'open') row.status = 'full'; if (!on && !full && j.status === 'full') row.status = 'open';
  await H.q(sb.from('jobs').update(row).eq('id', j.id)); H.toast(on ? '배정했어요' : '배정에서 뺐어요'); await H.refresh();
  // 대표님이 수금 담당(= 담당 없음)이었는데 빠지면 → 수금 담당 바로 고르게
  if (!on && !j.collector_id && j.status !== 'quote') H.ACT.collPick({dataset:{j: String(j.id), why: '1'}}); };

/* 현장 올리기 · 수정 */

/* ---------- 정기 반복 ---------- */
const REP_END = [['1m','1개월',1],['3m','3개월',3],['6m','6개월',6],['1y','1년',12],['date','날짜 지정',0]];
const isReg = k => /정기/.test(k||'');
function repHtml(j){
  const on = isReg(j.kind), dw = parse(j.job_date).getDay();
  return `<div class="rep ${on?'':'off'}" id="rep">
    <h4>🔁 정기 일정으로 반복할까요?</h4>
    <div class="rseg">${[['once','한 번만'],['week','매주 같은 요일'],['month','매월 같은 날짜']].map(([v,l])=>`<label><input type="radio" name="rep" value="${v}" ${(on?'week':'once')===v?'checked':''} data-c="repPrev"><span>${l}</span></label>`).join('')}</div>
    <div class="rw-week"><div class="rl">요일 (여러 개 가능)</div><div class="rdow">${DOW.map((d,i)=>`<label><input type="checkbox" name="rep_dow" value="${i}" ${i===dw?'checked':''} data-c="repPrev"><span class="${i===0?'sun':''}">${d}</span></label>`).join('')}</div>
      <div class="rl">간격</div><div class="rpill">${[['1','매주'],['2','2주마다']].map(([v,l],k)=>`<label><input type="radio" name="rep_every" value="${v}" ${k?'':'checked'} data-c="repPrev"><span>${l}</span></label>`).join('')}</div></div>
    <div class="rw-month"><div class="rl">매월</div><div class="rpill" id="rep-mm"></div></div>
    <div class="rw-end"><div class="rl">언제까지</div><div class="rpill">${REP_END.map(([v,l],k)=>`<label><input type="radio" name="rep_end" value="${v}" ${v==='3m'?'checked':''} data-c="repPrev"><span>${l}</span></label>`).join('')}</div>
      <input type="date" name="rep_until" class="in" style="margin-top:6px;display:none" data-c="repPrev"></div>
    <div class="rprev" id="rep-prev"></div></div>`;
}
function repScopeHtml(j){
  if (!j.series_id) return '';
  return `<div class="rep" style="grid-column:1/-1"><h4>🔁 정기 일정이에요 <span class="note" style="font-weight:400">${esc(repRuleTxt(j.series_rule))}</span></h4>
    <div class="rseg two">${[['one','이 날만 바꾸기'],['after',`${md(j.job_date)} 이후 전부 바꾸기`]].map(([v,l],k)=>`<label><input type="radio" name="scope" value="${v}" ${k?'':'checked'}><span>${l}</span></label>`).join('')}</div>
    <div class="note">'이후 전부'로 날짜를 바꾸면 이후 정기 일정도 같은 요일로 옮겨져요 (화 → 목이면 전부 +2일) · 상태·배정은 그대로라 직원은 다시 확인</div>
    <button type="button" class="btn sm ghost" data-a="repExtend" data-j="${j.id}" style="justify-self:start">＋ 3개월 연장</button></div>`;
}
function repRuleTxt(r){ if (!r) return '';
  if (r.mode === 'week') return `${r.every==2?'2주마다':'매주'} ${(r.dows||[]).map(i=>DOW[i]).join('·')}`;
  if (r.mode === 'month') return r.mtype === 'lastdow' ? `매월 마지막 ${DOW[r.dow]}요일` : `매월 ${r.mday}일`;
  return ''; }
function repRead(f){
  const g = n => f.querySelector(`[name="${n}"]:checked`); const mode = (g('rep')||{}).value || 'once';
  const first = f.job_date.value; if (!first) return null; const d0 = parse(first);
  const endK = (g('rep_end')||{}).value || '3m'; let end;
  if (endK === 'date') { end = f.rep_until.value ? parse(f.rep_until.value) : null; }
  else { const m = REP_END.find(x=>x[0]===endK)[2]; end = new Date(d0); end.setMonth(end.getMonth()+m); end.setDate(end.getDate()-1); }
  const rule = {mode};
  if (mode === 'week') { rule.dows = [...f.querySelectorAll('[name="rep_dow"]:checked')].map(x=>+x.value); rule.every = +((g('rep_every')||{}).value||1); }
  if (mode === 'month') { const mt = (g('rep_mtype')||{}).value || 'date'; rule.mtype = mt; rule.mday = d0.getDate(); rule.dow = d0.getDay(); }
  return {mode, rule, first, end, endK};
}
// 규칙대로 날짜 만들기 (from 포함, end까지, 최대 120건)
function repDates(rule, from, end, anchor){
  const out = []; if (!end) return out; const a = parse(anchor || ymd(from));
  if (rule.mode === 'week') {
    if (!rule.dows || !rule.dows.length) return out;
    const wk0 = H.addDays(a, -a.getDay());
    for (let d = new Date(from); d <= end && out.length < 120; d = H.addDays(d, 1)) {
      if (!rule.dows.includes(d.getDay())) continue;
      const wk = Math.round((H.addDays(d, -d.getDay()) - wk0) / (7*864e5));
      if (rule.every == 2 && wk % 2) continue; out.push(ymd(d)); }
  } else if (rule.mode === 'month') {
    for (let k = 0; k < 120; k++) {
      const y = from.getFullYear(), m = from.getMonth() + k; const last = new Date(y, m + 1, 0);
      let d;
      if (rule.mtype === 'lastdow') { d = new Date(last); while (d.getDay() !== rule.dow) d.setDate(d.getDate()-1); }
      else d = new Date(y, m, Math.min(rule.mday, last.getDate()));
      if (d > end) break; if (d >= from) out.push(ymd(d)); }
  }
  return out;
}
H.CHANGE.repKind = el => { const f = el.form, r = f.querySelector('#rep'); if (!r) return;
  if (isReg(el.value)) { r.classList.remove('off'); const w = f.querySelector('[name="rep"][value="week"]'), o = f.querySelector('[name="rep"]:checked'); if (w && (!o || o.value === 'once')) w.checked = true; }
  H.CHANGE.repPrev(el); };
H.CHANGE.repPrev = el => { const f = el.form, r = f.querySelector('#rep'); if (!r) return;
  const x = repRead(f); if (!x) return; const d0 = parse(x.first);
  r.dataset.mode = x.mode; if (x.mode !== 'once') r.classList.remove('off');
  f.rep_until.style.display = x.endK === 'date' ? '' : 'none';
  const mm = r.querySelector('#rep-mm'), cur = (f.querySelector('[name="rep_mtype"]:checked')||{}).value || 'date';
  mm.innerHTML = [['date',`매월 ${d0.getDate()}일`],['lastdow',`매월 마지막 ${DOW[d0.getDay()]}요일`]].map(([v,l])=>`<label><input type="radio" name="rep_mtype" value="${v}" ${cur===v?'checked':''} data-c="repPrev"><span>${l}</span></label>`).join('');
  const btn = f.querySelector('.sacts [type=submit]'), pv = r.querySelector('#rep-prev');
  if (x.mode === 'once') { pv.innerHTML = ''; if (btn) btn.textContent = '올리기'; return; }
  const ds = repDates(x.rule, d0, x.end, x.first);
  const odd = x.mode === 'month' && x.rule.mtype !== 'lastdow' ? ds.filter(d => +d.slice(8) !== x.rule.mday) : [];
  const t = f.start_time.value ? ' '+f.start_time.value : '';
  pv.innerHTML = ds.length ? `📅 <b>${esc(repRuleTxt(x.rule))}${t} · 총 ${ds.length}건</b><br>${ds.slice(0,6).map(d=>odd.includes(d)?`<b class="o">${md(d)}</b>`:md(d)).join(' · ')}${ds.length>6?' … '+md(ds[ds.length-1]):''}
    ${odd.length?`<br><span class="o">${x.rule.mday}일이 없는 달은 말일로 잡혀요</span>`:''}<br><span class="note">끝나기 2주 전에 HQ 홈에서 '연장할까요?' 알려드려요</span>` : '<span class="o">요일·기간을 확인해 주세요 (0건)</span>';
  if (btn) btn.textContent = ds.length ? `${ds.length}건 올리기` : '올리기';
};
const SERIES_COPY = ['terms','boss_on','start_time','title','kind','headcount','teams','target_staff','public_note','address','private_note','order_channel','collector_id','total_amount','deposit_amount','balance_amount','admin_memo','contract_mode','live_title','cust_name','cust_phone'];
H.ACT.repExtend = async el => { const j = J(el.dataset.j); if (!j || !j.series_id) return;
  const {data:last} = await sb.from('jobs').select('*').eq('series_id', j.series_id).order('job_date', {ascending:false}).limit(1).single();
  const from = H.addDays(parse(last.job_date), 1), end = new Date(from); end.setMonth(end.getMonth()+3);
  const ds = repDates(j.series_rule||{}, from, end, (j.series_rule||{}).anchor || last.job_date);
  if (!ds.length) return H.toast('늘릴 날짜가 없어요');
  if (!confirm(`${md(ds[0])} ~ ${md(ds[ds.length-1])} · ${ds.length}건 더 올릴까요?`)) return;
  await H.q(sb.from('jobs').insert(ds.map(d => repRow(last, d))));
  H.close(); H.toast(`${ds.length}건 연장했어요`); H.refresh(); };
function repRow(src, d){ const r = {job_date:d, status:'open', series_id:src.series_id, series_rule:src.series_rule}; SERIES_COPY.forEach(k => { if (k in src) r[k] = src[k] ?? null; });
  if (H.autoLive()) { r.live_code = H.rnd(8); r.live_close_days = +((H.setting('live')||{}).close_days) || 7; } return r; }

H.jobSheet = jobSheet;
function jobSheet(j, def){
  const S = H.S;
  j = j || Object.assign({job_date: st().sel < ymd(H.today()) ? ymd(H.today()) : st().sel, start_time:'08:00', headcount:2, teams:['OPS'], status:'open'}, def||{});
  const chans = [...new Set([...(S.settings.order_channels || []), '정기', '의뢰'])];   // 1107: 정기 현장은 '정기'로 따로
  const tgt = j.target_staff || [];
  const lock = I('lock').replace('class="i"','class="i" style="width:14px;height:14px"');
  H.open(`<form data-f="job"><h3>${j.id?'현장 수정':j.status==='quote'?'오더 접수':'클린 현장 올리기'}</h3>
    ${j.id ? '' : `<details class="jpaste" ${def&&def.paste?'open':''}><summary>📋 예약글(계약서) 붙여넣기 → 자동 채우기</summary>
      <label class="jpimg">📷 캡처 사진으로 채우기<small>카톡 계약서 캡처를 고르면 글을 읽어서 채워요 · 길면 여러 장 한 번에</small><input type="file" accept="image/*" multiple data-c="jobImg" hidden></label>
      <div class="jpor">또는 글 붙여넣기</div>
      <textarea id="jpaste" rows="5" placeholder="고객님께 보낸 계약서 글을 통째로 붙여넣으세요"></textarea>
      <button type="button" class="btn" data-a="jobPaste" style="width:100%">자동 채우기</button><div id="jpaste-out" class="note"></div></details>`}
    <div class="fg">
    <div class="field full"><label>볼 수 있는 팀 (여러 개 가능)</label><div class="chips">${S.teams.filter(t=>t.code!=='HQS').map(t=>`<label><input type="checkbox" name="teams" value="${t.code}" ${(j.teams||[]).includes(t.code)?'checked':''}><span>${t.code} · ${esc(t.name)}</span></label>`).join('')}</div></div>
    ${(() => { const ps = S.staff.filter(s => s.status !== 'left' && s.team === 'PRT'); if (!ps.length) return '';
      const pick = tgt.length > 0;   // 1120: 도급파트너 팀 골랐을 때만 — 전체 알림 / 개별 안내
      return `<div class="field full prtbox"><b>도급파트너에게 어떻게 알릴까요?</b>
        <div class="prt-rd"><label><input type="radio" name="prt_mode" value="all" ${pick ? '' : 'checked'}><span>📢 전체 알림</span></label><label><input type="radio" name="prt_mode" value="pick" ${pick ? 'checked' : ''}><span>👤 개별 안내</span></label></div>
        <div class="prt-all note">도급파트너 팀 전원이 보고, 새 현장 알림이 가요</div>
        <div class="prt-pick"><div class="chips">${ps.map(s => `<label><input type="checkbox" name="target" value="${s.id}" ${tgt.includes(s.id) ? 'checked' : ''}><span>${esc(s.name)}</span></label>`).join('')}</div>
          <div class="note">고른 분만 이 현장을 보고, 그분 1:1 방으로만 알림이 가요 · 바꾸면 새로 고른 분에게 알림</div></div></div>`; })()}
    <div class="field"><label>날짜${j.id?'':' (첫 날)'}</label><input type="date" name="job_date" value="${j.job_date}" required data-c="repPrev"></div>
    ${tmField('start_time', j.start_time, 'data-c="repPrev"')}
    <div class="field full"><label>지역 · 현장 이름 <small>(팀 전체 공개)</small></label><input name="title" value="${esc(j.title||'')}" placeholder="예) 수영구 광안동 아파트 이사청소 24평" required></div>
    <div class="field"><label>종류</label><input name="kind" value="${esc(j.kind||'')}" list="kinds" placeholder="이사청소" data-c="repKind"><datalist id="kinds">${['이사청소','입주청소','퇴실청소','상가','사무실','정기','에어컨','철거','시설관리','폐기물','특수'].map(k=>`<option value="${k}">`).join('')}</datalist></div>
    <div class="field"><label>필요 인원</label><input type="number" name="headcount" min="1" max="50" value="${j.headcount}"></div>
    <div class="field full"><label style="display:flex;gap:8px;align-items:center;font-size:14px;color:var(--ink)"><input type="checkbox" name="boss_on" ${j.boss_on?'checked':''} style="width:auto">🧹 대표님도 이 현장 가요 <small style="color:var(--sub)">(직원 화면 대표 상태가 시간 맞춰 '현장 근무중'으로)</small></label></div>
${j.id ? repScopeHtml(j) : repHtml(j)}
    <div class="field full"><label>팀 공개 메모 <small>(장비·주차 등)</small></label><input name="public_note" value="${esc(j.public_note||'')}"></div>
    <div class="field full"><label>📄 고객님과 약속한 내용 <small>(팀원도 봐요 · 한 줄에 하나 · 앞에 [무상] [확인] [미선택] [안내])</small></label><textarea name="terms" rows="4" placeholder="[무상] 피톤치드 작업&#10;[확인] 곰팡이 심하면 고객님과 협의&#10;[미선택] 하수구 소독 5만 원&#10;[안내] 무상 A/S 3일">${esc(j.terms||'')}</textarea></div>
    <div class="sec">${lock} 확정자에게만</div>
    <div class="field full"><label>상세 주소</label><input name="address" value="${esc(j.address||'')}" placeholder="부산 수영구 광안동 ○○아파트 103동 2302호"></div>
    <div class="field full"><label>출입 비번 · 고객 요청</label><input name="private_note" value="${esc(j.private_note||'')}"></div>
    <div class="sec">${lock} 고객 정보 (대표님 · 수금 담당만 보임)</div>
    <div class="field"><label>고객 이름</label><input name="cust_name" value="${esc(j.cust_name||'')}" placeholder="홍길동"></div>
    <div class="field"><label>고객 전화번호</label><input name="cust_phone" type="tel" inputmode="tel" value="${esc(j.cust_phone||'')}" placeholder="010-0000-0000"></div>
    <div class="sec">${lock} 관리 정보 (직원에게 안 보임)</div>
    <div class="field"><label>오더 채널</label><select name="order_channel"><option value="">-</option>${chans.map(c=>`<option ${(j.order_channel||(j.series_id?'정기':''))===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
    ${H.S.owner && !H.S.noJobBy ? `<div class="field full"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" name="byhj" ${j.created_by ? 'checked' : ''}> 💼 하진이 받아온 일 <small class="note">(하진 레이블에서 세요)</small></label></div>` : ''}
    <div class="field"><label>상태</label><select name="status">${[['quote','견적 중 (오더 접수함)'],['open','모집 중'],['full','인원 완료'],['done','마감 완료'],['cancelled','취소']].map(([v,l])=>`<option value="${v}" ${j.status===v?'selected':''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label>계약금액</label><input type="number" name="total_amount" step="1" value="${j.total_amount??''}"></div>
    <div class="field"><label>예약금</label><input type="number" name="deposit_amount" step="1" value="${j.deposit_amount??''}"></div>
    <div class="field"><label>현장 잔금</label><input type="number" name="balance_amount" step="1" value="${j.balance_amount??''}"></div>
    <div class="field"><label>수금 담당</label><select name="collector_id"><option value="">없음 (대표 · 회사 계좌)</option>${[['수금 담당 가능', s=>s.can_collect], ['그 외 직원', s=>!s.can_collect]].map(([l,f])=>{ const o = S.staff.filter(s=>s.status!=='left'&&f(s)); return o.length?`<optgroup label="${l}">${o.map(s=>`<option value="${s.id}" ${j.collector_id===s.id?'selected':''}>${esc(s.name)} (${s.team})</option>`).join('')}</optgroup>`:''; }).join('')}</select></div>
    <div class="field"><label>도급 정산</label><select name="contract_mode"><option value="">도급 아님</option><option value="A" ${j.contract_mode==='A'?'selected':''}>A · 예약금만 본사</option><option value="B" ${j.contract_mode==='B'?'selected':''}>B · 전액 받고 잔금 송금</option></select></div>
    <div class="field"><label>고객님 방 링크 제목</label><input name="live_title" value="${esc(j.live_title||'')}" placeholder="비우면 현장 이름 (고객 이름 넣지 않기)"></div>
    <div class="field full"><label>대표 메모</label><input name="admin_memo" value="${esc(j.admin_memo||'')}"></div>
  </div>${H.sacts(j.id?'저장':'올리기', j.id?`<button type="button" class="btn danger" data-a="jobDel" data-j="${j.id}" style="flex:0 0 auto">삭제</button>`:'')}
  <input type="hidden" name="id" value="${j.id||''}"></form>`);
  const rf = document.querySelector('#sheet form [name="rep"]'); if (rf) H.CHANGE.repPrev(rf);
}
H.ACT.jobNew = el => { H.close(); setTimeout(()=>{ jobSheet(null, {job_date: el.dataset.d || st().sel, paste: el.dataset.paste === '1'}); if (el.dataset.paste === '1') { const t = document.getElementById('jpaste'); if (t) t.focus(); } }, 10); };
H.ACT.quoteNew = () => { H.close(); setTimeout(()=>jobSheet(null, {status:'quote', headcount:2}), 10); };
H.ACT.jobEdit = el => { const j = J(el.dataset.j); return j && j.kind === '용달' ? truckSheet(j) : jobSheet(j); };
H.ACT.jobDel = async el => { const j = J(el.dataset.j);
  if (j && j.series_id) {
    const {data:after} = await sb.from('jobs').select('id,job_date').eq('series_id', j.series_id).gte('job_date', j.job_date).order('job_date');
    const {count:past} = await sb.from('jobs').select('id', {count:'exact', head:true}).eq('series_id', j.series_id).lt('job_date', j.job_date);
    const list = after || [];
    return H.open(`<h3>일정 지우기</h3><p class="note" style="margin:-4px 0 12px">${esc(j.title)} <span class="tag" style="background:#6366F1">🔁 ${esc(repRuleTxt(j.series_rule))}</span><br>지금 고른 날: <b>${md(j.job_date)}</b></p>
      <div style="display:grid;gap:8px">
        <button class="ropt" data-a="repDel" data-j="${j.id}" data-scope="one"><b>이 날만 지우기</b><small>${md(j.job_date)} 하나만 빠지고 나머지 정기 일정은 그대로</small></button>
        <button class="ropt bad" data-a="repDel" data-j="${j.id}" data-scope="after"><b>🗑 ${md(j.job_date)}부터 이후 전부 지우기 · ${list.length}건</b><small>${list.slice(0,4).map(x=>md(x.job_date)).join(' · ')}${list.length>4?' … '+md(list[list.length-1].job_date):''}${past?`<br>지난 일정 ${past}건과 정산 기록은 그대로 남아요`:''}</small></button>
      </div><div class="sacts"><button type="button" class="btn ghost" data-a="close">취소</button></div>`);
  }
  if (!confirm('이 현장을 완전히 지울까요? (취소 표시만 하려면 상태를 [취소]로 저장하세요)')) return;
  await H.q(sb.from('jobs').delete().eq('id', +el.dataset.j)); H.close(); H.toast('지웠어요'); H.refresh(); };
H.ACT.repDel = async el => { const j = J(el.dataset.j);
  if (el.dataset.scope === 'one') await H.q(sb.from('jobs').delete().eq('id', j.id));
  else await H.q(sb.from('jobs').delete().eq('series_id', j.series_id).gte('job_date', j.job_date));
  H.close(); H.toast(el.dataset.scope === 'one' ? '이 날만 지웠어요' : `${md(j.job_date)} 이후 정기 일정을 지웠어요`); H.refresh(); };
// 수금 담당 바로 바꾸기 (그날 투입된 사람 중에서)
H.ACT.collPick = el => { const j = J(el.dataset.j); const ap = (j.assignments||[]).filter(a => a.status === 'approved').map(a => H.P(a.staff_id));
  H.open(`<h3>💰 수금 담당</h3>${el.dataset.why ? '<div class="banner warn" style="margin:-4px 0 10px">대표님이 빠져서 <b>수금 담당이 비었어요.</b> 현장에 가는 분 중에서 골라주세요 · 안 고르면 아무도 [작업 끝]을 못 눌러요</div>' : ''}<p class="note" style="margin:-6px 0 12px">${esc(j.title)} · ${md(j.job_date)}<br>수금 담당만 잔금·고객 정보가 보이고, 고객님 방에서 [작업 끝]을 눌러요.</p>
    <div style="display:grid;gap:8px">${ap.map(p => `<button class="ropt" data-a="collSet" data-j="${j.id}" data-s="${p.id}" ${j.collector_id===p.id?'style="border-color:var(--navy);background:#EEF2FF"':''}><b>${j.collector_id===p.id?'✓ ':''}${esc(p.name)} ${esc(p.role||'')}</b><small>${p.can_collect?'수금 담당 가능':''}</small></button>`).join('') || '<p class="empty">아직 확정된 사람이 없어요 · [+ 직접 배정] 먼저</p>'}
      <button class="ropt" data-a="collSet" data-j="${j.id}" data-s=""><b>${j.collector_id?'':'✓ '}없음 (대표 · 회사 계좌)</b><small>작업 끝은 HQ에서 눌러요</small></button></div>
    <div class="sacts"><button type="button" class="btn ghost" data-a="close">닫기</button></div>`); };
H.ACT.collSet = async el => { const id = +el.dataset.j, sid = el.dataset.s || null;
  await H.q(sb.from('jobs').update({collector_id: sid}).eq('id', id)); H.close(); H.toast(sid ? `수금 담당: ${H.P(sid).name}` : '수금 담당 없음'); H.refresh(); };
H.ACT.custRoom = async el => { const j = J(el.dataset.j);
  let {data} = await sb.from('chat_rooms').select('id').eq('kind','cust').eq('job_id', j.id).maybeSingle();
  if (!data) { const r = await sb.from('chat_rooms').insert({kind:'cust', job_id:j.id}).select('id').single(); if (r.error) return H.toast('고객님 방을 열지 못했어요 · HQ 업데이트(v21) 확인'); data = r.data; }
  H._loaded = null; H.close(); location.hash = 'chat/' + data.id; };
H.autoLive = () => { const c = H.setting('live'); return !c || c.auto_issue !== false; };
H.FORM.job = async v => {
  // 1119: '특정 사람에게만'을 골랐으면 팀은 안 골라도 됨 (그 사람들 팀으로 자동)
  // 1120: 도급파트너 팀 + '개별 안내'일 때만 고른 분에게만 보이기
  const tms = v.getAll('teams'); if (!tms.length) return H.toast('팀을 하나 이상 골라주세요');
  const tgs = tms.includes('PRT') && v.get('prt_mode') === 'pick' ? v.getAll('target') : [];
  if (tms.includes('PRT') && v.get('prt_mode') === 'pick' && !tgs.length) return H.toast('개별 안내할 도급파트너를 골라주세요');
  const row = { job_date:v.get('job_date'), start_time:H.nn(v.get('start_time')), title:v.get('title').trim(), kind:H.nn(v.get('kind')), headcount:+v.get('headcount')||1, teams:tms,
    target_staff: tgs.length ? tgs : null, public_note:H.nn(v.get('public_note')), address:H.nn(v.get('address')), private_note:H.nn(v.get('private_note')),
    order_channel:H.nn(v.get('order_channel')), collector_id:H.nn(v.get('collector_id')), total_amount:H.nnum(v.get('total_amount')), deposit_amount:H.nnum(v.get('deposit_amount')),
    balance_amount:H.nnum(v.get('balance_amount')), status:v.get('status'), admin_memo:H.nn(v.get('admin_memo')), contract_mode:H.nn(v.get('contract_mode')), live_title:H.nn(v.get('live_title')) };
  if (v.has('terms') && (v.get('terms')||'').trim() !== (id0 => { const o = id0 ? J(id0) : null; return (o && o.terms) || ''; })(v.get('id'))) row.terms = H.nn((v.get('terms')||'').trim());   // 1213f: 바꿨을 때만 보냄 (SQL 전엔 안 보냄)
  if (!H.S.needV19) { row.cust_name = H.nn((v.get('cust_name')||'').trim()); row.cust_phone = H.nn((v.get('cust_phone')||'').trim()); }
  if (!H.S.needV4) row.boss_on = v.get('boss_on') === 'on';
  const id = v.get('id'); const old = id ? J(id) : null;
  if (!id && !H.S.owner && H.S.name && !H.S.noJobBy) row.created_by = H.S.name;   // 1215 누가 올렸는지
  if (H.S.owner && !H.S.noJobBy) { const on = v.get('byhj') === 'on';   // 1227 대표님이 대신 올린 하진 건도 세기
    if (on && !(old && old.created_by)) { row.created_by = '김하진'; row.owner_ok_at = new Date().toISOString(); }
    else if (!on && old && old.created_by) { row.created_by = null; row.owner_ok_at = null; } }
  if (['open','full'].includes(row.status) && H.autoLive() && !(old && old.live_code)) { row.live_code = H.rnd(8); row.live_close_days = +((H.setting('live')||{}).close_days) || 7; }
  const f = document.querySelector('#sheet form');
  const rx = !id && f ? repRead(f) : null;
  if (rx && rx.mode !== 'once') {
    const ds = repDates(rx.rule, parse(rx.first), rx.end, rx.first); if (!ds.length) return H.toast('반복 날짜가 0건이에요 · 요일·기간 확인');
    const sid = H.rnd(10), rule = Object.assign({anchor: rx.first}, rx.rule);
    const rows = ds.map(d => { const x = Object.assign({}, row, {job_date:d, series_id:sid, series_rule:rule});
      if (x.live_code) x.live_code = H.rnd(8); return x; });
    let ins = await sb.from('jobs').insert(rows).select();
    if (ins.error && /terms/.test(ins.error.message||'')) { rows.forEach(x => delete x.terms); ins = await sb.from('jobs').insert(rows).select(); }
    if (ins.error && /created_by/.test(ins.error.message||'')) { H.S.noJobBy = true; rows.forEach(x => delete x.created_by); ins = await sb.from('jobs').insert(rows).select(); }
    if (ins.error) { if (/series/.test(ins.error.message||'')) return H.toast('HQ 업데이트(v3)를 먼저 실행해 주세요 · 홈 맨 위'); throw ins.error; }
    H.close(); H.copy(`[${H.C.BRAND}] 정기 일정이 올라왔어요\n${row.title} · ${repRuleTxt(rule)} ${row.start_time?row.start_time.slice(0,5):''}\n${md(ds[0])}부터 ${ds.length}회 · 일정판에서 신청해주세요`, `${ds.length}건 올렸어요 · 카톡 알림 문구 복사됨`);
    return H.refresh();
  }
  if (id && old && old.series_id && v.get('scope') === 'after') {
    const common = {}; SERIES_COPY.forEach(k => { if (k in row) common[k] = row[k]; });
    // 1205m 날짜(요일)를 바꾸면 이후 정기 일정도 같은 만큼 옮김 (화 → 목이면 이후 전부 +2일)
    const shift = Math.round((parse(row.job_date) - parse(old.job_date)) / 864e5);
    if (shift) { const r0 = old.series_rule || {}, od = parse(old.job_date).getDay(), nd = parse(row.job_date).getDay();
      const rule = Object.assign({}, r0, r0.mode === 'week' ? {dows: [...new Set((r0.dows || [od]).map(d => d === od ? nd : d))].sort()} : r0.mode === 'month' ? {mday: parse(row.job_date).getDate(), dow: nd} : {}, {anchor: row.job_date});
      common.series_rule = rule; row.series_rule = rule; }
    const u = await sb.from('jobs').update(common).eq('series_id', old.series_id).gte('job_date', old.job_date);
    if (u.error) throw u.error;
    if (shift) { const {data: fut} = await sb.from('jobs').select('id,job_date').eq('series_id', old.series_id).gt('job_date', old.job_date).neq('id', +id).order('job_date', {ascending: shift < 0});
      for (const x of (fut || [])) { const d = parse(x.job_date); d.setDate(d.getDate() + shift); const r2 = await sb.from('jobs').update({job_date: H.ymd(d)}).eq('id', x.id); if (r2.error) throw r2.error; }
      H._shiftMsg = (`이후 정기 일정 ${(fut || []).length + 1}건을 ${shift > 0 ? shift + '일 뒤로' : -shift + '일 앞으로'} 옮겼어요 · 배정된 직원은 다시 확인해 주세요`); }
  }
  let r = id ? await sb.from('jobs').update(row).eq('id', +id).select().single() : await sb.from('jobs').insert(row).select().single();
  if (r.error && 'terms' in row && /terms/.test(r.error.message||'')) { delete row.terms; H.toast('약속 내용 칸은 서버 업데이트(SQL) 후 저장돼요'); r = id ? await sb.from('jobs').update(row).eq('id', +id).select().single() : await sb.from('jobs').insert(row).select().single(); }
  if (r.error && 'created_by' in row && /created_by/.test(r.error.message||'')) { H.S.noJobBy = true; delete row.created_by; r = await sb.from('jobs').insert(row).select().single(); }
  if (r.error) throw r.error; H.close();
  if (!id && row.status !== 'quote') H.copy(jobMsg(r.data), '올렸어요 · 카톡 알림 문구가 복사됐어요'); else { H.toast(H._shiftMsg || '저장했어요'); H._shiftMsg = null; }
  H.refresh();
};
H.ACT.jobOk = async el => { const {error} = await sb.from('jobs').update({owner_ok_at: new Date().toISOString()}).eq('id', +el.dataset.j); if (error) return H.toast('확인 저장 실패 · ' + error.message); JB.t = 0; H.toast('확인했어요'); H.refresh(); };
const JB = {t: 0, rows: null, busy: false};
H.jobByAlert = () => { if (!H.S.owner || H.S.noJobBy) return ''; const t = ymd(H.today());
  if (!JB.busy && Date.now() - JB.t > 60e3) { JB.busy = true; sb.from('jobs').select('id,title,job_date,status,created_by,owner_ok_at').not('created_by', 'is', null).is('owner_ok_at', null).gte('job_date', t).neq('status', 'cancelled').order('job_date').limit(50)
    .then(r => { JB.busy = false; JB.t = Date.now(); if (r.error) { if (/created_by|owner_ok/.test(r.error.message || '')) H.S.noJobBy = true; return; } const n = JSON.stringify(r.data || []); if (n !== JSON.stringify(JB.rows)) { JB.rows = r.data || []; H.render(); } }); }
  const L = JB.rows || (H.S.jobs || []).filter(j => j.created_by && !j.owner_ok_at && j.status !== 'cancelled' && j.job_date >= t);
  return L.length ? `<a class="hjalert" href="#sched">🟢 하진 등록 · 확인 전 <b>${L.length}건</b> — ${L.slice(0, 2).map(j => esc(md(j.job_date) + ' ' + j.title)).join(', ')}${L.length > 2 ? ' 외' : ''} <span>일정에서 보기 →</span></a>` : ''; };
H.ACT.quoteConfirm = async el => { const j = J(el.dataset.j);
  const up = {status:'open'}; if (H.autoLive() && !j.live_code) { up.live_code = H.rnd(8); up.live_close_days = +((H.setting('live')||{}).close_days) || 7; }
  await H.q(sb.from('jobs').update(up).eq('id', j.id)); H.copy(jobMsg(Object.assign({}, j, up)), '확정 · 모집 시작 · 카톡 알림 문구 복사됐어요'); H.refresh(); };
function jobMsg(j){ const d = parse(j.job_date); return `[${H.C.BRAND}] 새 일정이 올라왔어요\n${d.getMonth()+1}/${d.getDate()}(${DOW[d.getDay()]}) ${j.start_time?j.start_time.slice(0,5):''} ${j.title}\n필요 ${j.headcount}명 · 일정판에서 신청해주세요`; }
H.ACT.jobCopy = el => H.copy(jobMsg(J(el.dataset.j)), '직원 안내 멘트를 복사했어요');

/* 직접 배정 */
H.ACT.assign = el => { const j = J(el.dataset.j), S = H.S;
  const ok = new Set((S.avail||[]).filter(a=>a.day===j.job_date && a.kind==='ok').map(a=>a.staff_id));
  const no = new Set((S.avail||[]).filter(a=>a.day===j.job_date && a.kind==='no').map(a=>a.staff_id));
  const tag = s => ok.has(s.id) ? ' ✓가능' : no.has(s.id) ? ' ✕불가' : '';
  const cand = S.staff.filter(s => s.status !== 'left' && j.teams.includes(s.team) && !j.assignments.some(a => a.staff_id === s.id && a.status === 'approved')).sort((a,b)=>(ok.has(b.id)-ok.has(a.id))||(no.has(a.id)-no.has(b.id)));
  const others = S.staff.filter(s => s.status !== 'left' && !j.teams.includes(s.team) && s.team !== 'RES');
  H.open(`<form data-f="assign"><h3>직접 배정</h3><p class="note" style="margin:-6px 0 10px">${esc(j.title)} · ${md(j.job_date)} · '가능'으로 표시한 사람이 앞에 와요</p>
    <div class="chips">${H.S.owner && !H.S.needV4 && !j.boss_on ? `<label><input type="checkbox" name="boss" value="1"><span>${esc(H.S.name||'대표')} (대표)</span></label>` : ''}${cand.map(s=>`<label><input type="checkbox" name="s" value="${s.id}"><span>${esc(s.name)}${s.status==='leave'?` (${H.STL(s).leave})`:''}${tag(s)}</span></label>`).join('') || '<span class="note">팀 직원이 없어요</span>'}</div>
    ${others.length?`<p class="note" style="margin:12px 0 6px">다른 팀에서 지원 <small>(도급 사장님도 여기서 · 그 사람에게만 배정돼요)</small></p><div class="chips">${others.map(s=>`<label><input type="checkbox" name="s" value="${s.id}"><span>${s.team} ${esc(s.name)}${tag(s)}</span></label>`).join('')}</div>`:''}
    ${H.sacts('배정')}<input type="hidden" name="id" value="${j.id}"></form>`); };
H.FORM.assign = async v => { const id = +v.get('id'); const ids = v.getAll('s'), me = v.get('boss') === '1'; if (!ids.length && !me) return H.close();
  const now = new Date().toISOString();
  if (ids.length) await H.q(sb.from('assignments').upsert(ids.map(s=>({job_id:id, staff_id:s, status:'approved', decided_at:now})), {onConflict:'job_id,staff_id'}));
  if (me) await H.q(sb.from('jobs').update({boss_on: true}).eq('id', id));   // 대표님도 한 자리
  const j = J(id); const n = new Set([...j.assignments.filter(a=>a.status==='approved').map(a=>a.staff_id), ...ids]).size + ((me || j.boss_on) ? 1 : 0) + H.helpers(j).length;
  if (j.status === 'open' && (n >= j.headcount || (H.isPartner(j) && ids.some(H.isPrt)) || H.prtOn(j))) await H.q(sb.from('jobs').update({status:'full'}).eq('id', id));   // 마감된 현장은 상태 그대로
  H.close(); H.toast('배정했어요 · 카톡으로 알려주세요'); H.refresh(); };

/* 외부지원 (일용직) — 직원 명단엔 안 넣고 이 현장에만 붙임 · 정산은 공제 없이 */
const recentHelpers = () => { const seen = {}, out = [];
  (H.S.jobs||[]).slice().sort((a,b) => (b.job_date||'').localeCompare(a.job_date||'')).forEach(j => H.helpers(j).forEach(x => { const k = x.name + '|' + (x.phone||''); if (!seen[k]) { seen[k] = 1; out.push(x); } }));
  return out.slice(0, 8); };
H.ACT.helperAdd = el => { const j = J(el.dataset.j), rc = recentHelpers().filter(x => !H.helpers(j).some(y => y.name === x.name && (y.phone||'') === (x.phone||'')));
  H.open(`<form data-f="helper"><h3>외부지원 추가</h3><p class="note" style="margin:-6px 0 10px">${esc(j.title)} · ${md(j.job_date)}<br>직원 명단엔 안 들어가요 · 이 현장 인원·마감·정산에만 잡혀요</p>
    ${rc.length ? `<p class="note" style="margin:0 0 6px">최근 외부지원 · 누르면 바로 추가</p><div class="chips" style="margin-bottom:10px">${rc.map(x => `<button type="button" class="pchip" data-a="helperQuick" data-j="${j.id}" data-n="${esc(x.name)}" data-p="${esc(x.phone||'')}" data-r="${esc(x.src||'')}">${esc(x.name)}${x.src?' · '+esc(x.src):''}</button>`).join('')}</div>` : ''}
    <div class="fg"><div class="field"><label>이름</label><input name="name" required placeholder="예: 홍길동 (모르면 외부1)"></div>
    <div class="field"><label>연락처 (선택)</label><input name="phone" inputmode="tel" placeholder="010-"></div>
    <div class="field full"><label>어디서 왔나요 (선택)</label><input name="src" placeholder="예: 인력사무소 · OO팀장 소개"></div></div>
    ${H.sacts('추가')}<input type="hidden" name="id" value="${j.id}"></form>`); };
async function helperPush(id, x){ const j = J(id); const list = H.helpers(j).concat([Object.assign({id: H.rnd(6), pay: null, extra: null, memo: null, paid: false}, x)]);
  const up = {helpers: list}; if (H.crewN(j) + 1 >= j.headcount && j.status === 'open') up.status = 'full';
  await H.q(sb.from('jobs').update(up).eq('id', id)); H.close(); H.toast(`외부지원 ${x.name}님 추가했어요`); H.refresh(); }
H.FORM.helper = async v => helperPush(+v.get('id'), {name: v.get('name').trim(), phone: H.nn(v.get('phone')), src: H.nn(v.get('src'))});
H.ACT.helperQuick = el => helperPush(+el.dataset.j, {name: el.dataset.n, phone: el.dataset.p || null, src: el.dataset.r || null});
H.ACT.helperDel = async el => { const j = J(el.dataset.j), x = H.helpers(j).find(y => y.id === el.dataset.h); if (!x) return;
  if (!confirm(`외부지원 ${x.name}님을 이 현장에서 뺄까요?`)) return;
  const up = {helpers: H.helpers(j).filter(y => y.id !== x.id)}; if (j.status === 'full' && H.crewN(j) - 1 < j.headcount) up.status = 'open';
  await H.q(sb.from('jobs').update(up).eq('id', j.id)); H.toast('외부지원을 뺐어요'); H.refresh(); };

// 1227 💼 하진이 받아온 일 — 그 달 몇 번째
H.byRank = j => { if (!j.created_by || j.status === 'cancelled') return ''; const m = String(j.job_date).slice(0, 7);
  const L = (H.S.jobs || []).filter(x => x.created_by === j.created_by && x.status !== 'cancelled' && String(x.job_date).slice(0, 7) === m).sort((a, b) => a.job_date < b.job_date ? -1 : a.job_date > b.job_date ? 1 : a.id - b.id);
  const i = L.findIndex(x => x.id === j.id); return i < 0 ? '' : ` <span class="bycnt">💼 ${+m.slice(5)}월 ${i + 1}번째</span>`; };

/* 당일 마감 · 지급액 */
H.ACT.payClose = el => { const j = J(el.dataset.j);
  const ap = j.assignments.filter(a => a.status === 'approved');
  const presets = [60000,70000,80000,100000,120000,150000];   // 빠른 금액 (대표님 지정)
  H.open(`<form data-f="pay"><h3>당일 마감 · 지급액</h3><p class="note" style="margin:-6px 0 10px">${esc(j.title)} · ${md(j.job_date)}<br>직원은 마감 후에 자기 금액만 봐요. 공제(3.3% 등)는 직원별 지급 방식대로 정산에서 계산돼요.</p>
    ${ap.map(a => `<div style="display:grid;grid-template-columns:72px 1fr 1fr;gap:6px;align-items:center;padding:8px 0 2px;border-top:1px solid var(--line)"><b>${esc(H.P(a.staff_id).name)}</b>
      <input class="in num" type="text" inputmode="numeric" name="pay_${a.staff_id}" value="${a.pay_amount!=null?Number(a.pay_amount).toLocaleString():''}" placeholder="금액 직접 입력" data-c="payFmt">
      <input class="in num" type="text" inputmode="numeric" name="extra_${a.staff_id}" value="${a.extra_amount!=null?Number(a.extra_amount).toLocaleString():''}" placeholder="추가수당" data-c="payFmt"></div>
      ${presets.length?`<div class="chips" style="margin:6px 0 0 78px">${presets.map(p=>`<button type="button" class="pchip" data-a="payPick" data-s="${a.staff_id}" data-v="${p}">${(p/10000).toLocaleString()}만</button>`).join('')}</div>`:''}
      <div class="note" id="net_${a.staff_id}" style="margin:4px 0 0 78px">${payNet(a.staff_id, a.pay_amount, a.extra_amount)}</div>
      <input class="in" style="margin:4px 0 6px" name="memo_${a.staff_id}" value="${esc(a.pay_memo||'')}" placeholder="${esc(H.P(a.staff_id).name)} 메모 (추가작업 내용 등)">`).join('') || (H.helpers(j).length ? '' : '<p class="empty">확정된 사람이 없어요</p>')}
    ${H.helpers(j).map(x => `<div style="display:grid;grid-template-columns:72px 1fr 1fr;gap:6px;align-items:center;padding:8px 0 2px;border-top:1px solid var(--line)"><b>${esc(x.name)}<small class="note" style="display:block;font-weight:400">외부지원</small></b>
      <input class="in num" type="text" inputmode="numeric" name="pay_h_${x.id}" value="${x.pay!=null?Number(x.pay).toLocaleString():''}" placeholder="금액 직접 입력" data-c="payFmt">
      <input class="in num" type="text" inputmode="numeric" name="extra_h_${x.id}" value="${x.extra!=null?Number(x.extra).toLocaleString():''}" placeholder="추가수당" data-c="payFmt"></div>
      <div class="chips" style="margin:6px 0 0 78px">${presets.map(p=>`<button type="button" class="pchip" data-a="payPick" data-s="h_${x.id}" data-v="${p}">${(p/10000).toLocaleString()}만</button>`).join('')}</div>
      <div class="note" id="net_h_${x.id}" style="margin:4px 0 0 78px">${payNet('h_'+x.id, x.pay, x.extra)}</div>
      <input class="in" style="margin:4px 0 6px" name="memo_h_${x.id}" value="${esc(x.memo||'')}" placeholder="${esc(x.name)} 메모 (소속·추가작업 등)">`).join('')}
    ${j.boss_on ? `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)"><b>${esc(H.S.name||'대표')}</b><span class="note">대표 · 지급 없음</span></div>` : ''}
    ${H.sacts('마감 저장')}<input type="hidden" name="id" value="${j.id}"></form>`); };
// 실지급액 (직원 지급 방식대로 공제 — 직원 '내 돈'에 보이는 금액과 같음)
function payNet(sid, pay, extra){ const g = (+pay||0) + (+extra||0); if (!g) return '';
  if (String(sid).startsWith('h_')) return `💸 실제 보낼 돈 <b>${H.won(g)}원</b> <span>(외부지원 · 공제 없음)</span>`;
  const st = H.P(sid);
  const ded = st.pay_type === 'salary' ? 0 : H.deduct(st.pay_type, g, 1), t = H.PT[st.pay_type] || '공제 없음';
  return `💸 실제 보낼 돈 <b>${H.won(g - ded)}원</b> <span>(${ded ? t + ' −' + H.won(ded) + '원' : t})</span>`; }
function payNetUpd(sid){ const f = document.querySelector('#sheet form[data-f="pay"]'), o = document.getElementById('net_' + sid); if (!f || !o) return;
  o.innerHTML = payNet(sid, H.nnum(f.elements['pay_' + sid].value), H.nnum(f.elements['extra_' + sid].value)); }
H.ACT.payPick = el => { const inp = document.querySelector(`[name="pay_${el.dataset.s}"]`); if (inp) { inp.value = Number(el.dataset.v).toLocaleString(); inp.classList.add('filled'); payNetUpd(el.dataset.s); } };
H.CHANGE.payFmt = el => { const n = H.nnum(el.value); if (n != null && !isNaN(n)) el.value = n.toLocaleString(); payNetUpd(el.name.replace(/^(pay|extra)_/, '')); };
H.FORM.pay = async v => { const id = +v.get('id'); const j = J(id);
  for (const a of j.assignments.filter(a=>a.status==='approved'))
    await H.paySet(id, a.staff_id, {pay_amount:H.nnum(v.get('pay_'+a.staff_id)), extra_amount:H.nnum(v.get('extra_'+a.staff_id)), pay_memo:H.nn(v.get('memo_'+a.staff_id))});
  // 1226 작업 중인 현장은 금액만 저장할지 물어봄 (작업 도중 금액 넣다가 마감돼 버리던 문제)
  const closeIt = j.status === 'done' || j.work_done_at || confirm('아직 [작업 끝]이 안 된 현장이에요.\n\n확인 = 마감까지 하기\n취소 = 금액만 저장 (마감 안 함)');
  const up = closeIt ? {status:'done'} : {};
  if (H.helpers(j).length) up.helpers = H.helpers(j).map(x => Object.assign({}, x, {pay:H.nnum(v.get('pay_h_'+x.id)), extra:H.nnum(v.get('extra_h_'+x.id)), memo:H.nn(v.get('memo_h_'+x.id))}));
  if (Object.keys(up).length) await H.q(sb.from('jobs').update(up).eq('id', id));
  H.close(); H.toast(closeIt ? '마감 저장 · 직원들이 자기 금액을 볼 수 있어요' : '금액만 저장했어요 · 마감은 아직이에요'); H.refresh(); };

/* 내 일정 (대표) */
const BIZ = [['clean','클린'],['res','부동산'],['ago','아고'],['edu','교육'],['common','공통'],['me','개인']];
H.evSheet = e => evSheet(e);
function evSheet(e){
  e = e || {ev_date: st().sel, kind:'기타', biz:'common'};
  H.open(`<form data-f="ev"><h3>${e.id?'내 일정 수정':'내 일정 올리기'}</h3><div class="fg">
    <div class="field full"><label>사업 꼬리표</label><div class="chips">${BIZ.map(([k,l])=>`<label><input type="radio" name="biz" value="${k}" ${e.biz===k?'checked':''}><span>${l}</span></label>`).join('')}</div></div>
    <div class="field"><label>날짜</label><input type="date" name="ev_date" value="${e.ev_date}" required></div>
    ${tmField('ev_time', e.ev_time)}
    <div class="field"><label>종류</label><select name="kind">${['기타','미팅','외근','회의','교육','계약','잔금','안내','견적','임장','면접','개인'].map(k=>`<option ${e.kind===k?'selected':''}>${k}</option>`).join('')}</select></div>
    <div class="field"><label>매물번호 (선택)</label><input name="maemul_id" value="${esc(e.maemul_id||'')}" placeholder="2610-원001"></div>
    <div class="field full"><label>제목</label><input name="title" value="${esc(e.title||'')}" required></div>
    <div class="field full"><label>메모 (나만 보기)</label><input name="memo" value="${esc(e.memo||'')}"></div>
    <div class="field full"><label>함께할 사람 초대 <small class="note">초대하면 그 사람 일정에 들어가고 1:1 대화로 알림이 가요</small></label>${invitePick(e.invite||[])}</div>
  </div>${H.sacts('저장', e.id?`<button type="button" class="btn danger" data-a="evDel" data-id="${e.id}" style="flex:0 0 auto">삭제</button>`:'')}<input type="hidden" name="id" value="${e.id||''}"></form>`);
}
// 1205zn 내 일정에 직원 초대 (회의·교육) — 사람마다 그 사람 일정에 복사본(grp로 묶음) + 1:1 알림
function invitePick(sel){ const L = (H.S.staff || []).filter(s => s.active !== false && !s.left_at && s.status !== 'left').slice().sort((a, b) => (H.RANK.indexOf(a.role) + 1 || 99) - (H.RANK.indexOf(b.role) + 1 || 99) || String(a.name).localeCompare(b.name));
  return `<div class="evinv">${L.map(s => `<label><input type="checkbox" name="inv" value="${s.id}" ${sel.includes(s.id) ? 'checked' : ''}><span>${esc(s.name)} <small>${esc(s.role || '')}</small></span></label>`).join('')}</div>`; }
H.ACT.evNew = el => { H.close(); setTimeout(()=>evSheet({ev_date: el.dataset.d || st().sel, kind:'기타', biz:'common'}), 10); };
H.ACT.evEdit = el => evSheet((H.S.events||[]).find(e=>e.id==el.dataset.id));
H.ACT.evDel = async el => { if (!confirm('이 일정을 지울까요?')) return; const e = (H.S.events||[]).find(x => x.id == el.dataset.id);
  if (e && e.grp) await H.q(sb.from('events').delete().eq('grp', e.grp).not('staff_id', 'is', null)); await H.q(sb.from('events').delete().eq('id', +el.dataset.id)); H.close(); H.refresh(); };
H.FORM.ev = async v => { const row = {ev_date:v.get('ev_date'), ev_time:H.nn(v.get('ev_time')), kind:v.get('kind'), biz:v.get('biz')||'common', maemul_id:H.nn(v.get('maemul_id')), title:v.get('title').trim(), memo:H.nn(v.get('memo')), staff_id:null, show_boss:true};
  const id = v.get('id'), inv = v.getAll('inv'), prev = id ? (H.S.events||[]).find(x => x.id == id) : null;
  if (inv.length || (prev && prev.grp)) { row.invite = inv; row.grp = (prev && prev.grp) || ('g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)); }
  const {error} = await (id ? sb.from('events').update(row).eq('id', +id) : sb.from('events').insert(row));
  if (error) { if (/invite|grp/.test(error.message || '')) return H.toast('초대를 쓰려면 SQL(update_ev_invite.sql)을 먼저 넣어주세요'); return H.toast('저장 실패: ' + error.message); }
  if (row.grp) { const old = prev && prev.invite || []; const keep = inv.filter(x => old.includes(x)), add = inv.filter(x => !old.includes(x)), gone = old.filter(x => !inv.includes(x));
    if (gone.length) await H.q(sb.from('events').delete().eq('grp', row.grp).in('staff_id', gone));
    const copy = sid => ({ev_date:row.ev_date, ev_time:row.ev_time, kind:row.kind, biz:row.biz, title:row.title, memo:null, staff_id:sid, show_boss:false, grp:row.grp});
    if (keep.length) await H.q(sb.from('events').update({ev_date:row.ev_date, ev_time:row.ev_time, kind:row.kind, biz:row.biz, title:row.title}).eq('grp', row.grp).in('staff_id', keep));
    if (add.length) await H.q(sb.from('events').insert(add.map(copy))); }
  H.close(); H.toast(inv.length ? `저장했어요 · ${inv.length}명에게 알림이 가요` : '저장했어요'); H.refresh(); };

/* ---------- 고객님 방 링크 ---------- */
H.liveMsg = j => `[리츠종합클린] 안녕하세요, 고객님 😊\n${j.live_title||j.title} 작업을 위한 고객님 전용 방이에요.\n\n작업 사진이 실시간으로 올라오고, 요청 사항도 이 방에 바로 남기실 수 있어요.\n👉 ${H.liveUrl(j.live_code)}\n\n작업이 끝나면 전·후 사진과 잔금 안내로 바뀌어요.`;
H.ACT.liveSheet = async el => {
  let j = J(el.dataset.j);
  if (!j.live_code) { const code = H.rnd(8), days = +((H.setting('live')||{}).close_days) || 7; await H.q(sb.from('jobs').update({live_code: code, live_close_days: days}).eq('id', j.id)); j.live_code = code; j.live_close_days = days; H._dirty = Date.now(); H.toast('고객님 방 링크를 발급했어요'); }
  const cfg = H.setting('live') || {};
  const done = j.work_done_at || j.done_at; const close = done ? addDays(new Date(done), j.live_close_days) : null;
  const state = j.live_closed || (close && close < new Date()) ? '<span class="pill p-mute">닫힘</span>' : done ? '<span class="pill p-ok">완료 리포트</span>' : '<span class="pill p-ok">열림 · 작업 중</span>';
  H.open(`<h3>🔗 고객님 방 링크 · ${esc(j.title)}</h3>
    <div class="lnk">${esc(H.liveUrl(j.live_code))}</div>
    <div class="acts" style="margin:10px 0 12px"><button class="btn sm" data-a="liveCopy" data-j="${j.id}">링크 복사</button><button class="btn sm" data-a="liveMsgCopy" data-j="${j.id}">안내 멘트 복사</button><a class="btn sm ghost" href="${H.liveUrl(j.live_code)}" target="_blank" rel="noopener">미리보기</a><button class="btn sm ghost" data-a="liveQR" data-j="${j.id}">QR 보기</button><button class="btn sm ghost" data-a="liveNew" data-j="${j.id}">새로 발급</button><button class="btn sm danger" data-a="liveClose" data-j="${j.id}">${j.live_closed?'다시 열기':'지금 닫기'}</button></div>
    <div class="opt"><span>링크 상태</span><span>${state} <span class="note">고객님 ${j.live_views}번 봄 · 사진 ${H.photosOf(j.id).length}장</span></span></div>
    <div class="opt"><span>자동으로 닫기</span><select class="in sm" style="width:auto" data-c="liveDays" data-j="${j.id}">${[1,3,7,14,30].map(d=>`<option value="${d}" ${j.live_close_days===d?'selected':''}>작업 끝 + ${d}일</option>`).join('')}</select></div>
    <div class="opt"><span>작업 끝 표시</span>${j.work_done_at?`<span class="note">${new Date(j.work_done_at).toLocaleString('ko-KR')}</span>`:`<button class="btn sm ghost" data-a="liveDone" data-j="${j.id}">지금 작업 끝으로</button>`}</div>
    <div class="ptitle">고객님께 보낼 안내 멘트 <small class="note">(문자로 보내요)</small></div><div class="kwrap"><div class="kmsg">${esc(H.liveMsg(j))}</div></div>
    <div id="qrbox" style="margin-top:10px"></div>
    <p class="note">고객님이 처음 들어오면 청소 서비스 안내 → 추가 옵션 안내가 떠요. 작업이 끝나면 계좌 안내와 잔금, 닫히면 마감 인사와 네이버 후기 버튼이 나와요. (설정: 홍보 탭 › 고객님 방 링크 설정)</p>
    <div class="sacts"><button type="button" class="btn ghost" data-a="close">닫기</button>${H.photosOf(j.id).length?`<button class="btn" data-a="photosSheet" data-j="${j.id}">사진함 보기</button>`:''}</div>`);
  if (!cfg.review_url) H.toast('네이버 후기 주소가 비어 있어요 · 홍보 탭 › 고객님 방 링크 설정');
};
H.ACT.liveCopy = el => H.copy(H.liveUrl(J(el.dataset.j).live_code), '링크를 복사했어요');
H.ACT.liveMsgCopy = el => H.copy(H.liveMsg(J(el.dataset.j)), '안내 멘트를 복사했어요 · 문자로 보내주세요');
H.ACT.liveNew = async el => { if (!confirm('새로 발급하면 예전 링크는 바로 막혀요. 올린 사진도 새 링크로 옮겨지지 않아요. 계속할까요?')) return;
  const j = J(el.dataset.j); const code = H.rnd(8); await H.q(sb.from('jobs').update({live_code: code, live_views:0}).eq('id', j.id)); j.live_code = code; j.live_views = 0; H.toast('새 링크를 발급했어요'); H.ACT.liveSheet(el); H._dirty = Date.now(); };
H.ACT.liveClose = async el => { const j = J(el.dataset.j); await H.q(sb.from('jobs').update({live_closed: !j.live_closed}).eq('id', j.id)); j.live_closed = !j.live_closed; H.toast(j.live_closed?'닫았어요':'다시 열었어요'); H.ACT.liveSheet(el); H._dirty = Date.now(); };
H.ACT.liveDone = async el => { const j = J(el.dataset.j); const t = new Date().toISOString(); await H.q(sb.from('jobs').update({work_done_at: t}).eq('id', j.id)); j.work_done_at = t; H.ACT.liveSheet(el); H._dirty = Date.now(); };
H.CHANGE.liveDays = async el => { const j = J(el.dataset.j); await H.q(sb.from('jobs').update({live_close_days: +el.value}).eq('id', j.id)); j.live_close_days = +el.value; H.toast('저장했어요'); };
H.ACT.liveQR = async el => { const j = J(el.dataset.j); const box = document.getElementById('qrbox');
  try {
    if (!window.QRCode) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    box.innerHTML = '<div id="qrimg" style="width:180px;padding:8px;border:1px solid var(--line);border-radius:10px;background:#fff"></div><div class="note">현장에서 고객님 폰으로 찍으면 바로 열려요</div>';
    new QRCode(document.getElementById('qrimg'), {text: H.liveUrl(j.live_code), width: 162, height: 162, correctLevel: QRCode.CorrectLevel.M});
  } catch(_) { box.innerHTML = '<div class="note">QR을 불러오지 못했어요. 링크 복사로 보내 주세요.</div>'; } };

/* 사진함 */
H.ACT.photosSheet = el => { const j = J(el.dataset.j); const ph = H.photosOf(j.id);
  const lab = {before:'작업 전', during:'작업 중', after:'작업 후'};
  H.open(`<h3>📷 ${esc(j.title)} · 사진 ${ph.length}장</h3><p class="note" style="margin:-6px 0 10px">직원이 현장노트에서 올린 사진이에요. 흐린 사진은 고객 화면에서 숨겨요.</p>
    <div class="ph-grid">${ph.map(p=>`<figure class="${p.hidden?'hid':''}"><a href="${H.photoUrl(p.path, p.bucket)}" target="_blank" rel="noopener"><img loading="lazy" src="${H.photoUrl(p.path, p.bucket)}" alt=""></a><figcaption>${lab[p.stage]||''} · ${esc(H.P(p.staff_id).name)} <button class="btn sm ghost" style="padding:1px 6px;font-size:11px" data-a="phHide" data-id="${p.id}" data-j="${j.id}">${p.hidden?'보이기':'숨기기'}</button></figcaption></figure>`).join('') || '<p class="empty">아직 사진이 없어요</p>'}</div>
    <div class="sacts"><button class="btn ghost" data-a="close">닫기</button></div>`, true); };
H.ACT.phHide = async el => { const p = H.S.photos.find(x=>x.id==el.dataset.id); await H.q(sb.from('job_photos').update({hidden: !p.hidden}).eq('id', p.id)); p.hidden = !p.hidden; H.ACT.photosSheet(el); };

/* ---------- 1108 → 1125: 내 현장 다이어리 — 대표님: 왼쪽 미리보기 + 오른쪽 고치기 (대문·한마디·반응·이야기) ---------- */
const DY_RX = ['👏','💪','🔥','❤️','😂'];
const DY_TIPS = ['고생 많았어요! 오늘도 반짝반짝 ✨', '꼼꼼함이 사진에서 보여요 👍', '호흡 척척, 최고의 팀이에요'];
const dyShort = n => { n = String(n||'').trim(); return n.length >= 3 ? n.slice(-2) : n; };
H.ACT.dyBoss = async el => { const id = +el.dataset.j, j = J(id); if (!j) return;
  let row = {}, cm = [], rx = [];
  try { [row, cm, rx] = await Promise.all([
      H.q(sb.from('jobs').select('diary_note,diary_cover').eq('id', id).single()),
      H.q(sb.from('diary_comment').select('id,body,boss,staff_id,created_at,hidden').eq('job_id', id).order('created_at')),
      H.q(sb.from('diary_react').select('emoji,who').eq('job_id', id))]);
  } catch(_){ return H.toast('다이어리 SQL을 먼저 넣어주세요 (update_diary.sql)'); }
  const n = {}, mine = new Set(); (rx||[]).forEach(r => { n[r.emoji] = (n[r.emoji]||0) + 1; if (r.who === 'boss') mine.add(r.emoji); });
  const ph = H.photosOf(id).filter(p => !p.hidden && ['live','chat'].includes(p.bucket||'live') && !/\.(mp4|mov|webm|m4v|heic|heif|pdf)$/i.test(p.path)).sort((a,b) => String(a.created_at).localeCompare(String(b.created_at)))
    .map(p => ({...p, path: p.bucket === 'chat' ? H.photoUrl(p.path, 'chat') : p.path}));   // 1125: 고객님 방 사진은 전체 주소로 (직원 다이어리도 그대로 읽음)
  const cv = row.diary_cover, crew = (j.assignments||[]).filter(a => a.status === 'approved').map(a => H.P(a.staff_id).name);
  const cms = (cm||[]).filter(c => !c.hidden), u = p => /^https?:/.test(p) ? p : H.photoUrl(p);
  const pair = cv ? `<div class="cv one" style="background-image:url('${u(cv)}')"></div>`
    : ph.length ? `<div class="cv"><div style="background-image:url('${u(ph[0].path)}')"></div><div style="background-image:url('${u(ph[ph.length-1].path)}')"></div><span class="tg l">BEFORE</span><span class="tg r">AFTER</span></div>`
    : `<div class="cv none"><span>${esc(j.title)}</span></div>`;
  const d = new Date(j.job_date + 'T00:00:00');
  H.open(`<div class="dyb-hd"><span class="ic">📔</span><div><h3>${esc(j.title)}</h3><small>${d.getMonth()+1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]}) · 현장 다이어리</small></div><button class="dyb-x" data-a="close" aria-label="닫기">×</button></div>
    <div class="dyb-g">
      <div class="dyb-pv"><div class="lab">직원들한테 이렇게 보여요</div>
        <div class="dyb-cd">${pair}<div class="bd"><h4>${esc(j.title)}</h4>
          <div class="cr">${crew.slice(0,4).map((nm,i) => `<b class="av c${i%3}">${esc(dyShort(nm))}</b>`).join('')}<span>${crew.length ? crew.length + '명 함께' : '배정 없음'}</span>${j.work_done_at||j.done_at ? '<em class="st">완료!</em>' : ''}</div>
          <div class="note"><i>오늘의 한마디</i><span id="dyPv">${row.diary_note ? esc(row.diary_note) : '<span class="auto">(비워두면 현장에 맞는 문구가 자동으로 들어가요)</span>'}</span></div>
          <div class="rxs">${DY_RX.filter(e => n[e]).map(e => `<span class="rx${mine.has(e)?' on':''}">${e} <b>${n[e]}</b></span>`).join('')}<span class="cmn">💬 이야기 ${cms.length}</span></div></div></div>
        <div class="tip">고객 이름·전화·금액은 안 보여요</div></div>
      <div class="dyb-ed">
        <div class="ds"><h5>🖼 대문 사진 <small>현장 사진에서 눌러 고르기 · 안 고르면 첫 사진=전, 마지막=후</small></h5>
          <div class="ph">${(ph.length > 12 ? ph.slice(0,6).concat(ph.slice(-6)) : ph).map(p => `<button style="background-image:url('${u(p.path)}')" class="${cv===p.path?'on':''}" data-a="dyCoverPick" data-j="${id}" data-p="${esc(p.path)}"></button>`).join('')}
            <label class="add">＋ 올리기<input type="file" accept="image/*" hidden data-c="dyCover" data-j="${id}"></label>${cv ? `<button class="add" data-a="dyCoverDel" data-j="${id}">자동으로</button>` : ''}</div></div>
        <div class="ds"><h5>✍️ 오늘의 한마디 <small>비워두면 자동 문구</small></h5>
          <textarea id="dyNote" rows="2" maxlength="200" placeholder="예) 욕실 수전 물때까지 반짝! 두 분 호흡 최고였어요">${esc(row.diary_note||'')}</textarea>
          <div class="dchips">${DY_TIPS.map(t => `<button class="chip ai" data-a="dyTip" data-t="${esc(t)}">✨ ${esc(t)}</button>`).join('')}<button class="chip" data-a="dyTip" data-t="">자동으로 두기</button><button class="btn sm" data-a="dyNoteSave" data-j="${id}">한마디 저장</button></div></div>
        <div class="ds"><h5>👏 대표님 반응 <small>누르면 직원 화면에 바로 떠요</small></h5>
          <div class="rbtn">${DY_RX.map(e => `<button class="${mine.has(e)?'on':''}" data-a="dyRx" data-j="${id}" data-e="${e}">${e}</button>`).join('')}</div></div>
        <div class="ds"><h5>💬 이야기 <small>${cms.length}개 · 대표님이 남기면 함께한 직원 폰으로 알림이 가요</small></h5>
          ${cms.map(c => `<div class="dcm${c.boss?' bs':''}"><div class="h"><b>${c.boss ? '권성환 대표' : esc(H.P(c.staff_id).name)} · ${H.hm(c.created_at)}</b><button data-a="dyCmHide" data-id="${c.id}" data-j="${id}">숨기기</button></div><div>${esc(c.body)}</div></div>`).join('') || '<p class="empty" style="margin:4px 0">아직 이야기가 없어요</p>'}
          <div class="din"><input id="dyCm" maxlength="300" placeholder="대표님 한마디 (직원들한테 보여요)"><button class="btn" data-a="dyCmAdd" data-j="${id}">올리기</button></div></div>
      </div></div>`, true);
  const sh = document.getElementById('sheet'); sh.classList.add('dyb');
  const ta = document.getElementById('dyNote'), pv = document.getElementById('dyPv');
  ta.addEventListener('input', () => { const v = ta.value.trim(); pv.innerHTML = v ? esc(v) : '<span class="auto">(비워두면 현장에 맞는 문구가 자동으로 들어가요)</span>'; }); };
H.ACT.dyTip = el => { const ta = document.getElementById('dyNote'); ta.value = el.dataset.t; ta.dispatchEvent(new Event('input')); };
H.ACT.dyNoteSave = async el => { const v = (document.getElementById('dyNote').value||'').trim();
  await H.q(sb.from('jobs').update({diary_note: v || null}).eq('id', +el.dataset.j)); H.toast('한마디 저장했어요'); };
H.ACT.dyRx = async el => { const id = +el.dataset.j, e = el.dataset.e;
  if (el.classList.contains('on')) await H.q(sb.from('diary_react').delete().eq('job_id', id).eq('who', 'boss').eq('emoji', e));
  else await H.q(sb.from('diary_react').insert({job_id: id, who: 'boss', emoji: e}));
  H.ACT.dyBoss(el); };
H.ACT.dyCoverPick = async el => { await H.q(sb.from('jobs').update({diary_cover: el.dataset.p}).eq('id', +el.dataset.j)); H.toast('대문 사진 바꿨어요'); H.ACT.dyBoss(el); };
H.ACT.dyCmAdd = async el => { const v = (document.getElementById('dyCm').value||'').trim(); if (!v) return;
  await H.q(sb.from('diary_comment').insert({job_id: +el.dataset.j, boss: true, body: v.slice(0,300)})); H.toast('올렸어요 · 함께한 직원에게 알림 갔어요'); H.ACT.dyBoss(el); };
H.ACT.dyCmHide = async el => { if (!confirm('이 이야기를 숨길까요?')) return; await H.q(sb.from('diary_comment').update({hidden: true}).eq('id', +el.dataset.id)); H.ACT.dyBoss(el); };
H.ACT.dyCoverDel = async el => { await H.q(sb.from('jobs').update({diary_cover: null}).eq('id', +el.dataset.j)); H.ACT.dyBoss(el); };
H.CHANGE.dyCover = async el => { const f = el.files && el.files[0]; if (!f) return; const id = +el.dataset.j;
  H.toast('올리는 중…');
  const ext = (f.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg', path = `diary/${id}-${Date.now()}.${ext}`;
  const {error} = await sb.storage.from('live').upload(path, f, {contentType: f.type || 'image/jpeg', cacheControl: '31536000'});
  if (error) return H.toast('올리기 실패 · ' + error.message);
  if (window.epThumbUp) await epThumbUp(sb, 'live', path, f);
  await H.q(sb.from('jobs').update({diary_cover: path}).eq('id', id)); H.toast('대문 사진 바꿨어요'); H.ACT.dyBoss(el); };

/* ---------- 1108: 🚚 용달 — 문의글 붙여넣기 → 날짜·시간·성함·전화·출발지·도착지·차량·금액·메모 ---------- */
const dongOf = a => { a = String(a||'').replace(/^(부산광역시|부산시|부산)\s*/,''); const m = a.match(/(\S+?[동읍면리가])(?=\s|\d|$)/) || a.match(/(\S+[구군])/); return m ? m[1] : a.split(' ')[0] || ''; };
H.parseTruck = raw => {
  const t0 = String(raw||'').replace(/\r/g,''), o = {}, base = H.parseOrder ? H.parseOrder(t0) : {};
  if (base.job_date) o.job_date = base.job_date;
  else { const md2 = t0.match(/(?:^|[^\d])(\d{1,2})\s*\/\s*(\d{1,2})(?!\d)/); if (md2 && +md2[1] <= 12 && +md2[2] <= 31) { const n = new Date(); let y = n.getFullYear(); if (+md2[1] < n.getMonth() + 1 - 6) y++; o.job_date = `${y}-${String(md2[1]).padStart(2,'0')}-${String(md2[2]).padStart(2,'0')}`; } } if (base.start_time) o.start_time = base.start_time;
  const segs = t0.split(/\n|(?<!\d)\s*\/\s*|\s*\/\s*(?!\d)/).map(x => x.trim()).filter(Boolean), memo = [];
  const money = x => { x = String(x).replace(/,/g,''); let m = x.match(/(\d+(?:\.\d+)?)\s*만\s*(\d+)?\s*천?/); if (m) return Math.round(parseFloat(m[1])*10000 + (m[2] ? +m[2]*1000 : 0)); m = x.match(/(\d{4,})\s*원/); return m ? +m[1] : null; };
  const val = (x, k) => x.replace(new RegExp('^.*?(' + k + ')\\s*[:：]?\\s*'), '').trim();
  segs.forEach(x => {
    const ph = x.match(/01\d[-\s.]?\d{3,4}[-\s.]?\d{4}/);
    if (ph && !o.cust_phone) { o.cust_phone = ph[0].replace(/[\s.]/g,'-').replace(/^(01\d)(\d{3,4})(\d{4})$/,'$1-$2-$3'); const nm = x.replace(ph[0],'').replace(/(고객님?|성함|이름|연락처|전화번호?|[:：,])/g,' ').trim().match(/^([가-힣]{2,4})(?:\s*님)?$/); if (nm && !o.cust_name) o.cust_name = nm[1]; return; }
    const nm2 = x.match(/(성함|이름|고객명)\s*[:：]?\s*([가-힣]{2,4})/); if (nm2) { if (!o.cust_name) o.cust_name = nm2[2]; return; }
    if (/(안녕|문의|감사|부탁)/.test(x) && x.length <= 25) return;
    if (/^(날짜|일시|시간)\s*[:：]/.test(x)) return;
    if (/(출발지?|상차지?|출발 ?주소)/.test(x)) { o.address = val(x, '출발 ?주소|출발지?|상차지?'); return; }
    if (/(도착지?|하차지?|도착 ?주소)/.test(x)) { o.dest_address = val(x, '도착 ?주소|도착지?|하차지?'); return; }
    const vh = x.match(/(\d(?:\.\d)?\s*톤(?:\s*(?:탑차|윙바디|카고))?|다마스|라보|탑차|윙바디)/); if (vh && !o.vehicle && x.length <= 12) { o.vehicle = vh[1].replace(/\s+/g,''); return; }
    if (/예약금/.test(x)) { const v = money(x); if (v != null) { o.deposit_amount = v; return; } }
    if (/(금액|비용|운임|요금|가격)/.test(x) || /^\s*\d+(?:\.\d+)?\s*만\s*원?\s*$|^\s*[\d,]{5,}\s*원\s*$/.test(x)) { const v = money(x); if (v != null && o.total_amount == null) { o.total_amount = v; return; } }
    if (/^([가-힣]{2,4})\s*님?$/.test(x) && !o.cust_name) { o.cust_name = x.replace(/\s*님$/,''); return; }
    if (/(\d{1,2}\s*월\s*\d{1,2}\s*일|\d{4}[.\-/]\d{1,2}[.\-/]\d{1,2}|(오전|오후|아침|저녁)\s*\d{1,2}\s*시|\d{1,2}\s*시)/.test(x) && x.length <= 22) return;
    if (vh && !o.vehicle) o.vehicle = vh[1].replace(/\s+/g,'');
    memo.push(x.replace(/^(짐|물품|내용|메모)\s*[:：]?\s*/, ''));
  });
  if (!o.cust_name && base.cust_name) o.cust_name = base.cust_name;
  if (memo.length) o.public_note = memo.join(' · ').slice(0, 200);
  return o;
};
function truckSheet(j){
  const S = H.S; j = j || {job_date: st().sel < ymd(H.today()) ? ymd(H.today()) : st().sel, start_time: '09:00', boss_on: true};
  const who = j.id ? (j.boss_on ? 'boss' : /^외주 /.test(j.admin_memo||'') ? 'vendor' : 'staff') : 'boss';
  const vend = who === 'vendor' ? (j.admin_memo||'').replace(/^외주\s*/,'').split(' · ')[0] : '';
  const memo = (j.admin_memo||'').replace(/^외주\s*[^·]*(·\s*)?/,'').trim();
  H.open(`<form data-f="truck"><h3>🚚 ${j.id ? '용달 수정' : '용달'}</h3>
    ${j.id ? '' : `<details class="jpaste" open><summary>📋 문의글 붙여넣기 → 자동 채우기</summary>
      <textarea id="tpaste" rows="4" placeholder="카톡·문자 문의글을 통째로 붙여넣으세요&#10;예) 홍길동 / 010-1234-5678 / 11월 12일 오전 9시&#10;출발 수영구 광안동 123 / 도착 해운대구 우동 456 / 1톤 / 냉장고·박스 15개 / 12만"></textarea>
      <button type="button" class="btn" data-a="truckPaste" style="width:100%">자동 채우기</button><div id="tpaste-out" class="note"></div></details>`}
    <div class="fg">
      <div class="field"><label>날짜</label><input type="date" name="job_date" value="${j.job_date}" required></div>
      ${tmField('start_time', j.start_time)}
      <div class="field"><label>고객 성함</label><input name="cust_name" value="${esc(j.cust_name||'')}" placeholder="홍길동"></div>
      <div class="field"><label>전화번호</label><input name="cust_phone" type="tel" inputmode="tel" value="${esc(j.cust_phone||'')}" placeholder="010-0000-0000"></div>
      <div class="field full"><label>● 출발지</label><input name="address" value="${esc(j.address||'')}" placeholder="수영구 광안동 123 3층 (엘베 없음)" required></div>
      <div class="field full"><label>○ 도착지</label><input name="dest_address" value="${esc(j.dest_address||'')}" placeholder="해운대구 우동 456"></div>
      <div class="field"><label>차량</label><input name="vehicle" value="${esc(j.vehicle||'')}" list="tvh" placeholder="1톤"><datalist id="tvh">${['1톤','1톤 탑차','1.4톤','2.5톤','다마스','라보'].map(v=>`<option value="${v}">`).join('')}</datalist></div>
      <div class="field"><label>금액</label><input type="number" name="total_amount" step="1" value="${j.total_amount??''}"></div>
      <div class="field"><label>예약금 <small>(없으면 비움 · 당일 전액)</small></label><input type="number" name="deposit_amount" step="1" value="${j.deposit_amount??''}"></div>
      <div class="field"><label>상태</label><select name="status">${[['full','확정'],['quote','견적 중'],['done','완료'],['cancelled','취소']].map(([v,l])=>`<option value="${v}" ${(j.status||'full')===v||(v==='full'&&j.status==='open')?'selected':''}>${l}</option>`).join('')}</select></div>
      <div class="field full"><label>짐 · 메모</label><input name="public_note" value="${esc(j.public_note||'')}" placeholder="냉장고 · 세탁기 · 박스 15개 · 엘베 없음"></div>
      <div class="field full"><label>누가 가요</label><div class="chips">${[['boss','대표님'],['staff','직원 배정'],['vendor','외주 기사']].map(([v,l])=>`<label><input type="radio" name="who" value="${v}" ${who===v?'checked':''}><span>${l}</span></label>`).join('')}</div></div>
      <div class="field full"><label>외주 기사 <small>(외주일 때 · 이름·연락처·기사비)</small></label><input name="vendor" value="${esc(vend)}" placeholder="김기사 010-0000-0000 기사비 8만"></div>
      <div class="field full"><label>대표 메모 <small>(직원에게 안 보임)</small></label><input name="admin_memo" value="${esc(memo)}"></div>
    </div>${H.sacts(j.id ? '저장' : '올리기', j.id ? `<button type="button" class="btn danger" data-a="jobDel" data-j="${j.id}" style="flex:0 0 auto">삭제</button>` : '')}
    <input type="hidden" name="id" value="${j.id||''}"></form>`);
}
H.ACT.truckNew = () => { H.close(); setTimeout(() => { truckSheet(null); const t = document.getElementById('tpaste'); if (t) t.focus(); }, 10); };
H.ACT.truckPaste = () => {
  const f = document.querySelector('#sheet form[data-f="truck"]'), ta = document.getElementById('tpaste'), out = document.getElementById('tpaste-out');
  if (!ta.value.trim()) { out.textContent = '문의글을 먼저 붙여넣어 주세요'; return; }
  const L = {job_date:'날짜', start_time:'시간', cust_name:'성함', cust_phone:'전화', address:'출발지', dest_address:'도착지', vehicle:'차량', total_amount:'금액', deposit_amount:'예약금', public_note:'메모'};
  const o = H.parseTruck(ta.value), got = [];
  Object.entries(o).forEach(([k, v]) => { const el = f.elements[k]; if (!el || v == null || v === '') return; el.value = v; el.classList.add('filled'); got.push(L[k] || k); });
  out.innerHTML = got.length ? `✅ 채웠어요: ${got.join(' · ')}<br><small>빈 칸·틀린 칸만 고치고 [올리기]</small>` : '찾은 내용이 없어요. 직접 넣어주세요';
};
H.FORM.truck = async v => {
  const id = +v.get('id') || null, who = v.get('who') || 'boss', from = (v.get('address')||'').trim(), to = (v.get('dest_address')||'').trim();
  const tot = v.get('total_amount') ? +v.get('total_amount') : null, dep = v.get('deposit_amount') ? +v.get('deposit_amount') : null;
  const vend = (v.get('vendor')||'').trim(), memo = (v.get('admin_memo')||'').trim();
  const row = {kind: '용달', title: `용달 · ${dongOf(from) || '출발'} → ${dongOf(to) || '도착'}`, job_date: v.get('job_date'), start_time: v.get('start_time') || null,
    cust_name: H.nn(v.get('cust_name')), cust_phone: H.nn(v.get('cust_phone')), address: H.nn(from), dest_address: H.nn(to), vehicle: H.nn(v.get('vehicle')),
    total_amount: tot, deposit_amount: dep, balance_amount: tot != null ? tot - (dep || 0) : null, public_note: H.nn(v.get('public_note')),
    status: who === 'staff' && v.get('status') === 'full' ? 'open' : v.get('status'), boss_on: who === 'boss', headcount: 1,
    admin_memo: H.nn([who === 'vendor' && vend ? '외주 ' + vend : '', memo].filter(Boolean).join(' · ')), order_channel: '용달'};
  if (!id) row.teams = ['OPS'];
  try { if (id) await H.q(sb.from('jobs').update(row).eq('id', id)); else await H.q(sb.from('jobs').insert(row)); }
  catch(e){ if (/dest_address|vehicle/.test(String(e && e.message || e))) return H.toast('용달 SQL(update_truck.sql)을 먼저 넣어주세요'); throw e; }
  H.close(); H.toast(id ? '저장했어요' : '용달 올렸어요'); H.refresh(); };
})(window.HQ);
