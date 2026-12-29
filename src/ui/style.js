// 화풍: 'dream' = 몽환 우주 (남색 + 노이즈 결 + 파스텔 그라데이션 + 빛 번짐 + 동심원) · 'base' = 예전 그대로
// 게임 세계만 바꿈. UI(카드·HUD)는 납작한 포스터 스타일로 따로 감. ⚙ 의 '화풍' 버튼으로 전환 (새로고침)
let ART='dream', artStep=null, artSel=null, aiArt=null; try{ ART=localStorage.getItem('art')||'dream'; }catch(_){}
const FACE_FIX=ART==='dream';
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
  /* 바닥: 결 있는 남색 판 (끝은 배경으로 스르륵 사라져 경계가 안 보임), 동심원 더 많이 · 가늘게 */
  const fl=grainCanvas(512,512,(x,W,H)=>{ const g=x.createRadialGradient(W/2,H/2,0,W/2,H/2,W/2); g.addColorStop(0,'#1d3f86'); g.addColorStop(.25,'#152f6e'); g.addColorStop(1,'#0b1a4a'); x.fillStyle=g; x.fillRect(0,0,W,H); },22);
  disc.material=new THREE.MeshBasicMaterial({vertexColors:true,map:new THREE.CanvasTexture(fl)}); disc.material.color.setScalar(FLOOR.bright*FLOOR.discMul);
  disc.material.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,NEBU); sh.vertexShader='varying vec2 vNW;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vNW=(modelMatrix*vec4(transformed,1.)).xz;'); sh.fragmentShader='varying vec2 vNW;\n'+NEBGLSL+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=nebMix(diffuseColor.rgb,vNW);'); };   /* BG-001: 안쪽 판에도 성운. 그릇 가장자리를 어둡게 하는 정점색 뒤에 섞어야 판 이음매에서 끊기지 않음 (12-28 22:38 디렉터: 경계가 뚜렷) */   /* PRF-001 바닥 합치기: 불투명 (예전 투명도 .92 → 밝기로 대신), 맨 먼저 칠해져 위의 투명한 것(하늬 장판 등)을 덮지 않음 */   /* 바닥 살짝 밝게 → 그림자가 또렷 */
  /* 바깥 판 (BOARD_R → OUTER_R): 결 그림을 늘리지 않고 타일로 반복 (해상도 그대로), 안쪽 판과 이어지고 바깥 끝으로 갈수록 투명 */
  { const tile=new THREE.CanvasTexture(grainCanvas(256,256,(x,W,H)=>{ x.fillStyle='#808080'; x.fillRect(0,0,W,H); },60)); tile.wrapS=tile.wrapT=THREE.RepeatWrapping;
    const omOf=(opaque)=>new THREE.ShaderMaterial({transparent:!opaque,depthWrite:opaque,uniforms:Object.assign({tile:{value:tile},r0:{value:BOARD_R},r1:{value:OUTER_R},fa:{value:1}},NEBU),
      vertexShader:'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader:NEBGLSL+`uniform sampler2D tile; uniform float r0,r1,fa; varying vec3 vW;
        void main(){ float r=length(vW.xz); float g=texture2D(tile,vW.xz/56.).r-.5;
          vec3 c=(mix(vec3(.043,.102,.29),vec3(.035,.075,.22),smoothstep(r0,r1,r))+g*.36)*${FLOOR.bright.toFixed(3)}; c=nebMix(c,vW.xz);
          float a=smoothstep(r0-6.,r0+2.,r)*(1.-smoothstep(r1*.62,r1,r))*.92; gl_FragColor=vec4(c*${opaque?FLOOR.discMul.toFixed(3):'1.'},${opaque?'fa':'a'}); }`});
    /* PRF-001 바닥 합치기: 바깥 판을 세 장으로 — 안쪽 판과 섞이는 얇은 띠(투명) · 가운데 넓은 부분(불투명, 투명 겹침 없음) · 바깥 끝 배경으로 사라지는 띠(투명) */
    const rA=BOARD_R+2, rB=OUTER_R*.62;
    const band=new THREE.Mesh(new THREE.RingGeometry(BOARD_R-6,rA,96,1).rotateX(-Math.PI/2),omOf(false)); band.position.y=-.04-FLOOR.drop; band.renderOrder=-2; scene.add(band);
    const mid=new THREE.Mesh(new THREE.RingGeometry(rA,rB,96,1).rotateX(-Math.PI/2),omOf(true)); mid.position.y=-.06-FLOOR.drop; scene.add(mid); FLOORMESH.push(disc,mid);   /* BG-001: 배경 깊이층 켜면 이 둘을 살짝 투명하게 (밑층 성운이 비치게) */
    const outer=new THREE.Mesh(new THREE.RingGeometry(rB,OUTER_R,96,1).rotateX(-Math.PI/2),omOf(false)); outer.position.y=-.06-FLOOR.drop;   /* 바깥 판 3장도 FLOOR.drop 만큼 같이 내림 (디렉터 12-23: 바깥쪽에서 스파이크 가시 끝이 판에 박힘) */ outer.renderOrder=-2; scene.add(outer);
    /* 바깥 판의 작은 별·자갈 점: 바닥에 붙어 있어서 말이 움직이면 같이 흘러가 보임 */
    const N=900, pp=new Float32Array(N*3); for(let i=0;i<N;i++){ const a=Math.random()*Math.PI*2, r=BOARD_R*.6+Math.sqrt(Math.random())*(OUTER_R*.95-BOARD_R*.6); pp[i*3]=Math.cos(a)*r; pp[i*3+1]=.03; pp[i*3+2]=Math.sin(a)*r; }
    const pg=new THREE.BufferGeometry(); pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
    scene.add(new THREE.Points(pg,new THREE.PointsMaterial({color:'#bcd6ff',size:.28,transparent:true,opacity:.55,depthWrite:false}))); }
  scene.children.filter(o=>o.geometry&&o.geometry.type==='RingGeometry'&&Math.abs(o.position.y-.02)<1e-3).forEach(o=>{ o.material.color.set('#9fe6ff'); o.material.opacity=.16; });
  [8.5,18,30,45].forEach(r=>{ const m=new THREE.Mesh(bend(new THREE.RingGeometry(r-.04,r+.04,128).rotateX(-Math.PI/2)),new THREE.MeshBasicMaterial({color:'#c6f4ff',transparent:true,opacity:.09,depthWrite:false})); m.position.y=.02; scene.add(m); });
  /* 지구: 레퍼런스(납작한 만화 지구)처럼 조명 안 받는 단색. 파랑 바다 + 연두노랑 대륙, 왼쪽 아래 그림자 초승달 · 오른쪽 위 하이라이트 호 · 아래 하늘색 테두리
     바닥에 남색 동심원 대기층 3겹 */
  const land=noiseTex(512,256,3,(n,v)=>{ const lat=Math.abs(v-.5)*2; let c=[58,124,196]; if(lat<.88) c=mix(c,[211,230,108],sm(.57,.585,n)); return [c[0],c[1],c[2],255]; });
  ocean.geometry.dispose(); ocean.geometry=new THREE.SphereGeometry(6,64,48);
  ocean.material=new THREE.ShaderMaterial({uniforms:{map:{value:land}},
    vertexShader:'varying vec2 vU; varying vec3 vN; void main(){ vU=uv; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform sampler2D map; varying vec2 vU; varying vec3 vN;
      void main(){ vec3 c=texture2D(map,vU).rgb; float d=dot(vN,normalize(vec3(-.65,-.55,.35)));
        float L=dot(c,vec3(.3,.59,.11)); c=mix(vec3(L),c,.66);
        float gn=fract(sin(dot(floor(vU*vec2(900.,450.)),vec2(12.9898,78.233)))*43758.5453); c*=.94+gn*.1;
        if(d>.62) c*=.66; else if(d>.42) c*=.82;
        float h=dot(vN,normalize(vec3(.55,.6,.55))); if(h>.86&&h<.93) c=mix(c,vec3(1.),.28);
        float r=1.-vN.z; if(r>.82&&vN.y<.1) c=mix(c,vec3(.62,.84,1.),.55);
        gl_FragColor=vec4(c,1.); }`});
  ocean.castShadow=!EARTHF.on; clouds.visible=false;   /* 12-29 00:02: 지구 그림자는 휘어진 바닥에서 깨져 보여 → 필터로 대신 */
  if(!EARTHF.on){ const cv=document.createElement('canvas'); cv.width=cv.height=256; const x=cv.getContext('2d');
    [[128,'rgba(18,40,92,.55)'],[104,'rgba(22,50,110,.7)'],[86,'rgba(28,64,130,.85)']].forEach(([r,c])=>{ x.fillStyle=c; x.beginPath(); x.arc(128,128,r,0,7); x.fill(); });
    const h=new THREE.Mesh(bend(new THREE.PlaneGeometry(21,21,42,42).rotateX(-Math.PI/2)),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false})); h.position.y=.01; scene.add(h); }
    /* 운석: 남색 바탕에서 잘 보이게 따뜻한 색. 위 살구 → 아래 장밋빛 보라, 겉껍질은 진한 자주 */
  CORES.forEach(g=>grad(g,'#ecd6c4','#c08a9c',.06)); CRUSTS.forEach(g=>grad(g,'#d4a8b6','#7a5a82',.06));
  /* 빛: 차갑게, 탄은 살짝 스스로 빛남 */
  scene.children.filter(o=>o.isHemisphereLight).forEach(h=>{ h.color.set('#dfe8ff'); h.groundColor.set('#2a3a7a'); h.intensity=.8; });
  sun.color.set('#fff0f4'); sun.intensity=.7;
  /* 도형 재질 (레퍼런스: 로우폴리 단색 면): 면마다 평평하게(각진 음영), 무광, 금속감 없음, 색 그라데이션 없이 한 색. 색은 조금 눌러서(×0.82) 빛 받아도 하얗게 안 뜨게, 스스로 빛남은 아주 약하게 */
  /* 고르기 아이콘처럼 살짝 저채도 + 미세한 결 (모든 도형이 같은 결 그림을 곱함) */
  const grainMap=new THREE.CanvasTexture(grainCanvas(128,128,(x,W,H)=>{ x.fillStyle='#ececec'; x.fillRect(0,0,W,H); },26)); grainMap.wrapS=grainMap.wrapT=THREE.RepeatWrapping;
  METEOR_MAP=grainMap; crustMat.map=grainMap; crustMat.needsUpdate=true;   /* 운석에도 같은 결 */
  const soft=c=>{ const k=new THREE.Color(c), h={}; k.getHSL(h); k.setHSL(h.h,h.s*.62,Math.min(.78,h.l*.96)); return k; };
  const low=(m,c,glow=.05)=>{ m.vertexColors=false; m.color=soft(c).multiplyScalar(.86); m.map=grainMap; m.flatShading=true; m.metalness=0; m.roughness=1; m.emissive=soft(c); m.emissiveIntensity=glow; m.needsUpdate=true; };
  MAT.forEach((m,i)=>low(m,TYPES[i].c));
  low(player.material,'#5EEAD4'); AI.forEach((a,i)=>low(a.o.material,AIDEF[i][1]));
  /* 도형 모양: 각기둥은 모서리를 평평하게 살짝 깎음 (작은 베벨) · 별과 수리검은 세모처럼 크게 깎아 보석처럼 각진 면 (큰 베벨) */
  const outline=(n,r,r2=0,rot=0)=>{ const sh=new THREE.Shape(), k=r2?2*n:n; for(let i=0;i<k;i++){ const a=rot-Math.PI/2+i*Math.PI*2/k, rr=r2&&i%2?r2:r; i?sh.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):sh.moveTo(Math.cos(a)*rr,Math.sin(a)*rr); } return sh; };
  const solid=(sh,h,bv,bt=bv)=>{ const g=new THREE.ExtrudeGeometry(sh,{depth:Math.max(.02,h-2*bt),bevelEnabled:true,bevelThickness:bt,bevelSize:bv,bevelSegments:1,curveSegments:1}); g.center(); g.rotateX(-Math.PI/2); return g; };
  const prism=(n,r,h,bv=Math.min(.09,r*.14),rot=0)=>solid(outline(n,r-bv,0,rot),h,bv);
  const gem=(n,r1,r2,h)=>solid(outline(n,r1*.62,r2*.62),h,r2*.55,h*.42);
  GEO[0]=prism(5,.55,.38); GEO[1]=prism(24,.66,.22,.06);   /* 원 = 납작한 원반 */ GEO[4]=gem(5,.72,.3,.42); GEO[5]=prism(4,.58,.82,.08,Math.PI/4); GEO[6]=prism(8,.72,.4); GEO[7]=prism(6,.85,.45);
  /* 말 = 가운데 구멍 뚫린 도형 + 구멍 안에 선 사람. 말 전체가 목표원 쪽을 봄 */
  const holed=(n,r,h,hole,bv=.12,rot=0,r2=0,big=false)=>{ const sh=outline(n,big?r*.62:r-bv,big?r2*.62:0,rot), hp=new THREE.Path(); for(let i=0;i<=24;i++){ const a=-i/24*Math.PI*2; i?hp.lineTo(Math.cos(a)*hole,Math.sin(a)*hole):hp.moveTo(Math.cos(a)*hole,Math.sin(a)*hole); } sh.holes.push(hp);
    return big?solid(sh,h,r2*.4,h*.4):solid(sh,h,bv); };
  const personMat=new THREE.MeshStandardMaterial({color:'#f4f1ea',roughness:1,flatShading:true}), cloakMat=new THREE.MeshStandardMaterial({color:'#1b1d2e',roughness:1,flatShading:true});
  function person(){ const g=new THREE.Group(), body=new THREE.Mesh(new THREE.ConeGeometry(.3,.75,6),cloakMat), head=new THREE.Mesh(new THREE.IcosahedronGeometry(.19,0),personMat), hair=new THREE.Mesh(new THREE.IcosahedronGeometry(.2,0),cloakMat);
    body.position.y=.25; head.position.y=.72; hair.position.set(0,.78,.05); hair.scale.set(1,.6,1); [body,head,hair].forEach(m=>{ m.castShadow=true; g.add(m); }); return g; }
  const SPIN=[];
  /* 콕핏: 말 가운데에 반구 유리 돔 (탄 색을 채도·밝기 올려서, 반투명이라 안에 사람이 비침). 몸통 윗면에 얹힘 */
  const domeG=new THREE.SphereGeometry(.62,10,5,0,Math.PI*2,0,Math.PI/2);
  const vivid=c=>{ const k=new THREE.Color(c), h={}; k.getHSL(h); k.setHSL(h.h,Math.min(1,h.s*1.15+.1),Math.min(.82,h.l*1.12+.06)); return k; };
  const topOf=g=>{ if(!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.max.y; };
  function setDome(u,c){ const d=u.userData.dome, b=u.userData.body; if(!d||!b) return; const y=topOf(b.geometry); d.position.y=y-.04; const w=new THREE.Color('#ffffff').lerp(vivid(c),.28); d.material.color.copy(w); d.material.emissive.copy(w);   /* 흰 유리에 말 색이 살짝 감돎 */ if(u.userData.pp) u.userData.pp.position.y=y-.62; }
  function rig(u,geo,mt,c){ u.material=u.material.clone(); u.material.visible=false; const G=new THREE.Group(); u.add(G); u.userData.tilt=G;   /* 선회 기울기 묶음 (몸통·사람·콕핏만, 12-23) */
    const body=new THREE.Mesh(geo,mt); body.castShadow=true; G.add(body); const pp=person(); pp.scale.setScalar(.8); G.add(pp); SPIN.push(body); u.userData.body=body; u.userData.pp=pp;
    const dome=new THREE.Mesh(domeG,new THREE.MeshStandardMaterial({color:'#fff',roughness:.35,metalness:0,flatShading:true,transparent:true,opacity:.72,emissiveIntensity:.35})); G.add(dome); u.userData.dome=dome; setDome(u,c); }
  /* 원 = UFO (눌린 구) · 네모 = 위아래로 누른 마름모 (팔면체). 둘 다 구멍 없이 위에 콕핏 */
  const ufo=r=>{ const g=new THREE.SphereGeometry(r,14,7); g.scale(1,.3,1); return g; };
  const flatDia=r=>{ const g=new THREE.OctahedronGeometry(r,0); g.scale(1,.32,1); return g; };
  /* 내 말 몸통 = 고른 탄 모양 (구멍 뚫림) · 탄 색. 고르면 바로 바뀜 */
  /* 모서리(꼭짓점)가 정면을 보게 (커브 돌 때 앞이 보이게). 네모만 면이 정면 (마름모랑 안 헷갈리게) */
  const HOLED=[holed(5,1.3,.6,.5,.12,Math.PI),ufo(1.4),holed(3,1.45,.55,.5,.12,Math.PI),holed(4,1.45,.45,.45,0,0,.42,true),holed(5,1.45,.5,.48,0,Math.PI,.62,true),flatDia(1.55),holed(8,1.25,.6,.5),holed(6,1.28,.6,.5)];
  const pm=player.material.clone(); pm.visible=true; rig(player,HOLED[sel],pm,TYPES[sel].c);
  artSel=t=>{ const b=player.userData.body; if(!b) return; b.geometry=HOLED[t]; b.material.color.copy(soft(TYPES[t].c)).multiplyScalar(.86); b.material.emissive.copy(soft(TYPES[t].c)); setDome(player,TYPES[t].c); }; artSel(sel);
  const AG=[holed(3,1.3,.55,.45,.12),holed(5,1.35,.5,.45,0,0,.62,true),flatDia(1.35),ufo(1.2),holed(5,1.08,.6,.45),holed(6,1.12,.6,.45),holed(8,1.08,.6,.45)];
  AI.forEach((a,i)=>{ const m=a.o.material.clone(); m.visible=true; rig(a.o,AG[i],m,AIDEF[i][1]); });
  /* 12-28 20:19 디렉터: 다인 플레이 때 말 중복 없게 — 동료 몸통을 맡은 탄 모양·색으로 바꿈 (하늬 수리검 모양도 추가) */
  const AGT={2:AG[0],4:AG[1],5:AG[2],1:AG[3],0:AG[4],7:AG[5],6:AG[6],3:holed(4,1.2,.45,.45,0,0,.42,true)};
  aiArt=(a,t)=>{ const b=a.o.userData.body; if(!b||!AGT[t]) return; b.geometry=AGT[t]; b.material.color.copy(soft(TYPES[t].c)).multiplyScalar(.86); if(b.material.emissive) b.material.emissive.copy(soft(TYPES[t].c)); if(typeof setDome==='function') setDome(a.o,TYPES[t].c); };
  /* 컵 놀이기구 회전은 끝: 몸통은 안 돎 (말 전체가 목표원 쪽을 봄) */
  artStep=null;
  const shurG=gem(4,1.05,.3,.3);
  shuriken=function(){ const g=new THREE.Group(); g.add(mesh(shurG,MAT[3])); return g; };
}
