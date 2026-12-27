import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Lock, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAdmin, type AdminLoginError } from '@/contexts/AdminContext';

interface AdminLoginProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const inputClass =
  'w-full h-11 rounded-xl bg-neutral-100 dark:bg-neutral-800 border-2 border-transparent focus:border-primary-400 dark:focus:border-primary-600 outline-none transition-all px-3.5 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500';

export default function AdminLogin({ isOpen, onClose, onSuccess }: AdminLoginProps) {
  const { t } = useLanguage();
  const { login } = useAdmin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<AdminLoginError | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    const result = await login(email, password);
    setSubmitting(false);

    if (result === null) {
      setEmail('');
      setPassword('');
      setError(null);
      onSuccess();
    } else {
      setError(result);
      setPassword('');
    }
  };

  const handleClose = () => {
    if (submitting) return;
    setEmail('');
    setPassword('');
    setError(null);
    onClose();
  };

  const errorMessage =
    error === 'not_admin'
      ? t.admin.notAdmin
      : error === 'network'
        ? t.admin.loginError
        : t.admin.wrongCredentials;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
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
            <div className="relative h-24 bg-gradient-to-br from-neutral-800 to-neutral-950 px-5 flex items-end justify-between pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-white" />
                </div>
                <h2 className="font-display text-lg font-bold text-white">{t.admin.login}</h2>
              </div>
              <button
                onClick={handleClose}
                disabled={submitting}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-50 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleSubmit} className="px-5 py-5 space-y-4">
              <div className="flex flex-col items-center gap-2 py-1">
                <div className="w-14 h-14 rounded-2xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center">
                  <Lock className="w-7 h-7 text-neutral-400 dark:text-neutral-500" />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1.5"
                >
                  {t.admin.email}
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  placeholder={t.admin.emailPlaceholder}
                  disabled={submitting}
                  className={inputClass}
                  autoFocus
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1.5"
                >
                  {t.admin.password}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                  placeholder={t.admin.passwordPlaceholder}
                  disabled={submitting}
                  className={inputClass}
                />
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-2 text-error-500 dark:text-error-400"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span className="text-sm font-medium">{errorMessage}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 disabled:opacity-60 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {t.admin.loginBtn}
              </motion.button>

              <p className="text-xs text-center text-neutral-400 dark:text-neutral-600">
                {t.admin.loginHint}
              </p>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
