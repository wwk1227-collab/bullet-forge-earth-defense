// WPN-004: 수동 근접무기와 연료 이전. 여울 방패는 기존 WPN-002 방식 유지.
const cycleSword=()=>WPNCFG.on&&(sel===2||sel===4);
const cycleHammer=()=>WPNCFG.on&&sel===7;
const cycleStrike=()=>cycleSword()||cycleHammer();
const cycleHits=()=>WPNCYCLE.hits[sel];
const manualUnit=()=>btMax()/cycleHits();
const manualRemaining=()=>WPN.on&&WPN.c>0?Math.min(cycleHits(),Math.max(1,Math.ceil(WPN.c/manualUnit()-1e-8))):0;
const cycleShield=()=>WPNCFG.on&&CHG.on&&sel===1;
const WC={type:-1,ready:false,cd:0,used:0,prev:null,angle:null,contacts:new Set()};
const wrapWpn=a=>Math.atan2(Math.sin(a),Math.cos(a));
function cycleReset(){
  Object.assign(WC,{type:-1,ready:false,cd:0,used:0,prev:null,angle:null,contacts:new Set()});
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
  WC.ready=false; WC.used=0; WC.cd=0; WC.prev=null; WC.angle=null; WC.contacts.clear();
  bladeLen=0; hamL=0; shieldR=0; BLADEP=null; BA.length=0; SWTR.length=0;
  cycleWave(true);
}
// 여울만 이전 소환 조건 유지. 근접 3종은 부스터 탄을 실제로 소비할 때만 생성.
function cycleSummon(){
  if(!cycleShield()) return;
  if(WC.type!==sel){ cycleReset(); WC.type=sel; }
  if(WPN.on) return;
  if(boostKey||BOOSTVIS) WC.ready=true;
  if(WC.ready&&BT.p>=btMax()*WPNCYCLE.minCharge) cycleCreate();
}
function cycleBreak(){
  WPN.on=false; WPN.c=0; WC.ready=true; WC.prev=null; WC.angle=null; WC.contacts.clear();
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
// 이미 소비한 부스터 탄만 무기에 이전. 최대치 초과분은 이동 연료로만 사용.
function cycleDeposit(charge){
  if(!cycleStrike()||!(charge>0)) return;
  if(WC.type!==sel){ cycleReset(); WC.type=sel; }
  if(!WPN.on){
    WPN.on=true; WPN.c=WPN.c0=0; WPN.spawnMax=btMax(); WPN.pop=SIMT;
    WC.used=0; WC.cd=0; WC.prev=null; WC.angle=null; WC.contacts.clear();
    bladeLen=0; hamL=0; hamA=null; BLADEP=null; BA.length=0; SWTR.length=0;
  }
  WPN.c=Math.min(btMax(),WPN.c+charge); WPN.c0=Math.max(WPN.c0,WPN.c); WPN.spawnMax=btMax();
}
// WPN-005: the same natural angular lag as Yunseul's tested weapon, for all three.
function manualTailAngles(base,dt){
  const N=TRAIT.bendN, SW=TRAIT.star;
  if(BA.length!==N+1){ BA.length=0; for(let k=0;k<=N;k++) BA.push(base); }
  BA[0]=base;
  for(let k=1;k<=N;k++){
    const K=k/N<SW.from?SW.K0:SW.K;
    BA[k]+=wrapWpn(BA[k-1]-BA[k])*(1-Math.exp(-dt*K));
  }
}
function manualTailPoints(length,x,z){
  const N=TRAIT.bendN, seg=length/N, pts=[[x,z]];
  for(let k=1;k<=N;k++){
    x+=Math.cos(BA[k])*seg; z+=Math.sin(BA[k])*seg; pts.push([x,z]);
  }
  return pts;
}
// One spent stroke releases its typed children. Retain the previous charge-based child
// quantity, speed and lifetime; standard pierce, fan, explosion, no new damage factor.
function manualFragments(pts,charge,target,base,omega){
  if(charge<=0) return;
  const k=Math.max(1,Math.round(MAINVOL*WPNCFG.kidK*charge/btMax()));
  const bb=bundles(k,bsOf(k)), ow=CUR; CUR=player;
  bb.forEach((nn,i)=>{
    const q=pts[Math.floor((i+.5)*pts.length/bb.length)]||pts[0];
    const m=target&&!target.dead?target:cycleTarget(q[0],q[1],WPNCFG.near);
    const dx=m?m.p.x-q[0]:0,dz=m?m.p.z-q[1]:0;
    let a=Math.hypot(dx,dz)>.001?Math.atan2(dz,dx):base+Math.sign(omega)*Math.PI/2;
    if(sel===4&&bb.length>1) a+=WPNKID.fan*(-1+2*i/(bb.length-1));
    spawnBullet(sel,new THREE.Vector3(q[0],1.2,q[1]),new THREE.Vector3(Math.cos(a),0,Math.sin(a)),
      {kid:true,n:nn,sp:WPNCFG.kidSp,life:WPNCFG.kidLife,kp:sel===2?WPNKID.pierce:0,boom:sel===7});
  });
  CUR=ow;
}
// 실제 휘어진 검 / 봉 중심선 접촉 테스트. 표적을 향해 무기 각도를 강제 변경하지 않는다.
function manualContact(m,points,r){
  let best=Infinity,along=0,total=0;
  for(let k=1;k<points.length;k++){
    const a=points[k-1],b=points[k],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    const f=len?Math.max(0,Math.min(1,((m.p.x-a[0])*dx+(m.p.z-a[1])*dz)/(len*len))):0;
    const d=Math.hypot(m.p.x-a[0]-f*dx,m.p.z-a[1]-f*dz);
    if(d<best){ best=d; along=total+len*f; }
    total+=len;
  }
  return best<=r?{distance:best,along,reach:total}:null;
}
// 시험 판정: 실제 회전 중 처음 닿은 적 1개를 1회 공격으로 계산. 계속 겹치는 적은
// 분리 후 재접촉 전까지 재차감 금지. 빠른 회전에서는 프레임 사이의 실제 궤적도 검사.
function manualStrikeStep(dt,base,points,width){
  if(!cycleStrike()||!WPN.on) return false;
  const C=WPNMANUAL, prev=WC.prev, old=WC.angle;
  WC.prev=points; WC.angle=base; WC.cd=Math.max(0,WC.cd-dt);
  if(!prev||prev.length!==points.length||old===null||dt<=0||SIMT-WPN.pop<WPNCYCLE.grow) return false;
  let omega=wrapWpn(base-old)/dt;
  // 휘어진 꼬리가 한 박자 늦게 돌아올 때도 실제 마디의 회전만 반영한다.
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],pa=prev[i-1],pb=prev[i];
    const w=wrapWpn(Math.atan2(b[1]-a[1],b[0]-a[0])-Math.atan2(pb[1]-pa[1],pb[0]-pa[0]))/dt;
    if(Math.abs(w)>Math.abs(omega)) omega=w;
  }
  for(const m of WC.contacts){
    if(m.dead||!manualContact(m,points,m.r*.55+width+C.hitPad+.3)) WC.contacts.delete(m);
  }
  if(Math.abs(omega)<C.turnMin||WC.cd>1e-8) return false;
  let travel=0, reach=0;
  for(let i=0;i<points.length;i++){
    travel=Math.max(travel,Math.hypot(points[i][0]-prev[i][0],points[i][1]-prev[i][1]));
    reach=Math.max(reach,Math.hypot(points[i][0]-points[0][0],points[i][1]-points[0][1]));
  }
  const steps=Math.max(1,Math.min(C.sweepMax,Math.ceil(travel/C.sweepStep)));
  let chosen=null;
  for(let j=1;j<=steps&&!chosen;j++){
    const f=j/steps, path=points.map((p,i)=>[prev[i][0]+(p[0]-prev[i][0])*f,prev[i][1]+(p[1]-prev[i][1])*f]);
    for(const m of M){
      if(m.dead||WC.contacts.has(m)||(cycleHammer()&&(m.batT||0)>SIMT)) continue;
      const r=m.r*.55+width+C.hitPad;
      if(Math.hypot(m.p.x-path[0][0],m.p.z-path[0][1])>reach+r+travel) continue;
      const hit=manualContact(m,path,r);
      if(hit&&(!chosen||hit.distance<chosen.hit.distance)) chosen={m,hit,path};
    }
  }
  if(!chosen) return false;
  const {m,hit}=chosen;
  const spend=Math.min(WPN.c,manualUnit());
  const ow=CUR; CUR=player;
  if(cycleHammer()) manualHammerImpact(m,hit,base,omega);
  else hitMeteor(m,spend);
  CUR=ow;
  WC.contacts.add(m); WPN.c=Math.max(0,WPN.c-spend); if(WPN.c<1e-9) WPN.c=0; WC.used++; WC.cd=C.hitGap;
  manualFragments(chosen.path,spend,m,base,omega);
  if(WPN.c===0){
    ringFx(new THREE.Vector3(PL.x,1.2,PL.z),TYPES[sel].c,WPNCYCLE.waveR,WPNCYCLE.grow,'boom');
    cycleBreak();
  }
  return true;
}
// 육각 홈런은 실제 회전의 타격점 속도와 끝부분 여부로 판정. 기존 연쇄/밀침 유지.
function manualHammerImpact(m,hit,ang,omega){
  const T=TRAIT2,n=mainInj(),dir=Math.sign(omega)||1,ax=Math.cos(ang),az=Math.sin(ang),tx=-az*dir,tz=ax*dir;
  const head=hit.along>=hit.reach*T.hamSweet&&Math.abs(omega)*hit.along>=T.hamSwing;
  if(head){
    const ox=tx*.75+ax*.45,oz=tz*.75+az*.45,ol=Math.hypot(ox,oz)||1;
    const sp=T.hrSp*(1+T.hrSpPer*n)*btPow();
    m.kick.set(ox/ol*sp,0,oz/ol*sp);
    m.batT=SIMT+T.batFly*1.5; m.batN=T.batChain+1+Math.floor(T.batChainPer*n);
    hitMeteor(m); if(!m.dead) hitMeteor(m); burst(m.p,TYPES[7].c,12,1);
  }else{
    m.kick.set(tx*T.batSp,0,tz*T.batSp); m.batT=SIMT+.4; m.batN=0; hitMeteor(m);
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
