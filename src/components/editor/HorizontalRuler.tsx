import { useEffect, useRef } from 'react';
import { useEditorStore } from '../../stores/editorStore';
import { pxPerCm, firstVisibleCm, tickInterval } from './rulerUtils';

const RULER_HEIGHT = 24;

export function HorizontalRuler({ width }: { width: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const zoom = useEditorStore((s) => s.zoom);
  const panX = useEditorStore((s) => s.panX);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = RULER_HEIGHT * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#111827'; // gray-900
    ctx.fillRect(0, 0, width, RULER_HEIGHT);

    const px = pxPerCm(zoom);
    const { minor, major } = tickInterval(zoom);
    const startCm = firstVisibleCm(panX, zoom);
    // Align to minor grid
    const alignedStart = Math.floor(startCm / minor) * minor;
    const endCm = Math.ceil((width - panX) / px);

    ctx.strokeStyle = '#4b5563'; // gray-600
    ctx.fillStyle = '#6b7280'; // gray-500
    ctx.font = '9px system-ui, sans-serif';
    ctx.textBaseline = 'top';

    for (let cm = alignedStart; cm <= endCm; cm += minor) {
      const x = cm * px + panX;
      if (x < 0 || x > width) continue;

      const isMajor = cm % major === 0;
      const tickH = isMajor ? 14 : 7;

      ctx.beginPath();
      ctx.moveTo(x, RULER_HEIGHT);
      ctx.lineTo(x, RULER_HEIGHT - tickH);
      ctx.stroke();

      if (isMajor) {
        ctx.fillText(`${cm}`, x + 2, 2);
      }
    }
  }, [width, zoom, panX]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height: RULER_HEIGHT, display: 'block' }}
      data-testid="horizontal-ruler"
    />
  );
}
