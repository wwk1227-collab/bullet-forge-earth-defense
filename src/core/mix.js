// 복합탄 + 명중 처리 + 끝날 때
// 배치 규칙은 AGENTS.md
// ── 복합탄: 여러 종류를 섞어 주입하면 한 발에 종류별 자탄 몫이 주입 횟수 비율대로 들어감 ──
// 발사 순간: 산탄 몫 펠릿 · 비행 중: 유도 몫(구간마다 운석 쪽으로 꺾음) · 집속 몫(옆으로 지뢰, 모탄 느려짐)
// 파편 몫이 있으면 맞은 운석이 파편화돼서 움직일 때마다 조금씩 떨어져 나감
// 부딪힘: 섞은 순서대로 관통→도탄→파편 중 확률 체크, 실패하면 다음 것, 다 실패하면 효과 없이 남은 자탄 토해내고 끝
// 사거리 끝: 폭발 몫 펑(밀어냄) → 잠시 뒤 나선 몫 흡입(천천히 끌어옴)
/* 12-29 08:46 디렉터: 부착 말 복합탄 = 주입 순서에서 자기보다 뒤에 들어온 효과만 받음. 본체 종류가 맨 앞(전부 받음), 주입 순서에 없는 종류는 그냥 그 탄, 같은 종류 여러 번이면 처음 자리 기준 (뒤에 또 들어온 건 몫으로 셈) */
function mixInfoAtt(x){ if(!SEQ.length) return null; const seq=[sel].concat(SEQ), pos=seq.indexOf(x); if(pos<0) return null; const after=seq.slice(pos+1); if(!after.length) return null;
  const cnt=new Array(8).fill(0), ord=[x]; cnt[x]++; for(const t of after){ cnt[t]++; if(!ord.includes(t)) ord.push(t); } return ord.length>1?{cnt,ord}:null; }
function mixInfo(){ if(!SEQ.length) return null; if(!GAME.on&&(!STRESS||MIXMODE==='same')) return null; const cnt=new Array(8).fill(0), ord=[sel]; cnt[sel]++; for(const t of SEQ){ cnt[t]++; if(!ord.includes(t)) ord.push(t); } return ord.length>1?{cnt,ord}:null; }
function makeMix(b,kn,mi){ const sum=mi.cnt.reduce((a,c)=>a+c,0), bud=mi.cnt.map(c=>Math.floor(kn*c/sum)); let left=kn-bud.reduce((a,c)=>a+c,0); for(const t of mi.ord){ if(left<=0) break; if(mi.cnt[t]){ bud[t]++; left--; } }
  b.mix={cnt:mi.cnt.slice(),bud,ord:mi.ord.slice(),hitOrd:mi.ord.filter(t=>t===2||t===1||t===4),gauge:new Array(8).fill(0),seg:0,dist:0,drop:0,nextQ:null,veer:1}; b.budget=0; b.groups=0; }
function mixTrig(b,t){ const p=Math.min(1,PROB*(b.mix.bud[t]+1)); if(TRIG==='rand') return Math.random()<p; b.mix.gauge[t]+=p; if(b.mix.gauge[t]>=1){ b.mix.gauge[t]-=1; return true; } return false; }
function mixShed(b,t,k){ k=Math.min(k,b.mix.bud[t]); b.mix.bud[t]-=k; for(let i=0;i<k;i++) shrink(b); return k; }
function mixKid(t,p,d,n,b){ const o={kid:true,n};
  if(t===0) Object.assign(o,{home:true,sp:14,life:1.6}); else if(t===1) Object.assign(o,{sp:15,life:.9,kb:KID2?1:0}); else if(t===2) Object.assign(o,{sp:Math.max(8,b.s*.8),life:.8,kp:KID2?1:0});
  else if(t===3) Object.assign(o,{sp:10,life:1,curl:2.6}); else if(t===4) Object.assign(o,{sp:13*(.85+Math.random()*.45),life:.9*clf(4,n)*(.75+Math.random()*.6)}); else if(t===5) Object.assign(o,{sp:SG_SP,life:SG_LIFE,drag:SG_DRAG});
  else if(t===6) Object.assign(o,{mine:true,noJit:true,sp:clSp(),life:.9,drag:3.2,mf:clf(6,b.vol)}); else Object.assign(o,{sp:13,life:.6});
  inherit(o,t,b);
  return spawnBullet(t,p,d,o); }
// 형질 물려받기: 섞인 종류의 자탄 성질을 다른 자탄도 가짐
// 유도 → 따라감(집속 지뢰는 가까이 오면 달려듦) · 관통 → 한 번 더 뚫음 · 도탄 → 한 번 더 튐 · 폭발 → 끝날 때 작게 터짐 · 나선 → 끝날 때 작게 흡입
// (산탄·파편·집속은 자탄을 '내는 방식'이라 물려줄 성질이 없음)
function inherit(o,t,b){ if(INHERIT==='off'||!b||!b.mix) return; const c=b.mix.cnt, sum=c.reduce((a,v)=>a+v,0);
  const has=tt=>tt!==t&&c[tt]>0&&(INHERIT==='all'||Math.random()<c[tt]/sum);
  if(has(0)){ if(t===6) o.mseek=true; else o.home=true; }
  if(has(2)) o.kp=(o.kp||0)+1;
  if(has(1)) o.kb=(o.kb||0)+1;
  if(has(7)) o.boom=true;
  if(has(3)) o.suck=true; }
function mixSpitAll(b,back){ const base=back?b.v.clone().negate():b.v.clone(); if(base.lengthSq()<.01) base.set(0,0,1); const P0=b.p.clone(), ow=b.owner;
  for(let t=0;t<8;t++){ const k=b.mix.bud[t]; if(k<=0) continue; b.mix.bud[t]=0; bundles(k,b.bs).forEach((n,i,arr)=>{ const a=(arr.length===1?0:-50+100*i/(arr.length-1))+(Math.random()-.5)*10; soon(()=>mixKid(t,P0,rotY(base,a),n,b)); }); } }
function mixHit(b,m){ const B=b.mix.bud;
  if(b.mix.cnt[4]>0 && !m.dead){ m.frag=(m.frag||0)+FRAG_PER*b.mix.cnt[4]; m.fragOw=b.owner; }
  if(PMULTI.on&&PMULTI.mode==='mix'&&B[2]>0) return pierceMix(b,m);   /* 12-31 05:04 디렉터: 관통 몫이 있으면 섞어쓰기 (지나가는 칸마다 관통 몫 자탄을 써서 때리고 계속 나아감). 관통 몫을 다 쓰면 다음 운석부터 다른 몫이 원래대로 */
  for(const t of b.mix.hitOrd){ if(B[t]<=0) continue; if(!mixTrig(b,t)) continue;
    if(t===2){ const k=Math.max(1,Math.ceil(SHED*B[t])); bundles(k,b.bs).forEach((n,i)=>mixKid(2,b.p,rotY(b.v,(i%2?1:-1)*(2+2*(i>>1))),n,b)); mixShed(b,2,k); b.max+=12.8/b.s; return false; }   // 관통: 뚫고 더 감
    if(t===1){ const nx=nearest(b.p,24*clf(1,B[1]),b.hit); if(!nx) continue; const k=Math.max(1,Math.ceil(SHED*B[t])), base=new THREE.Vector3(nx.p.x-b.p.x,0,nx.p.z-b.p.z);
      const bb=bundles(k,b.bs); bb.forEach((n,i)=>{ const kid=mixKid(1,b.p,rotY(base,(i-(bb.length-1)/2)*4),n,b); if(kid) kid.hit.add(m); }); mixShed(b,1,k); b.v.copy(base.normalize().multiplyScalar(b.s)); b.max+=13.5/b.s; return true; }   // 도탄: 다음 운석으로
    if(t===4){ const k=B[4], bb=bundles(k,b.bs), c=bb.length, P0=b.p.clone(), V0=b.v.clone(), ow=b.owner; bb.forEach((n,i)=>{ const a=-150+300*(i+.5)/c+(Math.random()-.5)*8; LATER.push({at:Math.random()*.28,fn:()=>{ CUR=ow; return mixKid(4,P0,rotY(V0,a),n,b); }}); }); mixShed(b,4,k); return false; }   // 파편: 튀어나오고 모탄은 계속
  }
  const any=b.mix.bud.some(v=>v>0); if(any) mixSpitAll(b,false); kill(b); return true;   // 다 실패: 효과 없이 토해내고 끝
}
function mixEnd(b){ const B=b.mix.bud, P0=b.p.clone(), ow=b.owner;
  if(B[7]>0){ const k=B[7]; explode(P0,Math.max(1,k/BASE_V[7])*RATEK(7),clf(7,k)); bundles(k,b.bs).forEach((n,i,arr)=>soon(()=>mixKid(7,P0,rotY(X1,360*i/arr.length),n,b))); B[7]=0; }   // 폭발 몫: 터지며 밀어냄
  if(B[3]>0){ const k=B[3], bs=b.bs; LATER.push({at:.3,fn:()=>{ CUR=ow; vortex(P0,Math.max(1,k/BASE_V[3])*RATEK(3),clf(3,k),k,bs,ow); }}); B[3]=0; }   /* 나선 몫: 잠시 뒤 소용돌이 (돌며 끌어오고 나눠 때림) */
  mixSpitAll(b,false); }
function mixFly(b,dt){ const B=b.mix.bud, X=b.mix;
  X.dist+=b.s*dt; if(!X.R0) X.R0=b.max*b.s;
  /* 유도 몫: 구간마다 가까운 운석 쪽으로 최대 HVEER° 꺾고, 꺾는 반대쪽으로 유도 자탄. 운석이 없으면 직진 */
  if(B[0]>0) while(X.seg<HSEG-1 && X.dist>=X.R0*(X.seg+1)/HSEG){ X.seg++;
    const tg=nearest(b.p,HSEEK,b.hit); let turn=0;
    if(tg){ let d=Math.atan2(tg.p.z-b.p.z,tg.p.x-b.p.x)-Math.atan2(b.v.z,b.v.x); d=Math.atan2(Math.sin(d),Math.cos(d)); turn=Math.max(-HVEER,Math.min(HVEER,d*180/Math.PI)); }
    const side=turn?Math.sign(turn):(X.seg%2?1:-1), k=Math.max(1,Math.ceil(HSHED*B[0])), P0=b.p.clone(), V0=b.v.clone(), bb=bundles(k,b.bs);
    bb.forEach((n,i)=>soon(()=>mixKid(0,P0,rotY(V0,side*(70+(bb.length>1?40*i/(bb.length-1):0))),n,b)));
    const bf=b.mix.bud.reduce((a,v)=>a+v,0); mixShed(b,0,k); thrust(b,k/Math.max(1,bf)); b.v.copy(rotY(b.v,-turn)); }
  if(B[6]>0){ const q=b.life/b.max, G=Math.ceil(1/CDROP); if(X.nextQ===null) X.nextQ=(1+(Math.random()-.5)*.3)/(G+1);
    if(q>=X.nextQ){ X.drop++; X.nextQ=(X.drop+1+(Math.random()-.5)*.3)/(G+1); const k=X.drop>=G?B[6]:Math.min(B[6],Math.ceil(CDROP*(B[6]+X.drop))), P0=b.p.clone(), V0=b.v.clone(); let side=Math.random()<.5?1:-1;
      bundles(k,b.bs).forEach(n=>{ side=-side; const sd=side; soon(()=>mixKid(6,P0,clDir(V0,sd),n,b)); }); mixShed(b,6,k);
      /* 집속 몫: 떨굴 때마다 가속 */
      thrust(b,k/Math.max(1,k+b.mix.bud.reduce((a,v)=>a+v,0))); } }
}
/* PMULTI (12-31 04:46 디렉터: 관통탄은 한 번 치고 지나가면 끝 → 두꺼울수록 여러 번): 뚫고 지나가는 동안 gap 칸 나아갈 때마다 한 대 더. 운석이 클수록(지나는 길이 길수록) 연타 많음, 운석 하나에 최대 max */
const PMSTAT={n:0,kills:0,ticks:0}, PMQ=[];
/* 섞어쓰기 한 틱: 자탄 per 개까지 써서 때림. 자탄 다 쓰면 탄 끝 (true) */
const pLeft=b=>b.mix?b.mix.bud[2]:b.budget;
function pierceTick(b,m,per){ let s=0; while(s<per&&pLeft(b)>0&&!m.dead){ hitMeteor(m); if(b.mix) mixShed(b,2,1); else shed(b,1); s++; } PMSTAT.n+=s; PMSTAT.ticks++; if(m.dead) PMSTAT.kills++; if(s>0&&PMULTI.ring) hitRing(b,m);
  if(pLeft(b)<=0&&!b.dead&&(!b.mix||!b.mix.bud.some(v=>v>0))){ kill(b); return true; } return pLeft(b)<=0; }
/* 섞어쓰기 시작: 첫 틱 바로, 나머지는 지나가는 gap 칸마다 (모탄·복합 모탄의 관통 몫 공통) */
function pierceMix(b,m){ const k0=b.mix?(b.p2k=b.p2k||b.mix.bud[2]):(b.kn||b.budget), per=Math.max(1,Math.round(k0*PMULTI.perK));
  if(pierceTick(b,m,per)) return true;
  /* 12-31 12:12 디렉터: 틱 수는 운석 크기로 (10짜리 1번, 60짜리 6번) — 빗맞아도 크기만큼 다 때림. 나눠 때리는 간격만 지나가는 시간에 맞춤 */
  /* 12-31 12:21 디렉터: 그림(거리) 기준 확정 — 운석 안을 지나가는 길이(현) gap 칸마다 한 틱. 가운데 뚫으면 많이, 스치면 적게 (손맛). count 'size' 면 크기 ÷ sizeU 번 */
  const sp=b.v.length()||1; let n,st; if(PMULTI.count==='size'){ n=Math.min(PMULTI.max,Math.max(1,Math.round((m.size||10)/PMULTI.sizeU)))-1; st=Math.max(.02,(2*(m.r+b.hitR))/sp/(n+1)); }
  else { const ux=b.v.x/sp, uz=b.v.z/sp, dx=m.p.x-b.p.x, dz=m.p.z-b.p.z, perp=Math.abs(dx*uz-dz*ux), R=m.r+b.hitR, ch=2*Math.sqrt(Math.max(0,R*R-perp*perp)); n=Math.min(PMULTI.max,Math.floor(ch/PMULTI.gap)); st=PMULTI.gap/sp; }
  if(n>0&&!m.dead&&pLeft(b)>0) PMQ.push({b,m,n,st,at:SIMT+st,ow:typeof CUR!=='undefined'?CUR:null,tick:per}); return false; }
/* 자탄 수 관통: 쓴 자탄만큼 타격원을 지나가는 시간에 나눠 찍음 (피해는 바로) */
function pierceRings(b,m,n){ if(!PMULTI.ring) return; const sp=b.v.length()||1, st=Math.max(.02,(m.r*2)/sp/(n+1)); PMQ.push({b,m,n,st,at:SIMT+st,ow:null,ringOnly:true}); }
/* 들어갈 때 지나갈 길이(현) = 2√(r² − 중심에서 탄 길까지 거리²) 를 재서, gap 마다 한 대씩 지나가는 시간에 맞춰 나눠 때림 (탄이 빨라 프레임 사이에 통과해도 빠짐없이) */
function pierceQ(b,m){ const sp=b.v.length(); if(sp<=0||m.dead) return; const ux=b.v.x/sp, uz=b.v.z/sp, dx=m.p.x-b.p.x, dz=m.p.z-b.p.z, perp=Math.abs(dx*uz-dz*ux), R=m.r+b.hitR;
  const ch=2*Math.sqrt(Math.max(0,R*R-perp*perp)), n=Math.min(PMULTI.max,Math.floor(ch/PMULTI.gap)); if(n<1) return; const st=ch/sp/(n+1); PMQ.push({b,m,n,st,at:SIMT+st,ow:typeof CUR!=='undefined'?CUR:null}); }
function pierceQStep(){ for(let i=PMQ.length-1;i>=0;i--){ const q=PMQ[i]; if(q.m.dead&&!q.ringOnly){ PMQ.splice(i,1); continue; } if(SIMT+1e-6<q.at&&SIMT>=q.at-60) continue;
    if(q.tick){ if(q.b.dead||pLeft(q.b)<=0){ PMQ.splice(i,1); continue; } const ow=CUR; if(q.ow) CUR=q.ow; HITB=q.b; const end=pierceTick(q.b,q.m,q.tick); HITB=null; CUR=ow; if(end||--q.n<=0||q.m.dead) PMQ.splice(i,1); else q.at=SIMT+q.st; continue; }
    const ow=CUR; if(q.ow) CUR=q.ow; HITB=q.b; let k=q.ringOnly?0:PMULTI.dmg; while(k-->0&&!q.m.dead) hitMeteor(q.m); if(PMULTI.ring&&!q.b.dead) hitRing(q.b,q.m); else if(PMULTI.ring&&typeof hitRingAt==='function') hitRingAt(q.m.p.x,q.m.p.z,'hit',TYPES[2].c,1); HITB=null; CUR=ow; PMSTAT.n++;
    if(--q.n<=0) PMQ.splice(i,1); else q.at=SIMT+q.st; } if(PMQ.length>400) PMQ.splice(0,PMQ.length-400); }
function onHit(b,m){
  /* 팔각 자성체 띠 자탄: 들이박으면 부스터 탄을 써서 펑 터짐 */
  if(b.mag) kidBoom(b.p,b.n0);
  hitMeteor(m);
  /* 밀어내기: 모탄이 맞힌 운석을 날아온 방향으로 밂. 빠를수록(가속 배율)·탄이 클수록 세게, 운석이 무거울수록(크기 × meteorMass(), 난이도 반영) 덜 밀림 */
  if(!b.kid&&KNOCK>0&&m.kick&&!m.dead){ const sp=Math.hypot(b.v.x,b.v.z)||1, f=KNOCK*spdR(b)*Math.cbrt(Math.max(1,b.g||1))/((m.mass?1.76:Math.max(.5,m.r))*meteorMass(m))   /* MON-002: 종류별 질량이 있으면 보통 운석 반지름(1.76) × 질량 배수로 나눔 (크기 대신 질량으로 밀림) */; m.kick.x+=b.v.x/sp*f; m.kick.z+=b.v.z/sp*f; m.kickBy=b.owner; }
  if(!b.kid&&SPD_DMG>0){ const x=(spdR(b)-1)*SPD_DMG; let e=Math.floor(x)+(Math.random()<x%1?1:0); while(e-->0&&!m.dead) hitMeteor(m); }   /* 가속 붙은 만큼 더 세게 (빠를수록 추가 타격) */
  if(b.kid&&KID_FRESH>0){ const fr=Math.max(0,1-(SIMT-(b.t0??SIMT))/KID_FRESH)*KID_FRESHK; let e=Math.round((b.n||1)*fr); while(e-->0&&!m.dead) hitMeteor(m); }   /* 자탄은 갓 태어났을 때 제일 셈: 나오자마자 맞으면 2배, KID_FRESH 초에 걸쳐 1배로 (근거리 한 방) */
  /* 산탄 자탄 몰아치기 밀어내기 (디렉터 12-24): 산탄 자탄은 말에서 바로 쏟아져 나와 셈 → 한 운석에 win 초 안에 산탄 자탄이 n 발 이상 맞으면, 날아온 평균 방향으로 밂 (모탄 밀어내기와 같은 무게 나눗셈). 다른 탄 자탄은 안 밂 */
  if(b.kid&&b.t===5&&KIDPUSH.on&&m.kick&&!m.dead){ if(SIMT-(m.kpT??-9)>KIDPUSH.win){ m.kpN=0; m.kpX=0; m.kpZ=0; } m.kpT=SIMT; const w=b.n||1, sp=Math.hypot(b.v.x,b.v.z)||1; m.kpN+=w; m.kpX+=b.v.x/sp*w; m.kpZ+=b.v.z/sp*w;
    if(m.kpN>=KIDPUSH.n){ const L=Math.hypot(m.kpX,m.kpZ)||1, f=KIDPUSH.sp*Math.min(KIDPUSH.cap,m.kpN/KIDPUSH.n)/((m.mass?1.76:Math.max(.5,m.r))*meteorMass(m)); m.kick.x+=m.kpX/L*f; m.kick.z+=m.kpZ/L*f; m.kickBy=b.owner; m.kpN=0; m.kpX=0; m.kpZ=0; KIDPUSH.fired++; } }
  if(b.kid){ let n=(b.n||1)-1; while(n>0 && !m.dead){ hitMeteor(m); n--; }   // 묶음: 처음 맞은 운석에 몰아서 때림
    if(n>0){ b.n=n; b.ks=Math.cbrt(n); b.hitR=.45*b.ks; if(b.o) b.o.scale.setScalar(b.ks); return false; }  // 운석이 먼저 부서지면 남은 묶음은 계속 날아감
    b.n=1;
    if(KID2&&(b.t===7||b.t===3)){ if(b.t===7) kidBoom(b.p,b.n0); else kidSuck(b.p,b.n0); if(b.boom&&b.t!==7) kidBoom(b.p,b.n0); if(b.suck&&b.t!==3) kidSuck(b.p,b.n0); b.used=true; kill(b); return true; }
    // 물려받은 폭발·흡입: 더 뚫거나 튈 게 없는 마지막 명중 때
    if((b.boom||b.suck) && b.kp<=0 && b.kb<=0){ if(b.boom) kidBoom(b.p,b.n0); if(b.suck) kidSuck(b.p,b.n0); b.used=true; }
    if(b.kp>0){ b.kp--; return false; }
    if(b.kb>0){ b.kb--; const n=nearest(b.p,24,b.hit); if(n){ b.v.set(n.p.x-b.p.x,0,n.p.z-b.p.z).normalize().multiplyScalar(b.s); b.life=0; b.max=.9; return true; } }
    kill(b); return true; }
  if(b.mix) return mixHit(b,m);
  if(b.t===3||b.t===7){ b.stuck=m; b.v.set(0,0,0); return true; }          // 도착 전 명중: 최대 사거리 도달 시간까지 붙어서 대기 후 터짐
  // 관통: 자탄이 남아 있으면 계속 뚫음. 확률 발동 시 남은 자탄의 SHED만큼 떨구고 자탄 사거리만큼 더 나아감. 자탄 1개(모탄만) 남으면 다음 명중에서 끝
  if(b.t===2&&PMULTI.on&&PMULTI.mode==='mix'){   /* 12-31 05:04 디렉터: 섞어쓰기 — 운석 안을 지나가는 gap 칸마다 한 틱, 틱마다 자탄 per 개 씀 (자탄 하나 = 한 대). 두꺼울수록 틱 많음, 깨지면 그만, 자탄 다 쓰면 끝, 남은 건 계속 전진 */
    if(b.budget<=0){ kill(b); return true; } return pierceMix(b,m); }
  if(b.t===2&&PMULTI.on&&PMULTI.mode==='kids'){   /* 12-31 04:57 디렉터: 관통 = 자탄 수로 — 자탄 하나 = 한 대, 운석이 깨질 때까지 자탄을 써서 없애고 남은 자탄만 갖고 계속 나아감. 다 쓰면 거기서 끝 */
    let s=0; while(b.budget>0&&!m.dead){ hitMeteor(m); shed(b,1); s++; } PMSTAT.n+=s; PMSTAT.kills+=m.dead?1:0; if(s>0) pierceRings(b,m,Math.min(PMULTI.rings,s));
    if(b.budget<=0){ kill(b); return true; } return false; }
  if(b.t===2){ if(b.budget<=0){ kill(b); return true; }
    if(trig(b)){ const k=Math.max(1,Math.ceil(SHED*b.budget)); bundles(k,b.bs).forEach((n,i)=>spawnBullet(2,b.p,rotY(b.v,(i%2?1:-1)*(2+2*(i>>1))),{kid:true,n,sp:Math.max(8,b.s*.8),life:.8,kp:KID2?1:0})); shed(b,k); /* 관통 자탄: 모탄 뒤를 따라감 */ b.max+=12.8/b.s; }
    return false; }
  if(b.t===1){ // 도탄: 튕길 때마다 자탄 1발씩 다른 운석으로. 더 튕길 곳이 없으면 남은 자탄 토해냄
    // 자탄이 남아 있으면 탐색 범위 안 다음 운석으로 튕김. 확률 발동 시 남은 자탄의 SHED만큼 떨구고 자탄 사거리만큼 더 날아감
    if(b.budget<=0){ kill(b); return true; }
    // 도탄: 발동했을 때만 튐. 발동 안 하면 그 자리에서 끝나며 남은 자탄을 뿜음 → 뭉친 도탄일수록 길게 튐
    const n=nearest(b.p,b.seek,b.hit); let ext=0;
    if(!trig(b)){ spit(b,b.budget,false); kill(b); return true; }
    { const k=Math.max(1,Math.ceil(SHED*b.budget)); const base=n?new THREE.Vector3(n.p.x-b.p.x,0,n.p.z-b.p.z):b.v.clone().negate();
      const bb=bundles(k,b.bs); bb.forEach((n,i)=>{ const kid=spawnBullet(1,b.p,rotY(base,(i-(bb.length-1)/2)*4),{kid:true,n,sp:Math.max(8,b.s*.8),life:.9,kb:KID2?1:0}); if(kid) kid.hit.add(m); }); shed(b,k); /* 도탄 자탄: 모탄이 가는 운석으로 따라감 */ ext=13.5/b.s; }
    if(n){ b.v.set(n.p.x-b.p.x,0,n.p.z-b.p.z).normalize().multiplyScalar(b.s); b.max+=ext; return true; }
    spit(b,b.budget,false); kill(b); return true; }
  if(b.t===4){ shards(b); kill(b); return true; }                          // 파편: 명중할 때 자탄
  /* 집속 직사: 남은 자탄(직사 몫)을 맞힌 운석에 바로 박음 (자탄 하나 = 한 대). 운석이 먼저 부서지면 남은 건 흩뿌림 */
  if(b.t===6){ if(CLUSTER.direct){ while(b.budget>0 && !m.dead){ hitMeteor(m); b.budget--; } } if(b.budget>0) burst(b.p,TYPES[6].c,14,1.1); spit(b,b.budget,false); }           // 집속: 부딪히면 남은 자탄 토해냄 (콰아앙)
  if(b.t===0) spit(b,b.budget,false);           // 유도: 부딪히면 남은 자탄 토해냄
  kill(b); return true;
}

