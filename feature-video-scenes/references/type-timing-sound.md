# Type, tension and sound

Taken from the Launch Week 16 "type on the beat" piece. `example-correlated-logs-scene.tsx` has a full working version.

## Type treatment

- **One size for every word.** Set a single font size on the stage (e.g. `font-size: 3.2cqw` with `container-type: inline-size`). Hierarchy comes from position, color (`--type` #ededed, `--dim` #8f8f8f, accent `--green` #3ecf8e) and timing, not size. The only exception is a deliberately smaller secondary line (the URL at 0.75em).
- **Fonts:** any one distinctive mono or pixel face works (Launch Week 16 used Geist Pixel). Pick one the page can actually load. Studio's CSP blocks Google Fonts, so use a font Studio already ships (Source Code Pro), or copy a local `.woff2` into an untracked `apps/studio/public/dev-scene/` folder and declare it with `@font-face`. Wait for `document.fonts.load(...)` before playing, so the first frame isn't a fallback font.
- **Fixed centre line.** The anchor line stays on the vertical centre the whole time; new lines hang below it and push up. Pad the sides by about 16cqw.
- **Words click in, never fade.** Text appears in discrete steps: a whole word, a backspace, a digit. Backspacing ("Launch Week" → "LW") reads as typing.
- **No reflow.** Use a ghost/live stack: an invisible `.ghost` span holds the final text's width, and an absolutely positioned `.live` span shows the changing text. Hidden words use `visibility: hidden` (not `display: none`) so the layout is reserved.
- **Line push:** each new line pushes the stack up one line height in **110ms `cubic-bezier(0.16, 1, 0.3, 1)`** (fast, hard settle). Splits and slides use the same curve at about 380ms.
- **Two-step reveals:** first "5", then " days"; first "Get", then " your", then " card". The second half lands on its own beat.
- **Decode or roll before you lock:** cycle random digits or glyphs, then land on the real value with a heavy click.
- Respect `prefers-reduced-motion` by turning off the push animation.

## Tension and timing

- **Beat grid.** Pick a tempo (128 BPM, so `SPB = 60/128`) and express every cue in beats: `at(beat, fn, { p, v, heavy })`. The cue list is the score.
- **Accelerate into a landing.** Space a run with an ease-in curve: `at(1 + Math.pow(k / K, 1.8), ...)` for K steps. Backspaces use shrinking gaps (`[2, 2.3, 2.55, 2.75, 2.9, 3.0]`). A list of days uses shrinking gaps too (`[4, 5, 5.75, 6.25, 6.6]`), and the delay before each secondary detail shrinks as well (`[0.25, 0.2, 0.15, 0.1, 0.08]`).
- **Build-ups:** before a payoff, add a run of silent-picture clicks with rising volume (`v: 0.18 + i*0.04`) on halving gaps (`9, 9.25, 9.5, 9.625, 9.75, …`), then a heavy click on the reveal.
- **Hold, then release.** Let a landed state sit for a beat or two before the next move. Shift whole sections with an offset (`SHIFT = 3.5` beats) instead of retiming every cue.
- **Picture leads sound by one frame:** fire the visual `LEAD = 1/30`s before the click so they read as one.
- **End on the mark.** Bring in the logo in two clicks: the bolt first, then the wordmark.

Applying this to product UI scenes: put tab switches, row highlights, panel opens and expands on beats. Walk a highlight down a list with an accelerating spacing, and put a heavy click on the row that matters.

## Sound: synthesised key clicks (Web Audio)

No audio files. Each click has three parts:

```js
const env = (g, t, peak, dec) => {
  g.gain.setValueAtTime(peak, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dec)
}

function keyClick(t, p = 1, v = 1, heavy = false) {
  const j = 0.92 + Math.random() * 0.16 // humanize pitch
  const tick = (tt, vv, f) => {
    // bandpassed noise burst = the "tick"
    const s = ctx.createBufferSource(),
      bp = ctx.createBiquadFilter(),
      g = ctx.createGain()
    s.buffer = noiseBuffer
    bp.type = 'bandpass'
    bp.frequency.value = f * j * p
    bp.Q.value = 1.4
    env(g, tt, vv, 0.018)
    s.connect(bp).connect(g).connect(master)
    s.start(tt)
    s.stop(tt + 0.03)
  }
  tick(t, 0.9 * v, 3800)
  const o = ctx.createOscillator(),
    g = ctx.createGain() // pitched body = the "thunk"
  if (heavy) {
    o.frequency.setValueAtTime(170 * p, t)
    o.frequency.exponentialRampToValueAtTime(55, t + 0.07)
    env(g, t, 0.9, 0.11)
    o.start(t)
    o.stop(t + 0.13)
    tick(t + 0.004, 0.8, 2400)
  } else {
    o.frequency.setValueAtTime(210 * j * p, t)
    o.frequency.exponentialRampToValueAtTime(120 * p, t + 0.03)
    env(g, t, 0.35 * v, 0.035)
    o.start(t)
    o.stop(t + 0.04)
  }
  o.connect(g).connect(master)
  tick(t + 0.055, 0.35 * v, 5200) // key release
}
```

- `noiseBuffer`: 1 second of `Math.random()*2-1` mono noise, created once.
- **Master chain:** `gain(0.85) → DynamicsCompressor(threshold -14, ratio 4) → destination`.
- **Variation:** `p` sets pitch (raise it through a run: `p: 1 + i*0.12`), `v` sets volume (lower it for secondary details, about 0.45), `heavy` is for landings and reveals.
- **Schedule every click up front** at `T0 + beat*SPB` on the audio clock, then drive visuals from a `requestAnimationFrame` loop that reads `ctx.currentTime - outputLatency` and fires each cue once it's due. This keeps picture and sound locked.
- Audio needs a user gesture: start from a "Play with sound" button (or a key) that calls `ctx.resume()`. On restart, fade the old master out and build a new one.

## Music

- **Source:** Epidemic Sound. Use its MCP connector if it's connected (it can search by BPM and mood and cut a track to length). Otherwise use the site in the browser pane while the user is signed in. A free account can't download, and downloading asks the user to confirm the license scope; that confirmation is theirs to give (Creator covers social, websites, boosted posts and business work, not digital ads, events or internal use). Ask before downloading.
- **Pick:** 120–130 BPM, minimal electronic or techno, with a clear drop. Shortlist about 5 with BPM and mood, then let the user preview and choose.
- **Find the grid and the drop** with ffmpeg, no extra libraries: decode to mono 8 kHz s16le, once low-passed at 150 Hz and once full-band. Compute RMS per 10–20 ms, look for where loudness roughly doubles (the drop), and find kick onsets. Check that the onsets fall on multiples of `60/BPM` from 0:00; most library tracks start on the grid.
- **Align:** set the film's BPM to the track's. Put the reveal (the feature name) on an integer film beat and start the track at `(dropBeat - revealBeat) * SPB` seconds, so the build sits under the opening line and the drop hits the name.
- **Play it on the same AudioContext:** `fetch` → `decodeAudioData` (cache the buffer) → `BufferSource` → its own gain → `ctx.destination` (keep it out of the click compressor). Call `start(t0, offsetSeconds)`, fade out over the last 4 beats, and stop on restart. `ctx.suspend()` pauses music and picture together.
- Keep the file in the untracked `apps/studio/public/dev-scene/` folder. Never commit licensed audio.
- **End on the track's real ending, not a fade.** Find the last kick near the end of the track and its tail. Splice the opening stretch onto the final bars on a bar line (`ffmpeg ... -filter_complex acrossfade=d=0.03`), with the film beat to track beat offset matching mod 4 on both sides. Put the last kick on the logo's final reveal, then re-check the onsets in the spliced file to confirm the drop and the last kick land on their film beats.

## Learned on Connected Logs

- **Words that appear click in, with no motion.** Only words that replace another word move.
- **Swapping words in place:** slide. The new word slides down into place while the old one slides down and out, clipped to the line, over 320ms `cubic-bezier(0.16, 1, 0.3, 1)`, one change per beat. 3D flips read as squashing or vertical flipping; skip them unless asked.
- **Endings are short.** The logo goes bolt → wordmark on the track's last kick, then cut to black two beats later. No long hold, no fade.
- **Pacing:** scroll fast (the logs list settles in about 1.4s), but give each panel or tab state 1.5–2.5 beats so a viewer can read it.
- **Selecting a log in the timeline** opens that log in the panel (the header changes, it jumps to Overview) while the row picked in the list stays lit, the same as Studio.
- **No dead beat after the title.** Bring the UI in on the very next beat, rows rippling in top to bottom (about 22ms apart) with a brush stroke: about 24 tiny bandpassed noise bursts, quickening and climbing in pitch.
- **Order: select, open, then zoom.** Light the picked row, let it hold, open the detail panel, and only then push in (about 25%, over 900ms, expo-out). Never zoom before or at the same moment as the selection. Keep the detail panel narrower than the list (about 820 on a 1371-unit-wide layout).
- **Let the last line breathe:** hold the final type line for about a bar before the logo, then cut to black two beats after the wordmark.
- **Scramble = stepped decode, never per-frame noise.** About 9 discrete steps on the cue timeline, spaced `Math.pow(k/9, 1.8)` across one beat so it slows into the lock. Each step has a click, the lock gets a heavy click, locked letters grow left to right, and each step is a fixed frame (deterministic glyphs, so it doesn't flicker between steps). Put the lock on the drop or another hit. Define step and glyph constants before the module-level cue list is built.
- **Exit = the entrance in reverse.** Whatever way something came in, it leaves the same way played backwards (rows fade and drift out bottom to top at the same stagger; the panel slides back down the way it rose). No new exit moves: squashes, snaps and sideways sweeps read as cheesy. A plain fade on its own reads as lazy.
- **The music must end, not carry on.** Stop the groove dead a beat before the logo (40ms fade-out), leave a beat of silence, hit the logo mark with the sub drop, and put the track's real final hit on the wordmark, letting its tail ring over the cut to black.
