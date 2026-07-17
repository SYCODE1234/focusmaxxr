# Focusmaxxr

An attention-training game: stare at the dot in the middle of a black screen. The
webcam watches your gaze — look away and the challenge ends. Gaze analysis runs
entirely in the browser; the video never leaves the device. Endless-mode scores
can be submitted to an online leaderboard.

## Run locally

```sh
cd attention-trainer
npm start
```

Then open **http://localhost:8734** in Chrome or Safari (not the index.html file
directly) and allow camera access. The local server includes an in-memory
leaderboard, so everything works offline.

## Deploy to the web (Cloudflare Pages, free)

One-time setup:

1. Create a free account at https://dash.cloudflare.com/sign-up
2. `npx wrangler login` (opens the browser to authorize)
3. `npx wrangler kv namespace create SCORES` — paste the printed id into
   `wrangler.toml` replacing `REPLACE_WITH_KV_NAMESPACE_ID`

Deploy (first run creates the project):

```sh
npm run deploy
```

The site goes live at `https://focusmaxxr.pages.dev`. The leaderboard API
(`functions/api/scores.js`) deploys with it automatically.

## Layout

- `public/` — the site (single-page app + MediaPipe model/wasm in `vendor/`)
- `functions/api/scores.js` — leaderboard API (Cloudflare Pages Function + KV)
- `local-server.js` — local static server + in-memory leaderboard API
- `test/e2e.js` — headless-Chrome end-to-end test (fake canvas webcam); `npm test`

## Modes

- **Timed Challenge** — set minutes/seconds; survive the full duration to pass.
- **Endless Mode** — keep staring as long as you can; submit your time to the leaderboard.

No timer is shown during a challenge; your focused time is revealed at the end.

## How it detects "looking away"

MediaPipe FaceLandmarker reports iris positions, eye-direction blendshapes, and
head pose ~30×/s. A 2.5 s baseline is captured while you stare at the dot; the
challenge fails if iris position, eye direction, or head orientation deviates
from baseline for >0.3 s, the face leaves the camera for >1.2 s, or the tab is
hidden. Blinks are ignored. Iris tolerance adapts to the camera's measured
jitter during the baseline. Tuning constants live at the top of the script in
`public/index.html`.

Note: the leaderboard trusts the client — treat it as friendly competition, not
an anti-cheat system.
