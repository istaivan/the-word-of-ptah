#!/usr/bin/env bash
export PATH="/c/Program Files/nodejs:/d/toolchains/emsdk/python/3.13.3_64bit:/usr/bin:/mingw64/bin:$PATH"
cd "/d/DPS Phaser Projects/WE COME IN PEACE Honest AI Jam December 2026" || exit 2
python tools/linecount.py --check || exit 3
exec bash tools/ship.sh 0.54
