import { type ReactNode, useEffect, useRef, useCallback } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  width?: string;
}

export function Modal({ open, onClose, title, children, width = 'max-w-lg' }: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Escape key
  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (open) {
      document.addEventListener('keydown', handleKey);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [open, handleKey]);

  // Click outside
  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose();
  };

  if (!open) return null;

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className={
        'fixed inset-0 z-[100] flex items-center justify-center p-4 ' +
        'bg-black/60 backdrop-blur-sm ' +
        'animate-[fade-in_150ms_ease-out_forwards]'
      }
    >
      <div
        ref={panelRef}
        className={
          `${width} w-full ` +
          'bg-gray-900 border border-gray-700/50 rounded-xl shadow-2xl shadow-black/50 ' +
          'animate-[modal-in_200ms_ease-out_forwards]'
        }
      >
        {/* Header */}
        {title && (
          <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-800">
            <h2 className="text-base font-semibold text-gray-100">{title}</h2>
            <button
              onClick={onClose}
              className={
                'p-1.5 rounded-md text-gray-500 hover:text-gray-300 ' +
                'hover:bg-white/[0.06] transition-colors cursor-pointer'
              }
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-5">
          {children}
        </div>
      </div>
    </div>
  );
}
