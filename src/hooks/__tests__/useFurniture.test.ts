import { renderHook, act } from '@testing-library/react';
import { useFurniture } from '../useFurniture';
import { useFurnitureStore } from '../../stores/furnitureStore';
import { useEditorStore } from '../../stores/editorStore';
import type { FurnitureDefinition } from '../../types/furniture';

const testChair: FurnitureDefinition = {
  id: 'test-chair',
  name: 'Test Chair',
  category: 'seating' as const,
  dimensions: { width: 50, depth: 50, height: 80 },
  thumbnailPath: '/thumbnails/test.svg',
  modelPath: '/models/test.glb',
};

beforeEach(() => {
  useFurnitureStore.setState({ items: [] });
  useEditorStore.setState({ selectedFurnitureId: null });
});

describe('useFurniture', () => {
  describe('placeFurniture', () => {
    it('adds an item with generated instanceId, definitionId, x, y, rotation=0, scale=1', () => {
      const { result } = renderHook(() => useFurniture());

      act(() => {
        result.current.placeFurniture(testChair, 200, 300);
      });

      const items = result.current.items;
      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({
        definitionId: 'test-chair',
        x: 200,
        y: 300,
        rotation: 0,
        scale: 1,
      });
      expect(items[0].instanceId).toMatch(/^item-/);
    });

    it('auto-selects the placed item', () => {
      const { result } = renderHook(() => useFurniture());

      let instanceId: string;
      act(() => {
        instanceId = result.current.placeFurniture(testChair, 100, 100);
      });

      expect(result.current.selectedFurnitureId).toBe(instanceId!);
    });
  });

  describe('deleteFurniture', () => {
    it('removes the item from the store', () => {
      const { result } = renderHook(() => useFurniture());

      let instanceId: string;
      act(() => {
        instanceId = result.current.placeFurniture(testChair, 50, 50);
      });
      expect(result.current.items).toHaveLength(1);

      act(() => {
        result.current.deleteFurniture(instanceId!);
      });
      expect(result.current.items).toHaveLength(0);
    });

    it('deselects if the deleted item was selected', () => {
      const { result } = renderHook(() => useFurniture());

      let instanceId: string;
      act(() => {
        instanceId = result.current.placeFurniture(testChair, 50, 50);
      });
      expect(result.current.selectedFurnitureId).toBe(instanceId!);

      act(() => {
        result.current.deleteFurniture(instanceId!);
      });
      expect(result.current.selectedFurnitureId).toBeNull();
    });

    it('does NOT deselect if a different item was selected', () => {
      const { result } = renderHook(() => useFurniture());

      let id1: string;
      let id2: string;
      act(() => {
        id1 = result.current.placeFurniture(testChair, 10, 10);
        id2 = result.current.placeFurniture(testChair, 20, 20);
      });

      // select the second item
      act(() => {
        result.current.setSelectedFurniture(id2!);
      });
      expect(result.current.selectedFurnitureId).toBe(id2!);

      // delete the first item
      act(() => {
        result.current.deleteFurniture(id1!);
      });
      expect(result.current.selectedFurnitureId).toBe(id2!);
    });
  });

  describe('updateItem', () => {
    it('updates partial fields on an item', () => {
      const { result } = renderHook(() => useFurniture());

      let instanceId: string;
      act(() => {
        instanceId = result.current.placeFurniture(testChair, 0, 0);
      });

      act(() => {
        result.current.updateItem(instanceId!, { x: 999, rotation: 90 });
      });

      const updated = result.current.items.find((i) => i.instanceId === instanceId!);
      expect(updated).toMatchObject({ x: 999, rotation: 90, y: 0, scale: 1 });
    });
  });

  describe('clearAll', () => {
    it('empties all items', () => {
      const { result } = renderHook(() => useFurniture());

      act(() => {
        result.current.placeFurniture(testChair, 1, 1);
        result.current.placeFurniture(testChair, 2, 2);
      });
      expect(result.current.items.length).toBeGreaterThanOrEqual(2);

      act(() => {
        result.current.clearAll();
      });
      expect(result.current.items).toHaveLength(0);
    });
  });
});
