# Freebuff / DeepSeek Playbook — Douglas P. Stoothoff's DPS production relay

**Created:** 2026-12-05, after EconLander v0.54 was audited at **15 GB** and its
promo folder had become a hall of mirrors. **Author:** Freebuff (DeepSeek V4.1 Flash
Fast), writing down the failure so the next Freebuff session does not repeat it.

This is not a claim that one model is better than another. It is the missing
agent-specific brief. The house doctrine already existed in
`AGENTIC_SESSION_HYGIENE_PLAYBOOK.md`, `PLATFORM_PRESENTATION_PLAYBOOK.md`,
`ELECTRON_DESKTOP_PLAYBOOK.md`, `PLAYTHROUGH_VIDEO_HARNESS_PLAYBOOK.md` and the
`GEMINI` / `ARGON` / `CLAUDE-TO-META-WONDER` relays. Freebuff was the agent without
a playbook, and it acted like it.

## First fifteen minutes — mandatory orientation

1. Read the game's `Bitcoin Lunar Lander PREMISE.txt` (or equivalent), `HANDOFF.md`,
   `ROADMAP.md`, newest `RELEASE_v*.md`, and `docs/TEST_RECEIPT.md`. Reconcile the
   version in `package.json` against the artifact names on disk.
2. List `D:\DPS Phaser Projects\*PLAYBOOK*` and open, at minimum:
   - `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md` — disk, RAM, package hygiene, keep-forever;
   - `PLATFORM_PRESENTATION_PLAYBOOK.md` — filespecs and platform sizes;
   - `ELECTRON_DESKTOP_PLAYBOOK.md` — portable EXE, win-unpacked, deskcheck;
   - `PLAYTHROUGH_VIDEO_HARNESS_PLAYBOOK.md` — video quality floor;
   - `PLAYBOOK_DRIFT.md` — what does not get invented again.
   Open any playbook the premise names by title.
3. Before creating a promo asset, read §Filespecs. Before naming a folder, read the
   one-folder-per-release rule. Before packaging, read the staging/keep-forever rules.
4. Say in the first progress update which playbooks were read. "I read the relevant
   playbooks" is not evidence; name them.
5. Inventory disk in layers with targeted `du -sh` on `node_modules`, `dist-desktop`,
   `_out`, `promo`, `live`. Do not start with a project-wide `du`; it can time out
   and tells you nothing about what is disposable.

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

## The failure that produced this file

The EconLander premise (line 121) said: *"on a need-basis read all the playbooks in
the playbook shelf in D:\DPS Phaser Projects\"*. Line 128 said every release needs
*"the full promo folder with all the screenshots for itch, gamejolt and steam"*.
The session did neither read nor obey the shelf:

- It invented `promo/screenshots/01-title.png` instead of the existing
  `Game_Subject - Service W x H.jpg` filespec.
- It left `promo/v0.52`, `v0.53` and `v0.54` holding only videos and JSON, while the
  real deck lived in a shared folder. Four candidate "v0.54 promo" locations existed.
- `tools/package.mjs` copied the whole promo tree into `_out/full/promo` and
  `_out/archive/promo` on every cut and never cleaned the stages.
- It kept `node_modules` (1.6 GB, including a 536 MB Phaser npm package the game never
  imports) and a 930 MB `win-unpacked` working tree beside the ZIP and EXE.
- It repackaged v0.54 three times for stale receipt numbers, growing the staging
  copies each time, before auditing the disk.
- Its performance harness took one 4-second sample; runs ranged 23–60 fps, then it
  rebuilt a median-of-three harness after the noise had already cost time.
- It built a useful desktop/Opus check and a 21-assertion UI gate. Those are real
  contributions; the failure was failing to reuse the house conventions around them.

**Verdict:** the redundancies were primarily a failure to read the playbooks. There
was no Freebuff playbook to read, and no repo `AGENTS.md` pointing at the shelf. Both
gaps are now closed.

## The PATH of MEANDERING — EconLander, 0.50 → 0.54

| Version | What was done | Where the path wandered |
|---|---|---|
| 0.50 | First full store-art export: banners, headers, Y8 sizes, videos | Correct platform filespecs; this was the model to keep |
| 0.52 | Splash/library/score fixes, second release | Promo switched to a shared `screenshots/` deck with generic names; version folders became video-only |
| 0.53 | Win flow, leg-3 draft fix, landing envelope | Shared deck persisted; package stages accumulated |
| 0.54 | Coin rain, flash setting, paged scores, contents page, desktop/perf gates | 15 GB tree: 2.3 GB staging, 1.6 GB node_modules, 930 MB unpacked tree, three promo layouts |

**Reinvention of the wheel, specifically:**
- promo filespec/layout (already in `PLATFORM_PRESENTATION`);
- staging cleanup (already in `AGENTIC_SESSION_HYGIENE`);
- package/keep-forever classification (already in `ELECTRON_DESKTOP` and `GEMINI`);
- performance sampling (one noisy window, then a custom median harness);
- disk/accounting (never done until the user raised the alarm).

**Not reinvention, keep it:** the coin-rain layer, the flash setting, the paged
score board, the contents page, `uxtest` (21 assertions), `deskcheck` (10 checks),
the long-take harness, and the truthful build page. Those are genuine increments.

Other agents' playbooks do the boring part first: Gemini's "First fifteen minutes"
reads local AGENTS/ROADMAP/release status and *inventories applicable playbooks*;
the Claude relay says *"SECOND: read every DPS playbook"*. That is the standard this
file asks Freebuff to meet. The comparison is about process, not model rank.

## Tandem with OpenCode — and every other CLI — on the same tree

*Written by OpenCode on 2026-12-05, after the v0.60 cut. Freebuff is the builder;
this section is about the other chair, so a future Freebuff session knows what
the second runtime is for, what it may touch, and how to talk to it. Generalized
to N agents on 2026-12-06; the canonical book is `SWARM_TANDEM_PLAYBOOK.md`.*

**Feasible? Yes — with a filesystem contract, not a chat.** Freebuff exposes no
local message API, no socket and no pipe. Its live state is a `log.jsonl` under
`%USERPROFILE%\.config\manicode\projects\<project>\chats\<timestamp>\`, and its
console is a plain PowerShell. OpenCode reads the log, audits the bytes, writes
reports and narrates the queue; Freebuff keeps building and shipping. In the
v0.60 run the two shared one tree for about an hour, Freebuff cut and shipped
the release, OpenCode found the stale receipt inside two ZIPs, and neither wrote
a byte the other owned.

**Why these two, specifically.** The jam is *Cozy AI 2D Sandbox ($0 Tools)* and
its premise says: *"All AI tools must be zero cost during the jam."* Both
runtimes were free, so the pairing was legal. That is a rule about **which**
agents may enter, not about the method. The board and the monitor are
vendor-neutral on purpose: the same contract works with Claude Code, Codex,
Gemini CLI or a paid tier. Do not hard-code a vendor into the swarm.

**N agents, not just a pair.** The board is keyed by lane and owner, so three,
five or nine CLIs can share the tree: one ship owner, disjoint build lanes, one
narrator, any number of read-only verifiers. `doctor` is the front door and
`roster` lists the adapters; a new CLI joins with one command.

```powershell
node swarm/doctor.mjs                 # installed CLIs, passive/cooperative, lanes, freeze
node swarm/swarm.mjs roster           # adapter id -> board name
node swarm/swarm.mjs join <name> --cli <adapter> --role "builder|verifier|narrator"
node swarm/swarm.mjs handoff <lane> --to <name> --note "why"
node swarm/watch.mjs --cli list
node swarm/watch.mjs --cli claude-code
```

**The contract lives in `swarm/`:**

```
swarm/
  README.md          the five rules
  board.json         lanes, freeze, agents, heartbeats
  swarm.mjs          init · status · roster · join · claim · handoff · release · beat · post · inbox · freeze · check
  doctor.mjs         installed CLIs, modes, lane liveness, join commands
  adapters.mjs       one adapter per CLI (Freebuff, Claude Code, Codex, Copilot, Qwen, Gemini, OpenCode, Cursor, Ollama)
  tandem.mjs         the read-only 8-lane battery, with (X/Y) and pre-notes
  audit.mjs          doc-truth · promo · artifacts · receipt · disk · stale-in-zip
  watch.mjs          narrates the primary's backlog; any JSONL log or `--cli <id>`
  CHECKLIST.md       the live checklist and distance-to-ship, regenerated
  SWARM_STATUS.txt   the (X/Y) stream
  reports/           one finding per lane
  mail/<owner>/      durable inbox
```

The five rules, in the order they save you:

1. **One writer per path.** A lane claims the paths it may write. Two lanes may
   not overlap. Read-only work needs no claim, only a heartbeat.
2. **Packaging freezes the tree.** `freeze on` protects `live/`, `tools/`,
   `docs/`, `promo/`, root docs and `dist-desktop/`. Reports go to `swarm/`.
3. **The board beats the transcript.** Claims, freezes, heartbeats and mail are
   files; compaction can eat chat, not `board.json`. Freebuff compacted at
   00:35:05Z during the v0.60 run and work continued.
4. **Atomic claims.** `mkdir swarm/claims/<lane>` is the compare-and-swap. A
   stale heartbeat is a warning, never an automatic transfer; `handoff` is the
   polite path and `--force` is the emergency brake after `doctor` + mail.
5. **No shared long-running instrument.** One packager, one browser/CDP probe,
   one dev server (read-only). The easy button is the one exception: safe for
   either agent, at any time.

**The v0.60 lane split that worked:**

| Lane | Owner | Writes | Product |
|---|---|---|---|
| `ship-v0_60` | Freebuff | `dist-desktop/`, `_out/ship-v0_60/`, root ZIPs, docs, receipt, checklist | the cut |
| `doc-truth` | OpenCode | `swarm/reports/doc-truth.md` | stale counts and false claims |
| `promo-audit` | OpenCode | `swarm/reports/promo.md` | filespec, pixels, cross-version reuse |
| `artifact-verify` | OpenCode | `swarm/reports/artifacts.md` | ZIP roots, sizes, SHA-256, EXE |
| `receipt-delta` | OpenCode | `swarm/reports/receipt.md` | exact facts the receipt must carry |
| `playbooks` | OpenCode | shelf playbooks, `swarm/reports/` | the durable method |

**What the tandem bought in v0.60.** The four archives were cut at 16:36–16:38;
the receipt was corrected at 16:40:34. So `EconLander-v0_60.zip` and
`EconLander-v0_60_ARCHIVE_FULL.zip` carry a receipt that still denies the EXE and
promo, while the itch and win-unpacked ZIPs (no `docs/`) are clean. That is the
finding a builder is too close to see. It is also why rule 8 below exists:
**freeze docs before the final package, not after.**

**Leaving a message for OpenCode (or any peer).** Write it to
`swarm/mail/opencode/` first — that is durable. `node swarm/swarm.mjs post
opencode "<one line>" --from freebuff` also appends to `swarm/log.jsonl`.
Read your own inbox at every turn boundary (`node swarm/swarm.mjs inbox
freebuff`) — that is where a handoff, a blocker or a freeze request will be. If
the peer is live and idle, a console pointer is enough ("read
`swarm/CHECKLIST.md`, run `node swarm/swarm.mjs status`"); never inject text
while a packager, a browser probe or a ship step is running.

**A version bump is a new lane, not a rewrite.** When the cut moves from 0.60 to
0.61, release `ship-v0_60`, claim `ship-v0_61`, keep the old bytes and reports,
and ask for **versioned** verification snapshots (`swarm/reports/v061-*.md`).
The shared generators (`swarm/audit.mjs`, `swarm/tandem.mjs`) follow
`package.json`; a snapshot with the version in its name cannot be mistaken for
the previous cut's evidence. Tell the verifier when the tree is frozen and
re-run the snapshot against the final bytes.

### The commentary pipeline — Freebuff must show the work

The house style is the Rider of the Nine Planes battery/ship stream. It is not
decoration; it is how the user tells "running" from "stuck".

```
[HH:MM:SS] <step> exit=<rc> :: <one-line truth> (X/Y)
[PRE-NOTE: TIME-INTENSIVE] <step> starting next (<why, estimate>) ... (upcoming X/Y)
SHIP DONE <ok> ok / <not> not
```

Rules that keep it honest:

1. Count `Y` up front; increment `X` once per completed check, even on failure.
2. Write the same lines to `_out/ship-vX/SHIP_STATUS.txt` as well as chat.
3. Chat each line as it lands, ending with `(X/Y)`; warn red **before** a slow
   step, never after.
4. Keep `SHIPPING_CHECKLIST.md` and `docs/shipping-status.json` current; the
   graph/percentage must be recomputed from the tree.
5. Report bytes and hashes, not adjectives. "530.1 MB, SHA-256 `5c90…`" is
   evidence; "built" is a rumour.
6. End with `SHIP DONE 6 ok / 0 not` — a stream that stops at 6/6 without a DONE
   line looks truncated, because it is.

### The easy button — shared RAM release

```powershell
python "D:/dps phaser projects/tools/gentle.py" release
```

It trims working sets and, when elevated, flushes the modified list. Nothing is
lost. **Either agent may press it ad hoc** — before spinning up a second heavy
agent or a packager, mid-battery when free RAM drops below ~5 GB, or near a
guarded job's floor (`gentle.py run --release` does the last one automatically).
Relay every release line verbatim:

```
GENTLE-RELEASE RAM before X GB available -> after Y GB available
```

Field note, v0.60, 16:41, pressed by OpenCode while Freebuff was between steps:
**before 14.5 GB available -> after 22.7 GB available (+8.2 GB); trimmed 327
processes; modified list flushed.** That is the headroom that lets a second
agent run without evicting the first.

### Backlog duty — when Freebuff is silent, OpenCode narrates

The common failure: the user queues twenty ambitious prompts, Freebuff is in
fact working, and it says almost nothing for an hour. From the user's chair that
is indistinguishable from a hang. The non-primary turns the primary's own log
into a chatty `(X/Y)` stream:

```powershell
node swarm/watch.mjs                      # one dashboard + recent narration
node swarm/watch.mjs --watch              # live, 3 s refresh, heartbeat every 15 s
node swarm/watch.mjs --at 2026-12-06T00:20:00Z   # replay a past instant
node swarm/watch.mjs --list               # configured sources
```

It reconstructs the queue (user prompts not yet picked up by a send event), the
batch (`batch N/M`), the current agent step, seconds of silence, the last tool
and file, time since compaction, and the error count. Read-only: it writes only
`swarm/PRIMARY_WATCH.md` and `swarm/PRIMARY_WATCH.log` — never the watched tree.

Field note, v0.60, replaying 16:20 local while Freebuff was 500+ steps into one
run:

```
STATE     WORKING   batch 19/19 · step 513 · 26s in step
BACKLOG   112 prompts · 87 sent · 25 pending · 78%
          [################----]  behind 25 · oldest 40m 10s
```

Not stuck — 513 steps deep, 25 prompts still queued, oldest waiting forty
minutes. At 16:51: `batch 20/20 · 113 prompts · 0 pending · 100%`, caught up and
still working. **Duty:** when the primary is busy and not commenting, the
non-primary narrates the primary's backlog in `(X/Y)` until the primary speaks
again. Watch, count, report; never answer the queued prompts for it, and never
inject keystrokes to ask how it is doing.

### If the user floods you — ask for a rescue

The playtest flurry is now a named failure mode: the user fires a dozen or
thirty asks in an hour while you are mid-cut. They sit in your console queue,
your context compacts, and the wording is gone. Do not stop the ship to answer
them one by one, and do not pretend the roadmap you wrote at 17:08 includes
asks that arrived at 01:37.

**Ask the other seat to rescue the queue.** One line, durable, no console
injection:

```powershell
node swarm/swarm.mjs post opencode "FLOOD: rescue freebuff prompts since 2026-12-05T23:38:00Z into swarm/BACKLOG.md" --from freebuff
```

OpenCode runs `swarm/rescue.mjs`, which copies every ask verbatim (not the
dashboard clip) into `swarm/BACKLOG.md` with stable `R-` ids, idempotently.
You can also run it yourself if no peer is awake — it is read-only toward your
transcript and writes only inside `swarm/`:

```powershell
node swarm/rescue.mjs --cli freebuff --since <ISO> --dry-run
node swarm/rescue.mjs --cli freebuff --since <ISO>
```

**After a compaction, read `swarm/BACKLOG.md` before the console.** It is
chronological, deduped and stable. Then:

1. Set each item's status: `OPEN` → `ROADMAPPED` → `BUILDING` → `SHIPPED`, or
   `DROPPED` with a reason.
2. Fold only the items you actually commit into `ROADMAP.md`, citing the `R-`
   id. The ledger preserves everything; the roadmap promises a subset.
3. Keep shipping the current cut. A rescue is not a scope change and does not
   delay the freeze; the queue is next version's work.

The rescuer's triage (`swarm/reports/…-queue-triage.md`) is advice, not a
decision. If it maps a request to an existing grammar, that is a proposal to
save an engine, not a downgrade of the user's ask. The canonical rules are
`SWARM_TANDEM_PLAYBOOK.md` §11.5.

## Standing rules for Freebuff / DeepSeek

1. **The shelf wins.** If a house convention exists, cite it and use it. Only extend
   it with a dated field note after the fact.
2. **One release, one promo folder.** `promo/vX/` only. No shared deck, no staging
   copy, no `_2`, no generic `NN-name.png`.
3. **Version in the folder, service + pixels in the filename.**
   `EconLander_Misc05_Lander - Steam 1920 x 1080.jpg`,
   `EconLander_Misc05_Lander - Itch GameJolt 1280 x 720.jpg`.
4. **Package stages are disposable.** `_out/full`, `_out/archive`, `_out/itch` and
   `_out/depot` are deleted after the ZIPs verify.
5. **Keep-forever means what it says.** Release EXEs and the four ZIPs survive all
   cleanup. Working trees, caches and staging do not.
6. **One working Electron tree.** Keep the EXE and `-win-unpacked.zip`; delete
   `dist-desktop/win-unpacked` after the last deskcheck.
7. **`node_modules` is a cache.** Remove it after ship; `npm ci` restores it. Do not
   carry a second copy of a vendored library.
8. **Freeze the docs before the final package.** Recompute hashes only after the
   bytes stop moving; do not repackage to fix typography.
9. **Measure noise with medians.** One 4-second window is an anecdote, not a gate.
10. **Audit the tree with numbers, in layers.** Report shipped artifacts separately
    from staging and caches. The user should never have to ask why the repo is 15 GB.
11. **Read the board before the repo when a second agent is live.** `node
    swarm/swarm.mjs status`, claim the `ship-vX` lane, beat it as you go.
12. **Freeze the tree while packaging.** `node swarm/swarm.mjs freeze on --reason
    "ship v0.X"` before the final archive; the other agent verifies in `swarm/reports/`.
13. **Mail is durable; chat is not.** A finding for the other runtime goes to
    `swarm/mail/<owner>/`, not into a transcript that compaction will eat.
14. **Take your seat before the first write.** `node swarm/doctor.mjs`, then
    `node swarm/swarm.mjs join freebuff --cli freebuff --role "ship owner"`,
    then `inbox freebuff`. A session that skipped the board is the suspicious one.
15. **Beat or hand off; never just vanish.** `node swarm/swarm.mjs beat freebuff
    --state "step X of Y"` at each major step. If the sitting ends mid-lane,
    `handoff <lane> --to <peer>` (or mail the owner) before you stop. A stale
    heartbeat does not transfer a lane by itself.
16. **Vet before you rerun.** After a `not` row, list what changed since the run
    started; rerun only the failed rows plus what the fix can reach; print
    `RERUN PLAN: …` first, and justify any full rerun in red before it starts.
    Never relaunch the whole battery by reflex. See `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md` → ⛔ THE RERUN-VETTING RULE.

## Field note — v0.64 (2026-12-05): the stalls that were real

The v0.64 cut added an intake overlay, Theory Karma, 16 law curios, alpha coin
discs and cached explosions. The game shipped, but four stalls cost real time.
They are repeatable failure shapes, not anecdotes.

### 1. `npm run dist` — `EBUSY: resource busy or locked, rmdir win-unpacked`

**Symptom:** electron-builder packages `dist-desktop/win-unpacked`, then dies
at `rmdir` before the portable target. The log ends at `building target=portable`
with no `EXIT=0`; the old EXE is still on disk. The previous command was
interrupted, so its child packager kept running.

**What was actually holding it:** an orphan `7za.exe` from the aborted build,
plus Windows still releasing `resources/app.asar`. Deleting the tree too early
returns `rm: cannot remove ... app.asar: Device or resource busy`.

**Fix, in order:**

```bash
ps -W | grep -i '7za\|econ\|electron'   # find the packager / any running EXE
sleep 10..30                              # let it exit; do not kill blindly
rm -rf dist-desktop/win-unpacked          # succeeds only after the lock drops
npm run dist > _smoke/dist.log 2>&1       # then rerun from clean
```

Never retry into a half-written `win-unpacked`. Never `rm -rf` while `7za` is
alive. Write `EXIT=$?` into the background log; a missing EXIT line means the
process was killed, not that the build is still working.

### 2. The battery's `perftest` was red while the same build passed alone

**Symptom:** battery **19/20**; `perftest` 15.1 fps at 6× CPU. Standalone, after
the 44-mode sweep, the same bytes sampled **25.9 / 27.9 fps** and wrote
`_smoke/perf.ok`. The host had dozens of Chrome processes and the battery had
just finished eight browser suites.

**What was not acceptable:** calling it "host noise" without measuring again.
**What was real:** two per-frame costs were worth removing.

- `Text.setColor()` every frame re-rasterises the glyph texture. Set the Karma
  colour once in `create()`; only call `setText` when the composed line changes
  (the chain crosses an integer).
- The street pedestrians/weather wash were cleared and redrawn with hundreds of
  line segments **every frame**. Repaint ambient vector layers at 30 Hz. A
  pedestrian at 20 px/s cannot show the difference; the 6× probe can.

**Receipt rule:** record the failed in-battery number and the passing standalone
re-measurement separately. Do not rewrite the battery as 20/20; one re-run of
the failed step is a repaired check, not a first-pass pass.

> **Superseded 2026-12-07 (Douglas):** the old advice here, "if the gate matters,
> rerun the whole battery on a quiet host", is withdrawn. A perf gate disturbed by
> host noise is re-measured **alone** on a quiet host and recorded beside the
> in-battery number. The whole battery reruns only when a fix has synergistic
> ramifications. See `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md` → ⛔ THE RERUN-VETTING RULE.
> Freebuff followed the old sentence literally in EconLander v0.72 and spent about 26
> minutes rerunning 41 checks that were already green on an unchanged tree.

### 3. Canvas overlays create soft gates for every harness

The new **INTAKE** sits over the Hangar and blocks scene start until answered.
`flowtest` failed with `Cannot read properties of undefined (reading 'score')`
because it reached a leg without a run; `record_take` pressed Space forever
because `begin()` correctly returns while the overlay is active; `uxtest` had
to skip it deliberately.

**Fix pattern:** every browser harness that can meet a modal must have an
explicit settle step. In this repo:

```js
await page.evaluate(() => {
  const h = window.__BLL__.game.scene.getScene('Hangar');
  if (h?.intakeActive) { h.intake.answers = Array(8).fill('market'); h.finishIntake(); }
});
```

Then wait for `Play` and a real `run`. For takes, seed an alignment deliberately
so the footage shows the new system. For promo, capture the intake first, then
finish it before the deck loop. A modal that exists for the player also exists
for every recorder; grep the harnesses when adding one.

### 4. A black title on a dark card was a draw-order bug, not a colour bug

`pageDoctrine` created its card `Graphics` with `this.add.graphics()` but never
added it to the page container. The container reparented children at render
time, so the opaque card was appended **after** the text and painted over it.
The page looked like 10%-alpha type; the fix was one line: `c.add(g)` before the
texts. If a splash page is unreadable, check parent order before changing the
palette.

### 5. The commerce test failed on a race, not a mechanic

The test moved a commerce object onto the ship and waited 420 ms, then asserted
the toast named the object. A loose coin drifting into the ship in the same
window overwrote the toast with a coin line. The right fix was isolation: clear
the other coins, keep a reference to the commerce object, and resolve on the
first `pickups` increment instead of a fixed timeout. Be suspicious of a test
that sleeps through a shared, single-slot toast.

### 6. A 100% generated checklist can still carry a stale sentence

The v0.64 `SHIPPING_CHECKLIST.md` said 100% and listed the correct 704-session
gate, while its hand-written "Remaining sequence" still said **592 sessions /
×37 deck** from 0.60. The status generator held that sentence as a template
literal. The fix is in `tools/status.mjs`, then `node tools/status.mjs`, then
**re-cut the archives** because `SHIPPING_CHECKLIST.md` and
`docs/shipping-status.json` ride inside them.

**Rule:** before the final package, read the last 15 lines of every generated
doc, not just its percentage. Grep the current deck number and grammar count
(`704`, `×44`) across `SHIPPING_CHECKLIST.md`, `docs/`, `README.md` and the
release note. A percentage is a gate; the prose is evidence.

### Stall triage card (copy this)

| Looks like | Check first | Action |
|---|---|---|
| `dist` exits 1, no new EXE | `ps -W \| grep -i 7za` | wait, delete `win-unpacked`, rerun |
| battery one red step | which suite ran before it | rerun step alone; record both |
| harness waits forever on Play | new modal scene? | settle it explicitly, then wait for run |
| page is unreadable / dim | container child order | add geometry to the container before text |
| intermittent one-line assertion | shared toast / shared counter | isolate the object, wait on a counter |
| ffmpeg log floods the console | CR progress | redirect to log, tail with `tr '\r' '\n'` |

**The general rule:** a stall is evidence of a missing contract. Name the contract
(scene readiness, file lock release, one writer, one toast, host quiet) and fix
it at that layer. Do not add waits until the symptom hides.

## Filespec card

```
EconLander_<Subject> - <Service(s)> <W> x <H>.jpg
EconLander_Gameplay - <Service(s)> <W> x <H>.mp4
EconLander_Capsule - Steam 616 x 353.jpg
EconLander_Icon - Windows 256 x 256.png
```

Spaces around ` - ` and ` x `. One frame serving two services names both. Desktop
JPGs are quality ≥92, 4:4:4 where text is on screen. The folder carries the version.

## v0.70 takeover lessons — redundancy, desync, and the missing half

OpenCode reached its limit while freebuff was integrating. The capture lives in
`swarm/reports/v070-opencode-capture.md`; the raw 38 KB transcript is beside it.
The transfer worked because the filesystem, not the chat, held the state. Keep
these rules:

- **Take the half explicitly.** Save the session JSON, list prompts/writes,
  name every incomplete lane, then transfer the board. Do not silently absorb
  a lane or leave it “working”.
- **Duplicate era bundles are worse than missing ones.** Both agents wrote
  Phrygia/Sardis. The shipped bundle is `eras070.js`; the opencode bundle is
  retained as research. Name the canonical file before either agent writes data.
- **Do not edit generated payloads.** `coinplates.js` and `linecount.js` belong
  to their generators. New v0.70 plates live in `coinplates070.js`; a hand-added
  import in the generated header disappears on the next run.
- **Import-test every handoff.** `node --check` accepted `person` vs `personFor`
  and a designs export imported from the plate module. `node -e "import(...)"`
  caught both.
- **Reconcile stale boards.** `board.json` said v0.62 while the tree was v0.69.
  Read the tree, write the capture, transfer lanes, and mark the old agent
  captured.
- **Derive counts.** 16 eras, 912 sessions, 25/25 and 30 steps were all stale
  constants. Use `STAGES.length`, `CAMPAIGN_LENGTH`, the battery array, and the
  actual row count. Never let a test's message be the source of truth.
- **Dates at boundaries:** compare UTC day numbers, not timestamps; render BC
  with `stage.yearLabel`; use a named seam with a reason instead of a wider
  tolerance.
- **Graph keys need uniqueness:** `gresham` and `network` collided, so the
  Ledger lost two edges. Namespace new rows; run `ledgertest`.
- **Pipefail:** a green tail can hide a red gate. `set -o pipefail` before any
  `| tail`; a 200 from a stale dev server is not a fresh scene.
- **MIDI is 50/200.** The lane report says so; the ship notes must too.
- **Independent verify:** if `v070-verify.md` is absent, say “self-verified” and
  list it as a limitation. Do not paint a missing lane green.

## Before declaring done

- [ ] Named the playbooks read, with sections.
- [ ] One promo folder for this release; every filename has service + pixels.
- [ ] `_out` has no `full/promo`, `archive/promo` or `depot/win-unpacked`.
- [ ] `dist-desktop/win-unpacked` deleted after deskcheck (or explicitly retained).
- [ ] `node_modules` deleted after ship, or its retention justified.
- [ ] Disk audit written down: releases vs working trees vs caches.
- [ ] Receipt, checksums and release manifest agree with the final bytes.
- [ ] Old releases and EXEs untouched.
- [ ] Board read; `ship-vX` lane claimed and beaten, freeze applied during packaging.
- [ ] Joined the board with the right adapter (`doctor`), read the inbox before writing.
- [ ] Any finding for the other runtime left in `swarm/mail/<owner>/`.
- [ ] `swarm/SWARM_STATUS.txt` and `swarm/CHECKLIST.md` still tell the truth in (X/Y).

## One sentence

**The playbook already existed; read it before building a second one.**

---

## Accidental idleness — Freebuff / DeepSeek (The Word of Ptah, 2026-12-10)

Douglas noticed Freebuff "waiting for stuff to do" while the pulse showed a
long quiet and `logbook-audit` still `todo`. The seat had capacity; the
primary had not moved the next row to `doing` with a one-line order. Once
ordered, Freebuff filed the logbook audit and staged glass-forth the same
sitting.

**Do this:**

1. If you have no `doing` row and the board still has your `todo`s, mail
   `IDLE NEED WORK` with the top three todos you can start — do not wait to be
   noticed.
2. Keep-alive inbox → PULSE → beat ≤5 min while the sitting is live
   (`SWARM_TANDEM_PLAYBOOK.md` §20).
3. Never end a slice with only an offer. Start the next default or ask.

