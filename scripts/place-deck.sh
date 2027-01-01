#!/bin/sh
# 書き出した資料やデモのフォルダを、/slides/<名前>/ か /demos/<名前>/ で開けるように置く
# 使い方: npm run deck -- <書き出したフォルダ> <名前> [slides|demos]
set -eu
kind="${3:-slides}"
case "$kind" in slides|demos) ;; *) kind= ;; esac
[ -f "${1:-}/index.html" ] && [ -n "${2:-}" ] && [ -n "$kind" ] || { echo '使い方: npm run deck -- <書き出したフォルダ> <名前> [slides|demos]' >&2; exit 1; }
mkdir -p "public/$kind/$2"
rsync -a --delete --delete-excluded --exclude ".*" "$1/" "public/$kind/$2/"
perl -ni -e 'print unless /<meta name="claude:/' "public/$kind/$2/index.html"
