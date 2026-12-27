// 작동음 (MUS-005): 말 개성 대신 "물리"가 들리게. PERF.sfxPhys 가 켜지면 악보 음악·예전 발사/타격/격파음 대신 이 소리
//  · 발사+비행: 어떤 무게(모탄 g)의 탄을 어떤 속도로 쐈나 → 무거울수록 낮고 길게, 빠를수록 '쉬익' 꼬리가 밝고 짧게
//  · 타격: 어떤 무게의 탄이 어떤 무게의 운석(반경 r × METMASS)에 부딪혔나 → 운석이 클수록 낮게, 탄이 무거울수록 길고 두껍게 (쿵/톡/틱)
//  · 격파: 운석 크기만큼 낮은 부서짐 · 내 말 부스터: 켬(쓩)·나는 중(웅~, 속도 따라)·끝(연료 바닥이면 푸스스) · 내 말 이동 바람 (속도 3단계가 이어지게)
//  모든 말(AI 동료 포함) 같은 규칙, 멀면 작고 흐리게. 짧은 창(win) 안에 몰린 소리는 에너지가 제일 큰 것 하나만 대표로 → 8인이어도 동시 소리 수가 일정
//  바탕은 행성 바탕음 하나만 (우주 바탕·악보·부착음 쉼). 숫자는 balance.js PHYSFX
const SFXPHYS=(function(){
  const C=()=>PHYSFX, cand={launch:null,imp:null,kill:null}; let ctxRef=null, bus=null, noiseBuf=null, voices=[], fly=null, boostV=null, boostWas=false;
  const on=()=>typeof PERF!=='undefined'&&PERF.sfxPhys;
  function io(){ if(typeof MUSIC==='undefined'||!MUSIC.sfxIO) return null; const o=MUSIC.sfxIO(); if(!o) return null;
    if(ctxRef!==o.ctx){ ctxRef=o.ctx; bus=o.ctx.createGain(); bus.connect(o.master); noiseBuf=null; fly=null; boostV=null; }
    bus.gain.value=(typeof SFXCFG!=='undefined'?SFXCFG.vol:.7)*C().vol; return o; }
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
    if(!fly&&C().fly>0){ const src=ctx.createBufferSource(); src.buffer=noise(ctx); src.loop=true; const f=ctx.createBiquadFilter(); f.type='bandpass'; f.Q.value=.9; const g=ctx.createGain(); g.gain.value=0; src.connect(f).connect(g).connect(bus); src.start(); fly={f,g}; }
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
  // Sound recordings, trimmed and mixed offline. Signed 16-bit mono PCM at 12 kHz.
  const birthClips=["AABaAKIAtwD0AKQADQBK/27+dv0u/V38Bvwt/OX8FP7z/WX/8ABSAo0DUQSGBCMFtgVLBeYD3gH3/u7+Afxl+Tf3afbN9oj2zPcA+rv81P/PA+cDcwg/DQ0RgxMtFJsUqhKBDYsGGP4g9TPt2ux+5s3iaeLL5ADqo+mQ8Uv6lwJhCgURRxGgFmsbvR4IIDcenx6nGZ4RAgdI+zvw9eb15uLgad5S3xHkAOsA6zzym/uRBsUP8hbyFn4bVRxvGnIW7g/uD7UHT/9/9zbwW+sS6RLpVegl6djroe9I9Uj1bf2eBdgM/xOXGZcZxRw6HR0aVRMICwgL8gGb+Azx4Ote6F/mX+b15jLpruwl87H6sfpDAWsIRw9cFHUWdRa7Fd8RMQz3BUr/Sv+z+PH0xPMm9Jz2cPlw+XL8DgBGAwMGWQhZCNEJ5AlVCEoFsgCyAJz7bfcu9Dzy1/HX8d/xCvJA9KP4Cf10AnQC9wjSDt8TfBfsGOwYaxi9FAkOxQST+5P77PMq7SfpCOjZ6Nnonevu7wXzmvbT+oMAgwBuBkoNBBUWGo4cjhzfGVgTcQ4fBin7Kfvb8N3nxuNu4jjlOOV36hXuXfjWBekN0RXRFeMbaR6mH28chBOEE1gLNAIb+OXrRONE44/gxeAx4zzo0+rT6tLxBP3xBfEM7BN3GHcYdBoYGl8VmxC1DLUMcAcyAor94fpj+GP43vP78kfypPEM9Az0Ofes+d78FgDUAZQDlAN2BaYF8APuATz/PP9E/mz/U/+Q/lcAVwCvAOH/aQDGAYMCgwIaBB8GhQdwCKsIpQalBrIE+gHM/fz4Z/Rn9BHxFu0r7Kfu0fHR8dD40QEkCcIPlxSXFFgXlxbQEYEJagDl+OX4I/OO7vDsae8b8xvzSfmSANEEcwlKD0oPaxK3EgASZxBXDFcMwwZM/hP2ffG57QbqBuoe6CPp4+wM8tn42fhg/kAEOgu7D2cSZxJyE9QS8RE2EM0NzQ29C8MIPwUNAS/8Xfdd90Pzue5i64TpjeiN6ATqP+8B90L+3gXeBaMMNBAdEukSyBHIEQQP0wsaB9kAxPsG9gb2aPF78DrxH/TV+dX5nP9yBfAKFQ8kECQQDA+RC/gFVP8L+Av4TPHc7dPtpu+K84b4hvgy/VECGwgBDCsOKw4SDi8MpQkoBncAdwCE+9/4zPeI+Af6B/o/+1j9JgDYAncEMwYzBj8IrwjQB4cE+//7//38avog99D0SPNI8+rybvTu9iD5W/xb/J3/dgIYBRIG1wXXBtcG4gg/C8ANVA/wD/APHw92DOUHXQLy+/L7S/Xj7u7pFua/5L/kNOc27EXzA/wRBG8LbwsBEr0WwRglGD0VPRWrEHoLbAS3+1z0XPQq7xPtou2o7zTzNPMY+PT9xgM5CaEMNQ41DnwOIgyKBqwAyvvK++X4pPem9uD1MPcw9275Xvt9/OT8Zf5l/oEBawTiBTkGJwf9CP0I+wm9CesHKwa2BLYEowJaAFL+Lfyh+qH6VvmR9rzzpfLe8t7yTfV8+Db7Dv9pA1YGVgYTCNEITQgmB5cFlwWFAgD/kPy3+9j82PxP/2ECkgUSCTkLOQtGC0UKqgdYA5v+UPlQ+d7zeu+l7LnrK+0r7TPw7vMS+RP/GQUZBQsLhhBNFAsWZxZnFhYU9Q55CG4Bifsq9yr3N/O88HzwefG087TzTPfb+rb+1gKBBYEFEgcoB38GkgbdBt0GPgbGBN0CmADK/W77bvtt+a/34fbO9h73Hvc8+Lr6nf4eBPgI+AgFDIEOARBdD8ENwQ1UC8IHgQPV/vv4OvM683nu8+rm6TfrUO5Q7u/yMvkxACsG0QvRC2gQthJhE9cR0A3QDXMI1gJ+/lX8MfvP+s/6mPsx/Jv8av1S/lL+n/9qAGAACADA/sD+c/yU+mL52/jZ+Nn4Ivkf+sn75/2WAIcDhwOtBu4JHQzDDIkLiQsfCSQHMwVHAm//b/9T/Yb7/fn6+A34Dfi89xb4SfhR+OP33Pfc9+P5sv0aAqgFhAiECMMKQwv8CYkHtAS0BA0CRP8o/AT5P/Y/9mT1tfbu+Pv7KAC1BLUELQkuDBQOLA+VDpUOMgw1CKcCKfzM9Q72CfFQ7Wfr3epg7NTrwu+e9F/6IQBhBg4MlQxhEU0TyhM3EjQQGREdDioKoAZ9A+7/5f7I+t/1NfPe79ftQuyb7D3vxfHt9Nr4df3B/zEFSQf1C+cPuRKKFGgUihM7EQkNbwcvAb751/Lm8HXqSOf95jDp+O3y7kP2qv6uBm4MVxK7EhIWMhhHGEEZtxQHETQJtwBf+MTv/uiP5J7nv+b+6LHpsPAv+O/5OQCuBpINUBRwF0IUsRQQE58PmAxVBskFuf+w+qz2R/HG7/vwPfQn9tz36flc/H7+y/qn/Lj+gwDlBYAHCwZgCBYKLwoFBRkCKQZNA7X/b/2J+WL5NPni+aH6VPz6/uECWAZtAwUFhwZTByMLmghBBUICJf6c+QD1SPBJ8QDvFPD380D0xPruAK4EoAmVDe4PlRJiFH4TghJJD1YJFgcU/i/5D/J27Tnr0On06pvtcvG59Rj7W/7lBG4LKgwSEM4RhhVfFIsROg5QC7QGjgCr+Y7yXfM57+zrZ+uS6pXuNPKx93f9+gCmA9EGawoWCWgLJg7eE0sVAxUhE10PNAlnBTT/t/dz+MfxseuG6IPnI+ma6EzsMO9G9z0B4QeuDqQPCBX3F+gYeBc0EYkRaQvTA4H7Z/Lx6/DsR+zU7czwp/RX92v3ePuHAZwFzApuDSIOUgvmCbMGFQP6/TP7nPwO+4T6b/t4+WD8rgAGAdUDFgacBYoIvwdQB9gENQKWBI8A8Pz1+LL34fae9bn0fvQN99T53f6DAvMBAwaaByQI2QbnBekGqgXgAy4DlwLyAaECdwGP/rD9S/wB++v3xPWR9Dz3jfeP90v5K/sb//H/EAXPCrQOjxP9FH8SOBKBD6MJbwOY+vXyuvCx6lrmLuUQ5yvrme1a9aX+0QU/CRQRMBTYGCoagRlYGNcT6hAqCbL/U/fr88Xvd+x57LXrfe1L8L30L/q++nL/AQSnCAEMpAzSCvoJIQhhBhUFhgIbAhcBVwC4/578lPuh+8v/TQCA//n8yfyu+/P5Pvi3+DT7lQArA2QAQgNpBNkEcwWrBMEFIwU4BC4CjP0j+xT4avlW9wD4j/ja+5wAhgArBAcHNglKDD0LoQlpB70D+v4Q+o70NfXT8V/xxPMh9W36PAAFAq4G6AonD+YR3xKiEZkPHgsyBZsC6/ly9VHunuq66ULq5OwJ8Pr0zvqWAZUDnglUD9cSPBZ0FtMVthF+C/IHJQLn/Fb3n/UF8kjwRu4u7iLwvvFI9Rf3nPuD/+UCngOtBDAGnwZNCMEJnAtIDCsMfgsXCuQHMwUaAWT9p/7v+u/2g/Oa8FvvyO4A8C3z7/ds/iYEcwn8CGENWRDeEbQQoQ1YDIkHggJk/Pf1bvBc8Uzv8u/k8mf0dvkY+3f/IASHCIwM1g5iDw0ObwzxCMsEs/6n+QH5x/aU9k73u/ZB+bb66/39AEwDmQOgBXoFhgZuBj4EfgRfASn/Wvwh+0X66/hF+LX4Zfu5/X4AjQP3AdcE0gegCAMHGwRLAwkCTwDZ/5f/i/5kAd8AO/8G/Pr6RPri+ef4kvgc+h36Wfqd+/z6l/63APcDSwduCgENyg7CDtsO1A0qC/sHAAPJ/Gr6IvQC7+rsOOs07MrsZPBH9Un7u/8SBr4HhA0cEncUwRWxFJUSWw7LB1cAH/sL9STxhfEG8PHvwu8D8nH11ffi/IgB1AXfCH4LkwsnDOAKswjBCF4HvQWLA9IA5f03/CH5rff8+Cf5r/kW+Y/6o/uy+6D7+/ub/a4BPQREA9MENgYvB7QG6gXoBlsGJQW9A0gAnv2++gv8rfk6+G73Vvm0+836r/wI/1gBxAULB2UEmQV8BWkEQAMu/+j+dPvU+AP4a/Z9+Gf7nP7wAaIE8QSWB+kJ0wqTC4EKtwd2BzIDdP/5+X31TfLq8b7wK/HL8nD1aPn4+jYAaQXEB58Lgg4dECIQwQ1OCwEHcwNFABv+sfrC+Tv3Y/W39PnzcvRe9sz4AfwM/xL/DAE4ApQCGQSRBtAJXwujCzUJGwj9BTkDZwEQ/lH9I/sn+RT3w/T38knzrPM79mT5p/szAOoEAQZICkINqA7mD5QPQA+BDDYItALm/Qv43/d79D3yffEV8fLyyfKE9c34oPzhAAYFzAhnCNsKEwt2C+EI+QXYBV4DzwBt/xz9H/wp/W/8pvu6/DD6Qfuo+2T8yP35/VkAewCJADH/sAAtALUDKAUjBiwH6QfZCAkJ1AXPA1EBsP3W+e34AvSW8Uvx0PLi9Wz1+vqG/4ADFgYgCW4IBguIDEINUQ+PDXQMVgjzAdf9evnY9UnzufX69PD1SPUT+eP8KvzqAKADZQbiCJII6ANLBEICQwB9/0b9AACW/sP63Prv+a770/6HAvIDKAVrBTcFUgT3/nEAsP/w/jUBRQFk/yoB8gEWAtn+t/0xAnkBsv42/j38m/xG/BD8n/z4/O39/f/fAQv/TgBmAfICWAcsB5oGYQQvAz0Bh/6/+qT6zPeP+ED6KvmZ/Ir/swBoBFYGbgfaCPwJiwnSCAYHZAOHAtT8ivox9SnzpvJk8pjzgvUt+F776f6GAIAElwhaCFgL4AvbDWsMZQqRCGQG4QORAMn8sPhw+j/3kfWj9Rz12vea+e37QgBlAH7/Ff+F/+78vP5iAHgF/gfZCUwLcQj/Bj4HbQUEAhgE/v4D+2D4qPZy9hz0w/T69tL6vv/qAaUEqQPOBzEJBgreCccGagm7BGUB4vxW93Dz3PRU9PP1Ivhw+sj7LvuK/SoCjgTlB50JMQoZCBEHdgScAQf+g/x2/j79s/3Q/nv9p/+bAs4CRQQhBd0DIAVOA3kBq/9t/I/9qPrJ+C73RfYl96T3bvil+dv86P7NA1gHWAcoCl0KwwpICPEFDQWiAk4AOv/R/h3+4f7T/ur9sv6j/fD9nPyC+1b6P/tx+9H5Pvnn+Lj6xvqm/rMCngXFCegLhQssDSMLuQgvBokBP/2A/OH32/Sw85D0w/bM9qz8EwGzA7oDbwcICJsLegurCiwKZAckBrkBmvol9p31sPQa9Ib17PRl92v6Rf5UAiICrgUbCFoKJAt1CfMFVQUwAsn/lf4Y/YP9xf0t/R3+Sf3s/V3/nQPwA+UDygGGAB7+J/vo+aT4P/mD/Pr9m/vP/dX+sf8yATwC9wR/BsYFAwaYAxcCov/+/2T+0P0Y/UD+UADZ/p4BsQKvA9wFVgWqBAED+QDr/WT6S/a79iH0wPPm9WT3k/v+/10B3wQYCE4LTw37DUoNxQvXCM0ERgNL/Yr6KfUD8/PyiPM99Qj31/kx/h4CXgKaBecItwpMDXcM3wryBvUBnv9J+2T4tfUc9mP1RvbE9Mz2Efqu/FUAGQLMBLcHbQipBvsEqwPyATgD0wIrAygDRwOWA4cCHwKfASUA8/5BAWz+MPzg+Yz3B/as9LL0H/e8+W/9sQDtAxcDcgauCGMKuQoUCsIKJAepBA8BxPyh+EX5qffl91z5a/k7/IL8y/5QAqsE5QYSCPgHMwYABboBbP4v+mL3Tvig9q73SPkr+lz9ef/gAeAE8gZMB6YI1gedB5UH9QQwBBYB/v5l/ID7NPrW+En4tPgJ+7v8QP8mApsBzAN1BQoGKARKAfn/rf5E/fD8yfxg/EP/6v8IADX/dP6H/7QAuAA+AKUAnACc/xT/Vf3t/kb/tgH3AlMEdwVtBo4GLAdkBloFFwRIAXH9h/zN95v0kvPS8rnzvvN69nH5DP2P/84DsAQOCWsMbg6WD8wOXw13CocFSAAC/S35v/Zv90T2hvaI9jD4hfrY+6L/pgIBBbgF6AVYBMsElAJnAJsAJgDQ/2b/Xf2f/P78hfxF/QgAIgDQAbIBRAIjAhEBBwEVACIA/gGTAnsAqwGFAVMBmABAAMMBZgJ1AT0BFf9x/Xv7WfyI+lH5yfhQ+jX8wPs0/VP/hgF6BUcHSQY7B+sHQAcRBmsCYAH7/fj7zPod+QD6cvsJ/YL/xQCQAFoCVASSBSQGxQX7AyYETgH3/uH6Ovh69ob22PVG9o/3ifmj/Or9+QEmBuIHxwpiDOcMLwyjCVYHHQQnAYb+5fyr+n36l/jJ9+33E/g2+Rv7kPzy/mEAXP+g/3b/9/4dAGABiwPxBKMFcQSmA+wC6wEOAkEB9AFOAIb/Xf6c/O76p/oG+vH7Ef1f/TL/OQHrACcExwXXBlQIpQjACKwG4AMqAPj8LPlx+b72ZfUe9Vj1dPcj+PT63f0lAfsESAifCmwJzApcClgJSQYoAyUC8v+Z/R/8CPpu+d/6Jfvd+xT9Bv0x/1AA9QDaAdgB+QJDAjgB0v5P/s79bv6G/ev8Lf1w/cf+xQA9AZ0C+gMBBRkFFQS7AhwCfgECARIBcwD7ALoAhACz/zD/W/+Z/5n+UP3d/U79wPti+rP4rvn++uv81P6XANgCGAXWBLQGkwZZB8QIjAekBfYDqQAx/WH7G/m89+n3BPnM+f/6pfoq/ST/hALpBbEI5QldCmcJsgelBPsATf8U/EP5sfhS9qr1Zvag9/z5cfsh/hUCLQVZBjQIqAdzCdUIpQfYBjEFmQPFAf7/nv3g+xf6U/m7+6n6MPuZ+u37DP2Z/ZH9d/3y/eX/cQH//5IBKAKyAukDEwRgBAgF5wT6BBgEjwIGAGkAB/4d/AH69/mK+qj6vfvS/K/+RwHHA9wDBAUHBrwF+wSHAqIB2v6t/Az7RPmq+MT4w/mJ+gj8Rv2t/3UCQAP7BNQG5AedCZIIewZsBDsC3P8V/pr7Ofsc+mT6zvqB+U77sP23/78BKQN8AwoEygNJA+gBbgAR/6b/of5K/Yr77voA+5f8nv02/qD/KgHcAhkCjwKMApgCZwN+A2oDpwOAA5MCeALNAeoAfgBZ/5P/4v32/M77afrp+Az5cfj1+Fr6gvvV/WYARwD7AjwFtgeqCdkKSAo5CtEI1gUcA/3+J/44+8b4Tvee9RD2BPd/+Ij6if0nAIMDIgYuBpAHQwcPB1sFMgPeAb//4/0c/NP62flz+kv6f/tx/Uv+DAAgAWcCeAMXBKQF7QVdBUgDUQNUAj8Bwf9X/oD+Bv71/TL+AP1Y/RX/Y/9Q/8X+zP2X/Zv9d/2S/f39OQDgAJ8BogD8AHMCegSdBEUEEwSyA/8BOACU/cn8bf1N/oX+uv5g/ln/PgC0Ad8BjQKiA7UDAQMfArn/hf3m/Pj6mvk9+ST5GvnQ+Uf6bvz8/YIA+wNKB1gJFgudCk8K8QibBuMEjQFp/mf9S/sv+cL3FfeH9wP5Qvqv/DT/9f/LAUoCTAOeA6kDQQT4A7oCAwIqAc//hv+X/g/+3f4B/jn+9f0m/mH+oP6b/tn+lf9lAD0BuQA5AqwC+QJWA7QDrgN2Aw0DhAJHAbv/4v1b/jz8PPpr+PP3bPgF+bH5rfvc/RoBvQNOAxcFSQfxCPMJzQhjB/UEHQNoAIX9lftB+t768foA+/v5UPs//dP+NAAEAgYDagRNBO8CzQHGALL/n/8d/g39B/zb+yP8OPx//UX/jABWAtkDNwQSBUsFEgWFBE8DzAHrAGv/Hf4u/XT8Ufys/M78jv0o/uj+Tv90/rr+4/4p/yb/Uf/d/5YALQFQAO8AuQFMAkYDSQMxA6QCJgL9ABUAkP45/gr99/zj/Af8ivxk/Qv+4f+VAZMCDwQ/BWYFygVEBQYECAO0ACoAb/0I+wX5/Pcz90n3X/hN+c37c/6pAbwE/wROB20IOwmhCD4HCQb4BAID8wC9/rP8Q/3l+xL7yPrt+d/6R/wU/WH9F/6j/6wAuQH1ALQB2QFKAm0B3gCIAFkAzgB7AW8BmwEwAg4CMAFrAD3/yv4U/47+nf4o/mH+yv6W/2L/DgApAVgCuAKWAqkC5gG2AGf/0P1e/Gv8APyR+6j7MPy0/Xf+BgDYAJUCiAS2BUEGbAV2BHoDOgNWAWT/wv5H/iD9I/y0+s369PvB/EH+SQAdARsDfAMeBOcDYAMlA3oB9f8w/5f9HvwJ/KP7rvsW/IP8N/78/8EAOgI+AnkDAAQsBB4ExwPwAqICugKaAXUAi/+H/lz/T/7s/Qz9D/3Q/CX9IPzp+wD84vy//TH9W/5R/3YAQAIqA+cC8wMOBeIFowX1BIQDtAMXAjgAv/0N/LP6T/rL+cb52/pe/GT+y/65ANwCVwRzBa8FjQXlBH4DhwGP/4X9vvtT+9f6uPqK+ib7WPw7/Xn+OADfAfEDVAXgBEcFLgVuBOIDdgJpAX0Ay//G/jD9a/wW/AD9kf0R/hr+3P6P/8X/rv99/1v/MAD//xv/vv7u/mj/lwARAVMBGQKVArgCEAJuAbAAdABFAL7/Lf/n/uD+6f6r/zIAkwC7AOsAVgEWAdwATwAIAEz/Gv8N/v38Pfzy+6f7LvxO/Dr9jf4NANYBxAMfBNAFkQaCBhAGxwR1BPACwgCU/q/8Mvsu+4f6EPqP+lj7Ff0v/+7/KgFaApQDJwQABHcDLgNdAlUBlQBt/0v/Sv6E/Sr9pvwQ/QL+W/5z/kH/iQAvAa8BJAESAp8C6wLJAloCJgIHAqgBewFrAGAALAF0AJT/d/4L/dz70/sE+9r62vpS/Hj90P6V/sL/uwHAA3UFfwaABmUGrgVlBIkCugCCAL//R/4L/dX7lvsG/Gv8If1V/jL/3gAIAgsCDAJBAgcDUgJYAaEAZv8U/gr9nvwf/Db8dvyT/Sf/6f+LAfwBcwNqBMQEfgTBA7cCKwJOAf7/M/8b/jX9Of3J/Cv9kf2v/Wj++P44/7T/JwClAPsAXgCOAPEAvwDNAHAAJgAzAH8AdQD//+L/v/8OAE//D//f/vX++/5z/sT+Gf/C/3kANgFSASYCKwOJAzcDCgOOAvYCqQEiAID+4fxc+7b61/mW+QP6i/sJ/Qv97v79ALoCPgRVBYUF5AW/BU4FGgSfAhYB9gD6/6X+4fzb+zn71vsm/IT8N/15/gkA6/+iAFgBogFVAgoCcQEcAYkA9f+r/x3/3v5h/5L/nP9a/87/IABHAGIAXQBTAGEAmABOAKgAsQCcAKUAigDlAAIBugB4ADUAyf8A//b++P1r/Wj9hv34/bH9cP4M/8f/aQBvAc4BkgLtAgAD/wI9AhYCLAEbACL/TP6l/Rf9/Pz1/F79wv0z//0AmAGcAnED3gPMAywDLQMgAq8AHf95/l79kvzL+177c/v9+wP9Nv5D/n7/1gD+AdsCagN5A8MDxgOdAw8DTwKbAm4BRAB5/zL+6/1k/gH+z/2w/Rf+E/5K/qb9Cf6J/tP/TACFAAAATgD4AMcBuQH9AY0CggIxAn0BNQBG/3n/m/4H/sf9Df42/oj+RP4N/zgACgEgAt4C6wIlA8oCCQInAR0ABQD5/gH+Qf31/Iv8Y/yE/EX9Yf5J/6cA7gHhAaYCBwM4A/UCbQJNAoQBlQCR/7f+u/3J/a/9EP6o/sv+ov8FAJ0ACwE6AUQBLAEMAcMAYQABAB8Alf8S/9f+7P7n/sn+vf7e/sj+7/5B/5z/5/9KAGoA1QA9AbABhQGoAZEBLgIrAtUBIQHjAKAAjwC8/6v+mP1x/ez8R/w8/JP8DP0p/vb+8P52AN0BDAOXAy8ECwRUBKEDlwI2ARkAGP/5/vb9Kf2b/Lf8OP2c/ar+tP+rAJUBMQL2AUcCUQInAtUBKwFPAOn/Af8F/mr97vwF/X391P1k/iX/GQDzAOQAlQEUAkoCVgIRArkBVQGyAAsAfP9i/33/FQAJAPT/of+F/zX/Tf/l/qT+f/4N/0j/rv7F/s/+Tv8JALQAzAA6AYABnQGFAS8BxgD5AJcALgC7/27/GP8k/9X+5P5t/33/OwCXACABhAG4AcMBWgE3AZUA4P/5/sT+Bv5y/ef8qvwX/aT9oP7C/xgAVwFmAg4D8ALPAgMDlwITAn4B4gAYANX/vP78/bn9gP3b/VX+bP7f/lH/2P8qAJYApwAdAVYBYgF4AeAAdwDf/4n/YP8W/zT/gP+L/6L/sP+x/7b/zP/C/8f/0/8/ADgAIgDw/1MA5ABoAUQBjQECAgsC1gEzATEAaP93/5v+3f1m/bj9jf2O/Sz94/3D/sz/0ADLAbgBdAK9ApECCwKeAdIBMAGRAPz/N/+C/r7+of62/gL/J/8DANAAyQApAS4BZwE2AcwAQwCC/+L+Sf5Y/uT9sv38/W3+DP9+/1EAmQBhAdsBGQLEAbYBigGPATMByABtAM3/T/9//zr/B//z/hX/Uv85/2r/gP+l/9X/AgC+/8n/wv95/5X/ZP+Z/+v/RwCTAKcA/QAaAUkBPwEjAdYAaAD4/4//6v5Q/gH+Mf6A/sX+cv8mANAAQgHBAd0BLAL+AaUB+QBlAK7/Rf9b/pL9Vf2Y/dz91v1P/tX+h/97AC0BSwHVAUMCawJAAvcBbgFiAZkA7P8H/5b+ef7x/vn+Kv+Q/+H/HwAMACUALgADAFwAIACR/yb/2f7h/iP/bf/L/wsAXwCvALIAtACeAOQA2QCyAIAATAAUAPb/lf90/4z/i//F/+n/CAAyAHcAogCFAEYAMQDx/7T/vv+J/zP/3v6e/pv+xv7s/nP/sP9TABUBpQGiAZMBqQGCASoBwwCIAPP/QP/x/pX+ev56/sP+QP96/zQA6QA9AQsBFgFTARwBvQBVABoAmP8j/6X+SP4i/lr+lf4b/xf/6v+EAOYASgGXAbEBwAG5AXUBEQFqAHQA/v+n/3j/A/8l/2z/v//+//7/8f/z/9r/h/9I/yH/kP9i/zv/1f78/lL/1P9SAPEAHAG/AfoB+gFvASoBhQENAZ0AEgCK//z+lv6Y/oD+kv7O/kn/2P+0/yIAeADGAOAAzgCsAHsAJgC9/5j/KP8r/wr/Cf8M/yr/wP9OAIAA8QBcAUoBTQFHATgB6QB0APv/wv9C/yj/6v7J/tP+QP+W/6D/4v8bAFUAHwBNAGsAcwAxAMv/of9S/zf/NP9G/1z/nf8qAGcASACPAPQAQgFVAWoBXwEhAagALAC3/zz/9/5A/yf/KP83/3H/if+3/+P/BgD///b/BgDA/3b/QP8q/2f/g/9j/6f/5v9eAPoANgFTAYYBrgGWARsB4wCGAJsAGACk/zL/yv6f/rH+jv6u/hL/h//P/8H/GQBYAHYAogCsAIkAVQAdAOb/xv+Y/3f/ef99/8P/GQA5AGkAmwDOAN0A1AClAIMAegA9AAIAzf+8/5X/gv9j/5v/5P/7/+T/xP/Z/6//kv+F/2r/Yv9j/1L/JP8Q/yb/Wv9P/93/nQASAUsBfwGUAZ8BmgGbAXsBLAG7ALoAIQCH/xX/y/6t/qj+zP7t/vb+Cv8k/yr/MP84/0P/Vv9z/5b/lP/H/wAANQB8APoA9AB7AdcBCQIDAr8BwgFXAeQAaQDs/27/dv/+/o7+Kf7q/Qz+d/50/ur+V/+9/woAQAA4AG4AlQCsALMAmgCfAG8APQAJAAYAQwBDAHYAhwCRAHsATAAxADEAHwAMAPj/zf+T/5T/Z/9J/1T/rv8UABMASgBmAFwALQABAAEA2/+5/6H/e/9C/w3/Dv/o/vL+V//t/3IAcgDbACYBSQFiAXEBcQFjAUwBFQGiACcAJwC5/1D/I/8x/y//Iv8i/yL/Ef8A/xX/K/8r/zj/UP9Z/2P/p/+n////TwDGAD4BhgGGAcEB6AHbAakBVAHZANkAVADX/2H/Av+l/qb+U/5O/pL+4f4w/zD/dv+m/93/GwBNAE0AfwCbAIMAYgA7AAoACgATAF8AogDDAM0AzQCvAIIAZwBOADoAOgAeANz/j/9O/xP/E/8L/1H/rP/z/yUAMgAyACUAGQASAAQA7f/t/7//ff9J/x//F/8X/2j/6/9dAL8ACQEJAS0BRQFXAU4BLgHtAO0AgAAMAJn/Kv/7/vv+DP8f/yb/Nf89/z3/SP9p/4//tf/O/87/x/+//8j/0/8FAHEAcQDcACIBUwFXATcBNwEjAQkB1ACVADIAMgCx/0P/2f6I/or+iv68/vH+Mv92/6X/0f/R/wkAMABYAJEAqgCqAJYAYwAWAPP/GgAaAE4AcACAAG0ARgBGACoAIQAtAD0AKgD4//j/tP9k/0D/Yv+g/6D/3v8XAC4AKQAiACIAFQAHAP//3f+d/53/Xv8h//v+IP9+/+b/5v9OAKcA4AAXAUgBSAFhAWwBTwH6AI8AjwAQAI3/Qv8w/yf/J/8i/x7/EP8Q/yL/Ov86/2D/h/+T/53/sf+x/77/6/9YAM0ALwEvAYEBpwGhAYsBXQFdAR0B2ABwAOn/aP/q/ur+e/5V/mv+lv7N/s3+BP86/4H/0f8gACAAcQCkAKcAmQB8AHwAUABFAGkAhgCPAJQAlACFAHIAagBcAFEAUQBEABEAzf+D/yf/J//2/hb/VP+L/7v/u//b//L/FgBNAIUAmwCbAHsAKwDP/3b/Ov86/z3/cv+0//X/KAAoAFYAkADMAAIBLwEvAS4B9gCmADgAwf9+/37/b/9r/2z/Xf9A/0D/P/9V/2//lf+z/7P/tP+v/6b/lv+r/6v/+/9dALgAAgEoAToBOQFCATQBFwHuAJ4AnQA2AMn/Tf/m/sH+wf7E/uP+E/82/1b/Vv+I/7v/8P8yAGAAbgBuAHAAWQAyACoARgBGAGcAggCLAHwAbQBsAF8ASgA6ACoACgAKAOD/q/9r/0f/Uv9w/3D/nP/K/+v/DAAvAC8ARQBVAGAAUAAsACwA+f+y/3b/YP9o/2n/g/+r/9f/DgBXAJoAmgDQAP4ACwHwAMgAyACHAC8A4f+l/3v/e/9k/1L/T/9j/3D/cP98/5P/p/+v/7X/qv+q/5X/nP/I/wgAUgBSAJUAywAEATIBRwFHAUkBMgH0AJ4AOAA4AL//T/8C/8/+uP7A/sD+0P7x/iz/bv+5/7n/EABUAIEAngCeAJ4AjACBAIMAjACQAJAAfwBfAEMAKwAXABMAEwAJAPD/z/+h/2v/a/9K/0z/Zv+N/7H/sf/J/+b/CwA0AGYAZgCXAKwAoAB3ADQA8//z/8n/tP+v/6f/lP+U/4f/j/+s/+X/LgAuAGsAjgCUAHsAVABUADUAJwAkAB0AAgDd/93/vv+n/6X/vv/X/9f/3//X/7j/jf9z/3P/dv+X/87/AAAkACQAQQBeAIEAsADiAP8A/wD3AMIAbQAYANX/1f+o/5D/d/9S/zL/M/8o/zL/WP+U/9H/0f8CACUANAA8AEUAUABPAGEAbgBsAF8ATwBPAD4AMwAyADIALAAsABsA/P/V/7H/mv+a/5L/k/+U/5X/nv+t/63/xv/s/xkAQQBeAF4AaQBjAFIAPwAtAC0AHAAHAPD/2v/K/8r/wv/H/9f/6v/7/wYABgALAAwADAAKAAcABwACAPr/8//v/+7/7v/y//r/AQAHAAoACgAMAAsACgAHAAIA/P/8//b/8//y//T/+P/4//3/AQAFAAcACAAIAAgABwAFAAUAAwADAAEA/f/4//X/8//z//P/9v/4//f/9P/y//L/8//5/wEACAAMAAwACgAHAAYABgAIAAgACQAFAP//+f/2//f/9//7////AAAAAP/////+//7//v/+///////+//7//v/+/////////wAAAQACAAIAAgACAAIAAQAAAP////////////////////////////8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAAAAAAAAAAAAAAAAABAAAAAAABAAAAAAABAAEAAAAAAAEAAQAAAAEAAQABAAAAAQABAAEAAQABAAEAAAABAAEAAQABAAEAAQAAAAAAAQABAAEAAQABAAEAAQABAAEAAAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAAABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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yf/U/9v/9P8wAHAApgDSAOcA5ADXAL4AmwB1ADwA8/+t/2j/LP8Y/yX/PP9a/3j/lf+7/+b/EQA7AFcAWABRAEEAKgAkADcARgBLAE0ARQA7ADcAMAAqACMACADl/77/jv91/4b/pv/D/9z/7P/4/wsAJwBEAE8APwAWAOb/uf+a/5z/t//Z//r/FAArAEkAZwCCAJgAmAB7AFMAHADg/7//t/+1/7b/r/+g/6D/q/+4/8v/2v/a/9j/1P/L/9b//f8tAFoAfgCQAJkAnQCWAIcAcwBMABoA5f+p/3f/Zf9n/3b/jf+e/67/xv/f//j/GAAuADUANgArABgAFAAiADEAPgBDADsANAAtACMAHAAUAAUA8f/Y/7n/qP+t/7v/0P/m//b/BgAWACAAKAAtACYAFQD8/9v/v/+1/7n/xf/Y/+3/BwAoAEgAYQB3AH0AcABdAD8AFgDx/9X/wv+3/6//rv+3/73/w//O/9f/2v/d/9j/zv/S/+b/AwAmAEUAXQB3AIwAlgCXAIwAbwBIABoA4v+v/4z/df9r/27/dv+F/6D/vv/g/wcAJgA6AEcARwA/ADoAOwA/AEEAOQAqAB4AEwAKAAgABAD5/+r/1v+9/6//sP+7/83/3f/o//T/BQAXAC0AQwBMAEcANAAXAPr/6P/f/9z/2f/R/8v/zv/b//T/FAAuAD4AQAA1ACQAFwARABAADQABAPH/4//a/9n/4//u//L/7v/h/8//xP/F/9P/6/8AAA8AHAAoADcASwBgAGwAaQBSAC4ACgDu/9v/0f/G/7f/qf+l/6n/uv/T/+z/AQAPABYAGQAcACEAKAAuAC0AJwAhABkAFQAVABQAEgALAP7/7v/g/9b/0//T/9T/1P/Y/97/6P/4/woAGgAmACsAKAAhABkAEgALAAMA+f/x/+r/5//p/+//9//+/wIABAAFAAUABAADAAEA/v/7//n/+f/6//3/AAADAAQABAAEAAQAAwABAP///P/7//v/+//9////AAACAAMAAwADAAMAAgACAAEAAAD///3//P/7//v//P/9//z//P/7//v//f8AAAMABAAEAAMAAgACAAMAAwACAP///f/8//3//v///wAAAAAAAP///////////////////////wAAAAAAAAAAAQABAAEAAQAAAAAAAAAAAP//////////AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"];
  function birthBuffer(ctx,bank,hero,tier){
    const dry=(bank['gugakchild'+hero]??=instrument(ctx,'child',hero)).getChannelData(0);
    const bytes=atob(birthClips[tier-1]),n=bytes.length/2;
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
  let births=null;
  function flushBirths(){
    const batch=births;births=null;
    if(batch&&GAME.on&&!GAME.over)accent('child',batch.p,batch.count);
  }
  function collectBirth(count,p){
    if(!births){
      births={p:null,count:0,gain:-1};
      const batch=births;
      queueMicrotask(()=>{if(batch===births)flushBirths()});
    }
    births.count+=Math.max(1,count||1);
    const g=SFXWindow.gain(p);
    if(g>births.gain){births.gain=g;births.p=p?{x:p.x,z:p.z}:null}
  }
  function accent(key,pos,count=0){
    if(theme()==='original'||!PERF.coreSix)return;
    const o=io();if(o&&gapOk(key,key==='earth'?.28:.19))return energy(o,o.ctx.currentTime+.004,key,count,1,null,pos);
  }
  // Attack and ostinato share one cached buffer. Only its last phrase loops.
  const boostIntro=.18;
  function boostPhrase(ctx,hero,up){
    const sr=ctx.sampleRate,tau=2*Math.PI,step=.12;
    const intro=Math.round(sr*boostIntro),cycle=Math.round(sr*step*12);
    const buf=ctx.createBuffer(1,up?intro+cycle:Math.round(sr*.39),sr);
    const data=buf.getChannelData(0);
    // Gayageum, haegeum, geomungo, sogeum, yanggeum, janggu, pyeonjong, ajaeng.
    const base=[294,247,147,523,370,174,220,110][hero];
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
      const f=base*Math.pow(2,semi/12),start=Math.round(at*sr);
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
        data[i]+=.17*Math.min(1,t/.004)*Math.exp(-t/.065)*(Math.sin(3.01*p)+.66*Math.sin(4.02*p)+.43*Math.sin(6.07*p));
      }
    }
    for(let i=0;i<data.length;i++)data[i]=.94*Math.tanh(data[i]);
    return buf;
  }
  function boostGuard(){
    if(!turbine?.loop)return;
    if(!PERF.coreSix||!GAME.on||GAME.over||document.hidden||theme()!=='gugak'||
       turbine.hero!==sel||turbine.ctx.currentTime-turbine.last>.26||!MUSIC.sfxIO()){
      fadeEngine(turbine.ctx.currentTime);prevBoost=false;
    }
  }
  // Render once per context. One shared pad for kids, one lowered instrument per hero.
  function contactBuffer(ctx,bank,hero,voice){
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
  // Opt-in combat mix. Menu, isolated auditions and normal links stay unchanged.
  const mixTrial=typeof location!=='undefined'&&new URLSearchParams(location.search).get('mix');
  const padTrial=mixTrial==='pad'||mixTrial==='parent';
  const quietKids=()=>mixTrial==='parent'&&GAME.on&&!GAME.over;
  const padCombat=()=>padTrial&&GAME.on&&!GAME.over;
  function energy(o,t,key,kind=0,level=1,ally=null,pos){
    if(!SFXWindow.take(o.ctx,pos,ally===null?key:'ally')){if(key==='stop')fadeEngine(t);return false;}
    const engine=key==='start'||key==='stop', up=key==='start';
    const pitch=[294,247,330,220,370,174,196,147][kind]||294;
    const blade=key==='draw'||key==='fold'||key==='cut'||key==='cleave';
    const padHit=key==='hit'&&kind==='pad';
    if(padHit)kind='kid';
    const style=theme(), themed=!blade&&style!=='original';
    const voice=key==='spread'||key==='fire'?(kind===2?'giant':'fire'):
      key==='hit'&&(kind==='kid'||kind==='large')?kind:key==='break'&&kind==='special'?kind:key;
    const birth=style==='gugak'&&key==='child'?Math.min(2,Math.ceil((kind||3)/3)):0;
    if(style==='gugak'&&['child','hit','kid','large'].includes(voice))kind=ally??sel;
    const finish=style==='gugak'&&key==='cleave';
    const musical=engine&&style==='gugak',hero=musical?sel:0;
    const contactId=padHit?'padKid':style==='gugak'&&key==='hit'&&ally===null?(voice==='kid'?'padKid':'ownContact'+voice+kind):null;
    const id=contactId?contactId:birth?'birth'+kind+'-'+birth:finish?'finish'+kind:musical?'boost'+key+hero:themed?style+voice+(voice==='fire'||voice==='giant'||style==='gugak'&&['child','hit','kid','large'].includes(voice)?kind:''):key+(blade||key==='fire'?kind:'');
    const ctx=o.ctx, rate=ctx.sampleRate;
    if(!powers.has(ctx)) powers.set(ctx,{});
    const bank=powers.get(ctx);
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
    if(musical&&!bank[id])bank[id]=boostPhrase(ctx,hero,up);
    if(contactId&&!bank[id])bank[id]=contactBuffer(ctx,bank,kind,voice);
    if(birth&&!bank[id])bank[id]=birthBuffer(ctx,bank,kind,birth);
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
    // Shorter, darker ally contact, including mirror matches.
    if(ally!==null&&key==='hit'){
      src.playbackRate.value=padHit?1:.81;
      level*=1.1;
    }
    // Keep original reference levels. PHYSFX values now drive the core mixer too.
    const cfg=C();
    level*=key==='hurt'||key==='earth'?cfg.hurt/.777:key==='empty'?cfg.walnut/.86:engine?cfg.boost/.35:blade?1:key==='break'?cfg.kill/.6:key==='hit'?cfg.imp/.7:cfg.launch/.35;
    level*=SFXWindow.gain(pos);
    if(finish)level*=(kind===4?1.94:1.38)*cfg.imp/.7;
    else if(key==='hit'||key==='break')level*=ally===null?(voice==='kid'?2.4:1.65):1;
    else if(key==='fire'||key==='spread')level*=.63;
    if(key==='empty')level*=.52;
    if(engine)level*=up?.82:.42;
    if(key==='child')level*=.72;
    const out=(key==='fire'||key==='spread')?shotOutput(ctx):bus;
    if(engine){
      if(up){
        const gain=shotOutput(ctx).gain;
        gain.cancelScheduledValues(t);
        gain.setTargetAtTime(.56,t,.005);
        gain.setValueAtTime(.56,t+.14);
        gain.linearRampToValueAtTime(1,t+.32);
      }
      fadeEngine(t);
      const g=ctx.createGain(); g.gain.value=level; src.connect(g); g.connect(bus);
      if(musical&&up){
        g.gain.setValueAtTime(level,t+boostIntro*.8);g.gain.linearRampToValueAtTime(level*.52,t+boostIntro+.09);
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
    stopTurn();
    if(!PERF.coreSix||!PERF.bladeSound||!GAME.on||GAME.over||!cycleStrike())return;
    if(theme()==='gugak')return variation(open?'create':'dismiss',typeof skillOf==='function'?skillOf():'sword',null,true);
    const o=io();
    if(o)energy(o,o.ctx.currentTime+(open?.003:.075),open?'draw':'fold',sel);
  }
  function allyCue(unit,key,kind,pos){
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
    if(quietKids()){if(orbit)stopOrbit();return;}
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
    if(action==='bounce'&&quietKids())return;
    if(!PERF.coreSix||!GAME.on||GAME.over||document.hidden||theme()!=='gugak'||!SFXWindow.near(pos))return;
    const o=io();if(!o)return;
    const ctx=o.ctx,hero=sel;
    const weapon=skill==='sword'||skill==='shield';
    const draw=weapon&&action==='create',burst=action==='dismiss';
    const edge=draw&&hero===4;
    const ringDraw=draw&&hero===1;
    const ring=hero===1&&skill==='shield'&&action==='strike';
    const sia=hero===2&&skill==='sword'&&action==='strike';
    const ajaeng=hero===7&&action==='strike';

    const shape=burst?['burst',1,.73,1]:edge?['edge',1,.96,1.16]:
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
    const base=bank[id]??=(edge||ajaeng||part==='hit'?instrument(ctx,edge?'yangEdge':part==='hit'?'bladeContact':part,hero):hold?boostPhrase(ctx,hero,true):instrument(ctx,child?'child':hero===2?'giant':'fire',hero));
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
      const name='skillImpact'+hero;
      if(!bank[name]){
        const low=(bank['gugaklarge'+hero]??=instrument(ctx,'large',hero)).getChannelData(0);
        const top=base.getChannelData(0),hz=ctx.sampleRate;
        const mixed=ctx.createBuffer(1,Math.round(hz*.88),hz),out=mixed.getChannelData(0);
        for(let i=0;i<out.length;i++){
          const j=i*.65,n=Math.floor(j),body=(low[n]||0)*(1-j+n)+(low[n+1]||0)*(j-n);
          out[i]=Math.tanh(1.32*body+.91*(top[i]||0))*Math.min(1,(out.length-i)/(.065*hz));
        }
        bank[name]=mixed;
      }
      src.buffer=bank[name];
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
    const weight=burst?(hero===6?.79:.68):support?.62:handling?(edge?.65:.9):!impact?.42:melee?(hero===1?1.68:hero===2?1.55:1):1;
    const level=SFXWindow.gain(pos)*amp*weight*(impact?1.55:1)*(child||action==='strike'?C().imp/.7:hold?C().boost/.35:C().launch/.35);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+(ringDraw?.075:handling?.032:.004));
    if(draw||burst||impact)g.gain.setValueAtTime(level,t+dur*(support?.21:.48));
    g.gain.linearRampToValueAtTime(0,t+dur);src.connect(g);g.connect(bus);
    src.start(t,offset);src.stop(t+dur);
  }
  let chargeState=null;
  function chargeSounds(){
    if(!GAME.on||GAME.over||typeof player==='undefined'||theme()!=='gugak'){chargeState=null;return;}
    const full=[fuel>=.999,tankOf(player).p>=tankMax(player)*.999];
    if(chargeState)full.forEach((ok,i)=>{if(ok&&!chargeState[i])variation(i?'ammoFull':'fuelFull')});
    chargeState=full;
  }
  function instrument(ctx,voice,hero){
    if(voice==='giant'&&hero===2)return tradBuffer(ctx,'taeulMain');
    return themeBuffer(ctx,'gugak',voice,hero);
  }
  function coreCue(key,kind=0,pos,level=1){
    if((key==='child'||key==='roll'||key==='flight')&&quietKids())return;
    if(!SFXWindow.near(pos))return;
    if(key==='child'&&theme()==='gugak'){collectBirth(kind,pos);return;}
    if(key==='child'||key==='earth'){accent(key,pos);return;}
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
      case 'hit': if(gapOk(key,.18)) energy(o,t,key,kind,level,null,pos); break;
      case 'cut': case 'cleave': if(gapOk(key,.12)) energy(o,t,key,sel,1,null,pos); break;
      case 'cardPick': play(523,587,.135,.12);sine(o,bus,t+.047,784,784,.21,.067);break;
      case 'cardUse': play(330,392,.18,.114);sine(o,bus,t+.042,494,494,.25,.088);sine(o,bus,t+.085,659,660,.37,.076);break;
      case 'hurt': if(theme()!=='original'){energy(o,t,key);break;} play(245,65,.34,C().hurt); break;
      case 'break': if(gapOk(key,.23)) energy(o,t,key,kind,1,null,pos); break;
      case 'spread': case 'fire': if(gapOk(key,.24)){if(energy(o,t,key,kind))ornament('tail',t+.041,C().launch*.85);} break;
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
    if(!PERF.coreSix||!GAME.on||GAME.over||RLM!=='tank') return;
    const need=cost(MAINVOL,sel), left=tankOf(player).p;
    if(left>=need) dry=false;
    else if(!dry){ dry=true; coreCue('empty'); }
  }
  function boostChange(active,side=false){
    if(!PERF.coreSix||!GAME.on||GAME.over||document.hidden)return;
    active=active||(side&&theme()==='gugak');
    if(active===prevBoost){
      if(active&&turbine?.loop)turbine.last=turbine.ctx.currentTime;
      return;
    }
    prevBoost=active;coreCue(active?'start':'stop');
  }
  function resetCore(){ births=null; SFXWindow.reset(); chargeState=null; stopWind(flute);flute=null;stopOrbit(); stopTurn(); spinStop();
    if(turbine) fadeEngine(ctxRef.currentTime);
    dry=false; prevBoost=false; cand.launch=cand.imp=cand.kill=null; splitM.clear();
    if(boostV&&ctxRef){
      const {h,h2,hg}=boostV, t=ctxRef.currentTime;
      hg.gain.cancelScheduledValues(t); hg.gain.setTargetAtTime(0,t,.01);
      h.stop(t+.05); h2.stop(t+.05); boostV=null;
    }
    boostWas=false;
    if(fly) fly.g.gain.value=0;
  }





  // 하늬 회오리. 한 바퀴마다 네 번 스치는 맥동을 1초 주기로 합성.
  const spinBuffers=new WeakMap();
  let spinVoice=null,flute=null;
  const winds=new WeakMap();
  function windLoop(ctx,id){
    if(!winds.has(ctx))winds.set(ctx,{});
    const bank=winds.get(ctx);if(bank[id])return bank[id];
    const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),a=buf.getChannelData(0);
    for(let i=0;i<a.length;i++){
      const t=2*Math.PI*i/a.length;
      if(id==='spiralDaegeum'){
        // Fixed D4, integer cycles across the two-second seam. Only breath intensity turns.
        const q=587*t,breath=.5+.5*Math.cos(6*t+.16*Math.sin(2*t));
        const bore=Math.sin(q)+.24*Math.sin(2*q+.17)+.085*Math.sin(3*q)+.026*Math.sin(4*q);
        a[i]=(.083+.105*breath)*bore;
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
      const color=style?windSource(ctx,style,p||bus,t,rate):null;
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
  setInterval(()=>{ boostGuard(); orbitGuard(); turnGuard(); if(PERF.coreSix){spinUpdate();chargeSounds();return;} spinStop(); if(!on()){ if(fly&&ctxRef) fly.g.gain.setTargetAtTime(0,ctxRef.currentTime,.1); return; } if(!(C().mute||'').includes('motion')) motion(); if(C().gaugeOn&&!(C().mute||'').includes('gauge')) gauges();
    const mu=C().mute||''; if(cand.launch){ if(!mu.includes('launch')) launch(cand.launch); cand.launch=null; } if(cand.imp){ if(!mu.includes('imp')) impact(cand.imp); cand.imp=null; } if(cand.kill){ if(!mu.includes('kill')) kill(cand.kill); cand.kill=null; } if(splitM.size){ let best=null; for(const g of splitM.values()) if(!best||g.n*(g.mine?2:1)>best.n*(best.mine?2:1)) best=g; splitM.clear(); if(best&&best.n>=2&&!mu.includes('split')) split(best); } },50);   /* mute: 점검용으로 소리 종류 끄기 */
  function wrap(name,fn){ const f=window[name]; if(typeof f!=='function') return; window[name]=function(){ const r=f.apply(this,arguments); try{ if(on()) fn(r,arguments); }catch(e){} return r; }; }
  function wrapB(name,fn){ const f=window[name]; if(typeof f!=='function') return; window[name]=function(){ try{ if(on()) fn(arguments); }catch(e){} return f.apply(this,arguments); }; }
  setTimeout(()=>{
    wrap('gameStart',resetCore);
    // The last volley shatters the turret. Cleanup and cancelled charges are silent.
    wrapB('turVolley',a=>variation(a[3]?'dismiss':'strike','turret',a[0]));
    wrapB('escBreak',a=>variation('dismiss','escort',a[0].o.position));
    wrapB('cloneBreak',a=>variation('dismiss','turret',a[0].o.position));
    wrap('onHit',(r,a)=>{const b=a[0];if(r&&b?.kid&&b.owner===player&&b.life===0&&b.max===.9)variation('bounce','',b.p)});
    function shotSound(unit,kind){
      if(!PERF.coreSix||padCombat())return;
      const key=kind===5?'spread':'fire';
      if(unit===player) coreCue(key,kind); else allyCue(unit,key,kind);
    }
    wrap('fire',(_,a)=>shotSound(a[2],a[0]));
    wrap('fireAtt',(_,a)=>shotSound(a[0],a[1]?.t));
    wrapB('gameHit',()=>{if(PERF.coreSix)coreCue('hurt')});
    wrap('kidSplit',(children,args)=>{if(PERF.coreSix&&children?.length&&args[0]?.owner===player)coreCue('roll',0,args[0]?.p)});
    wrap('spawnBullet',(b)=>{ if(PERF.coreSix){ if(b?.kid&&b.owner===player)coreCue('child',b.n||1,b.p);return; } if(b&&b.kid){ const ow=b.owner||'x', g=splitM.get(ow)||{n:0,p:b.p.clone?b.p.clone():b.p,mine:b.owner===(typeof player!=='undefined'?player:null)}; g.n++; splitM.set(ow,g); return; } if(!b) return; const w=wt(b), s=sp(b), E=w*w*w*s*s; if(!cand.launch||E>cand.launch.E) cand.launch={E,w,s,p:b.p.clone?b.p.clone():b.p}; });
    wrapB('onHit',(a)=>{ if(PERF.coreSix){ return; } const b=a[0], m=a[1]; if(!b||!m) return; const w=wt(b), s=sp(b), E=(b.kid?.3:w*w*w)*Math.max(1,s*s)*mt(m); const sr=typeof spdR==='function'?spdR(b):1;
      if(!cand.imp||E>cand.imp.E) cand.imp={E,w,kid:!!b.kid,m:mt(m),sr,p:{x:m.p.x,z:m.p.z}}; });
    { const f=window.hitMeteor; if(typeof f==='function') window.hitMeteor=function(m){ const alive=m&&!m.dead, hp=m?.hp, unit=CUR; const r=f.apply(this,arguments); if(PERF.coreSix&&alive&&(m.hp<hp||m.dead)){
      if(quietKids()&&(arguments[2]==='fragment'||(typeof HITB!=='undefined'&&HITB?.kid)||(typeof KIDHIT!=='undefined'&&KIDHIT)))return r;
      const ownShot=typeof HITB!=='undefined'&&HITB&&HITB.owner===player;
      // A distant lethal shot gives contact feedback only. Keep the explosion local.
      if(padCombat()&&typeof HITB!=='undefined'&&HITB){
        if(ownShot){
          if(SFXWindow.gain(m.p)<.55)coreCue('hit','pad',undefined,.55);
          else coreCue('hit','pad',m.p);
        }else allyCue(HITB.owner,'hit','pad',m.p);
      }else if(ownShot&&(!SFXWindow.near(m.p)||(!m.dead&&m.hp>0&&SFXWindow.gain(m.p)<.55))){
        coreCue('hit',HITB.kid?'kid':m.r>=3?'large':0,undefined,.55);
      }else if(SFXWindow.near(m.p)){
      const key=m.dead||m.hp<=0?'break':'hit'; if(unit===player&&theme()==='gugak'&&m.escT===SIMT+.3&&skillOf()==='escort')variation('strike','escort',m.p);else if(unit===player&&PERF.bladeSound&&WPNCTX&&cycleStrike())(theme()==='gugak'&&key!=='break'?variation('strike',skillOf(),m.p,true):coreCue(key==='break'?'cleave':'cut',sel,m.p)); else {
      const detail=key==='break'?(m.mx||m.r>=3?'special':0):
        (typeof HITB!=='undefined'&&HITB?.kid?'kid':m.r>=3?'large':0);
      if(unit===player)coreCue(key,detail,m.p);else allyCue(unit,key,detail,m.p);
    }}} try{ if(!PERF.coreSix&&on()&&alive&&m.dead){ const E=mt(m); if(!cand.kill||E>cand.kill.E) cand.kill={E,m:mt(m),p:{x:m.p.x,z:m.p.z}}; } }catch(e){} return r; }; }   /* 맞기 전 살아 있다가 맞고 죽으면 격파 */
  },0);
  // Audition existing non-core sounds without changing live mode switches.
  function audition(key,kind){
    const o=io();if(!o)return;
    const f=C().gaugeHz[kind];
    if(key==='tick')gTick(o,f*Math.sqrt(2),.5);
    if(key==='full')gFull(o,f);
    if(key==='move')passTone(o,PL,C().moveDur,C().moveHi,C().moveLo,C().moveVol);
    if(key==='tail')launch({w:2,s:18,p:PL});
    if(key==='kid'||key==='light'||key==='heavy')impact({kid:key==='kid',w:key==='heavy'?2:1,sr:1,m:1,p:PL});
    if(key==='motor')motion();
  }
  return {flushBirths,variation,on,audition,magnetSound,coreCue,allyCue,turnGuard,spinUpdate,split,bladeEdge,bladeTurn,ammoCheck,boostChange,resetCore};
})();
