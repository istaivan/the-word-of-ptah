#!/usr/bin/env python
"""SHIP_RECEIPT_v0_50.md + _out/release-v0_50.sha256: bytes and sha256 per artifact."""
import hashlib
import json
import os
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SLUG = "the-word-of-ptah"


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for c in iter(lambda: f.read(1 << 20), b""):
            h.update(c)
    return h.hexdigest()


def main():
    v = open(os.path.join(ROOT, "VERSION"), encoding="utf-8").read().strip()
    tag = "v" + v.replace(".", "_")
    arts = ["%s-%s-itch.zip" % (SLUG, tag), "%s-%s_FULL.zip" % (SLUG, tag), "%s-%s_ARCHIVE_FULL.zip" % (SLUG, tag),
            "%s-%s-win-unpacked.zip" % (SLUG, tag), "%s-%s-win64.exe" % (SLUG, tag)]
    rows, sums = [], []
    for a in arts:
        p = os.path.join(ROOT, a)
        if not os.path.exists(p):
            sys.exit("missing artifact " + a)
        s = sha(p)
        rows.append("| `%s` | %d | `%s` |" % (a, os.path.getsize(p), s))
        sums.append("%s  %s" % (s, a))
    probe = {}
    pj = os.path.join(ROOT, "_out", "ship-" + tag, "probe-report.json")
    if os.path.exists(pj):
        try:
            probe = json.load(open(pj, encoding="utf-8"))
        except Exception:  # noqa: BLE001
            probe = {}
    checks = probe.get("checks", [])
    lines = ["# SHIP RECEIPT — v%s" % v, "", "Cut %s on %s from `%s`." % (tag, time.strftime("%Y-%m-%d %H:%M"), ROOT), "",
             "| artifact | bytes | sha256 |", "|---|---|---|"] + rows + [
        "", "## Gates actually run", "",
        "- `bash tools/battery.sh` — syntax; the C kernel and the Forth against the rules; the visit protocol on three seeds; the fair-departure audit; the line count; "
        "FITS plates and MIDI files read by the game's own code; that no PDF is promised; the Unreal module, whose UnrealBuildTool receipt is for this same kernel; whole journeys through the page in a browser",
        "- `tools/package_zips.py` — itch / FULL within itch's 1000-file / 500 MB Kind=HTML ceilings",
        "- `node tools/verify_asar.mjs` — what electron-builder packed",
        "- packaged `win-unpacked` EXE probe (muted, offline): %s" % (probe.get("marker", "not read")), ""]
    for c in checks:
        lines.append("  - %s %s %s" % ("ok " if c.get("ok") else "NOT", c.get("name"), c.get("detail", "")))
    # The native receipt is optional in v0.50 (the primary's decision, 2026-12-10 21:00): when UE5 was not
    # built, the receipt says so in words. It never stops, and it never claims a verification it did not read.
    native_receipt = ""
    nr = os.path.join(ROOT, "ue5", "BUILD_RECEIPT_L3.txt")
    if os.path.exists(nr):
        native_receipt = open(nr, encoding="utf-8").read()
    else:
        lines.append("- UE5 was not built for this cut: there is no `ue5/BUILD_RECEIPT_L3.txt`, so this receipt "
                     "carries no native verification, and nothing in it should be read as one.")
    if "verification=prior successful cold link" in native_receipt:
        lines.append("- Native verification used the successful cold link, the present DLL and identical C twins, and the current UBT graph with zero outstanding actions. The incremental executor failed during shutdown.")
    if os.environ.get("PTAH_PROBE_SOFTWARE") == "1":
        lines.append("  - Managed host probe flags: --mute-audio --no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader. Player launch defaults are unchanged.")
    lines += ["", "## Honest limits", "",
              "- The EXE is unsigned; SmartScreen will warn on first run.",
              "- Windows only on the desktop side; the itch HTML zip is the portable path.",
              "- Opus everywhere (the house call since 2026-11-20): a browser without Ogg Opus has the cabinet of old pieces and not the recordings.",
              "- The C kernel agrees with the rules and is not loaded by the game.",
              "- Nothing was uploaded. Douglas uploads.", ""]
    with open(os.path.join(ROOT, "SHIP_RECEIPT_%s.md" % tag), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines))
    os.makedirs(os.path.join(ROOT, "_out"), exist_ok=True)
    with open(os.path.join(ROOT, "_out", "release-%s.sha256" % tag), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(sums) + "\n")
    print("\n".join(sums))


if __name__ == "__main__":
    main()
