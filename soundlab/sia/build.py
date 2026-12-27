from pathlib import Path
import re
p=Path(__file__).resolve().parent
r=p.parents[1]
bal=(r/'src/data/balance.js').read_text()
names=['CTRL','SFXCFG','PHYSFX','PERF','WPNMANUAL','CHARNAME']
cfg='\n'.join(bal[bal.index('const '+k+'='):bal.index('];' if k=='CHARNAME' else '};',bal.index('const '+k+'='))+2] for k in names)
sfx='\n'.join((r/'src/ui'/n).read_text() for n in ['sfx.js','sfx_sia_samples.js','sfx_sia_natural.js','sfx_birth_samples.js','sfx_phys.js'])
mix='\n'.join(x for x in (r/'src/ui/music.js').read_text().splitlines() if re.match(r'^  (sfxOut=ctx|const comp=ctx|const lowCut=ctx|sfxOut\.connect\(lowCut)',x))
client=(p/'player.js').read_text().replace('// CONFIG',cfg).replace('// EXACT',sfx).replace('// MIXER',mix)
assert '</script' not in client.lower()
(p/'index.html').write_text((p/'layout.html').read_text().replace('<!-- CLIENT -->','<script>\n'+client+'\n</script>'))
