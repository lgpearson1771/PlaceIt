import { useState, useRef, useCallback, useEffect, type DragEvent, type ChangeEvent } from 'react';
import {
  Upload,
  ImageIcon,
  ChevronRight,
  ChevronLeft,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Armchair,
  Table2,
  Sofa,
  BedDouble,
  Sparkles,
  X,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { convertImageTo3D, revokeModelUrl } from '../../services/huggingface';
import { fileToDataUrl } from '../../utils/imageProcessing';
import { generateInstanceId } from '../../utils/geometry';
import { useFurnitureStore } from '../../stores/furnitureStore';

// ── Types ──────────────────────────────────────────────────────────────

type Step = 1 | 2 | 3 | 4;

interface DimensionPreset {
  label: string;
  icon: React.ReactNode;
  width: number;
  depth: number;
  height: number;
}

interface ProcessingState {
  progress: number;
  message: string;
}

interface ResultState {
  success: boolean;
  modelUrl?: string;
  error?: string;
}

// ── Constants ──────────────────────────────────────────────────────────

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const DIMENSION_PRESETS: DimensionPreset[] = [
  { label: 'Chair',  icon: <Armchair size={14} />,   width: 55,  depth: 55,  height: 85  },
  { label: 'Table',  icon: <Table2 size={14} />,     width: 120, depth: 75,  height: 75  },
  { label: 'Sofa',   icon: <Sofa size={14} />,       width: 200, depth: 90,  height: 85  },
  { label: 'Bed',    icon: <BedDouble size={14} />,   width: 160, depth: 200, height: 50  },
];

const STEP_LABELS = ['Upload', 'Dimensions', 'Processing', 'Done'];

// ── Component ──────────────────────────────────────────────────────────

interface CustomUploadModalProps {
  open: boolean;
  onClose: () => void;
}

export function CustomUploadModal({ open, onClose }: CustomUploadModalProps) {
  // ---- state ----
  const [step, setStep] = useState<Step>(1);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [name, setName] = useState('');
  const [width, setWidth] = useState(60);
  const [depth, setDepth] = useState(60);
  const [height, setHeight] = useState(80);
  const [processing, setProcessing] = useState<ProcessingState>({ progress: 0, message: '' });
  const [result, setResult] = useState<ResultState | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef(false);
  const addItem = useFurnitureStore((s) => s.addItem);

  // ── Helpers ─────────────────────────────────────────────────────────

  const reset = useCallback(() => {
    setResult((prev) => {
      if (prev?.modelUrl) revokeModelUrl(prev.modelUrl);
      return null;
    });
    setStep(1);
    setFile(null);
    setPreview(null);
    setDragOver(false);
    setName('');
    setWidth(60);
    setDepth(60);
    setHeight(80);
    setProcessing({ progress: 0, message: '' });
    abortRef.current = false;
  }, []);

  const handleClose = useCallback(() => {
    abortRef.current = true;
    reset();
    onClose();
  }, [onClose, reset]);

  // Revoke any lingering blob URL when the component unmounts
  useEffect(() => {
    return () => {
      setResult((prev) => {
        if (prev?.modelUrl) revokeModelUrl(prev.modelUrl);
        return null;
      });
    };
  }, []);

  // ── File Handling ──────────────────────────────────────────────────

  const processFile = useCallback(async (f: File) => {
    if (!ACCEPTED_TYPES.includes(f.type)) return;
    setFile(f);
    const dataUrl = await fileToDataUrl(f);
    setPreview(dataUrl);
    // Auto-set a name from the filename (without extension)
    const autoName = f.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
    setName(autoName);
  }, []);

  const onFileSelect = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) processFile(f);
    },
    [processFile]
  );

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files[0];
      if (f) processFile(f);
    },
    [processFile]
  );

  const onDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  // ── 3D Conversion ─────────────────────────────────────────────────

  const startConversion = useCallback(async () => {
    if (!file) return;
    setStep(3);
    abortRef.current = false;
    setProcessing({ progress: 0, message: 'Uploading image…' });

    const res = await convertImageTo3D(file, {
      onProgress: (progress, message) => {
        if (abortRef.current) return;
        setProcessing({ progress, message });
      },
    });

    if (abortRef.current) {
      // Conversion finished but the user already cancelled — revoke the blob URL
      if (res.modelUrl) revokeModelUrl(res.modelUrl);
      return;
    }

    setResult(res);
    setStep(4);
  }, [file]);

  // ── Placement ─────────────────────────────────────────────────────

  const placeOnFloorPlan = useCallback(
    (modelUrl?: string) => {
      addItem({
        instanceId: generateInstanceId(),
        definitionId: 'custom',
        x: 400,
        y: 300,
        rotation: 0,
        scale: 1,
        customModelUrl: modelUrl,
        customThumbnail: preview ?? undefined,
      });
      handleClose();
    },
    [addItem, preview, handleClose]
  );

  // ── Preset Apply ──────────────────────────────────────────────────

  const applyPreset = useCallback((preset: DimensionPreset) => {
    setWidth(preset.width);
    setDepth(preset.depth);
    setHeight(preset.height);
    if (!name) setName(preset.label);
  }, [name]);

  // ── Render ────────────────────────────────────────────────────────

  return (
    <Modal open={open} onClose={handleClose} width="max-w-[520px]">
      {/* ── Step Indicator ── */}
      <div className="flex items-center justify-center gap-2 mb-6">
        {[1, 2, 3, 4].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={
                'w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all duration-300 ' +
                (s === step
                  ? 'bg-indigo-600 text-white ring-2 ring-indigo-500/30 ring-offset-2 ring-offset-gray-900'
                  : s < step
                    ? 'bg-indigo-600/30 text-indigo-300'
                    : 'bg-gray-800 text-gray-600 border border-gray-700/50')
              }
            >
              {s < step ? '✓' : s}
            </div>
            {s < 4 && (
              <div
                className={
                  'w-8 h-px transition-colors duration-300 ' +
                  (s < step ? 'bg-indigo-500/50' : 'bg-gray-700/50')
                }
              />
            )}
          </div>
        ))}
      </div>
      <p className="text-[11px] text-center text-gray-500 -mt-3 mb-5 tracking-wide uppercase">
        {STEP_LABELS[step - 1]}
      </p>

      {/* ── Step 1: Photo Upload ── */}
      {step === 1 && (
        <div className="animate-[fade-in_200ms_ease-out]">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onFileSelect}
            className="hidden"
          />

          {!preview ? (
            <div
              onDrop={onDrop}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={
                'flex flex-col items-center justify-center gap-3 py-14 px-6 rounded-xl ' +
                'border-2 border-dashed cursor-pointer transition-all duration-200 ' +
                (dragOver
                  ? 'border-indigo-400 bg-indigo-600/10'
                  : 'border-gray-700/60 bg-gray-800/20 hover:border-indigo-500/40 hover:bg-gray-800/30')
              }
            >
              <div
                className={
                  'w-14 h-14 rounded-xl flex items-center justify-center transition-colors duration-200 ' +
                  (dragOver ? 'bg-indigo-600/20 text-indigo-400' : 'bg-gray-800/60 text-gray-500')
                }
              >
                <Upload size={26} />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-gray-300">
                  Drop your furniture photo here
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  or click to browse — JPEG, PNG, WebP
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative group rounded-xl overflow-hidden bg-gray-800/40 border border-gray-700/40">
                <img
                  src={preview}
                  alt="Furniture preview"
                  className="w-full h-56 object-contain"
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setPreview(null);
                    setName('');
                  }}
                  className={
                    'absolute top-2 right-2 p-1.5 rounded-lg ' +
                    'bg-black/50 text-gray-400 hover:text-white hover:bg-black/70 ' +
                    'opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer'
                  }
                >
                  <X size={14} />
                </button>
              </div>
              <div className="flex items-center gap-2 px-1">
                <ImageIcon size={14} className="text-gray-500 shrink-0" />
                <span className="text-xs text-gray-400 truncate">{file?.name}</span>
              </div>
            </div>
          )}

          <div className="flex justify-end mt-5">
            <Button
              variant="primary"
              size="md"
              disabled={!file}
              onClick={() => setStep(2)}
              icon={<ChevronRight size={16} />}
              className="flex-row-reverse"
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 2: Set Dimensions ── */}
      {step === 2 && (
        <div className="animate-[fade-in_200ms_ease-out]">
          <div className="flex gap-5">
            {/* Left: Preview */}
            <div className="w-40 shrink-0">
              <div className="rounded-lg overflow-hidden bg-gray-800/40 border border-gray-700/40">
                <img
                  src={preview!}
                  alt="Furniture"
                  className="w-full h-40 object-contain"
                />
              </div>
            </div>

            {/* Right: Inputs */}
            <div className="flex-1 space-y-3">
              {/* Name */}
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1">
                  Furniture Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Living room chair"
                  className={
                    'w-full h-8 px-3 rounded-lg text-sm text-white placeholder-gray-600 ' +
                    'bg-gray-800 border border-gray-700 ' +
                    'focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/50 ' +
                    'transition-colors'
                  }
                />
              </div>

              {/* Dimension Inputs */}
              <div className="grid grid-cols-3 gap-2">
                {([
                  ['Width', width, setWidth],
                  ['Depth', depth, setDepth],
                  ['Height', height, setHeight],
                ] as const).map(([label, value, setter]) => (
                  <div key={label}>
                    <label className="block text-[11px] font-medium text-gray-400 mb-1">
                      {label} <span className="text-gray-600">cm</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={value}
                      onChange={(e) => setter(Math.max(1, parseInt(e.target.value) || 1))}
                      className={
                        'w-full h-8 px-2 rounded-lg text-sm text-white text-center ' +
                        'bg-gray-800 border border-gray-700 ' +
                        'focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/50 ' +
                        'transition-colors ' +
                        '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-auto [&::-webkit-inner-spin-button]:appearance-auto'
                      }
                    />
                  </div>
                ))}
              </div>

              {/* Presets */}
              <div>
                <label className="block text-[11px] font-medium text-gray-500 mb-1.5">
                  Quick presets
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DIMENSION_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className={
                        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ' +
                        'bg-gray-800/60 text-gray-400 border border-gray-700/50 ' +
                        'hover:bg-indigo-600/15 hover:text-indigo-300 hover:border-indigo-500/30 ' +
                        'active:scale-95 transition-all duration-150 cursor-pointer'
                      }
                    >
                      {preset.icon}
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-between mt-6 pt-4 border-t border-gray-800/60">
            <Button
              variant="ghost"
              size="md"
              onClick={() => setStep(1)}
              icon={<ChevronLeft size={16} />}
            >
              Back
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={startConversion}
              icon={<Sparkles size={15} />}
            >
              Generate 3D Model
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 3: Processing ── */}
      {step === 3 && (
        <div className="animate-[fade-in_200ms_ease-out]">
          <div className="flex flex-col items-center">
            {/* Image with overlay */}
            <div className="relative w-48 h-48 rounded-xl overflow-hidden mb-6">
              <img
                src={preview!}
                alt="Processing"
                className="w-full h-full object-contain"
              />
              {/* Animated scan-line overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-indigo-600/10 via-transparent to-indigo-600/10">
                <div
                  className={
                    'absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-indigo-400/80 to-transparent ' +
                    'animate-[scan-line_2s_ease-in-out_infinite]'
                  }
                />
              </div>
              {/* Corner glow */}
              <div className="absolute inset-0 border-2 border-indigo-500/20 rounded-xl" />
            </div>

            {/* Progress bar */}
            <div className="w-full max-w-xs mb-3">
              <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${processing.progress}%` }}
                />
              </div>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 mb-1">
              <Loader2 size={14} className="text-indigo-400 animate-spin" />
              <span className="text-sm text-gray-300">{processing.message || 'Starting…'}</span>
            </div>
            <p className="text-[11px] text-gray-600">{processing.progress}% complete</p>
          </div>

          <div className="flex justify-center mt-6">
            <Button
              variant="ghost"
              size="md"
              onClick={() => {
                abortRef.current = true;
                setStep(2);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 4: Complete ── */}
      {step === 4 && result && (
        <div className="animate-[fade-in_200ms_ease-out]">
          {result.success ? (
            /* ── Success ── */
            <div className="flex flex-col items-center text-center">
              <div
                className={
                  'w-16 h-16 rounded-2xl bg-emerald-600/15 border border-emerald-500/20 ' +
                  'flex items-center justify-center mb-4'
                }
              >
                <CheckCircle2 size={32} className="text-emerald-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-1">
                3D Model Generated!
              </h3>
              <p className="text-sm text-gray-400 mb-6 max-w-[280px]">
                Your <span className="text-gray-200 font-medium">{name || 'custom furniture'}</span> is ready to be placed on the floor plan.
              </p>

              <Button
                variant="primary"
                size="lg"
                onClick={() => placeOnFloorPlan(result.modelUrl)}
                className="w-full max-w-[260px]"
              >
                Place on Floor Plan
              </Button>
            </div>
          ) : (
            /* ── Error ── */
            <div className="flex flex-col items-center text-center">
              <div
                className={
                  'w-16 h-16 rounded-2xl bg-red-600/15 border border-red-500/20 ' +
                  'flex items-center justify-center mb-4'
                }
              >
                <AlertTriangle size={32} className="text-red-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-1">
                Generation Failed
              </h3>
              <p className="text-sm text-red-400/80 mb-6 max-w-[320px]">
                {result.error || 'An unknown error occurred.'}
              </p>

              <div className="flex flex-col gap-2 w-full max-w-[260px]">
                <Button
                  variant="primary"
                  size="md"
                  onClick={reset}
                  className="w-full"
                >
                  Try Again
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => placeOnFloorPlan()}
                  className="w-full"
                >
                  Place as 2D Only
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
