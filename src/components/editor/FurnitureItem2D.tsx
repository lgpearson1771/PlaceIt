import { useRef, useEffect, useCallback } from 'react';
import { Group, Rect, Text, Transformer } from 'react-konva';
import type Konva from 'konva';
import type { PlacedFurniture } from '../../types/furniture';
import { getFurnitureById } from '../../data/furnitureCatalog';
import { cmToPixels, snapToGrid } from '../../utils/geometry';
import { useFurnitureStore } from '../../stores/furnitureStore';
import { useEditorStore } from '../../stores/editorStore';

/** Blend a hex colour toward red at ~20 % for collision tinting. */
function blendWithRed(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const nr = Math.round(r * 0.8 + 239 * 0.2);
  const ng = Math.round(g * 0.8 + 68 * 0.2);
  const nb = Math.round(b * 0.8 + 68 * 0.2);
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

interface FurnitureItem2DProps {
  item: PlacedFurniture;
  isSelected: boolean;
  isColliding?: boolean;
  onSelect: (instanceId: string) => void;
}

export function FurnitureItem2D({ item, isSelected, isColliding = false, onSelect }: FurnitureItem2DProps) {
  const groupRef = useRef<Konva.Group>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const shiftHeld = useRef(false);
  const updateItem = useFurnitureStore((s) => s.updateItem);
  const gridVisible = useEditorStore((s) => s.gridVisible);
  const gridSize = useEditorStore((s) => s.gridSize);

  const definition = getFurnitureById(item.definitionId);
  if (!definition) return null;

  const widthPx = cmToPixels(definition.dimensions.width);
  const depthPx = cmToPixels(definition.dimensions.depth);
  const color = definition.color ?? '#6B7280';

  // Attach transformer to the group when selected
  useEffect(() => {
    if (isSelected && transformerRef.current && groupRef.current) {
      transformerRef.current.nodes([groupRef.current]);
      transformerRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  // Track Shift key to temporarily disable snap-to-grid
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') shiftHeld.current = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') shiftHeld.current = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const handleDragEnd = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      const shouldSnap = gridVisible && !shiftHeld.current;
      const finalX = shouldSnap ? snapToGrid(e.target.x(), gridSize) : e.target.x();
      const finalY = shouldSnap ? snapToGrid(e.target.y(), gridSize) : e.target.y();
      if (shouldSnap) {
        e.target.x(finalX);
        e.target.y(finalY);
      }
      updateItem(item.instanceId, {
        x: finalX,
        y: finalY,
      });
    },
    [item.instanceId, updateItem, gridVisible, gridSize],
  );

  const handleTransformEnd = useCallback(() => {
    const node = groupRef.current;
    if (!node) return;

    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    // Use the average of scaleX/scaleY for uniform scale
    const newScale = (scaleX + scaleY) / 2;

    // Reset node scale to 1 and persist values to the store
    node.scaleX(1);
    node.scaleY(1);

    const shouldSnap = gridVisible && !shiftHeld.current;
    const finalX = shouldSnap ? snapToGrid(node.x(), gridSize) : node.x();
    const finalY = shouldSnap ? snapToGrid(node.y(), gridSize) : node.y();
    if (shouldSnap) {
      node.x(finalX);
      node.y(finalY);
    }

    updateItem(item.instanceId, {
      x: finalX,
      y: finalY,
      rotation: node.rotation(),
      scale: item.scale * newScale,
    });
  }, [item.instanceId, item.scale, updateItem, gridVisible, gridSize]);

  const handleClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      e.cancelBubble = true;
      onSelect(item.instanceId);
    },
    [item.instanceId, onSelect],
  );

  const scaledWidth = widthPx * item.scale;
  const scaledHeight = depthPx * item.scale;

  // Font size scales with the item but clamped to a reasonable range
  const fontSize = Math.max(8, Math.min(14, scaledHeight * 0.15));

  return (
    <>
      <Group
        ref={groupRef}
        x={item.x}
        y={item.y}
        rotation={item.rotation}
        // Offset to center so rotation pivots around center
        offsetX={scaledWidth / 2}
        offsetY={scaledHeight / 2}
        draggable
        onClick={handleClick}
        onTap={handleClick}
        onDragEnd={handleDragEnd}
        onTransformEnd={handleTransformEnd}
      >
        {/* Furniture rectangle */}
        <Rect
          width={scaledWidth}
          height={scaledHeight}
          fill={isColliding ? blendWithRed(color) : color}
          opacity={0.7}
          cornerRadius={3}
          stroke={isColliding ? '#EF4444' : isSelected ? '#6366F1' : '#374151'}
          strokeWidth={isColliding ? 2 : isSelected ? 2 : 1}
        />

        {/* Name label */}
        <Text
          text={definition.name}
          width={scaledWidth}
          height={scaledHeight}
          align="center"
          verticalAlign="middle"
          fontSize={fontSize}
          fill="#fff"
          listening={false}
        />

        {/* Dimension label (visible only when selected) */}
        {isSelected && (() => {
          const dimText = `${definition.dimensions.width} × ${definition.dimensions.depth} cm`;
          const dimFontSize = 10;
          const dimPadX = 6;
          const dimPadY = 3;
          const estTextWidth = dimText.length * dimFontSize * 0.55;
          const bgWidth = estTextWidth + dimPadX * 2;
          const bgHeight = dimFontSize + dimPadY * 2;
          return (
            <Group
              x={(scaledWidth - bgWidth) / 2}
              y={scaledHeight + 5}
              listening={false}
            >
              <Rect
                width={bgWidth}
                height={bgHeight}
                fill="rgba(0,0,0,0.7)"
                cornerRadius={3}
              />
              <Text
                text={dimText}
                width={bgWidth}
                height={bgHeight}
                align="center"
                verticalAlign="middle"
                fontSize={dimFontSize}
                fill="#fff"
              />
            </Group>
          );
        })()}
      </Group>

      {isSelected && (
        <Transformer
          ref={transformerRef}
          rotateEnabled
          enabledAnchors={[
            'top-left',
            'top-right',
            'bottom-left',
            'bottom-right',
          ]}
          boundBoxFunc={(_oldBox, newBox) => {
            // Enforce minimum size
            if (Math.abs(newBox.width) < 20 || Math.abs(newBox.height) < 20) {
              return _oldBox;
            }
            return newBox;
          }}
          rotateAnchorOffset={20}
          anchorSize={8}
          anchorCornerRadius={2}
          anchorStroke="#6366F1"
          anchorFill="#fff"
          borderStroke="#6366F1"
          borderStrokeWidth={1.5}
        />
      )}
    </>
  );
}
