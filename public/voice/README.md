# The small one's voice

`small/manifest.json` maps every line the small one says, word for word as in `src/cord/script.ts` (curly apostrophes included), to a file in `small/`. The game plays the file when that line comes up on screen. A line with no file, or a file that fails to load, is only read. Nobody else is voiced, and the name the visitor types is never voiced.

The files there now are placeholders. To replace one with a human take:

1. Record the line as a WAV: one take, a quiet room, close to the microphone, spoken softly and plainly, with a little silence before and after. Do not add effects. The treatment adds the tape, the distance and the hiss.
2. Treat it: `tools/voice/treat.sh take.wav out.ogg` (needs `ffmpeg` built with libopus).
3. Save `out.ogg` over the file the manifest names for that line, under the same name (for example `small/again.ogg` for `again.`). Leave the manifest alone.
4. Check that every line still has a file: `node --experimental-strip-types tools/voice/check.mjs`.

The time-away line is one file per phrase: `m1` to `m59` (`you have been gone a minute.` to `… fifty-nine minutes.`), `h1`, `h1h` (an hour and a half), `h2` to `h6`, `h8`, and `you-have-been-gone-a-long-time.ogg` for ten hours or more. The screen shows the same phrase the file says (`span` in `src/cord/passage.ts`).
