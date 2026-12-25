// BST-001 / WPN-006: 4종 근접 무기는 weapon_cycle.js의 공통 수동 무기 시스템.
const mainInj=()=>GAME.on?GAME.gains.filter(g=>g.mode==='inject'&&g.id===sel).length:INJ;
let drawn=false;
const BA=[], SWTR=[];
const CLONES=[], CPATH=[]; let cloneDist=0, SGAIM='near';
const ghostMat=new THREE.MeshBasicMaterial({color:'#9fd3ff',transparent:true,opacity:.45,depthWrite:false});
/* 부스터 탄통 (BT): 부스터로 생기는 무기·자탄 전용. 부스터 쓰는 동안 참 */
const BT={p:0};
// BST-001: BT 자체와 기존 기술의 발사 기준량 모두 일반 MAINVOL과 분리.
function btMax(t=sel){ return BT_CAP[t]; }
function btVolume(t=sel){ return btMax(t)/BTCFG.unitsPerGrain; }
// 시험 패널 편집은 새 실험으로 취급. 해당 말의 진행 중 기술만 초기화한다.
function setBtCapacity(t,value){
  if(!Number.isInteger(t)||t<0||t>=BT_CAP.length||!Number.isFinite(value)||value<1) return false;
  const v=Math.max(1,Math.min(600,Math.round(value)));
  if(BT_CAP[t]===v)return true;
  BT_CAP[t]=v;
  if(t===sel)traitsReset();
  return true;
}
const WPN={on:false,c:0,c0:0,spawnMax:0,pop:-9}; let WPNCTX=false;
function btFill(){ if(WPNCTX&&cycleStrike()) return WPN.on?Math.min(1,WPN.c/btMax()):0; return Math.min(1,BT.p/btMax()); }
function btUse(f){ const c=f*btMax(); if(BT.p>=c){ BT.p-=c; return true; } return false; }
/* 충전 c 만큼 자탄을 pts 자리들에서 사방으로 (갓 태어난 자탄) */
function chgScatter(t,pts,c){ const k=Math.max(1,Math.round(btVolume(t)*WPNCFG.kidK*Math.max(.15,c/btMax()))), bb=bundles(k,bsOf(k)), ow=CUR; CUR=player;
  bb.forEach((nn,i)=>{ const q=pts[Math.floor((i+.5)/bb.length*pts.length)]||pts[0], a=Math.random()*Math.PI*2; spawnBullet(t,new THREE.Vector3(q[0],1.2,q[1]),new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,n:nn,sp:WPNCFG.kidSp,life:WPNCFG.kidLife}); });
  if(pts.length) burst(new THREE.Vector3(pts[pts.length>>1][0],1.2,pts[pts.length>>1][1]),TYPES[t].c,10,.7); CUR=ow; }
/* 기존 게이지 비례 위력 (홈런/다른 특성 유지). */
const btPow=()=>BTCFG.low+(1-BTCFG.low)*btFill();
function traitStep(dt){
  if(WC.type>=0&&WC.type!==sel) cycleReset();
  const n=mainInj(); { const mx=btMax(); if(!cycleStrike()&&BOOSTVIS && !(sel===6&&skillOf()==='escort'&&MAGCFG.on)){ const add=mx/BTCFG.fillT*dt; if(BT.p+add>mx&&typeof hnFeed==='function') hnFeed(BT.p+add-mx); BT.p=Math.min(mx,BT.p+add); }   /* 하늬: 가드 게이지 넘친 탄 → 강화 */   /* 팔각(자성체)은 부스터로 안 차고 자탄을 모아야 참 */ if(BT.p>mx) BT.p=mx; if(cycleStrike()&&WPN.on&&WPN.c>mx) WPN.c=mx; }
  traitStep2(dt,n); if(CORR.on!==false) corridorStep(dt); hanuiStep(dt,n); if(MAGCFG.on) magStep(dt,n);
  manualWeaponStep(dt,n);
  /* 산탄 분신: 말 뒤로 줄지어 따라다님 (기차처럼, 말이 지나간 길 위에 cloneFol 간격). 부스터 켜면 바로 하나씩 붙고, 최대 개수 = 주입 수, 남는 개수 = 부스터 탄 게이지 */
  if(turClone()||trainOn()||(sel===2&&skillOf()==='escort')){ const L=CPATH[0]; if(!L||Math.hypot(PL.x-L.x,PL.z-L.z)>.25){ CPATH.unshift({x:PL.x,z:PL.z}); if(CPATH.length>400) CPATH.length=400; } }
  if(CHG.on&&trainOn()) cloneStep2(dt,n); else if(CHG.on&&CHG.turret) cloneTurStep(dt,n); else if(CHG.on) cloneStep2(dt,n);   /* ABL-002 유노 가드 = 기차놀이 (옛 분신 기차 되살림, 12-24 디렉터) */
  else if(sel===5 && BOOSTVIS){ cloneDist+=dt; const max=Math.min(TRAIT.cloneMax,1+Math.floor(n/TRAIT.clonePerInj));
    if(cloneDist>=TRAIT.cloneEvery && CLONES.length<max){ cloneDist=0; const b=player.userData.body, o=new THREE.Mesh(b?b.geometry:player.geometry,ghostMat); o.castShadow=PERF.fxShadow; o.position.copy(player.position); o.rotation.copy(player.rotation); scene.add(o); CLONES.push({o,t:TRAIT.cloneLife,s:TRAIT.cloneShots}); } }
  if(!CHG.on){ const max=Math.min(TRAIT.cloneMax,1+Math.floor(n/TRAIT.clonePerInj)), keep=Math.ceil(max*btFill()-1e-6);
    while(CLONES.length>keep){ const c=CLONES.pop(); burst(c.o.position,'#9fd3ff',6,.5); rmC(c); }
    CLONES.forEach((c,i)=>{ c.o.rotation.y+=dt*1.5; const want=(i+1)*TRAIT.cloneFol; let acc=0, q=CPATH[CPATH.length-1]||PL;   /* 지나간 길 따라 거리 재서 자리 잡기 */
      for(let k=1;k<CPATH.length;k++){ acc+=Math.hypot(CPATH[k].x-CPATH[k-1].x,CPATH[k].z-CPATH[k-1].z); if(acc>=want){ q=CPATH[k]; break; } }
      c.o.position.x+=(q.x-c.o.position.x)*Math.min(1,dt*10); c.o.position.z+=(q.z-c.o.position.z)*Math.min(1,dt*10); }); }
}
/* 유노 충전 분신: 부스터 멈추면 그때 게이지를 담은 분신 하나 (게이지 0). 최대면 게이지 그대로, 단 30% 이하 분신 있으면 터트리고 새로 */
let cloneWas=false;
/* 분신·호위무사 남은 충전 띠: 둘레에 어두운 원 + 남은 만큼 밝은 호 (12시부터). 여울 방패 게이지 띠와 같은 모양 */
function miniG(col,hi='#ffffff',shape=null){ const g=new THREE.Group(); [0,1].forEach(k=>{ const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(41*2*3),3)); const idx=[]; for(let q=0;q<40;q++){ const a=q*2; idx.push(a,a+2,a+1, a+1,a+2,a+3); } geo.setIndex(idx);
    const o=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:k?hi:col,transparent:true,opacity:k?.95:.3,depthWrite:false,side:THREE.DoubleSide})); o.renderOrder=6; o.frustumCulled=false; o.castShadow=PERF.fxShadow; g.add(o); }); scene.add(g); g.userData.f=-1;   /* 가드·터렛 게이지도 그림자 (12-23) */
  if(shape){ const cum=[0]; for(let i=0;i<shape.length;i++){ const a=shape[i], b=shape[(i+1)%shape.length]; cum.push(cum[i]+Math.hypot(b[0]-a[0],b[1]-a[1])); } g.userData.shape={pts:shape,cum,L:cum[shape.length]}; }   /* MOV-001: 말 모양 게이지 (꼭짓점 0 = 앞) */
  return g; }
function shapePt(S,u){ u=((u%1)+1)%1; const d=u*S.L, n=S.pts.length; let i=0; while(i<n-1&&S.cum[i+1]<d) i++; const a=S.pts[i], b=S.pts[(i+1)%n], t=(d-S.cum[i])/((S.cum[i+1]-S.cum[i])||1); return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; }
function miniGSet(g,x,z,r,w,f,ac){ f=Math.max(0,Math.min(1,f)); g.position.set(x,1.3,z); const hasA=typeof ac==='number'; if(hasA) g.rotation.y=-ac; if(g.userData.f===f&&g.userData.r===r) return; g.userData.f=f; g.userData.r=r;   /* ac 있으면: 앞(ac)을 가운데로 양쪽 대칭 호 → 닳으면 뒤쪽부터 깎임 */
  const S=g.userData.shape, rb=hasA?0:-Math.PI/2, rc=Math.cos(rb), rs=Math.sin(rb);
  g.children.forEach((o,k)=>{ const ff=k?f:1, P=o.geometry.attributes.position.array; for(let q=0;q<=40;q++){ let cs,sn; if(S){ const p=shapePt(S,hasA?(q/40-.5)*ff:q/40*ff); cs=p[0]*rc-p[1]*rs; sn=p[0]*rs+p[1]*rc; } else { const a=hasA?(q/40-.5)*Math.PI*2*ff:-Math.PI/2+q/40*Math.PI*2*ff; cs=Math.cos(a); sn=Math.sin(a); } const b=q*6; P[b]=r*cs; P[b+1]=0; P[b+2]=r*sn; P[b+3]=(r+w)*cs; P[b+4]=0; P[b+5]=(r+w)*sn; } o.geometry.attributes.position.needsUpdate=true; }); }
function rmC(c){ scene.remove(c.o); if(c.g) scene.remove(c.g); }
function cloneBreak(c){ const p=c.o.position; chgScatter(sel,[[p.x,p.z]],c.c); rmC(c); const i=CLONES.indexOf(c); if(i>=0) CLONES.splice(i,1); }
/* 분신 마지막 한 발: 남은 충전 전부를 운석 쪽 넓은 산탄으로 (갓 태어난 자탄, 알 수·탄각 = 산탄 규칙 × blastK) */
function cloneBlast(c,m){ const p=c.o.position, N=Math.max(1,Math.round(btVolume(sel)*CHG.blastK*Math.max(.25,c.c/btMax()))), dir=new THREE.Vector3(m.p.x-p.x,0,m.p.z-p.z).normalize(), from=new THREE.Vector3(p.x,1.2,p.z), ow=CUR; CUR=player;
  turVolley(from,dir,N,true); CUR=ow; burst(p,'#9fd3ff',18,1.1); c.c=0; rmC(c); const i=CLONES.indexOf(c); if(i>=0) CLONES.splice(i,1); }
function cloneDive(c){ const m=nearest(c.o.position,CHG.diveR,null); if(m){ c.dive=true; c.tg=m; } }   /* 근처 운석 없으면 기차에 남아 기다림 */
/* 유노 분신 포탑 (하늬 회오리처럼): 부스터 켜는 순간 그 자리에 분신이 놓임. 부스터 쓰는 동안 차는 게이지가 그 분신 탄약 (실시간으로 커짐).
   부스터 끝나면 본체 게이지는 사라지고(분신으로 감) 분신은 그 자리에서 근처(turR) 운석을 알아서 쏨 (한 발 cloneCost, turCd 마다).
   30% 이하면 마지막 한 발 = 넓은 산탄 퐉 하고 사라짐. 최대 개수면 가장 오래된 분신이 마지막 한 발 쏘고 자리 내줌 */
let curClone=null;
function turShoot(c,m){ const mx=btMax(), cost=CHG.cloneCost*mx, p=c.o.position, pw=BTCFG.low+(1-BTCFG.low)*Math.min(1,c.c/mx);
  let sup=0; if(sel===2&&typeof siaSupport==='function') sup=siaSupport(c,cost);   /* 시아 터렛: 링크된 쉬는 터렛에게 탄 지원 받아 함께 쏨 (12-24 20:59 디렉터) */
  const N=Math.max(1,Math.floor(btVolume(sel)*pw*(1+sup/cost))), dir=new THREE.Vector3(m.p.x-p.x,0,m.p.z-p.z).normalize(), from=new THREE.Vector3(p.x,1.2,p.z), ow=CUR; CUR=player;
  turVolley(from,dir,N,false); CUR=ow; c.c-=cost; burst(from,TYPES[sel].c,4,.4); if(sel===2){ const kb=B.slice(-4).reverse().find(b=>b.kid&&!b.dead); if(kb){ const q=bandNew(); q.src=kb; bandPush(q,p.x,p.z); } } }   /* 시아 터렛: 쏜 탄이 실제로 날아간 길(유도로 휘면 휜 대로) = 와류 띠 */
/* MOV-001: 터렛 한 번 쏘기. 네모(유노)는 예전 산탄 그대로, 다른 말은 자기 자탄 묶음 (blast = 마지막 한 발, 넓게) */
function turVolley(from,dir,N,blast){
  /* MOV-001 (디렉터 12-23): 주입·섞기로 바뀐 본탄 구성을 그대로 — 종류별 몫(카드 수 비율)만큼 그 종류 자탄, 형질 물려받기(inherit)도 본탄과 같음 */
  const mi=blast||!CC.turOwn?mixInfo():null; if(mi){   /* 8단계 터렛 공통: 평소엔 자기 모탄만 (CC 세게), 마지막 한 발만 주입·섞기 전부 */ const sum=mi.cnt.reduce((a,c)=>a+c,0), fake={mix:{cnt:mi.cnt}}, shots=[]; let left=N;
    mi.ord.forEach((t,j)=>{ const nt=j===mi.ord.length-1?left:Math.round(N*mi.cnt[t]/sum); left-=nt; if(nt>0) bundles(nt,bsOf(nt)).forEach(nn=>shots.push([t,nn])); });
    const w=blast?.4:.16; shots.forEach(([t,nn],i)=>{ const a=(i-(shots.length-1)/2)*w*(sel===5?1.4:1), o=kidOpt(t,{kid:true,noJit:true,n:nn,sp:26,life:(blast?1:1.2)*(sel===2?SIA.turLifeK:1)});
      if(t===0) o.home=true; else if(t===3) o.curl=2.6; else if(t===5) Object.assign(o,{sp:SG_SP,life:SG_LIFE,drag:SG_DRAG}); else if(t===6) Object.assign(o,{mine:true,drag:3.2});
      inherit(o,t,fake); spawnBullet(t,from,rotY(dir,a),o); }); return; }
  const cc=blast?(sel===5?CC.yunoLast:0):2;   /* 유노: 평소 밀어내기, 마지막 강화 밀어내기 */
  if(sel===5){ const bb=sgBundles(N), an=shotgunAngles(bb.length,blast?N*CHG.blastW:N); bb.forEach((nn,i)=>{ const o=Object.assign(sgOpt(nn),{turCC:cc}); blast?spawnBullet(5,from,rotY(dir,an[i]),o):soon(()=>spawnBullet(5,from,rotY(dir,an[i]),o),SG_JIT); }); return; }
  const bb=bundles(N,bsOf(N)), w=blast?.4:.16, t=sel; bb.forEach((nn,i)=>{ const a=(i-(bb.length-1)/2)*w; spawnBullet(t,from,rotY(dir,a),kidOpt(t,{kid:true,noJit:true,n:nn,sp:26,life:(blast?1:1.2)*(sel===2?SIA.turLifeK:1),turCC:cc})); }); }
function cloneTurStep(dt,n){ const max=CHG.cloneMax, mx=btMax();   /* MOV-001 (디렉터 12-23): 개수 제한 없이 부스터 게이지 되는 대로 (자주 세우면 한 터렛이 적게 참 → 적게 쏨). cloneMax 는 발열 안전선 */
  if(!turClone()){ if(CLONES.length){ for(const c of CLONES) rmC(c); CLONES.length=0; } curClone=null; cloneWas=BOOSTVIS; return; }
  if(BOOSTVIS&&!cloneWas){   /* MOV-001: 앞 터렛은 새 터렛이 다 찼을 때(부스터 놓을 때)만 밀려남. 짧게 톡 쓴 부스터로는 안 깨짐 */
    const b=player.userData.body, o=new THREE.Mesh(b?b.geometry:player.geometry,ghostMat); o.castShadow=PERF.fxShadow; o.position.set(UPP.x,player.position.y,UPP.z); o.rotation.copy(player.rotation); scene.add(o);
    curClone={o,c:0,c0:0,cd:.2,h:pHead,g:miniG(CHG.cloneGC,CHG.cloneGHi)}; CLONES.push(curClone); if(PERF.coreSix)SFXPHYS.variation('create','turret',o.position); burst(o.position,TYPES[sel].c,8,.6); }
  if(curClone&&BOOSTVIS) curClone.c=curClone.c0=Math.min(mx,BT.p);   /* 부스터 쓰는 동안 차는 만큼 분신 탄약 */
  if(curClone&&!BOOSTVIS&&cloneWas){ const c=curClone; c.c=c.c0=Math.min(mx,BT.p); BT.p=0; curClone=null;   /* 본체 게이지는 사라짐 */
    if(c.c<mx*CHG.turMin){ burst(c.o.position,TYPES[sel].c,5,.4); rmC(c); CLONES.splice(CLONES.indexOf(c),1); }
    else while(CLONES.length>max){ const o=CLONES[0], m=nearest(o.o.position,CHG.turR*1.5,null); if(m) cloneBlast(o,m); else cloneBreak(o); } }
  cloneWas=BOOSTVIS;
  for(const c of CLONES.slice()){ const P=c.o.position; c.o.scale.setScalar(.55+.45*Math.min(1,c.c/mx)); if(c===curClone) { if(c.g) miniGSet(c.g,P.x,P.z,1.5,.24,c.c/mx,c.h); continue; }
    c.cd-=dt; const m=nearest(P,CHG.turR*(sel===2?SIA.turRgK:1),null);   /* 시아 터렛: 길게 */
    if(m){ const h=Math.atan2(m.p.z-P.z,m.p.x-P.x); c.h+=Math.atan2(Math.sin(h-c.h),Math.cos(h-c.h))*Math.min(1,dt*10);
      if(c.cd<=0){ if(c.c<=CHG.cloneLow*mx){ cloneBlast(c,m); continue; } turShoot(c,m); c.cd=CHG.turCd*(sel===2?SIA.turCdK:1); }   /* 시아 터렛: 느리게 */ }
    c.o.rotation.y=-c.h+Math.PI/2; if(c.g) miniGSet(c.g,P.x,P.z,1.5,.24,c.c/mx,c.h); } }
function cloneStep2(dt,n){ const max=trainOn()?TRAIN.max:Math.min(CHG.cloneMax,1+Math.floor(n/TRAIT.clonePerInj)), mx=btMax();
  if(sel!==5){ if(CLONES.length){ for(const c of CLONES) rmC(c); CLONES.length=0; } cloneWas=BOOSTVIS; return; }
  const TR=CLONES.filter(c=>!c.dive);   /* 기차에 남은 분신 (자폭하러 간 애는 빠짐) */
  if(!BOOSTVIS&&cloneWas&&BT.p>=mx*(trainOn()?TRAIN.min:CHG.cloneMin)){ const ok=TR.length<max;   /* 기차: 부스터 놓을 때마다 그때 게이지를 담은 칸 하나 (짧게 끊어도 생김 → 한 발 쏘고 파열) */   /* 최대면 게이지 안 씀 */
    if(ok){ const b=player.userData.body, o=new THREE.Mesh(b?b.geometry:player.geometry,ghostMat); o.castShadow=PERF.fxShadow; o.position.copy(player.position); o.rotation.copy(player.rotation); scene.add(o);
      CLONES.push({o,c:BT.p,c0:BT.p,s:1,g:miniG(CHG.cloneGC,CHG.cloneGHi)}); BT.p=0; burst(o.position,'#9fd3ff',8,.6); } }
  cloneWas=BOOSTVIS;
  while(TR.length>max) cloneBreak(TR.pop());
  for(const c of CLONES.slice()){ if(!c.dive) continue; const p=c.o.position; let m=c.tg;   /* 마지막 한 발: 운석 쪽으로 가다 diveStop 거리에서 멈춰 남은 충전을 큰 산탄으로 퐉 */
    if(!m||m.dead){ m=c.tg=nearest(p,CHG.diveR,null); if(!m){ c.dive=false; continue; } }
    const dx=m.p.x-p.x, dz=m.p.z-p.z, d=Math.hypot(dx,dz)||1, stop=CHG.diveStop+m.r;
    if(d>stop){ const st=Math.min(d-stop,CHG.diveSp*dt); p.x+=dx/d*st; p.z+=dz/d*st; } else cloneBlast(c,m); }
  CLONES.filter(c=>!c.dive).forEach((c,i)=>{ c.o.rotation.y+=dt*1.5; c.o.scale.setScalar(.55+.45*Math.min(1,c.c/mx)); const want=CHG.trainFirst+i*CHG.trainGap;   /* 첫 분신은 본체에서 trainFirst, 그 뒤로 trainGap 간격 */ let acc=0, q=CPATH[CPATH.length-1]||PL;
    for(let k=1;k<CPATH.length;k++){ acc+=Math.hypot(CPATH[k].x-CPATH[k-1].x,CPATH[k].z-CPATH[k-1].z); if(acc>=want){ q=CPATH[k]; break; } }
    c.o.position.x+=(q.x-c.o.position.x)*Math.min(1,dt*10); c.o.position.z+=(q.z-c.o.position.z)*Math.min(1,dt*10); });
  for(const c of CLONES){ const P=c.o.position; if(c.px!==undefined){ const vx=P.x-c.px, vz=P.z-c.pz; if(vx*vx+vz*vz>1e-6){ const h=Math.atan2(vz,vx); c.h=c.h===undefined?h:c.h+Math.atan2(Math.sin(h-c.h),Math.cos(h-c.h))*Math.min(1,dt*10); } }   /* 은아 무사처럼: 움직이는 쪽을 봄, 띠는 앞쪽 가운데·뒤부터 깎임 */
    if(c.dive&&c.tg&&!c.tg.dead) c.h=Math.atan2(c.tg.p.z-P.z,c.tg.p.x-P.x);
    c.px=P.x; c.pz=P.z; const h=c.h||0; c.o.rotation.y=-h+Math.PI/2; if(c.g) miniGSet(c.g,P.x,P.z,1.5,.24,c.c/mx,h); } }
// 분신 한 번 쏘고 사라짐. 겨눌 곳: 'mine' 내가 쏜 곳 · 'near' 분신에서 가장 가까운 운석
function cloneShoot(c,target){ const p=c.o.position; let tg=null;
  if(SGAIM==='near'){ const m=nearest(p,RG_CAP,null); if(m) tg=m.p; } if(!tg) tg=target;
  if(CHG.on){ if(c.dive) return; const cost=Math.min(c.c,CHG.cloneCost*btMax()); if(!tg||cost<=0) return;   /* 기차: 산탄만 같이 쏨, 남은 게 바닥(cloneLow 이하)이면 쏘고 나서 파열하러 감 */
    c.c-=cost; const pw=BTCFG.low+(1-BTCFG.low)*Math.min(1,(c.c+cost)/btMax()), dir=new THREE.Vector3(tg.x-p.x,0,tg.z-p.z).normalize(), N=Math.max(1,Math.floor(btVolume(5)*pw)), bb=sgBundles(N), an=shotgunAngles(bb.length,N), from=new THREE.Vector3(p.x,1.2,p.z), ow=CUR; CUR=player;
    bb.forEach((nn,i)=>soon(()=>spawnBullet(5,from,rotY(dir,an[i]),sgOpt(nn)),SG_JIT)); CUR=ow; if(c.c<=CHG.cloneLow*btMax()) cloneDive(c); return; }
  const pw=btPow(); if(tg && btUse(BTCFG.clone)){ const dir=new THREE.Vector3(tg.x-p.x,0,tg.z-p.z).normalize(),   /* 분신 만들기는 공짜, 분신이 쏘는 탄은 부스터 탄에서 (게이지 따라 탄 수 줄어듦) */ N=Math.max(1,Math.floor(btVolume(5)*pw)), bb=sgBundles(N), an=shotgunAngles(bb.length,N), from=new THREE.Vector3(p.x,1.2,p.z), ow=CUR; CUR=player;
    bb.forEach((nn,i)=>soon(()=>spawnBullet(5,from,rotY(dir,an[i]),sgOpt(nn)),SG_JIT)); CUR=ow;
    c.s--; c.o.scale.setScalar(.55+.45*c.s/TRAIT.cloneShots); if(c.s<=0){ burst(p,'#9fd3ff',6,.5); rmC(c); CLONES.splice(CLONES.indexOf(c),1); } }
  }   /* 분신 하나당 cloneShots 번 쏘면 흩어짐 → 쏠수록 분신이 하나씩 줄어듦 (쏠 때마다 작아짐) */
function traitOnFire(t,target){ if(sel===5&&(trainOn()||!(CHG.on&&CHG.turret))) for(const c of CLONES.slice()) cloneShoot(c,target); }
// 부스터 능력이 켜져 있으면 무적 (관통 꼬리 · 산탄 분신). 유성검은 부스터 끝나도 검을 들고 있는 동안 무적
function traitInvuln(){ return false; }   /* 부스터·검·방망이 무적은 뺌 (뽑은 게 안 사라지니 무적 없이도 됨). 쉬움 모드 무적·맞은 뒤 깜빡임 무적은 그대로 */
function traitsReset(){ cycleReset(); BT.p=0; if(cycleStrike()){ boost4Release(); BOOST4.type=-1; fuel=1; exhausted=false; boostKey=false; } magReset(); corridorReset(); hanuiClear(); traits2Reset(); for(const c of CLONES.slice()){ rmC(c); } CLONES.length=0; cloneWas=false; curClone=null; }
