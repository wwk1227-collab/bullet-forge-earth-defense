// 효과음: 음악(music.js)과 같은 소리판에, 지금 화음 음으로, 고른 캐릭터 음색으로 냄. 게임 함수를 감싸서 순간을 잡음 (게임 코드는 안 건드림)
// 쏨 = 화음 음을 차례로 올라가는 아르페지오(연주처럼), 맞음 = 작은 톡, 부숨 = 근음·5도 종, 폭발, 지구 맞음 경고, 레벨업·카드·다침·끝
const SFX=(function(){
  const last={}; let arp=0, bus=null, busCtx=null;
  function io(name){ const C=SFXCFG; if(!C.on||typeof MUSIC==='undefined'||!MUSIC.sfxIO) return null; const o=MUSIC.sfxIO(); if(!o) return null;
    const c=C[name]||{}, now=o.ctx.currentTime; if(c.gap&&now-(last[name]||-9)<c.gap) return null; last[name]=now;
    if(busCtx!==o.ctx){ bus=o.ctx.createGain(); bus.connect(o.master); busCtx=o.ctx; } bus.gain.value=C.vol;
    const g=o.ctx.createGain(); g.gain.value=c.g==null?1:c.g; g.connect(bus); setTimeout(()=>{try{g.disconnect();}catch(e){}},4000);
    o.t=now+.005; o.out=g; return o; }
  function tone(o,type,m,t,dur,pk,att=.003,bend=0){ const x=o.ctx.createOscillator(); x.type=type; const f=o.hz(m); x.frequency.setValueAtTime(f,t); if(bend) x.frequency.exponentialRampToValueAtTime(f*Math.pow(2,bend/12),t+dur);
    const g=o.ctx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(pk,t+att); g.gain.exponentialRampToValueAtTime(.0001,t+att+dur); x.connect(g).connect(o.out); x.start(t); x.stop(t+att+dur+.05); }
  function puff(o,t,dur,pk,type,f,q=1){ const s=o.ctx.createBufferSource(); s.buffer=o.noise; const fl=o.ctx.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q;
    const g=o.ctx.createGain(); g.gain.setValueAtTime(pk,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur); s.connect(fl).connect(g).connect(o.out); s.start(t,Math.random()*.5); s.stop(t+dur+.05); }
  /* 캐릭터별 쏘는 소리 (짧게: 빨리 쏴도 안 쌓이게) — 은아 은빛 벨 · 여울 물방울 · 시아 맑은 삑 · 하늬 고토 · 윤슬 반짝 · 유노 나무 톡 · 태을 작은 종 · 우리 작은 북 */
  const SHOT=[
    (o,m,t)=>{tone(o,'sine',m+24,t,.18,.05,.004,-.1);tone(o,'sine',m+31,t,.1,.012);},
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
  function onKill(){ const o=io('kill'); if(!o) return; const r=o.ch.r+36; tone(o,'sine',r,o.t,.35,.05,.003); tone(o,'sine',r+7,o.t+.04,.3,.03,.003); puff(o,o.t,.12,.04,'bandpass',1200,.8); }
  function onBoom(){ const o=io('boom'); if(!o) return; puff(o,o.t,.35,.12,'lowpass',1100,.7); tone(o,'sine',o.ch.r+24,o.t,.25,.12,.002,-7); }
  function onEarth(){ const o=io('earth'); if(!o) return; tone(o,'sine',o.ch.r+24,o.t,.4,.14,.003,-5); tone(o,'triangle',o.ch.t[0]+12,o.t+.02,.5,.03,.01); tone(o,'triangle',o.ch.t[0]+13,o.t+.02,.5,.025,.01); }
  function onLvUp(){ const o=io('lvup'); if(!o) return; o.ch.t.slice(0,4).forEach((m,i)=>tone(o,'sine',m+12,o.t+i*.07,.5,.05,.004)); }
  function onTake(){ const o=io('take'); if(!o) return; const m=o.ch.t[4]+12; tone(o,'sine',m,o.t,.3,.05,.003); tone(o,'sine',m+5,o.t+.09,.45,.05,.003); }
  function onHurt(){ const o=io('hurt'); if(!o) return; const m=o.ch.t[2]+12; tone(o,'triangle',m,o.t,.25,.07,.003); tone(o,'triangle',m-3,o.t+.14,.4,.07,.003,-.5); }
  function onEnd(win){ const o=io('end'); if(!o) return; const ns=win?o.ch.t.slice(0,4):o.ch.t.slice(0,4).reverse(); ns.forEach((m,i)=>tone(o,'sine',m+(win?12:0),o.t+i*.16,1.2,.05,.01)); }
  /* 게임 함수 감싸기 */
  function wrap(name,before,after){ const f=window[name]; if(typeof f!=='function') return; window[name]=function(){ let pre; try{ pre=before&&before.apply(this,arguments); }catch(e){} const r=f.apply(this,arguments); try{ after&&after.call(this,pre,arguments,r); }catch(e){} return r; }; }
  wrap('fire',null,(p,a)=>{ if(a[2]===player) onFire(a[0]); });
  wrap('hitMeteor',(m)=>m&&!m.dead,(was,a)=>{ const m=a[0]; if(!was) return; if(m.dead) onKill(); else onHit(); });
  wrap('explode',null,()=>onBoom()); wrap('kidBoom',null,()=>onBoom());
  wrap('gameTake',null,()=>onTake()); wrap('gameHit',null,()=>onHurt()); wrap('gameEnd',null,(p,a)=>onEnd(!!a[0]));
  /* 레벨업(고를 카드 생김)·지구 맞음은 상태를 보고 잡음 */
  let pk=0, eh=0; setInterval(()=>{ if(typeof GAME==='undefined') return; if(GAME.on&&GAME.picks>pk) onLvUp(); pk=GAME.picks;
    const n=typeof EHITS!=='undefined'?EHITS.length:0; if(GAME.on&&n>eh) onEarth(); eh=n; },50);
  return {fire:onFire,hit:onHit,kill:onKill,boom:onBoom,earth:onEarth,lvup:onLvUp,take:onTake,hurt:onHurt,end:onEnd};
})();
