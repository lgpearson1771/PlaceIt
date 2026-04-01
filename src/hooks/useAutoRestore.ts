import { useState, useEffect, useCallback } from 'react';
import { useEditorStore } from '../stores/editorStore';
import { useFurnitureStore } from '../stores/furnitureStore';
import { AUTOSAVE_KEY, type AutoSaveData } from './useAutoSave';

const AUTO_DISMISS_MS = 10_000;

export function useAutoRestore() {
  const [savedData, setSavedData] = useState<AutoSaveData | null>(null);
  const [visible, setVisible] = useState(false);

  // Check localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as AutoSaveData;
      if (data.version === '1.0.0') {
        setSavedData(data);
        setVisible(true);
      }
    } catch {
      // Corrupted data — ignore
    }
  }, []);

  // Auto-dismiss after 10 seconds
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setVisible(false), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [visible]);

  const restore = useCallback(() => {
    if (!savedData) return;
    const { editor, furniture } = savedData;

    if (editor.floorPlanImage) {
      useEditorStore.getState().setFloorPlan(
        editor.floorPlanImage,
        editor.floorPlanWidth,
        editor.floorPlanHeight,
      );
    }

    // Restore furniture items one-by-one to populate temporal history properly
    useFurnitureStore.setState({ items: furniture });

    setVisible(false);
  }, [savedData]);

  const dismiss = useCallback(() => {
    localStorage.removeItem(AUTOSAVE_KEY);
    setVisible(false);
  }, []);

  return { visible, savedData, restore, dismiss };
}
