// 본체 특성 2: 기존 운석 연쇄, 팔각 터렛, 오각 호위탄. 근접 무기는 weapon_cycle.js.
const UPP=player.position;   /* 말이 실제로 그려진 자리 (반동 포함): 무기·보호막·호위탄은 여기 기준 (어긋남 방지) */
let mineD=0, escT=0, wasBoost=false;
const MINES=[], ESC=[];
/* 호위탄은 모탄 모양(오각) 그대로 작게 */
const escMesh=()=>{ const o=mesh(GEO[sel]||KID[sel],MAT[sel],PERF.fxShadow);   /* 가드 그림자 */ o.scale.setScalar(T2ESC()); scene.add(o); return o; }, T2ESC=()=>TRAIT2.escScale||.6;
const smallMesh=t=>{ const o=mesh(KID[t],MAT[t],PERF.fxShadow); o.scale.setScalar(1.6); scene.add(o); return o; };
const TPATH=[];   /* 팔각 꼬리 길 */
/* 터렛 한 발: 먹은 자탄 kk 개 묶음을 운석 tg 쪽으로 (터렛이 쏜 탄은 다시 안 빨아들임) */
function turShot(q,tg,kk){ const d=new THREE.Vector3(tg.p.x-q.x,0,tg.p.z-q.z).normalize(), ow=CUR; CUR=player;
  const tb=spawnBullet(6,new THREE.Vector3(q.x,1.2,q.z),d,{kid:true,noJit:true,n:kk,sp:34,life:1}); if(tb) tb.tur=true; CUR=ow; q.ammo-=kk; }
function traitStep2(dt,n){
  const T=TRAIT2, ending=wasBoost&&!BOOSTVIS; wasBoost=BOOSTVIS;
  for(const m of M){ if(m.dead||!((m.batT||0)>SIMT)||!(m.batN>0)) continue; const kl=m.kick.length(); if(kl<T.batMin) continue;
    for(const o of M){ if(o===m||o.dead) continue; if(Math.hypot(o.p.x-m.p.x,o.p.z-m.p.z)<(m.r+o.r)*T.batHitK){ const dx=o.p.x-m.p.x, dz=o.p.z-m.p.z, d=Math.hypot(dx,dz)||1, ow=CUR; CUR=player;
      o.kick.set(dx/d*kl*.85,0,dz/d*kl*.85); o.batT=SIMT+T.batFly; o.batN=m.batN-1; m.batN--; m.kick.set(-dx/d*kl*.6,0,-dz/d*kl*.6);
      hitMeteor(o); if(!m.dead) hitMeteor(m); CUR=ow; burst(o.p,TYPES[1].c,5,.5); break; } } }
  /* 팔각 터렛: 부스터로 달리면 지나간 자리에 모탄을 떨궈 터렛을 세움 (공짜). 근처(turR)에 운석이 오면 부스터 탄으로 자탄 묶음을 쏨
     근처에 떠 있는 내 자탄은 빨아들여 탄으로 씀 (부스터 탄 대신) + 하나 먹을 때마다 수명이 늘어남 */
  if(sel===6 && T.turretOn){ const l=TPATH[0]; if(!l||Math.hypot(l.x-UPP.x,l.z-UPP.z)>.3){ TPATH.unshift({x:UPP.x,z:UPP.z}); if(TPATH.length>T.tailPts) TPATH.pop(); } }   /* 말이 지나온 길 (꼬리) */
  if(sel===6 && T.turretOn && BOOSTVIS){ mineD+=pSpd*dt; const max=T.mineMax+Math.floor(T.minePer*n);
    if(mineD>=T.mineGap && MINES.length<max){ mineD=0; const o=smallMesh(6); o.scale.setScalar(2.2); o.position.set(UPP.x,.8,UPP.z); MINES.push({o,x:UPP.x,z:UPP.z,life:T.turLife,cd:0,ammo:0,fed:false}); } }
  { const keep=Math.ceil((T.mineMax+Math.floor(T.minePer*n))*btFill()-1e-6); while(MINES.length>keep){ const q=MINES.pop(); const tg=q.ammo>=1&&nearest(q.o.position,T.turR*1.5); if(tg) turShot(q,tg,Math.floor(q.ammo)); burst(q.o.position,TYPES[6].c,6,.5); scene.remove(q.o); } }   /* 게이지 줄어 떨어지는 터렛도 들고 있던 탄은 쏘고 떨어짐 */   /* 꼬리 길이 = 부스터 탄 게이지: 줄면 꼬리 끝 터렛부터 떨어짐 */
  { let k=0, acc=0; for(let j=1;j<TPATH.length && k<MINES.length;j++){ acc+=Math.hypot(TPATH[j].x-TPATH[j-1].x,TPATH[j].z-TPATH[j-1].z);   /* 터렛은 꼬리 따라 줄줄이 (빗자루처럼 휘둘러 자탄을 쓸어 먹음) */
      while(k<MINES.length && acc>=T.tailGap*(k+1)){ const q=MINES[k++], f=Math.min(1,dt*T.tailK); q.x+=(TPATH[j].x-q.x)*f; q.z+=(TPATH[j].z-q.z)*f; q.o.position.set(q.x,.8,q.z); } } }
  for(let i=MINES.length-1;i>=0;i--){ const q=MINES[i]; q.o.rotation.y+=dt*2; if(!q.fed) q.life-=dt; q.cd-=dt;
    const cap=T.turCap0+T.turCapPer*n;   /* 탄창: 주입이 클수록 많이 담음. 가득 차면 안 빨아들임 */
    if(q.ammo<cap) for(const b of B){ if(b.dead||!b.kid||b.owner!==player||b.tur||b.stuck) continue;   /* 운석에 붙어 터질 준비 중인 자탄은 안 뺏음 */ const bd=Math.hypot(b.p.x-q.x,b.p.z-q.z);
      if(bd<T.turPull && bd>=T.turEat && BT.p>0){ BT.p=Math.max(0,BT.p-BTCFG.suck*btMax()*dt); const f=Math.min(1,dt*T.turPullK/bd); b.p.x+=(q.x-b.p.x)*f; b.p.z+=(q.z-b.p.z)*f; }   /* 근처 자탄(바닥에 깔린 것 포함)을 빨아들임 */
      if(bd<T.turEat && q.ammo<cap && btUse(BTCFG.eat*(b.n||1))){ q.ammo+=b.n||1; q.fed=true; burst(b.p,TYPES[6].c,2,.3); kill(b); } }   /* 자탄 먹기 */
    if(q.ammo>=cap) q.full=true;   /* 가득 찰 때까지 모았다가 (full) 근처 적에게 다 쏨 */
    if(q.full && q.cd<=0){ const tg=nearest(q.o.position,T.turR); if(tg){ const k=T.mineK+Math.floor(T.mineKPer*n); let ok=false;
        let kk=Math.min(k,Math.floor(q.ammo)); if(kk>=1 && btUse(BTCFG.turret)){ q.ammo-=kk; ok=true; }   /* 먹은 자탄으로 쏨 + 쏠 때 부스터 탄 turret 씀 */
        if(ok){ q.ammo+=kk; turShot(q,tg,kk); q.cd=T.turCd; } else q.cd=.3; } }
    if(q.full && q.ammo<1) q.life=0;   /* 가득 채운 걸 다 쏘면 사라짐 */
    q.o.scale.setScalar(2.2*(.7+.5*Math.min(1,q.ammo/cap))*Math.min(1,Math.max(.05,q.fed?1:q.life)));   /* 찰수록 커짐 */   /* 아무것도 못 먹으면 turLife 초 뒤 작아지며 사라짐 */ if(q.life<=0){ burst(q.o.position,TYPES[6].c,6,.5); scene.remove(q.o); MINES.splice(i,1); } }
  /* 오각 호위탄: 부스터 중 말 둘레를 공전하는 유도탄이 하나씩 생김 (공짜). 운석에 부딪힐 때마다 유도 자탄이 터져 나와 딜 (부스터 탄 사용)
     부스터 탄이 바닥나면 호위탄은 흩어져 사라짐 */
  if(CHG.on) escStep2(dt,n,ending);
  else { if(sel===0 && BOOSTVIS){ escT-=dt; const max=Math.min(T.escCap,T.escMax+Math.floor(T.escPer*n)); if(escT<=0 && ESC.length<max){ escT=T.escGap; ESC.push({o:escMesh(),a:ESC.length*2.4}); } }
  { const max=Math.min(T.escCap,T.escMax+Math.floor(T.escPer*n)), keep=Math.ceil(max*btFill()-1e-6); while(ESC.length>keep){ const e=ESC.pop(); burst(e.o.position,TYPES[0].c,5,.5); rmC(e); } }   /* 호위탄 개수 = 부스터 탄 게이지만큼 */
  ESC.forEach((e,i)=>{ e.a+=dt*T.escSpin; const r=T.escR, x=UPP.x+Math.cos(e.a)*r, z=UPP.z+Math.sin(e.a)*r; e.o.position.set(x,1.2,z); e.o.rotation.y+=dt*6;
    for(const m of M){ if(m.dead||(m.escT||0)>SIMT) continue; if(Math.hypot(m.p.x-x,m.p.z-z)<m.r*.55+.6){ m.escT=SIMT+.3; const ow=CUR; CUR=player; hitMeteor(m);
      const epw=btPow(); if(btUse(BTCFG.escort)){ const k=Math.max(1,Math.round((T.escK+Math.floor(T.escKPer*n))*epw)), bb=bundles(k,bsOf(k)), a0=Math.atan2(m.p.z-z,m.p.x-x); bb.forEach((nn,j)=>{ const a=a0+(j-(bb.length-1)/2)*.5; spawnBullet(0,new THREE.Vector3(x,1.2,z),new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,noJit:true,n:nn,sp:26,life:1.2}); }); }
      CUR=ow; burst(m.p,TYPES[0].c,4,.5); } } });
  if(ESC.length && (BT.p<=0 || sel!==0)){ for(const e of ESC){ burst(e.o.position,TYPES[0].c,5,.5); rmC(e); } ESC.length=0; } }
}
/* 은아 호위무사: 게이지 가득 + 근처 적일 때 부스터 멈추면 하나 생김 (게이지를 담음, 최대 escMax). 다 차 있으면 escLow 이하로 닳은 무사를 터트리고 새로
   평소엔 은아 둘레를 돌다가 가까운 운석에 몸통박치기 → 한 대 + 유도 자탄 (무사 충전 escCost 씀) → 제자리로 복귀. 충전 바닥나면 자탄으로 흩어짐 */
function escBreak(e){ if(typeof uriGuardDie==='function') uriGuardDie(e); chgScatter(sel,[[e.o.position.x,e.o.position.z]],e.c); rmC(e); const i=ESC.indexOf(e); if(i>=0) ESC.splice(i,1); }
function escStep2(dt,n,ending){ const T=TRAIT2, C=CHG, mx=btMax();
  if(!escGuard()){ if(ESC.length){ ESC.forEach(e=>rmC(e)); ESC.length=0; } return; }   /* MOV-001: 호위무사를 고른 말 (팔각은 자성 고리라 제외) */
  if(ending&&BT.p>=mx*WPNCFG.full&&M.some(m=>!m.dead&&Math.hypot(m.p.x-UPP.x,m.p.z-UPP.z)<WPNCFG.near+m.r)){ let ok=ESC.length<(sel===5?YUNOG.max:C.escMax);
    if(!ok&&sel===5){ const e=ESC.reduce((w,x)=>(x.pow||0)<(w.pow||0)?x:w,ESC[0]); if(e&&(e.pow||0)<YUNOG.powMax){ e.pow=(e.pow||0)+1; BT.p=0; burst(e.o.position,TYPES[5].c,12,.8); YUNOSTAT.pow++; } }   /* 유노: 4명 다 차면 차례로 강화 (강화가 적은 무사부터) */
    if(!ok){ let w=null; for(const e of ESC) if(e.c<=e.c0*C.escLow&&(!w||e.c/e.c0<w.c/w.c0)) w=e; if(w){ escBreak(w); ok=true; } }
    if(ok){ const o=escMesh(); o.position.set(UPP.x,1.2,UPP.z); if(PERF.coreSix)SFXPHYS.variation('create','escort',o.position); ESC.push({o,a:(ESC.length?ESC[ESC.length-1].a:0)+Math.PI*2/C.escMax,c:BT.p,c0:BT.p,st:0,tg:null,cd:.2,g:miniG(CHG.escGC,CHG.escGHi,pieceShape(sel))}); BT.p=0; burst(UPP,TYPES[sel].c,10,.7); } }
  const cost=C.escCost*mx, r=T.escR;
  const trail=sel===2;   /* 12-24 20:59 디렉터: 시아 가드 = 기차놀이처럼 말 뒤 길을 줄줄이 (마우스 트레일처럼 뒤로 갈수록 작게) */
  ESC.forEach((e,i)=>{ e.slot=i; });
  for(const e of ESC.slice()){ e.a+=dt*T.escSpin*.5; e.cd-=dt; e.o.scale.setScalar(T2ESC()*(.7+.6*Math.min(1,e.c/mx))*(trail?Math.max(SIA.trailMin,1-e.slot*SIA.trailTaper):1));
    let hx=UPP.x+Math.cos(e.a)*r, hz=UPP.z+Math.sin(e.a)*r; const P=e.o.position;
    if(trail&&typeof CPATH!=='undefined'){ const want=SIA.trailFirst+e.slot*SIA.trailGap; let acc=0, q=CPATH[CPATH.length-1]||UPP; for(let k=1;k<CPATH.length;k++){ acc+=Math.hypot(CPATH[k].x-CPATH[k-1].x,CPATH[k].z-CPATH[k-1].z); if(acc>=want){ q=CPATH[k]; break; } } hx=q.x; hz=q.z; }
    if(e.st===0){ if(trail){ P.x+=(hx-P.x)*Math.min(1,dt*12); P.z+=(hz-P.z)*Math.min(1,dt*12); P.y=1.2; } else P.set(hx,1.2,hz);
      if(e.cd<=0){ let best=null, bd=C.escSeek; for(const m of M){ if(m.dead||(m.escT||0)>SIMT) continue; const d=Math.hypot(m.p.x-UPP.x,m.p.z-UPP.z)-m.r-(sel===7&&m.ubomb?URI.prefer:0);   /* 우리: 폭탄 심긴 운석부터 (두 대째로 터뜨리게) */ if(d<bd&&!ESC.some(o=>o!==e&&o.tg===m)){ bd=d; best=m; } } if(best){ e.tg=best; e.st=1; e.sx=P.x; e.sz=P.z; } } }
    else if(e.st===1){ const m=e.tg; if(!m||m.dead){ e.st=2; e.tg=null; continue; } const dx=m.p.x-P.x, dz=m.p.z-P.z, d=Math.hypot(dx,dz)||1, st=Math.min(d,C.escGo*dt); P.x+=dx/d*st; P.z+=dz/d*st;
      if(sel===2){ if(!e.btr) e.btr=bandNew(); bandPush(e.btr,P.x,P.z); }   /* 시아 가드: 실제로 날아간 길(휘면 휜 대로) = 와류 띠 */
      if(d<m.r*.55+.7){ m.escT=SIMT+.3; const ow=CUR; CUR=player; hitMeteor(m); if(sel===4&&!m.dead) m.anchorT=SIMT+VUL.anchor;   /* 윤슬 가드: 박치기한 운석에 앵커 → 별자리에 이어짐 */ if(!m.dead&&m.kick) m.kick.set(dx/d*C.escPush,0,dz/d*C.escPush);
        if(e.c>=cost){ const pw=BTCFG.low+(1-BTCFG.low)*Math.min(1,e.c/mx); e.c-=cost; const k=Math.max(1,Math.round((T.escK+Math.floor(T.escKPer*n))*pw)), bb=bundles(k,bsOf(k)), a0=Math.atan2(dz,dx);
          bb.forEach((nn,j)=>{ const a=a0+(j-(bb.length-1)/2)*.5; spawnBullet(sel,new THREE.Vector3(P.x,1.2,P.z),new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,noJit:true,n:nn,sp:26,life:1.2}); }); }
        CUR=ow; burst(m.p,TYPES[sel].c,6,.6); if(sel===5&&e.pow>0) yunoGuardShot(e,dx/d,dz/d); if(sel===3) hnGuardHit(m,T.escK); if(sel===7) uriGuardHit(m);   /* 우리 가드: 폭탄 심고 → 두 대째 꽝 */   /* 하늬 가드: 때린 자리에 분홍 흡인원 (강화면 크게) */ e.tg=null; if(sel===2){ e.st=3; e.tx=dx/d; e.tz=dz/d; e.thr=SIA.escThrough+m.r; e.sx=e.sx??P.x; } else e.st=2; if(e.c<cost){ escBreak(e); continue; } } }
    else if(e.st===3){ const st=Math.min(e.thr,C.escGo*dt); P.x+=e.tx*st; P.z+=e.tz*st; e.thr-=st; if(e.btr) bandPush(e.btr,P.x,P.z); if(e.thr<=0){ if(e.btr) e.btr.done=true; e.btr=null; e.sx=undefined; e.st=2; } }
   /* 시아 가드: 꿰뚫고 지나갔다가 되돌아옴, 지나간 길 = 와류 띠 */
    else { const dx=hx-P.x, dz=hz-P.z, d=Math.hypot(dx,dz)||1, st=Math.min(d,C.escBack*dt); P.x+=dx/d*st; P.z+=dz/d*st; if(d<=st+.6){ e.st=0; e.cd=C.escCd; } } }
  for(const e of ESC){ const P=e.o.position; if(e.px!==undefined){ const vx=P.x-e.px, vz=P.z-e.pz; if(vx*vx+vz*vz>1e-6){ const h=Math.atan2(vz,vx); e.h=e.h===undefined?h:e.h+Math.atan2(Math.sin(h-e.h),Math.cos(h-e.h))*Math.min(1,dt*14); } }   /* 보는 방향 = 움직이는 방향 (부드럽게) */
    e.px=P.x; e.pz=P.z; const h=e.h||0; e.o.rotation.y=-h+Math.PI/2;
    if(e.g) miniGSet(e.g,P.x,P.z,.95,.2,e.c/mx,h); } }
function traits2Reset(){ MINES.forEach(q=>scene.remove(q.o)); MINES.length=0; TPATH.length=0; ESC.forEach(e=>rmC(e)); ESC.length=0; mineD=escT=0; wasBoost=false; }
