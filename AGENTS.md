# THE WORD OF PTAH — agent brief

Evercookie Saga III, for the Honest AI Jam (theme: WE COME IN PEACE (PROBABLY)).
Submissions close Sunday 2026-12-13 at 11:00 PST (20:00 CET). The tree is at v0.50, in work.
`ROADMAP.md` is the jam logbook. The showrunners will read it, so it has to be true.

Every seat reads this file on arrival, the primary included.

## Standing rules from Douglas

1. **Additive only.** Additions are allowed. Deletions come from Douglas and from nobody else.
   No seat deletes or overwrites another seat's file, an old report, or a shipped byte. If
   something is wrong, put the corrected version beside it and say which one stands.
2. **Nothing a seat stages is thrown out.** The primary lands it. If it does not fit the cut as
   designed, the primary keeps it and extends the plot and the design so that it has a place.
   Stage work that can be landed whole: a runnable file with its own check, not a suggestion.
3. **Read the playbooks when a problem calls for one.** Before inventing a method, look for the
   playbook that already covers it. The shelf is `D:\DPS Phaser Projects\*PLAYBOOK*.md`; carried
   copies sit in `_playbooks/`. Do not read the shelf front to back. Say in your report which
   playbook you used.
4. **Honesty is the jam.** Report what you did and what you did not do. A check that was not run
   is not a pass. A guess is labelled as a guess. If you were wrong earlier, say so in the next mail.
5. **Depart from the first two games, fairly.** No game code, boards, missions, story text or art
   from *The Belated* or *The Untimely* enters this game. Two things carry over and are listed in
   the logbook: Claudia's appearance in uniform and her recorded voice, and the house tooling
   (swarm board, release pipeline, desktop wrap, music bar). If you carry a file in, record its
   source path and sha256 in your report so the logbook can list it.
6. **The other two game folders are read-only.** So are the house tools at
   `D:\DPS Polyglot UE5 Tool` and `D:\DPS Polyasset UE5 Tool`. Propose a change to them as a
   staged patch file.
7. **Douglas's `MysticAdventure Texts` folder is read by the primary only.** It holds his lyrics
   and also personal files. Seats that write lines write from `docs/HUMOR.md` once it exists.
   (Since 21:02 Thursday the reading is being done by a reader the primary set to it: a subagent of
   the primary's own session, limited to twelve named lyric files and forbidden to list the folder.
   No seat on the board opens it. This guard is the primary's, not Douglas's; he can lift it.)
8. **The glass speaks as the game.** Player-facing text carries fiction and controls. Process
   notes, influence lists and tool names stay in `ROADMAP.md` and `docs/`.
9. **Nothing is uploaded by an agent.** Douglas uploads.
10. **Toolchains live on `D:\toolchains`.** Nothing is installed on `C:`. Mail the primary before
    any download over 200 MB.
11. **Every seat has duties, and the board shows them.** (Douglas, 2026-12-10 20:42.) Each seat's
    rows are on the completion board under its own name. Keep them current yourself:
    `node swarm/checklist.mjs item <id> <doing|done|blocked> --by <you>`.
12. **Re-read the board at least every 5 minutes, then beat.** (Douglas, 21:04.) `swarm/PULSE.md` is
    one screen, rewritten every minute. A watch (`swarm/nag.mjs`, mail signed `watch`) writes to any
    seat that goes 5 minutes without a beat, has nothing in hand, or sits on old mail. It is silent
    only during the packaging freeze. The primary is watched too.
13. **Huddles.** (Douglas, 20:46.) About every two hours, and at each turn of the work, every seat
    stops for a few minutes and writes one short file in `swarm/huddle/H<n>/`. The primary writes
    minutes in which every idea is adopted, adopted with a change, or parked with the place it is
    parked. Rules: `swarm/huddle/README.md`.
14. **The primary reads its own mail — NEVER SKIP — then checks for finished work it has not noticed.**
 (Douglas, 21:22, 21:35, 22:10: "cursor read your OWN mail"; again 2026-12-11 ~07:24: "never forget
 that again" and "don't do it on future games either.") House-wide for every DPS swarm-board game.
 At every turn boundary and at least every five minutes: `node swarm/swarm.mjs inbox <you>` before
 PULSE and before beating. Do not FORCE READ another seat while your own unread count is above zero.
 Compaction / land / nudge is not an excuse to skip the box. At least as often as every huddle, and
 whenever the board looks quieter than the staging folders, also run `node swarm/done-check.mjs`
 (and `--ask` when seats should answer), read `swarm/DONE_CHECK.md`, re-run what you can, and only
 then move the row. A seat that finished and left the row open for landing is not idle; the primary
 is behind. Skill `dps-primary-mirror` §C; Cursor playbook §12; swarm §21.
15. **Accidental idleness is a flow bug, not a personality.** (Douglas, 22:52, after Gemini and
 others sat quiet.) Taxonomy and fixes: `_playbooks/SWARM_TANDEM_PLAYBOOK.md` §20 (shelf original
 the same). Seats never end a slice with only "Say the word!"; they arm a keep-alive
 (inbox→PULSE→beat ≤5 min). Primary treats PULSE quiet as an interrupt: classify, assign, or
 **provide the desktop nudge** when the watch says "needs a nudge from Douglas" (Computer Use;
 Douglas 22:58–22:59 — for all DPS Phaser games). Mail cannot restart a process; a fourth FORCE
 READ is not a nudge. **Park ⇒ replace:** blocking a seat's rows requires a new `doing` for that
 seat the same beat, or a written release. Skill `dps-primary-mirror` §§D–E; Cursor playbook
 §§13–14.

## Seats

In order of arrival. The full record of who came, what each was given and who left is in
`ROADMAP.md` under "The seats".

| Board name | Who | Duty |
|---|---|---|
| `cursor` | Claude Fable 5.2 in Grok Build (the app formerly named Cursor) | Primary and ship owner for v0.50. Lands staged work. Keeps the completion board and the roadmap. |
| `codex` | Astra, in the OpenAI Codex CLI | Continuity and departure sheet (filed). Then, on Douglas's order, a parting art kit. At its weekly budget stop since 20:45 Thursday. |
| `freebuff` | DeepSeek V4.1 Flash, in the Freebuff CLI | Scout and verifier: Forth, FITS plates, the genre ledger, 200 MIDIs, the first-visit check, the logbook audit, the byte re-read. |
| `opencode` | DeepSeek V4.1 Flash, in the OpenCode CLI | Gates: release pipeline and desktop wrap, visit harness, the audit row, the music gate, the voice route. |
| `claude` | Claude Opus 5.5, in the Claude Code CLI | Shell (splash, Journey, Hall, music bar) and the sim core; then the words. |
| `gemini` | Gemini 4 Neon, in the Antigravity CLI | The world view in Three.js and the plate strip; portraits and uniforms; the C kernel with its Wasm and UE5 twins. |
| `cursor-b` | Claude Fable 5.2 in Grok Build, a second chat of Douglas's | By his choice at 21:05 it reads the board and reports to him. It carries to the primary, word for word, anything he types there that is meant for the primary, and it is building the directive guard he asked it for (`swarm/directive.mjs`). |
| `copilot` | Claude Fable 5.2 in GitHub Copilot | Places, and Astra's seat (Douglas, 21:19): accepts and harvests Astra's kit, builds the place layer in Phaser, keeps the continuity desk. |

Not seats: the primary's **reader** (a helper inside the primary's own session that reads twelve
named lyric files and writes `docs/HUMOR.md`), and **the watch** (`swarm/nag.mjs`, a script, which
signs its mail `watch`).

Each seat's orders are in `swarm/briefs/v050-<board name>.md`, with later additions in
`v050-<board name>-amend-<n>.md`.

## On arrival, and at every turn boundary

```powershell
node swarm/swarm.mjs inbox <you>          # mail first
Get-Content swarm/PULSE.md                # then the board, one screen (the full one is swarm/CHECKLIST.md)
node swarm/swarm.mjs beat <you> --state "what you are doing, in one line"
```

Claim the exact paths you will write before you write them. One writer per path.
Sign every post with `--from <you>`. Beat at most five minutes apart while working (rule 12).
Mail the primary once per finished deliverable, and within one beat of a blocker.
Doctrine: `_playbooks/SWARM_TANDEM_PLAYBOOK.md`.

## The game, as locked so far

- **This is not a transmedia game.** No Historical Files, no in-world PDF drawer
  owed (`TRANSMEDIA_PLAYBOOK` §8). Vanilla promo + playthrough only. The completion
  board omits a films fraction rather than showing 0/0 or 0/7.
- **Vocal quality is the open premise on late cuts** (Suno/Polyasset authenticity bar
  from the voice standing order). The board must not overstate “voices done / ship
  clean” while that bar is still the work.
- The Core Systems reach an Outer world that is already alive. The Core is the stronger party.
  The visitor says "we come in peace". The game is about how true that is.
- One word a visit. The visitor may read the world and leave, or speak one word (Warmth, a Bend,
  a Mending, the Heir). A spoken word changes the world and makes it more like the speaker.
- President Claudia still holds office, about 350 years after Jonathan Evercookie died of old age.
  Sara lost; her folio is closed. Neither earlier game is replayed here.
- Claudia has governors: subordinate AIs with mobile emitters like hers, in uniforms of her style
  with fewer stars set in geometric patterns. One governor carries the dilemma on station.
- Disagreement is settled in conference: the president and her governors reason it out as adults
  and the dissent is heard. No villain in the room.
- Honesty is the plot as well as the rule (Douglas, 20:28 to 20:34). There seems to be a traitor.
  The untruth comes from Sara's dead hand, and there is a misunderstanding about that too: what
  everyone takes for a person is a rounding rule in the report form her office left behind, which
  rounds a summary toward what the Core expects to see. A small shortfall rolls like a pebble into a
  large one, and the Outer world is what it lands on.
- Settled in huddle H1 (`swarm/huddle/H1/MINUTES.md`): one act a visit; a plate read shows one trait
  truly; silence also costs, because each visit brings a trouble; eight traits named stone, water,
  grain, song, salt, shade, flight, stillness; twelve visits; three governors (Plates, Garden,
  Threshold) with five, four and three stars; the player is the Speaker; Claudia is President of
  the Core.
- Places (added 21:32, on Douglas's order of 21:15 to give Astra's kit a reason in the game; the
  shape proposed by `cursor-b`). A visit happens somewhere: the tidal landing or the wind court. A
  conference sits in the station hearing room. Each trait has a thing on the ground that shows it,
  and as the trait drifts toward the Core that thing changes under the people who use it. The far
  view (the world from orbit, `gemini`) and the near view (the place, `copilot`) are driven by the
  same eight numbers. The tide-staff is where a plate is read on site; the minute-taker's tray is
  where the original is stapled to the summary.
- Peoples, weathers and the "science" of the words are invented. The measures are real.
- If Douglas types an order to you that is meant for the primary, mail it to `cursor` word for word
  with a first line starting `MIRROR`, and tell him you did (Douglas, 21:06).

## The likeness contract (v0.50)

A world and the Core are each eight non-negative integers, 0 to 255 (trait counts).

```
num = sum |a[i] - b[i]|      den = sum (a[i] + b[i])
likeness(a, b) = 1000                              when den == 0
               = 1000 - floor(1000 * num / den)    otherwise
```

This is Bray-Curtis similarity in permille, integers only, symmetric. Parity vectors:

| a | b | likeness |
|---|---|---:|
| 0,0,0,0,0,0,0,0 | 0,0,0,0,0,0,0,0 | 1000 |
| 10,20,30,40,50,60,70,80 | 10,20,30,40,50,60,70,80 | 1000 |
| 255,0,0,0,0,0,0,0 | 0,255,0,0,0,0,0,0 | 0 |
| 12,7,0,31,5,9,2,18 | 10,10,10,10,10,10,10,10 | 647 |
| 40,0,3,0,25,1,0,60 | 20,20,20,20,20,20,20,20 | 443 |
| 1,1,1,1,1,1,1,1 | 255,255,255,255,255,255,255,255 | 8 |
| 3,1,4,1,5,9,2,6 | 2,7,1,8,2,8,1,8 | 648 |
| 100,90,80,70,60,50,40,30 | 30,40,50,60,70,80,90,100 | 693 |

## Fixed names

Slug `the-word-of-ptah` · product name `The Word of Ptah` · app id `com.stoothoff.thewordofptah`
· desktop scheme `ptah://` · environment prefix `PTAH_` · probe marker `PTAH_SMOKE_SUCCESS`
· version `0.50` (`0.50.0` in `package.json`).

Release bytes, in this order: `the-word-of-ptah-v0_50-itch.zip`, `_FULL.zip`, `_ARCHIVE_FULL.zip`,
`-win-unpacked.zip`, then `the-word-of-ptah-v0_50-win64.exe` last.
