import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, SlidersHorizontal, Check } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export type PriceRange = 'all' | '0-100' | '101-200' | '200+';

interface PriceFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeRange: PriceRange;
  onApply: (range: PriceRange) => void;
}

export default function PriceFilterModal({
  isOpen,
  onClose,
  activeRange,
  onApply,
}: PriceFilterModalProps) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState<PriceRange>(activeRange);

  useEffect(() => {
    if (isOpen) setSelected(activeRange);
  }, [isOpen, activeRange]);

  const ranges: { key: PriceRange; label: string }[] = [
    { key: 'all', label: t.priceFilter.all },
    { key: '0-100', label: t.priceFilter.range1 },
    { key: '101-200', label: t.priceFilter.range2 },
    { key: '200+', label: t.priceFilter.range3 },
  ];

  const handleApply = () => {
    onApply(selected);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="relative h-20 bg-gradient-to-br from-primary-500 to-primary-700 px-5 flex items-end justify-between pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <SlidersHorizontal className="w-4.5 h-4.5 text-white" />
                </div>
                <h2 className="font-display text-lg font-bold text-white">{t.priceFilter.title}</h2>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* Body */}
            <div className="px-5 py-5 space-y-3">
              <p className="text-sm text-neutral-500 dark:text-neutral-400">{t.priceFilter.subtitle}</p>

              <div className="grid grid-cols-2 gap-2.5">
                {ranges.map((range) => {
                  const isActive = selected === range.key;
                  return (
                    <motion.button
                      key={range.key}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setSelected(range.key)}
                      className={`relative flex items-center justify-center gap-2 h-14 rounded-2xl text-sm font-semibold transition-all ${
                        isActive
                          ? 'bg-primary-600 text-white shadow-md shadow-primary-500/25'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                      }`}
                    >
                      {isActive && <Check className="w-4 h-4" strokeWidth={2.5} />}
                      {range.label}
                    </motion.button>
                  );
                })}
              </div>

              {/* Apply button */}
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={handleApply}
                className="w-full h-12 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm flex items-center justify-center transition-colors shadow-lg shadow-primary-500/20 mt-2"
              >
                {t.priceFilter.apply}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
