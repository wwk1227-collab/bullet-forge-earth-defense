# 독립 실행 파일 play.html: 번들(dist)에 Three.js 를 통째로 넣어 CDN 없이도 돌아가게 (GitHub Pages · 미리보기 · 오프라인용)
import pathlib
S=pathlib.Path(__file__).resolve().parent.parent
src=(S/'dist'/'지구방어대_3D_시안.html').read_text()
tag='<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script>'
assert tag in src
three=(S/'vendor'/'three-0.128.0.min.js').read_text()
(S/'dist'/'play.html').write_text(src.replace(tag,'<script>'+three+'</script>'))
print('play.html', len(src)+len(three))
