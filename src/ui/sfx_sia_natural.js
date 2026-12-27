// SIA only: reusable natural sample banks, fixed pitch, bounded child density.
// Audio-only: no game RNG or simulation state. Legacy sounds remain available.
function createSiaNatural({io,out,admit,range,string}){
  const banks=new WeakMap(), groups={birth:{n:0,gain:0},rain:{n:0,gain:0}};
  let wind=null,boost=false,lastFlush=-Infinity,clock=null,last={},stats={groups:0,drops:0,sources:0,maxGroup:0};
  const levels={fire:.24,hit:.38,skill:.51,create:.31,start:.34,birth:.095,rain:.115};
  const gap={fire:.24,hit:.15,skill:.12,create:.16,start:.11};
  function bank(ctx){
    if(banks.has(ctx))return banks.get(ctx);
    const b={};for(const [k,encoded] of Object.entries(SIA_NATURAL_PCM)){
      const raw=atob(encoded),a=ctx.createBuffer(1,raw.length/2,12000),d=a.getChannelData(0);
      for(let i=0;i<d.length;i++){let v=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);d[i]=(v<<16>>16)/32768}b[k]=a;
    }
    // Density changes only pulse count, never pitch. Pre-render three layered clusters.
    for(const [k,src] of [['birth',b.ember],['rain',b.rain]])for(let tier=0;tier<3;tier++){
      const a=src.getChannelData(0),n=[1,3,6][tier],step=k==='rain'?.036:.048;
      const d=ctx.createBuffer(1,a.length+Math.round((n-1)*step*12000),12000),x=d.getChannelData(0);
      for(let j=0;j<n;j++){const off=Math.round(j*step*12000);for(let i=0;i<a.length;i++)x[off+i]+=a[i]*(1-j*.055)/Math.sqrt(n);}
      let peak=0;for(const v of x)peak=Math.max(peak,Math.abs(v));if(peak>.83)for(let i=0;i<x.length;i++)x[i]*=.83/peak;
      b[k+tier]=d;
    }
    b.string=string(ctx);banks.set(ctx,b);return b;
  }
  function get(){const o=io();if(!o)return null;if(clock!==o.ctx){reset();clock=o.ctx;}return o;}
  function play(ctx,buffer,level,seconds,low=0){
    const src=ctx.createBufferSource(),g=ctx.createGain(),t=ctx.currentTime+.004;
    src.buffer=buffer;g.gain.setValueAtTime(level,t);src.connect(g);if(low){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=low;f.Q.value=.5;g.connect(f);f.connect(out());}else g.connect(out());
    if(seconds&&seconds<buffer.duration){g.gain.setValueAtTime(level,t+Math.max(0,seconds-.035));g.gain.linearRampToValueAtTime(0,t+seconds);src.start(t);src.stop(t+seconds+.004);}else src.start(t);
    stats.sources++;
  }
  function cue(k,p){
    if(k==='birth'||k==='rain'){if(!get())return;const v=range(p);if(v>0){const q=groups[k];q.n=Math.min(64,q.n+1);q.gain=Math.max(q.gain,v);}return;}
    const o=get();if(!o)return;
    const ctx=o.ctx,t=ctx.currentTime;
    if(t-(last[k]??-Infinity)<(gap[k]||.1))return;
    const key={fire:'fire',hit:'hit',skill:'strike',create:'fire',start:'start'}[k];
    if(!key||!admit(ctx,p,key))return;
    last[k]=t;const b=bank(ctx),v=levels[k]*range(p);
    if(k==='create'){play(ctx,b.string,v,.17,2500);return;}
    if(k==='fire'||k==='start'){play(ctx,b.air,v*.88,k==='fire'?.22:undefined,k==='start'?1100:0);play(ctx,b.string,v*.12,.12,600);}
    else{play(ctx,b.mat,v*.85,k==='hit'?.17:undefined);play(ctx,b.string,v*.15,.16,k==='skill'?480:660);}
  }
  function flush(){
    const o=get();if(!o)return;const ctx=o.ctx,t=ctx.currentTime;
    if(t-lastFlush<.135)return;lastFlush=t;
    // A single cached cluster per type. Child sounds yield to parent/skill impacts.
    for(const k of ['rain','birth']){
      const q=groups[k];if(!q.n)continue;const n=q.n,v=q.gain;q.n=0;q.gain=0;
      if(!admit(ctx,null,'child')){stats.drops+=n;continue;}
      const tier=n>=6?2:n>=3?1:0;const level=levels[k]*[.78,.91,1][tier]*v;
      play(ctx,bank(ctx)[k+tier],level);stats.groups++;stats.maxGroup=Math.max(stats.maxGroup,level);
    }
  }
  function stopWind(){if(!wind)return;const {ctx,src,g}=wind;wind=null;const t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.045);try{src.stop(t+.23)}catch(_){}}
  function start(p){cue('start',p);boost=true;}
  function stop(){boost=false;}
  function tick(speed,active){
    if(!active){reset();return;}
    flush();const o=get();if(!o)return;const ctx=o.ctx,t=ctx.currentTime;
    const level=boost?.047:Math.min(.022,Math.max(0,(speed-1.8)*.002));
    if(level<=0){if(wind)stopWind();return;}
    if(wind&&wind.ctx!==ctx)stopWind();
    if(!wind){const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=bank(ctx).wind;src.loop=true;g.gain.value=0;src.connect(g);g.connect(out());src.start(t);wind={ctx,src,g};stats.sources++}
    wind.g.gain.setTargetAtTime(level,t,.13);
  }
  function reset(){stopWind();boost=false;lastFlush=-Infinity;last={};for(const q of Object.values(groups)){q.n=q.gain=0}}
  return {cue,start,stop,tick,reset,stats};
}
