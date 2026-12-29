// One admission per effect, shared by both mixers. Never queue a rejected sound.
const SFXWindow=(()=>{
  const starts=[];
  let clock;
  const radius=()=>Math.min(22,PHYSFX.dist);
  function range(p){
    if(!p||typeof PL==='undefined')return 0;
    return Math.hypot(p.x-PL.x,p.z-PL.z)/radius();
  }
  const near=p=>range(p)<1;
  const gain=p=>Math.max(0,1-range(p)**2);
  function reset(){starts.length=0;}
  const rank={hit:0,break:0,cut:0,cleave:0,strike:0,hurt:0,earth:0,
    start:1,stop:1,move:1,fire:2,spread:2,magLaunch:2,empty:3};
  // Reserve room for higher ranks. A far contact cannot fill the last near slots.
  function take(ctx,p,signal){
    if(typeof MUSIC!=='undefined'&&MUSIC.effectsActive&&!MUSIC.effectsActive())return false;
    const d=range(p);
    if(!(d<1))return false;
    const now=ctx.currentTime;
    if(ctx!==clock||now<starts.at(-1)?.time){reset();clock=ctx;}
    while(starts.length&&starts[0].time<=now-1)starts.shift();
    if(starts.length>=10)return false;
    const r=signal==='ally'?4:Math.min(4,(rank[signal]??3)+(d>.72?2:d>.45?1:0));
    const caps=[10,7,5,2,1];
    for(let tier=1;tier<=r;tier++){
      let used=0;
      for(const entry of starts)if(entry.rank>=tier)used++;
      if(used>=caps[tier])return false;
    }
    starts.push({time:now,rank:r});return true;
  }
  return {take,near,gain,radius,reset};
})();
// 효과음: 음악(music.js)과 같은 소리판에, 지금 화음 음으로, 고른 캐릭터 음색으로 냄. 게임 함수를 감싸서 순간을 잡음 (게임 코드는 안 건드림)
// 쏨 = 화음 음을 차례로 올라가는 아르페지오(연주처럼), 맞음 = 작은 톡, 부숨 = 근음·5도 종, 폭발, 지구 맞음 경고, 레벨업·카드·다침·끝
const SFX=(function(){
  const active=()=>typeof MUSIC!=='undefined'&&(MUSIC.effectsActive?MUSIC.effectsActive():SFXCFG.vol>0);
  const last={}; let arp=0, bus=null, busCtx=null;
  /* 마법 잔향: 소리 끝에 높은 빛 가루가 은은하게 번지며 사라짐 (우주라 현실 메아리 대신). 잔향판 하나를 모든 효과음이 같이 씀 */
  let verb=null;
  function mkVerb(ctx){ const len=Math.floor(ctx.sampleRate*SFXCFG.verbLen*(typeof PERF!=='undefined'&&PERF.audioLite?.35:1)), ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(let c=0;c<2;c++){ const d=ir.getChannelData(c); for(let i=0;i<len;i++){ const k=i/len; d[i]=(Math.random()*2-1)*Math.pow(1-k,2.6)*(i<ctx.sampleRate*.012?k*80:1); } }
    const cv=ctx.createConvolver(); cv.buffer=ir; const hp=ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=1500; const out=ctx.createGain(); out.gain.value=SFXCFG.verb;
    hp.connect(cv).connect(out); return {in:hp,out}; }
  /* 자리: 화면 왼쪽·오른쪽으로 살짝 (한쪽 헤드셋에서도 들리게 ±pan), 내 말에서 멀수록 작고 흐리게 */
  const mineNow=()=>typeof CUR==='undefined'||typeof player==='undefined'||CUR===player;   /* 지금 처리 중인 탄이 내 것인가 (AI 동료면 false) */
  function io(name,pos,mine=true){ if(PERF.coreSix||!active()) return null; const C=SFXCFG; if(!C.on||typeof MUSIC==='undefined'||!MUSIC.sfxIO) return null; const o=MUSIC.sfxIO(); if(!o) return null; if(typeof PERF!=='undefined'&&PERF.sfxOnly&&(name==='fire'||name==='take'||name==='lvup')) return null; if(typeof PERF!=='undefined'&&PERF.sfxPhys&&/^(fire|imp|impK|kill|boom|hit)$/.test(name)) return null;   /* 작동음 모드: 발사·타격·격파는 sfx_phys.js 가 냄 */   /* 효과음만: 발사·업그레이드 소리 끔, 타격·격파·폭발·생성 소리만 */
    const c=C[name]||{}, now=o.ctx.currentTime; const lite=typeof PERF!=='undefined'&&PERF.audioLite&&(!mine||name==='fire'), key=mine?name:name+'_ai';   /* 발사음은 내 것도 가볍게 (디렉터: 마법 같은 애들이라 줄여도 됨) */ if(c.gap&&now-(last[key]||-9)<c.gap*(lite?2:1)) return null; if(!SFXWindow.take(o.ctx,pos,mine?name:'ally'))return null; last[key]=now;   /* MUS-004: 음악 가볍게는 AI 동료 소리만 간격 2배·필터 생략, 내 탄 소리는 그대로 */
    if(busCtx!==o.ctx){ bus=o.ctx.createGain(); bus.connect(o.master); verb=mkVerb(o.ctx); verb.out.connect(o.master); busCtx=o.ctx; } bus.gain.value=C.vol;
    const g=o.ctx.createGain(); let v=(c.g==null?1:c.g)*SFXWindow.gain(pos), tail=g;
    if(pos&&typeof toScreen==='function'){ const sc=toScreen(pos.x,pos.z,pos.y||0), pn=o.ctx.createStereoPanner(); pn.pan.value=Math.max(-1,Math.min(1,(sc.x/innerWidth*2-1)))*C.pan;
      const d=Math.hypot(pos.x-PL.x,pos.z-PL.z); v*=Math.max(C.far,1/(1+d/C.dist)); if(d>C.dist&&!lite){ const lp=o.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=Math.max(1200,6000-d*60); g.connect(lp); tail=lp; }
      tail.connect(pn); tail=pn; }
    g.gain.value=v; tail.connect(bus); tail.connect(verb.in); setTimeout(()=>{try{g.disconnect();if(tail!==g)tail.disconnect();}catch(e){}},4000);
    o.t=now+.005; o.out=g; return o; }
  function tone(o,type,m,t,dur,pk,att=.003,bend=0){ const x=o.ctx.createOscillator(); x.type=type; const f=o.hz(m); x.frequency.setValueAtTime(f,t); if(bend) x.frequency.exponentialRampToValueAtTime(f*Math.pow(2,bend/12),t+dur);
    const g=o.ctx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(pk,t+att); g.gain.exponentialRampToValueAtTime(.0001,t+att+dur); x.connect(g).connect(o.out); x.start(t); x.stop(t+att+dur+.05); }
  function puff(o,t,dur,pk,type,f,q=1){ const s=o.ctx.createBufferSource(); s.buffer=o.noise; const fl=o.ctx.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q;
    const g=o.ctx.createGain(); g.gain.setValueAtTime(pk,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur); s.connect(fl).connect(g).connect(o.out); s.start(t,Math.random()*.5); s.stop(t+dur+.05); }
  /* 캐릭터별 쏘는 소리 (짧게: 빨리 쏴도 안 쌓이게) — 은아 은빛 벨 · 여울 물방울 · 시아 맑은 삑 · 하늬 고토 · 윤슬 반짝 · 유노 나무 톡 · 태을 작은 종 · 우리 작은 북 */
  const SHOT=[
    (o,m,t)=>{tone(o,'triangle',m+12,t,.16,.075,.004,2);tone(o,'sine',m+24,t+.02,.14,.03,.004,-.2);},   /* 은아 유도탄: 은빛 '피잉' (살짝 솟았다가 위에 벨 한 음). 예전엔 너무 높고 작아서 하이햇에 묻혀 안 들렸음 */
    (o,m,t)=>{tone(o,'sine',m+19,t,.09,.06,.002,3);},
    (o,m,t)=>{tone(o,'sine',m+24,t,.11,.05,.006);},
    (o,m,t)=>{tone(o,'triangle',m+12,t,.16,.06,.002,-.2);},
    (o,m,t)=>{tone(o,'sine',m+24,t,.14,.05,.002);tone(o,'sine',m+24,t+.08,.1,.015,.002);},
    (o,m,t)=>{tone(o,'sine',m+24,t,.05,.07,.001);puff(o,t,.015,.03,'bandpass',o.hz(m+24)*3,4);},
    (o,m,t)=>{tone(o,'sine',m+12,t,.22,.05,.004);tone(o,'sine',m+19,t,.15,.015,.004);},
    (o,m,t)=>{tone(o,'sine',m+12,t,.1,.08,.002,-5);puff(o,t,.02,.03,'bandpass',1400,1.2);}
  ];
  function onFire(t){ const o=io('fire'); if(!o) return; const ch=o.ch.t, m=ch[arp++%ch.length]; SHOT[t]?SHOT[t](o,m,o.t):SHOT[0](o,m,o.t); }
  function onHit(){ const o=io('hit'); if(!o) return; tone(o,'triangle',o.ch.r+24,o.t,.06,.04,.002,-3); puff(o,o.t,.03,.02,'lowpass',900); }
  function onKill(p,mine=true){ const o=io('kill',p,mine); if(!o) return; const recent=performance.now()-LH.at<60, S=recent?Math.min(3,LH.s):1, v=Math.min(1.1,.92+.08*S), r=o.ch.r+36-(S>1.5?5:0);   /* 격파음도 마지막 타격 세기 따라 */
    tone(o,'sine',r,o.t,.35+.08*S,.05*v,.003); tone(o,'sine',r+7,o.t+.04,.3,.03*v,.003); puff(o,o.t,.12+.04*S,.04*v,'bandpass',1200-120*Math.min(2,S-1),.8);
    if(recent&&LH.fresh) [12,19].forEach((d,i)=>tone(o,'sine',r+d,o.t+.03+i*.04,.18,.022,.002));   /* 갓 태어난 자탄으로 깨면 반짝 두 음 */
    if(S>1.8) puff(o,o.t,.25,.018*Math.min(1.5,S-1.4),'lowpass',500,.7); }
  function onBoom(p,mine=true){ const o=io('boom',p,mine); if(!o) return; puff(o,o.t,.3,.1,'lowpass',800,.7); tone(o,'sine',o.ch.r+24,o.t,.22,.1,.006,-5); tone(o,'sine',o.ch.t[2]+12,o.t+.03,.3,.025,.01); }   /* 펑 대신 둥근 '퐁' + 화음 한 음 */
  function onEarth(){ const o=io('earth'); if(!o) return; tone(o,'sine',o.ch.r+24,o.t,.4,.14,.003,-5); tone(o,'triangle',o.ch.t[0]+12,o.t+.02,.5,.03,.01); tone(o,'triangle',o.ch.t[0]+13,o.t+.02,.5,.025,.01); }
  function onLvUp(){ const o=io('lvup'); if(!o) return; o.ch.t.slice(0,4).forEach((m,i)=>tone(o,'sine',m+12,o.t+i*.07,.5,.05,.004)); }
  function onTake(){ const o=io('take'); if(!o) return; const m=o.ch.t[4]+12; tone(o,'sine',m,o.t,.3,.05,.003); tone(o,'sine',m+5,o.t+.09,.45,.05,.003); }
  function onHurt(){ const o=io('hurt'); if(!o) return; const m=o.ch.t[2]+12; tone(o,'triangle',m,o.t,.25,.07,.003); tone(o,'triangle',m-3,o.t+.14,.4,.07,.003,-.5); }
  function onEnd(win){ const o=io('end'); if(!o) return; if(win) MUSIC.clearTail(o.t); const ns=win?o.ch.t.slice(0,4):o.ch.t.slice(0,4).reverse(); ns.forEach((m,i)=>tone(o,'sine',m+(win?12:0),o.t+i*.16,1.2,.05,.01)); }
  /* 탄 효과음 2차: 착탄(모탄·자탄), 자탄 생성, 장전 완료, 부스터 탄 가득·씀, 무기 뽑음·유지 */
  /* 타격 세기별 소리: 모탄 = 크기(∛) × 가속 배율 → 셀수록 크고 낮은 몸통 + 가속 붙으면 높은 '착' / 갓 태어난 자탄 = 맑은 두 음 '팅'+반짝 / 그냥 자탄 = 작은 '톡' */
  let LH={s:1,fresh:false,at:0};
  function hitPow(b){ if(b.kid){ const fr=typeof KID_FRESH!=='undefined'&&KID_FRESH>0?Math.max(0,1-(SIMT-(b.t0??-9))/KID_FRESH):0; return {s:.6+fr*.8,fresh:fr>.15}; }
    const r=typeof spdR==='function'?spdR(b):1; return {s:Math.cbrt(Math.max(1,b.g||1))*r,acc:r,fresh:false}; }
  function onImpact(b){ if(!active()||PERF.coreSix)return; const kid=!!b.kid, H=hitPow(b); LH={s:H.s,fresh:H.fresh,at:performance.now()}; const o=io(kid?'impK':'imp',b.p); if(!o) return; const ch=o.ch.t, m=ch[(arp+2)%ch.length];
    if(kid){ if(H.fresh){ tone(o,'sine',m+24,o.t,.07,.05,.001); tone(o,'sine',m+31,o.t+.025,.09,.035,.001); puff(o,o.t,.02,.05,'highpass',5000,1); } else tone(o,'sine',m+24,o.t,.05,.03,.001); return; }
    const S=Math.min(3,H.s), v=Math.min(1.12,.92+.08*S),   /* 세기는 음색(낮은 몸통·쿵·착)으로, 크기는 최대 +1dB 까지만 (튀지 않게: 다른 효과음 최고 -20dB 안팎에 맞춤) */ dn=-Math.round(Math.min(7,(S-1)*3));   /* 셀수록 크고 낮게 */
    tone(o,'triangle',m+12+dn,o.t,.12+.03*S,.09*v,.002,-3); tone(o,'sine',m+24,o.t,.05,.03*v,.001); puff(o,o.t,.03,.07*v,'bandpass',2200,1.2); puff(o,o.t,.06+.02*S,.04*v,'lowpass',900-60*S);
    if(S>1.6) tone(o,'sine',o.ch.r+12+dn,o.t,.18,.02*Math.min(1.5,S-1.2),.004,-6);   /* 큰 모탄: 묵직한 쿵 */
    if(H.acc>1.2) puff(o,o.t,.025,.022*Math.min(1.5,H.acc-1),'highpass',4200,2); }   /* 가속 붙은 모탄: 공기 가르는 '착' */
  function onSplit(t,p){ const o=io('split',p); if(!o) return; const ch=o.ch.t; [4,2,0].forEach((j,i)=>tone(o,'sine',ch[j]+24,o.t+i*.045,.12,.035-i*.008,.002)); }   /* 반짝이 세 음이 흩어져 내려옴 */
  function onReload(){ const o=io('reload'); if(!o) return; puff(o,o.t,.025,.06,'bandpass',2400,2); puff(o,o.t+.07,.03,.07,'bandpass',1500,2); tone(o,'sine',o.ch.r+36,o.t+.07,.08,.025,.002); }   /* 철-컥 */
  function onBtFull(){ const o=io('btFull'); if(!o) return; const m=o.ch.t[4]+12; tone(o,'sine',m-5,o.t,.25,.04,.004); tone(o,'sine',m,o.t+.09,.45,.045,.004); }
  function onBtShot(){ const o=io('btShot'); if(!o) return; const s=o.ctx.createBufferSource(); s.buffer=o.noise; const f=o.ctx.createBiquadFilter(); f.type='bandpass'; f.Q.value=2; f.frequency.setValueAtTime(600,o.t); f.frequency.exponentialRampToValueAtTime(2600,o.t+.18);
    const g=o.ctx.createGain(); g.gain.setValueAtTime(0,o.t); g.gain.linearRampToValueAtTime(.06,o.t+.04); g.gain.exponentialRampToValueAtTime(.0001,o.t+.25); s.connect(f).connect(g).connect(o.out); s.start(o.t,Math.random()*.5); s.stop(o.t+.3);
    tone(o,'sine',o.ch.t[2]+12,o.t,.2,.03,.01,5); }   /* 슈웅 */
  let hum=null;
  function onBlade(on){ const o=io('blade'); if(on&&o){ const m=o.ch.t[4]+24; tone(o,'sine',m,o.t,.6,.04,.003); tone(o,'sine',m+.15,o.t,.6,.03,.003); tone(o,'sine',m+19,o.t+.02,.4,.012,.003); puff(o,o.t,.12,.05,'highpass',5000); }   /* 샤앙 (살짝 어긋난 두 음이 반짝 맥놀이) */
    if(on&&!PERF.coreSix&&!hum&&typeof MUSIC!=='undefined'){ const x=MUSIC.sfxIO&&MUSIC.sfxIO(); if(x){ const os=x.ctx.createOscillator(), g=x.ctx.createGain(), lp=x.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=1800;
        os.type='triangle'; os.frequency.value=x.hz(x.ch.r+24); g.gain.setValueAtTime(0,x.ctx.currentTime); g.gain.linearRampToValueAtTime(SFXCFG.hum,x.ctx.currentTime+.4); os.connect(lp).connect(g).connect(x.master); os.start(); hum={os,g,x}; } }   /* 뽑고 있는 동안 낮게 웅 */
    if(!on&&hum){ const {os,g,x}=hum, t=x.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0,t,.12); os.stop(t+.6); hum=null; if(o) tone(o,'sine',o.ch.t[4]+12,o.t,.3,.02,.004,-3); } }
  /* 게임 함수 감싸기 */
  function wrap(name,before,after){ const f=window[name]; if(typeof f!=='function') return; window[name]=function(){ if(!active()||PERF.coreSix)return f.apply(this,arguments); let pre; try{ pre=before&&before.apply(this,arguments); }catch(e){} const r=f.apply(this,arguments); try{ after&&after.call(this,pre,arguments,r); }catch(e){} return r; }; }
  wrap('fire',null,(p,a)=>{ if(a[2]===player) onFire(a[0]); });
  wrap('hitMeteor',(m)=>m&&!m.dead,(was,a)=>{ const m=a[0]; if(was&&m.dead) onKill(m.p,mineNow()); });   /* 맞음 소리는 탄 쪽(onHit)에서 */
  wrap('onHit',(b)=>{ if(b&&b.owner===player) onImpact(b); });
  ['shards','arriveKids','spit'].forEach(n=>wrap(n,(b)=>{ if(b&&b.owner===player) onSplit(b.t,b.p); }));
  wrap('swordBurst',()=>onSplit(sel));
  wrap('btUse',null,(p,a,r)=>{ if(r&&GAME.on) onBtShot(); });
  wrap('explode',null,(p,a)=>onBoom(a[0],mineNow())); wrap('kidBoom',null,(p,a)=>onBoom(a[0],mineNow()));
  wrap('gameTake',null,()=>onTake()); wrap('gameHit',null,()=>onHurt()); wrap('gameEnd',null,(p,a)=>onEnd(!!a[0]));
  /* 레벨업(고를 카드 생김)·지구 맞음은 상태를 보고 잡음 */
  let pk=0, eh=0, am=-1, bf=0, dr=false, pollTimer=null; function poll(){ if(!active()||PERF.coreSix||typeof GAME==='undefined') return; if(GAME.on&&GAME.picks>pk) onLvUp(); pk=GAME.picks;
    const mg=player.userData.mag; if(GAME.on&&mg&&typeof mainAmmo==='function'){ const mx=mainAmmo(); if(am>=0&&am<mx&&mg.ammo>=mx) onReload(); am=mg.ammo; }   /* 탄창 가득 */
    if(typeof btFill==='function'){ const f=btFill(); if(GAME.on&&bf<1&&f>=1) onBtFull(); bf=f; }   /* 부스터 탄 가득 */
    if(typeof drawn!=='undefined'&&drawn!==dr){ dr=drawn; onBlade(dr&&GAME.on); }   /* 검 뽑음·넣음 */
    const n=typeof EHITS!=='undefined'?EHITS.length:0; if(GAME.on&&n>eh) onEarth(); eh=n; }
  function setPolling(on){if(on&&pollTimer===null)pollTimer=setInterval(poll,50);else if(!on&&pollTimer!==null){clearInterval(pollTimer);pollTimer=null;}}
  return {setPolling,stopHum:()=>{if(hum)onBlade(false)},imp:onImpact,split:onSplit,reload:onReload,btFull:onBtFull,btShot:onBtShot,blade:onBlade,fire:onFire,hit:onHit,kill:onKill,boom:onBoom,earth:onEarth,lvup:onLvUp,take:onTake,hurt:onHurt,end:onEnd};
})();
