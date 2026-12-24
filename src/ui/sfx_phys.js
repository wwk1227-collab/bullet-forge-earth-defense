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
  const birthClips=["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AAAkACQAQQBeAIEAsADiAP8A/wD3AMIAbQAYANX/1f+o/5D/d/9S/zL/M/8o/zL/WP+U/9H/0f8CACUANAA8AEUAUABPAGEAbgBsAF8ATwBPAD4AMwAyADIALAAsABsA/P/V/7H/mv+a/5L/k/+U/5X/nv+t/63/xv/s/xkAQQBeAF4AaQBjAFIAPwAtAC0AHAAHAPD/2v/K/8r/wv/H/9f/6v/7/wYABgALAAwADAAKAAcABwACAPr/8//v/+7/7v/y//r/AQAHAAoACgAMAAsACgAHAAIA/P/8//b/8//y//T/+P/4//3/AQAFAAcACAAIAAgABwAFAAUAAwADAAEA/f/4//X/8//z//P/9v/4//f/9P/y//L/8//5/wEACAAMAAwACgAHAAYABgAIAAgACQAFAP//+f/2//f/9//7////AAAAAP/////+//7//v/+///////+//7//v/+/////////wAAAQACAAIAAgACAAIAAQAAAP////////////////////////////8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAAAAAAAAAAAAAAAAABAAAAAAABAAAAAAABAAEAAAAAAAEAAQAAAAEAAQABAAAAAQABAAEAAQABAAEAAAABAAEAAQABAAEAAQAAAAAAAQABAAEAAQABAAEAAQABAAEAAAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAAABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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yf/U/9v/9P8wAHAApgDSAOcA5ADXAL4AmwB1ADwA8/+t/2j/LP8Y/yX/PP9a/3j/lf+7/+b/EQA7AFcAWABRAEEAKgAkADcARgBLAE0ARQA7ADcAMAAqACMACADl/77/jv91/4b/pv/D/9z/7P/4/wsAJwBEAE8APwAWAOb/uf+a/5z/t//Z//r/FAArAEkAZwCCAJgAmAB7AFMAHADg/7//t/+1/7b/r/+g/6D/q/+4/8v/2v/a/9j/1P/L/9b//f8tAFoAfgCQAJkAnQCWAIcAcwBMABoA5f+p/3f/Zf9n/3b/jf+e/67/xv/f//j/GAAuADUANgArABgAFAAiADEAPgBDADsANAAtACMAHAAUAAUA8f/Y/7n/qP+t/7v/0P/m//b/BgAWACAAKAAtACYAFQD8/9v/v/+1/7n/xf/Y/+3/BwAoAEgAYQB3AH0AcABdAD8AFgDx/9X/wv+3/6//rv+3/73/w//O/9f/2v/d/9j/zv/S/+b/AwAmAEUAXQB3AIwAlgCXAIwAbwBIABoA4v+v/4z/df9r/27/dv+F/6D/vv/g/wcAJgA6AEcARwA/ADoAOwA/AEEAOQAqAB4AEwAKAAgABAD5/+r/1v+9/6//sP+7/83/3f/o//T/BQAXAC0AQwBMAEcANAAXAPr/6P/f/9z/2f/R/8v/zv/b//T/FAAuAD4AQAA1ACQAFwARABAADQABAPH/4//a/9n/4//u//L/7v/h/8//xP/F/9P/6/8AAA8AHAAoADcASwBgAGwAaQBSAC4ACgDu/9v/0f/G/7f/qf+l/6n/uv/T/+z/AQAPABYAGQAcACEAKAAuAC0AJwAhABkAFQAVABQAEgALAP7/7v/g/9b/0//T/9T/1P/Y/97/6P/4/woAGgAmACsAKAAhABkAEgALAAMA+f/x/+r/5//p/+//9//+/wIABAAFAAUABAADAAEA/v/7//n/+f/6//3/AAADAAQABAAEAAQAAwABAP///P/7//v/+//9////AAACAAMAAwADAAMAAgACAAEAAAD///3//P/7//v//P/9//z//P/7//v//f8AAAMABAAEAAMAAgACAAMAAwACAP///f/8//3//v///wAAAAAAAP///////////////////////wAAAAAAAAAAAQABAAEAAQAAAAAAAAAAAP//////////AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA","AADx/+z/2P/y/wIAUQBTAHIAawDvAJsAOwAdAH//oP/2/k7+Z/61/gD+5v1K/xUAJf8JASACuAKmBUIFzwUqBqoDhP8W/l/7W/tj+0b/tADaAaQCJgD5/97/Zv2p+rv7ivpk+VD6BP4oADIAVwIPB88ICgmCCysKJAuqB04DaQHn+yD4XPjB+hH+avxv+1X8//it+hH8IfwAA7ACUgQXAbj+0P+5+8f/l/9Y/0wEAAJGAmQCzgGXBOIIbAqcCsUFRAMS+jT3iPTl8P7tu+/C8I3zxPfG+QsG4BA3FKUQ9BJ+DPYFYAK3+7v5Dvu49m/5Sfmy+En56Pxt/E39IwMsBFQDrwacAd//Bf+Y+739AvwMAB4C6wPlAngCbARLBZoDAwj9Bl0HUgQk///8gvR98dXzl/VF+Q37Af0mASUBPQTQCSkHeQnoBloIDQZZBqEBTf1i/HD2/vhD/aYABACe+9f7oP30+z3+Gf1uADQDJv90/GD9xvwG/Jz/fQI7B/AKaQZcB1kCLwDT/Kr5fvmq9lT0gfmM9875oQD/A6sKYw3XCJ8MTwmKBTMAiPja9azxdvH088H1ZPgC/4wFAgilBb4GEAR2AhwBhQCKABUAXAEN/Vf+eP0wAaQAcgK+AAUA2P6Q/Mf9eQCDAqsESgdpAxUC6vy/9tjwdO9784b4v/xMAw0GqQigDG0Jwgz1DH4KqQquAwgCmv2P+Er4/vKE9JT2ZPjm+5P8a/3r/cv/RATVBDcHKgraCTIFIAPe/cP4FfcF9ZT3MfiL+swCVgVmCX8MNw4eD3USFQ3rA0b74O/B6kXniua76iX5uQDBBPIGUAwzEFgQ+xCbENIPWQ3yBSL9nfim9CP2fPob/CsBsv6C/VP9f/oL+HP4Jfkg+Z/8sQL4BMIFAAp1C3QKSwktCu8HtgWLAej8ufue+XL6Rvy9/S//jP5G/vT8hvnH+Kr1JPST9sj8JAGvCCYJIQ5jDNANqQoqCK4G6AKk+xf25/Gn7ZvvyfL1AMYGIQ7jDqcNSwjOA/b+KPk/9bX0r/VP9XH50P0zAxYF3AnoDJoLxwx2C40GkAG1+pj1MfRA9I72mP7s/k4CfQBhA5YGXwdMB8EFMwR/A1gBzf2R+kj2LPbD+GD3CPwN/DX8Pf+pAB4GggqzCu0OshKGEXMLAQbQ/Tb1YO8V60rp+ujG6m/x4PRC+LUCgg+BE9wVBxdOD1kGO/6W+v73e/ZJ+Xz3Lfzl+zL+7vxC/BkAzwKnBfMIaAdpBnMFZf8k/6r/7/17/hH9Yv0A+733FvcG99T5L/sKAS8GrApdDMcLdAnuAVf/1/vX/e7/dwDMAm4BSv7+/WL5aPmO+eH5VPoi/gj+2v6H/Dn+WAAbALwEIwhvB0YGzQf7BugGuAY4ArH/DvvW+1b7Xvpz+5X7+/T+9in8WvzC/Mn9Uv+i/Zr79/z++zYDMAr4CgwNuA9ODIAIBwdk/m79uP0J/4f77vn6+V32YfFX8FnzfvcM+JL+ywEdCasKEg7ZDmwOnRDnDjYJuATN/DP2MPHq7XHtaPM59rn4T/zuBA0JYQukEpgU3hPxEesFZ///9l/nOeZs7xz08/q3AqoFFgsPClQK4gszDOoLVg+7C9sBGf7L/ZT7F/hJ+Ej2wPKP8qHwEvMU9yD4dwGpDCsV8xQAFB4OYAbv/1X7+/Fe767uNO/w89r1bQCTApMIiBH4EykWDharC5IEP/ih7x/tWu7u7V74APtUAEH+SgHgBJwF3wYjCtYJDQcPBoMBLwGZAUgDNwfSBfIDdATY/L366PpG9cnzb/QY8VD0sfdXANUFjQYICr8J5gcxB1YGT/8CARQAwvzuAe8CVQfpBoIDIAIg/nn5A/cF9HfzOvf7+zn9zgMOBdkF0gcoBSsFkAJQ/uD9IPrh+9b7xPgV+WL4C/lw/AoFzQwNEe8RRxLCCTEBYftl9ULxC+9g8ef1bvp3AX4GgwdWCjcLagQ0AzgAxfmG+Bz3CPeX/MMDgQffCtwFwAV1BPr+t/9oAjsAXv3L/uT6wftv+Cr1sfZc+NX7SP8YA0QDQwU3BDgDEAeXB5MLZhBwEQ4PTQVV+ZP0jenm5XjnjOk38FT1evkPAZIEeQr3F7YXnRKnD2YGZf79+qb1T/f2+ZT35vkW/e32l/q79PH5a/u+/5kFEgaDBcIHAgvACBYJygXCBvEEZfwl9xn2HfKB9Nn1lPyvA6cFuwY5B98CnQAp/k39fgC/A2IEogZKB0sIfgqgBr0GOgMH/Tv5XPT799H1W/d6/Dj6c/tT/+cBHwmPBrUGCQpQCTUKqQhLA8MCOv1d/Y71nvJ/9Y3z2fq+/Lb/6QT3BLEElANg/84B7AS0B8oEgAR/A6/7+fXm7+/r4+ul7tT7CwOgCy4OMBcsG0MUwAuxBGX42O367wfsXPhn+zUAHwPpAoEApAQZCoMF1wDJ/4z6svV892jvLfMu9w37ugLeBlUJSBHzE7oVAxZOGJoQUgHk/b3yZOzM8fnxwfwH9xv0Nvdp+N3+Jf8DAUYHGw21D6QbLBIfEE0HlfwN9W30U+3Z5jXm4OFI7V/2fwKfDt4WZxOAEpMI4wL9/M34zvmd9Z7vTvNu9sn3DALaCDAVDxtiEt8QpQb3/WT2Ju0h6tjpfeb76DrsSPdM/98EshEZExISjxVNET8J6QIX+Sr3YPaQ+CIBeAI6BigHeAaLA4v/nAHv/GD4cfla+9H8SP0TAT34qva18jH2UvHY9sf0OvdHAlAKPhVtGOYaOhd8C9j/Efr07ivuE+s77db2L/6zArEKeQgeCQsLuQRkCkYGCwOCAZv3GvmI9BL0mfM67OHrE/HQ8vH69gwSEvQYQxeMFXEL0gXWBTj/K/uV+MD2oPMF94/3xPlF+Hr/3AZVCLAJnAg+CKwK3gmrBTb+RvCV663mbuk06FD0qgg8Eh0aIB6pGWYSbAQl+/n1o/RRALYAfgOxB6z+3f80BLgFZQw1ChYHRwYqBWf+Nvu09tv0j/AN8e3yXu6f8hb2APcFAN4K1ww2FE4XXxKZClQDowGj/k39DQCB/PL9gfcJ8ZTzpu8D+5j7ZATLC3UPXAp0Co0ESAYCAHL6QPZL80nute608Tr30PtDAdMNIhFqE8oQfQcK/wH9D/nK+NX76wmKCWkIyAq+BjQKSQn3BSMHsQBp+erzwOve6Q/lUeit7APywPffAWkD0w3OER4V/xkYGdwTDw7XC1cCBwJd/R/6wPg79nb2QPZn9wj3Z/Qi91r6HAEFC1cNzw8hEOELRQaU/wb3hexb4cfg8OJE6aTz1QlKD1gQyA/gETUNXwyqCJwABf2N+mD5H/yz/d0FJQKcAnQBAQOn+dL1EfQY8k/0K/sz9tL2NvvO+rv8+wLvAkUG5Q1uDUESPRH3DWQEOP0D+Er14fe0ApYA6gL8BeX8F/0Q+XYAof4CBKAFtgl7B1IH3f5y/mn2fPSr7p7xIfDI7nTwS/Jh/zgDbQpuEvATcA6TDrgLZw49C08GFAUJ/GH/Pfnq8p7zafOM7n74VQHeBcEBJAEpAcL6Kfij+Mju6PY8+Uj5HABaEtgSBhJnEe8JlgOGBqAAMPv+94fybvR49Ur5bQF+AtwCTQcHBDYJQAiEB/kHmwCFAZb+FPmx95Dzwe+e67joyO4m+LH8KgK5B7cMWhdmFpsX9hjNEkQQHQbdArL3XOuq7GrxLPrT/8IFeQj1CXEH5gYt/vH+efuK/Qf7r/Us9gP6hvZl9VH2HvZ1+uz+DAQBC68LIwu+Ci0NcQycBiACeQGm+qz7kfug98n6C/tY/HT9XvoS/rX6mvyt+Zn98fzKAFoBa/0w9gD7KP6XA+kDjg1vD5gPQAnIBdH/HvcY9lL1/Ph1AxsKlQoIDBoOQApFBwQB7/so+Fz2+PYA9yD4bfuVAEP58vUN8TnzEfb/8xD4i/wQA2wOPxK8EW0UKQxDCAMGDwZgBwsCJ/1C/rD6mfjY+DDzdvOx9ED8GPuO/cgB5f+V/9T/VAHPBJAA0wBM/fj+Sf47/Sj90vlV+ID0hPpEAPoIwwuCD14SkAz4CmUGggKM/oj5MvlH90j51f27/Zz4Rvuj8q7v5vLl7x30g/XK9R3/cQUFC2cM6wi1DPELnQxTDkYOxgzeB00JXgHh/kTzeu507ePt2/N69pv92AJAB8cD8gDIBB0GZASSCiAMfwNk/0Hyr++15Anfwd6f5rX1/AQHEKUXBBqSG6gdaxWoCs4Be/w398f33/pt+1MBN/0S/6z5+vKh70znVO4l7arxsvyUAJH94gBfBbUBgAbXCGwSPBRPEbEQERG5CjEGQv4U+zb3TPRa9c729PiN/EX5qfvEA8YH6QydDVENHQ7yDGsLOwmz/o/yquzk5oLrHujH6af0YvqTBXMQBhX3GnwXhg6QCJgIkf/eAd3+0P+8/4/+IPZz9Wvz0/hO+Gf5kPxlAvsCQ/q5+S7yyfx+/V0GxAeSBVwEXAXTApX8APsw77n3V/RDA0/+uP+wAp0I9wMnBwcLHgexCBQGNgtwB9UJAP5hAVn1o+1s8fTvuPMS8LzzffaO+U35ePKa8wL7MfuOBxgPAxHmFwYeLBtAHcsVrghS/776gPG/9UXy1vzO/8n8Vve69V3xB/UR9pH2y/wLAokM8RJdFVcO8wiC+y75c/V99aDxj/aH82r6AwNAAEkGswZ0AFQGkf8sBYUEygSnCpMDifyn80Xtw+9a9cf4eAnEDSgMIgwEBhn9i/Tf6w7o++vy8Zj59QChDM4TaBQCFUoQGgcVCj4HKQJFAYT3aflp8i/1v/tL90r7HvuV/sECKgDhCE4IMgO2AQr6XvrE75nx/uwJ6gjxNvlvAOMIVguSDJUTchaBEwQPIw9yDPsFSfnM+FrvQuua7JPppvPr/df+HAivAi8CfgHN+UUA+vy6/kEE5P6gBZAErwUZBOP5Mfhp9q34ePgIAkMDNghhCY0K3wRNBLAF5ADcAQL+AwHs/bz9evsP+pX5j/ycADf/NwE/AKH+ef3R/qT9W/mu7wf0RvSl/HkAaQp0FPMUGRfdEN4HOgJS/OX8uf62A3wOFAxEDTELFP9JAAj/ZPo2/lr5i/xI+9D+Yve58OLv1e/F6gDvQ/jN+RQDewuWD/4SZBFFCzoKQgdIBkIFDAVIC0kPUA5rDUUJmgK37DHjPOEt3YDkOemp9bn+5gNr/y4CwAHUBlADLQslCngNKAm/BoIGiwP2/JX6HQLgBvAMQQvRBk0EBP4p+STvDe0J+E74nvxkA24JwhG0E40RXBFQBtDy/Ose5KbdRtz+6WfxIP2WB44SZxHqEHAMXQrKDRARsw1yDjgVixJsEc8KhQBl95jwme0O7I/tE+wb7/XypvlkAVcKwAzyDAkO2ghyBYcB2vzE85TsI/Fv8VDytfgoBrAFcAUlBeIG9ghaCcAGRQO8BAwC9gCDBAIAXgTW/3X7s/cj/ML3hfOQ90X3wPYG8wzwyu9s8rD4xwBaCu4NpA5dFHITmBakEKEKmwVw/SD5kfHp9vv5OPmk/S4C6v/VAzgCggsLCu0PGAeOA+H1sPQa6H/ndukH7WDwIwG4BroJLgqZBGb+J/en9Hv3Av7W/+0KoxLpHmYhIB4+GbkPAAf3+ojlhujb5rzodPO1+bb66PSl9BjyLOo16H3tBOvPCBQWuBumIckpSCYMHIYQxQZE/NT8EPvn9D/3UPBa8JbwhfDG9mT3ZvZM/nn80waJAxMDqwCy+wv9uP4v+6//PAGBAOoBEwSJBg0J3QqrB+EGqgFtCJIG3AzsDqINOwsfAGD5uPSz5//q9/A/904A/gSHCiQG7v6M/y73svVT+dP+KQUABlIN4BDAD98LLvmX7y3pHefz53vydvu+AUYO/BpWGjsZTBLKC3UBw/jZ89juvPLC8i75qvrq9+sANP7V+4j3E/Qv8fHxSfpdAB7/nwqFDuETVxdoGmYWww/cBYf7oPnu+qj7Kf8YArsGTQouAzID6QDc+rj79PWr87z1E/Yu+ib0e/Vs+XX7vviD+/z8lQF7BTQCSANEA/ED0gLBB/wEFg1UCaQKUwzGDvgOxArnBB4CRPy79bT3ZPRi9YfyY/fI8mHwiPB+8YLutfFg9vv+mgZlEtYPCw0xCNgBW/u49Sr2HfjEBAYPchw6HNccFBsaAS/3W+2O6PLoy+sY+Qz9ZARzCgoGMf4C+YzofeA94uTmdvTX/EYDvg8HHSMfyiBvGPARRA1iBwoITggtCdkG0wRIAE//7/Fb72HrPud86drqNu/i+N4AAQDo/E0DGAVFCCUTPBZ8FXETTQrhB8P6e/P14oLkWOg07z39QgN8B6kOYxEXCPkA2fqZ+I/2NP9gBUMLTRGlDnULxAB79yrvT+bv7ajrEO+B/KQC2wNGAuQCTACx/5z/gAVkBc0BywDOA5sEvgQYBR0IbgXjAqgAPfta+q3+D/sLAsAL9goGD/URowvo/Yvyuusi5xnnYeeD7mP3YAW2CHoNihI6DDkKCgAn/QoEVQjFClAM8hQ/EvEQjg36Ad37FPUW69HpjexG8VnySvRR+1X6KwHu/J3+ofraAdEGegx/DhkQNAfTCH8Am/ck+QrvIvs//EwO8AsgDIcG8QS08JvxrfB59GX+vgURE1AQVBOyBjkBp/Nh6ZTi7+Xi79T5CgN3DDsPwAt7BoX+nv+f/ucBMgsCD7wYtSE1HZUduAyS/bLuguFb3HfiNOV49HT+e//l/9b4k+9X8OD0q/Kp/NUIUBQnG5wj2x06H0YUbwxd8PLp9d2r3x7jdPBY+14DdhCbFtUTGxSrDKAEavoj8xj0xfYw8WLsMOqf6kP1LPXlADcGjAm/DAMOPgwEDY8IHAhlBrMG0QJWA+gEjgGW/tH9JfaY9sv2BPPF8XjuYe2883/3NwdbEggUwRk8G0cY/Bb1BDb9FvoQ873xwO5y8Z3v1fOm7KXp9Oat4w7jreqp/VQN/h0rL+YwsjFsLBonQhcJB2X+4PaE8ojxfO0r8dztyOca5JXX0Nhe24Tgru6M+VsGXxcMHAwocyWFIawUYQX8+tv4Rvr9+94F8Aq2DNcHOAGK6efiF+F84tzur/alBQ0PChN2FcAQOQ74CvMAZvxR+Wn2j/qn+QH+h/tQ+bPtbPAR8tf2dAHODbwXhSE6IFsZcQ1DAPf4Y/Pv91P7bgSVBKcLpAW4/KjyMe6+5TTobujL9xkBEw2hE68VNhjCFSEPdgUQAtjudevE7GPyVvh9/tUAOAP4/2r/k/ph+QsCpgZ1ETcXFxh4FqMGigDf+YTvz+3E5+jqZe8P86r06gDeAZ8ETv82/4n6R/5t/8AEpgomESQRSxBBEFIPagzhAUT1sO956TPnNuW+63L52v0BAZMF4wZeCI0JhAvCDI4LmwOlBDgFrgLd/zcFOwIL/UP6evXj7o7whvMH90n9lQEzAA4AkgjGClESuBdXGt8dxhj2D1kHQ/wO8qHpM+Vk5kTm4+4o9gr97/81/jj6++2M6zHroOwg+7EGlRRmIWMuNy4PKjsgahO4BgjyaehT5Ibo6uu07yfzOvGV8QzsTOdE6DDv5fQJBCsOuBRvGc4XPxQQDosGKARZARoCMAV7BoQMUg3xDLoFMPpX8mLrTedf4z/rSfLF+eQBxgl/CnINuwNnBZ0C5wZzAiUGRwNjCUQDHAFF/Wf3rvIs+Qz8N/+pAaABb//e/Df8r/tzAJL/VwSsCM4P9w9kEsMRYw56CLH8Zusf6Jnkl+Yp8En2o/5DAcoHMAqHAvP9k/z49FcAKAGPADkF+BBdF54YKxPHC7f+ufGy7wDt+vL38kH6nwQpCikRmw7JCo0IWfww+t/v6+0k7wDwMfZ4/Tb/JQOtA2QA1AAsAMsC5AXQCZkR3xMmEB4UmBACDlMHbgAy+B3yfPHO8k7zc/uo/Lj6S/fP9RT0U/A97X70tPfBAnENxRR9G/EYjwukBrYAJvoQ7ijrU+y778f0NvuL//T8IQAnBUILXQ/iEYAVUhSlERIRkQnbB+H/OvsH86DshutZ7jDyoOt06IjiYOIl6tvyj/h8CooQxRvMJrsqZyx0JaEdYxCfAeP6s/EO7cHvQvfT+rz8gPlv8izm3dtc2pDabuOT8+IF/hCwIBwrlSyPJ/cdZBHiCKkB2vhW9zj3JvZY8LnvluwL6/3qb+8y8+j/GAdFC7kUXhMOE/YMyAzgCgsFX/4z/MbzRPJG9Az1lPT08OTtZfPw96QApAOm/1b+rANlA7UHKQ6mDRMQ0QIBBub+KfyAAwf3x/YE+hL6hPo/+JL5+PSw+DH9mwuaDxYPGwcm/qj8aPqb+df55/fA9/L8VAAVBGwJ6QGiAIsAAwH5BsUN4g87ENUOog4rCXcIvwTi+OXwJOo94wjkc+jt50npp/Pf/ZQHdBVCGB0TKQu9BqcCTv06Abn7YwJmCowQsBXQEPAJi/6B8szm3+ay6hDyq/iGAJkGeQTdAOMB/QAH+OD8rgC2Az8Q7ghTBTQG1ANmAln7ivRO8bbwZfRh/eX7sPtO+6/9tATRB0kIngwXCw0KWQjtB3INIRB9CXoF+v+P7cjroOvO8KztY+rQ8qH1S/Wi93z/KASXDK0RUSLxIx8i3R2xEJgKLwXD+8v1afE88vDxQ/mo+iz9k/dB8L/pouhI71z2/ff4/qUHHwtIFDYR6g7SBHUFvwhLCUwJFQdL/VT+Rvvz+WcCQvyl/+P6JwS7+Zb4mfA49HbsbPIu+qgEBw79DzYXEwuTCkX9YQad/sL8Yvm39f76sAAG/xUATAH6+nP6Jvm1+c77VfzkAngImg4fGdsVCBcaDoMGOANz/TD6OPqL80LwcfAe8CPwmu6x7Ijuufdk+hkELg0EElsRVxdODTgR2gcwBWrzEfQv8DP2BPkh/jADdwKXBm0IuBE5FRMUxxB4BUb8afl78uHnpOG733HgUeyC8dn9RQHGASQETgeSCc4New9RFcAVuRjHGFAUbQpDA9b4u/Rx7ljskuwr7VXvAfEI9H34wPmjArAELgShCawRaBIPFXYLbQb/BA8EVgIP+//5EfTz8YXvAu958YnvMvD99L8BjQzVERwX2xPaFigTtBQoEtcJ4AWGANj6g/lU9b73qvU28Rbuu+Up6GfoDOin7XLxpvs8DEcTGB2MIIIeAhmcEv0MYws5C10GQAN2/Hb4MvHM6xLgQ94E3r3jWu5Z8pv+ywa3CfsQLxy+IaofUhfJEjYNPghpBNb4qvUW8GLrzubc6v/sT/A8+LT+rgSbDDMOfA0kDO4LHwzkDJgQnw04CTX+Pv1B94j0/u0N7y3q1usB7sr7VgL7CpYODxAtE0cTJRCqB5IFZvhv9R/3x/tW+K34HPkC99T0vflGAIYDkgk7DAQS4RE6EG0KU/9y/VX4qPM58BzsEuug6mHtYPKA/XYCuQeOBnULHwshD1gQtw9dDF0JEAb9BUwG6QSCBy8Bh/lb913wEuy06G3noOng7eDz+fkO/vQB0gTaCekN3hHWDbYQNhOSEAoQjhMKD5gIPwMX/dD1KPHM7YLqk+uV7tfut/FV+l3/6gbTC6IO4hLEEZUQ5A9FCoAFBwHZ/AX8n/cM9ZrwDvI59ab1AfNQ7Tfu7vGc+VkGPA6TF0scnR6qHYkblRfsDeEGifZ37kPrnOsW6anqkevH6rTsiO6I9O/3Jv2jBPEO2hUWGcgWJBGKDuIHUwE6AGr96P1y/6//EgILAzwCQgAr+hP6evk/+EP2RPhZ9XDzifYz/PwACAYGBOwF7wcPCyQINAhIBvwHZwMsAQIBs/we+SL94/2M/08AZP/391/1yvPx8oL59f6zCM8NBREbEn8SehC0D3IHCwC79DPx/e7i7/zwQu+J8cf09vqo/vH9VP/KAG4Bngq7DSANwAzlDGIPmgxYCTAFzv879nv2tfUd+rT6Vvw/AasBJwNrAq4DmQM1/Gr6ofKJ8Xvzqvb6+pQB9QL7BaAHvwaDCvcLeAoMCtQKhw1gDK0HBwX9AiIBB/xP+TbzvO9o7aDwYPI8+Yf9X/27/AX91Pwq/FH7gf9XA9oIfwwlEqEWyhQuChcFLwO7/q31pPKF8ObvDe958XL2MvXU+ev/dAYoCmAN5A1PDUwK3QmyBdgFpQJoBOgA3P2J/cH+kAA2/Zn2/O9A64nqM++F8aj5Dv0lA2sNahGvFhsXTxd6Ex0Pdg49CBcFtAGP/ej4GfJn7/bp1uQG4U3i1uVA7/L5fwcfEJcZrCCDIKggMxwTFSEQ0gneAS3+bfkE9MXqa+ih5cXl/ul28B/2Mf9jBFgIeBCQD2MQ7AsUDBsM1Qc/A4j/vPms9qL2CfhF+bT2z/TQ9qT6tAA2AxUAWP4UAFb/5AORCoINnRCaB1kHKQGW/Cf9u/LG8DHzv/NV9jj5uPzk+jn+gQDcCswQoA/1Cn8FuwFl/zr9FP3Y/MH8QQCHAfcETgmgAjwBr/2n/LMAkATbBTMEqgMWAtkBHgNHA9n8Wfhu9UHv1+6b8evynfQm+mb/OQUDDtoPfQ/FCWoJtQcvBvQKmAcsCTAKQwn6CD4ED/9+9tnuxudY6YDt7vCB9Lv5xfyf/cb7IgBWApsDpAn9DmQSIBllE1QOBQq1BCoDI/wH9Sby5O7q7ODvCe6B7ufvLPTm/SEFEwqTER8UlRNHEJ4Ngw3aDO8HyQOA/fTuT+wU7a3wIO6r7M/xhvV2+RP/wgYBC1EPcxJ/HVYbGBYJDoEB5P2e+2r3mfj9+QD5QfwQ/yz/PgDe+j/2sPLz79b1Fvee+ZH9AQPbAuIJ/wtTC28HZgXHCbEIAwjFB9MAd/2R+Zz4/P5EANAAqgJOBSgBGf/Q+a75uvLy8qf0TPs9/2EDpAazA9IDEAEzBzkHSAjHBJcD0QOtBsMC5AD8/kv7rvpk+lf5Wvws+zD/SgRQCC0O7QxvDEcImwTIACf9XPwA+fj3bPEq9DD0Nfbk9275F/ttAWkCYAcPCyEKJwooCyIGTgk/BRsCZvZv9e3ygfah+QT/CQJcBWIIMgp9EFMPBQ3cBXL7svPr77jtf+hY6rbwv/Gk/OUA4AbKCHEGuwYjB9gIZAwyDYQQDA2ZCeUHmQN0/L74APRt9i71Z/fR9vb13fWC9CL3gPhC/HECjgQkB8YLOBPrEnISMgtvBMgBZwHlAMP+cP4W/ib87vfF9pXzRe9B613tJ/Yr/6IEaQroDD8STBAgEsEPOAxyCLYFFQNvAJz+bP5n+h73N/Jy7Pzsre3Y7k3y0vVv/MsGxwscEUgTFxGQDUoLUwjUC6ILRwpiCE8D5/7r9v7w++aY5O3jgui77h3yyPmzAOUE4wv+FSga6RkbFJ0R+gxMCUoHFwBD/bf3QvMp7w/vm+9j8PX0Wvm2/4AHawnICzEMMwsHCRMGdgYcAlv+K/i9+Fz3tPhg9KT3lvY++Mb6NQLUBRAKjQ0bEGERvRA1DywHhwLo9pryMPLG9OvzP/im+0f8NPzH/QIAyv+0AOD/4wMHBcEERwRSBHcGQQZ7Ay0B6Pug+G32D/eK+hYBPwK9A0AB/f4y/YP+0wCoAlECDwRZBoQJvwqACEgI8AK/+/r3XPTh8BLynfLb8/n2efkj/I/7hfwG/nECJwYKDEUPLBPZFXgVXBPkDyoKnwFK+5H1dPGu8Vryo/Fe8r3yTPLF8kL2CfnL/z0F2QpxEZYS+xL8EmkO1AqwBIf/xPwB+Iz1C/Ls8+j12vY+9C/vYe8P8+X4KwHSCM0RARb/GNEZXxgsFdINPwaq+ZHzv+/Y7ffrBe1U7SrvW/Fx8/D5x/1mAKoEvwxpDzsRbhDfD7MNNAneBKMBeP1h/ID8qf04/wEADP8o/2z76/lZ+h/58fnZ+dj5fPgb+tP9+/+CAp4AmABGAuUD4wVnCMYLYg17DJsKwQYpAT77Pfhg9l72gvf++Sb7bf0u/5D/2QEVA5EFIgUWA60B4AECAtQCsQHJ/wT/S/yB+9v5QPn296j6If6ZAj8G1wZRB5wFaAOt/8j8F/q3+Tv8ZwAUA6kFYwTYAk78ifvu+2r9G//JAFQEwwXQBlEGswemBdj/u/sP91L2E/lM+1v+ugFgAhICBwFJ/xEAbv9m/zgBkAKvB8oI/whuB0YGuwKM/jj79PbS9ej11vbL+f79IAD8/1n9X/2o+3f9F//mAakFvAoAC5oNeA3VCbH+i/qe+ML2Vfgt+qL8XP7H/hn+HP43+kz4N/hc/e3+CgP8Bb8HbgleCyYJmAg+BiMFMAIDAB39Dv70AEf///z8+Dn2WfIy8k7yNvU+91/71AGtBg4NLRBWEnsSAg4yCs8EmQDs/Rv8LvlO9771OfOb8GPs5e0M8ED1ofxJBVoOWhUsGr8arxkRFHYMgAcIAtX88/rR+Hf2aPOs8G7v9Owo70HyJPX5+kL/ZgKJCVcKTAz9ClQK+AliBosEEgJL/9r+GAAqAEgCAP8F/Pj6S/ns+Mv6KPq3+mb+kwBdBb4J9QnmCH3/M/yA+Pz1Evhy+aH7OQB9AQQCYQE6/pn6sfpP+wUFRgtlDSQOowwICjsFCv/K+/T4gfZf9Sf3dPlW/0n+AP8H/4j+gAGWAwQEHAQkA6EBeAP8A3kFhwIBAP/9ofnQ9u/2Mvfo+Kf7U//rAewFfAbMA/T+ZP5B/Qn+2QJmB4MKbg6RD+wMTAllBGj7N/UP8drx0vS19pr4D/mS+ez31fXw+J78WADNBnoNLRFDFaQR1g0nCKQCNABJ/OP3jfVQ9KnzX/aB9dD2x/gW+4gAfwSZBWAIDAqeCUAIcAlyCkMJeAabARb74/H071vvCfTC9xj7HAFnBMMD+wNXBB8C2ABjAVoJTQmuCoYJuwc8B/ADC/4u+4j5tfU49mH58vm+/kH9+Ptw+x36nfz6/Zv+LQFdA6oErwdJCNoGQgN+ASgCagFpALX/T/4G/U/92/4qAzsF3wKeAisByvxF+3T4+fgv+pT7C/5UAbMBigEUAUL/kf75/oUGiAhmC90MbQmLBicDafyn9x/2J/Sm9Hn4tfkY/VT+HgA6AvICGwVxBasFGwdnBiUH8gfgBs4CRADp+CL4Qfht+MH7Lf+jAIADCAXQBS0FUQJyAJj+tfoz+2r4Dvni+rz9qgBQBDQFNgXVBI8CXAERARwFoQU3BYQE8ACb/ab7SPfZ82L0QvjH+ab+ggKDBnIGhQM0AukAiADJABUBoQKCAhcC7QMcA1QAAQA//XT+v/4o/un9kv4X/iX/5P9G/w////16/Pv7yP2YAZACnANgBRMGrAUKBwIHZwQbA14Ae/2n/Ov7Dv0l/aj8Sv3y/KX9/fy5+qn6dvw6/eP/oAKJA10EWgMDA+oClAJmAyUE3wOOA6MC4gFQAP/83/rS92D4lPrR+9f8KQCHAREElQbnB4UKKArDByMFav/Z/O34y/Y29533zPdK+dH5OviW+bz6b/xbAEQJUQ0JD5YOtg1kC/cI3QRI/xn7jPhf9qD2x/h5+U/7nvse/FH9t/3J/0wC9QNLBssF8wXrBOEBFf/k+kb68fuW/a7+7AERA5IDTQSFBPoCuAKiAIL/+P6H//P+Nv2q/Vv9tP00/zwAYv5z/oP+Gf5C/zMBzARrBUEEmgJyAEf+d/zF+uL6jfyv/i8A8wG0Ab0APP9w/uP+nv5C/5QAZgCjATICTwN3BNIDuwEfAHT/7AC/AeoAmAJYAgoBtwB9/yr91fxy+i75l/mQ+wj9If3p/tH/vgBqAhsEkwMpBEgEzgMcBKgENQSlA+0CsQL0AbIA3P6q+xv6ePmk+Ir5Avti+0b9jf38/V3/XQAVA4MGVwd5CGYIKAdsBlwEzgDB+5T5hvmJ+T/5U/p7+xX9mv/jATQDfATMAygDJgNVA2kDqAE6ASwApf7P/Y/8PPq6+RP6Lvuc/XwASAWgBpcGLQaqBPkC9gCe/Sz8Xfu0+qT7Q/3i/az/5P9cABgB/gDpAb4DAwSbBNYEEwT9AjsAZ/2h+Or3O/kk+3v9SAAnAsED9QQoBagEswQEA7AB+QBAAJb/FP6k/cP8M/yY/HH8/vuX/J78df1c/20BfwTqBFcEDwTaAhEC3AGjAHcAlAC3ABoBvgA+/7v8ifsi+3r7JfyV/Zz/XgBGAcgBOwIkAoEBywCSAEf/JADHAAACuQIwAk8C3gHsAMP/Cv/1/Tv9aP2u/2kABgDJ/1T/1/6D/03///5H/+3+P/8fACMB3gLsA60DfQPtAgoCCQGl/y7+0v3q/Of8//zU/DH9kPyx/Fj9Wf6w/5UBsAJzAx0EvgQ2BV0E4wKJAV3+Tv7h/T/+lv6+/tH/kgAIAQQB+AAyAAD/uP4C//D+aP5O/tX96PzY/IL8efxY/Vb+8P/6AbUDxgakB4cHwwYABbsDTgJyALX+9fwb+2T61Pmj+Uv6B/oY+xH8Wv7xAGEDfgUSBz8HEgdlBjQEoQE9/5X71vsm/D/9L/5y/pj/FwAhAJQAzgC5ADEBfAG/AgQDgwJHAnQBFgAJ/4r9yvzG/Kz8dv18/iX/lwDGAGQA3v8v/0P/2f9WALsAXwFgAY0BaAEtAfoAW/9I/yj/p/85AMQAywC4AJAAjACQAAMAGf/E/uX+e//Z/3UA2QCeAJsAAwB5/wv/uv7C/uH+mP+LAP8AoAAqAL7/Z/9x/4P/bv+h/2n/Y/+j//r/rwDeAdkB1AHwAT8ClwJpApsBHAFuAMT/8P75/RT9jPuZ+wj8L/1Z/vz/OQG2AUcClwLrAtACwAGoAMb+dP53/tL+p/9JAD4B8AFFAm4CJALXAXAB7ADXAMUAAwDV/s79Cf0+/HD71/ov+/r7JP2B/vr/pgFTBDoFTQUGBXEErAOcAlYBIAA8/57+9P02/a78I/st+377pfxi/hQAzwETA4oDBgT+AxgD/gH5AOH/lv9H/03/XP9A/5f/2v+N/4b/gf82/5j/CwBjAJkAbQDC//P+S/4D/pv9Xf34/S3/TgBqAVkC8wIjAswBIQHZAMIADAFAAW0BuAA2AJL/5/4k/sj9uPzo/Gf9Cv4D/6f/UQAOAX4B0gHzAUMBzAB2ANwAZQHDAawBeQHPAAMAe/+I/h/+/v3b/XD+6v5j/wIAeQDEADoBNgG4AbcBZgHrAHoAkv8I/wj/A/8z/+n++P44/3D/JAC2AD0BJgH3AKwAXACo/xD/0f6//mr/mP8EABwAXwDVADAB5gFfAkQCIAJfAXEA4/5G/uv9Kv5G/qf+A/8s/2f/5/9zAD0B4wFJAj0ClQHTALf/iP7s/Un9AP3U/Bj9V/0F/u/++/9oAg0DiQNbA0cD3AJ8AuYBJQGQABIAZf9p/kv9IPyF/DT9MP5s/0QAPAHSAfgBnQH/AD8At/9Z/wP/D/8E/1j/sv9KAOYAVwFuAZMBogFxAT8BKQHbAO0AmQAmAEn/av78/bX9sv3i/WT+uf4+/3H/mP+v/8L/LwCHACQBnAEKAiECHALAAVsBJQGgAP3/cf9z/jP+RP5H/oX+4P4//4b/l//l//L/IgCVAP8AUAJ8AkIClQHpAAwANf++/qT+6v70/hn//f64/uX+Jv+i/+P/KABKAIsAhgB2AGoAXgB5AIoAsABoADYAEQAwAIoAFAFoAVMBLQGWAB0Ai/8L/5X+Wf4h/hb+S/6K/gn/kf8hAMYAOgGVAb8BrgFrAQQBGwDc/6//c/9p/1T/U/9P/3r/tv/6/2wAvwDtAOwA1gCHAC8Asf9h/yH/1/6z/m3+Y/6L/uT+hv9YAHcBmwGoAYoBkwFZAQ4BtgBGAMn/Uv+1/j7+5f1C/uv+jv8tALkABAFRAWwBQwEVAdUAoABXACgAkv9g/y7/EP8b/zD/Sf9e/6b/6v9NAGoAigC7AAwBCwGwAEMApP9c/yn/Vf+L/77/4P/k/8P/nf93/zv/f//X/0sAsQDkAPsA/gD3APkA/wD2ALIAWQCo/3r/R/9O/0//Tv9D/yP//f7a/gL/QP+f/xsAuADUAM8AwwCVAHAAVgBMAFcAcAB5AEwADQDc/7v/4v/z//3/AwAJABIAGgDr/7f/ev9W/1D/T/9Z/3j/sP/0/2UAxgAPATIBHQH/AL4AbAARAMb/l/9O/0D/G/8d/0X/fP+5/wMAOQBlAIIAlgClAJsAbgBNADUAEwDh/6z/j/+V/6X/2f8VADgAVgBYAFcAHwD1/8L/mf+F/3f/e/9p/2P/Vf9n/5j/4f8xAMcA6wDzAPAA1wDLAK8AmwB7AFsADwCz/17/C//e/v/+OP9v/7L/6f8OACIAMgA6AEsAVwBqAGcAUQAZAAUABwADAP7/9//5//P/BAASACQAJAAsAC8AGgD8/9f/yP+8/9L/7v8LABMADQD5/+3/1v/G/9H/4f/5/w4AGwAjACcAKQAuACYAHAAQAAQA+//2//n////+//7/AwD8/+n/1v/V/9v/8v8UADUASABBADAAFAD6/+D/z//J/8r/1v/h/+f/5f/l/+r/EAAhAC0ANAAxAC4AIwAYAAUA8f/d/9j/0P/J/83/1v/n//v/FAAmADMAPABAADkALAAcABAABwACAPD/5P/a/9X/2//j/+v/8//6/wAABwAIAAcAAwD+/wEAAQD///v/+P/6////BgANABIAEwARAA4ABgADAAAA/v/9//z/+//6//n/+f/6//z//v///wAAAAAAAAAAAAAAAAAAAAAAAAAA","AAAaACIADADw/57/Y/8D/8v+4P47/x8AwQBXAbUBgAEAAXUAif9l/63/oP9J/53/JgBeAKwAlgG4Af8A5/7o/fD8bf0f/i3/z/9dAOkA+QBzAaECagK1AVgB+f9T/tv/vf9C/1j9/vy6/IP9pP/LAu4EDgbzBEgEJAHg/BP6zfeZ+an7f/4h/6cCRgPDBAQE3QXzAtwAdf7R+3b7ovug/R8BTgLjBGMEuAGs/7b9LP4s/kH9sfwN/TD+6gG1A2gCiwKqAP8A4v7S/m39qPwY/cv8Hf2P/3j/mALIATcErQbWBPcEMAVKAhb/hP46+436vPp3/Jz9PvxV/uoA/gIMAy4BMf96/mX8KgC0BIUGKQZWBtoCKgKl//L87/pc+UX6Hv0t/qX7b/0k//H/CwLCA+sGYwZnBf0DjgB7/T776Pt5+x391f5s/ur9DgLCA0kEUQZ6BnAEMv3o/Pn6fPdN+Fv74v4XAOgAOAU0BaIEdAYAA3sCgv8i/1D+3f7mAW8BJgD8+1/5GvlW+ib8JP6IAGgBbgCpAz8GRAbkBZ0GPAMpAG/96f2m/Qf9BP3h/qL6Ufuw+Tj9l/07AokFawZ2Br4FJQIiAU79HvwC+9j6Fv0N/4ICuQRyBWMFAQLq/iz98fno+Wz7mP7HAS8CqASsBTcD4wEiARb/5vzv+jD8Df/2/60BLAJ9AeEABwGiAdYC0wIHAeH+Evw0+Uz47vjO+6v+kQBoAigHRAnRDNwLSgpZAH39hfa285PyjPOF9/b5R/86AwsIgAqPCj8GDgH+AL/7ZPxQ/AEDxAOWBHwCKAHK/nz74Pjv+wH8af4qAWr/BQDa/ecA8wBgAv4CJgKhAbkCFgR/BjEFAAMYAP37XvvB+h77E/ho+vb5hwB2A9YFGwM9AMf/Tf63ABIBsgQgBoMIMwvrBRQCOfwf80/x6fCm9KH4tvt1AvAFAwovDn8OgAvRBXoADfzw+O32uvjp+DcAdALmA0AIjQZ7BL7/6f3e+h/4lfdC+m39d/60/7YC3QNTA3oHswl2CjAKJQYjA2L+LvaW8+3wbPO59Jn6nAQkCioNdA1XCjEFivvN95LzDfRF93D6pQUdCTMM9QqTCAAFwQLR/cn7Vfky+Cb4n/rC+gn9U/8PAtQB0QKfAzwEEwRDBVUESAMW/ZD7TPh69az2ifor/iYGRAujDK4NDgtsCNH+ePh89L/vAe+H8rb77v94A2QFQAb8BL0EAAZZBQQGHQVIAuwCIQJ0Ak8AKv6U/V/9dfoU+M71lfWH9Av3QgFgAvsHFBBKDvMJZAkkBJEAPPqF/db56/jT+ZD77fwK+rf4qPoe/YEEQQb/A7UHzAI0/gz8Pfy1/08FAwa0DdULdgvZB3D+e/i08mns9ecZ7XL0P/vr/wMQGxVvGYoW6BKqDjb/0vZw8oPrGuvZ7174Ff9LBSMHIgr0CGwEHv4c+xb5Sfmw+mv/DgWhCDEIEQwsC1sKkgeZBHECl/lq8u/soedn6LjryvB/ALUHTg9bGE8ZCxhKD4AJjAKD9xrzWPKZ7zD0YfXT/NP/UQEdA9oDuQUHBJ7/j/6C/F38WP4yAEMGzgUxCCwHcAi1BEMBs/5a+0H1O/ZA+HH84Ptz/0AAtwEAABwBaAHv/yECXAB2Ae8ABAN1ArYDoQYaBsIDUwNLATn/M/mz9nbzlPQP9+H7jwV8CHIKkAqFCEIIiAhZAgb+bPow7i3ul+1q9K/9GAakEoAUJxZRD6oLQQbw+xv1HPBC7RHwH/NU+ncAjwDiAoAD0gaOBu0HHAS6AuH/wv2p/Nj+AgB4BLYHYAiLCnkDPgGQ/Lfw4epy6+vvfPN0+sj+BwwrDToSqBMGFecP+wmNAhb8eu+H7enr+/FN9Bn34v/YAZ4FzQuPDJcKRweOA4YBMgJa/Nj65vpe+LD6//kg/pABUQPmBt4HWQVR/8n9PvzM/CL8F/48A34CCwX5BXIGIgHI/g/8ePoG/Cn+5QC6/gkAsgDAAKL+Uv3X/J353/aq+FH9iwIqBu0MRg68D+oO1AwqBxsDaPQP8OLpBufz60/xzP2mBCcLQQ/sDFkL5Am/CfMGSwLh/6b7W/ln+s/7/vuK/eMAiQHUAmACwwBA+if6bvb+9WT5uftVAG0EXQsVEG4OCQ9ACcoEgf5r8/Xx/u728hz1A/oy/isHRwoLC4UN2QpwBaD6q/S48ir1uPgC+139CgC/ABEEzAYkCp4NOw7/Cr4EegGV/E35rvTp8kDx/vY//JwBoQlcCrsHZQPY/kP5VPsV9QX2Mv2qA74FIwpRDBMP6QrFCokC2Pyw8jTzDPOW8Tn2KvxIA78FRQZ9ARkAKQCt/57+9v/RBbEFNgylCaMIrwLZAuf9K/nO9UDwLe/p7sP4nfvUATsHXQlOC90PDBKvE/4KQgiT/6j0Eu197rTwKfbw98T/XAIcBZIFAgn6C9QIfQEP/+/9/val95P+mQD+BP4I0AwaDtgIpP89+pbyMu+67iLy7fHK+CL+bv54BbgKqRCnEVkRzBB+DoMEhgAD9TvxDO1m8SryqfRfALkEQAllDRINZge4/WH5kva+9cDxGfRF+nwENgv7ErEWxBNBD5v/w/d/8CDuSvDc8Zv2yfpFAIAKswsODKQEdAF6/Pn5z/xN+6gAqgm5Cv4FgwbEAHv9p/X++eP3RPoj/EIDnQdJCp4GxAWlAbUAlP9e/w/7Jvjq9Fn05/R3/3gHugUmByAGFArQCIkH3wjyAib+yvtW9fHzMfIv9kH2Qfl9ACoEWAiqC4AN5wuWC+cAAvuz+a/wDfL+8rr7MQGQBjwJDAn5CvQKHwO9+u7ubuzF77X4bP/CBkENxxNbGJEXWhIFDEP/ZfBQ59TgJOS15z7wf/roAiAKyxKEFU4Urw+NCoAHcv3L+a73Y/rL+6z9Pf9+BEMDdgIvADgAwf2v9nT0n/Lt9IH1EvqtAuIHVA3CDDYNgw35CdcMRwWy/6L6M/Vr9SP2nPrZ9Br5avVy+yX66/v0+PsCdwO+CEUMxQ59EPwPuAwhDSoE5f4D9pHuTe637TTvsfT594H6jAAOB40OcROLE7kNPQVDAe38EfTd8yv2ovy1/1gD/QjdChMI4QTCAjP9D/qs8qXykvPq9Qz8AgMYChMNORP8FHEUxhDPAvH6ZfJN5O/hxOLH7t/2qwFXDJEUPxvrGOcQOgnmAJ3ys+mR6ZDxU/R3AtYJlhEMEdYQ9wqqB8v38fVV88Pw2PLu98/8twGpAr8EMgTcBHMHzQfZCWgGpALm/W35R/b+9VD1C/gY/J4ChgZ9DNAMPQ6dCeIGa/yV9Q/wYu0D7JruTPg2AOT/FwcmDLMSAxE5E4IMWgPd+Q73ffgkACsDswPp/ir+0/2S91rz/O9D7gzvdvYnAQIFeQ+BFzUZKRS9FA4HGQLy9hj1yvLo9Iv31ffa+SL2ovYu+N4ApQccCwwEhAXK/XL+avyDAcgBUQZABrUOCxDQElsQHAKH9HLtveLM3B3iIetF9Lb51xEKIEEm1yBAGsQQygH38gzxtefm6dHsU/c6/FgAlgKoC/IJ8gl6/mb7ffYM9x76nf/cBUYJhwhVDdsLoA+RDLgH8gBC+Jbqr+MZ4uTnFOzB8YMB7QkFFVAbixkBGlERWQ2EAwb3/Ozx7h/xRPfH83750/sL/osARwNuByECGP22+3L5y/8CBhULng2jC2gIIwLp//n8mPeM+CH04/HB/PMExwrMBTcMfgl3AYj4q/Z98ufzUvdG/6AGdgffB44IzgYEBgkFUgOLAgL+xP1x+BL+WPf5+Wb5y/utAMEGPQp3DLUJMQg8A3r4Z+9p627rj++a9RMA7ArmDVAaeRnWGoUQqQo8ApH1Duvr6NroIPAN8zr5IwA/AWYGywkqD6kO+wjoAMb67vTu9bz1sfnOAqMIDg9PFMMW9xTWBLz42OSD2DbYT9/v75382wMVFbYZeh3AHvke5xiIBH/6c/OX6NzsQO3E9tv0vvZp+s/5TP3hAfMHhgpXCp0MkwwQDH0HHwTwAUT3zPcw9RD5b/0yAEsEGgTqAAX5CfRj8Tf0SP5GBxAL8g8SECsS6AyEBwECMvPf7cjqcPHY+gQAKA5lDzQOSQf6/NP2kPD/7u/vdvey/8EHoA5MFxUXohf/D90GAf2666DoW+YJ7AvwZvfAAQMKlA+EEr4N4gupCMoBz/3496z4LfQg9xL4I/yx/bMIWgsLEMUVPxMCDI/57fBz6C3iQ+Sx56nxhfsdC3ET1h2LIJ0d5Akh/U3xL+zD7Ojt2PPD+bD9kgG4B/4K4xJmD2gKZPu29sr15fUI92D5cPvH96b3CvpAAJMIPRC/Fs8T6wwFA8/84vaC97n2zveY9zb7m/rAAKIBHQCrATH91PkA+Sf4ovicAh0KfwpKDwMQnBLNDr4H+PyD+Ynw9PH28V7s6PSI+ZAEGgIEBMH+Cf0V/PMC7gn8DOgTpgz+D28I4QO8/y0BZPj09ODu8uQU5+nqLfmB/rgD9g/gFBQX8BkCHLgX5Axc/PDwyOW44qbm9ur49OT+1QhSFDcY2heRDFEIkP1z6Izl5+1C9If8qwSbCxAOiBKUFZEZMRLXBMb5yfMZ747rGux36FzrsfHs9YkFORDeGJAhbSBYGrAKpP5N8mLnguQZ5ifrJvYj+uAIaRfMHKMfTQ7G/fHtiOkU5ynuZPBz9wH6MAjjDecUgRqmFWARQgGH++P0+vUf+m/5hP3o9hz7/fwB/eT5qPf5+bb9YQGzB0kGbQiJDVUHhAWqAYoCEgF++nICd/3X/Zb2ZvmQ+cj+zQB1AT0GZgYyCcUElwHR/LL1jfGn81T4jP6O/LIBBQWBDEkTbxe7GPMLAPpF8nHpjui96yzzRPqHAe4HVg6dCtkLzgNXAaf/Mv0FAML/gv+G+yD8UAGcAEUHFgeIBRAD5ANy9zbzGupH7SnzpP3RBDYJDA03Fm8dfiE0HuQXwwQn6RPYQdDt05PetOlY9cAG+xEwIPYmPyHWGuYFPwAJ8yz1VvEq9qX0Lvqc+Dz+S/8PAw8GQgZJBYoCXvz490D6aPVT9X35XPvYAb4C8wxMDjAMdwyvBOX/SP2Y++P/eQO3BNH/uP+Y+Vf5F/IO6sfp+PF59+MBXAbkD/8RTRZ+E24WkBHECoYDBvn/7YLsW+hF7cDw/fatABMHaw6UEW8QTAhLAt4AkPpG9/32H/Xa9fX4Kv1yA0AUhxc7FvIQNgPm+n/lA+BG5YX1I/z4BI8OhhEsFBUZSRdgD57/me+o6FLaF+E94mbx7AJ2CrkYaCKxJ+gmVgvb/j7umt2C3i/iLPQl9h8ChQf5D/kP7hKqFBsVog6sAbb4J+sw5krmb+bZ6VT07PuwEf0ZRh/cGcwS/AglAfD1YfEU61nxtfJT/BAE0xH7F78Uhg6QCPn4+PP+7RTmq+aS58rv0vQjBMMLUgy/DzIOlAxeC1cPRxNwDJYFTAHX/L79/f6r/L31lfnG+uv2gvF77rzqyujT6en18PqsDhoesyhOJ70i9RXh/szxQ+ls7Cjxx/kA/68Dnvyr+tP6WP5gApQDpvzG+7X0Y/gR81T1UPkm/XIORBqGH8YkSB5rCbj1I+qf4RneteIB7vL2WfuAC8gcJCFyG4URFgxz/ZXxrOgq5fLmWu2H9F0BBxKoGIgh6A2x/3ztwOUt5cXvMQHWDHcLMg/1DmsVwhHZE4gS/wiIAfj1+umT2pPZ7Ngy3+DkQvpnDmMfUyn9Jtog8xRlC5sB5vn08AXts+qu8CD08/6uA4gJhQkSBu8Apv349TTuW+xE8UH8VgQBD6ETWhPVDdoFLfu68lH0A/Uy+bcPmRQEGJIM0RCIDMX/mfJC6e3hMOB34lDoOfo2AJwEjwooEeIV9xg8FnMQTQcpAxL6c/2V91j70vZ2+eb6Df9o/z8D4gNpCfEHQP+J8nTuuusy6JHlwe9SAs4N/SNuKRkp+RnBBs79v+/N6Jjq/esS9uv9wAWMCGsFGQk6A1H/8frd9nvxVu4Q77zzvPWL/nQJWRZUGpYluSRdGin/K+9t3yXW5NnR4evyAfv5/tcR3xalGXcfyB+2HTwHI/e176DhfePg4RfsuvYs/M0CBApVClwL1g4uEf4NBg4ICWoLMALw+Qb4IPAG+RX8aQPlANkBxf8C/m/ybu+A6LDr7/WECBsRYRTKFhIU4Q4lCIT8A/3F9pH+7Pr0/Y8EsgLyDIMIgAdF+03xlOvi6K7nFOst8FD8TgfnDtkYMxr1IeMZAw/xAfX0IfDg7z/vxvMl90IENAvuD6oPmQmQAef7G/Ss8IzsL/Lc8inzT/Vl+okCQA+BHuYfzyG+F6YM0vc76MblQOCz6lzw/Pz/BBQRmhS0E8oQAgyx9UDqy+U16p/t9/JS/ioMgA8vFM4UDxI6Eh3+Pfle6wf0mvfO/s0EEwhHBD/2ePL07wL6NwCRC+0UzxeiDukAtfBh6wbqpO9a+N4D2g6jDqcNbQmrAloDWvo99/b59Pqi/Mb/WQNqApQJ0AcPCgAFLP0L+rX90fbV+Fv5bvQP//f85gGu9vz3J/Vi/AkAKA5OFsIYRB2rFRwROwbL/Nr3Afgt6/Lma+Fn3xroMe0s+NYBpwaGEVoUfxgqG1EhTRskFOwHz/xw8GrjQOSu5o/tUPhbA4sQSBQYEZcIigXT+HDsLeW27uzvYPJa8zv2TwncF10hKyjVI80YVQFo9vbrt+lc7aPyffOi/Pz75AZHBHsDTQbgBh4EbgCe+QTzfOzy62PtRvXYCVoQlBwaJO8h1hqoBcXsdOQs4YDmWfIx8vD+CgHLD/ERdRXvFn8Sjwjb+xDtKucQ6j7stPL0+7UJGxATFIUTNwh1/fn+jfoz/cwC3gSKAuYGBAXG/VP6Tf1m/yr8qvml8fz6xvq5/8b/0gmrDUIQTg4gAkkJZvgy9HPw1eh36Rj2TANwEKcVYRRGEXUVbgqUApb9FfbP66/mw+VG7tbzffah+a0B0QLSDbYQSBMMEsEO8gTjBN7/Wfyp+of4UQOIAmwAZwG6+8D5TPFt+Iby8/iO8AH9vPzf/VgFBAo+DX0X7CE0HLYbFAkI+V3iKd9D41nq5foF/lsDagJtAPMKvAt2DgcLeALtAMP2H/Xc7nj1ePKbBEMJXRHcEA8MdwkzANT/rP3h+t32rfvP87ryd/CL8f35TwGBCQIUKxAsDc3+Xvup7wPxjvKK/7sQnRKOFawP1wku+hPqM+mi8DbzYv+MAM4HKAPSCGoKzgq/CmwDOv1K9hfxCfTx9Rj6ewPXBl0L2wkrDMMI1wNO/Gf3VPpd+ZH5gP0p/Lb9BwAwBFsG4BCGDhoQhQp+/Wr5dOki4L7jGvDZ9+r9swxMGScehiGaFPwKUvdb6NTjleD17ZD7agg7EpsP1RBVFj8PRQ0L9mz0hOuz5JLgfOXk8un0HAGrCE0ZIR3eIYUWRRDKBrb4ufo+9vj5Sv9y/Jz8lPMr71n68foV/g/+XALP/K72X/VP+Fb1dQe+C8cXtxjIHl4ZGQtp/cH6lPS49Pf3JPIW8BvpP+ut7k37PATTETUW+xQTDdIEmAD1/hL0jvHH//8DOgt+DykEX/jX9nv3yPlL96kDNwVOAw/45/Q88/H6/wMCDKERDBCFDAMBifoF8bjzgfir/5EEtAciCO0H4wEmAv/+hflH9RnzV/Yn+6n6WgBMAaYBEwogDj4R+g2aDScE1Pun9n7wT+0C6cvtEvG4/xcKlRibGN4Uiw5UA/AAlvZD89vtwfJu8fn1+/4VEaYWyx+KEwAF5/XY6rXeFuCo60j/tQNzE8YdJSAtF3EJg/+18UDvSvAY9f//fwbvBWMCcPmW+4L29gKJBdkIpAfC/zj4afH77CLoPe/z+QYJFhzgIZQfRBVNCVUCZvY19z/x+/A07afvp/Mi+U/+sQCHBCUHC/7/9KXwUPJB+Yr/YBXSHvIjKyCBG4kWSQU77qLlvt5U4ynlp+259iD3Mf0D/jgHTAmYEGUR/g52A/P8yPZZ+G//AQqDCioSsRCUD7T7DPW67LLo4OxT8fv8fQZnCfYJb/4u/oAD//7aCBAOWRLcCWL81/3H8xbv0el761Tw/QUFDYQUMhUqGrsRCAGx+FftT+0b8z32rf7D/RcCWwJVBeUDhw9NDv8NfPzM9aHoPuSz5rTthP6oCYsMUxNuEV4N4QxuB7YHDf+b+EX9Jvqr+5v4Yfou/sT8Kf+WBDkAo/0y/IP34fix94T7FANzCZsPNQ45BYAGD/2a/eL7uAiqCzIRQAWPAbXx6+Hh4qfuOv4xDJ0TuBhMEP8GSO+e7O3mt/MB+9AD1Q2QG40g2B3pDZABP/R87wHvNvFN8aD0YfxX/+f+XAH6/ooEzQKkAz39p/gq+wkCOgl/DGkTbBhDGt8TSgy5/Yrs1+Tg5OPlduqO8N3wr/Kh9U3/CwntFRsmMCewI7sR5QNZ9DfrBel96vPyrPoL/zcBQgVJBJcDs/1L+nft9O7Y9d//KgWMB1wM4QpmDRwLWxImDCcL0v/A8kPmx+S/4ifvifvzFY4cvhWPEPoAO/zs7YzvvvlsC6IMQAtOA17/sva88OjyE/kk/lUA5f/J/cv6IgKb/roAdgENCj8McA4/DoAB3/7I92r3VvvH+XAE0wicBBL9sfX97//zq/oUA+8AUQLP+7L6wfON9SD+xgnJFkQZ7hplE1YLXPwE+jzte/L/8+r3rf0tAH366Pt/7SD1tPn3BRIMahA4DMIHtPrX+aLyc/GF/ZcBAwqIFTQaxxyCB879XuyW6hvr3+ni7pUBmQZrBr34qPe0/Zv/BApuDScP4gcN/2v5h/ZK+KEAAAa7Ba0QfBIbE4UESP1O+UX0cfHq68PuaerV57XpaOtk86sIRR5YKLQv8C1TJWYPUeqj4p3eWeSN7nr1D/3e/Ln82vRL8mj2D/5tD9IYABWzEjcTdwrG/2gDNAgcBr0BEv5f6Y3ez9qb4H7sWfnLDwEYKx0dILMaKhJAC2P9aP1g+mD68ANlAa75Vezj7OHqYfJq+4MFVBQqC04K1gZh/ZTz6PdA/qkDmw3GEFEM5AV8+vL0evTV9R32aP0l/dYClP+t/ln9VQTaAtsIJAUGBJb8e/UH6kPvxvB1Ag4MdRNYI0IdPRjnBmH3XfBU35Tl/eUh+Kf3b/8D+ZH1yvyYBvMJDRboIegeOSBwEDX5Yea64rXpZ/GQAf8GIAeFATj1tvoM/MQFQgnAB8EJhQagAzX1ZfMs7JT1CvrMAl8GqQXyBAL+7P1X/3UD7Ac0EN0N/A8xB1IAdfJj8K/uU/L184z1YvYs96bw0/Ph9+8GqBgfKAYqHiZ3F44FYPJc5Z7jjuLy75b28v0i+Tn6aPjC+Uv/9wE6EV0TNRRKFZoSrg2yCiP/lvta9Xb2WvSV7wLqK+bQ6Brvu/jvAm8O+hSyGuEcyxgWGFsJ1AWyAcn6YPkh8BznYeIU6Mzr/fAM/hQLKBcqHG4SwwiQ+ljuc+yM70H+gxCuFtUZlQskBnAFO/3O/aHvZ/NJ8fnyYvFA8yH5MPnU/DQB/AydEkAW4Az7A2AAffSO+kP9KAQ/D78LRwjQ+0r0fvew85Ly2vah/okDif0j+ubybPFK/i8HehM1GQUiBx6tEHn8cvXV7yftOfPY8mf6NPZn91P38/kZ/NIHyA24DoUJgwlRBgAH9vqG+Gj+NQAKA54HegPF+p/2G/Fk8bvxggEqCkkQ+wojC7ADSACu+Xb6GPzS/UgCv/2Z/cf3L/U69gb8vgXhD7cUAhbsEjELfAT6803u5eq/7An1i/fv+dX5aPlr/kgCPgfrBIAPhg/0EPQN0AqZBj32ZfJb72v7Rf4lCC8BH/u/8kfsEO4472/0bwUyEF4UEBPgEoUYVxKZE4wJZPxq8jXnhdqI15ngUfK++7wMBR+SIVIb7RBaBrb8u/ga9mf6fwUMC+wJDAav9n/19+7P9zb5Iv7IBOAECgOJ/YX3ZPBy7anxtv4REfYcXRzUE2YE4fqb8fT5RvzqAn0DvQBU/9T1nvYi9Z70wvqU96n29/IM9GH7QwOGEnYY2RwzHPcYehb/DLX6lewJ5ObiF+N+59jvO/rXA54EXQYIBlIKSAgbCzgI7QpmCGMEwAemAS7+fAEsA+EET/hK9R/viukD7FDziv5AEsIUxRV2CpEF1QOi/Ij/1QABAjr/IPmv+hT2jvMc7wn1B/cRCXIQDRWaF4EboBH5/rXrqeNl48bte/Ui/pEGmgczBIYDWwC6CDUM4A7BCW4Hgv3v+MjzxvB59If6CQAFBP4Dbf0//CT41v6XADAB9AoMDK4KBATI/6MBgAAuAAAE4v54/Rr8v/pL+S72Jvew+f79VwG7BEMDcgemA/oCmP/6BE4GWQ0xC8UMfQRS9rnxg/A89Nr6Bv9ZBwACov/v7vLwyPKwADgJ0w8uFFQd+hlpE2sAePZn733tFfFG9Rn3Vf1UA7wERQC9/Gb4TPth+W78G/6W//IDnAc5CScK1g4RFKIXPRRVDpIBOe9Y5bDjZ+QE6p7xavbP+Wv8/v/lBeQLPxkfHLEY9QzCBNv6kvWt8kT2avzjAMwCDgKaA6cAyPpq9KLuy+te8Uf7aQWzCbMMDRA3DlYMnQkzC4oFuAJe/BLz8Owg63DoJfDA+V4PHRZEFb8RbwbE/0fyg/HR9y8G4AiyCkUGaAA/9ozwYe+I91b8hQNJBLAEwQQFCTcGzgOBApkFBwakAeQA7/fF9oby5vDb9ZP4xQWpEL4REw1yBvMBpwBD/AP8FvoY+dn2nfb78lvxDvUW/k4KHBL3FRsVExEEBc38RvTB9P72N/3EAE4EtP15/uHzP/aF9tz91QKRBrEDcwI+/qv/AP0F+cUAvALmB1EPwhStEzECWvhc7+juHfBF9hD7zAeSBn0C1fVr8jL4hfrqA8IFMgr2CGYF7/9V+6X8wwLaCfoJxRKZEd0NMP+C9jnuBeqz6hfuRvMd9cT0o/aj+DX94whFGFsexSACHjIX0gy69VLxJO047yzysfSw+Bz6xPdl8kbwOPPo+mUN8RYxFf4TzBK4CZP/yv27AyUCVQEJALLyyuth6DvqZPG6+LkJ7BCnFVUZGBMYDU8FGvgl+P/zNvhgAuEFhQPK+876SvbD+GL5L/9wB7kCIQNHAqH90/dh+4YBiga3ECUShQ2/BcH3E+986ivuHfVB/qwDWwlYBukExwARBEkA5wJsAuwBIf/u+TXwD/Ls78r8fQEACsoZyBY0FiEIUf2497/r2e508R/+kv3/AJL5fvMQ95L+gwIhC4sUKRK6E9oIqfqh8hL03vmV/2IIogt+CaMAjfSy8yTyz/pR/kcFMgltCRcF5Pp6+PbzL/mw/dsDeAZ3BawDGv8h/rP9AwLYBMoJ8gk/DHUG/wEh93n0Pe8V8tX0O/iC+oH8g/c8+b/4uwGTDukZhxwfGzMSGggm/pvz3PFo7iD1OPnD+9P3QfbI9PTzBvcj+lUGkAsbEpcUDRe9EywRNAWQ/0r51vYu9MDvHOzf6JzqW/DQ9iT/xwr1FF8ahBy3GHYRngIe/N745fap+ED5ZfW68FvvYPFB9Cn87wVTEDQTfwwZB+39C/go9tf4FQB4DbgQ0A7ZBIf+HPxV9fX0J/Qf+ob9oQFC/cX84vt0+xv9XwB4COkMuA7mBOD8+feT83L6CwE7CVoTxhKEEOgCUfoZ87LsO+rm79D5IQEO/5T/MfqT+o8BagePDcoP2hKrDg0IAvwj+v/6TfqO/mD/eAJF/cj5+PeS9fr1If6uA0kHtwZLCCkFLwJz+b73kvym/7MCXAZKBNb/PPsS95X33/jOBOULLBHxDikNRwYa/jb0KfAE8GHzc/jm/YkA+wDA/df95//kBMsKPA96EOENhQibA4D3OvMo8TLzzPgv/YIAagApANr81fwI/jb6zQMDCOwMVg01C9IHgfuM9mnzQ/yn/2IEgf+U+yD3FfFd81H0Q/swB6MPbxF8EaUNAgwQBY0E5gQYAdf9T/fP65/kPOVd73H40ATeEk8UxBBICV8Bw/zm+p76kf59C/kPaxH+DLwAEPsU8IXy6vAN9R796f9tAWz+hfn89Cb1R/pmA4QOUhRqEg0KLP9s+sD20/w4AEQI7AjnBhkDLfrL9u7yoPGn9iL3+vk/+b/5vP1yAQcHBwyCDwkSaA8aDqMJt/6v9yPzkPPb83v3uPhb/vMDLQINAA/9Xv5a/XQBnwFLBbsFRwOCBu8BSwGaA78FBgdT/sD6x/Sq7Yru5PPE/uANDhHKFIUPIguTBVf8q/jH9jX4evkx+4/9D/za+Q/1APmK+MwDBwiJDBoQHBMUD1sEhvcJ8ZLw9veo+4UA3gVFBPL/yPuz+aP8cQCMBi0Jagp6Ay0AgfoV9+T3Cf24ATACcQGY/JT5bvZP+tn+4wIbC4AO/Q3eCUkFkwEE/zj94/wG+vr5VfkK+EH4lvZx+UH69//3BJgHeQb6BfAAlf5//hoDTAZGDGkOWg5/CZb8qvUr8DnyFfe1+jACBgFlAOX2c/bU9VH7UQIsCLILGRWhEukPrgEu/c/44/fJ+fP8Iv35AeoD2AJ7/lH6b/ZZ9Rr1NPnc/Of9NAJUBKYHvwcyDO8NTBBvDf0JbAFm9jjwI/Dr8DD1wPid+un9RP8iAacCQAW5CcUMCAudBd8Bef2A/cL58fzD/eH/If87/vj+xf3//Ef6/Pb89z39EAMoBwUJZQkRCZ8D+QEi/wACwv8KAMkCjfwx+cny2e6u8Z72OQaIDYARWxCMCf8Bz/f79OH3wgDUBKQINApdBs//2fip9Mv1h/VA+tD89/6NAREF5gUjBUwDWwXTBAoD1QJ2/Gz5Efd49UH6Dv1rBUYLgQz+CNIDugCl/Tr8Tf1q/9P+GP2q+Wb1RvC88ZT4HQIBCccOog/CDqMG4gB9/Zj+MwGWA1QDHAXn/x3+p/VB9t32y/p4/sj+gf2F/Fz5dfuP+8z9sAQYB0wLXQ+jEaoOSwHH+o/z2fLJ9V/5kv/TB7kIhwZR/lv8hflo9tz6h/rt/SH+XAI9AaAA+QAJBGQGyQZTC+cL/QgUAhv+lfno9db1lfUi+dP5rvhz+YH68fuh/wkKag0/ELYQIg+qCur+e/tg+DD3QPfI+Rf5d/mz9WLywvAn9GX62ArvEgwWGBZaFA0OYAPs/qX7SvlZ+BL45vEo8EXtTvFe9mz7Iwe1DawQYxIgELcLawWl+nH6xvrU/74DMQTbAM77VPg09JT0VvcjAKYDrgW7BkwGeASp/kH9DP5q/kcDIwabBKf+mfqM+J73JvrD/scF8Ac3CEcE3AMQAVwCqADS/4L9rPy7+NH1gfJ285P0PP82A/4IlhBWEKwQnweyAZr9Svc/9zX4OP7v/mb9sfl098r4kv0TAEUEzwg0CqsKlghPAL77y/kS+s/85f8DBHUDswFE/P36WPvS/pQBsASEBroHrwVz/yD7XvhC9pT3yvq5/cQA5wHgAfoAPgBDAg8FZwe7CWULVAncBfn7Tfcm8xHx1vNU9+L8sv6S/3kA7gB3A0cGOQ2XDSgNfAeTA/X/ufhd93H1+viV/GL+Z/3w+sz3evcu+Sj9uQflDOQQHxEyEMcMbAet/fP5LPf69Wb2TvUi9L3yKvOO9qn63/6fB6MNaRFkEroPSAtzAlP95vsg/BD9lv18/Hf4DPct9w75ovuf/oMEZQZABsgD5ABY/oH9pv37/zQFvQZiBksByv7W/BD8S/wI/Tj/EQJQA94CdAE5ABz/BP1j/X3+ZAABAcL/7Pz+++T64/yt/7QCzgeZCIMH8AM/AeL9OPuY+Rf8k/8cBNQCbQDB+o76vvpJ/pcApAMJB8oG+gVtABD+5/wz+838dP6SAtECBAIiACT8XPpI+lr9/f+0AgkHfQdDB+8CqgBu/Xv8Mvx+/WoANwCw/qj7V/oS+0n+2gFGBj4JSAsuCPwDO/yr+W73Ovk++5D9Qf9JAFf+DP4h/ykCjAYOCL0IBgmPBSYDZPwn+ZP3YPaP+sX8kP2z/ZP9z/yI/TD/kf9xBY4HoQl2CcYIMAdaAOX8wfrS+0b8TP5H+5H4XfWI9Gf1NPjR/DgILw1NEDIPUQuNBq4Ar/4u/t39IP32+rL32fR59dD3dful/tUEQwZ8BoMHygWoBU8DkgDn/u3/OAE8AuMBXP1B/CD76vtb+x385QAABFIGFAXFAlr/SPte+v37Cv0DAYkBSAHd/Qb8YPzi/1oDRQcnCTAIvAbi/2r9A/vd9/r4b/q9/fr8m/11/gAB3AK6A3MEhwRYBQQFtARcApX9u/qw+Hv4yvlh/HMCHQVmBcABmv+Q/vr8Vf/TAW0GkweXBrwExf0x+6L5ovrk/Ij+2/9z/4f92ftf/GP8KQOyBTkHUwcsBu8D+QAN/+38wft2/Pn9Rf3E/Qz9Kv1oALEA7gFUA1kDyQSxBVUEgAH++Vr49fZP+Xz7c/23AhEC8gHfAKYAlwFRBN4G+Qd9B88EEgLi/SH6jPgT+eP7+/yt/sH8WPwh/Cz/CAANAhUFpQabBocEkgIZAfoAH/98/pv95v0E/yQBTgA7AJD/mv1Y/Sj8Iv4C/34AwAFQAZgAov6G/vj/gAMaBSgGlAQSArf+EPz8+Xr6k/yK/c3++P5UAMoAIALhAjAEOwRSBTwE2QGm/QH8Yvv0+kf80f2z/sYB4gKpA8IBkADM/lf+jfzJ/NT+CgB4ATQBBwFBAMsA2QHaA88EogTNAov/qvwg+qz5avq4/PT+MQF0ASEArP/i/2AAkQJMA+kDsAN5AWoAUv5I/gb+uP2F/sv+aABQACoAn/8N/uv9mv5tAOwAxQEGAuUC8AICAcb/i/6i/u/+2v/X/wsAgf/t/pT9cP2x/s//BwEUATEBWgAbACQA2gBmAeUBygEVAqD/fv7Y/cH8qv0g/ikA2AAMAnkD8AOgA5oBBAAQ/1D+CvxV/Fr8HP12/dH81f1k/kMAuwTDBnwH2QaoBWoEQf/7/Nn7FPse/D781fzF/Bb9z/3Q/4ABsgIeBFgE1wOFAPH/B/7U/Tz+fv5kALIAPwF0AX0BigC7/9//NgAL/yn/2f7Y/p7/jv6Y/q7+gP/RANkCVAPuAkcBNQAw/7v9B/5c/uH/1f9w/7j+hP74/sX/vgAOAfwBzwLzAjQCXACV/w7/7/+g/5QAGwAiAKX/1v7H/Tv9aP1V/gD/sf/3/ysArQFJAV4BbgHaAYYCSwJWAt4BngFsAIP/CP4n/eb8LP2P/c79O/5k/g3/j/+GAvMCqwOxA3IDkgLVAGX+WP1Z/WP9//11/g0A1wAVAU8BCAEkAVEBawGaAM7/D//F/lj9MP1C/eD+OQAyAXoCDgP4AmEC3gBO/6H+1v0l/r/+HP9e/0v/0//Z/28A1QFKAoEC2gGoAFb/Bv2R/An9v/3k/68AYAECAuIB+wG7AIUALgATAF//I/83/lD+LP4+/mP+3/7kAJIBVAJHAjACpwFVAYgASAAlAPP/xf8b/wr+iP1r/f79tv7L//EAWwGoASEBrwBuALv/CABEABIBywDRAJQAtv+F/xj/2/5N/97/BwDw/7P/tf+e/3j/ev+v/yUA9gBjAcsBegE3AdkA5P9Q/zL/yf67/p7+0/52/oP+yf7J/5wAGgHAAQUCNgI4AaYAz/9N/yr/XP+O//T/MgBEAEMA+/+L/3//qf+q/2v/M//M/qD+nf72/uj/tgBmAaYCAQP6AgMCigEAAZT/5P4k/pP9dv2t/ZD98f1Q/jf/QAEeAsQCygKOArYByv/P/lj+if70/k7/1P8FAAkAUQBHAHUAuwARASwB+QCLAAIAmf++/r/+uv5t/67/BwBMACgA9v+9//T/IgCDAIMAkwBwAFwADgC8/7D/3/8VAEoAQwA0ADQAAQCs/3n/mv/Q/yoATgA5AAEA0P+p/4//mv/b/zEAWgA4AOn/yv/O/9T/3//M/8r//v88AGwAogCgAKkA4gDSAIsAJQDs/6T/BP+6/oP+rf4Q/3T/aACRAMAA2gDsAJMANwCa/4D/gf/j/xgAZgC6AMYArgB1AEsARwA+AAEAo/8T/9T+lv6C/sL+H/+L/4EA8wBQAZsBhQFWAckAZgAKAJf/ZP8t/8T+kv6X/gX/iP8GAOQABQEoAeMAkgBHAAgA4v/M/87/yv/j//X/3v/d/8n/AwAbAC4AHQDv/7j/eP9d/03/yP8UAF8AxQDGAI0AdgA4ADEARABcAC4ADgC6/4r/dP8x/z7/Xv/D/+r/EwBbAG8AdgAwABwAFQBTAGgAYgBWAAEA4v+s/43/hv+o/93/8/8AACoAQwBCAF0ATAAxAOn/zf/N/8z/1v/I/9j/4/8HACQAOgAwACEA7//S/7//xP/k/+3/BQARACYAVwBsAGYAPQAUAOn/tf+m/7H/x//W/93/5/8SADIATABdAFgAPgD1/8j/sv+Q/4v/lv+4/9r///9UAGkAeABuAF8AUQAlABIAAgDt/63/m/+N/67/zP/w/yMAMgA1ABsABgD5/+f/4v/p//D/+f8HAB4AHwAiAB4AGgAXABEAEgALAAMA5P/e/9r/3v/n/+3/+P/6//z//f8CAAYAEgAWABYAEQAMAAoAAAD8//j/9v/2//f/+f/9//7///8AAAAAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAA","AAD//wYA/f/z/wEAHwAxADQAmwB7AEgAGQD4/13/Rv9v//X/GwC2AIMADQBr/2z/Tv8s/3H/WwDCAC0BJwGUATMAw/+N/03/M/9bANMAyP/4/+n/Yv+g/isA0P+4/6v/iADO/x//wv+n/6H/IwB1AQIBWACHAKH/W/5S/9v//P8VABcBaAE3AQEBvQD8/yf+E/7y/Y/9y/5JAV8BIQGJAL3+YP6g/9//LgDOAKsAegGT/50ASwAaAIoA2QD8/8v/NQCXAEH/Cf5x/W3+SP7P/6gA1AFKAeX/r/9h/ocAWgJ9BIQETAOYAWv9JPxI/Gr9PP5XACQBEgDe/8MA2f8gAef/1f6K/jz/IQA7AIYAcf9DABT/PQGMAhwD9QPEAScAbPxM+vn6kvwX/xMBAwCsAFP/G/4GAB8BQQKCAcABPwF4AX8A9wCxARH9gv3F/Ef9F/7vAYIEaAKVABf/K//5+iL+kQBFAhABFAIIABT/0f13AL3/GwGwA2sBdABPAOD+oPxq/vb9sv9tAeYCNQIuAhEABv6v/gkAOwB1APoAlAPdAXcAdf5d/aj9LP7u/RH/GgB9AOYBqgAxATEBKwFe/4T+1v7NAD0CgQKDAhn/2P6B/Yz+Kf7r/4j/+gAFAV4BV/9H/mwAEADJAlsB6/9e/8v+0P1pAGICYwHUACUCrADJAFQCYv+S/D/7N/3v+7n9gwIOA3QD0wKhAsL/9P/L/ov9OgE8A50B5v3r/c77HPs6/lz/BgETAnwD1AJqAL7/av7u/tv+uQBsADr/QfvB+777i/1hACME7AT6BR8FkwMrADv+6vyv+yn7aP9j/tP7Cf+B/rX91v/ZASIBeACmAwgEygIOBIkFwAJzAqn+3/3T+Mj4Hfro+4n/1QJwBCACzQGaAYkBE/+2/7r+VP1V//4AYwCW/Wr/dPzb/g8BvAINAgIFqwQtAUP/b/4q/Hb7lv9j/30A5wB8/mj8jv1zALP/yQJiA6ADlQOTA2sCrQHu/pv+EP1e/Vb8rPvQ/TD+BwE/AbYCyf/+/+sA9AABA0sCWwF+/sP8XvyP/Ij9f/5YAWsD0QSwAkcEAgPHAXT+u/5E/eP78fuw/c7+cACdAJf/J/79/uoA9AGwAqACWAHFAZYAkwAeAOT/OQBoAPD/av2U+0D7x/tw/QkClAJ/AuQDhwLIAn8BdwL3AOH+Tfxb/a38Mvyi/tz/5AI8A7oEhgaYArkBpv85/hr8bP0y/xj+VP5A/6P+E/4f/i8AZwEEAmICgQIOAIj/0gHcAVADnwJVAvv+uP01+9f5ovv5/E78cwCdAiYDogJQAvoBxwDFAQUBNQFAAKgAnf6l/bX7r/rp/CT9UAFgA7UGDwTFAoL/nP7q/Z//lP9JAOH+Y/3p/HT9h/+MAPsBSgEsATkAJQDJAPcBcwELAq8B+QAWAIEAGv8Y/eP7+PqM+pX9MwDrAk0ERQScBAsD0wBF/jn9m/1y//v/LQKSAWH/WQBR/9j9rP9sALkBTgCHAH//ef4p/Ub+w/3JAboCOwK3AQcAkf6u/dr+uv/oAB8C0AKlAuYCaQBo/SL98v1S/SD9gf6r/x0ACgJgAqoBZwEE/xL/hwH1AjQDkAGJ/yn7hvxW/3/+jf+nAFT/vv8eATsCTAC7AU0AnP+V/t//G/wT/AD9gf8ZAa8ChAK+AAb/kf8nAVUC6QOCAfEAAgBf/w/9x/0T/+3/dQGCAJ796vtF/Xf9lwBXAvEEZgOjBDsExgHr/xL+/foT+QT9Pf+PAZUBDgI//4X/mQIvAS0BXwAZAjwAbgIUAf0AXf9s/hn9qf1y/UX+Kf1H/ur+Ov+dAKMBZQI5AwcFIQX7AkH/+vwf/Mr7Hv6t/XP+Sf5s/8ABagI+AxcCUgFPAIsAAgBSAFoAJgGL//b+Zfws/Iz9N/74AFAD2QPsAGIAFf+B/Z7+nQCwAJMCcgNpAF0A3f1O/WP74f2I/YsBTgI6A+QBXgLZA3oCfACC/yL90vyh/Sn+Hf+a/SH+p/1V/bYBNgKEBRMEugEqANv9UPya/Gf+Z/7PAHkDHgNPAb0BIAFl/2r9sf3w+3oAygH3AYQBR/9H/sf9af/q/2QBJQJSAfr+HgBKAn//EQJ/AlQCWgEQAOf+vvsm/DX82/zM/QwBOAGzAtYCcgEWAbsCZgEaAT4BHABO/dP9Cf6Q/DP+aP7q/oIBiQGQAUwBNQBt/w8BnAJ/AUABPgAu/p/8D/5Y/4z+egCTASj+W/3A/hACSQH+AugDxQI0AKH/JP9R/usBigAG/ob9w/1w/WkAu/9cA/kElQKrAfoAEv5v/mD+A/3k/VACbf/WAGcB3QE4/osAGwHgAen9Y/zP/A3/QwUZBnsFMgH+ASIDXwDm/rD7L/yI+Bj6Ofyj+2QAHQLVBUsF6AbFAx0DZAAMAAr/2f7l/0gDOwaSAxQCoPrx91LzNva9+IL/SwLxBagIUwmMCI4DkwCx/Oj8z/va/gj+XwBqAHH9ov1R/VL8Lfs9/8QAnwUaBbsF8v6b+cL3d/nc/J39dgNSA2QD+QPzBdAGqgRFA1YCOP2E/S/5+vUX9ZTza/aGAiAE6gtUEOwODAQsBZn7hfdc8zr2y/fF/jwETgQmBA8FuwEDALf/NgGtAkIC3ADU/YD+1/2o/Vz/xP+Q/+r+XQGCBCgCoQDxAJMAtANhBWEDWP6O/p34GPg0+HL5BPupAMQDUApXDFcKgQY0BGX/pPrt9ZH1dPjb+tIAdQNgBW0EugJi/7X9j/4Z/sD/z/7A/k4CUAF2/6MASwUVBbgD4wEZ/wf/QQD9/tb7PvtV/WT7q/yi/wb+YP6n/wQCSANjClQIrQWcCJMDBgC9+ObzyPAP8+74XAB3BakKAQzEBhP/4f2d/XL8uPxH/8cAiQBEAHYBbP9y+zj7PP3M/agCZANiA/4BRQCHAh4BZf/ZAfX+rvzg/sL9Uvry+qX8VwCFAEkJwwt1CG0EOwLd+g34u/e3/Lf5lP0z/xUC5gMgBboECAAj/aT8w/6C/hgC8gNpAjoBjAB1/mP88vwS+lf9QwG7BRwEPwZ0BAYCRv5F/NL5vfkb/hv/1f9DA6kAXQLfBEwF9wRZBAUBkP4z/WH9QP7a/oD+4v/SABkBeP7k+tz80/5FAnAHDQgtBikCUwCn/Sj97PtG+w/9QPm/+sr8Hv6lAiQH6QioB/kFpQDR/jn9VPot/M/83/oO/wwCaQOjBuQEbwCK+zr6KPjM/G4ACALnAYYGowU3BhYDZgKs/2//0v6I/yn+ovzd+Db36/oO/vz/agNHA5sExQQWCJoGyQWz/zT+dPvj+gT8xv7L/7X9L/0NAoP/TgVGBSYF3AI9ADz/5fvG+f35FPyg/R8BlQW5Bn8DrgD7+/v5E/vw/ycDIAaXBvAEcQJx/4r7WPj2+HX7Ov0DAhsE0QPGAr4CTAQ/A1YC0/zC+3z4avnH+tP+1v46A/wGtwrTDAIJUAWD+b/1N/KQ8vz1//7qAkEIrAkMB8T+HP9m+8z8owD2A3QFpgJDAbP78PwB/SX+qP/jAXr/Ov49AM3+Vf+o/hz+7wDXBaYIogUoBmb/Mf1d+9f5B/Yy+CP+cgNwB0QEx/+P/lT+ef8gBXAGdgwICXcC2vsA8jzvl+/69gj9eQSWB/cNNA5yChkEof+8+Fb3TPr9+iwCmQQ9BqIEXAI5/u37WvcE9wP6Mfv5/6cE8QNdBBcFBAmVC5ULgQWK/9f1DPDu7u/yfPnj/p8KwQ5DDQUG8AIF+Nf0RvT79lYABQlWCbUHXAZkAk0Axf3F+r745vmM+uP9DQHzBPECUAQ9BJwDFgOwAlIBCP1e+dn17PQl+ygAZwkSDWQPrQ7hBeT7mfcK8fLu6PQC+Ff+qQOwBTwF6QXdBnYFwgQ0BDwEAAOVALj/wf1C/kH7iPZK9V7z7PmG/xgGSww2DK4IlwiSA7D6u/6b++8Ai/24ALX4Kvht+ED6JAOdAv4FpgHv/J770f0XB2gIOw/NDBMIVQN9+O/yquzu7fvte/pA/TcNVRMTGDsXFREPAn/3he7a6gjuMPGJ/6UHBA19C7oEY/6I+Wv14/XZ/TsDxAk8C24OvwuODHEHRQTy+ZPsPOcj5gPqk/TW/44NBReiFyoRiRAuBKoAGPab87jvzvNI90/9IgDuAXMEpgdVBof/HP4x/b//6/8aBDIFhgcHBnoF0//R+v7zmfRE92H8egDXAbECDwAyAaEBwgHkAU4DywR1A8ID0gX0Ah8AhgDm/JP3ePdn8432+P2MAEkJdgyZCxIJcAlsAgX8W/DB7BzrvO+F/KALwBNBFwoVnAxmBoH74vBs8CfxCfSB+hz/XgCoAlUGfQZGCOYDBgHK+7z7XgD0AEEKRQuWDKED+gCe9nnv0uxP8Any8/yzBE4LihJ5E3EXBA9wBEv9KfAa7Nzsz/Dq9Gj6jwOAB2UMnQvzCz4C7wEOAED8Wfm39Vb4g/oHAtYHTAi+CKACpQGB/DT56/g/+6/9Hv4wBD4DcAHa/18A6/8fA7cDiQNhANQAtf5v/Lf8/vtx+5v7FQQ0Av4G6gTtCZUJ0QbNBMT4I/C47S3y6vM7/jICDwnVCYQKeQgOCosDawDn+Rn4nvcO92P7cgG1BZoGjAZO/Xr1qfCo8dX3y/+/A7oNGw5bEGQRLQ2UASX7EvQt7WXxqfC59tf+lgCGBhkOOgl1CQ8Dsv+L+QH/M/kT+aH2wfvF/moHYxAxDgsJVAUd++z24/SC9Mz6PAFLBlEE/gKh/j78tvmL/2z6nP/MBQcIywkODOoP1gbr/ob9vvgo9brzi/JS+M/7L/6L/NkAkf6mCBwLJQuuDKQQ0gft/ND4qvXc8lXstvHg8+b+RgF6BBcHsAe8CpcNrw6RBtD6svms7ibvq/Qg/gEDJQVNCRMGoAfNBogEiPx7+6b3pPes+TEA5AKSCU0MNQhUBCj/gPn09DD5yvfO/hP59PqY/PIBMAglDhUSQA6xBhD9eu6z8I7xXvdo/JAF1gixCEIE1ADN+aP45vOI9Rj/dQa4ES0U2xF0BDf/nvG4797y6PG58lH/qQVeDGgNXwaRBPj5NgHCAxgJXwhaA6/8hfg79xn1z/aK9q79kwVqDn4RwAveB/b8Bvm5+dHy3vNn9qH4PQOPC4oKIAT4BeUAhwGFBLwF8wBTAsb75Pfw9eH0RvVG+5EE6gx1DEAQHwWJ/573mfQK9eb5VgGkBgIGAgdPCh8DhfzM85ryc/Y6/4EC4gmxDe8PTBJnCs790PPK6WHnsu5+83v7PwHcA/sJNQqyCbMLLwg7ByEAnfyL+Y/8EP/w//UCEANi/yz6E/WK9c/5s/rF/6f+3gYXBbEJpQl+CN0CVQK+/sH8XP/H+3X60/z++Nr1L/Yi9Dr3Fv04BlkKFQ1ADeUITQhVA2AD7Pxh/Yz4ofa89uH0u/i7/vUDKAdvB74J2wMaBqn+AP3f+wr+4v/T/2gBmwDB/zj/sgAA/XD6qPfM/A/+zAL/BiAMQRDXDSwDTvzo8OPqTOrt7fX5kAUQCz0TMhIpDHkHHP7Z+6X0uvkY9tD9if0nBAEIYwa4BLn7Xv0q+icCngIBAij/qfub+Mr4Cf3tA6sEmgihAsMAmvhn/LD4xv14BOwENgjzCBIFev3j+/L4Avip+un5Ffv1/kYDNQWJDoIMaQ07CRsAhfyM+i4D9wDKAtn8MftF9GnzGfb4+58CZgMUA48IpQpyDqMRwQjtCjoAvvgQ933zs+7579nz9flXBvMJzhBCCYgHyAJN/+r+3vsy/uoAhArVDS8PqQbo+DXzBOtv6frsXPN8AmgIlhfRFbMPIAZiAqoDVf9l/WD4zPGS8J/wd/p8/sgAvweLBtkFhQJRBAL+N/q6++n8PwgADgMGqAIo+Tvz0/Wo9yv5yfu1/yAD7wcnCecPiQjVBIX/pvuC//sBlfxu+xP3vPbh9I//ifxQBLwFDgsXEkoPCwYyARz1Gu1M8WzuMvh5/NQEhw5xD+kNTw0MCav7/Pis82L0NfjjA4MFJgK+/4P6uvcB/LT/iAGRBjIKDAfJCKcC7Prc/En/ZQWoAa4CvvP98O/pO+8E//QHCQ2eCn0KQgcTCfMISgjmA3j8efrb+lr2wvOY72zza/cfA8gH5g43DLwKYgZSBB38g/xX+Lv83ACMB8AM8gB++Z3vJ+4R8ej74PzKBJsOSxPpFo0V4wdYAfj9rvtM/7H8He8u6P/k7eix8IL+sAy4FkIb+BZMFgoLGgKj9YLwsO0987D4g/wI/e768/jS+YIBzwBPBxYMMQyRCicLsgY5AVr2q/Gt8h392f12BjgHHwFU/6D2rvdX9bT6DP9hBkMLDw5VEB0JcP3K+Un2V/a7/nj8LvoW/VD+GP/4AsgBpwSkAav+eP9KAxb+jvxf9Wb87/piBrMQdBPdC4QGuvqp8rTvfO4E7dL2qQQuDR0T7QUL/9z5Ovti/CwC4AC//Xz5vP8YBkgI8Q0uB5oIegDq/Ef2d+/26ZXrhu+3/qMN/xOLFgUShRAQBwcEogGM9jzwxOvQ7RrxdfqSAO8EHQggCaINsAleB5MHiAO1Akr6PfW697T7+AAt+4/9O/4cA4b7bPlm9xn5IgKXCcoP3A2MBz0B6v1q/rP9uvsd98fvk/Jp9gP9mwHFB+QLagx2E0kKwQm5+Qv4bPTo9NX59vPd+Tr+iwj6CnIQOQGL/czuQ+1B+dgInQaYCb0F2wcYCDMH4v+Q/2v/B/3n+g3xs+nN5wrtRAHZC/cWWB0xEOkLif5v+KPxX/Nk9K71g/7RB20NqwlI+Kv0G/nZ9k8AOv1B/Rv8DwQNBQIF4/8N/rMAZgXKEb0P/gqd/sv3ju747MjsBvSuAPsJQAwqCSAGV/3n/Gf8sv2zAcoK/AefBDkCfACe+Tj8O/yZAMkBqf7h+vn7Zfo0+Lf4Ofmk95oDXwm4FFsZQB1wDmz5Y+x66Mvsn+zo9r39LgnGC/gFSf/q/sj+oAYcDsELCgIWAKbyzPar93b8lvzu+yb74foiAVYD3QYZBNQBBwISB68M8w8fBvD+T/G46s7sv+9M9Yj9GAXbEDwWIwspA8D5TPiEAAwFcwquBcP8nve/79f67PsDAYgEtQjUCCYH2f7s+b7yzfTy87z6/wErBcALRg1yDs8LlAvs/0wAbPvy8k/u0uyQ8zP6ZAUkAeEHIQGsCEkLBRQLEBwL3fyY9Mvucuzg8gv39wBcCeoNpQ3wBEUD8PxY+sT7GfNB7qfyZPjWCZMZHBrsEgYEqvgU6x3xJwDy/sIG8AJv/z0FhwAS99L1E/b491UApAPUCIAKrgovC20MIQc5/vPw5+k88pIFIAEW/qr3HvpH/TgNEhOJHPETlQ29/WH2X+cw4OvhPO97APgPhxIPDVIIWgE1/136JgJNAG0MKwW2DysHFAFB90zyQvM/8pfzyPK+97b6nARDCH8KfgIPBEoEqQnbD/oQdQmr/kL6XvcV9u33OfiK/UL1gfHz7yrqfe8K9ngQIB1SIdEYpguN/RLzuffS9lQCUQQo/i/8/PkX/MT7T/vH+MD5wf1999n7o/dkCB4OFhqlF4II+v+d+KD2h/jw/o74YPuG/GwBMQBRAcgEXQSnBqX8u/gS+Fbw8/6WA4wOGw6b/UD4CffnAgwEhRG/BG0E5P/TBXIADQc2AYQDXwC1+If0W+km7Sz2iwStEI0UPRJDCU4Aefw4/0cCa/0+/8b5kQVl/l8JU/4P/oD+Qfv09q/3qfmX9fcAMwVaBmUE6wA89TD5qADdCEUeVBt6G6gPmQXc+VjyJ+yL51DpKO1w8hv3ffoKBZEOXhZuEFwM+QroB5wKcgvjA1YDe/qs8UnxzfPm9RD6nfyZ+br+KP8W+cz2kACLBnYUmBZJCmf8gPvw+2sBjwgiCK4DMQLf9pv0YO7W6sDx6PlnAdAGUwZiArkGlwnDDboSQA6QAADyW+kk79z27/oQAeUCqQYlANcFDQeoA1QAGQGz/1T9vPew9uzv5/nw/j4HFgZUBbMGtQimCoAF6QbE/OD5U/ZB/BgFlwaL/yD5mfOi6oDqiPJK/SwO6w9qEvMQTwv0APH1lPKt9pIAvP1/BWYBUQRDB8YAtP6E/Nz8++/i8HnsuvhH/SsNyBMxDysJMQBf/e//IP/t/3ADcQzKCdEIUwKN9GDyGvHO9GXzdvtr7yPxHe7//XsQ8hpQGx0SIgWK/PH8oPvkAzgELAW4BGgChvaC76vgD+Uh6mH7LAPgE1gWBhqYF1UREwYj+R7rqOsx+zoEjhKpCxkCdPTG64jtp/jF/tkJthSnE7wHMQLN86313fruCMAQWgyK/7Hzyu6L7P/xV/sWCg4O2RCsDEANVwXL+ofyKvHu86/5Df4yAOIEaPz69+fwpvZ6/p0GBBRPFywWTRQdCy/8b/Dl7Lvmju2/8Qf6GQHo/I4A0fqq/Rn9qwTMDFARJxG7FTkQOAiy9KfvxfEN9j4Bav8j+4/9YP5E/D75QPxb+7z1fO+K9moO8xDBFFMMtAlx+u77/wUIC60KOgv6/pPxo+1F49/koepe+9ACTQtRAAUAsgDIDB8RshhSFK4E+PD78Fv0jfeFBST/9QjACXcGlQCr+Eryq+7H6T/yWf1OAfAIbRY1G5sWJRMCCeD4wOzB7UXx6/YJ+xz7lAVhAS4DOAhb/xv9CgFe/IAGZP9rAU0H5ALt/LX+0f579IfzL/FH+UEGMwqjFP0gjhnWChX6fe+D5vLscfCB+ZL6CvRj9Mb4tgZTCWURmw+BCg4SuAhJB6MEOwWa/Lf4Nvcl69juIfGa+08HKhM7BNH97vUW9rwArBCHDccRHAF7/Az/sP8zBSIIqwfm+Xv3KuzO5qPr/e5uAgIJagxEDoQJDgyLBisJkgRi+6TvEfP9+koIkAyNDDj7Ive08Zzwvvrf/YcBYQHgBqoCn/ne+FT+TgRvElwd0RmRE0wAdfSy7bvrDe5q78b8UAMqCvcGSwJa+hj18PZa+24E3hCbEZgOKwnyBX38uPe+8Wv13fxr/2EAaQWjBAcEIQOl/Pr2bPuQ+1UGogo+DIMEdfdc8Tr43f8kA6oEqP/v/5T+APra/6oJtQvJDjQQIAqf/rj1a+lp8Xv1zPU09D31bvdw/igMNhXIGFALOQNT+c//MwzqFJQTwgqh+dzlGeJO3R7h8u9F+CAFlA80DN4Nxgy5ENYUaREuBoP75fRs9h71vwB6/XcAqvdY++D+gQjRBQoElf5Z91by4vPq9iYBEw+JFM8Vag1JAnD5bP2f/vn/X//v++f0N/c//HD4Pf6Z++oBQgZnDs8M5QgHAmz9Gvnv+HL8t/l8/sH/nAM2CDIDLQWUBFUCiAMF+Hnw5uzU89gCjhPWE6IMav2+9KTu/vqTB+QFNguyBEb/aAKsAMP1jPPa85/4RAJZBzsOYg8sB04DX/rh8rXz5O6s+uEFvxX0B//9Qevg6X/0VQndHRIogB4eD877EerQ4PPfiuSY7VX5UAPaAuMASgqCDZ8XtxRsEk0AKgZG/AYGRQRzACz2VPCR8BHuo/I39T32RPYd/RoBmgdIB0EOEBP2FgUX+hCBB1X2QfKZ8/j2LPg59PH66POI8b/zR/FN+NL2FgvIEHgXTRheFiIMwAJE/W3w3vFS75PvhPl/CDAKzAjYBCn9Uvsa+Ez0mfjc9A8F0QbUD+8IPv5v/UkBNwTcBmIMxP/4/Ib2L/2QA0YIZQrSBTQBrPUj8HDx3O/d/G4Dewj+CRH8hPxb/vAJgAh5ECYBtfwy+WEC5gSKDF8KOQpkBFr3FvTo6l7tgO889ZT+zAM6CP0I4Ak2DqMOOAgx+374bfcDBoUMHBNLCaMBbfQf64fpyPcs/f8BcAcmA536D/eX94f20QKfCvsUWSTRGJQS/gdFAHX4ePOa76HsDu8S7RrvM/ON+F8B6QYCDu4NQBGKFCQT9BNDDq0Ehvha7o3rMe99+IT5eP2S/VD7dwHlAtD/nPri/iT/JQpmDxwHywDVAjP+NgBNAtT/c/yK+if0D/l6/F353f71Ac7/2gRCBacDegI0A68C3f6c+kb4N/S5/VwKDw5CBTz+vvIp85z3pAJpD+oPpgzfAqb6qfJJ7FTu3evH+Cb/NwilCrUKJw4uEGkR1AVyAZz3NfMr9jb/+QbxBtD93fQ38XbxLvV9+8ICWARnAq77MP9IAnELVwnFB8cJBwZb/ZEB3gLqBnoJowMt+ZzyPO8A6zLu4e5/+iH8aAUPDXgJNA/BDXgPtRCXDfwCJvrU9VT2BPvYASsAWAAy/1/4fPdW9SDxsfDT7675NQfNEOYS6A99C+YJaArhA/gG9vwZ+0L42vc+9jrzHulA6iDvXfw8B5MTdRfsFpIQZQp2/333dvFd9N4CpwWmBr32Ie9M7vzwmQJLEZ0UJxVyFs0NdwGB+qztO+pZ5wrwsvoZAC4IHgZMDBkMoQqVA2sDZv5iAOsCIgc/Ayj1ge9n6/bwj/wIA4QI5AyeAxz5KPKX9Uf9MQekE14RCwwhBlcA0fh/+MX45vQm+i772v8rBFv+5gB1+Oz2PvSe91wAmQ0FEj8dOBrUEgL/1u8/7t7sT/cp+zj+yf9Y/xH85vkxAAD/Ev00+OT7qwltBoMJaQk9DgYG2AVCBq/+gfsJ/bL2wPUi9o/z9/U591T8Ef9bA639Yv7K/g4GhgjFDTgQkAdeABgDwgJp/WX+M/F59RD66vqK/9T9ufoF+RX3hQBmCV0JBQcgDM4GrgTtArr/8v41+L/34vP69CL5nfqiCb0IFQ6KELQGi/xf/L31BP3i+jv79/5o+WP0oPrP/EH/mgKYBawLug15CMcL1BXCDogExPiW7UTm/urC8N34v/6r+/36Kv18BGIG/Q5IE0wR6RJxCJH+Mfrn+Fb0jvZk+aX3Yv5mAHME+wlPDbsA1vlZ8nzyTPieA0oGWw9qCMoHYAiCBa8GnAFI/xb3Qfts9Yjvn/F68rj/0gSuCZYLkQiPCCL/qQDK/kP6Cvce/xoEOAv9CPwC5vTM8j7xaPbjAdUHewd1BCYDHwD/+eP63v1k/eQFSwsXCj8NzQSNA1T9Rflc9UnyY/jn+xQEoANaAVL5DveB+YsAXwnZERATzAyvAkn5zvRv9mj0FPq3/wAB+v+bAQ0ChAPuCPkFfAMRBI/+1wBpAEoAyfyW9pTw+PFD+UgAswdpCH4Nmw3gBpMFoAVMAu0CzAOlAeD6mvRT7j70I/qy/FX8j/yP/HUA0Al1DpkQbwh8Azb/XQE9CKML0AgKAJz1nerf7VbuEvCb+aj7hQOzCcwKNwpxBvEFIgfxBJMB9v8EAIAB5QFKBJP/gvzp9Af3SfnUABoBawPNA2f++vwE/279SwHnBN4DuANUAtb91QBwBgQJnQafA6n6efJd9Jf5Bf2+AAcBqf9PAQcFuATIBQ4Bwvyr+J37D/9dAWwFJgWUAkEDef8o/sMA9gBpA/X8YPiv9Of6oQE8DJIMRwpL/5D4ffII9jr+GP4YBuMEpQUpB5UFlfvb90r5vfnbAfsDLArRChsG8gPD/h34t/Wf7cL17P7OCr8FNQNk+jD5Fv+xB5sU6BjiD3MDq/aA7lzrgO0M8zf63P5oBR4CuAA7BZUEwAueCYoJagG6CNsCYQlVBSb+CPQm8P7vb+9J9DT6XP/r/3MFjAeYCd0FCgb/BhYJDwpiBzAEHPrr+ar7k/vT+1T4Hvtj93D4Svq6+UH8w/fFBBUJWQ/8ENsPmAbL/+L63PNS9gX27PeT/jcJQwncBm8DLfxj+/34vPVI+cH4MQVmBjMMjwbL/a774P2gALkDcwlHA2YDx/5IAU0D+wKFAmf+8/pq9N705/dW+hYFdwmeC4UI3/lu+Cj3+ADfAhMLpAPkAZYBYQSqBTgHJgUXA7b+jPeJ9uT0fvY2+p368P/KAccClgPdBLsH4AdMA7382/xR/94J3A6iECkICP8i86fte+tC9Zz6AwBABjkFBAGg/dT+BvvgAUcFFwy0FBQNLAg8A7MCv/6r+hz03/C58ELx5/Id+LD8HAR3BzYMHAsLDaUM3wlTCPcD7QAE+XH1XPSP9aj60vy1/9YA7/7MAHUB0v17/M7+V//LBysKiQSh/7b/aPqv+kr87P2/AL0A2f4HAvsC3v73/Lf+Cfhj/Er/EgLPA9kDEgUvAYb+Zvwd+LX+fQXOCPID1v8m+Tb5W/sTAXMJHwrWBhgAX/jv8tXxaPTm9QkBIgQ1CV8JUweDCHUIYQhKAKz7V/d39tH63gK+BgcF6v82+F/2gfXf+AH7dQNlBN0Ddf3y/IL92QRsAxgFaAnoBvsCEQQHBSgF3AIS/jv3H/It8TPznvb5+LMAIQC0ARQHBgXdCHYJNwtSDBEKbQOt/AT4jfg5+zEBXQDtADD+Rfg0+EL3y/du+NT6owDhBj8KsQoICC4D3wIuAzgBTgTdAOIBJf8z/XH6gveY70nvTvE6+jcBfgx3EjIUCBFdC/8BfvjX8gDyIfx2/Jr/PPtD+jj9pv2MB3kMXg22CiAKOwNk+j32XfO38kPyZ/jq/cf/PAfdBmoMwQurCisDaAFh/BL8v/0GARf/Rvf89EjzevcH/5sC7AbjCloFKf+J+oH5f/2/AecI8wetBEoBGv9t/DYAMwIT/RH7dvmO+Vr9KP0dAer+nP3G+3b8WgEiCG8JQhFfDlALVwEn+JD3n/Un+t/8dv5y/nb8sPqn+Yj/EwC+ABL+2v/1CJ8GpAfxBlwG+v9o/E38OPqa/V8C5AHcAXwBofyd+zb4wPYa9s/4l/uI/3sCnwgRCjAMBQ3wBrAB8ACC/9f6HPw29WH4lPzT/fgAhwCS/4n+0fvI/1wCnQEsAWwHgwVuBWsCwP6k/vj6l/yp+V76Q/u7/KIHKAdDCk4KewG9+gf6evW++lL7nv4fAY39QfmnAGQB1wDiAOsEmwkhDBsImwcFDLIFOP6Y95vxnu0j8Wf2M/0WA90ChAEwAQcE2QOHB6MIuwY4B2oC8fzR//4AHf+A/x//t/yo/HX7bfsd/30C0AAm/zUA1ABJ/6oBZwJZB+UBlgAsASH/QQQYAm0Bp/x9AI79BPqf+ij5V/xK/l7+KACvA2wGTwWgB1MGDQAG+zf+bf/5/1r9XP3u+vb8S/xbAI8E8wdfBtYCEwDZ+1L3kPm9/Wn9XgSYBUMFJAjGBa8EDAPA/+/8MPku+jL62P5k//v9Svvb+HT8kP8RBoUK3wxmCskEFgDv/In6c/hq+dD7f/3a/S8AdwIfBWkITge5BXQEp/48+x/5fPh8+d76oPq5/Fn/uAI+BZQDqgVWBaQDtQZiB5EFsAMHARz+vfmb9SnzNfaE+/r9T/+DAOUBOQQeCT0LNwsqBEMBYvwg/Ez/tgF/BOoCvQHe+rf7Mfmh9jj5Uvhu+Df9nAEbBR8HMwkSCDQGQgKiAcwCNQOzAq8AMv2B+tj0Lvfr+YAAiQMuBkgHmgHg/l399fu3/2gDGwNhAo/+2vnt/HUAsQRiBtcGIgQV/d79Bf3O/mP+Tf7p+8/8u/22/rv/kwCY/0f/AwI9AxkD7ANNApkApgFsAFn/ogCtACYCOv8R/l36i/0x/roBgwFdAaX/T/5W/xcACwAT/6sBWAC8ASMAvgC5/W79jADAAgAFXwbSBUgE/v2w+n32rPTL+N/59wKbBqAIhQRFAp/7l/ni/ZkAGQlDCjIItwF9/5T5MvrZ+/v7zPr5+PT4CPie+yoCpQYGDSINQwpFA/YCIf/i/jj+k/wT+gz6afqy+un8HwD9/xn/IwBqAMICPwMnBeoEgwV7A5sA1v+N/FT9RP+jAPz+uvtQ/OH7uv03AK4BJwJ8/SX+Ff3WALYFbAkoCC0GXQCm+SL39/Qt+DD+sgaeBpoGSAXKAZQAgf2R/E/+wP3N/0j+6f3x+vz6cv3WAZ4EFgYpCK4EjQKQ/en+UgGJAiYCcgAq/m38M/uv+9X9C/6j//z9TP+h/qsBHAPMBLoDzgK7/+b9i/2W/s8AlQGMAgMCmAEX/+n/3QCVAIP+g/oh+RH4Vfnn/EUBSgW0BdcCKACTACMDzgUiCvkHqQRQ//n3bPWg9jH+NAB+A6oCP/8o+1X6nvw+/+ED7QSSBwsIAAON/xv/sP8VAFH/uP92/mz+r/ua+pD6Rfz2/Tn+KAA5ArMFhgeSB7wGzQPHAYD8Zvro+p37av3a/Hj9mP6q/6YCNARUBjgEigEK/iX9s/2Q/UQAdAFWAED/Uf6R/VD9+PvS/LD/+gM8BH0E3wNwAP4AfQGtAv0Ayv9S/ZH3LPad+Or7agSkCUwKcAXHAdH7+PkI/U7/dgPzA5gDq/4y/bD7YPu6/Jz9c/8uAMoA5gHMAaoDwQMcBFsAIv47/br8CwCEAlUDDAI8/5f74foh/q0AhQIsAyf/5/1a+Vz7i/1OBG8GwAUMBacAh/6I/6gCwANnA9IC8/1J+wb5Tvvv/PL+5/9u/tv8Mv7K/YMCbAU7B5oIUQiZA3f+c/jH+KX76QBpAzUFSwQFAA7/Oftr/PX7Ov21/Kf+B//oAPwB0QP+BTkGMQWtA8v/9P2b+yv7vvye/Lz7nfp8+7n+pwJwBuAICgjNBBUCCf3s+1/8Fv27/xL+rvup91f4E/0uAc4InwsaCjcGywObAIL/I/6Q/XH6w/Z69Kj2bvlWAEEDlggzCnsJEARHAfD+E//CAPwBJABF+1f5avfI+D/+HgGqBIoFSARvAMT///7E/n0AyAH6/9b9P/x1/UD/eAP8BCsEVQOvAAUA2/+C/ycADv5Y/N76rPni+uIABgPTB78IugcJBVP/av0Y+mX7W/1w/7X+Hv2m/Gb+iAFaAxoFCQWYA3ABHP01/OH8vv9NAVgBWAB9/Wv98f4CACADugNIBCIC6v8K/Cn7tfuh/sX/CgC6/3b/P/9IAeAC9wUvBxMGAQKj/vz51vhz+cn6ff1M/v79oP9uAbgFwwevB2sE/QFL/dX7Pvov+3/+Xf/U/hv8jvtG/XP/8QQVBwwJUgjLBJP/Tv2B+mf6mfuL+1D7tvqO+5b+mACpBHcGbwj3B0EEGgC3/tz+Gf9z/53+GPwz+y77ef3x/uQBqAJHAlMBHv/1/qL/KQKmA5sDfAIn/zj+8v13/n//uwBjAQcBdgB+/wH/2P69/yYAsf9Y/8L9U/2Z/rABLQNgBLUD5gGlAL/9zvw+/noBAAISAFv+U/1q/Tv/ZQANA4ID7ALv/5P+Hv0W/af+8wBYAU8AOP/5/RT+iv+gAJoCcQMyA+wAuP/A/RL+Ef8PAC8A3/2K/f38Vv2hAPgCZAUfBD8CuP6Y/fb8mP1d/wgAz/8j/in+FAAAAYADFwR3BAgDcABp/cL8N/3z/cj+1/4k/u79Nf6b/wsBygPdBMUEcAR+AZH+hv0Z/i3+gf6W/dz6mfow++f+ZgFaBq8H4Qb7BGABOv8A/83+ZP6r/Pv7Pfuf+1b+CwG0AiYDiQOIAmsCywAnAOr/YADNAJ//i/7G/bv9GP7i/6MAAAPrAjIBif+j/SX9gP6HANcALwAi/3T+yf6fAVkDJQT/AqsB2f7Q/Wr86/xH/pr+3f41/0AAdgHTAQQCfAJ0AkEBAgC3/cf8qvwp/Zj/7QA4AqQA2f/d/tT+FQH8AYoDHALeAKD95/xg/Wn+2v/a/+j+OP6Y/vn/pAFIA+kDngKZAU4Apv5Q/ob+MP/S/hL/w/4bADoALQFcAf8BmALPAZ0AcP06/AH8Kf76/jAB4wDaAGAAqgDFAtYCFwN3AtYAGf+P/ST9Gf7G/nn/rf6A/ib/qv/XABQCtgIsAtgBcgBmAKX/Y//y/pr/dQAfABgAHP8L/3f+Qf+b/8EAsgA8ALP/a//9/2ABawLLAc8AgP8k/qr9q/7e/on/0/8gANEA+ACbAZ4BBwK0AA0AfP5B/hj+mf6D/yUAFAHyAKgAjf9j/7j+0P6R/wQAjABhABgASgCsAKoBvwEEAdb/zP64/d390/6g/20AhADx//X/IgDoACkBnwFKASUA3f9n/yv/Nv+W/+n/GwAOAIP/Sv+G/yUAUAC2AK4A/ACWAO3/k/+M//P/CAAEANb/pv82/3b/8P9VAFUAYgAJAAUARgCDAJkAqABzAIf/U//9/kb/k/9DAKEAEQE0AcQAfQC3/37/z/7o/u7+Pv8O/1z/h//LAPsBLwL+AaMBowDJ/8/+iP7m/uT+G/8u/2P/8/9rACsBIgEOASQA/P9I/2r/mP/6/y8AbwBiACQACAD3/w4Awf/J/7T/5/+i/6v/q/80AGQA0wC5AFAAzf+K/4b/m//5//b/1/+n/8L/8v8sAHUAkgCsAH8AFQDK/+n/6/8gAAYABwDC/8D/af90/6f/yv/w/wkAMABDAEoASQCAAHQAdQBdADcAFQCg/3f/bP+R/43/rf+u/9X/7P9yAKQAqwCXAHAA+f+7/5D/k/+t/9r/AgAsAEEAKQAsADMAFwAOAN3/0/+f/5v/sP/Y/yoAagBnAE8AOQDp/9T/vP/Z/9r/7f/r//v//P8qADMARQAyABEA0P+0/7b/yf/9/xAAKwAqACsAEAALAAYAAgDv/97/4f/c/+L/7f/+/xkAIwAhABcAEgAHAAMA/v////b/8v/o/+v/7//+/wIACQAKAAYAAgAAAAAAAQADAAEAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"];
  function birthBuffer(ctx,bank,hero,tier){
    const dry=(bank['gugakchild'+hero]??=instrument(ctx,'child',hero)).getChannelData(0);
    const bytes=atob(birthClips[tier-1]),n=bytes.length/2;
    const b=ctx.createBuffer(1,Math.round(n*ctx.sampleRate/12000),ctx.sampleRate),out=b.getChannelData(0);
    const sample=i=>i<n?((bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8))<<16>>16)/32768:0;
    for(let i=0;i<out.length;i++){
      const j=i*12000/ctx.sampleRate,k=Math.floor(j),x=j-k;
      out[i]=.76*(dry[i]||0)+.71*((1-x)*sample(k)+x*sample(k+1));
    }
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
  function energy(o,t,key,kind=0,level=1,ally=null,pos){
    if(!SFXWindow.take(o.ctx,pos,ally===null?key:'ally')){if(key==='stop')fadeEngine(t);return false;}
    const engine=key==='start'||key==='stop', up=key==='start';
    const pitch=[294,247,330,220,370,174,196,147][kind]||294;
    const blade=key==='draw'||key==='fold'||key==='cut'||key==='cleave';
    const style=theme(), themed=!blade&&style!=='original';
    const voice=key==='spread'||key==='fire'?(kind===2?'giant':'fire'):
      key==='hit'&&(kind==='kid'||kind==='large')?kind:key==='break'&&kind==='special'?kind:key;
    const birth=style==='gugak'&&key==='child'?Math.min(5,Math.ceil((kind||3)/3)):0;
    if(style==='gugak'&&['child','hit','kid','large'].includes(voice))kind=ally??sel;
    const finish=style==='gugak'&&key==='cleave';
    const musical=engine&&style==='gugak',hero=musical?sel:0;
    const id=birth?'birth'+kind+'-'+birth:finish?'finish'+kind:musical?'boost'+key+hero:themed?style+voice+(voice==='fire'||voice==='giant'||style==='gugak'&&['child','hit','kid','large'].includes(voice)?kind:''):key+(blade||key==='fire'?kind:'');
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
      src.playbackRate.value=.81;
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
  function coreCue(key,kind=0,pos){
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
      case 'hit': if(gapOk(key,.18)) energy(o,t,key,kind,1,null,pos); break;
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
    let breathSeed=137,breath=0;
    for(let i=0;i<a.length;i++){
      const t=2*Math.PI*i/a.length,w=8*t+.36*Math.sin(2*t),swirl=Math.sin(w);
      const pulse=(.5+.5*Math.cos(w))**2;
      const p=440*t+1.7*swirl+.16*Math.sin(11*t);
      if(id==='sogeum'){
        // One stable flute pitch. Short air accents carry the rotation.
        const q=1568*t+.045*Math.sin(10*t);
        const puff=(.5+.5*Math.cos(10*t+.18*Math.sin(2*t)))**5;
        breathSeed=(Math.imul(breathSeed,1664525)+1013904223)>>>0;
        const air=breathSeed/2147483648-1;
        breath+=.34*(air-breath);
        const edge=Math.min(1,i/160,(a.length-1-i)/160);
        const flute=Math.sin(q)+.135*Math.sin(2*q+.35)+.07*Math.sin(3*q)+.023*Math.sin(4*q);
        a[i]=(.093+.224*puff)*flute+edge*(.014+.048*puff)*(air-breath);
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
    if(!flute)flute=windSource(ctx,'sogeum',bus,t,1);
    flute.g.gain.setTargetAtTime(.20*SFXWindow.gain(near.p)*Math.min(1,near.life/.32),t,.05);
    flute.src.playbackRate.setTargetAtTime(.991+.009*near.life/near.max+.003*Math.min(2,near.spin/16),t,.08);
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
      if(!PERF.coreSix)return;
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
    { const f=window.hitMeteor; if(typeof f==='function') window.hitMeteor=function(m){ const alive=m&&!m.dead, hp=m?.hp, unit=CUR; const r=f.apply(this,arguments); if(PERF.coreSix&&alive&&(m.hp<hp||m.dead)&&SFXWindow.near(m.p)){const key=m.dead||m.hp<=0?'break':'hit'; if(unit===player&&theme()==='gugak'&&m.escT===SIMT+.3&&skillOf()==='escort')variation('strike','escort',m.p);else if(unit===player&&PERF.bladeSound&&WPNCTX&&cycleStrike())(theme()==='gugak'&&key!=='break'?variation('strike',skillOf(),m.p,true):coreCue(key==='break'?'cleave':'cut',sel,m.p)); else {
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
    if(key==='move')passTone(o,PL,C().moveDur,C().moveHi,C().moveLo,C().moveVol);
    if(key==='tail')launch({w:2,s:18,p:PL});
    if(key==='kid'||key==='light'||key==='heavy')impact({kid:key==='kid',w:key==='heavy'?2:1,sr:1,m:1,p:PL});
    if(key==='motor')motion();
  }
  return {flushBirths,variation,on,audition,magnetSound,coreCue,allyCue,turnGuard,spinUpdate,split,bladeEdge,bladeTurn,ammoCheck,boostChange,resetCore};
})();
