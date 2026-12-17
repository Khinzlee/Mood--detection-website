import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { stateToMood } from '../emotion/mood.js';

// Target pose for each mood. `cur` eases toward these every frame.
const MOODS = {
  idle:      { eye: '#9c8cff', ey: 1,    ex: 1,    aL: 0.25, aR: 0.25, bounce: 0.04, spd: 1.5, tilt: 0,     shake: 0, mouth: 0.15, spin: 0.6, foot: 0, wag: 0 },
  demanding: { eye: '#ffb866', ey: 0.5,  ex: 1.1,  aL: 0.85, aR: 0.85, bounce: 0.02, spd: 2,   tilt: 0,     shake: 0, mouth: -0.05, spin: 0.3, foot: 1, wag: 0 },
  scolding:  { eye: '#ff6a4d', ey: 0.4,  ex: 1.2,  aL: 0.6,  aR: 0.5,  bounce: 0.02, spd: 2,   tilt: 0,     shake: 1, mouth: -0.9, spin: 0.2, foot: 0, wag: 1 },
  gentle:    { eye: '#f4a6c0', ey: 1.15, ex: 1,    aL: 0.3,  aR: 0.3,  bounce: 0.05, spd: 1.2, tilt: 0.18,  shake: 0, mouth: 0.45, spin: 0.5, foot: 0, wag: 0 },
  cheering:  { eye: '#58c7bd', ey: 0.55, ex: 1.15, aL: 2.8,  aR: 2.8,  bounce: 0.35, spd: 7,   tilt: 0,     shake: 0, mouth: 1,    spin: 6,   foot: 0, wag: 0 },
  curious:   { eye: '#9c8cff', ey: 1.2,  ex: 1,    aL: 0.25, aR: 1.5,  bounce: 0.04, spd: 2,   tilt: -0.25, shake: 0, mouth: 0.1,  spin: 1.5, foot: 0, wag: 0 },
};
const NUM = ['ey', 'ex', 'aL', 'aR', 'bounce', 'spd', 'tilt', 'shake', 'mouth', 'spin', 'foot', 'wag'];

export function Dumbbell({ y = -1.15 }) {
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, 0.55, 12]} />
        <meshStandardMaterial color="#d9b36b" metalness={0.7} roughness={0.35} />
      </mesh>
      {[-0.27, 0.27].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.1, 20]} />
          <meshStandardMaterial color="#58c7bd" metalness={0.5} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function Arm({ side, refObj }) {
  return (
    <group ref={refObj} position={[side * 1.1, 0.1, 0]}>
      <mesh position={[0, -0.55, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 1.05, 12]} />
        <meshStandardMaterial color="#efe9de" roughness={0.45} />
      </mesh>
      <Dumbbell />
    </group>
  );
}

export default function Robot({ latest, ctl }) {
  const root = useRef(), face = useRef(), mouth = useRef(), antenna = useRef();
  const armL = useRef(), armR = useRef(), footR = useRef();
  const eyeMat = useRef(new THREE.MeshStandardMaterial({ color: '#9c8cff', emissive: '#9c8cff', emissiveIntensity: 1.6 }));
  const eyeL = useRef(), eyeR = useRef();
  const cur = useRef({ ...MOODS.idle });
  const look = useRef({ x: 0, y: 0 });
  const target = useMemo(() => new THREE.Color(), []);

  useFrame((state, dt) => {
    const mood = ctl.override || stateToMood(latest.current.state);
    const m = MOODS[mood];
    const c = cur.current;
    const k = 1 - Math.exp(-dt * 8);
    for (const key of NUM) c[key] += (m[key] - c[key]) * k;
    eyeMat.current.color.lerp(target.set(m.eye), k);
    eyeMat.current.emissive.copy(eyeMat.current.color);

    const t = state.clock.elapsedTime;
    const head = latest.current.head || { x: 0, y: 0 };
    look.current.x += (head.x - look.current.x) * k;
    look.current.y += (head.y - look.current.y) * k;

    root.current.position.y = -0.5 + Math.abs(Math.sin(t * c.spd)) * c.bounce;
    root.current.position.x = Math.sin(t * 32) * 0.05 * c.shake;
    root.current.rotation.z = c.tilt + Math.sin(t * c.spd * 1.3) * 0.02;
    root.current.rotation.y = look.current.x * 0.45;
    root.current.rotation.x = -look.current.y * 0.25;

    face.current.position.set(look.current.x * 0.1, 0.2 + look.current.y * 0.06, 0);
    for (const e of [eyeL.current, eyeR.current]) e.scale.set(c.ex, c.ey, 0.4);
    mouth.current.scale.y = c.mouth;

    armL.current.rotation.z = -c.aL;
    armR.current.rotation.z = c.aR + Math.sin(t * 10) * 0.35 * c.wag;
    antenna.current.rotation.y += dt * c.spin;
    footR.current.position.y = -1.12 + Math.max(0, Math.sin(t * 8)) * 0.14 * c.foot;
  });

  return (
    <group ref={root}>
      <mesh>
        <sphereGeometry args={[1.1, 48, 36]} />
        <meshStandardMaterial color="#efe9de" roughness={0.4} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.2, 0.78]} scale={[0.85, 0.52, 0.4]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial color="#1b1738" roughness={0.2} metalness={0.4} />
      </mesh>
      <group ref={face} position={[0, 0.2, 0]}>
        {[-0.4, 0.4].map((x, i) => (
          <mesh key={x} ref={i ? eyeR : eyeL} position={[x, 0.08, 1.02]}>
            <sphereGeometry args={[0.18, 24, 18]} />
            <primitive object={eyeMat.current} attach="material" />
          </mesh>
        ))}
        <group ref={mouth} position={[0, -0.12, 1.05]}>
          <mesh rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.2, 0.035, 8, 24, Math.PI]} />
            <meshStandardMaterial color="#efe9de" emissive="#efe9de" emissiveIntensity={0.8} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
      <group ref={antenna} position={[0, 1.3, 0]}>
        <mesh position={[0, -0.15, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.3, 8]} />
          <meshStandardMaterial color="#efe9de" />
        </mesh>
        <Dumbbell y={0.1} />
      </group>
      <Arm side={-1} refObj={armL} />
      <Arm side={1} refObj={armR} />
      <mesh position={[-0.45, -1.12, 0.2]}>
        <sphereGeometry args={[0.28, 16, 12]} />
        <meshStandardMaterial color="#d9b36b" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh ref={footR} position={[0.45, -1.12, 0.2]}>
        <sphereGeometry args={[0.28, 16, 12]} />
        <meshStandardMaterial color="#d9b36b" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}
