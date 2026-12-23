// FX-001 (디렉터 2026-12-23): 운석 지구 충돌 연출. 값은 data/balance.js 의 IMPFX
// 지구에 가까워지면 겉모습만 원래 비율 쪽으로 작아지며 달아오름 (맞는 판정 m.r 은 그대로) → 지구 표면에 섬광 · 고리 충격파 · 그을린 자국 · 지구 붉게 번쩍 · 화면 살짝 흔들림
// 크기는 지구 피해량에 비례 (특수 운석 5 = 가장 큼, 일반 1 = 작게)
const IMPSCARS=[]; let impFlash=0, impShake=0, impShakeOff=new THREE.Vector3();
const impScarGeo=new THREE.CircleGeometry(1,20);
const impFlashMat=new THREE.MeshBasicMaterial({color:IMPFX.flashC,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
const impFlashMesh=new THREE.Mesh(new THREE.SphereGeometry(6.06,32,24),impFlashMat); impFlashMesh.position.copy(ocean.position); impFlashMesh.visible=false; impFlashMesh.renderOrder=4; scene.add(impFlashMesh);
const impHeatC=new THREE.Color(IMPFX.heatC), impBaseC=new THREE.Color(METLOOK.glowC);
/* 지구까지 남은 거리로 0(멀다) ~ 1(닿음). 겉모습 배율과 달아오름에 씀 */
function entryT(m){ const d=Math.hypot(m.p.x,m.p.z), hit=6.7+m.r*.5, far=6.7*IMPFX.zone; if(d>=far) return 0; const t=Math.min(1,Math.max(0,(far-d)/(far-hit))); return t*t*(3-2*t); }
const entryScale=m=>1-(1-IMPFX.minScale)*entryT(m);
/* 일반 운석만 달아오름 (특수 운석은 모양 재질을 같이 써서 색은 안 바꿈, 크기만) */
function entryHeat(m){ if(m.mx||!m.o.material||!m.o.material.emissive) return; const t=entryT(m); if(t<=0&&!m.heated) return; m.heated=t>0; m.o.material.emissive.copy(impBaseC).lerp(impHeatC,t*IMPFX.heat); }
function impactFx(m){ if(STRESS) return; const k=Math.max(.2,Math.min(1,(m.edmg??m.size/10*2)/5)), a=Math.atan2(m.p.z,m.p.x);
  const n=new THREE.Vector3(Math.cos(a)*6,1.6,Math.sin(a)*6).normalize(), P=n.clone().multiplyScalar(6.03).add(ocean.position);   /* 지구 표면의 맞은 곳 */
  burst(P,'#fff1c9',Math.round(4+8*k),.6+.6*k);   /* 섬광 */
  ringFx(new THREE.Vector3(Math.cos(a)*6.4,0,Math.sin(a)*6.4),IMPFX.ringC,IMPFX.ringR*(.4+.6*k),.5+.3*k,'boom');   /* 고리 충격파 */
  const o=new THREE.Mesh(impScarGeo,new THREE.MeshBasicMaterial({color:IMPFX.scarC,transparent:true,opacity:IMPFX.scarA,depthWrite:false}));
  o.position.copy(P); o.lookAt(P.clone().add(n)); o.scale.setScalar(IMPFX.scarR*(.4+.6*k)); o.renderOrder=3; scene.add(o);
  IMPSCARS.push({o,t:IMPFX.scarLife}); while(IMPSCARS.length>IMPFX.scarMax){ const s=IMPSCARS.shift(); scene.remove(s.o); s.o.material.dispose(); }
  impFlash=Math.max(impFlash,IMPFX.flash*(.4+.6*k)); impShake=Math.max(impShake,IMPFX.shake*(.3+.7*k)); }
function impactStep(dt){
  for(let i=IMPSCARS.length-1;i>=0;i--){ const s=IMPSCARS[i]; s.t-=dt; s.o.material.opacity=IMPFX.scarA*Math.min(1,s.t/(IMPFX.scarLife*.5)); if(s.t<=0){ scene.remove(s.o); s.o.material.dispose(); IMPSCARS.splice(i,1); } }
  impFlash=Math.max(0,impFlash-dt*2.5); impFlashMesh.visible=impFlash>.01; impFlashMat.opacity=impFlash;
  camera.position.sub(impShakeOff); impShakeOff.set(0,0,0);   /* 지난 프레임 흔들림 되돌림 */
  if(impShake>.002&&!PERF.lowFx){ impShakeOff.set((Math.random()-.5)*2*impShake,0,(Math.random()-.5)*2*impShake); camera.position.add(impShakeOff); }
  impShake=Math.max(0,impShake-dt*IMPFX.shake*3); }
