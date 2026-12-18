// 본체 특성 2: 원(탱탱볼) · 육각(폭발) · 팔각(집속) · 오각(유도). 숫자는 balance.js 의 TRAIT2. 모두 부스터 중 무적 (traits.js traitInvuln)
// 원 = 보호막: 부스터 중 말 둘레에 원이 퍼지고, 닿은 운석을 바깥으로 밀쳐냄 (홈런은 육각 망치 몫). 날아가는 운석은 탱탱볼처럼 다른 운석에 부딪혀 둘 다 한 대씩, 맞은 운석도 튕겨 날아감 (연쇄 횟수 제한)
// 육각 = 방망이 (납작한 직사각형 자): 부스터 중 방망이가 유성검처럼 말 뒤에 딱 붙어 같이 돎. 선회하면 꼬리치기처럼 후려침. 굵은 끝 1/3에 맞으면 홈런 (멀리 날아가 연쇄), 손잡이 쪽은 살짝 밀침. 부스터 끝나도 잠깐 더 듦 (무적)
// 팔각 = 터렛: 부스터 중 지나간 자리에 모탄 터렛을 떨굼 (공짜). 근처에 적이 오면 부스터 탄으로 쏘고, 근처 내 자탄을 먹어 쏘며 오래 버팀
// 오각 = 호위탄: 부스터 중 말 둘레를 공전하는 유도탄이 생김 (공짜). 부딪힐 때마다 유도 자탄이 터져 나와 딜 (부스터 탄 사용), 부스터 탄 바닥나면 사라짐
const UPP=player.position;   /* 말이 실제로 그려진 자리 (반동 포함): 무기·보호막·호위탄은 여기 기준 (어긋남 방지) */
const DENTS=[];   /* 원 보호막 움푹 자리 */
/* 원 보호막이 운석을 밀어냄 (부스터 탄 씀). dep = 얼마나 눌렸다 튕겼나 → 깊을수록 세게 */
/* 여울 방패가 운석 하나 밀어낼 때 드는 에너지: 무거울수록 많이 (반경² × meteorMass()) */
const shoveCost=m=>Math.max(CHG.shoveMin,Math.min(CHG.shoveMax,BTCFG.shove*Math.pow((m.r||1)/CHG.shoveRef,2)*meteorMass()));
function shoveUse(m){ if(!(WPNCTX&&CHG.on)) return btUse(BTCFG.shove)?1:.4/Math.max(.01,btPow());
  const c=shoveCost(m)*btMax(); if(WPN.c>=c){ WPN.c-=c; return 1; } const f=WPN.c/c; WPN.c=0; return Math.max(.4/Math.max(.01,btPow()),f); }   /* 모자라면 남은 거 다 쓰고 그만큼만 */
function shieldFire(m,ux,uz,dep,n,impactCost){
  if(cycleShield()){
    if(!WPN.on){m.dentOn=false;return;}
    if(WPN.c<=WPN.c0*WPNCYCLE.shieldLow){m.dentOn=false;cycleShieldBreak();return;}
    const cost=impactCost??cycleShieldCost(m,ux,uz), old=WPN.c;
    WPN.c=Math.max(0,old-cost);
    const sp=TRAIT2.batSp*(1+TRAIT2.batSpPer*n)*Math.min(1,old/cost)*btPow();
    m.kick.set(ux*sp,0,uz*sp); m.dentOn=false;
    m.batT=SIMT+TRAIT2.batFly; m.batN=TRAIT2.batChain; m.kickBy=player;
    const ow=CUR; CUR=player; hitMeteor(m); CUR=ow;
    if(WPN.c<=0) cycleShieldBreak();
    return;
  }
  const T=TRAIT2, pw=btPow(), sp=T.batSp*(1+T.batSpPer*n)*shoveUse(m)*pw*(1+T.dentBoost*Math.min(1,dep/Math.max(.1,T.dentMax)));
  m.kick.set(ux*sp,0,uz*sp); m.dentOn=false; m.batT=SIMT+T.batFly; m.batN=T.batChain+Math.floor(T.batChainPer*n); const ow=CUR; CUR=player; hitMeteor(m); CUR=ow; if(!m.dead) burst(m.p,TYPES[1].c,6,.6); }
let shieldG=null, mineD=0, escT=0, wasBoost=false, shieldOn=false, shieldR=0, shieldO=null, hamL=0, hamT=0, hamO=null, hamA=null, hamOn=false;
const MINES=[], ESC=[];
/* 호위탄은 모탄 모양(오각) 그대로 작게 */
const escMesh=()=>{ const o=mesh(GEO[0],MAT[0],false); o.scale.setScalar(T2ESC()); scene.add(o); return o; }, T2ESC=()=>TRAIT2.escScale||.6;
const smallMesh=t=>{ const o=mesh(KID[t],MAT[t],false); o.scale.setScalar(1.6); scene.add(o); return o; };
const TPATH=[];   /* 팔각 꼬리 길 */
/* 터렛 한 발: 먹은 자탄 kk 개 묶음을 운석 tg 쪽으로 (터렛이 쏜 탄은 다시 안 빨아들임) */
function turShot(q,tg,kk){ const d=new THREE.Vector3(tg.p.x-q.x,0,tg.p.z-q.z).normalize(), ow=CUR; CUR=player;
  const tb=spawnBullet(6,new THREE.Vector3(q.x,1.2,q.z),d,{kid:true,noJit:true,n:kk,sp:34,life:1}); if(tb) tb.tur=true; CUR=ow; q.ammo-=kk; }
function traitStep2(dt,n){
  const T=TRAIT2, ending=wasBoost&&!BOOSTVIS; wasBoost=BOOSTVIS;
  /* 원 보호막: 부스터 쓰는 동안 말 둘레에 원이 검처럼 자라 퍼짐 (최대 반경 = 검 길이). 원 안으로 들어온 운석은 한 대 맞고 바깥으로 튕겨 나감 (탱탱볼) */
  WPNCTX=sel===1&&CHG.on&&WPNCFG.on;   /* 여울 방패 = 무기 규칙 (뽑으면 한 번에 다 펼쳐짐, 밀어낼 때마다 방패 충전이 닳음) */
  if(WPNCTX){ shieldOn=WPN.on; const want=shieldOn?T.shieldR*(.35+.65*btFill()):0; if(shieldOn&&SIMT-WPN.pop<WPNCYCLE.grow) shieldR=Math.min(want,shieldR+T.shieldR/WPNCYCLE.grow*dt); else shieldR+=(want-shieldR)*Math.min(1,dt*3); if(shieldR<.05) shieldR=0; }
  else if(sel===1 && BOOSTVIS){ shieldOn=true; shieldR=Math.min(T.shieldR,shieldR+TRAIT.bladeGrow*dt); } else { if(BT.p<=0) shieldOn=false; const want=shieldOn?T.shieldR*(.35+.65*btFill()):0; shieldR+=(want-shieldR)*Math.min(1,dt*3); if(shieldR<.05) shieldR=0; }   /* 한 번 펼치면 부스터 탄 있는 동안 유지, 크기 = 게이지 */
  if(sel===1 && shieldR>.3){ const r=Math.hypot(PL.x,PL.z)||1, need=shieldR+T.earthR; if(r<need){ const nr=r+Math.min(need-r,(need-r)*Math.min(1,dt*T.earthPush)+1e-9); PL.x*=nr/r; PL.z*=nr/r; } }   /* 원이 지구에 걸림 → 말이 지구에서 밀려남 (순간이동 말고 스프링처럼 부드럽게: 겹친 만큼 × earthPush /초) */
  /* 보호막 겹: 1픽셀 선은 폰 고해상도에서 거의 안 보여서, 얇은 띠(면)로 그림 (반경 1 기준 폭 shieldLineW, 반경만큼 커짐) */
  /* 보호막 겹: 고무 장막처럼 그림 (겹마다 링 정점을 매 프레임 직접 계산 → 운석 닿은 곳이 안으로 움푹 → 튕겨 펴지며 밀어냄) */
  const SEG=160;
  if(!shieldO){ shieldO=new THREE.Group();
    for(let k=0;k<T.shieldLayers;k++){ const g=new THREE.BufferGeometry(), pos=new Float32Array((SEG+1)*2*3), idx=[];
      for(let q=0;q<SEG;q++){ const a=q*2, b=a+1, c=a+2, d=a+3; idx.push(a,c,b, b,c,d); }
      g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setIndex(idx);
      const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:TYPES[1].c,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide})); o.renderOrder=5; o.frustumCulled=false; shieldO.add(o); }
    scene.add(shieldO); }
  /* 움푹 들어간 자리들: 스프링 (d>0 안으로, d<0 바깥으로 부풂) */
  for(let q=DENTS.length-1;q>=0;q--){ const D=DENTS[q];
    if(D.m&&!D.m.dead&&D.hold>0){ D.hold-=dt; const m=D.m, ox=m.p.x-UPP.x, oz=m.p.z-UPP.z, ol=Math.hypot(ox,oz)||1, edge=shieldR+m.r*.55, maxD=Math.min(T.dentMax,shieldR*.45);
      D.a=Math.atan2(oz,ox); let dep=edge-ol; if(dep>maxD){ dep=maxD; m.p.x=UPP.x+ox/ol*(edge-maxD); m.p.z=UPP.z+oz/ol*(edge-maxD); }
      if(m.kick) m.kick.multiplyScalar(Math.max(0,1-dt*8)); D.d=Math.max(D.d,dep,T.dentMin); D.v=0;
      if(D.hold<=0||dep>=maxD*.98){ D.hold=0; shieldFire(m,ox/ol,oz/ol,D.d,n,D.impactCost); D.v=-T.dentSnap*D.d; D.m=null; } }   /* 다 눌렸거나 시간 다 되면 → 확 펴지며 밀어냄 */
    else { D.m=null; D.hold=0; D.v+=(-T.dentK*D.d-T.dentC*D.v)*dt; D.d+=D.v*dt; if(Math.abs(D.d)<.01&&Math.abs(D.v)<.1) DENTS.splice(q,1); } }
  shieldO.visible=sel===1&&shieldR>.3; if(shieldO.visible){ shieldO.position.set(UPP.x,1.1,UPP.z); const gap=T.shieldGap;   /* 겹 간격 고정 (촘촘하게, HUD 호 선처럼) */
    shieldO.children.forEach((c,k)=>{ const r=shieldR-gap*k; c.visible=r>.3; if(!c.visible) return; c.material.opacity=(.9-.12*k)*(.85+.15*Math.sin(SIMT*12-k)**2);
      const P=c.geometry.attributes.position.array, w=Math.max(.04,T.shieldLineW*r*1.4), lag=1-k*.12;   /* 안쪽 겹은 덜 움푹 (겹이 따로 출렁이는 느낌) */
      for(let q=0;q<=SEG;q++){ const a=q/SEG*Math.PI*2; let off=0;
        for(const D of DENTS){ let da=a-D.a; da=Math.atan2(Math.sin(da),Math.cos(da)); const wd=D.w/Math.max(1,shieldR); off+=D.d*lag*Math.exp(-(da*da)/(wd*wd)); }
        const ro=Math.max(.05,r-off), ri=Math.max(.02,ro-w), cs=Math.cos(a), sn=Math.sin(a), b=q*6;
        P[b]=ri*cs; P[b+1]=0; P[b+2]=ri*sn; P[b+3]=ro*cs; P[b+4]=0; P[b+5]=ro*sn; }
      c.geometry.attributes.position.needsUpdate=true; }); }
  /* 방패 게이지 띠: 방패 바깥에 남은 충전만큼 호 (어두운 바탕 원 + 밝은 호) */
  if(!shieldG){ shieldG=[0,1].map(k=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(97*2*3),3)); const idx=[]; for(let q=0;q<96;q++){ const a=q*2; idx.push(a,a+2,a+1, a+1,a+2,a+3); } g.setIndex(idx);
      const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:k?'#eaffff':TYPES[1].c,transparent:true,opacity:k?.95:.25,depthWrite:false,side:THREE.DoubleSide})); o.renderOrder=6; o.frustumCulled=false; scene.add(o); return o; }); }
  { const on=sel===1&&CHG.on&&WPN.on&&shieldR>.3; shieldG.forEach((o,k)=>{ o.visible=on; if(!on) return; const f=k?Math.max(0,Math.min(1,WPN.c/btMax())):1, ro=shieldR+CHG.gaugeGap+CHG.gaugeW, ri=shieldR+CHG.gaugeGap, P=o.geometry.attributes.position.array;
      for(let q=0;q<=96;q++){ const a=-Math.PI/2+q/96*Math.PI*2*f, cs=Math.cos(a), sn=Math.sin(a), b=q*6; P[b]=ri*cs; P[b+1]=0; P[b+2]=ri*sn; P[b+3]=ro*cs; P[b+4]=0; P[b+5]=ro*sn; }
      o.geometry.attributes.position.needsUpdate=true; o.position.set(UPP.x,1.15,UPP.z); }); }
  if(sel===1 && shieldR>.3&&(!cycleShield()||WPN.on)) for(const m of M){ if(m.dead||(m.batT||0)>SIMT||m.mx==='drill'||m.dentOn) continue;   /* 드릴은 원 밀쳐내기를 뚫음 */ const ox=m.p.x-UPP.x, oz=m.p.z-UPP.z, ol=Math.hypot(ox,oz)||1;
    if(ol<shieldR+m.r*.55){ if(cycleShield()&&WPN.c<=WPN.c0*WPNCYCLE.shieldLow){shieldFire(m,ox/ol,oz/ol,0,n);break;} if(T.dent){ m.dentOn=true; DENTS.push({m,a:Math.atan2(oz,ox),d:0,v:0,hold:T.dentT,w:m.r*T.dentW+1,impactCost:cycleShield()?cycleShieldCost(m,ox/ol,oz/ol):undefined}); } else shieldFire(m,ox/ol,oz/ol,0,n); } }
  for(const m of M){ if(m.dead||!((m.batT||0)>SIMT)||!(m.batN>0)) continue; const kl=m.kick.length(); if(kl<T.batMin) continue;
    for(const o of M){ if(o===m||o.dead) continue; if(Math.hypot(o.p.x-m.p.x,o.p.z-m.p.z)<(m.r+o.r)*T.batHitK){ const dx=o.p.x-m.p.x, dz=o.p.z-m.p.z, d=Math.hypot(dx,dz)||1, ow=CUR; CUR=player;
      o.kick.set(dx/d*kl*.85,0,dz/d*kl*.85); o.batT=SIMT+T.batFly; o.batN=m.batN-1; m.batN--; m.kick.set(-dx/d*kl*.6,0,-dz/d*kl*.6);
      hitMeteor(o); if(!m.dead) hitMeteor(m); CUR=ow; burst(o.p,TYPES[1].c,5,.5); break; } } }
  /* 육각 방망이 (직사각형 자): 부스터 중 큰 방망이가 검처럼 자라 나옴 (부스터 끝나도 hamHold 초 더 듦, 그동안 무적). 유성검처럼 뒤에 딱 붙어 같이 돌고, 선회하면 그대로 후려침
     머리에 맞은 운석은 휘두르는 방향으로 홈런 (한 대 + 멀리 날아가며 다른 운석과 부딪혀 연쇄). 자루에 닿으면 살짝 밀침 */
  WPNCTX=sel===7;
  if(sel===7&&WPNCFG.on){ hamOn=WPN.on; if(hamOn) hamL=SIMT-(WPN.pop||-9)<.12?T.hamL:Math.min(T.hamL,hamL+T.hamGrow*dt); else hamL=Math.max(0,hamL-T.hamL*3*dt); hamT=0; }   /* 무기 방식: 뽑으면 한 번에, 부스터 중에도 들고 있음 */
  else if(sel===7 && BOOSTVIS){ hamL=Math.min(T.hamL,hamL+T.hamGrow*dt); hamT=T.hamHold+T.hamHoldPer*n; hamOn=true; } else { hamT=Math.max(0,hamT-dt); if(BT.p<=0) hamOn=false; if(!hamOn) hamL=Math.max(0,hamL-T.hamL*3*dt); }   /* 한 번 꺼내면 부스터 탄 있는 동안 계속 듦 (폭 = 게이지), hamT 는 무적 시간만 */
  if(!hamO){ const g=new THREE.BoxGeometry(1,.14,1); g.translate(0,0,-.5);   /* 납작한 직사각형 자 (눕힘) */
    { const pa=g.attributes.position, col=[], c0=new THREE.Color(lighten(TYPES[7].c,.55)), c1=new THREE.Color(darken(TYPES[7].c,.5)), c=new THREE.Color();
      for(let i=0;i<pa.count;i++){ const f=Math.min(1,Math.max(0,-pa.getZ(i))); c.copy(c0).lerp(c1,f*.9+(pa.getY(i)<0?.1:0)); col.push(c.r,c.g,c.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); }   /* 그라데이션: 손잡이(말 쪽) 밝게 → 끝으로 갈수록 진하게, 아랫면 조금 더 어둡게 */
    hamO=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.2,flatShading:true})); scene.add(hamO); }
  hamO.visible=sel===7&&hamL>.3; if(!hamO.visible) hamA=null;
  if(hamO.visible){ const want=((Math.abs(SPINV)>.5||Math.abs(AIMOFF)>.02)?Math.atan2(-Math.cos(player.rotation.y),-Math.sin(player.rotation.y)):pHead)+Math.PI;   /* 돌 땐 몸 따라 방망이가 원을 그림 */ if(hamA===null) hamA=want; const step=Math.atan2(Math.sin(want-hamA),Math.cos(want-hamA)); hamA=want;   /* 유성검처럼 말 뒤에 딱 붙어 같이 돎: 선회하면 그대로 후려침 */
    const om=step/Math.max(dt,1e-3), dsw=om>=0?1:-1, ang=hamA, ax=Math.cos(ang), az=Math.sin(ang), hr=T.hamHead*(1+T.hamHeadPer*n)*Math.min(1,hamL/T.hamL);
    hamO.position.set(UPP.x,1.2,UPP.z); hamO.rotation.y=Math.atan2(-ax,-az); hamO.scale.set(T.hamWid*(.4+.6*btFill()),1,hamL);   /* 폭 = 부스터 탄통 찬 정도 */
    const tx=-az*dsw, tz=ax*dsw;   /* 휘두르는 방향 */
    for(const m of M){ if(m.dead||(m.batT||0)>SIMT) continue; const rx=m.p.x-UPP.x, rz=m.p.z-UPP.z, t=Math.max(0,Math.min(hamL,rx*ax+rz*az)), dx=rx-ax*t, dz=rz-az*t, d=Math.hypot(dx,dz), f=t/Math.max(.01,hamL), rad=T.hamWid*(.4+.6*btFill())/2;
      if(d>rad+m.r*.55) continue; const hpw=btPow(), head=f>=T.hamSweet && Math.abs(om)*t>=T.hamSwing && btUse(BTCFG.homerun), ow=CUR; CUR=player;   /* 굵은 끝 쪽(hamSweet 넘게)이 빠르게 휘둘릴 때(끝 속도 hamSwing 이상) 맞으면 홈런 */
      if(head){ const sp=T.hrSp*(1+T.hrSpPer*n)*hpw, ox=tx*.75+ax*.45, oz=tz*.75+az*.45, ol=Math.hypot(ox,oz)||1; m.kick.set(ox/ol*sp,0,oz/ol*sp); m.batT=SIMT+T.batFly*1.5; m.batN=T.batChain+1+Math.floor(T.batChainPer*n); hitMeteor(m); if(!m.dead) hitMeteor(m); burst(m.p,TYPES[7].c,12,1); }
      else { m.kick.set(tx*T.batSp,0,tz*T.batSp); m.batT=SIMT+.4; m.batN=0; hitMeteor(m); }
      CUR=ow; } }
  WPNCTX=false;
  /* 팔각 터렛: 부스터로 달리면 지나간 자리에 모탄을 떨궈 터렛을 세움 (공짜). 근처(turR)에 운석이 오면 부스터 탄으로 자탄 묶음을 쏨
     근처에 떠 있는 내 자탄은 빨아들여 탄으로 씀 (부스터 탄 대신) + 하나 먹을 때마다 수명이 늘어남 */
  if(sel===6 && T.turretOn){ const l=TPATH[0]; if(!l||Math.hypot(l.x-UPP.x,l.z-UPP.z)>.3){ TPATH.unshift({x:UPP.x,z:UPP.z}); if(TPATH.length>T.tailPts) TPATH.pop(); } }   /* 말이 지나온 길 (꼬리) */
  if(sel===6 && T.turretOn && BOOSTVIS){ mineD+=pSpd*dt; const max=T.mineMax+Math.floor(T.minePer*n);
    if(mineD>=T.mineGap && MINES.length<max){ mineD=0; const o=smallMesh(6); o.scale.setScalar(2.2); o.position.set(UPP.x,.8,UPP.z); MINES.push({o,x:UPP.x,z:UPP.z,life:T.turLife,cd:0,ammo:0,fed:false}); } }
  { const keep=Math.ceil((T.mineMax+Math.floor(T.minePer*n))*btFill()-1e-6); while(MINES.length>keep){ const q=MINES.pop(); const tg=q.ammo>=1&&nearest(q.o.position,T.turR*1.5); if(tg) turShot(q,tg,Math.floor(q.ammo)); burst(q.o.position,TYPES[6].c,6,.5); scene.remove(q.o); } }   /* 게이지 줄어 떨어지는 터렛도 들고 있던 탄은 쏘고 떨어짐 */   /* 꼬리 길이 = 부스터 탄 게이지: 줄면 꼬리 끝 터렛부터 떨어짐 */
  { let k=0, acc=0; for(let j=1;j<TPATH.length && k<MINES.length;j++){ acc+=Math.hypot(TPATH[j].x-TPATH[j-1].x,TPATH[j].z-TPATH[j-1].z);   /* 터렛은 꼬리 따라 줄줄이 (빗자루처럼 휘둘러 자탄을 쓸어 먹음) */
      while(k<MINES.length && acc>=T.tailGap*(k+1)){ const q=MINES[k++], f=Math.min(1,dt*T.tailK); q.x+=(TPATH[j].x-q.x)*f; q.z+=(TPATH[j].z-q.z)*f; q.o.position.set(q.x,.8,q.z); } } }
  for(let i=MINES.length-1;i>=0;i--){ const q=MINES[i]; q.o.rotation.y+=dt*2; if(!q.fed) q.life-=dt; q.cd-=dt;
    const cap=T.turCap0+T.turCapPer*n;   /* 탄창: 주입이 클수록 많이 담음. 가득 차면 안 빨아들임 */
    if(q.ammo<cap) for(const b of B){ if(b.dead||!b.kid||b.owner!==player||b.tur||b.stuck) continue;   /* 운석에 붙어 터질 준비 중인 자탄은 안 뺏음 */ const bd=Math.hypot(b.p.x-q.x,b.p.z-q.z);
      if(bd<T.turPull && bd>=T.turEat && BT.p>0){ BT.p=Math.max(0,BT.p-BTCFG.suck*btMax()*dt); const f=Math.min(1,dt*T.turPullK/bd); b.p.x+=(q.x-b.p.x)*f; b.p.z+=(q.z-b.p.z)*f; }   /* 근처 자탄(바닥에 깔린 것 포함)을 빨아들임 */
      if(bd<T.turEat && q.ammo<cap && btUse(BTCFG.eat*(b.n||1))){ q.ammo+=b.n||1; q.fed=true; burst(b.p,TYPES[6].c,2,.3); kill(b); } }   /* 자탄 먹기 */
    if(q.ammo>=cap) q.full=true;   /* 가득 찰 때까지 모았다가 (full) 근처 적에게 다 쏨 */
    if(q.full && q.cd<=0){ const tg=nearest(q.o.position,T.turR); if(tg){ const k=T.mineK+Math.floor(T.mineKPer*n); let ok=false;
        let kk=Math.min(k,Math.floor(q.ammo)); if(kk>=1 && btUse(BTCFG.turret)){ q.ammo-=kk; ok=true; }   /* 먹은 자탄으로 쏨 + 쏠 때 부스터 탄 turret 씀 */
        if(ok){ q.ammo+=kk; turShot(q,tg,kk); q.cd=T.turCd; } else q.cd=.3; } }
    if(q.full && q.ammo<1) q.life=0;   /* 가득 채운 걸 다 쏘면 사라짐 */
    q.o.scale.setScalar(2.2*(.7+.5*Math.min(1,q.ammo/cap))*Math.min(1,Math.max(.05,q.fed?1:q.life)));   /* 찰수록 커짐 */   /* 아무것도 못 먹으면 turLife 초 뒤 작아지며 사라짐 */ if(q.life<=0){ burst(q.o.position,TYPES[6].c,6,.5); scene.remove(q.o); MINES.splice(i,1); } }
  /* 오각 호위탄: 부스터 중 말 둘레를 공전하는 유도탄이 하나씩 생김 (공짜). 운석에 부딪힐 때마다 유도 자탄이 터져 나와 딜 (부스터 탄 사용)
     부스터 탄이 바닥나면 호위탄은 흩어져 사라짐 */
  if(CHG.on) escStep2(dt,n,ending);
  else { if(sel===0 && BOOSTVIS){ escT-=dt; const max=Math.min(T.escCap,T.escMax+Math.floor(T.escPer*n)); if(escT<=0 && ESC.length<max){ escT=T.escGap; ESC.push({o:escMesh(),a:ESC.length*2.4}); } }
  { const max=Math.min(T.escCap,T.escMax+Math.floor(T.escPer*n)), keep=Math.ceil(max*btFill()-1e-6); while(ESC.length>keep){ const e=ESC.pop(); burst(e.o.position,TYPES[0].c,5,.5); rmC(e); } }   /* 호위탄 개수 = 부스터 탄 게이지만큼 */
  ESC.forEach((e,i)=>{ e.a+=dt*T.escSpin; const r=T.escR, x=UPP.x+Math.cos(e.a)*r, z=UPP.z+Math.sin(e.a)*r; e.o.position.set(x,1.2,z); e.o.rotation.y+=dt*6;
    for(const m of M){ if(m.dead||(m.escT||0)>SIMT) continue; if(Math.hypot(m.p.x-x,m.p.z-z)<m.r*.55+.6){ m.escT=SIMT+.3; const ow=CUR; CUR=player; hitMeteor(m);
      const epw=btPow(); if(btUse(BTCFG.escort)){ const k=Math.max(1,Math.round((T.escK+Math.floor(T.escKPer*n))*epw)), bb=bundles(k,bsOf(k)), a0=Math.atan2(m.p.z-z,m.p.x-x); bb.forEach((nn,j)=>{ const a=a0+(j-(bb.length-1)/2)*.5; spawnBullet(0,new THREE.Vector3(x,1.2,z),new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,noJit:true,n:nn,sp:26,life:1.2}); }); }
      CUR=ow; burst(m.p,TYPES[0].c,4,.5); } } });
  if(ESC.length && (BT.p<=0 || sel!==0)){ for(const e of ESC){ burst(e.o.position,TYPES[0].c,5,.5); rmC(e); } ESC.length=0; } }
}
/* 은아 호위무사: 게이지 가득 + 근처 적일 때 부스터 멈추면 하나 생김 (게이지를 담음, 최대 escMax). 다 차 있으면 escLow 이하로 닳은 무사를 터트리고 새로
   평소엔 은아 둘레를 돌다가 가까운 운석에 몸통박치기 → 한 대 + 유도 자탄 (무사 충전 escCost 씀) → 제자리로 복귀. 충전 바닥나면 자탄으로 흩어짐 */
function escBreak(e){ chgScatter(0,[[e.o.position.x,e.o.position.z]],e.c); rmC(e); const i=ESC.indexOf(e); if(i>=0) ESC.splice(i,1); }
function escStep2(dt,n,ending){ const T=TRAIT2, C=CHG, mx=btMax();
  if(sel!==0){ if(ESC.length){ ESC.forEach(e=>rmC(e)); ESC.length=0; } return; }
  if(ending&&BT.p>=mx*WPNCFG.full&&M.some(m=>!m.dead&&Math.hypot(m.p.x-UPP.x,m.p.z-UPP.z)<WPNCFG.near+m.r)){ let ok=ESC.length<C.escMax;
    if(!ok){ let w=null; for(const e of ESC) if(e.c<=e.c0*C.escLow&&(!w||e.c/e.c0<w.c/w.c0)) w=e; if(w){ escBreak(w); ok=true; } }
    if(ok){ const o=escMesh(); o.position.set(UPP.x,1.2,UPP.z); ESC.push({o,a:(ESC.length?ESC[ESC.length-1].a:0)+Math.PI*2/C.escMax,c:BT.p,c0:BT.p,st:0,tg:null,cd:.2,g:miniG(CHG.escGC,CHG.escGHi)}); BT.p=0; burst(UPP,TYPES[0].c,10,.7); } }
  const cost=C.escCost*mx, r=T.escR;
  for(const e of ESC.slice()){ e.a+=dt*T.escSpin*.5; e.cd-=dt; e.o.scale.setScalar(T2ESC()*(.7+.6*Math.min(1,e.c/mx)));
    const hx=UPP.x+Math.cos(e.a)*r, hz=UPP.z+Math.sin(e.a)*r, P=e.o.position;
    if(e.st===0){ P.set(hx,1.2,hz);
      if(e.cd<=0){ let best=null, bd=C.escSeek; for(const m of M){ if(m.dead||(m.escT||0)>SIMT) continue; const d=Math.hypot(m.p.x-UPP.x,m.p.z-UPP.z)-m.r; if(d<bd&&!ESC.some(o=>o!==e&&o.tg===m)){ bd=d; best=m; } } if(best){ e.tg=best; e.st=1; } } }
    else if(e.st===1){ const m=e.tg; if(!m||m.dead){ e.st=2; e.tg=null; continue; } const dx=m.p.x-P.x, dz=m.p.z-P.z, d=Math.hypot(dx,dz)||1, st=Math.min(d,C.escGo*dt); P.x+=dx/d*st; P.z+=dz/d*st;
      if(d<m.r*.55+.7){ m.escT=SIMT+.3; const ow=CUR; CUR=player; hitMeteor(m); if(!m.dead&&m.kick) m.kick.set(dx/d*C.escPush,0,dz/d*C.escPush);
        if(e.c>=cost){ const pw=BTCFG.low+(1-BTCFG.low)*Math.min(1,e.c/mx); e.c-=cost; const k=Math.max(1,Math.round((T.escK+Math.floor(T.escKPer*n))*pw)), bb=bundles(k,bsOf(k)), a0=Math.atan2(dz,dx);
          bb.forEach((nn,j)=>{ const a=a0+(j-(bb.length-1)/2)*.5; spawnBullet(0,new THREE.Vector3(P.x,1.2,P.z),new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,noJit:true,n:nn,sp:26,life:1.2}); }); }
        CUR=ow; burst(m.p,TYPES[0].c,6,.6); e.st=2; e.tg=null; if(e.c<cost){ escBreak(e); continue; } } }
    else { const dx=hx-P.x, dz=hz-P.z, d=Math.hypot(dx,dz)||1, st=Math.min(d,C.escBack*dt); P.x+=dx/d*st; P.z+=dz/d*st; if(d<=st+.6){ e.st=0; e.cd=C.escCd; } } }
  for(const e of ESC){ const P=e.o.position; if(e.px!==undefined){ const vx=P.x-e.px, vz=P.z-e.pz; if(vx*vx+vz*vz>1e-6){ const h=Math.atan2(vz,vx); e.h=e.h===undefined?h:e.h+Math.atan2(Math.sin(h-e.h),Math.cos(h-e.h))*Math.min(1,dt*14); } }   /* 보는 방향 = 움직이는 방향 (부드럽게) */
    e.px=P.x; e.pz=P.z; const h=e.h||0; e.o.rotation.y=-h+Math.PI/2;
    if(e.g) miniGSet(e.g,P.x,P.z,.95,.2,e.c/mx,h); } }
function traits2Reset(){ MINES.forEach(q=>scene.remove(q.o)); MINES.length=0; TPATH.length=0; ESC.forEach(e=>rmC(e)); ESC.length=0; mineD=escT=0; hamL=hamT=0; hamA=null; hamOn=false; shieldOn=false; if(hamO) hamO.visible=false; wasBoost=false; shieldR=0; DENTS.length=0; if(shieldO) shieldO.visible=false; if(shieldG) shieldG.forEach(o=>o.visible=false); }
