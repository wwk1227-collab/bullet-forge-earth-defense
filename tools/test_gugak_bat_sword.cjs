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

global.sampleCue=()=>{const rec=recorded.splice(0);return rec.map(({buffer,g,node})=>{g=Math.max(g,Math.abs(node.gain.value));let peak=0,sq=0;const a=buffer.getChannelData(0);for(const f of a){peak=Math.max(peak,Math.abs(f*g));sq+=f*f*g*g}return {peak,energy:sq/buffer.sampleRate,duration:buffer.duration,g}})};
// Audio scheduling mock: compare the decoded PCM and gain envelope, not listening quality.
const hash=require('crypto').createHash,out={};
global.capture=(name)=>{
 out[name]=recorded.splice(0).map(({buffer,g,node})=>{
  const a=buffer.getChannelData(0),peakGain=Math.max(g,Math.abs(node.gain.value));
  let peak=0,energy=0;
  for(const x of a){peak=Math.max(peak,Math.abs(x));energy+=x*x;}
  return {sha:hash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),duration:buffer.duration,
    peakGain,finalGain:node.gain.value,peak:peak*peakGain,rms:Math.sqrt(energy/a.length)*peakGain};
 });
};
const tasks=[];global.queueMicrotask=fn=>tasks.push(fn);global.flushTasks=()=>{while(tasks.length)tasks.shift()()};
vm.runInThisContext(`MUSIC.effectsActive=()=>true;MUSIC.sfxIO=()=>({ctx:simAudio,master:simAudio.createGain()}); PERF.coreSix=true;PERF.sfxPhys=true;PERF.bladeSound=true;PERF.allySound=true;PHYSFX.theme='gugak';PHYSFX.siaNatural=false;GAME.on=true;GAME.over=false;
let swordClock=1;
for(let h=0;h<8;h++){
 setSel(h);
 for(const skill of SKILLS.list[h]){
  setSkill(skill,h);
  for(const key of ['strike','cleave','hit','create','fire','child','break','special']){
   setTime(swordClock+=2);SFXPHYS.resetCore();sampleCue();
   if(key==='strike'||key==='create')SFXPHYS.variation(key,skill,PL,skill==='sword'||skill==='shield');
   else {SFXPHYS.coreCue(key==='special'?'break':key,key==='special'?'special':key==='fire'||key==='cleave'?h:0,PL);flushTasks();}
   capture(h+'-'+skill+'-'+key);
  }
 }
}
setSel(2);setSkill('sword',2);PHYSFX.siaNatural=true;
for(const key of ['strike','cleave','hit','special']){
 setTime(swordClock+=2);SFXPHYS.resetCore();sampleCue();
 if(key==='strike')SFXPHYS.variation('strike','sword',PL,true);
 else SFXPHYS.coreCue(key==='special'?'break':key,key==='special'?'special':2,PL);
 flushTasks();capture('B-'+key);
}
`);
fs.writeFileSync(process.argv[3]||'/tmp/sword-levels.json',JSON.stringify(out,null,2));
