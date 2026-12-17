# PULSE: smile gate (steps 1 + 2)

    npm install     # also copies MediaPipe wasm and downloads the face model
    npm run dev     # main experience
    npm test        # classifier tests

- `/`        robot gatekeeper + smile gate
- `/?debug`  live scores, face-mesh toggle, calibration button

Tuning lives in `src/emotion/classifier.js` (CONFIG). Robot poses live in `src/scene/Robot.jsx` (MOODS).
