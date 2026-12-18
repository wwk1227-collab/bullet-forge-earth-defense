// 본체 특성: 본 탄을 주입한 만큼 세지는 고유 능력 (다른 탄을 섞어도 됨). 숫자는 balance.js 의 TRAIT
// 1렙(주입 0)부터 쓸만하게. 부스터 능력이 켜져 있는 동안 말은 무적
// 파편(별) = 유성검: 부스터로 공짜로 뽑음. 닿을 때마다 탄통 탄을 써서 별 자탄이 터짐. 부스터 끝나고 잠깐 더 들고 있다 접힘. 주입할수록 굵고 오래 듦
// 관통(세모) = 휘는 검 (시험): 유성검과 같은 규칙, 세모 색, 선회하면 끝이 부드럽게 늦게 따라와 휨
// 나선(수리검) = 끌고 오기: 부스터 중 가까운 운석을 낚아채 말이 지나온 길을 따라오게 함, 끝나면 휙 놓음
// 산탄(네모) = 부스터 중 지나온 자리에 분신을 남김. 내가 쏠 때 분신도 한 번 같이 쏘고 사라짐
const mainInj=()=>GAME.on?GAME.gains.filter(g=>g.mode==='inject'&&g.id===sel).length:INJ;
let blade=null, bladeLen=0, swordT=0, drawn=false, swordW=1;
const PTR=[], SP=[], DRAG=[], BA=[], SWTR=[], SPB={last:0,w:0,b:0,v:0}; let bendO=null;
/* 휘는 검 그림: 마디마다 양옆 점 2개짜리 띠 */
function bendMesh(N){ const g=new THREE.BufferGeometry(), idx=[]; g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((N+1)*6),3)); for(let k=0;k<N;k++){ const a=k*2; idx.push(a,a+1,a+2, a+1,a+3,a+2); } g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:TYPES[2].c,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); m.frustumCulled=false; scene.add(m); return m; }
/* 세모 검 위 세모들: 윈도우 마우스 트레일처럼 — 납작한 밝은 세모가 검 따라 줄지어, 끝으로 갈수록 작고 흐려짐 */
const ptrGeo=(()=>{ const sh=new THREE.Shape(); sh.moveTo(0,-.75); sh.lineTo(.55,.5); sh.lineTo(-.55,.5); sh.closePath(); return new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2); })();
const ptrMesh=()=>{ const m=new THREE.Mesh(ptrGeo,new THREE.MeshBasicMaterial({color:lighten(TYPES[2].c,.5),transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide})); m.renderOrder=6;
  const e=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,.75),new THREE.Vector3(.55,0,-.5),new THREE.Vector3(-.55,0,-.5)]),new THREE.LineBasicMaterial({color:darken(TYPES[2].c,.35),transparent:true,opacity:.9})); m.add(e); m.visible=false; scene.add(m); return m; };
const CLONES=[], CPATH=[]; let cloneDist=0, SGAIM='near';
const ghostMat=new THREE.MeshBasicMaterial({color:'#9fd3ff',transparent:true,opacity:.45,depthWrite:false});
function bladeMesh(){ const g=new THREE.ConeGeometry(.22,1,3).rotateX(Math.PI/2).translate(0,0,.5);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:TYPES[4].c,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false})); m.position.y=.1; player.add(m); return m; }
/* 부스터 탄통 (BT): 부스터로 생기는 무기·자탄 전용. 부스터 쓰는 동안 참 */
const BT={p:0};
function btMax(){ return Math.max(BTCFG.min,(typeof MAINVOL!=='undefined'&&MAINVOL>0?MAINVOL:5)*BTCFG.mul); }
/* 무기 충전 (검·채찍·방망이): 부스터를 멈추면 그동안 채운 부스터 탄이 무기로 옮겨감 (게이지는 0). 무기 코드 안(WPNCTX)에선 btFill/btUse 가 무기 충전을 씀 */
const WPN={on:false,c:0,c0:0,was:false}; let WPNCTX=false, BLADEP=null;
const wpnUnit=()=>WPNCFG.on&&(sel===2||sel===4||sel===7||(sel===1&&CHG.on));
function btFill(){ if(WPNCTX&&wpnUnit()) return WPN.on?Math.min(1,WPN.c/btMax()):0; return Math.min(1,BT.p/btMax()); }
function btUse(f){ const c=f*btMax(); if(WPNCTX&&wpnUnit()){ if(WPN.on&&WPN.c>=c){ WPN.c-=c; return true; } return false; } if(BT.p>=c){ BT.p-=c; return true; } return false; }
function wpnStep(){ if(cycleSword()||cycleShield()){ cycleSummon(); return; } if(!wpnUnit()){ WPN.on=false; WPN.was=BOOSTVIS; return; }
  /* 새 무기 뽑는 조건 (부스터 멈출 때): ① 든 무기가 없거나 남은 충전이 처음의 50% 이하 ② 부스터 게이지 가득 ③ 반경 near 안에 운석.
     맞으면 든 무기는 자탄으로 쏘아지며 부서지고 새 무기가 '쫭' 하고 나옴 (짧은 부스터도 됨). 아니면 든 무기 그대로, 게이지도 그대로 */
  if(!BOOSTVIS&&WPN.was){ const C=WPNCFG, near=M.some(m=>!m.dead&&Math.hypot(m.p.x-UPP.x,m.p.z-UPP.z)<C.near+m.r);
    if(BT.p>=btMax()*C.full&&near&&(!WPN.on||WPN.c<=WPN.c0*C.breakAt)){ if(WPN.on) wpnScatter(); WPN.on=true; WPN.spawnMax=btMax(); WPN.c=WPN.c0=BT.p; BT.p=0; WPN.pop=SIMT; if(sel===7) hamL=0; } }
  if(WPN.on&&WPN.c<=WPN.c0*.03){ if(sel===7){ wpnScatter(); hamL=0; } else { WPN.on=false; WPN.c=0; } }
  WPN.was=BOOSTVIS; }
/* 충전 c 만큼 자탄을 pts 자리들에서 사방으로 (갓 태어난 자탄) */
function chgScatter(t,pts,c){ const k=Math.max(1,Math.round(MAINVOL*WPNCFG.kidK*Math.max(.15,c/btMax()))), bb=bundles(k,bsOf(k)), ow=CUR; CUR=player;
  bb.forEach((nn,i)=>{ const q=pts[Math.floor((i+.5)/bb.length*pts.length)]||pts[0], a=Math.random()*Math.PI*2; spawnBullet(t,new THREE.Vector3(q[0],1.2,q[1]),new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,n:nn,sp:WPNCFG.kidSp,life:WPNCFG.kidLife}); });
  if(pts.length) burst(new THREE.Vector3(pts[pts.length>>1][0],1.2,pts[pts.length>>1][1]),TYPES[t].c,10,.7); CUR=ow; }
function wpnScatter(){ const t=sel, k=Math.max(1,Math.round(MAINVOL*WPNCFG.kidK*Math.max(.15,WPN.c/btMax()))), bb=bundles(k,bsOf(k)), ow=CUR; CUR=player;
  const pts=t===1?Array.from({length:16},(_,i)=>{ const a=i/16*Math.PI*2, r=(typeof shieldR==='number'&&shieldR>.3)?shieldR:4; return [UPP.x+Math.cos(a)*r,UPP.z+Math.sin(a)*r]; }):t===7?(()=>{ const a=typeof hamA==='number'?hamA:pHead+Math.PI, L=typeof hamL==='number'?hamL:6; return Array.from({length:8},(_,i)=>[UPP.x+Math.cos(a)*L*(i+1)/8,UPP.z+Math.sin(a)*L*(i+1)/8]); })():(BLADEP||[[PL.x,PL.z]]);
  bb.forEach((nn,i)=>{ const q=pts[Math.floor((i+.5)/bb.length*pts.length)]||pts[0], a=Math.random()*Math.PI*2; spawnBullet(t,new THREE.Vector3(q[0],1.2,q[1]),new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,n:nn,sp:WPNCFG.kidSp,life:WPNCFG.kidLife}); });
  if(pts.length) burst(new THREE.Vector3(pts[pts.length>>1][0],1.2,pts[pts.length>>1][1]),TYPES[t].c,10,.7); CUR=ow; WPN.on=false; WPN.c=0; }
/* 위력 배수: 쓰기 직전 게이지에 따라 (가득 1 → 바닥 BTCFG.low). 자탄 수·홈런 세기·밀치는 힘이 같이 줄어듦 */
const btPow=()=>BTCFG.low+(1-BTCFG.low)*btFill();
function traitStep(dt){
  if(WC.type>=0&&WC.type!==sel) cycleReset();
  const n=mainInj(); { const mx=btMax(); if(BOOSTVIS && !(sel===6&&MAGCFG.on)) BT.p=Math.min(mx,BT.p+mx/BTCFG.fillT*dt);   /* 팔각(자성체)은 부스터로 안 차고 자탄을 모아야 참 */ if(BT.p>mx) BT.p=mx; }
  if(cycleSword()||cycleShield()) cycleSummon();
  traitStep2(dt,n); if(CORR.on!==false) corridorStep(dt); hanuiStep(dt,n); if(MAGCFG.on) magStep(dt,n);
  /* 세모 검 (시험): 유성검과 똑같이 부스터로 뽑고, 닿으면 한 대 + 탄통 탄으로 세모 자탄이 터짐. 다른 점은 색(세모 색)과 휘는 검:
     마디 bendN 개로 이어진 검이 선회하면 끝 쪽이 살짝 늦게 따라와 부드럽게 휨 (bendK 클수록 뻣뻣, 유성검은 안 휨). 관성 출렁임은 없음 */
  /* 검 (세모·별 공통): 부스터로 뽑음 (공짜), 부스터 끝나도 swordHold 초 더 듦 (무적). 닿으면 한 대 + 부스터 탄으로 자탄 터짐. 두께 = 부스터 탄 찬 정도
     휘는 정도: 세모 = 전체가 부드럽게 많이 휨, 길이 더 김, 중간중간 세모 장식 · 별 = 거의 곧고 끝부분만 궤적처럼 휨 */
  if(!cycleSword()&&!cycleShield()) wpnStep();
  if(sel===2||sel===4){ WPNCTX=true; const SW=sel===2?TRAIT.tri:TRAIT.star, wid=Math.min(TRAIT.bladeWMax,TRAIT.bladeW0+TRAIT.bladeWPer*n),   /* 굵기: 시작 작게, 주입할수록 조금씩, 상한 */ hold=TRAIT.swordHold+TRAIT.swordHoldPer*n, N=TRAIT.bendN, Lmax=SW.L;
    // 소환 당시의 충전 비율로 길이를 결정. 공격으로 충전이 줄어도 유지.
    const lengthFill=WPNCFG.on&&WPN.on?WPN.c0/(WPN.spawnMax||btMax()):btFill();
    const Lw=Lmax*(TRAIT.bladeLMin+(1-TRAIT.bladeLMin)*Math.min(1,lengthFill));
    if(WPNCFG.on){ drawn=WPN.on; if(drawn){ bladeLen=Math.min(Lw,bladeLen+Lmax/WPNCYCLE.grow*dt); swordT=0; } else bladeLen=Math.max(0,bladeLen-dt*Lmax*3); }   /* 무기 방식: 뽑으면 '쫭' 하고 한 번에 다 나옴, 부스터 중에도 들고 있음 */
    else if(BOOSTVIS){ bladeLen=Math.min(Lw,bladeLen+TRAIT.bladeGrow*dt); if(bladeLen>1){ drawn=true; swordT=hold; } }
    else { swordT=Math.max(0,swordT-dt); if(drawn && BT.p<=0) drawn=false; if(drawn) bladeLen+=(Math.min(Lw,Lmax)-bladeLen)*Math.min(1,dt*4); }   /* 한 번 뽑으면 부스터 탄이 남아 있는 동안 계속 들고 있음 (부스터 계속 안 써도 됨). 두께 = 부스터 탄 게이지, 바닥나면 접힘. swordT 는 무적 시간만 */
    if(!WPNCFG.on&&!drawn && !BOOSTVIS){ bladeLen=Math.max(0,bladeLen-dt*Lmax*3); }
    /* 세모 = 채찍: 말 뒤로 끌리던 꼬리 대신 목표원 쪽으로 뻗음 (목표원을 휘두르면 마디마다 늦게 따라와 채찍처럼 휘감김, 길이 전체로 맞음). 별은 예전처럼 뒤로 */
    const whip=sel===2&&TRAIT.triWhip, tdx=TGT?TGT.x-PL.x:0, tdz=TGT?TGT.z-PL.z:0;
    if(!bendO) bendO=bendMesh(N); const bodyH=(Math.abs(SPINV)>.5||Math.abs(AIMOFF)>.02)?Math.atan2(-Math.cos(player.rotation.y),-Math.sin(player.rotation.y)):pHead;   /* 돌 땐 몸 방향 기준 (꼬리 검이 몸 따라 원을 그리며 휩쓸음) */ let base=whip?(TGT&&Math.hypot(tdx,tdz)>.5?Math.atan2(tdz,tdx):pHead):bodyH+Math.PI; if(cycleSword()) base=cycleSwordStep(dt,base,bladeLen); if(BA.length!==N+1){ BA.length=0; for(let k=0;k<=N;k++) BA.push(base); }
    if(whip||(cycleSword()&&WC.sw)){ for(let k=0;k<=N;k++) BA[k]=base; } else   /* 채찍은 휘지 않고 줄이랑 똑같이 곧게 (출렁이면 혓바닥 같았음) */
    if(SW.spK){   /* 스프링 검: 돌면 각속도만큼 뒤로 휘고(spLag), 멈추면 반동으로 반대편까지 휘둘렀다 곧게 펴짐. 휘는 모양 = 끝으로 갈수록 많이 */
      const w=dt>0?Math.atan2(Math.sin(base-SPB.last),Math.cos(base-SPB.last))/dt:0; SPB.last=base; SPB.w+=(w-SPB.w)*Math.min(1,dt*12);
      const tgt=Math.max(-SW.spMax,Math.min(SW.spMax,-SPB.w*SW.spLag)), h=Math.min(dt,.05)/4;
      for(let q=0;q<4;q++){ SPB.v+=(SW.spK*(tgt-SPB.b)-SW.spC*SPB.v)*h; SPB.b+=SPB.v*h; }
      for(let k=0;k<=N;k++) BA[k]=base+SPB.b*Math.pow(k/N,SW.spPow); }
    else { BA[0]=base; for(let k=1;k<=N;k++){ const f=k/N, K=f<SW.from?SW.K0:SW.K, d=Math.atan2(Math.sin(BA[k-1]-BA[k]),Math.cos(BA[k-1]-BA[k])); BA[k]+=d*(1-Math.exp(-dt*K)); } }   /* from 앞쪽은 K0(뻣뻣), 뒤쪽은 K(잘 휨) */
    if(cycleSword()) drawn=WPN.on; const bladeVisible=bladeLen>.2; bendO.visible=bladeVisible&&sel!==4; bendO.material.color.set(TYPES[sel].c);
    if(bladeVisible){ const fill=btFill(), want=drawn?(.2+.8*fill):.3;
      swordW+=(want-swordW)*Math.min(1,dt*(want>swordW?12:4));
      const bl=whip&&TGT&&!WPNCFG.on?Math.min(bladeLen,Math.max(2,Math.hypot(tdx,tdz))):bladeLen, seg=bl/N, pa=bendO.geometry.attributes.position, W=Math.max(.15,swordW)*wid*2.4*(whip?TRAIT.whipW:1);   /* 채찍: 길이는 목표원까지(게이지 길이 상한), 조금 더 굵게 */ let x=player.position.x, z=player.position.z; const P=[[x,z]];
      for(let k=1;k<=N;k++){ x+=Math.cos(BA[k])*seg; z+=Math.sin(BA[k])*seg; P.push([x,z]); } BLADEP=P;
      if(sel===4) drawWeaponStrokes(4,P,WPNVIS.lines-(cycleSword()?WC.used:0),Math.max(WPNVIS.minSpan,wid*2.4),dt,true);
      const tipF=Math.min(.45,Math.max(.12,W*1.6/Math.max(1,bl)));   /* 끝 뾰족 구간: 굵을수록 길게 → 아무리 굵어도 끝은 한 점으로 (잘린 듯 뭉툭해지지 않게) */
      for(let k=0;k<=N;k++){ const f=k/N, a=BA[Math.max(1,k)], nx=-Math.sin(a), nz=Math.cos(a), w=W*(1-SW.taper*f)*Math.min(1,Math.pow((1-f)/tipF,.8))/2; pa.setXYZ(k*2,P[k][0]+nx*w,1.3,P[k][1]+nz*w); pa.setXYZ(k*2+1,P[k][0]-nx*w,1.3,P[k][1]-nz*w); }
      pa.needsUpdate=true; bendO.geometry.computeBoundingSphere();
      if(drawn){ const tp=P[N]; SWTR.unshift({x:tp[0],z:tp[1],t:SIMT}); } while(SWTR.length&&(SIMT-SWTR[SWTR.length-1].t>TRAIT.swTrail||SWTR.length>60)) SWTR.pop();   /* 휘두른 자리 궤적 (끝이 지나간 길) */
      const triN=Math.min(TRAIT.ptrMax,N-1,TRAIT.triPtr0+Math.floor(TRAIT.triPtrPer*n)); TRIP.length=0;   /* 세모 개수 = 레벨(주입)마다 늘어남 */
      for(let i=0;i<TRAIT.ptrMax;i++){ const o=PTR[i]||(PTR[i]=ptrMesh()), k=triN>1?Math.round(1+i*(N-2)/(triN-1)):1; if(sel!==2||i>=triN||k>=N){ o.visible=false; continue; }   /* 세모 검: 검 따라 고르게 (마우스 트레일처럼 줄지어) */
        TRIP.push(k);
        const f=k/N; o.visible=true; o.position.set(P[k][0],1.45,P[k][1]); o.rotation.y=Math.atan2(P[k-1][0]-P[k+1][0],P[k-1][1]-P[k+1][1]); const size=(1-.55*f); o.scale.set((.75+.45*Math.max(.15,swordW))*size,size,1.2*size); o.material.opacity=.95-.65*f; o.children[0].material.opacity=.9-.6*f; }
      if(drawn&&!cycleSword()) for(const m of M){ if(m.dead||(m.bladeT||0)>SIMT) continue;
        for(let k=1;k<=N;k++){ const ax=P[k-1][0], az=P[k-1][1], ux=P[k][0]-ax, uz=P[k][1]-az, L2=ux*ux+uz*uz||1, t=Math.max(0,Math.min(1,((m.p.x-ax)*ux+(m.p.z-az)*uz)/L2)), hx=ax+ux*t, hz=az+uz*t;
          if(Math.hypot(m.p.x-hx,m.p.z-hz)<m.r*.55+wid){ m.bladeT=SIMT+TRAIT.bladeTick; const hp=new THREE.Vector3(hx,1.2,hz), ow=CUR; CUR=player; hitMeteor(m,bladeMass(m)); CUR=ow;
            const kk=Math.max(1,Math.ceil(MAINVOL*TRAIT.swordK*TRAIT.swordHit));
            const pw=btPow(); if(btUse(BTCFG.sword*bladeMass(m))){ if(sel===2&&TRIP.length) triVolley(P,m,Math.max(1,Math.round(kk*pw))); else swordBurst(hp,Math.max(1,Math.round(kk*pw)),Math.atan2(m.p.z-hz,m.p.x-hx),sel); } else burst(hp,TYPES[sel].c,3,.4); break; } } } } WPNCTX=false; }
  else { if(bendO) bendO.visible=false; for(const o of PTR) if(o) o.visible=false; }
  if(sel!==4||bladeLen<=.2) hideWeaponStrokes(4);
  /* 수리검 끌고 오기: 부스터 중 말 가까이 온 운석을 낚아채서, 말이 지나온 길을 줄지어 따라오게 함 (운석 궤적 = 수리검이 지나간 길)
     끌려오는 동안 dragTick 초마다 한 대씩. 부스터 끝나면 그 길 방향으로 휙 놓아줌 */
  if(sel===3 && BOOSTVIS){ const L=SP[0]; if(!L||Math.hypot(PL.x-L.x,PL.z-L.z)>.6) SP.unshift({x:PL.x,z:PL.z}); if(SP.length>200) SP.length=200;
    const max=TRAIT.dragMax+Math.floor(TRAIT.dragPer*n), R=TRAIT.dragR+TRAIT.dragRPer*n;
    if(DRAG.length<max) for(const m of M){ if(m.dead||m.held||DRAG.length>=max) continue; if(Math.hypot(m.p.x-PL.x,m.p.z-PL.z)<R+m.r && btUse(BTCFG.drag)){ m.held=true; m.holdT=SIMT+TRAIT.dragTick; DRAG.push(m); burst(m.p,TYPES[3].c,4,.5); } }
    for(let k=DRAG.length-1;k>=0;k--){ const m=DRAG[k]; if(m.dead){ DRAG.splice(k,1); continue; } const q=SP[Math.min(SP.length-1,TRAIT.dragGap*(k+1))]||SP[SP.length-1];
      const f=Math.min(1,dt*10); m.p.x+=(q.x-m.p.x)*f; m.p.z+=(q.z-m.p.z)*f; m.stun=Math.max(m.stun,dt*1.5); m.kick.set(0,0,0);
      if(SIMT>=m.holdT){ m.holdT=SIMT+TRAIT.dragTick; const ow=CUR; CUR=player; hitMeteor(m); CUR=ow; } } }
  else if(DRAG.length){ for(const m of DRAG){ if(m.dead) continue; m.held=false; const k=DRAG.indexOf(m), a=SP[Math.min(SP.length-1,TRAIT.dragGap*k)], b=SP[Math.min(SP.length-1,TRAIT.dragGap*(k+1))];
      if(a&&b){ const dx=a.x-b.x, dz=a.z-b.z, d=Math.hypot(dx,dz)||1; m.kick.set(dx/d*TRAIT.dragFling,0,dz/d*TRAIT.dragFling); } m.stun=0; } DRAG.length=0; SP.length=0; }
  /* 산탄 분신: 말 뒤로 줄지어 따라다님 (기차처럼, 말이 지나간 길 위에 cloneFol 간격). 부스터 켜면 바로 하나씩 붙고, 최대 개수 = 주입 수, 남는 개수 = 부스터 탄 게이지 */
  if(sel===5){ const L=CPATH[0]; if(!L||Math.hypot(PL.x-L.x,PL.z-L.z)>.25){ CPATH.unshift({x:PL.x,z:PL.z}); if(CPATH.length>400) CPATH.length=400; } }
  if(CHG.on&&CHG.turret) cloneTurStep(dt,n); else if(CHG.on) cloneStep2(dt,n);
  else if(sel===5 && BOOSTVIS){ cloneDist+=dt; const max=Math.min(TRAIT.cloneMax,1+Math.floor(n/TRAIT.clonePerInj));
    if(cloneDist>=TRAIT.cloneEvery && CLONES.length<max){ cloneDist=0; const b=player.userData.body, o=new THREE.Mesh(b?b.geometry:player.geometry,ghostMat); o.position.copy(player.position); o.rotation.copy(player.rotation); scene.add(o); CLONES.push({o,t:TRAIT.cloneLife,s:TRAIT.cloneShots}); } }
  if(!CHG.on){ const max=Math.min(TRAIT.cloneMax,1+Math.floor(n/TRAIT.clonePerInj)), keep=Math.ceil(max*btFill()-1e-6);
    while(CLONES.length>keep){ const c=CLONES.pop(); burst(c.o.position,'#9fd3ff',6,.5); rmC(c); }
    CLONES.forEach((c,i)=>{ c.o.rotation.y+=dt*1.5; const want=(i+1)*TRAIT.cloneFol; let acc=0, q=CPATH[CPATH.length-1]||PL;   /* 지나간 길 따라 거리 재서 자리 잡기 */
      for(let k=1;k<CPATH.length;k++){ acc+=Math.hypot(CPATH[k].x-CPATH[k-1].x,CPATH[k].z-CPATH[k-1].z); if(acc>=want){ q=CPATH[k]; break; } }
      c.o.position.x+=(q.x-c.o.position.x)*Math.min(1,dt*10); c.o.position.z+=(q.z-c.o.position.z)*Math.min(1,dt*10); }); }
}
/* 유노 충전 분신: 부스터 멈추면 그때 게이지를 담은 분신 하나 (게이지 0). 최대면 게이지 그대로, 단 30% 이하 분신 있으면 터트리고 새로 */
let cloneWas=false;
/* 분신·호위무사 남은 충전 띠: 둘레에 어두운 원 + 남은 만큼 밝은 호 (12시부터). 여울 방패 게이지 띠와 같은 모양 */
function miniG(col,hi='#ffffff'){ const g=new THREE.Group(); [0,1].forEach(k=>{ const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(41*2*3),3)); const idx=[]; for(let q=0;q<40;q++){ const a=q*2; idx.push(a,a+2,a+1, a+1,a+2,a+3); } geo.setIndex(idx);
    const o=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:k?hi:col,transparent:true,opacity:k?.95:.3,depthWrite:false,side:THREE.DoubleSide})); o.renderOrder=6; o.frustumCulled=false; g.add(o); }); scene.add(g); g.userData.f=-1; return g; }
function miniGSet(g,x,z,r,w,f,ac){ f=Math.max(0,Math.min(1,f)); g.position.set(x,1.3,z); const hasA=typeof ac==='number'; if(hasA) g.rotation.y=-ac; if(g.userData.f===f&&g.userData.r===r) return; g.userData.f=f; g.userData.r=r;   /* ac 있으면: 앞(ac)을 가운데로 양쪽 대칭 호 → 닳으면 뒤쪽부터 깎임 */
  g.children.forEach((o,k)=>{ const ff=k?f:1, P=o.geometry.attributes.position.array; for(let q=0;q<=40;q++){ const a=hasA?(q/40-.5)*Math.PI*2*ff:-Math.PI/2+q/40*Math.PI*2*ff, cs=Math.cos(a), sn=Math.sin(a), b=q*6; P[b]=r*cs; P[b+1]=0; P[b+2]=r*sn; P[b+3]=(r+w)*cs; P[b+4]=0; P[b+5]=(r+w)*sn; } o.geometry.attributes.position.needsUpdate=true; }); }
function rmC(c){ scene.remove(c.o); if(c.g) scene.remove(c.g); }
function cloneBreak(c){ const p=c.o.position; chgScatter(5,[[p.x,p.z]],c.c); rmC(c); const i=CLONES.indexOf(c); if(i>=0) CLONES.splice(i,1); }
/* 분신 마지막 한 발: 남은 충전 전부를 운석 쪽 넓은 산탄으로 (갓 태어난 자탄, 알 수·탄각 = 산탄 규칙 × blastK) */
function cloneBlast(c,m){ const p=c.o.position, N=Math.max(1,Math.round(MAINVOL*CHG.blastK*Math.max(.25,c.c/btMax()))), bb=sgBundles(N), an=shotgunAngles(bb.length,N*CHG.blastW), dir=new THREE.Vector3(m.p.x-p.x,0,m.p.z-p.z).normalize(), from=new THREE.Vector3(p.x,1.2,p.z), ow=CUR; CUR=player;
  bb.forEach((nn,i)=>spawnBullet(5,from,rotY(dir,an[i]),sgOpt(nn))); CUR=ow; burst(p,'#9fd3ff',18,1.1); c.c=0; rmC(c); const i=CLONES.indexOf(c); if(i>=0) CLONES.splice(i,1); }
function cloneDive(c){ const m=nearest(c.o.position,CHG.diveR,null); if(m){ c.dive=true; c.tg=m; } }   /* 근처 운석 없으면 기차에 남아 기다림 */
/* 유노 분신 포탑 (하늬 회오리처럼): 부스터 켜는 순간 그 자리에 분신이 놓임. 부스터 쓰는 동안 차는 게이지가 그 분신 탄약 (실시간으로 커짐).
   부스터 끝나면 본체 게이지는 사라지고(분신으로 감) 분신은 그 자리에서 근처(turR) 운석을 알아서 쏨 (한 발 cloneCost, turCd 마다).
   30% 이하면 마지막 한 발 = 넓은 산탄 퐉 하고 사라짐. 최대 개수면 가장 오래된 분신이 마지막 한 발 쏘고 자리 내줌 */
let curClone=null;
function turShoot(c,m){ const mx=btMax(), cost=CHG.cloneCost*mx, p=c.o.position, pw=BTCFG.low+(1-BTCFG.low)*Math.min(1,c.c/mx), N=Math.max(1,Math.floor(MAINVOL*pw)), bb=sgBundles(N), an=shotgunAngles(bb.length,N), dir=new THREE.Vector3(m.p.x-p.x,0,m.p.z-p.z).normalize(), from=new THREE.Vector3(p.x,1.2,p.z), ow=CUR; CUR=player;
  bb.forEach((nn,i)=>soon(()=>spawnBullet(5,from,rotY(dir,an[i]),sgOpt(nn)),SG_JIT)); CUR=ow; c.c-=cost; burst(from,TYPES[5].c,4,.4); }
function cloneTurStep(dt,n){ const max=Math.min(CHG.cloneMax,1+Math.floor(n/TRAIT.clonePerInj)), mx=btMax();
  if(sel!==5){ if(CLONES.length){ for(const c of CLONES) rmC(c); CLONES.length=0; } curClone=null; cloneWas=BOOSTVIS; return; }
  if(BOOSTVIS&&!cloneWas){ while(CLONES.length>=max){ const o=CLONES[0], m=nearest(o.o.position,CHG.turR*1.5,null); if(m) cloneBlast(o,m); else cloneBreak(o); }
    const b=player.userData.body, o=new THREE.Mesh(b?b.geometry:player.geometry,ghostMat); o.position.set(UPP.x,player.position.y,UPP.z); o.rotation.copy(player.rotation); scene.add(o);
    curClone={o,c:0,c0:0,cd:.2,h:pHead,g:miniG(CHG.cloneGC,CHG.cloneGHi)}; CLONES.push(curClone); burst(o.position,TYPES[5].c,8,.6); }
  if(curClone&&BOOSTVIS) curClone.c=curClone.c0=Math.min(mx,BT.p);   /* 부스터 쓰는 동안 차는 만큼 분신 탄약 */
  if(curClone&&!BOOSTVIS&&cloneWas){ const c=curClone; c.c=c.c0=Math.min(mx,BT.p); BT.p=0; curClone=null;   /* 본체 게이지는 사라짐 */
    if(c.c<mx*CHG.turMin){ burst(c.o.position,TYPES[5].c,5,.4); rmC(c); CLONES.splice(CLONES.indexOf(c),1); } }
  cloneWas=BOOSTVIS;
  for(const c of CLONES.slice()){ const P=c.o.position; c.o.scale.setScalar(.55+.45*Math.min(1,c.c/mx)); if(c===curClone) { if(c.g) miniGSet(c.g,P.x,P.z,1.5,.24,c.c/mx,c.h); continue; }
    c.cd-=dt; const m=nearest(P,CHG.turR,null);
    if(m){ const h=Math.atan2(m.p.z-P.z,m.p.x-P.x); c.h+=Math.atan2(Math.sin(h-c.h),Math.cos(h-c.h))*Math.min(1,dt*10);
      if(c.cd<=0){ if(c.c<=CHG.cloneLow*mx){ cloneBlast(c,m); continue; } turShoot(c,m); c.cd=CHG.turCd; } }
    c.o.rotation.y=-c.h+Math.PI/2; if(c.g) miniGSet(c.g,P.x,P.z,1.5,.24,c.c/mx,c.h); } }
function cloneStep2(dt,n){ const max=Math.min(CHG.cloneMax,1+Math.floor(n/TRAIT.clonePerInj)), mx=btMax();
  if(sel!==5){ if(CLONES.length){ for(const c of CLONES) rmC(c); CLONES.length=0; } cloneWas=BOOSTVIS; return; }
  const TR=CLONES.filter(c=>!c.dive);   /* 기차에 남은 분신 (자폭하러 간 애는 빠짐) */
  if(!BOOSTVIS&&cloneWas&&BT.p>=mx*CHG.cloneMin){ const ok=TR.length<max;   /* 최대면 게이지 안 씀 */
    if(ok){ const b=player.userData.body, o=new THREE.Mesh(b?b.geometry:player.geometry,ghostMat); o.position.copy(player.position); o.rotation.copy(player.rotation); scene.add(o);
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
  if(CHG.on){ if(c.dive) return; const cost=CHG.cloneCost*btMax(); if(!tg) return; if(c.c<=CHG.cloneLow*btMax()){ cloneDive(c); return; }   /* 30% 이하 = 마지막 한 발은 자폭 */
    c.c-=cost; const pw=BTCFG.low+(1-BTCFG.low)*Math.min(1,(c.c+cost)/btMax()), dir=new THREE.Vector3(tg.x-p.x,0,tg.z-p.z).normalize(), N=Math.max(1,Math.floor(MAINVOL*pw)), bb=sgBundles(N), an=shotgunAngles(bb.length,N), from=new THREE.Vector3(p.x,1.2,p.z), ow=CUR; CUR=player;
    bb.forEach((nn,i)=>soon(()=>spawnBullet(5,from,rotY(dir,an[i]),sgOpt(nn)),SG_JIT)); CUR=ow; if(c.c<=CHG.cloneLow*btMax()) cloneDive(c); return; }
  const pw=btPow(); if(tg && btUse(BTCFG.clone)){ const dir=new THREE.Vector3(tg.x-p.x,0,tg.z-p.z).normalize(),   /* 분신 만들기는 공짜, 분신이 쏘는 탄은 부스터 탄에서 (게이지 따라 탄 수 줄어듦) */ N=Math.max(1,Math.floor(MAINVOL*pw)), bb=sgBundles(N), an=shotgunAngles(bb.length,N), from=new THREE.Vector3(p.x,1.2,p.z), ow=CUR; CUR=player;
    bb.forEach((nn,i)=>soon(()=>spawnBullet(5,from,rotY(dir,an[i]),sgOpt(nn)),SG_JIT)); CUR=ow;
    c.s--; c.o.scale.setScalar(.55+.45*c.s/TRAIT.cloneShots); if(c.s<=0){ burst(p,'#9fd3ff',6,.5); rmC(c); CLONES.splice(CLONES.indexOf(c),1); } }
  }   /* 분신 하나당 cloneShots 번 쏘면 흩어짐 → 쏠수록 분신이 하나씩 줄어듦 (쏠 때마다 작아짐) */
// 닿은 자리에서 별 자탄 k개가 운석 쪽을 중심으로 부채꼴로 터짐
/* 시아: 검이 운석에 닿으면 검 위 세모들이 한꺼번에 그 운석을 향해 관통탄을 쏨 (세모 하나당 한 발, 운석을 뚫고 지나감) */
const TRIP=[];
function triVolley(P,m,k){ const c=TRIP.length, per=Math.max(1,Math.round(k/c)), ow=CUR; CUR=player;
  TRIP.forEach((kk,i)=>{ const q=P[kk], from=new THREE.Vector3(q[0],1.2,q[1]), d=new THREE.Vector3(m.p.x-q[0],0,m.p.z-q[1]); if(d.lengthSq()<.01) d.set(1,0,0);
    soon(()=>spawnBullet(2,from,d.normalize(),{kid:true,n:per,kp:TRAIT.triPierce,sp:TRAIT.triVolSp}),.05+i*.012); });
  burst(m.p,TYPES[2].c,4,.45); CUR=ow; }
function swordBurst(p,k,ang,t=4){ const bb=bundles(k,bsOf(k)), c=bb.length, ow=CUR; CUR=player;
  bb.forEach((nn,i)=>{ const a=ang+(c===1?0:(-1+2*i/(c-1))*1.1)+(Math.random()-.5)*.3; soon(()=>spawnBullet(t,p,new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,n:nn})); });
  burst(p,TYPES[4].c,5,.5); CUR=ow; }
function traitOnFire(t,target){ WC.lastFire=SIMT; if(sel===5&&!(CHG.on&&CHG.turret)) for(const c of CLONES.slice()) cloneShoot(c,target); }
// 부스터 능력이 켜져 있으면 무적 (관통 꼬리 · 산탄 분신). 유성검은 부스터 끝나도 검을 들고 있는 동안 무적
function traitInvuln(){ return false; }   /* 부스터·검·방망이 무적은 뺌 (뽑은 게 안 사라지니 무적 없이도 됨). 쉬움 모드 무적·맞은 뒤 깜빡임 무적은 그대로 */
function traitsReset(){ hideWeaponStrokes(4);hideWeaponStrokes(7);cycleReset(); BT.p=0; magReset(); corridorReset(); hanuiClear(); traits2Reset(); for(const c of CLONES.slice()){ rmC(c); } CLONES.length=0; cloneWas=false; curClone=null; bladeLen=0; swordT=0; drawn=false; if(blade) blade.visible=false; BA.length=0; if(bendO) bendO.visible=false; for(const m of DRAG) m.held=false; DRAG.length=0; SP.length=0; PTR.forEach(o=>o.visible=false); }
