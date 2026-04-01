import { Modal } from './Modal';
import { useUIStore } from '../../stores/uiStore';
import { useTranslation } from 'react-i18next';
import { Keyboard } from 'lucide-react';

function KeyCombo({ keys }: { keys: string[] }) {
  return (
    <span className="flex items-center gap-1 flex-wrap">
      {keys.map((k, i) =>
        k === '+' ? (
          <span key={i} className="text-gray-500 text-xs">
            +
          </span>
        ) : (
          <kbd
            key={i}
            className="bg-gray-700 border border-gray-600 rounded px-2 py-0.5 text-xs font-mono text-gray-200"
          >
            {k}
          </kbd>
        ),
      )}
    </span>
  );
}

export function ShortcutHelpModal() {
  const { t } = useTranslation();
  const { showShortcutModal, setShowShortcutModal } = useUIStore();

  const shortcuts = [
    {
      category: t('shortcuts.general'),
      items: [
        { keys: ['?'], description: t('shortcuts.showShortcuts') },
        { keys: ['Esc'], description: t('shortcuts.deselectCancel') },
        { keys: ['Space', '+', 'Drag'], description: t('shortcuts.panCanvas') },
        { keys: ['Scroll'], description: t('shortcuts.zoomInOut') },
      ],
    },
    {
      category: t('shortcuts.editing'),
      items: [
        { keys: ['Delete'], description: t('shortcuts.removeSelected') },
        { keys: ['R'], description: t('shortcuts.rotate45') },
        { keys: ['↑', '↓', '←', '→'], description: t('shortcuts.nudgePosition') },
        { keys: ['Ctrl', '+', 'Z'], description: t('shortcuts.undo') },
        { keys: ['Ctrl', '+', 'Y'], description: t('shortcuts.redo') },
      ],
    },
    {
      category: t('shortcuts.clipboard'),
      items: [
        { keys: ['Ctrl', '+', 'C'], description: t('shortcuts.copySelected') },
        { keys: ['Ctrl', '+', 'V'], description: t('shortcuts.paste') },
        { keys: ['Ctrl', '+', 'D'], description: t('shortcuts.duplicate') },
      ],
    },
    {
      category: t('shortcuts.tools'),
      items: [
        { keys: ['M'], description: t('shortcuts.measureTool') },
        { keys: ['Shift'], description: t('shortcuts.disableSnapping') },
      ],
    },
  ];

  return (
    <Modal
      open={showShortcutModal}
      onClose={() => setShowShortcutModal(false)}
      title={t('shortcuts.title')}
      width="max-w-lg"
    >
      <div className="flex items-center gap-2 text-gray-400 text-sm mb-4">
        <Keyboard size={16} className="text-indigo-400" />
        <span>{t('shortcuts.subtitle')}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {shortcuts.map((group) => (
          <div key={group.category}>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              {group.category}
            </h3>
            <ul className="space-y-2">
              {group.items.map((s, i) => (
                <li key={i} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-300">{s.description}</span>
                  <KeyCombo keys={s.keys} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Modal>
  );
}
