import { useUIStore } from '../uiStore';

const initialState = {
  sidebarWidth: 280,
  previewHeight: 300,
  activeTool: 'select' as const,
  showUrlModal: false,
  showExportModal: false,
  isLoading: false,
  loadingMessage: '',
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
    it.each(['select', 'pan', 'place'] as const)('sets to %s', (tool) => {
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
});
