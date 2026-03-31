import { useCallback } from 'react';
import { useEditorStore } from '../stores/editorStore';
import { fileToDataUrl, getImageDimensions } from '../utils/imageProcessing';

export function useFloorPlan() {
  const { floorPlanImage, setFloorPlan, clearFloorPlan } = useEditorStore();

  const uploadFloorPlan = useCallback(async (file: File) => {
    const dataUrl = await fileToDataUrl(file);
    const { width, height } = await getImageDimensions(dataUrl);
    setFloorPlan(dataUrl, width, height);
  }, [setFloorPlan]);

  return {
    floorPlanImage,
    uploadFloorPlan,
    clearFloorPlan,
  };
}
