import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import type { PlacedFurniture, FurnitureDefinition } from '../../types/furniture';
import { degreesToRadians } from '../../utils/geometry';
import { useEditorStore } from '../../stores/editorStore';

/**
 * Converts centimeters to 3D world units.
 * The floor plan plane uses 1 unit = 100 px, and the 2D editor uses 1 cm = 2 px,
 * so 1 cm = 2 / 100 = 0.02 units.
 */
const CM_TO_UNITS = 2 / 100;

interface FurnitureItem3DProps {
  item: PlacedFurniture;
  definition: FurnitureDefinition;
}

/* ── Error boundary for GLB model loading failures ── */

interface ModelEBProps {
  children: ReactNode;
  fallback: ReactNode;
}
interface ModelEBState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<ModelEBProps, ModelEBState> {
  state: ModelEBState = { hasError: false };

  static getDerivedStateFromError(): ModelEBState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/* ── GLB model loader ── */

function GLBModel({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => scene.clone(true), [scene]);
  return <primitive object={cloned} />;
}

/* ── Colored box fallback ── */

function BoxFallback({ definition }: { definition: FurnitureDefinition }) {
  const w = definition.dimensions.width * CM_TO_UNITS;
  const h = definition.dimensions.height * CM_TO_UNITS;
  const d = definition.dimensions.depth * CM_TO_UNITS;

  return (
    <mesh castShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={definition.color ?? '#888888'} />
    </mesh>
  );
}

/* ── Main component ── */

export function FurnitureItem3D({ item, definition }: FurnitureItem3DProps) {
  const floorPlanWidth = useEditorStore((s) => s.floorPlanWidth);
  const floorPlanHeight = useEditorStore((s) => s.floorPlanHeight);
  const floorPlanOffsetX = useEditorStore((s) => s.floorPlanOffsetX);
  const floorPlanOffsetY = useEditorStore((s) => s.floorPlanOffsetY);
  const floorPlanScale = useEditorStore((s) => s.floorPlanScale);

  // Transform stage content-space coords → original image pixel coords,
  // then convert to 3D world units (matching FloorPlanPlane.tsx: 1 unit = 100 px)
  const position = useMemo<[number, number, number]>(() => {
    const imgX = (item.x - floorPlanOffsetX) / floorPlanScale;
    const imgY = (item.y - floorPlanOffsetY) / floorPlanScale;

    const planeW = floorPlanWidth / 100;
    const planeH = floorPlanHeight / 100;
    const x3d = imgX / 100 - planeW / 2;
    const z3d = imgY / 100 - planeH / 2;
    // Offset Y so the bottom of the item sits on the ground (Y = 0)
    const height3d = definition.dimensions.height * CM_TO_UNITS * item.scale;
    return [x3d, height3d / 2, z3d];
  }, [item.x, item.y, item.scale, definition.dimensions.height, floorPlanWidth, floorPlanHeight, floorPlanOffsetX, floorPlanOffsetY, floorPlanScale]);

  const rotationY = useMemo(() => degreesToRadians(item.rotation), [item.rotation]);

  const modelUrl = item.customModelUrl ?? definition.modelPath;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={item.scale}>
      <ModelErrorBoundary fallback={<BoxFallback definition={definition} />}>
        <Suspense fallback={null}>
          <GLBModel url={modelUrl} />
        </Suspense>
      </ModelErrorBoundary>
    </group>
  );
}
