import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Two sliding doors that part as the smile meter fills.
export default function Gate({ latest, ctl }) {
  const left = useRef(), right = useRef(), glow = useRef(), stripL = useRef(), stripR = useRef();
  const p = useRef(0);
  const closed = useRef(new THREE.Color('#e0795f')).current;
  const opened = useRef(new THREE.Color('#58c7bd')).current;
  const tmp = useRef(new THREE.Color()).current;

  useFrame((_, dt) => {
    const goal = ctl.open ? 1 : latest.current.meter || 0;
    p.current += (goal - p.current) * (1 - Math.exp(-dt * 4));
    const x = 1.65 + p.current * 3.6;
    left.current.position.x = -x;
    right.current.position.x = x;
    tmp.copy(closed).lerp(opened, p.current);
    for (const s of [stripL.current, stripR.current]) { s.color.copy(tmp); s.emissive.copy(tmp); }
    glow.current.opacity = Math.min(0.95, p.current * 1.1);
  });

  const Door = ({ refObj, strip, side }) => (
    <group ref={refObj} position={[side * 1.65, 0.6, -2]}>
      <mesh>
        <boxGeometry args={[3.3, 6.5, 0.4]} />
        <meshStandardMaterial color="#2a1c3f" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[-side * 1.6, 0, 0.22]}>
        <boxGeometry args={[0.1, 6.3, 0.05]} />
        <meshStandardMaterial ref={strip} color="#e0795f" emissive="#e0795f" emissiveIntensity={2} />
      </mesh>
    </group>
  );

  return (
    <>
      <mesh position={[0, 0.6, -2.6]}>
        <planeGeometry args={[12, 8]} />
        <meshBasicMaterial ref={glow} color="#ffd9a0" transparent opacity={0} />
      </mesh>
      <Door refObj={left} strip={stripL} side={-1} />
      <Door refObj={right} strip={stripR} side={1} />
    </>
  );
}
