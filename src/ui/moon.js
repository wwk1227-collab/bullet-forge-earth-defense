// 달 (장식, 판정 없음): 지구 옆을 작게 공전. 말들보다 살짝 높이 떠서 (말 높이 1.2). 늘 같은 면이 지구를 봄. 숫자는 balance.js 의 MOON
const moonG=new THREE.Group(); scene.add(moonG);
const moonTex=noiseTex(256,128,7,(n,v)=>{ const k=.78+.22*sm(.35,.7,n)-.18*sm(.62,.7,n); const g=Math.round(255*k); return [g,g-4,g-10,255]; });
const moon=mesh(new THREE.SphereGeometry(MOON.r,40,28), new THREE.MeshStandardMaterial({map:moonTex,color:MOON.color,roughness:1,metalness:0,emissive:MOON.color,emissiveIntensity:MOON.glow}));
moon.castShadow=true; moon.position.set(MOON.orbit,MOON.y,0); moonG.add(moon); moonG.rotation.z=MOON.tilt;
function moonStep(dt){ moonG.rotation.y+=dt*2*Math.PI/MOON.period; moon.rotation.y=-moonG.rotation.y; }
