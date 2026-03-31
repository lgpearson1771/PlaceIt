import { useCallback, useRef, useEffect, useState } from 'react';

interface PanelResizerProps {
  /** Current size in pixels (the controlled value). */
  value: number;
  /** Called continuously while dragging. */
  onChange: (size: number) => void;
  /** Direction the panel grows. */
  direction: 'vertical';
  /** Min/max constraints. */
  min?: number;
  max?: number;
}

export function PanelResizer({
  value,
  onChange,
  direction: _direction,
  min = 120,
  max = 600,
}: PanelResizerProps) {
  const [isDragging, setIsDragging] = useState(false);
  const startY = useRef(0);
  const startValue = useRef(value);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      setIsDragging(true);
      startY.current = e.clientY;
      startValue.current = value;
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    },
    [value]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return;
      // dragging up → larger panel (bottom panel grows upward)
      const delta = startY.current - e.clientY;
      const next = Math.round(Math.min(max, Math.max(min, startValue.current + delta)));
      onChange(next);
    },
    [isDragging, max, min, onChange]
  );

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // prevent text selection while dragging
  useEffect(() => {
    if (isDragging) {
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'row-resize';
    } else {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    }
    return () => {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
  }, [isDragging]);

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={
        'group relative shrink-0 z-20 ' +
        'h-2 cursor-row-resize flex items-center justify-center ' +
        'hover:bg-indigo-500/10 transition-colors duration-150 ' +
        (isDragging ? 'bg-indigo-500/15' : '')
      }
    >
      {/* subtle top border */}
      <div className="absolute inset-x-0 top-0 h-px bg-gray-800" />

      {/* drag handle dots */}
      <div
        className={
          'flex gap-[3px] transition-opacity duration-150 ' +
          (isDragging ? 'opacity-100' : 'opacity-30 group-hover:opacity-70')
        }
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="w-1 h-1 rounded-full bg-gray-500" />
        ))}
      </div>
    </div>
  );
}
