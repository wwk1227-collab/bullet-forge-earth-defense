// 팔각 = 자성체 (터렛 대신): 부스터 중 주변 내 자탄을 끌어당겨 말 둘레에 돌림 (모으기는 공짜)
// 팔각은 부스터만으로는 부스터 탄 게이지가 안 차고, 자탄을 하나 모을 때마다 gain 만큼 참
// 도는 자탄이 운석에 닿으면 박혀서 한 대씩 + 부스터 탄 boom 을 써서 펑 터짐 (들이박기)
// 도는 개수 = 게이지 ÷ gain: 게이지가 줄면 바깥 자탄부터 풀려 날아감, 바닥나면 다 풀림. 숫자는 balance.js 의 MAGCFG
const MAG=[]; let magA=0;
/* 띠 자리 수 (= 게이지 칸 수): max + per×주입, 최대 cap */
const magCap=()=>Math.min(MAGCFG.cap,MAGCFG.max+Math.floor(MAGCFG.per*mainInj()));
function magRelease(k){ const C=MAGCFG;
  for(let i=0;i<k && MAG.length;i++){ const b=MAG.pop(); b.mag=false; if(b.dead) continue;
    const dx=b.p.x-UPP.x, dz=b.p.z-UPP.z, d=Math.hypot(dx,dz)||1;
    b.v.set(-dz/d*C.fling,0,dx/d*C.fling); b.life=0; b.max=C.flingT; } }
function magStep(dt,n){
  const C=MAGCFG;
  for(let i=MAG.length-1;i>=0;i--) if(MAG[i].dead) MAG.splice(i,1);
  if(sel!==6||skillOf()!=='escort'){ if(MAG.length) magRelease(MAG.length); return; }
  const cap=magCap(); let gathering=false;
  /* 부스터 쓰면: 어디 있든 놀고 있는 내 자탄을 전부 끌어옴 (한 번 끌리기 시작하면 부스터 끝나도 계속 옴).
     끌려오는 자탄은 탄처럼 날아오므로 오는 길에 운석에 부딪히면 그대로 맞고 끝남. grab 안에 오면 띠에 붙음 (+게이지) */
  for(const b of B){
    if(b.dead||!b.kid||b.mag||b.owner!==player||b.stuck) continue;
    /* 놀고 있는 자탄만: 떠서 기다리는 지뢰(아직 추적 안 함) 또는 거의 멈춘 자탄. 날아가는 중·추적 중인 건 안 건드림 */
    /* R>0 이면 주변(반경 R)에 있는 것만. idleOnly 면 놀고 있는 것만 */
    const dx=UPP.x-b.p.x, dz=UPP.z-b.p.z, d=Math.hypot(dx,dz);
    if(!b.pulling){ if(!BOOSTVIS) continue; if(C.R>0 && d>C.R) continue;
      if(C.idleOnly && !((b.hover&&!b.dashed)||b.v.length()<C.idleV)) continue; b.pulling=true; if(MAG.length<cap)gathering=true; }
    if(d<C.grab && MAG.length<cap){ b.pulling=false; b.mag=true; b.hover=false; b.dashed=true; b.drag=0; b.v.set(0,0,0); MAG.push(b);
      if(SPLIT.on&&SPLIT.mag&&b.n>1&&MAG.length<cap) for(const nb of kidSplit(b,cap-MAG.length+1,.6)){ nb.mag=true; nb.hover=false; nb.dashed=true; nb.drag=0; MAG.push(nb); }   /* 띠 빈자리만큼 낱개로 풀림 */
      continue; }
    /* 띠가 꽉 차면 끌려오던 자탄은 그 자리에 멈춰 다시 놂 (말을 지나 날아가 버리지 않게) */
    if(MAG.length>=cap){ if(b.pulling){ b.pulling=false; b.v.set(0,0,0); b.hover=true; b.dashed=false; b.life=0; b.max=1.6*(b.mf||1); } continue; }
    b.hover=false; b.dashed=true; b.drag=0; b.life=0; b.max=9; b.v.set(dx/d*C.pullSp,0,dz/d*C.pullSp); }
  /* 도는 개수 = 게이지만큼 */
  /* 팔각 게이지 = 띠에 붙은 자탄 수 ÷ 자리 수 (띠가 곧 게이지). 들이박아 자탄이 없어지면 게이지도 줄어듦 → 꽉 찼다고 튕겨 나가는 일 없음 */
  /* 부스터 멈추면: 띠에 모은 자탄을 근처 운석들에 n빵으로 나눠 날림 (매그니토). 뿌릴 때 '새로 태어난' 걸로 쳐서 갓 태어난 자탄 피해(최대 2배)를 받음 */
  if(gathering&&PERF.coreSix)SFXPHYS.magnetSound('magGather');
  if(magWas&&!BOOSTVIS&&MAG.length&&C.release&&MAG.length>=Math.max(1,Math.ceil(cap*C.relMin))&&M.some(m=>!m.dead&&Math.hypot(m.p.x-UPP.x,m.p.z-UPP.z)<C.relNear+m.r)){   /* + 근처(relNear)에 운석이 있을 때만 */   /* 띠가 relMin 만큼 찼을 때만 터뜨림 → 짧게 자주 써도 계속 모임 */ const ow=CUR; CUR=player;
    const near=M.filter(m=>!m.dead&&Math.hypot(m.p.x-UPP.x,m.p.z-UPP.z)<C.relNear+m.r).sort((p,q)=>Math.hypot(p.p.x-UPP.x,p.p.z-UPP.z)-Math.hypot(q.p.x-UPP.x,q.p.z-UPP.z));
    let ki=0; const car=new Map();
    if(SPLIT.on&&SPLIT.magRe) for(const b of MAG){ if(b.dead) continue; const T=near[ki++%near.length], c=car.get(T); if(!c){ car.set(T,b); b.relT=T; } else { kidSetN(c,c.n+b.n); b.mag=false; kill(b); } }   /* 쏠 땐 다시 뭉침: 같은 운석으로 가는 자탄은 한 묶음 */
    ki=0; for(const b of MAG){ if(b.dead) continue; const T=car.size?b.relT:near[ki++%near.length]; if(!T) continue;   /* 근처 운석들에 n빵: 차례로 하나씩 나눠 날아감 */
      const t=Math.hypot(T.p.x-b.p.x,T.p.z-b.p.z)/C.relSp, tx=T.p.x+(T.v.x+T.kick.x)*t, tz=T.p.z+(T.v.z+T.kick.z)*t, dx=tx-b.p.x, dz=tz-b.p.z, d=Math.hypot(dx,dz)||1, tw=0, ux=dx/d, uz=dz/d;
      b.mag=false; b.pulling=false; b.hover=false; b.dashed=true; b.t0=SIMT; b.life=0; b.max=C.relLife; b.hit.clear(); b.p.y=1.2;
      b.v.set((ux*Math.cos(tw)-uz*Math.sin(tw))*C.relSp,0,(ux*Math.sin(tw)+uz*Math.cos(tw))*C.relSp); }
    if(PERF.coreSix)SFXPHYS.magnetSound('magLaunch');
    burst(UPP,TYPES[6].c,10,.7); MAG.length=0; CUR=ow; }
  if(PERF.coreSix&&(MAG.length||magSoundWas))SFXPHYS.magnetSound('magOrbit',MAG.length/cap);
  magSoundWas=MAG.length>0;
  magWas=BOOSTVIS;
  BT.p=btMax()*Math.min(1,MAG.length/cap);
  /* 띠: 토성 고리처럼 세 겹 (안쪽 1 + 바깥 2). 안쪽부터 share 비율로 나눠 담음.
     겹마다 살짝 찌그러진 타원(ecc)·기울기(tilt)·도는 방향과 속도(spin)가 달라 서로 어긋나게 돎. 타원 방향도 천천히 돎(prec) */
  magA+=dt; const N=MAG.length, L=C.rings, grow=C.rPer*N; let i0=0;
  L.forEach((g,k)=>{ const cnt=k===L.length-1?N-i0:Math.min(N-i0,Math.round(N*g.share)); const R=g.r+grow, o=g.rot+magA*C.prec*(k%2?-1:1);
    const co=Math.cos(o), so=Math.sin(o);
    for(let j=0;j<cnt;j++){ const b=MAG[i0+j], a=magA*g.spin+j*2*Math.PI/Math.max(1,cnt)+k;
      const lx=Math.cos(a)*R, lz=Math.sin(a)*R*g.ecc;
      b.p.set(UPP.x+lx*co-lz*so, 1.2+Math.sin(a)*g.tilt, UPP.z+lx*so+lz*co); b.v.set(0,0,0); b.life=0; b.max=9; b.hit.clear(); }
    i0+=cnt; });
}
let magWas=false,magSoundWas=false;
function magReset(){ if(magSoundWas)SFXPHYS.magnetSound("magOrbit",0); magSoundWas=false; magWas=false; for(const b of B) b.pulling=false; for(const b of MAG){ b.mag=false; if(!b.dead) kill(b); } MAG.length=0; magA=0; }
