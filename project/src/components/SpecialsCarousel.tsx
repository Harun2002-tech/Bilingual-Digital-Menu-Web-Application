import { useRef } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Plus, Star } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCart } from '@/contexts/CartContext';
import type { MenuItem } from '@/types';

interface SpecialsCarouselProps {
  items: MenuItem[];
}

export default function SpecialsCarousel({ items }: SpecialsCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { lang, t } = useLanguage();
  const { addItem } = useCart();

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const amount = 300;
    scrollRef.current.scrollBy({ left: dir === 'left' ? -amount : amount, behavior: 'smooth' });
  };

  if (items.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5">
      <div className="flex items-end justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <Star className="w-5 h-5 text-primary-500 fill-primary-500" />
            <h2 className="font-display text-lg sm:text-2xl font-bold text-neutral-900 dark:text-white">
              {t.specials.title}
            </h2>
          </div>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 hidden sm:block">{t.specials.subtitle}</p>
        </div>
        <div className="hidden sm:flex gap-2">
          <button
            onClick={() => scroll('left')}
            className="w-9 h-9 rounded-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-neutral-600 dark:text-neutral-300" />
          </button>
          <button
            onClick={() => scroll('right')}
            className="w-9 h-9 rounded-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-neutral-600 dark:text-neutral-300" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory"
      >
        {items.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(index * 0.06, 0.3), duration: 0.4 }}
            className="shrink-0 w-[260px] sm:w-[300px] snap-center"
          >
            <div className="group relative rounded-2xl overflow-hidden bg-white dark:bg-neutral-800 shadow-md shadow-neutral-200/50 dark:shadow-black/20 border border-neutral-100 dark:border-neutral-700/50 hover:shadow-lg transition-shadow">
              <div className="relative h-40 sm:h-44 overflow-hidden">
                <img
                  src={item.image_url}
                  alt={lang === 'en' ? item.name_en : item.name_am}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                {(lang === 'en' ? item.badge_en : item.badge_am) && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-primary-500 text-white text-xs font-semibold shadow-md">
                    {lang === 'en' ? item.badge_en : item.badge_am}
                  </span>
                )}
                <div className="absolute bottom-3 left-3 flex items-baseline gap-1">
                  <span className="text-xl sm:text-2xl font-bold text-white drop-shadow-lg">
                    {item.price}
                  </span>
                  <span className="text-sm font-medium text-white/90">{t.currency}</span>
                </div>
              </div>

              <div className="p-3.5">
                <h3 className="font-semibold text-neutral-900 dark:text-white text-sm sm:text-base leading-snug mb-1 line-clamp-1">
                  {lang === 'en' ? item.name_en : item.name_am}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 line-clamp-2 mb-3 leading-relaxed">
                  {lang === 'en' ? item.description_en : item.description_am}
                </p>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => addItem(item)}
                  className="w-full h-10 rounded-xl bg-primary-50 dark:bg-primary-900/30 hover:bg-primary-100 dark:hover:bg-primary-900/50 text-primary-700 dark:text-primary-400 font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" strokeWidth={2.5} />
                  {t.actions.add}
                </motion.button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
