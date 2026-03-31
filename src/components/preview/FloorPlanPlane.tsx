import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useEditorStore } from '../../stores/editorStore';

/**
 * Renders the floor plan image as a textured plane on the ground (Y=0).
 * 1 unit ≈ 100 px — an 800×600 image becomes an 8×6 plane.
 */
export function FloorPlanPlane() {
  const floorPlanImage = useEditorStore((s) => s.floorPlanImage);
  const floorPlanWidth = useEditorStore((s) => s.floorPlanWidth);
  const floorPlanHeight = useEditorStore((s) => s.floorPlanHeight);

  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!floorPlanImage) {
      setTexture(null);
      return;
    }

    new THREE.TextureLoader().load(floorPlanImage, (tex) => {
      if (cancelled) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      setTexture(tex);
    });

    return () => {
      cancelled = true;
      // Also dispose current texture on cleanup
      setTexture((prev) => {
        prev?.dispose();
        return null;
      });
    };
  }, [floorPlanImage]);

  // Compute plane dimensions (1 unit = 100 px)
  const [planeW, planeH] = useMemo(() => {
    if (floorPlanWidth > 0 && floorPlanHeight > 0) {
      return [floorPlanWidth / 100, floorPlanHeight / 100];
    }
    return [8, 6]; // sensible default
  }, [floorPlanWidth, floorPlanHeight]);

  if (!floorPlanImage) return null;

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
      <planeGeometry args={[planeW, planeH]} />
      {texture ? (
        <meshStandardMaterial map={texture} side={THREE.DoubleSide} />
      ) : (
        <meshStandardMaterial color="#4a4a5a" side={THREE.DoubleSide} />
      )}
    </mesh>
  );
}
