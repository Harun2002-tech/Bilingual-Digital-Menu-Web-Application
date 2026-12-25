import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, X, Send, Sparkles, RotateCcw } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTable } from '@/contexts/TableContext';
import { askAiAssistant, type AiChatMessage } from '@/lib/ai';

interface AiAssistantProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}

interface ChatMessage extends AiChatMessage {
  isError?: boolean;
}

const MAX_HISTORY = 10;

export default function AiAssistant({ isOpen, onOpen, onClose }: AiAssistantProps) {
  const { lang, t } = useLanguage();
  const { tableNumber } = useTable();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, sending, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    if (window.innerWidth >= 640) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 150);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.clearTimeout(timer);
      };
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const sendMessage = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || sending) return;

      const userMessage: ChatMessage = { role: 'user', content };
      const outgoing: AiChatMessage = { role: 'user', content };
      const history = messages
        .filter((message) => !message.isError)
        .map(({ role, content: messageContent }): AiChatMessage => ({ role, content: messageContent }));

      setMessages((prev) => [...prev, userMessage]);
      setInput('');
      setSending(true);

      try {
        const reply = await askAiAssistant({
          messages: [...history, outgoing].slice(-MAX_HISTORY),
          lang,
          table_number: tableNumber,
        });
        setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      } catch (error) {
        console.error('AI waiter request failed', error);
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: t.ai.error, isError: true },
        ]);
      } finally {
        setSending(false);
      }
    },
    [messages, sending, lang, tableNumber, t.ai.error],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const handleClear = () => {
    if (sending) return;
    setMessages([]);
    setInput('');
  };

  const chips = [
    { key: 'recommend', label: t.ai.chips.recommend },
    { key: 'fasting', label: t.ai.chips.fasting },
    { key: 'coffee', label: t.ai.chips.coffee },
  ];

  return (
    <>
      {!isOpen && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onOpen}
          aria-label={t.ai.open}
          className="hidden sm:flex fixed bottom-6 right-6 z-40 items-center gap-2.5 h-14 pl-4 pr-5 rounded-full bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white font-semibold text-sm shadow-xl shadow-primary-600/30 transition-colors"
        >
          <span className="relative flex items-center justify-center w-8 h-8 rounded-full bg-white/20">
            <Sparkles className="w-4 h-4" />
          </span>
          {t.ai.title}
        </motion.button>
      )}

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="sm:hidden fixed inset-0 bg-black/30 backdrop-blur-[2px] z-[64]"
            />
            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 28, scale: 0.97 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              role="dialog"
              aria-modal="false"
              aria-label={t.ai.title}
              className="fixed z-[65] left-3 right-3 bottom-20 sm:left-auto sm:right-6 sm:bottom-24 sm:w-[380px] h-[calc(100dvh-7rem)] sm:h-[560px] max-h-[560px] flex flex-col overflow-hidden rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 shadow-2xl"
            >
              <div className="shrink-0 bg-gradient-to-r from-primary-600 to-primary-500 px-4 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <Bot className="w-5 h-5 text-white" />
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-success-400 ring-2 ring-primary-600" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-white text-[15px] leading-tight truncate">
                      {t.ai.title}
                    </h2>
                    <p className="text-[11px] text-white/80 truncate">{t.ai.subtitle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={sending || messages.length === 0}
                    aria-label={t.ai.clear}
                    title={t.ai.clear}
                    className="w-8 h-8 rounded-lg hover:bg-white/20 disabled:opacity-40 flex items-center justify-center transition-colors"
                  >
                    <RotateCcw className="w-4 h-4 text-white" />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={t.ai.close}
                    className="w-8 h-8 rounded-lg hover:bg-white/20 flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              </div>

              <div
                ref={scrollRef}
                role="log"
                aria-live="polite"
                className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-neutral-50/60 dark:bg-neutral-950/40"
              >
                <div className="flex items-end gap-2">
                  <div className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center shrink-0">
                    <Bot className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                  </div>
                  <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-white dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700/60 px-3.5 py-2.5 text-sm text-neutral-700 dark:text-neutral-100 leading-relaxed whitespace-pre-wrap break-words shadow-sm">
                    {t.ai.welcome}
                  </div>
                </div>

                {messages.map((message, index) => (
                  <div
                    key={`${message.role}-${index}`}
                    className={`flex items-end gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {message.role === 'assistant' && (
                      <div className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center shrink-0">
                        <Bot className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm ${
                        message.role === 'user'
                          ? 'rounded-2xl rounded-br-md bg-primary-600 text-white'
                          : message.isError
                            ? 'rounded-2xl rounded-bl-md bg-error-50 dark:bg-error-900/20 border border-error-100 dark:border-error-900/40 text-error-700 dark:text-error-400'
                            : 'rounded-2xl rounded-bl-md bg-white dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700/60 text-neutral-700 dark:text-neutral-100'
                      }`}
                    >
                      {message.content}
                    </div>
                  </div>
                ))}

                {sending && (
                  <div className="flex items-end gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center shrink-0">
                      <Bot className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="rounded-2xl rounded-bl-md bg-white dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700/60 px-4 py-3 shadow-sm flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce" />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce"
                        style={{ animationDelay: '120ms' }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce"
                        style={{ animationDelay: '240ms' }}
                      />
                    </div>
                  </div>
                )}

                {messages.length === 0 && !sending && (
                  <div className="flex flex-wrap gap-2 pl-9 pt-1">
                    {chips.map((chip) => (
                      <button
                        key={chip.key}
                        type="button"
                        onClick={() => void sendMessage(chip.label)}
                        className="px-3 py-1.5 rounded-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:border-primary-300 hover:text-primary-700 dark:hover:border-primary-700 dark:hover:text-primary-400 transition-colors"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="shrink-0 border-t border-neutral-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 pt-3 pb-2">
                <form onSubmit={handleSubmit} className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder={t.ai.placeholder}
                    aria-label={t.ai.placeholder}
                    maxLength={1500}
                    disabled={sending}
                    className="flex-1 h-11 rounded-full border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-4 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-primary-500/40 focus:border-primary-400 disabled:opacity-60 transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    aria-label={t.ai.send}
                    className="w-11 h-11 rounded-full bg-primary-600 hover:bg-primary-700 disabled:opacity-40 disabled:hover:bg-primary-600 text-white flex items-center justify-center shrink-0 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
                <p className="text-[10px] text-center text-neutral-400 dark:text-neutral-500 mt-1.5 leading-snug px-2">
                  {t.ai.disclaimer}
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
