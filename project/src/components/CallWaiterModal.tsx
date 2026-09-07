import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, BellRing } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTable } from '@/contexts/TableContext';
import { supabase } from '@/lib/supabase';

interface CallWaiterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onToast: (message: string) => void;
}

interface ServiceAction {
  emoji: string;
  labelKey: 'callWaiter' | 'water' | 'utensils' | 'cleanTable';
  toastKey: 'callWaiterToast' | 'waterToast' | 'utensilsToast' | 'cleanTableToast';
  requestType: string;
}

const ACTIONS: ServiceAction[] = [
  { emoji: '🙋\u200d♂️', labelKey: 'callWaiter', toastKey: 'callWaiterToast', requestType: 'call_waiter' },
  { emoji: '💧', labelKey: 'water', toastKey: 'waterToast', requestType: 'water' },
  { emoji: '🍴', labelKey: 'utensils', toastKey: 'utensilsToast', requestType: 'utensils' },
  { emoji: '🧹', labelKey: 'cleanTable', toastKey: 'cleanTableToast', requestType: 'clean_table' },
];

export default function CallWaiterModal({ isOpen, onClose, onToast }: CallWaiterModalProps) {
  const { t } = useLanguage();
  const { tableNumber } = useTable();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const handleClick = async (action: ServiceAction, index: number) => {
    if (activeIndex !== null) return;
    setActiveIndex(index);
    const { error } = await supabase.from('service_requests').insert({
      request_type: action.requestType,
      table_number: tableNumber,
      status: 'pending',
      created_at: new Date().toISOString(),
    });
    onToast(error ? t.callWaiter.requestFailed : t.callWaiter[action.toastKey]);
    setTimeout(() => setActiveIndex(null), 600);
    setTimeout(onClose, 800);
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
            <div className="relative h-20 bg-gradient-to-br from-accent-500 to-accent-700 px-5 flex items-end justify-between pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <BellRing className="w-4.5 h-4.5 text-white" />
                </div>
                <h2 className="font-display text-lg font-bold text-white">{t.callWaiter.title}</h2>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* Body */}
            <div className="px-5 py-5">
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">{t.callWaiter.subtitle}</p>

              <div className="grid grid-cols-2 gap-3">
                {ACTIONS.map((action, index) => {
                  const isActive = activeIndex === index;
                  return (
                    <motion.button
                      key={action.labelKey}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => handleClick(action, index)}
                      className={`flex flex-col items-center justify-center gap-2 h-28 rounded-2xl border-2 transition-all duration-200 ${
                        isActive
                          ? 'border-success-500 bg-success-50 dark:bg-success-900/20'
                          : 'border-neutral-100 dark:border-neutral-700/50 bg-neutral-50 dark:bg-neutral-800 hover:border-primary-300 dark:hover:border-primary-700'
                      }`}
                    >
                      <span className={`text-3xl transition-transform ${isActive ? 'scale-110' : ''}`}>
                        {action.emoji}
                      </span>
                      <span className={`text-sm font-semibold text-center px-2 leading-tight ${
                        isActive
                          ? 'text-success-700 dark:text-success-400'
                          : 'text-neutral-700 dark:text-neutral-200'
                      }`}>
                        {t.callWaiter[action.labelKey]}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
