// WPN-007: 동일한 중심 경로와 최대 5개의 폭 있는 비중첩 칼날을 사용하는 공통 렌더러.
const weaponStrokes={};
function hideWeaponStrokes(type){
  const s=weaponStrokes[type]; if(!s) return;
  s.group.visible=false; s.bend.fill(0);
}
function weaponStrokeState(type){
  if(weaponStrokes[type]) return weaponStrokes[type];
  const C=WPNVIS,N=type===1?C.ringSegments:C.segments,group=new THREE.Group();
  for(let k=0;k<C.lines[type];k++){
    const g=new THREE.BufferGeometry(),idx=[];
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((N+1)*6),3));
    for(let j=0;j<N;j++){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    g.setIndex(idx);
    const colors=new Float32Array((N+1)*6),root=new THREE.Color(TYPES[type].c),tip=new THREE.Color(lighten(TYPES[type].c,C.tipLight));
    for(let j=0;j<=N;j++){
      // 원은 끝이 없으므로 안쪽→바깥쪽으로 밝아진다 (이음새 없음).
      const c=root.clone().lerp(tip,type===1?1-k/4:j/N);
      colors.set([c.r,c.g,c.b,c.r,c.g,c.b],j*6);
    }
    g.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:false,depthWrite:false,side:THREE.DoubleSide}));
    m.frustumCulled=false;m.renderOrder=6;group.add(m);
  }
  scene.add(group);return weaponStrokes[type]={group,bend:new Float32Array(N+1),pop:null};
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
  return 1;
}
function strokeActive(type,count){
  return new Set(type===1?Array.from({length:count},(_,i)=>5-count+i):WPNVIS.keepOrder.slice(0,count));
}
// 시각 전용: 중앙선은 중심 경로에 고정하고 남은 칼날로 폭을 재배분한다.
// 공격/충돌의 span은 변경하지 않으며 원형 검은 기존 계산을 사용한다.
function bladeStrokeLayout(active,span){
  const C=WPNVIS,P=C.bladeProfile,center=2,R=C.ratio;
  const sides=[[],[]];
  for(const l of active){
    if(l!==center)sides[l<center?0:1].push(l);
  }
  for(const side of sides)side.sort((a,b)=>Math.abs(a-center)-Math.abs(b-center));
  const gap=span*P.gap;
  let unit=span*P.maxCenterWidth/R[center];
  for(const side of sides){
    if(!side.length)continue;
    const weight=R[center]/2+side.reduce((v,l)=>v+R[l],0);
    unit=Math.min(unit,(span*P.halfSpan-gap*side.length)/weight);
  }
  const widths=R.map(v=>v*unit),offsets=R.map(()=>0);
  for(let i=0;i<2;i++){
    let edge=widths[center]/2;
    for(const l of sides[i]){
      offsets[l]=(i===0?-1:1)*(edge+gap+widths[l]/2);
      edge+=gap+widths[l];
    }
  }
  return {widths,offsets};
}
function drawWeaponStrokes(type,points,count,span,dt){
  const C=WPNVIS,ring=type===1,N=ring?C.ringSegments:C.segments,s=weaponStrokeState(type),group=s.group;
  if(s.pop!==WPN.pop){s.bend.fill(0);s.pop=WPN.pop;}
  group.visible=count>0;
  count=Math.max(0,Math.min(C.lines[type],count));
  const active=strokeActive(type,count);
  for(let l=0;l<5;l++)group.children[l].visible=active.has(l);
  if(!count)return;
  const blades=ring?null:bladeStrokeLayout(active,span);
  if(ring)camera.updateMatrixWorld();
  const p0=points[0];let reach=0;
  for(const p of points)reach=Math.max(reach,Math.hypot(p[0]-p0[0],p[1]-p0[1]));
  const rocks=M.filter(m=>!m.dead&&Math.hypot(m.p.x-p0[0],m.p.z-p0[1])<reach+m.r+span);
  const path=points.length===N+1?points:weaponSample(points,N);
  for(let j=0;j<=N;j++){
    const [x,z]=path[j],[nx,nz]=weaponNormal(path,j,ring);
    s.bend[j]=!ring&&j===0?0:ring&&j===N?s.bend[0]:strokeBend(x,z,nx,nz,rocks,s.bend[j],dt,span);
    const profile=strokeSpread(type,j/N),spacing=span/4*profile;
    // 원형 검의 기존 폭과 간격은 그대로 유지한다.
    const unit=ring?Math.min((C.width[type]+C.extraPx*strokePixelWorld(x,z,nx,nz))/6,
      spacing*C.maxGapRatio/5):0;
    let cx=x+nx*s.bend[j],cz=z+nz*s.bend[j];
    const R=TRAIT2.earthR+span*.65+C.earthGap,d=Math.hypot(cx,cz);
    if(d<R){const a=d>1e-6?Math.atan2(cz,cx):Math.atan2(x===0&&z===0?PL.z:z,x===0&&z===0?PL.x:x);cx=R*Math.cos(a);cz=R*Math.sin(a);}
    // 동일한 변형/법선에 모든 띠를 함께 옮겨 간격을 유지한다.
    for(let l=0;l<5;l++){
      const o=group.children[l];if(!o.visible)continue;
      const pa=o.geometry.attributes.position;
      const offset=ring?(l-2)*spacing:blades.offsets[l]*profile;
      const w=ring?unit*C.ratio[l]/2:blades.widths[l]*profile/2;
      pa.setXYZ(j*2,cx+nx*(offset-w),1.32,cz+nz*(offset-w));
      pa.setXYZ(j*2+1,cx+nx*(offset+w),1.32,cz+nz*(offset+w));
    }
  }
  for(const o of group.children)if(o.visible)o.geometry.attributes.position.needsUpdate=true;
}
