// Capacity regression: actual configuration, growth, independent editing, exact weapon partition.
const assert=(x,msg)=>{if(!x)throw Error(msg)};
const near=(x,y,msg)=>assert(Math.abs(x-y)<1e-8,msg+' '+x+' != '+y);
assert(BT_CAP.length===8&&BT_CAP.every(v=>v===60),'all eight 60');
assert(TRAIT.tri.L===16&&TRAIT.star.L===14&&TRAIT2.hamL===13&&WPNCYCLE.ringR===7,'lengths');
for(const t of [0,1,2,3,4,5,6,7]){
  setSel(t);GAME.on=false;ATT=0;STRESS=true;
  for(const growth of [0,8,16,24]){
    INJ=growth;buildHalo();buildAtt();const main=MAINVOL;
    near(btMax(),60,'capacity independent at growth '+growth);
    near(btVolume(),10,'skill volume independent');
    const alt=42+t*3;setBtCapacity(t,alt);
    near(btMax(),alt,'individually applied');
    near(MAINVOL,main,'normal fire volume not edited');
    assert(BT_CAP.every((v,i)=>v===(i===t?alt:60)),'other tanks untouched');
    assert(!setBtCapacity(t,NaN)&&!setBtCapacity(t,0),'invalid input rejected');
    setBtCapacity(t,60);
  }
  console.log('capacity and growth pass',t);
}
for(const t of [1,2,4,7]){
  setSel(t);traitsReset();for(const b of B)if(!b.dead)kill(b);B.length=0;
  GAME.on=false;MAINVOL=BASE_V[t]*10;
  const grains=()=>B.filter(b=>!b.dead).reduce((sum,b)=>sum+b.n,0);
  manualFragments([[35,0],[40,0]],12,null,0,1);
  near(grains(),4,'4 grains per 12 spent, independent of MAINVOL');
  for(const b of B)if(!b.dead)kill(b);B.length=0;
  MAINVOL=1;manualFragments([[35,0],[40,0]],12,null,0,1);near(grains(),4,'1:1 capacity conversion unaffected by normal bullets');
  setBtCapacity(t,90);assert(!WPN.on&&BT.p===0,'active capacity edits reset selected trait');
  for(const b of B)if(!b.dead)kill(b);B.length=0;
  manualFragments([[35,0],[40,0]],18,null,0,1);near(grains(),6,'larger reservoir increases child count');
  setBtCapacity(t,60);cycleDeposit(60);near(manualUnit(),12,'one of five');assert(manualRemaining()===5,'five layers');
}
setSel(5);traitsReset();const fake={o:{position:new THREE.Vector3(35,1.2,0)},c:60};
MAINVOL=1;const old=B.length;turShoot(fake,{p:new THREE.Vector3(45,1.2,0)});
const shots=LATER.length;for(const l of LATER)l.fn();LATER.length=0;
assert(B.slice(old).reduce((sum,b)=>sum+b.n,0)===10,'clone full shot from independent volume');assert(shots>0,'clone scheduled real shots');
console.log('independent melee/clone grains, 5 lines and UI controls pass');
assert(btCapFields.innerHTML.includes('id="btCap0"')&&btCapFields.innerHTML.includes('id="btCap7"'),'8 capacity inputs rendered');
