# PULSE: smile gate + landing page (steps 1 to 3)

    npm install     # also copies MediaPipe wasm and downloads the face model
    npm run dev     # main experience
    npm test        # classifier tests

- `/`        robot gatekeeper + smile gate, then the 3D landing page
- Landing scene: `src/landing/LandingScene.jsx` (PARAMS = how each mood changes the world)
- `/?debug`  live scores, face-mesh toggle, calibration button

Tuning lives in `src/emotion/classifier.js` (CONFIG). Robot poses live in `src/scene/Robot.jsx` (MOODS).

## Test on your phone
    npm run dev:phone     # HTTPS on your LAN (phones need HTTPS for the camera); accept the certificate warning

## Deploy to Vercel
1. Push to GitHub, import the repo in Vercel (framework: Vite, defaults are fine).
2. Vercel runs `npm install`, which downloads the face model and copies the wasm, then `npm run build`.
   The build stops with a clear message if either file is missing.
3. `vercel.json` sets long cache headers for `/models` and `/wasm` and allows the camera for your own origin.

## Waitlist (Supabase)
1. Run `supabase.sql` in the Supabase SQL editor.
2. Copy `.env.example` to `.env` and fill in your project URL and anon key (same two variables in Vercel).
3. Without these variables the form runs in demo mode and saves nothing.
