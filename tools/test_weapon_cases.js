const assert=(x,msg)=>{if(!x)throw Error(msg)};
function fresh(t){
  setSel(t); traitsReset(); for(const m of M) if(!m.dead) removeMeteor(m); M.length=0;
  for(const b of B) if(!b.dead) kill(b); B.length=0;
  PL.x=35;PL.z=0;player.position.set(35,1.2,0);pHead=0;pSpd=0;SIMT=10;
  boostKey=false;BOOSTVIS=false; backKey=false;strafe=0;WHEEL.on=false;TGT=new THREE.Vector3(50,0,0);
}
function rock(x,z,hp=1000,kind='large'){const m=spawnMeteor(kind,{quiet:true});m.p.set(x,1,z);m.hp=hp;m.v.set(0,0,0);m.kick.set(0,0,0);return m;}
for(const t of [2,4]){
 fresh(t); const m=rock(35,5);BT.p=btMax();boostKey=true;cycleSummon();boostKey=false;
 assert(WPN.on&&BT.p===0,'create'); const c=WPN.c0;
 assert(m.hp<1000,'wave');SIMT+=1;
 for(let i=0;i<40;i++){SIMT+=.025;cycleSwordStep(.025,Math.PI,20);}
 assert(WC.used===0,'target-only no swing');
 backKey=true;
 for(let i=0;i<500&&WPN.on;i++){SIMT+=.025;cycleSwordStep(.025,Math.PI,20);}
 assert(!WPN.on&&WC.used===cycleHits(),'all swings break');assert(B.length>0,'fragments');assert(m.hp<1000-c,'sweep damage');
 BT.p=btMax()*.5;cycleSummon();assert(WPN.on&&BT.p===0&&WC.used===0,'auto remake');
 console.log('sword',t,'pass',m.hp,'children',B.length);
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
 fresh(t);BT.p=btMax()*.7;boostKey=true;cycleSummon();boostKey=false;
 for(let j=0;j<40;j++){SIMT+=1/60;traitStep(1/60);}
 const length=bladeLen,c=WPN.c0;
 assert(length>0,'initial blade length');
 if(t===4) assert(weaponStrokes[4].group.children.filter(o=>o.visible).length===5,'star 5 strokes');
 if(t===2) assert(PTR.filter(o=>o.visible).length===10,'triangle 10 markers');
 WPN.c=c*(cycleHits()-1)/cycleHits();WC.used=1;traitStep(1/60);
 assert(Math.abs(bladeLen-length)<1e-7,'no shortening after hit '+t);
 if(t===4) assert(weaponStrokes[4].group.children.filter(o=>o.visible).length===4,'star 4 strokes');
 if(t===2) assert(PTR.filter(o=>o.visible).length===9&&!PTR[0].visible&&PTR[9].visible,'triangle far end fill');
 WPN.c=c/cycleHits();WC.used=cycleHits()-1;traitStep(1/60);
 assert(Math.abs(bladeLen-length)<1e-7,'no shortening after second hit '+t);
 if(t===4) assert(weaponStrokes[4].group.children.filter(o=>o.visible).length===1,'star 1 stroke');
 if(t===2) assert(PTR.filter(o=>o.visible).length===1&&PTR[9].visible,'triangle last marker at tip');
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
fresh(7); BT.p=btMax();boostKey=true;cycleSummon();boostKey=false;
for(let j=0;j<40;j++){SIMT+=1/60;traitStep(1/60);}
const hl=hamL;assert(hl>0,'hammer created');
assert(weaponStrokes[7].group.children.filter(o=>o.visible).length===3,'hammer 3 strokes');
const hm=rock(35,12);
backKey=true;
for(let j=0;j<500&&WC.used<1;j++){SIMT+=1/60;traitStep(1/60);}
assert(WPN.on&&WC.used===1&&hamL===hl,'hammer reach fixed after first swing');
assert(weaponStrokes[7].group.children.filter(o=>o.visible).length===2,'hammer 2 remaining strokes');
assert(hm.kick.length()>0,'hammer home run/push');
hm.p.set(35,0,12); // hold target close for the rest of this deterministic test
for(let j=0;j<500&&WPN.on;j++){SIMT+=1/60;traitStep(1/60);}
assert(!WPN.on&&hamL===0&&B.length>0&&WC.used===3,'hammer final swing shatters');
console.log('meteor bend, recovery and hammer shatter pass');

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
assert(WPNCYCLE.swingRate[2]>WPNCYCLE.swingRate[4]&&WPNCYCLE.swingRate[4]>WPNCYCLE.swingRate[7],'rotation speed ordering');
for(let u=0;u<8;u++) for(let n=45;n<85;n++) for(let l=0;l<4;l++){
 const m=attachmentPitch(u,n,l);
 assert(m===n||(l===3&&u!==5&&u!==7&&m===n-12),'only fourth pitch fold, chord pitch class retained');
}
console.log('fourth slot and attachment pitch mapping pass');
for(const t of [2,4,1,7,0,3,5,6]){
 fresh(t); GAME.on=true; GAME.over=false; BOOSTVIS=true; boostKey=true;
 for(let i=0;i<180;i++){SIMT+=1/60;traitStep(1/60);}
 console.log('trait smoke',t,WPN.on,B.length);
}
for(const t of [2,4,1,7,0,3,5,6]){
 setSel(t); GAME.players=1; DIFF='normal'; gameStart(); GAME.inv=999;AUTO.on=true;
 let n=0,dist=0,last=PL.clone();
 for(let k=0;k<600&&!GAME.over;k++){SIMT+=1/30;simStep(1/30,SIMT,performance.now());dist+=last.distanceTo(PL);last.copy(PL);n++;}
 assert(n>0&&dist>0,'game loop moved '+t);
 console.log('20s loop',t,'frames',n,'distance',dist.toFixed(1),'score',score);
}
