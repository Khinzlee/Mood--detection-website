// Turns MediaPipe face blendshapes into a stable expression state.
// These are facial expressions, not true feelings: "sad" means "looks sad".

export const CONFIG = {
  alpha: 0.35, // smoothing: higher reacts faster, lower is steadier
  noFaceMs: 600, // no face for this long -> 'noFace'
  minDwellMs: 350, // secondary states must last this long before switching
  priorityDwellMs: 200, // smiling / sad / frowning switch faster
  smileHoldMs: 2000, // smile this long to fill the meter
  calibrationMs: 2000,
  // hysteresis: enter above `enter`, stay until below `exit`
  enter: { smiling: 0.5, sad: 0.4, frowning: 0.45, surprised: 0.65, confused: 0.55 },
  exit: { smiling: 0.32, sad: 0.27, frowning: 0.28, surprised: 0.45, confused: 0.35 },
};

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const avg = (m, a, b) => ((m[a] || 0) + (m[b] || 0)) / 2;

// Priority states always win over secondary ones when they are active.
export const PRIORITY = ['smiling', 'sad', 'frowning'];
export const SECONDARY = ['surprised', 'confused'];

export const FEATURE_KEYS = ['smile', 'frown', 'browUp', 'jaw', 'eyeWide', 'press', 'browDown', 'browAsym', 'mouthSide', 'sneer'];

export function extractFeatures(m) {
  return {
    smile: avg(m, 'mouthSmileLeft', 'mouthSmileRight'),
    frown: avg(m, 'mouthFrownLeft', 'mouthFrownRight'),
    browUp: m.browInnerUp || 0,
    jaw: m.jawOpen || 0,
    eyeWide: avg(m, 'eyeWideLeft', 'eyeWideRight'),
    press: avg(m, 'mouthPressLeft', 'mouthPressRight'),
    // both brows must be down (min), so one lowered brow reads as confusion, not a frown
    browDown: Math.min(m.browDownLeft || 0, m.browDownRight || 0),
    browAsym:
      Math.abs((m.browDownLeft || 0) - (m.browDownRight || 0)) +
      Math.abs((m.browOuterUpLeft || 0) - (m.browOuterUpRight || 0)),
    mouthSide: Math.max(m.mouthLeft || 0, m.mouthRight || 0),
    sneer: avg(m, 'noseSneerLeft', 'noseSneerRight'),
  };
}

// f: smoothed features, base: resting-face baseline (so a naturally
// downturned mouth doesn't read as sad)
export function scoreFeatures(f, base) {
  const d = {};
  for (const k of FEATURE_KEYS) d[k] = Math.max(0, f[k] - (base ? base[k] : 0));
  return {
    smiling: clamp01(d.smile / 0.6),
    surprised: clamp01((0.5 * d.jaw + 0.3 * d.eyeWide + 0.2 * d.browUp) / 0.4),
    sad: clamp01((0.5 * d.frown + 0.3 * d.browUp + 0.2 * d.press) / 0.3) * (1 - 0.8 * clamp01(d.jaw / 0.4)),
    frowning: clamp01((0.6 * d.browDown + 0.2 * d.sneer + 0.2 * d.press) / 0.4),
    confused: clamp01((0.4 * d.browAsym + 0.3 * d.browUp + 0.2 * d.browDown + 0.1 * d.mouthSide) / 0.3),
  };
}

export class ExpressionEngine {
  constructor(cfg = CONFIG) {
    this.cfg = cfg;
    this.reset();
  }

  reset() {
    this.smooth = null;
    this.baseline = null;
    this.cal = null;
    this.state = 'noFace';
    this.stateSince = 0;
    this.lastFace = -Infinity;
    this.lastT = null;
    this.meter = 0;
  }

  // Ask the user to hold a neutral face; averages features into a baseline.
  startCalibration(now) {
    this.cal = { end: now + this.cfg.calibrationMs, sum: {}, n: 0 };
  }

  _pick(list, scores) {
    const { enter, exit } = this.cfg;
    let best = null, bestScore = 0;
    for (const s of list) {
      const limit = s === this.state ? exit[s] : enter[s];
      if (scores[s] > limit && scores[s] > bestScore) { best = s; bestScore = scores[s]; }
    }
    return best;
  }

  // Priority states (smiling, sad, frowning) are checked first; surprised and
  // confused only count when none of them is active.
  _decide(scores) {
    return this._pick(PRIORITY, scores) ?? this._pick(SECONDARY, scores) ?? 'neutral';
  }

  // blend: { blendshapeName: score } or null when no face was found
  update(blend, now) {
    const dt = this.lastT == null ? 16 : now - this.lastT;
    this.lastT = now;

    if (blend) {
      this.lastFace = now;
      const raw = extractFeatures(blend);

      if (this.cal) {
        for (const k of FEATURE_KEYS) this.cal.sum[k] = (this.cal.sum[k] || 0) + raw[k];
        this.cal.n++;
        if (now >= this.cal.end) {
          this.baseline = {};
          for (const k of FEATURE_KEYS) this.baseline[k] = this.cal.sum[k] / this.cal.n;
          this.cal = null;
        }
      }

      if (!this.smooth) this.smooth = { ...raw };
      else for (const k of FEATURE_KEYS) {
        this.smooth[k] += this.cfg.alpha * (raw[k] - this.smooth[k]);
      }
    }

    const hasFace = now - this.lastFace < this.cfg.noFaceMs && this.smooth;
    const scores = hasFace
      ? scoreFeatures(this.smooth, this.baseline)
      : { smiling: 0, surprised: 0, sad: 0, frowning: 0, confused: 0 };

    let next = hasFace ? this._decide(scores) : 'noFace';
    if (next !== this.state) {
      const dwell = now - this.stateSince;
      const instant = next === 'noFace' || this.state === 'noFace';
      const need = PRIORITY.includes(next) ? this.cfg.priorityDwellMs : this.cfg.minDwellMs;
      if (instant || dwell >= need) {
        this.state = next;
        this.stateSince = now;
      }
    }

    // smile meter: fills while smiling, drains twice as fast otherwise
    const step = dt / this.cfg.smileHoldMs;
    this.meter = clamp01(this.meter + (this.state === 'smiling' ? step : -2 * step));

    return {
      state: this.state,
      scores: { ...scores, neutral: this.state === 'neutral' ? 1 : 0 },
      meter: this.meter,
      calibrating: !!this.cal,
      calibrated: !!this.baseline,
    };
  }
}
