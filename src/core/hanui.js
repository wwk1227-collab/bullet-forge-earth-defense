// 하늬(수리검) 부스터: 나선탄이 말 둘레를 휘감고 돌다가, 부스터를 놓으면 사방으로 퍼짐 (남은 부스터 탄을 전부 써서)
// 부스터 중: HANUI.every 초마다 나선탄 하나가 붙어 말 둘레를 돎 (하나에 부스터 탄 cost 씀, 최대 개수는 주입 따라). 도는 나선탄에 닿은 운석은 맞음
// 놓으면: 도는 나선탄들이 바깥으로 비스듬히(나선) 퍼져 날아감. 남은 부스터 탄은 전부 이 퍼지는 탄에 실림 (많이 모았을수록 굵게)
const HORB=[]; let hnT=0, hnWas=false;
function hanuiStep(dt,n){ const H=HANUI;
  if(sel!==3||!H.on){ if(HORB.length) hanuiClear(); hnWas=false; return; }
  const max=Math.min(H.max,H.o0+Math.floor(n*H.oPer)), cost=H.cost*btMax();
  if(BOOSTVIS){ hnT+=dt; while(hnT>=H.every&&HORB.length<max&&BT.p>=cost){ hnT-=H.every; BT.p-=cost; const o=shuriken(); o.scale.setScalar(H.size); scene.add(o); HORB.push({o,a:(HORB.length?HORB[HORB.length-1].a:0)+Math.PI*2/Math.max(3,max)+.3}); } if(HORB.length>=max) hnT=0; }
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
function hanuiClear(){ for(const q of HORB) scene.remove(q.o); HORB.length=0; hnT=0; }
