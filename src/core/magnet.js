// 팔각 = 자성체 (터렛 대신): 부스터 중 주변 내 자탄을 끌어당겨 말 둘레에 돌림 (모으기는 공짜)
// 팔각은 부스터만으로는 부스터 탄 게이지가 안 차고, 자탄을 하나 모을 때마다 gain 만큼 참
// 도는 자탄이 운석에 닿으면 박혀서 한 대씩 + 부스터 탄 boom 을 써서 펑 터짐 (들이박기)
// 도는 개수 = 게이지 ÷ gain: 게이지가 줄면 바깥 자탄부터 풀려 날아감, 바닥나면 다 풀림. 숫자는 balance.js 의 MAGCFG
const MAG=[]; let magA=0;
function magRelease(k){ const C=MAGCFG;
  for(let i=0;i<k && MAG.length;i++){ const b=MAG.pop(); b.mag=false; if(b.dead) continue;
    const dx=b.p.x-UPP.x, dz=b.p.z-UPP.z, d=Math.hypot(dx,dz)||1;
    b.v.set(-dz/d*C.fling,0,dx/d*C.fling); b.life=0; b.max=C.flingT; } }
function magStep(dt,n){
  const C=MAGCFG;
  for(let i=MAG.length-1;i>=0;i--) if(MAG[i].dead) MAG.splice(i,1);
  if(sel!==6){ if(MAG.length) magRelease(MAG.length); return; }
  const cap=Math.min(C.cap,C.max+Math.floor(C.per*n));
  /* 부스터 쓰면: 어디 있든 놀고 있는 내 자탄을 전부 끌어옴 (한 번 끌리기 시작하면 부스터 끝나도 계속 옴).
     끌려오는 자탄은 탄처럼 날아오므로 오는 길에 운석에 부딪히면 그대로 맞고 끝남. grab 안에 오면 띠에 붙음 (+게이지) */
  for(const b of B){
    if(b.dead||!b.kid||b.mag||b.owner!==player||b.stuck) continue;
    /* 놀고 있는 자탄만: 떠서 기다리는 지뢰(아직 추적 안 함) 또는 거의 멈춘 자탄. 날아가는 중·추적 중인 건 안 건드림 */
    /* R>0 이면 주변(반경 R)에 있는 것만. idleOnly 면 놀고 있는 것만 */
    const dx=UPP.x-b.p.x, dz=UPP.z-b.p.z, d=Math.hypot(dx,dz);
    if(!b.pulling){ if(!BOOSTVIS) continue; if(C.R>0 && d>C.R) continue;
      if(C.idleOnly && !((b.hover&&!b.dashed)||b.v.length()<C.idleV)) continue; b.pulling=true; }
    if(d<C.grab && MAG.length<cap){ b.pulling=false; b.mag=true; b.hover=false; b.dashed=true; b.drag=0; b.v.set(0,0,0); MAG.push(b);
      BT.p=Math.min(btMax(),BT.p+C.gain*btMax()); continue; }
    if(MAG.length>=cap){ b.pulling=false; continue; }
    b.hover=false; b.dashed=true; b.drag=0; b.life=0; b.max=9; b.v.set(dx/d*C.pullSp,0,dz/d*C.pullSp); }
  /* 도는 개수 = 게이지만큼 */
  const keep=BT.p<=0?0:Math.ceil(btFill()/C.gain-1e-6); if(MAG.length>keep) magRelease(MAG.length-keep);
  /* 띠: 말 둘레를 돎 (많을수록 띠가 넓어짐) */
  magA+=dt*C.spin; const N=MAG.length, R=C.r0+C.rPer*N;
  MAG.forEach((b,i)=>{ const a=magA+i*2*Math.PI/Math.max(1,N); b.p.set(UPP.x+Math.cos(a)*R,1.2,UPP.z+Math.sin(a)*R);
    b.v.set(0,0,0); b.life=0; b.max=9; b.hit.clear(); });
}
function magReset(){ for(const b of B) b.pulling=false; for(const b of MAG){ b.mag=false; if(!b.dead) kill(b); } MAG.length=0; magA=0; }
