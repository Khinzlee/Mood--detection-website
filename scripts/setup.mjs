// Copies the MediaPipe WASM runtime into /public and downloads the face model,
// so the app runs from your own origin (no CDN calls at runtime).
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

try {
  const src = 'node_modules/@mediapipe/tasks-vision/wasm';
  if (existsSync(src)) {
    cpSync(src, 'public/wasm', { recursive: true });
    console.log('[setup] copied MediaPipe wasm -> public/wasm');
  } else {
    console.warn('[setup] wasm folder not found yet; run `npm run setup` after install');
  }

  mkdirSync('public/models', { recursive: true });
  const dest = 'public/models/face_landmarker.task';
  if (!existsSync(dest)) {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
    console.log('[setup] downloaded face_landmarker.task');
  } else {
    console.log('[setup] model already present');
  }
} catch (err) {
  console.warn(`[setup] could not finish (${err.message}).`);
  console.warn(`[setup] download the model manually:\n  ${MODEL_URL}\n  -> public/models/face_landmarker.task`);
}
