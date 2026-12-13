// 본체 특성: 본 탄을 주입한 만큼 세지는 고유 능력 (다른 탄을 섞어도 됨). 숫자는 balance.js 의 TRAIT
// 1렙(주입 0)부터 쓸만하게. 부스터 능력이 켜져 있는 동안 말은 무적
// 파편(별) = 유성검: 부스터로 공짜로 뽑음. 닿을 때마다 탄통 탄을 써서 별 자탄이 터짐. 부스터 끝나고 잠깐 더 들고 있다 접힘. 주입할수록 굵고 오래 듦
// 관통(세모) = 채찍: 부스터 중 세모 마디 줄이 관성 있게 매달려 꺾을 때 끝이 촤악 펼쳐짐. 닿으면 꿰뚫림, 끝이 빠르면 딱! 세게. 주입할수록 마디 많고 셈
// 나선(수리검) = 끌고 오기: 부스터 중 가까운 운석을 낚아채 말이 지나온 길을 따라오게 함, 끝나면 휙 놓음
// 산탄(네모) = 부스터 중 지나온 자리에 분신을 남김. 내가 쏠 때 분신도 한 번 같이 쏘고 사라짐
const mainInj=()=>GAME.on?GAME.gains.filter(g=>g.mode==='inject'&&g.id===sel).length:INJ;
let blade=null, bladeLen=0, swordT=0, drawn=false, swordW=1;
const PTR=[], WH=[], SP=[], DRAG=[]; let whipOut=0;
const whipLine=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array((TRAIT.ptrMax+1)*3),3)),new THREE.LineBasicMaterial({color:TYPES[2].c,transparent:true,opacity:.7,depthWrite:false})); whipLine.frustumCulled=false; whipLine.visible=false; scene.add(whipLine);
const ptrMesh=()=>{ const g=new THREE.ConeGeometry(.6,1.25,3).rotateX(-Math.PI/2), m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:TYPES[2].c,transparent:true,opacity:.8,depthWrite:false})); m.visible=false; scene.add(m); return m; };
const CLONES=[]; let cloneDist=0, SGAIM='near';
const ghostMat=new THREE.MeshBasicMaterial({color:'#9fd3ff',transparent:true,opacity:.45,depthWrite:false});
function bladeMesh(){ const g=new THREE.ConeGeometry(.22,1,3).rotateX(Math.PI/2).translate(0,0,.5);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:TYPES[4].c,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false})); m.position.y=.1; player.add(m); return m; }
function traitStep(dt){
  const n=mainInj();
  traitStep2(dt,n);
  /* 파편 유성검: 부스터를 쓰는 동안 검이 스르릉 자람 (뽑는 건 공짜). 부스터 끝나도 swordHold 초 동안 들고 휘두름, 마지막 0.6초에 흐려지며 접힘
     운석에 닿을 때마다: 한 대 때리고, 탄통에 탄이 있으면 탄을 써서 닿은 자리에서 별 자탄이 부채꼴로 터짐 (탄 모자라면 부스터 → 탄 회복이 빨라짐) */
  if(sel===4){ const wid=TRAIT.bladeW0+TRAIT.bladeWPer*n, hold=TRAIT.swordHold+TRAIT.swordHoldPer*n;
    if(BOOSTVIS){ bladeLen=Math.min(TRAIT.bladeL,bladeLen+TRAIT.bladeGrow*dt); if(bladeLen>1){ drawn=true; swordT=hold; } }
    else if(drawn){ swordT-=dt; if(swordT<=0) drawn=false; }
    if(!drawn && !BOOSTVIS){ bladeLen=Math.max(0,bladeLen-dt*TRAIT.bladeL*3); }
    if(bladeLen>.2){ if(!blade) blade=bladeMesh(); blade.visible=true; const tk=tankOf(player), fill=Math.min(1,tk.p/Math.max(1,tankMax(player))), want=(.3+.7*fill)*(drawn?Math.min(1,swordT/.5):.4);
      swordW+=(want-swordW)*Math.min(1,dt*(want>swordW?12:4));   /* 두께 = 탄통 찬 정도: 탄 쓰면 가늘어지고, 탄 들어오면 팍 넓어짐. 끝날 때 가늘어지며 접힘 */
      blade.material.opacity=.9; blade.scale.set(Math.max(.15,swordW)*wid/.22*1.6,1,bladeLen); blade.rotation.y=Math.atan2(-Math.cos(pHead),-Math.sin(pHead))-player.rotation.y;
      const bx=-Math.cos(pHead), bz=-Math.sin(pHead);
      if(drawn) for(const m of M){ if(m.dead) continue; const rx=m.p.x-PL.x, rz=m.p.z-PL.z, t=Math.max(0,Math.min(bladeLen+1,rx*bx+rz*bz)), dx=rx-bx*t, dz=rz-bz*t;
        if(Math.hypot(dx,dz)<m.r*.55+wid && (m.bladeT||0)<=SIMT){ m.bladeT=SIMT+TRAIT.bladeTick;
          const hp=new THREE.Vector3(PL.x+bx*t,1.2,PL.z+bz*t), ow=CUR; CUR=player; hitMeteor(m); CUR=ow;
          const k=Math.max(1,Math.ceil(MAINVOL*TRAIT.swordK*TRAIT.swordHit)), tk=tankOf(player), c=cost(k,4);
          if(tk.p>=c){ tk.p-=c; tk.last=SIMT; swordBurst(hp,k,Math.atan2(m.p.z-hp.z,m.p.x-hp.x)); } else burst(hp,TYPES[4].c,3,.4); } }
    } else if(blade) blade.visible=false; }
  else if(blade) blade.visible=false;
  /* 관통 채찍: 부스터 중 말 뒤로 세모 마디 줄이 매달림 (관성 있는 줄). 꺾으면 끝으로 갈수록 크게 휘둘리다 끝이 촤악 펼쳐짐
     마디에 닿은 운석은 꿰뚫림. 끝 마디가 빠르면 (whipCrack 넘게) 딱! 하고 피해 × whipTipK. 부스터 끝나면 말 쪽으로 감겨 들어감 */
  const pn=Math.min(TRAIT.ptrMax,TRAIT.ptrN0+Math.floor(TRAIT.ptrPer*n));
  if(sel===2 && BOOSTVIS){ whipOut=Math.min(1,whipOut+dt*5); } else whipOut=Math.max(0,whipOut-dt*4);
  if(sel===2 && whipOut>0){ if(!WH.length||WH.length!==pn+1){ WH.length=0; for(let i=0;i<=pn;i++) WH.push({x:PL.x,z:PL.z,px:PL.x,pz:PL.z}); }
    WH[0].x=WH[0].px=PL.x; WH[0].z=WH[0].pz=PL.z; const damp=Math.pow(TRAIT.whipDamp,dt*60);
    for(let i=1;i<WH.length;i++){ const q=WH[i], vx=(q.x-q.px)*damp, vz=(q.z-q.pz)*damp; q.px=q.x; q.pz=q.z; q.x+=vx; q.z+=vz; }
    for(let it=0;it<3;it++) for(let i=1;i<WH.length;i++){ const a=WH[i-1], q=WH[i], L=TRAIT.whipSeg*whipOut*(1+i*.04), dx=q.x-a.x, dz=q.z-a.z, d=Math.hypot(dx,dz)||1e-4; q.x=a.x+dx/d*L; q.z=a.z+dz/d*L; } }
  /* 채찍 줄 (마디를 잇는 선) */
  { const on=sel===2&&whipOut>0&&WH.length>1, pa=whipLine.geometry.attributes.position; whipLine.visible=on;
    if(on){ for(let i=0;i<=TRAIT.ptrMax;i++){ const q=WH[Math.min(i,WH.length-1)]; pa.setXYZ(i,q.x,1.1,q.z); } pa.needsUpdate=true; whipLine.geometry.setDrawRange(0,WH.length); whipLine.material.opacity=.7*whipOut; } }
  for(let i=0;i<TRAIT.ptrMax;i++){ const o=PTR[i]||(PTR[i]=ptrMesh()), q=(sel===2&&whipOut>0)?WH[i+1]:null;
    if(!q){ o.visible=false; continue; } const a=WH[i], tip=i===WH.length-2, spd=Math.hypot(q.x-q.px,q.z-q.pz)/Math.max(dt,1e-3);
    o.visible=true; o.position.set(q.x,1.1,q.z); o.rotation.y=Math.atan2(-(q.x-a.x),-(q.z-a.z)); const sc=1+.6*i/Math.max(1,pn)+(tip?.8:0); o.scale.setScalar(sc*Math.max(.3,whipOut)); o.material.opacity=.85*(1-.5*i/(pn+1));
    const crack=tip&&spd>TRAIT.whipCrack, dmg=(TRAIT.ptrD0+TRAIT.ptrDPer*n)*(crack?TRAIT.whipTipK:1), ow=CUR; CUR=player;
    if(crack&&(q.ct||0)<=SIMT){ q.ct=SIMT+.25; burst(q,TYPES[2].c,6,.6); }
    for(const m of M){ if(m.dead||(m.bladeT||0)>SIMT) continue; if(Math.hypot(m.p.x-q.x,m.p.z-q.z)<m.r*.55+TRAIT.ptrR*sc){ m.bladeT=SIMT+TRAIT.bladeTick; burst(m.p,TYPES[2].c,3,.4); m.bladeAcc=(m.bladeAcc||0)+dmg; while(m.bladeAcc>=1&&!m.dead){ m.bladeAcc--; hitMeteor(m); } } }
    CUR=ow; }
  /* 수리검 끌고 오기: 부스터 중 말 가까이 온 운석을 낚아채서, 말이 지나온 길을 줄지어 따라오게 함 (운석 궤적 = 수리검이 지나간 길)
     끌려오는 동안 dragTick 초마다 한 대씩. 부스터 끝나면 그 길 방향으로 휙 놓아줌 */
  if(sel===3 && BOOSTVIS){ const L=SP[0]; if(!L||Math.hypot(PL.x-L.x,PL.z-L.z)>.6) SP.unshift({x:PL.x,z:PL.z}); if(SP.length>200) SP.length=200;
    const max=TRAIT.dragMax+Math.floor(TRAIT.dragPer*n), R=TRAIT.dragR+TRAIT.dragRPer*n;
    if(DRAG.length<max) for(const m of M){ if(m.dead||m.held||DRAG.length>=max) continue; if(Math.hypot(m.p.x-PL.x,m.p.z-PL.z)<R+m.r){ m.held=true; m.holdT=SIMT+TRAIT.dragTick; DRAG.push(m); burst(m.p,TYPES[3].c,4,.5); } }
    for(let k=DRAG.length-1;k>=0;k--){ const m=DRAG[k]; if(m.dead){ DRAG.splice(k,1); continue; } const q=SP[Math.min(SP.length-1,TRAIT.dragGap*(k+1))]||SP[SP.length-1];
      const f=Math.min(1,dt*10); m.p.x+=(q.x-m.p.x)*f; m.p.z+=(q.z-m.p.z)*f; m.stun=Math.max(m.stun,dt*1.5); m.kick.set(0,0,0);
      if(SIMT>=m.holdT){ m.holdT=SIMT+TRAIT.dragTick; const ow=CUR; CUR=player; hitMeteor(m); CUR=ow; } } }
  else if(DRAG.length){ for(const m of DRAG){ if(m.dead) continue; m.held=false; const k=DRAG.indexOf(m), a=SP[Math.min(SP.length-1,TRAIT.dragGap*k)], b=SP[Math.min(SP.length-1,TRAIT.dragGap*(k+1))];
      if(a&&b){ const dx=a.x-b.x, dz=a.z-b.z, d=Math.hypot(dx,dz)||1; m.kick.set(dx/d*TRAIT.dragFling,0,dz/d*TRAIT.dragFling); } m.stun=0; } DRAG.length=0; SP.length=0; }
  /* 산탄 분신: 부스터 중 일정 거리마다 하나, 최대 개수는 주입 수에 따라 */
  if(sel===5 && BOOSTVIS){ cloneDist+=pSpd*dt; const max=Math.min(TRAIT.cloneMax,1+Math.floor(n/TRAIT.clonePerInj));
    if(cloneDist>=TRAIT.cloneGap){ cloneDist=0; if(CLONES.length<max){ const b=player.userData.body, o=new THREE.Mesh(b?b.geometry:player.geometry,ghostMat); o.position.copy(player.position); o.rotation.copy(player.rotation); scene.add(o); CLONES.push({o,t:TRAIT.cloneLife}); } } }
  for(let i=CLONES.length-1;i>=0;i--){ const c=CLONES[i]; c.t-=dt; c.o.rotation.y+=dt*3; if(c.t<=0){ cloneShoot(c,null); } }
}
// 분신 한 번 쏘고 사라짐. 겨눌 곳: 'mine' 내가 쏜 곳 · 'near' 분신에서 가장 가까운 운석
function cloneShoot(c,target){ const p=c.o.position; let tg=null;
  if(SGAIM==='near'){ const m=nearest(p,RG_CAP,null); if(m) tg=m.p; } if(!tg) tg=target;
  if(tg){ const dir=new THREE.Vector3(tg.x-p.x,0,tg.z-p.z).normalize(), N=Math.max(1,Math.floor(MAINVOL)), bb=bundles(N,bsOf(N)), an=shotgunAngles(bb.length,N), from=new THREE.Vector3(p.x,1.2,p.z), ow=CUR; CUR=player;
    bb.forEach((nn,i)=>soon(()=>spawnBullet(5,from,rotY(dir,an[i]),sgOpt(nn)),SG_JIT)); CUR=ow; }
  burst(p,'#9fd3ff',8,.6); scene.remove(c.o); CLONES.splice(CLONES.indexOf(c),1); }
// 닿은 자리에서 별 자탄 k개가 운석 쪽을 중심으로 부채꼴로 터짐
function swordBurst(p,k,ang){ const bb=bundles(k,bsOf(k)), c=bb.length, ow=CUR; CUR=player;
  bb.forEach((nn,i)=>{ const a=ang+(c===1?0:(-1+2*i/(c-1))*1.1)+(Math.random()-.5)*.3; soon(()=>spawnBullet(4,p,new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,n:nn})); });
  burst(p,TYPES[4].c,5,.5); CUR=ow; }
function traitOnFire(t,target){ if(sel===5) for(const c of CLONES.slice()) cloneShoot(c,target); }
// 부스터 능력이 켜져 있으면 무적 (관통 꼬리 · 산탄 분신). 유성검은 부스터 끝나도 검을 들고 있는 동안 무적
function traitInvuln(){ return BOOSTVIS || (sel===7 && hamT>0) || (sel===4 && drawn); }   /* 유성검은 검 들고 있는 동안 내내 무적 */
function traitsReset(){ traits2Reset(); for(const c of CLONES.slice()){ scene.remove(c.o); } CLONES.length=0; bladeLen=0; swordT=0; drawn=false; if(blade) blade.visible=false; WH.length=0; whipOut=0; whipLine.visible=false; for(const m of DRAG) m.held=false; DRAG.length=0; SP.length=0; PTR.forEach(o=>o.visible=false); }
