// Render the same source with a virtual transport. Only the clock and the game inputs are replaced.
function renderScene(scene,values){
 const PHYSFX={...defaults,...values};
 const offline=new OfflineAudioContext(2,globalThis.Math.round(scene.duration*PERF.audioRate),PERF.audioRate);
 let clock=0,sfxOut,sel=scene.hero,seed=42;
 const Math=Object.create(globalThis.Math);
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const ctx={get currentTime(){return clock},state:'running',sampleRate:offline.sampleRate,destination:offline.destination};
 for(const method of ['createGain','createBuffer','createBufferSource','createOscillator','createStereoPanner','createDynamicsCompressor','createBiquadFilter'])ctx[method]=offline[method].bind(offline);
 // MIXER
 const GAME={on:true,over:false},PL={x:0,z:0},WPN={on:true},cycleStrike=()=>[1,2,4,7].includes(sel);
 const MUSIC={sfxIO:()=>({ctx,master:sfxOut})},window={},document={hidden:false};
 let HVX=[];
 const setInterval=()=>0,setTimeout=()=>0;
 // EXACT
 const fx=SFXPHYS;
 let tick=0;
 for(const [frame,key,kind,actor,x,z,data] of scene.events){
   const when=frame/scene.fps;
   while(tick<=when){clock=tick;fx.turnGuard();tick+=.05}
   clock=when;
   if(key==='spin'){
     HVX=data.map(([x,z,R,life,max,spin])=>({x,z,R,life,max,spin}));fx.spinUpdate();
   }else if(key==='turn')fx.bladeTurn(data[0],1/scene.fps,data[1]);
   else if(key==='draw'||key==='fold'){ WPN.on=key==='draw';fx.bladeEdge(WPN.on) }
   else if(key==='split')fx.split({n:kind,p:PL});
   else if(actor)fx.allyCue({position:{x,z}},key,kind);
   else fx.coreCue(key,kind);
 }
 return offline.startRendering();
}
Object.assign(PERF,{sfxPhys:true,coreSix:true,sfxOnly:true,allySound:true,spinSound:true,bladeSound:true});
const defaults={...PHYSFX};
function isolated(key,hero){
 const events=[],add=(f,k,data=null)=>events.push([f,k,hero,0,0,0,data]);
 if(key==='blade'){
   add(0,'draw');for(let f=10;f<75;f++){add(f,'turn',[f<60?2+f/6:0,0]);if(f===41)add(f,'cut')}
   add(75,'fold');
 }else if(key==='spin'){
   for(let i=0;i<60;i++)add(i*1.5,'spin',i===59?[]:[[25-i*.75,0,10,i/20,3,8]]);
 }else if(key==='boost'){add(0,'start');add(36,'stop')}
 else if(key==='split')events.push([0,'split',8,0,0,0,null]);
 else add(0,key==='launch'?(hero===5?'spread':'fire'):key);
 return {events,hero,fps:30,duration:['blade','spin'].includes(key)?3.2:key==='boost'?2:1.1};
}
