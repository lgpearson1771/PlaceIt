/**
 * Export utilities for saving floor plans as PNG or JSON project files.
 */

import type { FloorPlanProject } from '../types/floorplan';

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportProjectAsJson(project: FloorPlanProject): void {
  const json = JSON.stringify(project, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  downloadBlob(blob, `placeit-project-${Date.now()}.json`);
}

export async function importProjectFromJson(file: File): Promise<FloorPlanProject> {
  const text = await file.text();
  const data = JSON.parse(text);

  // Validate top-level structure
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid project file: expected a JSON object');
  }

  // Validate floorPlanImage
  if (data.floorPlanImage !== null && typeof data.floorPlanImage !== 'string') {
    throw new Error('Invalid project file: floorPlanImage must be a string or null');
  }

  // Validate dimensions
  if (typeof data.floorPlanWidth !== 'number' || typeof data.floorPlanHeight !== 'number') {
    throw new Error('Invalid project file: missing floor plan dimensions');
  }

  // Validate furniture array
  if (!Array.isArray(data.furniture)) {
    throw new Error('Invalid project file: furniture must be an array');
  }

  // Validate each furniture item has required fields
  for (let i = 0; i < data.furniture.length; i++) {
    const item = data.furniture[i];
    if (!item || typeof item !== 'object') {
      throw new Error(`Invalid furniture item at index ${i}`);
    }
    const required = ['instanceId', 'definitionId', 'x', 'y', 'rotation', 'scale'];
    for (const field of required) {
      if (item[field] === undefined) {
        throw new Error(`Furniture item ${i} missing required field: ${field}`);
      }
    }
    if (typeof item.x !== 'number' || typeof item.y !== 'number') {
      throw new Error(`Furniture item ${i}: x and y must be numbers`);
    }
  }

  return data as FloorPlanProject;
}
