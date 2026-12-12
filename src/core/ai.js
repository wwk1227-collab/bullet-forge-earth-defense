// 8인 모드 AI 동료: 각자 탄 하나, 지구 둘레 자기 구역(45°씩)을 지킴. 자기가 부순 운석으로 레벨업 → 본 탄 주입 (크기·연사가 큼)
// 운석에 맞으면 레벨 1 깎임 (0.9초 무적), 죽지는 않음. 숫자는 data/balance.js 의 AICFG
const AITYPE=[2,4,5,1,0,7,6];   /* AI 7명 탄 (scene.js AIDEF 순서: 세모·별·네모·원·오각·육각·팔각) */
function aiStart(n){ AI.forEach((a,i)=>{ const on=i<n-1; a.o.visible=on; a.game=on; if(!on) return;
  const ang=(i+1)*Math.PI*2/8+Math.atan2(PL.z,PL.x); Object.assign(a,{t:AITYPE[i],lv:0,xp:0,home:ang,inv:1,cd:Math.random()*.5});
  a.o.position.set(Math.cos(ang)*AICFG.homeR,1.2,Math.sin(ang)*AICFG.homeR); aiGrow(a); }); }
function aiStop(){ AI.forEach(a=>{ a.game=false; a.o.userData.vol=0; }); }
// 레벨 → 크기·연사 (본 탄만 주입하는 셈)
function aiGrow(a){ const m=1+GAIN*a.lv, P=PER[a.t]; a.o.userData.vol=BASE_V[a.t]*Math.pow(m,P); a.fr=Math.pow(m,1-P); }
function aiXp(o,x){ const a=AI.find(q=>q.o===o&&q.game); if(!a) return; a.xp+=x;
  while(a.lv<gameMaxLv() && a.xp>=xpNeed(a.lv)){ a.xp-=xpNeed(a.lv); a.lv++; aiGrow(a); } }
// 앞질러 쏘기 (AI 자리 기준)
function aiLead(a,m){ const p=a.o.position, sp=TYPES[a.t].sp, vx=m.v.x+m.kick.x, vz=m.v.z+m.kick.z; let x=m.p.x, z=m.p.z;
  for(let i=0;i<3;i++){ const t=Math.hypot(x-p.x,z-p.z)/sp; x=m.p.x+vx*t; z=m.p.z+vz*t; } return new THREE.Vector3(x,0,z); }
function aiStep(dt){
  for(const a of AI){ if(!a.game) continue; const o=a.o, p=o.position; a.inv=Math.max(0,a.inv-dt); o.visible=a.inv<=0||Math.sin(SIMT*30)>0;
    /* 내 구역 안 운석 중 지구에 가장 가까운 것 */
    let best=null, bd=1e9; for(const m of M){ if(m.dead) continue; const ma=Math.atan2(m.p.z,m.p.x); let da=Math.abs(Math.atan2(Math.sin(ma-a.home),Math.cos(ma-a.home)));
      if(da>AICFG.sector) continue; const r=Math.hypot(m.p.x,m.p.z); if(r<bd){ bd=r; best=m; } }
    /* 갈 곳: 운석이 있으면 운석과 지구 사이 (사거리 안쪽), 없으면 구역 가운데 */
    let gx=Math.cos(a.home)*AICFG.homeR, gz=Math.sin(a.home)*AICFG.homeR;
    if(best){ const rg=TYPES[a.t].rg*Math.pow(Math.max(1,o.userData.vol/BASE_V[a.t]),RG_EXP)*.7, r=Math.hypot(best.p.x,best.p.z)||1, ux=best.p.x/r, uz=best.p.z/r, k=Math.max(CTRL.minR+3,r-rg);
      gx=ux*k; gz=uz*k; }
    const dx=gx-p.x, dz=gz-p.z, d=Math.hypot(dx,dz); if(d>.3){ const s=Math.min(d,AICFG.speed*dt); p.x+=dx/d*s; p.z+=dz/d*s; }
    const r=Math.hypot(p.x,p.z); if(r<CTRL.minR){ p.x*=CTRL.minR/r; p.z*=CTRL.minR/r; }
    p.y=1.2+Math.sin(SIMT*2+a.home)*.12;
    /* 쏘기 */
    a.cd-=dt; if(best && a.cd<=0 && FIRE>0){ const ow=CUR; CUR=o; fire(a.t,aiLead(a,best),o); CUR=ow; a.cd=TYPES[a.t].cd/FIRE/a.fr; }
    if(best) o.rotation.y=Math.atan2(-(best.p.x-p.x),-(best.p.z-p.z));
    /* 운석에 맞음 → 레벨 1 깎임 */
    if(a.inv<=0) for(const m of M){ if(m.dead) continue; if(Math.hypot(m.p.x-p.x,m.p.z-p.z)<m.r*.55+GAMECFG.hitR){ burst(m.p,'#ff6688',10,.8); removeMeteor(m); a.lv=Math.max(0,a.lv-1); aiGrow(a); a.inv=GAMECFG.invuln; break; } }
  } }
