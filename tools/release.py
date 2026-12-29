# 본섭(루트 play.html) 만들기: dist 시안에서 Three.js 를 저장소 vendor 상대 경로로 바꾸고, 앱(PWA) 연결(매니페스트·아이콘·서비스워커)을 넣음.
# 먼저 python3 tools/bundle.py && python3 tools/play.py 로 dist 를 만든 뒤 실행. 시험판(test/index.html)은 건드리지 않음.
import pathlib, hashlib, re
S=pathlib.Path(__file__).resolve().parent.parent
src=(S/'dist'/'지구방어대_3D_시안.html').read_text(encoding='utf-8')
cdn='<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script>'
assert cdn in src, 'CDN 태그 없음'
src=src.replace(cdn,'<script src="vendor/three-0.128.0.min.js"></script>')
assert 'TEST' not in re.search(r'<title>(.*?)</title>',src).group(1), '제목에 TEST'
src=re.sub(r'<title>.*?</title>','<title>우리의 우리 우주</title>',src,count=1)   # 앱·탭 이름 (시험판 판별은 TEST 글자로만 함)
head=('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#0b1430">\n'
      '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
      '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="우리 우주">\n'
      '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">\n')
assert src.count('</head>')==1 and src.count('</body>')==1
src=src.replace('</head>',head+'</head>',1)
reg='<script>if("serviceWorker" in navigator&&location.protocol==="https:"){addEventListener("load",()=>{navigator.serviceWorker.register("sw.js",{scope:"./"}).catch(()=>{});});}</script>\n'
src=src.replace('</body>',reg+'</body>',1)
(S/'play.html').write_text(src,encoding='utf-8')
ver=hashlib.sha1(src.encode()).hexdigest()[:10]
sw=(S/'sw.js').read_text(encoding='utf-8')
sw=re.sub(r"const VER='[^']*';","const VER='"+ver+"';",sw,count=1)
(S/'sw.js').write_text(sw,encoding='utf-8')
print('play.html',len(src),'sw',ver)
