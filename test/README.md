# 우리의 우리 우주 · 공용 테스트 서버

- 테스트: https://wwk1227-collab.github.io/bullet-forge-earth-defense/test/
- 정식: https://wwk1227-collab.github.io/bullet-forge-earth-defense/play.html
- 현재 시험 기준: `meteor/mon-002-rework`, `a1dc8dc1b6caf9e987e220eee958ed02a79ee2d6`
- 후보 소스는 각 작업 브랜치에서 유지하고, 승인된 시험 스냅샷만 이 경로에 반영. 정식 플레이본 및 게임 소스는 시험본 게시 과정에서 수정하지 않는다.
- GPT / Claude / Codex 공통: TASKS.md에 시험 담당·기준 커밋·작업 범위 기록 후 갱신. 기존 담당자와 중복 작업 금지. 테스트 자체는 정식 적용 승인이 아님.

## 시험본 갱신
1. 대상 후보 브랜치에서 생성된 단일 파일 `dist/play.html`과 정확한 커밋 준비.
2. main의 `test/build_preview.py` 실행: `python3 test/build_preview.py /path/to/candidate/dist/play.html --commit FULL_CANDIDATE_SHA`
3. `test/index.html`, 이 문서의 기준 커밋 및 TASKS.md 시험 기록만 갱신한다. 현재 정식 소스/실행 파일은 그대로 둔다.
4. Pages 배포 후 시험 주소에서 로딩을 확인한다. 제목에 TEST가 표시되며 빌드·음악·아트 설정은 정식판과 분리된 `uju_test:` 저장 키를 사용한다.

현재 시험판 = MON-002 운석 개편 (`audio/mus-004-light` 406ae3c 위, 작동음 모드 포함): 운석 크기·체력·속도·질량 개편, 새 고속 중량 운석(껍질+짧은 꼬리), 시간대별 구성(갈수록 큰 것·고속 중량↑), 특수 운석 4종이 1인부터 종류마다 인원수만큼 60초 뒤부터 일정표로 나옴. 🔥 패널은 그대로. 콘솔 METXSTAT = 특수 운석 계획·실제·못 냄 수. 추가(2단계): 큰 특수 운석이 깨지면 작은 버전 2~3개로 갈라짐(스파이럴은 큰 것→조각→잔돌 3단), 자탄 방탄(1초 안에 자탄 6발쯤 몰려야 뚫림, '팅' 불꽃), 새 스파이럴(하나짜리, 둘레 조각 3개가 나사처럼 돎, 분홍 코=정면 약점).
