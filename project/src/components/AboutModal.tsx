import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  User,
  Landmark,
  Phone,
  Clock,
  Music2,
  Copy,
  Check,
} from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AboutModal({ isOpen, onClose }: AboutModalProps) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const accountNumber = t.about.accountNumberValue;

  const copyAccount = () => {
    navigator.clipboard.writeText(accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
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
              className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
            >
              {/* Header */}
              <div className="relative h-28 bg-gradient-to-br from-primary-500 to-primary-700 px-6 flex items-end justify-between pb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">{t.about.title}</h2>
                  <p className="text-sm text-white/80">{t.brand}</p>
                </div>
                <button
                  onClick={onClose}
                  className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
              </div>

              {/* Body */}
              <div className="px-6 py-5 space-y-5">
                {/* Owner */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center shrink-0">
                    <User className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500">{t.about.owner}</p>
                    <p className="font-semibold text-neutral-900 dark:text-white">{t.about.ownerName}</p>
                  </div>
                </div>

                {/* Bank info */}
                <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700/50 space-y-3">
                  <div className="flex items-center gap-2">
                    <Landmark className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                    <p className="font-semibold text-sm text-neutral-700 dark:text-neutral-200">{t.about.bankTitle}</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-0.5">{t.about.accountName}</p>
                    <p className="font-medium text-neutral-800 dark:text-neutral-200 text-sm">{t.about.accountNameValue}</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-0.5">{t.about.accountNumber}</p>
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-neutral-900 dark:text-white tracking-wide">{accountNumber}</p>
                      <button
                        onClick={copyAccount}
                        className="w-7 h-7 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 flex items-center justify-center transition-colors"
                      >
                        {copied ? (
                          <Check className="w-3.5 h-3.5 text-success-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Phone */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                    <p className="font-semibold text-sm text-neutral-700 dark:text-neutral-200">{t.about.phone}</p>
                  </div>
                  <div className="flex flex-col gap-1 pl-6">
                    <a
                      href={`tel:${t.about.phone1.replace(/\s/g, '')}`}
                      className="text-sm text-neutral-800 dark:text-neutral-200 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                    >
                      {t.about.phone1}
                    </a>
                    <a
                      href={`tel:${t.about.phone2.replace(/\s/g, '')}`}
                      className="text-sm text-neutral-800 dark:text-neutral-200 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                    >
                      {t.about.phone2}
                    </a>
                  </div>
                </div>

                {/* Working hours */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-secondary-50 dark:bg-secondary-900/30 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-secondary-600 dark:text-secondary-400" />
                  </div>
                  <div>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500">{t.about.workingHours}</p>
                    <p className="font-medium text-neutral-800 dark:text-neutral-200 text-sm">{t.about.workingHoursValue}</p>
                  </div>
                </div>

                {/* Social */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-neutral-900 dark:bg-neutral-700 flex items-center justify-center shrink-0">
                    <Music2 className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500">{t.about.social}</p>
                    <a
                      href="https://www.tiktok.com/@ourscafe"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-neutral-800 dark:text-neutral-200 text-sm hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                    >
                      @{t.about.tiktok.toLowerCase()}ourscafe
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
