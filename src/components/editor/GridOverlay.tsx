import { useMemo } from 'react';
import { Line } from 'react-konva';
import { useEditorStore } from '../../stores/editorStore';

interface GridOverlayProps {
  /** Visible width in world (un-zoomed) coordinates */
  stageWidth: number;
  /** Visible height in world (un-zoomed) coordinates */
  stageHeight: number;
}

export function GridOverlay({ stageWidth, stageHeight }: GridOverlayProps) {
  const gridVisible = useEditorStore((s) => s.gridVisible);
  const gridSize = useEditorStore((s) => s.gridSize);
  const panX = useEditorStore((s) => s.panX);
  const panY = useEditorStore((s) => s.panY);
  const zoom = useEditorStore((s) => s.zoom);

  const lines = useMemo(() => {
    if (!gridVisible || stageWidth <= 0 || stageHeight <= 0) return [];

    // Convert pan offset to world coordinates
    const worldOffsetX = -panX / zoom;
    const worldOffsetY = -panY / zoom;

    // Visible world-space bounds
    const startX = Math.floor(worldOffsetX / gridSize) * gridSize;
    const endX = worldOffsetX + stageWidth / zoom + gridSize;
    const startY = Math.floor(worldOffsetY / gridSize) * gridSize;
    const endY = worldOffsetY + stageHeight / zoom + gridSize;

    const result: { key: string; points: number[]; }[] = [];

    // Vertical lines
    for (let x = startX; x <= endX; x += gridSize) {
      result.push({ key: `v${x}`, points: [x, startY, x, endY] });
    }
    // Horizontal lines
    for (let y = startY; y <= endY; y += gridSize) {
      result.push({ key: `h${y}`, points: [startX, y, endX, y] });
    }

    return result;
  }, [gridVisible, gridSize, stageWidth, stageHeight, panX, panY, zoom]);

  if (!gridVisible) return null;

  return (
    <>
      {lines.map((l) => (
        <Line
          key={l.key}
          points={l.points}
          stroke="#9ca3af"
          strokeWidth={0.5 / zoom}
          opacity={0.15}
          listening={false}
        />
      ))}
    </>
  );
}
