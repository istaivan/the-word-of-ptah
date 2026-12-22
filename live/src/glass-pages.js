// glass-pages.js: the splash pages v0.51 adds, in the shape of made.js: { id, title, body: [paragraphs] }.
// TUTORIAL is for the player and comes before HOW THIS WAS MADE. HONESTY is for the jam's runners and comes after it,
// immediately before LINE COUNT. Staged by copilot; the primary lands it. Checked by check-pages.mjs.
//
// TUTORIAL speaks as the game: fiction and controls only. No tool, model or file name appears in it, and no number
// from Claudia's rubric, so that a retune does not make a page false. (The numbers of visits, traits and marks are the rules' own.)
// HONESTY states jam facts on Douglas's order. Each claim in it is listed with its source in SOURCES.md.

export const TUTORIAL = [
  // v0.52 (Douglas, 11 December): straightforward English, one idea to a page, a picture beside each, and fewer than 80 words.
  {
    id: 'tut-speaker', title: 'What this game is about',
    body: [
      'You come from the Core, a large and powerful civilisation. You are sent to smaller worlds that need help.',
      'Your help works, but it has a price. Each time you help a world, it becomes a little more like the Core, and a little less like itself.',
      'Your goal is to keep each world alive, and to keep it different from yours.',
    ],
  },
  {
    id: 'tut-visit', title: 'What you do on each visit',
    body: [
      'You visit a world twelve times, thirty years apart. Each time, a report tells you about one problem.',
      'You do one thing. You can use one of four words to fix the problem. Or you can use no word, and check one original record to see whether the report is right.',
      'Then thirty years pass. A problem that you did not fix costs the world some life.',
    ],
  },
  {
    id: 'tut-words', title: 'The four words',
    body: [
      'Each word fixes one kind of problem, and pulls some of the world’s eight traits toward the Core.',
      'Warmth: for a trait that is too low. Pulls 2 traits. A Bend: for a trait that is too high. Pulls 3.',
      'A Mending: for a broken link between two traits. Pulls 5. The Heir: for a shrinking population. Pulls all 8.',
      'The wrong word fixes only part of a problem.',
    ],
  },
  {
    id: 'tut-conference', title: 'When a report is wrong',
    body: [
      'Each report is copied from the one before, and every copy leaves a little out. Slowly, the reports stop being true. They may even send you to the wrong trait.',
      'Only the original records show this. If you check one and find a big mistake, President Claudia calls a conference.',
      'Her three governors each suggest what to do. Nobody is lying, and nobody is the villain. You choose.',
    ],
  },
  {
    id: 'tut-posting', title: 'How you are judged',
    body: [
      'After twelve visits you get a score: the life that is left, multiplied by how different from the Core the world still is.',
      'If you did well, you go on to another world. If not, you get four practice visits first. If a world ends very badly, you get a mark. Three marks end the tour.',
      'Your best score goes into the Hall. You play as one of the governors, and later, if you like, as President Claudia.',
    ],
  },
];

/** v0.51's ten pages, kept and not shown. What they taught is now in the five above, in the guide on the first visit, and under How to play. */
export const TUTORIAL_V051 = [
  {
    id: 'tut-speaker', title: 'The one who is sent',
    body: [
      'The Core is the larger power. Once in a generation it sends one of its own to a living world farther out, to say one word there, or none.',
      'The world was there before anyone came. Its people have their own steps, tides, songs and quiet days, and no need of ours.',
      'President Claudia holds office. Three governors serve her: of the Plates, of the Garden, and of the Threshold. You will be one of the four.',
    ],
  },
  {
    id: 'tut-visit', title: 'One visit',
    body: [
      'Each visit the world has one trouble. A summary from the survey tells you what it is and where.',
      'You do one thing. Say one word over one trait, or say nothing and read one line of the original plate.',
      'Then a generation passes, and you come back to whatever your choice left behind.',
    ],
  },
  {
    id: 'tut-words', title: 'The four words',
    body: [
      'Warmth lifts what is failing. It touches two traits.',
      'A Bend moves what is too much. It touches three. A Mending joins what has come apart. It touches five.',
      'The Heir gives a fading world someone next. It touches all eight.',
      'Every trait a word touches moves toward ours. The wider the word, the more it helps, and the more of themselves they spend on it.',
    ],
  },
  {
    id: 'tut-silence', title: 'Silence, and the plate',
    body: [
      'Say nothing, and the world is not touched. You read one trait on the original plate: what is there, and not what you were told.',
      'The trouble still takes its toll in the years that follow, and in those same years the world goes a little way back toward being itself.',
      'So silence is paid for by them, and a word is paid for by them. You are choosing which.',
    ],
  },
  {
    id: 'tut-conference', title: 'The conference',
    body: [
      'When a plate and a summary disagree by much, the President calls a conference. The years wait for it.',
      'Three governors each offer a reading, and each reading has its price. You may staple the plate to the summaries first and see that trait’s whole history, told and true.',
      'Then you adopt one reading. It is a calm room. Nobody in it is lying, and nobody is the villain.',
    ],
  },
  {
    id: 'tut-ground', title: 'Two pictures',
    body: [
      'From orbit you see the world as the summary gives it. On the ground you see what is there. When the books are wrong, the two disagree.',
      'Each trait has a thing on the ground that shows it. Point at a thing to learn which. When a trait stands nearer to ours than to its own first plate, the thing is taken away and one of ours stands in its place.',
      'They always put out a chair for you.',
    ],
  },
  {
    id: 'tut-posting', title: 'A posting',
    body: [
      'Twelve visits to one world make a posting.',
      'On a field tour, when a posting ends, the President reads how the world stands: how alive it is, and how much of its difference from us it has kept.',
      'If she is pleased, she offers you another world.',
    ],
  },
  {
    // Douglas, 2026-12-11 06:19, word for word: "the player is one of the three named governors, unless theyre in team
    // mode then theyre claudia managing". The page gives no number for what opens the second door: that is still a proposal.
    id: 'tut-doors', title: 'Two doors',
    body: [
      'A journey begins at one of two doors. Behind both, a visit is the same: one word, or none.',
      'In the field, you are one of the three governors, on a long tour from world to world, reporting to the President after each. The other two meet you in conference as your peers.',
      'At the cabinet, you are the President. You manage all three governors, and their worlds come round in turn.',
      'The field door is open from the start. The cabinet door opens once your work is known.',
    ],
  },
  {
    // Only true once the planet faces are landed (gemini's v051-face). If that slice does not land, leave this page out.
    id: 'tut-face', title: 'Every world is its own',
    body: [
      'Each world you are sent to has a name of its own, a body of its own kind, perhaps a moon or three, and one odd thing about it that your brief will mention.',
      'The odd thing may make one kind of trouble a little likelier. It never changes what you may do.',
      'The eight traits are the same eight everywhere. What they are like there is theirs.',
    ],
  },
  {
    id: 'tut-training', title: 'Training, and rest',
    body: [
      'If she is not pleased she does not send you home. She asks you back for a few short visits of training, and then a fresh posting.',
      'If a world is lost, or left very low, she puts a mark beside your name and gives you a rest. A mark is a note. It is not a verdict.',
      'At the third mark she reassigns you, and your best posting goes into the Hall under your initials. You may begin again whenever you like.',
    ],
  },
  {
    id: 'tut-keys', title: 'Keys',
    body: [
      'On these opening pages: X goes to the next page, Z goes back. The dots wrap around to the title. Click a dot to jump.',
      '1, 2, 3, 4 say Warmth, a Bend, a Mending, the Heir. 5 says nothing, and reads the plate.',
      'Up and Down choose the trait. Enter lets a generation pass.',
      'L looks closer at the world; drag to turn it, and use the wheel. T shows the instrument.',
      'In a conference, S staples the plate, and 1, 2, 3 adopt a reading. Esc pauses.',
    ],
  },
];

export const HONESTY = [
  {
    id: 'honest-jam', title: 'For the jam’s runners',
    body: [
      'Made for the Honest AI Jam, 4 to 13 December 2026. The theme was: we come in peace (probably).',
      'The jam asks for a game made with AI, and for the truth about how it was made. The plot of this game is about the same thing: reports that slowly stop being true, although nobody lies.',
      'Directed by Douglas P. Stoothoff. AI models wrote the code at his word. He decides, he plays, and he uploads. No agent uploads.',
      'These pages are a short version. The full logbook is ROADMAP.md, in the FULL download.',
    ],
  },
  {
    id: 'honest-measure', title: 'The likeness number is real',
    body: [
      'A world and the Core are each eight whole numbers from 0 to 255: stone, water, grain, song, salt, shade, flight, stillness.',
      'To compare them, add up the eight differences, divide by the sum of all sixteen numbers, multiply by 1000, round down, and take the result from 1000. Ecologists call this Bray-Curtis similarity.',
      'Three programs calculate it, and tests check that they agree. One is in JavaScript and one is in Forth; the game runs both. The third is in C, and the game does not use it.',
      'The people, the worlds and the four words are invented.',
    ],
  },
  {
    id: 'honest-carried', title: 'What was carried in, and what was not',
    body: [
      'This is the third Evercookie game. Carried in from the house: President Claudia’s appearance in uniform; the board the agents share, the release pipeline, the desktop wrap and the music bar; and two open libraries, Three.js and Phaser.',
      'Not carried: no game code, board, mission, story text or art from either earlier Evercookie game. A gate stops the build if a run of seven words of prose matches one of them.',
      'Claudia is the open character made by anabology. This game is fan work. Anthropic has no part in it and has not endorsed it.',
    ],
  },
  {
    id: 'honest-seats', title: 'Who did what',
    body: [
      'Claude Fable 5.2 in Grok Build: primary, board, ship. Claude Opus 5.5 in Claude Code: shell, rules, words. Gemini 4 Neon in Antigravity: the world from orbit, the plate, the portraits, the C kernel.', // audit-ok: the jam asks which AI tools were used; this page is for its runners, on Douglas's order
      'DeepSeek V4.1 Flash in OpenCode: the gates. The same model in Freebuff: Forth, the plate format, the old pieces of music. Claude Fable 5.2 in GitHub Copilot: the places on the ground, continuity, these pages. Astra in the OpenAI Codex CLI: the continuity sheet and the scenery kit.', // audit-ok: as the line above
      'Three seats left before the first cut: one at its weekly budget, one at a five-hour limit, one relieved by Douglas.',
      'Pictures: the portraits and the three place paintings came from image models; the things on the ground and the world from orbit are drawn by code. Music: Douglas’s own recordings, and public-domain pieces as MIDI.',
    ],
  },
  {
    id: 'honest-wrong', title: 'Where the AI got it wrong',
    body: [
      'The first rules failed their own claim: trusting every summary won on 98 worlds in 100. They were rewritten until a check held.',
      'A portrait was recorded as checked, with five stars on each shoulder. Another AI enlarged it and counted six. The record was corrected, and a new picture was made.',
      'Version 0.51 was hard to understand. A person played it and said that it talked in cryptic poetry. For version 0.52 every instruction, every conference and every spoken line was rewritten in plain English.',
      'The AI in charge missed its messages more than once. Version 0.51 was packed with mistakes in it that another AI had found. One of them let practice scores onto the score list. Version 0.52 corrects them.',
    ],
  },
  {
    id: 'honest-limits', title: 'What was not tested',
    body: [
      'The Windows program is unsigned, so Windows will warn on first run. There is no desktop build for anything else; the browser version is the portable one.',
      'The recordings are in the Opus format only. A browser that cannot play them can use the old pieces in the music cabinet instead.',
      'Programs have played this game many thousands of times. Very few people have. Whether it is clear, and whether it is fun, only a person can say.',
      'Claudia’s humour was learned from private notebooks. They are not in any download.',
    ],
  },
];
