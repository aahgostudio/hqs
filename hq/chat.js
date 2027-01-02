/* 대화 — 대표 화면 (모든 방 · 원문/수정 이력 · 방 개설·인원·닫기 · 내보내기) */
(function(H){
const {esc} = H;
const ICON = {dm:'👤', all:'📣', team:'👥', site:'📍', custom:'💬', cust:'📍'};
const ordOf = () => ((((H.S.settings||{}).chat_icons)||{})._order) || [];
// 현장 방 상태: 작업 끝 = 빨강, 작업 날(오늘 이후 아님)·진행 중 = 초록
const jst = r => !r.job_id && !r.job_date ? '' : r.job_done ? ' jdone' : (r.job_date && r.job_date <= new Date(Date.now() + 9*36e5).toISOString().slice(0,10)) ? ' jon' : '';
// 현장: 오늘 → 다가오는 날(가까운 순) → 지난 날(최근 순)
const isDone = r => !!r.job_done && !r.unread;
const byJobDay = arr => { const t = new Date(Date.now() + 9*36e5).toISOString().slice(0,10); const k = r => { const d = r.job_date || ''; return d === t ? [0, ''] : d > t ? [1, d] : [2, String.fromCharCode(65535) + d]; };
  return arr.slice().sort((a, b) => { const x = k(a), y = k(b); return x[0] - y[0] || (x[0] === 2 ? (b.job_date||'').localeCompare(a.job_date||'') : x[1].localeCompare(y[1])); }); };
const byOrd = arr => { const o = ordOf(); const ix = id => { const i = o.indexOf(id); return i < 0 ? 1e6 : i; }; return arr.map((r, i) => [r, i]).sort((a, b) => ix(a[0].id) - ix(b[0].id) || a[1] - b[1]).map(x => x[0]); };   // 대표가 끌어서 정한 방 순서
const parOf = () => ((((H.S.settings||{}).chat_icons)||{})._parent) || {};
// 하위 방: 윗방 바로 밑으로 모으기 (한 단계만)
const tree = arr => { const P = parOf(), ids = new Set(arr.map(r => r.id)), out = [];
  arr.forEach(r => { const p = P[r.id]; if (p && ids.has(+p) && !P[p]) return; out.push(r);
    arr.filter(k => +P[k.id] === r.id).forEach(k => { k._kid = true; if (!C.fold[r.id]) out.push(k); }); r._kids = arr.filter(k => +P[k.id] === r.id).length; });
  return out; };
const icOf = r => (((H.S.settings||{}).chat_icons||{})[r.id]) || ICON[r.kind];   // 대표가 고른 방 아이콘
const ICON_SETS = [
  ['공지·전체', ['📣','📢','🔔','📌','⭐','🌟','✨','🎉','🙌','👏','💪','🔥']],
  ['클린·현장', ['🧹','🧽','🧼','🧴','🪣','🫧','✨','🚿','🛁','🪟','🧺','🗑️','♻️','🧯','🪜','🔧','🛠️','🔨','🪛','🧰','🏗️','🚧','🚚','🚐']],
  ['부동산·건물', ['🏠','🏡','🏢','🏬','🏪','🏫','🏨','🏘️','🏙️','🔑','🗝️','🚪','📐','📏','🧾','📝','✍️','🤝']],
  ['팀·사람', ['👥','👔','👷','🧑‍💼','🧑‍🔧','🧑‍🏫','👨‍👩‍👧','💁','🙋','🤗','😊','😎']],
  ['일정·업무', ['📅','🗓️','⏰','📋','📎','💼','📷','📸','📦','💬','💡','📊','💰','💳','🧮','🎯']],
  ['자연·기분', ['🌱','🌿','🍀','🌸','🌼','🌻','☀️','🌙','🌈','☕','🍙','🎈']]
];
const KIND = {all:'전체', team:'팀', site:'현장', dm:'1:1', custom:'대표가 만든 방', cust:'고객님 방 (고객도 봄)'};
const URL_ = (window.EP_CONFIG||{}).SUPABASE_URL;
const pub = p => `${URL_}/storage/v1/object/public/chat/${p}`;
const C = {fold: {}, home:null, cur:null, room:null, msgs:[], unread:{}, t:null, q:'', showClosed:false, showDone:false};
const tm = iso => { const d = new Date(iso); return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
const dt = iso => { const d = new Date(iso); return `${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()} ${tm(iso)}`; };
const day = iso => { const d = new Date(iso); return `${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`; };
const K = window.EPKit;
try { localStorage.setItem('ep_k', 'hq'); } catch(_){}   // 카톡 채널 [대화하기](/go) → 이 폰은 HQ 대화로 바로 열기
// 멘션 목록·글씨용: 방 인원 (+ 관리자 화면이면 대표)
const memList = () => { const R = (C.room && C.room.room) || {}; const a = (R.members||[]).map(x => ({name: x.name, sub: [x.role, x.team_name].filter(Boolean).join(' / ')}));
  if (!OWN()) a.unshift({name:'대표', sub:'대표 / 어닝플레이스', av:'대표', dark:true}); return a; };
const memNames = () => [...memList().map(x => x.name), '대표'];
const short = iso => { const d = new Date(iso), t = new Date(); return d.toDateString() === t.toDateString() ? tm(iso) : `${d.getMonth()+1}/${d.getDate()}`; };
const OWN = () => !!H.S.owner;
const rpc = async (fn, args) => { const {data, error} = await H.sb.rpc(fn, args || {}); if (error) throw error; return data; };

const pushKey = () => rpc('push_pub').catch(() => null);
const pushSave = (sub, ua) => rpc(OWN() ? 'push_subscribe_boss' : 'push_subscribe_mgr', {p_sub: sub, p_ua: ua});   // 1223 소장님 등 관리자 폰 알림도
let pushSynced = false;
async function loadHome(){ if (!pushSynced) { pushSynced = true; K.pushSync(pushKey, pushSave); }   // 대표 폰: 알림 허용해 뒀으면 조용히 다시 등록
  try { C.pushWho = new Set(await rpc('push_who') || []); C.pushReady = true; } catch(_) { C.pushWho = C.pushWho || new Set(); }   // 📲 푸시로 받는 직원
  if (OWN() && !C.muteLoaded) { C.muteLoaded = true; try { C.mute = new Set(await rpc('chat_mute_list_boss') || []); C.muteErr = false; } catch(_) { C.mute = new Set(); C.muteErr = true; } }   // 1205m 🔕
  C.home = await rpc('chat_admin_home'); H.S.chatUnread = C.home.rooms.reduce((a,r) => a + (r.closed ? 0 : r.unread||0), 0); K.badge(H.S.chatUnread); }   // 홈 화면 아이콘 숫자

// 1:1 방은 최신 대화가 맨 위로 (대화 없는 방은 아래, 원래 순서대로)
const recent = arr => arr.map((r, i) => [r, i]).sort((x, y) => { const a = x[0].last ? x[0].last.at : '', b = y[0].last ? y[0].last.at : '';
  return a === b ? x[1] - y[1] : (a < b ? 1 : -1); }).map(x => x[0]);
function listHtml(){
  const rs = (C.home && C.home.rooms) || [], q = C.q.trim();
  const vis = rs.filter(r => (OWN() || (r.mgr && !r.closed && r.live)) && (C.showClosed ? r.closed : !r.closed) && (r.kind !== 'site' || r.live || r.count || C.showClosed) && (r.kind !== 'site' || r.count || !rs.some(x => x.kind === 'cust' && x.job_id === r.job_id)) && (!q || r.title.includes(q)));
  const grp = [['현장', r => ['cust','site'].includes(r.kind)], ['함께하는 방', r => ['all','team','custom'].includes(r.kind)], ['1:1', r => r.kind === 'dm']];
  const dnd = OWN() && !C.showClosed;
  const row = r => `<button class="ch-row ${C.cur===r.id?'on':''}${r._kid?' ch-kid':''}" data-kid="${r._kid?1:0}" data-kids="${r._kids||0}" data-a="chOpen" data-id="${r.id}" ${dnd&&r.kind!=='dm'?`draggable="true" data-sec="${['all','team','custom'].includes(r.kind)?'g':r.kind}"`:''}><span class="ch-ic${OWN()&&r.mgr&&!H.S.needV6?' mgr':''}${jst(r)}" ${OWN()&&r.mgr&&!H.S.needV6?'title="관리자(HQS)도 참여하는 방"':''}>${icOf(r)}</span>
    <span class="t"><b>${esc(r.title)}${C.mute&&C.mute.has(r.id)?' <i class="ch-mu" title="알림 꺼짐">🔕</i>':''}${r.kind==='dm'&&C.pushWho&&C.pushWho.has(r.staff_id)?' <small title="어닝톡 푸시로 받아요">📲</small>':''}${r.keep?' 📌':''}${r.left_at?' <small class="ch-tag">퇴사</small>':''}${r.kind==='site'&&!r.live&&!r.closed?' <small class="ch-tag">직원 목록에서 빠짐</small>':''}</b><small>${r.last?esc(r.last.name+': '+r.last.body):'아직 대화 없음'}</small></span>
    <span class="r">${r.last?short(r.last.at):''}${r.unread?`<i class="ch-bd${C.mute&&C.mute.has(r.id)?' mu':''}">${r.unread}</i>`:''}${r._kids?`<i class="ch-fold" data-fold="${r.id}" title="하위 방 접기/펴기">${C.fold[r.id]?'▸':'▾'} ${r._kids}</i>`:''}</span></button>`;
  const nClosed = rs.filter(r => r.closed).length;
  // 작업 끝난 현장은 맨 아래 '작업 끝' 묶음으로 (고객님·직원 새 글이 있으면 위에 그대로 — 놓치지 않게)
  const dn = vis.filter(r => ['cust','site'].includes(r.kind) && isDone(r)).sort((a, b) => (b.job_date||'').localeCompare(a.job_date||''));
  // 다가오는 현장(모레 이후)은 접어둠 — 새 글·안 읽은 글이 있으면 위에 그대로
  const tmr = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })();
  const isLater = r => ['cust','site'].includes(r.kind) && !isDone(r) && r.job_date && r.job_date > tmr && !r.unread && !r.last;
  const lt = vis.filter(isLater).sort((a, b) => (a.job_date||'').localeCompare(b.job_date||''));
  const due = !OWN() ? [] : rs.filter(r => r.kind === 'dm' && r.left_at && !r.keep && (Date.now() - new Date(r.left_at)) > 365*864e5);
  const dueHtml = due.map(r => `<div class="ch-due">⏳ <b>${esc(r.title)}</b> 퇴사 1년 지남 · 1:1 대화 ${r.count}건<span><button class="btn sm" data-a="chKeepId" data-id="${r.id}">장기 보관</button><button class="btn sm ghost" data-a="chPurge" data-id="${r.id}">정리</button></span></div>`).join('');
  return `${C.pushReady && K.needPush() ? '<button class="ch-due" data-a="chPushOk" style="width:100%;border:1px solid #FCD34D;cursor:pointer;text-align:left">🔔 <b>알림 받기</b> · 눌러서 [허용] 한 번 · 앱을 닫아도 새 메시지가 바로 와요</button>' : ''}${K.needBadgeOk() && !(OWN() && C.pushReady && K.needPush()) ? '<button class="ch-due" data-a="chBadgeOk" style="width:100%;border:1px solid #FCD34D;cursor:pointer;text-align:left">🔔 <b>아이콘에 안 읽은 숫자 보이기</b> · 눌러서 [허용] 한 번</button>' : ''}${dueHtml}<div class="ch-lh"><input class="inp" placeholder="방 이름 찾기" value="${esc(C.q)}" data-chq="1">${OWN()?'<button class="btn sm" data-a="chNew">＋ 새 방</button>':''}</div>${OWN()?'':'<p class="note" style="margin:2px 4px 6px">관리자 참여 방만 보여요 · 방 만들기·닫기는 대표님만</p>'}
    ${C.showClosed ? `<div class="ch-sec">보관함 (닫은 방) <button class="link" data-a="chClosed">← 돌아가기</button></div>${vis.map(row).join('') || '<p class="note" style="padding:10px">닫은 방이 없어요</p>'}`
      : grp.map(([l, f]) => { const a = l === '1:1' ? recent(vis.filter(f)) : l === '현장' ? byJobDay(vis.filter(f).filter(r => !isDone(r) && !isLater(r))) : tree(byOrd(vis.filter(f)).map(r => (delete r._kid, delete r._kids, r))); return a.length ? `<div class="ch-sec">${l} <span>${a.length}</span></div>${a.map(row).join('')}` : ''; }).join('')
        + (lt.length ? `<button class="ch-closed" data-a="chLater" style="margin-top:14px">📅 다가오는 현장 ${lt.length}개 (모레부터) ${C.showLater ? '▴ 접기' : '▾ 보기'}</button>${C.showLater ? lt.map(row).join('') : ''}` : '')
        + (dn.length ? `<button class="ch-closed" data-a="chDone" style="margin-top:14px">✅ 작업 끝난 현장 ${dn.length}개 ${C.showDone ? '▴ 접기' : '▾ 보기'}</button>${C.showDone ? dn.map(row).join('') : ''}` : '')
        + (OWN() ? `<button class="ch-closed" data-a="chClosed">🗄 보관함 · 닫은 방 ${nClosed}개</button>` : '')
        + `<p class="note" style="text-align:center;font-size:11px;opacity:.5;margin:10px 0 4px">버전 ${esc(window.EP_VER || '')}</p>`}`;
}

function roomHtml(){
  if (!C.room) return `<div class="ch-empty"><div style="font-size:40px">💬</div><b>왼쪽에서 방을 고르세요</b><p class="note">대화·사진은 3년 보관 · 직원이 수정·삭제해도 원문이 여기 남아요</p></div>`;
  const r = C.home.rooms.find(x => x.id === C.cur) || {}, R = C.room.room;
  let last = '', out = ''; const names = memNames(); const sec = OWN() && C.room.room.kind === 'dm';   // 1:1 방: 계좌·통장 옮기기 버튼
  const GM = K.group(C.msgs, m => m.mine ? '\u0000me' : m.name), cUp = R.kind === 'cust' ? K.seenUpto(GM, C.seen) : 0;   // 고객님이 여기까지 읽음
  const wk = x => x && (x.mine ? '\u0000me' : x.name);
  GM.forEach((m, gi) => {   // 연달아 보낸 사진은 한 묶음
    const pv = GM[gi-1], nx = GM[gi+1];
    const cont = pv && wk(pv) === wk(m) && day(pv.at) === day(m.at) && new Date(m.at) - new Date(pv.at) < 180000;   // 연달아 보낸 글: 이름·사진 생략
    const tail = !(nx && wk(nx) === wk(m) && day(nx.at) === day(m.at) && tm(nx.at) === tm(m.at));                 // 같은 분의 마지막 글에만 시간
    if (new Date(m.at).toDateString() !== last) { last = new Date(m.at).toDateString(); out += K.day(day(m.at)); }
    if (C.mark != null && (m.ids || [m.id]).includes(C.mark)) out += K.READ;
    const u = Math.max(...(m.ids || [m.id]).map(id => C.unread[id] || 0));
    const hist = (m.history||[]).length ? `<details class="ch-hist"><summary>${m.deleted?'삭제됨':'수정됨'} · 이력 ${(m.history||[]).length}</summary>${m.history.map(h => `<div>${dt(h.at)} ${h.act==='delete'?'삭제 전':'수정 전'}: ${esc(h.body||'')}${h.photo?' [사진]':''}</div>`).join('')}</details>` : '';
    out += `<div class="ch-m ${m.mine?'mine':''}${cont?' cont':''}">${m.mine?'':`<span class="ch-av">${m.avatar?`<img src="${esc(URL_+'/storage/v1/object/public/avatars/'+m.avatar)}" alt="">`:esc(H.two ? H.two(m.name) : m.name.slice(-2))}</span>`}
      <div class="ch-col">${m.mine||cont?'':`<span class="ch-nm">${esc(m.name)}</span>`}
      <div class="ch-line"><div class="ch-b ${m.deleted?'del':''}" data-mid="${m.id}"${m.photos?' style="padding:3px"':''}>${m.reply?K.quote(m.reply):''}${m.photos?K.grid(m.photos, pub, {sec: sec && !m.mine}):m.photo?(K.isDoc(m.photo)?K.docCard(pub(m.photo), m.body):isVid(m.photo)?`<video src="${esc(pub(m.photo))}" controls playsinline preload="none"></video>`:`<a href="${esc(pub(m.photo))}" target="_blank" rel="noopener" data-view="${esc(pub(m.photo))}" data-dl="${esc(pub(m.photo))}?download=">${K.timg(pub(m.photo))}</a>`):''}${m.body&&!(m.photo&&K.isDoc(m.photo))?`<div>${K.text(m.body, names, OWN()?'대표':'')}</div>`:''}</div>
      <span class="ch-meta">${cUp && m.id === cUp ? K.SEEN_TAG + ' ' : ''}${u?(H.S.owner && typeof m.id === 'number' ? `<i class="ch-u" data-a="chReaders" data-id="${Math.max(...(m.ids || [m.id]))}" title="누가 읽었는지">${u}</i>` : `<i>${u}</i>`):''}${tail?`<span>${tm(m.at)}</span>`:''}${typeof m.id === 'number' && !m.deleted && !m.photos ? `<button type="button" class="ch-rp" data-a="chReply" data-id="${m.id}" title="답장">↩︎</button>` : ''}${sec && !m.mine && !m.deleted && !m.photos && typeof m.id === 'number' ? `<button type="button" class="ch-sec" data-a="chSecure" data-id="${m.id}" title="계좌·통장 → 인사카드로 옮기고 대화에서 지우기">🔒</button>` : ''}</span></div>${typeof m.id === 'number' ? K.reacts(m) : ''}${hist}</div></div>`;
  });
  const mem = (R.members||[]).map(x => x.name).join(' · ');
  return `<div class="ch-rh"><button class="ch-back" data-a="chBack" aria-label="목록으로">←</button><div class="ch-tt" style="min-width:0;flex:1 1 380px"><b>${icOf(R)} ${esc(R.title)}${C.mute&&C.mute.has(R.id)?' <i class="ch-mu">🔕</i>':''}</b> <span class="note">${KIND[R.kind]} · ${(R.members||[]).length}명</span><div class="note ch-mem">${esc(mem || '인원 없음')}</div>${R.kind === 'cust' && C.seen ? `<div data-a="chLive" role="button" title="고객님 방 링크·안내 멘트" style="margin-top:4px;border-radius:8px;overflow:hidden;cursor:pointer">${K.seenLine(C.seen)}</div>` : ''}</div>
      <button class="ch-more" data-a="chMore" aria-label="방 설정">⋯</button><div class="ch-ra">${OWN() ? `${R.kind==='custom'?'<button class="btn sm ghost" data-a="chEdit">이름·인원</button>':(R.kind!=='dm'?'<button class="btn sm ghost" data-a="chGuest">👥 인원</button>':'')+'<button class="btn sm ghost" data-a="chRename">✏️ 이름</button>'}<button class="btn sm ghost" data-a="chIcon">🙂 아이콘</button><button class="btn sm ${C.mute&&C.mute.has(R.id)?'ch-muted':'ghost'}" data-a="chMute" title="${C.muteErr?'SQL(update_chat_mute.sql)이 아직 없어요':''}">${C.mute&&C.mute.has(R.id)?'🔕 알림 꺼짐 · 켜기':'🔔 알림 켜짐 · 끄기'}</button>
        ${H.S.needV6?'':`<button class="btn sm ghost" data-a="chMgr" title="관리자(HQS)도 이 방을 보고 대화">${r.mgr?'👥 관리자 참여 중':'👥 관리자 빼고'}</button>`}
        <button class="btn sm ghost" data-a="chKeep" title="기간이 지나도 정리하지 않아요">${r.keep?'📌 고정 해제':'📌 보관 고정'}</button>
        <button class="btn sm ghost" data-a="chExport">내보내기(PDF)</button>
        <button class="btn sm ghost" data-a="chClose">${r.closed?'다시 열기':'방 닫기'}</button>` : '<span class="note">관리자로 참여 중</span>'}</div></div>
    ${r.job_id && ['cust','site'].includes(R.kind) && !r.closed ? (r.job_done
      ? `<div style="margin:8px 10px 0;background:#DCFCE7;color:#065F46;border-radius:12px;padding:9px 12px;font-size:13px;font-weight:700;text-align:center">✅ 작업 끝 · ${tm(r.job_done)}</div>`
      : `<button data-a="chWorkDone" style="display:block;width:calc(100% - 20px);margin:8px 10px 0;border:0;border-radius:14px;background:#059669;color:#fff;padding:12px;font:inherit;font-weight:800;font-size:15px;cursor:pointer">✅ 작업 끝 누르기</button>`) : ''}
    ${K.pinBar && C.pin ? K.pinBar(C.pin, true) : ''}<div class="ch-msgs" id="chMsgs">${out || '<p class="note" style="text-align:center;margin-top:40px">아직 대화가 없어요</p>'}</div>
    ${r.closed ? '<div class="ch-in note" style="justify-content:center">닫은 방이에요 · 직원 화면엔 안 보여요</div>' :
    K.bar({id:'chT', ph:`메시지를 입력해보세요.${matchMedia('(pointer:fine)').matches ? ' (Enter 전송 · Shift+Enter 줄바꿈)' : ''}`,
      extra: ''})}`;
}

// 방 순서: PC에서 끌어다 놓기 (같은 묶음 안에서만)
function bindDnd(L){
  if (L._dnd) return; L._dnd = true; let src = null;
  L.addEventListener('dragstart', e => { const b = e.target.closest('.ch-row[draggable]'); if (!b) return; src = b; b.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', b.dataset.id); } catch(_){} });
  L.addEventListener('dragend', () => { if (src) src.classList.remove('drag'); src = null; L.querySelectorAll('.ch-row.over').forEach(x => x.classList.remove('over')); });
  const zone = (t, e) => { const r = t.getBoundingClientRect(), y = (e.clientY - r.top) / r.height;
    const nest = y > .28 && y < .72 && t.dataset.sec === 'g' && t.dataset.kid !== '1' && src.dataset.kids === '0';
    return nest ? 'in' : (y < .5 ? 'up' : 'down'); };
  const clear = () => L.querySelectorAll('.ch-row.over,.ch-row.over-dn,.ch-row.into').forEach(x => x.classList.remove('over','over-dn','into'));
  L.addEventListener('dragover', e => { const t = e.target.closest('.ch-row[draggable]'); if (!src || !t || t === src || t.dataset.sec !== src.dataset.sec) return; e.preventDefault();
    clear(); const z = zone(t, e); t.classList.add(z === 'in' ? 'into' : z === 'up' ? 'over' : 'over-dn'); });
  L.addEventListener('click', e => { const f = e.target.closest('[data-fold]'); if (!f) return; e.stopPropagation(); e.preventDefault(); const id = +f.dataset.fold; C.fold[id] = !C.fold[id]; paint(true); }, true);
  L.addEventListener('drop', async e => { const t = e.target.closest('.ch-row[draggable]'); if (!src || !t || t === src || t.dataset.sec !== src.dataset.sec) return; e.preventDefault();
    const z = zone(t, e); clear();
    const m = Object.assign({}, (H.S.settings||{}).chat_icons || {}), P = Object.assign({}, m._parent || {}), sid = +src.dataset.id, tid = +t.dataset.id;
    if (z === 'in') { P[sid] = tid; t.parentNode.insertBefore(src, t.nextSibling); }
    else { t.parentNode.insertBefore(src, z === 'down' ? t.nextSibling : t);
      if (t.dataset.kid === '1' && src.dataset.kids === '0') P[sid] = P[tid]; else delete P[sid]; }
    m._order = [...L.querySelectorAll('.ch-row[draggable]')].map(x => +x.dataset.id); m._parent = P;
    try { await H.q(H.sb.from('settings').upsert({key:'chat_icons', value:m})); H.S.settings.chat_icons = m;
      H.toast(z === 'in' ? '하위 방으로 넣었어요' : P[sid] ? '순서를 바꿨어요' : '방 순서를 바꿨어요 · 직원 화면도 이 순서예요'); } catch(err){ H.fail(err); }
    paint(true); });
}

// 메시지 목록을 통째로 다시 그리지 않고 바뀐 줄만 교체 → 4초마다 사진이 다시 불러와지며 화면이 튀던 문제
function morph(oM, nM){
  // 1108: 사진은 thumb.js가 그린 뒤 주소를 바꿔서 outerHTML로 비교하면 매번 '다름' → 다시 그리며 깜빡임(잔상)
  //       그래서 처음 그릴 때의 글(_k)로 비교
  const key = el => el._k || el.outerHTML;
  const pool = new Map(); [...oM.children].forEach(el => { const k = key(el); (pool.get(k) || pool.set(k, []).get(k)).push(el); });
  let same = oM.children.length === nM.children.length;
  const next = [...nM.children].map((el, i) => { const k = el.outerHTML; el._k = k; const a = pool.get(k); const o = a && a.length ? a.shift() : el; if (o !== oM.children[i]) same = false; return o; });
  if (same) return;
  const atB = oM.scrollHeight - oM.scrollTop - oM.clientHeight < 80, fromB = oM.scrollHeight - oM.scrollTop;
  oM.replaceChildren(...next);
  if (atB) oM.scrollTop = oM.scrollHeight; else oM.scrollTop = oM.scrollHeight - fromB;
}
function paint(keep){
  const L = document.getElementById('chList'), R = document.getElementById('chRoom'); if (!L || !R) return;
  L.innerHTML = listHtml(); bindDnd(L);
  here();
  const W = L.parentElement; if (W) W.classList.toggle('inroom', !!C.cur); document.body.classList.toggle('chroom', !!C.cur);   // 폰: 방 열면 목록 숨기고 방만 꽉 차게
  const box0 = document.getElementById('chMsgs'), atB = !box0 || box0.scrollHeight - box0.scrollTop - box0.clientHeight < 80, top = box0 ? box0.scrollTop : 0;
  // 입력칸은 그대로 두고 나머지만 다시 그림 (폰에서 글 쓰는 중에 키보드가 닫히지 않게)
  const oldIn = R.querySelector('.kit-bar'), same = oldIn && R.dataset.room === String(C.cur);
  const tmp = document.createElement('div'); tmp.innerHTML = roomHtml();
  const newIn = tmp.querySelector('.kit-bar');
  const oRh = R.querySelector('.ch-rh'), nRh = tmp.querySelector('.ch-rh'), oM = R.querySelector('#chMsgs'), nM = tmp.querySelector('#chMsgs');
  if (same && newIn && oldIn.querySelector('#chT') && newIn.querySelector('#chT') && oRh && nRh && oM && nM) {
    // 입력칸은 건드리지 않고(움직이기만 해도 키보드가 닫힘) 위쪽 줄과 메시지만 바꿈
    if (oRh.classList.contains('open')) nRh.classList.add('open'); oRh.replaceWith(nRh); morph(oM, nM); const oP = R.querySelector('.kit-pin'), nP = tmp.querySelector('.kit-pin'); if (oP) oP.remove(); if (nP) R.querySelector('#chMsgs').before(nP);
  } else { if (nM) [...nM.children].forEach(el => el._k = el.outerHTML); R.replaceChildren(...tmp.childNodes); }
  R.dataset.room = String(C.cur);
  const box = document.getElementById('chMsgs'); if (box) box.scrollTop = keep && !atB ? top : box.scrollHeight;
  // 사진·동영상은 늦게 불러와져서 높이가 바뀜 → 맨 아래 보고 있었으면 다시 맨 아래로
  if (box && !box._media) { box._media = true; const fix = () => { if (box._nearB !== false) box.scrollTop = box.scrollHeight; };
    box.addEventListener('scroll', () => { box._nearB = box.scrollHeight - box.scrollTop - box.clientHeight < 120; });
    box.addEventListener('load', fix, true); box.addEventListener('loadedmetadata', fix, true); }
  // 폰: 말풍선을 옆으로 밀면 답장 (카톡처럼)
  if (box && !box._swipe) { box._swipe = true; let sx = 0, sy = 0, el = null;
    let lp = null; const lpStop = () => { clearTimeout(lp); lp = null; };
    box.addEventListener('touchstart', e => { el = e.target.closest('.ch-b[data-mid]'); if (!el) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      const mid = el.dataset.mid; lpStop(); if (/^\d+$/.test(mid) && !e.target.closest('a,video,button')) lp = setTimeout(() => { lp = null; box._busy = Date.now(); if (el) { el.style.transform = ''; el = null; } if (navigator.vibrate) navigator.vibrate(15); H.ACT.chMsgMenu({dataset:{id: mid}}); }, 480); }, {passive:true});
    // 1104b: 그냥 한 번 눌러도 메뉴 (사진·영상·링크·버튼 빼고)
    box.addEventListener('click', e => { const b = e.target.closest('.ch-b[data-mid]'); if (!b || !/^\d+$/.test(b.dataset.mid) || e.target.closest('a,video,img,button,details,summary')) return;
      if (Date.now() - (box._busy || 0) < 600) return; H.ACT.chMsgMenu({dataset:{id: b.dataset.mid}}); });
    box.addEventListener('contextmenu', e => { const b = e.target.closest('.ch-b[data-mid]'); if (!b || !/^\d+$/.test(b.dataset.mid) || e.target.closest('a,video')) return; e.preventDefault(); H.ACT.chMsgMenu({dataset:{id: b.dataset.mid}}); });
    box.addEventListener('touchmove', e => { if (!el) return; const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy; if (Math.abs(dx) > 8 || Math.abs(dy) > 8) lpStop();
      if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) { el.style.transform = ''; el = null; return; } if (Math.abs(dx) > 8) el.style.transform = `translateX(${Math.max(-70, Math.min(70, dx))}px)`; }, {passive:true});
    box.addEventListener('touchcancel', () => { lpStop(); if (el) { el.style.transform = ''; el = null; } }, {passive:true});
    box.addEventListener('touchend', e => { lpStop(); if (!el) return; const dx = (e.changedTouches[0] || {}).clientX - sx; const b = el; el = null;
      b.style.transition = 'transform .18s'; b.style.transform = ''; setTimeout(() => { b.style.transition = ''; }, 200);
      if (Math.abs(dx) > 45 && b.dataset.mid && /^\d+$/.test(b.dataset.mid)) { box._busy = Date.now(); if (navigator.vibrate) navigator.vibrate(10); H.ACT.chReply({dataset:{id: b.dataset.mid}}); } }, {passive:true}); }
  // 입력줄: 카카오워크식 (PC는 Enter 전송 · 폰은 [↑]로 전송) · @멘션 · 이모지
  syncReply();
  K.drop(R, fs => sendMany(fs));   // PC: 끌어다 놓기 · 붙여넣기
  K.attach(R.querySelector('.kit-bar'), {members: memList, onSend: () => H.ACT.chSend(),
    onMedia: k => pickMedia(fs => sendMany(fs), k === 'album' ? 'alb' : null)});
  const q = L.querySelector('[data-chq]'); if (q) q.oninput = () => { C.q = q.value; const pos = q.selectionStart; L.innerHTML = listHtml(); const q2 = L.querySelector('[data-chq]'); q2.focus(); q2.setSelectionRange(pos,pos); q2.oninput = q.oninput; };
  const tg = document.getElementById('chOnTg'); if (tg) tg.checked = !!(C.home && C.home.on);
}


// 답장(댓글) 줄: 입력칸 바로 위 (입력칸은 그대로 둠)
function syncReply(){
  const bar = document.querySelector('#chRoom .kit-bar'); let el = document.getElementById('chRp');
  if (!C.reply || !bar) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'chRp'; bar.parentNode.insertBefore(el, bar); }
  el.innerHTML = K.replyBar(C.reply); el.querySelector('[data-kitrpx]').onclick = () => { C.reply = null; syncReply(); };
}
H.ACT.chReply = el => { const m = C.msgs.find(x => x.id === +el.dataset.id); if (!m) return;
  C.reply = {id: m.id, name: m.mine ? '나' : m.name, body: m.body, photo: m.photo}; syncReply(); const t = document.getElementById('chT'); if (t) t.focus(); };
async function openRoom(id){ C.reply = null;
  const rr = C.home && C.home.rooms.find(x => x.id === id); if (!OWN() && rr && !(rr.mgr && !rr.closed && rr.live)) { C.cur = null; C.room = null; return paint(); }
  const was = rr ? rr.unread || 0 : 0;
  C.cur = id; C.seen = null; C.cache = C.cache || {};
  const cc = C.cache[id];   // 한 번 연 방은 바로 보여주고 뒤에서 새로 받음
  if (cc) { C.pin = null; C.room = cc.room; C.msgs = cc.msgs.slice(); C.unread = Object.assign({}, cc.unread); C.mark = null; paint(); K.jump(document.getElementById('chMsgs')); }
  const d0 = await rpc('chat_admin_load', {p_room: id, p_after: 0, p_before: null, p_limit: 300});
  if (C.cur !== id) return;
  C.room = d0; C.msgs = d0.msgs; C.unread = d0.unread || {}; C.cache[id] = {room: d0, msgs: d0.msgs, unread: C.unread};
  C.mark = K.firstUnread(C.msgs, was);   // '여기까지 읽으셨습니다' — 이 방에 있는 동안 유지
  const r = C.home.rooms.find(x => x.id === id); if (r) r.unread = 0;
  C.pin = null; loadPin();
  paint(); K.jump(document.getElementById('chMsgs')); poll();
  if (C.room.room.kind === 'cust') custSeen().then(() => paint(true));
}
// 👀 고객님이 링크를 봤는지 (SQL v26 전이면 조용히 건너뜀)
async function custSeen(){
  if (!C.cur || !C.room || C.room.room.kind !== 'cust' || H.S.needV26) return;
  try { const id = C.cur, s = await rpc('chat_admin_cust_seen', {p_room: id}); if (id === C.cur) C.seen = s; } catch(_){}
}
async function tick(){
  if (H.cur() !== 'chat' || document.hidden) return;
  try {
    if (C.cur) { const id0 = C.cur, real = C.msgs.filter(m => typeof m.id === 'number'), last = real.length ? real[real.length-1].id : 0;
      const d = await rpc('chat_admin_load', {p_room: C.cur, p_after: last, p_before: null, p_limit: 300});
      if (id0 !== C.cur) return;   // 1109: 기다리는 사이 방이 바뀌면 버림
      Object.assign(C.unread, d.unread || {});
      // 1109: 새로고침이 두 번 겹치면 같은 글이 두 번 붙던 것 → 이미 있는 글은 빼고, 보내는 중(tmp) 말풍선보다 위에
      const have = new Set(C.msgs.map(m => m.id)); d.msgs = d.msgs.filter(m => !have.has(m.id));
      if (d.msgs.length) { const tmps = C.msgs.filter(m => typeof m.id !== 'number'); C.msgs = C.msgs.filter(m => typeof m.id === 'number').concat(d.msgs, tmps); }
      if (C.cache && C.room) C.cache[C.cur] = {room: C.room, msgs: C.msgs.filter(m => typeof m.id === 'number'), unread: C.unread};
      if (d.msgs.length || Object.keys(d.unread || {}).length) paint(true);   // 새 글은 바로 (목록 기다리지 않음)
      if ((C.tk = (C.tk || 0) + 1) % 3 === 0) await custSeen(); }
    // 대화 목록은 무거워서 방 안에 있을 땐 15초마다만
    if (!C.cur || (C.hk = (C.hk || 0) + 1) % 5 === 0) { await loadHome(); paint(true); }
  } catch(_){}
}
// 1124: 속도 — 글이 오가는 1분 동안만 3초마다, 조용하면 10초마다
C.act = Date.now();
function poll(){ clearTimeout(C.t); C.act = Date.now();
  const go = async () => { const before = (C.msgs || []).length; await tick(); if ((C.msgs || []).length !== before) C.act = Date.now();
    if (H.cur() === 'chat') C.t = setTimeout(go, !C.cur ? 15000 : Date.now() - C.act < 60000 ? 3000 : 5000); };   // 목록만 볼 땐 15초마다
  C.t = setTimeout(go, 3000); }
document.addEventListener('input', e => { if (e.target && e.target.id === 'chT') C.act = Date.now(); });
if (window.EPKit && EPKit.live) EPKit.live(() => { if (document.hidden) return; if (H.cur() === 'chat') { C.act = Date.now(); C.hk = 4; tick(); } });   // 1130 실시간: 새 글 오면 바로
document.addEventListener('visibilitychange', () => { if (!document.hidden) C.act = Date.now(); });
// 지금 이 방 보고 있음 → 서버에 알려서 이 방 새 글은 어닝톡 알림 안 보냄 (SQL v18) · 방 나가거나 화면 내리면 바로 해제
let hereR, hereT = 0;
function here(force){
  const r = H.cur() === 'chat' && !document.hidden && C.cur ? C.cur : null;
  if (!force && r === hereR && (r === null || Date.now() - hereT < 15000)) return; hereR = r; hereT = Date.now();
  H.sb.rpc('chat_here_boss', {p_room: r}).then(() => {}, () => {});
}
setInterval(here, 3000); document.addEventListener('visibilitychange', () => here(true)); addEventListener('pagehide', () => here(true));

const isVid = p => /\.(mov|mp4|m4v|webm|3gp)$/i.test(p || '');
const extOf = f => { const n = ((f.name || '').split('.').pop() || '').toLowerCase(); if (/^(jpe?g|png|webp|heic|heif|mov|mp4|m4v|webm|3gp)$/.test(n)) return n.replace('jpeg','jpg'); const t = (f.type || '').split('/')[1] || 'jpg'; return t === 'quicktime' ? 'mov' : t.replace('jpeg','jpg'); };

// 📷 누르면: 사진 찍기 / 동영상 찍기 / 앨범 — 폰 기본 선택창(카메라 2개+파일)보다 단순하게
function pickMedia(onFiles, direct){
  const old = document.getElementById('mpick'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'mpick';
  d.innerHTML = `<style>#mpick{position:fixed;inset:0;z-index:300;background:rgba(15,23,42,.45);display:flex;align-items:flex-end;justify-content:center}
#mpick .sh{width:100%;max-width:480px;background:#fff;color:#141A2A;border-radius:22px 22px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(3,1fr);gap:10px;font-family:inherit}
#mpick .sh button{border:0;background:#F4F6FA;border-radius:18px;padding:18px 6px;font:inherit;font-size:14px;font-weight:700;color:inherit;display:flex;flex-direction:column;align-items:center;gap:8px;cursor:pointer}
#mpick .sh button i{font-style:normal;display:grid;place-items:center;width:52px;height:52px;border-radius:16px;background:#fff;color:#334155}
#mpick .sh .x{grid-column:1/-1;background:none;padding:12px;color:#6B7385;font-weight:600}</style>
<div class="sh"><button data-pk="cam"><i><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></svg></i>사진 찍기</button><button data-pk="vid"><i><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/></svg></i>동영상 찍기</button><button data-pk="alb"><i><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 9"/></svg></i>앨범</button><button class="x" data-pk="x">취소</button></div>`;
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-pk]'); if (!b && e.target !== d) return;
    const k = b ? b.dataset.pk : 'x'; d.remove(); if (k === 'x') return;
    const i = document.createElement('input'); i.type = 'file'; i.style.display = 'none';
    if (k === 'cam') { i.accept = 'image/*'; i.setAttribute('capture', 'environment'); }
    else if (k === 'vid') { i.accept = 'video/*'; i.setAttribute('capture', 'environment'); }
    else if (/Android/i.test(navigator.userAgent)) { i.accept = '.jpg,.jpeg,.png,.webp,.heic,.mp4,.mov,.3gp,.webm'; }   // 갤럭시: 카메라 선택창 건너뛰고 바로 사진·파일 고르기로
    else { i.accept = 'image/*,video/*'; i.multiple = true; }   // 갤럭시(카톡 안)는 여러 장 선택이면 창이 안 열려서 한 장씩
    i.onchange = () => { const fs = [...(i.files || [])]; i.remove(); if (fs.length) onFiles(fs); };
    document.body.appendChild(i); i.click();
  });
  if (direct) { const b = d.querySelector(`[data-pk="${direct}"]`); document.body.appendChild(d); return b.click(); }   // [사진] 버튼: 바로 앨범
  document.body.appendChild(d);
}
H.ACT.chMedia = () => pickMedia(fs => sendMany(fs));
// 1124: 사진 여러 장 — 3장씩 동시에 올리고 고른 순서대로 붙임
async function sendMany(fs){
  const imgs = fs.filter(f => K.kind(f) === 'img'), rest = fs.filter(f => K.kind(f) !== 'img');
  for (const f of rest) await sendPhoto(f);
  if (!imgs.length) return; const rid = C.cur; let done = 0, bad = 0;
  const show = () => H.toast(`📷 사진 올리는 중 ${done}/${imgs.length}…`); show();
  const paths = await K.pool(imgs, 3, async f => { try {
      f = await K.shrink(f); const path = `boss/${rid}/${Date.now()}-${Math.random().toString(36).slice(2,6)}.${extOf(f)}`;
      const {error} = await H.sb.storage.from('chat').upload(path, f, {contentType: f.type || 'image/jpeg', cacheControl: '31536000'}); if (error) throw error;
      K.thumb(f).then(tb => tb && H.sb.storage.from('chat').upload(path + K.T, tb, {contentType: 'image/jpeg', cacheControl: '31536000'})).catch(() => {});
      return path; } catch(_) { bad++; return null; } finally { done++; show(); } });
  for (const path of paths) if (path) { try { await rpc('chat_admin_send', {p_room: rid, p_body: null, p_photo: path}); } catch(_) { bad++; } }
  await tick(); H.toast(bad ? `사진 ${bad}장 실패 · 다시 해주세요` : `사진 ${paths.filter(Boolean).length}장 보냈어요`);
}
async function sendPhoto(f){
  const kd = K.kind(f); if (!kd) return H.toast('사진·동영상·문서(PDF·한글·엑셀·워드·PPT·ZIP)만 보낼 수 있어요');
  if (kd === 'doc') { if (f.size > 50*1024*1024) return H.toast('파일은 50MB까지 보낼 수 있어요');
    try { const ext = (f.name.split('.').pop() || 'bin').toLowerCase(), path = `boss/${C.cur}/${Date.now()}.${ext}`; H.toast('파일 올리는 중…');
      const {error} = await H.sb.storage.from('chat').upload(path, f, {contentType: f.type || K.docMime(f.name), cacheControl: '31536000'}); if (error) throw error;
      await rpc('chat_admin_send', {p_room: C.cur, p_body: f.name, p_photo: path}); await tick();
    } catch(e){ H.fail(/mime|type/i.test(e.message || '') ? new Error('문서 보내기는 SQL 업데이트(v16)가 필요해요') : e); } return; }
  const vid = kd === 'vid';
  if (vid && f.size > 50*1024*1024) return H.toast('동영상은 50MB(약 30초~1분)까지 올릴 수 있어요');
  if (!vid) f = await K.shrink(f);   // 15MB 넘는 사진은 줄여서 올림
  if (!vid && f.size > 50*1024*1024) return H.toast('사진이 너무 커요 (50MB 넘음)');
  try { const path = `boss/${C.cur}/${Date.now()}.${extOf(f)}`; if (vid) H.toast('동영상 올리는 중…');
    const {error} = await H.sb.storage.from('chat').upload(path, f, {contentType: f.type || (vid ? 'video/mp4' : 'image/jpeg'), cacheControl: '31536000'}); if (error) throw error;
    if (!vid) { const tb = await K.thumb(f); if (tb) await H.sb.storage.from('chat').upload(path + K.T, tb, {contentType: 'image/jpeg', cacheControl: '31536000'}).catch(() => {}); }
    await rpc('chat_admin_send', {p_room: C.cur, p_body: null, p_photo: path}); await tick();
  } catch(e){ H.fail(e); }
}

H.view('chat', {label:'대화',
  async load(){ if (H.S.needV5 || (!H.S.owner && H.S.needV6)) return; await loadHome(); },
  render(){
    if (H.S.needV5 || (!H.S.owner && H.S.needV6)) return `<section class="box"><div class="banner warn"><b>대화 기능을 쓰려면 업데이트가 필요해요</b> — ${H.S.isOwner?"홈 화면 위 'SQL 복사' → SQL Editor에 붙여넣고 Run → 새로고침":'대표님께 업데이트를 요청해 주세요'}</div></section>`;
    const on = C.home && C.home.on;
    if (!H.S.owner) return `<section class="box ch-top"><div><h2 style="margin:0">대화</h2><small class="note">관리자 참여 방 · 대화와 사진은 업무 기록으로 보관돼요</small></div></section>
      <div class="ch-wrap"><aside class="box ch-list" id="chList"></aside><section class="box ch-room" id="chRoom"></section></div>`;
    return `<section class="box ch-top"><div><h2 style="margin:0">대화</h2><small class="note">직원은 자기 방만 봐요 · 방 개설·인원·닫기는 대표만 · 대화와 사진은 3년 보관</small></div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn sm ghost" data-a="chApp">📲 어닝톡 앱</button><label class="ch-sw"><input type="checkbox" id="chOnTg" ${on?'checked':''} data-a="chOn"><span></span><b>${on?'직원에게 열림':'직원에게 닫힘 (준비 중)'}</b></label></div></section>
      <div class="ch-wrap"><aside class="box ch-list" id="chList"></aside><section class="box ch-room" id="chRoom"></section></div>`;
  },
  after(){
    { const m = (location.hash||'').match(/^#chat\/(\d+)/); if (m && C.home) { const id = +m[1]; if (C.home.rooms.some(x => x.id === id)) { C.showClosed = false; C.cur = id; } history.replaceState(null, '', location.pathname + location.search + '#chat'); } }   // 알림톡 [대화 보기] → 그 방 바로 열기
    if (C.goStaff && C.home) { const r = C.home.rooms.find(x => x.kind === 'dm' && x.staff_id === C.goStaff); C.goStaff = null; if (r) { C.showClosed = false; C.cur = r.id; } }
    paint(); if (C.cur) openRoom(C.cur).catch(H.fail); else poll(); }
});

H.chatGo = staffId => { C.goStaff = staffId; H._loaded = null; H.close(); H.go('chat'); };
H.ACT.chOpen = el => { if (matchMedia('(max-width:860px)').matches && !(history.state && history.state.chRoom)) history.pushState({chRoom: +el.dataset.id}, ''); return openRoom(+el.dataset.id); };   // 폰: 뒤로가기 = 목록
H.ACT.chKeepId = async el => { await rpc('chat_admin_room_flag', {p_id: +el.dataset.id, p_closed: null, p_keep: true}); await loadHome(); paint(true); H.toast('장기 보관으로 고정했어요'); };
H.ACT.chPurge = async el => { const r = C.home.rooms.find(x => x.id === +el.dataset.id);
  if (!confirm(`${r.title}님과의 1:1 대화 ${r.count}건을 완전히 지울까요?\n되돌릴 수 없어요. 필요하면 먼저 [내보내기]로 PDF를 받아두세요.`)) return;
  await rpc('chat_admin_purge', {p_id: r.id}); if (C.cur === r.id) { C.cur = null; C.room = null; } await loadHome(); paint(); H.toast('정리했어요'); };
H.ACT.chClosed = () => { C.showClosed = !C.showClosed; paint(true); };
H.ACT.chLater = () => { C.showLater = !C.showLater; paint(true); };
H.ACT.chDone = () => { C.showDone = !C.showDone; paint(true); };
H.ACT.chSend = async () => {
  const t = document.getElementById('chT'); const v = (t && t.value || '').trim(); if (!v || !C.cur) return;
  t.value = ''; K.sync(t); t.focus(); C.mark = null;   // 1126 폰도 키보드 유지 (카톡처럼)
  if (!matchMedia('(pointer:fine)').matches) {   // 아이폰 한글: 조합 중이던 마지막 글자가 다시 남는 것 지우기 (보낸 직후 0.5초만)
    const at = Date.now(), clr = () => { if (Date.now() - at < 500 && t.value && v.endsWith(t.value)) { t.value = ''; K.sync(t); } };
    t.addEventListener('compositionend', () => setTimeout(clr, 0), {once: true}); t.addEventListener('input', clr, {once: true}); setTimeout(clr, 80); setTimeout(clr, 250); }
  // 보내자마자 내 말풍선을 맨 아래에 먼저 보여주고 최신 대화로 내림 (서버 응답 기다리지 않음)
  const tmpId = 'tmp' + Date.now(); C.msgs.push({id: tmpId, mine: true, name: '', body: v, at: new Date().toISOString()}); paint(); toBottom();
  const rp = C.reply; C.reply = null; syncReply();
  if (rp) C.msgs[C.msgs.length - 1].reply = rp;
  try { if (rp) { try { await rpc('chat_admin_send_reply', {p_room: C.cur, p_body: v, p_reply: rp.id}); }
                  catch(e){ if (/chat_admin_send_reply|function/.test((e && e.message) || '')) await rpc('chat_admin_send', {p_room: C.cur, p_body: v, p_photo: null}); else throw e; } }
    else await rpc('chat_admin_send', {p_room: C.cur, p_body: v, p_photo: null});
    C.msgs = C.msgs.filter(m => m.id !== tmpId); await tick(); toBottom();
  } catch(e){ C.msgs = C.msgs.filter(m => m.id !== tmpId); paint(); t.value = v; K.sync(t); H.fail(e); }
};
// 맨 아래(최신 대화)로 — 그림 그린 직후·키보드 올라온 뒤 한 번 더
function toBottom(){ const go = () => { const b = document.getElementById('chMsgs'); if (b) b.scrollTop = b.scrollHeight; }; go(); requestAnimationFrame(go); setTimeout(go, 250); }
// 아이폰: 키보드가 올라오면 방 높이를 보이는 화면에 맞춤 → 위쪽 대화가 가려지지 않고 입력칸 바로 위에 최신 대화
(function fitKeyboard(){
  const vv = window.visualViewport; if (!vv) return;
  // 1108: 화면을 끌어올리지 않고(scrollTo 없음) 방을 보이는 화면에 고정 → 키보드 올라올 때 잔상·출렁임 없앰
  const R = document.documentElement.style;
  const typing = () => { const a = document.activeElement; return !!(a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT')); };
  const fit = () => { if (!document.body.classList.contains('chroom') || !typing()) { R.removeProperty('--vvh'); R.removeProperty('--vvt'); return; }
    const b = document.getElementById('chMsgs'), atB = !b || b.scrollHeight - b.scrollTop - b.clientHeight < 80, h0 = R.getPropertyValue('--vvh');
    R.setProperty('--vvh', vv.height + 'px'); R.setProperty('--vvt', vv.offsetTop + 'px');
    if (atB && h0 !== vv.height + 'px') toBottom(); };
  vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
  document.addEventListener('focusout', () => { setTimeout(fit, 200); setTimeout(fit, 700); });   // 0102 키보드 내린 뒤 높이 원래대로
})();
// 🔒 계좌·통장 → 인사카드 대표 전용 칸 (암호화) + 대화에서 완전히 지우기
H.ACT.chSecure = async el => {
  const m = C.msgs.find(x => x.id === +el.dataset.id); if (!m) return;
  const rr = C.home.rooms.find(x => x.id === C.cur) || {}, sid = rr.staff_id; if (!sid) return H.toast('1:1 방에서만 할 수 있어요');
  const {data} = await H.sb.rpc('vault_get', {p_staff: sid}); const d = data || {};
  const nm = (H.P && H.P(sid) && H.P(sid).name) || rr.title;
  H.open(`<form data-f="chSecure"><h3>🔒 ${esc(nm)}님 계좌 → 인사카드</h3>
    <input type="hidden" name="mid" value="${m.id}"><input type="hidden" name="sid" value="${sid}">
    <div class="note" style="margin:-4px 0 10px">대표님만 보는 칸에 암호화해서 보관해요</div>
    <div style="background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:10px;margin-bottom:12px;text-align:center">${m.photo ? `<img src="${esc(pub(m.photo))}" alt="" style="max-width:100%;max-height:34vh;border-radius:8px">` : ''}${m.body ? `<div style="white-space:pre-wrap;text-align:left;margin-top:6px">${esc(m.body)}</div>` : ''}</div>
    <div class="fg"><div class="field"><label>은행</label><input name="bank" value="${esc(d.bank||'')}" placeholder="예: 카카오뱅크" autocomplete="off"></div>
      <div class="field"><label>계좌번호</label><input name="acct" value="${esc(d.acct||'')}" inputmode="numeric" autocomplete="off"></div>
      <div class="field"><label>예금주</label><input name="holder" value="${esc(d.holder||nm||'')}" autocomplete="off"></div></div>
    <label style="display:flex;gap:8px;align-items:flex-start;margin:12px 0 4px;font-size:14px"><input type="checkbox" name="purge" checked style="margin-top:3px"><span><b>대화에서 완전히 지우기</b><br><span class="note">이 메시지와 사진을 원문까지 지워요 · 되돌릴 수 없어요</span></span></label>
    ${H.sacts('저장')}</form>`);
};
H.FORM.chSecure = async (fd0, f) => {
  const fd = new FormData(f), sid = fd.get('sid'), mid = +fd.get('mid');
  const {data} = await H.sb.rpc('vault_get', {p_staff: sid}); const o = Object.assign({}, data || {});   // 주민번호·주소 등 기존 칸은 그대로
  ['bank','acct','holder'].forEach(k => { const v = String(fd.get(k) || '').trim(); if (v) o[k] = v; });
  const r1 = await H.sb.rpc('vault_set', {p_staff: sid, p_data: o}); if (r1.error) throw r1.error;
  if (fd.get('purge')) {
    const r2 = await H.sb.rpc('chat_admin_purge_msg', {p_id: mid});
    if (r2.error) { H.close(); return H.toast(/chat_admin_purge_msg|function/.test(r2.error.message || '') ? '계좌는 저장했어요 · 대화에서 지우려면 SQL 업데이트(v15)가 필요해요' : '계좌는 저장했어요 · 지우지는 못했어요'); }
    const paths = r2.data || []; if (paths.length) await H.sb.storage.from('chat').remove(paths);
    C.msgs = C.msgs.filter(x => x.id !== mid);
  }
  if (H.S.accts) delete H.S.accts[sid];
  H.close(); paint(true); H.toast(fd.get('purge') ? '인사카드에 저장하고 대화에서 지웠어요' : '인사카드에 저장했어요');
};
// 📲 대화만 따로: 홈 화면 '어닝톡' 앱
H.ACT.chApp = () => { const u = location.origin + '/hq/?app=chat#chat', ios = /iPhone|iPad/i.test(navigator.userAgent);
  H.open(`<h3>📲 어닝톡 앱 만들기</h3><p class="note" style="margin:-4px 0 12px">HQ 전체 말고 <b>대화만</b> 홈 화면 아이콘으로 열려요</p>
    <ol style="margin:0 0 12px;padding-left:20px;line-height:1.8;font-size:14px">
      <li><b>사파리</b>(아이폰) 또는 <b>크롬</b>(갤럭시)에서 아래 주소를 여세요 · 카톡 안에서는 안 돼요</li>
      <li>${ios ? '아래 공유 버튼(⬆) → <b>홈 화면에 추가</b>' : '⋮ 메뉴 → <b>홈 화면에 추가</b> (아이폰은 공유 ⬆ → 홈 화면에 추가)'}</li>
      <li>아이콘을 처음 열 때 <b>로그인 한 번</b> (앱은 브라우저와 로그인을 따로 기억해요)</li></ol>
    <div class="field"><input class="inp" value="${esc(u)}" readonly onclick="this.select()"></div>
    <p class="note">직원은 각자 대화 화면 위 <b>[📲 앱으로]</b> 버튼으로 똑같이 만들 수 있어요</p>
    <div class="sacts"><button type="button" class="btn ghost" data-a="close">닫기</button><button type="button" class="btn ghost" data-a="chAppCopy">주소 복사</button><a class="btn" href="${esc(u)}" style="text-decoration:none">앱 화면 열기</a></div>`); };
H.ACT.chAppCopy = () => H.copy(location.origin + '/hq/?app=chat#chat', '주소를 복사했어요 · 사파리·크롬에 붙여넣으세요');
H.ACT.chPushOk = async () => { const r = await K.pushOn(pushKey, pushSave, true); H.toast(r === 'ok' ? '알림을 켰어요 · 이제 푸시로 받아요' : r === 'denied' ? '알림이 꺼져 있어요 · 폰 설정 → 알림 → 어닝톡' : '이 폰에선 알림을 켤 수 없어요 (서버 업데이트 v17 필요할 수 있어요)'); await loadHome(); paint(true); };
H.ACT.chBadgeOk = async () => { await K.badgeOk(); await loadHome(); paint(true); };
H.ACT.chOn = async el => {
  const on = el.checked;
  if (on && !confirm('직원 전원 화면에 [대화] 탭이 열려요. 열까요?')) { el.checked = false; return; }
  await rpc('chat_admin_set', {p_on: on, p_beta: null}); await loadHome(); H.toast(on ? '직원에게 대화를 열었어요' : '직원 화면에서 대화를 닫았어요'); H.render();
};
H.ACT.chMgr = async () => { const r = C.home.rooms.find(x => x.id === C.cur); await rpc('chat_admin_room_flag', {p_id: C.cur, p_closed: null, p_keep: null, p_mgr: !r.mgr}); await loadHome(); paint(true); H.toast(r.mgr ? '관리자 화면에서 이 방을 뺐어요' : '관리자도 이 방에 참여해요'); };
H.ACT.chPay = async () => { const R = C.room.room, nm = (R.members||[])[0] ? (R.members[0].name.length >= 3 ? R.members[0].name.slice(1) : R.members[0].name) : '';
  const v = prompt(`${nm}님께 입금 알림 (만원 단위 숫자, 예: 7)`); if (!v) return; const n = String(v).trim();
  await rpc('chat_admin_send', {p_room: C.cur, p_body: `${nm}님 ${n} 넣었어요\n고맙습니다`, p_photo: null}); await tick(); H.toast('입금 알림을 보내고 기록했어요'); };
// 고객님 확인 줄 누르면 → 고객님 방 링크·안내 멘트 창
H.ACT.chLive = async () => { const r = (C.home.rooms||[]).find(x => x.id === C.cur); if (!r || !r.job_id) return H.toast('연결된 현장을 찾지 못했어요');
  if (!(H.S.jobs||[]).some(j => j.id == r.job_id)) { const d = await H.q(H.sb.from('jobs').select('*, assignments(*)').eq('id', r.job_id)).then(H.payMerge); if (!d || !d.length) return H.toast('현장을 불러오지 못했어요'); (H.S.jobs = H.S.jobs || []).push(d[0]); }
  if (!H.ACT.liveSheet) return H.toast('잠시 후 다시 눌러주세요');
  H.ACT.liveSheet({dataset: {j: String(r.job_id)}}); };
H.ACT.chWorkDone = async () => {   // v30: 대표님·관리자가 직접 [작업 끝] (혼자 가는 현장 · 수금 담당 없는 현장)
  const r = C.home.rooms.find(x => x.id === C.cur); if (!r || !r.job_id) return;
  if (!confirm('작업 끝으로 할까요?\n고객님 화면이 완료 리포트로 바뀌고, 7일 뒤 방이 닫혀요.')) return;
  try { const t = new Date().toISOString(); await H.q(H.sb.from('jobs').update({work_done_at: t}).eq('id', r.job_id).is('work_done_at', null));
    await loadHome(); paint(true); H.toast('작업 끝으로 표시했어요'); } catch(err){ H.fail(err); } };
H.ACT.chKeep = async () => { const r = C.home.rooms.find(x => x.id === C.cur); await rpc('chat_admin_room_flag', {p_id: C.cur, p_closed: null, p_keep: !r.keep}); await loadHome(); paint(true); H.toast(r.keep ? '보관 고정을 풀었어요' : '보관 고정 · 기간이 지나도 정리하지 않아요'); };
H.ACT.chClose = async () => { const r = C.home.rooms.find(x => x.id === C.cur);
  if (!r.closed && !confirm(`'${r.title}' 방을 닫을까요?\n직원 목록에서 사라지고, 대화 기록은 보관함에 남아요.`)) return;
  await rpc('chat_admin_room_flag', {p_id: C.cur, p_closed: !r.closed, p_keep: null}); await loadHome(); paint(true); H.toast(r.closed ? '다시 열었어요' : '방을 닫았어요 · 보관함에 있어요'); };

function roomForm(r){
  const sel = new Set((r && r.members) || []);
  const staff = (H.S.staff||[]).filter(s => s.status !== 'left');
  const byTeam = {}; staff.forEach(s => (byTeam[s.team] = byTeam[s.team] || []).push(s));
  H.open(`<form data-f="chRoom"><h3>${r ? '방 이름·인원' : '새 방 만들기'}</h3><input type="hidden" name="id" value="${r ? r.id : ''}">
    <label class="fl">방 이름<input class="inp" name="title" required maxlength="40" placeholder="예: 11월 대청소 TF" value="${esc(r ? r.custom_title || r.title : '')}"></label>
    <div class="fl">인원 <span class="note">대표님은 모든 방에 자동으로 있어요</span></div>
    ${Object.entries(byTeam).map(([t, a]) => `<div class="ptitle">${esc(H.T(t).name)}</div><div class="ch-pick">${a.map(s => `<label><input type="checkbox" name="m" value="${s.id}" ${sel.has(s.id)?'checked':''}> ${esc(s.name)} <small>${esc(s.role||'')}</small></label>`).join('')}</div>`).join('')}
    ${H.sacts(r ? '저장' : '만들기')}</form>`);
}
H.ACT.chRename = async () => { const r = C.home.rooms.find(x => x.id === C.cur);
  const v = prompt('방 이름 (비우면 원래 이름으로 돌아가요)', r.custom_title || r.title); if (v === null) return;
  await rpc('chat_admin_room_save', {p_id: r.id, p_title: v, p_members: null}); await loadHome(); await openRoom(r.id); H.toast('이름을 바꿨어요 · 직원 화면에도 이 이름으로 보여요'); };
H.ACT.chIcon = () => { const r = C.home.rooms.find(x => x.id === C.cur); if (!r) return;
  H.open(`<h3>방 아이콘</h3><p class="note" style="margin:-4px 0 12px">${esc(r.title)} · 직원 화면에도 이 아이콘으로 보여요</p>
    <div style="max-height:56vh;overflow:auto;padding-right:4px">${ICON_SETS.map(([t, a]) => `<div class="note" style="margin:10px 0 6px;font-weight:700">${t}</div><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px">${a.map(e => `<button class="btn ghost" style="font-size:24px;padding:8px 0${icOf(r)===e?';outline:2px solid var(--navy)':''}" data-a="chIconSet" data-e="${e}">${e}</button>`).join('')}</div>`).join('')}</div>
    <div class="sacts"><button type="button" class="btn ghost" data-a="chIconSet" data-e="">기본으로</button><button type="button" class="btn ghost" data-a="close">닫기</button></div>`); };
H.ACT.chIconSet = async el => { const id = C.cur, m = Object.assign({}, (H.S.settings||{}).chat_icons || {});
  if (el.dataset.e) m[id] = el.dataset.e; else delete m[id];
  await H.q(H.sb.from('settings').upsert({key:'chat_icons', value:m})); H.S.settings.chat_icons = m; H.close(); paint(); if (C.cur) openRoom(C.cur); H.toast('아이콘을 바꿨어요'); };
H.ACT.chBack = () => { if (history.state && history.state.chRoom) history.back(); else { C.cur = null; C.room = null; paint(); } };
H.ACT.chMore = el => el.closest('.ch-rh').classList.toggle('open');
window.addEventListener('popstate', () => { if (C.cur && H.cur() === 'chat' && !(history.state && history.state.chRoom)) { C.cur = null; C.room = null; paint(); } });
// 1120: 팀·전체·현장 방에도 사람 초대 (원래 멤버는 그대로, 초대한 사람만 더하기·빼기)
// 1124: 방 인원 넣고 빼기 — 원래 멤버도 뺄 수 있음 (chat_out), 다른 사람은 초대 (chat_members)
H.ACT.chGuest = async () => { const r = C.home.rooms.find(x => x.id === C.cur); if (!r) return;
  let d; try { d = await rpc('chat_admin_people', {p_id: r.id}); } catch(e){ return H.toast('인원 SQL(update_chat_people.sql)을 먼저 넣어주세요'); }
  const base = new Set(d.base||[]), outs = new Set(d.outs||[]), gs = new Set(d.guests||[]);
  const staff = (H.S.staff||[]).filter(s => s.status !== 'left' && !s.hidden), byTeam = {}; staff.forEach(s => (byTeam[s.team] = byTeam[s.team] || []).push(s));
  H.open(`<form data-f="chGuest"><h3>👥 ${esc(r.title)} · 인원</h3><input type="hidden" name="id" value="${r.id}">
    <p class="note" style="margin:-4px 0 10px">누르면 넣고 빼요 · 대화 기록은 그대로 남아요</p>
    <div class="ch-pp">${Object.entries(byTeam).map(([t, a]) => `<div class="ptitle">${esc(H.T(t).name)}</div><div class="g">${a.map(s => { const b = base.has(s.id), on = b ? !outs.has(s.id) : gs.has(s.id);
      return `<label class="${b ? 'b' : 'n'}"><input type="checkbox" name="m" value="${s.id}" ${on?'checked':''}>${esc(s.name)}</label>`; }).join('')}</div>`).join('')}</div>
    <p class="note" style="margin-top:10px">파랑 = 지금 멤버 · 초록 = 새로 초대 · 빨강 줄 = 뺄 사람</p>
    ${H.sacts('저장')}</form>`); };
H.FORM.chGuest = async (fd0, f) => { const fd = new FormData(f), id = +fd.get('id');
  await rpc('chat_admin_people_set', {p_id: id, p_in: fd.getAll('m')}); H.close(); await loadHome(); await openRoom(id); H.toast('저장했어요 · 뺀 사람은 목록에서 이 방이 사라져요'); };
H.ACT.chNew = () => roomForm(null);
H.ACT.chEdit = () => roomForm(C.home.rooms.find(x => x.id === C.cur));
H.FORM.chRoom = async (fd0, f) => {
  const fd = new FormData(f), id = fd.get('id') ? +fd.get('id') : null;
  const rid = await rpc('chat_admin_room_save', {p_id: id, p_title: fd.get('title'), p_members: fd.getAll('m')});
  H.close(); await loadHome(); H.toast(id ? '저장했어요' : '방을 만들었어요'); await openRoom(rid);
};

// 내보내기: 방 전체 기록 (원문·수정/삭제 이력 포함) → 인쇄 창에서 PDF로 저장
H.ACT.chExport = async () => {
  const d = await rpc('chat_admin_load', {p_room: C.cur, p_after: 0, p_before: null, p_limit: 5000});
  const R = d.room, m = d.msgs, from = m[0] ? dt(m[0].at) : '-', to = m.length ? dt(m[m.length-1].at) : '-';
  const rows = m.map(x => `<tr><td>${dt(x.at)}</td><td>${esc(x.name)}</td><td>${x.photo?`<a href="${esc(pub(x.photo))}">[${isVid(x.photo)?'동영상':'사진'}] ${esc(x.photo.split('/').pop())}</a><br>`:''}${esc(x.body||'')}
    ${x.deleted?'<div class="f">※ 작성자가 삭제한 메시지 (원문 보관)</div>':''}${(x.history||[]).map(h => `<div class="f">※ ${dt(h.at)} ${h.act==='delete'?'삭제':'수정'} 전 내용: ${esc(h.body||'')}</div>`).join('')}</td></tr>`).join('');
  const w = window.open('', '_blank'); if (!w) return H.toast('팝업이 막혀 있어요 · 허용해 주세요');
  w.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>대화 기록 · ${esc(R.title)}</title>
    <style>body{font-family:-apple-system,'Pretendard','Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#111;margin:28px;font-size:12px}h1{font-size:18px;margin:0 0 6px}
    .meta{color:#555;margin-bottom:14px;line-height:1.6}table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #ddd;padding:6px 8px;vertical-align:top}
    td:first-child{white-space:nowrap;width:120px;color:#555}td:nth-child(2){white-space:nowrap;width:70px;font-weight:700}.f{color:#B45309;font-size:11px;margin-top:3px}
    @media print{a{color:#111;text-decoration:none}}</style></head><body>
    <h1>어닝플레이스 대화 기록 — ${esc(R.title)}</h1>
    <div class="meta">구분: ${KIND[R.kind]} · 현재 인원: ${esc((R.members||[]).map(x=>x.name).join(', '))} + 대표<br>기간: ${from} ~ ${to} · 메시지 ${m.length}건<br>
    출력: ${dt(new Date().toISOString())} · 시간은 서버 기록 기준 · 수정·삭제된 메시지는 원문과 이력을 함께 표시</div>
    <table>${rows}</table><script>setTimeout(()=>print(),400)<\/script></body></html>`);
  w.document.close();
};

/* 1104Z: 말풍선 꾹 누르면 메뉴 (카카오워크처럼) · 안 읽은 멤버 확인은 대표님만 */
const MSG = id => (C.msgs||[]).find(x => (x.ids || [x.id]).includes(+id)) || {};
async function loadPin(){ if (!C.cur) return; try { const id = C.cur, p = await rpc('chat_admin_pin_get', {p_room: id}); if (id === C.cur) { C.pin = p && p.id ? p : null; paint(true); } } catch(_){} }
async function reloadRoom(){ if (!C.cur) return; try { const d = await rpc('chat_admin_load', {p_room: C.cur, p_after: 0, p_before: null, p_limit: 300}); C.room = d; C.msgs = d.msgs; C.unread = d.unread || {}; paint(true); } catch(_){} }
const v38 = e => String(e.message||e).match(/chat_admin_(react|edit|pin)/) ? H.toast('SQL v38을 먼저 돌려주세요') : H.toast('안 됐어요 · ' + String(e.message||e).slice(0, 60));
H.ACT.chMsgMenu = el => { const id = +el.dataset.id, m = MSG(id);
  const it = (a, ic, t, extra='') => `<button type="button" class="mm-i" data-a="${a}" data-id="${id}" ${extra}><span>${ic}</span>${t}</button>`;
  const pinned = C.pin && C.pin.id === id;
  H.open(`<div class="mm"><div class="mm-rx">${K.RX.map(e => `<button type="button" data-a="chRx" data-id="${id}" data-e="${e}">${e}</button>`).join('')}</div>
    ${m.body ? `<div class="mm-pv">${H.esc(String(m.body).slice(0, 80))}</div>` : ''}
    ${H.S.owner && (m.reacts||[]).length ? `<div class="mm-pv" style="background:#FFF7ED">${m.reacts.map(r => `${H.esc(r.e)} ${H.esc((r.who||[]).join(', '))}`).join('<br>')}</div>` : ''}
    ${it('chMmReply','↩︎','답장')}${m.body ? it('chMmCopy','⧉','복사') : ''}
    ${m.mine && m.body && !m.photo && !m.photos ? it('chMmEdit','✏️','수정') : ''}${m.mine ? it('chMmDel','🗑','삭제', 'style="color:#DC2626"') : H.S.owner && /^\d+$/.test(String(m.id)) && !m.deleted ? it('chMmDel','🗑','삭제 (대표님만)', 'style="color:#DC2626" data-o="1"') : ''}
    ${m.body ? it('chMmNtc','📢','공지로 올리기') + it('chMmEv','📅','일정으로 만들기') : ''}
    ${it('chMmFwd','➡️','다른 방으로 전달')}${it('chMmPin','📌', pinned ? '고정 해제' : '방 위에 고정')}
    ${H.S.owner ? it('chReaders','👥','안 읽은 멤버 확인') : ''}
    <button type="button" class="mm-x" data-a="close">닫기</button></div>`); };
H.ACT.chRx = async el => { H.close(); try { await rpc('chat_admin_react', {p_msg: +el.dataset.id, p_emoji: el.dataset.e}); await reloadRoom(); } catch(e){ v38(e); } };
document.addEventListener('click', async e => { const b = e.target.closest('[data-kitrx]'); if (b && document.getElementById('chMsgs')) { e.preventDefault(); e.stopPropagation();
    try { await rpc('chat_admin_react', {p_msg: +b.dataset.kitrx, p_emoji: b.dataset.e}); await reloadRoom(); } catch(x){ v38(x); } return; }
  const u = e.target.closest('[data-kitunpin]'); if (u && document.getElementById('chMsgs')) { e.preventDefault(); e.stopPropagation();
    try { await rpc('chat_admin_pin', {p_room: C.cur, p_msg: null}); C.pin = null; paint(true); H.toast('고정 해제했어요'); } catch(x){ v38(x); } } }, true);
H.ACT.chMmEdit = el => { const id = +el.dataset.id, m = MSG(id);
  H.open(`<form data-f="chEditMsg" data-id="${id}"><h3>메시지 수정</h3><textarea class="in" name="body" rows="4" required>${H.esc(m.body||'')}</textarea><p class="note">수정하면 '수정됨'으로 표시되고, 원래 글은 이력에 남아요.</p>${H.sacts('수정')}</form>`); };
H.FORM.chEditMsg = async (v, f) => { try { await rpc('chat_admin_edit', {p_id: +f.dataset.id, p_body: v.get('body'), p_delete: false}); H.close(); H.toast('수정했어요'); await reloadRoom(); } catch(e){ v38(e); } };
H.ACT.chMmDel = el => H.open(`<h3>이 메시지를 삭제할까요?</h3><p class="note">${el.dataset.o ? '직원이 올린 글도 지울 수 있어요 (대표님만). ' : ''}직원 화면엔 '삭제된 메시지'로 보이고, 원래 글은 이력에 남아요.</p>
  <div class="sacts"><button type="button" class="btn ghost" data-a="close">취소</button><button type="button" class="btn" style="background:#DC2626" data-a="chMmDelOk" data-id="${el.dataset.id}" ${el.dataset.o ? 'data-o="1"' : ''}>삭제</button></div>`);
H.ACT.chMmDelOk = async el => { try { if (el.dataset.o) { try { await rpc('chat_owner_del', {p_id: +el.dataset.id}); } catch(e){ if (/chat_owner_del|function|schema/i.test(String(e && e.message || e))) return H.toast('SQL(update_chat_owner_del.sql)을 먼저 넣어주세요'); throw e; } } else await rpc('chat_admin_edit', {p_id: +el.dataset.id, p_body: null, p_delete: true}); H.close(); H.toast('삭제했어요'); await reloadRoom(); } catch(e){ v38(e); } };
H.ACT.chMmNtc = el => { const m = MSG(el.dataset.id), g = (C.room && C.room.room && C.room.room.grp) || '';
  const def = g === 'res' ? 'RES' : ['clean','prt'].includes(g) ? 'OPS' : '';
  H.open(`<form data-f="chNtc"><h3>공지로 올리기</h3><input class="in" name="title" placeholder="제목 (선택)" style="margin-bottom:8px"><textarea class="in" name="body" rows="4" required>${H.esc(m.body||'')}</textarea>
    <div class="chips" style="margin:10px 0">${[['','전체'],['OPS','클린'],['RES','부동산']].map(([k,l]) => `<label><input type="radio" name="team" value="${k}" ${k===def?'checked':''}><span>${l}</span></label>`).join('')}</div>
    <label style="font-size:13px;display:flex;gap:6px;align-items:center"><input type="checkbox" name="important"> 확인 버튼 (직원이 '확인' 눌러야 함)</label>${H.sacts('공지 올리기')}</form>`); };
H.FORM.chNtc = async v => { await H.q(H.sb.from('notices').insert({title: H.nn(v.get('title')), body: v.get('body'), team: H.nn(v.get('team')), important: v.get('important') === 'on'}));
  H.close(); H.toast('공지 올렸어요 · 직원 일정판 [공지]에 보여요'); };
// 글에서 날짜·시간 찾기: 오늘·내일·모레·11/7·11월 7일·3시·3시 반·15:30·오후 2시
const parseWhen = t => { const now = H.today(); let d = null, tm = '';
  if (/모레/.test(t)) d = H.addDays(now, 2); else if (/내일/.test(t)) d = H.addDays(now, 1); else if (/오늘/.test(t)) d = now;
  let x = t.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/) || t.match(/(?:^|\D)(\d{1,2})\/(\d{1,2})(?!\d)/);
  if (x) { d = new Date(now.getFullYear(), +x[1] - 1, +x[2]); if (d < H.addDays(now, -60)) d.setFullYear(d.getFullYear() + 1); }
  const y = t.match(/(\d{1,2}):(\d{2})/); const z = t.match(/(오전|오후|저녁|밤|아침)?\s*(\d{1,2})\s*시\s*(반|(\d{1,2})\s*분)?/);
  if (y) tm = `${String(y[1]).padStart(2,'0')}:${y[2]}`;
  else if (z) { let h = +z[2]; if (/오후|저녁|밤/.test(z[1]||'') && h < 12) h += 12; else if (!z[1] && h >= 1 && h <= 7) h += 12;
    tm = `${String(h).padStart(2,'0')}:${z[3] === '반' ? '30' : String(z[4] || '0').padStart(2,'0')}`; }
  return {d: d ? H.ymd(d) : H.ymd(now), tm}; };
H.ACT.chMmEv = el => { const m = MSG(el.dataset.id), w = parseWhen(m.body || ''); H.close();
  if (!H.evSheet) return H.toast('일정 화면을 한 번 열고 다시 해주세요');
  setTimeout(() => H.evSheet({ev_date: w.d, ev_time: w.tm, kind: '기타', biz: 'common', title: String(m.body||'').split('\n')[0].slice(0, 40), memo: '대화에서: ' + String(m.body||'').slice(0, 80)}), 30); };
H.ACT.chMmFwd = el => { const id = +el.dataset.id, rs = ((C.home && C.home.rooms) || []).filter(r => !r.closed && r.id !== C.cur);
  H.open(`<h3>어느 방으로 보낼까요?</h3><div style="max-height:55vh;overflow:auto;display:grid;gap:4px">${rs.map(r => `<button type="button" class="mm-i" data-a="chFwdTo" data-id="${id}" data-r="${r.id}"><span>${icOf(r)}</span>${H.esc(r.title)}</button>`).join('') || '<p class="note">보낼 방이 없어요</p>'}</div>
    <div class="sacts"><button type="button" class="btn ghost" data-a="close">닫기</button></div>`); };
H.ACT.chFwdTo = async el => { const m = MSG(el.dataset.id), r = +el.dataset.r, head = `↪ 전달 · ${m.name || ''}\n`;
  try { if (m.photos && m.photos.length) { for (const ph of m.photos) await rpc('chat_admin_send', {p_room: r, p_body: '', p_photo: ph.photo || ph}); if (m.body) await rpc('chat_admin_send', {p_room: r, p_body: head + m.body}); }
    else await rpc('chat_admin_send', {p_room: r, p_body: m.body ? head + m.body : head.trim(), p_photo: m.photo || null});
    H.close(); H.toast('전달했어요'); } catch(e){ H.toast('전달 못 했어요 · ' + String(e.message||e).slice(0, 60)); } };
H.ACT.chMmPin = async el => { const id = +el.dataset.id, off = C.pin && C.pin.id === id;
  try { await rpc('chat_admin_pin', {p_room: C.cur, p_msg: off ? null : id}); H.close(); H.toast(off ? '고정 해제했어요' : '방 위에 고정했어요'); await loadPin(); if (off) { C.pin = null; paint(true); } } catch(e){ v38(e); } };
H.ACT.chMmReply = el => { H.close(); H.ACT.chReply({dataset:{id: el.dataset.id}}); };
H.ACT.chMmCopy = async el => { const id = +el.dataset.id, m = (C.msgs||[]).find(x => (x.ids || [x.id]).includes(id)) || {};
  try { await navigator.clipboard.writeText(m.body || ''); H.toast('복사했어요'); } catch(_){ H.toast('복사가 안 돼요'); } H.close(); };
H.ACT.chReaders = async el => {
  let d; try { d = await rpc('chat_admin_readers', {p_msg: +el.dataset.id}); }
  catch(e){ return H.toast(String(e.message||e).includes('chat_admin_readers') ? 'SQL v37을 먼저 돌려주세요' : '불러오지 못했어요'); }
  C.rd = d; C.rdTab = 'no'; drawReaders(); };
const drawReaders = () => { const d = C.rd || {read: [], unread: []}, L = C.rdTab === 'no' ? d.unread : d.read;
  H.open(`<div class="rd"><h3>안 읽은 멤버 확인</h3><div class="rd-t"><button type="button" data-a="chRdTab" data-k="no" aria-pressed="${C.rdTab==='no'}">안 읽음 ${d.unread.length}</button><button type="button" data-a="chRdTab" data-k="ok" aria-pressed="${C.rdTab==='ok'}">읽음 ${d.read.length}</button></div>
    <div class="rd-l">${L.map(n => `<div class="rd-r"><span class="rd-av">${H.esc(String(n).slice(-2))}</span><b>${H.esc(n)}</b></div>`).join('') || '<p class="note" style="padding:16px 4px">없음</p>'}</div>
    <p class="note">대표님 화면에만 보여요.</p><div class="sacts"><button type="button" class="btn" data-a="close">닫기</button></div></div>`); };
H.ACT.chRdTab = el => { C.rdTab = el.dataset.k; drawReaders(); };


/* 1205m 방마다 알림 끄기 (1212: IIFE 안으로 옮김 — 밖에 있어서 안 눌렸음) */
H.ACT.chMute = async () => { const id = C.cur; if (!id) return; C.mute = C.mute || new Set(); const on = !C.mute.has(id);
  try { await rpc('chat_mute_set_boss', {p_room: id, p_on: on}); } catch(e) { const m = (e&&e.message)||''; C.muteErr = true; alert(/chat_mute|function/.test(m) ? '알림 끄기를 쓰려면 SQL(update_chat_mute.sql)을 먼저 한 번 넣어주세요' : '바꾸지 못했어요: ' + m); return; }
  on ? C.mute.add(id) : C.mute.delete(id); paint(); H.toast(on ? '이 방 알림을 껐어요 · @멘션은 계속 와요' : '이 방 알림을 다시 켰어요'); };

})(window.HQ);
