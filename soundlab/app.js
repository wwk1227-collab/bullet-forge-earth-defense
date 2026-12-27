const $=id=>document.getElementById(id),set=(id,s)=>$(id).textContent=s,press=(el,v)=>el.setAttribute('aria-pressed',String(v));
const fields={vol:['전체',1.2],launch:['발사',.9],imp:['타격',1.4],kill:['파괴',1.2],boost:['부스터',.8],dist:['효과음 반경',22,1,5],split:['자탄 분열',1],hurt:['내 피격',1.2,.001],emptyWood:['탄 부족음 · 0 기존 / 1 나무구슬',1,1],walnut:['나무구슬',1.4],magGather:['모이기',1.4],magOrbit:['회전',1],magLaunch:['자탄 발사',1.4],splitHz:['첫 음 높이',2200,10,300]};
const keys=Object.keys(fields), initial=()=>Object.fromEntries(keys.map(k=>[k,k==='dist'?Math.min(22,defaults[k]):defaults[k]]));
const palette={
 original:'기존 초능력 · 자탄 발사와 지구 피격은 무음',
 saeng:'캐릭터별 부스터 · 소금 발사와 대금 회전 · 대금과 생황 나선폭풍',
 rock:'일렉 기타 · 디스토션 · 뮤트 · 하이햇 · 탐 · 킥 · 크래시 · 코드 · 베이스 · 베이스와 킥',
 classic:'피치카토 · 트롬본 · 실로폰 · 트라이앵글 · 팀파니 · 대북 · 심벌 · 합주 · 현악 · 저음 현과 북',
 retro:'사각파 · 저음 신스 · 전자음 · 비프 · 전자 드럼 · 펄스 · 노이즈 · 화음 · 슬라이드 · 저음'
};
const labels={roll:'자탄 분열',plant:'폭풍 설치',flight:'자탄 생성',tail:'모탄 비행',child:'자탄 발사',earth:'지구 피격',magGather:'자탄 모이기',magLaunch:'자탄 발사',magOrbit:'자탄 회전',fire:'발사',spread:'산탄',hit:'타격',break:'파괴',cut:'근접 타격',cleave:'근접 파괴',hurt:'피격',empty:'탄 부족',start:'가속',stop:'감속',draw:'무기 생성',fold:'무기 파열',split:'자탄 분열'};
const tracks=runs.map((r,i)=>({...r,label:['1인 · 첫 교전','8인 · 합동 전투','8인 · 마지막 몰아치기','1인 · 태을 자탄 부스터'][i],duration:30,id:'run'+i}));
const groups=['타격 시','발사 시','파괴 시','이동 시','자원 사용과 생산 시','카드 선택과 사용'],sounds=[];
const off='핵심음 모드에서 꺼짐 · 미리 듣기',candidate='시안 · 게임에는 아직 연결 안 됨';
function add(group,key,label,hero=0,info='',gauge=''){
 sounds.push({...isolated(key,hero),label,id:key+hero+gauge,key,group,info,gauge})
}
const sequence=[['fire',0],['fire',2],['child',0],['hit','kid'],['hit',0],['hit','large'],['break',0],['break','special'],['start',0],['earth',0]];
const demo={key:'demo',id:'demo0',hero:0,label:'전투 음색 10종',info:'시연 · 모탄부터 지구 피격까지 한 번씩',group:2,fps:30,duration:10,events:sequence.map(([k,v],i)=>[i*30,k,v,0,0,0,null])};
const cueNames=['모탄 발사','시아 · 거대 모탄','자탄 발사','자탄 착탄','모탄 착탄','대형 운석 착탄','운석 파괴','특수 운석 파괴','부스터','지구 피격'];
demo.events.splice(9,0,[257,'stop',0,0,0,0,null]);
sounds.push(demo);
sequence.forEach(([k,v],i)=>{
 if([0,1,4,6,8].includes(i))return;
 sounds.push({...demo,label:cueNames[i]+' · 테마',key:'solo',id:'theme'+i,group:[2,2,2,1,1,1,3,3,4,1][i],duration:1.5,info:'테마별 단독 청취',events:[[0,k,v,0,0,0,null]]})
});
add(1,'hit','운석 타격');add(1,'hurt','내 피격');
for(const [k,label] of [['kid','12 · 자탄 타격'],['light','13 · 가벼운 모탄 타격'],['heavy','14 · 무거운 모탄 타격']])
 add(1,k,label,0,'전투 음색과 동일 · 두 번 재생');
for(const it of sounds.filter(x=>['theme3','theme5','hit0'].includes(x.id))){
 const e=it.events[0];it.events=[8,32].map(f=>[f,...e.slice(1)]);it.duration=1.8;it.info='전투 음색과 동일 · 두 번 재생';
}
const births={hero:0,key:'births',id:'births',group:2,wind:'saeng',fps:30,duration:5,label:'자탄 생성 · 3~15발',info:'은아 · 1~3발은 3발음, 4발부터 6발음',events:[]};
for(let n=1;n<=5;n++)for(let j=0;j<n;j++)births.events.push([(n-1)*30,'child',3,0,0,0,null]);
sounds.push(births);
const weaponSet={...isolated('weaponSet',0),key:'weaponSet',id:'weaponSet',group:1,wind:'saeng',label:'무기 생성과 파열 · 8인',info:'캐릭터별 생성 → 파열 · 여울은 원형 검, 나머지는 검 계열'};
sounds.push(weaponSet);
const finishSet={...isolated('finishSet',1),key:'finishSet',id:'finishSet',group:3,wind:'saeng',label:'근접 파괴 4인 비교',info:'여울 → 시아 → 윤슬 → 우리'};
sounds.push(finishSet);
const rockReview={hero:0,key:'rockReview',id:'rockReview',group:1,wind:'saeng',fps:30,duration:4.4,
 label:'운석 타격 · 일반과 대형',info:'국악 · 일반 → 대형 두 번씩',events:[0,1,2,3].map(i=>[8+i*30,'hit',i%2?'large':0,0,0,0,null])};
sounds.push(rockReview);
const hitReview={...isolated('hitReview',0),key:'hitReview',id:'hitReview',label:'타격음 · 윤슬 · 시아 · 태을 · 우리',group:1,wind:'saeng',info:'국악 · 12 → 13 → 14 → 여울 19 → 윤슬 17 → 시아 19 → 태을 세 번째 → 우리 타격 4종'};
sounds.push(hitReview);
for(const i of [1,2,4,7]){
 const n=CHARNAME[i]+' · ';
 add(1,'blade',n+(i===1?'원형 검':i===7?'망치':'광선검')+' 연속 듣기',i);
 for(const [k,l] of Object.entries({draw:'17 · 무기 생성',fold:'17 · 무기 파열',swing:'18 · 휘두르기',cut:'19 · 운석 때리기',miss:'20 · 헛침'}))
   add(1,k,n+l,i,k==='miss'?'타격 없이 선회음만 재생해.':'');
 add(3,'cleave',n+'근접 파괴',i)
}
CHARNAME.forEach((name,i)=>add(2,'launch','08 · '+name+' 모탄 발사',i));
function traditional(key,label,hero=0){
 add(2,key,label,hero,'국악 · 단독 청취');const item=sounds.at(-1);item.wind='saeng';return item;
}
const taeul=traditional('taeul','태을 · 모이기 → 회전 → 발사',6);
traditional('magGather','태을 · 풍경과 훈으로 자탄 모이기',6);
const conch=traditional('magOrbit','태을 · 나각 자탄 회전',6);
traditional('launch','태을 · 국악 모탄 · 편종',6).id='taeulMain6';
traditional('magLaunch','태을 · 모은 자탄 발사 · 용고',6);
const signals=traditional('signals','경고음과 명중음 비교',5);
signals.info='거리 0 · 유노 발사 → 피격 → 탄 부족 → 내 명중 → 아군 3명 명중';
const compare=traditional('magCompare','태을 · 모탄과 모은 자탄',6);
compare.info='모탄은 편종, 모은 자탄은 용고 · 두 번 반복';
const bullets=traditional('bullets','모탄 비행 → 분열 → 자탄 생성');
traditional('split','09 · 자탄 분열 · 두르르릅');
traditional('tail','10 · 모탄 비행 · 굵은 단소');
traditional('flight','11 · 자탄 생성 · 15발');
traditional('plant','하늬 · 나선폭풍 설치',3);
add(2,'spin','하늬 · 나선폭풍 (선택 음색)',3);
function winds(k,label,wind,group=2){
 const item={...isolated(k,3),key:k,id:k+'3'+wind,group,label,wind:'saeng',info:'국악 고정 시연 · 생황'};
 sounds.push(item);return item;
}
const organ=winds('pipes','하늬 · 관악기 합주 · 생황','saeng');
winds('storm','하늬 · 나선폭풍 · 대금과 생황','saeng');
winds('spiral','하늬 · 나선탄 · 소금 발사와 대금 회전','gugak').info='국악 고정 시연 · 소금 발사 → 대금 회전';
const instruments=['가야금','해금','거문고','소금','양금','장구','편종','아쟁'];
const birthPairs=instruments.map((name,hero)=>({hero,key:'birthPair',id:'birthPair'+hero,group:2,wind:'saeng',fps:30,duration:2,
 label:CHARNAME[hero]+' · '+name+' 자탄 생성',info:'3발 → 6발',events:[[0,'child',3,0,0,0,null],[30,'child',6,0,0,0,null]]}));
const birthSet={hero:0,key:'birthSet',id:'birthSet',group:2,wind:'saeng',fps:30,duration:16,
 label:'자탄 생성 · 8인 비교',info:'캐릭터마다 3발 → 6발',events:[],heroes:{}};
for(const pair of birthPairs)for(const [offset,k,n] of pair.events){
 const f=pair.hero*60+offset;
 birthSet.heroes[f]=pair.hero;
 birthSet.events.push([f,k,n,0,0,0,null]);
}
sounds.push(birthSet,...birthPairs);
const contactSet={...birthSet,key:'contactSet',id:'contactSet',group:1,label:'8인 모탄 타격과 공용 매트 자탄',info:'모탄 → 자탄 세 번',events:[],heroes:{}};
for(let h=0;h<8;h++)for(const offset of [5,32,39,46]){
 const f=h*60+offset;
 contactSet.heroes[f]=h;
 contactSet.events.push([f,'hit',offset>5?'kid':0,0,0,0,null]);
}
sounds.push(contactSet);
const skills=instruments.map((name,hero)=>({...isolated('skills',hero),key:'skills',id:'skills'+hero,group:1,wind:'saeng',
 label:CHARNAME[hero]+' · '+name+' · 특수기와 충전',info:'음색 시연 · 검 → 실드 → 호위무사 → 터렛 → 튕김과 충전'}));
sounds.push(...skills);
const boostSet=winds('boostSet','부스터 · 8인 이어 듣기','saeng',4);
boostSet.info='한 명당 3초 · 시작 → 유지 → 종료';
instruments.forEach((name,hero)=>{
 sounds.push({...isolated('phrase',hero),key:'phrase',id:'phrase'+hero,group:4,wind:'saeng',
   label:CHARNAME[hero]+' · '+name+' 부스터',info:'국악 · 강한 첫음 → 2.3초 연주 → 종료'});
});
add(3,'break','15 · 운석 파괴');
add(4,'boost','부스터 켜기 · 끄기');
add(4,'move','01 · 속도 상승',0,off);add(4,'start','02 · 부스터 켜기');
add(4,'motor','03 · 부스터 지속',0,'은아 · 선택 음색');add(4,'deplete','04 · 연료 소진 종료',0,'은아 · 연료 소진 시 종료음');
add(4,'stop','05 · 직접 종료');add(4,'bed','16 · 행성 바탕음 (지구)',0,off);
add(5,'empty','탄 부족');
for(const [g,n] of Object.entries({fuel:'연료',ammo:'탄통',bt:'부스터 탄',xp:'경험치'})){
 add(5,'tick','06 · '+n+' 10% 충전',0,off,g);add(5,'full','07 · '+n+' 가득 참',0,off,g)
}
add(6,'cardPick','카드 선택',0,candidate);add(6,'cardUse','카드 사용',0,candidate);

// CHARACTER REVIEW
const preset=s=>s==='A'?{...initial(),theme:'saeng'}:{...initial(),theme:'original',boost:.35,vol:.8,launch:.35,imp:.7,hurt:.55,emptyWood:0};
const choices=['확정','수정','제외'],storage='uju.lab.v1';
let data={A:preset('A'),B:preset('B'),notes:{}},side='A',scene=tracks[0],repeat=false;
const reviewItems=[...tracks,...sounds,...characterScenes,{id:'flute3gugak',label:'이전 대금 부스터'},{id:'magSolo6',label:'태을 · 이전 거문고 단독 시안'},{id:'storm3gugak',label:'나선폭풍 · 이전 A안'},{id:'pipes3gugak',label:'관악기 시연 · 이전 A안'}];
function validate(d){
 const clean={notes:{}};
 for(const s of ['A','B']){
   clean[s]=preset(s);if(d[s].theme==='gugak')clean[s].theme='saeng';else if(Object.hasOwn(palette,d[s].theme))clean[s].theme=d[s].theme;
   for(const k of keys){const raw=d[s][k]??preset(s)[k],v=k==='dist'?Math.min(raw,22):raw;if(!Number.isFinite(v)||v<(fields[k][3]||0)||v>fields[k][1])throw Error(k);clean[s][k]=v}
 }
 for(const item of reviewItems)for(const s of ['A','B']){
   const id=item.id+s,n=d.notes[id];if(n)clean.notes[id]={v:choices.includes(n.v)?n.v:'',m:String(n.m||'').slice(0,3000)};
 }
 return clean;
}
try{if(localStorage.getItem(storage))data=validate(JSON.parse(localStorage.getItem(storage)))}catch{set('status','저장값 확인 필요')}
function save(){try{localStorage.setItem(storage,JSON.stringify(data));set('status','이 기기에 저장됨')}catch{set('status','저장 안 됨 · 파일로 저장해 줘')}}
const desc=()=>({version:1,source:revision,PHYSFX:{A:data.A,B:data.B},reviews:reviewItems.flatMap(it=>['A','B'].flatMap(s=>{let n=data.notes[it.id+s];return n&&(n.v||n.m)?[{id:it.id,scene:it.label,side:s,...n}]:[]}))});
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
 pos=at;playing=false;set('play','▶ 재생');draw();syncCharacterReview()
}
function silent(){return data[side].theme==='original'&&['theme2','theme9'].includes(scene.id)}
async function play(){if(silent())return;
 stop();if(pos>=scene.duration-.005)pos=0;
 const id=token;
 playing=true;set('notice','');set('play','준비 중…');syncCharacterReview();
 try{
   ac??=new (window.AudioContext||window.webkitAudioContext)();await ac.resume();
   if(id!==token)return;
   const key=scene.id+limitTrial+JSON.stringify(data[side]);
   let buffer=cache.get(key);
   if(!buffer){
     buffer=await renderScene(scene,{...data[side],limitTrial});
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
$('reset').onclick=()=>replaceSet(preset(side));
$('clone').onclick=()=>{if(confirm('B의 수치를 A와 같게 바꿀까?')){side='B';replaceSet({...data.A})}};
const note=()=>data.notes[scene.id+side]??={m:'',v:''};
$('memo').oninput=e=>{note().m=e.target.value;save()};
$('memo').maxLength=3000;
$('tone').onchange=e=>replaceSet({...data[side],theme:e.target.value});
$('demo').onclick=()=>{group=2;mode(true);play()};
const shortcuts={contactSet,birthSet,births,weaponSet,finishSet,rockReview,hitReview,signals,skills:skills[2],boostSet,taeul,compare,conch,bullets,organ:sounds.find(it=>it.key==='storm'),throw:sounds.find(it=>it.key==='spiral')};
for(const [id,item] of Object.entries(shortcuts))$(id).onclick=()=>{group=item.group;mode(true,item);play()};
function panel(){
 const voice=scene.wind||data[side].theme;
 $('tone').value=voice;$('tone').disabled=!!scene.wind;
 for(const [id,item] of Object.entries(shortcuts))press($(id),scene===item);
 set('lineup',scene.wind?'고정 시연 · 전투 다시 듣기에서 음색을 바꿀 수 있어.':side+' · '+palette[voice]);
 press($('aa'),side==='A');press($('bb'),side==='B');
 set('mixLabel',side+' · 믹서');set('rec',scene.label+'  /  설정 '+side);
 $('memo').value=note().m;
 $('verdict').replaceChildren(...choices.map(v=>{
   const b=document.createElement('button');b.textContent=v;press(b,note().v===v);
   b.onclick=()=>{note().v=note().v===v?'':v;save();panel()};return b}));
 const list=scene.characterReview?Array.from(new Set(['vol',...scene.mix])):scene.key==='taeul'?['vol','magGather','magOrbit','magLaunch']:scene.key==='bullets'?['vol','launch','split','splitHz']:['pipes','flute','spiral'].includes(scene.key)?['vol','boost','launch']:scene===demo?['vol','launch','imp','kill','boost','hurt']:scene.key==='split'?['vol','split','splitHz']:!scene.key?keys:['vol',...({launch:['launch'],flight:['launch'],tail:['launch'],hit:['imp'],break:['kill'],birthSet:['launch'],birthPair:['launch'],births:['launch'],weaponSet:['launch'],finishSet:['imp'],cleave:['imp'],rockReview:['imp'],hitReview:['imp','launch'],cut:['imp'],draw:['launch'],fold:['launch'],solo:['imp','launch','kill','hurt'],signals:['launch','hurt','walnut','imp'],skills:['launch','imp','boost'],phrase:['boost'],boostSet:['boost'],boost:['boost'],start:['boost'],stop:['boost'],motor:['boost'],deplete:['boost'],hurt:['hurt'],empty:['emptyWood','walnut'],magGather:['magGather'],magCompare:['launch','magLaunch'],magLaunch:['magLaunch'],magOrbit:['magOrbit'],kid:['imp'],light:['imp'],heavy:['imp']}[scene.key]||[])];
 $('sliders').replaceChildren(...list.map(k=>{
   const [label,max,step=.01,min=0]=fields[k],el=document.createElement('label');
   el.className='slider';el.innerHTML='<span class="row"><span>'+label+' <code>PHYSFX.'+k+'</code></span><output></output></span><input type="range">';
   const input=el.querySelector('input'),out=el.querySelector('output');
   Object.assign(input,{min,max,step,value:data[side][k]});out.value=input.value;
   input.oninput=()=>{out.value=input.value;data[side][k]=+input.value;save()};
   input.onchange=()=>{if(playing||scene.key)play()};
   return el;
 }));
 set('tag',scene.characterReview?'CHARACTER  /  '+heroShapes[scene.hero]:scene.key?'SFX  /  '+String(sounds.indexOf(scene)+1).padStart(2,'0'):'REPLAY  /  0'+(tracks.indexOf(scene)+1));
 set('title',scene.label);set('meta',silent()?'기존 음색에서 무음 · 다른 음색을 골라 줘':scene.key?(scene.info||'게임 효과음 단독 청취'):
 CHARNAME[scene.hero]+' · '+(scene.difficulty==='easy'?'쉬움':'보통')+' · '+fmt(scene.from)+' – '+fmt(scene.from+30));
 for(const id of ['play','restart','repeat','seek'])$(id).disabled=silent();
 set('info',scene.characterReview?'캐릭터별 단독 청취':scene.key?groups[scene.group-1]:scene.roster.map((v,i)=>(i?'동료 '+i:'나')+' '+CHARNAME[v]).join(' / '));
 syncCharacterReview();
}
function fmt(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')}
let bars=[],marks=[];
function pick(item){
 stop(0);scene=item;$('seek').max=scene.duration;
 bars=Array(78).fill(0);marks=[];
 for(const e of scene.events){
   const t=e[0]/scene.fps;
   bars[Math.min(77,Math.floor(t*78/scene.duration))]+=labels[e[1]]?1:.1;
   if(scene===demo)marks.push([t,e[1]==='stop'?'부스터 종료':cueNames[e[0]/30]]);else if(labels[e[1]])marks.push([t,CHARNAME[scene.roster?.[e[3]]??scene.hero]+' · '+labels[e[1]]]);
 }
 if(scene.key==='skills')marks=scene.events.map(([f,k,w])=>[f/30,({sword:'검',shield:'실드',escort:'호위무사',turret:'터렛'}[w]||'')+' '+({create:'생성',strike:'타격',dismiss:'파열',bounce:'튕김',fuelFull:'부스터 충전',ammoFull:'탄 충전'}[k])]);
 if(scene===boostSet)marks=instruments.map((n,i)=>[i*3,CHARNAME[i]+' · '+n]);
 if(scene===contactSet)marks=scene.events.map(([f,k,n])=>[f/30,CHARNAME[scene.heroes[f]]+(n?" · 매트":" · "+instruments[scene.heroes[f]])]);
 if(scene===birthSet||scene.key==='birthPair')marks=scene.events.map(([f,k,n])=>{
   const h=scene.heroes?.[f]??scene.hero;
   return [f/30,CHARNAME[h]+' · '+instruments[h]+' · '+n+'발'];
 });
 if(scene===births)marks=[1,2,3,4,5].map(n=>[n-1,n*3+'발 · '+(n===1?'3발음':'6발음')]);
 if(scene===weaponSet)marks=scene.events.map(([f,k,h])=>[f/30,CHARNAME[h]+' · '+instruments[h]+' · '+labels[k]]);
 if(scene===finishSet)marks=scene.events.map(([f,k,h])=>[f/30,CHARNAME[h]+' · 근접 파괴']);
 if(scene===rockReview)marks=scene.events.map(([f,k,v])=>[f/30,v?'대형 운석 착탄':'운석 타격']);
 if(scene===hitReview)marks=scene.events.map(([f],i)=>[f/30,['12 자탄','13 모탄','14 대형','여울 19 타격','윤슬 17 생성','윤슬 17 파열','시아 19 타격','태을 세 번째 · 검 파열','우리 · 검 타격','우리 · 실드 타격','우리 · 호위무사 타격','우리 · 터렛 발사'][i]]);
 if(scene===signals)marks=['유노 발사','내 피격','탄 부족','내 명중 · 유노','아군 명중 · 시아','아군 명중 · 태을','아군 명중 · 유노'].map((n,i)=>[i,n]);
 if(scene===compare)marks=[0,1.2,2.4,3.6].map((t,i)=>[t,i%2?'모은 자탄 · 용고':'모탄 · 편종']);
 if(scene.key==='pipes')marks=[[0,'소금 · 부스터'],[1.73,'소금 · 발사'],[2.12,'대금 · 회전'],[3.5,'생황 · 나선폭풍']];
 panel();draw();
}
let group=1;
function mode(single,chosen){
 characterMode=false;$('characterReview').hidden=true;$('legacyReview').hidden=false;$('pick').hidden=false;
 press($('characterMode'),false);
 $('groups').hidden=!single;
 if(single)$('groups').replaceChildren(...groups.map((name,i)=>{
   const b=document.createElement('button');b.textContent=(i+1)+'. '+name;press(b,group===i+1);
   b.onclick=()=>{group=i+1;mode(true)};return b;
 }));
 press($('battle'),!single);press($('single'),single);
 const items=single?sounds.filter(x=>x.group===group):tracks;
 $('pick').replaceChildren(...items.map((it,i)=>new Option(it.label,i)));
 $('pick').onchange=e=>pick(items[+e.target.value]);$('pick').selectedIndex=chosen?items.indexOf(chosen):0;pick(chosen||items[0])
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
let limitTrial=new URLSearchParams(location.search).get('limit')==='10';
function limitButtons(){press($('uncapped'),!limitTrial);press($('capped'),limitTrial)}
function chooseLimit(v){
 if(limitTrial===v)return;
 const resume=playing;
 stop(0);limitTrial=v;limitButtons();draw();
 if(resume)play();
}
$('uncapped').onclick=()=>chooseLimit(false);$('capped').onclick=()=>chooseLimit(true);limitButtons();
set('version','GAME  /  '+revision.slice(0,7));
if(!location.hash||location.hash==='#characters')openCharacters();
else mode(false,tracks.find(t=>'#'+t.id===location.hash));
if(shortcuts[location.hash.slice(1)]){group=shortcuts[location.hash.slice(1)].group;mode(true,shortcuts[location.hash.slice(1)])}
if(/^#birthPair[0-7]$/.test(location.hash)||['#skills6','#skills7','#cut2','#blade1','#draw1'].includes(location.hash)){
 const item=sounds.find(x=>x.id===location.hash.slice(1));group=item.group;mode(true,item);
}
if(location.hash==='#storm'){group=2;mode(true,sounds.find(it=>it.key==='storm'&&it.wind==='saeng'))}
if(location.hash==='#spiral'){group=2;mode(true,sounds.find(it=>it.key==='spiral'))}
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>set('status','온라인 전용'));


if(location.hash==="#check-characters"){
 const test=async()=>{
   const out=document.createElement('pre');out.id='characterCheck';document.body.prepend(out);
   try{
     for(const hero of heroEntries){if(!hero.launch||!hero.skill||!hero.stop)throw Error('missing cue')}
     for(const item of characterScenes){
       const buffer=await renderScene(item,preset('A'));
       const a=buffer.getChannelData(0),peak=a.reduce((v,x)=>Math.max(v,Math.abs(x)),0);
       if(!Number.isFinite(peak)||peak>1.01||peak<.00001)throw Error(item.id+' peak '+peak);
       out.textContent+=item.id+' '+peak.toFixed(3)+'\\n';
     }
     out.textContent+='PASS '+characterScenes.length;
   }catch(e){out.textContent+=e.stack}
 };test();
}
if(location.hash==="#check"){const test=async()=>{
 const out=document.createElement('pre');document.body.prepend(out);
 const log=s=>out.textContent+=s+'\n';
 try{
  for(const item of [...tracks,...sounds]){
   const buf=await renderScene(item,item.key==='solo'?preset('A'):initial());
   const a=buf.getChannelData(0);
   const peak=a.reduce((v,x)=>Math.max(v,Math.abs(x)),0);
   if(!(peak>.00001&&peak<1.01))throw Error(item.label+' '+peak);
   log(item.label+' '+peak.toFixed(3));
   if(!item.key){
    const again=await renderScene(item,initial());
    for(let ch=0;ch<2;ch++){
      const left=buf.getChannelData(ch),right=again.getChannelData(ch);
      let max=0,at=0;
      for(let i=0;i<left.length;i++){
        const delta=Math.abs(left[i]-right[i]);
        if(!Number.isFinite(delta))throw Error('nonfinite sample');
        if(delta>max){max=delta;at=i}
      }
      log('ch'+ch+' max '+max.toExponential(2)+' @ '+(at/buf.sampleRate).toFixed(3)+'s');
      if(max>=.00001)throw Error('A/B drift '+item.label);
    }
   }
  }
  for(const [key,name] of Object.entries({launch:'launch',hit:'imp',break:'kill',boost:'boost'})){
    const b=await renderScene(isolated(key,0),{[name]:0});
    if(b.getChannelData(0).some(v=>v!==0))throw Error('mute '+name);
  }
  for(const theme of Object.keys(palette).slice(1)){
    const mix=await renderScene(demo,{...initial(),theme});
    const pcm=mix.getChannelData(0);
    for(let i=0;i<10;i++){
      const peak=pcm.subarray(i*mix.sampleRate,(i+1)*mix.sampleRate).reduce((m,v)=>Math.max(m,Math.abs(v)),0);
      if(!(peak>.001&&peak<1))throw Error(theme+' '+cueNames[i]+' '+peak);
    }
    log(theme+' 10/10');
  }
  const a=await renderScene(tracks[2],preset('A')),b=await renderScene(tracks[2],preset('A'));
  for(let c=0;c<2;c++){
    const ref=a.getChannelData(c);
    if(!b.getChannelData(c).every((x,i)=>Math.abs(x-ref[i])<.00001))throw Error('gugak drift');
  }
  for(const item of [taeul,bullets,organ]){
    const buf=await renderScene(item,preset('A'));
    const pcm=buf.getChannelData(0);
    const segments=item===taeul?[[0,.48],[.8,3.4],[3.67,4.3]]:item===bullets?[[0,.3],[.96,1.2],[1.86,2.1]]:[[0,.42],[2,4]];
    for(const [start,end] of segments){
      if(!pcm.subarray(start*buf.sampleRate,end*buf.sampleRate).some(v=>Math.abs(v)>.001))throw Error(item.id+' missing '+start);
    }
    log(item.id+' OK');
  }
  const grouped=await renderScene(births,preset('A'));
  const expected=await renderScene({...births,events:[3,6,9,12,15].map((n,i)=>[i*30,'child',n,0,0,0,null])},preset('A'));
  const wave=grouped.getChannelData(0),ref=expected.getChannelData(0),rate=grouped.sampleRate;
  if(wave.some((v,i)=>Math.abs(v-ref[i])>.00001))throw Error('child count mismatch');
  for(let j=0;j<5;j++){
    const slice=wave.subarray(j*rate,j*rate+rate*.52);
    if(!slice.some(v=>Math.abs(v)>.004)||j===1&&!slice.some((v,i)=>Math.abs(v-wave[i])>.005)||j>1&&slice.some((v,i)=>Math.abs(v-wave[rate+i])>.0001))throw Error('child variant '+j);
  }
  log('3 and 6 child clips OK, 9-15 capped at 6');
  const pairs=await renderScene(birthSet,preset('A')),seen=[];
  for(let i=0;i<16;i++){
    const clip=pairs.getChannelData(0).subarray(i*rate,i*rate+Math.floor(rate*.52));
    if(!clip.some(x=>Math.abs(x)>.003)||seen.some(prev=>!clip.some((v,j)=>Math.abs(v-prev[j])>.005)))throw Error('child timbre '+i);
    seen.push(clip);
  }
  log('16 distinct child clips OK');
  const weapons=await renderScene(weaponSet,preset('A'));
  for(const [f,k,h] of weaponSet.events){
    const i=Math.round(f*weapons.sampleRate/30);
    if(!weapons.getChannelData(0).subarray(i,i+weapons.sampleRate*.4).some(v=>Math.abs(v)>.003))throw Error('weapon '+h+' '+k);
  }
  log('8 weapon pairs OK');
  for(const item of skills){
    const b=await renderScene(item,preset('A')),pcm=b.getChannelData(0);
    for(const [f,k] of item.events){
      const i=Math.round(f*b.sampleRate/30);
      if(!pcm.subarray(i,i+b.sampleRate*.45).some(x=>Math.abs(x)>.0001))throw Error(item.id+' '+k);
    }
  }
  log('120 skill and charge cues OK');
  for(const item of skills){
    let ref;
    for(const skill of ['sword','escort','turret']){
      const b=await renderScene({...item,duration:1,events:[[0,'dismiss',skill,0,0,0,null]]},preset('A'));
      const pcm=b.getChannelData(0);
      if(!pcm.some(x=>Math.abs(x)>.003)||ref&&pcm.some((x,i)=>Math.abs(x-ref[i])>.00001))throw Error('shatter '+item.id+' '+skill);
      ref=pcm;
    }
  }
  log('8 escort and turret shatters match sword OK');
  for(const id of ['theme3','kid0','light0','heavy0','cut1','cut2','draw1','draw4','fold4','rockReview','hitReview','cleave1','cleave2','cleave4','cleave7','finishSet']){
    const item=sounds.find(x=>x.id===id),buf=await renderScene(item,preset('A')),pcm=buf.getChannelData(0);
    for(const [frame,k,skill] of item.events){
      const at=frame/item.fps;
      const part=(a,b)=>pcm.subarray((at+a)*buf.sampleRate,(at+b)*buf.sampleRate);
      if(!part(0,.2).some(v=>Math.abs(v)>.002))throw Error('quiet '+id);
      if(k==='strike'&&skill==='escort'){
        if(part(.4,.65).some(v=>Math.abs(v)>.001))throw Error('long escort '+id);
      }else if(['draw','fold','strike','cleave'].includes(k)&&!part(.45,.65).some(v=>Math.abs(v)>.001))throw Error('short '+id);
    }
  }
  log('individual hits and Yoonseul tails OK');
  const checkSignals=await renderScene(signals,preset('A'));
  const alertPCM=checkSignals.getChannelData(0),sr=checkSignals.sampleRate;
  for(let i=0;i<7;i++)if(!alertPCM.subarray(i*sr,(i+1)*sr).some(x=>Math.abs(x)>.001))throw Error('silent signal '+i);
  for(const item of tracks)for(const limitTrial of [true,false]){
    const audit={total:0,missed:0};
    await renderScene({...item,audit},{...initial(),theme:'saeng',limitTrial});
    log(item.label+(limitTrial?' capped':' open')+' peak '+audit.peak+' child '+audit.children+' blocked '+audit.blocked);
    if(!audit.total||!audit.peak||(limitTrial?audit.peak>10:audit.blocked>0)||audit.far)throw Error('signal priority '+item.label);
  }
  const reel=await renderScene(boostSet,preset('A'));
  const pcm8=reel.getChannelData(0);
  for(let i=0;i<8;i++){
    const peak=(a,b)=>pcm8.subarray((3*i+a)*reel.sampleRate,(3*i+b)*reel.sampleRate).reduce((m,x)=>Math.max(m,Math.abs(x)),0);
    if(!(peak(0,.17)>.01&&peak(.3,1)>.005&&peak(1.95,2.28)>.005&&peak(2.32,2.6)>.01&&peak(2.8,2.99)<.001))throw Error('boost phases '+i);
  }
  log('8 boost sequences OK');
  const pair=await renderScene(compare,preset('A'));
  const samples=pair.getChannelData(0),span=Math.round(pair.sampleRate*1.2);
  const rms=k=>Math.sqrt(samples.subarray(k*span,(k+1)*span).reduce((sum,x)=>sum+x*x,0)/span);
  if(![0,1,2,3].every(i=>rms(i)>.001))throw Error('Taeul missing cue');
  for(const [field,muted] of [['launch',0],['magLaunch',1]]){
    const mix=await renderScene(compare,{...preset('A'),[field]:0});
    const a=mix.getChannelData(0);
    for(let i=0;i<4;i++){
      const audible=a.subarray(i*span+1200,(i+1)*span).some(v=>Math.abs(v)>.001);
      if(audible===(i%2===muted))throw Error('Taeul routing '+field);
    }
  }
  log('Taeul main / volley OK');
  log('gugak replay OK');log('PASS');
 }catch(e){log(e.stack)}
};
test()}
