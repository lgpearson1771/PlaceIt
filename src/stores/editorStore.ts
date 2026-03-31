import { create } from 'zustand';
import type { EditorState } from '../types/editor';
import type { PlacedFurniture } from '../types/furniture';

interface EditorActions {
  setFloorPlan: (image: string, width: number, height: number) => void;
  clearFloorPlan: () => void;
  setFloorPlanLayout: (offsetX: number, offsetY: number, scale: number) => void;
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  setSelectedFurniture: (id: string | null) => void;
  toggleGrid: () => void;
  setGridSize: (size: number) => void;
  setStageRef: (ref: React.RefObject<any>) => void;
  setCleanedFloorPlan: (cleanedImage: string) => void;
  revertFloorPlan: () => void;
  setClipboard: (item: PlacedFurniture | null) => void;
  clearClipboard: () => void;
}

export const useEditorStore = create<EditorState & EditorActions>((set) => ({
  floorPlanImage: null,
  floorPlanWidth: 0,
  floorPlanHeight: 0,
  floorPlanOffsetX: 0,
  floorPlanOffsetY: 0,
  floorPlanScale: 1,
  zoom: 1,
  panX: 0,
  panY: 0,
  selectedFurnitureId: null,
  gridVisible: true,
  gridSize: 20,
  stageRef: null,
  originalFloorPlanImage: null,
  isCleanedVersion: false,
  clipboard: null,

  setFloorPlan:(image, width, height) =>
    set({ floorPlanImage: image, floorPlanWidth: width, floorPlanHeight: height }),
  clearFloorPlan: () =>
    set({ floorPlanImage: null, originalFloorPlanImage: null, isCleanedVersion: false, floorPlanWidth: 0, floorPlanHeight: 0, floorPlanOffsetX: 0, floorPlanOffsetY: 0, floorPlanScale: 1 }),
  setFloorPlanLayout: (floorPlanOffsetX, floorPlanOffsetY, floorPlanScale) =>
    set({ floorPlanOffsetX, floorPlanOffsetY, floorPlanScale }),
  setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(5, zoom)) }),
  setPan: (panX, panY) => set({ panX, panY }),
  setSelectedFurniture: (selectedFurnitureId) => set({ selectedFurnitureId }),
  toggleGrid: () => set((state) => ({ gridVisible: !state.gridVisible })),
  setGridSize: (gridSize) => set({ gridSize }),
  setStageRef: (stageRef) => set({ stageRef }),
  setCleanedFloorPlan: (cleanedImage) =>
    set((state) => ({
      originalFloorPlanImage: state.floorPlanImage,
      floorPlanImage: cleanedImage,
      isCleanedVersion: true,
    })),
  revertFloorPlan: () =>
    set((state) => ({
      floorPlanImage: state.originalFloorPlanImage || state.floorPlanImage,
      originalFloorPlanImage: null,
      isCleanedVersion: false,
    })),
  setClipboard: (item) => set({ clipboard: item ? { ...item } : null }),
  clearClipboard: () => set({ clipboard: null }),
}));
