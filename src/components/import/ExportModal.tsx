import { useCallback, useRef, useState } from 'react';
import { Image, FileJson, Upload, AlertCircle, FileCode2, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../ui/Modal';
import { useUIStore } from '../../stores/uiStore';
import { useEditorStore } from '../../stores/editorStore';
import { useFurnitureStore } from '../../stores/furnitureStore';
import { useExport } from '../../hooks/useExport';
import { importProjectFromJson, downloadBlob } from '../../utils/export';

type FeedbackKey = 'png' | 'svg' | 'pdf' | 'json' | 'import' | null;

export function ExportModal() {
  const { t } = useTranslation();
  const { showExportModal, setShowExportModal } = useUIStore();
  const stageRef = useEditorStore((s) => s.stageRef);
  const setFloorPlan = useEditorStore((s) => s.setFloorPlan);
  const { addItem, clearAll } = useFurnitureStore();
  const { exportAsJson, exportAsSvg, exportAsPdf } = useExport();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<FeedbackKey>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const showFeedback = useCallback((key: FeedbackKey) => {
    setFeedback(key);
    setTimeout(() => setFeedback(null), 1500);
  }, []);

  const close = useCallback(() => setShowExportModal(false), [setShowExportModal]);

  /* ─── Export as PNG ─── */
  const handleExportPng = useCallback(() => {
    const stage = stageRef?.current;
    if (!stage) return;

    const dataUrl = stage.toDataURL({ pixelRatio: 2 });
    // Convert data URL to blob for download
    const byteString = atob(dataUrl.split(',')[1]);
    const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([ab], { type: mimeString });
    downloadBlob(blob, `placeit-export-${Date.now()}.png`);
    showFeedback('png');
  }, [stageRef, showFeedback]);

  /* ─── Export as JSON ─── */
  const handleExportJson = useCallback(() => {
    exportAsJson();
    showFeedback('json');
  }, [exportAsJson, showFeedback]);

  /* ─── Export as SVG ─── */
  const handleExportSvg = useCallback(() => {
    exportAsSvg();
    showFeedback('svg');
  }, [exportAsSvg, showFeedback]);

  /* ─── Export as PDF ─── */
  const handleExportPdf = useCallback(() => {
    exportAsPdf();
    showFeedback('pdf');
  }, [exportAsPdf, showFeedback]);

  /* ─── Import JSON ─── */
  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setImportError(null);

      try {
        const project = await importProjectFromJson(file);
        // Restore floor plan
        if (project.floorPlanImage) {
          setFloorPlan(project.floorPlanImage, project.floorPlanWidth, project.floorPlanHeight);
        }
        // Restore furniture
        clearAll();
        for (const item of project.furniture) {
          addItem(item);
        }
        showFeedback('import');
        setTimeout(close, 800);
      } catch {
        setImportError(t('exportModal.importError'));
      }

      e.target.value = '';
    },
    [setFloorPlan, clearAll, addItem, showFeedback, close],
  );

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleFileChange}
      />

      <Modal open={showExportModal} onClose={close} title={t('exportModal.title')} width="max-w-md">
        <div className="flex flex-col gap-3">
          {/* ─── Import error ─── */}
          {importError && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 animate-[fade-in_200ms_ease-out]">
              <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
              <p className="text-sm text-red-300">{importError}</p>
            </div>
          )}

          {/* ─── PNG Card ─── */}
          <button
            onClick={handleExportPng}
            disabled={!stageRef?.current}
            className={
              'group flex items-start gap-4 p-4 rounded-lg text-left ' +
              'bg-gray-800 border border-gray-700/50 ' +
              'hover:bg-gray-750 hover:border-indigo-500/40 ' +
              'disabled:opacity-40 disabled:pointer-events-none ' +
              'transition-all duration-150 cursor-pointer'
            }
          >
            <div className="shrink-0 w-10 h-10 rounded-lg bg-indigo-600/20 flex items-center justify-center group-hover:bg-indigo-600/30 transition-colors">
              <Image size={20} className="text-indigo-400" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-gray-100">
                {t('exportModal.exportPng')}
                {feedback === 'png' && (
                  <span className="ml-2 text-xs text-emerald-400">{t('exportModal.downloaded')}</span>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                {t('exportModal.exportPngDesc')}
              </p>
            </div>
          </button>

          {/* ─── SVG Card ─── */}
          <button
            onClick={handleExportSvg}
            className={
              'group flex items-start gap-4 p-4 rounded-lg text-left ' +
              'bg-gray-800 border border-gray-700/50 ' +
              'hover:bg-gray-750 hover:border-indigo-500/40 ' +
              'transition-all duration-150 cursor-pointer'
            }
          >
            <div className="shrink-0 w-10 h-10 rounded-lg bg-cyan-600/20 flex items-center justify-center group-hover:bg-cyan-600/30 transition-colors">
              <FileCode2 size={20} className="text-cyan-400" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-gray-100">
                {t('exportModal.exportSvg')}
                {feedback === 'svg' && (
                  <span className="ml-2 text-xs text-emerald-400">{t('exportModal.downloaded')}</span>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                {t('exportModal.exportSvgDesc')}
              </p>
            </div>
          </button>

          {/* ─── PDF Card ─── */}
          <button
            onClick={handleExportPdf}
            className={
              'group flex items-start gap-4 p-4 rounded-lg text-left ' +
              'bg-gray-800 border border-gray-700/50 ' +
              'hover:bg-gray-750 hover:border-indigo-500/40 ' +
              'transition-all duration-150 cursor-pointer'
            }
          >
            <div className="shrink-0 w-10 h-10 rounded-lg bg-rose-600/20 flex items-center justify-center group-hover:bg-rose-600/30 transition-colors">
              <FileText size={20} className="text-rose-400" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-gray-100">
                {t('exportModal.exportPdf')}
                {feedback === 'pdf' && (
                  <span className="ml-2 text-xs text-emerald-400">{t('exportModal.downloaded')}</span>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                {t('exportModal.exportPdfDesc')}
              </p>
            </div>
          </button>

          {/* ─── JSON Card ─── */}
          <button
            onClick={handleExportJson}
            className={
              'group flex items-start gap-4 p-4 rounded-lg text-left ' +
              'bg-gray-800 border border-gray-700/50 ' +
              'hover:bg-gray-750 hover:border-indigo-500/40 ' +
              'transition-all duration-150 cursor-pointer'
            }
          >
            <div className="shrink-0 w-10 h-10 rounded-lg bg-amber-600/20 flex items-center justify-center group-hover:bg-amber-600/30 transition-colors">
              <FileJson size={20} className="text-amber-400" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-gray-100">
                {t('exportModal.exportJson')}
                {feedback === 'json' && (
                  <span className="ml-2 text-xs text-emerald-400">{t('exportModal.downloaded')}</span>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                {t('exportModal.exportJsonDesc')}
              </p>
            </div>
          </button>

          {/* ─── Import Card ─── */}
          <button
            onClick={handleImportClick}
            className={
              'group flex items-start gap-4 p-4 rounded-lg text-left ' +
              'bg-gray-800 border border-gray-700/50 ' +
              'hover:bg-gray-750 hover:border-indigo-500/40 ' +
              'transition-all duration-150 cursor-pointer'
            }
          >
            <div className="shrink-0 w-10 h-10 rounded-lg bg-emerald-600/20 flex items-center justify-center group-hover:bg-emerald-600/30 transition-colors">
              <Upload size={20} className="text-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-gray-100">
                {t('exportModal.importJson')}
                {feedback === 'import' && (
                  <span className="ml-2 text-xs text-emerald-400">{t('exportModal.restored')}</span>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                {t('exportModal.importJsonDesc')}
              </p>
            </div>
          </button>
        </div>
      </Modal>
    </>
  );
}
