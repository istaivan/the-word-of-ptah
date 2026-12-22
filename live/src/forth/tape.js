/**
 * tape.mjs — the optional survey-tape panel for THE WORD OF PTAH.
 *
 * H1 item 13: "a small module that runs likeness.fth through forth.wasm and
 * returns the tape lines". Off by default in the glass; the primary places it.
 *
 * Browser-safe: no imports, no Node APIs. Pass the wasm bytes (or a URL) and
 * the likeness.fth text. The module evaluates the real Forth source in the VM
 * and asks the compiled word for the result. The tape lines are a readable
 * trace of that run, not a re-implementation.
 *
 *   const tape = await loadTape({ wasm: '/polyglot/forth.wasm', source: fthText });
 *   const run = tape.run([10,20,30,40,50,60,70,80], [12,7,0,31,5,9,2,18]);
 *   run.value   // 647, from the Forth word
 *   run.lines   // ['VISIT 1  CORE ...', 'FORTH ...', 'LIKENESS 647']
 */

const TRAITS = 8;
const ADDR_A = 0;
const ADDR_B = 128;

function toBytes(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  throw new TypeError('tape: wasm must be a Uint8Array, ArrayBuffer or URL string');
}

async function fetchBytes(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`tape: fetch ${url} -> ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

function errorAt(vm) {
  const ptr = vm.vm_last_error();
  const bytes = new Uint8Array(vm.memory.buffer, ptr, 160);
  let end = 0;
  while (end < bytes.length && bytes[end] !== 0) end++;
  return new TextDecoder().decode(bytes.subarray(0, end)) || '(no message)';
}

function checkVector(name, v) {
  if (!v || v.length !== TRAITS) throw new Error(`tape: ${name} must be ${TRAITS} numbers`);
  for (let i = 0; i < TRAITS; i++) {
    if (!Number.isInteger(v[i]) || v[i] < 0 || v[i] > 255) {
      throw new Error(`tape: ${name}[${i}] is ${v[i]}, expected 0..255`);
    }
  }
}

/**
 * @param {object} opts
 * @param {Uint8Array|ArrayBuffer|string} opts.wasm bytes or a URL
 * @param {string} opts.source likeness.fth text
 * @param {number} [opts.visit]
 */
export async function loadTape({ wasm, source, visit = 1 }) {
  const bytes = typeof wasm === 'string' ? await fetchBytes(wasm) : toBytes(wasm);
  if (typeof source !== 'string' || source.length === 0) throw new Error('tape: source text is required');
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const vm = instance.exports;

  vm.vm_init();
  const encoded = new TextEncoder().encode(source);
  if (encoded.length + 1 > vm.vm_src_cap()) throw new Error('tape: likeness.fth is larger than the VM buffer');
  new Uint8Array(vm.memory.buffer, vm.vm_src(), encoded.length).set(encoded);
  new Uint8Array(vm.memory.buffer, vm.vm_src() + encoded.length, 1)[0] = 0;
  if (vm.vm_eval() !== 0) throw new Error(`tape: vm_eval: ${errorAt(vm)}`);

  const cells = new Int32Array(vm.memory.buffer, vm.vm_mem(), vm.vm_mem_cells());
  const sourceLines = source.split('\n').filter((line) => line.trim().startsWith(':') || line.includes('do') || line.includes('loop')).slice(0, 4);

  function put(addr, vec) {
    for (let i = 0; i < TRAITS; i++) cells[(addr >> 2) + i] = vec[i];
  }

  function ask(core, outer) {
    put(ADDR_A, core);
    put(ADDR_B, outer);
    const value = vm.vm_call_likeness(ADDR_A, ADDR_B);
    if (value < 0) throw new Error(`tape: vm_call_likeness: ${errorAt(vm)}`);
    return value;
  }

  function run(core, outer) {
    checkVector('core', core);
    checkVector('outer', outer);
    const value = ask(core, outer);
    let num = 0;
    let den = 0;
    for (let i = 0; i < TRAITS; i++) {
      num += Math.abs(core[i] - outer[i]);
      den += core[i] + outer[i];
    }
    const lines = [
      `PTAH SURVEY TAPE   VISIT ${visit}`,
      `CORE   ${core.join(' ')}`,
      `OUTER  ${outer.join(' ')}`,
      ...sourceLines.map((line, i) => `FORTH ${String(i + 1).padStart(2, '0')}  ${line.trim()}`),
      `TAPE   NUM ${num}  DEN ${den}`,
      `LIKENESS ${value} / 1000`,
    ];
    return { value, num, den, lines };
  }

  return { run, likeness: ask, wasm: bytes, source };
}
