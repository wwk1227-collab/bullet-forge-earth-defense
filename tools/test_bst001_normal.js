const out=[];
for(let t=0;t<8;t++)for(const growth of [0,8,16,24]){
  let rng=7000+t*89+growth;Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
  setSel(t);GAME.on=false;GAME.over=false;ATT=0;INJ=growth;STRESS=true;MIXMODE='same';MODEL='v2';FIRE=1;BOOSTVIS=false;boostKey=false;
  traitsReset();buildHalo();buildAtt();benchClear();for(const f of FX){scene.remove(f.o);scene.remove(f.f);}FX.length=0;M.length=0;LATER.length=0;PULLS.length=0;
  BENCH={T:1,warm:0,hits:0};MCOUNT=8;THICK=1;SIMT=1;PL.set(35,0,0);player.position.set(35,1.2,0);pSpd=0;pHead=0;TGT=null;for(const a of AI)a.o.visible=false;
  const initial=[MAINVOL,MAINFR,tankMax(player),cost(MAINVOL,t),rangeOfMain()];
  for(let k=0;k<300;k++){SIMT+=1/30;simStep(1/30,SIMT,10000+SIMT*1000);}
  out.push([t,growth,...initial,BENCH.hits,score,B.length]);BENCH=null;
}
console.log(JSON.stringify(out));
