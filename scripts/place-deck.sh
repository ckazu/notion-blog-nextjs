#!/bin/sh
# 書き出した資料のフォルダを、/slides/<名前>/ で開けるように置く
# 使い方: npm run deck -- <書き出したフォルダ> <名前>
set -eu
[ -f "${1:-}/index.html" ] && [ -n "${2:-}" ] || { echo '使い方: npm run deck -- <書き出したフォルダ> <名前>' >&2; exit 1; }
mkdir -p "public/slides/$2"
rsync -a --delete --delete-excluded --exclude ".*" "$1/" "public/slides/$2/"
perl -ni -e 'print unless /<meta name="claude:/' "public/slides/$2/index.html"
