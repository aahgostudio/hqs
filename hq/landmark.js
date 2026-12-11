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


// 1205x 빌리지 블럭 채우기: 샵(지금 모양 + 개성) · 입점 예정 칸 · 게이트 · 가로등 · 줄 조명 · 나무 · 사람
function vBuild(o,I,Q,id,S){const {f,box,ln,txL,tree,man,P}=I;const V=o.vs,{C,disc}=V;const add=(d,fn)=>Q.push([d,fn]);
  const shop=(x,y,w,d,h,c,name,o2={})=>{const wall=o2.brick?['#7A4E3C','#6A4334','#57372A']:o2.dark?['#3F4656','#343B49','#2A303C']:['#EFE9DF','#DCD3C5','#C2B7A6'];let r=box(x,y,0,x+w,y+d,h,wall[0],wall[1],wall[2]);
    if(o2.brick)for(let z=0.35;z<h;z+=0.35)r+=ln([x,y+d,z],[x+w,y+d,z],'#00000030',0.5)+ln([x+w,y,z],[x+w,y+d,z],'#00000030',0.5);
    const gz=h*0.6,gl=`url(#${id}w)`;
    r+=f([[x+0.4,y+d,0.3],[x+w-0.4,y+d,0.3],[x+w-0.4,y+d,gz],[x+0.4,y+d,gz]],gl)+f([[x+0.4,y+d,0.3],[x+w-0.4,y+d,0.3],[x+w-0.4,y+d,gz],[x+0.4,y+d,gz]],`url(#${id}g)`);
    for(let i=x+1.5;i<x+w-0.4;i+=1.5)r+=ln([i,y+d,0.3],[i,y+d,gz],'#3B2A20',1);
    r+=f([[x+w,y+0.5,0.3],[x+w,y+d-0.5,0.3],[x+w,y+d-0.5,gz],[x+w,y+0.5,gz]],gl,'opacity=".85"');for(let j=y+1.4;j<y+d-0.5;j+=1.4)r+=ln([x+w,j,0.3],[x+w,j,gz],'#3B2A20',1);
    r+=f([[x-0.1,y+d,gz+0.1],[x+w+0.1,y+d,gz+0.1],[x+w+0.1,y+d+1,gz-0.5],[x-0.1,y+d+1,gz-0.5]],c);for(let i=x;i<x+w;i+=0.9)r+=f([[i,y+d+0.01,gz+0.1],[i+0.45,y+d+0.01,gz+0.1],[i+0.45,y+d+1.01,gz-0.5],[i,y+d+1.01,gz-0.5]],'#ffffff','opacity=".22"');
    r+=f([[x+0.3,y+d,gz+0.5],[x+w-0.3,y+d,gz+0.5],[x+w-0.3,y+d,h-0.3],[x+0.3,y+d,h-0.3]],c)+txL(x+0.5,y+d+0.01,gz+0.7,S*0.03,name,'#ffffff',S*(name.length>6?0.62:0.8),900);
    r+=box(x-0.15,y-0.15,h,x+w+0.15,y+d+0.15,h+0.3,'#F4EFE6','#DCD3C5','#C2B7A6');
    if(o2.terrace)for(const[a,b,pc]of[[x+1.4,y+1.4,c],[x+w-1.4,y+d-1.6,'#F4EFE6']]){const[p,q]=P(a,b,h+0.3),[p2,q2]=P(a,b,h+2.1);r+=`<line x1="${p}" y1="${q}" x2="${p2}" y2="${q2}" stroke="#E5E7EB" stroke-width="1.1"/><path d="M${p2-S*1.3},${q2+3} Q${p2},${q2-S*0.8} ${p2+S*1.3},${q2+3}z" fill="${pc}"/>`;}
    if(o2.roofTree)r+=tree(x+w/2,y+d/2,h+0.3,0.6);
    return r;};
  const lot=(x,y,w,d,col)=>{let r=f([[x,y,0.04],[x+w,y,0.04],[x+w,y+d,0.04],[x,y+d,0.04]],'#ffffff08',`stroke="${col}" stroke-width="1.2" stroke-dasharray="5 4" opacity=".9"`);
    const[p,q]=P(x+w/2,y+d/2,0);r+=`<text x="${p}" y="${q+3}" text-anchor="middle" font-size="${S*0.95}" font-weight="800" fill="#E8D9A8" opacity=".8" font-family="Noto Sans KR,sans-serif">입점 예정</text>`;return r;};
  const gas=(x,y)=>{const[a,b]=P(x,y,0),[c,d]=P(x,y,3.4);return {s:`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#2A2E38" stroke-width="1.3"/><circle cx="${c+3}" cy="${d+1}" r="${S*1.4}" fill="#FFD9A0" opacity=".28" filter="url(#${id}h)"/><path d="M${c},${d} h5" stroke="#2A2E38" stroke-width="1.3"/><rect x="${c+2.2}" y="${d}" width="3.4" height="1.4" rx=".6" fill="#FFF1D0"/>`,top:[c,d-0.5]};};
  const string=(p1,p2)=>{const[mx,my]=[(p1[0]+p2[0])/2,(p1[1]+p2[1])/2+12];let r=`<path d="M${p1[0]},${p1[1]} Q${mx},${my} ${p2[0]},${p2[1]}" fill="none" stroke="#1B1F2A" stroke-width=".6" opacity=".8"/>`;for(let t=0.08;t<0.95;t+=0.1){const x=(1-t)*(1-t)*p1[0]+2*(1-t)*t*mx+t*t*p2[0],y=(1-t)*(1-t)*p1[1]+2*(1-t)*t*my+t*t*p2[1];r+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="#FFD27A" opacity=".45" filter="url(#${id}b)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1" fill="#FFF4D0"/>`;}return r;};
  const gate=(x,y,nm,col)=>{let r=box(x-0.3,y-0.3,0,x+0.3,y+0.3,4.6,'#F4EFE6','#DCD3C5','#C2B7A6')+box(x+7.7,y-0.3,0,x+8.3,y+0.3,4.6,'#F4EFE6','#DCD3C5','#C2B7A6');
    r+=box(x-0.6,y-0.4,4.6,x+8.6,y+0.4,5.9,col,col,'#00000055');const[p,q]=P(x+4,y+0.41,4.85);r+=`<text transform="matrix(0.866,0.5,0,1,${p.toFixed(1)},${q.toFixed(1)})" text-anchor="middle" font-size="${S*0.85}" font-weight="900" fill="#fff" font-family="Noto Sans KR,sans-serif">${nm}</text>`;return r;};
  // 1205y 아울렛형 건물: 층수 · 지붕(박공/뾰족탑/평지붕) · 창문 불빛 · 1층 쇼윈도 · 차양 · 간판
  const WIN=['#FFD98A','#FFE6A8','#3B4A63','#FFD98A','#FFC870'];
  const bld=(x,y,w,d,fl,o2)=>{const h=fl*2.2+0.4,c=o2.c,X=x+w,Y=y+d,xm=x+w/2,ym=y+d/2,r=o2.r||Math.min(w,d)*0.42;let s=box(x,y,0,X,Y,h,c[0],c[1],c[2]);
    if(o2.brick)for(let z=0.5;z<h;z+=0.45)s+=ln([x,Y,z],[X,Y,z],'#00000026',0.5)+ln([X,y,z],[X,Y,z],'#00000026',0.5);
    if(o2.glass){s+=f([[x+0.2,Y,0.3],[X-0.2,Y,0.3],[X-0.2,Y,h-0.3],[x+0.2,Y,h-0.3]],'#3E6E9E','opacity=".85"')+f([[X,y+0.2,0.3],[X,Y-0.2,0.3],[X,Y-0.2,h-0.3],[X,y+0.2,h-0.3]],'#2F5A86','opacity=".85"');
      for(let k=1;k<fl;k++)s+=ln([x,Y,k*2.2+0.4],[X,Y,k*2.2+0.4],'#CFE3F5',0.8)+ln([X,y,k*2.2+0.4],[X,Y,k*2.2+0.4],'#CFE3F5',0.8);
      for(let i=x+1.2;i<X;i+=1.2)s+=ln([i,Y,0.3],[i,Y,h-0.3],'#CFE3F566',0.5);for(let j=y+1.2;j<Y;j+=1.2)s+=ln([X,j,0.3],[X,j,h-0.3],'#CFE3F566',0.5);
      for(let k=1;k<fl;k++)for(let i=x+0.6,n=0;i<X-0.6;i+=1.2,n++)if((n+k)%3)s+=f([[i,Y,k*2.2+0.7],[i+0.9,Y,k*2.2+0.7],[i+0.9,Y,k*2.2+2.2],[i,Y,k*2.2+2.2]],'#FFE6A8','opacity=".55"');}
    else for(let k=1;k<fl;k++){const z0=k*2.2+0.7;let n=0;for(let i=x+0.55;i+0.75<X-0.3;i+=1.35,n++)s+=f([[i,Y,z0],[i+0.75,Y,z0],[i+0.75,Y,z0+1.15],[i,Y,z0+1.15]],WIN[(n+k*2+(x|0))%5])+(o2.shut?f([[i-0.22,Y,z0],[i,Y,z0],[i,Y,z0+1.15],[i-0.22,Y,z0+1.15]],o2.shut)+f([[i+0.75,Y,z0],[i+0.97,Y,z0],[i+0.97,Y,z0+1.15],[i+0.75,Y,z0+1.15]],o2.shut):'');
      n=1;for(let j=y+0.55;j+0.75<Y-0.3;j+=1.35,n++)s+=f([[X,j,z0],[X,j+0.75,z0],[X,j+0.75,z0+1.15],[X,j,z0+1.15]],WIN[(n+k+(y|0))%5],'opacity=".9"');
      if(o2.bal&&k===1)s+=f([[x+0.3,Y+0.5,z0-0.1],[X-0.3,Y+0.5,z0-0.1],[X-0.3,Y+0.5,z0+0.5],[x+0.3,Y+0.5,z0+0.5]],'none','stroke="#1B1F2A" stroke-width=".8"')+f([[x+0.3,Y,z0-0.1],[X-0.3,Y,z0-0.1],[X-0.3,Y+0.5,z0-0.1],[x+0.3,Y+0.5,z0-0.1]],'#E5E7EB');}
    // 1층 쇼윈도 + 차양 + 간판 (앞면 y 또는 옆면 x)
    const gl=`url(#${id}w)`;if(o2.face!=='x'){s+=f([[x+0.35,Y,0.15],[X-0.35,Y,0.15],[X-0.35,Y,1.75],[x+0.35,Y,1.75]],gl);for(let i=x+1.3;i<X-0.35;i+=1.3)s+=ln([i,Y,0.15],[i,Y,1.75],'#3B2A20',0.9);
        if(o2.aw){s+=f([[x+0.1,Y,2.05],[X-0.1,Y,2.05],[X-0.1,Y+0.9,1.55],[x+0.1,Y+0.9,1.55]],o2.aw);for(let i=x+0.1;i<X-0.1;i+=0.8)s+=f([[i,Y+0.01,2.05],[i+0.4,Y+0.01,2.05],[i+0.4,Y+0.91,1.55],[i,Y+0.91,1.55]],'#fff','opacity=".25"');}
        if(o2.nm)s+=f([[x+0.25,Y+0.02,2.12],[X-0.25,Y+0.02,2.12],[X-0.25,Y+0.02,2.72],[x+0.25,Y+0.02,2.72]],o2.sg||'#1B1F2A')+txL(x+0.45,Y+0.03,2.25,0,o2.nm,'#FFF4D0',S*(o2.nm.length>5?0.6:0.72),900);}
    else{s+=f([[X,y+0.35,0.15],[X,Y-0.35,0.15],[X,Y-0.35,1.75],[X,y+0.35,1.75]],gl);for(let j=y+1.3;j<Y-0.35;j+=1.3)s+=ln([X,j,0.15],[X,j,1.75],'#3B2A20',0.9);
        if(o2.aw){s+=f([[X,y+0.1,2.05],[X,Y-0.1,2.05],[X+0.9,Y-0.1,1.55],[X+0.9,y+0.1,1.55]],o2.aw);for(let j=y+0.1;j<Y-0.1;j+=0.8)s+=f([[X+0.01,j,2.05],[X+0.01,j+0.4,2.05],[X+0.91,j+0.4,1.55],[X+0.91,j,1.55]],'#fff','opacity=".25"');}
        if(o2.nm)s+=f([[X+0.02,y+0.25,2.12],[X+0.02,Y-0.25,2.12],[X+0.02,Y-0.25,2.72],[X+0.02,y+0.25,2.72]],o2.sg||'#1B1F2A')+I.txR(X+0.03,Y-0.45,2.25,0,o2.nm,'#FFF4D0',S*(o2.nm.length>5?0.6:0.72),900);}
    // 지붕
    const rf=o2.rf||'#5B3A2E',rf2=o2.rf2||'#7A4E3C';
    if(o2.roof==='gy')s+=f([[x,y,h],[x,Y,h],[xm,Y,h+r],[xm,y,h+r]],rf)+f([[xm,y,h+r],[xm,Y,h+r],[X,Y,h],[X,y,h]],rf2)+f([[x,Y,h],[X,Y,h],[xm,Y,h+r]],c[1])+(o2.clock?'':f([[xm-0.35,Y+0.01,h+r*0.25],[xm+0.35,Y+0.01,h+r*0.25],[xm+0.35,Y+0.01,h+r*0.6],[xm-0.35,Y+0.01,h+r*0.6]],'#FFD98A'));
    else if(o2.roof==='gx')s+=f([[x,y,h],[X,y,h],[X,ym,h+r],[x,ym,h+r]],rf)+f([[x,ym,h+r],[X,ym,h+r],[X,Y,h],[x,Y,h]],rf2)+f([[X,y,h],[X,Y,h],[X,ym,h+r]],c[2]);
    else if(o2.roof==='spire'){const ap=[xm,ym,h+r*2.4];s+=f([[x,Y,h],[X,Y,h],ap],rf2)+f([[X,y,h],[X,Y,h],ap],rf);const[a,b]=P(...ap);s+=`<line x1="${a}" y1="${b}" x2="${a}" y2="${b-S*1.6}" stroke="#E8D9A8" stroke-width="1.2"/><circle cx="${a}" cy="${b-S*1.7}" r="2" fill="#FFD98A"/>`;}
    else if(o2.roof==='mans'){const t=0.9;s+=f([[x,Y,h],[X,Y,h],[X-t,Y-t,h+1.5],[x+t,Y-t,h+1.5]],rf2)+f([[X,y,h],[X,Y,h],[X-t,Y-t,h+1.5],[X-t,y+t,h+1.5]],rf)+f([[x+t,y+t,h+1.5],[X-t,y+t,h+1.5],[X-t,Y-t,h+1.5],[x+t,Y-t,h+1.5]],c[0]);
      for(let i=x+1.4;i<X-1;i+=1.8){const[a,b]=P(i,Y-t*0.45,h+0.75);s+=`<rect x="${(a-2).toFixed(1)}" y="${(b-4).toFixed(1)}" width="4" height="5" fill="#FFD98A"/>`;}}
    else s+=box(x-0.12,y-0.12,h,X+0.12,Y+0.12,h+0.35,o2.cap||'#F4EFE6','#DCD3C5','#C2B7A6');
    if(o2.clock){const[a,b]=P(xm,Y,h-1.1);s+=`<circle cx="${a}" cy="${b}" r="${S*0.95}" fill="#FFF4D0" stroke="#3B2A20" stroke-width="1.2"/><line x1="${a}" y1="${b}" x2="${a}" y2="${b-S*0.6}" stroke="#3B2A20" stroke-width="1.1"/><line x1="${a}" y1="${b}" x2="${a+S*0.45}" y2="${b+S*0.15}" stroke="#3B2A20" stroke-width="1.1"/>`;}
    if(o2.screen){s+=f([[x+0.6,Y+0.03,h-3.6],[X-0.6,Y+0.03,h-3.6],[X-0.6,Y+0.03,h-0.6],[x+0.6,Y+0.03,h-0.6]],'#0B1020')+f([[x+0.9,Y+0.04,h-3.3],[X-0.9,Y+0.04,h-3.3],[X-0.9,Y+0.04,h-0.9],[x+0.9,Y+0.04,h-0.9]],`url(#${id}sc)`)+txL(x+1.3,Y+0.05,h-2.4,0,'LIVE ●','#fff',S*0.9,900);}
    if(o2.wood){for(let j=y+0.5;j<Y-0.3;j+=0.45)s+=ln([X+0.02,j,2.9],[X+0.02,j,h-0.2],'#8A5B34',0.9);}
    if(o2.terr){s+=f([[x+0.2,Y-0.2,h+0.35],[X-0.2,Y-0.2,h+0.35],[X-0.2,Y-0.2,h+0.9],[x+0.2,Y-0.2,h+0.9]],'#CFE3F5','opacity=".35"')+f([[X-0.2,y+0.2,h+0.35],[X-0.2,Y-0.2,h+0.35],[X-0.2,Y-0.2,h+0.9],[X-0.2,y+0.2,h+0.9]],'#CFE3F5','opacity=".35"');const[ua,ub]=P(xm,ym,h+0.35),[ua2,ub2]=P(xm,ym,h+2.2);s+=`<line x1="${ua}" y1="${ub}" x2="${ua2}" y2="${ub2}" stroke="#E5E7EB" stroke-width=".9"/><path d="M${ua2-S*1.1},${ub2+3} Q${ua2},${ub2-S*0.8} ${ua2+S*1.1},${ub2+3}z" fill="${o2.aw||'#F4EFE6'}"/>`;}
    if(o2.roofTree)s+=tree(xm,ym,h+0.35,0.55);
    return s;};
  const lot2=(x,y,w,d,col,face)=>{let r=f([[x,y,0.05],[x+w,y,0.05],[x+w,y+d,0.05],[x,y+d,0.05]],'#ffffff0a',`stroke="${col}" stroke-width="1.3" stroke-dasharray="5 4"`);const[p,q]=P(x+w/2,y+d/2,0);
    r+=`<text x="${p}" y="${q-2}" text-anchor="middle" font-size="${S*0.9}" font-weight="900" fill="#E8D9A8" font-family="Noto Sans KR,sans-serif">입점 예정</text><text x="${p}" y="${q+S*1.2}" text-anchor="middle" font-size="${S*0.6}" font-weight="700" fill="#E8D9A8" opacity=".7" font-family="Noto Sans KR,sans-serif">FOR LEASE</text>`;return r;};
  const umb=(x,y,c)=>{const[a,b]=P(x,y,0),[a2,b2]=P(x,y,2.4);return `<ellipse cx="${a}" cy="${b}" rx="${S*1.3}" ry="${S*0.6}" fill="#0004"/><line x1="${a}" y1="${b}" x2="${a2}" y2="${b2}" stroke="#E5E7EB" stroke-width="1"/><path d="M${a2-S*1.5},${b2+4} Q${a2},${b2-S*1.1} ${a2+S*1.5},${b2+4}z" fill="${c}"/><path d="M${a2-S*0.5},${b2+2} Q${a2},${b2-S*1} ${a2+S*0.5},${b2+2}z" fill="#ffffff55"/>`;};
  // 구역별 스타일 (아울렛 참고: 블럭마다 건축 테마가 다름)
  const ST={
    '부동산 협력 블럭':{u:{roof:'gy',brick:1,shut:'#3B1F66'},anchor:{fl:5,roof:'spire',c:['#E9E1F4','#CBB8E6','#A58CCF'],rf:'#3B1F66',rf2:'#5B2D9C'},pal:[['#E9E1F4','#D9C7EE','#B9A3DB'],['#F4EFE6','#E5DCCF','#CDBFA6'],['#C9B3E8','#A98DD6','#8E6CC0']],rf:'#3B1F66',rf2:'#5B2D9C'},
    '청소 협력 블럭':{u:{roof:'flat',glass:1},anchor:{fl:5,glass:1,c:['#DCE7F5','#A9C2E3','#7E9CC8'],cap:'#16347A'},pal:[['#F1F5FA','#DCE6F2','#BACADF'],['#E2E8F0','#CBD5E1','#94A3B8'],['#F1F5FA','#DCE6F2','#BACADF']]},
    '교육 커뮤니티 블럭':{u:{roof:'gx',brick:1},anchor:{fl:6,roof:'spire',clock:1,brick:1,c:['#B5654A','#9A4E37','#7E3E2B'],rf:'#3B2A20',rf2:'#5B3A2E',w:5,d:5},pal:[['#B5654A','#9A4E37','#7E3E2B'],['#C47B5A','#A8623F','#8A4E31'],['#EFE6D2','#DCCFB4','#C2B394']],rf:'#3B2A20',rf2:'#5B3A2E'},
    '아고 협력 블럭':{u:{roof:'gy',bal:1},anchor:{fl:4,roof:'flat',screen:1,c:['#1F2937','#111827','#0B1020'],cap:'#1F6B4A'},pal:[['#FBCFE8','#F9A8D4','#EC79B4'],['#BBF7D0','#86EFAC','#4ADE80'],['#FEF08A','#FDE047','#EAB308'],['#BAE6FD','#7DD3FC','#38BDF8']],rf:'#1F6B4A',rf2:'#2E8B5E'},
    '푸드 · 라이프 거리':{u:{roof:'mans'},anchor:{fl:3,roof:'gx',c:['#F4E3C3','#E7CDA0','#CFAF7A'],rf:'#7A2E1A',rf2:'#9C3D22',w:10,d:6,aw:'#B45309'},pal:[['#F6E7CE','#EBD3AE','#D3B688'],['#F8D9C4','#EFC0A2','#D9A07D'],['#FFF1DB','#F4DEBA','#DCC196']],rf:'#5E2A1A',rf2:'#8A3B22'}};
  const PC=['#F472B6','#60A5FA','#FBBF24','#34D399','#A78BFA','#F87171'];let pi=0;
  const {qb,qd,GX,GY,RW,LP}=V;let ui=0;
  const AWS=['#B45309','#1F6B4A','#BE123C','#1D4ED8','#7C3AED','#0F766E'];
  const _along=(k,ts,side,st,names,col)=>{const[a,b,c]=SR[k];ts.forEach((t,i)=>{const[x,y]=qb(a,b,c,t),[tx,ty]=qd(a,b,c,t),nx=-ty*side,ny=tx*side;const w=st.w[i%st.w.length],d=st.d[i%st.d.length],off=2.8+(V.agOff||0)+Math.max(w,d)/2;
      const cx=x+nx*off,cy=y+ny*off,x0=cx-w/2,y0=cy-d/2,rx=-nx,ry=-ny;const face=ry>=rx?'y':'x';const nm=names[i]||'',fl=st.fl[i%st.fl.length];
      if(nm==='LOT')return add(x0+y0+w+d,()=>lotZ(x0,y0,w,d,col));
      const pal=st.pal[(ui++)%st.pal.length];let roof=st.roof[i%st.roof.length];if(roof==='gy'&&face==='x')roof='gx';else if(roof==='gx'&&face==='y')roof='gy';
      add(x0+y0+w+d,()=>bld(x0,y0,w,d,fl,Object.assign({},st.u,{c:pal,face,roof,rf:st.rf,rf2:st.rf2,aw:nm?col:AWS[(ui+i)%6],nm,sg:col})));
      const fx=face==='y'?x0+w/2:x0+w+1.5,fy=face==='y'?y0+d+1.5:y0+d/2;if(i%2===0)add(fx+fy,()=>umb(fx,fy,AWS[(i+2)%6]));else add(fx+fy,()=>man(fx,fy,0,PC[(pi++)%6],0.85));});};
  const lamps=pts=>{const G=pts.map(p=>({p,g:gas(p[0],p[1])}));G.forEach(o=>add(o.p[0]+o.p[1],()=>o.g.s));return G;};
  // 입점 예정 부지 (심시티 구역 색: 상업 파랑 · 생활 초록 · 체험 노랑)
  const lotZ=(x,y,w,d,col)=>{let r=f([[x,y,0.06],[x+w,y,0.06],[x+w,y+d,0.06],[x,y+d,0.06]],col,'opacity=".28"')+f([[x,y,0.065],[x+w,y,0.065],[x+w,y+d,0.065],[x,y+d,0.065]],'none',`stroke="${col}" stroke-width="1.4" stroke-dasharray="5 3"`);
    const[p,q]=P(x+w/2,y+d/2,0);const[a2,b2]=P(x+w*0.75,y+d*0.75,0),[a3,b3]=P(x+w*0.75,y+d*0.75,2.2);
    return r+`<line x1="${a2}" y1="${b2}" x2="${a3}" y2="${b3}" stroke="#E5E7EB" stroke-width="1"/><rect x="${a3-12}" y="${b3-7}" width="24" height="9" rx="1.5" fill="#FFF4D0"/><text x="${a3}" y="${b3}" text-anchor="middle" font-size="${S*0.85}" font-weight="900" fill="#1B2240" font-family="Noto Sans KR,sans-serif">입점 예정</text>`;};
  const ZC=['#3B82F6','#22C55E','#EAB308'];
  const tent=(x,y,c,nm)=>{let r=box(x-1.5,y-1.5,0,x+1.5,y+1.5,1.6,'#F4EFE6','#FFF6DC','#F1E3C2')+f([[x-1.5,y+1.5,0.2],[x+1.5,y+1.5,0.2],[x+1.5,y+1.5,1.3],[x-1.5,y+1.5,1.3]],`url(#${id}w)`,'opacity=".8"');
    const ap=[x,y,3.4];r+=f([[x-1.8,y+1.8,1.6],[x+1.8,y+1.8,1.6],ap],c)+f([[x+1.8,y-1.8,1.6],[x+1.8,y+1.8,1.6],ap],'#ffffff')+f([[x+1.8,y-1.8,1.6],[x+1.8,y+1.8,1.6],ap],c,'opacity=".55"');return r+txL(x-1.3,y+1.52,1.35,0,nm,'#1B2240',S*0.55,900);};
  const HP=[['#F8FAFC','#E2E8F0','#CBD5E1'],['#EDE6DA','#DCD2C2','#C2B6A2'],['#3F3A36','#2F2B28','#24211F']],GL=['#DCE7F5','#A9C2E3','#7E9CC8'];
  const up=(z,str)=>`<g transform="translate(0,${(-z*S).toFixed(1)})">${str}</g>`;
  const TW=[['#DCE7F5','#A9C2E3','#7E9CC8'],['#D5EEF0','#9FD3D8','#6FB3BA'],['#E5E7EB','#CBD5E1','#94A3B8'],['#2B3446','#1F2737','#141B28']];
  // 타워 6가지: 기본 · 셋백(위로 좁아짐) · 포디움+타워 · 쌍둥이+스카이브리지 · 사선 크라운 · 다크 골드
  const tower=(x,y,w,d,fl,v,face)=>{const g=TW[v%4],H=fl*2.2+0.4;
    if(v===1){const f1=Math.ceil(fl*0.55),h1=f1*2.2+0.4,i=w*0.18;return bld(x,y,w,d,f1,{c:g,glass:1,face,roof:'flat',cap:'#1B2240'})+up(h1+0.35,bld(x+i,y+i,w-2*i,d-2*i,fl-f1+1,{c:g,glass:1,face,roof:'flat',cap:'#1B2240',roofTree:1}));}
    if(v===2){const pd=2,hp=pd*2.2+0.4,i=w*0.22;return bld(x,y,w,d,pd,{c:['#F8FAFC','#E2E8F0','#CBD5E1'],face,roof:'flat',cap:'#8A5B34',terr:0,aw:'#1B2240'})+up(hp+0.35,bld(x+i,y+i*0.6,w-2*i,d-i*1.2,fl,{c:g,glass:1,face,roof:'flat',cap:'#1B2240'}));}
    if(v===3){const ww=w*0.42;let r=bld(x,y,ww,d,fl,{c:g,glass:1,face,roof:'flat',cap:'#1B2240'})+bld(x+w-ww,y,ww,d,fl-1,{c:g,glass:1,face,roof:'flat',cap:'#1B2240'});const zb=fl*2.2*0.6;return r+box(x+ww,y+d*0.3,zb,x+w-ww,y+d*0.7,zb+1.4,'#CFE3F5','#9FC3E3','#7FA9CF');}
    if(v===4)return bld(x,y,w,d,fl,{c:g,glass:1,face,roof:'gx',rf:'#9FC3E3',rf2:'#CFE3F5',r:d*0.5});
    if(v===5){let r=bld(x,y,w,d,fl,{c:TW[3],glass:1,face,roof:'flat',cap:'#B8893E'});return r+ln([x+w,y+d,0.3],[x+w,y+d,H],'#FCD34D',1.6)+ln([x+w,y,0.3],[x+w,y,H],'#FCD34D',1);}
    return bld(x,y,w,d,fl,{c:g,glass:1,face,roof:'flat',cap:'#1B2240',roofTree:1});};
  // 중층 상가 3가지: 기본 · 2단 적층 · L자
  const MP=[['#F8FAFC','#E2E8F0','#CBD5E1'],['#EDE6DA','#DCD2C2','#C2B6A2'],['#3F3A36','#2F2B28','#24211F'],['#E7C9B5','#D4A88C','#B8866A'],['#DDE6DA','#C3D2BF','#A3B8A0']];
  const mid=(x,y,w,d,fl,v,o2)=>{const c=MP[v%5];if(v%3===1&&fl>=2){const h1=(fl-1)*2.2+0.4;return bld(x,y,w,d,fl-1,Object.assign({},o2,{c,roof:'flat',terr:0}))+up(h1+0.35,bld(x+w*0.15,y,w*0.7,d*0.8,1,{c:MP[(v+2)%5],face:o2.face,roof:'flat',cap:'#8A5B34',terr:1,aw:o2.aw}));}
    if(v%3===2){return bld(x,y,w*0.55,d,fl,Object.assign({},o2,{c,roof:'flat',nm:''}))+bld(x+w*0.55,y+d*0.45,w*0.45,d*0.55,fl,Object.assign({},o2,{c,roof:'flat'}));}
    return bld(x,y,w,d,fl,Object.assign({},o2,{c,roof:'flat'}));};
  const nearLP=(x,y,r)=>{for(let t=0;t<=1;t+=0.02){const[px,py]=qb(LP[0],LP[1],LP[2],t);if(Math.hypot(px-x,py-y)<r)return 1;}return 0;};
  // 구역 (블럭 열마다 업종 · 차양 색 · 예시 샵 이름)
  const ZN=[{nm:'교육 존',c:'#B8893E',s:['창업반 강의실','쇼호스트 스튜디오','공유오피스','북카페']},{nm:'부동산 존',c:'#5B2D9C',s:['리츠부동산 2호','센텀 공인중개','집수리 파트너','리빙 편집숍']},{nm:'아고 존',c:'#1F6B4A',s:['알콩달콩','아고셀렉트','라이브 커머스','팝업 쇼룸']},
    {nm:'비즈니스 존',c:'#1B2240',s:['오피니 라운지','에그홈케어 부티크','테크 쇼룸','코워킹']},{nm:'청소 존',c:'#16347A',s:['임상욱팀','입주청소 A팀','협력사 2','장비 쇼룸']},{nm:'푸드 존',c:'#B45309',s:['카페 어닝','베이커리','브런치','와인 바']}];
  const PAT=['m','lot','open','m','lot','m','open','lot','m','lot'];let k=0,zi=[0,0,0,0,0,0];const LOTS=[];
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){const zone=ZN[i],skip=(j===1&&(i===1||i===2||i===4||i===5))||(i===3&&j===1);if(skip)continue;
    const bx0=GX[i]+RW+0.6,bx1=GX[i+1]-RW-0.6,by0=GY[j]+RW+0.6,by1=GY[j+1]-RW-0.6,nc=Math.max(2,Math.round((bx1-bx0)/8.5)),nr=Math.max(2,Math.round((by1-by0)/8.5)),cw=(bx1-bx0)/nc,ch=(by1-by0)/nr;
    for(let a=0;a<nc;a++)for(let b=0;b<nr;b++){const x=bx0+a*cw+0.5,y=by0+b*ch+0.5,w=cw-1,d=ch-1,cx=x+w/2,cy=y+d/2;if(nearLP(cx,cy,6.5))continue;
      const parkSide=(i>=1&&i<=2&&((j===0&&b===nr-1)||(j===2&&b===0)))||(i===0&&j===1&&a===nc-1)||(i>=4&&((j===0&&b===nr-1)||(j===2&&b===0))),lpSide=nearLP(cx,cy,11);
      let t=PAT[(k++)%PAT.length];if(parkSide)t='tw';
      if(t==='lot'){LOTS.push({x,y,w,d,i,b,nr,k,zone});continue;}   // 1205ze 입점 예정 칸은 모아뒀다가 입점 업체 배정 후 그림
      if(t==='open'){add(x+y+0.05,()=>f([[x+0.6,y+0.6,0.06],[x+w-0.6,y+0.6,0.06],[x+w-0.6,y+d-0.6,0.06],[x+0.6,y+d-0.6,0.06]],'#3B7A55','stroke="#D8CBB5" stroke-width=".8"'));add(cx+cy,()=>tree(cx,cy,0.06,0.85));add(x+w*0.3+y+d*0.7,()=>tree(x+w*0.3,y+d*0.7,0.06,0.65));add(x+w*0.7+y+d*0.3,()=>man(x+w*0.7,y+d*0.3,0,PC[(pi++)%6],0.8));continue;}
      const tw=t==='tw',sw=tw?Math.min(w,d)*0.82:w*(0.62+(k%3)*0.08),sd=tw?Math.min(w,d)*0.82:d*(0.6+((k+1)%3)*0.08),ox=(w-sw)*((k*7)%5)/4,oy=(d-sd)*((k*3)%5)/4,xx=x+ox,yy=y+oy;
      const face=b===nr-1?'y':a===nc-1?'x':(k%2?'x':'y'),nm=tw?'':zone.s[(zi[i]++)%zone.s.length],fl=tw?[6,7,8,6,7][k%5]:lpSide?2:[2,3,2][k%3];
      const kk=k;add(xx+yy+sw+sd,()=>tw?tower(xx,yy,sw,sd,fl,(kk*5+i)%6,face):mid(xx,yy,sw,sd,fl,kk,{glass:false,face,cap:kk%2?'#8A5B34':'#2F2B28',nm,sg:zone.c,aw:zone.c,wood:kk%2,terr:lpSide||kk%3===0}));
      if(lpSide&&!tw){const fx=face==='y'?xx+sw/2:xx+sw+1.4,fy=face==='y'?yy+sd+1.4:yy+sd/2;add(fx+fy,()=>umb(fx,fy,zone.c));}else if(k%2===0){const fx=face==='y'?xx+sw/2:xx+sw+1.2,fy=face==='y'?yy+sd+1.2:yy+sd/2;add(fx+fy,()=>man(fx,fy,0,PC[(pi++)%6],0.8));}}
    if(j===2)add(GX[i]+GY[3]+6,()=>gate(GX[i]+RW+2,GY[3]+RW+1.5,zone.nm,zone.c));}
  {const SH=(o.shops||[]).map(q=>Object.assign({},q,{z:+q.z})),used=new Set(),own=[];
   LOTS.forEach(L=>{const q=SH.find((q,qi)=>!used.has(qi)&&q.z===L.i);if(q){used.add(SH.indexOf(q));L.q=q;}});
   SH.forEach((q,qi)=>{if(used.has(qi))return;const L=LOTS.filter(L=>!L.q).sort((a,b)=>Math.abs(a.i-q.z)-Math.abs(b.i-q.z))[0];if(L){L.q=q;used.add(qi);}});
   LOTS.forEach(({x,y,w,d,b,nr,k:kk,zone,q})=>{if(q){const face=b===nr-1?'y':'x',sw=w*0.78,sd=d*0.74,ZCOL=['#B8893E','#5B2D9C','#1F6B4A','#1B2240','#16347A','#B45309'][q.z]||zone.c;
       add(x+y+sw+sd,()=>mid(x,y,sw,sd,2,kk,{face,cap:'#B8893E',nm:String(q.n).slice(0,9),sg:ZCOL,aw:ZCOL,terr:1})+(()=>{const[p1,q1]=P(x+sw,y+sd,4.9);return `<rect x="${p1-14}" y="${q1-10}" width="28" height="11" rx="5" fill="#E11D48"/><text x="${p1}" y="${q1-2}" text-anchor="middle" font-size="${S*1.1}" font-weight="900" fill="#fff" font-family="Noto Sans KR,sans-serif">NEW</text>`;})());}
     else{const zc=ZC[(V.lz=(V.lz||0)+1)%3];add(x+y+0.1,()=>lotZ(x,y,w,d,zc));}});}
  // 거리 화분 나무 · 가로등 · 줄 조명 · 사람
  for(const x of GX)for(let y=GY[0]+3;y<GY[3];y+=6){if(GY.some(g=>Math.abs(g-y)<3))continue;add(x+y,()=>box(x-0.5,y-0.9,0,x+0.5,y+0.9,0.45,'#3B7A55','#8A8F98','#6B7280')+tree(x,y,0.45,0.6));}
  for(const y of GY)for(let x=GX[0]+3;x<GX[6];x+=6){if(GX.some(g=>Math.abs(g-x)<3)||nearLP(x,y,5))continue;add(x+y,()=>box(x-0.9,y-0.5,0,x+0.9,y+0.5,0.45,'#3B7A55','#8A8F98','#6B7280')+tree(x,y,0.45,0.6));}
  for(const x of GX){const L=lamps([...Array(6)].map((_,i)=>[x+RW-0.4,GY[0]+3+i*12.5]));for(let i=0;i+1<L.length;i++)add(L[i+1].p[0]+L[i+1].p[1]+0.3,()=>string(L[i].g.top,L[i+1].g.top));}
  for(const y of GY){const L=lamps([...Array(12)].map((_,i)=>[GX[0]+3+i*11.5,y+RW-0.4]));for(let i=0;i+1<L.length;i++)add(L[i+1].p[0]+L[i+1].p[1]+0.3,()=>string(L[i].g.top,L[i+1].g.top));}
  for(let i=0;i<40;i++){const g=i%2?GX[(i>>1)%7]:GY[(i>>1)%4],t=-28+((i*13.7)%70),u=-66+((i*17.3)%128);const x=i%2?g+((i%3)-1)*1.2:u,y=i%2?t:g+((i%3)-1)*1.2;add(x+y+0.2,()=>man(x,y,0,PC[(pi++)%6],0.8));}
  // 🌳 센트럴파크 소품
  {for(let i=0;i<50;i++){const x=GX[1]-1+((i*7.7)%38),y=GY[1]+3+((i*5.3)%32);if(Math.hypot(x+27,y-6)<9.5)continue;add(x+y,()=>tree(x,y,0.06,0.7+(i%3)*0.15));}
   for(let i=0;i<12;i++){const x=GX[1]+3+((i*9.1)%32),y=GY[1]+4+((i*6.7)%30);if(Math.hypot(x+27,y-6)<9.5)continue;add(x+y+0.1,()=>man(x,y,0.06,PC[(pi++)%6],0.8));}
   add(-27+6+3,()=>{const[a,b]=P(-27,6,0.3);return `<path d="M${a-18},${b} q18,-9 36,0" fill="none" stroke="#C9A15B" stroke-width="4"/><path d="M${a-18},${b} q18,-9 36,0" fill="none" stroke="#8A5B34" stroke-width="2.5"/>`;});
   add(GX[1]+GY[2],()=>gate(GX[1]+8,GY[2]-RW-0.6,'센트럴파크','#2F7D4F'));}
  // 🌿 연트럴파크 소품 (나무 두 줄 · 벤치 · 산책하는 사람)
  {for(let t=0.02;t<1;t+=0.022){const[x,y]=qb(LP[0],LP[1],LP[2],t),[tx,ty]=qd(LP[0],LP[1],LP[2],t),sd=(((t*1000)|0)%2?1:-1)*2.5;add(x-ty*sd+y+tx*sd,()=>tree(x-ty*sd,y+tx*sd,0.06,0.7));if(((t*1000)|0)%3===0)add(x+y+0.2,()=>man(x+ty*0.8,y-tx*0.8,0.06,PC[(pi++)%6],0.8));}
   const[gx,gy]=qb(LP[0],LP[1],LP[2],0.18);add(gx+gy+8,()=>gate(gx-4,gy+5,'연트럴파크','#1F6B4A'));}
  // 🏙 오피니 스퀘어: 팝업 텐트 · LED 전광판 · 현수막 · 키오스크
  {const x0=GX[4]+RW,x1=GX[6]-RW,y0=GY[1]+RW,y1=GY[2]-RW;
   [[x0+3,y0+3,'#E11D48','POP-UP'],[x0+8,y0+3,'#7C3AED','팝업'],[x0+3,y0+10,'#1F6B4A','알콩달콩'],[x0+3,y0+17,'#B8893E','에그홈케어'],[x0+3,y0+24,'#1D4ED8','리츠클린'],[x1-3,y1-3,'#DB2777','POP-UP'],[x1-8,y1-3,'#0F766E','NEW'],[x1-3,y0+20,'#F59E0B','팝업'],[x0+12,y1-3,'#BE123C','SALE']].forEach(([x,y,c,nm])=>add(x+y+1.5,()=>tent(x,y,c,nm)));
   {const x=x0+18,y=y0+0.6;add(x+y+1,()=>{let r=box(x-0.2,y-0.2,0,x+0.2,y+0.2,8,'#9CA3AF','#6B7280','#4B5563')+box(x+9.8,y-0.2,0,x+10.2,y+0.2,8,'#9CA3AF','#6B7280','#4B5563');
      r+=f([[x-0.6,y+0.25,3.6],[x+10.6,y+0.25,3.6],[x+10.6,y+0.25,8.6],[x-0.6,y+0.25,8.6]],'#0B1020')+f([[x-0.3,y+0.27,3.9],[x+10.3,y+0.27,3.9],[x+10.3,y+0.27,8.3],[x-0.3,y+0.27,8.3]],`url(#${id}sc)`);
      return r+txL(x+0.4,y+0.3,6.8,0,'OPINI POP-UP WEEK','#fff',S*1,900)+txL(x+0.4,y+0.3,5,0,'이번 주 입점 · 홍보 중','#FFF4D0',S*0.8,800);});}
   for(const[x,y,c]of[[x0,y0,'#E11D48'],[x0,y1,'#7C3AED'],[x1,y1,'#1F6B4A'],[x1,y0,'#B8893E']])add(x+y+0.2,()=>{const[p1,q1]=P(x,y,0),[p2,q2]=P(x,y,5.4);return `<line x1="${p1}" y1="${q1}" x2="${p2}" y2="${q2}" stroke="#E5E7EB" stroke-width="1.2"/><rect x="${p2+1}" y="${q2+2}" width="${S*1.1}" height="${S*3}" fill="${c}"/><rect x="${p2+1}" y="${q2+2}" width="${S*1.1}" height="${S*0.5}" fill="#FFF4D0"/>`;});
   for(const[x,y]of[[x0+12,y0+10],[x0+26,y0+18],[x0+14,y0+24]])add(x+y+0.5,()=>box(x-0.4,y-0.25,0,x+0.4,y+0.25,2.4,'#1F2937','#374151','#111827')+f([[x-0.3,y+0.26,0.9],[x+0.3,y+0.26,0.9],[x+0.3,y+0.26,2.2],[x-0.3,y+0.26,2.2]],`url(#${id}sc)`));
   for(let i=0;i<22;i++){const x=x0+2+((i*7.3)%32),y=y0+2+((i*5.7)%30);if(x>41&&x<53&&y>0&&y<12)continue;add(x+y,()=>man(x,y,0.06,PC[(pi++)%6],0.8));}
   add(x0+y1+6,()=>gate(x0+10,y1+0.6,'팝업 광장','#1B2240'));}
  // 수변 데크 가로수 · 벤치
  for(let x=-76;x<73;x+=5)add(x+52,()=>tree(x,51.5,0.01,0.6));for(let y=-14;y<52;y+=5){if(nearLP(-76.5,y,5))continue;add(-76.5+y,()=>tree(-76.5,y,0.01,0.6));}for(let y=-12;y<52;y+=5){if(nearLP(72.5,y,5))continue;add(72.5+y,()=>tree(72.5,y,0.01,0.6));}
  // 랜드마크 광장(사각): 가장자리 가로등 · 줄 조명 · 사업부 깃발 · 사람
  const E=[];for(let x=-4;x<=22.5;x+=4.4)E.push([x,19.6]);const E2=[];for(let y=-7;y<=19;y+=4.4)E2.push([22.6,y]);
  for(const A of[E,E2]){const G=A.map(p=>({p,g:gas(p[0],p[1])}));G.forEach(o=>Q.push([o.p[0]+o.p[1],()=>o.g.s]));for(let i=0;i+1<G.length;i++)Q.push([G[i+1].p[0]+G[i+1].p[1]+0.5,()=>string(G[i].g.top,G[i+1].g.top)]);}
  const flag=(x,y,c)=>{const[a,b]=P(x,y,0),[a2,b2]=P(x,y,6);return `<line x1="${a}" y1="${b}" x2="${a2}" y2="${b2}" stroke="#E5E7EB" stroke-width="1.3"/><path d="M${a2},${b2} l${S*2.4},${S*0.6} l${-S*0.3},${S*1.1} l${S*0.3},${S*1.1} l${-S*2.4},${-S*0.6}z" fill="${c}"/>`;};
  for(const[x,y,c]of[[-3,21,'#16347A'],[3,21,'#5B2D9C'],[15,21,'#1F6B4A'],[21,21,'#B8893E'],[24,15,'#16347A'],[24,-3,'#1F6B4A']])Q.push([x+y,()=>flag(x,y,c)]);
  for(const[x,y,c]of[[0,17,'#60A5FA'],[6,18.5,'#F472B6'],[17,16,'#FBBF24'],[21,9,'#34D399'],[21,1,'#A78BFA'],[-3,12,'#F87171'],[11,20.5,'#FBBF24'],[23,4,'#60A5FA']])Q.push([x+y,()=>man(x,y,0,c)]);
}

// 1201 레퍼런스(엇갈린 석재 박스 + 들어간 유리층·나무 천장·라인 조명 + 흰 슬래브 테라스 + 필로티) 반영 랜드마크
function landmark6(o){const W=o.w,H=o.h,S=o.S||12,I=iso(S,o.ox||W*0.5,o.oy||H*0.8,o.k||1);const {f,box,ln,txL,tree,man,P}=I;const id=o.id||'q';let s='';
  s+=`<defs><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6DC"/><stop offset=".55" stop-color="#FFDB94"/><stop offset="1" stop-color="#F7B65C"/></linearGradient>
  <linearGradient id="${id}sc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EC4899"/><stop offset=".5" stop-color="#8B5CF6"/><stop offset="1" stop-color="#22D3EE"/></linearGradient>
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
  const VQ=[];   // 1205x 빌리지 소품 (깊이 순서로: 빌딩 뒤는 먼저, 앞은 나중에)
  if(o.village){   // 1205v10 오피니 빌리지 = 동탄 신도시 · 센트럴파크 · 연트럴파크: 전체 보행 바둑판 + 가운데 센트럴파크 + 북쪽 선형 공원 + 동쪽 오피니 스퀘어
    const C=[9,6];
    const rect=(x0,y0,x1,y1,c,ex='',z=0.02)=>f([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],c,ex);
    const disc=(cx,cy,rad,c,ex='',z=0.03,ry)=>{const p=[];for(let k=0;k<56;k++){const a=k/56*Math.PI*2;p.push([cx+Math.cos(a)*rad,cy+Math.sin(a)*(ry||rad),z]);}return f(p,c,ex);};
    const blob=(cx,cy,r,c,ex='',z=0.01,seed=1)=>{const p=[];for(let k=0;k<72;k++){const a=k/72*Math.PI*2,rr=r*(1+0.09*Math.sin(a*3+seed)+0.06*Math.sin(a*5+seed*2));p.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,z]);}return f(p,c,ex);};
    const qb=(a,b,c,t)=>[(1-t)*(1-t)*a[0]+2*(1-t)*t*b[0]+t*t*c[0],(1-t)*(1-t)*a[1]+2*(1-t)*t*b[1]+t*t*c[1]];
    const qd=(a,b,c,t)=>{const x=2*(1-t)*(b[0]-a[0])+2*t*(c[0]-b[0]),y=2*(1-t)*(b[1]-a[1])+2*t*(c[1]-b[1]),l=Math.hypot(x,y)||1;return[x/l,y/l];};
    const curve=(a,b,c,w,col,z=0.035)=>{let r='';for(let t=0;t<=1.0001;t+=0.004){const[x,y]=qb(a,b,c,t);r+=rect(x-w,y-w,x+w,y+w,col,'',z);}return r;};
    const GX=[-69,-45,-27,-9,27,47,65],GY=[-30,-12,24,44],RW=2.4,LP=[[-72,-22],[0,-46],[68,-20]];
    o.vs={C,rect,disc,blob,qb,qd,curve,GX,GY,RW,LP,SR:{}};
    // 바깥: 호수 위 신도시 플랫폼 (수변 데크 · 난간)
    s+=rect(-100,-70,95,72,'#1B3354','',0);for(let i=-96;i<95;i+=6)s+=ln([i,-70,0.002],[i+20,72,0.002],'#ffffff08',1);
    {const LPp=[[-72,-22],[0,-46],[68,-20]],pg=(m)=>{const p=[[-79+m,54-m,0],[75-m,54-m,0],[75-m,-14+m,0]];for(let t=1;t>=0;t-=0.05){const[x,y]=qb(LPp[0],LPp[1],LPp[2],t);p.push([Math.max(-79+m,Math.min(75-m,x)),y-6.5+m,0]);}p.push([-79+m,-16+m,0]);return p;};
     s+=f(pg(0).map(q=>[q[0],q[1],0.006]),'#8C8378')+f(pg(0.8).map(q=>[q[0],q[1],0.008]),'#A39684')+f(pg(0).map(q=>[q[0],q[1],0.01]),'none','stroke="#E8D9A8" stroke-width="1.2" stroke-dasharray="2 2"');}
    s+=rect(GX[0]-RW-1,GY[0]-RW-1,GX[6]+RW+1,GY[3]+RW+1,'#6E6762','',0.015);
    for(const x of GX){s+=rect(x-RW,GY[0]-RW,x+RW,GY[3]+RW,'#B5A794','stroke="#D8CBB5" stroke-width=".8"',0.02);for(let y=GY[0]-RW;y<GY[3]+RW;y+=1.2)s+=ln([x-RW,y,0.024],[x+RW,y,0.024],'#00000014',0.5);}
    for(const y of GY){s+=rect(GX[0]-RW,y-RW,GX[6]+RW,y+RW,'#B5A794','stroke="#D8CBB5" stroke-width=".8"',0.021);for(let x=GX[0]-RW;x<GX[6]+RW;x+=1.2)s+=ln([x,y-RW,0.025],[x,y+RW,0.025],'#00000014',0.5);}
    for(const x of GX)for(const y of GY)s+=disc(x,y,RW+0.4,'#C9B99A','',0.028)+disc(x,y,1.1,'#2F6B48','',0.03);
    // 🌳 센트럴파크 (가운데 · 블럭 2개)
    {const x0=GX[1]-RW,x1=GX[3]+RW,y0=GY[1]+RW,y1=GY[2]-RW;s+=rect(x0,y0,x1,y1,'#D8CBB5','',0.05)+rect(x0+0.6,y0+0.6,x1-0.6,y1-0.6,'#3B7A55','',0.055);
     s+=blob(-27,6,8,'#2E5B8C','stroke="#9CC3E8" stroke-width="2"',0.06,4)+curve([x0+1,y0+3],[-26,-6],[x1-1,y1-4],0.6,'#C9BBA6',0.062)+curve([x0+2,y1-2],[-24,10],[x1-4,y0+1],0.6,'#C9BBA6',0.062);}
    // 🌿 연트럴파크 (북쪽을 가로지르는 긴 선형 공원)
    s+=curve(LP[0],LP[1],LP[2],4.6,'#D8CBB5',0.05)+curve(LP[0],LP[1],LP[2],4.2,'#3B7A55',0.055)+curve(LP[0],LP[1],LP[2],0.9,'#C9BBA6',0.06);
    // 🏙 오피니 스퀘어 (동쪽 · 팝업 · 홍보 광장)
    {const x0=GX[4]+RW,x1=GX[6]-RW,y0=GY[1]+RW,y1=GY[2]-RW;s+=rect(x0,y0,x1,y1,'#5B606B','',0.05)+rect(x0+0.5,y0+0.5,x1-0.5,y1-0.5,'#C9BBA6','',0.055);
     for(let i=x0+1.5;i<x1;i+=1.6)s+=ln([i,y0+0.5,0.06],[i,y1-0.5,0.06],'#00000018',0.6);for(let j=y0+1.5;j<y1;j+=1.6)s+=ln([x0+0.5,j,0.06],[x1-0.5,j,0.06],'#00000018',0.6);
     s+=rect(42,1,52,11,'#E8D9A8','',0.062)+rect(42.6,1.6,51.4,10.4,'#2E5B8C','',0.065)+rect(45,4,49,8,'#7FB4E8','',0.068);}
    // 우리 빌딩 광장
    s+=rect(-5,-8,23,20,'#5B606B','',0.04)+rect(-4.3,-7.3,22.3,19.3,'#9AA0A8','',0.045);
    for(let i=-3.3;i<22;i+=2)s+=ln([i,-7.3,0.05],[i,19.3,0.05],'#00000022',0.6);for(let j=-6.3;j<19.3;j+=2)s+=ln([-4.3,j,0.05],[22.3,j,0.05],'#00000022',0.6);
    for(const[a,b]of[[-4.3,13],[16.5,13],[16.5,-7.3]])s+=rect(a,b,a+5.8,b+6.3,'#2F6B48','stroke="#C9B99A" stroke-width="1.5"',0.055);
  }
  // 땅 · 주차 · 잔디
  if(!o.village){s+=f([[-8,-7,0],[26,-7,0],[26,22,0],[-8,22,0]],'#2E3A57');for(let i=-7;i<26;i+=2.5)s+=ln([i,-7,0],[i,22,0],'#ffffff0b');for(let j=-6;j<22;j+=2.5)s+=ln([-8,j,0],[26,j,0],'#ffffff0b');
  s+=f([[-8,16,0],[26,16,0],[26,22,0],[-8,22,0]],'#2D5A40');
  for(let i=1;i<14;i+=3)s+=ln([i,12.5,0.02],[i,15.5,0.02],'#ffffff66',1.2);}   // 주차선
  if(o.village){vBuild(o,I,VQ,id,S);VQ.sort((a,b)=>a[0]-b[0]);for(const[d,fn]of VQ)if(d<9)s+=fn();}
  // 1층 = 두 동을 하나로 묶는 넓은 기단: 어두운 벽돌 코어 + 통유리 로비·카페 + 앞쪽 필로티(주차) + 한 장의 슬래브
  s+=box(0.5,5.5,0,6,11.2,3.4,DK[0],DK[1],DK[2]);for(let z=0.3;z<3.4;z+=0.3)s+=ln([0.5,11.2,z],[6,11.2,z],'#00000025',0.6);
  s+=box(6.6,-0.6,0,17.6,10.6,3.2,'#FBE6BE',`url(#${id}w)`,`url(#${id}w)`);
  s+=f([[6.6,10.6,0],[17.6,10.6,0],[17.6,10.6,3.2],[6.6,10.6,3.2]],`url(#${id}g)`)+f([[17.6,-0.6,0],[17.6,10.6,0],[17.6,10.6,3.2],[17.6,-0.6,3.2]],`url(#${id}g)`);
  for(let i=8;i<17.6;i+=1.6)s+=ln([i,10.6,0],[i,10.6,3.2],'#ffffff',0.8,'opacity=".55"');for(let j=1;j<10.6;j+=1.6)s+=ln([17.6,j,0],[17.6,j,3.2],'#ffffff',0.8,'opacity=".55"');
  for(let i=7.6;i<17;i+=2.4){const[p,q]=P(i,10.6,0);s+=`<rect x="${p-2}" y="${q-S*1.3}" width="4" height="${S}" rx="2" fill="#5A4636" opacity=".45"/><circle cx="${p}" cy="${q-S*1.5}" r="2.2" fill="#5A4636" opacity=".45"/>`;}
  for(const [x,y] of [[0.3,12.6],[6.3,12.6],[12.3,12.6],[18.2,12.6],[18.2,6],[18.2,-1]])s+=box(x-0.25,y-0.25,0,x+0.25,y+0.25,3.4,WH[0],WH[1],WH[2]);
  s+=slab(-0.6,-1.4,18.6,13,3.4,0.6)+led(-0.6,-1.4,18.6,13,3.38);
  s+=txL(1,13,3.55,S*0.12,'EARNINGPLACE','#C9A15B',S*0.62,900);
  if(!o.village)s+=man(4,14,0,'#60A5FA')+man(9,15.2,0,'#F472B6')+man(19.5,9,0,'#FBBF24')+man(14,12,0,'#34D399');
  // 기단 옥상 정원 (두 동 사이)
  s+=f([[9.4,6.8,4],[18.4,6.8,4],[18.4,12.8,4],[9.4,12.8,4]],'#4E8F64');for(const [x,y,r] of [[11,9,0.7],[13.5,11,0.8],[16,8.5,0.75],[17.5,11.8,0.6],[10.5,12,0.6]])s+=tree(x,y,4,r);
  // A동: 리츠종합클린 + 리츠부동산은 바로 붙여 '리츠' 한 덩어리처럼 → 라운지 → 아고 → 라운지 → 본사
  s+=stone(-0.5,3.5,9,12.5,4,11.2,{winL:[0.4,8.1],perfR:[4.2,11.8],tag:'#16347A',name:'RITZ CLEAN'});
  s+=stone(0.2,3.7,9.4,12,11.2,17.8,{perfL:[0.7,3.9],winL:[4.3,8.9],winR:[4.3,11.4],tag:'#1F6B4A',name:'AHGO STUDIO'});
  s+=gap(0.3,4,9,11.6,17.8,20.4,1);s+=led(0.3,4,8,10.6,20.35);
  s+=stone(0,4.3,8.4,11.8,20.4,27,{winL:[0.5,7.9],winR:[4.8,11.3],tag:'#5B2D9C',name:'RITZ ESTATE'});
  s+=gap(0.4,4.6,8.2,11.6,27,29.6,1);s+=led(0.4,4.6,7.2,10.6,29.55);
  s+=stone(0.8,4.8,8.8,11.4,29.6,36.2,{perfL:[1.3,4.2],winL:[4.6,8.3],winR:[5.2,10.9],tag:'#1B2240',name:'HQ'});
  s+=box(2,6.2,36.2,5.8,10,37.2,WH[0],WH[1],WH[2]);
  for(const [x,y,r] of [[1.6,5.5,0.7],[8.1,5.8,0.6],[1.7,10.8,0.65],[8,10.6,0.75],[4.8,10.9,0.6]])s+=tree(x,y,36.2,r);
  // B동: 하나의 단단한 2층 박스 (모서리 통창) + 옥상 테라스·퍼걸러 — A동보다 낮아 단차
  // 1212 별관(레이블동): 1층 EDU 강의장(넓고 높게) · 2층 하진 레이블 · 3층 원경 레이블 · 옥상 테라스
  s+=stone(9.9,-1.4,18.4,6.8,4,10.4,{winL:[10.4,17.9],winR:[-0.9,6.3],tag:'#B8893E',name:'EDU · OFFICE'});
  s+=box(9.8,-1.5,10.4,18.5,6.9,10.8,WH[0],WH[1],WH[2]);
  s+=stone(10.4,-0.8,17.8,6.4,10.8,15.3,{winL:[10.9,17.3],winR:[-0.3,5.9],tag:'#0F766E',name:'HAJIN LABEL'});
  s+=box(10.3,-0.9,15.3,17.9,6.5,15.6,WH[0],WH[1],WH[2]);
  s+=stone(10.4,-0.8,17.8,6.4,15.6,20.1,{winL:[10.9,17.3],winR:[-0.3,5.9],tag:'#7E4BC4',name:'WONKYUNG LABEL'});
  s+=box(10.2,-1,20.1,18,6.6,20.5,WH[0],WH[1],WH[2]);
  s+=f([[10.6,-0.6,20.5],[17.6,-0.6,20.5],[17.6,6.2,20.5],[10.6,6.2,20.5]],'#C9B497');
  for(let i=11.2;i<17.4;i+=0.7)s+=box(i,1.4,22.5,i+0.18,5.6,22.7,'#8A5B34','#734A29','#5E3C21');   // 퍼걸러 살
  for(const [x,y] of [[11.2,1.4],[17.2,1.4],[11.2,5.6],[17.2,5.6]])s+=box(x-0.12,y-0.12,20.5,x+0.12,y+0.12,22.5,'#8A5B34','#734A29','#5E3C21');
  for(const [x,y,r] of [[11.4,-0.1,0.7],[17,0,0.7],[12.6,5.9,0.55],[16.4,5.9,0.55]])s+=tree(x,y,20.5,r);
  s+=man(13.5,3.6,20.5,'#F59E0B',0.8)+man(15.2,4.1,20.5,'#60A5FA',0.8);
  // 1212 레이블동 강조: 하진 = 2층 · 원경 = 3층
  if(o.hi==='hajin'||o.hi==='wonkyung'){const W=o.hi==='hajin',z0=W?10.8:15.6,z1=W?15.3:20.1,c1=W?'#2DD4BF':'#A78BFA',c2=W?'#5EEAD4':'#C4B5FD',bg=W?'#0F766E':'#5B2D9C',nm=W?'HAJIN LABEL':'WONKYUNG LABEL';
    const g=`stroke="${c1}" stroke-width="5" fill="none" filter="url(#${id}h)"`,L=[[10.4,6.4,z0],[17.8,6.4,z0],[17.8,6.4,z1],[10.4,6.4,z1]],R=[[17.8,-0.8,z0],[17.8,6.4,z0],[17.8,6.4,z1],[17.8,-0.8,z1]];
    s+=f(L,'none',g)+f(R,'none',g)+f(L,'none',`stroke="${c2}" stroke-width="2.2"`)+f(R,'none',`stroke="${c2}" stroke-width="2.2"`);
    const[px,py]=W?P(10.4,6.4,(z0+z1)/2):P(14.1,6.4,23.2),ly=W?0:-46,lx=W?S*2:0;s+=`<g transform="translate(${(px-(W?S*10+lx:0)).toFixed(1)},${py.toFixed(1)})"><line x1="${W?S*10+lx:0}" y1="0" x2="${W?S*10:0}" y2="${ly}" stroke="${c2}" stroke-width="1.6"/><rect x="${-S*10}" y="${ly-(W?S*1.2:22)}" width="${S*20}" height="${S*2.4}" rx="${S*1.2}" fill="${bg}" stroke="${c2}" stroke-width="1.4"/><text x="0" text-anchor="middle" textLength="${S*17.6}" lengthAdjust="spacingAndGlyphs" y="${ly-(W?S*1.2:22)+S*1.62}" font-size="${S*1.15}" font-weight="900" fill="#fff" font-family="Noto Sans KR,sans-serif">📍 내 사무실 · ${nm}</text></g>`;}
  if(o.village){for(const[d,fn]of VQ)if(d>=9)s+=fn();}
  // 바깥 나무
  if(!o.village)for(const [x,y,r] of [[-5,17,1.2],[-2,19,1],[5,19.5,1.1],[13,18.5,1.2],[20,15,1.1],[21,4,1.1],[22,9,1.3]]) s+=tree(x,y,0,r);
  return `<svg width="${W}" height="${H}" viewBox="${o.vb||('0 120 '+W+' '+(H-120))}">${s}</svg>`;}

H.village = o => landmark6(Object.assign({id:'EV', village:true, shops:((H.S && H.S.settings) || {}).village_shops || [], w:1250, h:720, S:4.4, oy:470, ox:900, k:1.32, vb:'220 120 1250 720'}, o||{}));   // 1205x 대형 빌리지
H.landmark = o => landmark6(Object.assign({id:'EP', w:860, h:780, S:12.2, oy:520, ox:390, k:1.32}, o||{}));
// 빌리지 크게 보기 (전체 화면)
H.ACT = H.ACT || {};
H.ACT.opiVillage = () => { document.getElementById('opvil')?.remove(); const d = document.createElement('div'); d.id = 'opvil';   // 1205v11 신도시 빌리지 · 두 손가락 확대 · 끌어서 이동
  d.innerHTML = `<div class="vh"><b>오피니 스퀘어</b><small>휠·두 손가락으로 확대 · 끌어서 이동</small>${H.S && H.S.owner ? '<button type="button" class="vadd" data-a="vilShops">🏪 입점 등록</button>' : ''}<button type="button" class="vx" aria-label="닫기">✕</button></div>
    <div class="vb"><div class="vz">${H.village()}</div><div class="vzb"><button type="button" data-z="1.4">＋</button><button type="button" data-z="0.7">－</button><button type="button" data-z="0">⟲</button></div></div>
    <div class="vl"><span><i style="background:#1B2240;box-shadow:0 0 0 1.5px #FCD34D"></i>본사 빌딩</span><span><i style="background:#16347A"></i>청소 존</span><span><i style="background:#5B2D9C"></i>부동산 존</span><span><i style="background:#1F6B4A"></i>아고 존</span><span><i style="background:#B8893E"></i>교육 존</span><span><i style="background:#B45309"></i>푸드 존</span><span><i style="background:#3B82F6;opacity:.6"></i>입점 예정</span></div>`;
  const vb = d.querySelector('.vb'), vz = d.querySelector('.vz'); let sc = 1, tx = 0, ty = 0; const P = new Map(); let pd = 0, ps = 1, last = null;   // 1205zi 마우스 휠 확대(커서 쪽으로) · 끌어서 이동 · 더블클릭 확대 · 버튼
  const ap = () => { sc = Math.min(6, Math.max(1, sc)); if (sc === 1) { tx = 0; ty = 0; } vz.style.transform = `translate(${tx}px,${ty}px) scale(${sc})`; vb.style.cursor = sc > 1 ? 'grab' : 'zoom-in'; };
  const zoomAt = (k, cx, cy) => { const r = vb.getBoundingClientRect(), ox = cx - r.left - r.width / 2, oy = cy - r.top - r.height / 2, ns = Math.min(6, Math.max(1, sc * k)), f = ns / sc; tx = ox - (ox - tx) * f; ty = oy - (oy - ty) * f; sc = ns; ap(); };
  d.addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (z) { const v = +z.dataset.z; if (v) { const r = vb.getBoundingClientRect(); zoomAt(v, r.left + r.width / 2, r.top + r.height / 2); } else { sc = 1; ap(); } return; } if (e.target.closest('.vadd')) return; if (e.target.closest('.vx') || e.target === d) d.remove(); });
  vb.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY); }, {passive:false});
  vb.addEventListener('dblclick', e => { if (!e.target.closest('.vzb')) zoomAt(1.8, e.clientX, e.clientY); });
  vb.addEventListener('pointerdown', e => { if (e.target.closest('.vzb')) return; vb.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()]; pd = Math.hypot(a[0]-b[0], a[1]-b[1]); ps = sc; } last = [e.clientX, e.clientY]; if (sc > 1) vb.style.cursor = 'grabbing'; });
  vb.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 2) { const [a, b] = [...P.values()]; const nd = Math.hypot(a[0]-b[0], a[1]-b[1]); if (pd) { zoomAt(ps * nd / pd / sc, (a[0]+b[0]) / 2, (a[1]+b[1]) / 2); } }
    else if (last && sc > 1) { tx += e.clientX - last[0]; ty += e.clientY - last[1]; last = [e.clientX, e.clientY]; ap(); } });
  const up = e => { P.delete(e.pointerId); if (P.size < 2) pd = 0; last = P.size ? [...P.values()][0] : null; if (sc > 1) vb.style.cursor = 'grab'; };
  vb.addEventListener('pointerup', up); vb.addEventListener('pointercancel', up); ap();
  document.body.appendChild(d); };
// 1205ze 빌리지 입점 업체 등록 (대표님) · 존별 입점 예정 칸에 차례로 들어감
H.FORM = H.FORM || {};
const VZ = ['교육 존','부동산 존','아고 존','비즈니스 존','청소 존','푸드 존'];
H.ACT.vilShops = () => { const L = ((H.S.settings || {}).village_shops || []);
  H.open(`<form data-f="vilShops"><h3>🏪 빌리지 입점 등록</h3><p class="note">등록하면 그 존의 '입점 예정' 칸이 건물로 바뀌어요 (NEW 표시)</p>
    ${L.map((q, i) => `<div class="rw"><span><b>${H.esc(q.n)}</b> <small class="note">${VZ[q.z] || ''}</small></span><button type="button" class="btn sm ghost" data-a="vilDel" data-i="${i}">빼기</button></div>`).join('') || '<p class="note">아직 입점 업체가 없어요</p>'}
    <div class="fg" style="margin-top:10px"><div class="field"><label>업체 이름</label><input class="in" name="n" maxlength="12" required placeholder="예: 해운대 청소 2팀"></div>
    <div class="field"><label>존</label><select class="in" name="z">${VZ.map((z, i) => `<option value="${i}">${z}</option>`).join('')}</select></div></div>${H.sacts('등록')}</form>`); };
const vSave = async L => { const {error} = await H.sb.from('settings').upsert({key:'village_shops', value:L}); if (error) return H.toast('저장 실패'), false; H.S.settings.village_shops = L; return true; };
H.FORM.vilShops = async v => { const L = [...((H.S.settings || {}).village_shops || []), {n:String(v.get('n')).trim(), z:+v.get('z'), at:H.ymd(H.today())}];
  if (await vSave(L)) { H.close(); H.toast('빌리지에 입점했어요 🎉'); H.ACT.opiVillage(); } };
H.ACT.vilDel = async el => { const L = [...((H.S.settings || {}).village_shops || [])]; L.splice(+el.dataset.i, 1); if (await vSave(L)) { H.close(); H.ACT.opiVillage(); } };
})(window.HQ);
