import { useEditorStore } from '../editorStore';

const initialState = {
  floorPlanImage: null,
  floorPlanWidth: 0,
  floorPlanHeight: 0,
  floorPlanOffsetX: 0,
  floorPlanOffsetY: 0,
  floorPlanScale: 1,
  zoom: 1,
  panX: 0,
  panY: 0,
  selectedFurnitureId: null,
  gridVisible: true,
  gridSize: 20,
  stageRef: null,
  originalFloorPlanImage: null,
  isCleanedVersion: false,
  clipboard: null,
};

describe('editorStore', () => {
  beforeEach(() => {
    useEditorStore.setState(initialState);
  });

  describe('initial state', () => {
    it('has correct defaults', () => {
      const s = useEditorStore.getState();
      expect(s.floorPlanImage).toBeNull();
      expect(s.zoom).toBe(1);
      expect(s.panX).toBe(0);
      expect(s.panY).toBe(0);
      expect(s.gridVisible).toBe(true);
      expect(s.gridSize).toBe(20);
      expect(s.selectedFurnitureId).toBeNull();
      expect(s.originalFloorPlanImage).toBeNull();
      expect(s.isCleanedVersion).toBe(false);
      expect(s.clipboard).toBeNull();
    });
  });

  describe('setFloorPlan', () => {
    it('sets image, width, and height', () => {
      useEditorStore.getState().setFloorPlan('img.png', 800, 600);
      const s = useEditorStore.getState();
      expect(s.floorPlanImage).toBe('img.png');
      expect(s.floorPlanWidth).toBe(800);
      expect(s.floorPlanHeight).toBe(600);
    });
  });

  describe('clearFloorPlan', () => {
    it('resets image, dimensions, offsets, scale, original, and isCleanedVersion', () => {
      useEditorStore.getState().setFloorPlan('img.png', 800, 600);
      useEditorStore.getState().setFloorPlanLayout(10, 20, 2);
      useEditorStore.getState().setCleanedFloorPlan('cleaned.png');
      useEditorStore.getState().clearFloorPlan();

      const s = useEditorStore.getState();
      expect(s.floorPlanImage).toBeNull();
      expect(s.floorPlanWidth).toBe(0);
      expect(s.floorPlanHeight).toBe(0);
      expect(s.floorPlanOffsetX).toBe(0);
      expect(s.floorPlanOffsetY).toBe(0);
      expect(s.floorPlanScale).toBe(1);
      expect(s.originalFloorPlanImage).toBeNull();
      expect(s.isCleanedVersion).toBe(false);
    });
  });

  describe('setFloorPlanLayout', () => {
    it('sets offsetX, offsetY, and scale', () => {
      useEditorStore.getState().setFloorPlanLayout(15, 25, 1.5);
      const s = useEditorStore.getState();
      expect(s.floorPlanOffsetX).toBe(15);
      expect(s.floorPlanOffsetY).toBe(25);
      expect(s.floorPlanScale).toBe(1.5);
    });
  });

  describe('setZoom', () => {
    it('sets zoom value', () => {
      useEditorStore.getState().setZoom(2.5);
      expect(useEditorStore.getState().zoom).toBe(2.5);
    });

    it('clamps to minimum 0.1', () => {
      useEditorStore.getState().setZoom(0.01);
      expect(useEditorStore.getState().zoom).toBeCloseTo(0.1);
    });

    it('clamps to maximum 5', () => {
      useEditorStore.getState().setZoom(10);
      expect(useEditorStore.getState().zoom).toBe(5);
    });

    it('rejects negative values (clamped to 0.1)', () => {
      useEditorStore.getState().setZoom(-1);
      expect(useEditorStore.getState().zoom).toBeCloseTo(0.1);
    });
  });

  describe('setPan', () => {
    it('sets panX and panY', () => {
      useEditorStore.getState().setPan(100, -50);
      const s = useEditorStore.getState();
      expect(s.panX).toBe(100);
      expect(s.panY).toBe(-50);
    });
  });

  describe('setSelectedFurniture', () => {
    it('sets an ID', () => {
      useEditorStore.getState().setSelectedFurniture('abc-123');
      expect(useEditorStore.getState().selectedFurnitureId).toBe('abc-123');
    });

    it('clears to null', () => {
      useEditorStore.getState().setSelectedFurniture('abc-123');
      useEditorStore.getState().setSelectedFurniture(null);
      expect(useEditorStore.getState().selectedFurnitureId).toBeNull();
    });
  });

  describe('toggleGrid', () => {
    it('toggles gridVisible true → false → true', () => {
      expect(useEditorStore.getState().gridVisible).toBe(true);
      useEditorStore.getState().toggleGrid();
      expect(useEditorStore.getState().gridVisible).toBe(false);
      useEditorStore.getState().toggleGrid();
      expect(useEditorStore.getState().gridVisible).toBe(true);
    });
  });

  describe('setGridSize', () => {
    it('sets grid size', () => {
      useEditorStore.getState().setGridSize(50);
      expect(useEditorStore.getState().gridSize).toBe(50);
    });
  });

  describe('setStageRef', () => {
    it('sets ref', () => {
      const mockRef = { current: document.createElement('div') };
      useEditorStore.getState().setStageRef(mockRef as any);
      expect(useEditorStore.getState().stageRef).toBe(mockRef);
    });
  });

  describe('setCleanedFloorPlan', () => {
    it('preserves original image, sets cleaned image, sets isCleanedVersion', () => {
      useEditorStore.getState().setFloorPlan('original.png', 800, 600);
      useEditorStore.getState().setCleanedFloorPlan('cleaned.png');

      const s = useEditorStore.getState();
      expect(s.originalFloorPlanImage).toBe('original.png');
      expect(s.floorPlanImage).toBe('cleaned.png');
      expect(s.isCleanedVersion).toBe(true);
    });
  });

  describe('revertFloorPlan', () => {
    it('restores original image and clears cleaned state', () => {
      useEditorStore.getState().setFloorPlan('original.png', 800, 600);
      useEditorStore.getState().setCleanedFloorPlan('cleaned.png');
      useEditorStore.getState().revertFloorPlan();

      const s = useEditorStore.getState();
      expect(s.floorPlanImage).toBe('original.png');
      expect(s.originalFloorPlanImage).toBeNull();
      expect(s.isCleanedVersion).toBe(false);
    });

    it('keeps current image when no original is stored', () => {
      useEditorStore.getState().setFloorPlan('current.png', 800, 600);
      useEditorStore.getState().revertFloorPlan();

      const s = useEditorStore.getState();
      expect(s.floorPlanImage).toBe('current.png');
      expect(s.originalFloorPlanImage).toBeNull();
      expect(s.isCleanedVersion).toBe(false);
    });
  });

  describe('clipboard', () => {
    const mockItem = {
      instanceId: 'clip-1',
      definitionId: 'sofa-3seat',
      x: 50,
      y: 60,
      rotation: 90,
      scale: 1,
    };

    it('default clipboard is null', () => {
      expect(useEditorStore.getState().clipboard).toBeNull();
    });

    it('setClipboard stores item', () => {
      useEditorStore.getState().setClipboard(mockItem);
      const s = useEditorStore.getState();
      expect(s.clipboard).toEqual(mockItem);
    });

    it('setClipboard stores a copy (not the same reference)', () => {
      useEditorStore.getState().setClipboard(mockItem);
      expect(useEditorStore.getState().clipboard).not.toBe(mockItem);
    });

    it('setClipboard(null) clears clipboard', () => {
      useEditorStore.getState().setClipboard(mockItem);
      useEditorStore.getState().setClipboard(null);
      expect(useEditorStore.getState().clipboard).toBeNull();
    });

    it('clearClipboard resets to null', () => {
      useEditorStore.getState().setClipboard(mockItem);
      useEditorStore.getState().clearClipboard();
      expect(useEditorStore.getState().clipboard).toBeNull();
    });
  });
});
