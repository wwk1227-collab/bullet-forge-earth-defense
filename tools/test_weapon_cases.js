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
 for(let i=0;i<120&&WPN.on;i++){SIMT+=.025;cycleSwordStep(.025,Math.PI,20);}
 assert(!WPN.on&&WC.used===3,'3 swings break');assert(B.length>0,'fragments');assert(m.hp<1000-c,'sweep damage');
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
 if(t===4) assert(weaponStrokes[4].group.children.filter(o=>o.visible).length===3,'star 3 strokes');
 WPN.c=c*2/3;WC.used=1;traitStep(1/60);
 assert(Math.abs(bladeLen-length)<1e-7,'no shortening after hit '+t);
 if(t===4) assert(weaponStrokes[4].group.children.filter(o=>o.visible).length===2,'star 2 strokes');
 WPN.c=c/3;WC.used=2;traitStep(1/60);
 assert(Math.abs(bladeLen-length)<1e-7,'no shortening after second hit '+t);
 if(t===4) assert(weaponStrokes[4].group.children.filter(o=>o.visible).length===1,'star 1 stroke');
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
fresh(7); WPN.on=true;WPN.c=WPN.c0=btMax();WPN.pop=SIMT;
for(let j=0;j<40;j++){SIMT+=1/60;traitStep(1/60);}
const hl=hamL;
WPN.c=WPN.c0/3;traitStep(1/60);
assert(hamL===hl,'hammer reach fixed');
assert(weaponStrokes[7].group.children.filter(o=>o.visible).length===1,'hammer remaining stroke');
WPN.c=WPN.c0*.01;traitStep(1/60);
assert(!WPN.on&&hamL===0&&B.length>0,'hammer depletion shatters');
console.log('meteor bend, recovery and hammer shatter pass');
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
