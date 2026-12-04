// Records the scene's film shot to an MP4: headless frames + offline-rendered audio, muxed with ffmpeg.
// Usage: node export-film.mjs <playwright index.mjs path> <url> <out.mp4> <seconds>
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

const [, , playwrightPath, url, outPath, secondsArg] = process.argv
const { chromium } = await import(playwrightPath)
const seconds = Number(secondsArg)
// Slow-motion factor: picture plays at this speed while capturing, then frames are retimed
const speed = Number(process.env.SPEED || 1)
const work = join(process.env.TMPDIR ?? '/tmp', 'film-export-frames')
rmSync(work, { recursive: true, force: true })
mkdirSync(work, { recursive: true })

const browser = await chromium.launch({
  // Optional: point at an installed Chromium when the bundled one isn't downloaded
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--autoplay-policy=no-user-gesture-required', '--force-device-scale-factor=1'],
})
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
await page.goto(speed < 1 ? `${url}&speed=${speed}` : url, { waitUntil: 'load' })
await page.waitForFunction(() => typeof window.__renderFilmAudio === 'function', null, {
  timeout: 120000,
})
await page.evaluate(() => document.fonts.ready)
await page.waitForTimeout(1500)

console.log('rendering audio')
const wavB64 = await page.evaluate(() => window.__renderFilmAudio())
writeFileSync(join(work, 'audio.wav'), Buffer.from(wavB64, 'base64'))

const cdp = await page.context().newCDPSession(page)
const frames = []
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  frames.push({ data, ts: metadata.timestamp * 1000 })
  await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
})
if (speed < 1) {
  // Slows every CSS animation and transition to match the film clock
  await cdp.send('Animation.enable')
  await cdp.send('Animation.setPlaybackRate', { playbackRate: speed })
}
await cdp.send('Page.startScreencast', {
  format: 'jpeg',
  quality: 95,
  maxWidth: 1920,
  maxHeight: 1080,
  everyNthFrame: 1,
})

console.log('playing')
await page.keyboard.press('Enter')
await page.waitForFunction(() => typeof window.__filmStartWallMs === 'number', null, {
  timeout: 60000,
})
const startMs = await page.evaluate(() => window.__filmStartWallMs)
await page.waitForTimeout((seconds * 1000) / speed + 800)
await cdp.send('Page.stopScreencast')
await browser.close()

// Convert to film time, then hold each frame until the next, from the frame on screen at film time 0
for (const f of frames) f.ts = startMs + (f.ts - startMs) * speed
const usable = frames.filter((f) => f.ts <= startMs + seconds * 1000)
let first = usable.findLastIndex((f) => f.ts <= startMs)
if (first < 0) first = 0
const kept = usable.slice(first)
const lines = []
kept.forEach((frame, i) => {
  const name = `f${String(i).padStart(5, '0')}.jpg`
  writeFileSync(join(work, name), Buffer.from(frame.data, 'base64'))
  const from = Math.max(frame.ts, startMs)
  const to = i + 1 < kept.length ? kept[i + 1].ts : startMs + seconds * 1000
  lines.push(`file '${name}'`, `duration ${Math.max(0.001, (to - from) / 1000).toFixed(4)}`)
})
lines.push(`file 'f${String(kept.length - 1).padStart(5, '0')}.jpg'`)
writeFileSync(join(work, 'frames.txt'), lines.join('\n'))
console.log(`frames captured: ${kept.length}`)

execFileSync(
  'ffmpeg',
  [
    '-v', 'error', '-y',
    '-f', 'concat', '-safe', '0', '-i', join(work, 'frames.txt'),
    '-i', join(work, 'audio.wav'),
    '-vf', 'fps=60,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '14',
    '-c:a', 'aac', '-b:a', '320k',
    '-t', String(seconds),
    outPath,
  ],
  { stdio: 'inherit' }
)
console.log(`wrote ${outPath}`)
