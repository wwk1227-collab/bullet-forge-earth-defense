// 배경 음악 (음악 레이어 데모 music/index.html 에서 옮김): 칠 그루브 88 BPM · D 도리안 · Dm9–G13–B♭maj7–A7sus
// 한 곡 구성(인트로→A→B→A→브리지→A)으로 흐르고 파트마다 악기가 들고 남. 지구·달 바탕이 늘 깔리고, 내 말은 주입할수록 주 악기가 0에서 커짐 (4번 넘으면 겹침 소리), 둘레 부착은 그 방향 박에 붙인 말의 보조 악기 (층 = 화음 음)
// 부스터 중엔 필터가 열려 밝아지고, 켤 때·끌 때 즈이이잉 하고 서서히 올라갔다 사라지는 소리. 첫 터치 때 켜짐 (아이폰 정책). 설정 줄 '음악' 버튼으로 끄고 켬
const MUSIC=(function(){
let meter=null,supMeter=null,bedMeter=null;
const rms=a=>{if(!a)return 0;const d=new Float32Array(a.fftSize);a.getFloatTimeDomainData(d);let s=0;for(const v of d)s+=v*v;return Math.sqrt(s/d.length);};
const L=new Array(10).fill(0), on=L.map((_,i)=>i>=8);
/* ── 소리 ── */
let supG=null,supF=null,ctx=null,master,sfxOut,amb,bus,duck,lay=[],noise,tremLFO,playing=false,timer=null,step=0,nextT=0,boosting=false;
let BPM=88,S16=60/BPM/4,SWING=.56; const LOOK=.9;   /* 넉넉히 미리 예약 (부스터 때 화면이 무거워 타이머가 늦으면 음이 빠졌음. PC 에서 부스터 때 부스터 소리만 남던 것 → .3 에서 .9초로) */
let CH=[{r:38,t:[62,65,69,72,76]},{r:43,t:[59,65,69,71,76]},{r:34,t:[58,62,65,69,72]},{r:33,t:[57,62,64,67,71]}];
let HOOK=[[0,0,74],[0,3,77],[0,6,76],[0,10,72],[0,13,74],[2,0,81],[2,3,79],[2,6,77],[2,8,76],[2,11,74],[3,0,72],[3,6,74]];
/* ── 지구 곡 (원 도탄 테마): 4마디 반복 대신 한 곡 구성. 인트로 → A → B → A → 브리지 → A, 끝나면 A부터 다시 (약 2분) ──
   화음: A = Dm9–G13–B♭maj7–A7sus · B = Gm9–C13–Fmaj9–A7 (F로 갔다가 A7로 D에 돌아옴) · 브리지 = B♭maj7–Am7–Gm9–A7sus (드럼·베이스 쉼)
   lay = 그 파트에서 나오는 악기 (0 하이햇 1 베이스 2 리드 3 패드 4 비브라폰 5 클랩 6 로즈 7 킥 8 지구 9 달) */
let CHB=[{r:31,t:[58,62,65,69,74]},{r:36,t:[58,64,67,69,74]},{r:29,t:[57,60,64,67,69]},{r:33,t:[57,61,64,67,71]}];
let CHR=[{r:34,t:[58,62,65,69,72]},{r:33,t:[57,60,64,67,72]},{r:31,t:[58,62,65,69,74]},{r:33,t:[57,62,64,67,71]}];
const rep8=h=>h.concat(h.map(x=>[x[0]+4,x[1],x[2],x[3]]));
let HOOKB=[[0,0,74],[0,6,72],[0,10,70],[1,0,72],[1,3,74],[1,6,76],[2,0,77],[2,8,76],[2,12,72],[3,0,73],[3,6,76],[3,12,74],
             [4,0,74],[4,6,77],[4,10,76],[5,0,74],[5,6,72],[6,0,69],[6,4,72],[6,8,76],[7,0,73,1.2]];
let HOOKR=[[0,0,77,1.6],[1,0,76,1.6],[2,0,74,1.6],[3,0,73,.9],[3,8,76,.9],[4,0,77,1.6],[5,0,79,1.6],[6,0,77,1.2],[6,8,74,.6],[7,0,76,2]];
let SONG=[{n:'인트로',bars:4,ch:CH,hook:[],lay:[0,6,8,9]},
  {n:'A',bars:8,ch:CH,hook:rep8(HOOK),lay:[0,1,2,5,6,7,8,9]},
  {n:'B',bars:8,ch:CHB,hook:HOOKB,lay:[0,1,2,3,4,6,7,8,9]},
  {n:'A',bars:8,ch:CH,hook:rep8(HOOK),lay:[0,1,2,4,5,6,7,8,9]},
  {n:'브리지',bars:8,ch:CHR,hook:HOOKR,lay:[2,3,4,6,8,9]},
  {n:'A (다 같이)',bars:8,ch:CH,hook:rep8(HOOK),lay:[0,1,2,3,4,5,6,7,8,9]}];
let SONGLEN=SONG.reduce((a,x)=>a+x.bars,0),LOOP0=SONG[0].bars;
/* ── 곡 5개 (점점 빠르고 긴장): 1 잔잔 80 · 2 지금 곡(칠 그루브) 88 · 3 달림 96 · 4 긴장 104 · 5 보스 112. 구성(인트로→A→B→A→브리지→A)·악기는 같고 빠르기·화음·멜로디·스윙만 다름
   난이도별 판 재생: 쉬움 1→2→3 · 보통 2→3→4 · 어려움 3→4→5 (판 5분을 3구간, 구간 바뀌면 다음 마디에 다음 곡 A부터). 메뉴는 2번 ──
   화음 {r 베이스 음, t 화음 다섯 음} (MIDI). 멜로디 [마디, 16분 칸, 음, 길이] */
const SONGS=[null,
  {n:'잔잔',bpm:80,sw:.58,   // D 장조: Dmaj9–Bm11–Gmaj9–A6sus · B Em9–A13–F#m7–A7sus · 브리지 Gmaj7–F#m7–Em9–Asus
   A:[{r:38,t:[62,66,69,73,76]},{r:35,t:[62,64,66,69,71]},{r:43,t:[59,62,66,69,74]},{r:33,t:[57,62,64,66,69]}],
   B:[{r:40,t:[62,66,67,71,74]},{r:33,t:[61,66,67,71,73]},{r:42,t:[61,64,66,69,73]},{r:33,t:[57,62,64,67,71]}],
   R:[{r:43,t:[59,62,66,67,71]},{r:42,t:[61,64,66,69,73]},{r:40,t:[62,66,67,71,74]},{r:33,t:[57,62,64,69,71]}],
   hA:[[0,0,73],[0,4,74],[0,8,76],[0,12,78,.9],[1,0,76],[1,6,74],[1,10,71],[2,0,74],[2,4,78],[2,8,79],[2,12,78],[3,0,76,1.2],[3,8,73]],
   hB:[[0,0,74],[0,6,71],[0,10,74],[1,0,76],[1,6,78],[2,0,78],[2,8,76],[3,0,73,1.2],[4,0,71],[4,6,74],[4,10,78],[5,0,81],[5,6,78],[6,0,76],[6,8,74],[7,0,73,1.4]],
   hR:[[0,0,78,1.6],[1,0,76,1.6],[2,0,74,1.6],[3,0,76,1.2],[4,0,78,1.6],[5,0,81,1.6],[6,0,79,1.2],[6,8,78,.6],[7,0,76,2]]},
  {n:'칠 그루브',bpm:88,sw:.56,A:CH,B:CHB,R:CHR,hA:HOOK,hB:HOOKB,hR:HOOKR},
  {n:'달림',bpm:96,sw:.54,   // D 단조 달리기: Dm7–B♭maj9–Fadd9–C7sus · B Gm9–C9–Am7–A7 · 브리지 B♭maj7–F/A–Gm7–A7sus
   A:[{r:38,t:[60,62,65,69,72]},{r:34,t:[58,62,65,69,72]},{r:41,t:[60,65,67,69,72]},{r:36,t:[58,60,65,67,70]}],
   B:[{r:43,t:[58,62,65,67,69]},{r:36,t:[58,62,64,67,70]},{r:33,t:[60,64,67,69,72]},{r:33,t:[57,61,64,67,71]}],
   R:[{r:34,t:[58,62,65,69,72]},{r:33,t:[57,60,64,65,69]},{r:31,t:[58,62,65,67,70]},{r:33,t:[57,62,64,67,71]}],
   hA:[[0,0,74],[0,2,72],[0,4,74],[0,8,77],[0,12,76],[1,0,74],[1,4,72],[1,8,70],[1,12,69],[2,0,72],[2,4,74],[2,8,77],[2,10,79],[2,12,81],[3,0,79,.8],[3,8,77],[3,12,76]],
   hB:[[0,0,74],[0,4,77],[0,8,79],[1,0,76],[1,4,74],[1,8,72],[2,0,72],[2,6,76],[2,10,79],[3,0,81,1],[3,8,79],[4,0,77],[4,4,74],[4,8,77],[5,0,79],[5,8,76],[6,0,72],[6,4,76],[6,8,79],[7,0,73,1.2]],
   hR:[[0,0,77,1.4],[1,0,76,1.4],[2,0,74,1.4],[3,0,73,.9],[3,8,76,.9],[4,0,77,1.4],[5,0,81,1.4],[6,0,79,1],[6,8,77,.6],[7,0,76,2]]},
  {n:'긴장',bpm:104,sw:.52,   // D 단조 긴장: Dm(add9)–B♭–Gm6–A7♭9 · B E♭maj7♯11–Dm9–Gm9–A7♭9 · 브리지 B♭maj7–A7♭9–Dm–E♭maj7 (반음 위에서 Dm 으로 떨어짐)
   A:[{r:38,t:[62,64,65,69,74]},{r:34,t:[58,62,65,70,74]},{r:31,t:[58,62,64,67,70]},{r:33,t:[57,61,64,67,70]}],
   B:[{r:39,t:[58,62,63,67,69]},{r:38,t:[60,64,65,69,72]},{r:43,t:[58,62,65,67,69]},{r:33,t:[57,61,64,67,70]}],
   R:[{r:34,t:[58,62,65,69,72]},{r:33,t:[57,61,64,67,70]},{r:38,t:[60,62,65,69,74]},{r:39,t:[58,62,63,67,70]}],
   hA:[[0,0,74],[0,3,77],[0,6,76],[0,8,74],[0,12,69],[1,0,70],[1,3,74],[1,6,77],[1,10,74],[2,0,74],[2,3,76],[2,6,77],[2,10,79],[3,0,76,.6],[3,4,73],[3,8,70],[3,12,73]],
   hB:[[0,0,79],[0,6,77],[0,10,75],[1,0,74],[1,6,77],[1,10,81],[2,0,79],[2,6,77],[2,10,74],[3,0,73,1],[3,8,76],[4,0,79],[4,4,82],[4,8,81],[5,0,77],[5,8,74],[6,0,74],[6,4,77],[6,8,79],[7,0,73,1.2]],
   hR:[[0,0,77,1.4],[1,0,76,1.4],[2,0,74,1.4],[3,0,75,1.4],[4,0,77,1.4],[5,0,76,1.4],[6,0,81,1],[6,8,79,.6],[7,0,75,2]]},
  {n:'보스',bpm:112,sw:.5,   // D 프리지안 도미넌트: Dm–E♭–Dm7–C♯dim7 · B B♭maj7–A7♭9–Gm6–A7♯5 · 브리지 E♭maj7♯11–Dm9–E♭maj7–A7♭9
   A:[{r:38,t:[57,62,65,69,74]},{r:39,t:[58,63,67,70,75]},{r:38,t:[60,62,65,69,74]},{r:37,t:[58,61,64,67,70]}],
   B:[{r:34,t:[58,62,65,69,74]},{r:33,t:[57,61,64,67,70]},{r:31,t:[58,62,64,67,70]},{r:33,t:[57,61,65,67,70]}],
   R:[{r:39,t:[58,62,63,67,69]},{r:38,t:[60,64,65,69,72]},{r:39,t:[58,62,63,67,70]},{r:33,t:[57,61,64,67,70]}],
   hA:[[0,0,74],[0,2,75],[0,4,74],[0,6,72],[0,8,74],[0,12,77],[1,0,75],[1,2,74],[1,4,75],[1,8,79],[1,12,77],[2,0,74],[2,4,77],[2,8,81],[2,10,79],[2,12,77],[3,0,76,.5],[3,4,73],[3,8,70],[3,12,73]],
   hB:[[0,0,77],[0,4,74],[0,8,77],[0,12,81],[1,0,79],[1,6,76],[1,10,73],[2,0,74],[2,4,76],[2,8,77],[2,12,79],[3,0,81,1],[3,8,77],[4,0,82],[4,6,81],[4,10,77],[5,0,76],[5,6,73],[6,0,70],[6,4,74],[6,8,77],[6,12,81],[7,0,79,1.2]],
   hR:[[0,0,79,1.4],[1,0,77,1.4],[2,0,75,1.4],[3,0,73,1.4],[4,0,79,1.4],[5,0,81,1.4],[6,0,82,1],[6,8,79,.6],[7,0,76,2]]}];
const SONGSET={easy:[1,2,3],normal:[2,3,4],hard:[3,4,5]}, MENUSONG=2;
let CURS=2, PENDS=0;
function useSong(k){ const S=SONGS[k]; if(!S) return; CURS=k; BPM=S.bpm; S16=60/BPM/4; SWING=S.sw; CH=S.A; CHB=S.B; CHR=S.R; HOOK=S.hA; HOOKB=S.hB; HOOKR=S.hR;
  const lays=SONG.map(x=>x.lay); SONG=[{n:'인트로',bars:4,ch:CH,hook:[]},{n:'A',bars:8,ch:CH,hook:rep8(HOOK)},{n:'B',bars:8,ch:CHB,hook:HOOKB},{n:'A',bars:8,ch:CH,hook:rep8(HOOK)},{n:'브리지',bars:8,ch:CHR,hook:HOOKR},{n:'A (다 같이)',bars:8,ch:CH,hook:rep8(HOOK)}].map((x,i)=>Object.assign(x,{lay:lays[i]}));
  SONGLEN=SONG.reduce((a,x)=>a+x.bars,0); LOOP0=SONG[0].bars; }
function wantSong(){ if(typeof GAME==='undefined'||!GAME.on) return MENUSONG; const L=SONGSET[typeof DIFF!=='undefined'?DIFF:'normal']||SONGSET.normal, R_=(typeof GAMECFG!=='undefined'&&GAMECFG.round)||300, t=(typeof SIMT!=='undefined'?SIMT:0)-(GAME.t0||0); return L[Math.max(0,Math.min(2,Math.floor(t/(R_/3))))]; }
function at(s){let b=Math.floor(s/16);if(b>=SONGLEN)b=LOOP0+(b-LOOP0)%(SONGLEN-LOOP0);let k=0;
  for(const sec of SONG){if(b<sec.bars)return {sec,si:k,lb:b,bar:b%4,ch:sec.ch[b%4],hook:sec.hook,first:b===0};b-=sec.bars;k++;}}
let SEC=0;
function onSection(){}   /* 게임은 sync 가 SEC 를 보고 악기를 들고 남 */
const CUT=[9000,2200,1900,1400,3800,4200,2600,8000,700,3500];
const hz=m=>440*Math.pow(2,(m-69)/12);
function init(){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  sfxOut=ctx.createGain();sfxOut.gain.value=.85;   /* 꼭대기 찌그러짐 막기. 효과음은 여기로 바로 */
  master=ctx.createGain();master.gain.value=(typeof SFXCFG!=='undefined'&&SFXCFG.musicVol)||.7;master.connect(sfxOut);   /* 배경음 전체 볼륨 */
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;
  const lowCut=ctx.createBiquadFilter();lowCut.type='lowshelf';lowCut.frequency.value=160;lowCut.gain.value=-7;   /* 폰 스피커는 낮은 소리를 못 내고 크면 찌그러져 갈리는 소리가 남 → 낮은 쪽 줄임 */
  sfxOut.connect(lowCut).connect(comp).connect(ctx.destination);
  /* 확인용 측정기 (MUSIC.state().rms) */
  meter=ctx.createAnalyser();meter.fftSize=2048;comp.connect(meter);supMeter=ctx.createAnalyser();supMeter.fftSize=2048;
  duck=ctx.createGain();duck.connect(master);bus=duck;
  amb=ctx.createGain();amb.gain.value=(typeof SFXCFG!=='undefined'&&SFXCFG.ambVol!=null)?SFXCFG.ambVol:.7;amb.connect(sfxOut);   /* 앰비언트(바탕) 볼륨 */
  const len=ctx.sampleRate;noise=ctx.createBuffer(1,len,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  tremLFO=ctx.createOscillator();tremLFO.frequency.value=5.2;tremLFO.start();
  lay=L.map((l,i)=>{const g=ctx.createGain();g.gain.value=on[i]?1:0;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=CUT[i];f.Q.value=.7;
    g.connect(f);f.connect(i===7?master:i>=8?amb:bus);return {g,f};});   /* 8·9 바탕(앰비언트)은 배경음 볼륨과 따로 */
  lay.forEach((x,i)=>{ N2L.set(x.in||x.g,i); });   /* 층 입구 → 층 번호 (음 높이 기록용) */
  supG=ctx.createGain();supG.gain.value=0;supF=ctx.createBiquadFilter();supF.type='lowpass';supF.frequency.value=5200;supG.connect(supF).connect(bus);supF.connect(supMeter);bedMeter=ctx.createAnalyser();bedMeter.fftSize=2048;lay[8].f.connect(bedMeter);applyMix();
  /* 비브라폰 떨림 */
  {const lf=ctx.createOscillator();lf.frequency.value=4.2;lf.start();const d=ctx.createGain();d.gain.value=.28;lf.connect(d);const vg=ctx.createGain();vg.gain.value=.72;d.connect(vg.gain);vg.connect(lay[4].g);lay[4].in=vg;}
  /* 로즈 로터리 떨림 */
  const tr=ctx.createGain();tr.gain.value=.35;tremLFO.connect(tr);const rh=ctx.createGain();rh.gain.value=.75;tr.connect(rh.gain);rh.connect(lay[6].g);lay[6].in=rh;
}
const out=i=>lay[i].in||lay[i].g;
const env=(t,a,dcy,peak)=>{const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dcy);return g;};
/* 음 높이 기록: 어느 층에서 어떤 높이 음을 언제 쳤는지 (눈금이 음 높이에 맞춰 차례로 일어남) */
const NT=[[],[],[],[],[],[],[],[],[],[]], N2L=new Map();
function note(i,t,f){ if(i==null) return; const q=NT[i]; q.push({t,m:69+12*Math.log2(f/440)}); if(q.length>24) q.shift(); }
function notesSince(i,t0){ if(!ctx||!playing) return []; const now=ctx.currentTime; return NT[i].filter(n=>n.t>t0&&n.t<=now); }
function osc(type,f,t,dur,dest,peak,a=.005){let li=N2L.get(dest); if(li===undefined&&!N2L.has('ok')){ lay.forEach((x,i)=>{ N2L.set(x.g,i); if(x.in) N2L.set(x.in,i); }); N2L.set('ok',1); li=N2L.get(dest); } note(li,t,f);const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);const g=env(t,a,dur,peak);o.connect(g).connect(dest);o.start(t);o.stop(t+a+dur+.05);return o;}
function nz(t,dur,dest,peak,type,fr,q=1){const s=ctx.createBufferSource();s.buffer=noise;const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=fr;f.Q.value=q;const g=env(t,.001,dur,peak);s.connect(f).connect(g).connect(dest);s.start(t,Math.random()*.5);s.stop(t+dur+.05);}
/* 게임에선 반짝임 표시가 없어서 기록 안 함 (쌓이기만 하니까) */
/* 뮤직 펄스: 악기마다 친 시각을 기억 → 화면(지구 보호막·말 파문)이 음악에 맞춰 움직임 */
const MK=[[],[],[],[],[],[],[],[],[],[]];
const mark=(i,t)=>{ const q=MK[i]; q.push(t); if(q.length>10) q.shift(); };
function sched(s,t){
  const P_=at(s),bar=P_.bar,lb=P_.lb,st=s%16,ch=P_.ch;
  if(P_.first&&st===0)setTimeout(()=>{SEC=P_.si;onSection();},Math.max(0,(t-ctx.currentTime)*1000));   /* 파트 바뀜 → 악기 들고 남 */
  /* 0 하이햇 */
  {const v=[1,.3,.55,.3][st%4]*(Math.random()<.15?.5:1);nz(t,st===14&&bar===3?.28:.035,out(0),.22*v,'highpass',7500);if(st%2===0)mark(0,t);}
  /* 1 베이스 */
  {const P=[0,null,null,12,null,0,null,null,12,null,null,0,null,7,12,null],p=P[st];if(p!==null){/* 고무공처럼: 동그란 사인 + 살짝 세모, 칠 때 음이 위에서 툭 떨어지며 통 튐 (톱니파는 나팔처럼 거칠어서 뺌) */
    BASS[bassV](ch.r+p,t);if(ME===1&&INJ>=PLUCK0)pluck2(ch.r+p,t,Math.min(1,(INJ-PLUCK0+1)/12));mark(1,t);}   /* 원 주입이 쌓이면 뮤트 플럭이 겹쳐 들어옴 */}
  /* 2 세모파 리드 */
  for(const h of P_.hook)if(h[0]===lb%8&&h[1]===st){const o=osc('triangle',hz(h[2]),t,h[3]||.45,out(2),.11,.012);nz(t,.04,out(2),.015,'bandpass',hz(h[2])*2,4);   /* 시아: 맑은 숨 */if(P_.sec.ch===CH&&bar===3&&st===6)o.frequency.exponentialRampToValueAtTime(hz(h[2]-1),t+.4);mark(2,t);}   /* 작고 부드럽게, 벤드는 반음만 */
  /* 3 하늬 (수리검): 따뜻한 봄 · 하늬바람에 벚꽃잎이 흩날림. 따뜻한 화음이 천천히 피어나고(떨림 없음), 마디마다 꽃잎이 아무 때나 톡톡 흩날림 */
  if(st===0){for(const m of ch.t.slice(0,4))for(const [ty,pk] of [['triangle',.028],['sine',.02]]){const o=ctx.createOscillator();o.type=ty;o.frequency.value=hz(m);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+1.1);g.gain.setValueAtTime(pk,t+S16*16-.2);g.gain.linearRampToValueAtTime(0,t+S16*16+.5);o.connect(g).connect(out(3));o.start(t);o.stop(t+S16*16+.6);}
    lay[3].f.frequency.setTargetAtTime(boosting?CUT[3]*2.5:CUT[3],t,.3); petals(ch,t+S16*2,5,.014,out(3),S16*13); mark(3,t);}
  /* 4 칼림바 아르페지오 */
  /* 차분하게: 다른 레이어와 같은 높이, 작게, 여운 길게, 반짝 튀는 고음은 드물게 */
  /* 별 = 비브라폰: 부드러운 채로 친 금속 건반 + 천천히 일렁이는 떨림 (명랑하게 튀지 않고 몽환적, 가운데 음역이라 안 묻힘) */
  {const P=[0,null,null,2,null,null,1,null,3,null,null,4,null,2,null,null],ix=P[st];
   if(ix!==null){const m=ch.t[ix%ch.t.length],f=hz(m);osc('sine',f,t,1.4,out(4),.11,.006);osc('sine',f,t+S16*1.5,.9,out(4),.03,.006);   /* 윤슬: 잔물결처럼 한 번 더 */osc('sine',f*4,t,.22,out(4),.018,.003);osc('sine',f*10,t,.05,out(4),.006,.002);mark(4,t);}}
  /* 5 유노 = 카혼: 네모난 나무 상자를 손으로 치는 북. 2·4박 손바닥 '탁'(클랩 자리) + 쿵 하는 나무 울림, 사이사이 손가락 고스트 (모두가 춤추게 하는 그루브) */
  if(st===4||st===12){nz(t,.09,out(5),.32,'bandpass',1900,1);nz(t,.03,out(5),.12,'highpass',4000);osc('sine',230,t,.07,out(5),.12,.001);mark(5,t);}
  if(st===0||st===10||(st===7&&bar%2)){const x=ctx.createOscillator();x.frequency.setValueAtTime(140,t);x.frequency.exponentialRampToValueAtTime(95,t+.08);const g=env(t,.002,.16,.22);x.connect(g).connect(out(5));x.start(t);x.stop(t+.22);nz(t,.04,out(5),.06,'lowpass',500);}
  if((st===14||st===15||st===2)&&Math.random()<.4){nz(t,.025,out(5),.07,'bandpass',2600,1.5);}
  /* 6 로즈 */
  if(st===0)osc('sine',hz(ch.r+24),t,1.6,out(6),.045,.02);   /* 태을: 따뜻하게 받치는 근음 */
  if(st===0||st===10){for(const m of ch.t){osc('sine',hz(m),t,st?0.7:1.3,out(6),.07,.01);osc('sine',hz(m)*2,t,.25,out(6),.012,.005);}mark(6,t);}
  /* 7 킥 + 808 */
  if(st===0||st===8||(st===10&&bar===1)){const o=ctx.createOscillator();o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(58,t+.11);const g=env(t,.002,.3,ME===7?.6:.8);nz(t,.012,out(7),.08,'bandpass',2500,1);   /* 폰에서 찌그러지지 않게: 너무 낮게 안 떨어지고 짧게, 대신 딱 소리로 들리게 */o.connect(g).connect(out(7));o.start(t);o.stop(t+.5);
    if(on[7]&&ME===7){duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(.8,t);duck.gain.linearRampToValueAtTime(1,t+.26);}mark(7,t);}
  if(lb%8===7&&st===12&&P_.sec.lay.includes(7)){const o=ctx.createOscillator();o.frequency.setValueAtTime(hz(38),t);o.frequency.exponentialRampToValueAtTime(hz(31),t+.9);const g=env(t,.004,1.3,.7);o.connect(g).connect(out(7));o.start(t);o.stop(t+1.5);mark(7,t);}
}
/* 8 바탕음: 지구·달을 하나로 합친 바탕을 기본으로, 고른 말의 행성마다 바탕이 바뀜 (모두 화음 따라 마디마다 바뀌고, 귀에 편하게 작게)
   말 → 행성: 오각 해왕성(은아 = 숨은 꽃잎, 소리는 꽃잎·얼음 하트 그대로) · 원 지구(여울, 지구+달) · 모두 밑에 우주 바탕이 늘 깔림 · 세모 천왕성 · 수리검 수성 · 별 금성 · 네모 목성 · 팔각 토성 · 육각 화성 */
const PLANET=['해왕성','지구','천왕성','수성','금성','목성','토성','화성'];
const BEDG=[1.15,1,1.15,1.25,.87,.7,1.05,1.1];   /* 행성별 크기 맞춤 (지구 0.023 기준으로 재서 맞춤, 목성은 낮은 소리라 폰에서 작게 들려 조금 덜 줄임) */
function bTone(type,m,t,len,pk,att,dest,det=0){note(8,t,hz(m));const o=ctx.createOscillator();o.type=type;o.frequency.value=hz(m);o.detune.value=det;const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+att);g.gain.setValueAtTime(pk,t+len-.25);g.gain.linearRampToValueAtTime(0,t+len);o.connect(g).connect(dest);o.start(t);o.stop(t+len+.05);return o;}
let AIRBUS=null, TONEBUS=null;   /* 바탕 안에서: 공기(바람·숨) 소리는 AIRBUS 로, 음 소리는 TONEBUS 로 → 따로 크기 조절 */
function bWind(t,len,pk,type,f0,f1,q,dest){ if(BEDNOWIND) return; if(dest&&dest===TONEBUS&&AIRBUS) dest=AIRBUS;const sN=ctx.createBufferSource();sN.buffer=noise;sN.loop=true;const f=ctx.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.linearRampToValueAtTime(f1,t+len);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+len*.5);g.gain.linearRampToValueAtTime(0,t+len);sN.connect(f).connect(g).connect(dest);sN.start(t,Math.random()*.5);sN.stop(t+len+.05);}
function bMoon(m,t,len,pk,dest,vr=4.5){note(8,t,hz(m));const o=ctx.createOscillator();o.type='sine';o.frequency.value=hz(m);const vib=ctx.createOscillator();vib.frequency.value=vr;const vg=ctx.createGain();vg.gain.value=hz(m)*.004;vib.connect(vg).connect(o.frequency);
  const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+len*.55);g.gain.linearRampToValueAtTime(0,t+len);o.connect(g).connect(dest);o.start(t);vib.start(t);o.stop(t+len+.05);vib.stop(t+len+.05);}
const BEDS=[
  /* 명왕성 (은아, 숨은 꽃잎): 멀고 작은 빛. 아주 작은 높은 사인이 느리게 번지고, 2마디마다 꽃잎 세 장이 높은 데서 내려앉음 (한 박 뒤 메아리처럼 반만 한 번 더) + 4마디마다 얼음 숨 */
  (ch,t,B,bar,o)=>{bTone('sine',ch.r+12,t,B+.3,.022,.9,o); bTone('sine',ch.r+24,t,B+.3,.009,1.4,o,4);
    if(bar%2===0){ const pet=[ch.t[4]+12,ch.t[3]+12,ch.t[2]+12]; pet.forEach((m,i)=>{ const tt=t+S16*(2+i*3); osc('sine',hz(m),tt,1.4,o,.011,.004); osc('sine',hz(m),tt+S16*4,1.2,o,.005,.004); note(8,tt,hz(m)); }); }
    if(bar%4===3)bWind(t,B,.008,'highpass',4200,6000,.7,o);},
  /* 지구 (지구+달 합침): 부드러운 세모파 근음·5도·옥타브 + 2마디마다 파도 숨 + 달: 화음 맨 위 음이 차올랐다 사라짐 + 바람 숨 */
  (ch,t,B,bar,o)=>{for(const [m,pk] of [[ch.r+12,.032],[ch.r+19,.018],[ch.r+24,.01]])bTone('triangle',m,t,B+.3,pk,.4,o);
    if(bar%2===0)bWind(t,B*2,.015,'lowpass',380,380,.7,o); bMoon(ch.t[4],t,B*1.05,.012,o); bWind(t,B,.022,'bandpass',2600,2600,.8,o);},
  /* 천왕성: 옆으로 누운 차가운 유리. 살짝 어긋난(디튠) 세모파 두 겹 + 엇박(6번째 16분)에 유리 핑 */
  (ch,t,B,bar,o)=>{for(const [m,pk] of [[ch.r+12,.024],[ch.r+19,.014]]){bTone('triangle',m,t,B+.3,pk,.6,o,-9);bTone('triangle',m,t,B+.3,pk,.6,o,9);}
    osc('sine',hz(ch.t[4]+12),t+S16*6,1.2,o,.012,.003); bWind(t,B,.01,'highpass',5000,7000,.7,o);},
  /* 수성: 해 가까운 따뜻한 햇살. 세모·사인 근음·5도 + 높은 빛 한 음 */
  (ch,t,B,bar,o)=>{bTone('triangle',ch.r+12,t,B+.3,.024,.6,o); bTone('sine',ch.r+19,t,B+.3,.014,.8,o); bMoon(ch.t[2]+12,t,B*1.05,.008,o,0.01);},   /* 해 가까운 따뜻한 햇살 (째깍 맥박은 쁘릉거려서 뺌) */
  /* 금성: 두꺼운 구름 속 따뜻한 안개. 부드러운 톱니 화음을 낮게 깎아서 + 따뜻한 쉬 */
  (ch,t,B,bar,o)=>{const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=650;lp.connect(o);
    for(const m of [ch.r+12,ch.t[1]-12,ch.t[2]-12])for(const d of [-6,6])bTone('sawtooth',m,t,B+.3,.012,.8,lp,d);
    if(bar%2===0)bWind(t,B*2,.016,'bandpass',900,1400,.8,o); setTimeout(()=>{try{lp.disconnect();}catch(e){}},(t-ctx.currentTime+B+1)*1000);},
  /* 목성: 크고 무거운 가스 행성. 낮은 사인 근음 두 겹(옥타브) + 2마디마다 폭풍(대적점)이 천천히 휘몰아치는 바람 */
  (ch,t,B,bar,o)=>{bTone('sine',ch.r+12,t,B+.3,.05,.6,o); bTone('sine',ch.r+24,t,B+.3,.016,.6,o); bTone('triangle',ch.r+19,t,B+.3,.012,.8,o);
    if(bar%2===0)bWind(t,B*2,.03,'lowpass',160,700,1.2,o);},
  /* 토성: 고리. 화음 음이 8분음표로 빙글빙글 도는 고리 반짝임 + 세모파 바닥 + 4마디마다 위성(타이탄) 한 음 */
  (ch,t,B,bar,o)=>{bTone('triangle',ch.r+12,t,B+.3,.026,.4,o); bTone('triangle',ch.r+19,t,B+.3,.012,.4,o);
    for(let i=0;i<8;i++)osc('sine',hz(ch.t[[0,1,2,3,2,1,0,1][i]]+12),t+i*S16*2,.5,o,.009,.01); if(bar%4===2)bMoon(ch.t[4],t,B*1.4,.01,o,3.5);},
  /* 화성: 붉은 먼지 사막. 세모파 근음·5도 + 먼지 바람이 지나가고 + 1·3박에 낮고 작은 심장 박동 */
  (ch,t,B,bar,o)=>{bTone('triangle',ch.r+12,t,B+.3,.03,.4,o); bTone('triangle',ch.r+19,t,B+.3,.016,.4,o);
    bWind(t,B,.02,'bandpass',700,1100,2,o); for(const k of [0,8]){const x=ctx.createOscillator();x.frequency.setValueAtTime(hz(ch.r+24),t+k*S16);x.frequency.exponentialRampToValueAtTime(hz(ch.r+12),t+k*S16+.15);const g=env(t+k*S16,.005,.25,.06);x.connect(g).connect(o);x.start(t+k*S16);x.stop(t+k*S16+.35);}}
];
/* 해왕성 바탕 (지금은 쓰는 말 없음, 나중 위해 남겨둠) */
const BED_NEPTUNE=[  /* 해왕성: 깊고 차가운 바다. 근음·5도 사인이 천천히 일렁이고, 어두운 바람, 4마디마다 높은 위성(트리톤) 한 음 */
  (ch,t,B,bar,o)=>{for(const [m,pk] of [[ch.r+12,.04],[ch.r+19,.022]]){const x=bTone('sine',m,t,B+.3,pk,.5,o);}
    if(bar%2===0)bWind(t,B*2,.018,'lowpass',180,320,.7,o); if(bar%4===1)bMoon(ch.t[3]+12,t,B*1.6,.008,o,3);}][0];
/* 우주 바탕: 누구를 골라도 늘 맨 아래 깔리는 공통 바탕 (그 위에 고른 말의 행성 바탕). 넓고 멀고 차갑게, 아주 작게:
   높은 근음·5도·9도가 천천히 부풀었다 가라앉고, 마디마다 먼 별빛 한두 점이 아무 때나 반짝, 4마디마다 아주 먼 우주 바람 */
function bedSpace(ch,t,B,bar,o){ for(const [m,pk] of [[ch.r+24,.008],[ch.r+31,.006],[ch.r+38,.004]]) bMoon(m,t,B*1.15,pk,o,.2);
  const n=1+(Math.random()<.5?1:0); for(let i=0;i<n;i++){ const m=ch.t[Math.random()*ch.t.length|0]+24, tt=t+S16*(Math.random()*14|0); osc('sine',hz(m),tt,1.6,o,.004,.004); note(8,tt,hz(m)); }
  if(bar%4===0) bWind(t,B*2,.006,'bandpass',1800,900,.5,o); }
/* 행성 바탕 덧칠 (지구만큼 풍성하게 + 행성마다 귀에 걸리는 표시음 하나씩). 지구(1)는 그대로 */
const BEDX=[
  /* 명왕성: 짝꿍 위성 카론 — 4마디마다 같은 음 두 옥타브가 같이 떠올랐다 사라짐 (서로 마주 보고 도는 쌍둥이) */
  (ch,t,B,bar,o)=>{ if(bar%4===1){ bMoon(ch.t[1]+12,t,B*1.3,.009,o,.3); bMoon(ch.t[1]+24,t+S16*2,B*1.2,.005,o,.3); } },
  null,
  /* 천왕성: 얼음 종 — 2마디마다 높은 유리 네 음이 차르르 내려옴 + 옆으로 누워 도는 느린 떨림 패드 */
  (ch,t,B,bar,o)=>{ if(bar%2===0){ const m=[ch.t[4],ch.t[3],ch.t[2],ch.t[1]].map(x=>x+24); m.forEach((x,i)=>{ const tt=t+S16*(8+i); osc('sine',hz(x),tt,.6,o,.008,.002); note(8,tt,hz(x)); }); }
    bMoon(ch.t[2]+12,t,B*1.1,.007,o,6); },
  /* 수성: 해 가까이 — 2마디마다 태양 플레어가 확 피었다 지고, 마디 끝엔 아지랑이처럼 두 음이 빠르게 떨림 */
  (ch,t,B,bar,o)=>{ if(bar%2===1) bWind(t,B,.016,'bandpass',800,3200,1.4,o);
    for(let i=0;i<6;i++){ const tt=t+S16*12+i*S16/2, m=(i%2?ch.t[4]:ch.t[3])+12; osc('sine',hz(m),tt,.12,o,.005,.002); } },
  /* 금성: 거꾸로 도는 행성 — 마디 가운데에 종소리가 거꾸로(작게 시작해 커지다 뚝) + 4마디마다 구름 속 우르릉 */
  (ch,t,B,bar,o)=>{ { const x=ctx.createOscillator(); x.type='sine'; x.frequency.value=hz(ch.t[4]+12); const g=ctx.createGain(), tt=t+S16*4; g.gain.setValueAtTime(0,tt); g.gain.linearRampToValueAtTime(.014,tt+S16*7.6); g.gain.linearRampToValueAtTime(0,tt+S16*8); x.connect(g).connect(o); x.start(tt); x.stop(tt+S16*8+.05); note(8,tt,hz(ch.t[4]+12)); }
    if(bar%4===3) bWind(t,B*1.5,.02,'bandpass',420,300,1.2,o); },
  /* 목성: 갈릴레이 위성 넷 — 2마디마다 1·2·3·4박에 위성 넷이 차례로 뜸 + 4마디마다 폭풍 속 번개 치직 */
  (ch,t,B,bar,o)=>{ if(bar%2===0) for(let i=0;i<4;i++){ const tt=t+S16*4*i, m=ch.t[i]+12; osc('triangle',hz(m),tt,.9,o,.01,.01); note(8,tt,hz(m)); }
    if(bar%4===2) for(let i=0;i<3;i++) nz(t+S16*(5+i*2+Math.random()),.05,o,.03,'highpass',3500); },
  /* 토성: 고리 — 고리 먼지가 아주 작게 쉬이 (계속) + 홀수 마디엔 반대로 도는 고리 (내려가는 반짝임) */
  (ch,t,B,bar,o)=>{ bWind(t,B+.2,.006,'highpass',6500,7500,.5,o);
    if(bar%2===1) for(let i=0;i<8;i++) osc('sine',hz(ch.t[[3,2,1,0,1,2,3,4][i]]+24),t+S16+i*S16*2,.35,o,.005,.01); },
  /* 화성: 두 달 포보스·데이모스 — 2마디마다 높은 달·낮은 달이 톡 톡 + 4마디마다 먼지 회오리가 휘감고 지나감 */
  (ch,t,B,bar,o)=>{ if(bar%2===1){ osc('triangle',hz(ch.t[4]+12),t+S16*6,.4,o,.012,.004); osc('triangle',hz(ch.t[2]+12),t+S16*10,.5,o,.012,.004); note(8,t+S16*6,hz(ch.t[4]+12)); }
    if(bar%4===0){ bWind(t,B*.5,.016,'bandpass',600,1800,3,o); bWind(t+B*.5,B*.5,.016,'bandpass',1800,600,3,o); } }
];
let BEDAIR=2.2, BEDTONE=.55, BEDALL=1, SPACEK=1;   /* 바탕: 공기 소리 ×2.2, 음 ×0.55 */
/* 행성 질감 (바람 대신 행성마다 다른 소리 재료). 지구만 바람·파도. 공기 소리 밀대(BEDAIR)로 크기 */
let BEDNOWIND=false;
const R_=Math.random;
const TEX=[
  /* 명왕성: 얼음 하트가 멀리서 두근두근 (높고 맑은 종으로, 2마디마다) + 질소 눈송이 오르골이 똑 똑 */
  (ch,t,B,bar,o)=>{ if(bar%2===0) for(const [k,pk] of [[0,.016],[3,.011]]){ const tt=t+S16*k, m=ch.t[0]+24; osc('sine',hz(m),tt,.5,o,pk,.004); osc('sine',hz(m)*2.01,tt,.25,o,pk*.3,.003); note(8,tt,hz(m)); }
    for(let i=0;i<3;i++){ const tt=t+S16*(R_()*16), m=ch.t[R_()*ch.t.length|0]+36; osc('sine',hz(m),tt,.7,o,.006,.002); osc('triangle',hz(m)*3,tt,.08,o,.002,.001); } },
  null,
  /* 천왕성: 얼음이 쩌억 갈라짐 (4마디에 한두 번) + 잔금 가는 소리 */
  (ch,t,B,bar,o)=>{ if(bar%2===1){ const tt=t+S16*(4+R_()*8); const s=ctx.createBufferSource(); s.buffer=noise; const f=ctx.createBiquadFilter(); f.type='bandpass'; f.Q.value=6; f.frequency.setValueAtTime(5200,tt); f.frequency.exponentialRampToValueAtTime(900,tt+.35); const g=env(tt,.002,.45,.05); s.connect(f).connect(g).connect(o); s.start(tt); s.stop(tt+.5);
      for(let i=0;i<7;i++) nz(tt+.02+i*.03+R_()*.02,.012,o,.03*(1-i/8),'highpass',4000+R_()*3000,2); } },
  /* 수성: 타닥타닥 불타는 소리 (작은 불꽃 튐) + 낮게 일렁이는 불길 */
  (ch,t,B,bar,o)=>{ const n=14+(R_()*8|0); for(let i=0;i<n;i++) nz(t+R_()*B,.006+R_()*.012,o,.02+R_()*.035,'bandpass',1800+R_()*2600,1.5);
    { const s=ctx.createBufferSource(); s.buffer=noise; s.loop=true; const f=ctx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=520; f.Q.value=.9; const g=ctx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.012,t+B*.3); g.gain.linearRampToValueAtTime(.007,t+B*.7); g.gain.linearRampToValueAtTime(0,t+B+.2); s.connect(f).connect(g).connect(o); s.start(t); s.stop(t+B+.3); } },
  /* 금성: 지글지글 끓는 소리 (자잘한 거품) + 산성비 방울 */
  (ch,t,B,bar,o)=>{ for(let i=0;i<40;i++) nz(t+R_()*B,.004,o,.012+R_()*.012,'highpass',6500+R_()*2500,1);
    for(let i=0;i<5;i++){ const tt=t+R_()*B, f=1400+R_()*1200; const x=ctx.createOscillator(); x.frequency.setValueAtTime(f,tt); x.frequency.exponentialRampToValueAtTime(f*1.8,tt+.05); const g=env(tt,.001,.07,.012); x.connect(g).connect(o); x.start(tt); x.stop(tt+.1); } },
  /* 목성: 멀리서 우르릉 천둥 (2마디마다) + 거대한 엔진 웅 (계속, 가운데 높이라 폰에서도 들림) */
  (ch,t,B,bar,o)=>{ { const x=ctx.createOscillator(); x.type='sawtooth'; x.frequency.value=hz(ch.r+24); const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420; const g=ctx.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.01,t+.4); g.gain.setValueAtTime(.01,t+B-.2); g.gain.linearRampToValueAtTime(0,t+B+.2); x.connect(f).connect(g).connect(o); x.start(t); x.stop(t+B+.3); }
    if(bar%2===1){ const tt=t+S16*(2+R_()*6); for(let i=0;i<5;i++) nz(tt+i*.11+R_()*.06,.35+R_()*.3,o,.03*(1-i/6),'lowpass',380+R_()*200,.7); } },
  /* 토성: 고리 얼음 알갱이가 짤랑짤랑 부딪힘 (금속 같은 높은 알갱이가 무리 지어) */
  (ch,t,B,bar,o)=>{ for(let c=0;c<3;c++){ const t0=t+R_()*B; for(let i=0;i<6;i++){ const tt=t0+i*.035+R_()*.03, f=3200+R_()*3800; osc('sine',f,tt,.09,o,.006,.001); osc('sine',f*1.47,tt,.06,o,.003,.001); } } },
  /* 화성: 모래가 사각사각 쓸림 (16분마다 크기 들쭉날쭉한 모래 소리, 마디 따라 밀려왔다 빠짐) */
  (ch,t,B,bar,o)=>{ for(let i=0;i<16;i++){ const sw=.5+.5*Math.sin((i/16+bar*.25)*Math.PI*2); nz(t+i*S16+R_()*.02,.05+R_()*.04,o,(.012+R_()*.018)*sw,'bandpass',3400+R_()*1800,1.2); } }
];
let BEDI=1;
function bed(s,t){const P_=at(s),bar=P_.lb,st=s%16,ch=P_.ch,B=S16*16;if(st!==0)return;
  BEDI=typeof ME==='number'?ME:1; const g=ctx.createGain();g.gain.value=BEDG[BEDI];g.connect(out(8)); g.gain.value*=BEDALL; const tb=ctx.createGain(),ab=ctx.createGain(); tb.gain.value=BEDTONE; ab.gain.value=BEDAIR; tb.connect(g); ab.connect(g); TONEBUS=tb; AIRBUS=ab;   /* 공기 크게, 음 작게 */ BEDNOWIND=BEDI!==1; BEDS[BEDI](ch,t,B,bar,tb); if(BEDX[BEDI]) BEDX[BEDI](ch,t,B,bar,tb); if(TEX[BEDI]) TEX[BEDI](ch,t,B,bar,ab); if(typeof SPACEG==='undefined'||SPACEG>0) { const sp=ctx.createGain(); sp.gain.value=SPACEK; sp.connect(g); TONEBUS=sp; AIRBUS=sp; BEDNOWIND=true; bedSpace(ch,t,B,bar,sp); BEDNOWIND=false; }
  setTimeout(()=>{try{g.disconnect();}catch(e){}},(t-ctx.currentTime+B*2.2)*1000); mark(8,t); mark(9,t+B*.5);}
function petals(ch,t,n,pk,dest,spread){for(let i=0;i<n;i++){const tt=t+Math.random()*spread,m=ch.t[Math.floor(Math.random()*ch.t.length)]+24,x=ctx.createOscillator();x.type='sine';x.frequency.value=hz(m)*(1+(Math.random()-.5)*.003);
  const g=ctx.createGain();g.gain.setValueAtTime(0,tt);g.gain.linearRampToValueAtTime(pk*(.5+Math.random()*.5),tt+.01);g.gain.exponentialRampToValueAtTime(.0001,tt+.5+Math.random()*.4);x.connect(g).connect(dest);x.start(tt);x.stop(tt+1);}}   /* 꽃잎 흩날림: 화음 음 중 아무거나, 아무 때나 작게 톡톡 */
/* 원 도탄 소리 세 가지 (미끄러짐 없음) */
let bassV=0;
function pluckString(m,t){ /* 핑거 베이스: 줄 튕김 (Karplus-Strong) */
  const f=hz(m),d=ctx.createDelay(1);d.delayTime.value=1/f;const fb=ctx.createGain();fb.gain.value=.97;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1400;lp.Q.value=-6;   /* 공진 끔: 안 끄면 고리에서 소리가 불어남 */
  const src=ctx.createBufferSource();src.buffer=noise;const sg=ctx.createGain();sg.gain.setValueAtTime(.55,t);sg.gain.setValueAtTime(0,t+1.2/f);
  const og=ctx.createGain();og.gain.setValueAtTime(.0001,t);og.gain.linearRampToValueAtTime(.9,t+.006);og.gain.exponentialRampToValueAtTime(.0001,t+.55);
  src.connect(sg).connect(d);d.connect(lp).connect(fb).connect(d);d.connect(og).connect(out(1));src.start(t);src.stop(t+.02);
  setTimeout(()=>{try{fb.disconnect();d.disconnect();og.disconnect();}catch(e){}},(t-ctx.currentTime+.8)*1000);}
const BASS=[
  (m,t)=>pluckString(m,t),
  (m,t)=>{const f=hz(m+12);osc('sine',f,t,.32,out(1),.34,.002);osc('sine',f*3.93,t,.06,out(1),.07,.002);nz(t,.012,out(1),.05,'bandpass',f*6,2);},
  (m,t)=>{const o=ctx.createOscillator();o.type='square';o.frequency.value=hz(m+12);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(220,t+.12);const g=env(t,.004,.16,.22);o.connect(lp).connect(g).connect(out(1));o.start(t);o.stop(t+.25);}
];
const BASSN=['핑거 베이스','마림바','뮤트 플럭'];
/* 원 도탄 세 소리 역할: 주 = 핑거 베이스, 보조(부착) = 마림바, 주입 PLUCK0 번부터 뮤트 플럭이 한 옥타브 위로 겹침 (12번 더 주입하면 최대) */
const PLUCK0=4;
/* 겹침 소리: 내 말을 본체에 PLUCK0 번 넘게 주입하면 주 악기 위에 점점 커지며 겹침 (원은 위 pluck2) */
const OVERN=['거꾸로 차오르는 음','뮤트 플럭','맑은 화음 둘째 목소리','꽃바람','물빛 반짝임','셰이커','고리 울림','심장 박동'];
function overSched(s,t){if(!on[ME]||INJ<PLUCK0||ME===1)return;const v=Math.min(1,(INJ-PLUCK0+1)/12),P_=at(s),bar=P_.bar,lb=P_.lb,st=s%16,ch=P_.ch,o=out(ME);
  if(ME===0&&st===8){const x=ctx.createOscillator();x.type='sine';x.frequency.value=hz(ch.t[4]+12);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035*v,t+S16*7.5);g.gain.linearRampToValueAtTime(0,t+S16*8);x.connect(g).connect(o);x.start(t);x.stop(t+S16*8+.05);}   /* 오각 겹침: 거꾸로 차오르다 뚝 (신비) */
  if(ME===2)for(const h of P_.hook)if(h[0]===lb%8&&h[1]===st){const lo=ch.t.filter(n=>n<h[2]-2).pop()||h[2]-4;osc('triangle',hz(lo),t+.01,.4,o,.08*v,.012);}
  if(ME===3&&st===0&&bar%2===0){bWind(t,S16*28,.02*v,'lowpass',500,1300,.6,o);petals(ch,t+S16*6,10,.018*v,o,S16*20);}   /* 하늬 겹침: 2마디마다 따뜻한 바람이 한 번 불고 꽃잎이 우르르 흩날림 */
  if(ME===4){const P=[0,null,null,2,null,null,1,null,3,null,null,4,null,2,null,null],ix=P[st];if(ix!==null)osc('sine',hz(ch.t[ix%ch.t.length]+12),t+.02,.7,o,.05*v,.004);}
  if(ME===5){const a=[1,.35,.6,.35][st%4];nz(t,.045,o,.07*v*a,'bandpass',5500,1.2);}   /* 유노 겹침: 셰이커 16분 (흔들흔들) */
  if(ME===6&&st===0)for(const m of [ch.t[0]+24,ch.t[2]+24]){const x=ctx.createOscillator();x.type='sine';x.frequency.value=hz(m);const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.02*v,t+S16*8);g.gain.linearRampToValueAtTime(0,t+S16*16+.3);x.connect(g).connect(o);x.start(t);x.stop(t+S16*16+.4);}   /* 태을 겹침: 고리처럼 감싸는 높은 울림 */
  if(ME===7&&(st===0||st===3)){const x=ctx.createOscillator();x.frequency.setValueAtTime(130,t);x.frequency.exponentialRampToValueAtTime(85,t+.1);const g=env(t,.003,.22,(st?.22:.32)*v);x.connect(g).connect(o);x.start(t);x.stop(t+.3);nz(t,.02,o,.05*v,'lowpass',1600);}   /* 우리 겹침: 쿵-쿵 심장 박동 */
}
function pluck2(m,t,v){const o=ctx.createOscillator();o.type='square';o.frequency.value=hz(m+24);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(1100,t);lp.frequency.exponentialRampToValueAtTime(260,t+.12);const g=env(t,.004,.15,.16*v);o.connect(lp).connect(g).connect(out(1));o.start(t);o.stop(t+.25);}
/* ── 보조 악기 (말마다 하나): 부착하면 그 방향 박자에서 울림. k = 한 칸에 겹친 수 → 화음 음 수 ── */
const SUP=[
  /* 은아(오각) = 신비 벨: 살짝 위에서 미끄러져 내려앉고 5도가 은은하게 남음. 떨림(비브라토)은 뺌 — 높은 층(3·4층)에서 뿌음 하는 기계음이 났음. 높은 음일수록 배음 줄임 */
  (m,t,o,k)=>{const f=hz(m+12),hi=Math.max(0,Math.min(1,(f-500)/700));for(const [mul,pk] of [[1,.07],[1.5,.022*(1-.6*hi)],[2,.01*(1-hi)]]){if(pk<.002)continue;const x=ctx.createOscillator();x.type='sine';x.frequency.setValueAtTime(f*mul*1.01,t);x.frequency.exponentialRampToValueAtTime(f*mul,t+.2);
    const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+.07);g.gain.exponentialRampToValueAtTime(.0001,t+1.3);x.connect(g).connect(o);x.start(t);x.stop(t+1.35);}},
  (m,t,o,k)=>{for(let j=0;j<k;j++){const f=hz(m+12+j*7);osc('sine',f,t,.32,o,.2/Math.sqrt(k),.002);osc('sine',f*3.93,t,.05,o,.04/k,.002);}},
  /* 시아 = 맑은 리드: 떨림 없이 곧게 뻗는 맑은 음 + 숨 한 번 */
  (m,t,o,k)=>{osc('sine',hz(m+24),t,.4,o,.06,.015);osc('sine',hz(m+36),t,.15,o,.008,.01);nz(t,.03,o,.02,'bandpass',hz(m+24)*2,3);},
  /* 수리검(하늬) = 고토 튕김: 줄을 튕긴 뒤 음이 살짝 처지며 사라지고(올라가며 쁘릉 하지 않음), 뒤로 꽃잎 두 개 */
  (m,t,o,k)=>{const f=hz(m+12),x=ctx.createOscillator();x.type='triangle';x.frequency.setValueAtTime(f,t);x.frequency.setValueAtTime(f,t+.12);x.frequency.exponentialRampToValueAtTime(f*.985,t+.7);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(3200,t);lp.frequency.exponentialRampToValueAtTime(900,t+.4);const g=env(t,.003,.8,.08);x.connect(lp).connect(g).connect(o);x.start(t);x.stop(t+.9);
    for(const [d,dl] of [[24,.18],[19,.33]])osc('sine',hz(m+d),t+dl,.45,o,.012,.01);},
  /* 윤슬 = 잔물결: 반짝 친 음이 물결처럼 세 번 작아지며 퍼짐 */
  (m,t,o,k)=>{const f=hz(m+24);for(let i=0;i<4;i++)osc('sine',f,t+i*.16,.45,o,.075*Math.pow(.5,i),.003);osc('sine',f*2.76,t,.12,o,.015,.002);},
  /* 유노 = 우드블록 톡: 화음 음 높이로 맑게 톡 (나무) */
  (m,t,o,k)=>{const f=hz(m+24>84?m+12:m+24);osc('sine',f,t,.07,o,.11,.001);   /* 너무 높은 층 음은 한 옥타브 내려 (C6 위로 안 올라가게) */osc('triangle',f*1.5,t,.04,o,.03,.001);nz(t,.015,o,.05,'bandpass',f*3,4);},
  /* 태을 = 울림 종: 하늘 높은 별처럼 웅장하고 따뜻하게 오래 울리는 종 (근음·5도) */
  (m,t,o,k)=>{const f=hz(m+12);osc('sine',f,t,2,o,.06,.005);osc('sine',hz(m+19),t,1.6,o,.025,.005);osc('sine',f*2.4,t,.3,o,.012,.003);},
  /* 우리 = 함께 쿵: 북 한 번에 여럿이 같이 치는 손뼉 */
  (m,t,o,k)=>{const o2=ctx.createOscillator();o2.frequency.value=hz(m);const g=env(t,.002,.3,.4);o2.connect(g).connect(o);o2.start(t);o2.stop(t+.4);for(const dt of [0,.012,.027])nz(t+dt,.08,o,.05,'bandpass',1400,1.2);},
];
const SUPN=['신비 벨','마림바','맑은 리드','고토 튕김','잔물결','우드블록','울림 종','함께 쿵'];
/* 보조 악기 크기 맞춤 (따로 녹음해 잰 크기가 30배까지 달라 몇 개만 들렸음 → 비슷한 크기로) */
const SUPG=[1.1,.8,2.4,1.6,1.5,2.5,1.2,.5];   /* 보조 크기 맞춤 (따로 녹음해 재서, 0.5초 RMS 약 0.028 로) */
let ME=0,INJ=0;const ATT=[[],[],[],[],[],[],[],[]];
function mixW(){const a=ATT.reduce((s,x)=>s+x.length,0),T=INJ+a;return {a,T,mw:T?INJ/T:.5,sw:T?a/T:0,dirs:ATT.filter(x=>x.length).length};}
/* 내 말 주 악기: 주입 0이면 안 들리고, 주입할수록 점점 커짐 (GROWN 번이면 다 큼) */
const GROWN=8;
/* 붙인 카드 보조 악기 크기 (바탕보다 앞에 들리게) */
/* 곡 악기(밴드)는 빌드 소리가 묻히지 않게 조금 작게 */
const BAND=.55;
const SUPBOOST=4.5, MAINBOOST=1.6;
/* 게임은 레벨 1(내 말 1장)부터 시작하니까 처음부터 작게 들리고 주입할수록 커짐 */
function applyMix(){if(!ctx)return;const {mw,sw}=mixW(),grow=Math.min(1,(INJ+1)/GROWN);
  lay.forEach((x,i)=>{const band=i<8&&SONG[SEC].lay.includes(i)?BAND:0,w=i===ME?Math.max(band,MAINBOOST*(.45+.55*mw)*grow):(i<8?BAND:1);x.g.gain.setTargetAtTime(on[i]?w:0,ctx.currentTime,.08);});
  lay[ME].f.frequency.setTargetAtTime(CUT[ME]*(.6+.9*Math.min(1,INJ/6)),ctx.currentTime,.1);
  supG.gain.setTargetAtTime(sw?SUPBOOST*(.5+.5*sw):0,ctx.currentTime,.08);}
/* 방향(박)마다 시작 음: 1층 기준이 위로 갔다 내려오는 물결 (예전엔 방향 번호만큼 계속 올라가 3·4박부터 너무 높았음) */
const DIRT=[0,1,2,1,0,1,2,1];
/* ── 내 빌드 선율: 본체에 넣은 카드 순서(ORD)가 그대로 짧은 선율이 됨 ──
   2마디마다 한 번, 넣은 순서대로 (최근 8장) 8분음표로 그 카드의 악기가 한 음씩. 음 높이 = 카드 종류 + 순서 자리 → 같은 카드라도 순서가 다르면 다른 선율.
   내 말을 주입한 자리는 쉼표(소리 없이 박자만), 섞은 카드(다른 말)만 자기 악기로 울려서, 랜덤 주입 판도 뭐가 어떤 순서로 들어갔냐에 따라 음악 색이 달라짐 */
const ORD=[], ORDG=.55;
function ordSched(s,t){ if(!ORD.length||s%32!==8) return; const ch=at(s).ch, L=ORD.slice(-8), g=ctx.createGain(); g.gain.value=ORDG*Math.min(1,.5+ORD.length/12); g.connect(bus);
  if(!L.some(u=>u!==ME)) return;   /* 내 말만 주입했으면 선율 없음 (주입은 이미 내 악기가 커지는 걸로 들림) */
  L.forEach((u,i)=>{ if(u===ME) return;   /* 내 말 = 쉼표: 순서(박자 자리)만 만들고 소리는 안 냄 → 삐이익 리코더 없음 */ const ix=(u*3+i*2)%ch.t.length, m=ch.t[ix]+(i%4===3?12:0)-12, gg=ctx.createGain(); gg.gain.value=SUPG[u]*.6; gg.connect(g); SUP[u](m,t+i*S16*2,gg,1); });
  setTimeout(()=>{try{g.disconnect();}catch(e){}},(t-ctx.currentTime+L.length*S16*2+2)*1000); }
function supSched(s,t){if(s%2)return;const k8=(s%16)/2,ch=at(s).ch,st=ATT[k8];if(!st.length)return;
  const p=ctx.createStereoPanner();p.pan.value=Math.sin(k8*Math.PI/4)*.2;   /* 좌우는 살짝만 (한쪽만 나오는 헤드셋·폰 스피커에서도 다 들리게) */p.connect(supG);
  /* 층마다 자기 음: 1층 = 그 방향 기본 음, 2·3·4층 = 화음에서 한 칸씩 위 음 → 한 방향을 다 채우면 4음 화음 */
  /* 같은 카드가 이어 쌓이면 동시에 치지 않고 32분음표로 '디리다당' (그 캐릭터 솔로), 다른 카드끼리는 거의 동시에 화음.
     크기는 한꺼번에 울리는 음 수(= 이어진 묶음 수)로 줄임 */
  let ri=0,runs=0; const off=st.map((u,f)=>{ if(f>0&&u===st[f-1]) ri++; else { ri=0; runs++; } return ri; });
  st.forEach((u,f)=>{const ix=DIRT[k8]+f,m=ch.t[ix%ch.t.length]+(ix>=ch.t.length?12:0)-12,gg=ctx.createGain();let rl=1;for(let q=f-off[f]+1;q<st.length&&st[q]===u;q++)rl++;gg.gain.value=SUPG[u]*Math.pow(runs,-.6)*Math.pow(rl,-.4);   /* 이어진 묶음이 길수록 음마다 살짝 작게 (길게 울리는 소리가 겹쳐 커지지 않게) */gg.connect(p);
    const dt=u===5||u===7?0:f*(off[f]||(f+1<st.length&&st[f+1]===u)?.05:.03);   /* 같은 카드도 또르르 달리지 않고 하프처럼 살짝 굴려 한 번에 (흐름 안 깨지게) */SUP[u](m,t+dt,gg,1);});
  setTimeout(()=>{try{p.disconnect();}catch(e){}},(t-ctx.currentTime+1.5)*1000);markS(k8,t);}
const MSK=[[],[],[],[],[],[],[],[]];
const markS=(k,t)=>{ const q=MSK[k]; q.push(t); if(q.length>8) q.shift(); };   /* 붙인 카드가 그 방향 박자에 소리 낸 시각 (말에 붙은 카드가 통통 튐) */
/* ── 부스터 소리: 켤 때 즈이이잉 천천히 올라가고 끌 때 내려감 (서서히 커졌다 사라짐) ── */
let bG=null,bAir=null;
function bInit(){ if(bG) return; bG=ctx.createGain();bG.gain.value=1;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=7000;bG.connect(lp).connect(master); }
function bSweep(up){ bInit();const now=ctx.currentTime;
  /* 켜고 꺼짐이 잠깐씩 깜빡이면 매번 울리지 않게 (0.8초 안에 다시 오면 무시) */
  bArpFade(up); if(now-(bSweep.last||-9)<.8) return; bSweep.last=now; const t=now+.01;
  /* 즈이이잉: 낮은 데서 천천히 올라가는 부드러운 소리, 0에서 서서히 커졌다 서서히 사라짐 (그라데이션) */
  const D=up?1.4:2.6, a=hz(up?45:69), b=hz(up?69:45), pk=up?.028:.016;
  for(const [type,mul,lv] of [['sine',1,1],['triangle',1.5,.35]]){
    const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(a*mul,t);o.frequency.exponentialRampToValueAtTime(b*mul,t+D);
    const g=ctx.createGain();g.gain.setValueAtTime(0,t);if(up){g.gain.linearRampToValueAtTime(pk*lv*.15,t+D*.25);g.gain.linearRampToValueAtTime(pk*lv,t+D*.6);g.gain.linearRampToValueAtTime(0,t+D);}else{g.gain.linearRampToValueAtTime(pk*lv,t+.3);g.gain.exponentialRampToValueAtTime(.0001,t+D);}   /* 끌 때: 바로 들리고 길게 천천히 사라짐 */
    o.connect(g).connect(bG);o.start(t);o.stop(t+D+.05); }
  const s=ctx.createBufferSource();s.buffer=noise;s.loop=true;const f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=3;
  f.frequency.setValueAtTime(up?400:1800,t);f.frequency.exponentialRampToValueAtTime(up?1800:400,t+D);
  const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk*.25,t+D*.6);g.gain.linearRampToValueAtTime(0,t+D);
  s.connect(f).connect(g).connect(bG);s.start(t);s.stop(t+D+.05); }
/* 띠또띠또 아르페지오: 부스터 켜면 0에서 1.5초 동안 서서히 커지고 끄면 서서히 사라짐. 빌드 소리를 안 가리게 한 옥타브 위에서 작게 */
let bArp=null;
function bArpFade(on){ bInit(); if(!bArp){ bArp=ctx.createGain();bArp.gain.value=0;bArp.connect(bG); } const t=ctx.currentTime;
  bArp.gain.cancelScheduledValues(t);bArp.gain.setValueAtTime(bArp.gain.value,t);bArp.gain.linearRampToValueAtTime(on?1:0,t+(on?1.5:2.4));   /* 끌 때 길게 천천히 사라짐 */ }
function bSched(s,t){ if(!bArp||(!boosting&&bArp.gain.value<.002)) return; const ch=at(s).ch,m=ch.t[[0,2,4,1,3,2,4,3][s%8]]+24,acc=s%4===0;
  osc('sine',hz(m),t,.12,bArp,acc?.03:.02,.004); }
function tick(){ /* 많이 늦었으면 지난 박은 건너뜀 (지난 시간에 예약하면 소리가 안 나고 몰려서 뭉개짐) */ while(nextT<ctx.currentTime-.02){nextT+=S16;step++;} while(nextT<ctx.currentTime+LOOK){ if(PENDS&&step%16===0){ useSong(PENDS); PENDS=0; step=LOOP0*16; }   /* 곡 바뀜: 마디 첫 박에서 새 곡 A 부터 */ const sw=step%2?(SWING-.5)*2*S16:0;sched(step,nextT+sw);bed(step,nextT);supSched(step,nextT+sw);ordSched(step,nextT+sw);overSched(step,nextT+sw);bSched(step,nextT+sw);nextT+=S16;step++;}}

/* 아이폰 무음 스위치에서도 들리게: 미디어 재생으로 알리고 무음 audio 를 같이 틂 */
let unlockEl=null;
function iosUnlock(){
  try{ if(navigator.audioSession) navigator.audioSession.type='playback'; }catch(e){}
  if(unlockEl) return;
  const sr=8000,n=sr/2,buf=new ArrayBuffer(44+n*2),v=new DataView(buf),w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i));};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  unlockEl=document.createElement('audio');unlockEl.src=URL.createObjectURL(new Blob([buf],{type:'audio/wav'}));unlockEl.loop=true;unlockEl.setAttribute('playsinline','');
  unlockEl.play().catch(()=>{});
}
/* 게임 상태 → 음악: 내 말 = sel, 주입 = 본체 주입·섞기 수, 부착 = 칸 번호 (방향 = 칸÷4, 층 = 칸%4) */
let sig='',FB=null,wasIn=false,lastSel=-1,PREV=null,lastPrev=null;
/* 배경음: 끝 화면에서 '배경음 지정' 하면 그 말의 그 빌드(주입 수·붙인 카드)를 저장, 메뉴에서 그 말 고르면 그 곡이 나옴 */
let BGM={}; try{ BGM=JSON.parse(localStorage.getItem('uju_bgm')||'{}')||{}; }catch(e){}
function setBGM(){ BGM[ME]={inj:INJ,ord:ORD.slice(),att:ATT.map(x=>x.slice())}; try{ localStorage.setItem('uju_bgm',JSON.stringify(BGM)); }catch(e){} return true; }   /* FB = 확인용 부스터 강제 */
function sync(){
  const ingame=typeof GAME!=='undefined'&&GAME.on&&!GAME.over, build=typeof GAME!=='undefined'&&GAME.on;   /* 끝 화면에서도 그 판 빌드 음악 그대로 */
  ME=sel; INJ=0; ORD.length=0; ATT.forEach(x=>x.length=0);
  if(PREV){ ME=PREV.sel; INJ=PREV.inj; (PREV.ord||[]).forEach(v=>ORD.push(v)); PREV.att.forEach((x,k)=>{ ATT[k]=x.slice(); }); }   /* 믹싱 창: 고른 빌드를 들려줌 */
  else if(build){ for(const g of GAME.gains){ if(g.mode==='attach'&&g.slot!==undefined){ const k=Math.floor(g.slot/4), j=g.slot%4; ATT[k][j]=g.id; }
      else if(g.mode==='merge'||(g.mode==='inject'&&g.id===sel)){ INJ++; ORD.push(g.id); } }
    ATT.forEach((x,k)=>{ ATT[k]=x.filter(v=>v!==undefined); }); }
  else { const bg=BGM[sel]; if(bg){ INJ=bg.inj; (bg.ord||[]).forEach(v=>ORD.push(v)); bg.att.forEach((x,k)=>{ ATT[k]=x.slice(); }); } }   /* 메뉴: 말 고르면 그 말 곡 (배경음으로 지정한 빌드가 있으면 그 빌드로) */
  const pid=PREV?PREV.id:null; if(pid!==lastPrev&&pid!==null){ step=0; nextT=ctx.currentTime+.06; SEC=0; } lastPrev=pid;   /* 다른 빌드를 누르면 곡 처음부터 */
  { const w=wantSong(); if(ingame&&!wasIn){ useSong(w); PENDS=0; } else if(w!==CURS&&w!==PENDS) PENDS=w; }   /* 판 시작이면 바로 그 곡, 판 중엔 다음 마디에 바꿈 */
  if((ingame&&!wasIn)||(!build&&!PREV&&sel!==lastSel)){ step=0; nextT=ctx.currentTime+.06; SEC=0; }   /* 판 시작·말 바꿈 → 곡 처음(인트로)부터 */ wasIn=ingame; lastSel=sel;
  for(let i=0;i<8;i++) on[i]=i===ME||SONG[SEC].lay.includes(i);
  const b=FB!==null?FB:(typeof BOOSTVIS!=='undefined'&&BOOSTVIS);
  const ns=SEC+'|'+ME+'|'+INJ+'|'+ATT.map(x=>x.join('.')).join('/')+'|'+on.join('');
  if(ns!==sig){ sig=ns; applyMix(); }
  if(b!==boosting){ boosting=b; bSweep(b); lay.forEach((x,i)=>{ if(i!==3&&i<8) x.f.frequency.setTargetAtTime(b?Math.min(18000,CUT[i]*3.5):CUT[i],ctx.currentTime,b?.08:.35); }); }
}
let enabled=true;
try{ enabled=localStorage.getItem('uju_music')!=='off'; }catch(e){}
function start(){ if(!enabled) return; iosUnlock(); try{ if(!ctx) init(); if(ctx.state!=='running') ctx.resume(); }catch(e){ return; }
  if(playing) return; playing=true; step=0; nextT=ctx.currentTime+.08; timer=setInterval(()=>{ try{ sync(); tick(); }catch(e){} },25); }
function stop(){ playing=false; clearInterval(timer); if(ctx) ctx.suspend(); }
function toggle(){ enabled=!enabled; try{ localStorage.setItem('uju_music',enabled?'on':'off'); }catch(e){} if(enabled) start(); else stop(); return enabled; }
/* 아이폰은 손 뗄 때(touchend)·클릭 때만 소리를 열어줌 → 여러 신호에서, 게임 터치 처리보다 먼저(capture) 받고, 멈춰 있으면 다시 깨움 */
['touchend','click','pointerup','keydown','touchstart','pointerdown'].forEach(k=>addEventListener(k,()=>{ if(enabled&&(!playing||(ctx&&ctx.state!=='running'))) start(); },{capture:true,passive:true}));
document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&enabled&&playing&&ctx&&ctx.state!=='running') ctx.resume(); });
/* 효과음(sfx.js)이 같은 소리판·화음을 쓰게 */
function sfxIO(){ if(!ctx||!playing||ctx.state!=='running') return null; return {ctx,master:sfxOut,ch:at(Math.max(0,step-1)).ch,S16,hz,noise,ME}; }
function hitS(k){ if(!ctx||!playing) return -1; const now=ctx.currentTime; let b=-1; for(const t of MSK[k]) if(t<=now&&t>b) b=t; return b; }
function pulseS(k,kk=7){ const b=hitS(k); return b<0?0:Math.exp(-(ctx.currentTime-b)*kk); }
/* 스펙트럼: 악기(층)마다 소리 높낮이별 크기 (눈금 막대가 스르륵 움직이게). 처음 부를 때 분석기를 붙임 */
const SPA={};
function spec(i){ if(!ctx||!playing||!lay[i]) return null; let a=SPA[i]; if(!a){ const an=ctx.createAnalyser(); an.fftSize=256; an.smoothingTimeConstant=.82; lay[i].f.connect(an); a=SPA[i]={an,d:new Uint8Array(an.frequencyBinCount)}; } a.an.getByteFrequencyData(a.d); return a.d; }
function hitOf(i){ if(!ctx||!playing) return -1; const now=ctx.currentTime; let b=-1; for(const t of MK[i]) if(t<=now&&t>b) b=t; return b; }
function pulse(i,k=8){ const b=hitOf(i); if(b<0||!lay[i]) return 0; return Math.exp(-(ctx.currentTime-b)*k)*Math.min(1,lay[i].g.gain.value*1.5); }   /* 0~1: 방금 쳤으면 1, 점점 0 (그 악기가 안 들리면 0) */
return {song:()=>({cur:CURS,pend:PENDS,n:SONGS[CURS].n,bpm:BPM}),setSong:k=>{ PENDS=k; },setAmb:v=>{ SFXCFG.ambVol=v; if(amb) amb.gain.setTargetAtTime(v,ctx.currentTime,.03); },setVol:v=>{ SFXCFG.musicVol=v; if(master) master.gain.setTargetAtTime(v,ctx.currentTime,.03); },start,stop,toggle,pulse,hitOf,pulseS,spec,notesSince,now:()=>ctx?ctx.currentTime:0,setBGM,preview:b=>{PREV=b;},setBGMFor:(b)=>{BGM[b.sel]={inj:b.inj,ord:(b.ord||[]).slice(),att:b.att.map(x=>x.slice())};try{localStorage.setItem('uju_bgm',JSON.stringify(BGM));}catch(e){}},sfxIO,_boost:v=>{FB=v;},get on(){ return enabled; },state:()=>({rms:+rms(meter).toFixed(4),sup:+rms(supMeter).toFixed(4),bed:+rms(bedMeter).toFixed(4),ctx:ctx&&ctx.state,playing,ME,INJ,ATT:ATT.map(x=>x.slice()),on:on.slice(),boosting})};
})();
