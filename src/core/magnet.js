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
  /* 띠: 토성 고리처럼 세 겹 (안쪽 1 + 바깥 2). 안쪽부터 share 비율로 나눠 담음.
     겹마다 살짝 찌그러진 타원(ecc)·기울기(tilt)·도는 방향과 속도(spin)가 달라 서로 어긋나게 돎. 타원 방향도 천천히 돎(prec) */
  magA+=dt; const N=MAG.length, L=C.rings, grow=C.rPer*N; let i0=0;
  L.forEach((g,k)=>{ const cnt=k===L.length-1?N-i0:Math.min(N-i0,Math.round(N*g.share)); const R=g.r+grow, o=g.rot+magA*C.prec*(k%2?-1:1);
    const co=Math.cos(o), so=Math.sin(o);
    for(let j=0;j<cnt;j++){ const b=MAG[i0+j], a=magA*g.spin+j*2*Math.PI/Math.max(1,cnt)+k;
      const lx=Math.cos(a)*R, lz=Math.sin(a)*R*g.ecc;
      b.p.set(UPP.x+lx*co-lz*so, 1.2+Math.sin(a)*g.tilt, UPP.z+lx*so+lz*co); b.v.set(0,0,0); b.life=0; b.max=9; b.hit.clear(); }
    i0+=cnt; });
}
function magReset(){ for(const b of B) b.pulling=false; for(const b of MAG){ b.mag=false; if(!b.dead) kill(b); } MAG.length=0; magA=0; }
