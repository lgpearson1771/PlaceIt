import { useState, useCallback, useRef, useEffect } from 'react';
import {
  Sparkles,
  AlertTriangle,
  ArrowRight,
  Check,
  Wifi,
  WifiOff,
  Loader2,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useEditorStore } from '../../stores/editorStore';
import {
  cleanFloorPlan,
  checkInpaintingAvailability,
  type CleanFloorPlanResult,
} from '../../services/inpainting';

/* ─── Types ─────────────────────────────────────────────────────────── */

type ModalState = 'confirm' | 'processing' | 'result' | 'error';

interface AvailabilityStatus {
  checked: boolean;
  checking: boolean;
  segmentation: boolean;
  inpainting: boolean;
}

interface CleanFloorPlanModalProps {
  open: boolean;
  onClose: () => void;
}

/* ─── helpers ───────────────────────────────────────────────────────── */

/** Convert a data-URL to a File so the inpainting service can consume it. */
function dataUrlToFile(dataUrl: string, filename: string): File {
  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/:(.*?);/)?.[1] ?? 'image/png';
  const bytes = atob(base64);
  const buf = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) buf[i] = bytes.charCodeAt(i);
  return new File([buf], filename, { type: mime });
}

/* ═══════════════════════════════════════════════════════════════════════
   CleanFloorPlanModal
   ═══════════════════════════════════════════════════════════════════════ */

export function CleanFloorPlanModal({ open, onClose }: CleanFloorPlanModalProps) {
  const { floorPlanImage, setCleanedFloorPlan } = useEditorStore();

  /* ─── local state ─── */
  const [state, setState] = useState<ModalState>('confirm');
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [cleanedImage, setCleanedImage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [availability, setAvailability] = useState<AvailabilityStatus>({
    checked: false,
    checking: false,
    segmentation: false,
    inpainting: false,
  });
  const [compareSlider, setCompareSlider] = useState(50); // 0-100 slider position
  const abortRef = useRef(false);
  const sliderContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  /* Reset when opening/closing */
  useEffect(() => {
    if (open) {
      setState('confirm');
      setProgress(0);
      setStatusText('');
      setCleanedImage(null);
      setErrorMessage('');
      setCompareSlider(50);
      abortRef.current = false;
    }
  }, [open]);

  /* ─── Availability check ─── */
  const handleCheckAvailability = useCallback(async () => {
    setAvailability((a) => ({ ...a, checking: true }));
    try {
      const result = await checkInpaintingAvailability();
      setAvailability({
        checked: true,
        checking: false,
        segmentation: result.segmentationAvailable,
        inpainting: result.inpaintingAvailable,
      });
    } catch {
      setAvailability({
        checked: true,
        checking: false,
        segmentation: false,
        inpainting: false,
      });
    }
  }, []);

  /* ─── Run cleaning ─── */
  const handleClean = useCallback(async () => {
    if (!floorPlanImage) return;
    setState('processing');
    setProgress(0);
    abortRef.current = false;

    const file = dataUrlToFile(floorPlanImage, 'floorplan.png');
    const result: CleanFloorPlanResult = await cleanFloorPlan(file, {
      onProgress: (p, msg) => {
        if (abortRef.current) return;
        setProgress(p);
        setStatusText(msg);
      },
    });

    if (abortRef.current) return;

    if (result.success && result.cleanedImageUrl) {
      setCleanedImage(result.cleanedImageUrl);
      setState('result');
    } else {
      setErrorMessage(result.error ?? 'An unknown error occurred.');
      setState('error');
    }
  }, [floorPlanImage]);

  /* ─── Apply result ─── */
  const handleApply = useCallback(() => {
    if (cleanedImage) {
      setCleanedFloorPlan(cleanedImage);
      onClose();
    }
  }, [cleanedImage, setCleanedFloorPlan, onClose]);

  /* ─── Cancel / abort ─── */
  const handleCancel = useCallback(() => {
    abortRef.current = true;
    onClose();
  }, [onClose]);

  /* ─── Try again ─── */
  const handleRetry = useCallback(() => {
    setState('confirm');
    setProgress(0);
    setStatusText('');
    setErrorMessage('');
  }, []);

  /* ─── Slider drag handlers ─── */
  const updateSlider = useCallback((clientX: number) => {
    const container = sliderContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setCompareSlider(pct);
  }, []);

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      if (isDraggingRef.current) {
        e.preventDefault();
        updateSlider(e.clientX);
      }
    };
    const handleUp = () => { isDraggingRef.current = false; };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [updateSlider]);

  /* ─── Render helpers ─── */

  const previewImage = (
    <div className="relative rounded-lg overflow-hidden border border-gray-700/50 bg-gray-950">
      <img
        src={floorPlanImage ?? undefined}
        alt="Floor plan"
        className="w-full max-h-56 object-contain"
        draggable={false}
      />
    </div>
  );

  /* ═══════════════════════════════════════════════════════════════════ */

  return (
    <Modal open={open} onClose={handleCancel} width="max-w-2xl">
      {/* ─── CONFIRM STATE ─── */}
      {state === 'confirm' && (
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-500/15 border border-indigo-500/20">
              <Sparkles size={18} className="text-indigo-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-100">Clean Floor Plan</h2>
              <p className="text-xs text-gray-500 mt-0.5">AI-powered furniture removal</p>
            </div>
          </div>

          {/* Preview */}
          {previewImage}

          {/* Description */}
          <p className="text-[13px] text-gray-400 leading-relaxed">
            AI will detect and remove existing furniture from your floor plan, leaving
            just the empty room. This process usually takes{' '}
            <span className="text-gray-300 font-medium">1-2 minutes</span>.
          </p>

          {/* Availability check */}
          <div className="rounded-lg bg-gray-800/40 border border-gray-700/30 px-3.5 py-2.5">
            {!availability.checked && !availability.checking && (
              <button
                onClick={handleCheckAvailability}
                className="flex items-center gap-2 text-xs text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
              >
                <Wifi size={13} />
                Check AI service availability
              </button>
            )}
            {availability.checking && (
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <Loader2 size={13} className="animate-spin" />
                Checking services…
              </div>
            )}
            {availability.checked && (
              <div className="flex flex-col gap-1.5">
                <StatusDot ok={availability.segmentation} label="Furniture detection" />
                <StatusDot ok={availability.inpainting} label="Inpainting engine" />
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="ghost" size="md" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              icon={<Sparkles size={14} />}
              onClick={handleClean}
            >
              Remove Furniture
            </Button>
          </div>
        </div>
      )}

      {/* ─── PROCESSING STATE ─── */}
      {state === 'processing' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-500/15 border border-indigo-500/20">
              <Sparkles size={18} className="text-indigo-400 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-100">Processing…</h2>
              <p className="text-xs text-gray-500 mt-0.5">AI is cleaning your floor plan</p>
            </div>
          </div>

          {/* Image with scan-line overlay */}
          <div className="relative rounded-lg overflow-hidden border border-gray-700/50 bg-gray-950 animate-[pulse-border_2s_ease-in-out_infinite]">
            <img
              src={floorPlanImage ?? undefined}
              alt="Floor plan being processed"
              className="w-full max-h-56 object-contain opacity-60"
              draggable={false}
            />
            {/* Scan line */}
            <div
              className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-indigo-400 to-transparent opacity-80 pointer-events-none"
              style={{ animation: 'scan-line 2.5s ease-in-out infinite' }}
            />
            {/* Dimming overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/20 to-gray-950/30 pointer-events-none" />
          </div>

          {/* Progress bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-300 font-medium">{statusText || 'Starting…'}</span>
              <span className="text-indigo-400 tabular-nums font-semibold">{progress}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-indigo-400 transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[11px] text-gray-600 text-center">
              This usually takes 1-2 minutes — please keep this window open
            </p>
          </div>

          {/* Cancel */}
          <div className="flex justify-end pt-1">
            <Button variant="ghost" size="md" onClick={handleCancel}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* ─── RESULT STATE ─── */}
      {state === 'result' && floorPlanImage && cleanedImage && (
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/20">
              <Check size={18} className="text-emerald-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-100">Furniture Removed</h2>
              <p className="text-xs text-gray-500 mt-0.5">Drag the slider to compare before &amp; after</p>
            </div>
          </div>

          {/* ── Before / After slider comparison ── */}
          <div
            ref={sliderContainerRef}
            className="relative rounded-lg overflow-hidden border border-gray-700/50 bg-gray-950 select-none cursor-col-resize"
            style={{ height: 260 }}
            onMouseDown={(e) => {
              isDraggingRef.current = true;
              updateSlider(e.clientX);
            }}
          >
            {/* After (full-width underneath) */}
            <img
              src={cleanedImage}
              alt="After — cleaned"
              className="absolute inset-0 w-full h-full object-contain"
              draggable={false}
            />

            {/* Before (clipped to slider position) */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ width: `${compareSlider}%` }}
            >
              <img
                src={floorPlanImage}
                alt="Before — original"
                className="w-full h-full object-contain"
                style={{
                  /* keep the image in the same position as the after layer */
                  width: sliderContainerRef.current
                    ? sliderContainerRef.current.offsetWidth
                    : '100%',
                  maxWidth: 'none',
                }}
                draggable={false}
              />
            </div>

            {/* Slider handle */}
            <div
              className="absolute top-0 bottom-0 z-10 flex flex-col items-center"
              style={{ left: `${compareSlider}%`, transform: 'translateX(-50%)' }}
            >
              {/* Vertical line */}
              <div className="w-0.5 flex-1 bg-white/80 shadow-[0_0_8px_rgba(255,255,255,0.4)]" />
              {/* Drag handle */}
              <div className="absolute top-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 rounded-full bg-white shadow-lg shadow-black/40 border-2 border-gray-200">
                <ArrowRight size={12} className="text-gray-600 -rotate-180 -mr-0.5" />
                <ArrowRight size={12} className="text-gray-600 -ml-0.5" />
              </div>
            </div>

            {/* Labels */}
            <div className="absolute top-2 left-2.5 z-20">
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-gray-900/80 text-gray-300 backdrop-blur-sm border border-gray-700/40">
                Before
              </span>
            </div>
            <div className="absolute top-2 right-2.5 z-20">
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-indigo-600/80 text-indigo-100 backdrop-blur-sm border border-indigo-500/30">
                After
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="ghost" size="md" onClick={handleCancel}>
              Discard
            </Button>
            <Button
              variant="primary"
              size="md"
              icon={<Check size={14} />}
              onClick={handleApply}
            >
              Apply Cleaned Version
            </Button>
          </div>
        </div>
      )}

      {/* ─── ERROR STATE ─── */}
      {state === 'error' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-red-500/15 border border-red-500/20">
              <AlertTriangle size={18} className="text-red-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-100">Cleaning Failed</h2>
              <p className="text-xs text-gray-500 mt-0.5">Something went wrong</p>
            </div>
          </div>

          {/* Error message box */}
          <div className="rounded-lg bg-red-950/30 border border-red-500/20 px-4 py-3">
            <p className="text-[13px] text-red-300 leading-relaxed">{errorMessage}</p>
          </div>

          {/* Hint */}
          <p className="text-[12px] text-gray-500 leading-relaxed">
            The AI service may be temporarily unavailable. Try again in a few minutes,
            or check the service availability from the first screen.
          </p>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="ghost" size="md" onClick={handleCancel}>
              Cancel
            </Button>
            <Button variant="secondary" size="md" onClick={handleRetry}>
              Try Again
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ─── Tiny sub-component: availability dot ─── */

function StatusDot({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      {ok ? (
        <Wifi size={12} className="text-emerald-400" />
      ) : (
        <WifiOff size={12} className="text-red-400" />
      )}
      <span className={ok ? 'text-gray-300' : 'text-gray-500'}>{label}</span>
      <span
        className={`ml-auto text-[10px] font-medium ${
          ok ? 'text-emerald-400' : 'text-red-400'
        }`}
      >
        {ok ? 'Online' : 'Offline'}
      </span>
    </div>
  );
}
