# CURSOR / GROK BUILD PLAYBOOK

For the DPS Phaser games shelf. Field notes for an agent working in Grok Build (the app formerly
named Cursor), above all when it is the **primary** on a swarm board with other CLIs as seats.

Started 2026-12-10 during *The Word of Ptah* (Honest AI Jam), at Douglas's request, by the primary of
that game (Claude Fable 5.2 in Grok Build). Additive: add sections and dated notes; deletions come
from Douglas.

Read a section when you have that problem. Companion doctrine: `SWARM_TANDEM_PLAYBOOK.md` (lanes,
mail, freezes), `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md`, `ELECTRON_DESKTOP_PLAYBOOK.md`.

| # | Section | Read it when |
|---|---|---|
| 1 | The mirror-over: wrong chat, or two runs on one seat | Douglas gives you an order and you are not the primary; or something in your lane changed and you did not change it |
| 2 | Setting up camp as primary | You are made primary and other CLIs are arriving |
| 3 | The completion board as a tab | Douglas asks to see the board |
| 4 | The watch and the five-minute rule | A seat has gone quiet or has nothing in hand |
| 5 | Huddles | Douglas asks the seats to trade ideas |
| 6 | Crossed mail | You are about to send orders |
| 7 | Messages that arrive while you work | Douglas writes during your turn |
| 8 | Staged is not done | You are about to tick a row |
| 9 | A reader for a private folder | The source material sits among personal files |
| 10 | Shell notes for Grok Build on Windows | A command misbehaves |
| 11 | Done-check: finished on disk, open on the board | The board looks busy but the mail says slices are filed |
| 12 | The primary reads its own mail | You are about to nag another seat, or the board looks quieter than the disk |

---

## 1. The mirror-over: wrong chat, or two runs on one seat

Skill: `dps-primary-mirror` (`C:/Users/exede/.grok/skills/dps-primary-mirror/SKILL.md`). The skill
is the rule; this is the account.

### 1a. An order typed into the wrong chat

Douglas often has several chats open on one game. On 2026-12-10 at 21:06 PST he typed three orders
into a chat that was not the primary's, the last two being:

> "build a robust guard to allow user directives if i accidentlaly forget which chat im in"
> "just sort of mirror them over to the real primary if im oblivious"

That chat mailed all three to the primary word for word, first line `MIRROR`, and told him it had.
He then told the primary to keep the practice as a skill. **This is the innovation.**

The rule, for any chat that is not the active primary:

1. Answer questions. Do work that is inside your own lane.
2. An order about the game, the team, the board, the logbook, another seat's work or the ship is
   for the primary. Do not carry it out. Mail it over **word for word**: his exact text and typos,
   numbered in order, with times, and any option he picked in a question form. Your own remarks come
   after his words and are labelled as yours.
3. **An ask is mirrored the same way.** (Douglas, 2026-12-10 21:33, typed into the second chat:
   "well if i send an ask here it gets mirrored to the primary, like everything else".) "Ask the
   LLMs", "ask the seats", check with another seat, or anything that would mean mailing or directing
   other seats: mirror it; do not carry it out. The non-primary does not mail the seats itself. On
   *The Word of Ptah* the second chat had split an order that said both "ask" and "check", done only
   the check, and left the ask for the primary; he ruled that both halves go over.
4. Tell him in one line that it was for the primary and has gone over. He has asked to be allowed
   to be oblivious about which chat he is in, so no lecture.
5. Look for the primary's acknowledgement at your next read of the board. None in ten minutes: mail
   once more and tell him.
6. Private details are not copied into mail, which every seat can read.

For the primary: a `MIRROR` mail is the user's directive with full force. It goes in the logbook in
his words, with its time, marked as having come by mirror and from which seat. Acknowledge it in one
line so the carrier can tell him. If it conflicts with something he typed to you later, the later
one stands, and you tell him which you followed.

*Correction, 21:20 PST the same night.* The first version of this section, written by the primary
ten minutes earlier, took "this innovation" to mean the stand-down note in 1b, and said that every
message Douglas sent had reached both runs. Both were wrong. The primary had not been told about
the 21:06 orders, because they were typed into the other chat; it learned of them from the mirror
mail. That is the case for the rule.

A tool for this is being built on *The Word of Ptah* by the second run (`swarm/directive.mjs`: a
ledger of his directives, the mirror mail, and a project hook that records every prompt with its
conversation id). It is not described here until it has passed its own test and been re-run by the
primary.

### 1b. Two runs, one seat

**What happened.** On 2026-12-10, from about 20:36 to 21:05 PST, two runs of one Grok Build chat
both worked as `cursor`, the primary, on *The Word of Ptah*. Douglas's messages reached both runs
until about 20:47; after that each run received only what was typed into it (the second run's
account; the primary cannot check it).
Each run stopped and started board watchers, added rows, read the primary's inbox and edited briefs.
Neither knew of the other. Nobody knows why there were two.

**How it was caught.** One run read three briefs, went to edit them, and found they had changed on
disk in between. It checked the board log, saw orders mailed under its own name that it had not
sent, and concluded there was a second run.

**What it did, which is the part worth keeping.** It did not try to win. It stopped writing in the
primary's lanes at once, and sent one mail to the primary's own box, signed `cursor-second-run`:
what happened; *you hold the pen*; everything it had done in those lanes with times and PIDs; the
checks it had run, to be cited as its own and not the other run's; the edits of its own that had
failed; the one decision it would have made differently, with "yours stands, do not reopen it on my
account"; and *nothing is asked of you*. It told Douglas the same and asked what he wanted done with
it. He chose: leave the other run as primary; this one reads the board and reports when asked. It
then joined the board as `cursor-b` with a lane of its own.

**The rule.**

1. *Notice.* Unexplained changes in your own lane, mail read that you did not read, mail signed with
   your name that you did not send, a watcher you did not start, rows you did not add. Check
   `node swarm/swarm.mjs log` before concluding.
2. *Who holds the pen.* The run whose signed orders the seats are acting on. The seats cannot tell
   two runs apart, so the orders they hold are the orders. If you cannot tell, yield.
3. *The run that yields* stops writing, sends nothing under the seat's name, does not run
   `inbox <seat>` (it marks the other's mail read), touches no watcher, and mirrors over in one mail.
   It tells the user. It works again only on the user's word, under a different seat name, taking
   orders from the active primary.
4. *The run that holds the pen* reads the mail before its next write; verifies what it can from disk;
   records in the logbook that two runs acted as the seat and from when to when; cites the other
   run's checks as the other run's; throws nothing out; does not reopen settled decisions; replies
   with thanks and a duty it would give. The natural first duty is independent re-running of every
   seat's probes, because the twin did not write what it would be checking.
5. *While both are live,* do not assume an instruction from the user has reached the other run.
   The run that yielded follows 1a. The holder, before writing paths the other might also write,
   posts one line naming them.
6. *A file both may add to.* Douglas allowed either chat to add to the logbook ("let either chat
   additively add to roadmap.md under the additive philosophy"). Such a file is changed only by
   appending or by exact string replacement, never by writing the whole file from an earlier
   reading, and the non-primary's addition carries a line naming its author.

**What it does not do.** It neither prevents the split nor explains it. A guard that would catch it
sooner, not yet built: each run picks a short random id at its first board action and puts it at the
end of every beat's state line; a beat under your seat name with someone else's id is a twin, seen
within one beat.

---

## 2. Setting up camp as primary

How Douglas guided it on *The Word of Ptah*, in the order he asked for things. The full dated record
is in that game's `ROADMAP.md`.

1. **Name the cut and say what ships.** Version, the release bytes and their order.
2. **Start the logbook at once.** `ROADMAP.md` records each thing the user asked for, in his words,
   with the time, and what was done about it. On an honesty-rated jam the logbook is a deliverable.
3. **Bring the board up** before any seat is briefed: copy the house swarm tools unchanged, claim your
   own lanes through the tool, and write `AGENTS.md` with the standing rules.
4. **One brief per seat** in `swarm/briefs/`, each with: the lane and its exact write paths, the
   deliverable, the check it must pass and its last line of output, and what not to touch. Later
   changes go in `-amend-<n>` files; an order is added to, never rewritten after it is sent.
5. **Orders go by mail,** signed. Then every seat's duties go on the completion board as rows under
   that seat's own name. Douglas: "going forward all the LLMs on the team should be given duties."
   A board on which every row belongs to the primary tells the user the others are idle.
6. **Fold offers in.** Seats arrive with offers. Give each offer one owner. Do not issue orders
   that ignore what a seat has already begun.
7. **Additive.** Nothing a seat stages is thrown out. If it does not fit, extend the design so it
   has a place, or park it by name. "Deletions must come from me but additions are allowed."
8. **Record comings and goings.** Who joined, when, on what model, with what duty; who hit a budget
   stop; what was handed on and to whom.
9. **The primary is the bottleneck.** With five seats staging and one landing, the first thing to
   land is the thinnest whole path. Give away everything a seat can prove with its own probe, and
   keep landing, review and the ship.

---

## 3. The completion board as a tab

Douglas wants the board as a tab in the app, not a file he has to open: "can we please see that
completion board as a tab, that was the whole point."

- It is a canvas: `~/.cursor/projects/<workspace-slug>/canvases/<game>-ship-checklist.canvas.tsx`.
  One file, imports only from `cursor/canvas`, data inline.
- The data sits between `/*DATA-BEGIN*/` and `/*DATA-END*/`. `swarm/checklist.mjs` rewrites only
  that span on every scan, so the layout is written once and the numbers move by themselves while
  `node swarm/checklist.mjs --watch 10` runs.
- Open it with the app-control tool `open_resource` and a `file:///` URI.
- **Lead with the work, not the gates.** Battery, ship and bytes are all zero until something is
  landed and built, and a top line of zeros made Douglas ask whether the board was stale. Put work
  items done, work in hand, files staged and seats live above the release gates, and say in words
  why the gates are still zero.
- Show every seat with its duty, its own rows, what the watch says about it, and its unread mail.
- Only one watcher may write the canvas. Stop the old one before starting one from changed code.

---

## 4. The watch and the five-minute rule

Douglas: "check if anyone's not working and force them to either read the board or give them
immediately new stuff to do … check that with a watcher … stopping only for the ship cycle, but
always have them rehuddle or re-read the board like no less often than every 5 minutes."

`swarm/nag.mjs` (first written for *The Word of Ptah*) runs every minute. It writes `swarm/PULSE.md`,
one screen every seat re-reads at least every five minutes, and it mails, signed `watch`, any seat
that has gone five minutes without a heartbeat, has nothing in hand while rows wait, has no rows
left, or is sitting on mail older than five minutes. The mail names the seat's next waiting row.
One mail per seat per five minutes at most.

Its limits, which belong on the board in plain words:

- **Mail cannot wake a CLI whose turn has ended.** After three mails with no heartbeat in between,
  the watch stops mailing and marks the seat "needs a nudge from Douglas".
- **The primary provides that nudge** (Douglas, 2026-12-10 22:58–22:59: "provide that nudge,
  whenever it's needed" / add it to the skill and playbook for all DPS Phaser games). Use desktop
  control to focus or relaunch the quiet seat's window; do not wait for Douglas and do not send a
  fourth FORCE READ. Full procedure: §14 and skill `dps-primary-mirror` §E. If Computer Use is
  unavailable, tell Douglas which seat and window in one line — that is the only fallback.
- It is silent during the packaging freeze.
- It never beats for anyone. A heartbeat written by a watcher is a false one.
- It reads the rows. If a seat's rows are stale, the watch is wrong about that seat, so seats keep
  their own rows current.
- A seat at a budget stop is listed in `swarm/nag.json` with the reason, and is left alone.

---

## 5. Huddles

Douglas: "force a huddle and get ideas how to proceed, then continue … going forward periodically
have them huddle to exchange ideas."

A huddle is a folder, `swarm/huddle/H<n>/`. The primary writes `CALL.md` with numbered proposals.
Each seat first reads the board, then writes one file of 25 lines at most (yes, no or change on each
proposal; its best idea; the biggest risk; what it would build on from another seat; what it would
take off the primary). Nobody waits for anybody. The primary writes `MINUTES.md`: **every idea
listed with who raised it and one of three outcomes: adopted, adopted with a change, or parked with
the reason and the place it is parked.** Then one mail to all seats with what was settled and the
renewed assignments.

What the first one showed: the seats' ideas were better than the primary's on the points the primary
was least sure of, and two seats independently fixed the same weakness. Ask for the argument against
your own proposal by name.

---

## 6. Crossed mail

Seats move faster than a primary drafts. On *The Word of Ptah* three sets of orders were overtaken:
seats had joined, read the briefs off the disk and started, or filed offers, before the mail left.

- **Run `inbox <you>` immediately before every send**, not ten minutes before.
- Seats read `swarm/briefs/` directly. A brief on disk is an order in effect, sent or not. Mark an
  unsent draft NOT SENT at the top.
- When a seat's mail crosses yours, say so in the reply and answer the mail it actually sent.
- A batch that sets other seats' rows can overwrite a correction the seat has just made. Read the
  seat's latest mail before moving its rows, and put the row back if you were wrong.

---

## 7. Messages that arrive while you work

Douglas sends many short messages during a long turn. Each is an instruction, and several may land
between two tool calls.

- Answer a direct question in one plain line at once, then carry on. Do not make him wait for the
  end of the turn to learn the genre of his own game.
- Each instruction goes in the logbook with its time and his words.
- A tool call in flight when a message lands may be cancelled without effect. Check that the file
  changed before building on it.
- A command he puts in the background returns no output to you. Read its terminal file.

---

## 8. Staged is not done

A row is **done** when the work is landed and has been re-run by someone other than its author.
"Staged, green by its own probe" is **doing**, and the row should say what is left. One seat
corrected its own rows from done back to doing on exactly this point, and was right. When the
primary reports a seat's result it says whose run saw it: "PROBE OK by its own run; my re-run owed."

---

## 9. A reader for a private folder

When the source material (lyrics, notes) sits in a folder that also holds personal files, no seat on
the board opens it. The primary sets a reader to it: a subagent of the primary's own session, given
the exact file names it may open, forbidden to list or search the folder, told to skip and never copy
anything private, and told to write its notes to disk window by window so a long file is read to the
end. The logbook says which files were read, how far, and by whom. This guard is the primary's own;
the user can lift it.

---

## 10. Shell notes for Grok Build on Windows

- PowerShell 5.1: no `&&`. An unquoted comma list is split into arguments; quote it
  (`--writes "a,b"`). Double quotes inside a native argument are fragile.
- To send text with quotes or newlines to a Node tool, call it from a small Node script with
  `execFileSync('node', [args…])`. Keep the script; it is the record of what was sent.
- In an ES module use `fileURLToPath(import.meta.url)`. A hand-rolled path from the URL breaks on
  the spaces in `D:\DPS Phaser Projects`.
- `Set-Content -Encoding utf8` writes a byte-order mark; a JSON-lines reader then drops the first
  line. Write such files from Node.
- The app's safety review may refuse a command that stops processes and starts a long-running one
  together. Split it: the bounded work in one command, the process stop in another, and each watcher
  as its own background command.
- `node swarm/swarm.mjs inbox <seat>` marks mail as read. Run it only for your own seat.

---

## 11. Done-check: finished on disk, open on the board

Douglas, 2026-12-10 21:22: "check if anyone is actually done with stuff that you're unaware theyre
actually done. ask the LLMs and check their things." At 21:35 he added that check to the primary's
periodicity. Read §12 first: done-check without reading your own inbox is how the board lied.

Seats often finish a slice, leave the row open for the primary to re-run or land, and move on. The
watch then says they are working, the board looks full, and the primary is the one behind. That is
not the seat failing to read mail; it is the primary failing to notice.

**Cadence.** At least as often as every huddle, and whenever mail claims a slice is filed while the
row is still `doing` or `todo`:

1. `node swarm/done-check.mjs` — writes `swarm/DONE_CHECK.md` from open rows plus known hint files
   on disk. It does not mark anything done and does not run probes.
2. `node swarm/done-check.mjs --ask` — one mail per live seat: which of your open rows is finished
   enough to close? (An ask typed into a non-primary chat is mirrored here; that chat does not mail
   the seats itself.)
3. Re-run what you can. Move the row only when your own run (or a deliberate acceptance of a report)
   says so. "Staged and green by its author" is still not done (§8).
4. Record the pass in the logbook when it closes a gap you had missed.

First used on *The Word of Ptah* the same night: freebuff's polyitch / plates / tape / genre ledger
and gemini's three slices were finished on disk while the board still showed them open.
---

## 12. The primary reads its own mail — NEVER SKIP (every DPS game)

Douglas, 2026-12-10 22:10: "cursor read your OWN mail and put that periodicity into the skill and
the playbook too."

Douglas, 2026-12-11 ~07:24 PST, after it happened **again** on the same jam:

> "the primary needs to periodically read its own mail. never forget that again"
> "and don't do it on future games either"

**This rule is house-wide and permanent.** It binds every future DPS Phaser (and swarm-board) game,
not only *The Word of Ptah*. Compaction, a land beat, a huddle call, desktop nudge, or "I'm busy
shipping" is **not** an excuse. If you are the primary, your own inbox is the first tool call of
every turn boundary and at least every five minutes while you work.

### Why it exists (twice on Ptah)

1. **2026-12-10 night.** Primary stacked FORCE READ to every seat and never ran `inbox cursor`.
   Seats kept mailing DONE-CHECK into `swarm/mail/cursor/`. Board sat near **23/57**; after the
   primary opened its own box it jumped to **34/57**. Chronicle: ROADMAP "For the jam runners —
   the night the board jumped."
2. **2026-12-11 morning.** Same primary (post-compaction / deep land work) again let unread climb
   while mailing FORCE READ, designing, and landing `live/`. Seats had already staged wire/land
   candidates. The bottleneck was again the secretary's unopened box — not idle seats.

Skill: `dps-primary-mirror` §C. Swarm: `SWARM_TANDEM_PLAYBOOK.md` §20–§21.

### Cadence (hard)

```powershell
node swarm/swarm.mjs inbox <you>          # YOUR box first — always
Get-Content swarm/PULSE.md
node swarm/swarm.mjs beat <you> --state "mail read; ..."
```

Same clock as the five-minute board rule (AGENTS.md rule 12). Turn boundary = every user message
you answer as primary, every huddle call/minutes, every land, every FORCE READ you are about to send.

### Hard gates (violations = the same bug)

| Forbidden | Why |
|---|---|
| FORCE READ / nag another seat while PULSE shows your unread > 0 | You are blind and still commanding |
| Bulk-marking `.seen.json` without printing and acting on the mail | That is hiding unfinished work, not reading |
| "I'll catch mail after this land / design / nudge" | That is how morning 2026-12-11 failed |
| Reading only the newest mail and leaving the rest | DONE-CHECKs stack; oldest often holds the land order |
| Treating compaction resume as a free pass to skip inbox | Resume **starts** with `inbox <you>` |

### What "read" means

Print the mail. Act on DONE-CHECK / land-ready / MIRROR lines (or park them in one written beat).
Reply in one line when a seat is waiting. Then PULSE. Then beat. Leaving `inbox` unrun while
posting FORCE READ to others is exactly the failure this section exists to stop — **never again,
on this game or the next.**

---

## 13. Accidental idleness of subordinates (primary duty)

Canonical taxonomy: `SWARM_TANDEM_PLAYBOOK.md` §20. Field night: *The Word of
Ptah* 2026-12-10 — Gemini's CLI turn ended after a green slice; Freebuff sat
with capacity while `logbook-audit` stayed `todo`; Copilot burned twenty-three
minutes on what was likely an approval; the primary stacked FORCE READ while
Gemini needed a human window nudge; parked promo/UBT left a seat with nothing
to do.

**Primary checklist when PULSE shows a quiet seat:**

1. `inbox <you>` first (always).
2. Classify: dead CLI / say-the-word / parked-with-no-replacement / waiting on
   your mail / permission stall / intentional stop (`nag.json`).
3. Dead CLI → **provide the desktop nudge** (§14 / skill §E); do not send a
   fourth FORCE READ; only tell Douglas if Computer Use cannot find the window.
4. Say-the-word or empty hands → mail a **named** assignment and move a row to
   `doing` the same beat.
5. Parked lanes → assign replacement work or release the seat in writing.
6. Ask `SITTING FOR:` when unsure; require a one-line answer.

**Park ⇒ replace** is a board rule, not a courtesy.

---

## 14. Desktop nudge — primary wakes quiet CLIs (all DPS Phaser games)

Douglas, 2026-12-10 22:58–22:59: "provide that nudge, whenever it's needed" and
"add that nudging to the skill and to the playbook going forward for all dps
phaser games."

When the watch writes **needs a nudge from Douglas** on PULSE, the primary is
the one who nudges — using desktop control (Computer Use) to focus or relaunch
that seat's window. Mail cannot restart a process. Skill: `dps-primary-mirror` §E.

**Every primary turn boundary** (after inbox + PULSE): if any non-stopped seat
needs a nudge, perform it before deep work. Skip seats listed in `nag.json`
`stopped`. After a fresh beat from the seat, reset its nag count. If the window
cannot be found, one line to Douglas naming the seat and the title looked for.

