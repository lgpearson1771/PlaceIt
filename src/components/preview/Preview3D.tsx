import { Component, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Grid, Environment } from '@react-three/drei';
import { CameraControls } from './CameraControls';
import { FloorPlanPlane } from './FloorPlanPlane';
import { FurnitureItem3D } from './FurnitureItem3D';
import { useFurnitureStore } from '../../stores/furnitureStore';
import { useEditorStore } from '../../stores/editorStore';
import { getFurnitureById } from '../../data/furnitureCatalog';

/* ── Error boundary for WebGL failures ── */

interface EBProps { children: ReactNode }
interface EBState { hasError: boolean; errorMessage: string }

class WebGLErrorBoundary extends Component<EBProps, EBState> {
  state: EBState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): EBState {
    return { hasError: true, errorMessage: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-3 text-center px-6 select-none">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-400">3D preview unavailable</p>
            <p className="text-[11px] text-gray-600 mt-1 max-w-[200px]">
              WebGL may not be supported in your browser. The 2D editor still works fine.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ── Empty state when no furniture is placed ── */

function EmptyPreviewOverlay() {
  const itemCount = useFurnitureStore((s) => s.items.length);
  const hasFloorPlan = useEditorStore((s) => s.floorPlanImage !== null);

  if (itemCount > 0 || !hasFloorPlan) return null;

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
      <div className="flex flex-col items-center gap-2 text-center px-4">
        <p className="text-[11px] text-gray-500 bg-gray-900/70 backdrop-blur-sm px-3 py-1.5 rounded-full border border-gray-800/50">
          Place furniture on the 2D canvas to see it here in 3D
        </p>
      </div>
    </div>
  );
}

/* ── Scene contents ── */

function Scene() {
  const items = useFurnitureStore((s) => s.items);

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[8, 12, 6]}
        intensity={1}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <Environment preset="apartment" />

      {/* Ground grid */}
      <Grid
        args={[30, 30]}
        cellSize={1}
        cellThickness={0.6}
        cellColor="#3a3a5a"
        sectionSize={5}
        sectionThickness={1.2}
        sectionColor="#5a5a8a"
        fadeDistance={30}
        fadeStrength={1.2}
        infiniteGrid
        position={[0, 0, 0]}
      />

      {/* Floor plan image plane */}
      <FloorPlanPlane />

      {/* Furniture items synced from 2D editor */}
      {items.map((item) => {
        const definition = getFurnitureById(item.definitionId);
        if (!definition) return null;
        return (
          <FurnitureItem3D
            key={item.instanceId}
            item={item}
            definition={definition}
          />
        );
      })}

      {/* Camera controls */}
      <CameraControls />
    </>
  );
}

/* ── Main export ── */

export function Preview3D() {
  return (
    <WebGLErrorBoundary>
      <div className="w-full h-full relative" style={{ minHeight: 120 }}>
        <EmptyPreviewOverlay />
        <Canvas
          shadows
          camera={{ position: [10, 10, 10], fov: 50, near: 0.1, far: 100 }}
          gl={{ antialias: true }}
          style={{ background: '#1a1a2e' }}
        >
          <Scene />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
