const rows=[
 ['fire','모탄 발사','짧고 낮은 공기 + 거문고 저음'],['hit','모탄 타격','매트 + 굵은 현'],['birth','자탄 생성','작은 모닥불 파열'],['rain','자탄 타격','작은 빗방울'],['density','자탄 밀도 비교','1 → 3 → 6개 이상 (음량 상한)'],['move','이동','은은한 바람'],['start','부스터 발동','두꺼운 공기 + 낮은 현'],['hold','부스터 유지','낮은 대나무 바람'],['stop','부스터 종료','기존 종료음 유지 + 바람 감쇠'],['strike','부스터기 타격','강한 매트 + 낮은 현'],['create','부스터기 생성','거문고 단음'],['dismiss','부스터기 파열','타격과 동일한 음원'],['battle','복합 전투 예시 (30초)','동일한 입력 시나리오로 비교']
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
   else if(k==='move'){pSpd=10;if(!nat)fx.audition('move','fuel')}
   else if(k==='still')pSpd=0;
   else if(k==='start'||k==='stop'){boost=k==='start';BOOSTVIS=boost;fx.boostChange(boost);}
   else if(['create','dismiss','strike'].includes(k)){if(theme==='gugak'||theme==='saeng'||nat)fx.variation(k,'sword',PL,true);else fx.coreCue(k==='strike'?'cut':k==='create'?'draw':'cleave',2,PL);}
   else fx.coreCue(k,k==='fire'?2:0,PL);
 };
 // All admissions use the actual rolling window and the real candidate's grouping.
 for(let tick=0;tick<duration-.07;tick+=.025){
   while(index<events.length&&events[index][0]<=tick+.00001){const [t,k,n]=events[index++];clock=t;run(k,n);}
   clock=tick;fx.boostChange(boost);fx.siaTick();
 }
 clock=duration-.05;fx.resetCore();return offline.startRendering();
};
// Mobile playback: use a native in-page media element, not a live Web Audio destination.
// The rendered samples and game mixer above stay exactly the same (no loudness normalization).
const media=document.querySelector('#nativeAudio'),cache=new Map();let serial=0,current=null;
function wav(channels,rate){
 const len=channels[0].length,n=channels.length,buf=new ArrayBuffer(44+len*n*2),v=new DataView(buf);
 const str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
 str(0,'RIFF');v.setUint32(4,36+len*n*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,n,true);v.setUint32(24,rate,true);v.setUint32(28,rate*n*2,true);v.setUint16(32,n*2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,len*n*2,true);
 let peak=0;
 for(let i=0;i<len;i++)for(let c=0;c<n;c++){const x=Math.max(-1,Math.min(1,channels[c][i]||0));peak=Math.max(peak,Math.abs(x));v.setInt16(44+(i*n+c)*2,Math.round(x*(x<0?32768:32767)),true);}
 return {blob:new Blob([buf],{type:'audio/wav'}),peak};
}
const silence=URL.createObjectURL(wav([new Float32Array(1200)],8000).blob);
function halt(){serial++;current=null;media.pause();document.querySelectorAll('button[data-mode]').forEach(b=>b.classList.remove('on'));}
function setText(s){document.querySelector('#status').textContent=s;}
function playbackSession(){try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(_){}}
function playReady(entry,key,nat,button,token){
 if(token!==serial)return;
 const name=(nat?'B · 자연음':'A · 기존')+' · '+rows.find(r=>r[0]===key)[1];
 current={token,name,button,peak:entry.peak};media.src=entry.url;media.load();
 document.querySelector('#audioName').textContent=name;
 button.classList.add('on');setText('준비 완료 · 아래 ▶ 버튼으로도 재생할 수 있어');
 if(entry.peak<.00001){setText('렌더된 소리가 무음이야. 다른 효과음 또는 팔레트를 확인해 줘.');return;}
 try{const p=media.play();if(p&&p.catch)p.catch(()=>{if(token===serial)setText('재생 준비 완료 · 아래 오디오의 ▶를 직접 눌러 줘.');});}
 catch(_){if(token===serial)setText('아래 오디오의 ▶를 직접 눌러 줘.');}
}
media.addEventListener('playing',()=>{if(current&&current.token===serial)setText('재생 중 · '+current.name+' (피크 '+(20*Math.log10(current.peak)).toFixed(1)+' dBFS)');});
media.addEventListener('ended',()=>{if(current&&current.token===serial){current.button.classList.remove('on');setText('재생 종료 · 아래 ▶로 다시 듣기');}});
media.addEventListener('error',()=>{if(current&&current.token===serial)setText('오디오 파일 재생 오류 · Safari에서 이 페이지를 열어 다시 시도해 줘.');});
async function play(key,nat,button){
 halt();const token=serial;playbackSession();
 try{
   const theme=document.querySelector('#theme').value,cacheKey=[key,nat,theme].join(':');
   let entry=cache.get(cacheKey);
   if(entry){playReady(entry,key,nat,button,token);return;}
   // Invoke the media route from the real tap, before asynchronous offline rendering.
   media.src=silence;media.load();try{const p=media.play();if(p&&p.catch)p.catch(()=>{});}catch(_){}
   setText('음원 준비 중…');
   const buf=await sample(key,nat,theme);
   const result=wav(Array.from({length:buf.numberOfChannels},(_,c)=>buf.getChannelData(c)),buf.sampleRate);
   entry={url:URL.createObjectURL(result.blob),peak:result.peak};cache.set(cacheKey,entry);
   playReady(entry,key,nat,button,token);
 }catch(e){if(token===serial)setText('음원 준비 오류: '+e.message);console.error(e);}
}
const tbody=document.querySelector('#rows');for(const [key,name,desc] of rows){const tr=document.createElement('tr');const label=document.createElement('td');label.textContent=name;const sub=document.createElement('small');sub.textContent=desc;label.appendChild(sub);tr.appendChild(label);
 for(const nat of [false,true]){const td=document.createElement('td'),b=document.createElement('button');b.textContent=nat?'B 듣기':'A 듣기';b.dataset.mode=nat?'B':'A';b.addEventListener('click',()=>play(key,nat,b));td.appendChild(b);tr.appendChild(td);}
 tbody.appendChild(tr);}
document.querySelector('#stop').onclick=()=>{halt();setText('정지')};document.querySelector('#theme').onchange=()=>{halt();setText('기존 팔레트 변경')};
