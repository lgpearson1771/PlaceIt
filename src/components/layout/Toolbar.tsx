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
} from 'lucide-react';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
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
  const { gridVisible, toggleGrid, floorPlanImage, isCleanedVersion, revertFloorPlan } = useEditorStore();
  const { isLoading } = useUIStore();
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
      <Tooltip content={sidebarOpen ? 'Hide catalog' : 'Show catalog'}>
        <Button
          variant="ghost"
          size="md"
          icon={<LayoutPanelLeft size={16} />}
          onClick={onToggleSidebar}
          className={sidebarOpen ? 'text-indigo-400 bg-indigo-500/10' : ''}
        />
      </Tooltip>

      <Sep />

      {/* ─── Import group ─── */}
      <div className="flex items-center gap-0.5">
        <Tooltip content="Upload floor plan image">
          <Button
            variant="ghost"
            size="md"
            icon={<ImageUp size={16} />}
            onClick={onUpload}
            disabled={isLoading}
          />
        </Tooltip>

        <Tooltip content="Paste image URL">
          <Button
            variant="ghost"
            size="md"
            icon={<Link size={16} />}
            onClick={onPasteUrl}
            disabled={isLoading}
          />
        </Tooltip>
      </div>

      <Sep />

      {/* ─── Editor tools ─── */}
      <div className="flex items-center gap-0.5">
        <Tooltip content="Toggle grid">
          <Button
            variant="ghost"
            size="md"
            icon={<Grid3x3 size={16} />}
            onClick={toggleGrid}
            className={gridVisible ? 'text-indigo-400 bg-indigo-500/10' : ''}
          />
        </Tooltip>

        {/* ─── Clean / Revert floor plan ─── */}
        {floorPlanImage && !isCleanedVersion && (
          <Tooltip content="Remove furniture from floor plan">
            <Button
              variant="ghost"
              size="md"
              icon={<Sparkles size={16} />}
              onClick={onClean}
              className="text-gray-400 hover:text-indigo-400"
            />
          </Tooltip>
        )}
        {isCleanedVersion && (
          <Tooltip content="Revert to original floor plan">
            <Button
              variant="ghost"
              size="md"
              icon={<RotateCcw size={16} />}
              onClick={revertFloorPlan}
              className="text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 hover:text-amber-300"
            />
          </Tooltip>
        )}

        <Tooltip content="Undo (Ctrl+Z)">
          <Button
            variant="ghost"
            size="md"
            icon={<Undo2 size={16} />}
            onClick={() => undo()}
            disabled={pastStates.length === 0}
          />
        </Tooltip>

        <Tooltip content="Redo (Ctrl+Y)">
          <Button
            variant="ghost"
            size="md"
            icon={<Redo2 size={16} />}
            onClick={() => redo()}
            disabled={futureStates.length === 0}
          />
        </Tooltip>
      </div>

      {/* ─── Spacer ─── */}
      <div className="flex-1" />

      {/* ─── Export ─── */}
      <Tooltip content="Export layout">
        <Button
          variant="primary"
          size="sm"
          icon={<Download size={14} />}
          onClick={onExport}
        >
          Export
        </Button>
      </Tooltip>
    </header>
  );
}
