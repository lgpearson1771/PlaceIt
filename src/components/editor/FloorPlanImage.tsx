import { useEffect, useRef, useState } from 'react';
import { Image as KonvaImage } from 'react-konva';
import { useEditorStore } from '../../stores/editorStore';

interface FloorPlanImageProps {
  stageWidth: number;
  stageHeight: number;
}

export function FloorPlanImage({ stageWidth, stageHeight }: FloorPlanImageProps) {
  const floorPlanImage = useEditorStore((s) => s.floorPlanImage);
  const floorPlanWidth = useEditorStore((s) => s.floorPlanWidth);
  const floorPlanHeight = useEditorStore((s) => s.floorPlanHeight);
  const floorPlanOffsetX = useEditorStore((s) => s.floorPlanOffsetX);
  const floorPlanOffsetY = useEditorStore((s) => s.floorPlanOffsetY);
  const floorPlanScale = useEditorStore((s) => s.floorPlanScale);
  const setFloorPlanLayout = useEditorStore((s) => s.setFloorPlanLayout);

  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const layoutComputedRef = useRef(false);

  // Load the image element
  useEffect(() => {
    let cancelled = false;
    if (!floorPlanImage) {
      setImage(null);
      layoutComputedRef.current = false;
      return;
    }
    const img = new window.Image();
    img.src = floorPlanImage;
    img.onload = () => {
      if (!cancelled) setImage(img);
    };
    return () => {
      cancelled = true;
    };
  }, [floorPlanImage]);

  // Compute layout ONCE when image loads and container size is available
  useEffect(() => {
    if (layoutComputedRef.current) return;
    if (!image || !floorPlanWidth || !floorPlanHeight || !stageWidth || !stageHeight) return;

    const padding = 40;
    const availW = stageWidth - padding * 2;
    const availH = stageHeight - padding * 2;
    const scale = Math.min(availW / floorPlanWidth, availH / floorPlanHeight);
    const w = floorPlanWidth * scale;
    const h = floorPlanHeight * scale;
    const offsetX = (stageWidth - w) / 2;
    const offsetY = (stageHeight - h) / 2;

    setFloorPlanLayout(offsetX, offsetY, scale);
    layoutComputedRef.current = true;
  }, [image, floorPlanWidth, floorPlanHeight, stageWidth, stageHeight, setFloorPlanLayout]);

  if (!image) return null;

  const width = floorPlanWidth * floorPlanScale;
  const height = floorPlanHeight * floorPlanScale;

  return <KonvaImage image={image} x={floorPlanOffsetX} y={floorPlanOffsetY} width={width} height={height} />;
}
