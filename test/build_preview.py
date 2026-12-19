"""Publish a selected offline game bundle to test/index.html; never modify production."""
import argparse
import re
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("bundle", type=Path, help="Selected candidate's generated dist/play.html")
parser.add_argument("--commit", required=True, help="Candidate source commit (40 hex chars)")
args = parser.parse_args()
if not re.fullmatch(r"[0-9a-f]{40}", args.commit):
    parser.error("--commit must be a full git commit SHA")
src = args.bundle.read_text(encoding="utf-8")
if not all(token in src for token in ("<title>", "</title>", "localStorage.", "<em>우리의 우리 우주</em>")):
    parser.error("unexpected game bundle format")
if re.search(r'<script\b[^>]*\bsrc\s*=', src, re.I):
    parser.error("provide the self-contained dist/play.html")
pattern = r"(localStorage\.(?:getItem|setItem|removeItem)\(\s*)(['\"])([^'\"]+)\2"
src, count = re.subn(pattern, lambda m: m[1]+m[2]+"uju_test:"+m[3]+m[2], src)
if not count:
    parser.error("no localStorage accesses found")
if len(re.findall(r"localStorage\s*\.", src)) != count:
    parser.error("review unexpected storage access before publishing")
src = re.sub(r"<title>.*?</title>", "<title>우리의 우리 우주 · TEST</title>", src, count=1)
src = src.replace("<em>우리의 우리 우주</em>", "<em>우리의 우리 우주 · TEST</em>", 1)
src = src.replace("</head>", '<meta name="uju-test-source" content="'+args.commit+'">\n<meta name="robots" content="noindex,nofollow">\n</head>', 1)
Path(__file__).with_name("index.html").write_text(src, encoding="utf-8")
print(f"Preview built from {args.commit}, {count} isolated storage accesses")
