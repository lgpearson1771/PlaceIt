import { useAutoRestore } from '../../hooks/useAutoRestore';

export function AutoRestoreBanner() {
  const { visible, restore, dismiss } = useAutoRestore();

  if (!visible) return null;

  return (
    <div
      className={
        'fixed top-3 left-1/2 -translate-x-1/2 z-50 ' +
        'flex items-center gap-3 px-4 py-2.5 rounded-lg ' +
        'bg-indigo-900/90 border border-indigo-500/30 ' +
        'shadow-lg shadow-black/40 backdrop-blur-sm ' +
        'animate-slide-down'
      }
    >
      <span className="text-sm text-gray-200">Previous session found</span>

      <button
        onClick={restore}
        className={
          'px-3 py-1 text-xs font-medium rounded-md ' +
          'bg-indigo-600 text-white hover:bg-indigo-500 ' +
          'transition-colors cursor-pointer'
        }
      >
        Restore
      </button>

      <button
        onClick={dismiss}
        className={
          'px-3 py-1 text-xs font-medium rounded-md ' +
          'text-gray-400 hover:text-gray-200 hover:bg-white/[0.06] ' +
          'transition-colors cursor-pointer'
        }
      >
        Dismiss
      </button>
    </div>
  );
}
