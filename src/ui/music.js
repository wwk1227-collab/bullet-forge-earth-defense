// 배경 음악 (음악 레이어 데모 music/index.html 에서 옮김): 칠 그루브 88 BPM · D 도리안 · Dm9–G13–B♭maj7–A7sus
// 한 곡 구성(인트로→A→B→A→브리지→A)으로 흐르고 파트마다 악기가 들고 남. 지구·달 바탕이 늘 깔리고, 내 말은 주입할수록 주 악기가 0에서 커짐 (4번 넘으면 겹침 소리), 둘레 부착은 그 방향 박에 붙인 말의 보조 악기 (층 = 화음 음)
// 부스터 중엔 필터가 열려 밝아지고, 켤 때·끌 때 즈이이잉 하고 서서히 올라갔다 사라지는 소리. 첫 터치 때 켜짐 (아이폰 정책). 설정 줄 '음악' 버튼으로 끄고 켬
const MUSIC=(function(){
let meter=null,supMeter=null,bedMeter=null,analysisTimer=null,noteUntil=0,masterTap=null;
const reads=new WeakMap();
const rms=a=>{if(!a)return 0;let d=reads.get(a);if(!d){d=new Float32Array(a.fftSize);reads.set(a,d)}a.getFloatTimeDomainData(d);let s=0;for(const v of d)s+=v*v;return Math.sqrt(s/d.length);};
function touchAnalysis(){
  if(!ctx||!playing)return;
  if(!meter){
    meter=ctx.createAnalyser();meter.fftSize=2048;masterTap.connect(meter);
    supMeter=ctx.createAnalyser();supMeter.fftSize=2048;supF.connect(supMeter);
    bedMeter=ctx.createAnalyser();bedMeter.fftSize=2048;lay[8].f.connect(bedMeter);
  }
  if(OPTSND.has('gates')){
    clearTimeout(analysisTimer);analysisTimer=setTimeout(dropAnalysis,1000);
  }
}
function dropAnalysis(){
  clearTimeout(analysisTimer);analysisTimer=null;
  for(const [from,to] of [[masterTap,meter],[supF,supMeter],[lay[8]?.f,bedMeter]]){
    if(from&&to)try{from.disconnect(to)}catch(_){}
  }
  meter=supMeter=bedMeter=null;
  for(const [i,a] of Object.entries(SPA)){try{lay[i].f.disconnect(a.an)}catch(_){}delete SPA[i]}
  noteUntil=0;
}
const L=new Array(10).fill(0), on=L.map((_,i)=>i>=8);
/* ── 소리 ── */
let planetGain,supG=null,supF=null,ctx=null,master,sfxOut,amb,bus,duck,lay=[],noise,tremLFO,playing=false,timer=null,step=0,nextT=0,boosting=false;
let effectGain,musicCtx,effectCtx,modulators=[],modTargets=[],sourceGroup='score';
const routes={score:true,amb:true,fx:true,planet:true};
function setRoutes(s,a,f){
  if(!ctx)return;
  for(const [key,want,node,dest] of [['score',s,master,sfxOut],['amb',a,amb,planetGain],
    ['fx',f,effectGain,sfxOut],['planet',a,planetGain,sfxOut]]){
    if(routes[key]===want||!node||!dest)continue;
    if(want)node.connect(dest);else try{node.disconnect(dest)}catch(_){}
    routes[key]=want;
  }
}
const sourceSets={score:new Set(),amb:new Set(),fx:new Set()};
const counts={score:0,amb:0,fx:0,late:0,maxGap:0};
const peaks={score:0,amb:0,fx:0},buffers={score:0,amb:0,fx:0};
let scoreLive=false,ambLive=false,fxLive=false,armed=false,lastTick=0;
const musicMode=()=>OPTSND.mode==='auto'?!(typeof PERF!=='undefined'&&(PERF.sfxOnly||PERF.sfxPhys)):['music','all'].includes(OPTSND.mode);
const ambienceMode=()=>OPTSND.mode==='auto'?!(typeof PERF!=='undefined'&&PERF.sfxOnly):['music','all'].includes(OPTSND.mode);
const scoreWanted=()=>musicMode()&&((typeof SFXCFG==='undefined'? .7:SFXCFG.musicVol??.7)>0);
const ambWanted=()=>ambienceMode()&&((typeof SFXCFG==='undefined'? .7:SFXCFG.ambVol??.7)>0);
const fxWanted=()=>['auto','effects','all'].includes(OPTSND.mode)&&(typeof SFXCFG==='undefined'||(SFXCFG.on!==false&&(SFXCFG.vol??.7)>0));
const effectsActive=()=>enabled&&playing&&fxLive&&fxWanted()&&ctx?.state==='running';
function releaseSources(group){
  for(const n of sourceSets[group]){
    try{n.stop();}catch(_){}
    try{n.disconnect();}catch(_){}
  }
  sourceSets[group].clear();
}
function ownSource(method,group=sourceGroup){
  const n=ctx[method]();
  const set=sourceSets[group];
  set.add(n);counts[group]++;peaks[group]=Math.max(peaks[group],set.size);
  n.addEventListener('ended',()=>{set.delete(n);try{n.disconnect()}catch(_){}},{once:true});
  return n;
}
function scopedContext(group){
  return new Proxy(ctx,{get(target,key){
    if(key==='createOscillator'||key==='createBufferSource'||key==='createConstantSource'){
      return ()=>ownSource(key,group||sourceGroup);
    }
    if(key==='createBuffer')return (...args)=>{buffers[group||sourceGroup]++;return target.createBuffer(...args)};
    const v=Reflect.get(target,key,target);
    return typeof v==='function'?v.bind(target):v;
  }});
}
function scoreMods(on){
  if(on&&!modulators.length){
    modulators=modTargets.map(([dest,freq])=>{
      const n=ownSource('createOscillator','score');n.frequency.value=freq;
      n.connect(dest);n.start();return n;
    });
  }else if(!on&&modulators.length){
    for(const n of modulators){try{n.stop();n.disconnect();}catch(_){}}
    modulators=[];
  }
}
let BPM=88,S16=60/BPM/4,SWING=.56; const LOOK=.9;   /* 넉넉히 미리 예약 (부스터 때 화면이 무거워 타이머가 늦으면 음이 빠졌음. PC 에서 부스터 때 부스터 소리만 남던 것 → .3 에서 .9초로) */
let {CH,HOOK,CHB,CHR,HOOKB,HOOKR,rep8,SONG,SONGLEN,LOOP0,SONGS,SONGSET,MENUSONG}=createMusicScore();
let CURS=2, PENDS=0;
function useSong(k){ const S=SONGS[k]; if(!S) return; CURS=k; BPM=S.bpm; S16=60/BPM/4; SWING=S.sw; CH=S.A; CHB=S.B; CHR=S.R; HOOK=S.hA; HOOKB=S.hB; HOOKR=S.hR;
  const lays=SONG.map(x=>x.lay); SONG=[{n:'인트로',bars:4,ch:CH,hook:[]},{n:'A',bars:8,ch:CH,hook:rep8(HOOK)},{n:'B',bars:8,ch:CHB,hook:HOOKB},{n:'A',bars:8,ch:CH,hook:rep8(HOOK)},{n:'브리지',bars:8,ch:CHR,hook:HOOKR},{n:'A (다 같이)',bars:8,ch:CH,hook:rep8(HOOK)}].map((x,i)=>Object.assign(x,{lay:lays[i]}));
  SONGLEN=SONG.reduce((a,x)=>a+x.bars,0); LOOP0=SONG[0].bars; }
// 게임 시작 시 SIMT가 0으로 초기화되므로 지난 판의 시간은 빼지 않는다.
function wantSong(){ if(typeof GAME==='undefined'||!GAME.on) return MENUSONG; const L=SONGSET[typeof DIFF!=='undefined'?DIFF:'normal']||SONGSET.normal, R_=(typeof GAMECFG!=='undefined'&&GAMECFG.round)||300, t=typeof SIMT!=='undefined'?SIMT:0; return L[Math.max(0,Math.min(2,Math.floor(t/(R_/3))))]; }
function at(s){let b=Math.floor(s/16);if(b>=SONGLEN)b=LOOP0+(b-LOOP0)%(SONGLEN-LOOP0);let k=0;
  for(const sec of SONG){if(b<sec.bars)return {sec,si:k,lb:b,bar:b%4,ch:sec.ch[b%4],hook:sec.hook,first:b===0};b-=sec.bars;k++;}}
let SEC=0,sectionTimer=null;
function onSection(){}   /* 게임은 sync 가 SEC 를 보고 악기를 들고 남 */
const CUT=[9000,2200,1900,1400,3800,4200,2600,8000,700,3500];
const hz=m=>440*Math.pow(2,(m-69)/12);

let clearGain;
function softenTop(dest){
  const f=ctx.createBiquadFilter();
  f.type='highshelf';
  f.frequency.value=MUSIC_DETAIL.edgeHz;
  f.gain.value=20*Math.log10(MUSIC_DETAIL.top);
  f.connect(dest);
  return f;
}
function clearTail(t){
  if(!playing||!scoreLive||!clearGain)return;
  const g=clearGain.gain;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value,t);
  g.linearRampToValueAtTime(MUSIC_DETAIL.duck,t+MUSIC_DETAIL.fall);
  g.linearRampToValueAtTime(1,t+MUSIC_DETAIL.fall+MUSIC_DETAIL.rise);
}
function init(){
  { const AC=window.AudioContext||window.webkitAudioContext, o={}; if(typeof PERF!=='undefined'&&PERF.audioRate) o.sampleRate=PERF.audioRate; try{ ctx=new AC(o); }catch(_){ ctx=new AC(); } }   /* PRF-001: 음악 가볍게 = 오디오 계산 빈도 낮춤 */
  sfxOut=ctx.createGain();sfxOut.gain.value=.85;   /* 꼭대기 찌그러짐 막기. 효과음은 여기로 바로 */
  planetGain=ctx.createGain();planetGain.connect(sfxOut);ambienceRange=undefined;
  effectGain=ctx.createGain();effectGain.connect(sfxOut);
  musicCtx=scopedContext();effectCtx=scopedContext('fx');
  master=ctx.createGain();master.gain.value=typeof SFXCFG!=='undefined'?(SFXCFG.musicVol??.7):.7;master.connect(sfxOut);   /* 배경음 전체 볼륨 */
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;
  const lowCut=ctx.createBiquadFilter();lowCut.type='lowshelf';lowCut.frequency.value=160;lowCut.gain.value=-7;   /* 폰 스피커는 낮은 소리를 못 내고 크면 찌그러져 갈리는 소리가 남 → 낮은 쪽 줄임 */
  sfxOut.connect(lowCut).connect(comp).connect(ctx.destination);
  /* 확인용 측정기 (MUSIC.state().rms) */
  masterTap=comp;
  songBus=ctx.createGain();clearGain=ctx.createGain();songBus.connect(clearGain).connect(master);
  duck=ctx.createGain();duck.connect(songBus);bus=duck;
  amb=ctx.createGain();amb.gain.value=(typeof SFXCFG!=='undefined'&&SFXCFG.ambVol!=null)?SFXCFG.ambVol:.7;amb.connect(planetGain);   /* 앰비언트(바탕) 볼륨 */
  const len=ctx.sampleRate;noise=ctx.createBuffer(1,len,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  lay=L.map((l,i)=>{const g=ctx.createGain();g.gain.value=on[i]?1:0;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=CUT[i];f.Q.value=.7;
    g.connect(f);f.connect(i===7?songBus:i>=8?amb:i===4?softenTop(bus):bus);return {g,f};});   /* 8·9 바탕(앰비언트)은 배경음 볼륨과 따로 */
  lay.forEach((x,i)=>{ N2L.set(x.in||x.g,i); });   /* 층 입구 → 층 번호 (음 높이 기록용) */
  supG=ctx.createGain();supG.gain.value=0;supF=ctx.createBiquadFilter();supF.type='lowpass';supF.frequency.value=5200;supG.connect(supF).connect(softenTop(bus));applyMix();
  if(!OPTSND.has('gates')){meter=ctx.createAnalyser();meter.fftSize=2048;masterTap.connect(meter);supMeter=ctx.createAnalyser();supMeter.fftSize=2048;supF.connect(supMeter);bedMeter=ctx.createAnalyser();bedMeter.fftSize=2048;lay[8].f.connect(bedMeter);}
  ({bed,bWind,petals,bassV,BASS,SUP,SUPG}=createMusicVoices({ctx:musicCtx,noise,at,env,hz,mark,note,nz,osc,out,
    araPlay:(m,t,o)=>gugakHarmony.play([[0,foldAraPitch(m)]],t,.20,o,.26),
    haniPlay:(m,t,o,level=.26)=>gugakHarmony.play([[3,foldHaniPitch(m)]],t,.20,o,level),
    yeoulPlay:(m,t,o)=>gugakHarmony.play([[1,foldYeoulPitch(m)]],t,.20,o,.26),
    wooriPlay:(m,t,o)=>gugakHarmony.play([[7,foldWooriPitch(m)]],t,.20,o,.26)}));
  gugakHarmony=createGugakHarmony(musicCtx,hz);
  /* 비브라폰 떨림 */
  {const d=ctx.createGain();d.gain.value=.28;modTargets.push([d,4.2]);const vg=ctx.createGain();vg.gain.value=.72;d.connect(vg.gain);vg.connect(lay[4].g);lay[4].in=vg;}
  /* 로즈 로터리 떨림 */
  const tr=ctx.createGain();tr.gain.value=.35;modTargets.push([tr,5.2]);const rh=ctx.createGain();rh.gain.value=.75;tr.connect(rh.gain);rh.connect(lay[6].g);lay[6].in=rh;
}
const out=i=>lay[i].in||lay[i].g;
const env=(t,a,dcy,peak)=>{const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dcy);return g;};
/* 음 높이 기록: 어느 층에서 어떤 높이 음을 언제 쳤는지 (눈금이 음 높이에 맞춰 차례로 일어남) */
const NT=[[],[],[],[],[],[],[],[],[],[]], N2L=new Map();
function note(i,t,f){ if(i==null||(OPTSND.has('gates')&&ctx.currentTime>noteUntil)) return; const q=NT[i]; q.push({t,m:69+12*Math.log2(f/440)}); if(q.length>24) q.shift(); }
function notesSince(i,t0){ if(!ctx||!playing) return []; const now=ctx.currentTime;noteUntil=now+1;return NT[i].filter(n=>n.t>t0&&n.t<=now); }
function osc(type,f,t,dur,dest,peak,a=.005){let li=N2L.get(dest); if(li===undefined&&!N2L.has('ok')){ lay.forEach((x,i)=>{ N2L.set(x.g,i); if(x.in) N2L.set(x.in,i); }); N2L.set('ok',1); li=N2L.get(dest); } note(li,t,f);const o=ownSource('createOscillator');o.type=type;o.frequency.setValueAtTime(f,t);const g=env(t,a,dur,peak);o.connect(g).connect(dest);o.start(t);o.stop(t+a+dur+.05);return o;}
function nz(t,dur,dest,peak,type,fr,q=1){const s=ownSource('createBufferSource');s.buffer=noise;const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=fr;f.Q.value=q;const g=env(t,.001,dur,peak);s.connect(f).connect(g).connect(dest);s.start(t,Math.random()*.5);s.stop(t+dur+.05);}
/* 게임에선 반짝임 표시가 없어서 기록 안 함 (쌓이기만 하니까) */
/* 뮤직 펄스: 악기마다 친 시각을 기억 → 화면(지구 보호막·말 파문)이 음악에 맞춰 움직임 */
const MK=[[],[],[],[],[],[],[],[],[],[]];
const mark=(i,t)=>{ const q=MK[i]; q.push(t); if(q.length>10) q.shift(); };
function sched(s,t){
  const P_=at(s),bar=P_.bar,lb=P_.lb,st=s%16,ch=P_.ch;
  const audible=i=>!OPTSND.has('gates')||on[i]||i===ME||P_.sec.lay.includes(i);
  if(P_.first&&st===0){clearTimeout(sectionTimer);sectionTimer=setTimeout(()=>{if(scoreLive){SEC=P_.si;onSection();}sectionTimer=null;},Math.max(0,(t-ctx.currentTime)*1000));}   /* 파트 바뀜 → 악기 들고 남 */
  /* 0 하이햇 */
  {const v=[1,.3,.55,.3][st%4]*(Math.random()<.15?.5:1);if(audible(0))nz(t,st===14&&bar===3?.28:.035,out(0),.22*v,'highpass',7500);if(st%2===0)mark(0,t);}
  /* 1 베이스 */
  {const P=[0,null,null,12,null,0,null,null,12,null,null,0,null,7,12,null],p=P[st];if(p!==null){/* 고무공처럼: 동그란 사인 + 살짝 세모, 칠 때 음이 위에서 툭 떨어지며 통 튐 (톱니파는 나팔처럼 거칠어서 뺌) */
    if(audible(1)){BASS[bassV](ch.r+p,t);if(ME===1&&INJ>=PLUCK0)pluck2(ch.r+p,t,Math.min(1,(INJ-PLUCK0+1)/12));}mark(1,t);}   /* 원 주입이 쌓이면 뮤트 플럭이 겹쳐 들어옴 */}
  /* 2 세모파 리드 */
  for(const h of P_.hook)if(h[0]===lb%8&&h[1]===st){if(audible(2)){const o=osc('triangle',hz(h[2]),t,h[3]||.45,out(2),.11,.012);nz(t,.04,out(2),.015,'bandpass',hz(h[2])*2,4);   /* 시아: 맑은 숨 */if(P_.sec.ch===CH&&bar===3&&st===6)o.frequency.exponentialRampToValueAtTime(hz(h[2]-1),t+.4);}mark(2,t);}   /* 작고 부드럽게, 벤드는 반음만 */
  /* 3 하늬 (수리검): 따뜻한 봄 · 하늬바람에 벚꽃잎이 흩날림. 따뜻한 화음이 천천히 피어나고(떨림 없음), 마디마다 꽃잎이 아무 때나 톡톡 흩날림 */
  if(st===0){if(audible(3)){for(const m of ch.t.slice(0,4))for(const [ty,pk] of (typeof PERF!=='undefined'&&PERF.audioLite?[['triangle',.04]]:[['triangle',.028],['sine',.02]])){   /* MUS-004 가볍게: 패드 2겹→1겹 (크기 맞춤) */ const o=ownSource('createOscillator');o.type=ty;o.frequency.value=hz(m);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk*MUSIC_DETAIL.pad,t+1.1);g.gain.setValueAtTime(pk*MUSIC_DETAIL.pad,t+S16*16-.2);g.gain.linearRampToValueAtTime(0,t+S16*16+.5);o.connect(g).connect(out(3));o.start(t);o.stop(t+S16*16+.6);}
    lay[3].f.frequency.setTargetAtTime(boosting?CUT[3]*2.5:CUT[3],t,.3); petals(ch,t+S16*2,5,.014,out(3),S16*13);} mark(3,t);}
  /* 4 칼림바 아르페지오 */
  /* 차분하게: 다른 레이어와 같은 높이, 작게, 여운 길게, 반짝 튀는 고음은 드물게 */
  /* 별 = 비브라폰: 부드러운 채로 친 금속 건반 + 천천히 일렁이는 떨림 (명랑하게 튀지 않고 몽환적, 가운데 음역이라 안 묻힘) */
  {const P=[0,null,null,2,null,null,1,null,3,null,null,4,null,2,null,null],ix=P[st];
   if(ix!==null){if(audible(4)){const m=ch.t[ix%ch.t.length],f=hz(m);osc('sine',f,t,1.4,out(4),.11,.006);osc('sine',f,t+S16*1.5,.9,out(4),.03,.006);   /* 윤슬: 잔물결처럼 한 번 더 */osc('sine',f*4,t,.22,out(4),.018,.003);osc('sine',f*10,t,.05,out(4),.006,.002);}mark(4,t);}}
  /* 5 유노 = 카혼: 네모난 나무 상자를 손으로 치는 북. 2·4박 손바닥 '탁'(클랩 자리) + 쿵 하는 나무 울림, 사이사이 손가락 고스트 (모두가 춤추게 하는 그루브) */
  if(st===4||st===12){if(audible(5)){nz(t,.09,out(5),.32,'bandpass',1900,1);nz(t,.03,out(5),.12,'highpass',4000);osc('sine',230,t,.07,out(5),.12,.001);}mark(5,t);}
  if(audible(5)&&(st===0||st===10||(st===7&&bar%2))){const x=ownSource('createOscillator');x.frequency.setValueAtTime(140,t);x.frequency.exponentialRampToValueAtTime(95,t+.08);const g=env(t,.002,.16,.22);x.connect(g).connect(out(5));x.start(t);x.stop(t+.22);nz(t,.04,out(5),.06,'lowpass',500);}
  if(audible(5)&&(st===14||st===15||st===2)&&Math.random()<.4){nz(t,.025,out(5),.07,'bandpass',2600,1.5);}
  /* 6 로즈 */
  if(audible(6)&&st===0)osc('sine',hz(ch.r+24),t,1.6,out(6),.045,.02);   /* 태을: 따뜻하게 받치는 근음 */
  if(st===0||st===10){if(audible(6)){for(const m of ch.t){osc('sine',hz(m),t,st?0.7:1.3,out(6),.07,.01);osc('sine',hz(m)*2,t,.25,out(6),.012,.005);}}mark(6,t);}
  /* 7 킥 + 808 */
  if(st===0||st===8||(st===10&&bar===1)){if(audible(7)){const o=ownSource('createOscillator');o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(58,t+.11);const g=env(t,.002,.3,ME===7?.6:.8);nz(t,.012,out(7),.08,'bandpass',2500,1);   /* 폰에서 찌그러지지 않게: 너무 낮게 안 떨어지고 짧게, 대신 딱 소리로 들리게 */o.connect(g).connect(out(7));o.start(t);o.stop(t+.5);}
    if(on[7]&&ME===7){duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(.8,t);duck.gain.linearRampToValueAtTime(1,t+.26);}mark(7,t);}
  if(lb%8===7&&st===12&&P_.sec.lay.includes(7)){const o=ownSource('createOscillator');o.frequency.setValueAtTime(hz(38),t);o.frequency.exponentialRampToValueAtTime(hz(31),t+.9);const g=env(t,.004,1.3,.7);o.connect(g).connect(out(7));o.start(t);o.stop(t+1.5);mark(7,t);}
}
let bed,bWind,petals,bassV,BASS,SUP,SUPG,gugakHarmony;
function harmonyMode(){
  const isGugak=typeof PHYSFX!=='undefined'&&['gugak','saeng'].includes(PHYSFX.theme);
  return isGugak?OPTSND.harmony:'legacy';
}
/* 원 도탄 세 소리 역할: 주 = 핑거 베이스, 보조(부착) = 마림바, 주입 PLUCK0 번부터 뮤트 플럭이 한 옥타브 위로 겹침 (12번 더 주입하면 최대) */
const PLUCK0=4;
/* 겹침 소리: 내 말을 본체에 PLUCK0 번 넘게 주입하면 주 악기 위에 점점 커지며 겹침 (원은 위 pluck2) */
const OVERN=['거꾸로 차오르는 음','뮤트 플럭','맑은 화음 둘째 목소리','꽃바람','물빛 반짝임','셰이커','고리 울림','심장 박동'];
function overSched(s,t){if(!on[ME]||INJ<PLUCK0||ME===1)return;const v=Math.min(1,(INJ-PLUCK0+1)/12),P_=at(s),bar=P_.bar,lb=P_.lb,st=s%16,ch=P_.ch,o=out(ME);
  if(ME===0&&st===8){const x=ownSource('createOscillator');x.type='sine';x.frequency.value=hz(ch.t[4]+12);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035*v,t+S16*7.5);g.gain.linearRampToValueAtTime(0,t+S16*8);x.connect(g).connect(o);x.start(t);x.stop(t+S16*8+.05);}   /* 오각 겹침: 거꾸로 차오르다 뚝 (신비) */
  if(ME===2)for(const h of P_.hook)if(h[0]===lb%8&&h[1]===st){const lo=ch.t.filter(n=>n<h[2]-2).pop()||h[2]-4;osc('triangle',hz(lo),t+.01,.4,o,.08*v,.012);}
  if(ME===3&&st===0&&bar%2===0){bWind(t,S16*28,.02*v,'lowpass',500,1300,.6,o);petals(ch,t+S16*6,10,.018*v,o,S16*20);}   /* 하늬 겹침: 2마디마다 따뜻한 바람이 한 번 불고 꽃잎이 우르르 흩날림 */
  if(ME===4){const P=[0,null,null,2,null,null,1,null,3,null,null,4,null,2,null,null],ix=P[st];if(ix!==null)osc('sine',hz(ch.t[ix%ch.t.length]+12),t+.02,.7,o,.05*v,.004);}
  if(ME===5){const a=[1,.35,.6,.35][st%4];nz(t,.045,o,.07*v*a,'bandpass',5500,1.2);}   /* 유노 겹침: 셰이커 16분 (흔들흔들) */
  if(ME===6&&st===0)for(const m of [ch.t[0]+24,ch.t[2]+24]){const x=ownSource('createOscillator');x.type='sine';x.frequency.value=hz(m);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.02*v,t+S16*8);g.gain.linearRampToValueAtTime(0,t+S16*16+.3);x.connect(g).connect(o);x.start(t);x.stop(t+S16*16+.4);}   /* 태을 겹침: 고리처럼 감싸는 높은 울림 */
  if(ME===7&&(st===0||st===3)){const x=ownSource('createOscillator');x.frequency.setValueAtTime(130,t);x.frequency.exponentialRampToValueAtTime(85,t+.1);const g=env(t,.003,.22,(st?.22:.32)*v);x.connect(g).connect(o);x.start(t);x.stop(t+.3);nz(t,.02,o,.05*v,'lowpass',1600);}   /* 우리 겹침: 쿵-쿵 심장 박동 */
}
function pluck2(m,t,v){const o=ownSource('createOscillator');o.type='square';o.frequency.value=hz(m+24);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(1100,t);lp.frequency.exponentialRampToValueAtTime(260,t+.12);const g=env(t,.004,.15,.16*v);o.connect(lp).connect(g).connect(out(1));o.start(t);o.stop(t+.25);}
let ME=0,INJ=0;const ATT=[[],[],[],[],[],[],[],[]];
// SFX-ATT-004: keep all four game slots; identical four-card stacks sound like three.
function heardStack(st){
  return st.length===4&&st[0]===st[1]&&st[1]===st[2]&&st[2]===st[3]?st.slice(0,3):st;
}
function mixW(){const a=ATT.reduce((s,x)=>s+heardStack(x).length,0),T=INJ+a;return {a,T,mw:T?INJ/T:.5,sw:T?a/T:0,dirs:ATT.filter(x=>x.length).length};}
/* 내 말 주 악기: 주입 0이면 안 들리고, 주입할수록 점점 커짐 (GROWN 번이면 다 큼) */
const GROWN=8;
/* 붙인 카드 보조 악기 크기 (바탕보다 앞에 들리게) */
/* 곡 악기(밴드)는 빌드 소리가 묻히지 않게 조금 작게 */
const BAND=.55;
const SUPBOOST=4.5, MAINBOOST=1.6;
/* 게임은 레벨 1(내 말 1장)부터 시작하니까 처음부터 작게 들리고 주입할수록 커짐 */
function applyMix(){if(!ctx)return;const {a,mw}=mixW(),grow=Math.min(1,(INJ+1)/GROWN);
  lay.forEach((x,i)=>{const band=i<8&&SONG[SEC].lay.includes(i)?BAND:0,w=i===ME?Math.max(band,MAINBOOST*(.45+.55*mw)*grow):(i<8?BAND:1);x.g.gain.setTargetAtTime(on[i]?w:0,ctx.currentTime,.08);});
  lay[ME].f.frequency.setTargetAtTime(CUT[ME]*(.6+.9*Math.min(1,INJ/6)),ctx.currentTime,.1);
  const mode=harmonyMode();
  // SFX-ATT-005: an attached note uses a fixed mix, not main-voice growth or song section.
  const level=mode==='off'?0:mode==='gugak'?GUGAK_HARMONY.level*BAND:SUPBOOST*.75;
  supG.gain.setTargetAtTime(a?level:0,ctx.currentTime,.08);}
/* 방향(박)마다 시작 음: 1층 기준이 위로 갔다 내려오는 물결 (예전엔 방향 번호만큼 계속 올라가 3·4박부터 너무 높았음) */
const DIRT=[0,1,2,1,0,1,2,1];
/* ── 내 빌드 선율: 본체에 넣은 카드 순서(ORD)가 그대로 짧은 선율이 됨 ──
   2마디마다 한 번, 넣은 순서대로 (최근 8장) 8분음표로 그 카드의 악기가 한 음씩. 음 높이 = 카드 종류 + 순서 자리 → 같은 카드라도 순서가 다르면 다른 선율.
   내 말을 주입한 자리는 쉼표(소리 없이 박자만), 섞은 카드(다른 말)만 자기 악기로 울려서, 랜덤 주입 판도 뭐가 어떤 순서로 들어갔냐에 따라 음악 색이 달라짐 */
const ORD=[], ORDG=.55;
function ordSched(s,t){ if(!ORD.length||s%32!==8) return; const ch=at(s).ch, L=ORD.slice(-8);if(OPTSND.has('gates')&&!L.some(u=>u!==ME))return;const g=ctx.createGain(); g.gain.value=ORDG*Math.min(1,.5+ORD.length/12); g.connect(bus);
  if(!L.some(u=>u!==ME)) return;   /* 내 말만 주입했으면 선율 없음 (주입은 이미 내 악기가 커지는 걸로 들림) */
  L.forEach((u,i)=>{ if(u===ME) return;   /* 내 말 = 쉼표: 순서(박자 자리)만 만들고 소리는 안 냄 → 삐이익 리코더 없음 */ const ix=(u*3+i*2)%ch.t.length, m=ch.t[ix]+(i%4===3?12:0)-12, gg=ctx.createGain(); gg.gain.value=SUPG[u]*.6; gg.connect(g); SUP[u](m,t+i*S16*2,gg,1); });
  setTimeout(()=>{try{g.disconnect();}catch(e){}},(t-ctx.currentTime+L.length*S16*2+2)*1000); }
function supSched(s,t){if(s%2)return;const k8=(s%16)/2,ch=at(s).ch,st=heardStack(ATT[k8]);if(!st.length)return;
  const mode=harmonyMode();
  if(mode==='off'){markS(k8,t);return;}
  const araNotes=st.includes(0)?araAttachmentNotes(ch,st,DIRT[k8]):null;
  const ara=araNotes?araNotes.filter(m=>m!==null).slice(0,3):[];
  const haniNotes=st.includes(3)?haniAttachmentNotes(ch,st,DIRT[k8]):null;
  const hani=haniNotes?haniNotes.filter(m=>m!==null).slice(0,3):[];
  const yeoulNotes=st.includes(1)?yeoulAttachmentNotes(ch,st,DIRT[k8]):null;
  const wooriNotes=st.includes(7)?wooriAttachmentNotes(ch,st,DIRT[k8]):null;
  if(mode==='gugak'){
    const notes=st.slice(0,GUGAK_HARMONY.max).map((u,f)=>{
      const ix=DIRT[k8]+f,m=ch.t[ix%ch.t.length]+(ix>=ch.t.length?12:0)-12;
      return [u,araNotes?.[f]??haniNotes?.[f]??yeoulNotes?.[f]??wooriNotes?.[f]??m];
    });
    gugakHarmony.play(notes,t,Math.max(.04,S16*2-.016),supG);
    markS(k8,t);return;
  }
  const p=ctx.createStereoPanner();p.pan.value=Math.sin(k8*Math.PI/4)*.2;   /* 좌우는 살짝만 (한쪽만 나오는 헤드셋·폰 스피커에서도 다 들리게) */p.connect(supG);
  // The legacy mixer must play the same simultaneous, low-register Ara chord as Gugak.
  if(ara.length)gugakHarmony.play(ara.map(m=>[0,m]),t,Math.max(.04,S16*2-.016),p,
    GUGAK_HARMONY.level*BAND/(SUPBOOST*.75)*Math.sqrt(ara.length/st.length));
  if(hani.length)gugakHarmony.play(hani.map(m=>[3,m]),t,Math.max(.04,S16*2-.016),p,
    GUGAK_HARMONY.level*BAND/(SUPBOOST*.75)*Math.sqrt(hani.length/st.length));
  for(const [hero,ns] of [[1,yeoulNotes],[7,wooriNotes]])if(ns){
    const tones=ns.filter(m=>m!==null).slice(0,3);
    gugakHarmony.play(tones.map(m=>[hero,m]),t,Math.max(.04,S16*2-.016),p,
      GUGAK_HARMONY.level*BAND/(SUPBOOST*.75)*Math.sqrt(tones.length/st.length));
  }
  /* 층마다 자기 음: 1층 = 그 방향 기본 음, 2·3·4층 = 화음에서 한 칸씩 위 음 (동일 말 4개는 3층까지만) */
  /* 같은 카드가 이어 쌓이면 동시에 치지 않고 32분음표로 '디리다당' (그 캐릭터 솔로), 다른 카드끼리는 거의 동시에 화음.
     크기는 한꺼번에 울리는 음 수(= 이어진 묶음 수)로 줄임 */
  let ri=0,runs=0; const off=st.map((u,f)=>{ if(f>0&&u===st[f-1]) ri++; else { ri=0; runs++; } return ri; });
  st.forEach((u,f)=>{if(u===0||u===3||u===1||u===7)return;const ix=DIRT[k8]+f,m=ch.t[ix%ch.t.length]+(ix>=ch.t.length?12:0)-12,gg=ctx.createGain();let rl=1;for(let q=f-off[f]+1;q<st.length&&st[q]===u;q++)rl++;gg.gain.value=SUPG[u]*Math.pow(runs,-.6)*Math.pow(rl,-.4)*rollLevel(u,m,f,off[f]);   /* 이어진 묶음이 길수록 음마다 살짝 작게 (길게 울리는 소리가 겹쳐 커지지 않게) */gg.connect(p);
    const dt=u===5||u===7?0:f*(off[f]||(f+1<st.length&&st[f+1]===u)?.05:.03);   /* 같은 카드도 또르르 달리지 않고 하프처럼 살짝 굴려 한 번에 (흐름 안 깨지게) */attachmentTail(gg,gg.gain.value,t+dt,u,f);
    SUP[u](attachmentPitch(u,m,f),t+dt,gg,1);
  });
  setTimeout(()=>{try{p.disconnect();}catch(e){}},(t-ctx.currentTime+1.5)*1000);markS(k8,t);}
const MSK=[[],[],[],[],[],[],[],[]];
const markS=(k,t)=>{ const q=MSK[k]; q.push(t); if(q.length>8) q.shift(); };   /* 붙인 카드가 그 방향 박자에 소리 낸 시각 (말에 붙은 카드가 통통 튐) */
/* ── 부스터 소리: 켤 때 즈이이잉 천천히 올라가고 끌 때 내려감 (서서히 커졌다 사라짐) ── */
let bG=null,bAir=null;
function bInit(){ if(bG) return; bG=ctx.createGain();bG.gain.value=1;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=7000;bG.connect(lp).connect(master); }
function bSweep(up){ if(!scoreLive||(PERF.coreSix&&fxLive)) return; sourceGroup='score'; bInit();const now=ctx.currentTime;
  /* 켜고 꺼짐이 잠깐씩 깜빡이면 매번 울리지 않게 (0.8초 안에 다시 오면 무시) */
  bArpFade(up); if(now-(bSweep.last||-9)<.8) return; bSweep.last=now; const t=now+.01;
  /* 즈이이잉: 낮은 데서 천천히 올라가는 부드러운 소리, 0에서 서서히 커졌다 서서히 사라짐 (그라데이션) */
  const D=up?1.4:2.6, a=hz(up?45:69), b=hz(up?69:45), pk=up?.028:.016;
  for(const [type,mul,lv] of [['sine',1,1],['triangle',1.5,.35]]){
    const o=ownSource('createOscillator');o.type=type;o.frequency.setValueAtTime(a*mul,t);o.frequency.exponentialRampToValueAtTime(b*mul,t+D);
    const g=ctx.createGain();g.gain.setValueAtTime(0,t);if(up){g.gain.linearRampToValueAtTime(pk*lv*.15,t+D*.25);g.gain.linearRampToValueAtTime(pk*lv,t+D*.6);g.gain.linearRampToValueAtTime(0,t+D);}else{g.gain.linearRampToValueAtTime(pk*lv,t+.3);g.gain.exponentialRampToValueAtTime(.0001,t+D);}   /* 끌 때: 바로 들리고 길게 천천히 사라짐 */
    o.connect(g).connect(bG);o.start(t);o.stop(t+D+.05); }
  const s=ownSource('createBufferSource');s.buffer=noise;s.loop=true;const f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=3;
  f.frequency.setValueAtTime(up?400:1800,t);f.frequency.exponentialRampToValueAtTime(up?1800:400,t+D);
  const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk*.25,t+D*.6);g.gain.linearRampToValueAtTime(0,t+D);
  s.connect(f).connect(g).connect(bG);s.start(t);s.stop(t+D+.05); }
/* 띠또띠또 아르페지오: 부스터 켜면 0에서 1.5초 동안 서서히 커지고 끄면 서서히 사라짐. 빌드 소리를 안 가리게 한 옥타브 위에서 작게 */
let bArp=null;
function bArpFade(on){ bInit(); if(!bArp){ bArp=ctx.createGain();bArp.gain.value=0;bArp.connect(bG); } const t=ctx.currentTime;
  bArp.gain.cancelScheduledValues(t);bArp.gain.setValueAtTime(bArp.gain.value,t);bArp.gain.linearRampToValueAtTime(on?1:0,t+(on?1.5:2.4));   /* 끌 때 길게 천천히 사라짐 */ }
function bSched(s,t){ if((PERF.coreSix&&fxLive)||!bArp||(!boosting&&bArp.gain.value<.002)) return; const ch=at(s).ch,m=ch.t[[0,2,4,1,3,2,4,3][s%8]]+24,acc=s%4===0;
  osc('sine',hz(m),t,.12,bArp,acc?.03:.02,.004); }
// 음향 시계 기준으로 다음 마디부터 감속 또는 가속한다.
let songBus, passage=null;
function resetPassage(){
  passage=null;
  PENDS=0;
  if(!songBus)return;
  const t=ctx.currentTime, g=songBus.gain;
  if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);
  else {
    const level=g.value;
    g.cancelScheduledValues(t);
    g.setValueAtTime(level,t);
  }
  g.linearRampToValueAtTime(1,t+MUSIC_MIX.resetTime);
  S16=15/SONGS[CURS].bpm;
  SWING=SONGS[CURS].sw;
}
function nextSongBeat(){
  if(!passage && PENDS && step%16===0){
    if(PENDS===CURS || !SONGS[PENDS]){ PENDS=0; return; }
    passage={from:CURS,to:PENDS,i:0,half:16*MUSIC_MIX.fadeBars};
  }
  if(!passage)return;
  const p=passage, a=SONGS[p.from], b=SONGS[p.to];
  if(p.i===p.half){
    useSong(p.to);
    if(PENDS===p.to)PENDS=0;
    step=LOOP0*16;
  }
  const x=p.i/(2*p.half), k=x*x*(3-2*x);
  S16=15/(a.bpm+(b.bpm-a.bpm)*k);
  SWING=a.sw+(b.sw-a.sw)*k;
  const level=1-(1-MUSIC_MIX.floor)*Math.sin(Math.PI*x)**2;
  const t=Math.max(ctx.currentTime,nextT);
  if(scoreLive){
    if(!p.i)songBus.gain.setValueAtTime(1,t);
    else songBus.gain.linearRampToValueAtTime(level,t);
  }
  if(++p.i>2*p.half)passage=null;
}
function rollLevel(u,m,layer,repeat){
  const c=MUSIC_MIX;
  const gain=c.roll[repeat]??1;
  if(layer<3 || u===7)return gain;
  const pitch=m+(u===5 && m+24>84?12:c.octave[u]);
  const high=Math.max(0,Math.min(1,(pitch-c.brightStart)/(c.brightEnd-c.brightStart)));
  // 반복음은 이미 낮췄으니 4층 보정은 높은 음에만 한 번 더 적용한다.
  return gain*(repeat?1:c.fourth)*(1-high*(1-c.bright));
}
// OPT-SND-002: only planet ambience originates at Earth; the player's score is non-spatial.
const earthOrigin={x:0,z:0};
const AMBIENCE_MIN_GAIN=.20;
let ambienceRange;
function updateAmbienceRange(now,immediate=false){
  const inRound=typeof GAME!=='undefined'&&GAME.on&&!GAME.over;
  const raw=inRound&&typeof SFXWindow!=='undefined'?SFXWindow.gain(earthOrigin):1;
  const next=Math.max(AMBIENCE_MIN_GAIN,raw);
  if(immediate){
    planetGain.gain.cancelScheduledValues(now);
    planetGain.gain.setValueAtTime(next,now);
  }else if(ambienceRange!==next){
    planetGain.gain.setTargetAtTime(next,now,.035);
  }
  ambienceRange=next;
}
function tick(){
  if(ctx.state!=='running')return;
  const now=ctx.currentTime;
  if(ambLive)updateAmbienceRange(now);
  if(lastTick)counts.maxGap=Math.max(counts.maxGap,Math.round((now-lastTick)*1000));
  lastTick=now;
  // Skip stale beats; never spend a burst of work after an interruption.
  let skipped=0;
  while(nextT<now-.02&&skipped<32){
    nextSongBeat();nextT+=S16;step++;skipped++;
  }
  if(nextT<now-.02){const n=Math.max(1,Math.floor((now-nextT)/S16));step+=n;skipped+=n;nextT=now+.06;}
  counts.late+=skipped;
  while(nextT<now+LOOK){
    nextSongBeat();
    if(nextT>=now-.02){
      const sw=step%2?(SWING-.5)*2*S16:0, t=nextT+sw;
      if(scoreLive){
        sourceGroup='score';
        sched(step,t);supSched(step,t);ordSched(step,t);overSched(step,t);bSched(step,t);
      }
      if(ambLive){sourceGroup='amb';bed(step,nextT,ME,S16);}
    }
    nextT+=S16;step++;
  }
  sourceGroup='score';
}

/* 아이폰 무음 스위치에서도 들리게: 미디어 재생으로 알리고 무음 audio 를 같이 틂 */
let unlockEl=null;
function iosUnlock(){
  try{ if(navigator.audioSession) navigator.audioSession.type='playback'; }catch(e){}
  if(unlockEl){if(unlockEl.paused)unlockEl.play().catch(()=>{});return;}
  const sr=8000,n=sr/2,buf=new ArrayBuffer(44+n*2),v=new DataView(buf),w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i));};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  unlockEl=document.createElement('audio');unlockEl.src=URL.createObjectURL(new Blob([buf],{type:'audio/wav'}));unlockEl.loop=true;unlockEl.setAttribute('playsinline','');
  unlockEl.play().catch(()=>{});
}
/* 게임 상태 → 음악: 내 말 = sel, 주입 = 본체 주입·섞기 수, 부착 = 칸 번호 (방향 = 칸÷4, 층 = 칸%4) */
let sig='',FB=null,wasIn=false,lastSel=-1,PREV=null,lastPrev=null;
/* 배경음: 끝 화면에서 '배경음 지정' 하면 그 말의 그 빌드(주입 수·붙인 카드)를 저장, 메뉴에서 그 말 고르면 그 곡이 나옴 */
let BGM={}; try{ BGM=JSON.parse(localStorage.getItem('uju_bgm')||'{}')||{}; }catch(e){}
function setBGM(){ BGM[ME]={inj:INJ,ord:ORD.slice(),att:ATT.map(x=>x.slice())}; try{ localStorage.setItem('uju_bgm',JSON.stringify(BGM)); }catch(e){} return true; }   /* FB = 확인용 부스터 강제 */
function sync(){
  const ingame=typeof GAME!=='undefined'&&GAME.on&&!GAME.over, build=typeof GAME!=='undefined'&&GAME.on;   /* 끝 화면에서도 그 판 빌드 음악 그대로 */
  ME=sel; INJ=0; ORD.length=0; ATT.forEach(x=>x.length=0);
  if(PREV){ ME=PREV.sel; INJ=PREV.inj; (PREV.ord||[]).forEach(v=>ORD.push(v)); PREV.att.forEach((x,k)=>{ ATT[k]=x.slice(); }); }   /* 믹싱 창: 고른 빌드를 들려줌 */
  else if(build){ for(const g of GAME.gains){ if(g.mode==='attach'&&g.slot!==undefined){ const k=Math.floor(g.slot/4), j=g.slot%4; ATT[k][j]=g.id; }
      else if(g.mode==='merge'||(g.mode==='inject'&&g.id===sel)){ INJ++; ORD.push(g.id); } }
    ATT.forEach((x,k)=>{ ATT[k]=x.filter(v=>v!==undefined); }); }
  else { const bg=BGM[sel]; if(bg){ INJ=bg.inj; (bg.ord||[]).forEach(v=>ORD.push(v)); bg.att.forEach((x,k)=>{ ATT[k]=x.slice(); }); } }   /* 메뉴: 말 고르면 그 말 곡 (배경음으로 지정한 빌드가 있으면 그 빌드로) */
  const pid=PREV?PREV.id:null; if(pid!==lastPrev&&pid!==null){ step=0; nextT=ctx.currentTime+.06; SEC=0; } lastPrev=pid;   /* 다른 빌드를 누르면 곡 처음부터 */
  { const w=wantSong(); if(ingame&&!wasIn){ resetPassage(); useSong(w); }
    else if(!passage && w!==CURS && w!==PENDS) PENDS=w;
    else if(!passage && w===CURS && PENDS && wasIn && !ingame) PENDS=0; }   /* 판 시작이면 바로 그 곡, 판 중엔 다음 마디부터 두 마디에 걸쳐 전환 */
  if((ingame&&!wasIn)||(!build&&!PREV&&sel!==lastSel)){ step=0; nextT=ctx.currentTime+.06; SEC=0; }   /* 판 시작·말 바꿈 → 곡 처음(인트로)부터 */ wasIn=ingame; lastSel=sel;
  for(let i=0;i<8;i++) on[i]=i===ME||SONG[SEC].lay.includes(i);
  const b=FB!==null?FB:(typeof BOOSTVIS!=='undefined'&&BOOSTVIS);
  const ns=SEC+'|'+ME+'|'+INJ+'|'+ATT.map(x=>heardStack(x).join('.')).join('/')+'|'+on.join('')+'|'+harmonyMode();
  if(scoreLive&&ns!==sig){ sig=ns; applyMix(); }
  if(scoreLive&&b!==boosting){ boosting=b; bSweep(b); lay.forEach((x,i)=>{ if(i!==3&&i<8) x.f.frequency.setTargetAtTime(b?Math.min(18000,CUT[i]*3.5):CUT[i],ctx.currentTime,b?.08:.35); }); }
}
let enabled=true;
try{ enabled=localStorage.getItem('uju_music')!=='off'; }catch(e){}
function muteEffects(){
  if(typeof SFX!=='undefined')SFX.stopHum();
  if(typeof SFXPHYS!=='undefined')SFXPHYS.resetCore();
  releaseSources('fx');
  if(effectGain)effectGain.gain.value=0;
}
function effectPolling(on){
  if(typeof SFX!=='undefined')SFX.setPolling?.(on&&!PERF.coreSix);
  if(typeof SFXPHYS!=='undefined')SFXPHYS.setPolling?.(on);
}
function stop(){
  effectPolling(false);dropAnalysis();
  if(!playing)return;
  playing=false;clearInterval(timer);timer=null;lastTick=0;
  scoreLive=ambLive=fxLive=false;ambienceRange=undefined;setRoutes(false,false,false);
  muteEffects();gugakHarmony?.stop();releaseSources('score');releaseSources('amb');scoreMods(false);clearTimeout(sectionTimer);sectionTimer=null;
  if(unlockEl)unlockEl.pause();
  if(ctx&&ctx.state!=='closed')ctx.suspend().catch(()=>{});
}
function refresh(){
  if(!armed)return;
  const s=enabled&&!document.hidden&&scoreWanted();
  const a=enabled&&!document.hidden&&ambWanted();
  const f=enabled&&!document.hidden&&fxWanted();
  if(!(s||a||f)){stop();return;}
  try{if(!ctx)init();}catch(_){return;}
  if(!playing){
    playing=true;step=0;nextT=ctx.currentTime+.08;resetPassage();
    wasIn=false;lastSel=-1;lastPrev=null;sig='';lastTick=0;
  }
  if(scoreLive&&!s){gugakHarmony?.stop();releaseSources('score');scoreMods(false);boosting=false;clearTimeout(sectionTimer);sectionTimer=null;}
  if(ambLive&&!a)releaseSources('amb');
  if(fxLive&&!f)muteEffects();
  if(s&&!scoreLive){sig='';scoreMods(true);resetPassage();}
  if(f&&!fxLive)effectGain.gain.value=1;
  // Set exactly zero before any pending source could produce audio.
  if(!s){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.value=0;}
  else master.gain.setTargetAtTime(SFXCFG.musicVol??.7,ctx.currentTime,.03);
  if(!a){amb.gain.cancelScheduledValues(ctx.currentTime);amb.gain.value=0;}
  else {
    amb.gain.setTargetAtTime(SFXCFG.ambVol??.7,ctx.currentTime,.03);
    if(!ambLive)updateAmbienceRange(ctx.currentTime,true);
  }
  if(!a)ambienceRange=undefined;
  const hadTimer=!!timer;
  scoreLive=s;ambLive=a;fxLive=f;setRoutes(s,a,f);effectPolling(f);
  if(OPTSND.has('gates')&&analysisTimer===null&&meter)dropAnalysis();
  if(!scoreLive&&!ambLive&&meter&&OPTSND.has('gates'))dropAnalysis();
  // Legacy tonal effects share the score clock; core physical effects do not need it.
  const clockNeeded=s||a||(f&&!(typeof PERF!=='undefined'&&PERF.coreSix));
  if(clockNeeded&&!hadTimer){
    nextT=ctx.currentTime+.06;lastTick=0;
    timer=setInterval(()=>{
      if(ctx.state!=='running')return;
      try{if(scoreLive||ambLive)sync();tick();}catch(_){}
    },25);
  }else if(!clockNeeded&&hadTimer){clearInterval(timer);timer=null;lastTick=0;}
  iosUnlock();
  if(ctx.state!=='running')ctx.resume().then(()=>{
    if(!playing)ctx.suspend().catch(()=>{});
  }).catch(()=>{});
}
function start(){armed=true;refresh();}
function toggle(){
  enabled=!enabled;try{localStorage.setItem('uju_music',enabled?'on':'off');}catch(_){}
  if(enabled)start();else stop();return enabled;
}
['touchend','click','pointerup','keydown','touchstart','pointerdown'].forEach(k=>addEventListener(k,()=>{
  if(enabled&&(!playing||ctx?.state!=='running'))start();
},{capture:true,passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else refresh();});
function sfxIO(){
  if(!effectsActive())return null;
  return {ctx:effectCtx,master:effectGain,ch:at(Math.max(0,step-1)).ch,S16,hz,noise,ME:typeof sel==='number'?sel:ME};
}
function audioStats(){
  return {context:ctx?.state||'off',score:scoreLive,amb:ambLive,fx:fxLive,
    timer:!!timer,range:ambienceRange,scoreRange:scoreLive?1:0,
    ambienceRange:ambLive?ambienceRange:0,late:counts.late,maxGap:counts.maxGap,
    active:{score:sourceSets.score.size,amb:sourceSets.amb.size,fx:sourceSets.fx.size},
    peaks:{...peaks},buffers:{...buffers},analysis:!!meter,mode:OPTSND.mode,optimized:OPTSND.on,
    created:{score:counts.score,amb:counts.amb,fx:counts.fx},
    harmony:{mode:harmonyMode(),...(gugakHarmony?.stats()||{notes:0,buffers:0,peakChord:0,active:0})}};
}
function hitS(k){ if(!ctx||!playing) return -1; const now=ctx.currentTime; let b=-1; for(const t of MSK[k]) if(t<=now&&t>b) b=t; return b; }
function pulseS(k,kk=7){ const b=hitS(k); return b<0?0:Math.exp(-(ctx.currentTime-b)*kk); }
/* 스펙트럼: 악기(층)마다 소리 높낮이별 크기 (눈금 막대가 스르륵 움직이게). 처음 부를 때 분석기를 붙임 */
const SPA={};
function spec(i){ if(!ctx||!playing||!lay[i]) return null; touchAnalysis();let a=SPA[i]; if(!a){ const an=ctx.createAnalyser(); an.fftSize=256; an.smoothingTimeConstant=.82; lay[i].f.connect(an); a=SPA[i]={an,d:new Uint8Array(an.frequencyBinCount)}; } a.an.getByteFrequencyData(a.d); return a.d; }
function hitOf(i){ if(!ctx||!playing) return -1; const now=ctx.currentTime; let b=-1; for(const t of MK[i]) if(t<=now&&t>b) b=t; return b; }
function pulse(i,k=8){ const b=hitOf(i); if(b<0||!lay[i]) return 0; return Math.exp(-(ctx.currentTime-b)*k)*Math.min(1,lay[i].g.gain.value*1.5); }   /* 0~1: 방금 쳤으면 1, 점점 0 (그 악기가 안 들리면 0) */
function setHarmony(mode){
  if(!['gugak','off','legacy'].includes(mode))return;
  gugakHarmony?.stop();OPTSND.harmony=mode;sig='';if(scoreLive)applyMix();
}
return {clearTail,setHarmony,song:()=>({cur:CURS,pend:PENDS,n:SONGS[CURS].n,bpm:BPM}),setSong:k=>{ PENDS=k; },setAmb:v=>{SFXCFG.ambVol=v;refresh();},setVol:v=>{SFXCFG.musicVol=v;refresh();},setEffects:v=>{SFXCFG.vol=v;refresh();},effectsActive,audioStats,refresh,start,stop,toggle,pulse,hitOf,pulseS,spec,notesSince,now:()=>ctx?ctx.currentTime:0,setBGM,preview:b=>{PREV=b;},setBGMFor:(b)=>{BGM[b.sel]={inj:b.inj,ord:(b.ord||[]).slice(),att:b.att.map(x=>x.slice())};try{localStorage.setItem('uju_bgm',JSON.stringify(BGM));}catch(e){}},sfxIO,_boost:v=>{FB=v;},get on(){ return enabled; },state:()=>{touchAnalysis();return {rms:+rms(meter).toFixed(4),sup:+rms(supMeter).toFixed(4),bed:+rms(bedMeter).toFixed(4),ctx:ctx&&ctx.state,playing,ME,INJ,ATT:ATT.map(x=>x.slice()),on:on.slice(),boosting}}};
})();
