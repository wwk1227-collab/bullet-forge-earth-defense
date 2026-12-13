// 본체 특성 2: 원(탱탱볼) · 육각(폭발) · 팔각(집속) · 오각(유도). 숫자는 balance.js 의 TRAIT2. 모두 부스터 중 무적 (traits.js traitInvuln)
// 원 = 보호막: 부스터 중 말 둘레에 원이 퍼지고, 닿은 운석을 바깥으로 밀쳐냄 (홈런은 육각 망치 몫). 날아가는 운석은 탱탱볼처럼 다른 운석에 부딪혀 둘 다 한 대씩, 맞은 운석도 튕겨 날아감 (연쇄 횟수 제한)
// 육각 = 방망이 (납작한 직사각형 자): 부스터 중 방망이가 유성검처럼 말 뒤에 딱 붙어 같이 돎. 선회하면 꼬리치기처럼 후려침. 굵은 끝 1/3에 맞으면 홈런 (멀리 날아가 연쇄), 손잡이 쪽은 살짝 밀침. 부스터 끝나도 잠깐 더 듦 (무적)
// 팔각 = 지뢰: 부스터 중 지나간 자리에 자탄 지뢰를 깔아둠. 부스터 끝나면 깔린 지뢰가 전부 가까운 운석한테 달려듦
// 오각 = 호위탄: 부스터 중 말 주위를 도는 유도탄이 하나씩 생김 (닿은 운석 한 대씩). 부스터 끝나면 각자 다른 운석을 골라 날아가 집중 공격
let mineD=0, escT=0, wasBoost=false, shieldR=0, shieldO=null, hamL=0, hamT=0, hamO=null, hamA=null;
const MINES=[], ESC=[];
const smallMesh=t=>{ const o=mesh(KID[t],MAT[t],false); o.scale.setScalar(1.6); scene.add(o); return o; };
function traitStep2(dt,n){
  const T=TRAIT2, ending=wasBoost&&!BOOSTVIS; wasBoost=BOOSTVIS;
  /* 원 보호막: 부스터 쓰는 동안 말 둘레에 원이 검처럼 자라 퍼짐 (최대 반경 = 검 길이). 원 안으로 들어온 운석은 한 대 맞고 바깥으로 튕겨 나감 (탱탱볼) */
  if(sel===1 && BOOSTVIS) shieldR=Math.min(T.shieldR,shieldR+TRAIT.bladeGrow*dt); else shieldR=Math.max(0,shieldR-T.shieldR/T.shieldShrink*dt);   /* 검 뽑듯 점점 커지고, 끝나면 shieldShrink 초에 걸쳐 점점 줄어듦 */
  if(sel===1 && shieldR>.3){ const r=Math.hypot(PL.x,PL.z)||1, need=shieldR+T.earthR; if(r<need){ PL.x*=need/r; PL.z*=need/r; } }   /* 원이 지구에 걸림 → 말이 지구에서 밀려남 */
  if(!shieldO){ const pts=[]; for(let i=0;i<128;i++){ const t=i/128*Math.PI*2; pts.push(new THREE.Vector3(Math.cos(t),0,Math.sin(t))); } const g=new THREE.BufferGeometry().setFromPoints(pts); shieldO=new THREE.Group(); for(let k=0;k<T.shieldLayers;k++) shieldO.add(new THREE.LineLoop(g,new THREE.LineBasicMaterial({color:TYPES[1].c,transparent:true,opacity:.8,depthWrite:false})));   /* 업글 원처럼 얇은 선 여러 겹 */ scene.add(shieldO); }
  shieldO.visible=sel===1&&shieldR>.3; if(shieldO.visible){ shieldO.position.set(PL.x,1.1,PL.z); const gap=T.shieldR/T.shieldLayers;   /* 겹 간격 고정: 원이 줄면 안쪽 겹부터 하나씩 사라짐 */
    shieldO.children.forEach((c,k)=>{ const r=shieldR-gap*k; c.visible=r>.3; c.scale.setScalar(Math.max(.01,r)); c.material.opacity=(.85-.15*k)*(.75+.25*Math.sin(SIMT*12-k)**2); }); }
  if(sel===1 && shieldR>.3) for(const m of M){ if(m.dead||(m.batT||0)>SIMT) continue; const ox=m.p.x-PL.x, oz=m.p.z-PL.z, ol=Math.hypot(ox,oz)||1;
    if(ol<shieldR+m.r*.55){ const sp=T.batSp*(1+T.batSpPer*n)*(btUse(BTCFG.shove)?1:.4); m.kick.set(ox/ol*sp,0,oz/ol*sp); m.p.x=PL.x+ox/ol*(shieldR+m.r*.55); m.p.z=PL.z+oz/ol*(shieldR+m.r*.55);
      m.batT=SIMT+T.batFly; m.batN=T.batChain+Math.floor(T.batChainPer*n); const ow=CUR; CUR=player; hitMeteor(m); CUR=ow; burst(m.p,TYPES[1].c,6,.6); } }
  for(const m of M){ if(m.dead||!((m.batT||0)>SIMT)||!(m.batN>0)) continue; const kl=m.kick.length(); if(kl<T.batMin) continue;
    for(const o of M){ if(o===m||o.dead) continue; if(Math.hypot(o.p.x-m.p.x,o.p.z-m.p.z)<(m.r+o.r)*T.batHitK){ const dx=o.p.x-m.p.x, dz=o.p.z-m.p.z, d=Math.hypot(dx,dz)||1, ow=CUR; CUR=player;
      o.kick.set(dx/d*kl*.85,0,dz/d*kl*.85); o.batT=SIMT+T.batFly; o.batN=m.batN-1; m.batN--; m.kick.set(-dx/d*kl*.6,0,-dz/d*kl*.6);
      hitMeteor(o); if(!m.dead) hitMeteor(m); CUR=ow; burst(o.p,TYPES[1].c,5,.5); break; } } }
  /* 육각 방망이 (직사각형 자): 부스터 중 큰 방망이가 검처럼 자라 나옴 (부스터 끝나도 hamHold 초 더 듦, 그동안 무적). 유성검처럼 뒤에 딱 붙어 같이 돌고, 선회하면 그대로 후려침
     머리에 맞은 운석은 휘두르는 방향으로 홈런 (한 대 + 멀리 날아가며 다른 운석과 부딪혀 연쇄). 자루에 닿으면 살짝 밀침 */
  if(sel===7 && BOOSTVIS){ hamL=Math.min(T.hamL,hamL+T.hamGrow*dt); hamT=T.hamHold+T.hamHoldPer*n; } else if(hamT>0) hamT-=dt; else hamL=Math.max(0,hamL-T.hamL*3*dt);
  if(!hamO){ const g=new THREE.BoxGeometry(1,.14,1); g.translate(0,0,-.5);   /* 납작한 직사각형 자 (눕힘) */
    hamO=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:TYPES[7].c,roughness:.7,flatShading:true})); scene.add(hamO); }
  hamO.visible=sel===7&&hamL>.3; if(!hamO.visible) hamA=null;
  if(hamO.visible){ const want=pHead+Math.PI; if(hamA===null) hamA=want; const step=Math.atan2(Math.sin(want-hamA),Math.cos(want-hamA)); hamA=want;   /* 유성검처럼 말 뒤에 딱 붙어 같이 돎: 선회하면 그대로 후려침 */
    const om=step/Math.max(dt,1e-3), dsw=om>=0?1:-1, ang=hamA, ax=Math.cos(ang), az=Math.sin(ang), hr=T.hamHead*(1+T.hamHeadPer*n)*Math.min(1,hamL/T.hamL);
    hamO.position.set(PL.x,1.2,PL.z); hamO.rotation.y=Math.atan2(-ax,-az); hamO.scale.set(T.hamWid*(.4+.6*btFill()),1,hamL);   /* 폭 = 부스터 탄통 찬 정도 */
    const tx=-az*dsw, tz=ax*dsw;   /* 휘두르는 방향 */
    for(const m of M){ if(m.dead||(m.batT||0)>SIMT) continue; const rx=m.p.x-PL.x, rz=m.p.z-PL.z, t=Math.max(0,Math.min(hamL,rx*ax+rz*az)), dx=rx-ax*t, dz=rz-az*t, d=Math.hypot(dx,dz), f=t/Math.max(.01,hamL), rad=T.hamWid*(.4+.6*btFill())/2;
      if(d>rad+m.r*.55) continue; const head=f>=T.hamSweet && Math.abs(om)*t>=T.hamSwing && btUse(BTCFG.homerun), ow=CUR; CUR=player;   /* 굵은 끝 쪽(hamSweet 넘게)이 빠르게 휘둘릴 때(끝 속도 hamSwing 이상) 맞으면 홈런 */
      if(head){ const sp=T.hrSp*(1+T.hrSpPer*n), ox=tx*.75+ax*.45, oz=tz*.75+az*.45, ol=Math.hypot(ox,oz)||1; m.kick.set(ox/ol*sp,0,oz/ol*sp); m.batT=SIMT+T.batFly*1.5; m.batN=T.batChain+1+Math.floor(T.batChainPer*n); hitMeteor(m); if(!m.dead) hitMeteor(m); burst(m.p,TYPES[7].c,12,1); }
      else { m.kick.set(tx*T.batSp,0,tz*T.batSp); m.batT=SIMT+.4; m.batN=0; hitMeteor(m); }
      CUR=ow; } }
  /* 팔각 지뢰 */
  if(sel===6 && BOOSTVIS){ mineD+=pSpd*dt; const max=T.mineMax+Math.floor(T.minePer*n);
    if(mineD>=T.mineGap && MINES.length<max && btUse(BTCFG.mine)){ mineD=0; const o=smallMesh(6); o.position.set(PL.x,.6,PL.z); MINES.push({o,x:PL.x,z:PL.z}); } }
  for(const q of MINES) q.o.rotation.y+=dt*2;
  if(MINES.length && (ending || sel!==6)){ const used=new Set(), ow=CUR; CUR=player;
    for(const q of MINES){ let tg=nearest(q.o.position,T.mineSeek,used); if(!tg) tg=nearest(q.o.position,T.mineSeek); if(tg) used.add(tg);
      if(tg&&sel===6){ const d=new THREE.Vector3(tg.p.x-q.x,0,tg.p.z-q.z).normalize(); spawnBullet(6,q.o.position,d,{kid:true,noJit:true,n:T.mineK+Math.floor(T.mineKPer*n),sp:34,life:1.4}); }
      scene.remove(q.o); } MINES.length=0; CUR=ow; }
  /* 오각 호위탄 */
  if(sel===0 && BOOSTVIS){ escT-=dt; const max=T.escMax+Math.floor(T.escPer*n); if(escT<=0 && ESC.length<max && btUse(BTCFG.escort)){ escT=T.escGap; ESC.push({o:smallMesh(0),a:ESC.length*2.4}); } }
  ESC.forEach((e,i)=>{ e.a+=dt*T.escSpin; const r=T.escR, x=PL.x+Math.cos(e.a)*r, z=PL.z+Math.sin(e.a)*r; e.o.position.set(x,1.2,z); e.o.rotation.y+=dt*6;
    for(const m of M){ if(m.dead||(m.escT||0)>SIMT) continue; if(Math.hypot(m.p.x-x,m.p.z-z)<m.r*.55+.6){ m.escT=SIMT+.3; const ow=CUR; CUR=player; hitMeteor(m); CUR=ow; burst(m.p,TYPES[0].c,3,.4); } } });
  if(ESC.length && (ending || sel!==0)){ const used=new Set(), ow=CUR; CUR=player;
    for(const e of ESC){ const p=e.o.position; let tg=nearest(p,T.escSeek,used); if(!tg) tg=nearest(p,T.escSeek); if(tg) used.add(tg);
      if(tg&&sel===0){ const d=new THREE.Vector3(tg.p.x-p.x,0,tg.p.z-p.z).normalize(); spawnBullet(0,p,d,{kid:true,noJit:true,n:T.escK+Math.floor(T.escKPer*n),sp:30,life:1.6}); }
      scene.remove(e.o); } ESC.length=0; CUR=ow; }
}
function traits2Reset(){ MINES.forEach(q=>scene.remove(q.o)); MINES.length=0; ESC.forEach(e=>scene.remove(e.o)); ESC.length=0; mineD=escT=0; hamL=hamT=0; hamA=null; if(hamO) hamO.visible=false; wasBoost=false; shieldR=0; if(shieldO) shieldO.visible=false; }
