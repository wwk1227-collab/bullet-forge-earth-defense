// 시작: 공용 도우미, 탄 선택 버튼, three.js 확인
// 배치 규칙은 AGENTS.md
const $ = s => document.querySelector(s);
let sel = 0, lastInput = -1e9, STRESS=false, INJ=0, CAP=0, INST=true, GRIDON=true, MCOUNT=6, LOW=false;
const row = $('#row');
row.innerHTML = TYPES.map((t,i)=>`<button data-i="${i}" style="--c:${t.c}" aria-pressed="${i===0}"><i></i>${t.n}</button>`).join('');
/* PICKED: 고르기 화면에서 직접 고르면 켜짐 → 손 안 대고 있을 때 도는 자동 시연이 고른 말을 바꾸지 않음 (세모 골랐는데 수리검 되던 버그) */
let PICKED=false;
function setSel(i){ sel=i; if(typeof artSel==='function') artSel(i); row.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed', +b.dataset.i===i)); }
row.addEventListener('click', e=>{ const b=e.target.closest('button'); if(!b) return; setSel(+b.dataset.i); lastInput=performance.now(); });
const G=()=>1+.25*INJ;
const volOf=t=>BASE_V[t]*G();
const lives=t=>Math.max(1,Math.floor(volOf(t)));
const g25=()=>Math.pow(G()/7.25,RANGE_EXP);
const boomR=()=>R25_BOOM*g25(), gravR=()=>R25_GRAV*g25(), gravDur=()=>DUR25_GRAV*g25();
const kidsFor=t=>Math.max(1,Math.floor(volOf(t)));
let RL_DELAY=1, KCAP=150, KPER=20, CUR=null;
const KR=new Array(8).fill(0);

if(!window.THREE){ $('#err').hidden=false; throw new Error('three.js를 불러오지 못했어요'); }
