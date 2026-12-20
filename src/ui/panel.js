// 토글 버튼, 과부하 패널, 카메라
// 배치 규칙은 AGENTS.md
// 토글과 과부하 패널
function tog(id,fn){ const b=$(id); b.addEventListener('click',()=>{ const on=b.getAttribute('aria-pressed')!=='true'; b.setAttribute('aria-pressed',on); fn(on); }); }
tog('#bShadow',on=>{ sun.castShadow=on; catcher.visible=on; });
tog('#bCloud',on=>{ clouds.visible=on; });
tog('#bLow',on=>{ LOW=on; const s=on?512:1024; sun.shadow.mapSize.set(s,s); if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; } resize(); });
tog('#bInst',on=>{ INST=on; });
tog('#bFollow',on=>{ FOLLOW=on; resize(); });
$('#sCamZ').addEventListener('input',e=>{ ZM=+e.target.value/100; });
$('#bCamMode').addEventListener('click',()=>{ const o=['orig','mid','center','target','player']; CAMMODE=o[(o.indexOf(CAMMODE)+1)%o.length]; $('#bCamMode').textContent=CAMNAME[CAMMODE]; });
$('#stTab').innerHTML='<tr><th>탄</th><th>발사 간격</th><th>장탄</th><th>1발 장전</th><th>기본 사거리</th><th>성향</th><th>효율</th><th>뭉침 지수</th><th>시작 크기 (구슬)</th></tr>'+TYPES.map((T,i)=>`<tr><td>${T.n}</td><td><input type="number" step="0.02" min="0.05" data-i="${i}" data-k="cd" value="${TYPES[i].cd}"></td><td><input type="number" step="1" min="1" data-i="${i}" data-k="ammo" value="${START[i].ammo}"></td><td><input type="number" step="0.02" min="0.02" data-i="${i}" data-k="rl" value="${START[i].rl}"></td><td><input type="number" step="1" min="4" data-i="${i}" data-k="rg" value="${T.rg}"></td><td><input type="number" step="0.1" min="0" max="1" data-i="${i}" data-k="per" value="${PER[i]}"></td><td><input type="number" step="0.05" min="0.1" data-i="${i}" data-k="eff" value="${EFF[i].toFixed(2)}"></td><td><input type="number" step="0.05" min="0" max="1" data-i="${i}" data-k="cl" value="${CL_E[i]}"></td><td><input type="number" step="1" min="1" max="20" data-i="${i}" data-k="bv" value="${BASE_V[i]}"></td></tr>`).join('');
// BST-001: 캐릭터별 기술 탄통 시험값. START/BASE_V는 손대지 않는다.
const btCapFields=$('#btCapFields'), BT_NAMES=['은아','여울','시아','하늬','윤슬','유노','태을','우리'];
function renderBtCapacityFields(){
  btCapFields.innerHTML=BT_NAMES.map((name,i)=>`<label for="btCap${i}">${name} · ${TYPES[i].n}<input id="btCap${i}" type="number" min="1" max="600" step="1" inputmode="numeric" data-bt="${i}" value="${BT_CAP[i]}"><span></span></label>`).join('');
}
renderBtCapacityFields();
btCapFields.addEventListener('change',e=>{
  const el=e.target;if(el.dataset.bt===undefined)return;
  const t=+el.dataset.bt;setBtCapacity(t,+el.value);el.value=btMax(t);
});
$('#bBtReset').addEventListener('click',()=>{for(let i=0;i<BT_CAP.length;i++)setBtCapacity(i,BT_CAP_DEFAULT);renderBtCapacityFields();});
$('#sRgE').addEventListener('input',e=>{ RG_EXP=+e.target.value/100; $('#oRgE').textContent=RG_EXP.toFixed(2); });
$('#stTab').addEventListener('input',e=>{ const el=e.target; if(!el.dataset.k) return; const v=+el.value, k=el.dataset.k, i=+el.dataset.i; if(k==='per'){ PER[i]=Math.max(0,Math.min(1,v)); buildAtt(); return; } if(k==='cl'){ CL_E[i]=Math.max(0,Math.min(1,v)); return; } if(k==='bv'){ BASE_V[i]=Math.max(1,Math.round(v)); buildHalo(); buildAtt(); return; } if(v>0){ if(k==='eff'){ EFF[i]=v; return; } if(el.dataset.k==='rg') TYPES[+el.dataset.i].rg=v; else if(k==='cd'){ TYPES[i].cd=v; } else { START[+el.dataset.i][el.dataset.k]=v; buildAtt(); } } });
$('#bFold').addEventListener('click',()=>{ const sb=$('#sbody'), open=sb.hidden; sb.hidden=!open; $('#stressP').classList.toggle('folded',!open); $('#bFold').textContent=open?'접기':'펼치기'; $('#bFold').setAttribute('aria-expanded',open); });
tog('#bGrid',on=>{ GRIDON=on; });
const sT=$('#sT'), sInj=$('#sInj'), sMet=$('#sMet'), sCap=$('#sCap');
function readStress(){ THICK=STRESS?+$('#sThk').value:1; $('#oThk').textContent=$('#sThk').value; REC=+$('#sRec').value/100; $('#oRec').textContent=$('#sRec').value; RESTORE=+$('#sRes').value/10; $('#oRes').textContent=RESTORE.toFixed(1); RING_W=+$('#sRw').value/100; $('#oRw').textContent=$('#sRw').value+'%'; RING_GAP=+$('#sRg').value/100; $('#oRg').textContent=$('#sRg').value; MIXMODE=$('#sMix').value; const pf=FIRE; FIRE=+$('#sFire').value/100; $('#oFire').textContent=FIRE?FIRE.toFixed(2)+'×':'정지'; if(FIRE>0&&pf!==FIRE){ player.userData.cd=0; AI.forEach(a=>a.o.userData.cd=Math.random()*.3); } ATT=STRESS?+$('#sAtt').value:0; $('#oAtt').textContent=$('#sAtt').value; ATTM=$('#sAttM').value; INJ=STRESS?24-(+$('#sAtt').value):0; sInj.value=INJ; $('#oInj').textContent=INJ; const LV=+$('#sThk').value; MCOUNT=STRESS?Math.min(260,Math.round(+sMet.value*(1+.15*(LV-1)))):6; $('#lvInfo').textContent='레벨 '+LV+' → 체력(두께) ×'+LV+' · 운석 '+MCOUNT+'개 (레벨당 양 +15%)'; $('#oMet').textContent=sMet.value; KCAP=+sCap.value; $('#oCap').textContent=KCAP; KPER=+$('#sCapP').value; $('#oCapP').textContent=KPER; RL_DELAY=+$('#sRld').value/10; SHARE=$('#sShare').value; MODEL=$('#sModel').value; INHERIT=$('#sInh').value; RG_CAP=+$('#sRgCap').value; $('#oRgCap').textContent=RG_CAP; OFF_R=+$('#sOffR').value; $('#oOffR').textContent=OFF_R; THR=+$('#sThr').value/100; $('#oThr').textContent=$('#sThr').value+'%'; PROB=+$('#sProb').value/100; $('#oProb').textContent=$('#sProb').value+'%'; TRIG=$('#sTrig').value; SHED=+$('#sShed').value/100; KID2=$('#sKid2').value==='2'; MINESEEK=$('#sMine').value==='1'; GROUP=+$('#sGroup').value/100; KJIT=+$('#sJit').value/100; $('#oJit').textContent=KJIT.toFixed(2)+'초'; SG_W=+$('#sSgW').value; $('#oSgW').textContent=SG_W+'°'; CDROP=+$('#sCDrop').value/100; $('#oCDrop').textContent=$('#sCDrop').value+'%'; $('#oGroup').textContent=$('#sGroup').value+'%'; HSHED=+$('#sHShed').value/100; $('#oHShed').textContent=$('#sHShed').value+'%'; HSEG=+$('#sHSeg').value; $('#oHSeg').textContent=HSEG; HVEER=+$('#sHVeer').value; $('#oHVeer').textContent=HVEER+'°'; $('#oShed').textContent=$('#sShed').value+'%'; CAPS=+$('#sCapS').value/10; $('#oCapS').textContent=CAPS.toFixed(1); CAPA=+$('#sCapA').value/10; $('#oCapA').textContent=CAPA.toFixed(1); RLM=MODEL==='v2'?'tank':$('#sRlm').value; TK_R=+$('#sTkR').value; PUMP0=+$('#sPump0').value; $('#oPump0').textContent=PUMP0; $('#oTkR').textContent=TK_R; TK_E=+$('#sTkE').value/100; $('#oTkE').textContent=TK_E.toFixed(2); GAIN=+$('#sGain').value/100; $('#oGain').textContent=$('#sGain').value+'%'; $('#oRld').textContent=RL_DELAY.toFixed(1)+'초'; if(STRESS) setSel(+sT.value); buildHalo(); buildAtt(); }
[$('#sPump0'),$('#sInh'),$('#sRgCap'),$('#sOffR'),$('#sThr'),$('#sJit'),$('#sSgW'),$('#sCDrop'),$('#sGroup'),$('#sMine'),$('#sKid2'),$('#sHShed'),$('#sHSeg'),$('#sHVeer'),$('#sProb'),$('#sTrig'),$('#sShed'),$('#sModel'),$('#sCapS'),$('#sCapA'),$('#sRlm'),$('#sTkR'),$('#sTkE'),$('#sShare'),$('#sGain'),sT,sMet,sCap,$('#sCapP'),$('#sRld'),$('#sMix'),$('#sFire'),$('#sAtt'),$('#sAttM'),$('#sThk'),$('#sRec'),$('#sRes'),$('#sRw'),$('#sRg')].forEach(el=>el.addEventListener('input',readStress));
$('#bBench').addEventListener('click',benchStart);
tog('#bStress',on=>{ if(!on && BENCH){ BENCH=null; $('#bBench').disabled=false; } STRESS=on; $('#stressP').hidden=!on; AI.forEach(a=>a.o.visible=on||!a.extra); if(!on){ INJ=0; MCOUNT=6; THICK=1; ATT=0; FIRE=1; buildHalo(); buildAtt(); } else readStress(); });
AI.forEach(a=>a.o.visible=!a.extra);

function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,LOW?1:(PERF.pr||2))); renderer.setSize(w,h,false);
  camera.aspect=w/h; const k=camera.aspect<1?Math.min(2.1,.95/camera.aspect):1;
  CAMK=k; camera.position.set(0,60*k,30*k); camera.lookAt(0,0,3); camera.updateProjectionMatrix(); if(FOLLOW) followCam(1);
}
let CAMK=1, ZM=1; const FOC=new THREE.Vector3(0,0,8);   // ZM: 카메라 거리 (1 = 기본, 클수록 멀리서 넓게)
// 카메라: 말을 따라가며, 목표원 쪽을 조금 더 보여줌
// 카메라 중심: 'mid' = 말과 조준원 사이(좌우 55%·위아래 45%) · 'center' = 말 · 'target' = 목표원 · 'player' = 말 + 가는 방향 앞쪽
let CAMMODE='orig'; const CAMNAME={orig:'카메라: 원작 방식',mid:'카메라: 말↔목표 사이',center:'카메라: 말 중심',target:'카메라: 목표원',player:'카메라: 말 앞쪽'};   // center = 말을 화면 한가운데에
function followCam(dt){ const AP=typeof aimPoint==='function'?aimPoint():null; let fx=PL.x, fz=PL.z;
  // 원작 방식: 말을 중심으로, 목표 쪽으로 min(사거리×0.75, 거리×0.7, 53)만큼 앞을 비춤. 따라오는 속도는 원작 그대로(3.8)
  if(CAMMODE==='orig'){ if(TGT){ const dx=TGT.x-PL.x, dz=TGT.z-PL.z, d=Math.hypot(dx,dz)||1, look=Math.min(CTRL.camLookCap,rangeOfMain()*CTRL.camLookRange,d*CTRL.camLookDist); fx=PL.x+dx/d*look; fz=PL.z+dz/d*look; } }
  else if(CAMMODE==='mid'&&AP){ fx=PL.x+(AP.x-PL.x)*.55; fz=PL.z+(AP.z-PL.z)*.45; }
  else if(CAMMODE==='target'&&TGT){ fx=TGT.x; fz=TGT.z; }
  else if(CAMMODE==='player'){ fx=PL.x+Math.cos(pHead)*pSpd*.9; fz=PL.z+Math.sin(pHead)*pSpd*.7; }
  const a=1-Math.exp(-(CAMMODE==='orig'?CTRL.camFollow:CTRL.camFast)*dt);
  FOC.x+=(fx-FOC.x)*a; FOC.z+=(fz-FOC.z)*a; camera.position.set(FOC.x,60*CAMK*ZM,FOC.z+30*CAMK*ZM); camera.lookAt(FOC.x,0,FOC.z+3*ZM); sun.target.position.set(FOC.x,0,FOC.z); sun.position.copy(LW).multiplyScalar(90).add(sun.target.position); }
const ro=new ResizeObserver(resize); ro.observe(stage); resize();

