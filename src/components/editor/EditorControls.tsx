import { ZoomIn, ZoomOut, Maximize, Grid3x3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useEditorStore } from '../../stores/editorStore';

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 5;
const ZOOM_STEP = 0.15;

export function EditorControls() {
  const { t } = useTranslation();
  const zoom = useEditorStore((s) => s.zoom);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setPan = useEditorStore((s) => s.setPan);
  const gridVisible = useEditorStore((s) => s.gridVisible);
  const toggleGrid = useEditorStore((s) => s.toggleGrid);

  const zoomIn = () => setZoom(Math.min(MAX_ZOOM, zoom + ZOOM_STEP));
  const zoomOut = () => setZoom(Math.max(MIN_ZOOM, zoom - ZOOM_STEP));

  const zoomToFit = () => {
    setZoom(1);
    setPan(0, 0);
  };

  const pct = `${Math.round(zoom * 100)}%`;

  return (
    <div className="absolute bottom-4 right-4 z-20 flex items-center gap-1 rounded-lg bg-gray-900/75 backdrop-blur-md border border-gray-700/50 px-1.5 py-1 shadow-lg select-none">
      <Btn title={t('editor.zoomOut')} onClick={zoomOut}>
        <ZoomOut size={15} />
      </Btn>

      <span className="min-w-[3rem] text-center text-xs font-medium text-gray-300">
        {pct}
      </span>

      <Btn title={t('editor.zoomIn')} onClick={zoomIn}>
        <ZoomIn size={15} />
      </Btn>

      <Divider />

      <Btn title={t('editor.zoomToFit')} onClick={zoomToFit}>
        <Maximize size={15} />
      </Btn>

      <Divider />

      <Btn
        title={t('editor.toggleGrid')}
        onClick={toggleGrid}
        active={gridVisible}
      >
        <Grid3x3 size={15} />
      </Btn>
    </div>
  );
}

/* ── tiny internal helpers ── */

function Btn({
  children,
  title,
  onClick,
  active,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={
        'flex items-center justify-center w-7 h-7 rounded-md transition-colors cursor-pointer ' +
        (active
          ? 'text-indigo-400 bg-indigo-500/15 hover:bg-indigo-500/25'
          : 'text-gray-400 hover:text-gray-100 hover:bg-white/10')
      }
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div className="h-4 w-px bg-gray-600/50 mx-0.5" />;
}
