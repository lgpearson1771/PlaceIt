import type { PlacedFurniture } from '../types/furniture';
import { getFurnitureById } from '../data/furnitureCatalog';
import { cmToPixels, degreesToRadians } from './geometry';

/**
 * Axis-aligned bounding box used for fast overlap checks.
 */
export interface AABB {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Get the axis-aligned bounding box of a furniture item,
 * accounting for rotation.
 */
export function getFurnitureAABB(item: PlacedFurniture): AABB | null {
  const def = getFurnitureById(item.definitionId);
  if (!def) return null;

  const w = cmToPixels(def.dimensions.width) * item.scale;
  const h = cmToPixels(def.dimensions.depth) * item.scale;
  const rad = degreesToRadians(item.rotation);

  // The item is centered at (item.x, item.y).
  // Compute the 4 corners relative to center, rotate, then find min/max.
  const hw = w / 2,
    hh = h / 2;
  const cos = Math.cos(rad),
    sin = Math.sin(rad);

  const corners = [
    { x: -hw, y: -hh },
    { x: hw, y: -hh },
    { x: hw, y: hh },
    { x: -hw, y: hh },
  ].map((c) => ({
    x: item.x + c.x * cos - c.y * sin,
    y: item.y + c.x * sin + c.y * cos,
  }));

  return {
    minX: Math.min(...corners.map((c) => c.x)),
    minY: Math.min(...corners.map((c) => c.y)),
    maxX: Math.max(...corners.map((c) => c.x)),
    maxY: Math.max(...corners.map((c) => c.y)),
  };
}

export function aabbOverlap(a: AABB, b: AABB): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY;
}

/**
 * Returns a Set of instanceIds that overlap with at least one other item.
 */
export function findCollidingItems(items: PlacedFurniture[]): Set<string> {
  const colliding = new Set<string>();
  const aabbs = items.map((item) => ({ id: item.instanceId, aabb: getFurnitureAABB(item) }));

  for (let i = 0; i < aabbs.length; i++) {
    for (let j = i + 1; j < aabbs.length; j++) {
      if (aabbs[i].aabb && aabbs[j].aabb && aabbOverlap(aabbs[i].aabb, aabbs[j].aabb)) {
        colliding.add(aabbs[i].id);
        colliding.add(aabbs[j].id);
      }
    }
  }
  return colliding;
}
