/*
 * vm.c — a small Forth for THE WORD OF PTAH.
 *
 * Freestanding C, no libc. Build with zig cc --target wasm32-freestanding.
 * The likeness() function from AGENTS.md is written in Forth (likeness.fth)
 * and executed by this threaded-code VM inside Wasm.
 *
 * Exports:
 *   vm_init()                 reset dictionary, stacks, memory
 *   vm_src()                  pointer to the source buffer
 *   vm_src_cap()              bytes available in that buffer
 *   vm_eval()                 0 ok, -1 error (read vm_last_error)
 *   vm_call_likeness(a,b)     push a b, run LIKENESS, return result (-1 error)
 *   vm_mem()                  pointer to the 4096-cell data memory
 *   vm_mem_cells()            cells in that memory
 *   vm_last_error()           pointer to a NUL-terminated message
 *
 * This is a Forth in the NRAO sense: a dictionary, a data stack, a return
 * stack, colon definitions and DO/LOOP. It is not ANSI-complete; it is the
 * subset the likeness word needs, and nothing is hidden.
 */

#include <stdint.h>

#define MAX_WORDS   128
#define MAX_CODE    4096
#define MAX_NAME    32
#define MAX_TOKEN   96
#define DS_SIZE     256
#define CS_SIZE     256
#define LS_SIZE     64
#define MEM_CELLS   4096
#define SRC_CAP     16384
#define CTRL_SIZE   32

/* ---------------------------------------------------------------- strings */

static char errbuf[160];
static int errflag;

static void seterr(const char *msg) {
  int i = 0;
  if (errflag) return;
  while (msg[i] && i < (int)sizeof(errbuf) - 1) { errbuf[i] = msg[i]; i++; }
  errbuf[i] = 0;
  errflag = 1;
}

static int lower(int c) { return (c >= 'A' && c <= 'Z') ? c + 32 : c; }

static int tok_eq(const char *a, int alen, const char *b) {
  int i = 0;
  while (i < alen && b[i] && lower(a[i]) == lower(b[i])) i++;
  return i == alen && b[i] == 0;
}

/* ---------------------------------------------------------------- stacks */

static int32_t ds[DS_SIZE];
static int dsp;

static void push(int32_t v) {
  if (dsp >= DS_SIZE) { seterr("data stack overflow"); return; }
  ds[dsp++] = v;
}

static int32_t pop(void) {
  if (dsp <= 0) { seterr("data stack underflow"); return 0; }
  return ds[--dsp];
}

/* ---------------------------------------------------------------- memory */

static int32_t mem[MEM_CELLS];
static int heap_cell = 64;      /* 0..63 are left for the caller's vectors */
/* Addresses are BYTE offsets into mem[]; @ and ! divide by 4 after checks. */

/* ------------------------------------------------------------ dictionary */

enum { W_PRIM = 0, W_COLON = 1, W_VAR = 2 };

typedef struct {
  char name[MAX_NAME];
  int kind;
  int prim;
  int start;
  int len;
  int addr;
} Word;

static Word words[MAX_WORDS];
static int nwords;

static int find_word(const char *tok, int len) {
  for (int i = 0; i < nwords; i++) {
    int k = 0;
    while (k < len && words[i].name[k] && lower(tok[k]) == lower(words[i].name[k])) k++;
    if (k == len && words[i].name[k] == 0) return i;
  }
  return -1;
}

static int add_word(const char *tok, int len, int kind) {
  if (nwords >= MAX_WORDS) { seterr("dictionary full"); return -1; }
  if (len >= MAX_NAME) { seterr("word name too long"); return -1; }
  Word *w = &words[nwords];
  for (int i = 0; i < len; i++) w->name[i] = lower(tok[i]);
  w->name[len] = 0;
  w->kind = kind;
  w->prim = -1;
  w->start = -1;
  w->len = 0;
  w->addr = -1;
  return nwords++;
}

/* --------------------------------------------------------- threaded code */

enum {
  OP_LIT = 1, OP_CALL, OP_PRIM, OP_BRANCH, OP_ZBRANCH,
  OP_DO, OP_LOOP, OP_EXIT, OP_VAR
};

static int32_t code[MAX_CODE];
static int cp;

static void emit(int32_t v) {
  if (errflag) return;
  if (cp >= MAX_CODE) { seterr("code overflow"); return; }
  code[cp++] = v;
}

static void patch(int at, int32_t v) {
  if (at >= 0 && at < cp) code[at] = v;
}

/* --------------------------------------------------------- primitives */

typedef struct { int32_t idx; int32_t limit; } Loop;
static Loop loops[LS_SIZE];
static int loopsp;

enum {
  P_ADD = 1, P_SUB, P_MUL, P_DIV, P_MOD,
  P_DUP, P_DROP, P_SWAP, P_OVER, P_ROT,
  P_NEG, P_EQ, P_NE, P_LT, P_GT, P_LE, P_GE,
  P_ZEROEQ, P_ZEROLT,
  P_AND, P_OR, P_XOR, P_INV, P_LSHIFT, P_RSHIFT,
  P_FETCH, P_STORE, P_PLUSSTORE, P_CELLS, P_I
};

static int do_prim(int id) {
  int32_t a, b;
  int addr;
  switch (id) {
    case P_ADD: b = pop(); a = pop(); push((int32_t)((uint32_t)a + (uint32_t)b)); break;
    case P_SUB: b = pop(); a = pop(); push((int32_t)((uint32_t)a - (uint32_t)b)); break;
    case P_MUL: b = pop(); a = pop(); push((int32_t)((int64_t)a * (int64_t)b)); break;
    case P_DIV:
      b = pop(); a = pop();
      if (b == 0) { seterr("division by zero"); return 0; }
      push(a / b);
      break;
    case P_MOD:
      b = pop(); a = pop();
      if (b == 0) { seterr("division by zero"); return 0; }
      push(a % b);
      break;
    case P_DUP: a = pop(); push(a); push(a); break;
    case P_DROP: (void)pop(); break;
    case P_SWAP: b = pop(); a = pop(); push(b); push(a); break;
    case P_OVER: b = pop(); a = pop(); push(a); push(b); push(a); break;
    case P_ROT: b = pop(); a = pop(); { int32_t c = pop(); push(a); push(b); push(c); } break;
    case P_NEG: push(-pop()); break;
    case P_EQ: b = pop(); a = pop(); push(a == b ? -1 : 0); break;
    case P_NE: b = pop(); a = pop(); push(a != b ? -1 : 0); break;
    case P_LT: b = pop(); a = pop(); push(a < b ? -1 : 0); break;
    case P_GT: b = pop(); a = pop(); push(a > b ? -1 : 0); break;
    case P_LE: b = pop(); a = pop(); push(a <= b ? -1 : 0); break;
    case P_GE: b = pop(); a = pop(); push(a >= b ? -1 : 0); break;
    case P_ZEROEQ: push(pop() == 0 ? -1 : 0); break;
    case P_ZEROLT: push(pop() < 0 ? -1 : 0); break;
    case P_AND: b = pop(); a = pop(); push(a & b); break;
    case P_OR: b = pop(); a = pop(); push(a | b); break;
    case P_XOR: b = pop(); a = pop(); push(a ^ b); break;
    case P_INV: push(~pop()); break;
    case P_LSHIFT: b = pop(); a = pop(); push(b >= 0 && b < 32 ? (int32_t)((uint32_t)a << b) : 0); break;
    case P_RSHIFT: b = pop(); a = pop(); push(b >= 0 && b < 32 ? (int32_t)((uint32_t)a >> b) : 0); break;
    case P_FETCH:
      addr = pop();
      if (addr < 0 || (addr & 3) || (addr >> 2) >= MEM_CELLS) { seterr("@ address out of range"); return 0; }
      push(mem[addr >> 2]);
      break;
    case P_STORE:
      addr = pop(); b = pop();
      if (addr < 0 || (addr & 3) || (addr >> 2) >= MEM_CELLS) { seterr("! address out of range"); return 0; }
      mem[addr >> 2] = b;
      break;
    case P_PLUSSTORE:
      addr = pop(); b = pop();
      if (addr < 0 || (addr & 3) || (addr >> 2) >= MEM_CELLS) { seterr("+! address out of range"); return 0; }
      mem[addr >> 2] = (int32_t)((uint32_t)mem[addr >> 2] + (uint32_t)b);
      break;
    case P_CELLS: push(pop() * 4); break;
    case P_I:
      if (loopsp <= 0) { seterr("I outside a loop"); return 0; }
      push(loops[loopsp - 1].idx);
      break;
    default: seterr("unknown primitive"); return 0;
  }
  return errflag ? 0 : 1;
}

/* --------------------------------------------------------------- runtime */

typedef struct { int32_t ip; int loop_depth; } Call;

static Call calls[CS_SIZE];
static int callsp;

static int run_word(int wi) {
  if (wi < 0 || wi >= nwords || words[wi].kind == W_VAR) { seterr("bad call target"); return 0; }
  int ip = words[wi].start;
  callsp = 0;
  loopsp = 0;
  calls[callsp].ip = -1;
  calls[callsp].loop_depth = 0;
  callsp++;
  for (;;) {
    if (errflag) return 0;
    if (ip < 0 || ip >= cp) { seterr("instruction pointer out of range"); return 0; }
    int op = code[ip++];
    switch (op) {
      case OP_LIT: push(code[ip++]); break;
      case OP_CALL: {
        int callee = code[ip++];
        if (callee < 0 || callee >= nwords || words[callee].kind != W_COLON) { seterr("bad colon call"); return 0; }
        if (callsp >= CS_SIZE) { seterr("call stack overflow"); return 0; }
        calls[callsp].ip = ip;
        calls[callsp].loop_depth = loopsp;
        callsp++;
        ip = words[callee].start;
        break;
      }
      case OP_PRIM:
        if (!do_prim(code[ip++])) return 0;
        break;
      case OP_BRANCH:
        ip = code[ip];
        break;
      case OP_ZBRANCH:
        if (pop() == 0) ip = code[ip]; else ip++;
        break;
      case OP_DO: {
        int32_t start = pop();
        int32_t limit = pop();
        if (loopsp >= LS_SIZE) { seterr("loop stack overflow"); return 0; }
        loops[loopsp].idx = start;
        loops[loopsp].limit = limit;
        loopsp++;
        break;
      }
      case OP_LOOP: {
        if (loopsp <= 0) { seterr("LOOP without DO"); return 0; }
        loops[loopsp - 1].idx++;
        if (loops[loopsp - 1].idx < loops[loopsp - 1].limit) {
          ip = code[ip];
        } else {
          loopsp--;
          ip++;
        }
        break;
      }
      case OP_EXIT: {
        int prev = --callsp;
        loopsp = calls[prev].loop_depth;
        if (prev == 0) return 1;
        ip = calls[prev].ip;
        break;
      }
      case OP_VAR:
        push(code[ip++]);
        break;
      default:
        seterr("unknown opcode");
        return 0;
    }
  }
}

/* -------------------------------------------------------------- compiler */

enum { CT_IF = 1, CT_ELSE, CT_BEGIN, CT_WHILE, CT_DO };

typedef struct { int type; int pos; int pos2; } Ctrl;
static Ctrl ctrl[CTRL_SIZE];
static int csp_ctrl;
static int compiling;
static int cur_word;

static void ctrl_push(int type, int pos, int pos2) {
  if (csp_ctrl >= CTRL_SIZE) { seterr("control stack overflow"); return; }
  ctrl[csp_ctrl].type = type;
  ctrl[csp_ctrl].pos = pos;
  ctrl[csp_ctrl].pos2 = pos2;
  csp_ctrl++;
}

static int parse_num(const char *t, int len, int32_t *out) {
  int i = 0, neg = 0;
  int64_t v = 0;
  if (len <= 0) return 0;
  if (t[0] == '-') { neg = 1; i = 1; }
  if (i >= len) return 0;
  for (; i < len; i++) {
    if (t[i] < '0' || t[i] > '9') return 0;
    v = v * 10 + (t[i] - '0');
    if (v > 2147483647LL) return 0;
  }
  *out = neg ? -(int32_t)v : (int32_t)v;
  return 1;
}

/* ---------------------------------------------------------------- source */

static char src[SRC_CAP];
static const char *sp;

static int next_token(char *tok) {
  int n = 0;
  for (;;) {
    while (*sp && (*sp == ' ' || *sp == '\t' || *sp == '\r' || *sp == '\n')) sp++;
    if (*sp == '\\') { while (*sp && *sp != '\n') sp++; continue; }
    if (*sp == '(') { while (*sp && *sp != ')') sp++; if (*sp == ')') sp++; continue; }
    break;
  }
  if (!*sp) return 0;
  while (*sp && *sp != ' ' && *sp != '\t' && *sp != '\r' && *sp != '\n') {
    if (n < MAX_TOKEN - 1) tok[n++] = *sp;
    sp++;
  }
  tok[n] = 0;
  return n;
}

static void compile_token(const char *tok, int len) {
  int32_t num;
  if (tok_eq(tok, len, ";")) {
    if (csp_ctrl != 0) { seterr("unbalanced control structure in definition"); return; }
    emit(OP_EXIT);
    words[cur_word].len = cp - words[cur_word].start;
    compiling = 0;
    return;
  }
  if (tok_eq(tok, len, "if")) {
    emit(OP_ZBRANCH);
    int pos = cp;
    emit(0);
    ctrl_push(CT_IF, pos, -1);
    return;
  }
  if (tok_eq(tok, len, "else")) {
    if (csp_ctrl <= 0 || ctrl[csp_ctrl - 1].type != CT_IF) { seterr("ELSE without IF"); return; }
    int ifpos = ctrl[csp_ctrl - 1].pos;
    emit(OP_BRANCH);
    int pos = cp;
    emit(0);
    patch(ifpos, cp);
    ctrl[csp_ctrl - 1].type = CT_ELSE;
    ctrl[csp_ctrl - 1].pos = pos;
    return;
  }
  if (tok_eq(tok, len, "then")) {
    if (csp_ctrl <= 0) { seterr("THEN without IF/ELSE"); return; }
    Ctrl c = ctrl[--csp_ctrl];
    if (c.type != CT_IF && c.type != CT_ELSE) { seterr("THEN without IF/ELSE"); return; }
    patch(c.pos, cp);
    return;
  }
  if (tok_eq(tok, len, "begin")) {
    ctrl_push(CT_BEGIN, cp, -1);
    return;
  }
  if (tok_eq(tok, len, "until")) {
    if (csp_ctrl <= 0 || ctrl[csp_ctrl - 1].type != CT_BEGIN) { seterr("UNTIL without BEGIN"); return; }
    int begin = ctrl[--csp_ctrl].pos;
    emit(OP_ZBRANCH);
    emit(begin);
    return;
  }
  if (tok_eq(tok, len, "while")) {
    if (csp_ctrl <= 0 || ctrl[csp_ctrl - 1].type != CT_BEGIN) { seterr("WHILE without BEGIN"); return; }
    int begin = ctrl[--csp_ctrl].pos;
    emit(OP_ZBRANCH);
    int pos = cp;
    emit(0);
    ctrl_push(CT_WHILE, begin, pos);
    return;
  }
  if (tok_eq(tok, len, "repeat")) {
    if (csp_ctrl <= 0 || ctrl[csp_ctrl - 1].type != CT_WHILE) { seterr("REPEAT without WHILE"); return; }
    Ctrl c = ctrl[--csp_ctrl];
    emit(OP_BRANCH);
    emit(c.pos);
    patch(c.pos2, cp);
    return;
  }
  if (tok_eq(tok, len, "do")) {
    emit(OP_DO);
    ctrl_push(CT_DO, cp - 1, -1);
    return;
  }
  if (tok_eq(tok, len, "loop")) {
    if (csp_ctrl <= 0 || ctrl[csp_ctrl - 1].type != CT_DO) { seterr("LOOP without DO"); return; }
    int do_pos = ctrl[--csp_ctrl].pos;
    emit(OP_LOOP);
    emit(do_pos + 1);
    return;
  }
  if (tok_eq(tok, len, "exit")) { emit(OP_EXIT); return; }
  if (tok_eq(tok, len, "recurse")) { emit(OP_CALL); emit(cur_word); return; }
  if (parse_num(tok, len, &num)) { emit(OP_LIT); emit(num); return; }
  int wi = find_word(tok, len);
  if (wi < 0) { seterr("unknown word in definition"); return; }
  if (words[wi].kind == W_PRIM) { emit(OP_PRIM); emit(words[wi].prim); }
  else if (words[wi].kind == W_COLON) { emit(OP_CALL); emit(wi); }
  else { emit(OP_VAR); emit(words[wi].addr); }
}

static void interpret_token(const char *tok, int len) {
  int32_t num;
  if (tok_eq(tok, len, ":")) {
    char name[MAX_TOKEN];
    int nlen = next_token(name);
    if (!nlen) { seterr(": needs a name"); return; }
    int wi = add_word(name, nlen, W_COLON);
    if (wi < 0) return;
    words[wi].start = cp;
    cur_word = wi;
    compiling = 1;
    csp_ctrl = 0;
    return;
  }
  if (tok_eq(tok, len, "variable")) {
    char name[MAX_TOKEN];
    int nlen = next_token(name);
    if (!nlen) { seterr("VARIABLE needs a name"); return; }
    if (heap_cell >= MEM_CELLS) { seterr("memory full"); return; }
    int wi = add_word(name, nlen, W_VAR);
    if (wi < 0) return;
    words[wi].addr = heap_cell * 4;
    mem[heap_cell++] = 0;
    return;
  }
  if (parse_num(tok, len, &num)) { push(num); return; }
  int wi = find_word(tok, len);
  if (wi < 0) { seterr("unknown word"); return; }
  if (words[wi].kind == W_PRIM) { do_prim(words[wi].prim); return; }
  if (words[wi].kind == W_VAR) { push(words[wi].addr); return; }
  run_word(wi);
}

/* ------------------------------------------------------------ prim table */

static int strlen_local(const char *s) { int n = 0; while (s[n]) n++; return n; }

static void defprim(const char *name, int id) {
  int wi = add_word(name, strlen_local(name), W_PRIM);
  if (wi >= 0) words[wi].prim = id;
}

static void install_prims(void) {
  defprim("+", P_ADD); defprim("-", P_SUB); defprim("*", P_MUL);
  defprim("/", P_DIV); defprim("mod", P_MOD);
  defprim("dup", P_DUP); defprim("drop", P_DROP); defprim("swap", P_SWAP);
  defprim("over", P_OVER); defprim("rot", P_ROT); defprim("negate", P_NEG);
  defprim("=", P_EQ); defprim("<>", P_NE); defprim("<", P_LT);
  defprim(">", P_GT); defprim("<=", P_LE); defprim(">=", P_GE);
  defprim("0=", P_ZEROEQ); defprim("0<", P_ZEROLT);
  defprim("and", P_AND); defprim("or", P_OR); defprim("xor", P_XOR);
  defprim("invert", P_INV); defprim("lshift", P_LSHIFT); defprim("rshift", P_RSHIFT);
  defprim("@", P_FETCH); defprim("!", P_STORE); defprim("+!", P_PLUSSTORE);
  defprim("cells", P_CELLS); defprim("i", P_I);
}

/* --------------------------------------------------------------- exports */

__attribute__((export_name("vm_init")))
void vm_init(void) {
  nwords = 0;
  cp = 0;
  dsp = 0;
  heap_cell = 64;
  errbuf[0] = 0;
  errflag = 0;
  compiling = 0;
  csp_ctrl = 0;
  callsp = 0;
  loopsp = 0;
  for (int i = 0; i < MEM_CELLS; i++) mem[i] = 0;
  install_prims();
}

__attribute__((export_name("vm_src")))
int vm_src(void) { return (int)(uintptr_t)src; }

__attribute__((export_name("vm_src_cap")))
int vm_src_cap(void) { return SRC_CAP; }

__attribute__((export_name("vm_mem")))
int vm_mem(void) { return (int)(uintptr_t)mem; }

__attribute__((export_name("vm_mem_cells")))
int vm_mem_cells(void) { return MEM_CELLS; }

__attribute__((export_name("vm_last_error")))
int vm_last_error(void) { return (int)(uintptr_t)errbuf; }

__attribute__((export_name("vm_eval")))
int vm_eval(void) {
  char tok[MAX_TOKEN];
  int len;
  sp = src;
  errflag = 0;
  errbuf[0] = 0;
  while ((len = next_token(tok)) > 0) {
    if (errflag) return -1;
    if (compiling) compile_token(tok, len);
    else interpret_token(tok, len);
  }
  if (compiling) { seterr("unterminated definition"); return -1; }
  return errflag ? -1 : 0;
}

__attribute__((export_name("vm_call_likeness")))
int vm_call_likeness(int a, int b) {
  if (errflag) return -1;
  int wi = find_word("likeness", 8);
  if (wi < 0 || words[wi].kind != W_COLON) { seterr("likeness: undefined"); return -1; }
  dsp = 0;
  push(a);
  push(b);
  if (!run_word(wi)) return -1;
  if (dsp != 1) { seterr("likeness: stack not 1"); return -1; }
  return pop();
}
