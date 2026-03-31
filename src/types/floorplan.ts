export interface FloorPlanProject {
  version: string;
  floorPlanImage: string | null;
  floorPlanWidth: number;
  floorPlanHeight: number;
  furniture: import('./furniture').PlacedFurniture[];
  createdAt: string;
  updatedAt: string;
}

export interface UrlExtractionResult {
  images: ExtractedImage[];
  title?: string;
  error?: string;
}

export interface ExtractedImage {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
}
