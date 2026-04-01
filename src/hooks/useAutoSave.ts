import { useEffect, useRef, useCallback } from 'react';
import { useEditorStore } from '../stores/editorStore';
import { useFurnitureStore } from '../stores/furnitureStore';
import { useUIStore } from '../stores/uiStore';
import type { PlacedFurniture } from '../types/furniture';

export const AUTOSAVE_KEY = 'placeit-autosave';
const SAVE_INTERVAL_MS = 30_000;

export interface AutoSaveData {
  version: '1.0.0';
  savedAt: string;
  editor: {
    floorPlanImage: string | null;
    floorPlanWidth: number;
    floorPlanHeight: number;
  };
  furniture: PlacedFurniture[];
}

function buildSnapshot(): AutoSaveData {
  const editor = useEditorStore.getState();
  const furniture = useFurnitureStore.getState();
  return {
    version: '1.0.0',
    savedAt: new Date().toISOString(),
    editor: {
      floorPlanImage: editor.floorPlanImage,
      floorPlanWidth: editor.floorPlanWidth,
      floorPlanHeight: editor.floorPlanHeight,
    },
    furniture: furniture.items,
  };
}

function snapshotHash(data: AutoSaveData): string {
  // Lightweight hash: stringify only the mutable parts
  return JSON.stringify({
    img: data.editor.floorPlanImage?.length ?? 0,
    w: data.editor.floorPlanWidth,
    h: data.editor.floorPlanHeight,
    f: data.furniture.map((i) => `${i.instanceId}:${i.x}:${i.y}:${i.rotation}:${i.scale}`),
  });
}

function trySave(data: AutoSaveData): boolean {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(data));
    return true;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      // Retry without the floor plan image
      console.warn('[PlaceIt] localStorage quota exceeded — saving without floor plan image');
      try {
        const lite: AutoSaveData = {
          ...data,
          editor: { ...data.editor, floorPlanImage: null },
        };
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(lite));
        return true;
      } catch {
        console.warn('[PlaceIt] localStorage quota exceeded even without image — skipping save');
        return false;
      }
    }
    return false;
  }
}

export function useAutoSave() {
  const lastHashRef = useRef<string>('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const save = useCallback(() => {
    const autoSaveEnabled = useUIStore.getState().autoSaveEnabled;
    if (!autoSaveEnabled) return;

    const snapshot = buildSnapshot();
    const hash = snapshotHash(snapshot);

    // Nothing changed
    if (hash === lastHashRef.current) return;

    if (trySave(snapshot)) {
      lastHashRef.current = hash;
      useUIStore.getState().setLastSavedAt(Date.now());
    }
  }, []);

  // Periodic auto-save every 30 seconds
  useEffect(() => {
    timerRef.current = setInterval(save, SAVE_INTERVAL_MS);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [save]);

  // Immediate save on significant editor actions (floor plan change)
  useEffect(() => {
    const unsub = useEditorStore.subscribe(
      (state, prev) => {
        if (state.floorPlanImage !== prev.floorPlanImage) save();
      },
    );
    return unsub;
  }, [save]);

  // Immediate save on furniture add/remove
  useEffect(() => {
    const unsub = useFurnitureStore.subscribe(
      (state, prev) => {
        if (state.items.length !== prev.items.length) save();
      },
    );
    return unsub;
  }, [save]);

  // beforeunload warning for unsaved changes
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      const snapshot = buildSnapshot();
      const hash = snapshotHash(snapshot);
      if (hash !== lastHashRef.current) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);
}
