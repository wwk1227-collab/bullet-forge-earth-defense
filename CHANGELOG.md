# 변경 기록 (구현방 관리)

관련: [DESIGN](DESIGN.md) · [TASKS](TASKS.md) · [TEST_REPORT](TEST_REPORT.md) · [AGENTS](AGENTS.md)

역사적 전체 변경 목록을 재작성하지 않는다. 초기 기준은 아래 커밋이며 이전 변경은 Git 기록과 AGENTS.md를 참고한다. 구현 변경마다 코드 커밋 SHA(테스트 대상), 작업 ID, 변경된 파일, 수치 전후, 자체 검사와 제한, 배포 상태를 추가한다. 독립 검증과 최종 승인은 별도이며 미실시 검사를 통과로 표시하지 않는다.

## 2026-12-18 — DOC-001: 협업 체계 추가

- 공용 문서 DESIGN.md, TASKS.md, CHANGELOG.md, TEST_REPORT.md 신규 작성.
- 기획·구현·테스트 역할 및 GitHub 기반 인수인계 규칙, 1~8인 밸런스 개선 목표와 작업 후보를 정의.
- 기존 AGENTS.md, 게임 코드, 수치, 엑셀, 음악, 배포용 HTML은 변경하지 않음.
- 상태: 문서 준비 완료. 게임 실행 및 신규 자동 전투 테스트는 이번 작업의 범위 밖.

## 2026-12-18 — DOC-001 후속: 작업방 4개 및 Claude 협업 규칙

- 기획·구현·난이도 조절·테스트/검증의 역할 분리. 사용자 체크리스트, 범위 초과 지시 대응, 동시 수정 금지, 고정 커밋/후보 설정 인수인계와 최종 승인 규칙 추가.
- DESIGN을 공통 기준으로, AGENTS 및 CLAUDE를 진입점으로 연동. TASKS와 TEST_REPORT의 담당/보고 형식도 일치시킴.
- 게임 코드·수치·엑셀·음악·배포 아티팩트는 변경하지 않음. 테스트 미실행(문서 변경만).

## 기준 소스 (이전 커밋)

- [9bc2cc3](https://github.com/wwk1227-collab/bullet-forge-earth-defense/commit/9bc2cc38803f03f8a894de78e97beb521add504b) — Scale meteor mass by difficulty and match blade and shield costs. 현재 게임/수치/기존 테스트 구조의 조사 기준선이며 새 실측 결과가 아님.

## 이후 기록 양식

### YYYY-MM-DD — 작업 ID / 변경 제목
- 담당 및 기준 커밋 / 구현 커밋:
- 변경 이유 및 승인 범위:
- 실제 변경(수치 전→후, 규칙, 파일):
- 기존 기능 및 호환성 영향:
- 자체 확인(명령, 결과, 미실시 항목):
- 밸런스 엑셀·AGENTS 업데이트 여부 / 번들·Pages 일치 여부:
- 독립 테스트 요청 및 알려진 한계:
- 배포 상태 / 롤백 기준:

기존 프로젝트 검사 규칙: 변경한 JS 문법 검사(node --check), 게임 화면에서 이동/발사 확인, 수치 변경 시 기존 8종 자동 밸런스 점검(평균 대비 85~115% 기준), balance 엑셀 및 AGENTS 동기화. 배포가 필요한 승인 변경은 tools/bundle.py, tools/play.py 등 기존 빌드 흐름을 따라 생성본과 루트 play.html이 동일한지 확인한다. 기존 tools/sync_repo.sh는 특정 로컬 경로 의존이 있으므로 다른 작업 환경에서 무작정 실행하지 않는다.
