#ifndef PTAH_KERNEL_H
#define PTAH_KERNEL_H

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/** Kernel contract version (50 = v0.50). */
uint32_t ptah_kernel_version(void);

/**
 * Integer Bray-Curtis likeness in permille (0..1000) for two 8-trait vectors
 * in [0, 255], matching AGENTS.md.
 */
int32_t ptah_likeness_u8(const uint8_t *a, const uint8_t *b);

/** Direct 16-argument scalar entry point (clamps inputs to 0..255). */
int32_t ptah_likeness_16(
    int32_t a0, int32_t a1, int32_t a2, int32_t a3,
    int32_t a4, int32_t a5, int32_t a6, int32_t a7,
    int32_t b0, int32_t b1, int32_t b2, int32_t b3,
    int32_t b4, int32_t b5, int32_t b6, int32_t b7);

/** Shared 8-byte scratch buffers for Wasm callers. */
uint8_t *ptah_buf_a(void);
uint8_t *ptah_buf_b(void);
int32_t ptah_likeness_buf(void);

/** Pure integer xorshift32 PRNG step (0 seed remapped to 0x50544148). */
uint32_t ptah_xorshift32(uint32_t state);

/**
 * Simulation kernel twin of swarm/staging/claude/sim/sim.js (408 parity cases).
 * Flat state layout: 88 int32s (slot 0 is rng as uint32 bit-pattern).
 */
#define PTAH_SIM_FLAT_LEN 88

void ptah_sim_init(uint32_t rng0);
void ptah_sim_step(int32_t word, int32_t trait, int32_t reading);
int32_t ptah_sim_done(void);
int32_t *ptah_sim_flat(void);

#ifdef __cplusplus
}
#endif

#endif /* PTAH_KERNEL_H */
