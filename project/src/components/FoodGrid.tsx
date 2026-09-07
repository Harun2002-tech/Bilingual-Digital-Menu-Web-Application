import { motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import FoodCard from '@/components/FoodCard';
import type { MenuItem } from '@/types';

interface FoodGridProps {
  items: MenuItem[];
}

export default function FoodGrid({ items }: FoodGridProps) {
  const { t } = useLanguage();

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4">
          <ShoppingBag className="w-8 h-8 text-neutral-300 dark:text-neutral-600" />
        </div>
        <p className="text-neutral-400 dark:text-neutral-500 text-sm font-medium">{t.noResults}</p>
        <p className="text-neutral-400 dark:text-neutral-600 text-xs mt-1">{t.noResultsHint}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {items.map((item, index) => (
        <FoodCard key={item.id} item={item} index={index} />
      ))}
    </div>
  );
}

export function FoodGridSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl overflow-hidden bg-white dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700/50"
        >
          <div className="h-36 sm:h-44 shimmer-bg" />
          <div className="p-3.5 space-y-2">
            <div className="h-4 shimmer-bg rounded w-3/4" />
            <div className="h-3 shimmer-bg rounded w-full" />
            <div className="flex justify-between items-center pt-1">
              <div className="h-5 shimmer-bg rounded w-12" />
              <div className="h-9 w-20 shimmer-bg rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function FoodGridError({ message }: { message: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <p className="text-error-500 dark:text-error-400 text-sm font-medium">{message}</p>
    </motion.div>
  );
}
