// 혼자 막기 테스트: AI 말 하나가 혼자 지구 전체(구역 제한 없음)를 지킴. 내 말은 숨기고 안 쏨
// 말 8종 × 전략(BOT_MODES) 전부 × reps 판. 한 판 = 5분 버티거나 지구 보호막 0 까지
// 결과: 말·전략마다 평균 남은 보호막 · 클리어 수 · 평균 레벨 · 부착 수. 못 깨는 조합(클리어 못 한 판이 있는 것)은 빨갛게
const SWEEP={active:false,list:[],res:[],reps:3,show:false,self:false};
/* self = 특성 포함: AI 대신 내 말을 자동조종 (core/autopilot.js) → 부스터 특성(검·보호막·터렛…)까지 다 씀 */
function sweepStart(reps,types,self){
  SWEEP.self=!!self; SWEEP.reps=reps||3; SWEEP.list=[]; SWEEP.res=[]; SWEEP.active=true; SWEEP.show=false;
  for(let r=0;r<SWEEP.reps;r++) for(const t of (types||[0,1,2,3,4,5,6,7])) for(let m=0;m<BOT_MODES.length;m++) SWEEP.list.push({t,mode:m});
  Object.assign(BOTTEST,{active:true,total:SWEEP.list.length,done:0}); botHistory.length=0;
  GAME.players=SWEEP.self?1:2; menuHide(); hudShow(); gameStart();
}
/* aiStart 뒤에 부름: 이번 판의 말·전략을 첫 AI에 넣고, 내 말은 숨김 */
function sweepSetup(){
  if(!SWEEP.active) return; const job=SWEEP.list[BOTTEST.done]; if(!job) return;
  if(SWEEP.self){ setSel(job.t); Object.assign(AUTO,{on:true,mode:job.mode,hold:0}); boostKey=false; fuel=1; exhausted=false;
    player.userData.tank=null; applyGains(); traitsReset(); return; }
  const a=AI[0]; if(!a) return;
  Object.assign(a,{t:job.t,mode:job.mode,solo:true,gains:[],lv:0,xp:0,kills:0}); if(typeof aiArt==="function") aiArt(a,a.t); a.o.userData.tank=null; aiGrow(a);
  player.visible=false; rangeRing.visible=false;
}
function sweepRecord(){
  if(!SWEEP.active) return; const job=SWEEP.list[BOTTEST.done]; if(!job) return;
  if(SWEEP.self){ SWEEP.res.push({type:job.t,strategy:job.mode,shield:Math.round(shield),seconds:Math.round(SIMT),clear:SIMT>=GAMECFG.round-.5&&shield>0,
    level:GAME.lv,kills:score,attached:gameAtts().length,mixed:GAME.gains.filter(g=>g.mode==='merge').length}); return; }
  const a=AI[0]; if(!a) return;
  SWEEP.res.push({type:job.t,strategy:job.mode,shield:Math.round(shield),seconds:Math.round(SIMT),clear:SIMT>=GAMECFG.round-.5&&shield>0,
    level:a.lv,kills:a.kills,attached:a.gains.filter(g=>g.mode==='attach').length,mixed:a.gains.filter(g=>g.mode==='merge').length});
}
function sweepEnd(){ AUTO.on=false; boostKey=false; touching=false; SWEEP.active=false; SWEEP.show=true; player.visible=true; rangeRing.visible=true; AI.forEach(a=>a.solo=false); }
function sweepResultHtml(){
  if(!SWEEP.show) return ''; SWEEP.show=false; const R=SWEEP.res; if(!R.length) return '';
  const cell=(t,m)=>{ const l=R.filter(r=>r.type===t&&r.strategy===m); if(!l.length) return '<td>–</td>';
    const sh=l.reduce((s,r)=>s+r.shield,0)/l.length, cl=l.filter(r=>r.clear).length, bad=cl<l.length;
    return `<td style="color:${bad?'#ff7a8a':sh>=70?'#5eead4':'#fff'}">${sh.toFixed(0)}% · ${cl}/${l.length}</td>`; };
  const rows=TYPES.map((T,t)=>`<tr><td>${T.n}</td>${BOT_MODES.map((_,m)=>cell(t,m)).join('')}</tr>`).join('');
  return `<h3>혼자 막기${SWEEP.self?' (특성 포함, 내 말 자동조종)':' (AI)'} · 말 ${TYPES.length}종 × 전략 ${BOT_MODES.length}개 × ${SWEEP.reps}판</h3>`+
    `<p>칸 = 평균 남은 지구 보호막 · 클리어 판/전체. 빨강 = 못 깬 판 있음</p>`+
    `<table class="bench"><tr><th>말</th>${BOT_MODES.map(n=>`<th>${n}</th>`).join('')}</tr>${rows}</table>`+
    `<button id="botExport">결과 JSON 저장</button>`;
}
