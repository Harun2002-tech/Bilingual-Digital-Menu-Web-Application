import { useEffect, useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CreditCard, Lock, Loader2, ShieldCheck } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTable } from '@/contexts/TableContext';
import { initializeChapaPayment, ORDER_ID_KEY } from '@/lib/payments';

interface ChapaCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  'w-full h-11 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3.5 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-primary-500/40 focus:border-primary-400 transition-colors';

function isValidPhone(value: string): boolean {
  const digits = value.replace(/[^\d]/g, '');
  return /^[+\d\s()-]+$/.test(value) && digits.length >= 7 && digits.length <= 15;
}

export default function ChapaCheckoutModal({ isOpen, onClose }: ChapaCheckoutModalProps) {
  const { items, totalPrice, totalItems, clearCart, closeCart } = useCart();
  const { lang, t } = useLanguage();
  const { tableNumber } = useTable();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) setError(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (items.length === 0) {
      setError(t.cart.empty);
      return;
    }

    const trimmedName = name.replace(/\s+/g, ' ').trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setError(t.payment.validationName);
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      setError(t.payment.validationEmail);
      return;
    }
    if (trimmedPhone && !isValidPhone(trimmedPhone)) {
      setError(t.payment.validationPhone);
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const result = await initializeChapaPayment({
        items: items.map((item) => ({ id: item.id, quantity: item.quantity })),
        customer_name: trimmedName,
        customer_email: trimmedEmail,
        ...(trimmedPhone ? { customer_phone: trimmedPhone } : {}),
        table_number: tableNumber,
        lang,
        return_path: window.location.pathname || '/',
      });

      try {
        localStorage.setItem(ORDER_ID_KEY, result.order_id);
        window.dispatchEvent(new CustomEvent('ours-cafe-order-changed'));
      } catch {
        // ignore storage failures
      }

      clearCart();
      closeCart();
      window.location.assign(result.checkout_url);
    } catch (err) {
      console.error('Failed to start Chapa payment', err);
      setError(t.payment.startError);
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            if (!submitting) onClose();
          }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.97 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className="w-full sm:max-w-md bg-white dark:bg-neutral-900 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col"
          >
            <div className="relative shrink-0 bg-gradient-to-br from-primary-500 to-primary-700 px-5 pt-5 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-white leading-tight">
                    {t.payment.payTitle}
                  </h2>
                  <p className="text-[11px] text-white/80">{t.payment.paySubtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                aria-label={t.actions.close}
                className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 disabled:opacity-50 flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
              <div className="flex items-center justify-between rounded-2xl bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-900/40 px-4 py-3">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  {t.payment.totalToPay} · {totalItems} {totalItems === 1 ? t.cart.item : t.cart.items}
                </span>
                <span className="text-lg font-bold text-primary-700 dark:text-primary-300">
                  {totalPrice} {t.currency}
                </span>
              </div>

              <div>
                <label htmlFor="chapa-name" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200 mb-1.5">
                  {t.payment.fullName}
                </label>
                <input
                  id="chapa-name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={t.payment.fullNamePlaceholder}
                  className={inputClass}
                  disabled={submitting}
                />
              </div>

              <div>
                <label htmlFor="chapa-email" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200 mb-1.5">
                  {t.payment.email}
                </label>
                <input
                  id="chapa-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={t.payment.emailPlaceholder}
                  className={inputClass}
                  disabled={submitting}
                />
              </div>

              <div>
                <label htmlFor="chapa-phone" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200 mb-1.5">
                  {t.payment.phone}{' '}
                  <span className="font-normal text-neutral-400 dark:text-neutral-500">
                    ({t.payment.optional})
                  </span>
                </label>
                <input
                  id="chapa-phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  maxLength={20}
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={t.payment.phonePlaceholder}
                  className={inputClass}
                  disabled={submitting}
                />
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 px-3 py-2.5">
                <Lock className="w-3.5 h-3.5 text-success-600 dark:text-success-400 mt-0.5 shrink-0" />
                <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                  {t.payment.secureNote}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800/50 px-3 py-2.5 text-xs font-medium text-error-700 dark:text-error-400"
                >
                  {error}
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="h-12 px-4 rounded-xl border border-neutral-200 dark:border-neutral-700 text-sm font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-50 transition-colors"
                >
                  {t.payment.cancel}
                </button>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={submitting || items.length === 0}
                  className="flex-1 h-12 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary-600/20 transition-colors"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {t.payment.processing}
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      {t.payment.payNow}
                    </>
                  )}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
