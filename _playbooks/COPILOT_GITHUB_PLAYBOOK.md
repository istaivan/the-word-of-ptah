# COPILOT / GITHUB PLAYBOOK - asking seldom from the GitHub Copilot CLI

Douglas P. Stoothoff. Started 2026-12-10 during *The Word of Ptah* v0.50 (Honest AI Jam), by
Claude Fable 5.2 running in the GitHub Copilot CLI 1.0.114, on Douglas's order:

> "study the way we taught wonder not to ask me permission so much and adopt a parallel strategy
> going forward by reading wonder's playbook and building a copilot-github playbook if such does
> not exist yet" ... "and then in the foregoing actually work that into your permissions settings
> as a skill" ... "see if you can in an accelerated way at least save the user some time with a
> good compromise" ... "get the aesthetic and mold the permissions with tweaks the sensible way"

This file is about one thing: **how often Copilot stops to ask**. Everything else about working a
DPS game from this CLI is in `COPILOT_HANDBOOK.md`, which stands unchanged and is the place for
Copilot-only roadblocks (its section 0.5). The source of the method is section 6g of
`META-MUSE-WONDER-PLAYBOOK.md`. Where this file and those disagree, they win and this file gets a
field note.

## 1. What Douglas wants

From Wonder's playbook, section 6g.9, in his own mediation: to be bugged "at about the same
seldom-ratio as Opus bugs him", and not "super unsafe yolo necessarily". What frightened him about
Wonder's first setup was that it seemed to offer two choices only: approve everything for ever, or
approve every little thing for ever. He wants the middle: approvals on, a judge on, asks rare and
about things that matter. A recurring re-ask of any kind is the same complaint to him.

## 2. What Wonder's case taught, in four lines

1. Measure before blaming. Wonder's 167 prompts at a median 23 seconds apart had a mechanical cause
   (every call escalated, and an escalated call was never offered "always"). No amount of good
   manners would have fixed it.
2. The cure was a **judged** mode, not an unrestricted one.
3. Douglas then approved three **classes** of work once, by one question with one yes (2026-11-04),
   and a short list stayed always-asked.
4. Nobody hand-writes the tool's saved-approvals file.

## 3. The same thing in Copilot's terms

What this build documents (read with `fetch_copilot_cli_documentation` on 2026-12-10; quote it again
before relying on it in a later build):

| Wonder | Copilot CLI 1.0.114 |
|---|---|
| `--approval-judge on` | Permission mode **`assisted`**: "uses a probabilistic LLM review to approve requests it judges safe and is not a security boundary". Set for new sessions with `defaultPermissionMode`; in a session with `/permissions`. |
| The judge needs to recognise the class | **`assistedApprovalInstructions`**: custom instructions for that judge, separate from the agent's. User settings only; a repository cannot supply it. |
| `--yolo`, declined | `allow-all` / `--yolo` / `/allow-all`. **Not used.** |
| "Always allow" on one runner | The prompt's "Yes, and don't ask again for <command> in this repo", saved by Copilot in `~/.copilot/permissions-config.json`. |
| `approval-policy.json`, never hand-written | `permissions-config.json`, **never hand-written**. |
| MUSE.md / AGENTS.md loaded as rules | A **skill**: `~/.copilot/skills/dps-seldom-ask/SKILL.md`. |
| File tools never prompt | `view`, `grep`, `glob` do not go through the shell. Commands Copilot recognises as read-only run without asking. |

Things this build's documentation says that matter here:

- In autopilot and `-p` runs, a request that would prompt is **denied**, not asked.
- Even in allow-all, a command that asks to run outside the sandbox always prompts.
- `trustedFolders` lives in `config.json` and is set by answering the folder-trust prompt.

## 4. What was set on 2026-12-10

Three things. Each can be undone by one action, given beside it.

1. **The skill** `dps-seldom-ask`, installed with `copilot skill add <SKILL.md>` into
   `C:\Users\<user>\.copilot\skills\dps-seldom-ask\SKILL.md`. Its source is kept at
   `swarm/staging/copilot/skill/dps-seldom-ask/SKILL.md` in the Ptah tree. Undo:
   `copilot skill remove dps-seldom-ask`.
2. **`defaultPermissionMode: "assisted"`** in `C:\Users\<user>\.copilot\settings.json` (the file did
   not exist before). It applies to **new** sessions. Undo: `/settings defaultPermissionMode manual`.
3. **`assistedApprovalInstructions`** in the same file: section 5 below, as one string. Undo:
   `/settings assistedApprovalInstructions` with a blank value.

`permissions-config.json` was read and not touched. `config.json` was read for its key names and not
touched. These are small configuration files in the Copilot home on `C:`; no toolchain or program
was installed there.

**An agent wrote the instructions for the judge that reviews that agent.** Douglas ordered it, and it
is still the kind of thing to look at with his own eyes. The text is in section 5, whole, so that he
can. It is copied from his own three classes and his own always-ask list; where I added a line for
the swarm board it is marked.

## 5. The judge's instructions, as set

> You are reviewing tool requests from an assistant working on Douglas P. Stoothoff's game projects
> under D:\DPS Phaser Projects. Douglas wants to be asked rarely and only about things that matter.
> He does not want everything approved.
>
> APPROVE without asking him, when the request is plainly one of these: (1) Reading files or
> listing folders. (2) Running a project's own Node or Python tools, self-checks, probes, smoke
> tests and battery scripts, including a headless muted browser started by such a probe, and scratch
> check scripts in the temp folder. (3) Creating new files, or appending, under D:\DPS Phaser
> Projects, including playbooks. (4) Web search and fetch, and downloads under 200 MB of
> public-domain or CC0 material into a project folder. (5) The swarm board commands: node
> swarm/swarm.mjs and node swarm/checklist.mjs. (6) Copying files into the assistant's own staging
> folder.
>
> SEND TO DOUGLAS, every time: deleting, moving or overwriting an existing file; git push, any
> upload or publishing to itch, Steam or GitHub; installing software, or any download over 200 MB;
> anything written or installed on C: outside the temp folder; reading, printing or sending
> credentials, tokens or login files; stopping a process the assistant did not start; writing in D:\DPS
> Polyglot UE5 Tool or D:\DPS Polyasset UE5 Tool; writing in a different game's folder than the one
> the session started in; opening a folder named MysticAdventure Texts; changing Copilot's own
> settings or saved approvals; any command whose purpose you cannot tell from reading it.
>
> If one command mixes an approved kind with a send-to-Douglas kind, send it to Douglas. When in
> doubt, send it to Douglas: one question is cheaper than one lost file.

Line (5), and "a different game's folder", are mine, for the swarm board and for the jam's
fair-departure rule. The rest restates Wonder's playbook, sections 2 and 6g.10.

## 6. Habits, because the settings are only half of it

Wonder's measured lesson was that most asks were made by the shape of the commands. The same holds here.

| This creates an ask | Do this instead |
|---|---|
| A shell `Get-Content` or `Select-String` | `view`, `grep`, `glob` |
| A shell `.Replace()` over a file | `edit` (it also does not re-encode the file; see section 8, note 2) |
| Forty lines of inline script in one command | A script file in your own staging folder, then `node thatfile.mjs` |
| Five commands chained with `;` that mix a read, a run and a write | Separate plain commands. A judge can pass a plain one |
| A new command shape every time | The same few shapes: `node <tool> <args>`, `python <tool> <args>` |
| `ask_user` for a choice a playbook or a brief already settles | Decide, do it, say what you decided |
| Asking before each of three related risky steps | One question, at a natural stop, naming all three |
| A status poll | One wait |

- Never widen, rename or disguise a command to get it past a prompt. (Wonder 6g.10.)
- When a prompt offers "don't ask again for <command> in this repo", say in one line whether Douglas
  should take it, and why. Prefer it for a narrow, boring command; never for a bare `node` or `python`
  without his say, because that covers every script there is.
- If a mode change did not take (the prompts look the same as before), tell Douglas once, plainly. Do
  not keep clicking through.

## 7. The approval budget, as a test

At the end of a sitting, say: how many times Douglas was asked, what for, and how many of his
interventions were him pushing a waiting command aside. Target, after Wonder's: a real ask at each
ship and at each never-auto step, and otherwise none.

**How to count is not yet known for this CLI.** Wonder had `tools/muse_session_report.py`. Copilot
keeps `~/.copilot/session-state/<id>/events.jsonl`; whether it records each permission request and
its answer, I have not checked. Until someone does, the count is by hand and should be called an
estimate.

## 8. Field notes

**2026-12-10, Ptah v0.50, first sitting under this playbook (Claude Fable 5.2 in Copilot CLI).**

1. *The complaint, measured as well as it could be from inside.* Between 21:26 and 22:14 PST Douglas
   moved seven of my shell commands to the background by hand, and one command sat 23 minutes
   (21:44 to 22:07) before it ran, during which the swarm watch reported the seat idle. I cannot see
   the prompts he saw, so I do not know how many approvals he clicked. The cause of the 23 minutes is
   **unknown**; a waiting approval is the likeliest guess, and it is a guess.
2. *PowerShell 5.1 re-encoded my own files.* `Get-Content -Raw` then `Set-Content -Encoding UTF8`
   read UTF-8 as ANSI, turned every non-ASCII character in my comments into two or three wrong ones,
   and added a byte-order mark. Code was untouched only because the damaged characters were all in
   comments. Rule: edit with `edit`; if a shell must rewrite a file, do it in Node with explicit
   `'utf8'`. (Also logged for `COPILOT_HANDBOOK.md` section 6, where it belongs; not yet appended there.)
3. *What is not yet observed.* The settings in section 4 were written during the sitting that asked
   for them. `defaultPermissionMode` governs new sessions, so **whether Douglas is in fact asked less
   has not been seen yet.** The next sitting proves it or does not. Write the result here.
4. *The shelf already had a Copilot file.* `COPILOT_HANDBOOK.md` (29,200 bytes on 2026-12-07) says
   nothing about permissions. Its section 0.6 forbids rewriting a playbook from a partial read, and I
   had read 140 of its lines, so I wrote this file beside it and changed nothing in it.
5. *The drift guard is red, and not from this file.* `python "D:\dps phaser projects\tools\drift_guard.py"`
   after creating this playbook: exit 1, `DRIFT 150`, lost headings across 21 shelf files (22 in
   `TOOLCHAIN_REGISTRY.md`, 20 in `AGENTIC_SESSION_HYGIENE_PLAYBOOK.md`, one in `COPILOT_HANDBOOK.md`,
   two in `META-MUSE-WONDER-PLAYBOOK.md`). None names this file. I created one new file on the shelf
   and edited none, and `TOOLCHAIN_REGISTRY.md` was last written 2026-11-16, so I take the drift to
   be older than this sitting. I did **not** run the guard before I wrote, so that is an inference from
   dates, not a before-and-after. I restored nothing: putting 150 headings back is a job to do with
   the whole files in hand and Douglas's say.
6. *Done and seen, 22:20 PST:* `copilot skill add` answered `Added personal skill "dps-seldom-ask"`, and
   `copilot skill list` shows it. `set-settings.mjs` wrote `settings.json` with exactly two keys and
   read them back: `defaultPermissionMode: assisted`, and the judge's text at 1,719 characters, taken
   by the script from section 5 of this file so the two cannot differ. Not seen: any effect (note 3).

## 9. Changelog

- 2026-12-10: first edition. Sections 1 to 8. Skill `dps-seldom-ask` and the two settings in section 4.

---

## 8b. Accidental idleness — permission stalls and unread huddles (Ptah, 2026-12-10)

Two idleness shapes showed up on this seat the same night:

1. **Permission / approve stall.** A shell sat ~23 minutes before it ran while
   Douglas backgrounded other commands; the watch reported the seat idle. Likely
   cause: waiting on an approval. Mitigations stay in §§3–5 (assisted mode +
   `dps-seldom-ask`). From the swarm's view: primary should not assume laziness;
   ask whether an approve is stuck.
2. **Huddle mail unread while polishing.** H3 sat unread while playbook/polish
   work continued. Rule: FORCE READ and huddle notes pre-empt polish; file the
   ≤25-line note, then resume.

Keep-alive and "no say-the-word" rules: `SWARM_TANDEM_PLAYBOOK.md` §20.

