const originalMove=movePlayer,originalAuto=autoStep;
movePlayer=()=>{};autoStep=()=>{};
const round=x=>+x.toFixed(3);
const out=[];
function reset(t,L,seed){
  let rng=seed;Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
  setSel(t);GAME.on=false;GAME.over=false;STRESS=true;MCOUNT=0;FIRE=0;INJ=L;ATT=0;MIXMODE='same';MODEL='v2';
  traitsReset();buildHalo();buildAtt();benchClear();M.length=0;B.length=0;LATER.length=0;PULLS.length=0;FX.length=0;EHITS.length=0;
  PL.set(35,0,0);player.position.set(35,1.2,0);pHead=0;pSpd=0;SIMT=10;shield=100;score=0;BOOSTVIS=false;boostKey=false;TGT=null;AUTO.on=false;LOCK=null;lightShot=false;
  for(const a of AI)a.o.visible=false;
}
for(const t of [0,1,2,3,4,5,6,7])for(const L of [0,8,24])for(const d of [6,14])for(const seed of [601,602,603]){
  reset(t,L,seed);const cap=btMax(),main=MAINVOL;
  const rocks=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,m=spawnMeteor('comet',{quiet:true});m.p.set(35+d*Math.cos(a),1,d*Math.sin(a));m.hp=1e6;m.r=1;m.sp=0;m.v.set(0,0,0);m.kick.set(0,0,0);return m;});
  if(cycleStrike())cycleDeposit(cap);
  if(t===6){for(let i=0;i<magCap();i++){const a=i/Math.max(1,magCap())*Math.PI*2,b=spawnBullet(6,new THREE.Vector3(35+Math.cos(a),1.2,Math.sin(a)),new THREE.Vector3(1,0,0),{kid:true,n:1,sp:1,life:9,noJit:true});if(b){b.hover=true;b.dashed=false;b.v.set(0,0,0);}}}
  let peak=0,used=0,kickPeak=0;
  for(let j=0;j<360;j++){
    SIMT+=1/30;const tm=j/30;
    if(cycleStrike()){
      PL.x=35+3*Math.sin(3*tm);player.position.x=PL.x;player.rotation.y=4*tm;
    } else BOOSTVIS=j<36;
    simStep(1/30,SIMT,10000+SIMT*1000);
    peak=Math.max(peak,BT.p, WPN.c, ...ESC.map(e=>e.c), ...CLONES.map(c=>c.c||0));
    used=Math.max(used,WC.used);
    for(const m of rocks)kickPeak=Math.max(kickPeak,m.kick.length());
  }
  out.push({t,L,d,seed,cap:round(cap),main:round(main),peak:round(peak),hits:used,hp:round(rocks.reduce((sum,m)=>sum+1e6-m.hp,0)),targets:rocks.filter(m=>m.hp<1e6).length,kick:round(kickPeak)});
}
console.log(JSON.stringify(out));
