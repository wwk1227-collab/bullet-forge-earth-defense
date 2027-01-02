// 수치 표: 엑셀(지구방어대_탄_밸런스표.xlsx)과 같은 순서
// 탄 순서는 항상 유도·도탄·관통·나선·파편·산탄·집속·폭발 (오각·원·세모·수리검·별·네모·팔각·육각)
// 배치 규칙은 AGENTS.md. 숫자는 여기서만 바꾸고, 엑셀도 같이 고친다.

// ── 시트 「탄스펙」 ──
// 탄 = 지름 10 구슬(자탄)이 N개 뭉친 덩어리. 부피 N으로 성능, 지름 10×∛N으로 크기와 판정
const TYPES = [   /* 12-29 23:37 디렉터 확정 "명백하게 이게 우리 공속": 아라.3 여울.3 시아.6 하늬.9 윤슬.45 유노.6 태을.9 우리.75 (한 박 .6초, ¼박 단위). 예전값 .15 .2 .4 .6 .3 .45 .6 .45 */   /* 12-30 08:59 디렉터: 기본 사거리 낮춤 — 확정 공속의 √k 사거리 보정 때문에 아라가 처음부터 상한 55(화면 밖)였음 → 공속 바꾸기 전 실제 사거리와 같아지게 rg = 예전 실사거리 ÷ √k × .8 (디렉터: 모탄·자탄 둘 다 길다) (예전 rg 46 42 38 30 28 20 26 24) */
  {n:'오각 유도', c:'#B9A4F7', sp:16, rg:26, cd:0.3},   /* 12-25 디렉터: 발사 간격을 박자(한 박 .6초) 칸에 반올림, 바뀐 만큼 자탄 수 보정 (CD0) */
  {n:'원 도탄',   c:'#8FD3F5', sp:15, rg:27.5, cd:0.3},
  {n:'세모 관통', c:'#E6EAF5', sp:18, rg:25, cd:0.6},   /* 17:33~17:36 디렉터: 시아 묵직하게 (대포), 순위 윤슬 .3 < 시아 .4 < 유노 .45 < 하늬·태을·우리 .6 (한 박) */
  {n:'수리검 나선',c:'#F3A6CB', sp:11, rg:19.5, cd:0.9},   /* 12-29 13:41 디렉터: 1.2초는 대포 같아 어색 → 예전 .6(한 박)으로 되돌림. 이력: 19:49 .45→.6, 12-29 03:20 1.0, 03:26 1.2 */
  {n:'별 파편',   c:'#F7D774', sp:12, rg:18.5, cd:0.45},
  {n:'네모 산탄', c:'#F7A56A', sp:14, rg:14, cd:0.6},
  {n:'팔각 집속', c:'#7FDCCB', sp:11, rg:17, cd:0.9},
  {n:'육각 폭발', c:'#F28B82', sp:10, rg:15, cd:0.75}   /* 19:49 디렉터: 우리 작게 자주 (폭발 ×.87) */
];
const CD0=[.16,.2,.26,.34,.38,.42,.5,.6];
const RATEK=t=>TYPES[t].cd/CD0[t], RATER=t=>Math.sqrt(RATEK(t));
/* RATE-002 (12-29 디렉터·GPT 제안, 시험): 공속 추천안 — 한 박 .6초 기준 .15초(¼박) 단위. 🔥 '공속 추천안'으로 켜고 끔, 공식값(TYPES.cd)은 base로 보관 */
const RATEPRESET={ old:[.15,.2,.4,.6,.3,.45,.6,.45] }; let RATECUR='base'; const RATEBASE=TYPES.map(t=>t.cd);   /* 12-29 23:37: 추천안이 공식값이 됨 → 🔥에서는 예전값 비교용 */
function ratePreset(name){ if(name===RATECUR) return; const v=name==='old'?RATEPRESET.old:RATEBASE; TYPES.forEach((t,i)=>t.cd=v[i]); RATECUR=name; }   /* 18:40 디렉터: 공속 늦춘 비율 k → 한 발 자탄·탄 값 × k, 사거리·터지는 범위(하늬 회오리·우리 폭발) × √k (탄속은 그대로) */   /* 바꾸기 전 발사 간격: 모탄 자탄 수 × (새 간격 ÷ 예전 간격), 한 발 탄 값도 같은 비율 (growth.js cost) → 초당 자탄 수·초당 탄 소모 그대로 */
// 시작 크기(구슬): 자동 밸런스(크기 먼저) 결과
const BASE_V=[10,12,3,15,12,18,12,3];   /* 원(탱탱볼)은 별처럼 자탄 많이 시작: 빗나가도 튕겨서 한 대 더 맞힐 수 있으니 */
// 효율: 높을수록 한 발에 구슬이 덜 듦 (자동 밸런스 결과, 펌프 3 · 펌프 바닥 5 기준)
const EFF=[1.38,.87,.67,1.53,1.32,1.68,1.71,.68];
// 성향: 0 = 작고 빠르게, 1 = 크고 느리게
const PER=[.7,.4,.8,.6,.5,.6,.9,.8];
// 뭉침 지수: 대표 능력 배수 = 구슬 수 ^ 지수
// (유도 선회력 · 도탄 탐색 범위 · 관통 탄속 · 나선 끌어당김 · 파편 비거리 · 산탄 집탄 · 집속 지뢰 · 폭발 넉백)
const CL_E=[.3,.3,.3,.3,.3,.3,.3,.3];
// 조준원(정지 사격) 반경 (원작 월드 단위). 원작은 탄마다 달랐는데 (42,36,22,80,45,75,50,78) 사거리 짧은 탄이 너무 넓어서 모두 45로 통일
const AIM_O=[45,45,45,45,45,45,45,45];
// 이동 속도 · 가속 · 선회 (원작 1~10)
// 원(탱탱볼)은 선회력이 제일 좋음 (t 11)
const MOT=[{s:4,a:7,t:6},{s:5,a:5,t:11},{s:10,a:1,t:1},{s:8,a:3,t:3},{s:9,a:2,t:2},{s:1,a:10,t:10},{s:4,a:9,t:9},{s:3,a:8,t:8}];

// ── 시트 「공통규칙」 ──
// 주입 1회 증가량 GAIN · 기본 펌프 TK_R · 사거리 증가 지수 RG_EXP
let SHARE='eq', GAIN=1, RG_EXP=.5, RLM='tank', TK_R=3, TK_E=1;
// 성장 모델 v2 · 기본 탄통 CAPS(초) · 부착 1개당 탄통 CAPA(초)
let MODEL='v2', MAINFR=1, CAPS=2, CAPA=.5, BENCH=null;
// 펌프 바닥: 펌프 = 기본 펌프 × (바닥 + 주입·부착 횟수). 1렙(주입 0)에도 이만큼은 쏠 수 있게
let PUMP0=5;
// 최대 사거리 · 탄 버리는 거리 · 여유 탄통 · 산탄 기본 퍼짐 · 집속 한 번에 떨굼 · 자탄 흩어짐 · 자탄 묶음
// 집속 지뢰 달려듦 · 자탄 능력 한 번 · 구슬당 발동 확률 · 발동 방식 · 관통·도탄 떨굼 · 유도 떨굼 · 유도 구간 · 유도 꺾는 각
// 집속: 날아가며 뿌리는 자탄 비율 (나머지는 맞힌 곳에 직사). 1 = 예전처럼 거의 다 뿌림
// direct: 맞으면 남은 자탄을 그 운석에 바로 박음 · endSpit: 안 맞고 사거리 끝이면 남은 자탄을 흩뿌림
// 집속 지뢰 달려듦 (MINESEEK): 반경 R×뭉침배수 안에 운석이 오면 앞질러 겨눠 sp 속도로 한 번만 직선 (life 초 뒤 끝)
const MINEDASH={ R:8, sp:18, life:1 };
const CLUSTER={ drop:.5, direct:true, endSpit:true };
let RG_CAP=999, OFF_R=125,   /* 12-30 19:15 디렉터: 사거리 상한 풀어보기 (42 → 999 = 사실상 없음, 주입 제곱근·기본 사거리 낮춘 건 그대로) */
    THR=.5, SG_W=150, CDROP=.15, KJIT=.3, GROUP=.25, SG_PEL=10, MINESEEK=true, KID2=true;
let PROB=.1, TRIG='gauge', SHED=.5, HSHED=.3, HSEG=3, HVEER=40;
// 복합탄 자탄 형질 물려받기: 'all' = 섞인 종류 형질을 전부 · 'share' = 그 종류 주입 비율만큼의 확률로 · 'off'
let INHERIT='share';
// 복합 모탄이 받는 움직임: 유도 몫 = 자탄 낼 때마다 이 거리 안 운석 쪽으로 최대 HVEER° 꺾음
// 집속 몫 = 떨굴 때마다 다른 탄처럼 가속 (THRUST). 갈수록 빨라져 끝에서 팍
// 파편 몫 = 맞은 운석이 파편화: 파편 주입 1번당 FRAG_PER번, 운석이 FRAG_STEP 움직일 때마다 −10씩 떨어져 나감
let HSEEK=30, FRAG_PER=2, FRAG_STEP=2;
// 산탄 펠릿: 폭발 에너지로 팍 나갔다가 빨리 멈추며 사라짐. 탄속 SG_SP, 감속 SG_DRAG, 수명 SG_LIFE (사거리 ≈ 예전 16×1.3)
// 펠릿 나가는 시간 흩어짐은 산탄만 SG_JIT 초 (다른 탄은 KJIT)
let SG_SP=40, SG_DRAG=1.2, SG_LIFE=.8, SG_JIT=.03;   /* 퐉 하고 한 번에 터지게 (예전 .15 는 줄줄 나가 화염방사기 같았음) */
/* 산탄 주입 맛: 주입할수록 탄각이 벌어지고(w0 × 배수^e, 최대 max°) 알이 풀려 늘어남 (pel0 + pelPer×(배수−1), 최대 pelMax 알 = 주입마다 +2알). 배수 = 산탄 부피 ÷ 기본 부피. 총 피해량은 같음 */
const SGW={ on:true, w0:62, e:.45, max:160, pel0:10, pelPer:8, pelMax:30 };
// 폭발·중력장: 25회 주입했을 때 이 크기, 그 아래는 제곱근으로 줄어듦
// ── 모탄 움직임 (core/parent.js) ──
// 탄속 = 기본 탄속 × 크기배수^SP_EXP (거거익모탄: 클수록 빠름. 0이면 예전처럼 고정)
// 중간 분리: 순수 도탄·관통·나선·파편·폭발은 비행 MID_AT 지점에서 남은 자탄의 MID_SHED 를 앞으로 내보냄
// 가속: 자탄을 비율 f 만큼 내보내면 속도 +THRUST×f, THR_T 초에 걸쳐 원래대로 (유도 구간 분리도 같음)
// 밀어내기: 폭발 모탄은 비행 중 반경 (터질 때 반경 × FLY_R) 앞쪽 운석을 FLY_PUSH 로 밀고 감 (그림 없음). FLY_PULL 은 지금 안 씀
// 나선 소용돌이 (원작 방식): 조준점에 도착하면 VORT_DUR 초 동안 돌며 끌어오고, VORT_TICKS 번 나눠 범위 안 운석을 때림 (자탄 몫을 나눠 씀). 남은 몫은 마지막에 흩뿌림
// 집속 뿌리는 모양 CLSHAPE: 'side' 옆 55~110° 들쭉날쭉(지붕 모양) · 'line' 정확히 90° (두 줄 ㅣㅣ) · 'sweep' 앞쪽 V (원작처럼 앞으로 퍼짐)
// 수리검+폭파 연계: 소용돌이는 한 점으로 모으지 않고 범위 안 운석을 VORT_SLOW 배속으로 느리게 + VORT_PULL 로 살살 끌어옴. 범위(R25_GRAV 9)는 폭파(R25_BOOM 7)보다 살짝 넓음
let KNOCK=4, METMASS=1.7;   /* 기본 운석 질량: 기존의 170%. 난이도 배율은 GAMECFG.diff */
/* KIDPUSH (디렉터 12-24): 산탄 자탄만 (말에서 바로 나와 셈). 몰아치기 밀어내기 — 한 운석에 win 초 안에 자탄 n 발(묶음 수 합) 이상이면 sp × min(cap, 맞은 수÷n) ÷ (반지름 × 운석 질량) 만큼 날아온 방향으로 밂. fired = 발동 수 (측정용) */
const KIDPUSH={ on:true, n:2, win:.5, sp:12, cap:3, fired:0 };
let SPD_TRIG=1, SPD_DMG=1.5, KID_FRESH=.4, KID_FRESHK=1;   /* 자탄: 태어난 지 KID_FRESH 초 안에 맞으면 추가 타격 (처음 +100% → 0) */   /* 가속 배율 r(=지금 속도/처음 기본 탄속): 관통·튕김 확률 × r^SPD_TRIG, 명중 때 추가 타격 (r-1)×SPD_DMG 회 */
let VORT_DUR=1.6, VORT_REFSP=14, VORT_SPEXP=.8, VORT_TICKS=4, VORT_SLOW=.35, VORT_PULL=1.6, CLSHAPE='side';
// 단계 떨굼 (퍼퍼펑~ 콰아앙): 모탄이 사거리 at 지점마다 처음 자탄의 frac 만큼 떨굼 (10·20·30%, 간격 점점 넓게), 남은 40% 는 맞으면 그 자리, 안 맞으면 사거리 끝에서 한 번에 터짐
// 사거리는 처음 정한 거리로 고정 (떨굴 때 가속이 붙어도 늘지 않고, 작아져도 줄지 않음). on=false 면 예전 방식 (집속 7번 고르게 · 나머지 절반 지점 30%)
// types: 단계 떨굼을 쓰는 탄 (테스트에서 손해 없던 원·나선·별·집속). 세모(관통)·폭발은 미리 떨구면 관통력·폭발력이 빠져서 예전 방식 (절반 지점 30%)
// 집속(6)은 뺌: 단계 떨굼이면 가속이 붙어 자탄이 너무 넓게 흩어지고 타격감·터렛 먹이가 줄어서, 예전처럼 고르게 떨굼
const STAGE={ on:true, at:[.15,.35,.6], frac:[.1,.2,.3], types:[1,3,4] };
let SP_EXP=.5, MID_AT=.5, MID_SHED=.3, THRUST=1, THR_T=.7, FLY_R=.6, FLY_PULL=4, FLY_PUSH=1.2;
const R25_BOOM=7, R25_GRAV=9, DUR25_GRAV=1.4, RANGE_EXP=.5;
// 예전 v1 모델·'탄 1발씩' 장전에서만 쓰는 값: ammo(장탄 = 24 ÷ 부피) · rl(1발 장전)
// 발사 간격은 TYPES.cd 하나만 씀 (패널에서 바꾸면 TYPES.cd가 바뀜)
const START=TYPES.map((T,i)=>{ const V=BASE_V[i], am=Math.max(1,Math.floor(24/V));
  return {ammo:am, rl:Math.round(50*Math.pow(V/5,.35)*Math.pow(4/am,.15))/100}; });

// ── 시트 「조작법」 (원작 코드 값, 속도는 원작의 unit배) ──
const CTRL={
  unit:.1,                      // 원작 속도 → 시안 속도 배율
  speedBase:105, speedPer:8,    // 최고 이동 속도 = (105 + 이동속도×8) × unit
  accelBase:300, accelPer:38,   // 가속 = (300 + 가속×38) × unit
  decel:69,                     // 감속 (공통)
  spin:false, spinRate:9, spinAcc:10, spinBack:4.2, spinBackK:9, spinKeep:1.75, spinBackMin:3, wheel:true, wheelAim:false, wheelWorld:true, wheelSteer:false, steerK:1.8, steerMax:1.6, strafeBoost:1.6, inheritK:.5,   /* 탄 가속: 탄속 × (1 + 0.5 × 속도스탯/10 × 달리는빠르기/최고속 × 앞방향) */
  rollMax:80, rollK:.35, rollSmooth:8, rollLift:.4,   /* 선회 기울기 (디렉터 12-23): 최대 80° (디렉터: 35° → 70° → 12-24 80°. 바닥을 내려서 안 파고듦), rollK 도는 빠르기(rad/초)×속도비 → 기울기 비율, rollSmooth 따라가는 빠르기, rollLift 기울 때 들어 올림 (×|sin 기울기|, 네모가 35°에서 바닥을 파고들어서) */
  backRegen:2.5,   /* 디렉터 12-23: ▼ 사격 모드 동안 부스터 게이지 회복 배수 (▼ 부스터는 뺌) */
  sideBoost:true,   /* MOV-002 (디렉터 2026-12-22, 12-23 ▼ 뺌): ◀▶ 옆걸음 때 언제나 부스터 (연료 씀). 효과는 재장전(탄통 빨리 참)+이동 속도만, 사격 버프·부스터 탄통·특수기는 ▲ 부스터만 */
  backRev:true, backFar:220, backNear:80, backMax:.85,   /* 레버 아래 = 후진: 줄(말~목표원)이 화면 backFar px 보다 길면 정지, 짧아질수록 세게 후진 (backNear 이하면 최대 = 일반 속도×backMax) */
  wheelGo:false, goBack:.85, wheelK:1, wheelMove:false, wheelDead:14, wheelPull:26, wheelSp:9, wheelSide:1, wheelBackK:7, wheelBackMin:4,   // wheel: 레버 양옆 손잡이 = 스티어링 휠 (잡고 돌린 만큼 말도 돎, 놓으면 휠·말 정면 복귀)
    // spinBack: 한 번 누르고 이만큼(라디안, 약 240°) 넘게 돌리면 회전 사격으로 보고 놓을 때 정면으로 되돌림 (spinBackK 빠르기)   // 레버 좌우 = 제자리 회전 (rad/초, 붙는 빠르기). false 면 예전 옆걸음
  turnBase:7.2, turnPer:.42,    // 선회(rad/초) = 7.2 + 선회×0.42 (예전 4 + ×0.65: 세모·별처럼 선회 낮은 말이 너무 둔했음, 레이싱 게임이 아니니 바닥을 올림. 원은 거의 그대로)
  boostMax:2, boostSpan:.5,     // 부스터 배율 = 2 − (이동속도−1)/9 × 0.5
  boostDrain:.42, boostRegen:.36,
  stopPx:64,                    // 목표원 중심에서 이 화면 거리 안이면 멈춤
  back:.6,                      // 뒤로 가기 = 최고 속도 × 0.6
  linger:2.5,                   // 손 뗀 뒤 목표원이 남는 시간(초)
  gripMin:63, gripMax:90, gripW:.18,   // 큰 원 반경(px) = 화면 폭×0.18, 63~90 (예전 ×0.3, 96~140: 화면 반을 가리고 그 안에선 최고속이 안 났음)
  offMin:110, offK:.27, offUp:70,   // 손가락(지문 표시)에서 목표원까지 거리(px). offUp: 그만큼 더 위로 (12-29 09:00 디렉터: 손가락이 게이지 가림)
  leadIter:4,                   // 조준 보정 반복 횟수
  minR:9, maxR:78,              // 말이 다닐 수 있는 거리 (지구 중심에서)
  // 지구 돌아가기: 목표가 지구 뒤면 (minR + earthPad) 원에 접선으로 붙어 미끄러지듯 돌아감
  // 부스터 돌진: 부스터 중 목표원과 이 배수×멈춤거리 안이면 되돌아서지 않고 앞으로 계속 감
  earthPad:1.5, boostThru:1.5, turnSmooth:12,   // turnSmooth: 남은 각도 × 이 값 /초로 돎 (클수록 날카롭게, 선회력이 상한)
  // 사격 모드(▼) 거리 두기: 쏘는 운석이 사거리 × keep 보다 가까우면 물러남
  // 물러나는 속도 = 최고 속도 × keepSpd (주차하듯 천천히). 남은 거리가 keepEase 보다 적으면 더 느리게 (최소 30%)
  keep:.8, keepSpd:.25, keepEase:5,
  camLookCap:53, camLookRange:.75, camLookDist:.7, camFollow:3.8, camFast:10
};

// ── 운석 ──
/* MON-002 (2026-12-20): size = 예전 크기(경험치 size÷10 · 지구 피해 size÷10×2 그대로 쓰는 값, 캐릭터 성장 안 바뀌게), R = 보이는·맞는 크기(반지름 0.5+R×0.042),
   hp = 레벨당 체력(한 번 맞을 때 −1), sp = 속도, mass = 밀림 질량 배수(보통 1, 밀어내기는 보통 반지름 1.76 기준으로 이 배수만큼 덜 밀림), th = 껍질(2면 반쯤 깎이면 껍질 깨짐)
   기획안(가장 큰 일반=100, 일반 속도·질량=1)을 R은 ÷2, 체력은 일반 3 기준 ×1.5(디렉터), 혜성 속도는 9.5 유지(디렉터)로 옮김. heavy = 새 고속 중량 운석 */
const KINDS={comet:{size:10,R:15,hp:1.5,th:1,sp:9.5,mass:.3}, normal:{size:30,R:30,hp:3,th:1,sp:3.1,mass:1}, large:{size:50,R:50,hp:12,th:2,sp:1.86,mass:3},
  heavy:{size:40,R:40,hp:7.5,th:2,sp:6.2,mass:2.5}};
/* 예전 값 보존 (비교·롤백): MON-002 이전 KINDS·METX 크기·체력·속도 */
const METOLD={ KINDS:{comet:{size:10,th:1,sp:9.5}, normal:{size:30,th:1,sp:3.1}, large:{size:50,th:2,sp:1.9}}, mix:[.25,.5,.25,0],
  METX:{unlock:{drill:2,tango:2,spiral:6,spike:8}, chance:.22, drill:{size:30,th:1.4,sp:4.6}, tango:{hp:60,scale:[1.8,3.2]}, spiral:{size:30,th:1,sp:2.3,sep:1.5}, spike:{size:40,th:1,sp:2.1}} };
/* 시간대별 기본 운석 구성 (MON-002 §6): [끝 초, 혜성, 보통, 큰 것, 고속 중량] 비중. 갈수록 소형↓ 대형·고속 중량↑ */
const KMIX=[[60,.35,.56,.09,0],[120,.3,.53,.12,.05],[180,.2,.51,.17,.12],[240,.15,.48,.19,.18],[300,.1,.44,.21,.25]];   /* MON-003: 일반 큰 운석 비중 ×0.6 (빠진 만큼 보통으로) */
/* 난이도별 운석 체력·속도 배수 (MON-002 §7, 검증방이 정할 값. 지금은 모두 1 = 변화 없음). 운석 수·질량 배수는 예전대로 GAMECFG.diff */
const DIFFX={ easy:{hp:1,sp:1,edmg:1}, normal:{hp:1,sp:1,edmg:1}, hard:{hp:1,sp:1,edmg:1} };   /* DIF-001: 지구 피해 배수 edmg 칸 추가 (기본 1 = 변화 없음). 난이도별 값은 분석 뒤 정함 */
// 달 (ui/moon.js, 장식): 지구 중심에서 orbit 거리를 period 초에 한 바퀴, 높이 y (말 1.2 보다 살짝 위), 반지름 r, 궤도 기울기 tilt
const MOON={ orbit:10.5, y:3.2, r:.95, period:40, tilt:.06, color:'#e6e0d2', glow:.05 };
// 운석 밝기: 스스로 빛나는 정도 glow (색 glowC). 카이퍼 벨트 조각보다 운석이 밝아 눈에 띄게
const METLOOK={ glow:.06, glowC:'#d9cfe6', same:true };   /* same: 특수운석도 보통 운석 재질 (false면 예전 각진 재질) */
// 카이퍼 벨트 (ui/kuiper.js, 장식): 말 활동 반경(maxR 78) 바깥 r0~r1 에 조각 count 개 (groups 무리로 나눠 각자 돎).
// 크기 sMin~sMax (sPow 클수록 작은 게 많음), 높이 y0 + 0~yJit. 초당 spin 라디안 (무리마다 spinVar 씩 다름). 옅은 먼지 띠 dust·dustOp
const KUIPER={ r0:84, r1:122, count:1500, groups:3, sMin:.12, sMax:1.0, sPow:2.6, y0:.2, yJit:2.2,
  spin:.012, spinVar:.25, colors:['#2b3346','#262d3e','#33303f','#2a2736','#363e56'], dust:'#7f95bf', dustOp:.06,
  // 안쪽 흩뿌림: r0~r1 에 count 개, 작고(sMin~sMax) 흐리게(op), 바깥으로 갈수록 촘촘 (pow 작을수록 바깥에 몰림)
  inner:{ r0:50, r1:86, count:700, sMin:.08, sMax:.5, op:.6, pow:.45 } };
const SPAWN={
  dirs:8, jitter:20,                       // 8방향 ± 20°
  nearR:[30,45], midR:[55,75], farR:[90,105],
  nearStart:.16, nearGrow:.2, mid:.3,      // 근거리 비율 16% → 36%, 중거리 30%
  round:300,                               // 한 판(초)
  stun:.8, avoid:7.5,                      // 근거리: 멈춰 있는 시간, 말과 떨어질 거리
  wobble:.2, wobbleSpd:2,                  // 좌우 흔들림
  countStart:16, countGrow:24,             // 평소 운석 수 16 → 40
  levelEvery:60, levelMax:5,               // 평소 운석 레벨: 1분마다 1씩 (1 → 5)
  removeR:118,                             // 이보다 멀리 밀려나면 지우고 새로 뿌림
  benchR:[48,54], benchRemove:75           // 자동 밸런스 측정용 예전 맵
};

// ── 게임 (한 판) ──
// 만렙: 인원과 상관없이 25 고정 (둘레 24칸 + 가운데 내 말 = 25). 빌드판·음악 프리셋 크기가 같아지게. (예전: 1명 25 … 8명 11)
// 경험치: 운석을 부수면 크기÷10 (혜성 1 · 보통 3 · 큰 것 5). 다음 레벨까지 = xpBase + xpGrow × 지금 레벨 (처음엔 빨리, 뒤로 갈수록 천천히)
// 난이도 diff: 운석 수와 질량 배수 (쉬움 0.8 · 보통 1 · 어려움 1.3)
// 체력 = 얻은 카드 수. 맞으면 마지막 카드가 빠지고 invuln초 무적. 카드 없이 맞으면 끝
// 주입 나눠 갖기: 같은 탄 총이 N개면 각자 주입 ÷ N^SPLIT_EXP 만큼 큼. 1 = N빵, 0.5 = √N빵, 0 = 나누지 않음
let SPLIT_EXP=.5;
/* 발열 줄이기 (PRF-001): fps 화면 그리기 상한 (0 = 제한 없음, 120Hz 폰에서도 60) · softShadow 부드러운 그림자 (꺼면 일반 그림자) · kidShadow 자탄 그림자 (모탄·말·지구 그림자는 그대로) */
/* fxShadow (디렉터 12-23): 트레일·검·방패·터렛·가드·하늬 수리검 그림자 (그리기 횟수 +3~14% 측정, 지저분하면 끔) */
const PERF={ fps:60, softShadow:false, kidShadow:true, fxShadow:true, pr:1.5, audioRate:24000, audioLite:true, sfxOnly:false, sfxPhys:false };   /* sfxPhys: 작동음 모드 (MUS-005 실험, 시험판 패널에서 켬) */
/* 작동음 (MUS-005, ui/sfx_phys.js): vol 전체 · cap 동시 소리 상한 · dist/far 거리 감쇠 · launch/imp/kill/fly/boost 크기 · spSlow/spFast 탄 속도 3단계 경계 */
const PHYSFX={ vol:.67, hurt:.92, emptyWood:1, walnut:.86, magGather:.69, magOrbit:.33, magLaunch:.95, cap:18, dist:45, far:.3, launch:.46, imp:.75, kill:.6, fly:0, boost:.42, boostHum:.18, spSlow:13, spFast:20,
  jitter:.04, launchGap:.11, impGap:{kid:.07,light:.06,heavy:.09}, killGap:.08, mute:'',
  moveTone:false, moveVol:.35, moveAI:.45, moveGap:1.2, moveHi:340, moveLo:190, moveDur:2, moveAIDur:.7,
  tail:0, gauge:.3, gaugeStep:.1, gaugeGap:.12, gaugeFull:.45, gaugeHz:{fuel:392,ammo:523,bt:659,xp:784}, gaugeOff:'ammo', split:.4, splitMax:8, splitGap:.09, splitHz:1150, splitDrop:.25, gaugeOn:true };   /* 디렉터 2026-12-20: 이동·비행 소리보다 게이지 차는 소리 우선 → fly 0(이동 바람 끔), tail 0(발사음 비행 꼬리 끔). 게이지 4개(부스터·탄통·부스터 탄·경험치)가 10%씩 오를 때 '깅' 음이 한 옥타브까지 높아지고, 다 차면 '기잉~딩'. gaugeOff: 소리 안 낼 게이지 (디렉터 2026-12-20: 탄통은 발사가 자동이라 발사음이 대신 → 끔) */   /* 말 이동음 (실험 스위치, 기본 끔): 속도 단계가 오를 때 지나가는 전자음 한 번 (340→190Hz, 내 말 2초·AI 0.7초), 내려갈 때 짧게 */   /* 거친 소리 줄이기: jitter 음 높이 흔들기 ±4% · 종류별 최소 간격 (다다다 가글 방지) · boostHum 부스터 바람 크기 · mute 점검용 */   /* sfxOnly: 효과음만 (실험) */   /* 디렉터 확정 2026-12-20: 해상도 1.5배, 음악 가볍게 기본 */   /* audioLite: 음악 가볍게 (현 소리 되먹임 → 발진기, 효과음 잔향 짧게, 효과음 간격 2배·먼 소리 필터 생략) */   /* audioRate: 오디오 계산 빈도 (0 = 기기 기본 44100/48000, 24000 = 음악 가볍게) */   /* pr: 화면 해상도 상한 (기기 화소 배수) */
const GAMECFG={ round:300, maxLv:[25,25,25,25,25,25,25,25], xpBase:6, xpGrow:3,
  invuln:.9, startInvuln:2, diff:{easy:.8,normal:1,hard:1.3}, pickTime:6, pickRand:true, hitR:1.3, attMax:32 };
// 벌집 부착 칸 (게임 모드): 말 둘레 8방향(정면부터 시계 방향 45°씩), 육각 칸을 동그랗게 돌려 배치. 한 방향에 최대 4칸 = 4연발. 1칸째는 늘 열림, 붙이면 2칸째가 열리고, 2칸째에 붙이면 바깥 2칸이 열림
// h = 칸 간격(월드). 한 방향에 붙은 총은 모두 그 방향으로 나란히 쏨
// 칸 배치는 칸 크기 1 기준: r1·r2·r3 고리 반지름, sp 바깥 2칸 벌어짐. w = 말에 붙을 때 칸 하나 크기(월드), px = 업글창에서 칸 크기(CSS px, 카드와 비슷하게)
// att = 말에 붙는 첫 칸 거리(월드), dia = 한 방향 4개 마름모 (a 앞뒤 간격 반, b 양옆 간격)
const HEX={ pxMax:74, att:1.85, dia:{a:.5,b:.48}, dim:.4, w:1.35, r1:1.36, r2:2.44, r3:3.52, sp:.54, px:38 };   /* px = 화면에 그리는 칸 크기 최소 (CSS px) */

// ── 본체 특성 (core/traits.js) ── 본 탄을 주입한 횟수 n 만큼 세짐 (다른 탄 섞어도 됨)
// 1렙(n=0)부터 쓸만하게. 부스터 능력이 켜져 있는 동안 말은 무적 (관통 · 산탄)
// 파편 유성검: 부스터 중 bladeGrow/초로 자라 최대 bladeL. 닿을 때마다 한 대 + 탄통에서 (본 탄 크기 × swordK × swordHit)개 값의 탄을 써서 별 자탄. 굵기 = bladeW0 + bladeWPer × n. 같은 운석은 bladeTick 초마다
// 검 휨: 마디 bendN 개 (세모 장식은 마디마다). 검 길이 = 최대 × (bladeLMin + 나머지 × 부스터 탄 게이지). tri(세모)·star(별) 각각 길이 L, 앞쪽(from 비율까지)은 K0, 뒤쪽은 K 빠르기로 따라옴 (클수록 뻣뻣). 세모 = 전체가 잘 휨·더 김, 별 = 거의 곧고 끝 35%만 궤적처럼
// 하늬 부스터는 HANUI 고정 회오리만 사용. 이전 운석 추종 제거.
// 산탄: 부스터 중 cloneGap 거리마다 분신. 최대 1 + n÷clonePerInj 개 (cloneMax 까지). 내가 쏠 때 같이 쏘고, 분신 하나당 cloneShots 번 쏘면 흩어짐 (쏠수록 하나씩 줄어듦)
// 부스터 = 모든 걸 잠깐 올려줌: 부스터 쓰는 동안 BUFF 가 up 속도로 1까지 차고, 떼면 down 속도로 빠짐 (잔향)
// cap 탄통 최대치(장탄량) · pump 탄 회복(재장전) 속도 · fire 발사 속도. AI 동료도 같은 배수
// 지구 중력 (탄): 지구에서 GRAV.R 안이면 지구 쪽으로 K/거리² 만큼 끌림 → 지구를 뚫지 않고 위성처럼 돌며 휘어 나감 (스윙바이로 빨라짐, 처음 속도의 maxK 배까지). 지구 표면 r0 안으론 못 들어감
// 휘는 정도는 탄 속도와 상관없이 같게 (끌림 × (속도/vRef)²): 느린 나선탄이 지구에 붙잡혀 뱅뱅 도는 문제 방지
// 도는 높이 r0 = 제일 작은 운석(혜성)이 지구에 부딪히기 직전 그 운석 한가운데가 지나는 거리 (6.7 + 반지름/2 ≈ 7.2) → 지구 코앞 운석을 스치며 돎
// 지구는 탄을 붙잡지 않고 보냄: 중력으로 속도가 줄지 않음 (휘기만 하고, 빨라지는 건 처음 속도의 maxK 배까지)
const GRAV={ R:22, K:3200, r0:6.7+(.5+10*.042)*.5,   /* 예전 혜성 크기 10 기준 그대로 (MON-002에서 혜성 R이 커져도 중력 우물 안 바뀜) */ maxK:1.4, vRef:25 };
// 바닥 밝기 배수 · 그림자 진하기 (0~1, 클수록 어두운 그림자)
const EARTHF={ on:true, dark:.55, r:11 };   /* 12-29 00:02 디렉터: 지구 밑 파란 원판(겹친 메쉬, 성운 색 안 받아 잘려 보임)과 깨지는 그림자를 빼고, 바닥 필터로 지구 둘레만 부드럽게 어둡게 (dark 진하기, r 퍼짐) */
const FLOOR={ bright:1.18, shadow:.5, discMul:.94, drop:3.5 };   /* drop (디렉터 12-23: 2 → 3.5, 큰 운석·스파이럴이 -2.9까지 내려감): 바닥 전체를 이만큼 밑으로 → 말·탄·운석(y 1.2)과 바닥 사이가 벌어져 그림자가 옆으로 더 빠져 잘 보임 */   /* discMul: 안쪽 판을 불투명으로 바꾸며 예전 투명도(.92)만큼 어둡게 맞춤 (PRF-001) */
// 부스터 통로 (core/corridor.js): 좌우 날개 끝(w) 분홍 벽, 점 간격 step, life 초 남음, 부스터 끝난 뒤 움직이며 그릴 때 거리 1당 부스터 탄 최대치의 cost 만큼 씀, 운석 막는 두께 thick
// WPN-006: 공통 5회 근접 무기, 반경/길이는 테스트 수치.
const WPNCYCLE={hits:{1:5,2:5,4:5,7:5},ringR:12,grow:.22,waveR:8,ringDmg:.5,swordL:14,hamDmg:.7};   /* MOV-001: 방패(원형 검) 반경 7→12 (검 13~16에 맞춤), 방패 한 대 = 검 한 대 × ringDmg (360°라 낮춤), 자기 검 없는 말(하늬·태을)의 검 길이 swordL */
/* MOV-001 (디렉터 2026-12-22): 말별 특수기 3종. 순서 = 말 번호 (0 은아 오각 · 1 여울 원 · 2 시아 세모 · 3 하늬 수리검 · 4 윤슬 별 · 5 유노 네모 · 6 태을 팔각 · 7 우리 육각). def = 처음·AI 값 (지금 손맛 그대로)
   모습은 말마다: 하늬 터렛 = 회오리, 유노 터렛 = 분신 포탑, 태을 호위무사 = 자성 고리, 은아 호위무사 = 오각 무사, 여울 방패 = 원 고리, 우리 검 = 날리는 검. 나머지는 같은 규칙에 자기 탄 모양 */
const SKILLS={ list:[['escort','shield','turret'],['shield','escort','turret'],['sword','escort','turret'],['turret','sword','escort'],['sword','escort','turret'],['shield','sword','escort'],['sword','escort','turret'],['sword','shield','escort']],
  def:['escort','shield','sword','turret','sword','sword','escort','sword'], name:{sword:'sword',shield:'shield',escort:'guard',turret:'turret'} };   /* 고르기 화면 글자 (다른 메뉴처럼 영어): 검 · 방패 · 호위무사 · 터렛 */
/* 기동 성향 = 고른 특수기 (모든 말 공통, 예전 말별 MOT 편차 없앰). s 속도 · a 가속 · t 선회 (0~10 눈금, 공식은 CTRL). hitK 달리는 빠르기만큼 근접 한 대 위력 + (최고속에서 ×(1+hitK)). fr 연사 배수 · rg 사거리 배수 */
const STANCE={ sword:{s:10,a:9,t:9,hitK:.5,fr:1,rg:1,tag:'very fast'}, shield:{s:7.5,a:7,t:7,hitK:.25,fr:1,rg:1,tag:'fast'}, escort:{s:5,a:5,t:5,hitK:0,fr:1,rg:1,tag:'normal'}, turret:{s:2,a:3,t:3,hitK:0,fr:1.3,rg:1.15,tag:'slow'} };
/* 오버댐 (MOV-001, 디렉터): 근접(검·방패)으로 깨고 남은 피해 → 자기 자탄으로 바깥쪽에 뿌림. k 남은 피해 1당 자탄 수, max 한 번 최대, fan 퍼짐(라디안), layers 장갑 겹에서 남는 피해도 */
/* FX-001 지구 충돌 연출 (디렉터 12-23): zone 지구 반경(6.7)의 몇 배부터 작아지기 시작 · minScale 닿을 때 겉모습 배율(판정 그대로) · heat 달아오름 세기 · 섬광/고리/그을음/번쩍/흔들림 (지구 피해 5 = 최대, 1 = 작게) */
const IMPFX={ zone:1.6, minScale:.6, heat:.85, heatC:'#ff7a2e', ringC:'#ffb27a', ringR:5, scarC:'#2a1a12', scarA:.55, scarR:1.1, scarLife:3.5, scarMax:12, flashC:'#ff3b30', flash:.35, shake:.45, tint:1, tintHold:1.2, tintK:.45 };   /* tint: 맞은 곳 둘레 지구 주황 세기, tintHold: 고리 끝난 뒤 사라지는 초, tintK: 주황 원 반경 = 고리 반경 × 이 값 (디렉터 12-23: 동그랗게, 더 작게) */
/* 몸통 박치기 막기 (디렉터 12-23): 특수 운석(조각 포함)에 부딪히면 운석은 그대로, 말이 sp 속도로 반대로 튕기고 decay 로 줄어듦. 카드(피)는 예전처럼 빠짐. 쉬움은 원래 부딪힘이 없음 */
const PLBUMP={ on:true, sp:16, decay:5 };
/* 디렉터 12-24 말별 방패 개성: SHOVE 네모(유노) 방패 밀치기 — 닿은 마름모 면 바깥쪽으로 sp 속도 (÷ 운석 무게, 무게 최소 massMin) */
/* BALL 여울 공놀이 (ABL-002, 디렉터 12-24): 가드끼리·터렛끼리 공 주고받기. sp 공 속도, r 공 반지름, k 맞으면 피해 = 근접 한 대 몫 × k (최소 1), range 짝 거리 상한 = 자탄 사거리쯤, arc 포물선 높이 */
const BALL={ sp:26, r:.6, k:.2, range:17, arc:2.4, pad:.8 };   /* pad 맞는 판정 여유 (공 그림보다 조금 넓게) */
const SHOVE={ on:true, sp:34, massMin:.5, hold:.14, dent:.32 };   /* hold 면이 눌려 운석을 붙잡는 초, dent 휘어 들어가는 깊이 (방패 반경 대비) — 08:24 디렉터 스프링 */
/* RWAVE 원(여울) 방패 파동 — 펼친 동안 gap 초마다, 방패 반경×reach 까지 life 초 동안 퍼짐, 닿으면 피해 = 방패 한 대 몫 × k (밀지 않음), 원 탄 카드마다 첫 고리 안쪽으로 한 줄 더 (inner 간격, 최대 max) */
const RWAVE={ gap:.8, reach:1, life:.45, width:.8, k:.25, inner:1, max:5 };
const OVK={ on:true, k:.5, max:12, fan:.22, layers:true };
const WPNMANUAL={reserveDrain:CTRL.boostDrain,turnMin:.5,ringMoveMin:.5,hitGap:.18,hitPad:.35,sweepStep:1.5,sweepMax:8};
const WPNKID={pierce:1,bounce:1,fan:1.1};
const KIDRG={ k:.75 };   /* 12-30 디렉터: 자탄 사거리(날아가는 시간) ×.75. 같은 날 RG_EXP .7→.5(주입할수록 사거리 늘어나는 폭 = 부피의 제곱근), RG_CAP 55→42(유도탄이 화면 밖까지 안 감) */
const WPNCFG={ on:true, full:.98, near:24, breakAt:.5, kidK:2, kidSp:18, kidLife:.9 };
/* 충전 소환 (유노·은아): 부스터 멈출 때 게이지를 담아 만들어지고, 쓰면 닳고, 바닥나면 자탄으로 흩어지며 사라짐
   유노 분신: 멈출 때마다 게이지(cloneMin 이상)를 담은 분신 하나 → 기차로 따라다니며 내가 쏠 때 같이 쏨(한 발 BTCFG.clone)
   최대 개수(1 + 주입÷clonePerInj, cloneMax)면 게이지 안 씀, 대신 남은 탄 cloneLow(30%) 이하 분신이 있으면 터트리고 새로
   은아 무사: 오각이라 다섯 명이 다섯 번씩 (escCost .2)
   (바뀜) 유노: 최대 4, 한 발 cloneCost(게이지의 1/4 → 가득이면 3발 + 자폭). 충전 cloneLow(30%) 이하가 되면 기차에서 빠져 가까운 운석(diveR 안)에 자폭 돌진 → diveHit 대 + 남은 충전만큼 자탄
   (바뀜) 유노 마지막 한 발 = 돌진 대신 운석 앞 diveStop(7) 거리에서 멈춰 남은 충전 × blastK 를 넓은 산탄(탄각은 부피 × blastW 만큼)으로 퐉. 띠는 은아처럼 보는 쪽 앞 가운데
   (바뀜) 유노 = 분신 포탑 (turret): 하늬처럼 부스터 켜면 그 자리에 분신, 부스터 동안 차는 게이지 = 그 분신 탄약, 끝나면 본체 게이지 사라짐. 분신은 제자리에서 turR 안 운석을 turCd 마다 쏨, 30% 이하면 마지막 퐉. 최대면 가장 오래된 분신이 퐉 하고 자리 내줌. 예전 기차: turret:false
   은아 호위무사: 게이지 가득 + 근처(WPNCFG.near) 적일 때 하나 (최대 escMax). 다 차 있으면 escLow(50%) 이하인 무사 터트리고 새로. 둘레를 돌다 escSeek 안 운석에 몸통박치기(escGo 속도) 후 복귀 (한 번 escCost) */
/* 뭉친 자탄 풀기: 바닥에 떨어진(떠서 기다리는) 자탄 묶음은 floorMax 조각까지 흩어져 낱개로 깔림 (반경 floorR). 팔각이 부스터로 끌어모은 묶음도 띠 빈자리만큼 낱개로 풀림.
   쏠 땐 그대로 묶음: 팔각이 놓을 때 같은 운석으로 가는 자탄은 다시 한 묶음으로 뭉쳐 날아감. 자탄 한도(kidLimit) 넘으면 안 풂 */
const SPLIT={ on:true, floorMax:8, floorR:1.3, mag:true, magRe:true };
/* MOV-001 (디렉터 12-23: 터렛이 두 발 쏘고 깨짐): 한 발 값 cloneCost .25→.1, 마지막 폭발 기준 cloneLow .3→.1 → 가득 찬 터렛 약 9발 + 폭발, 반이면 약 4발. 쏠수록 한 발 양이 줄어듦은 그대로. 동시 터렛은 개수 제한 없이 부스터 게이지 되는 대로 (cloneMax 12 = 발열 안전선, 예전 1개 + 주입). 터렛 탄 = 본탄 구성(주입·섞기) */
const CHG={ bladeMassMin:.5, bladeMassMax:1.7, bladeMassExp:2, turret:true, turR:22, turCd:.6, turMin:.1, shoveRef:1.76, shoveMin:.04, shoveMax:.3, gaugeW:.35, gaugeGap:.8, on:true, cloneMin:.2, cloneLow:.1, cloneMax:12, cloneCost:.1, diveSp:40, diveR:30, diveHit:3, diveStop:7, trainFirst:5, trainGap:4, blastK:2, blastW:3, cloneGC:'#F7A56A', cloneGHi:'#ffd9bd', escMax:5, escLow:.5, escSeek:16, escGo:44, escBack:34, escCd:.35, escCost:.2, escGC:'#b79cff', escGHi:'#e6dbff', escPush:9 };   /* 검·채찍·방망이: 부스터 멈추면 채운 게이지만큼 무기 생김(게이지 0). 휘둘러 때리면 닳고, breakAt(절반)까지 닳거나 다시 부스터 쓰면 남은 만큼 자탄 뿌리며 사라짐 (갓 태어난 자탄) */
const HANUI={ on:true, mode:'drop', dSend:0, dR0:3, dRK:14, dRMax:16, dDrain:.5, dDur0:1.5, dDurK:6, dLvK:.05, dPull:9, dSlow:2.5, dTick:.35, dHitPer:.34,   /* 회오리 투하: 처음 반지름 3, 쓴 부스터 탄(가득=1)당 +14 (최대 16), 초당 가득의 50% 먹음, 놓은 뒤 1.5초 + 쓴 양×6초(레벨 따라 조금 더) 돎. 끌어당김·느리게·.35초마다 때림 (1 + 주입/3 대) */
   every:.12, cost:.06, o0:4, oPer:.5, max:14, r:3.4, rPer:.15, w:7, size:.5, hitR:.7, tick:.25, kid0:2, kidPer:.6, kidBT:20, sp:18, life:1.3, curl:2.6, out:1.1 };   /* 하늬 부스터: 나선탄이 휘감고 돌다 놓으면 퍼짐. cost = 하나당 부스터 탄 비율, out = 퍼질 때 바깥쪽에서 비틀린 각(나선) */
const CORR={ on:false, w:1.0, step:.7, life:7, cost:.016, thick:.3, color:'#F3A6CB', maxLen:28, upkeep:.12, dmgK:4, dmgCap:12 };   /* 수리검 통로: 폭 1.5→1.0, 길이 maxLen 까지만 (지구 한 바퀴를 감고도 남아서, 벽 따라 끌려온 운석에 박치기 당했음) */
// 레이더 (목표원 안): 지구 둘레 R 거리까지 운석을 보여줌, 지구 맞은 불꽃은 flare 초 동안
// 가운데 지구 고리 반지름 = 큰 원 × ek (e0~e1 px 사이). 이 고리가 곧 조준원
// hitR = 운석이 지구에 부딪히는 거리 (지구 반지름 6.7). 레이더에선 이 거리가 딱 지구 고리, 그 밖 R 까지는 압축해서 보여줌
// 지구 화면 반지름 (HUD 지우기용, 구름 포함)
const EARTH_R=6.25;
const RADAR={ R:70, flare:1.2, ek:.26, e0:14, e1:34, hitR:6.7 };
// 지구 자전 속도 (라디안/초, 0.35 ≈ 18초에 한 바퀴)
const EARTH_SPIN=.35;
// 일반 탄통은 부스터로 차는 속도만 빨라짐 (장탄량·연사는 그대로). 부스터로 생기는 무기·자탄은 따로 부스터 탄통(BTCFG)에서 꺼냄
const BOOSTBUF={ cap:1, pump:2.5, fire:1, up:4, down:1.1 };
// 부스터 탄통: 부스터 쓰는 동안 fillT 초면 가득 참. 최대 = 본 탄 크기 × mul (최소 min). 쓸 때마다 최대치의 비율만큼 꺼냄
// sword 검으로 맞혀 자탄 터트리기 · homerun 방망이 홈런 · shove 보호막 튕기기 · mine 지뢰 1개 · escort 호위탄 1개 · clone 분신 1개 · drag 수리검 낚아채기 1개
// 검 두께·보호막·방망이는 이 탄통이 비면 약해짐 (검: 가는 검으로 한 대씩, 방망이: 홈런 없이 밀치기, 보호막: 약하게 밀침)
// (바뀜) 분신·지뢰(터렛)·호위탄 만들기는 공짜. clone = 분신이 한 번 쏠 때 · turret = 터렛이 한 번 쏠 때 (먹은 자탄 있으면 그걸 먼저) · escort = 호위탄이 부딪혀 자탄 터질 때
// low = 게이지가 바닥일 때 위력 배수 (자탄 수·홈런·밀치기가 게이지 따라 1 → low 로 줄어듦)
// 팔각 자성체 (core/magnet.js): 부스터 쓰면 어디 있든 놀고 있는 내 자탄(떠 있는 지뢰·속도 idleV 밑)을 pullSp 속도로 끌어옴 (오는 길에 운석 맞으면 끝), grab 안이면 띠에 붙임 (개수 max + per×주입, 최대 cap).
// 팔각 게이지 = 띠 자탄 수 ÷ 자리 수 (띠가 곧 게이지). 들이박으면 펑 (자탄이 다 쓰이면 띠에서 빠지고 게이지도 줄어듦). 띠 = 토성 고리 세 겹 rings (반경 r, 담는 비율 share, 초당 spin 라디안·방향, 타원 ecc, 기울기 tilt, 타원 방향 rot), 개수당 rPer 만큼 넓어짐, 타원 방향은 초당 prec 라디안 돎. 띠 자탄이 운석에 닿으면 박혀 한 대씩 + boom 써서 펑.
// 게이지가 줄면 바깥 자탄부터 fling 속도로 풀려 flingT 초 날아감
// idleOnly: 놀고 있는 자탄만 · R: 0 이면 어디 있든, 0보다 크면 말 반경 R 안만
const MAGCFG={ on:true, release:true, relMin:.6, relNear:22, relSp:24, relLife:1.1, relTwist:.35,   /* 부스터 멈추면 모은 자탄 사방으로 (속도·수명·비틀림) */ pullSp:34, idleOnly:true, idleV:2, R:20, grab:2.2, max:16, per:2, cap:40,  rPer:.04, prec:.35, rings:[{r:4.4,share:.3,spin:5,ecc:.85,tilt:.3,rot:.3},{r:5.4,share:.25,spin:-3.6,ecc:.92,tilt:.45,rot:1.4},{r:6.4,share:.25,spin:2.8,ecc:.8,tilt:-.4,rot:2.6},{r:7.4,share:.2,spin:-2.2,ecc:.88,tilt:.35,rot:3.7}], fling:20, flingT:.8 };
// BST-001: 기본 부스터 탄통 독립. 순서 = TYPES. 구슬 환산비 6은 기술 발사량용(일반탄 수치와 무관).
const BT_CAP_DEFAULT=60, BT_CAP=TYPES.map(()=>BT_CAP_DEFAULT);
const BTCFG={ low:.35, fillT:1.2, unitsPerGrain:6, sword:.11, homerun:.2, shove:.09, turret:.04, suck:.01, eat:.006, escort:.12, clone:.14 };   /* 부스터가 1.2초면 차니까 넉넉히 씀 (예전 ×1.8) */
// 버프 타이밍 두 무리. 도착형(post): 부스터 중엔 이동 속도만, 부스터 끝난 뒤 hold 초 동안 사격 버프 → 지점에 도착해 연사 폭딜 (피해 약하고 이동 사격 명중률 낮은 애들: 유도·원·세모·별)
// 이동형(나머지: 수리검·산탄·집속·폭발): 부스터 쓰는 동안 바로 사격 버프 → 이동 중 탄이 많이 나와 대충 쏴도 맞고 범위가 덜 겹침
const BOOSTPOST={ types:[0,1,2,4], hold:2.5 };
// 유성검: 부스터로 공짜로 뽑음. 휘둘러 맞힐 때마다 탄통 탄을 써서 별 자탄이 터짐 (탄 없으면 맞힌 한 대만). 부스터 끝나고 swordHold(+주입당 swordHoldPer)초 뒤 접힘. 검 들고 있는 동안 내내 무적
/* 세모 꼬리 검: K 22→70 (덜 휨: 길어서 잘 휘면 돌 때 범위가 작아졌음) */
const TRAIT={ triWhip:false, whipW:1.5, swTrail:.35,   // 세모 검: 다시 꼬리로 (제자리 회전으로 휘두름), swTrail 검 끝 궤적 남는 시간(초)
    // 세모 검 = 목표원 쪽으로 줄과 똑같이 곧게 뻗는 검 (false 면 예전처럼 뒤 꼬리), whipW 굵기 배
  bladeGrow:30, swordK:3, swordHit:.12, swordHold:3, swordHoldPer:.15, ptrN0:6, ptrPer:1, ptrMax:16, triPtr0:4, triPtrPer:1, triPierce:3, triVolSp:30, bendN:18, bladeLMin:.3, tri:{ L:16, K0:22, K:22, from:0, taper:.97 }   /* 시아 검: 예전 용꼬리로 되돌림 (길이 16, 마디가 궤도 따라 부드럽게). 스프링 휨(spK…)은 사용자가 별로라 뺌 — 다시 쓰려면 spK:60, spC:4, spLag:.13, spMax:2.2, spPow:1.4 */, star:{ L:14, K0:400, K:26, from:.65, taper:.97 }, bladeWMax:2, ptrD0:.4, ptrDPer:.15, ptrR:.45, bladeL:22, bladeW0:.1, bladeWPer:.06, bladeD0:.4, bladeDPer:.15, bladeTick:.15, cloneGap:7, cloneFol:2.8, cloneEvery:.15, clonePerInj:2, cloneMax:6, cloneShots:3, cloneLife:3 };

// 본체 특성 2 (core/traits2.js), n = 본 탄 주입 횟수
// 육각 방망이 (납작한 직사각형 자, 눕혀서): 부스터 중 hamGrow/초로 자라 길이 hamL (유성검과 같은 22), 폭 hamWid. 끝 쪽 hamSweet 넘는 부분이 홈런 구간. 끝나도 hamHold + hamHoldPer×n 초 더 듦 (무적). 유성검처럼 말 뒤에 딱 붙어 같이 돎. 끝이 초당 hamSwing 넘게 휘둘릴 때만 홈런. 머리 반경 hamHead(×(1+hamHeadPer×n)) 에 맞으면 hrSp(×(1+hrSpPer×n)) 로 홈런 + 두 대, 연쇄 +1. 자루는 batSp 로 살짝 밀침
// 팔각 터렛: 부스터 중 mineGap 거리마다 터렛 (최대 mineMax + minePer×n, 공짜). 말 뒤 꼬리를 tailGap 간격으로 줄줄이 따라옴 (빗자루). 꼬리 길이(터렛 수) = 부스터 탄 게이지만큼 (줄면 끝부터 떨어짐). 빨아들이는 동안 터렛 하나당 초당 suck, 먹을 때 자탄 하나당 eat, 쏠 때 turret 만큼 부스터 탄 씀. 반경 turPull 안 내 자탄을 빨아들이고 turEat 안이면 먹음. 반경 turR 안 운석에 turCd 초마다 먹은 자탄을 mineK + mineKPer×n 묶음으로 발사 탄창 turCap0 + turCapPer×n 개 (가득 차면 안 빨아들임). 먹은 걸 다 쏘면 사라짐, 하나도 못 먹으면 turLife 초 뒤 사라짐
// 오각 호위탄 (모탄 모양 오각을 escScale 크기로): 부스터 중 escGap 초마다 하나 (최대 escMax + escPer×n, 주입 2번마다 1개 늘고 escCap 5개까지, 공짜), 반경 escR 로 공전. 부딪히면 한 대 + 유도 자탄 escK + escKPer×n 개 (부스터 탄 escort 씀). 부스터 탄이 바닥나면 사라짐
const TRAIT2={ earthR:6.5, batSp:14, batSpPer:.05, batFly:1.2, batMin:8, batChain:2, batChainPer:.5, batHitK:.8,
  hamL:13, hamGrow:30, hamWid:1.4, hamSweet:.66, hamHold:1.5, hamHoldPer:.1, hamSwing:12, hamHead:1.3, hamHeadPer:.06, hrSp:70, hrSpPer:.05,
  turretOn:false,   /* 팔각 터렛은 자성체로 바뀌며 끔 */
  mineGap:4, mineMax:4, minePer:.5, mineSeek:40, mineK:3, mineKPer:.5, turR:16, turCd:.6, turLife:8, turLifeMax:16, turEat:1.4, turPull:9, turPullK:14, turEatLife:.4, tailGap:2.6, turCap0:8, turCapPer:2, tailPts:120, tailK:12,
  escGap:.25, escMax:1, escPer:.5, escCap:5, escScale:.6, escR:4.4, escSpin:6, escSeek:45, escK:3, escKPer:.5 };
// ── 8인 모드 AI 동료 (core/ai.js) ── 구역 = 지구 둘레 ±sector (라디안), 쉴 때 거리 homeR, 걷는 속도 speed, 가속 accel
// 싸우는 법: 운석과 사거리 × keep 거리를 두고 옆으로 왔다갔다 (strafe 초마다 방향 바꿈). 멀거나(boostFar 넘게) 탄이 바닥나면 부스터 (속도 × boostK, 연료는 내 말과 같은 규칙, 버프도 같음)
// 탄: mag 발까지 들고, 초당 refill 발씩 참 (레벨 연사 배수^0.5). 발사 간격 = 탄 간격 × cdMul ÷ 레벨 연사 배수^0.5
// ammoBoost: 탄통이 lowAmmo 밑이면 연료 ammoFuel 넘을 때 부스터, okAmmo 까지 차면 끔
// 경로 조준 (core/aim.js): 탄 길을 dt 간격으로 따라가 봄, iter 번 고침. 맞음 = 빗나감 ≤ (탄 판정 + 운석 반경) × slack. 지구에 가까운 운석 cands 개까지 보고, 다 안 맞으면 wait 초 뒤 다시
// 내 말 자동조종 (core/autopilot.js, 혼자 막기 '특성 포함'): 부스터 켜기 = 연료 fuel 넘고 (운석이 far 보다 멀거나 · 탄통 lowAmmo 밑 · 부스터 탄 lowBT 밑), 켜면 hold 초 유지
const AUTOCFG={ fuel:.35, far:26, lowAmmo:.3, lowBT:.4, hold:.8 };
const AIM={ on:true, dt:.05, iter:3, slack:1.3, cands:4, wait:.12 };
const AICFG={ ammoBoost:true, lowAmmo:.3, okAmmo:.85, ammoFuel:.25, sector:.5, homeR:26, speed:11, accel:30, keep:.65, strafe:[1.5,3.5], boostFar:16, boostK:2.2, mag:6, refill:1.8, cdMul:1.3 };
/* 분위기 조명 (mood.js): 판이 흐르며 해가 지구 둘레를 천천히 돌고 낮→저녁→밤→새벽 색감, 지구가 위험하면 붉은 기운이 천천히 숨쉬듯.
   모두 아주 살짝만 (너무 밝게·어둡게·파랗게·노랗게 하지 말 것). 값은 원래 색에서 섞는 비율 */
const MOODCFG={ on:false, dayT:240,            // 하루 한 바퀴 (초)
  dusk:{c:'#ffd6c2',k:.16},                    // 저녁·새벽: 살짝 살구빛
  night:{c:'#d6e0ff',k:.18,dim:.88},           // 밤: 살짝 푸르고 조금만 어둡게 (0.88배)
  crisis:{c:'#ff9a9a',k:.16,shield:50,full:15,pulse:2.4},   // 지구 방어막 50 아래부터 붉은 기운, 15면 최대, 2.4초 숨
  hitFlash:.08, turn:.6 };                      // 지구 맞으면 잠깐 붉게 · 해 방향이 도는 양 (라디안, 한쪽으로 ±)
/* 캐릭터 이름 (말 순서: 오각·원·세모·수리검·별·네모·팔각·육각) */
const CHARNAME=['은아','여울','시아','하늬','윤슬','유노','태을','우리'];
/* 효과음 (sfx.js): 음악과 같은 화음·캐릭터 음색으로. 크기와 최소 간격(초, 너무 자주 겹치지 않게) */
// 음악 전환은 전후 한 마디씩, 바탕음과 효과음은 계속 유지
const MUSIC_MIX = {
  fadeBars:1, floor:.28, resetTime:.12,
  // 같은 악기가 이어질 때 첫 음 기준 음량
  roll:[1,.68,.46,.32],
  // 서로 다른 악기로 쌓은 4층의 음량과 높은 음의 추가 감쇠
  fourth:.78, bright:.78, brightStart:76, brightEnd:88, fourthPitchTop:79, fourthTailHold:.48, fourthTailFade:.38,
  octave:[12,12,24,12,24,24,12,0]
};

// 패드·고음·클리어 믹스
const MUSIC_DETAIL = {pad:.88, top:.93, edgeHz:1100, duck:.8, fall:.75, rise:1.2};
const SFXCFG={ on:true, vol:.7, musicVol:.7, ambVol:.7,   /* vol 효과음 (.45→.7), musicVol 배경음 전체 (1→.7) */   /* 총소리처럼 크게 할 필요 없음 (사용자): 음악 위에 살짝 얹는 정도 */
  fire:{g:.75,gap:.09},      // 내 말 쏨: 쏠 때마다 화음 음을 차례로 올라가는 아르페지오 (쏘는 게 연주)
  hit:{g:.35,gap:.06},      // 운석 맞음: 작고 둔한 톡
  kill:{g:.6,gap:.08},      // 운석 부숨: 근음·5도 짧은 종 + 퍼프
  boom:{g:.28,gap:.15},     // 폭발 (귀 따갑지 않게 작고 둥글게)
  earth:{g:.7,gap:.4},      // 지구 맞음: 낮은 쿵 + 반음 부딪힘 (경고)
  lvup:{g:.6}, take:{g:.55}, hurt:{g:.7}, end:{g:.7},
  imp:{g:1.4,gap:.05},   /* 착탄이 발사보다 크게 (사용자) */      // 내 모탄 착탄: 캐릭터 음으로 톡 + 둔탁
  impK:{g:.6,gap:.04},      // 내 자탄 착탄: 아주 작게 틱
  split:{g:.4,gap:.08},     // 자탄 생성 (터져 갈라짐·토해냄·검 베기): 반짝이 세 음이 흩어짐
  reload:{g:.5,gap:.3},     // 탄창 가득 참: 철컥
  btFull:{g:.5,gap:1},      // 부스터 탄 가득 참: 두 음 올라감
  btShot:{g:.45,gap:.1},    // 부스터 탄 씀 (분신·검·밀쳐내기·호위탄…): 슈웅
  blade:{g:.55,gap:.4}, hum:.016,
  verb:.22, verbLen:1.6,     // 마법 잔향 크기·길이(초): 높은 빛 가루만 번짐
  pan:.35, dist:45, far:.55 }; // 좌우 퍼짐(살짝), 이 거리(지구 반지름 6.7 기준)부터 작고 흐려짐, 가장 작을 때 비율   // 무기(검) 뽑음 샤앙 · 뽑고 있는 동안 은은한 울림 크기
/* 묶음 자탄 모양 (scene.js puckGeo): 납작 원반 3장 적층. r 반지름, h 한 장 두께, gap 사이, vs 보이는 크기(모탄처럼 작게 고정),
   판정 원: judgeDark 탄 색을 얼마나 어둡게, judgeA 진하기, judgeY 높이. 판정 크기는 hitR = 0.45×∛구슬수 (보이는 것보다 큼) */
const PUCK={ r:.4, rs:[.55,.78,1], rim:.03,   // rim = 맨 아래 테두리 고리 굵기   // 위부터 작은 원 · 중간 원 · 큰 원 (아래로 넓어짐)
   h:.07, gap:.035, vs:.95, judgeDark:.55, judgeA:.55, judgeY:.9 };
/* 특이 운석 (core/metx.js). unlock = 그 플레이어 수부터 섞여 나옴 (2인 드릴 · 4인 +탱고 · 6인 +스파이럴 · 8인 넷 다, 1인은 없음), chance = 새 운석이 특이 운석일 확률 (해금된 것 중 고름)
   drill: 곧게 날아옴, 원 밀쳐내기·모든 밀림을 뚫음 · tango: 둘이 손잡고 빙글빙글(강강수월래) 큰 호로 옴, 바깥쪽 금속 등에 맞으면 back 배만 박힘
   spiral: 둘이 짝, 스크류바처럼 위아래로 감아 돌며 살짝 호로 옴, 둘이 가운데서 겹칠 때(약점) weak 배, 아니면 base 배
   spike: 부수면 가시 n개가 사방으로 날아감 (적 탄: 말·지구에 맞으면 피해), 가시는 klife 초 뒤 사라짐 */
const METX={ unlock:{drill:1,tango:1,spiral:1,spike:1}, chance:0,   /* MON-002: 인원 제한 없앰(1인도 넷 다), 무작위 섞기(chance) 대신 METPLAN 일정표로 나옴 */
  drill:{size:30,R:55,hp:33,th:1,sp:3.7,mass:6},   /* 12-25 디렉터: 너무 빠름 4.34→3.7 (−15%) */
  tango:{size:30,R:60,hp:30,mass:5,sp:2.4,sep:1.7,spin:2.4,arc:.85,back:.25,   /* (예전 짝 탱고 값, 지금은 안 씀) */
    first:30, every:40, scale:[1,1], R0:[80,115], minR:0, inSp:[1.35,2], orbW:[0,0], spin:[.8,2.6], field:2.4, gapCos:.42 },   /* 보스 탱고: R 60 고정(예전 크기 1.8~3.2배 무작위 → 약 30% 작게), hp 레벨당 30(예전 60×크기배수), 시작 궤도 R0 에서 inSp/초로 나선 접근 */
  spiral:{size:30,R:45,hp:27,th:1,sp:2.48,mass:4.5,sep:1.1,spin:3.2,arc:.35,weak:3,base:.5,weakCos:.35},   /* 둘이 한 쌍: hp 27을 둘이 나눔(13.5씩), R은 한 개 기준 45(둘이 겹치지 않게), sep = 반지름 배수 */
  spike:{size:40,R:57.5,hp:16,th:1,sp:2.17,mass:4.5,n:8,ksp:8,klife:2.2,kr:.45},   /* 디렉터: 스파이크 겉은 잘 깨짐 → 체력 27→16, 방탄 없음 (잔돌이 방탄) */
  spiralBig:{size:30,R:57.5,hp:27,th:1,sp:2.48,mass:4.5,wraps:3,wrapR:1.35,spin:3,weak:2,frontCos:.55} };   /* 새 스파이럴(하나짜리): 둘레를 나사처럼 감싸 도는 조각 wraps개, 회전축은 지구 쪽. 겉 자탄 방탄, 정면(지구 쪽)에서 맞으면 약점 weak배·방탄 무시 */
/* 깨지면 갈라짐 (디렉터 2026-12-20): 큰 특수 운석 → 작은 버전 n개 (스파이럴은 3단: 큰 것 → 조각 → 잔돌). armor = 자탄 방탄(KARMOR) */
const METSPLIT={ n:[2,3], from:{tangoB:'tangoM', tangoM:'tangoS', spike:'spikeM', spikeM:'spikeS', drill:'drillM', drillM:'drillS', spiral:'spiralM', spiralM:'spiralS'}, kick:7, edmg:1, fewUpTo:2 };   /* fewUpTo 인원 이하면 갈라지는 개수 n[0]개로 고정 */   /* MON-003 (디렉터 2026-12-21): 4종 모두 3단 (큰 것=운반선 → 중간 → 작은 것) */
const METMINI={ tangoM:{size:10,R:40,hp:6,sp:3.1,mass:2,armor:true},   /* 탱고 중간: 방탄 (겉 껍질 계열) */
  spikeM:{size:10,R:40,hp:5,sp:3.1,mass:2,armor:true,n:4},   /* 스파이크 중간: 방탄, 깨지면 가시 4 */
  drillM:{size:10,R:40,hp:8,sp:3.9,mass:3,armor:true},   /* 드릴 중간: 방탄, 밀리지 않고 곧게 */
  tangoS:{size:10,R:30,hp:4.5,sp:3.1,mass:1.5,armor:false},   /* 탱고 잔돌: 방탄 없음 */
  spikeS:{size:10,R:30,hp:4.5,sp:3.1,mass:1.5,armor:true,n:3},   /* 스파이크 잔돌: 방탄, 깨지면 가시 3개 */
  drillS:{size:10,R:30,hp:6,sp:3.9,mass:2,armor:true},   /* 드릴 잔돌: 방탄, 밀리지 않고 곧게 */
  spiralM:{size:10,R:40,hp:6,sp:3.1,mass:2,armor:true,wraps:2},   /* 스파이럴 2단 조각: 방탄, 작은 조각 2개가 감싸 돎 */
  spiralS:{size:10,R:20,hp:2,sp:4,mass:.6,armor:false} };   /* 스파이럴 3단 잔돌: 방탄 없음 (자탄으로 쓸어 담기) */
/* 자탄 방탄 (방탄복처럼): 자탄 한 발 = 충격 1, 초당 decay씩 빠짐. 충격이 thr 아래면 자탄 피해 0('팅'), 넘으면 (충격−thr+1)/ramp 만큼(최대 1) 들어감.
   모탄·검 등 자탄 아닌 피해는 다 들어가고 충격을 mother 만큼 쌓아줌 (모탄으로 깨고 자탄으로 마무리) */
const KARMOR={ on:true, thr:6, decay:6, ramp:6, mother:3 };
/* 갈라질 때 가속 돌진 (MON-003, 디렉터): 중간·작은 덩어리는 나오자마자 t초 동안 가속 이펙트(빛 꼬리)를 받으며 지구로 곧장 돌진, 그동안만 무적(탄은 튕김).
   속도 = 기본 속도 × min(cap, (부모 질량/자기 질량)^massExp) (가벼워진 만큼 빠름), 돌진 중엔 × mul. 작은 것은 every초마다 chance 확률로 운석탄 1개 */
const DASH={ on:true, t:1, mul:1.5, massExp:.5, cap:1.8, smallSpit:{every:3,chance:.25} };
/* 지구 긴장감 (디렉터 2026-12-20: 보통에서도 후반에 지구 10~30% 깎이게). 자동 조종 기준 0~10%, 사람 10~30%를 목표로 맞춤
   SURGE: 마지막 몰아치기. from 초부터 every 초마다 2~3방향(dirs)에서 동시에 n개씩(+ 인원당 perP개) 중거리에서 나옴
   XRUSH: 특수 운석 속도 배수, 흔들림 없이 지구로 곧장. 탱고도 빙빙 돌다 멈추지 않고 지구까지 옴(minR 0)
   EDMG: 지구에 닿았을 때 보호막 피해 % (특수 운석만, 나머지는 예전대로 size÷10×2) */
/* 다층 장갑 (디렉터 2026-12-20: 화력이 너무 세서 특수 운석이 다가오기도 전에 녹음 → 최소 생존시간 확보). 특수 운석(큰 것)만.
   장갑 n겹, 한 겹 체력 hp × 운석 레벨. 한 번 공격(같은 순간에 들어온 피해 전부)으로 한 겹만 깨지고 남는 피해는 버림(다음 겹으로 안 넘어감),
   한 겹이 깨지면 gap 초 동안 피해 안 받음. 장갑이 다 벗겨지면 핵은 제한 없이 피해(형질주입 모탄 피해가 살아남) */
const LAYERS={ on:true, gap:1.5, perMass:.8, tangoB:{hp:8}, drill:{hp:8}, spiral:{hp:8}, spike:{hp:5} };   /* 겹 수 = 질량 × perMass 반올림 (탱고 4·드릴 5·스파이럴 4·스파이크 4). 디렉터: 질량 연동, 겹 사이 무적 1.5초(보호막 재생 시간과 같음) */
/* 보호막 (디렉터 2026-12-20, 자탄 방탄을 '그럴듯한 무적'으로): 막이 있으면 자탄 thr발까지 표면에서 튕겨 나감(다른 운석을 맞힐 수 있음),
   thr+1번째에 막이 깨지고 open 초 동안 자탄 피해가 들어감, 그 뒤 regen 초 동안 막이 다시 차오름(이 동안도 튕김). 모탄·검은 막과 상관없이 들어가고 자탄 mother발 몫으로 셈.
   장갑 한 겹이 깨지면 바로 재생으로(한 번 깰 때 최대 한 겹). 스파이럴 정면은 막 무시. 예전 충격식 방탄(KARMOR)은 막이 있는 운석엔 안 씀 */
const KSHIELD={ on:true, show:false,   /* 디렉터 2026-12-22: 불꽃은 분열 무적(돌진)에만. 보호막은 막 모양 없이 튕긴 자리 불꽃 + 운석이 주황으로 달아오름. 자탄 튕김은 그대로 */ thr:{tangoB:20,drill:20,spiral:20,spike:8,mini:8}, open:.5, regen:1.5, mother:5, spread:.45,
  color:{tangoB:'#7fc8ff',drill:'#ffad5c',spiral:'#ff8fc0',spike:'#d9e2ee',mini:'#cfe3ff'},
  heatI:.3, heatC:'#8a6a92' };   /* 12-29 00:48 디렉터: 달아오름도 주황 말고 보통 운석 색(장밋빛 자주)으로, 은은하게 (예전 1.2, '#ff8a2a') */
// BAL-MET-001: 1인만 적용하는 시험 프리셋. hard 및 2~8인은 기존 LAYERS/KSHIELD 유지.
const METSOLO={
  easy:{layers:{tangoB:2,drill:3,spiral:2,spike:2},gap:.5,
    thr:{tangoB:8,drill:8,spiral:8,spike:3,mini:3},open:1.5,regen:1},
  normal:{layers:{tangoB:3,drill:4,spiral:3,spike:3},gap:.75,
    thr:{tangoB:12,drill:12,spiral:12,spike:5,mini:5},open:1,regen:1}
};
const PMULTI={ on:true, mode:'mix', count:'dist', perK:.5, sizeU:10, rings:8, gap:1, max:8, dmg:1, ring:true };   /* 12-31 12:21 디렉터 확정: 그림(거리) 기준 count 'dist' — 운석 안을 지나가는 1칸(gap)마다 한 틱, 틱당 자탄 30%. (count 'size' = 크기 ÷ sizeU 번, 비교용) */ /* 12-31 05:04 디렉터: mode 'mix' (기본) = 섞어쓰기 — 운석 안 gap 칸마다 한 틱, 틱마다 자탄 (처음 자탄 수 × perK, 최소 1) 개 씀. 두꺼울수록 연타, 깨지면 그만, 다 쓰면 끝 */ /* 12-31 04:57 mode 'kids' = 세모 모탄은 자탄 수로 관통 (자탄 하나 = 한 대, 깨질 때까지 쓰고 남은 것만 전진). 'gap' = 지나간 길이 gap 마다 한 대 (관통 붙은 다른 탄은 계속 이 방식) */
   /* 12-31 04:46 디렉터: 관통탄 다단 — 운석을 뚫고 지나가는 동안 gap 칸마다 한 대 더 (보통 운석 지름 3.5 → 2번 더, 큰 운석일수록 많이), 운석 하나에 최대 max번 */
const HOMEFX={ on:true, back:1, lead:false, leadMax:.6, reT:.1 };   /* reT: OPT-COMBAT-001 표적 다시 고르는 주기 (초), 0 = 매 프레임 */
//   /* HOME-002 (12-30 디렉터): 유도 표적 = 거리 × (1 + back × 뒤쪽 정도). 시뮬(아라 보통 90초×2): 예전 435깸·사거리 끝 소멸 89 → back 1 450·82.5 (back 2.5 403, 앞서 맞히기 lead 는 오히려 나빠 끔) */
const SWSPEND={ on:true, min:.25, pad:1.1, spray:[3,5] };   /* 12-30 23:22 디렉터: 검으로 잔돌 칠 때 깨는 데 필요한 만큼만 부스터탄 씀 (최소 한 칸 × min) = 절약형 (세모·별·태을). 23:55: spray 말(하늬·유노, 우리 망치는 원래)은 흩뿌림형 = 한 칸 다 쓰고 남은 힘은 오버댐 자탄 */
/* 12-30 23:55 디렉터: SQBLADE 유노 사각검 (터렛 잠그고 추가, 흩뿌림형) — 곧고 굵은 넓적 날, 손잡이 쪽 목(neckL·neckW), 끝은 네모나게 평평 */
const SQBLADE={ on:true, from:1, K0:400, K1:400, K:400, ease:1, neckL:.07, neckW:.55, bodyW:1.35 };
const XFIRE={ on:true, k:.9 };   /* RATE-002 교차 발사: 같은 종류 부착 총 n개는 (간격÷n)×k 지나야 다음 총이 쏨 → 엇갈려 연사 */
const HNCAP={ on:true, rK:2.5, exp:2, earthR:6.5, maxOnly:true };   /* 12-29 디렉터·GPT 제안: 하늬 회오리 반경 상한 = 지구 반경 × rK (넘친 성장분은 피해 배수 (R/상한)^exp 로), maxOnly = 회오리 여러 개 겹쳐도 끌림은 제일 센 것 하나만 (감속은 원래 안 겹침, 피해는 겹침) */
const CRUSH={ on:true, hold:.5, base:.4, ovFull:.35, dps:1.6, tick:.5, ringC:'#e8b6a0' };   /* CRUSH-001 (12-30 디렉터): 끌림(태을·하늬 회오리)으로 눌린 운석끼리 갈림. hold 끌림 뒤 눌림 유지 초, ovFull 반경 대비 이만큼 겹치면 최대, dps 초당 피해(×√무게비), tick 이만큼 모이면 한 번에 피해 */
const BSHIELD={ on:true, r:1.6, wK:1, alpha:.35, push:9, self:3 };   /* 12-30 11:48 디렉터: 검 쓰는 말 얇은 쉴드 — 반지름 r, 두께 = 검 선 두께 × wK, 몸에 닿은 운석은 push 로 밀려나고 체력은 안 깎임, 말은 self 만큼 살짝 튕김 */
const COLL={ on:true, cell:6, rK:.85, bounce:.35, vMin:4, dmgK:.25, pairCd:.3, chain:2, max:60, ringC:'#c9a88a' };   /* COLL-001 (12-29 디렉터): 운석끼리 부딪힘. rK 닿는 반경 배율, bounce 튕김(0~1), vMin 이 상대 속도부터 피해, dmgK 피해 = (속도−vMin)×dmgK×√(상대 무게/내 무게), pairCd 같은 쌍 재충돌 간격, chain 튄 덩어리가 깨뜨릴 수 있는 횟수, max 한 프레임 쌍 상한 */
const MSPLIT={ on:true, from:{50:[30,10,10],30:[10,10,10]}, crust:true, hpK:.6, spK:1.15, velKeep:.6, spread:2.5, kick:11, hitPush:7, spinK:2.5, cap:90 };   /* 12-29 21:40: kick 3.5→11(사방), hitPush 7(맞은 방향으로 더), spinK 회전 ×2.5 */   /* SPLIT-001 (12-29 디렉터): 보통 운석 분열 — 큰(50) → 30+10+10, 보통(30) → 10×3, 10은 마지막. 쪼개진 덩어리도 껍데기(th 2)부터, 체력 = 크기/10 × hpK × 두께 × 레벨. 운석 수 cap 넘으면 안 쪼개짐 */
const SURGE={ on:true, from:240, every:12, dirs:[2,3], n:3, perP:.5, band:'mid', innerR:[16,20] };   /* band 'inner' = 말들이 지키는 고리 안쪽(innerR, 지구에서 16~20)에 분홍 경고 뒤 나옴 */
const XRUSH={ sp:1.35, direct:true };
const EDMG={ tangoB:5, drill:5, spiral:5, spike:4 };   /* MON-003: 운반선이 지구 가까이 오게 되면서 10→5 */   /* 보호막·장갑으로 지구 가까이 오게 되면서 20→10 (자동 조종 8인 세모에서 드릴 3개가 60% 깎음) */
/* 운석탄 (디렉터 2026-12-20, 슈팅 게임처럼): 운석이 깨질 때 지구 쪽으로 탄을 뱉음. 총알은 통과(못 깸), 검·망치 같은 근접 특수기로만 깸, 지구에 닿으면 edmg % 피해.
   from 초부터, 종류별 뱉을 확률 chance, 뱉는 개수 n, 느린 속도 sp, 동시에 떠 있는 최대 cap(넘으면 안 뱉음) */
const RVB={ on:true, from:120, chance:{large:.2,heavy:.3,mini:.3,special:1}, n:{special:3,other:1}, sp:5, r:.55, edmg:.5, cap:8,
  rate:3, rateP:1, burst:3 };   /* 1분에 뱉을 수 있는 양 = rate + 인원×rateP (모아둘 수 있는 최대 burst), 캐릭터마다 깨는 양이 달라도 지구 피해가 비슷하게 */
/* 특수 운석 일정표 (MON-002 §4·§5): 한 판(300초) 동안 종류마다 per × 인원수 번. 시간대별 비율 bands [시작, 끝, 비율]로 나눠 뿌림(반올림으로 빠지는 종류 없게),
   lastAt 초 뒤엔 새로 안 냄(끝나기 전에 못 잡는 운석 방지), 같은 종류 연달아 안 나오게 섞음, 방향은 8방향을 돌아가며.
   maxAlive: 동시에 살아 있는 최대 (종류별·전체), 막히면 retry 초 뒤 다시. weight: 특수 운석 하나를 보통 운석 몇 개로 칠지(그만큼 보통 운석을 덜 냄, 부하 관리) */
const METPLAN={ per:{tango:1,spike:1,drill:1,spiral:1},   /* 종류 목록 (값은 안 씀). MON-003 ×1.5 → DIF-001 ×1 → 아래 head 로 바뀜 */
  head:{easy:1,normal:2,hard:3},   /* 디렉터 12-23 저녁: 쉬움 2→1 · 보통 3→2 · 어려움 4→3. 1인당 4개는 특성 넣을 때 헬 모드로 */   /* DIF-001 (디렉터 2026-12-23: 1인 쉬움 지구 2% 남기고 깸, 막판 특수는 못 막음): 1인당 특수 운석 수. 총수 = head × 인원, 4종에 고르게 (나머지는 무작위 종류) */ bands:[[0,60,0],[60,120,.15],[120,180,.25],[180,240,.25],[240,300,.35]], lastAt:270,
  maxAlive:{tango:3,spike:3,drill:3,spiral:3,all:7}, retry:3, weight:3 };
/* 스튜디오 캐릭터 모델 (ui/toon.js · mixer.js): 캐릭터 번호(말 순서) → {url GLB, scale, x·y·z 말 옆 자리, ry 돌림, anim 춤 이름, head 머리 뼈 이름(얼굴 SDF용),
   mats:{재질이름:{kind:'face'|'hair'|'skin'|'cloth', ramp, rampRow, ilm, sdf, shadow, rim, rimI, spec, specI, step, soft}}}. all = 모두에 같은 모델 (시험용). 아직 비어 있음 */
const CHARMODEL={};
/* 뮤직 펄스 (ui/pulse.js): 지구 보호막(반지름 shieldR, 평소 밝기 shieldA, 북 칠 때 밝아짐 shieldPulse·커짐 shieldGrow, 빛 띠 속도 waveSp)
   말 파문(밑 무늬 고리 커짐 haloGrow, 물결 고리 ripR0→ripR1 · ripLife 초 · 진하기 ripA · 내 말 최소 간격 ripGap, 다른 말 ripGapAI · 한꺼번에 최대 ripMax) */
const PULSE={ on:true, shieldR:7.35, shieldColor:'#7fe0e6', shieldA:.32, shieldPulse:.55, shieldGrow:.025, waveSp:2.6,
  bump:.9, hop:3.2, spring:90, damp:9, ewR:1.9, ewLife:.9, ewA:0,   /* 파동 고리(훌라후프)는 뺌 (사용자) */   // 비트 들썩(커짐 bump·튀어오름 hop, 스프링 세기·감쇠) · 파동 고리(지구 반지름의 ewR 배까지, ewLife 초, 진하기)
  haloGrow:.14, ripR0:1.3, ripR1:3.6, ripLife:.75, ripA:.45, ripGap:.3, ripGapAI:.7, ripMax:16 };
/* 스펙트럼 눈금 (pulse.js 아래쪽): eqN 지구 둘레 막대 수, 길이 eqMin~eqMax, 굵기 eqW, 부드러움 eqSmooth, 색 위 eqHi(청록)→아래 eqLo(보라)
   말 둘레: eqUN 개, 반지름 eqUR, 길이 eqUMin~eqUMax, 굵기 eqUW · 붙인 카드 튀는 높이 cardHop, 빨리 가라앉는 정도 hopK */
Object.assign(PULSE,{ eq:false,   /* 눈금은 미룸 (사용자: 컨펌 여력 없음, 코드는 남겨둠) */ eqN:64, eqMin:.9, eqMax:3.2, eqW:.13, eqSmooth:16,   /* 평소 높이 eqMin 으로 모두 같음, 음 울리면 eqMax 만큼 더 일어남 */
  eqLoM:36, eqHiM:96, eqSpeed:1.6, eqWidth:.12, eqDecay:1.6, eqWaveT:1.4,   // 음 높이 범위(MIDI) → 물결 출발 자리, 물결이 아래로 가는 속도·폭·사그라듦
  eqHi:'#5eead4', eqLo:'#7b78ff',
  eqUN:32, eqUR:2.35, eqUMin:.35, eqUMax:1.3, eqUW:.08, cardHop:.55, hopK:7 });
/* VUL 윤슬 반짝이 (취약) — ABL-002 2단계 (디렉터 12-24). k: 한 번 묻을 때 1% × √모탄 자탄 수, cap 상한 30%, hold 안 맞힌 뒤 털리기 시작하는 초, decay 초당 털리는 양,
   tick 계속 닿아 있을 때 다시 묻는 간격(초), lineR 별자리 선 잇는 거리 상한, lineW 선 그림 반폭, lineHit 선 닿는 폭, anchor 윤슬 가드가 박치기한 운석에 꽂힌 앵커가 별자리에 남는 초, spark 상한일 때 운석 하나 반짝이 점 수, sparkSize 점 크기 */
const VUL={ k:.01, cap:.3, hold:2, decay:.1, tick:.3, lineR:22, lineW:.09, lineHit:.6, anchor:4, spark:20, sparkSize:2.6, sparkMax:1200, lineMax:24 };
/* STARMINE 윤슬 파편 지뢰 (12-24 18:36 디렉터): 검이 가득 찬 뒤 넘친 부스터 탄을 per(검 한 대 몫 대비)만큼 모아 검 끝 길목에 gap 간격으로 떨굼, 최대 max개, life 초.
   운석이 touch 안으로 가까이 오면 터짐 (12-24 19:08 디렉터: 근처 오면, 별 모탄 모양, 지뢰끼리 별자리 선): 반경 R 안 운석에 반짝이 + 별 파편 자탄 (모은 탄 × kidK) */
const STARMINE={ per:.5, gap:3, max:10, life:12, size:1, touch:3, R:4, kidK:.5 };
/* TRAIN 유노 가드 = 기차놀이 (ABL-002 3단계, 12-24 디렉터: 옛 분신 기차 되살림). 부스터 놓을 때마다 그때 게이지(min 이상)를 담은 분신 칸이 말이 지나온 길을 줄줄이 따라옴 (CHG.trainFirst·trainGap), 최대 max 칸.
   내가 쏠 때 칸마다 산탄만 같이 쏨 (한 발 CHG.cloneCost), 게이지가 CHG.cloneLow 이하면 가까운 운석으로 가서 산탄 파열 (cloneBlast). 짧게 끊은 부스터 = 한 발 쏘고 파열 */
const TRAIN={ max:8, min:.05 };
/* SIA 시아 (ABL-002 4단계, 12-24 디렉터). band 와류 띠(비행운) 남는 초 (12-25 00:57 디렉터: 날개 끝 트레일 두 줄 (선 반폭 lineW), 좌우 날개 끝(bandW)에서 시작해 spread 초당 비율로 좌우로 벌어지며 사라짐, 두 줄 사이가 와류, 닿은 운석은 metPush/질량 으로 비행운 방향으로 밀려 진행 방향이 바뀜(드릴 제외)), bandW 띠 반폭, bandPer 시아 지뢰 검기 띠는 합친 지뢰 하나 더마다 반폭 × (1 + bandPer), flow 결 흐르는 빠르기, bend 자탄이 띠 방향으로 휘는 빠르기(초당), bandMax 동시 띠 최대, bandStep 띠 점 간격, bandPts 띠 하나 점 최대 (12-25 디렉터: 곧은 줄 대신 실제로 지나간 길 따라, '<' 결 + 양옆 세로선).
   검 (20:49 디렉터 변경): 넘친 부스터탄 → 관통 지뢰 (STARMINE 규칙, 서로 링크). 운석이 근처 오면 링크된 지뢰를 gatherSp 속도로 끌어모아(최대 gatherT 초) 합쳐 관통 검기 발사. spearSp 속도, spearL 길이, spearW 맞는 폭, dmgK 꿰뚫은 운석마다 피해 = 합친 탄 × dmgK, kidK 끝에서 관통 자탄 = 합친 탄 × kidK.
   가드: 꿰뚫고 escThrough 더 지나갔다 되돌아옴. 터렛: 쏘는 간격 × turCdK (느림), 겨누는 거리 × turRgK, 자탄 사거리 × turLifeK (길게).
   20:59 디렉터: 가드 = 말 뒤 길을 줄줄이 (첫 trailFirst, 간격 trailGap, 뒤로 갈수록 크기 −trailTaper, 최소 trailMin) 마우스 트레일처럼, 운석 보면 꿰뚫고 제자리로.
   터렛 탄 지원: turLink 안 터렛끼리 링크, 쏠 때 링크된 쉬는(겨눌 운석 없는) 터렛이 한 발 값 × turShare 씩 탄을 보내 함께 쏨 */
const SIA={ band:1.6, spread:1.2, metPush:40, lineW:.07, bandW:1.2, bandPer:.3, bandStep:.8, bandPts:64, flow:4, bend:6, bandMax:30, gatherSp:45, gatherT:.5, spearSp:70, spearL:44, spearW:1.2, dmgK:.6, kidK:.5, escThrough:6, turCdK:2, turRgK:1.5, turLifeK:1.6, trailFirst:3.5, trailGap:2.2, trailTaper:.12, trailMin:.45, turLink:24, turShare:1 };
/* TAE 태을 (ABL-002 5단계, 12-24 디렉터). 자력 칼: 부스터 중 검 끝 swR 안 놀고 있는 내 자탄을 pullSp 로 끌어와 grab 안에서 모음 (운석도 metSp/질량 으로 검 끝 swStop 밖까지, 한 번 잡히면 hold 초 동안 놓거나 멀어져도 계속 끌림, 끌리는 운석마다 자력선 최대 lineMax),
   최대 swFull 개까지 모으고 부스터를 놓았다 다시 누르면(swMin 개 이상) 가까운(shotL 안) 운석 쪽으로 자탄 덩이 발사(shotSp) (21:52 디렉터: 자동 발사 → 다시 누를 때) → 맞거나 끝에서 폭발 + 모은 자탄 × kidK 를 사방으로.
   자성 띠: 부스터 중 bandR 안 운석을 띠 바깥 + bandStop 에서 멈추게 끌어옴, 띠 + grindW 에 닿은 운석은 tick 마다 grind × (1 + 띠 자탄 비율) 피해.
   큰 운석(반지름 bigR 이상)이 띠 + bigZone 안이면 부스터를 놓았다 한 번 더 누를 때 fling/질량 으로 날림 + flingDmg.
   자성 포탑: turR 안 놀고 있는 내 자탄을 빨아들여 개당 탄통 × turGain 충전(최대 탄통 × turCap), turR 안 운석을 turMetSp/질량 으로 turStop 밖까지 끌어옴 (23:42 디렉터: 잘 보이게 세게 + 자력선) */
const TAE={ swR:18, grab:1.2, pullSp:30, metSp:12, hold:1.2, lineMax:60, lineW:.1, turMetSp:9, swStop:2, swFull:24, swMin:4, shotL:30, shotSp:40, kidK:1, bandR:22, bandStop:1, grindW:1.2, grind:1.5, bigR:2.2, bigZone:3, fling:60, flingDmg:6, turR:14, turGain:.01, turCap:1, turStop:3 };
/* HN 하늬 (ABL-002 6단계, 12-25 09:17 디렉터). 넘친 부스터탄(가드 게이지·검이 다 찬 뒤) → 강화 (최대 탄통 × cap). 가드가 때리거나 검이 때리면(같은 운석 swCd 초에 한 번) 그 자리에 분홍 흡인원 = 하늬 모탄 회오리 (크기 g0),
   강화량만큼 검 바깥·가드 테두리에 분홍 줄이 최대 lines 줄 생김 (12-25 09:23 디렉터: 수리검 표시 대신), 줄이 많을수록 흡인원 크기 g0 × (1 + gK × 줄/lines) (10:00 디렉터: 범위가 작음 → 3줄이면 반지름 ≈13.6, 터렛 최대 16보다 약간 작게), 때릴 때마다 강화를 탄통 × use 씀. 나눠 때리는 몫: 가드 = 가드 자탄 × kidK, 검 = swKids. 끌어당기지는 않음 */
const HN={ cap:1, use:.25, lines:3, g0:1.5, gK:10, kidK:1, swKids:3, swCd:.5 };
/* URI 우리 (ABL-002 7단계, 12-25 10:00 디렉터). 실드 꼭짓점(정면 ± vTol 라디안 안 6곳)에 닿으면 그 꼭짓점 쪽으로 홈런 (검 홈런 속도 × vSp ÷ 질량).
   넘친 부스터탄 → 강화 (최대 탄통 × cap), 강화량만큼 실드·검 테두리 줄 최대 lines, 줄이 있을 때 부딪히면 꽝 (폭발 크기 lineG, 줄 하나 몫씩 씀, 같은 운석 .4초에 한 번).
   가드: 한 대째 폭탄 심고 두 대째 터뜨림 (bombG), 폭탄 심긴 운석이 깨져도 터짐, 가드가 부서질 때도 꽝 (dieG), 가드는 폭탄 심긴 운석을 prefer 만큼 더 가깝게 쳐서 먼저 노림 */
const URI={ vTol:.36, vSp:.8, cap:1, lines:3, lineG:5, bombG:9, dieG:5, prefer:8 };
/* CC 8단계 공통 (디렉터 12-24 확정, 12-25 11:12): 모탄 효과(맛보기) 세기 = √모탄 자탄 수 × 아래 계수, 특수기·터렛 = × spK (12-25: 일단 2배). res 난이도별 CC 배수 (후보: 하드 .8 · 헬 .6).
   은아 슬로우 slowK × √n 씩 쌓임 (최대 slowCap), slowHold 초 뒤 초당 slowDecay 풀림. 여울 정지 stopK × √n ÷ 2 초, 멈춤 중·풀린 뒤 stopImm 초 면역.
   유노 밀치기 pushK, 우리 날리기 launchK (× √n ÷ 무게), 태을 당김 pullK (맞은 운석 쪽으로 pullR 안 주변). 시아 모탄 와류 siaMom 초.
   터렛: turOwn 이면 평소 자기 모탄만 (CC 본편), 마지막 한 발만 주입·섞기 전부. 유노 마지막 한 발 밀어내기 = yunoLast 단계 */
const CC={ spK:2, res:{easy:1,normal:1,hard:.8,hell:.6}, slowK:.01, slowCap:.5, slowHold:2, slowDecay:.15, stopK:.1, stopImm:1, pushK:1.2, launchK:1.5, pullK:.8, pullR:5, siaMom:.6, turOwn:true, yunoLast:4 };
/* HP-001 말 체력 (디렉터 12-25 17:07~17:18). max 칸, 맞으면 inv 초 무적 + bounce 속도로 튕김, 지구 중심 regenR 안이면 regenT 초마다 한 칸 회복,
   다 깎이면 카드 한 장 자동으로 빠지고(deathCard) respawn 초 카운트다운 뒤 지구 옆(minR + spawnR)에서 부활 (reviveInv 초 무적). barZ 체력 줄 위치(말 아래쪽). 이지는 예전처럼 안 맞음 */
const HPCFG={ on:true, deathCard:true, max:4, inv:1.2, bounce:16, regenR:25, regenT:4, respawn:5, spawnR:4, reviveInv:2, barZ:2.1 };
/* MATK 운석이 말 공격 (시험 스위치, 테스트 패널 '운석이 말 공격'). 특수 운석만: 말이 aggroR 안이면 chargeSp 로 돌진.
   ① fastEvery 초마다 telT 초 빨갛게 → fastSp 빠른 탄 ② spitEvery 초마다 돌 spitN 개 (spitSp 로 퍼짐) → seekT 초 무적으로 목표 찾고 → rvbSp 로 날아옴 (seekR 안 말).
   k 난이도별 공격 빈도 배수 (이지 0 = 돌진만). 끄면 운석탄은 예전처럼 지구로 */
const MATK={ on:true, aggroR:22, chargeSp:4, telT:.5, fastEvery:4, fastSp:24, spitEvery:6, spitN:3, spitSp:4, seekT:.7, seekR:45, rvbSp:9, k:{easy:0,normal:1,hard:1.5} };
/* AIDODGE AI 친구 피하기: 운석탄 rvbR · 특수 운석 metR(+반지름) 안이면 옆/바깥으로 k 만큼 비켜 감, 세기 제곱이 boostAt 넘으면 부스터 */
const AIDODGE={ rvbR:9, metR:7, k:10, boostAt:30 };
/* YUNOG 유노 가드 (12-25 22:25 디렉터): 둘레 가드 최대 max, 다 찬 뒤 게이지를 또 채우면 강화가 적은 무사부터 강화 (최대 powMax), 강화 무사가 박치기하면 산탄 (유노 탄 양 × volK) */
const YUNOG={ max:4, powMax:3, volK:1 };
/* 12-25 23:23 디렉터 UI: SLOWMO 업글판이 떠 있는 동안 게임 시간 × k. HAND 자전 핸들 — 테 반지름 r (패드 그림 단위, 예전 84), 위아래 각 ±ang° (예전 42), 잡는 범위: 가운데서 R×hitX 바깥 · 위아래 R×hitY 안 (예전 .5·1.05) */
const SLOWMO={ on:true, k:.25 };
const HAND={ r:100, ang:26, hitX:.95, hitY:.55 };
/* 12-26 11:27 디렉터: ARA 오각 방패 물속 장판 — 반경 = 방패 반경 × R, 장판 안 운석 슬로우가 초당 rate씩 cap까지 쌓임, 늘린 슬로우 1당 탄 = 한 대 몫 × cost, 운석마다 쓴 탄이 한 대 몫 × per 모이면 유도 자탄 (모은 탄 몫 × kidK), fan 퍼짐, sp 속도, life 초 */
const ARA={ R:1, rate:1.2, cap:.6, cost:1, per:.5, kidK:1, fan:.25, sp:14, life:1.6, alpha:.14, dmg:1, dmgT:.4 };   /* dmg·dmgT (12-30 11:48 디렉터): 장판 안 운석·운석탄에 자탄 피해 1을 .4초마다 */
/* 12-26 20:16 디렉터: HITRING 타격 띠 원 — 자탄(kid*): 운석 테두리에서 kidR×∛자탄수 만큼 퍼짐, 두께 kidW(반지름 비율), kidT초, 진하기 kidA, 한 프레임 kidMax개까지. 모탄(mot*): motR×∛탄무게(최대 motCap) 만큼, 두께 motW, motT초, motA. pool = 미리 만드는 판 수 */
const HITRING={ on:true, ringW:.1, kid0:.15, kidR:.9, kidW:.1, kidT:.22, kidA:.8, kidMax:8, mot0:.25, motR:1.9, motCap:1, kidCap:1, exp:0, motW:.1, motT:.32, motA:.9, spCd:.15, sp0:.4, spR:3.8, spT:.4, frameMax:14, pool:64 };   /* 12-27 12:26 디렉터: 대중소 — 자탄 소(0.15→0.9) · 모탄 중(0.25→1.9) · 특수기 대(0.4→3.8), 무게 안 따짐. 모두 한 번에 그림(인스턴스 하나), 두께 ringW */
/* 12-26 22:03 디렉터: HITFEEL 타격감 — 맞은 운석: 밝게 번쩍(white = 원래 색 밝기 +비율, 12-26 23:28부터 흰색 대신 원래 색 그대로 밝게, 초당 fade씩 빠짐) + 찌그러짐(sq = 크기 줄어드는 비율, 튕기듯 wob번 출렁) + 맞은 반대쪽으로 흔들림(shake 거리). T초. 자탄·모탄은 (묶인 자탄 수·탄 무게)^exp 배(최대 cap). max* = 한도. 탱고 핵 = core, 껍질 튕김 원 색 deflC */
const HITFEEL={ on:true, kid:{sq:.06,white:.2,shake:.06,T:.14}, mot:{sq:.1,white:.5,shake:.14,T:.22}, sp:{sq:.18,white:.5,shake:.25,T:.26}, core:{sq:.3,white:.8,shake:.4,T:.34}, cap:3, exp:.42, maxA:.32, maxW:.8, maxS:.45, wob:2.5, fade:4, coreC:'#ffd166', deflC:'#8fd3ff' };
/* 12-27 20:52 디렉터: PITCHCFG ▼ 정지 사격 때 기수 숙임 — deg도만큼 앞으로 숙여 콕핏이 정면(쏘는 쪽)을 봄, smooth 빠르기, lift 숙인 만큼 들어올림(바닥 안 파고들게), pilot 사람은 숙임의 이 배만큼 반대로 젖힘(1 = 똑바로 섬). BSTRETCH 모탄 늘이기 — 날아가는 방향 long배, 옆 side배 */
const PITCHCFG={ on:true, deg:75, smooth:10, lift:.6, pilot:1.15 };
const BSTRETCH={ on:true, long:1.6, side:.7, full:20, turn:18 };   /* 12-27 22:10: 실제 움직인 길 따라 방향(turn = 방향 따라가는 빠르기), 초당 full 이상 움직이면 다 늘림, 느리면 덜, 멈추면 안 늘림 */
/* 12-28 18:05 디렉터: URIBLADE 우리 육각검 — from(60%)까지는 곧게(K0), 그 뒤로 끝까지 따라오는 빠르기를 K까지 서서히 낮춰 샴시르처럼 자연스럽게 휨. 끝 hexL 길이 비율 동안 폭을 hexW까지 비스듬히 줄여 육각 모서리 */
const URIBLADE={ on:true, from:.6, K0:400, K1:60, K:14, ease:.7, hexL:.08, hexW:.5, flareL:.1, flareW:1.9, flareEase:2.2 };   /* 60% 지점부터 K1에서 K까지 (ease<1 = 초반부터 서서히 휨). 12-28 18:42: 끝 쪽 좌우 가시 — flareL 동안 폭이 flareW배까지 휘듯 퍼졌다가(flareEase) hexL 동안 hexW로 깎임 */
/* 12-28 18:20 디렉터: HNBLADE 하늬 검 — 휨은 우리 검과 같은 방식(from부터 서서히). 폭: 손잡이 쪽 neckL 동안 neckW, spikeAt에서 spikeW로 십자 가시, spikeBack 동안 1로 돌아옴, 끝 tipL 동안 뾰족하게 */
const HNBLADE={ on:true, from:.6, K0:400, K1:60, K:14, ease:.7, neckL:.08, neckW:.5, spikeAt:.13, spikeW:2.4, spikeBack:.05, tipL:.2 };   /* 가시가 말 몸에 가리지 않게 13% 지점 */
/* 12-28 18:29 디렉터: TAEBLADE 태을 검 — 우리 검처럼 굵게(WPNVIS.width 6 = .15) 곧게(from 1 = 끝까지 안 휨). 끝을 팔각 반쪽 모양으로 파냄: 다섯 줄 중 가운데 줄은 길이의 notch만큼, 그 옆 줄은 notch×lane[1]만큼 일찍 끝나고 바깥 두 줄은 끝까지 (갈라진 끝) */
const TAEBLADE={ on:true, from:1, K0:400, K1:400, K:400, ease:1, notch:.14, lane:[1,.55,0] };
/* OPT-VIS-001 (12-28 19:04 디렉터): 2차 비교 스위치 — judge 묶음 자탄 바닥 판정 원 보이기, trN 모탄 잔상 길이(32 → 16 시험), trailShadow 모탄·부스터 잔상 그림자 (자탄 그림자는 PERF.kidShadow). 기본값 = 지금 모습 */
const OPTVIS={ judge:true, trN:32, trailShadow:true };
/* BG-001 (12-28 21:35 디렉터): 배경 깊이층 — 남청색 바탕, 말마다 성운 색(저채도 군청·청록·보라·저자주), 고른 말의 행성 하나를 화면 가장자리에 크게, 별 2층, 가끔 어두운 별똥별.
   p* = 바닥과 같이 움직이는 정도(작을수록 멀어 보임): 성운 < 행성 < 먼 별 < 가까운 별. 그림은 처음 한 번만 그리고 위치만 옮김 (발열). 🔥 '배경 깊이층'으로 끄기 */
const BGCFG={ on:true, nebRes:1024, nebSize:320, nebBlobs:9, nebA:.78, nebOp:.72,   /* 12-28 23:41 디렉터: 고슬고슬한 바닥 결이 더 보이게 (.85→.72) */ nebDots:0,   /* 12-28 23:08 디렉터: 성운 그림에 박힌 별점이 해상도 낮고 성운 흐름 따라 옆으로 흘러서 뺌 (별은 둥근 별 층만) */ nebDark:.42, nebCon:1.15, nebTC:1.7, nebKnee:.34, nebKneeS:.4, floorGain:.72,   /* 12-28 23:50 디렉터: 바닥 전체 밝기 .82배 */   /* 12-28 22:55 디렉터: 구름 텍스처 대비 1.7배, 밝기 .34 넘는 부분은 .4배로 눌러 하얗게 뜨지 않게 */   /* 12-28 22:53 디렉터: 구름 색은 .55배 어둡게, 바닥+성운 콘트라스트 1.25배 (뿌연 것 없애기) */ nebDrift:.006, pNeb:.1,   /* 12-28 22:21 디렉터: 밑층 가스 구름이 더 잘 보이게 — 바닥 그림에 성운을 nebOp만큼 섞음 (바닥을 투명하게 하면 판 이음매가 띠로 보여서), 성운 흐름 4배 빠르게 */
  planetOn:false, planetOp:.85,   /* 12-28 22:53 디렉터: 작은 행성도 납작해 보여서 뺌 (나중에 메쉬로) */   /* 12-28 22:21: 큰 사실적 행성 빼고, 바깥 판(반지름 62~90) 위에 고정해서 지구보다 작은 납작한(플랫·각진 면) 행성 여러 개 (달은 지구 옆에 이미 있어서 뺌) */
  planetList:[ {s:4.6,a:'#c9a27e',b:'#8e6a5c',band:'#e0c39c',at:[-64,-40]}, {s:3.8,a:'#d2bf92',b:'#9a8566',ring:'#e6d8b2',ringTilt:.35,ringFlat:.3,at:[60,-48]},
    {s:2.6,a:'#8fc9cf',b:'#5a8ea0',ring:'#bfe6e8',ringTilt:1.3,ringFlat:.3,at:[78,-8]}, {s:2.4,a:'#5a78c0',b:'#33468a',at:[-80,10]},
    {s:1.6,a:'#b5624e',b:'#7a3a3a',at:[-22,-74]}, {s:1.8,a:'#d8c79a',b:'#a08a6a',at:[30,-66]}, {s:1.2,a:'#a39b98',b:'#6a6270',at:[-58,56]} ],   /* 목성·토성·천왕성·해왕성·화성·금성·수성 */
  starSpan:160, starLayers:[   /* 12-28 23:24 디렉터 참고 사진: 별 훨씬 많이, 대부분 작고 어둡게 몇 개만 밝게, 층 3개 + 맨 앞층은 빠르게 지나감 */
    {n:7000,size:1.0,op:.42,c:'#9fb8ff',c2:'#d8e6ff',bMin:.3,pow:2.4,p:1},   // 먼 별: 촘촘한 가루, 화면 따라 천천히
    {n:1300,size:1.5,op:.45,c:'#c4d6ff',c2:'#9ff0ff',bMin:.35,pow:2,p:1.2},    // 중간 별
    {n:160,size:2.1,op:.38,c:'#ffffff',c2:'#bfefff',bMin:.45,pow:1.6,p:1.5,y:.3}],   // 12-28 23:50 디렉터: 바닥보다 느리면 바닥 위에선 말 따라오는 것처럼 보임 → 바닥 기준으로 반대로: 먼 별=바닥에 붙음(1), 중간 +.2, 앞층 +.5배 (12-28 23:32 디렉터: 2.4배는 어지러움, 다들 너무 밝음 → 밝기 전부 낮춤)
  shootT:1.1, shootLen:9, shootOp:.45, shootGap:[8,16],
  theme:{0:['#2650b0','#2f9cbc','#5a4aa8'],1:['#2650b0','#2fa0b8','#3e62b8','#7a4a9a'],2:['#2fa0c0','#2a7a9a','#4a5ab8'],3:['#2650b0','#7a3e8e','#a04a7a'],4:['#7a3e8e','#5a46a8','#b05a82'],5:['#5a46a8','#8e4a7a','#c0705a'],6:['#2650b0','#5a46a8','#2f8fae'],7:['#7a3e8e','#44309a','#b0506a']} };   /* 12-28 22:45 디렉터: 밑층 더 화려하게 — 색 하나씩 더, 진하게, 성운 속 작은 별점 */
/* 12-28 22:11 디렉터: METCORE 보통 운석 몸 색 (위 살구 → 아래 장밋빛 보라). 특수운석 4종 핵·몸통·스파이럴 코도 이 색으로 */
const BSPIN={ mode:'roll', flat:[3,4], trailAtBullet:true };   /* 12-29 11:40 디렉터: 날아가는 방향 축으로 좌·우 롤링(탄마다 방향 무작위), 수리검(3)·별(4)은 팽이처럼 납작 회전 + 늘어나지 않음. mode:'old' = 예전 덤블링 */   /* 12-29 10:28 디렉터: yaw = 탄이 뒤로 구르지 않고 좌·우로 팽이처럼 돎(탄마다 방향 무작위), trailAtBullet = 모탄 꼬리를 탄 높이에 (예전 .5라 어긋나 보임) */
const GAUGE2={ on:true, gap:7, w:4, gapDeg:5, order:'cols', colCell:20, colPad:14, colGapK:2.6, colTop:.22, colBand:2.5,   /* 01-01 디렉터: order 'cols' = 오른쪽 세로 장착줄·주입줄 + 장착 시작 칸 테두리·선·띠 */ icon:11, iconOff:11, gridGap:26, gridPad:12, gridMax:24 };   /* order: 'grid' = 핸들 옆 8×4 칸에 주입 순서 전부 (12-29 09:41), 'arc' = 경험치 바 위 종류별 (08:54), false = 끔 */   /* 12-29 03:24 디렉터: 목표원 게이지 4줄 → 2줄. 1줄(R+7) = 테두리 3등분: 위 탄(노랑) · 왼쪽 부스터 탄(보라) · 오른쪽 부스터(주황), 2줄(+gap) = 위 반원 경험치(청록). gapDeg 칸 사이 틈. on:false면 예전 4줄 */
const PULLFX={ on:true, r0k:.8, T:.4, a:.5, cd:.4 };   /* 12-29 03:13 디렉터: 태을 당김 범위(CC.pullR) 표시 — 당김이 들어갈 때 맞은 운석 자리에 태을색 원이 pullR×.8 → pullR로 .4초 퍼짐, 운석마다 .4초에 한 번 */
const MIXFX={ on:true, bandMin:.35, cc:true, att:true };   /* att (12-29 08:46): 부착 총도 복합탄 — 주입 순서에서 자기보다 뒤에 들어온 효과만 (본체 종류=맨 앞이라 전부, 주입 안 한 종류는 그냥 탄) */   /* cc (12-29 02:21): 섞은 종류의 군중제어 효과도 확률 √비율로 */   /* 12-29 02:09 디렉터: 주입으로 섞은 종류의 모탄 효과도 복합 모탄에 — 세모 섞임 → 와류(굵기 √비율, 최소 .35), 별 섞임 → 맞힐 때 반짝이(확률 √비율). on:false면 예전처럼 본체 탄 종류만 */
const METCORE={ top:'#ecd6c4', bot:'#c08a9c', mul:1 };   /* 12-29 01:01: 재질을 보통 운석과 같게 바꿔서 색도 보통 운석 핵 색 그대로 (그 전 00:25엔 #c4a0b2→#6e5478 ×.62로 눌렀었음) */   /* 12-29 00:25 디렉터: 특수운석 핵이 하얗게 떠 보임 → 보통 운석 겉껍질 색(살짝 밝은 장밋빛 → 진한 자주)으로, 보통 운석처럼 ×.82로 눌러줌 */
