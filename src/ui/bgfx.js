// BG-001 (12-28 21:35 · 22:21 디렉터): 남청색 우주 배경에 깊이층.
// 성운(가스 구름)은 바닥 그림 안에 섞어 그림 (판 이음매에서 잘리지 않고, 바닥은 불투명 그대로 = 겹침 없음). 작은 납작한 행성들은 바깥 판 위, 별 2층은 바닥 위.
// 그림은 처음 한 번만 캔버스로 그리고, 매 프레임은 위치·텍스처 오프셋만 (발열). 🔥 '배경 깊이층'으로 끄면 바닥도 다시 불투명.
// 패럴랙스: p = 바닥과 같이 움직이는 정도 (0 = 화면에 붙음, 1 = 바닥과 같음). 성운 < 행성 < 먼 별 < 가까운 별.
const BGFX=(()=>{
  const C=BGCFG, YF=-(FLOOR.drop), YTOP=YF+.03;
  const R=(a,b)=>a+Math.random()*(b-a);
  const hex=(h,a)=>{ const c=new THREE.Color(h); return `rgba(${c.r*255|0},${c.g*255|0},${c.b*255|0},${a})`; };
  /* 성운: 큰 색면 + 부드러운 그라데이션 (회화풍). 말마다 색 (THEME) */
  function nebulaCanvas(cols){ const S=C.nebRes, cv=document.createElement('canvas'); cv.width=cv.height=S; const x=cv.getContext('2d');
    const blob=(cx,cy,r,col,a)=>{ const g=x.createRadialGradient(cx,cy,0,cx,cy,r); g.addColorStop(0,hex(col,a)); g.addColorStop(.55,hex(col,a*.45)); g.addColorStop(1,hex(col,0)); x.fillStyle=g; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill(); };
    for(let k=0;k<C.nebBlobs;k++){ const col='#'+new THREE.Color(cols[k%cols.length]).multiplyScalar(C.nebDark).getHexString();   /* 12-28 22:53 디렉터: 구름만 어둡게 (뿌옇게 뜨지 않게), 별점은 그대로 밝게 */ const cx=R(.1,.9)*S, cy=R(.1,.9)*S;
      for(let j=0;j<5;j++) blob(cx+R(-.12,.12)*S,cy+R(-.08,.08)*S,R(.12,.26)*S,col,C.nebA*R(.6,1)); }   /* 덩어리마다 원 여러 개를 겹쳐 구름 결 */
    for(let k=0;k<(C.nebDots||0);k++){ const r=Math.random()<.08?R(1.4,2.2):R(.5,1.1); x.fillStyle=`rgba(235,244,255,${R(.55,1)})`; x.beginPath(); x.arc(R(0,S),R(0,S),r,0,7); x.fill(); }   /* 성운 속 작은 별점 (12-28 22:45 더 화려하게) */
    x.globalCompositeOperation='destination-in'; const e=x.createRadialGradient(S/2,S/2,S*.25,S/2,S/2,S*.5); e.addColorStop(0,'rgba(0,0,0,1)'); e.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=e; x.fillRect(0,0,S,S);
    return cv; }
  /* 작은 행성: 납작한 단색 + 각진 면 두세 개(플랫·패시티드) + 고리는 선 하나. 지구보다 작게 */
  function planetCanvas(P){ const S=128, cv=document.createElement('canvas'); cv.width=cv.height=S; const x=cv.getContext('2d'), c=S/2, r=S*.3;
    const ring=(back)=>{ if(!P.ring) return; x.save(); x.translate(c,c); x.rotate(P.ringTilt); x.scale(1,P.ringFlat); x.lineWidth=S*.045; x.strokeStyle=P.ring;
      x.beginPath(); x.arc(0,0,r*1.6,back?Math.PI:0,back?Math.PI*2:Math.PI); x.stroke(); x.restore(); };
    ring(true);
    x.save(); x.beginPath(); for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; x.lineTo(c+Math.cos(a)*r,c+Math.sin(a)*r); } x.closePath(); x.clip();   /* 10각 실루엣 = 로우폴리 */
    x.fillStyle=P.a; x.fillRect(0,0,S,S);
    x.fillStyle=P.b; x.beginPath(); x.moveTo(c+r*.2,c-r*1.1); x.lineTo(c+r*1.2,c-r*.2); x.lineTo(c+r*1.2,c+r*1.2); x.lineTo(c-r*.9,c+r*1.2); x.lineTo(c-r*.2,c+r*.35); x.closePath(); x.fill();   /* 그늘 면 */
    x.fillStyle=hex('#ffffff',.14); x.beginPath(); x.moveTo(c-r*1.1,c-r*.1); x.lineTo(c-r*.3,c-r*1.1); x.lineTo(c+r*.1,c-r*.5); x.lineTo(c-r*.55,c+r*.05); x.closePath(); x.fill();   /* 밝은 면 */
    if(P.band){ x.fillStyle=hex(P.band,.5); x.fillRect(0,c-r*.18,S,r*.22); x.fillRect(0,c+r*.32,S,r*.12); }
    x.restore(); ring(false);
    return cv; }
  const flat=(w,h)=>new THREE.PlaneGeometry(w,h).rotateX(-Math.PI/2);
  const mat=(tex,op)=>new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:op,depthWrite:false,fog:false});
  let built=false, nebTex=null, planets=[], stars=[], shoot=null, shootT=R(4,9), themeT=-1;
  function build(){
    nebTex=new THREE.CanvasTexture(nebulaCanvas(C.theme[sel]||C.theme[1])); nebTex.wrapS=nebTex.wrapT=THREE.MirroredRepeatWrapping; NEBU.nebT.value=nebTex; NEBU.nebS.value=C.nebSize; themeT=sel; built=true;
    for(const P of C.planetList){ const o=new THREE.Mesh(flat(P.s,P.s),mat(new THREE.CanvasTexture(planetCanvas(P)),C.planetOp)); o.position.set(P.at[0],YF+.02,P.at[1]); o.renderOrder=-1; scene.add(o); planets.push(o); }
    const dotTex=(()=>{ const cv=document.createElement('canvas'); cv.width=cv.height=64; const x=cv.getContext('2d'), g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(255,255,255,.85)'); g.addColorStop(.6,'rgba(255,255,255,.2)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(cv); })();   /* 12-28 23:08 디렉터: 네모 알갱이 → 둥글고 부드러운 별 */
    for(const L of C.starLayers){ const n=L.n, S=C.starSpan, p=new Float32Array(n*3), col=new Float32Array(n*3), c0=new THREE.Color(L.c), c1=new THREE.Color(L.c2||L.c);
      for(let i=0;i<n;i++){ p[i*3]=R(-1,1)*S; p[i*3+1]=0; p[i*3+2]=R(-1,1)*S; const b=Math.pow(Math.random(),L.pow||2.2)*(1-L.bMin)+L.bMin, c=c0.clone().lerp(c1,Math.random()).multiplyScalar(b); col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b; }   /* 12-28 23:24: 별마다 밝기 다르게 (대부분 어둡고 몇 개만 밝게) */
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('color',new THREE.BufferAttribute(col,3));
      const U={stC:{value:new THREE.Vector2()},stP:{value:L.p},stS:{value:S}};
      const m=new THREE.PointsMaterial({map:dotTex,alphaTest:.01,vertexColors:true,size:L.size,transparent:true,opacity:L.op,depthWrite:false,sizeAttenuation:true,blending:THREE.AdditiveBlending});
      m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); sh.vertexShader='uniform vec2 stC; uniform float stP,stS;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.xz=mod(position.xz-stP*stC+stS,2.*stS)-stS+stC;'); };   /* 화면 따라 감싸기: 빠른 앞층도 끝없이 */
      const o=new THREE.Points(g,m); o.frustumCulled=false; o.position.y=YTOP+.02+(L.y||0); o.renderOrder=-1; scene.add(o); stars.push({o,U}); }
    { const cv=document.createElement('canvas'); cv.width=256; cv.height=8; const x=cv.getContext('2d'), g=x.createLinearGradient(0,0,256,0); g.addColorStop(0,'rgba(255,240,250,0)'); g.addColorStop(.85,'rgba(255,240,250,.9)'); g.addColorStop(1,'rgba(255,255,255,1)'); x.fillStyle=g; x.fillRect(0,0,256,8);
      shoot=new THREE.Mesh(flat(1,1),mat(new THREE.CanvasTexture(cv),0)); shoot.position.y=YTOP+.03; shoot.renderOrder=-1; shoot.visible=false; scene.add(shoot); shoot.userData={t:0}; } }
  function setTheme(t){ const old=nebTex; nebTex=new THREE.CanvasTexture(nebulaCanvas(C.theme[t]||C.theme[1])); nebTex.wrapS=nebTex.wrapT=THREE.MirroredRepeatWrapping; NEBU.nebT.value=nebTex; if(old) old.dispose(); themeT=t; }
  function step(dt){ if(!C.on){ NEBU.nebK.value=0; NEBU.nebCon.value=1; NEBU.nebG.value=1; if(built){ planets.forEach(o=>o.visible=false); stars.forEach(s=>s.o.visible=false); shoot.visible=false; } return; }
    if(!built) build(); if(themeT!==sel) setTheme(sel);
    const fx=FOC.x, fz=FOC.z;
    NEBU.nebK.value=C.nebOp; NEBU.nebCon.value=C.nebCon; NEBU.nebTC.value=C.nebTC; NEBU.nebKn.value=C.nebKnee; NEBU.nebKs.value=C.nebKneeS; NEBU.nebG.value=C.floorGain; NEBU.eK.value=EARTHF.on?EARTHF.dark:0; NEBU.eR.value=EARTHF.r; NEBU.nebC.value.set(fx*(1-C.pNeb),fz*(1-C.pNeb)); NEBU.nebO.value.x+=dt*C.nebDrift; NEBU.nebO.value.y+=dt*C.nebDrift*.6;   /* 패럴랙스 + 천천히 흐름 */
    for(const o of planets) o.visible=C.planetOn;   /* 작은 행성은 바깥 판 위에 고정 (판 따라 움직임) */
    for(const s of stars){ s.o.visible=true; s.U.stC.value.set(fx,fz); }   /* p = 바닥 대비 화면에서 흐르는 속도 (0=화면 고정, 1=바닥과 같이, 1보다 크면 바닥보다 빨리), 방향은 말 이동 반대 */
    /* 별똥별: 가끔, 어둡게 */
    const u=shoot.userData; if(u.t>0){ u.t-=dt; const q=1-u.t/C.shootT; shoot.position.x=u.x+u.dx*q*C.shootLen*2; shoot.position.z=u.z+u.dz*q*C.shootLen*2; shoot.material.opacity=C.shootOp*Math.sin(Math.PI*q); if(u.t<=0) shoot.visible=false; }
    else if((shootT-=dt)<=0){ shootT=R(C.shootGap[0],C.shootGap[1]); const a=R(-.5,.5)+Math.PI*.8; u.dx=Math.cos(a); u.dz=Math.sin(a); u.x=fx+R(-22,22)-u.dx*C.shootLen; u.z=fz+R(-26,4)-u.dz*C.shootLen; u.t=C.shootT;
      shoot.scale.set(C.shootLen,1,.18); shoot.rotation.y=-a; shoot.visible=true; } }
  return {step};
})();
