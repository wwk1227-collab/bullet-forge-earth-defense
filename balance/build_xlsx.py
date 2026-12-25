from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter as L
F='Arial'
H=Font(name=F,bold=True,color='FFFFFF'); HF=PatternFill('solid',fgColor='2B3A67')
T=Font(name=F,bold=True,size=14); N=Font(name=F); B=Font(name=F,color='0000FF'); D=Font(name=F,color='666666',italic=True)
IN=PatternFill('solid',fgColor='FFF7CC'); thin=Side(style='thin',color='CCCCCC'); BD=Border(bottom=thin)
wb=Workbook()
def head(ws,row,cols):
    for i,c in enumerate(cols,1):
        x=ws.cell(row,i,c); x.font=H; x.fill=HF; x.alignment=Alignment(wrap_text=True,vertical='center',horizontal='center')
    ws.row_dimensions[row].height=34
def fontall(ws):
    for r in ws.iter_rows():
        for c in r:
            if c.font is None or c.font.name!=F: c.font=Font(name=F,bold=c.font.bold if c.font else False,color=c.font.color if c.font else None)

names=['오각 유도','원 도탄','세모 관통','수리검 나선','별 파편','네모 산탄','팔각 집속','육각 폭발']
BASE=[10,3,3,15,12,18,12,3]; EFF=[1.38,.87,.67,1.53,1.32,1.68,1.71,.68]; PER=[.7,.4,.8,.6,.5,.6,.9,.8]; CL=[.3]*8
RG=[46,42,38,30,28,20,26,24]; SP=[16,15,18,11,12,14,11,10]; CD=[.15,.2,.4,.6,.3,.45,.6,.45]   # 12-25 디렉터: 박자 칸(한 박 .6) + 순위 (윤슬 .3 < 시아 .4 < 유노 .45 < 하늬·태을·우리 .6), 예전 .16 .2 .26 .34 .38 .42 .5 .6, 바뀐 만큼 모탄 자탄 수·한 발 탄 값 보정
BURST=['하나씩','하나씩','하나씩','한 번에','하나씩','한 번에','하나씩','한 번에']
CLAB=['선회력','다음 목표 찾는 범위','탄속','운석 끌어당기는 힘','파편 비거리','탄 퍼짐 좁아짐 (기본 퍼짐 ÷ 배수)','지뢰 버티는 시간','운석 밀어내는 힘 (중심에서 셀수록 약해짐)']
KIDA=['따라감 (유도)','맞히면 한 번 더 튐','한 번 뚫고 사라짐','끝날 때 작게 한 번 빨아들임','–','–','–','맞히거나 끝날 때 작게 한 번 터짐']
TRIG=['구간마다 30%씩 뿜고 반대로 꺾음 (S자)','발동하면 50% 떨구고 튐, 실패하면 끝 (남은 자탄 뿜음)','발동하면 50% 떨구고 더 나아감','조준점 도착 시 전부','맞은 순간 전부','쏘는 순간 전부','비행 중 50%씩 옆으로 힘차게','조준점 도착 시 전부']
AIM=[45]*8; MS=[4,5,10,8,9,1,4,3]; MA=[7,5,1,3,2,10,9,8]; MT=[6,5,1,3,2,10,9,8]

# ---------- 공통규칙 ----------
g=wb.active; g.title='공통규칙'
g['A1']='공통 규칙 · 지구 방어대 3D 시안 (2026-12-11 기준)'; g['A1'].font=T
g['A2']='노란 칸(파란 글씨)은 바꿔볼 수 있는 값. 주입별성장 시트가 이 값을 읽어서 다시 계산함.'; g['A2'].font=D
g['H45']='부스터 버프 (BOOSTBUF) · 부스터 쓰는 동안 잠깐 다 올라감, 떼면 잔향'; g['H45'].font=T
for i,(k,v,d) in enumerate([('cap',1.6,'탄통 최대치(장탄량) 배수'),('pump',2.5,'탄 회복(재장전) 속도 배수'),('fire',1.6,'발사 속도 배수'),('up',4,'버프 차는 속도 (초당)'),('down',1.1,'버프 빠지는 속도 (초당)')],46):
    g.cell(i,8,k).font=N; x=g.cell(i,9,v); x.font=B; x.fill=IN; g.cell(i,10,d).font=N
head(g,3,['항목','값','설명'])
rows=[('주입 1회 증가량',1,'주입·부착 1번마다 펌프와 본체 성장이 기본 × 이 값만큼 늘어남 (100%)','0%'),
('기본 펌프 (초당 구슬)',3,'펌프 = 기본 펌프 × (펌프 바닥 + 주입·부착 횟수). 쏘는 중에도 계속 돎',None),
('기본 탄통 (초)',2,'탄통 크기 = 펌프 × 이 초',None),
('부착 1개당 탄통 +초',0.5,'부착할수록 탄통이 커져 한꺼번에 퍼부을 수 있음',None),
('사거리 증가 지수',0.7,'사거리 = 기본 사거리 × (부피 ÷ 시작 부피)^지수. 자탄 낼 때 줄어드는 것도 같은 지수',None),
('최대 사거리',55,'주입해도 이 값을 넘지 않음 (화면 가장자리)',None),
('구슬당 발동 확률',0.1,'관통·도탄 발동 확률 = 남은 구슬 × 이 값 (게이지 방식: 쌓여서 100%면 발동)','0%'),
('관통·도탄 떨구는 비율',0.5,'발동 시 남은 자탄 중 이 비율만큼 떨굼','0%'),
('유도 떨구는 비율',0.3,'구간 지점마다 남은 자탄 중 이 비율만큼 뿜음','0%'),
('유도 구간 수',3,'비행 거리를 이 수로 나눈 지점마다 뿜고 꺾음',None),
('유도 꺾는 각도 (°)',40,'뿜은 반대쪽으로 꺾는 각도, 좌우 번갈아',None),
('집속 한 번에 떨굼',0.15,'비행 중 자탄의 이 비율만큼씩 옆으로 자주 떨굼. 떨구는 지점은 비행 거리를 (횟수+1)로 고르게 나눈 곳 (원작 간격)','0%'),
('산탄 기본 퍼짐 (°)',150,'실제 퍼짐 = 기본 퍼짐 ÷ 뭉침 배수',None),
('자탄 생성 흩어짐 (초)',0.3,'자탄이 0~이 시간 사이에 제각각 나옴 (각도 ±6°, 속도 ±20%)',None),
('자탄 묶음',0,'자탄을 이 비율씩 묶어 한 덩어리로 (0% = 하나씩)','0%'),
('슬롯 수 (주입 + 부착)',24,'주입 횟수 = 슬롯 − 부착 수',None),
('부착 최대',8,'8방향에 하나씩',None),
('여유 탄통',0.5,'탄통이 이 비율 밑이면 모든 총이 고르게 천천히 쏴서 끊기지 않음','0%'),
('탄 버리는 거리',125,'지구 중심에서 이보다 멀리 간 탄은 사라짐 (balance.js OFF_R)',None),
('폭발 반경 (25회 기준)',7,'주입 25회일 때 폭발 반경. 그 아래는 (크기÷7.25)^범위지수로 줄어듦 (R25_BOOM)',None),
('나선 중력장 반경 (25회 기준)',9,'R25_GRAV',None),
('나선 중력장 지속 (초, 25회 기준)',1.4,'DUR25_GRAV',None),
('폭발·중력장 범위 지수',0.5,'RANGE_EXP',None),
('펌프 바닥',5,'1렙(주입 0)에도 기본 펌프 × 이 값만큼은 참 (balance.js PUMP0)',None),
('복합탄 형질 물려받기','비율 확률','INHERIT: 비율 확률(share, 기본) · 전부(all) · 끔(off). 유도→따라감, 관통→한 번 더 뚫음, 도탄→한 번 더 튐, 폭발→작게 터짐, 나선→작게 흡입',None),
('모탄 탄속 지수',0.5,'모탄 탄속 = 기본 탄속 × 크기배수^이 값. 클수록 빠름 (거거익모탄) (SP_EXP)',None),
('중간 분리 지점',0.5,'순수 도탄·관통·나선·파편·폭발: 비행 거리의 이 지점에서 자탄을 앞으로 내보냄 (MID_AT)',None),
('중간 분리 비율',0.3,'남은 자탄 중 내보내는 몫 (MID_SHED)',None),
('분리 가속',1,'자탄을 비율 f 만큼 내보내면 속도 +이 값×f (유도 구간 분리도 같음) (THRUST)',None),
('가속 줄어드는 시간 (초)',0.7,'가속이 이 시간에 걸쳐 원래 속도로 돌아옴 (THR_T)',None),
('폭발 밀어내기 범위',0.6,'폭발 모탄 비행 중 밀어내는 반경 = 터질 때 반경 × 이 값, 그림 없음 (FLY_R)',None),
('폭발 밀어내기 세기',1.2,'앞쪽 운석을 탄 진행 방향으로 미는 세기 (FLY_PUSH)',None),
('나선 소용돌이 시간 (초)',1.6,'조준점에 도착해 도는 시간. 한 점으로 모으지 않고 느리게 함 (VORT_DUR)',None),
('소용돌이 감속',0.35,'범위 안 운석 속도 배수 (VORT_SLOW). 범위 9는 폭파 7보다 살짝 넓음',None),
('소용돌이 끌기',1.6,'살살 끌어오는 세기 (VORT_PULL)',None),
('나선 소용돌이 타격 횟수',4,'자탄 몫을 이 횟수로 나눠 범위 안 운석을 때림. 남은 몫은 마지막에 흩뿌림 (VORT_TICKS)',None),
('집속 뿌리는 모양','지붕','지붕(옆 55~110° 들쭉날쭉) · 두 줄(정확히 90°) · 앞 V(앞쪽 18~40°, 원작은 ±11°). ⚙에서 바꿈 (CLSHAPE)',None),
('복합 모탄 유도 찾는 거리',30,'유도 몫: 자탄 낼 때마다 이 거리 안 운석 쪽으로 최대 꺾는 각만큼 꺾음. 없으면 직진 (HSEEK)',None),
('산탄 펠릿 탄속',40,'폭발 에너지로 팍 나감 (SG_SP)',None),('산탄 펠릿 감속',1.2,'빨리 멈추며 사라짐 (SG_DRAG)',None),('산탄 펠릿 수명 (초)',0.8,'(SG_LIFE)',None),('산탄 펠릿 흩어짐 (초)',0.15,'산탄만 따로. 다른 탄은 자탄 흩어짐 값 (SG_JIT)',None),
('복합 모탄 파편화 (주입당 횟수)',2,'파편 몫: 맞은 운석이 파편 주입 1번당 이 횟수만큼 조각이 떨어져 나감 (FRAG_PER)',None),
('파편화 조각 간격 (거리)',2,'파편화된 운석이 이만큼 움직일 때마다 −10 (FRAG_STEP)',None)]
for i,(a,v,c,fmt) in enumerate(rows,4):
    g.cell(i,1,a).font=N; x=g.cell(i,2,v); x.font=B; x.fill=IN
    if fmt: x.number_format=fmt
    g.cell(i,3,c).font=N; g.cell(i,3).alignment=Alignment(wrap_text=True)
GR={'gain':'B4','pump':'B5','rgexp':'B8','cap':'B9'}
PROW=4+[r_[0] for r_ in rows].index('펌프 바닥')
r0=4+len(rows)+1
g.cell(r0,1,'핵심 원칙').font=Font(name=F,bold=True,size=12)
rules=['거거익모탄 다다익자탄: 모탄은 구슬이 뭉칠수록 세고, 자탄은 많을수록 셈. 자탄 하나는 항상 구슬 1개(대미지 10).',
'모탄은 자탄을 하나 내보낼 때마다 구슬 하나만큼 작아지고 남은 사거리도 줄어듦. 다 내보내면 자탄 크기로 한 번 때림.',
'탄마다 대표 능력 하나만 뭉칠수록 세짐: 배수 = 구슬 수 ^ 뭉침 지수 (탄스펙 시트).',
'자탄은 모탄 능력을 딱 한 번 씀 (관통 자탄 한 번 더 뚫기, 도탄 자탄 한 번 더 튀기, 폭발 자탄 작게 한 번 터지기, 나선 자탄 작게 한 번 흡입).',
'구슬 공유 탱크: 말 한 대(본체 + 부착 말)가 탱크 하나를 같이 씀. 한 발 비용 = 구슬 수 ÷ 효율. 주입하든 부착하든 초당 구슬이 같음.',
'주입 = 펌프 + 본체 성장(성향에 따라 크기↔연사), 부착 = 펌프 + 탄통 + 쏘는 방향. 부착 말 탄은 시작 크기 고정.',
'나선·폭발은 조준점에서 터짐. 넉백으로 화면 밖까지 쫓아낸 운석은 남은 체력만큼 처리한 걸로 침.',
'밸런스는 시작 크기로 먼저 맞추고(3 밑으로는 안 내림), 남은 차이를 효율로 맞춤 (시안의 자동 밸런스 버튼).']
for k,t in enumerate(rules,r0+1):
    g.cell(k,1,f'{k-r0}. {t}').font=N; g.merge_cells(start_row=k,start_column=1,end_row=k,end_column=3); g.cell(k,1).alignment=Alignment(wrap_text=True,vertical='top'); g.row_dimensions[k].height=30
g.column_dimensions['A'].width=26; g.column_dimensions['B'].width=10; g.column_dimensions['C'].width=70
g.freeze_panes='A4'

# ---------- 탄스펙 ----------
s=wb.create_sheet('탄스펙')
s['A1']='탄 8종 스펙'; s['A1'].font=T
s['A2']='노란 칸(파란 글씨) = 조절 값(시작 크기·효율은 자동 밸런스 결과). 검은 글씨 = 계산. 발사 간격은 balance.js START.cd로도 쓰임. 이동·조준 수치는 원작 코드 값(원작 속도의 1/10로 환산).'; s['A2'].font=D
cols=['탄','시작 크기 (구슬)','효율','성향 (0 작고빠르게 ~ 1 크고느리게)','뭉침 지수','기본 사거리','탄속','발사 간격 (초)','자탄 내는 방식','발동 규칙','뭉칠수록 세지는 능력','자탄 능력 (한 번)','조준원 반경 (원작)','이동 속도 (1~10)','가속 (1~10)','선회 (1~10)','최고 이동 속도','부스터 배율','선회 (rad/초)']
head(s,4,cols)
for i in range(8):
    r=5+i; vals=[names[i],BASE[i],EFF[i],PER[i],CL[i],RG[i],SP[i],CD[i],BURST[i],TRIG[i],CLAB[i],KIDA[i],AIM[i],MS[i],MA[i],MT[i]]
    for j,v in enumerate(vals,1):
        c=s.cell(r,j,v); c.font=N; c.border=BD
        if j in (2,3,4,5): c.font=B; c.fill=IN
        if j in (10,11,12,9): c.alignment=Alignment(wrap_text=True,vertical='top')
    s.cell(r,17,f'=(105+N{r}*8)*0.1').number_format='0.0'
    s.cell(r,18,f'=2-(N{r}-1)/9*0.5').number_format='0.00"배"'
    s.cell(r,19,f'=4+P{r}*0.65').number_format='0.00'
    for j in (17,18,19): s.cell(r,j).font=N; s.cell(r,j).border=BD
    s.cell(r,3).number_format='0.00'; s.cell(r,8).number_format='0.00'
    s.row_dimensions[r].height=44
s.cell(14,1,'최고 이동 속도 = (105 + 이동속도×8) × 0.1 · 부스터 배율 = 2 − (이동속도−1)/9 × 0.5 · 선회 = 4 + 선회×0.65 (원작 공식). 조준원 반경은 원작 월드 단위, 화면에서 원작과 같은 크기로 보이게 환산해 씀. 원작은 탄마다 달랐지만 (42·36·22·80·45·75·50·78) 모두 45로 통일.').font=D
widths=[12,9,7,12,8,8,6,8,9,30,22,22,9,8,7,7,9,9,9]
for j,w in enumerate(widths,1): s.column_dimensions[L(j)].width=w
s.freeze_panes='B5'

# ---------- 주입별성장 ----------
p=wb.create_sheet('주입별성장')
p['A1']='주입 횟수별 한 발 크기 · 자탄 수 · 화력 (부착 0, 같은 종류만 주입)'; p['A1'].font=T
p['A2']='모두 공식. 탄스펙·공통규칙 값을 바꾸면 따라 바뀜. 초당 발사 = 펌프 ÷ 한 발 비용과 연사 한계 중 작은 값 (오래 쏠 때 기준).'; p['A2'].font=D
cols=['탄','주입 횟수','성장 배수','한 발 구슬','한 발 자탄','연사 배수','사거리','뭉침 배수 (대표 능력)','펌프 (초당 구슬)','한 발 비용 (구슬)','초당 발사','초당 자탄','초당 구슬']
head(p,4,cols)
lv=[0,4,8,12,16,20,24]; r=5
SPEC="'탄스펙'"; GRS="'공통규칙'"
def ix(col): return f"INDEX({SPEC}!${col}$5:${col}$12,MATCH($A{{r}},{SPEC}!$A$5:$A$12,0))"
for i in range(8):
    for l in lv:
        p.cell(r,1,names[i]).font=N; p.cell(r,2,l).font=N
        base=ix('B').format(r=r); eff=ix('C').format(r=r); per=ix('D').format(r=r); cl=ix('E').format(r=r); rg=ix('F').format(r=r); cd=ix('H').format(r=r); way=ix('I').format(r=r)
        f={3:f"=1+{GRS}!$B$4*B{r}",4:f"={base}*C{r}^{per}",5:f'=IF({way}="한 번에",INT(D{r}),MAX(0,INT(D{r})-1))',
           6:f"=C{r}^(1-{per})",7:f"=MIN({GRS}!$B$9,{rg}*C{r}^({per}*{GRS}!$B$8))",8:f"=MAX(1,D{r})^{cl}",
           9:f"={GRS}!$B$5*({GRS}!$B${PROW}+{GRS}!$B$4*B{r})",10:f"=MAX(1,D{r})/{eff}",11:f"=MIN(I{r}/J{r},F{r}/{cd})",12:f"=K{r}*E{r}",13:f"=K{r}*D{r}"}
        fm={3:'0.00',4:'0.0',5:'0',6:'0.00',7:'0.0',8:'0.00"배"',9:'0.0',10:'0.0',11:'0.00',12:'0.0',13:'0.0'}
        for j,v in f.items():
            c=p.cell(r,j,v); c.font=N; c.number_format=fm[j]
        for j in range(1,14): p.cell(r,j).border=BD
        if l==24:
            for j in range(1,14): p.cell(r,j).border=Border(bottom=Side(style='thin',color='2B3A67'))
        r+=1
for j,w in enumerate([12,8,9,9,9,9,8,12,10,10,9,9,9],1): p.column_dimensions[L(j)].width=w
p.freeze_panes='C5'

# ---------- 측정결과 ----------
m=wb.create_sheet('측정결과')
m['A1']='자동 밸런스 측정: 초당 처리량'; m['A1'].font=T
m['A2']='출처: 시안의 자동 밸런스 버튼으로 측정 (2026-12-11, 효율만 3회 맞춘 뒤 마지막 회차). 부착 0, AI 정지, 운석 −10 한 번 = 1, 쫓아낸 운석은 남은 체력만큼. 측정마다 ±10% 정도 흔들림.'; m['A2'].font=D
head(m,4,['탄','주입 0','주입 8','주입 16','주입 24','평균 대비 (네 단계 평균)'])
hits=[[22,54,82,108],[20,51,75,113],[25,48,76,103],[21,50,78,102],[19,53,85,113],[24,56,83,91],[20,54,84,102],[19,59,85,120]]
for i in range(8):
    rr=5+i; m.cell(rr,1,names[i]).font=N
    for j in range(4): c=m.cell(rr,2+j,hits[i][j]); c.font=B
    m.cell(rr,6,f"=AVERAGE(B{rr}/B$13,C{rr}/C$13,D{rr}/D$13,E{rr}/E$13)").number_format='0%'
    for j in range(1,7): m.cell(rr,j).border=BD
m.cell(13,1,'8종 평균').font=Font(name=F,bold=True)
m.cell(14,1,'최강 ÷ 최약').font=Font(name=F,bold=True)
for j in range(4):
    col=L(2+j); m.cell(13,2+j,f'=AVERAGE({col}5:{col}12)').number_format='0.0'
    m.cell(14,2+j,f'=MAX({col}5:{col}12)/MIN({col}5:{col}12)').number_format='0.0"×"'
m.cell(16,1,'읽는 법: 평균 대비가 100%에 가까울수록 다른 탄과 비슷. 폭발은 주입이 늘수록 상대적으로 약해지고(넉백), 주입 0에서는 셈.').font=D
for j,w in enumerate([14,10,10,10,10,20],1): m.column_dimensions[L(j)].width=w

# ---------- 조작법 ----------
c=wb.create_sheet('조작법')
c['A1']='조작법 (폰 세로 기준)'; c['A1'].font=T
head(c,3,['조작','동작','메모'])
ctl=[('화면 누르기','손가락 대각선 45° 위에 목표원(큰 원) 생성','오른쪽 화면 = 빨강 잡기(원은 왼쪽 위), 왼쪽 화면 = 파랑 잡기(원은 오른쪽 위). 화면 밖까지 갈 수 있음'),
('끌기','목표원이 손가락에 붙어 따라오고 말이 줄에 끌리듯 따라감','멀면 최고 속도, 가까울수록 느려지고 원 중심에서 화면 약 64px 안이면 멈춤 (원작)'),
('손 떼기','목표원이 2.5초 남았다가 사라짐','남은 원을 다시 잡으면 그 자리에서 이어 잡힘'),
('반쪽 손잡이','가만히 있으면 잡은 반쪽이 아래(중립), 옆으로 끌면 기울어짐','빨강 잡고 왼쪽 = 우회전, 파랑 잡고 왼쪽 = 좌회전'),
('자동 사격 (큰 원)','큰 원 안 운석 중 목표원 중심에 가장 가까운 것을 앞질러 쏨 (움직이면서)','조준 보정: 운석 이동을 4번 반복 계산해 앞지름 (원작)'),
('이동 모드 (기본)','목표원으로 직진하며 자동 사격. 조준원 안 운석을 먼저 쏘지만 멈추지 않음','정지 사격은 없앰 (탄을 흩뿌리기 어려워서)'),
('레버 ▲','부스터','탄마다 1.5~2배. 초당 0.42 닳고 0.36 참. 바닥나면 손을 한 번 떼야 다시 씀'),
('레버 ◀ ▶','옆걸음 (목표원 방향 기준), 어느 모드에서든','지구에 붙으면 둘레로 미끄러짐'),
('레버 ▼ 사격 모드 (↙ ↘)','앞으로 안 가고 쏨. 큰 원 안 쏘는 운석이 사거리×0.8보다 가까우면 그 반대쪽으로 물러나며 거리 두기 (대각선이면 +옆걸음)','물러나는 속도 = 최고 속도의 25%, 주차하듯 천천히 (거리 거의 벌어지면 더 느려짐). 쏠 운석이 없으면 제자리에서 조준원 쪽으로 흩뿌림. 미리 거리를 벌려두는 용도'),
('레버 위치','빨강 잡으면 왼쪽, 파랑 잡으면 오른쪽',''),
('줄 (세 가닥)','노랑 = 남은 탄 · 가운데 = 경고(부딪힐 것 같으면 빨강 깜빡) · 주황 = 남은 부스터','쓸수록 짧아지고 쓰는 중인 가닥은 밝아짐. 말 밑에서 시작'),
('카메라 (원작 방식)','말 중심, 목표 쪽으로 min(사거리×0.75, 거리×0.7, 53)만큼 앞을 비춤','따라오는 속도 3.8 (원작). 거리 슬라이더로 멀리/가까이'),
('맵','말은 지구 중심에서 78까지, 운석은 8방향 근(30~45)·중(55~75)·원(90~105)거리','근거리는 분홍 표시 뒤 0.8초 멈췄다 출발. 근거리 비율 16%→36% (5분)')]
for i,(a,b_,cc) in enumerate(ctl,4):
    for j,v in enumerate((a,b_,cc),1):
        x=c.cell(i,j,v); x.font=N; x.alignment=Alignment(wrap_text=True,vertical='top'); x.border=BD
    c.row_dimensions[i].height=36
c.column_dimensions['A'].width=18; c.column_dimensions['B'].width=46; c.column_dimensions['C'].width=52
# ---------- 조작수치 (balance.js CTRL) ----------
k=wb.create_sheet('조작수치')
k['A1']='조작 수치 (balance.js CTRL, 원작 코드 값)'; k['A1'].font=T
k['A2']='노란 칸 = 바꿀 수 있는 값. 속도 관련은 원작 값 × 배율(unit)로 시안에 들어감.'; k['A2'].font=D
head(k,3,['이름 (CTRL.)','항목','값','설명'])
ctrl=[('unit','원작 속도 → 시안 배율',0.1,''),('speedBase','최고 속도 기본',105,'최고 이동 속도 = (기본 + 이동속도×증가) × 배율'),('speedPer','최고 속도 증가',8,''),
('accelBase','가속 기본',300,'가속 = (기본 + 가속×증가) × 배율'),('accelPer','가속 증가',38,''),('decel','감속 (공통)',69,'시안 단위'),
('turnBase','선회 기본 (rad/초)',4,'선회 = 기본 + 선회×증가'),('backRegen','▼ 사격 모드 부스터 회복 배수',2.5,'12-23 디렉터: ▼는 부스터 대신 부스터 게이지가 이 배수로 참 (◀▶ 옆걸음 부스터는 그대로)'),('rollMax','선회 기울기 최대 (°)',80,'디렉터: 돌 때 안쪽으로 기울어짐 (35→70→80)'),('rollK','선회 기울기 비율',0.35,'도는 빠르기(rad/초) × 속도비 × 이 값 = 최대 대비 기울기'),('rollSmooth','선회 기울기 따라가기',8,''),('rollLift','기울 때 들어 올림',0.4,'× |sin 기울기|. 바닥 안 파고들게'),('turnPer','선회 증가',0.65,''),('boostMax','부스터 최대 배율',2,'배율 = 최대 − (이동속도−1)/9 × 폭'),('boostSpan','부스터 배율 폭',0.5,''),
('boostDrain','부스터 닳는 속도 (초당)',0.42,''),('boostRegen','부스터 차는 속도 (초당)',0.36,'바닥나면 손을 떼야 다시 씀'),('stopPx','멈춤 거리 (화면 px)',64,'목표원 중심에서 이 안이면 멈춤 (원작 월드 72)'),
('back','뒤로 가기 속도',0.6,'최고 속도 × 이 값'),('linger','목표원 남는 시간 (초)',2.5,'손 뗀 뒤'),('gripMin','큰 원 반경 최소 (px)',96,''),('gripMax','큰 원 반경 최대 (px)',140,''),('gripW','큰 원 반경 = 화면 폭 ×',0.3,''),
('offMin','손가락→원 거리 최소 (px)',96,'대각선 45° 위'),('offK','손가락→원 거리 = 화면 짧은 변 ×',0.24,''),('leadIter','조준 보정 반복',4,'운석 이동을 앞질러 계산'),
('minR','말 최소 거리 (지구 중심)',9,''),('maxR','말 최대 거리 (지구 중심)',78,'지구 반경의 약 12배 (원작 비율)'),('earthPad','지구 돌아가는 여유',1.5,'목표가 지구 뒤면 (minR+이 값) 원 접선으로 미끄러지듯 돌아감'),('keep','사격 모드 거리 두기 (사거리 배수)',0.8,'쏘는 운석이 사거리×이 값보다 가까우면 물러남'),('keepSpd','거리 두기 속도 (최고 속도 배수)',0.25,'주차하듯 천천히 물러남'),('keepEase','거리 두기 감속 구간',5,'지켜야 할 거리까지 이만큼 남으면 점점 느려짐 (최소 30%)'),('boostThru','부스터 돌진 범위 (멈춤거리 배수)',1.5,'부스터 중 목표원 가까이면 되돌아서지 않고 앞으로'),('camLookCap','카메라 앞보기 최대',53,'앞보기 = min(최대, 사거리×비율, 거리×비율)'),
('camLookRange','앞보기 사거리 비율',0.75,''),('camLookDist','앞보기 거리 비율',0.7,''),('camFollow','카메라 따라오는 속도 (원작)',3.8,''),('camFast','카메라 속도 (다른 모드)',10,'')]
for i,(a,b_,v,dsc) in enumerate(ctrl,4):
    k.cell(i,1,a).font=N; k.cell(i,2,b_).font=N; x=k.cell(i,3,v); x.font=B; x.fill=IN; k.cell(i,4,dsc).font=N
k.column_dimensions['A'].width=14; k.column_dimensions['B'].width=30; k.column_dimensions['C'].width=8; k.column_dimensions['D'].width=48
# ---------- 운석 (balance.js KINDS, SPAWN) ----------
u=wb.create_sheet('운석')
u['A1']='운석 (balance.js KINDS · SPAWN)'; u['A1'].font=T
u['A2']='MON-002 (2026-12-20): 체력 = 레벨당 체력(hp) × 운석 레벨 × 난이도 체력 배수. 예전 크기(size)는 경험치(÷10)·지구 피해(÷10×2)에만 씀. 보이는·맞는 반지름 = 0.5 + R×0.042'; u['A2'].font=D
head(u,3,['종류 (KINDS)','예전 크기 size','R (보이는 크기)','체력/레벨 hp','두께 th','속도 sp','질량 mass','반지름'])
for i,(nm,sz,R,hp,th,sp,ms) in enumerate([('comet 혜성',10,15,1.5,1,9.5,0.3),('normal 보통',30,30,3,1,3.1,1),('large 큰 것',50,50,12,2,1.86,3),('heavy 고속 중량',40,40,7.5,2,6.2,2.5)],4):
    u.cell(i,1,nm).font=N
    for j,v in enumerate((sz,R,hp,th,sp,ms),2): x=u.cell(i,j,v); x.font=B; x.fill=IN
    u.cell(i,8,f'=0.5+C{i}*0.042').font=N; u.cell(i,8).number_format='0.00'
head(u,8,['출현 (SPAWN.)','항목','값','값2','설명'])
sp=[('dirs','방향 수',8,None,'8방향'),('jitter','방향 흩어짐 (±°)',20,None,''),('nearR','근거리',30,45,'분홍 표시 후 멈췄다 출발'),('midR','중거리',55,75,''),('farR','원거리',90,105,''),
('nearStart','근거리 비율 (시작)',0.16,None,'판이 진행될수록 + nearGrow'),('nearGrow','근거리 비율 증가',0.2,None,'5분 끝에 36%'),('mid','중거리 비율',0.3,None,'나머지는 원거리'),
('round','한 판 (초)',300,None,''),('stun','근거리 멈춤 (초)',0.8,None,''),('avoid','말과 떨어질 거리',7.5,None,'근거리 출현 시'),('wobble','좌우 흔들림',0.2,None,'±20%'),('wobbleSpd','흔들림 속도',2,None,''),
('levelEvery','운석 레벨 오르는 간격 (초)',60,None,'평소 판: 1분마다 레벨 +1 (체력 = 크기÷10×두께×레벨)'),('levelMax','운석 최대 레벨',5,None,'5분 판 끝에 5'),('countStart','평소 운석 수 (시작)',16,None,''),('countGrow','운석 수 증가',24,None,'5분 끝에 40'),('removeR','지우는 거리',118,None,'밀려난 운석'),('benchR','측정용 출현 거리',48,54,'자동 밸런스 전용 (예전 맵)'),('benchRemove','측정용 지우는 거리',75,None,'')]
for i,(a,b_,v,v2,dsc) in enumerate(sp,9):
    u.cell(i,1,a).font=N; u.cell(i,2,b_).font=N; x=u.cell(i,3,v); x.font=B; x.fill=IN
    if v2 is not None: y=u.cell(i,4,v2); y.font=B; y.fill=IN
    u.cell(i,5,dsc).font=N
for i in (14,15,16): pass
u.cell(14,3).number_format='0%'; u.cell(15,3).number_format='0%'; u.cell(16,3).number_format='0%'
for col,w in zip('ABCDE',[16,22,8,8,34]): u.column_dimensions[col].width=w
# ---- MON-002 특수 운석 · 일정표 · 구성 · 난이도 배수 (balance.js METX · METPLAN · KMIX · DIFFX) ----
r0=32
u.cell(r0,1,'특수 운석 (METX, MON-002)').font=T
head(u,r0+1,['종류','예전 크기 size','R (보이는 크기)','체력/레벨 hp','속도 sp','질량 mass','반지름','설명'])
for i,(nm,sz,R,hp,sp,ms,d) in enumerate([('tango 탱고 (보스)',30,60,30,0,5,'나선 접근 (속도는 inSp 0.35~0.7), 껍질 틈으로만 핵. 예전: 크기 1.8~3.2배 무작위·체력 60×배수'),
  ('spike 스파이크',40,57.5,16,2.17,4.5,'겉은 잘 깨짐(방탄 없음, 체력 27→16), 부수면 가시 8개 적탄'),('drill 드릴',30,55,33,3.7,6,'곧게 돌진, 밀리지 않음, 방탄 없음. 12-25 디렉터: 너무 빠름 4.34→3.7'),('spiral 스파이럴 (spiralBig)',30,57.5,27,2.48,4.5,'하나짜리: 둘레 조각 3개가 나사처럼 감아 돎(축=지구 쪽). 겉 자탄 방탄, 정면(지구 쪽) 맞으면 2배·방탄 무시')],r0+2):
    u.cell(i,1,nm).font=N
    for j,v in enumerate((sz,R,hp,sp,ms),2): x=u.cell(i,j,v); x.font=B; x.fill=IN
    u.cell(i,7,f'=0.5+C{i}*0.042').font=N; u.cell(i,7).number_format='0.00'; u.cell(i,8,d).font=N
r1=r0+8
u.cell(r1,1,'특수 운석 일정표 (METPLAN): 1인당 head(난이도) × 인원수 번 / 판, 4종에 고르게').font=T
head(u,r1+1,['항목','값','설명'])
for i,(a_,v,d) in enumerate([('head easy',1,'DIF-001 (12-23 저녁 2→1): 1인당 특수 운석 수 · 쉬움. 총수 = head × 인원, 4종에 고르게 (예전 종류마다 per × 인원)'),('head normal',2,'1인당 · 보통 (3→2)'),('head hard',3,'1인당 · 어려움 (4→3). 4는 특성과 함께 헬 모드로'),('lastAt',270,'이 초 뒤엔 새로 안 냄'),('retry',3,'동시 제한에 막히면 다시 시도 (초)'),('weight',3,'특수 운석 하나 = 보통 운석 몇 개로 침 (그만큼 보통 운석 덜 냄)'),
  ('maxAlive.tango',3,'동시 최대'),('maxAlive.spike',3,''),('maxAlive.drill',3,''),('maxAlive.spiral',3,''),('maxAlive.all',7,'특수 운석 전체 동시 최대')],r1+2):
    u.cell(i,1,a_).font=N; x=u.cell(i,2,v); x.font=B; x.fill=IN; u.cell(i,3,d).font=N
r2=r1+14   # head 3줄 (DIF-001)
head(u,r2,['시간대 (초)','특수 운석 비율','혜성','보통','큰 것','고속 중량'])
for i,(t,pr,a,b_,c,d) in enumerate([('0~60',0,.35,.56,.09,0),('60~120',.15,.3,.53,.12,.05),('120~180',.25,.2,.51,.17,.12),('180~240',.25,.15,.48,.19,.18),('240~300',.35,.1,.44,.21,.25)],r2+1):
    u.cell(i,1,t).font=N
    for j,v in enumerate((pr,a,b_,c,d),2): x=u.cell(i,j,v); x.font=B; x.fill=IN; x.number_format='0%'
u.cell(r2+6,1,'특수 운석 비율 = 판 전체 특수 운석 중 그 시간대 몫 (METPLAN.bands). 혜성~고속 중량 = 기본 운석 구성 비중 (KMIX)').font=D
r3=r2+8
head(u,r3,['난이도 배수 (DIFFX)','체력 hp','속도 sp','지구 피해 edmg','설명'])
for i,(nm,h,v,e,dsc) in enumerate([('easy',1,1,1,'DIF-001: 지구 피해 배수 칸 추가. 값은 분석 뒤 정함 (지금 1 = 변화 없음)'),('normal',1,1,1,'그대로'),('hard',1,1,1,'그대로')],r3+1):
    u.cell(i,1,nm).font=N
    for c,val in ((2,h),(3,v),(4,e)): x=u.cell(i,c,val); x.font=B; x.fill=IN
    u.cell(i,5,dsc).font=N
r4=r3+7
u.cell(r4,1,'깨지면 갈라짐 (METSPLIT · METMINI, MON-003 2026-12-21): 4종 모두 3단, 큰 것(운반선) → 중간 2~3 → 작은 것 2~3').font=T
head(u,r4+1,['작은 버전','어디서','R (보이는 크기)','체력/레벨 hp','속도 sp','질량 mass','자탄 방탄','설명'])
for i,(nm,fr,R,hp,sp,ms,ar,d) in enumerate([('tangoM 탱고 중간','탱고',40,6,3.1,2,'있음','껍질 조각'),('spikeM 스파이크 중간','스파이크',40,5,3.1,2,'있음','깨지면 가시 4'),('drillM 드릴 중간','드릴',40,8,3.9,3,'있음','밀리지 않고 곧게 (4.6→3.9)'),('tangoS 탱고 잔돌','탱고',30,4.5,3.1,1.5,'없음','껍질 조각 달림'),('spikeS 스파이크 잔돌','스파이크',30,4.5,3.1,1.5,'있음','깨지면 가시 3개'),('drillS 드릴 잔돌','드릴',30,6,3.9,2,'있음','밀리지 않고 곧게 (4.6→3.9)'),
  ('spiralM 스파이럴 조각','스파이럴',40,6,3.1,2,'있음','작은 조각 2개가 감아 돎, 정면 약점'),('spiralS 스파이럴 잔돌','스파이럴 조각',20,2,4,0.6,'없음','자탄으로 쓸어 담기')],r4+2):
    u.cell(i,1,nm).font=N; u.cell(i,2,fr).font=N
    for j,v in enumerate((R,hp,sp,ms),3): x=u.cell(i,j,v); x.font=B; x.fill=IN
    u.cell(i,7,ar).font=N; u.cell(i,8,d).font=N
u.cell(r4+10,1,'갈라지는 개수 n 2~3 · 튀어 나가는 세기 kick 7 · 중간·작은 것 경험치 = 혜성과 같음, 지구 피해 METSPLIT.edmg 1%').font=D
r5=r4+12
head(u,r5,['자탄 방탄 (KARMOR)','값','설명'])
for i,(a_,v,d) in enumerate([('thr',6,'충격이 이 아래면 자탄 피해 0 (팅). 자탄 한 발 = 충격 1'),('decay',6,'초당 빠지는 충격'),('ramp',6,'기준을 넘은 뒤 다 들어가기까지 (충격−thr+1)/ramp'),('mother',3,'모탄·검 등 자탄 아닌 피해가 쌓는 충격 (다 들어감)')],r5+1):
    u.cell(i,1,a_).font=N; x=u.cell(i,2,v); x.font=B; x.fill=IN; u.cell(i,3,d).font=N
u.cell(r5+5,1,'방탄 달린 것: 탱고(겉)·새 스파이럴(겉)·스파이럴 조각·스파이크 잔돌·드릴 잔돌').font=D
rd=r5+7
u.cell(rd,1,'가속 돌진 (DASH, MON-003): 중간·작은 것은 나오자마자 t초 동안 빛 꼬리(가속 이펙트)를 받으며 지구로 곧장, 그동안만 무적(탄 튕김)').font=T
head(u,rd+1,['항목','값','설명'])
for i,(a_,v,d) in enumerate([('DASH.t',1,'돌진·무적 시간 (초)'),('DASH.mul',1.5,'돌진 중 속도 배수'),('DASH.massExp',0.5,'속도 = 기본 × (부모 질량/자기 질량)^이 값'),('DASH.cap',1.8,'가벼워져 빨라지는 최대 배수'),('DASH.smallSpit.every',3,'작은 것이 운석탄 뱉을지 보는 간격 (초)'),('DASH.smallSpit.chance',0.25,'그때 뱉을 확률'),('METSPLIT.edmg',1,'중간·작은 것이 지구에 닿을 때 %'),('METSPLIT.fewUpTo',2,'이 인원 이하면 갈라지는 개수 2개로 고정')],rd+2):
    u.cell(i,1,a_).font=N; x=u.cell(i,2,v); x.font=B; x.fill=IN; u.cell(i,3,d).font=N
u.cell(rd+11,1,'운석탄 막는 몸: 말 몸통(모든 말), 터렛 몸통, 오각 호위, 팔각 자탄 회오리, 하늬 회오리 중심·도는 회오리탄, 검 3종·육각 망치(근접 특수기). 운석탄은 밀기·당기기·회오리·미끄럼에 안 걸림').font=D
r6=rd+12
u.cell(r6,1,'지구 긴장감 (디렉터 2026-12-20: 보통에서도 후반에 지구 10~30% 깎이게, 자동 조종 기준 0~10%)').font=T
head(u,r6+1,['항목','값','설명'])
for i,(a_,v,d) in enumerate([('SURGE.from',240,'마지막 몰아치기 시작 (초)'),('SURGE.every',12,'몇 초마다'),('SURGE.dirs','2~3','동시에 오는 방향 수'),('SURGE.n',3,'방향마다 기본 개수'),('SURGE.perP',0.5,'인원 하나당 더'),('SURGE.band','mid','나오는 거리 (inner = 말 고리 안쪽 16~20)'),
  ('XRUSH.sp',1.35,'특수 운석 속도 배수, 흔들림 없이 지구로 곧장 (탱고도 돌지 않고 곧장: minR 0, inSp 1.35~2, orbW 0, 껍질 회전은 그대로)'),
  ('EDMG.tangoB',5,'지구 피해 % (특수 운석만, 20→10→5: 보호막·장갑·운반선 뒤)'),('EDMG.drill',5,''),('EDMG.spiral',5,''),('EDMG.spike',4,''),
  ('RVB.from',120,'운석탄: 이 초부터 운석이 깨질 때 지구 쪽으로 뱉음 (총알 통과, 근접 특수기로만 깸)'),('RVB.chance.large',0.2,'큰 것이 뱉을 확률'),('RVB.chance.heavy',0.3,'고속 중량'),('RVB.chance.mini',0.3,'잔돌'),('RVB.chance.special',1,'특수 운석 (3개)'),
  ('RVB.sp',5,'운석탄 속도 (느림)'),('RVB.edmg',0.5,'지구에 닿으면 % (MON-003에서 1→0.5)'),('RVB.cap',8,'동시에 떠 있는 최대'),('RVB.rate',3,'1분에 뱉을 수 있는 양 = rate + 인원×rateP'),('RVB.rateP',1,''),('RVB.burst',3,'모아둘 수 있는 최대')],r6+2):
    u.cell(i,1,a_).font=N; x=u.cell(i,2,v); x.font=B; x.fill=IN; u.cell(i,3,d).font=N
r7=r6+26
u.cell(r7,1,'보호막·다층 장갑 (KSHIELD · LAYERS). 2026-12-22 디렉터: 노란 불꽃은 분열 무적(중간·작은 것 돌진 1초)에만, 보호막은 모양 없이 튕긴 자리 불꽃·주황으로 달아오름(KSHIELD.show 0, 자탄 튕김 그대로), 장갑 깨진 뒤 1.5초 무적엔 불꽃 없음, 운석탄은 붉은 불꽃 혜성').font=T
head(u,r7+1,['항목','값','설명'])
for i,(a_,v,d) in enumerate([('KSHIELD.thr.tangoB',20,'막이 튕겨내는 자탄 수 (이 다음 발에 깨짐)'),('KSHIELD.thr.drill',20,''),('KSHIELD.thr.spiral',20,'정면은 막 무시'),('KSHIELD.thr.spike',8,'겉이 잘 깨짐'),('KSHIELD.thr.mini',8,'방탄 잔돌 (스파이크·드릴 잔돌, 스파이럴 조각)'),
  ('KSHIELD.open',0.5,'막이 깨진 뒤 자탄 피해가 들어가는 시간 (초)'),('KSHIELD.regen',1.5,'막이 다시 차오르는 시간 (이 동안도 튕김)'),('KSHIELD.mother',5,'모탄·검 한 방 = 자탄 몇 발 몫 (모탄·검 피해는 막과 상관없이 들어감)'),('KSHIELD.spread',0.45,'튕길 때 흘리는 각도 (라디안)'),
  ('LAYERS.perMass',0.8,'장갑 겹 수 = 질량 × 이 값 반올림 (탱고 4·드릴 5·스파이럴 4·스파이크 4)'),('LAYERS.gap',1.5,'한 겹 깨진 뒤 아무 피해도 안 받는 시간 (막 재생과 같이)'),('LAYERS.hp (탱고·드릴·스파이럴)',8,'한 겹 체력 × 운석 레벨. 한 번 공격에 한 겹만, 남는 피해 버림'),('LAYERS.hp.spike',5,'')],r7+2):
    u.cell(i,1,a_).font=N; x=u.cell(i,2,v); x.font=B; x.fill=IN; u.cell(i,3,d).font=N
u.cell(r3+5,1,'예전 값 보존: balance.js METOLD (KINDS 크기·두께·속도, 구성 1:2:1, METX 인원 해금·확률 0.22·크기·체력)').font=D
u['K3']='운석 질량과 검·방패 (METMASS / GAMECFG.diff / CHG)'; u['K3'].font=T
for row,(name,value,desc) in enumerate([
    ('METMASS',1.7,'기본 질량: 기존의 170%. MON-002: 모탄 밀어내기는 보통 반지름 1.76 × 종류별 질량(mass)으로 나눔 (검은 예전대로 반지름)'),
    ('easy',0.8,'현재 질량 1.36배'),
    ('normal',1,'현재 질량 1.7배'),
    ('hard',1.3,'현재 질량 2.21배'),
    ('bladeMassMin',0.5,'검의 크기별 최소 배수'),
    ('bladeMassMax',1.7,'검의 크기별 최대 배수'),
    ('bladeMassExp',2,'검 크기 배수 = (반경 / 1.76)^지수')],4):
    u.cell(row,11,name).font=N
    c=u.cell(row,12,value); c.font=B; c.fill=IN
    u.cell(row,13,desc).font=N
u.column_dimensions['K'].width=20
u.column_dimensions['L'].width=13
u.column_dimensions['M'].width=40
g=wb.create_sheet('게임')
g['A1']='게임 한 판 (balance.js GAMECFG)'; g['A1'].font=T
g['A2']='경험치 = 부순 운석 크기÷10. 다음 레벨까지 = xpBase + xpGrow × 지금 레벨. 체력 = 카드 수, 맞으면 마지막 카드가 빠짐.'; g['A2'].font=D
g['E3']='카드 놓기 (끌어서 말 그림에)'; g['E3'].font=T
for i,(k,v) in enumerate([('본체에 본 탄','주입'),('본체에 다른 탄','섞기 (형질)'),('같은 탄이 붙은 칸','주입'),('빈칸 (8방향)','그 방향에 붙이기'),('다른 탄이 붙은 칸','못 놓음'),('5초 안에 안 놓음','본 탄 카드를 본체에 주입')],4):
    g.cell(i,5,k).font=N; g.cell(i,6,v).font=N
g['E11']='주입 나눠 갖기 (SPLIT_EXP 0.5 = √N빵): 그 탄 총(본체 + 같은 탄 붙인 총)이 N개면 각자 주입 ÷ √N. 총 4개면 50%씩, 8개면 35%씩. 전체 화력은 탄통이 막음'; g['E11'].font=D
g['E12']='각 총 크기배수 m = 1 + 주입수 ÷ 총 수^0.5 (본체는 + 섞기 수). 크기 = 기본 × m^성장성격, 연사 = m^(1−성장성격)'; g['E12'].font=D
g.column_dimensions['E'].width=20; g.column_dimensions['F'].width=26
g['H3']='본체 특성 (TRAIT) · 주입 0부터 쓸만함, 본 탄 주입 횟수 n 만큼 세짐, 섞어도 됨 · 부스터 능력 중 무적'; g['H3'].font=T
for i,(k,v,d) in enumerate([('ptrN0',6,'관통 포인터 꼬리: 세모 잔상 수 (주입 0)'),('ptrPer',1,'관통: 주입 1번당 잔상 +'),('ptrMax',20,'관통: 잔상 최대'),('ptrGap',3,'관통: 잔상 간격 (스텝)'),('ptrD0',0.4,'관통: 잔상 피해 ×10 (주입 0)'),('ptrDPer',0.15,'관통: 주입 1번당 피해 +'),('ptrR',0.45,'관통: 잔상 닿는 반경'),('tri.L',16,'시아 세모 검 길이 (WPN-006/BST-001)'),('star.L',14,'윤슬 별 검 길이'),('hamL',13,'우리 육각 봉 길이'),('ringR',7,'여울 원형 검 반경 (WPNCYCLE)'),('BT_CAP',60,'부스터 탄통 8종 각각 (일반탄과 독립, BST-001)'),('hits',5,'근접 4종 무기 타격 횟수 = 5줄 (한 번에 1줄)'),('bladeGrow',30,'파편: 부스터 중 검이 자라는 속도 (초당 길이)'),('swordK',3,'파편: 한 번 맞힐 때 쓰는 탄 = 본 탄 크기 × swordK × swordHit'),('swordHit',0.12,'파편: 위 식의 비율 (탄통에 탄 없으면 맞힌 한 대만)'),('swordHold',3,'파편: 부스터 끝나고 검을 더 들고 있는 시간 (초), 그동안 무적'),('swordHoldPer',0.15,'파편: 주입 1번당 들고 있는 시간 +'),('bladeW0',0.12,'파편: 검 굵기 (주입 0, 가늘게)'),('bladeWPer',0.06,'파편: 주입 1번당 굵기 +'),('bladeD0',0.4,'파편: 한 번 벨 때 피해 ×10 (주입 0, 약하게)'),('bladeDPer',0.15,'파편: 주입 1번당 피해 +'),('bladeTick',0.15,'같은 운석을 다시 베는 간격 (초, 유성검·포인터 공통)'),
    ('cloneGap',7,'산탄: 부스터 중 분신 남기는 거리'),('clonePerInj',2,'산탄: 주입 이만큼마다 분신 최대 개수 +1'),('cloneMax',6,'산탄: 분신 최대'),('cloneLife',3,'산탄: 안 쏘면 이 시간 뒤 혼자 쏘고 사라짐 (초)')],4):
    g.cell(i,8,k).font=N; x=g.cell(i,9,v); x.font=B; x.fill=IN; g.cell(i,10,d).font=N
g.column_dimensions['H'].width=13; g.column_dimensions['J'].width=40
g['H30']='8인 모드 AI 동료 (AICFG)'; g['H30'].font=T
for i,(k,v,d) in enumerate([('sector',0.5,'자기 구역: 지구 둘레 ± 이 각도 (라디안, 0.5 ≈ 29°)'),('homeR',26,'운석 없을 때 쉬는 거리 (마중은 +12까지만)'),('speed',11,'걷는 속도'),('accel',30,'가속'),('keep',0.65,'운석과 거리 = 사거리 × 이 값'),('boostFar',16,'갈 곳이 이만큼 멀면 부스터'),('boostK',2.2,'부스터 속도 배수'),('mag',6,'들고 있는 탄 (발)'),('refill',1.8,'초당 차는 탄 (× 레벨 연사^0.5)'),('cdMul',1.3,'발사 간격 = 탄 간격 × 이 값 ÷ 레벨 연사^0.5'),('diff easy',0.8,'운석 수 배수 · 쉬움은 내 말 무적'),('diff normal',1,'운석 수 배수'),('diff hard',1.3,'운석 수 배수')],31):
    g.cell(i,8,k).font=N; x=g.cell(i,9,v); x.font=B; x.fill=IN; g.cell(i,10,d).font=N
head(g,3,['항목','값','설명'])
gc=[('PERF.fps',60,'발열: 화면 그리기 상한 (0=제한 없음)'),('PERF.softShadow',0,'발열: 부드러운 그림자 (0=일반 그림자)'),('PERF.kidShadow',1,'자탄 그림자 (12-23 디렉터: 기본 켬) (0=끔, 디렉터 재결정 2026-12-20)'),('PERF.fxShadow',1,'이펙트 그림자: 트레일·검·방패·터렛·가드(게이지 포함)·하늬 수리검 (12-23 디렉터, 1=켬)'),('FLOOR.drop',3.5,'바닥 전체 내림 (12-23 디렉터: 그림자가 더 잘 보이게, 2→3.5 큰 운석·스파이럴이 바닥 뚫어서)'),('PERF.pr',1.5,'발열: 화면 해상도 상한 (기기 화소 배수)'),('PERF.audioRate',24000,'발열: 오디오 계산 빈도 (0=기기 기본, 24000=음악 가볍게)'),('PERF.audioLite',1,'발열: 음악 가볍게 (현 소리 발진기화·잔향 짧게·효과음 간격 2배)'),('PERF.sfxOnly',0,'실험: 효과음만 (악보·바탕·부착 음 끔, 타격·생성 효과음만)'),('PERF.sfxPhys',0,'실험: 작동음 모드 (MUS-005)'),('PHYSFX.launch',0.46,'발사'),('PHYSFX.imp',0.75,'타격'),('PHYSFX.kill',0.6,'격파'),('PHYSFX.boost',0.42,'부스터'),('PHYSFX.hurt',0.92,'피격'),('PHYSFX.emptyWood',1,'나무 구슬 탄 부족음'),('PHYSFX.walnut',0.86,'탄 부족음 크기'),('PHYSFX.magGather',0.69,'태을 모으기'),('PHYSFX.magOrbit',0.33,'태을 회전'),('PHYSFX.magLaunch',0.95,'태을 발사'),('PHYSFX.vol',0.67,'작동음: 전체 크기 (예전 음악과 크기 맞춤)'),('PHYSFX.cap',18,'작동음: 동시 소리 상한'),('PHYSFX.spSlow',13,'작동음: 탄 속도 느림/보통 경계'),('PHYSFX.spFast',20,'작동음: 탄 속도 보통/빠름 경계'),('PHYSFX.dist',45,'작동음: 거리 감쇠 기준'),('PHYSFX.far',0.3,'작동음: 먼 소리 최소 크기'),('PHYSFX.jitter',0.04,'작동음: 칠 때마다 음 높이 흔들기 (기계음 방지)'),('PHYSFX.launchGap',0.11,'작동음: 발사음 최소 간격 (가글 방지)'),('PHYSFX.killGap',0.08,'작동음: 격파음 최소 간격'),('PHYSFX.boostHum',0.18,'작동음: 부스터 바람 크기'),('PHYSFX.moveTone',0,'작동음: 말 이동음 (실험 스위치, 0=끔, 디렉터 확인 대기)'),('PHYSFX.moveVol',0.35,'작동음: 말 이동음 크기 (내 말)'),('PHYSFX.moveAI',0.45,'작동음: AI 말 이동음 크기 배수'),('PHYSFX.moveGap',1.2,'작동음: 말 이동음 최소 간격 (초)'),('PHYSFX.moveHi',340,'작동음: 말 이동음 시작 높이 (Hz)'),('PHYSFX.moveLo',190,'작동음: 말 이동음 끝 높이 (Hz)'),('PHYSFX.moveDur',2,'작동음: 말 이동음 길이 (초, 내 말)'),('PHYSFX.moveAIDur',0.7,'작동음: 말 이동음 길이 (초, AI)'),('PHYSFX.fly',0,'작동음: 이동 바람 크기 (0=끔, 디렉터 2026-12-20 게이지 소리 우선)'),('PHYSFX.tail',0,'작동음: 발사음 비행 꼬리 크기 배수 (0=끔)'),('PHYSFX.gaugeOn',1,'작동음: 게이지 소리 켬'),('PHYSFX.gauge',0.3,'작동음: 게이지 한 칸 소리 크기'),('PHYSFX.gaugeStep',0.1,'작동음: 게이지 한 칸 (10%)'),('PHYSFX.gaugeGap',0.12,'작동음: 같은 게이지 소리 최소 간격 (초)'),('PHYSFX.gaugeFull',0.45,'작동음: 다 찼을 때 소리 크기'),('PHYSFX.gaugeHz.fuel',392,'작동음: 부스터 연료 게이지 기본 높이 (Hz, 다 차면 한 옥타브 위)'),('PHYSFX.gaugeHz.ammo',523,'작동음: 탄통 게이지 기본 높이 (Hz)'),('PHYSFX.gaugeHz.bt',659,'작동음: 부스터 탄 게이지 기본 높이 (Hz)'),('PHYSFX.gaugeHz.xp',784,'작동음: 경험치 게이지 기본 높이 (Hz, 다 차면 예전 레벨업 소리)'),('PHYSFX.gaugeOff','ammo','작동음: 소리 안 낼 게이지 (탄통은 발사가 자동이라 발사음이 대신, 디렉터 2026-12-20)'),('PHYSFX.splitHz',1150,'작동음: 갈라짐 첫 톡 높이 (Hz, 디렉터 2026-12-20: 2100은 높음 → 낮춤)'),('PHYSFX.splitDrop',0.25,'작동음: 갈라짐 마지막 톡까지 내려가는 비율'),('PHYSFX.split',0.4,'작동음: 자탄 갈라짐 \'파라락\' 크기 (디렉터 2026-12-20: 자탄 여러 발 체감)'),('PHYSFX.splitMax',8,'작동음: 갈라짐 톡 최대 개수 (자탄 수만큼, 이 이상은 같음)'),('PHYSFX.splitGap',0.09,'작동음: 갈라짐 소리 최소 간격 (초)'),('round',300,'한 판 (초)'),('xpBase',6,'레벨 0→1 경험치'),('xpGrow',3,'레벨마다 늘어나는 경험치'),('invuln',0.9,'맞은 뒤 무적 (초, 원작)'),('startInvuln',2,'판 시작 무적 (초)'),('pickTime',5,'카드 고르는 시간 (지나면 본 탄 주입 자동)'),('hitR',1.3,'말 충돌 반지름'),('attMax',8,'붙이기 최대 (8방향)')]
pc=[r for r in gc if r[0].startswith(('PERF.','PHYSFX.'))]; gc=[r for r in gc if not r[0].startswith(('PERF.','PHYSFX.'))]   # 발열·작동음 줄은 오른쪽 L~N열로 (A열 표·경험치 수식 $B$5/$B$6 자리 보존)
for i,(a_,v,d) in enumerate(gc,4):
    g.cell(i,1,a_).font=N; x=g.cell(i,2,v); x.font=B; x.fill=IN; g.cell(i,3,d).font=N
for j,t in enumerate(['발열·작동음 (PERF·PHYSFX)','값','설명']): g.cell(3,12+j,t).font=B
for i,(a_,v,d) in enumerate(pc,4):
    g.cell(i,12,a_).font=N; x=g.cell(i,13,v); x.font=B; x.fill=IN; g.cell(i,14,d).font=N
for col,w in zip('LMN',[22,8,46]): g.column_dimensions[col].width=w
head(g,13,['인원','만렙 (maxLv)'])
for i,(n,v) in enumerate(zip(range(1,9),[25,23,21,19,17,15,13,11]),14):
    g.cell(i,1,f'{n}명').font=N; x=g.cell(i,2,v); x.font=B; x.fill=IN
head(g,23,['레벨','다음까지 경험치','누적 경험치','보통 운석으로 (개)'])
for i,l in enumerate(range(0,25),24):
    g.cell(i,1,l).font=N; g.cell(i,2,f'=$B$5+$B$6*A{i}').font=N
    g.cell(i,3,f'=B{i}' if i==24 else f'=C{i-1}+B{i}').font=N
    g.cell(i,4,f'=C{i}/3').font=N; g.cell(i,4).number_format='0'
for col,w in zip('ABCD',[14,16,16,18]): g.column_dimensions[col].width=w
wb.move_sheet('탄스펙',offset=-1)
from pathlib import Path
# ---- MOV-001 특수기 · 기동 성향 · 오버댐 (balance.js SKILLS · STANCE · OVK · WPNCYCLE) ----
q=wb.create_sheet('특수기·성향')
q['A1']='말별 특수기 3종 · 기동 성향 (MOV-001, 디렉터 2026-12-22)'; q['A1'].font=T
q['A2']='고른 특수기가 곧 기동 성향. 모든 말 공통 (내 말 이동은 예전 말별 이동속도·가속·선회(MS·MA·MT) 대신 이 표). AI 말은 그대로 AICFG.speed'; q['A2'].font=D
head(q,4,['말','특수기 1','특수기 2','특수기 3','처음·AI 기본'])
SKN={'sword':'검 (sword)','shield':'방패 (shield)','escort':'호위무사 (guard)','turret':'터렛 (turret)'}
SKL=[['escort','shield','turret'],['shield','escort','turret'],['sword','escort','turret'],['turret','sword','escort'],['sword','escort','turret'],['shield','escort','turret'],['sword','escort','turret'],['sword','shield','escort']]
SKD=['escort','shield','sword','turret','sword','turret','escort','sword']
NM=['은아 (오각)','여울 (원)','시아 (세모)','하늬 (수리검)','윤슬 (별)','유노 (네모)','태을 (팔각)','우리 (육각)']
for i in range(8):
    q.cell(5+i,1,NM[i]).font=N
    for j,k in enumerate(SKL[i]): q.cell(5+i,2+j,SKN[k]).font=N
    x=q.cell(5+i,5,SKN[SKD[i]]); x.font=B; x.fill=IN
q.cell(13,1,'모습은 말마다: 하늬 터렛 = 회오리 · 유노 터렛 = 분신 포탑 · 태을 호위무사 = 자성 고리 · 은아 호위무사 = 오각 무사 · 여울 방패 = 원 고리 · 우리 검 = 날리는 검. 나머지는 같은 규칙에 자기 탄 모양·색').font=D
head(q,15,['성향 (특수기)','속도 s','가속 a','선회 t','근접 위력 hitK','연사 fr','사거리 rg','설명'])
ST=[('검 · very fast',10,9,9,0.5,1,1,'최고속에서 근접 한 대 ×1.5'),('방패 · fast',7.5,7,7,0.25,1,1,'최고속에서 근접 한 대 ×1.25'),('호위무사 · normal',5,5,5,0,1,1,'기준 (난이도 분석 기준값)'),('터렛 · slow',2,3,3,0,1.3,1.15,'연사 ×1.3 · 사거리 ×1.15')]
for i,row in enumerate(ST):
    for j,v in enumerate(row):
        x=q.cell(16+i,1+j,v); x.font=B if 0<j<7 else N
        if 0<j<7: x.fill=IN
q.cell(20,1,'속도 s·가속 a·선회 t 는 0~10 눈금, 공식은 조작수치 시트 (최고 속도 = (speedBase + s×speedPer) × unit 등)').font=D
head(q,22,['값','수치','설명'])
OV=[('WPNCYCLE.ringR',12,'방패(원형 검) 반경. 예전 7 → 검 길이(13~16)에 맞춤'),('WPNCYCLE.ringDmg',0.5,'방패 한 대 = 검 한 대 × 이 값 (360°라 낮춤)'),('WPNCYCLE.swordL',14,'자기 검이 없던 말(하늬·태을)의 검 길이'),('WPNCYCLE.hamDmg',0.7,'우리 날리는 검 한 대 = 검 한 대 × 이 값 (홈런 연쇄가 따로 있어 낮춤, 빗맞으면 절반)'),
    ('CHG.cloneMax',12,'동시 터렛 최대 (발열 안전선). 12-23: 개수 제한 없이 부스터 게이지 되는 대로 (예전 1개 + 주입, 최대 4)'),('CHG.cloneCost',0.1,'터렛 한 발에 쓰는 양 (부스터 가득 = 1). 12-23 .25→.1'),('CHG.cloneLow',0.1,'터렛 남은 양이 이 밑이면 마지막 폭발. 12-23 .3→.1'),('PLBUMP.sp',16,'특수 운석에 부딪히면 말이 튕겨 나가는 첫 속도 (약 10 거리) (운석은 안 없어짐, 카드는 빠짐). 12-23 디렉터'),('PLBUMP.decay',5,'튕김이 줄어드는 빠르기 (클수록 짧게)'),('KIDPUSH.n',2,'산탄 자탄 몰아치기 밀어내기: 한 운석에 win 초 안에 산탄 자탄 이만큼 맞으면 밂 (12-24 디렉터: 산탄 자탄만, 말에서 바로 나와 셈)'),('KIDPUSH.win',0.5,'자탄 몰아치기를 세는 시간 (초)'),('KIDPUSH.sp',12,'밀어내는 세기 (÷ 반지름 × 운석 질량, 모탄 KNOCK 4와 같은 식)'),('KIDPUSH.cap',3,'한 번에 최대 배수 (맞은 수 ÷ n)'),('BALL.sp',26,'여울 공놀이: 가드끼리·터렛끼리 주고받는 공 속도 (12-24 디렉터)'),('BALL.k',0.2,'공에 맞으면 피해 = 근접 한 대 몫 × 이 값 (최소 1)'),('BALL.range',17,'공 주고받는 짝 거리 상한 (자탄 사거리쯤)'),('BALL.pad',0.8,'공 맞는 판정 여유 (공 그림보다 조금 넓게)'),('VUL.k',0.01,'윤슬 반짝이(취약): 한 번 묻을 때 1% × √모탄 자탄 수. 윤슬 모탄·검·가드·터렛에 맞을 때, 파편 지뢰·별자리 선에 닿을 때 (자탄 제외). 12-24 디렉터'),('VUL.cap',0.3,'반짝이 상한 30%: 누가 때려도 피해 +이만큼, 특수 운석은 자탄방탄 깨는 자탄 수·장갑 겹 피해도 같은 비율로 쉬워짐'),('VUL.hold',2,'안 맞힌 뒤 털리기 시작하는 초'),('VUL.decay',0.1,'초당 털리는 양'),('VUL.tick',0.3,'별자리 선에 계속 닿아 있을 때 다시 묻는 간격 (초)'),('STARMINE.per',0.5,'윤슬 파편 지뢰·시아 관통 지뢰: 검이 가득 찬 뒤 넘친 부스터 탄을 검 한 대 몫 × 이만큼 모으면 지뢰 하나 (12-24 디렉터: 검 끝 반짝이 대신)'),('STARMINE.gap',3,'지뢰 사이 최소 거리 (검 끝 길목마다)'),('STARMINE.max',10,'동시 지뢰 최대'),('STARMINE.life',12,'지뢰가 남아 있는 초'),('STARMINE.R',4,'터질 때 반짝이 묻는 반경'),('STARMINE.kidK',0.5,'터질 때 별 파편 자탄 = 모은 탄 × 이 값'),('VUL.lineR',22,'윤슬 가드·터렛·파편 지뢰 별자리 선 잇는 거리 상한'),('SIA.spread',1.2,'시아 날개 끝 트레일 두 줄이 초당 좌우로 벌어지는 비율 (12-25 00:57 디렉터: 구름 대신 날개 끝 두 줄)'),('SIA.metPush',40,'두 줄 사이(와류)에 닿은 운석이 그 방향으로 밀리는 세기 (÷ 질량, 드릴 제외) → 운석 진행 방향이 바뀜'),('SIA.band',1.6,'시아 와류 띠 남는 초: 검기·가드·터렛 탄이 실제로 지나간 길(휘면 휜 대로, 12-25 디렉터), <결 + 양옆 세로선, 닿은 누구 자탄이든 띠 방향으로 휨 (12-24 디렉터)'),('SIA.bandW',1.2,'와류 띠 반폭'),('SIA.bandPer',0.3,'시아 지뢰 검기의 와류 띠: 합친 지뢰 하나 더마다 폭 +30% (12-24 20:52 디렉터: 합친 지뢰 수만큼 커짐)'),('SIA.bend',6,'자탄이 띠 방향으로 휘는 빠르기 (초당)'),('SIA.gatherSp',45,'시아 관통 지뢰: 운석이 근처 오면 링크된 지뢰를 이 속도로 끌어모아 합침 (12-24 20:49 디렉터: 검기 발사 대신 별이처럼 지뢰)'),('SIA.gatherT',0.5,'다 모이길 기다리는 최대 초, 그 뒤 합쳐 관통 검기 발사'),('SIA.spearL',44,'검기 날아가는 길이 (일직선 관통)'),('SIA.dmgK',0.6,'검기가 꿰뚫은 운석마다 피해 = 합친 지뢰 탄 × 이 값'),('SIA.kidK',0.5,'검기 끝에서 관통 자탄 = 합친 지뢰 탄 × 이 값'),('SIA.escThrough',6,'시아 가드: 박치기 대신 꿰뚫고 이만큼 더 지나갔다 되돌아옴'),('SIA.turCdK',2,'시아 터렛: 쏘는 간격 × (느리게)'),('SIA.turRgK',1.5,'시아 터렛: 겨누는 거리 × (길게)'),('SIA.turLifeK',1.6,'시아 터렛: 자탄 사거리 ×'),('SIA.trailGap',2.2,'시아 가드: 말 뒤 길을 줄줄이 따라오는 간격 (마우스 트레일, 12-24 20:59 디렉터)'),('SIA.trailTaper',0.12,'시아 가드: 뒤로 한 칸마다 작아지는 비율 (최소 .45)'),('SIA.turLink',24,'시아 터렛: 이 거리 안 터렛끼리 링크'),('SIA.turShare',1,'시아 터렛 탄 지원: 링크된 쉬는 터렛이 한 발 값 × 이만큼 보내 함께 쏨'),('TAE.swR',18,'태을 자력 칼: 부스터 중 검 끝 이 거리 안 놀고 있는 내 자탄을 끌어옴 (운석도 살살) (12-24 디렉터)'),('TAE.swFull',24,'자력 칼: 검 끝에 모으는 최대 자탄'),('TAE.swMin',4,'자력 칼: 부스터 놓았다 다시 누를 때 이만큼 이상 모였으면 발사 → 가까운 운석 쪽, 맞으면 폭발 + 모은 자탄 사방 (21:52 디렉터: 자동 발사 대신, 태을은 맞추기 쉽고 탄 낭비 적음)'),('TAE.metSp',12,'태을 자력 칼: 운석 끌리는 빠르기 (÷ 질량) (23:42 디렉터: 끌려오는 느낌 약함 5→12)'),('TAE.hold',1.2,'한 번 잡힌 운석은 부스터를 놓거나 멀어져도 이 초 동안 계속 끌림 + 자력선'),('TAE.turMetSp',9,'태을 자성 포탑: 운석 끌리는 빠르기 (÷ 질량) (3→9, 자력선)'),('TAE.kidK',1,'자력 칼 폭발 때 사방으로 = 모은 자탄 × 이 값'),('TAE.bandR',22,'태을 자성 띠: 부스터 중 이 거리 안 운석을 띠 밖에서 멈추게 끌어옴'),('TAE.grind',1.5,'자성 띠에 닿은 운석 갈림 피해 (.3초마다, × (1 + 띠 자탄 비율))'),('TAE.bigR',2.2,'이 반지름 이상 큰 운석은 부스터 놓았다 한 번 더 누르면 날림 (21:04 디렉터)'),('TAE.fling',60,'큰 운석 날리는 세기 (÷ 질량)'),('TAE.flingDmg',6,'큰 운석 날릴 때 피해'),('TAE.turR',14,'태을 자성 포탑: 이 거리 안 놀고 있는 내 자탄을 빨아들이고 운석을 끌어옴'),('TAE.turGain',0.01,'자성 포탑: 빨아들인 자탄 하나당 탄 충전 (탄통 × 이 값)'),('HN.use',0.25,'하늬 강화: 넘친 부스터탄(가드 게이지·검이 다 찬 뒤)이 강화로 쌓이고, 때릴 때마다 탄통 × 이만큼 써서 흡인원을 크게 (12-25 09:17 디렉터)'),('HN.g0',1.5,'하늬 가드·검이 때린 자리 분홍 흡인원 기본 크기 (하늬 모탄 회오리와 같은 것)'),('HN.lines',3,'하늬 강화량만큼 검 바깥·가드 테두리에 분홍 줄 (최대 줄 수, 12-25 09:23 디렉터)'),('HN.gK',10,'분홍 줄이 다 차면 흡인원 크기 × (1 + 이 값), 줄 수에 비례 (12-25 10:00 디렉터: 범위 작음 3→10, 3줄 반지름 ≈13.6 < 터렛 최대 16)'),('HN.swCd',0.5,'하늬 검: 같은 운석에 흡인원 다시 까는 간격 (초)'),('URI.vTol',0.22,'우리 실드: 꼭짓점 6곳 ± 이 각(라디안) 안에 닿으면 그 꼭짓점 쪽으로 홈런 (12-25 디렉터: 정면만 → 전부)'),('URI.vSp',0.8,'실드 꼭짓점 홈런 속도 = 검 홈런 × 이 값 ÷ 질량'),('URI.lines',3,'우리 넘친 부스터탄 → 실드·검 테두리 줄 최대 (줄 있을 때 부딪히면 꽝, 한 번에 한 줄 씀)'),('URI.lineG',5,'테두리 줄 꽝 폭발 크기'),('URI.bombG',9,'우리 가드: 한 대째 폭탄 심고 두 대째(또는 그 운석이 깨질 때) 터지는 크기'),('URI.dieG',5,'우리 가드가 부서질 때 폭발 크기'),('CC.spK',2,'특수기·터렛 CC = 모탄 효과(맛보기) × 이 값 (12-25 디렉터: 일단 2배)'),('CC.slowK',0.01,'은아 슬로우: 맞을 때마다 × √모탄 자탄 수 쌓임 (최대 50%, 2초 뒤 풀림)'),('CC.stopK',0.1,'여울 정지: × √모탄 자탄 수 ÷ 2 초 움찔 (멈춤 중·풀린 뒤 1초 면역)'),('CC.pushK',1.2,'유노 밀치기 세기 × √n ÷ 무게'),('CC.launchK',1.5,'우리 날리기 (약하게) × √n ÷ 무게'),('CC.pullK',0.8,'태을: 맞은 운석 쪽으로 반경 5 안 주변을 잠깐 당김 × √n ÷ 무게'),('CC.siaMom',0.6,'시아 모탄이 지나간 길 와류 (날개 끝 두 줄) 남는 초'),('CC.res.hard',0.8,'난이도별 CC 배수 후보: 하드 .8 · 헬 .6 (이지·노멀 1)'),('CC.yunoLast',4,'유노 터렛 마지막 한 발 밀어내기 = 맛보기 × 이 값 (평소 터렛 2)'),('RATEK',1,'발사 간격을 예전(CD0)보다 늦춘 비율 k: 한 발 자탄·한 발 탄 값 × k, 사거리·하늬 회오리·우리 폭발 범위 × √k, 탄속 그대로, 사거리 상한 RG_CAP 그대로 (12-25 18:40 디렉터)'),('HPCFG.max',4,'말 체력 칸 (말 밑 줄 네 눈금). 운석에 부딪히면 말만 튕기고 한 칸, 카드는 안 빠짐 (12-25 디렉터)'),('HPCFG.regenR',25,'지구 중심 이 거리 안이면 깎인 피가 천천히 참'),('HPCFG.regenT',4,'회복: 이 초마다 한 칸'),('HPCFG.respawn',5,'다 깎이면 카드 한 장 자동으로 빠지고 이 초 카운트다운 뒤 지구 옆 부활 (12-25 22:48 디렉터)'),('MATK.aggroR',22,'시험 스위치 운석이 말 공격: 특수 운석이 이 거리 안 말에게 돌진'),('MATK.fastEvery',4,'빨갛게 변한 뒤(.5초) 빠른 탄 한 발 간격 (초, 노멀 기준, 하드 ×1.5 자주, 이지 없음)'),('MATK.spitEvery',6,'돌 3개 토함 → .7초 무적으로 목표 찾고 → 운석탄으로 날아옴 간격 (초)'),('YUNOG.max',4,'유노 가드: 둘레 가드 최대 (12-25 22:25 디렉터: 기차놀이 대신)'),('YUNOG.powMax',3,'4명 다 찬 뒤 게이지를 또 채우면 강화가 적은 무사부터 차례로 강화, 무사 하나 최대'),('YUNOG.volK',1,'강화 무사 박치기 산탄 = 유노 부스터 탄 양 × 이 값 (강화 하나 씀)'),('TRAIN.max',8,'(12-25 22:25 이후 안 씀) 유노 가드 기차놀이: 따라오는 분신 칸 최대 (12-24 디렉터: 4→8량, 12는 부담)'),('TRAIN.min',0.05,'부스터 놓을 때 게이지가 이만큼 이상이면 칸 하나 (짧게 끊어도 → 한 발 쏘고 파열)'),('VUL.anchor',4,'윤슬 가드가 박치기한 운석에 앵커가 꽂혀 별자리 점으로 남는 초 (12-24 디렉터)'),('STARMINE.touch',3,'운석이 이 거리 안으로 오면 지뢰가 터짐 (근처 오면)'),('SHOVE.sp',34,'네모(유노) 방패 밀치기 속도 (닿은 마름모 면 바깥쪽, ÷ 운석 무게). 12-24 디렉터'),('SHOVE.massMin',0.5,'밀치기 무게 최소 (작은 운석이 너무 멀리 안 날아가게)'),('SHOVE.hold',0.14,'스프링: 면이 눌려 운석을 붙잡는 초 (그 뒤 펴지며 튕김). 12-24 디렉터'),('SHOVE.dent',0.32,'스프링: 면이 휘어 들어가는 깊이 (방패 반경 대비)'),('RWAVE.gap',0.8,'원(여울) 방패 파동 간격 (초). 12-24 디렉터: 피해만, 밀지 않음'),('RWAVE.reach',1,'파동이 퍼지는 거리 = 방패 반경 × 이 값. 12-24 디렉터: 방패보다 커지지 않게 1.6→.95, 그 뒤 방패 원 자체를 노바(커졌다 사라짐)로 바꿔 1'),('RWAVE.k',0.25,'파동 피해 = 방패 한 대 몫 × 이 값'),('RWAVE.inner',1,'원 탄 카드마다 첫 고리 안쪽으로 한 줄 더 붙는 간격 (같이 퍼짐). 12-24 디렉터: 시간차 대신 안쪽으로'),('RWAVE.max',5,'고리 줄 수 최대 (원 탄 카드 1장마다 한 줄 더)'),('OVK.k',0.5,'오버댐: 근접으로 깨고 남은 피해 1당 자탄 수'),('OVK.max',12,'오버댐: 한 번에 최대 자탄'),('OVK.fan',0.22,'오버댐: 자탄 퍼짐 (라디안, 바깥쪽)'),('OVK.layers',1,'장갑 겹에서 남는 피해도 자탄으로 (1 켬)')]
for i,(k,v,d) in enumerate(OV):
    q.cell(23+i,1,k).font=N; x=q.cell(23+i,2,v); x.font=B; x.fill=IN; q.cell(23+i,3,d).font=N
head(q,36,['지구 충돌 연출 (IMPFX, FX-001)','수치','설명'])
IM=[('IMPFX.zone',1.6,'지구 반경(6.7)의 몇 배부터 운석 겉모습이 작아지기 시작'),('IMPFX.minScale',0.6,'지구에 닿을 때 겉모습 배율 (맞는 판정은 그대로)'),('IMPFX.heat',0.85,'달아오름 세기 (일반 운석만)'),
    ('IMPFX.ringR',5,'고리 충격파 최대 반경 (지구 피해 5 기준, 1이면 0.52배)'),('IMPFX.scarR',1.1,'그을린 자국 반경'),('IMPFX.scarA',0.55,'그을린 자국 진하기'),('IMPFX.scarLife',3.5,'그을린 자국 남는 초'),('IMPFX.scarMax',12,'동시 자국 최대'),
    ('IMPFX.tint',1,'맞은 곳 둘레 지구를 주황으로 물들이는 세기 (12-23 디렉터)'),('IMPFX.tintHold',1.2,'고리가 끝난 뒤 주황이 사라지는 초'),('IMPFX.tintK',0.45,'주황 원 반경 = 고리 반경 × 이 값 (화면에서 동그랗게)'),('IMPFX.flash',0.35,'지구 붉게 번쩍 세기'),('IMPFX.shake',0.45,'화면 흔들림 크기')]
for i,(k,v,d) in enumerate(IM):
    q.cell(37+i,1,k).font=N; x=q.cell(37+i,2,v); x.font=B; x.fill=IN; q.cell(37+i,3,d).font=N
for col,w in zip('ABCDEFGH',[18,10,10,10,14,10,10,40]): q.column_dimensions[col].width=w
wb.save(Path(__file__).with_name('지구방어대_탄_밸런스표.xlsx')); print('saved')
