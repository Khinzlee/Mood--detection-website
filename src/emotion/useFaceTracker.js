import { useCallback, useEffect, useRef, useState } from 'react';
import { ExpressionEngine } from './classifier.js';

// `latest` is a ref updated every frame: read it from your 3D render loop.
//   latest.current = { state, scores, meter, head: {x, y} }  (head is -1..1, mirrored like the preview)
// `snapshot` is React state throttled to ~10fps: use it for UI.
export function useFaceTracker() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const drawer = useRef(null);
  const mp = useRef(null); // MediaPipe module, loaded on demand (keeps first load small)
  const showMeshRef = useRef(false);
  const engine = useRef(new ExpressionEngine()).current;
  const latest = useRef({ state: 'noFace', scores: {}, meter: 0, head: { x: 0, y: 0 } });
  const landmarker = useRef(null);
  const raf = useRef(0);
  const stream = useRef(null);

  const [status, setStatus] = useState('idle'); // idle | loading | running | error
  const [error, setError] = useState('');
  const [showMesh, setShowMesh] = useState(false);
  const [snapshot, setSnapshot] = useState({ state: 'noFace', scores: {}, meter: 0, fps: 0 });

  const toggleMesh = useCallback((on) => { showMeshRef.current = on; setShowMesh(on); }, []);

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  useEffect(() => () => { stop(); landmarker.current?.close(); }, [stop]);

  const start = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('The camera needs HTTPS (or localhost)');
      if (!landmarker.current) {
        mp.current = await import('@mediapipe/tasks-vision');
        const { FaceLandmarker, FilesetResolver } = mp.current;
        const fileset = await FilesetResolver.forVisionTasks('/wasm');
        const make = (delegate) =>
          FaceLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: '/models/face_landmarker.task', delegate },
            runningMode: 'VIDEO',
            numFaces: 1,
            outputFaceBlendshapes: true,
          });
        try { landmarker.current = await make('GPU'); }
        catch { landmarker.current = await make('CPU'); }
      }

      stream.current = await navigator.mediaDevices.getUserMedia({
        video: innerWidth < 700
          ? { width: { ideal: 480 }, height: { ideal: 360 }, facingMode: 'user' }
          : { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      const video = videoRef.current;
      video.srcObject = stream.current;
      await video.play();

      setStatus('running');
      let lastTime = -1, lastRun = 0, lastUi = 0, frames = 0, fpsStart = performance.now(), fps = 0;

      const loop = () => {
        const v = videoRef.current;
        const now = performance.now();
        // skip while the tab is hidden; cap detection at ~30 fps to save battery
        if (!document.hidden && v && v.readyState >= 2 && v.currentTime !== lastTime && now - lastRun >= 33) {
          lastTime = v.currentTime;
          lastRun = now;
          const res = landmarker.current.detectForVideo(v, now);
          const cats = res.faceBlendshapes?.[0]?.categories;
          const blend = cats ? Object.fromEntries(cats.map((c) => [c.categoryName, c.score])) : null;
          const out = engine.update(blend, now);

          const lm = res.faceLandmarks?.[0];
          const nose = lm?.[1];
          const prev = latest.current.head;
          const head = nose ? { x: (0.5 - nose.x) * 2, y: (0.5 - nose.y) * 2 } : prev;
          latest.current = { ...out, head };

          const { DrawingUtils, FaceLandmarker } = mp.current;
          const c = canvasRef.current;
          if (c) {
            if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; drawer.current = null; }
            const ctx = c.getContext('2d');
            ctx.clearRect(0, 0, c.width, c.height);
            if (lm && showMeshRef.current) {
              drawer.current ||= new DrawingUtils(ctx);
              const d = drawer.current;
              d.drawConnectors(lm, FaceLandmarker.FACE_LANDMARKS_TESSELATION, { color: '#ffffff40', lineWidth: 0.5 });
              d.drawConnectors(lm, FaceLandmarker.FACE_LANDMARKS_FACE_OVAL, { color: '#efe9de', lineWidth: 2 });
              d.drawConnectors(lm, FaceLandmarker.FACE_LANDMARKS_LEFT_EYE, { color: '#58c7bd', lineWidth: 2 });
              d.drawConnectors(lm, FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE, { color: '#58c7bd', lineWidth: 2 });
              d.drawConnectors(lm, FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW, { color: '#d9b36b', lineWidth: 2 });
              d.drawConnectors(lm, FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW, { color: '#d9b36b', lineWidth: 2 });
              d.drawConnectors(lm, FaceLandmarker.FACE_LANDMARKS_LIPS, { color: '#e0795f', lineWidth: 2 });
            }
          }

          frames++;
          if (now - fpsStart >= 1000) { fps = frames; frames = 0; fpsStart = now; }
          if (now - lastUi > 100) { lastUi = now; setSnapshot({ ...out, fps }); }
        }
        raf.current = requestAnimationFrame(loop);
      };
      loop();
    } catch (err) {
      stop();
      setStatus('error');
      setError(
        err.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow it in your browser, or skip the camera.'
          : `Could not start: ${err.message}. Did \`npm run setup\` finish downloading the model?`
      );
    }
  }, [engine, stop]);

  const calibrate = useCallback(() => engine.startCalibration(performance.now()), [engine]);

  return { videoRef, canvasRef, showMesh, toggleMesh, status, error, snapshot, latest, start, stop, calibrate };
}
