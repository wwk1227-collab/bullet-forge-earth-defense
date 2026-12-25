/* HP-001 말 체력 + 운석이 말 공격 (디렉터 2026-12-25 17:07~17:18)
   말 체력 4칸 (말 밑 줄에 네 눈금). 운석에 부딪히면 말만 튕겨 나가고 한 칸 깎임 (운석은 그대로, 몸통으로 지우기 없음). 카드는 안 빠짐.
   깎인 피는 지구 근처(HPCFG.regenR)에 있으면 천천히 참. 다 깎이면 5초 뒤 지구 옆에서 부활, 또는 카드 한 장 내고 바로 부활. 게임 오버는 지구만.
   MATK (시험 스위치 '운석이 말 공격'): 특수 운석만 근처 말에게 돌진, 코어에서 운석탄 두 가지 —
   ① 빨갛게 변한 뒤 빠른 탄 한 발 ② 돌 몇 개를 토함 → 목표 찾는 동안 무적 → 운석탄이 되어 보통 속도로 날아옴. 깨질 때 뱉는 운석탄도 지구 대신 말을 노림.
   스위치를 끄면 예전처럼 운석탄은 지구로. 난이도별 공격 빈도 MATK.k (이지는 돌진만) */
const HPSTAT={hit:0,die:0,revive:0,reviveCard:0,fast:0,spit:0,regen:0};
const isSpecialMet=m=>!!(m&&m.mx&&m.mx!=='rvb'&&m.mx!=='shard'&&typeof METX!=='undefined'&&METX[m.mx==='tangoB'?'tango':m.mx]);
function horses(){ const H=[]; if(GAME.on&&!GAME.dead) H.push({o:player,p:PL,me:true}); for(const a of AI) if(a.game&&!a.dead) H.push({o:a.o,p:a.o.position,a}); return H; }
function nearestHorse(x,z,R){ let b=null, bd=R; for(const h of horses()){ const d=Math.hypot(h.p.x-x,h.p.z-z); if(d<bd){ bd=d; b=h; } } return b; }
function hpReset(){ GAME.hp=HPCFG.max; GAME.dead=false; GAME.hpT=0; for(const a of AI){ a.hp=HPCFG.max; a.dead=false; a.hpT=0; } }
/* 맞음: 말만 튕겨 나가고 한 칸 (운석탄은 사라짐) */
function horseHit(h,m){ if(!h||!m) return;
  const dx=h.p.x-m.p.x, dz=h.p.z-m.p.z, d=Math.hypot(dx,dz)||1;
  if(m.mx==='rvb'){ burst(m.p,'#ffb199',8,.8); removeMeteor(m); } else { m.flash=1; }
  burst(new THREE.Vector3(h.p.x-dx/d*1.2,1.2,h.p.z-dz/d*1.2),'#ff6688',12,.9);
  if(h.me){ PLKICK.set(dx/d*HPCFG.bounce,0,dz/d*HPCFG.bounce); if(GAME.practice){ GAME.inv=1; return; }
    GAME.hp=Math.max(0,(GAME.hp??HPCFG.max)-1); GAME.inv=HPCFG.inv; GAME.hpT=0; HPSTAT.hit++; if(GAME.hp<=0) horseDie(h); }
  else { const a=h.a; a.vx=(a.vx||0)+dx/d*HPCFG.bounce; a.vz=(a.vz||0)+dz/d*HPCFG.bounce; a.hp=Math.max(0,(a.hp??HPCFG.max)-1); a.inv=HPCFG.inv; a.hpT=0; HPSTAT.hit++; if(a.hp<=0) horseDie(h); } }
function horseDie(h){ HPSTAT.die++; burst(new THREE.Vector3(h.p.x,1.2,h.p.z),'#ff6688',24,1.4);
  if(h.me){ GAME.dead=true; GAME.deadT=SIMT+HPCFG.respawn; player.visible=false; } else { h.a.dead=true; h.a.deadT=SIMT+HPCFG.respawn; h.a.o.visible=false; } }
function horseRevive(me,a,card){ const P=me?PL:a.o.position, ang=Math.atan2(P.z,P.x), r=CTRL.minR+HPCFG.spawnR;
  P.x=Math.cos(ang)*r; P.z=Math.sin(ang)*r; HPSTAT.revive++; if(card) HPSTAT.reviveCard++;
  if(me){ GAME.dead=false; GAME.hp=HPCFG.max; GAME.inv=HPCFG.reviveInv; GAME.hpT=0; player.visible=true; PLKICK.set(0,0,0); }
  else { a.dead=false; a.hp=HPCFG.max; a.inv=HPCFG.reviveInv; a.hpT=0; a.o.visible=true; a.vx=0; a.vz=0; }
  burst(new THREE.Vector3(P.x,1.2,P.z),'#9fffc8',18,1.1); }
function reviveByCard(){ if(!GAME.dead||!GAME.gains.length) return; GAME.gains.pop(); GAME.lv--; applyGains(); hudGrid(); horseRevive(true,null,true); }
/* 체력 줄: 말 밑에 가는 줄 + 네 눈금 */
const HPBARS=new Map();
function hpBar(o){ let g=HPBARS.get(o); if(g) return g; g=new THREE.Group(); const base=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.1),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.35,depthTest:false}));
  base.rotation.x=-Math.PI/2; g.add(base); g.ticks=[];
  for(let i=0;i<HPCFG.max;i++){ const t=new THREE.Mesh(new THREE.PlaneGeometry(.68,.34),new THREE.MeshBasicMaterial({color:'#8dffb8',transparent:true,depthTest:false})); t.rotation.x=-Math.PI/2; t.position.x=(i-(HPCFG.max-1)/2)*.84; g.add(t); g.ticks.push(t); }
  g.children.forEach(c=>c.renderOrder=20); scene.add(g); HPBARS.set(o,g); return g; }
function hpBarSet(o,P,hp,show){ const g=hpBar(o); g.visible=show; if(!show) return; g.position.set(P.x,1.45,P.z+HPCFG.barZ);
  g.ticks.forEach((t,i)=>{ const on=i<hp; t.material.color.set(on?(hp<=1?'#ff7a7a':'#8dffb8'):'#2a3350'); t.material.opacity=on?.95:.6; }); }
/* 카드 내고 부활 버튼 */
let HPBTN=null;
function hpBtn(){ if(HPBTN) return HPBTN; const b=document.createElement('button'); b.id='hpRevive';
  b.style.cssText='position:fixed;z-index:25;left:50%;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 120px);transform:translateX(-50%);padding:12px 18px;border-radius:14px;border:1px solid rgba(255,255,255,.45);background:rgba(20,30,70,.85);color:#fff;font:600 15px system-ui;display:none';
  b.addEventListener('click',e=>{ e.stopPropagation(); reviveByCard(); }); document.body.appendChild(b); HPBTN=b; return b; }
/* 특수 운석이 쏘는 운석탄 하나 */
function matkBullet(x,z,vx,vz,seek){ if(typeof rvbMat==='undefined') return null; const s=spawnMeteor('comet',{quiet:true}); s.mx='rvb'; s.bladeOnly=true; s.p.set(x,1.2,z);
  s.r=RVB.r; s.size=2; s.hp=1; s.hpMax=1; s.lv=1; s.sp=0; s.edmg=RVB.edmg; s.armor=false; s.v.set(vx,0,vz); s.aimed=true; if(seek){ s.seekUntil=SIMT+MATK.seekT; s.invT=s.seekUntil; }
  s.trail.forEach(t=>{scene.remove(t);t.material.dispose();}); s.trail.length=0; s.o.material.dispose(); s.o.material=rvbMat.clone(); s.o.scale.setScalar(RVB.r); fireOn(s,Infinity,'red'); return s; }
function hpStep(dt){
  if(!GAME.on||GAME.over) { if(HPBTN) HPBTN.style.display='none'; for(const g of HPBARS.values()) g.visible=false; return; }
  /* 부활 */
  if(GAME.dead){ player.visible=false; if(SIMT>=GAME.deadT) horseRevive(true,null,false); }
  for(const a of AI) if(a.game&&a.dead){ a.o.visible=false; if(SIMT>=a.deadT) horseRevive(false,a,false); }
  const b=hpBtn(); if(GAME.dead){ b.style.display='block'; const n=Math.ceil(GAME.deadT-SIMT); b.textContent=GAME.gains.length?`카드 1장 내고 바로 부활 (${n}초 뒤 자동)`:`부활까지 ${n}초`; b.disabled=!GAME.gains.length; } else b.style.display='none';
  /* 지구 근처에서 천천히 회복 */
  const regen=(o,P,get,set)=>{ if(Math.hypot(P.x,P.z)>HPCFG.regenR||get().hp>=HPCFG.max){ get().hpT=0; return; } const s=get(); s.hpT=(s.hpT||0)+dt; if(s.hpT>=HPCFG.regenT){ s.hpT=0; s.hp++; HPSTAT.regen++; burst(new THREE.Vector3(P.x,1.2,P.z),'#8dffb8',6,.5); } };
  if(!GAME.dead) regen(player,PL,()=>GAME);
  for(const a of AI) if(a.game&&!a.dead) regen(a.o,a.o.position,()=>a);
  hpBarSet(player,PL,GAME.hp??HPCFG.max,!GAME.dead&&DIFF!=='easy');
  for(const a of AI) hpBarSet(a.o,a.o.position,a.hp??HPCFG.max,a.game&&!a.dead&&DIFF!=='easy');
  /* 운석이 말 공격 */
  const K=MATK.k[DIFF]??1;
  for(const m of M){ if(m.dead) continue;
    if(m.mx==='rvb'){
      if(m.seekUntil){ if(SIMT<m.seekUntil){ m.v.multiplyScalar(Math.exp(-3*dt)); continue; }   /* 목표 찾는 동안 무적 · 제자리 */
        m.seekUntil=0; const h=nearestHorse(m.p.x,m.p.z,MATK.seekR); if(h){ const dx=h.p.x-m.p.x, dz=h.p.z-m.p.z, d=Math.hypot(dx,dz)||1; m.v.set(dx/d*MATK.rvbSp,0,dz/d*MATK.rvbSp); } else { const d=Math.hypot(m.p.x,m.p.z)||1; m.v.set(-m.p.x/d*RVB.sp,0,-m.p.z/d*RVB.sp); } continue; }
      if(!m.aimed){ m.aimed=true; if(MATK.on){ const h=nearestHorse(m.p.x,m.p.z,MATK.seekR); if(h){ const dx=h.p.x-m.p.x, dz=h.p.z-m.p.z, d=Math.hypot(dx,dz)||1; m.v.set(dx/d*MATK.rvbSp,0,dz/d*MATK.rvbSp); } } }   /* 깨질 때 뱉는 운석탄도 말을 노림 */
      continue; }
    if(!MATK.on||!isSpecialMet(m)) continue;
    const h=nearestHorse(m.p.x,m.p.z,MATK.aggroR+m.r); if(!h){ m.telUntil=0; continue; }
    /* 돌진 */
    if(!(m.stun>0)){ const dx=h.p.x-m.p.x, dz=h.p.z-m.p.z, d=Math.hypot(dx,dz)||1, st=Math.min(Math.max(0,d-m.r*.5),MATK.chargeSp*dt); m.p.x+=dx/d*st; m.p.z+=dz/d*st; }
    if(K<=0) continue;
    /* ① 빨갛게 → 빠른 탄 */
    if(m.fT===undefined){ m.fT=SIMT+MATK.fastEvery*Math.random()/K; m.sT=SIMT+MATK.spitEvery*(.5+Math.random())/K; }
    if(!m.telUntil&&SIMT>=m.fT){ m.telUntil=SIMT+MATK.telT; fireOn(m,MATK.telT,'red'); m.fT=SIMT+MATK.fastEvery/K; }
    if(m.telUntil&&SIMT>=m.telUntil){ m.telUntil=0; const dx=h.p.x-m.p.x, dz=h.p.z-m.p.z, d=Math.hypot(dx,dz)||1; matkBullet(m.p.x,m.p.z,dx/d*MATK.fastSp,dz/d*MATK.fastSp,false); HPSTAT.fast++; }
    /* ② 돌 토하기 → 무적으로 목표 찾고 → 운석탄 */
    if(SIMT>=m.sT){ m.sT=SIMT+MATK.spitEvery/K; for(let i=0;i<MATK.spitN;i++){ const a=Math.random()*Math.PI*2; matkBullet(m.p.x+Math.cos(a)*m.r*.5,m.p.z+Math.sin(a)*m.r*.5,Math.cos(a)*MATK.spitSp,Math.sin(a)*MATK.spitSp,true); } HPSTAT.spit++; burst(m.p,'#ff7a5a',10,.8); } } }
/* AI 피하기: 날아오는 운석탄·돌진하는 특수 운석을 옆으로 비켜 감 (갈 곳에 더함) */
function aiDodge(a,p){ let x=0, z=0; for(const m of M){ if(m.dead) continue; const rvb=m.mx==='rvb'; if(!rvb&&!(MATK.on&&isSpecialMet(m))) continue;
    const dx=p.x-m.p.x, dz=p.z-m.p.z, d=Math.hypot(dx,dz)||1, R=rvb?AIDODGE.rvbR:AIDODGE.metR+m.r; if(d>R) continue; const w=(R-d)/R;
    if(rvb&&m.v){ const vl=Math.hypot(m.v.x,m.v.z)||1, ux=m.v.x/vl, uz=m.v.z/vl; if(dx*ux+dz*uz<0) continue; const side=(dx*uz-dz*ux)>=0?1:-1; x+=uz*side*w; z+=-ux*side*w; }   /* 탄 길에서 옆으로 */
    else { x+=dx/d*w; z+=dz/d*w; } }
  return [x*AIDODGE.k,z*AIDODGE.k]; }
