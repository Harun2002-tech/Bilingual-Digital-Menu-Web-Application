import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, Send, CreditCard } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTable } from '@/contexts/TableContext';
import ChapaCheckoutModal from '@/components/ChapaCheckoutModal';

const WHATSAPP_NUMBER = '251990348484';
const ORDER_ID_KEY = 'ours_cafe_last_order_id';

export default function CartDrawer() {
  const { items, isOpen, closeCart, increaseQty, decreaseQty, removeItem, clearCart, totalPrice, totalItems, submitOrder } = useCart();
  const { lang, t } = useLanguage();
  const { tableNumber } = useTable();
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const sendWhatsAppOrder = async () => {
    if (items.length === 0) return;
    const orderId = await submitOrder();
    if (orderId) {
      try {
        localStorage.setItem(ORDER_ID_KEY, orderId);
        window.dispatchEvent(new CustomEvent('ours-cafe-order-changed'));
      } catch { /* ignore */ }
    }
    const itemList = items
      .map((item, i) => {
        const name = lang === 'en' ? item.name_en : item.name_am;
        return `${i + 1}. ${name} x${item.quantity} - ${item.price * item.quantity} ${t.currency}`;
      })
      .join('\n');
    const tableLine = tableNumber
      ? (lang === 'en' ? `\n📍 Table: ${tableNumber}` : `\n📍 ጠረጴዛ: ${tableNumber}`)
      : '';
    const message =
      lang === 'en'
        ? `Hello Ours Cafe! I'd like to order:${tableLine}\n\n${itemList}\n\nTotal: ${totalPrice} ${t.currency}\n\nThank you!`
        : `"ሰላም አወርስ ካፌ! ማዘዝ እፈልጋለሁ።:${tableLine}\n\n${itemList}\n\nጠቅላላ: ${totalPrice} ${t.currency}\n\nአመሰግናለሁ!`;
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:w-[420px] bg-white dark:bg-neutral-900 z-50 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                <h2 className="font-bold text-lg text-neutral-900 dark:text-white">{t.cart.title}</h2>
                {totalItems > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-400 text-xs font-semibold">
                    {totalItems} {totalItems === 1 ? t.cart.item : t.cart.items}
                  </span>
                )}
              </div>
              <button
                onClick={closeCart}
                className="w-9 h-9 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
              </button>
            </div>

            {/* Items */}
            {items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
                <div className="w-20 h-20 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4">
                  <ShoppingBag className="w-10 h-10 text-neutral-300 dark:text-neutral-600" />
                </div>
                <p className="font-semibold text-neutral-700 dark:text-neutral-200 mb-1">{t.cart.empty}</p>
                <p className="text-sm text-neutral-400 dark:text-neutral-500 mb-4">{t.cart.emptyHint}</p>
                <button
                  onClick={closeCart}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 transition-colors"
                >
                  {t.cart.backToMenu}
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                  <AnimatePresence>
                    {items.map((item) => {
                      const name = lang === 'en' ? item.name_en : item.name_am;
                      return (
                        <motion.div
                          key={item.id}
                          layout
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex gap-3 p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700/50"
                        >
                          <img
                            src={item.image_url}
                            alt={name}
                            className="w-16 h-16 rounded-xl object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-sm text-neutral-900 dark:text-white line-clamp-1 mb-0.5">
                              {name}
                            </h3>
                            <p className="text-sm font-bold text-primary-600 dark:text-primary-400">
                              {item.price} {t.currency}
                            </p>
                            <div className="flex items-center justify-between mt-2">
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => decreaseQty(item.id)}
                                  className="w-7 h-7 rounded-lg bg-white dark:bg-neutral-700 border border-neutral-200 dark:border-neutral-600 hover:border-primary-400 flex items-center justify-center transition-colors"
                                >
                                  <Minus className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-300" />
                                </button>
                                <span className="w-8 text-center text-sm font-semibold text-neutral-800 dark:text-white">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => increaseQty(item.id)}
                                  className="w-7 h-7 rounded-lg bg-white dark:bg-neutral-700 border border-neutral-200 dark:border-neutral-600 hover:border-primary-400 flex items-center justify-center transition-colors"
                                >
                                  <Plus className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-300" />
                                </button>
                              </div>
                              <button
                                onClick={() => removeItem(item.id)}
                                className="w-7 h-7 rounded-lg hover:bg-error-50 dark:hover:bg-error-900/20 flex items-center justify-center transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-error-400" />
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>

                {/* Footer */}
                <div className="border-t border-neutral-100 dark:border-neutral-800 px-5 py-4 space-y-3 bg-white dark:bg-neutral-900">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-neutral-500 dark:text-neutral-400">{t.cart.subtotal}</span>
                    <span className="text-lg font-bold text-neutral-900 dark:text-white">
                      {totalPrice} {t.currency}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-neutral-700 dark:text-neutral-200">{t.cart.total}</span>
                    <span className="text-xl font-bold text-primary-600 dark:text-primary-400">
                      {totalPrice} {t.currency}
                    </span>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setCheckoutOpen(true)}
                    className="w-full h-12 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-lg shadow-primary-600/20"
                  >
                    <CreditCard className="w-4 h-4" />
                    {t.payment.payOnline}
                  </motion.button>
                  <p className="text-center text-[11px] font-medium text-neutral-400 dark:text-neutral-500 -my-1">
                    {t.payment.or}
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={sendWhatsAppOrder}
                    className="w-full h-12 rounded-xl bg-success-500 hover:bg-success-600 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-lg shadow-success-500/20"
                  >
                    <Send className="w-4 h-4" />
                    {t.actions.sendOrder}
                  </motion.button>
                  <button
                    onClick={clearCart}
                    className="w-full h-10 rounded-xl text-neutral-500 dark:text-neutral-400 hover:text-error-500 text-sm font-medium transition-colors"
                  >
                    {t.actions.clearCart}
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
      <ChapaCheckoutModal isOpen={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
    </>
  );
}
