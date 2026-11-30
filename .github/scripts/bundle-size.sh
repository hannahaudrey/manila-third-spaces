#!/usr/bin/env bash
# Report raw and gzipped sizes of built JS/CSS assets and enforce the
# performance budget. Writes a markdown table to $GITHUB_STEP_SUMMARY
# (or stdout when unset) and exits 1 if a budget is exceeded.
#
# Usage: .github/scripts/bundle-size.sh [assets-dir]

set -euo pipefail

ASSETS_DIR="${1:-dist/assets}"
JS_BUDGET="${JS_BUDGET_BYTES:-204800}"   # 200 KB gzipped
CSS_BUDGET="${CSS_BUDGET_BYTES:-30720}"  # 30 KB gzipped
SUMMARY="${GITHUB_STEP_SUMMARY:-/dev/stdout}"

if [ ! -d "$ASSETS_DIR" ]; then
  echo "::error::Assets directory '$ASSETS_DIR' not found. Did the build run?"
  exit 1
fi

kb() { awk -v b="$1" 'BEGIN { printf "%.2f KB", b / 1024 }'; }

js_raw=0; js_gz=0; css_raw=0; css_gz=0
rows=""

shopt -s nullglob
for file in "$ASSETS_DIR"/*.js "$ASSETS_DIR"/*.css; do
  raw=$(wc -c < "$file" | tr -d ' ')
  gz=$(gzip -c "$file" | wc -c | tr -d ' ')
  rows+="| \`$(basename "$file")\` | $(kb "$raw") | $(kb "$gz") |"$'\n'
  case "$file" in
    *.js)  js_raw=$((js_raw + raw));   js_gz=$((js_gz + gz)) ;;
    *.css) css_raw=$((css_raw + raw)); css_gz=$((css_gz + gz)) ;;
  esac
done

status() { if [ "$1" -le "$2" ]; then echo "OK"; else echo "OVER BUDGET"; fi; }
js_status=$(status "$js_gz" "$JS_BUDGET")
css_status=$(status "$css_gz" "$CSS_BUDGET")

{
  echo "## Bundle size"
  echo
  echo "| File | Raw | Gzip |"
  echo "| --- | ---: | ---: |"
  printf '%s' "$rows"
  echo
  echo "| Total | Raw | Gzip | Budget (gzip) | Status |"
  echo "| --- | ---: | ---: | ---: | --- |"
  echo "| JS | $(kb "$js_raw") | $(kb "$js_gz") | $(kb "$JS_BUDGET") | $js_status |"
  echo "| CSS | $(kb "$css_raw") | $(kb "$css_gz") | $(kb "$CSS_BUDGET") | $css_status |"
} >> "$SUMMARY"

echo "Gzipped JS: $js_gz bytes (budget $JS_BUDGET), CSS: $css_gz bytes (budget $CSS_BUDGET)"

failed=0
if [ "$js_gz" -gt "$JS_BUDGET" ]; then
  echo "::error::Total gzipped JS ($js_gz bytes) exceeds budget ($JS_BUDGET bytes)."
  failed=1
fi
if [ "$css_gz" -gt "$CSS_BUDGET" ]; then
  echo "::error::Total gzipped CSS ($css_gz bytes) exceeds budget ($CSS_BUDGET bytes)."
  failed=1
fi
exit "$failed"
