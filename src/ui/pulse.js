// 뮤직 펄스: 음악에 맞춰 화면이 움직임 (숫자는 balance.js 의 PULSE)
// 지구 보호막: 지구를 감싼 투명한 막, 가장자리가 은은하게 빛나고 북(킥·카혼)이 칠 때마다 '딩' 하고 밝아지며 빛 띠가 아래에서 위로 훑고 지나감. 보호막이 깎이면 흐려짐
// 말 파문: 말 밑 무늬 고리가 자기 악기 박자에 맞춰 살짝 커졌다 줄고, 칠 때마다 물결 고리가 퍼져 나감
(function(){
  const C=PULSE;
  const sh=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uC:{value:new THREE.Color(C.shieldColor)},uA:{value:.3},uP:{value:0},uW:{value:2}},
    vertexShader:'varying vec3 vN,vV; varying float vy; void main(){ vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); vy=position.y/length(position); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:'uniform vec3 uC; uniform float uA,uP,uW; varying vec3 vN,vV; varying float vy; void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2); float band=exp(-pow((vy-uW)*7.,2.)); float a=uA*(f*.9+.06)+uP*(f*.6+.08)+band*.35*uA; gl_FragColor=vec4(uC*(1.+uP*.6),a); }'});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(C.shieldR,48,32),sh); dome.renderOrder=3; earthG.add(dome);   /* 지구와 같이 기울고 돎 */
  let wave=9, lastK=-1, sc=1, sv=0, by=0, bv=0;
  /* 비트 파동: 북이 칠 때마다 지구에서 고리가 퍼져 나가고, 보호막이 통통 들썩임 (스프링) */
  const eg=new THREE.RingGeometry(.94,1,96).rotateX(-Math.PI/2), ew=[];
  for(let i=0;i<(C.ewA>0?4:0);i++){ const m=new THREE.Mesh(eg,new THREE.MeshBasicMaterial({color:C.shieldColor,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0})); m.visible=false; scene.add(m); ew.push({m,t:9}); }
  /* 파문 고리: 미리 만들어 돌려 씀 */
  const rg=new THREE.RingGeometry(.9,1,48).rotateX(-Math.PI/2), pool=[];
  for(let i=0;i<C.ripMax;i++){ const m=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0})); m.visible=false; scene.add(m); pool.push({m,t:9,u:null}); }
  const lastU=new Map();
  function ripple(u,t,big){ const r=pool.find(r=>r.t>=1)||pool[0]; r.t=0; r.u=u; r.big=big; r.m.material.color.set(TYPES[t].c); r.m.visible=true; }
  let prev=performance.now();
  function step(now){ requestAnimationFrame(step); const dt=Math.min(.05,(now-prev)/1000); prev=now;
    const P=(typeof MUSIC!=='undefined'&&MUSIC.pulse)?MUSIC.pulse:null; if(!C.on) { dome.visible=false; return; } dome.visible=true;
    /* 지구 보호막 */
    const hp=typeof shield!=='undefined'?Math.max(0,Math.min(1,shield/100)):1;
    let p=0; if(P) p=Math.max(P(7,7),P(5,7)*.75,P(8,2.5)*.35);
    const k=P&&MUSIC.hitOf?Math.max(MUSIC.hitOf(7),MUSIC.hitOf(5)):-1; if(k>0&&k!==lastK){ lastK=k; wave=-1.1; sv+=C.bump*(.4+.6*hp); bv+=C.hop*(.4+.6*hp); const w=ew.find(w=>w.t>=1)||ew[0]; if(w){ w.t=0; w.m.visible=true; } }   /* 북이 칠 때마다: 빛 띠 + 파동 고리 + 들썩 */
    sv+=(-C.spring*(sc-1)-C.damp*sv)*dt; sc+=sv*dt; bv+=(-C.spring*by-C.damp*bv)*dt; by+=bv*dt; dome.position.y=by;
    for(const w of ew){ if(w.t>=1){ w.m.visible=false; continue; } w.t+=dt/C.ewLife; const e=1-Math.pow(1-Math.min(1,w.t),2.2); w.m.position.set(earthG.position.x,.35,earthG.position.z); w.m.scale.setScalar(C.shieldR*(1+e*(C.ewR-1))); w.m.material.opacity=(1-w.t)*C.ewA*(.4+.6*hp); }
    wave+=dt*C.waveSp; sh.uniforms.uW.value=wave; sh.uniforms.uP.value=p*C.shieldPulse*(.35+.65*hp); sh.uniforms.uA.value=C.shieldA*(.25+.75*hp);
    dome.scale.setScalar(sc+p*C.shieldGrow);
    /* 말 파문 */
    const units=[[player,sel,true]]; if(typeof AI!=='undefined') AI.forEach(a=>{ if(a.o&&a.o.visible&&a.game) units.push([a.o,a.t,false]); });
    for(const [u,t,me] of units){ const h=u.userData.halo, v=P?P(t,6):0; if(h) h.scale.setScalar(1.9*(1+C.haloGrow*v));
      if(P&&MUSIC.hitOf){ const hit=MUSIC.hitOf(t), L=lastU.get(u)||{h:-1,at:-9}; if(hit>0&&hit!==L.h&&now/1000-L.at>(me?C.ripGap:C.ripGapAI)){ ripple(u,t,me); L.at=now/1000; } L.h=hit; lastU.set(u,L); } }
    for(const r of pool){ if(r.t>=1){ r.m.visible=false; continue; } r.t+=dt/C.ripLife; const e=1-Math.pow(1-Math.min(1,r.t),2), u=r.u;
      r.m.position.set(u.position.x,.25,u.position.z); r.m.scale.setScalar((C.ripR0+(C.ripR1-C.ripR0)*e)*(r.big?1:.75)); r.m.material.opacity=(1-r.t)*(r.big?C.ripA:C.ripA*.5); }
  }
  requestAnimationFrame(step);
})();
/* 스펙트럼 눈금: 이퀄라이저 막대가 지구를 둥글게 감싸고 지구 바탕음에 맞춰 스르륵, 내 말 둘레에도 작은 눈금이 내 말 소리에 맞춰 움직임.
   막대는 바깥쪽으로 뻗음, 색은 위(높은 소리 자리)가 청록 → 양옆 아래로 갈수록 파랑·보라 (좌우 대칭)
   말에 붙인 카드는 그 방향 박자에 소리 낼 때마다 위로 통 튐 */
(function(){
  const C=PULSE; if(!C.eq) return;
  const g=new THREE.PlaneGeometry(1,1).translate(.5,0,0).rotateX(-Math.PI/2);
  function ring(n){ const m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}),n);
    m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3); const c=new THREE.Color(), a=new THREE.Color(C.eqLo), b=new THREE.Color(C.eqHi);
    for(let i=0;i<n;i++){ const k=Math.min(i,n-i)/(n/2); c.copy(b).lerp(a,k); m.setColorAt(i,c); } m.frustumCulled=false; scene.add(m); return {m,n,len:new Float32Array(n),waves:[],last:-1}; }
  const E=ring(C.eqN), U=ring(C.eqUN), d=new THREE.Object3D();
  /* 음 높이 → 눈금: 평소엔 모두 같은 높이. 음이 울릴 때마다 그 음 높이 자리(위 = 높은 음, 아래 = 낮은 음)에서 물결이 출발해
     낮은 음 쪽(아래)으로 막대가 차례로 일어났다 돌아옴 (좌우 대칭). 높은 음일수록 물결이 길게 훑음 */
  function feed(R,notes,cx,cz,r0,base,amp,w,dt,tn){ const n=R.n;
    for(const nt of notes){ const f0=1-Math.max(0,Math.min(1,(nt.m-C.eqLoM)/(C.eqHiM-C.eqLoM))); R.waves.push({f0,t:tn}); } if(R.waves.length>12) R.waves.splice(0,R.waves.length-12);
    R.waves=R.waves.filter(v=>tn-v.t<C.eqWaveT);
    for(let i=0;i<n;i++){ const f=Math.min(i,n-i)/(n/2); let h=0;
      for(const v of R.waves){ const age=tn-v.t, front=v.f0+age*C.eqSpeed; if(f<v.f0-.02) continue; const g=Math.exp(-Math.pow((f-front)/C.eqWidth,2))*Math.exp(-age*C.eqDecay); if(g>h) h=g; }
      const want=base+amp*h; R.len[i]+=(want-R.len[i])*Math.min(1,dt*C.eqSmooth);
      const a=-Math.PI/2+i/n*Math.PI*2; d.position.set(cx+Math.cos(a)*r0,.32,cz+Math.sin(a)*r0); d.rotation.set(0,-a,0); d.scale.set(R.len[i],1,w); d.updateMatrix(); R.m.setMatrixAt(i,d.matrix); }
    R.m.instanceMatrix.needsUpdate=true; }
  let prev=performance.now();
  function step(now){ requestAnimationFrame(step); const dt=Math.min(.05,(now-prev)/1000); prev=now; const M_=typeof MUSIC!=='undefined'?MUSIC:null; if(!M_||!M_.notesSince){ return; }
    const on=PULSE.on; E.m.visible=U.m.visible=on; if(!on) return;
    const tn=M_.now(); const ne=M_.notesSince(8,E.last), nu=M_.notesSince(sel,U.last); if(ne.length) E.last=ne[ne.length-1].t; if(nu.length) U.last=nu[nu.length-1].t;
    feed(E,ne,earthG.position.x,earthG.position.z,C.shieldR+.7,C.eqMin,C.eqMax,C.eqW,dt,tn);
    feed(U,nu,player.position.x,player.position.z,C.eqUR,C.eqUMin,C.eqUMax,C.eqUW,dt,tn);
    /* 붙인 카드 통통 */
    const at=player.userData.att; if(at&&M_.pulseS) for(const x of at){ if(x.slot===undefined) continue; const k=Math.floor(x.slot/4)%8, p=M_.pulseS(k,C.hopK); x.mesh.position.y=p*C.cardHop; }
  }
  requestAnimationFrame(step);
})();
