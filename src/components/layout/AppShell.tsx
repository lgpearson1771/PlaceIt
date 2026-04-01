import { useCallback, useRef, useState, type ChangeEvent } from 'react';
import {
  Box,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Toolbar } from './Toolbar';
import { PanelResizer } from './PanelResizer';
import { useUIStore } from '../../stores/uiStore';
import { useFloorPlan } from '../../hooks/useFloorPlan';
import { FurnitureSidebar } from '../furniture/FurnitureSidebar';
import { Preview3D } from '../preview/Preview3D';
import { ImageUpload } from '../import/ImageUpload';
import { UrlExtractor } from '../import/UrlExtractor';
import { FloorPlanEditor } from '../editor/FloorPlanEditor';
import { ExportModal } from '../import/ExportModal';
import { CleanFloorPlanModal } from '../import/CleanFloorPlanModal';
import { AutoRestoreBanner } from './AutoRestoreBanner';
import { ShortcutHelpModal } from '../ui/ShortcutHelpModal';

/* ═══════════════════════════════════════════════════════
   AppShell — the full-viewport layout for PlaceIt
   ═══════════════════════════════════════════════════════ */

export function AppShell() {
  const { t } = useTranslation();
  /* ─── UI state from store ─── */
  const { previewHeight, setPreviewHeight, setShowUrlModal, setShowExportModal } = useUIStore();

  /* ─── local state ─── */
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(true);
  const [showCleanModal, setShowCleanModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { floorPlanImage, uploadFloorPlan } = useFloorPlan();

  /* ─── handlers ─── */
  const handleUpload = useCallback(() => fileInputRef.current?.click(), []);
  const handleFileChange = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) await uploadFloorPlan(file);
      e.target.value = '';
    },
    [uploadFloorPlan],
  );
  const handlePasteUrl = useCallback(() => setShowUrlModal(true), [setShowUrlModal]);
  const handleExport = useCallback(() => setShowExportModal(true), [setShowExportModal]);
  const handleClean = useCallback(() => setShowCleanModal(true), []);
  const toggleSidebar = useCallback(() => setSidebarOpen((v) => !v), []);
  const togglePreview = useCallback(() => setPreviewOpen((v) => !v), []);

  /* ─── computed sizes ─── */
  const sidebarWidth = sidebarOpen ? 280 : 0;
  const bottomHeight = previewOpen ? previewHeight : 0;

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-950 text-gray-100 overflow-hidden">
      {/* Skip-to-content link for keyboard users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-indigo-600 focus:text-white focus:rounded-lg focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>

      {/* hidden file input for toolbar upload button */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/bmp,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* ─── Auto-Restore Banner ─── */}
      <AutoRestoreBanner />

      {/* ─── URL Extractor Modal ─── */}
      <UrlExtractor />

      {/* ─── Export Modal ─── */}
      <ExportModal />

      {/* ─── Clean Floor Plan Modal ─── */}
      <CleanFloorPlanModal open={showCleanModal} onClose={() => setShowCleanModal(false)} />

      {/* ─── Shortcut Help Modal ─── */}
      <ShortcutHelpModal />

      {/* ─── Top Toolbar ─── */}
      <Toolbar
        onUpload={handleUpload}
        onPasteUrl={handlePasteUrl}
        onExport={handleExport}
        onClean={handleClean}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={toggleSidebar}
      />

      {/* ─── Main body: sidebar + center + bottom ─── */}
      <div className="flex-1 flex overflow-hidden">

        {/* ─── Left Sidebar ─── */}
        <aside
          className={
            'shrink-0 flex flex-col bg-gray-900/60 border-r border-gray-800/60 ' +
            'transition-all duration-250 ease-out overflow-hidden'
          }
          style={{ width: sidebarWidth, opacity: sidebarOpen ? 1 : 0 }}
        >
          <FurnitureSidebar />
        </aside>

        {/* ─── Center + Bottom stack ─── */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* ─── Center Canvas Area ─── */}
          <div id="main-content" className="flex-1 relative min-h-0">
            {floorPlanImage ? (
              <FloorPlanEditor />
            ) : (
              <ImageUpload />
            )}

            {/* subtle dot-grid background */}
            <div
              className="absolute inset-0 pointer-events-none opacity-[0.03]"
              style={{
                backgroundImage: 'radial-gradient(circle, #fff 0.8px, transparent 0.8px)',
                backgroundSize: '24px 24px',
              }}
            />
          </div>

          {/* ─── Resizer handle ─── */}
          {previewOpen && (
            <PanelResizer
              value={previewHeight}
              onChange={setPreviewHeight}
              direction="vertical"
              min={140}
              max={500}
            />
          )}

          {/* ─── Bottom Preview Panel ─── */}
          <div
            className={
              'shrink-0 bg-gray-900/60 border-t border-gray-800/60 overflow-hidden ' +
              'transition-all duration-250 ease-out'
            }
            style={{ height: bottomHeight, minHeight: previewOpen ? 140 : 0 }}
          >
            {/* panel header */}
            <div className="h-9 flex items-center justify-between px-3 border-b border-gray-800/40">
              <div className="flex items-center gap-2 text-xs font-medium text-gray-400">
                <Box size={14} className="text-indigo-400" />
                {t('preview.title')}
              </div>
              <button
                onClick={togglePreview}
                title={previewOpen ? t('preview.collapse') : t('preview.expand')}
                className="p-1 rounded hover:bg-white/[0.06] text-gray-500 hover:text-gray-300 transition-colors cursor-pointer"
              >
                {previewOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
              </button>
            </div>

            {/* 3D preview canvas */}
            <div className="h-[calc(100%-36px)]">
              <Preview3D />
            </div>
          </div>

          {/* collapsed preview toggle */}
          {!previewOpen && (
            <button
              onClick={togglePreview}
              className={
                'h-7 flex items-center justify-center gap-1.5 ' +
                'text-[11px] text-gray-500 hover:text-gray-300 ' +
                'bg-gray-900/40 border-t border-gray-800/40 ' +
                'hover:bg-gray-800/40 transition-colors cursor-pointer'
              }
            >
              <Box size={12} />
              {t('preview.show')}
              <ChevronUp size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

