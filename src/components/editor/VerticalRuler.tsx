import { useEffect, useRef } from 'react';
import { useEditorStore } from '../../stores/editorStore';
import { pxPerCm, firstVisibleCm, tickInterval } from './rulerUtils';

const RULER_WIDTH = 24;

export function VerticalRuler({ height }: { height: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const zoom = useEditorStore((s) => s.zoom);
  const panY = useEditorStore((s) => s.panY);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || height <= 0) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = RULER_WIDTH * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#111827'; // gray-900
    ctx.fillRect(0, 0, RULER_WIDTH, height);

    const px = pxPerCm(zoom);
    const { minor, major } = tickInterval(zoom);
    const startCm = firstVisibleCm(panY, zoom);
    const alignedStart = Math.floor(startCm / minor) * minor;
    const endCm = Math.ceil((height - panY) / px);

    ctx.strokeStyle = '#4b5563'; // gray-600
    ctx.fillStyle = '#6b7280'; // gray-500
    ctx.font = '9px system-ui, sans-serif';

    for (let cm = alignedStart; cm <= endCm; cm += minor) {
      const y = cm * px + panY;
      if (y < 0 || y > height) continue;

      const isMajor = cm % major === 0;
      const tickW = isMajor ? 14 : 7;

      ctx.beginPath();
      ctx.moveTo(RULER_WIDTH, y);
      ctx.lineTo(RULER_WIDTH - tickW, y);
      ctx.stroke();

      if (isMajor) {
        ctx.save();
        ctx.translate(2, y + 2);
        ctx.fillText(`${cm}`, 0, 0);
        ctx.restore();
      }
    }
  }, [height, zoom, panY]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: RULER_WIDTH, height, display: 'block' }}
      data-testid="vertical-ruler"
    />
  );
}
