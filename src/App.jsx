import { useEffect, useRef, useState } from 'react';
import { useFaceTracker } from './emotion/useFaceTracker.js';
import { LINES, stateToMood } from './emotion/mood.js';
import Scene from './scene/Scene.jsx';

const STAGE_MOOD = { intro: 'idle', calibrate: 'curious', open: 'cheering' };

export default function App() {
  const t = useFaceTracker();
  const { videoRef, canvasRef, status, error, snapshot, latest, start, calibrate } = t;
  const [stage, setStage] = useState('intro'); // intro | calibrate | gate | open
  const [unlocked, setUnlocked] = useState(false);
  const calStarted = useRef(false);

  // read by the 3D scene every frame, without re-rendering React
  const ctl = useRef({ override: null, open: false }).current;
  ctl.override = STAGE_MOOD[stage] || null;
  ctl.open = unlocked || stage === 'open';

  useEffect(() => {
    if (status === 'running' && stage === 'intro') setStage('calibrate');
  }, [status, stage]);

  useEffect(() => {
    if (stage !== 'calibrate') return;
    if (!calStarted.current) { calStarted.current = true; calibrate(); }
    const id = setTimeout(() => setStage((s) => (s === 'calibrate' ? 'gate' : s)), 9000);
    return () => clearTimeout(id);
  }, [stage, calibrate]);

  useEffect(() => {
    if (stage === 'calibrate' && snapshot.calibrated) setStage('gate');
  }, [stage, snapshot.calibrated]);

  useEffect(() => {
    if (stage === 'gate' && snapshot.meter >= 1) setUnlocked(true);
  }, [stage, snapshot.meter]);

  useEffect(() => {
    if (!unlocked) return;
    const id = setTimeout(() => setStage('open'), 1400);
    return () => clearTimeout(id);
  }, [unlocked]);

  const mood = ctl.override || stateToMood(snapshot.state);
  const lines = LINES[mood];
  const line = lines[Math.floor(Date.now() / 7000) % lines.length];
  const pct = Math.round((snapshot.meter || 0) * 100);

  return (
    <div className="app">
      <Scene latest={latest} ctl={ctl} />

      <div className={`thumb ${status === 'running' && stage !== 'open' ? 'on' : ''}`}>
        <video ref={videoRef} playsInline muted />
        <canvas ref={canvasRef} className="mesh" />
        <small>Camera on. Nothing is recorded or uploaded.</small>
      </div>

      {stage === 'intro' && (
        <section className="card hero">
          <h1>PULSE</h1>
          <p>
            Our gatekeeper wants one thing before you train: a smile. Turn on your camera and the
            page reads your expression, right in your browser.
          </p>
          <div className="row">
            <button onClick={start} disabled={status === 'loading'}>
              {status === 'loading' ? 'Loading model…' : 'Enable camera and enter'}
            </button>
            <button className="ghost" onClick={() => setStage('open')}>Skip the camera</button>
          </div>
          {status === 'error' && <p className="err">{error}</p>}
        </section>
      )}

      {stage === 'calibrate' && (
        <div className="bubble">
          {snapshot.state === 'noFace'
            ? 'Step in front of the camera so I can see you.'
            : 'Relax your face for two seconds.'}
        </div>
      )}

      {stage === 'gate' && (
        <>
          <div className="bubble">{unlocked ? 'Nice smile. Come on in!' : line}</div>
          <div className="meter" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100">
            <span>Smile to unlock</span>
            <div className="track"><i style={{ width: `${pct}%` }} /></div>
          </div>
          <button className="ghost skip" onClick={() => setStage('open')}>Skip the gate</button>
        </>
      )}

      {stage === 'open' && (
        <section className="card hero">
          <h1>Gate cleared.</h1>
          <p>The PULSE landing page goes here (next step). The scene keeps reacting once it's built.</p>
          <button className="ghost" onClick={() => location.reload()}>Replay the gate</button>
        </section>
      )}
    </div>
  );
}
