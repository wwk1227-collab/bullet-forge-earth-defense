// 8인 모드 AI 동료: 각자 탄 하나, 지구 둘레 자기 구역(45°씩)을 지킴. 거리 두고 옆으로 움직이며 싸우고, 멀거나 탄 떨어지면 부스터. 자기가 부순 운석으로 레벨업 → 본 탄 주입 (크기·연사가 큼)
// 운석에 맞으면 레벨 1 깎임 (0.9초 무적), 죽지는 않음. 숫자는 data/balance.js 의 AICFG
const AITYPE=[2,4,5,1,0,7,6];   /* AI 7명 탄 (scene.js AIDEF 순서: 세모·별·네모·원·오각·육각·팔각) */
function aiStart(n){ AI.forEach((a,i)=>{ const on=i<n-1; a.o.visible=on; a.game=on; if(!on) return;
  const ang=(i+1)*Math.PI*2/8+Math.atan2(PL.z,PL.x); Object.assign(a,{t:AITYPE[i],lv:0,xp:0,home:ang,inv:1,cd:Math.random()*.5,vx:undefined});
  a.o.position.set(Math.cos(ang)*AICFG.homeR,1.2+wellY(Math.cos(ang)*AICFG.homeR,Math.sin(ang)*AICFG.homeR),Math.sin(ang)*AICFG.homeR); aiGrow(a); }); }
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
    if(a.vx===undefined) Object.assign(a,{vx:0,vz:0,side:Math.random()<.5?1:-1,sideT:0,fuel:1,boost:false,buf:0,ammo:AICFG.mag});
    /* 내 구역 안 운석 중 지구에 가장 가까운 것 */
    let best=null, bd=1e9; for(const m of M){ if(m.dead) continue; const ma=Math.atan2(m.p.z,m.p.x); let da=Math.abs(Math.atan2(Math.sin(ma-a.home),Math.cos(ma-a.home)));
      if(da>AICFG.sector) continue; const r=Math.hypot(m.p.x,m.p.z); if(r<bd){ bd=r; best=m; } }
    const rg=TYPES[a.t].rg*Math.pow(Math.max(1,o.userData.vol/BASE_V[a.t]),RG_EXP);
    /* 갈 곳: 운석이 있으면 지구 쪽으로 사거리 × keep 떨어진 자리 + 옆으로 왔다갔다, 없으면 구역 가운데 */
    let gx=Math.cos(a.home)*AICFG.homeR, gz=Math.sin(a.home)*AICFG.homeR;
    a.sideT-=dt; if(a.sideT<=0){ a.side=-a.side; a.sideT=AICFG.strafe[0]+Math.random()*(AICFG.strafe[1]-AICFG.strafe[0]); }
    if(best){ const kd=rg*AICFG.keep, r=Math.hypot(best.p.x,best.p.z)||1, ux=best.p.x/r, uz=best.p.z/r, k=Math.min(AICFG.homeR+12,Math.max(CTRL.minR+3,r-kd));   /* 너무 멀리 마중 나가지 않음 */
      a.sideS=(a.sideS||0)+(a.side-(a.sideS||0))*Math.min(1,dt*1.2); gx=ux*k-uz*a.sideS*kd*.3; gz=uz*k+ux*a.sideS*kd*.3; }   /* 옆걸음은 부드럽게 */
    const dx=gx-p.x, dz=gz-p.z, d=Math.hypot(dx,dz);
    /* 부스터: 갈 곳이 멀거나, 싸우는 중 탄이 바닥나면 (버프로 탄이 빨리 참) */
    /* 켜기: 멀거나 탄이 바닥 (연료 반 넘게 있을 때만) · 끄기: 가까워지고 탄이 반 넘게 찼거나 연료 바닥 */
    const capN=AICFG.mag*bufK('cap',a.buf);
    if(!a.boost && ((d>AICFG.boostFar && a.fuel>.5)||(best && a.ammo<1 && a.fuel>.95))) a.boost=true;
    if(a.boost && ((d<AICFG.boostFar*.6 && (!best||a.ammo>=2)) || a.fuel<=0)) a.boost=false;
    const boost=a.boost;
    if(boost) a.fuel=Math.max(0,a.fuel-dt*CTRL.boostDrain); else a.fuel=Math.min(1,a.fuel+dt*CTRL.boostRegen);
    a.buf=boost?Math.min(1,a.buf+dt*BOOSTBUF.up):Math.max(0,a.buf-dt*BOOSTBUF.down);
    const top=AICFG.speed*(boost?AICFG.boostK:1), sp=Math.min(top,d*2), tx=d>.01?dx/d*sp:0, tz=d>.01?dz/d*sp:0, ax=tx-a.vx, az=tz-a.vz, al=Math.hypot(ax,az), st=AICFG.accel*(boost?2:1)*dt;
    if(al>st){ a.vx+=ax/al*st; a.vz+=az/al*st; } else { a.vx=tx; a.vz=tz; }
    p.x+=a.vx*dt; p.z+=a.vz*dt;
    const r=Math.hypot(p.x,p.z); if(r<CTRL.minR){ p.x*=CTRL.minR/r; p.z*=CTRL.minR/r; }
    p.y=1.2+Math.sin(SIMT*2+a.home)*.12+wellY(p.x,p.z);
    /* 쏘기: 들고 있는 탄만큼, 적당한 간격으로. 부스터 버프 중엔 더 많이 들고 더 빨리 참·쏨 */
    const fq=Math.sqrt(a.fr||1), cap=capN;
    a.ammo=Math.min(cap,a.ammo+AICFG.refill*fq*bufK('pump',a.buf)*dt);
    a.cd-=dt; if(best && a.cd<=0 && FIRE>0 && a.ammo>=1 && Math.hypot(best.p.x-p.x,best.p.z-p.z)<=rg*1.1+best.r){ const ow=CUR; CUR=o; fire(a.t,aiLead(a,best),o); CUR=ow; a.ammo-=1; a.cd=TYPES[a.t].cd*AICFG.cdMul/FIRE/fq/bufK('fire',a.buf); }
    if(best) o.rotation.y=Math.atan2(-(best.p.x-p.x),-(best.p.z-p.z));
    /* 운석에 맞음 → 레벨 1 깎임 */
    if(a.inv<=0) for(const m of M){ if(m.dead) continue; if(Math.hypot(m.p.x-p.x,m.p.z-p.z)<m.r*.55+GAMECFG.hitR){ burst(m.p,'#ff6688',10,.8); removeMeteor(m); a.lv=Math.max(0,a.lv-1); aiGrow(a); a.inv=GAMECFG.invuln; break; } }
  } }
