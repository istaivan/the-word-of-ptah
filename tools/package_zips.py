#!/usr/bin/env python
"""The three HTML-side zips (house naming, keep-forever, forward slashes).

    the-word-of-ptah-v0_50-itch.zip          Kind=HTML: live/ at the zip root, lean (v0.50 has no PDF goodies)
    the-word-of-ptah-v0_50_FULL.zip          Kind=HTML: the same playable + authored source (<= ~1000 files)
    the-word-of-ptah-v0_50_ARCHIVE_FULL.zip  the full blossoming: + playbooks, promo, goodies, logs, build config (not Kind=HTML)

The fourth zip (win-unpacked) and the portable EXE come after electron-builder,
from tools/depot.py, last of all. Opus everywhere (Douglas, 2026-11-20): no
zip carries the mp3 masters or the ogg twins. Never Compress-Archive; never
overwrite an existing artifact.

    python tools/package_zips.py
"""
import json
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SLUG = "the-word-of-ptah"
# A rehearsal has to be able to judge the landed tree without writing into it (H3 P6): --root says
# what to read, --out says where the zips go. Both default to the pack's own folder, so the normal
# `python tools/package_zips.py` at the root behaves exactly as before.
for _i, _a in enumerate(sys.argv):
    if _a == "--root" and _i + 1 < len(sys.argv):
        ROOT = os.path.abspath(sys.argv[_i + 1])
OUT = ROOT
for _i, _a in enumerate(sys.argv):
    if _a == "--out" and _i + 1 < len(sys.argv):
        OUT = os.path.abspath(sys.argv[_i + 1])
LIVE = os.path.join(ROOT, "live")
SKIP_DIRS = {"node_modules", "dist-desktop", "__pycache__", ".git", "target", "Intermediate", "Saved", "DerivedDataCache", ".vs", "Binaries"}
SKIP_EXT = {".zip", ".exe", ".7z", ".blockmap", ".mp3", ".ogg", ".o"}
def manifest():
    """Authored source comes from tools/source_manifest.json, one file (the primary's decision,
    2026-12-10 21:00), so the premise name and the language folders are one edit, not a code change.

    A missing name is no longer skipped in silence (H3 P6, 2026-12-10). The rehearsal showed why: the
    zip step went green with ten of sixteen `source` entries absent, and an ARCHIVE_FULL with no
    playbooks, no promo and no UE5 receipt. For a release whose logbook must be true, a zip that
    quietly omits the logbook is the wrong failure mode. `source` is now strict (a missing name stops
    the step and names itself); `archive_extra` is lenient and prints what it skipped, because some of
    those only exist after a native build has run.
    """
    mpath = os.path.join(ROOT, "tools", "source_manifest.json")
    if not os.path.exists(mpath):
        sys.exit("NO MANIFEST: %s does not exist. The shipped tree has no tools/ yet, so no zip can be honest about what it contains." % mpath)
    with open(mpath, encoding="utf-8") as f:
        m = json.load(f)
    return list(m["source"]), list(m["archive_extra"])


def version():
    raw = open(os.path.join(ROOT, "VERSION"), encoding="utf-8").read().strip()
    major, minor = raw.split(".")[:2]
    return raw, "v%s_%s" % (major, minor)


def walk(base, rel_root, exclude_dirs=()):
    for b, dirs, files in os.walk(base):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS and d not in exclude_dirs)
        for name in sorted(files):
            if os.path.splitext(name)[1].lower() in SKIP_EXT:
                continue
            full = os.path.join(b, name)
            yield full, os.path.relpath(full, rel_root).replace("\\", "/")


def entries_live():
    return list(walk(LIVE, LIVE))


def entries_source(names):
    """(entries, missing). Missing names are returned, never dropped on the floor."""
    out = []
    missing = []
    for n in names:
        p = os.path.join(ROOT, n)
        if os.path.isfile(p):
            out.append((p, n.replace("\\", "/")))
        elif os.path.isdir(p):
            out += [(f, a) for f, a in walk(p, ROOT, exclude_dirs=("smoke",))]
        else:
            missing.append(n)
    return out, missing


def write_zip(name, entries, cap=None):
    out = os.path.join(OUT, name)
    if os.path.exists(out):
        sys.exit("KEEP-FOREVER: %s already exists; bump VERSION instead" % name)
    seen = set()
    raw = 0
    # Some papers may not leave this machine unless Douglas says so. The list, and why, is in tools/source_manifest.json.
    with open(os.path.join(ROOT, "tools", "source_manifest.json"), encoding="utf-8") as f:
        never = json.load(f)["never"]
    private = sorted(a for _f, a in entries if any(a == n or (n.endswith("/") and a.startswith(n)) for n in never))
    if private:
        sys.exit("PRIVATE: %s would have carried %d file(s) that may not be published: %s" % (name, len(private), ", ".join(private[:5])))
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for full, arc in entries:
            if arc in seen:
                continue
            seen.add(arc)
            assert "\\" not in arc
            # opus is already compressed: store it, deflate the rest
            z.write(full, arc, compress_type=zipfile.ZIP_STORED if arc.endswith((".opus", ".wasm", ".png")) else zipfile.ZIP_DEFLATED)
            raw += os.path.getsize(full)
    size = os.path.getsize(out)
    print("  %-48s %5d files  %7.1f MB  (%.1f MB unpacked)" % (name, len(seen), size / 1048576, raw / 1048576))
    if cap and (len(seen) > cap[0] or raw > cap[1]):
        sys.exit("BUDGET: %s exceeds itch Kind=HTML ceilings (%d files / %.0f MB)" % (name, cap[0], cap[1] / 1048576))
    if cap and (len(seen) > 800 or raw > 400 * 1048576):
        print("  ! near itch ceilings (warn at 800 files / 400 MB)")
    return out, len(seen), raw


def main():
    v, tag = version()
    source, archive_extra = manifest()
    archive_extra += sorted(f for f in os.listdir(ROOT) if f.startswith("SHIP_RECEIPT_") and f.endswith(".md"))   # every earlier receipt rides along
    print("zips for v%s" % v)
    live = entries_live()
    if not any(a == "index.html" for _, a in live):
        sys.exit("no index.html in live/")

    # The strict list: every name here must exist, or the step stops and says which.
    src_entries, src_missing = entries_source(source)
    if src_missing:
        sys.exit("MANIFEST MISSING (%d of %d): %s\n"
                 "  The FULL and ARCHIVE zips would have shipped without these. Create them, or take"
                 " them out of tools/source_manifest.json on purpose."
                 % (len(src_missing), len(source), ", ".join(src_missing)))
    extra_entries, extra_missing = entries_source(archive_extra)
    if extra_missing:
        print("  archive_extra not present, not carried (%d): %s" % (len(extra_missing), ", ".join(extra_missing)))

    cap = (1000, 500 * 1048576)
    write_zip("%s-%s-itch.zip" % (SLUG, tag), live, cap)
    full = live + src_entries
    write_zip("%s-%s_FULL.zip" % (SLUG, tag), full, cap)
    evidence = []
    battery = "battery-v" + v.replace(".", "")
    rechecks = sorted(name for name in os.listdir(os.path.join(ROOT, "_out")) if name.startswith(battery + "-recheck"))
    for folder in ["ubt", battery] + rechecks:
        evidence += [(f, a) for f, a in walk(os.path.join(ROOT, "_out", folder), ROOT)
                     if a.endswith((".log", ".json", ".txt", "/SUMMARY"))]
    write_zip("%s-%s_ARCHIVE_FULL.zip" % (SLUG, tag), full + extra_entries + evidence)
    print("3 zip(s) now on disk")


if __name__ == "__main__":
    main()
