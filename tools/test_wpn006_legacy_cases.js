// WPN-006: seeded other-four baseline trace (run on original candidate and WPN-004).
traitStep2(0,0);
for(const t of [0,3,5,6]){
 let rng=1000+t;
 Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
 setSel(t);GAME.players=1;DIFF='normal';fuel=1;exhausted=false;boostKey=false;BOOSTVIS=false;
 pHead=-Math.PI/2;pSpd=0;SPINV=0;AIMOFF=0;SPINACC=0;SPINRET=false;WHEEL.on=false;WHEEL.a=0;
 gameStart();GAME.inv=999;AUTO.on=true;AUTO.hold=0;AUTO.mode=0;
 const data=[]; let last=PL.clone(),dist=0;
 for(let i=0;i<600;i++){
  SIMT+=1/30;simStep(1/30,SIMT,10000+SIMT*1000);
  dist+=last.distanceTo(PL);last.copy(PL);
  if(i%60===59)data.push([score,+fuel.toFixed(8),+BT.p.toFixed(8),+WPN.c.toFixed(8),+dist.toFixed(8),B.length,M.filter(m=>!m.dead).length]);
 }
 console.log(JSON.stringify([t,data]));
}
