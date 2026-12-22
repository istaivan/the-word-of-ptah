#!/usr/bin/env bash
# Build forth.wasm from vm.c. No downloads: zig is already on D:\toolchains.
set -euo pipefail
cd "$(dirname "$0")"

ZIG="${ZIG:-/d/toolchains/zig/zig.exe}"
if [ ! -x "$ZIG" ]; then
  echo "build: zig not found at $ZIG (set ZIG=/path/to/zig)" >&2
  exit 1
fi

"$ZIG" cc \
  -target wasm32-freestanding \
  -O2 \
  -nostdlib \
  -fno-builtin \
  -fno-stack-protector \
  -Wl,--no-entry \
  -Wl,--export-memory \
  -Wl,--initial-memory=4194304 \
  -o forth.wasm \
  vm.c

echo "built $(pwd)/forth.wasm ($(wc -c < forth.wasm) bytes)"
