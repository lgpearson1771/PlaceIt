import { OrbitControls } from '@react-three/drei';

/**
 * Orbit camera controls with smooth damping and sensible zoom limits.
 */
export function CameraControls() {
  return (
    <OrbitControls
      makeDefault
      enableDamping
      dampingFactor={0.12}
      minDistance={2}
      maxDistance={40}
      maxPolarAngle={Math.PI / 2 - 0.05} // prevent flipping below ground
      minPolarAngle={0.1}
    />
  );
}
