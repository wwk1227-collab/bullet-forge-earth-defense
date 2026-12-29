// 궤적: 모탄 = 트론처럼 같은 굵기 얇은 빛 띠 하나 (가늘어지지 않고 끝으로 갈수록 흐려지기만 함) · 말 부스터 = 같은 굵기 평행 띠 3줄 (청록·주황·분홍)
// 한 메시에 모아 그림 (더하기 섞기, 남색 위에서 빛나 보임)
const TRQ=14000, trPos=new Float32Array(TRQ*18), trCol=new Float32Array(TRQ*18);
const trGeo=new THREE.BufferGeometry(); trGeo.setAttribute('position',new THREE.BufferAttribute(trPos,3)); trGeo.setAttribute('color',new THREE.BufferAttribute(trCol,3));
const trMesh=new THREE.Mesh(trGeo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
trMesh.frustumCulled=false; trMesh.castShadow=PERF.fxShadow; scene.add(trMesh);   /* 트레일 그림자 (PERF.fxShadow) */
const TR_N=32, BOOST_N=45, boostPts=[]; let BOOSTVIS=false, trQ=0;
const _tc=new THREE.Color();
// 점마다 밝기(a)가 있는 띠 (통로 벽: 오래될수록 흐려짐)
function ribbonA(pts,w0,c,k,y=.3){ const n=pts.length; if(n<2) return; _tc.set(c);
  for(let i=0;i<n-1&&trQ<TRQ;i++){ const a=pts[i], b=pts[i+1], dx=b.x-a.x, dz=b.z-a.z, l=Math.hypot(dx,dz)||1, nx=-dz/l, nz=dx/l;
    const v=[[a.x+nx*w0,a.z+nz*w0],[a.x-nx*w0,a.z-nz*w0],[b.x+nx*w0,b.z+nz*w0],[b.x-nx*w0,b.z-nz*w0]], fs=[a.a,a.a,b.a,b.a], ord=[0,1,2,1,3,2], q=trQ*18;
    ord.forEach((vi,j)=>{ trPos[q+j*3]=v[vi][0]; trPos[q+j*3+1]=y; trPos[q+j*3+2]=v[vi][1]; const s=k*fs[vi]; trCol[q+j*3]=_tc.r*s; trCol[q+j*3+1]=_tc.g*s; trCol[q+j*3+2]=_tc.b*s; }); trQ++; } }
// 점 목록 → 띠 (w0 앞 굵기, off 옆으로 밀기, k 밝기)
function ribbon(pts,w0,c,k,off=0,y=.5){ const n=pts.length; if(n<2) return;
  _tc.set(c);
  for(let i=0;i<n-1&&trQ<TRQ;i++){ const a=pts[i], b=pts[i+1], dx=b.x-a.x, dz=b.z-a.z, l=Math.hypot(dx,dz)||1, nx=-dz/l, nz=dx/l;
    const f0=1-i/(n-1), f1=1-(i+1)/(n-1), w=[w0,w0], o=[off,off];
    const v=[[a.x+nx*(o[0]+w[0]),a.z+nz*(o[0]+w[0])],[a.x+nx*(o[0]-w[0]),a.z+nz*(o[0]-w[0])],[b.x+nx*(o[1]+w[1]),b.z+nz*(o[1]+w[1])],[b.x+nx*(o[1]-w[1]),b.z+nz*(o[1]-w[1])]];
    const fs=[f0,f0,f1,f1], ord=[0,1,2,1,3,2], q=trQ*18;
    ord.forEach((vi,j)=>{ trPos[q+j*3]=v[vi][0]; trPos[q+j*3+1]=y; trPos[q+j*3+2]=v[vi][1]; const s=k*fs[vi]; trCol[q+j*3]=_tc.r*s; trCol[q+j*3+1]=_tc.g*s; trCol[q+j*3+2]=_tc.b*s; });
    trQ++; } }
function trailsStep(dt){
  if(ART!=='dream'){ trMesh.visible=false; return; } trMesh.visible=true; trQ=0;
  for(const b of B){ if(b.dead||b.kid||b.hasBand) continue;   /* 12-26 22:12 디렉터: 시아 날개 두 줄이 있는 탄은 가운데 줄 뺌. 22:27: 타이틀도 같게 */
    const tr=b.tr||(b.tr=[]), q=tr.length>=OPTVIS.trN?tr.pop():{x:0,z:0}; q.x=b.p.x; q.z=b.p.z; tr.unshift(q); while(tr.length>OPTVIS.trN) tr.pop();   /* OPT-VIS-001: 점 객체 재사용 (매 프레임 새로 안 만듦), 길이는 OPTVIS.trN (기본 32) */
    ribbon(b.tr,.06,TYPES[b.t].c,1.1,0,BSPIN.trailAtBullet?b.p.y:.5); }   /* 12-29 10:28 디렉터: 꼬리가 탄과 살짝 어긋남 — 꼬리는 높이 .5, 탄은 1.2라 비스듬한 카메라에서 아래로 밀려 보였음 → 탄 높이에 맞춤 */
  if(BOOSTVIS||(typeof SIDEB!=='undefined'&&SIDEB)) boostPts.unshift({x:player.position.x,z:player.position.z});   /* 말이 실제로 그려진 자리 (반동 포함) */ else if(boostPts.length) boostPts.pop();
  if(boostPts.length>BOOST_N) boostPts.pop();
  if(boostPts.length>1) ribbon(boostPts,.08,'#5EEAD4',1.1,0,.3);   /* 가운데 청록 = 부스터 중에만. 좌우 분홍은 통로 벽 (core/corridor.js) */
  if(typeof SWTR!=='undefined'&&SWTR.length>1) ribbon(SWTR,.22,TYPES[sel].c,1.0,0,1.25);   /* 검 끝 궤적 */
  if(typeof corridorDraw==='function') corridorDraw();
  trGeo.setDrawRange(0,trQ*6); gpuUp(trGeo.attributes.position,trQ*6,3); gpuUp(trGeo.attributes.color,trQ*6,3);   /* OPT-VIS-001: 쓰는 만큼만 */
}
