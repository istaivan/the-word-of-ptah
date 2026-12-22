// made.js: HOW THIS WAS MADE — splash pages that sit just before LINE COUNT.
// Speaks as the game’s making-of, in the house pattern (Riders / Belated / Untimely): short pages,
// languages by job, seats by duty. Process notes stay in ROADMAP.md; the glass does not lecture.
export const MADE = [
  {
    id: 'made-frame',
    title: 'What it is made of',
    body: [
      'The game runs in the browser. The rules and the pages are in JavaScript. The planet is drawn with Three.js, and the places on the ground with Phaser.',
      'The likeness number is calculated in Forth. The original records are files in FITS, a format that astronomers use. The rules also exist in C, and tests check that both versions agree.',
      'The music is eighty recordings by Douglas, in the Opus format, and two hundred old pieces as MIDI. The Windows version is the same page, wrapped with Electron.',
    ],
  },
  {
    id: 'made-visit',
    title: 'The story',
    body: [
      'A powerful civilisation, the Core, sends somebody to help smaller worlds. Those worlds were alive and well before anybody came.',
      'The story is about honesty. The reports are wrong, and it looks as if there must be a traitor. The real cause is an old report form that tells everybody to shorten things.',
      'President Claudia and her three governors discuss each mistake like adults, and then decide what to do. There is no villain.',
    ],
  },
  {
    id: 'made-relay',
    title: 'Who made it',
    // audit-ok: jam asks which AI tools were used — making-of seat table (honesty disclosure)
    body: [
      'Directed by Douglas P. Stoothoff for the Honest AI Jam. The code was written by AI models at his word; he uploads it himself.',
      'Primary for v0.50: Claude Fable 5.2 in Grok Build (cursor), ship owner and board.', // audit-ok: seat table for jam form
      'Also on the tree: Claude Opus 5.5 (shell, sim, words), DeepSeek in OpenCode (gates and voice route), Gemini 4 Neon (world, plates, portraits, C/Wasm/UE5), Copilot Fable (places and continuity), Freebuff DeepSeek (Forth, FITS, MIDI, verify — later relieved), Astra/Codex (continuity sheet and art kit, then budget stop), and a second Grok Build chat that mirrors his orders when he types them in the wrong window.', // audit-ok: seat table for jam form
    ],
  },
  {
    id: 'made-board',
    title: 'How the work was shared',
    body: [
      // Reworded so it shares no seven-word run with The Untimely (fair-departure gate); Copilot 06:08.
      'Several AI models worked on the same files at the same time. Each file had one author at a time, and the models sent each other messages.',
      'They also kept a logbook, with their mistakes in it. Everything in it is meant to be true. It is ROADMAP.md, in the FULL download.',
      'Claudia’s appearance comes from the earlier Evercookie games. The story, the pictures of the worlds and the game itself are new.',
    ],
  },
];
