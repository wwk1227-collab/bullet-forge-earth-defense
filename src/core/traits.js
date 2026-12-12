// 본체 특성: 본 탄을 주입한 만큼 세지는 고유 능력 (다른 탄을 섞어도 됨). 숫자는 balance.js 의 TRAIT
// 1렙(주입 0)부터 쓸만하게. 부스터 능력이 켜져 있는 동안 말은 무적
// 파편(별) = 유성검: 부스터로 뽑고 탄을 채움. 휘두르는 동안 안 사라지고, 닿을 때마다 검의 탄이 별 자탄으로 터지며 흐려짐. 탄이 바닥나면 부서져 자탄으로 흩어짐. 주입할수록 굵고 탄이 많음
// 관통(세모) = 마우스 포인터 꼬리: 부스터 중 지나온 길을 따라 세모 잔상이 줄지어 따라옴 (윈도우 포인터 자국처럼). 잔상에 닿은 운석은 꿰뚫림. 주입할수록 잔상이 많아지고 세짐
// 산탄(네모) = 부스터 중 지나온 자리에 분신을 남김. 내가 쏠 때 분신도 한 번 같이 쏘고 사라짐
const mainInj=()=>GAME.on?GAME.gains.filter(g=>g.mode==='inject'&&g.id===sel).length:INJ;
let blade=null, bladeLen=0, swordAmmo=0, drawn=false;
const PTH=[], PTR=[];
const ptrMesh=()=>{ const g=new THREE.ConeGeometry(.6,1.25,3).rotateX(-Math.PI/2), m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:TYPES[2].c,transparent:true,opacity:.8,depthWrite:false})); m.visible=false; scene.add(m); return m; };
const CLONES=[]; let cloneDist=0, SGAIM='near';
const ghostMat=new THREE.MeshBasicMaterial({color:'#9fd3ff',transparent:true,opacity:.45,depthWrite:false});
function bladeMesh(){ const g=new THREE.ConeGeometry(.22,1,3).rotateX(Math.PI/2).translate(0,0,.5);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:TYPES[4].c,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false})); m.position.y=.1; player.add(m); return m; }
function traitStep(dt){
  const n=mainInj();
  /* 파편 유성검 (둘째 안): 검 = 탄이 든 큰 탄. 부스터를 쓰는 동안 검이 스르릉 자라고 탄이 참 (탄약이 모자라면 부스터!)
     휘두르는 동안은 안 사라짐. 운석에 닿을 때마다 탄을 swordHit 만큼 써서 닿은 자리에서 별 자탄이 터져 나감 → 남은 탄만큼 흐려짐
     탄이 swordEnd 아래로 떨어지면 검이 부서지며 남은 탄이 전부 자탄으로 흩어짐. 다시 부스터로 뽑음 */
  if(sel===4){ const wid=TRAIT.bladeW0+TRAIT.bladeWPer*n, mx=Math.max(4,Math.round(MAINVOL*TRAIT.swordK));
    if(BOOSTVIS){ bladeLen=Math.min(TRAIT.bladeL,bladeLen+TRAIT.bladeGrow*dt); swordAmmo=Math.min(mx,swordAmmo+mx*TRAIT.swordFill*dt); if(bladeLen>1) drawn=true; }
    if(!drawn && !BOOSTVIS){ bladeLen=Math.max(0,bladeLen-dt*TRAIT.bladeL*3); }
    if(bladeLen>.2){ if(!blade) blade=bladeMesh(); blade.visible=true; blade.material.opacity=.2+.7*Math.min(1,swordAmmo/mx); blade.scale.set(wid/.22,1,bladeLen); blade.rotation.y=Math.atan2(-Math.cos(pHead),-Math.sin(pHead))-player.rotation.y;
      const bx=-Math.cos(pHead), bz=-Math.sin(pHead);
      if(drawn) for(const m of M){ if(m.dead) continue; const rx=m.p.x-PL.x, rz=m.p.z-PL.z, t=Math.max(0,Math.min(bladeLen+1,rx*bx+rz*bz)), dx=rx-bx*t, dz=rz-bz*t;
        if(swordAmmo>=1 && Math.hypot(dx,dz)<m.r*.55+wid && (m.bladeT||0)<=SIMT){ m.bladeT=SIMT+TRAIT.bladeTick;
          const k=Math.min(Math.floor(swordAmmo),Math.max(1,Math.ceil(mx*TRAIT.swordHit))), hp=new THREE.Vector3(PL.x+bx*t,1.2,PL.z+bz*t); swordAmmo-=k; swordBurst(hp,k,Math.atan2(m.p.z-hp.z,m.p.x-hp.x));
          if(!BOOSTVIS && swordAmmo<=mx*TRAIT.swordEnd){ swordBreak(bx,bz); break; } } }
    } else if(blade) blade.visible=false; }
  else if(blade) blade.visible=false;
  /* 관통 포인터 꼬리: 지나온 자리를 따라 세모 잔상 줄. 부스터 끝나면 말 쪽으로 말려 들어가며 사라짐 */
  if(sel===2 && BOOSTVIS) PTH.unshift({x:PL.x,z:PL.z,h:pHead}); else if(PTH.length) PTH.splice(-Math.min(PTH.length,3));
  const pn=Math.min(TRAIT.ptrMax,TRAIT.ptrN0+Math.floor(TRAIT.ptrPer*n)), gap=TRAIT.ptrGap;
  if(PTH.length>pn*gap+1) PTH.length=pn*gap+1;
  for(let i=0;i<TRAIT.ptrMax;i++){ const k=(i+1)*gap, o=PTR[i]||(PTR[i]=ptrMesh()); const q=sel===2?PTH[k]:null;
    if(!q){ o.visible=false; continue; } o.visible=true; o.position.set(q.x,1.1,q.z); o.rotation.y=Math.atan2(-Math.cos(q.h),-Math.sin(q.h)); o.material.opacity=.85*(1-i/(pn+1));
    const dmg=TRAIT.ptrD0+TRAIT.ptrDPer*n, ow=CUR; CUR=player;
    for(const m of M){ if(m.dead||(m.bladeT||0)>SIMT) continue; if(Math.hypot(m.p.x-q.x,m.p.z-q.z)<m.r*.55+TRAIT.ptrR){ m.bladeT=SIMT+TRAIT.bladeTick; burst(m.p,TYPES[2].c,3,.4); m.bladeAcc=(m.bladeAcc||0)+dmg; while(m.bladeAcc>=1&&!m.dead){ m.bladeAcc--; hitMeteor(m); } } }
    CUR=ow; }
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
// 검이 부서짐: 남은 탄이 검 길이를 따라 양옆으로 흩어지는 자탄이 됨
function swordBreak(bx,bz){ const left=Math.floor(swordAmmo); swordAmmo=0; drawn=false; const N=Math.max(1,Math.min(8,Math.ceil(left/3)));
  for(let i=0;i<N;i++){ const t=bladeLen*(i+.5)/N, p=new THREE.Vector3(PL.x+bx*t,1.2,PL.z+bz*t), k=Math.round(left/N); if(k>0) swordBurst(p,k,Math.atan2(bz,bx)+(i%2?1:-1)*Math.PI/2); }
  bladeLen=0; if(blade) blade.visible=false; burst(PL,TYPES[4].c,14,.9); }
function traitOnFire(t,target){ if(sel===5) for(const c of CLONES.slice()) cloneShoot(c,target); }
// 부스터 능력이 켜져 있으면 무적 (관통 검 · 산탄 분신)
function traitInvuln(){ return BOOSTVIS && (sel===2||sel===4||sel===5); }
function traitsReset(){ for(const c of CLONES.slice()){ scene.remove(c.o); } CLONES.length=0; bladeLen=0; swordAmmo=0; drawn=false; if(blade) blade.visible=false; PTH.length=0; PTR.forEach(o=>o.visible=false); }
