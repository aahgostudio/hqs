/* 어닝플레이스 · 팀 대화 (직원용 공용)
   - 직원은 자기 방만: 대표님 1:1 · 전체 · 팀 · 오늘 현장 · 대표가 만든 방
   - 수정·삭제해도 원문은 서버에 남아요 (대표 HQ에서 확인)
   사용: EPChat.init({token, demo, accent, onState:({on,unread})=>{}}) → EPChat.open() / EPChat.open(roomId)
   링크로 바로 열기: ...?k=토큰&chat=방번호  (알림톡 [대화 보기] 버튼) */
(function(){
  const C = window.EP_CONFIG || {};
  const URL_ = C.SUPABASE_URL || 'https://ldvknvmsnpbporxhnsli.supabase.co';
  const KEY_ = C.SUPABASE_KEY || 'sb_publishable_7MeTgyPzwzK47RKG-mUapQ_K5ngrTw5';
  const H = {apikey: KEY_, Authorization: 'Bearer ' + KEY_};
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pub = p => `${URL_}/storage/v1/object/public/chat/${p}`;
  const two = n => { n = String(n || '?').trim(); return n.length >= 3 ? n.slice(1, 3) : n; };
  const isVid = p => /\.(mov|mp4|m4v|webm|3gp)$/i.test(p || '');
  const extOf = f => { const n = ((f.name || '').split('.').pop() || '').toLowerCase(); if (/^(jpe?g|png|webp|heic|heif|mov|mp4|m4v|webm|3gp)$/.test(n)) return n.replace('jpeg','jpg'); const t = (f.type || '').split('/')[1] || 'jpg'; return t === 'quicktime' ? 'mov' : t.replace('jpeg','jpg'); };
  const ICON = {dm:'👔', all:'📣', team:'👥', site:'📍', custom:'💬', cust:'📍'};
  let ICONS = null;   // 대표가 고른 방 아이콘 {방번호: 이모지}
  const APP = new URLSearchParams(location.search).get('app') === 'chat';   // 홈 화면 '어닝톡' 앱 모드: 대화만
  let opt = {token:'', demo:false, accent:'#16347A', onState:()=>{}};
  let MUTE = new Set(), pin = null, home = null, room = null, cseen = null, msgs = [], unreadMap = {}, view = null, pollT = null, homeT = null, busy = false, editing = null, showDone = false;

  async function rpc(fn, args){
    const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {method:'POST', headers:Object.assign({'content-type':'application/json'}, H), body:JSON.stringify(args)});
    if (!r.ok) throw new Error((await r.text()).slice(0, 200)); return r.json();
  }

  /* ---------- 미리보기용 ---------- */
  const now = Date.now(), ago = m => new Date(now - m*60000).toISOString();
  const DEMO = {
    home: {on:true, me:{id:'me', name:'김지원'}, rooms:[
      {id:1, kind:'dm', title:'대표님', unread:1, n:2, last:{name:'대표', body:'내일 7시 반까지 와주세요', at:ago(12)}},
      {id:2, kind:'all', title:'전체', unread:0, n:9, last:{name:'대표', body:'11/1부터 일정판에서 대화해요!', at:ago(95)}},
      {id:3, kind:'team', title:'클린팀', unread:3, n:6, last:{name:'김준호', body:'장비 챙겨서 출발합니다', at:ago(4)}},
      {id:4, kind:'site', title:'10/27 망미동 SK뷰 35평', unread:1, n:4, last:{name:'나미정', body:'사진', at:ago(30)}}]},
    room: {3: {room:{id:3, kind:'team', title:'클린팀', members:[{name:'김준호',role:'팀장'},{name:'신봉진',role:'실장'},{name:'나미정',role:'지원'},{name:'서은호',role:'지원'},{name:'김지원',role:'지원'}]},
      msgs:[{id:11, who:'boss', name:'대표', mine:false, body:'내일 망미동 7시 반까지 사무실 모여요 🙌', at:ago(70)},
            {id:12, who:'a', name:'신봉진', mine:false, body:'저는 양정 퇴실 끝나고 합류할게요', at:ago(40)},
            {id:13, who:'me', name:'김지원', mine:true, body:'네! 저도 7시 반 도착해요 👍', at:ago(20), edited:true},
            {id:14, who:'b', name:'김준호', mine:false, body:'장비 챙겨서 출발합니다', at:ago(4)}],
      unread:{11:0, 12:1, 13:2, 14:4}}}
  };

  const DEMO_RES = {
    home: {on:true, me:{id:'me', name:'조원경'}, rooms:[
      {id:1, kind:'dm', title:'대표님', unread:1, n:2, last:{name:'대표', body:'양정동 계약서 내일 오전에 같이 봐요', at:ago(12)}},
      {id:2, kind:'all', title:'전체', unread:0, n:9, last:{name:'대표', body:'11/1부터 여기서 대화해요!', at:ago(95)}},
      {id:3, kind:'team', title:'부동산팀', unread:2, n:4, last:{name:'김윤미', body:'광안동 원룸 오늘 3시 안내 갑니다', at:ago(6)}}]},
    room: {3: {room:{id:3, kind:'team', title:'부동산팀', members:[{name:'권성환',role:'대표'},{name:'조원경',role:'소장'},{name:'김윤미',role:'실장'}]},
      msgs:[{id:11, who:'boss', name:'대표', mine:false, body:'이번 주 신규 매물 꼭 등록해 주세요 🙌', at:ago(70)},
            {id:12, who:'me', name:'조원경', mine:true, body:'네! 양정동 2건 오늘 올릴게요', at:ago(30)},
            {id:13, who:'a', name:'김윤미', mine:false, body:'광안동 원룸 오늘 3시 안내 갑니다', at:ago(6)}],
      unread:{11:0, 12:1, 13:2}}}
  };

  /* ---------- 스타일 ---------- */
  function css(){
    if (document.getElementById('epc-css')) return;
    const s = document.createElement('style'); s.id = 'epc-css';
    s.textContent = `
.epc{position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;background:var(--epc-bg);color:var(--epc-ink);font-family:inherit;transform:translateX(100%);transition:transform .22s ease}
.epc.on{transform:none}
.epc{bottom:auto;top:var(--kit-vvt,0px);height:var(--kit-vvh,100%);--kit-card:var(--epc-card);--kit-line:var(--epc-line);--kit-mute:var(--epc-mute);--kit-ink:var(--epc-ink);--kit-soft:var(--epc-bg);--kit-acc:#2F6FEB}
.epc{--epc-bg:#F4F6FB;--epc-card:#fff;--epc-ink:#141A2A;--epc-mute:#6B7385;--epc-line:#E3E7F0;--epc-me:#C9DBFD;--epc-me-ink:#111;--epc-other:#fff}
@media (prefers-color-scheme:dark){.epc{--epc-bg:#0E1220;--epc-card:#171C2C;--epc-ink:#EEF1F8;--epc-mute:#98A0B3;--epc-line:#262D40;--epc-other:#1E2436}}
.epc-h{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 12px;background:var(--epc-acc);color:#fff}
.epc-h b{font-size:17px}.epc-h small{opacity:.75;font-size:12.5px;margin-left:4px;font-weight:600}
.epc-h .epc-back{border:0;background:rgba(255,255,255,.14);color:#fff;width:34px;height:34px;border-radius:10px;font-size:18px;display:grid;place-items:center;cursor:pointer}
.epc-h .sp{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.epc-list{flex:1;overflow:auto;padding:6px 0 30px}
.epc-sec{font-size:12px;color:var(--epc-mute);font-weight:700;padding:14px 18px 6px}
.epc-kid{padding-left:46px!important;position:relative}.epc-kid::before{content:'';position:absolute;left:30px;top:-2px;width:10px;height:28px;border-left:1.5px dashed #CBD5E1;border-bottom:1.5px dashed #CBD5E1;border-bottom-left-radius:6px}
.epc-row{display:flex;align-items:center;gap:12px;width:100%;border:0;background:var(--epc-card);padding:12px 16px;border-bottom:1px solid var(--epc-line);text-align:left;color:inherit;font:inherit;cursor:pointer}
.epc-ic{width:44px;height:44px;border-radius:14px;background:var(--epc-bg);display:grid;place-items:center;font-size:21px;flex:none}
.epc-row .t{flex:1;min-width:0}.epc-row b{display:block;font-size:15px}
.epc-row p{margin:2px 0 0;font-size:13px;color:var(--epc-mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.epc-row .r{display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:11px;color:var(--epc-mute)}
.epc-bd{min-width:20px;height:20px;border-radius:10px;background:#E5484D;color:#fff;font-size:11.5px;font-weight:800;display:grid;place-items:center;padding:0 6px}
.epc-note{font-size:12px;color:var(--epc-mute);padding:14px 18px;line-height:1.5}
.epc-msgs{flex:1;overflow:auto;padding:12px 12px 8px;display:flex;flex-direction:column;gap:6px}
.epc-day{align-self:center;font-size:11.5px;color:var(--epc-mute);background:var(--epc-card);border:1px solid var(--epc-line);padding:3px 10px;border-radius:20px;margin:8px 0}
.epc-m{display:flex;gap:8px;align-items:flex-start;max-width:94%}
.epc-m.mine{align-self:flex-end;flex-direction:row-reverse}
.epc-av{width:34px;height:34px;border-radius:50%;background:color-mix(in srgb,var(--epc-acc) 14%,var(--epc-card));color:var(--epc-acc);display:grid;place-items:center;font-size:12px;font-weight:800;flex:none;overflow:hidden}
.epc-av img{width:100%;height:100%;object-fit:cover}
.epc-col{display:flex;flex-direction:column;gap:3px;min-width:0}
.epc-m.mine .epc-col{align-items:flex-end}
.epc-nm{font-size:12px;color:var(--epc-mute);font-weight:600}
.epc-line{display:flex;align-items:flex-end;gap:5px}
.epc-m.mine .epc-line{flex-direction:row-reverse}
.epc-b{max-width:min(68vw,460px);width:max-content;background:var(--epc-other);border:1px solid var(--epc-line);padding:9px 12px;border-radius:4px 16px 16px 16px;font-size:14.5px;line-height:1.45;white-space:pre-wrap;word-break:break-word}
.epc-b{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.epc-copied{position:fixed;left:50%;bottom:110px;transform:translateX(-50%);background:rgba(17,24,39,.9);color:#fff;padding:9px 16px;border-radius:20px;font-size:14px;z-index:9999;pointer-events:none}
.epc-b[data-mid],.epc-b[data-mid] *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.epc-m.mine .epc-b{background:var(--epc-me);color:var(--epc-me-ink);border-color:transparent;border-radius:16px 4px 16px 16px}
.epc-b.del{background:transparent;color:var(--epc-mute);font-style:italic;border-style:dashed}
.epc-b img{display:block;max-width:220px;max-height:280px;border-radius:10px;margin:-3px -5px}
.epc-meta{flex:none;display:flex;flex-direction:row;align-items:flex-end;gap:3px;font-size:10.5px;color:var(--epc-mute);white-space:nowrap;line-height:1.25}
.epc-m.mine .epc-meta{align-items:flex-end}
.epc-msgs{gap:3px;overflow-x:hidden}.epc-b[data-mid]{touch-action:pan-y}.epc-m{margin-top:8px}.epc-m.cont{margin-top:0}
.epc-meta .u{color:#D9A400;font-weight:800}
.epc-in{display:flex;gap:8px;align-items:flex-end;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:var(--epc-card);border-top:1px solid var(--epc-line)}
.epc-b video{display:block;max-width:240px;max-height:320px;border-radius:12px;background:#000}
.epc-in textarea{min-height:42px;box-sizing:border-box;flex:1;resize:none;border:1px solid var(--epc-line);background:var(--epc-bg);color:inherit;border-radius:20px;padding:10px 14px;font:inherit;font-size:15px;max-height:120px;line-height:1.35}
.epc-in button{border:0;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font-size:18px;cursor:pointer;flex:none}
.epc-send{background:var(--epc-acc);color:#fff}.epc-ph{background:var(--epc-bg);color:var(--epc-mute);font-size:24px;font-weight:300}
.epc-edit{font-size:12px;color:var(--epc-mute);padding:6px 14px;background:var(--epc-card);border-top:1px solid var(--epc-line);display:flex;justify-content:space-between}
.epc-edit button{border:0;background:none;color:var(--epc-acc);font-weight:700;font:inherit;font-size:12px}
.epc-menu,.epc-menu *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.epc-menu{position:fixed;inset:0;z-index:210;background:rgba(10,14,25,.4);display:flex;align-items:flex-end;justify-content:center}
.epc-menu div{background:var(--epc-card);width:100%;max-width:480px;border-radius:18px 18px 0 0;padding:10px 12px calc(14px + env(safe-area-inset-bottom))}
.epc-col>.kit-rx{align-self:flex-start}.epc-m.mine .epc-col>.kit-rx{align-self:flex-end}
.epc-rx{display:flex;justify-content:space-around;margin:4px 0 6px;padding:6px;background:#F4F6FB;border-radius:14px}.epc-menu .epc-rx button{width:auto;font-size:26px;padding:4px 10px;text-align:center}
.epc-menu button{display:block;width:100%;border:0;background:none;color:inherit;font:inherit;font-size:15.5px;padding:14px;text-align:left;border-radius:12px}
.epc-menu button:hover{background:var(--epc-bg)}
.epc-menu .warn{color:#E5484D}
.epc-menu p{font-size:12px;color:var(--epc-mute);margin:4px 14px 6px;line-height:1.5}
.epc-tabbd{position:absolute;top:2px;right:calc(50% - 22px);min-width:17px;height:17px;border-radius:9px;background:#E5484D;color:#fff;font-size:10.5px;font-weight:800;display:grid;place-items:center;padding:0 4px}`;
    document.head.appendChild(s);
  }

  /* ---------- 시간 ---------- */
  const tm = iso => { const d = new Date(iso); let h = d.getHours(), m = String(d.getMinutes()).padStart(2,'0'); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${m}`; };
  const dayKey = iso => new Date(iso).toDateString();
  const dayLabel = iso => { const d = new Date(iso); return `${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`; };
  const short = iso => { const d = new Date(iso), t = new Date(); if (d.toDateString() === t.toDateString()) return tm(iso); const y = new Date(t - 864e5); if (d.toDateString() === y.toDateString()) return '어제'; return `${d.getMonth()+1}/${d.getDate()}`; };

  function avatar(name, path){
    const p = path || (window.EPProfile && EPProfile.path ? EPProfile.path(name) : null);
    if (name === '대표') return `<span class="epc-av" style="background:#141A2A;color:#fff">대표</span>`;
    return `<span class="epc-av">${p ? `<img src="${esc(`${URL_}/storage/v1/object/public/avatars/${p}`)}" alt="">` : esc(two(name))}</span>`;
  }

  /* ---------- 화면 ---------- */
  function shell(){
    let w = document.getElementById('epc');
    if (!w) { w = document.createElement('div'); w.id = 'epc'; w.className = 'epc'; w.style.setProperty('--epc-acc', opt.accent); document.body.appendChild(w);
      w.addEventListener("click", e => { onClick(e); e.stopPropagation(); }); }
    return w;
  }
  function drawList(){
    const w = shell(), rs = (home && home.rooms) || [];
    const total = rs.reduce((a, r) => a + (r.unread || 0), 0);
    const row = r => `<button class="epc-row${r._kid ? ' epc-kid' : ''}" data-room="${r.id}"><span class="epc-ic" style="${r.job_done ? 'box-shadow:0 0 0 2.5px #EF4444' : r.job_date && r.job_date <= new Date(Date.now() + 9*36e5).toISOString().slice(0,10) ? 'box-shadow:0 0 0 2.5px #10B981' : ''}">${(ICONS && ICONS[r.id]) || ICON[r.kind] || '💬'}</span>
      <span class="t"><b>${esc(r.title)}${MUTE.has(r.id) ? ' <small style="opacity:.55">🔕</small>' : ''}${r.kind !== 'dm' && r.n != null ? ` <small style="color:var(--epc-mute);font-weight:600;font-size:12px">${r.n}</small>` : ''}</b>
      <p>${r.last ? esc((r.kind === 'dm' ? '' : r.last.name + ': ') + r.last.body) : '아직 대화가 없어요'}</p></span>
      <span class="r">${r.last ? short(r.last.at) : ''}${r.unread ? `<span class="epc-bd"${MUTE.has(r.id) ? ' style="background:#9CA3AF"' : ''}>${r.unread > 99 ? '99+' : r.unread}</span>` : ''}</span></button>`;
    const ord = (ICONS && ICONS._order) || [], ix = id => { const i = ord.indexOf(id); return i < 0 ? 1e6 : i; };   // 대표가 정한 방 순서
    const g = k => rs.filter(r => k.includes(r.kind)).map((r, i) => [r, i]).sort((a, b) => ix(a[0].id) - ix(b[0].id) || a[1] - b[1]).map(x => x[0]);
    const P = (ICONS && ICONS._parent) || {};
    // 작업 끝난 현장은 맨 아래 접힌 묶음으로 (새 글이 있으면 '내 현장'에 그대로)
    const sites = g(['cust','site']).sort((a,b)=>(b.job_date||'').localeCompare(a.job_date||''));
    const tmr = new Date(Date.now() + 9*36e5 + 864e5).toISOString().slice(0,10);   // 내일 (한국 시간)
    const later = sites.filter(r => !r.job_done && r.job_date && r.job_date > tmr && !r.unread && !r.last).sort((a,b)=>(a.job_date||'').localeCompare(b.job_date||''));   // 모레부터는 접어둠
    const live = sites.filter(r => (!r.job_done || r.unread) && !later.includes(r)), done = sites.filter(r => r.job_done && !r.unread);
    const gt = k => { const a = g(k), ids = new Set(a.map(r => r.id)), out = [];   // 하위 방은 윗방 바로 밑에
      a.forEach(r => { const p = P[r.id]; if (p && ids.has(+p) && !P[p]) return; out.push(r); a.filter(x => +P[x.id] === r.id).forEach(x => out.push(Object.assign({}, x, {_kid: true}))); }); return out; };
    w.innerHTML = `<div class="epc-h">${APP ? '' : '<button class="epc-back" data-close="1" aria-label="닫기">←</button>'}<span class="sp"><b>${APP ? '어닝톡' : '대화'}</b>${total ? `<small>안 읽음 ${total}</small>` : ''}</span>${APP ? '' : '<button class="epc-back" data-appadd="1" aria-label="홈 화면에 대화 앱 추가" style="width:auto;padding:0 10px;font-size:13px;font-weight:700">📲 앱으로</button>'}</div>
      <div class="epc-list">
        ${live.length ? `<div class="epc-sec">내 현장</div>${live.map(row).join('')}` : ''}
        ${g(['dm']).length ? `<div class="epc-sec">1:1</div>${g(['dm']).map(row).join('')}` : ''}
        ${g(['all','team','custom']).length ? `<div class="epc-sec">함께하는 방</div>${gt(['all','team','custom']).map(row).join('')}` : ''}
        ${pushReady && K().needPush() ? '<button class="epc-row" data-pushok="1" style="background:#FFF8E1"><span class="epc-ic">🔔</span><span class="t"><b>알림 받기</b><p>눌러서 [허용] 한 번 · 새 메시지가 바로 와요</p></span></button>' : K().needBadgeOk() ? '<button class="epc-row" data-badgeok="1" style="background:#FFF8E1"><span class="epc-ic">🔔</span><span class="t"><b>아이콘에 안 읽은 숫자 보이기</b><p>눌러서 [허용]을 한 번만 눌러주세요</p></span></button>' : ''}
        ${later.length ? `<button class="epc-row" data-showlater="1" style="justify-content:center;color:var(--epc-mute);font-weight:700;font-size:13px">📅 다가오는 현장 ${later.length}개 (모레부터) ${showLater ? '▴ 접기' : '▾ 보기'}</button>${showLater ? later.map(row).join('') : ''}` : ''}
        ${done.length ? `<button class="epc-row" data-showdone="1" style="justify-content:center;color:var(--epc-mute);font-weight:700;font-size:13px">✅ 작업 끝난 현장 ${done.length}개 ${showDone ? '▴ 접기' : '▾ 보기'}</button>${showDone ? done.map(row).join('') : ''}` : ''}
        <p class="epc-note">🔒 내가 속한 방만 보여요.${g(['cust','site']).length ? ' 현장 방은 작업 끝 7일 뒤 목록에서 빠져요 · 초록 = 작업 중, 빨강 = 작업 끝' : ''}<br>대화와 사진은 업무 기록으로 보관돼요.</p>
      </div>`;
  }
  // 고객님 방: [작업 끝]은 그날 수금 담당만 (clean 화면이 custJob·onWorkDone을 넘겨줌)
  const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); };
  function custBar(){
    const j = opt.custJob ? opt.custJob(room.room.id) : null; if (!j) return '';
    if (j.work_done) return `<div class="epc-done" style="margin:8px 10px 0;background:#DCFCE7;color:#065F46;border-radius:12px;padding:9px 12px;font-size:13px;font-weight:700;text-align:center">✅ 작업 끝 · ${hhmm(j.work_done)}<br><span style="font-weight:500;font-size:12px">고객님 화면이 완료 리포트로 바뀌었어요</span></div>`;
    if (!j.can_done) return '';
    return `<button class="epc-done" data-cdone="${j.id}" style="display:block;width:calc(100% - 20px);margin:8px 10px 0;border:0;border-radius:14px;background:#059669;color:#fff;padding:12px;font:inherit;font-weight:800;font-size:15px;cursor:pointer;box-shadow:0 4px 12px rgba(5,150,105,.3)">✅ 작업 끝 누르기<span style="display:block;font-weight:500;font-size:11.5px;opacity:.9;margin-top:2px">후 사진까지 다 올렸으면 눌러주세요 · 수금 담당만 보여요</span></button>`;
  }
  function custConfirm(id){
    const j = opt.custJob ? opt.custJob(room.room.id) : null; if (!j) return;
    const d = document.createElement('div'); d.id = 'cdone';
    const pa = j.ph_after || 0, pb = j.ph_before || 0;
    d.innerHTML = `<div style="position:fixed;inset:0;z-index:310;background:rgba(15,23,42,.5);display:flex;align-items:flex-end;justify-content:center" data-cx="1">
      <div style="width:100%;max-width:480px;background:#fff;color:#141A2A;border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));font-family:inherit">
        <b style="font-size:17px">작업을 끝낼까요?</b>
        <p style="margin:6px 0 12px;font-size:13.5px;color:#4B5563;line-height:1.55">누르면 고객님 방이 <b>완료 리포트</b>(전·후 사진 · 잔금 · 계좌)로 바뀌어요.</p>
        <div style="background:#F4F6FA;border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.9;margin-bottom:12px">📷 작업 전 사진 ${pb}장 ${pb?'✓':''}<br>${pa ? `📷 작업 후 사진 ${pa}장 ✓` : '<span style="color:#DC2626;font-weight:700">⚠ 작업 후 사진이 없어요</span>'}${j.balance != null ? `<br>💰 받을 잔금 <b>${Number(j.balance).toLocaleString()}원</b>` : ''}</div>
        <button data-cok="${id}" style="display:block;width:100%;border:0;border-radius:12px;background:#059669;color:#fff;padding:13px;font:inherit;font-weight:800;font-size:15px;cursor:pointer">✅ 네, 작업 끝</button>
        <button data-cx="1" style="display:block;width:100%;margin-top:8px;border:1px solid #E5E7EB;border-radius:12px;background:#fff;color:#4B5563;padding:12px;font:inherit;font-weight:700;cursor:pointer">아직이에요</button></div></div>`;
    d.addEventListener('click', async e => {
      const t = e.target.closest('[data-cx],[data-cok]'); if (!t || (t.dataset.cx && t !== e.target && t.tagName !== 'BUTTON')) return;
      if (t.dataset.cok) { t.disabled = true; t.textContent = '처리 중…'; try { await opt.onWorkDone(+t.dataset.cok); } catch(err) { alert(err && /collector_only/.test(err.message||'') ? '작업 끝은 오늘 수금 담당만 누를 수 있어요.' : '처리하지 못했어요. 다시 눌러주세요.'); } d.remove(); drawRoom(true); refreshRoom(); return; }
      d.remove(); });
    document.body.appendChild(d);
  }
  function drawRoom(keepScroll){
    const w = shell(); if (!room) return;
    const box0 = w.querySelector('.epc-msgs'), atBottom = !box0 || box0.scrollHeight - box0.scrollTop - box0.clientHeight < 80, prevTop = box0 ? box0.scrollTop : 0;
    let last = '', out = ''; const names = memList().map(x => x.name).concat(home && home.me ? [home.me.name] : []), me = home && home.me ? home.me.name : '';
    const GM = K().group(msgs, m => m.who);   // 연달아 보낸 사진은 한 묶음
    const cUp = room.room.kind === 'cust' ? K().seenUpto(GM, cseen) : 0;   // 고객님이 여기까지 읽음
    GM.forEach((m, i) => {
      if (dayKey(m.at) !== last) { last = dayKey(m.at); out += K().day(dayLabel(m.at)); }
      if (mark != null && (m.ids || [m.id]).includes(mark)) out += K().READ;
      const prev = GM[i-1], cont = prev && prev.who === m.who && dayKey(prev.at) === dayKey(m.at) && (new Date(m.at) - new Date(prev.at)) < 180000;
      const u = Math.max(...(m.ids || [m.id]).map(id => unreadMap[id] || 0));
      const nx = GM[i+1], tail = !(nx && nx.who === m.who && dayKey(nx.at) === dayKey(m.at) && tm(nx.at) === tm(m.at));   // 같은 분의 마지막 글에만 시간
      const body = m.photos ? `<div class="epc-b" style="padding:3px">${K().grid(m.photos, pub, {own: m.mine})}</div>` : m.deleted ? `<div class="epc-b del">삭제된 메시지예요</div>`
        : `<div class="epc-b" data-mid="${m.id}" ${m.mine ? `data-own="${m.id}"` : ''}>${m.reply ? K().quote(m.reply) : ''}${m.photo ? `${K().isDoc(m.photo) ? K().docCard(pub(m.photo), m.body) : isVid(m.photo) ? `<video src="${esc(pub(m.photo))}" controls playsinline preload="none"></video>` : `<a href="${esc(pub(m.photo))}" target="_blank" rel="noopener" data-view="${esc(pub(m.photo))}" data-dl="${esc(pub(m.photo))}?download=">${K().timg(pub(m.photo))}</a>`}${m.body && !K().isDoc(m.photo) ? '<div style="margin-top:8px">' + K().text(m.body, names, me) + '</div>' : ''}` : K().text(m.body, names, me)}</div>`;
      out += `<div class="epc-m ${m.mine ? 'mine' : ''}${cont ? ' cont' : ''}">${m.mine ? '' : (cont ? '<span style="width:34px;flex:none"></span>' : avatar(m.name, m.avatar))}
        <div class="epc-col">${!m.mine && !cont ? `<span class="epc-nm">${esc(m.name)}</span>` : ''}
        <div class="epc-line">${body}<span class="epc-meta">${cUp && m.id === cUp ? K().SEEN_TAG : ''}${u ? `<span class="u">${u}</span>` : ''}${m.edited && !m.deleted ? '<span>수정됨</span>' : ''}${tail ? `<span>${tm(m.at)}</span>` : ''}</span></div>${typeof m.id === 'number' && K().reacts ? K().reacts(m) : ''}</div></div>`;
    });
    const n = (room.room.members || []).length + 1;
    const oldIn = w.querySelector('.kit-bar'), edKey = editing ? String(editing.id) : replying ? 'r' + replying.id : '';
    const keepIn = oldIn && w.dataset.room === String(room.room.id) && w.dataset.ed === edKey;   // 글 쓰는 중엔 입력칸 유지 (키보드 안 닫히게)
    const html = `<div class="epc-h"><button class="epc-back" data-list="1" aria-label="목록">←</button><span class="sp"><b>${esc(room.room.title)}</b>${room.room.kind !== 'dm' ? `<small>${n}명</small>` : ''}</span>${opt.demo ? '' : `<button class="epc-back" data-mute="1" aria-label="이 방 알림" title="이 방 알림 켜기·끄기">${MUTE.has(room.room.id) ? '🔕' : '🔔'}</button>`}</div>
      ${room.room.kind==='cust'?'<div class="epc-note" style="text-align:center;background:#FFF7E6;color:#92400E;padding:6px 10px;margin:0">🙋 고객님도 보는 방이에요 · 고객님에겐 \'리츠종합클린 현장팀\'으로만 보여요</div>':''}
      ${room.room.kind==='cust' ? K().seenLine(cseen) + custBar() : ''}
      ${K().pinBar && pin && pin.room === room.room.id ? K().pinBar(pin.p, false) : ''}<div class="epc-msgs">${out || '<p class="epc-note" style="text-align:center;margin-top:30px">첫 메시지를 남겨보세요 👋</p>'}</div>
      ${editing ? `<div class="epc-edit"><span>✏️ 메시지 수정 중</span><button data-epccancel="1">취소</button></div>` : ''}
      ${!editing && replying ? K().replyBar(replying) : ''}
      ${K().bar({id:'epc-t'})}`;
    if (keepIn) {   // 입력칸은 그대로(움직이면 키보드 닫힘) · 위쪽 줄과 메시지만 바꿈
      const tmp = document.createElement('div'); tmp.innerHTML = html;
      w.querySelector('.epc-h').replaceWith(tmp.querySelector('.epc-h'));
      { const os = w.querySelector('.kit-seen'), ns = tmp.querySelector('.kit-seen'); if (os && ns && os.outerHTML !== ns.outerHTML) os.replaceWith(ns); }
      { const oM = w.querySelector('.epc-msgs'), nM = tmp.querySelector('.epc-msgs');   // 바뀐 줄만 교체 (사진 다시 불러오며 튀지 않게)
        // 1108: thumb.js가 사진 주소를 바꿔도 같은 말풍선으로 보게 처음 글(_k)로 비교 → 깜빡임(잔상) 없앰
        { const key = el => el._k || el.outerHTML, pool = new Map(); [...oM.children].forEach(el => { const k = key(el); (pool.get(k) || pool.set(k, []).get(k)).push(el); });
          let same = oM.children.length === nM.children.length;
          const next = [...nM.children].map((el, i) => { const k = el.outerHTML; el._k = k; const a = pool.get(k); const o = a && a.length ? a.shift() : el; if (o !== oM.children[i]) same = false; return o; });
          if (!same) oM.replaceChildren(...next); } }
    } else { w.innerHTML = html; const m0 = w.querySelector('.epc-msgs'); if (m0) [...m0.children].forEach(el => el._k = el.outerHTML); }
    w.dataset.room = String(room.room.id); w.dataset.ed = edKey;
    const box = w.querySelector('.epc-msgs');
    box.scrollTop = keepScroll && !atBottom ? prevTop : box.scrollHeight;
    box.onscroll = () => { if (box.scrollTop < 80) loadOlder(); };   // 1217: 위로 올리면 이전 대화 더 불러오기
    const t = w.querySelector('#epc-t');
    if (keepIn) { bindBox(box); return; }
    // 입력줄: 카카오워크식 · @멘션 · 이모지 (PC는 Enter 전송, 폰은 [↑])
    K().drop(w, fs => { if (view === 'room' && room) sendMany(fs); });   // PC: 끌어다 놓기 · 붙여넣기
    K().attach(w.querySelector('.kit-bar'), {members: memList, onSend: send,
      onMedia: k => pickMedia(fs => GK ? trayAdd(fs) : sendMany(fs), k === 'album' ? 'alb' : null)});
    if (editing) { t.value = editing.body || ''; K().sync(t); t.focus(); }
    else if (replying) t.focus();
    bindBox(box);
  }
  const K = () => window.EPKit;
  let mark = null;
  let showLater = false;
  let replying = null;   // 답장(댓글) 중인 원문   // '여기까지 읽으셨습니다' 위치 (방에 있는 동안)
  // 멘션 목록: 방 인원(나 빼고) + 대표
  function memList(){
    const meN = home && home.me ? home.me.name : '', ms = ((room && room.room.members) || []).filter(x => x.name !== meN && x.role !== '대표');
    return [{name:'대표', sub:'대표 / 어닝플레이스', av:'대표', dark:true}, ...ms.map(x => ({name: x.name, sub: [x.role, x.team_name].filter(Boolean).join(' / ')}))];
  }
  function bindBox(box){
    if (box._bound) return; box._bound = true;
    // 사진·동영상이 늦게 불러와지면 높이가 바뀜 → 맨 아래 보고 있었으면 다시 맨 아래로
    box.addEventListener('scroll', () => { box._nearB = box.scrollHeight - box.scrollTop - box.clientHeight < 120; });
    const fix = () => { if (box._nearB !== false) box.scrollTop = box.scrollHeight; }; box.addEventListener('load', fix, true); box.addEventListener('loadedmetadata', fix, true);
    // 말풍선 길게 누르기 → 메뉴 (내 글: 복사·수정·삭제 / 남의 글: 복사)
    const pick = e => { const b = e.target.closest('[data-own],[data-mid]'); return b ? {id: +(b.dataset.own || b.dataset.mid), own: !!b.dataset.own} : null; };
    let pressT, px = 0, py = 0; box.addEventListener('pointerdown', e => { const b = pick(e); if (!b) return; px = e.clientX; py = e.clientY; pressT = setTimeout(() => menu(b.id, b.own), 450); });
    box.addEventListener('pointermove', e => { if (Math.abs(e.clientX - px) + Math.abs(e.clientY - py) > 10) clearTimeout(pressT); });
    ['pointerup','pointerleave','pointercancel'].forEach(ev => box.addEventListener(ev, () => clearTimeout(pressT)));
    box.addEventListener('contextmenu', e => { const b = pick(e); if (b) { e.preventDefault(); clearTimeout(pressT); menu(b.id, b.own); } });
    // 말풍선 옆으로 밀기 → 답장 (카톡처럼)
    let sx = 0, sy = 0, sw = null;
    box.addEventListener('touchstart', e => { sw = e.target.closest('.epc-b[data-mid]'); if (!sw) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive:true});
    box.addEventListener('touchmove', e => { if (!sw) return; const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
      if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) { sw.style.transform = ''; sw = null; return; } if (Math.abs(dx) > 8) { clearTimeout(pressT); sw.style.transform = `translateX(${Math.max(-70, Math.min(70, dx))}px)`; } }, {passive:true});
    box.addEventListener('touchcancel', () => { if (sw) { sw.style.transform = ''; sw = null; } }, {passive:true});
    box.addEventListener('touchend', e => { if (!sw) return; const b = sw, dx = (e.changedTouches[0] || {}).clientX - sx; sw = null;
      b.style.transition = 'transform .18s'; b.style.transform = ''; setTimeout(() => { b.style.transition = ''; }, 200);
      if (Math.abs(dx) > 45) { const m = msgs.find(x => x.id === +b.dataset.mid); if (m && !m.deleted) { if (navigator.vibrate) navigator.vibrate(10); editing = null; replying = {id: m.id, name: m.mine ? '나' : m.name, body: m.body, photo: m.photo}; drawRoom(true); } } }, {passive:true});
  }

  function menu(id, own = true){
    const m = msgs.find(x => x.id === id); if (!m || m.deleted || document.querySelector('.epc-menu')) return;
    const d = document.createElement('div'); d.className = 'epc-menu';
    const rx = K().RX ? `<p class="epc-rx">${K().RX.map(e => `<button data-a="rx" data-e="${e}">${e}</button>`).join('')}</p>` : '';
    d.innerHTML = own ? `<div>${rx}<button data-a="reply">↩️ 답장</button>${m.body ? '<button data-a="copy">📋 복사</button><button data-a="edit">✏️ 수정</button>' : ''}<button data-a="del" class="warn">🗑 삭제</button>
      <p>수정·삭제하면 '수정됨', '삭제된 메시지'로 표시돼요.</p><button data-a="x">닫기</button></div>`
      : `<div>${rx}<button data-a="reply">↩️ 답장</button>${m.body ? '<button data-a="copy">📋 복사</button>' : ''}<button data-a="x">닫기</button></div>`;
    document.body.appendChild(d);
    d.onclick = async e => { e.stopPropagation(); const a = e.target.closest('[data-a]'); if (e.target !== d && !a) return; d.remove(); if (!a) return;
      if (a.dataset.a === 'copy') { let ok = false; try { await navigator.clipboard.writeText(m.body); ok = true; } catch(_){
          const t = document.createElement('textarea'); t.value = m.body; t.setAttribute('readonly',''); t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, 99999); try { ok = document.execCommand('copy'); } catch(_){} t.remove(); }
        const n = document.createElement('div'); n.className = 'epc-copied'; n.textContent = ok ? '복사했어요' : '복사하지 못했어요'; document.body.appendChild(n); setTimeout(() => n.remove(), 1400); }
      if (a.dataset.a === 'rx') return react(id, a.dataset.e);
      if (a.dataset.a === 'edit') { editing = m; drawRoom(true); }
      if (a.dataset.a === 'reply') { editing = null; replying = {id: m.id, name: m.mine ? '나' : m.name, body: m.body, photo: m.photo}; drawRoom(true); }
      if (a.dataset.a === 'del') { if (!confirm('이 메시지를 삭제할까요?')) return;
        if (opt.demo) { m.deleted = true; return drawRoom(true); }
        try { await rpc('chat_edit', {p_token: opt.token, p_id: id, p_body: null, p_delete: true}); m.deleted = true; drawRoom(true); } catch(_){ alert('삭제하지 못했어요'); } }
    };
  }

  // v38: 반응 · 고정 글
  async function react(id, e){ if (opt.demo) return; try { await rpc('chat_react', {p_token: opt.token, p_msg: id, p_emoji: e}); await reloadFull(); } catch(_){} }
  async function reloadFull(){ if (!room) return; try { const d = await rpc('chat_load', {p_token: opt.token, p_room: room.room.id, p_after: 0, p_before: null}); msgs = d.msgs; unreadMap = d.unread || {}; drawRoom(true); } catch(_){} }
  async function loadPin(id){ if (opt.demo) return; try { const p = await rpc('chat_pin_get', {p_token: opt.token, p_room: id}); pin = p && p.id ? {room: id, p} : null; if (room && room.room.id === id) drawRoom(true); } catch(_){ pin = null; } }
  document.addEventListener('click', e => { const b = e.target.closest('[data-kitrx]'); if (!b || !document.querySelector('.epc-msgs')) return; e.preventDefault(); e.stopPropagation(); react(+b.dataset.kitrx, b.dataset.e); }, true);

  /* ---------- 데이터 ---------- */
  async function loadHome(){
    if (opt.demo) { home = (opt.demoTeam === 'RES' ? DEMO_RES : DEMO).home; }
    else { try { home = await rpc('chat_home', {p_token: opt.token}); } catch(_) { home = home || {on:false}; }
      if (home && home.on) { try { MUTE = new Set(await rpc('chat_mute_list', {p_token: opt.token}) || []); } catch(_) {} }   // 1205m 🔕
      if (home && home.on && ICONS === null) { try { ICONS = await rpc('chat_icons', {}) || {}; } catch(_) { ICONS = {}; } } }
    const unread = home && home.on ? home.rooms.reduce((a, r) => a + (r.unread || 0), 0) : 0;
    const loud = home && home.on ? home.rooms.reduce((a, r) => a + (MUTE.has(r.id) ? 0 : (r.unread || 0)), 0) : 0;   // 1208 🔕 꺼둔 방은 아이콘 숫자에서 빼기
    opt.onState({on: !!(home && home.on), unread}); K().badge(loud);   // 홈 화면 아이콘 숫자
    if (view === 'list') drawList();
  }
  const CACHE = {};   // 한 번 연 방은 다시 열 때 바로 보여주고 뒤에서 새로 받음
  async function openRoom(id){ replying = null; editing = null;
    view = 'room'; editing = null; cseen = null; const rw = home && home.rooms ? home.rooms.find(x => x.id == id) : null, was = rw ? rw.unread || 0 : 0;
    if (opt.demo) { const d = (opt.demoTeam === 'RES' ? DEMO_RES : DEMO).room[id] || {room:{id, kind:'dm', title:(home.rooms.find(r=>r.id==id)||{}).title || '대화', members:[]}, msgs:[], unread:{}};
      room = d; msgs = d.msgs.slice(); unreadMap = Object.assign({}, d.unread); mark = K().firstUnread(msgs, was); const r = home.rooms.find(x => x.id == id); if (r) r.unread = 0; drawRoom(); K().jump(shell().querySelector('.epc-msgs')); return; }
    const cc = CACHE[id]; if (cc) { room = cc.room; msgs = cc.msgs.slice(); unreadMap = Object.assign({}, cc.unread); mark = null; drawRoom(); K().jump(shell().querySelector('.epc-msgs')); }
    try { const d = await rpc('chat_load', {p_token: opt.token, p_room: id, p_after: 0, p_before: null});
      if (view !== 'room') return; CACHE[id] = {room: d, msgs: d.msgs, unread: d.unread || {}};
      room = d; msgs = d.msgs; unreadMap = d.unread || {}; mark = K().firstUnread(msgs, was); drawRoom(); K().jump(shell().querySelector('.epc-msgs')); poll(); loadHome(); custSeen();  loadPin(id); }
    catch(_) { if (cc) { poll(); return; } view = 'list'; await loadHome(); drawList(); }
  }
  // 1217: 방은 최근 60개만 먼저 받아요 → 사진을 여러 장 올리면 예전 글이 밀려서 안 보이던 문제. 위로 올리면 60개씩 더 받아 붙임
  const OLDER = {busy: false, end: {}};
  async function loadOlder(){ if (!room || opt.demo || OLDER.busy) return; const rid = room.room.id; if (OLDER.end[rid]) return;
    const real = msgs.filter(m => !m.tmp); if (real.length < 60) { OLDER.end[rid] = true; return; }
    OLDER.busy = true;
    try { const d = await rpc('chat_load', {p_token: opt.token, p_room: rid, p_after: 0, p_before: real[0].id});
      if (!room || room.room.id !== rid) return; const have = new Set(real.map(m => m.id)), add = (d.msgs || []).filter(m => !have.has(m.id)).sort((a, b) => a.id - b.id);
      if (add.length < 60) OLDER.end[rid] = true; if (!add.length) return;
      const b0 = shell().querySelector('.epc-msgs'), h0 = b0 ? b0.scrollHeight : 0, t0 = b0 ? b0.scrollTop : 0;
      msgs = add.concat(msgs); if (CACHE[rid]) CACHE[rid] = {room, msgs: msgs.filter(m => !m.tmp), unread: unreadMap};
      drawRoom(true); const b1 = shell().querySelector('.epc-msgs'); if (b1) b1.scrollTop = b1.scrollHeight - h0 + t0;
    } catch(_){} finally { OLDER.busy = false; } }
  async function refreshRoom(){
    if (view !== 'room' || !room || opt.demo || document.hidden) return;
    try { const rid0 = room.room.id, real = msgs.filter(m => !m.tmp), lastId = real.length ? real[real.length-1].id : 0;
      const d = await rpc('chat_load', {p_token: opt.token, p_room: room.room.id, p_after: lastId, p_before: null});
      // 새 글 + 읽음 수 갱신 (수정·삭제는 다시 열 때 반영)
      const nu = Object.assign(unreadMap, d.unread || {}); unreadMap = nu;
      // 1109: 새로고침이 겹쳐도 같은 글 두 번 안 붙게 (지금 목록 기준으로 이미 있는 글 빼기)
      if (!room || room.room.id !== rid0) return;
      { const cur = msgs.filter(m => !m.tmp), have = new Set(cur.map(m => m.id)); d.msgs = d.msgs.filter(m => !have.has(m.id));
        if (d.msgs.length) msgs = cur.concat(d.msgs).concat(msgs.filter(m => m.tmp && !d.msgs.some(x => x.mine && x.body === m.body))); }
      if (CACHE[room.room.id]) CACHE[room.room.id] = {room, msgs: msgs.filter(m => !m.tmp), unread: unreadMap};
      if (d.msgs.length || Object.keys(d.unread || {}).length) { const t = document.getElementById('epc-t'); const v = t ? t.value : ''; drawRoom(true); const t2 = document.getElementById('epc-t'); if (t2 && !editing) t2.value = v; }
    } catch(_){}
  }
  // 1124: 속도 — 글이 오가는 1분 동안만 2.5초마다, 조용하면 10초마다 확인 (서버 부담 ↓)
  let act = Date.now(); const bump = () => { act = Date.now(); };
  function poll(){ clearTimeout(pollT); bump(); let n = 0;
    const go = async () => { const before = msgs.length; await refreshRoom(); if (msgs.length !== before) bump(); if (++n % 5 === 0) custSeen();
      if (view === 'room' && room) pollT = setTimeout(go, Date.now() - act < 60000 ? 2500 : 5000); };
    pollT = setTimeout(go, 2500); }
  document.addEventListener('input', e => { if (e.target && e.target.id === 'epc-t') bump(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) bump(); });
  // 👀 고객님이 링크를 봤는지 (SQL v26 전이면 조용히 건너뜀)
  async function custSeen(){
    if (view !== 'room' || !room || room.room.kind !== 'cust' || opt.demo || document.hidden) return;
    try { const s = await rpc('chat_cust_seen', {p_token: opt.token, p_room: room.room.id}); if (!s || !room || view !== 'room') return;
      const ch = JSON.stringify([cseen && cseen.last, cseen && cseen.read]) !== JSON.stringify([s.last, s.read]) || !cseen;
      cseen = s; if (ch) { const t = document.getElementById('epc-t'); const v = t ? t.value : ''; drawRoom(true); const t2 = document.getElementById('epc-t'); if (t2 && !editing) t2.value = v; }
      else { const os = shell().querySelector('.kit-seen'); if (os) { const tmp = document.createElement('div'); tmp.innerHTML = K().seenLine(s); os.replaceWith(tmp.firstChild); } }
    } catch(_){}
  }
  // 지금 이 방 보고 있음 → 서버에 알려서 이 방 새 글은 알림(푸시·알림톡) 안 보냄 (SQL v18) · 방 나가거나 화면 내리면 바로 해제
  let hereR, hereT = 0;
  function here(force){
    if (opt.demo || !opt.token) return; const r = view === 'room' && room && !document.hidden ? room.room.id : null;
    if (!force && r === hereR && (r === null || Date.now() - hereT < 15000)) return; hereR = r; hereT = Date.now();
    fetch(`${URL_}/rest/v1/rpc/chat_here`, {method:'POST', keepalive:true, headers:Object.assign({'content-type':'application/json'}, H), body:JSON.stringify({p_token: opt.token, p_room: r})}).catch(() => {});
  }

  async function send(){
    const t = document.getElementById('epc-t'); const v = (t.value || '').trim(); if (!v || busy) return;
    busy = true; const phone = !matchMedia('(pointer:fine)').matches;   // 1126 폰도 키보드 안 내림 (카톡처럼)
    try {
      if (editing) { const m = editing;
        if (!opt.demo) await rpc('chat_edit', {p_token: opt.token, p_id: m.id, p_body: v, p_delete: false});
        m.body = v; m.edited = true; editing = null; t.value = ''; K().sync(t); drawRoom(true);
      } else {
        t.value = ''; K().sync(t); mark = null;
        if (phone) {   // 아이폰 한글: 조합 중이던 마지막 글자가 입력칸에 다시 남는 것 지우기 (보낸 직후 0.5초만)
          const at = Date.now(), clr = () => { if (Date.now() - at < 500 && t.value && v.endsWith(t.value)) { t.value = ''; K().sync(t); } };
          t.addEventListener('compositionend', () => setTimeout(clr, 0), {once: true}); t.addEventListener('input', clr, {once: true}); setTimeout(clr, 80); setTimeout(clr, 250); }
        if (opt.demo) { msgs.push({id: Date.now(), who:'me', name: home.me.name, mine:true, body:v, at:new Date().toISOString(), reply: replying}); replying = null; unreadMap[msgs[msgs.length-1].id] = (room.room.members||[]).length; drawRoom(); }
        else { const rp = replying; replying = null;
          const tmp = {id: 'tmp' + Date.now(), tmp: true, who: home.me.id, name: home.me.name, mine: true, body: v, at: new Date().toISOString(), reply: rp}; msgs.push(tmp); drawRoom(); K().jump(shell().querySelector('.epc-msgs'));
          if (rp) { try { await rpc('chat_send_reply', {p_token: opt.token, p_room: room.room.id, p_body: v, p_reply: rp.id}); }
                    catch(e){ if (/chat_send_reply|function/.test((e && e.message) || '')) await rpc('chat_send', {p_token: opt.token, p_room: room.room.id, p_body: v, p_photo: null}); else throw e; } }
          else await rpc('chat_send', {p_token: opt.token, p_room: room.room.id, p_body: v, p_photo: null});
          await refreshRoom(); if (rp) drawRoom(); }
      }
    } catch(_) { msgs = msgs.filter(m => !(m.tmp && m.body === v)); drawRoom(true); alert('보내지 못했어요. 인터넷 연결을 확인해주세요.'); t.value = v; K().sync(t); }
    busy = false;
  }

  // 📷 누르면: 사진 찍기 / 동영상 찍기 / 앨범 — 폰 기본 선택창(카메라 2개+파일)보다 단순하게
  // 1130 갤럭시 카톡 안 브라우저는 한 번에 한 장만 고를 수 있음 → 고른 사진을 바구니에 모았다가 한 번에 보내기
  const GK = /Android/i.test(navigator.userAgent) && /KAKAOTALK/i.test(navigator.userAgent);
  let tray = [];
  function trayAdd(fs){ tray = tray.concat(fs).slice(0, 30); trayShow(); }
  function trayShow(){ document.getElementById('mtray')?.remove(); if (!tray.length) return;
    const d = document.createElement('div'); d.id = 'mtray';
    d.innerHTML = `<style>#mtray{position:fixed;inset:0;z-index:300;background:rgba(15,23,42,.45);display:flex;align-items:flex-end;justify-content:center}
      #mtray .sh{width:100%;max-width:480px;background:#fff;color:#141A2A;border-radius:22px 22px 0 0;padding:16px 14px calc(14px + env(safe-area-inset-bottom));font-family:inherit}
      #mtray .g{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:10px 0 12px;max-height:40vh;overflow:auto}
      #mtray .g div{position:relative;aspect-ratio:1;border-radius:10px;overflow:hidden;background:#EEF1F6}#mtray .g img,#mtray .g video{width:100%;height:100%;object-fit:cover}
      #mtray .g button{position:absolute;top:3px;right:3px;width:22px;height:22px;border-radius:50%;border:0;background:#000a;color:#fff;font-size:12px}
      #mtray .r{display:flex;gap:8px}#mtray .r button{flex:1;border:0;border-radius:14px;padding:13px 6px;font:inherit;font-weight:800;font-size:14px;background:#F1F5F9;color:inherit}
      #mtray .r .go{background:#2F6FEB;color:#fff;flex:1.3}#mtray .x{display:block;width:100%;margin-top:8px;border:0;background:none;color:#6B7385;font:inherit;padding:8px}</style>
      <div class="sh"><b style="font-size:16px">📷 사진 ${tray.length}장 골랐어요</b><div style="font-size:12.5px;color:#6B7385;margin-top:2px">한 장씩 더 고른 뒤 한 번에 보내요</div>
      <div class="g">${tray.map((f, i) => `<div>${/^video/.test(f.type) ? `<video src="${URL.createObjectURL(f)}" muted></video>` : `<img src="${URL.createObjectURL(f)}" alt="">`}<button data-tx="${i}" aria-label="빼기">✕</button></div>`).join('')}</div>
      <div class="r"><button data-tm="alb">＋ 한 장 더</button><button data-tm="cam">📷 더 찍기</button><button class="go" data-tgo="1">${tray.length}장 보내기</button></div>
      <button class="x" data-tcan="1">취소</button></div>`;
    d.addEventListener('click', e => { const b = e.target.closest('button');
      if (!b) { if (e.target === d) { tray = []; d.remove(); } return; }
      if (b.dataset.tx) { tray.splice(+b.dataset.tx, 1); return trayShow(); }
      if (b.dataset.tm) { d.remove(); return pickMedia(trayAdd, b.dataset.tm); }
      if (b.dataset.tgo) { const fs = tray; tray = []; d.remove(); return sendMany(fs); }
      if (b.dataset.tcan) { tray = []; d.remove(); } });
    document.body.appendChild(d); }
  function pickMedia(onFiles, direct){
    const old = document.getElementById('mpick'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'mpick';
    d.innerHTML = `<style>#mpick{position:fixed;inset:0;z-index:300;background:rgba(15,23,42,.45);display:flex;align-items:flex-end;justify-content:center}
  #mpick .sh{width:100%;max-width:480px;background:#fff;color:#141A2A;border-radius:22px 22px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(4,1fr);gap:10px;font-family:inherit}
  #mpick .sh button{border:0;background:#F4F6FA;border-radius:18px;padding:18px 6px;font:inherit;font-size:14px;font-weight:700;color:inherit;display:flex;flex-direction:column;align-items:center;gap:8px;cursor:pointer}
  #mpick .sh button i{font-style:normal;display:grid;place-items:center;width:52px;height:52px;border-radius:16px;background:#fff;color:#334155}
  #mpick .sh .x{grid-column:1/-1;background:none;padding:12px;color:#6B7385;font-weight:600}</style>
  <div class="sh"><button data-pk="cam"><i><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></svg></i>사진 찍기</button><button data-pk="vid"><i><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/></svg></i>동영상 찍기</button><button data-pk="alb"><i><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 9"/></svg></i>앨범</button><button data-pk="doc"><i style="font-size:26px">📄</i>파일</button>${/Android/i.test(navigator.userAgent) && /KAKAOTALK/i.test(navigator.userAgent) ? '<p style="grid-column:1/-1;margin:0;font-size:12.5px;color:#92400E;background:#FFF7E6;border-radius:12px;padding:9px 12px;line-height:1.5">카톡 안에서는 사진이 한 장씩만 올라가요.<br>홈 화면 <b>일정판</b> 아이콘으로 열면 여러 장 한 번에 돼요.</p>' : ''}<button class="x" data-pk="x">취소</button></div>`;
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-pk]'); if (!b && e.target !== d) return;
      const k = b ? b.dataset.pk : 'x'; d.remove(); if (k === 'x') return;
      const i = document.createElement('input'); i.type = 'file'; i.style.display = 'none';
      if (k === 'cam') { i.accept = 'image/*'; i.setAttribute('capture', 'environment'); }
      else if (k === 'vid') { i.accept = 'video/*'; i.setAttribute('capture', 'environment'); }
      else if (k === 'doc') { i.accept = '.pdf,.hwp,.hwpx,.xls,.xlsx,.doc,.docx,.ppt,.pptx,.zip,.txt,.csv'; }   // 1130 문서는 따로
      else if (/Android/i.test(navigator.userAgent)) { i.accept = 'image/*,video/*'; if (!/KAKAOTALK/i.test(navigator.userAgent)) i.multiple = true; }   // 1130 갤럭시: '내 파일' 대신 갤러리가 열리게   // 갤럭시: 바로 사진·파일 고르기 · 1126 카톡 밖(일정판 앱·크롬)이면 여러 장
    else { i.accept = 'image/*,video/*'; i.multiple = true; }   // 갤럭시(카톡 안)는 여러 장 선택이면 창이 안 열려서 한 장씩
      i.onchange = () => { const fs = [...(i.files || [])]; i.remove(); if (fs.length) onFiles(fs); };
      document.body.appendChild(i); i.click();
    });
    document.body.appendChild(d);
    if (direct) d.querySelector(`[data-pk="${direct}"]`).click();   // [사진] 버튼: 바로 앨범
  }
  
  // 1124: 사진 여러 장 — 3장씩 동시에 올리고, 다 올라가면 고른 순서대로 대화방에 붙임 · 입력칸에 '사진 올리는 중 2/5'
  let slotKey = null; const slot = async () => slotKey || (slotKey = await rpc('staff_avatar_slot', {p_token: opt.token}));
  async function sniff(f){ if (K().kind(f)) return f;
    try { const b = new Uint8Array(await f.slice(0, 16).arrayBuffer()), h = [...b].map(x => x.toString(16).padStart(2, '0')).join(''), a = String.fromCharCode(...b.slice(4, 12));
      const t = h.startsWith('ffd8') ? ['image/jpeg','jpg'] : h.startsWith('89504e47') ? ['image/png','png'] : /ftyp(heic|heix|mif1|msf1)/.test(a) ? ['image/heic','heic'] : h.startsWith('52494646') ? ['image/webp','webp'] : /ftyp/.test(a) ? ['video/mp4','mp4'] : null;
      return t ? new File([f], (f.name || 'photo') .replace(/\.[^.]*$/, '') + '.' + t[1], {type: t[0]}) : f; } catch(_) { return f; } }
  async function sendMany(fs){ fs = await Promise.all(fs.map(sniff));
    const imgs = fs.filter(f => K().kind(f) === 'img'), rest = fs.filter(f => K().kind(f) !== 'img');
    for (const f of rest) await sendPhoto(f);
    if (!imgs.length) return; if (opt.demo) { for (const f of imgs) await sendPhoto(f); return; }
    const ta = document.getElementById('epc-t'), ph0 = ta ? ta.placeholder : '', rid = room.room.id; let done = 0, bad = 0;
    const show = () => { if (ta) ta.placeholder = `📷 사진 올리는 중 ${done}/${imgs.length}…`; }; show();
    const paths = await K().pool(imgs, 3, async f => { try {
        f = await K().shrink(f); const key = await slot(), path = `${key}/${rid}/${Date.now()}-${Math.random().toString(36).slice(2,6)}.${extOf(f)}`;
        const r = await fetch(`${URL_}/storage/v1/object/chat/${path}`, {method:'POST', headers:Object.assign({'cache-control':'max-age=31536000','content-type': f.type || 'image/jpeg'}, H), body: f});
        if (!r.ok) throw 0;
        const tb = await K().thumb(f); if (tb) fetch(`${URL_}/storage/v1/object/chat/${path}${K().T}`, {method:'POST', headers:Object.assign({'cache-control':'max-age=31536000','content-type':'image/jpeg'}, H), body: tb}).catch(() => {});
        return path; } catch(_) { bad++; return null; } finally { done++; show(); } });
    for (const path of paths) if (path) { try { await rpc('chat_send', {p_token: opt.token, p_room: rid, p_body: null, p_photo: path}); } catch(_) { bad++; } }
    if (ta) ta.placeholder = ph0; await refreshRoom();
    if (bad) alert(`사진 ${bad}장을 올리지 못했어요. 잠시 뒤 다시 해주세요.`);
  }
  async function sendPhoto(f){
    const kd = K().kind(f); if (!kd) return alert('사진·동영상·문서(PDF·한글·엑셀·워드·PPT·ZIP)만 보낼 수 있어요');
    if (kd === 'doc') { if (f.size > 50 * 1024 * 1024) return alert('파일은 50MB까지 보낼 수 있어요'); if (opt.demo) return;
      try { const key = await rpc('staff_avatar_slot', {p_token: opt.token}); const path = `${key}/${room.room.id}/${Date.now()}.${(f.name.split('.').pop() || 'bin').toLowerCase()}`;
        const r = await fetch(`${URL_}/storage/v1/object/chat/${path}`, {method:'POST', headers:Object.assign({'cache-control':'max-age=31536000','content-type': f.type || K().docMime(f.name)}, H), body: f}); if (!r.ok) throw 0;
        await rpc('chat_send', {p_token: opt.token, p_room: room.room.id, p_body: f.name, p_photo: path}); await refreshRoom();
      } catch(_) { alert('파일을 올리지 못했어요. 잠시 뒤 다시 해주세요.'); } return; }
    const vid = kd === 'vid';
    if (vid && f.size > 50 * 1024 * 1024) return alert('동영상은 50MB까지 올릴 수 있어요.\n(약 30초~1분) 길면 잘라서 보내주세요.');
    if (!vid) f = await K().shrink(f);   // 15MB 넘는 사진은 폰에서 줄여서 올림 (직원은 할 일 없음)
    if (!vid && f.size > 50 * 1024 * 1024) return alert('사진이 너무 커요. 폰 카메라 설정에서 해상도를 낮춰 찍어주세요');
    if (opt.demo) { msgs.push({id: Date.now(), who:'me', name: home.me.name, mine:true, photo:null, body:'📷 (미리보기: 사진은 저장되지 않아요)', at:new Date().toISOString()}); return drawRoom(); }
    try {
      const key = await rpc('staff_avatar_slot', {p_token: opt.token});
      const ext = extOf(f);
      const path = `${key}/${room.room.id}/${Date.now()}.${ext}`;
      const r = await fetch(`${URL_}/storage/v1/object/chat/${path}`, {method:'POST', headers:Object.assign({'cache-control':'max-age=31536000','content-type': f.type || (vid ? 'video/mp4' : 'image/jpeg')}, H), body: f});   // 15MB 이하는 원본 그대로 (증거 보관)
      if (!r.ok) throw new Error('upload');
      if (!vid) { const tb = await K().thumb(f); if (tb) await fetch(`${URL_}/storage/v1/object/chat/${path}${K().T}`, {method:'POST', headers:Object.assign({'cache-control':'max-age=31536000','content-type':'image/jpeg'}, H), body: tb}).catch(() => {}); }
      await rpc('chat_send', {p_token: opt.token, p_room: room.room.id, p_body: null, p_photo: path}); await refreshRoom();
    } catch(_) { alert((vid ? '동영상' : '사진') + '을 올리지 못했어요. 잠시 뒤 다시 해주세요.'); }
  }

  function onClick(e){
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.close) return close();
    if (b.dataset.appadd) return appGuide();
    if (b.dataset.badgeok) return K().badgeOk().then(() => { drawList(); loadHome(); });
    if (b.dataset.pushok) return K().pushOn(pushKey, pushSave, true).then(r => { if (r !== 'ok') alert(r === 'denied' ? '알림이 꺼져 있어요. 폰 설정 → 알림 → 어닝톡에서 켜주세요' : '이 폰에서는 알림을 켤 수 없어요. 카톡 알림으로 계속 받아요'); drawList(); loadHome(); });
    if (b.dataset.mute) { const id = room && room.room.id; if (!id) return; const on = !MUTE.has(id);   // 1205m 🔕
      return rpc('chat_mute_set', {p_token: opt.token, p_room: id, p_on: on}).then(() => {
        on ? MUTE.add(id) : MUTE.delete(id); b.textContent = on ? '🔕' : '🔔';
        alert(on ? '이 방 알림을 껐어요.\n누가 @이름으로 부르면 그건 와요.' : '이 방 알림을 다시 켰어요.'); }, () => alert('지금은 바꿀 수 없어요. 잠시 뒤 다시 해주세요')); }
    if (b.dataset.list) { view = 'list'; clearTimeout(pollT); room = null; drawList(); loadHome(); return; }
    if (b.dataset.showdone) { showDone = !showDone; return drawList(); }
    if (b.dataset.showlater) { showLater = !showLater; return drawList(); }
    if (b.dataset.room) return openRoom(+b.dataset.room);
    if (b.dataset.cdone) return custConfirm(+b.dataset.cdone);
    if (b.dataset.send) return send();
    if (b.dataset.photo) return pickMedia(fs => sendMany(fs));
    if (b.dataset.epccancel) { editing = null; return drawRoom(true); }
    if (b.dataset.kitrpx) { replying = null; return drawRoom(true); }
  }
  // 📲 대화만 따로 쓰는 앱(홈 화면 아이콘) 만드는 법
  function appGuide(){
    const u = new URL(location.href); u.searchParams.set('chat', 'list'); u.searchParams.set('app', 'chat'); u.searchParams.delete('_v');
    const ios = /iPhone|iPad/i.test(navigator.userAgent), kakao = /KAKAOTALK/i.test(navigator.userAgent);
    const d = document.createElement('div'); d.className = 'epc-menu';
    d.innerHTML = `<div><h3 style="margin:6px 14px 4px;font-size:17px">📲 어닝톡 앱 만들기</h3>
      <p>대화만 따로 홈 화면 아이콘으로 열 수 있어요.</p>
      ${kakao ? `<p><b>① 카톡 안에서는 안 돼요.</b> 오른쪽 아래 <b>⋯</b> → <b>'다른 브라우저로 열기'</b>를 먼저 눌러주세요.</p>` : ''}
      <p><b>${kakao ? '②' : '①'} 아래 [앱 화면 열기]</b>를 누르고</p>
      <p><b>${kakao ? '③' : '②'} ${ios ? '사파리 아래 공유 버튼(⬆) → [홈 화면에 추가]' : '오른쪽 위 ⋮ 메뉴 → [홈 화면에 추가]'}</b></p>
      <p class="muted">처음 한 번만 하면 돼요. 아이콘 이름은 '어닝톡'이에요.</p>
      <button data-a="go" style="background:var(--epc-acc);color:#fff;text-align:center;font-weight:700;margin-top:6px">앱 화면 열기</button><button data-a="x" style="text-align:center">닫기</button></div>`;
    shell().appendChild(d);   // 대화 화면 색(변수) 그대로 쓰게 안쪽에
    d.onclick = e => { e.stopPropagation(); const a = e.target.closest('[data-a]'); if (e.target === d || (a && a.dataset.a === 'x')) return d.remove(); if (a && a.dataset.a === 'go') location.href = u.href; };
  }
  let pushReady = false;   // 서버(v17)에 푸시 키가 있을 때만 [알림 받기] 보여줌
  const pushKey = () => rpc('push_pub', {}).then(k => { pushReady = !!k; return k; }).catch(() => null);
  const pushSave = (sub, ua) => rpc('push_subscribe', {p_token: opt.token, p_sub: sub, p_ua: ua});
  function close(){
    if (APP) { view = 'list'; clearTimeout(pollT); room = null; drawList(); loadHome(); return; }   // 앱 모드: 닫기 = 목록
    const w = document.getElementById('epc'); if (!w) return; view = null; clearTimeout(pollT); room = null;
    w.classList.remove('on'); setTimeout(() => w.remove(), 230);
    try { if (new URLSearchParams(location.search).has('chat')) { const u = new URL(location.href); u.searchParams.delete('chat'); history.replaceState(null, '', u); } } catch(_){}
    loadHome();
  }
  async function open(id){
    css(); const w = shell(); requestAnimationFrame(() => w.classList.add('on'));
    if (!home) await loadHome();
    if (!home || !home.on) { w.innerHTML = `<div class="epc-h"><button class="epc-back" data-close="1">←</button><span class="sp"><b>대화</b></span></div><p class="epc-note" style="text-align:center;margin-top:40px">대화 기능은 곧 열려요.</p>`; return; }
    if (id) return openRoom(id);
    view = 'list'; drawList();
  }

  window.EPChat = {
    init(o){ opt = Object.assign(opt, o || {}); css();
      if (APP) { document.title = '어닝톡'; document.querySelectorAll('link[rel="apple-touch-icon"],link[rel="manifest"],meta[name="apple-mobile-web-app-title"]').forEach(e => e.remove()); const h = document.head, add = (t, a) => { const e = document.createElement(t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); h.appendChild(e); };
        add('meta', {name:'apple-mobile-web-app-capable', content:'yes'}); add('meta', {name:'mobile-web-app-capable', content:'yes'}); add('meta', {name:'apple-mobile-web-app-title', content:'어닝톡'});
        add('link', {rel:'apple-touch-icon', href:'../talk-180.png'}); add('link', {rel:'manifest', href:'../talk-staff.webmanifest'}); document.querySelectorAll('link[rel~="icon"]').forEach(l => l.href = '../talk-192.png'); }
      document.addEventListener('mousedown', e => { if (e.target.closest('.epc-send')) e.preventDefault(); });   // [↑] 눌러도 키보드 유지
      document.addEventListener('touchstart', e => { const b = e.target.closest('.epc-send'); if (b && document.activeElement && document.activeElement.id === 'epc-t') { e.preventDefault(); b.click(); } }, {passive:false}); if (!opt.token && !opt.demo) return;
      if (opt.token && !opt.demo) { pushKey(); K().pushSync(pushKey, pushSave); }   // 알림 허용해 둔 폰이면 조용히 다시 등록
      loadHome().then(() => { const q = new URLSearchParams(location.search).get('chat') || (APP ? 'list' : null); if (q && home && home.on) open(/^\d+$/.test(q) ? +q : null); });
      clearInterval(homeT); homeT = setInterval(() => { if (!document.hidden && view !== 'room') loadHome(); }, 12000);
      // 1130 알림이 오면(서비스워커가 알려줌) 기다리지 않고 바로 새로고침
      K().live(p => { if (document.hidden) return; bump(); if (view === 'room' && room) { if (!p.room || p.room === room.room.id) refreshRoom(); else loadHome(); } else if (view) loadHome(); });
      if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (!e.data || e.data.t !== 'push') return; bump(); view === 'room' ? refreshRoom() : loadHome(); });
      setInterval(here, 3000); document.addEventListener('visibilitychange', () => here(true)); addEventListener('pagehide', () => here(true));
      document.addEventListener('visibilitychange', () => { if (!document.hidden) { view === 'room' ? refreshRoom() : loadHome(); } });
      addEventListener('pageshow', () => { view === 'room' ? refreshRoom() : loadHome(); }); addEventListener('focus', () => { if (view !== 'room') loadHome(); });   // 1208 아이폰 앱 다시 열 때 바로 숫자 맞추기
    },
    open, close,
    // 대표님과 1:1 방 바로 열기 (상태 시트의 [어닝톡으로 문의]) — 대화 꺼져 있거나 방이 없으면 false
    async openDm(){ if (!home) await loadHome(); const r = home && home.on && (home.rooms || []).find(x => x.kind === 'dm'); if (!r) return false; await open(r.id); return true; },
    badge(n){ return n ? `<span class="epc-tabbd">${n > 99 ? '99+' : n}</span>` : ''; },
    get state(){ return {on: !!(home && home.on), unread: home && home.on ? home.rooms.reduce((a, r) => a + (r.unread || 0), 0) : 0}; }
  };
})();
