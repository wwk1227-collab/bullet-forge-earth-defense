const rows=[
 ['fire','모탄 발사','짧고 낮은 공기 + 거문고 저음'],['hit','모탄 타격','매트 + 굵은 현'],['birth','자탄 생성','작은 모닥불 파열'],['rain','자탄 타격','작은 빗방울'],['density','자탄 밀도 비교','1 → 3 → 6개 이상 (음량 상한)'],['move','이동','은은한 바람'],['start','부스터 발동','두꺼운 공기 + 낮은 현'],['hold','부스터 유지','낮은 대나무 바람'],['stop','부스터 종료','기존 종료음 유지 + 바람 감쇠'],['strike','부스터기 타격','강한 매트 + 낮은 현'],['create','부스터기 생성','거문고 단음'],['dismiss','부스터기 파열','국악 A는 제거 · 자연음 B 보존'],['battle','복합 전투 예시 (30초)','동일한 입력 시나리오로 비교']
];
const sample=(key,nat,theme)=>{
 // Configuration and mixer copied from the exact candidate sources.
 // CONFIG
 PHYSFX.theme=theme;PHYSFX.siaNatural=nat;PERF.coreSix=true;PERF.sfxPhys=true;PERF.bladeSound=true;
 const duration=key==='battle'?31:key==='density'?7:5;
 const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
 if(!Offline)throw Error('이 기기의 Web Audio 오프라인 처리가 지원되지 않아.');
 const offline=new Offline(2,duration*24000,24000);
 let clock=0,sfxOut,sel=2,seed=42,pSpd=0,BOOSTVIS=false,exhausted=false;
 const Math=Object.create(globalThis.Math);Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const ctx={get currentTime(){return clock},state:'running',sampleRate:offline.sampleRate,destination:offline.destination};
 for(const m of ['createGain','createBuffer','createBufferSource','createOscillator','createStereoPanner','createDynamicsCompressor','createBiquadFilter'])ctx[m]=offline[m].bind(offline);
 // MIXER
 const GAME={on:true,over:false},PL={x:0,z:0},WPN={on:true},cycleStrike=()=>true,skillOf=()=> 'sword';
 const MUSIC={sfxIO:()=>({ctx,master:sfxOut})},document={hidden:false},window={};
 const setInterval=()=>0,setTimeout=()=>0;
 // EXACT
 const fx=SFXPHYS,events=[],put=(t,k,n=1)=>events.push([t,k,n]);
 const repeat=(k,n=3)=>{for(let i=0;i<n;i++)put(.5+i*1.2,k)};
 if(key==='density'){put(.5,'rain',1);put(2.1,'rain',3);put(3.7,'rain',9);put(5.3,'rain',24);}
 else if(key==='move'){put(.45,'move');put(3.8,'still')}
 else if(key==='start'){put(.5,'start');put(.8,'stop')}
 else if(key==='hold'||key==='stop'){put(.45,'start');put(key==='hold'?4.3:2.5,'stop')}
 else if(key==='battle'){
   for(let t=.32;t<30;t+=.74){put(t,'fire');put(t+.13,'hit');put(t+.24,'birth',t>15?9:3);put(t+.31,'rain',t>15?14:4);}
   for(let t of [2.2,10.1,20.5]){put(t,'start');put(t+.35,'create');put(t+.8,'strike');put(t+1.45,'strike');put(t+2,'dismiss');put(t+2.2,'stop');}
   put(.1,'move');put(29.8,'still');
 }else repeat(key);
 events.sort((a,b)=>a[0]-b[0]);let index=0,boost=false;
 const run=(k,n)=>{
   if(k==='rain'||k==='birth'){for(let i=0;i<n;i++)fx.coreCue(k==='rain'?'hit':'child',k==='rain'?'kid':0,PL);}
   else if(k==='move'){pSpd=10}
   else if(k==='still')pSpd=0;
   else if(k==='start'||k==='stop'){boost=k==='start';BOOSTVIS=boost;fx.boostChange(boost);}
   else if(['create','dismiss','strike'].includes(k)){if(theme==='gugak'||theme==='saeng'||nat)fx.variation(k,'sword',PL,true);else fx.coreCue(k==='strike'?'cut':k==='create'?'draw':'cleave',2,PL);}
   else fx.coreCue(k,k==='fire'?2:0,PL);
 };
 // All admissions use the actual rolling window and the real candidate's grouping.
 for(let tick=0;tick<duration-.07;tick+=.025){
   while(index<events.length&&events[index][0]<=tick+.00001){const [t,k,n]=events[index++];clock=t;run(k,n);}
   clock=tick;fx.boostChange(boost);fx.siaTick();fx.gugakMovementTick(pSpd,!nat&&!boost);
 }
 clock=duration-.05;fx.resetCore();return offline.startRendering();
};
let live=null,serial=0,context=null,cache=new Map();
function halt(){serial++;if(live){try{live.stop()}catch(_){}live=null;}document.querySelectorAll('button[data-mode]').forEach(b=>b.classList.remove('on'));}
function setText(s){document.querySelector('#status').textContent=s;}
async function play(key,nat,button){
 halt();let token=serial;
 try{
   const AC=window.AudioContext||window.webkitAudioContext;context??=new AC();await context.resume();
   let theme=document.querySelector('#theme').value,cacheKey=[key,nat,theme].join(':');
   setText('준비 중…');let buf=cache.get(cacheKey);
   if(!buf){buf=await sample(key,nat,theme);cache.set(cacheKey,buf);}
   if(token!==serial)return;
   const src=context.createBufferSource();src.buffer=buf;src.connect(context.destination);live=src;button.classList.add('on');setText((nat?'B · 자연음':'A · 기존')+' · '+rows.find(r=>r[0]===key)[1]);src.onended=()=>{if(live===src){live=null;button.classList.remove('on');setText('재생 종료')}};src.start();
 }catch(e){if(token===serial)setText('재생 오류: '+e.message);console.error(e);}
}
const tbody=document.querySelector('#rows');for(const [key,name,desc] of rows){const tr=document.createElement('tr');const label=document.createElement('td');label.textContent=name;const sub=document.createElement('small');sub.textContent=desc;label.appendChild(sub);tr.appendChild(label);
 for(const nat of [false,true]){const td=document.createElement('td'),b=document.createElement('button');b.textContent=nat?'B 듣기':'A 듣기';b.dataset.mode=nat?'B':'A';b.addEventListener('click',()=>play(key,nat,b));td.appendChild(b);tr.appendChild(td);}
 tbody.appendChild(tr);}
document.querySelector('#stop').onclick=()=>{halt();setText('정지')};document.querySelector('#theme').onchange=()=>{halt();setText('기존 팔레트 변경')};
