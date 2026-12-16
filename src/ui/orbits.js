// ※ 지금은 꺼둠 (ORB.on=false). 사용자 의도: 나중에 인간형 캐릭 모델이 들어온 '도감/캐릭 선택' 화면에서 캐릭들이 실제 공전 속도로 돌게 — 그때 켜고 모델로 바꿔 쓰기
// 캐릭 선택 화면: 말 8개가 자기 행성 자리에서 지구 둘레를 실제 공전 속도 비율로 돎
// 크기는 지구 앞 선택 말보다 작게, 골라도 안 커짐 (궤도 선만 밝아짐). 여울은 가운데 지구 자체라 궤도 말 없음
// 안쪽부터 행성 순서 (수성 하늬 · 금성 윤슬 · 지구 여울 · 화성 우리 · 목성 유노 · 토성 태을 · 천왕성 시아 · 명왕성 은아)
// 속도는 실제 공전 속도(km/s) 비율: 수성 47.4 … 명왕성 4.7 → 수성은 몇 초에 한 바퀴, 명왕성은 몇 분에 한 바퀴
const ORB={ on:false, k:.15, r0:10, dr:3.6, size:1,
  order:[3,4,1,7,5,6,2,0], kms:[47.4,35.0,29.8,24.1,13.1,9.7,6.8,4.7] };
const orbG=new THREE.Group(); orbG.visible=false; scene.add(orbG);
const orbU=ORB.order.map((u,i)=>{ if(u===1) return null; const r=ORB.r0+ORB.dr*i;   /* 여울 = 가운데 지구 그 자체라 궤도에 안 띄움 (지구 궤도 자리는 비워 둠) */
  const ring=new THREE.Mesh(new THREE.RingGeometry(r-.05,r+.05,128).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:TYPES[u].c,transparent:true,opacity:.3,depthWrite:false}));
  ring.position.y=.05; orbG.add(ring);
  const o=GEO[u]?new THREE.Mesh(GEO[u],new THREE.MeshBasicMaterial({color:lighten(TYPES[u].c,.1)})):shuriken(); o.scale.setScalar(ORB.size); o.position.y=1.2; orbG.add(o);
  return {u,r,o,ring,a:Math.random()*Math.PI*2,w:ORB.k*ORB.kms[i]/r}; }).filter(Boolean);
let orbLast=performance.now();
(function orbTick(){ requestAnimationFrame(orbTick); const now=performance.now(), dt=Math.min(.1,(now-orbLast)/1000); orbLast=now;
  const show=ORB.on&&document.body.classList.contains('menu')&&typeof selEl!=='undefined'&&!selEl.hidden; orbG.visible=show; if(!show) return;
  for(const U of orbU){ U.a+=U.w*dt; U.o.position.set(Math.cos(U.a)*U.r,1.2,Math.sin(U.a)*U.r); U.o.rotation.y+=dt*1.2;
    const on=U.u===sel; U.ring.material.opacity=on?.7:.28; } })();
