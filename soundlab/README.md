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
