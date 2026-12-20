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
  function launch(c){ const o=io(); if(!o||!room(1)||!gapOk('launch',C().launchGap)) return;   /* 다다다 겹치는 꼬리 = 가글 → 최소 간격 */ const t=o.ctx.currentTime+.005, g=o.ctx.createGain(), v=place(o,c.p,g)*C().launch;
    const heavy=Math.min(1,(c.w-1)/2.5), f0=520-300*heavy, sTier=c.s<C().spSlow?0:c.s<C().spFast?1:2, dur=.08+.18*heavy;
    const j=jit(); g.gain.value=v; sine(o,g,t,f0*j,f0*.6*j,dur,.5,.006); sine(o,g,t,f0*2*j,f0*1.2*j,dur*.6,.08,.006);
    const tail=C().tail>0?[.55,.38,.24][sTier]:0, fc=[700,1400,2800][sTier]; if(tail) hiss(o,g,t+.01,fc,.8,tail,.18*(.7+.3*heavy)*C().tail);   /* 비행 꼬리: 빠를수록 밝고 짧게 (tail 0 = 끔, 게이지 소리 우선) */
    hold(Math.max(dur,tail)); }
  function impact(c){ const o=io(); if(!o||!room(2)) return; const t=o.ctx.currentTime+.003, g=o.ctx.createGain(), v=place(o,c.p,g)*C().imp*Math.min(1.3,.75+.25*c.sr);
    const k=Math.pow(1/c.m,.8)*jit(); g.gain.value=v;   /* k: 운석이 클수록 작음 → 낮은 음, 칠 때마다 살짝 흔듦 */
    const kind=c.kid?'kid':c.w<1.6?'light':'heavy'; if(!gapOk(kind,C().impGap[kind])) return;
    if(c.kid){ sine(o,g,t,1000*k,940*k,.06,.3,.002); hold(.06); }
    else if(c.w<1.6){ sine(o,g,t,320*k,250*k,.16,.45); sine(o,g,t,640*k,640*k,.06,.12); hold(.16); }
    else { const L=Math.min(.5,.28+.06*c.w); sine(o,g,t,100*k,58*k,L,.7); sine(o,g,t,200*k,180*k,.07,.2); hiss(o,g,t,1600,.7,.025,.25,'lowpass'); hold(L); } }   /* 딸깍: 높은 대역 잡음 → 낮게 깎은 잡음 */
  function kill(c){ const o=io(); if(!o||!room(2)) return; const t=o.ctx.currentTime+.004, g=o.ctx.createGain(), v=place(o,c.p,g)*C().kill, k=Math.pow(1/c.m,.7);
    if(!gapOk('kill',C().killGap)) return; g.gain.value=v; hiss(o,g,t,Math.min(1800,700*k+300),.5,.3+.1*c.m,.45,'lowpass'); sine(o,g,t,150*k*jit(),62*k,.3+.1*c.m,.45); hold(.45); }   /* 찢어지는 고음 잡음 → 낮은 쪽만 */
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
  function passTone(o,p,dur,hi,lo,vol){ if(!room(1)) return; const ctx=o.ctx, t=ctx.currentTime+.01, g=ctx.createGain(), v=place(o,p,g)*vol; g.connect(bus); hold(dur);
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
  function gTick(o,f,lv){ if(!room(1)) return; const ctx=o.ctx, t=ctx.currentTime+.005, g=ctx.createGain(); g.connect(bus); g.gain.value=C().gauge*(.75+.25*lv); hold(.25);
    sine(o,g,t,f,f*1.005,.18,.5,.004); sine(o,g,t,f*2,f*2,.09,.1,.004); }
  function gFull(o,f){ if(!room(2)) return; const ctx=o.ctx, t=ctx.currentTime+.005, g=ctx.createGain(); g.connect(bus); g.gain.value=C().gaugeFull; hold(.9);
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
  function split(g){ const o=io(); if(!o||!room(1)||!gapOk('split',C().splitGap)) return; const ctx=o.ctx, t0=ctx.currentTime+.004, gg=ctx.createGain(), n=Math.min(C().splitMax,g.n), v=place(o,g.p,gg)*C().split*Math.min(1.4,.7+.1*n); gg.gain.value=v; gg.connect(bus);
    const span=.03+.012*n; hold(span+.08);
    for(let i=0;i<n;i++){ const t=t0+span*(i/n)+(Math.random()-.5)*.006, f=C().splitHz*(1-C().splitDrop*(i/n))*jit(); sine(o,gg,t,f,f*.82,.06,.32*(1-.4*i/n),.002); } }   /* 위에서 아래로 흩어지는 톡톡톡 */
  /* 창(win)마다 모인 후보 중 대표 하나씩 */
  setInterval(()=>{ if(!on()){ if(fly&&ctxRef) fly.g.gain.setTargetAtTime(0,ctxRef.currentTime,.1); return; } if(!(C().mute||'').includes('motion')) motion(); if(C().gaugeOn&&!(C().mute||'').includes('gauge')) gauges();
    const mu=C().mute||''; if(cand.launch){ if(!mu.includes('launch')) launch(cand.launch); cand.launch=null; } if(cand.imp){ if(!mu.includes('imp')) impact(cand.imp); cand.imp=null; } if(cand.kill){ if(!mu.includes('kill')) kill(cand.kill); cand.kill=null; } if(splitM.size){ let best=null; for(const g of splitM.values()) if(!best||g.n*(g.mine?2:1)>best.n*(best.mine?2:1)) best=g; splitM.clear(); if(best&&best.n>=2&&!mu.includes('split')) split(best); } },50);   /* mute: 점검용으로 소리 종류 끄기 */
  function wrap(name,fn){ const f=window[name]; if(typeof f!=='function') return; window[name]=function(){ const r=f.apply(this,arguments); try{ if(on()) fn(r,arguments); }catch(e){} return r; }; }
  function wrapB(name,fn){ const f=window[name]; if(typeof f!=='function') return; window[name]=function(){ try{ if(on()) fn(arguments); }catch(e){} return f.apply(this,arguments); }; }
  setTimeout(()=>{
    wrap('spawnBullet',(b)=>{ if(b&&b.kid){ const ow=b.owner||'x', g=splitM.get(ow)||{n:0,p:b.p.clone?b.p.clone():b.p,mine:b.owner===(typeof player!=='undefined'?player:null)}; g.n++; splitM.set(ow,g); return; } if(!b) return; const w=wt(b), s=sp(b), E=w*w*w*s*s; if(!cand.launch||E>cand.launch.E) cand.launch={E,w,s,p:b.p.clone?b.p.clone():b.p}; });
    wrapB('onHit',(a)=>{ const b=a[0], m=a[1]; if(!b||!m) return; const w=wt(b), s=sp(b), E=(b.kid?.3:w*w*w)*Math.max(1,s*s)*mt(m); const sr=typeof spdR==='function'?spdR(b):1;
      if(!cand.imp||E>cand.imp.E) cand.imp={E,w,kid:!!b.kid,m:mt(m),sr,p:{x:m.p.x,z:m.p.z}}; });
    { const f=window.hitMeteor; if(typeof f==='function') window.hitMeteor=function(m){ const alive=m&&!m.dead; const r=f.apply(this,arguments); try{ if(on()&&alive&&m.dead){ const E=mt(m); if(!cand.kill||E>cand.kill.E) cand.kill={E,m:mt(m),p:{x:m.p.x,z:m.p.z}}; } }catch(e){} return r; }; }   /* 맞기 전 살아 있다가 맞고 죽으면 격파 */
  },0);
  return {on};
})();
