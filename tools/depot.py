#!/usr/bin/env python
"""The fourth zip and the EXE, last of all (after electron-builder).

    the-word-of-ptah-v0_50-win-unpacked.zip   dist-desktop/win-unpacked/ under a top folder win-unpacked/
    the-word-of-ptah-v0_50-win64.exe          the portable EXE, copied to house naming

Keep-forever: refuses to overwrite. Prints DEPOT lines the ship reads.
"""
import os
import shutil
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SLUG = "the-word-of-ptah"
DIST = os.path.join(ROOT, "dist-desktop")


def main():
    raw = open(os.path.join(ROOT, "VERSION"), encoding="utf-8").read().strip()
    major, minor = raw.split(".")
    tag = "v%s_%s" % (major, minor)
    semver = "%s.%d.0" % (major, int(minor))
    unpacked = os.path.join(DIST, "win-unpacked")
    if not os.path.isdir(unpacked):
        sys.exit("no %s - run electron-builder first" % unpacked)
    zname = os.path.join(ROOT, "%s-%s-win-unpacked.zip" % (SLUG, tag))
    ename = os.path.join(ROOT, "%s-%s-win64.exe" % (SLUG, tag))
    for p in (zname, ename):
        if os.path.exists(p):
            sys.exit("KEEP-FOREVER: %s exists" % os.path.basename(p))
    n = 0
    with zipfile.ZipFile(zname, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for b, _d, files in os.walk(unpacked):
            for f in sorted(files):
                if f == "self-test.json":
                    continue
                full = os.path.join(b, f)
                arc = "win-unpacked/" + os.path.relpath(full, unpacked).replace("\\", "/")
                z.write(full, arc)
                n += 1
    print("DEPOT %s %d files %.1f MB" % (os.path.basename(zname), n, os.path.getsize(zname) / 1048576))
    src = os.path.join(DIST, "TheWordOfPtah-v%s-win64.exe" % semver)
    if not os.path.exists(src):
        cands = [os.path.join(DIST, f) for f in os.listdir(DIST) if f.lower().endswith(".exe")]
        if not cands:
            sys.exit("no portable exe in dist-desktop")
        src = max(cands, key=os.path.getmtime)
    shutil.copy2(src, ename)
    print("DEPOT %s %.1f MB (the EXE, last of all)" % (os.path.basename(ename), os.path.getsize(ename) / 1048576))


if __name__ == "__main__":
    main()
