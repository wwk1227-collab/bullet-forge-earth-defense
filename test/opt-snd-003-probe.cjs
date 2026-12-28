const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const scriptsFor=path=>[...fs.readFileSync(path,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const indices=[1,38,39,40,41,42,50,51,52,53];
function session(opt,mode,hero,trial='',path){
 const scripts=scriptsFor(path);
 scripts[41]=scripts[41].replace('return {clearTail,','return {__probe:()=>({master,planetGain,amb,effectGain,sfxOut,step,nextT}),clearTail,').replace('const n=ctx[method]();','const n=ctx[method]();n.__probeGroup=group;n.__attachment=testingAttachment;').replace('const routes={','let testingAttachment=false;const routes={').replace('sched(step,t);supSched(step,t);','sched(step,t);testingAttachment=true;try{supSched(step,t)}finally{testingAttachment=false;}');
 scripts[39]=scripts[39].replace('src.buffer=b;src.playbackRate.value=rate;','src.buffer=b;src.playbackRate.value=rate;src.__hero=hero;');
 let attachmentEvents=[];let ac,clock=0,seq=0,ints=new Map(),timeouts=new Map(),micro=[],sourceNodes=new Set(),peakTotal=0,created={sources:0,filters:0,gains:0,analysers:0,buffers:0},recent=[],timerCalls=0,seed=256;
 const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const param=(v=1)=>({value:v,setValueAtTime(v){this.value=v;return this},setTargetAtTime(v){this.value=v;return this},linearRampToValueAtTime(v){this.value=v;return this},exponentialRampToValueAtTime(v){this.value=v;return this},cancelScheduledValues(){return this},cancelAndHoldAtTime(){return this}});
 class Node {
  constructor(c,source=false){this.ctx=c;this.links=new Set();this.isSource=source;this.startAt=Infinity;this.endAt=Infinity;this.started=false;this.loop=false;for(const k of ['gain','frequency','Q','detune','delayTime','playbackRate','pan','threshold','ratio','attack','release','knee'])this[k]=param();this.playbackRate.value=1;}
  connect(n){this.connected=n;this.links.add(n);return n}disconnect(n){if(n)this.links.delete(n);else this.links.clear()}addEventListener(k,fn){if(k==='ended')this.end=fn}
  start(t=this.ctx.currentTime){this.started=true;this.startAt=t;if(this.buffer&&!this.loop)this.endAt=t+this.buffer.duration/Math.max(.01,this.playbackRate.value);if(this.isSource){recent.push(this);if(this.__attachment)attachmentEvents.push(this);}}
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
 return {run,start,advance,stats,trace,checkCue,attachmentEvents,position(d){p.x=d;p.z=0},resetPeak(){peakTotal=sourceNodes.size},get clock(){return clock},get created(){return {...created}},get peak(){return peakTotal},get timers(){return ints.size},get timerCalls(){return timerCalls},get ac(){return ac},get recent(){return recent},get audio(){return audio}};
}

const html=process.env.UJU_TEST_HTML||process.argv[2]||require('path').join(__dirname,'index.html');
const gains=Array.from({length:32},(_,slot)=>({mode:'attach',slot,id:(Math.floor(slot/4)+(slot%4===1?0:slot%4))%8}));
const peak=events=>{let n=0,max=0;const ticks=[];for(const e of events){if(e.endAt>e.startAt){ticks.push([e.startAt,1],[e.endAt,-1])}}ticks.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);for(const [,d] of ticks){n+=d;max=Math.max(max,n)}return max};
const signatures=s=>s.attachmentEvents.map(e=>[e.startAt,e.endAt,e.__hero,e.playbackRate.value]);
const report={comparisons:[],checks:[]};
for(const harmony of ['legacy','off','gugak']){
 const s=session(1,'all',2,'',html);s.run(`OPTSND.harmony='${harmony}';GAME.players=8;GAME.gains=${JSON.stringify(gains)};`);s.position(25);
 const cpu=process.cpuUsage();s.start();
 let last=null;for(let i=1;i<=3000;i++){const t=i/10;s.advance(t);s.trace(t);if(i===2400)last=s.stats();}
 const delta=process.cpuUsage(cpu),a=s.stats(),e=s.attachmentEvents;let p=peak(e);
 const result={harmony,players:8,seconds:300,attachSources:e.length,peakSounding:p,created:a.created,cache:a.harmony.buffers,late:a.late,last60Attach:e.filter(n=>n.startAt>=240).length,cpuMs:(delta.user+delta.system)/1000,scoreLast60:a.created.score-last.created.score};
 assert.equal(a.late,0);if(harmony==='off'){assert.equal(e.length,0);assert.equal(a.harmony.buffers,0)}
 if(harmony==='gugak'){
   assert(e.length>0&&p<=3);assert.equal(a.harmony.peakChord,3);assert.equal(a.harmony.buffers,8);
   const banks=new Map();for(const n of e){assert(n.buffer&&n.__hero!==undefined);assert(n.stop||Number.isFinite(n.endAt));if(banks.has(n.__hero))assert.equal(banks.get(n.__hero),n.buffer);else banks.set(n.__hero,n.buffer);}
   result.samples=[...banks].map(([hero,b])=>{const x=b.getChannelData(0);let p=0,sq=0;for(const n of x){p=Math.max(p,Math.abs(n));sq+=n*n}assert(p<=.381);return {hero,peak:p,rms:Math.sqrt(sq/x.length),duration:b.duration,bytes:x.byteLength}});
   const count=a.harmony.notes;s.run("MUSIC.setHarmony('off')");s.advance(302);assert.equal(s.stats().harmony.notes,count);assert.equal(s.stats().harmony.active,0);
   s.run("MUSIC.setHarmony('gugak')");s.advance(304);assert(s.stats().harmony.notes>count);assert.equal(s.stats().harmony.buffers,8);
   s.run('MUSIC.setVol(0)');const prev=s.stats().harmony.notes;s.advance(306);assert.equal(s.stats().harmony.notes,prev);assert.equal(s.stats().harmony.active,0);
 }
 report.comparisons.push(result);
 if(global.gc)global.gc();
}
for(let hero=0;hero<8;hero++){
 const a=session(1,'music',hero,'',html),b=session(1,'music',hero,'',html);
 for(const [s,p] of [[a,1],[b,8]]){s.run(`OPTSND.harmony='gugak';GAME.players=${p};GAME.gains=${JSON.stringify(gains)};`);s.position(p===1?15:25);s.start();s.advance(32);}
 assert.deepEqual(signatures(a),signatures(b));assert.equal(a.stats().harmony.notes,b.stats().harmony.notes);assert.equal(a.stats().harmony.buffers,8);assert(peak(a.attachmentEvents)<=3);
 const c=session(1,'music',hero,'',html);c.run('OPTSND.harmony="gugak";GAME.gains=[]');c.start();c.advance(8);assert.equal(c.stats().harmony.buffers,0);assert.equal(c.stats().harmony.notes,0);
 report.checks.push({hero,notes:a.stats().harmony.notes,equal1vs8:true,zeroNoAttachments:true,peakSounding:peak(a.attachmentEvents)});
}
console.log(JSON.stringify(report));
