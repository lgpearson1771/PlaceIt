import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Stage, Layer } from 'react-konva';
import type Konva from 'konva';
import { useEditorStore } from '../../stores/editorStore';
import { useUIStore } from '../../stores/uiStore';
import { useFurnitureStore } from '../../stores/furnitureStore';
import { FloorPlanImage } from './FloorPlanImage';
import { GridOverlay } from './GridOverlay';
import { FurnitureItem2D } from './FurnitureItem2D';
import { EditorControls } from './EditorControls';
import { RemoveFloorPlanButton } from '../import/ImageUpload';
import { HorizontalRuler } from './HorizontalRuler';
import { VerticalRuler } from './VerticalRuler';
import { findCollidingItems } from '../../utils/collision';
import { MeasurementLayer } from './MeasurementLayer';
import { useMeasurementStore } from '../../stores/measurementStore';
import { pixelsToCm } from '../../utils/geometry';

const RULER_SIZE = 24;

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 5;
const ZOOM_SPEED = 1.08;

export function FloorPlanEditor() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const zoom = useEditorStore((s) => s.zoom);
  const panX = useEditorStore((s) => s.panX);
  const panY = useEditorStore((s) => s.panY);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setPan = useEditorStore((s) => s.setPan);
  const setStageRef = useEditorStore((s) => s.setStageRef);

  // Register stage ref in store for cross-component access (e.g. PNG export)
  useEffect(() => {
    if (stageRef.current) {
      setStageRef(stageRef as React.RefObject<Konva.Stage>);
    }
  }, [setStageRef]);
  const rulersVisible = useUIStore((s) => s.rulersVisible);
  const selectedFurnitureId = useEditorStore((s) => s.selectedFurnitureId);
  const setSelectedFurniture = useEditorStore((s) => s.setSelectedFurniture);
  const furnitureItems = useFurnitureStore((s) => s.items);

  const collidingIds = useMemo(
    () => findCollidingItems(furnitureItems),
    [furnitureItems],
  );
  const activeTool = useUIStore((s) => s.activeTool);
  const startMeasurement = useMeasurementStore((s) => s.startMeasurement);
  const completeMeasurement = useMeasurementStore((s) => s.completeMeasurement);
  const activeMeasurement = useMeasurementStore((s) => s.activeMeasurement);

  const handleSelectFurniture = useCallback(
    (instanceId: string) => {
      setSelectedFurniture(instanceId);
    },
    [setSelectedFurniture],
  );

  // Deselect when clicking empty canvas space (or handle measurement clicks)
  const handleStageClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      // Measurement tool: first click starts, second click completes
      if (activeTool === 'measure') {
        const stage = stageRef.current;
        if (!stage) return;
        const pointer = stage.getPointerPosition();
        if (!pointer) return;
        // Convert screen coordinates to content coordinates (undo zoom/pan)
        const transform = stage.getAbsoluteTransform().copy().invert();
        const pos = transform.point(pointer);

        if (!activeMeasurement) {
          startMeasurement(pos.x, pos.y);
        } else {
          const dx = pos.x - activeMeasurement.startX;
          const dy = pos.y - activeMeasurement.startY;
          const distPx = Math.sqrt(dx * dx + dy * dy);
          completeMeasurement(pos.x, pos.y, pixelsToCm(distPx));
        }
        return;
      }

      // Only deselect if clicked directly on the stage or the floor plan layer (not on a furniture item)
      const clickedOnEmpty = e.target === e.target.getStage() || e.target.getParent()?.name() === 'floorplan-layer';
      if (clickedOnEmpty) {
        setSelectedFurniture(null);
      }
    },
    [setSelectedFurniture, activeTool, activeMeasurement, startMeasurement, completeMeasurement],
  );

  // Track whether Space is held (for pan mode)
  const spaceHeld = useRef(false);
  const isPanning = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });

  /* ─── Resize Observer ─── */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setSize({ width: Math.floor(width), height: Math.floor(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* ─── Space key tracking ─── */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) spaceHeld.current = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') spaceHeld.current = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  /* ─── Zoom via mouse wheel ─── */
  const handleWheel = useCallback(
    (e: Konva.KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;

      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const oldZoom = zoom;
      const direction = e.evt.deltaY < 0 ? 1 : -1;
      const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, oldZoom * ZOOM_SPEED ** direction));

      // Zoom toward the pointer position
      const mousePointTo = {
        x: (pointer.x - panX) / oldZoom,
        y: (pointer.y - panY) / oldZoom,
      };

      setZoom(newZoom);
      setPan(pointer.x - mousePointTo.x * newZoom, pointer.y - mousePointTo.y * newZoom);
    },
    [zoom, panX, panY, setZoom, setPan],
  );

  /* ─── Pan via middle-click or Space+drag ─── */
  const handleMouseDown = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      // middle-click (button === 1) or space+left-click
      if (e.evt.button === 1 || (spaceHeld.current && e.evt.button === 0)) {
        e.evt.preventDefault();
        isPanning.current = true;
        lastPointer.current = { x: e.evt.clientX, y: e.evt.clientY };

        // Set cursor
        const container = containerRef.current;
        if (container) container.style.cursor = 'grabbing';
      }
    },
    [],
  );

  const handleMouseMove = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (!isPanning.current) return;
      const dx = e.evt.clientX - lastPointer.current.x;
      const dy = e.evt.clientY - lastPointer.current.y;
      lastPointer.current = { x: e.evt.clientX, y: e.evt.clientY };
      setPan(panX + dx, panY + dy);
    },
    [panX, panY, setPan],
  );

  const handleMouseUp = useCallback(() => {
    isPanning.current = false;
    const container = containerRef.current;
    if (container) container.style.cursor = '';
  }, []);

  // Crosshair cursor when measurement tool is active
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (activeTool === 'measure') {
      container.style.cursor = 'crosshair';
    } else {
      container.style.cursor = '';
    }
    return () => {
      if (container) container.style.cursor = '';
    };
  }, [activeTool]);

  const stageW = rulersVisible ? size.width - RULER_SIZE : size.width;
  const stageH = rulersVisible ? size.height - RULER_SIZE : size.height;

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden">
      <RemoveFloorPlanButton />

      {size.width > 0 && size.height > 0 && (
        <div className="w-full h-full flex flex-col">
          {/* Horizontal ruler row */}
          {rulersVisible && (
            <div className="flex shrink-0" style={{ height: RULER_SIZE }}>
              <div
                style={{ width: RULER_SIZE, height: RULER_SIZE }}
                className="bg-gray-900 shrink-0"
              />
              <HorizontalRuler width={stageW} />
            </div>
          )}

          {/* Canvas row */}
          <div className="flex flex-1 min-h-0">
            {rulersVisible && <VerticalRuler height={stageH} />}

            <Stage
              ref={stageRef}
              width={stageW}
              height={stageH}
              scaleX={zoom}
              scaleY={zoom}
              x={panX}
              y={panY}
              onWheel={handleWheel}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onClick={handleStageClick}
              onTap={handleStageClick}
              onContextMenu={(e) => e.evt.preventDefault()}
            >
              <Layer name="floorplan-layer">
                <FloorPlanImage stageWidth={stageW} stageHeight={stageH} />
                <GridOverlay stageWidth={stageW} stageHeight={stageH} />
              </Layer>

              <Layer name="furniture-layer">
                {furnitureItems.map((item) => (
                  <FurnitureItem2D
                    key={item.instanceId}
                    item={item}
                    isSelected={item.instanceId === selectedFurnitureId}
                    isColliding={collidingIds.has(item.instanceId)}
                    onSelect={handleSelectFurniture}
                  />
                ))}
              </Layer>

              <MeasurementLayer stageRef={stageRef as React.RefObject<Konva.Stage>} />
            </Stage>
          </div>
        </div>
      )}

      <EditorControls />
    </div>
  );
}
