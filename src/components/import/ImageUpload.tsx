import { useCallback, useRef, useState, type DragEvent, type ChangeEvent } from 'react';
import { ImageUp, Loader2, Trash2, Sofa, LayoutGrid, Box } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useFloorPlan } from '../../hooks/useFloorPlan';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/bmp', 'image/webp'];
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

export function ImageUpload() {
  const { t } = useTranslation();
  const { uploadFloorPlan } = useFloorPlan();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = useCallback(
    async (file: File) => {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        setError(t('imageUpload.errorUnsupportedType'));
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setError(t('imageUpload.errorFileTooLarge', { size: (file.size / 1024 / 1024).toFixed(1) }));
        return;
      }
      setError(null);
      setIsLoading(true);
      try {
        await uploadFloorPlan(file);
      } catch {
        setError(t('imageUpload.errorLoadFailed'));
      } finally {
        setIsLoading(false);
      }
    },
    [uploadFloorPlan],
  );

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile],
  );

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
      // reset so the same file can be re-selected
      e.target.value = '';
    },
    [processFile],
  );

  const handleClick = useCallback(() => fileInputRef.current?.click(), []);

  return (
    <div className="absolute inset-0 flex items-center justify-center p-8">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="flex flex-col items-center gap-8 max-w-lg w-full">
        {/* ─── Hero heading ─── */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-100 tracking-tight mb-2">
            {t('imageUpload.heading')}
          </h1>
          <p className="text-sm text-gray-500 max-w-xs mx-auto leading-relaxed">
            {t('imageUpload.description')}
          </p>
        </div>

        {/* ─── Drop zone ─── */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={handleClick}
          className={
            'flex flex-col items-center justify-center gap-4 ' +
            'w-full aspect-[4/3] ' +
            'rounded-2xl border-2 border-dashed ' +
            'select-none cursor-pointer ' +
            'transition-all duration-300 group ' +
            (isDragging
              ? 'border-indigo-500/60 bg-indigo-500/[0.06] scale-[1.01]'
              : 'border-gray-700/50 bg-gray-900/30 hover:border-indigo-500/30 hover:bg-indigo-500/[0.03]')
          }
        >
          {isLoading ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 size={32} className="animate-spin text-indigo-400" />
              <p className="text-sm text-gray-400">{t('imageUpload.loading')}</p>
            </div>
          ) : (
            <>
              <div
                className={
                  'w-14 h-14 rounded-2xl bg-gray-800/60 border border-gray-700/40 ' +
                  'flex items-center justify-center ' +
                  'group-hover:border-indigo-500/30 group-hover:bg-indigo-600/10 ' +
                  'transition-colors duration-300'
                }
              >
                <ImageUp
                  size={24}
                  className="text-gray-500 group-hover:text-indigo-400 transition-colors duration-300"
                />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-gray-400 group-hover:text-gray-300 transition-colors">
                  {isDragging ? t('imageUpload.dropHere') : t('imageUpload.uploadCta')}
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  {t('imageUpload.browseHint')}
                </p>
              </div>
            </>
          )}

          {error && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/20 max-w-xs">
              <p className="text-xs text-red-400">{error}</p>
            </div>
          )}
        </div>

        {/* ─── Feature hints ─── */}
        <div className="flex items-center gap-6 text-[11px] text-gray-600">
          <span className="flex items-center gap-1.5">
            <Sofa size={13} className="text-gray-600" />
            {t('imageUpload.featureFurniture')}
          </span>
          <span className="flex items-center gap-1.5">
            <LayoutGrid size={13} className="text-gray-600" />
            {t('imageUpload.featureGrid')}
          </span>
          <span className="flex items-center gap-1.5">
            <Box size={13} className="text-gray-600" />
            {t('imageUpload.featurePreview')}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Small overlay button shown when a floor plan is loaded */
export function RemoveFloorPlanButton() {
  const { clearFloorPlan } = useFloorPlan();

  return (
    <button
      onClick={clearFloorPlan}
      className={
        'absolute top-3 right-3 z-10 flex items-center gap-1.5 ' +
        'px-2.5 py-1.5 rounded-lg text-xs font-medium ' +
        'bg-gray-900/80 backdrop-blur-sm border border-gray-700/60 ' +
        'text-gray-400 hover:text-red-400 hover:border-red-500/40 ' +
        'transition-colors duration-150 cursor-pointer'
      }
    >
      <Trash2 size={12} />
      Remove
    </button>
  );
}
