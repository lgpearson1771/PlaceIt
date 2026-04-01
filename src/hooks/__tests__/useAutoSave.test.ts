import { renderHook, act } from '@testing-library/react';
import { useAutoSave, AUTOSAVE_KEY } from '../useAutoSave';
import { useEditorStore } from '../../stores/editorStore';
import { useFurnitureStore } from '../../stores/furnitureStore';
import { useUIStore } from '../../stores/uiStore';

// Mock localStorage with a real backing store
let store: Record<string, string> = {};
const realSetItem = (key: string, value: string) => { store[key] = value; };

const localStorageMock = {
  getItem: vi.fn((key: string) => store[key] ?? null),
  setItem: vi.fn(realSetItem),
  removeItem: vi.fn((key: string) => { delete store[key]; }),
  clear: vi.fn(() => { store = {}; }),
  get length() { return Object.keys(store).length; },
  key: vi.fn((i: number) => Object.keys(store)[i] ?? null),
};

Object.defineProperty(window, 'localStorage', { value: localStorageMock });

beforeEach(() => {
  vi.useFakeTimers();
  store = {};
  localStorageMock.setItem.mockImplementation(realSetItem);
  vi.clearAllMocks();

  // Reset stores
  useEditorStore.setState({
    floorPlanImage: null,
    floorPlanWidth: 0,
    floorPlanHeight: 0,
  });
  useFurnitureStore.setState({ items: [] });
  useUIStore.setState({ autoSaveEnabled: true, lastSavedAt: null });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useAutoSave', () => {
  it('saves to localStorage after the 30s interval when state has changed', () => {
    useEditorStore.setState({ floorPlanImage: 'data:image/png;base64,abc', floorPlanWidth: 800, floorPlanHeight: 600 });

    renderHook(() => useAutoSave());

    // Advance past 30s interval
    act(() => { vi.advanceTimersByTime(30_000); });

    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      AUTOSAVE_KEY,
      expect.stringContaining('"version":"1.0.0"'),
    );
  });

  it('does not save when autoSaveEnabled is false', () => {
    useUIStore.setState({ autoSaveEnabled: false });
    useEditorStore.setState({ floorPlanImage: 'data:image/png;base64,abc', floorPlanWidth: 800, floorPlanHeight: 600 });

    renderHook(() => useAutoSave());
    act(() => { vi.advanceTimersByTime(30_000); });

    expect(localStorageMock.setItem).not.toHaveBeenCalled();
  });

  it('handles QuotaExceededError gracefully by saving without image', () => {
    useEditorStore.setState({ floorPlanImage: 'data:image/png;base64,HUGE', floorPlanWidth: 800, floorPlanHeight: 600 });

    // First setItem throws quota error, second succeeds
    let callCount = 0;
    localStorageMock.setItem.mockImplementation((_key: string, value: string) => {
      callCount++;
      if (callCount === 1) {
        throw new DOMException('quota exceeded', 'QuotaExceededError');
      }
      // Succeed on retry — verify image was stripped
      if (_key === AUTOSAVE_KEY) {
        const parsed = JSON.parse(value);
        expect(parsed.editor.floorPlanImage).toBeNull();
      }
    });

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    renderHook(() => useAutoSave());
    act(() => { vi.advanceTimersByTime(30_000); });

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('quota exceeded'),
    );
    warnSpy.mockRestore();
  });

  it('updates lastSavedAt in uiStore after successful save', () => {
    useEditorStore.setState({ floorPlanImage: 'data:image/png;base64,abc', floorPlanWidth: 800, floorPlanHeight: 600 });

    renderHook(() => useAutoSave());
    act(() => { vi.advanceTimersByTime(30_000); });

    expect(useUIStore.getState().lastSavedAt).toBeGreaterThan(0);
  });

  it('saves immediately when furniture items are added', () => {
    renderHook(() => useAutoSave());

    act(() => {
      useFurnitureStore.getState().addItem({
        instanceId: 'f1',
        definitionId: 'sofa-3seat',
        x: 100,
        y: 100,
        rotation: 0,
        scale: 1,
      });
    });

    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      AUTOSAVE_KEY,
      expect.stringContaining('"f1"'),
    );
  });

  it('saves immediately when floor plan image changes', () => {
    renderHook(() => useAutoSave());

    act(() => {
      useEditorStore.getState().setFloorPlan('data:image/png;base64,new', 1024, 768);
    });

    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      AUTOSAVE_KEY,
      expect.stringContaining('1024'),
    );
  });

  it('registers a beforeunload listener', () => {
    const addSpy = vi.spyOn(window, 'addEventListener');

    renderHook(() => useAutoSave());

    expect(addSpy).toHaveBeenCalledWith('beforeunload', expect.any(Function));
    addSpy.mockRestore();
  });
});
