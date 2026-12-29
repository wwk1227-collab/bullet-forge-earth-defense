const fs=require('fs'),vm=require('vm'),assert=require('assert');
let base=fs.readFileSync('tools/test_weapon_cycle.cjs','utf8').split('for(const [i,s] of scripts.entries()')[0];
base=base.slice(base.indexOf('const html')).replace("__dirname+'/../play.html'","(process.argv[2]||'dist/play.html')").replace("require('../vendor/","require('../vendor/").replace("document={body","document={head:el(),title:'TEST',body");
const scripts=Function('fs','require',base+';return scripts')(fs,require);
const ready=[];global.setInterval=()=>0;global.setTimeout=fn=>{if(String(fn).includes("wrap('gameStart',resetCore)"))ready.push(fn)};
for(const s of scripts.slice(1))vm.runInThisContext(s);
assert.equal(ready.length,1);ready[0]();
// Game source and simulation unchanged. AudioContext scheduling mock (not a listening test).
let recorded=[],time=0,starts=0,stops=0,max=0,windows=[],loops=0,peakLoops=0;
const param=()=>({value:0,peak:0,setValueAtTime(v){this.value=v;this.peak=Math.max(this.peak,Math.abs(v));return this},linearRampToValueAtTime(v){this.value=v;this.peak=Math.max(this.peak,Math.abs(v));return this},exponentialRampToValueAtTime(v){this.value=v;return this},setTargetAtTime(v){this.value=v;return this},cancelScheduledValues(){return this}});
const node=()=>({connect(d){this.connected=d;return d},disconnect(){},gain:param(),frequency:param(),Q:param(),pan:param(),playbackRate:param(),detune:param(),start(){if(this.buffer&&this.connected)recorded.push({buffer:this.buffer,node:this.connected,g:Math.max(Math.abs(this.connected.gain.value),this.connected.gain.peak||0)});starts++;if(this.loop){loops++;peakLoops=Math.max(loops,peakLoops);}},stop(){stops++;if(this.loop)loops--;},loop:false});
const audio={get currentTime(){return time},sampleRate:24000,state:'running',createGain:node,createBufferSource:node,createOscillator:node,createStereoPanner:node,createBiquadFilter:node,createBuffer(n,len,sr){let c=Array.from({length:n},()=>new Float32Array(len));return {duration:len/sr,length:len,sampleRate:sr,getChannelData:i=>c[i]}}};
global.simAudio=audio;global.setTime=t=>time=t;global.report=()=>({starts,stops,peakLoops,max});

global.drainPCM=()=>recorded.splice(0).map(({buffer,node,g})=>({samples:Array.from(buffer.getChannelData(0)),rate:buffer.sampleRate,g:Math.max(g,node.gain.value),duration:buffer.duration}));
global.sampleCue=()=>{const rec=recorded.splice(0);return rec.map(({buffer,g,node})=>{g=Math.max(g,Math.abs(node.gain.value));let peak=0,sq=0;const a=buffer.getChannelData(0);for(const f of a){peak=Math.max(peak,Math.abs(f*g));sq+=f*f*g*g}return {peak,energy:sq/buffer.sampleRate,duration:buffer.duration,g}})};
const pcm={};global.capture=(name)=>{pcm[name]=drainPCM()};global.flushTasks=()=>{while(tasks.length)tasks.shift()()};const tasks=[];global.queueMicrotask=fn=>tasks.push(fn);
vm.runInThisContext(`MUSIC.effectsActive=()=>true;MUSIC.sfxIO=()=>({ctx:simAudio,master:simAudio.createGain()}); PERF.coreSix=true;PERF.sfxPhys=true;PERF.bladeSound=true;PERF.allySound=true;PERF.spinSound=true;PHYSFX.theme='gugak';PHYSFX.siaNatural=false;GAME.on=true;GAME.over=false;
let testTime=1;
for(const h of [0,1,2,3,4,5,6,7]){
 setSel(h);
 for(const k of ['hit','child','break','special']){
  setTime(testTime+=3);SFXPHYS.resetCore();drainPCM();
  if(k==='child'){for(let i=0;i<3;i++)SFXPHYS.coreCue(k,0,PL);flushTasks();}
  else SFXPHYS.coreCue(k==='special'?'break':k,k==='special'?'special':k==='hit'?'kid':0,PL);
  capture(h+'-'+k);
 }
}
setSel(2);PHYSFX.siaNatural=true;setTime(99);SFXPHYS.resetCore();drainPCM();SFXPHYS.coreCue('break',0,PL);capture('sia-B-break');PHYSFX.siaNatural=false;
setSel(3);setTime(120);SFXPHYS.resetCore();drainPCM();
FX.push({vort:true,p:PL,R:7,life:1.25,max:1.95,spin:16});
SFXPHYS.spinUpdate();capture('hani-parent');
FX.length=0;setTime(121);SFXPHYS.spinUpdate();
SFXPHYS.resetCore();drainPCM();HVX.push({x:PL.x,z:PL.z,R:10,life:1,max:5.1,spin:8});
SFXPHYS.spinUpdate();capture('hani-skill');
`);
fs.writeFileSync(process.argv[3]||'/tmp/diagnose-audio.json',JSON.stringify(pcm));
