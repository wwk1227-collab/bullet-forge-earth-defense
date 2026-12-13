// 본체 특성: 본 탄을 주입한 만큼 세지는 고유 능력 (다른 탄을 섞어도 됨). 숫자는 balance.js 의 TRAIT
// 1렙(주입 0)부터 쓸만하게. 부스터 능력이 켜져 있는 동안 말은 무적
// 파편(별) = 유성검: 부스터로 공짜로 뽑음. 닿을 때마다 탄통 탄을 써서 별 자탄이 터짐. 부스터 끝나고 잠깐 더 들고 있다 접힘. 주입할수록 굵고 오래 듦
// 관통(세모) = 휘는 검 (시험): 유성검과 같은 규칙, 세모 색, 선회하면 끝이 부드럽게 늦게 따라와 휨
// 나선(수리검) = 끌고 오기: 부스터 중 가까운 운석을 낚아채 말이 지나온 길을 따라오게 함, 끝나면 휙 놓음
// 산탄(네모) = 부스터 중 지나온 자리에 분신을 남김. 내가 쏠 때 분신도 한 번 같이 쏘고 사라짐
const mainInj=()=>GAME.on?GAME.gains.filter(g=>g.mode==='inject'&&g.id===sel).length:INJ;
let blade=null, bladeLen=0, swordT=0, drawn=false, swordW=1;
const PTR=[], SP=[], DRAG=[], BA=[]; let bendO=null;
/* 휘는 검 그림: 마디마다 양옆 점 2개짜리 띠 */
function bendMesh(N){ const g=new THREE.BufferGeometry(), idx=[]; g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((N+1)*6),3)); for(let k=0;k<N;k++){ const a=k*2; idx.push(a,a+1,a+2, a+1,a+3,a+2); } g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:TYPES[2].c,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); m.frustumCulled=false; scene.add(m); return m; }
const ptrMesh=()=>{ const g=new THREE.ConeGeometry(.6,1.25,3).rotateX(-Math.PI/2), m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:TYPES[2].c,transparent:true,opacity:.8,depthWrite:false})); m.visible=false; scene.add(m); return m; };
const CLONES=[]; let cloneDist=0, SGAIM='near';
const ghostMat=new THREE.MeshBasicMaterial({color:'#9fd3ff',transparent:true,opacity:.45,depthWrite:false});
function bladeMesh(){ const g=new THREE.ConeGeometry(.22,1,3).rotateX(Math.PI/2).translate(0,0,.5);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:TYPES[4].c,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false})); m.position.y=.1; player.add(m); return m; }
/* 부스터 탄통 (BT): 부스터로 생기는 무기·자탄 전용. 부스터 쓰는 동안 참 */
const BT={p:0};
function btMax(){ return Math.max(BTCFG.min,(typeof MAINVOL!=='undefined'&&MAINVOL>0?MAINVOL:5)*BTCFG.mul); }
function btFill(){ return Math.min(1,BT.p/btMax()); }
function btUse(f){ const c=f*btMax(); if(BT.p>=c){ BT.p-=c; return true; } return false; }
function traitStep(dt){
  const n=mainInj(); { const mx=btMax(); if(BOOSTVIS) BT.p=Math.min(mx,BT.p+mx/BTCFG.fillT*dt); if(BT.p>mx) BT.p=mx; }
  traitStep2(dt,n);
  /* 파편 유성검: 부스터를 쓰는 동안 검이 스르릉 자람 (뽑는 건 공짜). 부스터 끝나도 swordHold 초 동안 들고 휘두름, 마지막 0.6초에 흐려지며 접힘
     운석에 닿을 때마다: 한 대 때리고, 부스터 탄통(BT)에 탄이 있으면 꺼내서 닿은 자리에서 별 자탄이 부채꼴로 터짐. 두께 = 부스터 탄통 찬 정도 */
  if(sel===4){ const wid=TRAIT.bladeW0+TRAIT.bladeWPer*n, hold=TRAIT.swordHold+TRAIT.swordHoldPer*n;
    if(BOOSTVIS){ bladeLen=Math.min(TRAIT.bladeL,bladeLen+TRAIT.bladeGrow*dt); if(bladeLen>1){ drawn=true; swordT=hold; } }
    else if(drawn){ swordT-=dt; if(swordT<=0) drawn=false; }
    if(!drawn && !BOOSTVIS){ bladeLen=Math.max(0,bladeLen-dt*TRAIT.bladeL*3); }
    if(bladeLen>.2){ if(!blade) blade=bladeMesh(); blade.visible=true; const fill=btFill(), want=(.3+.7*fill)*(drawn?Math.min(1,swordT/.5):.4);
      swordW+=(want-swordW)*Math.min(1,dt*(want>swordW?12:4));   /* 두께 = 탄통 찬 정도: 탄 쓰면 가늘어지고, 탄 들어오면 팍 넓어짐. 끝날 때 가늘어지며 접힘 */
      blade.material.opacity=.9; blade.scale.set(Math.max(.15,swordW)*wid/.22*1.6,1,bladeLen); blade.rotation.y=Math.atan2(-Math.cos(pHead),-Math.sin(pHead))-player.rotation.y;
      const bx=-Math.cos(pHead), bz=-Math.sin(pHead);
      if(drawn) for(const m of M){ if(m.dead) continue; const rx=m.p.x-PL.x, rz=m.p.z-PL.z, t=Math.max(0,Math.min(bladeLen+1,rx*bx+rz*bz)), dx=rx-bx*t, dz=rz-bz*t;
        if(Math.hypot(dx,dz)<m.r*.55+wid && (m.bladeT||0)<=SIMT){ m.bladeT=SIMT+TRAIT.bladeTick;
          const hp=new THREE.Vector3(PL.x+bx*t,1.2,PL.z+bz*t), ow=CUR; CUR=player; hitMeteor(m); CUR=ow;
          const k=Math.max(1,Math.ceil(MAINVOL*TRAIT.swordK*TRAIT.swordHit));
          if(btUse(BTCFG.sword)){ swordBurst(hp,k,Math.atan2(m.p.z-hp.z,m.p.x-hp.x)); } else burst(hp,TYPES[4].c,3,.4); } }
    } else if(blade) blade.visible=false; }
  else if(blade) blade.visible=false;
  /* 세모 검 (시험): 유성검과 똑같이 부스터로 뽑고, 닿으면 한 대 + 탄통 탄으로 세모 자탄이 터짐. 다른 점은 색(세모 색)과 휘는 검:
     마디 bendN 개로 이어진 검이 선회하면 끝 쪽이 살짝 늦게 따라와 부드럽게 휨 (bendK 클수록 뻣뻣, 유성검은 안 휨). 관성 출렁임은 없음 */
  if(sel===2){ const wid=TRAIT.bladeW0+TRAIT.bladeWPer*n, hold=TRAIT.swordHold+TRAIT.swordHoldPer*n, N=TRAIT.bendN;
    if(BOOSTVIS){ bladeLen=Math.min(TRAIT.bladeL,bladeLen+TRAIT.bladeGrow*dt); if(bladeLen>1){ drawn=true; swordT=hold; } }
    else if(drawn){ swordT-=dt; if(swordT<=0) drawn=false; }
    if(!drawn && !BOOSTVIS){ bladeLen=Math.max(0,bladeLen-dt*TRAIT.bladeL*3); }
    if(!bendO) bendO=bendMesh(N); const base=pHead+Math.PI; if(BA.length!==N+1){ BA.length=0; for(let k=0;k<=N;k++) BA.push(base); }
    BA[0]=base; for(let k=1;k<=N;k++){ const d=Math.atan2(Math.sin(BA[k-1]-BA[k]),Math.cos(BA[k-1]-BA[k])); BA[k]+=d*(1-Math.exp(-dt*TRAIT.bendK)); }
    bendO.visible=bladeLen>.2;
    if(bendO.visible){ const fill=btFill(), want=(.3+.7*fill)*(drawn?Math.min(1,swordT/.5):.4);
      swordW+=(want-swordW)*Math.min(1,dt*(want>swordW?12:4));
      const seg=bladeLen/N, pa=bendO.geometry.attributes.position, W=Math.max(.15,swordW)*wid*1.6*2.2; let x=PL.x, z=PL.z; const P=[[x,z]];
      for(let k=1;k<=N;k++){ x+=Math.cos(BA[k])*seg; z+=Math.sin(BA[k])*seg; P.push([x,z]); }
      for(let k=0;k<=N;k++){ const a=BA[Math.max(1,k)], nx=-Math.sin(a), nz=Math.cos(a), w=W*(1-.9*k/N)/2; pa.setXYZ(k*2,P[k][0]+nx*w,1.3,P[k][1]+nz*w); pa.setXYZ(k*2+1,P[k][0]-nx*w,1.3,P[k][1]-nz*w); }
      pa.needsUpdate=true; bendO.geometry.computeBoundingSphere();
      if(drawn) for(const m of M){ if(m.dead||(m.bladeT||0)>SIMT) continue;
        for(let k=1;k<=N;k++){ const ax=P[k-1][0], az=P[k-1][1], ux=P[k][0]-ax, uz=P[k][1]-az, L2=ux*ux+uz*uz||1, t=Math.max(0,Math.min(1,((m.p.x-ax)*ux+(m.p.z-az)*uz)/L2)), hx=ax+ux*t, hz=az+uz*t;
          if(Math.hypot(m.p.x-hx,m.p.z-hz)<m.r*.55+wid){ m.bladeT=SIMT+TRAIT.bladeTick; const hp=new THREE.Vector3(hx,1.2,hz), ow=CUR; CUR=player; hitMeteor(m); CUR=ow;
            const kk=Math.max(1,Math.ceil(MAINVOL*TRAIT.swordK*TRAIT.swordHit));
            if(btUse(BTCFG.sword)){ swordBurst(hp,kk,Math.atan2(m.p.z-hz,m.p.x-hx),2); } else burst(hp,TYPES[2].c,3,.4); break; } } } } }
  else if(bendO) bendO.visible=false;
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
  /* 산탄 분신: 부스터 중 일정 거리마다 하나, 최대 개수는 주입 수에 따라 */
  if(sel===5 && BOOSTVIS){ cloneDist+=pSpd*dt; const max=Math.min(TRAIT.cloneMax,1+Math.floor(n/TRAIT.clonePerInj));
    if(cloneDist>=TRAIT.cloneGap){ cloneDist=0; if(CLONES.length<max){ const b=player.userData.body, o=new THREE.Mesh(b?b.geometry:player.geometry,ghostMat); o.position.copy(player.position); o.rotation.copy(player.rotation); scene.add(o); CLONES.push({o,t:TRAIT.cloneLife}); } } }
  for(let i=CLONES.length-1;i>=0;i--){ const c=CLONES[i]; c.t-=dt; c.o.rotation.y+=dt*3; if(c.t<=0){ cloneShoot(c,null); } }
}
// 분신 한 번 쏘고 사라짐. 겨눌 곳: 'mine' 내가 쏜 곳 · 'near' 분신에서 가장 가까운 운석
function cloneShoot(c,target){ const p=c.o.position; let tg=null;
  if(SGAIM==='near'){ const m=nearest(p,RG_CAP,null); if(m) tg=m.p; } if(!tg) tg=target;
  if(tg && btUse(BTCFG.clone)){ const dir=new THREE.Vector3(tg.x-p.x,0,tg.z-p.z).normalize(),   /* 분신 만들기는 공짜, 분신이 쏘는 탄은 부스터 탄에서 */ N=Math.max(1,Math.floor(MAINVOL)), bb=bundles(N,bsOf(N)), an=shotgunAngles(bb.length,N), from=new THREE.Vector3(p.x,1.2,p.z), ow=CUR; CUR=player;
    bb.forEach((nn,i)=>soon(()=>spawnBullet(5,from,rotY(dir,an[i]),sgOpt(nn)),SG_JIT)); CUR=ow; }
  burst(p,'#9fd3ff',8,.6); scene.remove(c.o); CLONES.splice(CLONES.indexOf(c),1); }
// 닿은 자리에서 별 자탄 k개가 운석 쪽을 중심으로 부채꼴로 터짐
function swordBurst(p,k,ang,t=4){ const bb=bundles(k,bsOf(k)), c=bb.length, ow=CUR; CUR=player;
  bb.forEach((nn,i)=>{ const a=ang+(c===1?0:(-1+2*i/(c-1))*1.1)+(Math.random()-.5)*.3; soon(()=>spawnBullet(t,p,new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,n:nn})); });
  burst(p,TYPES[4].c,5,.5); CUR=ow; }
function traitOnFire(t,target){ if(sel===5) for(const c of CLONES.slice()) cloneShoot(c,target); }
// 부스터 능력이 켜져 있으면 무적 (관통 꼬리 · 산탄 분신). 유성검은 부스터 끝나도 검을 들고 있는 동안 무적
function traitInvuln(){ return BOOSTVIS || (sel===7 && hamT>0) || ((sel===4||sel===2) && drawn); }   /* 유성검은 검 들고 있는 동안 내내 무적 */
function traitsReset(){ BT.p=0; traits2Reset(); for(const c of CLONES.slice()){ scene.remove(c.o); } CLONES.length=0; bladeLen=0; swordT=0; drawn=false; if(blade) blade.visible=false; BA.length=0; if(bendO) bendO.visible=false; for(const m of DRAG) m.held=false; DRAG.length=0; SP.length=0; PTR.forEach(o=>o.visible=false); }
