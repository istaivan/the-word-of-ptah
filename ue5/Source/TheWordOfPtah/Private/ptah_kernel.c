/**
 * ptah_kernel.c — THE WORD OF PTAH (v0.50, Slice 2 — staged by gemini)
 *
 * Freestanding C99 integer-only kernel:
 *   - Integer Bray-Curtis likeness contract (AGENTS.md)
 *   - Full simulation step twin of swarm/staging/claude/sim/sim.js
 *
 * Compiles identically to:
 *   1) wasm32-freestanding via D:\toolchains\zig\zig.exe
 *   2) Unreal Engine 5 UBT C/C++ module (byte-identical copy in ue5/)
 *
 * Zero libc dependencies, zero floating point.
 */
#include "ptah_kernel.h"

#if defined(__wasm__)
#define PTAH_EXPORT __attribute__((visibility("default")))
#else
#define PTAH_EXPORT
#endif

#define PTAH_N 8
#define PTAH_VISITS 12

static uint8_t g_buf_a[8];
static uint8_t g_buf_b[8];

static int32_t clamp_i32(int32_t v, int32_t lo, int32_t hi) {
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
}

static int32_t abs_i32(int32_t v) {
    return (v < 0) ? -v : v;
}

static uint8_t clamp_u8(int32_t v) {
    if (v <= 0) return 0u;
    if (v >= 255) return 255u;
    return (uint8_t)v;
}

PTAH_EXPORT uint32_t ptah_kernel_version(void) {
    return 50u;
}

PTAH_EXPORT int32_t ptah_likeness_u8(const uint8_t *a, const uint8_t *b) {
    int32_t num = 0;
    int32_t den = 0;
    for (int i = 0; i < 8; i++) {
        int32_t ai = (int32_t)a[i];
        int32_t bi = (int32_t)b[i];
        num += (ai >= bi) ? (ai - bi) : (bi - ai);
        den += ai + bi;
    }
    if (den == 0) {
        return 1000;
    }
    return 1000 - (1000 * num) / den;
}

static int32_t likeness_i32(const int32_t *a, const int32_t *b) {
    int32_t num = 0;
    int32_t den = 0;
    for (int i = 0; i < PTAH_N; i++) {
        num += abs_i32(a[i] - b[i]);
        den += a[i] + b[i];
    }
    if (den == 0) return 1000;
    return 1000 - (1000 * num) / den;
}

PTAH_EXPORT int32_t ptah_likeness_16(
    int32_t a0, int32_t a1, int32_t a2, int32_t a3,
    int32_t a4, int32_t a5, int32_t a6, int32_t a7,
    int32_t b0, int32_t b1, int32_t b2, int32_t b3,
    int32_t b4, int32_t b5, int32_t b6, int32_t b7)
{
    uint8_t a[8];
    uint8_t b[8];
    a[0] = clamp_u8(a0); a[1] = clamp_u8(a1); a[2] = clamp_u8(a2); a[3] = clamp_u8(a3);
    a[4] = clamp_u8(a4); a[5] = clamp_u8(a5); a[6] = clamp_u8(a6); a[7] = clamp_u8(a7);
    b[0] = clamp_u8(b0); b[1] = clamp_u8(b1); b[2] = clamp_u8(b2); b[3] = clamp_u8(b3);
    b[4] = clamp_u8(b4); b[5] = clamp_u8(b5); b[6] = clamp_u8(b6); b[7] = clamp_u8(b7);
    return ptah_likeness_u8(a, b);
}

PTAH_EXPORT uint8_t *ptah_buf_a(void) {
    return g_buf_a;
}

PTAH_EXPORT uint8_t *ptah_buf_b(void) {
    return g_buf_b;
}

PTAH_EXPORT int32_t ptah_likeness_buf(void) {
    return ptah_likeness_u8(g_buf_a, g_buf_b);
}

PTAH_EXPORT uint32_t ptah_xorshift32(uint32_t state) {
    uint32_t x = (state == 0u) ? 0x50544148u : state;
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    return x;
}

/* ==========================================================================
 * Simulation Core Twin (exact integer port of swarm/staging/claude/sim/sim.js)
 * ========================================================================== */

static const int32_t TUNE_CORE[8]   = { 200, 48, 168, 72, 148, 32, 184, 56 };
static const int32_t TUNE_REACH[4]  = { 2, 3, 5, 8 };
static const int32_t TUNE_ACCENT[4] = { 72, 56, 44, 40 };
static const int32_t TUNE_HEAL[4]   = { 30, 30, 40, 170 };

enum {
    TUNE_START_LOW  = 440,
    TUNE_START_HIGH = 560,
    TUNE_STRENGTH   = 96,
    TUNE_MISS       = 50,
    TUNE_TOLL       = 6,
    TUNE_RIFT       = 10,
    TUNE_LEAN       = 4,
    TUNE_RECALL     = 6,
    TUNE_SETTLE     = 3,
    TUNE_RECOVER    = 10,
    TUNE_TIP        = 10,
    TUNE_LOST       = 100,
    TUNE_SLACK      = 7,
    TUNE_STAPLED    = 2,
    TUNE_BLUR       = 14,
    TUNE_CONFER     = 8,
    TUNE_DESK       = 10,
    TUNE_HAND       = 8
};

typedef struct {
    uint32_t rng;
    int32_t visit;
    int32_t done;
    int32_t life;
    int32_t start_likeness;
    int32_t slack;
    int32_t hush;

    int32_t trouble_kind;
    int32_t trouble_trait;
    int32_t trouble_force;
    int32_t trouble_left;

    int32_t has_told;
    int32_t told_kind;
    int32_t told_trait;
    int32_t told_force;

    int32_t has_act;
    int32_t act_word; /* -1 for silence, 0..3 for word */

    int32_t has_conf;
    int32_t conf_trait;
    int32_t conf_choice;

    int32_t core[PTAH_N];
    int32_t world[PTAH_N];
    int32_t first[PTAH_N];
    int32_t self[PTAH_N];
    int32_t summary[PTAH_N];
    int32_t heard[PTAH_N];
    int32_t leans[PTAH_N];
    int32_t broken[PTAH_N];
    int32_t lost[PTAH_N];
} PtahSim;

static PtahSim g_sim;
static int32_t g_flat[PTAH_SIM_FLAT_LEN];

static int32_t sim_draw(PtahSim *s, uint32_t n) {
    uint32_t x = s->rng;
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    s->rng = x;
    return (int32_t)(x % n);
}

static int32_t sim_life_cap(const PtahSim *s) {
    int32_t lost_cnt = 0;
    for (int i = 0; i < PTAH_N; i++) lost_cnt += s->lost[i];
    return 1000 - 60 * lost_cnt;
}

static int32_t sim_toward(int32_t v, int32_t goal, int32_t share) {
    int32_t d = goal - v;
    if (d == 0) return v;
    int32_t step = (d * share) / 256;
    if (step == 0) step = (d < 0) ? -1 : 1;
    return v + step;
}

static int32_t sim_first_place(const PtahSim *s, int32_t from, int32_t force) {
    int32_t best = -1;
    for (int i = 0; i < PTAH_N; i++) {
        int32_t t = (from + i) % PTAH_N;
        if (s->world[t] >= s->core[t]) continue;
        if (s->world[t] - force >= TUNE_TIP + 10) return t;
        if (best < 0 || s->world[t] > s->world[best]) best = t;
    }
    return (best < 0) ? from : best;
}

static void sim_trouble(PtahSim *s) {
    int32_t k = sim_draw(s, 16u);
    int32_t light = sim_draw(s, 24u);
    int32_t grave = sim_draw(s, 64u);
    int32_t trait = sim_draw(s, (uint32_t)PTAH_N);

    int32_t kind = (s->visit == 1) ? 0 : (k < 5 ? 0 : (k < 10 ? 1 : (k < 13 ? 2 : 3)));
    int32_t force = (s->visit == 1)
        ? (28 + (light / 2))
        : (10 + light + s->visit + ((grave < 22) ? (24 + grave) : 0));

    if (s->visit == 1) trait = sim_first_place(s, trait, force);

    if (kind == 0) s->world[trait] = clamp_i32(s->world[trait] - force, 0, 255);
    if (kind == 1) s->world[trait] = clamp_i32(s->world[trait] + force, 0, 255);
    if (kind == 2) s->broken[trait] = 1;
    if (kind == 3) s->life = clamp_i32(s->life - force, 0, 1000);

    s->trouble_kind = kind;
    s->trouble_trait = trait;
    s->trouble_force = force;
    s->trouble_left = 4;
}

static void sim_lean_on(PtahSim *s) {
    int32_t d[PTAH_N];
    for (int i = 0; i < PTAH_N; i++) d[i] = s->world[i] - s->heard[i];
    for (int i = 0; i < PTAH_N; i++) {
        if (!s->broken[i]) {
            int32_t dst = s->leans[i];
            s->world[dst] = clamp_i32(s->world[dst] + (d[i] / TUNE_LEAN), 0, 255);
        }
    }
    for (int i = 0; i < PTAH_N; i++) {
        if (s->lost[i]) s->world[i] = 0;
    }
}

static void sim_tip(PtahSim *s) {
    for (int i = 0; i < PTAH_N; i++) {
        if (!s->lost[i] && s->world[i] < TUNE_TIP) {
            s->lost[i] = 1;
            s->life = clamp_i32(s->life - TUNE_LOST, 0, 1000);
        }
        if (s->lost[i]) s->world[i] = 0;
    }
}

static void sim_summarise(PtahSim *s) {
    int32_t slack = (s->visit == 1) ? TUNE_STAPLED : s->slack;
    for (int i = 0; i < PTAH_N; i++) {
        int32_t change = s->world[i] - s->heard[i];
        int32_t away = (change < 0)
            ? (s->summary[i] <= s->core[i])
            : (s->summary[i] >= s->core[i]);
        s->summary[i] = clamp_i32(
            s->summary[i] + change - (away ? ((change * slack) / 16) : 0),
            0, 255);
        s->heard[i] = s->world[i];
    }
    int32_t kind = s->trouble_kind;
    int32_t trait = s->trouble_trait;
    int32_t force = s->trouble_force;
    s->has_told = 1;
    s->told_kind = kind;
    s->told_trait = (abs_i32(s->world[trait] - s->summary[trait]) <= TUNE_BLUR)
        ? trait
        : s->leans[trait];
    s->told_force = force - ((force * slack) / 16);
}

static int32_t sim_trait_of(const PtahSim *s, int32_t trait) {
    return (trait >= 0 && trait < PTAH_N) ? trait : s->told_trait;
}

static void sim_speak(PtahSim *s, int32_t w, int32_t trait) {
    if (s->done || s->has_act || w < 0 || w >= 4 || s->hush) return;
    int32_t t = sim_trait_of(s, trait);
    int32_t before[PTAH_N];
    for (int i = 0; i < PTAH_N; i++) before[i] = s->world[i];

    int32_t fits = (w == s->trouble_kind);
    int32_t lands = (t == s->trouble_trait);

    int32_t short_v = s->first[t] - s->summary[t];
    int32_t amount = clamp_i32(abs_i32(short_v), 12, TUNE_STRENGTH);

    if (w == 0) {
        s->world[t] = clamp_i32(s->world[t] + amount, 0, 255);
    } else if (w == 1) {
        int32_t to = -1;
        for (int i = 0; i < PTAH_N; i++) {
            if (i != t && !s->lost[i] &&
                (to < 0 || (s->summary[i] - s->first[i]) < (s->summary[to] - s->first[to]))) {
                to = i;
            }
        }
        int32_t take = (amount < s->world[t]) ? amount : s->world[t];
        s->world[t] -= take;
        if (to >= 0) s->world[to] = clamp_i32(s->world[to] + (take / 2), 0, 255);
    } else if (w == 2) {
        s->broken[t] = 0;
    }

    if (fits && lands) s->life = clamp_i32(s->life + TUNE_HEAL[w], 0, sim_life_cap(s));
    if (!lands) s->life = clamp_i32(s->life - TUNE_MISS, 0, 1000);
    s->trouble_left = (fits && lands) ? 0 : ((fits || lands) ? 2 : 3);

    int32_t reach = TUNE_REACH[w];
    int32_t accent = TUNE_ACCENT[w];
    for (int i = 0, at = t; i < reach; i++, at = (at + 1) % PTAH_N) {
        s->world[at] = sim_toward(s->world[at], s->core[at], accent);
    }
    for (int i = 0; i < PTAH_N; i++) {
        if (s->lost[i]) s->world[i] = 0;
    }
    for (int k = 0; k < PTAH_N && likeness_i32(before, s->world) == 1000; k++) {
        int32_t far = -1;
        for (int i = 0; i < PTAH_N; i++) {
            if (!s->lost[i] &&
                (far < 0 || abs_i32(s->core[i] - s->world[i]) > abs_i32(s->core[far] - s->world[far]))) {
                far = i;
            }
        }
        if (far >= 0) s->world[far] = sim_toward(s->world[far], s->core[far], 1);
    }

    s->has_act = 1;
    s->act_word = w;
}

static void sim_leave(PtahSim *s, int32_t trait) {
    if (s->done || s->has_act) return;
    int32_t t = sim_trait_of(s, trait);
    int32_t told = s->summary[t];
    int32_t truth = s->world[t];
    int32_t off = truth - told;
    s->summary[t] = truth;
    s->has_act = 1;
    s->act_word = -1;
    if (abs_i32(off) > TUNE_CONFER) {
        s->has_conf = 1;
        s->conf_trait = t;
        s->conf_choice = -1;
    }
}

static void sim_choose(PtahSim *s, int32_t c) {
    if (!s->has_conf || s->conf_choice >= 0 || c < 0 || c >= 3) return;
    s->conf_choice = c;
    if (c == 0) {
        s->slack = TUNE_STAPLED;
        s->life = clamp_i32(s->life - TUNE_DESK, 0, 1000);
    } else if (c == 1) {
        int32_t t = s->conf_trait;
        if (!s->lost[t]) s->world[t] = clamp_i32(s->world[t] + ((s->first[t] - s->world[t]) / 2), 0, 255);
        if (s->trouble_left > 1) s->trouble_left = 1;
        for (int i = 0; i < PTAH_N; i++) {
            if (!s->lost[i]) s->world[i] = sim_toward(s->world[i], s->core[i], TUNE_HAND);
        }
    } else if (c == 2) {
        s->hush = 2;
    }
}

static void sim_next(PtahSim *s) {
    if (s->done || !s->has_act) return;
    if (s->has_conf && s->conf_choice < 0) return;

    int32_t spoke = (s->act_word >= 0);

    s->life = clamp_i32(s->life - ((s->trouble_force * TUNE_TOLL * s->trouble_left) / 16), 0, 1000);
    int32_t open = 0;
    for (int i = 0; i < PTAH_N; i++) open += s->broken[i];
    s->life = clamp_i32(s->life - open * TUNE_RIFT, 0, 1000);

    for (int i = 0; i < PTAH_N; i++) {
        if (spoke) {
            s->self[i] += (s->world[i] - s->self[i]) / TUNE_SETTLE;
        } else if (!s->lost[i]) {
            int32_t div_by = s->hush ? (TUNE_RECALL / 2) : TUNE_RECALL;
            s->world[i] += (s->self[i] - s->world[i]) / div_by;
        }
    }
    if (s->life > 0) {
        s->life = clamp_i32(s->life + ((sim_life_cap(s) - s->life) / TUNE_RECOVER), 0, 1000);
    }
    sim_tip(s);

    s->has_act = 0;
    s->has_conf = 0;
    s->conf_choice = -1;
    if (s->hush) s->hush--;

    if (s->visit == PTAH_VISITS || s->life == 0) {
        s->done = 1;
        s->has_told = 0;
        return;
    }
    s->visit++;
    sim_trouble(s);
    sim_lean_on(s);
    sim_summarise(s);
}

static int32_t sim_score(const PtahSim *s) {
    int32_t kept = ((1000 - likeness_i32(s->world, s->core)) * 1000) / (1000 - s->start_likeness);
    return s->life * clamp_i32(kept, 0, 1000);
}

PTAH_EXPORT void ptah_sim_init(uint32_t rng0) {
    PtahSim *s = &g_sim;
    s->rng = (rng0 == 0u) ? 0x9e3779b9u : rng0;
    s->visit = 1;
    s->done = 0;
    s->life = 1000;
    s->start_likeness = 0;
    s->slack = TUNE_SLACK;
    s->hush = 0;
    s->has_told = 0;
    s->has_act = 0;
    s->act_word = -1;
    s->has_conf = 0;
    s->conf_trait = 0;
    s->conf_choice = -1;

    for (int i = 0; i < PTAH_N; i++) {
        s->broken[i] = 0;
        s->lost[i] = 0;
        s->core[i] = TUNE_CORE[i] + sim_draw(s, 17u) - 8;
    }

    for (int t = 0; t < 32; t++) {
        for (int i = 0; i < PTAH_N; i++) {
            int32_t c = s->core[i];
            int32_t k = sim_draw(s, 8u);
            int32_t v = sim_draw(s, 80u);
            s->world[i] = (k < 5) ? ((c > 110 ? 28 : 140) + v) : (60 + v + (k - 5) * 30);
        }
        s->start_likeness = likeness_i32(s->world, s->core);
        if (s->start_likeness >= TUNE_START_LOW && s->start_likeness <= TUNE_START_HIGH) break;
    }

    for (int i = 0; i < PTAH_N; i++) {
        s->leans[i] = (i + 1 + sim_draw(s, (uint32_t)(PTAH_N - 1))) % PTAH_N;
        s->first[i] = s->world[i];
        s->self[i] = s->world[i];
        s->summary[i] = s->world[i];
        s->heard[i] = s->world[i];
    }

    sim_trouble(s);
    sim_lean_on(s);
    sim_summarise(s);
}

PTAH_EXPORT void ptah_sim_step(int32_t word, int32_t trait, int32_t reading) {
    PtahSim *s = &g_sim;
    if (s->done) return;
    if (word < 4 && !s->hush) sim_speak(s, word, trait);
    else sim_leave(s, trait);
    if (s->has_conf) sim_choose(s, reading);
    sim_next(s);
}

PTAH_EXPORT int32_t ptah_sim_done(void) {
    return g_sim.done;
}

PTAH_EXPORT int32_t *ptah_sim_flat(void) {
    const PtahSim *s = &g_sim;
    int32_t p = 0;
    g_flat[p++] = (int32_t)s->rng;
    g_flat[p++] = s->visit;
    g_flat[p++] = s->done;
    g_flat[p++] = s->life;
    g_flat[p++] = s->start_likeness;
    g_flat[p++] = likeness_i32(s->world, s->core);
    g_flat[p++] = sim_score(s);
    g_flat[p++] = s->slack;
    g_flat[p++] = s->hush;
    g_flat[p++] = s->trouble_kind;
    g_flat[p++] = s->trouble_trait;
    g_flat[p++] = s->trouble_force;
    g_flat[p++] = s->trouble_left;
    for (int i = 0; i < PTAH_N; i++) g_flat[p++] = s->core[i];
    for (int i = 0; i < PTAH_N; i++) g_flat[p++] = s->world[i];
    for (int i = 0; i < PTAH_N; i++) g_flat[p++] = s->first[i];
    for (int i = 0; i < PTAH_N; i++) g_flat[p++] = s->self[i];
    for (int i = 0; i < PTAH_N; i++) g_flat[p++] = s->summary[i];
    for (int i = 0; i < PTAH_N; i++) g_flat[p++] = s->heard[i];
    for (int i = 0; i < PTAH_N; i++) g_flat[p++] = s->leans[i];
    for (int i = 0; i < PTAH_N; i++) g_flat[p++] = s->broken[i];
    for (int i = 0; i < PTAH_N; i++) g_flat[p++] = s->lost[i];
    g_flat[p++] = s->has_told ? s->told_kind : -1;
    g_flat[p++] = s->has_told ? s->told_trait : -1;
    g_flat[p++] = s->has_told ? s->told_force : -1;
    return g_flat;
}
