import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Wifi, Copy, Check, UserRound } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface FreeWiFiModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const WIFI_PASSWORD = '0000';
const WIFI_NETWORK = 'OursCafe_Guest';

export default function FreeWiFiModal({ isOpen, onClose }: FreeWiFiModalProps) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const copyPassword = () => {
    navigator.clipboard.writeText(WIFI_PASSWORD);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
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
            <div className="relative h-24 bg-gradient-to-br from-secondary-500 to-secondary-700 px-5 flex items-end justify-between pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <Wifi className="w-5 h-5 text-white" />
                </div>
                <h2 className="font-display text-lg font-bold text-white">{t.wifi.title}</h2>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* Body */}
            <div className="px-5 py-5 space-y-4">
              {/* Network */}
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800">
                <Wifi className="w-5 h-5 text-secondary-600 dark:text-secondary-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-neutral-400 dark:text-neutral-500">{t.wifi.network}</p>
                  <p className="font-semibold text-sm text-neutral-900 dark:text-white truncate">{WIFI_NETWORK}</p>
                </div>
              </div>

              {/* Ask waiter instruction */}
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800">
                <UserRound className="w-5 h-5 text-primary-600 dark:text-primary-400 shrink-0" />
                <div>
                  <p className="text-xs text-neutral-400 dark:text-neutral-500">{t.wifi.askWaiter}</p>
                  <p className="font-semibold text-sm text-neutral-900 dark:text-white">{t.wifi.askWaiterHint}</p>
                </div>
              </div>

              {/* Password */}
              <div className="p-4 rounded-2xl bg-secondary-50 dark:bg-secondary-900/20 border border-secondary-200 dark:border-secondary-800/40">
                <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-2">{t.wifi.password}</p>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-2xl font-bold tracking-[0.3em] text-neutral-900 dark:text-white">
                    {WIFI_PASSWORD}
                  </span>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={copyPassword}
                    className={`flex items-center gap-1.5 h-10 px-4 rounded-xl text-sm font-semibold transition-all ${
                      copied
                        ? 'bg-success-500 text-white'
                        : 'bg-secondary-600 text-white hover:bg-secondary-700 shadow-md shadow-secondary-500/20'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4" strokeWidth={2.5} />
                        {t.wifi.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" strokeWidth={2.5} />
                        {t.wifi.copyPassword}
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
