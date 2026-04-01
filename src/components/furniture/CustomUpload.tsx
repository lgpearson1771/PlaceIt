import { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CustomUploadModal } from './CustomUploadModal';

export function CustomUpload() {
  const { t } = useTranslation();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="px-3 pb-3">
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className={
          'w-full flex flex-col items-center gap-2 py-4 px-3 rounded-lg ' +
          'border border-dashed border-gray-700/60 ' +
          'bg-gray-800/20 hover:bg-gray-800/40 hover:border-indigo-500/30 ' +
          'transition-all duration-200 cursor-pointer group'
        }
      >
        <div
          className={
            'w-9 h-9 rounded-lg bg-gray-800/60 border border-gray-700/40 ' +
            'flex items-center justify-center ' +
            'group-hover:border-indigo-500/30 group-hover:bg-indigo-600/10 ' +
            'transition-colors duration-200'
          }
        >
          <ImagePlus
            size={18}
            className="text-gray-500 group-hover:text-indigo-400 transition-colors duration-200"
          />
        </div>
        <div className="text-center">
          <p className="text-[11px] font-medium text-gray-400 group-hover:text-gray-300 transition-colors">
            {t('customUpload.title')}
          </p>
          <p className="text-[9px] text-gray-600 mt-0.5">
            {t('customUpload.description')}
          </p>
        </div>
      </button>

      <CustomUploadModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
