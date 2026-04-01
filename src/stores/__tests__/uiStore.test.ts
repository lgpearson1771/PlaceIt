import { useUIStore } from '../uiStore';

const initialState = {
  sidebarWidth: 280,
  previewHeight: 300,
  activeTool: 'select' as const,
  showUrlModal: false,
  showExportModal: false,
  isLoading: false,
  loadingMessage: '',
  rulersVisible: false,
  showShortcutModal: false,
  autoSaveEnabled: true,
  lastSavedAt: null,
};

describe('uiStore', () => {
  beforeEach(() => {
    useUIStore.setState(initialState);
  });

  describe('initial state', () => {
    it('has correct defaults', () => {
      const s = useUIStore.getState();
      expect(s.sidebarWidth).toBe(280);
      expect(s.previewHeight).toBe(300);
      expect(s.activeTool).toBe('select');
      expect(s.showUrlModal).toBe(false);
      expect(s.showExportModal).toBe(false);
      expect(s.isLoading).toBe(false);
      expect(s.loadingMessage).toBe('');
      expect(s.rulersVisible).toBe(false);
      expect(s.showShortcutModal).toBe(false);
      expect(s.autoSaveEnabled).toBe(true);
      expect(s.lastSavedAt).toBeNull();
    });
  });

  describe('setSidebarWidth', () => {
    it('sets value', () => {
      useUIStore.getState().setSidebarWidth(400);
      expect(useUIStore.getState().sidebarWidth).toBe(400);
    });
  });

  describe('setPreviewHeight', () => {
    it('sets value', () => {
      useUIStore.getState().setPreviewHeight(500);
      expect(useUIStore.getState().previewHeight).toBe(500);
    });
  });

  describe('setActiveTool', () => {
    it.each(['select', 'pan', 'place', 'measure'] as const)('sets to %s', (tool) => {
      useUIStore.getState().setActiveTool(tool);
      expect(useUIStore.getState().activeTool).toBe(tool);
    });
  });

  describe('setShowUrlModal', () => {
    it('sets true and false', () => {
      useUIStore.getState().setShowUrlModal(true);
      expect(useUIStore.getState().showUrlModal).toBe(true);
      useUIStore.getState().setShowUrlModal(false);
      expect(useUIStore.getState().showUrlModal).toBe(false);
    });
  });

  describe('setShowExportModal', () => {
    it('sets true and false', () => {
      useUIStore.getState().setShowExportModal(true);
      expect(useUIStore.getState().showExportModal).toBe(true);
      useUIStore.getState().setShowExportModal(false);
      expect(useUIStore.getState().showExportModal).toBe(false);
    });
  });

  describe('setLoading', () => {
    it('sets isLoading=true with message', () => {
      useUIStore.getState().setLoading(true, 'Loading data...');
      const s = useUIStore.getState();
      expect(s.isLoading).toBe(true);
      expect(s.loadingMessage).toBe('Loading data...');
    });

    it('sets isLoading=true without message defaults to empty string', () => {
      useUIStore.getState().setLoading(true);
      const s = useUIStore.getState();
      expect(s.isLoading).toBe(true);
      expect(s.loadingMessage).toBe('');
    });

    it('sets isLoading=false and clears message', () => {
      useUIStore.getState().setLoading(true, 'Loading...');
      useUIStore.getState().setLoading(false);
      const s = useUIStore.getState();
      expect(s.isLoading).toBe(false);
      expect(s.loadingMessage).toBe('');
    });
  });

  describe('toggleRulers', () => {
    it('toggles false → true → false', () => {
      expect(useUIStore.getState().rulersVisible).toBe(false);
      useUIStore.getState().toggleRulers();
      expect(useUIStore.getState().rulersVisible).toBe(true);
      useUIStore.getState().toggleRulers();
      expect(useUIStore.getState().rulersVisible).toBe(false);
    });
  });

  describe('setShowShortcutModal', () => {
    it('sets true and false', () => {
      useUIStore.getState().setShowShortcutModal(true);
      expect(useUIStore.getState().showShortcutModal).toBe(true);
      useUIStore.getState().setShowShortcutModal(false);
      expect(useUIStore.getState().showShortcutModal).toBe(false);
    });
  });

  describe('setAutoSaveEnabled', () => {
    it('sets true and false', () => {
      useUIStore.getState().setAutoSaveEnabled(false);
      expect(useUIStore.getState().autoSaveEnabled).toBe(false);
      useUIStore.getState().setAutoSaveEnabled(true);
      expect(useUIStore.getState().autoSaveEnabled).toBe(true);
    });
  });

  describe('setLastSavedAt', () => {
    it('sets a timestamp and clears to null', () => {
      const ts = Date.now();
      useUIStore.getState().setLastSavedAt(ts);
      expect(useUIStore.getState().lastSavedAt).toBe(ts);
      useUIStore.getState().setLastSavedAt(null);
      expect(useUIStore.getState().lastSavedAt).toBeNull();
    });
  });
});
