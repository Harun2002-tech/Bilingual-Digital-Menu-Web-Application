import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Check } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCart } from '@/contexts/CartContext';
import type { MenuItem } from '@/types';

interface FoodCardProps {
  item: MenuItem;
  index: number;
}

export default function FoodCard({ item, index }: FoodCardProps) {
  const { lang, t } = useLanguage();
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const name = lang === 'en' ? item.name_en : item.name_am;
  const description = lang === 'en' ? item.description_en : item.description_am;
  const badge = lang === 'en' ? item.badge_en : item.badge_am;

  const handleAdd = () => {
    addItem(item);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.3), duration: 0.35 }}
      className="group rounded-2xl overflow-hidden bg-white dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700/50 shadow-sm hover:shadow-lg hover:shadow-neutral-200/60 dark:hover:shadow-black/30 transition-all duration-300 hover:-translate-y-0.5"
    >
      <div className="relative h-36 sm:h-44 overflow-hidden">
        <img
          src={item.image_url}
          alt={name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {badge && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-white/90 dark:bg-neutral-900/80 backdrop-blur-sm text-primary-700 dark:text-primary-400 text-[11px] font-semibold shadow-sm">
            {badge}
          </span>
        )}
      </div>

      <div className="p-3 sm:p-3.5">
        <h3 className="font-semibold text-neutral-900 dark:text-white text-sm sm:text-base leading-snug line-clamp-1 mb-1">
          {name}
        </h3>
        <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 line-clamp-2 mb-3 leading-relaxed">
          {description}
        </p>

        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-bold text-neutral-900 dark:text-white">{item.price}</span>
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{t.currency}</span>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleAdd}
            className={`flex items-center gap-1 h-9 px-3 rounded-xl text-sm font-semibold transition-all ${
              added
                ? 'bg-success-500 text-white'
                : 'bg-primary-600 text-white hover:bg-primary-700 shadow-md shadow-primary-500/20'
            }`}
          >
            {added ? (
              <>
                <Check className="w-4 h-4" strokeWidth={2.5} />
                {t.actions.added}
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" strokeWidth={2.5} />
                {t.actions.add}
              </>
            )}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
