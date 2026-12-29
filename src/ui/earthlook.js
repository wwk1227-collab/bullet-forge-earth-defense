// 지구 새 모양 (디렉터 그림 2026-12-22): 청록 바다 · 올리브 땅(살짝 솟음) · 주황 사막 · 크림색 뭉게구름, 웜톤
// style.js 가 만든 만화 지구를 덮어씀 (같은 ocean·clouds 물체, 그리기 횟수 +1: 구름)
(()=>{
  /* 땅·사막은 구 위의 위치로 바로 계산 (지도 그림을 감싸면 극에서 줄무늬가 모여서, 위에서 내려다보는 게임 카메라에 보임) */
  const GL=`float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
      return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fb(vec3 p){ float t=0.,a=.5,n=0.; for(int k=0;k<5;k++){ t+=a*n3(p); n+=a; p*=2.03; a*=.5; } return t/n; }`;
  /* 자바스크립트로 같은 잡음 (땅을 살짝 솟게 하려고) */
  const fr=x=>x-Math.floor(x), h3=(x,y,z)=>{ x=fr(x*.3183099+.1)*17; y=fr(y*.3183099+.1)*17; z=fr(z*.3183099+.1)*17; return fr(x*y*z*(x+y+z)); };
  const n3=(x,y,z)=>{ const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z); let fx=x-ix,fy=y-iy,fz=z-iz; fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy); fz=fz*fz*(3-2*fz); const L=(a,b,t)=>a+(b-a)*t, H=(a,b,c)=>h3(ix+a,iy+b,iz+c);
    return L(L(L(H(0,0,0),H(1,0,0),fx),L(H(0,1,0),H(1,1,0),fx),fy),L(L(H(0,0,1),H(1,0,1),fx),L(H(0,1,1),H(1,1,1),fx),fy),fz); };
  const fb=(x,y,z)=>{ let t=0,a=.5,n=0; for(let k=0;k<5;k++){ t+=a*n3(x,y,z); n+=a; x*=2.03; y*=2.03; z*=2.03; a*=.5; } return t/n; };
  const LT=.53, sm=(e0,e1,x)=>{ const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0))); return t*t*(3-2*t); };
  const geo=new THREE.SphereGeometry(6,128,96), a=geo.attributes.position, v3=new THREE.Vector3();
  for(let i=0;i<a.count;i++){ v3.fromBufferAttribute(a,i); const u=v3.clone().multiplyScalar(1/6*2.2); const land=sm(LT,LT+.012,fb(u.x+3.1,u.y+1.7,u.z+.4))*(1-sm(.88,.97,Math.abs(v3.y/6))); v3.multiplyScalar(1+.022*land);   /* 땅을 조금 더 솟게 */ a.setXYZ(i,v3.x,v3.y,v3.z); }
  geo.computeVertexNormals();
  ocean.geometry.dispose(); ocean.geometry=geo;
  ocean.material=new THREE.ShaderMaterial({
    uniforms:{ uImp:{value:Array.from({length:6},()=>new THREE.Vector4(0,0,0,0))}, uImpC:{value:new THREE.Color('#ff8a3d')} },   /* FX-001: 충돌 지점 둘레 지구를 주황으로 (카메라 화면 기준 x,y 중심 · 반경 · 세기 → 늘 동그랗게), impactfx.js 가 채움 */
    vertexShader:'varying vec3 vP; varying vec3 vN; varying vec3 vW; void main(){ vP=normalize(position); vN=normalize(normalMatrix*normal); vW=(modelViewMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:GL+`varying vec3 vP; varying vec3 vN; varying vec3 vW; uniform vec4 uImp[6]; uniform vec3 uImpC;
      void main(){ vec3 u=vP*2.2; float n=fb(u+vec3(3.1,1.7,.4)), lat=abs(vP.y), t=fb(vP*6.5+5.);
        float land=smoothstep(${LT},${LT}+.012,n)*(1.-smoothstep(.88,.97,lat));
        vec3 c=mix(vec3(.2,.47,.6),vec3(.3,.6,.66),smoothstep(${LT}-.03,${LT},n));   /* 바다: 깊은 청록 → 해안 얕은 띠 (좁게: 넓으면 땅이 물에 잠긴 것처럼 보임) */
        vec3 g=mix(vec3(.28,.4,.25),vec3(.4,.5,.31),t);   /* 땅: 차분한 초록 */   /* 땅: 올리브 얼룩 */
        float dry=smoothstep(.5,.56,fb(vP*3.3+11.))*(1.-smoothstep(.42,.7,lat))*smoothstep(${LT}+.01,${LT}+.035,n);   /* 사막: 중위도 땅 안쪽 */
        g=mix(g,mix(vec3(.72,.53,.36),vec3(.8,.62,.44),t),dry);   /* 사막: 채도 낮춤 */ c=mix(c,g,land);
        vec3 N=normalize(vN); float d=dot(N,normalize(vec3(.45,.62,.65))); c*=mix(.6,1.08,smoothstep(-.55,.85,d));   /* 부드러운 빛 */
        float rim=pow(1.-max(0.,N.z),3.); c=mix(c,vec3(.56,.86,.84),rim*.38);   /* 가장자리 청록 대기빛 */
        c*=vec3(.97,1.,1.04);   /* 쿨톤 (디렉터 2026-12-22, 바닥·운석에 맞춤) */
        for(int i=0;i<6;i++){ vec4 q=uImp[i]; if(q.w<=0.) continue; float e=1.-smoothstep(q.z*.8,q.z,length(vW.xy-q.xy)); c=mix(c,uImpC*(.9+.25*q.w),e*q.w*.75); }   /* FX-001 충돌 고리 원 안쪽 주황 (가장자리 부드럽게) */
        gl_FragColor=vec4(c,1.); }`});
  ocean.castShadow=true;
  /* 뭉게구름: 작은 공 4~6개를 모은 구름 26개를 한 덩어리로 (그리기 한 번) */
  const P=[], Nn=[]; let s=7;
  const rnd=()=>{ s=(s*16807)%2147483647; return s/2147483647; };
  const puff=new THREE.IcosahedronGeometry(1,2), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0);
  for(let c=0;c<34;c++){ const lat=(rnd()*2-1)*1.15, lon=rnd()*Math.PI*2, dir=new THREE.Vector3(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon));
    q.setFromUnitVectors(up,dir); const t1=new THREE.Vector3(1,0,0).applyQuaternion(q), t2=new THREE.Vector3(0,0,1).applyQuaternion(q), size=.32+rnd()*.42, n=4+Math.floor(rnd()*3);
    for(let k=0;k<n;k++){ const ox=(rnd()*2-1)*1.1*size, oz=(rnd()*2-1)*.55*size, r=(.32+rnd()*.3)*size*(k===0?1.3:1);
      const pos=dir.clone().multiplyScalar(6.2+r*.3).addScaledVector(t1,ox).addScaledVector(t2,oz);
      m4.compose(pos,q,new THREE.Vector3(r,r*.62,r)); const g=puff.clone().applyMatrix4(m4).toNonIndexed();
      P.push(...g.attributes.position.array); Nn.push(...g.attributes.normal.array); } }
  const cg=new THREE.BufferGeometry(); cg.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); cg.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));
  clouds.geometry.dispose(); clouds.geometry=cg; clouds.material.dispose();
  clouds.material=new THREE.MeshLambertMaterial({color:'#f3f4f6',emissive:'#9ea6b6'});   /* 크림색, 그늘도 따뜻하게 */
  clouds.castShadow=false; clouds.visible=true; clouds.rotation.z=0;
})();
