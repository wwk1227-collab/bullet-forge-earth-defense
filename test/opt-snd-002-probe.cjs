const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const scriptsFor=path=>[...fs.readFileSync(path,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const indices=[1,37,38,39,40,41,49,50,51,52];
function session(opt,mode,hero,trial='',path){
 const scripts=scriptsFor(path);
 scripts[40]=scripts[40].replace('return {clearTail,','return {__probe:()=>({master,planetGain,amb,effectGain,sfxOut,step,nextT}),clearTail,').replace('const n=ctx[method]();','const n=ctx[method]();n.__probeGroup=group;');
 let ac,clock=0,seq=0,ints=new Map(),timeouts=new Map(),micro=[],sourceNodes=new Set(),peakTotal=0,created={sources:0,filters:0,gains:0,analysers:0,buffers:0},recent=[],timerCalls=0,seed=256;
 const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const param=(v=1)=>({value:v,setValueAtTime(v){this.value=v;return this},setTargetAtTime(v){this.value=v;return this},linearRampToValueAtTime(v){this.value=v;return this},exponentialRampToValueAtTime(v){this.value=v;return this},cancelScheduledValues(){return this},cancelAndHoldAtTime(){return this}});
 class Node {
  constructor(c,source=false){this.ctx=c;this.links=new Set();this.isSource=source;this.startAt=Infinity;this.endAt=Infinity;this.started=false;this.loop=false;for(const k of ['gain','frequency','Q','detune','delayTime','playbackRate','pan','threshold','ratio','attack','release','knee'])this[k]=param();this.playbackRate.value=1;}
  connect(n){this.connected=n;this.links.add(n);return n}disconnect(n){if(n)this.links.delete(n);else this.links.clear()}addEventListener(k,fn){if(k==='ended')this.end=fn}
  start(t=this.ctx.currentTime){this.started=true;this.startAt=t;if(this.buffer&&!this.loop)this.endAt=t+this.buffer.duration/Math.max(.01,this.playbackRate.value);if(this.isSource)recent.push(this);}
  stop(t=this.ctx.currentTime){this.endAt=Math.min(this.endAt,t);}
  getFloatTimeDomainData(){}getByteFrequencyData(){} 
 }
 class AC{
  constructor(){ac=this;this.sampleRate=24000;this.state='suspended';this.destination=new Node(this);}
  get currentTime(){return clock}
  resume(){this.state='running';return Promise.resolve()}suspend(){this.state='suspended';return Promise.resolve()}
  createBuffer(n,len,sr){created.buffers++;const a=Array.from({length:n},()=>new Float32Array(len));return{duration:len/sr,length:len,sampleRate:sr,getChannelData:i=>a[i]}}
  createOscillator(){created.sources++;let n=new Node(this,true);sourceNodes.add(n);return n}createBufferSource(){return this.createOscillator()}createConstantSource(){return this.createOscillator()}
 }
 for(const k of ['Gain','DynamicsCompressor','BiquadFilter','Analyser','Delay','Convolver','StereoPanner'])AC.prototype['create'+k]=function(){if(k==='Gain')created.gains++;if(k==='BiquadFilter')created.filters++;if(k==='Analyser')created.analysers++;return new Node(this)}
 const audio={paused:true,setAttribute(){},play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
 const p={x:0,z:0,y:0},player={userData:{},position:p},ally={soundHero:0,position:{x:2,z:1}};
 const sandbox={console,Math:math,AudioContext:AC,document:{hidden:false,createElement:()=>audio,addEventListener(){}},navigator:{},localStorage:{getItem(){return null},setItem(){}},URL:{createObjectURL(){return''}},URLSearchParams,location:{search:'?sndopt='+opt+'&sndmode='+mode+(trial?'&sndtrial='+trial:'')},Blob,atob,addEventListener(){},setInterval(fn,ms){const id=++seq;ints.set(id,{fn,period:ms/1000,next:clock+ms/1000});return id},clearInterval(id){ints.delete(id)},setTimeout(fn,ms=0){const id=++seq;timeouts.set(id,{fn,next:clock+Math.max(0,ms)/1000});return id},clearTimeout(id){timeouts.delete(id)},queueMicrotask(fn){micro.push(fn)},performance:{now:()=>clock*1000},innerWidth:1000,sel:hero,GAME:{on:true,over:false,gains:[],picks:0},PL:p,player,ally,pSpd:10,BOOSTVIS:false,HVX:[],FX:[],WPN:{on:true},cycleStrike:()=>true,skillOf:()=>hero===2?'escort':'sword',SIMT:0,DIFF:'normal',RLM:'tank',EHITS:[],fuel:.5,tankOf:()=>({p:10}),tankMax:()=>60};
 sandbox.window=sandbox;vm.createContext(sandbox);
 const compiled=new Map();const run=s=>{let code=compiled.get(s);if(!code){code=new vm.Script(s);compiled.set(s,code)}return code.runInContext(sandbox)};
 for(const i of indices){try{run(scripts[i])}catch(e){throw Error('script '+i+': '+e.stack)}}
 run("PERF.coreSix=true;PERF.sfxPhys=true;PERF.sfxOnly=true;PERF.allySound=true;PERF.spinSound=true;PERF.bladeSound=true;PERF.audioLite=true;PHYSFX.theme='gugak';PHYSFX.siaNatural=false; SFXCFG.musicVol=.7;SFXCFG.ambVol=.7;SFXCFG.vol=.7;");
 function drain(){for(const [id,e] of [...timeouts])if(e.next<=clock+1e-7){timeouts.delete(id);e.fn()};while(micro.length)micro.shift()();}
 function advance(target){while(clock<target-.000001){clock=Math.min(target,clock+.025);sandbox.SIMT=clock;for(const n of sourceNodes){if(n.endAt<=clock){sourceNodes.delete(n);n.end?.();n.onended?.()}};for(const [id,entry] of [...ints]){if(entry.next<=clock+1e-7&&ints.has(id)){entry.next+=entry.period;entry.fn();timerCalls++}};drain();peakTotal=Math.max(peakTotal,sourceNodes.size);}}
 function start(){run('MUSIC.start()');advance(.01)}
 const stats=()=>run('MUSIC.audioStats()');
 function fxCue(key,kind=0){run('SFXPHYS.coreCue('+JSON.stringify(key)+','+JSON.stringify(kind)+',PL)');drain()}
 function trace(t){
   sandbox.BOOSTVIS=t%10>=1&&t%10<4;
   sandbox.HVX=hero===3&&t%10>=1&&t%10<5?[{x:4,z:2,R:8,life:2,max:4,spin:8}]:[];
   sandbox.pSpd=t%10<8?10:0;
   run('SFXPHYS.boostChange(BOOSTVIS)');
   if(Math.round(t*10)%6===0)fxCue('fire',hero);
   if(Math.round(t*10)%6===2)run("SFXPHYS.allyCue(ally,'fire',0,ally.position)");
   if(Math.round(t*10)%6===3)fxCue('hit','kid');
   if(Math.round(t*10)%10===4)run("SFXPHYS.variation('strike',skillOf(),PL,true)");
   if(Math.round(t*10)%15===5)fxCue('break','special');
   recent=[];
 }
 function checkCue(key,kind=0){
   recent=[];run('SFXPHYS.resetCore()');advance(clock+.35);recent=[];
   if(key==='strikeEscort'||key==='strikeSword')run("SFXPHYS.variation('strike','"+(key==='strikeEscort'?'escort':'sword')+"',PL,true)");
   else fxCue(key,kind);
   const result=recent.map(n=>({sha:n.buffer?crypto.createHash('sha256').update(Buffer.from(n.buffer.getChannelData(0).buffer)).digest('hex'):null,loop:n.loop,gain:n.connected?.gain?.value??null}));
   advance(clock+2);return result;
 }
 return {run,start,advance,stats,trace,checkCue,position(d){p.x=d;p.z=0},resetPeak(){peakTotal=sourceNodes.size},get clock(){return clock},get created(){return {...created}},get peak(){return peakTotal},get timers(){return ints.size},get timerCalls(){return timerCalls},get ac(){return ac},get recent(){return recent},get audio(){return audio}};
}

const before=process.env.UJU_BEFORE_HTML||process.argv[2],after=process.env.UJU_TEST_HTML||process.argv[3]||require('path').join(__dirname,'index.html');
if(!before)throw Error('Usage: node opt-snd-002-probe.cjs BEFORE_HTML AFTER_HTML');
const report={heroes:[],effects:[],mute:[]};
const seq=[15,20,22,25,20,15];
const metrics=s=>{const g=s.run('MUSIC.__probe()');return {scoreSpatial:g.master.links.has(g.planetGain),scoreDirect:g.master.links.has(g.sfxOut),ambSpatial:g.amb.links.has(g.planetGain),ambDirect:g.amb.links.has(g.sfxOut),planetDirect:g.planetGain.links.has(g.sfxOut),fxDirect:g.effectGain.links.has(g.sfxOut),ambientGain:g.planetGain.gain.value,scoreGain:g.master.gain.value,ambGain:g.amb.gain.value,step:g.step,nextT:g.nextT};};
const signatures=s=>s.recent.filter(n=>n.__probeGroup==='score').map(n=>[n.startAt,n.type??null,n.frequency.value,n.buffer?.duration??null,n.loop]);
for(let hero=0;hero<8;hero++){
 const a=session(1,'music',hero,'',before),b=session(1,'music',hero,'',after),c=session(1,'music',hero,'',after);
 for(const s of [a,b,c]){s.position(15);s.start();}
 const rows=[];let crossing=0,oldSilent=0,newOutside=0;
 for(let j=0;j<seq.length*4;j++){
   const d=seq[j%seq.length];
   if(j&&(d>=22)!==(seq[(j-1)%seq.length]>=22))crossing++;
   a.position(d);b.position(d);
   const last=[a,b,c].map(s=>s.stats().created.score);
   const t=(j+1)*2;
   for(const s of [a,b,c])s.advance(t);
   const [aa,bb,cc]=[a,b,c].map(s=>s.stats());const oldN=aa.created.score-last[0],newN=bb.created.score-last[1],controlN=cc.created.score-last[2];
   const old=metrics(a),fresh=metrics(b),control=metrics(c);
   const raw=b.run('SFXWindow.gain({x:0,z:0})');
   assert(Math.abs(fresh.ambientGain-Math.max(.2,raw))<1e-9);
   assert(old.scoreSpatial&&!old.scoreDirect);assert(fresh.scoreDirect&&!fresh.scoreSpatial&&fresh.ambSpatial&&fresh.planetDirect);
   assert.equal(fresh.scoreGain,.7);assert.equal(bb.scoreRange,1);assert.equal(bb.ambienceRange,Math.max(.2,raw));
   assert.equal(newN,controlN);assert.equal(fresh.step,control.step);assert.equal(fresh.nextT,control.nextT);
   if(d>=22){assert.equal(oldN,0);assert(newN>0);oldSilent++;newOutside+=newN;}
   rows.push({d,oldN,newN,controlN,raw,oldSpatial:old.ambientGain,ambient:fresh.ambientGain,score:fresh.scoreGain,late:bb.late});
 }
 assert.deepEqual(signatures(b),signatures(c),'scheduled score signatures differ hero '+hero);
 assert.equal(b.stats().late,0);assert.equal(c.stats().late,0);
 report.heroes.push({hero,crossing,oldSilent,newOutside,scoreTotal:b.stats().created.score,controlTotal:c.stats().created.score,eventSignatures:signatures(b).length,rows});
 // No effect is routed through the ambient node; the original distance filter remains unchanged.
 const x=session(1,'all',hero,'',before),y=session(1,'all',hero,'',after);
 for(const s of [x,y]){s.position(25);s.start();s.advance(2);}
 const volumes=[];
 for(const d of [0,15,20,22,25]){
   const out=[];
   for(const s of [x,y]){s.position(d);s.advance(s.clock+1.1);s.run('SFXPHYS.resetCore();SFXWindow.reset()');const p=s.stats().created.fx;s.run("SFXPHYS.coreCue('hit','kid',{x:0,z:0})");s.advance(s.clock+.1);out.push({gain:s.run('SFXWindow.gain({x:0,z:0})'),sources:s.stats().created.fx-p});}
   assert.deepEqual(out[0],out[1]);if(d>=22)assert.equal(out[1].sources,0);
   volumes.push({d,...out[1]});
 }
 assert(metrics(y).fxDirect);report.effects.push({hero,volumes});
 // Explicitly mute at range (floor must NOT override user's volume or disabling).
 y.position(25);y.run('MUSIC.setAmb(0)');y.advance(y.clock+1);let z=y.stats();assert(!z.amb&&z.active.amb===0);assert(!metrics(y).planetDirect);
 const count=z.created.amb;y.advance(y.clock+2);assert.equal(y.stats().created.amb,count);
 y.run('MUSIC.setVol(0)');y.advance(y.clock+1);z=y.stats();assert(!z.score&&z.active.score===0&&!metrics(y).scoreDirect);
 y.run('MUSIC.setEffects(0)');assert.equal(y.timers,0);assert.equal(y.stats().context,'suspended');
 y.run('MUSIC.setVol(.7);MUSIC.setAmb(.7)');y.advance(y.clock+2);assert.equal(y.stats().ambienceRange,.2);assert(y.stats().created.score>z.created.score);assert(metrics(y).scoreDirect);assert.equal(y.stats().late,0);
 report.mute.push({hero,pass:true});
}
console.log(JSON.stringify(report));
