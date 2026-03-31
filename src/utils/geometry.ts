/**
 * Geometry and math utilities for position, rotation, and scale calculations.
 */

export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function radiansToDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

export function generateInstanceId(): string {
  return `item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Convert centimeters to pixels based on a scale factor.
 * Default: 1cm = 2px (so a 200cm sofa = 400px on screen at zoom 1)
 */
export function cmToPixels(cm: number, scale: number = 2): number {
  return cm * scale;
}

export function pixelsToCm(pixels: number, scale: number = 2): number {
  return pixels / scale;
}

/**
 * Snap a value to the nearest grid line.
 */
export function snapToGrid(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize;
}
