import { motion } from 'framer-motion';
import {
  UtensilsCrossed,
  Croissant,
  CupSoda,
  CakeSlice,
  Cookie,
  Sandwich,
  Beef,
  Pizza,
  Fish,
  Salad,
  Wheat,
  Soup,
  Coffee as CoffeeIcon,
  GlassWater,
  Citrus,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { LucideIcon } from 'lucide-react';

interface CategoryIconsProps {
  categories: string[];
  activeCategory: string;
  onCategoryChange: (cat: string) => void;
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  all: UtensilsCrossed,
  breakfast: Croissant,
  juice: CupSoda,
  cake: CakeSlice,
  mouqeta: Cookie,
  sandwich: Sandwich,
  burgers: Beef,
  club_sandwich: Sandwich,
  pizza: Pizza,
  shiro: Soup,
  rice: Wheat,
  salad: Salad,
  fish: Fish,
  pasta: Wheat,
  fruit_mix: Citrus,
  cold_drinks: GlassWater,
  coffee: CoffeeIcon,
  hot_drinks: CoffeeIcon,
};

export default function CategoryIcons({
  categories,
  activeCategory,
  onCategoryChange,
}: CategoryIconsProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white dark:bg-neutral-900 border-b border-neutral-100 dark:border-neutral-800">
      <div className="max-w-7xl mx-auto px-2 sm:px-6">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide py-3">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat] ?? UtensilsCrossed;
            const isActive = activeCategory === cat;
            const label = t.categories[cat as keyof typeof t.categories] ?? cat;
            return (
              <motion.button
                key={cat}
                whileTap={{ scale: 0.92 }}
                onClick={() => onCategoryChange(cat)}
                className="flex flex-col items-center gap-1.5 shrink-0 w-[72px] sm:w-[80px]"
              >
                <div
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-br from-primary-500 to-primary-600 shadow-lg shadow-primary-500/25'
                      : 'bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                  }`}
                >
                  <Icon
                    className={`w-6 h-6 sm:w-7 sm:h-7 transition-colors ${
                      isActive ? 'text-white' : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  />
                </div>
                <span
                  className={`text-[11px] sm:text-xs font-medium leading-tight text-center line-clamp-1 ${
                    isActive
                      ? 'text-primary-600 dark:text-primary-400'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
