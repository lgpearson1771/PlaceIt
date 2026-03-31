import type { PlacedFurniture } from '../../types/furniture';

vi.mock('../../services/huggingface', () => ({
  revokeModelUrl: vi.fn(),
}));

import { useFurnitureStore } from '../furnitureStore';
import { revokeModelUrl } from '../../services/huggingface';

const mockedRevoke = vi.mocked(revokeModelUrl);

function makeItem(overrides: Partial<PlacedFurniture> = {}): PlacedFurniture {
  return {
    instanceId: 'item-1',
    definitionId: 'def-1',
    x: 0,
    y: 0,
    rotation: 0,
    scale: 1,
    ...overrides,
  };
}

function temporal() {
  return useFurnitureStore.temporal.getState();
}

describe('furnitureStore', () => {
  beforeEach(() => {
    useFurnitureStore.setState({ items: [] });
    temporal().clear();
    mockedRevoke.mockClear();
  });

  describe('initial state', () => {
    it('has empty items array', () => {
      expect(useFurnitureStore.getState().items).toEqual([]);
    });
  });

  describe('addItem', () => {
    it('adds to empty list', () => {
      const item = makeItem();
      useFurnitureStore.getState().addItem(item);
      expect(useFurnitureStore.getState().items).toHaveLength(1);
      expect(useFurnitureStore.getState().items[0]).toEqual(item);
    });

    it('adds multiple items', () => {
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'a' }));
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'b' }));
      expect(useFurnitureStore.getState().items).toHaveLength(2);
    });
  });

  describe('removeItem', () => {
    it('removes by instanceId', () => {
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'a' }));
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'b' }));
      useFurnitureStore.getState().removeItem('a');
      const ids = useFurnitureStore.getState().items.map((i) => i.instanceId);
      expect(ids).toEqual(['b']);
    });

    it('calls revokeModelUrl when item has customModelUrl', () => {
      useFurnitureStore.getState().addItem(
        makeItem({ instanceId: 'a', customModelUrl: 'blob:model' })
      );
      useFurnitureStore.getState().removeItem('a');
      expect(mockedRevoke).toHaveBeenCalledWith('blob:model');
    });

    it('does NOT call revokeModelUrl for items without customModelUrl', () => {
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'a' }));
      useFurnitureStore.getState().removeItem('a');
      expect(mockedRevoke).not.toHaveBeenCalled();
    });

    it('is a no-op for nonexistent instanceId', () => {
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'a' }));
      useFurnitureStore.getState().removeItem('nonexistent');
      expect(useFurnitureStore.getState().items).toHaveLength(1);
    });
  });

  describe('updateItem', () => {
    it('updates partial fields', () => {
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'a', x: 0, y: 0 }));
      useFurnitureStore.getState().updateItem('a', { x: 50, y: 75 });
      const item = useFurnitureStore.getState().items[0];
      expect(item.x).toBe(50);
      expect(item.y).toBe(75);
    });

    it('leaves other fields unchanged', () => {
      useFurnitureStore.getState().addItem(
        makeItem({ instanceId: 'a', rotation: 45, scale: 2 })
      );
      useFurnitureStore.getState().updateItem('a', { x: 10 });
      const item = useFurnitureStore.getState().items[0];
      expect(item.rotation).toBe(45);
      expect(item.scale).toBe(2);
    });

    it('is a no-op for nonexistent instanceId', () => {
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'a', x: 0 }));
      useFurnitureStore.getState().updateItem('nonexistent', { x: 99 });
      expect(useFurnitureStore.getState().items[0].x).toBe(0);
    });
  });

  describe('clearAll', () => {
    it('empties the list', () => {
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'a' }));
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'b' }));
      useFurnitureStore.getState().clearAll();
      expect(useFurnitureStore.getState().items).toEqual([]);
    });

    it('calls revokeModelUrl for each item with customModelUrl', () => {
      useFurnitureStore.getState().addItem(
        makeItem({ instanceId: 'a', customModelUrl: 'blob:a' })
      );
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'b' }));
      useFurnitureStore.getState().addItem(
        makeItem({ instanceId: 'c', customModelUrl: 'blob:c' })
      );
      useFurnitureStore.getState().clearAll();
      expect(mockedRevoke).toHaveBeenCalledTimes(2);
      expect(mockedRevoke).toHaveBeenCalledWith('blob:a');
      expect(mockedRevoke).toHaveBeenCalledWith('blob:c');
    });
  });

  describe('undo / redo (temporal)', () => {
    it('undo reverts addItem, redo restores it', () => {
      const item = makeItem({ instanceId: 'u1' });
      useFurnitureStore.getState().addItem(item);
      expect(useFurnitureStore.getState().items).toHaveLength(1);

      temporal().undo();
      expect(useFurnitureStore.getState().items).toHaveLength(0);

      temporal().redo();
      expect(useFurnitureStore.getState().items).toHaveLength(1);
      expect(useFurnitureStore.getState().items[0].instanceId).toBe('u1');
    });

    it('multiple operations undo/redo in order', () => {
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'a' }));
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'b' }));
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'c' }));
      expect(useFurnitureStore.getState().items).toHaveLength(3);

      temporal().undo();
      expect(useFurnitureStore.getState().items).toHaveLength(2);

      temporal().undo();
      expect(useFurnitureStore.getState().items).toHaveLength(1);

      temporal().redo();
      expect(useFurnitureStore.getState().items).toHaveLength(2);

      temporal().redo();
      expect(useFurnitureStore.getState().items).toHaveLength(3);
    });

    it('undo when nothing to undo is a no-op', () => {
      expect(useFurnitureStore.getState().items).toHaveLength(0);
      temporal().undo(); // should not throw
      expect(useFurnitureStore.getState().items).toHaveLength(0);
    });

    it('new action after undo clears future states', () => {
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'a' }));
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'b' }));

      temporal().undo(); // back to [a]
      expect(temporal().futureStates).toHaveLength(1);

      // New action should clear future
      useFurnitureStore.getState().addItem(makeItem({ instanceId: 'c' }));
      expect(temporal().futureStates).toHaveLength(0);
      expect(useFurnitureStore.getState().items).toHaveLength(2);
      expect(useFurnitureStore.getState().items.map((i) => i.instanceId)).toEqual(['a', 'c']);
    });
  });
});
