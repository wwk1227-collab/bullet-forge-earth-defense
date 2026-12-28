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
// Exercise real audio routing with a deterministic damage callback.
vm.runInThisContext(`MUSIC.effectsActive=()=>true;MUSIC.sfxIO=()=>({ctx:simAudio,master:simAudio.createGain()}); PERF.coreSix=true;PERF.sfxPhys=true;PERF.bladeSound=true;PERF.allySound=true;PHYSFX.theme='gugak';PHYSFX.siaNatural=false;GAME.on=true;GAME.over=false;
let testClock=1, ref=null, count=0;
for(let h=0;h<8;h++){
 setSel(h);CUR=player;
 for(const type of ['hit','kill','area','areaKill','bounce']){
  setTime(testClock+=2);SFXPHYS.resetCore();sampleCue();
  HITB=type==='hit'||type==='kill'?{kid:true,owner:player}:null;KIDHIT=type==='area'||type==='areaKill';
  if(type==='bounce')SFXPHYS.variation('bounce','',PL);else window.hitMeteor({hp:type==='kill'||type==='areaKill'?1:2,dead:false,p:PL,r:1});
  const got=sampleCue(); if(got.length!==1)throw Error(h+' '+type+' '+JSON.stringify(got));
  if(!ref)ref=got[0]; if(Math.abs(got[0].duration-ref.duration)>1e-6||Math.abs(got[0].peak-ref.peak)>1e-6||Math.abs(got[0].energy-ref.energy)>1e-6)throw Error('voice differs '+h+' '+type+' '+JSON.stringify(got));count++;
 }
}
HITB=null;KIDHIT=false;setTime(testClock+=2);SFXPHYS.resetCore();sampleCue();window.hitMeteor({hp:1,dead:false,p:PL,r:1});const parent=sampleCue();if(!parent.length||parent[0].duration===ref.duration)throw Error('parent kill changed');console.log('PASS '+count+' child routes share '+JSON.stringify(ref)+'; parent kill distinct '+JSON.stringify(parent));
`);
