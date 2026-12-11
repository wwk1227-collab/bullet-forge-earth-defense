#!/bin/sh
# 작업 폴더 → 깃허브 저장소 폴더로 복사 (커밋·푸시는 따로)
set -e
R=/home/claude/bullet-forge-earth-defense; S=/home/claude/earth3d
rm -rf "$R/src" "$R/dist"; cp -r "$S/index.html" "$S/src" "$S/AGENTS.md" "$S/dist" "$R/"
mkdir -p "$R/tools" "$R/balance"; cp "$S/tools/bundle.py" "$S/tools/sync_repo.sh" "$R/tools/"
cp /home/claude/xl/build.py "$R/balance/build_xlsx.py"; cp /home/claude/xl/지구방어대_탄_밸런스표.xlsx "$R/balance/"
