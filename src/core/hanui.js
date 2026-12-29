// 하늬(수리검) 부스터: 나선탄이 말 둘레를 휘감고 돌다가, 부스터를 놓으면 사방으로 퍼짐 (남은 부스터 탄을 전부 써서)
// 부스터 중: HANUI.every 초마다 나선탄 하나가 붙어 말 둘레를 돎 (하나에 부스터 탄 cost 씀, 최대 개수는 주입 따라). 도는 나선탄에 닿은 운석은 맞음
// 놓으면: 도는 나선탄들이 바깥으로 비스듬히(나선) 퍼져 날아감. 남은 부스터 탄은 전부 이 퍼지는 탄에 실림 (많이 모았을수록 굵게)
const HORB=[]; let hnT=0, hnWas=false;
function hanuiStep(dt,n){ const H=HANUI;
  if(sel!==3||skillOf()!=='turret'||!H.on){ if(HORB.length) hanuiClear(); if(HVX.length) hanuiDropClear(); hnWas=false; return; }
  if(H.mode==='drop'){ hanuiDrop(dt,n); return; }
  const max=Math.min(H.max,H.o0+Math.floor(n*H.oPer)), cost=H.cost*btMax();
  if(BOOSTVIS){ hnT+=dt; while(hnT>=H.every&&HORB.length<max&&BT.p>=cost){ hnT-=H.every; BT.p-=cost; const o=shuriken(); o.scale.setScalar(H.size); o.traverse(c=>c.castShadow=PERF.fxShadow); scene.add(o); HORB.push({o,a:(HORB.length?HORB[HORB.length-1].a:0)+Math.PI*2/Math.max(3,max)+.3}); } if(HORB.length>=max) hnT=0; }
  else if(hnWas&&HORB.length) hanuiRelease(n);
  hnWas=BOOSTVIS;
  const R=H.r+H.rPer*HORB.length;
  for(const q of HORB){ q.a+=H.w*dt; const x=PL.x+Math.cos(q.a)*R, z=PL.z+Math.sin(q.a)*R; q.o.position.set(x,1.25,z); q.o.rotation.y+=dt*18;
    for(const m of M){ if(m.dead||(m.hnT||0)>SIMT) continue; if(Math.hypot(m.p.x-x,m.p.z-z)<m.r*.55+H.hitR){ m.hnT=SIMT+H.tick; const ow=CUR; CUR=player; hitMeteor(m); CUR=ow; burst(m.p,TYPES[3].c,2,.3); } } } }
function hanuiRelease(n){ const H=HANUI, c=HORB.length, extra=BT.p/btMax(); BT.p=0;   /* 남은 부스터 탄 전부 */
  const k=Math.max(1,Math.round(H.kid0+n*H.kidPer+extra*H.kidBT/c)), R=H.r+H.rPer*c, ow=CUR; CUR=player;
  HORB.forEach((q,i)=>{ const x=PL.x+Math.cos(q.a)*R, z=PL.z+Math.sin(q.a)*R, a=q.a+H.out;
    soon(()=>spawnBullet(3,new THREE.Vector3(x,1.2,z),new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,n:k,sp:H.sp,life:H.life,curl:H.curl}),i*.015);
    burst(q.o.position,TYPES[3].c,4,.4); scene.remove(q.o); });
  HORB.length=0; CUR=ow; }
function hanuiClear(){ if(typeof hanuiDropClear==='function') hanuiDropClear(); for(const q of HORB) scene.remove(q.o); HORB.length=0; hnT=0; }

/* ── 하늬 회오리 투하 (HANUI.mode='drop') ──
   부스터 켜는 순간 그 자리에 회오리가 생김. 부스터를 쓰는 동안 부스터 탄을 먹으며 커지고(반지름), 클수록 놓은 뒤 오래 돎.
   회오리는 운석을 가운데로 끌어당겨 느리게 하고, tick 초마다 안에 있는 운석을 때림. 다른 데 가서 또 쓰면 거기 새 회오리 (여러 개 동시에 가능) */
const HVX=[]; let hvCur=null, hvWas=false;
const hvRingMat=new THREE.MeshBasicMaterial({color:'#F3A6CB',transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide});
function hanuiDrop(dt,n){ const H=HANUI;
  if(BOOSTVIS&&!hvWas){ const sh=shuriken(); sh.scale.setScalar(.8); sh.position.set(PL.x,1.2,PL.z); sh.traverse(c=>c.castShadow=PERF.fxShadow); scene.add(sh);
    const ring=new THREE.Mesh(new THREE.RingGeometry(.92,1,64).rotateX(-Math.PI/2),hvRingMat.clone()); ring.position.set(PL.x,.2,PL.z); scene.add(ring);
    const tg=new THREE.BufferGeometry().setFromPoints(Array.from({length:129},(_,i)=>{ const a=-Math.PI/2+i/128*Math.PI*2; return new THREE.Vector3(Math.cos(a),0,Math.sin(a)); }));
    const timer=new THREE.Line(tg,new THREE.LineBasicMaterial({color:'#ffd6ea',transparent:true,opacity:.85,depthWrite:false})); timer.position.set(PL.x,.25,PL.z); scene.add(timer);   /* 남은 시간 띠: 얇은 원이 시계 방향으로 줄어듦 */
    hvCur={x:PL.x,z:PL.z,spent:0,R:H.dR0,life:0,max:0,tk:0,sh,ring,timer,spin:8}; HVX.push(hvCur); if(PERF.coreSix)SFXPHYS.coreCue("plant"); }
  if(!BOOSTVIS&&hvWas&&hvCur){ const ex=BT.p/btMax(); BT.p=0; hvCur.spent+=ex*H.dSend; hvCur.R=Math.min(H.dRMax,H.dR0+hvCur.spent*H.dRK);   /* 놓으면 남은 부스터 탄을 전부 이 회오리에 보냄 */
    hvCur.max=H.dDur0+hvCur.spent*H.dDurK*(1+n*H.dLvK); burst(new THREE.Vector3(hvCur.x,1,hvCur.z),'#F3A6CB',8,.6); hvCur=null; }   /* 놓으면 크기만큼 오래 돎 */
  hvWas=BOOSTVIS;
  if(hvCur&&BOOSTVIS){ const c=Math.min(BT.p,H.dDrain*btMax()*dt); BT.p-=c; hvCur.spent+=c/btMax(); hvCur.R=Math.min(H.dRMax,H.dR0+hvCur.spent*H.dRK); }
  for(let i=HVX.length-1;i>=0;i--){ const V=HVX[i]; const growing=V===hvCur; if(!growing){ V.life+=dt; if(V.life>=V.max){ burst(new THREE.Vector3(V.x,1,V.z),'#F3A6CB',10,.8); scene.remove(V.sh); scene.remove(V.ring); scene.remove(V.timer); HVX.splice(i,1); continue; } }
    const q=growing?0:V.life/V.max; V.sh.rotation.y+=dt*V.spin*(1+V.R*.06)*(1-.65*q); V.sh.scale.setScalar(.6+V.R*.09); V.ring.scale.setScalar(V.R); V.timer.scale.setScalar(V.R*1.12); V.timer.geometry.setDrawRange(0,Math.max(2,Math.round(129*(growing?1:1-q)))); V.ring.material.opacity=.38*(1-q*.7)*(.8+.2*Math.sin(SIMT*6));
    V.tk-=dt; const hit=V.tk<=0; if(hit) V.tk=H.dTick;
    for(const m of M){ if(m.dead||m.bladeOnly) continue; const dx=V.x-m.p.x, dz=V.z-m.p.z, d=Math.hypot(dx,dz); if(d>V.R+m.r*.5) continue;   /* 운석탄은 회오리에 안 끌림 (CC 면역) */
      const k=H.dPull*(1-d/(V.R+1)); m.p.x+=(dx/(d||1)*k-dz/(d||1)*k*.6)*dt; m.p.z+=(dz/(d||1)*k+dx/(d||1)*k*.6)*dt;   /* 가운데로 + 빙글 */
      if(m.v) m.v.multiplyScalar(Math.max(0,1-dt*H.dSlow));
      if(hit){ const ow=CUR; CUR=player; let h=1+Math.floor(n*H.dHitPer); while(h-->0&&!m.dead) hitMeteor(m); CUR=ow; } } } }
function hanuiCount(){ return HVX.length; }
function hanuiDropClear(){ for(const V of HVX){ scene.remove(V.sh); scene.remove(V.ring); if(V.timer) scene.remove(V.timer); } HVX.length=0; hvCur=null; hvWas=false; }
