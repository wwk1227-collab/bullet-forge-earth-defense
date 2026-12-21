const fs=require('fs');
const s=fs.readFileSync('soundlab/index.html','utf8');
const line=s.split('\n').find(l=>l.startsWith('const runs='));
for(const run of JSON.parse(line.slice('const runs='.length,-1))){
 if(![0,60,270].includes(run.from)) throw Error('Unexpected start');
 fs.writeFileSync('soundlab/run'+(run.hero===6?'-taeul':run.from)+'.json',JSON.stringify(run));
}
