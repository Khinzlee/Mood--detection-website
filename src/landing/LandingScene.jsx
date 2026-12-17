import { memo, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Robot, { Dumbbell } from '../scene/Robot.jsx';
import { stateToMood } from '../emotion/mood.js';

// Lighter scene on phones / low-core devices; calmer when the user prefers reduced motion.
const LOW = innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4;
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

// How the whole world changes with the visitor's mood.
const PARAMS = {
  cheering:  { speed: 2.2,  light: 1.5, hue: '#58c7bd', spark: 1 },
  gentle:    { speed: 0.55, light: 0.55, hue: '#9c8cff', spark: 0 },
  scolding:  { speed: 1.4,  light: 0.85, hue: '#e0795f', spark: 0 },
  curious:   { speed: 1.2,  light: 1.1,  hue: '#9c8cff', spark: 0 },
  demanding: { speed: 1,    light: 1,    hue: '#d9b36b', spark: 0 },
  idle:      { speed: 1,    light: 1,    hue: '#d9b36b', spark: 0 },
};

const K = [
  { p: [0, 0.6, 8],     l: [0, 0, 0] },
  { p: [3, 1, -8.5],    l: [0, 0, -14] },
  { p: [-3, 1, -22.5],  l: [0, 0, -28] },
  { p: [0, 0.8, -35],   l: [0, 0, -42] },
];
const sm = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

function Rig({ prog, latest, ctl, fx }) {
  const { camera } = useThree();
  const amb = useRef(), pt = useRef(), look = useMemo(() => new THREE.Vector3(), []);
  const tmp = useMemo(() => new THREE.Color(), []);

  useFrame((_, dt) => {
    const mood = ctl.override || stateToMood(latest.current.state);
    const P = PARAMS[mood] || PARAMS.demanding;
    const f = fx.current, k = 1 - Math.exp(-dt * 3);
    f.speed += (P.speed * (REDUCE ? 0.35 : 1) - f.speed) * k;
    f.light += (P.light - f.light) * k;
    f.spark += ((REDUCE ? 0 : P.spark) - f.spark) * k;
    f.hue.lerp(tmp.set(P.hue), k);
    f.t += dt * f.speed;

    f.p += (prog.p - f.p) * (1 - Math.exp(-dt * 3.5));
    const seg = f.p * 3, i = Math.min(2, Math.floor(seg)), s = sm(seg - i), a = K[i], b = K[i + 1];
    camera.position.set(lerp(a.p[0], b.p[0], s), lerp(a.p[1], b.p[1], s), lerp(a.p[2], b.p[2], s));
    look.set(lerp(a.l[0], b.l[0], s), lerp(a.l[1], b.l[1], s), lerp(a.l[2], b.l[2], s));
    camera.lookAt(look);

    amb.current.intensity = 0.25 + 0.7 * f.light;
    pt.current.intensity = 60 * f.light;
    pt.current.color.copy(f.hue);
    pt.current.position.set(camera.position.x + 2, camera.position.y + 3, camera.position.z + 2);
  });

  return (
    <>
      <ambientLight ref={amb} />
      <pointLight ref={pt} distance={40} />
      <directionalLight position={[3, 5, 5]} intensity={1.2} />
    </>
  );
}

function Hero({ fx }) {
  const knot = useRef(), orbit = useRef();
  useFrame(() => {
    const f = fx.current, t = f.t;
    knot.current.rotation.set(t * 0.3, t * 0.45, 0);
    const beat = 1 + 0.12 * Math.exp(-((t * 1.1) % 1) * 7); // heartbeat spike
    knot.current.scale.setScalar(beat);
    knot.current.material.emissive.copy(f.hue);
    orbit.current.rotation.y = t * 0.6;
  });
  return (
    <group>
      <mesh ref={knot}>
        <torusKnotGeometry args={LOW ? [1, 0.3, 90, 14] : [1, 0.3, 160, 24]} />
        <meshStandardMaterial color="#e0795f" emissive="#d9b36b" emissiveIntensity={0.7} roughness={0.35} metalness={0.3} />
      </mesh>
      <group ref={orbit}>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[Math.cos((i * Math.PI * 2) / 3) * 3.2, 0.3 * i - 0.3, Math.sin((i * Math.PI * 2) / 3) * 3.2]} rotation={[0, 0, i]} scale={0.9}>
            <Dumbbell y={0} />
          </group>
        ))}
      </group>
    </group>
  );
}

function Barbell({ fx }) {
  const g = useRef();
  useFrame(() => { g.current.rotation.set(0.25, fx.current.t * 0.35, 0); });
  const plates = [];
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    plates.push(
      <mesh key={`${side}${i}`} position={[side * (2.3 + i * 0.3), 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1 - i * 0.14, 1 - i * 0.14, 0.22, 36]} />
        <meshStandardMaterial color={i % 2 ? '#d9b36b' : '#58c7bd'} metalness={0.6} roughness={0.35} />
      </mesh>
    );
  }
  return (
    <group ref={g} position={[0, 0, -14]}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.1, 0.1, 7.4, 16]} />
        <meshStandardMaterial color="#efe9de" metalness={0.8} roughness={0.25} />
      </mesh>
      {plates}
    </group>
  );
}

const N = LOW ? 36 : 64;
function PulseRing({ fx }) {
  const core = useRef(), dots = useRef([]);
  useFrame(() => {
    const f = fx.current, t = f.t;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const r = 3 + 0.55 * Math.sin(i * 0.4 - t * 3);
      dots.current[i].position.set(Math.cos(a) * r, Math.sin(i * 0.4 - t * 3) * 0.5, Math.sin(a) * r);
    }
    core.current.scale.setScalar(1 + 0.25 * Math.exp(-((t * 1.1) % 1) * 7));
    core.current.material.emissive.copy(f.hue);
  });
  return (
    <group position={[0, 0, -28]} rotation={[0.5, 0, 0]}>
      <mesh ref={core}>
        <sphereGeometry args={[0.9, 32, 24]} />
        <meshStandardMaterial color="#efe9de" emissive="#d9b36b" emissiveIntensity={0.9} />
      </mesh>
      {Array.from({ length: N }, (_, i) => (
        <mesh key={i} ref={(m) => (dots.current[i] = m)}>
          <sphereGeometry args={[0.14, 12, 10]} />
          <meshStandardMaterial color="#58c7bd" emissive="#58c7bd" emissiveIntensity={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function Portal({ fx }) {
  const rings = useRef([]);
  useFrame(() => {
    const f = fx.current, t = f.t;
    rings.current.forEach((m, i) => {
      m.rotation.z = t * (0.2 + i * 0.12) * (i % 2 ? -1 : 1);
      m.material.emissive.copy(f.hue);
    });
  });
  return (
    <group position={[0, 0, -42]}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} ref={(m) => (rings.current[i] = m)} position={[0, 0, -i * 0.5]}>
          <torusGeometry args={[1.4 + i * 0.7, 0.07, 12, 96]} />
          <meshStandardMaterial color="#efe9de" emissive="#d9b36b" emissiveIntensity={1.4} />
        </mesh>
      ))}
    </group>
  );
}

const SN = LOW ? 80 : 160;
function Sparks({ fx }) {
  const ref = useRef(), mat = useRef();
  const { camera } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  const data = useMemo(() => {
    const dirs = new Float32Array(SN * 3), offs = new Float32Array(SN);
    for (let i = 0; i < SN; i++) {
      const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1);
      dirs.set([Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], i * 3);
      offs[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 3), 3));
    return { dirs, offs, geo };
  }, []);
  useFrame(() => {
    const f = fx.current;
    ref.current.visible = f.spark > 0.03;
    if (!ref.current.visible) return;
    const arr = data.geo.attributes.position.array;
    for (let i = 0; i < SN; i++) {
      const r = ((f.t * 0.35 + data.offs[i]) % 1) * 7;
      arr[i * 3] = data.dirs[i * 3] * r;
      arr[i * 3 + 1] = data.dirs[i * 3 + 1] * r;
      arr[i * 3 + 2] = data.dirs[i * 3 + 2] * r;
    }
    data.geo.attributes.position.needsUpdate = true;
    mat.current.opacity = Math.min(1, f.spark);
    mat.current.color.copy(f.hue);
    v.set(0, 0, -9).applyQuaternion(camera.quaternion).add(camera.position);
    ref.current.position.copy(v);
  });
  return (
    <points ref={ref} geometry={data.geo} visible={false}>
      <pointsMaterial ref={mat} size={0.12} transparent depthWrite={false} />
    </points>
  );
}

// Keeps the robot in the corner of the screen as a small companion.
function Companion({ latest, ctl }) {
  const g = useRef();
  const { camera, size } = useThree();
  useFrame(() => {
    g.current.position.copy(camera.position);
    g.current.quaternion.copy(camera.quaternion);
  });
  const narrow = size.width < 700;
  return (
    <group ref={g}>
      <group position={narrow ? [0.95, -1.55, -4.2] : [1.9, -1.25, -4.2]} scale={narrow ? 0.2 : 0.28}>
        <Robot latest={latest} ctl={ctl} />
      </group>
    </group>
  );
}

function LandingScene({ prog, latest, ctl }) {
  const fx = useRef({ t: 0, speed: 1, light: 1, spark: 0, p: 0, hue: new THREE.Color('#d9b36b') });
  return (
    <Canvas className="scene fixedscene" camera={{ position: [0, 0.6, 8], fov: 50 }} dpr={[1, LOW ? 1.5 : 2]}
      gl={{ antialias: !LOW, powerPreference: 'high-performance' }}>
      <color attach="background" args={['#12102a']} />
      <fog attach="fog" args={['#12102a', 10, 34]} />
      <Rig prog={prog} latest={latest} ctl={ctl} fx={fx} />
      <gridHelper args={[160, LOW ? 40 : 80, '#3a3160', '#241e4a']} position={[0, -3.5, -20]} />
      <Hero fx={fx} />
      <Barbell fx={fx} />
      <PulseRing fx={fx} />
      <Portal fx={fx} />
      <Sparks fx={fx} />
      <Companion latest={latest} ctl={ctl} />
    </Canvas>
  );
}

export default memo(LandingScene);
