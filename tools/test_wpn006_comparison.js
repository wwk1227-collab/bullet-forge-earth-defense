const assert=(x,msg)=>{if(!x)throw Error(msg)};
function fresh(t){
  setSel(t); traitsReset(); for(const m of M) if(!m.dead) removeMeteor(m); M.length=0;
  for(const b of B) if(!b.dead) kill(b); B.length=0;
  PL.x=35;PL.z=0;player.position.set(35,1.2,0);pHead=0;pSpd=0;SIMT=10;
  boostKey=false;BOOSTVIS=false; fuel=1; exhausted=false; boost4Release(); BOOST4.type=-1; backKey=false;strafe=0;SPINV=0;AIMOFF=0;SPINACC=0;SPINRET=false;WHEEL.on=false;WHEEL.a=0; player.rotation.y=-Math.PI/2; TGT=new THREE.Vector3(50,0,0);
}
function rock(x,z,hp=1000,kind='large'){const m=spawnMeteor(kind,{quiet:true});m.p.set(x,1,z);m.hp=hp;m.v.set(0,0,0);m.kick.set(0,0,0);return m;}
const near=(a,b,msg)=>assert(Math.abs(a-b)<1e-7,msg+' '+a+' != '+b);

// Isolated fixed-field comparison, not a full match. Keep actual child movement,
// onHit, explosion, penetration, body impact, and existing damage calculations.
// Five spent strikes per seed, each at the corresponding remaining charge.
const origHit=onHit;
let emittedSet=new Set(), landed=new Set();
onHit=function(b,m){ if(emittedSet.has(b)) landed.add(b); return origHit(b,m); };
const totals=[];
for(const mode of ['single','cluster']) for(const t of [1,2,4,7]){
  let hits=0,emitted=0,grains=0,landedShots=0,damage=0,direct=0,damaged=0;
  for(let seedIdx=0;seedIdx<10;seedIdx++) for(let strike=0;strike<5;strike++){
    let rng=5000+seedIdx*71+strike*17;
    Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
    fresh(t);GAME.on=false;GAME.over=false;AUTO.on=false;STRESS=true;MCOUNT=0;FIRE=0;MAINVOL=BASE_V[t];
    PULLS.length=0; LATER.length=0; FX.length=0; TGT=null; BOOSTVIS=false;
    const rocks=[rock(41,0,1000,'normal')];
    if(mode==='cluster') for(const [x,z] of [[43.8,0],[45.7,.2],[42,2.6],[41,-2.6],[39,3],[46,-3]]){
      rocks.push(rock(x,z,1000,'normal'));
    }
    for(const m of rocks){m.sp=0;m.r=1.25;m.v.set(0,0,0);m.kick.set(0,0,0);}
    cycleDeposit(btMax()*(5-strike)/5); SIMT+=1;
    const L=t===2?18:t===4?14:11;
    const path=a=>Array.from({length:TRAIT.bendN+1},(_,i)=>[35+Math.cos(a)*L*i/TRAIT.bendN,Math.sin(a)*L*i/TRAIT.bendN]);
    if(t===1)manualStrikeStep(.25,0,weaponRingPath(34,0,6.4-strike*.15),.6-strike*.15,undefined,[34,0]);
    else manualStrikeStep(.25,-.5,path(-.5),.35);
    SIMT+=.1;
    assert(t===1?manualStrikeStep(.1,0,weaponRingPath(35,0,6.4-strike*.15),.6-strike*.15,undefined,[35,0]):manualStrikeStep(.1,.5,path(.5),.35),'comparison strike missed');
    hits++;
    const hp0=rocks.reduce((a,m)=>a+1000-m.hp,0);
    direct+=hp0;
    emittedSet=new Set(B); landed=new Set();
    emitted+=B.length;grains+=B.reduce((a,b)=>a+b.n,0);
    // Stop additional weapon strikes and normal guns so all subsequent damage is
    // attributable to the emitted children (including explosion splash).
    cycleBreak(); TGT=null;
    for(let j=0;j<66;j++){SIMT+=1/60;simStep(1/60,SIMT,10000+SIMT*1000);}
    landedShots+=landed.size;
    damage+=rocks.reduce((a,m)=>a+1000-m.hp,0);
    damaged+=rocks.filter(m=>m.hp<1000).length;
  }
  totals.push({mode,t,hits,emitted,grains,landedShots,hitRate:+(100*landedShots/emitted).toFixed(1),
    totalDamagePer5:+(damage/10).toFixed(2),directPer5:+(direct/10).toFixed(2),
    childDamagePer5:+((damage-direct)/10).toFixed(2),targetsPerStrike:+(damaged/hits).toFixed(2)});
}
console.log(JSON.stringify(totals,null,2));
