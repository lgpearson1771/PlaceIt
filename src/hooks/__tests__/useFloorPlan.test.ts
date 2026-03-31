import { renderHook, act } from '@testing-library/react';
import { useFloorPlan } from '../useFloorPlan';
import { useEditorStore } from '../../stores/editorStore';

vi.mock('../../utils/imageProcessing', () => ({
  fileToDataUrl: vi.fn().mockResolvedValue('data:image/png;base64,test'),
  getImageDimensions: vi.fn().mockResolvedValue({ width: 800, height: 600 }),
}));

beforeEach(() => {
  useEditorStore.setState({
    floorPlanImage: null,
    floorPlanWidth: 0,
    floorPlanHeight: 0,
  });
});

describe('useFloorPlan', () => {
  it('uploadFloorPlan sets floor plan image, width, and height in the editor store', async () => {
    const { result } = renderHook(() => useFloorPlan());
    const file = new File(['dummy'], 'plan.png', { type: 'image/png' });

    await act(async () => {
      await result.current.uploadFloorPlan(file);
    });

    const state = useEditorStore.getState();
    expect(state.floorPlanImage).toBe('data:image/png;base64,test');
    expect(state.floorPlanWidth).toBe(800);
    expect(state.floorPlanHeight).toBe(600);
  });

  it('floorPlanImage reflects the current store value', () => {
    useEditorStore.setState({ floorPlanImage: 'data:image/png;base64,existing' });

    const { result } = renderHook(() => useFloorPlan());

    expect(result.current.floorPlanImage).toBe('data:image/png;base64,existing');
  });

  it('clearFloorPlan clears the floor plan from the store', () => {
    useEditorStore.setState({
      floorPlanImage: 'data:image/png;base64,test',
      floorPlanWidth: 800,
      floorPlanHeight: 600,
    });
    const { result } = renderHook(() => useFloorPlan());

    act(() => {
      result.current.clearFloorPlan();
    });

    const state = useEditorStore.getState();
    expect(state.floorPlanImage).toBeNull();
    expect(state.floorPlanWidth).toBe(0);
    expect(state.floorPlanHeight).toBe(0);
  });
});
