// 본체 특성 2: 원(탱탱볼) · 육각(폭발) · 팔각(집속) · 오각(유도). 숫자는 balance.js 의 TRAIT2. 모두 부스터 중 무적 (traits.js traitInvuln)
// 원 = 보호막: 부스터 중 말 둘레에 검 길이만큼 원이 퍼지고, 닿은 운석을 바깥으로 튕겨냄. 날아가는 운석은 탱탱볼처럼 다른 운석에 부딪혀 둘 다 한 대씩, 맞은 운석도 튕겨 날아감 (연쇄 횟수 제한)
// 육각 = 박치기 폭발: 부스터로 달리는 길에 일정 거리마다 작은 폭발, 부스터 끝나는 순간 큰 폭발 한 방
// 팔각 = 지뢰: 부스터 중 지나간 자리에 자탄 지뢰를 깔아둠. 부스터 끝나면 깔린 지뢰가 전부 가까운 운석한테 달려듦
// 오각 = 호위탄: 부스터 중 말 주위를 도는 유도탄이 하나씩 생김 (닿은 운석 한 대씩). 부스터 끝나면 각자 다른 운석을 골라 날아가 집중 공격
let ramD=0, mineD=0, escT=0, wasBoost=false, shieldR=0, shieldO=null;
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
    if(ol<shieldR+m.r*.55){ const sp=T.batSp*(1+T.batSpPer*n); m.kick.set(ox/ol*sp,0,oz/ol*sp); m.p.x=PL.x+ox/ol*(shieldR+m.r*.55); m.p.z=PL.z+oz/ol*(shieldR+m.r*.55);
      m.batT=SIMT+T.batFly; m.batN=T.batChain+Math.floor(T.batChainPer*n); const ow=CUR; CUR=player; hitMeteor(m); CUR=ow; burst(m.p,TYPES[1].c,6,.6); } }
  for(const m of M){ if(m.dead||!((m.batT||0)>SIMT)||!(m.batN>0)) continue; const kl=m.kick.length(); if(kl<T.batMin) continue;
    for(const o of M){ if(o===m||o.dead) continue; if(Math.hypot(o.p.x-m.p.x,o.p.z-m.p.z)<(m.r+o.r)*T.batHitK){ const dx=o.p.x-m.p.x, dz=o.p.z-m.p.z, d=Math.hypot(dx,dz)||1, ow=CUR; CUR=player;
      o.kick.set(dx/d*kl*.85,0,dz/d*kl*.85); o.batT=SIMT+T.batFly; o.batN=m.batN-1; m.batN--; m.kick.set(-dx/d*kl*.6,0,-dz/d*kl*.6);
      hitMeteor(o); if(!m.dead) hitMeteor(m); CUR=ow; burst(o.p,TYPES[1].c,5,.5); break; } } }
  /* 육각 박치기 폭발 */
  if(sel===7 && BOOSTVIS){ ramD+=pSpd*dt; if(ramD>=T.ramGap){ ramD=0; const ow=CUR; CUR=player; explode(new THREE.Vector3(PL.x,1.2,PL.z),T.ramG*(1+T.ramGPer*n),.6); CUR=ow; } }
  if(sel===7 && ending){ ramD=0; const ow=CUR; CUR=player; explode(new THREE.Vector3(PL.x,1.2,PL.z),T.bigG*(1+T.bigGPer*n),1.4); CUR=ow; }
  /* 팔각 지뢰 */
  if(sel===6 && BOOSTVIS){ mineD+=pSpd*dt; const max=T.mineMax+Math.floor(T.minePer*n);
    if(mineD>=T.mineGap && MINES.length<max){ mineD=0; const o=smallMesh(6); o.position.set(PL.x,.6,PL.z); MINES.push({o,x:PL.x,z:PL.z}); } }
  for(const q of MINES) q.o.rotation.y+=dt*2;
  if(MINES.length && (ending || sel!==6)){ const used=new Set(), ow=CUR; CUR=player;
    for(const q of MINES){ let tg=nearest(q.o.position,T.mineSeek,used); if(!tg) tg=nearest(q.o.position,T.mineSeek); if(tg) used.add(tg);
      if(tg&&sel===6){ const d=new THREE.Vector3(tg.p.x-q.x,0,tg.p.z-q.z).normalize(); spawnBullet(6,q.o.position,d,{kid:true,noJit:true,n:T.mineK+Math.floor(T.mineKPer*n),sp:34,life:1.4}); }
      scene.remove(q.o); } MINES.length=0; CUR=ow; }
  /* 오각 호위탄 */
  if(sel===0 && BOOSTVIS){ escT-=dt; const max=T.escMax+Math.floor(T.escPer*n); if(escT<=0 && ESC.length<max){ escT=T.escGap; ESC.push({o:smallMesh(0),a:ESC.length*2.4}); } }
  ESC.forEach((e,i)=>{ e.a+=dt*T.escSpin; const r=T.escR, x=PL.x+Math.cos(e.a)*r, z=PL.z+Math.sin(e.a)*r; e.o.position.set(x,1.2,z); e.o.rotation.y+=dt*6;
    for(const m of M){ if(m.dead||(m.escT||0)>SIMT) continue; if(Math.hypot(m.p.x-x,m.p.z-z)<m.r*.55+.6){ m.escT=SIMT+.3; const ow=CUR; CUR=player; hitMeteor(m); CUR=ow; burst(m.p,TYPES[0].c,3,.4); } } });
  if(ESC.length && (ending || sel!==0)){ const used=new Set(), ow=CUR; CUR=player;
    for(const e of ESC){ const p=e.o.position; let tg=nearest(p,T.escSeek,used); if(!tg) tg=nearest(p,T.escSeek); if(tg) used.add(tg);
      if(tg&&sel===0){ const d=new THREE.Vector3(tg.p.x-p.x,0,tg.p.z-p.z).normalize(); spawnBullet(0,p,d,{kid:true,noJit:true,n:T.escK+Math.floor(T.escKPer*n),sp:30,life:1.6}); }
      scene.remove(e.o); } ESC.length=0; CUR=ow; }
}
function traits2Reset(){ MINES.forEach(q=>scene.remove(q.o)); MINES.length=0; ESC.forEach(e=>scene.remove(e.o)); ESC.length=0; ramD=mineD=escT=0; wasBoost=false; shieldR=0; if(shieldO) shieldO.visible=false; }
