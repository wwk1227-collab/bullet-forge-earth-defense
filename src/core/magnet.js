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
  /* 부스터 중: 반경 R 안 내 자탄을 끌어당기고, grab 안에 오면 띠에 붙임 (+게이지) */
  if(BOOSTVIS && MAG.length<cap) for(const b of B){
    if(b.dead||!b.kid||b.mag||b.owner!==player||b.stuck) continue;
    const dx=UPP.x-b.p.x, dz=UPP.z-b.p.z, d=Math.hypot(dx,dz); if(d>C.R) continue;
    if(d<C.grab){ b.mag=true; b.hover=false; b.dashed=true; b.drag=0; b.v.set(0,0,0); MAG.push(b);
      BT.p=Math.min(btMax(),BT.p+C.gain*btMax()); if(MAG.length>=cap) break; }
    else { const f=Math.min(1,dt*C.pull/d); b.p.x+=dx*f; b.p.z+=dz*f; } }
  /* 도는 개수 = 게이지만큼 */
  const keep=BT.p<=0?0:Math.ceil(btFill()/C.gain-1e-6); if(MAG.length>keep) magRelease(MAG.length-keep);
  /* 띠: 말 둘레를 돎 (많을수록 띠가 넓어짐) */
  magA+=dt*C.spin; const N=MAG.length, R=C.r0+C.rPer*N;
  MAG.forEach((b,i)=>{ const a=magA+i*2*Math.PI/Math.max(1,N); b.p.set(UPP.x+Math.cos(a)*R,1.2,UPP.z+Math.sin(a)*R);
    b.v.set(0,0,0); b.life=0; b.max=9; b.hit.clear(); });
}
function magReset(){ for(const b of MAG){ b.mag=false; if(!b.dead) kill(b); } MAG.length=0; magA=0; }
