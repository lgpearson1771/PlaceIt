import { useEffect } from 'react';
import { useEditorStore } from '../stores/editorStore';
import { useFurnitureStore } from '../stores/furnitureStore';
import { generateInstanceId } from '../utils/geometry';

const NUDGE_PX = 5;
const ROTATE_STEP = 45;
const PASTE_OFFSET = 20;

export function useKeyboard() {
  const { selectedFurnitureId, setSelectedFurniture, clipboard, setClipboard } = useEditorStore();
  const { items, removeItem, updateItem, addItem } = useFurnitureStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only act when no input/textarea is focused
      const tag = (document.activeElement as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const ctrl = e.ctrlKey || e.metaKey;

      // Undo: Ctrl+Z / Cmd+Z
      if (ctrl && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        useFurnitureStore.temporal.getState().undo();
        return;
      }

      // Redo: Ctrl+Y / Ctrl+Shift+Z / Cmd+Shift+Z
      if (ctrl && (e.key === 'y' || (e.key === 'z' && e.shiftKey) || (e.key === 'Z' && e.shiftKey))) {
        e.preventDefault();
        useFurnitureStore.temporal.getState().redo();
        return;
      }

      // Copy: Ctrl+C / Cmd+C
      if (ctrl && e.key === 'c') {
        if (!selectedFurnitureId) return;
        const selected = items.find((i) => i.instanceId === selectedFurnitureId);
        if (!selected) return;
        e.preventDefault();
        setClipboard(selected);
        return;
      }

      // Paste: Ctrl+V / Cmd+V
      if (ctrl && e.key === 'v') {
        const cb = useEditorStore.getState().clipboard;
        if (!cb) return;
        e.preventDefault();
        const newId = generateInstanceId();
        const newItem = {
          ...cb,
          instanceId: newId,
          x: cb.x + PASTE_OFFSET,
          y: cb.y + PASTE_OFFSET,
        };
        addItem(newItem);
        setSelectedFurniture(newId);
        return;
      }

      // Duplicate: Ctrl+D / Cmd+D
      if (ctrl && e.key === 'd') {
        if (!selectedFurnitureId) return;
        const selected = items.find((i) => i.instanceId === selectedFurnitureId);
        if (!selected) return;
        e.preventDefault();
        const newId = generateInstanceId();
        const newItem = {
          ...selected,
          instanceId: newId,
          x: selected.x + PASTE_OFFSET,
          y: selected.y + PASTE_OFFSET,
        };
        setClipboard(selected);
        addItem(newItem);
        setSelectedFurniture(newId);
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedFurnitureId && document.activeElement === document.body) {
          removeItem(selectedFurnitureId);
          setSelectedFurniture(null);
        }
      }

      if (e.key === 'Escape') {
        setSelectedFurniture(null);
      }

      if (!selectedFurnitureId) return;
      const selected = items.find((i) => i.instanceId === selectedFurnitureId);
      if (!selected) return;

      // R key — rotate by 45°
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        updateItem(selectedFurnitureId, {
          rotation: (selected.rotation + ROTATE_STEP) % 360,
        });
      }

      // Arrow keys — nudge position
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateItem(selectedFurnitureId, { y: selected.y - NUDGE_PX });
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateItem(selectedFurnitureId, { y: selected.y + NUDGE_PX });
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        updateItem(selectedFurnitureId, { x: selected.x - NUDGE_PX });
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        updateItem(selectedFurnitureId, { x: selected.x + NUDGE_PX });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedFurnitureId, items, removeItem, updateItem, addItem, setSelectedFurniture, clipboard, setClipboard]);
}
