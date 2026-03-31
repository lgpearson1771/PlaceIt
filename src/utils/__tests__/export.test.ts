import { downloadBlob, exportProjectAsJson, importProjectFromJson } from '../export';
import type { FloorPlanProject } from '../../types/floorplan';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeFile(data: unknown): File {
  return new File([JSON.stringify(data)], 'test.json', { type: 'application/json' });
}

function validProject(): Record<string, unknown> {
  return {
    version: '1.0',
    floorPlanImage: 'data:image/png;base64,abc',
    floorPlanWidth: 800,
    floorPlanHeight: 600,
    furniture: [
      { instanceId: 'i1', definitionId: 'd1', x: 10, y: 20, rotation: 0, scale: 1 },
    ],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };
}

// ---------------------------------------------------------------------------
// importProjectFromJson
// ---------------------------------------------------------------------------

describe('importProjectFromJson', () => {
  it('parses a valid project file', async () => {
    const proj = validProject();
    const result = await importProjectFromJson(makeFile(proj));
    expect(result).toEqual(proj);
  });

  it('rejects non-object data (string)', async () => {
    await expect(importProjectFromJson(makeFile('hello'))).rejects.toThrow('expected a JSON object');
  });

  it('rejects non-object data (number)', async () => {
    await expect(importProjectFromJson(makeFile(42))).rejects.toThrow('expected a JSON object');
  });

  it('rejects non-object data (array)', async () => {
    // Arrays pass typeof === 'object' but fail floorPlanImage validation first
    await expect(importProjectFromJson(makeFile([1, 2]))).rejects.toThrow('floorPlanImage must be a string or null');
  });

  it('rejects when floorPlanImage is not string or null', async () => {
    const proj = { ...validProject(), floorPlanImage: 123 };
    await expect(importProjectFromJson(makeFile(proj))).rejects.toThrow('floorPlanImage must be a string or null');
  });

  it('rejects when floorPlanWidth is missing', async () => {
    const proj = validProject();
    delete proj.floorPlanWidth;
    await expect(importProjectFromJson(makeFile(proj))).rejects.toThrow('missing floor plan dimensions');
  });

  it('rejects when floorPlanHeight is not a number', async () => {
    const proj = { ...validProject(), floorPlanHeight: 'big' };
    await expect(importProjectFromJson(makeFile(proj))).rejects.toThrow('missing floor plan dimensions');
  });

  it('rejects when furniture is not an array', async () => {
    const proj = { ...validProject(), furniture: 'nope' };
    await expect(importProjectFromJson(makeFile(proj))).rejects.toThrow('furniture must be an array');
  });

  it('rejects furniture item missing required field (instanceId)', async () => {
    const proj = validProject();
    (proj.furniture as Record<string, unknown>[]) = [
      { definitionId: 'd1', x: 0, y: 0, rotation: 0, scale: 1 },
    ];
    await expect(importProjectFromJson(makeFile(proj))).rejects.toThrow('missing required field: instanceId');
  });

  it('rejects furniture item missing multiple required fields', async () => {
    const proj = validProject();
    (proj.furniture as Record<string, unknown>[]) = [{ instanceId: 'i1' }];
    await expect(importProjectFromJson(makeFile(proj))).rejects.toThrow('missing required field');
  });

  it('rejects when furniture item x is not a number', async () => {
    const proj = validProject();
    (proj.furniture as Record<string, unknown>[]) = [
      { instanceId: 'i1', definitionId: 'd1', x: 'bad', y: 0, rotation: 0, scale: 1 },
    ];
    await expect(importProjectFromJson(makeFile(proj))).rejects.toThrow('x and y must be numbers');
  });

  it('accepts floorPlanImage as null', async () => {
    const proj = { ...validProject(), floorPlanImage: null };
    const result = await importProjectFromJson(makeFile(proj));
    expect(result.floorPlanImage).toBeNull();
  });

  it('accepts valid project with empty furniture array', async () => {
    const proj = { ...validProject(), furniture: [] };
    const result = await importProjectFromJson(makeFile(proj));
    expect(result.furniture).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// downloadBlob
// ---------------------------------------------------------------------------

describe('downloadBlob', () => {
  it('creates anchor, sets attrs, clicks, cleans up, and revokes URL', () => {
    const mockAnchor = {
      href: '',
      download: '',
      click: vi.fn(),
    } as unknown as HTMLAnchorElement;

    const createElementSpy = vi.spyOn(document, 'createElement').mockReturnValue(mockAnchor as any);
    const appendSpy = vi.spyOn(document.body, 'appendChild').mockImplementation((n) => n);
    const removeSpy = vi.spyOn(document.body, 'removeChild').mockImplementation((n) => n);

    const mockUrl = 'blob:test-download-url';
    const createObjectURLSpy = vi.fn(() => mockUrl);
    const revokeObjectURLSpy = vi.fn();
    URL.createObjectURL = createObjectURLSpy;
    URL.revokeObjectURL = revokeObjectURLSpy;

    const blob = new Blob(['hello'], { type: 'text/plain' });
    downloadBlob(blob, 'test.txt');

    expect(createElementSpy).toHaveBeenCalledWith('a');
    expect(mockAnchor.href).toBe(mockUrl);
    expect(mockAnchor.download).toBe('test.txt');
    expect(appendSpy).toHaveBeenCalledWith(mockAnchor);
    expect(mockAnchor.click).toHaveBeenCalled();
    expect(removeSpy).toHaveBeenCalledWith(mockAnchor);
    expect(revokeObjectURLSpy).toHaveBeenCalledWith(mockUrl);

    createElementSpy.mockRestore();
    appendSpy.mockRestore();
    removeSpy.mockRestore();
  });
});

// ---------------------------------------------------------------------------
// exportProjectAsJson
// ---------------------------------------------------------------------------

describe('exportProjectAsJson', () => {
  it('calls downloadBlob with JSON blob containing project data', () => {
    const mockAnchor = { href: '', download: '', click: vi.fn() } as unknown as HTMLAnchorElement;
    vi.spyOn(document, 'createElement').mockReturnValue(mockAnchor as any);
    vi.spyOn(document.body, 'appendChild').mockImplementation((n) => n);
    vi.spyOn(document.body, 'removeChild').mockImplementation((n) => n);

    const capturedBlobs: Blob[] = [];
    URL.createObjectURL = vi.fn((blob: Blob) => {
      capturedBlobs.push(blob);
      return 'blob:captured';
    });
    URL.revokeObjectURL = vi.fn();

    const project = validProject() as unknown as FloorPlanProject;
    exportProjectAsJson(project);

    expect(capturedBlobs).toHaveLength(1);
    expect(mockAnchor.download).toMatch(/^placeit-project-\d+\.json$/);

    // Verify blob content
    const reader = new FileReader();
    return new Promise<void>((resolve) => {
      reader.onload = () => {
        const parsed = JSON.parse(reader.result as string);
        expect(parsed).toEqual(project);
        resolve();
      };
      reader.readAsText(capturedBlobs[0]);
    });
  });
});
