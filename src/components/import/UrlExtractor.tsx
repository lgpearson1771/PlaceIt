import { useState, useCallback } from 'react';
import { Link, Loader2, AlertCircle, ImageIcon } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { useUIStore } from '../../stores/uiStore';
import { useEditorStore } from '../../stores/editorStore';
import { extractImagesFromUrl, fetchImageAsDataUrl } from '../../services/urlScraper';
import { getImageDimensions } from '../../utils/imageProcessing';
import type { ExtractedImage } from '../../types/floorplan';

export function UrlExtractor() {
  const { showUrlModal, setShowUrlModal, setLoading } = useUIStore();
  const { setFloorPlan } = useEditorStore();

  const [url, setUrl] = useState('');
  const [images, setImages] = useState<ExtractedImage[]>([]);
  const [pageTitle, setPageTitle] = useState<string>();
  const [error, setError] = useState<string>();
  const [extracting, setExtracting] = useState(false);
  const [loadingImageUrl, setLoadingImageUrl] = useState<string | null>(null);

  const reset = useCallback(() => {
    setUrl('');
    setImages([]);
    setPageTitle(undefined);
    setError(undefined);
    setExtracting(false);
    setLoadingImageUrl(null);
  }, []);

  const handleClose = useCallback(() => {
    setShowUrlModal(false);
    reset();
  }, [setShowUrlModal, reset]);

  const handleExtract = useCallback(async () => {
    const trimmed = url.trim();
    if (!trimmed) return;

    setError(undefined);
    setImages([]);
    setPageTitle(undefined);
    setExtracting(true);

    try {
      const result = await extractImagesFromUrl(trimmed);
      setImages(result.images);
      setPageTitle(result.title);
      if (result.error) setError(result.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction failed');
    } finally {
      setExtracting(false);
    }
  }, [url]);

  const handleSelectImage = useCallback(
    async (image: ExtractedImage) => {
      setLoadingImageUrl(image.url);
      setLoading(true, 'Loading floor plan…');

      try {
        const dataUrl = await fetchImageAsDataUrl(image.url);
        const dims = await getImageDimensions(dataUrl);
        setFloorPlan(dataUrl, dims.width, dims.height);
        handleClose();
      } catch (err) {
        setError(
          `Failed to load image: ${err instanceof Error ? err.message : String(err)}`
        );
      } finally {
        setLoadingImageUrl(null);
        setLoading(false);
      }
    },
    [setFloorPlan, setLoading, handleClose]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !extracting) handleExtract();
    },
    [extracting, handleExtract]
  );

  return (
    <Modal
      open={showUrlModal}
      onClose={handleClose}
      title="Import from URL"
      width="max-w-2xl"
    >
      {/* URL input */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Paste an apartment listing URL…"
            className={
              'w-full h-10 pl-9 pr-3 rounded-lg text-sm bg-gray-800/70 ' +
              'border border-gray-700/50 text-gray-200 placeholder:text-gray-500 ' +
              'focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 ' +
              'transition-colors duration-150'
            }
            autoFocus
          />
        </div>
        <button
          onClick={handleExtract}
          disabled={extracting || !url.trim()}
          className={
            'h-10 px-4 rounded-lg text-sm font-medium transition-colors duration-150 ' +
            'bg-indigo-600 hover:bg-indigo-500 text-white ' +
            'disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer'
          }
        >
          {extracting ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            'Extract'
          )}
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="mt-3 flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
          <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm text-red-300">{error}</p>
          </div>
          <button
            onClick={() => {
              setError(undefined);
              setImages([]);
              setUrl('');
            }}
            className={
              'shrink-0 px-2.5 py-1 rounded-md text-xs font-medium ' +
              'bg-red-500/15 text-red-300 hover:bg-red-500/25 ' +
              'transition-colors duration-150 cursor-pointer'
            }
          >
            Try Again
          </button>
        </div>
      )}

      {/* Loading state */}
      {extracting && (
        <div className="mt-6 flex flex-col items-center gap-3 text-gray-400 py-8">
          <Loader2 size={28} className="animate-spin text-indigo-400" />
          <p className="text-sm">Extracting images…</p>
        </div>
      )}

      {/* Page title */}
      {pageTitle && !extracting && images.length > 0 && (
        <p className="mt-3 text-xs text-gray-500 truncate">
          Found {images.length} image{images.length !== 1 ? 's' : ''} on:{' '}
          <span className="text-gray-400">{pageTitle}</span>
        </p>
      )}

      {/* Image grid */}
      {!extracting && images.length > 0 && (
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-80 overflow-y-auto pr-1 scrollbar-thin">
          {images.map((img) => (
            <button
              key={img.url}
              onClick={() => handleSelectImage(img)}
              disabled={loadingImageUrl !== null}
              className={
                'group relative flex flex-col rounded-lg overflow-hidden ' +
                'bg-gray-800/50 border border-gray-700/40 ' +
                'hover:border-indigo-500/40 hover:bg-gray-800/80 ' +
                'transition-all duration-150 cursor-pointer ' +
                'disabled:opacity-50 disabled:cursor-not-allowed'
              }
            >
              {/* Thumbnail */}
              <div className="aspect-[4/3] w-full bg-gray-800 flex items-center justify-center overflow-hidden">
                <img
                  src={img.url}
                  alt={img.alt ?? 'Extracted image'}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                    (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                  }}
                />
                <div className="hidden flex-col items-center gap-1 text-gray-600">
                  <ImageIcon size={24} />
                  <span className="text-[10px]">Preview unavailable</span>
                </div>
              </div>

              {/* Label / overlay */}
              <div className="p-2 text-left">
                <p className="text-[11px] text-gray-400 truncate">
                  {img.alt || new URL(img.url).pathname.split('/').pop() || 'Image'}
                </p>
                {img.width && img.height && (
                  <p className="text-[10px] text-gray-600">
                    {img.width}×{img.height}
                  </p>
                )}
              </div>

              {/* "Use This" overlay on hover */}
              <div
                className={
                  'absolute inset-0 flex items-center justify-center ' +
                  'bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-150'
                }
              >
                {loadingImageUrl === img.url ? (
                  <Loader2 size={20} className="animate-spin text-white" />
                ) : (
                  <span className="px-3 py-1.5 rounded-md bg-indigo-600 text-white text-xs font-medium">
                    Use This
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Empty state after extraction */}
      {!extracting && images.length === 0 && !error && url.trim() && (
        <div className="mt-6 flex flex-col items-center gap-2 text-gray-500 py-6">
          <ImageIcon size={28} strokeWidth={1.5} />
          <p className="text-sm">Enter a URL and click Extract to find images</p>
        </div>
      )}
    </Modal>
  );
}
