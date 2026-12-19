// WPN-002: 검·방망이·방패 충전 순환. 다른 소환물은 기존 방식.
const cycleSword=()=>WPNCFG.on&&(sel===2||sel===4);
const cycleHammer=()=>WPNCFG.on&&sel===7;
const cycleStrike=()=>cycleSword()||cycleHammer();
const cycleHits=()=>WPNCYCLE.hits[sel];
const cycleShield=()=>WPNCFG.on&&CHG.on&&sel===1;
const WC={type:-1,ready:false,sw:null,angle:0,cd:0,used:0,lastFire:-Infinity};
const wrapWpn=a=>Math.atan2(Math.sin(a),Math.cos(a));
function cycleReset(){
  Object.assign(WC,{type:-1,ready:false,sw:null,angle:0,cd:0,used:0,lastFire:-Infinity});
  Object.assign(WPN,{on:false,c:0,c0:0,spawnMax:0,was:false,pop:-9});
  WPNCTX=false;
}
function cycleTarget(x,z,r){
  let best=null,bd=r;
  for(const m of M){
    if(m.dead) continue;
    const d=Math.hypot(m.p.x-x,m.p.z-z)-m.r*.55;
    if(d<bd){bd=d;best=m;}
  }
  return best;
}
// 생성에 소비한 충전에 비례하는 파동. 방패는 공격 대신 강한 밀침.
function cycleWave(shieldMode){
  const C=WPNCYCLE, R=(shieldMode?TRAIT2.shieldR:C.waveR)*Math.sqrt(Math.min(1,WPN.c0/btMax()));
  const origin=new THREE.Vector3(PL.x,1.2,PL.z);
  ringFx(origin,TYPES[sel].c,R,C.grow,'boom');
  const ow=CUR; CUR=player;
  for(const m of M){
    if(m.dead) continue;
    const dx=m.p.x-PL.x,dz=m.p.z-PL.z,d=Math.hypot(dx,dz);
    if(d>R+m.r*.55) continue;
    if(shieldMode){
      if(m.mx==='drill') continue;
      const f=Math.min(1,WPN.c0/btMax());
      const sp=C.shieldPush*(C.pushFloor+(1-C.pushFloor)*f)/Math.sqrt(Math.max(1,bladeMass(m)));
      const a=d>0?Math.atan2(dz,dx):pHead;
      m.kick.set(Math.cos(a)*sp,0,Math.sin(a)*sp);
      m.batT=SIMT+TRAIT2.batFly; m.batN=0; m.kickBy=player;
    }else hitMeteor(m,WPN.c0*C.waveDamage);
  }
  CUR=ow;
}
function cycleCreate(){
  WPN.on=true; WPN.spawnMax=btMax(); WPN.c=WPN.c0=BT.p; BT.p=0; WPN.pop=SIMT;
  WC.ready=false; WC.used=0; WC.sw=null; WC.cd=0; WC.angle=pHead+Math.PI;
  bladeLen=0; hamL=0; shieldR=0; BLADEP=null; BA.length=0; SWTR.length=0;
  if(!cycleHammer()) cycleWave(cycleShield());
}
// 최초 소환은 부스터 입력으로, 파괴 뒤는 남은 충전이 충분하면 자동으로 교체.
function cycleSummon(){
  if(!cycleStrike()&&!cycleShield()) return;
  if(WC.type!==sel){ cycleReset(); WC.type=sel; }
  if(WPN.on) return;
  if(boostKey||BOOSTVIS) WC.ready=true;
  if(WC.ready&&BT.p>=btMax()*WPNCYCLE.minCharge) cycleCreate();
}
function cycleBreak(){
  WPN.on=false; WPN.c=0; WC.ready=true; WC.sw=null;
  bladeLen=0; hamL=0; shieldR=0; BLADEP=null; SWTR.length=0;
  for(const D of DENTS){ if(D.m) D.m.dentOn=false; D.m=null; D.hold=0; }
}
// 산탄처럼 자탄 수를 분배하되, 가장 가까운 운석으로 각각 발사한다.
function cycleFragments(pts,charge){
  if(charge<=0) return;
  const k=Math.max(1,Math.round(MAINVOL*WPNCFG.kidK*charge/btMax()));
  const bb=bundles(k,bsOf(k)), ow=CUR; CUR=player;
  bb.forEach((nn,i)=>{
    const q=pts[Math.floor((i+.5)*pts.length/bb.length)]||pts[0];
    const m=cycleTarget(q[0],q[1],WPNCFG.near);
    const a=m?Math.atan2(m.p.z-q[1],m.p.x-q[0]):i*Math.PI*2/bb.length;
    spawnBullet(sel,new THREE.Vector3(q[0],1.2,q[1]),new THREE.Vector3(Math.cos(a),0,Math.sin(a)),
      {kid:true,n:nn,sp:WPNCFG.kidSp,life:WPNCFG.kidLife});
  });
  CUR=ow;
}
function cycleLeverFire(){
  return FIRE>0&&!!TGT&&(backKey||((strafe!==0||(WHEEL.on&&!!WHEEL.mv))&&
    ((SHOTM&&!SHOTM.dead)||SIMT-WC.lastFire<WPNCYCLE.fireWindow)));
}
function cycleSwordStep(dt,base,reach){
  const C=WPNCYCLE;
  if(!WPN.on) return base;
  WC.cd=Math.max(0,WC.cd-dt);
  if(!WC.sw){
    WC.angle=base;
    if(SIMT-WPN.pop<C.grow||WC.cd>0||!(BOOSTVIS||cycleLeverFire())) return base;
    const m=cycleTarget(PL.x,PL.z,reach);
    if(!m) return base;
    const a=Math.atan2(m.p.z-PL.z,m.p.x-PL.x), d=wrapWpn(a-base);
    const dir=d<0?-1:1;
    const arc=d+dir*C.followThrough;
    const spend=Math.min(WPN.c,WPN.c0/cycleHits());
    const duration=Math.abs(arc)/C.swingRate[sel];
    WC.sw={from:base,arc,elapsed:0,prev:0,hit:new Set(),spend,reach,duration};
  }
  const s=WC.sw;
  s.elapsed=Math.min(s.duration,s.elapsed+dt);
  const next=s.arc*s.elapsed/s.duration;
  const ow=CUR; CUR=player;
  for(const m of M){
    if(m.dead||s.hit.has(m)) continue;
    const dx=m.p.x-PL.x,dz=m.p.z-PL.z,d=Math.hypot(dx,dz);
    if(d>s.reach+m.r*.55) continue;
    const a=wrapWpn(Math.atan2(dz,dx)-s.from), pad=Math.asin(Math.min(1,(m.r*.55+C.hitPad)/Math.max(d,.01)));
    const lo=Math.min(s.prev,next)-pad,hi=Math.max(s.prev,next)+pad;
    if(![a,a+Math.PI*2,a-Math.PI*2].some(v=>v>=lo&&v<=hi)) continue;
    s.hit.add(m);
    if(cycleHammer()) cycleHammerImpact(m,d,s); else hitMeteor(m,s.spend);
  }
  CUR=ow; s.prev=next; WC.angle=s.from+next;
  if(s.elapsed>=s.duration){
    WPN.c=Math.max(0,WPN.c-s.spend); WC.used++; WC.sw=null; WC.cd=C.swingGap;
    if(WC.used>=cycleHits()){
      const pts=Array.from({length:TRAIT.bendN+1},(_,i)=>{
        const r=s.reach*i/TRAIT.bendN;
        return [PL.x+Math.cos(WC.angle)*r,PL.z+Math.sin(WC.angle)*r];
      });
      cycleFragments(pts,s.spend);
      ringFx(new THREE.Vector3(PL.x,1.2,PL.z),TYPES[sel].c,C.waveR,C.grow,'boom');
      cycleBreak(); cycleSummon();
    }
  }
  return WC.angle;
}
// 육각은 휘두르는 동안 기존 방망이의 홈런/연쇄 역할 유지.
// 회전 한 번당 차감은 공통 순환에서만 하고, 충돌 개수마다 중복 차감하지 않는다.
function cycleHammerImpact(m,d,s){
  const T=TRAIT2,n=mainInj(),a=Math.atan2(m.p.z-PL.z,m.p.x-PL.x);
  const dir=Math.sign(s.arc),tx=-Math.sin(a)*dir,tz=Math.cos(a)*dir;
  const head=d>=s.reach*T.hamSweet && WPNCYCLE.swingRate[7]*d>=T.hamSwing;
  if(head){
    const ox=tx*.75+Math.cos(a)*.45,oz=tz*.75+Math.sin(a)*.45,ol=Math.hypot(ox,oz)||1;
    const sp=T.hrSp*(1+T.hrSpPer*n)*btPow();
    m.kick.set(ox/ol*sp,0,oz/ol*sp);
    m.batT=SIMT+T.batFly*1.5;m.batN=T.batChain+1+Math.floor(T.batChainPer*n);
    hitMeteor(m);if(!m.dead) hitMeteor(m);burst(m.p,TYPES[7].c,12,1);
  }else{
    m.kick.set(tx*T.batSp,0,tz*T.batSp);m.batT=SIMT+.4;m.batN=0;hitMeteor(m);
  }
}
// 질량과 실제 안쪽 충돌속도에 따라 방패 에너지 소모. 고속/대형 운석이 자연스러운 카운터.
function cycleShieldCost(m,ux,uz){
  const C=WPNCYCLE;
  const inward=Math.max(0,-((m.v.x+m.kick.x-Math.cos(pHead)*pSpd)*ux+
    (m.v.z+m.kick.z-Math.sin(pHead)*pSpd)*uz));
  const speed=Math.max(C.speedMin,Math.min(C.speedMax,inward/C.speedRef));
  const cost=BTCFG.shove*Math.pow((m.r||1)/CHG.shoveRef,2)*meteorMass()*speed;
  return Math.max(CHG.shoveMin,Math.min(C.shoveMax,cost))*btMax();
}
function cycleShieldBreak(){
  const r=shieldR, pts=Array.from({length:TRAIT2.shieldLayers*4},(_,i)=>{
    const a=i/(TRAIT2.shieldLayers*4)*Math.PI*2;
    return [PL.x+Math.cos(a)*r,PL.z+Math.sin(a)*r];
  });
  cycleFragments(pts,WPN.c);
  ringFx(new THREE.Vector3(PL.x,1.2,PL.z),TYPES[1].c,r,WPNCYCLE.grow,'boom');
  cycleBreak();
}
