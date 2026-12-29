// 경로 계산 조준 (AI): 탄이 실제로 날아갈 길(모탄 탄속 + 지구 중력 휨)을 미리 따라가 보고
// 운석이 그때 갈 자리와 가장 가까워지는 순간의 빗나간 각도만큼 겨눔을 고침 (AIM.iter 번 반복)
// 돌려줌: {x,z 겨눌 자리, miss 가장 가까울 때 거리, ok 맞을 만큼 가까운지}. 숫자는 balance.js 의 AIM
function aimPath(from,t,vol,m){
  const g=Math.max(1,vol/BASE_V[t]), s=parentSpeed(t,g);
  const range=Math.min(RG_CAP,TYPES[t].rg*Math.pow(g,RG_EXP)*RATER(t)), T=range/s;
  const hr=(.45*Math.cbrt(g)+m.r*.55)*AIM.slack, vx=m.v.x+m.kick.x, vz=m.v.z+m.kick.z, dt=AIM.dt;
  let ang=Math.atan2(m.p.z-from.z,m.p.x-from.x), out=null;
  for(let it=0;it<AIM.iter;it++){
    let px=from.x, pz=from.z, ux=Math.cos(ang)*s, uz=Math.sin(ang)*s, dmin=1e9, bx=0, bz=0, mx=0, mz=0;
    for(let k=1;k*dt<=T;k++){
      const gr=Math.hypot(px,pz);
      /* 지구 중력: loop.js 의 탄 움직임과 같은 식 */
      if(gr<GRAV.R){
        const sp=Math.hypot(ux,uz), rr=Math.max(gr,GRAV.r0);
        const a=GRAV.K/(rr*rr)*dt*Math.min(1.5,(sp/GRAV.vRef)**2);
        ux-=px/(gr||1)*a; uz-=pz/(gr||1)*a;
        const vl=Math.hypot(ux,uz), cap=Math.max(sp,s*GRAV.maxK), nl=Math.max(Math.min(sp,cap),Math.min(cap,vl));
        if(vl>0){ ux*=nl/vl; uz*=nl/vl; }
      }
      px+=ux*dt; pz+=uz*dt;
      const qx=m.p.x+vx*k*dt, qz=m.p.z+vz*k*dt, d=Math.hypot(px-qx,pz-qz);
      if(d<dmin){ dmin=d; bx=px; bz=pz; mx=qx; mz=qz; }
    }
    out={x:mx,z:mz,miss:dmin,ok:dmin<=hr,ang};
    if(dmin<=hr*.3) break;
    /* 빗나간 만큼: 말에서 본 (탄 자리 → 운석 자리) 각도 차이를 겨눔에 더함 */
    const a1=Math.atan2(bz-from.z,bx-from.x), a2=Math.atan2(mz-from.z,mx-from.x);
    ang+=Math.atan2(Math.sin(a2-a1),Math.cos(a2-a1));
  }
  /* 겨눌 자리 = 고친 방향으로, 맞을 순간 운석까지 거리만큼 (나선·폭발은 여기서 터짐) */
  const L=Math.hypot(out.x-from.x,out.z-from.z);
  out.x=from.x+Math.cos(out.ang)*L; out.z=from.z+Math.sin(out.ang)*L;
  return out;
}
