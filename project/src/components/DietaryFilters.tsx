import { motion } from 'framer-motion';
import { Globe } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Diet } from '@/types';

interface DietaryFiltersProps {
  activeDiet: Diet;
  onDietChange: (diet: Diet) => void;
}

export default function DietaryFilters({ activeDiet, onDietChange }: DietaryFiltersProps) {
  const { lang, t, toggleLang } = useLanguage();

  const dietOptions: { key: Diet; emoji: string }[] = [
    { key: 'all', emoji: '' },
    { key: 'fasting', emoji: '🌱' },
    { key: 'non_fasting', emoji: '🍗' },
  ];

  return (
    <div className="flex items-center gap-2 py-3 px-4 sm:px-6 max-w-7xl mx-auto">
      <div className="flex gap-2 overflow-x-auto scrollbar-hide">
        {dietOptions.map((option) => {
          const isActive = activeDiet === option.key;
          const label = t.diet[option.key];
          return (
            <motion.button
              key={option.key}
              whileTap={{ scale: 0.95 }}
              onClick={() => onDietChange(option.key)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 ${
                isActive
                  ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
            >
              {option.emoji && <span className="text-xs">{option.emoji}</span>}
              {label}
            </motion.button>
          );
        })}
      </div>

      {/* Language switcher */}
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={toggleLang}
        className="ml-auto shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 hover:bg-primary-100 dark:hover:bg-primary-900/50 transition-colors"
      >
        <Globe className="w-4 h-4" />
        <span className="text-sm font-semibold">
          {lang === 'en' ? '🇪🇹 አማ' : '🇬🇧 EN'}
        </span>
      </motion.button>
    </div>
  );
}
