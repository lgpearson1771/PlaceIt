import { loadModel, clearModelCache } from '../modelLoader';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mockFetch() {
  const blob = new Blob(['fake-glb'], { type: 'model/gltf-binary' });
  global.fetch = vi.fn().mockResolvedValue({
    blob: async () => blob,
  } as unknown as Response);
}

let objectUrlCounter = 0;

beforeEach(() => {
  clearModelCache();
  objectUrlCounter = 0;
  URL.createObjectURL = vi.fn(() => `blob:model-${++objectUrlCounter}`);
  URL.revokeObjectURL = vi.fn();
  mockFetch();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('loadModel', () => {
  it('fetches the URL and returns a blob URL', async () => {
    const url = await loadModel('/models/chair.glb');

    expect(global.fetch).toHaveBeenCalledWith('/models/chair.glb');
    expect(url).toBe('blob:model-1');
  });

  it('returns cached URL on second call without re-fetching', async () => {
    const first = await loadModel('/models/chair.glb');
    const second = await loadModel('/models/chair.glb');

    expect(first).toBe(second);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('caches different paths independently', async () => {
    const a = await loadModel('/models/a.glb');
    const b = await loadModel('/models/b.glb');

    expect(a).not.toBe(b);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});

describe('clearModelCache', () => {
  it('revokes all cached object URLs', async () => {
    await loadModel('/models/a.glb');
    await loadModel('/models/b.glb');

    clearModelCache();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:model-1');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:model-2');
  });

  it('after clearing, loadModel re-fetches', async () => {
    await loadModel('/models/a.glb');
    expect(global.fetch).toHaveBeenCalledTimes(1);

    clearModelCache();
    await loadModel('/models/a.glb');
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});
