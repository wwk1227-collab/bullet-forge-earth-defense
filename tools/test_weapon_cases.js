const assert=(x,msg)=>{if(!x)throw Error(msg)};
function fresh(t){
  setSel(t); traitsReset(); for(const m of M) if(!m.dead) removeMeteor(m); M.length=0;
  for(const b of B) if(!b.dead) kill(b); B.length=0;
  PL.x=35;PL.z=0;player.position.set(35,1.2,0);pHead=0;pSpd=0;SIMT=10;
  boostKey=false;BOOSTVIS=false; fuel=1; exhausted=false; boost4Release(); BOOST4.type=-1; backKey=false;strafe=0;SPINV=0;AIMOFF=0;SPINACC=0;SPINRET=false;WHEEL.on=false;WHEEL.a=0; player.rotation.y=-Math.PI/2; TGT=new THREE.Vector3(50,0,0);
}
function rock(x,z,hp=1000,kind='large'){const m=spawnMeteor(kind,{quiet:true});m.p.set(x,1,z);m.hp=hp;m.v.set(0,0,0);m.kick.set(0,0,0);return m;}
const near=(a,b,msg)=>assert(Math.abs(a-b)<1e-7,msg+' '+a+' != '+b);
for(const t of [2,4,7]){
  fresh(t); let mx=btMax();
  fuel=0; BT.p=mx*.13; boostKey=true;
  assert(boost4Step(.1)&&BOOST4.source==='reserve','partial reserve works without normal fuel');
  const spent=mx*WPNMANUAL.reserveDrain*.1;
  near(BT.p,mx*.13-spent,'reserve drain'); near(WPN.c,spent,'exact transfer'); near(fuel,0,'no normal drain');
  const prior=BT.p; BOOSTVIS=true; SIMT+=.1; traitStep(.1); near(BT.p,prior,'no reserve self recharge');
  for(let j=0;j<20;j++) boost4Step(.1);
  near(BT.p,0,'reserved depleted'); near(WPN.c,mx*.13,'all reserved energy transferred'); assert(!BOOST4.active,'both empty blocked');
  fresh(t); mx=btMax(); fuel=.12; BT.p=0; boostKey=true;
  assert(boost4Step(.1)&&BOOST4.source==='normal'&&!WPN.on,'normal selected no instant weapon');
  near(fuel,.12-.1*CTRL.boostDrain,'normal drain'); near(BT.p,mx/BTCFG.fillT*.1,'normal charge');
  for(let j=0;j<10;j++) boost4Step(.1); const stored=BT.p;
  assert(stored>0&&!BOOST4.active&&!WPN.on,'normal exhausted, held does not switch');
  for(let j=0;j<10;j++)boost4Step(.1); near(BT.p,stored,'no held free recharge');
  boostKey=false; boost4Step(.1); const norm=fuel;
  boostKey=true; assert(boost4Step(.1)&&BOOST4.source==='reserve'&&WPN.on,'release selects reserve');
  near(fuel,norm,'normal kept on reserve'); near(BT.p+WPN.c,stored,'1:1 conservation');
  fresh(t); mx=btMax(); BT.p=mx*.01;fuel=.5;boostKey=true;
  assert(boost4Step(.1),'last reserve'); near(fuel,.5,'no double consumption');near(WPN.c,mx*.01,'last fraction deposited');
  assert(boost4Step(.1)&&BOOST4.source==='normal','reserve to normal after exhausted');
  const w=WPN.c;for(let j=0;j<3;j++)boost4Step(.1);
  near(WPN.c,w,'normal charging does not feed existing weapon');
  fresh(t);fuel=0;BT.p=0;boostKey=true;assert(!boost4Step(.1)&&!WPN.on,'no energy no boost');
  fresh(t); fuel=0;BT.p=btMax()*.2;boostKey=true;TGT=null;
  assert(!boost4Step(.1),'no target no consume'); near(BT.p,btMax()*.2,'no target preserved');
  TGT=new THREE.Vector3(60,0,0);movePlayer(.05);assert(BOOST4.active&&pSpd>0&&WPN.on,'actual reserve movement from zero normal fuel');
  const old=WPN.c;const left=BT.p;boost4Step(.05);near(WPN.c-old,left-BT.p,'recharge existing weapon');
  fresh(t);mx=btMax();cycleDeposit(mx*.99);BT.p=mx*.5;fuel=0;boostKey=true;boost4Step(.1);near(WPN.c,mx,'weapon charge cap');near(BT.p,mx*.5-mx*WPNMANUAL.reserveDrain*.1,'overflow used only as movement');
  fresh(t);mx=btMax();cycleDeposit(mx*.2);assert(manualRemaining()===Math.ceil(.2*cycleHits()-1e-8),'partial charge gives proportional slots');cycleDeposit(mx*.4);assert(manualRemaining()===Math.ceil(.6*cycleHits()-1e-8),'recharge restores slots');cycleDeposit(mx);assert(manualRemaining()===cycleHits(),'full count capped');
  console.log('fuel source and conservation',t,'pass');
}
// 실제 수동 궤적만 판정: 정지한 꼬리/근처 적/부스터 키로 자동 공격하지 않음.
for(const t of [2,4,7]){
  fresh(t);const full=btMax(); cycleDeposit(full); SIMT+=1;
  const L=t===2?TRAIT.tri.L:t===4?TRAIT.star.L:TRAIT2.hamL;
  const path=a=>[[35,0],[35+Math.cos(a)*L,Math.sin(a)*L]];
  const n=cycleHits(); let last=null;
  for(let k=0;k<n;k++){
    if(last){ removeMeteor(last); M.length=0; }
    SIMT+=.5; manualStrikeStep(.25,-.5,path(-.5),.35);
    last=rock(35+L*.8,0,1000);
    boostKey=true;BOOSTVIS=true;backKey=true;
    manualStrikeStep(.1,-.5,path(-.5),.35);
    assert(WC.used===k&&last.hp===1000,'no auto attack '+t);
    const bulletsBefore=B.length;
    SIMT+=.1; assert(manualStrikeStep(.1,.5,path(.5),.35),'swept manual contact '+t+' '+k);
    const kids=B.slice(bulletsBefore);
    assert(kids.length>0&&kids.every(b=>b.kid&&b.t===t),'every spent stroke releases typed kids '+t);
    if(t===2) assert(kids.every(b=>b.kp===WPNKID.pierce),'penetrating children');
    if(t===7) assert(kids.every(b=>b.boom),'explosive children');
    assert(WC.used===k+1,'one strike deduct '+t);
    near(WPN.c,full*(n-k-1)/n,'charge conserved per strike');
    if(k<n-1){ assert(last.hp<1000&&WPN.on,'manual damage'); SIMT+=.02;
      manualStrikeStep(.02,.51,path(.51),.35); assert(WC.used===k+1,'no double hit same contact');
    }
  }
  assert(!WPN.on&&B.length>0&&WC.used===n,'final shatter '+t);
  assert(t!==7||last.kick.length()>0,'hammer keeps kick');
  assert(!WPN.on,'does not automatically summon until reserve deposit');
  cycleDeposit(1); assert(WPN.on&&WC.used===0,'new weapon only on deposit');
  fresh(t);cycleDeposit(btMax()*.25); const partialN=manualRemaining(); SIMT+=1;
  for(let k=0;k<partialN;k++){
    if(k){removeMeteor(last);M.length=0;}
    SIMT+=.5;manualStrikeStep(.25,-.5,path(-.5),.35);
    last=rock(35+L*.8,0,1000);SIMT+=.1;assert(manualStrikeStep(.1,.5,path(.5),.35),'partial manual contact');
    assert(manualRemaining()===partialN-k-1,'one slot per partial attack');
  }
  assert(!WPN.on&&B.length>0,'partial last attack breaks');
  console.log('manual swept contact and final fragments',t,'pass');
}
fresh(1);let m=rock(42,0);BT.p=btMax();boostKey=true;cycleSummon();boostKey=false;
assert(WPN.on&&m.kick.x>0,'shield create push');shieldR=11;
let small=rock(42,0,1000,'comet');small.v.x=-3;
m.v.x=-9;let a=cycleShieldCost(m,1,0),b=cycleShieldCost(small,1,0);assert(a>b,'mass and speed');
WPN.c=WPN.c0*.3;shieldFire(m,1,0,0,0);
assert(!WPN.on&&B.length>0,'threshold collision shatter');
BT.p=btMax()*.6;cycleSummon();assert(WPN.on&&BT.p===0,'shield rearm');
traitsReset();assert(!WPN.on&&WC.type===-1&&BT.p===0,'reset');
console.log('shield pass',a,b);
// WPN-001 시각 회귀: 실제 게임 갱신에서 충전만 줄여 길이·선 개수 검사.
for(const t of [2,4]){
 fresh(t);cycleDeposit(btMax());
 for(let j=0;j<40;j++){SIMT+=1/60;traitStep(1/60);}
 const length=bladeLen,c=WPN.c0;
 near(length,t===2?28:22,'fixed full blade length');
 assert(weaponStrokes[t].group.children.filter(o=>o.visible).length===5,'five strokes '+t);
 assert(!bendO.visible&&!PTR.some(o=>o.visible),'old filled blade/triangle markers hidden');
 WPN.c=c*(cycleHits()-1)/cycleHits();WC.used=1;traitStep(1/60);
 assert(Math.abs(bladeLen-length)<1e-7,'no shortening after hit '+t);
 assert(weaponStrokes[t].group.children.filter(o=>o.visible).length===4,'four strokes '+t);
 WPN.c=c/cycleHits();WC.used=cycleHits()-1;traitStep(1/60);
 assert(Math.abs(bladeLen-length)<1e-7,'no shortening after second hit '+t);
 assert(weaponStrokes[t].group.children.filter(o=>o.visible).length===1&&weaponStrokes[t].group.children[2].visible,'last center stroke '+t);
 console.log('fixed reach',t,length);
}
fresh(1);BT.p=btMax()*.5;boostKey=true;cycleSummon();boostKey=false;
for(let j=0;j<40;j++) traitStep(1/60);
for(const [f,count] of [[1,4],[.75,3],[.5,2],[.3,1]]){
 WPN.c=WPN.c0*f;traitStep(1/60);
 assert(shieldO.children.filter(o=>o.visible).length===count,'shield bands '+f);
}
WPN.c=WPN.c0;PL.x=9;player.position.set(9,1.2,0);
shieldR=10;traitStep(1/60);
const ring=shieldO.children.find(o=>o.visible);
const ps=ring.geometry.attributes.position;
let min=Infinity;
for(let i=0;i<ps.count;i++) min=Math.min(min,Math.hypot(ps.getX(i)+UPP.x,ps.getZ(i)+UPP.z));
assert(min>=TRAIT2.earthR-.01,'earth clip surface '+min);
console.log('shield bands and earth',min);
fresh(4);
const mr=rock(40,.2,1000,'large');
drawWeaponStrokes(4,[[35,0],[45,0]],3,1,1/30,true);
const st=weaponStrokes[4],max=()=>Math.max(...st.bend.map(Math.abs));
const bending=max();
assert(bending>0,'meteor contact bends line');
assert(mr.hp===1000,'visual bend does not deal damage');
mr.p.set(80,1,0);
for(let j=0;j<60;j++)drawWeaponStrokes(4,[[35,0],[45,0]],3,1,1/60,true);
assert(max()<bending*.001,'bend recovers');
fresh(7); cycleDeposit(btMax());
for(let j=0;j<40;j++){ SIMT+=1/60; traitStep(1/60); }
near(hamL,18,'hammer reach 18'); assert(weaponStrokes[7].group.children.filter(o=>o.visible).length===5,'hammer 5 strokes');
WPN.c*=4/5;WC.used=1;traitStep(1/60);
near(hamL,18,'hammer length fixed');assert(weaponStrokes[7].group.children.filter(o=>o.visible).length===4,'hammer 4 remaining strokes');
console.log('meteor bend, recovery and hammer length pass');
for(const t of [2,4,7]){
 fresh(t);const mx=btMax();cycleDeposit(mx*.25);
 for(let i=0;i<40;i++){SIMT+=1/60;traitStep(1/60);}
 const visible=()=>weaponStrokes[t].group.children.filter(o=>o.visible).length;
 assert(visible()===Math.ceil(.25*cycleHits()-1e-8),'partial geometry '+t);
 cycleDeposit(mx*.45);SIMT+=1/60;traitStep(1/60);assert(visible()===Math.ceil(.7*cycleHits()-1e-8),'recharged geometry '+t);
 // Real contact in the displayed weapon while manually turning body (not direct synthetic collision call).
 const L=t===2?28:t===4?22:18;
 const base=Math.PI;const m=rock(35+Math.cos(base-.2)*L*.65,Math.sin(base-.2)*L*.65,1000,'comet');
 const before=WPN.c; for(let i=0;i<35&&WPN.c===before;i++){player.rotation.y+=.06;SIMT+=1/60;traitStep(1/60);}
 assert(WPN.c<before&&m.hp<1000,'actual natural body rotation hits '+t);
 assert(visible()===manualRemaining(),'geometry deduct after contact '+t);
}

// 확인: 실제 꼬리 각도는 타깃 유무가 아니라 몸체의 회전으로만 부드럽게 변한다.
for(const t of [2,4,7]){
 fresh(t);cycleDeposit(btMax()*.5);for(let i=0;i<40;i++){SIMT+=1/60;traitStep(1/60);}
 const base=BA[0], tip=BA[BA.length-1];const m=rock(35,12);
 backKey=true;boostKey=true;BOOSTVIS=true;for(let i=0;i<30;i++){SIMT+=1/60;traitStep(1/60);}
 near(BA[0],base,'no target angle override');near(BA[BA.length-1],tip,'no automatic tail turn');
 assert(WC.used===0&&m.hp===1000,'no attack merely from booster');
 player.rotation.y+=.75;SIMT+=1/60;traitStep(1/60);
 assert(Math.abs(wrapWpn(BA[0]-base))>.5,'body turns');
 assert(Math.abs(wrapWpn(BA[BA.length-1]-BA[0]))>.01,'natural tail lag preserved');
}
// Five individually spaced ribbons, stable center, exact silhouettes and opaque bright same-color tips.
for(const t of [2,4,7]){
  fresh(t);cycleDeposit(btMax());camera.position.set(35,60,30);camera.lookAt(35,0,0);
  const N=WPNVIS.segments,path=[[35,0],[55,0]],span=1.4;
  drawWeaponStrokes(t,path,5,span,1/60);
  const g=weaponStrokes[t].group,mid=(l,j)=>{const a=g.children[l].geometry.attributes.position;return (a.getZ(j*2)+a.getZ(j*2+1))/2};
  const sep=j=>mid(4,j)-mid(0,j);
  assert(Math.abs(sep(0)-span)<1e-6,'root width');
  near(mid(2,0),0,'central stroke');
  assert(t===2?sep(N/2)<span*.51:Math.abs(sep(N/2)-span)<1e-6,'shape midpoint '+t);
  assert(t===7?Math.abs(sep(N)-span)<1e-6:Math.abs(sep(N))<1e-6,'shape tip '+t);
  for(const o of g.children){
    const s=o.geometry.attributes.color, a=o.geometry.attributes.position, end=N*2;
    assert(!o.material.transparent&&o.material.vertexColors,'opaque vertex gradient');
    assert(s.getX(end)>=s.getX(0)&&s.getY(end)>=s.getY(0)&&s.getZ(end)>=s.getZ(0),'tip brighter');
    for(let j=0;j<N;j++){
      assert(Math.abs(a.getZ(j*2+1)-a.getZ(j*2))<=sep(j)/4+1e-6,'no overlapping adjacent widths');
    }
  }
  for(let n=4;n>=1;n--){
    drawWeaponStrokes(t,path,n,span,1/60);
    assert(g.children.filter(o=>o.visible).length===n&&g.children[2].visible,'stable center count '+n);
  }
  console.log('five ribbons, shape, color and nonoverlap',t,'pass');
}
fresh(3);const h=rock(36,0);BOOSTVIS=true;boostKey=true;
for(let j=0;j<60;j++){SIMT+=1/60;traitStep(1/60);}
assert(hanuiCount()===1&&HVX[0].x===35,'fixed vortex created');
const prev=h.hp;PL.x=70;player.position.set(70,1.2,0);const far=rock(71,0);
for(let j=0;j<60;j++){SIMT+=1/60;traitStep(1/60);}
assert(HVX[0].x===35&&Math.abs(h.p.x-35)<3,'original meteor stays at vortex');
assert(far.p.x===71&&far.hp===1000&&!far.held,'near player meteor not dragged or damaged');
assert(!h.held&&h.hp<=prev,'vortex damage preserved');
BOOSTVIS=false;boostKey=false;traitStep(1/60);
assert(!h.held&&h.kick.length()===0&&far.kick.length()===0,'no throw on release');
assert(HVX[0].max>0,'vortex persists after boost');
BOOSTVIS=true;boostKey=true;traitStep(1/60);assert(hanuiCount()===2,'second fixed vortex');
traitsReset();assert(hanuiCount()===0,'vortex reset');
console.log('Hanui fixed vortex, no follow/throw, multiple/reset pass');
assert(GAMECFG.attMax===32&&hexOpen(3,{0:0,1:0,2:0}),'fourth slot stays open');
assert(TRAIT.tri.L===28&&TRAIT.star.L===22&&TRAIT2.hamL===18,'requested reach');
for(let u=0;u<8;u++) for(let n=45;n<85;n++) for(let l=0;l<4;l++){
 const m=attachmentPitch(u,n,l);
 assert(m===n||(l===3&&u!==5&&u!==7&&m===n-12),'only fourth pitch fold, chord pitch class retained');
}
console.log('fourth slot and attachment pitch mapping pass');
for(const t of [2,4,1,7,0,3,5,6]){
 fresh(t); GAME.on=true; GAME.over=false; BOOSTVIS=true; boostKey=true; if(cycleStrike()) BT.p=btMax()*.3;
 for(let i=0;i<180;i++){SIMT+=1/60;if(cycleStrike())boost4Step(1/60);traitStep(1/60);}
 console.log('trait smoke',t,WPN.on,B.length);
}
for(const t of [2,4,1,7,0,3,5,6]){
 setSel(t); GAME.players=1; DIFF='normal'; gameStart(); GAME.inv=999;AUTO.on=true;
 let n=0,dist=0,last=PL.clone();
 for(let k=0;k<600&&!GAME.over;k++){SIMT+=1/30;simStep(1/30,SIMT,performance.now());dist+=last.distanceTo(PL);last.copy(PL);n++;}
 assert(n>0&&dist>0,'game loop moved '+t);
 console.log('20s loop',t,'frames',n,'distance',dist.toFixed(1),'score',score);
}
