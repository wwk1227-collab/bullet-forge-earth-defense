// Pure scheduling contract, independent of Web Audio/browser availability.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const raw=fs.readFileSync(__dirname+'/../src/data/balance.js','utf8');
const cfg=raw.match(/const MUSIC_MIX\s*=\s*\{[\s\S]*?\n\};/)[0];
const src=fs.readFileSync(__dirname+'/../src/ui/music_attachment.js','utf8');
const score=fs.readFileSync(__dirname+'/../src/ui/music_score.js','utf8');
const {attachmentPitch,attachmentTail,C,SONGS}=vm.runInNewContext(
 cfg+'\n'+src+'\n'+score+'\n;({attachmentPitch,attachmentTail,C:MUSIC_MIX,SONGS:createMusicScore().SONGS})');
let count=0,folds=0;
for(const song of SONGS.slice(1)) for(const section of ['A','B','R']) for(const ch of song[section])
 for(let dir=0;dir<3;dir++)for(let u=0;u<8;u++)for(let f=0;f<4;f++){
  const ix=dir+f,m=ch.t[ix%ch.t.length]+(ix>=ch.t.length?12:0)-12,n=attachmentPitch(u,m,f);
  if(f!==3||u===5||u===7)assert.equal(n,m);
  else{ assert.ok(n===m||n===m-12);assert.ok(n+C.octave[u]<=C.fourthPitchTop); }
  count++;if(m!==n)folds++;
  const calls=[],g={gain:{setValueAtTime:(...a)=>calls.push(['set',...a]),linearRampToValueAtTime:(...a)=>calls.push(['ramp',...a])}};
  attachmentTail(g,.3,1,u,f);
  if(f!==3||u===5||u===7)assert.equal(calls.length,0);
  else {assert.deepEqual(calls,[['set',.3,1],['set',.3,1+C.fourthTailHold],['ramp',0,1+C.fourthTailHold+C.fourthTailFade]]);}
 }
console.log('attachment schedules',count,'fourth folds',folds,'pitch classes and tail envelope pass');
