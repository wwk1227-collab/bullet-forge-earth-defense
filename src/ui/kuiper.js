// 카이퍼 벨트 (장식, 판정 없음): 말 활동 반경(CTRL.maxR) 바깥에 얼음·돌 조각 띠. 먼 운석이 생기는 거리와 겹쳐서
// 벨트에서 운석이 떨어져 나오는 느낌. 안쪽 무리가 더 빨리 돎 (케플러처럼). 숫자는 balance.js 의 KUIPER
const KB=[];
(function kuiperBuild(){
  const K=KUIPER, geos=[new THREE.IcosahedronGeometry(1,0), new THREE.DodecahedronGeometry(1,0), new THREE.OctahedronGeometry(1,0)];
  const cols=K.colors.map(c=>new THREE.Color(c)), d=new THREE.Object3D();
  /* 바깥으로 갈수록 성기게: 가우스 비슷하게 가운데(mid)에 몰림 */
  const radius=()=>{ const g=(Math.random()+Math.random()+Math.random())/3; return K.r0+(K.r1-K.r0)*g; };
  for(let gI=0;gI<K.groups;gI++){
    const geo=geos[gI%geos.length], n=Math.round(K.count/K.groups);
    const mt=new THREE.MeshStandardMaterial({roughness:1,metalness:0,flatShading:true});
    const im=new THREE.InstancedMesh(geo,mt,n); im.frustumCulled=false;
    for(let i=0;i<n;i++){
      const a=Math.random()*Math.PI*2, r=radius(), s=K.sMin+(K.sMax-K.sMin)*Math.pow(Math.random(),K.sPow);
      d.position.set(Math.cos(a)*r, K.y0+Math.random()*K.yJit, Math.sin(a)*r);
      d.rotation.set(Math.random()*6,Math.random()*6,Math.random()*6); d.scale.set(s,s*(.6+Math.random()*.5),s); d.updateMatrix();
      im.setMatrixAt(i,d.matrix);
      const c=cols[Math.random()*cols.length|0].clone().multiplyScalar(.75+Math.random()*.4); im.setColorAt(i,c);
    }
    im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true;
    const grp=new THREE.Group(); grp.add(im); scene.add(grp);
    /* 무리마다 도는 속도 조금씩 다르게 */
    KB.push({grp,sp:K.spin*(1+gI*K.spinVar)*(gI%2?.85:1)});
  }
  /* 안쪽 흩뿌림: 활동 구역 바깥쪽(inner.r0~r1)에 작고 흐린 조각을 성기게, 바깥으로 갈수록 촘촘 → 벨트로 이어짐 */
  { const I=K.inner, n=I.count, mt=new THREE.MeshStandardMaterial({roughness:1,metalness:0,flatShading:true,transparent:true,opacity:I.op});
    const im=new THREE.InstancedMesh(geos[0],mt,n); im.frustumCulled=false;
    for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2, r=I.r0+(I.r1-I.r0)*Math.pow(Math.random(),I.pow), s=I.sMin+(I.sMax-I.sMin)*Math.pow(Math.random(),2);
      d.position.set(Math.cos(a)*r, K.y0+Math.random()*K.yJit*.6, Math.sin(a)*r); d.rotation.set(Math.random()*6,Math.random()*6,Math.random()*6);
      d.scale.set(s,s*(.6+Math.random()*.5),s); d.updateMatrix(); im.setMatrixAt(i,d.matrix);
      im.setColorAt(i,cols[Math.random()*cols.length|0].clone().multiplyScalar(.7+Math.random()*.3)); }
    im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true;
    const grp=new THREE.Group(); grp.add(im); scene.add(grp); KB.push({grp,sp:K.spin*1.6}); }
  /* 먼지 띠: 아주 옅은 빛 고리 (더하기 섞기) */
  const cv=document.createElement('canvas'); cv.width=256; cv.height=4; const cx=cv.getContext('2d'), gr=cx.createLinearGradient(0,0,256,0);
  gr.addColorStop(0,'rgba(255,255,255,0)'); gr.addColorStop(.5,'rgba(255,255,255,1)'); gr.addColorStop(1,'rgba(255,255,255,0)');
  cx.fillStyle=gr; cx.fillRect(0,0,256,4);
  const tx=new THREE.CanvasTexture(cv), rg=new THREE.RingGeometry(K.r0-4,K.r1+4,160,1).rotateX(-Math.PI/2);
  /* 고리 텍스처를 반지름 방향으로: uv.x 를 반지름 비율로 다시 씀 */
  const pos=rg.attributes.position, uv=rg.attributes.uv;
  for(let i=0;i<pos.count;i++){ const r=Math.hypot(pos.getX(i),pos.getZ(i)); uv.setXY(i,(r-(K.r0-4))/((K.r1+4)-(K.r0-4)),.5); }
  const dust=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({map:tx,color:K.dust,transparent:true,opacity:K.dustOp,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  dust.position.y=.05-FLOOR.drop;   /* 바닥과 같이 내림 */ scene.add(dust);
})();
function kuiperStep(dt){ for(const k of KB) k.grp.rotation.y+=k.sp*dt; }
