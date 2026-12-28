// 8인 모드 AI 동료: 각자 탄 하나, 지구 둘레 자기 구역(45°씩)을 지킴. 거리 두고 옆으로 움직이며 싸우고, 멀거나 탄 떨어지면 부스터. 자기가 부순 운석으로 레벨업 → 본 탄 주입 (크기·연사가 큼)
// 운석에 맞으면 레벨 1 깎임 (0.9초 무적), 죽지는 않음. 숫자는 data/balance.js 의 AICFG
const AITYPE=[2,4,5,1,0,7,6];   /* AI 7명 탄 (scene.js AIDEF 순서: 세모·별·네모·원·오각·육각·팔각) */
let botRound=0;
const botHistory=[];
const BOTTEST={active:false,total:0,done:0,show:false};
function botTestStart(){
  botHistory.length=0;
  Object.assign(BOTTEST,{active:true,total:BOT_MODES.length*3,done:0});
  GAME.players=8;
  menuHide(); hudShow(); gameStart();
}
function botRecord(){
  if(!BOTTEST.active||SWEEP.active) return;
  const row=AI.filter(a=>a.game).map(a=>({type:a.t,strategy:a.mode,kills:a.kills,
    level:a.lv,attached:a.gains.filter(g=>g.mode==='attach').length,
    mixed:a.gains.filter(g=>g.mode==='merge').length}));
  if(row.length) botHistory.push({seconds:SIMT,bots:row});
}
function botResultHtml(){
  if(!BOTTEST.show) return ''; BOTTEST.show=false;
  const rows=botHistory.flatMap(r=>r.bots.map(b=>({...b,seconds:r.seconds})));
  if(!rows.length) return '';
  const by=BOT_MODES.map((name,i)=>{
    const list=rows.filter(r=>r.strategy===i);
    const mean=k=>list.length?(list.reduce((s,r)=>s+r[k],0)/list.length).toFixed(1):'–';
    const rate=list.length?(list.reduce((s,r)=>s+r.kills*60/Math.max(1,r.seconds),0)/list.length).toFixed(1):'–';
    return `<tr><td>${name}</td><td>${list.length}</td><td>${rate}</td>`+
      `<td>${mean('level')}</td><td>${mean('attached')}</td></tr>`;
  }).join('');
  const latest=botHistory[botHistory.length-1].bots.map(r=>
    `<tr><td>${TYPES[r.type].n}</td><td>${BOT_MODES[r.strategy]}</td>`+
    `<td>${r.kills}</td><td>${r.level}</td><td>${r.attached}</td></tr>`).join('');
  return `<h3>AI 전략 비교 · ${botHistory.length}판</h3>`+
    `<p>한 판당 각 탄종의 전략을 바꿔 배정해. 사람의 격추는 표에서 제외.</p>`+
    `<table class="bench"><tr><th>전략</th><th>참가</th><th>격추/분</th><th>평균 Lv</th><th>평균 부착</th></tr>${by}</table>`+
    `<details><summary>이번 판 탄종별 결과</summary><table class="bench">`+
    `<tr><th>탄</th><th>전략</th><th>격추</th><th>Lv</th><th>부착</th></tr>${latest}</table></details>`+
    `<button id="botExport">결과 JSON 저장</button>`;
}
function aiStart(n){ AI.forEach((a,i)=>{ const on=i<n-1; a.o.visible=on; a.game=on; if(!on) return;
  const ang=(i+1)*Math.PI*2/8+Math.atan2(PL.z,PL.x);
  const pool=AITYPE.concat([3]).filter(t=>t!==sel);   /* 12-28 20:19 디렉터: 다인 플레이 때 내 말과 같은 말 안 나오게 (8종에서 내 말 빼고 차례로) */
  Object.assign(a,{t:pool[i],lv:0,xp:0,gains:[],kills:0,mode:(i+botRound)%BOT_MODES.length,
    home:ang,inv:1,cd:Math.random()*.5,vx:undefined}); if(typeof aiArt==='function') aiArt(a,a.t);
  a.o.userData.tank=null;
  a.o.position.set(Math.cos(ang)*AICFG.homeR,1.2,Math.sin(ang)*AICFG.homeR);
  aiGrow(a); }); botRound++; }
function aiStop(){ AI.forEach(a=>{ a.game=false; a.o.userData.vol=0; }); }
// 게임 본체와 같은 성장식. 부착 총은 같은 탄 주입을 총 수에 따라 나눠 갖는다.
function aiGrow(a){
  const inj=new Array(8).fill(0), counts=new Array(8).fill(0);
  const attached=a.gains.filter(g=>g.mode==='attach');
  counts[a.t]++;
  for(const g of attached) counts[g.id]++;
  for(const g of a.gains) if(g.mode==='inject') inj[g.id]++;
  const scale=t=>1+GAIN*inj[t]/Math.pow(Math.max(1,counts[t]),SPLIT_EXP);
  const main=scale(a.t)+GAIN*a.gains.filter(g=>g.mode==='merge').length;
  const vol=BASE_V[a.t]*Math.pow(main,PER[a.t]);
  a.fr=Math.pow(main,1-PER[a.t]);
  Object.assign(a.o.userData,{t:a.t,vol,fr:a.fr,gains:a.gains});
  aiBuildAtt(a,attached,scale);
}
function aiBuildAtt(a,attached,scale){
  const u=a.o;
  for(const x of (u.userData.att||[])) u.remove(x.mesh);
  u.userData.att=[];
  for(const g of attached){
    const m=g.id===3?shuriken():mesh(GEO[g.id],MAT[g.id]);
    const p=hexPos(g.slot), d=hexDir(Math.floor(g.slot/4));
    m.position.set(p[0],0,p[1]); m.scale.setScalar(.6);
    m.userData.fdir=new THREE.Vector3(d[0],0,d[1]);
    u.add(m);
    const v=BASE_V[g.id]*Math.pow(scale(g.id),PER[g.id]);
    const fr=Math.pow(scale(g.id),1-PER[g.id]);
    const max=Math.max(1,Math.floor(START[g.id].ammo*v/BASE_V[g.id]));
    u.userData.att.push({t:g.id,slot:g.slot,mesh:m,vol:v,fr,max,
      cd:Math.random()*TYPES[g.id].cd,mag:{ammo:max,last:-9,rt:0}});
  }
}
function aiOffer(t){
  const other=TYPES.map((_,i)=>i).filter(i=>i!==t);
  const first=other.splice(Math.random()*other.length|0,1)[0];
  const second=other.splice(Math.random()*other.length|0,1)[0];
  return [t,first,second];
}
function aiMixInfo(u){
  const a=AI.find(q=>q.o===u&&q.game);
  if(!a) return null;
  const order=[a.t], counts=new Array(8).fill(0);
  counts[a.t]++;
  for(const g of a.gains) if(g.mode==='merge'||(g.mode==='inject'&&g.id===a.t)){
    counts[g.id]++;
    if(!order.includes(g.id)) order.push(g.id);
  }
  return order.length>1?{cnt:counts,ord:order}:null;
}
function aiXp(o,x){ const a=AI.find(q=>q.o===o&&q.game); if(!a) return; a.xp+=x;
  a.kills++;
  while(a.lv<gameMaxLv() && a.xp>=xpNeed(a.lv)){
    a.xp-=xpNeed(a.lv);
    const choice=botChoose(a.t,a.gains,a.mode,aiOffer(a.t),GAMECFG.attMax);
    a.gains.push(choice);
    a.lv++;
    aiGrow(a);
  }
}
// 앞질러 쏘기 (AI 자리 기준)
function aiLead(a,m){ const p=a.o.position, sp=TYPES[a.t].sp, vx=m.v.x+m.kick.x, vz=m.v.z+m.kick.z; let x=m.p.x, z=m.p.z;
  for(let i=0;i<3;i++){ const t=Math.hypot(x-p.x,z-p.z)/sp; x=m.p.x+vx*t; z=m.p.z+vz*t; } return new THREE.Vector3(x,0,z); }
function aiStep(dt){
  for(const a of AI){ if(!a.game) continue; if(a.dead) continue;   /* HP-001: 쓰러진 친구는 부활 기다림 (hp.js) */ const o=a.o, p=o.position; a.inv=Math.max(0,a.inv-dt); o.visible=a.inv<=0||Math.sin(SIMT*30)>0;
    if(a.vx===undefined) Object.assign(a,{vx:0,vz:0,side:Math.random()<.5?1:-1,sideT:0,fuel:1,boost:false,buf:0});
    /* 내 구역 안 운석 중 지구에 가장 가까운 것 */
    let best=null, bd=1e9; for(const m of M){ if(m.dead||m.bladeOnly) continue; const ma=Math.atan2(m.p.z,m.p.x); let da=Math.abs(Math.atan2(Math.sin(ma-a.home),Math.cos(ma-a.home)));
      if(!a.solo && da>AICFG.sector) continue; const r=Math.hypot(m.p.x,m.p.z); if(r<bd){ bd=r; best=m; } }
    const rg=TYPES[a.t].rg*Math.pow(Math.max(1,o.userData.vol/BASE_V[a.t]),RG_EXP)*RATER(a.t);
    /* 갈 곳: 운석이 있으면 지구 쪽으로 사거리 × keep 떨어진 자리 + 옆으로 왔다갔다, 없으면 구역 가운데 */
    let gx=Math.cos(a.home)*AICFG.homeR, gz=Math.sin(a.home)*AICFG.homeR;
    a.sideT-=dt; if(a.sideT<=0){ a.side=-a.side; a.sideT=AICFG.strafe[0]+Math.random()*(AICFG.strafe[1]-AICFG.strafe[0]); }
    if(best){ const kd=rg*AICFG.keep, r=Math.hypot(best.p.x,best.p.z)||1, ux=best.p.x/r, uz=best.p.z/r, k=Math.min(AICFG.homeR+12,Math.max(CTRL.minR+3,r-kd));   /* 너무 멀리 마중 나가지 않음 */
      a.sideS=(a.sideS||0)+(a.side-(a.sideS||0))*Math.min(1,dt*1.2); gx=ux*k-uz*a.sideS*kd*.3; gz=uz*k+ux*a.sideS*kd*.3; }   /* 옆걸음은 부드럽게 */
    if(typeof aiDodge==='function'){ const [ex,ez]=aiDodge(a,p); gx=p.x+(gx-p.x)+ex; gz=p.z+(gz-p.z)+ez; if(ex*ex+ez*ez>AIDODGE.boostAt) a.boost=a.fuel>.1; }   /* HP-001: 피하기 */
    const dx=gx-p.x, dz=gz-p.z, d=Math.hypot(dx,dz);
    /* 부스터: 갈 곳이 멀거나, 싸우는 중 탄이 바닥나면 (버프로 탄이 빨리 참) */
    /* 켜기: 멀거나 탄이 바닥 (연료 반 넘게 있을 때만) · 끄기: 가까워지고 탄이 반 넘게 찼거나 연료 바닥 */
    const tk=tankOf(o), need=cost(o.userData.vol,a.t);
    /* 탄 부족이면 적극 부스터 (부스터 = 탄통 빨리 참): 탄통이 lowAmmo 밑이면 켜고 okAmmo 까지 차면 끔 */
    const fill=tk.p/Math.max(1e-6,tankMax(o));
    if(AICFG.ammoBoost && !a.aboost && (fill<AICFG.lowAmmo||tk.p<need) && a.fuel>AICFG.ammoFuel) a.aboost=true;
    if(a.aboost && (fill>=AICFG.okAmmo || a.fuel<=0)) a.aboost=false;
    if(!a.boost && ((d>AICFG.boostFar && a.fuel>.5)||a.aboost||(best && tk.p<need && a.fuel>.95))) a.boost=true;
    if(a.boost && !a.aboost && ((d<AICFG.boostFar*.6 && (!best||tk.p>=need*2)) || a.fuel<=0)) a.boost=false;
    if(a.fuel<=0) a.boost=false;
    const boost=a.boost;
    if(boost) a.fuel=Math.max(0,a.fuel-dt*CTRL.boostDrain); else a.fuel=Math.min(1,a.fuel+dt*CTRL.boostRegen);
    a.bst=a.bst||{arm:false,t:0}; a.buf=buffStep(a.buf,boost,a.bst,a.t,dt);
    const top=AICFG.speed*(boost?AICFG.boostK:1), sp=Math.min(top,d*2), tx=d>.01?dx/d*sp:0, tz=d>.01?dz/d*sp:0, ax=tx-a.vx, az=tz-a.vz, al=Math.hypot(ax,az), st=AICFG.accel*(boost?2:1)*dt;
    if(al>st){ a.vx+=ax/al*st; a.vz+=az/al*st; } else { a.vx=tx; a.vz=tz; }
    p.x+=a.vx*dt; p.z+=a.vz*dt;
    const r=Math.hypot(p.x,p.z); if(r<CTRL.minR){ p.x*=CTRL.minR/r; p.z*=CTRL.minR/r; }
    p.y=1.2+Math.sin(SIMT*2+a.home)*.12;
    /* 쏘기: 들고 있는 탄만큼, 적당한 간격으로. 부스터 버프 중엔 더 많이 들고 더 빨리 참·쏨 */
    const fq=Math.sqrt(a.fr||1);
    a.cd-=dt;
    /* 경로 계산 조준: 지구에 가까운 운석부터 최대 AIM.cands 개를 실제 탄 길로 따져보고 맞을 것만 쏨 (안 맞으면 안 쏘고 탄 아낌) */
    let shot=null;
    if(a.cd<=0 && FIRE>0 && tk.p>=need){
      if(AIM.on){ const C=M.filter(m=>!m.dead && !m.bladeOnly && Math.hypot(m.p.x-p.x,m.p.z-p.z)<=rg*1.1+m.r).sort((u,v)=>Math.hypot(u.p.x,u.p.z)-Math.hypot(v.p.x,v.p.z)).slice(0,AIM.cands);
        for(const m of C){ if(!a.solo){ const ma=Math.atan2(m.p.z,m.p.x); if(Math.abs(Math.atan2(Math.sin(ma-a.home),Math.cos(ma-a.home)))>AICFG.sector*1.5) continue; }
          const r=aimPath(p,a.t,o.userData.vol,m); if(r.ok){ shot=new THREE.Vector3(r.x,0,r.z); break; } }
        if(!shot) a.cd=AIM.wait; }
      else if(best && Math.hypot(best.p.x-p.x,best.p.z-p.z)<=rg*1.1+best.r) shot=aiLead(a,best);
    }
    if(shot){
      const ow=CUR; CUR=o; fire(a.t,shot,o); CUR=ow;
      tk.p-=need; tk.last=SIMT;
      a.cd=TYPES[a.t].cd*AICFG.cdMul/FIRE/fq/bufK('fire',a.buf)*(o.userData.slow||1);
    }
    if(shot) o.rotation.y=Math.atan2(-(shot.x-p.x),-(shot.z-p.z)); else if(best) o.rotation.y=Math.atan2(-(best.p.x-p.x),-(best.p.z-p.z));
    /* 운석에 맞음 → 레벨 1 깎임 */
    if(a.inv<=0) for(const m of M){ if(m.dead) continue; if(Math.hypot(m.p.x-p.x,m.p.z-p.z)<m.r*.55+GAMECFG.hitR){
      if(HPCFG.on&&typeof horseHit==='function'){ if(DIFF!=='easy') horseHit({o,p,a},m); break; }   /* HP-001: 체력 */
      burst(m.p,'#ff6688',10,.8); removeMeteor(m);
      if(a.gains.length) a.gains.pop();
      a.lv=a.gains.length; aiGrow(a); a.inv=GAMECFG.invuln; break;
    } }
  } }
