import { renderHook, act } from '@testing-library/react';
import { useKeyboard } from '../useKeyboard';
import { useFurnitureStore } from '../../stores/furnitureStore';
import { useEditorStore } from '../../stores/editorStore';
import { useUIStore } from '../../stores/uiStore';

function setupWithSelectedItem() {
  const item = {
    instanceId: 'test-1',
    definitionId: 'sofa-3seat',
    x: 100,
    y: 100,
    rotation: 0,
    scale: 1,
  };
  useFurnitureStore.setState({ items: [item] });
  useEditorStore.setState({ selectedFurnitureId: 'test-1' });
  return item;
}

function fireKey(key: string, opts: KeyboardEventInit = {}) {
  act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...opts }));
  });
}

beforeEach(() => {
  useFurnitureStore.setState({ items: [] });
  useFurnitureStore.temporal.getState().clear();
  useEditorStore.setState({ selectedFurnitureId: null, clipboard: null });
  useUIStore.setState({ showShortcutModal: false });
  // Ensure activeElement is body (default in jsdom)
  if (document.activeElement && document.activeElement !== document.body) {
    (document.activeElement as HTMLElement).blur?.();
  }
});

describe('useKeyboard', () => {
  describe('with a selected item', () => {
    it('Delete key removes selected furniture and clears selection', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      fireKey('Delete');

      expect(useFurnitureStore.getState().items).toHaveLength(0);
      expect(useEditorStore.getState().selectedFurnitureId).toBeNull();
    });

    it('Backspace key removes selected furniture', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      fireKey('Backspace');

      expect(useFurnitureStore.getState().items).toHaveLength(0);
      expect(useEditorStore.getState().selectedFurnitureId).toBeNull();
    });

    it('Escape key clears selection but does not remove item', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      fireKey('Escape');

      expect(useEditorStore.getState().selectedFurnitureId).toBeNull();
      expect(useFurnitureStore.getState().items).toHaveLength(1);
    });

    it('R key rotates selected furniture by 45 degrees', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      fireKey('r');

      const item = useFurnitureStore.getState().items[0];
      expect(item.rotation).toBe(45);
    });

    it('ArrowUp nudges y by -5', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      fireKey('ArrowUp');

      expect(useFurnitureStore.getState().items[0].y).toBe(95);
    });

    it('ArrowDown nudges y by +5', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      fireKey('ArrowDown');

      expect(useFurnitureStore.getState().items[0].y).toBe(105);
    });

    it('ArrowLeft nudges x by -5', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      fireKey('ArrowLeft');

      expect(useFurnitureStore.getState().items[0].x).toBe(95);
    });

    it('ArrowRight nudges x by +5', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      fireKey('ArrowRight');

      expect(useFurnitureStore.getState().items[0].x).toBe(105);
    });
  });

  describe('undo / redo keyboard shortcuts', () => {
    it('Ctrl+Z dispatches undo', () => {
      // Add an item via the store action so temporal tracks it
      useFurnitureStore.getState().addItem({
        instanceId: 'kb-1', definitionId: 'd', x: 0, y: 0, rotation: 0, scale: 1,
      });
      expect(useFurnitureStore.getState().items).toHaveLength(1);

      renderHook(() => useKeyboard());
      fireKey('z', { ctrlKey: true });

      expect(useFurnitureStore.getState().items).toHaveLength(0);
    });

    it('Ctrl+Y dispatches redo', () => {
      useFurnitureStore.getState().addItem({
        instanceId: 'kb-2', definitionId: 'd', x: 0, y: 0, rotation: 0, scale: 1,
      });
      useFurnitureStore.temporal.getState().undo();
      expect(useFurnitureStore.getState().items).toHaveLength(0);

      renderHook(() => useKeyboard());
      fireKey('y', { ctrlKey: true });

      expect(useFurnitureStore.getState().items).toHaveLength(1);
    });

    it('Ctrl+Shift+Z dispatches redo', () => {
      useFurnitureStore.getState().addItem({
        instanceId: 'kb-3', definitionId: 'd', x: 0, y: 0, rotation: 0, scale: 1,
      });
      useFurnitureStore.temporal.getState().undo();
      expect(useFurnitureStore.getState().items).toHaveLength(0);

      renderHook(() => useKeyboard());
      fireKey('z', { ctrlKey: true, shiftKey: true });

      expect(useFurnitureStore.getState().items).toHaveLength(1);
    });
  });

  describe('copy / paste / duplicate', () => {
    it('Ctrl+C copies selected furniture to clipboard', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      fireKey('c', { ctrlKey: true });

      const cb = useEditorStore.getState().clipboard;
      expect(cb).not.toBeNull();
      expect(cb!.instanceId).toBe('test-1');
      expect(cb!.definitionId).toBe('sofa-3seat');
    });

    it('Ctrl+C with no selection does nothing', () => {
      useFurnitureStore.setState({
        items: [{ instanceId: 'test-1', definitionId: 'sofa-3seat', x: 100, y: 100, rotation: 0, scale: 1 }],
      });
      useEditorStore.setState({ selectedFurnitureId: null });
      renderHook(() => useKeyboard());

      fireKey('c', { ctrlKey: true });

      expect(useEditorStore.getState().clipboard).toBeNull();
    });

    it('Ctrl+V pastes from clipboard with offset and new id', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      // Copy first
      fireKey('c', { ctrlKey: true });
      // Paste
      fireKey('v', { ctrlKey: true });

      const items = useFurnitureStore.getState().items;
      expect(items).toHaveLength(2);
      const pasted = items[1];
      expect(pasted.instanceId).not.toBe('test-1');
      expect(pasted.x).toBe(120);
      expect(pasted.y).toBe(120);
      expect(pasted.definitionId).toBe('sofa-3seat');
      // New item should be selected
      expect(useEditorStore.getState().selectedFurnitureId).toBe(pasted.instanceId);
    });

    it('Ctrl+V with empty clipboard does nothing', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      // Paste without copy
      fireKey('v', { ctrlKey: true });

      expect(useFurnitureStore.getState().items).toHaveLength(1);
    });

    it('multi-paste: Ctrl+V twice creates two new items', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      fireKey('c', { ctrlKey: true });
      fireKey('v', { ctrlKey: true });
      fireKey('v', { ctrlKey: true });

      const items = useFurnitureStore.getState().items;
      expect(items).toHaveLength(3);
      // All three should have unique instance IDs
      const ids = items.map((i) => i.instanceId);
      expect(new Set(ids).size).toBe(3);
    });

    it('Ctrl+D duplicates selected furniture in one step', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      fireKey('d', { ctrlKey: true });

      const items = useFurnitureStore.getState().items;
      expect(items).toHaveLength(2);
      const dup = items[1];
      expect(dup.instanceId).not.toBe('test-1');
      expect(dup.x).toBe(120);
      expect(dup.y).toBe(120);
      expect(dup.definitionId).toBe('sofa-3seat');
      // Duplicate also sets clipboard
      expect(useEditorStore.getState().clipboard).not.toBeNull();
      // New item should be selected
      expect(useEditorStore.getState().selectedFurnitureId).toBe(dup.instanceId);
    });

    it('Ctrl+D with no selection does nothing', () => {
      useFurnitureStore.setState({
        items: [{ instanceId: 'test-1', definitionId: 'sofa-3seat', x: 100, y: 100, rotation: 0, scale: 1 }],
      });
      useEditorStore.setState({ selectedFurnitureId: null });
      renderHook(() => useKeyboard());

      fireKey('d', { ctrlKey: true });

      expect(useFurnitureStore.getState().items).toHaveLength(1);
    });

    it('Cmd+C works (metaKey) for Mac support', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      fireKey('c', { metaKey: true });

      expect(useEditorStore.getState().clipboard).not.toBeNull();
    });
  });

  describe('with no item selected', () => {
    it('action keys do nothing when no item is selected', () => {
      const item = {
        instanceId: 'test-1',
        definitionId: 'sofa-3seat',
        x: 100,
        y: 100,
        rotation: 0,
        scale: 1,
      };
      useFurnitureStore.setState({ items: [item] });
      useEditorStore.setState({ selectedFurnitureId: null });
      renderHook(() => useKeyboard());

      fireKey('Delete');
      fireKey('r');
      fireKey('ArrowUp');

      const items = useFurnitureStore.getState().items;
      expect(items).toHaveLength(1);
      expect(items[0].x).toBe(100);
      expect(items[0].y).toBe(100);
      expect(items[0].rotation).toBe(0);
    });

    it('Escape still works with no selection (no-op, no error)', () => {
      renderHook(() => useKeyboard());

      expect(() => fireKey('Escape')).not.toThrow();
      expect(useEditorStore.getState().selectedFurnitureId).toBeNull();
    });

    it('pressing ? toggles showShortcutModal in uiStore', () => {
      renderHook(() => useKeyboard());

      expect(useUIStore.getState().showShortcutModal).toBe(false);

      fireKey('?', { shiftKey: true });
      expect(useUIStore.getState().showShortcutModal).toBe(true);

      fireKey('?', { shiftKey: true });
      expect(useUIStore.getState().showShortcutModal).toBe(false);
    });
  });

  describe('when an input element is focused', () => {
    it('keys do nothing when an input is focused', () => {
      setupWithSelectedItem();
      renderHook(() => useKeyboard());

      const input = document.createElement('input');
      document.body.appendChild(input);
      input.focus();

      fireKey('Delete');
      fireKey('r');
      fireKey('ArrowUp');

      expect(useFurnitureStore.getState().items).toHaveLength(1);
      expect(useFurnitureStore.getState().items[0].rotation).toBe(0);
      expect(useFurnitureStore.getState().items[0].y).toBe(100);

      document.body.removeChild(input);
    });
  });
});
