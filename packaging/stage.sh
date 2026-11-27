#!/usr/bin/env bash
# Copies the web files one app needs into OUT/www, with a start page that opens that app.
# Usage: packaging/stage.sh <app key> <out dir>
set -euo pipefail
KEY="$1"; OUT="$2"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CFG=$(node -e "const a=require('$ROOT/packaging/apps.json').find(x=>x.key==='$KEY'); if(!a) process.exit(1); console.log(JSON.stringify(a))")
get() { node -e "console.log(JSON.parse(process.argv[1])['$1'])" "$CFG"; }
DIR=$(get dir); START=$(get start)
rm -rf "$OUT/www"; mkdir -p "$OUT/www"
cp -r "$ROOT/$DIR" "$OUT/www/$DIR"
cp -r "$ROOT/shared" "$OUT/www/shared"
cp "$ROOT/version.json" "$OUT/www/version.json"
# The outreach staff screen and the TV screen use the outreach icons and review form
if [ "$DIR" != "outreach" ] && [ "$KEY" = "tv" ]; then cp -r "$ROOT/outreach" "$OUT/www/outreach"; fi
cat > "$OUT/www/index.html" <<HTML
<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<script>location.replace('$START');</script></head><body></body></html>
HTML
echo "staged $KEY -> $OUT/www (start: $START)"
