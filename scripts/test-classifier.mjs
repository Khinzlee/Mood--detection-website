import { ExpressionEngine } from '../src/emotion/classifier.js';

const run = (engine, blend, ms, t0) => {
  let out, t = t0;
  for (; t < t0 + ms; t += 33) out = engine.update(blend, t);
  return { out, t };
};
const face = (o = {}) => ({ mouthSmileLeft: 0, mouthSmileRight: 0, ...o });
const check = (name, ok) => { console.log(ok ? 'PASS' : 'FAIL', name); if (!ok) process.exitCode = 1; };

const e = new ExpressionEngine();
let r = run(e, null, 100, 0);
check('no face -> noFace', r.out.state === 'noFace');

r = run(e, face(), 1200, r.t);
check('relaxed face -> neutral', r.out.state === 'neutral');

r = run(e, face({ mouthSmileLeft: 0.7, mouthSmileRight: 0.7 }), 2600, r.t);
check('big smile -> smiling', r.out.state === 'smiling');
check('smile held 2s fills meter', r.out.meter >= 0.99);

r = run(e, face(), 1200, r.t);
check('back to neutral (hysteresis exit)', r.out.state === 'neutral');
check('meter drains', r.out.meter < 0.2);

r = run(e, face({ mouthFrownLeft: 0.5, mouthFrownRight: 0.5, browInnerUp: 0.5 }), 1200, r.t);
check('frown + inner brows -> sad', r.out.state === 'sad');

r = run(e, face({ jawOpen: 0.8, eyeWideLeft: 0.7, eyeWideRight: 0.7, browInnerUp: 0.6 }), 1200, r.t);
check('jaw open + wide eyes -> surprised', r.out.state === 'surprised');

r = run(e, face({ browDownLeft: 0.7, browDownRight: 0.7, noseSneerLeft: 0.3, noseSneerRight: 0.3 }), 1200, r.t);
check('brow furrow -> frowning', r.out.state === 'frowning');
r = run(e, face({ browDownLeft: 0.6, browOuterUpRight: 0.6, browInnerUp: 0.3, mouthLeft: 0.3 }), 1200, r.t);
check('uneven brows -> confused', r.out.state === 'confused');

r = run(e, face({ mouthFrownLeft: 0.5, mouthFrownRight: 0.5, browInnerUp: 0.5, browDownLeft: 0.5, browOuterUpRight: 0.5 }), 1200, r.t);
check('priority: sad beats confused when both present', r.out.state === 'sad');

// baseline: a resting frown should not read as sad after calibration
const e2 = new ExpressionEngine();
const rest = face({ mouthFrownLeft: 0.4, mouthFrownRight: 0.4 });
let q = run(e2, rest, 300, 0);
check('uncalibrated resting frown reads sad', q.out.state === 'sad');
e2.startCalibration(q.t);
q = run(e2, rest, 2500, q.t);
check('calibrated resting frown -> neutral', q.out.state === 'neutral' && q.out.calibrated);

q = run(e2, null, 900, q.t);
check('face lost -> noFace', q.out.state === 'noFace');
