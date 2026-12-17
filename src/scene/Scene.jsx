import { memo, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import Robot from './Robot.jsx';
import Gate from './Gate.jsx';

function Dust() {
  const ref = useRef();
  const geo = useMemo(() => {
    const a = new Float32Array(240 * 3);
    for (let i = 0; i < a.length; i += 3) {
      a[i] = (Math.random() - 0.5) * 16;
      a[i + 1] = (Math.random() - 0.5) * 9;
      a[i + 2] = -1 + Math.random() * 6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    return g;
  }, []);
  useFrame((_, dt) => { ref.current.rotation.y += dt * 0.02; });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color="#efe9de" size={0.04} transparent opacity={0.6} />
    </points>
  );
}

function Scene({ latest, ctl }) {
  return (
    <Canvas className="scene" camera={{ position: [0, 0.4, 7.5], fov: 45 }} dpr={[1, innerWidth < 700 ? 1.5 : 2]} gl={{ powerPreference: 'high-performance' }}>
      <color attach="background" args={['#12102a']} />
      <fog attach="fog" args={['#12102a', 12, 28]} />
      <ambientLight intensity={1.1} />
      <directionalLight position={[3, 5, 5]} intensity={2.2} />
      <pointLight position={[-4, 1, 3]} color="#58c7bd" intensity={40} />
      <pointLight position={[4, -1, 3]} color="#e0795f" intensity={25} />
      <Dust />
      <mesh position={[0, -1.65, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.6, 1.75, 64]} />
        <meshBasicMaterial color="#d9b36b" />
      </mesh>
      <Gate latest={latest} ctl={ctl} />
      <Robot latest={latest} ctl={ctl} />
    </Canvas>
  );
}

export default memo(Scene);
