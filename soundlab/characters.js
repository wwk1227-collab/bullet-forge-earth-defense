const heroShapes=['오각','원','삼각','수리검','별','사각','팔각','육각'];
const skillNames={sword:'검',shield:'실드',escort:'호위무사',turret:'터렛'};
const preferredSkills=['escort','shield','sword','sword','sword','turret','turret','sword'];
const commonKidScene={id:'shared-child-pad-v2',key:'character',characterReview:true,hero:0,group:2,
 label:'8종 공용 · 자탄 타격',info:'시아의 부드러운 매트 타격음 · 모든 캐릭터 동일',fps:30,wind:'saeng',
 events:[[0,'hit','kid',0,0,0,null]],duration:.85,mix:['imp']};
const smallBreakScene={id:'shared-mat-break-v1',key:'character',characterReview:true,hero:0,group:2,
 label:'8종 공용 · 작은 운석 격파',info:'승인된 매트음에서 파생한 묵직한 타격',fps:30,wind:'saeng',
 events:[[0,'break',0,0,0,0,null]],duration:.85,mix:['kill']};
const largeBreakScene={id:'shared-heavy-bag-break',key:'character',characterReview:true,hero:0,group:2,
 label:'8종 공용 · 큰 운석 격파',info:'강한 샌드백 펀치풍 · 큰 운석/특수 운석 격파',fps:30,wind:'saeng',
 events:[[0,'break','special',0,0,0,null]],duration:1.3,mix:['kill']};
const characterScenes=[commonKidScene,smallBreakScene,largeBreakScene];
const heroEntries=CHARNAME.map((name,hero)=>{
 const event=(key,value=0)=>[0,key,value,0,0,0,null];
 const cue=(id,label,events,duration,mix,extra={})=>{
   const scene={id:'char'+hero+'-'+id,key:'character',characterReview:true,hero,group:2,
     label:name+' · '+label,info:'국악 · 기존 효과음',fps:30,wind:'saeng',events,duration,mix,...extra};
   characterScenes.push(scene);
   return scene;
 };
 const from=(key,id,label,mix,extra={})=>{
   const {events,duration}=isolated(key,hero);
   return cue(id,label,events,duration,mix,extra);
 };
 const boost=(id,label,crop,duration)=>cue(id,label,[event('start',hero)],duration,['boost'],{
   crop,renderDuration:2.3,info:'국악 · 낮고 부드러운 부스터 연속음'
 });
 const entries={
   launch:from('launch','launch','모탄 발사',['launch']),
   impact:cue('impact','모탄 타격',[event('hit',0)],1.1,['imp']),
   birth:cue('birth','자탄 생성 · 3발 → 6발',birthPairs[hero].events,2,['launch'],{
     info:'국악 · 기존 3발·6발 시연'
   }),
   kid:commonKidScene,
   smallBreak:smallBreakScene,largeBreak:largeBreakScene,
   move:from('move','move','이동음',['vol'],{info:'자연 바람 · 실제 전투 이동에 연결'}),
   start:boost('start','부스터 발동',0,.24),
   hold:boost('hold','부스터 유지',.3,1.8),
   stop:cue('stop','부스터 종료',[event('stop',hero)],.85,['boost']),
   mixReview:cue('mix-review','부스터·발사·타격 믹스',[[0,'fire',hero,0,0,0,null],[18,'start',hero,0,0,0,null],[23,'fire',hero,0,0,0,null],[34,'hit',0,0,0,0,null],[44,'hit','kid',0,0,0,null],[55,'strike',preferredSkills[hero],0,0,0,null],[69,'break',0,0,0,0,null],[81,'stop',hero,0,0,0,null]],3.6,['boost','launch','imp','kill'],{info:'모탄 발사 → 부스터 시작 → 유지 중 발사·타격·격파 → 종료'}),
   skill:{}
 };
 for(const [skill,label] of Object.entries(skillNames)){
   entries.skill[skill]={
     strike:cue(skill+'-strike','부스터기 타격 · '+label,[event('strike',skill)],1.15,['imp'],{
       melee:skill==='sword'||skill==='shield',...(skill==='sword'&&[3,4,6].includes(hero)?{info:'시아 검 타격 기반 · 굵고 찰진 배트형 충격'}:{})
     }),
     dismiss:cue(skill+'-dismiss','부스터기 파열 · '+label,[event('dismiss',skill)],1.15,['launch']),
     create:cue(skill+'-create','부스터기 생성 · '+label,[event('create',skill)],1.15,['launch'])
   };
 }
 if([3,4,6].includes(hero))entries.instrumentSword=cue('instrument-sword-compare','검 타격 비교 · 배트 → 악기',
   [[0,'strike','sword',0,0,0,null],[45,'strikeInstrument','sword',0,0,0,null]],2.8,['imp'],
   {melee:true,info:'앞: 적용된 배트형 · 뒤: 더 굵게 울리는 국악기 후보(청취용)'});
 if(hero===3){
   const parent=isolated('spiral',hero),storm=isolated('storm',hero);
   entries.parentSpin=cue('parent-spin','모탄 회전음',parent.events.filter(e=>e[1]==='spin'),
     parent.duration,['vol'],{info:'국악 · 굵은 대금 바람 회전만 청취'});
   entries.rangeTick=cue('range-tick','범위 틱 피해음',[0,8,16,24,32].map(f=>[f,'rangeTick',0,0,0,0,null]),1.6,['imp'],{info:'실제 피해음 · 최대 초당 약 4회 · 매트음'});
   entries.skillSpin=cue('skill-spin','부스터기 회전음',storm.events.filter(e=>e[1]==='spin'),
     storm.duration,['vol'],{info:'국악 · 폭풍 회전만 청취'});
 }
 if(hero===6)entries.skillSpin=from('magOrbit','skill-spin','부스터기 회전음',['magOrbit']);
 return entries;
});
let characterMode=false,heroIndex=2,heroSkill=preferredSkills[heroIndex];
function heroButton(item,label='▶ 재생'){
 const b=document.createElement('button');
 b.type='button';
 b.dataset.cue=item.id;
 b.dataset.label=label;
 b.textContent=label;
 b.setAttribute('aria-label',item.label+' '+label);
 b.onclick=()=>{
   if(scene===item&&playing){stop(0);return}
   pick(item);play();
 };
 return b;
}
function renderHeroRows(){
 const e=heroEntries[heroIndex],s=e.skill[heroSkill],list=[
   ['모탄 발사 (생성)',e.launch],
   ['모탄 타격',e.impact],
   ...(e.parentSpin?[['모탄 회전음',e.parentSpin],['범위 틱 피해음',e.rangeTick,'묶음 재생']]:[]),
   ['자탄 생성',e.birth,'3발 · 6발'],
   ['자탄 타격',e.kid,'공용 부드러운 매트'],
   ['작은 운석 격파음',e.smallBreak,'공용 매트'],
   ['큰 운석 격파음',e.largeBreak,'공용 · 강한 샌드백'],
   ['이동음',e.move,'공용 자연 바람'],
   ['부스터 발동',e.start],
   ['부스터 유지',e.hold],
   ['부스터 종료',e.stop],
   ['부스터·발사·타격 믹스',e.mixReview,'연속 비교'],
   ['부스터기 타격음',s.strike,heroSkill==='sword'&&[3,4,6].includes(heroIndex)?'배트형 타격':heroSkill==='escort'&&heroIndex===2?'볼륨 보정':''],
   ...(e.instrumentSword&&heroSkill==='sword'?[['검 음색 비교',e.instrumentSword,'배트형 → 악기형 후보']]:[]),
   ['부스터기 생성음',s.create],
   ['부스터기 강화음',null,'독립 효과음 미배정'],
   ['부스터기 강화된 타격음',null,'독립 효과음 미배정'],
   ...(e.skillSpin?[['부스터기 회전음',e.skillSpin]]:[])
 ];
 $('heroReviewTitle').textContent=CHARNAME[heroIndex]+' · '+heroShapes[heroIndex];
 $('skillPick').value=heroSkill;
 $('heroTabs').replaceChildren(...CHARNAME.map((name,i)=>{
   const b=document.createElement('button'),small=document.createElement('small');
   b.type='button';b.textContent=name;small.textContent=heroShapes[i];b.append(small);
   press(b,i===heroIndex);
   b.onclick=()=>selectHero(i);
   return b;
 }));
 $('heroRows').replaceChildren(...list.map(([label,item,hint='',other],i)=>{
   const row=document.createElement('div'),title=document.createElement('div'),actions=document.createElement('div');
   row.className='heroCue';title.className='heroCueLabel';actions.className='heroCueButtons';
   title.textContent=label;
   if(hint){const small=document.createElement('small');small.textContent=hint;title.append(small);}
   if(item){
     row.dataset.cues=[item,...(other||[])].map(x=>x.id).join(' ');
     actions.append(heroButton(item,other?'▶ 타격':'▶ 재생'));
     if(other)actions.append(heroButton(other[0],'▶ 파열'));
   }else{
     const disabled=document.createElement('button');
     disabled.type='button';disabled.disabled=true;disabled.textContent='미배정';
     actions.append(disabled);
   }
   row.append(title,actions);return row;
 }));
 syncCharacterReview();
}
function syncCharacterReview(){
 if(!characterMode)return;
 for(const b of $('heroRows').querySelectorAll('button[data-cue]')){
   const active=scene.id===b.dataset.cue;
   const verdict=data.notes[b.dataset.cue+side]?.v;
   b.textContent=active&&playing?'■ 정지':b.dataset.label+(verdict?' · '+verdict:'');
   press(b,active);
   b.setAttribute('aria-label',b.textContent+(verdict?' '+verdict:''));
 }
 for(const row of $('heroRows').querySelectorAll('.heroCue')){
   row.classList.toggle('current',(row.dataset.cues||'').split(' ').includes(scene.id));
 }
 $('heroStop').disabled=!playing;
 set('heroReviewStatus',(playing?'재생 중 · ':'선택 · ')+scene.label+' / '+side);
}
function selectHero(i){
 heroIndex=i;heroSkill=preferredSkills[i];renderHeroRows();pick(heroEntries[i].launch);
}
function openCharacters(i=heroIndex){
 characterMode=true;
 $('characterReview').hidden=false;$('legacyReview').hidden=true;
 $('groups').hidden=true;$('pick').hidden=true;
 press($('characterMode'),true);press($('battle'),false);press($('single'),false);
 selectHero(i);
}
$('characterMode').onclick=()=>openCharacters();
$('heroStop').onclick=()=>stop(0);
$('skillPick').onchange=e=>{
 heroSkill=e.target.value;renderHeroRows();pick(heroEntries[heroIndex].skill[heroSkill].strike);
};

