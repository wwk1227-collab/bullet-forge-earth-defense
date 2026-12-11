// 궤적: 모탄 꼬리 띠 (탄 색, 뒤로 갈수록 가늘고 흐려짐) · 말 부스터 궤적 (평행 띠 3줄: 청록·주황·분홍)
// 한 메시에 모아 그림 (더하기 섞기, 남색 위에서 빛나 보임)
const TRQ=7000, trPos=new Float32Array(TRQ*18), trCol=new Float32Array(TRQ*18);
const trGeo=new THREE.BufferGeometry(); trGeo.setAttribute('position',new THREE.BufferAttribute(trPos,3)); trGeo.setAttribute('color',new THREE.BufferAttribute(trCol,3));
const trMesh=new THREE.Mesh(trGeo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
trMesh.frustumCulled=false; scene.add(trMesh);
const TR_N=9, BOOST_N=22, boostPts=[]; let BOOSTVIS=false, trQ=0;
const _tc=new THREE.Color();
// 점 목록 → 띠 (w0 앞 굵기, off 옆으로 밀기, k 밝기)
function ribbon(pts,w0,c,k,off=0,y=.5){ const n=pts.length; if(n<2) return;
  _tc.set(c);
  for(let i=0;i<n-1&&trQ<TRQ;i++){ const a=pts[i], b=pts[i+1], dx=b.x-a.x, dz=b.z-a.z, l=Math.hypot(dx,dz)||1, nx=-dz/l, nz=dx/l;
    const f0=1-i/(n-1), f1=1-(i+1)/(n-1), w=[w0*f0,w0*f1], o=[off*1,off*1];
    const v=[[a.x+nx*(o[0]+w[0]),a.z+nz*(o[0]+w[0])],[a.x+nx*(o[0]-w[0]),a.z+nz*(o[0]-w[0])],[b.x+nx*(o[1]+w[1]),b.z+nz*(o[1]+w[1])],[b.x+nx*(o[1]-w[1]),b.z+nz*(o[1]-w[1])]];
    const fs=[f0,f0,f1,f1], ord=[0,1,2,1,3,2], q=trQ*18;
    ord.forEach((vi,j)=>{ trPos[q+j*3]=v[vi][0]; trPos[q+j*3+1]=y; trPos[q+j*3+2]=v[vi][1]; const s=k*fs[vi]; trCol[q+j*3]=_tc.r*s; trCol[q+j*3+1]=_tc.g*s; trCol[q+j*3+2]=_tc.b*s; });
    trQ++; } }
function trailsStep(dt){
  if(ART!=='dream'){ trMesh.visible=false; return; } trMesh.visible=true; trQ=0;
  for(const b of B){ if(b.dead||b.kid) continue;
    (b.tr||(b.tr=[])).unshift({x:b.p.x,z:b.p.z}); if(b.tr.length>TR_N) b.tr.pop();
    ribbon(b.tr,Math.max(.12,(b.hitR||.5)*.55),TYPES[b.t].c,.55); }
  if(BOOSTVIS) boostPts.unshift({x:PL.x,z:PL.z}); else if(boostPts.length) boostPts.pop();
  if(boostPts.length>BOOST_N) boostPts.pop();
  if(boostPts.length>1){ ribbon(boostPts,.16,'#5EEAD4',.9,0,.3); ribbon(boostPts,.12,'#F7A56A',.8,.55,.3); ribbon(boostPts,.12,'#F3A6CB',.8,-.55,.3); }
  trGeo.setDrawRange(0,trQ*6); trGeo.attributes.position.needsUpdate=true; trGeo.attributes.color.needsUpdate=true;
}
