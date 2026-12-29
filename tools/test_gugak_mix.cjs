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
vm.runInThisContext(`MUSIC.effectsActive=()=>true;MUSIC.sfxIO=()=>({ctx:simAudio,master:simAudio.createGain()}); PERF.coreSix=true;PERF.sfxPhys=true;PERF.bladeSound=true;PERF.allySound=true;PHYSFX.theme='gugak';PHYSFX.siaNatural=false;
setSel(7);let t=1;for(const hero of [0,1,2,3,4,5,6,7]){setSel(hero); for(const [key,kind] of [['fire',hero],['hit',0],['hit','large'],['hit','kid']]){setTime(t+=2);SFXPHYS.resetCore();SFXPHYS.coreCue(key,kind);console.log('CUE '+JSON.stringify({hero,key,kind,voices:sampleCue()}));}}`);



vm.runInThisContext(`GAME.on=true;GAME.over=false;let checkTime=30;
for(let h=0;h<8;h++){
 setSel(h);setTime(checkTime+=2);SFXPHYS.resetCore();sampleCue();
 const skill=h===0?'escort':h===1?'shield':h===5||h===6?'turret':'sword';
 SFXPHYS.variation('strike',skill,null,[1,2,4,7].includes(h));
 console.log('STRIKE '+JSON.stringify({h,voices:sampleCue()}));
 setTime(checkTime+=2);SFXPHYS.resetCore();sampleCue();
 SFXPHYS.variation('dismiss',skill,null,true);console.log('DISMISS '+JSON.stringify({h,voices:sampleCue()}));
 }
setSel(7);setTime(80);SFXPHYS.resetCore();sampleCue();
SFXPHYS.gugakMovementTick(10,true);SFXPHYS.gugakMovementTick(11,true);
const silentMove=sampleCue();console.log('MOVE_OPT '+JSON.stringify(silentMove));if(silentMove.length!==0)throw Error('optimized movement must be silent');
const prevOpt=OPTSND.on;OPTSND.on=false;SFXPHYS.resetCore();sampleCue();
SFXPHYS.gugakMovementTick(10,true);SFXPHYS.gugakMovementTick(11,true);
const move=sampleCue();console.log('MOVE_LEGACY '+JSON.stringify(move));if(move.length!==1||move[0].g<=0||move[0].g>.03201)throw Error('movement loop cap');
OPTSND.on=prevOpt;
SFXPHYS.gugakMovementTick(0,false);SFXPHYS.resetCore();
PHYSFX.siaNatural=true;setSel(2);setTime(90);SFXPHYS.resetCore();sampleCue();
SFXPHYS.variation('dismiss','sword',null,true);console.log('B_DISMISS '+JSON.stringify(sampleCue()));
`);
