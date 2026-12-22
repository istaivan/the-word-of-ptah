#!/usr/bin/env bash
# ============================================================================
# SHIP — the whole release as ONE command, (X/Y) streaming (Riders' tools/ship.sh shape).
#
#   bash tools/ship.sh 0.50            (or --resume to continue a stopped ship)
#
# SHIP_TOTAL=9: preflight -> budget -> zips -> dist -> portable -> asar -> depot -> probe -> receipt
#   preflight  VERSION == package.json == version.js == linecount.js, the ROADMAP line-count block and
#              the LINE COUNT splash in tandem (same version, same tally hash), the battery SUMMARY for
#              this version green, and NO artifact of this version on disk (KEEP-FOREVER).
#   budget     polyasset budget: the itch zip inside 1000 files / 500 MB
#   zips       itch + FULL + ARCHIVE_FULL, written to the top of the game folder
#   dist       electron-builder: win-unpacked + portable
#   portable   the portable EXE is a real PE and carries the payload
#   asar       what electron-builder packed (the source's list: version, opus x75, wasm x7, MIDIs, the six
#              PDFs, relics, fonts — renamed only; the checks that enforce it live in tools/verify_asar.mjs,
#              where each row is marked WIRE:)
# WIRE: this file carries the house pipeline, not this game's contents. Anything below that names a
# file, a check name or a path from the previous game is marked WIRE: and listed in PORT-NOTES.md.
# The nine step names and the "[HH:MM:SS] name exit=N (X/9)" / "SHIP DONE v0.50 (9/9)" lines are the
# board's (swarm/checklist.mjs) and must not change.
#   depot      the fourth zip (win-unpacked) and the EXE copy, LAST OF ALL, to the top of the folder
#   probe      the packaged EXE, muted and offline, runs the self-check and a frame of play
#   receipt    SHIP_RECEIPT_v<U>.md + sha256 per artifact
# It stops at the first non-zero exit, never deletes, never overwrites, never uploads.
# Normal lines are blue; a red PRE-NOTE precedes every time-intensive step.
# ============================================================================
export PATH="/usr/bin:/mingw64/bin:$PATH"
export PYTHONDONTWRITEBYTECODE=1 PYTHONUTF8=1
cd "$(dirname "$0")/.." || exit 2
V="${1:-}"
RESUME=0; [ "${2:-}" = "--resume" ] && RESUME=1
[[ "$V" =~ ^[0-9]+\.[0-9][0-9]$ ]] || { echo "usage: tools/ship.sh <major.minor> [--resume], e.g. 0.50"; exit 2; }
U="${V/./_}"; UV="${V/./}"
PV="${V%%.*}.$((10#${V#*.})).0"
SLUG="the-word-of-ptah"
LOG="_out/ship-v$U"; mkdir -p "$LOG"
STATUS_FILE="$LOG/SHIP_STATUS.txt"
status_blue() { printf '%s\n' "$1" >> "$STATUS_FILE"; printf '\033[1;34m%s\033[0m\n' "$1"; }
status_red()  { printf '%s\n' "$1" >> "$STATUS_FILE"; printf '\033[1;31m%s\033[0m\n' "$1"; }
if [ $RESUME -eq 0 ] || [ ! -f "$STATUS_FILE" ]; then : > "$STATUS_FILE"; else status_blue "[$(date +%H:%M:%S)] --- resume v$V ---"; fi
SHIP_TOTAL=9
SHIP_DONE=0

# ---- 1. preflight -------------------------------------------------------------
F=$(tr -d '\r\n' < VERSION)
P=$(grep -o '"version": "[0-9.]*"' package.json | grep -o '[0-9]*\.[0-9]*\.[0-9]*')
# WIRE: the next two lines expect the house live/ layout: live/src/version.js carrying `VERSION = '0.50'`
# and live/src/linecount.js carrying `TALLY_VERSION = '0.50'` (both written by tools/linecount.py).
# If the primary lays live/ out differently, change these two greps, not the gate.
S=$(grep -o "VERSION = '[0-9.]*'" live/src/version.js | grep -o '[0-9]*\.[0-9]*')
T=$(grep -o "TALLY_VERSION = '[0-9.]*'" live/src/linecount.js | grep -o '[0-9]*\.[0-9]*')
echo "preflight: want=$V VERSION=$F package=$P version.js=$S tally=$T"
[ "$F" = "$V" ] && [ "$P" = "$PV" ] && [ "$S" = "$V" ] && [ "$T" = "$V" ] || { echo "SHIP STOP: version mismatch (package.json must be $PV)"; exit 3; }
python tools/linecount.py --check || { echo "SHIP STOP: ROADMAP line-count block and LINE COUNT splash are not in tandem - run python tools/linecount.py --write"; exit 3; }
SUM="_out/battery-v$UV/SUMMARY"
[ -f "$SUM" ] || { echo "SHIP STOP: no battery summary at $SUM - run: bash tools/battery.sh _out/battery-v$UV"; exit 3; }
# After a targeted repair, retain the original evidence and apply only the newer
# rows. Require all nine named checks even when the most recent run was partial.
SUMS=("$SUM")
for RECHECK in "_out/battery-v$UV-recheck"*/SUMMARY; do
  if [ -f "$RECHECK" ] && [ "$RECHECK" -nt "$SUM" ]; then SUMS+=("$RECHECK"); fi
done
for report in "${SUMS[@]}"; do grep -q '^BATTERY DONE ' "$report" || { echo "SHIP STOP: incomplete $report"; exit 3; }; done
for check in syntax parity sim audit linecount polyasset_gameplay goodies ue5 smoke; do
  row=$(awk -v check="$check" '$1==check && $3=="::" {last=$2} END {print last}' "${SUMS[@]}")
  [ "$row" = "exit=0" ] || { echo "SHIP STOP: $check $row"; exit 3; }
done
if [ $RESUME -eq 0 ]; then
  for f in "$SLUG-v${U}-itch.zip" "$SLUG-v${U}_FULL.zip" "$SLUG-v${U}_ARCHIVE_FULL.zip" "$SLUG-v${U}-win-unpacked.zip" "$SLUG-v${U}-win64.exe"; do
    [ -e "$f" ] && { echo "SHIP STOP: KEEP-FOREVER - $f already exists"; exit 4; }
  done
fi
if tasklist 2>/dev/null | grep -qi "The Word of Ptah"; then echo "SHIP STOP: a game instance is running - close it first"; exit 5; fi
SHIP_DONE=$((SHIP_DONE + 1))
status_blue "[$(date +%H:%M:%S)] preflight exit=0 ($SHIP_DONE/$SHIP_TOTAL)"

# ---- 2. the recipe, stopping at the first failure -----------------------------
step() {  # step <name> <command...>
  local name="$1"; shift
  SHIP_DONE=$((SHIP_DONE + 1))
  if [ $RESUME -eq 1 ] && grep -q "\] $name exit=0 " "$STATUS_FILE" 2>/dev/null; then
    status_blue "[$(date +%H:%M:%S)] $name already done, skipping ($SHIP_DONE/$SHIP_TOTAL)"; return 0
  fi
  case "$name" in
    zips)  status_red "[PRE-NOTE: TIME-INTENSIVE] zips starting next (itch + FULL + ARCHIVE_FULL, ~150 MB each: Opus, MIDIs, pictures) ... (upcoming $SHIP_DONE/$SHIP_TOTAL)" ;;
    dist)  status_red "[PRE-NOTE: TIME-INTENSIVE] dist starting next (electron-builder: win-unpacked + portable .exe) ... (upcoming $SHIP_DONE/$SHIP_TOTAL)" ;;
    depot) status_red "[PRE-NOTE: TIME-INTENSIVE] depot starting next (the win-unpacked zip + the EXE copy, last of all) ... (upcoming $SHIP_DONE/$SHIP_TOTAL)" ;;
    probe) status_red "[PRE-NOTE: TIME-INTENSIVE] probe starting next (muted, offline packaged-EXE boot + self-check + the visit) ... (upcoming $SHIP_DONE/$SHIP_TOTAL)" ;;
  esac
  printf '\033[1;34m[%s] %s ... (%s/%s)\033[0m\n' "$(date +%H:%M:%S)" "$name" "$SHIP_DONE" "$SHIP_TOTAL"
  "$@" > "$LOG/$name.log" 2>&1
  local rc=$?
  status_blue "[$(date +%H:%M:%S)] $name exit=$rc ($SHIP_DONE/$SHIP_TOTAL)"
  [ $rc -eq 0 ] || { echo "SHIP STOP at $name ($SHIP_DONE/$SHIP_TOTAL) - read $LOG/$name.log"; tail -15 "$LOG/$name.log"; exit 10; }
}

budget() { local here; here="$(cygpath -m "$PWD" 2>/dev/null || wslpath -m "$PWD")"; (cd "D:/DPS Polyasset UE5 Tool" && PYTHONPATH="D:/DPS Polyasset UE5 Tool" python -m polyasset budget --path "$here"); }
dist() {
  local opts=()
  if [ -n "${PTAH_ELECTRON_DIST:-}" ]; then opts+=("--config.electronDist=$PTAH_ELECTRON_DIST"); fi
  # PTAH_NODE_MODULES may name another game's node_modules on this machine: it is read and never written, so nothing is downloaded twice
  [ -n "${PTAH_ELECTRON_VERSION:-}" ] && opts+=("--config.electronVersion=$PTAH_ELECTRON_VERSION")
  CSC_IDENTITY_AUTO_DISCOVERY=false node "${PTAH_NODE_MODULES:-node_modules}/electron-builder/cli.js" --win portable dir --publish never "${opts[@]}"
}
probe() {
  local exe="dist-desktop/win-unpacked/The Word of Ptah.exe"
  local opts=(--mute-audio)
  if [ "${PTAH_PROBE_SOFTWARE:-0}" = 1 ]; then opts+=(--no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader); fi
  echo "Packaged probe flags: ${opts[*]}"
  PTAH_PROBE=1 PTAH_PROBE_DIR="$LOG/probe-profile" PTAH_PROBE_REPORT="$LOG/probe-report.json" timeout 300 "$exe" "${opts[@]}" || return 1
  # the gate judges the report itself: the success marker, every check ok, and the check names this
  # game cannot ship without. Those names live in tools/probe_checks.json (the primary's decision,
  # 2026-12-10 21:00), so the set is one edit and there is no list in this script. A missing, unreadable
  # or empty file fails the gate rather than letting it pass on names nobody produces.
  python - "$LOG/probe-report.json" "tools/probe_checks.json" <<'PY'
import json, sys
r = json.load(open(sys.argv[1], encoding="utf-8"))
c = r.get("checks", [])
names = {x.get("name") for x in c}
try:
    req = set(json.load(open(sys.argv[2], encoding="utf-8"))["required"])
except Exception as e:  # missing, unreadable, or no "required" list
    print("PROBE FAIL: cannot read tools/probe_checks.json (%s)" % e)
    sys.exit(1)
if not req:
    print("PROBE FAIL: tools/probe_checks.json lists no required checks")
    sys.exit(1)
missing = sorted(req - names)
ok = r.get("marker") == "PTAH_SMOKE_SUCCESS" and r.get("packaged") and bool(c) and all(x.get("ok") for x in c) and not missing
print("PROBE", "OK" if ok else "FAIL", r.get("marker"), "%d/%d checks" % (sum(1 for x in c if x.get("ok")), len(c)),
      "required %d" % len(req), ("missing " + ",".join(missing)) if missing else "")
sys.exit(0 if ok else 1)
PY
}
step budget   budget
step zips     python tools/package_zips.py
step dist     dist
step portable python tools/check_portable.py "dist-desktop/TheWordOfPtah-v${PV}-win64.exe"
step asar     env NODE_PATH="${PTAH_NODE_MODULES:-node_modules}" node tools/verify_asar.mjs
step depot    python tools/depot.py
step probe    probe
# the report merges Electron's app version (0.N.0) with the game's self-check (0.NN): accept either spelling
grep -qE "\"appVersion\": \"($PV|$V)\"" "$LOG/probe-report.json" || { status_red "[$(date +%H:%M:%S)] probe verify exit=1 ($SHIP_DONE/$SHIP_TOTAL)"; echo "SHIP STOP: probe report does not carry version $PV"; exit 10; }
step receipt  python tools/release_receipt.py
cat "_out/release-v$U.sha256"
status_blue "SHIP DONE v$V ($SHIP_DONE/$SHIP_TOTAL) - nothing uploaded; Douglas uploads."
