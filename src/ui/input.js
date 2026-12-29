let PITCH=0;   /* 12-27: 정지 사격 숙임 각 */
// 조작: 목표원, 반쪽 손잡이, 레버, 말 이동, 조준 보정
// 배치 규칙은 AGENTS.md
// 입력
const ray=new THREE.Raycaster(), plane=new THREE.Plane(UP,-1.2), aim=new THREE.Vector3(), ndc=new THREE.Vector2();
let firing=false, cd=0, autoT=0, autoN=0;
const cv=renderer.domElement;
function setAim(e){ const r=cv.getBoundingClientRect(); ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1); ray.setFromCamera(ndc,camera); ray.ray.intersectPlane(plane,aim); }
// ── 목표원 조작 ──
// 손가락 위쪽(조금 떨어진 곳)에 큰 원(목표원)이 생기고, 말은 줄에 끌리듯 목표원을 따라감. 원 안에 들어오면 멈춤.
// 큰 원 안의 조준원에 운석이 들어오면 자동 사격. 십자키: 레버: ▲부스터 ◀▶옆걸음 ▼뒤로 가며 사격 · 조준원에 운석이 들어오면 멈춰서 쏨
const PLKICK=new THREE.Vector3();   /* 특수 운석에 부딪혀 튕기는 속도 (game.js gameHit, PLBUMP) */
const PL=new THREE.Vector3(0,0,15); let pHead=-Math.PI/2, pSpd=0, ROLL=0, ROLLH=-Math.PI/2;   /* ROLL 선회 기울기(rad), ROLLH 지난 프레임 진행 방향 */   // 말 위치(x,z)·진행 방향·속도
let TGT=null, tPid=null, tOff={x:0,y:0}, tScr=null, touching=false;  // 목표원(월드), 잡은 손가락, 손가락→원 거리
let BUFF=0; const bufK=(k,b=BUFF)=>1+(BOOSTBUF[k]-1)*b, BPOST={arm:false,t:0};
// 버프 한 걸음 (내 말·AI 공통). st = {arm, t} 상태
function buffStep(b,boost,st,t,dt){ if(!BOOSTPOST.types.includes(t)) return boost?Math.min(1,b+dt*BOOSTBUF.up):Math.max(0,b-dt*BOOSTBUF.down);
  if(boost){ st.arm=true; st.t=0; return Math.max(0,b-dt*BOOSTBUF.down); } if(st.arm){ st.arm=false; st.t=BOOSTPOST.hold; }
  if(st.t>0){ st.t-=dt; return Math.min(1,b+dt*BOOSTBUF.up); } return Math.max(0,b-dt*BOOSTBUF.down); }
let SPIN=0, SPINV=0, AIMOFF=0, SPINACC=0, SPINRET=false;   /* 제자리 회전: 레버 왼쪽·오른쪽으로 몸을 돌림 (옆걸음 대신). SPINV = 도는 속도, AIMOFF = 목표원 쪽에서 몸이 돌아간 각도 (레버 놓아도 남음 → 옆을 보고 쏘며 목표원으로 = 측면 이동 사격. 레버 아래로 톡 = 다시 정면) */
let SIDEB=false, SIDEEX=false;   /* MOV-002 뒤·옆 부스터 켜짐 / 연료 바닥 잠금 */
let backKey=false, LOCK=null, SHOTM=null, fuel=1, exhausted=false, boostKey=false, strafe=0, fireHeld=false, fireT=0, danger=0, FOLLOW=true;
// 잡은 반쪽: 0=파랑, 1=빨강. heldAng=잡은 반쪽 가운데 방향(화면 각도). 손을 떼도 목표원은 LINGER초 남아 있다가 사라짐
// WPN-006, 여울·시아·윤슬·우리 전용. 누른 한 세션에서 일반→탄으로 자동 전환하지 않는다.
const BOOST4={type:-1,source:'none',active:false,fraction:0};
function boost4Release(){ BOOST4.source='none'; BOOST4.active=false; BOOST4.fraction=0; }
function boost4Step(dt){
  if(BOOST4.type!==sel){ boost4Release(); BOOST4.type=sel; exhausted=false; }
  BOOST4.active=false; BOOST4.fraction=0;
  if(!boostKey){ boost4Release(); fuel=Math.min(1,fuel+dt*CTRL.boostRegen); exhausted=false; return false; }
  if(!TGT||dt<=0) return false;
  if(BOOST4.source==='none') BOOST4.source=BT.p>1e-9?'reserve':'normal';
  // 탄 바닥에서 다음 프레임부터 일반 연료로. 역방향은 오직 입력을 떼고 다시 누를 때만 가능.
  if(BOOST4.source==='reserve'&&BT.p<=1e-9){ BT.p=0; BOOST4.source='normal'; }
  if(BOOST4.source==='reserve'){
    const demand=btMax()*WPNMANUAL.reserveDrain*dt, used=Math.min(BT.p,demand);
    BT.p=Math.max(0,BT.p-used);
    if(used>0){ cycleDeposit(used); BOOST4.active=true; BOOST4.fraction=used/demand; exhausted=false; }
  }else if(BOOST4.source==='normal'&&fuel>0){
    const used=Math.min(fuel,dt*CTRL.boostDrain);
    fuel=Math.max(0,fuel-used);
    BT.p=Math.min(btMax(),BT.p+btMax()/BTCFG.fillT*(used/CTRL.boostDrain));
    BOOST4.active=used>0; BOOST4.fraction=used/(dt*CTRL.boostDrain); exhausted=fuel<=0;
  }else exhausted=true; // held normal source cannot consume newly refilled reserve
  return BOOST4.active;
}
let restAng=null, held=null, heldAng=Math.PI/2, fv={x:0,y:0}, lastF=null, relT=0, lastShotT=-9; const LINGER=CTRL.linger;
const gripPx=()=>Math.max(CTRL.gripMin,Math.min(CTRL.gripMax,innerWidth*CTRL.gripW));
function screenToWorld(x,y,out){ const r=cv.getBoundingClientRect(); ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1); ray.setFromCamera(ndc,camera); return ray.ray.intersectPlane(plane,out||new THREE.Vector3()); }
const _pv=new THREE.Vector3(); let _cvR=null, _cvT=0; const cvRect=()=>{ const t=performance.now(); if(!_cvR||t-_cvT>250){ _cvR=cv.getBoundingClientRect(); _cvT=t; } return _cvR; };   /* 캔버스 자리는 0.25초마다만 다시 잼 */
function toScreen(x,z,y=1.2){ _pv.set(x,y,z).project(camera); const r=cvRect(); return {x:r.left+(_pv.x+1)/2*r.width,y:r.top+(1-_pv.y)/2*r.height}; }   /* 3D 캔버스 실제 크기 기준 (폰에서 창 크기와 달라 줄·레이더가 어긋나던 것) */
function placeTarget(e){ const x=e.clientX+tOff.x, y=e.clientY+tOff.y; /* 화면 밖으로 나가도 막지 않음: 가장자리 운석도 조준원으로 노릴 수 있게 */ tScr={x,y}; TGT=screenToWorld(x,y,TGT||new THREE.Vector3()); }
// 잡기: 화면 왼쪽을 누르면 파랑, 오른쪽이면 빨강을 잡음 (이미 있는 원을 다시 잡으면 손가락이 있는 반쪽).
// 원 위치: 손가락에서 대각선 45° 위. 빨강(오른손)이면 왼쪽 위, 파랑(왼손)이면 오른쪽 위. 화면 어디를 눌러도 같음
function bandOffset(e,h){ const o=Math.max(CTRL.offMin,Math.min(innerWidth,innerHeight)*CTRL.offK)*Math.SQRT1_2; if(e.pointerType==='mouse') return {x:0,y:0}; return {x:h===1?-o:o,y:-o-(CTRL.offUp||0)}; }   /* 12-29 09:00 디렉터: 손가락이 UI 가림 → 목표원을 offUp만큼 더 위에 */
const ACTIVE=new Set();
// iOS: 길게 누르면 글자 선택 메뉴(복사하기·찾아보기)가 떠서 터치를 빼앗음 → 화면과 십자키에서는 막음
for(const el of [cv,document.getElementById('pad')]){ el.addEventListener('touchstart',e=>e.preventDefault(),{passive:false}); el.addEventListener('touchmove',e=>e.preventDefault(),{passive:false}); el.addEventListener('contextmenu',e=>e.preventDefault()); }
addEventListener('selectstart',e=>{ if(!e.target.closest||!e.target.closest('#stressP')) e.preventDefault(); });
// 처음 화면을 누르면 전투 화면으로 (위 설정·탄 선택·설명 접음). ⚙ 누르면 다시 펼쳐서 탄도 거기서 고름
$('#bClean').addEventListener('click',()=>document.body.classList.remove('clean'));
function gDown(e){ if(!STRESS) document.body.classList.add('clean'); if(tPid!==null && ACTIVE.has(tPid) && e.pointerType!=='mouse') return; if(e.preventDefault) e.preventDefault(); ACTIVE.add(e.pointerId); tPid=e.pointerId; restAng=null; touching=true; lastInput=performance.now();
  const near=tScr&&TGT&&Math.hypot(e.clientX-tScr.x,e.clientY-tScr.y)<gripPx()+18;
  if(near){ tOff={x:tScr.x-e.clientX,y:tScr.y-e.clientY}; const a=Math.atan2(e.clientY-tScr.y,e.clientX-tScr.x), blueC=held===1?heldAng+Math.PI:heldAng; held=Math.cos(a-blueC)>=0?0:1; heldAng=held===0?blueC:blueC+Math.PI; }
  else { held=e.clientX<innerWidth/2?0:1; tOff=bandOffset(e,held); heldAng=Math.PI/2; }
  pad.className=held===1?'left':'right'; document.body.classList.toggle('lh',held===0);   // 빨강(오른손)이면 십자키 왼쪽, 파랑(왼손)이면 오른쪽
  lastF={x:e.clientX,y:e.clientY,t:performance.now()}; fv={x:0,y:0}; relT=0;
  placeTarget(e); if(e.pointerType==='mouse'){ try{cv.setPointerCapture(e.pointerId);}catch(_){} } }
function gMove(e){ if(e.pointerId===tPid || (e.pointerType==='mouse'&&e.buttons)){ const n=performance.now(); if(lastF){ const dt=Math.max(.008,(n-lastF.t)/1000), a=.25; fv.x+=((e.clientX-lastF.x)/dt-fv.x)*a; fv.y+=((e.clientY-lastF.y)/dt-fv.y)*a; } const pf=lastF; lastF={x:e.clientX,y:e.clientY,t:n}; lastInput=n; if(CAMMODE==='orig') return;
  // 손가락이 움직인 만큼만 목표원을 옮김 (지금 카메라 기준 두 점의 차이). 절대 위치로 다시 놓으면 카메라가 앞을 비추며 움직인 만큼 원이 더 밀려나서 말이 원을 '드리블'하게 됨
  if(pf&&TGT){ const w0=screenToWorld(pf.x+tOff.x,pf.y+tOff.y,new THREE.Vector3()), w1=screenToWorld(e.clientX+tOff.x,e.clientY+tOff.y,new THREE.Vector3()); if(w0&&w1){ TGT.x+=w1.x-w0.x; TGT.z+=w1.z-w0.z; } } else placeTarget(e); } }
function gUp(e){ ACTIVE.delete(e.pointerId); if(e.pointerId===tPid){ tPid=null; touching=false; relT=performance.now(); } }
// 마우스·펜은 포인터 이벤트로, 손가락은 터치 이벤트로 받음.
// 아이폰(특히 앱 안 미리보기)에서는 손가락을 끌면 앱이 화면 스크롤로 가져가며 포인터 이벤트를 끊어버려서 원이 안 따라옴. 터치 이벤트는 막아두면 끝까지 옴
cv.addEventListener('pointerdown',e=>{ if(e.pointerType!=='touch') gDown(e); });
cv.addEventListener('pointermove',e=>{ if(e.pointerType!=='touch') gMove(e); });
['pointerup','pointercancel'].forEach(n=>cv.addEventListener(n,e=>{ if(e.pointerType!=='touch') gUp(e); }));
// 먹통 방지: 아이폰에서 앱이 제스처를 가로채면 손 뗀 신호(touchend)가 안 오는 때가 있음
// → 새 터치가 올 때마다 화면에 실제로 닿아 있는 손가락(e.touches)과 맞춰서, 사라진 손가락은 뗀 걸로 처리
function syncTouches(e){ const live=new Set([...e.touches].map(t=>'t'+t.identifier));
  for(const id of [...ACTIVE]) if(String(id).startsWith('t')&&!live.has(id)) gUp({pointerId:id});
  if(lvPid!==null&&String(lvPid).startsWith('t')&&!live.has(lvPid)) lvUpF({pointerId:lvPid}); }
// 앱을 내렸다 올리거나 화면이 가려지면 입력 상태를 전부 초기화
function resetInput(){ ACTIVE.clear(); if(tPid!==null){ tPid=null; touching=false; relT=performance.now(); } if(lvPid!==null) lvUpF({pointerId:lvPid}); boostKey=false; if(cycleStrike()) boost4Release(); strafe=0; backKey=false; }
addEventListener('blur',resetInput); document.addEventListener('visibilitychange',()=>{ if(document.hidden) resetInput(); });
cv.addEventListener('touchstart',e=>{ e.preventDefault(); syncTouches(e); for(const t of e.changedTouches) gDown(T2P(t)); },{passive:false});
cv.addEventListener('touchmove',e=>{ e.preventDefault(); for(const t of e.changedTouches) gMove(T2P(t)); },{passive:false});
['touchend','touchcancel'].forEach(n=>cv.addEventListener(n,e=>{ e.preventDefault(); for(const t of e.changedTouches) gUp(T2P(t)); },{passive:false}));
// 십자키
// 레버: 손잡이를 밀어서 위 = 부스터, 왼쪽·오른쪽 = 제자리 좌·우 회전 (CTRL.spin, 예전 옆걸음), 아래 = 제자리 사격 (아래로 톡 튕기면 가벼운 탄 한 발). 대각선은 둘 다
const T2P=t=>({clientX:t.clientX,clientY:t.clientY,pointerId:'t'+t.identifier,pointerType:'touch'});
const pad=$('#pad'), knob=$('#knob'); let lvPid=null, lvDown=false;
/* 휠 그림: 위 빨강 = 엑셀(부스터), 아래 파랑 = 후진, 양옆 회색 = 손잡이 (잡고 돌림). 가운데 레버는 그대로 */
const WHG=(()=>{ const D=Math.PI/180, f=v=>v.toFixed(1), P=(r,a)=>f(r*Math.cos(a*D))+' '+f(r*Math.sin(a*D));
  const arc=(r,a0,a1)=>`M ${P(r,a0)} A ${r} ${r} 0 0 1 ${P(r,a1)}`;
  /* 손잡이 (오른쪽 기준, 왼쪽은 좌우 뒤집음): 위로 뾰족한 화살촉 → 바깥으로 휜 띠 → 아래쪽 갈고리 → 안쪽 끝. 안에는 세로 물결선 (가운데로 갈수록 짧게) */
  /* 손잡이: 레이싱 핸들 — 바깥 테(가는 호 2줄 + 안쪽 흐린 1줄)와 안쪽으로 꺾여 들어오는 살 2개(위·아래, 두 줄) */
  const hand=m=>{ const A=a=>m>0?a:180-a, sw=m>0?1:0, X=x=>f(x*m);
    const rim=(r)=>`M ${P(r,A(-HAND.ang))} A ${r} ${r} 0 0 ${sw} ${P(r,A(HAND.ang))}`, R0=HAND.r;   /* 12-25 23:23 디렉터: 핸들 위아래 폭 줄이고 레버에서 더 떨어뜨림 */
    const spoke=(sy,o)=>{ const y=v=>f(v*sy); return `M ${X(R0-2-o)} ${y(-13+o*.3)} L ${X(R0-16-o)} ${y(-13+o*.3)} L ${X(R0-22-o*.6)} ${y(-5+o*.4)} L ${X(R0-34)} ${y(-4+o*.5)}`; };
    return `<path class="hd" d="${rim(R0)} ${rim(R0+4)} ${spoke(1,0)} ${spoke(-1,0)}"/><path class="hl" d="${rim(R0-4)} ${spoke(1,3)} ${spoke(-1,3)}"/>`; };
  const tri=(a0,a1)=>[80,84,88].map(r=>arc(r,a0,a1)).join(' ');
  const g=`<svg class="whsvg" viewBox="-100 -100 200 200"><g class="whg">
    <path class="ac" d="${tri(-126,-54)} M -7 -88 Q -1 -89 0 -99 Q 1 -89 7 -88"/>
    ${hand(1)}${hand(-1)}
    <path class="rv" d="${[80,84,88].map(r=>`M ${P(r,124)} A ${r} ${r} 0 0 0 ${P(r,56)}`).join(' ')} M -2.5 90 L -2.5 70 Q -2.5 60 -10 47 M 2.5 90 L 2.5 70 Q 2.5 60 10 47 M -7.5 82 L -7.5 70 Q -7.5 63 -16 51 M 7.5 82 L 7.5 70 Q 7.5 63 16 51"/>
  </g></svg>`;
  pad.insertAdjacentHTML('afterbegin','<div class="padHit"></div>'+g); return pad.querySelector('.whg'); })();
function lever(x,y){ const r=Math.hypot(x,y), m=Math.min(1,r); const nx=r?x/r*m:0, ny=r?y/r*m:0; knob.style.transform=`translate(${nx*44}px,${ny*44}px)`;
  /* 위 = 부스터, 아래 = 사격 모드 (쏘는 운석에서 거리 벌리기), 옆 = 옆걸음 (어느 모드든) */
  boostKey=ny<-.38; if(!boostKey&&cycleStrike()) boost4Release(); strafe=nx<-.38?-1:nx>.38?1:0;   /* 대각선 = 엑셀+옆걸음 동시 (범위 조금 넓힘) */ const down=ny>.45; backKey=down; lvDown=down;
  pad.querySelector('.u').classList.toggle('on',boostKey); pad.querySelector('.d').classList.toggle('on',down); pad.querySelector('.l').classList.toggle('on',strafe<0); pad.querySelector('.r').classList.toggle('on',strafe>0); }
function leverAt(e){ const r=pad.getBoundingClientRect(); lever((e.clientX-(r.left+r.width/2))/50,(e.clientY-(r.top+r.height/2))/50); }
/* 스티어링 휠: 레버 양옆 손잡이를 잡으면 휠 모드 (잡은 손가락이 패드 중심 둘레로 돈 각도만큼 휠·말이 돎). 놓으면 휠이 원래대로 풀리고 말도 정면으로 */
const WHEEL={on:false,a:0,last:0,r0:0,side:1,mv:0};   /* r0 잡은 반지름, side 오른손잡이(+1)/왼손잡이(-1) 손잡이, mv 옆걸음 세기 -1~1 */
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
function padXY(e){ const r=pad.getBoundingClientRect(); return [e.clientX-(r.left+r.width/2), e.clientY-(r.top+r.height/2), r.width/2]; }
/* 잡은 곳: 양옆 손잡이 = 'spin' (몸이 휠 따라 돌고 사격도 몸 방향 → 제자리 휠윈드), 위 빨강·아래 파랑 = 'aim' (몸만 휠 방향, 사격은 목표원). 가운데 = 레버 */
function onHandle(e){ if(!CTRL.wheel) return false; const [x,y,R]=padXY(e), r=Math.hypot(x,y); if(r>R*1.6) return false;
  if(Math.abs(x)>R*HAND.hitX&&Math.abs(y)<R*HAND.hitY&&r<R*1.6) return 'spin';   /* 12-25: 잡는 범위도 줄임 (레버 잡으려다 핸들 잡히던 것) */   /* 손잡이 잡는 범위 넓힘 (테 바깥까지) */ if(r>R*.58&&CTRL.wheelAim) return 'aim'; return false; }
function lvDownF(e){ lvPid=e.pointerId; pad.classList.add('held'); lastInput=performance.now();
  const hm=onHandle(e); if(hm){ const [x,y]=padXY(e); WHEEL.on=true; WHEEL.aim=hm==='aim'; pad.classList.toggle('wa',WHEEL.aim); WHEEL.base=WHEEL.aim&&CTRL.wheelWorld?(TGT?Math.atan2(-(TGT.x-PL.x),-(TGT.z-PL.z)):player.rotation.y)+AIMOFF:null; if(WHEEL.base!=null&&CTRL.wheelSteer) WHEEL.a=0;   /* 빨강·파랑: 자동차 핸들 (휠 각도 = 몸 기준 꺾는 정도 → 계속 돎) */ if(WHEEL.aim&&CTRL.wheelGo){ WHEEL.go=y<0?1:-1; pad.classList.toggle('wu',y<0); pad.classList.toggle('wd',y>=0); }   /* 빨강 잡으면 앞으로(엑셀), 파랑 잡으면 뒤로 — 잡은 채 돌리면 몸 방향도 */ WHEEL.last=Math.atan2(y,x); WHEEL.r0=Math.hypot(x,y); WHEEL.side=Math.cos(WHEEL.last-WHEEL.a)>=0?1:-1; WHEEL.mv=0; pad.classList.add('wh'); return; }
  leverAt(e); }
function lvMoveF(e){ if(e.pointerId===lvPid){ lastInput=performance.now(); if(WHEEL.on){ const [x,y]=padXY(e), an=Math.atan2(y,x), dr=Math.hypot(x,y)-WHEEL.r0, dz=CTRL.wheelDead; WHEEL.a+=wrapA(an-WHEEL.last); WHEEL.last=an;
    WHEEL.mv=Math.abs(dr)>dz?WHEEL.side*Math.sign(dr)*Math.min(1,(Math.abs(dr)-dz)/CTRL.wheelPull):0; return; }   /* 손잡이를 바깥으로 당기면 그 손잡이 쪽, 안으로 밀면 반대쪽으로 옆걸음 (휠 기준 = 몸 기준 옆) */ leverAt(e); } }
function lvUpF(e){ if(e.pointerId!==lvPid) return; lvPid=null; pad.classList.remove('held','wh'); if(WHEEL.on){ WHEEL.on=false; WHEEL.mv=0; if(WHEEL.base!=null){ WHEEL.a=-AIMOFF/CTRL.wheelK; WHEEL.base=null; }   /* 놓으면 지금 목표원 기준 각도로 바꿔서 정면 복귀 */ if(WHEEL.go){ WHEEL.go=0; boostKey=false; if(cycleStrike()) boost4Release(); backKey=false; pad.classList.remove('wu','wd'); } WHEEL.a=wrapA(WHEEL.a); return; } lever(0,0); }
pad.addEventListener('pointerdown',e=>{ if(e.pointerType==='touch') return; e.preventDefault(); e.stopPropagation(); try{pad.setPointerCapture(e.pointerId);}catch(_){} lvDownF(e); });
pad.addEventListener('pointermove',e=>{ if(e.pointerType!=='touch') lvMoveF(e); });
['pointerup','pointercancel'].forEach(n=>pad.addEventListener(n,e=>{ if(e.pointerType!=='touch') lvUpF(e); }));
pad.addEventListener('touchstart',e=>{ e.preventDefault(); e.stopPropagation(); syncTouches(e); if(lvPid===null) lvDownF(T2P(e.changedTouches[0])); },{passive:false});
pad.addEventListener('touchmove',e=>{ e.preventDefault(); for(const t of e.changedTouches) lvMoveF(T2P(t)); },{passive:false});
['touchend','touchcancel'].forEach(n=>pad.addEventListener(n,e=>{ e.preventDefault(); for(const t of e.changedTouches) lvUpF(T2P(t)); },{passive:false}));
let lightShot=false;
// 키보드: 방향키 또는 WASD (e.code 로 봐서 한글 입력 상태여도 됨). ↑/W 부스터 · ←→/AD 옆걸음 · ↓/S 뒤로
const KEYMAP={ArrowUp:'u',KeyW:'u',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowDown:'d',KeyS:'d'};
addEventListener('keydown',e=>{ if(e.repeat) return; const k=KEYMAP[e.code]||KEYMAP[e.key]; if(k==='u') boostKey=true; if(k==='l') strafe=-1; if(k==='r') strafe=1; if(k==='d') backKey=true; });
addEventListener('keyup',e=>{ const k=KEYMAP[e.code]||KEYMAP[e.key]; if(k==='u'){boostKey=false; if(cycleStrike()) boost4Release();} if(k==='l'&&strafe<0) strafe=0; if(k==='r'&&strafe>0) strafe=0; if(k==='d') backKey=false; });
const rangeOfMain=()=>Math.min(RG_CAP*moOf().rg,TYPES[sel].rg*Math.pow(MAINVOL/BASE_V[sel],RG_EXP)*RATER(sel)*moOf().rg);   /* 공속 비율 √ */   /* MOV-001: 느린 성향 사거리 + */
function aimPoint(){ if(!TGT) return null; const dx=TGT.x-PL.x, dz=TGT.z-PL.z, d=Math.hypot(dx,dz), mx=rangeOfMain(); return d<=mx?{x:TGT.x,z:TGT.z}:{x:PL.x+dx*mx/d,z:PL.z+dz*mx/d}; }
const scrS=()=>Math.min(innerWidth,innerHeight)/370*.84;   // 원작 화면 배율
const aimR=()=>AIM_O[sel]*scrS()*pxWorld();               // 조준원 반경(월드)
const gripR=()=>gripPx()*pxWorld();
// 조준 보정: 운석이 움직이는 만큼 앞을 노림 (탄이 날아가는 시간 동안 운석이 갈 자리, 4번 다시 계산)
function lead(m){ const sp=TYPES[sel].sp*(sel===2?clf(2,MAINVOL):1), vx=m.v.x+m.kick.x, vz=m.v.z+m.kick.z; let t=Math.hypot(m.p.x-PL.x,m.p.z-PL.z)/sp, x=m.p.x, z=m.p.z;
  for(let i=0;i<CTRL.leadIter;i++){ x=m.p.x+vx*t; z=m.p.z+vz*t; t=Math.hypot(x-PL.x,z-PL.z)/sp; } return {x,z}; }
// 한 프레임 이동: 멀면 최대 속도, 가까울수록 느려지고 원 안이면 정지. 방향은 선회력만큼만 꺾여서 급커브 때 줄이 휨
function movePlayer(dt){ if(GAME.dead) return;   /* HP-001: 쓰러진 동안 못 움직임 */
  if(TGT && !touching && relT && performance.now()-relT>LINGER*1000){ TGT=null; tScr=null; relT=0; }
  { const show=!!TGT||lvPid!==null; if(show!==document.body.classList.contains('tgt')) document.body.classList.toggle('tgt',show); }   /* 레버는 목표원이 있을 때만 보임 (목표원 없이 레버만 만지면 안 움직여서 헷갈렸음) */   // 손 뗀 뒤 잠시 남았다가 사라짐
  /* 휠 빨강·파랑: 목표원 말고 몸 정면 기준으로 앞·뒤. 사격은 목표원 (aim 모드) */
  const wGo=WHEEL.on&&WHEEL.go&&TGT?WHEEL.go:0, wD=TGT?Math.hypot(TGT.x-PL.x,TGT.z-PL.z):0;
  if(wGo) boostKey=true;   /* 빨강·파랑 = 부스터 (빨강 몸 정면으로, 파랑 몸 뒤로) */
  const wF=[-Math.sin(player.rotation.y),-Math.cos(player.rotation.y)];   /* 몸 정면 (x,z) */
  let boosting;
  if(cycleStrike()) boosting=boost4Step(dt);
  else{
    BOOST4.type=-1; boost4Release();
    boosting=boostKey && !exhausted && fuel>0 && !!TGT;
    if(boosting){ fuel=Math.max(0,fuel-dt*CTRL.boostDrain); if(fuel===0) exhausted=true; } else if(!boostKey){ fuel=Math.min(1,fuel+dt*CTRL.boostRegen); exhausted=false; }
  }
  /* MOV-002 뒤·옆 부스터: ▲ 부스터가 아닐 때 ▼·◀▶ 누르면 연료 써서 재장전+이동 속도만 (특수기 BOOSTVIS 는 안 켬). 연료 바닥나면 손 뗄 때까지 꺼짐 */
  const sideWant=!!CTRL.sideBoost&&!boosting&&!boostKey&&!wGo&&!!TGT&&!backKey&&!!strafe;   /* 디렉터 12-23: ▼(사격 모드)는 부스터 안 켬, ◀▶ 옆걸음만 */
  /* ▼ 사격 모드: 부스터 게이지가 CTRL.backRegen 배 빨리 참 (▲ 부스터로 탄 게이지 채우고 ↔ ▼ 사격 모드로 부스터 게이지 채우고) */
  if(backKey&&!boostKey&&!wGo) fuel=Math.min(1,fuel+dt*CTRL.boostRegen*(CTRL.backRegen-1));
  if(!sideWant) SIDEEX=false; else if(fuel<=0) SIDEEX=true;
  SIDEB=sideWant&&!SIDEEX&&fuel>0;
  if(SIDEB) fuel=Math.max(0,fuel-dt*(CTRL.boostDrain+CTRL.boostRegen));   /* 위에서 더해진 회복분까지 빼서 ▲ 부스터와 같은 속도로 닳음 */
  BOOSTVIS=boosting&&pSpd>2; if(PERF.coreSix) SFXPHYS.boostChange(!!boosting,!!SIDEB);
  const boostFraction=cycleStrike()?BOOST4.fraction:(boosting?1:0);
  if(cycleStrike()&&boosting&&boostFraction<1){ BUFF=buffStep(BUFF,true,BPOST,sel,dt*boostFraction); BUFF=buffStep(BUFF,false,BPOST,sel,dt*(1-boostFraction)); }
  else BUFF=buffStep(BUFF,boosting,BPOST,sel,dt);
  if(SIDEB) BUFF=Math.min(1,BUFF+dt*(BOOSTBUF.up+BOOSTBUF.down));   /* 뒤·옆 부스터: 재장전 버프 바로 (도착형도 기다리지 않음) */
  const mo=moOf(), BM=CTRL.boostMax-(mo.s-1)/9*CTRL.boostSpan, TOP=(CTRL.speedBase+mo.s*CTRL.speedPer)*CTRL.unit, stop=Math.min(STOP_PX,gripPx()*.5)*pxWorld();   // 원작: 목표원 중심에서 화면 약 64px(원작 월드 72) 떨어진 곳에서 멈춤. 바짝 붙지 않고 조준원 바깥쯤에 섬
  let req=0, want=pHead;
  if(TGT){ const dx=TGT.x-PL.x, dz=TGT.z-PL.z, d=Math.hypot(dx,dz); if(d>.5) want=Math.atan2(dz,dx); req=boosting?(cycleStrike()?TOP*(1+(BM-1)*boostFraction):TOP*BM):(d<stop?0:Math.min(TOP,(d-stop)*TOP/Math.max(.5,gripR()-stop)));   /* 큰 원 테두리에서 최고속 (예전 ×1.5 는 큰 원 밖 한참 가야 최고속) */
    /* 부스터 돌진: 목표원 가까이에서 부스터면 되돌아서지 않고 앞으로 */
    if(boosting && d<stop*CTRL.boostThru) want=aroundEarth(pHead,CTRL.maxR*2);
    else want=aroundEarth(want,d); }   // 부스터 배율: 느린 탄일수록 큼 (1.5~2배)
  // 조준원(작은 원)에 운석이 들어오면 멈춰서 쏨. 큰 원 안 운석은 움직이면서 쏨
  // 멈춤은 (1) 그 운석이 사거리 안이고 (2) 목표원을 빠르게 끌고 있지 않을 때만. 끌면 언제든 빠져나갈 수 있게
  LOCK=null; const dragging=touching&&Math.hypot(fv.x,fv.y)>220;
  if(TGT && !dragging){ let bd=aimR(); const rg=rangeOfMain(); for(const m of M){ if(m.dead) continue; const d=Math.hypot(m.p.x-TGT.x,m.p.z-TGT.z)-m.r*.5; if(d<bd && Math.hypot(m.p.x-PL.x,m.p.z-PL.z)<=rg+m.r){ bd=d; LOCK=m; } } }
  /* 이동 모드(기본): 조준원에 운석이 있어도 안 멈추고 목표원으로 가며 쏨. 사격 모드(▼)면 앞으로는 안 감 */
  if(backKey && !boosting) req=0;
  let bRev=0; if(CTRL.backRev&&backKey&&!boosting&&TGT){ const d=Math.hypot(TGT.x-PL.x,TGT.z-PL.z); const px=d/pxWorld(); bRev=Math.max(0,Math.min(1,(CTRL.backFar-px)/(CTRL.backFar-CTRL.backNear))); }
  if(wGo){ req=(boosting?(cycleStrike()?TOP*(1+(BM-1)*boostFraction):TOP*BM):TOP)*(wGo<0?CTRL.goBack:1); want=aroundEarth(Math.atan2(wF[1]*wGo,wF[0]*wGo),CTRL.maxR*2); }   /* 휠 파랑: 몸 정면 반대쪽으로 일반 속도 × goBack 후진 */
  if(wGo) pHead=want;   /* 휠로 갈 땐 몸 방향 그대로 바로 (선회 지연 없음) */
  let dA=Math.atan2(Math.sin(want-pHead),Math.cos(want-pHead)); const turn=(CTRL.turnBase+mo.t*CTRL.turnPer)*dt; /* 선회: 탄마다 다름. 남은 각도에 비례해서 부드럽게 (최대 선회력까지) → 지구 둘레에서 좌우로 떨지 않음 */ pHead+=Math.max(-turn,Math.min(turn,dA*Math.min(1,dt*CTRL.turnSmooth)));
  const step=(req>pSpd?(CTRL.accelBase+mo.a*CTRL.accelPer)*CTRL.unit:CTRL.decel)*dt*(1+boostFraction); /* 가속: 탄마다 다름, 감속은 공통 */ pSpd+=Math.max(-step,Math.min(step,req-pSpd)); if(req===0&&TGT&&!boosting&&Math.hypot(TGT.x-PL.x,TGT.z-PL.z)<stop) pSpd=0;   // 원작 가속·감속, 작은 원 안이면 바로 멈춤
  PL.x+=Math.cos(pHead)*pSpd*dt; PL.z+=Math.sin(pHead)*pSpd*dt;
  if(PLKICK.lengthSq()>.01){ let [kx,kz]=slideEarth(PLKICK.x,PLKICK.z); PL.x+=kx*dt; PL.z+=kz*dt; PLKICK.multiplyScalar(Math.exp(-PLBUMP.decay*dt)); } else PLKICK.set(0,0,0);   /* 튕김 (지구 안으로는 안 들어감) */
  /* ▼ 사격 모드: 큰 원 안에서 쏘는 운석이 사거리×keep 보다 가까우면 그 운석 반대쪽으로 물러나며 쏨 (거리 두기)
     쏠 운석이 없으면 제자리에서 조준원 쪽으로 쏨 */
  if(bRev>0){ const d=Math.hypot(TGT.x-PL.x,TGT.z-PL.z)||1; let [bx,bz]=slideEarth((PL.x-TGT.x)/d,(PL.z-TGT.z)/d); const v=TOP*CTRL.backMax*bRev*(SIDEB?BM:1); PL.x+=bx*v*dt; PL.z+=bz*v*dt; }   /* 후진 (목표원 반대쪽). 대각선이면 옆걸음이랑 같이 */
  if(!CTRL.backRev&&backKey && !boosting && SHOTM && !SHOTM.dead && TGT){
    const R=gripR(), inM=Math.hypot(SHOTM.p.x-TGT.x,SHOTM.p.z-TGT.z)<=R+SHOTM.r, gap=rangeOfMain()*CTRL.keep+SHOTM.r-Math.hypot(PL.x-SHOTM.p.x,PL.z-SHOTM.p.z), near=gap>0;
    /* 주차하듯 천천히: 최고 속도 × keepSpd, 지켜야 할 거리에 가까워질수록 더 느려짐 */
    const ks=TOP*CTRL.keepSpd*Math.max(.3,Math.min(1,gap/CTRL.keepEase));
    if(inM && near){ let bx=PL.x-SHOTM.p.x, bz=PL.z-SHOTM.p.z; const bl=Math.hypot(bx,bz)||1; bx/=bl; bz/=bl;
      [bx,bz]=slideEarth(bx,bz); PL.x+=bx*ks*dt; PL.z+=bz*ks*dt; } }
  /* ◀▶ 옆걸음: 목표원 방향 기준 (없으면 진행 방향) */
  if(CTRL.wheelMove&&WHEEL.on&&WHEEL.mv){ const r=player.rotation.y, fx=-Math.sin(r), fz=-Math.cos(r), k=WHEEL.mv*CTRL.wheelSide;   /* 휠 옆걸음: 말 몸 기준 옆으로 (90° 돌렸으면 화면에선 앞뒤) */
    let [sx,sz]=slideEarth(-fz*k,fx*k); PL.x+=sx*CTRL.wheelSp*dt; PL.z+=sz*CTRL.wheelSp*dt; }
  if(strafe&&!CTRL.spin){ let fx=Math.cos(pHead), fz=Math.sin(pHead); if(TGT){ const dx=TGT.x-PL.x, dz=TGT.z-PL.z, d=Math.hypot(dx,dz); if(d>.5){ fx=dx/d; fz=dz/d; } }
    let [sx,sz]=slideEarth(-fz*strafe,fx*strafe); const sv=9*(cycleStrike()&&!SIDEB?1+(CTRL.strafeBoost-1)*boostFraction:(boostKey&&!exhausted&&fuel>0||SIDEB?CTRL.strafeBoost:1)); PL.x+=sx*sv*dt; PL.z+=sz*sv*dt; }   /* 부스터 중엔 옆걸음도 빠르게 */
  const r=Math.hypot(PL.x,PL.z); if(r<CTRL.minR){ PL.x*=CTRL.minR/r; PL.z*=CTRL.minR/r;
    /* 지구에 닿으면 안쪽으로 파고드는 방향만 빼고 둘레로 미끄러짐 (속도 유지) */
    const ux=PL.x/CTRL.minR, uz=PL.z/CTRL.minR, hx=Math.cos(pHead), hz=Math.sin(pHead), inw=hx*ux+hz*uz; if(inw<0){ let tx=hx-inw*ux, tz=hz-inw*uz; if(Math.hypot(tx,tz)<.05){ const sd=EAR_SIDE||1; tx=-uz*sd; tz=ux*sd; } pHead=Math.atan2(tz,tx); } } if(r>CTRL.maxR){ PL.x*=CTRL.maxR/r; PL.z*=CTRL.maxR/r; }   // 원작 비율: 지구 반경의 약 12배까지
  /* 몽환 화풍: 말 정면(말 칸 아래 = 앞)이 목표원 쪽을 봄 (부드럽게 돎). 예전 화풍에선 진행 방향을 봄 */
  /* 제자리 회전: 이동은 그대로 하면서 몸만 좌·우로 빙글 (총·꼬리 검·방망이가 몸을 따라 돎) */
  { const want=CTRL.spin?strafe*CTRL.spinRate:0; SPINV+=(want-SPINV)*Math.min(1,dt*CTRL.spinAcc); SPIN=Math.abs(SPINV)>.5?Math.sign(SPINV):0; }
  /* 회전 사격 뒤 원위치: 레버를 누른 채 크게(spinBack 이상) 돌렸으면 놓을 때 다시 줄(목표원) 보는 쪽으로 스르륵. 살짝만 돌렸으면 그 각도 유지 (측면 사격) */
  if(strafe){ SPINACC+=Math.abs(SPINV)*dt; SPINRET=false; } else if(SPINACC>0&&Math.abs(SPINV)<.5){ if(SPINACC>CTRL.spinBack||Math.abs(AIMOFF)>(CTRL.spinKeep||1.75)) SPINRET=true; SPINACC=0; }   /* 놓은 뒤 관성으로 더 도는 것까지 멈추고 나서 판단 */   /* 많이 돌았거나, 옆(약 100°)보다 더 뒤를 보고 멈췄으면 복귀 */
  if(SPINRET&&!strafe){ SPINV=0; const a0=AIMOFF; AIMOFF*=Math.max(0,1-dt*CTRL.spinBackK); const st=CTRL.spinBackMin*dt; if(Math.abs(AIMOFF)>st) AIMOFF-=Math.sign(AIMOFF)*st; else AIMOFF=0; if(!TGT) player.rotation.y+=AIMOFF-a0; if(Math.abs(AIMOFF)<.02){ AIMOFF=0; SPINRET=false; } }
  else if(Math.abs(SPINV)>.05){ AIMOFF=Math.atan2(Math.sin(AIMOFF-SPINV*dt),Math.cos(AIMOFF-SPINV*dt)); }
  /* 휠: 잡고 있으면 휠 각도 = 몸 각도 (시계 방향으로 돌리면 화면에서도 시계 방향). 놓으면 휠이 스르륵 0 으로 → 말도 정면 */
  if(WHEEL.on||WHEEL.a!==0){ const prev=AIMOFF;
    if(!WHEEL.on){ let a=WHEEL.a*Math.max(0,1-dt*CTRL.wheelBackK); const st=CTRL.wheelBackMin*dt; WHEEL.a=Math.abs(a)>st?a-Math.sign(a)*st:0; }
    if(WHEEL.on&&WHEEL.base!=null&&CTRL.wheelSteer){ const w=Math.max(-CTRL.steerMax,Math.min(CTRL.steerMax,WHEEL.a*CTRL.wheelK)); WHEEL.base-=w*CTRL.steerK*dt; }   /* 꺾은 만큼 초당 회전 (유닛 축 기준) */
    AIMOFF=wrapA(WHEEL.base!=null?WHEEL.base-(CTRL.wheelSteer?0:WHEEL.a*CTRL.wheelK)-(TGT?Math.atan2(-(TGT.x-PL.x),-(TGT.z-PL.z)):player.rotation.y):-WHEEL.a*CTRL.wheelK);   /* 빨강·파랑 잡는 동안은 잡은 순간 방향 기준(월드)으로 고정 → 옆으로 달려도 목표원 따라 몸이 휘지 않음 (짐벌락처럼 원 그리던 것) */ SPINV=dt>0?-wrapA(AIMOFF-prev)/dt:0; SPINRET=false; SPINACC=0; if(!WHEEL.on&&WHEEL.a===0){ AIMOFF=0; SPINV=0; WHEEL.aim=false; pad.classList.remove('wa'); } }
  if(WHG) WHG.style.transform=`rotate(${WHEEL.a}rad)`;
  if(backKey&&!strafe&&!WHEEL.on){ AIMOFF=0; SPINV=0; }   /* 레버 아래 = 바로 정면으로 */
  if(Math.abs(AIMOFF)>.02&&!TGT){ player.rotation.y-=SPINV*dt; }
  else if(Math.abs(AIMOFF)>.02&&TGT){ const dx=TGT.x-PL.x, dz=TGT.z-PL.z, want=Math.atan2(-dx,-dz)+AIMOFF; let d=want-player.rotation.y; d=Math.atan2(Math.sin(d),Math.cos(d)); player.rotation.y+=d*Math.min(1,dt*20); }
  else if(FACE_FIX){ if(TGT){ const dx=TGT.x-PL.x, dz=TGT.z-PL.z; if(dx*dx+dz*dz>1){ const want=Math.atan2(-dx,-dz); let d=want-player.rotation.y; d=Math.atan2(Math.sin(d),Math.cos(d)); player.rotation.y+=d*Math.min(1,dt*12); } } }
  else if(pSpd>1) player.rotation.y=Math.atan2(-Math.cos(pHead),-Math.sin(pHead));
  /* 선회 기울기 (디렉터 12-23): 도는 빠르기 × 달리는 빠르기만큼 안쪽으로 기울어짐 (최대 CTRL.rollMax°). 몸 앞뒤 축으로 굴림 (YXZ) */
  { const dH=Math.atan2(Math.sin(pHead-ROLLH),Math.cos(pHead-ROLLH))/Math.max(dt,1e-3); ROLLH=pHead; const mo2=moOf(), top=(CTRL.speedBase+mo2.s*CTRL.speedPer)*CTRL.unit,
      want=-Math.max(-1,Math.min(1,dH*pSpd/top*CTRL.rollK))*CTRL.rollMax*Math.PI/180; ROLL+=(want-ROLL)*Math.min(1,dt*CTRL.rollSmooth);
    /* 12-27 20:52 디렉터: ▼ 뒤로(정지 사격) 누르면 기수를 아래로 숙여 콕핏이 쏘는 쪽(정면)을 봄. 사람은 반대로 젖혀 서 있게 */
    PITCH+=((backKey&&GAME.on&&PITCHCFG.on?-PITCHCFG.deg*Math.PI/180:0)-PITCH)*Math.min(1,dt*PITCHCFG.smooth);
    const G=player.userData.tilt; if(G){ G.rotation.z=ROLL; G.rotation.x=PITCH; G.position.y=CTRL.rollLift*Math.abs(Math.sin(ROLL))+PITCHCFG.lift*Math.abs(Math.sin(PITCH)); const pp=player.userData.pp; if(pp) pp.rotation.x=-PITCH*PITCHCFG.pilot; } }   /* 묶음만 기울고 살짝 들림 (바닥 안 파고들게). 검·탄은 말 가운데(안 움직이는 축)에서 나와 그대로 이어짐 */
  // 앞으로 부딪힐 운석 경고
  danger=0; if(pSpd>1.5){ const ux=Math.cos(pHead), uz=Math.sin(pHead); for(const m of M){ if(m.dead) continue; const ex=m.p.x-PL.x, ez=m.p.z-PL.z, fw=ex*ux+ez*uz, sd=Math.abs(ex*uz-ez*ux), lim=Math.min(22,pSpd*1.3+6), wd=m.r+2.5; if(fw>0&&fw<lim&&sd<wd) danger=Math.max(danger,(1-fw/lim)*(1-sd/wd)); } }
}
const STOP_PX=CTRL.stopPx;
// 지구 표면에서 안쪽으로 미는 움직임은 둘레 방향으로 바꿈 (안 막히고 미끄러짐)
function slideEarth(x,z){
  const r=Math.hypot(PL.x,PL.z), ux=PL.x/r, uz=PL.z/r, inw=x*ux+z*uz;
  if(r>CTRL.minR+CTRL.earthPad+.5 || inw>=0) return [x,z];
  let tx=x-inw*ux, tz=z-inw*uz; const tl=Math.hypot(tx,tz);
  if(tl<.15){ const sd=TGT&&(PL.x*TGT.z-PL.z*TGT.x)<0?-1:1; tx=-uz*sd; tz=ux*sd; } else { tx/=tl; tz/=tl; }
  const m=Math.hypot(x,z); return [tx*m,tz*m];
}
// 가려는 길이 지구에 막히면 지구 둘레 접선 쪽으로 방향을 바꿈 (목표가 있는 쪽으로 돌아감)
let EAR_SIDE=0;
function aroundEarth(want,d){
  const Ra=CTRL.minR+CTRL.earthPad, r=Math.hypot(PL.x,PL.z), ux=Math.cos(want), uz=Math.sin(want);
  const ahead=-(PL.x*ux+PL.z*uz);
  if(ahead<=0 || ahead>d){ EAR_SIDE=0; return want; }
  const miss=Math.abs(PL.x*uz-PL.z*ux);
  if(miss>=Ra){ EAR_SIDE=0; return want; }
  /* 돌아갈 쪽은 한 번 정하면 다 돌 때까지 유지 (목표가 지구 정반대일 때 좌우로 바뀌며 비비적거리던 것) */
  if(!EAR_SIDE) EAR_SIDE=(PL.x*TGT.z-PL.z*TGT.x)>=0?1:-1;
  const a=Math.atan2(PL.z,PL.x), side=EAR_SIDE;
  if(r<=Ra+.05) return a+side*Math.PI/2;
  const q=a+side*Math.acos(Ra/r);
  return Math.atan2(Ra*Math.sin(q)-PL.z,Ra*Math.cos(q)-PL.x);
}
function pxWorld(){ const a=screenToWorld(innerWidth/2,innerHeight/2,new THREE.Vector3()), b=screenToWorld(innerWidth/2+100,innerHeight/2,new THREE.Vector3()); return a&&b?Math.hypot(b.x-a.x,b.z-a.z)/100:.05; }  // 화면 1px = 월드 몇
function gripWorld(){ if(!tScr) return 6; const a=screenToWorld(tScr.x,tScr.y,new THREE.Vector3()), b=screenToWorld(tScr.x+gripPx(),tScr.y,new THREE.Vector3()); return a&&b?Math.hypot(b.x-a.x,b.z-a.z):6; }
