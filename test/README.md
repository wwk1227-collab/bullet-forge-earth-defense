# 우리의 우리 우주 · 공용 테스트 서버

- 테스트: https://wwk1227-collab.github.io/bullet-forge-earth-defense/test/
- 정식: https://wwk1227-collab.github.io/bullet-forge-earth-defense/play.html
- 현재 시험 기준: `perf/prf-001-heat`, `2dc81b7732bd4019eab988a2f1bf894b9b6d6d7f`
- 후보 소스는 각 작업 브랜치에서 유지하고, 승인된 시험 스냅샷만 이 경로에 반영. 정식 플레이본 및 게임 소스는 시험본 게시 과정에서 수정하지 않는다.
- GPT / Claude / Codex 공통: TASKS.md에 시험 담당·기준 커밋·작업 범위 기록 후 갱신. 기존 담당자와 중복 작업 금지. 테스트 자체는 정식 적용 승인이 아님.

## 시험본 갱신
1. 대상 후보 브랜치에서 생성된 단일 파일 `dist/play.html`과 정확한 커밋 준비.
2. main의 `test/build_preview.py` 실행: `python3 test/build_preview.py /path/to/candidate/dist/play.html --commit FULL_CANDIDATE_SHA`
3. `test/index.html`, 이 문서의 기준 커밋 및 TASKS.md 시험 기록만 갱신한다. 현재 정식 소스/실행 파일은 그대로 둔다.
4. Pages 배포 후 시험 주소에서 로딩을 확인한다. 제목에 TEST가 표시되며 빌드·음악·아트 설정은 정식판과 분리된 `uju_test:` 저장 키를 사용한다.

현재 시험판은 PRF-001 발열 실험판: 정식판과 게임 규칙은 같음. 기본값 = 60fps 상한 · 일반 그림자 · 자탄 그림자 끔 · 바닥 합치기. 왼쪽 위 🔥 버튼(시험판 전용)으로 그림자·자탄 그림자·해상도·프레임·음악·음악 가볍게·화면 효과를 켜고 끄며 발열을 비교 (설정은 기기에 저장, 음악 가볍게는 기본 켬·바꾸면 새로고침 후 적용).
