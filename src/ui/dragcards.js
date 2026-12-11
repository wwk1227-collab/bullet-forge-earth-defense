// 레벨업 카드: 카드를 잡으면 옆에 말 그림(가운데 본체 + 둘레 8칸)이 크게 튀어나오고, 실제 말 둘레에도 붙을 자리 점이 뜸. 놓거나 떼면 사라짐
// 본체나 같은 탄이 붙은 칸에 놓으면 주입 (그 탄 총 전부가 N빵으로 큼) · 본체에 다른 탄 = 섞기 · 빈칸 = 그 방향에 붙이기 (맨 위 칸 = 말 앞)
// 탭 → 탭도 됨. 게임은 안 멈춤. pickTime초 안에 안 놓으면 본 탄 카드가 본체에 주입
const SCELL=[7,0,1,6,-1,2,5,4,3];   /* 3×3 칸 → 붙이는 자리 (0 앞, 시계 방향, -1 본체) */
const popEl=document.createElement('div'); popEl.id='slotPop'; popEl.hidden=true; document.body.appendChild(popEl);
let dragT=null, dragGhost=null, dragStart=null, pickT=null, slotDots=[];
// 탄 모양 그림 (오각·원·세모·수리검·별·네모·팔각·육각)
function shapeSvg(t,sz=26){ const c=TYPES[t].c, P=(n,r0,r1)=>{ let p=[]; const k=r1?2*n:n; for(let i=0;i<k;i++){ const a=-Math.PI/2+i*Math.PI*2/k, r=r1&&i%2?r1:r0; p.push((12+r*Math.cos(a)).toFixed(1)+','+(12+r*Math.sin(a)).toFixed(1)); } return `<polygon points="${p.join(' ')}"/>`; };
  const g=[P(5,10),'<circle cx="12" cy="12" r="9.5"/>',P(3,11),P(4,11,3.5),P(5,11,4.5),P(4,10.5),P(8,10),P(6,10)][t];
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="${c}" fill-opacity=".35" stroke="${c}" stroke-width="1.6">${g}</svg>`; }
function slotMap(){ const m={}; for(const g of gameAtts()) m[g.slot]=g.id; return m; }
function cardsOffer(force){
  const others=[0,1,2,3,4,5,6,7].filter(t=>t!==sel);
  const a=others.splice(Math.random()*others.length|0,1)[0], b=others.splice(Math.random()*others.length|0,1)[0];
  GAME.offer=force||[sel,a,b]; GAME.cardT=GAMECFG.pickTime; pickT=null; popHide();
  cardsEl.innerHTML='<div class="cbar"><i></i></div><div class="crow">'+GAME.offer.map((t,i)=>
    `<div class="card1 dcard" data-t="${t}" style="--c:${TYPES[t].c}">${shapeSvg(t,22)}<b>${TYPES[t].n}</b><small>${i===0?'본 탄':'다른 탄'}</small></div>`).join('')+'</div>'+
    '<div class="chint">카드를 끌어서 놓기 (탭 → 탭도 돼)</div>'+(GAME.picks>1?`<div class="cmore">남은 카드 ${GAME.picks}</div>`:'');
  cardsEl.hidden=false;
}
// 이 카드를 이 칸에 놓으면? → [mode, slot] 또는 null
function dropAct(t,s){ const sm=slotMap();
  if(s<0) return t===sel?['inject',-1]:['merge',-1];
  if(sm[s]===undefined) return gameAtts().length>=GAMECFG.attMax?null:['attach',s];
  return sm[s]===t?['inject',s]:null; }
// 말 그림 띄우기: 카드 아래 옆에 착
function popShow(t){ const sm=slotMap();
  popEl.innerHTML='<div class="pfront">▲ 말 앞</div><div class="pgrid">'+SCELL.map(s=>{ const a=dropAct(t,s), cls=a?'ok':'no', lab=a?{inject:'주입',merge:'섞기',attach:'붙이기'}[a[0]]:'';
    if(s<0) return `<div class="slot main ${cls}" data-s="-1" style="--c:${TYPES[sel].c}">${shapeSvg(sel,30)}<small>본체 · ${lab||'—'}</small></div>`;
    const ty=sm[s]; return ty===undefined?`<div class="slot empty ${cls}" data-s="${s}"><span>+</span><small>${lab}</small></div>`
      :`<div class="slot ${cls}" data-s="${s}" style="--c:${TYPES[ty].c}">${shapeSvg(ty,26)}<small>${lab||'—'}</small></div>`; }).join('')+'</div>';
  const r=cardsEl.getBoundingClientRect(); popEl.style.top=(r.bottom+6)+'px';
  popEl.hidden=false; popEl.classList.remove('pin'); void popEl.offsetWidth; popEl.classList.add('pin'); dotsShow(); }
function popHide(){ popEl.hidden=true; popEl.innerHTML=''; dotsHide(); cardsEl.querySelectorAll('.dcard').forEach(c=>c.classList.remove('picked')); }
// 실제 말 둘레 8자리 점 (빈자리만)
function dotsShow(){ dotsHide(); const sm=slotMap();
  for(let s=0;s<8;s++){ if(sm[s]!==undefined) continue; const a=s*Math.PI/4, m=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:'#5EEAD4',transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide}));
    m.scale.setScalar(.45); m.position.set(Math.sin(a)*1.9,0,-Math.cos(a)*1.9); player.add(m); slotDots.push(m); } }
function dotsHide(){ for(const m of slotDots){ player.remove(m); m.material.dispose(); } slotDots=[]; }
function dropOn(t,el){ const sl=el&&el.closest('#slotPop .slot'); if(!sl) return false; const a=dropAct(t,+sl.dataset.s); if(!a) return false;
  popHide(); gameTake(t,a[0],a[1]>=0?a[1]:undefined); return true; }
function dragEnd(){ if(dragGhost) dragGhost.remove(); dragGhost=null; dragT=null; dragStart=null; }
cardsEl.addEventListener('pointerdown',e=>{ const c=e.target.closest('.dcard'); if(!c||!GAME.offer) return; e.preventDefault();
  dragT=+c.dataset.t; dragStart={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}; try{cardsEl.setPointerCapture(e.pointerId);}catch(_){}
  popShow(dragT); });
cardsEl.addEventListener('pointermove',e=>{ if(dragT===null||e.pointerId!==dragStart.id) return;
  if(!dragStart.moved && Math.hypot(e.clientX-dragStart.x,e.clientY-dragStart.y)>8){ dragStart.moved=true;
    dragGhost=document.createElement('div'); dragGhost.className='card1 ghost'; dragGhost.style.setProperty('--c',TYPES[dragT].c); dragGhost.innerHTML=shapeSvg(dragT,24)+`<b>${TYPES[dragT].n}</b>`; document.body.appendChild(dragGhost); }
  if(dragGhost){ dragGhost.style.left=e.clientX+'px'; dragGhost.style.top=e.clientY+'px';
    const el=document.elementFromPoint(e.clientX,e.clientY), hs=el&&el.closest('#slotPop .slot'); popEl.querySelectorAll('.slot').forEach(s=>s.classList.toggle('hover',s===hs)); } });
cardsEl.addEventListener('pointerup',e=>{ if(dragT===null||e.pointerId!==dragStart.id) return; const t=dragT, moved=dragStart.moved; dragEnd();
  if(moved){ if(!dropOn(t,document.elementFromPoint(e.clientX,e.clientY))){ if(pickT!==null) popShow(pickT); else popHide(); } return; }
  if(pickT===t){ pickT=null; popHide(); return; }
  pickT=t; popShow(t); cardsEl.querySelectorAll('.dcard').forEach(c=>c.classList.toggle('picked',+c.dataset.t===t)); });
cardsEl.addEventListener('pointercancel',()=>{ dragEnd(); if(pickT!==null) popShow(pickT); else popHide(); });
// 탭으로 고른 카드가 있으면 칸을 탭해서 놓기
popEl.addEventListener('click',e=>{ const sl=e.target.closest('.slot'); if(!sl||pickT===null||!GAME.offer) return; dropOn(pickT,sl); });
