// WPN-006: 동일한 중심 경로와 5개의 비중첩 띠를 사용하는 공통 렌더러.
const weaponStrokes={};
/* MOV-001: 모양(type = 1 원 고리 · 2 세모 검 · 4 별 검 · 7 육각 검)과 색(ct = 말)을 따로. 어느 말이든 검·방패를 쓸 수 있어서 */
function hideWeaponStrokes(type){
  for(const k in weaponStrokes){ if(+k.split(':')[0]!==type) continue; const s=weaponStrokes[k]; s.group.visible=false; s.bend.fill(0); }
}
function weaponStrokeState(type,ct=type){
  const key=type+':'+ct; if(weaponStrokes[key]) return weaponStrokes[key];
  const C=WPNVIS,N=type===1?C.ringSegments:C.segments,group=new THREE.Group();
  for(let k=0;k<C.lines[type];k++){
    const g=new THREE.BufferGeometry(),idx=[];
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((N+1)*6),3));
    for(let j=0;j<N;j++){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    g.setIndex(idx);
    const colors=new Float32Array((N+1)*6),root=new THREE.Color(TYPES[ct].c),tip=new THREE.Color(lighten(TYPES[ct].c,C.tipLight));
    for(let j=0;j<=N;j++){
      // 원은 끝이 없으므로 안쪽→바깥쪽으로 밝아진다 (이음새 없음).
      const c=root.clone().lerp(tip,type===1?1-k/4:j/N);
      colors.set([c.r,c.g,c.b,c.r,c.g,c.b],j*6);
    }
    g.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:1,depthWrite:false,side:THREE.DoubleSide})); m.castShadow=PERF.fxShadow;   /* 검·방패 그림자 */
    m.frustumCulled=false;m.renderOrder=6;group.add(m);
  }
  scene.add(group);return weaponStrokes[key]={group,bend:new Float32Array(N+1),pop:null};
}
function strokeBend(x,z,nx,nz,rocks,old,dt,span=0){
  const C=WPNVIS;let target=0;
  for(const m of rocks){
    const dx=x-m.p.x,dz=z-m.p.z,r=m.r*C.contact+span*.5,d=Math.hypot(dx,dz);
    if(d>=r) continue;
    const side=dx*nx+dz*nz;
    const off=(Math.abs(side)<1e-6?(old<0?-1:1):Math.sign(side))*Math.min(C.bendMax,r-d);
    if(Math.abs(off)>Math.abs(target))target=off;
  }
  return old+(target-old)*(1-Math.exp(-dt*(target?C.bendIn:C.bendOut)));
}
function strokePixelWorld(x,z,nx,nz){
  const a=new THREE.Vector3(x,1.32,z).project(camera),b=new THREE.Vector3(x+nx,1.32,z+nz).project(camera);
  const px=Math.hypot((b.x-a.x)*innerWidth/2,(b.y-a.y)*innerHeight/2);
  return Number.isFinite(px)&&px>1e-6?1/px:0;
}
function strokeSpread(type,f){
  if(type===2) return 1-f;
  if(type===4) return Math.min(1,(1-f)/WPNVIS.starTip);
  if(type===3&&HNBLADE.on){ const B=HNBLADE;   /* 12-28 18:20 디렉터: 하늬 검 — 손잡이 쪽 좁은 목, 조금 내려와 양옆으로 십자 가시, 곧은 날, 끝은 뾰족 */
    if(f<B.neckL) return B.neckW;
    if(f<B.spikeAt) return B.neckW+(B.spikeW-B.neckW)*(f-B.neckL)/(B.spikeAt-B.neckL);
    if(f<B.spikeAt+B.spikeBack) return B.spikeW+(1-B.spikeW)*(f-B.spikeAt)/B.spikeBack;
    if(f<1-B.tipL) return 1; return Math.max(0,(1-f)/B.tipL); }
  if(type===5&&SQBLADE.on){ const B=SQBLADE; if(f<B.neckL) return B.neckW; return B.bodyW; }   /* 12-30 디렉터: 유노 사각검 — 좁은 목 뒤 넓적한 곧은 날, 끝은 평평 (네모) */
  if(type===7&&URIBLADE.on){ const B=URIBLADE, a=1-B.hexL, s0=a-B.flareL;   /* 12-28 18:42 디렉터: 끝부분 좌우로 튀어나온 가시 — 곧은 날 → 가시 끝(flareW) → 육각 모서리로 깎여 끝 폭 hexW */
    if(f<=s0) return 1; if(f<=a) return 1+(B.flareW-1)*Math.pow((f-s0)/B.flareL,B.flareEase); return B.flareW-(B.flareW-B.hexW)*(f-a)/B.hexL; }   /* 12-28: 우리 검 끝을 육각형 모서리처럼 비스듬히 깎음 (끝 폭 hexW) */
  return 1;
}
function strokeActive(type,count){
  return new Set(type===1?Array.from({length:count},(_,i)=>5-count+i):WPNVIS.keepOrder.slice(0,count));
}
function drawWeaponStrokes(type,points,count,span,dt,ct=type){
  const C=WPNVIS,ring=type===1,N=ring?C.ringSegments:C.segments,s=weaponStrokeState(type,ct),group=s.group;
  if(s.pop!==WPN.pop){s.bend.fill(0);s.pop=WPN.pop;}
  group.visible=count>0;
  count=Math.max(0,Math.min(C.lines[type],count));
  const active=strokeActive(type,count);
  for(let l=0;l<5;l++)group.children[l].visible=active.has(l);
  if(!count){ for(let l=5;l<group.children.length;l++) group.children[l].visible=false; return; }
  camera.updateMatrixWorld();
  const p0=points[0];let reach=0;
  for(const p of points)reach=Math.max(reach,Math.hypot(p[0]-p0[0],p[1]-p0[1]));
  const rocks=M.filter(m=>!m.dead&&Math.hypot(m.p.x-p0[0],m.p.z-p0[1])<reach+m.r+span);
  const path=points.length===N+1?points:weaponSample(points,N);
  for(let j=0;j<=N;j++){
    const [x,z]=path[j],[nx,nz]=weaponNormal(path,j,ring);
    s.bend[j]=!ring&&j===0?0:ring&&j===N?s.bend[0]:strokeBend(x,z,nx,nz,rocks,s.bend[j],dt,span);
    const spacing=span/4*strokeSpread(type,j/N);
    // 최대 인접 조합 (6+4)/2 = 5 단위. 하나의 척도로 정확한 2:4:6:4:2 보존.
    const unit=Math.min((C.width[type]+C.extraPx*strokePixelWorld(x,z,nx,nz))/6,spacing*C.maxGapRatio/5);
    let cx=x+nx*s.bend[j],cz=z+nz*s.bend[j];
    const R=TRAIT2.earthR+span*.65+C.earthGap,d=Math.hypot(cx,cz);
    if(d<R){const a=d>1e-6?Math.atan2(cz,cx):Math.atan2(x===0&&z===0?PL.z:z,x===0&&z===0?PL.x:x);cx=R*Math.cos(a);cz=R*Math.sin(a);}
    // 동일한 변형/법선에 모든 띠를 함께 옮겨 간격을 유지한다.
    for(let l=0;l<5;l++){
      const o=group.children[l];if(!o.visible)continue;
      const pa=o.geometry.attributes.position,offset=(l-2)*spacing,w=unit*C.ratio[l]/2;
      if(type===6&&TAEBLADE.on&&j>0){ const je=Math.floor((1-TAEBLADE.notch*TAEBLADE.lane[Math.abs(l-2)])*N); if(j>je){ pa.setXYZ(j*2,pa.getX(je*2),1.32,pa.getZ(je*2)); pa.setXYZ(j*2+1,pa.getX(je*2+1),1.32,pa.getZ(je*2+1)); continue; } }   /* 12-28 18:29 디렉터: 태을 검 끝을 팔각 반쪽 모양으로 파냄 — 가운데 줄일수록 일찍 끝남 */
      pa.setXYZ(j*2,cx+nx*(offset-w),1.32,cz+nz*(offset-w));
      pa.setXYZ(j*2+1,cx+nx*(offset+w),1.32,cz+nz*(offset+w));
    }
  }
  /* 하늬 강화: 바깥에 분홍 줄이 더 생김 (강화량만큼 최대 HN.lines) — 12-25 디렉터 */
  const ex=(ct===3&&!ring&&typeof hnLines==='function')?hnLines():(ct===7&&typeof uriLines==='function')?uriLines():0;   /* 우리: 실드·검 테두리 줄 (넘친 탄) */
  while(group.children.length<5+HN.lines){ const g=group.children[0].geometry.clone(); g.deleteAttribute('color'); const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:ct===7?lighten(TYPES[7].c,.35):'#F3A6CB',transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false})); o.renderOrder=group.children[0].renderOrder; o.castShadow=PERF.fxShadow; group.add(o); }
  for(let k=0;k<HN.lines;k++){ const o=group.children[5+k]; o.visible=k<ex&&count>0; if(!o.visible) continue; const pa=o.geometry.attributes.position, side=ring?1:(k%2?-1:1), lane=ring?3+k:3+Math.floor(k/2);   /* 실드(고리)는 바깥으로만 */
    for(let j=0;j<=N;j++){ const [x,z]=path[j],[nx,nz]=weaponNormal(path,j,ring), spacing=span/4*strokeSpread(type,j/N), w=Math.min((C.width[type]+C.extraPx*strokePixelWorld(x,z,nx,nz))/6,spacing*C.maxGapRatio/5)*C.ratio[0]/2, off=side*lane*spacing, cx=x+nx*s.bend[j], cz=z+nz*s.bend[j];
      pa.setXYZ(j*2,cx+nx*(off-w),1.32,cz+nz*(off-w)); pa.setXYZ(j*2+1,cx+nx*(off+w),1.32,cz+nz*(off+w)); }
    pa.needsUpdate=true; }
  for(const o of group.children)if(o.visible)o.geometry.attributes.position.needsUpdate=true;
}
