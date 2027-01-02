// OPT-SND-001 · test-only. Each trial can be separately activated with ?sndtrial=... .
const OPTSND=(()=>{
  const q=typeof URLSearchParams==='function'?new URLSearchParams(typeof location==='undefined'?'':location.search):{has:()=>false,get:()=>null};
  const valid=['auto','all','music','effects','off'];
  const trials=['gates','star','pad','move','spin','ally','env'];
  const selected=q.has('sndtrial')?q.get('sndtrial').split(','):q.get('sndenv')==='1'?trials:trials.filter(k=>k!=='env');
  return {on:q.get('sndopt')!=='0',mode:valid.includes(q.get('sndmode'))?q.get('sndmode'):'all',
    harmony:q.get('sndharm')==='0'?'off':q.get('sndharm')==='legacy'?'legacy':'gugak',
    has(k){return this.on&&selected.includes(k)},trials:selected};
})();

// 소리판을 열 때 악기와 행성 바탕음을 한 번만 만든다.
function createMusicVoices({ctx,noise,at,env,hz,mark,note,nz,osc,out,araPlay,haniPlay,yeoulPlay,wooriPlay}){
let S16;
/* 8 바탕음: 지구·달을 하나로 합친 바탕을 기본으로, 고른 말의 행성마다 바탕이 바뀜 (모두 화음 따라 마디마다 바뀌고, 귀에 편하게 작게)
   말 → 행성: 오각 해왕성(은아 = 숨은 꽃잎, 소리는 꽃잎·얼음 하트 그대로) · 원 지구(여울, 지구+달) · 모두 밑에 우주 바탕이 늘 깔림 · 세모 천왕성 · 수리검 수성 · 별 금성 · 네모 목성 · 팔각 토성 · 육각 화성 */
const PLANET=['해왕성','지구','천왕성','수성','금성','목성','토성','화성'];
const BEDG=[1.15,1,1.15,1.25,.87,.7,1.05,1.1];   /* 행성별 크기 맞춤 (지구 0.023 기준으로 재서 맞춤, 목성은 낮은 소리라 폰에서 작게 들려 조금 덜 줄임) */
function bTone(type,m,t,len,pk,att,dest,det=0){note(8,t,hz(m));const o=ctx.createOscillator();o.type=type;o.frequency.value=hz(m);o.detune.value=det;const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+att);g.gain.setValueAtTime(pk,t+len-.25);g.gain.linearRampToValueAtTime(0,t+len);o.connect(g).connect(dest);o.start(t);o.stop(t+len+.05);return o;}
let AIRBUS=null, TONEBUS=null;   /* 바탕 안에서: 공기(바람·숨) 소리는 AIRBUS 로, 음 소리는 TONEBUS 로 → 따로 크기 조절 */
function bWind(t,len,pk,type,f0,f1,q,dest){ if(BEDNOWIND) return; if(dest&&dest===TONEBUS&&AIRBUS) dest=AIRBUS;const sN=ctx.createBufferSource();sN.buffer=noise;sN.loop=true;const f=ctx.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.linearRampToValueAtTime(f1,t+len);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+len*.5);g.gain.linearRampToValueAtTime(0,t+len);sN.connect(f).connect(g).connect(dest);sN.start(t,Math.random()*.5);sN.stop(t+len+.05);}
function bMoon(m,t,len,pk,dest,vr=4.5){note(8,t,hz(m));const lite=typeof PERF!=='undefined'&&PERF.audioLite;const o=ctx.createOscillator();o.type='sine';o.frequency.value=hz(m);let vib=null;if(!lite){vib=ctx.createOscillator();vib.frequency.value=vr;const vg=ctx.createGain();vg.gain.value=hz(m)*.004;vib.connect(vg).connect(o.frequency);}else o.detune.value=(Math.random()-.5)*8;   /* MUS-004 가볍게: 떨림 발진기 없이 살짝 어긋난 음정만 */
  const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+len*.55);g.gain.linearRampToValueAtTime(0,t+len);o.connect(g).connect(dest);o.start(t);o.stop(t+len+.05);if(vib){vib.start(t);vib.stop(t+len+.05);}}
const BEDS=[
  /* 명왕성 (은아, 숨은 꽃잎): 멀고 작은 빛. 아주 작은 높은 사인이 느리게 번지고, 2마디마다 꽃잎 세 장이 높은 데서 내려앉음 (한 박 뒤 메아리처럼 반만 한 번 더) + 4마디마다 얼음 숨 */
  (ch,t,B,bar,o)=>{bTone('sine',ch.r+12,t,B+.3,.022,.9,o); bTone('sine',ch.r+24,t,B+.3,.009,1.4,o,4);
    if(bar%2===0){ const pet=[ch.t[4]+12,ch.t[3]+12,ch.t[2]+12]; pet.forEach((m,i)=>{ const tt=t+S16*(2+i*3); osc('sine',hz(m),tt,1.4,o,.011,.004); osc('sine',hz(m),tt+S16*4,1.2,o,.005,.004); note(8,tt,hz(m)); }); }
    if(bar%4===3)bWind(t,B,.008,'highpass',4200,6000,.7,o);},
  /* 지구 (지구+달 합침): 부드러운 세모파 근음·5도·옥타브 + 2마디마다 파도 숨 + 달: 화음 맨 위 음이 차올랐다 사라짐 + 바람 숨 */
  (ch,t,B,bar,o)=>{for(const [m,pk] of [[ch.r+12,.032],[ch.r+19,.018],[ch.r+24,.01]])bTone('triangle',m,t,B+.3,pk,.4,o);
    if(bar%2===0)bWind(t,B*2,.015,'lowpass',380,380,.7,o); bMoon(ch.t[4],t,B*1.05,.012,o); bWind(t,B,.022,'bandpass',2600,2600,.8,o);},
  /* 천왕성: 옆으로 누운 차가운 유리. 살짝 어긋난(디튠) 세모파 두 겹 + 엇박(6번째 16분)에 유리 핑 */
  (ch,t,B,bar,o)=>{for(const [m,pk] of [[ch.r+12,.024],[ch.r+19,.014]]){bTone('triangle',m,t,B+.3,pk,.6,o,-9);bTone('triangle',m,t,B+.3,pk,.6,o,9);}
    osc('sine',hz(ch.t[4]+12),t+S16*6,1.2,o,.012,.003); bWind(t,B,.01,'highpass',5000,7000,.7,o);},
  /* 수성: 해 가까운 따뜻한 햇살. 세모·사인 근음·5도 + 높은 빛 한 음 */
  (ch,t,B,bar,o)=>{bTone('triangle',ch.r+12,t,B+.3,.024,.6,o); bTone('sine',ch.r+19,t,B+.3,.014,.8,o); bMoon(ch.t[2]+12,t,B*1.05,.008,o,0.01);},   /* 해 가까운 따뜻한 햇살 (째깍 맥박은 쁘릉거려서 뺌) */
  /* 금성: 두꺼운 구름 속 따뜻한 안개. 부드러운 톱니 화음을 낮게 깎아서 + 따뜻한 쉬 */
  (ch,t,B,bar,o)=>{const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=650;lp.connect(o);
    for(const m of [ch.r+12,ch.t[1]-12,ch.t[2]-12])for(const d of [-6,6])bTone('sawtooth',m,t,B+.3,.012,.8,lp,d);
    if(bar%2===0)bWind(t,B*2,.016,'bandpass',900,1400,.8,o); setTimeout(()=>{try{lp.disconnect();}catch(e){}},(t-ctx.currentTime+B+1)*1000);},
  /* 목성: 크고 무거운 가스 행성. 낮은 사인 근음 두 겹(옥타브) + 2마디마다 폭풍(대적점)이 천천히 휘몰아치는 바람 */
  (ch,t,B,bar,o)=>{bTone('sine',ch.r+12,t,B+.3,.05,.6,o); bTone('sine',ch.r+24,t,B+.3,.016,.6,o); bTone('triangle',ch.r+19,t,B+.3,.012,.8,o);
    if(bar%2===0)bWind(t,B*2,.03,'lowpass',160,700,1.2,o);},
  /* 토성: 고리. 화음 음이 8분음표로 빙글빙글 도는 고리 반짝임 + 세모파 바닥 + 4마디마다 위성(타이탄) 한 음 */
  (ch,t,B,bar,o)=>{bTone('triangle',ch.r+12,t,B+.3,.026,.4,o); bTone('triangle',ch.r+19,t,B+.3,.012,.4,o);
    for(let i=0;i<8;i++)osc('sine',hz(ch.t[[0,1,2,3,2,1,0,1][i]]+12),t+i*S16*2,.5,o,.009,.01); if(bar%4===2)bMoon(ch.t[4],t,B*1.4,.01,o,3.5);},
  /* 화성: 붉은 먼지 사막. 세모파 근음·5도 + 먼지 바람이 지나가고 + 1·3박에 낮고 작은 심장 박동 */
  (ch,t,B,bar,o)=>{bTone('triangle',ch.r+12,t,B+.3,.03,.4,o); bTone('triangle',ch.r+19,t,B+.3,.016,.4,o);
    bWind(t,B,.02,'bandpass',700,1100,2,o); for(const k of [0,8]){const x=ctx.createOscillator();x.frequency.setValueAtTime(hz(ch.r+24),t+k*S16);x.frequency.exponentialRampToValueAtTime(hz(ch.r+12),t+k*S16+.15);const g=env(t+k*S16,.005,.25,.06);x.connect(g).connect(o);x.start(t+k*S16);x.stop(t+k*S16+.35);}}
];
/* 해왕성 바탕 (지금은 쓰는 말 없음, 나중 위해 남겨둠) */
const BED_NEPTUNE=[  /* 해왕성: 깊고 차가운 바다. 근음·5도 사인이 천천히 일렁이고, 어두운 바람, 4마디마다 높은 위성(트리톤) 한 음 */
  (ch,t,B,bar,o)=>{for(const [m,pk] of [[ch.r+12,.04],[ch.r+19,.022]]){const x=bTone('sine',m,t,B+.3,pk,.5,o);}
    if(bar%2===0)bWind(t,B*2,.018,'lowpass',180,320,.7,o); if(bar%4===1)bMoon(ch.t[3]+12,t,B*1.6,.008,o,3);}][0];
/* 우주 바탕: 누구를 골라도 늘 맨 아래 깔리는 공통 바탕 (그 위에 고른 말의 행성 바탕). 넓고 멀고 차갑게, 아주 작게:
   높은 근음·5도·9도가 천천히 부풀었다 가라앉고, 마디마다 먼 별빛 한두 점이 아무 때나 반짝, 4마디마다 아주 먼 우주 바람 */
function bedSpace(ch,t,B,bar,o){ const lite=typeof PERF!=='undefined'&&PERF.audioLite; for(const [m,pk] of (OPTSND.has('pad')?[[ch.r+24,lite?.011:.008]]:lite?[[ch.r+24,.011],[ch.r+31,.007]]:[[ch.r+24,.008],[ch.r+31,.006],[ch.r+38,.004]])) bMoon(m,t,B*(lite?1.02:1.15),pk,o,.2);   /* MUS-004 가볍게: 우주 바탕 3겹→2겹, 다음 마디와 덜 겹침 */
  const n=OPTSND.has('star')?0:lite?(Math.random()<.5?1:0):1+(Math.random()<.5?1:0); for(let i=0;i<n;i++){ const m=ch.t[Math.random()*ch.t.length|0]+24, tt=t+S16*(Math.random()*14|0); osc('sine',hz(m),tt,1.6,o,.004,.004); note(8,tt,hz(m)); }
  if(bar%4===0) bWind(t,B*2,.006,'bandpass',1800,900,.5,o); }
/* 행성 바탕 덧칠 (지구만큼 풍성하게 + 행성마다 귀에 걸리는 표시음 하나씩). 지구(1)는 그대로 */
const BEDX=[
  /* 명왕성: 짝꿍 위성 카론 — 4마디마다 같은 음 두 옥타브가 같이 떠올랐다 사라짐 (서로 마주 보고 도는 쌍둥이) */
  (ch,t,B,bar,o)=>{ if(bar%4===1){ bMoon(ch.t[1]+12,t,B*1.3,.009,o,.3); bMoon(ch.t[1]+24,t+S16*2,B*1.2,.005,o,.3); } },
  null,
  /* 천왕성: 얼음 종 — 2마디마다 높은 유리 네 음이 차르르 내려옴 + 옆으로 누워 도는 느린 떨림 패드 */
  (ch,t,B,bar,o)=>{ if(bar%2===0){ const m=[ch.t[4],ch.t[3],ch.t[2],ch.t[1]].map(x=>x+24); m.forEach((x,i)=>{ const tt=t+S16*(8+i); osc('sine',hz(x),tt,.6,o,.008,.002); note(8,tt,hz(x)); }); }
    bMoon(ch.t[2]+12,t,B*1.1,.007,o,6); },
  /* 수성: 해 가까이 — 2마디마다 태양 플레어가 확 피었다 지고, 마디 끝엔 아지랑이처럼 두 음이 빠르게 떨림 */
  (ch,t,B,bar,o)=>{ if(bar%2===1) bWind(t,B,.016,'bandpass',800,3200,1.4,o);
    for(let i=0;i<6;i++){ const tt=t+S16*12+i*S16/2, m=(i%2?ch.t[4]:ch.t[3])+12; osc('sine',hz(m),tt,.12,o,.005,.002); } },
  /* 금성: 거꾸로 도는 행성 — 마디 가운데에 종소리가 거꾸로(작게 시작해 커지다 뚝) + 4마디마다 구름 속 우르릉 */
  (ch,t,B,bar,o)=>{ { const x=ctx.createOscillator(); x.type='sine'; x.frequency.value=hz(ch.t[4]+12); const g=ctx.createGain(), tt=t+S16*4; g.gain.setValueAtTime(0,tt); g.gain.linearRampToValueAtTime(.014,tt+S16*7.6); g.gain.linearRampToValueAtTime(0,tt+S16*8); x.connect(g).connect(o); x.start(tt); x.stop(tt+S16*8+.05); note(8,tt,hz(ch.t[4]+12)); }
    if(bar%4===3) bWind(t,B*1.5,.02,'bandpass',420,300,1.2,o); },
  /* 목성: 갈릴레이 위성 넷 — 2마디마다 1·2·3·4박에 위성 넷이 차례로 뜸 + 4마디마다 폭풍 속 번개 치직 */
  (ch,t,B,bar,o)=>{ if(bar%2===0) for(let i=0;i<4;i++){ const tt=t+S16*4*i, m=ch.t[i]+12; osc('triangle',hz(m),tt,.9,o,.01,.01); note(8,tt,hz(m)); }
    if(bar%4===2) for(let i=0;i<3;i++) nz(t+S16*(5+i*2+Math.random()),.05,o,.03,'highpass',3500); },
  /* 토성: 고리 — 고리 먼지가 아주 작게 쉬이 (계속) + 홀수 마디엔 반대로 도는 고리 (내려가는 반짝임) */
  (ch,t,B,bar,o)=>{ bWind(t,B+.2,.006,'highpass',6500,7500,.5,o);
    if(bar%2===1) for(let i=0;i<8;i++) osc('sine',hz(ch.t[[3,2,1,0,1,2,3,4][i]]+24),t+S16+i*S16*2,.35,o,.005,.01); },
  /* 화성: 두 달 포보스·데이모스 — 2마디마다 높은 달·낮은 달이 톡 톡 + 4마디마다 먼지 회오리가 휘감고 지나감 */
  (ch,t,B,bar,o)=>{ if(bar%2===1){ osc('triangle',hz(ch.t[4]+12),t+S16*6,.4,o,.012,.004); osc('triangle',hz(ch.t[2]+12),t+S16*10,.5,o,.012,.004); note(8,t+S16*6,hz(ch.t[4]+12)); }
    if(bar%4===0){ bWind(t,B*.5,.016,'bandpass',600,1800,3,o); bWind(t+B*.5,B*.5,.016,'bandpass',1800,600,3,o); } }
];
let BEDAIR=2.2, BEDTONE=.55, BEDALL=1, SPACEK=1;   /* 바탕: 공기 소리 ×2.2, 음 ×0.55 */
/* 행성 질감 (바람 대신 행성마다 다른 소리 재료). 지구만 바람·파도. 공기 소리 밀대(BEDAIR)로 크기 */
let BEDNOWIND=false;
const R_=Math.random;
const TEX=[
  /* 명왕성: 얼음 하트가 멀리서 두근두근 (높고 맑은 종으로, 2마디마다) + 질소 눈송이 오르골이 똑 똑 */
  (ch,t,B,bar,o)=>{ if(bar%2===0) for(const [k,pk] of [[0,.016],[3,.011]]){ const tt=t+S16*k, m=ch.t[0]+24; osc('sine',hz(m),tt,.5,o,pk,.004); osc('sine',hz(m)*2.01,tt,.25,o,pk*.3,.003); note(8,tt,hz(m)); }
    for(let i=0;i<3;i++){ const tt=t+S16*(R_()*16), m=ch.t[R_()*ch.t.length|0]+36; osc('sine',hz(m),tt,.7,o,.006,.002); osc('triangle',hz(m)*3,tt,.08,o,.002,.001); } },
  null,
  /* 천왕성: 얼음이 쩌억 갈라짐 (4마디에 한두 번) + 잔금 가는 소리 */
  (ch,t,B,bar,o)=>{ if(bar%2===1){ const tt=t+S16*(4+R_()*8); const s=ctx.createBufferSource(); s.buffer=noise; const f=ctx.createBiquadFilter(); f.type='bandpass'; f.Q.value=6; f.frequency.setValueAtTime(5200,tt); f.frequency.exponentialRampToValueAtTime(900,tt+.35); const g=env(tt,.002,.45,.05); s.connect(f).connect(g).connect(o); s.start(tt); s.stop(tt+.5);
      for(let i=0;i<7;i++) nz(tt+.02+i*.03+R_()*.02,.012,o,.03*(1-i/8),'highpass',4000+R_()*3000,2); } },
  /* 수성: 타닥타닥 불타는 소리 (작은 불꽃 튐) + 낮게 일렁이는 불길 */
  (ch,t,B,bar,o)=>{ const n=14+(R_()*8|0); for(let i=0;i<n;i++) nz(t+R_()*B,.006+R_()*.012,o,.02+R_()*.035,'bandpass',1800+R_()*2600,1.5);
    { const s=ctx.createBufferSource(); s.buffer=noise; s.loop=true; const f=ctx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=520; f.Q.value=.9; const g=ctx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.012,t+B*.3); g.gain.linearRampToValueAtTime(.007,t+B*.7); g.gain.linearRampToValueAtTime(0,t+B+.2); s.connect(f).connect(g).connect(o); s.start(t); s.stop(t+B+.3); } },
  /* 금성: 지글지글 끓는 소리 (자잘한 거품) + 산성비 방울 */
  (ch,t,B,bar,o)=>{ for(let i=0;i<40;i++) nz(t+R_()*B,.004,o,.012+R_()*.012,'highpass',6500+R_()*2500,1);
    for(let i=0;i<5;i++){ const tt=t+R_()*B, f=1400+R_()*1200; const x=ctx.createOscillator(); x.frequency.setValueAtTime(f,tt); x.frequency.exponentialRampToValueAtTime(f*1.8,tt+.05); const g=env(tt,.001,.07,.012); x.connect(g).connect(o); x.start(tt); x.stop(tt+.1); } },
  /* 목성: 멀리서 우르릉 천둥 (2마디마다) + 거대한 엔진 웅 (계속, 가운데 높이라 폰에서도 들림) */
  (ch,t,B,bar,o)=>{ { const x=ctx.createOscillator(); x.type='sawtooth'; x.frequency.value=hz(ch.r+24); const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420; const g=ctx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.01,t+.4); g.gain.setValueAtTime(.01,t+B-.2); g.gain.linearRampToValueAtTime(0,t+B+.2); x.connect(f).connect(g).connect(o); x.start(t); x.stop(t+B+.3); }
    if(bar%2===1){ const tt=t+S16*(2+R_()*6); for(let i=0;i<5;i++) nz(tt+i*.11+R_()*.06,.35+R_()*.3,o,.03*(1-i/6),'lowpass',380+R_()*200,.7); } },
  /* 토성: 고리 얼음 알갱이가 짤랑짤랑 부딪힘 (금속 같은 높은 알갱이가 무리 지어) */
  (ch,t,B,bar,o)=>{ for(let c=0;c<3;c++){ const t0=t+R_()*B; for(let i=0;i<6;i++){ const tt=t0+i*.035+R_()*.03, f=3200+R_()*3800; osc('sine',f,tt,.09,o,.006,.001); osc('sine',f*1.47,tt,.06,o,.003,.001); } } },
  /* 화성: 모래가 사각사각 쓸림 (16분마다 크기 들쭉날쭉한 모래 소리, 마디 따라 밀려왔다 빠짐) */
  (ch,t,B,bar,o)=>{ for(let i=0;i<16;i++){ const sw=.5+.5*Math.sin((i/16+bar*.25)*Math.PI*2); nz(t+i*S16+R_()*.02,.05+R_()*.04,o,(.012+R_()*.018)*sw,'bandpass',3400+R_()*1800,1.2); } }
];

// Venus bubbles / Saturn ice grains: combine the existing short particle recipes into one
// PCM buffer, generated lazily once per four variants. A fixed reference span
// avoids sudden cache rebuilds during tempo changes; only texture playback rate changes.
const textureBank=new Map();
function cachedTexture(hero,t,B,bar,dest){
  if(!OPTSND.has('env')||![4,6].includes(hero))return false;
  const rate=ctx.sampleRate,span=2.6,variant=bar%4,key=hero+':'+variant;
  let buf=textureBank.get(key);
  if(!buf){
    buf=ctx.createBuffer(1,Math.ceil((span+.34)*rate),rate);
    const a=buf.getChannelData(0);
    let seed=1234567+hero*557+variant*907;
    const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    function grain(at,len,pk,f0,f1=f0,attack=.001){
      const j=Math.round(at*rate),n=Math.ceil((len+attack)*rate);
      let phase=0,f=f0,e=1;
      const attackN=Math.max(1,Math.round(attack*rate)),chirpN=Math.round(.05*rate);
      const df=Math.pow(f1/f0,1/chirpN),decay=Math.pow(.0001/pk,1/(len*rate)),radians=2*Math.PI/rate;
      for(let i=0;i<n&&j+i<a.length;i++){
        phase+=radians*f;if(i<chirpN)f*=df;
        const amp=i<attackN?i/attackN:e;
        if(i>=attackN)e*=decay;
        a[j+i]+=Math.sin(phase)*pk*amp;
      }
    }
    if(hero===4){
      for(let k=0;k<40;k++){
        const j=Math.floor(r()*span*rate),pk=.012+r()*.012,fc=Math.min(rate*.45,6500+r()*2500);
        const w=2*Math.PI*fc/rate,c=Math.cos(w),alpha=Math.sin(w)/2;
        const b0=(1+c)/(2*(1+alpha)),b1=-2*b0,b2=b0,d1=-2*c/(1+alpha),d2=(1-alpha)/(1+alpha);
        let x1=0,x2=0,y1=0,y2=0,env=1;const attackN=Math.round(.001*rate),decay=Math.pow(.0001/pk,1/(.004*rate));
        for(let i=0;i<Math.round(.012*rate)&&j+i<a.length;i++){
          const x=r()*2-1,y=b0*x+b1*x1+b2*x2-d1*y1-d2*y2;
          x2=x1;x1=x;y2=y1;y1=y;
          const e=i<attackN?i/attackN:Math.max(.0001/pk,env);if(i>=attackN)env*=decay;
          a[j+i]+=y*pk*e;
        }
      }
      for(let i=0;i<5;i++){const at=r()*span,f=1400+r()*1200;grain(at,.07,.012,f,f*1.8);}
    }else{
      for(let c=0;c<3;c++){
        const t0=r()*span;
        for(let i=0;i<6;i++){
          const at=t0+i*.035+r()*.03,f=3200+r()*3800;
          grain(at,.09,.006,f);grain(at,.06,.003,Math.min(rate*.47,f*1.47));
        }
      }
    }
    if(textureBank.size>=16)textureBank.delete(textureBank.keys().next().value);
    textureBank.set(key,buf);
  }
  const src=ctx.createBufferSource();src.buffer=buf;src.playbackRate.value=span/B;src.connect(dest);src.start(t);
  return true;
}

let BEDI=1;
function bed(s,t,ME,stepDuration){
  S16=stepDuration;
  const P_=at(s),bar=P_.lb,st=s%16,ch=P_.ch,B=S16*16;if(st!==0)return;
  BEDI=typeof ME==='number'?ME:1; const g=ctx.createGain();g.gain.value=BEDG[BEDI];g.connect(out(8)); g.gain.value*=BEDALL; const tb=ctx.createGain(),ab=ctx.createGain(); tb.gain.value=BEDTONE; ab.gain.value=BEDAIR; tb.connect(g); ab.connect(g); TONEBUS=tb; AIRBUS=ab;   /* 공기 크게, 음 작게 */ BEDNOWIND=BEDI!==1; BEDS[BEDI](ch,t,B,bar,tb); if(BEDX[BEDI]) BEDX[BEDI](ch,t,B,bar,tb); if(TEX[BEDI]&&!cachedTexture(BEDI,t,B,bar,ab)) TEX[BEDI](ch,t,B,bar,ab); if((typeof SPACEG==='undefined'||SPACEG>0)&&(!(typeof PERF!=='undefined'&&PERF.sfxPhys)||['music','all'].includes(OPTSND.mode))) { const sp=ctx.createGain(); sp.gain.value=SPACEK; sp.connect(g); TONEBUS=sp; AIRBUS=sp; BEDNOWIND=true; bedSpace(ch,t,B,bar,sp); BEDNOWIND=false; }
  setTimeout(()=>{try{g.disconnect();}catch(e){}},(t-ctx.currentTime+B*2.2)*1000); mark(8,t); mark(9,t+B*.5);}
function petals(ch,t,n,pk,dest,spread){
  for(let i=0;i<n;i++){
    const tt=t+Math.random()*spread,m=ch.t[Math.floor(Math.random()*ch.t.length)];
    const body=.95+.1*Math.random(),lv=pk*(.5+Math.random()*.5);
    const shade=.95+.1*Math.random();
    // Keep flower timing and softly varied strength, but never emit a high sine whistle.
    haniPlay(m,tt,dest,lv*body*shade/.27);
  }
}   /* 꽃잎: 같은 낮은 통울림 캐시, 높은 사인파 없음 */
/* 원 도탄 소리 세 가지 (미끄러짐 없음) */
let bassV=0;
function pluckString(m,t){ /* 핑거 베이스: 줄 튕김 (Karplus-Strong) */
  if(typeof PERF!=='undefined'&&PERF.audioLite){ const f=hz(m); osc('triangle',f,t,.38,out(1),.2,.004); osc('sine',f*2,t,.12,out(1),.07,.002); return; }   /* PRF-001 음악 가볍게: 되먹임 고리 대신 발진기 2개 */
  const f=hz(m),d=ctx.createDelay(1);d.delayTime.value=1/f;const fb=ctx.createGain();fb.gain.value=.97;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1400;lp.Q.value=-6;   /* 공진 끔: 안 끄면 고리에서 소리가 불어남 */
  const src=ctx.createBufferSource();src.buffer=noise;const sg=ctx.createGain();sg.gain.setValueAtTime(.55,t);sg.gain.setValueAtTime(0,t+1.2/f);
  const og=ctx.createGain();og.gain.setValueAtTime(.0001,t);og.gain.linearRampToValueAtTime(.9,t+.006);og.gain.exponentialRampToValueAtTime(.0001,t+.55);
  src.connect(sg).connect(d);d.connect(lp).connect(fb).connect(d);d.connect(og).connect(out(1));src.start(t);src.stop(t+.02);
  setTimeout(()=>{try{fb.disconnect();d.disconnect();og.disconnect();}catch(e){}},(t-ctx.currentTime+.8)*1000);}
const BASS=[
  (m,t)=>pluckString(m,t),
  (m,t)=>{const f=hz(m+12);osc('sine',f,t,.32,out(1),.34,.002);osc('sine',f*3.93,t,.06,out(1),.07,.002);nz(t,.012,out(1),.05,'bandpass',f*6,2);},
  (m,t)=>{const o=ctx.createOscillator();o.type='square';o.frequency.value=hz(m+12);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(220,t+.12);const g=env(t,.004,.16,.22);o.connect(lp).connect(g).connect(out(1));o.start(t);o.stop(t+.25);}
];
const BASSN=['핑거 베이스','마림바','뮤트 플럭'];
/* ── 보조 악기 (말마다 하나): 부착하면 그 방향 박자에서 울림. k = 한 칸에 겹친 수 → 화음 음 수 ── */
const SUP=[
  /* 오각 = 부드러운 현: 안정된 기음, 짧고 작은 정수 배음. 벨의 긴 금속성 울림 제거. */
  (m,t,o,k)=>araPlay(m,t,o),
  /* 여울 = 부드럽고 둥근 목재 울림 */
  (m,t,o,k)=>yeoulPlay(m,t,o),
  /* 시아 = 맑은 리드: 떨림 없이 곧게 뻗는 맑은 음 + 숨 한 번 */
  (m,t,o,k)=>{osc('sine',hz(m+24),t,.4,o,.06,.015);osc('sine',hz(m+36),t,.15,o,.008,.01);nz(t,.03,o,.02,'bandpass',hz(m+24)*2,3);},
  /* 하늬 보조음: cached warm wooden resonance, no higher sine tail. */
  (m,t,o,k)=>haniPlay(m,t,o),
  /* 윤슬 = 잔물결: 반짝 친 음이 물결처럼 세 번 작아지며 퍼짐 */
  (m,t,o,k)=>{const f=hz(m+24);for(let i=0;i<4;i++)osc('sine',f,t+i*.16,.45,o,.075*Math.pow(.5,i),.003);osc('sine',f*2.76,t,.12,o,.015,.002);},
  /* 유노 = 우드블록 톡: 화음 음 높이로 맑게 톡 (나무) */
  (m,t,o,k)=>{const f=hz(m+24>84?m+12:m+24);osc('sine',f,t,.07,o,.11,.001);   /* 너무 높은 층 음은 한 옥타브 내려 (C6 위로 안 올라가게) */osc('triangle',f*1.5,t,.04,o,.03,.001);nz(t,.015,o,.05,'bandpass',f*3,4);},
  /* 태을 = 울림 종: 하늘 높은 별처럼 웅장하고 따뜻하게 오래 울리는 종 (근음·5도) */
  (m,t,o,k)=>{const f=hz(m+12);osc('sine',f,t,2,o,.06,.005);osc('sine',hz(m+19),t,1.6,o,.025,.005);osc('sine',f*2.4,t,.3,o,.012,.003);},
  /* 우리 = 따뜻하고 묵직한 목재 울림 */
  (m,t,o,k)=>wooriPlay(m,t,o),
];
const SUPN=['부드러운 현','부드러운 목재','맑은 리드','따뜻한 통울림','잔물결','우드블록','울림 종','따뜻한 목재'];
/* 보조 악기 크기 맞춤 (따로 녹음해 잰 크기가 30배까지 달라 몇 개만 들렸음 → 비슷한 크기로) */
const SUPG=[1.1,.8,2.4,1.6,1.5,2.5,1.2,.5];   /* 보조 크기 맞춤 (따로 녹음해 재서, 0.5초 RMS 약 0.028 로) */
  return {bed,bWind,petals,bassV,BASS,SUP,SUPG};
}

// Cached, single-source Gugak accompaniment. Registers and timbres follow the
// eight approved character voices; pitch classes are still the original score.
// SFX-ARA-008: retain the score's pitch classes, with a close ascending gayageum voicing.
function araAttachmentNotes(ch,stack,dir){
  const result=new Array(stack.length).fill(null);
  const pcs=[...new Set(ch.t.map(m=>((m%12)+12)%12))];
  for(let i=0;i<stack.length;){
    if(stack[i]!==0){i++;continue;}
    let end=i+1;while(end<stack.length&&stack[end]===0)end++;
    let base=ch.t[(dir+i)%ch.t.length];
    while(base>60)base-=12;
    while(base<49)base+=12;
    const ds=pcs.map(pc=>(pc-base%12+12)%12).filter(d=>d>0).sort((a,b)=>a-b);
    let pair=[ds[0]??3,ds[1]??7],best=Infinity;
    for(const a of ds)for(const b of ds){
      if(b<=a)continue;
      const gap=b-a;
      const score=Math.abs(a-3.5)+Math.abs(gap-3.5)+.2*Math.abs(b-7)
        +(a<2||gap<2?20:0)+(b>10?10:0)+(base+b>69?25:0);
      if(score<best){best=score;pair=[a,b];}
    }
    // Keep even the top of the chord within the approved A3/C4/E4 listening register.
    while(base+pair[1]>64)base-=12;
    const tones=[base,base+pair[0],base+pair[1]];
    for(let k=i;k<end;k++)result[k]=tones[Math.min(2,k-i)];
    i=end;
  }
  return result;
}
// Damped plucked string + wooden body, with a soft onset and no inharmonic metallic ring.
const ARA_ATTACH_REF=57;
function foldAraPitch(m){while(m>64)m-=12;while(m<45)m+=12;return m;}
function createAraGayageumBuffer(ctx,hz){
  // Match the approved audition's source sampling rate on every device.
  const sr=44100,dur=.36,tau=2*Math.PI,f=hz(ARA_ATTACH_REF);
  const buf=ctx.createBuffer(1,Math.round(sr*dur),sr),data=buf.getChannelData(0);
  let seed=7861,fast=0,slow=0,low=0,energy=0,peak=0;
  const af=1-Math.exp(-tau*550/sr),as=1-Math.exp(-tau*105/sr),al=1-Math.exp(-tau*780/sr);
  for(let i=0;i<data.length;i++){
    const t=i/sr,p=tau*f*t;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const white=seed/2147483648-1;
    fast+=af*(white-fast);slow+=as*(white-slow);
    const attack=Math.sin(Math.PI*.5*Math.min(1,t/.012))**2;
    const body=.65*Math.exp(-t/.085)+.35*Math.exp(-t/.035);
    const string=.95*Math.sin(p)*body
      +.35*Math.sin(2*p)*Math.exp(-t/.052)
      +.14*Math.sin(3*p)*Math.exp(-t/.032)
      +.04*Math.sin(4*p)*Math.exp(-t/.019);
    const wood=.27*(fast-slow)*Math.exp(-t/.026);
    low+=al*(attack*(string+wood)-low);
    const x=low*Math.min(1,(dur-t)/.025);
    data[i]=x;energy+=x*x;peak=Math.max(peak,Math.abs(x));
  }
  const scale=Math.min(.075/Math.sqrt(energy/data.length||1),.25/(peak||1));
  for(let i=0;i<data.length;i++)data[i]*=scale;
  return buf;
}
// SFX-HANI-010: warm, round wooden resonance, no breath whistle or horn-like glide.
const HANI_ATTACH_REF=55;
function foldHaniPitch(m){while(m>64)m-=12;while(m<45)m+=12;return m;}
function haniAttachmentNotes(ch,stack,dir){
  // Same close, ascending chord logic as the approved Ara voice; separate instrument.
  return araAttachmentNotes(ch,stack.map(hero=>hero===3?0:-1),dir);
}
function createHaniWarmBuffer(ctx,hz){
  const sr=44100,dur=.44,tau=2*Math.PI,f=hz(HANI_ATTACH_REF);
  const buf=ctx.createBuffer(1,Math.round(sr*dur),sr),data=buf.getChannelData(0);
  const alpha=1-Math.exp(-tau*760/sr),woodAlpha=1-Math.exp(-tau*310/sr);
  let seed=12011,bodyState=0,low=0,energy=0,peak=0;
  for(let i=0;i<data.length;i++){
    const t=i/sr,p=tau*f*t;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const white=seed/2147483648-1;
    bodyState+=woodAlpha*(white-bodyState);
    const attack=Math.sin(Math.PI*.5*Math.min(1,t/.026))**2;
    // A rounded fundamental and decaying octave/third harmonic fill the mid-low body.
    const fundamental=.90*Math.sin(p)*(.70*Math.exp(-t/.18)+.30*Math.exp(-t/.065));
    const color=.43*Math.sin(2*p)*Math.exp(-t/.104)
      +.16*Math.sin(3*p)*Math.exp(-t/.052)
      +.035*Math.sin(4*p)*Math.exp(-t/.026);
    const wood=.12*bodyState*Math.exp(-t/.033);
    low+=alpha*(attack*(fundamental+color+wood)-low);
    const x=low*Math.min(1,(dur-t)/.035);
    data[i]=x;energy+=x*x;peak=Math.max(peak,Math.abs(x));
  }
  const scale=Math.min(.085/Math.sqrt(energy/data.length||1),.27/(peak||1));
  for(let i=0;i<data.length;i++)data[i]*=scale;
  return buf;
}
// SFX-ATT-011: slightly lower Yeoul, slightly higher Woori; close chord voicings.
const YEOUL_ATTACH_REF=55, WOORI_ATTACH_REF=49;
function foldYeoulPitch(m){while(m>64)m-=12;while(m<45)m+=12;return m;}
function foldWooriPitch(m){while(m>60)m-=12;while(m<43)m+=12;return m;}
const woodVoicingCache=new WeakMap();
function closeWoodNotes(ch,stack,dir,hero,oldRef,offset,lo,hi){
  const result=new Array(stack.length).fill(null);
  let cache=woodVoicingCache.get(ch);
  if(!cache){cache=new Map();woodVoicingCache.set(ch,cache);}
  let pool;
  for(let i=0;i<stack.length;){
    if(stack[i]!==hero){i++;continue;}
    let end=i+1;while(end<stack.length&&stack[end]===hero)end++;
    const ix=dir+i,key=hero*32+ix;
    let tones=cache.get(key);
    if(!tones){
    if(!pool){const pcs=new Set(ch.t.map(m=>(m%12+12)%12));pool=[];for(let m=lo;m<=hi;m++)if(pcs.has(m%12))pool.push(m);}
    let old=ch.t[ix%ch.t.length]+(ix>=ch.t.length?12:0)-12;
    while(old<oldRef-6)old+=12;
    while(old>oldRef+6)old-=12;
    const desired=old+offset;
    let best=Infinity;
    for(const r of pool)for(const a of pool)for(const b of pool){
      if(a<=r||b<=a||a-r>6||b-a>6||b-r>11)continue;
      if(r%12===a%12||r%12===b%12||a%12===b%12)continue;
      const score=4*Math.abs(r-desired)+Math.abs(a-r-3.5)+Math.abs(b-a-3.5)
        +(a-r<2||b-a<2?12:0);
      if(score<best){best=score;tones=[r,a,b];}
    }
    if(!tones){const f=hero===1?foldYeoulPitch:foldWooriPitch;tones=[f(old),f(old),f(old)];}
    cache.set(key,tones);
    }
    for(let k=i;k<end;k++)result[k]=tones[Math.min(2,k-i)];
    i=end;
  }
  return result;
}
function yeoulAttachmentNotes(ch,stack,dir){return closeWoodNotes(ch,stack,dir,1,59,-4,45,64);}
function wooriAttachmentNotes(ch,stack,dir){return closeWoodNotes(ch,stack,dir,7,45,3,43,60);}
// Warm tuned wood without pitch glides, sharp strikes, or sustained noise.
// Yeoul is rounder and softer; Woori has a more prominent short wooden body.
function createWoodAttachmentBuffer(ctx,hz,hero){
  const w=hero===7,sr=44100,dur=w?.38:.44,tau=2*Math.PI,f=hz(w?WOORI_ATTACH_REF:YEOUL_ATTACH_REF);
  const buf=ctx.createBuffer(1,Math.round(sr*dur),sr),data=buf.getChannelData(0);
  const alpha=1-Math.exp(-tau*(w?1050:810)/sr);
  const fastAlpha=1-Math.exp(-tau*(w?480:310)/sr),slowAlpha=1-Math.exp(-tau*100/sr);
  let seed=w?7091:1079,fast=0,slow=0,low=0,energy=0,peak=0;
  for(let i=0;i<data.length;i++){
    const t=i/sr,p=tau*f*t;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const white=seed/2147483648-1;
    fast+=fastAlpha*(white-fast);slow+=slowAlpha*(white-slow);
    const attack=Math.sin(Math.PI*.5*Math.min(1,t/(w?.016:.026)))**2;
    const fund=.94*Math.sin(p)*(.72*Math.exp(-t/(w?.125:.19))+.28*Math.exp(-t/.043));
    const body=(w?.54:.34)*Math.sin(2*p)*Math.exp(-t/(w?.075:.105))
      +(w?.22:.11)*Math.sin(3*p)*Math.exp(-t/(w?.039:.060))
      +(w?.055:.025)*Math.sin(4*p)*Math.exp(-t/.025);
    const wood=(w?.20:.12)*(fast-slow)*Math.exp(-t/(w?.033:.045));
    low+=alpha*(attack*(fund+body+wood)-low);
    const x=low*Math.min(1,(dur-t)/.032);
    data[i]=x;energy+=x*x;peak=Math.max(peak,Math.abs(x));
  }
  const scale=Math.min((w?.085:.082)/Math.sqrt(energy/data.length||1),(w?.27:.26)/(peak||1));
  for(let i=0;i<data.length;i++)data[i]*=scale;
  return buf;
}
const GUGAK_HARMONY={max:3,level:.35,register:[ARA_ATTACH_REF,YEOUL_ATTACH_REF,50,HANI_ATTACH_REF,65,48,57,WOORI_ATTACH_REF]};
function createGugakHarmony(ctx,hz){
  const bank=new Map(),active=new Set();
  const info={notes:0,buffers:0,peakChord:0};
  function sample(hero){
    if(bank.has(hero))return bank.get(hero);
    if(hero===0){
      const buf=createAraGayageumBuffer(ctx,hz);
      bank.set(hero,buf);info.buffers++;
      return buf;
    }
    if(hero===3){
      const buf=createHaniWarmBuffer(ctx,hz);
      bank.set(hero,buf);info.buffers++;
      return buf;
    }
    if(hero===1||hero===7){
      const buf=createWoodAttachmentBuffer(ctx,hz,hero);
      bank.set(hero,buf);info.buffers++;
      return buf;
    }
    const sr=ctx.sampleRate,dur=.42,f=hz(GUGAK_HARMONY.register[hero]),tau=2*Math.PI;
    const buf=ctx.createBuffer(1,Math.round(sr*dur),sr);
    const data=buf.getChannelData(0);
    let seed=312+hero,noise=0,low=0,energy=0,peak=0;
    const attack=.004;
    const decay=hero===5?.10:hero===4?.19:hero===6?.21:.16;
    const cutoff=[1250,2200,1700,3300,2800,1500,2300,1200][hero];
    const alpha=1-Math.exp(-tau*cutoff/sr);
    for(let i=0;i<data.length;i++){
      const t=i/sr,p=tau*f*t,edge=1-Math.exp(-t/.018),hit=Math.exp(-t/.023);
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      noise+=.32*(seed/2147483648-1-noise);
      let v=0;
      if(hero===6){
        v=.74*Math.sin(p)+.16*Math.sin(1.009*p)+.18*Math.sin(2.36*p)*Math.exp(-t/.09);
      }else if(hero===4){
        v=.78*Math.sin(p)+.26*Math.sin(1.006*p)+.26*Math.sin(2.008*p)+.17*Math.sin(3.04*p)*hit;
      }else if(hero===5){
        const q=p+tau*1.6*edge;
        v=Math.sin(q)+.34*Math.sin(1.61*q)+.14*Math.sin(2.37*q)+.45*hit*noise;
      }else{
        const q=p+(hero===2?1.4:.35)*edge;
        v=.9*Math.sin(q)+.48*Math.sin(2*q)+.20*Math.sin(3.02*q)+.25*hit*noise;
        if(hero===2)v+=.12*Math.sin(4*q);
      }
      const a=Math.max(0,Math.min(1,t/attack,(dur-t)/.024))*Math.exp(-t/decay);
      low+=alpha*(v-low);
      const x=low*a;
      data[i]=x;energy+=x*x;peak=Math.max(peak,Math.abs(x));
    }
    // Equal nominal RMS; keep transient peaks soft enough for a three-note chord.
    const norm=Math.min(.12/Math.sqrt(energy/data.length||1),.38/(peak||1));
    for(let i=0;i<data.length;i++)data[i]*=norm;
    bank.set(hero,buf);info.buffers++;
    return buf;
  }
  function play(notes,t,span,dest,voiceGain=1){
    const n=Math.min(GUGAK_HARMONY.max,notes.length);
    if(!n)return;
    info.peakChord=Math.max(info.peakChord,n);
    for(let i=0;i<n;i++){
      const [hero,m]=notes[i],ref=GUGAK_HARMONY.register[hero];
      if(ref===undefined)continue;
      let pitch=m;
      // Ara is already voiced against the current chord; other characters keep their registers.
      if(hero===3)pitch=foldHaniPitch(pitch);
      else if(hero===1)pitch=foldYeoulPitch(pitch);
      else if(hero===7)pitch=foldWooriPitch(pitch);
      else if(hero!==0){
        while(pitch<ref-6)pitch+=12;
        while(pitch>ref+6)pitch-=12;
      }
      const b=sample(hero),rate=Math.pow(2,(pitch-ref)/12);
      const len=Math.min(b.duration/rate,span,.20);
      const src=ctx.createBufferSource(),g=ctx.createGain();
      src.buffer=b;src.playbackRate.value=rate;
      const level=voiceGain/Math.sqrt(n);
      g.gain.setValueAtTime(level,t);
      g.gain.setValueAtTime(level,t+Math.max(0,len-.024));
      g.gain.linearRampToValueAtTime(0,t+len);
      src.connect(g).connect(dest);
      active.add(src);info.notes++;
      src.addEventListener('ended',()=>{active.delete(src);try{src.disconnect();g.disconnect()}catch(_){}},{once:true});
      src.start(t);src.stop(t+len);
    }
  }
  function stop(){
    for(const s of active){try{s.stop();s.disconnect()}catch(_){}}
    active.clear();
  }
  return {play,stop,stats:()=>({...info,active:active.size})};
}
