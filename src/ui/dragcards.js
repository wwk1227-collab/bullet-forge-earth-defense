// 레벨업 카드: 카드를 잡으면 옆에 말 그림(가운데 본체 + 둘레 8칸)이 크게 튀어나오고, 실제 말 둘레에도 붙을 자리 점이 뜸. 놓거나 떼면 사라짐
// 본체나 같은 탄이 붙은 칸에 놓으면 주입 (그 탄 총 전부가 N빵으로 큼) · 본체에 다른 탄 = 섞기 · 빈칸 = 그 방향에 붙이기 (맨 위 칸 = 말 앞)
// 탭 → 탭도 됨. 게임은 안 멈춤. pickTime초 안에 안 놓으면 본 탄 카드가 본체에 주입
const SCELL=[3,4,5,2,-1,6,1,0,7];   /* 3×3 칸 → 붙이는 자리. 말은 늘 화면 아래를 보므로 아래 가운데 칸 = 0 (앞), -1 본체 */
let dragT=null, dragGhost=null, dragStart=null, pickT=null, slotDots=[];
// 탄 모양 그림 (오각·원·세모·수리검·별·네모·팔각·육각)
function shapeSvg(t,sz=26){ const c='#0b1640', P=(n,r0,r1)=>{ let p=[]; const k=r1?2*n:n; for(let i=0;i<k;i++){ const a=-Math.PI/2+i*Math.PI*2/k, r=r1&&i%2?r1:r0; p.push((12+r*Math.cos(a)).toFixed(1)+','+(12+r*Math.sin(a)).toFixed(1)); } return `<polygon points="${p.join(' ')}"/>`; };
  const g=[P(5,10),'<circle cx="12" cy="12" r="9.5"/>',P(3,11),P(4,11,3.5),P(5,11,4.5),P(4,10.5),P(8,10),P(6,10)][t];
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="${c}" fill-opacity=".85" stroke="none">${g}</svg>`; }
function slotMap(){ const m={}; for(const g of gameAtts()) m[g.slot]=g.id; return m; }
function cardsOffer(force){
  const others=[0,1,2,3,4,5,6,7].filter(t=>t!==sel);
  const a=others.splice(Math.random()*others.length|0,1)[0], b=others.splice(Math.random()*others.length|0,1)[0];
  GAME.offer=force||[sel,a,b]; GAME.cardT=GAMECFG.pickTime; pickT=null; popHide();
  cardsEl.innerHTML='<div class="cbar"><i></i></div><div class="crow">'+GAME.offer.map((t,i)=>
    `<div class="card1 dcard" data-t="${t}" style="--c:${TYPES[t].c}" aria-label="${TYPES[t].n}">${tintShape(t,36)}</div>`).join('')+'</div>'+
    ''+(GAME.picks>1?`<div class="cmore">남은 카드 ${GAME.picks}</div>`:'');
  cardsEl.hidden=false;
}
// 이 카드를 이 칸에 놓으면? → [mode, slot] 또는 null
function dropAct(t,s){ const sm=slotMap();
  if(s<0) return t===sel?['inject',-1]:['merge',-1];
  if(sm[s]===undefined) return (gameAtts().length>=GAMECFG.attMax||!hexOpen(s,sm))?null:['attach',s];
  return sm[s]===t?['inject',s]:null; }
// 카드를 잡으면 말 둘레에 벌집 칸이 뜸: 놓을 수 있는 칸은 밝게, 붙어 있는 칸은 불 꺼짐, 아직 안 열린 칸은 어둡게. 말이 돌면 벌집도 같이 돎
const hexEl=document.createElement('div'); hexEl.id='hex'; hexEl.hidden=true; document.body.appendChild(hexEl);
/* 칸 누르기: 칸에서 바로 받음 (아이폰 사파리는 document 로 click 이 안 올라오는 경우가 있어서). 게임 조작(목표원)으로 새지 않게 막음 */
hexEl.addEventListener('pointerdown',e=>{ if(e.target.closest('.slot[data-s]')){ e.stopPropagation(); e.preventDefault(); } });
hexEl.addEventListener('touchstart',e=>{ if(e.target.closest('.slot[data-s]')) e.stopPropagation(); },{passive:true});
hexEl.addEventListener('pointerup',e=>{ const sl=e.target.closest('.slot[data-s]'); if(!sl||pickT===null||!GAME.offer) return; e.stopPropagation(); dropOn(pickT,sl); });
/* 칸 모양: 육각을 살짝 디폼 (바깥쪽 = 위가 넓고 안쪽이 좁은 납작 육각, 둥근 모서리) → 말 둘레에 동그랗게 둘렀을 때 부채꼴처럼 맞물림 */
const HEXSVG='<svg viewBox="-50 -50 100 100"><polygon points="-27,-40 27,-40 46,-2 23,38 -23,38 -46,-2"/></svg>';
/* 시인성: 정면(목표원 쪽)에 ▲ 화살표, 열린 칸엔 그 방향으로 쏘는 꺾쇠(›), 붙은 칸엔 붙은 탄 모양 */
const chev=(k,cls)=>`<svg class="chev ${cls}" viewBox="-50 -50 100 100" style="transform:rotate(0deg)"><path d="M-16,8 L0,-12 L16,8"/></svg>`;
function hexBuild(t){ const sm=slotMap(); let h=`<div class="slot main" data-s="-1">${HEXSVG}<i class="ico main">${tintShape(sel,26)}</i></div><div class="hfront"><svg viewBox="-50 -50 100 100"><path d="M-30,18 L0,-22 L30,18"/></svg></div>`;
  for(let s=0;s<32;s++){ const k=Math.floor(s/4), full=sm[s]!==undefined, open=hexOpen(s,sm), a=dropAct(t,s), st=a?'ok':full?'full':open?'no':'locked';
    h+=`<div class="slot ${st}" data-s="${s}"${full?` style="--fc:${TYPES[sm[s]].c}"`:''}>${HEXSVG}${full?`<i class="ico">${tintShape(sm[s],14)}</i>`:''}${(st==='ok'||st==='no')&&!full?chev(k,st):''}</div>`; }
  hexEl.innerHTML=h; hexEl.hidden=false; hexPlace(); }   /* 카드 옆에 고정 */
/* 업글창 자리: 카드 줄 옆 빈 공간에 고정, 말 정면이 위 (돌지 않음). 카드는 조이스틱 반대쪽: 카드가 오른쪽이면 업글창은 카드 왼쪽, 카드가 왼쪽이면 카드 오른쪽 */
function hexPlace(){ if(hexEl.hidden) return; const cr=cardsEl.getBoundingClientRect(), lh=!document.body.classList.contains('lh');   /* 배치판 = 카드(레버 위) 바로 위 */
  let vr=HEX.r1; hexEl.querySelectorAll('.slot[data-s]:not(.locked)').forEach(el=>{ const sd=+el.dataset.s; if(sd>=0) vr=Math.max(vr,[HEX.r1,HEX.r2,HEX.r3,HEX.r3][sd%4]); });
  /* 12-25 23:23 디렉터: 카드가 세로 한 줄 → 업글판은 카드 옆 넓은 자리에 크게 (카드가 왼쪽이면 오른쪽, 오른쪽이면 왼쪽) */
  const room=lh?innerWidth-cr.right-20:cr.left-20, avail=Math.min(room,innerHeight*.56)/2, k=Math.max(HEX.px*.8,Math.min(HEX.pxMax,avail/(vr+.6))), half=(vr+.6)*k;
  let cx=lh?cr.right+14+half:cr.left-14-half; cx=Math.max(half+4,Math.min(innerWidth-half-4,cx)); const dc=[...cardsEl.querySelectorAll('.dcard')], mc=dc.length?dc[(dc.length-1)>>1].getBoundingClientRect():cr, my=mc.top+mc.height/2;   /* 12-25 23:53 디렉터: 판 가운데 가로줄 = 카드 중 가운데 카드 높이 (말이랑 안 겹치게 내림) */
  const cy=Math.max(half+8,Math.min(innerHeight-half-8,my)), size=k;   /* 화면 밖으로 안 나가게 */
  hexEl.querySelectorAll('.slot').forEach(el=>{ const sd=+el.dataset.s; let x=0,z=0,ca=0; if(sd>=0){ const q=hexPosU(sd); x=q[0]; z=q[1]; ca=hexAt(sd); }
    el.style.left=(cx+x*k)+'px'; el.style.top=(cy+z*k)+'px'; el.style.width=el.style.height=size+'px'; el.style.transform=`translate(-50%,-50%) rotate(${ca}rad)`; });
  /* ▲ 는 보이는 칸 바로 위 */
  const fr=hexEl.querySelector('.hfront'); if(fr){ fr.style.left=cx+'px'; fr.style.top=(cy-(vr+.85)*k)+'px'; fr.style.transform='translate(-50%,-50%)'; } }
function popShow(t){ hexBuild(t); }
function popHide(){ hexEl.hidden=true; hexEl.innerHTML=''; cardsEl.querySelectorAll('.dcard').forEach(c=>c.classList.remove('picked')); }
function dotsShow(){} function dotsHide(){}
function dropOn(t,el){ const sl=el&&el.closest('#hex .slot[data-s]'); if(!sl) return false; const a=dropAct(t,+sl.dataset.s); if(!a) return false;
  popHide(); gameTake(t,a[0],a[1]>=0?a[1]:undefined); hudGrid(); return true; }
function dragEnd(){ if(dragGhost) dragGhost.remove(); dragGhost=null; dragT=null; dragStart=null; }
cardsEl.addEventListener('pointerdown',e=>{ const c=e.target.closest('.dcard'); if(!c||!GAME.offer) return; e.preventDefault();
  dragT=+c.dataset.t; dragStart={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}; cardsEl.querySelectorAll('.dcard').forEach(q=>q.classList.toggle('picked',q===c)); try{cardsEl.setPointerCapture(e.pointerId);}catch(_){}
  popShow(dragT); });
cardsEl.addEventListener('pointermove',e=>{ if(dragT===null||e.pointerId!==dragStart.id) return;
  if(!dragStart.moved && Math.hypot(e.clientX-dragStart.x,e.clientY-dragStart.y)>8){ dragStart.moved=true;
    dragGhost=document.createElement('div'); dragGhost.className='card1 ghost'; dragGhost.style.setProperty('--c',TYPES[dragT].c); dragGhost.innerHTML=gradShape(dragT,34); document.body.appendChild(dragGhost); }
  if(dragGhost){ dragGhost.style.left=e.clientX+'px'; dragGhost.style.top=e.clientY+'px';
    const el=document.elementFromPoint(e.clientX,e.clientY), hs=el&&el.closest('#hex .slot[data-s]'); hexEl.querySelectorAll('.slot').forEach(s=>s.classList.toggle('hover',s===hs)); } });
cardsEl.addEventListener('pointerup',e=>{ if(dragT===null||e.pointerId!==dragStart.id) return; const t=dragT, moved=dragStart.moved; dragEnd();
  if(moved){ if(!dropOn(t,document.elementFromPoint(e.clientX,e.clientY))){ if(pickT!==null) popShow(pickT); else popHide(); } return; }
  if(pickT===t){ pickT=null; popHide(); return; }
  pickT=t; popShow(t); cardsEl.querySelectorAll('.dcard').forEach(c=>c.classList.toggle('picked',+c.dataset.t===t)); });
cardsEl.addEventListener('pointercancel',()=>{ dragEnd(); if(pickT!==null) popShow(pickT); else popHide(); });
// 탭으로 고른 카드가 있으면 칸을 탭해서 놓기
document.addEventListener('click',e=>{ const sl=e.target.closest('#hex .slot[data-s]'); if(!sl||pickT===null||!GAME.offer) return; dropOn(pickT,sl); });

/* 고르는 시간: pickTime 초 안에 안 고르면 세 카드 중 하나를 랜덤으로 본체에 넣음 (랜덤 빌드). 카드를 잡고 있거나 칸 고르는 중엔 시간 멈춤 */
function cardsAuto(){ if(!GAME.offer) return; const t=GAME.offer[Math.random()*GAME.offer.length|0], opt=[];
  const a=dropAct(t,-1)||(t===sel?['inject',-1]:['merge',-1]);   /* 랜덤 카드는 본체에만 (본탄 = 주입, 다른 탄 = 섞기) */
  popHide(); dragEnd(); pickT=null; gameTake(t,a[0],a[1]>=0?a[1]:undefined); if(typeof hudGrid==='function') hudGrid(); }
function cardsTick(dt){ if(!GAME.offer||GAME.practice) return; if(dragT!==null||pickT!==null) return;
  GAME.cardT-=dt; if(GAME.cardT<=0){ if(GAMECFG.pickRand) cardsAuto(); else gameTake(sel,'inject'); } }
