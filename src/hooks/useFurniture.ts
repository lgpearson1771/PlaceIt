import { useCallback } from 'react';
import { useFurnitureStore } from '../stores/furnitureStore';
import { useEditorStore } from '../stores/editorStore';
import { generateInstanceId } from '../utils/geometry';
import type { FurnitureDefinition } from '../types/furniture';

export function useFurniture() {
  const { items, addItem, removeItem, updateItem, clearAll } = useFurnitureStore();
  const { selectedFurnitureId, setSelectedFurniture } = useEditorStore();

  const placeFurniture = useCallback(
    (definition: FurnitureDefinition, x: number, y: number) => {
      const instanceId = generateInstanceId();
      addItem({
        instanceId,
        definitionId: definition.id,
        x,
        y,
        rotation: 0,
        scale: 1,
      });
      setSelectedFurniture(instanceId);
      return instanceId;
    },
    [addItem, setSelectedFurniture]
  );

  const deleteFurniture = useCallback(
    (instanceId: string) => {
      removeItem(instanceId);
      if (selectedFurnitureId === instanceId) {
        setSelectedFurniture(null);
      }
    },
    [removeItem, selectedFurnitureId, setSelectedFurniture]
  );

  return {
    items,
    selectedFurnitureId,
    placeFurniture,
    deleteFurniture,
    updateItem,
    clearAll,
    setSelectedFurniture,
  };
}
