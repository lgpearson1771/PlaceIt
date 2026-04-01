import { create } from 'zustand';
import type { Measurement } from '../types/editor';

interface MeasurementState {
  measurements: Measurement[];
  activeMeasurement: { startX: number; startY: number } | null;
}

interface MeasurementActions {
  startMeasurement: (x: number, y: number) => void;
  completeMeasurement: (endX: number, endY: number, distanceCm: number) => void;
  cancelMeasurement: () => void;
  removeMeasurement: (id: string) => void;
  clearMeasurements: () => void;
}

export const useMeasurementStore = create<MeasurementState & MeasurementActions>((set) => ({
  measurements: [],
  activeMeasurement: null,

  startMeasurement: (x, y) => set({ activeMeasurement: { startX: x, startY: y } }),

  completeMeasurement: (endX, endY, distanceCm) =>
    set((state) => ({
      measurements: [
        ...state.measurements,
        {
          id: `m-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          startX: state.activeMeasurement!.startX,
          startY: state.activeMeasurement!.startY,
          endX,
          endY,
          distanceCm,
        },
      ],
      activeMeasurement: null,
    })),

  cancelMeasurement: () => set({ activeMeasurement: null }),

  removeMeasurement: (id) =>
    set((state) => ({
      measurements: state.measurements.filter((m) => m.id !== id),
    })),

  clearMeasurements: () => set({ measurements: [], activeMeasurement: null }),
}));
