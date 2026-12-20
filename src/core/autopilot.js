// 내 말 자동조종 (혼자 막기 '특성 포함'): 사람 대신 목표원·부스터를 움직이고, 레벨업 카드도 전략(BOT_MODES)대로 고름
// 특성(검·방망이·보호막·터렛·분신·호위탄·끌고 오기)은 내 말 기준 코드라 그대로 다 돎. 숫자는 balance.js 의 AUTOCFG
const AUTO={on:false,mode:0,hold:0};
function autoStep(dt){
  if(!AUTO.on||!GAME.on||GAME.over) return;
  /* 카드: 나온 3장 중 전략대로 */
  if(GAME.offer && GAME.picks>0){ const g=botChoose(sel,GAME.gains,AUTO.mode,GAME.offer,GAMECFG.attMax); gameTake(g.id,g.mode,g.slot); }
  /* 목표: 지구에 가장 가까운 운석 (조준원을 그 운석이 갈 자리에) */
  let best=null, bd=1e9;
  for(const m of M){ if(m.dead||(m.bladeOnly&&!cycleStrike())) continue; const r=Math.hypot(m.p.x,m.p.z)-m.r*.5;   /* 운석탄은 근접 무기 캐릭터만 쫓음 */ if(r<bd){ bd=r; best=m; } }
  touching=true; relT=0;
  if(best){ const L=lead(best); TGT=TGT||new THREE.Vector3(); TGT.set(L.x,1.2,L.z); }
  else { TGT=TGT||new THREE.Vector3(); TGT.set(PL.x,1.2,PL.z); }
  /* 부스터: 멀거나, 탄통이 바닥이거나 (부스터 = 탄 빨리 참), 부스터 탄 게이지가 낮을 때 (특성 다시 채움). 한 번 켜면 hold 초는 유지 */
  const tk=tankOf(player), fill=tk.p/Math.max(1e-6,tankMax(player)), far=best?Math.hypot(best.p.x-PL.x,best.p.z-PL.z):0;
  const available=cycleStrike()?(BT.p>1e-9||fuel>AUTOCFG.fuel):fuel>AUTOCFG.fuel&&!exhausted;
  const want=available && (far>AUTOCFG.far || fill<AUTOCFG.lowAmmo || btFill()<AUTOCFG.lowBT);
  AUTO.hold=Math.max(0,AUTO.hold-dt);
  if(want && !boostKey){ boostKey=true; AUTO.hold=AUTOCFG.hold; }
  else if(boostKey && AUTO.hold<=0 && (!want || (cycleStrike()?(!BOOST4.active&&BOOST4.source!=='none'):fuel<=0||exhausted))) boostKey=false;
}
