import { renderHook, act } from '@testing-library/react';
import { useExport } from '../useExport';
import { useEditorStore } from '../../stores/editorStore';
import { useFurnitureStore } from '../../stores/furnitureStore';
import { exportProjectAsJson } from '../../utils/export';

vi.mock('../../utils/export', () => ({
  exportProjectAsJson: vi.fn(),
}));

const mockExport = vi.mocked(exportProjectAsJson);

beforeEach(() => {
  vi.clearAllMocks();
  useEditorStore.setState({
    floorPlanImage: 'data:image/png;base64,floorplan',
    floorPlanWidth: 1024,
    floorPlanHeight: 768,
  });
  useFurnitureStore.setState({
    items: [
      { instanceId: 'i1', definitionId: 'chair', x: 10, y: 20, rotation: 0, scale: 1 },
      { instanceId: 'i2', definitionId: 'table', x: 50, y: 60, rotation: 90, scale: 1.5 },
    ],
  });
});

describe('useExport', () => {
  it('exportAsJson calls exportProjectAsJson with correct project structure', () => {
    const { result } = renderHook(() => useExport());

    act(() => {
      result.current.exportAsJson();
    });

    expect(mockExport).toHaveBeenCalledTimes(1);
    const project = mockExport.mock.calls[0][0];
    expect(project.version).toBe('1.0.0');
    expect(project.floorPlanImage).toBe('data:image/png;base64,floorplan');
    expect(project.floorPlanWidth).toBe(1024);
    expect(project.floorPlanHeight).toBe(768);
    expect(project.createdAt).toBeDefined();
    expect(project.updatedAt).toBeDefined();
  });

  it('exportAsJson includes all current furniture items', () => {
    const { result } = renderHook(() => useExport());

    act(() => {
      result.current.exportAsJson();
    });

    const project = mockExport.mock.calls[0][0];
    expect(project.furniture).toHaveLength(2);
    expect(project.furniture[0]).toMatchObject({ instanceId: 'i1', definitionId: 'chair' });
    expect(project.furniture[1]).toMatchObject({ instanceId: 'i2', definitionId: 'table' });
  });

  it('exportAsJson works with no floor plan (null image)', () => {
    useEditorStore.setState({
      floorPlanImage: null,
      floorPlanWidth: 0,
      floorPlanHeight: 0,
    });

    const { result } = renderHook(() => useExport());

    act(() => {
      result.current.exportAsJson();
    });

    const project = mockExport.mock.calls[0][0];
    expect(project.floorPlanImage).toBeNull();
    expect(project.floorPlanWidth).toBe(0);
    expect(project.floorPlanHeight).toBe(0);
  });
});
