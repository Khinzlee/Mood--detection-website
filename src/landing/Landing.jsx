import { useEffect, useRef, useState } from 'react';
import LandingScene from './LandingScene.jsx';

const TOASTS = {
  sad: 'Rough day? Start with a 10-minute walk. It counts as a workout.',
  frowning: 'Tough crowd. Want an easier first week? Pick "gentle" at sign-up.',
  smiling: "That smile is doing half the work already.",
};

const CHIPS = [['Auto', null], ['Smiling', 'smiling'], ['Sad', 'sad'], ['Frowning', 'frowning']];

export default function Landing({ latest, ctl, moodState, manual, setManual, camOn, onCameraOff }) {
  const prog = useRef({ p: 0 }).current;
  const [idx, setIdx] = useState(0);
  const [toast, setToast] = useState('');
  const lastToast = useRef(0);
  const [msg, setMsg] = useState('');
  const email = useRef();

  useEffect(() => {
    scrollTo(0, 0);
    const on = () => {
      const m = document.documentElement.scrollHeight - innerHeight;
      prog.p = m > 0 ? Math.min(1, Math.max(0, scrollY / m)) : 0;
      setIdx(Math.round(prog.p * 3));
    };
    on();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); };
  }, [prog]);

  useEffect(() => {
    const text = TOASTS[moodState];
    if (!text || Date.now() - lastToast.current < 8000) return;
    lastToast.current = Date.now();
    setToast(text);
    const id = setTimeout(() => setToast(''), 6000);
    return () => clearTimeout(id);
  }, [moodState]);

  const go = (i) => {
    const m = document.documentElement.scrollHeight - innerHeight;
    scrollTo({ top: (m * i) / 3, behavior: 'smooth' });
  };
  const join = () => {
    setMsg(/^\S+@\S+\.\S+$/.test(email.current.value.trim())
      ? 'You are on the list. We will email you before launch.'
      : 'Enter a valid email address to join.');
  };

  const panel = (i, right, children) => (
    <section className={`lpanel ${right ? 'right' : ''} ${idx === i ? 'on' : ''}`} aria-hidden={idx !== i}>
      {children}
    </section>
  );

  return (
    <>
      <LandingScene prog={prog} latest={latest} ctl={ctl} />
      <div style={{ height: '500vh' }} />
      <div className="lbrand">PULSE</div>

      <nav className="ldots" aria-label="Sections">
        {['Intro', 'Plans', 'Rhythm', 'Join'].map((n, i) => (
          <button key={n} aria-label={n} className={idx === i ? 'on' : ''} onClick={() => go(i)} />
        ))}
      </nav>

      {panel(0, false, <>
        <h2 className="big">Train with a smile.</h2>
        <p>PULSE is a training plan that adapts to how you feel, not just what is on your calendar.</p>
        <div className="row"><button onClick={() => go(3)}>Start your free week</button>
          <button className="ghost" onClick={() => go(1)}>See how it works</button></div>
      </>)}
      {panel(1, true, <>
        <h2>Plans that listen.</h2>
        <p>Tell PULSE how you feel and it swaps today's session: heavier on good days, gentler on rough ones.</p>
      </>)}
      {panel(2, false, <>
        <h2>Rhythm over streaks.</h2>
        <p>No guilt counters. PULSE tracks consistency across weeks, so one missed day never resets your progress.</p>
      </>)}
      {panel(3, true, <>
        <h2>Your first week is free.</h2>
        <p>Leave your email and we will hold a spot. No payment today.</p>
        <div className="row">
          <input ref={email} type="email" placeholder="you@example.com" aria-label="Email address" />
          <button onClick={join}>Join the waitlist</button>
        </div>
        <p className="ok" role="status">{msg}</p>
      </>)}

      {toast && <div className="toast" role="status">{toast}</div>}

      <div className="hud">
        <div className="chips" role="group" aria-label="Mood">
          {CHIPS.map(([label, v]) => (
            <button key={label} aria-pressed={manual === v} className={manual === v ? 'on' : ''} onClick={() => setManual(v)}>{label}</button>
          ))}
        </div>
        {camOn && <button className="ghost small" onClick={onCameraOff}>Turn camera off</button>}
      </div>
    </>
  );
}
