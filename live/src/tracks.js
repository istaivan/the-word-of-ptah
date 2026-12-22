// tracks.js: Douglas P. Stoothoff's recordings, in the shape of the house musicdb.js. cursor chose the eighty, opencode encoded them.
// Each is there as Opus and as Ogg Vorbis, and a build may carry only one of the two: the bar tries the other before it gives a
// track up.
import { MUSIC_DB } from './musicdb.js';
const stem = (f) => f.replace(/\.(opus|ogg)$/, '');
export const TRACKS = MUSIC_DB.map((t) => ({ ...t, file: { opus: `${stem(t.file)}.opus`, ogg: `${stem(t.file)}.ogg` } }));
// No scene has tracks of its own yet. Every scene draws on all eighty, and one that is playing plays on from scene to scene.
export const SCENES = {};
