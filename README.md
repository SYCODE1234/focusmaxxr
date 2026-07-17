# Focusmaxxr

An attention-training game: stare at the dot in the middle of a black screen. The
webcam watches your gaze — look away and the challenge ends. Everything runs in
the browser; no video or data ever leaves the device. Endless-mode high scores
are saved locally in the browser.

## Run locally

```sh
cd attention-trainer
npm start
```

Then open **http://localhost:8734** in Chrome or Safari (not the index.html file
directly) and allow camera access.

## Deploy (GitHub Pages)

The site lives in `docs/`, so GitHub Pages can serve it straight from the main
branch:

1. Push this repository to GitHub
2. Repo → Settings → Pages → Source: "Deploy from a branch", branch `main`,
   folder `/docs`

The site goes live at `https://<username>.github.io/focusmaxxr/`. (GitHub Pages
is HTTPS, which the camera API requires.)

## Layout

- `docs/` — the site (single-page app + MediaPipe model/wasm in `vendor/`)
- `local-server.js` — static server for local development
- `test/e2e.js` — headless-Chrome end-to-end test (fake canvas webcam); `npm test`

## Modes

- **Timed Challenge** — set minutes/seconds; survive the full duration to pass.
- **Endless Mode** — keep staring as long as you can; your top 10 times are kept
  as local high scores.

No timer is shown during a challenge; your focused time is revealed at the end.

## How it detects "looking away"

MediaPipe FaceLandmarker reports iris positions, eye-direction blendshapes, and
head pose ~30×/s. A 2.5 s baseline is captured while you stare at the dot; the
challenge fails if iris position, eye direction, or head orientation deviates
from baseline for >0.3 s, the face leaves the camera for >1.2 s, or the tab is
hidden. Blinks are ignored. Iris tolerance adapts to the camera's measured
jitter during the baseline. Tuning constants live at the top of the script in
`docs/index.html`.
