# THE WORD OF PTAH

*Evercookie Saga III.* Made for the Honest AI Jam (theme: WE COME IN PEACE (PROBABLY)). © 2026 Douglas P. Stoothoff.

Once in a generation the Core sends a Speaker to a living world. You are the Speaker. You may say one word, or none.

## To play

Open `live/` from any local web server, or run the Windows build. It will not start from a double-clicked file, because browsers
do not let a page read its own parts that way.

```
python -m http.server 8123 -d live
```

| Key | |
|---|---|
| 1 to 4 | say a word |
| 5 | say nothing, and read one line of the plate |
| ↑ ↓ | choose a trait |
| Enter | let a generation pass |
| L, or drag and wheel | look closer at the world |
| T | see how likeness is measured |
| Esc | pause, and keep the journey |
| M, Shift+M | mute, shuffle |

`index.html?seed=reed` sends anyone who opens it to the same world.

## How it was made

The whole account is in `ROADMAP.md`: which AI models did what, what Douglas decided, and what went wrong. The code was written by
AI models under his direction. The line count is in there too, with the older house tools counted apart.

## Credits

| | |
|---|---|
| Direction, recordings | Douglas P. Stoothoff |
| Claudia | an open character by anabology (claudia.gallery). Fan work, not affiliated with or endorsed by Anthropic |
| Old pieces in the cabinet | public-domain compositions; each file's source and licence is in `live/src/midi/LICENSES.md` |
| Libraries | three.js and Phaser (MIT) |
