for(const diff of ['normal','hard'])for(const t of [0,1,2,3,4,5,6,7])for(const s of [601,602]){
  let rng=s;Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
  setSel(t);GAME.players=1;DIFF=diff;STRESS=false;FIRE=1;BOOSTVIS=false;boostKey=false;fuel=1;exhausted=false;
  pHead=-Math.PI/2;pSpd=0;SPINV=0;AIMOFF=0;SPINACC=0;SPINRET=false;WHEEL.on=false;WHEEL.a=0;TGT=null;LOCK=null;touching=false;
  gameStart();AUTO.on=true;AUTO.hold=0;AUTO.mode=0;let n=0,boost=0;
  while(n<9000&&!GAME.over){SIMT+=1/30;simStep(1/30,SIMT,10000+SIMT*1000);n++;if(BOOSTVIS)boost++;}
  console.log(JSON.stringify({diff,t,s,seconds:+(n/30).toFixed(2),shield:+shield.toFixed(2),score,clear:n>=8999&&shield>0,boost:+(boost/30).toFixed(2),level:GAME.lv}));
}
