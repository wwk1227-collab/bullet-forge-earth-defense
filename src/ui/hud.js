// 화면 UI (시안 따라): 첫 화면(제목 Uriui / Uri / UJU + 우리의 우리 우주) → 고르기 화면 → 게임 HUD (모서리 버튼 3개 · 말 칸 3×3 · 경험치 줄 · 남은 시간 · 레버)
// UI 색은 크림·살구 (--ui), 글자: 영문·숫자 Jost, 한글 Pretendard. 손잡이 쪽(오른손/왼손)에 따라 좌우가 뒤집힘
const EN=[['Pentagon','Guided'],['Circle','Bounce'],['Triangle','Pierce'],['Shuriken','Spiral'],['Star','Shrapnel'],['Square','Shotgun'],['Octagon','Cluster'],['Hexagon','Blast']];
let DIFF='easy';
const DIFFS=['easy','normal','hard'];
function el(tag,id,html){ const e=document.createElement(tag); if(id) e.id=id; if(html!==undefined) e.innerHTML=html; document.body.appendChild(e); return e; }
// 도형 그림: 살구→청록 그라데이션 면 + 살짝 큰 흰 외곽선 + 작은 흰 점
function shapePath(t,r){ const P=(n,r0,r1,rot=0)=>{ const p=[], k=r1?2*n:n; for(let i=0;i<k;i++){ const a=rot-Math.PI/2+i*Math.PI*2/k, rr=r1&&i%2?r1:r0; p.push((50+rr*Math.cos(a)).toFixed(1)+','+(50+rr*Math.sin(a)).toFixed(1)); } return `<polygon points="${p.join(' ')}"/>`; };
  return [P(5,r),`<circle cx="50" cy="50" r="${r*.92}"/>`,P(3,r*1.1),P(4,r*1.05,r*.38,Math.PI/4),P(5,r*1.08,r*.45),P(4,r,0,Math.PI/4),P(8,r),P(6,r)][t]; }
function bigShape(t){ return `<svg viewBox="0 0 100 100"><defs><linearGradient id="g${t}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3CFA5"/><stop offset="1" stop-color="#2E6F73"/></linearGradient></defs>
  <g fill="url(#g${t})">${shapePath(t,30)}</g><g fill="none" stroke="#fff" stroke-width="1.6" opacity=".9">${shapePath(t,38)}</g><circle cx="50" cy="88" r="5" fill="#fff"/></svg>`; }
// 같은 그라데이션을 모든 작은 도형이 같이 씀 (살구 → 청록)
el('div','gradDefs','<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="ugrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3CFA5"/><stop offset="1" stop-color="#2E6F73"/></linearGradient></defs></svg>');
function tintShape(t,sz){ const c=TYPES[t].c; return `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100"><defs><linearGradient id="cs${t}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><g fill="url(#cs${t})" stroke="rgba(255,255,255,.9)" stroke-width="3" stroke-linejoin="round">${shapePath(t,40)}</g></svg>`; }   /* 12-25 23:23 디렉터: 업글 카드·칸 아이콘은 탄 색으로 꽉 채움 (예전엔 도탄만 색이 보였음) */
function gradShape(t,sz){ return `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" fill="url(#ugrad)" stroke="rgba(255,255,255,.55)" stroke-width="2">${shapePath(t,40)}</svg>`; }
function inkShape(t,sz){ return `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" fill="none" stroke="#3a2f28" stroke-width="7" stroke-linejoin="round">${shapePath(t,36)}</svg>`; }

/* ── 첫 화면 ── */
const titleEl=el('div','scrTitle',`<div class="tt"><span>Uriui</span><span>Uri</span><span class="big face"><i class="eye">U</i><i class="nose">J</i><i class="eye">U</i><svg class="mouth" viewBox="0 0 100 34"><path d="M10 6 A46.2 46.2 0 0 0 90 6"/></svg></span><em>우리의 우리 우주</em></div><div class="press">press any key<i>…</i></div>`);
/* ── 고르기 화면 ── */
const selEl=el('div','scrSel'); selEl.hidden=true;
let NPLAY=1;
function selDraw(){ selEl.innerHTML=`<h1>Select</h1><div class="shapes">${[0,1,2,3,4,5,6,7].map(t=>`<button class="sh${t===sel?' on':''}" data-t="${t}" aria-label="${TYPES[t].n}">${bigShape(t)}</button>`).join('')}</div>
  <div class="nm"><b>${EN[sel][0]}</b><b>${EN[sel][1]}</b><small>${TYPES[sel].n}</small></div>
  <div class="opt"><span>special</span><div><button data-o="s-">◀</button><b>${SKILLS.name[skillOf()]}<small style="display:block;font-size:11px;opacity:.7">${STANCE[skillOf()].tag}</small></b><button data-o="s+">▶</button></div>
  <span>player</span><div><button data-o="p-">◀</button><b>${NPLAY}</b><button data-o="p+">▶</button></div>
  <span>difficulty</span><div><button data-o="d-">◀</button><b>${DIFF}</b><button data-o="d+">▶</button></div></div>
  <button class="start">Start</button><button class="mixb">mix ›</button>`; }
selEl.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.t!==undefined){ PICKED=true; setSel(+b.dataset.t); selDraw(); return; }
  const o=b.dataset.o; if(o==='p-') NPLAY=Math.max(1,NPLAY-1); if(o==='p+') NPLAY=Math.min(8,NPLAY+1);
  if(o==='d-'||o==='d+'){ const i=DIFFS.indexOf(DIFF)+(o==='d+'?1:-1); DIFF=DIFFS[(i+3)%3]; }
  if(o==='s-'||o==='s+'){ const L=SKILLS.list[sel], i=L.indexOf(skillOf())+(o==='s+'?1:-1); setSkill(L[(i+L.length)%L.length]); }   /* MOV-001 특수기 = 기동 성향, 말별 저장 */
  if(b.classList.contains('mixb')){ mixShow(); return; }
  if(b.classList.contains('start')){ menuHide(); GAME.players=NPLAY; gameStart(); hudShow(); return; }
  selDraw(); });
// 메뉴 화면에선 카메라를 기본 자리에 고정 (처음 켰을 때와 같은 크기, 제목 아래 가운데에 지구). 게임 시작하면 다시 따라감
function menuCam(){ FOLLOW=false; if(typeof ROLL!=='undefined'){ ROLL=0; const G=player.userData.tilt; if(G){ G.rotation.z=0; G.position.y=0; } } if(typeof impShakeOff!=='undefined'){ impShakeOff.set(0,0,0); impShake=0; } camera.position.set(0,60*CAMK,30*CAMK); camera.lookAt(0,0,3); camera.updateProjectionMatrix(); }
function menuShow(which){ document.body.classList.add('menu'); menuCam(); titleEl.hidden=which!=='title'; selEl.hidden=which!=='sel'; if(which==='sel') selDraw(); }
function menuHide(){ document.body.classList.remove('menu'); FOLLOW=true; titleEl.hidden=true; selEl.hidden=true; }
const goSel=()=>{ if(!titleEl.hidden) menuShow('sel'); };
titleEl.addEventListener('click',goSel); addEventListener('keydown',goSel);

/* ── 게임 HUD ── */
const hudEl=el('div','hudG',`<div class="xp"><i></i><button id="hLv" aria-label="레벨 · 누르면 설정">0</button></div><div id="hgrid"></div>`);
const timeEl=el('div','hTime'); hudEl.hidden=timeEl.hidden=true;
function hudShow(){ hudEl.hidden=timeEl.hidden=false; hudGrid(); }
function hudHide(){ hudEl.hidden=timeEl.hidden=true; }
// 말 칸: 가운데 본체, 둘레 동그랗게 8칸 = 붙인 탄. 카드를 끌면 여기에 놓음 (ui/dragcards.js)
function hudGrid(){ const sm={}; for(const g of gameAtts()) sm[g.slot]=g.id;
  /* 동그랗게: 가운데 본체, 둘레 8칸. 맨 위 칸(▲) = 정면 = 목표원 쪽, 시계 방향으로 0~7 */
  const C=75, R=55;
  $('#hgrid').innerHTML=`<div class="front">▲</div><div class="slot main" data-s="-1" style="left:${C}px;top:${C}px">${gradShape(sel,34)}</div>`+
    [0,1,2,3,4,5,6,7].map(s=>{ const a=s*Math.PI/4, x=C+Math.sin(a)*R, y=C-Math.cos(a)*R;
      return `<div class="slot${sm[s]!==undefined?' full':''}" data-s="${s}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px">${sm[s]!==undefined?gradShape(sm[s],22):''}</div>`; }).join(''); }
// 레벨 동그라미를 누르면 설정 줄이 열림 (⤢ 전체 화면 · ↻ 다시 · ■ 끝내기 등)
$('#hLv').onclick=()=>document.body.classList.toggle('clean');
{ const tg=$('.tg'), mk=(id,t,fn)=>{ const b=document.createElement('button'); b.id=id; b.className='gonly'; b.textContent=t; b.onclick=fn; tg.prepend(b); };
  mk('hRe','↻ 다시',()=>{ gameStart(); hudShow(); document.body.classList.add('clean'); });
  mk('hFull','⤢ 전체 화면',()=>{ const d=document; try{ d.fullscreenElement?d.exitFullscreen():d.documentElement.requestFullscreen(); }catch(_){} }); }
function hudDraw(){ if(hudEl.hidden) return;
  const left=Math.max(0,GAMECFG.round-SIMT), mm=Math.floor(left/60), ss=String(Math.floor(left%60)).padStart(2,'0');
  timeEl.innerHTML=`${mm}:${ss} <small>Sec</small><div class="es">Earth ${Math.max(0,Math.round(shield))}%</div>`;
  const max=gameMaxLv(), need=xpNeed(GAME.lv+GAME.picks), pct=GAME.lv+GAME.picks>=max?100:Math.min(100,GAME.xp/need*100);
  hudEl.querySelector('.xp i').style.width=pct+'%'; $('#hLv').textContent=GAME.lv; }
// 설정 줄(◺로 펼침)에 '끝내기' · 예전 '혼자 시작'은 고르기 화면으로
{ const q=document.createElement('button'); q.id='bQuit'; q.className='gonly'; q.textContent='■ 끝내기'; $('.tg').prepend(q); q.onclick=()=>{ if(GAME.cleared){ gameQuit(); return; } if(GAME.on&&!GAME.over) gameEnd(false,'그만뒀어요'); }; }   /* 클리어 뒤엔 바로 나가기 */
{ const g=$('#bGame'); if(g){ const n=g.cloneNode(true); n.textContent='▶ 고르기 화면'; g.replaceWith(n); n.onclick=()=>{ if(GAME.on) gameQuit(); else menuShow('sel'); }; } }
menuShow('title');

/* 게임 중 볼륨: ♪ 누르면 배경음·효과음 밀대 두 개 (저장됨) */
{ if(/TEST/.test(document.title))PHYSFX.theme='saeng';  /* First-pass test palette; respect a saved manual choice. */
  try{ const v=JSON.parse(localStorage.getItem('uju_vol')||'null'); if(v){ if(['original','gugak','saeng','rock','classic','retro'].includes(v.theme))PHYSFX.theme=v.theme==="gugak"?"saeng":v.theme; if(v.m!=null) SFXCFG.musicVol=v.m; if(v.s!=null) SFXCFG.vol=v.s; if(v.a!=null) SFXCFG.ambVol=v.a; } }catch(e){}
  const b=document.createElement('button'); b.id='bVol'; b.textContent='♪'; b.setAttribute('aria-label','볼륨'); document.body.appendChild(b);
  const p=document.createElement('div'); p.id='volP'; p.hidden=true;
  p.innerHTML=`<label>전투 음색<select id="vTheme" style="background:#182537;color:white;border-radius:6px;padding:6px"><option value="original">기존 초능력</option><option value="saeng">국악 · 생황</option><option value="rock">록</option><option value="classic">클래식</option><option value="retro">레트로</option></select></label><label>음악<input type="range" id="vM" min="0" max="1.2" step=".05"></label><label>앰비언트<input type="range" id="vA" min="0" max="2" step=".05"></label><label>효과음<input type="range" id="vS" min="0" max="1.4" step=".05"></label>`;
  document.body.appendChild(p); const vm=p.querySelector('#vM'), vs=p.querySelector('#vS'), va=p.querySelector('#vA'); va.value=SFXCFG.ambVol; vm.value=SFXCFG.musicVol; vs.value=SFXCFG.vol;
  const save=()=>{ try{ localStorage.setItem('uju_vol',JSON.stringify({theme:PHYSFX.theme,m:SFXCFG.musicVol,s:SFXCFG.vol,a:SFXCFG.ambVol})); }catch(e){} };
  const vt=p.querySelector('#vTheme');vt.value=PHYSFX.theme||'original';
  vt.addEventListener('change',()=>{PHYSFX.theme=vt.value;save()});
  vm.addEventListener('input',()=>{ MUSIC.setVol(+vm.value); save(); }); vs.addEventListener('input',()=>{ MUSIC.setEffects(+vs.value); save(); }); va.addEventListener('input',()=>{ MUSIC.setAmb(+va.value); save(); });
  for(const el of [b,p]){ ['pointerdown','touchstart'].forEach(n=>el.addEventListener(n,e=>e.stopPropagation(),{passive:true})); }
  b.addEventListener('click',e=>{ e.stopPropagation(); p.hidden=!p.hidden; }); }

/* 하늬: 지금 돌고 있는 회오리 개수 (오른쪽 위 ♪ 아래) */
{ const c=document.createElement('div'); c.id='hvCnt'; c.hidden=true; document.body.appendChild(c);
  (function t(){ requestAnimationFrame(t); const on=document.body.classList.contains('game')&&sel===3&&typeof HVX!=='undefined'&&HVX.length>0; c.hidden=!on; if(on){ const s='회오리 '+HVX.length; if(c.textContent!==s) c.textContent=s; } })(); }
