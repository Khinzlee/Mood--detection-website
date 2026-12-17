import { useFaceTracker } from './emotion/useFaceTracker.js';

const LABEL = {
  noFace: 'No face found',
  neutral: 'Neutral',
  smiling: 'Smiling',
  sad: 'Looks sad',
  surprised: 'Surprised',
  frowning: 'Frowning',
  confused: 'Confused',
};

function Bar({ name, value }) {
  return (
    <div className="bar">
      <span>{name}</span>
      <div className="track"><i style={{ width: `${Math.round(value * 100)}%` }} /></div>
      <b>{Math.round(value * 100)}</b>
    </div>
  );
}

export default function App() {
  const { videoRef, canvasRef, showMesh, toggleMesh, status, error, snapshot, start, calibrate } = useFaceTracker();
  const running = status === 'running';
  const { state, scores, meter, fps, calibrating, calibrated } = snapshot;

  return (
    <main>
      <h1>MoodFit expression engine</h1>
      <p className="sub">
        Step 1: the detector. Everything runs in your browser. Video is never recorded or uploaded.
      </p>

      {!running && (
        <section className="card">
          <p>
            Turn on your camera so the page can read your expression (smile, frown, surprise).
            You can stop any time.
          </p>
          <button onClick={start} disabled={status === 'loading'}>
            {status === 'loading' ? 'Loading model…' : 'Enable camera'}
          </button>
          {status === 'error' && <p className="err">{error}</p>}
        </section>
      )}

      <section className="stage" hidden={!running}>
        <div className="cam">
          <video ref={videoRef} playsInline muted />
          <canvas ref={canvasRef} className="mesh" />
          <div className={`pill ${state}`}>{LABEL[state]}</div>
        </div>

        <div className="panel">
          <Bar name="Smiling" value={scores.smiling || 0} />
          <Bar name="Looks sad" value={scores.sad || 0} />
          <Bar name="Frowning" value={scores.frowning || 0} />
          <Bar name="Surprised" value={scores.surprised || 0} />
          <Bar name="Confused" value={scores.confused || 0} />
          <Bar name="Smile meter" value={meter} />
          <p className="meta">{fps} fps · {calibrated ? 'calibrated' : 'not calibrated'}</p>
          <label className="meta">
            <input type="checkbox" checked={showMesh} onChange={(e) => toggleMesh(e.target.checked)} /> Show face mesh
          </label>
          <button onClick={calibrate} disabled={calibrating}>
            {calibrating ? 'Hold a relaxed face…' : 'Calibrate neutral face'}
          </button>
          {meter >= 1 && <p className="ok">Smile meter full: the gate would open now.</p>}
        </div>
      </section>
    </main>
  );
}
