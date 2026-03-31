import { describe, it, expect } from 'vitest';
import {
  furnitureCatalog,
  getFurnitureById,
  getFurnitureByCategory,
  categories,
} from '../furnitureCatalog';

describe('furnitureCatalog', () => {
  it('has exactly 35 items', () => {
    expect(furnitureCatalog).toHaveLength(35);
  });

  it('each item has all required fields', () => {
    for (const item of furnitureCatalog) {
      expect(item).toHaveProperty('id');
      expect(item).toHaveProperty('name');
      expect(item).toHaveProperty('category');
      expect(item).toHaveProperty('dimensions');
      expect(item.dimensions).toHaveProperty('width');
      expect(item.dimensions).toHaveProperty('depth');
      expect(item.dimensions).toHaveProperty('height');
      expect(item).toHaveProperty('thumbnailPath');
      expect(item).toHaveProperty('modelPath');
    }
  });

  it('all dimensions are positive numbers', () => {
    for (const item of furnitureCatalog) {
      expect(item.dimensions.width).toBeGreaterThan(0);
      expect(item.dimensions.depth).toBeGreaterThan(0);
      expect(item.dimensions.height).toBeGreaterThan(0);
    }
  });

  it('all thumbnailPaths start with /thumbnails/ and end with .svg', () => {
    for (const item of furnitureCatalog) {
      expect(item.thumbnailPath).toMatch(/^\/thumbnails\/.*\.svg$/);
    }
  });

  it('all modelPaths start with /models/ and end with .glb', () => {
    for (const item of furnitureCatalog) {
      expect(item.modelPath).toMatch(/^\/models\/.*\.glb$/);
    }
  });

  it('all IDs are unique', () => {
    const ids = furnitureCatalog.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('getFurnitureById', () => {
  it('returns the sofa for id "sofa-3seat"', () => {
    const sofa = getFurnitureById('sofa-3seat');
    expect(sofa).toBeDefined();
    expect(sofa!.name).toBe('3-Seat Sofa');
  });

  it('returns undefined for nonexistent id', () => {
    expect(getFurnitureById('nonexistent')).toBeUndefined();
  });
});

describe('getFurnitureByCategory', () => {
  it('returns 6 items for "seating"', () => {
    expect(getFurnitureByCategory('seating')).toHaveLength(6);
  });

  it('returns 4 items for "tables"', () => {
    expect(getFurnitureByCategory('tables')).toHaveLength(4);
  });

  it('returns 2 items for "beds"', () => {
    expect(getFurnitureByCategory('beds')).toHaveLength(2);
  });

  it('returns 5 items for "storage"', () => {
    expect(getFurnitureByCategory('storage')).toHaveLength(5);
  });

  it('returns 3 items for "lighting"', () => {
    expect(getFurnitureByCategory('lighting')).toHaveLength(3);
  });

  it('returns 5 items for "bathroom"', () => {
    expect(getFurnitureByCategory('bathroom')).toHaveLength(5);
  });

  it('returns 5 items for "kitchen"', () => {
    expect(getFurnitureByCategory('kitchen')).toHaveLength(5);
  });

  it('returns 5 items for "other"', () => {
    expect(getFurnitureByCategory('other')).toHaveLength(5);
  });
});

describe('categories', () => {
  it('has 8 entries', () => {
    expect(categories).toHaveLength(8);
  });

  it('each category has id and label as strings', () => {
    for (const cat of categories) {
      expect(typeof cat.id).toBe('string');
      expect(typeof cat.label).toBe('string');
    }
  });
});
