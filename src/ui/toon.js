// 서브컬처 툰 셰이더 (원신·명조 같은 느낌, 외곽선 없음) — 스튜디오(믹싱 확대)의 캐릭터용
// 요소: 램프 셰이딩(빛 받는 정도 → 색 띠), 라이트맵 ILM(r 반짝임 자리 · g 그늘 잘 지는 정도 · b 반짝임 세기), 얼굴 SDF 그늘(빛 각도 따라 미리 그린 모양대로 그늘 경계가 미끄러짐),
//       머리카락 천사링, 테두리빛, 블룸(밝은 곳 은은하게 번짐). 텍스처가 없으면 색·기본값으로 대신해서 바로 써볼 수 있음. 뼈대(스키닝) 지원
// 캐릭터 모델은 balance.js 의 CHARMODEL 에 등록 (GLB). GLTFLoader·블룸은 처음 쓸 때만 불러옴 (게임 로딩에 영향 없음)
const TOON=(function(){
  const L=new THREE.Vector3(-.45,.75,.5).normalize();   /* 빛 방향 (스튜디오 키 조명과 같게) */
  const vs=`#include <common>
#include <skinning_pars_vertex>
varying vec3 vN; varying vec3 vW; varying vec2 vUv;
void main(){ vUv=uv;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
 vec4 wp=modelMatrix*vec4(transformed,1.); vW=wp.xyz; vN=normalize(mat3(modelMatrix)*objectNormal); gl_Position=projectionMatrix*viewMatrix*wp; }`;
  const fs=`uniform vec3 uCol,uShadow,uL,uRim,uSpec,uEmis,uFwd,uRight; uniform float uHasMap,uHasRamp,uRampRow,uHasIlm,uStep,uSoft,uRimW,uKind,uSpecPow,uHasSdf;
uniform sampler2D uMap,uRamp,uIlm,uSdf; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
void main(){ vec3 base=uCol; if(uHasMap>.5) base*=texture2D(uMap,vUv).rgb;
 vec3 N=normalize(vN), V=normalize(cameraPosition-vW), Lw=normalize(uL);
 vec4 ilm=uHasIlm>.5?texture2D(uIlm,vUv):vec4(1.,.5,.5,1.);
 float hl=dot(N,Lw)*.5+.5+(ilm.g-.5)*.6, lit;
 if(uKind>1.5&&uHasSdf>.5){ vec3 Lh=normalize(vec3(Lw.x,0.,Lw.z)); float fr=dot(uFwd,Lh), rt=dot(uRight,Lh);
   float sdf=texture2D(uSdf,vec2(rt<0.?1.-vUv.x:vUv.x,vUv.y)).r, th=1.-(fr*.5+.5); lit=smoothstep(th-uSoft,th+uSoft,sdf); }
 else if(uKind>1.5) lit=smoothstep(.2,.35,hl);   /* SDF 없는 얼굴: 거의 다 밝게 */
 else lit=smoothstep(uStep-uSoft,uStep+uSoft,hl);
 vec3 shade=uHasRamp>.5?texture2D(uRamp,vec2(clamp(.08+.84*mix(hl*.5,1.,lit),.02,.98),uRampRow)).rgb:mix(uShadow,vec3(1.),lit);
 vec3 col=base*shade; vec3 H=normalize(Lw+V); float nh=max(dot(N,H),0.);
 if(uKind>.5&&uKind<1.5){ float ring=smoothstep(.62,.66,pow(nh,uSpecPow*.25))*(.45+.55*lit); col+=uSpec*ring*ilm.r; }   /* 머리카락 천사링 */
 else if(uKind<.5){ col+=uSpec*step(.5,pow(nh,uSpecPow))*ilm.r*ilm.b*lit; }
 float fres=1.-max(dot(N,V),0.); col+=uRim*smoothstep(1.-uRimW,1.-uRimW+.06,fres)*(.3+.7*lit);   /* 테두리빛 */
 gl_FragColor=vec4(col+uEmis,1.); }`;
  const KIND={cloth:0,hair:1,face:2,skin:0};
  /* kind: cloth·skin·hair·face. 텍스처: map 기본색(그늘 없이), ramp 램프(가로 = 어둠→밝음, 세로 줄 rampRow), ilm 라이트맵, sdf 얼굴 그늘 */
  function mat(o={}){ const u={uCol:{value:new THREE.Color(o.color||'#ffffff')},uShadow:{value:new THREE.Color(o.shadow||'#a89bd0')},uL:{value:L},uRim:{value:new THREE.Color(o.rim||'#7fe0e6').multiplyScalar(o.rimI==null?.35:o.rimI)},
      uSpec:{value:new THREE.Color(o.spec||'#ffffff').multiplyScalar(o.specI==null?.35:o.specI)},uEmis:{value:new THREE.Color(o.emis||'#000000')},uFwd:{value:new THREE.Vector3(0,0,1)},uRight:{value:new THREE.Vector3(1,0,0)},
      uHasMap:{value:o.map?1:0},uMap:{value:o.map||null},uHasRamp:{value:o.ramp?1:0},uRamp:{value:o.ramp||null},uRampRow:{value:o.rampRow==null?.5:o.rampRow},uHasIlm:{value:o.ilm?1:0},uIlm:{value:o.ilm||null},
      uHasSdf:{value:o.sdf?1:0},uSdf:{value:o.sdf||null},uStep:{value:o.step==null?.5:o.step},uSoft:{value:o.soft==null?.03:o.soft},uRimW:{value:o.rimW==null?.28:o.rimW},uKind:{value:KIND[o.kind||'cloth']},uSpecPow:{value:o.specPow||40}};
    const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs}); m.skinning=!!o.skinning; return m; }
  /* 불러온 모델의 재질을 툰으로 바꿈. cfg.mats = {재질이름:{kind,...}} (없으면 이름에 hair/face/skin 이 있으면 그걸로) */
  function apply(root,cfg={}){ const faces=[]; root.traverse(ob=>{ if(!ob.isMesh) return; ob.castShadow=true; ob.receiveShadow=false;
      const one=m=>{ const n=(m.name||'').toLowerCase(), c=Object.assign({},(cfg.mats||{})[m.name]||{}); if(!c.kind) c.kind=/hair/.test(n)?'hair':/face|head/.test(n)?'face':/skin|body/.test(n)?'skin':'cloth';
        if(!c.map&&m.map) c.map=m.map; if(!c.color&&m.color&&!m.map) c.color='#'+m.color.getHexString(); c.skinning=!!ob.isSkinnedMesh; const t=mat(c); t.name=m.name; if(c.kind==='face') faces.push(t); return t; };
      ob.material=Array.isArray(ob.material)?ob.material.map(one):one(ob.material); });
    return faces; }
  /* 얼굴 SDF 는 머리의 앞·오른쪽 방향이 필요: 매 프레임 머리 뼈(없으면 모델)에서 갱신 */
  const _q=new THREE.Quaternion();
  function faceDir(faces,head){ if(!faces.length||!head) return; head.getWorldQuaternion(_q); const f=new THREE.Vector3(0,0,1).applyQuaternion(_q), r=new THREE.Vector3(1,0,0).applyQuaternion(_q);
    f.y=0; r.y=0; f.normalize(); r.normalize(); faces.forEach(m=>{ m.uniforms.uFwd.value.copy(f); m.uniforms.uRight.value.copy(r); }); }
  /* GLTFLoader·블룸 스크립트는 필요할 때만 (three r128 examples) */
  let base='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/';
  const got={};
  function need(list){ return list.reduce((p,f)=>p.then(()=>got[f]||(got[f]=new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=base+f; s.onload=res; s.onerror=rej; document.head.appendChild(s); }))),Promise.resolve()); }
  const BLOOM=['shaders/CopyShader.js','shaders/LuminosityHighPassShader.js','postprocessing/EffectComposer.js','postprocessing/RenderPass.js','postprocessing/ShaderPass.js','postprocessing/UnrealBloomPass.js'];
  return {L,mat,apply,faceDir,need,BLOOM,setBase:b=>{base=b;}};
})();
