// Run from repository root with the candidate game checked out.
const fs=require('fs'),vm=require('vm');
const [players,hero,from,seedNum]=process.argv.slice(2).map(Number);
let base=fs.readFileSync('tools/test_weapon_cycle.cjs','utf8').split('for(const [i,s] of scripts.entries()')[0];
base=base.slice(base.indexOf('const html')).replace("__dirname+'/../play.html'","'dist/play.html'").replace("require('../vendor/","require('./../vendor/").replace("document={body","document={head:el(),title:'TEST',body").replace('seed=123456','seed='+seedNum);
const scripts=Function('fs','require',base+';return scripts')(fs,require);
const ready=[];global.setInterval=()=>0;global.setTimeout=fn=>{if(String(fn).includes("wrap('gameStart',resetCore)"))ready.push(fn)};
for(let s of scripts.slice(1)){
 if(s.includes('const SFXPHYS=')){
   for(const [head,hook] of [
     ['magnetSound(key,fill=1)',"if(key!=='magOrbit'||window.lastFill!==fill){emit(key,sel,player,null,[fill]);window.lastFill=fill;}return;"],
     ['coreCue(key,kind=0,pos)',"emit(key,kind,player,pos);return;"],
     ['variation(action,skill=\'\',pos,melee=false)',"emit(action,skill,player,pos);return;"],
     ['allyCue(unit,key,kind,pos)',"emit(key,kind,unit,pos);return;"],
     ['bladeEdge(open)',"if(cycleStrike())emit(open?'draw':'fold',sel,player);return;"],
     ['bladeTurn(omega,dt,travelSpeed=0)',"emit('turn',sel,player,null,[omega,travelSpeed]);return;"]
   ]){
     const a='function '+head+'{';if(!s.includes(a))throw Error(head);s=s.replace(a,a+hook);
   }
   s=s.replace('&&SFXWindow.near(m.p)','').replace('if(PERF.coreSix&&alive&&(m.hp<hp||m.dead)){','if(PERF.coreSix&&alive&&(m.hp<hp||m.dead)){markTarget(m,hp);');
 }
 vm.runInThisContext(s);
}
if(ready.length!==1)throw Error('audio hooks');
ready[0]();
global.lastFill=0;global.args={players,hero,from,seedNum};global.saveRun=x=>fs.writeFileSync('soundlab/run'+(hero===6?'-taeul':from)+'.json',JSON.stringify(x));
vm.runInThisContext('('+run.toString()+')()');
function run(){
 const {players,hero,from}=args,events=[],targets=new WeakMap();
 let fi=0,id=0,target=null,spinning=false,bullet=null;
 const num=x=>Math.round(x*1000)/1000;
 global.markTarget=(m,hp)=>{
   if(!targets.has(m))targets.set(m,++id);
   target=[targets.get(m),m.mx||'rock',num(m.r),num(hp),num(m.hp),bullet?.t??-1,bullet?.kid?1:0];
 };
 global.emit=(key,k,owner,pos,extra)=>{
   const hit=['break','hit','cut','cleave'].includes(key);
   const a=owner===player?0:AI.findIndex(x=>x.o===owner)+1;
   const p=pos||owner?.position||PL;
   if(fi>=from*30&&fi<(from+30)*30) events.push([fi-from*30,key,k,a,num(p.x-PL.x),num(p.z-PL.z),extra?.map(num)||(hit?target:null)]);
   if(hit)target=null;
 };
 const actualHit=window.onHit;
 window.onHit=function(b,...rest){bullet=b;try{return actualHit.call(this,b,...rest)}finally{bullet=null}};
 setSel(hero);GAME.players=players;DIFF=from===270?'easy':'normal';gameStart();AUTO.on=true;
 const roster=[sel,...AI.filter(a=>a.game).map(a=>a.t)];
 if(roster.length!==players||!PERF.coreSix)throw Error('roster or coreSix');
 for(fi=0;fi<(from+30)*30&&!GAME.over;fi++){
   SIMT+=1/30;simStep(1/30,SIMT,1000*SIMT);
   if(fi>=from*30&&fi%3!==2){
     let nearest=null,d=28;
     for(const f of FX)if(f.vort&&f.life>0){
       const r=Math.hypot(f.p.x-PL.x,f.p.z-PL.z);
       if(r<d){nearest=f;d=r}
     }
     const list=HVX.map(v=>[v.x-PL.x,v.z-PL.z,v.R,v.life,v.max,v.spin].map(num));
     if(nearest)list.push([nearest.p.x-PL.x,nearest.p.z-PL.z,nearest.R,nearest.life,nearest.max,nearest.spin,1].map(num));
     if(list.length||spinning)events.push([fi-from*30,'spin',sel,0,0,0,list]);
     spinning=!!list.length;
   }
 }
 console.log({players,hero,from,fi,score,roster,events:events.length,keys:[...new Set(events.map(x=>x[1]))]});
 if(fi<(from+30)*30)throw Error('incomplete round');
 saveRun({seed:args.seedNum,difficulty:DIFF,players,hero,from,roster,fps:30,events});
}
