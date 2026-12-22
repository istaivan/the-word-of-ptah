#!/usr/bin/env python
"""The portable EXE exists, is an NSIS/PE file, and is big enough to carry the game."""
import os
import sys

p = sys.argv[1] if len(sys.argv) > 1 else ""
if not os.path.exists(p):
    sys.exit("PORTABLE MISSING " + p)
with open(p, "rb") as f:
    head = f.read(2)
size = os.path.getsize(p) / 1048576
ok = head == b"MZ" and size > 150
print("PORTABLE %s %.1f MB %s" % (os.path.basename(p), size, "OK" if ok else "FAIL"))
sys.exit(0 if ok else 1)
