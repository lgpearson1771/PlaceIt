import { useState, useMemo } from 'react';
import { Search, X, Armchair } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { furnitureCatalog, categories } from '../../data/furnitureCatalog';
import type { FurnitureDefinition } from '../../types/furniture';
import { FurnitureCard } from './FurnitureCard';

export function FurnitureLibrary() {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<
    FurnitureDefinition['category'] | 'all'
  >('all');

  const filteredItems = useMemo(() => {
    return furnitureCatalog.filter((item) => {
      const matchCategory =
        activeCategory === 'all' || item.category === activeCategory;
      const matchSearch = item.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [searchQuery, activeCategory]);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* ─── Search bar ─── */}
      <div className="px-3 pt-3 pb-2">
        <div className="relative">
          <Search
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
          />
          <input
            type="text"
            placeholder={t('sidebar.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={
              'w-full h-8 pl-8 pr-8 rounded-lg text-xs bg-gray-800/70 ' +
              'border border-gray-700/50 text-gray-200 placeholder:text-gray-500 ' +
              'focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 ' +
              'transition-colors duration-150'
            }
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-gray-500 hover:text-gray-300 hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* ─── Category pills ─── */}
      <div className="px-3 pb-2 flex flex-wrap gap-1">
        <CategoryPill
          label={t('sidebar.allCategory')}
          active={activeCategory === 'all'}
          onClick={() => setActiveCategory('all')}
        />
        {categories.map((cat) => (
          <CategoryPill
            key={cat.id}
            label={cat.label}
            active={activeCategory === cat.id}
            onClick={() => setActiveCategory(cat.id)}
          />
        ))}
      </div>

      {/* ─── Furniture grid ─── */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 scrollbar-thin">
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500 text-xs gap-2">
            <Armchair size={28} strokeWidth={1.5} />
            <span>{t('sidebar.noItems')}</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5">
            {filteredItems.map((item) => (
              <FurnitureCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Category pill sub-component ─── */

function CategoryPill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors duration-150 cursor-pointer ' +
        (active
          ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
          : 'text-gray-500 hover:text-gray-300 hover:bg-white/[0.04] border border-transparent')
      }
    >
      {label}
    </button>
  );
}
