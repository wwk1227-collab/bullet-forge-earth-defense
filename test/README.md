# 우리의 우리 우주 · 공용 테스트 서버

- 테스트: https://wwk1227-collab.github.io/bullet-forge-earth-defense/test/
- 정식: https://wwk1227-collab.github.io/bullet-forge-earth-defense/play.html
- 현재 시험 기준: `combat/wpn-006-four-blades`, `55ce78f51b3cf300ce82b5e0df6d2f3576a0fa13`
- 후보 소스는 각 작업 브랜치에서 유지하고, 승인된 시험 스냅샷만 이 경로에 반영. 정식 플레이본 및 게임 소스는 시험본 게시 과정에서 수정하지 않는다.
- GPT / Claude / Codex 공통: TASKS.md에 시험 담당·기준 커밋·작업 범위 기록 후 갱신. 기존 담당자와 중복 작업 금지. 테스트 자체는 정식 적용 승인이 아님.

## 시험본 갱신
1. 대상 후보 브랜치에서 생성된 단일 파일 `dist/play.html`과 정확한 커밋 준비.
2. main의 `test/build_preview.py` 실행: `python3 test/build_preview.py /path/to/candidate/dist/play.html --commit FULL_CANDIDATE_SHA`
3. `test/index.html`, 이 문서의 기준 커밋 및 TASKS.md 시험 기록만 갱신한다. 현재 정식 소스/실행 파일은 그대로 둔다.
4. Pages 배포 후 시험 주소에서 로딩을 확인한다. 제목에 TEST가 표시되며 빌드·음악·아트 설정은 정식판과 분리된 `uju_test:` 저장 키를 사용한다.

현재 시험판은 WPN-006 후보(여울 공격형 원형 검 반경 7, 시아 검 18, 윤슬 검 14, 우리 봉 11; 4종 공통 5선/겹·5회 및 매 타격 고유 자탄, 기존 부스터·수동 조작, 2:4:6:4:2 선 굵기·탄성 변형)를 반영한다. 여울 구 보호막·파열·팽창 밀침을 제거한다. 이전 4칸·4음 조정과 HNY-001 하늬 추종 제거 및 회오리, 다른 4종 및 난이도는 유지한다. 실기 검증 및 정식 반영 승인은 별도 진행한다. 시험 URL은 공개 Pages 경로로 주소를 아는 사람이 접근 가능하며, 검색 제외 메타 태그는 접근 통제가 아니다.
