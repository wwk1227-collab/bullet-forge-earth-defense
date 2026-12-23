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
  return [poly(5),null,poly(3),star(4,.42),star(5,.45),poly(4),poly(8),poly(6)][t]||null; }
const OVKSTAT={n:0,hits:0};
/* 자기 탄 성질 (근접 자탄과 같게): 세모 관통 · 원 튕김 · 육각 폭발 */
const kidOpt=(t,o)=>Object.assign(o,{kp:t===2?WPNKID.pierce:0,kb:t===1?WPNKID.bounce:0,boom:t===7});
function ovkSpray(m,over){ const k=Math.min(OVK.max,Math.round(over*OVK.k)); if(k<1) return; OVKSTAT.n+=k; OVKSTAT.hits++;
  const bb=bundles(k,bsOf(k)), a0=Math.atan2(m.p.z-PL.z,m.p.x-PL.x), from=new THREE.Vector3(m.p.x,1.2,m.p.z), ow=CUR; CUR=player;
  bb.forEach((nn,j)=>{ const a=a0+(j-(bb.length-1)/2)*OVK.fan; spawnBullet(sel,from,new THREE.Vector3(Math.cos(a),0,Math.sin(a)),kidOpt(sel,{kid:true,noJit:true,n:nn,sp:WPNCFG.kidSp,life:WPNCFG.kidLife})); });
  CUR=ow; }
function setSkill(k,t=sel){ if(!SKILLS.list[t].includes(k)) return; SKSAVE[t]=k; try{ localStorage.setItem('uju_skill',JSON.stringify(SKSAVE)); }catch(e){} }   /* 고르기 화면(hud.js selDraw)의 special 줄에서 바꿈 */
