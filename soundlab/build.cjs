// node soundlab/build.cjs <full candidate sha> from candidate root
const fs=require('fs'),vm=require('vm');
const read=p=>fs.readFileSync(p,'utf8').replace(/\r/g,'');
const game=read('dist/play.html'), balance=read('src/data/balance.js');
const sha=process.argv[2]; if(!/^[a-f0-9]{40}$/.test(sha))throw Error('candidate sha');
function exact(path){
 const src=read('src/ui/'+path+'.js');
 if(!game.includes(src.trim()))throw Error('rebuild game: '+path);
 return src;
}
const cfg=['CTRL','SFXCFG','PHYSFX','PERF','WPNMANUAL','CHARNAME'].map(k=>{
 const a=balance.indexOf('const '+k+'=');
 const src=balance.slice(a,balance.indexOf(k==='CHARNAME'?'];':'};',a)+2);
 if(a<0||!game.includes(src))throw Error(k);
 return src;
}).join('\n');
const output=exact('music').split('\n').filter(x=>/^  (sfxOut=ctx|const comp=ctx|const lowCut=ctx|sfxOut\.connect\(lowCut)/.test(x));
if(output.length!==4)throw Error('music output changed');
let runs=[0,60,270,'-taeul'].map(n=>JSON.parse(read('soundlab/run'+n+'.json')));
for(const r of runs)if(!r.events.length||r.events.at(-1)[0]<870||r.events.some(e=>e[0]<0||e[0]>=900))throw Error('incomplete capture');
const src=[cfg,'const revision="'+sha+'";', 'const runs='+JSON.stringify(runs)+';',read('soundlab/player.js').replace('// MIXER',()=>output.join('\n')).replace('// EXACT',()=>exact('sfx')+'\n'+exact('sfx_phys')+'\n'+exact('music_voices')+'\n'+exact('music').split('\n').filter(x=>/^const (hz|env)=/.test(x)).join('\n')),read('soundlab/app.js').replace('// CHARACTER REVIEW',()=>read('soundlab/characters.js'))].join('\n');
new vm.Script(src);
if(/<\/script/i.test(src))throw Error('script tag');
const html=read('soundlab/layout.html').replace('<!-- CLIENT -->',()=>'<script>\n'+src+'\n</script>');
fs.writeFileSync('soundlab/index.html',html);
console.log('Built',html.length,runs.map(r=>r.events.length));
