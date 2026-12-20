# 우리의 우리 우주 · 공용 테스트 서버

- 테스트: https://wwk1227-collab.github.io/bullet-forge-earth-defense/test/
- 정식: https://wwk1227-collab.github.io/bullet-forge-earth-defense/play.html
- 현재 시험 기준: `audio/mus-004-light`, `406ae3cfa430c2295a0fef9fb2456f37650ba8c2`
- 후보 소스는 각 작업 브랜치에서 유지하고, 승인된 시험 스냅샷만 이 경로에 반영. 정식 플레이본 및 게임 소스는 시험본 게시 과정에서 수정하지 않는다.
- GPT / Claude / Codex 공통: TASKS.md에 시험 담당·기준 커밋·작업 범위 기록 후 갱신. 기존 담당자와 중복 작업 금지. 테스트 자체는 정식 적용 승인이 아님.

## 시험본 갱신
1. 대상 후보 브랜치에서 생성된 단일 파일 `dist/play.html`과 정확한 커밋 준비.
2. main의 `test/build_preview.py` 실행: `python3 test/build_preview.py /path/to/candidate/dist/play.html --commit FULL_CANDIDATE_SHA`
3. `test/index.html`, 이 문서의 기준 커밋 및 TASKS.md 시험 기록만 갱신한다. 현재 정식 소스/실행 파일은 그대로 둔다.
4. Pages 배포 후 시험 주소에서 로딩을 확인한다. 제목에 TEST가 표시되며 빌드·음악·아트 설정은 정식판과 분리된 `uju_test:` 저장 키를 사용한다.

현재 시험판 = 정식판(REL-002) + MUS-004(음악 더 가볍게) + MUS-005 작동음 모드 1단계(기본 켬): 악보 음악 대신 발사+비행·타격·격파·이동·부스터 소리가 탄 무게·속도·운석 무게로 들림, 바탕은 행성 바탕음 하나. 🔥 패널에서 '작동음 모드'를 끄면 MUS-004 음악으로 돌아감. '효과음만' 실험 토글도 있음. 🔥 패널 '말 이동음'(기본 끔): 켜면 이동 바람 대신 속도가 오를 때 지나가는 전자음. 이동 바람·비행 꼬리는 끔. 게이지(부스터 연료·부스터 탄·경험치, 탄통은 끔)가 10%씩 오를 때 '깅', 다 차면 '기잉~딩' (🔥 '게이지 소리'). 자탄이 갈라질 때 개수만큼 '파라락'.
