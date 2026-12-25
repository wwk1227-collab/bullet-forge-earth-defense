// 성장·장전: 주입, 펌프·탄통, 뭉침 능력, 확률 발동, 자동 밸런스
// 배치 규칙은 AGENTS.md
// 탄 로직
const B=[], LATER=[];
// 주입 순서 테두리: 원래 크기는 그대로, 늘어난 부피만큼 반투명 고리. 바깥(나중 주입)일수록 어두움
let SEQ=[], haloGeo=null, MIXMODE='same';
const haloMat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide});
/* 말의 주입 띠는 반투명 빛이 아니라 또렷한 색띠 (탄의 띠는 반투명 그대로) */
const unitHaloMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
function buildHalo(){
  if(haloGeo){ haloGeo.dispose(); haloGeo=null; }
  if(GAME.on) SEQ=gameInj();
  else { SEQ=[]; for(let k=0;k<INJ;k++) SEQ.push(MIXMODE==='same'?sel:MIXMODE==='mix'?k%8:(Math.abs(Math.sin(k*91.7+3))*8|0)); }
  if(!SEQ.length){ unitHalos(); return; }
  const pos=[],col=[],r0=.62,c=new THREE.Color(),dark=new THREE.Color('#1a1440');
  SEQ.forEach((ty,k)=>{ const a0=r0*Math.cbrt(1+.25*k)+RING_GAP*k, w=(r0*Math.cbrt(1+.25*(k+1))-r0*Math.cbrt(1+.25*k))*RING_W; const g=new THREE.RingGeometry(a0+.01,a0+.01+Math.max(.004,w),36).rotateX(-Math.PI/2).toNonIndexed(), a=g.attributes.position;
    c.set(TYPES[ty].c).lerp(dark,.08+.6*k/Math.max(1,SEQ.length-1));
    for(let i=0;i<a.count;i++){ pos.push(a.getX(i),a.getY(i),a.getZ(i)); col.push(c.r,c.g,c.b); } g.dispose(); });
  haloGeo=new THREE.BufferGeometry(); haloGeo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); haloGeo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  unitHalos();
}
// 나눠 갖기: 주입 한 번 = 본체 시작 부피의 25%. 같은 종류의 부착 말이 있으면 본체 50%, 나머지 50%를 그 말들이 나눠 가짐
// 부착한 말은 자기 종류 능력치의 절반(부피·장탄)으로 시작
let MAINVOL=1;
const clf=(t,v)=>Math.pow(Math.max(1,v),CL_E[t]);
// 확률 발동 (관통·도탄·유도): 확률 = 남은 구슬 × 구슬당 확률. 게이지 방식은 확률을 쌓다가 100%가 되면 발동 (평균은 같고 연속 불운이 없음)
/* 가속 배율: 지금 속도 ÷ 처음 기본 탄속 (자탄 떨굴 때 붙는 가속 + 달리며 쏜 탄 가속). 1 보다 크면 관통·튕김 확률과 피해가 늘어남 */
const spdR=b=>b.kid||!b.sBase?1:Math.max(1,Math.hypot(b.v.x,b.v.z)/b.sBase);
function trig(b){ const p=Math.min(1,PROB*b.vol*Math.pow(spdR(b),SPD_TRIG)); if(TRIG==='rand') return Math.random()<p; b.gauge=(b.gauge||0)+p; if(b.gauge>=1){ b.gauge-=1; return true; } return false; }
function applyCl(b){ if(b.kid) return; const f=clf(b.t,b.vol);
  if(b.t===0) b.turn=Math.min(14,3.4*f);
  if(b.t===1) b.seek=24*f;
  if(b.t===2){ const ns=TYPES[2].sp*f; if(b.s>0){ const rem=Math.max(0,b.max-b.life)*b.s; b.s=ns; b.max=b.life+rem/ns; b.v.setLength(ns); } } }
// 자탄 k개 떨구기: 예산·부피·남은 사거리 같이 줄어듦
// 자탄 묶음: 자탄 k개를 bs개씩 묶은 덩어리 크기 목록. 묶음은 한 덩어리로 날아가서 처음 맞은 운석에 몰아서 때림
function bundles(k,bs){ const a=[]; bs=Math.max(1,bs|0); while(k>0){ const n=Math.min(bs,k); a.push(n); k-=n; } return a; }
// 자탄 생성 흩어짐: 조금씩 늦게, 각도·속도 제각각 → 삐죽삐죽
function soon(fn,jit=KJIT){ const ow=CUR; if(jit<=0) return fn(); LATER.push({at:Math.random()*jit,fn:()=>{ CUR=ow; fn(); }}); }
const bsOf=k=>Math.max(1,Math.round(GROUP*k));
/* 산탄(네모)은 퍼지는 게 힘이라 묶음을 덜 함: 알갱이 최소 SG_PEL 개 (예전엔 묶음이 25%라 몇 발이든 4알만 퍼져서 빈틈투성이 → 힘없어 보였음) */
const sgPel=k=>SGW.on?Math.min(SGW.pelMax,Math.round(SGW.pel0+SGW.pelPer*Math.max(0,k/BASE_V[5]-1))):SG_PEL;
/* 산탄 알 나누기: 알 수 = sgPel, 자탄을 알마다 고르게 (몇 알은 하나 더) */
function sgBundles(k){ k=Math.max(1,k|0); const c=Math.min(k,sgPel(k)), per=Math.floor(k/c), rest=k-per*c, a=[]; for(let i=0;i<c;i++) a.push(per+(i<rest?1:0)); return a; }
const sgBs=k=>{ const pel=SGW.on?Math.min(SGW.pelMax,Math.round(SGW.pel0+SGW.pelPer*Math.max(0,k/BASE_V[5]-1))):SG_PEL; return Math.max(1,Math.ceil(k/pel)); };   /* 주입할수록 알 풀림 */
const PULLS=[]; // 가벼운 흡입 (그림 없이): 범위 안 운석을 중심으로 천천히, 가장자리일수록 빠르게 끌어옴
function shed(b,k){ k=Math.min(k,b.budget); b.budget-=k; for(let i=0;i<k;i++) shrink(b); return k; }           // 효율 배수: 높을수록 한 발에 구슬이 덜 듦 (자동 밸런스가 조정)
const unitGuns=u=>u===player||!GAME.on||!AI.some(a=>a.o===u&&a.game)?INJ+ATT:(u.userData.gains||[]).length;
const pump=(u=player)=>MODEL==='v2'?TK_R*(PUMP0+GAIN*unitGuns(u)):TK_R;
// 구슬 공유 탱크: 말 한 대당 하나. 최대치 = 각 총의 (장탄 × 한 발 비용) 합
const cost=(v,t)=>Math.pow(Math.max(1,v),TK_E)/(EFF[t]||1)*(typeof CD0!=='undefined'?TYPES[t].cd/CD0[t]:1);   /* 12-25: 발사 간격 바뀐 만큼 한 발 탄 값도 (초당 소모 그대로) */
function tankMax(u){ if(MODEL==='v2'){ const live=u!==player&&GAME.on&&AI.some(a=>a.o===u&&a.game);
    const t=live?u.userData.t:sel, v=live?u.userData.vol:MAINVOL;
    let big=cost(v,t); for(const x of (u.userData.att||[])) big=Math.max(big,cost(x.vol,x.t));
    return Math.max(big*1.05,pump(u)*(CAPS+CAPA*(u.userData.att||[]).length))*bufK('cap',unitBuf(u)); }
  let m=mainAmmo()*cost(MAINVOL,sel); for(const x of (u.userData.att||[])) m+=x.max*cost(x.vol,x.t); return m; }
function tankOf(u){ const d=u.userData; if(!d.tank) d.tank={p:tankMax(u),last:-9}; return d.tank; }
/* 부스터 버프 = 탄통 빨리 참: 내 말은 BUFF, AI 는 자기 버프(a.buf) 로 (AI 탄통으로 바뀌며 빠졌던 것 복구) */
const unitBuf=u=>{ if(u===player) return BUFF; const a=AI.find(q=>q.o===u&&q.game); return a?(a.buf||0):0; };
function tankFill(u,dt,t){ if(PERF.coreSix&&u===player) SFXPHYS.ammoCheck(); const k=tankOf(u), mx=tankMax(u); if(k.p>mx) k.p=mx; const pb=bufK('pump',unitBuf(u)); k.p=Math.min(mx,k.p+pump(u)*pb*dt); // 탱크: 쏘는 중에도 펌프는 계속 돎 (장전 대기는 예전 '탄 1발씩' 방식에만)
  // 탄가난 방지: 모든 총이 원하는 구슬(초당)이 펌프보다 많으면, 탄통이 여유 기준 밑으로 내려갈수록 모든 총의 연사를 고르게 늦춰서 펌프에 맞춤. 바닥나서 끊기는 일이 없음
  const d=u.userData; if(FIRE<=0){ d.slow=1; return; }
  const live=u!==player&&GAME.on&&AI.some(a=>a.o===u&&a.game);
  const bt=live?d.t:sel, bv=live?d.vol:MAINVOL, bf=live?d.fr:MAINFR;
  let D=cost(bv,bt)/(TYPES[bt].cd/FIRE/bf);
  for(const x of (d.att||[])) D+=cost(x.vol,x.t)/(TYPES[x.t].cd/FIRE/(x.fr||1));
  const r=Math.max(1,D/(pump(u)*pb)), fill=mx>0?k.p/mx:1;
  d.slow=THR>0?1+(r-1)*Math.max(0,Math.min(2,(THR-fill)/(THR*.5))):r; } // 탄통이 여유 기준의 절반에서 딱 펌프에 맞고, 그 밑이면 더 늦춰서 다시 채움
// 게임: 같은 탄을 쏘는 총(본체 + 붙인 총)이 그 탄 주입을 나눠 가짐: 주입 ÷ 총 수^SPLIT_EXP (0.5 = √N빵: 총 4개면 50%씩, 8개면 35%씩). 전체 화력은 탄통이 막음
let ATTFR=[];
function sharesGame(){ const inj=new Array(8).fill(0), N=new Array(8).fill(0); let merges=0;
  N[sel]++; ATTS.forEach(t=>N[t]++);
  for(const g of GAME.gains){ if(g.mode==='inject') inj[g.id]++; else if(g.mode==='merge') merges++; }
  const mOf=t=>1+GAIN*inj[t]/Math.pow(Math.max(1,N[t]),SPLIT_EXP), mm=mOf(sel)+GAIN*merges, P=PER[sel];
  MAINVOL=BASE_V[sel]*Math.pow(mm,P); MAINFR=Math.pow(mm,1-P);
  ATTFR=ATTS.map(t=>Math.pow(mOf(t),1-PER[t])); return ATTS.map(t=>BASE_V[t]*Math.pow(mOf(t),PER[t])); }
function shares(){ MAINFR=1; ATTFR=[]; if(GAME.on&&MODEL==='v2') return sharesGame();
  if(MODEL==='v2'){ const m=1+GAIN*SEQ.length, P=PER[sel]; MAINVOL=BASE_V[sel]*Math.pow(m,P); MAINFR=Math.pow(m,1-P); return ATTS.map(t=>BASE_V[t]); }
  if(SHARE==='eq') return sharesEq(); MAINVOL=BASE_V[sel]; const av=ATTS.map(t=>.5*BASE_V[t]);
  for(const ty of SEQ){ const bonus=.25*BASE_V[sel], same=[]; ATTS.forEach((t,i)=>{ if(t===ty) same.push(i); });
    if(same.length){ MAINVOL+=bonus/2; for(const i of same) av[i]+=bonus/2/same.length; } else MAINVOL+=bonus; }
  return av; }
// 1/N 균등: 종류별로 부피를 모은 뒤 그 종류를 쏘는 모두(본체 포함)가 똑같이 나눔
function sharesEq(){ const pool=new Array(8).fill(0), cnt=new Array(8).fill(0);
  pool[sel]+=BASE_V[sel]; cnt[sel]++;
  ATTS.forEach(t=>{ pool[t]+=GAIN*BASE_V[t]; cnt[t]++; });
  for(const ty of SEQ){ if(cnt[ty]) pool[ty]+=GAIN*BASE_V[ty]; else pool[sel]+=GAIN*BASE_V[sel]; }
  MAINVOL=pool[sel]/cnt[sel]; return ATTS.map(t=>pool[t]/cnt[t]); }
const kidLimit=()=>BENCH?4000:KCAP+KPER*ATT;
// 자동 밸런스: 8종 × 주입 0/8/16/24, 부착 0, AI 정지, 1/30초 고정 스텝으로 빨리 돌려서 초당 처리량을 잼 (명중 + 쫓아낸 운석의 남은 체력)
const BLV=[0,8,16,24];
let BPASS=0, BLOG=[];
let BMODE='size', BTOTAL=5;
function benchStart(e,pass){ if(BENCH) return; if(!pass){ BPASS=0; BLOG=[]; BMODE=$('#sBMode').value; BTOTAL=BMODE==='size'?5:3; if(BMODE==='size') EFF.fill(1); } BPASS++; const list=[]; for(let t=0;t<8;t++) for(const L of BLV) list.push([t,L]);
  BENCH={list,i:-1,T:0,hits:0,warm:4,len:20,res:TYPES.map(()=>({})),keep:sel}; $('#bBench').disabled=true; benchNext(); }
function benchClear(){ PL.set(0,0,15); pSpd=0; TGT=null; tScr=null; for(const b of B) kill(b); B.length=0; PULLS.length=0; for(const m of M) if(!m.dead) removeMeteor(m); for(const u of [player,...AI.map(a=>a.o)]){ u.userData.tank=null; u.userData.mag=null; u.userData.kids=0; u.userData.cd=0; } }
function benchNext(){ const Bn=BENCH; Bn.i++; if(Bn.i>=Bn.list.length) return benchEnd();
  const [t,L]=Bn.list[Bn.i]; ATT=0; INJ=L; RLM='tank'; FIRE=1; setSel(t); buildHalo(); buildAtt(); benchClear(); Bn.T=0; Bn.hits=0;
  $('#benchOut').textContent=`측정 중… ${BPASS}/${BTOTAL}회차${BMODE==='size'&&BPASS<=3?' (크기)':' (효율)'} · ${TYPES[t].n} 주입 ${L} (${Bn.i+1}/${Bn.list.length})`; }
function benchStep(dt){ const Bn=BENCH; Bn.T+=dt; if(Bn.T>=Bn.warm+Bn.len){ const [t,L]=Bn.list[Bn.i]; Bn.res[t][L]=Bn.hits/Bn.len; benchNext(); } }
function benchEnd(){ const Bn=BENCH, res=Bn.res; BENCH=null; benchClear();
  // 레벨마다 8종 평균 대비 비율 → 종류별 기하평균 → 효율 배수 조정
  const ratio=res.map(()=>0);
  for(const L of BLV){ const avg=res.reduce((a,r)=>a+(r[L]||0),0)/8; res.forEach((r,t)=>ratio[t]+=Math.log(Math.max(.01,(r[L]||0)/Math.max(.01,avg)))/BLV.length); }
  const old=EFF.slice(), oldV=BASE_V.slice(), sizing=BMODE==='size'&&BPASS<=3;
  // 크기 단계: 너무 센 탄은 시작 크기 −1, 너무 약한 탄은 +1 (평균 대비 ±15% 밖일 때, 차이가 크면 ±2). 효율 단계: 효율을 곱으로 조정
  if(sizing) ratio.forEach((lr,t)=>{ const r=Math.exp(lr), st=(r>1.6||r<.62)?2:1; if(r>1.15) BASE_V[t]=Math.max(3,BASE_V[t]-st); /* 시작 크기는 3 밑으로 안 내림: 모탄·자탄 성격이 살아 있게. 그 밑은 효율이 맞춤 */ else if(r<.87) BASE_V[t]=Math.min(20,BASE_V[t]+st); });
  else ratio.forEach((lr,t)=>{ EFF[t]=Math.max(.1,Math.min(10,EFF[t]*Math.exp(-.8*lr))); });
  const rs=ratio.map(Math.exp); BLOG.push(`${BPASS}회차${sizing?' (크기)':' (효율)'}: 평균 대비 ${Math.round(100*Math.min(...rs))}% ~ ${Math.round(100*Math.max(...rs))}%`);
  const spread=L=>{ const v=res.map(r=>r[L]||0); return Math.max(...v)/Math.max(.01,Math.min(...v)); };
  $('#benchOut').innerHTML='<table class="bench"><tr><th>탄</th>'+BLV.map(L=>`<th>주입 ${L}</th>`).join('')+'<th>평균 대비</th><th>시작 크기</th><th>효율</th></tr>'+
    res.map((r,t)=>`<tr><td>${TYPES[t].n}</td>${BLV.map(L=>`<td>${(r[L]||0).toFixed(0)}</td>`).join('')}<td>${Math.round(100*Math.exp(ratio[t]))}%</td><td>${oldV[t]===BASE_V[t]?BASE_V[t]:oldV[t]+' → <b>'+BASE_V[t]+'</b>'}</td><td>${old[t].toFixed(2)} → <b>${EFF[t].toFixed(2)}</b></td></tr>`).join('')+
    '<tr><td>최강÷최약</td>'+BLV.map(L=>`<td>${spread(L).toFixed(1)}×</td>`).join('')+'<td></td><td></td><td></td></tr></table>'+
    '<div style="color:var(--dim);margin-top:4px">숫자 = 초당 처리량 (운석 −10 한 번 = 1, 밀어내서 화면 밖으로 쫓아낸 운석은 남은 체력만큼). 크기 방식: 1~3회차는 효율 1로 두고 시작 크기를 ±1~2씩 조정, 4~5회차는 효율로 미세 조정. 바뀐 값은 다음 회차부터 적용. 목표: 평균 대비 85~115%</div><div style="margin-top:4px">'+BLOG.join('<br>')+'</div>';
  document.querySelectorAll('#stTab input[data-k="eff"]').forEach(el=>el.value=EFF[+el.dataset.i].toFixed(2)); document.querySelectorAll('#stTab input[data-k="bv"]').forEach(el=>el.value=BASE_V[+el.dataset.i]);
  setSel(Bn.keep); readStress(); if(BPASS<BTOTAL){ benchStart(null,true); return; } $('#bBench').disabled=false; }
const mainAmmo=()=>Math.max(1,Math.floor(START[sel].ammo*MAINVOL/BASE_V[sel]));
function reload(m,max,r,dt,t){ if(m.ammo>max) m.ammo=max; if(m.ammo<max && t-m.last>=RL_DELAY){ m.rt-=dt; while(m.rt<=0&&m.ammo<max){ m.ammo++; m.rt+=r; } } else m.rt=r; }
