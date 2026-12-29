const fs=require('fs'),vm=require('vm'),assert=require('assert');
const baseline=process.argv.includes('--old');
const html=fs.readFileSync('dist/play.html','utf8');
let base=fs.readFileSync('tools/test_weapon_cycle.cjs','utf8').split('for(const [i,s] of scripts.entries()')[0];
base=base.slice(base.indexOf('const html')).replace("__dirname+'/../play.html'","'dist/play.html'").replace("require('../vendor/","require('../vendor/").replace("document={body","document={head:el(),title:'TEST',body");
const scripts=Function('fs','require',base+';return scripts')(fs,require);
const ready=[];global.setInterval=()=>0;global.setTimeout=fn=>{if(String(fn).includes("wrap('gameStart',resetCore)"))ready.push(fn)};
for(const s of scripts.slice(1))vm.runInThisContext(s);
assert.equal(ready.length,1);ready[0]();
// Game source and simulation unchanged. AudioContext scheduling mock (not a listening test).
let time=0,starts=0,stops=0,max=0,windows=[],loops=0,peakLoops=0;
const param=()=>({value:0,setValueAtTime(v){this.value=v;return this},linearRampToValueAtTime(v){this.value=v;return this},exponentialRampToValueAtTime(v){this.value=v;return this},setTargetAtTime(v){this.value=v;return this},cancelScheduledValues(){return this}});
const node=()=>({connect(d){return d},disconnect(){},gain:param(),frequency:param(),Q:param(),pan:param(),playbackRate:param(),detune:param(),start(){starts++;if(this.loop){loops++;peakLoops=Math.max(loops,peakLoops);}},stop(){stops++;if(this.loop)loops--;},loop:false});
const audio={get currentTime(){return time},sampleRate:24000,state:'running',createGain:node,createBufferSource:node,createOscillator:node,createStereoPanner:node,createBiquadFilter:node,createBuffer(n,len,sr){let c=Array.from({length:n},()=>new Float32Array(len));return {duration:len/sr,length:len,sampleRate:sr,getChannelData:i=>c[i]}}};
global.simAudio=audio;global.setTime=t=>time=t;global.report=()=>({starts,stops,peakLoops,max});
global.baseline=baseline;
vm.runInThisContext(`MUSIC.effectsActive=()=>true;MUSIC.sfxIO=()=>({ctx:simAudio,master:simAudio.createGain()}); PERF.coreSix=true;PERF.sfxPhys=true;PERF.bladeSound=true;PERF.allySound=true;PHYSFX.theme='gugak';PHYSFX.siaNatural=!baseline;
const trace=[];const originalTake=SFXWindow.take;let admissions=[],peak=0;
SFXWindow.take=(ctx,p,k)=>{const ok=originalTake(ctx,p,k);if(ok){const t=ctx.currentTime;while(admissions.length&&admissions[0]<=t-1)admissions.shift();admissions.push(t);peak=Math.max(peak,admissions.length)}return ok};
setSel(2); GAME.players=4; DIFF='easy';gameStart();AUTO.on=true;
let errorCount=0, played=0;
for(let fi=0;fi<9000;fi++){
 SIMT+=1/30;setTime(SIMT);simStep(1/30,SIMT,1000*SIMT);
 if(fi%2===0)SFXPHYS.siaTick();
 if(!GAME.over)played++;
 if(fi%900===899)trace.push([fi+1,score,Math.round(shield*100)/100,GAME.lv,B.length,M.length,GAME.over]);
}
SFXPHYS.resetCore();
console.log('SIA_SIM_RESULT '+JSON.stringify({baseline,seconds:played/30,trace,peak,stats:SFXPHYS.siaStats(),nodes:report()}));`);
