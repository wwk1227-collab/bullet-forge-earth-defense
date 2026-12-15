// 특이 운석 4종 (숫자는 balance.js 의 METX): 드릴 · 탱고 · 스파이럴 · 스파이크
// 드릴: 곧게 날아오며 원 밀쳐내기(모든 밀림)를 뚫음, 앞에 금속 드릴이 돎
// 탱고: 둘이 손잡고 강강수월래처럼 서로 돌며 큰 호를 그리며 옴. 바깥쪽(등)은 금속이라 맞아도 덜 박힘 (안쪽 배를 노려야 함)
// 스파이럴: 둘이 짝, 스크류바처럼 위아래로 감아 돌며 살짝 호로 옴. 가운데 약점: 둘이 겹쳐 지날 때 맞히면 크게 박힘
// 스파이크: 가시 돋친 운석, 부수면 가시가 사방으로 날아감 (적 탄: 말·지구에 맞으면 피해)
let HITB=null;   // 지금 운석을 맞힌 탄 (탱고 등·배 판정용, loop.js 가 넣음)
const metalMat=new THREE.MeshStandardMaterial({color:'#cfd7e4',metalness:.35,roughness:.32,emissive:'#6a7690',emissiveIntensity:.45})   /* 환경맵이 없어 금속감 높이면 새까매짐 → 밝은 은색 */;
const coneGeoX=new THREE.ConeGeometry(.62,1.9,10).rotateZ(-Math.PI/2);          // 드릴: +x 쪽을 봄
const shellGeoX=new THREE.SphereGeometry(1.08,14,10,0,Math.PI);               // 탱고 등: 반구 껍질
const spikeGeoX=new THREE.ConeGeometry(.26,1.2,6);
const weakMat=new THREE.MeshBasicMaterial({color:'#ff6b9a',transparent:true,opacity:.8,depthTest:false});
function metXPick(){ if(!GAME.on||GAME.over||STRESS||BENCH) return false; const C=METX, np=GAME.players||1;   /* 플레이어 수로 정해짐: 2인 드릴, 4인 +탱고, 6인 +스파이럴, 8인 넷 다 */
  const ok=Object.keys(C.unlock).filter(k=>np>=C.unlock[k]); if(!ok.length||Math.random()>C.chance) return false;
  const k=ok[Math.random()*ok.length|0]; if(k==='tango'||k==='spiral') metXPair(k); else metXOne(k); return true; }
function baseX(kind,K,opt){ const m=spawnMeteor('normal',Object.assign({quiet:true},opt)); m.mx=kind; m.size=K.size; m.hp=K.size/10*K.th*m.lv; m.sp=K.sp; return m; }
function metXOne(kind){ const K=METX[kind], m=baseX(kind,K);
  if(kind==='drill'){ m.spin.set(0,0,0); const d=new THREE.Mesh(coneGeoX,metalMat); d.position.x=1.25; m.o.add(d); m.drillO=d;
    const to=new THREE.Vector3(-m.p.x,0,-m.p.z).normalize(); m.v.copy(to).multiplyScalar(K.sp); m.o.rotation.set(0,-Math.atan2(to.z,to.x),0); }
  if(kind==='spike'){ for(let i=0;i<9;i++){ const c=new THREE.Mesh(spikeGeoX,metalMat), a=i*2.4, y=Math.cos(i*1.7)*.6; const dir=new THREE.Vector3(Math.cos(a),y,Math.sin(a)).normalize();
    c.position.copy(dir).multiplyScalar(1); c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir); m.o.add(c); } }
  return m; }
function metXPair(kind){ const K=METX[kind], a=baseX(kind,K), b=baseX(kind,K,{}); b.p.copy(a.p); b.lv=a.lv; b.hp=a.hp;
  const c=a.p.clone(), to=new THREE.Vector3(-c.x,0,-c.z).normalize(), side=Math.random()<.5?-1:1;
  const P={kind,c,y:c.y,to,side,ang:Math.random()*6.28,t:-1,ms:[a,b]};
  [a,b].forEach((m,i)=>{ m.pair=P; m.pi=i; m.spin.set(0,0,0);
    if(kind==='tango'){ const sh=new THREE.Mesh(shellGeoX,metalMat); m.o.add(sh); m.shell=sh; } });
  if(kind==='spiral'){ P.core=new THREE.Mesh(new THREE.SphereGeometry(.55,14,10),weakMat.clone()); P.core.renderOrder=5; scene.add(P.core); }
  metXPairStep(P,0); }
function metXPairStep(P,dt){ if(P.t===SIMT) return; P.t=SIMT; const K=METX[P.kind];
  const alive=P.ms.filter(m=>!m.dead); if(alive.length<2){ if(P.core){ scene.remove(P.core); P.core=null; } alive.forEach(m=>{ m.pair=null; if(m.shell){ m.o.remove(m.shell); m.shell=null; } }); return; }
  const d=Math.hypot(P.c.x,P.c.z)||1, nx=-P.c.x/d, nz=-P.c.z/d, tx=-nz*P.side, tz=nx*P.side;
  const kick=new THREE.Vector3(); P.ms.forEach(m=>{ kick.add(m.kick); m.kick.multiplyScalar(Math.exp(-3*dt)); });
  P.c.x+=((nx+tx*K.arc)*K.sp+kick.x*.5)*dt; P.c.z+=((nz+tz*K.arc)*K.sp+kick.z*.5)*dt; P.ang+=K.spin*dt;
  const ca=Math.cos(P.ang), sa=Math.sin(P.ang);
  P.ms.forEach((m,i)=>{ const s=i?1:-1;
    if(P.kind==='tango'){ m.p.set(P.c.x+ca*K.sep*s,P.y,P.c.z+sa*K.sep*s);   /* 강강수월래: 가운데를 두고 빙글빙글 */
      if(m.shell){ m.shell.rotation.set(0,-Math.atan2(sa*s,ca*s)+Math.PI/2,0); m.o.rotation.set(0,0,0); } }
    else { const px=-nz, pz=nx; m.p.set(P.c.x+px*ca*K.sep*s, P.y+sa*K.sep*s*.8, P.c.z+pz*ca*K.sep*s); m.o.rotation.x+=dt*4; }   /* 스크류바: 옆·위아래로 감아 돎 */
    m.v.set(nx*K.sp,0,nz*K.sp); });
  if(P.core){ P.core.position.set(P.c.x,P.y,P.c.z); const w=Math.abs(ca)<K.weakCos; P.core.material.opacity=w?.95:.35; P.core.scale.setScalar(w?1.35:1); } }
function metXMove(m,dt){ const K=METX[m.mx]; if(!K) return false;
  if(m.pair){ metXPairStep(m.pair,dt); return true; }
  if(m.mx==='drill'){ m.kick.set(0,0,0); m.p.addScaledVector(m.v,dt); if(m.drillO) m.drillO.rotation.x+=dt*14; return true; }   /* 드릴: 곧게, 밀리지 않음 */
  if(m.mx==='shard'){ m.p.addScaledVector(m.v,dt); m.ttl-=dt; m.o.rotation.y+=dt*10; if(m.ttl<=0) removeMeteor(m); return true; }
  return false; }   /* 스파이크·짝 잃은 운석은 보통 운석처럼 */
function metXDmg(m){ if(m.pair&&m.pair.kind==='spiral'){ const K=METX.spiral; return Math.abs(Math.cos(m.pair.ang))<K.weakCos?K.weak:K.base; }
  if(m.pair&&m.pair.kind==='tango'&&HITB){ const P=m.pair, ox=m.p.x-P.c.x, oz=m.p.z-P.c.z, hx=HITB.p.x-m.p.x, hz=HITB.p.z-m.p.z; if(ox*hx+oz*hz>0) return METX.tango.back; }   /* 등(바깥쪽)에 맞음 */
  return 1; }
function metXSpikeBurst(m){ const K=METX.spike; for(let i=0;i<K.n;i++){ const a=i*Math.PI*2/K.n+Math.random()*.3, s=spawnMeteor('comet',{quiet:true});
  s.mx='shard'; s.p.set(m.p.x,m.p.y,m.p.z); s.r=K.kr; s.size=5; s.hp=1; s.lv=1; s.ttl=K.klife; s.sp=0; s.v.set(Math.cos(a)*K.ksp,0,Math.sin(a)*K.ksp);
  s.trail.forEach(t=>{scene.remove(t);t.material.dispose();}); s.trail.length=0; s.o.material.dispose(); s.o.material=metalMat.clone(); s.o.scale.setScalar(K.kr); } }
