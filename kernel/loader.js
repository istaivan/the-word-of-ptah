/**
 * loader.js — Browser + Node ES module loader for ptah_kernel.wasm (v0.50).
 *
 * Exports:
 *   loadKernel(source?) -> Promise<{
 *     version: number,
 *     likeness(a, b): number,
 *     likenessBuf(a, b): number,
 *     xorshift32(state): number,
 *     exports: WebAssembly.Exports,
 *   }>
 *   likenessJS(a, b) -> number   (exact integer JS twin)
 */

function clampByte(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 0;
  if (n >= 255) return 255;
  return n | 0;
}

/** Exact integer JS twin of AGENTS.md Bray-Curtis likeness (0..1000). */
export function likenessJS(a, b) {
  let num = 0;
  let den = 0;
  for (let i = 0; i < 8; i++) {
    const ai = clampByte(a[i]);
    const bi = clampByte(b[i]);
    num += ai >= bi ? ai - bi : bi - ai;
    den += ai + bi;
  }
  if (den === 0) return 1000;
  return 1000 - Math.floor((1000 * num) / den);
}

async function resolveWasmBytes(source) {
  if (source instanceof Uint8Array || source instanceof ArrayBuffer) {
    return source instanceof Uint8Array ? source : new Uint8Array(source);
  }
  const url = source ? new URL(source, import.meta.url) : new URL('./ptah_kernel.wasm', import.meta.url);
  if (url.protocol === 'file:' && typeof process !== 'undefined' && process.versions?.node) {
    const { readFileSync } = await import('node:fs');
    return readFileSync(url);
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`loadKernel: HTTP ${res.status} loading ${url}`);
  return new Uint8Array(await res.arrayBuffer());
}

export async function loadKernel(source) {
  const bytes = await resolveWasmBytes(source);
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const ex = instance.exports;

  const ptrA = ex.ptah_buf_a();
  const ptrB = ex.ptah_buf_b();

  function likeness(a, b) {
    return ex.ptah_likeness_16(
      a[0] | 0, a[1] | 0, a[2] | 0, a[3] | 0,
      a[4] | 0, a[5] | 0, a[6] | 0, a[7] | 0,
      b[0] | 0, b[1] | 0, b[2] | 0, b[3] | 0,
      b[4] | 0, b[5] | 0, b[6] | 0, b[7] | 0
    );
  }

  function likenessBuf(a, b) {
    const mem = new Uint8Array(ex.memory.buffer);
    for (let i = 0; i < 8; i++) {
      mem[ptrA + i] = clampByte(a[i]);
      mem[ptrB + i] = clampByte(b[i]);
    }
    return ex.ptah_likeness_buf();
  }

  function xorshift32(state) {
    return ex.ptah_xorshift32(state >>> 0) >>> 0;
  }

  function simReadFlat() {
    const ptr = ex.ptah_sim_flat();
    const view = new Int32Array(ex.memory.buffer, ptr, 88);
    const out = new Array(88);
    out[0] = view[0] >>> 0; // rng is unsigned 32-bit
    for (let i = 1; i < 88; i++) out[i] = view[i];
    return out;
  }

  function simInit(rng0) {
    ex.ptah_sim_init(rng0 >>> 0);
    return simReadFlat();
  }

  function simStep(word, trait, reading) {
    ex.ptah_sim_step(word | 0, trait | 0, reading | 0);
    return simReadFlat();
  }

  function simDone() {
    return ex.ptah_sim_done() !== 0;
  }

  return {
    version: ex.ptah_kernel_version() >>> 0,
    likeness,
    likenessBuf,
    xorshift32,
    simInit,
    simStep,
    simDone,
    simReadFlat,
    exports: ex,
  };
}
