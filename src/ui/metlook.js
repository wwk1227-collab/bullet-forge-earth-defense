// 특수 운석 새 모양 (MON-004, 디렉터 그림 2026-12-22): 각진 면(로우폴리) · 크레이터 · 겉은 차갑고 속은 따뜻한 두 색
// 모양은 처음 한 번만 만들어 모든 운석이 같이 씀 (운석마다 돌리고 크기만 바꿈). 같이 움직이는 조각은 한 덩어리로 합침
const METLOOK2=(()=>{
  const C=c=>new THREE.Color(c), V=()=>new THREE.Vector3();
  const hash=(x,y,z)=>{ const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453; return s-Math.floor(s); };
  /* 각진 바위: 정이십면체를 울퉁불퉁 + 크레이터. 꼭짓점이 면마다 따로라 면이 납작하게 보임 */
  function rock(seed,detail,bump,craters=[]){ const g=new THREE.IcosahedronGeometry(1,detail).toNonIndexed(), a=g.attributes.position, v=V(), n=V();
    for(let i=0;i<a.count;i++){ v.fromBufferAttribute(a,i); n.copy(v).normalize();
      let f=1+bump*(Math.sin(n.x*3.1+seed)*Math.sin(n.y*2.7+seed*.5)*Math.sin(n.z*3.7+seed*1.3)+.45*Math.sin(n.x*7.3+seed*2)*Math.sin(n.z*6.1+seed));
      for(const c of craters){ const d=n.angleTo(c.d); if(d<c.r){ const t=d/c.r; f-=c.depth*(1-t*t); } else if(d<c.r*1.35) f+=c.depth*.35*(1-(d-c.r)/(c.r*.35)); }   /* 오목 + 테두리 */
      v.copy(n).multiplyScalar(f); a.setXYZ(i,v.x,v.y,v.z); }
    return g; }
  const crater=(x,y,z,r,depth)=>({d:new THREE.Vector3(x,y,z).normalize(),r,depth});
  /* 면 색: 면 가운데 점으로 색을 정해 면 하나는 한 색 (로우폴리 느낌) */
  function paint(g,fn){ const a=g.attributes.position, col=new Float32Array(a.count*3), c=V(), p=V(), q=V(), r=V();
    for(let i=0;i<a.count;i+=3){ p.fromBufferAttribute(a,i); q.fromBufferAttribute(a,i+1); r.fromBufferAttribute(a,i+2); c.copy(p).add(q).add(r).multiplyScalar(1/3);
      const k=fn(c,i/3).clone().lerp(COOL,COOLK), j=(hash(c.x,c.y,c.z)-.5)*.08; for(let t=0;t<3;t++){ col[(i+t)*3]=Math.max(0,k.r+j); col[(i+t)*3+1]=Math.max(0,k.g+j); col[(i+t)*3+2]=Math.max(0,k.b+j); } }
    g.setAttribute('color',new THREE.BufferAttribute(col,3)); return g; }
  /* 여러 모양을 하나로 (조각이 같이 움직일 때 그리기 한 번) */
  function merge(list){ let n=0; list.forEach(g=>n+=g.attributes.position.count); const P=new Float32Array(n*3), Cc=new Float32Array(n*3); let o=0;
    list.forEach(g=>{ const ng=g.index?g.toNonIndexed():g; P.set(ng.attributes.position.array,o*3); if(ng.attributes.color) Cc.set(ng.attributes.color.array,o*3); o+=ng.attributes.position.count; });
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('color',new THREE.BufferAttribute(Cc,3)); g.computeVertexNormals(); return g; }
  const mix=(a,b,t)=>a.clone().lerp(b,Math.max(0,Math.min(1,t)));
  const COOL=C('#6f7fa6'), COOLK=.18;   /* 디렉터 2026-12-22: 고기처럼 보임 → 모든 색을 바닥 남색 쪽으로 살짝 (쿨톤) */
  const L={};
  /* 12-28 22:11 디렉터: 특수운석 4종(탱고·스파이럴·스파이크·드릴)의 몸통·핵은 보통 운석과 같은 살구→장밋빛 보라 (따로 놀지 않게) */
  const NA=C(METCORE.top), NB=C(METCORE.bot), NORM=(t)=>mix(NA,NB,t);
  /* 탱고 반쪽: 안쪽(−x)은 납작한 주황 단면, 바깥은 회청색 + 작은 육면체 돌기 */
  { const blue=C('#8293b6'), blueD=C('#5a6a8e'), org=NA, orgD=NB;   /* 12-28: 탱고 반쪽 안쪽 단면도 보통 운석 색 (주황 → 살구·장밋빛) */
    const g=rock(2.3,1,.16,[crater(.8,.3,.4,.32,.18),crater(.6,-.5,-.3,.22,.12)]), a=g.attributes.position, v=V();
    for(let i=0;i<a.count;i++){ v.fromBufferAttribute(a,i); if(v.x<0) v.x*=.22; v.y*=1.18; v.z*=.95; a.setXYZ(i,v.x,v.y,v.z); }
    paint(g,(c)=>{ const edge=c.x+.12*Math.sin(c.y*7+c.z*5); return edge<.18?mix(org,orgD,-c.y*.5+.3):mix(blue,blueD,.5-c.y*.4); });
    const studs=[]; for(let i=0;i<7;i++){ const th=i*2.1+.4, ph=-.9+i*.3, d=new THREE.Vector3(.55+.3*hash(i,1,2),Math.sin(ph)*.9,Math.cos(th)*.7).normalize();
      const b=new THREE.BoxGeometry(.17,.17,.17).toNonIndexed(); b.rotateX(i); b.rotateY(i*1.3); b.translate(d.x*1.02,d.y*1.15,d.z*.95); paint(b,()=>mix(blue,blueD,.3)); studs.push(b); }
    L.tangoHalf=merge([g,...studs]); }
  /* 탱고 핵: 크레이터 많은 주황 공 */
  L.tangoCore=paint(rock(5.1,2,.06,[crater(1,.4,.6,.38,.2),crater(-.4,.6,.7,.25,.12),crater(.2,-.7,-.5,.22,.1)]),(c)=>NORM(.45-c.y*.55+.25*c.x));
  /* 스파이럴 조각: 화살촉 (+x 쪽이 뾰족), 뒤는 붉은 갈색, 앞은 베이지 */
  { const g=rock(7.7,1,.14,[crater(.3,.9,.1,.3,.14)]), a=g.attributes.position, v=V();
    for(let i=0;i<a.count;i++){ v.fromBufferAttribute(a,i); v.x*=1.9; const t=Math.max(0,(v.x+.4)/2.3); v.y*=(1-.82*t)*.75; v.z*=(1-.82*t)*.85; a.setXYZ(i,v.x,v.y,v.z); }
    L.arrow=paint(g,(c)=>mix(C('#5c4652'),C('#c4c3c6'),(c.x+.9)/1.9+.1*Math.sin(c.z*9))); }
  /* 스파이럴 핵: 보라→주황 노을빛 공 */
  L.spiralCore=paint(rock(3.3,2,.04,[crater(.9,.3,.3,.3,.1)]),(c)=>NORM(.5+c.y*.9-.15*Math.sin(c.x*6)));
  /* 드릴 머리: 붉은 바위 */
  L.drillBase=paint(rock(9.1,1,.17,[crater(-.2,.8,.4,.34,.2),crater(-.6,-.3,.7,.22,.12)]),(c)=>NORM(.4-c.y*.5));
  /* 드릴 날: 꼬인 홈이 파인 원뿔 (밑면 x=0 → 끝 x=2.3), 붉은 → 보라 → 옅은 청록 */
  { const H=2.3, g=new THREE.ConeGeometry(.82,H,9,10).toNonIndexed(), a=g.attributes.position, v=V();
    for(let i=0;i<a.count;i++){ v.fromBufferAttribute(a,i); const h=(v.y+H/2)/H, th=Math.atan2(v.z,v.x)+h*Math.PI*1.7, rr=Math.hypot(v.x,v.z)*(1-.2*Math.max(0,Math.sin(3*(Math.atan2(v.z,v.x))+h*Math.PI*5.1)));
      a.setXYZ(i,Math.cos(th)*rr,v.y,Math.sin(th)*rr); }
    g.rotateZ(-Math.PI/2); g.translate(H/2,0,0);
    L.drillCone=paint(g,(c)=>{ const h=c.x/H; return h<.55?mix(C('#8c5862'),C('#5f5c84'),h/.55):mix(C('#5f5c84'),C('#bccfdc'),(h-.55)/.45); }); }
  /* 스파이크: 붉은 보라 속 + 가시 8개 (밑은 붉고 끝은 회청색) */
  { const core=paint(rock(4.4,1,.2),(c)=>NORM(.45-c.y*.5)), parts=[core];
    const dirs=[[1,.1,0],[.5,.15,.86],[-.5,.05,.86],[-1,.12,0],[-.5,.1,-.86],[.5,.05,-.86],[.15,1,.1],[-.2,-.35,-.9]];   /* 마지막 가시: 바로 밑(-y)이면 바닥을 뚫어서 비스듬히 옆으로 (디렉터 12-23, 위에서는 원래 안 보이던 가시) */
    dirs.forEach((d,i)=>{ const dir=new THREE.Vector3(...d).normalize(), h=1.55+.25*hash(i,3,1), s=new THREE.ConeGeometry(.36,h,5,2).toNonIndexed(), sa=s.attributes.position, v=V();
      for(let k=0;k<sa.count;k++){ v.fromBufferAttribute(sa,k); v.x+=(hash(v.y,i,k%3)-.5)*.08; v.z+=(hash(i,v.y,1)-.5)*.08; sa.setXYZ(k,v.x,v.y,v.z); }
      s.translate(0,h/2+.55,0); s.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir)));
      paint(s,(c)=>mix(C('#6c4a62'),C('#b8c7d0'),(c.length()-.6)/1.3)); parts.push(s); });
    L.spikeStar=merge(parts); }
  /* 12-29 01:01 디렉터: 특수운석도 보통 운석과 같은 재질 (매끈한 음영 · 거칠기 1 · 같은 결 그림 · 같은 은은한 발광). 예전: 각진 면 + 결 없음 → 혼자 밝고 반짝 */
  const sphUV=(g)=>{ if(g.attributes.uv) return g; const a=g.attributes.position, uv=new Float32Array(a.count*2), v=V(); for(let i=0;i<a.count;i++){ v.fromBufferAttribute(a,i).normalize(); uv[i*2]=.5+Math.atan2(v.z,v.x)/(2*Math.PI); uv[i*2+1]=.5+Math.asin(Math.max(-1,Math.min(1,v.y)))/Math.PI; } g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); return g; };
  Object.values(L).forEach(sphUV);
  /* 보통 운석(CORES)은 면 방향이 안쪽을 향해 있어 아래 하늘빛(남색)만 받아 어둡고 차분하게 보임 → 특수운석도 면 방향을 뒤집어 똑같이 비춤 */
  const flipN=(m)=>{ m.onBeforeCompile=sh=>{ sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n objectNormal=-objectNormal;'); }; m.customProgramCacheKey=()=>'metflip'; return m; };
  const mat=()=>METLOOK.same!==false?flipN(new THREE.MeshStandardMaterial({color:new THREE.Color().setScalar(METCORE.mul||1),vertexColors:true,flatShading:false,roughness:1,metalness:0,map:(typeof METEOR_MAP!=='undefined'?METEOR_MAP:null),emissive:METLOOK.glowC,emissiveIntensity:METLOOK.glow}))
    :new THREE.MeshStandardMaterial({color:new THREE.Color().setScalar(METCORE.mul||1),vertexColors:true,flatShading:true,roughness:.92,metalness:0,emissive:METLOOK.glowC,emissiveIntensity:METLOOK.glow});
  /* 운석 하나에 입히기: 몸 모양을 바꾸고, 예전 덧붙임(금속 원뿔·가시·껍질·분홍 코 말고)을 새 모양으로 */
  function body(m,geo){ m.o.geometry=geo; const old=m.o.material; m.o.material=mat(); old.dispose(); if(m.crust){ m.o.remove(m.crust); m.crust=null; } }
  function strip(m,keep){ for(const c of [...m.o.children]) if(!keep||!keep(c)) m.o.remove(c); }
  function apply(m,kind){
    const k=kind||m.mx;
    if(k==='drill'||k==='drillM'||k==='drillS'){ body(m,L.drillBase); if(m.drillO){ m.drillO.geometry=L.drillCone; m.drillO.material=mat(); m.drillO.position.x=.55; } }
    else if(k==='spike'||k==='spikeM'||k==='spikeS'){ strip(m,c=>c===m.layRing||c===m.fireO); body(m,L.spikeStar);
      if(m.spin){ m.spin.y=(m.spin.y>=0?1:-1)*Math.max(.6,Math.hypot(m.spin.x,m.spin.y)); m.spin.x=0; } m.o.rotation.x=0; m.o.rotation.z=0; }   /* 디렉터 12-23: 구르면 가시가 바닥을 뚫음 → 바닥과 나란히 팽이처럼만 돎 */
    else if(k==='spiral'){ body(m,L.spiralCore); m.o.geometry=L.spiralCore; if(m.wrapO){ m.wrapO.children.forEach((c,i)=>{ c.geometry=L.arrow; c.material=mat(); c.scale.setScalar(.55); c.rotation.set(0,0,0); }); } }
    else if(k==='spiralM'){ body(m,L.arrow); if(m.wrapO){ m.wrapO.children.forEach(c=>{ c.geometry=L.arrow; c.material=mat(); c.scale.setScalar(.35); c.rotation.set(0,0,0); }); } }
    else if(k==='spiralS'){ body(m,L.arrow); }
    else if(k==='tangoB'){ body(m,L.tangoCore); }
    else if(k==='tangoM'||k==='tangoS'){ strip(m,c=>c===m.layRing||c===m.fireO); body(m,L.tangoHalf); }
  }
  function shells(B){ B.shells.forEach(sh=>{ sh.geometry=L.tangoHalf; const old=sh.material; sh.material=mat(); if(old!==metalMat) old.dispose(); sh.castShadow=true; }); B.look=true; }
  return {L,apply,shells,mat};
})();
