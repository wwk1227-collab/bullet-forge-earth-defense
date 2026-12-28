const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const scripts=[...fs.readFileSync(process.env.UJU_TEST_HTML||require('path').join(__dirname,'index.html'),'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const indices=[1,37,38,39,40,41,49,50,51,52];
function session(opt,mode,hero,trial=''){
 let ac,clock=0,seq=0,ints=new Map(),timeouts=new Map(),micro=[],sourceNodes=new Set(),peakTotal=0,created={sources:0,filters:0,gains:0,analysers:0,buffers:0},recent=[],timerCalls=0,seed=256;
 const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const param=(v=1)=>({value:v,setValueAtTime(v){this.value=v;return this},setTargetAtTime(v){this.value=v;return this},linearRampToValueAtTime(v){this.value=v;return this},exponentialRampToValueAtTime(v){this.value=v;return this},cancelScheduledValues(){return this},cancelAndHoldAtTime(){return this}});
 class Node {
  constructor(c,source=false){this.ctx=c;this.isSource=source;this.startAt=Infinity;this.endAt=Infinity;this.started=false;this.loop=false;for(const k of ['gain','frequency','Q','detune','delayTime','playbackRate','pan','threshold','ratio','attack','release','knee'])this[k]=param();this.playbackRate.value=1;}
  connect(n){this.connected=n;return n}disconnect(){}addEventListener(k,fn){if(k==='ended')this.end=fn}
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
 return {run,start,advance,stats,trace,checkCue,resetPeak(){peakTotal=sourceNodes.size},get clock(){return clock},get created(){return {...created}},get peak(){return peakTotal},get timers(){return ints.size},get timerCalls(){return timerCalls},get ac(){return ac},get recent(){return recent},get audio(){return audio}};
}
const report=[];
if(process.argv.includes('--regression')){
 for(const h of [0,1,2,3,4,5,6,7]){
  const modes=[session(0,'effects',h),session(1,'effects',h)];
  modes.forEach(x=>x.start());
  for(const [key,kind] of [['fire',h],['hit','kid'],['hit',0],['break',0],['break','special'],['strikeSword',0],['strikeEscort',0],['start',0],['stop',0],['hurt',0],['empty',0],['earth',0]]){
   const a=modes[0].checkCue(key,kind),b=modes[1].checkCue(key,kind);
   assert(a.length>0,h+' '+key+' baseline no cue');assert.deepEqual(b,a,h+' '+key);
  }
 }
 const s=session(1,'all',4);s.run('SFXCFG.musicVol=0;SFXCFG.ambVol=0;SFXCFG.vol=0;MUSIC.start()');assert(!s.ac); 
 s.run('MUSIC.setEffects(.7)');s.advance(1);s.trace(1);s.advance(1.5);assert(s.stats().created.fx>0);assert.equal(s.stats().created.score,0);assert.equal(s.stats().created.amb,0);
 s.run('MUSIC.setEffects(0)');assert.equal(s.stats().context,'suspended');assert.equal(s.timers,0);let c=s.created;s.advance(8);s.trace(6);assert.deepEqual(s.created,c);assert.deepEqual({...s.stats().active},{score:0,amb:0,fx:0});
 s.run('MUSIC.setVol(.7)');s.advance(11);assert(s.stats().created.score>0);assert.equal(s.stats().created.amb,0);
 s.run('MUSIC.setVol(0);MUSIC.setAmb(.7)');s.advance(14);assert(s.stats().created.amb>0);assert.equal(s.stats().active.score,0);
 s.run('MUSIC.setAmb(0)');assert.equal(s.timers,0);assert.equal(s.stats().context,'suspended');assert(!s.stats().analysis);assert(s.audio.paused);
 console.log('PASS 96 important cue comparisons, zero-volume stop/resume, sources and timers');
}else{
 const trials=process.argv.includes('--trials')?['gates','star','pad','move','spin','ally','env']:[''];
 for(const trial of trials)for(const opt of (trial?[1]:[0,1]))for(const mode of trial?['all']:['music','effects','all','off'])for(const h of [3,4,6])for(let rep=0;rep<1;rep++){
   const s=session(opt,mode,h,trial);const c0=process.cpuUsage(),t0=process.hrtime.bigint();s.start();
   for(let j=1;j<=600;j++){const t=j*.1;s.advance(t);s.trace(t);}
   const cpu=process.cpuUsage(c0),stat=s.stats(),total=s.created;const cold={trial,opt,mode,h,rep,cpuMs:(cpu.user+cpu.system)/1000,elapsedMs:Number(process.hrtime.bigint()-t0)/1e6,stat,total,peak:s.peak,timers:s.timers,timerCalls:s.timerCalls};report.push(JSON.parse(JSON.stringify(cold)));
   if(process.argv.includes('--warm')){
     s.resetPeak();const c1=process.cpuUsage();for(let j=601;j<=1200;j++){const t=j*.1;s.advance(t);s.trace(t);}
     const cpu2=process.cpuUsage(c1),a=s.stats();report.push(JSON.parse(JSON.stringify({trial,opt,mode,h,rep,warm:true,cpuMs:(cpu2.user+cpu2.system)/1000,stat:{...a,created:Object.fromEntries(Object.keys(a.created).map(k=>[k,a.created[k]-stat.created[k]]))},total:Object.fromEntries(Object.keys(total).map(k=>[k,s.created[k]-total[k]])),peak:s.peak,timers:s.timers,timerCalls:s.timerCalls-cold.timerCalls})));
   }
   if(global.gc)global.gc();
 }
 console.log(JSON.stringify(report));
}
