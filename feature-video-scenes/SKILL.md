---
name: feature-video-scenes
description: Build animated, screen-recordable marketing video scenes for a Supabase Studio feature. Reads a reference (launch blog post, brief), confirms the story beats with the user, finds the feature's real UI components, renders them with fake data in a local dev-only scene page, and turns them into a dark, 16:9, beat-timed story with type and sound. Use when asked to make a video, demo, promo, launch clip, or "scene" for a feature, or to "find the components and show them in the browser" for marketing.
license: MIT
metadata:
  author: MildTomato
  version: '1.0.0'
---

# Feature video scenes

Goal: a local page that plays a short story about one feature, built from the feature's **real components** with **fake data**, framed and timed so it can be screen-recorded straight into a video.

**Read `references/feedback.md` first.** It holds every correction from the first video, and each one cost a round of feedback. Get these right the first time:

1. **Scene, not product.** Import real components into a scene route with fake data. Don't open the hosted dashboard, don't use real projects, don't ask which org.
2. **Story, not catalog.** A grid of components is a starting point, never the deliverable. Script the user's journey.
3. **Use the whole frame.** No big faded panels or dead space. Move, scale, widen and recompose freely — it's marketing, not a pixel-true screenshot.
4. **Keep context visible.** When drilling into detail, keep the thing that was picked on screen (e.g. the selected log row stays lit, the detail panel opens below it).
5. **Video-ready by default.** Dark, 16:9, keyboard controls, loops — without being asked.

## 0. Start from the reference, confirm the beats

The story comes from the feature's own messaging, not from the code. Before building anything:

1. **Get the reference.** Ask for, or find, the launch blog post, messaging brief or feature page (search your team's docs for "<feature> blog post" and check the launch page for the current version; posts get renamed and old drafts get marked deprecated). Use the current name of the feature from the post, not the codebase name.
2. **Pull out the beats.** The problem in one line, the turn (what changes), the 2–4 key ideas (often a list or table in the post), the surfaces (Dashboard / CLI / MCP / skills), the sign-off.
3. **Ask the user about the feature** before writing beats, in one short set of questions (AskUserQuestion works well). Don't guess any of these:
   - **The product name to announce**, exactly as it should read on screen. Offer the post's title as the default (for example "Supabase Storage: Versioning" reads as "Storage Versioning").
   - **The surfaces line**, if there is one: which surfaces it's available in (Dashboard, CLI, MCP, supabase-js, Skills…). Only name surfaces the user confirms. Never make one up from the post's code samples.
   - **The music:** the track comes from Epidemic Sound, the team's music provider. Ask for the mood, and shortlist new tracks with the user now (step 7 below), not after the build.
   - Anything that must be shown, or avoided.
4. **Announce the product name.** It gets its own reveal beat ("Introducing" then the name, decoded and locked on the music's drop). A tagline ("Storage now has an undo.") can sit next to it or before it, but it never replaces the name.
5. **Keep words to a minimum.** The UI tells the story; type is punctuation. A short problem line is good (e.g. "A request fails." with "500" on the right), then the feature name, maybe one short line for the surfaces, then the logo. No explainer lists, no tables on screen. Every type line sits exactly on the stage's centre line, so don't reserve empty space under it for lines that might come later. When the user critiques how something looks, fix the look; don't remove it unless they say to.
6. **Propose a beat sheet** to the user: a short numbered list with roughly 6–10 beats, each saying what's on screen (type card or which component), the words on screen, and roughly how long. Mark which beats use real components and which are type.
7. **Wait for a yes** (or edits) before building. This is the one place to stop and ask; after that, build without check-ins. The music pick happens here too: the film is timed to the chosen track's tempo and drop, so a film built silent and scored later gets retimed.

## 1. Find the components

- `git log --oneline -i --grep="<feature>"`, then `git show --stat <sha>` on each hit to list touched files.
- Read the components and their `*.platform.test.tsx` / `*.test.tsx` — tests hold fixture shapes and the props each part needs.
- Sort them:
  - **Presentational** (props in, markup out) → import directly. These are the stars.
  - **Needs live state** (`useQuery`, table context, feature flags, router) → don't fight it. Use its presentational children, or build a close look-alike from the real atoms (icons, badges, dots, status codes). Tell the user which parts are look-alikes.
- Show the user the list briefly, then build — don't wait for approval unless something's ambiguous.

## 2. Build the scene route

File: `apps/studio/routes/dev-<feature>-scene.tsx` (TanStack file route; `routeTree.gen.ts` regenerates itself — never edit it). URL has **no** `/dashboard` prefix: `http://localhost:<port>/dev-<feature>-scene`. Keep it uncommitted unless asked.

Skeleton (see `references/example-correlated-logs-scene.tsx` for a full working version):

- `validateSearch: (s) => ({ shot: Number(s.shot) || 1 })` → one shot per `?shot=N`.
- **Stage:** lay out on 1920×1080, fit to window with CSS `zoom` (crisp text; `transform: scale` blurs). `zoom = min(innerWidth/1920, innerHeight/1080)`, recomputed on resize.
- **Dark theme:** set `data-theme="dark"` and class `dark` on `document.documentElement` in an effect, restore on unmount. A dark wrapper div does **not** work — theme tokens are derived on `<html>`.
- **Keys:** ←/→ shots, `h` hide the label (clean recording), space pause, `r` restart.
- **Fake data:** one coherent story (a named user, one request that fails in an interesting way, plausible paths/messages). Build rows with a small `log(id, offsetMs, fields)` helper so timestamps line up.
- Shot 1 is the story. Later shots are clean single-component plates (expanded view, empty states, etc.) an editor can cut to.

## 3. Script the story

Drive component state from a timeline, not real interaction. A cue list `{ at, patch }` applied to one state object works well; components stay controlled.

Example arc (correlated logs):

1. Rows fill the stage background and scroll past.
2. Scroll eases to a stop; the interesting row (a 500) lights up, the rest dim.
3. The list scrolls so that row sits near the top; a wide detail panel slides up beneath it.
4. Panel walks its tabs: loading skeleton → rows step in → "+N more" expands → highlight walks down to the culprit → open it → raw JSON → who was affected.

Stagger list rows on first appearance (CSS keyframe on `li`, `nth-child` delays ~80ms). Keep elements keyed so only new rows animate.

## 4. Type, tension, sound

Follow `references/type-timing-sound.md`. The short version:

- **Type:** one size for every word, on a fixed centre line; words click in and backspace; ghost/live stacking so nothing reflows; lines push up in 110ms `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Tension:** everything lands on a beat grid (e.g. 128 BPM). Accelerate into landings (`Math.pow(k/K, 1.8)` spacing), roll values before they settle, hold a beat before a release, reveal in two steps. Picture lands one frame before its sound.
- **Sound:** synthesised mechanical key clicks (Web Audio, no files): bandpass noise tick + pitched thunk; a heavier variant on landings; pitch climbs through runs; master compressor. The **audio clock** drives the timeline.

## 5. Run and check it

- Port 8082 is often another worktree's Studio. Check with `lsof -a -p <pid> -d cwd`; **never kill another worktree's server**. Add a `.claude/launch.json` entry on a free port:
  `env STUDIO_PORT=8083 mise exec node@<.nvmrc> pnpm@<packageManager> -- pnpm --filter studio dev`
- Fresh worktree with no `apps/studio/node_modules`? Run `mise exec node@<.nvmrc> pnpm@<packageManager> -- pnpm install --frozen-lockfile --filter studio...` (in the background).
- First load compiles for ~10–20s (blank page with a spinner) — wait, don't debug.
- Verify with screenshots at several points in the timeline (restart with `r`, then capture at e.g. 1s, 3.5s, 5s, 10s). Typecheck the file.

## 6. Export an MP4

The user wants a file at the end. Use `references/export-film.mjs`:

- The scene needs an export mode (`?export=1`) that hides the label. It should set `window.__filmStartWallMs` when playback starts (wall-clock time of film t=0) and expose `window.__renderFilmAudio()`, which renders the whole mix (music, clicks, effects) with an `OfflineAudioContext` and returns a base64 WAV. See the example scene.
- **Drive the picture from the wall clock in export mode.** Headless Chrome's audio clock drifts behind wall time, so a picture driven by `ctx.currentTime` falls further behind the offline-rendered soundtrack (about 1.5s by the end of a 16s film). With `?export=1`, compute film time as `(performance.now() - startPerfMs) / 1000` instead. See `useFilm` in the example scene.
- If Playwright's bundled Chromium isn't downloaded, set `CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"` (or your Chrome's path).
- Check sync before handing over: pull a few frames with ffmpeg (`select='eq(n\,150)+...',tile=5x1`) at the times the drop and the logo should land.
- Run: `node references/export-film.mjs <repo>/node_modules/.pnpm/playwright@<v>/node_modules/playwright/index.mjs "http://localhost:<port>/dev-<feature>-scene?shot=1&export=1" <out.mp4> <seconds>`
- It opens headless Chromium at 1920×1080, presses Enter, captures every frame over CDP screencast with timestamps, lines them up with film t=0, and builds a 60fps H.264 MP4 with AAC audio using ffmpeg.
- **Never deliver without the Epidemic Sound track.** A clicks-only export is not done. Each film gets its own track from Epidemic Sound, chosen with the user; don't offer an earlier film's track as a shortcut.
- Save it in an untracked folder in the worktree (for example `video-export/`). Never commit it; it contains licensed music.

## Working style

- The user iterates fast and sends notes mid-task. Make small edits, re-verify, and report in a few plain lines.
- Lead with the result; list which parts are real components vs look-alikes; nothing committed.
