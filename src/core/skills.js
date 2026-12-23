// MOV-001 (디렉터 2026-12-22): 말마다 특수기 3종 중 하나를 고름. 고른 특수기가 곧 기동 성향 (검 매우 빠름 · 방패 빠름 · 호위무사 평균 · 터렛 느림)
// 값은 data/balance.js 의 SKILLS · STANCE · OVK. 고른 것은 말별로 저장 (uju_skill)
const SKSAVE=(()=>{ let v=null; try{ v=JSON.parse(localStorage.getItem('uju_skill')||'null'); }catch(e){}
  return SKILLS.def.map((d,i)=>Array.isArray(v)&&SKILLS.list[i].includes(v[i])?v[i]:d); })();
const skillOf=(t=sel)=>SKSAVE[t]||SKILLS.def[t];
const moOf=(t=sel)=>STANCE[skillOf(t)];
/* 터렛: 하늬는 회오리(hanui.js), 나머지는 분신 포탑(traits.js) · 호위무사: 태을은 자성 고리(magnet.js), 나머지는 무사(traits2.js) */
const turClone=()=>skillOf()==='turret'&&sel!==3;
const escGuard=()=>skillOf()==='escort'&&sel!==6;
/* 빠른 성향: 달리는 빠르기만큼 근접 한 대가 셈 (최고속에서 ×(1+hitK)) */
function stanceMom(){ const mo=moOf(), top=(CTRL.speedBase+mo.s*CTRL.speedPer)*CTRL.unit, v=typeof pSpd==='number'?pSpd:0; return 1+(mo.hitK||0)*Math.min(1,v/top); }
/* 오버댐: 근접으로 깨고 남은 피해를 자기 자탄으로 바깥쪽에 뿌림 */
/* 말 모양 (게이지용, 꼭짓점 0 = 앞): 오각 · 원(동그라미 그대로) · 세모 · 수리검(4갈래 별) · 별 · 네모 · 팔각 · 육각 */
function pieceShape(t){ const poly=n=>Array.from({length:n},(_,i)=>{ const a=i/n*Math.PI*2; return [Math.cos(a),Math.sin(a)]; }), star=(n,ri)=>Array.from({length:2*n},(_,i)=>{ const a=i/(2*n)*Math.PI*2, r=i%2?ri:1; return [r*Math.cos(a),r*Math.sin(a)]; });
  /* 네모 = 모서리가 앞인 마름모 (디렉터 12-24: 평면으로 보면 사각, 45° 돌린 마름모도 네모. 면이 앞인 정육면체 느낌은 둔탁) → 모든 모양이 꼭짓점이 앞 */
  return [poly(5),null,poly(3),star(4,.42),star(5,.45),poly(4),poly(8),poly(6)][t]||null; }
/* 방패(원형 검)도 말 모양 (디렉터 12-23): 테두리를 N 칸으로, 꼭짓점은 꼭 지나게 (모서리 안 깎이게). 앞 = 말이 보는 쪽 pHead. 원은 동그라미 그대로 */
function shieldPath(x,z,r,N,t=sel){ const P=pieceShape(t); if(!P) return null; const n=P.length, len=P.map((a,i)=>{ const b=P[(i+1)%n]; return Math.hypot(b[0]-a[0],b[1]-a[1]); }), L=len.reduce((a,b)=>a+b,0);
  const cnt=len.map(l=>Math.max(1,Math.floor(N*l/L))); let left=N-cnt.reduce((a,b)=>a+b,0); for(let i=0;left>0;i=(i+1)%n,left--) cnt[i]++;
  const h=typeof pHead==='number'?pHead:0, c=Math.cos(h), s=Math.sin(h), out=[];
  P.forEach((a,i)=>{ const b=P[(i+1)%n]; for(let k=0;k<cnt[i];k++){ const f=k/cnt[i], dn=t===5?1-(SHDENT[i]||0)*Math.sin(Math.PI*f):1, px=(a[0]+(b[0]-a[0])*f)*r*dn, pz=(a[1]+(b[1]-a[1])*f)*r*dn; out.push([x+px*c-pz*s,z+px*s+pz*c]); } });   /* 네모 면 휨 (SHDENT) */
  out.push(out[0].slice()); return out; }
/* 네모(유노) 방패 = 밀치기 (디렉터 12-24): 모서리가 앞인 마름모의 닿은 면 바깥쪽(대각선)으로 밀어냄 → 앞에서 받으면 좌우로 갈라짐. 지구 쪽으로 밀어 넣을 수도 있음. 큰 운석일수록 덜 밀림 */
/* 08:24 디렉터: 스프링처럼 — 면이 안으로 휘어 들어가며 운석을 hold 초 붙잡았다가, 탁 펴지며 면 바깥 대각선으로 튕김 */
const SHPEND=[], SHDENT=[0,0,0,0], SHDENTT=[9,9,9,9];
function shieldShove(m){ if(!SHOVE.on||m.dead||SHPEND.some(p=>p.m===m)) return; let rel=Math.atan2(m.p.z-PL.z,m.p.x-PL.x)-pHead; rel=((rel%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
  const q=Math.floor(rel/(Math.PI/2))%4; SHPEND.push({m,q,t:SHOVE.hold}); SHDENTT[q]=0; SHOVESTAT.n++; }
function shoveStep(dt){
  for(let i=0;i<4;i++){ SHDENTT[i]+=dt; const s=SHDENTT[i]/SHOVE.hold; SHDENT[i]=s<1?SHOVE.dent*Math.sin(s*Math.PI/2):s<2.5?SHOVE.dent*Math.cos((s-1)*Math.PI*1.25)*Math.exp(-(s-1)*2.2):0; }   /* 눌림 → 펴지며 살짝 바깥으로 넘쳤다 제자리 */
  for(let i=SHPEND.length-1;i>=0;i--){ const p=SHPEND[i], m=p.m; p.t-=dt;
    if(m.dead||sel!==5){ SHPEND.splice(i,1); continue; }
    if(p.t>0){ m.kick.set(-m.v.x*.9,0,-m.v.z*.9); continue; }   /* 붙잡힘: 거의 멈춤 */
    const a=pHead+(p.q+.5)*(Math.PI/2), sp=SHOVE.sp/Math.max(SHOVE.massMin,bladeMass(m)); m.kick.set(Math.cos(a)*sp,0,Math.sin(a)*sp); m.kickBy=player; SHPEND.splice(i,1); } }
const SHOVESTAT={n:0};
/* 원(여울) 방패 = 파동 (디렉터 12-24): 방패를 펼친 동안 gap 초마다 중심에서 동그란 파동이 퍼지며 닿는 운석에 피해만 (밀지 않음). 원 탄 카드 하나마다 파동 한 줄 더 (최대 max) */
const RWAVES=[]; let rwaveT=0; const RWSTAT={fronts:0,hits:0};
function ringWaveStep(dt){
  const on=sel===1&&cycleRing()&&WPN.c>0&&Object.values(weaponStrokes).some(s=>s.group.visible);
  if(on){ rwaveT-=dt; if(rwaveT<=0){ rwaveT=RWAVE.gap; const n=Math.min(RWAVE.max,1+GAME.gains.filter(g=>g.id===1).length), R=WPNCYCLE.ringR*RWAVE.reach;
      for(let i=0;i<n;i++) RWAVES.push({x:PL.x,z:PL.z,t:-i*RWAVE.stagger,R,hit:new Set(),fx:false}); } } else rwaveT=0;
  for(let i=RWAVES.length-1;i>=0;i--){ const w=RWAVES[i]; w.t+=dt; if(w.t<0) continue;
    if(!w.fx){ w.fx=true; RWSTAT.fronts++; ringFx(new THREE.Vector3(w.x,1.2,w.z),TYPES[1].c,w.R,RWAVE.life,'boom'); }
    const q=Math.min(1,w.t/RWAVE.life), r=.5+w.R*Math.sqrt(q);
    for(const m of M){ if(m.dead||w.hit.has(m)) continue; const d=Math.hypot(m.p.x-w.x,m.p.z-w.z); if(Math.abs(d-r)<m.r*.55+RWAVE.width){ w.hit.add(m); const ow=CUR; CUR=player; hitMeteor(m,manualUnit()*RWAVE.k); CUR=ow; RWSTAT.hits++; } }
    if(q>=1) RWAVES.splice(i,1); } }
const OVKSTAT={n:0,hits:0};
/* 자기 탄 성질 (근접 자탄과 같게): 세모 관통 · 원 튕김 · 육각 폭발 */
const kidOpt=(t,o)=>Object.assign(o,{kp:t===2?WPNKID.pierce:0,kb:t===1?WPNKID.bounce:0,boom:t===7});
function ovkSpray(m,over){ const k=Math.min(OVK.max,Math.round(over*OVK.k)); if(k<1) return; OVKSTAT.n+=k; OVKSTAT.hits++;
  const bb=bundles(k,bsOf(k)), a0=Math.atan2(m.p.z-PL.z,m.p.x-PL.x), from=new THREE.Vector3(m.p.x,1.2,m.p.z), ow=CUR; CUR=player;
  bb.forEach((nn,j)=>{ const a=a0+(j-(bb.length-1)/2)*OVK.fan; spawnBullet(sel,from,new THREE.Vector3(Math.cos(a),0,Math.sin(a)),kidOpt(sel,{kid:true,noJit:true,n:nn,sp:WPNCFG.kidSp,life:WPNCFG.kidLife})); });
  CUR=ow; }
function setSkill(k,t=sel){ if(!SKILLS.list[t].includes(k)) return; SKSAVE[t]=k; try{ localStorage.setItem('uju_skill',JSON.stringify(SKSAVE)); }catch(e){} }   /* 고르기 화면(hud.js selDraw)의 special 줄에서 바꿈 */
