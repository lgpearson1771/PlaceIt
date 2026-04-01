import { describe, it, expect } from 'vitest';
import type { PlacedFurniture } from '../../types/furniture';
import { getFurnitureAABB, aabbOverlap, findCollidingItems } from '../collision';

/** Helper to build a PlacedFurniture with sensible defaults */
function makePlaced(overrides: Partial<PlacedFurniture> & { instanceId: string; definitionId: string }): PlacedFurniture {
  return {
    x: 0,
    y: 0,
    rotation: 0,
    scale: 1,
    ...overrides,
  };
}

describe('getFurnitureAABB', () => {
  it('returns correct bounds for an unrotated item', () => {
    // armchair: 80×85 cm → 160×170 px at scale=1, centered at (200,200)
    const item = makePlaced({ instanceId: 'a', definitionId: 'armchair', x: 200, y: 200 });
    const aabb = getFurnitureAABB(item);
    expect(aabb).not.toBeNull();
    expect(aabb!.minX).toBeCloseTo(200 - 80); // 120
    expect(aabb!.maxX).toBeCloseTo(200 + 80); // 280
    expect(aabb!.minY).toBeCloseTo(200 - 85); // 115
    expect(aabb!.maxY).toBeCloseTo(200 + 85); // 285
  });

  it('returns expanded bounds for a 45° rotated item', () => {
    const item = makePlaced({ instanceId: 'b', definitionId: 'armchair', x: 200, y: 200, rotation: 45 });
    const aabb = getFurnitureAABB(item);
    expect(aabb).not.toBeNull();
    // Rotated AABB should be wider and taller than the unrotated one
    const unrotated = getFurnitureAABB(makePlaced({ instanceId: 'c', definitionId: 'armchair', x: 200, y: 200 }))!;
    const rotatedWidth = aabb!.maxX - aabb!.minX;
    const unrotatedWidth = unrotated.maxX - unrotated.minX;
    expect(rotatedWidth).toBeGreaterThan(unrotatedWidth);
  });

  it('returns null for unknown definitionId', () => {
    const item = makePlaced({ instanceId: 'd', definitionId: 'nonexistent-xyz' });
    expect(getFurnitureAABB(item)).toBeNull();
  });
});

describe('aabbOverlap', () => {
  it('detects overlapping boxes', () => {
    const a = { minX: 0, minY: 0, maxX: 10, maxY: 10 };
    const b = { minX: 5, minY: 5, maxX: 15, maxY: 15 };
    expect(aabbOverlap(a, b)).toBe(true);
  });

  it('returns false for non-overlapping boxes', () => {
    const a = { minX: 0, minY: 0, maxX: 10, maxY: 10 };
    const b = { minX: 20, minY: 20, maxX: 30, maxY: 30 };
    expect(aabbOverlap(a, b)).toBe(false);
  });

  it('returns false for edge-touching boxes (not overlapping)', () => {
    // aabbOverlap uses strict < / >, so exactly touching edges are NOT overlapping
    const a = { minX: 0, minY: 0, maxX: 10, maxY: 10 };
    const b = { minX: 10, minY: 0, maxX: 20, maxY: 10 };
    expect(aabbOverlap(a, b)).toBe(false);
  });

  it('detects fully contained box as overlapping', () => {
    const a = { minX: 0, minY: 0, maxX: 20, maxY: 20 };
    const b = { minX: 5, minY: 5, maxX: 10, maxY: 10 };
    expect(aabbOverlap(a, b)).toBe(true);
  });
});

describe('findCollidingItems', () => {
  it('returns empty set for no items', () => {
    expect(findCollidingItems([]).size).toBe(0);
  });

  it('returns empty set for non-overlapping items', () => {
    const items: PlacedFurniture[] = [
      makePlaced({ instanceId: 'a', definitionId: 'armchair', x: 0, y: 0 }),
      makePlaced({ instanceId: 'b', definitionId: 'armchair', x: 9999, y: 9999 }),
    ];
    expect(findCollidingItems(items).size).toBe(0);
  });

  it('returns both IDs when two items overlap', () => {
    const items: PlacedFurniture[] = [
      makePlaced({ instanceId: 'a', definitionId: 'armchair', x: 100, y: 100 }),
      makePlaced({ instanceId: 'b', definitionId: 'armchair', x: 110, y: 110 }),
    ];
    const result = findCollidingItems(items);
    expect(result.has('a')).toBe(true);
    expect(result.has('b')).toBe(true);
  });

  it('handles multiple overlapping pairs', () => {
    const items: PlacedFurniture[] = [
      makePlaced({ instanceId: 'a', definitionId: 'armchair', x: 100, y: 100 }),
      makePlaced({ instanceId: 'b', definitionId: 'armchair', x: 110, y: 110 }),
      makePlaced({ instanceId: 'c', definitionId: 'armchair', x: 5000, y: 5000 }),
      makePlaced({ instanceId: 'd', definitionId: 'armchair', x: 5010, y: 5010 }),
    ];
    const result = findCollidingItems(items);
    expect(result.has('a')).toBe(true);
    expect(result.has('b')).toBe(true);
    expect(result.has('c')).toBe(true);
    expect(result.has('d')).toBe(true);
    expect(result.size).toBe(4);
  });
});
