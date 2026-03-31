import { Armchair } from 'lucide-react';
import { FurnitureLibrary } from './FurnitureLibrary';
import { CustomUpload } from './CustomUpload';

export function FurnitureSidebar() {
  return (
    <div className="flex flex-col h-full">
      {/* ─── Header ─── */}
      <div className="px-3 pt-2.5 pb-1 flex items-center gap-2">
        <Armchair size={14} className="text-indigo-400" />
        <span className="text-xs font-semibold text-gray-300 tracking-wide uppercase">
          Furniture
        </span>
      </div>

      {/* ─── Library (search + pills + grid — scrollable) ─── */}
      <FurnitureLibrary />

      {/* ─── Divider ─── */}
      <div className="px-3">
        <div className="border-t border-gray-800/60" />
      </div>

      {/* ─── Custom upload CTA ─── */}
      <CustomUpload />
    </div>
  );
}
