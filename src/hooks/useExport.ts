import { useCallback } from 'react';
import { useEditorStore } from '../stores/editorStore';
import { useFurnitureStore } from '../stores/furnitureStore';
import { exportProjectAsJson } from '../utils/export';
import { exportSvg } from '../utils/svgExport';
import { exportPdf } from '../utils/pdfExport';
import type { FloorPlanProject } from '../types/floorplan';

export function useExport() {
  const floorPlanImage = useEditorStore((s) => s.floorPlanImage);
  const floorPlanWidth = useEditorStore((s) => s.floorPlanWidth);
  const floorPlanHeight = useEditorStore((s) => s.floorPlanHeight);
  const { items } = useFurnitureStore();

  const exportAsJson = useCallback(() => {
    const project: FloorPlanProject = {
      version: '1.0.0',
      floorPlanImage,
      floorPlanWidth,
      floorPlanHeight,
      furniture: items,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    exportProjectAsJson(project);
  }, [floorPlanImage, floorPlanWidth, floorPlanHeight, items]);

  const exportAsSvg = useCallback(() => {
    exportSvg({
      floorPlanWidth,
      floorPlanHeight,
      floorPlanImage,
      furniture: items,
      showDimensions: true,
      showScale: true,
    });
  }, [floorPlanWidth, floorPlanHeight, floorPlanImage, items]);

  const exportAsPdf = useCallback(() => {
    exportPdf({
      floorPlanImage,
      floorPlanWidth,
      floorPlanHeight,
      furniture: items,
    });
  }, [floorPlanImage, floorPlanWidth, floorPlanHeight, items]);

  return { exportAsJson, exportAsSvg, exportAsPdf };
}
