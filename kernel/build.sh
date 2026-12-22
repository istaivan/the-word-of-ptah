#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ZIG="${ZIG:-/d/toolchains/zig/zig.exe}"
if [ ! -x "$ZIG" ] && [ -x "D:/toolchains/zig/zig.exe" ]; then
  ZIG="D:/toolchains/zig/zig.exe"
fi
"$ZIG" cc -std=c99 -target wasm32-freestanding -O2 -nostdlib \
  -Wl,--no-entry -Wl,--export-dynamic \
  -o "$HERE/ptah_kernel.wasm" \
  "$HERE/ptah_kernel.c"
echo "BUILT $HERE/ptah_kernel.wasm ($(wc -c < "$HERE/ptah_kernel.wasm") bytes)"
