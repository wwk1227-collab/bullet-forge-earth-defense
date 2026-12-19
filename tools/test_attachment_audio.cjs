// MUS-003: run in Chromium with Playwright (CHROMIUM optional). No external assets.
const {chromium}=require('playwright');
const path=require('path');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),headless:true,
   args:['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto('file://'+path.resolve(__dirname,'../play.html'));
  await page.waitForFunction(()=>typeof MUSIC!=='undefined'&&typeof attachmentPitch==='function');
  const results=await page.evaluate(async()=>{
   // The actual SUP voice functions are rendered in a separate, deterministic offline audio context.
   const sr=44100,hz=m=>440*Math.pow(2,(m-69)/12);
   async function render(cards,notes,candidate){
    const ctx=new OfflineAudioContext(1,sr*3,sr),noise=ctx.createBuffer(1,sr,sr);
    let seed=123;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=2*rand()-1;
    const env=(t,a,len,peak)=>{const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+len);return g;};
    const osc=(type,f,t,len,o,peak,a=.005)=>{const x=ctx.createOscillator();x.type=type;x.frequency.value=f;x.connect(env(t,a,len,peak)).connect(o);x.start(t);x.stop(t+a+len+.05);};
    const nz=(t,len,o,peak,type,fr,Q=1)=>{const x=ctx.createBufferSource(),f=ctx.createBiquadFilter();x.buffer=noise;f.type=type;f.frequency.value=fr;f.Q.value=Q;
      x.connect(f).connect(env(t,.001,len,peak)).connect(o);x.start(t,rand()*.5);x.stop(t+len+.05);};
    const {SUP,SUPG}=createMusicVoices({ctx,noise,hz,env,osc,nz,at:()=>{},out:()=>ctx.destination,mark:()=>{},note:()=>{}});
    let ri=0,runs=0;const off=cards.map((u,i)=>{if(i>0&&u===cards[i-1])ri++;else{ri=0;runs++;}return ri;});
    cards.forEach((u,i)=>{let rl=1;for(let q=i-off[i]+1;q<cards.length&&cards[q]===u;q++)rl++;
      const m=notes[i],c=MUSIC_MIX,repeat=off[i],pitch=m+(u===5&&m+24>84?12:c.octave[u]);
      const high=Math.max(0,Math.min(1,(pitch-c.brightStart)/(c.brightEnd-c.brightStart)));
      const base=c.roll[repeat]??1,level=SUPG[u]*Math.pow(runs,-.6)*Math.pow(rl,-.4)*(i<3||u===7?base:base*(repeat?1:c.fourth)*(1-high*(1-c.bright)));
      const g=ctx.createGain();g.gain.value=level;g.connect(ctx.destination);
      const dt=u===5||u===7?0:i*(off[i]||(i+1<cards.length&&cards[i+1]===u)?.05:.03),t=.1+dt;
      if(candidate)attachmentTail(g,level,t,u,i);
      SUP[u](candidate?attachmentPitch(u,m,i):m,t,g,1);
    });
    const b=await ctx.startRendering(),a=b.getChannelData(0);
    let peak=0,energy=0,tail=0,high=0;
    for(let i=0;i<a.length;i++){const x=a[i];if(!Number.isFinite(x))throw Error('nonfinite audio');
      peak=Math.max(peak,Math.abs(x));energy+=x*x;if(i>sr)tail+=x*x;if(i)high+=(x-a[i-1])**2;}
    return {peak:+peak.toFixed(5),rms:+Math.sqrt(energy/a.length).toFixed(5),tail:+Math.sqrt(tail/(sr*2)).toFixed(5),highProxy:+Math.sqrt(high/a.length).toFixed(5)};
   }
   const arr=[];
   for(const cards of [[0,0,0,0],[2,2,2,2],[4,4,4,4],[6,6,6,6],[0,1,2,4],[2,3,4,6],[5,7,0,5],[0,1,2]]){
    const notes=[50,53,57,64].slice(0,cards.length);
    const before=await render(cards,notes,false),after=await render(cards,notes,true);
    if(after.peak>1)throw Error('test signal clipping '+cards);
    if(cards.length===3&&JSON.stringify(before)!==JSON.stringify(after))throw Error('first three changed');
    arr.push({cards,before,after});
   }
   return arr;
  });
  console.log(JSON.stringify(results,null,2));
  const visual=await page.evaluate(()=>{
   setSel(3); GAME.players=1; DIFF='normal'; gameStart(); GAME.inv=999;AUTO.on=true;
   const first=PL.clone();for(let i=0;i<120;i++){SIMT+=1/30;simStep(1/30,SIMT,performance.now());}
   renderer.render(scene,camera);
   return {distance:PL.distanceTo(first),score,webgl:!!renderer.getContext(),meteorCount:M.length,slotMax:GAMECFG.attMax};
  });
  if(!visual.webgl||visual.distance<=0||visual.slotMax!==32)throw Error('game visual check '+JSON.stringify(visual));
  console.log('Chromium gameplay',JSON.stringify(visual));
  if(errors.length)throw Error(errors.join('\n'));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
