import {
  ImageUp,
  Link,
  Download,
  Grid3x3,
  Undo2,
  Redo2,
  LayoutPanelLeft,
  Sparkles,
  RotateCcw,
  HelpCircle,
  Ruler,
  Maximize2,
} from 'lucide-react';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { Tooltip } from '../ui/Tooltip';
import { useEditorStore } from '../../stores/editorStore';
import { useUIStore } from '../../stores/uiStore';
import { useFurnitureStore } from '../../stores/furnitureStore';

/* ─── tiny vertical divider ─── */
function Sep() {
  return <div className="h-5 w-px bg-gray-700/60 mx-1" />;
}

interface ToolbarProps {
  onUpload: () => void;
  onPasteUrl: () => void;
  onExport: () => void;
  onClean: () => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export function Toolbar({
  onUpload,
  onPasteUrl,
  onExport,
  onClean,
  sidebarOpen,
  onToggleSidebar,
}: ToolbarProps) {
  const { t } = useTranslation();
  const { gridVisible, toggleGrid, floorPlanImage, isCleanedVersion, revertFloorPlan } = useEditorStore();
  const { isLoading, setShowShortcutModal, lastSavedAt, rulersVisible, toggleRulers, activeTool, setActiveTool } = useUIStore();
  const { undo, redo, pastStates, futureStates } = useStore(
    useFurnitureStore.temporal,
    useShallow((state) => ({
      undo: state.undo,
      redo: state.redo,
      pastStates: state.pastStates,
      futureStates: state.futureStates,
    })),
  );

  return (
    <header
      className={
        'h-14 shrink-0 flex items-center gap-1 px-3 ' +
        'bg-gray-900/80 backdrop-blur-md border-b border-gray-800/70 ' +
        'select-none z-30'
      }
    >
      {/* ─── Brand ─── */}
      <div className="flex items-center gap-2.5 mr-3">
        {/* Geometric logo mark */}
        <div className="relative w-7 h-7 flex items-center justify-center">
          <div className="absolute inset-0 rounded-lg bg-indigo-600 rotate-6" />
          <span className="relative text-[11px] font-black text-white tracking-tighter leading-none">
            PI
          </span>
        </div>
        <span className="text-[15px] font-bold tracking-tight text-gray-100">
          Place<span className="text-indigo-400">It</span>
        </span>
      </div>

      <Sep />

      {/* ─── Sidebar toggle ─── */}
      <Tooltip content={sidebarOpen ? t('toolbar.hideCatalog') : t('toolbar.showCatalog')}>
        <Button
          variant="ghost"
          size="md"
          icon={<LayoutPanelLeft size={16} />}
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? t('toolbar.hideCatalog') : t('toolbar.showCatalog')}
          className={sidebarOpen ? 'text-indigo-400 bg-indigo-500/10' : ''}
        />
      </Tooltip>

      <Sep />

      {/* ─── Import group ─── */}
      <div className="flex items-center gap-0.5">
        <Tooltip content={t('toolbar.upload')}>
          <Button
            variant="ghost"
            size="md"
            icon={<ImageUp size={16} />}
            onClick={onUpload}
            aria-label={t('toolbar.upload')}
            disabled={isLoading}
          />
        </Tooltip>

        <Tooltip content={t('toolbar.pasteUrl')}>
          <Button
            variant="ghost"
            size="md"
            icon={<Link size={16} />}
            onClick={onPasteUrl}
            aria-label={t('toolbar.pasteUrl')}
            disabled={isLoading}
          />
        </Tooltip>
      </div>

      <Sep />

      {/* ─── Editor tools ─── */}
      <div className="flex items-center gap-0.5">
        <Tooltip content={t('toolbar.toggleGrid')}>
          <Button
            variant="ghost"
            size="md"
            icon={<Grid3x3 size={16} />}
            onClick={toggleGrid}
            aria-label={t('toolbar.toggleGrid')}
            className={gridVisible ? 'text-indigo-400 bg-indigo-500/10' : ''}
          />
        </Tooltip>

        <Tooltip content={t('toolbar.toggleRulers')}>
          <Button
            variant="ghost"
            size="md"
            icon={<Ruler size={16} />}
            onClick={toggleRulers}
            aria-label={t('toolbar.toggleRulers')}
            className={rulersVisible ? 'text-indigo-400 bg-indigo-500/10' : ''}
          />
        </Tooltip>

        <Tooltip content={t('toolbar.measureDistance')}>
          <Button
            variant="ghost"
            size="md"
            icon={<Maximize2 size={16} />}
            onClick={() => setActiveTool(activeTool === 'measure' ? 'select' : 'measure')}
            aria-label={t('toolbar.measureDistance')}
            className={activeTool === 'measure' ? 'text-amber-400 bg-amber-500/10' : ''}
          />
        </Tooltip>

        {/* ─── Clean / Revert floor plan ─── */}
        {floorPlanImage && !isCleanedVersion && (
          <Tooltip content={t('toolbar.cleanFloorPlan')}>
            <Button
              variant="ghost"
              size="md"
              icon={<Sparkles size={16} />}
              onClick={onClean}
              aria-label={t('toolbar.cleanFloorPlan')}
              className="text-gray-400 hover:text-indigo-400"
            />
          </Tooltip>
        )}
        {isCleanedVersion && (
          <Tooltip content={t('toolbar.revertFloorPlan')}>
            <Button
              variant="ghost"
              size="md"
              icon={<RotateCcw size={16} />}
              onClick={revertFloorPlan}
              aria-label={t('toolbar.revertFloorPlan')}
              className="text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 hover:text-amber-300"
            />
          </Tooltip>
        )}

        <Tooltip content={t('toolbar.undo')}>
          <Button
            variant="ghost"
            size="md"
            icon={<Undo2 size={16} />}
            onClick={() => undo()}
            aria-label={t('toolbar.undo')}
            disabled={pastStates.length === 0}
          />
        </Tooltip>

        <Tooltip content={t('toolbar.redo')}>
          <Button
            variant="ghost"
            size="md"
            icon={<Redo2 size={16} />}
            onClick={() => redo()}
            aria-label={t('toolbar.redo')}
            disabled={futureStates.length === 0}
          />
        </Tooltip>
      </div>

      {/* ─── Spacer ─── */}
      <div className="flex-1" />

      {/* ─── Saved indicator ─── */}
      <SavedIndicator lastSavedAt={lastSavedAt} />

      {/* ─── Help ─── */}
      <Tooltip content={t('toolbar.shortcuts')}>
        <Button
          variant="ghost"
          size="sm"
          icon={<HelpCircle size={14} />}
          onClick={() => setShowShortcutModal(true)}
          aria-label={t('toolbar.shortcuts')}
        />
      </Tooltip>

      {/* ─── Export ─── */}
      <Tooltip content={t('toolbar.exportLayout')}>
        <Button
          variant="primary"
          size="sm"
          icon={<Download size={14} />}
          onClick={onExport}
          aria-label={t('toolbar.exportLayout')}
        >
          {t('toolbar.export')}
        </Button>
      </Tooltip>
    </header>
  );
}

/* ─── Saved indicator — shows briefly after auto-save ─── */
function SavedIndicator({ lastSavedAt }: { lastSavedAt: number | null }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!lastSavedAt) return;
    const age = Date.now() - lastSavedAt;
    if (age > 3000) return;

    setShow(true);
    const timer = setTimeout(() => setShow(false), 2000);
    return () => clearTimeout(timer);
  }, [lastSavedAt]);

  if (!show) return null;

  return (
    <span className="text-[11px] text-gray-500 mr-2 animate-pulse">
      Saved ✓
    </span>
  );
}
