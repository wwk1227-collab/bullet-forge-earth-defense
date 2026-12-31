// 탄: 부착, 생성, 크기 줄기, 산탄·파편·도착 자탄, 토해내기, 발사, 반동
// 배치 규칙은 AGENTS.md
// 8방향 부착: 말 N개를 8방향에 돌아가며 붙임(같은 방향에 여러 개면 바깥으로 쌓임). 각자 따로 장전·발사
function buildAtt(){ ATTS=[]; if(GAME.on) ATTS=gameAtt(); else for(let i=0;i<ATT;i++) ATTS.push(ATTM==='same'?sel:(Math.abs(Math.sin(i*57.3+11))*8|0));
  const av=shares();
  for(const u of (GAME.on?[player]:[player,...AI.map(a=>a.o)])){ const d=u.userData; (d.att||[]).forEach(x=>u.remove(x.mesh)); d.att=[];
    const SL=GAME.on?gameSlots():null;
    ATTS.forEach((t,i)=>{ const slot=SL?SL[i]:i%8, stack=SL?0:Math.floor(i/8), a=slot*Math.PI/4, R=1.9+stack*.8;
      const m=t===3?shuriken():mesh(GEO[t],MAT[t]); m.scale.setScalar(.6); if(SL&&u===player){ const hp=hexPos(slot), hd=hexDir(Math.floor(slot/4)); m.position.set(hp[0],0,hp[1]); m.userData.fdir=new THREE.Vector3(hd[0],0,hd[1]); } else m.position.set(Math.sin(a)*R,0,-Math.cos(a)*R); u.add(m);   /* 게임 모드 내 말: 벌집 칸, 쏘는 방향 = 그 방향 (4연발이 나란히) */
      const vol=av[i], max=Math.max(1,Math.floor(START[t].ammo*vol/BASE_V[t])); d.att.push({t,slot,mesh:m,vol,fr:ATTFR[i]||1,max,cd:XFIRE.on?TYPES[t].cd*(d.att.filter(y=>y.t===t).length+.5)/Math.max(1,ATTS.filter(y=>y===t).length):Math.random()*TYPES[t].cd,mag:{ammo:max,last:-9,rt:0}}); }); } }
const _wp=new THREE.Vector3(), _up=new THREE.Vector3(), _yAx=new THREE.Vector3(0,1,0);
function fireAtt(u,x){ x.mesh.getWorldPosition(_wp); u.getWorldPosition(_up); const fd=x.mesh.userData.fdir, dir=fd?fd.clone().applyAxisAngle(_yAx,u.rotation.y).setY(0).normalize():new THREE.Vector3(_wp.x-_up.x,0,_wp.z-_up.z).normalize();
  const from=_wp.clone().addScaledVector(dir,.6); CUR=u;
  const ud=u.userData; ud.kv=(ud.kv||new THREE.Vector3()).addScaledVector(dir,-Math.min(4,REC*x.vol));
  if(x.t===5){ const N=Math.max(1,Math.floor(x.vol)), bb=sgBundles(N), an=shotgunAngles(bb.length,N); bb.forEach((n,i)=>soon(()=>spawnBullet(5,from,rotY(dir,an[i]),sgOpt(n)),SG_JIT)); }
  else { const mi=(MIXFX.on&&MIXFX.att&&u===player&&GAME.on)?mixInfoAtt(x.t):null; spawnBullet(x.t,from,dir,mi?{att:true,vol:x.vol,mix:mi}:{att:true,vol:x.vol}); } }   /* 12-29 08:46 디렉터: 부착 말은 주입 순서에서 자기 뒤에 들어온 효과만 받는 복합탄 (mixInfoAtt) */
function unitHalos(){ for(const u of [player,...AI.map(a=>a.o)]){ if(u.userData.halo){ u.remove(u.userData.halo); u.userData.halo=null; } if(haloGeo){ const h=new THREE.Mesh(haloGeo,unitHaloMat); h.scale.setScalar(1.9); h.position.y=-.06;   /* 말 바로 밑에 붙임 (낮으면 비스듬한 카메라에서 아래로 밀려 보임) */ u.add(h); u.userData.halo=h; } } }
function spawnBullet(t,p,dir,o={}){
  if(o.kid && KJIT>0 && !o.noJit){ dir=rotY(dir,(Math.random()-.5)*12); if(o.sp) o.sp*=.8+Math.random()*.4; }
  const T=TYPES[t]; let obj=null, pos; const owner=o.owner||CUR;
  if(o.kid){ if(owner){ const d=owner.userData; if((d.kids||0)>=kidLimit()) return null; d.kids=(d.kids||0)+1; } KR[t]+=(o.n||1); }
  if(o.kid && INST){ pos=new THREE.Vector3(p.x,1.2,p.z); }
  else { obj=o.kid?mesh(KID[t],MAT[t]):t===3?shuriken():mesh(GEO[t],MAT[t]); obj.position.set(p.x,1.2,p.z); scene.add(obj); pos=obj.position; }
  // 주입: 부피와 모든 스탯 +25%씩. 사거리(지수 0.7)·탄속(지수 0.5)은 덜 늘어남. 보이는 크기는 그대로, 판정은 ∛부피
  const v0=o.kid?1:(o.vol||volOf(t)), g=o.kid?1:v0/BASE_V[t], VN=o.kid?1:Math.max(1,Math.floor(v0)), kn0=o.kid?0:([3,5,7].includes(t)?VN:VN-1), range=Math.min(o.kid?1e9:RG_CAP,T.rg*Math.pow(g,RG_EXP)*(o.kid?1:RATER(t))), s=o.sp||(o.kid?T.sp:parentSpeed(t,g));
  /* 최대 사거리: 화면 밖으로 안 나가게. 모탄 탄속은 클수록 빠름 (parent.js) */
  let kn=kn0; if(!o.kid&&kn>0&&typeof CD0!=='undefined') kn=Math.max(1,Math.round(kn*TYPES[t].cd/CD0[t]));   /* 12-25: 발사 간격 바뀐 만큼 자탄 수 보정 */
  const b={t,o:obj,p:pos,v:dir.clone().setY(0).normalize().multiplyScalar(s),s,g,hitR:.45*Math.cbrt(g),vol:v0,kn,owner,turn:3.4,seek:24,mf:o.mf||1,seg:0,rot:Math.random()*6,sd:Math.random()<.5?-1:1,life:0,max:(o.life||Math.min(range,o.to||1e9)/s)*(o.kid?KIDRG.k:1),
    kid:!!o.kid,mine:!!o.mine,home:!!o.home,mseek:!!o.mseek,boom:!!o.boom,suck:!!o.suck,kp:o.kp||0,pcs:t===2||(o.kp||0)>0,trav:0,kb:o.kb||0,curl:o.curl||0,drag:o.drag||0,hover:false,stuck:null,emitT:.15,emitted:0,budget:kn,
    n:o.n||1,n0:o.n||1,ks:Math.cbrt(o.n||1),bs:o.kid?1:bsOf(kn),pierce:t===2&&!o.kid?VN:0,bounce:t===1&&!o.kid?VN-1:0,vs:1,hs:o.att&&typeof MAINVOL!=='undefined'&&MAINVOL>0?Math.cbrt(v0/MAINVOL):1,hit:new Set(),drop:0,groups:t===6&&!o.kid&&kn>0?Math.ceil(1/CDROP):0};
  if(o.to&&!o.kid) b.toD=Math.min(range,o.to);
  if(o.kid){ b.hitR=.45*b.ks; if(obj) obj.scale.setScalar(b.n>1?PUCK.vs:b.ks);
    /* 묶음 자탄은 납작 원반 3층으로 그림 (loop.js, scene.js 의 INSTP). 예전 흩뿌린 사면체(offs)는 뺌 */ }
  if(!o.kid && haloGeo){ b.halo=new THREE.Mesh(haloGeo,haloMat); b.halo.scale.setScalar(b.hs); b.halo.position.set(p.x,.95,p.z); scene.add(b.halo); } // 부착 말 탄도 테두리. 크기는 본체 대비 부피 비율
  if(!o.kid){ sizeObj(b); applyCl(b); }
  b.t0=SIMT;   /* 태어난 시각 (자탄 근거리 피해) */
  b.sBase=Math.hypot(b.v.x,b.v.z)||s;   /* 처음 기본 탄속 (탄 종류 보정 뒤, 달리기 가속 전). 가속 배율 = 지금 속도 ÷ sBase */
  /* 탄 가속 (빠른 말 특기): 달리는 빠르기 × 말 속도 스탯 만큼 탄이 빨라짐. 시아(속도 10) 최고속으로 앞을 향해 쏘면 +50%, 부스터면 더. 유노(속도 1)는 거의 없음. 사거리(거리)는 그대로 */
  if(!o.kid&&owner===player&&CTRL.inheritK&&typeof pSpd!=='undefined'&&pSpd>0){ const mo=moOf(), top=(CTRL.speedBase+mo.s*CTRL.speedPer)*CTRL.unit, dn=b.v.clone().normalize(), fw=Math.max(0,Math.cos(pHead)*dn.x+Math.sin(pHead)*dn.z);
    const mul=1+CTRL.inheritK*(mo.s/10)*Math.min(2,pSpd/top)*fw; if(mul>1.001){ b.max/=mul; b.s*=mul; b.v.multiplyScalar(mul); } }
  if(o.mix && !o.kid) makeMix(b,Math.max(0,VN-1),o.mix);   // 복합탄: 자탄 몫을 종류별로 나눔
  if(o.turCC) b.turCC=o.turCC;   /* 터렛 자탄: 맞히면 CC 본편 */
  if(!o.kid&&owner===player){ player.userData.kn=kn; const mf2=(t!==2&&b.mix&&MIXFX.on)?b.mix.cnt[2]/b.mix.cnt.reduce((x,y)=>x+y,0):0;   /* 12-29 02:09 디렉터: 세모를 섞은 복합 모탄에도 와류 (섞은 비율만큼 가늘게) */
    if((t===2||mf2>0)&&typeof bandNew==='function'){   /* 12-27 22:30 디렉터: 와류(날개 두 줄)는 세모 탄만 — 시아에 붙인 다른 탄은 자기 꼬리, 다른 말에 붙인 세모 탄은 와류 */ soon(()=>{ if(b.dead) return; const q=bandNew(SIA.bandW*.6*(t===2?1:Math.max(MIXFX.bandMin,Math.sqrt(mf2)))); q.src=b; q.life=CC.siaMom; b.hasBand=t===2; },0); } }   /* 시아 모탄: 지나간 길에 짧은 와류 (.6초) */   /* 윤슬 반짝이 세기 = √(지금 모탄 자탄 수) */
  B.push(b); return b;
}
// 모탄은 자탄을 하나 내보낼 때마다 구슬 하나만큼 작아짐. 다 내보내면 자탄 크기(구슬 1개)가 됨
function shrink(b){ const ov=b.vol; b.vol=Math.max(1,b.vol-1); if(b.vol<ov){ const rem=Math.max(0,b.max-b.life); b.max=b.life+rem*Math.pow(b.vol/ov,RG_EXP); } // 구슬 하나 내보낼 때마다 남은 사거리도 줄어듦
  const r=b.vol/BASE_V[b.t]; b.hitR=.45*Math.cbrt(Math.max(r,.12)); sizeObj(b); applyCl(b);
  if(b.halo){ if(r<=1) b.halo.visible=false; else b.halo.scale.setScalar(b.hs*Math.cbrt(r)/Math.cbrt(b.g)); } }
function sizeObj(b){ if(b.o) b.o.scale.setScalar(b.vs*Math.max(.42,Math.min(1,Math.cbrt(b.vol/BASE_V[b.t])))); }
/* 자탄 묶음 크기 바꾸기 (판정·크기 같이) */
function kidSetN(b,n){ b.n=n; b.ks=Math.cbrt(n); b.hitR=.45*b.ks; if(b.o) b.o.scale.setScalar(n>1?PUCK.vs:b.ks); }
/* 묶음 b 를 k 조각으로 풂: 새 조각들 돌려줌 (b 는 남은 몫). 조각은 b 의 성질을 그대로 (갓 태어남 아님) */
function kidSplit(b,k,r){ k=Math.min(k,b.n); if(k<2) return []; const per=Math.floor(b.n/k), rest=b.n-per*k, out=[], ow=CUR; CUR=b.owner;
  let given=0; for(let i=1;i<k;i++){ const sh=per+(i<=rest?1:0), a=Math.random()*Math.PI*2, rr=r*(.35+.65*Math.random()), p=new THREE.Vector3(b.p.x+Math.cos(a)*rr,1.2,b.p.z+Math.sin(a)*rr);
    const nb=spawnBullet(b.t,p,new THREE.Vector3(Math.cos(a),0,Math.sin(a)),{kid:true,noJit:true,n:sh,owner:b.owner,mine:b.mine,mseek:b.mseek,home:b.home,boom:b.boom,suck:b.suck,kp:b.kp,kb:b.kb,curl:b.curl,mf:b.mf});
    if(!nb) break; KR[b.t]-=sh; given+=sh; nb.t0=b.t0; nb.hover=b.hover; nb.dashed=b.dashed; nb.drag=0; nb.v.set(0,0,0); nb.life=b.life; nb.max=b.max; out.push(nb); }
  kidSetN(b,b.n-given); CUR=ow; return out; }
function kill(b){ if(b.dead) return; if(b.kid&&b.owner) b.owner.userData.kids--; b.dead=true; if(b.o) scene.remove(b.o); if(b.halo) scene.remove(b.halo); }
const UP=new THREE.Vector3(0,1,0), X1=new THREE.Vector3(1,0,0), rotY=(v,deg)=>v.clone().applyAxisAngle(UP,deg*Math.PI/180);
// 산탄: 펠릿이 뭉칠수록 퍼짐이 좁아짐. 퍼짐 = 90° ÷ 배수
function shotgunAngles(n,N=n){ const W=SGW.on?Math.min(SGW.max,SGW.w0*Math.pow(Math.max(1,N/BASE_V[5]),SGW.e)):Math.min(170,SG_W/clf(5,N)), a=[]; for(let i=0;i<n;i++) a.push(n===1?0:-W/2+W*(i+.5)/n+(Math.random()-.5)*W/n*.6); return a; }
// 생성 시점별 자탄
function shards(b){ const bb=bundles(Math.max(0,b.budget),b.bs), c=bb.length, p=b.p.clone(), v=b.v.clone(), ow=b.owner, F=clf(4,b.vol); bb.forEach((n,i)=>{ const a=-150+300*(i+.5)/c+(Math.random()-.5)*8; LATER.push({at:Math.random()*.28,fn:()=>{ CUR=ow; return spawnBullet(4,p,rotY(v,a),{kid:true,n,sp:13*(.85+Math.random()*.45),life:.9*F*(.75+Math.random()*.6)}); }}); }); }
function arriveKids(b){ if(b.budget<=0) return; const bb=bundles(b.budget,b.bs), c=bb.length, p=b.p.clone();
  bb.forEach((n,i)=>{ const d=rotY(X1,360*i/c+(Math.random()-.5)*360/c); soon(()=>{ if(b.t===7) spawnBullet(7,p,d,{kid:true,n,sp:13,life:.6}); else spawnBullet(3,p,rotY(d,70),{kid:true,n,sp:10,life:1,curl:2.6}); }); }); }
// 남은 자탄 토해내기: 자탄을 다 쓰기 전에 부딪혀 사라지면 남은 만큼 한꺼번에 뿜음
function spit(b,k,back){ if(k<=0) return; const base=back?b.v.clone().negate():b.v.clone(); if(base.lengthSq()<.01) base.set(0,0,1);
  const bb=bundles(k,b.bs), c=bb.length, w=b.t===6?45:50, P0=b.p.clone(); bb.forEach((n,i)=>{ const a=(c===1?0:-w+2*w*i/(c-1))+(Math.random()-.5)*6, d=rotY(base,a); soon(()=>{
    if(b.t===6) spawnBullet(6,P0,d,{kid:true,n,mine:true,sp:12,life:.8,drag:1.6,mf:clf(6,b.vol)});
    else if(b.t===0) spawnBullet(0,P0,d,{kid:true,n,home:true,sp:14,life:1.4});
    else spawnBullet(b.t,P0,d,{kid:true,n,sp:12,life:.7,kp:b.t===2&&KID2?1:0,kb:b.t===1&&KID2?1:0}); }); }); }
function ending(b){
  if(b.kid && KID2 && !b.used){ if(b.t===7||b.boom) kidBoom(b.p,b.n0); if(b.t===3||b.suck) kidSuck(b.p,b.n0); }
  if(!b.kid && b.mix){ mixEnd(b); kill(b); return; }
  if(STAGE.on && !b.kid && [1,4,6].includes(b.t) && STAGE.types.includes(b.t) && b.budget>0){ const k=b.budget; b.budget=0; spit(b,k,false); burst(b.p,TYPES[b.t].c,14,1.1); }   /* 콰아앙: 안 맞고 사거리 끝에 와도 남은 자탄 한 번에 */
  /* 집속이 안 맞고 사거리 끝에 오면 남은 자탄을 그 자리에 흩뿌림 (예전엔 그냥 사라졌음) */
  if(!b.kid && b.t===6 && !b.mix && b.budget>0 && CLUSTER.endSpit){ const k=b.budget; b.budget=0; spit(b,k,false); }
  if(!b.kid){ if(b.t===3){ vortex(b.p,b.g*RATEK(3),clf(3,b.vol),Math.max(0,b.budget),b.bs,b.owner,b.s); b.budget=0; } if(b.t===7){ explode(b.p,b.g*RATEK(7),clf(7,b.vol)); arriveKids(b); } }
  kill(b);
}
// 집속 뿌리는 방향·속도 (CLSHAPE): side 옆 들쭉날쭉 · line 정확히 90° · sweep 앞쪽 V
function clDir(V0,sd){ if(CLSHAPE==='line') return rotY(V0,sd*90); if(CLSHAPE==='sweep') return rotY(V0,sd*(18+Math.random()*22)); return rotY(V0,sd*(55+Math.random()*55)); }
const clSp=()=>CLSHAPE==='line'?26:CLSHAPE==='sweep'?30+Math.random()*8:22+Math.random()*10;
// 산탄 펠릿 옵션: 팍 나갔다 빨리 멈춤 (숫자는 balance.js SG_*)
const sgOpt=n=>({kid:true,sp:SG_SP,life:SG_LIFE,drag:SG_DRAG,n});
function fire(t,target,unit,vs=1){ const MV=(unit&&unit!==player&&unit.userData&&unit.userData.vol||MAINVOL)*vs; if(unit===player){ lastShotT=performance.now(); traitOnFire(t,target); }
  const spinning=unit===player&&typeof AIMOFF!=='undefined'&&(Math.abs(AIMOFF)>.02||Math.abs(SPINV)>.5)&&!(typeof WHEEL!=='undefined'&&WHEEL.aim);   /* 돌고 있으면 몸이 보는 쪽으로 쏨 (회전 사격, 사방으로 흩뿌림). 휠 위·아래 잡고 돌릴 땐(aim) 몸만 돌고 사격은 목표원 */
  const dir=spinning?new THREE.Vector3(-Math.sin(unit.rotation.y),0,-Math.cos(unit.rotation.y)):new THREE.Vector3(target.x-unit.position.x,0,target.z-unit.position.z); if(dir.lengthSq()<.01) dir.set(0,0,-1); dir.normalize();
  if(spinning){ const d=Math.hypot(target.x-unit.position.x,target.z-unit.position.z)||10; target={x:unit.position.x+dir.x*d,z:unit.position.z+dir.z*d,y:target.y}; }
  if(!(FACE_FIX&&unit===player)&&!spinning&&!(unit===player&&typeof WHEEL!=='undefined'&&WHEEL.aim)) unit.rotation.y=Math.atan2(-dir.x,-dir.z);
  const from=unit.position.clone().addScaledVector(dir,1.5);
  // 반동: 부피가 클수록 뒤로 더 밀림
  const u=unit.userData; CUR=unit; u.kv=(u.kv||new THREE.Vector3()).addScaledVector(dir,-Math.min(4,REC*MV));
  { const mi=unit===player?mixInfo():GAME.on?aiMixInfo(unit):null; if(mi){ const det=mi.cnt[3]>0||mi.cnt[7]>0, b=spawnBullet(t,from,dir,{vol:MV,mix:mi,to:det?Math.max(4,Math.hypot(target.x-from.x,target.z-from.z)):0});   // 복합탄: 모탄 한 발 + 발사 순간 산탄 몫 펠릿
      if(b&&b.mix.bud[5]>0){ const k=b.mix.bud[5], bb=sgBundles(k), an=shotgunAngles(bb.length,k); bb.forEach((n,i)=>soon(()=>mixKid(5,from,rotY(dir,an[i]),n,b),SG_JIT)); mixShed(b,5,k); }
      return; } }
  if(t===5){ const N=Math.max(1,Math.floor(MV)), bb=sgBundles(N), an=shotgunAngles(bb.length,N); bb.forEach((n,i)=>soon(()=>spawnBullet(5,from,rotY(dir,an[i]),sgOpt(n)),SG_JIT)); }
  else spawnBullet(t,from,dir,{vol:MV,to:(t===3||t===7)?Math.max(4,Math.hypot(target.x-from.x,target.z-from.z)):0}); // 나선·폭발은 조준점에서 터짐 (사거리가 더 길어도)
}
let FIRE=1, ATT=0, ATTM='same', ATTS=[];
let RECVIS=.4, RECVMAX=.7;   /* 반동 연출: 밀린 양 × RECVIS 만큼 몸체만 뒤로 (최대 RECVMAX) */
let REC=.08, RESTORE=3,   /* 반동 크게 줄임 (예전 .3 / .8): 탄이 쏜 뒤 빨라지니 반동이 클 필요 없고, 움직이며 쏠 때 말이 덜 밀림 */
    RING_W=.7, RING_GAP=.02, THICK=1;
// 반동: 쏠 때마다 조금씩 밀리고, 복원력만큼 천천히 제자리로
function recoil(o,dt){ const u=o.userData; if(!u.off) u.off=new THREE.Vector3(); if(u.kv){ u.off.addScaledVector(u.kv,dt); u.kv.multiplyScalar(Math.exp(-5*dt)); } u.off.multiplyScalar(Math.exp(-RESTORE*dt)); if(u.off.length()>3) u.off.setLength(3); return u.off; }
/* HOME-002 (12-30 디렉터: 유도탄이 지구 쪽으로 휘어 잘 안 맞음): 표적 = 가까움 + 앞쪽 우선 (뒤·옆 표적은 거리 벌점), 조준은 운석이 갈 자리(앞서 맞히기) */
/* OPT-COMBAT-001 (12-31 GPT 측정: 유도 표적 탐색이 최대 부담): 표적은 reT초마다만 다시 고름 (표적이 깨지거나 이미 맞혔거나 범위 밖이면 즉시), 선회는 매 프레임. 범위 밖은 거리 제곱으로 먼저 거름 */
const HOMESTAT={call:0,scan:0,iter:0};
function homeTarget(b,max){ if(!HOMEFX.on) return nearest(b.p,max,b.hit); HOMESTAT.call++; const t=b._ht, m2=max*max;
  if(t&&HOMEFX.reT>0&&!t.dead&&!(b.hit&&b.hit.has(t))&&SIMT>=b._htT&&SIMT-b._htT<HOMEFX.reT){ const dx=t.p.x-b.p.x, dz=t.p.z-b.p.z; if(dx*dx+dz*dz<=m2) return t; }
  HOMESTAT.scan++; HOMESTAT.iter+=M.length; const sp=b.v.length()||1, vx=b.v.x/sp, vz=b.v.z/sp; let best=null,bs=1e9;
  for(const m of M){ if(m.dead||m.bladeOnly) continue; const dx=m.p.x-b.p.x, dz=m.p.z-b.p.z, d2=dx*dx+dz*dz; if(d2>m2||d2>=bs*bs) continue; if(b.hit&&b.hit.has(m)) continue; const d=Math.sqrt(d2), c=(dx*vx+dz*vz)/(d||1), sc=d*(1+HOMEFX.back*(1-c)/2); if(sc<bs){ bs=sc; best=m; } }
  b._ht=best; b._htT=SIMT; return best; }
function steer(b,m,turn,dt){ let tx=m.p.x, tz=m.p.z; if(HOMEFX.on&&HOMEFX.lead){ const sp=b.v.length()||1, t=Math.min(HOMEFX.leadMax,Math.hypot(tx-b.p.x,tz-b.p.z)/sp); const mv=m.v||{x:0,z:0}, k=m.kick||{x:0,z:0}; tx+=(mv.x+k.x)*t; tz+=(mv.z+k.z)*t; }
  const want=Math.atan2(tz-b.p.z,tx-b.p.x), cur=Math.atan2(b.v.z,b.v.x); let d=want-cur; d=Math.atan2(Math.sin(d),Math.cos(d)); const st=Math.max(-turn*dt,Math.min(turn*dt,d)), a=cur+st; const sp=b.v.length(); b.v.set(Math.cos(a),0,Math.sin(a)).multiplyScalar(sp); return Math.abs(st); }
// 명중했을 때: 탄 종류마다 생성 시점이 다름

/* 12-27 20:52 디렉터: 모탄을 날아가는 방향으로 길게, 옆으로 좁게 (돌던 모양 그대로 늘림). 겉모습만 */
const BSM={a:new THREE.Matrix4(),d:new THREE.Matrix4(),r:new THREE.Matrix4(),z:new THREE.Vector3()};
/* 12-27 22:10 디렉터: 날아가는 경로를 따라 — 속도값 대신 실제로 움직인 방향(휘는 길·튕김·유도 그대로), 빠를수록 길게, 멈춘 탄(지뢰 등)은 안 늘림 */
function bulletStretch(b,dt){ const o=b.o, dx=o.position.x-(b.lpx??o.position.x), dz=o.position.z-(b.lpz??o.position.z); b.lpx=o.position.x; b.lpz=o.position.z;
  const sp=dt>0?Math.hypot(dx,dz)/dt:0; if(sp>.5){ const a=Math.atan2(dx,dz); if(b.sh==null) b.sh=a; else { const d=Math.atan2(Math.sin(a-b.sh),Math.cos(a-b.sh)); b.sh+=d*Math.min(1,dt*BSTRETCH.turn); } }
  const f=Math.min(1,sp/BSTRETCH.full); b.sf=(b.sf??0)+(f-(b.sf??0))*Math.min(1,dt*8);
  if(b.sh==null||b.sf<.02){ if(!o.matrixAutoUpdate) o.matrixAutoUpdate=true; return; }
  o.matrixAutoUpdate=false; const h=b.sh, L=1+(BSTRETCH.long-1)*b.sf, W=1+(BSTRETCH.side-1)*b.sf;
  BSM.a.compose(BSM.z,o.quaternion,o.scale); BSM.r.makeRotationY(h); BSM.d.makeScale(W,1,L).premultiply(BSM.r).multiply(BSM.r.makeRotationY(-h));
  o.matrix.multiplyMatrices(BSM.d,BSM.a); o.matrix.setPosition(o.position); o.matrixWorldNeedsUpdate=true; }
