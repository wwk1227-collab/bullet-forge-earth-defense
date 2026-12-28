const fs=require('fs'),vm=require('vm'),assert=require('assert');
const harmony=process.argv[2]||'gugak';
const htmlPath=process.env.UJU_TEST_HTML||require('path').join(__dirname,'index.html');
const html=fs.readFileSync(htmlPath,'utf8');
let base=fs.readFileSync(require('path').join(__dirname,'../tools/test_weapon_cycle.cjs'),'utf8').split('for(const [i,s] of scripts.entries()')[0];
base=base.slice(base.indexOf('const html')).replace("__dirname+'/../play.html'","htmlPath").replace("document={body","document={head:el(),title:'TEST',body");
const scripts=Function('fs','require','htmlPath',base+';return scripts')(fs,require,htmlPath);
let clock=0,id=0;const timers=new Map(),timeouts=new Map(),sources=new Set();let created=0,ended=0;
const param=(v=1)=>({value:v,setValueAtTime(v){this.value=v;return this},setTargetAtTime(v){this.value=v;return this},linearRampToValueAtTime(v){this.value=v;return this},exponentialRampToValueAtTime(v){this.value=v;return this},cancelScheduledValues(){return this},cancelAndHoldAtTime(){return this}});
class AN{
 constructor(c,source=false){this.ctx=c;this.source=source;this.endAt=Infinity;this.loop=false;for(const k of ['gain','frequency','Q','detune','delayTime','playbackRate','pan','threshold','ratio','attack','release','knee'])this[k]=param();this.playbackRate.value=1;}
 connect(x){return x}disconnect(){}addEventListener(k,fn){if(k==='ended')(this.handlers??=[]).push(fn)}start(t=clock){if(this.source){created++;sources.add(this);if(this.buffer&&!this.loop)this.endAt=t+this.buffer.duration/Math.max(.01,this.playbackRate.value);}}stop(t=clock){this.endAt=Math.min(this.endAt,t)}getFloatTimeDomainData(){}getByteFrequencyData(){}
}
class AC{
 constructor(){this.state='suspended';this.sampleRate=24000;this.destination=new AN(this)}get currentTime(){return clock}resume(){this.state='running';return Promise.resolve()}suspend(){this.state='suspended';return Promise.resolve()}
 createBuffer(c,n,s){let a=Array.from({length:c},()=>new Float32Array(n));return{duration:n/s,length:n,sampleRate:s,getChannelData:i=>a[i]}}createOscillator(){return new AN(this,true)}createBufferSource(){return this.createOscillator()}createConstantSource(){return this.createOscillator()}
}
for(const k of ['Gain','DynamicsCompressor','BiquadFilter','Analyser','Delay','Convolver','StereoPanner'])AC.prototype['create'+k]=function(){return new AN(this)};
global.AudioContext=AC;global.setInterval=(fn,ms)=>{const i=++id;timers.set(i,{fn,every:ms/1000,next:clock+ms/1000});return i};global.clearInterval=i=>timers.delete(i);
global.setTimeout=(fn,ms=0)=>{const i=++id;timeouts.set(i,{fn,next:clock+Math.max(.00001,ms/1000)});return i};global.clearTimeout=i=>timeouts.delete(i);
const oldCreate=document.createElement;document.createElement=tag=>tag==='audio'?{paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},setAttribute(){}}:oldCreate(tag);
function advance(t){while(clock<t-1e-9){clock=Math.min(clock+.01,t);for(const n of sources)if(n.endAt<=clock){sources.delete(n);ended++;for(const fn of n.handlers||[])fn();n.onended?.()};for(const [i,e] of [...timeouts])if(e.next<=clock){timeouts.delete(i);e.fn()};for(const [i,e] of [...timers])if(e.next<=clock&&timers.has(i)){e.next+=e.every;e.fn()}}}
global.advance=advance;global.currentHarmony=harmony;global.reportNodes=()=>({created,ended,active:sources.size});
for(const [i,s] of scripts.entries()){if(i===0)continue;try{vm.runInThisContext(s,{filename:'test-'+i+'.js'})}catch(e){throw e}}
advance(.4);
vm.runInThisContext(`OPTSND.mode='all';OPTSND.harmony=currentHarmony;PERF.coreSix=true;PERF.sfxPhys=true;PERF.sfxOnly=true;PHYSFX.theme='gugak';PHYSFX.siaNatural=false;SFXCFG.musicVol=.7;SFXCFG.ambVol=.7;SFXCFG.vol=.7;
setSel(2); GAME.players=8; DIFF='easy';gameStart();AUTO.on=true;
// Stress the audio independently with a fixed maximum player build while AI/gameplay runs normally.
MUSIC.preview({id:'max-audio-only',sel:2,inj:0,ord:[],att:Array.from({length:8},(_,k)=>[k,(k+1)%8,(k+2)%8,(k+3)%8])});
MUSIC.start();const traces=[];let alive=0;const cpu=performance.now();
for(let i=1;i<=9000;i++){
 SIMT+=1/30;advance(.4+i/30);simStep(1/30,SIMT,1000*SIMT);if(!GAME.over||i===9000)alive++;
 if(i%1800===0){const a=MUSIC.audioStats();traces.push({t:i/30,score,shield,lv:GAME.lv,ai:GAME.players,meteors:M.length,bullets:B.length,scoreSources:a.created.score,attach:a.harmony.notes,late:a.late});}
}
const stat=MUSIC.audioStats();console.log('COMBAT '+JSON.stringify({harmony:currentHarmony,alive:alive/30,traces,stat,nodes:reportNodes(),elapsed:performance.now()-cpu}));MUSIC.stop();`);
