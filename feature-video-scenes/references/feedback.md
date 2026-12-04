# Feedback from the first video (Connected Logs)

Every line here took at least one round of correction. Read it before building, and check the scene against it before showing the user.

## Approach

- "Find the components and show them" means **import the real components into a scene with fake data**. Don't open the real dashboard and don't ask which org or project.
- Make it **dark and framed for video** from the start (16:9 stage, label you can hide).
- When asked to "do one as an example", that means **animate it**: state changes over time, not a static grid.
- **Tell a story.** Example: scrolling through logs in Unified Logs, then a row is picked and the panel appears. It doesn't need to be realistic: move things, scale them, recompose for marketing.
- **Start from the reference** (launch blog post or brief). Pull out the beats, propose them, and get a yes. Use the post's current feature name.

## Layout and type

- **Use the space.** No big faded copies of the UI sitting in the background.
- Log rows can **fill the stage background directly**, with no card around them.
- **Keep the picked thing visible:** the selected row stays above the detail panel. The panel sits below it, centred and not too wide (about 820 on a 1371-unit layout).
- The **list must be long enough** that it never runs out on screen at any zoom (80 rows here).
- **Very little text.** No explainer lists or tables.
- **Every type line sits exactly on the stage's centre line**, horizontally aligned. Left word and right word share the line. Measure it.
- **When the user critiques how something looks, fix the look. Don't delete it.** ("I hate that it's higher" meant move it, not remove it.)
- The font doesn't need to be Geist. Use one strong mono or pixel face that the page can load.

## Motion

- **Words that appear click in, with no motion.** Only words that replace another word move.
- **Swapping words:** slide the new one down into place while the old one slides down and out, clipped, one per beat. Not 3D flips: rotateX read as squashing, and rotateY read as "vertical flipping".
- **Scrambles are stepped decodes** like the Launch Week 16 piece: about 9 clicked steps, slowing into a heavy lock, landing on a hit. Never per-frame random noise.
- **Exits are the entrance in reverse.** No new exit moves (squash, snap, sweep: "cheesy"), and no bare fade ("lazy").
- **No dead beat after the title.** The UI comes in on the next beat (rows ripple in with a brush sound) to build tension.
- **Order: select, then open, then zoom.** Never zoom before or at the same moment as the selection, and make the zoom big enough to feel (about 25%).
- **Pacing:** scroll fast, but give each tab or panel state enough time for a person to read it (about 1.5 beats; never stack two changes on one beat). **Don't overcorrect "let it breathe":** the pick comes as soon as the scroll settles, the panel opens one beat after the pick, the push-in follows within a beat, and the last line holds 2 beats before the logo. The final cut runs about 18s at 125 BPM.
- **Get to the logo fast.** The music edit must land the logo on a downbeat, so move the logo by whole bars and re-cut the track each time.
- Step list rows in when they first appear.

## Sound and music

- More sound than you think: clicks on every change, ticks on scroll, row ticks, error and found tones, sub drops on big moments. **Whooshes must be subtle**, not cheesy.
- **Music:** Epidemic Sound through the browser pane (the user signs in). The user confirms the license dialog. Shortlist tracks at about 125 BPM; we used "Arterial" by Shiruky.
- **Edit the track to the film:** the drop on the title reveal, and **an ending that resolves on a downbeat**. Stopping mid-bar, or using a plain last kick on beat 4, sounds broken. What worked: cut on the bar line back to the drop impact under the logo and let it ring out.
- **The end must be short:** hold the last type line about 2 beats, logo in two steps, cut to black two beats after the wordmark. Don't hold the logo.

## Delivering

- The user wants an **MP4 export** at the end (see SKILL.md, step 6).
- The user iterates fast with notes sent mid-task. Apply each note exactly, re-verify, and say what changed in a few plain lines.

# Feedback from the second video (Storage Versioning)

- **Ask about the feature before the beat sheet.** The product name to announce, the surfaces, the music and anything to show or avoid all come from the user. A beat sheet alone isn't asking.
- **Announce the right product name.** The film said "Storage now has an undo." and never said "Storage Versioning". The name gets its own reveal on the drop; a tagline is extra, not a stand-in.
- **The surfaces line was invented.** "Dashboard · supabase-js" came from the post's code samples, not from the user. Only name surfaces the user confirms.
- **Music comes from Epidemic Sound, every time.** Building silent and offering to reuse the last film's track missed the point. Shortlist new tracks on Epidemic Sound with the user while confirming beats, and time the film to the chosen track.
- **Export clock:** headless Chrome's audio clock drifts, so the exported picture ran up to 1.5s behind the sound. In export mode, the picture follows the wall clock.
