// ue5_check.mjs: the battery's Unreal row. It does not build: a build takes five minutes and needs the engine. It checks that the module's
// kernel is this kernel, that it still compiles, and that the receipt of the real UnrealBuildTool run is for these same bytes.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
const at = (f) => new URL('../' + f, import.meta.url), fail = (m) => { console.log('UE5 FAIL ' + m); process.exit(1); };
let twin = '';
try { twin = execFileSync(process.execPath, [at('ue5/check_ue5_twin.mjs').pathname.replace(/^\/([A-Z]:)/i, '$1').replaceAll('%20', ' ')], { encoding: 'utf8' }).trim().split('\n').pop(); } catch (e) { fail('the twin: ' + String(e.stdout || e.message).trim().split('\n').pop()); }
const r = Object.fromEntries(fs.readFileSync(at('ue5/BUILD_RECEIPT_L3.txt'), 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const sha = crypto.createHash('sha256').update(fs.readFileSync(at('kernel/ptah_kernel.c'))).digest('hex');
if (r.rc !== '0' || r.result !== 'Succeeded') fail('the receipt is not for a build that succeeded');
if (!r.kernel.includes(sha)) fail('the receipt is for another kernel: build again');
console.log(`UE5 OK ${twin}; UnrealBuildTool ${r.engine} ${r.result} in ${Math.round(r.duration_s)} s at ${r.checked.slice(11, 16)}, from this same kernel (receipt read, not built again)`);
