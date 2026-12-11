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
  /* 지구: 로우폴리 (면마다 단색) · 바다 파랑 계단 그라데이션 · 땅 연두 · 구름은 옅게. 눈부심 줄임 (스스로 빛 약하게, 광택 없음) */
  const land=noiseTex(512,256,3,(n,v)=>{ const lat=Math.abs(v-.5)*2, st=x=>Math.round(x*4)/4; let c=mix([30,92,170],[70,170,225],st(sm(.1,.9,1-lat)));
    c=mix(c,mix([150,214,120],[96,176,104],st(sm(.6,.75,n))),sm(.56,.58,n)); c=mix(c,[190,212,236],sm(.92,.95,lat)); return [c[0],c[1],c[2],255]; });
  ocean.geometry.dispose(); ocean.geometry=new THREE.IcosahedronGeometry(6,3);
  ocean.material=new THREE.MeshStandardMaterial({map:land,roughness:1,metalness:0,flatShading:true,emissive:'#1d4f8a',emissiveIntensity:.12});
  clouds.material.opacity=.22; clouds.material.color.set('#e8f0ff'); clouds.material.roughness=1;
  const eg=glowSprite('rgba(110,200,240,.7)',24,.18); eg.position.set(0,1,0); earthG.parent.add(eg);
  /* 운석: 파스텔 보라·분홍 (위) → 짙은 남보라 (아래), 결 */
  CORES.forEach(g=>grad(g,'#f3b4dc','#4a3a8e',.1)); CRUSTS.forEach(g=>grad(g,'#8f7fd6','#2c2566',.1));
  /* 빛: 차갑게, 탄은 살짝 스스로 빛남 */
  scene.children.filter(o=>o.isHemisphereLight).forEach(h=>{ h.color.set('#dfe8ff'); h.groundColor.set('#2a3a7a'); h.intensity=1.05; });
  sun.color.set('#fff0f4'); sun.intensity=.7;
  MAT.forEach((m,i)=>{ m.emissive=new THREE.Color(TYPES[i].c); m.emissiveIntensity=.35; m.roughness=.6; });
}
