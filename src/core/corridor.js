// 부스터 통로: 부스터 쓰는 동안만 말 좌우 날개 끝에서 분홍 벽 두 줄이 그려짐 (놓으면 멈춤). 설치된 벽은 부스터 탄을 upkeep/초 먹으며 버티다 탄이 바닥나면 부서지고, 벽에 닿아 있던 시간 × dmgK 만큼 운석에 피해
// 그려진 벽은 CORR.life 초 동안 남았다가 흐려지며 사라짐. 운석은 벽을 못 뚫고 벽을 따라 미끄러짐 → 지구까지 가는 길이 길어짐
const CRUNS=[]; let crRun=null, crOn=false;
let crWas=false;
function corridorStep(dt){
  const C=CORR, P=player.position;
  if(sel!==3||skillOf()!=='turret'){ if(CRUNS.length) corridorReset(); crWas=false; return; }   /* 통로 벽은 수리검만 */
  if(BOOSTVIS && !crWas){ if(CRUNS.length) corridorBreak(); crRun=null; }   /* 다음 부스터를 쓰면 예전 통로는 부서지고 새로 */
  crWas=BOOSTVIS;
  crOn=BOOSTVIS;   /* 부스터를 놓으면 그리기도 바로 멈춤 → 원하는 때·곳·길이로 설치 */
  const drawing=BOOSTVIS;
  /* 설치된 통로는 부스터 탄을 조금씩 먹으며 버팀. 탄이 바닥나면 부서지며, 벽에 닿아 있던 시간만큼 운석에 피해 */
  if(!BOOSTVIS && CRUNS.length){ BT.p=Math.max(0,BT.p-C.upkeep*btMax()*dt); if(BT.p<=0) corridorBreak(); }
  if(drawing){ if(!crRun){ crRun=[]; CRUNS.push(crRun); }
    const L=crRun[crRun.length-1], hx=Math.cos(pHead), hz=Math.sin(pHead);
    if(!L || Math.hypot(P.x-L.x,P.z-L.z)>C.step){ if(L && !BOOSTVIS){ const c=Math.hypot(P.x-L.x,P.z-L.z)*C.cost*btMax(); if(BT.p<c){ crOn=false; crRun=null; } else BT.p-=c; }
      if(crRun){ crRun.push({x:P.x,z:P.z,nx:-hz,nz:hx,t:SIMT}); const mx=Math.ceil(C.maxLen/C.step); if(crRun.length>mx) crRun.splice(0,crRun.length-mx); } } }   /* 길이 제한: 오래된 쪽부터 지움 */
  else crRun=null;
   /* 벽은 다음 부스터 쓸 때까지 남음 (시간으로 안 사라짐) */
  /* 운석: 벽(좌·우 선분)에 닿으면 바깥으로 밀어내 벽을 따라 미끄러지게 */
  for(const m of M){ if(m.dead||m.bladeOnly) continue; const rr=m.r*.55+C.thick;   /* 운석탄 CC 면역 */
    for(const r of CRUNS) for(let k=0;k<r.length-1;k++){ const a=r[k], b=r[k+1];
      if(Math.abs(m.p.x-a.x)>C.w+8 && Math.abs(m.p.x-b.x)>C.w+8) continue;
      for(const sd of [1,-1]){ const ax=a.x+a.nx*C.w*sd, az=a.z+a.nz*C.w*sd, bx=b.x+b.nx*C.w*sd, bz=b.z+b.nz*C.w*sd, ux=bx-ax, uz=bz-az, l2=ux*ux+uz*uz||1;
        const t=Math.max(0,Math.min(1,((m.p.x-ax)*ux+(m.p.z-az)*uz)/l2)), qx=ax+ux*t, qz=az+uz*t, dx=m.p.x-qx, dz=m.p.z-qz, d=Math.hypot(dx,dz);
        if(d<rr && d>1e-4){ m.p.x=qx+dx/d*rr; m.p.z=qz+dz/d*rr; if(!m.crHit){ m.crT=(m.crT||0)+dt; m.crHit=true; }   /* 벽에 닿아 있던 시간 */
          /* 선 따라가기: 부딪힌 속도 그대로 선 방향으로 미끄러짐 (벽에 막혀 느려지거나 끝에서 휙 빨려 돌지 않게) */
          const ul=Math.sqrt(l2), tx=ux/ul, tz=uz/ul, vx=m.v.x, vz=m.v.z, sp=Math.hypot(vx,vz), vt=vx*tx+vz*tz;
          if(!m.sg || SIMT-(m.sgT||0)>.3) m.sg=Math.abs(vt)>sp*.15?(vt>=0?1:-1):((-m.p.x*tx-m.p.z*tz)>=0?1:-1); m.sgT=SIMT; const sg=m.sg;   /* 미끄러질 쪽은 닿는 동안 고정 (정면으로 박으면 좌우로 떨던 것), 정면이면 지구 쪽으로 */
          if(t>0&&t<1&&!m.slid){ const extra=(sp-Math.abs(vt))*dt; m.p.x+=tx*sg*extra; m.p.z+=tz*sg*extra; m.slid=true; } } } } }
  for(const m of M){ m.slid=false; m.crHit=false; }
}
function corridorDraw(){ const C=CORR;
  for(const r of CRUNS){ if(r.length<2) continue; for(const sd of [1,-1]){ const pts=r.map(p=>({x:p.x+p.nx*C.w*sd,z:p.z+p.nz*C.w*sd,a:.95})); ribbonA(pts,.1,C.color,1.1); } } }
function corridorBreak(){ const C=CORR, ow=CUR; CUR=player;
  for(const r of CRUNS) for(let k=0;k<r.length;k+=3) burst(new THREE.Vector3(r[k].x,1,r[k].z),C.color,2,.35);   /* 벽 조각 */
  for(const m of M){ if(m.dead||!m.crT) continue; let n=Math.min(C.dmgCap,Math.round(m.crT*C.dmgK)); while(n-->0&&!m.dead) hitMeteor(m); m.crT=0; }
  CUR=ow; CRUNS.length=0; crRun=null; }
function corridorReset(){ CRUNS.length=0; crRun=null; crOn=false; for(const m of M) m.crT=0; }
