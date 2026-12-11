# 공유용 한 파일 만들기: index.html의 <script src="src/..."> 를 내용으로 바꿔 dist/지구방어대_3D_시안.html 로 저장
import re, os
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..')
h=open('index.html').read()
def inline(m):
    p=m.group(1); return '<script>\n'+open(p).read()+'</script>'
out=re.sub(r'<script src="(src/[^"]+)"></script>',inline,h)
os.makedirs('dist',exist_ok=True); open('dist/지구방어대_3D_시안.html','w').write(out); print('dist/지구방어대_3D_시안.html',len(out))
