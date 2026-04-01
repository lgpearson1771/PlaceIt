import type { PlacedFurniture } from './furniture';

export interface EditorState {
  floorPlanImage: string | null; // data URL of uploaded floor plan
  floorPlanWidth: number;
  floorPlanHeight: number;
  floorPlanOffsetX: number;  // content-space X offset of the floor plan image
  floorPlanOffsetY: number;  // content-space Y offset of the floor plan image
  floorPlanScale: number;    // scale factor: rendered size / original size
  zoom: number;
  panX: number;
  panY: number;
  selectedFurnitureId: string | null;
  gridVisible: boolean;
  gridSize: number; // pixels
  stageRef: React.RefObject<any> | null;
  originalFloorPlanImage: string | null; // preserved pre-cleaning version
  isCleanedVersion: boolean; // whether current image is a cleaned version
  clipboard: PlacedFurniture | null; // copied furniture item for paste
}

export interface Measurement {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  distanceCm: number;
}
