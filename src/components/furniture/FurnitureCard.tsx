import { useState, useCallback } from 'react';
import type { FurnitureDefinition } from '../../types/furniture';
import { useFurniture } from '../../hooks/useFurniture';

interface FurnitureCardProps {
  item: FurnitureDefinition;
}

export function FurnitureCard({ item }: FurnitureCardProps) {
  const [imgError, setImgError] = useState(false);
  const [justPlaced, setJustPlaced] = useState(false);
  const { placeFurniture } = useFurniture();

  const handleClick = useCallback(() => {
    placeFurniture(item, 400, 300);
    setJustPlaced(true);
    setTimeout(() => setJustPlaced(false), 800);
  }, [item, placeFurniture]);

  const itemColor = item.color ?? '#6B7280';

  return (
    <button
      type="button"
      onClick={handleClick}
      className={
        'flex flex-col items-center gap-1.5 p-2.5 rounded-lg w-full text-left ' +
        'bg-gray-800/30 border ' +
        (justPlaced
          ? 'border-indigo-500/50 bg-indigo-500/[0.08] ring-1 ring-indigo-500/20 '
          : 'border-gray-700/30 hover:bg-gray-800/60 hover:border-gray-600/40 ') +
        'cursor-grab active:cursor-grabbing ' +
        'transition-all duration-150 group select-none'
      }
    >
      {/* thumbnail area */}
      <div
        className="w-full aspect-square rounded-md flex items-center justify-center overflow-hidden relative"
        style={{ backgroundColor: itemColor + '18' }}
      >
        {!imgError ? (
          <img
            src={item.thumbnailPath}
            alt={item.name}
            className="w-3/4 h-3/4 object-contain opacity-80 group-hover:opacity-100 transition-opacity duration-150"
            onError={() => setImgError(true)}
            draggable={false}
          />
        ) : (
          /* fallback: colored rectangle with name */
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="w-8 h-8 rounded-md"
              style={{ backgroundColor: itemColor, opacity: 0.6 }}
            />
          </div>
        )}

        {/* placed flash indicator */}
        {justPlaced && (
          <div className="absolute inset-0 rounded-md bg-indigo-500/10 pointer-events-none animate-pulse" />
        )}
      </div>

      {/* label + dimensions */}
      <div className="text-center w-full">
        <p className="text-[11px] font-medium text-gray-300 truncate">{item.name}</p>
        <p className="text-[9px] text-gray-600">
          {item.dimensions.width} × {item.dimensions.depth} cm
        </p>
      </div>
    </button>
  );
}
