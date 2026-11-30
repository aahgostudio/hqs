/* 1130 사무실 출근부 — 관리자: [🏢 출근하기] → 위치 확인 → 출근·퇴근 / 대표: 직원(전체) 위에 달력
   · 위치는 버튼 누를 때 한 번만 확인 · 사무실 위치는 대표님이 사무실에서 [지금 위치를 사무실로] 한 번 */
(function(H){
const {esc} = H, sb = H.sb;
const RADIUS = 150;
const pad = n => String(n).padStart(2, '0'), hm = t => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const office = () => (H.S.settings||{}).office_loc || null;   // {lat,lng}
const dist = (a, b) => { const R = 6371000, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng);
  const h = Math.sin(dLa/2)**2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo/2)**2; return Math.round(2 * R * Math.asin(Math.sqrt(h))); };
const where = () => new Promise(ok => { if (!navigator.geolocation) return ok(null);
  navigator.geolocation.getCurrentPosition(p => ok({lat:p.coords.latitude, lng:p.coords.longitude}), () => ok(null), {enableHighAccuracy:true, timeout:10000, maximumAge:30000}); });
const fmtD = m => m == null ? '' : m < 1000 ? `약 ${m}m` : `${(m/1000).toFixed(1)}km`;
const dur = (a, b) => { const m = Math.max(0, Math.round((new Date(b) - new Date(a)) / 60000)); return `${Math.floor(m/60)}시간 ${m%60}분`; };
let today = null, busy = false;
H.loadAttend = async () => { if (H.S.owner) return; try { const {data} = await sb.from('attend').select('*').eq('day', H.ymd(H.today())).eq('user_id', (await sb.auth.getUser()).data.user.id).maybeSingle(); today = data || null; } catch(_){ today = null; } };
H.attChip = () => { if (H.S.owner) return '';
  return today && today.in_at && !today.out_at ? `<button class="attc on" data-a="attOpen">🏢 체크인 ${hm(today.in_at)}~ ▾</button>`
    : today && today.out_at ? `<button class="attc done" data-a="attOpen">🏁 체크아웃 ${hm(today.out_at)}</button>`
    : `<button class="attc" data-a="attOpen">🏢 업무 체크인</button>`; };
const chip = () => { const c = document.querySelector('header .attc'); if (c) c.outerHTML = H.attChip(); };
H.ACT.attOpen = async () => { const out = !!(today && today.in_at && !today.out_at);
  if (today && today.out_at) return H.open(`<h3>🏁 오늘 업무 끝</h3><p>체크인 <b>${hm(today.in_at)}</b> · 체크아웃 <b>${hm(today.out_at)}</b></p>${today.out_note ? `<p class="note">📝 ${esc(today.out_note)}</p>` : ''}<div class="sacts"><button class="btn" data-a="close">확인</button></div>`);
  H.open(`<h3>🏢 업무 ${out ? '체크아웃' : '체크인'}</h3><p class="note">지금 위치를 확인할게요…</p><div class="spin"></div>`);
  const me = await where(), of = office(), d = me && of ? dist(me, of) : null, ok = d != null && d <= RADIUS;
  const now = new Date(), t = hm(now);
  H._att = {out, d, ok};
  H.open(`<h3>🏢 업무 ${out ? '체크아웃' : '체크인'}</h3>
    ${out ? `<p class="note">체크인 ${hm(today.in_at)}</p><label class="note" style="display:block;margin:4px 0">📝 오늘 한 일 (꼭 적어주세요)</label><textarea class="in" id="attWork" rows="3" maxlength="300" placeholder="예: 견적 3건 · 블로그 2개 · 매물 촬영 1곳" style="width:100%;margin-bottom:8px"></textarea>` : ''}
    ${ok ? `<div class="attok">✅ 사무실 근처예요 <small>${fmtD(d)}</small></div>`
      : `<div class="attno">⚠️ ${!me ? '위치를 확인하지 못했어요 (위치 허용이 꺼져 있을 수 있어요)' : !of ? '사무실 위치가 아직 정해지지 않았어요' : `사무실에서 ${fmtD(d)} 떨어져 있어요`}</div>
        <p class="note" style="margin:6px 0 8px">${of && me ? '사무실에 도착해서 다시 눌러주세요. 외근·미팅이면 이유를 남기고 찍을 수 있어요.' : '이유를 남기고 찍을 수 있어요.'}</p>
        <input class="in" id="attNote" maxlength="60" placeholder="이유: 예) 견적 방문 후 사무실 이동">`}
    <div class="sacts"><button class="btn ghost" data-a="close">닫기</button><button class="btn ${ok ? '' : 'warn'}" data-a="attSave">${ok ? `${t} ${out ? '체크아웃' : '체크인'}` : `이유 남기고 ${out ? '체크아웃' : '체크인'}`}</button></div>
    <p class="note" style="text-align:center;margin-top:10px">위치는 체크인·체크아웃 누를 때 한 번만 확인해요</p>`); };
H.ACT.attSave = async () => { if (busy || !H._att) return; const {out, d, ok} = H._att, n = document.getElementById('attNote'), note = n ? n.value.trim() : '';
  if (!ok && !note) return H.toast('이유를 한 줄 적어주세요');
  const wk = document.getElementById('attWork'), work = wk ? wk.value.trim() : '';
  if (out && !work) return H.toast('오늘 한 일을 한 줄 적어주세요');
  busy = true; const now = new Date().toISOString();
  try {
    if (out) { const {data, error} = await sb.from('attend').update({out_at: now, out_dist: d, out_note: [work, note ? '(위치 밖: ' + note + ')' : ''].filter(Boolean).join(' ') || null}).eq('id', today.id).select().single(); if (error) throw error; today = data; }
    else { const {data, error} = await sb.from('attend').insert({day: H.ymd(H.today()), name: H.S.name, in_at: now, in_dist: d, in_note: note || null}).select().single(); if (error) throw error; today = data; }
    H.close(); chip(); H.toast(out ? '체크아웃 했어요. 수고하셨어요!' : '체크인 했어요');
  } catch(e){ H.toast(/attend/.test(String(e.message||e)) ? '업무 체크인 SQL(update_attend.sql)을 먼저 넣어주세요' : '저장 실패 · ' + (e.message||e)); }
  busy = false; };

/* ---------- 대표: 직원(전체) 위 출근부 ---------- */
const V = {m: null, who: null};
H.attLoad = async () => { const b = V.m || (V.m = new Date(H.today().getFullYear(), H.today().getMonth(), 1)); const e = new Date(b.getFullYear(), b.getMonth() + 1, 0);
  const {data, error} = await sb.from('attend').select('*').gte('day', H.ymd(b)).lte('day', H.ymd(e)).order('day');
  H.S.att = error ? null : data || [];
  const {data: js} = await sb.from('jobs').select('job_date,status,assignments(staff_id,status)').gte('job_date', H.ymd(b)).lte('job_date', H.ymd(e)).neq('status', 'cancelled');
  H.S.attJobs = js || []; };
H.attBox = () => { const A = H.S.att; if (A == null) return `<section class="box"><div class="bh"><h3>📋 업무 체크인</h3></div><p class="note">SQL(update_attend.sql)을 넣으면 보여요</p></section>`;
  const names = [...new Set(A.map(x => x.name).filter(Boolean))]; const who = V.who && names.includes(V.who) ? V.who : names[0] || null;
  const b = V.m, e = new Date(b.getFullYear(), b.getMonth() + 1, 0), mine = A.filter(x => x.name === who);
  const sid = who && (H.S.staff||[]).find(s => s.name === who); const site = {};
  if (sid) H.S.attJobs.forEach(j => { if ((j.assignments||[]).some(a => a.staff_id === sid.id && a.status === 'approved')) site[j.job_date] = (site[j.job_date]||0) + 1; });
  let cells = '', offD = 0, mins = 0, siteD = 0, warn = 0; for (let i = 0; i < b.getDay(); i++) cells += '<div class="ad x"></div>';
  for (let dd = 1; dd <= e.getDate(); dd++) { const k = H.ymd(new Date(b.getFullYear(), b.getMonth(), dd)), r = mine.find(x => x.day === k), sc = site[k];
    const far = r && ((r.in_dist == null || r.in_dist > RADIUS) && r.in_note);
    if (r && r.in_at) { offD++; if (r.out_at) mins += Math.round((new Date(r.out_at) - new Date(r.in_at)) / 60000); if (far) warn++; } else if (sc) siteD++;
    cells += r && r.in_at ? `<div class="ad ${far ? 'w' : 'o'}" title="${esc([r.in_note, r.out_note].filter(Boolean).join(' / '))}"><b>${dd}</b><i>${far ? '⚠️' : '🏢'}${hm(r.in_at)}</i>${r.out_at ? '~' + hm(r.out_at) : '체크인 중'}${far ? `<small>${esc(r.in_note.slice(0, 8))}</small>` : ''}</div>`
      : sc ? `<div class="ad s"><b>${dd}</b><i>🧹 현장</i>${sc}곳</div>` : `<div class="ad"><b>${dd}</b></div>`; }
  const of = office();
  return `<section class="box attbox"><div class="bh"><h3>📋 업무 체크인${who ? ' · ' + esc(who) : ''}</h3><span style="display:flex;gap:6px;align-items:center"><button class="btn sm ghost" data-a="attNav" data-n="-1">‹</button><b>${b.getMonth()+1}월</b><button class="btn sm ghost" data-a="attNav" data-n="1">›</button></span></div>
    ${names.length > 1 ? `<div class="chips">${names.map(n => `<button class="chip ${n===who?'on':''}" data-a="attWho" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
    ${who ? `<div class="acal">${'일월화수목금토'.split('').map(x => `<span class="ah">${x}</span>`).join('')}${cells}</div>
    <div class="alg"><span style="--c:#BFD0FF">사무실 (위치 확인)</span><span style="--c:#BFE8CF">현장 (일정 자동)</span><span style="--c:#FBD38D">위치 밖 · 이유 있음</span></div>
    <div class="asum"><div><b>${offD}일</b><small>사무실 체크인</small></div><div><b>${siteD}일</b><small>현장</small></div><div><b>${warn}건</b><small>⚠️ 위치 밖</small></div></div>
    ${mine.filter(r => r.out_note).length ? `<div class="awk"><b>📝 한 일</b>${mine.filter(r => r.out_note).slice(-7).reverse().map(r => `<div><span>${+r.day.slice(8)}일</span>${esc(r.out_note)}</div>`).join('')}</div>` : ''}
    <div class="acts" style="margin-top:10px"><button class="btn sm ghost" data-a="attCsv">엑셀(CSV) 받기</button></div>` : '<p class="note">아직 기록이 없어요. 관리자 화면 위쪽 [🏢 업무 체크인]으로 찍어요.</p>'}
    <p class="note" style="margin-top:10px">⚙️ 사무실 위치: ${of ? `정해짐 · 반경 ${RADIUS}m` : '<b style="color:#B45309">아직 안 정함</b>'} <button class="btn sm ghost" data-a="attSetOffice">📍 지금 위치를 사무실로</button><br>업무 기록용이에요 (도급 · 결과물 중심) · 노무사 확인</p></section>`; };
H.ACT.attNav = async el => { V.m = new Date(V.m.getFullYear(), V.m.getMonth() + (+el.dataset.n), 1); await H.attLoad(); H.render(); };
H.ACT.attWho = el => { V.who = el.dataset.n; H.render(); };
H.ACT.attSetOffice = async () => { if (!confirm('지금 서 있는 곳을 사무실 위치로 정할까요?\n(사무실 안에서 눌러주세요)')) return;
  const me = await where(); if (!me) return H.toast('위치를 확인하지 못했어요 · 위치 허용을 켜주세요');
  try { await H.q(sb.from('settings').upsert({key:'office_loc', value:me})); H.S.settings.office_loc = me; H.toast('사무실 위치를 정했어요'); H.render(); } catch(e){ H.toast('저장 실패 · ' + (e.message||e)); } };
H.ACT.attCsv = () => { const A = H.S.att||[], rows = [['날짜','이름','체크인','체크아웃','체크인 거리(m)','위치 밖 이유','오늘 한 일']];
  A.forEach(r => rows.push([r.day, r.name||'', r.in_at ? hm(r.in_at) : '', r.out_at ? hm(r.out_at) : '', r.in_dist ?? '', r.in_note || '', r.out_note || '']));
  const csv = '﻿' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv'})); a.download = `업무체크인_${V.m.getFullYear()}-${pad(V.m.getMonth()+1)}.csv`; a.click(); };
// 직원(전체) 화면 위에 붙이기 (대표만)
const sv = H.views.staff; if (sv) { const L = sv.load, R = sv.render;
  sv.load = async function(){ const r = L ? await L.apply(this, arguments) : null; if (H.S.owner) await H.attLoad().catch(() => { H.S.att = null; }); return r; };
  sv.render = function(){ const h = R.apply(this, arguments); return H.S.owner ? H.attBox() + h : h; }; }
})(window.HQ);
