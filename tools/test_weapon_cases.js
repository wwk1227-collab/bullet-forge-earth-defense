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
