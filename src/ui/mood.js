// 분위기 조명: 판 시간(SIMT)에 따라 해 방향이 천천히 돌고 낮·저녁·밤·새벽 색감이 아주 살짝 바뀜. 지구 방어막이 낮으면 붉은 기운이 숨쉬듯.
// 음악이 따라 바꿀 수 있게 MOOD 에 지금 상태를 둠 (phase: day/dusk/night/dawn, night 0~1, crisis 0~1)
const MOOD={phase:'day',night:0,dusk:0,crisis:0};
(function(){
  let base=null; const tmp=new THREE.Color(), LW0=LW.clone();
  function grab(){ const h=scene.children.find(o=>o.isHemisphereLight);
    base={h,hc:h.color.clone(),hg:h.groundColor.clone(),hi:h.intensity,sc:sun.color.clone(),si:sun.intensity}; }
  function upd(){
    requestAnimationFrame(upd);
    const C=MOODCFG; if(!C.on) return; if(!base){ if(typeof sun==='undefined') return; grab(); }
    const ingame=typeof GAME!=='undefined'&&GAME.on;
    const t=ingame?SIMT:0, ph=(t/C.dayT)%1;                 // 0 낮 시작 → .25 저녁 → .5 밤 → .75 새벽
    const night=Math.max(0,Math.sin((ph-.25)*Math.PI*2)), dusk=Math.max(0,1-Math.min(Math.abs(ph-.25),Math.abs(ph-.75))/.1);
    let crisis=0; if(ingame&&typeof shield!=='undefined'){ crisis=Math.min(1,Math.max(0,(C.crisis.shield-shield)/(C.crisis.shield-C.crisis.full))); }
    let hit=0; if(ingame&&typeof EHITS!=='undefined'&&EHITS.length){ const d=SIMT-EHITS[EHITS.length-1].t; if(d>=0&&d<.6) hit=1-d/.6; }
    MOOD.night=night; MOOD.dusk=dusk; MOOD.crisis=crisis; MOOD.phase=night>.5?'night':dusk>.5?(ph<.5?'dusk':'dawn'):'day';
    const pulse=crisis*(.55+.45*Math.sin(performance.now()/1000/C.crisis.pulse*Math.PI*2));
    /* 해 색: 원래 → 저녁 살구 → 밤 푸름 → 위기 붉음 (다 살짝) */
    tmp.copy(base.sc).lerp(new THREE.Color(C.dusk.c),C.dusk.k*dusk).lerp(new THREE.Color(C.night.c),C.night.k*night).lerp(new THREE.Color(C.crisis.c),C.crisis.k*pulse+C.hitFlash*hit);
    sun.color.copy(tmp); sun.intensity=base.si*(1-(1-C.night.dim)*night);
    base.h.color.copy(base.hc).lerp(new THREE.Color(C.night.c),C.night.k*.6*night);
    base.h.groundColor.copy(base.hg).lerp(new THREE.Color(C.crisis.c),C.crisis.k*.5*pulse);
    base.h.intensity=base.hi*(1-(1-C.night.dim)*.6*night);
    /* 해 방향: 하루 동안 지구 둘레로 천천히 (그림자가 돌아감) */
    const a=Math.sin(ph*Math.PI*2)*C.turn, c=Math.cos(a), s=Math.sin(a);
    LW.set(LW0.x*c-LW0.z*s, LW0.y*(1-.25*night), LW0.x*s+LW0.z*c).normalize();
  }
  requestAnimationFrame(upd);
})();
