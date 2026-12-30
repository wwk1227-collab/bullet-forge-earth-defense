// WPN-006: 수동 근접 4종의 공통 연료 이전, 생성, 접촉, 소모 및 자탄.
/* MOV-001: 말이 아니라 고른 특수기로 (검 = 세모·별·하늬·태을 같은 검, 우리 = 날리는 검, 방패 = 원 고리) */
const cycleSword=()=>WPNCFG.on&&skillOf()==='sword'&&sel!==7;
const cycleHammer=()=>WPNCFG.on&&skillOf()==='sword'&&sel===7;
const cycleRing=()=>WPNCFG.on&&skillOf()==='shield';
const cycleStrike=()=>cycleSword()||cycleHammer()||cycleRing();
const cycleHits=()=>WPNCYCLE.hits[sel]||5;
const manualUnit=()=>btMax()/cycleHits();
const manualRemaining=()=>WPN.on&&WPN.c>0?Math.min(cycleHits(),Math.max(1,Math.ceil(WPN.c/manualUnit()-1e-8))):0;
const WC={type:-1,cd:0,used:0,prev:null,prevRaw:null,origin:null,angle:null,length:0,earth:null,contacts:new Set()};
const wrapWpn=a=>Math.atan2(Math.sin(a),Math.cos(a));
function resetWeaponPath(){
  Object.assign(WC,{prev:null,prevRaw:null,origin:null,angle:null,length:0,earth:null});
  WC.contacts.clear(); BA.length=0; SWTR.length=0; drawn=false;
  for(const t of [1,2,3,4,5,6,7]) hideWeaponStrokes(t);
}
function cycleReset(){
  resetWeaponPath(); Object.assign(WC,{type:-1,cd:0,used:0});
  Object.assign(WPN,{on:false,c:0,c0:0,spawnMax:0,pop:-9});
  WPNCTX=false;
}
function cycleBreak(){ if(WPN.on&&PERF.coreSix) SFXPHYS.bladeEdge(false); WPN.on=false; WPN.c=0; resetWeaponPath(); }
function cycleDeposit(charge){
  if(!cycleStrike()||!(charge>0)) return;
  if(WC.type!==sel){ cycleReset(); WC.type=sel; }
  if(!WPN.on){
    resetWeaponPath(); Object.assign(WPN,{on:true,c:0,c0:0,spawnMax:btMax(),pop:SIMT}); if(PERF.coreSix) SFXPHYS.bladeEdge(true); WC.used=0; WC.cd=0;
  }
  const over=Math.max(0,WPN.c+charge-btMax()); if(over>0&&typeof starMineFeed==='function'){ starMineFeed(over); hnFeed(over); uriFeed(over); }   /* 넘친 부스터탄: 윤슬 파편 지뢰 · 시아 관통 지뢰 */
  WPN.c=Math.min(btMax(),WPN.c+charge); WPN.c0=Math.max(WPN.c0,WPN.c); WPN.spawnMax=btMax();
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
// WPN-005: the same natural angular lag as Yunseul's tested weapon, for all three.
function manualTailAngles(base,dt){
  const N=TRAIT.bendN, SW=TRAIT.star;
  if(BA.length!==N+1){ BA.length=0; for(let k=0;k<=N;k++) BA.push(base); }
  BA[0]=base;
  const UB=sel===7?URIBLADE:sel===3?HNBLADE:sel===6?TAEBLADE:sel===5?SQBLADE:null, U=!!(UB&&UB.on);   /* 12-28 18:05·18:20 디렉터: 우리 육각검·하늬 검은 60% 지점부터 샴시르처럼 자연스럽게 휨 (끝만 꺾이지 않게 빠르기를 서서히 바꿈) */
  for(let k=1;k<=N;k++){
    const f=k/N, K=U?((f<UB.from||UB.from>=1)?UB.K0:UB.K1*Math.pow(UB.K/UB.K1,Math.pow((f-UB.from)/(1-UB.from),UB.ease))):(f<SW.from?SW.K0:SW.K);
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
  const k=Math.max(1,Math.round(btVolume()*WPNCFG.kidK*charge/btMax()));
  const bb=bundles(k,bsOf(k)), ow=CUR; CUR=player;
  bb.forEach((nn,i)=>{
    let q=pts[Math.floor((i+.5)*pts.length/bb.length)]||pts[0];
    if(cycleRing()&&target){
      // 원형 검은 타격 위치 인근에서 자탄이 튀어나온다.
      let j=0,d=Infinity; for(let v=0;v<pts.length-1;v++){const r=Math.hypot(target.p.x-pts[v][0],target.p.z-pts[v][1]);if(r<d){d=r;j=v;}}
      q=pts[(j+i-Math.floor(bb.length/2)+pts.length-1)%(pts.length-1)];
    }
    const m=target&&!target.dead?target:cycleTarget(q[0],q[1],WPNCFG.near);
    const dx=m?m.p.x-q[0]:0,dz=m?m.p.z-q[1]:0;
    let a=Math.hypot(dx,dz)>.001?Math.atan2(dz,dx):base+Math.sign(omega)*Math.PI/2;
    if(sel===4&&bb.length>1) a+=WPNKID.fan*(-1+2*i/(bb.length-1));
    spawnBullet(sel,new THREE.Vector3(q[0],1.2,q[1]),new THREE.Vector3(Math.cos(a),0,Math.sin(a)),
      {kid:true,n:nn,sp:WPNCFG.kidSp,life:WPNCFG.kidLife,kp:sel===2?WPNKID.pierce:0,kb:sel===1?WPNKID.bounce:0,boom:sel===7});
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
function manualStrikeStep(dt,base,points,width,raw=points,origin=[PL.x,PL.z]){
  if(!cycleStrike()||!WPN.on) return false;
  if(sel===0&&cycleRing()) return false;   /* 12-26: 오각(아라) 방패는 치지 않고 장판으로 느리게 (araStep) */
  const C=WPNMANUAL, prev=WC.prev, old=WC.angle, prevRaw=WC.prevRaw, oldOrigin=WC.origin;
  WC.prev=points; WC.prevRaw=raw; WC.origin=origin; WC.angle=base; WC.cd=Math.max(0,WC.cd-dt);
  if(!prev||prev.length!==points.length||old===null||dt<=0||SIMT-WPN.pop<WPNCYCLE.grow) return false;
  let omega=wrapWpn(base-old)/dt;
  if(PERF.coreSix){
    const travelSpeed=cycleRing()&&oldOrigin?Math.hypot(origin[0]-oldOrigin[0],origin[1]-oldOrigin[1])/dt:0;
    SFXPHYS.bladeTurn(omega,dt,travelSpeed);
  }
  // 휘어진 꼬리가 한 박자 늦게 돌아올 때도 실제 마디의 회전만 반영한다.
  for(let i=1;!cycleRing()&&i<raw.length;i++){
    const a=raw[i-1],b=raw[i],pa=prevRaw[i-1],pb=prevRaw[i];
    const w=wrapWpn(Math.atan2(b[1]-a[1],b[0]-a[0])-Math.atan2(pb[1]-pa[1],pb[0]-pa[0]))/dt;
    if(Math.abs(w)>Math.abs(omega)) omega=w;
  }
  for(const m of WC.contacts){
    if(m.dead||!manualContact(m,points,m.r*.55+width+C.hitPad+.3)) WC.contacts.delete(m);
  }
  const moving=cycleRing()&&oldOrigin&&Math.hypot(origin[0]-oldOrigin[0],origin[1]-oldOrigin[1])/dt>=C.ringMoveMin;
  if((Math.abs(omega)<C.turnMin&&!moving)||WC.cd>1e-8) return false;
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
  let spend=Math.min(WPN.c,manualUnit());
  if(SWSPEND.on&&!cycleRing()&&!cycleHammer()&&!(SWSPEND.spray||[]).includes(sel)){ const mom=stanceMom()||1, need=(m.hp||0)/mom; if(need<spend) spend=Math.max(spend*SWSPEND.min,need*SWSPEND.pad); }   /* 12-30 23:22 디렉터: 잔돌에 검이 통째로 닳음 → 깨는 데 필요한 만큼만 씀 (최소 한 칸의 min) */
  const ow=CUR; CUR=player;
  if(cycleHammer()) manualHammerImpact(m,hit,base,omega,spend);
  else if(cycleRing()){ hitMeteor(m,spend*WPNCYCLE.ringDmg*stanceMom()); if(sel===5) shieldShove(m); if(sel===7) uriShieldHit(m); }   /* MOV-001: 방패도 한 대 위력 (오버댐 탄). 네모는 닿은 면 바깥으로 밀침 */
  else { hitMeteor(m,spend*stanceMom()); if(sel===3&&typeof hnSwordHit==='function') LATER.push({at:0,fn:()=>hnSwordHit(m)}); }   /* 빠른 성향: 달리는 만큼 한 대가 셈. 하늬: 검으로 친 자리만 흡인원 (12-25 22:23 수정) */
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
function manualHammerImpact(m,hit,ang,omega,spend=0){
  const dmg=Math.max(1,spend*WPNCYCLE.hamDmg*stanceMom());   /* MOV-001: 날리는 검도 한 대 위력 (검 한 대 × hamDmg, 홈런 연쇄가 따로 있어 낮춤) → 오버댐 자탄 */
  const T=TRAIT2,n=mainInj(),dir=Math.sign(omega)||1,ax=Math.cos(ang),az=Math.sin(ang),tx=-az*dir,tz=ax*dir;
  const head=hit.along>=hit.reach*T.hamSweet&&Math.abs(omega)*hit.along>=T.hamSwing;
  if(sel===7&&(m.uvT||0)<SIMT&&uriLines()>0){ m.uvT=SIMT+.4; uriBoom(m.p); }   /* 우리 검: 테두리 줄 있으면 꽝 */
  if(head){
    const ox=tx*.75+ax*.45,oz=tz*.75+az*.45,ol=Math.hypot(ox,oz)||1;
    const sp=T.hrSp*(1+T.hrSpPer*n)*btPow();
    m.kick.set(ox/ol*sp,0,oz/ol*sp);
    m.batT=SIMT+T.batFly*1.5; m.batN=T.batChain+1+Math.floor(T.batChainPer*n);
    hitMeteor(m,dmg); burst(m.p,TYPES[7].c,12,1);
  }else{
    m.kick.set(tx*T.batSp,0,tz*T.batSp); m.batT=SIMT+.4; m.batN=0; hitMeteor(m,dmg*.5);
  }
}

// 하나의 샘플 경로를 렌더링·충돌에 공용. 원은 고정된 표본 방향을 사용해서
// 회전이나 겹 수 변화가 가짜 이동으로 계산되지 않도록 한다.
function weaponSample(points,N){
  const last=points.length-1;
  return Array.from({length:N+1},(_,j)=>{
    const h=j/N*last,k=Math.min(last-1,Math.floor(h)),f=h-k,a=points[k],b=points[k+1];
    return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
  });
}
function weaponRingPath(x,z,r,N=WPNVIS.ringSegments){
  const sp=shieldPath(x,z,r,N); if(sp) return sp;   /* MOV-001: 방패는 말 모양 */
  return Array.from({length:N+1},(_,j)=>{const a=j/N*Math.PI*2;return [x+r*Math.cos(a),z+r*Math.sin(a)];});
}
function weaponNormal(points,j,closed){
  const last=points.length-1, a=points[j===0?(closed?last-1:0):j-1], b=points[j===last?(closed?1:last):j+1],
    dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||1;
  return [-dz/d,dx/d];
}
/* 지금 고른 말 검의 제일 넓은 폭 배율 (strokeSpread 최대값, 날 모양 바뀔 때만 다시 계산) */
let _bsmK='',_bsmV=1;
function bladeSpreadMax(){ if(typeof strokeSpread!=='function') return 1; const k=sel+':'+(URIBLADE.on?URIBLADE.flareW:0)+':'+(HNBLADE.on?HNBLADE.spikeW:0)+':'+(TAEBLADE.on?1:0)+':'+(SQBLADE.on?SQBLADE.bodyW:0); if(k===_bsmK) return _bsmV; let m=1; for(let i=0;i<=64;i++) m=Math.max(m,strokeSpread(sel,i/64)); _bsmK=k; _bsmV=m; return m; }
// 지구와 겹치는 구간은 진입/이탈 방향 사이의 짧은 호를 따라 휜다.
// 닿아 있을 때 표면을 강제 보장하고, 해제 뒤 변형량은 완만하게 감소.
function weaponEarthPath(points,span,dt,state,closed=false){
  const C=WPNVIS,last=points.length-1,r=TRAIT2.earthR+span*.65*(closed?1:bladeSpreadMax())+C.earthGap;   /* WPN-CLIP-001 (12-29): 끝이 넓어지는 검(우리 가시 1.9배·하늬 가시 2.4배)은 제일 넓은 폭만큼 여유를 더 둠 — 우리 가시가 지구를 .28 파고들던 것 */
  const target=points.map(p=>p.slice()), inside=p=>Math.hypot(...p)<r;
  const angle=p=>Math.atan2(p[1],p[0]);
  let j=0;
  while(j<=last){
    if(!inside(points[j])){j++;continue;}
    const start=j;
    while(j<=last&&inside(points[j]))j++;
    const end=j-1,left=points[Math.max(0,start-1)],right=points[Math.min(last,j)];
    const a=Math.hypot(...left)>1e-6?angle(left):Math.atan2(PL.z,PL.x);
    const b=Math.hypot(...right)>1e-6?angle(right):a;
    const delta=wrapWpn(b-a);
    for(let k=start;k<=end;k++){
      const f=(k-start+1)/(end-start+2),ang=a+delta*f;
      target[k]=[r*Math.cos(ang),r*Math.sin(ang)];
    }
  }
  if(!state.offsets||state.offsets.length!==points.length) state.offsets=points.map(()=>[0,0]);
  const out=points.map((p,i)=>{
    const to=target[i],o=state.offsets[i],dx=to[0]-p[0],dz=to[1]-p[1];
    const rate=Math.hypot(dx,dz)>Math.hypot(...o)?C.bendIn:C.bendOut,f=1-Math.exp(-rate*dt);
    // 충돌 구간에서는 지구를 뚫지 않도록 안전 경로 우선, 접촉 직전/해제는 감쇠.
    if(inside(p)){o[0]=dx;o[1]=dz;}
    else {o[0]+=(dx-o[0])*f;o[1]+=(dz-o[1])*f;}
    let x=p[0]+o[0],z=p[1]+o[1],d=Math.hypot(x,z);
    if(d<r){const a=d>1e-6?Math.atan2(z,x):angle(to);x=r*Math.cos(a);z=r*Math.sin(a);o[0]=x-p[0];o[1]=z-p[1];}
    return [x,z];
  });
  if(closed){out[last]=out[0].slice();state.offsets[last]=state.offsets[0].slice();}
  return out;
}
function weaponOffsetPath(points,offset,closed){
  return points.map((p,j)=>{const [nx,nz]=weaponNormal(points,j,closed);return [p[0]+nx*offset,p[1]+nz*offset];});
}
function manualWeaponStep(dt,n){
  drawn=cycleSword()&&WPN.on; // 기존 검 SFX 동작은 보존.
  if(!cycleStrike()||!WPN.on){ for(const t of [1,2,3,4,5,6,7]) hideWeaponStrokes(t); return; }
  const ring=cycleRing(),max=ring?WPNCYCLE.ringR:sel===2?TRAIT.tri.L:sel===4?TRAIT.star.L:cycleHammer()?TRAIT2.hamL:WPNCYCLE.swordL;
  const grow=Math.min(1,Math.max(0,(SIMT-WPN.pop)/WPNCYCLE.grow+dt/WPNCYCLE.grow));
  WC.length=max*grow;
  const wid=Math.min(TRAIT.bladeWMax,TRAIT.bladeW0+TRAIT.bladeWPer*n);
  const span=ring?WPNVIS.ringSpan*grow:cycleHammer()?TRAIT2.hamWid:Math.max(WPNVIS.minSpan,wid*2.4);
  const base=Math.atan2(-Math.cos(player.rotation.y),-Math.sin(player.rotation.y))+Math.PI;
  const x=player.position.x,z=player.position.z;
  let raw;
  if(ring){raw=weaponRingPath(x,z,Math.max(.01,WC.length-span/2));}
  else{manualTailAngles(base,dt);raw=weaponSample(manualTailPoints(WC.length,x,z),WPNVIS.segments);}
  WC.earth=WC.earth||{};
  const safe=weaponEarthPath(raw,span,dt,WC.earth,ring);
  // 원형 검은 실제 남은 겹만 타격. 선형 검은 기존 중심선 판정을 유지한다.
  const count=manualRemaining(),lost=5-count,spacing=span/4;
  const hitPath=ring?weaponOffsetPath(safe,lost*spacing/2,true):safe;
  const hitWidth=ring?(count-1)*spacing/2:cycleHammer()?TRAIT2.hamWid/2:wid;
  WPNCTX=true;
  manualStrikeStep(dt,base,hitPath,hitWidth,raw,[x,z]);
  WPNCTX=false;
  if(!WPN.on){drawn=false;return;}
  drawWeaponStrokes(cycleRing()?1:(sel===2||sel===4||sel===7||sel===3||sel===5||sel===6)?sel:2,   /* 12-28: 하늬·태을도 자기 검 모양 (예전엔 세모 검 모양을 빌려 씀) */safe,manualRemaining(),span,dt,sel);   /* MOV-001: 모양은 특수기, 색은 말 (자기 검 없는 말은 세모 검 모양) */
  if(cycleSword()){
    const tip=safe[safe.length-1];SWTR.unshift({x:tip[0],z:tip[1],t:SIMT});
    while(SWTR.length&&(SIMT-SWTR[SWTR.length-1].t>TRAIT.swTrail||SWTR.length>60)) SWTR.pop();
  }
}

/* 근접 특수기(검·망치) 피해 표시: 운석탄(RVB)은 이 동안 맞은 것만 깨짐 */
{ const _ms=manualStrikeStep, _mh=manualHammerImpact;
  manualStrikeStep=function(...a){ BLADEHIT++; try{ return _ms.apply(this,a); } finally{ BLADEHIT--; } };
  manualHammerImpact=function(...a){ BLADEHIT++; try{ return _mh.apply(this,a); } finally{ BLADEHIT--; } }; }

/* 검 쉴드 (12-30 11:48 디렉터): 검 쓰는 말 둘레에 검과 같은 두께의 얇은 원 — 운석이 몸에 닿으면 체력 대신 이 쉴드가 받아내고 운석을 밀어냄 */
let BSHMESH=null; const BSHSTAT={block:0};
function bladeShieldStep(dt){ const on=GAME.on&&!GAME.dead&&BSHIELD.on&&(cycleSword()||cycleHammer()); if(!on){ if(BSHMESH) BSHMESH.visible=false; return; }
  if(BSHMESH&&BSHMESH.userData.sel!==sel){ scene.remove(BSHMESH); BSHMESH.geometry.dispose(); BSHMESH.material.dispose(); BSHMESH=null; }
  if(!BSHMESH){ const r=BSHIELD.r, w=((typeof WPNVIS!=='undefined'&&WPNVIS.width&&WPNVIS.width[sel])||.15)*BSHIELD.wK; BSHMESH=new THREE.Mesh(new THREE.RingGeometry(r-w/2,r+w/2,64),new THREE.MeshBasicMaterial({color:'#f3e6d4',transparent:true,opacity:BSHIELD.alpha,depthWrite:false,side:THREE.DoubleSide})); BSHMESH.rotation.x=-Math.PI/2; BSHMESH.renderOrder=5; BSHMESH.userData.sel=sel; scene.add(BSHMESH); }
  BSHMESH.visible=true; BSHMESH.material.color.set(TYPES[sel].c); BSHMESH.position.set(PL.x,1.22,PL.z); const f=Math.max(0,(BSHMESH.userData.f||0)-dt*4); BSHMESH.userData.f=f; BSHMESH.material.opacity=BSHIELD.alpha+f*.5; BSHMESH.scale.setScalar(1+f*.12); }
function bladeShieldHit(m){ const dx=m.p.x-PL.x, dz=m.p.z-PL.z, d=Math.hypot(dx,dz)||1; if(m.mx==='rvb'){ burst(m.p,'#ffb199',8,.8); removeMeteor(m); }
  else { if(m.kick){ m.kick.x+=dx/d*BSHIELD.push/Math.max(.5,m.mass||1); m.kick.z+=dz/d*BSHIELD.push/Math.max(.5,m.mass||1); } m.p.x=PL.x+dx/d*(BSHIELD.r+m.r*.9); m.p.z=PL.z+dz/d*(BSHIELD.r+m.r*.9); m.flash=1; }
  PLKICK.set(-dx/d*BSHIELD.self,0,-dz/d*BSHIELD.self); if(BSHMESH) BSHMESH.userData.f=1; BSHSTAT.block++; }
