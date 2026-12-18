const assert=(v,msg)=>{if(!v) throw Error(msg)};
assert(HEX.maxPerDir===3&&GAMECFG.attMax===24,'active capacity');
setSel(4);gameStart();
for(let k=0;k<8;k++){
 for(let j=0;j<3;j++){
  const s=k*4+j,t=(k+j)%8;
  assert(dropAct(t,s)?.[0]==='attach','player drop '+s);
  GAME.picks=1;gameTake(t,'attach',s);
 }
 assert(!dropAct(0,k*4+3),'fourth slot blocked '+k);
 const lv=GAME.lv; GAME.picks=1;
 assert(gameTake(0,'attach',k*4+3)===false&&GAME.lv===lv,'core rejects fourth');
}
assert(gameAtts().length===24,'24 active positions');
assert(dropAct(gameAtts()[0].id,0)?.[0]==='inject','existing attachment can upgrade');
for(const mode of [0,1,2,3]){
 let g=[];
 for(let i=0;i<40;i++) g.push(botChoose(4,g,mode,[4,0,1],GAMECFG.attMax));
 const a=g.filter(x=>x.mode==='attach');
 assert(a.every(x=>x.slot%4<3),'bot lock '+mode);
 for(let k=0;k<8;k++)assert(a.filter(x=>Math.floor(x.slot/4)===k).length<=3,'bot cap '+mode);
}
const saved={sel:4,inj:2,att:[[0,1,2,3],[],[],[],[],[],[],[]]};
mixSet(saved,'legacy');
assert(saved.att[0].length===4&&MIX.att[0].length===3,'legacy source preserved');
assert(MUSIC_MIX.roll.length===4,'fourth audio code preserved');
console.log('24 legal slots, 8 locked fourth slots, upgrade / bots / legacy mixer pass');
for(let t=0;t<8;t++){
 setSel(t); GAME.players=1; DIFF='normal'; gameStart(); GAME.inv=999; AUTO.on=true;
 let n=0,dist=0,last=PL.clone();
 for(let k=0;k<600&&!GAME.over;k++){SIMT+=1/30;simStep(1/30,SIMT,performance.now());dist+=last.distanceTo(PL);last.copy(PL);n++;}
 assert(n>0&&dist>0,'game loop moved '+t);
 console.log('20s loop',t,n,dist.toFixed(1),score);
}
