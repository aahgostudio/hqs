/* 1201 어닝플레이스 빌딩 (오피니 랜드마크) — 레퍼런스형 석재 박스 + 통창 + 필로티 기단 · 입점사 간판 */
(function(H){
function iso(S,ox,oy,k=1){const P=(x,y,z)=>[ox+(x-y)*k*0.866*S, oy+(x+y)*k*0.5*S - z*S];
  const pt=a=>a.map(p=>P(...p).map(v=>v.toFixed(1)).join(',')).join(' ');
  const f=(a,c,ex='')=>`<polygon points="${pt(a)}" fill="${c}" ${ex}/>`;
  const box=(x0,y0,z0,x1,y1,z1,t,l,r,ex='')=>f([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],t,ex)+f([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],l,ex)+f([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],r,ex);
  const ln=(a,b,c,w=1,ex='')=>{const[p,q]=[P(...a),P(...b)];return `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${c}" stroke-width="${w}" ${ex}/>`};
  // 왼쪽 면(y=상수) 위 글자 / 오른쪽 면(x=상수) 위 글자
  const txL=(x,y,z,s,txt,c,fs,w=800)=>{const[a,b]=P(x,y,z);return `<text transform="matrix(0.866,0.5,0,1,${a.toFixed(1)},${b.toFixed(1)})" font-size="${fs}" font-weight="${w}" fill="${c}" font-family="Noto Sans KR,sans-serif" letter-spacing="${s}">${txt}</text>`};
  const txR=(x,y,z,s,txt,c,fs,w=800)=>{const[a,b]=P(x,y,z);return `<text transform="matrix(0.866,-0.5,0,1,${a.toFixed(1)},${b.toFixed(1)})" font-size="${fs}" font-weight="${w}" fill="${c}" font-family="Noto Sans KR,sans-serif" letter-spacing="${s}">${txt}</text>`};
  const tree=(x,y,z,r=1)=>{const[a,b]=P(x,y,z);return `<ellipse cx="${a}" cy="${b}" rx="${5*r}" ry="${2.2*r}" fill="#0003"/><rect x="${a-1.2*r}" y="${b-8*r}" width="${2.4*r}" height="${8*r}" fill="#7A5230"/><circle cx="${a}" cy="${b-13*r}" r="${7*r}" fill="#2F7D4F"/><circle cx="${a-2.5*r}" cy="${b-16*r}" r="${4.2*r}" fill="#4CA36B"/>`};
  const man=(x,y,z,c,r=1)=>{const[a,b]=P(x,y,z);return `<ellipse cx="${a}" cy="${b}" rx="${3.2*r}" ry="${1.3*r}" fill="#0004"/><rect x="${a-2.3*r}" y="${b-9*r}" width="${4.6*r}" height="${8.4*r}" rx="${2.3*r}" fill="${c}"/><circle cx="${a}" cy="${b-11.5*r}" r="${2.3*r}" fill="#F5D0B0"/>`};
  return {P,pt,f,box,ln,txL,txR,tree,man};}

// 1201 레퍼런스(엇갈린 석재 박스 + 들어간 유리층·나무 천장·라인 조명 + 흰 슬래브 테라스 + 필로티) 반영 랜드마크
function landmark6(o){const W=o.w,H=o.h,S=o.S||12,I=iso(S,o.ox||W*0.5,o.oy||H*0.8,o.k||1);const {f,box,ln,txL,tree,man,P}=I;const id=o.id||'q';let s='';
  s+=`<defs><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6DC"/><stop offset=".55" stop-color="#FFDB94"/><stop offset="1" stop-color="#F7B65C"/></linearGradient>
  <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#CFE6FA" stop-opacity=".35"/><stop offset="1" stop-color="#7FA9CF" stop-opacity=".45"/></linearGradient>
  <filter id="${id}h" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="${id}b" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>`;
  const ST=['#ECE7DF','#DAD3C8','#BEB5A7'], DK=['#5B4D45','#4A3E37','#3A302B'], WH=['#FAFAF8','#F0EFEC','#D9D8D3'];
  // 석재 덩어리 (가는 줄눈) + 선택: 타공 패널
  const stone=(x0,y0,x1,y1,z0,z1,o2={})=>{const c=o2.c||ST;let r=box(x0,y0,z0,x1,y1,z1,c[0],c[1],c[2]);
    for(let z=z0+0.45;z<z1;z+=0.45)r+=ln([x0,y1,z],[x1,y1,z],'#00000010',0.7)+ln([x1,y0,z],[x1,y1,z],'#00000012',0.7);
    if(o2.perfR){const[a0,a1]=o2.perfR;for(let z=z0+0.7;z<z1-0.5;z+=0.42)for(let j=a0;j<a1;j+=0.42){const[p,q]=P(x1,j,z);r+=`<rect x="${(p-1.1).toFixed(1)}" y="${(q-0.6).toFixed(1)}" width="2.2" height="1.6" fill="#2E2A27" opacity=".55" transform="skewY(-30 ${p} ${q})"/>`;}}
    if(o2.perfL){const[a0,a1]=o2.perfL;for(let z=z0+0.7;z<z1-0.5;z+=0.42)for(let i=a0;i<a1;i+=0.42){const[p,q]=P(i,y1,z);r+=`<rect x="${(p-1.1).toFixed(1)}" y="${(q-0.6).toFixed(1)}" width="2.2" height="1.6" fill="#2E2A27" opacity=".5" transform="skewY(30 ${p} ${q})"/>`;}}
    const win=(face,a0,a1)=>{const zA=z0+0.55,zB=z1-0.55;let q='';
      const pts=face==='L'?[[a0,y1,zA],[a1,y1,zA],[a1,y1,zB],[a0,y1,zB]]:[[x1,a0,zA],[x1,a1,zA],[x1,a1,zB],[x1,a0,zB]];
      q+=f(pts,'#FFD27A',`opacity=".55" filter="url(#${id}h)"`);                                   // 창 밖으로 번지는 불빛
      q+=f(pts,`url(#${id}w)`)+f(pts,`url(#${id}g)`,'opacity=".55"');
      for(let z=zA+2.2;z<=zB+0.01;z+=2.2){const zz=z-0.25;q+=face==='L'?ln([a0+0.2,y1,zz],[a1-0.2,y1,zz],'#FFFDF2',2.4,'opacity=".95"'):ln([x1,a0+0.2,zz],[x1,a1-0.2,zz],'#FFFDF2',2.4,'opacity=".9"');}   // 천장 조명줄
      for(let z=zA+2.2;z<zB-0.3;z+=2.2)q+=face==='L'?ln([a0,y1,z],[a1,y1,z],'#ffffff',0.9,'opacity=".6"'):ln([x1,a0,z],[x1,a1,z],'#ffffff',0.9,'opacity=".6"');
      for(let t=a0+1.5;t<a1-0.2;t+=1.5)q+=face==='L'?ln([t,y1,zA],[t,y1,zB],'#ffffff',0.9,'opacity=".55"'):ln([x1,t,zA],[x1,t,zB],'#ffffff',0.9,'opacity=".55"');
      for(let t=a0+0.9;t<a1-0.6;t+=2.2){const[p,qq]=face==='L'?P(t,y1,zA):P(x1,t,zA);q+=`<rect x="${p-2}" y="${qq-S*1.3}" width="4" height="${S}" rx="2" fill="#5A4636" opacity=".45"/><circle cx="${p}" cy="${qq-S*1.5}" r="2.2" fill="#5A4636" opacity=".45"/>`;}
      q+=f(face==='L'?[[a0,y1,zA],[a1,y1,zA],[a1,y1,zA+0.12],[a0,y1,zA+0.12]]:[[x1,a0,zA],[x1,a1,zA],[x1,a1,zA+0.12],[x1,a0,zA+0.12]],'#FFF1C9');
      q+=f(pts,'none',`stroke="${o2.tag||'#E8B860'}" stroke-width="${o2.tag?2.6:1.6}"`);
      if(o2.tag){const tb=face==='L'?[[a0,y1,zB-0.75],[a1,y1,zB-0.75],[a1,y1,zB],[a0,y1,zB]]:[[x1,a0,zB-0.75],[x1,a1,zB-0.75],[x1,a1,zB],[x1,a0,zB]];q+=f(tb,o2.tag);
        if(o2.name&&face==='L'){q+=txL(a0+0.35,y1+0.01,zB-0.58,S*0.03,o2.name,'#ffffff',S*0.62,900);}}   // 입점사 간판 띠
      return q;};
    if(o2.winL)r+=win('L',o2.winL[0],o2.winL[1]);if(o2.winR)r+=win('R',o2.winR[0],o2.winR[1]);
    return r;};
  // 쑥 들어간 유리층: 바닥 판 + 안쪽 따뜻한 불빛 + 나무 천장띠 + 라인 조명 + 유리 난간
  const gap=(x0,y0,x1,y1,z0,z1,d=1)=>{let r=box(x0,y0,z0,x1,y1,z0+0.35,WH[0],WH[1],WH[2]);const X1=x1-d,Y1=y1-d,zb=z0+0.35;
    r+=f([[x0,Y1,zb],[X1,Y1,zb],[X1,Y1,z1],[x0,Y1,z1]],`url(#${id}w)`)+f([[X1,y0,zb],[X1,Y1,zb],[X1,Y1,z1],[X1,y0,z1]],`url(#${id}w)`,'opacity=".85"');
    for(let i=x0+1.2;i<X1;i+=1.8){const[p,q]=P(i,Y1,zb);r+=`<rect x="${p-2}" y="${q-S*1.3}" width="4" height="${S}" rx="2" fill="#5A4636" opacity=".5"/><circle cx="${p}" cy="${q-S*1.5}" r="2.2" fill="#5A4636" opacity=".5"/>`;}
    r+=f([[x0,Y1,zb],[X1,Y1,zb],[X1,Y1,z1],[x0,Y1,z1]],`url(#${id}g)`)+f([[X1,y0,zb],[X1,Y1,zb],[X1,Y1,z1],[X1,y0,z1]],`url(#${id}g)`);
    for(let i=x0+1.6;i<X1;i+=1.6)r+=ln([i,Y1,zb],[i,Y1,z1],'#ffffff',0.8,'opacity=".5"');
    r+=ln([x0,Y1,z1-0.6],[X1,Y1,z1-0.6],'#FFFDF2',2.4)+ln([X1,y0,z1-0.6],[X1,Y1,z1-0.6],'#FFFDF2',2.2);
    r+=f([[x0,Y1,z1-0.45],[X1,Y1,z1-0.45],[X1,Y1,z1],[x0,Y1,z1]],'#8A5B34')+f([[X1,y0,z1-0.45],[X1,Y1,z1-0.45],[X1,Y1,z1],[X1,y0,z1]],'#734A29');   // 나무 천장띠
    r+=f([[x0,y1,zb],[x1,y1,zb],[x1,y1,zb+0.9],[x0,y1,zb+0.9]],'#DDEFFF','opacity=".35" stroke="#ffffff" stroke-width=".8"')+f([[x1,y0,zb],[x1,y1,zb],[x1,y1,zb+0.9],[x1,y0,zb+0.9]],'#DDEFFF','opacity=".3" stroke="#ffffff" stroke-width=".8"');
    return r;};
  const led=(x0,y0,x1,y1,z)=>ln([x0,y1,z],[x1,y1,z],'#FFD27A',3,`filter="url(#${id}b)"`)+ln([x1,y0,z],[x1,y1,z],'#FFD27A',3,`filter="url(#${id}b)"`)+ln([x0,y1,z],[x1,y1,z],'#FFF1C9',1.1)+ln([x1,y0,z],[x1,y1,z],'#FFF1C9',1.1);
  const slab=(x0,y0,x1,y1,z,t=0.5)=>box(x0,y0,z,x1,y1,z+t,WH[0],WH[1],WH[2]);
  if(o.village){   // 빌리지: 넓은 땅 + 협력사 거리
    s+=f([[-14,-16,0],[52,-16,0],[52,30,0],[-14,30,0]],'#26314D');
    for(let i=-14;i<52;i+=3)s+=ln([i,-16,0],[i,30,0],'#ffffff08');for(let j=-16;j<30;j+=3)s+=ln([-14,j,0],[52,j,0],'#ffffff08');
    s+=f([[21,-16,0],[24,-16,0],[24,30,0],[21,30,0]],'#3A4566');for(let j=-15;j<30;j+=2.5)s+=f([[22.35,j,0.01],[22.65,j,0.01],[22.65,j+1.2,0.01],[22.35,j+1.2,0.01]],'#E8D9A8','opacity=".55"');
    s+=f([[-14,20,0],[52,20,0],[52,23,0],[-14,23,0]],'#3A4566');for(let i=-13;i<52;i+=2.5)s+=f([[i,21.35,0.01],[i+1.2,21.35,0.01],[i+1.2,21.65,0.01],[i,21.65,0.01]],'#E8D9A8','opacity=".55"');
  }
  // 땅 · 주차 · 잔디
  s+=f([[-8,-7,0],[26,-7,0],[26,22,0],[-8,22,0]],'#2E3A57');for(let i=-7;i<26;i+=2.5)s+=ln([i,-7,0],[i,22,0],'#ffffff0b');for(let j=-6;j<22;j+=2.5)s+=ln([-8,j,0],[26,j,0],'#ffffff0b');
  s+=f([[-8,16,0],[26,16,0],[26,22,0],[-8,22,0]],'#2D5A40');
  for(let i=1;i<14;i+=3)s+=ln([i,12.5,0.02],[i,15.5,0.02],'#ffffff66',1.2);   // 주차선
  // 1층 = 두 동을 하나로 묶는 넓은 기단: 어두운 벽돌 코어 + 통유리 로비·카페 + 앞쪽 필로티(주차) + 한 장의 슬래브
  s+=box(0.5,5.5,0,6,11.2,3.4,DK[0],DK[1],DK[2]);for(let z=0.3;z<3.4;z+=0.3)s+=ln([0.5,11.2,z],[6,11.2,z],'#00000025',0.6);
  s+=box(6.6,-0.6,0,17.6,10.6,3.2,'#FBE6BE',`url(#${id}w)`,`url(#${id}w)`);
  s+=f([[6.6,10.6,0],[17.6,10.6,0],[17.6,10.6,3.2],[6.6,10.6,3.2]],`url(#${id}g)`)+f([[17.6,-0.6,0],[17.6,10.6,0],[17.6,10.6,3.2],[17.6,-0.6,3.2]],`url(#${id}g)`);
  for(let i=8;i<17.6;i+=1.6)s+=ln([i,10.6,0],[i,10.6,3.2],'#ffffff',0.8,'opacity=".55"');for(let j=1;j<10.6;j+=1.6)s+=ln([17.6,j,0],[17.6,j,3.2],'#ffffff',0.8,'opacity=".55"');
  for(let i=7.6;i<17;i+=2.4){const[p,q]=P(i,10.6,0);s+=`<rect x="${p-2}" y="${q-S*1.3}" width="4" height="${S}" rx="2" fill="#5A4636" opacity=".45"/><circle cx="${p}" cy="${q-S*1.5}" r="2.2" fill="#5A4636" opacity=".45"/>`;}
  for(const [x,y] of [[0.3,12.6],[6.3,12.6],[12.3,12.6],[18.2,12.6],[18.2,6],[18.2,-1]])s+=box(x-0.25,y-0.25,0,x+0.25,y+0.25,3.4,WH[0],WH[1],WH[2]);
  s+=slab(-0.6,-1.4,18.6,13,3.4,0.6)+led(-0.6,-1.4,18.6,13,3.38);
  s+=txL(1,13,3.55,S*0.12,'EARNINGPLACE','#C9A15B',S*0.62,900);
  s+=man(4,14,0,'#60A5FA')+man(9,15.2,0,'#F472B6')+man(19.5,9,0,'#FBBF24')+man(14,12,0,'#34D399');
  // 기단 옥상 정원 (두 동 사이)
  s+=f([[9.4,6.8,4],[18.4,6.8,4],[18.4,12.8,4],[9.4,12.8,4]],'#4E8F64');for(const [x,y,r] of [[11,9,0.7],[13.5,11,0.8],[16,8.5,0.75],[17.5,11.8,0.6],[10.5,12,0.6]])s+=tree(x,y,4,r);
  // A동: 리츠종합클린 + 리츠부동산은 바로 붙여 '리츠' 한 덩어리처럼 → 라운지 → 아고 → 라운지 → 본사
  s+=stone(-0.5,3.5,9,12.5,4,11.2,{winL:[0.4,8.1],perfR:[4.2,11.8],tag:'#16347A',name:'RITZ CLEAN'});
  s+=stone(0.2,3.7,9.4,12,11.2,17.8,{perfL:[0.7,3.9],winL:[4.3,8.9],winR:[4.3,11.4],tag:'#5B2D9C',name:'RITZ'});
  s+=ln([0.2,12,11.2],[9.4,12,11.2],'#C9A15B',2)+ln([9.4,3.7,11.2],[9.4,12,11.2],'#C9A15B',2);   // 두 리츠 사이 놋쇠 띠
  s+=gap(0.3,4,9,11.6,17.8,20.4,1);s+=led(0.3,4,8,10.6,20.35);
  s+=stone(0,4.3,8.4,11.8,20.4,27,{winL:[0.6,7.8],winR:[4.9,11.2],tag:'#1F6B4A',name:'AHGO STUDIO'});
  s+=gap(0.4,4.6,8.2,11.6,27,29.6,1);s+=led(0.4,4.6,7.2,10.6,29.55);
  s+=stone(0.8,4.8,8.8,11.4,29.6,36.2,{perfL:[1.3,4.2],winL:[4.6,8.3],winR:[5.2,10.9],tag:'#1B2240',name:'HQ'});
  s+=box(2,6.2,36.2,5.8,10,37.2,WH[0],WH[1],WH[2]);
  for(const [x,y,r] of [[1.6,5.5,0.7],[8.1,5.8,0.6],[1.7,10.8,0.65],[8,10.6,0.75],[4.8,10.9,0.6]])s+=tree(x,y,36.2,r);
  // B동: 하나의 단단한 2층 박스 (모서리 통창) + 옥상 테라스·퍼걸러 — A동보다 낮아 단차
  s+=stone(10.4,-0.8,17.8,6.4,4,7.9,{winL:[10.9,17.3],winR:[-0.3,5.9],tag:'#0F766E',name:'HAJIN LABEL'});   // 옆동 1층 = 하진 레이블 (정원 앞 자기 매장)
  s+=box(10.3,-0.9,7.9,17.9,6.5,8.2,WH[0],WH[1],WH[2]);
  s+=stone(10.4,-0.8,17.8,6.4,8.2,14.2,{winL:[10.9,17.3],winR:[-0.3,5.9],tag:'#B8893E',name:'EDU · OFFICE'});
  s+=box(10.2,-1,14.2,18,6.6,14.6,WH[0],WH[1],WH[2]);
  s+=f([[10.6,-0.6,14.6],[17.6,-0.6,14.6],[17.6,6.2,14.6],[10.6,6.2,14.6]],'#C9B497');
  for(let i=11.2;i<17.4;i+=0.7)s+=box(i,1.4,16.6,i+0.18,5.6,16.8,'#8A5B34','#734A29','#5E3C21');   // 퍼걸러 살
  for(const [x,y] of [[11.2,1.4],[17.2,1.4],[11.2,5.6],[17.2,5.6]])s+=box(x-0.12,y-0.12,14.6,x+0.12,y+0.12,16.6,'#8A5B34','#734A29','#5E3C21');
  for(const [x,y,r] of [[11.4,-0.1,0.7],[17,0,0.7],[12.6,5.9,0.55],[16.4,5.9,0.55]])s+=tree(x,y,14.6,r);
  s+=man(13.5,3.6,14.6,'#F59E0B',0.8)+man(15.2,4.1,14.6,'#60A5FA',0.8);
  // 하진 레이블 사무실 강조 (옆동 1층)
  if(o.hi==='hajin'){const g=`stroke="#2DD4BF" stroke-width="5" fill="none" filter="url(#${id}h)"`;
    s+=f([[10.4,6.4,4],[17.8,6.4,4],[17.8,6.4,7.9],[10.4,6.4,7.9]],'none',g)+f([[17.8,-0.8,4],[17.8,6.4,4],[17.8,6.4,7.9],[17.8,-0.8,7.9]],'none',g);
    s+=f([[10.4,6.4,4],[17.8,6.4,4],[17.8,6.4,7.9],[10.4,6.4,7.9]],'none','stroke="#5EEAD4" stroke-width="2.2"')+f([[17.8,-0.8,4],[17.8,6.4,4],[17.8,6.4,7.9],[17.8,-0.8,7.9]],'none','stroke="#5EEAD4" stroke-width="2.2"');
    const[px,py]=P(14.1,6.4,8.4);s+=`<g transform="translate(${px.toFixed(1)},${py.toFixed(1)})"><line x1="0" y1="0" x2="0" y2="-46" stroke="#5EEAD4" stroke-width="1.6"/><rect x="${-S*9}" y="-68" width="${S*18}" height="${S*2.4}" rx="${S*1.2}" fill="#0F766E" stroke="#5EEAD4" stroke-width="1.4"/><text x="0" text-anchor="middle" textLength="${S*15.6}" lengthAdjust="spacingAndGlyphs" y="${-68+S*1.62}" font-size="${S*1.15}" font-weight="900" fill="#fff" font-family="Noto Sans KR,sans-serif">📍 내 사무실 · HAJIN LABEL</text></g>`;}
  if(o.village){   // 협력사 거리 (오른쪽) + 광장
    const shop=(x,y,w,d,h,c,name)=>{let r=box(x,y,0,x+w,y+d,h,'#EFE9DF','#DCD3C5','#C2B7A6');
      r+=f([[x+0.4,y+d,0.3],[x+w-0.4,y+d,0.3],[x+w-0.4,y+d,h*0.62],[x+0.4,y+d,h*0.62]],`url(#${id}w)`)+f([[x+0.4,y+d,0.3],[x+w-0.4,y+d,0.3],[x+w-0.4,y+d,h*0.62],[x+0.4,y+d,h*0.62]],`url(#${id}g)`);
      r+=f([[x+w,y+0.4,0.3],[x+w,y+d-0.4,0.3],[x+w,y+d-0.4,h*0.62],[x+w,y+0.4,h*0.62]],`url(#${id}w)`,'opacity=".85"');
      r+=f([[x-0.1,y+d,h*0.64],[x+w+0.1,y+d,h*0.64],[x+w+0.1,y+d+0.9,h*0.52],[x-0.1,y+d+0.9,h*0.52]],c);   // 차양
      r+=f([[x+0.3,y+d,h*0.7],[x+w-0.3,y+d,h*0.7],[x+w-0.3,y+d,h-0.3],[x+0.3,y+d,h-0.3]],c)+txL(x+0.6,y+d+0.01,h*0.74,S*0.04,name,'#ffffff',S*0.95,900);
      return r;};
    const lot=(x,y,w,d)=>f([[x,y,0.02],[x+w,y,0.02],[x+w,y+d,0.02],[x,y+d,0.02]],'#ffffff08','stroke="#ffffff55" stroke-width="1.4" stroke-dasharray="6 5"')+txL(x+0.8,y+d,0.6,S*0.05,'입점 대기','#ffffff99',S*0.95,800);
    s+=lot(34,-12,8,6)+lot(43,-12,7,6)+lot(43,-3,7,6);
    s+=shop(25.5,-12,7,6,6.5,'#B45309','임상욱팀')+shop(34,-3,8,6,5.5,'#64748B','협력사 2');
    s+=lot(25.5,-3,7,6);
    // 광장 분수
    const[fx,fy]=P(33,12,0);s+=`<ellipse cx="${fx}" cy="${fy}" rx="${S*4.6*1.32}" ry="${S*2.3*1.32}" fill="#3B5A8C" stroke="#E8EEF7" stroke-width="2"/><ellipse cx="${fx}" cy="${fy}" rx="${S*2.4*1.32}" ry="${S*1.2*1.32}" fill="#7FB4E8" opacity=".8"/><rect x="${fx-2}" y="${fy-S*2.4}" width="4" height="${S*2.4}" fill="#E8EEF7"/><circle cx="${fx}" cy="${fy-S*2.6}" r="${S*0.6}" fill="#BFE3FF" opacity=".8"/>`;
    for(const [x,y,r] of [[27,7,1.1],[39,8,1.2],[27,16.5,1],[40,16.5,1.1],[46,6,1.2],[47,14,1],[30,25,1.1],[10,25,1.2],[-4,25,1],[44,25,1.2]])s+=tree(x,y,0,r);
    s+=man(31,9.5,0,'#F472B6')+man(36,14,0,'#60A5FA')+man(29,14.5,0,'#FBBF24')+man(38,10,0,'#34D399');
  }
  // 바깥 나무
  for(const [x,y,r] of [[-5,17,1.2],[-2,19,1],[5,19.5,1.1],[13,18.5,1.2],[20,15,1.1],[21,4,1.1],[22,9,1.3]]) s+=tree(x,y,0,r);
  return `<svg width="${W}" height="${H}" viewBox="${o.vb||('0 120 '+W+' '+(H-120))}">${s}</svg>`;}

H.village = o => landmark6(Object.assign({id:'EV', village:true, w:1200, h:760, S:7.2, oy:430, ox:430, k:1.32, vb:'0 170 1200 560'}, o||{}));
H.landmark = o => landmark6(Object.assign({id:'EP', w:860, h:780, S:12.2, oy:520, ox:390, k:1.32}, o||{}));
// 빌리지 크게 보기 (전체 화면)
H.ACT = H.ACT || {};
H.ACT.opiVillage = () => { document.getElementById('opvil')?.remove(); const d = document.createElement('div'); d.id = 'opvil';
  d.innerHTML = `<div class="vh"><b>🏘 오피니 빌리지</b><small>어닝플레이스 빌딩 · 협력사 거리 · 광장</small><button type="button" aria-label="닫기">✕</button></div><div class="vb">${H.village()}</div>
    <div class="vl"><span><i style="background:#16347A"></i>리츠종합클린</span><span><i style="background:#5B2D9C"></i>리츠부동산</span><span><i style="background:#1F6B4A"></i>아고스튜디오</span><span><i style="background:#1B2240;box-shadow:0 0 0 1.5px #FCD34D"></i>본사</span><span><i style="background:#0F766E"></i>하진 레이블</span><span><i style="background:#B8893E"></i>교육·공유오피스</span><span><i style="background:#B45309"></i>협력사</span></div>`;
  d.addEventListener('click', e => { if (e.target.closest('button') || e.target === d) d.remove(); }); document.body.appendChild(d); };
})(window.HQ);
