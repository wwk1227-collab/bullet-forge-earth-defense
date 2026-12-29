// 공간 분할(충돌 빠르게) · 링 효과 · 작은 폭발·흡입
// 배치 규칙은 AGENTS.md
// 공간 분할: 운석을 칸에 나눠 담고, 탄은 주변 9칸만 확인
const CELL=10, GRID=new Map(), gkey=(x,z)=>(Math.floor(x/CELL)+60)*1000+(Math.floor(z/CELL)+60);
function buildGrid(){ GRID.clear(); for(const m of M){ if(m.dead) continue; const k=gkey(m.p.x,m.p.z); let a=GRID.get(k); if(!a){a=[];GRID.set(k,a);} a.push(m); } }
function forNear(p,fn){
  if(!GRIDON){ for(const m of M){ if(!m.dead && fn(m)) return; } return; }
  const cx=Math.floor(p.x/CELL)+60, cz=Math.floor(p.z/CELL)+60;
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){ const a=GRID.get((cx+i)*1000+cz+j); if(a) for(const m of a){ if(!m.dead && fn(m)) return; } } }
let checks=0;
function nearest(p,max,skip){ let best=null,bd=max; const f=m=>{ checks++; if((skip&&skip.has(m))||m.bladeOnly) return; const d=Math.hypot(m.p.x-p.x,m.p.z-p.z); if(d<bd){bd=d;best=m;} };
  if(max<=CELL) forNear(p,m=>{f(m);}); else for(const m of M) if(!m.dead) f(m); return best; }

// 효과
const FX=[], ringGeo=new THREE.RingGeometry(.86,1,64).rotateX(-Math.PI/2), circGeo=new THREE.CircleGeometry(1,48).rotateX(-Math.PI/2);
function ringFx(p,c,R,life,kind){ const o=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,side:THREE.DoubleSide})); o.position.set(p.x,.3,p.z); scene.add(o);
  const f=new THREE.Mesh(circGeo,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.18,depthWrite:false})); f.position.set(p.x,.25,p.z); scene.add(f);
  FX.push({o,f,p:o.position.clone(),R,life,max:life,kind}); }
/* 12-26 20:16 디렉터: 탄이 운석에 맞은 자리에 작은 띠 원. 자탄 = 더 작고 빠르게 (탄 색), 모탄 = 조금 크고 오래 (탄 무게만큼). 미리 만든 판을 돌려 씀 (자탄은 한 프레임에 HITRING.kidMax 개까지) */
/* 12-27 09:23 디렉터: 타격 원이 폰 열 범인 → 원마다 따로 그리던 것을 종류별 한 번에(인스턴스 2개 = 그리기 2번), 더하기 섞기로 밝기만 줄여 사라짐 */
const HRPOOL=[], HRN=HITRING.pool, HRIM={}; let HRi=0, HRframe=-1, HRkids=0, HRall=0;
{ const mat=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexColors:false});
  for(const [k,w,seg] of [['k',HITRING.ringW,40]]){ const im=new THREE.InstancedMesh(new THREE.RingGeometry(1-w,1,seg).rotateX(-Math.PI/2),mat,HRN); im.setColorAt(0,new THREE.Color(0)); im.count=0; im.frustumCulled=false; im.renderOrder=6;   /* 12-28 고침: 색 버퍼는 count가 0 되기 전에 만들어야 함 (예전엔 크기 0 버퍼라 원이 안 보였음) */ scene.add(im); HRIM[k]=im; } }
/* 12-26 20:42 디렉터: 자탄 = 작은 원(예전 모탄 크기), 모탄 = 더 크게, 특수기(근접·방패·장판 등)에 맞음 = 모탄 크기. 맞은 자리에 났다 사라짐 */
function hitRingAt(x,z,kind,c,n){ if(!HITRING.on||STRESS) return;
  if(HRframe!==SIMT){ HRframe=SIMT; HRkids=0; HRall=0; } if(++HRall>HITRING.frameMax) return; if(kind==='kid'&&++HRkids>HITRING.kidMax) return;
  let o=HRPOOL.find(r=>!r.on); if(!o){ if(HRPOOL.length>=HRN) o=HRPOOL[HRi++%HRPOOL.length]; else { o={on:false,col:new THREE.Color()}; HRPOOL.push(o); } }
  const kid=kind==='kid', sp=kind==='sp', k=1;   /* 12-27 12:26 디렉터: 대중소로 심플하게 — 자탄 소 · 모탄 중 · 특수기 대, 무게 따라 안 바뀜 */
  o.g='k'; o.col.set(c||'#fff');   /* 12-27 12:26 디렉터: 한 번에 그림 (인스턴스 하나) */
  o.r0=kid?HITRING.kid0:sp?HITRING.sp0:HITRING.mot0; o.r1=kid?HITRING.kidR*k:sp?HITRING.spR:HITRING.motR*k; o.max=o.life=kid?HITRING.kidT:sp?HITRING.spT:HITRING.motT; o.a=kid?HITRING.kidA:HITRING.motA;
  if(kind==='pull'){ o.r0=CC.pullR*PULLFX.r0k; o.r1=CC.pullR; o.max=o.life=PULLFX.T; o.a=PULLFX.a; }   /* 12-29 03:13 디렉터: 태을 당김 범위 표시 */
  o.x=x; o.z=z; o.on=true; }
const hitEdge=(m,fx,fz)=>{ let dx=fx-m.p.x, dz=fz-m.p.z; const d=Math.hypot(dx,dz)||1; return [m.p.x+dx/d*m.r*.9, m.p.z+dz/d*m.r*.9]; };   /* 운석 겉면, 맞은 쪽 */
function hitRing(b,m){ const e=hitEdge(m,b.p.x,b.p.z), kid=!!b.kid, n=kid?(b.n||1):(b.kn||b.g||1);
  if(m.mx==='tangoB'){ hitRingAt(e[0],e[1],'sp',HITFEEL.coreC,1); metPunch(m,b.p.x,b.p.z,'core',1); return; }   /* 12-26 22:03 디렉터: 탱고 핵(틈으로 들어가 맞음)은 확실히 — 금색 큰 원 + 크게 번쩍 */
  hitRingAt(e[0],e[1],kid?'kid':'mot',TYPES[b.t]?.c,n); metPunch(m,b.p.x,b.p.z,kid?'kid':'mot',n); }
/* 12-26 22:03 디렉터: 타격감 — 맞은 운석이 하얗게 번쩍 + 찌그러졌다 튕기듯 돌아옴 + 맞은 반대쪽으로 흔들림 (겉모습만, 자탄 < 모탄 < 특수기 < 탱고 핵) */
function metPunch(m,fx,fz,kind,n){ if(!HITFEEL.on||m.dead) return; const K=HITFEEL[kind]||HITFEEL.mot, k=kind==='mot'||kind==='kid'?Math.min(HITFEEL.cap,Math.pow(Math.max(1,n),HITFEEL.exp)):1;
  let dx=m.p.x-fx, dz=m.p.z-fz; const d=Math.hypot(dx,dz)||1;
  const sq=HITFEEL.squash!==false, a=sq?Math.min(HITFEEL.maxA,K.sq*k):0, w=HITFEEL.flash!==false?Math.min(HITFEEL.maxW,K.white*k):0, s=sq?Math.min(HITFEEL.maxS,K.shake*k):0;   /* 12-27: 번쩍 / 찌그러짐·흔들림 따로 끄기 */
  if(!a&&!w) return;
  if(!m.pun||m.pun.t>=m.pun.T*.5||a>=m.pun.a) m.pun={t:0,T:K.T,a,s,dx:dx/d,dz:dz/d};   /* 더 센 게 오면 덮어씀 */
  m.hitW=Math.max(m.hitW||0,w); }
function metPunchStep(m,dt){ const sx=m.shx||0, sz=m.shz||0; m.shx=m.shz=0; m.p.x-=sx; m.p.z-=sz;
  let mul=1; const P=m.pun; if(P){ P.t+=dt; const q=P.t/P.T; if(q>=1) m.pun=null; else { const e=(1-q)*(1-q), c=Math.cos(q*Math.PI*HITFEEL.wob); mul=1-P.a*e*c; m.shx=P.dx*P.s*e*c; m.shz=P.dz*P.s*e*c; m.p.x+=m.shx; m.p.z+=m.shz; } }
  /* 12-26 23:28 디렉터: 흰색 대신 원래 색(텍스처) 그대로 밝기만 잠깐 +50% 정도 (색감 안 깨지게) */
  const mt=m.o.material; if(mt&&mt.color&&m.hitW>0){ if(!m.col0) m.col0=mt.color.clone(); mt.color.copy(m.col0).multiplyScalar(1+m.hitW); m.hitW=Math.max(0,m.hitW-dt*HITFEEL.fade); if(m.hitW<=0){ mt.color.copy(m.col0); m.col0=null; } }
  return mul; }
function hitRingSpecial(m){ if((m.hrT||0)>SIMT) return; m.hrT=SIMT+HITRING.spCd; const src=(typeof CUR!=='undefined'&&CUR&&CUR.position)?CUR.position:PL, t=CUR===player||!CUR?.userData?sel:(CUR.userData.t??sel);
  const e=hitEdge(m,src.x,src.z); hitRingAt(e[0],e[1],'sp',TYPES[t]?.c,1); metPunch(m,src.x,src.z,'sp',1); }
const HRM=new THREE.Matrix4(), HRC=new THREE.Color();
function hitRingStep(dt){ const n={k:0};
  for(const o of HRPOOL){ if(!o.on) continue; o.life-=dt; if(o.life<=0){ o.on=false; continue; }
    const im=HRIM[o.g], i=n[o.g]++; if(i>=HRN) continue; const q=1-o.life/o.max, e=1-(1-q)*(1-q), r=o.r0+(o.r1-o.r0)*e;
    HRM.makeScale(r,1,r).setPosition(o.x,1.3,o.z); im.setMatrixAt(i,HRM); im.setColorAt(i,HRC.copy(o.col).multiplyScalar(o.a*(1-q))); }
  for(const g of ['k']){ const im=HRIM[g]; im.count=Math.min(HRN,n[g]); if(im.count){ gpuUp(im.instanceMatrix,im.count,16); gpuUp(im.instanceColor,im.count,3); } } }
function explode(p,g=G(),F=1){ const R=R25_BOOM*Math.pow(g/7.25,RANGE_EXP); ringFx(p,'#F28B82',R,.45+R*.01,'boom'); for(const m of M){ const d=Math.hypot(m.p.x-p.x,m.p.z-p.z); if(d<R+m.r){ const dir=new THREE.Vector3(m.p.x-p.x,0,m.p.z-p.z).normalize(); m.kick.addScaledVector(dir,30*F*Math.max(0,1-d/(R+m.r))); m.kickBy=CUR; /* 밀어내는 힘: 중심에서 셀수록 약해짐 */ hitMeteor(m); } } }
// 자탄도 모탄 능력을 한 번 씀: 폭발 자탄은 작게 한 번 터지고, 나선 자탄은 작게 한 번 빨아들임 (효과 그림 없이 가볍게)
function kidBoom(p,n=1){ const R=R25_BOOM*Math.pow(1/7.25,RANGE_EXP)*Math.cbrt(n); for(const m of M){ if(m.dead) continue; const d=Math.hypot(m.p.x-p.x,m.p.z-p.z); if(d<R+m.r){ KIDHIT=true; hitMeteor(m); KIDHIT=false; } } burst(p,'#F28B82',3,.5); }
function kidSuck(p,n=1){ const R=R25_GRAV*Math.pow(1/7.25,RANGE_EXP)*Math.cbrt(n); PULLS.push({x:p.x,z:p.z,R,life:.8,v:4}); burst(p,'#F3A6CB',3,.5); }
function gravity(p,g=G(),F=1){ const k=Math.pow(g/7.25,RANGE_EXP); ringFx(p,'#F3A6CB',R25_GRAV*k,DUR25_GRAV*k,'grav'); FX[FX.length-1].pull=5*F; }


// 나선 소용돌이: 도착 지점에서 돌며 끌어오고, 정해진 횟수로 나눠 범위 안 운석을 때림. 자탄 몫 kids 를 나눠 씀
/* sp = 나선탄이 날아오던 속도: 빠를수록 팽이처럼 오래 돎 (장판 지속시간 × (sp/VORT_REFSP)^VORT_SPEXP, 0.8~2.5배). 피해 횟수는 같고 오래 붙잡음 */
function vortex(p,g,F,kids,bs,owner,sp){ const k=Math.pow(Math.max(1,g)/7.25,RANGE_EXP), dur=VORT_DUR*(sp?Math.max(.8,Math.min(2.5,Math.pow(sp/VORT_REFSP,VORT_SPEXP))):1), R0=R25_GRAV*k, Rc=HNCAP.earthR*HNCAP.rK, capd=HNCAP.on&&R0>Rc; ringFx(p,'#F3A6CB',capd?Rc:R0,dur,'grav'); VORTSTAT.maxR=Math.max(VORTSTAT.maxR,R0); if(capd) VORTSTAT.capped++;   /* 하늬 반경 상한, 넘친 만큼 피해로 */
  const f=FX[FX.length-1]; f.pull=5*F; f.vort={left:kids,done:0,owner,bs,dmg:capd?Math.pow(R0/Rc,HNCAP.exp):1}; f.spin=16*(sp?Math.max(.8,Math.min(2.5,sp/VORT_REFSP)):1); const sh=shuriken(); sh.position.set(p.x,1.2,p.z); sh.scale.setScalar(.6+Math.cbrt(Math.max(1,g))*.25); scene.add(sh); f.sh=sh; }
const VORTSTAT={maxR:0,capped:0};
function vortexStep(f,dt){ const V=f.vort, q=1-f.life/f.max; if(f.sh) f.sh.rotation.y+=dt*(f.spin||16)*(.35+.65*f.life/f.max);   /* 팽이: 빨리 온 탄일수록 빨리 돌고, 끝날수록 느려짐 */
  const tick=Math.min(VORT_TICKS,Math.floor(q*VORT_TICKS+1e-6));
  while(V.done<tick){ V.done++; const last=V.done>=VORT_TICKS; let budget=last?V.left:Math.ceil(V.left/(VORT_TICKS-V.done+1));
    const ins=M.filter(m=>!m.dead&&Math.hypot(m.p.x-f.p.x,m.p.z-f.p.z)<f.R+m.r).sort((a,b)=>Math.hypot(a.p.x-f.p.x,a.p.z-f.p.z)-Math.hypot(b.p.x-f.p.x,b.p.z-f.p.z));
    const ow=CUR; CUR=V.owner; if(typeof HNIN!=='undefined') HNIN++; let i=0; while(budget>0&&ins.some(m=>!m.dead)){ const m=ins[i++%ins.length]; if(m.dead) continue; hitMeteor(m,V.dmg||1); budget--; V.left--; } if(typeof HNIN!=='undefined') HNIN--;
    if(ins.length) burst(f.p,'#F3A6CB',6,.6);
    if(last&&V.left>0){ const bb=bundles(V.left,V.bs), c=bb.length; bb.forEach((n,j)=>spawnBullet(3,f.p,rotY(X1,360*j/c+70),{kid:true,n,sp:10,life:1,curl:2.6})); V.left=0; }
    CUR=ow; } }
