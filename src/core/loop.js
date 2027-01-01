// 루프: 시뮬레이션 한 스텝, HUD(목표원·줄), 그리기
// 배치 규칙은 AGENTS.md
// 루프
const clock=new THREE.Clock(); let fa=0,fn=0,updMs=0,renMs=0,peakKids=0;
const kinds=['comet','normal','normal','large'];   /* (예전 고정 구성 1:2:1, 측정·과부하 때 그대로) */
function kindPick(){ if(!GAME.on||STRESS||BENCH||typeof KMIX==='undefined') return kinds[Math.random()*4|0];   /* MON-002: 시간대별 구성 KMIX */
  const t=SIMT-(GAME.t0||0), row=KMIX.find(r=>t<r[0])||KMIX[KMIX.length-1], w=row.slice(1), sum=w.reduce((a,b)=>a+b,0); let q=Math.random()*sum;
  const ks=['comet','normal','large','heavy']; for(let i=0;i<4;i++){ q-=w[i]; if(q<0) return ks[i]; } return 'normal'; }
let SIMT=0, LASTKIDS=0;
let TICKLAST=0;
function tick(){
  if(PERF.fps>0&&!BENCH){ const n_=performance.now(); if(n_-TICKLAST<1000/PERF.fps-2){ requestAnimationFrame(tick); return; } TICKLAST=n_; }   /* PRF-001: 화면 그리기 상한 (120Hz 폰도 60) */
  const t0=performance.now(), rdt=Math.min(clock.getDelta(),.05);
  if(BENCH){ BENCH.fr=(BENCH.fr||0)+1; do { SIMT+=1/30; simStep(1/30,SIMT,t0); benchStep(1/30); } while(BENCH && performance.now()-t0<45); } // 측정 중: 한 프레임에 45ms 동안 최대한 빨리 돌림
  else if(BOTTEST.active){
    do { SIMT+=1/30; simStep(1/30,SIMT,t0); }
    while(BOTTEST.active && !GAME.over && performance.now()-t0<35);
  }
  else { const sk=(typeof SLOWMO!=='undefined'&&SLOWMO.on&&GAME.on&&GAME.offer&&typeof hexEl!=='undefined'&&!hexEl.hidden)?SLOWMO.k:1, sdt=rdt*sk;   /* 12-25 23:23 디렉터: 업글판이 떠 있는 동안 시간 느리게 */
    SIMT+=sdt; simStep(sdt,SIMT,t0); }
  post(t0,rdt,LASTKIDS);
  if(BOTTEST.active && GAME.over) gameStart();
}
function simStep(dt,t,now){ checks=0;
  ocean.rotation.y+=dt*EARTH_SPIN; clouds.rotation.y+=dt*EARTH_SPIN*2; kuiperStep(dt); moonStep(dt);   /* 지구 자전 (EARTH_SPIN 라디안/초, balance.js) */
  rangeRing.material.opacity=.3+Math.sin(t*3)*.12;

  // 운석 수 유지
  let alive=0; for(const m of M) if(!m.dead) alive++;
  const want=STRESS||BENCH?MCOUNT:Math.round((SPAWN.countStart+SPAWN.countGrow*((SIMT%SPAWN.round)/SPAWN.round))*(GAME.on?GAMECFG.diff[DIFF]:1));   // 평소: 맵이 넓어진 만큼 16개로 시작해 5분 동안 40개까지
  if(typeof metXPlanStep==='function') alive+=metXPlanStep(); if(typeof surgeStep==='function') surgeStep();   /* MON-002: 특수 운석 일정표 (살아 있는 특수 운석 × weight 만큼 보통 운석을 덜 냄) */
  for(let i=0;i<Math.min(8,want-alive);i++){ if(!metXPick()) spawnMeteor(kindPick()); }   /* 특이 운석 (metx.js): 레벨 따라 드릴·탱고·스파이럴·스파이크가 섞여 나옴 */
  buildGrid();

  for(const l of LATER){ l.at-=dt; if(l.at<=0){ l.fn(); l.done=true; } }
  for(let i=LATER.length-1;i>=0;i--) if(LATER[i].done) LATER.splice(i,1);
  // 말들의 발사 (반동 포함)
  if(!STRESS && !GAME.on){ MAINVOL=BASE_V[sel]; MAINFR=1; }
  gameStep(dt);
  // 본체: 발사 간격 + 장탄 + 장전 (마지막 사격 후 장전 대기 뒤 한 발씩)
  if(RLM==='tank') for(const u of [player,...AI.filter(a=>a.o.visible).map(a=>a.o)]) tankFill(u,dt,t);
  const gun=(u,target)=>{ if(u===player&&GAME.dead) return; const d=u.userData;   /* HP-001: 쓰러진 동안 안 쏨 */
    if(RLM==='tank'){ const k=tankOf(u), c=cost(MAINVOL,sel); d.cd=(d.cd||0)-dt; if(FIRE>0 && d.cd<=0 && k.p>=c){ const tg=target(); if(tg){ fire(sel,tg,u); k.p-=c; if(PERF.coreSix&&u===player) SFXPHYS.ammoCheck(); k.last=t; d.cd=TYPES[sel].cd/FIRE/MAINFR*(d.slow||1)/(u===player?bufK('fire')*moOf().fr:1);   /* MOV-001: 느린 성향 연사 + */ return true; } } return false; }
    if(!d.mag) d.mag={ammo:mainAmmo(),last:-9,rt:0}; reload(d.mag,mainAmmo(),START[sel].rl,dt,t);
    d.cd=(d.cd||0)-dt; if(FIRE>0 && d.cd<=0 && d.mag.ammo>0){ const tg=target(); if(tg){ fire(sel,tg,u); d.mag.ammo--; d.mag.last=t; d.cd=TYPES[sel].cd/FIRE; return true; } } return false; };
  for(const a of AI){ if(!a.o.visible||a.game) continue; a.a+=dt*(.25-a.r*.004); const off=recoil(a.o,dt); a.o.position.set(Math.cos(a.a)*a.r+off.x,1.2+Math.sin(t*2+a.r)*.12,Math.sin(a.a)*a.r+off.z);
    if(STRESS && !BENCH) gun(a.o,()=>{ const m=nearest(a.o.position,70); return m&&m.p; }); else if(!a.o.userData.kv||a.o.userData.kv.lengthSq()<.01) a.o.rotation.y=-a.a; }
  if(GAME.on && !GAME.over) aiStep(dt);
  if(CAMMODE==='orig' && touching && lastF && !BENCH){ const w=screenToWorld(lastF.x+tOff.x,lastF.y+tOff.y,TGT||new THREE.Vector3()); if(w) TGT=w; }   // 원작: 잡고 있는 동안 매 프레임 손가락 위치로 목표원을 다시 놓음
  if(!BENCH){ autoStep(dt); movePlayer(dt); traitStep(dt); }
  const AP=aimPoint();
  /* 혼자 막기 테스트 중엔 내 말은 안 쏨 (AI 하나만 지구를 지킴) */
  if(SWEEP.active && !SWEEP.self){}
  else if(AP && !BENCH){
    if(lightShot){ lightShot=false; const k=tankOf(player), c=cost(MAINVOL*.35,sel); if(RLM!=='tank'||k.p>=c){ fire(sel,AP,player,.35); if(RLM==='tank'){ k.p-=c; if(PERF.coreSix) SFXPHYS.ammoCheck(); } player.userData.cd=Math.max(player.userData.cd||0,.08); } } // ▼ 톡: 자탄 적은 가벼운 모탄
    /* 조준원 안 운석을 먼저 쏨 (멈추지는 않음). SHOTM = 지금 쏘는 운석, 사격 모드에서 거리 벌릴 기준 */
    else if(LOCK && !LOCK.dead){ SHOTM=LOCK; gun(player,()=>lead(LOCK)); }
    else { const R=gripR(), rg=rangeOfMain(); let best=null,bd=1e9; for(const m of M){ if(m.dead) continue; const d=Math.hypot(m.p.x-TGT.x,m.p.z-TGT.z); if(d>R+m.r||d>=bd) continue; const L=lead(m); if(Math.hypot(L.x-PL.x,L.z-PL.z)<=rg+m.r){ best=m; bd=d; } }
      SHOTM=best; gun(player,()=>best?lead(best):backKey?AP:null); }   // ▼ 뒤로 가는 중엔 쏠 운석이 없어도 조준원 쪽으로 쏨   // 원작 자동 사격: 큰 원 안 운석 중 목표원 중심에 가장 가깝고 사거리 안인 것을, 움직임을 앞질러
  }
  else if(STRESS || now-lastInput>4000){ if(gun(player,()=>{ const m=nearest(player.position,70); return m&&m.p; }) && !STRESS && !GAME.on && !PICKED && ++autoN%7===0) setSel((sel+1)%TYPES.length); }
  else if(RLM!=='tank' && player.userData.mag) reload(player.userData.mag,mainAmmo(),START[sel].rl,dt,t);
  // 부착한 말: 각자 발사 간격·장탄·장전
  if(STRESS||GAME.on) for(const u of [player,...AI.filter(a=>a.o.visible).map(a=>a.o)]) for(const x of (u.userData.att||[])){ x.cd-=dt; if(RLM==='tank'){ const k=tankOf(u), c=cost(x.vol,x.t); if(FIRE>0 && x.cd<=0 && k.p>=c && attGap(u,x)){ fireAtt(u,x); attMark(u,x); k.p-=c; if(PERF.coreSix&&u===player) SFXPHYS.ammoCheck(); k.last=t; x.cd=TYPES[x.t].cd/FIRE/(x.fr||1)*(u.userData.slow||1)/(u===player?bufK('fire'):1); } continue; } reload(x.mag,x.max,START[x.t].rl,dt,t); if(FIRE>0 && x.cd<=0 && x.mag.ammo>0 && attGap(u,x)){ fireAtt(u,x); attMark(u,x); x.mag.ammo--; x.mag.last=t; x.cd=TYPES[x.t].cd/FIRE; } }
  { const off=recoil(player,dt); player.position.set(PL.x,1.2+Math.sin(t*2)*.12,PL.z);   /* 자동 사격이라 반동이 말 위치를 밀지 않음: 몸체(본체·사람·콕핏)만 뒤로 살짝 튕겼다 돌아옴 (무기·꼬리·줄은 안 흔들림) */
    const ry=player.rotation.y, c=Math.cos(ry), s=Math.sin(ry); let lx=(off.x*c-off.z*s)*RECVIS, lz=(off.x*s+off.z*c)*RECVIS; const ll=Math.hypot(lx,lz); if(ll>RECVMAX){ lx*=RECVMAX/ll; lz*=RECVMAX/ll; }
    const ud=player.userData; for(const o of [ud.body,ud.pp,ud.dome]) if(o){ o.position.x=lx; o.position.z=lz; } rangeRing.position.set(PL.x,1.1,PL.z); }   /* 보호막 고리와 같은 높이 (높이가 다르면 비스듬한 카메라에서 중심이 어긋나 보임) */
  if(FOLLOW && !BENCH) followCam(dt);

  if(typeof metCollideStep==='function') pierceQStep(); metCollideStep(dt);   /* COLL-001: 운석끼리 부딪힘 */
  for(const m of M){ if(m.dead) continue;
    if(m.mx&&metXMove(m,dt)){ /* 특이 운석은 자기 길로 */ } else {
    if(m.stun>0){ m.stun-=dt; m.v.set(0,0,0); } else if(m.sp){ const d=Math.hypot(m.p.x,m.p.z)||1, nx=-m.p.x/d, nz=-m.p.z/d, side=m.direct?0:Math.sin(SIMT*SPAWN.wobbleSpd+m.phase)*SPAWN.wobble; m.v.set((nx-side*nz)*m.sp,0,(nz+side*nx)*m.sp); }   // 원작: 지구 쪽으로 오며 좌우로 살짝(±20%) 흔들림
    m.p.addScaledVector(m.v,dt*((m.slowT||0)>SIMT?VORT_SLOW:1)*(1-(typeof slowOf==='function'?slowOf(m):0))).addScaledVector(m.kick,dt); m.kick.multiplyScalar(Math.exp(-3*dt)); }
    /* 파편화된 운석: FRAG_STEP 움직일 때마다 한 조각씩 떨어져 나감 (−10) */
    if(m.frag>0){ m.fragD=(m.fragD||0)+m.v.length()*dt;
      if(m.fragD>=FRAG_STEP){ m.fragD-=FRAG_STEP; m.frag--; const ow=CUR; CUR=m.fragOw||player; burst(m.p,'#d9b07a',5,.7); hitMeteor(m); CUR=ow; if(m.dead) continue; } }
    m.o.rotation.x+=m.spin.x*dt; m.o.rotation.y+=m.spin.y*dt;
    if(m.flash>0){ m.flash=Math.max(0,m.flash-dt*6); m.o.material.emissiveIntensity=METLOOK.glow+m.flash*.22; }   /* 운석 기본 밝기 METLOOK.glow + 맞으면 번쩍 */
    const pmul=metPunchStep(m,dt);
    m.o.scale.setScalar(m.r*(.74+.26*Math.min(1,m.hp/(m.hp1||m.size/10)))*entryScale(m)*pmul); entryHeat(m);   /* FX-001: 지구 가까이 겉모습만 작아지며 달아오름 */
    if(m.trail.length){ for(let i=m.trail.length-1;i>0;i--) m.trail[i].position.lerp(m.trail[i-1].position,.5); m.trail[0].position.copy(m.p); }
    if(Math.hypot(m.p.x,m.p.z)>(BENCH?SPAWN.benchRemove:SPAWN.removeR)){ if(BENCH && m.kickBy===player && BENCH.T>=BENCH.warm) BENCH.hits+=Math.max(0,m.hp); removeMeteor(m); continue; } /* 밀어내서 쫓아낸 운석은 남은 체력만큼 처리한 걸로 침 */ // 밀려서 화면 밖으로 나간 운석은 지우고 새로 뿌림 (안 지우면 운석 수가 꽉 차서 새 운석이 안 옴)
    if(Math.hypot(m.p.x,m.p.z)<6.7+m.r*.5){ if(!(GAME.on&&(GAME.cleared||GAME.over))) shield=Math.max(0,shield-(m.edmg??m.size/10*2)*(GAME.on?(diffX().edmg??1):1));   /* 12-30 23:01 디렉터: 클리어·게임오버 뒤 계속 놀 때는 지구 % 안 줄어듦 */   /* DIF-001 난이도별 지구 피해 배수 */ if(m.mx==='rvb'&&typeof RVBSTAT!=='undefined') RVBSTAT.earth++; burst(m.p,'#ff4650',14,1.2); impactFx(m); if(PERF.coreSix)SFXPHYS.coreCue('earth',0,m.p); EHITS.push({a:Math.atan2(m.p.z,m.p.x),t:SIMT});   /* 지구 맞음: 빨간 불꽃 + 레이더에 맞은 방향 표시 */ removeMeteor(m); if(shield<=0){ if(GAME.on&&!GAME.practice) gameEnd(false,'지구 보호막이 깨졌어요'); else shield=100; } }
  }
  for(let i=M.length-1;i>=0;i--) if(M[i].dead) M.splice(i,1);

  impactStep(dt); ringWaveStep(dt); araStep(dt); if(typeof bladeShieldStep==='function') bladeShieldStep(dt); hitRingStep(dt); shoveStep(dt); ballStep(dt); sparkleStep(dt); siaStep(dt); taeStep(dt); hnStep(dt); uriStep(dt); yunoStep(dt); if(typeof hpStep==='function') hpStep(dt);
  for(const f of FX){ f.life-=dt; const q=1-f.life/f.max;
    if(f.kind==='boom'){ f.o.scale.setScalar(.5+f.R*Math.sqrt(q)); f.f.scale.setScalar(.5+f.R*Math.sqrt(q)); f.o.material.opacity=.85*(1-q); f.f.material.opacity=.2*(1-q); }
    else { const sc=f.vort?f.R*(1+.04*Math.sin(q*40)):f.R*(1-q*.6); f.o.scale.setScalar(sc); f.f.scale.setScalar(sc); f.o.rotation.y+=dt*6; if(f.vort) vortexStep(f,dt); f.o.material.opacity=.7*(1-q); f.f.material.opacity=.16*(1-q);
      for(const m of M){ const dx=f.p.x-m.p.x, dz=f.p.z-m.p.z, d=Math.hypot(dx,dz); if(f.vort&&d<f.R+m.r){ m.slowT=SIMT+.15; m.pressT=SIMT+CRUSH.hold; m.pressBy=f.vort.owner||player; } if(d<f.R&&d>.4){ const sp=(f.vort?VORT_PULL:(f.pull||5))*(d/f.R), mv=Math.min(d,sp*dt); if(f.vort&&HNCAP.maxOnly){ if(m._vpT!==SIMT||mv>m._vpM){ m._vpT=SIMT; m._vpM=mv; m._vpX=dx/d*mv; m._vpZ=dz/d*mv; } } else { m.p.x+=dx/d*mv; m.p.z+=dz/d*mv; } } } }  /* 소용돌이: 한 점으로 확 모으지 않고, 범위 안 운석을 느리게 + 살살 끌어옴 */
    if(f.life<=0){ scene.remove(f.o); scene.remove(f.f); if(f.sh) scene.remove(f.sh); f.o.material.dispose(); f.f.material.dispose(); f.dead=true; } }
  if(HNCAP.maxOnly) for(const m of M) if(m._vpT===SIMT&&!m.dead){ m.p.x+=m._vpX; m.p.z+=m._vpZ; m._vpT=-1; }   /* 겹친 회오리 끌림: 제일 센 것 하나만 */
  for(let i=FX.length-1;i>=0;i--) if(FX[i].dead) FX.splice(i,1);
  for(const q of PULLS){ q.life-=dt; for(const m of M){ if(m.dead||m.bladeOnly) continue; const dx=q.x-m.p.x, dz=q.z-m.p.z, d=Math.hypot(dx,dz); if(d<q.R&&d>.3){ const mv=Math.min(d,q.v*(d/q.R)*dt); m.p.x+=dx/d*mv; m.p.z+=dz/d*mv; } } }
  for(let i=PULLS.length-1;i>=0;i--) if(PULLS[i].life<=0) PULLS.splice(i,1);

  let kids=0;
  if(BOSSES.length) metXBossGC();
  for(const b of B){ if(b.dead) continue; CUR=b.owner;
    if(b.kid) kids++;
    /* 집속 지뢰 달려듦: 가까이 온 운석이 갈 자리를 앞질러 겨눠 딱 한 번 직선으로 (휘지 않음, 오각 유도와 구분). 빗나가면 끝 */
    if(b.hover && !b.dashed && (MINESEEK||b.mseek)){ const m=nearest(b.p,MINEDASH.R*b.mf); if(m){ const sp=MINEDASH.sp, t=Math.hypot(m.p.x-b.p.x,m.p.z-b.p.z)/sp;
      const tx=m.p.x+(m.v.x+m.kick.x)*t, tz=m.p.z+(m.v.z+m.kick.z)*t; b.hover=false; b.dashed=true; b.v.set(tx-b.p.x,0,tz-b.p.z).normalize().multiplyScalar(sp); b.life=0; b.max=MINEDASH.life; } }
    if(b.mix && !b.kid) mixFly(b,dt);
    parentStep(b,dt);
    if(b.t===0 && !b.kid){ const m=homeTarget(b,40); if(m) b.tAcc=(b.tAcc||0)+steer(b,m,b.turn,dt);
      /* 유도: 비행 거리를 구간 수로 나눠 각 지점에서 남은 자탄의 HSHED만큼 뿜고, 뿜은 반대쪽으로 꺾음 (좌우 번갈아) → S자로 조준점까지 */
      b.dist=(b.dist||0)+b.s*dt; if(!b.R0) b.R0=b.max*b.s;
      while(b.seg<HSEG-1 && b.dist>=b.R0*(b.seg+1)/HSEG){ b.seg++; if(b.budget<=0) continue; const side=b.seg%2?1:-1, k=Math.max(1,Math.ceil(HSHED*b.budget));
        const bb=bundles(k,b.bs), c=bb.length; const P0=b.p.clone(), V0=b.v.clone(); bb.forEach((n,i)=>soon(()=>spawnBullet(0,P0,rotY(V0,-side*(70+(c>1?40*i/(c-1):0))+(Math.random()-.5)*10),{kid:true,n,home:true,sp:14,life:1.6})));
        const bf=b.budget; shed(b,k); thrust(b,k/Math.max(1,bf)); b.v.copy(rotY(b.v,side*HVEER)); } } // 유도: 비행 중 자탄
    if(b.home){ const m=homeTarget(b,30); if(m) steer(b,m,4,dt); }
    if(b.curl) b.v.applyAxisAngle(UP,b.curl*dt);
    /* 집속: 비행 거리를 (묶음 수+1)로 나눈 지점마다 자탄의 CDROP만큼씩 자주 떨굼 (원작 간격, 살짝 흔들림). 옆으로 튀어나가 천천히 내려앉음 */
    if(b.groups && !(STAGE.on && STAGE.types.includes(6))){ const q=b.life/b.max; if(b.nextQ===undefined) b.nextQ=(1+(Math.random()-.5)*.3)/(b.groups+1);
      while(b.drop<b.groups && b.budget>0 && q>=b.nextQ){ b.drop++; b.nextQ=(b.drop+1+(Math.random()-.5)*.3)/(b.groups+1);
        /* 날아가며 뿌리는 몫 = 처음 자탄 × CLUSTER.drop (나머지는 맞힌 자리에 직사로 토해냄). 묶음마다 고르게 */
        const dTot=Math.floor(b.kn*CLUSTER.drop), dLeft=Math.max(0,dTot-(b.kn-b.budget)), k=b.drop>=b.groups?dLeft:Math.min(dLeft,Math.ceil(dTot/b.groups));
        if(k<=0) continue;
        const bb=bundles(k,b.bs), P0=b.p.clone(), V0=b.v.clone(), F=clf(6,b.vol); let side=Math.random()<.5?1:-1;
        const bf=b.budget; shed(b,k); thrust(b,k/Math.max(1,bf)); bb.forEach(nn=>{ side=-side; const sd=side; soon(()=>spawnBullet(6,P0,clDir(V0,sd),{kid:true,noJit:true,n:nn,mine:true,sp:clSp(),life:.9,drag:3.2,mf:F})); }); } } // 집속: 비행 중 자탄
    if(b.drag) b.v.multiplyScalar(Math.exp(-b.drag*dt));
    if(b.stuck){ if(!b.stuck.dead) b.p.set(b.stuck.p.x,1.2,b.stuck.p.z); }
    else { const gr=Math.hypot(b.p.x,b.p.z);   /* 지구 중력: 탄이 지구를 뚫지 않고 둘레를 돌며 휘어 나감 */
      if(gr<GRAV.R){ const ux=b.p.x/(gr||1), uz=b.p.z/(gr||1), rr=Math.max(gr,GRAV.r0), sp=b.v.length(), a=GRAV.K/(rr*rr)*dt*Math.min(1.5,(sp/GRAV.vRef)**2); b.vs0=b.vs0||sp; b.v.x-=ux*a; b.v.z-=uz*a;
        const vl=b.v.length(), cap=Math.max(sp,b.vs0*GRAV.maxK), lo=Math.min(sp,cap), nl=Math.max(lo,Math.min(cap,vl)); if(vl>0) b.v.multiplyScalar(nl/vl); }   /* 속도는 안 줄어듦 (붙잡지 않고 보냄) */
      b.p.addScaledVector(b.v,dt); b.trav+=b.v.length()*dt;
      const g2=Math.hypot(b.p.x,b.p.z); if(g2<GRAV.r0){ const ux=b.p.x/(g2||1), uz=b.p.z/(g2||1), vr=b.v.x*ux+b.v.z*uz; b.p.x=ux*GRAV.r0; b.p.z=uz*GRAV.r0; if(vr<0){ const s0=b.v.length(); b.v.x-=ux*vr; b.v.z-=uz*vr; const s1=b.v.length(); if(s1>0) b.v.multiplyScalar(s0/s1); } } }   /* 표면에 닿으면 속도 그대로 미끄러져 돎 */
    b.rot+=dt*(b.t===3?14:2.2);
    if(b.o) bSpin(b.o,b);   /* 12-29 11:40 디렉터: 날아가는 방향 축으로 좌·우 롤링 (별·수리검은 팽이처럼 납작하게 돎) */
    if(b.o&&!b.kid&&BSTRETCH.on&&!BSPIN.flat.includes(b.t)) bulletStretch(b,dt);   /* 별·수리검은 안 늘림 (12-29 11:40) */ else if(b.o&&!b.o.matrixAutoUpdate) b.o.matrixAutoUpdate=true;
    if(b.halo){ b.halo.position.set(b.p.x,.95,b.p.z); b.halo.rotation.y=b.rot*.3; }
    if(!b.stuck&&BOSSES.length) metXField(b);   /* 보스 탱고 자기장 */
    if(!b.stuck) forNear(b.p,m=>{ checks++; if(b.hit.has(m)||m.bladeOnly) return false;
      if(m.dashT&&typeof dashBlock==='function'&&Math.hypot(m.p.x-b.p.x,m.p.z-b.p.z)<m.r+b.hitR&&dashBlock(m,b)) return false;   /* 돌진 중: 탄 튕김 */
      if(m.shield&&b.kid&&m.shield.st!=='open'&&Math.hypot(m.p.x-b.p.x,m.p.z-b.p.z)<m.r*1.32+b.hitR){ HITB=b; const bl=shieldKid(m,b.n||1,b); HITB=null; if(bl) return false; }   /* 보호막: 자탄은 막 표면에서 튕김 */
      if(Math.hypot(m.p.x-b.p.x,m.p.z-b.p.z)<m.r+b.hitR){ b.hit.add(m); hitRing(b,m); HITB=b; const r_=onHit(b,m); HITB=null; if(!r_&&b.pcs&&PMULTI.on&&(PMULTI.mode==='gap'||b.t!==2||b.kid)) pierceQ(b,m); return r_; } return false; });
    if(b.dead) continue;
    if(b.p.x*b.p.x+b.p.z*b.p.z>OFF_R*OFF_R){ kill(b); continue; } // 화면 밖으로 나간 탄은 버림
    b.life+=dt;
    if(b.life>=b.max){ if(b.mine&&!b.hover&&!b.dashed){ b.hover=true; b.drag=0; b.v.set(0,0,0); b.life=0; b.max=1.6*b.mf; if(SPLIT.on&&b.kid&&b.n>1) kidSplit(b,SPLIT.floorMax,SPLIT.floorR); }   /* 바닥에 떨어지면 묶음 풀어 낱개로 깔림 */ else ending(b); }
  }
  for(let i=B.length-1;i>=0;i--) if(B[i].dead) B.splice(i,1);
  peakKids=Math.max(peakKids,kids); LASTKIDS=kids;

  // 인스턴싱된 자탄 그리기
  const cnt=[0,0,0,0,0,0,0,0], pc=[0,0,0,0,0,0,0,0];
  for(const b of B){ if(b.o) continue;
    if(b.n>1){ const k=pc[b.t]; if(k>=PCAP) continue; pc[b.t]++;   // 묶음: 납작 원반 3층(위 작은 원 → 아래 큰 원, 아래로 갈수록 어두움), 누워서 날아감 + 바닥에 어두운 판정 원
      dummy.position.copy(b.p); dummy.rotation.set(0,b.rot*2,0);   /* 원반·카드처럼 납작하게 누워서 옆으로 날아감 (살짝 돎) */ dummy.scale.setScalar(PUCK.vs); dummy.updateMatrix(); INSTP[b.t].setMatrixAt(k,dummy.matrix);
      dummy.position.set(b.p.x,PUCK.judgeY,b.p.z); dummy.quaternion.set(0,0,0,1); dummy.scale.setScalar(b.hitR); dummy.updateMatrix(); INSTJ[b.t].setMatrixAt(k,dummy.matrix);
      continue; }
    const i=cnt[b.t]; if(i>=ICAP) continue; cnt[b.t]++;
    dummy.position.copy(b.p); bSpin(dummy,b); dummy.scale.setScalar(1); dummy.updateMatrix(); INSTM[b.t].setMatrixAt(i,dummy.matrix); }
  INSTM.forEach((m,i)=>{ m.count=cnt[i]; gpuUp(m.instanceMatrix,cnt[i],16); });   /* OPT-VIS-001: 쓰는 만큼만 GPU로 */
  INSTP.forEach((m,i)=>{ m.count=pc[i]; gpuUp(m.instanceMatrix,pc[i],16); }); INSTJ.forEach((m,i)=>{ m.count=OPTVIS.judge?pc[i]:0; if(OPTVIS.judge) gpuUp(m.instanceMatrix,pc[i],16); });

}
const hud=$('#hud'), hg=hud.getContext('2d'), EHITS=[];
/* 12-29 09:41 디렉터: 주입 순서 전부(본체 + 주입 24번)를 핸들 옆 빈 곳에 — 화면 아래 줄부터, 왼쪽→오른쪽 8개씩, 최대 4줄. 부착 말은 자기 기호가 처음 나온 칸보다 뒤(오른쪽·윗줄) 효과를 받음 */
const padEl=document.getElementById('pad'); let _padR=null, _padT=0;
function orderGrid(W,H){ const now=performance.now(); if(!_padR||now-_padT>500){ _padR=padEl.getBoundingClientRect(); _padT=now; } const P=_padR; if(!P.width) return;
  const lh=document.body.classList.contains('lh'), G=GAUGE2, x0=lh?G.gridPad:P.right+G.gridGap, x1=lh?P.left-G.gridGap:W-G.gridPad, cell=Math.min(G.gridMax,(x1-x0)/8); if(cell<8) return;
  const seq=[sel].concat(SEQ).slice(0,32), sz=cell*.72, yb=P.bottom-cell*.5; hg.save(); hg.globalAlpha=.92;
  seq.forEach((t,i)=>{ const col=i%8, row=i/8|0, x=x0+cell*(col+.5), y=yb-row*cell; if(i===0){ hg.strokeStyle='rgba(243,230,212,.55)'; hg.lineWidth=1; hg.strokeRect(x-cell*.46,y-cell*.46,cell*.92,cell*.92); } symShape(hg,t,x,y,sz,TYPES[t].c); });
  hg.restore(); }
/* 01-01 디렉터: 오른쪽 세로 두 줄 — 안쪽 = 장착줄, 바깥 = 주입줄 (둘 다 아래가 먼저). 장착한 말은 주입줄에서 같은 말이 처음 나온 칸부터 그 위 주입을 받음(지금 규칙 그대로):
   그 칸에 장착 말 색 테두리 + 장착 아이콘에서 잇는 선 하나 + 그 위로 같은 색 띠. 받을 게 없는 장착은 흐리게. 같은 것 연속이면 ×n 으로 묶음. 왼손 모드면 왼쪽 가장자리 */
function groupRuns(a,keepFirst){ const g=[]; a.forEach((t,i)=>{ const l=g[g.length-1]; if(l&&l.t===t&&!(keepFirst&&l.i0===0)) { l.n++; l.i1=i; } else g.push({t,n:1,i0:i,i1:i}); }); return g; }
/* ×n 묶음 표시: 아이콘 오른쪽 아래 작은 숫자 (테두리 있는 어두운 원) */
function runBadge(n,x,y,cell){ const r=cell*.3, bx=x+cell*.36, by=y+cell*.3; hg.save(); hg.globalAlpha=.95; hg.fillStyle='rgba(11,20,40,.85)'; hg.beginPath(); hg.arc(bx,by,r,0,6.29); hg.fill(); hg.fillStyle='#f3e6d4'; hg.font=`bold ${Math.max(8,cell*.4)|0}px sans-serif`; hg.textAlign='center'; hg.textBaseline='middle'; hg.fillText(n,bx,by+.5); hg.restore(); }
function orderCols(W,H){ const now=performance.now(); if(!_padR||now-_padT>500){ _padR=padEl.getBoundingClientRect(); _padT=now; } const P=_padR; if(!P.width) return;
  const G=GAUGE2, lh=document.body.classList.contains('lh'), seq=[sel].concat(SEQ), ig=groupRuns(seq,true), att=(typeof ATTS!=='undefined'?ATTS:[]), ag=groupRuns(att,false);
  const rows=Math.max(ig.length,ag.length,1), yb=P.bottom-6, top=H*G.colTop, cell=Math.min(G.colCell,(yb-top)/rows); if(cell<9) return;
  const dir=lh?1:-1, injX=lh?G.colPad+cell*.5:W-G.colPad-cell*.5, attX=injX+dir*cell*G.colGapK, rowY=k=>yb-cell*(k+.5), sz=cell*.72;
  hg.save(); hg.font=`${Math.max(8,cell*.42)|0}px sans-serif`; hg.textAlign='center'; hg.textBaseline='alphabetic';
  hg.globalAlpha=.55; hg.fillStyle='#f3e6d4'; const hy=rowY(rows-1)-cell*.75; hg.fillText('주입',injX,hy); if(ag.length) hg.fillText('장착',attX,hy); hg.globalAlpha=1;
  const gOf=i=>ig.findIndex(g=>i>=g.i0&&i<=g.i1), seen=[];
  ag.forEach((a,k)=>{ const pos=seq.indexOf(a.t), gets=pos>=0&&pos<seq.length-1; a.gets=gets; if(!gets||seen.includes(a.t)) return; const bi=seen.length; seen.push(a.t); const gi=gOf(pos), col=TYPES[a.t].c, y0=rowY(gi), ya=rowY(k);
    const bx=injX+dir*(cell*.62+bi*G.colBand*1.6); hg.strokeStyle=col; hg.globalAlpha=.55; hg.lineWidth=G.colBand; hg.beginPath(); hg.moveTo(bx,y0); hg.lineTo(bx,rowY(ig.length-1)-cell*.4); hg.stroke();   /* 받는 범위 띠 */
    hg.globalAlpha=.85; hg.lineWidth=1.5; hg.beginPath(); hg.moveTo(attX-dir*cell*.45,ya); hg.lineTo(bx,y0); hg.lineTo(injX+dir*cell*.5,y0); hg.stroke();   /* 장착 → 시작 칸 */
    hg.lineWidth=2; hg.strokeRect(injX-cell*.48,y0-cell*.48,cell*.96,cell*.96); });   /* 시작 칸 테두리 */
  hg.globalAlpha=.95; ig.forEach((g,k)=>{ const y=rowY(k); if(g.i0===0){ hg.strokeStyle='rgba(243,230,212,.6)'; hg.lineWidth=1; hg.strokeRect(injX-cell*.46,y-cell*.46,cell*.92,cell*.92); } symShape(hg,g.t,injX,y,sz,TYPES[g.t].c); if(g.n>1) runBadge(g.n,injX,y,cell); });
  ag.forEach((a,k)=>{ const y=rowY(k); hg.globalAlpha=a.gets?.95:.35; symShape(hg,a.t,attX,y,sz,TYPES[a.t].c); if(a.n>1) runBadge(a.n,attX,y,cell); });
  hg.restore(); }
/* 말 기호(작게): 0 오각 · 1 원 · 2 세모 · 3 수리검(4갈래) · 4 별 · 5 네모 · 6 팔각 · 7 육각 */
function symShape(g,t,x,y,s,col){ g.save(); g.translate(x,y); g.fillStyle=col; g.strokeStyle='rgba(11,20,40,.7)'; g.lineWidth=1; g.beginPath();
  const poly=(n,r,rot)=>{ for(let k=0;k<n;k++){ const a=rot+k*2*Math.PI/n; k?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r); } g.closePath(); };
  const star=(n,r1,r2,rot)=>{ for(let k=0;k<n*2;k++){ const a=rot+k*Math.PI/n, r=k%2?r2:r1; k?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r); } g.closePath(); };
  const r=s*.6, up=-Math.PI/2;
  if(t===0) poly(5,r,up); else if(t===1) g.arc(0,0,r*.9,0,6.29); else if(t===2) poly(3,r*1.1,up); else if(t===3) star(4,r*1.1,r*.35,Math.PI/4); else if(t===4) star(5,r*1.1,r*.45,up); else if(t===5) poly(4,r*1.05,Math.PI/4); else if(t===6) poly(8,r,Math.PI/8); else poly(6,r,up);
  g.fill(); g.stroke(); g.restore(); }
/* 탄 회전 (BSPIN.mode): 'roll' = 날아가는 방향을 바라본 채 그 축으로 좌·우 롤링, flat(별·수리검)은 위에서 보는 팽이 회전 / 'old' = 예전 뒤로 덤블링 */
function bSpin(o,b){ const r=b.rot*(b.sd||1);
  if(BSPIN.mode==='old'){ o.rotation.order='XYZ'; o.rotation.set(b.rot*.6,b.rot,0); return; }
  if(BSPIN.flat.includes(b.t)){ o.rotation.order='XYZ'; o.rotation.set(0,r,0); return; }
  const v=b.v; if(v&&(v.x||v.z)) b.hd=Math.atan2(v.x,v.z); o.rotation.order='YXZ'; o.rotation.set(0,b.hd||0,r); }
/* RATE-002 교차 발사 (12-29): 같은 종류로 부착한 총 n개는 간격÷n 만큼 서로 엇갈려 쏨 (같이 준비돼도 바로 앞 발사에서 간격÷n 이 지나야 쏨) */
function attGap(u,x){ if(!XFIRE.on) return true; const d=u.userData, L=d._xl||(d._xl={}), n=(d.att||[]).filter(y=>y.t===x.t).length; if(n<2) return true; const dt0=SIMT-(L[x.t]??-1e9); return dt0<0||dt0>=TYPES[x.t].cd/FIRE/(x.fr||1)/n*XFIRE.k; }   /* 새 판에서 시간이 되감기면(dt0<0) 막지 않음 */
function attMark(u,x){ const d=u.userData; (d._xl||(d._xl={}))[x.t]=SIMT; }
function drawHud(dt){ const dpr=Math.min(devicePixelRatio,2), W=innerWidth, H=innerHeight; if(hud.width!==W*dpr||hud.height!==H*dpr){ hud.width=W*dpr; hud.height=H*dpr; }
  hg.setTransform(dpr,0,0,dpr,0,0); hg.clearRect(0,0,W,H);
  if(GAUGE2.order==='grid'&&GAME.on&&SEQ.length&&typeof padEl!=='undefined') orderGrid(W,H);
  if(GAUGE2.order==='cols'&&GAME.on&&(SEQ.length||(typeof ATTS!=='undefined'&&ATTS.length))&&typeof padEl!=='undefined') orderCols(W,H);
  /* 지구 보호막 수치: 조준원 안에 있던 걸 지구로 옮김 — 지구 둘레 가는 고리(남은 만큼 파랑) + 위에 % */
  if(GAME.on&&!BENCH){ const ec=toScreen(0,0,0), ee=toScreen(PULSE.shieldR*.98,0,0), er=Math.max(20,Math.hypot(ee.x-ec.x,ee.y-ec.y)), f=Math.max(0,shield)/100, pct=Math.max(0,Math.round(shield));
    hg.lineWidth=2.5; hg.strokeStyle='rgba(70,95,120,.55)'; hg.beginPath(); hg.arc(ec.x,ec.y,er,0,6.29); hg.stroke();
    hg.strokeStyle=pct>30?'#5ec8ff':'#ff7a80'; hg.beginPath(); hg.arc(ec.x,ec.y,er,-Math.PI/2,-Math.PI/2+Math.PI*2*f); hg.stroke();
    hg.fillStyle=pct>30?'#cfeeff':'#ff9aa0'; hg.font='300 15px Jost,sans-serif'; hg.textAlign='center'; hg.fillText(pct+'%',ec.x,ec.y-er-9);
    if(!GAME.cleared){ const left=Math.max(0,GAMECFG.round-SIMT); hg.fillStyle='rgba(243,230,212,.9)'; hg.font='300 18px Jost,sans-serif'; hg.fillText(Math.floor(left/60)+':'+String(Math.floor(left%60)).padStart(2,'0')+' Sec',ec.x,ec.y-er-30); }   /* 클리어 뒤엔 남은 시간 숨김 */
    if(GAME.dead){ const n=Math.max(1,Math.ceil(GAME.deadT-SIMT)), f=(GAME.deadT-SIMT)%1, sz=Math.round(er*1.1*(1+.12*f));   /* 22:48 디렉터: 쓰러지면 지구 가운데 부활 카운트다운 (깔끔한 글씨) */
      hg.save(); hg.textAlign='center'; hg.textBaseline='middle'; hg.font=`200 ${sz}px Jost,sans-serif`; hg.shadowColor='rgba(0,10,30,.75)'; hg.shadowBlur=14; hg.fillStyle='rgba(255,255,255,.96)'; hg.fillText(String(n),ec.x,ec.y+sz*.04); hg.restore(); } }   /* 남은 시간: 지구 위 (디렉터 2026-12-22, 예전엔 목표원 위) */
  if(!TGT||BENCH) return;
  tScr=toScreen(TGT.x,TGT.z); const c=toScreen(TGT.x,TGT.z,.05),   /* 그림은 조준원과 같은 높이로 (큰 원·레이더·조준원 가운데가 딱 맞게) */ R=gripPx(), AP=aimPoint(), ps=toScreen(player.position.x,player.position.z,player.position.y), as=toScreen(AP.x,AP.z,.05);
  const fade=(touching||!relT?1:Math.max(0,Math.min(1,LINGER-(performance.now()-relT)/1000)))*(typeof hexEl!=='undefined'&&!hexEl.hidden?HEX.dim:1);   /* 업글창이 떠 있으면 레이더·호·줄은 흐리게 (칸이 잘 보이게) */
  // 반쪽 돌리기: 잡은 반쪽은 손가락 쪽을 향하고, 끄는 방향으로 기울어짐 (빨강을 아래로 잡고 왼쪽으로 끌면 우회전)
  // 회전: 가만히 있으면 중립(잡은 반쪽이 아래). 원이 옆으로 움직이는 동안만 기울어짐: 빨강 잡고 왼쪽 = 우회전, 파랑 잡고 왼쪽 = 좌회전. 멈추면 다시 아래로
  { const vx=touching?fv.x:0, lean=Math.max(-1,Math.min(1,vx/450))*(Math.PI*70/180), want=Math.PI/2+(held===1?-1:1)*lean, d=Math.atan2(Math.sin(want-heldAng),Math.cos(want-heldAng)); heldAng+=d*(1-Math.exp(-9*dt)); fv.x*=Math.exp(-5*dt); fv.y*=Math.exp(-5*dt); }
  const blueC=held===1?heldAng+Math.PI:heldAng;
  hg.save(); hg.globalAlpha=fade; hg.translate(c.x,c.y);
  for(const [side,mid,col] of [[0,blueC,'66,186,255'],[1,blueC+Math.PI,'255,102,94']]){ const on=touching&&held===side;
    hg.beginPath(); hg.moveTo(0,0); hg.arc(0,0,R,mid-Math.PI/2,mid+Math.PI/2); hg.closePath(); hg.fillStyle=`rgba(${col},${on?.2:.05})`; hg.fill();
    hg.strokeStyle=`rgba(${col},${on?.95:.4})`; hg.lineWidth=on?4:2; hg.beginPath(); hg.arc(0,0,R,mid-Math.PI/2,mid+Math.PI/2); hg.stroke(); }
  hg.setLineDash([5,8]); hg.strokeStyle='rgba(240,246,255,.38)'; hg.lineWidth=1.5; const dx=Math.cos(blueC+Math.PI/2)*R, dy=Math.sin(blueC+Math.PI/2)*R; hg.beginPath(); hg.moveTo(-dx,-dy); hg.lineTo(dx,dy); hg.stroke(); hg.setLineDash([]);
  hg.restore();
  hg.save(); hg.globalAlpha=fade;
  // 레이더 (큰 원 안): 가운데 = 지구, 지구를 두른 파란 선 = 지구 보호막 게이지, 빨간 점 = 운석, 지구가 맞은 방향에 빨간 불꽃, 작은 크림 점 = 내 말
  { const MR=RADAR.R, q=R*.9/MR, er=Math.max(RADAR.e0,Math.min(RADAR.e1,R*RADAR.ek));   /* 가운데 지구 = 조준원 (한 고리): 큰 원 크기에 맞춰 키움 */
    const ring=er+4, rm=d=>d<=RADAR.hitR?ring*d/RADAR.hitR:ring+(R*.92-ring)*Math.min(1,(d-RADAR.hitR)/(MR-RADAR.hitR));   /* 거리 → 레이더 반지름: 운석이 지구에 부딪히는 거리 = 딱 지구 고리 (안쪽은 실제 비율, 바깥은 압축) */
    hg.fillStyle='#ff5a6acc'; for(const m of M){ if(m.dead) continue; const d=Math.hypot(m.p.x,m.p.z); if(d>MR) continue; const d2=Math.max(0,d-m.r*.5), k=rm(d2)/(d||1); hg.beginPath(); hg.arc(c.x+m.p.x*k,c.y+m.p.z*k,Math.max(1.8,Math.min(5,m.r*1.2)),0,6.29); hg.fill(); }   /* 운석 가장자리가 고리에 닿는 순간 = 실제로 지구에 부딪히는 순간 */
    hg.strokeStyle=LOCK?'rgba(150,110,80,.7)':'rgba(70,95,120,.75)'; hg.lineWidth=3.5; hg.beginPath(); hg.arc(c.x,c.y,er+4,0,6.29); hg.stroke();   /* 조준원 = 지구 고리. 깎인 부분은 채도·밝기 낮은 회청색 (잠금이면 어두운 주황) → 남은 파랑과 확 구분 */
    /* 지구 보호막 게이지·% 는 진짜 지구 둘레로 옮김 (위 drawHud 맨 앞) */
    for(let j=EHITS.length-1;j>=0;j--){ const h=EHITS[j], age=SIMT-h.t; if(age>RADAR.flare||age<0){   /* 다시 시작하면 시간이 0으로 돌아가니 옛 기록은 버림 (선이 길게 뻗던 버그) */ EHITS.splice(j,1); continue; } const a=1-age/RADAR.flare, x=c.x+Math.cos(h.a)*(er+4), y=c.y+Math.sin(h.a)*(er+4);
      hg.strokeStyle=`rgba(255,70,80,${a})`; hg.lineWidth=3; hg.beginPath(); for(let s=-1;s<=1;s++){ const b=h.a+s*.35; hg.moveTo(x,y); hg.lineTo(x+Math.cos(b)*(8+6*a),y+Math.sin(b)*(8+6*a)); } hg.stroke(); }
    const pd=Math.hypot(PL.x,PL.z)||1, pk=rm(pd)/pd, px=PL.x*pk, pz=PL.z*pk; if(Math.hypot(px,pz)<R){ hg.fillStyle='#f3e6d4'; hg.beginPath(); hg.arc(c.x+px,c.y+pz,2.5,0,6.29); hg.fill(); } }
  // 조준원 (작은 원)
  const ar=Math.abs(toScreen(AP.x+aimR(),AP.z,.05).x-as.x)||20; hg.strokeStyle=LOCK?'#ffc18d':'#76ebd0'; hg.lineWidth=2.5;    /* 조준원은 레이더 가운데 지구 고리가 대신함 (둘이 한 고리) */
  hg.beginPath(); hg.moveTo(as.x-8,as.y); hg.lineTo(as.x+8,as.y); hg.moveTo(as.x,as.y-8); hg.lineTo(as.x,as.y+8); hg.stroke();
  // 줄: 한 가닥. 말 밑에서 시작해 조준원으로, 진행 방향으로 휨. 평소 하늘색 · 부스터 주황 · 사격 노랑 · 부딪힐 것 같으면 빨강 깜빡
  const reach=Math.min(Math.hypot(AP.x-PL.x,AP.z-PL.z)*.55,14)*Math.min(1,pSpd/3+.2), cw=toScreen(PL.x+Math.cos(pHead)*reach,PL.z+Math.sin(pHead)*reach,.05);
  const boosting=cycleStrike()?BOOST4.active:boostKey&&!exhausted&&fuel>0, shooting=performance.now()-lastShotT<160;
  // 큰 원 위쪽 호 (안→밖): 부스터 · 탄 · 부스터 탄통 · 레벨업 경험치. 경험치 호 끝에 레벨. 그 위에 말 속도, 그 위에 남은 시간
  { const k=tankOf(player), ammo=Math.max(0,Math.min(1,k.p/Math.max(1,tankMax(player)))), xp=GAME.on?(GAME.lv+GAME.picks>=gameMaxLv()?1:Math.min(1,GAME.xp/xpNeed(GAME.lv+GAME.picks))):0;
    const arcs=[[fuel,exhausted?'#a0603a':'#ff9e42',boosting&&(!cycleStrike()||BOOST4.source==='normal')],[ammo,'#ffdc57',shooting],[btFill(),'#c9a7ff',cycleStrike()?boosting&&BOOST4.source==='reserve':BT.p>0],[xp,'#5eead4',GAME.on&&GAME.picks>0]];
    hg.lineCap='butt';
    if(GAUGE2.on){   /* 12-29 03:24 디렉터: 두 줄로 — 1줄 = 테두리 3등분(위 탄 · 왼쪽 부스터 탄 · 오른쪽 부스터), 2줄 = 위 반원 경험치 */
      const r1=R+7, r2=R+7+GAUGE2.gap, g=GAUGE2.gapDeg*Math.PI/180, D=Math.PI/180;
      const seg=(f,col,on,a0,a1,ccw)=>{ hg.globalAlpha=fade*.25; hg.strokeStyle='#f3e6d4'; hg.lineWidth=1; hg.beginPath(); hg.arc(c.x,c.y,r1,a0,a1); hg.stroke();
        if(f>0){ hg.globalAlpha=fade*(on?1:.75); hg.strokeStyle=col; hg.lineWidth=GAUGE2.w; hg.beginPath(); if(ccw) hg.arc(c.x,c.y,r1,a1,a1-(a1-a0)*f,true); else hg.arc(c.x,c.y,r1,a0,a0+(a1-a0)*f); hg.stroke(); } };
      seg(arcs[1][0],arcs[1][1],arcs[1][2],210*D+g,330*D-g,false);   /* 위: 탄 (왼→오) */
      seg(arcs[2][0],arcs[2][1],arcs[2][2],90*D+g,210*D-g,false);    /* 왼쪽: 부스터 탄 (아래→위) */
      seg(arcs[0][0],arcs[0][1],arcs[0][2],-30*D+g,90*D-g,true);     /* 오른쪽: 부스터 (아래→위) */
      const [f,col,on]=arcs[3]; hg.globalAlpha=fade*.25; hg.strokeStyle='#f3e6d4'; hg.lineWidth=1; hg.beginPath(); hg.arc(c.x,c.y,r2,Math.PI,Math.PI*2); hg.stroke();
      if(f>0){ hg.globalAlpha=fade*(on?1:.75); hg.strokeStyle=col; hg.lineWidth=GAUGE2.w; hg.beginPath(); hg.arc(c.x,c.y,r2,Math.PI,Math.PI+Math.PI*f); hg.stroke(); }
      if(GAUGE2.order==='arc'&&GAME.on&&SEQ.length){   /* 12-29 08:54 디렉터: 경험치 바 위에 주입 순서 기호 (왼쪽부터, 본체 먼저, 종류마다 처음 들어온 자리, 여러 번이면 작은 숫자) — 부착 말은 자기 기호 오른쪽 효과를 받음 */
        const seq=[sel].concat(SEQ), ord=[], cn=new Array(8).fill(0); for(const t of SEQ) cn[t]++; for(const t of seq) if(!ord.includes(t)) ord.push(t);
        const r3=r2+GAUGE2.iconOff, sz=GAUGE2.icon; hg.globalAlpha=fade*.95;
        ord.forEach((t,i)=>{ const an=Math.PI+(i+.5)*Math.PI/8, x=c.x+Math.cos(an)*r3, y=c.y+Math.sin(an)*r3; symShape(hg,t,x,y,sz,TYPES[t].c);
          if(cn[t]>1){ hg.fillStyle='rgba(243,230,212,.9)'; hg.font='600 8px Jost,sans-serif'; hg.textAlign='left'; hg.fillText(cn[t],x+sz*.55,y-sz*.45); } }); }
    } else arcs.forEach(([f,col,on],i)=>{ const r=R+7+i*6; hg.globalAlpha=fade*.25; hg.strokeStyle='#f3e6d4'; hg.lineWidth=1; hg.beginPath(); hg.arc(c.x,c.y,r,Math.PI,Math.PI*2); hg.stroke();
      if(f>0){ hg.globalAlpha=fade*(on?1:.75); hg.strokeStyle=col; hg.lineWidth=4; hg.beginPath(); hg.arc(c.x,c.y,r,Math.PI,Math.PI+Math.PI*f); hg.stroke(); } });
    const NL=GAUGE2.on?1:3, ST=GAUGE2.on?GAUGE2.gap:6; hg.globalAlpha=fade; const top=c.y-R-7-NL*ST-(GAUGE2.on&&GAUGE2.order==='arc'&&GAME.on&&SEQ.length?GAUGE2.iconOff+GAUGE2.icon:0);
    if(GAME.on){ const bx=c.x+R+7+NL*ST+2, by=c.y+3; hg.fillStyle=GAME.picks>0?'#5eead4':'rgba(243,230,212,.85)'; hg.beginPath(); hg.roundRect?hg.roundRect(bx-1,by-8,15,14,4):hg.rect(bx-1,by-8,15,14); hg.fill(); hg.fillStyle='#0b1428'; hg.font='600 10px Jost,sans-serif'; hg.textAlign='center'; hg.fillText(GAME.lv,bx+6.5,by+3); }
    hg.fillStyle='rgba(243,230,212,.9)'; hg.textAlign='center'; hg.font='300 13px Jost,sans-serif'; hg.fillText(pSpd.toFixed(1),c.x,top-10);
    /* 남은 시간은 지구 위로 옮김 */ }
   /* 줄 시작점 동그라미는 뺌 (콕핏과 겹쳐 보여서) */
  /* 지문: 손가락이 닿은 자리 (목표원은 여기서 대각선으로 떨어져 있음). 오른손 빨강 · 왼손 청록 */
  if(touching && lastF){ hg.save(); hg.globalAlpha=.8*fade; hg.strokeStyle=held===1?'#ff6b6b':'#5EEAD4'; hg.lineWidth=1.6; hg.translate(lastF.x,lastF.y); hg.rotate(held===1?-.35:.35);
    for(let i=0;i<7;i++){ const rx=5+i*3.6, ry=7+i*4.6, g=.5+((i*37)%5)*.12; hg.beginPath(); hg.ellipse(0,0,rx,ry,0,-Math.PI*.95+g*.3,Math.PI*.95-g*.2); hg.stroke(); }
    hg.restore(); }
  /* 줄이 말 밑으로 들어가게: 말 자리만 HUD를 지움 (시안처럼 말이 줄 위) */
  /* HUD 가 맨 위 (말·지구 자리를 지우지 않음) */
  // 줄: 한 가닥, 말 색. 부스터 버프 중일 때만 밝게
  { const lit=BUFF>.05; hg.globalAlpha=fade*(lit?.6+.4*BUFF:.45); hg.strokeStyle=TYPES[sel].c; hg.lineWidth=(lit?3:2.5)*(sel===2&&TRAIT.triWhip?.45:1);   /* 세모: 검이 줄을 따라가니 줄은 가늘게 */   /* 줄 = 말 색. 평소 은은하게, 부스터 버프 중이면 불 들어옴 */ hg.lineCap='round';
    hg.globalCompositeOperation='source-over'; const ex=cw.x-ps.x, ey=cw.y-ps.y, el=Math.hypot(ex,ey)||1, sr=Math.abs(toScreen(player.position.x+1.2,player.position.z,player.position.y).x-ps.x)||10; const x0=ps.x+ex/el*sr, y0=ps.y+ey/el*sr;   /* 말 몸통 가장자리에서 시작 */
    /* HP-001 (디렉터 12-25 18:31): 줄 = 체력 4칸 눈금. 곡선을 네 토막으로 나눠 남은 피만큼 켜고 깎인 칸은 꺼짐 */
    const N=40, P=[]; for(let i=0;i<=N;i++){ const u=i/N, a=(1-u)*(1-u), b=2*(1-u)*u, cc=u*u; P.push([a*x0+b*cw.x+cc*as.x,a*y0+b*cw.y+cc*as.y]); }
    const L=[0]; for(let i=1;i<=N;i++) L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])); const tot=L[N]||1, segs=HPCFG.max, gap=Math.min(6,tot*.04), hp=GAME.dead?0:(GAME.hp??segs), base=hg.globalAlpha;
    const at=s=>{ let i=1; while(i<N&&L[i]<s) i++; const f=(s-L[i-1])/((L[i]-L[i-1])||1); return [P[i-1][0]+(P[i][0]-P[i-1][0])*f,P[i-1][1]+(P[i][1]-P[i-1][1])*f]; };
    for(let k=0;k<segs;k++){ const s0=tot*k/segs+(k?gap/2:0), s1=tot*(k+1)/segs-(k<segs-1?gap/2:0); if(s1<=s0) continue; const on=k<hp;
      hg.globalAlpha=on?base*(hp<=1?1.6:1):base*.25; hg.strokeStyle=on?(hp<=1?'#ff7a7a':TYPES[sel].c):'#8090a8'; hg.beginPath(); let q=at(s0); hg.moveTo(q[0],q[1]);
      for(let i=1;i<N;i++) if(L[i]>s0&&L[i]<s1) hg.lineTo(P[i][0],P[i][1]); q=at(s1); hg.lineTo(q[0],q[1]); hg.stroke(); } }
  hg.restore();
}
function post(t0,dt,kids){
  drawHud(dt); trailsStep(dt); if(typeof BGFX!=='undefined') BGFX.step(dt);   /* BG-001 배경 깊이층 */ if(typeof artStep==='function') artStep(dt);
  for(const q of P){ if(q.life<=0) continue; q.life-=dt; q.m.position.addScaledVector(q.v,dt); q.v.y-=14*dt; q.m.rotation.x+=dt*7; q.m.scale.setScalar(Math.max(.01,q.life/.75)*q.s); if(q.life<=0) q.m.visible=false; }

  const t1=performance.now();
  if(!BENCH || BENCH.fr%8===0) { const st=typeof STU!=='undefined'&&STU.on; if(st&&STU.composer) STU.composer.render(); else renderer.render(st?STU.scene:scene,camera); }   /* 믹싱 확대 중엔 스튜디오 */
  const t2=performance.now();
  updMs+=t1-t0; renMs+=t2-t1;
  fa+=dt; fn++;
  if(fa>.5){
    const fps=Math.round(fn/fa); LABSTAT.fps=fps; LABSTAT.upd=updMs/fn; LABSTAT.ren=renMs/fn;   /* 발열 실험 패널 */
    $('#fps').textContent=fps+' fps'; $('#sh').textContent=shield+'%'; $('#sc').textContent=score; $('#mlv').textContent=metLv(); gameHudDraw();
    if(STRESS){ const info=renderer.info.render; $('#mini').textContent=fps+' fps · 탄 '+B.length+' · 부착 '+ATT+' / 주입 '+INJ;
      $('#meter').innerHTML=`<b>${fps} fps</b> · 계산 <b>${(updMs/fn).toFixed(1)}ms</b> · 그리기 준비 <b>${(renMs/fn).toFixed(1)}ms</b><br>`+
        `탄 <b>${B.length}</b> (자탄 <b>${kids}</b>, 최고 ${peakKids}) · 운석 <b>${M.length}</b><br>`+
        `본체 부피 <b>${MAINVOL.toFixed(1)}</b> (지름 ${(10*Math.cbrt(MAINVOL)).toFixed(0)}) · 자탄 <b>${[3,5,7].includes(sel)?Math.max(1,Math.floor(MAINVOL)):Math.max(0,Math.floor(MAINVOL)-1)}</b>/발 · ${RLM==='tank'?`탱크 <b>${player.userData.tank?player.userData.tank.p.toFixed(0):'-'}/${tankMax(player).toFixed(0)}</b> · 펌프 <b>${pump().toFixed(0)}</b>/초 · 연사 조절 ×${(1/(player.userData.slow||1)).toFixed(2)}${MODEL==='v2'?` · 연사 ×${MAINFR.toFixed(2)}`:''}`:`장탄 <b>${player.userData.mag?player.userData.mag.ammo:'-'}/${mainAmmo()}</b>`} · 부착 말 평균 부피 <b>${(player.userData.att&&player.userData.att.length)?(player.userData.att.reduce((a,x)=>a+x.vol,0)/player.userData.att.length).toFixed(1):'-'}</b><br>`+
        `자탄 한도 <b>${kidLimit()}</b>/말 · 초당 자탄 생성 <b>${TYPES.map((T,i)=>[T.n,KR[i]/fa]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]+' '+Math.round(x[1])).join(' · ')||'-'}</b><br>`+`그리기 호출 <b>${info.calls}</b> · 삼각형 <b>${Math.round(info.triangles/1000)}k</b><br>충돌 확인 <b>${Math.round(checks/1000)}k</b>회/프레임`; }
    fa=0; fn=0; updMs=0; renMs=0; KR.fill(0); }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
