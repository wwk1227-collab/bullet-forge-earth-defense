# 우리의 우리 우주 · 공용 테스트 서버

- 테스트: https://wwk1227-collab.github.io/bullet-forge-earth-defense/test/
- 정식: https://wwk1227-collab.github.io/bullet-forge-earth-defense/play.html
- 현재 시험 기준: `combat/bst-001-independent-booster`, `c4ec36726875814809ea6f8ad522436474aee503`
- 후보 소스는 각 작업 브랜치에서 유지하고, 승인된 시험 스냅샷만 이 경로에 반영. 정식 플레이본 및 게임 소스는 시험본 게시 과정에서 수정하지 않는다.
- GPT / Claude / Codex 공통: TASKS.md에 시험 담당·기준 커밋·작업 범위 기록 후 갱신. 기존 담당자와 중복 작업 금지. 테스트 자체는 정식 적용 승인이 아님.

## 시험본 갱신
1. 대상 후보 브랜치에서 생성된 단일 파일 `dist/play.html`과 정확한 커밋 준비.
2. main의 `test/build_preview.py` 실행: `python3 test/build_preview.py /path/to/candidate/dist/play.html --commit FULL_CANDIDATE_SHA`
3. `test/index.html`, 이 문서의 기준 커밋 및 TASKS.md 시험 기록만 갱신한다. 현재 정식 소스/실행 파일은 그대로 둔다.
4. Pages 배포 후 시험 주소에서 로딩을 확인한다. 제목에 TEST가 표시되며 빌드·음악·아트 설정은 정식판과 분리된 `uju_test:` 저장 키를 사용한다.

현재 시험판은 BST-001 후속 후보: 8종 독립 부스터 탄통 각 60(성장과 일반탄량 연동 해제), 시험 설정의 개별 탄통 조절/원복, 시아 길이 16·우리 13·여울 반경 7·윤슬 14. 기존 5줄/5겹·수동 공격/회당 고유 자탄, 충전/소모·폭발·밀침·탄성/음악·난이도 유지. WPN-006 원형 검 및 HNY-001과 4칸·4음 유지. 성장 시 기술 피해량이 기존과 달라질 수 있어 독립 검증 및 디렉터 승인 전 정식 적용 금지. 시험 URL은 공개 Pages 경로로 주소를 아는 사람이 접근 가능하며, 검색 제외 메타 태그는 접근 통제가 아니다.
