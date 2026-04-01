import { type ReactNode, useState, useRef, useEffect, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';

interface TooltipProps {
  content: string;
  children: ReactNode;
  delay?: number;
}

export function Tooltip({ content, children, delay = 400 }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tooltipId = useId();

  const show = useCallback(() => {
    timeoutRef.current = setTimeout(() => {
      if (triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect();
        setCoords({
          x: rect.left + rect.width / 2,
          y: rect.top - 6,
        });
      }
      setVisible(true);
    }, delay);
  }, [delay]);

  const hide = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setVisible(false);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <>
      <div
        ref={triggerRef}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        aria-describedby={visible ? tooltipId : undefined}
        className="inline-flex"
      >
        {children}
      </div>
      {visible &&
        createPortal(
          <div
            className="fixed z-[9999] pointer-events-none"
            style={{ left: coords.x, top: coords.y }}
          >
            <div
              id={tooltipId}
              role="tooltip"
              className={
                'absolute bottom-full left-1/2 -translate-x-1/2 mb-0 ' +
                'px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ' +
                'bg-gray-800 text-gray-200 border border-gray-700/60 ' +
                'shadow-lg shadow-black/40 ' +
                'animate-[tooltip-in_120ms_ease-out_forwards]'
              }
            >
              {content}
              {/* little arrow */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px">
                <div className="w-2 h-1.5 overflow-hidden">
                  <div className="w-2 h-2 bg-gray-800 border border-gray-700/60 rotate-45 -translate-y-1" />
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
