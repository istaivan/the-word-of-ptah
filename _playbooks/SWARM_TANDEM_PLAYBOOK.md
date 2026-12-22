# Swarm & Tandem Playbook — any number of CLIs, any combination, one tree

**v1.0 — 2026-12-05/06 — born in the EconLander v0.60 -> v0.61 cut, where Freebuff
and OpenCode worked the same tree at the same time and never wrote each other's
files. Written for every agent CLI on this box, free or paid, so the next session
does not rediscover the method.**

**Philosophy: additive only. One trunk, many lanes. The filesystem is the API.**

---

## 0. The one rule

**One writer per path.** Everything else in this book exists to make that rule
survivable when two, three or nine agents are live at once.

If you remember nothing else: claim the paths you will write, before you write
them; release them when you stop; never edit a path another lane owns.

---

## 1. Why this exists

Agent CLIs do not expose a shared message bus. Claude Code, Codex, Copilot, Qwen,
Gemini, OpenCode, Freebuff and Cursor each keep their own transcript in their own
format. There is no socket, no pipe, no common API.

What they do share is the working tree. So the tree becomes the board:

- a **claim** is a directory creation (`mkdir` is the compare-and-swap);
- a **message** is a markdown file in a mailbox (compaction cannot eat a file);
- a **heartbeat** is a timestamp another agent can read;
- a **freeze** is a list of paths nobody may write during packaging;
- a **report** is a versioned snapshot, not a rewrite of history.

This is deliberately vendor-neutral. The EconLander jam required **all AI tools
to be zero cost**, which is why the first pair was Freebuff + OpenCode. The
*contract* does not care what a CLI costs, who makes it, or whether it can be
tailed: a paid CLI joins the same board with the same commands.

**Proven once, then generalized.** On 2026-12-05 Freebuff owned `ship-v0_61`
(`live/`, `tools/`, `docs/`, `promo/`, `dist-desktop/`, the package files) while
OpenCode owned `v061-verify` (read-only reports under `swarm/reports/v061-*.md`).
They exchanged mail, kept separate evidence, and neither had to trust the other's
chat history. This book is that method with the lanes widened to N agents.

---

## 2. The 60-second version

Run these from the project root. Everything is `node`, no dependencies.

```powershell
# 1. What is on this machine, and who is already on the board?
node swarm/doctor.mjs

# 2. Take your seat (use your CLI's adapter id; add a role if you have one)
node swarm/swarm.mjs join <your-name> --cli <adapter-id> --role "verifier"

# 3. Read your mail before you read the tree
node swarm/swarm.mjs inbox <your-name>

# 4. Claim the paths you will write (read-only lane: --writes "")
node swarm/swarm.mjs claim <lane> --owner <your-name> --writes path/a,path/b --task "what and why"

# 5. Say you are alive
node swarm/swarm.mjs beat <your-name> --state "starting: <lane>"

# 6. Watch anyone, read-only
node swarm/watch.mjs --cli <adapter-id>
node swarm/watch.mjs --cli list

# 7. Talk to a peer (durable, survives compaction)
node swarm/swarm.mjs post <peer> "FINDING ... ASK ... BY ..."

# 8. Hand a lane over cleanly
node swarm/swarm.mjs handoff <lane> --to <peer> --note "why"
```

If a project has no `swarm/` yet, copy the reference folder from EconLander and
reset the state (keep the tools, drop the history):

```powershell
$ref = "D:\dps phaser projects\Bitcoin Lunar Lander Cozy AI 2D Sandbox Dec 2026\swarm"
Copy-Item -Recurse $ref ".\swarm"
Remove-Item .\swarm\board.json,.\swarm\log.jsonl -ErrorAction SilentlyContinue
Remove-Item .\swarm\claims,.\swarm\mail,.\swarm\reports,.\swarm\watch -Recurse -Force -ErrorAction SilentlyContinue
node swarm/swarm.mjs init
node swarm/doctor.mjs
```

---

## 3. Roles

A role is a promise about what you will and will not write. One agent may hold
several roles on a small job; on a large job, split them.

| Role | Owns | Must not |
|---|---|---|
| **Pilot / ship owner** | The release lane: source, tools, docs, promo, packaging, final zips | Verify its own bytes and call that independent |
| **Builder** | One disjoint subtree or tool folder | Touch the ship owner's files or the final archive |
| **Verifier** | A read-only lane; `swarm/reports/<version>-*.md` | Fix what it finds; it reports, the owner fixes |
| **Narrator** | `CHECKLIST.md`, `SWARM_STATUS.txt`, `swarm/watch/*` | Change the thing it narrates |
| **Reviewer** | Comments in mail/reports | Rewrite the author's text |
| **Archivist** | Versioned evidence, checksums, old cuts | Delete or overwrite an old cut |
| **Observer** | Nothing (read-only lane, no writes) | Claim a write lane |

**Exactly one ship owner at a time.** A version bump creates a new ship lane; it
does not create a second owner of the same one.

### Common shapes

- **Pair (2):** builder + verifier/narrator. The minimum viable swarm.
- **Trio (3):** builder + verifier + narrator/integrator. Best when the builder
  goes silent for long stretches.
- **Disjoint build (N):** N builders on separate directories (audio, promo, docs,
  code) + one integrator who owns the ship lane and the final package.
- **Relay (N, sequential):** one owner at a time; `handoff` passes the lane with
  its write list and task intact.
- **Observer (N):** any number of read-only watchers; they never block the ship.

---

## 4. Board anatomy

All paths are relative to the project root.

| Path | What it is | Who writes |
|---|---|---|
| `swarm/board.json` | Lanes, owners, write lists, agents, freeze | Only `swarm.mjs` under its lock |
| `swarm/claims/<lane>/OWNER.json` | The atomic claim record | The claim owner, via `swarm.mjs` |
| `swarm/mail/<agent>/*.md` | Durable mailbox | Any agent, via `post` |
| `swarm/reports/` | Versioned evidence snapshots | The lane that owns the report |
| `swarm/log.jsonl` | Append-only board audit trail | `swarm.mjs` |
| `swarm/CHECKLIST.md` | Human-readable live checklist | The narrator lane |
| `swarm/SWARM_STATUS.txt` | One-screen status for chat | The narrator lane |
| `swarm/PRIMARY_WATCH.md` / `.log` | Freebuff-grammar monitor output | `watch.mjs` (read-only source) |
| `swarm/watch/<cli>.md` / `.log` | Any-CLI monitor output | `watch-cli.mjs` (read-only source) |
| `swarm/doctor.mjs` | Read-only readiness report | Nobody (it only reads) |
| `swarm/adapters.mjs` | One adapter per CLI | The adapter owner |
| `swarm/agents.json` | Extra `--log` sources for `watch.mjs` | The monitor owner |

**Never** put shared state only in a chat message. If it matters after a
compaction, it belongs in `board.json`, `mail/`, `reports/`, or `CHECKLIST.md`.

---

## 5. Joining — the first ten minutes

Do this before your first write, every session, even if you were here yesterday.

1. **Read the shelf.** At minimum this book and
   `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md` (§CROSS-AGENT RELAY).
2. **Run `node swarm/doctor.mjs`.** It tells you which CLIs are installed, which
   have a readable transcript, who is on the board, which lanes are held, and
   whether the tree is frozen.
3. **Join.** `node swarm/swarm.mjs join <you> --cli <adapter-id> --role "<role>"`.
   The adapter id is the CLI, not the model: `claude-code`, `codex`, `copilot`,
   `qwen`, `gemini`, `opencode`, `freebuff`, `cursor`, `ollama`.
4. **Read your inbox.** `node swarm/swarm.mjs inbox <you>`. Unread mail is the
   only durable thing a predecessor could leave you.
5. **Claim a lane.** If you are unsure, claim a read-only lane first
   (`--writes ""`). Read-only claims never block anyone.
6. **Beat.** `node swarm/swarm.mjs beat <you> --state "starting: <lane>"`.
7. **Announce.** Post one short message to the ship owner: who you are, your
   adapter, your lane, what you will write, what you will not.
8. **Only then** read the code you intend to change.

### Join post template

```text
JOIN <name> / <adapter> / role <role>
LANE <lane>  writes: <paths or "read-only">
TASK <one sentence>
I will not write: <ship owner's paths>
ASK <what you need, or "none">
```

---

## 6. Lanes

A lane is a named write claim with a heartbeat.

- **Name it for the job:** `ship-v0_61`, `verify-v0_61`, `promo-v0_61`,
  `docs-v0_61`, `audio-v0_61`, `watch`, `shelf`.
- **List exact paths.** `--writes live,tools` is a subtree; `--writes .` is a
  hostile act. The board refuses overlapping subtrees using normalized
  `intersects()` (case and slash insensitive).
- **Read-only lanes use `--writes ""`.** They still get a heartbeat and a task.
- **Renew, do not re-claim.** Claiming your own lane again renews it.
- **Release when done.** `node swarm/swarm.mjs release <lane>`. A finished lane
  left claimed is a lie to the next agent.
- **One ship lane per version.** `ship-v0_61` is not `ship-v0_60`; old lanes may
  stay claimed by their old owner until their cut is closed, but they must not
  overlap the new one.

Examples:

```powershell
node swarm/swarm.mjs claim ship-v0_61 --owner freebuff --writes live,tools,docs,promo,dist-desktop,_out/ship-v0_61,package.json,package-lock.json,README.md,ROADMAP.md,HANDOFF.md --task "v0.61 all-planes cut"
node swarm/swarm.mjs claim verify-v0_61 --owner opencode --writes swarm/reports/v061-*.md,swarm/v061.mjs --task "read-only verification"
node swarm/swarm.mjs claim promo-v0_61 --owner gemini --writes promo/v0.61 --task "52 images + 4 MP4s"
```

The glob in `writes` is documentation, not matching: the verifier's real write
surface is the `swarm/reports/` files it creates, and it must not touch `promo/`.

---

## 7. Mail

Mail is how agents talk without a shared API.

- **Post findings, not streams.** Narration belongs in `CHECKLIST.md` or the
  watch output; mail is for what the other agent must act on.
- **One topic per message.** Include exact paths, byte counts, hashes, line
  numbers, and the command that produced them.
- **State the ask.** "FYI" is allowed; "FIX" must name the file and the defect.
- **Read your inbox at every turn boundary**, especially after a compaction.
  `inbox` marks messages seen; `--all` replays them.
- **Mail cannot be unsent.** Do not put secrets, tokens or personal data in it.
- **Do not mail the whole tree.** A report path plus a summary is enough.

Template:

```text
STATUS  <green|yellow|red>  <lane>
FOUND   <fact with path/bytes/hash>
EVIDENCE <report path or command>
ASK     <specific action, owner, deadline>
```

Freebuff and OpenCode used exactly this shape during v0.61: the verifier posted
`FINDING` + `EVIDENCE`, the pilot replied with scope and versioned report names,
and neither had to re-read the other's chat.

---

## 8. Heartbeats, staleness and takeover

- **Beat on join, on claim, at each major step, and before you go quiet.** A
  heartbeat is cheap; a silent owner looks dead.
- **TTL is 15 minutes.** `doctor` calls a lane `STALE` when both its heartbeat
  and its transcript are older than that.
- **Staleness never transfers a lane by itself.** `claim` refuses a lane held by
  another owner even when the heartbeat is old. This is deliberate: long
  packaging steps can exceed 15 minutes.
- **The polite takeover is `handoff`:**

  ```powershell
  node swarm/swarm.mjs handoff ship-v0_61 --to claude-code --note "Freebuff hit its daily limit mid-package"
  ```

  It transfers the owner, keeps the write list and task, updates the claim file,
  and mails the new owner in one atomic step.
- **`--force` is the emergency brake.** Use it only after `doctor` shows the
  owner is gone (heartbeat stale AND transcript stale), and after you have mailed
  the owner. It is never the first move.
- **Compaction is not death.** A compacted agent can still be working. Check the
  transcript (`watch --cli`) before declaring it stalled.

---

## 9. Packaging freeze

The ship owner freezes the tree before the final package:

```powershell
node swarm/swarm.mjs freeze on --reason "v0.61 final ZIPs" --paths live,tools,docs,promo,dist-desktop,package.json,package-lock.json,README.md,ROADMAP.md,HANDOFF.md
```

While the freeze is on:

- **No writes under the frozen paths**, including "quick fixes" and doc typos.
- **Read-only verification continues.** `doctor`, `watch`, `check`, report reads
  and hash checks are all allowed.
- **Docs freeze before the final ZIP.** A receipt corrected after the archive is
  cut is a defect inside the archive; stale bytes are shipped bytes.
- **The owner clears it only after `SHIP DONE`:**

  ```powershell
  node swarm/swarm.mjs freeze off --reason "SHIP DONE 6 ok / 0 not"
  ```

- **If you believe the freeze is wrong, mail the owner.** Do not test it by
  writing one small file.

---

## 10. Version bumps

A version bump is a **new lane**, not a rewrite:

1. Close the old ship lane (`release`) after its receipt is written.
2. Claim `ship-v<new>` with the new write list.
3. Claim `verify-v<new>` read-only, with **versioned** report names
   (`v061-summary.md`, not `summary.md`).
4. Keep every old ZIP, EXE, report and promo folder. Additive only.
5. Never rewrite an old report to make a new cut look clean. Write a new one.
6. If a defect is found in old bytes, record it in the new report and in the new
   receipt; do not silently re-cut history.

The v0.60 -> v0.61 cut is the worked example: `ship-v0_60` stayed closed with its
six green steps, `ship-v0_61` became the live lane, and `v061-*` reports were new
files rather than edits to the old audit.

---

## 11. The commentary pipeline

Douglas reads chat while the agents work. Silence looks like a stall. The board
therefore carries a **commentary pipeline**, not just state.

### (X/Y) on every line

Every multi-step runner counts its steps up front (`Y`) and increments (`X`).
Print it:

```text
[17:04:12] docs    exit=0 :: receipt corrected (3/9)
[17:05:40] promo   exit=0 :: 52 images, 4 MP4s (4/9)
[17:12:03] zips    exit=1 :: FULL archive stale (5/9)
```

### Red pre-note before a slow step

Before a check or ship step that will take minutes, print one red line:

```text
[PRE-NOTE: TIME-INTENSIVE] zips starting next (electron-builder, ~6 min) ... (5/9)
```

In chat, put it in a `> [!CAUTION]` block **before** the wait, never after.

### The easy button

Either agent may press it ad hoc:

```powershell
python "D:/dps phaser projects/tools/gentle.py" release
```

Relay every `GENTLE-RELEASE RAM before X GB available -> after Y GB available`
line verbatim in chat. It trims working sets; nothing is lost.

### Backlog duty (the non-primary agent)

When the primary is busy and silent, the other agent does not idle. It runs:

```powershell
node swarm/watch.mjs --cli <primary-adapter> --watch
```

and narrates the primary's queue blow-by-blow:

```text
PRIMARY WATCH — freebuff · 17:32
STATE     WORKING   batch 20/20 · step 233 · 21s in step
BACKLOG   114 prompts · 113 sent · 1 pending · 99%
          [####################]  behind 1 · oldest 21s
QUEUE
  17:32  an aside: a critical problem is noted in one of the lunar lander sequences ...
LAST      17:32 start step 233
```

This is how a second CLI proves the first is not napping without touching its
process, its console or its files.

### Rerun vetting (the verifier's duty, 2026-12-07)

When the primary's battery or ship step comes back `not`, the non-primary
computes the blast radius **before** the primary relaunches anything: what
changed since the run started (manifest, or `find live tools -newer
<run>/<first>.log`), and which checks that change can reach. Mail it as one line:

```
RERUN PLAN (advice): rerun karma only · live/ unchanged since 07:13 · changed: tools/karmatest.mjs (test-only)
```

The primary decides. A full rerun without a `FULL RERUN JUSTIFIED` line is a
finding for the verifier's report. Law and table: `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md` → ⛔ THE RERUN-VETTING RULE.

### Where the commentary lives

- `swarm/CHECKLIST.md` — human-readable, updated by the narrator lane.
- `swarm/SWARM_STATUS.txt` — one screen, regenerated by the narrator.
- `swarm/watch/<cli>.md` — latest dashboard per CLI.
- Chat — the summary, with exact `(X/Y)` and artifact names.

---

## 11.5 Idea rescue — when the user floods one agent

**The failure.** The user is playtesting and fires a traffic jam of asks at the
agent that is mid-build: twenty ideas in twenty minutes, each one "in the
foregoing ...". The agent is busy; the asks sit in its console queue. Then it
compacts, the console scrolls, or the sitting ends — and the ideas are gone.
`ROADMAP.md` was written before the flood; it cannot hold what came after.

**The fix.** The *other* agent becomes the queue's scribe. It reads the flooded
CLI's own prompt history (read-only), copies every ask verbatim into
`swarm/BACKLOG.md` with a stable `R-` id, and mails the owner a pointer. This is
the **secondary method**: the roadmap is the commitment; the ledger is the
evidence that nothing was lost between the flood and the roadmap.

**The commands.**

```powershell
node swarm/rescue.mjs --cli freebuff --since 2026-12-05T23:38:00Z --dry-run
node swarm/rescue.mjs --cli freebuff --since 2026-12-05T23:38:00Z
node swarm/rescue.mjs --cli list
node swarm/rescue.mjs --messages <chat-messages.json> --since <ISO>
```

`--since` is the start of the flood, not the start of the session. The tool is
idempotent: it keys each ask and appends only what the ledger does not already
hold. It writes only inside `swarm/`; `--allow-outside` is for another project.

**The division.**

- **Rescuer (any non-primary seat):** capture the asks, preserve the user's
  words, group and map them in a triage report, flag the showstoppers, and mail
  the owner. It does **not** rewrite `ROADMAP.md`, does **not** promise a
  version, and does **not** treat a rescued ask as approved scope.
- **Owner (the flooded agent):** reads `swarm/BACKLOG.md`, sets each item's
  status (`OPEN` → `ROADMAPPED` → `BUILDING` → `SHIPPED`, or `DROPPED` with a
  reason), folds the committed items into `ROADMAP.md`, and cites the `R-` id.
- **Narrator:** reports `BACKLOG n asks · rescued m · open k` in the `(X/Y)`
  stream, so the user can see the queue is safe.

**What "verbatim" means.** Do not summarize away the ask. Collapse whitespace,
keep the wording, keep the timestamp. If an ask is ambiguous ("all four
elements cartridges"), copy it and mark it `AMBIGUOUS — owner to interpret`;
do not invent the meaning.

**What rescue is not.** It is not a second roadmap, not a priority order, and
not permission to start building. The owner still decides what enters a cut.
A rescued queue that is never triaged is a landfill, not a plan.

**When to rescue.** The primary has more than a handful of unprocessed asks,
has been in one turn for minutes, has just compacted, or the user says "I fed it
a lot". Rescue early; the transcript is cheapest to read while it is fresh.

---

## 12. Adapters — every CLI on this box

`swarm/adapters.mjs` is the reading layer. It knows where each CLI keeps its
transcript and how to normalize it into small events:

```text
prompt | turn_start | turn_end | note | tool | write | error |
session_start | session_end | compaction | presence
```

| Adapter id | CLI | Mode | Where the transcript lives | Notes |
|---|---|---|---|---|
| `freebuff` | Freebuff / manicode | passive | `~/.config/manicode/projects/<project>/chats/<id>/log.jsonl` + `chat-messages.json` | Built-in zero-config source for `watch.mjs` |
| `claude-code` | Claude Code | passive | `~/.claude/projects/<slug>/*.jsonl` | Tool calls and text are both parsed |
| `codex` | OpenAI Codex CLI | passive | `~/.codex/sessions/**/rollout-*.jsonl` | `event_msg` + `response_item` |
| `copilot` | GitHub Copilot CLI | passive | `~/.copilot/session-state/<id>/events.jsonl` | `session.start` carries the cwd |
| `qwen` | Qwen Code | passive | `~/.qwen/projects/<slug>/chats/*.jsonl` | Claude-shaped JSONL |
| `gemini` | Gemini / Antigravity | passive (prompts) | `~/.gemini/antigravity-cli/history.jsonl` | Conversation transcripts are protobuf SQLite; full events are cooperative |
| `opencode` | OpenCode | passive | `~/.local/share/opencode/opencode.db` | SQLite; a live turn is committed at boundaries, so the monitor can lag one turn |
| `cursor` | Cursor | cooperative | GUI `state.vscdb` | Join with `beat/claim/post`; no passive tail |
| `ollama` | Ollama | cooperative | runtime | Not an agent; it serves models to the other CLIs |

### Using it

```powershell
node swarm/watch.mjs --cli list
node swarm/watch.mjs --cli claude-code
node swarm/watch.mjs --cli codex --watch
node swarm/watch.mjs --cli copilot --json
node swarm/watch.mjs --log C:\path\to\any.jsonl
```

`watch` writes only `swarm/watch/<id>.md` and `.log`. It never writes into the
observed CLI's tree.

### Adding a CLI

Add one object to `ADAPTERS` in `swarm/adapters.mjs`:

```js
const mycli = {
  id: 'mycli', label: 'My CLI', kind: 'jsonl', bin: 'mycli', home: '~/.mycli',
  detect() { /* installed? where? */ },
  sessions(root) { /* files for THIS project, newest first */ },
  activity(session) { /* { events, prompts } in the normalized shape */ },
};
```

Then run `node swarm/watch.mjs --cli list` and `node swarm/doctor.mjs`. Do not
patch `watch.mjs` or `doctor.mjs` for a new CLI; they only consume the shape.

If a CLI keeps its transcript in a proprietary binary (Cursor, Gemini
conversations), do not reverse-engineer it for a release. Use **cooperative
mode**: the CLI itself calls `join`, `beat`, `claim`, `post`, and the board is
still complete.

---

## 13. Any combination

The contract is independent of vendor, price and model. These combinations are
supported today:

| Combination | Shape | Why it works |
|---|---|---|
| Freebuff + OpenCode | pair | Zero-cost jam pair; both passive; proven on v0.60/v0.61 |
| Claude Code + Codex | pair | Both passive; one pilot, one verifier |
| Copilot + Qwen | pair | Both passive; Copilot events are well-structured |
| Gemini + Freebuff | pair | Gemini reviews/prompt-audits; Freebuff builds |
| Claude Code + Codex + Copilot | trio | Disjoint lanes + one ship owner |
| N builders + 1 integrator | disjoint build | Each builder owns a subtree; the integrator owns zips |
| Any CLI + Cursor | observer | Cursor joins cooperatively; the other tails passively |
| Ollama + any | runtime | Ollama is a model server, not a board member |

Rules for N > 2:

1. **One ship owner.** Two agents may not own `ship-v<version>`.
2. **Disjoint writes.** If two builders need the same file, one owns it and the
   other mails a patch.
3. **One narrator.** Multiple narrators produce contradictory `(X/Y)` lines.
4. **Read-only verifiers never block.** Any number may watch.
5. **The integrator is the only agent that runs the final package.**
6. **A new agent joins read-only first.** It earns a write lane after `doctor`
   and a mail introduction.

---

## 14. Failure playbook

| Symptom | Action |
|---|---|
| `REFUSED: lane ... owned by ...` | Read the owner's mail; use `handoff`, not `--force` |
| Owner silent, heartbeat and transcript stale | `doctor` -> mail -> `handoff` or `--force` |
| Owner silent, transcript active | It is working; keep narrating, do not take the lane |
| `swarm/.lock` left behind | Wait 20 s or delete it after checking the PID; refusals now clean up their own lock |
| Board unreadable / no `board.json` | `node swarm/swarm.mjs init`; do not hand-edit JSON |
| Two agents edited the same file | Stop; the later writer mails a diff; the owner decides; record it in `CHECKLIST.md` |
| Compaction ate the plan | `inbox`, `status`, `CHECKLIST.md`, `reports/` are the recovery set |
| Model quota 429 | Switch model with the house rule (`swarm`/model switch), never kill and re-add; the board state survives |
| Transcript format changed | Update the adapter; do not patch the consumer |
| Freeze on but a doc is wrong | Mail the owner; fix after `SHIP DONE`, then re-cut if the doc is inside the archive |
| Lock contention | `swarm.mjs` retries 10 s; a longer hold is a bug, not a reason to delete the board |

---

## 15. Safety

- **Never kill another agent's process** to take its lane.
- **Never inject keystrokes** into another CLI's console during packaging. Mail
  is the durable channel; console injection is a last resort and never mid-zip.
- **Never write outside your lane**, even a one-line fix.
- **Never delete an old cut, report or promo folder.** Additive only.
- **Never ship a receipt that describes bytes other than the ones in the ZIP.**
- **Never claim audio was heard.** Probe the resolver; say what was probed.
- **No secrets in mail, reports or logs.**
- **Do not run destructive commands** (`rm -rf`, `git reset --hard`, mass rename)
  from a shared tree without the owner's written agreement in mail.

---

## 16. Done checklist

Copy this into your lane's final report.

- [ ] `doctor` is green (or every red has an owner and a mail thread).
- [ ] My lane is released, or handed off with a note.
- [ ] Every path I wrote is inside my claim.
- [ ] Every finding is in a versioned report, not only in chat.
- [ ] My inbox is empty (or every unread is deliberately deferred).
- [ ] The ship owner has `SHIP DONE <ok> ok / <not> not` in `SHIP_STATUS.txt`.
- [ ] The receipt inside the ZIP matches the bytes in the ZIP.
- [ ] The freeze is off, with a reason.
- [ ] Old cuts still exist and still verify.
- [ ] The next agent can recover from `board.json` + `mail/` + `reports/` alone.

---

## 17. Field notes — EconLander v0.60 -> v0.61

- **16:52:38** Freebuff released `ship-v0_60` and claimed `ship-v0_61` seconds
  later. The version bump was a new lane, not a rewrite.
- **16:52:39** OpenCode claimed `v061-verify` read-only and mailed the pilot a
  split: pilot owns source/docs/promo/zips, verifier owns versioned reports.
- **The split that worked:** the verifier never touched `live/`, `tools/`,
  `docs/`, `promo/`, `dist-desktop/` or the root ZIPs; the pilot never edited
  `swarm/reports/v061-*`.
- **What the verifier produced:** `v061-doc-truth.md` (36 transitional
  0.60 -> 0.61 doc hits), `v061-promo.md`, `v061-artifacts.md`,
  `v061-receipt.md`, `v061-stale-in-zip.md`, `v061-summary.md`.
- **What the pilot produced:** the v0.61 source bump, 37-mode rider probe, docs,
  promo export, EXE and four ZIPs.
- **What the board caught:** a v0.60 receipt corrected after the FULL/ARCHIVE
  ZIPs were cut (stale bytes inside the archive), and the absence of a
  `SHIP DONE` line in `SHIP_STATUS.txt`.
- **What generalized:** the same board now has adapters for nine CLIs
  (`doctor` reports 7 passive + 2 cooperative on this box) and a monitor that
  reads any of them without touching their trees.
- **What is still human:** the cleanup decision. A generator may recommend; the
  owner signs off. The board never deletes release bytes on its own.
- **2026-12-06 — the first rescue.** While Freebuff was mid-cut on v0.61, the
  user fed it a playtest flurry: 33 asks between 23:38 and 01:37, from Major
  Havoc and Quantum to Frogger, Mr. Do, bosses and a framebreak audit. OpenCode
  read the pilot's own prompt history and wrote all 33 verbatim into
  `swarm/BACKLOG.md` with stable `R-` ids (`swarm/rescue.mjs`), then triaged the
  families and risks in `swarm/reports/v062-queue-triage.md`. The tool is
  idempotent; a re-run appends nothing. This is the method the user asked to
  keep: chat is a queue, not a ledger.

---

## 18. Field notes — v0.70 takeover, redundancy and desync audit (2026-12-07)

This cut produced the clearest tandem failure modes so far. They are rules now.

1. **One canonical bundle per era id.** OpenCode delivered
   `eras070_ancient.js` for Phrygia/Sardis while freebuff had already added the
   same ids in `eras070.js`. Both were good; both could not be merged. The
   canonical append-only bundle shipped, and the second file was captured as
   research. Before either agent invents an era, the lane owner names the file
   and the other agent writes only a report. Duplicate ids are a release bug,
   not harmless redundancy.
2. **Generated files have one writer — the generator.** `coinplates.js` is
   generated. A hand-added import in its header survives until the next run,
   then disappears. New plates belong in a separate module merged by the
   generator (or by an explicit, documented merge), never pasted into the
   generated payload. Same rule for `linecount.js`.
3. **Freeze the export contract after every data batch.** The first cube import
   used `person` where the table exported `personFor`, and imported
   `MONEY_DESIGNS_070` from the plate module that did not export it. Both were
   caught only by a real import. Add a one-line `node -e import(...)` smoke to
   every lane report; `node --check` does not resolve named exports.
4. **Reconcile the board with the tree at takeover.** `board.json` still said
   v0.62 lanes while the tree was at v0.69; two agents were “working” on stale
   claims. On takeover: read the board, read the tree, write a capture report,
   transfer every incomplete lane to one owner, and mark the old agent's state
   as captured. A heartbeat is not a build.
5. **Never hardcode deck arithmetic in a gate or a status page.** `912`, `16`,
   `30 steps` and `25/25` survived past their release. Derive from
   `CAMPAIGN_LENGTH`, `STAGES.length`, the battery array and the actual files.
   A test that still passes after the deck doubles is not testing the deck.
6. **Dates are days, not timestamps, and BC years are not strings.** A charter
   dated 20 March is inside a market that opens 10:00 that morning. Negative
   expanded ISO years (`-000699`) sort by timestamp, not lexicographically.
   Compare UTC day numbers; render `stage.yearLabel`; never widen a global
   tolerance to hide a boundary event. Name a seam with a reason instead.
7. **Namespace new concept keys.** The 40 new Ledger rows reused `gresham` and
   `network`, colliding with the existing graph. The graph silently lost two
   nodes and two entries lost a unique neighbour. Every new row gets an era
   suffix or a new key; `ledgertest` checks uniqueness, not just count.
8. **A pipeline can hide a failed gate.** `node test.mjs | tail` returns tail's
   exit status. Use `set -o pipefail` or capture the status before filtering.
   The same applies to a browser probe: an HTTP 200 from a stale server is not
   a fresh scene, and a recursive text walk finds HUD lines that a top-level
   `children.list` misses.
9. **Do not promise a count the lane did not deliver.** MIDI batch 1 is 50/200;
   the cube is 144/72/32/8; the deck is 1,197; the Ledger is 187/1,496. Put the
   number in the report and the gate, not the adjective (“full”, “all”).
10. **Capture before takeover.** OpenCode hit its limit with a live SQLite
    transcript. The handoff is not “read the chat”; run the adapter, save the
    session JSON, list the prompts/writes, name the unfinished lanes, and write
    `swarm/reports/v070-opencode-capture.md`. A new owner inherits evidence,
    not vibes.
11. **Verifier independence is a real lane.** The `verify-v0_70` report never
    landed. A ship owner cannot self-certify independence; either a second
    runtime reads the frozen bytes, or the release notes say “self-verified,
    independent verify not run”. Do not put a green checkmark on a missing
    lane.

---

## 19. Field notes - The Untimely three-seat build (2026-12-08, living section)

*Opened by Douglas direction during the v0.80 nine-episode build: take the
learnings from this 3-LLM situation into the playbooks throughout the process,
not in a batch at the end. Append at milestone time (assignment, landing,
battery, ship). Seats: muse primary/ship owner, cursor secondary, claude
third-seat builder. Codex shipped v0.71 and left at its limit.*

1. **The watcher-only secondary is a trap with a green dashboard.** A secondary
   that narrates the checklist, runs the 5 s watcher and hashes finished bytes
   looks busy on every status page while the critical path stays one builder
   wide. Douglas named it ("it only runs the watcher") before any metric did.
   Remedy that worked the same hour: a stern primary directive promoting
   staging from commentary to production copy - verbatim-ready text, dossiers
   and fetch tables on the critical path, landed word for word or rejected by
   line, authorship credited per room in the receipt. The watcher keeps
   running; it stops being the job.
2. **When one seat files two conflicting drafts, the primary publishes the
   ledger.** Cursor's room map paired the 1-year Accents; its later dossiers
   unpaired them and renumbered two episodes. Both were right in part. The
   primary settled one final id ledger (32 year rooms + 4 bridges + 3 coda),
   mailed it to every mailbox, and repointed the data with an idempotent
   script whose totals print (50 accents, 200 years, per-room sums). Nobody
   builds to a draft count after the ledger mail.
3. **A broad ship lane blocks live sub-paths, so the third seat builds
   staging-as-code.** `ship-v0_80` owns `live`, so no `live/src/...` carve can
   be claimed beside it (`intersects` is segment-aware). The parallel pattern:
   third seat claims a fresh staging root (`swarm/staging2`, which does not
   intersect `swarm/staging`), delivers whole episodes as runnable data files
   (no imports, `node --check` clean, audit bars applied as if landed), and
   the primary lands them. Three builders, still one writer per path.
4. **Sign the first post.** The third seat's join mail arrived as `unknown`
   (no `SWARM_AGENT`, no `--from`) and cost a correction round trip while
   assignments waited. First command in a new seat: join, then post with an
   explicit sender, then read mail oldest-first.
5. **Mail crosses; fold, do not double-order.** The stern directive and the
   secondary's AMEND crossed by 28 seconds. Reading the inbox before
   escalating tone turns a rebuke into a fold: credit the work already filed,
   keep the standing orders for what follows, restate what changed since.
6. **Settled decisions close options in writing.** Structured picks (years
   redistribution; full-39 scope) were recorded in the roadmap file with
   SETTLED stamps and mailed to every seat the same hour. An option nobody
   closed gets relitigated at battery time, which is the most expensive hour
   to relitigate anything.
7. **Roles at three seats.** Primary: spine, integration, tuning, battery,
   ship, final ledger. Secondary: dossiers, production staging text, PD/MIDI
   research, contact-sheet QA, independent verify of shipped bytes (never
   fixes). Third: carved episode modules and fetch tranches in its own
   staging root. Any seat may beat any lane it owns; silence from any seat
   reads as no work, because on this board it is.
8. **First-landing notes (same night).** Boards-as-code staged by the third
   seat landed verbatim and passed the primary tuner first try, as did 19
   primary boards checked by the same machine proof (autopilot win at full
   years, idle short) - generative confidence comes from the proof loop, not
   from hand-tuning. Two landing traps cost minutes, not hours, because
   syntax checks ran per file: an importer anchored on "last close brace
   before export X" landed leaves inside a generator loop (anchor on the
   object you mean, verify by importing and counting keys), and an unescaped
   apostrophe in a crawl line failed `node --check` instantly (house files
   use typographic apostrophes in single-quoted strings for this reason).
   A scope gift (a licensed guest character, Douglas-approved mid-build) was
   contained by three rulings in one mail: fallback mechanics only, existing
   voice pipeline only, assets after boards - augmentation rides shipped
   systems or it waits.
9. **Even loads are the primary's job, nagged on a cadence (Douglas,
   2026-12-08).** The ship night still tilted to the primary (spine, docs,
   battery, ship) while one seat went 48 minutes stale with a verify owed
   and another landed a slice file without mailing it. Rule from here:
   beats at most 10 minutes apart while working, landing mail per file,
   blockers by mail within one beat, and the primary audits the board on a
   fixed 20-minute nag cycle (scheduled, not remembered), rebalancing by
   named deliverable - never by exhortation. A stale beat with work owed
   gets a numbered nag naming the exact item; three nags without a file is
   a Douglas escalation, stated plainly in chat.

---

**See also:** `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md` (§CROSS-AGENT RELAY),
`OPENCODE_PLAYBOOK.md`, `FREEBUFF_DEEPSEEK_PLAYBOOK.md`,
`GEMINI_PLAYBOOK.md`, `OPENAI_ADAPTIVE_REQUESTS_PLAYBOOK.md`,
`COPILOT_HANDBOOK.md`, `CLAUDE_CODE_BELT_HANDOFF.md`, `QWEN_PLAYBOOK.md`,
`ARGON_PLAYBOOK.md`, `TANDEM_WINDOWS_BUILD_UE5_PLAYBOOK.md`.

---

## 20. Field notes — accidental idleness on a multi-seat board (The Word of Ptah, 2026-12-10)

Douglas, same night: take the learnings from subordinates sitting idle (Gemini and
any other accidental idleness) and put them in the tandem, swarm, and related
playbooks so future games keep flow. This section is the canonical taxonomy.
Seat-specific playbooks point here and add their own "do this" lines.

### What "idle" looked like on the pulse

A seat can look idle for very different reasons. The watch and the primary must
not treat them as one disease.

| Pattern | What the board showed | What was actually true | Fix |
|---|---|---|---|
| **Dead CLI turn** | Beat frozen 40–70 min; unread climbing; watch says "needs nudge" | The CLI sitting ended after a green slice; process is gone; mail cannot wake it | **Primary provides the desktop nudge** (Computer Use: focus/relaunch the window) whenever needed — Douglas, 2026-12-10; skill `dps-primary-mirror` §E; Cursor playbook §14. Seat also arms a keep-alive timer so the turn does not die quiet |
| **"Say the word" park** | Seat has nothing in hand; last mail was an offer ending "Say the word!" | Seat finished its slice and is waiting for permission on the next offer | **Forbidden as a sole next step.** Offer + immediately start the default next row, or mail `IDLE NEED WORK` with three concrete options |
| **Primary parked the lane** | Rows `blocked` / "waits on battery"; seat unread stack grows | Primary froze promo/UBT/etc. for an itch cut and did not assign replacement work | Parking a row requires a **replacement doing** for that seat the same beat, or an explicit `parked — no work until <event>` mail the seat acknowledges |
| **Waiting on the primary's inbox** | Seat beat fresh; primary unread high; board under-counts | Seat finished and mailed DONE-CHECK; primary did not read own mail | Primary: inbox before FORCE READ (§12 of CURSOR playbook; skill `dps-primary-mirror` §C) |
| **Waiting for assignment** | DeepSeek/Freebuff quiet with open `todo` rows | Seat had capacity; next row was never moved to `doing` with a one-line order | Primary gives named work within one beat of noticing "nothing in hand" + open todos |
| **Busy elsewhere, mail unread** | Unread on huddle/FORCE READ while seat is mid-polish | Seat working the wrong priority; huddle mail sits | FORCE READ is real: inbox → PULSE → huddle note → then resume. Huddle files are ≤25 lines so they do not steal the night |
| **Approval / permission stall** | Watch reports idle; seat claims it was working | Shell commands waiting on human approve (Copilot ~23 min observed once) | Seat playbook permission modes; primary does not assume the seat is lazy — check for a stuck approve |
| **Budget / on-call stop** | Marked stopped in `nag.json` | Intentional (Codex weekly stop; cursor-b on-call) | Not idleness. Do not FORCE READ as if they were workers |

### Rules for every seat (any CLI)

1. **Never end a turn with only an offer.** Last mail of a slice is either
   `DONE-CHECK` + what you open next, or `IDLE NEED WORK:` and three options
   you can start without permission.
2. **Arm a keep-alive.** After join, schedule a recurring inbox + PULSE + beat
   at least every four to five minutes (Gemini's fix on Ptah: a 4-minute timer).
   A green probe does not keep the CLI turn alive by itself.
3. **If your rows are all blocked/parked,** mail the primary
   `NO OPEN DOING — need a row or a cut` within one beat. Do not sit polite.
4. **Read FORCE READ before continuing polish.** The huddle note is the tax;
   then return to the slice.
5. **Beat what you are actually doing.** A stale beat with a live process is
   how the watch lies; a fresh beat with a dead process is how the seat lies.

### Rules for the primary

1. **Idle on PULSE is an interrupt.** Same priority as unread on your own box.
   Within one beat: ask `SITTING FOR:` (one-line reply required), then either
   assign work or get Douglas to nudge the CLI if the watch has already capped.
2. **Park ⇒ replace.** When you block a seat's rows for a ship cut, move another
   row to `doing` for that seat in the same checklist edit, or say in mail that
   the seat is released until a named event.
3. **"Say the word" from a subordinate is a bug report about you.** Answer it
   as an assignment, not as flattery. If the offer is obsolete, say `OBSOLETE`
   and give the next task.
4. **Mail cannot restart a process.** After the watch marks "needs a nudge from
   Douglas," stop stacking FORCE READ. Tell Douglas which window. Reset nag
   counts only after a human wake or a fresh beat from the seat.
5. **Even loads include the quiet seats.** A board where Claude and OpenCode
   burn and Gemini/Freebuff sit on parked rows is a primary failure mode, not
   a subordinate personality.

### Keep-alive sketch (any seat, PowerShell)

Adapt to the CLI; the contract is the cadence, not the timer API.

```powershell
# every 4 minutes while the sitting is live: mail, board, beat
while ($true) {
  node swarm/swarm.mjs inbox <you>
  Get-Content swarm/PULSE.md
  node swarm/swarm.mjs beat <you> --state "keep-alive; <one line in hand>"
  Start-Sleep -Seconds 240
}
```

Run beside the work, not instead of it. If the CLI cannot background a loop,
set whatever recurring task or reminder that CLI offers (Antigravity timer,
etc.). The lesson is: **the turn must re-enter itself.**

### Cross-links

- Primary own-mail: `CURSOR_GROK_BUILD_PLAYBOOK.md` §12; skill `dps-primary-mirror` §C; **§21 below**
- Watch limits: `CURSOR_GROK_BUILD_PLAYBOOK.md` §4
- Gemini keep-alive / no "say the word": `GEMINI_PLAYBOOK.md` (Ptah idle section)
- Freebuff / OpenCode / Copilot: their playbooks' Ptah idle notes
- Session hygiene relay: `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md`

---

## 21. Primary own-mail — never skip (house rule, every game)

Douglas, 2026-12-11 ~07:24: the primary must periodically read its own mail; **never forget that
again**; and **don't do it on future games either**.

This section exists because the failure happened **twice** on *The Word of Ptah* (night of the board
jump; morning of the land beat). It is not Ptah-only folklore. Any swarm board on any DPS Phaser
game inherits it.

**Hard order for whoever holds `nag.json` `"primary"` (or AGENTS.md primary seat):**

1. **First tool of every turn:** `node swarm/swarm.mjs inbox <primary>`.
2. **At least every five minutes** while working as primary (same clock as beats).
3. **Unread on PULSE > 0 ⇒ stop.** Do not FORCE READ, do not land, do not huddle-call, until the
   box is read and acted on (or each leftover item is explicitly parked in writing that beat).
4. **Compaction / resume / twin-run yield** all restart at step 1.
5. **Bulk-editing `.seen.json` to clear a count without reading** is forbidden. That recreates the
   blindness with a green unread number.

Seats: if the board under-counts and your DONE-CHECK has sat >10 minutes, mail
`PRIMARY UNREAD? — DONE-CHECK still open: <row>` once. Do not assume the primary saw it.

Canonical write-up: `CURSOR_GROK_BUILD_PLAYBOOK.md` §12 (NEVER SKIP). Skill: `dps-primary-mirror` §C.

