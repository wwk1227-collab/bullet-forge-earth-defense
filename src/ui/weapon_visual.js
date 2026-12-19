// 무기 선의 변형은 표시 전용. 실제 공격 중심선/충돌 판정은 그대로 둔다.
const weaponStrokes={};
function hideWeaponStrokes(type){
  const s=weaponStrokes[type];
  if(!s) return;
  s.group.visible=false;
  s.bend.fill(0);
}
function weaponStrokeState(type){
  if(weaponStrokes[type]) return weaponStrokes[type];
  const C=WPNVIS,N=C.segments,group=new THREE.Group();
  for(let k=0;k<C.lines[type];k++){
    const g=new THREE.BufferGeometry(),idx=[];
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((N+1)*6),3));
    for(let j=0;j<N;j++){
      const a=j*2;
      idx.push(a,a+1,a+2,a+1,a+3,a+2);
    }
    g.setIndex(idx);
    const colors=new Float32Array((N+1)*6);
    const root=new THREE.Color(TYPES[type].c), tip=new THREE.Color(lighten(TYPES[type].c,C.tipLight));
    for(let j=0;j<=N;j++){
      const c=root.clone().lerp(tip,j/N);
      colors.set([c.r,c.g,c.b,c.r,c.g,c.b],j*6);
    }
    g.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({
      vertexColors:true,transparent:false,depthWrite:false,side:THREE.DoubleSide
    }));
    m.frustumCulled=false;
    m.renderOrder=6;
    group.add(m);
  }
  scene.add(group);
  return weaponStrokes[type]={group,bend:new Float32Array(N+1),pop:null};
}
// 충돌 위치를 중심선의 법선 방향으로 밀어내고, 접촉이 끝나면 지수 감쇠로 복구.
function strokeBend(x,z,nx,nz,rocks,old,dt){
  const C=WPNVIS;
  let target=0;
  for(const m of rocks){
    const dx=x-m.p.x,dz=z-m.p.z,r=m.r*C.contact;
    const d=Math.hypot(dx,dz);
    if(d>=r) continue;
    const side=dx*nx+dz*nz;
    const offset=(side===0?(old<0?-1:1):Math.sign(side))*Math.min(C.bendMax,r-d);
    if(Math.abs(offset)>Math.abs(target)) target=offset;
  }
  return old+(target-old)*(1-Math.exp(-dt*(target?C.bendIn:C.bendOut)));
}
// Project one world unit across the stroke to CSS pixels; only thicken when the
// adjacent lines still have a gap. The intended shared tip is geometrically tapered.
function strokePixelWorld(x,z,nx,nz){
  const a=new THREE.Vector3(x,1.32,z).project(camera);
  const b=new THREE.Vector3(x+nx,1.32,z+nz).project(camera);
  const px=Math.hypot((b.x-a.x)*innerWidth/2,(b.y-a.y)*innerHeight/2);
  return Number.isFinite(px)&&px>1e-6?1/px:0;
}
function strokeSpread(type,f){
  if(type===2) return 1-f;
  if(type===4) return Math.min(1,(1-f)/WPNVIS.starTip);
  return 1;
}
function drawWeaponStrokes(type,points,count,span,dt){
  const C=WPNVIS,N=C.segments,s=weaponStrokeState(type),group=s.group;
  if(s.pop!==WPN.pop){ s.bend.fill(0);s.pop=WPN.pop; }
  group.visible=true;
  count=Math.max(1,Math.min(C.lines[type],count));
  const active=new Set(C.keepOrder.slice(0,count));
  for(let l=0;l<C.lines[type];l++) group.children[l].visible=active.has(l);
  camera.updateMatrixWorld();
  const p0=points[0];
  // 근접 무기 자체에 닿을 수 있는 운석만 검사.
  let reach=0;
  for(const p of points) reach=Math.max(reach,Math.hypot(p[0]-p0[0],p[1]-p0[1]));
  const rocks=M.filter(m=>Math.hypot(m.p.x-p0[0],m.p.z-p0[1])<reach+m.r+span);
  const last=points.length-1;
  for(let j=0;j<=N;j++){
    const f=j/N,h=f*last,k=Math.min(last-1,Math.floor(h)),u=h-k;
    const a=points[k],b=points[k+1];
    const x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;
    const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||1;
    const nx=-dz/d,nz=dx/d;
    s.bend[j]=j===0?0:strokeBend(x,z,nx,nz,rocks,s.bend[j],dt);
    const spread=strokeSpread(type,f);
    const spacing=span/Math.max(1,C.lines[type]-1)*spread;
    const cap=spacing*C.maxGapRatio, nominal=C.width[type];
    const thicker=nominal+C.extraPx*strokePixelWorld(x,z,nx,nz);
    const w=Math.min(cap,thicker<=cap?thicker:nominal)/2;
    for(let l=0;l<C.lines[type];l++){
      const o=group.children[l];
      if(!o.visible) continue;
      const pa=o.geometry.attributes.position;
      const offset=(l-(C.lines[type]-1)/2)*spacing+s.bend[j];
      pa.setXYZ(j*2,x+nx*(offset-w),1.32,z+nz*(offset-w));
      pa.setXYZ(j*2+1,x+nx*(offset+w),1.32,z+nz*(offset+w));
    }
  }
  for(const o of group.children) if(o.visible) o.geometry.attributes.position.needsUpdate=true;
}
// 지구와 겹치는 방패 띠의 중심을 지구 표면으로 투영한다.
// 양쪽 정점에 동일한 이동을 적용해서 선 굵기가 사라지지 않게 한다.
function shieldEarthOffset(x,z,w,layer){
  const dx=UPP.x+x,dz=UPP.z+z,d=Math.hypot(dx,dz);
  const r=TRAIT2.earthR+w/2+WPNVIS.earthGap+layer*TRAIT2.shieldGap;
  if(d>=r) return [0,0];
  const ux=d>1e-6?dx/d:(UPP.x||1)/(Math.hypot(UPP.x,UPP.z)||1);
  const uz=d>1e-6?dz/d:UPP.z/(Math.hypot(UPP.x,UPP.z)||1);
  return [ux*r-dx,uz*r-dz];
}
function shieldBandCount(fill){
  return Math.min(TRAIT2.shieldLayers,1+WPNVIS.shieldBands.filter(v=>fill>v+1e-8).length);
}
