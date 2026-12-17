// Runs before `vite build`: fail loudly if the model or wasm files are missing,
// instead of shipping a site whose camera feature silently breaks.
import { existsSync, readdirSync } from 'node:fs';

const hasWasm = existsSync('public/wasm') && readdirSync('public/wasm').some((f) => f.endsWith('.wasm'));
const hasModel = existsSync('public/models/face_landmarker.task');

if (!hasWasm || !hasModel) {
  console.error('\n[check-assets] Missing files:');
  if (!hasWasm) console.error('  - public/wasm/*.wasm       (run `npm run setup`)');
  if (!hasModel) console.error('  - public/models/face_landmarker.task  (run `npm run setup`, or download it manually)');
  process.exit(1);
}
console.log('[check-assets] ok');
