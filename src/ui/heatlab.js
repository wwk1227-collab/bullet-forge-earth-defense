// 발열 실험 패널 (PRF-001): 시험판(제목에 TEST)에서만 보임. 폰에서 원인을 하나씩 껐다 켜며 발열·fps 비교
// 켜고 끌 것: 그림자 전체 · 자탄 그림자 · 해상도(2→1.5→1배) · 프레임 상한(60/30) · 음악 · 화면 효과(지구 보호막·말 파문)
// 읽기: fps · 계산 ms(게임 논리) · 그리기 ms(그리기 명령 준비, GPU 시간 아님) · 탄/자탄/운석 수. 설정은 이 기기에 저장
let LABSTAT={fps:0,upd:0,ren:0};
(function(){
  const on=/TEST/.test(document.title)||(()=>{ try{ return localStorage.getItem('heatlab')==='1'; }catch(_){ return false; } })();
  if(!on) return;
<<<<<<< HEAD
  let S={siaNaturalTrial:false,coreSix:true,allySound:true,spinSound:true,bladeSound:true,shadow:true,kidShadow:PERF.kidShadow,fxShadow:PERF.fxShadow,pr:PERF.pr,fps:PERF.fps||60,music:true,fx:true,lite3:PERF.audioLite,sfxOnly:false,sfxPhys:true,moveTone:false,gaugeOn:true,metAtk:true,hitRing:true,hitFlash:true,hitSquash:true,trailShadow:true,trailLong:true,judgeRing:true};
=======
  let S={coreSix:true,allySound:true,spinSound:true,bladeSound:true,shadow:true,kidShadow:PERF.kidShadow,fxShadow:PERF.fxShadow,pr:PERF.pr,fps:PERF.fps||60,music:true,fx:true,lite3:PERF.audioLite,sfxOnly:false,sfxPhys:true,moveTone:false,gaugeOn:true,metAtk:true,hitRing:true,hitFlash:true,hitSquash:true,trailShadow:true,trailLong:true,judgeRing:true,bgDeep:true};
>>>>>>> mov/mov-001-stance
  try{ Object.assign(S,JSON.parse(localStorage.getItem('heatlab_cfg')||'{}')); }catch(_){}
  // The natural-sound candidate is opt-in. Old trial preference must not reactivate it.
  delete S.siaNatural;
  PHYSFX.siaNatural=S.siaNaturalTrial===true; PERF.bladeSound=!!S.bladeSound; PERF.spinSound=!!S.spinSound; PERF.allySound=!!S.allySound; PERF.coreSix=!!S.coreSix; if(S.coreSix) PERF.sfxOnly=PERF.sfxPhys=true; PERF.audioRate=S.lite3?24000:0; PERF.audioLite=!!S.lite3;   /* 음악 엔진이 처음 켜질 때 읽음 (이미 켜졌으면 새로고침 후 적용) */
  const save=()=>{ try{ localStorage.setItem('heatlab_cfg',JSON.stringify(S)); }catch(_){} };
  function apply(){
    sun.castShadow=S.shadow; if(typeof catcher!=='undefined') catcher.visible=S.shadow; renderer.shadowMap.needsUpdate=true;
    [...INSTM,...INSTP].forEach(m=>m.castShadow=S.kidShadow);
    PERF.fxShadow=S.fxShadow; trMesh.castShadow=S.fxShadow&&S.trailShadow; if(typeof OPTVIS!=='undefined'){ OPTVIS.trailShadow=S.trailShadow; OPTVIS.trN=S.trailLong?32:16; OPTVIS.judge=S.judgeRing; } if(typeof BGCFG!=='undefined') BGCFG.on=!!S.bgDeep;   /* BG-001 배경 깊이층 */   /* OPT-VIS-001 2차 비교: 잔상 그림자 / 잔상 길이 32·16 / 묶음 자탄 바닥 원 */ Object.values(weaponStrokes).forEach(w=>w.group.children.forEach(m=>m.castShadow=S.fxShadow));   /* 이펙트 그림자 (새로 생기는 터렛·가드·수리검은 PERF.fxShadow 를 봄) */
    PERF.pr=S.pr; PERF.fps=S.fps; if(typeof resize==='function') resize();
    if(typeof PULSE!=='undefined') PULSE.on=S.fx;
    if(PERF.coreSix!==S.coreSix){ SFXPHYS.resetCore(); if(S.coreSix) SFX.stopHum(); }
    if(PHYSFX.siaNatural!==(S.siaNaturalTrial===true)){SFXPHYS.resetCore();PHYSFX.siaNatural=S.siaNaturalTrial===true;}
    PERF.bladeSound=!!S.bladeSound; PERF.spinSound=!!S.spinSound; PERF.allySound=!!S.allySound; PERF.coreSix=!!S.coreSix;
    PERF.sfxOnly=PERF.coreSix||!!S.sfxOnly; PERF.sfxPhys=PERF.coreSix||!!S.sfxPhys; if(typeof PHYSFX!=='undefined') PHYSFX.moveTone=!!S.moveTone; if(typeof PHYSFX!=='undefined') PHYSFX.gaugeOn=!!S.gaugeOn;
    if(typeof MUSIC!=='undefined'&&MUSIC.toggle&&!!MUSIC.on!==S.music) MUSIC.toggle();
    if(typeof MUSIC!=='undefined'&&MUSIC.refresh)MUSIC.refresh();
    if(typeof MATK!=='undefined') MATK.on=!!S.metAtk;   /* HP-001 시험: 운석이 말 공격 */
    if(typeof HITRING!=='undefined'){ HITRING.on=!!S.hitRing; if(!S.hitRing&&typeof HRPOOL!=='undefined') HRPOOL.forEach(o=>{ o.on=false; }); }   /* 12-27 00:32 디렉터: 타격 원 끄기 (폰 열 시험) */
    if(typeof HITFEEL!=='undefined'){ HITFEEL.flash=!!S.hitFlash; HITFEEL.squash=!!S.hitSquash; }   /* 12-27 09:03 디렉터: 타격 번쩍 / 찌그러짐·흔들림 따로 (폰 열 범인 찾기) */
  }
  const st=document.createElement('style'); st.textContent=`#hlB{position:fixed;z-index:30;left:max(10px,env(safe-area-inset-left));top:calc(max(10px,env(safe-area-inset-top)) + 4px);width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(20,30,70,.7);color:#fff;font-size:17px}
#hlP{position:fixed;z-index:30;left:max(10px,env(safe-area-inset-left));top:calc(max(10px,env(safe-area-inset-top)) + 44px);max-height:75vh;overflow:auto;width:228px;padding:10px 12px;border-radius:14px;background:rgba(12,20,52,.92);color:#e8eeff;font:13px/1.35 system-ui,sans-serif;display:none}
#hlP.open{display:block} #hlP b{color:#fff} #hlP .r{display:flex;justify-content:space-between;align-items:center;margin:6px 0} #hlP button{min-width:64px;padding:5px 8px;border-radius:9px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;font:600 12px system-ui}
#hlP button.on{background:#3b7bd8;border-color:#7fb0ff} #hlM{margin-bottom:6px;font-variant-numeric:tabular-nums}`;
  document.head.appendChild(st);
  const b=document.createElement('button'); b.id='hlB'; b.textContent='🔥'; b.title='발열 실험';
  const p=document.createElement('div'); p.id='hlP';
<<<<<<< HEAD
  const rows=[['sndMode','오디오 조건'],['sndOpt','오디오 절감'],['metAtk','운석이 말 공격'],['hitRing','타격 원'],['hitFlash','타격 번쩍'],['hitSquash','타격 찌그러짐·흔들림'],['coreSix','핵심음 모드'],['siaNaturalTrial','시아 자연음 (A/B)'],['allySound','동료 소리'],['spinSound','하늬 회오리'],['bladeSound','근접 무기음'],['shadow','그림자 전체'],['kidShadow','자탄 그림자'],['fxShadow','이펙트 그림자'],['trailShadow','잔상 그림자'],['trailLong','모탄 잔상 길게(32/16)'],['judgeRing','묶음 자탄 바닥 원'],['pr','해상도'],['fps','프레임 상한'],['music','전체 소리'],['lite3','음악 가볍게'],['sfxPhys','작동음 모드'],['gaugeOn','게이지 소리'],['moveTone','말 이동음'],['sfxOnly','효과음만'],['fx','화면 효과']];
=======
  const rows=[['metAtk','운석이 말 공격'],['hitRing','타격 원'],['hitFlash','타격 번쩍'],['hitSquash','타격 찌그러짐·흔들림'],['coreSix','핵심음 모드'],['allySound','동료 소리'],['spinSound','하늬 회오리'],['bladeSound','근접 무기음'],['shadow','그림자 전체'],['kidShadow','자탄 그림자'],['fxShadow','이펙트 그림자'],['trailShadow','잔상 그림자'],['trailLong','모탄 잔상 길게(32/16)'],['judgeRing','묶음 자탄 바닥 원'],['bgDeep','배경 깊이층'],['pr','해상도'],['fps','프레임 상한'],['music','전체 소리'],['lite3','음악 가볍게'],['sfxPhys','작동음 모드'],['gaugeOn','게이지 소리'],['moveTone','말 이동음'],['sfxOnly','효과음만'],['fx','화면 효과']];
>>>>>>> mov/mov-001-stance
  p.innerHTML='<div id="hlM">측정 중…</div>'+rows.map(([k,n])=>`<div class="r"><span>${n}</span><button data-k="${k}"></button></div>`).join('')+'<div id="hlN" style="color:#ffd08a;margin-top:4px"></div><div style="opacity:.7;margin-top:6px">하나씩 바꾸고 3~4분 해보며 비교</div>';
  document.body.append(b,p);
  const lab=()=>p.querySelectorAll('button').forEach(x=>{ const k=x.dataset.k, v=S[k];
    if(k==='sndMode'){x.textContent=({auto:'기존',all:'전체',music:'음악만',effects:'효과음만',off:'정지'})[OPTSND.mode];x.classList.toggle('on',OPTSND.mode!=='off');return;}
    if(k==='sndOpt'){x.textContent=OPTSND.on?'절감':'기존';x.classList.toggle('on',OPTSND.on);return;}
    x.disabled=S.coreSix&&['sfxOnly','sfxPhys','moveTone','gaugeOn'].includes(k);
    if(x.disabled){x.textContent='자동';x.classList.remove('on');return;}
    x.textContent=k==='pr'?v+'배':k==='fps'?v+'fps':(v?'켜짐':'꺼짐'); x.classList.toggle('on',k==='pr'?v>=PERF.pr:k==='fps'?v>=60:!!v); });
  p.addEventListener('click',e=>{ const x=e.target.closest('button'); if(!x) return; const k=x.dataset.k;
    if(k==='sndMode'){const modes=['auto','all','music','effects','off'];OPTSND.mode=modes[(modes.indexOf(OPTSND.mode)+1)%modes.length];MUSIC.refresh();lab();return;}
    if(k==='sndOpt'){OPTSND.on=!OPTSND.on;SFXPHYS.resetCore();MUSIC.refresh();lab();return;}
    if(k==='pr') S.pr=S.pr>=2?1.5:S.pr>=1.5?1:2; else if(k==='fps') S.fps=S.fps>=60?30:60; else S[k]=!S[k];
    save(); apply(); lab(); if(k==='lite3'&&MUSIC.now&&MUSIC.now()>0){ const n=p.querySelector('#hlN'); n.textContent='음악 가볍게: 새로고침하면 적용'; } });
  b.addEventListener('click',()=>p.classList.toggle('open'));
  ['touchstart','pointerdown'].forEach(ev=>{ b.addEventListener(ev,e=>e.stopPropagation()); p.addEventListener(ev,e=>e.stopPropagation()); });
  setInterval(()=>{ if(!p.classList.contains('open')) return; const kids=B.filter(x=>!x.dead&&x.kid).length;
    const au=MUSIC.audioStats();
    p.querySelector('#hlM').innerHTML=`<b>${LABSTAT.fps} fps</b> · 계산 <b>${LABSTAT.upd.toFixed(1)}</b>ms · 그리기 <b>${LABSTAT.ren.toFixed(1)}</b>ms<br>탄 ${B.length} (자탄 ${kids}) · 운석 ${M.length} · ${GAME.players||1}인<br>오디오 ${au.context} · 음악 ${au.score?'ON':'OFF'} / 바탕 ${au.amb?'ON':'OFF'} / 효과 ${au.fx?'ON':'OFF'}<br>활성 음원 ${au.active.score}/${au.active.amb}/${au.active.fx} · 생성 ${au.created.score}/${au.created.amb}/${au.created.fx} · 늦은 박 ${au.late} · 최대 간격 ${au.maxGap}ms`; },500);
  setTimeout(()=>{ apply(); lab(); },300);
})();
