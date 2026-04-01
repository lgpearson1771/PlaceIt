import { useCallback, useEffect, useState } from 'react';
import { Layer, Line, Circle, Text, Group } from 'react-konva';
import type Konva from 'konva';
import { useMeasurementStore } from '../../stores/measurementStore';
import { useUIStore } from '../../stores/uiStore';
import { useEditorStore } from '../../stores/editorStore';
import { pixelsToCm } from '../../utils/geometry';

const LINE_COLOR = '#F59E0B';
const ENDPOINT_RADIUS = 4;
const DISMISS_RADIUS = 7;
const FONT_SIZE = 13;

function distanceBetween(x1: number, y1: number, x2: number, y2: number) {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

function angleBetween(x1: number, y1: number, x2: number, y2: number) {
  return (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
}

interface MeasurementLayerProps {
  stageRef: React.RefObject<Konva.Stage>;
}

export function MeasurementLayer({ stageRef }: MeasurementLayerProps) {
  const measurements = useMeasurementStore((s) => s.measurements);
  const activeMeasurement = useMeasurementStore((s) => s.activeMeasurement);
  const removeMeasurement = useMeasurementStore((s) => s.removeMeasurement);
  const activeTool = useUIStore((s) => s.activeTool);
  const zoom = useEditorStore((s) => s.zoom);

  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);

  // Track mouse for in-progress measurement
  useEffect(() => {
    if (activeTool !== 'measure' || !activeMeasurement) {
      setMousePos(null);
      return;
    }

    const stage = stageRef.current;
    if (!stage) return;

    const handleMove = () => {
      const pointer = stage.getPointerPosition();
      if (!pointer) return;
      const transform = stage.getAbsoluteTransform().copy().invert();
      const pos = transform.point(pointer);
      setMousePos({ x: pos.x, y: pos.y });
    };

    const container = stage.container();
    container.addEventListener('mousemove', handleMove);
    return () => container.removeEventListener('mousemove', handleMove);
  }, [activeTool, activeMeasurement, stageRef]);

  // Inverse zoom so labels/endpoints stay constant screen size
  const inv = 1 / zoom;

  const renderMeasurement = useCallback(
    (m: { startX: number; startY: number; endX: number; endY: number; distanceCm: number; id: string }) => {
      const midX = (m.startX + m.endX) / 2;
      const midY = (m.startY + m.endY) / 2;
      let angle = angleBetween(m.startX, m.startY, m.endX, m.endY);
      // Keep text readable (not upside down)
      if (angle > 90 || angle < -90) angle += 180;
      const label = `${m.distanceCm.toFixed(1)} cm`;

      return (
        <Group key={m.id}>
          <Line
            points={[m.startX, m.startY, m.endX, m.endY]}
            stroke={LINE_COLOR}
            strokeWidth={2 * inv}
            hitStrokeWidth={10 * inv}
          />
          <Circle x={m.startX} y={m.startY} radius={ENDPOINT_RADIUS * inv} fill={LINE_COLOR} />
          <Circle x={m.endX} y={m.endY} radius={ENDPOINT_RADIUS * inv} fill={LINE_COLOR} />

          {/* Distance label */}
          <Text
            x={midX}
            y={midY}
            text={label}
            fontSize={FONT_SIZE * inv}
            fill="#FFF"
            rotation={angle}
            offsetY={FONT_SIZE * inv + 4 * inv}
            align="center"
            listening={false}
          />

          {/* Background for label (slight offset for readability) */}
          <Text
            x={midX}
            y={midY}
            text={label}
            fontSize={FONT_SIZE * inv}
            fill={LINE_COLOR}
            stroke="#1F2937"
            strokeWidth={3 * inv}
            rotation={angle}
            offsetY={FONT_SIZE * inv + 4 * inv}
            align="center"
            listening={false}
          />
          <Text
            x={midX}
            y={midY}
            text={label}
            fontSize={FONT_SIZE * inv}
            fill="#FFF"
            rotation={angle}
            offsetY={FONT_SIZE * inv + 4 * inv}
            align="center"
            listening={false}
          />

          {/* Dismiss button at midpoint */}
          <Circle
            x={midX}
            y={midY}
            radius={DISMISS_RADIUS * inv}
            fill="#EF4444"
            opacity={0.85}
            onClick={() => removeMeasurement(m.id)}
            onTap={() => removeMeasurement(m.id)}
            cursor="pointer"
          />
          <Text
            x={midX}
            y={midY}
            text="×"
            fontSize={12 * inv}
            fill="#FFF"
            offsetX={3.5 * inv}
            offsetY={6.5 * inv}
            listening={false}
          />
        </Group>
      );
    },
    [inv, removeMeasurement],
  );

  // In-progress measurement
  const renderActive = () => {
    if (!activeMeasurement || !mousePos) return null;
    const { startX, startY } = activeMeasurement;
    const distPx = distanceBetween(startX, startY, mousePos.x, mousePos.y);
    const distCm = pixelsToCm(distPx);
    const midX = (startX + mousePos.x) / 2;
    const midY = (startY + mousePos.y) / 2;
    let angle = angleBetween(startX, startY, mousePos.x, mousePos.y);
    if (angle > 90 || angle < -90) angle += 180;
    const label = `${distCm.toFixed(1)} cm`;

    return (
      <Group>
        <Line
          points={[startX, startY, mousePos.x, mousePos.y]}
          stroke={LINE_COLOR}
          strokeWidth={2 * inv}
          dash={[8 * inv, 4 * inv]}
        />
        <Circle x={startX} y={startY} radius={ENDPOINT_RADIUS * inv} fill={LINE_COLOR} />
        <Circle x={mousePos.x} y={mousePos.y} radius={ENDPOINT_RADIUS * inv} fill={LINE_COLOR} opacity={0.6} />

        <Text
          x={midX}
          y={midY}
          text={label}
          fontSize={FONT_SIZE * inv}
          fill={LINE_COLOR}
          stroke="#1F2937"
          strokeWidth={3 * inv}
          rotation={angle}
          offsetY={FONT_SIZE * inv + 4 * inv}
          align="center"
          listening={false}
        />
        <Text
          x={midX}
          y={midY}
          text={label}
          fontSize={FONT_SIZE * inv}
          fill="#FFF"
          rotation={angle}
          offsetY={FONT_SIZE * inv + 4 * inv}
          align="center"
          listening={false}
        />
      </Group>
    );
  };

  return (
    <Layer name="measurement-layer">
      {measurements.map((m) => renderMeasurement(m))}
      {renderActive()}
    </Layer>
  );
}
