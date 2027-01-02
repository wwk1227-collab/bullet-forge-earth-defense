// 운석: 모양, 종류, 출현(8방향 근·중·원거리), 제거, 맞기
// 배치 규칙은 AGENTS.md
// 운석: 모양 6가지를 미리 만들어 공유
function smoothNormals(g){ const a=g.attributes.position, map=new Map(), key=i=>a.getX(i).toFixed(3)+','+a.getY(i).toFixed(3)+','+a.getZ(i).toFixed(3);
  const va=new THREE.Vector3(),vb=new THREE.Vector3(),vc=new THREE.Vector3(),n=new THREE.Vector3();
  for(let i=0;i<a.count;i+=3){ va.fromBufferAttribute(a,i); vb.fromBufferAttribute(a,i+1); vc.fromBufferAttribute(a,i+2); n.subVectors(vc,vb).cross(vb.clone().sub(va)); for(let k=0;k<3;k++){ const s=key(i+k); const v=map.get(s)||new THREE.Vector3(); v.add(n); map.set(s,v); } }
  const out=[]; for(let i=0;i<a.count;i++){ const v=map.get(key(i)).clone().normalize(); out.push(v.x,v.y,v.z); } g.setAttribute('normal',new THREE.Float32BufferAttribute(out,3)); return g; }
function rockGeo(seed,detail,bump){ const g=new THREE.IcosahedronGeometry(1,detail), a=g.attributes.position, v=new THREE.Vector3();
  for(let i=0;i<a.count;i++){ v.fromBufferAttribute(a,i); const f=1+bump*Math.sin(v.x*3.1+seed)*Math.sin(v.y*2.7+seed*.5)*Math.sin(v.z*3.7+seed*1.3)+bump*.4*Math.sin(v.x*7.3+seed*2)*Math.sin(v.z*6.1); v.multiplyScalar(f); a.setXYZ(i,v.x,v.y,v.z); }
  return smoothNormals(g); }
const CORES=[0,1,2,3,4,5].map(s=>grad(rockGeo(s*1.7,3,.18),'#b8916a','#5b3f2c',.06));
const CRUSTS=[0,1,2,3,4,5].map(s=>grad(rockGeo(s*1.7+4,2,.32),'#7a5a43','#3e2a1f',.08));
let METEOR_MAP=null;   /* 화풍에서 미세한 결 그림을 넣음 (ui/style.js) */
const crustMat=mat({roughness:1}), trailGeo=new THREE.SphereGeometry(.5,10,8);
const M=[]; let score=0, shield=100;
// 운석 질량: 기본값 1.7에 선택한 난이도의 배율을 적용한다.
let KIDHIT=false;   /* 자탄 폭발 등 탄 없이 자탄 피해를 줄 때 true (방탄 판정용) */
function meteorMass(m){ return METMASS*(GAMECFG.diff[DIFF]||1)*(m&&m.mass||1); }   /* m 주면 운석 종류별 질량 배수까지 (MON-002) */
function diffX(){ return (typeof DIFFX!=='undefined'&&DIFFX[DIFF])||{hp:1,sp:1}; }   /* 난이도별 운석 체력·속도 배수 (MON-002, 기본 1) */
/* SPLIT-001 (12-29 디렉터): 보통 운석도 자탄처럼 분열 — 껍데기 까지고 한 대 더 맞으면 크기 10 단위로 쪼개져 사방으로 튐, 쪼개진 덩어리도 껍데기부터 (크기 10이 마지막) */
function metSplit(m){ const into=MSPLIT.from[m.size]; if(!into||STRESS||BENCH||M.length>=MSPLIT.cap) return; const dx=GAME.on?diffX():{hp:1,sp:1}, a0=Math.random()*6.28;
  let hx=0,hz=0; const hv=HITB&&HITB.v; if(hv){ const l=Math.hypot(hv.x,hv.z)||1; hx=hv.x/l; hz=hv.z/l; } else { const l=Math.hypot(m.p.x-PL.x,m.p.z-PL.z)||1; hx=(m.p.x-PL.x)/l; hz=(m.p.z-PL.z)/l; }   /* 맞은 방향 (탄 진행 방향, 검·특수기는 말→운석) */
  into.forEach((sz,i)=>{ const c=spawnMeteor('normal',{quiet:true}), a=a0+i*Math.PI*2/into.length+(Math.random()-.5)*.6;
    c.size=sz; c.r=.5+sz*.042; c.o.scale.setScalar(c.r); c.p.set(m.p.x+Math.cos(a)*m.r*.5,c.r+.8,m.p.z+Math.sin(a)*m.r*.5);
    c.kickBy=CUR; c.chain=COLL.chain; c.th=MSPLIT.crust?2:1; c.lv=m.lv||metLv(); c.hp1=sz/10*MSPLIT.hpK*dx.hp; c.hp=c.hp1*c.th*c.lv; c.hpMax=c.hp; c.mass=Math.max(.3,(m.mass||1)*sz/(m.size||sz)); c.stun=0; c.split=(m.split||0)+1;
    c.sp=(m.sp||c.sp)*MSPLIT.spK; c.v.copy(m.v).multiplyScalar(MSPLIT.velKeep).add(new THREE.Vector3(Math.cos(a),0,Math.sin(a)).multiplyScalar(MSPLIT.spread)); c.kick.set(Math.cos(a)*MSPLIT.kick+hx*MSPLIT.hitPush,0,Math.sin(a)*MSPLIT.kick+hz*MSPLIT.hitPush); if(c.spin) c.spin.multiplyScalar(MSPLIT.spinK);   /* 12-29 21:40 디렉터: 덩그러니 떨어짐 → 사방 + 맞은 방향으로 세게 튀고 빙글빙글 (이동은 매 프레임 지구 쪽으로 다시 정해져서 v 는 소용없고 kick 만 남음) */
    if(MSPLIT.crust&&!c.crust){ c.crust=mesh(CRUSTS[Math.random()*6|0],crustMat); c.crust.scale.setScalar(1.2); c.o.add(c.crust); }
    SPLITSTAT.n++; });
  SPLITSTAT.splits++; burst(m.p,'#c9a88a',10,1.1); }
const SPLITSTAT={splits:0,n:0};
/* COLL-001 (12-29 디렉터): 운석끼리 부딪힘 — 바닥 위 원으로 보고 겹치면 무게 비율로 밀어내고(당구), 빠르게 부딪히면(튄 덩어리·밀쳐진 운석) 서로 피해.
   카오스 막기: vMin 이상일 때만 피해 · 같은 두 운석은 pairCd 초에 한 번 · 튄 덩어리는 chain 번까지만 깨뜨림 · 한 프레임 max 쌍 */
let _cid=0; const _pairT=new Map(); const COLLSTAT={touch:0,hits:0,kills:0,crush:0,crushKill:0};
/* OPT-COMBAT-001: 공간 칸 Map·칸 배열·후보 배열을 매 프레임 새로 만들지 않고 재사용 */
const _cL=[], _cG=new Map(), _cPool=[]; let _cPi=0;
function metCollideStep(dt){ if(typeof COLL==='undefined'||!COLL.on||STRESS||BENCH) return; const L=_cL; L.length=0; for(const m of M) if(!m.dead&&!m.boss){ if(!m.cid) m.cid=++_cid; L.push(m); } if(L.length<2) return;
  const cs=COLL.cell, G=_cG, key=(i,j)=>i*100003+j; G.clear(); _cPi=0;
  for(const m of L){ const i=Math.floor(m.p.x/cs), j=Math.floor(m.p.z/cs), k=key(i,j); let a=G.get(k); if(!a){ a=_cPool[_cPi]||(_cPool[_cPi]=[]); _cPi++; a.length=0; G.set(k,a); } a.push(m); m._gi=i; m._gj=j; }
  let n=0;
  for(const a of L){ for(let di=-1;di<=1;di++) for(let dj=-1;dj<=1;dj++){ const c=G.get(key(a._gi+di,a._gj+dj)); if(!c) continue;
    for(const b of c){ if(b.cid<=a.cid||b.dead||a.dead) continue; const dx=b.p.x-a.p.x, dz=b.p.z-a.p.z, d=Math.hypot(dx,dz), R=(a.r+b.r)*COLL.rK; if(d>=R||d<1e-4) continue;
      if(++n>COLL.max) return; COLLSTAT.touch++;
      const nx=dx/d, nz=dz/d, ma=a.mass||1, mb=b.mass||1, ov=R-d, sa=mb/(ma+mb), sb=ma/(ma+mb);
      a.p.x-=nx*ov*sa; a.p.z-=nz*ov*sa; b.p.x+=nx*ov*sb; b.p.z+=nz*ov*sb;   /* 겹친 만큼 무게 비율로 떼어냄 */
      if(CRUSH.on&&(a.pressT>SIMT||b.pressT>SIMT)){ const q=(CRUSH.base+(1-CRUSH.base)*Math.min(1,ov/R/CRUSH.ovFull))*CRUSH.dps*Math.max(dt,1/60); for(const [m,o] of [[a,b],[b,a]]){ if(m.dead) continue; m.crQ=(m.crQ||0)+q*Math.sqrt((o.mass||1)/(m.mass||1)); if(m.crQ>=CRUSH.tick){ const ow=CUR, hb=HITB; CUR=m.pressBy||o.pressBy||player; HITB=null; const k0=score; hitMeteor(m,m.crQ); m.crQ=0; HITB=hb; CUR=ow; COLLSTAT.crush++; if(score>k0) COLLSTAT.crushKill++; if(typeof hitRingAt==='function') hitRingAt(m.p.x,m.p.z,'kid',CRUSH.ringC,1); } } }   /* CRUSH-001 (12-30 디렉터): 끌려서 눌려 겹친 운석끼리 갈림 — 겹친 정도만큼 지속 피해 */
      const vrel=((a.v.x+a.kick.x)-(b.v.x+b.kick.x))*nx+((a.v.z+a.kick.z)-(b.v.z+b.kick.z))*nz; if(vrel<=0) continue;   /* 가까워지는 중일 때만 튕김 */
      const j=(1+COLL.bounce)*vrel/(1/ma+1/mb); a.kick.x-=nx*j/ma; a.kick.z-=nz*j/ma; b.kick.x+=nx*j/mb; b.kick.z+=nz*j/mb;
      if(vrel<COLL.vMin) continue; const pk=a.cid*131071+b.cid, t0=_pairT.get(pk); if(t0!=null&&SIMT-t0<COLL.pairCd) continue; _pairT.set(pk,SIMT);
      const fast=(a.kick.lengthSq()>=b.kick.lengthSq())?a:b; if(fast.chain!=null){ if(fast.chain<=0) continue; fast.chain--; }
      const dmg=(vrel-COLL.vMin)*COLL.dmgK, ow=CUR;
      for(const [m,o] of [[a,b],[b,a]]){ if(m.dead) continue; CUR=fast.kickBy||m.kickBy||player; const k0=score; hitMeteor(m,dmg*Math.sqrt((o.mass||1)/(m.mass||1))); if(score>k0) COLLSTAT.kills++; }
      CUR=ow; COLLSTAT.hits++; if(typeof hitRingAt==='function') hitRingAt((a.p.x+b.p.x)/2,(a.p.z+b.p.z)/2,'kid',COLL.ringC,1); } } }
  if(_pairT.size>400){ for(const [k,t] of _pairT) if(SIMT-t>COLL.pairCd) _pairT.delete(k); } }

// 같은 종류의 검도 큰 운석에 더 큰 피해를 주고 더 빨리 닳는다.
function bladeMass(m){ return meteorMass()*Math.max(CHG.bladeMassMin,
  Math.min(CHG.bladeMassMax,Math.pow((m.r||1)/CHG.shoveRef,CHG.bladeMassExp))); }
// 운석 레벨 (체력 = 크기÷10 × 두께 × 레벨). 평소엔 한 판(5분) 동안 1분마다 1씩 올라감. 과부하·측정 땐 패널의 운석 레벨
function metLv(){ return (STRESS||BENCH)?THICK:Math.min(SPAWN.levelMax,1+Math.floor((SIMT%SPAWN.round)/SPAWN.levelEvery)); }
function spawnMeteor(kind,opt={}){
  const k=KINDS[kind], r=.5+(k.R||k.size)*.042, s=Math.random()*6|0, dx=GAME.on?diffX():{hp:1,sp:1};
  const core=mesh(CORES[s], mat({roughness:1,emissive:METLOOK.glowC,emissiveIntensity:METLOOK.glow,map:METEOR_MAP}));
  core.scale.setScalar(r);
  // 출현: 8방향(±20°)에서 근·중·원거리. 판이 진행될수록 근거리가 늘어남 (원작: 16%→36%). 근거리는 분홍 표시 뒤 0.8초 멈췄다 출발, 말 바로 옆엔 안 나옴
  let a, R, band='far';
  if(BENCH){ a=Math.random()*Math.PI*2; R=SPAWN.benchR[0]+Math.random()*(SPAWN.benchR[1]-SPAWN.benchR[0]); }
  else { const wave=(SIMT%SPAWN.round)/SPAWN.round, q=Math.random(), pn=SPAWN.nearStart+SPAWN.nearGrow*wave; band=opt.band||(q<pn?'near':q<pn+SPAWN.mid?'mid':'far');
    for(let tries=0;tries<6;tries++){ a=((Math.random()*SPAWN.dirs|0)*(360/SPAWN.dirs)+(Math.random()*2*SPAWN.jitter-SPAWN.jitter))*Math.PI/180; if(opt.dir!=null) a=(opt.dir*(360/SPAWN.dirs)+(Math.random()*2*SPAWN.jitter-SPAWN.jitter))*Math.PI/180;   /* 특수 운석: 정해진 방향 (MON-002 방향 분산) */ const RB=band==='inner'&&typeof SURGE!=='undefined'?SURGE.innerR:band==='near'?SPAWN.nearR:band==='mid'?SPAWN.midR:SPAWN.farR; R=RB[0]+Math.random()*(RB[1]-RB[0]);
      if(band!=='near'||Math.hypot(Math.cos(a)*R-PL.x,Math.sin(a)*R-PL.z)>SPAWN.avoid) break; } }
  core.position.set(Math.cos(a)*R, r+.8, Math.sin(a)*R); scene.add(core);
  const to=new THREE.Vector3(-core.position.x,0,-core.position.z).normalize();
  const tan=new THREE.Vector3(-to.z,0,to.x).multiplyScalar(Math.random()<.5?-1:1);
  const hp0=(k.hp!=null?k.hp:k.size/10*k.th)*dx.hp, sp0=k.sp*dx.sp;
  const m={o:core,p:core.position,r,size:k.size,kind,mass:k.mass||1,th:k.th||1,hp1:hp0/(k.th||1),sp:sp0,phase:Math.random()*6.28,stun:band==='near'||band==='inner'?SPAWN.stun:0,lv:metLv(),hp:hp0*metLv(),v:to.multiplyScalar(sp0).add(tan.multiplyScalar(sp0*.35)),kick:new THREE.Vector3(),spin:new THREE.Vector3(Math.random(),Math.random(),Math.random()).multiplyScalar(1.2),flash:0,trail:[]};
  if(k.th>1){ m.crust=mesh(CRUSTS[s],crustMat); m.crust.scale.setScalar(1.2); core.add(m.crust); }
  m.hpMax=m.hp;
  if((kind==='comet'||kind==='heavy') && !STRESS){ for(let i=0;i<(kind==='heavy'?3:7);i++){ const t=new THREE.Mesh(trailGeo,new THREE.MeshStandardMaterial({color:'#dbe8f5',roughness:1,transparent:true,opacity:.55-i*.07,depthWrite:false})); t.scale.setScalar(1.1-i*.12); scene.add(t); m.trail.push(t); } }
  if((band==='near'||band==='inner')&&!opt.quiet) ringFx(core.position,'#fa8eb6',2.6,.8,'warn');
  if(opt.quiet) m.stun=0;
  M.push(m); return m;
}
function removeMeteor(m){ m.dead=true; if(m.fireO&&typeof fireOff==='function') fireOff(m); scene.remove(m.o); m.o.material.dispose(); m.trail.forEach(t=>{ scene.remove(t); t.material.dispose(); }); }
function hitMeteor(m,damage=1){
  if(m.dead) return; if((m.invT||0)>SIMT) return;   /* HP-001: 목표 찾는 운석탄은 무적 */ if(m.bladeOnly&&!(typeof BLADEHIT!=='undefined'&&BLADEHIT)) return;   /* 운석탄: 근접 특수기로만 */
  if(m.dashT&&SIMT<m.dashT) return;   /* 가속 돌진 중 무적 (MON-003) */
  if(BENCH && CUR===player && BENCH.T>=BENCH.warm) BENCH.hits++;
  if(!HITB&&!KIDHIT&&typeof hitRingSpecial==='function') hitRingSpecial(m);   /* 12-26: 특수기에 맞은 자리 원 (모탄 크기) */
  let mul=typeof metXDmg==='function'?metXDmg(m):1;
  const vul=typeof vulOf==='function'?vulOf(m):0;   /* 윤슬 반짝이: 누가 때려도 더 아픔, 특수 운석은 껍질도 약해짐 */
  if(CUR===player&&!((HITB&&HITB.kid)||KIDHIT)&&(HITB?(HITB.t===4||(MIXFX.on&&HITB.mix&&HITB.mix.cnt[4]>0&&Math.random()<Math.sqrt(HITB.mix.cnt[4]/HITB.mix.cnt.reduce((x,y)=>x+y,0)))):sel===4)&&typeof vulAdd==='function') vulAdd(m);   /* 12-29 02:09 디렉터: 별을 섞은 복합 모탄도 반짝이 (확률 = √섞은 비율) */   /* 12-27: 반짝이 = 별(파열) 모탄이 맞힐 때 (부착 별 탄도), 특수기는 윤슬일 때 */
  if(typeof ccHit==='function') ccHit(m);   /* 8단계: 모탄 효과·특수기·터렛 CC */
  /* 윤슬 모탄·검·가드·터렛 (자탄 제외) */
  if(m.armor&&typeof KARMOR!=='undefined'&&KARMOR.on){ const A=KARMOR, kid=!!((HITB&&HITB.kid)||KIDHIT), front=typeof metXFront==='function'&&metXFront(m);   /* 자탄 방탄 (MON-002) */
    m.sh=Math.max(0,(m.sh||0)-A.decay*(SIMT-(m.shT??SIMT))); m.shT=SIMT;
    if(kid&&!front){ m.sh+=1; if(m.sh<A.thr*(1-vul)){ if((m.tinkT||0)<SIMT){ m.tinkT=SIMT+.08; burst(m.p,'#dff1ff',2,.35); } if(typeof onArmor==='function') onArmor(m); return; } mul*=Math.min(1,(m.sh-A.thr*(1-vul)+1)/A.ramp); }
    else if(!kid) m.sh+=A.mother; }
  if(m.shield&&typeof shieldKid==='function'){ const kid=!!((HITB&&HITB.kid)||KIDHIT); if(kid){ if(shieldKid(m,1,null)) return; } else shieldMother(m); }   /* 보호막 (자탄 폭발 등 탄 없는 자탄 피해, 모탄·검) */
  if(m.layers>0){ if(SIMT<(m.layT||0)) return;   /* 다층 장갑: 깨진 직후엔 피해 없음 */
    m.layHp-=mul*damage/(1-vul); m.flash=.6; if(m.layHp<=0){ if(BLADEHIT&&OVK.on&&OVK.layers&&m.layHp<0&&typeof ovkSpray==='function') ovkSpray(m,-m.layHp*mul); m.layers--; m.layT=SIMT+(m.layGap??LAYERS.gap); m.layHp=m.layHp0;   /* 장갑 깨진 뒤 무적엔 불꽃 안 씀 (디렉터 2026-12-22: 불꽃은 분열 무적에만) */ burst(m.p,'#e9f2ff',10,1.1); if(typeof onLayer==='function') onLayer(m); if(m.shield&&m.shield.st!=='regen') shieldRegen(m); if(m.layRing) m.layRing.scale.setScalar(m.layers?1+.12*m.layers:.01); }
    return; }   /* 남는 피해는 버림 */
  mul*=1+vul; m.hp-=mul*damage; if(BLADEHIT&&OVK.on&&m.hp<0&&typeof ovkSpray==='function') ovkSpray(m,Math.min(-m.hp,mul*damage)); m.flash=1; burst(m.p,'#8a6447',3,.55);
  if(m.crust && m.hp<=m.hpMax/(m.th||2)){ m.o.remove(m.crust); m.crust=null; burst(m.p,'#4b3324',12,1); }
  if(m.hp<=0){ burst(m.p,'#a37d5a',14,.9); score++; if(m.mx!=='rvb'){ if(CUR===player) gameXp(m.size/10); else if(GAME.on) aiXp(CUR,m.size/10); } if(m.mx==='spike'&&typeof metXSpikeBurst==='function') metXSpikeBurst(m); if(m.mx==='spikeS'&&typeof metXSpikeBurst==='function') metXSpikeBurst(m,METMINI.spikeS.n); if(typeof metXSplit==='function') metXSplit(m); if(!m.mx&&typeof MSPLIT!=='undefined'&&MSPLIT.on) metSplit(m); if(m.mx==='rvb'){ RVBSTAT.cut++; burst(m.p,'#ffb199',8,.8); } else if(typeof metXSpit==='function') metXSpit(m); removeMeteor(m); }
}

