#!/bin/sh
# 작업 폴더 → 깃허브 저장소 폴더로 복사 (커밋·푸시는 따로)
set -e
R=/home/claude/bullet-forge-earth-defense; S=/home/claude/earth3d
rm -rf "$R/src" "$R/dist"; cp -r "$S/index.html" "$S/src" "$S/AGENTS.md" "$S/dist" "$R/"
mkdir -p "$R/tools" "$R/balance"; cp "$S/tools/bundle.py" "$S/tools/play.py" "$S/tools/sync_repo.sh" "$R/tools/"; mkdir -p "$R/vendor"; cp "$S/vendor/three-0.128.0.min.js" "$R/vendor/"
# play.html = Three.js 까지 넣은 한 파일 (GitHub Pages 에서 바로 플레이)
python3 "$S/tools/play.py" >/dev/null; cp "$S/dist/play.html" "$R/play.html"
cp /home/claude/xl/build.py "$R/balance/build_xlsx.py"; cp /home/claude/xl/지구방어대_탄_밸런스표.xlsx "$R/balance/"

# 음악 레이어 데모 (작업 폴더 /home/claude/uju_music)
if [ -f /home/claude/uju_music/index.html ]; then mkdir -p "$R/music"; cp /home/claude/uju_music/index.html "$R/music/index.html"; fi
