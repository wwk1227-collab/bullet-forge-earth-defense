# UJU Sound Lab

The lab publishes a standalone index.html and scoped offline worker. Keep the source revision in sync with the TEST build. Production files are independent. Open /soundlab/#check to render all sounds and verify repeatability and mute controls with Web Audio.

## Build

Use a checkout of the audio/lab-shared candidate recorded in test/README.md, with the soundlab directory from main copied into that checkout. Run all commands from that candidate root. Build tools/bundle.py and tools/play.py first. The builder verifies inclusion of both game scripts and the settings against dist/play.html. It embeds src/ui/sfx.js and src/ui/sfx_phys.js unmodified, including their gating. In core mode the latter plays the cues. The effects output chain comes from src/ui/music.js. No substitute oscillators or samples in the player.

To reuse the shipped runs, run node soundlab/unpack.cjs. To record new runs, use the following commands instead.

    node soundlab/capture.cjs 1 3 0 550
    node soundlab/capture.cjs 8 2 60 123456
    node soundlab/capture.cjs 8 3 270 482
    node soundlab/capture.cjs 1 6 0 550

Recordings are deterministic seeded auto-play at 30 simulation steps/s. The third uses the game's easy mode. A round ending early fails capture. The harness instruments the audio entry points before throttling, using gameStart, simStep, AUTO, the real damage paths and the repository renderer stub. No invulnerability override. A frame contains events [frame, key, weapon, actor slot, relative x, relative z, detail]. Damage details include target ID, type, radius, health before and after, bullet type and child flag where available. Turn and vortex state also replay. Initial playback starts with a clean audio bus, so tails from before the clip are not included.

    node soundlab/build.cjs FULL_CANDIDATE_SHA

Publish index.html, sw.js and changes to source tooling on main. The worker caches the document on first online visit. Each A/B edit rerenders audio at 24 kHz. Core effects keep original reference volumes. PHYSFX.split and splitHz also control Korean split rolls during combat. Changes stay local until a reviewed export is applied to the game. Review settings are device-local, not sent to GitHub.

Combat palettes use PHYSFX.theme (original, gugak, rock, classic, retro). The 10-cue audition is a scripted sequence. Only the four 30 s tracks are gameplay captures. Instrument variants are in sfx_phys.js and cached per audio context. The game starts on original. Lab A starts on gugak.

Gugak is now saenghwang only. Old gugak presets migrate to saeng. The shortcut auditions force this palette, preserving the selected mix. Spin arrays with a seventh value of 1 describe the nearest small spiral with remaining life, unlike the elapsed time for a large storm.

## Character review (SFX-LAB-CHAR)
The default view starts on Sia, with eight character tabs and 12 common rows plus Hani's two rotations and Taeul's one rotation. The existing reels, battle captures, mixer, notes, and music link remain available. Character review uses the existing Korean sound palette. Start and sustain are audition-only slices of the same boost signal; the stop cue is unchanged. Skill type can be selected for strike, shatter, and create. Move is a legacy non-core audition; enhancement and enhanced strike have no mapped independent sound in this revision. No game sound parameters were modified. Open `#check-characters` to verify all 163 isolated scenes (Web Audio required).

## SFX-SIA-GUGAK-001 (2026-12-28)
The existing general lab retains its own embedded source revision and other auditions. Applied only the Sia launch gain and soft child contact change from candidate 7225468d78ed86cb6ed02ce746acc39ce1f4c931 to its embedded source and the dedicated Sia A/B A. The A/B B natural candidate is unchanged. Preserve these two cue changes when rebuilding; do not copy the older lab's unrelated audio changes into the game.

## SFX-WOORI-GUGAK-001 (2026-12-28)
Woori's existing lab own normal/large contacts, child contact and child birth 3/6 waveforms are now copied into the TEST candidate 547e178072946ebc0b0c34729d5303efb9a1cf58. Only Woori's own Gugak parent shot gain/tail is 0.75x and parent contact gain 1.30x in both renderers. All other lab auditions stay unchanged. Verify the shared candidate on every future character approval rather than swapping unrelated source. Whole-battle replay, stored mixer settings and other sounds can differ from isolated cues.

## SFX-WOORI-GUGAK-002 (2026-12-28)
Woori own Gugak parent normal/large contact, booster strike and finishing impact use matching low Ajaeng-style cached waveform in SoundLab and TEST candidate cdbeb398e2975c745a21c37c9e01031deda3f440. Existing launch, child, create/dismiss and other heroes are unchanged. The four raw buffers are sample-identical at 24/44.1/48 kHz. Device listening is pending.

## SFX-GUGAK-UNIFY-001 (2026-12-28)
The eight shared Gugak child-contact and movement cues and the unified parent/booster contact family are embedded in the general SoundLab and TEST candidate a75a4dbebd8d8b164b74eb88a6224ed3116290c2. Movement reuses the original natural wind PCM, not a pitch sweep. Legacy rupture auditions no longer emit a sound in Gugak A; the dedicated Sia natural B comparison is preserved. Four accepted booster strike sources/mixes are unchanged; other four are aligned to their reference. Parent impacts use the same strike buffer with a shorter, softer envelope. Scope excludes unrequested cues and full replay equivalence. Verify device playback before final approval.

- SFX-GUGAK-UNIFY-002 (4eec75f, 2026-12-28): 국악 A 자탄 타격을 8종 공용 시아 부드러운 매트음으로 통일. 직접/격파/범위 피해(KIDHIT)/범위 격파/도탄 경로 및 SoundLab 전투 리플레이의 자탄 격파 연결 수정. 캐릭터별 자탄 타격 버튼은 동일 공용 씬을 사용. SoundLab SW v2 네트워크 no-store 및 구 캐시 제거. 8종×5 유형의 오디오 라우팅 모의 테스트 통과(동일 샘플 피크 .464, 0.140초), 일반 모탄 격파음 유지; 300초 모의 플레이/음소거 회귀 통과. B 후보/다른 팔레트·전투/밸런스/BGM/정식판 유지. 실제 모바일 청취 승인 대기.

- SFX-GUGAK-UNIFY-003 (7b17fdd, 2026-12-28): 디렉터가 여울·우리 플레이에서 금속성 '탱' 소리를 작은 운석 격파음으로 식별. 국악 A의 일반 운석 격파(기존 812Hz 금속성 버퍼)만 공용 시아 매트에서 .78배속·.19초·peak .40으로 파생(기존 재생 게인 유지); 큰/특수 운석 격파는 기존대로 보존하여 SoundLab에 작은/큰 운석 격파 단독 청취 행을 추가. 하늬 모탄 소용돌이만 게임 784Hz 중심→196Hz 넓고 굵은 바람(고정 음높이, 반복 호흡, 동일 루프 수 및 gain .20); SoundLab의 모탄 회전도 동일 버퍼/스케줄. 8종 자탄 생성/타격, 큰 격파, 하늬 부스터기 회전, 자연음 B 격파 파형·게인 전후 일치; 40개 자탄 라우팅·음소거 회귀 및 300초 모의 전투 통과. SoundLab SW v3. 다른 효과음·전투·밸런스·BGM·정식판 유지. 실제 청취 및 큰 운석 격파음 추가 조정 여부 대기.

- SFX-GUGAK-UNIFY-004 (bc2eff8, 2026-12-28): 디렉터 확인, 국악 A 8종 타격 중심 볼륨 믹스. 기존 게인 대비 부스터 시작/종료 .70, 유지 .60, 일반/대형 모탄 타격 1.12, 자탄 타격 1.08, 부스터기 직접 타격·근접 격파 1.08, 작은 운석 격파 1.12, 큰/특수 운석 격파 1.04. 기존 발사·생성·이동·회전·충전음, 원본 음색/버퍼/스케줄/동시음 제한/마스터 믹서·거리 감쇠, 자연음 B/다른 팔레트·전투·BGM·정식판 유지. SoundLab 동일 게인 적용, 캐릭터별 부스터·타격 믹스 연속 청취 추가 및 SW v4. 모의 112 큐 129 버퍼의 PCM·길이·수 동일, 게인 비율 및 B/타 팔레트 동일 확인. 40 자탄 라우팅·음소거 회귀·300초 모의 전투 통과. FFmpeg 근사 저역 셸프/압축 처리한 8종 연속/고의 동시음의 최댓값 .377/.629(기존 .367/.612), 최대 RMS .043/.066(기존 .048/.067). 실제 WebAudio/휴대폰 청취는 미검증(로컬 Chromium 바이너리 부재). 실기 청취 승인 대기.

- SFX-GUGAK-UNIFY-005 (d91e7a8, 2026-12-28): 국악 A 큰/특수 운석 격파음(기존 판정 m.mx 또는 r≥3)을 녹음 없는 샌드백 강타 합성(가죽의 짧은 트랜지언트, 저중역 충격, 매트 몸통, 0.27초)으로 변경. 작은 격파 대비 믹스 전 피크 1.064/.739(+44%), 에너지 .00887/.00433. 모탄/자탄/범위/근접기 lethal 경로 큰 격파 우선 및 도탄 중복 방지, 큰 격파 .28초 제한과 소형 격파 직후 우선 허용. 하늬 플레이어 모탄 및 기술의 HNIN 소용돌이 비치사 피해만 타격 프레임당 가장 가까운 위치로 묶고 공용 매트 버퍼 재사용(.70× 자탄 타격 게인, 1.20배속, 실재생 약 .117초), .24초 간격 및 공용 타격 간격 공유, 직전 격파음과 중복 생략. 대미지 틱/범위/대미지 수치·회전 바람 유지. 작은 운석/자탄 등 기존 음원 유지; 자연음 B/다른 팔레트·음악·정식판 미수정. 40 큰 격파 라우팅, 120 피해→1음·재생 한도·격파 우선 분기 검사, 40 작은 자탄 경로 검사, 112 큐 비교에서 큰 격파 8개만 변경(104개 동일), 음소거 회귀·300초 모의 전투 통과. SoundLab 큰 격파 및 하늬 범위 틱 단독 청취, 구 전투 기록 큰 격파 분류 갱신(SW v5). 과거 기록에 HNIN 표식이 없어 범위 틱은 단독 시연/실전 확인 대상. 실제 휴대폰 청취·발열 측정 및 승인 대기.

- SFX-GUGAK-UNIFY-006 (dd1100d, 2026-12-28): 태을·하늬·윤슬의 국악 A 검 직접 타격(variation strike/sword) 및 일반 운석 검 격파(cleave/sword)만 시아 검의 기존 묵직한 거문고 계열 버퍼를 기반으로 배트형 짧은 충격/바디/각 악기의 필터링한 일부 음색을 합성, 전용 캐시 생성. 직접 검 타격 gain·길이 유지, 검 격파는 시아 기준 게인(윤슬의 이전 높은 격파 배율 제외); 모탄과 다른 기술이 공유하는 기존 gugakSkillImpact 버퍼는 변경하지 않음. 기존 큰 운석 샌드백 격파·하늬 범위 틱·다른 기술/캐릭터·B·다른 팔레트·전투·밸런스·BGM·정식판 유지. 196 큐 중 대상 3종 검 타격/검 격파 6개만 변경, 190개 파형/게인 동일. 세 검 단일 사운드 믹스 전 피크 1.160~1.206(시아 1.157), 첫 80ms의 100~500Hz 에너지 비중 기존 35~36%→41~49%(시아 53%)로 가까워짐. 큰 격파 40경로·하늬 120→1·작은 자탄 40경로, 음소거·300초 모의 전투 검사 통과. SoundLab 검 선택 시 배트형 표시(SW v6). 링크의 실제 음원은 직접 열어 청취하지 않았으며 사용자가 묘사한 배트 타격 특성에 맞춘 기존 절차 합성. 휴대폰 청취 승인 대기.

- SFX-GUGAK-UNIFY-007 (2554f81, 2026-12-28): 시아 호위무사 직접 타격 weight .62→.80(+29%), 윤슬 배트형 검 타격/검 격파 gain×1.16, 하늬·태을 배트형 검 타격/검 격파 gain×1.09. 음원·타이밍·동시음 제한·그 외 타격/발사/자탄/파괴/부스터음·전투/BGM/정식판 유지. 전후 196 큐의 PCM/길이/재생 수 동일 및 7개 의도한 gain만 변경; 믹스 전 시아 호위 .717→.926, 윤슬 검 1.206→1.399, 하늬 1.172→1.278, 태을 1.160→1.264. 큰 운석 격파 40경로·하늬 묶음 틱·음소거 및 300초 모의 전투 통과. SoundLab 3종 검 선택 시 '검 음색 비교' (배트형→악기형 후보) 추가: 시아 거문고 바디에 각 고유 악기의 저음 모드/필터링된 기존 음색을 더한 청취 전용 대안. 동일 재생 gain 및 RMS 목표로 3개 후보 파형만 차이 검증(배트/악기 RMS .343/.343, .365/.365, .343/.343). 게임은 볼륨 보정한 기존 배트형만 적용. 업그레이드/강화 타격음 보류. SW v7. 실기 청취 및 후보 선택 대기.


- SFX-GUGAK-UNIFY-008 (5698c4a, 2026-12-28): 국악 A 8종의 이동 부스터 발동/유지/종료만 별도 quietBoost 캐시로 낮고 부드럽게 조정. 고유 음색 및 반복 구조 유지, 캐릭터별 기음 .50~.90배/높은 음정 간격 65%, 1400Hz 저역 통과 혼합 및 종료 고음 배음 .17→.035. 시작 gain .40~.68배, 종료 .65배, 루프 추가 .78배. 기존 발동 순간 모탄 출력 .56배 덕킹 제거(국악 A만). 모의 PCM 검사에서 8종 발동 첫 180ms 피크가 해당 모탄 발사 피크의 62~76%, 유지 RMS .009~.016(기존 .025~.034), 종료 피크는 모탄보다 낮음. 비교한 48개 비부스터 큐 파형/길이/게인 동일; 196큐 타격 회귀 실행, 음소거/복구 검사 및 HTML 스크립트 구문 통과. 원래 부스터 음원 공유 캐시·B·다른 테마·공격/업글음·게임 전투/난이도/BGM/정식판 유지. SoundLab '부스터·발사·타격 믹스'에서 시작 전과 직후 발사 비교, SW v8. 실제 기기 청취 및 최종 승인 대기.
