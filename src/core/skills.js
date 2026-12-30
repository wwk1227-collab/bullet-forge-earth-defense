// MOV-001 (디렉터 2026-12-22): 말마다 특수기 3종 중 하나를 고름. 고른 특수기가 곧 기동 성향 (검 매우 빠름 · 방패 빠름 · 호위무사 평균 · 터렛 느림)
// 값은 data/balance.js 의 SKILLS · STANCE · OVK. 고른 것은 말별로 저장 (uju_skill)
const SKSAVE=(()=>{ let v=null; try{ v=JSON.parse(localStorage.getItem('uju_skill')||'null'); }catch(e){}
  return SKILLS.def.map((d,i)=>Array.isArray(v)&&SKILLS.list[i].includes(v[i])?v[i]:d); })();
const skillOf=(t=sel)=>SKSAVE[t]||SKILLS.def[t];
const moOf=(t=sel)=>STANCE[skillOf(t)];
/* 터렛: 하늬는 회오리(hanui.js), 나머지는 분신 포탑(traits.js) · 호위무사: 태을은 자성 고리(magnet.js), 나머지는 무사(traits2.js) */
const turClone=()=>skillOf()==='turret'&&sel!==3;
const escGuard=()=>skillOf()==='escort'&&sel!==6;
const trainOn=()=>false;   /* 12-25 22:25 디렉터: 유노 기차놀이 뺌 → 둘레 가드 4 + 강화 (아이는 실드가 더 좋대) */
/* 빠른 성향: 달리는 빠르기만큼 근접 한 대가 셈 (최고속에서 ×(1+hitK)) */
function stanceMom(){ const mo=moOf(), top=(CTRL.speedBase+mo.s*CTRL.speedPer)*CTRL.unit, v=typeof pSpd==='number'?pSpd:0; return 1+(mo.hitK||0)*Math.min(1,v/top); }
/* 오버댐: 근접으로 깨고 남은 피해를 자기 자탄으로 바깥쪽에 뿌림 */
/* 말 모양 (게이지용, 꼭짓점 0 = 앞): 오각 · 원(동그라미 그대로) · 세모 · 수리검(4갈래 별) · 별 · 네모 · 팔각 · 육각 */
function pieceShape(t){ const poly=n=>Array.from({length:n},(_,i)=>{ const a=i/n*Math.PI*2; return [Math.cos(a),Math.sin(a)]; }), star=(n,ri)=>Array.from({length:2*n},(_,i)=>{ const a=i/(2*n)*Math.PI*2, r=i%2?ri:1; return [r*Math.cos(a),r*Math.sin(a)]; });
  /* 네모 = 모서리가 앞인 마름모 (디렉터 12-24: 평면으로 보면 사각, 45° 돌린 마름모도 네모. 면이 앞인 정육면체 느낌은 둔탁) → 모든 모양이 꼭짓점이 앞 */
  return [poly(5),null,poly(3),star(4,.42),star(5,.45),poly(4),poly(8),poly(6)][t]||null; }
/* 방패(원형 검)도 말 모양 (디렉터 12-23): 테두리를 N 칸으로, 꼭짓점은 꼭 지나게 (모서리 안 깎이게). 앞 = 말이 보는 쪽 pHead. 원은 동그라미 그대로 */
function shieldPath(x,z,r,N,t=sel){ const P=pieceShape(t); if(!P) return null; const n=P.length, len=P.map((a,i)=>{ const b=P[(i+1)%n]; return Math.hypot(b[0]-a[0],b[1]-a[1]); }), L=len.reduce((a,b)=>a+b,0);
  const cnt=len.map(l=>Math.max(1,Math.floor(N*l/L))); let left=N-cnt.reduce((a,b)=>a+b,0); for(let i=0;left>0;i=(i+1)%n,left--) cnt[i]++;
  const h=typeof pHead==='number'?pHead:0, c=Math.cos(h), s=Math.sin(h), out=[];
  P.forEach((a,i)=>{ const b=P[(i+1)%n]; for(let k=0;k<cnt[i];k++){ const f=k/cnt[i], dn=t===5?1-(SHDENT[i]||0)*Math.sin(Math.PI*f):1, px=(a[0]+(b[0]-a[0])*f)*r*dn, pz=(a[1]+(b[1]-a[1])*f)*r*dn; out.push([x+px*c-pz*s,z+px*s+pz*c]); } });   /* 네모 면 휨 (SHDENT) */
  out.push(out[0].slice()); return out; }
/* 네모(유노) 방패 = 밀치기 (디렉터 12-24): 모서리가 앞인 마름모의 닿은 면 바깥쪽(대각선)으로 밀어냄 → 앞에서 받으면 좌우로 갈라짐. 지구 쪽으로 밀어 넣을 수도 있음. 큰 운석일수록 덜 밀림 */
/* 08:24 디렉터: 스프링처럼 — 면이 안으로 휘어 들어가며 운석을 hold 초 붙잡았다가, 탁 펴지며 면 바깥 대각선으로 튕김 */
const SHPEND=[], SHDENT=[0,0,0,0], SHDENTT=[9,9,9,9];
function shieldShove(m){ if(!SHOVE.on||m.dead||SHPEND.some(p=>p.m===m)) return; let rel=Math.atan2(m.p.z-PL.z,m.p.x-PL.x)-pHead; rel=((rel%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
  const q=Math.floor(rel/(Math.PI/2))%4; SHPEND.push({m,q,t:SHOVE.hold}); SHDENTT[q]=0; SHOVESTAT.n++; }
function shoveStep(dt){
  for(let i=0;i<4;i++){ SHDENTT[i]+=dt; const s=SHDENTT[i]/SHOVE.hold; SHDENT[i]=s<1?SHOVE.dent*Math.sin(s*Math.PI/2):s<2.5?SHOVE.dent*Math.cos((s-1)*Math.PI*1.25)*Math.exp(-(s-1)*2.2):0; }   /* 눌림 → 펴지며 살짝 바깥으로 넘쳤다 제자리 */
  for(let i=SHPEND.length-1;i>=0;i--){ const p=SHPEND[i], m=p.m; p.t-=dt;
    if(m.dead||sel!==5){ SHPEND.splice(i,1); continue; }
    if(p.t>0){ m.kick.set(-m.v.x*.9,0,-m.v.z*.9); continue; }   /* 붙잡힘: 거의 멈춤 */
    const a=pHead+(p.q+.5)*(Math.PI/2), sp=SHOVE.sp/Math.max(SHOVE.massMin,bladeMass(m)); m.kick.set(Math.cos(a)*sp,0,Math.sin(a)*sp); m.kickBy=player; SHPEND.splice(i,1); } }
const SHOVESTAT={n:0};
/* 원(여울) 방패 = 파동 (디렉터 12-24): 방패를 펼친 동안 gap 초마다 중심에서 동그란 파동이 퍼지며 닿는 운석에 피해만 (밀지 않음). 원 탄 카드 하나마다 파동 한 줄 더 (최대 max) */
const RWAVES=[]; let rwaveT=0; const RWSTAT={fronts:0,hits:0};
/* 12-24 디렉터: 여울 방패는 고정 원 대신 노바처럼 — 방패 선 모양(여러 겹 고리)이 가운데서 방패 반경까지 커지며 사라짐. 고정 방패 선은 숨김 (판정은 그대로) */
let NOVAGEO=null;
function novaMesh(){ if(!NOVAGEO){ NOVAGEO=[]; const n=WPNVIS.lines[1]||5; for(let k=0;k<n;k++){ const g=new THREE.RingGeometry(1-k*.014-.007,1-k*.014,96); g.rotateX(-Math.PI/2); NOVAGEO.push(g); } }
  const grp=new THREE.Group(), root=new THREE.Color(TYPES[1].c), tip=new THREE.Color(lighten(TYPES[1].c,WPNVIS.tipLight)), n=NOVAGEO.length;
  NOVAGEO.forEach((g,k)=>{ const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:root.clone().lerp(tip,1-k/(n-1||1)),transparent:true,depthWrite:false,side:THREE.DoubleSide})); m.renderOrder=6; grp.add(m); });
  if(PERF.fxShadow){ if(!NOVAGEO.sh){ NOVAGEO.sh=new THREE.RingGeometry(1-n*.014-.01,1,96); NOVAGEO.sh.rotateX(-Math.PI/2); } const sh=new THREE.Mesh(NOVAGEO.sh,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide})); sh.castShadow=true; grp.add(sh); }   /* 12-24 디렉터: 노바 그림자 — 가는 선은 그림자 맵에 안 잡혀서, 고리 띠 전체 폭의 보이지 않는 그림자용 띠 */
  grp.position.y=1.32; scene.add(grp); return grp; }
/* 12-26 11:27 디렉터: 오각(은아→아라) 방패 = 물속 장판. 말을 따라 움직이는 원 안에 들어온 운석이 느려지고(물속처럼),
   느리게 만든 만큼 방패 줄(탄)이 줄어들며, 그만큼 모이면 그 운석에게 유도탄이 나감. 부딪혀 치는 방패가 아님. */
let ARAFLD=null; const ARASTAT={slow:0,shots:0,kids:0};
function araStep(dt){
  const on=sel===0&&cycleRing()&&WPN.on&&WPN.c>0;
  if(!on){ if(ARAFLD) ARAFLD.visible=false; return; }
  /* 12-26 12:00 디렉터: 장판 = 오각 방패 모양 그대로 (방패 선과 같은 크기·방향) */
  const P=pieceShape(0), R=Math.max(.5,(WC.length||WPNCYCLE.ringR)-WPNVIS.ringSpan/2)*ARA.R, h=typeof pHead==='number'?pHead:0, ch=Math.cos(h), sh=Math.sin(h);
  if(!ARAFLD){ const g=new THREE.BufferGeometry(), v=[0,0,0]; P.forEach(q=>v.push(q[0],0,q[1])); const idx=[]; for(let i=0;i<P.length;i++) idx.push(0,1+(i+1)%P.length,1+i);
    g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.setIndex(idx);
    ARAFLD=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:TYPES[0].c,transparent:true,opacity:ARA.alpha,depthWrite:false,side:THREE.DoubleSide})); ARAFLD.renderOrder=4; scene.add(ARAFLD); }
  ARAFLD.visible=true; ARAFLD.position.set(PL.x,1.25,PL.z); ARAFLD.rotation.set(0,-h,0); ARAFLD.scale.set(R,1,R); ARAFLD.material.opacity=ARA.alpha*(.6+.4*Math.min(1,WPN.c/btMax()*2));
  const inPent=(x,z,pad)=>{ const dx=x-PL.x, dz=z-PL.z, k=1/(R+pad), lx=(dx*ch+dz*sh)*k, lz=(-dx*sh+dz*ch)*k; let ins=false; for(let i=0,j=P.length-1;i<P.length;j=i++){ const a=P[i], b=P[j]; if((a[1]>lz)!==(b[1]>lz)&&lx<(b[0]-a[0])*(lz-a[1])/(b[1]-a[1])+a[0]) ins=!ins; } return ins; };
  const res=CC.res[DIFF]??1, unit=manualUnit();
  if(ARA.dmg>0) for(const m of M){ if(m.dead||!inPent(m.p.x,m.p.z,m.r*.5)) continue; if(SIMT-(m.araDT??-9)<ARA.dmgT) continue; m.araDT=SIMT; const ow=CUR; CUR=player; const hb=HITB; HITB=null; hitMeteor(m,ARA.dmg); HITB=hb; CUR=ow; ARASTAT.dmg=(ARASTAT.dmg||0)+1; }   /* 12-30 11:48 디렉터: 장판 안 운석·운석탄(rvb)에 자탄 피해 (dmgT초마다) */
  for(const m of M){ if(WPN.c<=0) break; if(m.dead||m.bladeOnly) continue;
    if(!inPent(m.p.x,m.p.z,m.r*.5)) continue;
    const cur=slowOf(m), add=Math.min(Math.max(0,ARA.cap-cur),ARA.rate*res*dt);
    m.sl=cur+add; m.slT=SIMT;   /* 장판 안에 있는 동안은 계속 느림 (나가면 2초 뒤 풀림) */
    if(add<=0) continue;
    const spend=Math.min(WPN.c,add*unit*ARA.cost); WPN.c-=spend; if(WPN.c<1e-9) WPN.c=0; ARASTAT.slow+=add;
    m.araQ=(m.araQ||0)+spend;
    if(m.araQ>=unit*ARA.per){ const k=Math.max(1,Math.round(btVolume()*WPNCFG.kidK*m.araQ/btMax()*ARA.kidK)); m.araQ=0;
      const bb=bundles(k,bsOf(k)), ow=CUR, a0=Math.atan2(m.p.z-PL.z,m.p.x-PL.x); CUR=player;
      bb.forEach((nn,i)=>{ const a=a0+(bb.length>1?ARA.fan*(-1+2*i/(bb.length-1)):0);
        spawnBullet(0,new THREE.Vector3(PL.x,1.2,PL.z),new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,n:nn,home:true,sp:ARA.sp,life:ARA.life}); ARASTAT.kids+=nn; });
      CUR=ow; ARASTAT.shots++; } } }
function ringWaveStep(dt){
  const on=sel===1&&cycleRing()&&WPN.c>0&&Object.values(weaponStrokes).some(s=>s.group.visible);
  if(sel===1&&cycleRing()) for(const k in weaponStrokes) if(k==='1:1') weaponStrokes[k].group.children.forEach(m=>m.visible=false);   /* 여울 방패 선만 숨김. 12-24 버그 수정: 예전엔 다른 말 방패의 다 쓴 선까지 다시 켜서 멈춘 선이 잔상으로 남았음 (유노 네모) */
  if(on){ rwaveT-=dt; if(rwaveT<=0){ rwaveT=RWAVE.gap; const n=Math.min(RWAVE.max,1+GAME.gains.filter(g=>g.id===1).length), R=WPNCYCLE.ringR*RWAVE.reach;
      for(let i=0;i<n;i++) RWAVES.push({x:PL.x,z:PL.z,t:0,off:i*RWAVE.inner,R,hit:new Set(),o:null}); }   /* 12-24 디렉터: 원 카드마다 첫 고리 안쪽으로 한 줄씩 붙여 같이 퍼짐 (시간차 X) */ } else rwaveT=0;
  for(let i=RWAVES.length-1;i>=0;i--){ const w=RWAVES[i]; w.t+=dt; if(w.t<0) continue;
    w.x=PL.x; w.z=PL.z;   /* 말(방패 중심)을 따라감 */
    if(!w.o){ w.o=novaMesh(); RWSTAT.fronts++; }
    const q=Math.min(1,w.t/RWAVE.life), r=Math.max(.3,.5+w.R*Math.sqrt(q)-(w.off||0)*Math.sqrt(q));
    w.o.position.x=w.x; w.o.position.z=w.z; w.o.scale.setScalar(r); const op=q<.6?1:1-(q-.6)/.4; w.o.children.forEach(m=>{ if(m.castShadow) m.visible=op>.35; else m.material.opacity=op; });
    for(const m of M){ if(m.dead||w.hit.has(m)) continue; const d=Math.hypot(m.p.x-w.x,m.p.z-w.z); if(Math.abs(d-r)<m.r*.55+RWAVE.width){ w.hit.add(m); const ow=CUR; CUR=player; hitMeteor(m,manualUnit()*RWAVE.k); CUR=ow; RWSTAT.hits++; } }
    if(q>=1){ scene.remove(w.o); w.o.children.forEach(m=>m.material.dispose()); RWAVES.splice(i,1); } } }
/* ABL-002 여울 공놀이 (디렉터 12-24): 가드(무사)끼리 · 터렛끼리 공을 주고받으며 사이의 운석을 침. 원 탄 도탄답게, 근처(range 안)에 운석이 있으면 공이 그 운석을 맞히고 튕겨 짝에게 감 (가는 길에 닿는 운석도 맞음). 짝은 자탄 사거리(range) 안에서만. 공은 포물선 */
const BALLS={esc:null,tur:null}, BALLSTAT={pass:0,hits:0,via:0};
function ballLeg(b,P,Q){ b.sx=P.x; b.sz=P.z; b.tx=Q.x; b.tz=Q.z; b.len=Math.max(1,Math.hypot(Q.x-P.x,Q.z-P.z)); b.t=0; }
function ballStep(dt){
  const groups={esc:sel===1&&skillOf()==='escort'?ESC:null, tur:sel===1&&turClone()?CLONES:null};
  for(const k of ['esc','tur']){ const U=(groups[k]||[]).filter(u=>u&&u.o&&!u.dead), b=BALLS[k];
    if(U.length<2){ if(b){ scene.remove(b.o); BALLS[k]=null; } continue; }
    if(!b){ const o=new THREE.Mesh(new THREE.SphereGeometry(BALL.r,12,8),new THREE.MeshBasicMaterial({color:TYPES[1].c})); o.castShadow=PERF.fxShadow; scene.add(o);
      const a=U[0]; o.position.copy(a.o.position); BALLS[k]={o,from:a,to:null,via:null,leg:0,t:1,len:1,sx:0,sz:0,tx:0,tz:0,hit:new Set()}; continue; }
    if(!b.to||!U.includes(b.to)){
      const at=U.includes(b.from)?b.from:U[0], P=at.o.position; let best=null, bd=1e9;
      for(const u of U){ if(u===at) continue; const d=Math.hypot(u.o.position.x-P.x,u.o.position.z-P.z); if(d>.5&&d<=BALL.range&&d<bd){ bd=d; best=u; } }
      if(!best){ b.o.position.set(P.x,1.6,P.z); b.from=at; continue; }
      /* 들르는 운석: 공 가진 유닛에서 range 안, 받을 짝에서도 range 안인 가장 가까운 운석 */
      const VR=k==='tur'?Math.max(BALL.range,CHG.turR):BALL.range;   /* 터렛은 자기 사격 거리까지 운석을 들름 */
      let via=null, vd=VR; const Q=best.o.position;
      for(const m of M){ if(m.dead||m.bladeOnly) continue; const d1=Math.hypot(m.p.x-P.x,m.p.z-P.z)-m.r; if(d1<vd&&Math.hypot(m.p.x-Q.x,m.p.z-Q.z)-m.r<VR){ vd=d1; via=m; } }
      b.from=at; b.to=best; b.via=via; b.leg=via?0:1; b.hit.clear(); BALLSTAT.pass++; if(via) BALLSTAT.via++;
      ballLeg(b,P,via?via.p:Q); }
    if(b.leg===0){ if(b.via.dead){ b.leg=1; ballLeg(b,b.o.position,b.to.o.position); } else { b.tx=b.via.p.x; b.tz=b.via.p.z; } }   /* 움직이는 운석을 따라감 */
    else { b.tx=b.to.o.position.x; b.tz=b.to.o.position.z; }
    b.t+=dt*BALL.sp/b.len; const q=Math.min(1,b.t), x=b.sx+(b.tx-b.sx)*q, z=b.sz+(b.tz-b.sz)*q;
    b.o.position.set(x,1.2+Math.sin(Math.PI*q)*BALL.arc*Math.min(1,b.len/8),z);
    for(const m of M){ if(m.dead||b.hit.has(m)) continue; if(Math.hypot(m.p.x-x,m.p.z-z)<m.r+BALL.r+BALL.pad){ b.hit.add(m); const ow=CUR; CUR=player; hitMeteor(m,Math.max(1,manualUnit()*BALL.k)); CUR=ow; burst(new THREE.Vector3(x,1.2,z),TYPES[1].c,5,.5); BALLSTAT.hits++;
        if(b.leg===0&&m===b.via){ b.leg=1; ballLeg(b,b.o.position,b.to.o.position); } } }
    if(q>=1){ if(b.leg===0){ b.leg=1; ballLeg(b,b.o.position,b.to.o.position); } else { b.from=b.to; b.to=null; } } } }
const OVKSTAT={n:0,hits:0};
/* 자기 탄 성질 (근접 자탄과 같게): 세모 관통 · 원 튕김 · 육각 폭발 */
const kidOpt=(t,o)=>Object.assign(o,{kp:t===2?WPNKID.pierce:0,kb:t===1?WPNKID.bounce:0,boom:t===7});
function ovkSpray(m,over){ const k=Math.min(OVK.max,Math.round(over*OVK.k)); if(k<1) return; OVKSTAT.n+=k; OVKSTAT.hits++;
  const bb=bundles(k,bsOf(k)), a0=Math.atan2(m.p.z-PL.z,m.p.x-PL.x), from=new THREE.Vector3(m.p.x,1.2,m.p.z), ow=CUR; CUR=player;
  bb.forEach((nn,j)=>{ const a=a0+(j-(bb.length-1)/2)*OVK.fan; spawnBullet(sel,from,new THREE.Vector3(Math.cos(a),0,Math.sin(a)),kidOpt(sel,{kid:true,noJit:true,n:nn,sp:WPNCFG.kidSp,life:WPNCFG.kidLife})); });
  CUR=ow; }
function setSkill(k,t=sel){ if(!SKILLS.list[t].includes(k)) return; SKSAVE[t]=k; try{ localStorage.setItem('uju_skill',JSON.stringify(SKSAVE)); }catch(e){} }   /* 고르기 화면(hud.js selDraw)의 special 줄에서 바꿈 */
/* ABL-002 2단계 윤슬 반짝이 (취약) — 디렉터 12-24 08:37~08:39, 14:02
   윤슬(별)에게 맞을 때마다 반짝이 가루가 묻음: 1% × √(윤슬 모탄 자탄 수) 씩 쌓임, 상한 30%. 그 운석은 누구한테 맞든 피해 +반짝이%.
   특수 운석은 껍질 약화: 자탄방탄 깨지는 자탄 수·장갑 겹 피해가 같은 비율로 쉬워짐. 안 맞히면 hold 초 뒤부터 서서히 털림. 자탄은 안 묻힘 (너무 빨리 쌓여서).
   검 = 넘친 부스터 탄이 검 끝 지나간 길목마다 파편 지뢰로 남음 → 운석이 밟으면 반짝이 가루 + 별 파편 (12-24 18:36 디렉터: 검 끝 반짝이는 눈 아파 뺌). 가드·터렛 = 서로 별자리 선으로 이어지고 선에 닿으면 묻힘 */
const VULSTAT={add:0,trail:0,line:0};
function vulOf(m){ if(!m.vul) return 0; const v=m.vul-VUL.decay*Math.max(0,SIMT-m.vulT-VUL.hold); return v>0?v:0; }
function vulAmt(){ return VUL.k*Math.sqrt(Math.max(1,player.userData.kn||1)); }
function vulAdd(m,amt=vulAmt()){ if(!m||m.dead) return; m.vul=Math.min(VUL.cap,vulOf(m)+amt); m.vulT=SIMT; VULSTAT.add++; }
function vulTick(m,key){ const k='vt'+key; if((m[k]||0)>SIMT) return false; m[k]=SIMT+VUL.tick; return true; }   /* 계속 닿아 있으면 tick 초마다 한 번 */
/* 반짝이 그림: 점 하나로 몰아서 (운석마다 따로 안 만듦). 진할수록 점이 많고 큼 */
let VSPARK=null;
function vsparkInit(){ const N=VUL.sparkMax, g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3)); g.setDrawRange(0,0);
  const cv=document.createElement('canvas'); cv.width=cv.height=64; const cx=cv.getContext('2d'), gr=cx.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.45,'rgba(255,255,255,.85)'); gr.addColorStop(1,'rgba(255,255,255,0)');
  cx.fillStyle=gr; cx.beginPath(); for(let i=0;i<8;i++){ const a=i/8*Math.PI*2-Math.PI/2, r=i%2?11:32; cx.lineTo(32+r*Math.cos(a),32+r*Math.sin(a)); } cx.closePath(); cx.fill();   /* 네 갈래 반짝 별 */
  const mat=new THREE.PointsMaterial({map:new THREE.CanvasTexture(cv),color:lighten(TYPES[4].c,.75),size:VUL.sparkSize,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending});
  VSPARK=new THREE.Points(g,mat); VSPARK.frustumCulled=false; VSPARK.renderOrder=7; scene.add(VSPARK); }
/* 별자리 선: 가는 띠를 한 메시로 */
let VLINE=null;
function vlineInit(){ const N=VUL.lineMax, g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*4*3),3)); const idx=[]; for(let i=0;i<N;i++){ const a=i*4; idx.push(a,a+1,a+2,a+1,a+3,a+2); } g.setIndex(idx); g.setDrawRange(0,0);
  VLINE=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:lighten(TYPES[4].c,.35),transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide})); VLINE.frustumCulled=false; VLINE.renderOrder=6; VLINE.castShadow=PERF.fxShadow; scene.add(VLINE); }
function segD(px,pz,ax,az,bx,bz){ const dx=bx-ax, dz=bz-az, L=dx*dx+dz*dz; let t=L>0?((px-ax)*dx+(pz-az)*dz)/L:0; t=t<0?0:t>1?1:t; return Math.hypot(px-ax-dx*t,pz-az-dz*t); }
/* 별자리: 가까운 것끼리 잇는 최소 연결 (range 안만) */
function starEdges(U,R=VUL.lineR){ const n=U.length, E=[]; if(n<2) return E; const inT=[true], best=new Array(n).fill(1e9), from=new Array(n).fill(0);
  for(let i=1;i<n;i++){ inT[i]=false; best[i]=Math.hypot(U[i].o.position.x-U[0].o.position.x,U[i].o.position.z-U[0].o.position.z); }
  for(let s=1;s<n;s++){ let j=-1; for(let i=0;i<n;i++) if(!inT[i]&&(j<0||best[i]<best[j])) j=i; if(j<0) break; inT[j]=true; if(best[j]<=R) E.push([U[from[j]],U[j]]);
    for(let i=0;i<n;i++) if(!inT[i]){ const d=Math.hypot(U[i].o.position.x-U[j].o.position.x,U[i].o.position.z-U[j].o.position.z); if(d<best[i]){ best[i]=d; from[i]=j; } } }
  return E; }
function sparkleStep(dt){
  if(!VSPARK) vsparkInit(); if(!VLINE) vlineInit();
  starMineStep(dt);
  /* 별자리 선: 윤슬 가드끼리 · 터렛끼리 */
  const E=[]; if(sel===4){
    if(skillOf()==='escort'){ const U=ESC.filter(u=>u&&u.o&&!u.dead); if(U.length) for(const m of M) if(!m.dead&&(m.anchorT||0)>SIMT) U.push({o:{position:m.p},anchor:m});   /* 앵커 꽂힌 운석도 별자리 점 */
      E.push(...starEdges(U)); }
    if(turClone()) E.push(...starEdges(CLONES.filter(u=>u&&u.o&&!u.dead)));
    if(SMINES.length>1) E.push(...starEdges(SMINES)); }   /* 파편 지뢰끼리도 이어짐 */
  const nv=E.length; if(sel===2&&SMINES.length>1) E.push(...starEdges(SMINES.filter(q=>!q.g)));
  if(sel===2&&turClone()) E.push(...starEdges(CLONES.filter(u=>u&&u.o&&!u.dead&&u!==curClone),SIA.turLink));   /* 시아 터렛 링크 (탄 지원 길) */   /* 시아 관통 지뢰끼리 링크 (반짝이 없음, 그림만) */
  const lp=VLINE.geometry.attributes.position, ne=Math.min(E.length,VUL.lineMax), w=VUL.lineW;
  for(let i=0;i<ne;i++){ const a=E[i][0].o.position, b=E[i][1].o.position, dx=b.x-a.x, dz=b.z-a.z, L=Math.hypot(dx,dz)||1, nx=-dz/L*w, nz=dx/L*w, y=1.32;
    lp.setXYZ(i*4,a.x+nx,y,a.z+nz); lp.setXYZ(i*4+1,a.x-nx,y,a.z-nz); lp.setXYZ(i*4+2,b.x+nx,y,b.z+nz); lp.setXYZ(i*4+3,b.x-nx,y,b.z-nz);
    if(i<nv) for(const m of M){ if(m.dead||m.bladeOnly) continue; if(segD(m.p.x,m.p.z,a.x,a.z,b.x,b.z)<m.r+VUL.lineHit&&vulTick(m,'ln')){ vulAdd(m); VULSTAT.line++; } } }
  lp.needsUpdate=true; VLINE.geometry.setDrawRange(0,ne*6); VLINE.visible=ne>0; VLINE.castShadow=PERF.fxShadow; VLINE.material.opacity=.7+.2*Math.sin(SIMT*6); VLINE.material.color.set(lighten(TYPES[sel===2?2:4].c,.35));
  /* 반짝이 점: 묻은 운석 + 검 트레일 */
  const sp=VSPARK.geometry.attributes.position; let n=0; const put=(x,y,z)=>{ if(n<VUL.sparkMax){ sp.setXYZ(n,x,y,z); n++; } };
  for(const m of M){ if(m.dead) continue; const v=vulOf(m); if(v<=0) continue; const c=2+Math.round(VUL.spark*v/VUL.cap), r=m.r*1.12, y0=m.o?m.o.position.y:1.2;
    for(let i=0;i<c;i++){ if(Math.random()<.35) continue; const u=Math.random()*.9+.1, a=Math.random()*Math.PI*2, s=Math.sqrt(1-u*u); put(m.p.x+r*s*Math.cos(a),y0+r*u,m.p.z+r*s*Math.sin(a));   /* 위쪽 반구만 (아래는 운석에 가려 안 보임) */ } }
  sp.needsUpdate=true; VSPARK.geometry.setDrawRange(0,n); VSPARK.visible=n>0; }
/* 윤슬 파편 지뢰 (12-24 18:36 디렉터): 시아 검처럼 넘친 부스터 탄(검이 가득 찬 뒤 더 들어온 탄)을 모아, 검 끝이 지나가는 길목마다 지뢰로 떨굼.
   운석이 닿으면 터지며 둘레(R)에 반짝이 + 별 파편 자탄 (모은 탄 × kidK) */
const SMINES=[]; let smAcc=0; const SMSTAT={drop:0,pop:0};
function starMineFeed(over){ if((sel!==4&&sel!==2)||typeof cycleSword!=='function'||!cycleSword()) return; smAcc=Math.min(smAcc+over,manualUnit()*STARMINE.per*3);
  const tip=typeof SWTR!=='undefined'&&SWTR[0]; if(!tip) return; const need=manualUnit()*STARMINE.per;
  while(smAcc>=need&&SMINES.length<STARMINE.max){ const last=SMINES[SMINES.length-1]; if(last&&Math.hypot(last.x-tip.x,last.z-tip.z)<STARMINE.gap) break;
    smAcc-=need; const o=mesh(GEO[sel],MAT[sel],PERF.fxShadow);   /* 자탄을 뭉친 모탄 모양 (윤슬 별 · 시아 세모) */ o.scale.setScalar(STARMINE.size); o.position.set(tip.x,1.2,tip.z); scene.add(o);
    SMINES.push({o,t:sel,x:tip.x,z:tip.z,ammo:need,life:STARMINE.life}); SMSTAT.drop++; } }
function starMinePop(q){ const P=new THREE.Vector3(q.x,1.2,q.z); burst(P,lighten(TYPES[4].c,.5),12,1); SMSTAT.pop++;
  for(const m of M){ if(m.dead||m.bladeOnly) continue; if(Math.hypot(m.p.x-q.x,m.p.z-q.z)<STARMINE.R+m.r) vulAdd(m); }
  const k=Math.max(1,Math.round(q.ammo*STARMINE.kidK)), bb=bundles(k,bsOf(k)), ow=CUR; CUR=player;
  bb.forEach((nn,j)=>{ const a=j/bb.length*Math.PI*2+Math.random()*.5; spawnBullet(4,P,new THREE.Vector3(Math.cos(a),0,Math.sin(a)),kidOpt(4,{kid:true,noJit:true,n:nn,sp:WPNCFG.kidSp,life:WPNCFG.kidLife})); });
  CUR=ow; }
function starMineStep(dt){ for(let i=SMINES.length-1;i>=0;i--){ const q=SMINES[i]; if(!SMINES.includes(q)) continue; q.o.rotation.y+=dt*3; q.o.position.y=1.2+Math.sin(SIMT*4+i)*.12;
    if(q.t===2){ siaMineStep(q,dt); continue; } q.life-=dt;
    let hit=false; for(const m of M){ if(m.dead||m.bladeOnly) continue; if(Math.hypot(m.p.x-q.x,m.p.z-q.z)<m.r+STARMINE.touch){ hit=true; break; } }
    if(hit) starMinePop(q); if(hit||q.life<=0||!GAME.on){ scene.remove(q.o); SMINES.splice(i,1); } else if(q.life<1) q.o.scale.setScalar(STARMINE.size*Math.max(.05,q.life)); } }
/* ABL-002 4단계 시아 (세모 · 관통 / 왜곡) — 디렉터 12-24 14:02~14:08
   와류 띠: 검기·가드·터렛이 지나간 줄이 SIA.band 초 동안 띠로 남고, 닿은 누구 자탄이든 띠 방향으로 휘어 길을 따라감.
   검: 검이 가득 찬 뒤 넘친 부스터탄만 칼끝에 모임(세모 창) → 부스터를 놓았다가 한 번 더 누르면 일직선 관통 검기 발사 (길이 와류 띠).
   가드: 박치기 대신 꿰뚫고 지나갔다가 되돌아옴 (지나간 길이 와류 띠). 터렛: 느리지만 길게 쏨 (쏜 줄이 와류 띠). */
/* 12-25 00:18 디렉터: 와류 띠는 곧은 줄이 아니라 탄·가드가 실제로 지나간 길(휘면 휜 대로)을 따라 깔림. 모양은 '<' 결 + 양옆 세로선 (옛 하늬 통로처럼).
   띠 = 점 줄 (지나간 자리마다 점, 점마다 태어난 시각) → 점은 SIA.band 초 뒤 사라짐. 닿은 자탄은 그 마디 방향으로 휨 */
const BANDS=[], SIASTAT={spear:0,spearHits:0,bands:0,bent:0};
/* 12-25 00:57 디렉터: 구름 대신 비행기 날개 끝 트레일 두 줄 — 좌우 날개 끝에서 시작해 점점 좌우로 벌어지며 사라짐. 두 줄 사이가 와류 (닿은 자탄·운석이 그 방향으로) */
function bandNew(w=SIA.bandW){ const N=SIA.bandPts, g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*4*3),3)); g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(N*4*3),3));
  const idx=[]; for(let i=0;i<N-1;i++){ const a=i*4, b=a+4; idx.push(a,a+1,b,a+1,b+1,b, a+2,a+3,b+2,a+3,b+3,b+2); } g.setIndex(idx); g.setDrawRange(0,0);   /* 점마다 왼줄 2 + 오른줄 2 */
  const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:lighten(TYPES[2].c,.45),vertexColors:true,transparent:true,opacity:.95,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
  o.frustumCulled=false; o.renderOrder=5; scene.add(o);
  const q={pts:[],w,o,done:false,src:null,t0:SIMT}; BANDS.push(q); SIASTAT.bands++;
  while(BANDS.length>SIA.bandMax){ const r=BANDS.shift(); scene.remove(r.o); r.o.geometry.dispose(); r.o.material.dispose(); } return q; }
function bandPush(q,x,z){ if(!q||q.done) return; const L=q.pts[q.pts.length-1]; if(L&&Math.hypot(x-L.x,z-L.z)<SIA.bandStep) return; q.pts.push({x,z,t:SIMT}); if(q.pts.length>SIA.bandPts) q.pts.shift(); }
function bandDraw(q){ const P=q.pts, n=P.length, pos=q.o.geometry.attributes.position, col=q.o.geometry.attributes.color, lw=SIA.lineW;
  for(let i=0;i<n;i++){ const age=SIMT-P[i].t, w=q.w*(1+age*SIA.spread), a=P[Math.max(0,i-1)], b=P[Math.min(n-1,i+1)], dx=b.x-a.x, dz=b.z-a.z, L=Math.hypot(dx,dz)||1, nx=-dz/L, nz=dx/L, x=P[i].x, z=P[i].z;
    pos.setXYZ(i*4,x+nx*(w+lw),.7,z+nz*(w+lw)); pos.setXYZ(i*4+1,x+nx*(w-lw),.7,z+nz*(w-lw));   /* 왼 날개 끝 줄 */
    pos.setXYZ(i*4+2,x-nx*(w-lw),.7,z-nz*(w-lw)); pos.setXYZ(i*4+3,x-nx*(w+lw),.7,z-nz*(w+lw));   /* 오른 날개 끝 줄 */
    const f=Math.max(0,1-age/(q.life||SIA.band))*Math.min(1,age/.05); for(let k=0;k<4;k++) col.setXYZ(i*4+k,f,f,f); }   /* 벌어질수록 사라짐 */
  pos.needsUpdate=col.needsUpdate=true; q.o.geometry.setDrawRange(0,Math.max(0,n-1)*12); }
function bandStep(dt){
  for(let i=BANDS.length-1;i>=0;i--){ const q=BANDS[i];
    if(q.src){ if(q.src.dead){ q.src=null; q.done=true; } else bandPush(q,q.src.p.x,q.src.p.z); }   /* 탄 따라 그림 */
    while(q.pts.length&&SIMT-q.pts[0].t>(q.life||SIA.band)) q.pts.shift();
    if(!q.pts.length&&(q.done||SIMT-q.t0>(q.life||SIA.band)*4)){   /* 12-26 22:27 디렉터: 타이틀에서도 날개 두 줄 그림 (예전엔 게임 아니면 바로 지움) */ scene.remove(q.o); q.o.geometry.dispose(); q.o.material.dispose(); BANDS.splice(i,1); continue; }
    bandDraw(q); }
  if(!BANDS.length||!GAME.on) return;   /* 운석 휘게 하는 건 게임 중만 */
  for(const q of BANDS){ let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9; for(const p of q.pts){ if(p.x<x0)x0=p.x; if(p.x>x1)x1=p.x; if(p.z<z0)z0=p.z; if(p.z>z1)z1=p.z; } const W=q.w*(1+(q.life||SIA.band)*SIA.spread); q.bb=[x0-W,z0-W,x1+W,z1+W]; }
  /* 12-25 00:45 디렉터: 비행운을 따라 운석의 진행 방향이 바뀜 (닿은 마디 방향으로 밀림, 무거울수록 덜) */
  for(const m of M){ if(m.dead||m.bladeOnly||!m.kick||String(m.mx||'').startsWith('drill')) continue;
    for(const q of BANDS){ const bb=q.bb; if(q.pts.length<2||m.p.x<bb[0]-m.r||m.p.x>bb[2]+m.r||m.p.z<bb[1]-m.r||m.p.z>bb[3]+m.r) continue; let hit=null;
      for(let i=1;i<q.pts.length;i++){ const a=q.pts[i-1], c=q.pts[i], age=SIMT-c.t; if(age<.08) continue; if(segD(m.p.x,m.p.z,a.x,a.z,c.x,c.z)<q.w*(1+age*SIA.spread)+m.r*.5){ hit=[c.x-a.x,c.z-a.z]; break; } }
      if(!hit) continue; const hl=Math.hypot(hit[0],hit[1])||1, k=SIA.metPush*dt/Math.max(.5,m.mass||1); m.kick.x+=hit[0]/hl*k; m.kick.z+=hit[1]/hl*k; if(!m.bentT||m.bentT<SIMT){ m.bentT=SIMT+1; SIASTAT.metBent=(SIASTAT.metBent||0)+1; } break; } }
  for(const b of B){ if(!b.kid||!b.v) continue; const px=b.p.x, pz=b.p.z;
    for(const q of BANDS){ const bb=q.bb; if(q.pts.length<2||px<bb[0]||px>bb[2]||pz<bb[1]||pz>bb[3]) continue; let hit=null;
      for(let i=1;i<q.pts.length;i++){ const a=q.pts[i-1], c=q.pts[i]; if(segD(px,pz,a.x,a.z,c.x,c.z)<q.w*(1+(SIMT-c.t)*SIA.spread)){ hit=[c.x-a.x,c.z-a.z]; break; } }
      if(!hit) continue; const hl=Math.hypot(hit[0],hit[1])||1, ux=hit[0]/hl, uz=hit[1]/hl;
      const sp=Math.hypot(b.v.x,b.v.z)||1, k=Math.min(1,SIA.bend*dt), vx=b.v.x/sp+(ux-b.v.x/sp)*k, vz=b.v.z/sp+(uz-b.v.z/sp)*k, n=Math.hypot(vx,vz)||1;   /* 그 마디 방향으로 휨 (빠르기 그대로) */
      b.v.x=vx/n*sp; b.v.z=vz/n*sp; if(!b.bent){ b.bent=1; SIASTAT.bent++; } break; } } }
/* 시아 관통 지뢰 (12-24 20:49 디렉터: 검기 발사는 생소하고 조작이 어려워 → 별이(윤슬)처럼). 넘친 부스터탄이 검 끝 길목마다 세모 관통 지뢰로 남고 서로 링크.
   지뢰 근처(touch)에 운석이 오면 그 지뢰가 링크된 지뢰를 전부 끌어모아 합쳐 그 운석 쪽으로 관통 검기 발사 (꿰뚫은 운석마다 피해, 끝에서 관통 자탄, 길 = 와류 띠) */
const SPEARS=[];
function siaComp(q){ const U=SMINES.filter(o=>o.t===2&&!o.g), E=starEdges(U), seen=new Set([q]), st=[q];
  while(st.length){ const a=st.pop(); for(const [x,y] of E){ const o=x===a?y:y===a?x:null; if(o&&!seen.has(o)){ seen.add(o); st.push(o); } } } return [...seen]; }
function siaMineStep(q,dt){
  if(q.g){ if(q.g!==q){ const L=q.g, dx=L.x-q.x, dz=L.z-q.z, d=Math.hypot(dx,dz), st=Math.min(d,SIA.gatherSp*dt); if(d>.01){ q.x+=dx/d*st; q.z+=dz/d*st; } q.o.position.x=q.x; q.o.position.z=q.z; if(!SMINES.includes(L)){ scene.remove(q.o); SMINES.splice(SMINES.indexOf(q),1); } return; }
    q.gT-=dt; const grp=SMINES.filter(o=>o.g===q), all=grp.every(o=>o===q||Math.hypot(o.x-q.x,o.z-q.z)<.8);
    if(all||q.gT<=0||!GAME.on){ const amt=grp.reduce((a,o)=>a+o.ammo,0); if(GAME.on) siaVolley(q.x,q.z,q.tg,amt,grp.length); for(const o of grp){ scene.remove(o.o); SMINES.splice(SMINES.indexOf(o),1); } }
    else q.o.scale.setScalar(STARMINE.size*(1+.35*Math.sqrt(grp.filter(o=>Math.hypot(o.x-q.x,o.z-q.z)<.8).length-1)));   /* 합쳐질수록 커짐 */
    return; }
  q.life-=dt; let tg=null, bd=1e9; for(const m of M){ if(m.dead||m.bladeOnly) continue; const d=Math.hypot(m.p.x-q.x,m.p.z-q.z)-m.r; if(d<STARMINE.touch&&d<bd){ bd=d; tg=m; } }
  if(tg){ const grp=siaComp(q); for(const o of grp) o.g=q; q.tg=tg; q.gT=SIA.gatherT; SMSTAT.pop++; burst(new THREE.Vector3(q.x,1.2,q.z),TYPES[2].c,8,.6); return; }
  if(q.life<=0||!GAME.on){ scene.remove(q.o); SMINES.splice(SMINES.indexOf(q),1); } else if(q.life<1) q.o.scale.setScalar(STARMINE.size*Math.max(.05,q.life)); }
function siaVolley(x,z,tg,amt,n){ let ux=1, uz=0; const m=tg&&!tg.dead?tg:nearest(new THREE.Vector3(x,0,z),SIA.spearL,null); if(m){ const dx=m.p.x-x, dz=m.p.z-z, d=Math.hypot(dx,dz)||1; ux=dx/d; uz=dz/d; }
  const o=mesh(GEO[2],MAT[2],PERF.fxShadow); o.scale.set(1+Math.sqrt(n)*.8,1,.8); o.position.set(x,1.2,z); o.rotation.y=-Math.atan2(uz,ux)+Math.PI/2; scene.add(o);
  const q={x,z,ux,uz,d:0,amt,hit:new Set(),o}; q.band=bandNew(SIA.bandW*(1+SIA.bandPer*(n-1))); bandPush(q.band,x,z); SPEARS.push(q); burst(new THREE.Vector3(x,1.2,z),TYPES[2].c,12,1); SIASTAT.spear++; }   /* 20:52 디렉터: 합친 지뢰 수만큼 와류 띠 넓어짐 */
function siaStep(dt){
  for(let i=SPEARS.length-1;i>=0;i--){ const q=SPEARS[i], st=SIA.spearSp*dt, x0=q.x, z0=q.z; q.x+=q.ux*st; q.z+=q.uz*st; q.d+=st; q.o.position.set(q.x,1.2,q.z); bandPush(q.band,q.x,q.z);
    for(const m of M){ if(m.dead||q.hit.has(m)) continue; if(segD(m.p.x,m.p.z,x0,z0,q.x,q.z)<m.r+SIA.spearW){ q.hit.add(m); const ow=CUR; CUR=player; hitMeteor(m,Math.max(1,q.amt*SIA.dmgK)); CUR=ow; burst(m.p,TYPES[2].c,6,.7); SIASTAT.spearHits++; } }
    if(q.d>=SIA.spearL||!GAME.on){ const k=Math.round(q.amt*SIA.kidK);   /* 끝에서 남은 몫은 관통 자탄으로 앞으로 */
      if(k>0&&GAME.on){ const bb=bundles(k,bsOf(k)), from=new THREE.Vector3(q.x,1.2,q.z), ow=CUR; CUR=player; bb.forEach((nn,j)=>{ const a=(j-(bb.length-1)/2)*.12; spawnBullet(2,from,rotY(new THREE.Vector3(q.ux,0,q.uz),a),kidOpt(2,{kid:true,noJit:true,n:nn,sp:WPNCFG.kidSp,life:WPNCFG.kidLife})); }); CUR=ow; }
      if(q.band) q.band.done=true; scene.remove(q.o); SPEARS.splice(i,1); } }
  bandStep(dt); }
/* 시아 터렛 탄 지원: 쏘는 터렛과 링크(turLink 안 최소 연결)로 이어진 터렛 중, 지금 겨눌 운석이 없는(쉬는) 터렛이 한 발 값 × turShare 씩 탄을 보내 줌 */
const SIASUP={n:0,amt:0};
function siaSupport(c,cost){ const U=CLONES.filter(u=>u&&u.o&&!u.dead&&u!==curClone), E=starEdges(U,SIA.turLink), seen=new Set([c]), st=[c];
  while(st.length){ const a=st.pop(); for(const [x,y] of E){ const o=x===a?y:y===a?x:null; if(o&&!seen.has(o)){ seen.add(o); st.push(o); } } }
  let sum=0; for(const d of seen){ if(d===c) continue; if(nearest(d.o.position,CHG.turR*SIA.turRgK,null)) continue; const give=Math.min(cost*SIA.turShare,d.c-CHG.cloneLow*btMax()); if(give<=0) continue;
    d.c-=give; sum+=give; burst(d.o.position,TYPES[2].c,4,.4); }
  if(sum>0){ SIASUP.n++; SIASUP.amt+=sum; } return sum; }
/* ABL-002 5단계 태을 (팔각 · 집속 / 자력) — 디렉터 12-24 14:02, 21:04 (자력 칼 = 가득 차면 자동 발사, 자성 띠 큰 운석 = 부스터 한 번 더 누르면 발사)
   검 = 자력 칼: 부스터 중 근처 놀고 있는 내 자탄을 검 끝으로 끌어와 모으고(운석도 검 끝 쪽으로 살살), 다 차면(swFull) 가까운 운석 쪽으로 자탄 덩이를 쏴서 터지며 사방으로.
   가드 = 자성 띠 (기존 자성 고리에 더함): 부스터 중 주변 운석도 끌려와 띠 밖에서 멈춤, 띠에 닿은 운석은 갈려 부서짐. 큰 운석(bigR 이상)은 부스터를 놓았다 한 번 더 누르면 바깥으로 날려 버림.
   터렛 = 자성 포탑: 근처 놀고 있는 내 자탄을 빨아들여 탄으로 쓰고, 주변 운석을 끌어당겨 쏨 */
const TAESTAT={swAbs:0,swShot:0,grind:0,fling:0,turAbs:0}; const TBOMBS=[]; let taeAcc=0, taePrev=false, taeOrb=null, taeArmed=false;
const kidIdle=b=>b&&!b.dead&&b.kid&&b.owner===player&&!b.mag&&!b.stuck&&((b.hover&&!b.dashed)||b.v.length()<MAGCFG.idleV);
function pullMet(m,x,z,sp,stop,dt){ const dx=x-m.p.x, dz=z-m.p.z, d=Math.hypot(dx,dz); if(d<=stop+m.r) return d; const st=Math.min(d-stop-m.r,sp/Math.max(.5,m.mass||1)*dt); m.p.x+=dx/d*st; m.p.z+=dz/d*st; return d; }
/* 23:42 디렉터: 끌려오는 게 잘 안 보임 (이동 중 끊김) → 한 번 잡힌 운석은 hold 초 동안 계속 끌림 + 끌리는 운석마다 자력선 */
let TLINE=null; const TPAIRS=[];
function tlineDraw(){ if(!TLINE){ const N=TAE.lineMax, g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*4*3),3)); const idx=[]; for(let i=0;i<N;i++){ const a=i*4; idx.push(a,a+1,a+2,a+1,a+3,a+2); } g.setIndex(idx);
    TLINE=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:lighten(TYPES[6].c,.4),transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})); TLINE.frustumCulled=false; TLINE.renderOrder=6; scene.add(TLINE); }
  const a=TLINE.geometry.attributes.position, n=Math.min(TPAIRS.length,TAE.lineMax), w=TAE.lineW;   /* 자력선: 가는 띠 (선 하나는 폰에서 너무 가늘어서) */
  for(let i=0;i<n;i++){ const [x0,z0,m]=TPAIRS[i], dx=m.p.x-x0, dz=m.p.z-z0, L=Math.hypot(dx,dz)||1, nx=-dz/L*w, nz=dx/L*w;
    a.setXYZ(i*4,x0+nx,1.3,z0+nz); a.setXYZ(i*4+1,x0-nx,1.3,z0-nz); a.setXYZ(i*4+2,m.p.x+nx,1.3,m.p.z+nz); a.setXYZ(i*4+3,m.p.x-nx,1.3,m.p.z-nz); }
  a.needsUpdate=true; TLINE.geometry.setDrawRange(0,n*6); TLINE.visible=n>0; TLINE.material.opacity=.5+.3*Math.sin(SIMT*18); TPAIRS.length=0; }
function magHold(m,key,x,z,sp,stop,dt){ m[key]=SIMT+TAE.hold; pullMet(m,x,z,sp,stop,dt); TPAIRS.push([x,z,m]); }
function taeStep(dt){
  const on=sel===6, boost=typeof BOOSTVIS!=='undefined'&&BOOSTVIS;
  /* 자력 칼 */
  const sword=on&&typeof cycleSword==='function'&&cycleSword(), tip=sword&&typeof SWTR!=='undefined'&&SWTR[0];
  if(!sword) taeAcc=0;
  if(taeAcc>0&&!boostKey) taeArmed=true;   /* 놓았다가 */
  const fire=sword&&taeArmed&&boostKey&&!taePrev&&taeAcc>=TAE.swMin;   /* 21:52 디렉터: 다시 부스터 누를 때 발사 (자동 발사 뺌) */
  if(tip&&boost&&!fire&&taeAcc<TAE.swFull){ for(const b of B){ if(!kidIdle(b)&&!b.taePull) continue; if(b.dead) continue; const dx=tip.x-b.p.x, dz=tip.z-b.p.z, d=Math.hypot(dx,dz);
      if(!b.taePull){ if(d>TAE.swR) continue; b.taePull=true; }
      if(d<TAE.grab){ if(taeAcc>=TAE.swFull){ b.taePull=false; b.v.set(0,0,0); b.hover=true; b.dashed=false; continue; } taeAcc+=b.n||1; TAESTAT.swAbs+=b.n||1; taeArmed=false; kill(b); continue; }   /* 가득이면 더 안 모음 */ b.hover=false; b.dashed=true; b.drag=0; b.life=0; b.max=9; b.v.set(dx/d*TAE.pullSp,0,dz/d*TAE.pullSp); }
    for(const m of M){ if(m.dead||m.bladeOnly) continue; const d=Math.hypot(m.p.x-tip.x,m.p.z-tip.z); if(d<TAE.swR) magHold(m,'tsT',tip.x,tip.z,TAE.metSp,TAE.swStop,dt); } }
  if(tip) for(const m of M){ if(m.dead||!((m.tsT||0)>SIMT)||(boost&&Math.hypot(m.p.x-tip.x,m.p.z-tip.z)<TAE.swR)) continue; pullMet(m,tip.x,tip.z,TAE.metSp,TAE.swStop,dt); TPAIRS.push([tip.x,tip.z,m]); }   /* 놓거나 멀어져도 hold 동안 계속 끌림 */
  if(tip&&taeAcc>0){ if(!taeOrb){ taeOrb=mesh(GEO[6],MAT[6],PERF.fxShadow); scene.add(taeOrb); } taeOrb.visible=true; taeOrb.position.set(tip.x,1.3,tip.z); taeOrb.rotation.y+=dt*6; taeOrb.scale.setScalar(.4+1.2*Math.min(1,taeAcc/TAE.swFull)); }
  else if(taeOrb) taeOrb.visible=false;
  if(tip&&fire){ taeArmed=false; let ux=Math.cos(pHead), uz=Math.sin(pHead); const m=nearest(new THREE.Vector3(tip.x,0,tip.z),TAE.shotL,null); if(m){ const dx=m.p.x-tip.x, dz=m.p.z-tip.z, d=Math.hypot(dx,dz)||1; ux=dx/d; uz=dz/d; }   /* 다시 누르면 발사: 가까운 운석 쪽 */
    const o=mesh(GEO[6],MAT[6],PERF.fxShadow); o.scale.setScalar(1.6); o.position.set(tip.x,1.2,tip.z); scene.add(o); TBOMBS.push({x:tip.x,z:tip.z,ux,uz,d:0,n:taeAcc,o}); taeAcc=0; TAESTAT.swShot++; burst(o.position,TYPES[6].c,10,.8); }
  for(let i=TBOMBS.length-1;i>=0;i--){ const q=TBOMBS[i], st=TAE.shotSp*dt; q.x+=q.ux*st; q.z+=q.uz*st; q.d+=st; q.o.position.set(q.x,1.2,q.z); q.o.rotation.y+=dt*10;
    const hit=M.some(m=>!m.dead&&!m.bladeOnly&&Math.hypot(m.p.x-q.x,m.p.z-q.z)<m.r+.8);
    if(hit||q.d>=TAE.shotL||!GAME.on){ if(GAME.on){ const P=new THREE.Vector3(q.x,1.2,q.z), ow=CUR; CUR=player; explode(P,Math.max(1,q.n/4),1); const k=Math.round(q.n*TAE.kidK), bb=bundles(k,bsOf(k));   /* 터지며 모은 자탄을 사방으로 */
        bb.forEach((nn,j)=>{ const a=j/bb.length*Math.PI*2; spawnBullet(6,P,new THREE.Vector3(Math.cos(a),0,Math.sin(a)),kidOpt(6,{kid:true,noJit:true,n:nn,sp:WPNCFG.kidSp,life:WPNCFG.kidLife})); }); CUR=ow; }
      scene.remove(q.o); TBOMBS.splice(i,1); } }
  /* 자성 띠: 운석 끌어오기 · 갈기 · 큰 운석 날리기 */
  if(on&&skillOf()==='escort'&&MAGCFG.on){ const L=MAGCFG.rings, R=L[L.length-1].r+MAGCFG.rPer*MAG.length;
    for(const m of M){ if(m.dead||m.bladeOnly) continue; const d=Math.hypot(m.p.x-UPP.x,m.p.z-UPP.z);
      if(boost&&d<TAE.bandR) pullMet(m,UPP.x,UPP.z,TAE.metSp,R+TAE.bandStop,dt);   /* 띠 밖에서 멈춤 (자기 피해 막기) */
      if(MAG.length&&d-m.r<R+TAE.grindW&&vulTick(m,'gr')){ const ow=CUR; CUR=player; hitMeteor(m,TAE.grind*(1+MAG.length/magCap())); CUR=ow; burst(m.p,TYPES[6].c,3,.4); TAESTAT.grind++; } }   /* 띠에 닿으면 갈림 (tick 마다) */
    if(boostKey&&!taePrev) for(const m of M){ if(m.dead||m.r<TAE.bigR) continue; const dx=m.p.x-UPP.x, dz=m.p.z-UPP.z, d=Math.hypot(dx,dz)||1; if(d-m.r>R+TAE.bigZone) continue;   /* 한 번 더 누르면 큰 운석 발사 */
      m.kick.set(dx/d*TAE.fling/Math.max(.5,m.mass||1),0,dz/d*TAE.fling/Math.max(.5,m.mass||1)); const ow=CUR; CUR=player; hitMeteor(m,TAE.flingDmg); CUR=ow; burst(m.p,TYPES[6].c,10,1); TAESTAT.fling++; } }
  taePrev=boostKey;
  /* 자성 포탑 */
  if(on&&turClone()) for(const c of CLONES){ if(!c.o||c===curClone) continue; const P=c.o.position;
    for(const b of B){ if(!kidIdle(b)&&b.taeTur!==c) continue; if(b.dead) continue; const dx=P.x-b.p.x, dz=P.z-b.p.z, d=Math.hypot(dx,dz); if(!b.taeTur){ if(d>TAE.turR) continue; b.taeTur=c; }
      if(d<TAE.grab){ c.c=Math.min(btMax()*TAE.turCap,c.c+(b.n||1)*TAE.turGain*btMax()); TAESTAT.turAbs+=b.n||1; kill(b); continue; } b.hover=false; b.dashed=true; b.drag=0; b.life=0; b.max=9; b.v.set(dx/d*TAE.pullSp,0,dz/d*TAE.pullSp); }
    for(const m of M){ if(m.dead||m.bladeOnly) continue; if(Math.hypot(m.p.x-P.x,m.p.z-P.z)<TAE.turR){ pullMet(m,P.x,P.z,TAE.turMetSp,TAE.turStop,dt); TPAIRS.push([P.x,P.z,m]); } } }
  tlineDraw(); }
/* ABL-002 6단계 하늬 (수리검 · 나선 / 뭉치기) — 디렉터 12-25 09:17
   넘친 부스터탄(가드 게이지·검이 다 찬 뒤)은 '강화'로 쌓임. 강화된 가드·검은 분홍 회오리를 두름 (끌어당기지 않음).
   가드가 돌진해 때리거나 검이 때리면 그 자리에 작은 분홍 흡인원(하늬 모탄 회오리와 같은 것: 느리게·살살 끌어옴·나눠 때림)이 깔리고, 강화를 쓰면 더 크게 깔림 */
const HNSTAT={field:0,big:0,emp:0}; let HNIN=0;   /* 회오리가 때리는 건 검 타격으로 안 셈 */ let hnEmp=0;
function hnFeed(over){ if(sel!==3) return; const sk=skillOf(); if(sk!=='escort'&&!(sk==='sword')) return; hnEmp=Math.min(btMax()*HN.cap,hnEmp+over); HNSTAT.emp+=over; }
function hnLines(){ return Math.min(HN.lines,Math.ceil(hnEmp/(btMax()*HN.cap)*HN.lines-1e-6)); }   /* 강화량 → 분홍 줄 수 */
function hnField(p,k){ const n=hnLines(), use=Math.min(hnEmp,btMax()*HN.use); hnEmp-=use; const g=HN.g0*(1+HN.gK*n/HN.lines);   /* 줄 많을수록 큰 흡인원 */
  const ow=CUR; CUR=player; vortex(new THREE.Vector3(p.x,0,p.z),g,clf(3,Math.max(1,k)),Math.max(1,Math.round(k)),bsOf(Math.max(1,Math.round(k))),player); CUR=ow; HNSTAT.field++; if(n>=HN.lines) HNSTAT.big++; }
function hnGuardHit(m,k){ if(sel!==3||!m||m.dead&&!m.p) return; hnField(m.p,k*HN.kidK); }
function hnSwordHit(m){ if(sel!==3||(m.hnT||0)>SIMT) return; m.hnT=SIMT+HN.swCd; hnField(m.p,HN.swKids); }
let HNRG=null; const HNOWN=new Set();
function hnStep(dt){ const n=sel===3&&skillOf()==='escort'?hnLines():0;   /* 가드: 강화량만큼 테두리에 분홍 줄 (검은 weapon_visual 에서) */
  if(!HNRG&&n){ HNRG=[]; for(let k=0;k<HN.lines;k++){ const g=new THREE.RingGeometry(.95+k*.28,1.03+k*.28,40); g.rotateX(-Math.PI/2); HNRG.push(g); } }
  for(const e of HNOWN) if(!ESC.includes(e)||!n){ for(const o of e.hnr) scene.remove(o); e.hnr=[]; HNOWN.delete(e); }   /* 사라진 가드·강화 끝 → 줄 치움 */
  if(n) for(const e of ESC){ if(!e||!e.o) continue; if(!e.hnr){ e.hnr=[]; } HNOWN.add(e); while(e.hnr.length<n){ const o=new THREE.Mesh(HNRG[e.hnr.length],new THREE.MeshBasicMaterial({color:'#F3A6CB',transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false})); o.castShadow=PERF.fxShadow; scene.add(o); e.hnr.push(o); }
    while(e.hnr.length>n){ scene.remove(e.hnr.pop()); } const sc=e.o.scale.x*1.1; for(const o of e.hnr){ o.position.set(e.o.position.x,1.2,e.o.position.z); o.scale.setScalar(sc); } }
  if(sel!==3) hnEmp=0; }
/* ABL-002 7단계 우리 (육각 · 폭발 / 날리기) — 디렉터 12-25 10:00
   실드: 꼭짓점 6개 어디에 닿아도 날림 (전엔 정면만). 넘친 부스터탄 → 실드·검 테두리에 우리 색 줄이 더 생김(최대 URI.lines), 그 줄이 있을 때 부딪히면 꽝 (줄 하나 몫씩 씀).
   가드: 한 대째 운석에 폭탄 심고, 두 대째 터뜨림. 가드가 부서질 때도 그 자리에서 터짐. */
const URISTAT={vLaunch:0,boom:0,plant:0,det:0,die:0}; let uriEmp=0; const UBOMBS=[];
function uriFeed(over){ if(sel!==7) return; uriEmp=Math.min(btMax()*URI.cap,uriEmp+over); }
function uriLines(){ return Math.min(URI.lines,Math.ceil(uriEmp/(btMax()*URI.cap)*URI.lines-1e-6)); }
function uriBoom(p){ if(uriLines()<=0) return false; uriEmp=Math.max(0,uriEmp-btMax()*URI.cap/URI.lines); const ow=CUR; CUR=player; explode(new THREE.Vector3(p.x,1.2,p.z),URI.lineG,1); CUR=ow; URISTAT.boom++; return true; }   /* 줄 하나 = 꽝 한 번 */
function uriShieldHit(m){ if(sel!==7||m.dead) return; let rel=Math.atan2(m.p.z-PL.z,m.p.x-PL.x)-pHead; rel=((rel%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
  const k=Math.round(rel/(Math.PI/3)), off=Math.abs(rel-k*Math.PI/3);
  if((m.uvT||0)<SIMT&&uriLines()>0){ m.uvT=SIMT+.4; uriBoom(m.p); }
  if(off<URI.vTol){ const a=pHead+k*Math.PI/3, T=TRAIT2, sp=T.hrSp*(1+T.hrSpPer*mainInj())*URI.vSp/Math.max(.6,bladeMass(m)); m.kick.set(Math.cos(a)*sp,0,Math.sin(a)*sp); m.kickBy=player; m.batT=SIMT+T.batFly; m.batN=T.batChain; burst(m.p,TYPES[7].c,10,.9); URISTAT.vLaunch++; } }   /* 꼭짓점 → 그 꼭짓점 방향으로 홈런 */
function uriGuardHit(m){ if(sel!==7||!m) return; if(m.dead) return;
  if(!m.ubomb){ const o=mesh(GEO[7],new THREE.MeshBasicMaterial({color:'#ff5a3c'}),false); o.scale.setScalar(.45); scene.add(o); m.ubomb=o; UBOMBS.push(m); URISTAT.plant++; }   /* 한 대째: 폭탄 심음 */
  else { uriDetonate(m); URISTAT.det++; } }   /* 두 대째: 터뜨림 */
function uriDetonate(m){ const P=new THREE.Vector3(m.p.x,1.2,m.p.z); if(m.ubomb){ scene.remove(m.ubomb); m.ubomb=null; } const i=UBOMBS.indexOf(m); if(i>=0) UBOMBS.splice(i,1); const ow=CUR; CUR=player; explode(P,URI.bombG,1); CUR=ow; }
function uriGuardDie(e){ if(sel!==7||!e||!e.o) return; const ow=CUR; CUR=player; explode(new THREE.Vector3(e.o.position.x,1.2,e.o.position.z),URI.dieG,1); CUR=ow; URISTAT.die++; }
function uriStep(dt){ for(let i=UBOMBS.length-1;i>=0;i--){ const m=UBOMBS[i]; if(!m.ubomb){ UBOMBS.splice(i,1); continue; } if(m.dead||!GAME.on){ if(m.dead&&GAME.on){ uriDetonate(m); URISTAT.pop=(URISTAT.pop||0)+1; } else { scene.remove(m.ubomb); m.ubomb=null; UBOMBS.splice(i,1); } continue; }   /* 폭탄 심긴 운석이 깨지면 그 자리에서 터짐 */
    m.ubomb.position.set(m.p.x,(m.o?m.o.position.y:1.2)+m.r*.9,m.p.z); m.ubomb.rotation.y+=dt*4; m.ubomb.visible=Math.sin(SIMT*14)>-.3; }
  if(sel!==7) uriEmp=0; }
/* ABL-002 8단계 공통 (디렉터 12-24 확정, 12-25 11:12 진행): 모탄 효과 = 모든 말 짧고 약하게 (lvl 1), 특수기·터렛 = 세게 (lvl 2 = 모탄 × CC.spK).
   세기·시간 기준 = √(지금 모탄 자탄 수). 난이도별 CC 깎기 CC.res[DIFF]. 운석 저항: 무게(밀기·날리기·당기기), 운석탄(bladeOnly)은 CC 면역 */
const CCSTAT={slow:0,stop:0,push:0,launch:0,pull:0,turCC:0};
const ccK=()=>Math.sqrt(Math.max(1,player.userData.kn||1))*(CC.res[DIFF]??1);
function slowOf(m){ if(!m.sl) return 0; const v=m.sl-CC.slowDecay*Math.max(0,SIMT-m.slT-CC.slowHold); return v>0?v:0; }
function ccApply(m,lvl,dx,dz,t=sel){   /* 12-27 22:48 디렉터: 모탄 효과는 탄 기준 (t = 맞힌 탄 모양). 특수기·터렛은 말 기준(sel) */ if(!m||m.dead||m.bladeOnly) return; const k=ccK()*(lvl>1?CC.spK:1), ms=Math.max(.5,typeof bladeMass==='function'?bladeMass(m):1), dl=Math.hypot(dx||0,dz||0)||1;
  if(t===0){ m.sl=Math.min(CC.slowCap,slowOf(m)+CC.slowK*k); m.slT=SIMT; CCSTAT.slow++; }   /* 은아 슬로우: 쌓임, 2초 뒤 풀림, 최대 50% */
  else if(t===1){ if(SIMT<(m.stopImm||0)) return; const d=CC.stopK*k/2; m.stun=Math.max(m.stun||0,d); m.stopImm=SIMT+d+CC.stopImm; CCSTAT.stop++; }   /* 여울 정지: 움찔, 멈춤 중·풀린 뒤 1초 면역 */
  else if(t===4){ if(lvl>1) vulAdd(m,vulAmt()*CC.spK); }   /* 윤슬 터렛: 반짝이 세게 (모탄·특수기는 vulAdd 따로) */
  else if(t===5&&m.kick){ const f=CC.pushK*k/ms; m.kick.x+=dx/dl*f; m.kick.z+=dz/dl*f; m.kickBy=player; CCSTAT.push++; }   /* 유노 밀치기 */
  else if(t===7&&m.kick){ const f=CC.launchK*k/ms; m.kick.x+=dx/dl*f; m.kick.z+=dz/dl*f; m.kickBy=player; CCSTAT.launch++; }   /* 우리 날리기 (약하게) */
  else if(t===6){ if(PULLFX.on&&typeof hitRingAt==='function'&&SIMT-(m.pullRT||-9)>PULLFX.cd){ m.pullRT=SIMT; hitRingAt(m.p.x,m.p.z,'pull',TYPES[6].c,1); }   /* 당김 범위 원 (운석마다 PULLFX.cd초에 한 번) */
    for(const o of M){ if(o.dead||o===m||o.bladeOnly||!o.kick) continue; const ex=m.p.x-o.p.x, ez=m.p.z-o.p.z, d=Math.hypot(ex,ez); if(d<CC.pullR&&d>.5){ const f=CC.pullK*k/Math.max(.5,bladeMass(o)); o.kick.x+=ex/d*f; o.kick.z+=ez/d*f; o.pressT=SIMT+CRUSH.hold; o.pressBy=CUR; } } m.pressT=SIMT+CRUSH.hold; m.pressBy=CUR; CCSTAT.pull++; } }   /* 태을: 맞은 운석 쪽으로 주변을 잠깐 당김 (내 몸 쪽 아님) */
function ccHit(m){ if(CUR!==player||!m||m.dead) return; const b=HITB;
  if(b&&!b.kid){ const vx=b.v?b.v.x:m.p.x-PL.x, vz=b.v?b.v.z:m.p.z-PL.z; ccApply(m,1,vx,vz,b.t);
    if(b.mix&&MIXFX.on&&MIXFX.cc){ const C=b.mix.cnt, S=C.reduce((x,y)=>x+y,0); for(let u=0;u<8;u++){ if(u===b.t||u===4||!C[u]) continue; if(Math.random()<Math.sqrt(C[u]/S)){ ccApply(m,1,vx,vz,u); CCSTAT.mix=(CCSTAT.mix||0)+1; } } }   /* 12-29 02:21 디렉터: 나만의 복합탄 — 섞은 종류의 모탄 효과(아라 슬로우·여울 경직·유노 밀치기·태을 끌기·우리 날리기)도 확률 √섞은 비율로 */
    return; }   /* 모탄 착탄 = 맛보기, 맞힌 탄 모양의 효과 (부착 탄도 자기 효과) */
  if(b&&b.kid&&b.turCC){ ccApply(m,b.turCC,b.v.x,b.v.z); CCSTAT.turCC++; return; }   /* 터렛 자탄 = 본편 */
  if(!b&&!KIDHIT&&!HNIN&&(sel===0||sel===1)) ccApply(m,2,m.p.x-PL.x,m.p.z-PL.z); }   /* 은아·여울 특수기 (검·실드·가드·공) = 본편 */
/* 유노 가드 (12-25 22:25 디렉터): 둘레 가드 최대 4명. 4명 다 찬 뒤 또 게이지를 채우면 강화가 적은 무사부터 차례로 강화 (최대 powMax).
   강화된 무사가 박치기하면 그 방향으로 산탄을 쏨 (강화 하나 씀). 강화 수만큼 무사 테두리에 주황 고리 */
const YUNOSTAT={pow:0,shot:0}; let YRG=null; const YOWN=new Set();
function yunoGuardShot(e,ux,uz){ e.pow--; const P=e.o.position.clone(), N=Math.max(1,Math.floor(btVolume(5)*YUNOG.volK)), bb=sgBundles(N), an=shotgunAngles(bb.length,N), dir=new THREE.Vector3(ux,0,uz), ow=CUR; CUR=player;
  bb.forEach((nn,i)=>spawnBullet(5,P,rotY(dir,an[i]),sgOpt(nn))); CUR=ow; burst(P,TYPES[5].c,10,.8); YUNOSTAT.shot++; }
function yunoStep(dt){ const on=sel===5&&skillOf()==='escort';
  for(const e of YOWN) if(!on||!ESC.includes(e)){ for(const o of e.yr||[]) scene.remove(o); e.yr=[]; YOWN.delete(e); }
  if(!on) return; if(!YRG){ YRG=[]; for(let k=0;k<YUNOG.powMax;k++){ const g=new THREE.RingGeometry(.95+k*.28,1.03+k*.28,4); g.rotateX(-Math.PI/2); YRG.push(g); } }
  for(const e of ESC){ if(!e||!e.o) continue; e.yr=e.yr||[]; const n=e.pow||0; while(e.yr.length<n){ const o=new THREE.Mesh(YRG[e.yr.length],new THREE.MeshBasicMaterial({color:lighten(TYPES[5].c,.25),transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false})); o.castShadow=PERF.fxShadow; scene.add(o); e.yr.push(o); }
    while(e.yr.length>n) scene.remove(e.yr.pop()); if(n) YOWN.add(e); const sc=e.o.scale.x*1.15; for(const o of e.yr){ o.position.set(e.o.position.x,1.2,e.o.position.z); o.scale.setScalar(sc); o.rotation.y=Math.PI/4; } } }
