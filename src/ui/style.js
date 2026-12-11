// 화풍: 'dream' = 몽환 우주 (남색 + 노이즈 결 + 파스텔 그라데이션 + 빛 번짐 + 동심원) · 'base' = 예전 그대로
// 게임 세계만 바꿈. UI(카드·HUD)는 납작한 포스터 스타일로 따로 감. ⚙ 의 '화풍' 버튼으로 전환 (새로고침)
let ART='dream'; try{ ART=localStorage.getItem('art')||'dream'; }catch(_){}
function grainCanvas(W,H,base,amt){ const c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'); base(x,W,H);
  const im=x.getImageData(0,0,W,H), d=im.data; for(let i=0;i<d.length;i+=4){ const n=(Math.random()-.5)*amt; d[i]+=n; d[i+1]+=n; d[i+2]+=n; } x.putImageData(im,0,0); return c; }
function glowSprite(c,size,op=.55){ const cv=document.createElement('canvas'); cv.width=cv.height=128; const x=cv.getContext('2d'), g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,c); g.addColorStop(.35,c.replace(/[\d.]+\)$/,(op*.5)+')')); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,128,128);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:op})); s.scale.setScalar(size); return s; }
if(ART==='dream'){
  /* 바탕: 깊은 남색 + 가운데 청록 빛 + 거친 결 */
  const bg=grainCanvas(256,512,(x,W,H)=>{ const g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,'#14286a'); g.addColorStop(.55,'#0c1a4c'); g.addColorStop(1,'#060d2c'); x.fillStyle=g; x.fillRect(0,0,W,H);
    [['rgba(90,220,230,.16)',128,250,190],['rgba(150,120,240,.14)',40,90,150],['rgba(240,140,200,.08)',220,420,140]].forEach(([c,cx,cy,r])=>{ const q=x.createRadialGradient(cx,cy,0,cx,cy,r); q.addColorStop(0,c); q.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=q; x.fillRect(0,0,W,H); }); },26);
  scene.background=new THREE.CanvasTexture(bg);
  /* 바닥: 결 있는 남색 판, 동심원 더 많이 · 가늘게 */
  const fl=grainCanvas(512,512,(x,W,H)=>{ const g=x.createRadialGradient(W/2,H/2,0,W/2,H/2,W/2); g.addColorStop(0,'#1d3f86'); g.addColorStop(.25,'#152f6e'); g.addColorStop(1,'#0b1a4a'); x.fillStyle=g; x.fillRect(0,0,W,H); },22);
  disc.material=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(fl),transparent:true,opacity:.92,depthWrite:false});
  scene.children.filter(o=>o.geometry&&o.geometry.type==='RingGeometry'&&Math.abs(o.position.y-.02)<1e-3).forEach(o=>{ o.material.color.set('#9fe6ff'); o.material.opacity=.16; });
  [8.5,18,30,45].forEach(r=>{ const m=new THREE.Mesh(new THREE.RingGeometry(r-.04,r+.04,128).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#c6f4ff',transparent:true,opacity:.09,depthWrite:false})); m.position.y=.02; scene.add(m); });
  /* 지구: 레퍼런스(납작한 만화 지구)처럼 조명 안 받는 단색. 파랑 바다 + 연두노랑 대륙, 왼쪽 아래 그림자 초승달 · 오른쪽 위 하이라이트 호 · 아래 하늘색 테두리
     바닥에 남색 동심원 대기층 3겹 */
  const land=noiseTex(512,256,3,(n,v)=>{ const lat=Math.abs(v-.5)*2; let c=[58,124,196]; if(lat<.88) c=mix(c,[211,230,108],sm(.57,.585,n)); return [c[0],c[1],c[2],255]; });
  ocean.geometry.dispose(); ocean.geometry=new THREE.SphereGeometry(6,64,48);
  ocean.material=new THREE.ShaderMaterial({uniforms:{map:{value:land}},
    vertexShader:'varying vec2 vU; varying vec3 vN; void main(){ vU=uv; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform sampler2D map; varying vec2 vU; varying vec3 vN;
      void main(){ vec3 c=texture2D(map,vU).rgb; float d=dot(vN,normalize(vec3(-.65,-.55,.35)));
        if(d>.62) c*=.66; else if(d>.42) c*=.82;
        float h=dot(vN,normalize(vec3(.55,.6,.55))); if(h>.86&&h<.93) c=mix(c,vec3(1.),.28);
        float r=1.-vN.z; if(r>.82&&vN.y<.1) c=mix(c,vec3(.62,.84,1.),.55);
        gl_FragColor=vec4(c,1.); }`});
  ocean.castShadow=false; clouds.visible=false;
  { const cv=document.createElement('canvas'); cv.width=cv.height=256; const x=cv.getContext('2d');
    [[128,'rgba(18,40,92,.55)'],[104,'rgba(22,50,110,.7)'],[86,'rgba(28,64,130,.85)']].forEach(([r,c])=>{ x.fillStyle=c; x.beginPath(); x.arc(128,128,r,0,7); x.fill(); });
    const h=new THREE.Mesh(new THREE.PlaneGeometry(21,21).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false})); h.position.y=.01; scene.add(h); }
    /* 운석: 남색 바탕에서 잘 보이게 따뜻한 색. 위 살구 → 아래 장밋빛 보라, 겉껍질은 진한 자주 */
  CORES.forEach(g=>grad(g,'#ffe0c4','#e0789c',.06)); CRUSTS.forEach(g=>grad(g,'#f0a0bc','#8a4a8e',.06));
  /* 빛: 차갑게, 탄은 살짝 스스로 빛남 */
  scene.children.filter(o=>o.isHemisphereLight).forEach(h=>{ h.color.set('#dfe8ff'); h.groundColor.set('#2a3a7a'); h.intensity=.8; });
  sun.color.set('#fff0f4'); sun.intensity=.7;
  /* 도형 재질 (레퍼런스: 로우폴리 단색 면): 면마다 평평하게(각진 음영), 무광, 금속감 없음, 색 그라데이션 없이 한 색. 색은 조금 눌러서(×0.82) 빛 받아도 하얗게 안 뜨게, 스스로 빛남은 아주 약하게 */
  const low=(m,c,glow=.05)=>{ m.vertexColors=false; m.color=new THREE.Color(c).multiplyScalar(.82); m.flatShading=true; m.metalness=0; m.roughness=1; m.emissive=new THREE.Color(c); m.emissiveIntensity=glow; m.needsUpdate=true; };
  MAT.forEach((m,i)=>low(m,TYPES[i].c));
  low(player.material,'#5EEAD4'); AI.forEach((a,i)=>low(a.o.material,AIDEF[i][1]));
  /* 도형 모양: 각기둥은 모서리를 평평하게 살짝 깎음 (작은 베벨) · 별과 수리검은 세모처럼 크게 깎아 보석처럼 각진 면 (큰 베벨) */
  const outline=(n,r,r2=0,rot=0)=>{ const sh=new THREE.Shape(), k=r2?2*n:n; for(let i=0;i<k;i++){ const a=rot-Math.PI/2+i*Math.PI*2/k, rr=r2&&i%2?r2:r; i?sh.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):sh.moveTo(Math.cos(a)*rr,Math.sin(a)*rr); } return sh; };
  const solid=(sh,h,bv,bt=bv)=>{ const g=new THREE.ExtrudeGeometry(sh,{depth:Math.max(.02,h-2*bt),bevelEnabled:true,bevelThickness:bt,bevelSize:bv,bevelSegments:1,curveSegments:1}); g.center(); g.rotateX(-Math.PI/2); return g; };
  const prism=(n,r,h,bv=Math.min(.09,r*.14),rot=0)=>solid(outline(n,r-bv,0,rot),h,bv);
  const gem=(n,r1,r2,h)=>solid(outline(n,r1*.62,r2*.62),h,r2*.55,h*.42);
  GEO[0]=prism(5,.55,.38); GEO[4]=gem(5,.72,.3,.42); GEO[5]=prism(4,.58,.82,.08,Math.PI/4); GEO[6]=prism(8,.72,.4); GEO[7]=prism(6,.85,.45);
  const P0=player.geometry; player.geometry=prism(8,1.15,.75,.14); P0.dispose();
  const AG=[null,gem(5,1.25,.55,.6),prism(4,1.06,.75,.12,Math.PI/4),null,prism(5,1,.7,.12),prism(6,1.05,.7,.12),prism(4,.99,.7,.12,Math.PI/4)];
  AI.forEach((a,i)=>{ if(AG[i]){ a.o.geometry.dispose(); a.o.geometry=AG[i]; } });
  const shurG=gem(4,1.05,.3,.3);
  shuriken=function(){ const g=new THREE.Group(); g.add(mesh(shurG,MAT[3])); return g; };
}
