/**
 * Loads and caches 3D GLB models for furniture items.
 */

const modelCache = new Map<string, string>();

export async function loadModel(path: string): Promise<string> {
  if (modelCache.has(path)) {
    return modelCache.get(path)!;
  }

  const response = await fetch(path);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  modelCache.set(path, url);
  return url;
}

export function clearModelCache(): void {
  modelCache.forEach((url) => URL.revokeObjectURL(url));
  modelCache.clear();
}
