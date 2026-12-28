const fs=require('fs'),vm=require('vm'),assert=require('assert');
let base=fs.readFileSync('tools/test_weapon_cycle.cjs','utf8').split('for(const [i,s] of scripts.entries()')[0];
base=base.slice(base.indexOf('const html')).replace("__dirname+'/../play.html'","(process.argv[2]||'dist/play.html')").replace("require('../vendor/","require('../vendor/").replace("document={body","document={head:el(),title:'TEST',body");
const scripts=Function('fs','require',base+';return scripts')(fs,require);
const ready=[];global.setInterval=()=>0;global.setTimeout=fn=>{if(String(fn).includes("wrap('gameStart',resetCore)"))ready.push(fn)};
for(const s of scripts.slice(1))vm.runInThisContext(s);
assert.equal(ready.length,1);window.hitMeteor=function(m){m.hp-=1;if(m.hp<=0)m.dead=true;};ready[0]();
// Game source and simulation unchanged. AudioContext scheduling mock (not a listening test).
let recorded=[],time=0,starts=0,stops=0,max=0,windows=[],loops=0,peakLoops=0;
const param=()=>({value:0,peak:0,setValueAtTime(v){this.value=v;this.peak=Math.max(this.peak,Math.abs(v));return this},linearRampToValueAtTime(v){this.value=v;this.peak=Math.max(this.peak,Math.abs(v));return this},exponentialRampToValueAtTime(v){this.value=v;return this},setTargetAtTime(v){this.value=v;return this},cancelScheduledValues(){return this}});
const node=()=>({connect(d){this.connected=d;return d},disconnect(){},gain:param(),frequency:param(),Q:param(),pan:param(),playbackRate:param(),detune:param(),start(){if(this.buffer&&this.connected)recorded.push({buffer:this.buffer,node:this.connected,g:Math.max(Math.abs(this.connected.gain.value),this.connected.gain.peak||0)});starts++;if(this.loop){loops++;peakLoops=Math.max(loops,peakLoops);}},stop(){stops++;if(this.loop)loops--;},loop:false});
const audio={get currentTime(){return time},sampleRate:24000,state:'running',createGain:node,createBufferSource:node,createOscillator:node,createStereoPanner:node,createBiquadFilter:node,createBuffer(n,len,sr){let c=Array.from({length:n},()=>new Float32Array(len));return {duration:len/sr,length:len,sampleRate:sr,getChannelData:i=>c[i]}}};
global.simAudio=audio;global.setTime=t=>time=t;global.report=()=>({starts,stops,peakLoops,max});

global.sampleCue=()=>{const rec=recorded.splice(0);return rec.map(({buffer,g,node})=>{g=Math.max(g,Math.abs(node.gain.value));let peak=0,sq=0;const a=buffer.getChannelData(0);for(const f of a){peak=Math.max(peak,Math.abs(f*g));sq+=f*f*g*g}return {peak,energy:sq/buffer.sampleRate,duration:buffer.duration,g}})};
const tasks=[];global.queueMicrotask=fn=>tasks.push(fn);global.flushTasks=()=>{while(tasks.length)tasks.shift()()};
vm.runInThisContext(`MUSIC.effectsActive=()=>true;MUSIC.sfxIO=()=>({ctx:simAudio,master:simAudio.createGain()}); PERF.coreSix=true;PERF.sfxPhys=true;PERF.bladeSound=true;PERF.allySound=true;PHYSFX.theme='gugak';PHYSFX.siaNatural=false;GAME.on=true;GAME.over=false;
let punchTime=1,punchRef=null,punchCount=0;
for(let h=0;h<8;h++){
 setSel(h);CUR=player;
 for(const type of ['parent','child','area','melee','special']){
  setTime(punchTime+=2);SFXPHYS.resetCore();sampleCue();
  HITB=type==='parent'||type==='child'?{kid:type==='child',owner:player}:null;
  KIDHIT=type==='area';WPNCTX=type==='melee';
  window.hitMeteor({hp:1,dead:false,p:PL,r:type==='special'?1:3.2,mx:type==='special'?'drill':undefined});
  const got=sampleCue();if(got.length!==1)throw Error(h+' '+type+' '+JSON.stringify(got));
  if(!punchRef)punchRef=got[0];
  if(JSON.stringify(punchRef)!==JSON.stringify(got[0]))throw Error('different large kill '+h+' '+type);
  punchCount++;
 }
}
HITB=null;KIDHIT=false;WPNCTX=false;
setSel(3);CUR=player;setTime(101);SFXPHYS.resetCore();sampleCue();HNIN=1;
for(let i=0;i<120;i++)window.hitMeteor({hp:2,dead:false,p:PL,r:1});
HNIN=0;if(sampleCue().length)throw Error('per-contact audio leaked');
flushTasks();const range=sampleCue();if(range.length!==1)throw Error('120 contacts not grouped: '+JSON.stringify(range));
setTime(101.10);HNIN=1;for(let i=0;i<50;i++)window.hitMeteor({hp:2,dead:false,p:PL,r:1});HNIN=0;flushTasks();if(sampleCue().length)throw Error('range cap.');
setTime(101.26);HNIN=1;for(let i=0;i<120;i++)window.hitMeteor({hp:2,dead:false,p:PL,r:1});HNIN=0;flushTasks();if(sampleCue().length!==1)throw Error('range next interval.');
setTime(103);HNIN=1;window.hitMeteor({hp:2,dead:false,p:PL,r:1});window.hitMeteor({hp:1,dead:false,p:PL,r:3.2});HNIN=0;flushTasks();const mixed=sampleCue();if(mixed.length!==1||mixed[0].duration!==punchRef.duration)throw Error('range duplicated big kill '+JSON.stringify(mixed));
setTime(105);HNIN=0;window.hitMeteor({hp:1,dead:false,p:PL,r:1});const small=sampleCue();
setTime(105.10);window.hitMeteor({hp:1,dead:false,p:PL,r:3.2});const big=sampleCue();
if(small.length!==1||big.length!==1||big[0].duration!==punchRef.duration)throw Error('large kill lost behind small');
console.log('PASS '+punchCount+' large kill routes, range 120→1, cooldown, lethal priority, small→big priority');
console.log('BIG '+JSON.stringify(punchRef)+' SMALL '+JSON.stringify(small[0])+' RANGE '+JSON.stringify(range[0]));
`);
