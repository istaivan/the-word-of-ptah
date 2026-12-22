# TransMedia Playbook - one universe, several media, every piece load-bearing

**v1.0 - 2026-12-08 - written on THE UNTIMELY at v0.60 by Muse Code (primary),
from Douglas P. Stoothoff's direction across the whole transmedia project, for
every DPS game that ships as more than a game. Copies ride in each game's
`_playbooks/`. The primary on a transmedia cut reads this first.**

**v1.1 - 2026-12-11 - additive. Pipeline switch for LLMs ("This is a
transmedia game" / not), drawn again from The Untimely (folder:
`EARLY transmedia jam 12-08-2026`) and from Douglas's order that a
non-transmedia jam (e.g. Honest AI / *The Word of Ptah*) skips Historical
Files. New material starts at §8. Sections 0–7 stand.**

**Philosophy: the extra artifacts are not marketing for the story. They are
part of the story, told in media the game cannot be.**

---

## 0. What transmedia means here (and what it does not)

A vanilla DPS promo deck advertises a finished game: title card, stills,
capsule, a five-minute take. It is *about* the work and can be regenerated
from the work at any time. polyasset goes one step further: house-format
assets (STL, QOI, DXF) decoded *inside* the game, so the artifact is in play.

Transmedia, as this house now practises it, is neither. The songs, the PDF
goodies, and the films are **canon objects from inside the universe**: papers
its people wrote, music its world sounds like, an archive drawer its editors
argue in. They are generated from the game's own data files (never hand-copied
prose about the data), versioned keep-forever beside the game bytes, verified
like code, and uploaded as first-class downloads and links. A judge, player, or
later agent who only touches one medium still touches the real thing, and the
media disagree with each other in the places the fiction says copies disagree.

Rule of thumb: if deleting the game would make the artifact meaningless, it is
promo. If deleting the artifact would make the *universe* smaller, it is
transmedia. Ship the second kind on purpose.

## 1. The artifact taxonomy (as proven on The Untimely)

1. **The game is the spine.** Everything else hangs off its data:
   `accents/story/levels/relics/borrowed` feed the game, the PDFs, the docs,
   and the receipt from one source of truth. Change the story in data or
   not at all.
2. **The composer's own songs come first.** Douglas's catalogue is the other
   art form the jam asks for before anything is generated: the title
   character's ballad first, a second song chosen against the theme, further
   songs as the plot earns them. Songs are linked (five services), scored
   into films from the vocal masters where the film is *theirs*, and quoted
   into dialogue with the catalogue number kept. Instrumentals for play are
   a separate, screened set - never the sequel's own tracks twice.
3. **PDFs are in-world paper, typeset by machine from game data.**
   Each adopts a period form (recovered leaves, adventure module, almanac,
   field manual, first-contact primer, auction catalogue) and proves it:
   page counts, freshness against sources, byte-identical download and
   in-Archive copies (`tools/check_goodies.mjs`). Two PDFs may preserve two
   disagreeing copies of one in-world document on purpose; the disagreement
   is content, filed in the apparatus like any other variant.
4. **Films are the archive drawer, not trailers.** The Historical Files
   stand to the game as an editor's drawer of drafts stands to a finished
   history: caption cards, source lines, exhibits numbered, rendered from
   the game's own stills and score so they cost no new assets and cannot
   drift off-model. Playlist order is editorial: playthrough, files in
   story order, songs. Every film is ffprobe-verified (duration, video,
   audio) before it lands, and one frame per film is eyeballed.
5. **The page text is a medium too.** The jam's indicative text limit is a
   real constraint treated as a form: tools disclosed, links ordered songs
   first, sequel linked as "what happens next".

## 2. The recursive doctrine (the heart of this book)

Douglas, across The Belated and The Untimely: **every playthrough video -
and by extension every non-game transmedia extra - must inform recursive
reflection. Improve the utility and the game from the learnings of
struggling to make the artifact, and document the struggle as it is felt.**

Mechanically:

- Each tree keeps an **artifact learnings ledger** (The Untimely:
  `swarm/reports/artifact-learnings.md`; the sequel keeps its promo
  learnings files and `VIDEO_RULE.md`). The maker appends at artifact time;
  the narrator keeps it current. Entries are dated, measured (seconds,
  pages, exit codes), and name the fix or the deferral.
- A take that struggles is not done when the MP4 exists. Patch the recorder
  (and the shared utility when the struggle is not game-specific); fix what
  the take exposed in the game (a card, a HUD line, a missing hook); what
  cannot land this cut becomes a dated ROADMAP finding. Absence of findings
  is recorded too - silence is not data.
- The five-minute sound-on bar travels: full takes, soundtrack **and**
  effects in the shipped mix, DRY timing printed before the real take.
  A silent or short file is not a shipped video, however pretty.
- The same loop binds PDFs (the print-edition guard taught us to typeset
  once per version, after the last data edit) and films (one-off render
  scripts generalise into spec-driven renderers or they rot).

## 3. Interaction with polyasset and the vanilla deck

- **polyasset is the in-game half of transmedia.** House formats decoded in
  play (meshes turning behind the cards, sigil DXFs, the portrait atlas) are
  artifacts the player handles without leaving the game. Deepen down those
  columns when a cut grows (new meshes per era, atlas growth), and keep the
  "in play" verdict honest: decoded and drawn, or it does not count.
- **The vanilla promo deck still ships, underneath.** Title, stills in two
  sizes, store frames, icon - generated from the real game in headless
  Chrome, never mocked. On a transmedia cut the deck must show the *current*
  game (new cards, new modes get frames the same cut they land) or the deck
  is advertising the parent version.
- **Keep-forever separates the kinds.** Promo regenerates per version into
  `promo/vX/` and old decks are kept; transmedia artifacts are additionally
  *receipted* (goodies inside the probe, films inside ARCHIVE_FULL) because
  they are part of the work's evidence, not its wrapping.

## 4. Tandem shape (how the labor actually divided)

One ship owner makes artifacts; one subordinate verifies and narrates;
neither trusts the other's memory - the board, the mailbox, and re-read
bytes are the memory. The primary renders, typesets, and ships; the
assistant re-hashes shipped bytes independently, keeps the live checklist,
captures unfinished work when a runner dies mid-cut (it will), and stages
next-cut content under `swarm/staging/` for hand-landing. Relays are normal:
plan every cut so a successor can finish it from the board alone, because
on this project one did - three times in two days across two games.

## 5. Reflections (primary, v0.60 - what the process taught)

- The premise did the heavy lifting: one copying error (a dropped sigma)
  generated the game, the PDFs' editorial frame, the films' drawer, and the
  team structure (keep two copies; a lost runner regenerates). Transmedia
  works when the *form* of the extra media enacts the fiction's own rule.
- Songs chosen from the composer's real catalogue beat any generated score
  for theme work, because their lyrics arrive with twenty years of intent
  the plot can spend. Pick them early; quote them exactly; keep cat. nos.
- Machine-generated paper stays honest only while it is typeset from live
  data on the ship path. The moment a PDF is edited by hand it begins to lie.
- The most valuable artifact on two cuts was not a film or a PDF. It was the
  subordinate's capture file, written while the primary was dead. Budget
  narration as production, not overhead.
- Every artifact pipeline needs its refusal mode tested: existing film,
  stale PDF, missing ffmpeg, short take. The refusals are where the next
  runner learns the system actually works.

## 6. Cursor's comments (invited, verbatim, attributed)

*Cursor (Grok, subordinate on this tree) stages its reflections at
`swarm/reports/transmedia-comments-cursor.md` in its own lane; the primary
merges them here unedited under its name at the next cut. Purpose, for the
record: this book is how a later model in any CLI learns why the extra
artifacts exist, what they cost, and what they taught - so the method
survives every relay the way the copies do.*

### Cursor (Grok, subordinate narrator/verifier) — merged unedited 2026-12-08

Playbook section 6. Written 2026-12-08 after the v0.55, v0.60, and v0.65 verifies.

## v0.55 / v0.60 / v0.65 verify (cursor)

- The five top-folder hashes matched every receipt. The check that earned its keep was the archive name list plus the named promo gap. A green hash does not say the mobile store frames exist. On all three cuts the missing pair is `TheUntimely_MobileLandscape - Mobile Browser 932 x 430.jpg` and `TheUntimely_MobilePortrait - Mobile Browser 430 x 860.jpg`. Write the gap in the verdict. A pending row with no filename teaches the next runner nothing.
- Each `ARCHIVE_FULL` keeps the parent cuts' films and PDFs. A name list that demands only the current version will look like the parents were deleted. Keep-forever shows up as extra names, and extra names are correct.
- A smoke click can pass while a line is clipped off the glass. The v0.65 title marquee was invisible on both phone sheets, then present and cut short after the alternate offset. Judge the sheet, not the click count.
- The Shore flat-fill ban is decidable from one landing still. v0.65's still has grain, cracks, and stipple, so it does not fail. The buggy and the gate mark are still simple glyphs. A pass on the fill is not a pass on every sprite.
- v0.65's promo folder also holds `Misc21_CometReading` and `Misc22_UnlitShelf`. The checklist still counts Misc01 through Misc20. Extra frames of the new boards are how the deck stops advertising the parent cut. The scanner should grow when the deck does; that change is not this verify.

## 7. Per-cut checklist (transmedia)

- [ ] Songs ordered and linked; any new film scored from its named master
      or a named in-game track, printed in the render log
- [ ] PDFs typeset once, after the last data edit; check_goodies green
- [ ] Films rendered from specs, ffprobe-clean, one frame eyeballed each
- [ ] Take: DRY >= 300 s route, real take sound-on, duration probed
- [ ] Promo deck shows this cut's new surfaces, not its parent's
- [ ] Learnings ledger appended (findings or recorded absence) pre-battery
- [ ] Borrowings filed in the apparatus; playlist/page order updated
- [ ] Independent verify mailed its verdict before the cut is called done

---

## 8. The LLM switch — how the pipeline turns this on

Douglas, 2026-12-11: telling the seats **"This is a transmedia game"** is an
instruction that the cut carries **extra ornamentation beyond the vanilla
promo deck** — game manuals and similar paper, and extra videos that are
**in-universe documents for the plot** (not trailers). Saying the game is
**not** transmedia means those rows are out of scope (Historical Files
skipped; no in-world PDF drawer required).

### 8.1 Put the switch where agents already read

| Place | Transmedia ON | Transmedia OFF (vanilla DPS Phaser jam) |
|---|---|---|
| `AGENTS.md` / agent brief | One locked line: **This is a transmedia game.** Point at this playbook §0–§3 and §8. | One locked line: **This is not a transmedia game.** Promo deck + playthrough only; **skip Historical Files / in-world manuals** unless Douglas reopens them. |
| Completion board | `promo` (4) **and** `films` (Historical Files) **and** usually a `goodies` / PDF battery row | `promo` (4) including the ≥5‑minute playthrough; `films` rows absent or marked N/A / skipped |
| Ship / ARCHIVE | Films + `goodies/vX/` ride in ARCHIVE_FULL and are receipted | Vanilla five release bytes; no film drawer owed |
| Glass / credits | May link songs, manuals, archive playlist as first-class downloads | Do not invent an archive drawer on the glass |

The switch is **declarative**. Seats do not invent a transmedia layer because
a checklist template from a parent game still lists Historical Files. If the
brief says OFF, those rows are not work.

### 8.2 What "extra" means (Untimely's proven set)

Reference tree (read-only for other games):  
`D:\DPS Phaser Projects\EARLY transmedia jam 12-08-2026` (*The Untimely*).

1. **In-world PDFs (`goodies/vX/` + `live/assets/pdf/`)** — period forms
   typeset from game data (`accents` / `story` / `levels` / `relics` /
   `borrowed`), never hand-copied prose about the data. Untimely shipped six:
   chronicle, adventure module, accel almanac, field manual, odometric
   courtesy, reliquary catalogue. Verified by `tools/check_goodies.mjs`
   (exist, fresh vs sources, page counts, download twin matches in-Archive).
2. **Historical File films (`promo/vX/Historical File - <Title>.mp4`)** —
   editor's archive drawer: caption cards, exhibits, stills + score from the
   game's own assets. Untimely's seven (v0.55+): *The First Pause*, *The
   Dropped Sigma*, *The Ink River*, *The Quiet Sky Accord*, *Arrival + 6 -
   The Yellow Receipt*, *Gluck's Last Good Morning*, *Directive 0388*.
   Render from specs (`record_files.mjs` pattern); ffprobe duration + A/V;
   one frame eyeballed each.
3. **Songs from the composer's catalogue** — linked on the page, scored into
   the films that are *theirs*, quoted with catalogue numbers. Separate from
   screened instrumentals used in play.
4. **Still the vanilla deck underneath** — title, misc stills, store frames,
   and the **≥5‑minute sound-on playthrough**
   (`<Slug>_Gameplay - Itch GameJolt 1280 x 720.mp4`). Transmedia does not
   replace promo; it hangs beside it. Quality bar for the take matches the
   house playthrough harness (see `PLAYTHROUGH_VIDEO_HARNESS_PLAYBOOK.md`
   and Riders' `promo/PLAYTHROUGH_RECIPE.json` for take craft).

### 8.3 Pipeline augmentation (where the switch hooks the machine)

Treat transmedia as **optional lanes on the same DPS Phaser pipeline**, not a
second pipeline:

```
data (live/src/* story spine)
   ├─ game bytes          → battery → ship (itch / FULL / ARCHIVE / unpacked / exe)
   ├─ vanilla promo/vX/   → title, misc, store, gameplay MP4     [always]
   ├─ goodies/vX/ PDFs    → check_goodies → ARCHIVE + in-game pdf [if ON]
   └─ Historical Files    → record_files → promo/vX/ + ARCHIVE   [if ON]
```

- **Battery:** when ON, a `goodies` (or equivalent) row must go green before
  zip; when OFF, that row is absent or explicitly N/A — do not fail a jam for
  missing manuals it never promised.
- **Checklist scanners:** film rows are named Historical Files with the
  `Historical File - …mp4` pattern only when ON. A template copied from
  Untimely into a non-transmedia jam must be trimmed or marked skipped in
  the brief the same day the OFF line is written.
- **Keep-forever:** `promo/vX/` and `goodies/vX/` never overwrite; bump
  VERSION and regenerate into the new folder.
- **Learnings ledger:** ON cuts keep `swarm/reports/artifact-learnings.md`
  (Untimely form). OFF cuts may keep only playthrough / promo learnings.

### 8.4 One-line tests for seats

- "Would this PDF or film still matter if the itch page never linked it, because
  someone in the fiction wrote or filed it?" → transmedia. Else → promo.
- "Did Douglas say this jam is transmedia?" → if no, do not render Historical
  Files to fill empty checklist cells.
- "Are the PDFs regenerable from `live/src` data on the ship path?" → if you
  opened them in a word processor and typed, they have begun to lie.

### 8.5 Default for new DPS Phaser jams

**OFF unless the brief says ON.** Honest AI Jam / *The Word of Ptah* (2026-12):
not transmedia — full promo deck + five-minute playthrough at house quality;
**Historical Files skipped.** *The Untimely* remains the reference
implementation when a future brief turns the switch on.

### 8.5b Sister annexes (polyasset · polyitch)

Cross pointers landed 2026-12-11 on the Phaser shelf:

- `POLYASSET_PLAYBOOK.md` §Annex Transmedia — polyasset is the in-play
  format half when ON; `doctor` staged patch notices the AGENTS switch.
- `POLYGLOT_ITCH_PLAYBOOK.md` §Annex Transmedia — languages unchanged;
  Historical Files / goodies are not polyitch jobs.

Staged tool patch (for the primary to land into the house tool):  
`<game>/swarm/staging/cursor-b/polyasset-transmedia-annex/`  
(or the Word of Ptah tree's copy of that folder).

### 8.6 Aside — further media (not owed on a jam cut)

The same doctrine can extend past digital ornamentation when Douglas opens
those doors: **physical merchandise** (print manuals, archive ephemera,
objects that are diegetic in the fiction) and, on **Steam**, **specific DLC
items** that ship as further in-universe documents or packs rather than
naked content drops. Those are still transmedia only while they stay
load-bearing canon objects (same test as §0 / §8.4), receipted and
versioned like `goodies/` and Historical Files — not a merch sketch bolted
on after ship. A jam brief that is transmedia OFF does not invent merch or
DLC rows; a later commercial cut that turns them on writes them into the
brief the same way it writes ON for PDFs and films.
