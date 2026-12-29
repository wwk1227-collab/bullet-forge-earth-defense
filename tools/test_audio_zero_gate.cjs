const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const path=require('node:path');const root=path.resolve(__dirname,'..'); let ac;
let intervals=new Map(),seq=0;
const param=(v=1)=>({value:v,setValueAtTime(v){this.value=v;return this},setTargetAtTime(v){this.value=v;return this},linearRampToValueAtTime(v){this.value=v;return this},exponentialRampToValueAtTime(v){this.value=v;return this},cancelScheduledValues(){return this},cancelAndHoldAtTime(){return this}});
class Node{
 constructor(c){this.ctx=c;for(const k of ['gain','frequency','Q','detune','delayTime','playbackRate','pan','threshold','ratio'])this[k]=param();}
 connect(x){return x}disconnect(){}start(){}stop(){} addEventListener(k,fn){this.end=fn}getFloatTimeDomainData(){}getByteFrequencyData(){}
}
class AC{
 constructor(){ac=this;this.currentTime=0;this.sampleRate=24000;this.state='suspended';this.destination=new Node(this);this.sources=0}
 resume(){this.state='running';return Promise.resolve()}suspend(){this.state='suspended';return Promise.resolve()}
 createBuffer(ch,n,s){return{duration:n/s,getChannelData:()=>new Float32Array(n)}}
 createOscillator(){this.sources++;return new Node(this)}createBufferSource(){this.sources++;return new Node(this)}
}
for(const k of ['Gain','DynamicsCompressor','BiquadFilter','Analyser','Delay','Convolver','StereoPanner'])AC.prototype['create'+k]=function(){return new Node(this)}
const audio={paused:true,setAttribute(){},play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
const sandbox={console,URLSearchParams,AudioContext:AC,document:{hidden:false,createElement:()=>audio,addEventListener(){}},navigator:{},localStorage:{getItem(){return null},setItem(){}},URL:{createObjectURL(){return''}},Blob,addEventListener(){},setInterval(fn){const id=++seq;intervals.set(id,fn);return id},clearInterval(id){intervals.delete(id)},setTimeout(){},clearTimeout(){},performance:{now:()=>ac?.currentTime*1000||0},innerWidth:1000,sel:2,GAME:{on:false,over:false,gains:[],picks:0},PL:{x:0,z:0},player:{userData:{}},createSiaNatural:()=>({tick(){},reset(){},stats:{},cue(){}})};
sandbox.window=sandbox;vm.createContext(sandbox);const run=s=>vm.runInContext(s,sandbox);
for(const p of ['balance.js','music_score.js','music_voices.js','music.js','sfx.js','sfx_phys.js'])run(fs.readFileSync(path.join(root,p==='balance.js'?'src/data':'src/ui',p),'utf8'));
const stats=()=>run('MUSIC.audioStats()');
function advance(sec){for(let t=0;t<sec;t+=.025){ac.currentTime+=.025;for(const f of intervals.values())f()}}
function equal(a,b,label){assert.equal(a,b,label)}
run('SFXCFG.musicVol=0;SFXCFG.ambVol=0;SFXCFG.vol=0;MUSIC.start()');
equal(ac,undefined,'saved all zero no context');
run('MUSIC.setEffects(.7);PERF.coreSix=true;PERF.sfxOnly=true;PERF.sfxPhys=true;MUSIC.refresh()');
equal(stats().context,'running','effects only runs');equal(stats().timer,false,'core effects no music timer');
equal(ac.sources,0,'effects-only no background oscillators');
run('SFXPHYS.coreCue("fire",2)');
advance(.25);
const c0=stats().created.fx; console.log('effects source count',c0);
run('MUSIC.setEffects(0)');equal(stats().context,'suspended','all muted context suspended');equal(audio.paused,true,'iOS unlock audio paused');
const before=ac.sources;advance(.5);run('SFXPHYS.coreCue("hit",0);SFX.fire(0);SFX.imp({kid:false})');equal(ac.sources,before,'muted effect no nodes');equal(stats().active.fx,0,'fx stopped');
run('PERF.coreSix=false;PERF.sfxOnly=false;PERF.sfxPhys=false;MUSIC.setVol(.7)');
advance(4);let q=stats();console.log('music only',q);assert(q.created.score>0,'score actual source scheduled');equal(q.created.amb,0,'ambient zero no sources');equal(q.created.fx,c0,'effects zero no sources');
run('MUSIC.setVol(0)');equal(stats().active.score,0,'muted score sources cleared');equal(stats().context,'suspended','all zero after score');
run('MUSIC.setAmb(.7)');advance(5);q=stats();console.log('ambient only',q);assert(q.created.amb>0,'amb actual source scheduled');const scoreCount=q.created.score;equal(q.created.fx,c0,'effects not emitted');run('MUSIC.setVol(.7)');advance(2);
assert(stats().created.score>scoreCount,'music resumes');
run('MUSIC.setAmb(0);MUSIC.setVol(0);MUSIC.setEffects(.7);PERF.coreSix=true;PERF.sfxOnly=true;PERF.sfxPhys=true;MUSIC.refresh()');equal(stats().active.score,0,'score sources cleared');equal(stats().active.amb,0,'amb sources cleared');equal(stats().timer,false,'no scheduler in core effect mode');
run('MUSIC.toggle()');equal(stats().context,'suspended','master off');equal(audio.paused,true,'iOS audio paused');
console.log('PASS zero-gate, per-channel scheduling, restore, global mute');
