#!/usr/bin/env node
/**
 * check_ue5_twin.mjs — verifies Slice 3 staged UE5 UBT module without invoking heavy UBT.
 *
 * Checks:
 *   1. Byte-identical ptah_kernel.c between kernel/ and ue5/Source/TheWordOfPtah/Private/
 *   2. Byte-identical ptah_kernel.h between kernel/ and ue5/Source/TheWordOfPtah/Public/
 *   3. Required UBT project/target/build/source files present
 *   4. Native C99 object compilation via D:\toolchains\zig\zig.exe cc -std=c99 -c
 *
 * Last line: PROBE OK n/n
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KERNEL_DIR = path.resolve(HERE, '../kernel');

const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const checks = [];
const check = (name, ok, detail) => {
  checks.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name} — ${detail}`);
};

const srcC = path.join(KERNEL_DIR, 'ptah_kernel.c');
const dstC = path.join(HERE, 'Source/TheWordOfPtah/Private/ptah_kernel.c');
const srcH = path.join(KERNEL_DIR, 'ptah_kernel.h');
const dstH = path.join(HERE, 'Source/TheWordOfPtah/Public/ptah_kernel.h');

const hSrcC = sha256(srcC);
const hDstC = sha256(dstC);
check('byte_identical_c', hSrcC === hDstC, `sha256=${hDstC}`);

const hSrcH = sha256(srcH);
const hDstH = sha256(dstH);
check('byte_identical_h', hSrcH === hDstH, `sha256=${hDstH}`);

const required = [
  'TheWordOfPtah.uproject',
  'Config/DefaultEngine.ini',
  'Config/DefaultGame.ini',
  'Source/TheWordOfPtah.Target.cs',
  'Source/TheWordOfPtahEditor.Target.cs',
  'Source/TheWordOfPtah/TheWordOfPtah.Build.cs',
  'Source/TheWordOfPtah/TheWordOfPtah.cpp',
  'Source/TheWordOfPtah/Public/PtahKernelLibrary.h',
  'Source/TheWordOfPtah/Private/PtahKernelLibrary.cpp',
];
const missing = required.filter((r) => !fs.existsSync(path.join(HERE, r)));
check('ubt_layout', missing.length === 0, missing.length ? `missing: ${missing.join(', ')}` : `${required.length}/${required.length} files present`);

// Native C99 object compile check via zig cc (lightweight, no UBT invocation)
const zig = 'D:\\toolchains\\zig\\zig.exe';
const tmpObj = path.join(os.tmpdir(), `ptah_kernel_${process.pid}.obj`);
let compileOk = false;
let compileDetail = '';
try {
  execFileSync(zig, [
    'cc', '-std=c99', '-Wall', '-Wextra', '-Werror', '-c',
    '-I', path.join(HERE, 'Source/TheWordOfPtah/Public'),
    dstC, '-o', tmpObj,
  ], { stdio: 'pipe' });
  const sz = fs.statSync(tmpObj).size;
  compileOk = sz > 0;
  compileDetail = `zig cc -std=c99 -Wall -Wextra -Werror -c -> ${sz} B object`;
} catch (e) {
  compileDetail = String(e.stderr || e.message).slice(0, 200);
} finally {
  try { fs.rmSync(tmpObj, { force: true }); } catch {}
}
check('native_c99_compile', compileOk, compileDetail);

const ok = checks.filter((c) => c.ok).length;
if (ok === checks.length) {
  console.log(`PROBE OK ${ok}/${checks.length}`);
  process.exit(0);
} else {
  console.log(`PROBE FAIL ${ok}/${checks.length}`);
  process.exit(1);
}
