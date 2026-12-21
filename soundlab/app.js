const $=id=>document.getElementById(id),set=(id,s)=>$(id).textContent=s,press=(el,v)=>el.setAttribute('aria-pressed',String(v));
const fields={vol:['전체',1.2],launch:['발사',.9],imp:['타격',1.4],kill:['파괴',1.2],boost:['부스터',.8],dist:['동료 가청 거리',90,1,5],split:['자탄 분열',1],splitHz:['첫 음 높이',2200,10,300]};
const keys=Object.keys(fields), initial=()=>Object.fromEntries(keys.map(k=>[k,defaults[k]]));
const labels={fire:'발사',spread:'산탄',hit:'타격',break:'파괴',cut:'근접 타격',cleave:'근접 파괴',hurt:'피격',empty:'탄 부족',start:'가속',stop:'감속',draw:'무기 생성',fold:'무기 소멸',split:'자탄 분열'};
const tracks=runs.map((r,i)=>({...r,label:['1인 · 첫 교전','8인 · 합동 전투','8인 · 마지막 몰아치기'][i],duration:30,id:'run'+i}));
const sounds=[];
function addSound(key,hero,label){sounds.push({...isolated(key,hero),label,id:key+hero,key})}
CHARNAME.forEach((name,i)=>addSound('launch',i,name+' · 발사'));
for(const [k,l] of Object.entries({hit:'운석 타격',break:'운석 파괴',hurt:'내 피격',empty:'탄 부족',boost:'부스터 켜기 · 끄기'}))addSound(k,0,l);
for(const i of [1,2,4,7]) addSound('blade',i,CHARNAME[i]+' · '+(i===1?'원형 검':i===7?'망치':'광선검'));
addSound('spin',3,'하늬 · 회오리');addSound('split',0,'자탄 분열 · 후보');
const choices=['확정','수정','제외'],storage='uju.lab.v1';
let data={A:initial(),B:initial(),notes:{}},side='A',scene=tracks[0],repeat=false;
function validate(d){
 const clean={notes:{}};
 for(const s of ['A','B']){
   clean[s]=initial();
   for(const k of keys){const v=d[s][k];if(!Number.isFinite(v)||v<(fields[k][3]||0)||v>fields[k][1])throw Error(k);clean[s][k]=v}
 }
 for(const item of [...tracks,...sounds])for(const s of ['A','B']){
   const id=item.id+s,n=d.notes[id];if(n)clean.notes[id]={v:choices.includes(n.v)?n.v:'',m:String(n.m||'').slice(0,3000)};
 }
 return clean;
}
try{if(localStorage.getItem(storage))data=validate(JSON.parse(localStorage.getItem(storage)))}catch{set('status','저장값 확인 필요')}
function save(){try{localStorage.setItem(storage,JSON.stringify(data));set('status','이 기기에 저장됨')}catch{set('status','저장 안 됨 · 파일로 저장해 줘')}}
const desc=()=>({version:1,source:revision,PHYSFX:{A:data.A,B:data.B},reviews:[...tracks,...sounds].flatMap(it=>['A','B'].flatMap(s=>{let n=data.notes[it.id+s];return n&&(n.v||n.m)?[{id:it.id,scene:it.label,side:s,...n}]:[]}))});
$('copy').onclick=async()=>{const msg=JSON.stringify(desc(),null,2);try{await navigator.clipboard.writeText(msg);set('status','복사 완료 · 대화에 붙여넣기')}catch{prompt('복사할 설정',msg)}};
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(desc(),null,2)],{type:'application/json'}));a.download='UJU-soundlab.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{try{
 const f=e.target.files[0];if(!f)return;
 const d=JSON.parse(await f.text());if(d.version!==1)throw Error();
 const next=validate({...d.PHYSFX,notes:Object.fromEntries(d.reviews.map(n=>[n.id+n.side,n]))});
 if(confirm('이 기기의 A/B 설정과 청취 기록을 파일 내용으로 바꿀까?')){stop();data=next;cache.clear();save();panel()}
}catch{set('notice','UJU 사운드랩 설정 파일을 확인해 줘.')}finally{e.target.value=''}};
let ac,source,started=0,pos=0,playing=false,token=0,raf,timer;
const cache=new Map();
function elapsed(){return source?Math.min(scene.duration,ac.currentTime-started):pos}
function stop(at=elapsed()){
 token++;clearTimeout(timer);cancelAnimationFrame(raf);
 if(source){source.onended=null;source.stop();source.disconnect();source=null}
 pos=at;playing=false;set('play','▶ 재생');draw()
}
async function play(){
 stop();if(pos>=scene.duration-.005)pos=0;
 const id=token;
 playing=true;set('notice','');set('play','준비 중…');
 try{
   ac??=new (window.AudioContext||window.webkitAudioContext)();await ac.resume();
   if(id!==token)return;
   const key=scene.id+JSON.stringify(data[side]);
   let buffer=cache.get(key);
   if(!buffer){
     buffer=await renderScene(scene,{...data[side]});
     if(id!==token)return;
     if(cache.size>=3)cache.delete(cache.keys().next().value);
     cache.set(key,buffer);
   }
   source=ac.createBufferSource();source.buffer=buffer;source.connect(ac.destination);
   started=ac.currentTime-pos;source.start(0,pos);set('play','Ⅱ 일시 정지');
   source.onended=()=>{if(id!==token)return;source=null;stop(0);if(repeat)play()};
   draw()
 }catch(e){if(id===token){stop();set('notice','재생을 시작하지 못했어. '+e.message)}}
}
$('play').onclick=()=>playing?stop():play();
$('restart').onclick=()=>{stop(0);play()};
$('repeat').onclick=()=>press($('repeat'),repeat=!repeat);
let seeking=false;
$('seek').oninput=e=>{seeking=seeking||playing;stop(+e.target.value)};
$('seek').onchange=()=>{if(seeking)play();seeking=false};
function change(s){if(side===s)return;const resume=playing;stop();side=s;panel();if(resume)play()}
$('aa').onclick=()=>change('A');$('bb').onclick=()=>change('B');
function replaceSet(d){const resume=playing;stop();data[side]=d;save();panel();if(resume)play()}
$('reset').onclick=()=>replaceSet(initial());
$('clone').onclick=()=>{if(confirm('B의 수치를 A와 같게 바꿀까?')){side='B';replaceSet({...data.A})}};
const note=()=>data.notes[scene.id+side]??={m:'',v:''};
$('memo').oninput=e=>{note().m=e.target.value;save()};
$('memo').maxLength=3000;
function panel(){
 press($('aa'),side==='A');press($('bb'),side==='B');
 set('mixLabel',side+' · 믹서');set('rec',scene.label+'  /  설정 '+side);
 $('memo').value=note().m;
 $('verdict').replaceChildren(...choices.map(v=>{
   const b=document.createElement('button');b.textContent=v;press(b,note().v===v);
   b.onclick=()=>{note().v=note().v===v?'':v;save();panel()};return b}));
 const list=scene.key==='split'?['vol','split','splitHz']:!scene.key?keys.slice(0,6):['vol',...({launch:['launch'],hit:['imp'],break:['kill'],boost:['boost']}[scene.key]||[])];
 $('sliders').replaceChildren(...list.map(k=>{
   const [label,max,step=.01,min=0]=fields[k],el=document.createElement('label');
   el.className='slider';el.innerHTML='<span class="row"><span>'+label+' <code>PHYSFX.'+k+'</code></span><output></output></span><input type="range">';
   const input=el.querySelector('input'),out=el.querySelector('output');
   Object.assign(input,{min,max,step,value:data[side][k]});out.value=input.value;
   input.oninput=()=>{out.value=input.value;data[side][k]=+input.value;save()};
   input.onchange=()=>{if(playing||scene.key)play()};
   return el;
 }));
 set('tag',scene.key?'SFX  /  '+String(sounds.indexOf(scene)+1).padStart(2,'0'):'REPLAY  /  0'+(tracks.indexOf(scene)+1));
 set('title',scene.label);set('meta',scene.key?(scene.key==='split'?'기존 분열음 · 핵심음 모드에서는 꺼짐':'게임 효과음 단독 청취'):
 CHARNAME[scene.hero]+' · '+(scene.difficulty==='easy'?'쉬움':'보통')+' · '+fmt(scene.from)+' – '+fmt(scene.from+30));
 set('info',scene.key?'게임 코드에서 직접 재생해.':scene.roster.map((v,i)=>(i?'동료 '+i:'나')+' '+CHARNAME[v]).join(' / '));
}
function fmt(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')}
let bars=[],marks=[];
function pick(item){
 stop(0);scene=item;$('seek').max=scene.duration;
 bars=Array(78).fill(0);marks=[];
 for(const e of scene.events){
   const t=e[0]/scene.fps;
   bars[Math.min(77,Math.floor(t*78/scene.duration))]+=labels[e[1]]?1:.1;
   if(labels[e[1]])marks.push([t,CHARNAME[scene.roster?.[e[3]]??scene.hero]+' · '+labels[e[1]]]);
 }
 panel();draw();
}
function mode(single){
 press($('battle'),!single);press($('single'),single);
 const items=single?sounds:tracks;
 $('pick').replaceChildren(...items.map((it,i)=>new Option(it.label,i)));
 $('pick').onchange=e=>pick(items[+e.target.value]);pick(items[0])
}
function draw(){
 cancelAnimationFrame(raf);
 const t=elapsed(),pct=t/scene.duration,c=$('wave'),g=c.getContext('2d');
 if(c.width!==780){c.width=780;c.height=160}
 g.clearRect(0,0,780,160);const peak=Math.max(1,...bars);
 bars.forEach((n,i)=>{const h=7+140*Math.sqrt(n/peak);g.fillStyle=i<78*pct?'#abf3c5':'#7382b2';g.fillRect(i*10,80-h/2,6,h)});
 g.fillStyle='white';g.fillRect(pct*776,0,3,160);
 $('seek').value=t;set('time',fmt(t)+' / '+fmt(scene.duration));
 let lo=0,hi=marks.length;while(lo<hi){const mid=(lo+hi)>>1;if(marks[mid][0]<=t)lo=mid+1;else hi=mid}
 set('events',lo?marks[lo-1][1]:'');
 if(source)raf=requestAnimationFrame(draw)
}
$('battle').onclick=()=>mode(false);$('single').onclick=()=>mode(true);
set('version','GAME  /  '+revision.slice(0,7));mode(false);
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>set('status','온라인 전용'));


if(location.hash==="#check"){const test=async()=>{
 const out=document.createElement('pre');document.body.prepend(out);
 const log=s=>out.textContent+=s+'\n';
 try{
  for(const item of [...tracks,...sounds]){
   const buf=await renderScene(item,initial());
   const a=buf.getChannelData(0);
   const peak=a.reduce((v,x)=>Math.max(v,Math.abs(x)),0);
   if(!(peak>.00001&&peak<1.01))throw Error(item.label+' '+peak);
   log(item.label+' '+peak.toFixed(3));
   if(!item.key){
    const b=(await renderScene(item,initial())).getChannelData(0);
    if(!b.every((x,i)=>Math.abs(x-a[i])<.00001))throw Error('A/B drift');
   }
  }
  for(const [key,name] of Object.entries({launch:'launch',hit:'imp',break:'kill',boost:'boost'})){
    const b=await renderScene(isolated(key,0),{[name]:0});
    if(b.getChannelData(0).some(v=>v!==0))throw Error('mute '+name);
  }
  log('PASS');
 }catch(e){log(e.stack)}
};
test()}
