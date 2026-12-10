/* 🧾 세무 신고 (대표만) — 어닝플레이스 › 경영 맨 위
   직원 지급 방식(3.3%·일용·급여)에 따라 신고 기한 D-day · [✓ 했어요] · 지급월 기준 신고용 숫자(홈택스·위택스·사람별)
   기준: 지급한 달 기준 (청소 = 현장 날짜, 부동산 = 전월 계약분을 이번 달 10일 지급) · 세율·기한은 세무사 확인 */
(function(H){
const {esc, sb} = H, won = H.won;
const TX = {ym: null, D: null, busy: false};
const ymOf = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
const addM = (ym, n) => { const [y, m] = ym.split('-').map(Number); return ymOf(new Date(y, m - 1 + n, 1)); };
const lastDay = ym => { const [y, m] = ym.split('-').map(Number); return H.ymd(new Date(y, m, 0)); };
const START = '2026-12-10';   // 이 화면 생기기 전 기한은 이미 하신 걸로 보고 안 띄움
const mL = ym => +ym.slice(5) + '월';
const f10 = v => Math.floor(v / 10) * 10;
const cfg = () => Object.assign({wht: 'monthly'}, H.setting('tax_cfg') || {});
const done = () => H.setting('tax_done') || {};
const saveSet = async (k, v) => { await H.q(sb.from('settings').upsert({key: k, value: v})); H.S.settings[k] = v; };

/* ---- 기한 목록 (직원 지급 방식으로 해당 신고만) ---- */
function kinds(){ const st = (H.S.staffAll || H.S.staff || []).filter(s => s.status !== 'left');
  return {b33: st.some(s => s.pay_type === 'freelance33'), daily: st.some(s => s.pay_type === 'daily'), sal: st.some(s => s.pay_type === 'salary')}; }
function deadlines(){
  const T = H.ymd(H.today()), cur = T.slice(0, 7), k = kinds(), half = cfg().wht === 'half', out = [];
  const wh = (k.b33 || k.daily || k.sal) ? '3.3%' + (k.daily ? '·일용' : '') + (k.sal ? '·급여' : '') : '';
  [-2, -1, 0].forEach(n => { const pm = addM(cur, n);   // 지급한 달
    if (wh) { if (!half) out.push({k: 'wht:' + pm, t: `원천세 신고·납부 (${mL(pm)}분)`, d: addM(pm, 1) + '-10', s: '홈택스 › 원천세 · ' + wh + ' · 지방세는 위택스'});
      else if (['06', '12'].includes(pm.slice(5))) out.push({k: 'wht:' + pm, t: `원천세 반기 신고·납부 (${+pm.slice(5) === 6 ? '1~6월' : '7~12월'}분)`, d: addM(pm, 1) + '-10', s: '홈택스 › 원천세 · 반기 납부 · 지방세는 위택스'}); }
    if (k.b33) out.push({k: 'simple:' + pm, t: `간이지급명세서 · 사업소득 (${mL(pm)}분)`, d: lastDay(addM(pm, 1)), s: '홈택스 · 3.3% 직원 사람별'});
    if (k.daily) out.push({k: 'daily:' + pm, t: `일용근로소득 지급명세서 (${mL(pm)}분)`, d: lastDay(addM(pm, 1)), s: '홈택스 · 일용 사람별'}); });
  const y = +T.slice(0, 4);
  [[`${y}-01-25`, `부가세 확정신고 (${y - 1}년 2기)`, 'vat:' + (y - 1) + '-2'], [`${y}-07-25`, `부가세 확정신고 (${y}년 1기)`, 'vat:' + y + '-1'], [`${y + 1}-01-25`, `부가세 확정신고 (${y}년 2기)`, 'vat:' + y + '-2'],
   [`${y}-05-31`, `종합소득세 신고 (${y - 1}년분)`, 'inc:' + (y - 1)]].forEach(([d, t, kk]) => out.push({k: kk, t, d, s: '홈택스'}));
  const dn = done();
  return out.map(x => Object.assign(x, {dd: Math.round((H.parse(x.d) - H.parse(T)) / 864e5), ok: dn[x.k]}))
    .filter(x => x.ok ? x.dd >= -40 : x.d >= START && x.dd >= -60 && x.dd <= 60).sort((a, b) => (!!a.ok - !!b.ok) || a.d.localeCompare(b.d)).slice(0, 7);
}
const ddTag = x => x.ok ? '<span class="txd ok">완료</span>' : x.dd < 0 ? `<span class="txd r">지남 ${-x.dd}일</span>` : x.dd === 0 ? '<span class="txd r">D-day</span>' : `<span class="txd ${x.dd <= 3 ? 'r' : x.dd <= 21 ? 'y' : 'g'}">D-${x.dd}</span>`;
H.taxAlert = () => { if (!H.S.owner) return ''; const u = deadlines().filter(x => !x.ok && x.dd <= 3);
  return u.length ? `<button class="txal" data-a="taxGo">⏰ ${u.map(x => `${x.dd < 0 ? '기한 지남' : x.dd === 0 ? '오늘 마감' : 'D-' + x.dd} · ${esc(x.t)}`).join('<br>')}<small>눌러서 신고 숫자 보기 ›</small></button>` : ''; };
H.ACT.taxGo = () => { location.hash = '#money'; };
H.ACT.taxDone = async el => { const k = el.dataset.k, d = Object.assign({}, done());
  if (d[k]) { if (!confirm('완료 표시를 취소할까요?')) return; delete d[k]; } else d[k] = H.ymd(H.today());
  await saveSet('tax_done', d); H.render(); };
H.ACT.taxCfg = async () => { const c = cfg(); c.wht = c.wht === 'half' ? 'monthly' : 'half'; await saveSet('tax_cfg', c); H.toast(c.wht === 'half' ? '원천세 반기 납부로 바꿨어요' : '원천세 매월 신고로 바꿨어요'); H.render(); };

/* ---- 지급월 데이터 ---- */
H.taxLoad = async ym => {
  ym = ym || TX.ym || (() => { const T = H.today(); return ymOf(new Date(T.getFullYear(), T.getMonth() - 1, 1)); })(); TX.ym = ym;
  const f = ym + '-01', t = lastDay(ym);
  const jobs = (await H.q(sb.from('jobs').select('id,job_date,title,status,helpers,assignments(*)').gte('job_date', f).lte('job_date', t)).then(H.payMerge).catch(() => []))
    .filter(j => j.status !== 'cancelled' && j.status !== 'quote');
  const by = {};
  jobs.forEach(j => { (j.assignments||[]).filter(a => a.status === 'approved').forEach(a => { const s = H.P(a.staff_id); if (!s || s.name === '?') return;
      const g = (H.payBase ? H.payBase(s, a) : (+a.pay_amount||0)) + (+a.extra_amount||0);
      const p = by[s.id] = by[s.id] || {s, biz: '청소', g: 0, days: {}}; p.g += g; p.days[j.job_date] = (p.days[j.job_date]||0) + g; });
    H.helpers(j).forEach(x => { const k = 'h:' + x.name + (x.phone||''); const p = by[k] = by[k] || {s: {name: x.name, pay_type: 'ext'}, biz: '외부지원', g: 0, days: {}};
      const g = (+x.pay||0) + (+x.extra||0); p.g += g; p.days[j.job_date] = (p.days[j.job_date]||0) + g; }); });
  let res = [];   // 부동산: 전월 계약분을 이번 달 10일에 지급
  if (H.loadResRows) { try { res = (await H.loadResRows(addM(ym, -1))).rows || []; } catch(_) { res = []; } }
  res.filter(r => r.inc > 0).forEach(r => { const p = by[r.s.id] = by[r.s.id] || {s: r.s, biz: '부동산', g: 0, days: {}}; p.g += r.inc; p.biz = p.biz === '청소' ? '청소·부동산' : '부동산'; });
  const rows = Object.values(by).filter(p => p.g > 0).map(p => { const pt = p.s.pay_type; let inc = 0, loc = 0, grp = 'none';
    if (pt === 'freelance33') { grp = 'b33'; inc = f10(p.g * 0.03); loc = f10(inc * 0.1); }
    else if (pt === 'daily') { grp = 'daily'; Object.values(p.days).forEach(v => { const i = f10(Math.max(0, v - 150000) * 0.06 * 0.45); if (i >= 1000) { inc += i; loc += f10(i * 0.1); } }); }
    else if (pt === 'salary') grp = 'sal';
    return Object.assign(p, {grp, inc, loc, net: p.g - inc - loc, nd: Object.keys(p.days).length}); })
    .sort((a, b) => b.g - a.g);
  TX.D = {ym, rows};
};
H.CHANGE.taxMon = async el => { await H.taxLoad(el.value); H.render(); };
H.ACT.taxMon = async el => { await H.taxLoad(addM(TX.ym, +el.dataset.n)); H.render(); };

const GN = {b33: '사업소득 3.3%', daily: '일용근로', sal: '급여 (근로소득 · 세무사 계산)', none: '공제 없음 · 월정액 · 도급 · 외부지원'};
function sums(){ const R = (TX.D && TX.D.rows) || [], g = k => R.filter(r => r.grp === k), S = (a, f) => a.reduce((n, r) => n + r[f], 0);
  const b = g('b33'), d = g('daily');
  return {R, b, d, A25: {n: b.length, g: S(b, 'g'), inc: S(b, 'inc'), loc: S(b, 'loc')}, A03: {n: d.length, g: S(d, 'g'), inc: S(d, 'inc'), loc: S(d, 'loc')},
    gross: S(R, 'g')}; }
function hometaxTxt(){ const s = sums(), A99 = {n: s.A25.n + s.A03.n, g: s.A25.g + s.A03.g, inc: s.A25.inc + s.A03.inc};
  return [`[${mL(TX.ym)} 지급분 원천세]`, `사업소득(A25) 인원 ${s.A25.n} · 총지급액 ${won(s.A25.g)} · 소득세 ${won(s.A25.inc)}`,
    `일용근로(A03) 인원 ${s.A03.n} · 총지급액 ${won(s.A03.g)} · 소득세 ${won(s.A03.inc)}`, `합계(A99) 인원 ${A99.n} · 총지급액 ${won(A99.g)} · 소득세 ${won(A99.inc)}`].join('\n'); }
H.ACT.taxCopyH = () => H.copy(hometaxTxt(), '홈택스 숫자를 복사했어요');
H.ACT.taxCopyW = () => { const s = sums(); H.copy(`[${mL(TX.ym)} 지급분 지방소득세(특별징수)]\n사업소득 ${s.A25.n}명 · 지급액 ${won(s.A25.g)} · 지방소득세 ${won(s.A25.loc)}\n일용근로 ${s.A03.n}명 · 지급액 ${won(s.A03.g)} · 지방소득세 ${won(s.A03.loc)}\n합계 ${won(s.A25.loc + s.A03.loc)}`, '위택스 숫자를 복사했어요'); };
const rowsTxt = sep => { const s = sums(); return [['구분','이름','사업','세전','소득세','지방소득세','실지급'].join(sep),
  ...s.R.map(r => [GN[r.grp].split(' ')[0], r.s.name, r.biz, r.g, r.inc, r.loc, r.net].join(sep))].join('\n'); };
H.ACT.taxCopyT = () => H.copy(rowsTxt('\t'), '표를 복사했어요 · 엑셀에 붙여넣기');
H.ACT.taxCsv = () => { const b = new Blob(['﻿' + rowsTxt(',')], {type: 'text/csv'}), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = `원천세_${TX.ym}_지급분.csv`; document.body.appendChild(a); a.click(); a.remove(); };

/* ---- 화면 ---- */
H.taxBox = () => { if (!H.S.owner) return ''; const dl = deadlines(), c = cfg();
  const list = dl.map(x => `<div class="txr">${ddTag(x)}<span class="txt"><b>${esc(x.t)}</b><small>${+x.d.slice(5,7)}/${+x.d.slice(8,10)} · ${esc(x.s)}${x.ok ? ` · ${+x.ok.slice(5,7)}/${+x.ok.slice(8,10)}에 했어요` : ''}</small></span>
    ${x.ok ? `<button class="lk" data-a="taxDone" data-k="${x.k}">취소</button>` : `<button class="btn sm${x.dd <= 3 ? '' : ' ghost'}" data-a="taxDone" data-k="${x.k}">✓ 했어요</button>`}</div>`).join('');
  const urg = dl.filter(x => !x.ok && x.dd <= 3);
  let body = '<div class="spin"></div>';
  if (TX.D) { const s = sums(), tb = (rs, cap) => rs.length ? `<div class="txg">${cap}</div><div class="tbl"><table class="txt2"><thead><tr><th>이름</th><th class="num">세전</th><th class="num">소득세</th><th class="num">지방세</th><th class="num">실지급</th></tr></thead><tbody>
      ${rs.map(r => `<tr><td>${esc(r.s.name)} <span class="txb">${esc(r.biz)}</span>${r.grp === 'daily' ? ` <small class="note">${r.nd}일</small>` : ''}</td><td class="num">${won(r.g)}</td><td class="num">${r.grp === 'none' || r.grp === 'sal' ? '-' : won(r.inc)}</td><td class="num">${r.grp === 'none' || r.grp === 'sal' ? '-' : won(r.loc)}</td><td class="num">${r.grp === 'sal' ? '-' : won(r.net)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>소계 ${rs.length}명</td><td class="num">${won(rs.reduce((n, r) => n + r.g, 0))}</td><td class="num">${won(rs.reduce((n, r) => n + r.inc, 0))}</td><td class="num">${won(rs.reduce((n, r) => n + r.loc, 0))}</td><td class="num">${won(rs.reduce((n, r) => n + r.net, 0))}</td></tr></tfoot></table></div>` : '';
    const A99 = {n: s.A25.n + s.A03.n, g: s.A25.g + s.A03.g, inc: s.A25.inc + s.A03.inc}, loc = s.A25.loc + s.A03.loc;
    body = `<div class="txk"><div><span>세전 합계</span><b>${won(s.gross)}</b></div><div class="h"><span>소득세 · 홈택스</span><b>${won(A99.inc)}</b></div><div class="w"><span>지방소득세 · 위택스</span><b>${won(loc)}</b></div></div>
      <div class="txtot">이번 달 낼 세금 총합 <b>${won(A99.inc + loc)}원</b></div>
      <div class="txhx"><div class="hh">🏛 홈택스 원천세 신고서에 넣을 숫자</div><table><thead><tr><th>구분</th><th class="num">인원</th><th class="num">총지급액</th><th class="num">소득세</th></tr></thead><tbody>
        <tr><td>사업소득 <small>(A25)</small></td><td class="num">${s.A25.n}</td><td class="num">${won(s.A25.g)}</td><td class="num">${won(s.A25.inc)}</td></tr>
        <tr><td>일용근로 <small>(A03)</small></td><td class="num">${s.A03.n}</td><td class="num">${won(s.A03.g)}</td><td class="num">${won(s.A03.inc)}</td></tr></tbody>
        <tfoot><tr><td>합계 <small>(A99)</small></td><td class="num">${A99.n}</td><td class="num">${won(A99.g)}</td><td class="num">${won(A99.inc)}</td></tr></tfoot></table>
        <button class="btn ghost" data-a="taxCopyH">📋 이 숫자 복사</button></div>
      <div class="txhx w"><div class="hh">🏢 위택스 지방소득세 (특별징수)</div><table><tbody>
        <tr><td>사업소득</td><td class="num">${s.A25.n}명</td><td class="num">${won(s.A25.g)}</td><td class="num">${won(s.A25.loc)}</td></tr>
        ${s.A03.n ? `<tr><td>일용근로</td><td class="num">${s.A03.n}명</td><td class="num">${won(s.A03.g)}</td><td class="num">${won(s.A03.loc)}</td></tr>` : ''}</tbody></table>
        <button class="btn ghost" data-a="taxCopyW">📋 이 숫자 복사</button></div>
      <div class="txg" style="margin-top:12px;color:#111">사람별 · 간이지급명세서용</div>
      ${tb(s.b, GN.b33)}${tb(s.d, GN.daily)}${tb(s.R.filter(r => r.grp === 'sal'), GN.sal)}${tb(s.R.filter(r => r.grp === 'none'), GN.none)}
      ${s.R.length ? '' : '<p class="empty">이 달 지급 기록이 없어요</p>'}
      <div class="txbtn"><button class="btn ghost" data-a="taxCopyT">📋 표 복사</button><button class="btn ghost" data-a="taxCsv">⬇ 엑셀 받기</button></div>`; }
  else if (!TX.busy) { TX.busy = true; H.taxLoad().then(() => { TX.busy = false; H.render(); }).catch(() => { TX.busy = false; }); }
  return `<section class="box txbox"><div class="bh"><h3>🧾 세무 신고</h3><button class="lk" data-a="taxCfg">원천세: ${c.wht === 'half' ? '반기 납부' : '매월 신고'} ⇄</button></div>
    <p class="note" style="margin:-4px 0 10px">직원 지급 방식에 따라 자동으로 챙겨요 · 기한·세율은 세무사 확인</p>
    ${urg.length ? `<div class="txal2">⏰ ${urg.map(x => esc(x.t) + (x.dd < 0 ? ' · 기한 지남' : x.dd === 0 ? ' · 오늘 마감' : ` · D-${x.dd}`)).join('<br>')}</div>` : ''}
    ${list}
    <div class="txmh"><b>📒 ${TX.ym ? mL(TX.ym) : ''} 지급 내역 · 신고용</b><span><button class="btn ghost sm" data-a="taxMon" data-n="-1">‹</button><button class="btn ghost sm" data-a="taxMon" data-n="1">›</button></span></div>
    <p class="note" style="margin:-2px 0 8px">지급한 달 기준 · 청소는 그 달 현장, 부동산은 전월 계약분(이번 달 10일 지급) · 주민번호는 앱에 저장하지 않아요 — 홈택스에서 직접</p>
    ${body}</section>`;
};
})(window.HQ);
