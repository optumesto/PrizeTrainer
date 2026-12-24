#!/usr/bin/env bash
# Installs the Simulator build on the largest iPhone the runner has, runs the screenshot run
# (shots.js) and saves a picture of each screen to app/ci/out/, with the app's log.
# Run from the repo root on a macOS runner after the Simulator build (see ios-build.yml).
set -euo pipefail
APP_PATH="$1"
OUT="app/ci/out"
BUNDLE="com.rdydeck.app"
mkdir -p "$OUT"

# The newest iOS runtime, and its biggest Pro Max (6.9 inch screenshots are what App Store asks for).
DEV=$(xcrun simctl list devices available -j | python3 -c '
import json, re, sys
d = json.load(sys.stdin)["devices"]
best = None
for rt, devs in d.items():
    m = re.search(r"iOS-(\d+)-(\d+)", rt)
    if not m: continue
    ver = (int(m.group(1)), int(m.group(2)))
    for x in devs:
        n = x["name"]
        if not n.startswith("iPhone"): continue
        score = (ver, "Pro Max" in n, "Plus" in n or "Air" in n, n)
        if best is None or score > best[0]: best = (score, x["udid"], n, rt)
print(best[1]); print(best[2] + " / " + best[3], file=sys.stderr)
')
echo "Device: $DEV"
xcrun simctl boot "$DEV" || true
xcrun simctl bootstatus "$DEV" -b
xcrun simctl status_bar "$DEV" override --time "9:41" --dataNetwork wifi --wifiMode active --wifiBars 3 \
  --cellularMode active --cellularBars 4 --batteryState charged --batteryLevel 100 || true
xcrun simctl ui "$DEV" appearance dark || true

xcrun simctl install "$DEV" "$APP_PATH"
xcrun simctl spawn "$DEV" log stream --level debug --style compact \
  --predicate 'process == "App" AND (eventMessage CONTAINS "⚡️" OR eventMessage CONTAINS "[shots]" OR messageType == error)' > "$OUT/app-log.txt" 2>&1 &
LOGPID=$!
xcrun simctl launch "$DEV" "$BUNDLE"
DOCS="$(xcrun simctl get_app_container "$DEV" "$BUNDLE" data)/Documents/ci"

shot() { xcrun simctl io "$DEV" screenshot --type=png "$OUT/$1.png" >/dev/null 2>&1 && echo "Saved $1.png"; }

for i in $(seq 0 13); do
  ready=""
  for t in $(seq 1 300); do
    ready=$(ls "$DOCS" 2>/dev/null | grep "^ready-$i-" | head -1 || true)
    [ -n "$ready" ] && break
    sleep 1
  done
  if [ -z "$ready" ]; then echo "Step $i never became ready"; shot "step-$i-timeout"; break; fi
  name="${ready#ready-}"
  shot "$(printf '%02d' "$i")-${name#*-}"
  touch "$DOCS/done-$i"
done

# A deck link opened from outside the app (rdydeck://), the way a shared link comes in.
CODE=$(python3 -c '
import base64, json, sys
d = json.load(open("top-lists.json"))["decks"]
x = next(v for v in d.values() if v.get("list"))
t = "n:" + x["name"] + "\n" + x["list"]
print("1" + base64.urlsafe_b64encode(t.encode()).decode().rstrip("="))
')
xcrun simctl openurl "$DEV" "rdydeck://open/index.html#deck=$CODE" || true
sleep 10
shot "14-deck-link"

cp "$DOCS"/*.txt "$OUT"/ 2>/dev/null || true
kill $LOGPID 2>/dev/null || true
ls -la "$OUT"
