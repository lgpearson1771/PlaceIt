export interface FurnitureDefinition {
  id: string;
  name: string;
  category: 'seating' | 'tables' | 'beds' | 'storage' | 'lighting' | 'bathroom' | 'kitchen' | 'other';
  dimensions: {
    width: number;  // cm
    depth: number;  // cm
    height: number; // cm
  };
  thumbnailPath: string;
  modelPath: string;
  color?: string;
}

export interface PlacedFurniture {
  instanceId: string;
  definitionId: string;
  x: number;
  y: number;
  rotation: number; // degrees
  scale: number;
  customModelUrl?: string; // for user-uploaded 3D models
  customThumbnail?: string; // data URL for custom items
}
