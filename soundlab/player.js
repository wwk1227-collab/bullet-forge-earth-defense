// Render the same source with a virtual transport. Only the clock and the game inputs are replaced.
function renderScene(scene,values){
 const PHYSFX={...defaults,...values};
 if(scene.wind)PHYSFX.theme=scene.wind;
 const offline=new OfflineAudioContext(2,globalThis.Math.round((scene.renderDuration||scene.duration)*PERF.audioRate),PERF.audioRate);
 let clock=0,sfxOut,sel=scene.hero,seed=42;
 const Math=Object.create(globalThis.Math);
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const ctx={get currentTime(){return clock},state:'running',sampleRate:offline.sampleRate,destination:offline.destination};
 for(const method of ['createGain','createBuffer','createBufferSource','createOscillator','createStereoPanner','createDynamicsCompressor','createBiquadFilter'])ctx[method]=offline[method].bind(offline);
 // MIXER
 // Keep floating-point summation order stable across OfflineAudioContext instances.
 // Capture single-port gain inputs, deduplicate edges like AudioNode.connect,
 // then reduce in pairs. No change to the game sources or gain settings.
 const inputs=new Map(), nativeConnect=AudioNode.prototype.connect;
 for(const method of ['createGain','createOscillator','createBufferSource','createBiquadFilter','createStereoPanner']){
   const make=ctx[method];
   ctx[method]=(...args)=>{
     const n=make(...args);
     n.connect=function(dest,...ports){
       if(ports.length||!(dest instanceof GainNode))return nativeConnect.call(this,dest,...ports);
       if(!inputs.has(dest))inputs.set(dest,new Set());
       inputs.get(dest).add(this);return dest;
     };
     return n;
   }
 }
 const GAME={on:true,over:false},PL={x:0,z:0},WPN={on:true},cycleStrike=()=>scene.key==='weaponSet'||[1,2,4,7].includes(sel);
 const MUSIC={sfxIO:()=>({ctx,master:sfxOut})},window={},document={hidden:false};
 let HVX=[],FX=[];
 const setInterval=()=>0,setTimeout=()=>0;
 // EXACT
 const fx=SFXPHYS;
 const skillOf=()=>sel===1?'shield':'sword';
 // Only used by #check. Observe admission without changing the game mixer.
 if(scene.audit){
   const take=SFXWindow.take;
   const probe={currentTime:0},times=[],a=scene.audit;
   if(take(probe,{x:23,z:0},'hit')||![null,null,'fire','fire','fire','start','stop','hit','hit','hit'].every(k=>take(probe,null,k))||take(probe,null,'hit')===PHYSFX.limitTrial)throw Error('priority');
   SFXWindow.reset();
   a.peak=0;a.far=0;a.blocked=0;a.children=0;a.counts={};
   SFXWindow.take=(ctx,p,key)=>{
     const ok=take(ctx,p,key);
     if(!ok&&SFXWindow.near(p))a.blocked++;
     if(ok&&key==='child')a.children++;
     if(ok){
       while(times.length&&times[0]<=ctx.currentTime-1)times.shift();
       times.push(ctx.currentTime);a.peak=Math.max(a.peak,times.length);
       if(!SFXWindow.near(p))a.far++;
     }
     if(['hit','cleave','start','stop','fire','spread','empty','hurt','earth'].includes(key)){
       a.total++;
       if(!ok){a.missed++;a.counts[key]=(a.counts[key]||0)+1}
     }
     return ok;
   };
 }
 let tick=0,BOOSTVIS=false,exhausted=false,pSpd=9;

 if(scene.key==='bed'){
   const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
   const samples=noise.getChannelData(0);
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
   createMusicVoices({ctx,noise,at:()=>({lb:0,ch:{r:48,t:[48,52,55,60,64]}}),env,hz,mark:()=>{},note:()=>{},out:()=>sfxOut}).bed(0,.01,1,.125);
 }
 let previousFrame=-1;
 for(const [frame,key,kind,actor,x,z,data] of scene.events){
   if(previousFrame!==frame)fx.flushBirths();
   previousFrame=frame;
   const when=frame/scene.fps;
   while(tick<=when){clock=tick;fx.turnGuard();tick+=.05}
   clock=when;
   if(scene.key==='boostSet')sel=kind;
   if(scene.heroes)sel=scene.heroes[frame];
   if(['create','strike','dismiss','fuelFull','ammoFull','bounce'].includes(key))fx.variation(key,kind,{x,z},scene.melee===true&&key==='strike');
   else if(key==='spin'){
     HVX=[];FX=[];
     for(const [x,z,R,life,max,spin,small] of data){
       if(small)FX.push({p:{x,z},R,life,max,spin,vort:true});
       else HVX.push({x,z,R,life,max,spin});
     }
     fx.spinUpdate();
   }else if(key==='turn')fx.bladeTurn(data[0],1/scene.fps,data[1]);
   else if(key==='draw'||key==='fold'){ WPN.on=key==='draw';fx.bladeEdge(WPN.on) }
   else if(key==='split')fx.split({n:kind,p:PL});
   else if(key.startsWith('mag'))fx.magnetSound(key,data?.[0]??1);
   else if(key==='motor'){BOOSTVIS=data[0];exhausted=data[1];fx.audition(key)}
   else if(['tick','full','move'].includes(key))fx.audition(key,scene.gauge);
   else if(actor)fx.allyCue({position:{x,z},soundHero:scene.roster?.[actor]},key,kind);
   else if(key==='cut'&&['gugak','saeng'].includes(PHYSFX.theme))fx.variation('strike',skillOf(),{x,z},true);
   else fx.coreCue(key,kind,{x,z});
 }
 fx.flushBirths();
 for(const [dest,nodes] of inputs){
   let layer=[...nodes];
   while(layer.length>2){
     const next=[];
     for(let i=0;i<layer.length;i+=2){
       if(i+1===layer.length){next.push(layer[i]);continue}
       const sum=offline.createGain();
       nativeConnect.call(layer[i],sum);nativeConnect.call(layer[i+1],sum);next.push(sum);
     }
     layer=next;
   }
   for(const node of layer)nativeConnect.call(node,dest);
 }
 return offline.startRendering().then(buffer=>{
   if(scene.crop==null)return buffer;
   // Audition only: split the unchanged in-game boost phrase into attack and sustain.
   const offset=globalThis.Math.round(scene.crop*buffer.sampleRate);
   const size=globalThis.Math.round(scene.duration*buffer.sampleRate);
   const clip=offline.createBuffer(buffer.numberOfChannels,size,buffer.sampleRate);
   const edge=globalThis.Math.round(.008*buffer.sampleRate);
   for(let ch=0;ch<clip.numberOfChannels;ch++){
     const out=clip.getChannelData(ch),input=buffer.getChannelData(ch);
     for(let i=0;i<size;i++){
       const fade=globalThis.Math.min(1,(size-1-i)/edge,scene.crop?i/edge:1);
       out[i]=(input[offset+i]||0)*fade;
     }
   }
   return clip;
 });
}
Object.assign(PERF,{sfxPhys:true,coreSix:true,sfxOnly:true,allySound:true,spinSound:true,bladeSound:true});
const defaults={...PHYSFX};
function isolated(key,hero){
 const events=[],add=(f,k,data=null)=>events.push([f,k,hero,0,0,0,data]);
 if(key==='cleave'){add(8,key);return {events,hero,fps:30,duration:1.6}}
 if(key==='weaponSet'){
   const heroes={};
   for(let h=0;h<8;h++)for(const [delta,k] of [[6,'draw'],[42,'fold']]){
     const frame=h*78+delta;
     heroes[frame]=h;events.push([frame,k,h,0,0,0,null]);
   }
   return {hero,heroes,events,fps:30,duration:20.8}
 }
 if(key==='finishSet'){
   const heroes={};
   [1,2,4,7].forEach((h,i)=>{const frame=8+i*45;heroes[frame]=h;events.push([frame,'cleave',h,0,0,0,null])});
   return {hero,heroes,events,fps:30,duration:6.3}
 }
 if(key==='hitReview'){
   const heroes={},review=[['hit','kid',0],['hit',0,0],['hit','large',0],['cut',1,1],['draw',4,4],['fold',4,4],['cut',2,2],['dismiss','sword',6],...['sword','shield','escort','turret'].map(skill=>['strike',skill,7])];
   for(const [i,[k,value,h]] of review.entries()){
     const frame=8+36*i;heroes[frame]=h;events.push([frame,k,value,0,0,0,null]);
   }
   return {hero,heroes,events,fps:30,duration:14.5};
 }
 if(['kid','light','heavy'].includes(key)){
   const detail={kid:'kid',light:0,heavy:'large'}[key];
   return {events:[8,32].map(f=>[f,'hit',detail,0,0,0,null]),hero,fps:30,duration:1.8};
 }
 if(key==='cut'||(hero===4&&(key==='draw'||key==='fold'))){
   add(8,key);add(44,key);return {events,hero,fps:30,duration:2.65};
 }
 if(key==='signals'){
   const roster=[5,2,6,5];
   const cues=[['fire',5,0],['hurt',0,0],['empty',0,0],['hit',0,0],['hit',0,1],['hit',0,2],['hit',0,3]];
   return {hero,roster,fps:30,duration:7,events:cues.map(([k,n,a],i)=>[30*i,k,n,a,0,0,null])};
 }
 if(key==='skills'){
   ['sword','shield','escort','turret'].forEach((skill,i)=>{
     ['create','strike','dismiss'].forEach((action,j)=>events.push([60*i+j*18,action,skill,0,0,0,null]));
   });
   ['bounce','fuelFull','ammoFull'].forEach((k,j)=>events.push([240+j*18,k,'',0,0,0,null]));
   return {events,hero,fps:30,duration:10};
 }
 if(key==='boostSet'||key==='phrase'){
   const count=key==='boostSet'?8:1;
   for(let i=0;i<count;i++){
     const who=count===1?hero:i;
     events.push([i*90,'start',who,0,0,0,null],[i*90+69,'stop',who,0,0,0,null]);
   }
   return {events,hero,fps:30,duration:count*3};
 }
 if(key==='pipes'||key==='storm'||key==='spiral'||key==='flute'){
   const both=key==='pipes',storm=key==='storm'||both;
   const duration=both?9:storm?6:key==='flute'?2.3:2.8;
   if(both||key==='flute'){add(0,'start');add(32,'stop')}
   if(both||key==='spiral')add(both?52:0,'fire');
   if(storm)add(both?105:0,'plant');
   if(storm||key==='spiral')for(let i=0;i<duration*20;i++){
     const t=i/20,age=t-(both?2.12:.38),u=t-(both?3.5:.25),list=[];
     if(key!=='storm'&&age>=0&&age<1.95)list.push([4,0,7,1.95-age,1.95,16,1]);
     if(storm&&u>=0&&u<5.1)list.push([39-15*u,0,10,u,5.1,8]);
     add(i*1.5,'spin',list);
   }
   return {events:events.sort((a,b)=>a[0]-b[0]),hero,fps:30,duration};
 }
 if(key==='bed'){}
 else if(key==='motor'||key==='deplete'){add(0,'start');add(key==='motor'?75:33,'stop')}
 else if(key==='magOrbit'){add(0,key,[.2]);add(18,key,[.55]);add(37,key,[1]);add(78,key,[0])}
 else if(key==='swing'||key==='miss'){for(let f=1;f<37;f++)add(f,'turn',[f<26?4+f/3:0,0])}
 else if(key==='blade'){
   add(0,'draw');for(let f=10;f<75;f++){add(f,'turn',[f<60?2+f/6:0,0]);if(f===41)add(f,'cut')}
   add(75,'fold');
 }else if(key==='spin'){
   for(let i=0;i<60;i++)add(i*1.5,'spin',i===59?[]:[[25-i*.75,0,10,i/20,3,8]]);
 }else if(key==='boost'){add(0,'start');add(36,'stop')}
 else if(key==='flight')events.push([0,'child',15,0,0,0,null]);
 else if(key==='split')add(0,'roll');
 else if(key==='magCompare'){
   add(0,'fire');add(36,'magLaunch');add(72,'fire');add(108,'magLaunch');
   return {events,hero,fps:30,duration:4.8};
 }
 else if(key==='taeul'){
   add(0,'magGather');add(17,'magOrbit',[.18]);add(43,'magOrbit',[.55]);add(76,'magOrbit',[1]);add(110,'magOrbit',[0]);add(110,'magLaunch');
   return {events,hero,fps:30,duration:4.6};
 }else if(key==='bullets'){
   add(0,'tail');add(29,'roll');events.push([56,'child',15,0,0,0,null]);
   return {events,hero,fps:30,duration:2.6};
 }
 else add(0,key==='launch'?(hero===5?'spread':'fire'):key);
 return {events,hero,fps:30,duration:key==='bed'?5:['blade','spin','magOrbit','motor','move','tail'].includes(key)?3.2:['boost','swing','miss','deplete'].includes(key)?2:1.1};
}
