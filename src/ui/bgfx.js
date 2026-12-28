// BG-001 (12-28 21:35 디렉터): 남청색 우주 배경에 깊이층 — 성운 · 먼 행성(고른 말의 행성) · 별 2층 · 가끔 별똥별.
// 그림은 처음에 한 번만 캔버스로 그리고, 매 프레임은 위치만 옮김 (발열). 바닥(y≈-3.5) 바로 위에 깔아 전투 물체보다 항상 아래.
// 패럴랙스: p = 바닥과 같이 움직이는 정도 (0 = 화면에 붙음/아주 멂, 1 = 바닥과 같음). 성운 < 행성 < 먼 별 < 가까운 별.
const BGFX=(()=>{
  const C=BGCFG, Y=-(FLOOR.drop)+.03;
  const R=(a,b)=>a+Math.random()*(b-a);
  const hex=(h,a)=>{ const c=new THREE.Color(h); return `rgba(${c.r*255|0},${c.g*255|0},${c.b*255|0},${a})`; };
  /* 성운: 큰 색면 + 부드러운 그라데이션 (회화풍). 말마다 색 두 개 (THEME) */
  function nebulaCanvas(cols){ const S=C.nebRes, cv=document.createElement('canvas'); cv.width=cv.height=S; const x=cv.getContext('2d');
    x.clearRect(0,0,S,S);
    const blob=(cx,cy,r,col,a)=>{ const g=x.createRadialGradient(cx,cy,0,cx,cy,r); g.addColorStop(0,hex(col,a)); g.addColorStop(.55,hex(col,a*.45)); g.addColorStop(1,hex(col,0)); x.fillStyle=g; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill(); };
    for(let k=0;k<C.nebBlobs;k++){ const col=cols[k%cols.length]; const cx=R(.1,.9)*S, cy=R(.1,.9)*S;
      for(let j=0;j<5;j++) blob(cx+R(-.12,.12)*S,cy+R(-.08,.08)*S,R(.12,.26)*S,col,C.nebA*R(.6,1)); }   /* 덩어리마다 원 여러 개를 겹쳐 구름 결 */
    /* 가장자리는 투명하게 (판 경계 안 보이게) */
    x.globalCompositeOperation='destination-in'; const e=x.createRadialGradient(S/2,S/2,S*.25,S/2,S/2,S*.5); e.addColorStop(0,'rgba(0,0,0,1)'); e.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=e; x.fillRect(0,0,S,S);
    return cv; }
  /* 먼 행성: 단색 원 + 아래쪽 그늘 + 띠·고리 (말마다) */
  function planetCanvas(t){ const P=C.planets[t], S=512, cv=document.createElement('canvas'); cv.width=cv.height=S; const x=cv.getContext('2d'), c=S/2, r=S*.3;
    const ring=(back)=>{ if(!P.ring) return; x.save(); x.translate(c,c); x.rotate(P.ringTilt); x.scale(1,P.ringFlat); x.lineWidth=S*.035; x.strokeStyle=hex(P.ring,.55);
      x.beginPath(); x.arc(0,0,r*1.55,back?Math.PI:0,back?Math.PI*2:Math.PI); x.stroke(); x.lineWidth=S*.012; x.strokeStyle=hex(P.ring,.35); x.beginPath(); x.arc(0,0,r*1.78,back?Math.PI:0,back?Math.PI*2:Math.PI); x.stroke(); x.restore(); };
    ring(true);
    x.save(); x.beginPath(); x.arc(c,c,r,0,7); x.clip();
    const g=x.createLinearGradient(c-r,c-r,c+r,c+r); g.addColorStop(0,P.a); g.addColorStop(1,P.b); x.fillStyle=g; x.fillRect(0,0,S,S);
    if(P.bands) for(let i=0;i<P.bands;i++){ x.fillStyle=hex(i%2?P.a:P.b,.28); x.fillRect(0,c-r+(i+.3)*2*r/P.bands,S,2*r/P.bands*.45); }
    if(P.spot){ x.fillStyle=hex(P.spot,.55); x.beginPath(); x.ellipse(c+r*.3,c+r*.25,r*.2,r*.11,0,0,7); x.fill(); }
    const sh=x.createRadialGradient(c-r*.45,c-r*.45,r*.2,c,c,r*1.15); sh.addColorStop(0,'rgba(255,255,255,0.08)'); sh.addColorStop(.6,'rgba(0,0,0,0)'); sh.addColorStop(1,'rgba(4,8,30,0.75)'); x.fillStyle=sh; x.fillRect(0,0,S,S);
    x.restore(); ring(false);
    return cv; }
  const flat=(w,h)=>new THREE.PlaneGeometry(w,h).rotateX(-Math.PI/2);
  const mat=(tex,op)=>new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:op,depthWrite:false,fog:false});
  let neb=null, nebTex=null, planet=null, planetT=-1, stars=[], shoot=null, shootT=R(4,9), themeT=-1;
  function build(){
    nebTex=new THREE.CanvasTexture(nebulaCanvas(C.theme[sel]||C.theme[1])); nebTex.wrapS=nebTex.wrapT=THREE.MirroredRepeatWrapping;
    neb=new THREE.Mesh(flat(C.nebSize,C.nebSize),mat(nebTex,C.nebOp)); neb.position.y=Y; neb.renderOrder=-5; scene.add(neb); themeT=sel;
    planet=new THREE.Mesh(flat(C.planetSize,C.planetSize),mat(null,C.planetOp)); planet.position.y=Y+.01; planet.renderOrder=-4; scene.add(planet);
    for(const L of C.starLayers){ const n=L.n, p=new Float32Array(n*3); for(let i=0;i<n;i++){ p[i*3]=R(-1,1)*C.starSpan; p[i*3+1]=0; p[i*3+2]=R(-1,1)*C.starSpan; }
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3));
      const o=new THREE.Points(g,new THREE.PointsMaterial({color:L.c,size:L.size,transparent:true,opacity:L.op,depthWrite:false,sizeAttenuation:true}));
      o.position.y=Y+.02; o.renderOrder=-3; scene.add(o); stars.push({o,p:L.p}); }
    { const cv=document.createElement('canvas'); cv.width=256; cv.height=8; const x=cv.getContext('2d'), g=x.createLinearGradient(0,0,256,0); g.addColorStop(0,'rgba(255,240,250,0)'); g.addColorStop(.85,'rgba(255,240,250,.9)'); g.addColorStop(1,'rgba(255,255,255,1)'); x.fillStyle=g; x.fillRect(0,0,256,8);
      shoot=new THREE.Mesh(flat(1,1),mat(new THREE.CanvasTexture(cv),0)); shoot.position.y=Y+.03; shoot.renderOrder=-2; shoot.visible=false; scene.add(shoot); shoot.userData={t:0}; } }
  function setPlanet(t){ planetT=t; if(planet.material.map) planet.material.map.dispose(); planet.material.map=new THREE.CanvasTexture(planetCanvas(t)); planet.material.needsUpdate=true;
    if(themeT!==t){ const old=nebTex; nebTex=new THREE.CanvasTexture(nebulaCanvas(C.theme[t]||C.theme[1])); nebTex.wrapS=nebTex.wrapT=THREE.MirroredRepeatWrapping; neb.material.map=nebTex; neb.material.needsUpdate=true; if(old) old.dispose(); themeT=t; } }
  function step(dt){ if(!C.on){ if(neb){ neb.visible=planet.visible=false; stars.forEach(s=>s.o.visible=false); shoot.visible=false; } return; }
    if(!neb) build(); if(planetT!==sel) setPlanet(sel);
    const fx=FOC.x, fz=FOC.z;
    neb.visible=true; neb.position.x=fx*(1-C.pNeb); neb.position.z=fz*(1-C.pNeb); nebTex.offset.x+=dt*C.nebDrift; nebTex.offset.y+=dt*C.nebDrift*.6;
    const P=C.planets[sel]; planet.visible=!!P&&C.planetOn; planet.position.x=fx*(1-C.pPlanet)+C.planetAt[0]; planet.position.z=fz*(1-C.pPlanet)+C.planetAt[1];
    for(const s of stars){ s.o.visible=true; s.o.position.x=fx*(1-s.p); s.o.position.z=fz*(1-s.p); }
    /* 별똥별: 가끔, 어둡게 */
    const u=shoot.userData; if(u.t>0){ u.t-=dt; const q=1-u.t/C.shootT; shoot.position.x=u.x+u.dx*q*C.shootLen*2; shoot.position.z=u.z+u.dz*q*C.shootLen*2; shoot.material.opacity=C.shootOp*Math.sin(Math.PI*q); if(u.t<=0) shoot.visible=false; }
    else if((shootT-=dt)<=0){ shootT=R(C.shootGap[0],C.shootGap[1]); const a=R(-.5,.5)+Math.PI*.8; u.dx=Math.cos(a); u.dz=Math.sin(a); u.x=fx+R(-22,22)-u.dx*C.shootLen; u.z=fz+R(-26,4)-u.dz*C.shootLen; u.t=C.shootT;
      shoot.scale.set(C.shootLen,1,.18); shoot.rotation.y=-a; shoot.visible=true; } }
  return {step};
})();
