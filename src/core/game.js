// 게임 한 판: 시간, 경험치·레벨, 카드(얻기·잃기), 말 피격, 끝
// 배치 규칙은 AGENTS.md. 숫자는 data/balance.js 의 GAMECFG
const GAME={on:false, over:false, lv:0, xp:0, gains:[], picks:0, inv:0, players:1, cardT:0, offer:null};
const gameMaxLv=()=>GAMECFG.maxLv[Math.min(7,GAME.players-1)];
const xpNeed=l=>GAMECFG.xpBase+GAMECFG.xpGrow*l;
// 카드 기록 g = {id 탄, mode, slot}. mode: 'inject' 주입 (같은 탄 총 전부가 나눠 큼) · 'merge' 본체에 다른 탄 섞기 · 'attach' 빈칸(slot 0~7)에 붙이기
const gameAtts=()=>GAME.gains.filter(g=>g.mode==='attach');
const gameAtt=()=>gameAtts().map(g=>g.id);
const gameSlots=()=>gameAtts().map(g=>g.slot);
// 벌집 칸 s = 방향 k(0~7) × 4 + 깊이 j (0 안쪽 · 1 그다음 · 2,3 바깥 양옆). 방향 k 는 정면에서 시계 방향 45°k (0 = 정면)
const hexAng=k=>k*Math.PI/4;   /* 8방향: 0 = 정면, 시계 방향 45°씩 */
const hexDir=k=>{ const a=hexAng(k); return [Math.sin(a),-Math.cos(a)]; };   /* 말 기준 [x, z], 정면 = -z */
// 칸 자리: 동그랗게 돌려 배치 (1칸째 r1, 2칸째 r2 같은 방향, 바깥 2칸은 r3 에서 양옆으로 벌어짐)
function hexAt(s){ const k=Math.floor(s/4), j=s%4, R=[HEX.r1,HEX.r2,HEX.r3,HEX.r3][j], off=j===2?-HEX.sp:j===3?HEX.sp:0; return hexAng(k)+off/R; }
function hexPosU(s){ const j=s%4, R=[HEX.r1,HEX.r2,HEX.r3,HEX.r3][j], a=hexAt(s); return [Math.sin(a)*R,-Math.cos(a)*R]; }   /* 칸 크기 1 기준 */
/* 말에 실제로 붙는 자리 (월드): 한 방향 4개를 촘촘한 마름모로 (안쪽 꼭짓점 · 바깥 꼭짓점 · 양옆). 업글창 칸 배치와는 따로 */
function hexPos(s){ const k=Math.floor(s/4), j=s%4, a=hexAng(k), dx=Math.sin(a), dz=-Math.cos(a), px=Math.cos(a), pz=Math.sin(a), A=HEX.dia, R=HEX.att;
  const f=[R,R+2*A.a,R+A.a,R+A.a][j], sd=[0,0,1,-1][j]*A.b; return [dx*f+px*sd, dz*f+pz*sd]; }
function hexOpen(s,sm){ const k=Math.floor(s/4), j=s%4; if(j===0) return true; if(j===1) return sm[k*4]!==undefined; return sm[k*4+1]!==undefined; }
// 본체의 주입 순서 (섞기 계산용): 본 탄 주입 + 섞기
const gameInj=()=>GAME.gains.filter(g=>g.mode==='merge'||(g.mode==='inject'&&g.id===sel)).map(g=>g.id);

// 판 시작: 운석·탄 정리, 말 제자리, 카드 0장
function gameStart(){ if(typeof _pairT!=='undefined') _pairT.clear(); if(typeof PMQ!=='undefined') PMQ.length=0;   /* OPT-COMBAT-001: 충돌 기록·관통 예약은 판 시작 때 비움 */
  GAME.t0=SIMT; GAME.cleared=false; GAME.lost=false; clearHide();
  for(const m of M) if(!m.dead) removeMeteor(m);
  for(const b of B) kill(b);
  B.length=0; LATER.length=0; PULLS.length=0;
  Object.assign(GAME,{practice:false, on:true, over:false, lv:0, xp:0, gains:[], picks:0, inv:GAMECFG.startInvuln, offer:null});
  SIMT=0; GAME.t0=0; GAME.seq=(GAME.seq||0)+1; if(typeof hpReset==='function') hpReset(); if(typeof metXReset==='function') metXReset(); score=0; shield=100;   /* 판 시각 0부터 (예전엔 t0에 이전 판 시각이 남아 다시 시작하면 특수 운석이 300초 뒤로 밀림, MON-002 검증 버그 1) */ if(typeof EHITS!=='undefined') EHITS.length=0; PL.set(0,0,15); pSpd=0; TGT=null; tScr=null;
  player.userData.tank=null; player.userData.cd=0;
  AI.forEach(a=>a.o.visible=false); aiStart(GAME.players);
  applyGains(); cardsHide(); resultHide(); traitsReset(); sweepSetup();
  document.body.classList.add('clean','game');
}
// 카드 목록 → 주입(본체·섞기)과 부착을 다시 계산
function applyGains(){
  INJ=GAME.gains.filter(g=>g.mode!=='attach').length; ATT=gameAtt().length;
  buildHalo(); buildAtt();
}
// 경험치: 레벨업 몫이 생기면 카드 고르기 대기열에 쌓음
function gameXp(x){
  if(!GAME.on||GAME.over||GAME.practice) return;   /* 탄 실험: 레벨업 카드 안 뜸 */
  GAME.xp+=x;
  while(GAME.lv+GAME.picks<gameMaxLv() && GAME.xp>=xpNeed(GAME.lv+GAME.picks)){
    GAME.xp-=xpNeed(GAME.lv+GAME.picks); GAME.picks++;
  }
  if(GAME.picks>0 && !GAME.offer) cardsOffer();
}
// 카드 얻기 (놓은 자리로 정해짐, ui/dragcards.js)
function gameTake(id,mode,slot){
  GAME.gains.push({id,mode,slot}); GAME.picks--; GAME.lv++;
  applyGains();
  GAME.offer=null;
  if(GAME.picks>0) cardsOffer(); else cardsHide();
}
// 맞음: 마지막 카드가 빠짐. 카드가 없으면 끝
function gameHit(m){
  if(BSHIELD.on&&typeof cycleSword==='function'&&(cycleSword()||cycleHammer())&&typeof bladeShieldHit==='function'){ bladeShieldHit(m); return; }   /* 12-30 11:48 디렉터: 검 쓰는 말은 검 두께 얇은 쉴드 — 몸으로 부딪혀도 체력 안 깎이고 운석이 튕겨 나감 */
  if(HPCFG.on&&typeof horseHit==='function'){ horseHit({o:player,p:PL,me:true},m); return; }   /* HP-001: 카드 대신 체력 4칸 (말만 튕김, 운석 그대로) */
  /* 디렉터 12-23 (윤호 실기: 특수 운석을 몸으로 들이받아 없앰): 특수 운석·그 조각은 안 없어지고 말이 반대로 튕겨 나감 (카드는 똑같이 빠짐) */
  if(m.mx&&PLBUMP.on){ const dx=PL.x-m.p.x, dz=PL.z-m.p.z, d=Math.hypot(dx,dz)||1; PLKICK.set(dx/d*PLBUMP.sp,0,dz/d*PLBUMP.sp); burst(new THREE.Vector3(PL.x-dx/d*1.2,1.2,PL.z-dz/d*1.2),'#ff6688',12,.9); m.flash=1; }
  else { burst(m.p,'#ff6688',12,.9); removeMeteor(m); }
  if(GAME.practice){ GAME.inv=1; return; }   /* 탄 실험: 맞아도 빌드가 안 줄어듦 */
  if(!GAME.gains.length){ gameEnd(false,'말이 부서졌어요'); return; }
  GAME.gains.pop(); GAME.lv--;
  applyGains();
  GAME.inv=GAMECFG.invuln; hudGrid();
}
// 매 스텝: 시간, 무적, 말과 운석 충돌, 카드 자동 선택
// 맞은 뒤 무적 깜빡임: 말 몸만 깜빡이고 검(blade)은 안 깜빡임 (검이 사라졌다 나타나던 원인)
function playerBlink(on){ player.visible=!SWEEP.active; for(const c of player.children) c.visible=on; }
function gameStep(dt){
  if(!GAME.on||GAME.over) return;
  GAME.inv=Math.max(0,GAME.inv-dt);
  playerBlink(GAME.inv<=0||Math.sin(SIMT*30)>0);
  if(GAME.inv<=0 && !GAME.dead && !BOTTEST.active && !traitInvuln() && DIFF!=='easy'){
    for(const m of M){
      if(m.dead) continue;
      if(Math.hypot(m.p.x-PL.x,m.p.z-PL.z)<m.r*.55+GAMECFG.hitR){ gameHit(m); break; }
    }
  }
  if(GAME.offer && typeof cardsTick==='function') cardsTick(dt);   /* 고르는 시간(pickTime) 지나면 랜덤 주입 */
  else if(GAME.offer && GAME.picks>1) gameTake(sel,'inject');   /* 카드는 다음 레벨업까지 기다림. 그 전에 안 고르고 또 레벨업하면 그때 본체 주입 */
  if(SIMT>=GAMECFG.round&&!GAME.practice&&(BOTTEST.active||SWEEP.active)) gameEnd(true,'5분을 버텼어요');   /* AI 시험·혼자 막기 시험은 예전처럼 5분에 끝 */
  else if(SIMT>=GAMECFG.round&&!GAME.practice&&!GAME.cleared){ GAME.cleared=true; clearShow(); }   /* 12-27 00:08 디렉터: 5분 버티면 지구 위에 Clear·점수·exit, 판은 계속 (탄 실험은 끝나지 않음) */
}
function gameEnd(win,why){
  if(GAME.over) return;
  if(GAME.cleared&&!BOTTEST.active&&!SWEEP.active) return;   /* 12-27 02:25 디렉터: 클리어 뒤엔 지구가 부서져도 결과창(한글) 안 띄움 — Clear 화면 그대로 계속 움직이다 exit로 나감 */
  if(!win&&!BOTTEST.active&&!SWEEP.active&&!GAME.practice){ GAME.cleared=true; GAME.lost=true; cardsHide(); clearShow('Game Over'); return; }   /* 12-27 09:03 디렉터: 게임 오버에서도 계속 움직이게 — Clear 화면처럼 Game Over 카드만 띄우고 판은 계속 */
  clearHide();
  GAME.over=true; botRecord(); sweepRecord(); playerBlink(true); cardsHide();
  if(BOTTEST.active){
    BOTTEST.done++;
    if(BOTTEST.done<BOTTEST.total) return;
    BOTTEST.active=false; BOTTEST.show=!SWEEP.active;
    why=SWEEP.active?`혼자 막기 ${BOTTEST.done}판 완료`:`AI 전략 ${BOTTEST.done}판 완료`;
    if(SWEEP.active) sweepEnd();
  }
  resultShow(win,why);
}
function gameQuit(){ clearHide(); GAME.cleared=false; GAME.lost=false; const wasPr=GAME.practice; GAME.practice=false; hudHide(); menuShow('title'); if(wasPr&&typeof mixShow==='function') setTimeout(()=>mixShow(true),0);   /* 탄 실험 끝나면 믹싱 창으로 */
  BOTTEST.active=false; if(SWEEP.active) sweepEnd(); SWEEP.show=false;
  GAME.on=false; GAME.over=false; GAME.gains=[]; GAME.picks=0; GAME.offer=null;
  INJ=0; ATT=0; buildHalo(); buildAtt(); playerBlink(true);
  aiStop(); AI.forEach(a=>a.o.visible=!a.extra);
  document.body.classList.remove('game');
  cardsHide(); resultHide();
}
