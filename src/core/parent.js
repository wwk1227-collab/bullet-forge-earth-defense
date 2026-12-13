// 모탄 움직임: 크기에 따른 탄속, 중간 자탄 분리 + 가속, 폭발 밀어내기
// 배치 규칙은 AGENTS.md. 숫자는 data/balance.js (SP_EXP · MID_* · THRUST · THR_T · FLY_*)

// 모탄 탄속 = 기본 탄속 × 크기배수^SP_EXP (거거익모탄: 클수록 빠름)
const parentSpeed=(t,g)=>TYPES[t].sp*Math.pow(Math.max(1,g),SP_EXP);

// 가속: 자탄을 frac 만큼 내보내면 속도 +THRUST×frac. THR_T 초에 걸쳐 점점 원래 속도로
function thrust(b,frac){ if(THRUST<=0||frac<=0) return; b.boost=(b.boost||0)+THRUST*frac; }
function thrustStep(b,dt){ if(!b.boost) return; const old=b.bmul||1; b.boost*=Math.exp(-dt/THR_T); if(b.boost<.005) b.boost=0;
  const nw=1+b.boost; b.v.multiplyScalar(nw/old); b.bmul=nw; }

// 중간 분리: 순수 도탄·관통·나선·파편·폭발 모탄이 비행 거리 MID_AT 지점에서 남은 자탄의 MID_SHED 를 앞쪽으로 내보내고 가속
// 단계 떨굼 (STAGE): 사거리 고정 + 10·20·30% 를 점점 넓은 간격으로. 집속은 옆으로 지뢰, 나머지는 앞쪽 부채꼴
function stageShed(b){
  if(b.kid||b.mix||!STAGE.types.includes(b.t)) return;
  if(!b.R0p){ b.R0p=b.max*b.s; b.kn0=b.budget; if(!b.toD) b.toD=b.R0p; }
  const q=(b.trav||0)/b.toD;
  while((b.st||0)<STAGE.at.length && q>=STAGE.at[b.st||0] && b.budget>0){ const i=b.st||0; b.st=i+1;
    const before=b.budget, k=Math.min(before,Math.max(1,Math.round(STAGE.frac[i]*b.kn0))), bb=bundles(k,b.bs), c=bb.length, P0=b.p.clone(), V0=b.v.clone();
    if(b.t===6){ const F=clf(6,b.vol); let side=Math.random()<.5?1:-1; bb.forEach(nn=>{ side=-side; const sd=side; soon(()=>spawnBullet(6,P0,clDir(V0,sd),{kid:true,noJit:true,n:nn,mine:true,sp:clSp(),life:.9,drag:3.2,mf:F})); }); }
    else { const sp=b.s*.75; bb.forEach((n,j)=>{ const a=(c===1?0:-35+70*j/(c-1))+(Math.random()-.5)*8; soon(()=>spawnBullet(b.t,P0,rotY(V0,a),{kid:true,n,sp,life:.9})); }); }
    shed(b,k); thrust(b,k/before); burst(b.p,TYPES[b.t].c,4+i*3,.5+i*.15); } }
function midShed(b,dt){
  if(STAGE.on && STAGE.types.includes(b.t)){ stageShed(b); return; }
  if(b.kid||b.mix||b.midDone||![1,2,3,4,7].includes(b.t)||b.budget<=0||MID_SHED<=0) return;
  if(!b.R0p) b.R0p=b.max*b.s;
  if((b.trav||0)<b.R0p*MID_AT) return;
  b.midDone=true;
  const before=b.budget, k=Math.max(1,Math.ceil(MID_SHED*before)), bb=bundles(k,b.bs), c=bb.length, P0=b.p.clone(), V0=b.v.clone(), sp=b.s*.75;
  bb.forEach((n,i)=>{ const a=(c===1?0:-35+70*i/(c-1))+(Math.random()-.5)*8; soon(()=>spawnBullet(b.t,P0,rotY(V0,a),{kid:true,n,sp,life:.9})); });
  shed(b,k); thrust(b,k/before); burst(b.p,TYPES[b.t].c,6,.6);
}

// 비행 중 밀어내기: 폭발 = 앞쪽 운석을 밀고 감 (그림 없음). 복합탄은 섞인 비율만큼. 나선은 도착 후 소용돌이라 비행 중엔 안 끌어옴
function share(b,t){ if(!b.mix) return b.t===t?1:0; const c=b.mix.cnt, s=c.reduce((a,v)=>a+v,0); return c[t]/s; }
function auraStep(b,dt){
  const sb=share(b,7); if(b.kid||sb<=0) return;
  const k=Math.pow(Math.max(1,b.g)/7.25,RANGE_EXP), R=R25_BOOM*k*FLY_R*Math.sqrt(sb)+1, sp=b.v.length()||1, ux=b.v.x/sp, uz=b.v.z/sp;
  for(const m of M){ if(m.dead) continue; const ex=m.p.x-b.p.x, ez=m.p.z-b.p.z, d=Math.hypot(ex,ez), fw=ex*ux+ez*uz; if(d<R+m.r&&fw>-m.r){
    m.kick.x+=ux*FLY_PUSH*sb*dt*60*(1-d/(R+m.r)); m.kick.z+=uz*FLY_PUSH*sb*dt*60*(1-d/(R+m.r)); m.kickBy=b.owner; } }
}

// 한 프레임: 루프에서 모탄마다 부름
// 나선·폭발(섞인 것 포함)은 시간이 아니라 날아간 거리로 조준점에서 터짐 (가속·분리로 속도가 바뀌어도)
function parentStep(b,dt){ if(b.kid) return;
  b.trav=(b.trav||0)+b.v.length()*dt;
  midShed(b,dt); thrustStep(b,dt); auraStep(b,dt);
  if(b.toD && !b.stuck){ const sp=b.v.length()||1; b.max=b.life+Math.max(0,b.toD-b.trav)/sp; } }   /* 사거리 = 거리로 고정 (빨라져도 안 늘어남) */
