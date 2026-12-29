/* OPT-VIS-001 (12-28 19:04 디렉터): GPU로 보내는 데이터를 실제 쓰는 앞부분(n개 × 한 개 크기)만. 0개면 안 보냄. (예전엔 버퍼 전체 ≈ 9.3MB를 매 프레임 보냄) */
function gpuUp(attr,n,size){ if(!attr) return; if(n<=0) return; attr.updateRange.offset=0; attr.updateRange.count=Math.min(attr.array.length,n*size); attr.needsUpdate=true; }
// 3D 장면: 렌더러, 조명, 바닥, 지구, 말, 탄 모양, 입자
// 배치 규칙은 AGENTS.md
const stage = $('#stage');
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.shadowMap.enabled = true; renderer.shadowMap.type = PERF.softShadow?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;   /* PRF-001: 부드러운 그림자는 그림자 맵을 여러 번 찍어 비쌈 */
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, .1, 600);

// 바탕
const bgc=document.createElement('canvas'); bgc.width=256; bgc.height=512; const bx=bgc.getContext('2d');
const lg=bx.createLinearGradient(0,0,0,512); lg.addColorStop(0,'#2a2457'); lg.addColorStop(.5,'#151c48'); lg.addColorStop(1,'#0a0f2a');
bx.fillStyle=lg; bx.fillRect(0,0,256,512);
[['rgba(167,139,250,.22)',60,120,170],['rgba(251,146,60,.12)',210,330,150],['rgba(94,234,212,.10)',120,460,160]].forEach(([c,x,y,r])=>{ const g=bx.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,c); g.addColorStop(1,'rgba(0,0,0,0)'); bx.fillStyle=g; bx.fillRect(0,0,256,512); });
scene.background=new THREE.CanvasTexture(bgc);

// 조명
scene.add(new THREE.HemisphereLight('#d9defd','#3b2f5e',.95));
const LW=new THREE.Vector3(-.55,1,.42).normalize();
const sun=new THREE.DirectionalLight('#fff3e2',.85);
sun.position.copy(LW).multiplyScalar(90); sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-62,right:62,top:62,bottom:-62,near:1,far:260});   // 그림자 범위는 카메라가 보는 곳을 따라다님 (맵이 넓어져도 선명하게)
scene.add(sun.target);
sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03;
scene.add(sun); scene.add(sun.target);

function grad(g,top,bot,amt=0){ g.computeBoundingBox(); const a=g.attributes.position, b=g.boundingBox, c=new THREE.Color(), t=new THREE.Color(top), d=new THREE.Color(bot), col=[];
  for(let i=0;i<a.count;i++){ const y=(a.getY(i)-b.min.y)/((b.max.y-b.min.y)||1), x=(a.getX(i)-b.min.x)/((b.max.x-b.min.x)||1); c.copy(d).lerp(t,Math.min(1,y*.75+x*.25)); if(amt){ const n=Math.abs(Math.sin(i*12.9898)*43758.5453)%1; c.offsetHSL(0,0,(n-.5)*amt); } col.push(c.r,c.g,c.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return g; }
const mat=(o={})=>new THREE.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.78,metalness:0},o));
function mesh(g,m,cast=true){ const o=new THREE.Mesh(g,m); o.castShadow=cast; return o; }
const lighten=(h,k)=>'#'+new THREE.Color(h).lerp(new THREE.Color('#ffffff'),k).getHexString();
const darken=(h,k)=>'#'+new THREE.Color(h).lerp(new THREE.Color('#2a2050'),k).getHexString();

// 바닥
/* 판 반지름: 말이 다니는 곳(78)과 운석이 사라지는 곳(118)보다 넓게, 끝이 화면에 안 보이게 */
const BOARD_R=56;
/* 중력 우물: 바닥 모양만 깔때기처럼 (질감은 그대로). 지구 자리가 D만큼 꺼지고, 반폭 w 밖으로 갈수록 평평해짐
   말·운석·탄은 평면(y 1.2 근처)으로 움직임. 우물은 바닥 모양만 */
const WELL={D:5,w:16,lit:2.6};
function wellY(x,z){ return -(FLOOR.drop||0)-WELL.D*Math.exp(-(x*x+z*z)/(WELL.w*WELL.w)); }   /* FLOOR.drop: 바닥 전체 내림 (휘는 바닥은 모두 이 함수를 씀) */
/* 눕힌 도형의 점들을 우물 모양으로 굽힘. lit=true 면 경사에 따라 왼쪽 위 빛으로 살짝 밝고 어둡게 (모양이 보이게) */
function bend(g,lit){ const a=g.attributes.position, n=a.count, col=lit?new Float32Array(n*3):null, L=new THREE.Vector3(-.5,.75,-.45).normalize(), N=new THREE.Vector3(), e=.05;
  for(let i=0;i<n;i++){ const x=a.getX(i), z=a.getZ(i); a.setY(i,a.getY(i)+wellY(x,z));
    if(lit){ N.set(-(wellY(x+e,z)-wellY(x-e,z))/(2*e),1,-(wellY(x,z+e)-wellY(x,z-e))/(2*e)).normalize(); const b=Math.max(.45,Math.min(1.5,1+WELL.lit*(N.dot(L)-L.y))); col[i*3]=col[i*3+1]=col[i*3+2]=b; } }
  a.needsUpdate=true; if(lit) g.setAttribute('color',new THREE.BufferAttribute(col,3)); g.computeVertexNormals(); return g; }
/* 바깥 판: 판 밖에도 같은 결을 타일로 깔아 움직임이 보이게, 끝(OUTER_R)으로 갈수록 투명. 그림자도 여기까지 받음 */
const OUTER_R=150;
const disc=new THREE.Mesh(bend(new THREE.RingGeometry(0,BOARD_R,128,64).rotateX(-Math.PI/2),true), new THREE.MeshStandardMaterial({color:'#1a2250',roughness:1,transparent:true,opacity:.55,depthWrite:false}));
disc.position.y=-.05; scene.add(disc); const FLOORMESH=[];
/* BG-001 (12-28 22:21): 성운을 바닥 그림 안에 섞어 그림 (판 이음매에서 잘려 보이지 않게, 바닥은 그대로 불투명 = 겹침 없음). bgfx.js가 값 채움 */
const NEBU={nebT:{value:null},nebC:{value:new THREE.Vector2()},nebS:{value:320},nebK:{value:0},nebO:{value:new THREE.Vector2()},nebCon:{value:1},nebTC:{value:1},nebKn:{value:1},nebKs:{value:1},nebG:{value:1},eK:{value:0},eR:{value:12}};
const NEBGLSL='uniform sampler2D nebT; uniform vec2 nebC,nebO; uniform float nebS,nebK,nebCon,nebTC,nebKn,nebKs,nebG,eK,eR;\nvec3 nebMix(vec3 c,vec2 w){ c*=1.-eK*exp(-dot(w,w)/(eR*eR)); if(nebK<=0.) return c; vec4 n=texture2D(nebT,(w-nebC)/nebS+.5+nebO); vec3 t=max(vec3(0.),(n.rgb-.16)*nebTC+.16); float l=max(t.r,max(t.g,t.b)); if(l>nebKn) t*=(nebKn+(l-nebKn)*nebKs)/l; vec3 r=mix(c,t,n.a*nebK); return max(vec3(0.),(r-vec3(.1,.12,.25))*nebCon+vec3(.1,.12,.25))*nebG*(1.-eK*exp(-dot(w,w)/(eR*eR))); }   /* 12-29 00:02 디렉터: 지구 밑 원판·그림자 대신 바닥 필터로 부드럽게 어둡게 (성운 색 그대로 따라감) */\n';   /* 12-28 22:53: 콘트라스트 (남색 기준으로 벌림) */
const catcher=new THREE.Mesh(bend(new THREE.RingGeometry(0,OUTER_R,128,110).rotateX(-Math.PI/2)), new THREE.ShadowMaterial({opacity:FLOOR.shadow}));
catcher.receiveShadow=true; scene.add(catcher);
[12,24,38,52].forEach((r,i)=>{ const m=new THREE.Mesh(bend(new THREE.RingGeometry(r-.07,r+.07,128).rotateX(-Math.PI/2)), new THREE.MeshBasicMaterial({color:i%2?'#a99be8':'#8fc4e8',transparent:true,opacity:.22,depthWrite:false})); m.position.y=.02; scene.add(m); });
const sp=[]; for(let i=0;i<700;i++) sp.push((Math.random()-.5)*200,-8-Math.random()*12,(Math.random()-.5)*170);
const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
scene.add(new THREE.Points(sg,new THREE.PointsMaterial({size:.22,color:'#c9d2f5',transparent:true,opacity:.7})));

// 지구
function noiseTex(W,H,seed,paint){
  const oct=[4,8,16,32].map(f=>{ const r=[]; let s=seed*9301+f; for(let i=0;i<f*(f/2+2);i++){ s=(s*16807)%2147483647; r.push(s/2147483647); } return {f,r}; });
  const fbm=(u,v)=>{ let t=0,a=.5,n=0; for(const {f,r} of oct){ const gx=u*f, gy=v*f/2, x0=Math.floor(gx), y0=Math.floor(gy), fx=gx-x0, fy=gy-y0, sx=fx*fx*(3-2*fx), sy=fy*fy*(3-2*fy);
    const at=(x,y)=>r[((x%f)+f)%f + y*f]; const a1=at(x0,y0)+(at(x0+1,y0)-at(x0,y0))*sx, a2=at(x0,y0+1)+(at(x0+1,y0+1)-at(x0,y0+1))*sx; t+=a*(a1+(a2-a1)*sy); n+=a; a*=.5; } return t/n; };
  const c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'), im=x.createImageData(W,H);
  for(let j=0;j<H;j++) for(let i=0;i<W;i++){ const k=(j*W+i)*4, v=paint(fbm(i/W,j/H),j/H); im.data[k]=v[0]; im.data[k+1]=v[1]; im.data[k+2]=v[2]; im.data[k+3]=v[3]; }
  x.putImageData(im,0,0); const t=new THREE.CanvasTexture(c); t.wrapS=THREE.RepeatWrapping; return t; }
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), sm=(e0,e1,x)=>{ const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0))); return t*t*(3-2*t); };
const landTex=noiseTex(512,256,3,(n,v)=>{ const lat=Math.abs(v-.5)*2; let c=mix([46,132,186],[70,186,200],sm(.2,.9,1-lat));
  c=mix(c,[233,216,166],sm(.53,.58,n)*sm(.5,.53,n)); c=mix(c,mix([126,196,122],[86,160,110],sm(.6,.75,n)),sm(.55,.6,n));
  c=mix(c,[240,244,252],sm(.82,.9,lat)); return [c[0],c[1],c[2],255]; });
const cloudTex=noiseTex(512,256,11,(n,v)=>{ const k=sm(.5,.68,n)*(1-sm(.9,1,Math.abs(v-.5)*2)); const g=Math.round(255*k); return [g,g,g,255]; });
const earthG=new THREE.Group(); scene.add(earthG);
const ocean=mesh(new THREE.SphereGeometry(6,64,48), new THREE.MeshStandardMaterial({map:landTex,roughness:.82,metalness:0}));
ocean.receiveShadow=true; earthG.add(ocean);
const clouds=mesh(new THREE.SphereGeometry(6.18,160,110), new THREE.MeshStandardMaterial({color:'#ffffff',alphaMap:cloudTex,transparent:true,depthWrite:false,roughness:1,displacementMap:cloudTex,displacementScale:.55}));
clouds.rotation.z=.25; earthG.add(clouds); earthG.rotation.x=.35;
earthG.position.y=0;   /* 원위치: 우물 바닥(−5)에 지구 아래쪽이 살짝 잠겨 앉음 */

// 말 (메탈릭 0.5)
function piece(geo,c){ return mesh(grad(geo,lighten(c,.35),darken(c,.25)),mat({roughness:.42,metalness:.5})); }
function starGeo(r1=.72,r2=.3,d=.26){ const s=new THREE.Shape(); for(let i=0;i<10;i++){ const r=i%2?r2:r1, a=i/10*Math.PI*2-Math.PI/2; i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r); } const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.08,bevelSize:.06,bevelSegments:3}); g.center(); g.rotateX(-Math.PI/2); return g; }
const player=piece(new THREE.CylinderGeometry(1.15,1.15,.75,8),'#5EEAD4'); player.position.set(0,1.2,15); scene.add(player);
const rangeRing=new THREE.Mesh(new THREE.RingGeometry(4.9,5.05,64).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({color:'#7fdccb',transparent:true,opacity:.45,depthWrite:false}));
rangeRing.position.set(0,.04,15); scene.add(rangeRing);
const AIDEF=[[new THREE.ConeGeometry(1.1,.9,3),'#B9A4F7',19,0],[starGeo(1.25,.55,.5),'#F7D774',26,2.1],[new THREE.BoxGeometry(1.5,.75,1.5),'#F7A56A',33,4.2],
  [new THREE.SphereGeometry(.9,20,14),'#8FD3F5',22,1],[new THREE.CylinderGeometry(1,1,.7,5),'#F3A6CB',30,3],[new THREE.CylinderGeometry(1.05,1.05,.7,6),'#F28B82',36,5.2],[new THREE.BoxGeometry(1.4,.7,1.4),'#E6EAF5',16,3.6]];
const AI=AIDEF.map(([g,c,r,a],i)=>{ const o=piece(g,c); o.position.y=1.2; scene.add(o); return {o,r,a,cd:Math.random(),extra:i>=3}; });

// 탄
const GEO=[new THREE.CylinderGeometry(.55,.55,.38,5), new THREE.CylinderGeometry(.62,.62,.2,24), new THREE.TetrahedronGeometry(.78), null, starGeo(), new THREE.BoxGeometry(.82,.82,.82), new THREE.CylinderGeometry(.72,.72,.4,8), new THREE.CylinderGeometry(.85,.85,.45,6)];
GEO.forEach((g,i)=>g&&grad(g,lighten(TYPES[i].c,.45),darken(TYPES[i].c,.18)));
const MAT=TYPES.map(()=>mat({roughness:.72}));
const kidGeo=new THREE.TetrahedronGeometry(.34), KID=TYPES.map(t=>grad(kidGeo.clone(),lighten(t.c,.4),darken(t.c,.15)));
const bladeGeo=grad(new THREE.BoxGeometry(.8,.12,.26),lighten(TYPES[3].c,.45),darken(TYPES[3].c,.2));
function shuriken(){ const g=new THREE.Group(); for(let i=0;i<4;i++){ const a=i*Math.PI/2, m=mesh(bladeGeo,MAT[3]); m.position.set(Math.cos(a)*.45,0,Math.sin(a)*.45); m.rotation.y=-a+.55; g.add(m);} g.add(mesh(grad(new THREE.OctahedronGeometry(.26),lighten(TYPES[3].c,.5),TYPES[3].c),MAT[3])); return g; }
// 자탄 인스턴싱: 탄 종류마다 한 번에 그리기
const ICAP=9000, INSTM=TYPES.map((t,i)=>{ const m=new THREE.InstancedMesh(KID[i],MAT[i],ICAP); m.count=0; m.castShadow=PERF.kidShadow; m.frustumCulled=false; scene.add(m); return m; });
const dummy=new THREE.Object3D();
/* 묶음 자탄 (구슬 여러 개가 한 덩어리): 모탄 모양(오각·원·세모…)의 납작한 판 3장을 위 작은 원 · 중간 원 · 아래 큰 원으로 쌓음 (아래로 갈수록 넓고 어두움). 디스크·카드처럼 누워서 옆으로 날아감. 모탄처럼 보이는 크기는 작게, 판정은 크게(∛구슬수),
   판정 범위는 그 탄 색의 어두운 원으로 바닥에 표시. 예전 묶음(사면체 여러 개 흩뿌림)은 까슬거려서 바꿈. 숫자는 balance.js 의 PUCK */
/* 탄 모양 윤곽 (모탄과 같게): 오각 5각 · 원 · 세모 · 수리검 네 갈래 별 · 별 다섯 갈래 · 네모 · 팔각 · 육각 */
function shapePts(t,r){ const P=[],star=(k,ri)=>{for(let i=0;i<k*2;i++){const a=Math.PI/2+i*Math.PI/k,rr=i%2?r*ri:r;P.push(new THREE.Vector2(Math.cos(a)*rr,Math.sin(a)*rr));}},
  poly=(n,off=Math.PI/2)=>{for(let i=0;i<n;i++){const a=off+i*2*Math.PI/n;P.push(new THREE.Vector2(Math.cos(a)*r,Math.sin(a)*r));}};
  if(t===3) star(4,.42); else if(t===4) star(5,.48); else poly([5,24,3,0,0,4,8,6][t],t===5?Math.PI/4:Math.PI/2); return P; }
function flatGeo(t,r,h,rim){ const sh=new THREE.Shape(shapePts(t,r)); if(rim){ const k=Math.max(.2,1-rim/r); sh.holes.push(new THREE.Path(shapePts(t,r*k).reverse())); }
  let g=new THREE.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:4}); g.rotateX(-Math.PI/2); g.translate(0,-h/2,0); if(g.index) g=g.toNonIndexed(); g.computeVertexNormals(); return g; }
function puckGeo(c,t){ const pos=[],nor=[],col=[],cc=[lighten(c,.45),c,darken(c,.7)],k=new THREE.Color();
  for(let i=0;i<3;i++){ const g=flatGeo(t,PUCK.r*PUCK.rs[i],PUCK.h,i===2?PUCK.rim*2.2:0); g.translate(0,(1-i)*(PUCK.h+PUCK.gap),0);   /* 모탄 모양으로 3장, 맨 아래 큰 장은 어두운 테두리만 (가운데가 돋보이게) */
    const a=g.attributes.position,n=g.attributes.normal; k.set(cc[i]); for(let j=0;j<a.count;j++){ pos.push(a.getX(j),a.getY(j),a.getZ(j)); nor.push(n.getX(j),n.getY(j),n.getZ(j)); col.push(k.r,k.g,k.b); } g.dispose(); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return g; }
const PCAP=3000, INSTP=TYPES.map((t,i)=>{ const m=new THREE.InstancedMesh(puckGeo(t.c,i),MAT[i],PCAP); m.count=0; m.castShadow=PERF.kidShadow; m.frustumCulled=false; scene.add(m); return m; });
const judgeGeo=new THREE.RingGeometry(.82,1,32).rotateX(-Math.PI/2);   /* 판정 범위는 테두리 고리로 (꽉 찬 원은 어두운 바닥에 묻혀 안 보였음) */
const INSTJ=TYPES.map(t=>{ const m=new THREE.InstancedMesh(judgeGeo,new THREE.MeshBasicMaterial({color:darken(t.c,PUCK.judgeDark),transparent:true,opacity:PUCK.judgeA,depthWrite:false}),PCAP); m.count=0; m.frustumCulled=false; scene.add(m); return m; });
const _UP=new THREE.Vector3(0,1,0),_pd=new THREE.Vector3();

// 조각 입자
const cmats=new Map(); const cm=c=>{ if(!cmats.has(c)) cmats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.9})); return cmats.get(c); };
const P=[]; for(let i=0;i<110;i++){ const m=new THREE.Mesh(kidGeo,cm('#fff')); m.visible=false; scene.add(m); P.push({m,v:new THREE.Vector3(),life:0,s:.7}); }
let pi=0;
function burst(p,c,n,s=.7){ if(STRESS) n=Math.min(n,3); for(let i=0;i<n;i++){ const q=P[pi++%P.length]; q.m.material=cm(c); q.m.position.copy(p); q.v.set((Math.random()-.5)*14,2+Math.random()*7,(Math.random()-.5)*14); q.life=.75; q.s=s; q.m.visible=true; } }

