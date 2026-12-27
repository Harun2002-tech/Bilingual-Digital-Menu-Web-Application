import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, Loader2, AlertCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { PaymentFunctionError, ORDER_ID_KEY, verifyChapaPayment } from '@/lib/payments';

type ReturnState = 'verifying' | 'paid' | 'failed' | 'cancelled' | 'not_found' | 'error';

const TX_REF_RE = /^[A-Za-z0-9_-]{1,100}$/;

function readPaymentReference(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    // Accept both the normal key and the HTML-encoded leftover ("amp;tx_ref")
    // that can arrive when the `&` in a multi-param return URL is escaped.
    const rawRef =
      params.get('tx_ref') ??
      params.get('amp;tx_ref') ??
      [...params.entries()].find(([key]) => key.endsWith('tx_ref'))?.[1];
    const txRef = rawRef?.trim() ?? '';
    if (!txRef || !TX_REF_RE.test(txRef)) return null;
    return txRef;
  } catch {
    return null;
  }
}

function clearPaymentParams() {
  try {
    const url = new URL(window.location.href);
    for (const key of [...url.searchParams.keys()]) {
      if (
        key === 'payment' ||
        key === 'tx_ref' ||
        key.endsWith('payment') ||
        key.endsWith('tx_ref')
      ) {
        url.searchParams.delete(key);
      }
    }
    window.history.replaceState({}, '', url.toString());
  } catch {
    // ignore history failures
  }
}

export default function PaymentReturnHandler() {
  const { t } = useLanguage();
  const [txRef, setTxRef] = useState<string | null>(() => readPaymentReference());
  const [state, setState] = useState<ReturnState | null>(() => (readPaymentReference() ? 'verifying' : null));
  const [retryCount, setRetryCount] = useState(0);
  const attemptRef = useRef(0);

  useEffect(() => {
    if (!txRef) return;
    const attempt = ++attemptRef.current;
    setState('verifying');

    verifyChapaPayment(txRef)
      .then((result) => {
        if (attemptRef.current !== attempt) return;

        if (result.paid) {
          if (result.order_id) {
            try {
              localStorage.setItem(ORDER_ID_KEY, result.order_id);
              window.dispatchEvent(new CustomEvent('ours-cafe-order-changed'));
            } catch {
              // ignore storage failures
            }
          }
          clearPaymentParams();
          setState('paid');
          return;
        }

        if (result.payment_status === 'cancelled') {
          clearPaymentParams();
          setState('cancelled');
          return;
        }

        clearPaymentParams();
        setState('failed');
      })
      .catch((error: unknown) => {
        if (attemptRef.current !== attempt) return;
        console.error('Payment verification failed', error);
        if (error instanceof PaymentFunctionError && error.status === 404) {
          clearPaymentParams();
          setState('not_found');
          return;
        }
        setState('error');
      });
  }, [txRef, retryCount]);

  const dismiss = useCallback(() => {
    clearPaymentParams();
    setTxRef(null);
    setState(null);
  }, []);

  const isVerifying = state === 'verifying';

  const content = (() => {
    switch (state) {
      case 'paid':
        return {
          icon: <CheckCircle2 className="w-9 h-9 text-success-600 dark:text-success-400" />,
          iconBg: 'bg-success-50 dark:bg-success-900/30',
          title: t.payment.successTitle,
          desc: t.payment.successDesc,
        };
      case 'cancelled':
        return {
          icon: <XCircle className="w-9 h-9 text-warning-600 dark:text-warning-400" />,
          iconBg: 'bg-warning-50 dark:bg-warning-900/30',
          title: t.payment.cancelledTitle,
          desc: t.payment.cancelledDesc,
        };
      case 'failed':
        return {
          icon: <XCircle className="w-9 h-9 text-error-600 dark:text-error-400" />,
          iconBg: 'bg-error-50 dark:bg-error-900/30',
          title: t.payment.failedTitle,
          desc: t.payment.failedDesc,
        };
      case 'not_found':
        return {
          icon: <AlertCircle className="w-9 h-9 text-error-600 dark:text-error-400" />,
          iconBg: 'bg-error-50 dark:bg-error-900/30',
          title: t.payment.notFoundTitle,
          desc: t.payment.notFoundDesc,
        };
      case 'error':
        return {
          icon: <AlertCircle className="w-9 h-9 text-warning-600 dark:text-warning-400" />,
          iconBg: 'bg-warning-50 dark:bg-warning-900/30',
          title: t.payment.verifyErrorTitle,
          desc: t.payment.verifyError,
        };
      default:
        return {
          icon: <Loader2 className="w-9 h-9 text-primary-600 dark:text-primary-400 animate-spin" />,
          iconBg: 'bg-primary-50 dark:bg-primary-900/30',
          title: t.payment.verifyingTitle,
          desc: t.payment.verifyingDesc,
        };
    }
  })();

  return (
    <AnimatePresence>
      {state && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[75] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl p-6 text-center"
          >
            <div className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${content.iconBg}`}>
              {content.icon}
            </div>
            <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-white mb-1.5">
              {content.title}
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed mb-5">
              {content.desc}
            </p>

            {state === 'error' ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={dismiss}
                  className="h-11 px-4 rounded-xl border border-neutral-200 dark:border-neutral-700 text-sm font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                >
                  {t.actions.close}
                </button>
                <button
                  type="button"
                  onClick={() => setRetryCount((count) => count + 1)}
                  disabled={isVerifying}
                  className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold transition-colors"
                >
                  {t.payment.retry}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={dismiss}
                disabled={isVerifying}
                className="w-full h-11 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {state === 'paid' ? t.payment.continue : t.actions.close}
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
