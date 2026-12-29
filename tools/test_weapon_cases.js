const assert=(x,msg)=>{if(!x)throw Error(msg)};
function fresh(t){
  setSel(t); traitsReset(); for(const m of M) if(!m.dead) removeMeteor(m); M.length=0;
  for(const b of B) if(!b.dead) kill(b); B.length=0;
  PL.x=35;PL.z=0;player.position.set(35,1.2,0);pHead=0;pSpd=0;SIMT=10;
  boostKey=false;BOOSTVIS=false; fuel=1; exhausted=false; boost4Release(); BOOST4.type=-1; backKey=false;strafe=0;SPINV=0;AIMOFF=0;SPINACC=0;SPINRET=false;WHEEL.on=false;WHEEL.a=0; player.rotation.y=-Math.PI/2; TGT=new THREE.Vector3(50,0,0);
}
function rock(x,z,hp=1000,kind='large'){const m=spawnMeteor(kind,{quiet:true});m.p.set(x,1,z);m.hp=hp;m.v.set(0,0,0);m.kick.set(0,0,0);return m;}
const near=(a,b,msg)=>assert(Math.abs(a-b)<1e-7,msg+' '+a+' != '+b);
for(const t of [1,2,4,7]){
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
// 원은 정지 상태에서 운석을 막거나 데미지를 입히지 않는다.
fresh(1);const stationary=rock(35+WPNCYCLE.ringR,0);cycleDeposit(btMax());
for(let j=0;j<40;j++){SIMT+=1/60;traitStep(1/60);}
near(stationary.hp,1000,'no creation wave or passive shield damage');
assert(stationary.kick.length()===0&&manualRemaining()===5,'no shield push or charge cost');
const ringDamage=[],ringCharges=[];
for(let k=0;k<5;k++){
  for(const m of M)if(!m.dead)removeMeteor(m);M.length=0;
  PL.x=35;player.position.x=35;SIMT+=.5;traitStep(.25);
  const rock1=rock(35+WPNCYCLE.ringR-1-(k*.15),0,1000,'comet');
  const before=WPN.c,b=B.length;
  player.position.x=34.4;PL.x=34.4;SIMT+=.1;traitStep(.1);
  assert(WPN.c<before&&rock1.hp<1000,'ring moving circumference contact '+k);
  near(WPN.c,btMax()*(4-k)/5,'ring fixed 1/5 cost');
  ringDamage.push(1000-rock1.hp);ringCharges.push(WPN.c);
  assert(B.slice(b).length>0&&B.slice(b).every(q=>q.kid&&q.t===1&&q.kb===1),'ricochet every ring');
  assert(rock1.kick.length()===0,'ring no shield impulse');
  if(k<4){
    const g=weaponStrokes["1:1"].group;
    assert(g.children.slice(0,5).every((o,i)=>o.visible===(i>k))&&g.children.slice(5).every(o=>!o.visible),'outer layers removed first');
  }
  SIMT+=.03;traitStep(.03);assert(WC.used===k+1,'stationary no repeated hit');
}
assert(!WPN.on&&!weaponStrokes["1:1"].group.visible&&WC.used===5,'ring final disappears');
fresh(1);cycleDeposit(btMax()*.3);SIMT+=1;traitStep(.25);
assert(manualRemaining()===2&&weaponStrokes["1:1"].group.children.slice(0,5).every((o,i)=>o.visible===(i>=3))&&weaponStrokes["1:1"].group.children.slice(5).every(o=>!o.visible),'partial ring inner layers');
const inside=rock(35,0,1000,'comet');player.rotation.y+=.9;SIMT+=.1;traitStep(.1);
near(inside.hp,1000,'ring is not an attacking disk');
assert(manualRemaining()===2,'no 30 percent shatter');
console.log('ring: five outer-first attacks, ricochet, no passive disk pass',ringDamage,ringCharges);
// Real geometry, contact, recovery and coefficient tests for all four.
// Report every clipping failure after the remaining independent checks have executed.
const earthFailures=[];
for(const t of [1,2,4,7]){
  fresh(t);cycleDeposit(btMax());
  for(let j=0;j<40;j++){SIMT+=1/60;traitStep(1/60);}
  near(WC.length,t===1?WPNCYCLE.ringR:t===2?TRAIT.tri.L:t===4?TRAIT.star.L:TRAIT2.hamL,'configured maximum reach');
  const st=weaponStrokes[t+":"+t],g=st.group,count=()=>g.children.filter(o=>o.visible).length;
  assert(count()===5,'five visible layers');
  WPN.c=btMax()*.8;traitStep(1/60);assert(count()===4,'one layer spent');
  WPN.c=btMax()*.2;traitStep(1/60);assert(count()===1&&g.children[t===1?4:2].visible,'last stroke');
  WPN.c=btMax();traitStep(1/60);
  // Directly verify outline ratio, separation, and color from the actual geometry.
  camera.position.set(35,60,30);camera.lookAt(35,0,0);
  const N=t===1?WPNVIS.ringSegments:WPNVIS.segments;
  const path=t===1?weaponRingPath(35,0,WPNCYCLE.ringR-WPNVIS.ringSpan/2):weaponSample([[35,0],[55,0]],N);
  drawWeaponStrokes(t,path,5,1.4,1/60);
  const widths=(l,j)=>{const a=g.children[l].geometry.attributes.position;return Math.hypot(a.getX(j*2)-a.getX(j*2+1),a.getZ(j*2)-a.getZ(j*2+1));};
  const mid=(l,j)=>{const a=g.children[l].geometry.attributes.position;return [(a.getX(j*2)+a.getX(j*2+1))/2,(a.getZ(j*2)+a.getZ(j*2+1))/2]};
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(const j of [0,N/2,N-1]){
    const w=widths(0,j);
    for(let l=0;l<5;l++)assert(Math.abs(widths(l,j)/w-WPNVIS.ratio[l]/2)<.002,'exact width ratio '+t+' '+j);
    for(let l=1;l<5;l++)assert(dist(mid(l,j),mid(l-1,j))>=(widths(l,j)+widths(l-1,j))/2-1e-5,'non-overlap');
  }
  const root=dist(mid(0,0),mid(4,0)),tip=dist(mid(0,N),mid(4,N));
  assert(Math.abs(root-1.4)<1e-5,'full root span');
  const tipWidth=t===1?root:t===7?root*(URIBLADE.on?URIBLADE.hexW:1):0;
  near(tip,tipWidth,'shape tip');
  for(const o of g.children.slice(0,5)){const c=o.geometry.attributes.color,e=N*2;assert(o.material.opacity===1&&o.material.vertexColors,'full-opacity vertex gradient');assert(c.getX(e)>=c.getX(0)&&c.getY(e)>=c.getY(0)&&c.getZ(e)>=c.getZ(0),'tip brighter or ring seam');}
  if(t===1){
    const outer=g.children[0].geometry.attributes.color,inner=g.children[4].geometry.attributes.color;
    assert(outer.getX(0)>=inner.getX(0)&&outer.getY(0)>=inner.getY(0)&&outer.getZ(0)>=inner.getZ(0),'radial brightening');
    assert(dist(mid(0,0),mid(0,N))<1e-5,'closed seam');
  }
  const point=path[N/2],m=rock(point[0],point[1]+.2,1000,'large');
  for(let j=0;j<5;j++)drawWeaponStrokes(t,path,5,1.4,1/60);
  const bend=Math.max(...st.bend.map(Math.abs));
  assert(bend>0&&m.hp===1000,'contact bends without auto damage');
  m.p.set(80,1,80);for(let j=0;j<60;j++)drawWeaponStrokes(t,path,5,1.4,1/60);
  assert(Math.max(...st.bend.map(Math.abs))<bend*.001,'meteor elastic recovery');
  // Earth path with a deliberately overlapping straight/round blade.
  const eraw=t===1?weaponRingPath(9,0,WPNCYCLE.ringR-WPNVIS.ringSpan/2):weaponSample([[9,0],[9-(t===2?TRAIT.tri.L:t===4?TRAIT.star.L:TRAIT2.hamL),0]],N);
  const state={},ep=weaponEarthPath(eraw,1.4,1/60,state,t===1);
  drawWeaponStrokes(t,ep,5,1.4,1/60);
  let min=Infinity;
  for(const o of g.children.slice(0,5)){const a=o.geometry.attributes.position;for(let j=0;j<a.count;j++)min=Math.min(min,Math.hypot(a.getX(j),a.getZ(j)));}
  if(min<TRAIT2.earthR-.01)earthFailures.push('earth surface '+t+' '+min.toFixed(4));
  let minChord=Infinity;
  for(const o of g.children.slice(0,5)){const a=o.geometry.attributes.position;
    for(let j=2;j<a.count;j++){
      const x=a.getX(j-2),z=a.getZ(j-2),dx=a.getX(j)-x,dz=a.getZ(j)-z;
      const f=Math.max(0,Math.min(1,-(x*dx+z*dz)/(dx*dx+dz*dz||1)));
      minChord=Math.min(minChord,Math.hypot(x+f*dx,z+f*dz));
    }
  }
  if(minChord<TRAIT2.earthR-.01)earthFailures.push('earth chord '+t+' '+minChord.toFixed(4));
  const shifted=eraw.map(p=>[p[0]+35,p[1]]);
  const start=weaponEarthPath(shifted,1.4,1/60,state,t===1);let end;
  for(let j=0;j<90;j++)end=weaponEarthPath(shifted,1.4,1/60,state,t===1);
  const err=arr=>Math.max(...arr.map((p,i)=>dist(p,shifted[i])));
  assert(err(start)>0&&err(end)<err(start)*.001,'earth recovery');
  console.log('shape/ratio/elastic recovery',t,'min earth distance',min.toFixed(3),min>=TRAIT2.earthR-.01&&minChord>=TRAIT2.earthR-.01?'pass':'EARTH CLIP');
}
// Body rotation, natural lag, no automatic swinging in the actual update.
for(const t of [2,4,7]){
  fresh(t);cycleDeposit(btMax()*.5);for(let i=0;i<40;i++){SIMT+=1/60;traitStep(1/60);}
  const base=BA[0],tip=BA[BA.length-1],L=t===2?16:t===4?14:13;
  const m=rock(35+Math.cos(base-.2)*L*.65,Math.sin(base-.2)*L*.65,1000,'comet');
  backKey=true;boostKey=true;BOOSTVIS=true;for(let i=0;i<30;i++){SIMT+=1/60;traitStep(1/60);}
  near(BA[0],base,'no target angle override');near(BA[BA.length-1],tip,'no automatic tail turn');
  assert(WC.used===0&&m.hp===1000,'no attack merely from booster');
  player.rotation.y+=.75;SIMT+=1/60;traitStep(1/60);
  assert(Math.abs(wrapWpn(BA[0]-base))>.5,'actual body turn');assert(Math.abs(wrapWpn(BA[BA.length-1]-BA[0]))>.01,'natural lag');
  for(let i=0;i<35&&WC.used===0;i++){player.rotation.y+=.06;SIMT+=1/60;traitStep(1/60);}
  assert(WC.used>0&&m.hp<1000,'actual turn damage '+t);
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
assert(TRAIT.tri.L===16&&TRAIT.star.L===14&&TRAIT2.hamL===13&&WPNCYCLE.ringR===12,'requested release reach');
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

// Runtime reproduction: fully formed Uri blade pointing toward Earth from x=9.
fresh(7);PL.x=9;player.position.set(9,1.2,0);cycleDeposit(btMax());
for(let j=0;j<40;j++){SIMT+=1/60;traitStep(1/60);}
let uriEarthMin=Infinity;
for(const o of weaponStrokes["7:7"].group.children.slice(0,5)){
  const a=o.geometry.attributes.position;
  for(let j=0;j<a.count;j++)uriEarthMin=Math.min(uriEarthMin,Math.hypot(a.getX(j),a.getZ(j)));
}
if(uriEarthMin<TRAIT2.earthR-.01)
  earthFailures.push('Uri live geometry '+uriEarthMin.toFixed(4));
assert(!earthFailures.length,earthFailures.join('; '));
