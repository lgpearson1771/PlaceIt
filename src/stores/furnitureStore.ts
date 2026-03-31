import { create } from 'zustand';
import { temporal } from 'zundo';
import type { PlacedFurniture } from '../types/furniture';
import { revokeModelUrl } from '../services/huggingface';

interface FurnitureState {
  items: PlacedFurniture[];
}

interface FurnitureActions {
  addItem: (item: PlacedFurniture) => void;
  removeItem: (instanceId: string) => void;
  updateItem: (instanceId: string, updates: Partial<PlacedFurniture>) => void;
  clearAll: () => void;
}

export const useFurnitureStore = create<FurnitureState & FurnitureActions>()(
  temporal(
    (set) => ({
      items: [],

      addItem: (item) =>
        set((state) => ({ items: [...state.items, item] })),
      removeItem: (instanceId) =>
        set((state) => {
          const removed = state.items.find((i) => i.instanceId === instanceId);
          if (removed?.customModelUrl) revokeModelUrl(removed.customModelUrl);
          return { items: state.items.filter((i) => i.instanceId !== instanceId) };
        }),
      updateItem: (instanceId, updates) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.instanceId === instanceId ? { ...i, ...updates } : i
          ),
        })),
      clearAll: () =>
        set((state) => {
          for (const item of state.items) {
            if (item.customModelUrl) revokeModelUrl(item.customModelUrl);
          }
          return { items: [] };
        }),
    }),
    {
      limit: 50,
      equality: (pastState, currentState) =>
        JSON.stringify(pastState.items) === JSON.stringify(currentState.items),
    },
  ),
);
