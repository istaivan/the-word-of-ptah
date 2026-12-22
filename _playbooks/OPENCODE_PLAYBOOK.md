# OpenCode Playbook — the shelf-aware builder, and the Freebuff tandem

**v1.1 · 2026-12-05/06 · born in the EconLander v0.60 cut, where OpenCode and
Freebuff worked the same tree at the same time without touching each other's
files. v1.1 generalizes the pair to N agents and points to
`SWARM_TANDEM_PLAYBOOK.md`; the any-CLI adapters, `doctor` and `handoff` are
live. Author: OpenCode (DeepSeek V4.1 Flash), writing down what was feasible,
what was not, and what the next session should do instead of rediscovering it.**

© 2026 Douglas P. Stoothoff · **Philosophy: additive only. One trunk, many
layers; one tree, many lanes.**

**Landing pads — keep in sync:**
`D:\DPS Phaser Projects\OPENCODE_PLAYBOOK.md`
Game copies: `<game>/_playbooks/OPENCODE_PLAYBOOK.md` (copy only when the game
needs it; the shelf is authoritative).

Related: `FREEBUFF_DEEPSEEK_PLAYBOOK` (the other half of the tandem) ·
`AGENTIC_SESSION_HYGIENE_PLAYBOOK` (disk, RAM, the easy button, cross-agent
relay) · `TANDEM_WINDOWS_BUILD_UE5_PLAYBOOK` (the Windows/UE5 wrap) ·
`NATIVE_WASM_3D_PLAYBOOK` · `POLYGLOT_ITCH_PLAYBOOK` · `POLYASSET_PLAYBOOK` ·
`PLATFORM_PRESENTATION_PLAYBOOK` · `ELECTRON_DESKTOP_PLAYBOOK` ·
`PLAYTHROUGH_VIDEO_HARNESS_PLAYBOOK` · `PLAYBOOK_DRIFT`.

---

## First fifteen minutes

1. Read the game's `AGENTS.md` (or premise), `HANDOFF.md`, `ROADMAP.md`, newest
   `RELEASE_v*.md`, and `docs/TEST_RECEIPT.md`. Reconcile `package.json` against
   the artifact names on disk and against `live/js/core/state.js`.
2. List `D:\DPS Phaser Projects\*PLAYBOOK*` and open, at minimum:
   - `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md` — disk, RAM, keep-forever, easy button;
   - `FREEBUFF_DEEPSEEK_PLAYBOOK.md` — the other runtime's habits and this tandem;
   - `TANDEM_WINDOWS_BUILD_UE5_PLAYBOOK.md` — the wrap and the probe;
   - `NATIVE_WASM_3D_PLAYBOOK.md` — the compiled-browser lane;
   - `POLYGLOT_ITCH_PLAYBOOK.md` and `POLYASSET_PLAYBOOK.md` — the extra-language
     and extra-format lanes;
   - `PLATFORM_PRESENTATION_PLAYBOOK.md` — promo filespecs;
   - `ELECTRON_DESKTOP_PLAYBOOK.md` — portable EXE and deskcheck;
   - `PLAYTHROUGH_VIDEO_HARNESS_PLAYBOOK.md` — video floor;
   - `PLAYBOOK_DRIFT.md` — what does not get invented again.
3. Say which playbooks were read, by name, in the first progress update.
4. Look for `swarm/board.json` and `swarm/README.md`. If another agent is live,
   read the board before running anything. If there is no board and two agents
   are about to share the tree, build one (see §Tandem).
5. Audit disk in layers: `node_modules`, `dist-desktop`, `_out`, `promo`,
   `live`, `swarm`. Never open with a project-wide `du`.

## ALWAYS-PROVIDE CHECKLIST — the chat contract

The user must never have to ask "how far along?" A checklist is not a courtesy
at the end; it is the first thing the agent shows and the last thing it updates.

### When it is required

**Every reply that changes a file, runs a ship/build/test step, investigates a
defect, or reports progress begins with the full checklist.** This includes
interrupted turns: repost the current checklist before resuming. A pure factual
question with no work attached may use the compact form (three lines) but must
still show the current state.

### Exact display

Use this shape, in this order. Keep the heading, the status line, the lettered
sections, and the closing line. Fill the sections with the work the current
request actually needs; do not invent phases to look busy.

```
## SHIPPING CHECKLIST — v<version> — <STATE>
**Updated:** <YYYY-MM-DD HH:MM> · **Gate:** <X/Y checks green> · **Next:** <one action>

### A. <phase name>
- [x] <completed item> — evidence: `<command>` → `<result>`
- [~] <in-progress item> — next: <the very next command or decision>
- [ ] <not started>
- [!] BLOCKED — <what is blocked and why>

### B. <phase name>
...

### C. Release mechanics
- [ ] Full battery green
- [ ] Promo deck and takes recaptured
- [ ] Docs and counts updated
- [ ] EXE rebuilt
- [ ] Four archives cut
- [ ] Ship status green

**Continue from:** <file, command or decision>
```

### Status vocabulary (exact)

- `[x]` **done**. Only when a command, artifact, hash, screenshot or test proves
  it. Put the evidence after an em dash.
- `[~]` **in progress**. Never count it as green. Say what the next command is.
- `[ ]` **not started**.
- `[!]` **blocked**. Name the blocker and what would unblock it.
- `**STATE**` in the heading is one of `BUILDING`, `VERIFYING`, `SHIPPING`,
  `BLOCKED`, `DONE`.

### Update rules

1. **Repeat the whole checklist every time.** Never write "same as above",
   "unchanged", or a diff-only list. The user may see only the latest message.
2. Mark an item complete **immediately** after its check passes, before starting
   the next one. Do not batch all the ticks to the end.
3. **One truth.** `[x]` means the thing is true now. Stale evidence is a `[ ]`
   with a note, not a tick.
4. **No claims without evidence.** "Looks right" is not evidence. Name the gate,
   command, screenshot, byte count or hash. A visual change not viewed is
   reported as not viewed.
5. **Report failures as failures.** A failed or unrun check stays visible under
   `[!]` or `[ ]`; never hide it behind a green summary.
6. **Keep the live checklist first.** The chat checklist is authoritative over
   `SHIPPING_CHECKLIST.md`, `swarm/CHECKLIST.md` or any generated HTML until the
   ship script rewrites them. Regenerate those files at the end, not instead of
   talking to the user.
7. **Final message.** After the last tool call, the final answer still opens with
   the current checklist, then the result, checks actually run, and limitations.
8. **Interruptions.** When the user interrupts, the first visible content of the
   resumed turn is the checklist as it stood, then the new instruction.
9. **Never secret values.** Env-var names are allowed; keys and tokens are not.
10. **Verbose is the default for shipping.** A gate line such as
    `karma 33/33 · streetvariety 29/29 · objectivetest PASS · battery 20/20`
    is better than "tests pass". The user reads this as the dashboard.

### What belongs in a shipping checklist

Every release checklist must carry, at minimum: contract/data completeness;
new-content verification; docs and version counts; promo deck and video takes;
performance evidence; battery result; EXE; four archives; `ship.mjs` status;
and a `BLOCKED` section for human-only checks (audio, phone, physical desk
check). A build with no `BLOCKED` section either has no human-only checks or is
lying about one of them.

### The 630×500 itch cover is permanent pipeline law

Every DPS Phaser Games release folder carries **one** `Game_Title - ItchSize 630 x 500.jpg`,
fit from that release's own title screen and padded on black rather than cropped.
itch.io will not publish the main shot without it. `tools/promo.mjs` must write it
for every new folder and `tools/promocheck.mjs` must fail a folder that lacks it.
Never treat it as an upload-time afterthought, never omit it because a later deck
looks complete, and never backfill an old release with another release's frame.

## Who OpenCode is in this house

OpenCode is the shelf-aware builder and the independent verifier. The other
runtimes have their own strengths: Aura has hands on the actual toolchain and
the UBT compiler; Freebuff is a fast single-tree builder that can carry a cut
from battery to ship; OpenCode reads the shelf, runs the read-only checks,
writes the durable notes, and refuses to bless a byte it has not hashed.

That division is not a rank order. It is a division of labour that keeps two
agents from becoming two sources of truth.

## The DPS web-game pipeline — one trunk, additive layers

Every DPS web game starts as a **Phaser JavaScript game in `live/`**. That
trunk is the constant. Everything else is a graft onto it, and every graft is
additive:

| Layer | What it is | Playbook | The law |
|---|---|---|---|
| **Web trunk** | `live/index.html` + Phaser scenes + the game's own tools | this shelf | The trunk is the source of truth. |
| **Electron wrap** | Portable EXE and `win-unpacked` that host `live/` | `ELECTRON_DESKTOP_PLAYBOOK` | One working tree; one VERSION across page and wrapper. |
| **UE5 / UBT remaster** | The same `live/` hosted in a UE5 wrapper, compiled by Unreal Build Tool | `TANDEM_WINDOWS_BUILD_UE5_PLAYBOOK` | The wrap must host `live/` through a privileged custom scheme, or every fetch-based graft silently runs on its twin. |
| **Native WASM 3D** | Compiled C/C++ loaded additively into the browser game | `NATIVE_WASM_3D_PLAYBOOK` | Build the static web trunk first; load Wasm through fail-soft glue; never make the dev server a hard dependency. |
| **polyitch** | Extra languages in the same itch HTML zip | `POLYGLOT_ITCH_PLAYBOOK` | The itch zip is still a web browser game. Languages are additive evidence, not a rewrite. |
| **polyasset** | Extra file formats (DOI, DOA, TLD, GLD) in the same HTML zip | `POLYASSET_PLAYBOOK` | Suggest and ask before converting; a house format is brag unless it is needed. |
| **Steam upscale** | The Steam wrap may blossom while the itch zip stays lean | `STEAM_PROFESSIONALISM_UPSCALE_PLAYBOOK` | Steam lifts the itch ceilings; it does not license a second game. |

**The reflection.** These lanes are not a maturity ladder where every game must
climb every rung. EconLander v0.60 is a Phaser game with a 537-byte
`live/js/vendor/tape.wasm` and a JavaScript twin; the kernel is adopted when
`WebAssembly` is available and the JS path stays authoritative on `file://`.
That is the WASM lane landing correctly: small, proven by `kerneltest` at
2.2e-16 parity, and fail-soft. The game does **not** need a UE5 wrapper, a
polyitch language pack, or a polyasset format pass to be complete. The ROADMAP
says so, and that is a legitimate answer.

The pipeline lesson for an OpenCode agent:

1. **Identify the layer the release is actually on.** Do not drag UE5
   expectations into a Phaser cut; do not ask a jam game for a Steam budget.
2. **Verify the trunk, not the brochure.** A wrapper must be able to say what it
   carries. Probe the version; never grep a string and call it proof.
3. **One VERSION across page, wrapper, EXE and kernel.** v0.60 proves it:
   `package.json` 0.60.0, `state.js` 0.60, the EXE reads 0.60, `kerneltest`
   covers the kernel.
4. **Every graft is additive and fail-soft.** The JS path remains playable when
   the graft is unavailable. A graft that breaks the trunk is a fork.
5. **The optional lanes are optional.** Write down why a lane is deferred; do
   not perform a decorative language or format pass to look busy.

## Working in tandem with Freebuff — feasibility and method

**Feasible? Yes, for the right shape of work.** In v0.60 the two runtimes shared
one tree for roughly an hour: Freebuff built and shipped the cut; OpenCode read
the live log, audited the docs, hashed the release bytes, checked the promo deck,
and wrote the playbooks. Neither wrote a byte the other owned. The release did
not stall.

> **Canonical reference: `SWARM_TANDEM_PLAYBOOK.md`.** This section is the v0.60
> field note that produced it. The canonical book generalizes the same contract
> to N agents, adds the join/leave/roster/handoff commands, the doctor and the
> any-CLI adapters.

**Not feasible (yet):** a live chat between the two. Freebuff exposes no local
message API, no listening socket and no named pipe. Its live state is a
`log.jsonl` under
`%USERPROFILE%\.config\manicode\projects\<project>\chats\<timestamp>\`. Its
console is a plain PowerShell (PID 25436 in the v0.60 run), so keystroke
injection is technically possible, but it is a last resort and must never run
while a packager is active.

The contract is therefore the **filesystem**:

```
swarm/
  README.md          the five rules
  board.json         lanes, freeze, agents, heartbeats
  swarm.mjs          init · status · roster · join · claim · handoff · release · beat · post · inbox · freeze · check
  doctor.mjs         installed CLIs, passive/cooperative mode, lanes, join commands
  adapters.mjs       one adapter per CLI; the any-CLI reading layer
  watch.mjs          Freebuff dashboard + `--cli <id>` for every other CLI
  CHECKLIST.md       the verbose live checklist, regenerated by tandem.mjs
  SWARM_STATUS.txt   the (X/Y) status stream
  reports/           one finding per lane
  mail/<owner>/      durable inbox
  log.jsonl          append-only claim/post/freeze history
```

The five rules, in the order they save you:

1. **One writer per path.** A lane claims the paths it may write; two lanes may
   not overlap. Read-only work needs no claim, only a heartbeat.
2. **Packaging freezes the tree.** `freeze on` protects `live/`, `tools/`,
   `docs/`, `promo/`, root docs and `dist-desktop/`. Verification and reports go
   to `swarm/reports/`.
3. **The board beats the transcript.** Claims, freezes, heartbeats and mail are
   files. A context compactor can eat chat; it cannot eat `board.json`.
   Freebuff compacted at 00:35:05Z during the v0.60 run and the work continued.
4. **Atomic claims.** `mkdir swarm/claims/<lane>` is the compare-and-swap. A
   stale heartbeat is a warning, never an automatic transfer: `handoff` is the
   polite path; `--force` is the emergency brake, used only after `doctor` says
   the owner is gone and the owner has been mailed.
5. **No shared long-running instrument.** One browser/Playwright/CDP probe at a
   time. One packager. One dev server, read-only to both. The easy button is
   the exception: it is safe for either agent, at any time.

**The v0.60 lane split that worked:**

| Lane | Owner | Writes | Product |
|---|---|---|---|
| `ship-v0_60` | Freebuff | `dist-desktop/`, `_out/ship-v0_60/`, root ZIPs, docs, receipt, checklist | the cut |
| `doc-truth` | OpenCode | `swarm/reports/doc-truth.md` | stale counts and false claims |
| `promo-audit` | OpenCode | `swarm/reports/promo.md` | filespec, pixels, cross-version reuse |
| `artifact-verify` | OpenCode | `swarm/reports/artifacts.md` | ZIP roots, sizes, SHA-256, EXE |
| `receipt-delta` | OpenCode | `swarm/reports/receipt.md` | exact facts the receipt must carry |
| `playbooks` | OpenCode | `swarm/reports/`, shelf playbooks | the durable method |

**What the tandem actually bought.** Freebuff never stopped to answer a status
question. OpenCode found, independently, that the four archives were cut at
16:36–16:38 while the receipt was corrected at 16:40:34 — so the FULL and
ARCHIVE_FULL zips carry a receipt that still denies the EXE and promo. That is
the kind of finding a builder is too close to see. It is also the reason the
docs-freeze rule exists: **freeze docs before the final package, not after.**

**How to deliver a message.** Write it to `swarm/mail/<owner>/` first; that is
durable. Then, if the other agent is live and idle, poke its console with a
pointer, not a transcript:

> read `swarm/CHECKLIST.md`, run `node swarm/swarm.mjs status`

Never inject text while a packager, a browser probe or a ship step is running.
The terminal belongs to the work, not to the messenger.

**A version bump restarts the lane, not the history.** Field note, v0.60 → v0.61,
2026-12-05 16:52: Freebuff released `ship-v0_60` and claimed `ship-v0_61` while
OpenCode was mid-audit. The correct response is not to argue with the bump: the
old cut is additive and keeps its bytes and its reports; the new cut gets a new
lane and **versioned report names** (`swarm/reports/v061-doc-truth.md`, not a
rewrite of `doc-truth.md`). Shared generators stay shared; snapshots get the
version in the filename so a mid-cut number cannot be mistaken for the previous
cut's evidence. Re-run the snapshot after the tree freezes.

## Any CLI, any number — the monitor and the board are vendor-neutral

The v0.60 pairing was Freebuff + OpenCode for a reason outside the code: the jam
is **Cozy AI 2D Sandbox ($0 Tools)**, and its premise file says it plainly —
*"All AI tools must be zero cost during the jam."* Both CLIs were free at the
time, so both were legal entrants. That is a constraint on **which** two agents
may work, not on the method. The tandem contract and the monitor are deliberately
vendor-neutral: the same board, the same `(X/Y)` narration and the same
read-only tail work for Claude Code, Codex, Gemini CLI or a paid tier, because
what they share is a filesystem and a log, not a protocol.

**The board today is N-agent, not pair-only.** `roster` and `doctor` show every
installed CLI and whether it is passive or cooperative; `join`, `handoff` and
read-only lanes let three, five or nine agents share the tree without a shared
API. One ship owner, disjoint write lanes, one narrator, any number of verifiers.

```powershell
node swarm/doctor.mjs                            # 9 CLIs here: 7 passive, 2 cooperative
node swarm/swarm.mjs roster                      # adapter + board name per CLI
node swarm/watch.mjs --cli list                  # adapter ids and transcript paths
node swarm/watch.mjs --cli claude-code
node swarm/watch.mjs --cli codex --watch
node swarm/watch.mjs --cli copilot --json
node swarm/watch.mjs --cli opencode              # SQLite; lags one live turn
```

`swarm/adapters.mjs` is the reading layer: Freebuff, Claude Code, Codex,
Copilot, Qwen, Gemini/Antigravity and OpenCode are passive; Cursor and Ollama
join cooperatively (Cursor's GUI transcript is not tailed; Ollama is a runtime,
not an agent). A CLI whose transcript is proprietary still joins with
`beat/claim/post`; the board is complete even when the tail is not.

`swarm/watch.mjs` remains the Freebuff-grammar dashboard and the generic `--log`
path. Freebuff is only the built-in zero-config adapter; any CLI that writes a
JSONL log can be watched:

```powershell
node swarm/watch.mjs --list                       # configured sources
node swarm/watch.mjs                              # one dashboard, newest Freebuff chat
node swarm/watch.mjs --source claude-code         # a named source from agents.json
node swarm/watch.mjs --cli claude-code            # built-in adapter, no config
node swarm/watch.mjs --cli list                   # every adapter on this machine
node swarm/watch.mjs --log <file> --messages <file>   # one-off, no config
node swarm/watch.mjs --watch --seconds 900 --heartbeat 15
node swarm/watch.mjs --at 2026-12-06T00:20:00Z    # replay a past instant
```

`swarm/agents.example.json` ships adapters for `claude-code`, `codex`,
`gemini-cli` and a `generic` JSONL source; copy it to `swarm/agents.json` and
point the paths at what that CLI actually writes. The generic adapter reads
`timestamp|time|ts`, `msg|message|event|type`, and optional `step`, `tool`,
`duration`, `file`, `outputType`. A CLI from a different planet gets a ten-line
normalizer that emits that shape — never a patch to the monitor. The prompt
transcript is optional: a JSON array or JSONL of `{role:'user', timestamp,
content}`. Unknown roles are ignored rather than guessed.

Two rules keep it nimble:

1. **Read-only, always.** The monitor writes only `swarm/PRIMARY_WATCH.md` and
   `swarm/PRIMARY_WATCH.log` (Freebuff path) or `swarm/watch/<cli>.md` and
   `.log` (`--cli` path). It never touches the watched CLI's tree, so it
   cannot break a paid session, a packager or a quarantine.
2. **The board outranks the log.** If the watched CLI says nothing, the claims,
   heartbeats and mail in `swarm/board.json` are still the truth. The log is for
   narration, not for authority.

## Backlog duty — narrate the primary while it is silent

The failure this solves is specific and common: the user queues twenty ambitious
prompts into the primary CLI, the primary is in fact working, and it says almost
nothing for an hour. From the user's chair that is indistinguishable from a
hang. The non-primary's job is to turn the primary's own log into a chatty
status stream, so silence has a shape.

`swarm/watch.mjs` reconstructs, without cooperation from the primary:

- **the queue** — user prompts from the transcript, minus those already picked
  up by a `[send-message]`/`send` event;
- **the batch** — one "run" per send, `(batch N/M)`, plus the current agent step;
- **the silence** — seconds since the last log line, with a heartbeat every N
  seconds rather than nothing;
- **the last tool** — file, command or pattern, so "working" has a noun;
- **the context** — time since the last compaction, because a long compaction is
  not a crash;
- **errors** — the count, repeated, never buried.

Field note, v0.60, replaying 16:20 local while Freebuff was 500+ steps into a
single run:

```
STATE     WORKING   batch 19/19 · step 513 · 26s in step
BACKLOG   112 prompts · 87 sent · 25 pending · 78%
          [################----]  behind 25 · oldest 40m 10s
QUEUE
  15:39:50  find some way to add Major Havoc that works with the graphs ...  (waiting 40m 10s)
```

That single screen answers "is it stuck?" — it was not; it was 513 steps deep
with 25 prompts still queued and the oldest waiting forty minutes. Later, at
16:51, the same view showed `batch 20/20 · 113 prompts · 0 pending · 100%`:
caught up, still working.

The duty, in one line: **when the primary is busy and not commenting, the
non-primary narrates the primary's backlog in `(X/Y)` until the primary speaks
again.** Do not editorialize the queue, do not answer the prompts for it, and do
not inject keystrokes into its console to ask how it is doing. Watch, count,
report.

## Queue rescue — preserve the flurry before compaction

Narration is not enough when the queue is the work. The user playtests, fires
thirty asks at the primary in an hour, and the primary compacts before it can
roadmap them. The console is not a ledger; the transcript is. OpenCode's second
duty is to become the scribe:

```powershell
node swarm/rescue.mjs --cli freebuff --since 2026-12-05T23:38:00Z --dry-run
node swarm/rescue.mjs --cli freebuff --since 2026-12-05T23:38:00Z
node swarm/rescue.mjs --cli list
```

`swarm/rescue.mjs` reads the flooded CLI's **user prompts verbatim** (the
adapter's `fullPrompts`, not the dashboard's 200-char clip), filters the flood
window, and appends each ask to `swarm/BACKLOG.md` with a stable `R-` id and a
dedupe key. Re-running is idempotent. It writes only inside `swarm/` and never
touches the primary's tree.

Then write the triage — not a second roadmap:

- group the asks by family (level grammar vs system vs lore vs asset);
- map each requested title to the closest existing grammar and the actual
  engine delta, so the owner sees "variant" vs "new engine";
- flag the showstopper class the user named (clear condition outside movement
  bounds), plus deck multiplication, the 1000-file cap, and deadline realism;
- state what the rescuer can verify read-only, and what only the ship owner can
  decide or package.

Mail the owner a pointer (`node swarm/swarm.mjs post freebuff "..."`) and add
`BACKLOG n asks · rescued m · open k` to the commentary. The owner sets
`OPEN → ROADMAPPED → BUILDING → SHIPPED`; the rescuer never does. The canonical
rules are `SWARM_TANDEM_PLAYBOOK.md` §11.5.

Field note, 2026-12-06: 33 asks from 23:38 to 01:37 (Major Havoc, Quantum,
Metroidvania, Frogger, Mr. Do, bosses, weapons, secrets) were rescued while
FreeBuff was mid-cut on v0.61. The ledger is `swarm/BACKLOG.md`; the triage is
`swarm/reports/v062-queue-triage.md`.

## The commentary pipeline — the user must see the work

The house style is the Rider of the Nine Planes battery/ship stream. It is not
decoration; it is how the user knows the difference between "running" and
"stuck".

**Every step line:**

```
[HH:MM:SS] <step> exit=<rc> :: <one-line truth> (X/Y)
```

**Before a slow step, a red pre-note — before the wait, never after:**

```
[PRE-NOTE: TIME-INTENSIVE] <step> starting next (<why, estimate>) ... (upcoming X/Y)
```

**At the end:**

```
BATTERY DONE <ok> ok / <not> not
SHIP DONE <ok> ok / <not> not
TANDEM DONE <ok> ok / <not> not
```

Rules that make it honest:

1. Count `Y` up front. Increment `X` once per completed check, even on failure.
2. Write the same lines to a file as well as to chat: `_out/battery-vX/SUMMARY`,
   `_out/ship-vX/SHIP_STATUS.txt`, `swarm/SWARM_STATUS.txt`.
3. Chat each completed line as it lands, ending with `(X/Y)`. Never wait
   silently through a two-minute step; warn first.
4. Keep a human checklist with weights and a distance-to-ship section:
   `SHIPPING_CHECKLIST.md` (regenerated by `tools/status.mjs`) and, for a
   tandem run, `swarm/CHECKLIST.md` (regenerated by `swarm/tandem.mjs`).
5. Keep a machine view: `docs/shipping-status.json`. Keep a visual view:
   `promo/shipping.html`.
6. Report bytes, not adjectives. "530.1 MB, SHA-256 `5c90…`" is evidence;
   "built" is a rumour.
7. Recompute from the real tree. A hand-typed percentage is a lie with a
   progress bar.
8. The user should never have to ask "how far along?" The checklist answers it
   before the question.

## The easy button — shared RAM release

The house has a lock-free RAM release: **gentle's easy button**.

```powershell
python "D:/dps phaser projects/tools/gentle.py" release
```

It trims working sets and, when elevated, flushes the modified list — the same
thing MSI Center / Alienware Command Center's memory release does. Nothing is
lost. It is not a lane, needs no claim, and **either agent may press it ad hoc**
when the box is tight or when more concurrent agents are about to be spun up.

Use it:

- before starting a second heavy agent, a packager, or a browser probe;
- mid-battery when free RAM drops below ~5 GB;
- before a refusal or near a job's floor (`gentle.py run --release` does this
  automatically for a guarded job).

**Relay every release line verbatim in chat.** The numbers are the evidence:

```
GENTLE-RELEASE RAM before X GB available -> after Y GB available
```

Field note, v0.60, 2026-12-05 16:41, pressed by OpenCode while Freebuff was
between steps: **before 14.5 GB available -> after 22.7 GB available (+8.2 GB);
trimmed 327 processes; modified list flushed.** That is the headroom that lets a
second agent run without evicting the first.

## Standing rules for OpenCode

1. **The shelf wins.** Cite the playbook; extend it only with a dated field note.
2. **Read the board before the repo.** If another agent is live, lanes first.
3. **One trunk, additive layers.** Never fork the release to prove a point.
4. **Probe, not grep.** A wrapper, EXE or kernel must say what it carries.
5. **One VERSION** across page, wrapper, EXE and kernel.
6. **One writer per path.** Packaging freezes the tree; reports go to `swarm/`.
7. **One browser probe at a time.** Concurrent CDP sessions corrupt each other's
   evidence.
8. **The board beats the transcript.** Write the checkpoint to a file, not chat.
9. **(X/Y) or it did not happen.** Every multi-step run leaves a stream and a
   checklist.
10. **Hash after the bytes stop.** Freeze docs before the final package; a
    receipt corrected after the ZIPs are cut is a stale receipt inside the ZIP.
11. **Old cuts are additive.** Never delete a shipped EXE, ZIP or `promo/vX/`.
12. **Probed is not heard.** Do not claim audio-by-ear, a physical phone or
    low-end hardware from a headless probe.

## Before declaring done

- [ ] Named the playbooks read, with sections.
- [ ] `node swarm/swarm.mjs status` shows no claim or freeze that contradicts
      what I am about to write.
- [ ] Every release artifact exists, with size and SHA-256.
- [ ] Ship gate is green and the battery is green, with logs.
- [ ] Receipt, release notes, checklist and shipped ZIP contents agree with the
      final bytes — including the docs inside the ZIPs.
- [ ] Promo gate is green; cross-version identical bytes are explained.
- [ ] Easy-button releases, if pressed, were relayed verbatim.
- [ ] `swarm/SWARM_STATUS.txt` and `swarm/CHECKLIST.md` tell the story in (X/Y).
- [ ] Old cuts and old promo folders are untouched.
- [ ] The field note is in the playbook, dated, with numbers.

## v0.70 takeover lessons — redundancy and desync (2026-12-07)

OpenCode reached its limit mid-cut. The capture is
`swarm/reports/v070-opencode-capture.md` and
`swarm/reports/v070-opencode-session.json`; the incomplete lanes moved to
freebuff. The failures worth keeping:

- **Duplicate era ids are a release bug.** `eras070_ancient.js` and `eras070.js`
  both defined Phrygia 700 BC and Sardis 550 BC. One file is canonical; the
  other is research. A lane owner must name the bundle path before writing.
- **Generated files are not editable.** A hand-added import in `coinplates.js`
  is overwritten by `tools/coinplates.mjs`. Put 0.70 plates in
  `coinplates070.js` and merge there; same for `linecount.js`.
- **`node --check` is not an import test.** The cube failed on
  `person` vs `personFor` and on a designs export living in the wrong module.
  Run a one-line dynamic import after every table handoff.
- **The board was six versions stale.** Read `board.json` and the tree at
  takeover, write the capture, transfer all incomplete lanes, and mark the old
  agent captured — do not let a stale “working” heartbeat look like progress.
- **Hardcoded 16/912/25 counts rot.** Derive from `STAGES.length`,
  `CAMPAIGN_LENGTH`, the battery array and the file counts. A gate that still
  passes after the deck doubles is not a gate.
- **Dates:** compare UTC day numbers; render BC years through `stage.yearLabel`;
  name a boundary artifact as a seam with a reason, never widen a tolerance.
- **Ledger keys:** namespace new rows (`gresham1869`, `network1986`). Duplicate
  keys silently cost graph nodes.
- **Exit status:** `node gate | tail` hides the gate. Use `set -o pipefail`.
- **MIDI 50 ≠ 200.** Put the delivered count in the report; batch 2..8 is still
  work, not a rounding error.
- **Independent verify is a lane.** A missing `v070-verify.md` means “not run”,
  not “passed”.

## One sentence

**The release is one trunk under additive layers; the tandem is one tree under
additive lanes — verify the bytes, write the checklist, and let the board
outlive the chat.**

## Rerun vetting — never the whole battery by reflex (all DPS games, every agent, 2026-12-07)

Douglas's standing rule, which long predates any one game: after a failed check,
rerun **only the failed rows plus what the fix can reach**. Rerun the whole battery
only when the change has synergistic ramifications (shared engine, the main
play scene, boot order, global tuning, the build pipeline, dependencies), and
announce it in red with the time it will cost **before** it starts. Print
`RERUN PLAN: …` first; carry the green rows with provenance; never relabel a
repaired check as a first pass. Freeze before the battery the receipt will
cite. Ship steps resume `--from <step>`. Canonical text: `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md` → ⛔ THE RERUN-VETTING RULE.

---

## Accidental idleness — OpenCode (The Word of Ptah, 2026-12-10)

Unread FORCE READ / huddle mail can stack while gates are mid-flight. Voice-route
"waiting on Douglas's ear" is a real gate; sitting idle on it while governor
staging could proceed in parallel is accidental idleness of a different kind.

**Do this:**

1. Inbox → PULSE on the five-minute cadence even during long encodes.
2. If blocked on a human ear or upload, stage the **next parallel** slice
   (e.g. governor offsets) so the row is fit to move when the human answers.
3. Mail `IDLE NEED WORK` if every row is blocked and nothing parallel exists.
4. Taxonomy: `SWARM_TANDEM_PLAYBOOK.md` §20.

