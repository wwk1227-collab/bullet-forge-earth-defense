// 게임 화면: 시작 버튼, 레벨·경험치·체력·시간 표시, 카드 3장, 결과 화면
// 카드 고르는 동안 게임은 안 멈춤. 카드는 다음 레벨업까지 남아 있고, 그때까지 안 고르면 본 탄 카드가 자동으로 골라짐
const cardsEl=document.createElement('div'); cardsEl.id='cards'; cardsEl.hidden=true; document.body.appendChild(cardsEl);
const resEl=document.createElement('div'); resEl.id='result'; resEl.hidden=true; document.body.appendChild(resEl);
const ghud=document.createElement('div'); ghud.id='ghud'; $('.stats').appendChild(ghud);
{ const b=document.createElement('button'); b.id='bGame'; b.textContent='▶ 혼자 시작'; $('.tg').prepend(b); b.addEventListener('click',()=>{ if(STRESS) $('#bStress').click(); gameStart(); }); }
{ const b=document.createElement('button'); b.id='bMusic'; const lab=()=>b.textContent='음악: '+(MUSIC.on?'켜짐':'꺼짐'); lab();
  $('.tg').prepend(b); b.addEventListener('click',()=>{ MUSIC.toggle(); lab(); }); }
{ const b=document.createElement('button'); b.id='bSweep2'; b.textContent='말별 혼자 막기 (특성 포함)';
  $('.tg').prepend(b); b.addEventListener('click',()=>{ if(STRESS) $('#bStress').click(); sweepStart(3,null,true); }); }
{ const b=document.createElement('button'); b.id='bSweep'; b.textContent='말별 혼자 막기 테스트';
  $('.tg').prepend(b); b.addEventListener('click',()=>{ if(STRESS) $('#bStress').click(); sweepStart(3); }); }
{ const b=document.createElement('button'); b.id='bBotTest'; b.textContent='AI 전략 비교 (같이)';
  $('.tg').prepend(b); b.addEventListener('click',()=>{ if(STRESS) $('#bStress').click(); botTestStart(); }); }

// 게임 중 버튼: ↻ 다시 시작 · ■ 끝내기 (⚙ 아래). 형질 물려받기 확률/전부 바꾸기 (⚙ 펼친 줄에)
{ const mk=(id,t,lab,fn)=>{ const b=document.createElement('button'); b.id=id; b.className='gbtn'; b.textContent=t; b.setAttribute('aria-label',lab); document.body.appendChild(b); b.addEventListener('click',fn); };
  mk('bRestart','↻','다시 시작',()=>gameStart());
  mk('bEnd','■','게임 끝내기',()=>{ BOTTEST.active=false; if(GAME.on&&!GAME.over) gameEnd(false,'그만뒀어요'); });
  const ib=document.createElement('button'); ib.id='bInh'; $('.tg').appendChild(ib);
  const show=()=>{ ib.textContent=INHERIT==='all'?'형질: 전부 발동':INHERIT==='off'?'형질: 끔':'형질: 확률 발동'; ib.setAttribute('aria-pressed',INHERIT==='all'); };
  ib.addEventListener('click',()=>{ INHERIT=INHERIT==='all'?'share':'all'; const sl=$('#sInh'); if(sl) sl.value=INHERIT; show(); });
  $('#sInh')?.addEventListener('change',()=>setTimeout(show)); show(); }
// 화풍 바꾸기 (⚙ 펼친 줄): 몽환 ↔ 예전. 바꾸면 새로고침
{ const ab=document.createElement('button'); ab.id='bArt'; ab.textContent=ART==='dream'?'화풍: 몽환':'화풍: 예전'; $('.tg').appendChild(ab);
  ab.addEventListener('click',()=>{ try{ localStorage.setItem('art',ART==='dream'?'base':'dream'); }catch(_){} location.reload(); }); }
// 산탄 분신이 겨눌 곳 (⚙ 펼친 줄): 가까운 적 ↔ 내 적
{ const sb=document.createElement('button'); sb.id='bSgAim'; $('.tg').appendChild(sb);
  const show=()=>{ sb.textContent=SGAIM==='near'?'산탄 분신: 가까운 적':'산탄 분신: 내 적'; }; sb.addEventListener('click',()=>{ SGAIM=SGAIM==='near'?'mine':'near'; show(); }); show(); }
// 집속 뿌리는 모양 고르기 (⚙ 펼친 줄): 지붕 → 두 줄 → 앞 V
{ const cb=document.createElement('button'); cb.id='bClShape'; $('.tg').appendChild(cb);
  const NM={side:'집속: 지붕',line:'집속: 두 줄',sweep:'집속: 앞 V'}, NX={side:'line',line:'sweep',sweep:'side'};
  const show=()=>{ cb.textContent=NM[CLSHAPE]; }; cb.addEventListener('click',()=>{ CLSHAPE=NX[CLSHAPE]; show(); }); show(); }

function cardsHide(){ cardsEl.hidden=true; cardsEl.innerHTML=''; dragEnd(); popHide(); }

/* 빌드 프리셋 저장 (localStorage 'uju_presets', 최근 20개) */
function loadPresets(){ try{ return JSON.parse(localStorage.getItem('uju_presets')||'[]')||[]; }catch(e){ return []; } }
/* 빌드 → 음악용 (주입 수 inj, 방향 8 × 층 att) */
function buildOf(t,gains){ const att=[[],[],[],[],[],[],[],[]], ord=[]; let inj=0;
  for(const g of gains||[]){ if(g.mode==='attach'&&g.slot!==undefined){ const k=Math.floor(g.slot/4), j=g.slot%4; att[k][j]=g.id; } else if(g.mode==='merge'||(g.mode==='inject'&&g.id===t)){ inj++; ord.push(g.id); } }
  return {sel:t,inj,ord,att:att.map(x=>x.filter(v=>v!==undefined))}; }   /* ord = 본체에 넣은 순서 (음악 '내 빌드 선율') */
function savePresets(L){ try{ localStorage.setItem('uju_presets',JSON.stringify(L.slice(0,30))); }catch(e){} }
/* 팀전이면 같이 뛴 AI 팀원들 빌드도 같이 저장 */
function savePreset(){ const L=loadPresets(), team=(typeof AI!=='undefined'?AI.slice(0,Math.max(0,(GAME.players||1)-1)):[]).filter(a=>a.gains).map(a=>Object.assign(buildOf(a.t,a.gains),{lv:a.lv}));
  L.unshift(Object.assign(buildOf(sel,GAME.gains),{id:'p'+Date.now(),gains:GAME.gains.map(g=>Object.assign({},g)),lv:GAME.lv,score,t:Date.now(),team})); savePresets(L); }
function resultShow(win,why){
  const t=Math.min(GAMECFG.round,SIMT), mm=Math.floor(t/60), ss=String(Math.floor(t%60)).padStart(2,'0');
  resEl.innerHTML=`<div class="rcard"><h2>${win?'클리어!':'끝'}</h2><p>${why}</p>
    <p>버틴 시간 <b>${mm}:${ss}</b> · 격추 <b>${score}</b> · 최종 레벨 <b>${GAME.lv}</b> / ${gameMaxLv()}</p>
    ${sweepResultHtml()}${botResultHtml()}
    <div><button id="rQuit">나가기</button></div></div>`;   /* 12-27 00:08 디렉터: 배경음 지정·프리셋 저장 뺌 (믹싱 창엔 그대로) */
  resEl.hidden=false;
  /* 배경음 지정: 이 판 빌드 음악을 이 말의 메뉴 음악으로 · 프리셋 저장: 이 판 빌드(카드 순서·자리)를 저장 (나중에 빌드 프리셋 고르기에서 씀) */
  const done=(b,t)=>{ b.textContent=t; b.disabled=true; };
  $('#rQuit').onclick=()=>gameQuit();
  const exportButton=$('#botExport');
  if(exportButton) exportButton.onclick=()=>{
    const file=new Blob([JSON.stringify({strategies:BOT_MODES,types:TYPES.map(t=>t.n),rounds:botHistory,solo:SWEEP.res},null,2)],
      {type:'application/json'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);
    link.download='지구방어대_AI_전략결과.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
}
function resultHide(){ resEl.hidden=true; resEl.innerHTML=''; }

// 매 프레임 표시
function gameHudDraw(){ hudDraw();
  if(!GAME.on){ ghud.textContent=''; return; }
  const left=Math.max(0,GAMECFG.round-SIMT), mm=Math.floor(left/60), ss=String(Math.floor(left%60)).padStart(2,'0');
  const max=gameMaxLv(), need=xpNeed(GAME.lv+GAME.picks), pct=GAME.lv+GAME.picks>=max?100:Math.min(100,GAME.xp/need*100);
  const run=BOTTEST.active?`AI 비교 ${BOTTEST.done+1}/${BOTTEST.total} · `:'';
  ghud.innerHTML=`${run}Lv <b>${GAME.lv}</b>/${max} · 체력 <b>${GAME.gains.length}</b> · <b>${mm}:${ss}</b><div class="xp"><i style="width:${pct}%"></i></div>`;
  if(GAME.offer){ const bar=cardsEl.querySelector('.cbar i'); if(bar){ const f=Math.max(0,Math.min(100,GAME.cardT/GAMECFG.pickTime*100))+'%'; bar.style.width=f; bar.style.height='100%'; } }   /* 막대 = 고르는 시간 남은 만큼 (다 줄면 랜덤 주입) */
}

/* 12-27 00:08 디렉터: 클리어 — 지구 위에 크게 Clear · 점수 · exit, 판은 계속 (살짝 어두운 건 괜찮음) */
let clearEl=null;
function clearShow(){ if(!clearEl){ clearEl=document.createElement('div'); clearEl.id='clearBox';
    clearEl.innerHTML='<div class="cT">Clear</div><div class="cS"></div><button class="cX">exit</button>'; document.body.appendChild(clearEl);
    clearEl.querySelector('.cX').onclick=e=>{ e.stopPropagation(); gameQuit(); }; ['pointerdown','touchstart'].forEach(k=>clearEl.querySelector('.cX').addEventListener(k,e=>e.stopPropagation())); }
  clearEl.hidden=false; }
function clearHide(){ if(clearEl) clearEl.hidden=true; }
function clearPlace(x,y,er){ if(!clearEl||clearEl.hidden) return; const s=Math.max(.7,Math.min(1.6,er/70));
  const hw=clearEl.offsetWidth/2+8, hh=clearEl.offsetHeight/2+8; x=Math.max(hw,Math.min(innerWidth-hw,x)); y=Math.max(hh,Math.min(innerHeight-hh,y));   /* 지구가 화면 끝에 있어도 글자는 화면 안 */
  clearEl.style.left=x+'px'; clearEl.style.top=y+'px'; clearEl.style.setProperty('--s',s); clearEl.style.opacity=GAME.dead?0:1; clearEl.style.pointerEvents=GAME.dead?'none':'';
  const sc=clearEl.querySelector('.cS'); if(sc.textContent!==String(score)) sc.textContent=score; }
