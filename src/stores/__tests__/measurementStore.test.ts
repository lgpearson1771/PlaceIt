import { useMeasurementStore } from '../measurementStore';

describe('measurementStore', () => {
  beforeEach(() => {
    useMeasurementStore.setState({ measurements: [], activeMeasurement: null });
  });

  describe('startMeasurement', () => {
    it('sets activeMeasurement with start coordinates', () => {
      useMeasurementStore.getState().startMeasurement(100, 200);
      expect(useMeasurementStore.getState().activeMeasurement).toEqual({
        startX: 100,
        startY: 200,
      });
    });
  });

  describe('completeMeasurement', () => {
    it('adds to measurements array and clears activeMeasurement', () => {
      useMeasurementStore.getState().startMeasurement(0, 0);
      useMeasurementStore.getState().completeMeasurement(100, 0, 50);

      const state = useMeasurementStore.getState();
      expect(state.activeMeasurement).toBeNull();
      expect(state.measurements).toHaveLength(1);
      expect(state.measurements[0]).toMatchObject({
        startX: 0,
        startY: 0,
        endX: 100,
        endY: 0,
        distanceCm: 50,
      });
      expect(state.measurements[0].id).toBeTruthy();
    });

    it('accumulates multiple measurements', () => {
      useMeasurementStore.getState().startMeasurement(0, 0);
      useMeasurementStore.getState().completeMeasurement(10, 0, 5);

      useMeasurementStore.getState().startMeasurement(20, 20);
      useMeasurementStore.getState().completeMeasurement(30, 20, 5);

      expect(useMeasurementStore.getState().measurements).toHaveLength(2);
    });
  });

  describe('cancelMeasurement', () => {
    it('clears activeMeasurement without adding to measurements', () => {
      useMeasurementStore.getState().startMeasurement(10, 20);
      useMeasurementStore.getState().cancelMeasurement();

      const state = useMeasurementStore.getState();
      expect(state.activeMeasurement).toBeNull();
      expect(state.measurements).toHaveLength(0);
    });
  });

  describe('removeMeasurement', () => {
    it('removes a measurement by id', () => {
      useMeasurementStore.getState().startMeasurement(0, 0);
      useMeasurementStore.getState().completeMeasurement(10, 0, 5);

      useMeasurementStore.getState().startMeasurement(20, 20);
      useMeasurementStore.getState().completeMeasurement(30, 20, 5);

      const id = useMeasurementStore.getState().measurements[0].id;
      useMeasurementStore.getState().removeMeasurement(id);

      expect(useMeasurementStore.getState().measurements).toHaveLength(1);
      expect(useMeasurementStore.getState().measurements[0].id).not.toBe(id);
    });

    it('is a no-op for nonexistent id', () => {
      useMeasurementStore.getState().startMeasurement(0, 0);
      useMeasurementStore.getState().completeMeasurement(10, 0, 5);

      useMeasurementStore.getState().removeMeasurement('nonexistent');
      expect(useMeasurementStore.getState().measurements).toHaveLength(1);
    });
  });

  describe('clearMeasurements', () => {
    it('empties measurements array and clears activeMeasurement', () => {
      useMeasurementStore.getState().startMeasurement(0, 0);
      useMeasurementStore.getState().completeMeasurement(10, 0, 5);
      useMeasurementStore.getState().startMeasurement(50, 50);

      useMeasurementStore.getState().clearMeasurements();

      const state = useMeasurementStore.getState();
      expect(state.measurements).toEqual([]);
      expect(state.activeMeasurement).toBeNull();
    });
  });
});
