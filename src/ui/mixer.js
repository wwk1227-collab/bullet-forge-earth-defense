// 믹싱 창 = 빌드 테스트 창 = 프리셋 저장·불러오기. 고르기 화면의 Mix 에서 열림
// 위: 지금 빌드 (내 말 · 주입 수 · 8방향 × 4층 붙인 카드) — 고치면 바로 그 음악이 들림
// 아래: 저장한 빌드들 (지난 판에서 저장한 것 + 여기서 저장한 것). 누르면 불러와서 들림, 팀전이었으면 팀원 빌드도 눌러서 들을 수 있음
const mixEl=el('div','scrMix'); mixEl.hidden=true;
let MIX={sel:0,inj:0,att:[[],[],[],[],[],[],[],[]],id:'m0'}, MIXCARD=0, MIXSRC=null;
const colShape=(t,sz)=>`<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" fill="${TYPES[t].c}">${shapePath(t,40)}</svg>`;
const nameOf=t=>typeof CHARNAME!=='undefined'?CHARNAME[t]:TYPES[t].n;
function mixPlay(){ MIX.id='m'+Math.random(); if(typeof MUSIC!=='undefined'&&MUSIC.preview) MUSIC.preview(MIX); }
function mixSet(b,src){ MIX={sel:b.sel,inj:b.inj||0,att:(b.att||[]).map(x=>x.slice(0,HEX.maxPerDir)),id:''}; while(MIX.att.length<8) MIX.att.push([]); MIXSRC=src||null; mixPlay(); mixDraw(); }
function mixDraw(){
  const n=MIX.att.reduce((a,x)=>a+x.length,0), C=150, R=112;
  const cells=[0,1,2,3,4,5,6,7].map(k=>{ const a=k*Math.PI/4, x=C+Math.sin(a)*R, y=C-Math.cos(a)*R;
    return `<button class="cell" data-k="${k}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px"><span class="chips">${MIX.att[k].map(t=>`<i style="background:${TYPES[t].c}"></i>`).join('')}</span><small>${k+1}박</small></button>`; }).join('');
  const L=loadPresets(), d=t=>{ const D=new Date(t); return `${D.getMonth()+1}/${D.getDate()} ${String(D.getHours()).padStart(2,'0')}:${String(D.getMinutes()).padStart(2,'0')}`; };
  mixEl.innerHTML=`<div class="mhead"><h1>Mix</h1><button class="mclose" data-a="close">close</button></div>
  <div class="mrow"><span>내 말</span><div class="pal">${[0,1,2,3,4,5,6,7].map(t=>`<button data-me="${t}" class="${t===MIX.sel?'on':''}">${colShape(t,26)}</button>`).join('')}</div></div>
  <div class="ring">${cells}<div class="core">${colShape(MIX.sel,40)}<b>${nameOf(MIX.sel)}</b><div class="inj"><button data-a="inj-">−</button><span>주입 ${MIX.inj}</span><button data-a="inj+">+</button></div></div></div>
  <div class="mrow"><span>붙일 카드 · ${nameOf(MIXCARD)}</span><div class="pal">${[0,1,2,3,4,5,6,7].map(t=>`<button data-card="${t}" class="${t===MIXCARD?'on':''}">${colShape(t,26)}</button>`).join('')}</div></div>
  <p class="hint">칸을 누르면 카드가 한 층 쌓임 (${HEX.maxPerDir}층까지) · 길게 누르면 맨 위 한 장 뺌 · 카드 ${n}/${GAMECFG.attMax}</p>
  <div class="mbtn"><button data-a="test">시험 발사</button><button data-a="save">저장</button><button data-a="bgm">배경음 지정</button><button data-a="clear">비우기</button></div>
  <h2>저장한 빌드</h2>
  <div class="plist">${L.length?L.map((p,i)=>`<div class="pi${MIXSRC===i+'-'?' on':''}"><button class="pmain" data-p="${i}">${colShape(p.sel,30)}<span><b>${nameOf(p.sel)}</b><small>${d(p.t)}${p.lv!==undefined?' · 레벨 '+p.lv:''}${p.score!==undefined?' · 격추 '+p.score:''}${p.mix?' · 믹싱':''}</small></span></button>
      ${(p.team||[]).length?`<div class="team">${p.team.map((m,j)=>`<button data-p="${i}" data-m="${j}" class="${MIXSRC===i+'-'+j?'on':''}" aria-label="팀원 ${nameOf(m.sel)}">${colShape(m.sel,22)}</button>`).join('')}</div>`:''}
      <button class="pdel" data-del="${i}" aria-label="지우기">✕</button></div>`).join(''):'<p class="hint">아직 없어요. 판이 끝나면 "프리셋 저장"으로, 여기선 "저장"으로 남길 수 있어요.</p>'}</div>`;
}
function mixShow(keep){ if(!keep){ MIX.sel=sel; MIX.inj=0; MIX.att=[[],[],[],[],[],[],[],[]]; MIXSRC=null; } titleEl.hidden=true; document.body.classList.add('menu'); menuCam(); selEl.hidden=true; mixEl.hidden=false; mixPlay(); mixDraw(); }
function mixHide(){ mixEl.hidden=true; if(typeof MUSIC!=='undefined'&&MUSIC.preview) MUSIC.preview(null); menuShow('sel'); }
let mixHold=null;
mixEl.addEventListener('pointerdown',e=>{ const c=e.target.closest('.cell'); if(!c) return; mixHold=setTimeout(()=>{ mixHold='done'; const k=+c.dataset.k; MIX.att[k].pop(); mixPlay(); mixDraw(); },450); });
mixEl.addEventListener('pointerup',()=>{ if(mixHold&&mixHold!=='done') clearTimeout(mixHold); });
mixEl.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const a=b.dataset.a;
  if(b.classList.contains('cell')){ if(mixHold==='done'){ mixHold=null; return; } const k=+b.dataset.k; if(MIX.att[k].length<HEX.maxPerDir){ MIX.att[k].push(MIXCARD); MIXSRC=null; mixPlay(); } mixDraw(); return; }
  if(b.dataset.me!==undefined){ MIX.sel=+b.dataset.me; MIXSRC=null; mixPlay(); mixDraw(); return; }
  if(b.dataset.card!==undefined){ MIXCARD=+b.dataset.card; mixDraw(); return; }
  if(b.dataset.del!==undefined){ const L=loadPresets(); L.splice(+b.dataset.del,1); savePresets(L); MIXSRC=null; mixDraw(); return; }
  if(b.dataset.p!==undefined){ const p=loadPresets()[+b.dataset.p]; if(!p) return; const m=b.dataset.m!==undefined?p.team[+b.dataset.m]:p;
    const bb=m.att?m:buildOf(m.sel,m.gains); mixSet(bb,b.dataset.p+'-'+(b.dataset.m||'')); return; }
  if(a==='inj-'){ MIX.inj=Math.max(0,MIX.inj-1); mixPlay(); mixDraw(); }
  if(a==='inj+'){ MIX.inj=Math.min(24,MIX.inj+1); mixPlay(); mixDraw(); }
  if(a==='clear'){ MIX.att=[[],[],[],[],[],[],[],[]]; MIX.inj=0; MIXSRC=null; mixPlay(); mixDraw(); }
  if(a==='save'){ const L=loadPresets(); L.unshift({sel:MIX.sel,inj:MIX.inj,att:MIX.att.map(x=>x.slice()),t:Date.now(),mix:true,id:'p'+Date.now()}); savePresets(L); MIXSRC='0-'; mixDraw(); b.textContent='저장됨 ✓'; }
  if(a==='bgm'){ if(MUSIC.setBGMFor) MUSIC.setBGMFor(MIX); const x=mixEl.querySelector('[data-a=bgm]'); if(x) x.textContent='배경음 지정됨 ✓'; return; }
  if(a==='close') mixHide();
  if(a==='test') mixTest();
});

/* 시험 발사: 지금 빌드 그대로 판에 들어가 쏴 봄 (끝나지 않고, 맞아도 빌드 그대로, 레벨업 없음). ↻·■ 끝내기로 나오면 믹싱 창으로 돌아옴 */
function mixTest(){ mixEl.hidden=true; if(MUSIC.preview) MUSIC.preview(null); menuHide(); GAME.players=1; setSel(MIX.sel); gameStart(); GAME.practice=true; hudShow();
  for(let i=0;i<MIX.inj;i++){ GAME.picks=1; gameTake(MIX.sel,'inject'); }
  MIX.att.forEach((x,k)=>x.forEach((t,j)=>{ GAME.picks=1; gameTake(t,'attach',k*4+j); })); GAME.picks=0; hudGrid(); if(typeof cardsHide==='function') cardsHide();
  mixExitBtn.hidden=false; }
const mixExitBtn=el('button','mixExit','실험 끝'); mixExitBtn.hidden=true; mixExitBtn.onclick=()=>{ mixExitBtn.hidden=true; gameQuit(); };
/* 고르기 화면에서 옆으로 쓸면 믹싱 창 (왼쪽으로), 믹싱 창에서 오른쪽으로 쓸면 돌아감 */
{ let sx=null,sy=0; const on=(elm,fn)=>{ elm.addEventListener('touchstart',e=>{ sx=e.touches[0].clientX; sy=e.touches[0].clientY; },{passive:true});
    elm.addEventListener('touchend',e=>{ if(sx===null) return; const dx=e.changedTouches[0].clientX-sx, dy=e.changedTouches[0].clientY-sy; sx=null; if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5) fn(dx); },{passive:true}); };
  on(selEl,dx=>{ if(dx<0&&!selEl.hidden) mixShow(); }); on(mixEl,dx=>{ if(dx>0&&!mixEl.hidden) mixHide(); }); }
/* 가운데 말을 누르면 쫘악 확대: 카메라가 말 콕핏 쪽으로 날아가다가 어둡게 넘어가는 컷(디졸브)으로 '스튜디오'로 바뀜.
   스튜디오 = 그라데이션 벽으로 막힌 둥근 방(바닥·벽 이음매 없이, 사진관 배경지처럼) + 조명 3개, 해상도 올림. 다시 누르면 같은 컷으로 판으로 돌아옴 */
const STU={on:false,scene:new THREE.Scene(),grp:new THREE.Group()};
{ const sh=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{a:{value:new THREE.Color('#0a0f2c')},b:{value:new THREE.Color('#1f2c68')},c:{value:new THREE.Color('#5a6fb8')}},
    vertexShader:'varying vec3 vp; void main(){ vp=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'uniform vec3 a,b,c; varying vec3 vp; void main(){ float h=vp.y; vec3 col=h<0.?mix(b,a,clamp(-h*3.,0.,1.)):mix(b,c,pow(clamp(h,0.,1.),.7)); float g=exp(-pow(length(vp.xz-vec2(0.,-.9)),2.)*2.)*.18*(1.-abs(h)); gl_FragColor=vec4(col+g*vec3(.55,.75,.85),1.); }'});
  const wall=new THREE.Mesh(new THREE.SphereGeometry(24,40,24),sh); wall.position.y=2; STU.grp.add(wall);   /* 바닥에서 벽까지 이어지는 그라데이션 (이음매 없음) */
  const fl=new THREE.Mesh(new THREE.CircleGeometry(9,48).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.35})); fl.receiveShadow=true; STU.grp.add(fl);   /* 그림자만 받는 바닥 */
  STU.grp.add(new THREE.HemisphereLight('#d6deff','#151a38',.5));
  const key=new THREE.DirectionalLight('#fff1de',.85); key.position.copy(TOON.L).multiplyScalar(9);   /* 툰 셰이더 빛 방향과 같게 */ key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.camera.left=key.shadow.camera.bottom=-4; key.shadow.camera.right=key.shadow.camera.top=4; STU.grp.add(key); STU.grp.add(key.target);
  const rim=new THREE.DirectionalLight('#8fd3f5',.7); rim.position.set(3,4,-6); STU.grp.add(rim);
  STU.scene.add(STU.grp); }
const zoomEl=el('div','mixZoom'); zoomEl.hidden=true;
const cutEl=el('div','cutFade');   /* 컷 넘김: 잠깐 어둡게 */
let ZOOM=null, PR0=1;
const ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
/* 캐릭터 모델 (CHARMODEL): 스튜디오에 들어갈 때 불러와 말 옆에 세움, 툰 셰이더 + 춤 + 블룸 */
const CHC={}; let CHAR=null, CHMIX=null, CHT=0;
function charLoad(t){ const C=(typeof CHARMODEL!=='undefined'&&(CHARMODEL[t]||CHARMODEL.all))||null; if(!C) return Promise.resolve(null);
  if(CHC[t]) return CHC[t];
  return CHC[t]=TOON.need(['loaders/GLTFLoader.js']).then(()=>new Promise((res,rej)=>new THREE.GLTFLoader().load(C.url,g=>res({g,C}),undefined,rej))).then(({g,C})=>{
    const root=g.scene; root.scale.setScalar(C.scale||1); const faces=TOON.apply(root,C); let head=null; if(C.head) head=root.getObjectByName(C.head);
    return {root,clips:g.animations,C,faces,head}; }).catch(e=>{ console.warn('캐릭터 못 불러옴',e); return null; }); }
function charIn(t){ charLoad(t).then(ch=>{ if(!ch||!STU.on||!ZOOM||ZOOM.t!==t) return; if(CHAR) STU.grp.remove(CHAR.root); CHAR=ch; const C=ch.C;
    if(C.solo){ player.visible=false; const P=player.position; ch.root.position.set(P.x-STU.grp.position.x,0,P.z-STU.grp.position.z); } else   /* solo: 말 대신 캐릭터만 가운데 */
    ch.root.position.set(C.x==null?1.6:C.x,C.y||0,C.z||0); ch.root.rotation.y=C.ry==null?-.5:C.ry; STU.grp.add(ch.root);
    CHMIX=new THREE.AnimationMixer(ch.root); const clip=ch.clips.find(c=>c.name===C.anim)||ch.clips[0]; if(clip) CHMIX.clipAction(clip).play(); CHT=performance.now(); });
  if(!STU.composer) TOON.need(TOON.BLOOM).then(()=>{ const c=new THREE.EffectComposer(renderer); c.addPass(new THREE.RenderPass(STU.scene,camera));
    c.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.22,.4,.9)); STU.composer=c; c.setPixelRatio(renderer.getPixelRatio()); c.setSize(innerWidth,innerHeight); }).catch(()=>{}); }   /* 블룸: 밝은 곳 은은하게 번짐 */
function charStep(){ if(!CHAR) return; const now=performance.now(); if(CHMIX) CHMIX.update(Math.min(.05,(now-CHT)/1000)); CHT=now; TOON.faceDir(CHAR.faces,CHAR.head||CHAR.root); }
function studioIn(){ const P=player.position; STU.grp.position.set(P.x,0,P.z); scene.remove(player); STU.scene.add(player); STU.on=true;
  PR0=renderer.getPixelRatio(); renderer.setPixelRatio(Math.min(devicePixelRatio,2.5)); renderer.setSize(innerWidth,innerHeight,false);   /* 확대 화면은 해상도 올림 */
  camera.position.set(P.x+3.8,P.y+2.9,P.z+5.6); camera.lookAt(P.x,P.y-.7,P.z);   /* 말이 화면 위쪽 가운데, 아래는 이름 자리 */
  if(STU.composer){ STU.composer.setPixelRatio(renderer.getPixelRatio()); STU.composer.setSize(innerWidth,innerHeight); } charIn(ZOOM.t); }
function studioOut(){ if(CHAR){ STU.grp.remove(CHAR.root); CHAR=null; CHMIX=null; } player.visible=true; STU.scene.remove(player); scene.add(player); STU.on=false; renderer.setPixelRatio(PR0); renderer.setSize(innerWidth,innerHeight,false); }
function mixZoom(){ if(ZOOM) return; setSel(MIX.sel); player.visible=true; const P=player.position.clone(), from=camera.position.clone(), fq=camera.quaternion.clone();
  const to=new THREE.Vector3(P.x+2.2,P.y+3.4,P.z+3.6), look=new THREE.Vector3(P.x,P.y+.55,P.z), tmp=new THREE.PerspectiveCamera(); tmp.position.copy(to); tmp.lookAt(look);   /* 카메라는 -Z 를 봐서 Object3D 로 lookAt 하면 반대를 봄 */
  ZOOM={from,fq,to,tq:tmp.quaternion.clone(),t0:performance.now(),ph:'fly',spin:0,t:MIX.sel}; mixEl.hidden=true;
  zoomEl.innerHTML=`<b>${nameOf(MIX.sel)}</b><small>${TYPES[MIX.sel].n}</small><span>tap to back</span>`; requestAnimationFrame(zoomStep); }
function zoomStep(now){ const Z=ZOOM; if(!Z) return; const k=Math.min(1,(now-Z.t0)/650);
  if(sel!==Z.t) setSel(Z.t);
  if(Z.ph==='fly'){ const q=ease(k); camera.position.lerpVectors(Z.from,Z.to,q); camera.quaternion.copy(Z.fq).slerp(Z.tq,q);
    if(k>.62) cutEl.classList.add('on');   /* 날아가는 끝무렵 어둡게 */
    if(k>=1){ studioIn(); Z.ph='studio'; setTimeout(()=>{ cutEl.classList.remove('on'); zoomEl.hidden=false; },60); } }
  else if(Z.ph==='studio'){ Z.spin+=.01; player.rotation.y=Z.spin; charStep(); if(sel!==Z.t) setSel(Z.t); }   /* 메뉴 자동 데모가 말을 바꿔도 이 캐릭터 유지 */
  else if(Z.ph==='back'){ const q=1-ease(k); camera.position.lerpVectors(Z.from,Z.to,q); camera.quaternion.copy(Z.fq).slerp(Z.tq,q);
    if(k>=1){ ZOOM=null; player.rotation.y=0; menuCam(); mixEl.hidden=false; return; } }
  requestAnimationFrame(zoomStep); }
zoomEl.addEventListener('click',()=>{ const Z=ZOOM; if(!Z||Z.ph!=='studio') return; zoomEl.hidden=true; cutEl.classList.add('on');
  setTimeout(()=>{ studioOut(); camera.position.copy(Z.to); camera.quaternion.copy(Z.tq); cutEl.classList.remove('on'); Z.ph='back'; Z.t0=performance.now(); },230); });
mixEl.addEventListener('click',e=>{ if(e.target.closest('.core')&&!e.target.closest('button')) mixZoom(); });
