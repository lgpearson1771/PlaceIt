import { create } from 'zustand';

interface UIState {
  sidebarWidth: number;
  previewHeight: number;
  activeTool: 'select' | 'pan' | 'place';
  showUrlModal: boolean;
  showExportModal: boolean;
  isLoading: boolean;
  loadingMessage: string;
}

interface UIActions {
  setSidebarWidth: (width: number) => void;
  setPreviewHeight: (height: number) => void;
  setActiveTool: (tool: UIState['activeTool']) => void;
  setShowUrlModal: (show: boolean) => void;
  setShowExportModal: (show: boolean) => void;
  setLoading: (loading: boolean, message?: string) => void;
}

export const useUIStore = create<UIState & UIActions>((set) => ({
  sidebarWidth: 280,
  previewHeight: 300,
  activeTool: 'select',
  showUrlModal: false,
  showExportModal: false,
  isLoading: false,
  loadingMessage: '',

  setSidebarWidth: (sidebarWidth) => set({ sidebarWidth }),
  setPreviewHeight: (previewHeight) => set({ previewHeight }),
  setActiveTool: (activeTool) => set({ activeTool }),
  setShowUrlModal: (showUrlModal) => set({ showUrlModal }),
  setShowExportModal: (showExportModal) => set({ showExportModal }),
  setLoading: (isLoading, loadingMessage = '') => set({ isLoading, loadingMessage }),
}));
