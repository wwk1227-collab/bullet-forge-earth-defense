// 작동음 (MUS-005): 말 개성 대신 "물리"가 들리게. PERF.sfxPhys 가 켜지면 악보 음악·예전 발사/타격/격파음 대신 이 소리
//  · 발사+비행: 어떤 무게(모탄 g)의 탄을 어떤 속도로 쐈나 → 무거울수록 낮고 길게, 빠를수록 '쉬익' 꼬리가 밝고 짧게
//  · 타격: 어떤 무게의 탄이 어떤 무게의 운석(반경 r × METMASS)에 부딪혔나 → 운석이 클수록 낮게, 탄이 무거울수록 길고 두껍게 (쿵/톡/틱)
//  · 격파: 운석 크기만큼 낮은 부서짐 · 내 말 부스터: 켬(쓩)·나는 중(웅~, 속도 따라)·끝(연료 바닥이면 푸스스) · 내 말 이동 바람 (속도 3단계가 이어지게)
//  모든 말(AI 동료 포함) 같은 규칙, 멀면 작고 흐리게. 짧은 창(win) 안에 몰린 소리는 에너지가 제일 큰 것 하나만 대표로 → 8인이어도 동시 소리 수가 일정
//  바탕은 행성 바탕음 하나만 (우주 바탕·악보·부착음 쉼). 숫자는 balance.js PHYSFX
const SFXPHYS=(function(){
  const opt=k=>typeof OPTSND!=='undefined'&&OPTSND.has(k);
  const C=()=>PHYSFX, cand={launch:null,imp:null,kill:null}; let ctxRef=null, bus=null, noiseBuf=null, voices=[], fly=null, boostV=null, boostWas=false;
  const on=()=>typeof PERF!=='undefined'&&PERF.sfxPhys;
  const audioActive=()=>typeof MUSIC!=='undefined'&&(MUSIC.effectsActive?MUSIC.effectsActive():(typeof SFXCFG==='undefined'||SFXCFG.vol>0));
  function io(){ if(!audioActive())return null; if(typeof MUSIC==='undefined'||!MUSIC.sfxIO) return null; const o=MUSIC.sfxIO(); if(!o) return null;
    if(ctxRef!==o.ctx){ ctxRef=o.ctx; bus=o.ctx.createGain(); bus.connect(o.master); noiseBuf=null; fly=null; boostV=null; }
    bus.gain.value=(typeof SFXCFG!=='undefined'?SFXCFG.vol:.7)*C().vol; return o; }
  // Test-only, per selected Sia. The other seven owners and legacy modes are untouched.
  const siaEnabled=()=>!!(PERF.coreSix&&C().siaNatural===true&&typeof sel!=='undefined'&&sel===2&&GAME.on&&!GAME.over&&!document.hidden);
  const siaNatural=createSiaNatural({io,out:()=>bus,admit:(ctx,p,k)=>SFXWindow.take(ctx,p,k),range:p=>SFXWindow.gain(p),string:ctx=>{
    // Single low geomungo-style pluck: fixed pitch, thick string harmonics, no musical phrase.
    const n=Math.round(ctx.sampleRate*.23),b=ctx.createBuffer(1,n,ctx.sampleRate),a=b.getChannelData(0);
    for(let i=0;i<n;i++){const t=i/ctx.sampleRate,p=2*Math.PI*110*t;
      a[i]=Math.min(1,t/.003,(.23-t)/.025)*(.64*Math.sin(p)*Math.exp(-t/.071)+.24*Math.sin(2*p)*Math.exp(-t/.045)+.11*Math.sin(3*p)*Math.exp(-t/.031)+.07*Math.sin(5*p)*Math.exp(-t/.02));}
    return b;
  }});
  function siaTick(){
    if(!audioActive())return;siaNatural.tick(typeof pSpd==='number'?pSpd:0,siaEnabled());}
  function noise(ctx){ if(noiseBuf) return noiseBuf; const n=ctx.sampleRate*1.5|0, b=ctx.createBuffer(1,n,ctx.sampleRate), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; return noiseBuf=b; }
  /* 동시 소리 상한: 끝난 건 지우고, 다 찼으면 우선순위가 낮은 새 소리는 건너뜀 (타격은 우선) */
  function room(pri){ const now=ctxRef.currentTime; voices=voices.filter(v=>v>now); return voices.length<C().cap||(pri>=2&&voices.length<C().cap+4); }
  function hold(dur){ voices.push(ctxRef.currentTime+dur); }
  function place(o,p,g){ /* 거리·좌우: 내 말에서 멀수록 작게 */ let v=1, pan=0; if(p&&typeof PL!=='undefined'){ const d=Math.hypot(p.x-PL.x,p.z-PL.z); v=Math.max(C().far,1/(1+d/C().dist));
      if(typeof toScreen==='function'){ const sc=toScreen(p.x,p.z,p.y||0); pan=Math.max(-1,Math.min(1,sc.x/innerWidth*2-1))*.6; } }
    const pn=o.ctx.createStereoPanner(); pn.pan.value=pan; g.connect(pn).connect(bus); return v; }
  function sine(o,dest,t,f0,f1,dur,pk,att=.003){ const x=o.ctx.createOscillator(); x.type='sine'; x.frequency.setValueAtTime(f0,t); if(f1!==f0) x.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    const g=o.ctx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(pk,t+att); g.gain.exponentialRampToValueAtTime(.0001,t+dur); x.connect(g).connect(dest); x.start(t); x.stop(t+dur+.02); }
  const jit=()=>1+(Math.random()-.5)*2*C().jitter;   /* 칠 때마다 음 높이 살짝 흔듦 (같은 음 반복 = 기계음 방지) */
  const last={launch:-9,kid:-9,light:-9,heavy:-9,kill:-9};
  function gapOk(k,g){ const n=ctxRef.currentTime; if(n-last[k]<g) return false; last[k]=n; return true; }
  function hiss(o,dest,t,fc,q,dur,pk,type='bandpass'){ const s=o.ctx.createBufferSource(); s.buffer=noise(o.ctx); s.playbackRate.value=.8+Math.random()*.4; const f=o.ctx.createBiquadFilter(); f.type=type; f.frequency.setValueAtTime(fc,t); f.Q.value=q;
    const g=o.ctx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(pk,t+dur*.35); g.gain.linearRampToValueAtTime(0,t+dur); s.connect(f).connect(g).connect(dest); s.start(t,Math.random()); s.stop(t+dur+.02); }
  const wt=b=>b.kid?0:Math.cbrt(Math.max(1,b.g||1));              /* 탄 무게 등급 (모탄 1~ , 자탄 0) */
  const mt=m=>Math.max(.4,(m.r||1.76)/1.76)*Math.cbrt(typeof METMASS==='number'?METMASS:1);   /* 운석 무게 (보통 운석 1) */
  const sp=b=>Math.hypot(b.v.x,b.v.z);
  function launch(c){ const o=io(); if(!o||!room(1)||!gapOk('launch',C().launchGap)||!SFXWindow.take(o.ctx,c.p,'fire')) return;   /* 다다다 겹치는 꼬리 = 가글 → 최소 간격 */ const t=o.ctx.currentTime+.005, g=o.ctx.createGain(), v=place(o,c.p,g)*C().launch;
    const heavy=Math.min(1,(c.w-1)/2.5), f0=520-300*heavy, sTier=c.s<C().spSlow?0:c.s<C().spFast?1:2, dur=.08+.18*heavy;
    const j=jit(); g.gain.value=v; sine(o,g,t,f0*j,f0*.6*j,dur,.5,.006); sine(o,g,t,f0*2*j,f0*1.2*j,dur*.6,.08,.006);
    const tail=C().tail>0?[.55,.38,.24][sTier]:0, fc=[700,1400,2800][sTier]; if(tail) hiss(o,g,t+.01,fc,.8,tail,.18*(.7+.3*heavy)*C().tail);   /* 비행 꼬리: 빠를수록 밝고 짧게 (tail 0 = 끔, 게이지 소리 우선) */
    hold(Math.max(dur,tail)); }
  function impact(c){ const o=io(); if(!o||!room(2)) return; const t=o.ctx.currentTime+.003, g=o.ctx.createGain(), v=place(o,c.p,g)*C().imp*Math.min(1.3,.75+.25*c.sr);
    const k=Math.pow(1/c.m,.8)*jit(); g.gain.value=v;   /* k: 운석이 클수록 작음 → 낮은 음, 칠 때마다 살짝 흔듦 */
    const kind=c.kid?'kid':c.w<1.6?'light':'heavy'; if(!gapOk(kind,C().impGap[kind])||!SFXWindow.take(o.ctx,c.p,'hit')) return;
    if(c.kid){ sine(o,g,t,1000*k,940*k,.06,.3,.002); hold(.06); }
    else if(c.w<1.6){ sine(o,g,t,320*k,250*k,.16,.45); sine(o,g,t,640*k,640*k,.06,.12); hold(.16); }
    else { const L=Math.min(.5,.28+.06*c.w); sine(o,g,t,100*k,58*k,L,.7); sine(o,g,t,200*k,180*k,.07,.2); hiss(o,g,t,1600,.7,.025,.25,'lowpass'); hold(L); } }   /* 딸깍: 높은 대역 잡음 → 낮게 깎은 잡음 */
  function kill(c){ const o=io(); if(!o||!room(2)) return; const t=o.ctx.currentTime+.004, g=o.ctx.createGain(), v=place(o,c.p,g)*C().kill, k=Math.pow(1/c.m,.7);
    if(!gapOk('kill',C().killGap)||!SFXWindow.take(o.ctx,c.p,'break')) return; g.gain.value=v; hiss(o,g,t,Math.min(1800,700*k+300),.5,.3+.1*c.m,.45,'lowpass'); sine(o,g,t,150*k*jit(),62*k,.3+.1*c.m,.45); hold(.45); }   /* 찢어지는 고음 잡음 → 낮은 쪽만 */
  /* 내 말 바람 (이동 속도) + 부스터 */
  function motion(){ const o=io(); if(!o) return; const ctx=o.ctx, now=ctx.currentTime, s=typeof pSpd==='number'?pSpd:0, top=typeof MOT!=='undefined'&&MOT[sel]?(105+MOT[sel].s*8)*.1:15, r=Math.min(1.6,s/Math.max(1,top));
    if(!fly&&C().fly>0){ const src=ctx.createBufferSource(); src.buffer=noise(ctx); src.loop=true; const f=ctx.createBiquadFilter(); f.type='bandpass'; f.Q.value=.9; const g=ctx.createGain(); g.gain.value=0; src.connect(f).connect(g).connect(bus); src.start(); fly={src,f,g}; }
    if(fly){ fly.f.frequency.setTargetAtTime(350+650*r,now,.15); fly.g.gain.setTargetAtTime(r<.15||C().moveTone?0:C().fly*Math.min(1,r),now,.2); }   /* 말 이동음을 켜면 바람 대신. fly 0이면 바람 루프 없음 */
    if(C().moveTone) moveTones(o,r);
    const bo=typeof BOOSTVIS!=='undefined'&&BOOSTVIS;
    if(bo&&!boostWas){ const g=ctx.createGain(); g.connect(bus); g.gain.value=C().boost; sine(o,g,now+.005,180,620,.32,.5,.01); sine(o,g,now+.005,360,1240,.2,.15,.01);
      const h=ctx.createBufferSource(); h.buffer=noise(ctx); h.loop=true; const hf=ctx.createBiquadFilter(); hf.type='lowpass'; hf.frequency.value=700; hf.Q.value=.4; const h2=ctx.createOscillator(); h2.frequency.value=70; const lg=ctx.createGain(); lg.gain.value=.25;   /* 순음 두 개(기계음) → 낮게 깎은 바람 + 아주 작은 저음 */
      const hg=ctx.createGain(); hg.gain.setValueAtTime(0,now); hg.gain.linearRampToValueAtTime(C().boost*C().boostHum,now+.3); h.connect(hf).connect(hg); h2.connect(lg).connect(hg); hg.connect(bus); h.start(now,Math.random()); h2.start(now); boostV={h,h2,hf,hg}; }
    if(boostV&&bo){ boostV.hf.frequency.setTargetAtTime(500+500*r,now,.2); boostV.h2.frequency.setTargetAtTime(62+18*r,now,.3); }
    if(!bo&&boostWas&&boostV){ const out=typeof exhausted!=='undefined'&&exhausted, {h,h2,hg}=boostV; boostV=null; hg.gain.cancelScheduledValues(now); hg.gain.setValueAtTime(hg.gain.value,now); hg.gain.linearRampToValueAtTime(0,now+.15); h.stop(now+.2); h2.stop(now+.2);
      const g=ctx.createGain(); g.connect(bus); g.gain.value=C().boost;
      if(out){ sine(o,g,now+.01,420,95,.7,.45); hiss(o,g,now+.05,500,1,.5,.18); } else sine(o,g,now+.01,300,160,.18,.25); }
    boostWas=bo; }
  /* 말 이동음 (실험): 속도 단계(0 멈춤·1 보통·2 빠름·3 최고)가 오를 때 지나가는 전자음 한 번, 내려갈 때 짧게. 같은 속도로 가면 조용 */
  const tierOf=(r,prev)=>{ const th=[.3,.7,1.05], h=.06; let t=0; for(let i=0;i<3;i++) if(r>th[i]+(prev>i?-h:h)) t=i+1; return t; };   /* 경계에서 깜빡이지 않게 h만큼 늦게 바꿈 */
  function passTone(o,p,dur,hi,lo,vol){ if(!room(1)||!SFXWindow.take(o.ctx,p,'move')) return; const ctx=o.ctx, t=ctx.currentTime+.01, g=ctx.createGain(), v=place(o,p,g)*vol; g.connect(bus); hold(dur);
    const e=ctx.createGain(); e.connect(g); e.gain.setValueAtTime(0,t); e.gain.linearRampToValueAtTime(v,t+Math.min(.06,dur*.1)); e.gain.setTargetAtTime(v*.85,t+dur*.1,dur*.15); e.gain.setTargetAtTime(0,t+dur*.4,dur*.18); e.gain.setValueAtTime(0,t+dur+.05);
    [[1,1],[2,.18]].forEach(([m,a])=>{ const x=ctx.createOscillator(); x.type='sine'; const j=1+(Math.random()*2-1)*C().jitter*.5; x.frequency.setValueAtTime(hi*m*j,t); x.frequency.setTargetAtTime(lo*m*j,t+dur*.25,dur*.12);   /* 다가올 땐 높게, 지나가며 뚝 떨어짐 (도플러) */
      const a_=ctx.createGain(); a_.gain.value=a; x.connect(a_).connect(e); x.start(t); x.stop(t+dur+.06); }); }
  let pTier=0, pLast=-9; const aiM=new WeakMap();
  function moveTones(o,r){ const c=C(), now=o.ctx.currentTime, P=typeof PL!=='undefined'?{x:PL.x,z:PL.z}:null;
    const nt=tierOf(r,pTier); if(nt!==pTier){ if(now-pLast>(nt>pTier?c.moveGap:.4)){ pLast=now; if(nt>pTier) passTone(o,P,c.moveDur,c.moveHi,c.moveLo,c.moveVol); else if(pTier>=2) passTone(o,P,c.moveAIDur,c.moveHi*.88,c.moveLo*.9,c.moveVol*.6); } pTier=nt; }
    if(typeof AI==='undefined') return;
    for(const a of AI){ if(!a.game||!a.o) continue; const q=a.o.position; let s=aiM.get(a); if(!s){ aiM.set(a,{x:q.x,z:q.z,t:now,v:0,tier:0,last:-9}); continue; }
      const dt=now-s.t; if(dt<.04) continue; const sp=Math.hypot(q.x-s.x,q.z-s.z)/dt; s.x=q.x; s.z=q.z; s.t=now; s.v+=(sp-s.v)*.35;   /* 위치 변화로 속도 (부드럽게) */
      const mo=typeof MOT!=='undefined'&&MOT[a.t], top=mo?(105+mo.s*8)*.1:15, at=tierOf(s.v/top,s.tier);
      if(at>s.tier&&now-s.last>c.moveGap*1.5&&gapOk('moveAI',.25)){ s.last=now; passTone(o,{x:q.x,z:q.z},c.moveAIDur,c.moveHi,c.moveLo,c.moveVol*c.moveAI); }   /* AI는 짧고 작게, 멀수록 더 작게 */
      s.tier=at; } }
  /* 게이지 소리: 내 말의 게이지 4개(부스터 연료·탄통·부스터 탄·경험치)가 한 칸(10%) 오를 때마다 '깅', 칸이 오를수록 한 옥타브까지 높아짐. 다 차면 '기잉~딩'. 게이지마다 높이가 달라서 어느 게 찼는지 구분 */
  const GS={};
  function gTick(o,f,lv){ if(!room(1)||!SFXWindow.take(o.ctx)) return; const ctx=o.ctx, t=ctx.currentTime+.005, g=ctx.createGain(); g.connect(bus); g.gain.value=C().gauge*(.75+.25*lv); hold(.25);
    sine(o,g,t,f,f*1.005,.18,.5,.004); sine(o,g,t,f*2,f*2,.09,.1,.004); }
  function gFull(o,f){ if(!room(2)||!SFXWindow.take(o.ctx)) return; const ctx=o.ctx, t=ctx.currentTime+.005, g=ctx.createGain(); g.connect(bus); g.gain.value=C().gaugeFull; hold(.9);
    sine(o,g,t,f*2,f*3,.38,.32,.02);   /* 기잉~ 위로 미끄러짐 */
    sine(o,g,t+.34,f*3,f*3,.55,.4,.003); sine(o,g,t+.34,f*6,f*6,.25,.08,.003); }   /* 딩 */
  function gauges(){ const o=io(); if(!o||typeof GAME==='undefined'||!GAME.on||typeof player==='undefined') return; const c=C(), now=o.ctx.currentTime;
    let ammo=0, bt=0, xp=0; try{ const k=tankOf(player); ammo=k.p/Math.max(1,tankMax(player)); }catch(_){} try{ bt=btFill(); }catch(_){}
    try{ xp=GAME.lv+GAME.picks>=gameMaxLv()?1:GAME.xp/xpNeed(GAME.lv+GAME.picks); }catch(_){}
    const V={fuel:typeof fuel==='number'?fuel:0,ammo,bt,xp};
    for(const k in V){ if((c.gaugeOff||'').includes(k)) continue; const v=Math.max(0,Math.min(1,V[k]||0)), st=Math.floor(v/c.gaugeStep+1e-6), f=c.gaugeHz[k]; let s=GS[k];
      if(!s){ GS[k]={st,full:v>=.999,last:-9}; continue; }   /* 처음 볼 땐 소리 없이 기억만 (판 시작 소리 폭탄 방지) */
      if(v>=.999&&!s.full){ s.full=true; s.st=st; if(k!=='xp') gFull(o,f); continue; }   /* 경험치가 다 차면 예전 레벨업 소리가 남 */
      if(v<.97) s.full=false;
      if(st>s.st&&now-s.last>c.gaugeGap&&v<.999){ s.last=now; gTick(o,f*Math.pow(2,v),v); }
      if(st>s.st||st<s.st-1) s.st=st; } }   /* 한 칸 떨어진 건 무시 (오르내림 반복 방지), 두 칸 넘게 떨어지면 다시 셈 */
  /* 자탄 갈라짐: 한 창(50ms) 동안 한 말에서 나온 자탄 수만큼 '파라락' (최대 8번 톡), 많을수록 길고 촘촘. 가장 많이 갈라진 말 하나 (내 말 우선) */
  const splitM=new Map();
// 기운, 방사, 충돌, 파쇄. 모든 울림을 하나의 모노 버퍼로 미리 합친다.
  const powers=new WeakMap();
  let turbine=null, shotsBus=null, parentBus=null;
  function shotOutput(ctx){
    if(parentBus!==bus){
      shotsBus=ctx.createGain(); shotsBus.connect(bus); parentBus=bus;
    }
    return shotsBus;
  }
  function fadeEngine(t){
    if(!turbine)return;
    const {src,g}=turbine; turbine=null;
    g.gain.setTargetAtTime(0,t,.006); src.stop(t+.032);
  }
  // One reusable mono sample per instrument and pitch. Never consume gameplay RNG.
  const themes=['original','gugak','rock','classic','retro'];
  function theme(){return C().theme==='saeng'?'gugak':themes.includes(C().theme)?C().theme:'original'}
  // Ara's shot has its own cached dry, muted string/wood sound (not the skill voice).
  function gugakAraSoftFire(ctx){
    const rate=ctx.sampleRate,duration=.18,tau=2*Math.PI;
    const b=ctx.createBuffer(1,Math.round(rate*duration),rate),a=b.getChannelData(0);
    let seed=7129,low=0;
    const alpha=1-Math.exp(-tau*720/rate);
    for(let i=0;i<a.length;i++){
      const t=i/rate,p=tau*196*t;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      low+=alpha*(seed/2147483648-1-low);
      const env=Math.min(1,t/.009,(duration-t)/.024)*Math.exp(-t/.057);
      const v=.78*Math.sin(p)+.18*Math.sin(2*p)*Math.exp(-t/.043)
        +.07*Math.sin(3*p)*Math.exp(-t/.024)+.13*low*Math.exp(-t/.019);
      a[i]=.65*env*v;
    }
    return b;
  }
  // Small meteor destruction: the approved soft mat, slightly heavier than a child hit.
  function gugakMatBreak(ctx){
    const rate=ctx.sampleRate,source=siaSoftChildContact(ctx).getChannelData(0);
    const speed=.78,duration=.19;
    const buffer=ctx.createBuffer(1,Math.ceil(rate*duration),rate),out=buffer.getChannelData(0);
    let peak=0;
    for(let i=0;i<out.length;i++){
      const j=i*speed,k=Math.floor(j),x=j-k;
      out[i]=((source[k]||0)*(1-x)+(source[k+1]||0)*x)*Math.min(1,(out.length-i)/(.012*rate));
      peak=Math.max(peak,Math.abs(out[i]));
    }
    const gain=.40/Math.max(.001,peak);
    for(let i=0;i<out.length;i++)out[i]*=gain;
    return buffer;
  }
  // Heavy bag punch: brief leather snap, padded compression and low-mid body.
  // Synthetic, cached once; no recording, ringing metal or gunshot tail.
  function gugakHeavyBagBreak(ctx){
    const rate=ctx.sampleRate,tau=2*Math.PI,duration=.27;
    const buffer=ctx.createBuffer(1,Math.ceil(rate*duration),rate),out=buffer.getChannelData(0);
    const mat=siaSoftChildContact(ctx).getChannelData(0);
    const fastRate=1-Math.exp(-tau*2600/rate),midRate=1-Math.exp(-tau*770/rate);
    const bodyRate=1-Math.exp(-tau*220/rate);
    let seed=38179,fast=0,mid=0,body=0,peak=0,sum=0;
    for(let i=0;i<out.length;i++){
      const t=i/rate;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      fast+=fastRate*(seed/2147483648-1-fast);
      mid+=midRate*(fast-mid);body+=bodyRate*(mid-body);
      const j=i*.86,k=Math.floor(j),x=j-k;
      const pad=((mat[k]||0)*(1-x)+(mat[k+1]||0)*x)/.21;
      const attack=Math.min(1,t/.0015);
      const snap=(fast-mid)*1.65*Math.exp(-t/.0075);
      const crush=(mid-body)*.98*Math.exp(-t/.028);
      const phase=tau*(145*t+.48*(1-Math.exp(-t/.012)));
      const weight=(.68*Math.sin(phase)+.48*Math.sin(tau*235*t+.19)
        +.24*Math.sin(tau*348*t+.36))*Math.exp(-t/.052);
      const thud=attack*(snap+crush+.82*weight+.58*pad+.58*body*Math.exp(-t/.076));
      out[i]=Math.tanh(thud)*Math.min(1,(duration-t)/.024);
      peak=Math.max(peak,Math.abs(out[i]));sum+=out[i]*out[i];
    }
    const gain=Math.min(.62/Math.max(.001,peak),Math.sqrt(rate*.0035/Math.max(.001,sum)));
    for(let i=0;i<out.length;i++)out[i]*=gain;
    return buffer;
  }
  function themeBuffer(ctx,style,voice,kind){
    const rate=ctx.sampleRate, tau=2*Math.PI;
    const duration=voice==='bladeContact'?.46:style==='gugak'&&voice==='large'?.54:voice==='ajaengHit'?.95:voice==='yangEdge'?1.04:style==='gugak'&&voice==='empty'?.31:style==='gugak'&&voice==='hit'?.46:style==='gugak'&&voice==='fire'?.49:({fire:.32,giant:.47,child:.18,kid:.12,hit:.21,large:.29,break:.42,special:.83,start:.69,stop:.36,earth:.56,hurt:.32,empty:.24})[voice];
    const buf=ctx.createBuffer(1,Math.ceil(rate*duration),rate),samples=buf.getChannelData(0);
    const root=[294,247,330,220,370,174,196,147][kind]||294;
    let seed=9341,air=0,low=0;
    for(let i=0;i<samples.length;i++){
      const t=i/rate;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      air+=.65*(seed/2147483648-1-air);low+=.23*(air-low);
      const snap=air-low;
      function tone(f,d,a=.001,bend=0,delay=0,wave=0){
        const u=t-delay;if(u<=0)return 0;
        const phase=f*(u+bend*.026*(1-Math.exp(-u/.026)));
        const v=wave===1?(phase%1<.375?1:-.6):wave===2?1-4*Math.abs(phase%1-.5):Math.sin(tau*phase);
        return v*Math.min(1,u/a)*Math.exp(-u/d);
      }
      const drum=(f,d)=>tone(f,d,.001,1.25)+.37*tone(f*1.59,d*.58,.001,.47)+.83*snap*Math.exp(-t/.012);
      const metal=(f,d)=>tone(f,d,.002,.016)+.53*tone(f*1.43,d*.65)+.34*tone(f*2.37,d*.39)+.27*tone(f*3.14,d*.32);
      const string=(f,d,delay=0)=>tone(f,d,.002,.075,delay)+.56*tone(2.004*f,d*.62,.001,.054,delay)+.33*tone(3.018*f,d*.42,.001,.038,delay)+.18*tone(5.04*f,d*.26,.001,0,delay);
      const up=voice==='start',big=voice==='giant',soft=voice==='kid',end=voice==='special';
      const f=big?root*.5:voice==='child'?587:root;
      let v=0;
      if(voice==='start'||voice==='stop'){
        const u=t/duration,h=up?196:523,slope=(up?415:-340)/duration;
        const phase=tau*(h*t+slope*t*t*.5+.024*Math.sin(36*t)),env=Math.min(1,t/.026,(1-u)*3);
        if(style==='gugak'){
          // Daegeum: initial breath, register jump and gently vibrating membrane.
          const p=tau*((up?220:440)*t+(up?220:-220)*(t-.085*(1-Math.exp(-t/.085)))+.045*Math.sin(34*t));
          const attack=Math.min(1,t/.018),tail=Math.min(1,(1-u)*3);
          const reed=.20+.12*Math.sin(83*t)*Math.sin(37*t);
          v=attack*tail*((.74*Math.sin(p)+reed*Math.sin(2*p)+.14*Math.sin(3*p+.27*Math.sin(70*t)))*(1+.075*Math.sin(34*t))+.23*low)+.42*drum(128,.034);
        }
        if(style==='rock')v=env*Math.tanh(1.6*Math.sin(phase*.5)+.65*Math.sin(phase)+.4*Math.sin(phase*1.5));
        if(style==='classic')v=env*(.5*Math.sin(phase)+.33*Math.sin(phase*1.5)+.32*Math.sin(phase*1.008)+.16*Math.sin(phase*3));
        if(style==='retro')v=env*(.54*Math.sign(Math.sin(phase))+.3*Math.sin(phase*.5));
      }else if(voice==='ajaengHit'){
        // Keep the low string attack under a brighter, longer upper partial.
        v=.76*string(660,.3)+.22*tone(1321,.21,.003)+.22*string(165,.054);
      }else if(voice==='yangEdge'){
        // Yoonseul: retain the yanggeum attack, let the upper register ring.
        v=.77*metal(740,.32)+.21*string(742,.27);
      }else if(voice==='empty'){
        const p=style==='retro'?1:0;
        // Revoice the existing two taps as a dry descending warning.
        if(style==='gugak')v=1.08*tone(518,.044,.001,.18)+.42*drum(259,.025)
          +1.22*tone(272,.053,.001,.21,.106)+.38*tone(136,.049,.002,.13,.106);
        else v=.67*tone(743,.024,.001,.12,0,p)+.42*tone(1190,.012)+.54*tone(518,.031,.001,.11,.082,p);
      }else if(voice==='earth'||voice==='hurt'){
        const bass=voice==='earth'?78:131;
        v=drum(bass,.13)+.38*tone(bass*2,.085,.004,.4)+.28*tone(bass*.91,.14,.003,0,.044);
        if(style==='retro')v=tone(bass,.13,.002,2,0,1)+.46*tone(2*bass,.08,.002,1,0,2);
        if(style==='gugak'&&voice==='hurt'){
          // Sharper double impact with a falling edge, away from Yuno's drum.
          v=.72*drum(94,.075)+.54*tone(302,.055,.001,1.36)
            +.93*tone(87,.112,.002,1.8,.063)+.43*tone(183,.085,.002,1.26,.063);
        }
        if(style==='rock')v+=.52*string(bass,.13);
        if(style==='classic')v+=.56*tone(bass*1.5,.17,.034);
      }else if(voice==='fire'||big||voice==='child'){
        const child=voice==='child',d=child?.035:big?.116:.069;
        if(style==='gugak'&&child){
          const h=[412,370,294,554,494,330,440,277][kind];
          v=.52*metal(h,.029)+.36*tone(h*1.25,.03,.001,0,.032)+.31*tone(h*1.5,.03,.001,0,.065);
        }else if(style==='gugak'&&voice==='fire'&&kind===6){
          v=.77*metal(196,.17)+.28*tone(199,.16);
        }else if(style==='gugak'&&voice==='fire'&&kind===3){
          const p=tau*(324*t-1.42*(1-Math.exp(-t/.022)));
          const gust=Math.min(1,t/.023)*Math.exp(-t/.095);
          v=gust*(.83*Math.sin(p)+.36*Math.sin(2*p)+.52*low)+.68*tone(161,.065,.012,.44)+.23*tone(483,.066,.024,.12);

        }else if(style==='gugak'&&kind===5)v=drum(133,.126)+.42*tone(263,.112);
        else if(style==='gugak'&&kind===4)v=.66*metal(185,.139)+.3*string(186,.16);
        else if(style==='gugak'&&(kind===1||kind===7))v=.76*string(root*.74,.16)+.32*tone(root*1.49,.18,.021)+.17*low*Math.exp(-t/.07);
        else if(style==='gugak')v=child?.62*metal(f,.04):string(f,d)+.32*drum(big?103:205,.029)+(big?.54*string(f*1.5,.073,.038)+.3*string(f*2,.062,.071):.17*string(f*2,.05,.012));
        if(style==='rock')v=Math.tanh((big?3:1.55)*(string(f*.75,d)+.53*string(f*1.125,d)))*Math.exp(-t/(d*2));
        if(style==='classic')v=big?.7*tone(f,.17,.044,.05)+.54*tone(f*2,.15,.042)+.33*tone(f*3,.12,.052)+.2*tone(f*4,.09,.04):child?tone(f,.048)+.36*tone(f*3.94,.016):string(f*.75,.085)+.28*tone(f*.74,.1,.012);
        if(style==='retro')v=.78*tone(f,d,.001,big?1:.24,0,big?2:1)+.28*tone(f*2,.032,.001,0,.017,1);
      }else if(voice==='break'||end){
        if(style==='gugak')v=end?.72*metal(196,.24)+.38*metal(299,.19)+.41*drum(102,.09):.44*metal(812,.079)+.23*metal(1294,.062)+.55*drum(150,.042);
        if(style==='rock')v=end?Math.tanh(2*string(147,.18)+string(220,.17)+drum(83,.13)):.93*snap*Math.exp(-t/.11)+.32*metal(1410,.068);
        if(style==='classic')v=end?tone(196,.23,.03)+.64*tone(294,.21,.02)+.54*tone(494,.14,.036)+.52*drum(88,.12):1.24*snap*Math.exp(-t/.094)+.26*metal(980,.11);
        if(style==='retro')v=end?.63*tone(294,.16,.002,0,0,2)+.48*tone(370,.14,.001,0,.04,1)+.45*tone(440,.14,.001,0,.08,1):air*Math.exp(-t/.069)+.52*tone(110,.056,.001,4,0,1);
      }else{
        const heavy=voice==='large',p=heavy?98:soft?375:196;
        if(style==='gugak'){
          const h=[587,494,440,698,740,392,523,330][kind]||494;
          // Keep the blade's long bright contact separate from rock impacts.
          if(soft)v=.54*metal(h*.78,.029);
          else if(voice==='bladeContact')v=.47*drum(p,.04)+.52*string(h,.126);
          else if(heavy)v=.95*drum(92,.145)+.42*tone(173,.102,.003,.45)+.12*string(h*.52,.056);
          else v=.78*drum(149,.092)+.37*tone(235,.067,.002,.32)+.26*string(h*.72,.081);
        }
        if(style==='rock')v=soft?snap*Math.exp(-t/.022):drum(p*.76,.056);
        if(style==='classic')v=soft?.45*metal(1420,.028):drum(p*.86,.077)+.36*tone(p*1.28,.069);
        if(style==='retro')v=.73*tone(p,.044,.001,soft?.2:1.4,0,heavy?2:1);
      }
      samples[i]=Math.min(1,t/.0008,(duration-t)/.012)*Math.tanh(v)*(up||voice==='stop'?1.21:voice==='child'||soft?.41:.78);
    }
    return buf;
  }
  function wooriBirthBuffer(ctx,bank,hero,tier){
    const dry=(bank['gugakchild'+hero]??=instrument(ctx,'child',hero)).getChannelData(0);
    const bytes=atob(WOORI_BIRTH_CLIPS[tier-1]),n=bytes.length/2;
    const b=ctx.createBuffer(1,Math.round(n*ctx.sampleRate/12000),ctx.sampleRate),out=b.getChannelData(0);
    const sample=i=>i<n?((bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8))<<16>>16)/32768:0;
    for(let i=0;i<out.length;i++){
      const j=i*12000/ctx.sampleRate,k=Math.floor(j),x=j-k;
      out[i]=.76*(dry[i]||0)+.71*((1-x)*sample(k)+x*sample(k+1));
    }
    // Eun-a retains both approved takes. The others use the same spread
    // with the hero's own cached attack and release, mixed once per tier.
    if(hero===0){
      if(tier===1)for(let i=0;i<out.length;i++)out[i]*=1.15;
      return b;
    }
    const voice=['fire','fire','giant','fire','yangEdge','fire','fire','ajaengHit'][hero];
    const wood=hero===2,wind=hero===3,drum=hero===5;
    const id=hero===4||hero===7?voice:'gugak'+voice+hero;
    const body=(bank[id]??=instrument(ctx,voice,hero)).getChannelData(0);
    const release=(bank['booststop'+hero]??=boostPhrase(ctx,hero,false)).getChannelData(0);
    const spread=tier===1?.066:.052;
    const taps=tier===1?3:6;
    const mix=[0,.24,.32,.21,.33,.07,.28,.18][hero];
    const bodyGain=[0,.34,.74,.56,.69,1,.45,.08][hero];
    const bowed=hero===1||hero===7;
    const sustain=bowed||wind||wood||hero===6?(bank['booststart'+hero]??=boostPhrase(ctx,hero,true)).getChannelData(0).subarray(Math.round(ctx.sampleRate*boostIntro)):null;
    let target=0,energy=0,peak=0,low=0,lowTreble=0;
    const trebleRate=1-Math.exp(-2*Math.PI*1050/ctx.sampleRate);
    for(let i=0;i<out.length;i++){
      target+=out[i]*out[i];
      let v=mix*out[i];
      for(let j=0;j<taps;j++){
        const k=i-Math.round(j*spread*ctx.sampleRate);
        if(k<0)break;
        const u=k/ctx.sampleRate;
        const fade=Math.max(0,1-u/(drum?.09:wood?.205:.21));
        const weight=j===0?1:j===taps-1?.78:.54;
        v+=weight*fade*(bodyGain*(wood?Math.max(.19,1-u/.034):1)*(body[k]||0)+(wind||drum?.1:wood?.16:.22)*(release[k]||0));
      }
      if(sustain)v+=(bowed?1.22:wood?1.3:hero===6?1.48:1.07)*(sustain[i]||0)*Math.min(1,i/(ctx.sampleRate*.009),Math.max(0,((tier===1?.31:.44)-i/ctx.sampleRate)/.11));
      if(wood){
        low+=.043*(v-low);
        v-=.77*low;
        // Keep the initial pluck dry, then bring up its own bright overtones.
        lowTreble+=trebleRate*(v-lowTreble);
        v+=.29*(v-lowTreble)*Math.min(1,i/(ctx.sampleRate*.036));
      }else if(hero===6){
        lowTreble+=trebleRate*(v-lowTreble);
        v+=4.2*(v-lowTreble);
      }
      v*=Math.min(1,(out.length-i)/(.045*ctx.sampleRate));
      out[i]=v;energy+=v*v;peak=Math.max(peak,Math.abs(v));
    }
    const scale=Math.min(.90/Math.max(peak,.001),(hero===6?1.35:wood?1.04:1)*Math.sqrt(target/Math.max(energy,.001)));
    for(let i=0;i<out.length;i++)out[i]*=scale;
    return b;
  }
  let wooriBirths=null;
  function flushWooriBirths(){
    const batch=wooriBirths;wooriBirths=null;
    if(batch&&audioActive()&&GAME.on&&!GAME.over&&sel===7&&theme()==='gugak')
      accent('child',batch.p,batch.count);
  }
  function collectWooriBirth(count,p){
    if(!wooriBirths){
      wooriBirths={p:null,count:0,gain:-1};
      const batch=wooriBirths;
      queueMicrotask(()=>{if(batch===wooriBirths)flushWooriBirths()});
    }
    wooriBirths.count+=Math.max(1,count||1);
    const gain=SFXWindow.gain(p);
    if(gain>wooriBirths.gain){wooriBirths.gain=gain;wooriBirths.p=p?{x:p.x,z:p.z}:null}
  }
  function accent(key,pos,count=0){
    if(theme()==='original'||!PERF.coreSix)return;
    const o=io();if(o&&gapOk(key,key==='earth'?.28:.19))return energy(o,o.ctx.currentTime+.004,key,count,1,null,pos);
  }
  // Attack and ostinato share one cached buffer. Only its last phrase loops.
  const boostIntro=.18;
  function boostPhrase(ctx,hero,up,quiet=false){
    const sr=ctx.sampleRate,tau=2*Math.PI,step=.12;
    const intro=Math.round(sr*boostIntro),cycle=Math.round(sr*step*12);
    const buf=ctx.createBuffer(1,up?intro+cycle:Math.round(sr*.39),sr);
    const data=buf.getChannelData(0);
    // Gayageum, haegeum, geomungo, sogeum, yanggeum, janggu, pyeonjong, ajaeng.
    const base=[294,247,147,523,370,174,220,110][hero]*
      (quiet?[.70,.76,.90,.50,.60,.86,.75,.90][hero]:1);
    const phrase=[
      [0,7,12,7,4,7,12,16,12,7,4,7],
      [0,2,7,9,7,2,0,7,9,12,9,7],
      [0,7,0,12,7,0,3,7,12,7,3,0],
      [0,2,4,7,4,2,0,4,7,9,7,4],
      [0,7,12,16,12,7,4,12,16,19,16,12],
      [0,12,7,0,12,12,0,7,12,0,12,7],
      [0,3,5,7,5,3,0,5,7,12,7,5],
      [0,7,3,7,12,7,0,3,7,12,15,7]
    ][hero];
    let seed=312+hero;
    function strike(at,semi,level,dur,loop=false,accent=false){
      const f=base*Math.pow(2,(quiet&&semi>0?semi*.65:semi)/12),start=Math.round(at*sr);
      const bowed=hero===1||hero===7,wind=hero===3;
      const attack=accent?.002:bowed?.016:wind?.013:.002;
      const decay=hero===5?.21:bowed||wind?.65:hero===4?.34:.305;
      let noise=0;
      for(let i=0;i<Math.floor(dur*sr);i++){
        const t=i/sr,x=t/dur;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        noise+=.46*(seed/2147483648-1-noise);
        const edge=1-Math.exp(-t/.016),hit=Math.exp(-t/.021);
        const p=tau*f*t;
        const bend=p+(accent?2:.53)*edge;
        const env=Math.min(1,t/attack,(dur-t)/.024)*Math.exp(-x/decay);
        let v=0;
        if(bowed){
          const q=p-(hero===7?3.1:1.9)*edge+.12*Math.sin(38*t);
          v=.78*Math.sin(q)+.38*Math.sin(2*q)+.23*Math.sin(3*q)+.13*Math.sin(5*q)+.12*noise;
          if(hero===7)v+=.18*Math.sin(4*q)+.09*Math.sin(7*q);
        }else if(wind){
          const q=p-(hero===6?1.85:.88)*edge+.045*Math.sin(34*t);
          v=.9*Math.sin(q)+(hero===3?.21:.08)*Math.sin(2*q)+.14*noise;
          if(hero===3)v+=.09*Math.sin(3*q);
        }else if(hero===6){
          v=.74*Math.sin(p)+.21*Math.sin(p*1.012)+.28*Math.sin(p*2.36);
        }else if(hero===4){
          v=.78*Math.sin(p)+.41*Math.sin(p*1.006)+.34*Math.sin(2.008*p)+.25*Math.sin(3.04*p)*hit;
        }else if(hero===5){
          const q=p+tau*2.3*edge;
          v=Math.sin(q)+.53*Math.sin(q*1.61)+.22*Math.sin(2.37*q)+1.1*hit*noise;
        }else{
          const q=bend+(hero===2?1.28:.22)*edge;
          v=.9*Math.sin(q)+.53*Math.sin(q*2.006)+.29*Math.sin(q*3.02)+hit*(.21*Math.sin(q*5.09)+.48*noise);
          if(hero===2)v+=.32*Math.sin(p*.75);
        }
        if(accent)v+=hit*(.56*noise+.63*Math.sin(tau*165*t+4*edge));
        const j=loop?intro+(start+i)%cycle:start+i;
        if(j<data.length)data[j]+=(loop&&hero===5?1.34:1)*level*v*env;
      }
    }
    if(up){
      strike(0,-12,.91,.18,false,true);strike(.006,0,.76,.169,false,true);
      phrase.forEach((n,i)=>strike(i*step,n,[.36,.23,.26,.31,.22,.24][i%6],hero===5?.13:.192,true));
      // Ease into the periodic tail from the single, non-looped attack.
      for(let i=0;i<intro;i++){
        const k=Math.max(0,1-(intro-i)/(.024*sr));
        data[i]+=k*data[cycle+i];
      }
    }else{
      [12,7,0,-12].forEach((semi,i)=>strike(.014*i,semi,[.44,.48,.61,.54][i],.27+i*.024,false,true));
    }
    if(!up){
      // Short bright overtones above the instrument's own closing sweep.
      for(let i=0;i<data.length;i++){
        const t=i/sr,p=tau*base*t;
        data[i]+=(quiet?.035:.17)*Math.min(1,t/.004)*Math.exp(-t/.065)*(Math.sin(3.01*p)+.66*Math.sin(4.02*p)+.43*Math.sin(6.07*p));
      }
    }
    for(let i=0;i<data.length;i++)data[i]=.94*Math.tanh(data[i]);
    if(quiet){
      // Soften upper partials once in the cached engine voice, not every frame.
      const a=1-Math.exp(-2*Math.PI*1400/sr);
      let low=0;
      for(let i=0;i<data.length;i++){
        low+=a*(data[i]-low);
        data[i]=.18*data[i]+.82*low;
      }
      if(up){
        // Let the looping tail wrap smoothly; preserve the original timing.
        const n=Math.min(Math.round(sr*.008),cycle);
        for(let i=0;i<n;i++){
          const j=data.length-n+i,k=(i+1)/n;
          data[j]=data[j]*(1-k)+data[intro]*(k);
        }
      }
    }
    return buf;
  }
  function boostGuard(){
    if(!turbine?.loop)return;
    if(!PERF.coreSix||!GAME.on||GAME.over||document.hidden||theme()!=='gugak'||
       turbine.hero!==sel||turbine.ctx.currentTime-turbine.last>.26||!MUSIC.sfxIO()){
      fadeEngine(turbine.ctx.currentTime);prevBoost=false;
    }
  }
  function wooriContactBuffer(ctx,bank,hero,voice){
    const rate=ctx.sampleRate,pad=voice==='kid',big=voice==='large';
    const buf=ctx.createBuffer(1,Math.ceil(rate*(pad?.19:big?.83:.69)),rate),a=buf.getChannelData(0);
    const key=hero===2?'giant':'fire';
    const source=pad?null:(bank['gugak'+key+hero]??=instrument(ctx,key,hero)).getChannelData(0);
    const speed=2**(([-3,-3,-2,-5,-4,-2,-3,-2][hero]-(big?2:0))/12);
    let seed=73,air=0,sum=0,peak=0;
    for(let i=0;i<a.length;i++){
      const t=i/rate;
      if(pad){
        seed=seed*16807%2147483647;
        air+=.32*(seed/1073741824-1-air);
        a[i]=Math.min(1,t/.0006)*(Math.sin(2*Math.PI*(89*t+1.9*(1-Math.exp(-95*t))))*Math.exp(-29*t)
          +.53*Math.sin(2*Math.PI*193*t)*Math.exp(-45*t)+air*(1.8*Math.exp(-140*t)+.52*Math.exp(-46*t)));
      }else{
        const j=i*speed,k=Math.floor(j);
        a[i]=((source[k]||0)*(1-j+k)+(source[k+1]||0)*(j-k))*Math.min(1,(a.length-i)/(.035*rate));
      }
      sum+=a[i]*a[i];peak=Math.max(peak,Math.abs(a[i]));
    }
    const gain=Math.min((pad?.51:.74)/Math.max(.001,peak),Math.sqrt(rate*(pad?.00083:big?.004:.003)/Math.max(.001,sum)));
    for(let i=0;i<a.length;i++)a[i]*=gain;
    return buf;
  }
  // Match the general SoundLab's Sia parent contact (same source, pitch, envelope and level).
  function siaParentContact(ctx,bank,voice){
    const rate=ctx.sampleRate,big=voice==='large';
    const buf=ctx.createBuffer(1,Math.ceil(rate*(big?.83:.69)),rate),a=buf.getChannelData(0);
    const source=(bank.gugakgiant2??=instrument(ctx,'giant',2)).getChannelData(0);
    const speed=2**((-2-(big?2:0))/12);
    let sum=0,peak=0;
    for(let i=0;i<a.length;i++){
      const j=i*speed,k=Math.floor(j);
      a[i]=((source[k]||0)*(1-j+k)+(source[k+1]||0)*(j-k))*Math.min(1,(a.length-i)/(.035*rate));
      sum+=a[i]*a[i];peak=Math.max(peak,Math.abs(a[i]));
    }
    const gain=Math.min(.74/Math.max(.001,peak),Math.sqrt(rate*(big?.004:.003)/Math.max(.001,sum)));
    for(let i=0;i<a.length;i++)a[i]*=gain;
    return buf;
  }
  // Sia's Gugak child contact: a short, soft padded impact, cached per audio context.
  function siaSoftChildContact(ctx){
    const rate=ctx.sampleRate,duration=.14,buf=ctx.createBuffer(1,Math.ceil(rate*duration),rate);
    const a=buf.getChannelData(0);let seed=73,air=0,cloth=0,sum=0,peak=0;
    for(let i=0;i<a.length;i++){
      const t=i/rate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      air+=.24*(seed/2147483648-1-air);cloth+=.12*(air-cloth);
      const env=Math.min(1,t/.003,(duration-t)/.02);
      a[i]=env*(.62*Math.sin(2*Math.PI*118*t)*Math.exp(-45*t)+.22*Math.sin(2*Math.PI*212*t)*Math.exp(-58*t)+.64*cloth*Math.exp(-42*t)+.22*(air-cloth)*Math.exp(-85*t));
      sum+=a[i]*a[i];peak=Math.max(peak,Math.abs(a[i]));
    }
    const gain=Math.min(.21/Math.max(.001,peak),Math.sqrt(rate*.00020/Math.max(.001,sum)));
    for(let i=0;i<a.length;i++)a[i]*=gain;
    return buf;
  }
  // Woori's Ajaeng impact: low bowed body and short contact, no bright mallet ring.
  function wooriAjaengImpact(ctx,bank,voice){
    const rate=ctx.sampleRate,tau=2*Math.PI;
    const finish=voice==='finish',skill=voice==='skill'||finish,big=voice==='large';
    const duration=finish?.79:skill?.68:big?.65:.55;
    const b=ctx.createBuffer(1,Math.ceil(rate*duration),rate),a=b.getChannelData(0);
    const source=(bank.gugakfire7??=instrument(ctx,'fire',7)).getChannelData(0);
    const speed=2**((skill?-5:big?-4:-2)/12),f=finish?78:skill?83:big?88:104;
    const fastRate=1-Math.exp(-tau*820/rate),slowRate=1-Math.exp(-tau*165/rate);
    let seed=7207,grain=0,slow=0,sum=0,peak=0;
    for(let i=0;i<a.length;i++){
      const t=i/rate,j=i*speed,k=Math.floor(j);
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      grain+=fastRate*(seed/2147483648-1-grain);slow+=slowRate*(grain-slow);
      const attack=Math.min(1,t/.003),bowAttack=Math.min(1,t/.017);
      const p=tau*f*t+.09*Math.sin(tau*5.6*t),q=tau*(f*.86)*t;
      const thud=attack*Math.exp(-t/(skill?.068:.046))*
        (.75*Math.sin(q)+.47*Math.sin(2*q+.14)+.29*Math.sin(3*q+.3));
      const bow=bowAttack*Math.exp(-t/(skill?.158:.113))*
        (.50*Math.sin(p)+.48*Math.sin(2*p+.16)+.29*Math.sin(3*p+.4)+.14*Math.sin(4*p+.7));
      const scrape=(grain-slow)*bowAttack*Math.exp(-t/(skill?.093:.041));
      const old=((source[k]||0)*(1-j+k)+(source[k+1]||0)*(j-k));
      const mix=(skill?.49:.74)*old+(skill?1.05:.85)*thud+(skill?1.12:.78)*bow+
        (skill?.65:.35)*scrape;
      a[i]=Math.tanh(mix)*Math.min(1,(duration-t)/.065);
      sum+=a[i]*a[i];peak=Math.max(peak,Math.abs(a[i]));
    }
    const ceiling=finish?.76:skill?.61:big?.47:.43;
    const target=finish?.024:skill?.015:big?.009:.0075;
    const gain=Math.min(ceiling/Math.max(.001,peak),Math.sqrt(rate*target/Math.max(.001,sum)));
    for(let i=0;i<a.length;i++)a[i]*=gain;
    return b;
  }
  // Unified Gugak impact family. The four approved strike voices are unchanged.
  function gugakSkillImpact(ctx,bank,hero){
    const id='unifiedSkill'+hero;
    if(bank[id])return bank[id];
    const rate=ctx.sampleRate,tau=2*Math.PI,adjust=[0,1,2,7].includes(hero);
    const low=(bank['gugaklarge'+hero]??=instrument(ctx,'large',hero)).getChannelData(0);
    const top=(bank['gugakchild'+hero]??=instrument(ctx,'child',hero)).getChannelData(0);
    const buffer=ctx.createBuffer(1,Math.round(rate*.88),rate),out=buffer.getChannelData(0);
    const key=hero===2?'giant':'fire';
    const pluck=adjust&&(hero===0||hero===2||hero===7)?
      (bank['gugak'+key+hero]??=instrument(ctx,key,hero)).getChannelData(0):null;
    const bowed=hero===1||hero===7,f=hero===7?96:186;
    let seed=8617+hero,grain=0,wood=0,sum=0,peak=0;
    const fast=1-Math.exp(-tau*2200/rate),slow=1-Math.exp(-tau*260/rate);
    for(let i=0;i<out.length;i++){
      const t=i/rate,j=i*.65,n=Math.floor(j);
      const body=(low[n]||0)*(1-j+n)+(low[n+1]||0)*(j-n);
      let edge=top[i]||0;
      if(pluck&&!bowed){
        const u=i*(hero===2?.94:.86),k=Math.floor(u);
        edge=.85*((pluck[k]||0)*(1-u+k)+(pluck[k+1]||0)*(u-k))+.17*edge;
      }else if(bowed){
        // Friction excites a dense harmonic string, not a smooth vibrating air column.
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        grain+=fast*(seed/2147483648-1-grain);wood+=slow*(grain-wood);
        const phase=tau*f*t+.095*Math.sin(tau*6.1*t)+.024*Math.sin(tau*29*t);
        let string=0;
        for(let h=1;h<=12;h++)string+=(h%2?1:-1)*Math.sin(h*phase+.017*h*h)/Math.pow(h,.86);
        const attack=Math.min(1,t/.007),env=attack*Math.exp(-t/(hero===7?.145:.146));
        const rub=(grain-wood)*attack*Math.exp(-t/.069);
        const snap=hero===7? .68*(pluck[i]||0)*Math.exp(-t/.058):0;
        edge=env*(hero===7?.84:.73)*string+.65*rub+snap;
      }
      out[i]=Math.tanh(1.32*body+.91*edge)*Math.min(1,(out.length-i)/(.065*rate));
      sum+=out[i]*out[i];peak=Math.max(peak,Math.abs(out[i]));
    }
    if(adjust){
      const gain=Math.min(.82/Math.max(.001,peak),Math.sqrt(rate*.0404/Math.max(.001,sum)));
      for(let i=0;i<out.length;i++)out[i]*=gain;
    }
    return bank[id]=buffer;
  }
  // Sword-only variant: use Sia's approved dense geomungo contact as the body.
  // A short dry bat-like snap and a small, filtered instrument accent keep each identity.
  function batSwordHero(hero){return hero===3||hero===4||hero===6;}
  // Modest gain correction only for the three approved bat swords.
  function batSwordGain(hero){return hero===4?1.16:batSwordHero(hero)?1.09:1;}
  function gugakBatSwordImpact(ctx,bank,hero){
    const id='batSword'+hero;
    if(bank[id])return bank[id];
    const rate=ctx.sampleRate,tau=2*Math.PI;
    const reference=gugakSkillImpact(ctx,bank,2).getChannelData(0);
    const identity=gugakSkillImpact(ctx,bank,hero).getChannelData(0);
    const speed=hero===3?.93:hero===4?.98:.87;
    const accent=hero===4?.17:.13;
    const b=ctx.createBuffer(1,reference.length,rate),out=b.getChannelData(0);
    const fastRate=1-Math.exp(-tau*2350/rate),midRate=1-Math.exp(-tau*510/rate);
    const colourRate=1-Math.exp(-tau*950/rate);
    let seed=3107+hero,fast=0,mid=0,colour=0,sum=0,peak=0;
    for(let i=0;i<out.length;i++){
      const t=i/rate,j=i*speed,k=Math.floor(j),x=j-k;
      const ref=(reference[k]||0)*(1-x)+(reference[k+1]||0)*x;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      fast+=fastRate*(seed/2147483648-1-fast);mid+=midRate*(fast-mid);
      colour+=colourRate*((identity[i]||0)-colour);
      const attack=Math.min(1,t/.0015);
      const crack=attack*Math.exp(-t/.012)*(.62*(fast-mid)+.28*mid);
      const phase=tau*(182*t+.36*(1-Math.exp(-t/.013)));
      const body=attack*Math.exp(-t/.043)*(.35*Math.sin(phase)+.16*Math.sin(2.03*phase));
      out[i]=Math.tanh(1.12*ref+accent*colour*Math.exp(-t/.09)+crack+body)
        *Math.min(1,(out.length-i)/(.045*rate));
      sum+=out[i]*out[i];peak=Math.max(peak,Math.abs(out[i]));
    }
    const gain=Math.min(.82/Math.max(.001,peak),Math.sqrt(rate*.0404/Math.max(.001,sum)));
    for(let i=0;i<out.length;i++)out[i]*=gain;
    return bank[id]=b;
  }
  function gugakParentImpact(ctx,bank,hero,voice){
    const big=voice==='large',rate=ctx.sampleRate,duration=big?.48:.40;
    const source=gugakSkillImpact(ctx,bank,hero).getChannelData(0);
    const buffer=ctx.createBuffer(1,Math.ceil(rate*duration),rate),out=buffer.getChannelData(0);
    let body=0,sum=0,peak=0;
    const smooth=1-Math.exp(-2*Math.PI*1600/rate);
    for(let i=0;i<out.length;i++){
      const t=i/rate;body+=smooth*((source[i]||0)-body);
      const env=Math.min(1,t/.002,(duration-t)/.085);
      out[i]=env*(.76*body+.24*(source[i]||0))*Math.exp(-t/(big?.28:.23));
      sum+=out[i]*out[i];peak=Math.max(peak,Math.abs(out[i]));
    }
    const gain=Math.min((big?.39:.36)/Math.max(.001,peak),
      Math.sqrt(rate*(big?.010:.008)/Math.max(.001,sum)));
    for(let i=0;i<out.length;i++)out[i]*=gain;
    return buffer;
  }
  // Reuse the earlier natural wind sample as a low, speed-linked movement loop.
  const gugakMoveBanks=new WeakMap();
  let gugakMoveVoice=null;
  function gugakMoveBuffer(ctx){
    if(gugakMoveBanks.has(ctx))return gugakMoveBanks.get(ctx);
    const encoded=typeof SIA_NATURAL_PCM!=='undefined'?SIA_NATURAL_PCM.wind:GUGAK_MOVE_PCM;
    const bytes=atob(encoded),buffer=ctx.createBuffer(1,bytes.length/2,12000),a=buffer.getChannelData(0);
    for(let i=0;i<a.length;i++){const v=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8);a[i]=(v<<16>>16)/32768}
    gugakMoveBanks.set(ctx,buffer);return buffer;
  }
  function stopGugakMove(){
    if(!gugakMoveVoice)return;
    const {ctx,g,src}=gugakMoveVoice;gugakMoveVoice=null;
    const t=ctx.currentTime;g.gain.cancelScheduledValues(t);
    g.gain.setTargetAtTime(0,t,.035);try{src.stop(t+.15)}catch(_){}
  }
  function gugakMovementTick(speed,active){
    if((opt('move')&&!siaEnabled())||!active||theme()!=='gugak'||speed<1.8||(C().mute||'').includes('motion')){
      stopGugakMove();return;
    }
    const o=io();if(!o){stopGugakMove();return;}
    const ctx=o.ctx,t=ctx.currentTime;
    if(gugakMoveVoice&&gugakMoveVoice.ctx!==ctx)stopGugakMove();
    if(!gugakMoveVoice){
      if(!SFXWindow.take(ctx,null,'move'))return;
      const src=ctx.createBufferSource(),g=ctx.createGain();
      src.buffer=gugakMoveBuffer(ctx);src.loop=true;g.gain.value=0;
      src.connect(g);g.connect(bus);src.start(t);gugakMoveVoice={ctx,src,g};
    }
    const level=Math.min(.032,Math.max(0,(speed-1.8)*.0033));
    gugakMoveVoice.g.gain.setTargetAtTime(level,t,.12);
  }
  function auditionGugakMove(){
    const o=io();if(!o||!SFXWindow.take(o.ctx,null,'move'))return;
    const ctx=o.ctx,t=ctx.currentTime+.004,src=ctx.createBufferSource(),g=ctx.createGain();
    src.buffer=gugakMoveBuffer(ctx);src.loop=true;g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(.032,t+.18);g.gain.setValueAtTime(.032,t+1.45);
    g.gain.linearRampToValueAtTime(0,t+1.8);src.connect(g);g.connect(bus);
    src.start(t);src.stop(t+1.81);
  }
  function energy(o,t,key,kind=0,level=1,ally=null,pos,rangeTap=false){
    if(!SFXWindow.take(o.ctx,pos,ally===null?key:'ally')){if(key==='stop')fadeEngine(t);return false;}
    const engine=key==='start'||key==='stop', up=key==='start';
    const pitch=[294,247,330,220,370,174,196,147][kind]||294;
    const blade=key==='draw'||key==='fold'||key==='cut'||key==='cleave';
    const style=theme(), themed=!blade&&style!=='original';
    const voice=key==='spread'||key==='fire'?(kind===2?'giant':'fire'):
      key==='hit'&&(kind==='kid'||kind==='large')?kind:key==='break'&&(kind==='special'||kind==='medium'&&style==='gugak'&&!siaEnabled())?kind:key;
    const wooriBirth=style==='gugak'&&key==='child'&&ally===null&&sel===7?Math.min(2,Math.ceil((kind||3)/3)):0;
    if(style==='gugak'&&['child','hit','kid','large'].includes(voice))kind=ally??sel;
    const araFire=style==='gugak'&&key==='fire'&&kind===0&&!siaEnabled();
    const gugakContact=style==='gugak'&&key==='hit';
    const matBreak=style==='gugak'&&key==='break'&&!siaEnabled();
    const contactHero=kind>=0&&kind<8?kind:0;
    const wooriContact=style==='gugak'&&key==='hit'&&ally===null&&kind===7;
    const siaPad=style==='gugak'&&key==='hit'&&voice==='kid'&&ally===null&&kind===2;
    const siaParent=style==='gugak'&&key==='hit'&&voice!=='kid'&&ally===null&&kind===2;
    const finish=style==='gugak'&&key==='cleave';
    const swordFinish=finish&&batSwordHero(kind)&&typeof skillOf==='function'&&skillOf()==='sword'&&!siaEnabled();
    const musical=engine&&style==='gugak',hero=musical?sel:0;
    const quietEngine=musical&&!siaEnabled();
    const id=araFire?'gugakAraSoftFire':swordFinish?'batSword'+kind:matBreak?(voice==='special'?'gugakHeavyBagBreak':'gugakMatBreak'):gugakContact?(voice==='kid'?'unifiedPad':'unifiedParent'+contactHero+voice):wooriContact?'wooriContact'+voice:wooriBirth?'wooriBirth'+wooriBirth:siaPad?'siaSoftKid':siaParent?'siaParent'+voice:finish?'finish'+kind:musical?(quietEngine?'quietBoost':'boost')+key+hero:themed?style+voice+(voice==='fire'||voice==='giant'||style==='gugak'&&['child','hit','kid','large'].includes(voice)?kind:''):key+(blade||key==='fire'?kind:'');
    const ctx=o.ctx, rate=ctx.sampleRate;
    if(!powers.has(ctx)) powers.set(ctx,{});
    const bank=powers.get(ctx);
    if(araFire&&!bank[id])bank[id]=gugakAraSoftFire(ctx);
    if(matBreak&&!bank[id])bank[id]=voice==='special'?gugakHeavyBagBreak(ctx):gugakMatBreak(ctx);
    if(gugakContact&&!bank[id])bank[id]=voice==='kid'?siaSoftChildContact(ctx):gugakParentImpact(ctx,bank,contactHero,voice);
    if(wooriContact&&!bank[id])bank[id]=voice==='kid'?wooriContactBuffer(ctx,bank,kind,voice):wooriAjaengImpact(ctx,bank,voice);
    if(wooriBirth&&!bank[id])bank[id]=wooriBirthBuffer(ctx,bank,kind,wooriBirth);
    if(siaPad&&!bank[id])bank[id]=siaSoftChildContact(ctx);
    if(siaParent&&!bank[id])bank[id]=siaParentContact(ctx,bank,voice);
    if(swordFinish&&!bank[id])bank[id]=gugakBatSwordImpact(ctx,bank,kind);
    if(finish&&[0,1,2,7].includes(kind)&&!bank[id])bank[id]=gugakSkillImpact(ctx,bank,kind);
    if(finish&&!bank[id]){
      // A single cached voice blends the existing rock body and the hero's ringing contact.
      const body=bank['gugaklarge'+kind]??=instrument(ctx,'large',kind);
      const bright=kind===4?'yangEdge':'ajaengHit';
      const ring=bank[bright]??=instrument(ctx,bright,kind);
      const buf=ctx.createBuffer(1,Math.round(rate*1.08),rate);
      const a=buf.getChannelData(0),low=body.getChannelData(0),high=ring.getChannelData(0);
      const speed=({1:.94,2:1.08,4:1,7:.84})[kind]||1;
      for(let i=0;i<a.length;i++){
        const j=Math.max(0,i-rate*.014)*speed,n=Math.floor(j);
        const tail=(high[n]||0)*(1-j+n)+(high[n+1]||0)*(j-n);
        const u=kind===7?i*.51:i,k=Math.floor(u);
        const bass=(low[k]||0)*(1-u+k)+(low[k+1]||0)*(u-k);
        const bodyGain=kind===7?1.46+1.4*i/a.length:1.16;
        a[i]=Math.tanh(bodyGain*bass+(kind===4?1.4:1.03)*tail)*Math.min(1,(a.length-i)/(.05*rate));
      }
      bank[id]=buf;
    }
    if(musical&&!bank[id])bank[id]=boostPhrase(ctx,hero,up,quietEngine);
    if(themed&&!bank[id]){
      bank[id]=style==='gugak'?instrument(ctx,voice,kind):themeBuffer(ctx,style,voice,kind);
    }
    if(!bank[id]){
      const wide=key==='spread', broken=key==='break', contact=broken||key==='hit';
      const duration=key==='draw'?(kind===2?.43:.26):key==='fold'?.44:blade?(key==='cleave'?.51:.2):engine?(up?.68:.36):broken?.39:contact?.15:wide?.205:.145;
      const buf=ctx.createBuffer(1,Math.ceil(rate*duration),rate);
      const data=buf.getChannelData(0);
      let seed=875,air=0,slow=0;
      const tau=2*Math.PI;
      for(let i=0;i<data.length;i++){
        const s=i/rate;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        air+=.54*(seed/2147483648-1-air);slow+=.24*(air-slow);
        const snap=air-slow;
        function ring(delay,f,start,glide,decay,attack=.001){
          const u=s-delay;
          if(u<=0)return 0;
          return Math.min(1,u/attack)*Math.exp(-u/decay)*Math.sin(tau*(f*u+(start-f)*glide*(1-Math.exp(-u/glide))));
        }
        let v=0;
        if(blade){
          const scale=kind===7?.68:kind===1?1.08:kind===4?.84:1;
          if(key==='draw'||key==='fold'){
            const open=key==='draw', heavy=kind===4||kind===7;
            const soft=open&&!heavy, p=kind===7?147:kind===1?202:heavy?184:soft?181:253;
            const u=open?s:duration-s;
            const phase=soft?tau*p*(1.24*u-.043*(1-Math.exp(-u/.098))):tau*p*(1.45*u-.059*(1-Math.exp(-u/.055)));
            const env=soft?Math.min(1,s/.026,(duration-s)/.15):Math.min(1,s/.014,(duration-s)/.05);
            const body=.31*Math.sin(phase)+.13*Math.sin(2*phase+.27)
              +(heavy?.19*Math.sin(.75*phase):.08*Math.sin(3*phase));
            v=env*body*(open?.95:.72);
            if(soft)v+=.14*ring(0,p,328,.018,.066); else if(open)v+=.21*ring(0,p,540,.009,.039);
          }else{
            // 방전 순간과 잔류하는 에너지
            const flicker=.55+.45*Math.sin(tau*53*s);
            v=.49*ring(0,174*scale,640,.005,.049)
              +.25*ring(.002,378*scale,862,.01,.044)
              +.19*flicker*ring(.004,672*scale,1180,.015,.054)
              +.94*snap*flicker*Math.exp(-s/.028)
              +.16*ring(.016,210*scale,330,.026,.055);
            if(key==='cleave'){
              v+=.43*ring(.031,102,235,.017,.119,.006)
                +.21*ring(.047,294*scale,630,.035,.132,.008)
                +.12*ring(.068,440*scale,920,.036,.102,.01);
            }
          }
          if(kind===1)v+=.13*ring(.016,392,480,.025,.067,.01);
          if(kind===7)v+=.32*ring(.006,108,245,.012,.076,.003);
          if(kind===4)v+=.14*ring(.012,139,205,.029,.075,.014);
        }else if(engine){
          // 기운을 모아 한 번 더 밀어내는 두 박자. 종료 때는 짧게 가라앉는다.
          if(up){
            v=.56*ring(0,147,321,.012,.057,.004)
              +.24*ring(.008,220,168,.025,.066,.011)
              +.53*ring(.065,294,149,.078,.148,.034)
              +.19*ring(.075,441,224,.078,.124,.041)
              +.24*slow*Math.exp(-s/.039);
          }else{
            v=.42*ring(0,147,294,.054,.078,.009)
              +.17*ring(.01,220,441,.054,.061,.014);
          }
        }else if(!contact){
          const p=wide?174:pitch;
          v=.56*ring(0,p,p*1.85,.008,.033,.002)
            +.17*ring(.003,p*1.5,p*.94,.014,.034,.006)
            +slow*(wide?.85:.45)*Math.exp(-s/.017);
          if(wide) for(let j=0;j<3;j++)
            v+=.24*ring(.005+j*.008,[220,294,349][j],490+j*52,.01,.038);
          if(kind===3||kind===4) v+=.13*ring(.014,p*1.25,p*.8,.017,.032);
        }else{
          v=.7*ring(0,broken?92:165,470,.004,.033)
            +.36*ring(0,610,990,.003,.014)
            +.21*ring(.003,1175,1220,.004,.026)
            +1.2*snap*Math.exp(-s/.009);
          if(broken){
            v+=.48*ring(.017,83,175,.023,.078,.004);
            for(const [delay,f] of [[.019,880],[.035,1760],[.052,1320],[.085,2349],[.126,1175]]){
              if(s>delay) v+=.15*ring(delay,f,f*1.04,.004,.048)+.54*snap*Math.exp(-(s-delay)/.008);
            }
          }
        }
        data[i]=(key==='fold' ? 1.02 : key==='cleave' ? .93 : engine ? 1.779 : broken ? .82 : contact ? .74 : .76)*Math.min(1,s/.00055,(duration-s)/.009)*Math.tanh(v);
      }
      bank[id]=buf;
    }
    const src=ctx.createBufferSource(); src.buffer=bank[id];
    if(rangeTap)src.playbackRate.value=1.20;
    if(matBreak&&voice==='medium')src.playbackRate.value=.90;
    // Shorter, darker ally contact, including mirror matches.
    if(ally!==null&&key==='hit'){
      src.playbackRate.value=.81;
      level*=1.1;
    }
    // Keep original reference levels. PHYSFX values now drive the core mixer too.
    const cfg=C();
    level*=key==='hurt'||key==='earth'?cfg.hurt/.777:key==='empty'?cfg.walnut/.86:engine?cfg.boost/.35:blade?1:key==='break'?cfg.kill/.6:key==='hit'?cfg.imp/.7:cfg.launch/.35;
    level*=SFXWindow.gain(pos);
    if(finish)level*=(kind===4&&!swordFinish?1.94:1.38)*cfg.imp/.7*(swordFinish?batSwordGain(kind):1);
    else if(key==='hit'||key==='break')level*=ally===null?(voice==='kid'?2.4:1.65):1;
    else if(key==='fire'||key==='spread')level*=.63*(style==='gugak'&&key==='fire'&&ally===null&&kind===sel ? (kind===2 ? .5 : kind===7 ? .75 : 1) : 1);

    if(araFire)level*=.50;
    if(key==='empty')level*=.52;
    if(engine)level*=up?.82:.42;
    if(quietEngine)level*=up?[.66,.66,.40,.59,.61,.68,.67,.48][hero]:.65;
    if(key==='child')level*=.72;
    // Gugak A contact-priority mix. Preserve all waveform caches and other palettes.
    const contactMix=style==='gugak'&&!siaEnabled();
    if(contactMix){
      if(engine)level*=.70;
      else if(key==='hit')level*=voice==='kid'?1.08:1.12;
      else if(key==='break')level*=voice==='special'?1.04:voice==='medium'?1.34:1.12;
      else if(key==='cut'||key==='cleave')level*=1.08;
    }
    const out=(key==='fire'||key==='spread')?shotOutput(ctx):bus;
    if(engine){
      if(up&&!quietEngine){
        const gain=shotOutput(ctx).gain;
        gain.cancelScheduledValues(t);
        gain.setTargetAtTime(.56,t,.005);
        gain.setValueAtTime(.56,t+.14);
        gain.linearRampToValueAtTime(1,t+.32);
      }
      fadeEngine(t);
      const g=ctx.createGain(); g.gain.value=level; src.connect(g); g.connect(bus);
      if(musical&&up){
        g.gain.setValueAtTime(level,t+boostIntro*.8);g.gain.linearRampToValueAtTime(level*.52*(contactMix?.60/.70:1)*(quietEngine?.78:1),t+boostIntro+.09);
        src.loop=true;src.loopStart=Math.round(boostIntro*rate)/rate;src.loopEnd=src.buffer.duration;
      }
      turbine={src,g,ctx,hero,loop:musical&&up,last:t}; src.onended=()=>{if(turbine?.src===src)turbine=null;};
    }else if(level===1) src.connect(out);
    else { const g=ctx.createGain(); g.gain.value=level;
      if(ally!==null&&key==='hit'){
        g.gain.setValueAtTime(level,t);
        g.gain.linearRampToValueAtTime(0,t+.155);
        src.connect(g);g.connect(out);
      }else{src.connect(g);g.connect(out);}
    }

    src.start(t);return true;
  }
  let dry=false,prevBoost=false;
  function bladeEdge(open){
    if(!audioActive())return;
    stopTurn();
    if(!PERF.coreSix||!PERF.bladeSound||!GAME.on||GAME.over||!cycleStrike())return;
    if(siaEnabled()||theme()==='gugak')return variation(open?'create':'dismiss',typeof skillOf==='function'?skillOf():'sword',null,true);
    const o=io();
    if(o)energy(o,o.ctx.currentTime+(open?.003:.075),open?'draw':'fold',sel);
  }
  function allyCue(unit,key,kind,pos){
    if(opt('ally')&&(key==='fire'||key==='spread'))return;
    if(!audioActive())return;
    if(!PERF.allySound||!unit||typeof PL==='undefined'||!unit.position||!GAME.on||GAME.over)return;
    const p=pos||unit.position;
    if(!SFXWindow.near(p))return;
    const o=io();
    if(!o||!gapOk('ally',.15))return;
    const hero=unit.soundHero??(typeof AI!=='undefined'?AI.find(a=>a.o===unit)?.t:undefined);
    energy(o,o.ctx.currentTime+.004,key,kind,key==='hit'?.93:.43,hero??-1,p);
  }
  // A single cached source for each gesture, regardless of pellet count.
  const gestureBanks=new WeakMap();
  let orbit=null;
  // Short, reusable gestures. The game and lab share these exact sample buffers.
  const traditional=new WeakMap();
  function tradBuffer(ctx,key){
    if(!traditional.has(ctx))traditional.set(ctx,{});
    const bank=traditional.get(ctx);
    if(bank[key])return bank[key];
    const duration={magGather:.58,magOrbit:2,taeulMain:.62,magString:.62,plant:.42,roll:.112,tail:.28,flight:.103}[key];
    const sr=ctx.sampleRate,b=ctx.createBuffer(1,Math.round(sr*duration),sr);
    const a=b.getChannelData(0),tau=2*Math.PI;
    let seed=1427,air=0;
    for(let i=0;i<a.length;i++){
      const t=i/sr;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      air+=.32*(seed/2147483648-1-air);
      const note=(hz,attack,decay,start=0,bend=0)=>{
        const u=t-start;if(u<=0)return 0;
        return Math.min(1,u/attack)*Math.exp(-u/decay)*Math.sin(tau*(hz*u+bend*(1-Math.exp(-u/.023))));
      };
      let v=0;
      if(key==='magGather'){
        const bell=.36*note(1318,.002,.156)+.17*note(2011,.002,.104)+.12*note(2639,.002,.08)+.13*note(1760,.003,.11,.032);
        const u=Math.max(0,t-.045),env=Math.sin(Math.PI*u/(duration-.045))**2;
        const p=tau*(392*u-2.8*(1-Math.exp(-u/.083)));
        v=bell+env*(.43*Math.sin(p)+.06*Math.sin(2*p)+.084*air);
      }else if(key==='magOrbit'){
        // Seamless two-second conch. Carry its low G on small speakers with harmonics.
        const u=tau*i/a.length,p=294*u+.11*Math.sin(2*u);
        const swell=.70+.155*Math.cos(5*u)+.055*Math.sin(u);
        v=swell*(Math.sin(p)+.58*Math.sin(2*p+.19)+.29*Math.sin(3*p+.37)+.12*Math.sin(4*p)+.21*Math.sin(147*u));
        a[i]=1.07*Math.tanh(v);continue;
      }else if(key==='taeulMain'||key==='magString'){
        // Low plucked string, a short bamboo pick and the wood resonating after release.
        const string=.68*note(110,.002,.18,0,.81)+.54*note(220.6,.001,.115,0,1.35)
          +.45*note(332,.001,.094,0,1.86)+.32*note(557,.001,.051,0,2.2)
          +.22*note(784,.001,.026)+.18*note(1240,.001,.016)+.69*air*Math.exp(-t/.009);
        const body=.28*note(165,.012,.136,.009,.15)+.17*note(111,.011,.15,.031);
        const drum=1.08*note(82,.003,.15,.026,1.12)+.46*note(134,.004,.101,.026,.68)
          +.31*note(207,.002,.05,.026,.47);
        v=key==='taeulMain'?string+body+drum:drum+body+.64*note(218,.002,.16)+.27*note(522,.002,.083)+.56*air*Math.exp(-t/.023);
      }else if(key==='roll'){
        const p=tau*(493*t-210*t*t+.038*Math.sin(2*Math.PI*18*t));
        const env=Math.sin(Math.PI*t/duration)**.78*(.88+.12*Math.cos(tau*18*t));
        v=env*(.32*Math.sin(p)+.054*Math.sin(2*p)+.015*air);
      }else if(key==='flight'){
        v=.31*note(1175,.007,.039,0,-.64)+.04*note(2350,.006,.026);
      }else if(key==='tail'){
        v=.32*note(523,.036,.105,0,1.13)+.094*note(1046,.032,.078)+.028*air*Math.sin(Math.PI*t/duration);
      }else if(key==='plant'){
        v=.59*note(196,.009,.099,0,.8)+.41*note(392,.029,.118,.017)+.32*note(587,.039,.115,.048)+.19*note(784,.022,.082,.073);
      }
      a[i]=Math.tanh(v)*Math.min(1,t/.001,(duration-t)/.021);
    }
    // Match the two audition levels over the full decay.
    if(key==='taeulMain'||key==='magString'){
      const rms=Math.sqrt(a.reduce((sum,x)=>sum+x*x,0)/a.length);
      const gain=Math.min(.23/rms,.99/a.reduce((peak,x)=>Math.max(peak,Math.abs(x)),0));
      for(let i=0;i<a.length;i++)a[i]*=gain;
    }
    return bank[key]=b;
  }
  function ornament(key,t,level){
    if(!level||theme()!=='gugak'||!gapOk(key,key==='plant'?.14:key==='roll'?.23:.195))return;
    const ctx=ctxRef,src=ctx.createBufferSource(),g=ctx.createGain();
    src.buffer=tradBuffer(ctx,key);g.gain.value=level*.42;
    if(key==='roll')src.playbackRate.value=C().splitHz/1150;
    src.connect(g);g.connect(bus);src.start(t);
  }
  function gestureBuffer(ctx,key){
    if(key!=='walnut'&&theme()==='gugak')return tradBuffer(ctx,key==='magLaunch'?'magString':key);
    if(!gestureBanks.has(ctx))gestureBanks.set(ctx,{});
    const bank=gestureBanks.get(ctx);
    if(bank[key])return bank[key];
    const duration={walnut:.265,magGather:.235,magOrbit:1,magLaunch:.31}[key];
    const rate=ctx.sampleRate,b=ctx.createBuffer(1,Math.round(rate*duration),rate);
    const a=b.getChannelData(0),tau=2*Math.PI;
    if(key==='magOrbit'){
      for(let i=0;i<a.length;i++){
        const u=tau*i/a.length, pulse=4*u+.46*Math.sin(u);
        a[i]=(.32+.16*Math.cos(pulse))*Math.sin(220*u+.83*Math.sin(pulse))
          +.19*Math.sin(330*u+1.17*Math.cos(3*u))+.08*Math.sin(440*u+.46*Math.cos(5*u));
      }
    }else{
      let seed=329;
      const tap=(start,dur,f0,f1,amp,air,attack)=>{
        let phase=0,wood=0;
        for(let i=0;i<dur*rate;i++){
          const u=i/(dur*rate), j=i+Math.round(start*rate);
          if(j>=a.length)break;
          phase+=tau*(f0+(f1-f0)*u)/rate;
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          wood+=.46*((seed/2147483648-1)-wood);
          const env=Math.min(1,i/(rate*attack))*Math.exp(-5*u)*(1-u);
          a[j]+=amp*env*(Math.sin(phase)+.38*Math.sin(phase*1.62)+air*wood*Math.exp(-17*u));
        }
      };
      if(key==='walnut'){
        // Two changes of direction and a short settling bounce in a hollow shell.
        for(const [s,f,v] of [[0,545,.54],[.025,722,.21],[.082,463,.64],[.12,620,.32],[.144,763,.19],[.183,514,.16]]){
          tap(s,.049,f,f*.95,v,1.2,.00065);
          tap(s,.027,1250+f*.41,1180,v*.39,.62,.00036);
          tap(s,.079,342,330,v*.4,0,.001);
        }
      }else if(key==='magGather'){
        for(let j=0;j<3;j++)tap(j*.033,.16,238+j*104,720+j*133,.37,.08,.018);
        tap(.108,.12,650,665,.17,0,.004);
      }else{
        tap(0,.21,356,97,.62,.68,.002);
        for(let j=0;j<5;j++)tap(.008+j*.019,.17,790-j*99,270,.24,.54,.005);
      }
      for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]);
    }
    return bank[key]=b;
  }
  function stopOrbit(){
    if(!orbit)return;
    const {ctx,src,g}=orbit; orbit=null;
    const t=ctx.currentTime;
    if(ctx.state==='running'){
      g.gain.setTargetAtTime(0,t,.019);src.stop(t+.095);
    }else src.stop();
  }
  function magnetSound(key,fill=1){
    if(!audioActive())return;
    if(key==='magLaunch')stopOrbit();
    if(key==='magOrbit'&&fill<=0){stopOrbit();return;}
    if(!PERF.coreSix||!GAME.on||GAME.over||document.hidden)return;
    const o=io();if(!o)return;
    const ctx=o.ctx,t=ctx.currentTime;
    if(key==='magOrbit'){
      const shell=theme()==='gugak';
      if(orbit&&(orbit.ctx!==ctx||orbit.shell!==shell))stopOrbit();
      if(!orbit){
      if(!SFXWindow.take(ctx,null,'move'))return;
        const src=ctx.createBufferSource(),g=ctx.createGain();
        src.buffer=gestureBuffer(ctx,key);src.loop=true;g.gain.value=0;
        src.connect(g);g.connect(bus);src.start(t);orbit={src,g,ctx,shell,fill:-1};
      }
      if(fill!==orbit.fill){
        orbit.fill=fill;
        orbit.g.gain.setTargetAtTime(C().magOrbit*.42*(shell?1.25*(.53+.47*fill):.42+.58*fill),t,.067);
        orbit.src.playbackRate.setTargetAtTime(shell?.958+.056*fill:.78+.4*fill,t,.095);
      }
      return;
    }
    if(key==='magGather'&&!gapOk(key,theme()==='gugak'?.36:.19))return;
    if(!SFXWindow.take(ctx,null,key==='walnut'?'empty':key))return;
    const src=ctx.createBufferSource(),g=ctx.createGain();
    src.buffer=gestureBuffer(ctx,key);g.gain.value=C()[key]*(key==='magLaunch'?.72:.42);
    src.connect(g);g.connect(bus);src.start(t+.004);
  }
  function orbitGuard(){
    if(orbit&&(!PERF.coreSix||!GAME.on||GAME.over||sel!==6||document.hidden||!MUSIC.sfxIO()))stopOrbit();
  }

  // Reuse the attack, child chime and steady part of the hero's booster.
  const skillRate={sword:1.16,shield:.78,escort:1.34,turret:.94};
  function variation(action,skill='',pos,melee=false){
    if(!audioActive())return;
    if(siaEnabled()&&skill==='sword'&&['create','strike','dismiss'].includes(action)){
      if(PERF.bladeSound)siaNatural.cue(action==='create'?'create':'skill',pos);
      return;
    }
    if(!PERF.coreSix||!GAME.on||GAME.over||document.hidden||theme()!=='gugak'||!SFXWindow.near(pos))return;
    const o=io();if(!o)return;
    const ctx=o.ctx,hero=sel;
    const weapon=skill==='sword'||skill==='shield';
    if(action==='dismiss'&&!siaEnabled())return;
    if(action==='bounce'&&!siaEnabled()){coreCue('hit','kid',pos);return;}
    const draw=weapon&&action==='create',burst=action==='dismiss';
    const edge=draw&&hero===4;
    const ringDraw=draw&&hero===1;
    const ring=hero===1&&skill==='shield'&&action==='strike';
    const sia=hero===2&&skill==='sword'&&action==='strike';
    const ajaeng=hero===7&&action==='strike';

    const shape=action==='strike'?['child',1.12,.16,.82]:burst?['burst',1,.73,1]:edge?['edge',1,.96,1.16]:
      ajaeng?['ajaengHit',1,.76,1.15]:sia?['hit',1.06,.35,1.12]:
      ring?['hit',1.08,.26,.94]:{
      create:['fire',.86,.34,.82],strike:['child',1.12,.16,.82],
      bounce:['child',.69,.078,.44],fuelFull:['hold',1.69,.36,.54],ammoFull:['fire',1.82,.32,.49]
    }[action];
    if(!shape||!gapOk(action+skill,.095)||!SFXWindow.take(ctx,pos,burst?'fire':action))return;
    const [part,pitch,len,amp]=shape,t=ctx.currentTime+(burst?.049:.004);
    if(!powers.has(ctx))powers.set(ctx,{});
    const bank=powers.get(ctx),src=ctx.createBufferSource(),g=ctx.createGain();
    const hold=part==='hold',child=part==='child';
    const id=ajaeng?'ajaengHit':edge?'yangEdge':part==='hit'?'bladeContact'+hero:hold?'booststart'+hero:child?'gugakchild'+hero:'gugak'+(hero===2?'giant':'fire')+hero;
    const base=action==='strike'?null:bank[id]??=(edge||part==='hit'?instrument(ctx,edge?'yangEdge':part==='hit'?'bladeContact':part,hero):hold?boostPhrase(ctx,hero,true):instrument(ctx,child?'child':hero===2?'giant':'fire',hero));
    const impact=action==='strike';
    if(burst){
      // One cached shatter per instrument. The game already fires the fragments.
      const name='shatter'+hero;
      if(!bank[name]){
        const hz=ctx.sampleRate,b=ctx.createBuffer(1,Math.round(.73*hz),hz),out=b.getChannelData(0);
        const body=base.getChannelData(0);
        const edgeKey=hero===4?'yangEdge':hero===7?'ajaengHit':'bladeContact';
        const shards=(bank[edgeKey+(edgeKey==='bladeContact'?hero:'')]??=instrument(ctx,edgeKey,hero)).getChannelData(0);
        const snap=(bank['gugakbreak'+hero]??=instrument(ctx,'break',hero)).getChannelData(0);
        const stretch=[.94,.83,.78,1.06,1,.88,.79,.71][hero];
        const at=(a,u)=>{const j=Math.floor(u);return (a[j]||0)*(1+j-u)+(a[j+1]||0)*(u-j)};
        for(let i=0;i<out.length;i++){
          const s=i/hz;
          const scatter=.53*at(shards,(i-.036*hz)*stretch)+.28*at(shards,(i-.082*hz)*1.19)+.15*at(shards,(i-.134*hz)*1.48);
          out[i]=Math.tanh(1.1*at(body,i*.86)+.49*at(snap,i*1.24)*Math.max(0,1-s/.17)+scatter)*Math.min(1,(.73-s)/.09);
        }
        bank[name]=b;
      }
      src.buffer=bank[name];
    }else if(impact){
      src.buffer=skill==='sword'&&batSwordHero(hero)&&!siaEnabled()?gugakBatSwordImpact(ctx,bank,hero):gugakSkillImpact(ctx,bank,hero);
    }else if(draw){
      // Bowed friction rises before the existing yanggeum tail. Skip its percussive attack.
      const slideId='sheathSlide'+hero;
      if(!bank[slideId]){
        const hz=ctx.sampleRate,slide=ctx.createBuffer(1,Math.round(.86*hz),hz);
        const out=slide.getChannelData(0),grain=noise(ctx).getChannelData(0),ring=base.getChannelData(0);
        let slow=0,fast=0;
        for(let i=0;i<out.length;i++){
          const s=i/hz,x=Math.min(1,s/.32);
          slow+=(grain[i]-slow)*(1-Math.exp(-6.28*(650+1450*x)/hz));
          fast+=(grain[i]-fast)*(1-Math.exp(-6.28*(1400+2450*x)/hz));
          const rub=Math.sin(Math.PI*Math.min(1,s/.345));
          const j=i-Math.round((edge?.21:.115)*hz),fade=Math.min(1,Math.max(0,j/((edge?.10:.043)*hz)));
          out[i]=(.54*rub*(fast-slow)+(edge?.82:1.36)*fade*(ring[Math.floor(j*(edge?1:.74))+Math.round((edge?.047:.009)*hz)]||0))*Math.min(1,(out.length-i)/(.12*hz));
        }
        bank[slideId]=slide;
      }
      src.buffer=bank[slideId];
    }else src.buffer=base;
    const rate=burst?1:draw?(ringDraw?1.08:1):(impact?1:pitch)*(skillRate[skill]||1),offset=hold?boostIntro:0;
    const support=impact&&skill==='escort';
    const dur=Math.min(draw?.86:support?.36:impact?.88:len,(src.buffer.duration-offset)/rate);
    src.playbackRate.setValueAtTime(rate,t);
    // Keep skill auditions separate from weapon contact and handling.
    const handling=draw;
    const weight=burst?(hero===6?.79:.68):support?(hero===0?1:hero===2&&!siaEnabled()?.80:.62):handling?(edge?.65:.9):!impact?.42:1;
    const level=SFXWindow.gain(pos)*amp*weight*(impact?1.55:1)*(child||action==='strike'?C().imp/.7:hold?C().boost/.35:C().launch/.35)*(impact&&!siaEnabled()?1.08:1)*(impact&&skill==='sword'&&!siaEnabled()?batSwordGain(hero):1);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+(ringDraw?.075:handling?.032:.004));
    if(draw||burst||impact)g.gain.setValueAtTime(level,t+dur*(support?.21:.48));
    g.gain.linearRampToValueAtTime(0,t+dur);src.connect(g);g.connect(bus);
    src.start(t,offset);src.stop(t+dur);
  }
  let chargeState=null;
  function chargeSounds(){
    if(!audioActive())return;
    if(!GAME.on||GAME.over||typeof player==='undefined'||theme()!=='gugak'){chargeState=null;return;}
    const full=[fuel>=.999,tankOf(player).p>=tankMax(player)*.999];
    if(chargeState)full.forEach((ok,i)=>{if(ok&&!chargeState[i])variation(i?'ammoFull':'fuelFull')});
    chargeState=full;
  }
  function instrument(ctx,voice,hero){
    if(voice==='giant'&&hero===2)return tradBuffer(ctx,'taeulMain');
    return themeBuffer(ctx,'gugak',voice,hero);
  }
  // Split rocks inherit kind='normal'; use actual size before the spawn kind.
  function meteorBreakTier(m){
    if(m.mx||m.r>=3)return 'special';
    if(Number.isFinite(m.size))return m.size>=40?'special':m.size>=30?'medium':0;
    if(m.kind==='large'||m.kind==='heavy')return 'special';
    if(m.kind==='normal'||(!m.kind&&m.r>=1.5))return 'medium';
    return 0;
  }
  let rangeBatch=null;
  function collectRangeTap(pos){
    if(!rangeBatch){
      rangeBatch={pos:{x:pos.x,z:pos.z}};
      const batch=rangeBatch;
      queueMicrotask(()=>{
        if(rangeBatch!==batch)return;
        rangeBatch=null;
        if(audioActive()&&PERF.coreSix&&GAME.on&&!GAME.over&&sel===3&&theme()==='gugak')
          coreCue('rangeTick',0,batch.pos);
      });
    }else if(SFXWindow.gain(pos)>SFXWindow.gain(rangeBatch.pos)){
      rangeBatch.pos={x:pos.x,z:pos.z};
    }
  }
  function coreCue(key,kind=0,pos){
    if(!audioActive())return;
    if(!SFXWindow.near(pos))return;
    if(siaEnabled()){
      if(key==='fire'||key==='spread'){siaNatural.cue('fire',pos);return;}
      if(key==='child'){siaNatural.cue('birth',pos);return;}
      if(key==='hit'){siaNatural.cue(kind==='kid'?'rain':'hit',pos);return;}
      if(key==='cut'||key==='cleave'){siaNatural.cue('skill',pos);return;}
      if(key==='roll'||key==='flight'||key==='tail')return;
      if(key==='start'){siaNatural.start(pos);return;}
      if(key==='stop')siaNatural.stop(); // legacy closing cue remains exactly as before
    }
    if(key==='child'&&sel===7&&theme()==='gugak'){collectWooriBirth(kind,pos);return;}
    if(key==='child'||key==='earth'){
      if(!accent(key,pos))return;
      if(key==='child'&&theme()==='gugak'&&io())ornament('flight',ctxRef.currentTime+.014,C().launch*.76*SFXWindow.gain(pos));
      return;
    }
    const o=io(); if(!o) return;
    const t=o.ctx.currentTime+.004;
    if(['plant','roll','flight','tail'].includes(key)&&theme()!=='gugak')return;
    if(['cardPick','cardUse','plant','roll','flight','tail'].includes(key)||theme()==='original'&&(key==='hurt'||key==='empty'&&!C().emptyWood)){
      if(!SFXWindow.take(o.ctx,pos,key))return;
    }
    const play=(a,b,len,level,attack=.002)=>sine(o,bus,t,a,b,len,level,attack);
    switch(key){
      case 'plant':ornament(key,t,.7);break;
      case 'roll':ornament(key,t,C().split*SFXWindow.gain(pos));break;
      case 'flight':ornament(key,t,C().launch*.76);break;
      case 'tail':ornament(key,t,C().launch*.85);break;
      case 'rangeTick':
        if(theme()!=='gugak'||siaEnabled())break;
        if(o.ctx.currentTime-Math.max(last.break??-Infinity,last.bigBreak??-Infinity)<.15)break;
        if(gapOk('rangeTick',.24)&&gapOk('hit',.18))energy(o,t,'hit','kid',.70,null,pos,true);
        break;
      case 'hit': if(gapOk(key,.18)) energy(o,t,key,kind,1,null,pos); break;
      case 'cut': case 'cleave': if(gapOk(key,.12)) energy(o,t,key,sel,1,null,pos); break;
      case 'cardPick': play(523,587,.135,.12);sine(o,bus,t+.047,784,784,.21,.067);break;
      case 'cardUse': play(330,392,.18,.114);sine(o,bus,t+.042,494,494,.25,.088);sine(o,bus,t+.085,659,660,.37,.076);break;
      case 'hurt': if(theme()!=='original'){energy(o,t,key);break;} play(245,65,.34,C().hurt); break;
      case 'break':
        if(theme()==='gugak'&&!siaEnabled()&&kind==='special'){
          // Large destruction is audible even if a small rock broke just before.
          if(gapOk('bigBreak',.28)){last.break=o.ctx.currentTime;energy(o,t,key,kind,1,null,pos);}
        }else if(gapOk(key,.23))energy(o,t,key,kind,1,null,pos);
        break;
      case 'spread': case 'fire': if(gapOk(key,.24)){if(energy(o,t,key,kind)&&!(theme()==='gugak'&&key==='fire'&&kind===0&&!siaEnabled()))ornament('tail',t+.041,C().launch*.85*(theme()==='gugak'&&key==='fire'&&kind===sel ? (kind===2 ? .5 : kind===7 ? .75 : 1) : 1));} break;
      case 'empty':
        if(theme()!=='original'){energy(o,t,key);break;}
        if(C().emptyWood){magnetSound('walnut');break;}
        play(1620,1250,.025,.16);
        sine(o,bus,t+.041,950,880,.032,.13);
        break;
      case 'start': case 'stop': energy(o,t,key); break;
    }
  }
  function ammoCheck(){
    if(!audioActive())return;
    if(!PERF.coreSix||!GAME.on||GAME.over||RLM!=='tank') return;
    const need=cost(MAINVOL,sel), left=tankOf(player).p;
    if(left>=need) dry=false;
    else if(!dry){ dry=true; coreCue('empty'); }
  }
  function boostChange(active,side=false){
    if(!audioActive())return;
    if(!PERF.coreSix||!GAME.on||GAME.over||document.hidden)return;
    active=active||(side&&(siaEnabled()||theme()==='gugak'));
    if(active===prevBoost){
      if(active&&turbine?.loop)turbine.last=turbine.ctx.currentTime;
      return;
    }
    prevBoost=active;coreCue(active?'start':'stop');
  }
  function resetCore(){ stopGugakMove();rangeBatch=null;wooriBirths=null; siaNatural.reset(); SFXWindow.reset(); chargeState=null; stopWind(flute);flute=null;stopOrbit(); stopTurn(); spinStop();
    if(turbine) fadeEngine(ctxRef.currentTime);
    dry=false; prevBoost=false; cand.launch=cand.imp=cand.kill=null; splitM.clear();voices=[];
    if(boostV&&ctxRef){
      const {h,h2,hg}=boostV, t=ctxRef.currentTime;
      hg.gain.cancelScheduledValues(t); hg.gain.setTargetAtTime(0,t,.01);
      h.stop(t+.05); h2.stop(t+.05); boostV=null;
    }
    boostWas=false;
    if(fly){fly.g.gain.value=0;try{fly.src.stop();fly.src.disconnect();}catch(_){}fly=null;}
  }





  // 하늬 회오리. 한 바퀴마다 네 번 스치는 맥동을 1초 주기로 합성.
  const spinBuffers=new WeakMap();
  let spinVoice=null,flute=null;
  const winds=new WeakMap();
  function windLoop(ctx,id){
    if(!winds.has(ctx))winds.set(ctx,{});
    const bank=winds.get(ctx);if(bank[id])return bank[id];
    const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),a=buf.getChannelData(0);
    let breathSeed=137,breath=0;
    for(let i=0;i<a.length;i++){
      const t=2*Math.PI*i/a.length,w=8*t+.36*Math.sin(2*t),swirl=Math.sin(w);
      const pulse=(.5+.5*Math.cos(w))**2;
      const p=440*t+1.7*swirl+.16*Math.sin(11*t);
      if(id==='spiralDaegeum'){
        // Wide, low Daegeum-like breath: rounded 196 Hz bore, broad airflow.
        // All partials complete integer cycles over two seconds for a seamless loop.
        const swell=.5+.5*Math.cos(6*t+.19*Math.sin(2*t));
        const q=392*t+.075*Math.sin(6*t);
        const bore=Math.sin(q)+.29*Math.sin(2*q+.21)+.088*Math.sin(3*q+.49);
        const air=.22*Math.sin(337*t+.61)+.18*Math.sin(509*t+1.73)
          +.15*Math.sin(739*t+2.31)+.105*Math.sin(1007*t+.47)
          +.075*Math.sin(1373*t+2.76)+.05*Math.sin(1847*t+1.12);
        const breath=.68+.32*Math.sin(11*t+.37)*Math.sin(17*t+1.9);
        a[i]=(.086+.125*swell)*bore+(.14+.19*swell)*air*breath;
      }
      if(id==='bamboo'){
        // Air circles the listener, but the pitch stays in the flute register.
        const swell=.5+.5*Math.cos(6*t+.23*Math.sin(2*t));
        const q=1046*t+.018*Math.sin(9*t);
        a[i]=(.054+.092*swell)*(Math.sin(q)+.16*Math.sin(2*q)+.048*Math.sin(3*q));
      }
      if(id==='saeng'){
        // Sustained reed with an upper fifth entering on a slower breath.
        const reed=1046*t+.032*Math.sin(11*t);
        const bloom=.5-.5*Math.cos(2*t);
        const breath=.5+.5*Math.cos(6*t-.62);
        const main=Math.sin(reed)+.26*Math.sin(2*reed+.19)+.112*Math.sin(3*reed)+.034*Math.sin(4*reed);
        const fifth=1568*t+.027*Math.sin(8*t);
        a[i]=(.098+.063*bloom+.034*breath)*main+(.064+.089*bloom)*Math.sin(fifth);
      }
    }
    return bank[id]=buf;
  }
  function windSource(ctx,id,dest,t,rate){
    const src=ctx.createBufferSource(),g=ctx.createGain();
    src.buffer=windLoop(ctx,id);src.loop=true;src.playbackRate.value=rate;
    g.gain.value=0;src.connect(g);g.connect(dest);src.start(t);
    return {src,g,ctx};
  }
  function stopWind(v){
    if(!v)return;
    const t=v.ctx.currentTime;v.g.gain.setTargetAtTime(0,t,.018);v.src.stop(t+.09);
  }
  // Only the closest active spiral is voiced, regardless of projectile count.
  function spiralUpdate(active){
    let near=null,d=28;
    if(active&&typeof FX!=='undefined')for(const f of FX){
      if(!f.vort||f.life<=0)continue;
      const r=Math.hypot(f.p.x-PL.x,f.p.z-PL.z);
      if(r<SFXWindow.radius()&&r<d){near=f;d=r}
    }
    const o=near&&io();
    if(!o||flute&&flute.ctx!==o.ctx){stopWind(flute);flute=null;if(!o)return}
    const ctx=o.ctx,t=ctx.currentTime;
    if(!flute&&!SFXWindow.take(ctx,near.p))return;
    if(!flute)flute=windSource(ctx,'spiralDaegeum',bus,t,1);
    flute.g.gain.setTargetAtTime(.20*SFXWindow.gain(near.p)*Math.min(1,near.life/.32),t,.05);
  }
  function spinBuffer(ctx){
    if(spinBuffers.has(ctx))return spinBuffers.get(ctx);
    const b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate), a=b.getChannelData(0);
    for(let i=0;i<a.length;i++){
      const u=2*Math.PI*i/a.length, phase=4*u+.24*Math.sin(u);
      const pulse=(.5+.5*Math.cos(phase))**3;
      const base=196*u+2.2*Math.sin(phase)+.6*Math.sin(2*u);
      a[i]=(.24+.29*pulse)*Math.sin(base)+.21*Math.sin(294*u+3*Math.sin(phase-.6))
        +pulse*(.16*Math.sin(2*base)+.1*Math.sin(588*u+5*Math.sin(phase)));
    }
    spinBuffers.set(ctx,b); return b;
  }
  function spinMix(list,pos){
    let nearest=null, distance=Infinity;
    for(const v of list){
      const d=Math.hypot(pos.x-v.x,pos.z-v.z);
      if(d<SFXWindow.radius()&&d<v.R+32 && d<distance){nearest=v;distance=d;}
    }
    if(!nearest)return null;
    const {R,life,max,spin}=nearest;
    const edge=Math.max(0,distance-R), size=Math.min(1,R/16);
    const end=max?Math.min(1,Math.max(0,(max-life)/.48)):1;
    const age=max?life/max:0;
    return {position:nearest,close:Math.max(0,1-distance/(R+14))*end,gain:SFXWindow.gain(nearest)*(.45+.18*size)*(1-edge/32)*end,
      rate:(spin/8)*(.82+.52*size)*(1-.32*age)*(.67+.33*end),
      pan:Math.max(-.65,Math.min(.65,(nearest.x-pos.x)/28))};
  }
  function spinStop(){
    if(!spinVoice)return;
    stopWind(spinVoice.color);const {ctx,src,g}=spinVoice;
    if(ctx.state==='running'){
      g.gain.setTargetAtTime(0,ctx.currentTime,.012);
      src.stop(ctx.currentTime+.05);
    }else src.stop();
    spinVoice=null;
  }
  function spinUpdate(){
    if(!audioActive())return;
    const enabled=PERF.coreSix&&PERF.spinSound&&GAME.on&&!GAME.over&&!document.hidden;
    const style=theme()==='gugak'?'saeng':'';
    spiralUpdate(enabled&&style);
    const mix=enabled&&HVX.length?spinMix(HVX,PL):null;
    const o=mix&&io();
    if(!o){spinStop();return;}
    const ctx=o.ctx, t=ctx.currentTime;
    const soft=style==='saeng',rate=soft?1:mix.rate;
    if(spinVoice&&(spinVoice.ctx!==ctx||spinVoice.style!==style))spinStop();
    if(!spinVoice){
      if(!SFXWindow.take(ctx,mix.position))return;
      const src=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner?.();
      src.buffer=style?windLoop(ctx,"bamboo"):spinBuffer(ctx); src.loop=true; src.playbackRate.value=rate;
      g.gain.value=0; src.connect(g);
      if(p){g.connect(p);p.connect(bus);}else g.connect(bus);
      src.start(t);
      const color=style&&!opt('spin')?windSource(ctx,style,p||bus,t,rate):null;
      spinVoice={src,g,p,ctx,color,style};
    }
    const {src,g,p,color}=spinVoice;
    if(color){
      color.g.gain.setTargetAtTime(.42*mix.gain*mix.close,t,soft?.118:.055);
      color.src.playbackRate.setTargetAtTime(rate,t,.075);
    }
    g.gain.setTargetAtTime(.42*mix.gain,t,soft?.082:.045);
    src.playbackRate.setTargetAtTime(rate,t,.075);
    if(p)p.pan.setTargetAtTime(mix.pan,t,.05);
  }


  const bladeLoops=new WeakMap();
  let turnVoice=null;
  function bladeBuffer(ctx,kind){
    if(!bladeLoops.has(ctx))bladeLoops.set(ctx,{});
    const bank=bladeLoops.get(ctx);
    if(bank[kind])return bank[kind];
    const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate), data=buffer.getChannelData(0);
    const heavy=kind===4||kind===7;
    for(let i=0;i<data.length;i++){
      const t=2*Math.PI*i/data.length;
      const phase=(kind===7?120:kind===1?180:heavy?140:166)*t+.31*Math.sin(5*t)+.13*Math.sin(13*t);
      data[i]=(.43+(kind===1?.092:.035)*Math.sin(6*t))*Math.sin(phase)+.16*Math.sin(2*phase+.3)
        +(heavy?.11*Math.sin(.75*phase):.052*Math.sin(3*phase));
    }
    return bank[kind]=buffer;
  }
  function turnMix(speed){
    const x=Math.min(1,Math.sqrt(Math.max(0,speed-.4)/11));
    return {rate:.84+.53*x,gain:.095+.55*x};
  }
  function stopTurn(){
    if(!turnVoice)return;
    const {src,g,ctx}=turnVoice; turnVoice=null;
    const t=ctx.currentTime;
    if(ctx.state==='running'){
      g.gain.setTargetAtTime(0,t,.017);
      src.stop(t+.085);
    }else src.stop();
  }
  function turnGuard(){
    if(turnVoice&&(!PERF.coreSix||!PERF.bladeSound||!GAME.on||GAME.over||document.hidden||
      !WPN.on||sel!==turnVoice.kind||turnVoice.ctx.currentTime-turnVoice.last>.14||!MUSIC.sfxIO()))stopTurn();
  }
  function bladeTurn(omega,dt,travelSpeed=0){
    if(!audioActive())return;
    if(!PERF.coreSix||!PERF.bladeSound||!GAME.on||GAME.over||document.hidden||!WPN.on||!cycleStrike()){
      stopTurn();return;
    }
    // 여울은 직진 중에도 링이 닿는다. 망치와 선형 검은 선회로만 울린다.
    const travel=sel===1&&travelSpeed>=WPNMANUAL.ringMoveMin?Math.min(5,.5+travelSpeed*.22):0;
    const speed=Math.hypot(omega,travel);
    if(!turnVoice&&speed<.5)return;
    const o=io(); if(!o){stopTurn();return;}
    const ctx=o.ctx,t=ctx.currentTime;
    if(turnVoice&&(turnVoice.ctx!==ctx||turnVoice.kind!==sel))stopTurn();
    if(speed<.35){
      if(turnVoice&&t-turnVoice.last>.055)stopTurn();
      return;
    }
    const m=turnMix(speed);
    if(!turnVoice){
      if(!SFXWindow.take(ctx,null,'move'))return;
      const src=ctx.createBufferSource(),g=ctx.createGain();
      src.buffer=bladeBuffer(ctx,sel);src.loop=true;src.playbackRate.value=m.rate;
      g.gain.value=0;src.connect(g);g.connect(bus);src.start(t);
      turnVoice={src,g,ctx,kind:sel,next:0};
    }
    turnVoice.last=t;
    if(t<turnVoice.next)return;
    turnVoice.next=t+.025;
    turnVoice.src.playbackRate.setTargetAtTime(m.rate,t,.05);
    turnVoice.g.gain.setTargetAtTime(.42*m.gain,t,.036);
  }

  function split(g){ const o=io(); if(!o||!room(1)||!gapOk('split',C().splitGap)||!SFXWindow.take(o.ctx,g.p)) return; const ctx=o.ctx, t0=ctx.currentTime+.004, gg=ctx.createGain(), n=Math.min(C().splitMax,g.n), v=place(o,g.p,gg)*C().split*Math.min(1.4,.7+.1*n); gg.gain.value=v; gg.connect(bus);
    const span=.03+.012*n; hold(span+.08);
    for(let i=0;i<n;i++){ const t=t0+span*(i/n)+(Math.random()-.5)*.006, f=C().splitHz*(1-C().splitDrop*(i/n))*jit(); sine(o,gg,t,f,f*.82,.06,.32*(1-.4*i/n),.002); } }   /* 위에서 아래로 흩어지는 톡톡톡 */
  /* 창(win)마다 모인 후보 중 대표 하나씩 */
  let pollTimer=null;function poll(){ if(!audioActive()){stopGugakMove();return;} siaTick();
    gugakMovementTick(typeof pSpd==='number'?pSpd:0,PERF.coreSix&&on()&&GAME.on&&!GAME.over&&!document.hidden&&!BOOSTVIS&&!siaEnabled());
    boostGuard(); orbitGuard(); turnGuard(); if(PERF.coreSix){spinUpdate();chargeSounds();return;} spinStop(); if(!on()){ if(fly&&ctxRef) fly.g.gain.setTargetAtTime(0,ctxRef.currentTime,.1); return; } if(!(C().mute||'').includes('motion')) motion(); if(C().gaugeOn&&!(C().mute||'').includes('gauge')) gauges();
    const mu=C().mute||''; if(cand.launch){ if(!mu.includes('launch')) launch(cand.launch); cand.launch=null; } if(cand.imp){ if(!mu.includes('imp')) impact(cand.imp); cand.imp=null; } if(cand.kill){ if(!mu.includes('kill')) kill(cand.kill); cand.kill=null; } if(splitM.size){ let best=null; for(const g of splitM.values()) if(!best||g.n*(g.mine?2:1)>best.n*(best.mine?2:1)) best=g; splitM.clear(); if(best&&best.n>=2&&!mu.includes('split')) split(best); } }
  function setPolling(on){if(on&&pollTimer===null)pollTimer=setInterval(poll,50);else if(!on&&pollTimer!==null){clearInterval(pollTimer);pollTimer=null;}}   /* mute: 점검용으로 소리 종류 끄기 */
  function wrap(name,fn){ const f=window[name]; if(typeof f!=='function') return; window[name]=function(){ const r=f.apply(this,arguments); try{ if(on()&&audioActive()) fn(r,arguments); }catch(e){} return r; }; }
  function wrapB(name,fn){ const f=window[name]; if(typeof f!=='function') return; window[name]=function(){ try{ if(on()&&audioActive()) fn(arguments); }catch(e){} return f.apply(this,arguments); }; }
  setTimeout(()=>{
    wrap('gameStart',resetCore);
    // The last volley shatters the turret. Cleanup and cancelled charges are silent.
    wrapB('turVolley',a=>variation(a[3]&&siaEnabled()?'dismiss':'strike','turret',a[0]));
    wrapB('escBreak',a=>variation('dismiss','escort',a[0].o.position));
    wrapB('cloneBreak',a=>variation('dismiss','turret',a[0].o.position));
    wrap('onHit',(r,a)=>{const b=a[0];if(r&&b?.kid&&b.owner===player&&b.life===0&&b.max===.9&&!(theme()==='gugak'&&!siaEnabled()&&a[1]?.dead&&(PERF.coreSix||a[1].mx||a[1].r>=3)))variation('bounce','',b.p)});
    function shotSound(unit,kind){
      if(!PERF.coreSix)return;
      const key=kind===5?'spread':'fire';
      if(unit===player) coreCue(key,kind); else allyCue(unit,key,kind);
    }
    wrap('fire',(_,a)=>shotSound(a[2],a[0]));
    wrap('fireAtt',(_,a)=>shotSound(a[0],a[1]?.t));
    wrapB('gameHit',()=>{if(PERF.coreSix)coreCue('hurt')});
    wrap('kidSplit',(children,args)=>{if(PERF.coreSix&&children?.length&&args[0]?.owner===player)coreCue('roll',0,args[0]?.p)});
    wrap('spawnBullet',(b)=>{ if(PERF.coreSix){ if(b?.kid&&b.owner===player)coreCue('child',0,b.p);return; } if(b&&b.kid){ const ow=b.owner||'x', g=splitM.get(ow)||{n:0,p:b.p.clone?b.p.clone():b.p,mine:b.owner===(typeof player!=='undefined'?player:null)}; g.n++; splitM.set(ow,g); return; } if(!b) return; const w=wt(b), s=sp(b), E=w*w*w*s*s; if(!cand.launch||E>cand.launch.E) cand.launch={E,w,s,p:b.p.clone?b.p.clone():b.p}; });
    wrapB('onHit',(a)=>{ if(PERF.coreSix){ return; } const b=a[0], m=a[1]; if(!b||!m) return; const w=wt(b), s=sp(b), E=(b.kid?.3:w*w*w)*Math.max(1,s*s)*mt(m); const sr=typeof spdR==='function'?spdR(b):1;
      if(!cand.imp||E>cand.imp.E) cand.imp={E,w,kid:!!b.kid,m:mt(m),sr,p:{x:m.p.x,z:m.p.z}}; });
    { const f=window.hitMeteor; if(typeof f==='function') window.hitMeteor=function(m){ if(!audioActive())return f.apply(this,arguments); const alive=m&&!m.dead,hp=m?.hp,unit=CUR;
      const childContact=!!((typeof HITB!=='undefined'&&HITB?.kid)||(typeof KIDHIT!=='undefined'&&KIDHIT));
      const r=f.apply(this,arguments); if(PERF.coreSix&&alive&&(m.hp<hp||m.dead)&&SFXWindow.near(m.p)){const key=m.dead||m.hp<=0?'break':'hit'; if(unit===player&&siaEnabled()&&PERF.bladeSound&&WPNCTX&&cycleStrike())siaNatural.cue('skill',m.p);else if(unit===player&&siaEnabled()&&typeof HITB!=='undefined'&&HITB?.owner===player)siaNatural.cue(HITB.kid?'rain':'hit',m.p);else if(theme()==='gugak'&&!siaEnabled()&&key==='break'){
      // All actual kills use the size-based impact, before child/escort/blade contact cues.
      const tier=meteorBreakTier(m);
      if(unit===player)coreCue('break',tier,m.p);else allyCue(unit,'break',tier,m.p);
      }else if(theme()==='gugak'&&sel===3&&unit===player&&key==='hit'&&typeof HNIN!=='undefined'&&HNIN>0){
      // The vortex budget may call hitMeteor many times. Batch only successful nonlethal contact.
      collectRangeTap(m.p);
      }else if(theme()==='gugak'&&childContact&&!(unit===player&&siaEnabled())){
      // Nonlethal child contact retains the shared soft pad.
      if(unit===player)coreCue('hit','kid',m.p);else allyCue(unit,'hit','kid',m.p);
      }else if(unit===player&&theme()==='gugak'&&m.escT===SIMT+.3&&skillOf()==='escort')variation('strike','escort',m.p);else if(unit===player&&PERF.bladeSound&&WPNCTX&&cycleStrike())(theme()==='gugak'&&key!=='break'?variation('strike',skillOf(),m.p,true):coreCue(key==='break'?'cleave':'cut',sel,m.p)); else {
      const detail=key==='break'?(m.mx||m.r>=3?'special':0):
        (typeof HITB!=='undefined'&&HITB?.kid?'kid':m.r>=3?'large':0);
      if(unit===player)coreCue(key,detail,m.p);else allyCue(unit,key,detail,m.p);
    }} try{ if(!PERF.coreSix&&on()&&alive&&m.dead){ const E=mt(m); if(!cand.kill||E>cand.kill.E) cand.kill={E,m:mt(m),p:{x:m.p.x,z:m.p.z}}; } }catch(e){} return r; }; }   /* 맞기 전 살아 있다가 맞고 죽으면 격파 */
  },0);
  // Audition existing non-core sounds without changing live mode switches.
  function audition(key,kind){
    const o=io();if(!o)return;
    const f=C().gaugeHz[kind];
    if(key==='tick')gTick(o,f*Math.sqrt(2),.5);
    if(key==='full')gFull(o,f);
    if(key==='move'){if(theme()==='gugak')auditionGugakMove();else passTone(o,PL,C().moveDur,C().moveHi,C().moveLo,C().moveVol);}
    if(key==='tail')launch({w:2,s:18,p:PL});
    if(key==='kid'||key==='light'||key==='heavy')impact({kid:key==='kid',w:key==='heavy'?2:1,sr:1,m:1,p:PL});
    if(key==='motor')motion();
  }
  return {setPolling,gugakMovementTick,siaTick,siaStats:()=>({...siaNatural.stats}),variation,on,audition,magnetSound,coreCue,allyCue,turnGuard,spinUpdate,split,bladeEdge,bladeTurn,ammoCheck,boostChange,resetCore};
})();
