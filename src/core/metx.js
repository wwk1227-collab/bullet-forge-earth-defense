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
  const k=ok[Math.random()*ok.length|0]; if(k==='tango'){ return metXBoss(); } if(k==='spiral') metXPair(k); else metXOne(k); return true; }
/* ── 보스 탱고: 쇳덩이 껍질 둘이 가운데 핵을 끼고 빙글빙글 (자기장). 지구 둘레를 나선으로 천천히 감아 들어옴.
   껍질 쪽으로 오는 탄은 자기장에 밀려 옆으로 흘러감. 껍질 사이 틈(핵이 드러난 쪽)으로 들어오는 탄만 핵에 박힘
   → 보스가 도는 빠르기에 맞춰 말이 따라 돌아야 틈으로 계속 넣을 수 있음. 나올 때마다 크기·자전·궤도가 랜덤 */
const BOSSES=[]; let bossT=-1e9;
const rnd=(r)=>r[0]+Math.random()*(r[1]-r[0]);
const fieldMat=new THREE.MeshBasicMaterial({color:'#8fd3ff',transparent:true,opacity:.18,depthWrite:false,side:THREE.DoubleSide});
function metXBoss(plan){ const K=METX.tango; if(!plan&&(BOSSES.some(m=>!m.dead)||SIMT-bossT<K.every||SIMT-(GAME.t0||0)<K.first)) return false; bossT=SIMT;   /* 일정표(plan)로 부르면 시간·동시 제한은 일정표가 맡음 */
  const m=spawnMeteor('normal',{quiet:true}), r1=.5+K.R*.042, sc=r1/m.r; m.mx='tangoB'; m.spin.set(0,0,0);
  m.r=r1; m.o.scale.setScalar(r1); m.size=K.size; m.hp=K.hp*diffX().hp*m.lv; m.hp1=K.hp*diffX().hp; m.hpMax=m.hp; m.mass=K.mass||1; m.sp=0; m.armor=!!(typeof KARMOR!=='undefined'&&KARMOR.on); if(typeof EDMG!=='undefined') m.edmg=EDMG.tangoB; addLayers(m,'tangoB'); addShield(m,'tangoB');   /* MON-002: 크기 R 고정, 체력 레벨당 hp, 겉 자탄 방탄(디렉터) */
  const B={R:rnd(K.R0),a:Math.random()*Math.PI*2,dir:Math.random()<.5?-1:1,w:rnd(K.orbW),inSp:rnd(K.inSp)*diffX().sp,spin:rnd(K.spin)*(Math.random()<.5?-1:1),ang:0,sc,fR:m.r*K.field};
  m.boss=B; B.shells=[0,1].map(()=>{ const sh=new THREE.Mesh(shellGeoX,metalMat); sh.scale.setScalar(m.r*1.25); scene.add(sh); return sh; });
  B.ring=new THREE.Mesh(new THREE.RingGeometry(B.fR*.96,B.fR,64).rotateX(-Math.PI/2),fieldMat.clone()); scene.add(B.ring);
  if(typeof METLOOK2!=='undefined'&&METLOOK2){ METLOOK2.apply(m,'tangoB'); METLOOK2.shells(B); }   /* MON-004 새 모양 */
  BOSSES.push(m); metXBossStep(m,0); return true; }
function metXBossStep(m,dt){ const B=m.boss, K=METX.tango;
  if(m.dead){ B.shells.forEach(x=>scene.remove(x)); scene.remove(B.ring); return; }
  B.R=Math.max(K.minR,B.R-B.inSp*dt); B.a+=B.dir*B.w*dt*(40/Math.max(20,B.R)); B.ang+=B.spin*dt;   /* 나선: 반지름 천천히 줄고, 가까울수록 조금 빨리 돎 */
  m.kick.multiplyScalar(Math.exp(-3*dt)); m.p.set(Math.cos(B.a)*B.R+m.kick.x*.02,m.p.y,Math.sin(B.a)*B.R+m.kick.z*.02); m.v.set(0,0,0);
  const ax=Math.cos(B.ang), az=Math.sin(B.ang), sep=m.r*K.sep;
  B.shells.forEach((sh,i)=>{ const s=i?1:-1; sh.position.set(m.p.x+ax*sep*s,m.p.y,m.p.z+az*sep*s); sh.rotation.set(0,-Math.atan2(az*s,ax*s)+(B.look?0:Math.PI/2),0); });   /* 새 반쪽은 바깥이 +x */
  B.ring.position.set(m.p.x,.15,m.p.z); B.ring.material.opacity=.12+.1*Math.abs(Math.sin(SIMT*3)); }
/* 자기장: 탄마다 한 번 판정. 틈으로 오면 통과, 아니면 옆으로 흘려보냄 (그 보스엔 안 박힘) */
function metXBossGC(){ for(let i=BOSSES.length-1;i>=0;i--){ const m=BOSSES[i]; if(m.dead){ m.boss.shells.forEach(x=>scene.remove(x)); scene.remove(m.boss.ring); BOSSES.splice(i,1); } } }
function metXField(b){ for(const m of BOSSES){ if(m.dead||b.hit.has(m)) continue; const B=m.boss, dx=b.p.x-m.p.x, dz=b.p.z-m.p.z, d=Math.hypot(dx,dz); if(d>B.fR||d<1e-3) continue;
    if(b.gapOK===m) continue; const sp=Math.hypot(b.v.x,b.v.z)||1, ux=b.v.x/sp, uz=b.v.z/sp, nx=dx/d, nz=dz/d;
    if(ux*nx+uz*nz>0) continue;   /* 멀어지는 탄은 상관없음 */
    const al=Math.abs(ux*Math.cos(B.ang)+uz*Math.sin(B.ang));
    if(al<METX.tango.gapCos){ b.gapOK=m; continue; }   /* 껍질 사이 틈으로 들어옴 → 핵까지 감 */
    b.hit.add(m); const tx=-nz, tz=nx, sgn=(ux*tx+uz*tz)>=0?1:-1; b.v.x=tx*sgn*sp; b.v.z=tz*sgn*sp; b.p.x=m.p.x+nx*B.fR*1.02; b.p.z=m.p.z+nz*B.fR*1.02;   /* 옆으로 흐름 */
    burst(b.p,'#8fd3ff',1,.25); if(typeof hitRingAt==='function') hitRingAt(b.p.x,b.p.z,'kid',HITFEEL.deflC,1); } }   /* 12-26: 껍질에 튕김 = 작은 하늘색 원 (핵은 금색 큰 원) */
function baseX(kind,K,opt,hpK=1){ const m=spawnMeteor('normal',Object.assign({quiet:true,band:Math.random()<.5?'mid':'far'},opt)), dx=diffX(); m.mx=kind; m.size=K.size;   /* size = 예전 크기(경험치·지구 피해) */
  if(K.R!=null){ m.r=.5+K.R*.042; m.o.scale.setScalar(m.r); } m.mass=K.mass||1; m.th=K.th||1;
  const h=(K.hp!=null?K.hp:K.size/10*K.th)*dx.hp*hpK; m.hp=h*m.lv; m.hp1=h; m.hpMax=m.hp; m.sp=K.sp*dx.sp;
  if(hpK===1){ addLayers(m,kind); addShield(m,kind); }
  if(typeof XRUSH!=='undefined'){ m.sp*=XRUSH.sp; m.direct=XRUSH.direct; } if(typeof EDMG!=='undefined'&&EDMG[kind]!=null) m.edmg=EDMG[kind]; return m; }   /* 특수 운석: 더 빠르게·곧장, 지구 피해 EDMG */   /* MON-002: 보이는·맞는 크기 R, 레벨당 체력 hp, 질량, 난이도 배수 */
function metXOne(kind,opt){ const K=METX[kind], m=baseX(kind,K,opt);
  if(kind==='drill'){ m.spin.set(0,0,0); const d=new THREE.Mesh(coneGeoX,metalMat); d.position.x=1.25; m.o.add(d); m.drillO=d;
    const to=new THREE.Vector3(-m.p.x,0,-m.p.z).normalize(); m.v.copy(to).multiplyScalar(m.sp); m.o.rotation.set(0,-Math.atan2(to.z,to.x),0); }
  if(kind==='spike'){ for(let i=0;i<9;i++){ const c=new THREE.Mesh(spikeGeoX,metalMat), a=i*2.4, y=Math.cos(i*1.7)*.6; const dir=new THREE.Vector3(Math.cos(a),y,Math.sin(a)).normalize();
    c.position.copy(dir).multiplyScalar(1); c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir); m.o.add(c); } }
  if(typeof METLOOK2!=='undefined'&&METLOOK2) METLOOK2.apply(m,kind);   /* MON-004 새 모양 */
  return m; }
function metXPair(kind,opt){ const K=METX[kind], a=baseX(kind,K,opt,.5), b=baseX(kind,K,{},.5); b.p.copy(a.p); b.lv=a.lv; b.hp=a.hp; b.hpMax=a.hpMax;   /* 둘이 체력을 반씩 */
  const c=a.p.clone(), to=new THREE.Vector3(-c.x,0,-c.z).normalize(), side=Math.random()<.5?-1:1;
  const P={kind,c,y:c.y,to,side,ang:Math.random()*6.28,t:-1,ms:[a,b],sep:(K.R!=null?K.sep*a.r:K.sep),sp:a.sp};   /* sep: R 있으면 반지름 배수 */
  [a,b].forEach((m,i)=>{ m.pair=P; m.pi=i; m.spin.set(0,0,0);
    if(kind==='tango'){ const sh=new THREE.Mesh(shellGeoX,metalMat); m.o.add(sh); m.shell=sh; } });
  if(kind==='spiral'){ P.core=new THREE.Mesh(new THREE.SphereGeometry(.55,14,10),weakMat.clone()); P.core.renderOrder=5; P.cs=a.r/1.76; P.core.scale.setScalar(P.cs); scene.add(P.core); }
  metXPairStep(P,0); }
function metXPairStep(P,dt){ if(P.t===SIMT) return; P.t=SIMT; const K=METX[P.kind];
  const alive=P.ms.filter(m=>!m.dead); if(alive.length<2){ if(P.core){ scene.remove(P.core); P.core=null; } alive.forEach(m=>{ m.pair=null; if(m.shell){ m.o.remove(m.shell); m.shell=null; } }); return; }
  const d=Math.hypot(P.c.x,P.c.z)||1, nx=-P.c.x/d, nz=-P.c.z/d, tx=-nz*P.side, tz=nx*P.side;
  const kick=new THREE.Vector3(); P.ms.forEach(m=>{ kick.add(m.kick); m.kick.multiplyScalar(Math.exp(-3*dt)); });
  P.c.x+=((nx+tx*K.arc)*P.sp+kick.x*.5)*dt; P.c.z+=((nz+tz*K.arc)*P.sp+kick.z*.5)*dt; P.ang+=K.spin*dt;
  const ca=Math.cos(P.ang), sa=Math.sin(P.ang);
  P.ms.forEach((m,i)=>{ const s=i?1:-1;
    if(P.kind==='tango'){ m.p.set(P.c.x+ca*P.sep*s,P.y,P.c.z+sa*P.sep*s);   /* 강강수월래: 가운데를 두고 빙글빙글 */
      if(m.shell){ m.shell.rotation.set(0,-Math.atan2(sa*s,ca*s)+Math.PI/2,0); m.o.rotation.set(0,0,0); } }
    else { const px=-nz, pz=nx; m.p.set(P.c.x+px*ca*P.sep*s, P.y+sa*P.sep*s*.8, P.c.z+pz*ca*P.sep*s); m.o.rotation.x+=dt*4; }   /* 스크류바: 옆·위아래로 감아 돎 */
    m.v.set(nx*P.sp,0,nz*P.sp); });
  if(P.core){ P.core.position.set(P.c.x,P.y,P.c.z); const w=Math.abs(ca)<K.weakCos; P.core.material.opacity=w?.95:.35; P.core.scale.setScalar((P.cs||1)*(w?1.35:1)); } }
function metXMove(m,dt){ if(m.shield) shieldStep(m,dt); if(m.fireO) fireStep(m,dt); if(m.boss){ metXBossStep(m,dt); return true; }
  if(m.wrapO){ const v=m.v.lengthSq()>.01?m.v:new THREE.Vector3(-m.p.x,0,-m.p.z); m.o.rotation.set(0,-Math.atan2(v.z,v.x),0); m.wrapO.rotation.x+=dt*METX.spiralBig.spin; }   /* 스파이럴: 회전축을 가는 쪽(지구)으로, 조각이 나사처럼 감아 돎 */
  if(typeof METMINI!=='undefined'&&METMINI[m.mx]){ if(m.dashT){ if(dashStep(m,dt)) return true; }
    if(/S$/.test(m.mx)&&typeof DASH!=='undefined'&&SIMT>=(m.spitT||0)){ m.spitT=SIMT+DASH.smallSpit.every; if(Math.random()<DASH.smallSpit.chance) rvbFire(m,1); }   /* 작은 것: 가끔 운석탄 */
    if(m.mx==='drillS'||m.mx==='drillM'){ m.kick.set(0,0,0); m.p.addScaledVector(m.v,dt); if(m.drillO) m.drillO.rotation.x+=dt*14; return true; } return false; }   /* 잔돌: 드릴만 곧게, 나머지는 보통 운석처럼 */
  if(m.mx==='rvb'){ m.kick.set(0,0,0); m.p.addScaledVector(m.v,dt); if(rvbBlocked(m)){ RVBSTAT.cut++; burst(m.p,'#ffb199',8,.8); removeMeteor(m); return true; } m.o.scale.setScalar(m.r); return true; }   /* 운석탄: 밀리지 않고 지구로 곧장, 깜빡임 */
  if(m.mx==='shard'){ m.p.addScaledVector(m.v,dt); m.ttl-=dt; m.o.rotation.y+=dt*10; if(m.ttl<=0) removeMeteor(m); return true; }   /* 가시: METX에 설정이 없어 아래에서 걸러져 수명이 안 줄던 것 (MON-002 검증 버그 2, MON-002 이전부터 있던 문제) */
  if(m.mx==='spiral'&&!m.pair) return false;
  const K=METX[m.mx]; if(!K) return false;
  if(m.pair){ metXPairStep(m.pair,dt); return true; }
  if(m.mx==='drill'){ m.kick.set(0,0,0); m.p.addScaledVector(m.v,dt); if(m.drillO) m.drillO.rotation.x+=dt*14; return true; }   /* 드릴: 곧게, 밀리지 않음 */
  if(m.mx==='shard'){ m.p.addScaledVector(m.v,dt); m.ttl-=dt; m.o.rotation.y+=dt*10; if(m.ttl<=0) removeMeteor(m); return true; }
  return false; }   /* 스파이크·짝 잃은 운석은 보통 운석처럼 */
function metXFront(m){ if(!HITB||!m.wrapO) return false; const dx=HITB.p.x-m.p.x, dz=HITB.p.z-m.p.z, d=Math.hypot(dx,dz)||1, e=Math.hypot(m.p.x,m.p.z)||1; return (dx*-m.p.x+dz*-m.p.z)/(d*e)>(m.frontCos??.55); }   /* 탄이 지구 쪽(정면)에서 맞았나 */
function metXDmg(m){ if(m.wrapO&&metXFront(m)) return m.weak||2;
  if(m.pair&&m.pair.kind==='spiral'){ const K=METX.spiral; return Math.abs(Math.cos(m.pair.ang))<K.weakCos?K.weak:K.base; }
  if(m.pair&&m.pair.kind==='tango'&&HITB){ const P=m.pair, ox=m.p.x-P.c.x, oz=m.p.z-P.c.z, hx=HITB.p.x-m.p.x, hz=HITB.p.z-m.p.z; if(ox*hx+oz*hz>0) return METX.tango.back; }   /* 등(바깥쪽)에 맞음 */
  return 1; }
function metXSpikeBurst(m,nn){ const K=METX.spike, N=nn||K.n; for(let i=0;i<N;i++){ const a=i*Math.PI*2/N+Math.random()*.3, s=spawnMeteor('comet',{quiet:true});
  s.mx='shard'; s.p.set(m.p.x,m.p.y,m.p.z); s.r=K.kr; s.size=5; s.hp=1; s.lv=1; s.ttl=K.klife; s.sp=0; s.v.set(Math.cos(a)*K.ksp,0,Math.sin(a)*K.ksp);
  s.trail.forEach(t=>{scene.remove(t);t.material.dispose();}); s.trail.length=0; s.o.material.dispose(); s.o.material=metalMat.clone(); s.o.scale.setScalar(K.kr); } }

/* ── MON-002 특수 운석 일정표: 판 시작 때 METPLAN 으로 [시각, 종류] 목록을 만들고, 시각이 되면 냄 (동시 제한에 막히면 retry 초 뒤 다시, lastAt 넘으면 버림) ── */
let XPLAN=null; const METXSTAT={};   /* METXSTAT: 종류별 {plan 계획, spawn 실제로 나옴, drop 못 냄} (검증용, 콘솔에서 METXSTAT) */
function metXPlanBuild(){ const C=METPLAN, np=Math.max(1,GAME.players||1), ks=Object.keys(C.per), cnt={};
  /* DIF-001: 총수 = 1인당 head[난이도] × 인원, 종류마다 고르게, 남는 건 무작위 종류에 하나씩 (1인 쉬움 = 2종 1개씩) */
  const N=Math.max(1,Math.round((C.head[DIFF]??C.head.normal)*np)), base=Math.floor(N/ks.length), extra=ks.slice().sort(()=>Math.random()-.5).slice(0,N-base*ks.length);
  ks.forEach(k=>{ cnt[k]=base+(extra.includes(k)?1:0); METXSTAT[k]={plan:cnt[k],spawn:0,drop:0}; });
  /* 시간대별 개수: 비율 × 총수, 큰 나머지부터 하나씩 (합이 정확히 N) */
  const raw=C.bands.map(b=>b[2]*N), nb=raw.map(Math.floor); let left=N-nb.reduce((a,b)=>a+b,0);
  raw.map((v,i)=>[v-Math.floor(v),i]).filter(x=>C.bands[x[1]][2]>0).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{ if(left>0){ nb[i]++; left--; } });
  /* 종류 순서: 남은 게 가장 많은 종류부터, 바로 앞과 같은 종류는 피함 */
  const rem=Object.assign({},cnt), seq=[]; let last=null;
  for(let i=0;i<N;i++){ const c=ks.filter(k=>rem[k]>0).sort((a,b)=>rem[b]-rem[a]||Math.random()-.5); const k=c.find(x=>x!==last)||c[0]; rem[k]--; seq.push(k); last=k; }
  const ev=[]; let q=0, dir=Math.random()*8|0;
  C.bands.forEach((b,bi)=>{ const n=nb[bi], t0=b[0], t1=Math.min(b[1],C.lastAt); for(let i=0;i<n;i++){ const t=t0+(t1-t0)*(i+.3+Math.random()*.4)/n; dir=(dir+3)%8; ev.push({t,k:seq[q++],dir}); } });
  ev.sort((a,b)=>a.t-b.t); return {seq:GAME.seq,ev}; }
function metXReset(){ if(typeof RVBSTAT!=='undefined'){ RVBSTAT.spit=0; RVBSTAT.cut=0; RVBSTAT.earth=0; RVBSTAT.tok=undefined; RVBSTAT.tokT=undefined; } XPLAN=null; bossT=-1e9; surgeT=-1e9; SURGESTAT.waves=0; SURGESTAT.n=0; for(const k in METXSTAT) delete METXSTAT[k]; }   /* 판 시작마다 일정표·집계(잔돌 포함) 새로 */
function metXAlive(){ const a={all:0}; for(const m of M){ if(m.dead||!m.mx) continue; const k=m.mx==='tangoB'?'tango':m.mx; if(!METX[k]) continue; if(m.pair&&m.pi===1&&!m.pair.ms[0].dead) continue; a[k]=(a[k]||0)+1; a.all++; } return a; }   /* 짝은 하나로 셈 */
function metXPlanStep(){ if(!GAME.on||GAME.over||STRESS||BENCH||typeof METPLAN==='undefined') return 0;
  if(!XPLAN||XPLAN.seq!==GAME.seq) XPLAN=metXPlanBuild();   /* 판마다 새 일정표 (판 번호 GAME.seq) */
  const C=METPLAN, gt=SIMT-(GAME.t0||0); let al=metXAlive();
  for(const e of XPLAN.ev){ if(e.done||e.t>gt) continue;
    if((al[e.k]||0)>=(C.maxAlive[e.k]||9)||al.all>=C.maxAlive.all){ e.t+=C.retry; if(e.t>C.lastAt){ e.done=true; METXSTAT[e.k].drop++; } continue; }
    e.done=true; const opt={dir:e.dir}; if(e.k==='tango') metXBoss(true); else if(e.k==='spiral') metXSpiral(opt); else metXOne(e.k,opt);
    METXSTAT[e.k].spawn++; al=metXAlive(); }
  return al.all*(C.weight-1); }   /* 살아 있는 특수 운석 하나를 보통 운석 weight 개로 침 (이미 1개로 세어지니 weight−1 더함) */

/* ── 새 스파이럴(하나짜리, 디렉터 2026-12-20): 핵 + 둘레를 감싸 도는 조각. 겉 자탄 방탄, 정면 약점. 깨지면 조각 → 잔돌 3단 ── */
const wrapGeoX=new THREE.DodecahedronGeometry(.42,0), noseMat=new THREE.MeshBasicMaterial({color:METCORE.bot,transparent:true,opacity:.85});   /* 12-28: 스파이럴 코도 보통 운석 색 (빨강 → 장밋빛 보라) */
function addWraps(m,n,R){ const w=new THREE.Object3D(); for(let i=0;i<n;i++){ const a=i*Math.PI*2/n, c=new THREE.Mesh(wrapGeoX,metalMat); c.position.set(0,Math.cos(a)*R,Math.sin(a)*R); c.scale.set(1.5,.8,.8); w.add(c); } m.o.add(w); m.wrapO=w; m.spin.set(0,0,0); return w; }
function metXSpiral(opt){ const K=METX.spiralBig, m=baseX('spiral',K,opt); m.armor=true; m.weak=K.weak; m.frontCos=K.frontCos; addWraps(m,K.wraps,K.wrapR);
  const nose=new THREE.Mesh(new THREE.SphereGeometry(.32,10,8),noseMat); nose.position.x=1.02; m.o.add(nose); if(typeof METLOOK2!=='undefined'&&METLOOK2) METLOOK2.apply(m,'spiral'); return m; }   /* 분홍 코 = 정면 약점 */
function metXMini(kind,parent,a){ const K=METMINI[kind], m=spawnMeteor('normal',{quiet:true}), dx=diffX(); m.mx=kind; m.size=K.size; m.r=.5+K.R*.042; m.o.scale.setScalar(m.r);
  m.p.set(parent.p.x+Math.cos(a)*parent.r*.6,parent.p.y,parent.p.z+Math.sin(a)*parent.r*.6); m.lv=parent.lv||metLv(); m.hp1=K.hp*dx.hp; m.hp=m.hp1*m.lv; m.hpMax=m.hp; m.mass=K.mass; m.th=1; m.sp=K.sp*dx.sp; m.stun=0; m.armor=!!(K.armor&&KARMOR.on);
  m.kick.set(Math.cos(a)*METSPLIT.kick,0,Math.sin(a)*METSPLIT.kick);   /* 깨진 자리에서 사방으로 튀어 나감 */
  if(METSPLIT.edmg!=null) m.edmg=METSPLIT.edmg;   /* 중간·작은 덩어리 지구 피해 */
  if(typeof DASH!=='undefined'&&DASH.on){ m.sp*=Math.min(DASH.cap,Math.pow((parent.mass||1)/(K.mass||1),DASH.massExp)); dashStart(m); }   /* 가벼워진 만큼 빠르게 + 가속 돌진 */
  if(kind==='drillS'||kind==='drillM'){ m.spin.set(0,0,0); const d=new THREE.Mesh(coneGeoX,metalMat); d.position.x=1.25; m.o.add(d); m.drillO=d; const to=new THREE.Vector3(-m.p.x,0,-m.p.z).normalize(); m.v.copy(to).multiplyScalar(m.sp); m.o.rotation.set(0,-Math.atan2(to.z,to.x),0); }
  if(kind==='spikeS'||kind==='spikeM'){ for(let i=0;i<4;i++){ const c=new THREE.Mesh(spikeGeoX,metalMat), dir=new THREE.Vector3(Math.cos(i*1.57+.4),Math.cos(i*2.1)*.5,Math.sin(i*1.57+.4)).normalize(); c.position.copy(dir); c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir); m.o.add(c); } }
  if(kind==='tangoS'||kind==='tangoM'){ const sh=new THREE.Mesh(shellGeoX,metalMat); sh.rotation.y=Math.random()*6; m.o.add(sh); }
  if(kind==='spiralM') addWraps(m,K.wraps,1.3);
  if(m.armor){ m.o.material.emissive&&m.o.material.emissive.set('#3a4a66'); addShield(m,'mini'); }   /* 방탄은 살짝 푸른 금속빛 */
  if(METXSTAT[kind]) METXSTAT[kind].spawn++; else METXSTAT[kind]={plan:0,spawn:1,drop:0};
  if(typeof METLOOK2!=='undefined'&&METLOOK2) METLOOK2.apply(m,kind);   /* MON-004 새 모양 */
  return m; }
function metXSplit(m){ if(typeof METSPLIT==='undefined') return; const into=METSPLIT.from[m.mx]; if(!into||STRESS||BENCH) return;
  const hi=(GAME.players||1)<=(METSPLIT.fewUpTo||0)?METSPLIT.n[0]:METSPLIT.n[1], n=METSPLIT.n[0]+Math.floor(Math.random()*(hi-METSPLIT.n[0]+1)),   /* 적은 인원은 최소 개수로 */ a0=Math.random()*6.28; for(let i=0;i<n;i++) metXMini(into,m,a0+i*Math.PI*2/n); }

/* ── 마지막 몰아치기 (SURGE, 디렉터 2026-12-20): from 초부터 every 초마다 2~3방향에서 동시에 ── */
let surgeT=-1e9; const SURGESTAT={waves:0,n:0};
function surgeStep(){ if(typeof SURGE==='undefined'||!SURGE.on||!GAME.on||GAME.over||STRESS||BENCH) return; const gt=SIMT-(GAME.t0||0); if(gt<SURGE.from||gt-surgeT<SURGE.every) return; surgeT=gt;
  const k=SURGE.dirs[0]+Math.floor(Math.random()*(SURGE.dirs[1]-SURGE.dirs[0]+1)), d0=Math.random()*SPAWN.dirs|0, per=SURGE.n+Math.round(Math.max(1,GAME.players||1)*SURGE.perP);
  for(let i=0;i<k;i++){ const dir=(d0+Math.round(i*SPAWN.dirs/k))%SPAWN.dirs; for(let j=0;j<per;j++) spawnMeteor(typeof kindPick==='function'?kindPick():'normal',{dir,band:SURGE.band}); SURGESTAT.n+=per; }
  SURGESTAT.waves++; }

/* ── 운석탄 (RVB): 깨질 때 지구 쪽으로 뱉음. 총알 통과, 근접 특수기(BLADEHIT)로만 깸 ── */
let BLADEHIT=0; const RVBSTAT={spit:0,cut:0,earth:0}; const rvbMat=new THREE.MeshBasicMaterial({color:'#ff5a3c'});
function metXSpit(m){ if(typeof RVB==='undefined'||!RVB.on||!GAME.on||STRESS||BENCH||m.mx==='rvb'||m.mx==='shard') return; if(SIMT-(GAME.t0||0)<RVB.from) return;
  const sp=m.mx&&METX[m.mx==='tangoB'?'tango':m.mx]?'special':(typeof METMINI!=='undefined'&&METMINI[m.mx])?'mini':m.kind; const ch=RVB.chance[sp]||0; if(Math.random()>=ch) return;
  rvbFire(m,sp==='special'?RVB.n.special:RVB.n.other); }
function rvbFire(m,want){ if(typeof RVB==='undefined'||!RVB.on||!GAME.on||STRESS||BENCH||SIMT-(GAME.t0||0)<RVB.from) return;
  const rate=(RVB.rate+RVB.rateP*Math.max(1,GAME.players||1))/60; RVBSTAT.tok=Math.min(RVB.burst,(RVBSTAT.tok??RVB.burst)+(SIMT-(RVBSTAT.tokT??SIMT))*rate); RVBSTAT.tokT=SIMT;
  let alive=0; for(const x of M) if(!x.dead&&x.mx==='rvb') alive++; const n=Math.min(RVB.cap-alive,Math.floor(RVBSTAT.tok),want); RVBSTAT.tok-=Math.max(0,n); 
  for(let i=0;i<n;i++){ const s=spawnMeteor('comet',{quiet:true}); s.mx='rvb'; s.bladeOnly=true; s.p.set(m.p.x+(Math.random()-.5)*m.r,m.p.y,m.p.z+(Math.random()-.5)*m.r); s.r=RVB.r; s.size=2; s.hp=1; s.hpMax=1; s.lv=1; s.sp=0; s.edmg=RVB.edmg; s.armor=false;
    const d=Math.hypot(s.p.x,s.p.z)||1, a=(Math.random()-.5)*.25; const nx=-s.p.x/d, nz=-s.p.z/d; s.v.set((nx*Math.cos(a)-nz*Math.sin(a))*RVB.sp,0,(nz*Math.cos(a)+nx*Math.sin(a))*RVB.sp);
    s.trail.forEach(t=>{scene.remove(t);t.material.dispose();}); s.trail.length=0; s.o.material.dispose(); s.o.material=rvbMat.clone(); s.o.scale.setScalar(RVB.r); fireOn(s,Infinity,'red'); RVBSTAT.spit++; } }   /* 빨간 점 대신 붉은 불꽃 혜성 (디렉터) */

/* ── 다층 장갑 (LAYERS): 큰 특수 운석에 겹 수만큼 얇은 고리를 보여주고, 한 겹씩 벗겨짐 ── */
const layMat=new THREE.MeshBasicMaterial({color:'#e9f2ff',transparent:true,opacity:.55,side:THREE.DoubleSide});
function soloMeteorTrial(){
  return GAME.players===1 ? (METSOLO[DIFF]??null) : null;
}
function addLayers(m,key){ if(typeof LAYERS==='undefined'||!LAYERS.on||!LAYERS[key]) return;
  const L=LAYERS[key], trial=soloMeteorTrial();
  m.layers=trial?.layers[key]??L.n??Math.max(1,Math.round((m.mass||1)*LAYERS.perMass));
  m.layGap=trial?.gap??LAYERS.gap;
  m.layHp0=L.hp*(m.lv||1)*diffX().hp; m.layHp=m.layHp0;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.15,.035,6,40),layMat); ring.rotation.x=Math.PI/2; ring.scale.setScalar(1+.12*m.layers); m.o.add(ring); m.layRing=ring; }   /* 고리 크기 = 남은 겹 수 */

/* ── 보호막 (KSHIELD): 자탄을 튕기는 막 → 깨짐(open) → 재생(regen) ── */
const shGeo=new THREE.SphereGeometry(1.32,24,16);
function addShield(m,key){ if(typeof KSHIELD==='undefined'||!KSHIELD.on) return; const C=KSHIELD, trial=soloMeteorTrial();
  const mat=new THREE.MeshBasicMaterial({color:C.color[key]||C.color.mini,transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending});
  const b=new THREE.Mesh(shGeo,mat); m.o.add(b); m.shield={o:b,base:new THREE.Color(C.color[key]||C.color.mini),thr:trial?.thr[key]??(C.thr[key]||C.thr.mini),openT:trial?.open??C.open,regenT:trial?.regen??C.regen,n:0,st:'up',t:0,fl:0,hide:C.show!==true}; if(C.show!==true) b.visible=false; if(C.show==='fire'){ m.shield.fire=true; fireOn(m,Infinity); m.fireAmp=1; } m.armor=false; }
function shieldBreak(m){ const S=m.shield; S.st='open'; S.t=SIMT+(S.openT??KSHIELD.open); S.n=0; S.o.visible=false; if(S.hide&&S.e0&&m.o.material.emissive){ m.o.material.emissive.copy(S.e0); m.o.material.emissiveIntensity=METLOOK.glow; } burst(m.p,'#ffffff',16,1.4); burst(m.p,'#'+S.base.getHexString(),10,1.1); if(typeof onShieldBreak==='function') onShieldBreak(m); }
function shieldRegen(m){ const S=m.shield; S.st='regen'; S.t=SIMT+(S.regenT??KSHIELD.regen); S.n=0; S.o.visible=!S.hide; }
/* 자탄 n발이 막에 닿음: 막혔으면 true (피해 없음). 탄(b)이 있으면 표면에서 튕겨 보냄 */
function shieldKid(m,n,b){ const S=m.shield; if(!S||S.st==='open') return false; if(m.wrapO&&metXFront(m)) return false;   /* 스파이럴 정면 */
  S.fl=1; if(S.st==='up'){ S.n+=n; if(S.n>S.thr){ shieldBreak(m); return false; } }   /* thr+1번째에 깨지고 이 탄부터 들어감 (안 튕김) */
  if(b){ let nx=b.p.x-m.p.x, nz=b.p.z-m.p.z; const d=Math.hypot(nx,nz)||1; nx/=d; nz/=d; const dot=b.v.x*nx+b.v.z*nz;
    if(dot<0){ b.v.x-=2*dot*nx; b.v.z-=2*dot*nz; } const a=(Math.random()*2-1)*KSHIELD.spread, c=Math.cos(a), s_=Math.sin(a), vx=b.v.x*c-b.v.z*s_, vz=b.v.x*s_+b.v.z*c; b.v.x=vx; b.v.z=vz;   /* 반사 + 살짝 흘림 */
    b.p.x=m.p.x+nx*(m.r*1.32+.2); b.p.z=m.p.z+nz*(m.r*1.32+.2); b.hit.add(m); }
  if((SIMT-(m.tinkT||0))>.06){ m.tinkT=SIMT; burst(b?b.p:m.p,S.hide?'#ffd27a':'#eef6ff',S.hide?3:2,.35); if(typeof onArmor==='function') onArmor(m); }   /* 튕긴 자리 불꽃 */
  return true; }
function shieldMother(m){ const S=m.shield; if(!S||S.st!=='up') return; S.n+=KSHIELD.mother; S.fl=1; if(S.n>S.thr) shieldBreak(m); }
const _white=new THREE.Color('#ffffff'), _heatC=new THREE.Color(KSHIELD.heatC||'#ff8a2a');
function shieldStep(m,dt){ const S=m.shield; if(!S) return; if(S.st==='open'&&SIMT>=S.t) shieldRegen(m); if(S.st==='regen'&&SIMT>=S.t){ S.st='up'; S.n=0; }
  S.fl=Math.max(0,S.fl-dt*6); const heat=S.st==='up'?Math.min(1,S.n/S.thr):0, k=S.st==='regen'?1-(S.t-SIMT)/(S.regenT??KSHIELD.regen):1;
  if(S.fire) m.fireAmp=S.st==='up'?1:S.st==='regen'?Math.max(.05,k):0;   /* 불꽃 = 막: 살아 있으면 활활, 깨지면 꺼짐, 재생 중 커짐 */
  if(S.hide){ const mt=m.o.material; if(mt.emissive){ if(!S.e0) S.e0=mt.emissive.clone(); mt.emissive.copy(S.e0).lerp(_heatC,Math.min(1,heat*.9+S.fl*.3)); if(!(m.flash>0)) mt.emissiveIntensity=METLOOK.glow+heat*(KSHIELD.heatI??1.2); } return; }   /* 막 없이: 맞을수록 운석이 주황으로 달아오름, 맞은 순간 번쩍 */
  S.o.scale.set(1,S.st==='regen'?Math.max(.05,k):1,1); S.o.position.y=S.st==='regen'?-1.32*(1-k):0;   /* 재생: 아래에서부터 차오름 */
  S.o.material.color.copy(S.base).lerp(_white,heat*.8); S.o.material.opacity=(S.st==='regen'?.1:.14)+heat*.3+S.fl*.25; }   /* 맞을수록 하얗게 달아오름, 맞은 순간 번쩍 */

/* ── 운석탄 막는 몸 (MON-003, 디렉터): 기술 몸체에 닿으면 사라짐. 말 몸통은 원래 운석 충돌 규칙으로 막힘, 검 3종·육각 망치는 BLADEHIT ── */
function rvbBlocked(m){ const x=m.p.x, z=m.p.z, hit=(px,pz,r)=>Math.hypot(px-x,pz-z)<r+m.r;
  if(typeof MINES!=='undefined') for(const t of MINES) if(hit(t.x,t.z,1.3)) return true;   /* 팔각·사각 터렛 몸통 */
  if(typeof ESC!=='undefined') for(const e of ESC) if(e.o&&hit(e.o.position.x,e.o.position.z,.8)) return true;   /* 오각 호위 */
  if(typeof MAG!=='undefined') for(const b of MAG) if(!b.dead&&hit(b.p.x,b.p.z,.5)) return true;   /* 팔각 자탄 회오리 */
  if(typeof HVX!=='undefined') for(const v of HVX) if(hit(v.x,v.z,1.6)) return true;   /* 하늬 회오리 중심 장치 */
  if(typeof HORB!=='undefined') for(const h of HORB) if(h.o&&hit(h.o.position.x,h.o.position.z,.7)) return true;   /* 하늬 도는 회오리탄 */
  return false; }
/* ── 무적 불꽃 (디렉터 2026-12-21: 무적일 땐 노란 불꽃을 두른 혜성처럼): 몸을 감싼 노란 빛 + 뒤로 뻗는 주황 꼬리 + 불티 ── */
const fireTailGeo=(()=>{ const g=new THREE.ConeGeometry(.8,1,16,6,true).rotateZ(Math.PI/2).translate(-.5,0,0), p=g.attributes.position, c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){ const k=Math.pow(Math.max(0,1+p.getX(i)),1.6); c[i*3]=k; c[i*3+1]=k; c[i*3+2]=k; } g.setAttribute('color',new THREE.BufferAttribute(c,3)); return g; })();   /* 머리 쪽 밝고 꼬리 끝으로 갈수록 사라짐 (더하기 섞기라 검정 = 투명) */
const fireAuraGeo=new THREE.SphereGeometry(1.25,18,12);
const FIREPAL={ gold:['#ffd34d','#ff9a2e','#fff1a8','#ffcf5a','#ff8a2a'], red:['#ff6a3a','#ff3d1f','#ffc08a','#ff7a3a','#ff3d1f'] };   /* 노란 불꽃(무적·보호막) / 붉은 불꽃(운석탄) */
function fireOn(m,dur,pal){ if(!m.fireO){ const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}, P=FIREPAL[pal||'gold'];
    const aura=new THREE.Mesh(fireAuraGeo,new THREE.MeshBasicMaterial(Object.assign({color:P[0],opacity:.5},add)));
    const tail=new THREE.Mesh(fireTailGeo,new THREE.MeshBasicMaterial(Object.assign({color:P[1],opacity:.55,side:THREE.DoubleSide,vertexColors:true},add)));
    const core=new THREE.Mesh(fireTailGeo,new THREE.MeshBasicMaterial(Object.assign({color:P[2],opacity:.7,side:THREE.DoubleSide,vertexColors:true},add))); m.firePal=P;
    const g=new THREE.Group(); g.add(aura,tail,core); scene.add(g); m.fireO={g,aura,tail,core}; }
  if(dur===Infinity){ m.fireKeep=true; } else { m.fireT2=Math.max(m.fireT2||0,SIMT+dur); m.fireD=dur; } m.fireT=m.fireKeep?Infinity:m.fireT2; m.fireL=0; }   /* Infinity = 계속 (보호막·운석탄), 아니면 dur초 (무적) */
function fireOff(m){ const F=m.fireO; if(!F) return; scene.remove(F.g); [F.aura,F.tail,F.core].forEach(x=>x.material.dispose()); m.fireO=null; m.fireT=0; m.fireT2=0; m.fireKeep=false; }
function fireStep(m,dt){ const F=m.fireO; if(!F) return; if(SIMT>=m.fireT){ fireOff(m); return; }
  const tmp=(m.fireT2||0)>SIMT, amp=tmp?1:(m.fireAmp??1); F.g.visible=amp>.02; if(!F.g.visible) return;   /* 잠깐 무적이면 항상 보임, 보호막 불꽃은 fireAmp(깨지면 0, 재생 중 점점) */
  let vx=m.v.x+m.kick.x, vz=m.v.z+m.kick.z; if(vx*vx+vz*vz<.01){ vx=-m.p.x; vz=-m.p.z; } const a=Math.atan2(vz,vx), k=(tmp?Math.min(1,(m.fireT2-SIMT)/(m.fireD||1)):.6)*amp, fl=.85+.15*Math.sin(SIMT*40+(m.phase||0))+.08*Math.random();
  F.g.position.set(m.p.x,m.p.y,m.p.z); F.g.rotation.set(0,-a,0); F.aura.scale.setScalar(m.r*(1+.08*fl)*(.6+.4*amp));
  F.tail.scale.set(m.r*(4.5+2*k)*fl,m.r*1.35,m.r*1.35); F.core.scale.set(m.r*(2.4+1*k)*fl,m.r*.7,m.r*.7);
  F.aura.material.opacity=.16+.2*k; F.tail.material.opacity=.5+.4*k; F.core.material.opacity=.6+.4*k;
  if((m.fireL+=dt)>(tmp?.06:.16)){ m.fireL=0; const c=Math.cos(a), s_=Math.sin(a), P=m.firePal||FIREPAL.gold; burst(new THREE.Vector3(m.p.x-c*m.r*1.2,m.p.y,m.p.z-s_*m.r*1.2),Math.random()<.5?P[3]:P[4],2,.4); } }   /* 불티 (계속 켜진 불꽃은 덜 자주) */
function fireOnNow(m){ return m.fireT&&SIMT<m.fireT; }
/* ── 가속 돌진 (DASH): 불꽃을 두른 동안 무적, 지구로 곧장 빠르게 ── */
function dashStart(m){ m.dashT=SIMT+DASH.t; fireOn(m,DASH.t); }
function dashEnd(m){ m.dashT=0; }
function dashOn(m){ return m.dashT&&SIMT<m.dashT; }
function dashStep(m,dt){ if(!dashOn(m)){ dashEnd(m); return false; }
  const d=Math.hypot(m.p.x,m.p.z)||1, ux=-m.p.x/d, uz=-m.p.z/d, v=m.sp*DASH.mul; m.kick.multiplyScalar(Math.max(0,1-dt*6)); m.v.set(ux*v,0,uz*v); m.p.addScaledVector(m.v,dt); m.p.addScaledVector(m.kick,dt); return true; }
/* 돌진 중엔 탄이 튕김 (피해 없음) */
function dashBlock(m,b){ if(!dashOn(m)) return false; let nx=b.p.x-m.p.x, nz=b.p.z-m.p.z; const d=Math.hypot(nx,nz)||1; nx/=d; nz/=d; const dot=b.v.x*nx+b.v.z*nz; if(dot<0){ b.v.x-=2*dot*nx; b.v.z-=2*dot*nz; } b.hit.add(m); return true; }
